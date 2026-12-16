"""Check annual costs with fictional inputs, including offline and revoked scope."""
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from farmdesign_product_ledgers_browser import import_annual, offline_tab

ROOT = Path(__file__).resolve().parents[1]


def cost_input():
    js = ('import {costFixture} from "./tests/fixtures/farmdesign-enterprise-costs.mjs";'
          'console.log(JSON.stringify(costFixture()));')
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))


def verify_enterprise_costs(browser, base, check):
    url = base.rstrip('/') + '/?fd=browser#farmdesign'
    for width, lang, offline in ((1440, 'en', False), (390, 'both', False), (360, 'zh', True)):
        context = browser.new_context(viewport={'width': width, 'height': 900})
        context.set_default_timeout(16000)
        context.add_init_script('if(/^https?:$/.test(location.protocol))localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        bad, errors = [], []

        def inspect(req):
            u = urlsplit(req.url)
            if u.scheme in ('http', 'https') and (u.netloc != urlsplit(url).netloc or
                                                  req.method != 'GET' or '/api/' in u.path):
                bad.append(req.method)
        context.on('request', inspect)
        context.on('page', lambda tab: tab.on('pageerror', lambda e: errors.append(type(e).__name__)))
        page = context.new_page()
        page.goto(url)
        page.locator('[data-browser-design]').wait_for()

        def ok(name, passed):
            check('costs '+lang+' '+str(width)+(' offline' if offline else ' online')+': '+name, passed)
        if offline:
            page = offline_tab(context, page, url)
            ok('offline dependencies cached', page.evaluate("""async()=>!navigator.onLine &&
                !!await caches.match('./src/farmdesign/annual-enterprise-costs.js') &&
                !!await caches.match('./src/farmdesign/annual-enterprise-costs-panel.js') &&
                !!await caches.match('./docs/FARMDESIGN_ENTERPRISE_COSTS.md')"""))

        def open_costs(d):
            fd = import_annual(page, d)
            led = fd.locator('[data-product-ledgers]')
            led.locator('summary').first.click()
            led.locator('[data-ledger-confirm]').check()
            cost = led.locator('[data-enterprise-costs]')
            cost.locator('summary').click()
            return fd, led, cost, cost.locator('[data-cost-confirm]')

        def values(panel):
            return panel.evaluate("""e=>Object.fromEntries([...e.querySelectorAll('[data-cost-line]')].map(
                x=>[x.dataset.costLine, x.querySelector('data')?Number(x.querySelector('data').value):null]))""")

        d = cost_input()
        fd, led, panel, agree = open_costs(d)
        ok('separate rates declaration', not agree.is_checked() and not values(panel))
        agree.focus()
        page.keyboard.press('Space')
        panel.locator('[data-cost-line=TotalFarmCosts]').wait_for()
        a = values(panel)
        ok('confirm by keyboard', agree.is_checked() and len(a) == 10)
        ok('imputed family costs', a['OwnLabourCosts'] == 290)
        ok('signed household time', a['ReturnToLabour'] == 15125 / 34)
        ok('farm area denominator', a['AnimalMargins.MarginPerHa'] == 5230 and a['perHaProfit'] == 15125 / 3)
        ok('separate interest and depreciation', a['Depreciation'] == 260 and a['Interest'] == 610)
        ok('variable and total costs', (a['TotalVariableCosts'], a['TotalVariableCostsWithLabor'],
                                      a['TotalFarmCosts']) == (860, 1034, 2261))
        ok('readable money and both signed hour and profit denominators', '444.85' in panel.inner_text() and
           '40 − 6 = 34' in panel.inner_text() and '15,125 USD' in panel.inner_text())
        ok('unit and no simulated reference', 'USD' in panel.inner_text() and '77777' not in panel.inner_text())
        ok('no overflow', panel.evaluate("""e=>[e,...e.querySelectorAll('dl,dt,dd,p')].every(
            x=>x.scrollWidth<=x.clientWidth+1)"""))
        ok('link to formulas', panel.locator('a[href$="FARMDESIGN_ENTERPRISE_COSTS.md"]').count() == 1)
        agree.uncheck()
        ok('other ledger intact', not values(panel) and led.locator('table').count() == 1)
        agree.evaluate('x=>{x.click();x.click()}')
        page.evaluate("()=>new Promise(r=>setTimeout(r,120))")
        ok('revoked before async completion', not agree.is_checked() and not values(panel))
        agree.check()
        panel.locator('[data-cost-line=TotalFarmCosts]').wait_for()
        led.locator('[data-ledger-confirm]').uncheck()
        ok('revoke product units drops cost panel', not panel.count() and not led.locator('table').count())
        d['tables']['ECN'][0]['HiredCasualLabor'] = 18
        fd, led, panel, agree = open_costs(d)
        agree.check()
        panel.locator('[data-cost-line=TotalFarmCosts]').wait_for()
        b = values(panel)
        ok('reimport resets hours', b['ReturnToLabour'] == 15185 / 46)
        ok('casual shortfall correctly priced', b['TotalFarmCosts'] == 2231 and b['OwnLabourCosts'] == 320)
        fd.locator('[name=no-other-ledgers]').uncheck()
        ok('revoke annual declaration', not fd.locator('[data-annual-results]').count() and not panel.count())
        d['tables']['HMR'][0]['CasualLaborInput'] = 1
        fd, led, panel, agree = open_costs(d)
        agree.check()
        panel.locator('[data-cost-withheld]').wait_for()
        held = values(panel)
        ok('no false zeros for unsupported hours', panel.locator('[data-cost-held]').count() == 4 and
           held['TotalFarmCosts'] is None and held['ReturnToLabour'] is None and held['Interest'] == 610)
        ok('read-only, local', not bad and not errors)
        context.close()
