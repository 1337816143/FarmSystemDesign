"""Test the common OSM switch. Every OSM request is intercepted; no tile scraping."""
import argparse
import base64
import json
import os
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PREFIX='/FarmSystemDesign/'
P=argparse.ArgumentParser()
P.add_argument('--built',action='store_true')
P.add_argument('--base',help='Optional canonical public Pages URL; external tiles are still mocked.')
P.add_argument('--output',type=Path,required=True)
P.add_argument('--group',choices=('all','desktop','mobile','atlas-startup','toolbar'),default='all')
A=P.parse_args()
BASE=A.base
VERSION='0.4.36'
TILE=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=')
MAPS={'atlas':'#hainan-atlas-map','overview':'#farm-map'}
OSM_HOST='tile.openstreetmap.org'
MOCK_CUSTOM='view.example.test'
OSM_PATTERN=re.compile(r'https://tile\.openstreetmap\.org/(\d+)/(\d+)/(\d+)\.png')
POINT={'latitude':46.234567,'longitude':6.123456,'accuracy':72}
OUTSIDE=[50.71,9.23]
INSTRUMENT=r"""
(()=>{let lib;window.__osmGPS=0;const g=navigator.geolocation;
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(...args){
  window.__osmGPS++;return g.getCurrentPosition(...args);
 }}});
 Object.defineProperty(window,'L',{configurable:true,get:()=>lib,set(v){
  lib=v;if(v?.Map)v.Map.addInitHook(function(){this.getContainer().__osmMap=this;});
 }});
})();
"""
MAP=r"""el=>(el.matches('.leaflet-container')?el:el.querySelector('.leaflet-container')).__osmMap"""
VIEW=r"""el=>{const m=(el.matches('.leaflet-container')?el:el.querySelector('.leaflet-container')).__osmMap;
 const c=m.getCenter();return [c.lat,c.lng,m.getZoom()];}"""
DELTA=r"""(el,v)=>{const m=(el.matches('.leaflet-container')?el:el.querySelector('.leaflet-container')).__osmMap;
 if(m.getZoom()!==v[2])return -1;
 return m.project(m.getCenter(),v[2]).distanceTo(m.project(v.slice(0,2),v[2]));}"""
OSM_CREDIT='a[href="https://www.openstreetmap.org/copyright"]'

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return super().translate_path('/'+path[len(PREFIX):])
    def do_GET(self):
        return super().do_GET() if self.path.startswith(PREFIX) else self.send_error(404)
    def do_HEAD(self):
        return super().do_HEAD() if self.path.startswith(PREFIX) else self.send_error(404)
    def log_message(self,*_): pass

def assert_view(el,v):
    dx=el.evaluate(DELTA,v)
    assert 0<=dx<=1,(v,el.evaluate(VIEW),dx)

def button(el,name):
    return el.locator(f'button[data-map="{name}"]')

def osm_state(el,phase,term=None):
    b=button(el,'osm')
    expect(b).to_have_attribute('data-state',phase,timeout=17000)
    expect(b).to_have_attribute('aria-pressed',str(phase in ('loading','ready','partial')).lower())
    if term:
        expect(el.locator('[data-map-status]')).to_contain_text(term,timeout=4000)

def map_on(pg,part,wait_atlas=True):
    response=pg.goto(BASE+'#'+part,wait_until='domcontentloaded',timeout=35000)
    el=pg.locator(MAPS[part])
    expect(button(el,'osm')).to_be_visible(timeout=35000)
    if part=='atlas' and wait_atlas:
        expect(pg.locator('#atlas-region')).to_be_enabled(timeout=16000)
    if part=='overview':
        expect(el.locator('.parcel')).to_have_count(110,timeout=22000)
    return el,response

def select_local(pg,el,part):
    if part=='atlas':
        b=pg.locator('[data-atlas="landcover"]');b.click()
        expect(b).to_have_attribute('aria-pressed','true')
    else:
        b=pg.locator('[data-basemap="context"]');b.click()
        expect(b).to_have_class('active')
    expect(button(el,'fit')).to_be_visible()

