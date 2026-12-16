"""Published-path economics browser gate with synthetic data only."""
import argparse, functools, json, os, threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from farmdesign_product_ledgers_browser import verify_product_ledgers
from farmdesign_enterprise_costs_browser import verify_enterprise_costs
from http.server import SimpleHTTPRequestHandler

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return super().translate_path(path[len('/FarmSystemDesign'):])
    def do_GET(self):
        if not self.path.startswith('/FarmSystemDesign/'):return self.send_error(404)
        return super().do_GET()
    def do_HEAD(self):
        if not self.path.startswith('/FarmSystemDesign/'):return self.send_error(404)
        return super().do_HEAD()
    def log_message(self,*_): pass

p=argparse.ArgumentParser()
p.add_argument('--output',type=Path,required=True)
output=p.parse_args().output
site=Path(__file__).resolve().parents[1]/'_site'
assert (site/'offline-manifest.json').is_file()
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(site)))
threading.Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}/FarmSystemDesign'
done={}
def gate(suite,browser,name,expected):
    checks=[]
    def verify(label,passed):
        assert passed, label
        checks.append(label)
    suite(browser,base,verify)
    assert len(checks)==expected, (name,len(checks),expected)
    done[name]=len(checks)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        gate(verify_product_ledgers,b,'productLedger',54)
        gate(verify_enterprise_costs,b,'enterpriseCosts',58)
        b.close()
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(done,sort_keys=True)+'\n')
    print('Synthetic economics:',done)
finally:
    s.shutdown();s.server_close()
