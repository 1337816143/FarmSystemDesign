"""Real browser regression for the non-published FarmDESIGN case-catalog overlay."""
import argparse
import functools
import hashlib
import json
import os
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlparse
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
AUTHOR_ASSET='data/farmdesign/author-cases-2019.json'
BASELINE='8fb6e3a6a99241186f8dafb42e196a2a08ad2424'

class Quiet(SimpleHTTPRequestHandler):
    extensions_map=SimpleHTTPRequestHandler.extensions_map|{'.mjs':'text/javascript','.js':'text/javascript'}
    def log_message(self,*unused):
        pass

def verify_case_catalog(browser,base,out,check):
    """Exercise public case navigation and protected imports in the existing browser suite."""
    result=[]
    def record(label,passed):
        check(f'FarmDESIGN case catalog: {label}',passed)
        result.append(label)
    site=base.rstrip('/')+'/'
    context=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
    context.add_init_script('localStorage.setItem("farmsystem-language-v1","both");')
    page=context.new_page()
    problems=[]
    page.on('pageerror',lambda exc:problems.append(str(exc)))
    def observe(req):
        url=urlparse(req.url)
        if url.scheme in ('http','https') and (url.netloc!=urlparse(site).netloc or req.method!='GET' or '/api/' in url.path):
            problems.append(req.url)
    context.on('request',observe)
    try:
        page.goto(site+'?fd=browser#farmdesign',wait_until='domcontentloaded')
        fd=page.locator('[data-browser-design]');fd.wait_for()
        fd.locator('[data-fd-tab=cases]').click()
        record('case navigation has accessible keyboard focus',page.evaluate('document.activeElement.id==="fd-case-catalog-title"'))
        record('bundled public records exactly 79 and 80',fd.locator('[data-fd-public-case]').evaluate_all('rows=>rows.map(e=>e.dataset.fdPublicCase)')==['79','80'])
        record('all six course metadata IDs; excludes the template',fd.locator('[data-fd-course-case]').evaluate_all('rows=>rows.map(e=>e.dataset.fdCourseCase)')==['6','17','32','33','34','35'])
        record('course list has no data download or load action',fd.locator('[data-fd-course-case] :is(a,button,input)').count()==0)
        record('course names preserved exactly',fd.locator('[data-fd-course-case] strong').all_inner_texts()==['NL farm','Mexico farm','France farm','Nepal farm','India farm (south)','_Exercise'])
        record('the original data license remains visible',fd.locator('a[href="https://creativecommons.org/licenses/by/4.0/"]').is_visible())
        record('bilingual mobile case view fits the page',page.evaluate('document.documentElement.scrollWidth===innerWidth'))
        with page.expect_download() as event:
            fd.locator('[data-fd-published-export="80"]').click()
        source=json.loads((ROOT/AUTHOR_ASSET).read_text())
        record('exported source JSON equals the existing published input',json.loads(event.value.path().read_text())==source['cases'][1])
        record('published source download does not replace project',fd.locator('#fd-case').input_value()=='79')
        fd.locator('[data-fd-tab=results]').click()
        limits=fd.locator('[data-bd-native-land]')
        limits.locator('summary').click()
        record('one author land limit is checked, other source conditions stay visible but unverified',
            limits.locator('[data-land-check=within]').count()==1
            and '1.07 ha' in limits.locator('[data-land-check=within]').inner_text()
            and limits.locator('[data-land-check=unverified]').count()==11)
        fd.locator('[data-fd-tab=cases]').click()
        fixture_code="""import {syntheticAnnualExample} from './tests/fixtures/farmdesign-annual-synthetic.mjs';console.log(JSON.stringify(syntheticAnnualExample().data));"""
        data=subprocess.check_output(['node','--input-type=module','-e',fixture_code],cwd=ROOT)
        fixture={'name':'fabricated-for-browser-test.json','mimeType':'application/json','buffer':data}
        fd.locator('#fd-catalog-import').set_input_files(fixture)
        fd.locator('#fd-case-preview-title').wait_for()
        record('staged input has not changed the current case',fd.locator('#fd-case').input_value()=='79')
        record('4.21.7.0 is a declaration, not verified provenance','Source not verified' in fd.locator('.bd-case-import-preview').inner_text() and '4.21.7.0' in fd.locator('.bd-case-import-preview').inner_text())
        fd.locator('[data-fd-action=case-import-cancel]').click()
        record('cancel leaves no pending preview or loaded replacement',fd.locator('.bd-case-import-preview').count()==0 and fd.locator('#fd-case').input_value()=='79')
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        context.set_offline(True)
        page.reload(wait_until='domcontentloaded')
        fd.locator('[data-fd-tab=cases]').click()
        fd.locator('#fd-catalog-import').set_input_files(fixture)
        fd.locator('[data-fd-action=case-import-apply]').click()
        record('offline local input works after explicit confirmation','Fabricated simple farm' in fd.locator('#fd-case').inner_text())
        record('no upload, native API, third-party request or page exception',not problems)
    finally:
        context.close()
    (Path(out)/'farmdesign-case-catalog-ci.json').write_text(json.dumps({'passed':len(result),'checks':result},indent=2)+'\n',encoding='utf-8')
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site',type=Path,default=ROOT/'_site')
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    site=args.site.resolve();assert (site/'offline-manifest.json').is_file()
    input_data=json.loads((site/AUTHOR_ASSET).read_text())
    fixture_js='''import {syntheticAnnualExample} from './tests/fixtures/farmdesign-annual-synthetic.mjs';console.log(JSON.stringify(syntheticAnnualExample().data));'''
    example=json.loads(subprocess.check_output(['node','--input-type=module','-e',fixture_js],cwd=ROOT));assert example['farmId']==81011
    file={'name':'fabricated-local-input.json','mimeType':'application/json','buffer':json.dumps(example).encode()}
    bad={'name':'not-supported.mdb','mimeType':'application/octet-stream','buffer':b'not an MDB fixture'}
    malformed={'name':'malformed.json','mimeType':'application/json','buffer':b'{"private_example_sentinel":'}
    mbytes=(site/AUTHOR_ASSET).read_bytes()
    assert hashlib.sha256(mbytes).hexdigest()=='fd3731eed71b4ede98a459aa0e75741af20ef4812345ce96dbe5b49360726109'
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=site))
    ident=f'127.0.0.1:{server.server_port}'
    siteurl=f'http://{ident}/'
    url=siteurl+'?fd=browser#farmdesign'
    thread=threading.Thread(target=server.serve_forever,daemon=True)
    thread.start()
    checks=[];errors=[];requests=[]
    def step(label,test):
        test();checks.append(label)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
            all_pages=[]
            for width,lang in [(1380,'en'),(390,'both')]:
                desc=f'{width}/{lang}'
                context=b.new_context(viewport={'width':width,'height':900},accept_downloads=True)
                context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
                page=context.new_page();all_pages.append((desc,context,page))
                page.on('pageerror',lambda err, desc=desc:errors.append((desc,str(err))))
                page.on('request',lambda req, desc=desc:requests.append((desc,req.method,req.url)))
                page.goto(url,wait_until='domcontentloaded')
                fd=page.locator('[data-browser-design]');fd.wait_for(timeout=12000)
                def ok(name,assertion):
                    step(desc+' '+name,assertion)
                def menu_case(id):
                    expect(fd.locator('#fd-case')).to_have_value(str(id))
                def pick_catalog():
                    fd.locator('[data-fd-tab=cases]').click()
                    expect(fd.locator('#fd-case-catalog-title')).to_be_focused()
                ok('default case opens normally',lambda:menu_case(79))
                ok('new Cases and sources tab usable by focus',pick_catalog)
                ok('keeps two and only two bundled author cases',lambda:expect(fd.locator('[data-fd-public-case]')).to_have_count(2))
                ok('exact author identity is visible',lambda:expect(fd.locator('[data-fd-public-case="80"]')).to_contain_text('Vietnam_NP10_LD_E2'))
                ok('original catalog license is shown',lambda:expect(fd.locator('a[href="https://creativecommons.org/licenses/by/4.0/"]')).to_have_count(1))
                ok('case data version is separate from reference',lambda:expect(fd.locator('[data-fd-public-case="79"]')).to_contain_text('4.21.5.0'))
                ok('course comparison remains not bundled',lambda:expect(fd.locator('[aria-labelledby="fd-case-import-title"]')).to_contain_text('Inputs and outputs are not included'))
                ok('all six course entries have metadata only',lambda:expect(fd.locator('[data-fd-course-case]')).to_have_count(6))
                ok('course template ID 0 is excluded',lambda:expect(fd.locator('[data-fd-course-case="0"]')).to_have_count(0))
                ok('course case titles preserve exact source spelling',lambda:expect(fd.locator('[data-fd-course-case] strong')).to_have_text(['NL farm','Mexico farm','France farm','Nepal farm','India farm (south)','_Exercise']))
                ok('course list cannot download or load internal data',lambda:expect(fd.locator('[data-fd-course-case] :is(a,button,input)')).to_have_count(0))
                ok('course cases do not appear in bundled picker',lambda:expect(fd.locator('#fd-case option')).to_have_count(2))
                ok('fabricated scenario not counted as a case',lambda:expect(fd.locator('.bd-model-paths')).to_contain_text('not an author farm'))
                ok('native application link only, not invoked',lambda:expect(fd.locator('.bd-model-paths a')).to_have_attribute('href','https://github.com/1337816143/FarmSystemDesign/releases/tag/v0.3.26'))
                assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
                checks.append(desc+' no horizontal page overflow')
                with page.expect_download() as dl:
                    fd.locator('[data-fd-published-export="80"]').click()
                downloaded=dl.value
                assert downloaded.suggested_filename=='farmdesign-80-published-inputs.json'
                assert json.loads(downloaded.path().read_text())==input_data['cases'][1]
                checks.append(desc+' downloaded JSON equals published case input exactly')
                ok('export does not switch the active project',lambda:menu_case(79))
                fd.locator('[data-fd-published-load="80"]').click()
                ok('catalog loads the second author case',lambda:menu_case(80))
                pick_catalog()
                fd.locator('#fd-catalog-import').set_input_files(bad)
                ok('unsupported MDB fails without replacing project',lambda:expect(fd.get_by_role('alert')).to_contain_text('reads JSON files only'))
                ok('unsupported file leaves current case alone',lambda:menu_case(80))
                fd.locator('#fd-catalog-import').set_input_files(malformed)
                ok('bad JSON shows error without exposing text',lambda:expect(fd.get_by_role('alert')).to_contain_text('not valid JSON'))
                assert 'private_example_sentinel' not in fd.get_by_role('alert').inner_text()
                checks.append(desc+' JSON error excludes private file text')
                fd.locator('#fd-catalog-import').set_input_files(file)
                ok('input preview is focused',lambda:expect(fd.locator('#fd-case-preview-title')).to_be_focused())
                ok('version is file-declared, not certified',lambda:expect(fd.locator('.bd-case-import-preview')).to_contain_text('Source not verified'))
                ok('preview includes version declared in local file',lambda:expect(fd.locator('.bd-case-import-preview')).to_contain_text('4.21.7.0'))
                ok('staging still leaves current case untouched',lambda:menu_case(80))
                fd.locator('[data-fd-action=case-import-cancel]').click()
                ok('cancel removes pending preview only',lambda:expect(fd.locator('.bd-case-import-preview')).to_have_count(0))
                ok('cancel keeps the active case',lambda:menu_case(80))
                fd.locator('#fd-catalog-import').set_input_files(file)
                fd.locator('[data-fd-action=case-import-apply]').click()
                ok('explicit confirmation loads staged compatible synthetic input',lambda:expect(fd.locator('#fd-case')).to_contain_text('Fabricated simple farm'))
                ok('confirmed user project is not admitted as an author example',lambda:menu_case(''))
                pick_catalog()
                page.once('dialog',lambda d:d.dismiss())
                fd.locator('[data-fd-published-load="79"]').click()
                ok('declining replacement does not discard local project',lambda:expect(fd.locator('#fd-case')).to_contain_text('Fabricated simple farm'))
                page.once('dialog',lambda d:d.accept())
                fd.locator('[data-fd-published-load="79"]').click()
                ok('accepting replacement loads selected source case',lambda:menu_case(79))
                ok('existing nutrient link stays available',lambda:expect(fd.locator('.fd-title a[href*="farmdesign-nutrients"]')).to_have_count(1))
                ok('browser service worker controls the candidate build',lambda:page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=12000))
            server.shutdown();thread.join(timeout=3);server.server_close()
            try:
                with urlopen(siteurl,timeout=1):
                    raise AssertionError('HTTP still running')
            except URLError:
                checks.append('server physically stopped before offline check')
            for desc,c,page in all_pages:
                c.set_offline(True)
                page.goto(url,wait_until='load')
                fd=page.locator('[data-browser-design]');fd.wait_for(timeout=10000)
                fd.locator('[data-fd-tab=cases]').click()
                step(desc+' cold reload sees catalog offline',lambda:expect(fd.locator('[data-fd-public-case]')).to_have_count(2))
                fd.locator('#fd-catalog-import').set_input_files(file)
                step(desc+' disconnected browser still stages local JSON',lambda:expect(fd.locator('#fd-case-preview-title')).to_be_focused())
                fd.locator('[data-fd-action=case-import-apply]').click()
                step(desc+' disconnected browser loads JSON without any API',lambda:expect(fd.locator('#fd-case')).to_contain_text('Fabricated simple farm'))
            assert not errors,errors
            assert not [r for r in requests if '/api/' in r[2] or r[1]!='GET' or (urlparse(r[2]).scheme in {'http','https'} and urlparse(r[2]).netloc!=ident)],requests
            checks.append('no errors, native request, non-GET, or third-party fetch from application')
            version=b.version
            b.close()
    finally:
        if thread.is_alive():
            server.shutdown();server.server_close()
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(json.dumps({'baseline':BASELINE,'browser':locals().get('version'),'passed':len(checks),'checks':checks,
            'caseAssetSha256':hashlib.sha256(mbytes).hexdigest(),'data':'existing public cases and fabricated local test only',
            'courseDataPackaged':False,'published':False},ensure_ascii=False,indent=2)+'\n')
    print(f'{len(checks)} checks passed')

if __name__=='__main__':
    main()
