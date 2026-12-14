"""The new workspace remains navigable without the old layout."""
from pathlib import Path

def verify_editorial_ui(browser, url, out, check):
    ctx=browser.new_context(viewport={'width':1440,'height':900}, service_workers='block')
    ctx.route('**/tile.openstreetmap.org/**',lambda route:route.abort())
    page=ctx.new_page()
    try:
        page.goto(url.rstrip('/')+'/#atlas',wait_until='domcontentloaded')
        live_map=page.locator('#hainan-atlas-map')
        live_map.wait_for()
        check('editorial homepage replaces the legacy sidebar and shows the map',page.locator('.sidebar').count()==0 and page.locator('.fdx-hero h1').is_visible())
        check('atlas puts the map ahead of the layer list in reading order',live_map.evaluate("""m=>!!(m.compareDocumentPosition(document.querySelector('.fdx-layer-library'))&Node.DOCUMENT_POSITION_FOLLOWING)"""))
        page.evaluate("window.heldAtlas = document.querySelector('#hainan-atlas-map')")
        trigger=page.locator('[data-action="menu"]')
        trigger.click()
        directory=page.locator('#fdx-directory')
        check('directory becomes visible and exposes all fourteen workspaces',directory.is_visible() and page.locator('.fdx-nav button[data-nav]').count()==14 and trigger.get_attribute('aria-expanded')=='true')
        trigger.press('Escape')
        check('Escape closes the directory and returns focus without replacing the map',not directory.is_visible() and trigger.evaluate('b=>b===document.activeElement') and live_map.evaluate('m=>m===window.heldAtlas'))
        page.screenshot(path=str(Path(out)/'editorial-atlas-desktop.png'))
        page.locator('.fdx-hero [data-nav="planner"]').click()
        page.locator('.fdx-scenario-controls').wait_for()
        check('main homepage action leads to the real planner and places controls before results',page.url.endswith('#planner') and page.locator('.fdx-planner-results').count()==1)
        page.locator('[data-action="menu"]').click()
        page.locator('.fdx-nav [data-nav="farmsteps"]').click()
        check('selecting a specific module closes the directory',page.url.endswith('#farmsteps') and not directory.is_visible())
        page.set_viewport_size({'width':390,'height':844})
        page.locator('.fdx-brand').click()
        live_map.wait_for()
        check('mobile atlas shows the map on the first screen, with no page overflow',live_map.evaluate('e=>e.getBoundingClientRect().top<innerHeight') and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
        page.screenshot(path=str(Path(out)/'editorial-atlas-mobile.png'))
        trigger.click()
        check('mobile catalog has visible workspaces without horizontal scrolling',page.locator('.fdx-nav [data-nav="farmdesign"]').is_visible() and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
    finally:
        ctx.close()


def verify_offline_b_navigation(browser, url, check):
    ctx=browser.new_context()
    ctx.route('**/tile.openstreetmap.org/**',lambda route:route.abort())
    try:
        page=ctx.new_page()
        page.goto(url.rstrip('/')+'/#atlas',wait_until='domcontentloaded')
        page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=60000)
        ctx.set_offline(True)
        page.goto(url.rstrip('/')+'/route-b/index.html?lang=en',wait_until='domcontentloaded')
        page.locator('#results').wait_for(state='attached')
        check('basic offline shell opens the B workspace with its language query', page.locator('#lab').is_visible() and page.locator('link[href$="/route-b-lab.css"]').count()==1)
    finally:
        ctx.close()
