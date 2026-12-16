"""Exercise the same real Leaflet controls on two maps, without requesting real location or tiles."""
import argparse
import base64
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser()
P.add_argument('--url',default='http://127.0.0.1:4173/')
args=P.parse_args()
tile=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=')

def open_page(page,url,part,root):
    page.goto(url+part,wait_until='domcontentloaded',timeout=30000)
    el=page.locator(root).first
    el.locator('.shared-map-tools').wait_for()
    if root=='#farm-map':
        page.wait_for_function("document.querySelectorAll('#farm-map .parcel').length===110")
    else:
        page.locator('#atlas-region:not([disabled])').wait_for()
    page.wait_for_load_state('networkidle',timeout=12000)
    el.evaluate("e=>e.scrollIntoView({block:'center'})")
    return el

def button(el,key):
    return el.locator(f'button[data-map="{key}"]')

def main():
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH") or None)
        c=b.new_context(viewport={'width':1280,'height':900},geolocation={'latitude':18.35,'longitude':109.16},
                        permissions=['geolocation'],accept_downloads=True,service_workers='block')
        online=[]
        def fake_tiles(route):
            if route.request.url.startswith(('https://public-imagery.example/','https://tiles.maps.eox.at/')):
                online.append(route.request.url)
                route.fulfill(status=200,body=tile,content_type='image/png')
            else: route.abort()
        c.route('https://**/*',fake_tiles)
        pg=c.new_page()
        errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        for part,root in [('#atlas','#hainan-atlas-map'),('#overview','#farm-map')]:
            el=open_page(pg,args.url,part,root)
            assert el.locator('.shared-map-tools button:visible').count()==12
            assert button(el,'osm').count()==1
            assert button(el,'wheel').get_attribute('aria-pressed')=='true'
            button(el,'wheel').click();assert button(el,'wheel').get_attribute('aria-pressed')=='false'
            button(el,'wheel').click()
            button(el,'locate').click()
            location=el.locator('[data-map-location-status]')
            location.locator('xpath=..').wait_for()
            pg.wait_for_function("e=>['located','confirm'].includes(e.dataset.state)",arg=location.element_handle())
            if location.get_attribute('data-state')=='confirm': button(el,'locate-confirm').click()
            pg.wait_for_function("e=>e.dataset.state==='located'",arg=location.element_handle())
            assert '已显示我的位置' in location.inner_text()
            bnd=el.bounding_box()
            points=[(bnd['width']*.39,bnd['height']*.38),(bnd['width']*.53,bnd['height']*.48),
                    (bnd['width']*.43,bnd['height']*.57)]
            button(el,'measure').click()
            for x,y in points[:2]:el.click(position={'x':x,'y':y})
            button(el,'finish').click()
            assert '全线' in el.locator('[data-map-status]').inner_text()
            button(el,'draw').click()
            for x,y in points:el.click(position={'x':x,'y':y})
            button(el,'finish').click()
            assert '绘区约' in el.locator('[data-map-status]').inner_text()
            button(el,'box').click()
            x,y=points[0];x1,y1=points[2]
            pg.mouse.move(bnd['x']+x,bnd['y']+y)
            pg.mouse.down();pg.mouse.move(bnd['x']+x1,bnd['y']+y1,steps=6);pg.mouse.up()
            pg.wait_for_function("document.querySelector('[data-map-status]').textContent.includes('所框范围')")
            with pg.expect_download() as e: button(el,'save').click()
            saved=json.loads(Path(e.value.path()).read_text())
            assert [f['properties']['kind'] for f in saved['features']]==['distance','map-drawing','selected-extent']
            assert list(saved['features'][0]['geometry']['coordinates'][0])!=list(saved['features'][0]['geometry']['coordinates'][1])
            button(el,'remove').click()
            button(el,'imagery').click()
            form=el.locator('.map-online-form')
            form.locator('[name=endpoint]').fill('https://public-imagery.example/test/{z}/{x}/{y}.png')
            form.locator('[name=attribution]').fill('Synthetic test source')
            before=len(online)
            button(el,'apply').click()
            assert el.locator('[data-map-location-status]').get_attribute('data-state')=='layer-locked'
            assert 'Synthetic test source' not in el.locator('.leaflet-control-attribution').inner_text()
            assert not any(url.startswith('https://public-imagery.example/') for url in online[before:])
            # Verify the same provider is usable only after returning to ordinary map bounds.
            button(el,'fit').click()
            assert el.locator('[data-map-location-status]').get_attribute('data-state')=='idle'
            assert el.locator('.map-my-location-marker').count()==0
            with pg.expect_response(lambda r:r.ok and r.url.startswith('https://public-imagery.example/'),timeout=15000):
                button(el,'apply').press('Enter')
            pg.wait_for_function("document.querySelector('.leaflet-control-attribution')?.textContent.includes('Synthetic test source')")
            assert any(url.startswith('https://public-imagery.example/') for url in online[before:])
            button(el,'imagery').click();button(el,'reset').click()
            assert 'Synthetic test source' not in el.locator('.leaflet-control-attribution').inner_text()
            button(el,'imagery').click()
            button(el,'global').click()
            pg.wait_for_function("document.querySelector('.leaflet-control-attribution')?.textContent.includes('EOxCloudless')")
            assert el.locator('.leaflet-control-attribution a[href*="license-non-commercial"]').count()==1
            button(el,'imagery').click();button(el,'reset').click()
            button(el,'fit').click()
        pg.goto(args.url+'#farmdesign')
        pg.locator('[data-fd-tab="sources"]').click()
        assert '4.21.5.0' in pg.locator('[data-model-provenance=farmdesign]').inner_text()
        pg.goto(args.url+'#farmsteps')
        pg.locator('[data-fs-tab="source"]').click()
        assert 'farmsteps-compatible-0.1.1' in pg.locator('[data-model-provenance=farmsteps]').inner_text()
        for width,mode in [(390,'zh'),(320,'both')]:
            mobile=b.new_context(viewport={'width':width,'height':844},is_mobile=True,has_touch=True)
            mobile.add_init_script("localStorage.setItem('farmsystem-language-v1', "+json.dumps(mode)+")")
            mobile.route('https://**/*', lambda route: route.abort())
            m=mobile.new_page()
            for part,root in [('#atlas','#hainan-atlas-map'),('#overview','#farm-map')]:
                el=open_page(m,args.url,part,root)
                button(el,'measure').tap()
                assert button(el,'measure').get_attribute('aria-pressed')=='true', (width,mode,part,el.locator('[data-map-status]').inner_text())
                button(el,'imagery').tap()
                tray=el.locator('.map-tool-tray')
                assert tray.evaluate("e=>e.getBoundingClientRect().top>=e.closest('.leaflet-container').getBoundingClientRect().top")
                assert button(el,'global').bounding_box()['y']>=tray.bounding_box()['y']-1
                el.locator('.map-online-form [name=kind]').select_option('wms')
                button(el,'reset').scroll_into_view_if_needed()
                assert button(el,'reset').evaluate("e=>e.getBoundingClientRect().bottom<=e.closest('.map-tool-tray').getBoundingClientRect().bottom+1")
                button(el,'close').tap()
                assert m.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            mobile.close()
        assert not errors,errors
        c.close();b.close()
    print('PASS maps: shared controls, geolocation, area, distance, box export, optional online tiles, mobile and model records')

if __name__=='__main__': main()
