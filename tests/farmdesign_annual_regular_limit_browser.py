"""Exercise only invented records, with a real offline reload and no remote service."""
import argparse
import functools
import json
import os
import subprocess
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def verify_regular_limit(browser, base, check):
    script = ('import {syntheticAnnualHerd} from "./tests/fixtures/farmdesign-herd-synthetic.mjs";'
              'console.log(JSON.stringify(syntheticAnnualHerd().data));')
    source = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    target = base.rstrip('/') + '/?fd=browser#farmdesign'
    for width, lang, offline in ((1400, 'en', False), (390, 'both', False), (390, 'zh', True)):
        context = browser.new_context(viewport={'width': width, 'height': 950})
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        page = context.new_page()
        page.set_default_timeout(12000)
        errors, external = [], []

        def inspect(request):
            url = urlsplit(request.url)
            if url.scheme in ('http', 'https') and (url.netloc != urlsplit(base).netloc or
                                                    '/api/' in url.path or request.method != 'GET'):
                external.append(url.path)

        context.on('request', inspect)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(target)
        fd = page.locator('[data-browser-design]')
        fd.wait_for()

        def ok(msg, cond):
            check(f'{width}px {lang} {"offline" if offline else "online"}: {msg}', cond)

        def tab(name):
            fd.locator('[data-fd-tab="'+name+'"]').click()

        if offline:
            page.wait_for_function('!!navigator.serviceWorker.controller')
            context.set_offline(True)
            page.reload()
            fd.wait_for()
            ok('offline shell and new assets', page.evaluate("""async()=>!navigator.onLine&&
                Boolean(await caches.match('./src/farmdesign/annual-regular-panel.js'))&&
                Boolean(await caches.match('./src/farmdesign/annual-regular-constraint.js'))&&
                Boolean(await caches.match('./docs/FARMDESIGN_REGULAR_LABOUR_LIMIT.md'))"""))
        form = fd.locator('[data-herd-annual-form]')
        button = form.locator('[data-herd-annual-run]')
        card = fd.locator('[data-regular-labour-status]')
        failed = fd.locator('[data-regular-labour-error]')
        results = fd.locator('[data-herd-annual-results]')

        def field(name):
            return form.locator('[name="'+name+'"]')

        def exercise(tag, minimum, maximum):
            d = json.loads(json.dumps(source))
            d['tables']['FRM'][0]['Name'] = 'Synthetic regular limit '+tag
            first = {'CasID':d['farmId'], 'OuvID':12, 'EntityType':'sLabour', 'ObjName':'LabourBalance.Balance',
                     'Variable':'Regular', 'Objective':True, 'Constrain':tag != 'inactive', 'Direction':1,
                     'Minimum':minimum, 'Maximum':maximum, 'Original':77777}
            other = {'CasID':d['farmId'], 'OuvID':21, 'EntityType':'sFeed', 'ObjName':'Other', 'Variable':'CP',
                     'Objective':False, 'Constrain':True, 'Direction':-1, 'Minimum':0, 'Maximum':5}
            d['optimization'] = {'variables':[], 'indicators':[first, other]}
            if tag == 'duplicate':
                d['optimization']['indicators'].append({**first, 'OuvID':42})
            fd.locator('#fd-import').set_input_files({'name':'fabricated.json','mimeType':'application/json',
                                                     'buffer':json.dumps(d).encode()})
            fd.locator('#fd-case option[value=""]:checked').filter(
                has_text=d['tables']['FRM'][0]['Name']).wait_for(state='attached')
            tab('annual')
            ok(tag+' requires fresh confirmation', button.is_disabled() and not card.count() and not failed.count())
            field('herd-coverage').check()
            field('herd-units').check()
            ok(tag+' blank hours still unconfirmed', button.is_disabled() and not card.count())
            field('herd-blank-casual').check()
            button.click()
            results.wait_for()
            if tag == 'inactive':
                ok('inactive limit hidden', not failed.count() and not card.count())
                return
            if tag == 'duplicate':
                failed.wait_for()
                ok('duplicate limit isolated from herd results', not card.count() and
                   results.locator('[data-herd-annual-metric]').count() == 18)
                return
            card.wait_for()
            ok(tag+' inclusive bounds and recomputed value', card.get_attribute('data-regular-labour-status') == tag
               and card.locator('[data-regular-hours]').inner_text() == '11'
               and card.locator('[data-regular-lower]').inner_text() == str(minimum)
               and card.locator('[data-regular-upper]').inner_text() == str(maximum))
            body = card.inner_text()
            ok(tag+' units and whole-farm caveat', 'h/year' in body and '77777' not in body and
               (lang == 'zh' or 'whole-farm feasibility' in body) and (lang == 'en' or '未判断全农场可行性' in body))
            ok(tag+' responsive', page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
            if tag == 'within':
                tab('overview')
                tab('annual')
                card.wait_for()
                ok('returning to the same confirmed run', card.is_visible())
            field('herd-units').uncheck()
            ok(tag+' invalidate on unit change', not results.count() and not card.count() and button.is_disabled())

        for params in [('within',0,11), ('below',12,15), ('above',-10,10), ('duplicate',0,11), ('inactive',0,11)]:
            exercise(*params)
        fd.locator('#fd-case').select_option('80')
        tab('annual')
        ok('case switch cleared all results', not card.count() and not results.count() and not failed.count())
        ok('no errors, network writes or external requests', not errors and not external)
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url')
    parser.add_argument('--built',action='store_true')
    args = parser.parse_args()
    checks = []

    def verify(name, result):
        assert result, name
        checks.append(name)

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass

    base = args.url
    if not base:
        directory = ROOT/'_site' if args.built else ROOT
        web = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(directory)))
        threading.Thread(target=web.serve_forever,daemon=True).start()
        base = 'http://127.0.0.1:'+str(web.server_address[1])
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True,executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        verify_regular_limit(browser, base, verify)
        print(json.dumps({'browser':browser.version,'count':len(checks),'checks':checks},indent=2))
        browser.close()
