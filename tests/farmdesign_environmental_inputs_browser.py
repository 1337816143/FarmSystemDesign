"""FarmDESIGN 4.21.7 environmental goals acceptance.

Uses a disposable browser context and publication-safe synthetic projects only.
No original reports, no credentials, no public deployment. Run with --model-only
to validate data and the real objective declarations/adapter without Chromium.
"""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from hashlib import sha256
from math import isclose, isfinite
from pathlib import Path
import subprocess
import threading
from urllib.parse import unquote, urlsplit

PAGES_MOUNT = '/FarmSystemDesign/'
ENGINE_SHA = 'a4b584d2b6842385661d3b027ffeda20ba17fe260e20a89ad8ded8de008ada14'
FIXTURES = '''
import {trialGoals} from './tests/fixtures/farmdesign-goals-synthetic.mjs';
import {validateDocument,digest} from './src/farmdesign/document.js';
import {objectiveFields,objectiveDeclaration} from './src/farmdesign/native-objective-forms.js';
import {reviewObjectiveEvidence} from './src/farmdesign/native-objective-review.js';
const all={},model={},digests={};
const add=(name,modify)=>{ const d=trialGoals(); modify(d.tables); all[name]=d; };
add('baseline',()=>{});
add('positiveAll',t=>{
 t.PRD[0].HumificationCoeff=.61;t.FRM[0].DigestateHumifCoeff=.48;
 t.CRP[0].Crop_CH4_EF=2.37;t.FRT[0].ApplicationLoss=.17;t.FRT[0].AppliedNitrogen_N2O_EF=.11;
});
add('fertilizerLossOnly',t=>t.FRT[0].ApplicationLoss=.17);
add('zeroCoefficients',t=>{t.PRD[0].HumificationCoeff=0;t.FRM[0].DigestateHumifCoeff=0;});
add('oneCoefficients',t=>{t.PRD[0].HumificationCoeff=1;t.FRM[0].DigestateHumifCoeff=1;});
add('missingReturnCoefficient',t=>delete t.PRD[0].HumificationCoeff);
add('invalidReturnCoefficient',t=>t.PRD[0].HumificationCoeff=1.2);
add('missingDigestateCoefficient',t=>delete t.FRM[0].DigestateHumifCoeff);
add('invalidDigestateCoefficient',t=>t.FRM[0].DigestateHumifCoeff=-.01);
add('missingCropMethane',t=>delete t.CRP[0].Crop_CH4_EF);
add('zeroDryMatterPurchase',t=>t.FRT[0].DMContent=0);
add('positiveBurning',t=>t.PRD[0].ToBurning=7);
for(const [name,d] of Object.entries(all)){
 if(d.provenance.kind!=='synthetic'||validateDocument(d).length)throw Error(name+': not an admissible synthetic input');
 const spec=objectiveFields(d,'environment'),h=await digest(d);digests[name]=h;
 if(spec.blocked){model[name]={blocked:spec.blocked};continue;}
 try{
  const form=Object.fromEntries(spec.fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
  const environment=await objectiveDeclaration(d,'environment',form,h);
  model[name]=await reviewObjectiveEvidence(d,{farmId:d.farmId,inputDigest:h,changes:[]},{environment});
 }catch(e){model[name]={blocked:e.code||e.message};}
}
console.log(JSON.stringify({all,model,digests}));
'''
POLICY = {
    'missingReturnCoefficient':(None,'crop-humification'),
    'invalidReturnCoefficient':(None,'crop-humification'),
    'missingDigestateCoefficient':(None,'digestate-om'),
    'invalidDigestateCoefficient':(None,'digestate-om'),
    'missingCropMethane':('crop-methane',None),
    'zeroDryMatterPurchase':('zero-dm','zero-dm')
}
NAMES = ['baseline','positiveAll','fertilizerLossOnly','zeroCoefficients','oneCoefficients',*POLICY,'positiveBurning']
OM_BASE = 32*.92
DIGESTATE_C = 12*.92*.58*.45
FERTILIZER_CO2EQ_DELTA = 120*.10*(.11-.08)*(44/28)*310
CROP_CO2EQ = 2*2.37*21

def pair(report):
    return tuple(next(row for row in report['rows'] if row['id']==id) for id in [512,39])

def close(a,b):
    assert isfinite(a) and isfinite(b) and isclose(a,b,rel_tol=1e-10,abs_tol=1e-9),(a,b)

