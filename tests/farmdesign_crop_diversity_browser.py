"""Synthetic crop-area diversity workbench checks; no archived inputs used."""
import functools, json, math, os, subprocess, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
site=root/'_site'
assert (site/'offline-manifest.json').exists(), 'Build the exact checkout first'
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {artificialLand} from './tests/fixtures/farmdesign-land-fabricated.mjs';
const a=artificialLand();a.provenance={version:'4.21.7.0'};
for(const r of a.tables.ROT) r.FrmID=a.farmId;
for(const c of a.tables.CRP) Object.assign(c,{SpeciesNumber:1,SpeciesProportions:'1'});
const b=structuredClone(a);b.tables.CRP[0].SpeciesNumber=2;
console.log(JSON.stringify([a,b]));
"""],cwd=root))

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        prefix='/FarmSystemDesign/'
        if not self.path.startswith(prefix): return self.send_error(404)
        self.path=self.path[len(prefix)-1:]
        return super().do_GET()
    def log_message(self,*_): pass

s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(site)))
threading.Thread(target=s.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(s.server_port)+'/FarmSystemDesign/'
key='farmsystem-farmdesign-browser-v1'

try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        c=b.new_context(viewport={'width':360,'height':820})
        failures=[]
        c.on('request',lambda req: failures.append('unsolicited request') if urlsplit(req.url).scheme in ('http','https') and (not req.url.startswith(url) or req.method!='GET') else None)
        c.add_init_script('localStorage.setItem("farmsystem-language-v1","both")')
        page=c.new_page()
        page.on('pageerror',lambda _e:failures.append('page error'))
        page.goto(url+'?fd=browser#farmdesign')
        page.wait_for_function('navigator.serviceWorker.controller !== null')
        sw=page.evaluate('async()=>({scope:(await navigator.serviceWorker.ready).scope,cache:!!await caches.match("./src/farmdesign/crop-diversity.js")})')
        assert sw=={'scope':url,'cache':True}

        def upload(index):
            doc=data[index]
            page.locator('#fd-import').set_input_files({'name':'synthetic-'+str(index)+'.json','mimeType':'application/json','buffer':json.dumps(doc).encode()})
            page.wait_for_function('(d)=>JSON.stringify(JSON.parse(localStorage.getItem('+json.dumps(key)+'))?.document)===JSON.stringify(d)',arg=doc)

        def read(calculated=True):
            page.locator('[data-fd-tab="land"]').click()
            panel=page.locator('[data-fd-crop-diversity]')
            if panel.get_attribute('open') is None: panel.locator('summary').click()
            assert '种植作物多样性' in panel.inner_text() and 'Crop-area diversity' in panel.inner_text()
            if calculated:
                assert abs(float(panel.locator('[data-fd-shannon]').inner_text())-(-.5*math.log(.5)-.5*math.log(.25)))<1e-7
                assert abs(float(panel.locator('[data-fd-margalef]').inner_text())-2/math.log(40000))<1e-7
            else:
                assert panel.locator('[data-fd-diversity-unavailable]').is_visible()
                assert not panel.locator('[data-fd-shannon],[data-fd-margalef]').count()

        upload(0);read()
        upload(1);read(False)
        upload(0)
        page.close();s.shutdown();s.server_close();assert s.socket.fileno()==-1
        c.set_offline(True)
        page=c.new_page()
        page.set_viewport_size({'width':1366,'height':900})
        page.on('pageerror',lambda _e:failures.append('page error'))
        page.goto(url+'?fd=browser#farmdesign')
        assert page.evaluate('!navigator.onLine')
        read()
        assert not failures
        c.close();b.close()
finally:
    s.shutdown();s.server_close()
print('Crop-area diversity: online mobile, replacement guard, offline desktop, cached exact module, zero errors.')
