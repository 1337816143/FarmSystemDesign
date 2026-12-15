"""Verify component accounting and case 80 export after real service-worker precaching."""
import argparse, functools, http.server, json, os, shutil, threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
built=Path(__file__).resolve().parents[1]/'_site'
assert (built/'offline-manifest.json').is_file()

class Quiet(http.server.SimpleHTTPRequestHandler):
    hits=[]
    def log_request(self,*args):self.hits.append(self.path)
    def log_message(self,*args):pass

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=built)) as server:
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with sync_playwright() as pw:
            chromium=pw.chromium.launch(headless=True,executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or shutil.which('chromium'))
            context=chromium.new_context(accept_downloads=True)
            page=context.new_page()
            errors=[];urls=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('request',lambda r:urls.append(r.url))
            base='http://127.0.0.1:'+str(server.server_port)
            page.goto(base+'/?fd=browser#farmdesign')
            page.locator('[data-browser-design]').wait_for()
            page.wait_for_function('Boolean(navigator.serviceWorker.controller)',timeout=15000)
            assert page.evaluate("caches.match('./src/farmdesign/study-preview.js').then(Boolean)")
            assert page.evaluate("caches.match('./src/farmdesign/household-study.js').then(Boolean)")
            page.wait_for_load_state('networkidle')
            online=len(urls); online_http=len(Quiet.hits)
            context.set_offline(True)
            page.reload()
            fd=page.locator('[data-browser-design]');fd.wait_for()
            fd.locator('#fd-case').select_option('80')
            fd.locator('[data-fd-tab="study"]').click()
            assert fd.locator('#bd-study-np-unresolved').is_visible()
            fd.locator('#bd-study-eggs').select_option('none-at-home')
            fd.locator('#bd-study-firewood').select_option('deduct')
            fd.locator('[data-fd-action="study-what-if"]').click()
            assert fd.locator('[data-study-highlight="hypothesis.FreeBudget"] strong').inner_text()=='39,742,175.37'
            for method in ('soil','feed'):
                fd.locator(f'[data-fd-action="study-{method}"]').click()
                tag=fd.locator(f'[data-study-origin="{method}"]')
                tag.wait_for(); assert tag.get_attribute('data-kind')=='matches-bundled-input'
            assert '-3.24%' in fd.locator('[data-study-feed-row="Grazing.Energy"]').inner_text()
            assert fd.locator('[data-study-highlight="ResidualPPerHa"] strong').inner_text()=='27.002789'
            with page.expect_download() as pending:
                fd.locator('[data-fd-action="study-export"]').click()
            r=json.loads(Path(pending.value.path()).read_text())
            assert r['hypotheticalHousehold']['assumptions']=={'eggs':'none-at-home','firewood':'deduct'}
            assert r['methods']['soil']['calculationMode']=='scenario'
            assert r['methods']['feed']['rows'][1]['comparison']['unit']=='kVEM'
            assert len(Quiet.hits)==online_http,Quiet.hits[online_http:]
            assert not errors,errors
            assert all(urlsplit(url).netloc==urlsplit(base).netloc and '/api/' not in url for url in urls),urls
            data={'offline':True,'ranHypothesis':True,'downloadedWithAssumptions':True,'soilAndFeedOffline':True,'onlinePageRequests':online,
                  'offlineBrowserRequestEvents':len(urls)-online,'offlineLoopbackHTTPRequests':len(Quiet.hits)-online_http,'apiOrExternal':False,'pageErrors':errors}
            args.output.write_text(json.dumps(data,indent=2)+'\n')
            print(json.dumps(data))
            chromium.close()
    finally:
        server.shutdown();thread.join()
