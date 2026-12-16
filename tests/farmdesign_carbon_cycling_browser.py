"""Built Pages-mount interaction tests; all inputs and expected values are fabricated."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
from subprocess import check_output
from threading import Thread
from urllib.parse import urlsplit

from farmdesign_carbon_gate_browser import Handler, PREFIX, near, upload
from farmdesign_carbon_soil_browser import review_form

SCENARIOS = """
import {carbonSoilDemo} from './farmdesign-nutrients/demo.mjs';
import {validateDocument} from './src/farmdesign/document.js';
const d=carbonSoilDemo(), out={base:d};
function edit(k,fn){const v=structuredClone(d);fn(v.tables);out[k]=v;}
edit('negative',t=>t.ENV[0].OmDegradationRate=30);
edit('revisedPurchase',t=>t.FRT[0].Amount=50);
edit('noFertilizerHumification',t=>delete t.FRT[0].HumificationCoeff);
edit('zeroDryPurchase',t=>t.FRT[0].DMContent=0);
edit('zeroFeed',t=>t.PRD[0].ToAnimals=0);
edit('burning',t=>t.PRD[0].ToBurning=.1);
for(const x of Object.values(out)){
 if(x.farmId!==d.farmId||x.provenance.type!=='fabricated-training'||validateDocument(x).length)throw Error('Expected valid fabricated input');
}
console.log(JSON.stringify(out));
"""
RATIO=('AnimalEfficiency','ManureEfficiency','SoilCropEfficiency')
AREA=2.25
FEED=1000/2.5*.8*.46
PRODUCT=2*.1*365*.25*.45
BEDDING=280*.46
DIGESTER=100*.9*.45
STORAGE=[x*.46 for x in (305.6,64/3,64*4/15)]
AFTER=[x*(1-rate) for x,rate in zip(STORAGE,(.16,.30,.06))]
SOIL_MANURE=sum(AFTER)+20.25*.30+4
MANURE_INPUT=sum(STORAGE)-BEDDING+BEDDING+DIGESTER+4
NET_CROP=FEED+BEDDING+DIGESTER-80*.45
DECAY=AREA*10000*.2*1000*.001*.01*.8
ORDINARY=sum(m*(1-h/.8) for m,h in zip(AFTER,(.4,.36,.28)))
IMM=310+SOIL_MANURE-.5*(DECAY+2*ORDINARY+8*(1-.32/.8)+20.25*.7)
A=100*PRODUCT/FEED
M=100*SOIL_MANURE/MANURE_INPUT
C=100*NET_CROP/SOIL_MANURE


def verify(browser, base, docs, language, width, offline):
    context=browser.new_context(viewport={'width':width,'height':925})
    errors=[];external=[];checks=[]
    target=urlsplit(base).netloc
    def mask(req):
        u=urlsplit(req.request.url)
        if u.scheme in ('http','https') and (u.netloc!=target or not u.path.startswith(PREFIX) or req.request.method!='GET'):
            external.append(u.path);req.abort()
        else: req.continue_()
    context.route('**/*',mask)
    def page():
        p=context.new_page();p.set_default_timeout(16000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        return p
    try:
        if offline:
            warm=page();warm.goto(base+'?fd=browser#farmdesign')
            warm.wait_for_function('!!navigator.serviceWorker.controller',timeout=35000)
            warm.close();context.set_offline(True)
        view=page()
        view.goto(base+'farmdesign-nutrients/?lang='+language)
        view.locator('#np-project').wait_for()
        if offline:
            assert view.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller')
            checks.append('warmed assets work in a new offline tab')
        card=view.locator('[data-section=carbonSoil]')
        result=card.locator('[data-results=carbonSoil]')
        form=card.locator('form[data-component=carbonSoil]')
        def read(node,value,unit):
            assert node.get_attribute('data-state')==('unavailable' if value is None else 'finite')
            if value is None:
                assert not node.get_attribute('data-value') and node.locator('.np-missing').inner_text()
            else:
                near(float(node.get_attribute('data-value')),value)
                assert node.locator('small').inner_text()==unit
                assert node.locator('.np-numeric').evaluate("e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1}")
        def match(values):
            assert result.locator('tr[data-row]').count()==6
            assert result.locator('.np-carbon-cycle .np-cycle-grid [data-carbon-cycle]').count()==3
            assert result.locator('[data-carbon-cycle]').count()==4
            for key,expected in zip(RATIO,values[:3]):
                read(result.locator('[data-carbon-cycle='+key+'] > .np-cycle-value'),expected,'%')
            annual=result.locator('[data-carbon-cycle=Immobilization] .np-cycle-value')
            read(annual.nth(0),values[3],'kg C/year')
            read(annual.nth(1),None if values[3] is None else values[3]/AREA,'kg C/ha/year')
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+2")
            assert result.locator('.np-carbon-cycle').evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        view.locator('#np-carbon-soil-demo').click();view.locator('[data-origin=carbon-soil-demo]').wait_for()
        review_form(card,area='2.5',accepted=False)
        assert not result.locator('[data-carbon-cycle]').count()
        checks.append('wrong farm area rejects old and new results')
        review_form(card);match((A,M,C,IMM))
        ratio=result.locator('[data-carbon-cycle=AnimalEfficiency] li .np-cycle-value')
        read(ratio.nth(0),PRODUCT,'kg C/year');read(ratio.nth(1),FEED,'kg C/year')
        checks.append('public demo gives three unique ratios and signed metric at two scales')
        for k,values in [('negative',(A,M,C,IMM-14.5*DECAY)),
                 ('revisedPurchase',(A,100*(SOIL_MANURE+1)/(MANURE_INPUT+1),100*NET_CROP/(SOIL_MANURE+1),IMM+.4)),
                 ('noFertilizerHumification',(A,M,C,None)),('zeroDryPurchase',(A,None,None,None)),
                 ('zeroFeed',(None,None,None,None))]:
            upload(view,docs[k],k)
            assert not result.locator('[data-carbon-cycle]').count() and not form.locator('input:checked').count()
            checks.append(k+': replacement under the same farm ID clears old results and confirmations')
            review_form(card);match(values);checks.append(k+': expected terms and omissions')
        upload(view,docs['burning'],'unsupported burning')
        form.locator('[name=area]').fill('2.25')
        for box in form.locator('input[type=checkbox]').all():box.check()
        form.locator('button[type=submit]').click()
        result.locator('[data-issue=gate-paths]').wait_for()
        assert not result.locator('[data-carbon-cycle]').count()
        checks.append('positive residue burning is excluded')
        for flag,values in [('cs-om-field',(A,M,C,None)),('cs-manure-storage',(A,None,None,None)),('cs-erosion',(A,M,C,IMM))]:
            upload(view,docs['base'],flag);review_form(card)
            form.locator('[name='+flag+']').uncheck()
            assert not result.locator('[data-carbon-cycle]').count()
            form.locator('button[type=submit]').click();result.locator('.np-carbon-cycle').wait_for()
            match(values);checks.append(flag+': withdrawing a confirmation only withholds dependent terms')
        assert not external and not errors,(external,errors)
        return {'language':language,'width':width,'offline':offline,'checks':checks,'pageErrors':len(errors),'externalRequests':len(external)}
    finally:
        context.close()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[1])
    p.add_argument('--built',action='store_true',required=True)
    p.add_argument('--output',type=Path,required=True)
    p.add_argument('--chromium')
    a=p.parse_args()
    from playwright.sync_api import sync_playwright
    src=(a.repo/'_site').resolve()
    assert src.is_dir(),'Build the frozen source tree first.'
    fixtures=json.loads(check_output(['node','--input-type=module','-e',SCENARIOS],cwd=a.repo))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(src)))
    thread=Thread(target=server.serve_forever,daemon=True)
    thread.start()
    url='http://127.0.0.1:'+str(server.server_port)+PREFIX
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=a.chromium)
            results=[verify(browser,url,fixtures,*spec) for spec in [('en',1380,False),('zh',390,True),('both',320,False)]]
            browser.close()
    finally:
        server.shutdown();server.server_close();thread.join()
    out={'syntheticInputs':len(fixtures),'actualChecks':sum(len(x['checks']) for x in results),'results':results}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:v for k,v in out.items() if k!='results'}))
