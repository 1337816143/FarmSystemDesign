"""Local browser smoke and offline test. Uses only fabricated project fixtures."""
import argparse
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def verify_annual_herd(browser, base, check):
    script = ('import {syntheticAnnualHerd} from "./tests/fixtures/farmdesign-herd-synthetic.mjs";'
              'console.log(JSON.stringify(syntheticAnnualHerd()));')
    case = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    target = base.rstrip('/') + '/'
    for width, lang, offline in ((1400, 'en', False), (390, 'both', False), (390, 'zh', True)):
        context = browser.new_context(viewport={'width': width, 'height': 950}, accept_downloads=True)
        context.add_init_script('localStorage.setItem("farmsystem-language-v1",'+json.dumps(lang)+');')
        page = context.new_page()
        page.set_default_timeout(15000)
        origin = urlsplit(base).netloc
        errors, external = [], []
        def inspect(request):
            parts=urlsplit(request.url)
            if parts.scheme in ('http', 'https') and (parts.netloc != origin or '/api/' in parts.path or request.method != 'GET'):
                external.append(request.url)
        context.on('request', inspect)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(target + '?fd=browser#farmdesign', wait_until='domcontentloaded')
        fd = page.locator('[data-browser-design]')
        fd.wait_for()
        def ok(msg, cond):
            check(f'{width}px {lang} {"offline" if offline else "online"}: {msg}', cond)
        def tab():
            fd.locator('[data-fd-tab="annual"]').click()
        if offline:
            page.wait_for_function('navigator.serviceWorker.controller!==null')
            ok('both new modules precached', page.evaluate("""async()=>
              Boolean(await caches.match('./src/farmdesign/annual-herd-contract.js'))&&
              Boolean(await caches.match('./src/farmdesign/annual-herd-panel.js'))"""))
            context.set_offline(True)
            page.reload(wait_until='domcontentloaded')
            fd.wait_for()
        tab()
        ok('public author case cannot use 4.21.7.0 annual route',
           fd.locator('[data-annual-ineligible="document-version-mode"]').is_visible())
        d = case['data']
        source = {'name': 'fabricated-herd.json', 'mimeType': 'application/json',
                  'buffer': json.dumps(d, ensure_ascii=False).encode()}
        fd.locator('#fd-import').set_input_files(source)
        fd.locator('#fd-case option[value=""]:checked').filter(has_text=d['tables']['FRM'][0]['Name']).wait_for(state='attached')
        tab()
        form = fd.locator('[data-herd-annual-form]')
        button = form.locator('[data-herd-annual-run]')
        field = lambda key: form.locator('[name="'+key+'"]')
        ok('declared units and coverage not assumed', button.is_disabled())
        field('herd-coverage').check()
        field('herd-units').check()
        ok('null household casual hours need separate declaration', button.is_disabled())
        field('herd-blank-casual').check()
        button.click()
        result = fd.locator('[data-herd-annual-results]')
        result.wait_for()
        ok('18 measures, two replacement cohorts adjusted, original stored counts unchanged',
           result.locator('[data-herd-annual-metric]').count() == 18 and
           len(result.locator('[data-herd-annual-cohorts] li').filter(has_text='→ 7').all()) == 2 and
           '20 → 7' in result.locator('[data-herd-annual-cohorts]').inner_text())
        with page.expect_download() as dl:
            fd.locator('[data-fd-action="herd-annual-export"]').click()
        report = json.loads(Path(dl.value.path()).read_text())
        metrics = {m['key']:m['value'] for m in report['result']['metrics']}
        ok('hand values and signed over-hiring preserved in export',
           all(abs(metrics[k]-v)<1e-12 for k,v in case['expect'].items()) and
           'signed-accounting-residual' in report['result']['warnings'])
        ok('unmodified input table never exported; no native or optimizer claim',
           'document' not in report and 'tables' not in report and
           report['searchEligible'] is False and report['result']['nativeParity'] is False)
        ok('annual accounting remains a distinct panel',
           fd.locator('[data-annual-run]').is_disabled() and not fd.locator('[data-annual-results]').count())
        ok('responsive rows fit and apply language mode',
           page.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and
           ('年度畜群与用工' in fd.inner_text() if lang!='en' else 'Annual herds and labour' in fd.inner_text()))
        field('herd-units').uncheck()
        ok('changing any approval invalidates visible report', not result.count() and button.is_disabled())
        field('herd-units').check()
        button.click()
        result.wait_for()
        fd.locator('#fd-case').select_option('80')
        tab()
        ok('switching to a bundled case removes previous results and export',
           not result.count() and not fd.locator('[data-fd-action="herd-annual-export"]').count())
        ok('no browser errors, network writes or third-party calls', not errors and not external)
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4173')
    args = parser.parse_args()
    checks = []
    def verify(name, result):
        assert result, name
        checks.append(name)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        verify_annual_herd(browser, args.url, verify)
        version = browser.version
        browser.close()
    print(json.dumps({'browser': version, 'count': len(checks), 'checks': checks}, indent=2))