def make_context(browser,lang,mobile=False,worker=False):
    width=360 if mobile else 1280
    c=browser.new_context(viewport={'width':width,'height':900},is_mobile=mobile,has_touch=mobile,
        locale='zh-CN' if lang!='en' else 'en-US',geolocation=POINT,permissions=['geolocation'],
        service_workers='allow' if worker else 'block')
    c.add_init_script(INSTRUMENT)
    c.add_init_script(f"localStorage.setItem('farmsystem-language-v1',{json.dumps(lang)})")
    received=[];fake=[];mode={'value':'good','successes':0,'held':[]}
    origin=urlsplit(BASE).netloc
    def mock(route):
        req=route.request;u=urlsplit(req.url)
        if u.netloc==origin: route.continue_();return
        if u.hostname==OSM_HOST:
            rec={'url':req.url,'headers':req.headers,'method':req.method,'type':req.resource_type}
            received.append(rec)
            status=mode['value']
            if status=='hold':mode['held'].append(route);return
            success=status=='good' or status=='partial' and mode['successes']==0
            if success:mode['successes']+=1
            rec['status']=200 if success else 503
            route.fulfill(status=rec['status'],body=TILE if success else b'',content_type='image/png');return
        if u.hostname==MOCK_CUSTOM:
            fake.append(req.url);route.fulfill(status=200,body=TILE,content_type='image/png');return
        route.abort()
    c.route('**/*',mock)
    return c,received,fake,mode

def request_contract(rows):
    assert rows,rows
    for row in rows:
        u=OSM_PATTERN.fullmatch(row['url'])
        assert u and row['method']=='GET' and row['type']=='image',row
        z,x,y=map(int,u.groups())
        assert 0<=z<=19 and 0<=x<2**z and 0<=y<2**z,row
        assert urlsplit(row['headers'].get('referer','')).netloc==urlsplit(BASE).netloc,row
        assert 'no-cache' not in row['headers'].get('cache-control','').lower(),row

def claim_outside(rows):
    matched=[]
    for row in rows:
        z,x,y=map(int,OSM_PATTERN.fullmatch(row['url']).groups())
        n=2**z;lon=(x+.5)/n*360-180
        if -25<lon<50:matched.append((z,x,y))
    assert matched,'no European tile was requested for the deliberate outside-Hainan view'
    return matched

def cold_tile_failure(browser,part,fault):
    # A new document AND new HTTP cache. Reused successful OSM tiles should not
    # be treated as evidence that a later provider outage is visible to that view.
    c,rows,_,mode=make_context(browser,'both')
    pg=c.new_page();bad=[];pg.on('pageerror',lambda e:bad.append(str(e)))
    try:
        el,_=map_on(pg,part)
        select_local(pg,el,part)
        assert rows==[],rows
        prior=el.evaluate(VIEW)
        credits=el.locator('.leaflet-control-attribution '+OSM_CREDIT).count()
        mode['value']=fault
        button(el,'osm').click()
        if fault=='bad':
            osm_state(el,'failed','previous layer was restored')
            assert el.locator('.leaflet-control-attribution '+OSM_CREDIT).count()==credits
        else:
            osm_state(el,'partial','Some OSM tiles did not load')
            button(el,'osm').click();osm_state(el,'idle')
        assert_view(el,prior)
        assert pg.evaluate('window.__osmGPS')==0
        assert el.locator('.map-my-location-marker').count()==0
        request_contract(rows)
        codes=[row['status'] for row in rows]
        assert codes.count(200)==(0 if fault=='bad' else 1) and codes.count(503)>0,codes
        assert not bad,bad
        print('Cold mocked viewport witness '+json.dumps({'route':part,'fixture':fault,'http200':codes.count(200),
            'http503':codes.count(503),'sameExtent':True,'geolocationCalls':0}),flush=True)
    finally:
        c.close()

