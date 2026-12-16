"""Actual Pages-prefix browser test; inputs are built solely from the public soil demo."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from math import isclose
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit
import json
import subprocess

PREFIX='/FarmSystemDesign/'
FIXTURE="""
import {soilDemo} from './farmdesign-nutrients/demo.mjs';
import {validateDocument} from './src/farmdesign/document.js';
const a=soilDemo();a.tables.FRT[0].OMContent=40;
a.tables.ENV[0].ErosionOmContent=2;
const variants={base:a};
function add(k,edit){const d=structuredClone(a);edit(d.tables);variants[k]=d;}
add('purchase',t=>t.FRT[0].Amount+=10);
add('cropHome',t=>t.PRD[0].ToHomeUse+=10);
add('importHome',t=>t.APR[1].ToHomeUse+=3);
add('zeroDM',t=>t.FRT[0].DMContent=0);
add('missingDM',t=>delete t.FRT[0].DMContent);
add('badDM',t=>t.FRT[0].DMContent=101);
add('moreErosion',t=>t.ENV[0].ErosionAmount+=.2);
for(const [k,d] of Object.entries(variants)){
 if(d.provenance.kind!=='synthetic'||d.farmId!==a.farmId||
   (k==='badDM')!==Boolean(validateDocument(d).length))throw Error('not a suitable fabricated source '+k);
}
console.log(JSON.stringify(variants));
"""
# These values are independently evaluated from the public synthetic inputs,
# not captured from the browser or inferred from a course-project result.
BASE=(14.81,69.329,-54.519)
EXPECTED={
    'base':BASE, 'purchase':(15.81,69.329,-53.519),
    'cropHome':(14.81,65.649,-50.839), 'importHome':(15.215,69.410,-54.195),
    'zeroDM':(None,69.329,None), 'missingDM':(None,69.329,None)
}

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def translate_path(self,path): return super().translate_path(path[len(PREFIX)-1:])
    def send_head(self):
        path=unquote(urlsplit(self.path).path)
        if not path.startswith(PREFIX) or any(piece.startswith('.') for piece in path.split('/')):
            return self.send_error(404)
        return super().send_head()

def value(node):
    if node.get_attribute('data-state')=='unavailable':
        assert not node.locator('.np-numeric').count()
        return None
    assert node.get_attribute('data-state')=='finite'
    return float(node.locator('.np-numeric').inner_text().replace(',','').replace(' ','').replace('−','-'))

def near(got,want):
    if want is None:
        assert got is None,got
    else:
        assert got is not None and isclose(got,want,abs_tol=2e-5,rel_tol=1e-9),(got,want)

def verify(browser,base,fixtures,language,width,offline):
    ctx=browser.new_context(viewport={'width':width,'height':950})
    unexpected=[];errors=[];checks=[]
    host=urlsplit(base).netloc
    def restricted(route):
        dest=urlsplit(route.request.url)
        if dest.scheme in ('http','https') and (
            dest.netloc!=host or not dest.path.startswith(PREFIX) or route.request.method!='GET'
        ):
            unexpected.append(route.request.url)
            route.abort()
        else: route.continue_()
    ctx.route('**/*',restricted)
    def open_page():
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(18000)
        return page
    path=base+'farmdesign-nutrients/?lang='+language
    try:
        if offline:
            p=open_page()
            p.goto(base+'?fd=browser#farmdesign')
            p.wait_for_function('!!navigator.serviceWorker.controller',timeout=30000)
            p.close()
            ctx.set_offline(True)
        page=open_page()
        page.goto(path)
        page.locator('#np-project').wait_for()
        if offline:
            assert page.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller')
            checks.append('new offline tab uses the mounted cached workbench')
        for name,exp in EXPECTED.items():
            upload(page,fixtures[name],name)
            card=page.locator('[data-section=carbonGate]')
            assert not card.locator('[data-results=carbonGate] h3').count()
            assert card.locator('input[type=number][name=area]').input_value()==''
            assert not card.locator('[data-component=carbonGate] input:checked').count()
            checks.append(name+': same ID has no old values or confirmations')
            fill(card,'carbonGate')
            for key,want in zip(('Inputs','Outputs','Balance'),exp):
                row=card.locator('[data-row=carbon-'+key+']')
                near(value(row.locator('td').nth(0)),want)
                near(value(row.locator('td').nth(1)),None if want is None else want/2.5)
            ratio=card.locator('[data-row=carbon-efficiency-C] span[data-state]')
            near(value(ratio),None if exp[0] is None else 100*exp[1]/exp[0])
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
            assert 'kg C/ha/year' in card.locator('[data-row=carbon-Outputs]').inner_text()
            checks.append(name+': signed carbon boundary and per-hectare units')
            if name=='base':
                consent=card.locator('[data-component=carbonGate] [name=carbon-household]')
                consent.uncheck()
                assert not card.locator('[data-results=carbonGate] h3').count()
                checks.append('withdrawing the household confirmation clears the result')
        upload(page,fixtures['badDM'],'badDM',admitted=False)
        assert not page.locator('[data-results=carbonGate] h3').count()
        checks.append('out-of-range dry-matter percent is rejected with no old results')
        totals=[]
        for name in ('base','moreErosion'):
            upload(page,fixtures[name],name)
            card=page.locator('[data-section=soilLosses]')
            fill(card,'soilLosses')
            m=[]
            for e in ('N','P','K'):
                row=card.locator('[data-row=loss-total-'+e+']')
                row.wait_for()
                assert row.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
                a=value(row.locator('[data-state]').nth(0))
                near(value(row.locator('[data-state]').nth(1)),a/2.5)
                m.append(a)
            totals.append(m)
        env=fixtures['base']['tables']['ENV'][0]
        for i,e in enumerate(('N','P','K')):
            near(totals[1][i]-totals[0][i],-.2*2.5*130*env['Erosion'+e+'Content'])
        checks.append('positive erosion enters the elemental NPK aggregate exactly once')
        assert not errors and not unexpected,(errors,unexpected)
        return {'language':language,'width':width,'offline':offline,'checks':checks,
                'pageErrors':len(errors),'externalRequests':len(unexpected)}
    finally: ctx.close()

def upload(page,fixture,name,admitted=True):
    page.locator('#np-project').set_input_files({'name':name+'.json','mimeType':'application/json',
        'buffer':json.dumps(fixture).encode('utf-8')})
    if admitted:
        page.locator('[data-imported][data-origin=import]').wait_for()
    else:
        page.locator('[data-issue=read]').wait_for()

def fill(card,section):
    form=card.locator('[data-component='+section+']')
    form.locator('[name=area]').fill('2.5')
    for cb in form.locator('input[type=checkbox]').all(): cb.check()
    form.locator('button[type=submit]').click()
    card.locator('[data-results='+section+'] h3').wait_for()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--built',action='store_true',required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--chromium')
    args=parser.parse_args()
    repo=args.repo.resolve();site=repo/'_site'
    assert (site/'offline-manifest.json').is_file()
    examples=json.loads(subprocess.check_output(['node','--input-type=module','-e',FIXTURE],cwd=repo))
    from playwright.sync_api import sync_playwright
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(site)))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_address[1])+PREFIX
    try:
        with sync_playwright() as play:
            browser=play.chromium.launch(executable_path=args.chromium,args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
            rows=[verify(browser,base,examples,*opts) for opts in [('en',1380,False),('zh',390,True)]]
            browser.close()
    finally:
        server.shutdown(); server.server_close()
    out={'contexts':rows,'checks':sum(len(x['checks']) for x in rows),'syntheticInputs':len(examples)}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(out,ensure_ascii=False))