def validate(name, report, reference):
    g,o=pair(report); bg,bo=pair(reference)
    assert report['nativeParity'] is False and report['searchEligible'] is False and report['ranking']=='not-assessed'
    if name=='positiveBurning':
        assert g['value'] is None and o['value'] is None
        return
    for row,unit in [(g,'t CO2eq/ha/year'),(o,'kg OM/ha/year')]:
        assert row['unit']==unit and row['limitStatus'] is None,row
    if name in POLICY:
        for row,base,reason in zip((g,o),(bg,bo),POLICY[name]):
            if reason is None:
                assert row['reason'] is None
                close(row['value'],base['value'])
            else:
                assert row['value'] is None and row['reason']==reason,row
        return
    assert g['reason'] is None and o['reason'] is None
    assert g['value']>0 and o['value']<0
    effects_g={'positiveAll':(FERTILIZER_CO2EQ_DELTA+CROP_CO2EQ)/1000/2.5}
    effects_o={
        'positiveAll':(OM_BASE*(.61-.2)+DIGESTATE_C*(.48-.3))/2.5,
        'zeroCoefficients':(OM_BASE*(0-.2)+DIGESTATE_C*(0-.3))/2.5,
        'oneCoefficients':(OM_BASE*(1-.2)+DIGESTATE_C*(1-.3))/2.5
    }
    close(g['value']-bg['value'],effects_g.get(name,0))
    close(o['value']-bo['value'],effects_o.get(name,0))

def input_only(repo):
    result=json.loads(subprocess.check_output(['node','--input-type=module','-e',FIXTURES],cwd=repo))
    assert list(result['all'])==NAMES
    assert len({x['farmId'] for x in result['all'].values()})==1
    assert len({json.dumps(x,sort_keys=True) for x in result['all'].values()})==len(NAMES)
    for key,report in result['model'].items():
        if key=='positiveBurning':
            assert report.get('blocked')=='gate-crop-fuel',report
        else:
            validate(key,report,result['model']['baseline'])
    assert len(set(result['digests'].values())) == len(NAMES)
    return result['all'], result['digests']

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

    def translate_path(self,path):
        return super().translate_path(path[len(PAGES_MOUNT)-1:])

    def send_head(self):
        path=unquote(urlsplit(self.path).path)
        if not path.startswith(PAGES_MOUNT) or any(p.startswith('.') for p in path.split('/')):
            return self.send_error(404)
        return super().send_head()

