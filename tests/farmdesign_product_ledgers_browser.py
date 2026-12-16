"""Exercise the annual enterprise ledgers. Synthetic accounts only, no uploads."""
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def synthetic():
    code = ('import {productLedgerFixture} from "./tests/fixtures/farmdesign-product-ledgers.mjs";'
            'console.log(JSON.stringify(productLedgerFixture()));')
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT))


def import_annual(page, doc, *, purchase_unit='kg/kg'):
    fd = page.locator('[data-browser-design]')
    fd.locator('#fd-import').set_input_files({
        'name': 'local-enterprises.json', 'mimeType': 'application/json', 'buffer': json.dumps(doc).encode()
    })
    fd.locator('#fd-case option[value=""]:checked').filter(
        has_text=doc['tables']['FRM'][0]['Name']).wait_for(state='attached')
    fd.locator('[data-fd-tab="annual"]').click()
    form = fd.locator('[data-annual-form]')
    assert not fd.locator('[data-product-ledgers]').count()
    form.locator('[name=coverage]').check()
    if form.locator('[name=blank-casual]').count():
        form.locator('[name=blank-casual]').check()
    if form.locator('[name=finance]').count():
        form.locator('[name=finance]').check()
        form.locator('[name=currency-mode]').select_option('literal-source-only')
        form.locator('[name=currency-source]').fill(doc['tables']['ECN'][0]['Currenc'])
        form.locator('[name=no-other-ledgers]').check()
        for item in form.locator('[name^=no-product-], [name^=no-allocation-]').all():
            item.check()
        for item in form.locator('select[name^=FRT-],select[name^=PST-]').all():
            item.select_option(purchase_unit)
    form.locator('[data-annual-run]').click()
    fd.locator('[data-annual-results]').wait_for()
    return fd


def offline_tab(context, seed, url):
    seed.wait_for_function('!!navigator.serviceWorker.controller')
    context.set_offline(True)
    page = context.new_page()
    page.goto(url)
    page.locator('[data-browser-design]').wait_for()
    assert page.evaluate("""async()=>!navigator.onLine && !!navigator.serviceWorker.controller &&
        !!await caches.match('./src/farmdesign/annual-product-ledgers.js') &&
        !!await caches.match('./src/farmdesign/annual-product-ledgers-panel.js') &&
        !!await caches.match('./docs/FARMDESIGN_PRODUCT_LEDGERS.md')""")
    seed.close()
    return page


def verify_product_ledgers(browser, base, check):
    url = base.rstrip('/') + '/?fd=browser#farmdesign'
    for width, lang, offline in ((1440, 'en', False), (390, 'both', False), (360, 'zh', True)):
        context = browser.new_context(viewport={'width': width, 'height': 940})
        context.set_default_timeout(16000)
        context.add_init_script('if(location.protocol==="http:"||location.protocol==="https:")localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        external, errors = [], []

        def inspect(req):
            u = urlsplit(req.url)
            if u.scheme in ('http', 'https') and (u.netloc != urlsplit(base).netloc or
                                                  '/api/' in u.path or req.method != 'GET'):
                external.append(u.path)
        context.on('request', inspect)
        context.on('page', lambda page: page.on('pageerror', lambda error: errors.append(str(error))))
        seed = context.new_page()
        seed.goto(url)
        seed.locator('[data-browser-design]').wait_for()
        page = offline_tab(context, seed, url) if offline else seed

        def ok(label, condition):
            check(f'enterprise {lang} {width}px {"offline" if offline else "online"}: {label}', condition)

        fd = import_annual(page, synthetic())
        ledger = fd.locator('[data-product-ledgers]')
        consent = ledger.locator('[data-ledger-confirm]')
        ledger.locator('summary').click()
        ok('explicit confirmation', not consent.is_checked() and not ledger.locator('table').count())
        consent.check()
        ledger.locator('[data-ledger-table="cropMargins"]').wait_for()
        ok('three tables and local currency', ledger.locator('[data-ledger-book]').count() == 3 and
           'USD' in ledger.inner_text() and '77777' not in ledger.inner_text())
        ok('production value is not sales', (lang == 'en' or '销售收入' in ledger.inner_text()) and
           (lang == 'zh' or 'Sales revenue' in ledger.inner_text()))
        ok('safe source name', 'Crop <A>' in ledger.locator('tbody th').first.inner_text() and
           not ledger.locator('tbody a').count())
        for book, rows, blank, field, value in [
            ('cropMargins', 3, 1, 'Margin', '-70'),
            ('cropProducts', 4, 2, 'SelfSupply', '1'),
            ('animalProducts', 2, 0, 'Returns', '1752')
        ]:
            btn = ledger.locator('[data-ledger-book="'+book+'"]')
            btn.focus()
            page.keyboard.press('Enter')
            table = ledger.locator('[data-ledger-table="'+book+'"]')
            table.wait_for()
            ok(book+' row count and focus', table.locator('tbody tr').count() == rows and
               btn.get_attribute('aria-pressed') == 'true' and
               ledger.locator('[aria-pressed="true"]').count() == 1)
            ok(book+' signed value, no denominator display', table.locator('.bd-ledger-empty').count() == blank and
               table.locator('[data-ledger-id="2"] [data-ledger-field="'+field+'"] data').get_attribute('value') == value)
            ok(book+' responsive', page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
               ledger.evaluate("""node=>[node,node.querySelector('.bd-ledger-scroll'),
                 ...node.querySelectorAll('tbody th,tbody td')].every(e=>e.scrollWidth<=e.clientWidth+1)"""))
        consent.uncheck()
        ok('revoking clears immediately', not ledger.locator('table').count() and
           not ledger.locator('[data-ledger-book]').count())
        consent.evaluate('(c)=>{c.click();c.click();}')
        page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')
        ok('withdrawal wins the pending request', not consent.is_checked() and not ledger.locator('table').count())
        consent.check()
        ledger.locator('table').wait_for()
        fd.locator('[name=currency-source]').fill('test')
        ok('a change invalidates the breakdown', not ledger.count() and not fd.locator('[data-annual-results]').count())
        d = synthetic()
        d['tables']['FRM'][0]['Name'] += ' converted'
        import_annual(page, d, purchase_unit='kg/tonne')
        ledger.locator('summary').click()
        consent.check()
        ledger.locator('[data-ledger-status]').filter(has_text='换算' if lang == 'zh' else 'units differ').wait_for()
        ok('unconfirmed basis blocks only the detail', not ledger.locator('table').count() and
           fd.locator('[data-annual-metric]').count() == 11)
        ok('local only', not external and not errors)
        context.close()
