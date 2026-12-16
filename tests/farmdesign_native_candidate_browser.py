"""Isolated browser regression: public cases and fabricated annual fixtures only."""
import argparse
import functools
import json
import os
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--built', action='store_true')
args = parser.parse_args()
out = args.output.resolve()
out.mkdir(exist_ok=True, parents=True)
site = root / '_site' if args.built else root
script = """
import {syntheticAnnualHerd} from './tests/fixtures/farmdesign-herd-synthetic.mjs';
import {syntheticAnnualExample} from './tests/fixtures/farmdesign-annual-synthetic.mjs';
import {artificialLand} from './tests/fixtures/farmdesign-land-fabricated.mjs';
import {feedDemo} from './farmdesign-feed/demo.mjs';
const herd=syntheticAnnualHerd().data,budget=syntheticAnnualExample().data,feed=feedDemo();
const edit=(d,id,entity,variable,obj,max)=>({DvrID:id,CasID:d.farmId,ObjID:obj,EntityType:entity,Variable:variable,Minimum:0,Maximum:max,ExactUse:false});
const role=(d,k,name,v,min,max)=>({OuvID:25,CasID:d.farmId,EntityType:k,ObjName:name,Variable:v,Minimum:min,Maximum:max,Constrain:true,Objective:true,Direction:1,Original:99999999});
herd.tables.ANM[0].Name='<img src=x onerror=bad()>';
herd.optimization={variables:[edit(herd,71,'Animal','Number',1,100),edit(herd,55,'Animal','Number',2,100)],
 indicators:[role(herd,'sLabour','LabourBalance.Balance','Regular',11,13)]};
budget.tables.FRT[0].Price=2;
budget.tables.FRT[0].Name='Test nutrient';
budget.tables.PST[0].Name='Test pesticide';
budget.optimization={variables:[edit(budget,32,'Fertilizer','AmountFertilizer',1,100)],
 indicators:[role(budget,'EconomicResults','EconomicResults','OperatingProfit',470,470)]};
feed.optimization.variables=[edit(feed,3,'CropProduct','ToAnimals',1,5)];
feed.optimization.indicators.push({...feed.optimization.indicators[2],Variable:'CP'});
for(const [i,row] of feed.optimization.indicators.entries())Object.assign(row,{OuvID:i+1,Objective:false});
Object.assign(herd.tables.ANM[0],{BeddingSupplied:0});
herd.optimization.variables.push(edit(herd,66,'Animal','BeddingSupplied',1,5));
budget.optimization.variables.push(edit(budget,40,'CropProduct','ToHomeUse',1,20));
budget.optimization.indicators.push(
 {...role(budget,'SumArea','Farm','Area',1,3),OuvID:26,Objective:false},
 {...role(budget,'sLabour','LabourBalance.Balance','Regular',0,20),OuvID:27,Objective:false});
const land=artificialLand(6);
land.tables.ECN[0].HiredRegularLabor=1;
land.optimization.variables.push(edit(land,65,'Economics','HiredRegularLabor',1,20));
console.log(JSON.stringify({herd,budget,feed,land}));
"""
examples = json.loads(subprocess.check_output(['node','--input-type=module','-e',script], cwd=root))


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(site)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base = 'http://127.0.0.1:' + str(server.server_address[1])
url = base + '/?fd=browser#farmdesign'