def browser_proof(browser,url,examples,reference_digests,width,lang,offline,version):
    ctx=browser.new_context(viewport={'width':width,'height':920},accept_downloads=True)
    ctx.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
    errors=[]; unexpected=[]; checks=[]; digests=set()
    origin=urlsplit(url).netloc
    def restrict(route):
        req=route.request; target=urlsplit(req.url)
        if target.scheme in ('http','https') and (target.netloc!=origin or req.method!='GET' or
                not target.path.startswith(PAGES_MOUNT) or '/api/' in target.path):
            unexpected.append(req.url);route.abort()
        else:route.continue_()
    ctx.route('**/*',restrict)
    def open_workbench():
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(20000)
        page.goto(url)
        fd=page.locator('[data-browser-design]');fd.wait_for()
        return page,fd
    page,fd=open_workbench()
    if offline:
        page.wait_for_function('!!navigator.serviceWorker.controller',timeout=30000)
        page.close()
        ctx.set_offline(True)
        page,fd=open_workbench()
        assert page.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller')
    seen=page.evaluate("async u=>{const r=await fetch(u);return r.ok?(await r.json()).version:null}",PAGES_MOUNT+'version.json')
    assert seen==version,(seen,version)
    checks.append('correct Pages mount and application version' +
                  (' after opening a new offline tab' if offline else ' online'))
    def data(s):return fd.locator('[data-fdr-'+s+']')
    def download():
        with page.expect_download() as event:data('goal-download').click()
        return json.loads(event.value.path().read_text(encoding='utf-8'))
    def load(name):
        case=examples[name]
        fd.locator('#fd-import').set_input_files(dict(name=name+'.json',mimeType='application/json',
          buffer=json.dumps(case).encode('utf-8')))
        page.wait_for_function('''d=>{const x=JSON.parse(localStorage.getItem('farmsystem-farmdesign-browser-v1'))?.document;
         const stable=o=>Array.isArray(o)?o.map(stable):o&&typeof o==='object'?\n         Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])])):o;\n         return x?.farmId===d.farmId&&JSON.stringify(stable(x))===JSON.stringify(stable(d))}''',arg=case)
        exact=page.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")
        fd.locator('[data-fd-tab="land"]').click()
        box=data('panel')
        if not box.evaluate('p=>p.open'):box.locator(':scope>summary').click()
        data('report').wait_for()
        initial=download()
        assert initial['sourceInputDigest'] not in digests,name
        assert initial['sourceInputDigest']==reference_digests[name],name
        digests.add(initial['sourceInputDigest'])
        assert initial['editedInputDigest']==initial['sourceInputDigest']
        assert all(row['value'] is None for row in pair(initial)),name
        assert not data('forms').locator('input:checked').count(),name
        checks.append(name+': same-ID import cleared prior consent and values')
        return exact
    try:
        reference=None
        for name in NAMES:
            exact=load(name)
            form=data('goal="environment"')
            if form.count():
                form.evaluate("e=>{e.closest('details').open=true}")
                form.wait_for()
                assert form.locator('[name="area"]').input_value()=='',name
                assert not form.locator('[name="loss-limits"]').count()
                if name=='positiveAll':
                    text=form.inner_text()
                    assert ('kg CH₄/ha/year' if lang=='en' else 'kg CH₄/ha/年') in text
                    assert form.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
                form.locator('[name="area"]').fill('2.5')
                form.evaluate("e=>{for(const b of e.querySelectorAll('input[type=checkbox]'))if(!b.checked)b.click()}")
                form.locator('button[type=submit]').click()
                # A failed branch can leave its previous empty result
                # visible while async checks run. Require completion.
                page.wait_for_function('''()=>{
                  const r=document.querySelector('[data-fdr-results]');
                  const n=document.querySelector('[data-fdr-note]');
                  return r?.getAttribute('aria-busy')==='false'&&Boolean(n?.textContent.trim());
                }''')
            elif name!='positiveBurning':
                raise AssertionError(name+': environmental form missing')
            result=download()
            if reference is None:reference=result
            validate(name,result,reference)
            assert exact==page.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")
            checks.append(name+': outcome, unit and unmodified original checked')
        assert not errors and not unexpected,(errors,unexpected)
        return dict(width=width,language=lang,offline=offline,checks=checks,
                    syntheticInputs=len(digests),pageErrors=len(errors),nonLocalRequests=len(unexpected),pagesMount=PAGES_MOUNT)
    finally:
        ctx.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--repo',type=Path,required=True,help='Checked out isolated integration tree')
    parser.add_argument('--output',type=Path,required=True,help='Local JSON outcome')
    parser.add_argument('--chromium',help='Optional executable path; a fresh context, not CDP, is used')
    parser.add_argument('--built',action='store_true')
    parser.add_argument('--model-only',action='store_true')
    args=parser.parse_args()
    repo=args.repo.resolve()
    engine=repo/'farmdesign-nutrients/engines/annual-environmental-objectives.js'
    assert sha256(engine.read_bytes()).hexdigest()==ENGINE_SHA, 'wrong environment engine build'
    examples,reference_digests=input_only(repo)
    version=json.loads((repo/'version.json').read_text(encoding='utf-8'))['version']
    if args.model_only:
        result={'actualBrowser':False,'modelAndFormChecks':len(examples),'sameFarmIdVariants':True,
                'independentPositiveAndZeroDeltas':True,'burningWholeFarmRejected':True}
    else:
        from playwright.sync_api import sync_playwright
        assert args.built, 'run node tools/build.mjs and pass --built to exercise the actual deployment bundle'
        site=repo/'_site'
        assert (site/'index.html').is_file()
        built_engine=site/'farmdesign-nutrients/engines/annual-environmental-objectives.js'
        assert sha256(built_engine.read_bytes()).hexdigest()==ENGINE_SHA
        assert json.loads((site/'version.json').read_text(encoding='utf-8'))['version']==version
        s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(QuietHandler,directory=str(site)))
        threading.Thread(target=s.serve_forever,daemon=True).start()
        url='http://127.0.0.1:'+str(s.server_address[1])+PAGES_MOUNT+'?fd=browser#farmdesign'
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=args.chromium,args=[
                    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
                reports=[browser_proof(browser,url,examples,reference_digests,*options,version)
                         for options in [(1380,'en',False),(390,'zh',True)]]
                browser.close()
            result={'actualBrowser':True,'modelsChecked':len(examples),'browserContexts':reports,
                    'checks':sum(len(report['checks']) for report in reports)}
        finally:
            s.shutdown();s.server_close()
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result,ensure_ascii=False))
