"""Exercise the annual profit card using synthetic local files and no network writes."""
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


def verify_profit_limit(browser, base, check):
    code = ('import {syntheticAnnualExample} from "./tests/fixtures/farmdesign-annual-synthetic.mjs";'
            'console.log(JSON.stringify(syntheticAnnualExample().data));')
    fixture = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT))
    fixture['tables']['FRT'][0]['Price'] = 2
    target = base.rstrip('/') + '/?fd=browser#farmdesign'
    for width, lang, offline in ((1400, 'en', False), (390, 'both', False), (390, 'zh', True)):
        context = browser.new_context(viewport={'width': width, 'height': 940})
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        page = context.new_page()
        page.set_default_timeout(16000)
        external, errors = [], []

        def inspect(req):
            url = urlsplit(req.url)
            if url.scheme in ('http', 'https') and (url.netloc != urlsplit(base).netloc or
                                                   '/api/' in url.path or req.method != 'GET'):
                external.append(url.path)

        context.on('request', inspect)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(target)
        fd = page.locator('[data-browser-design]')
        fd.wait_for()

        def ok(msg, cond):
            check(f'Profit {width}px {lang} {"offline" if offline else "online"}: {msg}', cond)

        def tab(name):
            fd.locator('[data-fd-tab="'+name+'"]').click()

        if offline:
            page.wait_for_function('!!navigator.serviceWorker.controller')
            context.set_offline(True)
            page.reload()
            fd.wait_for()
            ok('offline assets', page.evaluate("""async()=>!navigator.onLine&&
              Boolean(await caches.match('./src/farmdesign/annual-profit-panel.js'))&&
              Boolean(await caches.match('./src/farmdesign/annual-profit-constraint.js'))&&
              Boolean(await caches.match('./docs/FARMDESIGN_OPERATING_PROFIT_LIMIT.md'))"""))

        form = fd.locator('[data-annual-form]')
        button = form.locator('[data-annual-run]')
        results = fd.locator('[data-annual-results]')
        card = fd.locator('[data-operating-profit-status]')
        blocked = fd.locator('[data-operating-profit-error]')

        def field(name):
            return form.locator('[name="'+name+'"]')

        def exercise(tag, minimum, maximum):
            d = json.loads(json.dumps(fixture))
            name = 'Synthetic annual profit '+tag
            d['tables']['FRM'][0]['Name'] = name
            row = {'CasID':d['farmId'], 'OuvID':42, 'EntityType':'EconomicResults', 'ObjName':'EconomicResults',
                   'Variable':'OperatingProfit','Objective':True, 'Constrain':tag != 'inactive', 'Direction':1,
                   'Minimum':minimum, 'Maximum':maximum,'Original':77777}
            d['optimization'] = {'variables':[], 'indicators':[row]}
            if tag == 'duplicate':
                d['optimization']['indicators'].append({**row, 'OuvID':47})
            fd.locator('#fd-import').set_input_files({'name':'synthetic.json', 'mimeType':'application/json',
                                                     'buffer':json.dumps(d).encode()})
            fd.locator('#fd-case option[value=""]:checked').filter(has_text=name).wait_for(state='attached')
            tab('annual')
            ok(tag+' no inherited result', button.is_disabled() and not results.count() and not card.count())
            field('coverage').check()
            field('finance').check()
            field('currency-mode').select_option('literal-source-only')
            field('currency-source').fill('USD')
            field('no-other-ledgers').check()
            field('FRT-0').select_option('kg/kg')
            if tag == 'within':
                button.click()
                fd.locator('[data-annual-finance-withheld="price-units-unconfirmed"]').wait_for()
                ok('unknown units withhold the card', not card.count() and not blocked.count())
            field('PST-0').select_option('kg/tonne' if tag == 'converted' else 'litre/litre')
            button.click()
            fd.locator('[data-annual-results="annual-labour-and-budget"]').wait_for()
            if tag == 'inactive':
                ok('objective only, no limit', not card.count() and not blocked.count())
                return
            if tag in ('duplicate','converted'):
                blocked.wait_for()
                ok(tag+' still has independent annual results', not card.count() and
                   results.locator('[data-annual-metric]').count() == 11)
                return
            card.wait_for()
            ok(tag+' recomputed profit and exact range', card.get_attribute('data-operating-profit-status') == tag
               and card.locator('[data-profit-value]').inner_text() == '470'
               and card.locator('[data-profit-lower]').inner_text() == str(minimum)
               and card.locator('[data-profit-upper]').inner_text() == str(maximum))
            text = card.inner_text()
            ok(tag+' profit unit and scope', 'USD/year' in text and '77777' not in text and
               (lang == 'zh' or 'whole-farm feasibility' in text) and (lang == 'en' or '不判断全场可行性' in text))
            if tag == 'within':
                card.locator('summary').click()
                ok('all 19 rows are visible and grouped', card.locator('[data-profit-term]:visible').count()==19
                   and card.locator('[data-profit-term="ManureCosts"] td').last.inner_text()=='50'
                   and card.locator('[data-profit-term="PesticideCosts"] td').last.inner_text()=='8')
                ok('stored raw amount on each row', card.locator('data[value]').count()==19 and
                   card.locator('[data-profit-term="OperatingProfit"] data').get_attribute('value')=='470')
                ok('readable width', page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
                   card.locator('table').evaluate_all('tables=>tables.every(t=>t.scrollWidth<=t.parentNode.clientWidth+1)'))
                tab('overview')
                tab('annual')
                card.wait_for()
                ok('confirmed run restored',card.is_visible())
            field('FRT-0').select_option('kg/tonne')
            ok(tag+' invalidate after price edit',not card.count() and not results.count())

        for args in [('within',470,470),('above',-20,460),('below',471,500),('inactive',0,470),
                     ('converted',0,470),('duplicate',0,470)]:
            exercise(*args)
        fd.locator('#fd-case').select_option('80')
        tab('annual')
        ok('case switch clears profit and failure', not card.count() and not results.count() and not blocked.count())
        ok('no uncaught errors, writes or external HTTP requests', not external and not errors)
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
        verify_profit_limit(browser,base,verify)
        print(json.dumps({'browser':browser.version,'count':len(checks),'checks':checks},indent=2))
        browser.close()