def desktop(browser):
    c,received,fake,mode=make_context(browser,'both')
    bad=[];passed=[]
    for part in MAPS:
        pg=c.new_page()
        pg.on('pageerror',lambda e:bad.append(str(e)))
        prefix=part+': '
        def ok(test):passed.append(prefix+test)
        mark=len(received)
        el,_=map_on(pg,part)
        select_local(pg,el,part)
        expect(button(el,'osm')).to_have_text('OSM 底图 / OSM map')
        expect(button(el,'osm')).to_have_count(1)
        expect(pg.locator('[data-basemap="osm"],[data-map="street"]')).to_have_count(0)
        expect(el.locator('.map-online-form')).not_to_be_visible()
        assert len(received)==mark and pg.evaluate('window.__osmGPS')==0
        ok('one bilingual direct control; no form, geolocation, or requests during load')
        prior=el.evaluate(VIEW)
        if part=='atlas':
            expect(pg.locator('#atlas-osm-status')).to_have_attribute('data-status','ready',timeout=17000)
            pg.locator('#atlas-osm-boundaries').check()
            assert el.locator('.leaflet-atlas-reference-boundaries-pane path').count()>0
            overlay_count=el.locator('.leaflet-atlas-reference-boundaries-pane path').count()
        else:
            overlay_count=el.locator('.parcel').count();assert overlay_count==110
        before_credit=el.locator('.leaflet-control-attribution '+OSM_CREDIT).count()
        mode.update(value='hold',successes=0)
        button(el,'osm').click()
        osm_state(el,'loading','正在载入')
        assert_view(el,prior)
        ok('loading has visible status and keeps the current zoom and center')
        pg.wait_for_function('document.querySelectorAll(".leaflet-shared-online-basemap-pane img").length>0')
        expect(button(el,'osm')).to_have_attribute('aria-pressed','true')
        pg.wait_for_timeout(100)
        assert mode['held'],mode
        mode['value']='good'
        for item in mode['held']:
            item.fulfill(status=200,content_type='image/png',body=TILE,headers={'cache-control':'max-age=86400'})
        mode['held'].clear()
        osm_state(el,'ready','Showing OpenStreetMap')
        expect(el.locator('.leaflet-control-attribution '+OSM_CREDIT).last).to_be_visible()
        assert el.locator('.leaflet-control-attribution '+OSM_CREDIT).count()==before_credit+1
        attr=el.locator('.leaflet-control-attribution').inner_text()
        assert 'OpenStreetMap' in attr and 'contributors' in attr,attr
        request_contract(received[mark:]);assert_view(el,prior)
        actual=el.locator('.leaflet-shared-online-basemap-pane img').first
        assert actual.evaluate('i=>i.referrerPolicy')=='strict-origin-when-cross-origin'
        if part=='overview':
            expect(pg.locator('.map-osm-footer')).to_be_visible()
            expect(pg.locator('.map-evidence-footer>.resolution-note')).not_to_be_visible()
        ok('first viewport renders official URL tiles and visible linked attribution')
        mark=len(received)
        el.evaluate(r'(el,args)=>{const m=(el.matches(".leaflet-container")?el:el.querySelector(".leaflet-container")).__osmMap;m.stop();m.setView(args,8,{animate:false,reset:true});}',OUTSIDE)
        pg.wait_for_function('l=> l.querySelector(".leaflet-shared-online-basemap-pane img.leaflet-tile-loaded")',
                             arg=el.element_handle(),timeout=16000)
        osm_state(el,'ready')
        claim_outside(received[mark:]);request_contract(received[mark:])
        ok('outside-Hainan viewport has real browser tile calculations with no study-site bounds')
        if part=='atlas':
            assert el.locator('.leaflet-atlas-reference-boundaries-pane path').count()==overlay_count
        else:assert el.locator('.parcel').count()==overlay_count
        ok('existing map overlays are retained')
        button(el,'osm').click();osm_state(el,'idle')
        assert_view(el,prior)
        assert el.locator('.leaflet-control-attribution '+OSM_CREDIT).count()==before_credit
        if part=='overview':
            expect(pg.locator('.map-osm-footer')).not_to_be_visible()
            expect(pg.locator('.map-evidence-footer>.resolution-note')).to_be_visible()
        ok('switch off restores original view and removes only the OSM provider credit')
        cold_tile_failure(browser,part,'bad')
        ok('a fresh viewport with only actual mocked 503 responses restores the original viewport without locating')
        cold_tile_failure(browser,part,'partial')
        ok('a fresh viewport with one loaded tile and observed 503s shows partial coverage and closes explicitly')
        mode.update(value='good',successes=0)
        button(el,'osm').click();osm_state(el,'ready')
        button(el,'locate').click()
        f=el.locator('[data-map-location-status]')
        expect(f).to_have_attribute('data-state','confirm',timeout=16000)
        assert_view(el,prior)
        mr=len(received)
        button(el,'locate-cancel').click()
        expect(f).to_have_attribute('data-state','cancelled')
        assert len(received)==mr
        assert_view(el,prior)
        ok('on active OSM, reading GPS stays local and cancellation does not pan or fetch')
        button(el,'locate').click()
        expect(f).to_have_attribute('data-state','confirm',timeout=16000)
        button(el,'locate-confirm').click()
        expect(f).to_have_attribute('data-state','located')
        osm_state(el,'ready')
        assert el.locator('.map-my-location-marker').count()==1
        claim_outside(received[mr:])
        before_fake=len(fake)
        button(el,'imagery').click()
        form=el.locator('.map-online-form')
        form.locator('[name="endpoint"]').fill('https://view.example.test/{z}/{x}/{y}.png')
        form.locator('[name="attribution"]').fill('Mock other provider')
        button(el,'apply').click()
        expect(f).to_have_attribute('data-state','layer-locked')
        assert len(fake)==before_fake
        button(el,'close').click()
        button(el,'osm').click();osm_state(el,'idle')
        assert_view(el,prior)
        assert el.locator('.map-my-location-marker').count()==0
        ok('GPS consent is provider-specific; switching off restores pre-location view')
        button(el,'locate').click()
        expect(f).to_have_attribute('data-state','located')
        mr=len(received)
        button(el,'osm').click()
        expect(f).to_have_attribute('data-state','layer-locked')
        osm_state(el,'idle')
        assert len(received)==mr and el.locator('.map-my-location-marker').count()==1
        button(el,'fit').click()
        ok('cannot activate OSM from a private local view until an explicit safe reset')
        pg.close()
    assert not bad,bad
    c.close()
    return passed

