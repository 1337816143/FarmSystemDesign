"""Cloud/CI browser gate: invented annual labour projects, never course inputs."""
import argparse
import hashlib
import json
import os
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CLI = argparse.ArgumentParser()
CLI.add_argument('--built', action='store_true')
CLI.add_argument('--output', type=Path, required=True)
args = CLI.parse_args()
SITE = ROOT / '_site' if args.built else ROOT
PREFIX = '/FarmSystemDesign'
VERSION = json.loads((ROOT / 'version.json').read_text())['version']
METRICS = ('src/farmdesign/annual-regular-constraint.js', 'src/farmdesign/native-candidate-panel.js',
           'src/farmdesign/native-candidate-review.js', 'src/farmdesign/native-objective-review.js')
SCRIPT = """
import {syntheticAnnualHerd} from './tests/fixtures/farmdesign-herd-synthetic.mjs';
const d=syntheticAnnualHerd().data;
d.tables.FRM[0].Name='Fabricated annual labour roles';
const row=(id,k,name,v,min,max,enabled,goal)=>({OuvID:id,CasID:d.farmId,EntityType:k,ObjName:name,
  Variable:v,Minimum:min,Maximum:max,Constrain:enabled,Objective:goal,Direction:1,Weight:0,Original:99999});
d.optimization={variables:[{DvrID:1,CasID:d.farmId,ObjID:d.tables.RCR[0].RcrID,EntityType:'RotationCrop',
  Variable:'Area',Minimum:1,Maximum:12,ExactUse:false}],indicators:[
    row(12,'sLabour','LabourBalance.Balance','Casual',4,4,true,false),
    row(18,'LabourBalance','Labour balance','HouseholdLeisureTime',15,15,true,true)
]};
const alone=structuredClone(d);
alone.tables.FRM[0].Name='Fabricated leisure goal only';
alone.optimization.indicators=alone.optimization.indicators.filter(x=>x.OuvID===18);
Object.assign(alone.optimization.indicators[0],{Constrain:false,Minimum:9998,Maximum:9999});
console.log(JSON.stringify({mixed:d,alone}));
"""
examples = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SCRIPT], cwd=ROOT))


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path[len(PREFIX):])

    def do_GET(self):
        return super().do_GET() if self.path.startswith(PREFIX + '/') else self.send_error(404)

    def do_HEAD(self):
        return super().do_HEAD() if self.path.startswith(PREFIX + '/') else self.send_error(404)

    def log_message(self, *unused):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(SITE)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_address[1]}{PREFIX}/'
URL = BASE + '?fd=browser#farmdesign'


def by_id(report, idx):
    rows = [r for r in report['rows'] if r['id'] == idx]
    assert len(rows) == 1
    return rows[0]


