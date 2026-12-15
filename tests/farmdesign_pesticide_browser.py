"""Static pesticide pilot, fabricated inputs only."""
import argparse
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]


def verify_pesticide(browser,base,check):
    fixture=('import {input} from "./farmdesign-nutrients/demo.mjs"; const d=input();'
             'd.tables.FRM[0].Name="Fabricated pesticide test farm";d.tables.ECN[0].Currenc="USD";'
             'd.tables.PST=[{PstID:201,FrmID:d.farmId,Name:"Demonstration material A",Amount:10,Price:2,ActiveIngredients:100},'
             '{PstID:202,FrmID:d.farmId,Name:"Demonstration material B",Amount:6,Price:3,ActiveIngredients:50}];'
             'd.tables.CPR=[];console.log(JSON.stringify(d));')
    d=json.loads(subprocess.check_output(['node','--input-type=module','-e',fixture],cwd=ROOT))
    area=sum(r['Area'] for r in d['tables']['RCR'])
    base=base.rstrip('/')+'/'
    for width,lang,offline in ((1400,'en',False),(390,'both',False),(390,'zh',True)):
        ctx=browser.new_context(viewport={'width':width,'height':900})
        page=ctx.new_page();page.set_default_timeout(18000)
        exceptions,unwanted=[],[]
        def observe(r):
            url=urlsplit(r.url)
            if url.scheme in ('http','https') and (url.netloc!=urlsplit(base).netloc or r.method!='GET'):
                unwanted.append(r.url)
        ctx.on('request',observe)
        page.on('pageerror',lambda e:exceptions.append(str(e)))
        def ok(msg,condition):
            check(f'Pesticide {width}px {lang} {"offline" if offline else "online"}: {msg}',condition)
        if offline:
            page.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
            page.wait_for_function('navigator.serviceWorker.controller!==null')
            ok('pesticide source and reference assets cached',page.evaluate("""async()=>
              Boolean(await caches.match('./src/farmdesign/native-pesticide-ledger.js'))&&
              Boolean(await caches.match('./docs/FARMDESIGN_PESTICIDE_LEDGER.md'))"""))
            ctx.set_offline(True)
        page.goto(base+'farmdesign-nutrients/?lang='+lang,wait_until='domcontentloaded')
        section=page.locator('[data-section="pesticides"]');section.wait_for()
        form=section.locator('[data-component="pesticides"]')
        show=lambda k:section.locator('[data-row="pst-'+k+'"]')
        def load(doc):
            page.locator('#np-project').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(doc).encode()})
            page.locator('[data-imported][data-origin="import"]').wait_for()
        load(d)
        coverage=form.locator('[name="pst-no-cpr"]')
        ok('PST declaration is not pre-authorized',not coverage.is_checked())
        coverage.check()
        form.locator('[name="pst-currency"]').fill('USD')
        form.locator('[name="area"]').fill(str(area))
        for i,unit in ((201,'kg'),(202,'L')):
            form.locator(f'[name="pst-quantity-{i}"]').select_option(unit)
            form.locator(f'[name="pst-concentration-{i}"]').select_option('g/'+unit)
            form.locator(f'[name="pst-price-{i}"]').select_option('currency/'+unit)
        submit=form.locator('button[type="submit"]')
        submit.click()
        show('PesticideCost').wait_for()
        ok('declared kg and litres are not mixed', '10 kg product/year' in show('ProductKg').inner_text() and '6 L product/year' in show('ProductL').inner_text())
        ok('whole-farm active ingredient and financial ledger match hand calculations',
            '1.3 kg active ingredient/year' in show('ActiveIngredientKg').inner_text() and
            '38 USD/year' in show('PesticideCost').inner_text())
        ok('user can identify the product rows without a clipped view',
            show('product-201').count()==1 and show('product-202').count()==1 and
            page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        form.locator('[name="pst-price-201"]').select_option('currency/tonne')
        ok('changing a unit invalidates old results',not show('PesticideCost').count())
        form.locator('[name="area"]').fill('999')
        submit.click()
        ok('per-tonne costs and mismatched areas do not contaminate the quantities',
            show('PesticideCost').locator('[data-state="unavailable"]').count()==1 and
            show('ActiveIngredientKgPerHa').locator('[data-state="unavailable"]').count()==1 and
            '1.3 kg active ingredient/year' in show('ActiveIngredientKg').inner_text())
        with_crop=json.loads(json.dumps(d))
        with_crop['tables']['FRM'][0]['Name']='Fabricated project with crop allocation'
        with_crop['tables']['CPR']=[{'CprID':301,'PstID':201,'CrpID':d['tables']['CRP'][0]['CrpID'],'ApplicationRate':1}]
        load(with_crop)
        section.locator('[data-issue="pesticide-crop-links"]').wait_for()
        ok('corresponding CPR blocks the whole-farm route',not form.count() and not show('ProductKg').count())
        ok('browser made no external or write requests',not unwanted and not exceptions)
        ctx.close()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--url',default='http://127.0.0.1:4173')
    args=p.parse_args()
    checks=[]
    def check(name,condition):
        assert condition,name
        checks.append(name)
    with sync_playwright() as s:
        browser=s.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        verify_pesticide(browser,args.url,check)
        version=browser.version
        browser.close()
    print(json.dumps({'count':len(checks),'browser':version,'checks':checks},indent=2))
