"""Smoke and offline checks for annual animal products using fabricated inputs."""
import argparse
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]


def verify_annual_animal_products(browser,base,check):
    script=('import {syntheticAnimalProducts} from "./tests/fixtures/farmdesign-animal-products-synthetic.mjs";'
            'console.log(JSON.stringify(syntheticAnimalProducts()));')
    case=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=ROOT))
    base=base.rstrip('/')+'/'
    origin=urlsplit(base).netloc
    for width,lang,offline in ((1440,'en',False),(390,'both',False),(390,'zh',True)):
        context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        errors,external=[],[]
        def observe(request):
            u=urlsplit(request.url)
            if u.scheme in ('http','https') and (u.netloc!=origin or request.method!='GET' or '/api/' in u.path):
                external.append(request.url)
        context.on('request',observe)
        page=context.new_page()
        page.set_default_timeout(18000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
        fd=page.locator('[data-browser-design]')
        fd.wait_for()
        def ok(msg,cond):
            check(f'Annual APR {width} {lang} {"offline" if offline else "online"}: {msg}',cond)
        if offline:
            page.wait_for_function('navigator.serviceWorker.controller!==null')
            ok('animal product modules are cached together',page.evaluate("""async()=>
                Boolean(await caches.match('./src/farmdesign/annual-animal-products-contract.js'))&&
                Boolean(await caches.match('./src/farmdesign/annual-animal-products-panel.js'))"""))
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            fd.wait_for()
        def tab():
            fd.locator('[data-fd-tab="annual"]').click()
        tab()
        form=fd.locator('[data-annual-products-form]')
        ok('4.21.5.0 public inputs cannot use the 4.21.7.0 APR panel',not form.count())
        def load(d):
            source={'name':'synthetic-apr.json','mimeType':'application/json','buffer':json.dumps(d).encode()}
            fd.locator('#fd-import').set_input_files(source)
            fd.locator('#fd-case option[value=""]:checked').filter(has_text=d['tables']['FRM'][0]['Name']).wait_for(state='attached')
            tab()
        load(case['data'])
        submit=form.locator('[data-annual-products-run]')
        coverage=form.locator('[name="apr-coverage"]')
        units=form.locator('[name="apr-units"]')
        ok('no confirmation assumed',submit.is_disabled())
        coverage.check()
        ok('coverage alone is insufficient',submit.is_disabled())
        units.check()
        submit.click()
        result=fd.locator('[data-annual-products-results]')
        result.wait_for()
        ok('all three product entries are displayed',result.locator('[data-annual-product]').count()==3)
        result.locator('[data-annual-product="1"] summary').click()
        ok('signed surplus is shown for the right product',result.locator('[data-annual-product="1"] [data-annual-products-metric="netImportFresh"] .bd-value').inner_text()=='-128.5')
        with page.expect_download() as dl:
            result.locator('[data-fd-action="annual-products-export"]').click()
        report=json.loads(Path(dl.value.path()).read_text())
        ok('two feed periods, household use, gross needs and surplus agree with hand calculations',
            all(abs(report['result']['totals'][k]-v)<=1e-10 for k,v in case['expect'].items()))
        ok('export does not include input data or imply optimization/native results',
            'tables' not in report and 'document' not in report and
            report['result']['native'] is False and report['searchEligible'] is False)
        ok('no horizontal page overflow and the selected language appears',
            page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
            ('年度畜产品鲜量' in fd.inner_text() if lang!='en' else 'Annual animal products' in fd.inner_text()))
        units.uncheck()
        ok('changing a declaration discards the result',not result.count() and submit.is_disabled())
        malformed=json.loads(json.dumps(case['data']))
        malformed['tables']['FRM'][0]['Name']='Invented inconsistent APR'
        malformed['tables']['APR'][0]['MarketableProportion']=.7
        load(malformed)
        coverage.check()
        units.check()
        submit.click()
        fd.locator('[data-annual-products-issue="apr-carcass-marketability-conflict"]').wait_for()
        ok('unverified meat fractions withhold results',not result.count())
        fd.locator('#fd-case').select_option('80')
        tab()
        ok('switching projects clears previous errors',not fd.locator('[data-annual-products-issue]').count())
        ok('no browser errors, write requests or third party calls',not errors and not external)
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
        verify_annual_animal_products(browser,args.url,check)
        version=browser.version
        browser.close()
    print(json.dumps({'count':len(checks),'browser':version,'checks':checks},indent=2))
