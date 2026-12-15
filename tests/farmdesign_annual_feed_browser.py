"""Synthetic browser acceptance of the standalone feed intake and structure pilot."""
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect

def verify_annual_feed(browser, base, check):
    site = base.rstrip('/') + '/'
    origin = urlsplit(site).netloc
    root = Path(__file__).resolve().parents[1]
    demo = subprocess.check_output([
        'node', '--input-type=module', '-e',
        "import {feedDemo} from './farmdesign-feed/demo.mjs';console.log(JSON.stringify(feedDemo()));"
    ], cwd=root)
    context = browser.new_context(viewport={'width': 390, 'height': 840})
    page = context.new_page()
    problems = []
    page.on('pageerror', lambda error: problems.append(str(error)))
    passed = []
    def record(name, ok):
        check('FarmDESIGN annual feed: ' + name, ok)
        passed.append(name)
    try:
        page.goto(site + '?fd=browser#farmdesign', wait_until='domcontentloaded')
        link = page.locator('[data-fd-feed-pilot]')
        expect(link).to_be_visible(timeout=12000)
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        def watch(req):
            u = urlsplit(req.url)
            if u.scheme in ('http','https') and (u.netloc != origin or req.method != 'GET' or '/api/' in u.path):
                problems.append(req.method + ' ' + req.url)
        context.on('request', watch)
        link.click()
        page.wait_for_url('**/farmdesign-feed/index.html?lang=*')
        expect(page.locator('#fd-feed-file-heading')).to_be_visible()
        record('linked from the FarmDESIGN browser workbench', True)
        page.locator('[data-lang="both"]').click()
        page.locator('[data-feed-demo]').click()
        calc = page.locator('#fd-feed-calculate')
        expect(calc).to_be_disabled()
        for key in ['complete','units','periods']:
            page.locator('[name="' + key + '"]').check()
        expect(calc).to_be_disabled()
        page.locator('[name="no-product-2"]').check()
        expect(calc).to_be_enabled()
        record('confirmation required, including identified no-product crop', True)
        calc.click()
        expect(page.locator('#fd-feed-results')).to_be_focused()
        expect(page.locator('[data-feed-card]')).to_have_count(4)
        expect(page.locator('[data-feed-card="GrazingPeriod-EDM"] [data-feed-field="available"]')).to_have_text('255')
        expect(page.locator('[data-feed-card="GrazingPeriod-STR"] [data-feed-field="available"]')).to_have_text('-60')
        expect(page.locator('[data-feed-card="NonGrazingPeriod-EDM"] [data-feed-field="required"]')).to_have_text('1,060')
        expect(page.locator('[data-feed-bound]')).to_have_count(2)
        expect(page.locator('[data-feed-bound="TDN"]')).to_have_count(0)
        shown = page.locator('.feed-digest code').inner_text()
        record('synthetic values, supported bounds and audit digest', len(shown) == 64)
        record('bilingual mobile layout fits', page.evaluate('document.documentElement.scrollWidth===innerWidth'))
        page.locator('[data-lang="en"]').click()
        expect(page.locator('.feed-digest code')).to_have_text(shown)
        page.locator('[name="units"]').uncheck()
        expect(page.locator('[data-feed-results]')).to_have_count(0)
        expect(calc).to_be_disabled()
        record('language preserves result; changes invalidate it', True)
        # Upload-shaped local file selection sends no request. Old projects do
        # not inherit confirmations. Unknown off-farm hours must be withheld.
        altered = json.loads(demo)
        altered['tables']['ANM'][0]['OffFarmString'] = '1@' + '@'.join('0' for _ in range(23))
        page.locator('#fd-feed-import').set_input_files({
            'name': 'fabricated-off-farm.json', 'mimeType': 'application/json',
            'buffer': json.dumps(altered).encode()})
        expect(page.locator('.feed-status')).to_contain_text('fabricated-off-farm.json')
        expect(calc).to_be_disabled()
        for key in ['complete','units','periods','no-product-2']:
            page.locator('[name="' + key + '"]').check()
        calc.click()
        expect(page.locator('[data-feed-error]')).to_contain_text('all 24 entries')
        expect(page.locator('[data-feed-results]')).to_have_count(0)
        record('off-farm input is withheld, not silently set to zero', True)
        context.set_offline(True)
        page.goto(site + 'farmdesign-feed/index.html?lang=zh', wait_until='domcontentloaded')
        page.locator('[data-feed-demo]').click()
        for key in ['complete','units','periods','no-product-2']:
            page.locator('[name="' + key + '"]').check()
        calc.click()
        expect(page.locator('[data-feed-card="GrazingPeriod-EDM"] [data-feed-field="deviationPercent"]')).to_have_text('-36.25')
        record('cold local demo calculation works with the browser offline', True)
        record('no third-party request, upload, API call, or page error', not problems)
    finally:
        context.close()
    return passed
