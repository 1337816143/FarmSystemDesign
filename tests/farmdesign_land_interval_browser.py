"""FarmDESIGN land-only controls: synthetic data, loopback server, and offline reload."""
import argparse, functools, json, os, subprocess, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('--output',type=Path,required=True);p.add_argument('--built',action='store_true')
args=p.parse_args()
out=args.output.resolve();out.mkdir(exist_ok=True,parents=True)
site=root/'_site' if args.built else root
example=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {artificialLand} from './tests/fixtures/farmdesign-land-fabricated.mjs';console.log(JSON.stringify(artificialLand(24)))"],cwd=root))
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(site)))
threading.Thread(target=server.serve_forever,daemon=True).start()
entry='http://127.0.0.1:'+str(server.server_address[1])+'/?fd=browser#farmdesign'
def check(browser,width,lang,offline):
    context=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
    errors=[];checks=[]
    page=context.new_page();page.set_default_timeout(12000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    context.on('request',lambda r:errors.append('unexpected request') if r.method!='GET' or
        urlsplit(r.url).hostname not in ('127.0.0.1',None) or '/api/' in r.url else None)
    page.add_init_script("localStorage.setItem('farmsystem-language-v1',"+json.dumps(lang)+")")
    page.goto(entry);fd=page.locator('[data-browser-design]');fd.wait_for()
    def ok(value,name):
        if not value:raise AssertionError((width,lang,name,errors))
        checks.append(name)
    def el(name):return fd.locator('[data-land-'+name+']')
    def tab(name):fd.locator('[data-fd-tab="'+name+'"]').click()
    if offline:
        page.wait_for_function('!!navigator.serviceWorker.controller')
        context.set_offline(True)
        page.reload();fd.wait_for()
        ok(page.evaluate('!navigator.onLine && !!navigator.serviceWorker.controller'),'offline shell')
    fd.locator('#fd-import').set_input_files({'name':'synthetic.json','mimeType':'application/json','buffer':json.dumps(example).encode()})
    page.wait_for_function("""JSON.parse(localStorage.getItem('farmsystem-farmdesign-browser-v1')).document.farmId===101""")
    saved=page.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")
    tab('land')
    ok(el('panel').is_visible(),'panel')
    ok(el('stop').is_disabled() and el('run').is_enabled(),'initial controls')
    el('cap').select_option('2048')
    el('run').evaluate("(b)=>{b.click();b.closest('section').querySelector('[data-land-stop]').click()}")
    ok(el('stop').is_disabled() and el('choice').count()==0,'cancel')
    ok(('停止' in el('status').inner_text() or 'stopped' in el('status').inner_text()),'stop feedback')
    el('cap').select_option('8');el('run').click();el('choice').wait_for()
    page.wait_for_function("!!document.querySelector('[data-land-detail] table')")
    ok('8' in el('status').inner_text(),'cap')
    ok(('上限' in el('status').inner_text() or 'partial results' in el('status').inner_text()),'partial results')
    ok(all(s in el('coverage').inner_text() for s in ('3','1','2')),'scope')
    ok(el('detail').locator('table').count()==2,'two tables')
    ok(el('download').is_enabled(),'separate download')
    ok(page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'page width')
    page.locator('[data-land-panel]').screenshot(path=str(out/f'land-{width}-{lang}.png'))
    with page.expect_download() as handle:el('download').click()
    copied=json.loads(handle.value.path().read_text('utf8'))
    ok(copied['farmId']==101 and copied['optimization']==example['optimization'],'identity and declarations')
    ok(copied['tables']['RCR']!=example['tables']['RCR'],'new areas')
    copied['tables']['RCR']=example['tables']['RCR']
    ok(copied==example,'only land changed')
    ok(saved==page.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')"),'original unchanged')
    el('choice').select_option('0')
    page.wait_for_function("document.querySelector('[data-land-detail]')?.querySelectorAll('table').length===1")
    ok(el('download').is_disabled(),'original not exported as new')
    el('grid').select_option('3');ok(el('choice').count()==0,'stale results removed')
    el('run').click();tab('setup')
    ok(not el('panel').count(),'unmount')
    tab('land');ok(el('choice').count()==0,'fresh session')
    ok(not errors,'no page or network errors')
    context.close()
    return {'width':width,'language':lang,'offline':offline,'passed':len(checks),'checks':checks}
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        report=[check(browser,*settings)for settings in [(1400,'en',False),(390,'both',False),(390,'zh',True)]]
        browser.close()
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    print('Land controls:',sum(r['passed']for r in report),'checks across',len(report),'sessions.')
finally:
    server.shutdown();server.server_close()
