"""Verify explicit opt-in, input provenance, asynchronous invalidation and two-period units."""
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
out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
site=(ROOT/'_site' if args.built else ROOT).resolve()
cases=json.loads((ROOT/'data/farmdesign/author-cases-2019.json').read_text())['cases']
fd79,fd80=(next(x for x in cases if x['farmId']==i) for i in (79,80))
report={'scope':'Static isolated candidate 0.1.2-preview, target version 4.21.7.0 not verified','runs':[]}

def run(chromium,width,lang):
    context=chromium.new_context(service_workers='block',viewport={'width':width,'height':940},accept_downloads=True)
    denied=[];errors=[];missing=[]
    def static(route):
        req=route.request;url=urlsplit(req.url)
        if req.method!='GET' or url.hostname!=HOST or not url.path.startswith(BASE) or '/api/' in url.path:
            denied.append(req.url);route.abort();return
        target=(site/(unquote(url.path[len(BASE):]) or 'index.html')).resolve()
        if target.is_relative_to(site) and target.is_file():
            route.fulfill(path=str(target),content_type=mimetypes.guess_type(str(target))[0] or 'application/octet-stream')
        else:missing.append(url.path);route.fulfill(status=404)
    context.route('**/*',static)
    page=context.new_page();page.set_default_timeout(10000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.add_init_script("localStorage.setItem('farmsystem-language-v1',"+json.dumps(lang)+")")
    page.goto(ENTRY)
    fd=page.locator('[data-browser-design]');fd.wait_for()
    result={'viewport':width,'language':lang,'maxOverflow':0}
    def tab(name):fd.locator(f'[data-fd-tab="{name}"]').click()
    def act(name):fd.locator(f'[data-fd-action="{name}"]').first.click()
    def section(name):return fd.locator(f'#bd-study-{name}')
    def origin(name,key):
        tag=section(name).locator(f'[data-study-origin="{name}"]')
        tag.wait_for();assert tag.get_attribute('data-kind')==key,tag.inner_text()
    def read(suffix):return fd.locator(f'[data-study-highlight="{suffix}"] strong').inner_text()
    def export():
        with page.expect_download() as pending:act('study-export')
        return json.loads(Path(pending.value.path()).read_text())
    def load(document):
        fd.locator('#fd-import').set_input_files({'name':'research-input.json',
          'mimeType':'application/json','buffer':json.dumps(document).encode()})
        tab('overview')
        assert not fd.locator('.fd-alert.error').count(),fd.locator('.fd-alert.error').all_text_contents()
    def shot(tag):
        page.evaluate("window.scrollTo(0,0)")
        overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        result['maxOverflow']=max(result['maxOverflow'],overflow)
        assert overflow<=1,(tag,overflow)
        if width!=1360:page.screenshot(path=str(out/f'{width}-{lang}-{tag}.png'),full_page=True)
    tab('study')
    assert '4.21.7.0' in fd.locator('.bd-study-intro').inner_text()
    options=export()
    assert options['referenceTargetParity']=='not-verified'
    assert options['methods']['soil'] is None and options['methods']['feed'] is None
    act('study-soil');origin('soil','matches-bundled-input')
    assert read('ResidualNPerHa')=='237.125856'
    assert read('ResidualPPerHa')=='73.80957'
    assert read('ManureN2OSubtotal')=='1,757.41'
    act('study-feed');origin('feed','matches-bundled-input')
    grid=section('feed').locator('.bd-feed-table tbody')
    assert grid.locator('tr').count()==4
    assert '+3.87%' in grid.locator('[data-study-feed-row="Grazing.Energy"]').inner_text()
    assert 'kVEM' in grid.locator('[data-study-feed-row="Grazing.Energy"]').inner_text()
    assert '1,995.31' in grid.locator('[data-study-feed-row="Grazing.DM"]').inner_text()
    assert '+4.04%' in section('feed').locator('[data-study-feed-conflict]').inner_text()
    r=export();assert r['searchEligible'] is False
    assert r['methods']['soil']['inputEvidence']['matchesBundledDocument'] is True
    assert r['methods']['soil']['calculationMode']=='scenario'
    assert r['methods']['feed']['rows'][1]['validation']=='disputed-reference'
    assert r['methods']['feed']['rows'][1]['comparison']['unit']=='kVEM'
    shot('79')
    result['79']={'verifiedInput':True,'soil':read('ResidualNPerHa'),'feedDKConflict':True}
    tab('setup')
    keys=[o.get_attribute('value') for o in fd.locator('select[data-bd-field="key"] option').all()]
    assert keys and not any(x.startswith(('SoilStudy.','StudyFeed.')) for x in keys)
    fd.locator('#fd-case').select_option('80');tab('study')
    assert export()['methods']['soil'] is None
    act('study-soil');origin('soil','matches-bundled-input')
    assert '336.86' in section('soil').inner_text() and '333' in section('soil').inner_text()
    act('study-feed');origin('feed','matches-bundled-input')
    assert '-3.24%' in grid.locator('[data-study-feed-row="Grazing.Energy"]').inner_text()
    assert not section('feed').locator('[data-study-feed-conflict]').count()
    result['80']={'verifiedInput':True,'soilConflictKept':True,'feed':-3.24}
    shot('80')
    load(fd80);tab('study')
    act('study-soil');origin('soil','scenario')
    act('study-feed');origin('feed','scenario')
    r=export()
    assert r['unchangedPublishedInput'] is True
    assert r['methods']['soil']['inputEvidence']['matchesBundledDocument'] is False
    assert r['methods']['feed']['inputEvidence']['matchesBundledDocument'] is False
    page.reload();fd.wait_for();tab('study')
    assert export()['methods']['soil'] is None
    act('study-soil');origin('soil','scenario')
    assert fd.locator('#fd-case').input_value()==''
    fd.locator('#fd-case').select_option('80');tab('study')
    act('study-soil');origin('soil','matches-bundled-input')
    result['exactImportOrRestoreRemainsScenario']=True
    trial=json.loads(json.dumps(fd79));trial['tables']['ENV'][0]['ErosionAmount']=1
    trial['tables']['ANM'][0]['LengthGrazingPeriod']=180
    load(trial);tab('study')
    act('study-soil');origin('soil','scenario')
    act('study-feed');origin('feed','scenario')
    blocked=export()
    assert all(x['value'] is None for x in blocked['methods']['soil']['metrics'])
    assert all(x['value'] is None for x in blocked['methods']['feed']['metrics'])
    result['unsupportedInputsUnavailable']=True
    # Delay the Web Crypto proof while changing the current document. A late
    # result must not attach itself to the next case.
    fd.locator('#fd-case').select_option('79');tab('study')
    page.evaluate("""() => {
      const native = crypto.subtle.digest.bind(crypto.subtle);
      crypto.subtle.digest = (...args) => new Promise(resolve => {
        setTimeout(() => native(...args).then(value=>{window.__fdDigestDone=true;resolve(value)}), 350);
      });
    }""")
    act('study-soil')
    fd.locator('#fd-case').select_option('80');tab('study')
    page.wait_for_function('window.__fdDigestDone === true')
    assert not fd.locator('[data-study-origin="soil"]').count()
    assert fd.locator('[data-fd-action="study-soil"]').is_enabled()
    act('study-soil');origin('soil','matches-bundled-input')
    assert '336.86' in section('soil').inner_text()
    result['discardedLateResult']=True
    assert not denied and not errors and not missing,(denied,errors,missing)
    result.update(nonStaticRequests=denied,pageErrors=errors,missingFiles=missing)
    report['runs'].append(result);print(json.dumps(result),flush=True)
    context.close()

with sync_playwright() as pw:
    chromium=pw.chromium.launch(headless=True,executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or shutil.which('chromium'))
    for width,lang in [(1420,'zh'),(1360,'en'),(390,'both')]:run(chromium,width,lang)
    chromium.close()
(out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
