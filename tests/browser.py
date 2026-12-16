"""End-to-end UI test against a real static HTTP server; no external map tile scraping."""
from navigation_ui import navigate_workspace
from pathlib import Path
import argparse,json,os,subprocess,sys
from playwright.sync_api import sync_playwright
from pareto_browser import verify_pareto
from provenance_browser import verify_provenance
from spatial_inputs_browser import verify_spatial_inputs
from infeasible_browser import verify_infeasible
from upgrade_browser import verify_upgrade
from offline_browser import verify_offline
from route_a_np_browser import verify_route_a_np
from farmsteps_browser import verify_farmsteps
from farmdesign_annual_browser import verify_annual
from farmdesign_annual_herd_browser import verify_annual_herd
from farmdesign_annual_feed_browser import verify_annual_feed
from farmdesign_pesticide_browser import verify_pesticide
from farmdesign_annual_regular_limit_browser import verify_regular_limit
from farmdesign_annual_profit_limit_browser import verify_profit_limit
from farmdesign_annual_animal_products_browser import verify_annual_animal_products
from farmdesign_annual_household_food_browser import verify_annual_food
from farmdesign_nutrient_browser import verify_nutrient_pilot
from farmdesign_case_catalog_browser import verify_case_catalog
from workbench_browser import verify_workbench_shell
from editorial_ui_browser import verify_editorial_ui, verify_offline_b_navigation
parser=argparse.ArgumentParser();parser.add_argument('--url',default='http://127.0.0.1:4173');parser.add_argument('--output',default='test-results');args=parser.parse_args()
out=Path(args.output);out.mkdir(exist_ok=True,parents=True)
expected_version=json.loads((Path(__file__).resolve().parents[1]/'version.json').read_text())['version']
checks=[]
def check(name,value=True):
    assert value,name
    checks.append(name)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'))
    context=browser.new_context(viewport={'width':1440,'height':1050},device_scale_factor=1,accept_downloads=True)
    # Mock every OSM request. The broad suite explicitly tests the single
    # public switch in offline and provider-failure conditions, never live OSM.
    osm_requests=[]
    def reject_osm(route):
        osm_requests.append(route.request.url)
        route.fulfill(status=503,body=b'',content_type='image/png')
    context.route('**/tile.openstreetmap.org/**',reject_osm)
    # Test-only handle on the real Leaflet instance, including after reload.
    context.add_init_script('''(()=>{let library;const original=navigator.geolocation;window.__broadGpsReads=0;
      if(original)Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(...args){
        window.__broadGpsReads++;return original.getCurrentPosition(...args);
      }}});
      Object.defineProperty(window,'L',{configurable:true,get:()=>library,set(v){
        library=v;if(v?.Map)v.Map.addInitHook(function(){this.getContainer().__broadMap=this;});
      }});
    })();''')
    page=context.new_page();errors=[]
    page.on('pageerror',lambda e:(errors.append(str(e)),print('BROWSER_ERROR',str(e),getattr(e,'stack',''),flush=True)))
    page.goto(args.url,wait_until='networkidle');page.wait_for_selector('.atlas-workspace #hainan-atlas-map')
    check('homepage opens the Hainan data map',page.locator('nav [data-nav="atlas"]').get_attribute('aria-current')=='page')
    check('homepage layer controls and map are above the fold',page.locator('#hainan-atlas-map').evaluate('e=>e.getBoundingClientRect().top<innerHeight-200') and page.locator('[data-atlas="classes2025"]').is_visible())
    page.screenshot(path=str(out/'hainan-home-desktop.png'),full_page=True)
    navigate_workspace(page, 'research');page.wait_for_selector('.research-switch');page.wait_for_timeout(200)
    page.locator('button[data-language="en"]').click()
    check('English mode translates research heading','Two research routes' in page.locator('h1').inner_text())
    check('Route 2 has a concrete research proposal in English','Cross-scale adaptive planning' in page.locator('.research-proposal').inner_text() and 'dry-season water constraint' in page.locator('.research-proposal').inner_text())
    check('Route 2 has falsifiable questions and source links',page.locator('.research-question-grid article').count()==3 and page.locator('.research-questions-foot a').count()==3)
    check('English mode sets document language',page.locator('html').get_attribute('lang')=='en')
    for name in ['atlas','research','overview','resources','analysis','planner','feedback','data','evidence','guide']:
        page.evaluate('(x)=>{location.hash=x}',name);page.wait_for_timeout(70)
        check(f'{name} default UI has no untranslated Chinese in English mode',not page.evaluate('''() => /[\u3400-\u9fff]/.test(document.querySelector('main').innerText)'''))
    page.evaluate('location.hash="research"');page.wait_for_timeout(70)
    page.locator('.top-version').click()
    check('English mode translates version dialog',not page.evaluate('''() => /[\u3400-\u9fff]/.test(document.querySelector('#modal').innerText)'''))
    page.locator('#modal [data-action="close-modal"]').first.click()
    page.locator('button[data-language="both"]').click()
    check('bilingual mode shows Chinese and English together','两条研究路线' in page.locator('h1').inner_text() and 'Two research routes' in page.locator('h1').inner_text())
    page.reload(wait_until='networkidle');page.wait_for_selector('.language-switch')
    check('language preference survives reload',page.locator('button[data-language="both"]').get_attribute('aria-pressed')=='true')
    page.locator('button[data-language="zh"]').click()
    check('Chinese mode restores source wording','两条研究路线' in page.locator('h1').inner_text() and 'Two research routes' not in page.locator('h1').inner_text())
    check('dual-route research remains available','海南全域' in page.locator('h1').all_inner_texts()[0] or '两条研究路线' in page.locator('h1').inner_text())
    check('provincial official snapshot is marked as province-only','412.37' in page.locator('.research-kpis').inner_text() and '海南省总体' in page.locator('.research-snapshot').inner_text())
    check('proposal includes all four platform scales',all(x in page.locator('.research-scales').inner_text() for x in ['农户','农场','村落','海南']))
    page.locator('[data-atlas="landcover"]').click()
    check('Historical land-cover remains explicitly available',page.locator('#hainan-atlas-map .leaflet-image-layer').count()==1 and 'landcover-preview.png' in page.locator('#hainan-atlas-map .leaflet-image-layer').get_attribute('src'))
    check('historic county overlay is off by default',not page.locator('#atlas-boundaries').is_checked())
    check('atlas exposes the historic versus official unit mismatch','琼山市' in page.locator('.atlas-unit-check').inner_text() and '五指山市' in page.locator('.atlas-unit-check').inner_text() and page.locator('.atlas-unit-counts b').all_inner_texts()==['18','19','18'])
    page.wait_for_function("() => document.querySelector('#atlas-area-chart')?.textContent.includes('33,857')")
    check('native-class cover summary labels exploratory main-island area','78.5%' in page.locator('#atlas-area-chart').inner_text() and '9.6%' in page.locator('#atlas-area-chart').inner_text() and '不是官方耕地面积' in page.locator('.atlas-area').inner_text())
    page.locator('[data-atlas="soil"]').click()
    page.locator('#atlas-region').select_option('wuzhishan')
    page.wait_for_function("() => Array.from(document.querySelectorAll('#hainan-atlas-map canvas.leaflet-tile')).some(c=>Number(c.dataset.validPixels)>0) && !document.querySelector('.hainan-atlas').classList.contains('atlas-loading')")
    check('soil control switches actual reprojected raster tiles',page.locator('[data-atlas="soil"]').get_attribute('aria-pressed')=='true')
    box=page.locator('#hainan-atlas-map').bounding_box();page.locator('#hainan-atlas-map').click(position={'x':box['width']/2,'y':box['height']/2})
    page.wait_for_function("document.querySelector('#atlas-inspect').textContent.includes('预测 pH:')")
    check('soil pixel inspection reports a model prediction','预测 pH:' in page.locator('#atlas-inspect').inner_text())
    page.locator('[data-atlas="soc"]').click()
    page.wait_for_function("() => Array.from(document.querySelectorAll('#hainan-atlas-map canvas.leaflet-tile')).some(c=>Number(c.dataset.validPixels)>0) && !document.querySelector('.hainan-atlas').classList.contains('atlas-loading')")
    page.locator('#hainan-atlas-map').click(position={'x':box['width']/2,'y':box['height']/2})
    page.wait_for_function("document.querySelector('#atlas-inspect').textContent.includes('预测 SOC:')")
    check('SOC layer reports predicted g/kg pixels','预测 SOC:' in page.locator('#atlas-inspect').inner_text() and 'g/kg' in page.locator('#atlas-inspect').inner_text())
    page.locator('#atlas-boundaries').check()
    check('optional historical geometry has 18 island features',page.locator('#hainan-atlas-map .leaflet-interactive').count()==18)
    page.locator('[data-atlas="landcover"]').click()
    page.screenshot(path=str(out/'research-route2-desktop.png'),full_page=True)
    check('regional optimization remains gated','0/3 阶段就绪' in page.locator('.stage-heading').inner_text())
    with page.expect_download() as event:page.locator('[data-action="export-research-audit"]').click()
    event.value.save_as(str(out/'province-audit.csv'))
    check('provincial audit exports scale and source',(out/'province-audit.csv').read_text(encoding='utf-8-sig').find('county-series')>=0)
    page.locator('[data-research-track="farm"]').click()
    check('farm route is a separate scope','案例农场系统' in page.locator('.research-intro').inner_text() or '农户／农场' in page.locator('.research-intro').inner_text())
    navigate_workspace(page, 'overview');page.wait_for_selector('.parcel')
    check('110 source prediction objects rendered',page.locator('.parcel').count()==110)
    check('no boot errors',not errors)
    page.screenshot(path=str(out/'overview-desktop.png'),full_page=True)
    check('visible version badge',page.locator('.top-version').inner_text()==('v'+expected_version))
    page.locator('.top-version').click();check('independent model version in modal','screening-0.2.3' in page.locator('#modal').inner_text());page.screenshot(path=str(out/'version.png'));page.locator('[data-action="close-modal"]').first.click()
    page.locator('.parcel').first.dispatch_event('click');check('map updates inspector without replacing canvas',page.locator('.inspector').count()==1)
    page.locator('#show-osm').check();check('auxiliary source layer turns on',page.locator('.leaflet-source-pane path').count()==15)
    page.locator('#show-osm').uncheck();page.locator('#map-opacity').fill('25');page.locator('#map-opacity').dispatch_event('input');check('opacity control changes actual polygons',page.locator('.parcel').nth(1).get_attribute('fill-opacity')=='0.25')
    page.locator('[data-map="compare"]').click();page.wait_for_function("document.querySelector('.leaflet-parcels-pane')?.style.opacity==='0'");check('image-only comparison hides geometry pane',page.locator('.leaflet-parcels-pane').evaluate('(e)=>e.style.opacity')=='0');page.locator('[data-map="compare"]').click()
    navigate_workspace(page, 'evidence');check('quality checks are sourced','110' in page.locator('.selection-pipeline').inner_text());page.screenshot(path=str(out/'evidence.png'),full_page=True);navigate_workspace(page, 'overview')

    def nav(name):navigate_workspace(page,name)
    page.select_option('#scope','single');page.select_option('#scope-object','F01')
    check('single-actor scope changes selected object count','1 个主体 · 4 个空间单元' in page.locator('.scope-summary').inner_text())
    page.locator('[data-map="plus"]').click();page.locator('[data-map="fit"]').click()
    check('map zoom and fit',page.locator('.parcel').count()==110)
    page.locator('[data-basemap="regional"]').click()
    check('regional switch presents current imagery status','2025' in page.locator('.map-coordinate').inner_text())
    page.locator('[data-basemap="satellite"]').click();page.wait_for_selector('.satellite-snapshot')
    page.wait_for_function("document.querySelector('.satellite-snapshot').complete && document.querySelector('.satellite-snapshot').naturalWidth > 0")
    check('georeferenced Sentinel-2 historical image loads',True)
    check('historical snapshot clears previous multi-date imagery status',page.locator('.map-coordinate').inner_text()=='WGS84 · EPSG:4326')
    page.locator('[data-basemap="regional"]').click()
    page.locator('[data-basemap="context"]').click()
    check('local vector basemap clears previous imagery status',page.locator('.map-coordinate').inner_text()=='WGS84 · EPSG:4326')
    nav('resources');page.locator('[data-resource-tab="farms"]').click();page.locator('[data-action="edit-farm"]').first.click()
    page.locator('[name="water0"]').fill('19000');page.locator('#modal-form button[type="submit"]').click()
    saved=json.loads(page.evaluate("localStorage.getItem('farmsystem-workspace-v2')"))
    check('resource edit is actually persisted',next(f for f in saved['dataset']['farms'] if f['id']=='F01')['water'][0]==19000)
    nav('planner');page.locator('[data-action="run"]').first.click();page.wait_for_selector('[data-action="save-plan"]',timeout=45000)
    check('real module Worker returns candidates',page.locator('tr[data-candidate]').count()>0)
    page.screenshot(path=str(out/'planner-desktop.png'),full_page=True)
    page.locator('[data-action="save-plan"]').click();page.locator('[name="name"]').fill('测试方案 A');page.locator('#modal-form button[type="submit"]').click()
    page.locator('tr[data-candidate]').nth(1).click();page.locator('[data-action="save-plan"]').click();page.locator('[name="name"]').fill('测试方案 B');page.locator('#modal-form button[type="submit"]').click()
    page.locator('#water').fill('90');page.locator('#water').dispatch_event('input');page.locator('#water').dispatch_event('change')
    check('changed inputs make prior results explicitly stale',page.locator('[data-action="save-plan"]').is_disabled())
    nav('feedback');check('two saved snapshots',page.locator('[data-action="preview-plan"]').count()==2)
    page.locator('[data-action="intent-plan"]').first.click();check('adoption intention is not actual implementation','拟采用 · 非实施证明' in page.locator('body').inner_text())
    before=page.evaluate("JSON.parse(localStorage.getItem('farmsystem-workspace-v2')).dataset.plots.map(p=>p.crop).join('|')")
    page.locator('[data-action="preview-plan"]').first.click();check('plan has distinct preview layer','正在查看方案' in page.locator('body').inner_text())
    after=page.evaluate("JSON.parse(localStorage.getItem('farmsystem-workspace-v2')).dataset.plots.map(p=>p.crop).join('|')")
    check('scenario map does not overwrite baseline crops',before==after)
    nav('feedback');page.locator('[data-action="add-observation"]').click();page.locator('[name="value"]').fill('1000');page.locator('[name="date"]').fill('2025-03-31');page.locator('[name="note"]').fill('虚拟练习：与所选方案相同主体及2025年Q1全窗口口径。');page.locator('[name="sameScope"]').check();page.locator('#modal-form button[type="submit"]').click()
    check('feedback provenance and date recorded','虚拟练习' in page.locator('body').inner_text())
    nav('data')
    with page.expect_download() as event:page.locator('[data-action="export-weather"]').click()
    dl=event.value;dl.save_as(str(out/'weather.csv'))
    check('CSV export has actual twelve months',len((out/'weather.csv').read_text(encoding='utf-8-sig').splitlines())==13)
    with page.expect_download() as event:page.locator('[data-action="export-bundle"]').first.click()
    event.value.save_as(str(out/'project.json'));bundle=json.loads((out/'project.json').read_text(encoding='utf-8'))
    check('project export retains snapshots and observations',len(bundle['plans'])==2 and len(bundle['observations'])==1)
    check('export distinguishes app, model and regional evidence',bundle['version']==expected_version and bundle['modelVersion']=='screening-0.2.3' and bundle['regionalEvidenceVersion']=='hainan-regional-2026-10-06-task6-r5')
    page.locator('#import-file').set_input_files(str(out/'project.json'));page.wait_for_selector('#modal[open]');page.locator('#modal-form button[type="submit"]').click()
    check('project import round-trip',len(json.loads(page.evaluate("localStorage.getItem('farmsystem-workspace-v2')"))['plans'])==2)
    bad=out/'invalid.json';bad.write_text('{"schemaVersion":1,"crs":"GCJ-02"}')
    page.locator('#import-file').set_input_files(str(bad));page.wait_for_timeout(200)
    check('invalid CRS import rejected atomically','导入失败' in page.locator('#toast').inner_text())
    for name in ['research','overview','resources','analysis','planner','feedback','data','evidence','guide']:
        nav(name);check(f'{name} renders without fallback','当前输入无法计算' not in page.locator('h1').inner_text())
    nav('overview');page.reload(wait_until='networkidle');check('snapshots survive reload',len(json.loads(page.evaluate("localStorage.getItem('farmsystem-workspace-v2')"))['plans'])==2)
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    context.set_offline(True);page.reload(wait_until='domcontentloaded');page.wait_for_selector('.parcel:visible');page.wait_for_timeout(200)
    check('offline shell, vector snapshot and model modules load',page.locator('.parcel').count()==110)
    page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(400);page.screenshot(path=str(out/'overview-mobile.png'),full_page=True)
    def source_controls_visible():
        # Three original base choices still live in the Case list. Its OSM choice
        # now uses the only shared OSM button inside the actual map surface.
        return page.locator('.map-card:has(#farm-map)').evaluate('''card=>{
          const bar=card.querySelector('.map-toolbar'),map=card.querySelector('#farm-map .leaflet-container');
          const base=Array.from(bar.querySelectorAll('button[data-basemap]'));
          const osm=Array.from(card.querySelectorAll('button[data-map="osm"]'));
          const bound=card.getBoundingClientRect();
          function inside(button,container){
            const b=button.getBoundingClientRect(),r=container.getBoundingClientRect();
            return b.width>0&&b.height>0&&b.left>=Math.max(bound.left,r.left)-1&&
              b.right<=Math.min(bound.right,r.right)+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1&&
              button.scrollWidth<=button.clientWidth+1&&(!button.disabled)&&
              (button.getAttribute('aria-label')||button.textContent).trim().length>0;
          }
          return !!map&&base.map(b=>b.dataset.basemap).join(',')==='regional,satellite,context'&&
            base.every(b=>inside(b,bar))&&osm.length===1&&
            osm[0].closest('.map-viewport-actions')&&map.contains(osm[0])&&inside(osm[0],map)&&
            new Set([...base,...osm].map(b=>(b.getAttribute('aria-label')||b.textContent).trim())).size===4;
        }''')
    check('all four mobile imagery controls remain inside their visible card',source_controls_visible())
    case_map=page.locator('#farm-map')
    osm=case_map.locator('button[data-map="osm"]')
    def case_view(anchor_id=None):
        handle=case_map.element_handle()
        page.wait_for_function('''e=>{const host=e.querySelector('.leaflet-container'),m=host?.__broadMap;
          if(!m?._loaded)return false;
          const sz=m.getSize();return Math.abs(sz.x-host.clientWidth)<=1&&Math.abs(sz.y-host.clientHeight)<=1;
        }''',arg=handle)
        return case_map.evaluate('''async(e,id)=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const host=e.querySelector('.leaflet-container'),frame=host.getBoundingClientRect(),m=host.__broadMap;
          const c=m.getCenter(),z=m.getZoom(),sz=m.getSize(),px=m.project(c,z),b=m.getBounds();
          const visible=Array.from(host.querySelectorAll('.parcel[data-plot-id]')).flatMap(path=>{
            const r=path.getBoundingClientRect();
            return r.width>0&&r.height>0&&r.right>frame.left&&r.left<frame.right&&r.bottom>frame.top&&r.top<frame.bottom?
              [{id:path.dataset.plotId,box:[r.left-frame.left,r.top-frame.top,r.width,r.height]}]:[];
          });
          const active=e.closest('.map-card').querySelector('.map-toolbar [data-basemap].active')?.dataset.basemap;
          return {pixel:[px.x,px.y],bounds:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],zoom:z,size:[sz.x,sz.y],
            parcels:e.querySelectorAll('.parcel').length, active, contextPaths:e.querySelectorAll('.leaflet-context-pane path').length,
            anchor:id?visible.find(x=>x.id===id)||null:visible[0]||null};
        }''',anchor_id)
    def assert_osm_recovery(kind,before,before_requests):
        after=case_view((before['anchor'] or {}).get('id'))
        distance=((after['pixel'][0]-before['pixel'][0])**2+(after['pixel'][1]-before['pixel'][1])**2)**0.5
        state=osm.get_attribute('data-state')
        pressed=osm.get_attribute('aria-pressed')
        status=case_map.locator('[data-map-status]')
        requests=len(osm_requests)-before_requests
        anchor_delta=None
        if before['anchor'] and after['anchor']:
            anchor_delta=max(abs(x-y) for x,y in zip(before['anchor']['box'],after['anchor']['box']))
        witness={'state':state,'pressed':pressed,'visibleStatus':status.is_visible(),'text':status.text_content(),
                 'tileRequests':requests,'viewDeltaPixels':distance,'parcelDeltaPixels':anchor_delta,
                 'deviceReads':page.evaluate('window.__broadGpsReads'),'before':before,'after':after}
        print('BROAD OSM viewport witness '+json.dumps(witness,ensure_ascii=False),flush=True)
        assert state==kind and pressed=='false',witness
        assert status.is_visible(),witness
        assert before['parcels']==after['parcels']==110 and witness['deviceReads']==0,witness
        assert before['active']==after['active']=='context' and before['contextPaths']>0 and after['contextPaths']>0,witness
        assert before['zoom']==after['zoom'] and before['size']==after['size'] and distance<=1,witness
        if before['anchor'] is not None:
            assert after['anchor'] is not None and anchor_delta<=1,witness
        assert case_map.locator('.map-my-location-marker,.map-osm-active').count()==0,witness
        if kind=='offline':
            assert requests==0 and 'OSM 需要联网' in status.text_content(),witness
        else:
            assert requests>0 and '恢复原图层' in status.text_content(),witness
    base_vector=page.locator('[data-basemap="context"]')
    base_vector.click()
    page.wait_for_function("document.querySelectorAll('#farm-map .leaflet-context-pane path').length>0")
    offline_view=case_view();before_requests=len(osm_requests)
    assert not page.evaluate('navigator.onLine')
    osm.click()
    page.wait_for_function("document.querySelector('#farm-map button[data-map=osm]')?.dataset.state==='offline'")
    assert_osm_recovery('offline',offline_view,before_requests)
    check('mobile offline OSM shows offline, makes no OSM request, and leaves the original map in place')
    context.set_offline(False)
    page.wait_for_function('navigator.onLine===true')
    fallback_view=case_view();before_requests=len(osm_requests)
    osm.click()
    page.wait_for_function("document.querySelector('#farm-map button[data-map=osm]')?.dataset.state==='failed'",timeout=17000)
    assert_osm_recovery('failed',fallback_view,before_requests)
    check('mobile OSM provider failure restores the original map without moving it')
    page.evaluate('location.hash="research"');page.wait_for_timeout(90);page.screenshot(path=str(out/'research-route2-mobile.png'),full_page=True)
    for name in ['research','overview','resources','analysis','planner','feedback','data','evidence','guide']:
        page.evaluate('(x)=>{location.hash=x}',name);page.wait_for_timeout(90)
        check(f'{name} mobile has no document overflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))
    page.locator('button[data-language="both"]').click()
    for name in ['research','overview','resources','analysis','planner','feedback','data','evidence','guide']:
        page.evaluate('(x)=>{location.hash=x}',name);page.wait_for_timeout(90)
        check(f'{name} bilingual mobile has no document overflow',page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))
        if name=='overview':check('all four bilingual mobile imagery controls are fully visible',source_controls_visible())
    (out/'browser-errors.json').write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
    check('no JavaScript exceptions across workflow',not errors)
    verify_pareto(browser,args.url,out,check)
    verify_provenance(browser,args.url,out,check)
    verify_spatial_inputs(browser,args.url,out,check)
    verify_infeasible(browser,args.url,out,check)
    verify_upgrade(browser,args.url,out,check)
    np_checks=verify_route_a_np(browser,args.url,out/'route-a-np')
    check('reviewed A N/P browser input, frozen records and offline reopen',bool(np_checks) and all(item['passed'] for item in np_checks))
    verify_farmsteps(browser,args.url,out,check)
    verify_annual(browser,args.url,out,check)
    verify_annual_herd(browser,args.url,check)
    verify_annual_animal_products(browser,args.url,check)
    verify_annual_food(browser,args.url,check)
    verify_annual_feed(browser,args.url,check)
    verify_regular_limit(browser,args.url,check)
    verify_profit_limit(browser,args.url,check)
    verify_pesticide(browser,args.url,check)
    verify_nutrient_pilot(browser,args.url,out,check)
    verify_case_catalog(browser,args.url,out,check)
    verify_workbench_shell(browser,args.url,out,check)
    verify_editorial_ui(browser,args.url,out,check)
    verify_offline_b_navigation(browser,args.url,check)
    verify_offline(browser,out,check)
    browser.close()
land_out=out/'farmdesign-land'
subprocess.run([sys.executable,str(Path(__file__).with_name('farmdesign_land_interval_browser.py').resolve()),'--output',str(land_out)],check=True)
for variant in json.loads((land_out/'report.json').read_text()):
    for label in variant['checks']:
        check(f"FarmDESIGN land {variant['width']} {variant['language']}: {label}")
(out/'browser-report.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'errors':errors,'upgrade':json.loads((out/'upgrade-browser-report.json').read_text()),'offline':json.loads((out/'offline-browser-report.json').read_text())},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'passed':len(checks),'checks':checks,'errors':errors,'upgrade':json.loads((out/'upgrade-browser-report.json').read_text()),'offline':json.loads((out/'offline-browser-report.json').read_text())},ensure_ascii=False))