def mobile(browser):
    c,received,_,mode=make_context(browser,'zh',mobile=True,worker=True)
    pg=c.new_page();bad=[];passed=[]
    pg.on('pageerror',lambda e:bad.append(str(e)))
    pg.goto(BASE,wait_until='domcontentloaded')
    pg.wait_for_function('!!navigator.serviceWorker.controller',timeout=65000)
    for part in MAPS:
        page_map,_=map_on(pg,part)
        b=button(page_map,'osm')
        expect(b).to_have_text('OSM 底图')
        assert b.evaluate("""e=>{const a=e.getBoundingClientRect(),m=e.closest('.leaflet-container').getBoundingClientRect();return a.left>=m.left&&a.right<=m.right&&a.top>=m.top&&a.bottom<=m.bottom;}""")
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        select_local(pg,page_map,part)
        mode.update(value='good',successes=0)
        b.tap();osm_state(page_map,'ready','正在显示 OSM')
        expect(page_map.locator('.leaflet-control-attribution '+OSM_CREDIT).last).to_be_visible()
        assert page_map.locator('.leaflet-control-attribution '+OSM_CREDIT).last.evaluate(
            'e=>{const r=e.getBoundingClientRect(),a=e.closest(".leaflet-container").getBoundingClientRect();return r.left>=a.left&&r.right<=a.right&&r.top>=a.top&&r.bottom<=a.bottom;}')
        passed.append(part+': visible OSM attribution and reachable switch on a 360 px touchscreen')
        b.tap();osm_state(page_map,'idle')
    before=len(received)
    assert pg.evaluate("""async()=>{for(const key of await caches.keys())for(const r of await (await caches.open(key)).keys())if(new URL(r.url).hostname==='tile.openstreetmap.org')return false;return true;}""")
    pg.close();c.set_offline(True)
    for part in MAPS:
        pg=c.new_page();pg.on('pageerror',lambda e:bad.append(str(e)))
        el,r=map_on(pg,part,False)
        assert r and r.from_service_worker and not pg.evaluate('navigator.onLine')
        view=el.evaluate(VIEW)
        button(el,'osm').tap()
        osm_state(el,'offline','OSM 需要联网')
        assert_view(el,view)
        assert len(received)==before
        assert pg.evaluate('window.__osmGPS')==0
        passed.append(part+': real offline visit uses the built-in map without fetching or caching OSM')
        pg.close()
    assert not bad,bad
    c.close()
    return passed

