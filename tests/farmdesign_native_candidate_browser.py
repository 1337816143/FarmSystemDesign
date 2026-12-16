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
parser.add_argument('--pages-mount', action='store_true')
args = parser.parse_args()
out = args.output.resolve()
out.mkdir(exist_ok=True, parents=True)
site = root / '_site' if args.built else root
script = """
import {trialGoals} from './tests/fixtures/farmdesign-goals-synthetic.mjs';
import {syntheticAnnualHerd} from './tests/fixtures/farmdesign-herd-synthetic.mjs';
import {syntheticAnnualExample} from './tests/fixtures/farmdesign-annual-synthetic.mjs';
import {artificialLand} from './tests/fixtures/farmdesign-land-fabricated.mjs';
import {input as nutrientDemo,soilDemo} from './farmdesign-nutrients/demo.mjs';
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
const nutrient=nutrientDemo();
nutrient.optimization.variables=[edit(nutrient,31,'Fertilizer','AmountFertilizer',1,500),edit(nutrient,94,'RotationCrop','Area',1,6)];
nutrient.optimization.indicators.push({...role(nutrient,'SumArea','Farm','Area',2,3),Objective:false},
 {...role(nutrient,'sNPK','NutrientFlow.SoilLosses','N',-100,100),OuvID:26,Objective:false});
const uncertain=structuredClone(nutrient);
uncertain.farmId+=1;
for(const table of Object.values(uncertain.tables))for(const row of table)if('FrmID' in row)row.FrmID=uncertain.farmId;
for(const row of [...uncertain.optimization.variables,...uncertain.optimization.indicators])row.CasID=uncertain.farmId;
uncertain.tables.FRT[0].DMContent=0;
const mixed=soilDemo();
mixed.farmId+=2;
mixed.optimization.variables=structuredClone(nutrient.optimization.variables);
mixed.optimization.indicators.push({...role(mixed,'SumArea','Farm','Area',2,3),Objective:false});
for(const table of Object.values(mixed.tables))for(const row of table)if('FrmID' in row)row.FrmID=mixed.farmId;
for(const row of [...mixed.optimization.variables,...mixed.optimization.indicators])row.CasID=mixed.farmId;
const objectives=trialGoals();
const budgetGoal=structuredClone(budget);
Object.assign(budgetGoal.optimization.indicators[0],{Constrain:false,Weight:0});
const methane=structuredClone(budgetGoal),t=methane.tables;
Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8});
t.MAN=[{ManID:4,FrmID:methane.farmId,FractionToBiogas:0,FractionToFirewood:0}];
Object.assign(t.PRD[0],{PrdID:31,AshContent:20,ToHomeUse:75,ToEnergyProduction:25,DegradationRateEP:.5,FullSelfSupply:true});
methane.optimization.variables=methane.optimization.variables.slice(0,1);
methane.optimization.indicators[0]={...role(methane,'EnergyFlow','EnergyProduction','TotalEnergyProduced',0,3),Constrain:false,Weight:0};
const zeroGas=structuredClone(methane);
zeroGas.tables.MAN[0].FractionToSoil=1;
zeroGas.tables.PRD[0].ToEnergyProduction=0;
zeroGas.optimization.variables=[edit(zeroGas,27,'CropProduct','ToEnergyProduction',31,40)];
console.log(JSON.stringify({herd,budget,feed,land,nutrient,uncertain,mixed,objectives,budgetGoal,methane,zeroGas}));
"""
examples = json.loads(subprocess.check_output(['node','--input-type=module','-e',script], cwd=root))


prefix='/FarmSystemDesign' if args.pages_mount else ''
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return super().translate_path(path[len(prefix):])
    def do_GET(self):
        if prefix and not self.path.startswith(prefix+'/'):return self.send_error(404)
        return super().do_GET()
    def do_HEAD(self):
        if prefix and not self.path.startswith(prefix+'/'):return self.send_error(404)
        return super().do_HEAD()
    def log_message(self, *a):
        pass


server = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(site)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base = 'http://127.0.0.1:' + str(server.server_address[1])
base += prefix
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
        # Several successive fixtures share a farm ID, including methane and zeroGas.
        # Wait for the imported document itself before freezing the no-write snapshot.
        page.wait_for_function("""expected=>{
            const doc=JSON.parse(localStorage.getItem('farmsystem-farmdesign-browser-v1'))?.document;
            return doc?.farmId===expected.farmId&&JSON.stringify(doc)===JSON.stringify(expected);
        }""",arg=src)
        saved = snapshot()
        ok(json.loads(saved)['document']==src,'the saved snapshot matches the newly imported '+name+' project')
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
        ok(page.evaluate('async()=> (await navigator.serviceWorker.ready).scope')==base+'/', 'worker scope matches mount')
        context.set_offline(True)
        page.reload()
        fd.wait_for()
        ok(page.evaluate("""async()=>!navigator.onLine&&
            !!await caches.match('./src/farmdesign/native-candidate-review.js')&&
            !!await caches.match('./src/farmdesign/native-candidate-panel.js')&&
            !!await caches.match('./farmdesign-nutrients/bridge.js')&&
            !!await caches.match('./farmdesign-nutrients/engines/annual-farm-gate.js')&&
            !!await caches.match('./farmdesign-nutrients/engines/annual-soil-losses.js')&&
            !!await caches.match('./src/farmdesign/native-objective-review.js')&&
            !!await caches.match('./src/farmdesign/native-objective-forms.js')&&
            !!await caches.match('./src/farmdesign/annual-crop-energy-objective.js')&&
            !!await caches.match('./farmdesign-nutrients/engines/annual-environmental-objectives.js')&&
            !!await caches.match('./docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md')&&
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
    def balance_inputs():
        form=show_form('[data-fdr-balance]')
        ok(not form.locator('input:checked').count() and form.locator('[name=area]').input_value()=='',
           'new farm gate confirmation starts empty')
        for box in form.locator('input[type=checkbox]').all():
            if box.get_attribute('name')!='gate-limits':
                box.check()
        return form,form.locator('[name=gate-limits]'),form.locator('[name=area]'),form.locator('button[type=submit]')

    saved=load('nutrient')
    initial=download('report-download')
    ok(initial['counts']['checked']==1 and initial['rows'][0]['reason']=='balance-not-confirmed',
       'only land without separate nutrient consent')
    form,limits,area,submit=balance_inputs()
    area.fill('2.5')
    ok(not form.evaluate('f=>f.checkValidity()') and download('report-download')==initial,
       'checking the inputs alone cannot approve the per-hectare limit basis')
    limits.check()
    submit.click()
    verified=download('report-download')
    ok(verified['counts']['checked']==4 and [r['status'] for r in verified['rows']]==
       ['above','within','below','within','unverified'],'NPK bounds and separate land; soil stays unchecked')
    ok([r['unit'] for r in verified['rows'][:3]]==['kg '+e+'/ha/year' for e in 'NPK'] and
       abs(verified['rows'][0]['value']-31.3596)<1e-10,'mass per hectare rather than annual mass')
    ok(not verified['searchEligible'] and verified['wholeFarmFeasibility']=='not-assessed' and
       not verified['nativeParity'],'no optimization claim from five rows')
    ok(form.evaluate('e=>e.scrollWidth<=e.clientWidth+2') and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),
       'nutrient controls fit the viewport')
    limits.uncheck()
    ok(download('report-download')==initial,'withdrawing NPK keeps unrelated land checks')
    limits.check()
    area.fill('3')
    submit.click()
    ok(download('report-download')==initial and ('farm area' in data('note').inner_text() or
       '全场面积' in data('note').inner_text()),'bad area produces a localized error without hiding land')
    area.fill('2.5')
    submit.click()
    ok(download('report-download')==verified,'reconfirmation restores identical margins and declaration digest')
    edit(31,140)
    modified=download('report-download')
    ok(modified['counts']['checked']==1 and not modified['sources'] and
       modified['editedInputDigest']!=verified['editedInputDigest'],'fertilizer edit clears the previous report and basis')
    form,limits,area,submit=balance_inputs()
    limits.check()
    area.fill('2.5')
    submit.click()
    edited=download('report-download')
    ok(abs(edited['rows'][0]['value']-verified['rows'][0]['value']-.4)<1e-10 and
       edited['sources']!=verified['sources'],'changed fertilizer recalculates N/ha and changes the proof digest')
    ok(saved==snapshot(),'nutrient trial and exports leave saved input untouched')
    saved=load('uncertain')
    baseline=download('report-download')
    form,limits,area,submit=balance_inputs()
    limits.check()
    area.fill('2.5')
    submit.click()
    held=download('report-download')
    ok(held['counts']['checked']==1 and all(r['value'] is None and r['reason']=='gate-zero-DM'
       for r in held['rows'][:3]),'positive purchase with zero dry matter never counts as zero NPK')
    ok('干物率为零' in data('results').inner_text() or 'zero dry matter' in data('results').inner_text(),
       'withheld fertilizer row has a visible reason')
    limits.uncheck()
    ok(download('report-download')==baseline and saved==snapshot(),'withdrawing even an unavailable declaration clears its reason')
    saved=load('mixed')
    initial=download('report-download')
    ok(initial['counts']['checked']==1 and initial['counts']['unverified']==6 and
       initial['rows'][3]['reason']=='residual-not-confirmed','separate pending farm and soil checks')
    gate,gate_limits,gate_area,gate_submit=balance_inputs()
    gate_area.fill('2.5')
    gate_limits.check()
    gate_submit.click()
    farm=download('report-download')
    soil=show_form('[data-fdr-residual]')
    ok(farm['counts']['checked']==4 and not soil.locator('input:checked').count() and
       not soil.locator('[name=area]').input_value(),'farm declarations never prefill soil scope or area')
    ok(soil.evaluate('e=>e.scrollWidth<=e.clientWidth+2') and page.evaluate(
       'document.documentElement.scrollWidth<=innerWidth+1'),'soil controls fit the viewport')
    for box in soil.locator('input[type=checkbox]').all():
        if box.get_attribute('name') not in ('loss-limits','loss-signed'):
            box.check()
    consent=soil.locator('[name=loss-limits]')
    signed=soil.locator('[name=loss-signed]')
    soil_area=soil.locator('[name=area]')
    soil_submit=soil.locator('button[type=submit]')
    soil_area.fill('2.5')
    consent.check()
    ok(not soil.evaluate('f=>f.checkValidity()') and download('report-download')==farm,
       'signed terms need their own confirmation')
    signed.check()
    consent.uncheck()
    ok(not soil.evaluate('f=>f.checkValidity()') and download('report-download')==farm,
       'soil limit basis is separate from the farm-gate basis')
    consent.check()
    soil_submit.click()
    both=download('report-download')
    ok([v['group'] for v in both['sources']]==['balance','residual'] and both['counts']['checked']==7,
       'one source per independently checked branch')
    ok(both['rows'][:3]==farm['rows'][:3] and both['rows'][6]==initial['rows'][6] and
       [v['status'] for v in both['rows'][3:6]]==['above','below','within'],'signed soil limits and unchanged balances')
    k=both['rows'][5]
    ok(abs(k['value']+24.593/2.5)<1e-10 and k['unit']=='kg K/ha/year' and k['lowerMargin']>0 and
       k['upperMargin']>0,'negative K residual is not clipped')
    ok('土壤收支残差' in data('results').inner_text() or 'Soil budget residual' in data('results').inner_text(),
       'soil residual label does not imply measured loss')
    ok(not both['searchEligible'] and not both['nativeParity'] and both['wholeFarmFeasibility']=='not-assessed',
       'checking every limit still does not certify native optimization')
    data('results').screenshot(path=str(out/f'nutrients-{width}-{lang}.png'))
    consent.uncheck()
    ok(download('report-download')==farm,'withdrawn soil consent retains farm balances and land')
    consent.check()
    soil_area.fill('3')
    soil_submit.click()
    ok(download('report-download')==farm and ('farm area' in data('note').inner_text() or
       '全场面积' in data('note').inner_text()),'bad soil area does not erase independent checks')
    soil_area.fill('2.5')
    soil_submit.click()
    ok(download('report-download')==both,'soil recalculation restores identical rows')
    gate_limits.uncheck()
    remaining=download('report-download')
    ok(remaining['rows'][:3]==initial['rows'][:3] and remaining['rows'][3:]==both['rows'][3:] and
       remaining['sources']==both['sources'][1:],'withdrawn balance retains soil residuals')
    edit(31,140)
    edited=download('report-download')
    ok(edited['counts']['checked']==1 and not edited['sources'] and
       not data('forms').locator('input[type=checkbox]:checked').count() and
       all(not item.input_value() for item in data('forms').locator('[name=area]').all()),
       'trial fertilizer edit clears both declarations, areas and measurements')
    ok(saved==snapshot(),'mixed trial leaves the original unchanged')
    tab('annual')
    ok(not data('panel').count(),'unmounted')
    open_review()
    ok(not data('copy').count() and not data('forms').locator('input:checked').count(),'fresh review after tab change')
    saved=load('objectives')
    initial=download('goal-download')
    ok(initial['counts']['objectives']==3 and initial['counts']['measured']==0 and
       all(r['value'] is None for r in initial['rows']),'no saved numbers passed off as trial goals')
    gate,gate_limits,gate_area,gate_submit=balance_inputs()
    gate_area.fill('2.5')
    gate_limits.check()
    gate_submit.click()
    before=download('goal-download')
    checks_before=download('report-download')
    ok(before['counts']['measured']==1 and before['counts']['sharedWithLimits']==1 and
       before['rows'][0]['value']==checks_before['rows'][0]['value'],'a shared limit and goal use the same value')
    env=show_form('[data-fdr-goal="environment"]')
    ok(not env.locator('input:checked').count() and not env.locator('[name=area]').input_value()
       and not env.locator('[name=loss-limits]').count(),'environment form has no inherited area, limits or claims')
    ok(env.evaluate('e=>e.scrollWidth<=e.clientWidth+2') and page.evaluate(
       'document.documentElement.scrollWidth<=innerWidth+1'),'environment controls fit the viewport')
    def tick(form):
        form.evaluate("""f=>{for(const e of f.querySelectorAll('input[type=checkbox]'))if(!e.checked)e.click()}""")
    tick(env)
    env_area=env.locator('[name=area]')
    env_area.fill('2.5')
    submit=env.locator('button[type=submit]')
    submit.click()
    goals=download('goal-download')
    ok(goals['counts']==dict(objectives=3,measured=3,sharedWithLimits=1,objectiveOnly=2,unverified=0) and
       goals['ranking']=='not-assessed' and not goals['searchEligible'] and not goals['nativeParity'],
       'two standalone goals, one shared limit, no ranking or solver')
    ok([r['id'] for r in goals['rows']]==[1,512,39] and [r['weight'] for r in goals['rows']]==[0,0,0] and
       [r['direction'] for r in goals['rows']]==['min','min','max'],'preserve project order, zero weights and direction')
    ok(goals['rows'][1]['value']>0 and goals['rows'][2]['value']<0 and
       't CO2eq/ha/year' in data('output="512"').inner_text() and 'kg OM/ha/year' in data('output="39"').inner_text(),
       'per-hectare gas and signed OM in the original rows')
    ok(download('report-download')==checks_before and all(r['limitStatus'] is None for r in goals['rows'][1:]),
       'objective-only calculations cannot turn on a limit')
    env.locator('[name=ghg-equivalents]').uncheck()
    ok(download('goal-download')==before and download('report-download')==checks_before,'withdraw environmental terms without losing N')
    env.locator('[name=ghg-equivalents]').check()
    env_area.fill('3')
    submit.click()
    ok(download('goal-download')==before and download('report-download')==checks_before,'a bad area leaves other values intact')
    env_area.fill('2.5')
    submit.click()
    ok(download('goal-download')==goals,'fresh declaration restores identical values')
    gate_limits.uncheck()
    remaining=download('goal-download')
    ok(remaining['rows'][1:]==goals['rows'][1:] and remaining['rows'][0]['value'] is None,
       'withdrawing N limits keeps both independent environmental goals')
    edit(2,1.4)
    modified=download('goal-download')
    ok(modified['editedInputDigest']!=goals['editedInputDigest'] and modified['counts']['measured']==0 and
       not data('forms').locator('input:checked').count() and all(not e.input_value() for e in
       data('forms').locator('[name=area]').all()),'a trial edit clears every goal and old units')
    env=show_form('[data-fdr-goal="environment"]')
    tick(env)
    env.locator('[name=area]').fill('2.9')
    env.locator('button[type=submit]').click()
    fresh=download('goal-download')
    ok(fresh['counts']['measured']==2 and fresh['rows'][2]['value']!=goals['rows'][2]['value']
       and snapshot()==saved,'new area recalculated, original unchanged')
    saved=load('budgetGoal')
    prior=download('report-download')
    form=show_form('[data-fdr-forms] [data-annual-form]')
    for name in ['coverage','finance','no-other-ledgers']:
        form.locator('[name="'+name+'"]').check()
    form.locator('[name="currency-mode"]').select_option('literal-source-only')
    form.locator('[name="currency-source"]').fill('USD')
    form.locator('[name="FRT-0"]').select_option('kg/kg')
    form.locator('[name="PST-0"]').select_option('litre/litre')
    form.locator('button[type=submit]').click()
    profit=download('goal-download')
    ok(profit['rows'][0]['value']==470 and profit['rows'][0]['limitStatus'] is None and
       'USD/year' in data('output="25"').inner_text() and prior==download('report-download'),
       'annual profit as a goal without activating a saved interval')
    form.locator('[name=finance]').uncheck()
    ok(download('goal-download')['rows'][0]['value'] is None and snapshot()==saved,'withdraw standalone finance')
    saved=load('methane')
    crop=show_form('[data-fdr-goal="cropEnergy"]')
    ok(not crop.locator('input:checked').count() and crop.evaluate('e=>e.scrollWidth<=e.clientWidth+2'),
       'crop digestion uses separate, empty controls')
    tick(crop)
    crop.locator('button[type=submit]').click()
    bio=download('goal-download')
    ok(abs(bio['rows'][0]['value']-180.432)<1e-8 and 'MJ/year' in data('output="25"').inner_text(),
       'crop methane gross energy, not feed energy')
    crop.locator('[name=methane-crops]').uncheck()
    withdrawn=download('goal-download')
    ok(withdrawn['counts']['measured']==0 and withdrawn['rows'][0]['value'] is None,'withdraw energy')
    ok(snapshot()==saved,'withdrawing energy never changes the imported project')
    saved=load('zeroGas')
    zero=show_form('[data-fdr-goal="cropEnergy"]')
    confirm=zero.locator('[name=methane-zero]')
    ok(not confirm.is_checked() and confirm.is_visible() and zero.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
       and download('goal-download')['rows'][0]['value'] is None,'zero requires an explicit confirmation')
    tick(zero)
    zero.locator('button[type=submit]').click()
    checked=download('goal-download')
    ok(checked['counts']['measured']==1 and checked['rows'][0]['value']==0 and
       'MJ/year' in data('output="25"').inner_text(),'a confirmed zero is measured')
    confirm.uncheck()
    ok(download('goal-download')['rows'][0]['value'] is None,'withdraw zero confirmation')
    edit(27,25)
    bio=show_form('[data-fdr-goal="cropEnergy"]')
    ok(not bio.locator('[name=methane-zero]').count() and not bio.locator('input:checked').count() and
       download('goal-download')['counts']['measured']==0,'positive trial uses its own new form')
    tick(bio)
    bio.locator('button[type=submit]').click()
    ok(abs(download('goal-download')['rows'][0]['value']-180.432)<1e-8 and snapshot()==saved,
       'positive methane after a trial weight increase, original unchanged')
    edit(27,0)
    zero=show_form('[data-fdr-goal="cropEnergy"]')
    ok(not zero.locator('[name=methane-zero]').is_checked() and download('goal-download')['rows'][0]['value'] is None,
       'restoring zero does not inherit approval')
    ok(not failures,'no unexpected request or page error')
    context.close()
    return {'width':width,'language':lang,'offline':offline,'passed':len(checks),'checks':checks}


try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        report=[verify(browser,*params) for params in [(1400,'en',False),(390,'both',False),(390,'zh',True),(360,'both',True)]]
        browser.close()
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print('Decision review:',sum(r['passed'] for r in report),'checks across',len(report),'sessions.')
finally:
    server.shutdown()
    server.server_close()
