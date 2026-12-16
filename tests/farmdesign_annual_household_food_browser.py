"""Browser checks for the isolated food ledger. Inputs here are entirely fabricated."""
import argparse
import json
import os
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PAGES_PREFIX='/FarmSystemDesign'


class PagesHandler(SimpleHTTPRequestHandler):
    prefix=PAGES_PREFIX

    def translate_path(self,path):
        return super().translate_path(path[len(self.prefix):])

    def do_GET(self):
        if not urlsplit(self.path).path.startswith(self.prefix+'/'):
            return self.send_error(404)
        return super().do_GET()

    def do_HEAD(self):
        if not urlsplit(self.path).path.startswith(self.prefix+'/'):
            return self.send_error(404)
        return super().do_HEAD()

    def log_message(self,*args):
        pass

def verify_annual_food(browser,base,check,*,strict=False):
    script=('import {householdFoodExample} from "./src/farmdesign/annual-household-food-demo.js";'
            'console.log(JSON.stringify(householdFoodExample()));')
    case=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=ROOT))
    base=base.rstrip('/')+'/'
    origin=urlsplit(base).netloc
    scope=urlsplit(base).path
    if strict:
        assert scope==PAGES_PREFIX+'/'
    dimensions=((1280,'en',False),(390,'both',True),(360,'zh',True)) if strict else (
        (1280,'en',False),(390,'both',False),(360,'zh',True))
    for width,lang,offline in dimensions:
        context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        errors,external=[],[]
        def forbidden(request):
            u=urlsplit(request.url)
            return u.scheme in ('http','https') and (u.netloc!=origin or request.method!='GET' or
                '/api/' in u.path or (strict and not u.path.startswith(scope)))
        def observe(request):
            if forbidden(request):external.append(request.url)
        context.on('request',observe)
        if strict:
            context.route('**/*',lambda route:route.abort() if forbidden(route.request) else route.continue_())
        def new_page():
            p=context.new_page()
            p.set_default_timeout(18000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            return p
        page=new_page()
        page.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
        fd=page.locator('[data-browser-design]')
        fd.wait_for()
        def ok(msg,cond):
            check(f'Annual food {width} {lang} {"offline" if offline else "online"}: {msg}',cond)
        if offline:
            page.wait_for_function('navigator.serviceWorker.controller!==null',timeout=35000)
            if strict:
                ok('scope and worker script are project-relative',
                   page.evaluate('navigator.serviceWorker.controller.scriptURL')==base+'sw.js')
            ok('engine, example, controls and notes cached',page.evaluate("""async()=>{
                const paths=['contract','panel','demo'].map(k=>'./src/farmdesign/annual-household-food-'+k+'.js');
                paths.push('./src/farmdesign/annual-household-food.js','./docs/FARMDESIGN_HOUSEHOLD_FOOD.md');
                return (await Promise.all(paths.map(p=>caches.match(p)))).every(r=>r&&r.ok);
            }"""))
            if strict:page.close()
            context.set_offline(True)
            if strict:
                page=new_page()
                page.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
                fd=page.locator('[data-browser-design]')
            else:page.reload(wait_until='domcontentloaded')
            page.wait_for_function('!navigator.onLine && !!navigator.serviceWorker.controller')
            fd.wait_for()
            if strict:
                ok('fresh tab loads from scoped worker with network disabled',
                   page.evaluate('[location.pathname,navigator.onLine,navigator.serviceWorker.controller.scriptURL]')==
                   [scope,False,base+'sw.js'])
        def tab():
            fd.locator('[data-fd-tab="annual"]').click()
        tab()
        form=fd.locator('[data-annual-food-form]')
        run=form.locator('[data-food-run]')
        output=fd.locator('[data-food-results]')
        sources=output.locator('[data-food-source-split]')
        initial=fd.locator('#fd-case').input_value()
        def downloaded():
            with page.expect_download() as download:
                output.locator('[data-fd-action="annual-food-export"]').click()
            return json.loads(download.value.path().read_text()),download.value.suggested_filename
        ok('older project is never calculated',form.locator('[name="food-example"]').count()==1 and not form.locator('[name="food-coverage"]').count())
        run.click()
        output.wait_for()
        ok('example is labelled and keeps the active project',fd.locator('#fd-case').input_value()==initial and
           ('Illustrative data' if lang=='en' else '虚构示例') in output.locator('h2').inner_text())
        sample,filename=downloaded()
        ok('sample export is distinct',sample['inputSource']=='synthetic-example' and filename=='farmdesign-food-example.json')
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
        captions={'en':['Annual supply by source'],'zh':['按来源查看年供给量'],
                  'both':['Annual supply by source','按来源查看年供给量']}[lang]
        ok('annual split has an accessible, initially closed summary',
           sources.count()==1 and all(x in sources.locator('summary').inner_text() for x in captions) and
           not sources.locator('[data-food-source-own]').first.is_visible())
        sources.locator('summary').click()
        ok('annual split shows aggregate food and nutrient amounts with original units',
           sources.locator('[data-food-source-group]').count()==2 and
           sources.locator('[data-food-source-nutrient]').count()==4 and
           '2,450' in sources.locator('[data-food-source-nutrient="Protein"] [data-food-source-own]').inner_text() and
           '2,000' in sources.locator('[data-food-source-nutrient="Protein"] [data-food-source-complement]').inner_text() and
           'mg/year' in sources.locator('[data-food-source-nutrient="Phosphorus"]').inner_text())
        ok('numeric home supply and production tables fit',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
           output.evaluate('(r)=>r.scrollWidth<=r.clientWidth+1') and
           output.evaluate("""r=>Array.from(r.querySelectorAll('td')).every(x=>x.scrollWidth<=x.clientWidth+1)"""))
        report,_=downloaded()
        result=report['result']
        ok('download is scoped and project-bound',report['inputSource']=='current-document' and
           report['sourceInputDigest']!=sample['sourceInputDigest'] and
           result['native']==result['nativeParity']==result['searchEligible']==False and
           result['adequacy'] is None and result['demand'] is None and result['dietaryDiversity'] is None and
           'tables' not in report and 'Synthetic home use B' not in json.dumps(report))
        ok('no percentages for empty categories',sum(r['selfSupplyPercent'] is None for r in result['groups'])==17)
        split=result['supplyBySource']
        ok('download distinguishes modelled aggregate sources and no per-product or spending record',
           split['method']=='annual-allocation-by-modelled-farm-share' and
           set(split)=={'method','householdMembers','groups','nutrients'} and
           len(split['groups'])==19 and len(split['nutrients'])==4 and
           next(r for r in split['nutrients'] if r['key']=='Protein')['estimatedPurchaseComplement']==2000)
        units.uncheck()
        ok('confirmation change drops output',run.is_disabled() and not output.count())

        def variant(name,edit):
            d=json.loads(json.dumps(current))
            d['tables']['FRM'][0]['Name']=name
            edit(d['tables'])
            load(d)
            ok(name+': same ID does not preserve previous input confirmations or results',
               not output.count() and run.is_disabled() and not cover.is_checked() and not units.is_checked())
            cover.check();units.check();run.click()

        if strict:
            def duplicate(t):
                t['PRD'][0]['Name']='Synthetic duplicated fruit label'
                t['PRD'].append(dict(t['PRD'][0],PrdID=2,FreshYield=400,ToHomeUse=25))
            variant('Synthetic same-named products by separate IDs',duplicate)
            output.wait_for()
            duplicate_report,_=downloaded()
            other=next(r for r in duplicate_report['result']['supplyBySource']['groups'] if r['group']=='Other fruits')
            ok('name collision keeps opposing product allocations separate before aggregation',
               other['farmSourced']==200 and other['estimatedPurchaseComplement']==100 and
               all(row['unit']=='kg fresh/year' for row in split['groups']))
            sources.locator('summary').click()
            ok('no raw product names in aggregate source view or export',
               'Synthetic duplicated fruit label' not in sources.inner_text() and
               not any(x in json.dumps(duplicate_report) for x in ['Synthetic duplicated fruit label','PrdID','AprID']))

            def sentinel(t):
                t['DRI'].append({'DriID':1,'Age':30,'Protein':-99999,'Fat':5,'Phosphorus':-99999,'Potassium':12})
            variant('Synthetic missing reference intakes',sentinel)
            output.wait_for()
            sentinel_report,_=downloaded()
            ok('negative intake placeholders do not turn into zero demand or change supply',
               sentinel_report['result']==result and sentinel_report['sourceInputDigest']!=report['sourceInputDigest'] and
               not any(x in json.dumps(sentinel_report) for x in ['-99999','-36499635','DietaryEnergy']))

            def empty(t):
                t['APR'][0]['ToHomeUse']=t['PRD'][0]['ToHomeUse']=0
            variant('Synthetic zero household allocations',empty)
            output.wait_for()
            empty_result=downloaded()[0]['result']
            ok('zero supply keeps both amounts zero, percentages null and source view closed',
               not sources.count() and all(row['selfSupplyPercent'] is None for row in empty_result['groups']+empty_result['nutrients']) and
               all(row['farmSourced']==row['estimatedPurchaseComplement']==0 for row in
                   empty_result['supplyBySource']['groups']+empty_result['supplyBySource']['nutrients']))

            def shortage(t):t['APR'][0]['ToAnimals']=30
            variant('Synthetic competing animal and household shortage',shortage)
            fd.locator('[data-food-issue="food-mixed-shortage"]').wait_for()
            ok('unresolved allocation of a scarce animal product produces no source figures',not output.count())

        multiple=json.loads(json.dumps(current))
        multiple['tables']['FRM'][0]['Name']='Synthetic household size outside source split'
        multiple['tables']['HMR'][0]['_Number']=2
        load(multiple)
        cover.check();units.check();run.click()
        output.wait_for()
        ok('multiple members preserve primary table but do not display source split',
           output.locator('[data-food-group]').count()==2 and not output.locator('[data-food-source-split]').count())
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
    parser.add_argument('--built',action='store_true')
    parser.add_argument('--pages-mount',action='store_true')
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    if args.built!=args.pages_mount:parser.error('--built and --pages-mount must be used together')
    checks=[]
    def check(name,passed):
        assert passed,name
        checks.append(name)
    def run(url):
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
            try:
                verify_annual_food(browser,url,check,strict=args.pages_mount)
                return browser.version
            finally:
                browser.close()
    if args.built:
        site=ROOT/'_site'
        assert (site/'offline-manifest.json').exists(),'build the exact candidate first'
        with ThreadingHTTPServer(('127.0.0.1',0),partial(PagesHandler,directory=str(site))) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:version=run('http://127.0.0.1:'+str(server.server_port)+PAGES_PREFIX+'/')
            finally:server.shutdown()
    else:
        version=run(args.url)
    summary={'count':len(checks),'browser':version,'pagesPrefix':PAGES_PREFIX+'/' if args.pages_mount else None,
             'testedFixtures':'fabricated only','checks':checks}
    if args.output:
        args.output.parent.mkdir(exist_ok=True,parents=True)
        args.output.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(summary,ensure_ascii=False,indent=2))