def startup(browser):
    c,received,_,_=make_context(browser,'en')
    pending=[]
    c.route('**/data/hainan/regional/aoi-inventory.json',lambda rt:pending.append(rt))
    pg=c.new_page();bad=[];pg.on('pageerror',lambda e:bad.append(str(e)))
    with pg.expect_request('**/data/hainan/regional/aoi-inventory.json',timeout=25000):
        el,_=map_on(pg,'atlas',False)
    expect(button(el,'osm')).to_have_text('OSM map')
    assert pending
    button(el,'osm').click();osm_state(el,'ready','Showing OpenStreetMap')
    pending[0].continue_()
    expect(pg.locator('#atlas-region')).to_be_enabled(timeout=18000)
    osm_state(el,'ready')
    expect(pg.locator('[data-atlas="landcover"]')).to_have_attribute('aria-pressed','true')
    button(el,'osm').click()
    expect(pg.locator('[data-atlas="imagery"]')).to_have_attribute('aria-pressed','true',timeout=20000)
    assert not bad,bad;request_contract(received)
    c.close()
    return ['English direct control holds when delayed Atlas inventory finishes; close restores the normal default layer']

# Probe the two mobile widths in Chinese, English and dual-language mode.
# A visible consent/dialog is an intentional target; only the empty map points
# outside its rectangle and outside individual controls must remain clickable.
GAPS=r"""el=>{
 const m=el.matches('.leaflet-container')?el:el.querySelector('.leaflet-container');
 const h=m.querySelector('.shared-map-tools'), r=m.getBoundingClientRect(),g=h.getBoundingClientRect();
 // Attribution and scale are separate painted, existing Leaflet controls
 // that can share a row with an open mobile tray. They are not empty space.
 const boxes=Array.from(m.querySelectorAll(
   '.shared-map-tools button,.map-location-feedback,.map-tool-tray,.leaflet-control-scale-line,.leaflet-control-attribution'))
  .map(e=>e.getBoundingClientRect()).filter(x=>x.width>0&&x.height>0);
 const seen=[];
 // Browser input rounds subpixel border edges to device pixels. Probe only
 // empty points that are at least one CSS pixel away from painted controls.
 const inBox=(x,y,b,n=1)=>x>=b.left-n&&x<=b.right+n&&y>=b.top-n&&y<=b.bottom+n;
 for(let y=Math.ceil(Math.max(0,g.top,r.top))+2;y<Math.min(innerHeight,g.bottom,r.bottom)-1;y+=5){
  for(let x=Math.ceil(Math.max(0,g.left,r.left))+2;x<Math.min(innerWidth,g.right,r.right)-1;x+=5){
   if(boxes.some(b=>inBox(x,y,b)))continue;
   const target=document.elementFromPoint(x,y);
   if(!target||!m.contains(target))continue;
   const own=target.closest('.leaflet-control'),button=target.closest('button');
   const b=target.getBoundingClientRect(),shell=own?.getBoundingClientRect();
   seen.push([x,y,!!own,{tag:target.tagName,classes:target.getAttribute('class')||'',
     button:button?.dataset?.map||null,label:button?.getAttribute('aria-label')||null,
     wrapper:own?.getAttribute('class')||null,part:target.closest('.map-location-feedback,.map-tool-tray,.map-viewport-actions')?.className||null,
     rect:[b.left,b.top,b.right,b.bottom],wrapperRect:shell?[shell.left,shell.top,shell.right,shell.bottom]:null}]);
  }
 }
 const cx=r.left+r.width/2,cy=r.top+r.height/2, center=document.elementFromPoint(cx,cy);
 const centerButton=center?.closest('.map-viewport-actions button');
 // A real touchscreen event can target an intentionally painted adjacent
 // control (Chromium's finger/contact adjustment). Still check every gap
 // above; tap a point >18px from the painted controls and viewport edges.
 const nearest=seen.filter(([x,y,own,target])=>!own&&target.tag.toLowerCase()!=='path'&&
   !boxes.some(b=>inBox(x,y,b,18))&&x>r.left+18&&x<r.right-18&&y>r.top+18&&y<r.bottom-18).sort((a,b)=>
   Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy))[0];
 return {center:[cx,cy],centerIsMap:!!center&&m.contains(center)&&!center.closest('.leaflet-control'),
   centerNavigation:centerButton&&inBox(cx,cy,centerButton.getBoundingClientRect())?centerButton.dataset.map:null,
   total:seen.length,bad:seen.filter(x=>x[2]).slice(0,4),point:nearest?.slice(0,2)||null};
}"""

