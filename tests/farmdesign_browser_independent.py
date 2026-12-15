"""End-to-end static-site check; no public requests, no native adapter."""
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
report={'scope':'Static browser candidate; Chromium; all files served locally, no real API or publication','runs':[]}

def run(browser,width,lang):
    context=browser.new_context(service_workers='block',viewport={'width':width,'height':930},accept_downloads=True)
    rejected=[];errors=[];api=[]
    def static(route):
        request=route.request; url=urlsplit(request.url)
        if '/api/' in url.path: api.append(url.path)
        if request.method!='GET' or url.hostname!=HOST or not url.path.startswith(BASE) or '/api/' in url.path:
            rejected.append(url.path);route.abort();return
        target=(site/(unquote(url.path[len(BASE):]) or 'index.html')).resolve()
        if target.is_relative_to(site) and target.is_file():
            mime=mimetypes.guess_type(str(target))[0] or 'application/octet-stream'
            route.fulfill(path=str(target),content_type=mime);return
        route.fulfill(status=404,body='Missing local file')
    context.route('**/*',static)
    page=context.new_page();page.set_default_timeout(10000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.add_init_script("localStorage.setItem('farmsystem-language-v1',"+json.dumps(lang)+")")
    page.goto(ENTRY)
    fd=page.locator('[data-browser-design]')
    fd.wait_for()
    row={'viewport':width,'language':lang,'cases':[],'maximumOverflow':0}
    def shot(name):
        page.evaluate("window.scrollTo(0,0)")
        overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        row['maximumOverflow']=max(overflow,row['maximumOverflow'])
        page.screenshot(path=str(out/f'{width}-{lang}-{name}.png'),full_page=True)
        assert overflow<=1,(name,width,lang,overflow)
    def tab(name):fd.locator(f'[data-fd-tab="{name}"]').click()
    def act(name):fd.locator(f'[data-fd-action="{name}"]').first.click()
    def problem():
        return page.locator('.fd-alert.error').all_text_contents()
    def area():return fd.locator('[data-bd-key="Areas.FarmSize.Area"] strong').inner_text()
    assert area()=='1.165'
    shot('summary')
    tab('input')
    assert fd.locator('[data-fd-table]').count()==24
    shot('editor')
    field=fd.locator('[data-fd-field="Area"]')
    field.fill('0.71');field.press('Tab')
    assert not problem(), problem()
    tab('setup');assert fd.locator('[data-fd-action="optimize"]').count()==0
    act('calculate')
    assert fd.locator('[data-bd-metric="Areas.FarmSize.Area"] .bd-value').inner_text()=='1.175'
    tab('overview');assert area()=='1.175'
    page.reload();fd.wait_for();assert area()=='1.175'
    tab('setup')
    assert fd.locator('[data-fd-action="optimize"]').is_disabled()
    assert 'Field 1.08 ha' in fd.locator('[data-bd-issue]').inner_text()
    fd.locator('#fd-case').select_option('80')
    tab('input')
    field.fill('0.16');field.press('Tab')
    act('calculate');tab('overview');assert area()=='0.646'
    page.reload();fd.wait_for();assert area()=='0.646'
    tab('setup')
    assert fd.locator('[data-fd-action="optimize"]').is_disabled()
    assert 'Farm 0.646 ha' in fd.locator('[data-bd-issue]').inner_text()
    row['editedAreasSearchBlocked']=['79 Field 1.08 ha','80 Farm 0.646 ha']
    for ident,expected,count in [(79,'1.165',8),(80,'0.636',6)]:
        fd.locator('#fd-case').select_option(str(ident))
        assert area()==expected
        tab('results')
        assert fd.locator('[data-bd-metric]').count()>=34
        if ident==79:shot('accounting')
        tab('setup')
        if ident==79:
            shot('settings')
            constraint=fd.locator('[data-bd-list="constraints"][data-bd-index="0"][data-bd-field="min"]')
            constraint.fill('100000');constraint.press('Tab')
            assert fd.locator('[data-fd-action="optimize"]').is_disabled()
            assert 'Labour.HouseholdLeisureTime' in fd.locator('[data-bd-issue]').inner_text()
            constraint.fill('0');constraint.press('Tab')
        act('optimize')
        fd.locator('#bd-frontier,.fd-alert.error').first.wait_for()
        assert not problem(),problem()
        assert fd.locator('[data-bd-compare]').count()==count
        assert fd.locator('#bd-frontier circle').count()==count
        fd.locator('[data-axis="x"]').select_option('Labour.TotalRequired')
        assert fd.locator('[data-axis="y"]').input_value()=='EconResults.CropProductionValue'
        assert fd.locator('.bd-comparison tbody tr').count()>=30
        fd.locator('[data-bd-compare]:not(:checked)').first.click()
        assert fd.locator('[data-bd-compare]:checked').count()==2
        if ident==79:shot('frontier')
        act('save')
        fd.locator('.fd-alert[role="status"]').wait_for()
        tab('plans')
        with page.expect_download() as saved:
            fd.locator('[data-bd-export="0"]').click()
        archive=json.loads(Path(saved.value.path()).read_text())
        assert archive['implementation']['nativeExecuted'] is False
        assert archive['document']['farmId']==ident
        assert archive['search']['report']['evaluations']==72
        assert len(archive['search']['report']['candidates'])==count
        assert all('document' not in c for c in archive['search']['report']['candidates'])
        tab('setup')
        fd.locator('[data-bd-apply]:not(:disabled)').first.click()
        assert fd.locator('[data-bd-metric="Areas.FarmSize.Area"] .bd-value').inner_text()==expected
        assert fd.locator('#fd-case').input_value()==''
        with page.expect_download() as downloaded:act('export-project')
        applied=json.loads(Path(downloaded.value.path()).read_text())
        assert applied['tables']['RCR'][0]['Area']!=archive['document']['tables']['RCR'][0]['Area']
        tab('plans');fd.locator('[data-bd-restore="0"]').click()
        fd.locator('[data-bd-key="Areas.FarmSize.Area"]').wait_for();assert area()==expected
        archive['document']['tables']['RCR'][0]['Area']+=1
        fd.locator('#fd-import').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':json.dumps(archive).encode()})
        fd.locator('.fd-alert.error').wait_for();assert area()==expected
        row['cases'].append({'farmId':ident,'area':expected,'samples':count,'evaluations':72,'selectedChecksPassed':archive['search']['report']['feasible']})
    tab('sources');shot('sources')
    assert not errors,errors
    assert not api,api
    assert not rejected,rejected
    row['pageErrors']=errors;row['unexpectedRequests']=rejected
    report['runs'].append(row);print(json.dumps(row),flush=True)
    context.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or shutil.which('chromium'),headless=True)
    for width,lang in [(1420,'zh'),(1360,'en'),(390,'both')]:
        run(browser,width,lang)
    browser.close()
(out/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
