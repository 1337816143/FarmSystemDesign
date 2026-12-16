"""Exact Pages-prefix language and numeric layout checks. Public/fabricated inputs only."""
import argparse
import json
import os
import subprocess
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs,urlsplit

from playwright.sync_api import expect,sync_playwright
from farmdesign_annual_household_food_browser import PagesHandler

ROOT=Path(__file__).resolve().parents[1]
PREFIX='/FarmSystemDesign/'
VALUES=['1.165','52,582,855.99','5,377.18','76.41691']
FIXTURE_NAME='试验原名 Farm α'
PAYLOAD=('import {householdFoodExample} from "./src/farmdesign/annual-household-food-demo.js";'
         'const d=householdFoodExample(); d.tables.FRM[0].Name='+json.dumps(FIXTURE_NAME)+';'
         'console.log(JSON.stringify(d));')

def prepare_full_offline(page,base):
    """Use the visible download control; cache APIs below only read its evidence."""
    response=page.request.get(base+'offline-manifest.json')
    assert response.ok,response.status
    manifest=response.json()
    paths=[
        'data/hainan/regional/coverage/coverage-register.json',
        'data/hainan/regional/environment/environment-manifest.json',
        'data/hainan/regional/aoi-inventory.json'
    ]
    selected=[e for e in manifest['entries'] if e['path'] in paths]
    assert len(selected)==3 and len(manifest['entries'])==manifest['totalFiles']>=3
    page.goto(base+'offline.html',wait_until='domcontentloaded')
    start=page.locator('#start')
    expect(start).to_be_enabled(timeout=65000)
    assert page.locator('#status.complete').count()==0,'new context unexpectedly has an active full bundle'
    start.click()
    page.wait_for_function("""() => {
      const id=k=>document.getElementById(k);
      return id('status').classList.contains('complete') ||
             (!id('start').disabled && id('errors').textContent.trim()) ||
             id('capacity').textContent.trim();
    }""", timeout=210000)
    expect(page.locator('#status.complete')).to_be_visible()
    assert not page.locator('#errors').inner_text().strip()
    proof=page.evaluate("""async ({expected,version,selected}) => {
      const scope=new URL('./',location.href),key=encodeURIComponent(scope.pathname);
      const meta=await caches.open('farmsystem-full-meta-v1-'+key);
      const receipt=await meta.match(new URL('offline-active-v'+encodeURIComponent(version)+'.json',scope));
      const marker=receipt?await receipt.json():null;
      if(!marker||marker.id!==expected)return null;
      const bundle=await caches.open('farmsystem-full-v1-'+key+'-'+expected);
      const files=(await bundle.keys()).length;
      const selectedVerified=await Promise.all(selected.map(async row=>{
          const r=await bundle.match(new URL(row.path,scope));if(!r?.ok)return false;
          const b=await r.arrayBuffer();
          const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
          return b.byteLength===row.bytes && sha===row.sha256;
      }));
      return {marker,files,selectedVerified,downloaded:document.getElementById('progress').value};
    }""",{'expected':manifest['id'],'version':manifest['version'],'selected':selected})
    return (bool(proof) and proof['marker']['version']==manifest['version'] and
            proof['marker']['totalFiles']==manifest['totalFiles'] and
            proof['files']==manifest['totalFiles']+1 and
            proof['downloaded']==proof['marker']['totalBytes']==manifest['totalBytes'] and
            proof['selectedVerified']==[True,True,True])