def toolbar(browser):
    passed=[]
    for width in (360,390):
        for lang,label in (('zh','OSM 底图'),('en','OSM map'),('both','OSM 底图 / OSM map')):
            c,received,_,_=make_context(browser,lang,mobile=True)
            errors=[]
            try:
                for part in MAPS:
                    page=c.new_page()
                    page.set_viewport_size({'width':width,'height':900})
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    el,_=map_on(page,part)
                    select_local(page,el,part)
                    if part=='atlas':
                        page.wait_for_function("()=>!document.querySelector('.hainan-atlas').matches('.atlas-loading,.atlas-error')")
                    el.evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})")
                    before=el.evaluate(VIEW)
                    osm=button(el,'osm')
                    expect(osm).to_have_count(1);expect(osm).to_have_text(label)
                    assert osm.evaluate("b=>!!b.closest('.map-quick-basemap') && !b.closest('.map-viewport-actions')")
                    el.evaluate(r"""e=>{
                      const m=(e.matches('.leaflet-container')?e:e.querySelector('.leaflet-container')).__osmMap;
                      window.__toolbarMapClicks=0;window.__toolbarTouches=[];
                      m.on('click',()=>window.__toolbarMapClicks++);
                      const host=m.getContainer();
                      for (const type of ['touchstart','click']) host.addEventListener(type,ev=>{
                        const p=ev.changedTouches?.[0]||ev;
                        window.__toolbarTouches.push([type,ev.target.tagName,ev.target.closest('.leaflet-control')?.className||null,p.clientX,p.clientY]);
                      },true);
                    }""")
                    gap=el.evaluate(GAPS)
                    # On the 390px-tall Case farm canvas (not a viewport width),
                    # existing painted Fit/GPS buttons can cover the very center:
                    # 4.35 and 4.36 have identical control and canvas rectangles.
                    # The taller Atlas must still receive the exact legacy center tap.
                    legacy_control=(part=='overview' and gap['centerNavigation'] in ('fit','locate'))
                    assert (gap['centerIsMap'] or legacy_control) and gap['total']>0 and not gap['bad'] and gap['point'],(width,lang,part,gap)
                    page.touchscreen.tap(*(gap['center'] if gap['centerIsMap'] else gap['point']))
                    try:
                        page.wait_for_function('()=>window.__toolbarMapClicks===1',timeout=2000)
                    except Exception as error:
                        raise AssertionError((width,lang,part,gap,page.evaluate('window.__toolbarTouches'))) from error
                    if part=='atlas':
                        expect(page.locator('#atlas-inspect')).to_contain_text({'zh':'坐标','en':'Coordinates','both':'坐标 / Coordinates'}[lang])
                    tag=f'{width}px {lang} {part}'
                    passed.append(tag+': uncovered canvas and empty toolbar space reach the map')
                    mark=len(received)
                    osm.focus();expect(osm).to_be_focused()
                    page.keyboard.press('Enter');osm_state(el,'ready')
                    request_contract(received[mark:])
                    passed.append(tag+': one labeled and keyboard-operable direct OSM switch')
                    button(el,'locate').tap()
                    location=el.locator('[data-map-location-status]')
                    expect(location).to_have_attribute('data-state','confirm')
                    assert_view(el,before)
                    button(el,'imagery').tap()
                    expect(el.locator('.map-online-form')).to_be_visible()
                    gap=el.evaluate(GAPS)
                    assert gap['total']>0 and not gap['bad'] and gap['point'],(tag,gap)
                    clicks=page.evaluate('window.__toolbarMapClicks')
                    network=len(received)
                    page.touchscreen.tap(*gap['point'])
                    try:
                        page.wait_for_function('(previous)=>window.__toolbarMapClicks===previous+1',arg=clicks,timeout=2000)
                    except Exception as error:
                        raise AssertionError((tag,gap,page.evaluate('window.__toolbarTouches'))) from error
                    expect(location).to_have_attribute('data-state','confirm')
                    assert len(received)==network,(tag,len(received),network)
                    assert_view(el,before)
                    passed.append(tag+': empty toolbar space still reaches map with GPS confirmation and form open')
                    button(el,'close').tap()
                    expect(el.locator('.map-online-form')).not_to_be_visible()
                    button(el,'locate-cancel').tap()
                    expect(location).to_have_attribute('data-state','cancelled')
                    assert len(received)==network and page.evaluate('window.__osmGPS')==1
                    osm.tap();osm_state(el,'idle')
                    assert_view(el,before)
                    passed.append(tag+': touch can close the form, decline GPS and leave OSM')
                    page.close()
                assert not errors,(width,lang,errors)
            finally:
                c.close()
    return passed

def main():
    global BASE
    srv=None
    if not BASE:
        site=ROOT/'_site' if A.built else ROOT
        srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=site))
        Thread(target=srv.serve_forever,daemon=True).start()
        BASE=f'http://127.0.0.1:{srv.server_port}'+PREFIX
    assert BASE.endswith(PREFIX),BASE
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH') or None)
            suites=({'toolbar':toolbar} if A.group=='toolbar' else
              {'desktop':desktop,'mobile':mobile,'atlas-startup':startup})
            groups={k:f(browser) for k,f in suites.items() if A.group in ('all',k)}
            result={'version':VERSION,'browser':browser.version,'group':A.group,'routePrefix':PREFIX,
             'externalTiles':'fully mocked; zero actual OSM service requests','groups':groups,'count':sum(map(len,groups.values()))}
            A.output.parent.mkdir(parents=True,exist_ok=True);A.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
            print(json.dumps(result,ensure_ascii=False))
            browser.close()
    finally:
        if srv:srv.shutdown();srv.server_close()

if __name__=='__main__': main()
