"""Verify project routing and lifecycle through the public workbench controls."""
import json
from pathlib import Path

def verify_workbench_shell(browser, url, out, check):
    ctx = browser.new_context(accept_downloads=True, viewport={'width': 1440, 'height': 960}, service_workers='block')
    ctx.route('**/tile.openstreetmap.org/**', lambda route: route.abort())
    page = ctx.new_page()
    # Hold the primary app's case request beyond the standalone route's first render.
    page.add_init_script('''(() => {
      const fetch0 = window.fetch.bind(window);
      const hold = new Promise(resolve => {window.allowCaseFetch = resolve;});
      window.caseStarts = 0;
      window.fetch = (...args) => {
        if(!String(args[0]).endsWith('/data/public/climate.json')) return fetch0(...args);
        window.caseStarts++;
        return hold.then(() => fetch0(...args));
      };
    })()''')
    try:
        page.goto(url.rstrip('/') + '/#farmsteps', wait_until='domcontentloaded')
        page.wait_for_selector('#farmsteps-root [data-fs-tab="json"]')
        check('direct FarmSTEPS entry skips the case data bootstrap', page.evaluate('caseStarts')==0)
        page.locator('nav [data-nav="planner"]').click()
        page.wait_for_function('caseStarts===1')
        check('case planning cannot run against transient fallback climate', page.locator('main [role="status"]').is_visible() and page.locator('[data-action="run"]').count()==0)
        page.locator('nav [data-nav="farmsteps"]').click()
        page.evaluate("() => {window.firstFarmStepsRoot = document.querySelector('#farmsteps-root'); allowCaseFetch();}")
        page.wait_for_load_state('networkidle')
        check('late case bootstrap does not remount an independent FarmSTEPS route', page.evaluate("firstFarmStepsRoot === document.querySelector('#farmsteps-root')"))
        page.locator('[data-fs-tab="json"]').click()
        project = json.loads(page.locator('[data-fs-json]').input_value())
        with page.expect_download() as capture:
            page.locator('.top-export').click()
        download = capture.value
        check('top-bar FarmSTEPS export matches the active project', download.suggested_filename == 'FarmSTEPS-project.json' and json.loads(Path(download.path()).read_text()) == project)
        page.locator('button[data-language="en"]').click()
        check('active export is localizable', page.locator('.top-export').get_attribute('aria-label')=='Export FarmSTEPS project')
        page.locator('nav [data-nav="overview"]').click()
        with page.expect_download() as capture:
            page.locator('.top-export').click()
        check('case workbench still exports its own schema', json.loads(Path(capture.value.path()).read_text())['application']=='FarmSystemDesign')
        page.locator('nav [data-nav="twin"]').click()
        page.wait_for_selector('[data-twin="export"]')
        with page.expect_download() as capture:
            page.locator('.top-export').click()
        check('village replay keeps a separate archive', 'twin' in capture.value.suggested_filename.lower() or 'village' in capture.value.suggested_filename.lower())
        page.locator('nav [data-nav="planner"]').click()
        page.locator('#scope').select_option('group')
        page.locator('[data-action="select-group"]').click()
        members=page.locator('#modal input[name="farms"]')
        members.first.uncheck()
        wanted=page.locator('#modal input[name="farms"]:checked').evaluate_all('rows=>rows.map(row=>row.value)')
        page.locator('#modal button[type="submit"]').click()
        page.reload(wait_until='networkidle')
        page.locator('[data-action="select-group"]').click()
        check('chosen case members persist after reload', page.locator('#modal input[name="farms"]:checked').evaluate_all('rows=>rows.map(row=>row.value)')==wanted)
        page.locator('#modal [data-action="close-modal"]').first.click()

        page.locator('nav [data-nav="data"]').click()
        with page.expect_download() as capture:
            page.locator('.top-export').click()
        before=json.loads(Path(capture.value.path()).read_text())
        candidate = before['dataset']
        original_version=candidate['version']
        candidate['version']='fixture-replacement'
        page.locator('#import-file').set_input_files({'name':'import-test.json','mimeType':'application/json','buffer':json.dumps(candidate).encode()})
        page.wait_for_selector('#modal[open]')
        page.evaluate("""() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if(key==='farmsystem-workspace-v2') throw new DOMException('test quota','QuotaExceededError');
            return set.call(this, key, value);
          };
        }""")
        page.locator('#modal button[type="submit"]').click()
        check('failed storage write keeps the import uncommitted', 'workspace was not changed' in page.locator('#form-error').inner_text())
        page.locator('#modal [data-action="close-modal"]').first.click()
        with page.expect_download() as capture:
            page.locator('.top-export').click()
        check('failed import does not alter the currently exported dataset', json.loads(Path(capture.value.path()).read_text())['dataset']['version']==original_version)
    finally:
        ctx.close()