def verify(browser,base,check,screenshots=None):
    assert urlsplit(base).path==PREFIX
    fixture=subprocess.check_output(['node','--input-type=module','-e',PAYLOAD],cwd=ROOT)
    for width,lang,offline in [(1280,'en',False),(390,'both',True),(360,'zh',True)]:
        context=browser.new_context(viewport={'width':width,'height':900})
        errors,writes=[],[]
        host=urlsplit(base).netloc
        def guard(route):
            req=route.request
            if req.method!='GET':
                writes.append(req.method)
                return route.abort()
            if urlsplit(req.url).netloc!=host:
                return route.abort()
            return route.continue_()
        context.route('**/*',guard)
        def page_new():
            p=context.new_page()
            p.set_default_timeout(20000)
            p.on('pageerror',lambda error:errors.append(str(error)))
            return p
        def ok(label,result):
            check(f'{width}px {lang} {"offline" if offline else "online"}: {label}',result)
        def tab_mode(mode):
            page.locator(f'button[data-language="{mode}"]:visible').first.click()
            expect(page.locator('body')).to_have_attribute('data-language',mode)
        start=base+f'?fd=browser&lang={lang}#farmdesign'
        try:
            page=page_new()
            page.goto(start,wait_until='domcontentloaded')
            fd=page.locator('[data-browser-design]')
            expect(fd).to_be_visible()
            if offline:
                page.wait_for_function('navigator.serviceWorker.controller!==null',timeout=65000)
                ok('every changed screen plus shared locale loaded in project offline cache',page.evaluate("""async()=> {
                  const paths=['./farmdesign.css','./src/display-language.js','./src/i18n.js','./src/hainan-atlas.js',
                    './src/coverage-panel.js','./src/farmdesign/browser-workbench.js','./src/farmdesign/browser-panels.js',
                    './farmdesign-feed/index.html','./farmdesign-feed/pilot.js',
                    './farmdesign-nutrients/index.html','./farmdesign-nutrients/preview.js'];
                  return (await Promise.all(paths.map(p=>caches.match(p)))).every(r=>r?.ok);
                }"""))
                ok('complete offline download control verified all files, active marker and 3 map-data hashes',
                   prepare_full_offline(page,base))
                page.close()
                context.set_offline(True)
                page=page_new()
                response=page.goto(start,wait_until='domcontentloaded')
                fd=page.locator('[data-browser-design]')
                expect(fd).to_be_visible()
                page.wait_for_function('!navigator.onLine && !!navigator.serviceWorker.controller')
                ok('clean offline page response came from its exact Pages service worker',
                    response is not None and response.from_service_worker and
                    page.evaluate('[location.pathname,navigator.onLine,navigator.serviceWorker.controller.scriptURL]')==
                    [PREFIX,False,base+'sw.js'])
            expect(page.locator('body')).to_have_attribute('data-language',lang)
            rows=fd.locator('.bd-metrics>div')
            expect(rows).to_have_count(4)
            def card_numbers():
                return rows.locator('strong').all_text_contents()
            ok('numeric values are the four known public-case values',card_numbers()==VALUES)
            ok('KPI unit remains VND per year and hours per year',rows.nth(1).locator('small').inner_text() in
               ['越南盾/年','VND/year','越南盾/年 / VND/year'] and
               rows.nth(2).locator('small').inner_text() in ['h/年','h/year','h/年 / h/year'])
            measure=rows.locator('strong').evaluate_all("""(nodes)=>nodes.map(el=>{
                const p=getComputedStyle(el),r=document.createRange();
                r.selectNodeContents(el);
                return [p.fontFamily,p.fontVariantNumeric,Number.parseFloat(p.fontSize),r.getClientRects().length,
                    el.textContent,r.getBoundingClientRect().width,el.clientWidth];
            })""")
            print(f'Desktop/mobile KPI sizing at {width}px: '+json.dumps(measure,ensure_ascii=False),flush=True)
            ok('all 4 use sans lining and tabular digits, legible single-line values',
               all('system-ui' in fam and 'Georgia' not in fam and 'lining-nums' in digits and 'tabular-nums' in digits
                 and 14<=size<=23 and n==1 and text_width<=content_width+1
                 for fam,digits,size,n,_text,text_width,content_width in measure))
            ok('no page-width overflow on the card screen',page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
            if screenshots:
                screenshots.mkdir(parents=True,exist_ok=True)
                fd.locator('.bd-metrics').screenshot(path=str(screenshots/f'dashboard-{width}-{lang}.png'))
            tab_mode('zh')
            expect(rows.nth(0).locator('span')).to_have_text('农场总面积')
            fd.locator('#fd-import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'not valid json'})
            alert=fd.locator('[role="alert"].fd-alert.error')
            expect(alert).to_contain_text('文件不是有效的 JSON。')
            tab_mode('both')
            expect(alert).to_contain_text('文件不是有效的 JSON。 / This file is not valid JSON.')
            ok('existing invalid-import message follows language without changing case',card_numbers()==VALUES)
            tab_mode('en')
            expect(alert).to_have_text('This file is not valid JSON.')
            expect(rows.nth(0).locator('span')).to_have_text('Total farm area')
            tab_mode('both')
            expect(rows.nth(0).locator('span')).to_have_text('农场总面积 / Total farm area')
            fd.locator('#fd-import').set_input_files({'name':'visual-fabricated.json','mimeType':'application/json','buffer':fixture})
            expect(fd.locator('.fd-alert[role="status"]')).to_contain_text('已从本机 JSON 导入。 / Imported from your local JSON file.')
            expect(fd.locator('#fd-case option:checked')).to_contain_text(FIXTURE_NAME)
            tab_mode('zh')
            expect(fd.locator('.fd-alert[role="status"]')).to_have_text('已从本机 JSON 导入。')
            expect(fd.locator('#fd-case option:checked')).to_contain_text(FIXTURE_NAME)
            fd.locator('[data-fd-action="save"]').click()
            expect(fd.locator('.fd-alert[role="status"]')).to_contain_text('方案已加入列表')
            tab_mode('both')
            expect(fd.locator('.fd-alert[role="status"]')).to_contain_text('方案已加入列表。 / Plan added to the list.')
            ok('raw imported name and calculations survive locale changes',FIXTURE_NAME in fd.locator('#fd-case option:checked').inner_text())
            with page.expect_navigation():
                fd.locator('[data-fd-feed-pilot]').click()
            expect(page.locator('#feed-pilot h1')).to_contain_text('年度饲料核算 / FarmDESIGN annual feed calculation')
            page.locator('[data-feed-demo]').click()
            expect(page.locator('.feed-status')).to_have_text('虚构示例 / Fabricated example')
            page.locator('button[data-lang="en"]').click()
            expect(page.locator('.feed-status')).to_have_text('Fabricated example')
            ok('Feed choice updates a valid link and persists',parse_qs(urlsplit(page.url).query).get('lang')==['en'])
            with page.expect_navigation():
                page.locator('#fd-feed-return').click()
            expect(page.locator('body')).to_have_attribute('data-language','en')
            expect(page.locator('[data-browser-design]')).to_be_visible()
            ok('Feed return leads to browser workbench in selected language',urlsplit(page.url).fragment=='farmdesign')
            with page.expect_navigation():
                page.locator('.bd-workbench a[href*="farmdesign-nutrients"]').click()
            expect(page.locator('#nutrient-pilot h1')).to_have_text('FarmDESIGN nutrients and soil')
            direct=page_new()
            try:
                direct.goto(base+'farmdesign-nutrients/index.html',wait_until='domcontentloaded')
                expect(direct.locator('#nutrient-pilot h1')).to_have_text('FarmDESIGN nutrients and soil')
                ok('direct page without lang inherits the shared choice',direct.locator('body').get_attribute('data-language')=='en')
                direct.goto(base+'farmdesign-nutrients/index.html?lang=zh',wait_until='domcontentloaded')
                expect(direct.locator('#nutrient-pilot h1')).to_have_text('FarmDESIGN 养分与土壤')
                ok('explicit valid link language overrides previously saved choice',direct.locator('body').get_attribute('data-language')=='zh')
            finally:
                direct.close()
            page.locator('button[data-lang="both"]').click()
            page.locator('#np-demo').click()
            expect(page.locator('#nutrient-pilot [data-imported]')).to_contain_text('虚构示例。 / Fabricated example.')
            expect(page.locator('#nutrient-pilot h1')).to_have_text('FarmDESIGN 养分与土壤 / FarmDESIGN nutrients and soil')
            ok('Nutrients returns under the Pages prefix in bilingual browser mode',
               page.locator('#np-return').evaluate("(a)=>new URL(a.href).pathname")==PREFIX and
               'lang=both' in page.locator('#np-return').get_attribute('href'))
            page.goto(base+'?lang=both#atlas',wait_until='domcontentloaded')
            atlas=page.locator('.hainan-atlas')
            expect(atlas).to_be_visible()
            expect(atlas.locator('[data-atlas="imagery"]')).to_have_text('2025 卫星影像 / 2025 Satellite RGB')
            expect(atlas.locator('[data-atlas="temperature"]')).to_have_text('逐月气温 / Monthly temperature')
            expect(atlas.locator('.fdx-layer-library')).to_have_attribute('aria-label','图层库 / Layer library')
            expect(atlas.locator('#atlas-region')).to_have_attribute('aria-label','地理视图 / Geographic view')
            # 2021 is the immediate fallback; the inventory may switch to 2025 before any explicit choice.
            expect(atlas.locator('#hainan-atlas-map .leaflet-pane').first).to_be_attached()
            initial=atlas.locator('[data-atlas][aria-pressed="true"]')
            expect(initial).to_have_count(1)
            initial_layer=initial.get_attribute('data-atlas')
            assert initial_layer in ('imagery','landcover'),initial_layer
            print(f'Atlas mounted, initial {initial_layer} ({width}px)',flush=True)
            imagery=atlas.locator('[data-atlas="imagery"]')
            legacy=atlas.locator('[data-atlas="landcover"]')
            imagery.click()
            expect(imagery).to_have_attribute('aria-pressed','true')
            expect(legacy).to_have_attribute('aria-pressed','false')
            expect(imagery).to_have_text('2025 卫星影像 / 2025 Satellite RGB')
            expect(atlas.locator('#atlas-current-title')).to_have_text('2025 Sentinel-2 全域影像 / 2025 Sentinel-2 regional imagery')
            expect(atlas.locator('#atlas-native-view')).to_have_text('查看10m影像细节 / View10m imagery detail')
            print(f'Atlas explicitly selected and checked 2025 imagery ({width}px)',flush=True)
            legacy.click()
            expect(legacy).to_have_attribute('aria-pressed','true')
            expect(imagery).to_have_attribute('aria-pressed','false')
            expect(legacy).to_contain_text('2021 土地覆被')
            expect(legacy.locator('small')).to_have_text('2021 land cover')
            expect(atlas.locator('#atlas-current-title')).to_contain_text('2021 土地覆被')
            expect(atlas.locator('#atlas-current-title small')).to_have_text('2021 land cover')
            atlas.locator('#atlas-native-view').click()
            expect(atlas.locator('#atlas-native-view')).to_have_text('放大2021预览（约300m） / Enlarge2021 preview (~300m)')
            page.wait_for_function('''() => { const host=document.querySelector('.hainan-atlas'); return host && !host.classList.contains('atlas-loading') && !host.classList.contains('atlas-error'); }''',timeout=30000)
            print(f'Atlas explicitly selected and checked 2021 preview ({width}px)',flush=True)
            help_caption='点击地图查看坐标；土壤图层可查询预测像元。 / Click for coordinates; soil layers also report a predicted pixel.'
            expect(atlas.locator('#atlas-inspect')).to_have_text(help_caption)
            ok('legacy preview load keeps the map help in both languages',
               atlas.locator('#atlas-inspect').inner_text()==help_caption)
            expect(atlas.locator('#atlas-border-note')).to_contain_text('geoBoundaries is labeled 2017')
            atlas.locator('#hainan-atlas-map').click()
            expect(atlas.locator('#atlas-inspect')).to_contain_text('坐标 / Coordinates')
            atlas.locator('#atlas-coverage-panel summary').click()
            expect(atlas.locator('#coverage-kind option[value="objects"]')).to_have_text('具名OSM岛/礁对象 / Named OSM island/reef objects')
            expect(atlas.locator('#coverage-head th').first).to_contain_text('Window / locate')
            ok('map and coverage language uses single controls, no duplicate DOM',
               atlas.locator('[data-atlas="imagery"]').count()==1 and atlas.locator('#coverage-kind').count()==1)
            if screenshots:
                atlas.locator('.fdx-layer-library').screenshot(path=str(screenshots/f'atlas-controls-{width}.png'))
            tab_mode('en')
            expect(atlas.locator('[data-atlas="imagery"]')).to_have_text('2025 Satellite RGB')
            expect(atlas.locator('#atlas-coverage-panel summary')).to_contain_text('View coverage register')
            expect(atlas.locator('#atlas-region')).to_have_attribute('aria-label','Geographic view')
            tab_mode('zh')
            expect(atlas.locator('[data-atlas="imagery"]')).to_have_text('2025 卫星影像')
            expect(atlas.locator('#atlas-coverage-panel summary')).to_contain_text('查看覆盖清单')
            expect(atlas.locator('#atlas-region')).to_have_attribute('aria-label','地理视图')
            tab_mode('both')
            expect(atlas.locator('[data-atlas="imagery"]')).to_have_text('2025 卫星影像 / 2025 Satellite RGB')
            ok('atlas uses the requested bilingual and both individual text modes',True)
            ok('no browser exceptions or outbound writes',not errors and not writes)
            ok('mode preserved in project storage after two standalone pages',
                page.evaluate('localStorage.getItem("farmsystem-language-v1")')=='both')
        finally:
            context.close()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url')
    parser.add_argument('--output',type=Path)
    parser.add_argument('--screenshot-dir',type=Path)
    args=parser.parse_args()
    checks=[]
    def check(name,passed):
        assert passed,name
        checks.append(name)
        print("PASS "+name,flush=True)
    def run(base):
        with sync_playwright() as p:
            b=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
            try:
                verify(b,base,check,args.screenshot_dir)
                return b.version
            finally:
                b.close()
    if args.url:
        version=run(args.url)
    else:
        site=ROOT/'_site'
        assert (site/'offline-manifest.json').exists(),'build candidate before testing'
        with ThreadingHTTPServer(('127.0.0.1',0),partial(PagesHandler,directory=str(site))) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                version=run(f'http://127.0.0.1:{server.server_port}'+PREFIX)
            finally:
                server.shutdown()
    out={'browser':version,'prefix':PREFIX,'count':len(checks),'checks':checks,
         'fixtures':'public published and fabricated only'}
    if args.output:
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(out,indent=2,ensure_ascii=False))

if __name__=='__main__':
    main()