def verify(browser, width, lang, offline):
    ctx = browser.new_context(viewport={'width': width, 'height': 950}, accept_downloads=True)
    ctx.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
    checks, mistakes = [], []
    ctx.on('request', lambda r: mistakes.append(r.url) if urlsplit(r.url).scheme in ('http','https') and
           (urlsplit(r.url).netloc != urlsplit(BASE).netloc or '/api/' in r.url or r.method != 'GET') else None)

    def new():
        pg=ctx.new_page()
        pg.set_default_timeout(17000)
        pg.on('pageerror', lambda e: mistakes.append(str(e)))
        return pg

    def ok(value, label):
        assert value, (width, lang, label, mistakes)
        checks.append(label)

    pg = new()
    response = pg.goto(URL, wait_until='domcontentloaded')
    ok(response is not None and response.ok and pg.request.get(BASE+'version.json').json()['version'] == VERSION,
       'expected app version')
    pg.locator('[data-browser-design]').wait_for()
    if offline:
        pg.wait_for_function('!!navigator.serviceWorker.controller', timeout=45000)
        ok(pg.evaluate('async()=> (await navigator.serviceWorker.ready).scope') == BASE, 'service worker scope')
        files = {p:hashlib.sha256((SITE/p).read_bytes()).hexdigest() for p in METRICS}
        ok(pg.evaluate("""async input=>{
            for(const [name,expected] of Object.entries(input)){
              const item=await caches.match(new URL(name,location.href).href);
              if(!item?.ok) return false;
              const hash=await crypto.subtle.digest('SHA-256',await item.arrayBuffer());
              if([...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')!==expected)return false;
            } return true;
          }""", files), 'four prefixed cached labour files match the build')
        pg.close()
        ctx.set_offline(True)
        pg=new()
        response=pg.goto(URL, wait_until='domcontentloaded')
        ok(response is not None and response.ok and response.from_service_worker and
           not pg.evaluate('navigator.onLine'), 'fresh actually offline navigation handled by service worker')
    fd=pg.locator('[data-browser-design]')
    fd.wait_for()

    def node(key):
        return fd.locator('[data-fdr-'+key+']')

    def load(name):
        data=examples[name]
        fd.locator('#fd-import').set_input_files({'name':name+'.json','mimeType':'application/json',
                                                  'buffer':json.dumps(data).encode()})
        pg.wait_for_function("""expected=>{
           const d=JSON.parse(localStorage.getItem('farmsystem-farmdesign-browser-v1'))?.document;
           return d?.farmId===expected.farmId&&JSON.stringify(d)===JSON.stringify(expected);
         }""", arg=data)
        fd.locator('[data-fd-tab="land"]').click()
        fd.locator('[data-fdr-panel]>summary').click()
        node('report').wait_for()
        return pg.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')")

    def download(which):
        with pg.expect_download() as event:
            node(which).click()
        return json.loads(event.value.path().read_text(encoding='utf-8'))

    def form_open(expected_zh, expected_en):
        form=fd.locator('[data-fdr-forms] [data-herd-annual-form]')
        form.wait_for(state='attached')
        owner=form.locator('xpath=ancestor::details[1]')
        summary=owner.locator(':scope > summary')
        name=summary.inner_text()
        assert expected_zh in name and (lang!='both' or expected_en in name), (width, lang, name)
        if owner.get_attribute('open') is None:
            summary.click()
        form.wait_for()
        return form

    def submit(form, idx, value):
        for box in form.get_by_role('checkbox').all():
            box.check()
        form.locator('button[type="submit"]').click()
        node(f'output="{idx}"').locator(f'span[title="{value} h/year"]').wait_for()

    saved=load('mixed')
    first=download('report-download')
    ok(first['counts']['checked']==0 and first['counts']['constraints']==2 and
       all(by_id(first,i)['value'] is None for i in (12,18)), 'mixed roles do not calculate without a fresh declaration')
    title1=node('output="12"').get_by_role('rowheader').inner_text()
    title2=node('output="18"').get_by_role('rowheader').inner_text()
    ok('临时用工余缺' in title1 and '家庭闲暇' in title2 and
       (lang!='both' or 'Casual labour balance' in title1 and 'Household leisure' in title2),
       'casual and household labels match selected language')
    form=form_open('核对年度用工与家庭闲暇','Check annual labour and household leisure')
    ok(form.get_by_role('checkbox').count()==3 and form.locator('button[type="submit"]').is_disabled(),
       'both roles use the same three manual annual declarations')
    submit(form,12,4)
    result=download('report-download')
    a,b=by_id(result,12),by_id(result,18)
    ok(result['counts']['checked']==2 and a['status']==b['status']=='within' and
       a['value']==4 and b['value']==15 and a['unit']==b['unit']=='h/year' and
       a['lowerMargin']==a['upperMargin']==b['lowerMargin']==b['upperMargin']==0,
       'closed original intervals and exact h/year values')
    goals=download('goal-download')
    ok(goals['counts']['measured']==1 and goals['counts']['sharedWithLimits']==1 and
       by_id(goals,18)['value']==15 and by_id(goals,18)['weight']==0 and by_id(goals,18)['limitStatus']=='within' and
       result['wholeFarmFeasibility']=='not-assessed' and not result['nativeParity'],
       'one dual-use value, no duplicate goal or optimizer verdict')

    data=node('value="1"')
    area=examples['mixed']['tables']['RCR'][0]['Area']+2
    data.fill(str(area))
    ok(not node('report').count() and not node('copy').count(), 'changed trial invalidates previous evidence and copy')
    node('check').click()
    node('report').wait_for()
    a=by_id(download('report-download'),12)
    ok(a['value'] is None and a['status']=='unverified', 'edited input receives no stale value')
    form=form_open('核对年度用工与家庭闲暇','Check annual labour and household leisure')
    submit(form,12,-4)
    edited=download('report-download')
    a,b=by_id(edited,12),by_id(edited,18)
    ok(a['value']==-4 and b['value']==-13 and a['status']==b['status']=='below' and
       a['lowerMargin']==-8 and b['lowerMargin']==-28 and
       edited['sourceInputDigest']!=edited['editedInputDigest'], 'signed edited labour deficit and leisure preserved')
    copy=download('copy')
    ok(copy['tables']['RCR'][0]['Area']==area and
       saved==pg.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')"), 'trial export leaves original project unchanged')
    form.get_by_role('checkbox').first.uncheck()
    node('output="12"').locator('span[title="-4 h/year"]').wait_for(state='detached')
    after=download('report-download')
    ok(after['counts']['checked']==0 and not after['sources'] and
        all(by_id(after,i)['value'] is None for i in (12,18)), 'withdrawal clears both labour limits')

    alone=load('alone')
    check=download('report-download')
    ok(check['counts']['constraints']==0 and check['counts']['objectives']==1 and not check['sources'],
       'standalone leisure is not turned into a constraint')
    form=form_open('核对家庭闲暇','Check household leisure')
    submit(form,18,15)
    a=by_id(download('goal-download'),18)
    ok(a['value']==15 and a['unit']=='h/year' and a['limitStatus'] is None and a['direction']=='max' and
       not a['alsoLimit'] and not node('copy').count() and
       alone==pg.evaluate("localStorage.getItem('farmsystem-farmdesign-browser-v1')"),
       'household goal-only is calculated but dormant bounds and Original never used')
    ok(not mistakes,'no browser errors or outbound requests')
    pg.close()
    ctx.close()
    assert len(checks)==14+(3 if offline else 0),checks
    return checks

try:
    with sync_playwright() as p:
        runtime=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH')
        browser=p.chromium.launch(**({'executable_path':runtime} if runtime else {}))
        metrics=[{'width':width,'language':lang,'offline':off,'passed':verify(browser,width,lang,off)}
                 for width,lang,off in [(1280,'both',False),(360,'zh',True)]]
        result={'version':VERSION,'chromium':browser.version,'fixture':'synthetic only',
                'groups':sum(len(x['passed']) for x in metrics),'contexts':metrics,'nativeOptimizerParity':False}
        browser.close()
finally:
    server.shutdown()
    server.server_close()

assert result['groups']==31
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,ensure_ascii=False))
