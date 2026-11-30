"""Real-browser contract for the independent FarmSTEPS workbench."""
import argparse
import hashlib
import json
import os
from pathlib import Path


def verify_farmsteps(browser, url, out, check):
    out = Path(out) / 'farmsteps'
    out.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
    context.route('**/tile.openstreetmap.org/**', lambda route: route.abort())
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    local_checks = []

    def verify(name, passed):
        assert passed, name
        local_checks.append(name)
        check('farmsteps: ' + name, passed)

    def tab(name):
        page.locator('[data-fs-tab="' + name + '"]').click()

    def action(name):
        page.locator('[data-fs-action="' + name + '"]').first.click()

    def export(name, filename):
        with page.expect_download() as event:
            action(name)
        event.value.save_as(str(out / filename))
        return json.loads((out / filename).read_text(encoding='utf-8'))

    def run():
        action('run')
        page.wait_for_selector('.fs-result-top', timeout=30000)

    page.goto(url.rstrip('/') + '/#farmsteps', wait_until='networkidle')
    page.wait_for_selector('[data-farmsteps]')
    verify('correct route and meaningful page', page.url.endswith('#farmsteps') and 'FarmSystem' in page.title() and page.locator('[data-farmsteps] h1').inner_text())
    nav = page.locator('nav button[data-nav]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.nav)')
    verify('FarmSTEPS immediately precedes FarmDESIGN', nav.index('farmsteps') + 1 == nav.index('farmdesign'))
    main_before = page.evaluate("localStorage.getItem('farmsystem-workspace-v2')")
    for lang in ['zh', 'en', 'both']:
        page.locator('button[data-language="' + lang + '"]').click()
        for name in ['overview', 'units', 'activities', 'constraints', 'results', 'expansion', 'source']:
            tab(name)
            text = page.locator('[data-farmsteps]').inner_text()
            if lang == 'en':
                verify(name + ' is fully English', not page.locator('[data-farmsteps]').evaluate("el=>/[\\u3400-\\u9fff]/.test(el.innerText)"))
            else:
                verify(name + ' follows ' + lang, page.locator('[data-farmsteps]').evaluate("el=>/[\\u3400-\\u9fff]/.test(el.innerText)"))
    tab('overview')
    action('mixed')
    run()
    result = export('export-run', 'mixed-run.json')
    verify('worker returns real feasible plans', result['feasible'] > 0 and len(result['frontier']) > 1 and result['complete'])
    verify('run freezes all five production units', len(result['input']['plots']) == 5 and len(result['frontier'][0]['result']['rows']) == 5)
    verify('full run has a reproducible input digest', result['inputDigest'] == hashlib.sha256(json.dumps(result['input'], ensure_ascii=False, separators=(',', ':')).encode()).hexdigest())
    verify('Gantt and monthly accounting are rendered', page.locator('.fs-time-row').count() == 5 and len(result['frontier'][0]['result']['monthly']) == 24)
    page.locator('[data-fs-select]').last.click()
    selected = export('export-plan', 'selected-plan.json')
    verify('selecting a different candidate changes the exported plan', selected['plan']['id'] == result['frontier'][-1]['id'])
    project = export('export-project', 'mixed-project.json')
    tab('constraints')
    page.locator('[data-fs-field="capacities.water.0"]').fill('0')
    page.locator('[data-fs-field="capacities.water.0"]').dispatch_event('change')
    run()
    impossible = export('export-run', 'zero-water-run.json')
    verify('fixed livestock and ponds respect zero water capacity', impossible['feasible'] == 0 and 'month:water' in impossible['rejections'])
    bad = out / 'invalid.json'
    bad.write_text('{"schema":"invalid"}', encoding='utf-8')
    page.locator('[data-fs-file]').set_input_files(str(bad))
    page.wait_for_selector('[role="alert"]')
    retained = export('export-project', 'retained-project.json')
    verify('invalid import retains previous project', retained['capacities']['water'][0] == 0 and len(retained['plots']) == 5)
    page.locator('[data-fs-file]').set_input_files(str(out / 'mixed-project.json'))
    page.wait_for_function("JSON.parse(localStorage.getItem('farmsystem-farmsteps-workspace-v1')).capacities.water[0]===1600")
    tab('overview')
    page.locator('[data-fs-field="planning.candidateLimit"]').fill('1')
    page.locator('[data-fs-field="planning.candidateLimit"]').dispatch_event('change')
    run()
    capped = export('export-run', 'capped-run.json')
    verify('bounded search visibly reports truncation', capped['complete'] is False and ('截断' in page.locator('.fs-result-top').inner_text()))
    tab('units')
    page.locator('[data-fs-field="plots.2.quantity"]').fill('1.2')
    page.locator('[data-fs-field="plots.2.quantity"]').dispatch_event('change')
    verify('changing quantity invalidates previous results', page.locator('[data-fs-tab="results"]').count() == 1)
    tab('results')
    verify('stale results are not shown as current', page.locator('.fs-result-top').count() == 0)
    page.reload(wait_until='networkidle')
    tab('units')
    verify('input edits survive reload', page.locator('[data-fs-field="plots.2.quantity"]').input_value() == '1.2')
    verify('other workspaces stay unchanged', page.evaluate("localStorage.getItem('farmsystem-workspace-v2')") == main_before)
    page.locator('button[data-language="en"]').click()
    tab('overview')
    action('mixed')
    run()
    verify('Gantt rows and metric table do not overlap', page.locator('.fs-gantt').evaluate("el=>{const rows=[...el.querySelectorAll('.fs-time-row')].map(e=>e.getBoundingClientRect());return rows.every((r,i)=>r.height>=43&&(!i||r.top>=rows[i-1].bottom-1))&&el.getBoundingClientRect().bottom>=rows.at(-1).bottom}"))
    page.screenshot(path=str(out / 'desktop-en.png'), full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_timeout(350)
    for name in ['overview', 'units', 'activities', 'constraints', 'results', 'expansion', 'source', 'json']:
        tab(name)
        verify(name + ' has no mobile document overflow', page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    tab('results')
    page.screenshot(path=str(out / 'mobile-en.png'), full_page=True)
    page.locator('button[data-language="both"]').click()
    for name in ['overview', 'activities', 'results', 'expansion']:
        tab(name)
        verify(name + ' bilingual mobile fits', page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    tab('results')
    page.screenshot(path=str(out / 'mobile-both.png'), full_page=True)
    page.evaluate("navigator.serviceWorker.ready.then(()=>navigator.serviceWorker.controller?true:new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true})))")
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('[data-farmsteps]')
    run()
    offline = export('export-run', 'offline-run.json')
    verify('fresh offline reload still computes FarmSTEPS plans', offline['feasible'] > 0 and offline['engine'] == result['engine'])
    verify('no uncaught application errors', not errors)
    (out / 'browser-report.json').write_text(json.dumps({'checks': local_checks, 'passed': len(local_checks), 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
    context.close()
    return local_checks


if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4193')
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
        checks = verify_farmsteps(browser, args.url, args.out, lambda name, ok: None)
        browser.close()
        print(json.dumps({'passed': len(checks)}))
