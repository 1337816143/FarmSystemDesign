"""Synthetic end-to-end check; run on the standalone annual feed page."""
from playwright.sync_api import expect


def verify_crop_digestate(page, record):
    page.locator('[data-digestate-demo]').click()
    for name in ['complete','units','periods','no-product-2','site-annual','site-pools']:
        page.locator('[name="' + name + '"]').check()
    page.locator('#fd-site-calculate').click()
    for name in ['dm-units','dm-composition','dm-soil','dm-digest','dm-to-1','dm-blank-1']:
        page.locator('[name="' + name + '"]').check()
    page.locator('#fd-dm-area').fill('2.25')
    page.locator('#fd-dm-calculate').click()
    for name in ['storage-coverage','storage-rates']:
        page.locator('[name="' + name + '"]').check()
    expect(page.locator('#fd-digestate-confirm')).to_have_count(0)
    page.locator('#fd-storage-calculate').click()
    go = page.locator('#fd-digestate-calculate')
    expect(go).to_be_disabled()
    products = page.locator('[name=digestate-products]')
    products.check()
    expect(go).to_be_disabled()
    page.locator('[name=digestate-soil]').check()
    expect(go).to_be_enabled()
    record('review crop products and return-to-soil separately', True)
    go.click()
    expect(page.locator('#fd-digestate-results')).to_be_focused()
    rows = {'storedPools':['287.68','264.6656','132.3328'],
            'digestate':['79.75','45','20.25'],
            'ownManure':['367.43','309.6656','138.4078'],
            'perHa':['163.302222','137.629156','61.514578']}
    for name, numbers in rows.items():
        expect(page.locator('[data-digestate-row="' + name + '"] td')).to_have_text(numbers)
    expect(page.locator('[data-digestate-field]')).to_contain_text('14.175')
    record('storage, separate crop loss, whole-farm and per-ha amounts', True)
    fingerprint = page.locator('[data-digestate-results] code').inner_text()
    record('new input fingerprint', len(fingerprint)==64 and fingerprint!=page.locator('[data-storage-results] code').inner_text())
    for lang in ['en','zh','both']:
        page.locator('[data-lang="' + lang + '"]').click()
        expect(page.locator('[data-digestate-results] code')).to_have_text(fingerprint)
        record('mass and carbon layout ' + lang, page.evaluate(
            "document.documentElement.scrollWidth<=innerWidth+1 && Array.from(document.querySelectorAll('#fd-digestate-section .feed-scroll')).every(e=>e.scrollWidth<=e.clientWidth+1)"))
    products.uncheck()
    expect(page.locator('[data-digestate-results]')).to_have_count(0)
    expect(page.locator('[data-storage-results]')).to_have_count(1)
    products.check()
    go.click()
    expect(page.locator('[data-digestate-results] code')).to_have_text(fingerprint)
    page.locator('[name=storage-field]').check()
    expect(page.locator('#fd-digestate-section')).to_have_count(0)
    page.locator('#fd-storage-calculate').click()
    expect(go).to_be_disabled()
    expect(products).not_to_be_checked()
    products.check()
    page.locator('[name=digestate-soil]').check()
    go.click()
    expect(page.locator('[data-digestate-row="ownManure"] td')).to_have_text(rows['ownManure'])
    record('ordinary manure field option changes fingerprint only, without double-debiting',
           page.locator('[data-digestate-results] code').inner_text()!=fingerprint)
    page.locator('#fd-dm-area').fill('2.4')
    expect(page.locator('#fd-digestate-section')).to_have_count(0)
    record('upstream area and storage changes remove downstream results', True)