def verify(browser, width, lang, offline):
    context = browser.new_context(viewport={'width':width,'height':930},accept_downloads=True)
    context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
    page = context.new_page()
    page.set_default_timeout(15000)
    failures, checks = [], []
    page.on('pageerror',lambda e: failures.append(str(e)))
    context.on('request',lambda r: failures.append(r.url) if urlsplit(r.url).scheme in ('http','https') and
               (urlsplit(r.url).netloc!=urlsplit(base).netloc or '/api/' in r.url or r.method!='GET') else None)
    page.goto(url)
    fd = page.locator('[data-browser-design]')
    fd.wait_for()

    def ok(check, msg):
        if not check:
            raise AssertionError((width,lang,msg,failures))
        checks.append(msg)

    def tab(name):
        fd.locator('[data-fd-tab="'+name+'"]').click()

    def open_review():
        tab('land')
        ok(not fd.locator('[data-fdr-input]').count(), 'optional closed panel')
        fd.locator('[data-fdr-panel] > summary').click()
        fd.locator('[data-fdr-report]').wait_for()

    def data(key):
        return fd.locator('[data-fdr-'+key+']')

    def snapshot():
        return page.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")

    def load(name):
        src = examples[name]
        fd.locator('#fd-import').set_input_files({'name':name+'.json','mimeType':'application/json','buffer':json.dumps(src).encode()})
        page.wait_for_function("id=>JSON.parse(localStorage.getItem('farmsystem-farmdesign-browser-v1')).document.farmId===id",arg=src['farmId'])
        saved = snapshot()
        open_review()
        return saved

    def download(key):
        with page.expect_download() as info:
            data(key).click()
        return json.loads(info.value.path().read_text(encoding='utf8'))

    def show_form(selector):
        form = fd.locator(selector)
        form.evaluate("e=>{e.closest('details').open=true}")
        form.wait_for()
        return form

    def edit(field,value):
        data('value="'+str(field)+'"').fill(str(value))
        ok(not data('report').count() and not data('copy').count(), 'edits clear previous results')
        data('check').click()
        data('report').wait_for()

    if offline:
        page.wait_for_function('!!navigator.serviceWorker.controller')
        context.set_offline(True)
        page.reload()
        fd.wait_for()
        ok(page.evaluate("""async()=>!navigator.onLine&&
            !!await caches.match('./src/farmdesign/native-candidate-review.js')&&
            !!await caches.match('./src/farmdesign/native-candidate-panel.js')&&
            !!await caches.match('./docs/FARMDESIGN_SAVED_DECISIONS.md')"""),'offline review assets')
    open_review()
    report = download('report-download')
    ok(report['counts']['active']==12 and report['counts']['checked']==1,'saved public roles and current land only')
    ok(report['wholeFarmFeasibility']=='not-assessed' and not report['nativeParity'],'no solver verdict')
    ok(data('copy').count()==0,'no unchanged copy')
    saved=load('land')
    data('use-land').click()
    ok(data('report').count()==1 and data('note').inner_text(),'empty selection leaves trial intact')
    data('value="65"').fill('9')
    fd.locator('[data-land-run]').click()
    page.wait_for_function("!!document.querySelector('[data-land-detail] table')")
    with page.expect_download() as info:
        fd.locator('[data-land-download]').click()
    land=json.loads(info.value.path().read_text(encoding='utf8'))
    data('use-land').click()
    trial=download('copy')
    ok(trial['tables']['RCR']==land['tables']['RCR']!=examples['land']['tables']['RCR'],'selected points copied')
    ok(trial['tables']['ECN'][0]['HiredRegularLabor']==9,'retains other trial decisions')
    ok(download('report-download')['counts']['checked']==3,'checks copied land rows')
    fd.locator('[data-land-choice]').select_option('0')
    page.wait_for_function("document.querySelector('[data-land-detail]')?.querySelectorAll('table').length===1")
    ok(download('copy')==trial,'selection is not an automatic write')
    data('use-land').click()
    ok(download('report-download')['changedCount']==1,'replacing areas reruns all checks')
    ok(saved==snapshot(),'land trial stays separate')
    saved = load('herd')
    ok(data('input').locator('img').count()==0 and '<img' in data('input').inner_text(),'escaped names')
    ok(data('input').locator('[data-fdr-value]').count()==2 and
       not data('value="55"').count(),'derived herd protected')
    ok('kg DM/head/day' in data('input').inner_text(),'dry bedding label')
    data('value="71"').fill('41.5')
    data('check').click()
    ok(not data('report').count() and not data('copy').count(),'invalid headcount protected')
    edit(71,42)
    copied = download('copy')
    ok(copied['tables']['ANM'][0]['AnmNumber']==42,'non-area edit exported')
    copied['tables']['ANM'][0]['AnmNumber']=41
    ok(copied==examples['herd'],'all other input retained')
    form=show_form('[data-fdr-forms] [data-herd-annual-form]')
    for box in form.locator('input[type=checkbox]').all():
        box.check()
    form.locator('button[type=submit]').click()
    report=download('report-download')
    row=report['rows'][0]
    ok(row['value']==9 and row['status']=='below' and row['lowerMargin']==-2,'edited annual labour in hours')
    ok(report['changedCount']==1 and report['counts']['dual']==1,'dual role not double counted')
    form.locator('input').first.uncheck()
    withdrawn=download('report-download')
    ok(withdrawn['counts']['checked']==0 and not withdrawn['sources'] and
       withdrawn['rows'][0]['value'] is None,'withdrawn labour clears its result')
    data('reset').click()
    data('report').wait_for()
    ok(not data('copy').count() and data('value="71"').input_value()=='41','restore original')
    ok(saved==snapshot(),'no write on herd trial')
    saved=load('budget')
    ok('kg DM/year' in data('input').inner_text(),'annual crop product label')
    edit(32,24)
    labour=show_form('[data-fdr-forms] [data-herd-annual-form]')
    for box in labour.locator('input[type=checkbox]').all():
        box.check()
    labour.locator('button[type=submit]').click()
    prior=download('report-download')
    ok(prior['counts']['checked']==2 and prior['rows'][2]['value']==18,'land and labour before finance')
    form=show_form('[data-fdr-forms] [data-annual-form]')
    for name in ['coverage','finance','no-other-ledgers']:
        form.locator('[name="'+name+'"]').check()
    form.locator('[name="currency-mode"]').select_option('literal-source-only')
    form.locator('[name="currency-source"]').fill('USD')
    form.locator('[name="FRT-0"]').select_option('kg/kg')
    form.locator('[name="PST-0"]').select_option('litre/litre')
    form.locator('button[type=submit]').click()
    row=download('report-download')['rows'][0]
    ok(row['value']==472 and row['status']=='above' and row['upperMargin']==-2,'fresh trial profit with unit confirmation')
    form.locator('[name="FRT-0"]').select_option('kg/tonne')
    ok(download('report-download')==prior,'withdrawn finance keeps land and labour')
    form.locator('button[type=submit]').click()
    ok(download('report-download')==prior,'failed finance keeps land and labour')
    ok('单价分母' in data('note').inner_text() or
       'unit-price' in data('note').inner_text(),'failed branch has a visible error')
    form.locator('[name="FRT-0"]').select_option('kg/kg')
    form.locator('button[type=submit]').click()
    ok(download('report-download')['counts']['checked']==3,'new valid finance can be confirmed')
    labour.locator('input').first.uncheck()
    left=download('report-download')
    ok(left['counts']['checked']==2 and left['rows'][0]['value']==472 and
       left['rows'][2]['value'] is None,'withdrawing labour keeps profit and land')
    ok(saved==snapshot(),'no write on profit trial')
    saved=load('feed')
    edit(3,3)
    form=show_form('[data-fdr-intake]')
    for box in form.locator('input').all():
        box.check()
    form.locator('button[type=submit]').click()
    partial=download('report-download')
    ok(partial['counts']['checked']==2 and partial['rows'][0]['value']==-6.25,'intake changes with relative weight')
    energy=data('energy').locator('form')
    for box in energy.locator('input').all():
        box.check()
    energy.locator('button[type=submit]').click()
    energy_rows=download('report-download')['rows']
    ok([r['group'] for r in energy_rows]==['intake','intake','energy','energy'],'both feed roles')
    ok(data('panel').evaluate('e=>e.scrollWidth<=e.clientWidth+2') and
       page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'no horizontal page overflow')
    local_text=data('results').inner_text()
    ok('GrazingPeriod.Deviation' not in local_text and '≈' in local_text and
       ('能量偏差' in local_text if lang=='zh' else 'Energy deviation' in local_text),'translated indicators and precision')
    data('results').screenshot(path=str(out/f'candidate-{width}-{lang}.png'))
    energy.locator('input').first.uncheck()
    ok(download('report-download')==partial,'withdrawn energy preserves intake')
    form.locator('input').first.uncheck()
    none=download('report-download')
    ok(none['counts']['checked']==0 and not none['sources'] and
       not energy.count(),'withdrawn intake clears energy')
    ok(saved==snapshot(),'no write on feed trial')
    tab('annual')
    ok(not data('panel').count(),'unmounted')
    open_review()
    ok(not data('copy').count() and not data('forms').locator('input:checked').count(),'fresh review after tab change')
    ok(not failures,'no unexpected request or page error')
    context.close()
    return {'width':width,'language':lang,'offline':offline,'passed':len(checks),'checks':checks}


try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        report=[verify(browser,*params) for params in [(1400,'en',False),(390,'both',False),(390,'zh',True)]]
        browser.close()
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print('Decision review:',sum(r['passed'] for r in report),'checks across',len(report),'sessions.')
finally:
    server.shutdown()
    server.server_close()
