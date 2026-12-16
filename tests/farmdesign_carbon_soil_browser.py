"""Actual public-fixture desktop and fresh offline-mobile soil C transfer tests."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
from subprocess import check_output
from threading import Thread
from urllib.parse import urlsplit
from farmdesign_carbon_gate_browser import Handler, PREFIX, near, upload, value

FIXTURE="""
import {carbonSoilDemo} from './farmdesign-nutrients/demo.mjs';
import {validateDocument} from './src/farmdesign/document.js';
const d=carbonSoilDemo(), samples={base:d};
function edit(k,fn){const x=structuredClone(d);fn(x.tables);samples[k]=x;}
edit('morePurchase',t=>t.FRT[0].Amount+=10);
edit('zeroDM',t=>t.FRT[0].DMContent=0);
edit('missingOM',t=>delete t.FRT[0].OMContent);
edit('fieldDose',t=>t.CFR.push({CfrID:1,CrpID:1,FrtID:1,Amount:7}));
edit('zeroRetention',t=>t.PRD[1].HumificationCoeff=0);
edit('missingRetention',t=>delete t.PRD[1].HumificationCoeff);
edit('moreErosion',t=>t.ENV[0].ErosionAmount+=.2);
edit('signedResidual',t=>t.ENV[0].ErosionAmount=6);
edit('invalidDM',t=>t.FRT[0].DMContent=101);
for(const [k,x] of Object.entries(samples)){
 if(x.provenance.type!=='fabricated-training'||x.farmId!==d.farmId||(k==='invalidDM')!==Boolean(validateDocument(x).length))
  throw Error('Not a valid public fabricated fixture: '+k);
}
console.log(JSON.stringify(samples));
"""
KEYS=('UptakeCrops','GreenManure','TotalManure','Volatilization','SoilLosses','TotalLosses')
EXPECTED={
 'base':(595,310,142.4078,60.3322,437.7828,498.115),
 'morePurchase':(595,310,143.4078,60.3322,438.7828,499.115),
 'zeroDM':(595,310,None,60.3322,None,None),
 'missingOM':(595,310,None,60.3322,None,None),
 'fieldDose':(595,310,None,60.3322,None,None),
 'zeroRetention':(577,292,142.4078,60.3322,419.7828,480.115),
 'missingRetention':(None,None,142.4078,60.3322,None,None),
 'moreErosion':(595,310,142.4078,60.3322,379.2828,439.615),
 'signedResidual':(595,310,142.4078,60.3322,-1302.5922,-1242.26),
}

def review_form(card, area='2.25', accepted=True):
    form=card.locator('[data-component=carbonSoil]')
    form.locator('[name=area]').fill(area)
    for box in form.locator('input[type=checkbox]').all(): box.check()
    form.locator('button[type=submit]').click()
    result=card.locator('[data-results=carbonSoil]')
    if accepted:
        result.locator('h3').wait_for()
    else:
        result.locator('[data-issue=transfer-area]').wait_for()
        assert not result.locator('h3,tr[data-row]').count()


def verify(browser,base,docs,lang,width,offline):
    context=browser.new_context(viewport={'width':width,'height':925})
    checks=[];errors=[];nonlocal_requests=[]
    host=urlsplit(base).netloc
    def route(req):
        dst=urlsplit(req.request.url)
        if dst.scheme in ('http','https') and (dst.netloc!=host or not dst.path.startswith(PREFIX) or req.request.method!='GET'):
            nonlocal_requests.append(dst._replace(query='',fragment='').geturl());req.abort()
        else: req.continue_()
    context.route('**/*',route)
    def page():
        p=context.new_page();p.set_default_timeout(18000);p.on('pageerror',lambda e:errors.append(str(e))); return p
    try:
        if offline:
            warm=page();warm.goto(base+'?fd=browser#farmdesign');warm.wait_for_function('!!navigator.serviceWorker.controller',timeout=35000);warm.close()
            context.set_offline(True)
        view=page();view.goto(base+'farmdesign-nutrients/?lang='+lang);view.locator('#np-project').wait_for()
        if offline:
            assert view.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller')
            checks.append('new offline tab with warmed public assets')
        card=view.locator('[data-section=carbonSoil]')
        result=card.locator('[data-results=carbonSoil]')
        def match(pattern):
            assert result.locator('tr[data-row]').count()==6
            assert not result.locator('.np-gate-ratio,[data-carbonsoil-bound]').count()
            for k,target in zip(KEYS,pattern,strict=True):
                row=result.locator('[data-row=cs-'+k+']')
                near(value(row.locator('td').nth(0)),target)
                near(value(row.locator('td').nth(1)),None if target is None else target/2.25)
                if target is not None:
                    assert row.locator('small').all_inner_texts()==['kg C/year','kg C/ha/year']
            assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
            assert result.locator('table').evaluate('e=>e.scrollWidth<=e.clientWidth+2')
        view.locator('#np-carbon-soil-demo').click()
        view.locator('[data-origin=carbon-soil-demo]').wait_for()
        review_form(card,area='2.5',accepted=False)
        checks.append('wrong area from the previous demo is rejected without any carbon rows')
        review_form(card);match(EXPECTED['base'])
        result.locator('details summary').click()
        assert result.locator('dl dt').count()==3
        assert result.locator('dl small').all_inner_texts()==['kg C/year']*3
        for got,want in zip(result.locator('dl .np-numeric').all_inner_texts(),(138.4078,4,14.625),strict=True):
            near(float(got),want)
        checks.append('user demo, signed totals, units and three reconciled component rows')
        for name,want in EXPECTED.items():
            upload(view,docs[name],name)
            assert not result.locator('h3').count()
            form=card.locator('[data-component=carbonSoil]')
            assert not form.locator('input:checked').count() and form.locator('[name=area]').input_value()==''
            checks.append(name+': clears previous same-ID review and result')
            review_form(card);match(want);checks.append(name+': six elemental C rows and distinct dependencies')
        for flag,row in [('cs-manure-storage',3),('cs-fertilizer',2),('cs-erosion',4)]:
            upload(view,docs['base'],'recheck-'+flag)
            review_form(card)
            form=card.locator('[data-component=carbonSoil]');form.locator('[name='+flag+']').uncheck()
            assert not result.locator('h3').count()
            form.locator('button[type=submit]').click();result.locator('h3').wait_for()
            rows=list(EXPECTED['base']); rows[5]=None
            if row<=4: rows[4]=None
            if row==2: rows[2]=None
            if row==3: rows[2]=None;rows[3]=None
            match(rows);checks.append(flag+': withdrawn confirmation clears result and withholds just dependent rows')
        upload(view,docs['invalidDM'],'invalidDM',admitted=False)
        assert not result.locator('h3').count()
        checks.append('invalid percentage cannot keep earlier results')
        assert not errors and not nonlocal_requests,(errors,nonlocal_requests)
        return {'language':lang,'width':width,'offline':offline,'assertions':checks,'pageErrors':len(errors),'externalRequests':len(nonlocal_requests)}
    finally:context.close()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[1]);p.add_argument('--built', required=True,action='store_true');p.add_argument('--output',type=Path,required=True);p.add_argument('--chromium');a=p.parse_args()
    root=a.repo.resolve();public=root/'_site';assert (public/'offline-manifest.json').is_file()
    fixtures=json.loads(check_output(['node','--input-type=module','-e',FIXTURE],cwd=root))
    from playwright.sync_api import sync_playwright
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(public)))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_address[1])+PREFIX
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=a.chromium,args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
            contexts=[verify(browser,base,fixtures,*row) for row in [('en',1380,False),('zh',390,True)]]
            browser.close()
    finally:server.shutdown();server.server_close()
    report={'contexts':contexts,'syntheticInputs':len(fixtures),'checks':sum(len(x['assertions']) for x in contexts)}
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(report,ensure_ascii=False))
