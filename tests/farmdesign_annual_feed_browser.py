"""Synthetic browser acceptance of the standalone feed intake and structure pilot."""
import csv
import json
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect
from farmdesign_crop_digestate_browser import verify_crop_digestate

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
        calc_energy = page.locator('#fd-feed-energy-calculate')
        expect(page.locator('[data-feed-energy-mode]')).to_contain_text('GJ/year')
        expect(calc_energy).to_be_disabled()
        page.locator('[name="energy-units"]').check()
        expect(calc_energy).to_be_disabled()
        page.locator('[name="energy-blank-PRD-1"]').check()
        expect(calc_energy).to_be_enabled()
        calc_energy.click()
        expect(page.locator('#fd-feed-energy-results')).to_be_focused()
        expect(page.locator('[data-feed-energy-card]')).to_have_count(4)
        expect(page.locator('[data-feed-energy-card="GrazingPeriod-TDN"] [data-feed-energy-field="available"]')).to_have_text('4.02')
        expect(page.locator('[data-feed-energy-card="GrazingPeriod-CP"] [data-feed-energy-field="available"]')).to_have_text('31.62')
        expect(page.locator('[data-feed-energy-bound]')).to_have_count(1)
        expect(page.locator('[data-feed-energy-bound="TDN"]')).to_contain_text('Outside stated bounds')
        expect(page.locator('.feed-digest code')).to_have_text(shown)
        energy_digest = page.locator('.feed-energy-digest code').inner_text()
        record('energy units and row-specific confirmation, exact separate result, scoped source bound', len(energy_digest) == 64 and energy_digest != shown)
        calc_self = page.locator('#fd-self-calculate')
        expect(calc_self).to_be_disabled()
        page.locator('[name="self-uses"]').check()
        calc_self.click()
        expect(page.locator('#fd-self-results')).to_be_focused()
        expect(page.locator('[data-self-card]')).to_have_count(4)
        expect(page.locator('[data-self-percent="Total-EDM"]')).to_have_text('100%')
        expect(page.locator('[data-self-percent="Total-STR"]')).to_have_text('—')
        expect(page.locator('[data-self-balance]')).to_have_count(12)
        expect(page.locator('[data-self-card="TDN"]')).to_contain_text('GJ/year')
        expect(page.locator('[data-self-card="CP"]')).to_contain_text('kg CP/year')
        with page.expect_download() as signed_download:
            page.locator('[data-self-export]').click()
        with signed_download.value.path().open(encoding='utf-8-sig', newline='') as stream:
            signed_rows = list(csv.reader(stream))[1:]
        assert len(signed_rows) == 12 and any(r[6] == '' and 'Signed or cancelled' in r[7] for r in signed_rows)
        self_digest = page.locator('.feed-self-digest code').inner_text()
        record('self-supply needs a separate declaration and withholds signed structure shares',
               len(self_digest) == 64 and self_digest not in [shown, energy_digest])
        page.locator('[name="self-uses"]').uncheck()
        expect(page.locator('[data-self-results]')).to_have_count(0)
        expect(page.locator('[data-self-export]')).to_have_count(0)
        expect(page.locator('.feed-energy-digest code')).to_have_text(energy_digest)
        page.locator('[name="self-uses"]').check()
        calc_self.click()
        expect(page.locator('.feed-self-digest code')).to_have_text(self_digest)
        page.locator('[name="energy-units"]').uncheck()
        expect(page.locator('[data-feed-energy-results]')).to_have_count(0)
        expect(page.locator('[data-self-results]')).to_have_count(0)
        expect(page.locator('[name="self-uses"]')).to_have_count(0)
        expect(page.locator('[data-feed-results]')).to_have_count(1)
        expect(calc_energy).to_be_disabled()
        page.locator('[name="energy-units"]').check()
        calc_energy.click()
        expect(page.locator('.feed-energy-digest code')).to_have_text(energy_digest)
        record('energy-only declaration edit does not clear base results', True)
        record('bilingual mobile layout fits', page.evaluate('document.documentElement.scrollWidth===innerWidth'))
        page.locator('[data-lang="en"]').click()
        expect(page.locator('.feed-digest code')).to_have_text(shown)
        expect(page.locator('.feed-energy-digest code')).to_have_text(energy_digest)
        page.locator('[name="units"]').uncheck()
        expect(page.locator('[data-feed-results]')).to_have_count(0)
        expect(page.locator('[data-feed-energy-results]')).to_have_count(0)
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
        page.locator('[name="energy-units"]').check()
        page.locator('[name="energy-blank-PRD-1"]').check()
        calc_energy.click()
        expect(page.locator('[data-feed-energy-card="GrazingPeriod-TDN"] [data-feed-energy-field="available"]')).to_have_text('4.02')
        record('optional energy runs offline with the service-worker shell', True)
        page.locator('[data-self-demo]').click()
        expect(page.locator('[data-self-results]')).to_have_count(0)
        def run_self():
            for key in ['complete','units','periods','no-product-2','energy-units','energy-blank-PRD-1']:
                page.locator('[name="' + key + '"]').check()
            calc_energy.click()
            expect(calc_self).to_be_disabled()
            page.locator('[name="self-uses"]').check()
            calc_self.click()
        run_self()
        expect(page.locator('[data-self-percent="GrazingPeriod-EDM"]')).to_have_text('53.85%')
        expect(page.locator('[data-self-percent="NonGrazingPeriod-EDM"]')).to_have_text('22.22%')
        expect(page.locator('[data-self-percent="Total-EDM"]')).to_have_text('40.91%')
        expect(page.locator('[data-self-percent="Total-TDN"]')).to_have_text('42.53%')
        expect(page.locator('[data-self-percent="Total-CP"]')).to_have_text('35.65%')
        expect(page.locator('[data-self-percent="Total-STR"]')).to_have_text('33.33%')
        expect(page.locator('[data-self-export]')).to_have_text('下载自给率 CSV')
        page.locator('[data-lang="both"]').click()
        export = page.locator('[data-self-export]')
        expect(export).to_have_text('下载自给率 CSV / Download self-supply CSV')
        with page.expect_download() as offline_download:
            export.click()
        assert offline_download.value.suggested_filename == 'farmdesign-feed-self-supply.csv'
        with offline_download.value.path().open(encoding='utf-8-sig', newline='') as stream:
            exported = list(csv.reader(stream))
        assert len(exported) == 13 and all(len(row) == 8 for row in exported)
        assert exported[1][:6] == ['全年 / Year', 'EDM', '采食量指标 / Intake', 'kg EDM/year', '180', '440']
        assert abs(float(exported[1][6]) - 100*180/440) < 1e-12
        assert exported[1][7] == '已计算 / Calculated' and not page.evaluate('navigator.onLine')
        record('offline bilingual CSV matches reported annual value and scoped fields', True)
        mixed_digest = page.locator('.feed-self-digest code').inner_text()
        record('mixed-source annual share is based on annual amounts, offline', mixed_digest != self_digest)
        page.locator('[data-lang="both"]').click()
        expect(page.locator('.feed-self-digest code')).to_have_text(mixed_digest)
        for summary in page.locator('[data-self-results] summary').all():
            summary.click()
        expect(page.locator('[data-self-product="PRD-1"]')).to_contain_text('50%')
        expect(page.locator('[data-self-product="PRD-2"]')).to_contain_text('0%')
        expect(page.locator('[data-self-product="APR-1"]')).to_contain_text('kg fresh/year')
        expect(page.locator('[data-self-balance="Total-EDM"]')).to_contain_text('180')
        expect(page.locator('[data-self-balance="Total-EDM"]')).to_contain_text('440')
        record('bilingual self-supply details fit mobile width',
               page.evaluate('document.documentElement.scrollWidth===innerWidth'))
        replacement=json.loads(subprocess.check_output([
            'node','--input-type=module','-e',
            "import {mixedFeedDemo} from './farmdesign-feed/demo.mjs'; console.log(JSON.stringify(mixedFeedDemo()))"
        ],cwd=Path(__file__).resolve().parents[1]))
        replacement['tables']['PRD'][0]['ToFireWood']=2
        page.evaluate("""()=>{
          const read=File.prototype.text;
          File.prototype.text=function(){
            if(this.name!=='same-case-held.json')return read.call(this);
            window.__sameCaseReading=true;
            return new Promise((resolve,reject)=>{window.__allowSameCase=()=>read.call(this).then(resolve,reject);});
          };
          window.__clearSameCase=()=>{File.prototype.text=read;delete window.__sameCaseReading;delete window.__allowSameCase;delete window.__clearSameCase;};
        }""")
        try:
            page.locator('#fd-feed-import').set_input_files({
                'name':'same-case-held.json','mimeType':'application/json','buffer':json.dumps(replacement).encode()})
            page.wait_for_function('window.__sameCaseReading===true')
            expect(page.locator('[data-self-results],[data-self-export]')).to_have_count(0)
            page.evaluate('window.__allowSameCase()')
            expect(page.locator('.feed-status')).to_contain_text('same-case-held.json')
            expect(page.locator('[data-self-results],[data-self-export]')).to_have_count(0)
            expect(page.locator('#fd-feed-calculate')).to_be_disabled()
            record('same-case replacement immediately retires old CSV and waits for fresh confirmations',True)
        finally:
            page.evaluate('window.__clearSameCase()')
        page.locator('[data-lang="en"]').click()
        invalid = json.loads(demo)
        invalid['tables']['PRD'][0]['ToFireWood'] = 2
        page.locator('#fd-feed-import').set_input_files({
            'name': 'fabricated-no-witness.json', 'mimeType': 'application/json',
            'buffer': json.dumps(invalid).encode()})
        run_self()
        expect(page.locator('[data-self-error]')).to_contain_text('firewood')
        expect(page.locator('[data-self-results]')).to_have_count(0)
        expect(page.locator('[data-feed-energy-results]')).to_have_count(1)
        record('unverified fuel allocation withholds self-supply only', True)
        page.locator('[data-site-demo]').click()
        for key in ['complete','units','periods','no-product-2']:
            page.locator('[name="' + key + '"]').check()
        site_calc = page.locator('#fd-site-calculate')
        expect(site_calc).to_be_disabled()
        page.locator('[name="site-annual"]').check()
        expect(site_calc).to_be_disabled()
        page.locator('[data-site-input] summary').click()
        expect(page.locator('[data-site-input]')).to_contain_text('6570|1460|730|0')
        page.locator('[name="site-pools"]').check()
        expect(site_calc).to_be_enabled()
        site_calc.click()
        expect(page.locator('#fd-site-results')).to_be_focused()
        expect(page.locator('[data-site-share]')).to_have_text(['33.33%', '4.17%', '62.5%'])
        expect(page.locator('[data-site-pool]')).to_have_count(4)
        expect(page.locator('[data-site-pool="1"]')).to_contain_text('37.5%')
        expect(page.locator('[data-site-pool="4"]')).to_contain_text('25%')
        record('offline herd-hour and manure shares are independent of energy and self-supply results', True)
        original_digest = page.locator('[data-site-results] code').inner_text()
        page.locator('[data-lang="both"]').click()
        page.locator('[data-site-results] summary').click()
        expect(page.locator('[data-site-results] code')).to_have_text(original_digest)
        expect(page.locator('[data-site-weight]')).to_have_text('70,080')
        expect(page.locator('[data-site-share="Y"]')).to_have_text('4.17%')
        record('location panel preserves bilingual shares, annual weight and digest on mobile',
               len(original_digest) == 64 and page.evaluate('document.documentElement.scrollWidth===innerWidth')
               and page.evaluate("Array.from(document.querySelectorAll('[data-site-results] .feed-scroll')).every(e=>e.scrollWidth<=e.clientWidth+1)"))
        page.locator('[name="site-pools"]').uncheck()
        expect(site_calc).to_be_disabled()
        expect(page.locator('[data-site-results]')).to_have_count(0)
        page.locator('[name="site-pools"]').check()
        site_calc.click()
        expect(page.locator('[data-site-results]')).to_have_count(1)
        page.locator('[name="units"]').uncheck()
        expect(page.locator('[data-site-results]')).to_have_count(0)
        expect(page.locator('#fd-site-confirm')).to_have_count(0)
        record('withdrawn site or upstream confirmation clears location results', True)
        invalid = json.loads(demo)
        invalid['tables']['MAN'] = [dict(ManID=1, FrmID=invalid['farmId'], Name='Synthetic',
            ProducedAtSite='S', ProportionAtSite=1, FractionToSoil=0.75, FractionToFirewood=0,
            FractionToBiogas=0.25, FullSelfSupply=False)]
        page.locator('#fd-feed-import').set_input_files({
            'name': 'fabricated-location.json', 'mimeType': 'application/json',
            'buffer': json.dumps(invalid).encode()})
        for key in ['complete','units','periods','no-product-2','site-annual','site-pools']:
            page.locator('[name="' + key + '"]').check()
        calc.click()
        expect(page.locator('[data-feed-results]')).to_have_count(1)
        site_calc.click()
        expect(page.locator('[data-site-error]')).to_contain_text('all-to-soil')
        expect(page.locator('[data-site-results]')).to_have_count(0)
        expect(page.locator('[data-feed-results]')).to_have_count(1)
        record('non-soil manure route withholds location shares only', True)
        page.locator('[data-dm-demo]').click()
        for key in ['complete','units','periods','no-product-2','site-annual','site-pools']:
            page.locator('[name="' + key + '"]').check()
        expect(page.locator('#fd-dm-confirm')).to_have_count(0)
        site_calc.click()
        dm_calc = page.locator('#fd-dm-calculate')
        expect(dm_calc).to_be_disabled()
        for key in ['dm-units','dm-composition','dm-soil','dm-digest','dm-to-1']:
            page.locator('[name="' + key + '"]').check()
        area = page.locator('#fd-dm-area')
        area.fill('2.25')
        expect(dm_calc).to_be_disabled()
        page.locator('[name="dm-blank-1"]').check()
        expect(dm_calc).to_be_enabled()
        dm_calc.click()
        expect(page.locator('#fd-dm-results')).to_be_focused()
        expect(page.locator('[data-dm-row="farm"] td')).to_have_text(['64', '280', '344'])
        expect(page.locator('[data-dm-row="1"] td')).to_have_text(['25.6', '280', '305.6'])
        expect(page.locator('[data-dm-direct]')).to_have_text('200')
        expect(page.locator('[data-dm-loss]')).to_have_text('80')
        record('pre-treatment mass and bedding destination with automatic digestion review', True)
        digest = page.locator('[data-dm-results] code').inner_text()
        page.locator('[data-lang="both"]').click()
        expect(page.locator('[data-dm-results] code')).to_have_text(digest)
        record('bilingual pre-treatment results fit the offline phone screen', len(digest) == 64
               and page.evaluate("document.documentElement.scrollWidth===innerWidth && Array.from(document.querySelectorAll('[data-dm-results] .feed-scroll')).every(e=>e.scrollWidth<=e.clientWidth+1)"))
        # The source of the 305.6 kg input is recomputed first. No storage term
        # is included until the period and storage rates have been reviewed.
        stored = page.locator('#fd-storage-calculate')
        expect(stored).to_be_disabled()
        page.locator('[name="storage-coverage"]').check()
        expect(stored).to_be_disabled()
        page.locator('[name="storage-rates"]').check()
        stored.click()
        expect(page.locator('[data-storage-row="1"] td')).to_have_text(
            ['256.704', '236.16768', '118.08384', '22.49216', '—'])
        partial = page.locator('[data-storage-results] code').inner_text()
        record('manure storage: stored masses and storage loss without unreviewed field loss', True)
        page.locator('[name="storage-field"]').check()
        expect(page.locator('[data-storage-results]')).to_have_count(0)
        stored.click()
        expect(page.locator('#fd-storage-results')).to_be_focused()
        expect(page.locator('[data-storage-row="1"] td')).to_have_text(
            ['256.704', '236.16768', '118.08384', '22.49216', '59.04192'])
        full = page.locator('[data-storage-results] code').inner_text()
        record('manure storage: field loss uses corrected coefficient and a new input fingerprint',
               len(full) == 64 and full != partial and page.evaluate("document.documentElement.scrollWidth<=innerWidth+1 && Array.from(document.querySelectorAll('[data-storage-results] .feed-scroll')).every(e=>e.scrollWidth<=e.clientWidth+1)"))
        page.locator('[name="storage-coverage"]').uncheck()
        expect(page.locator('[data-storage-results]')).to_have_count(0)
        expect(page.locator('[data-dm-results]')).to_have_count(1)
        area.fill('2.4')
        expect(page.locator('#fd-storage-section')).to_have_count(0)
        expect(page.locator('[data-dm-results]')).to_have_count(0)
        dm_calc.click()
        expect(page.locator('[data-dm-error]')).to_contain_text('rotation ledger')
        expect(page.locator('[data-site-results]')).to_have_count(1)
        area.fill('2.25')
        dm_calc.click()
        expect(page.locator('[data-dm-results]')).to_have_count(1)
        page.locator('[name="dm-soil"]').uncheck()
        expect(dm_calc).to_be_disabled()
        expect(page.locator('[data-dm-results]')).to_have_count(0)
        page.locator('[name="site-pools"]').uncheck()
        expect(page.locator('#fd-dm-confirm')).to_have_count(0)
        record('wrong area withholds dry matter only; withdrawn location review removes the panel', True)
        verify_crop_digestate(page, record)
        record('no third-party request, upload, API call, or page error', not problems)
    finally:
        context.close()
    return passed
