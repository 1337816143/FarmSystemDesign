"""Annual FarmDESIGN browser checks; all inputs used for calculations are fabricated."""
import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def verify_annual(browser, base, out, check):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    code=('import {syntheticAnnualExample} from "./tests/fixtures/farmdesign-annual-synthetic.mjs";'
          'console.log(JSON.stringify(syntheticAnnualExample()));')
    fixture=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))
    site=base.rstrip('/')+'/'
    entry=site+'?fd=browser#farmdesign'
    origin=urlsplit(site).netloc
    runs=[]
    for width,lang,offline in ((1400,'en',False),(390,'both',False),(390,'zh',True)):
        context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
        page=context.new_page();page.set_default_timeout(18000)
        outside=[];errors=[];serial=0
        def inspect_request(r):
            u=urlsplit(r.url)
            if u.scheme in ('https','http') and (u.netloc!=origin or '/api/' in u.path or r.method!='GET'):
                outside.append(r.url)
        context.on('request',inspect_request);page.on('pageerror',lambda e:errors.append(str(e)))
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        page.goto(entry,wait_until='domcontentloaded')
        fd=page.locator('[data-browser-design]');fd.wait_for()
        def ok(name,value):
            check(f'FarmDESIGN annual {width} {lang} {"offline" if offline else "online"}: {name}',value)
        def tab(name):fd.locator(f'[data-fd-tab="{name}"]').click()
        def form():return fd.locator('[data-annual-form]')
        def field(k):return form().locator('[name="'+k+'"]')
        def button():return form().locator('[data-annual-run]')
        def run(scope):
            button().click();fd.locator('[data-annual-results="'+scope+'"]').wait_for()
        def metric(key):return fd.locator('[data-annual-metric="'+key+'"] .bd-value').inner_text()
        def export():
            with page.expect_download() as dl:fd.locator('[data-fd-action="annual-export"]').click()
            return json.loads(Path(dl.value.path()).read_text())
        def load(doc,issue=None):
            nonlocal serial
            serial+=1
            doc=json.loads(json.dumps(doc));name=f'Fabricated annual farm {width}-{serial}'
            doc['tables']['FRM'][0]['Name']=name
            fd.locator('#fd-import').set_input_files({'name':'synthetic.json','mimeType':'application/json',
                                                     'buffer':json.dumps(doc).encode()})
            fd.locator('#fd-case option[value=""]:checked').filter(has_text=name).wait_for(state='attached')
            tab('annual')
            (fd.locator('[data-annual-ineligible="'+issue+'"]') if issue else form()).wait_for()
            return doc
        if offline:
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            ok('annual evaluator cached before any run',page.evaluate("async()=>Boolean(await caches.match('./src/farmdesign/annual-structure.js'))"))
            context.set_offline(True);page.reload(wait_until='domcontentloaded');fd.wait_for()
        tab('annual')
        ok('old published example not accepted for annual calculation',
           fd.locator('[data-annual-ineligible="document-version-mode"]').is_visible())

        d=json.loads(json.dumps(fixture['data']));d['annualDeclaration']=fixture['declaration']
        source=load(d)
        ok('input claim does not authorize finance or coverage',button().is_disabled() and not field('finance').is_checked())
        ok('all 24 source tables appear in the review',form().locator('.bd-annual-counts li').count()==24)
        field('coverage').check();run('annual-labour-only')
        work=export()
        ok('labour has nine h/year values; both monetary rows null',
          sum(m['unit']=='h/year' and m['status']=='finite' for m in work['result']['metrics'])==9 and
          sum(m['value'] is None and m['unit'] is None and m['status']=='unavailable' for m in work['result']['metrics'])==2)
        field('finance').check()
        field('currency-mode').select_option('declared-three-letter-code')
        field('currency-source').fill('USD');field('no-other-ledgers').check()
        field('FRT-0').select_option('kg/tonne');run('annual-labour-only')
        ok('missing pesticide declaration withholds money',fd.locator('[data-annual-finance-withheld="price-units-unconfirmed"]').is_visible())
        field('PST-0').select_option('litre/litre')
        ok('changed declaration drops old results and export',not fd.locator('[data-annual-results],[data-fd-action="annual-export"]').count())
        run('annual-labour-and-budget');record=export()
        ok('hand check: 470 USD/year profit, 446 USD/year budget displayed',
            metric('EconResults.OperatingProfit')=='470' and metric('Budget.FreeBudget')=='446')
        values={row['key']:row['value'] for row in record['result']['metrics']}
        ok('all hand-checked raw metrics and unit pairs retained',record['declaration']==fixture['declaration'] and
            all(values[k]==v for k,v in fixture['expect'].items()) and
            record['result']['diagnostics']['EconResults.ManureCosts']==50 and
            record['result']['diagnostics']['EconResults.PesticideCosts']==8)
        canonical=json.dumps(source,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
        ok('export has exact input digest, no underlying tables, and no native/search claim',
            record['sourceInputDigest']==hashlib.sha256(canonical).hexdigest() and 'document' not in record and
            'tables' not in record and record['searchEligible'] is False and record['result']['nativeParity'] is False)
        ok('indicator, numbers and units fit without horizontal scrolling',
            page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
            fd.locator('.bd-annual-result-table').evaluate('e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll("td")].every(c=>c.getBoundingClientRect().right<=e.getBoundingClientRect().right+1)'))
        if lang!='en':
            ok('selected language mode applied','年度核算结果 / Annual results' in fd.inner_text() if lang=='both'
               else '年度核算结果' in fd.inner_text())
        if not offline:fd.locator('[data-annual-results]').screenshot(path=str(out/f'farmdesign-annual-{width}-{lang}.png'))
        field('finance').uncheck();field('finance').check()
        ok('re-enabling finance does not remember hidden declarations',field('FRT-0').input_value()=='' and
           field('PST-0').input_value()=='' and field('currency-source').input_value()=='')
        if not offline:
            tab('input');area=fd.locator('[data-fd-field="Area"]')
            area.fill('2.25');area.press('Tab');tab('annual')
            ok('input edits invalidate finance and annual export',button().is_disabled() and
               not field('finance').is_checked() and not fd.locator('[data-fd-action="annual-export"]').count())
            x=json.loads(json.dumps(d))
            x['tables']['HMR'][0].update(RegularLaborInput=5,CasualLaborInput=2)
            x['tables']['ECN'][0]['Currenc']=None
            load(x);field('coverage').check();run('annual-labour-only')
            ok('no usable currency leaves amounts uncalculated; negative hours retained',
               not field('finance').count() and metric('Labour.HouseholdLeisureTime')=='-21' and
               fd.locator('[data-annual-finance-withheld="missing-currency"]').is_visible())
            x['tables']['HMR'][0]['_Number']=2
            load(x,'household-size')
            ok('more than one member does not show stale results',not fd.locator('[data-annual-results]').count())
            x['tables']['HMR'][0]['_Number']=1;del x['tables']['DRF']
            load(x,'table-set')
            ok('missing table is not assumed as zero',not fd.locator('[data-annual-results]').count())
            if lang=='en':
                load(d);field('coverage').check()
                page.evaluate('''()=>{
                  const d=crypto.subtle.digest.bind(crypto.subtle);
                  crypto.subtle.digest=(...x)=>new Promise((resolve,reject)=>setTimeout(()=>d(...x).then(y=>{
                    window.__annualDigestDone=true;resolve(y);
                  },reject),600));
                }''')
                button().click()
                fd.locator('#fd-case').select_option('80');tab('annual')
                page.wait_for_function('window.__annualDigestDone===true')
                ok('previous project running late cannot reattach result',fd.locator('[data-annual-ineligible]').is_visible() and
                   not fd.locator('[data-annual-results],[data-fd-action="annual-export"]').count())
            else:fd.locator('#fd-case').select_option('80')
            tab('setup')
            fields=fd.locator('select[data-bd-list="objectives"] option').evaluate_all('(rows)=>rows.map(r=>r.value)')
            ok('annual measures stay out of existing area-search controls',bool(fields) and
               not any(k in ('EconResults.OperatingProfit','Budget.FreeBudget') for k in fields))
        ok('no nonstatic calls, uploads or page errors',not outside and not errors)
        runs.append({'viewport':width,'language':lang,'offline':offline,'profit':470,'budget':446,
                     'originalModelExecuted':False,'externalRequests':len(outside),'pageErrors':len(errors)})
        context.close()
    (out/'farmdesign-annual-browser.json').write_text(json.dumps(runs,indent=2)+'\n')
    return runs


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',required=True);parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args();passed=[]
    def check(name,value):
        assert value,name
        passed.append(name)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        version=browser.version
        runs=verify_annual(browser,args.url,args.output,check)
        browser.close()
    print(json.dumps({'passed':len(passed),'checks':passed,'browser':version,'runs':runs},ensure_ascii=False,indent=2))
