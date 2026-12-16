"""Browser checks for the isolated food ledger. Inputs here are entirely fabricated."""
import argparse
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]

def verify_annual_food(browser,base,check):
    script=('import {householdFoodExample} from "./src/farmdesign/annual-household-food-demo.js";'
            'console.log(JSON.stringify(householdFoodExample()));')
    case=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=ROOT))
    base=base.rstrip('/')+'/'
    origin=urlsplit(base).netloc
    for width,lang,offline in ((1280,'en',False),(390,'both',False),(360,'zh',True)):
        context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        errors,external=[],[]
        def observe(request):
            u=urlsplit(request.url)
            if u.scheme in ('http','https') and (u.netloc!=origin or request.method!='GET' or '/api/' in u.path):
                external.append(request.url)
        context.on('request',observe)
        page=context.new_page()
        page.set_default_timeout(15000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
        fd=page.locator('[data-browser-design]')
        fd.wait_for()
        def ok(msg,cond):
            check(f'Annual food {width} {lang} {"offline" if offline else "online"}: {msg}',cond)
        if offline:
            page.wait_for_function('navigator.serviceWorker.controller!==null')
            ok('engine, example, controls and notes cached',page.evaluate("""async()=>{
                const paths=['contract','panel','demo'].map(k=>'./src/farmdesign/annual-household-food-'+k+'.js');
                paths.push('./src/farmdesign/annual-household-food.js','./docs/FARMDESIGN_HOUSEHOLD_FOOD.md');
                return (await Promise.all(paths.map(p=>caches.match(p)))).every(r=>r&&r.ok);
            }"""))
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            page.wait_for_function('!navigator.onLine')
            fd.wait_for()
        def tab():
            fd.locator('[data-fd-tab="annual"]').click()
        tab()
        form=fd.locator('[data-annual-food-form]')
        run=form.locator('[data-food-run]')
        output=fd.locator('[data-food-results]')
        initial=fd.locator('#fd-case').input_value()
        ok('older project is never calculated',form.locator('[name="food-example"]').count()==1 and not form.locator('[name="food-coverage"]').count())
        run.click()
        output.wait_for()
        ok('example is labelled and keeps the active project',fd.locator('#fd-case').input_value()==initial and
           ('Illustrative data' if lang=='en' else '虚构示例') in output.locator('h2').inner_text())
        with page.expect_download() as download:
            output.locator('[data-fd-action="annual-food-export"]').click()
        sample=json.loads(download.value.path().read_text())
        ok('sample export is distinct',sample['inputSource']=='synthetic-example' and download.value.suggested_filename=='farmdesign-food-example.json')
        def load(d):
            buf=json.dumps(d).encode()
            fd.locator('#fd-import').set_input_files({'name':'food-input.json','mimeType':'application/json','buffer':buf})
            fd.locator('#fd-case option[value=""]:checked').filter(has_text=d['tables']['FRM'][0]['Name']).wait_for(state='attached')
            tab()
        current=json.loads(json.dumps(case))
        current['tables']['FRM'][0]['Name']='Synthetic home use B'
        current['tables']['APR'][0]['ToHomeUse']=15
        load(current)
        cover=form.locator('[name="food-coverage"]')
        units=form.locator('[name="food-units"]')
        ok('project switch clears sample, requires confirmations',not output.count() and run.is_disabled() and not form.locator('[name="food-example"]').count())
        cover.check()
        ok('units not assumed',run.is_disabled())
        units.check()
        run.click()
        output.wait_for()
        ok('current input, separate home allocation and production',
           '4,450' in output.locator('[data-food-nutrient="Protein"]').inner_text() and
           '5,095' in output.locator('[data-food-output="Protein"]').inner_text() and
           output.locator('[data-food-group]').count()==2 and
           'mg/year' in output.locator('[data-food-nutrient="Phosphorus"]').inner_text())
        ok('numeric home supply and production tables fit',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
           output.evaluate('(r)=>r.scrollWidth<=r.clientWidth+1') and
           output.evaluate("""r=>Array.from(r.querySelectorAll('td')).every(x=>x.scrollWidth<=x.clientWidth+1)"""))
        with page.expect_download() as download:
            output.locator('[data-fd-action="annual-food-export"]').click()
        report=json.loads(download.value.path().read_text())
        result=report['result']
        ok('download is scoped and project-bound',report['inputSource']=='current-document' and
           report['sourceInputDigest']!=sample['sourceInputDigest'] and
           result['native']==result['nativeParity']==result['searchEligible']==False and
           result['adequacy'] is None and result['demand'] is None and result['dietaryDiversity'] is None and
           'tables' not in report and 'Synthetic home use B' not in json.dumps(report))
        ok('no percentages for empty categories',sum(r['selfSupplyPercent'] is None for r in result['groups'])==17)
        units.uncheck()
        ok('confirmation change drops output',run.is_disabled() and not output.count())
        current['tables']['FRM'][0]['Name']='Retention factor exception'
        current['tables']['DRF'][0]['Fat']=.7
        load(current)
        cover.check();units.check();run.click()
        fd.locator('[data-food-issue="food-retention"]').wait_for()
        ok('unsupported retention does not reuse earlier numbers',not output.count())
        ok('no runtime error, upload or external request',not errors and not external)
        context.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:4173')
    args=parser.parse_args()
    checks=[]
    def check(name,passed):
        assert passed,name
        checks.append(name)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        verify_annual_food(browser,args.url,check)
        version=browser.version
        browser.close()
    print(json.dumps({'count':len(checks),'browser':version,'checks':checks},indent=2))
