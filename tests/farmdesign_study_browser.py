"""Test the second candidate through the real static UI; intercept all public network."""
import argparse, json, mimetypes, os, shutil
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HOST='1337816143.github.io'
BASE='/FarmSystemDesign/'
ENTRY='https://'+HOST+BASE+'#farmdesign'
parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,required=True)
parser.add_argument('--built',action='store_true')
args=parser.parse_args()
out=args.output.resolve()
out.mkdir(parents=True,exist_ok=True)
site=(ROOT/'_site' if args.built else ROOT).resolve()
catalog=json.loads((ROOT/'data/farmdesign/author-cases-2019.json').read_text())
fd79,fd80=(next(x for x in catalog['cases'] if x['farmId']==id) for id in (79,80))
report={'scope':'Isolated static preview only; offline interception; no native calls','runs':[]}

def metric(result,key):
    return next(m for m in result['metrics'] if m['key']==key)['value']

def run(browser,width,lang):
    context=browser.new_context(service_workers='block',viewport={'width':width,'height':940},accept_downloads=True)
    denied=[];errors=[];missing=[]
    def static(route):
        request=route.request; url=urlsplit(request.url)
        if request.method!='GET' or url.hostname!=HOST or not url.path.startswith(BASE) or '/api/' in url.path:
            denied.append(request.url);route.abort();return
        target=(site/(unquote(url.path[len(BASE):]) or 'index.html')).resolve()
        if target.is_relative_to(site) and target.is_file():
            mime=mimetypes.guess_type(str(target))[0] or 'application/octet-stream'
            route.fulfill(path=str(target),content_type=mime);return
        missing.append(url.path);route.fulfill(status=404,body='Missing local file')
    context.route('**/*',static)
    page=context.new_page();page.set_default_timeout(10000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.add_init_script("localStorage.setItem('farmsystem-language-v1',"+json.dumps(lang)+")")
    page.goto(ENTRY)
    fd=page.locator('[data-browser-design]');fd.wait_for()
    result={'viewport':width,'language':lang,'maxOverflow':0}
    study_tab=fd.locator('[data-fd-tab="study"]')
    def tab(name):fd.locator(f'[data-fd-tab="{name}"]').click()
    def act(name):fd.locator(f'[data-fd-action="{name}"]').first.click()
    def read(label):return fd.locator(f'[data-study-highlight="{label}"] strong').inner_text()
    def shot(name):
        page.evaluate("window.scrollTo(0,0)")
        result['maxOverflow']=max(result['maxOverflow'],page.evaluate('document.documentElement.scrollWidth-innerWidth'))
        if width!=1360:page.screenshot(path=str(out/f'{width}-{lang}-{name}.png'),full_page=True)
        assert result['maxOverflow']<=1,result
    def export():
        with page.expect_download() as pending:act('study-export')
        name=pending.value.suggested_filename
        assert name.endswith('-component-results.json'),name
        return json.loads(Path(pending.value.path()).read_text())
    def load(document):
        fd.locator('#fd-import').set_input_files({'name':'research-input.json',
             'mimeType':'application/json','buffer':json.dumps(document).encode()})
        tab('overview')
        assert not fd.locator('.fd-alert.error').count(),fd.locator('.fd-alert.error').all_text_contents()
    study_tab.click()
    assert read('base.FarmIncome')=='120,430,617.04'
    assert read('base.FreeBudget')=='61,895,117.19'
    assert read('CH4Produced')=='0'
    assert read('CoveredSubtotal')=='5,797.92'
    shot('79')
    household_details=fd.locator('#bd-study-household details')
    household_details.locator('summary').click()
    assert household_details.locator('tbody tr').count()==19
    for key,n in [('digestion',6),('emissions',13)]:
        section=fd.locator('#bd-study-'+key)
        section.locator('summary').click()
        assert section.locator('tbody tr').count()==n
    first=export()
    assert first['unchangedPublishedInput'] is True
    assert first['searchEligible'] is False
    assert first['hypotheticalHousehold'] is None
    assert first['methods']['emissions']['scope']=='six-source-subtotal-only'
    assert first['methods']['emissions']['historicalGWP']=={'CH4':21,'N2O':310}
    result['79']={'farmIncome':metric(first['methods']['household'],'StudyBudget.FarmIncome'),
                   'freeBudget':metric(first['methods']['household'],'StudyBudget.FreeBudget'),
                   'emissionsSubtotal':metric(first['methods']['emissions'],'EmissionsComponents.CoveredSubtotal')}
    fd.locator('#fd-case').select_option('80');study_tab.click()
    btn=fd.locator('[data-fd-action="study-what-if"]')
    eggs=fd.locator('#bd-study-eggs');wood=fd.locator('#bd-study-firewood')
    assert btn.is_disabled()
    assert eggs.input_value()==wood.input_value()==''
    assert not fd.locator('[data-study-highlight="hypothesis.FreeBudget"]').count()
    assert fd.locator('#bd-study-np-unresolved').is_visible()
    base=export()
    assert metric(base['methods']['household'],'StudyBudget.FreeBudget') is None
    eggs.select_option('none-at-home');assert btn.is_disabled()
    wood.select_option('deduct');assert btn.is_enabled()
    btn.click();assert read('hypothesis.FreeBudget')=='39,742,175.37'
    trial=export()
    h=trial['hypotheticalHousehold']
    assert h['assumptions']=={'eggs':'none-at-home','firewood':'deduct'}
    assert h['doesNotModifyInput'] is True and h['observation'] is False
    assert base['inputDigest']==trial['inputDigest']!=h['scenarioInputDigest']
    assert metric(trial['methods']['household'],'StudyBudget.FreeBudget') is None
    eggs.select_option('all-at-home')
    assert not fd.locator('[data-study-highlight="hypothesis.FreeBudget"]').count()
    assert export()['hypotheticalHousehold'] is None
    btn.click();assert read('hypothesis.FreeBudget')=='37,552,175.37'
    second=export()
    assert second['hypotheticalHousehold']['assumptions']=={'eggs':'all-at-home','firewood':'deduct'}
    assert trial['hypotheticalHousehold']['scenarioInputDigest']!=second['hypotheticalHousehold']['scenarioInputDigest']
    with page.expect_download() as pending:act('export-project')
    unchanged=json.loads(Path(pending.value.path()).read_text())
    assert unchanged==fd80
    shot('80-what-if')
    result['80']={'baseUnresolved':True,'noConsumptionBudget':metric(h,'StudyBudget.FreeBudget'),
      'allConsumedBudget':metric(second['hypotheticalHousehold'],'StudyBudget.FreeBudget'),'inputUnchanged':True}
    tab('results')
    for key in ['Budget.FreeBudget','GHGs.TotalEmissionCO2eq','EconResults.OperatingProfit']:
        row=fd.locator(f'[data-bd-metric="{key}"]')
        txt=row.locator('.bd-value').inner_text()
        assert 'Unavailable' in txt or '不可用' in txt,txt
    assert not fd.locator('[data-bd-metric^="StudyBudget."]').count()
    tab('setup')
    keys=[o.get_attribute('value') for o in fd.locator('select[data-bd-field="key"] option').all()]
    assert keys and not any(k.startswith(('StudyBudget.','CropDigestion.','EmissionsComponents.')) for k in keys)
    page.reload();fd.wait_for();study_tab.click()
    assert not fd.locator('[data-study-highlight="hypothesis.FreeBudget"]').count()
    assert btn.is_disabled()
    case80=json.loads(json.dumps(fd80))
    case80['tables']['ECN'][0]['GeneralCosts']+=1
    load(case80);study_tab.click()
    assert not btn.count()
    assert export()['unchangedPublishedInput'] is False
    # One part with missing inputs and one part with positive crop digestion.
    case79=json.loads(json.dumps(fd79))
    case79['tables']['FRM'][0].update(ProportionCH4inBiogas=.6,LowerHeatingValueCH4=35.8)
    next(row for row in case79['tables']['PRD'] if row['PrdID']==3189).update(ToEnergyProduction=100,DegradationRateEP=.5)
    case79['tables']['FRT'][0]['ApplicationLoss']=.2
    load(case79);study_tab.click()
    assert read('EnergyProduced')=='4,357.28'
    dirty=export()
    assert metric(dirty['methods']['emissions'],'EmissionsComponents.CoveredSubtotal') is None
    assert dirty['methods']['cropDigestion']['scope']=='crop-substrates-only'
    result['altered79']={'digestionMJ':metric(dirty['methods']['cropDigestion'],'CropDigestion.EnergyProduced'),
                          'emissionsSubTotalUnavailable':True}
    assert not errors,errors
    assert not denied,denied
    assert not missing,missing
    result.update(pageErrors=errors,nonStaticRequests=denied,missingFiles=missing)
    report['runs'].append(result)
    print(json.dumps(result),flush=True)
    context.close()

with sync_playwright() as pw:
    chromium=pw.chromium.launch(headless=True,executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or shutil.which('chromium'))
    for width,lang in [(1420,'zh'),(1360,'en'),(390,'both')]:run(chromium,width,lang)
    chromium.close()
(out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
