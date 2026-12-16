"""Use the real FarmDESIGN navigation; all pilot calculations use fabricated inputs."""
import argparse,json,os,subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
CODE='import {input} from "./farmdesign-nutrients/demo.mjs";console.log(JSON.stringify(input()));'
def sample():
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',CODE],cwd=ROOT))


def verify_nutrient_pilot(browser,base,out,check):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    base=base.rstrip('/')+'/'
    proof=[]
    for width,lang,offline in [(1360,'en',False),(390,'both',True)]:
        c=browser.new_context(viewport={'width':width,'height':920})
        p=c.new_page();p.set_default_timeout(15000)
        bad=[];errors=[];done=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        def requests(req):
            u=urlsplit(req.url)
            if u.scheme in ('http','https') and (u.netloc!=urlsplit(base).netloc or req.method!='GET' or '/api/' in u.path):
                bad.append(u.path)
        c.on('request',requests)
        c.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        p.goto(base+'?fd=browser#farmdesign',wait_until='domcontentloaded')
        workbench=p.locator('[data-browser-design]');workbench.wait_for()
        snapshot=p.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")
        def test(msg,value):
            check(f'FarmDESIGN nutrient pilot {width} {lang} {"offline" if offline else "online"}: {msg}',value)
            done.append(msg)
        if offline:
            p.wait_for_function('navigator.serviceWorker.controller !== null')
            release=json.loads((ROOT/'version.json').read_text())['version']
            test(f'v{release} active shell caches pilot HTML, engines, demo and bridge before first visit',
              p.evaluate('''async version=>{const scope=(await navigator.serviceWorker.ready).scope;
                const key='farmsystem-shell-'+encodeURIComponent(new URL(scope).pathname)+'-v'+version;
                if(!(await caches.keys()).includes(key))return false;
                const active=await caches.open(key);
                return (await Promise.all(['index.html','preview.js','bridge.js','demo.mjs','engines/fertilizer-imports.js','engines/soil-components.js','engines/bedding-to-manure.js','engines/crop-product-flows.js','engines/native-npk-direct.js','engines/animal-product-flows.js']
                    .map(path=>active.match(new URL('./farmdesign-nutrients/'+path,scope).href)))).every(Boolean);
              }''',release))
            c.set_offline(True)
        assert snapshot is not None
        link=workbench.locator('a[href*="farmdesign-nutrients/index.html"]')
        link.focus();p.keyboard.press('Enter')
        p.locator('#nutrient-pilot [data-section="soil"]').wait_for()
        test('keyboard link opens the same-site nutrient page with its selected language',
             '/farmdesign-nutrients/index.html' in p.url and f'lang={lang}' in p.url and p.locator(f'[data-lang="{lang}"]').get_attribute('aria-pressed')=='true')
        test('explicit return link targets FarmDESIGN and no existing document is loaded',
             p.locator('#np-return').get_attribute('href').endswith('#farmdesign') and not p.locator('[data-imported],[data-row]').count())

        def field(scope,key):return p.locator('[data-component="'+scope+'"] [name="'+key+'"]')
        def row(id):return p.locator('[data-row="'+id+'"]')
        def submit(scope,ready=True):
            p.locator('[data-component="'+scope+'"] button[type=submit]').click()
            if ready and scope=='animalFlows':row('animal-AnimalsToManure.N').wait_for()
            elif ready:p.locator('[data-results="'+scope+'"] [data-row]').first.wait_for()
        def load(d):
            p.locator('#np-project').set_input_files({'name':'fabricated-nutrients.json','mimeType':'application/json','buffer':json.dumps(d).encode()})
            p.locator('[data-imported][data-origin="import"]').wait_for()
        def purchase_fields(include_last=True):
            field('imports','purchases').check();field('imports','row-0').check()
            if include_last:field('imports','row-1').check()

        p.locator('#np-demo').focus();p.keyboard.press('Enter')
        test('fabricated example is opt-in and does not calculate by default',
             p.locator('[data-origin="demo"]').is_visible() and not p.locator('[data-row]').count())
        purchase_fields(False);submit('imports',False)
        test('unconfirmed individual record is not computed',not row('import-N').count())
        field('imports','row-1').check();submit('imports')
        test('explicit displayed purchase weights and annual N, with no assumed area',
             '120 kg product/year' in row('purchase-1').inner_text() and '80 kg product/year' in row('purchase-2').inner_text()
             and '7 kg N/year' in row('import-N').inner_text() and row('import-N').locator('[data-state="unavailable"]').count()==1)
        field('imports','area').fill('3')
        test('changing a claim immediately invalidates the old result',not row('import-N').count())
        submit('imports')
        test('area mismatch retains annual result and does not show a per-hectare number',
             '7 kg N/year' in row('import-N').inner_text() and 'differs' in row('import-N').inner_text())
        field('imports','area').fill('2.5');submit('imports')
        test('confirmed whole-farm area yields 2.8 kg N/ha/year and focuses the result heading',
             '2.8 kg N/ha/year' in row('import-N').inner_text() and p.evaluate("document.activeElement.id")== 'nutrient-result-imports')
        alt='zh' if lang!='zh' else 'en'
        p.locator('[data-lang="'+alt+'"]').click()
        test('language changes preserve current typed and confirmed values and the actual calculation',
             field('imports','area').input_value()=='2.5' and field('imports','row-1').is_checked()
             and '2.8 kg N/ha/year' in row('import-N').inner_text())
        p.locator('[data-lang="'+lang+'"]').click()
        field('soil','cover').check();field('soil','area').fill('2.5');field('soil','n').check();submit('soil')
        test('gross N can appear while unverified soil and N2O are withheld',
             '60 kg N/year' in row('FixationN').inner_text() and '15 kg N/year' in row('DepositionN').inner_text()
             and row('DepositionN2O').locator('[data-state="unavailable"]').count()==2
             and row('CropResidues').locator('[data-state="unavailable"]').count()==2)
        field('soil','om').check();field('soil','ef').check();submit('soil')
        test('400/2000 OM and 3.3/1.1 N2O appear, with 341 in historical CO2eq',
             '400 kg OM/year' in row('CropResidues').inner_text() and '2,000 kg OM/year' in row('SomBreakdown').inner_text()
             and '3.3 kg N₂O/year' in row('FixationN2O').inner_text() and '1.1 kg N₂O/year' in row('DepositionN2O').inner_text()
             and '341 kg CO₂eq/year' in row('DepositionCO2eq').inner_text())
        test('deposition is shown once and is not added to any old subtotal',
             row('DepositionN2O').count()==1 and not p.locator('[data-row*=Subtotal],[data-row*=TotalEmission]').count()
             and 'already in' in p.locator('[data-results="soil"]').inner_text())
        test('existing import result remains distinct from soil output',row('purchase-1').count()==1)
        field('bedding','bedding-ledger').check()
        field('bedding','bedding-units').check()
        field('bedding','area').fill('2.5');submit('bedding',False)
        test('unconfirmed non-product activity prevents bedding calculation',not row('bedding-total-DM').count())
        field('bedding','bedding-crop-2').check();submit('bedding')
        test('separates crop bedding (20) and feed loss (2) and reports 22 kg DM/year, 8.8 kg DM/ha/year',
             '20 kg DM/year' in row('bedding-dm').inner_text() and '2 kg DM/year' in row('feed-loss-dm').inner_text()
             and '22 kg DM/year' in row('bedding-total-DM').inner_text() and '8.8 kg DM/ha/year' in row('bedding-total-DM').inner_text())
        field('bedding','area').fill('3');submit('bedding',False)
        test('mismatching area withholds bedding output while other cards remain',
             p.locator('[data-issue="bedding-area"]').count()==1 and not row('bedding-total-DM').count()
             and row('purchase-1').count()==1 and row('FixationN').count()==1)

        field('products','bedding-ledger').check()
        field('products','bedding-units').check()
        field('products','bedding-crop-2').check()
        field('products','area').fill('2.5');submit('products')
        test('four crop product flows show separate valid amounts, not revenue',
             '190 kg DM/year' in row('products-ExportCropProducts-DM').inner_text()
             and '38 kg DM/year' in row('products-CropProductsToAnimals-DM').inner_text()
             and '0 kg DM/year' in row('products-CropProductsToHousehold-DM').inner_text()
             and p.locator('[data-results="products"] [data-row]').count()==24)
        for key in ('npk-ledger','npk-soil','npk-crop'):
            field('directNpk',key).check()
        field('directNpk','area').fill('2.5');submit('directNpk',False)
        test('direct NPK requires its own no-product confirmation',not row('npk-Deposition.N').count())
        field('directNpk','npk-crop-2').check();submit('directNpk')
        npk=p.locator('[data-results="directNpk"]')
        test('13 direct flows, two scales, net of fixation and no balance reported',
             npk.locator('[data-row]').count()==13 and npk.locator('[data-state="finite"]').count()==26
             and '14.3 kg N/year' in row('npk-Deposition.N').inner_text()
             and '-52.9 kg N/year' in row('npk-UptakeCrops.N').inner_text()
             and '2.08 kg P/ha/year' in row('npk-Erosion.P').inner_text()
             and not npk.locator('[data-row*=Balance],[data-row*=SoilLosses]').count())
        field('directNpk','area').fill('3');submit('directNpk',False)
        test('mismatched NPK area invalidates both scales but does not affect other sections',
             npk.locator('[data-issue="npk-area"]').count()==1 and not npk.locator('[data-row]').count()
             and row('FixationN').count()==1)
        field('directNpk','area').fill('2.5');submit('directNpk')
        for key in ('animal-ledgers','animal-fresh','animal-feed','animal-composition'):
            field('animalFlows',key).check()
        field('animalFlows','area').fill('2.5');submit('animalFlows',False)
        test('animal flows require their own confirmation for non-product crops',
             not row('animal-FeedToAnimals.DM').count())
        field('animalFlows','animal-crop-2').check();submit('animalFlows')
        test('optional unconfirmed digestion withholds DM, OM and carbon without suppressing NPK',
             row('animal-AnimalsToManure.DM').locator('[data-state="unavailable"]').count()==2
             and '0.634' in row('animal-AnimalsToManure.N').inner_text())
        field('animalFlows','animal-dmd').check();submit('animalFlows')
        flow=p.locator('[data-results="animalFlows"]')
        test('six animal flow groups and 36 component rows, with excreted N rather than total manure',
             flow.locator('details').count()==6 and flow.locator('[data-row]').count()==36
             and flow.locator('[data-state="finite"]').count()==72
             and '0.634' in row('animal-AnimalsToManure.N').inner_text()
             and '0.2536' in row('animal-AnimalsToManure.N').inner_text()
             and '20' in row('animal-AnimalsToManure.DM').inner_text()
             and '18.38' in row('animal-AnimalsToManure.OM').inner_text()
             and not flow.locator('[data-row*="TotalManure"]').count())
        for detail in flow.locator('details').all():
            if detail.get_attribute('open') is None:
                detail.locator('summary').click()
        test('transfer tables fit and keep product uses separate from the net feed intake',
             '39' in row('animal-FeedToAnimals.DM').inner_text() and
             '0.054' in row('animal-AnimalProductImportToHousehold.N').inner_text()
             and flow.locator('table').evaluate_all('(els)=>els.every(e=>e.scrollWidth<=e.clientWidth+1)'))
        p.locator('[data-lang="zh"]').click()
        test('language change keeps all 72 verified nutrient values and hides no warnings',
             flow.locator('[data-state="finite"]').count()==72 and '粪尿' in flow.inner_text())
        p.locator('[data-lang="'+lang+'"]').click()
        field('animalFlows','area').fill('3');submit('animalFlows',False)
        test('conflicting area invalidates just the animal transfer panel',
             flow.locator('[data-issue="transfer-area"]').count()==1 and not flow.locator('[data-row]').count()
             and npk.locator('[data-row]').count()==13)
        field('animalFlows','area').fill('2.5');submit('animalFlows')
        test('no page or value-list horizontal overflow',
             p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
             and p.locator('.np-values').evaluate_all('(els)=>els.every(e=>e.scrollWidth<=e.clientWidth+1)'))
        p.locator('#nutrient-pilot').screenshot(path=str(out/f'farmdesign-nutrient-{width}-{lang}.png'),animations='disabled')
        d=sample();d['tables']['FRT'][0]['DMContent']=0;d['tables']['FRT'][0]['Name']='<img id="invalid-farmdesign-name">'
        load(d)
        test('new input clears results, area and old unit assumptions',
             not p.locator('[data-row]').count() and field('imports','area').input_value()==''
             and field('directNpk','area').input_value()=='' and not field('directNpk','npk-ledger').is_checked()
             and not field('imports','row-1').is_checked()
             and field('animalFlows','area').input_value()=='' and not field('animalFlows','animal-ledgers').is_checked())
        purchase_fields();submit('imports')
        test('positive raw mass and unavailable composition are separate; imported names are escaped',
             '120 kg product/year' in row('purchase-1').inner_text() and row('import-N').locator('[data-state="unavailable"]').count()==2
             and not p.locator('#invalid-farmdesign-name').count())
        d=sample();d['tables']['APR'][0]['ToHomeUse']=35;load(d)
        for key in ('animal-ledgers','animal-fresh','animal-feed','animal-composition','animal-crop-2','animal-dmd'):
            field('animalFlows',key).check()
        field('animalFlows','area').fill('2.5');submit('animalFlows')
        test('competing home and feed claims open two unresolved groups and never select a split',
             flow.locator('[data-state="unavailable"]').count()==24 and
             row('animal-AnimalProductsToHousehold.N').is_visible() and
             row('animal-AnimalProductImportToHousehold.N').is_visible()
             and '0.634' in row('animal-AnimalsToManure.N').inner_text())
        d=sample();d['provenance']['version']='4.21.5.0';load(d)
        blocked_sections=('imports','soil','bedding','products','pesticides','directNpk','animalFlows')
        for section_name in blocked_sections:
            section=p.locator('[data-section="'+section_name+'"]')
            warning=section.locator('[data-issue="version"]')
            test('historical 4.21.5.0 input blocked in '+section_name,
                 section.count()==1 and warning.count()==1 and warning.is_visible()
                 and not section.locator('form,[data-row]').count())
        test('historical 4.21.5.0 input cannot enter this pilot but has the original workbench',
             p.locator('[data-section]').count()==len(blocked_sections)
             and p.locator('[data-issue="version"]').count()==len(blocked_sections)
             and not p.locator('[data-row],[data-component]').count()
             and p.locator('#np-return').is_visible()
             and p.locator('#np-return').get_attribute('href').endswith('#farmdesign'))
        p.locator('#np-project').set_input_files({'name':'malformed.json','mimeType':'application/json','buffer':b'{not json'})
        p.locator('[data-issue="read"]').wait_for()
        test('invalid input cannot leave stale values',not p.locator('[data-row],[data-imported]').count())
        test('pilot never touches workbench local project storage',
             p.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")==snapshot)
        p.locator('#np-return').focus();p.keyboard.press('Enter')
        workbench.wait_for()
        test('keyboard return restores FarmDESIGN and the original local saved input',
             p.url.endswith('#farmdesign') and p.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")==snapshot)
        test('no external/API/upload requests or uncaught exceptions',not bad and not errors)
        proof.append({'width':width,'language':lang,'offlineBeforeNavigation':offline,'passed':len(done),'checks':done,
                      'externalOrApiRequests':len(bad),'pageErrors':len(errors)})
        c.close()
    report={'browser':browser.version,'passed':sum(r['passed'] for r in proof),'variants':proof,'originalProgramExecuted':False}
    (out/'farmdesign-nutrient-browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--url',required=True);p.add_argument('--output',type=Path,required=True)
    a=p.parse_args();passed=[]
    def check(name,value):
        assert value,name
        passed.append(name)
    with sync_playwright() as tool:
        browser=tool.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        r=verify_nutrient_pilot(browser,a.url,a.output,check)
        browser.close()
    print(json.dumps({k:v for k,v in r.items() if k!='variants'},ensure_ascii=False))
