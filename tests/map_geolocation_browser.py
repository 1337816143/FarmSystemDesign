"""Geolocation with deliberately synthetic browser coords, never a user's physical location."""
import argparse
import base64
import hashlib
import json
import os
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PREFIX='/FarmSystemDesign/'
P=argparse.ArgumentParser()
P.add_argument('--built',action='store_true')
P.add_argument('--output',type=Path,required=True)
P.add_argument('--base',help='Optional exact public Pages site for read-only smoke.')
P.add_argument('--group',choices=('all','desktop','english','mobile'),default='all')
ARGS=P.parse_args()
SITE=ROOT/'_site' if ARGS.built else ROOT
BASE=ARGS.base
VERSION='0.4.36'
PROVIDERS={'geo-a.example.test','geo-b.example.test'}
TILE=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=')
POINT={'latitude':46.234567,'longitude':6.123456,'accuracy':72}
MAPS=(('atlas','#hainan-atlas-map'),('overview','#farm-map'))
EMPTY_CASE=r'''
import {areaHa,defaultConfig,validateDataset} from './src/data.js';
const ring=[[109.115,18.310],[109.121,18.310],[109.121,18.315],[109.115,18.315],[109.115,18.310]];
const center=[109.12,18.32];
const d={schemaVersion:1,crs:'EPSG:4326',version:'invented-gps-test',extent:[109.1,18.3,109.14,18.34],center,
 villages:[{id:'no-farms',name:'Invented empty village',center},{id:'one-farm',name:'Invented occupied village',center}],
 farms:[{id:'f',name:'Invented farm',villageId:'one-farm',center,water:[1,1,1],labour:[1,1,1],poultry:0,provenance:'synthetic'}],
 plots:[{id:'p',name:'Invented plot',farmId:'f',geometry:{type:'Polygon',coordinates:[ring]},areaHa:areaHa(ring),
  crop:'rice',provenance:'synthetic',geometrySource:'synthetic',soilFactor:1,locked:false}]};
if(validateDataset(d).length)throw Error(validateDataset(d).join('; '));
console.log(JSON.stringify({dataset:d,workingContext:{schema:'FarmSystemDesign.WorkingContext',schemaVersion:1,
 scope:'village',scopeIds:['no-farms'],config:defaultConfig(),selectedPlot:'p'}}));
'''
INSTRUMENT=r"""
(() =>{
 const original=navigator.geolocation, gps={scenario:'real',calls:[],late:null};
 window.__gpsChecks=gps;
 const facade={ getCurrentPosition(resolve,reject,opts){
   gps.calls.push({...opts});
   if(gps.scenario==='real') return original.getCurrentPosition(resolve,reject,opts);
   if(gps.scenario==='late'){gps.late=resolve;return;}
   const errors={deny:1,unavailable:2,timeout:3};
   setTimeout(()=>reject({code:errors[gps.scenario]}),0);
 }};
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:facade});
 let library;
 Object.defineProperty(window,'L',{configurable:true,
   get(){return library;},
   set(v){library=v;if(v?.Map)v.Map.addInitHook(function(){
      this.getContainer().__gpsCheckMap=this;
   });}
 });
})();
"""
VIEW=r"""el=>{
 const m=(el.matches('.leaflet-container') ? el : el.querySelector('.leaflet-container')).__gpsCheckMap;
 const c=m.getCenter();
 return [c.lat,c.lng,m.getZoom()];
}"""
VIEW_PROOF=r"""(el,p)=>{
 const m=(el.matches('.leaflet-container')?el:el.querySelector('.leaflet-container')).__gpsCheckMap;
 const c=m.getCenter(), z=m.getZoom(), b=m.getBounds(), sz=m.getSize();
 const projected=q=>m.project([q[0],q[1]],z);
 const remembered=p?projected(p):null,reference=projected([c.lat,c.lng]);
 const context=JSON.parse(localStorage.getItem('farmsystem-workspace-v2')||'null')?.workingContext;
 return {center:[c.lat,c.lng,z],bounds:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],
   dimensions:[sz.x,sz.y],deltaPx:remembered?reference.distanceTo(remembered):null,
   route:location.hash,timeOrigin:performance.timeOrigin,
   hasPersistedView:!!(context&&(Object.hasOwn(context,'view')||Object.hasOwn(context,'location'))),
   locationSeparationMetres:m.distance(c,[46.234567,6.123456])};
}"""
NEAR=r"""el=>{
 const m=(el.matches('.leaflet-container') ? el : el.querySelector('.leaflet-container')).__gpsCheckMap;
 const marker=Object.values(m._layers).find(l=>l.options&&l.options.className==='map-my-location-marker');
 const ring=Object.values(m._layers).find(l=>l.options&&l.options.className==='map-my-location-accuracy');
 return marker&&ring ? [marker.getLatLng().lat,marker.getLatLng().lng,ring.getRadius()] : null;
}"""
PAN=r"""el=>{
 const m=(el.matches('.leaflet-container') ? el : el.querySelector('.leaflet-container')).__gpsCheckMap;
 m.panBy([91,0],{animate:false});
}"""
PRIVATE_ASSETS=('src/app.js','src/map-geolocation.js','src/map-tools.js','src/map.js','src/hainan-atlas.js','redesign.css')


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        return super().translate_path('/'+path[len(PREFIX):])
    def do_GET(self):
        return super().do_GET() if self.path.startswith(PREFIX) else self.send_error(404)
    def do_HEAD(self):
        return super().do_HEAD() if self.path.startswith(PREFIX) else self.send_error(404)
    def log_message(self,*unused): pass


def page_map(page,part,selector):
    response=page.goto(BASE+'#'+part,wait_until='domcontentloaded',timeout=45000)
    el=page.locator(selector)
    expect(el.locator('.map-viewport-actions [data-map="locate"]')).to_be_visible(timeout=35000)
    if part=='overview':
        expect(el.locator('.parcel')).to_have_count(110,timeout=35000)
    expect(el).to_be_visible()
    return el,response


def key(el,name):
    return el.locator(f'button[data-map="{name}"]')


def state(el,phase,term=None):
    s=el.locator('[data-map-location-status]')
    expect(s).to_have_attribute('data-state',phase,timeout=19000)
    if term: expect(s).to_contain_text(term)


def close_view(a,b,tol=0.0000005):
    return abs(a[0]-b[0])<tol and abs(a[1]-b[1])<tol and a[2]==b[2]


def marks(el):
    target=el.evaluate(NEAR)
    assert target is not None,target
    assert abs(target[0]-POINT['latitude'])<1e-8 and abs(target[1]-POINT['longitude'])<1e-8 and target[2]==POINT['accuracy']
    v=el.evaluate(VIEW)
    assert abs(v[0]-POINT['latitude'])<0.00002 and abs(v[1]-POINT['longitude'])<0.00002,v


def map_resize(page,el):
    start=el.evaluate(VIEW_PROOF)
    dim=start['dimensions']
    physical=el.evaluate("""root=>{
      const e=root.matches('.leaflet-container')?root:root.querySelector('.leaflet-container');
      e.__gpsOriginalStyle=['height','min-height','max-height','width','min-width','max-width','flex'].map(k=>
        [k,e.style.getPropertyValue(k),e.style.getPropertyPriority(k)]);
      const before=[e.clientWidth,e.clientHeight], small=[before[0]-90,before[1]-116];
      e.style.setProperty('flex','0 0 auto','important');
      for(const [axis,pixels] of [['width',small[0]],['height',small[1]]]){
        e.style.setProperty('min-'+axis,'0','important');
        e.style.setProperty('max-'+axis,pixels+'px','important');
        e.style.setProperty(axis,pixels+'px','important');
      }
      return {before,after:[e.clientWidth,e.clientHeight],wrap:root.className,actual:e.className};
    }""")
    assert physical['before']==dim and physical['after'][0]<=dim[0]-50 and physical['after'][1]<=dim[1]-70,physical
    handle=el.element_handle()
    changed="""({e,dim})=>{
      const c=e.matches('.leaflet-container')?e:e.querySelector('.leaflet-container');
      return c.clientWidth===dim[0]&&c.clientHeight===dim[1]&&
        c.__gpsCheckMap._size.x===dim[0]&&c.__gpsCheckMap._size.y===dim[1];
    }"""
    page.wait_for_function(changed,arg={'e':handle,'dim':physical['after']})
    small=el.evaluate(VIEW_PROOF,start['center'])
    returned=el.evaluate("""root=>{
      const e=root.matches('.leaflet-container')?root:root.querySelector('.leaflet-container');
      for(const [key,value,priority] of e.__gpsOriginalStyle)
        if(value)e.style.setProperty(key,value,priority);else e.style.removeProperty(key);
      return [e.clientWidth,e.clientHeight];
    }""")
    assert returned==dim,(physical,returned,dim)
    page.wait_for_function(changed,arg={'e':handle,'dim':dim})
    final=el.evaluate(VIEW_PROOF,start['center'])
    print('Synthetic resize viewport witness '+json.dumps(
        {'initial':start,'shrunk':small,'restored':final},separators=(',',':')),flush=True)
    return (small['dimensions'][0]<=dim[0]-50 and small['dimensions'][1]<=dim[1]-70 and final['dimensions']==dim and
            small['center'][2]==final['center'][2]==start['center'][2] and
            small['deltaPx']<=1 and final['deltaPx']<=1)


def double_tap_map(page,el):
    el.scroll_into_view_if_needed()
    surface=el.evaluate('''root=>{
      const e=root.matches('.leaflet-container')?root:root.querySelector('.leaflet-container');
      const m=e.__gpsCheckMap, r=e.getBoundingClientRect();
      for(const [fx,fy] of [[.42,.49],[.32,.62],[.50,.56],[.43,.72],[.25,.44]]){
        const x=Math.round(r.left+fx*r.width),y=Math.round(r.top+fy*r.height),target=document.elementFromPoint(x,y);
        if(target&&e.contains(target)&&!target.closest('.leaflet-control,.leaflet-interactive,.leaflet-tooltip,.leaflet-popup'))
          return {x,y,start:m.getZoom(),delta:m.options.zoomDelta,path:target.nodeName};
      }
      return null;
    }''')
    assert surface is not None,'no visible map surface outside tools and parcel shapes'
    page.touchscreen.tap(surface['x'],surface['y'])
    page.touchscreen.tap(surface['x'],surface['y'])
    after=surface['start']+surface['delta']
    page.wait_for_function('''({root,zoom})=>{
      const e=root.matches('.leaflet-container')?root:root.querySelector('.leaflet-container');
      return e.__gpsCheckMap.getZoom()===zoom;
    }''',arg={'root':el.element_handle(),'zoom':after},timeout=12000)
    print('Intentional mobile background double tap '+json.dumps({**surface,'actual':el.evaluate(VIEW)[2]},separators=(',',':')),flush=True)
    return el.evaluate(VIEW)[2]==after


def label_layout(el,locale):
    labels={'zh':['全图','我的位置'],'en':['Reset view','My location'],
            'both':['全图 / Reset view','我的位置 / My location']}[locale]
    for label,name in zip(labels,['fit','locate']):
        element=key(el,name)
        expect(element).to_have_text(label)
        expect(element).to_have_attribute('aria-label',label)
        assert element.evaluate("""e=>{
          const r=e.getBoundingClientRect(),m=e.closest('.leaflet-container').getBoundingClientRect();
          return r.left>=m.left&&r.right<=m.right&&r.bottom<=m.bottom;
        }"""),(label,element.bounding_box(),el.bounding_box())
    assert el.page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def set_tiles(page,el,name,blocked=False,keep_open=False,localized=False):
    key(el,'imagery').click()
    form=el.locator('.map-online-form')
    expect(form).to_be_visible()
    form.locator('[name=endpoint]').fill('https://'+name+'.example.test/tiles/{z}/{x}/{y}.png')
    credit='Synthetic '+name
    form.locator('[name=attribution]').fill(credit)
    key(el,'apply').click()
    if blocked:
        state(el,'layer-locked','全图' if localized else 'Reset view before switching')
        expect(el.locator('.leaflet-control-attribution')).not_to_contain_text(credit)
        expect(form).to_be_visible()
        fit=key(el,'fit')
        fit.scroll_into_view_if_needed()
        page.wait_for_function('''(button)=>{
          const b=button.getBoundingClientRect();
          return button.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
        }''',arg=fit.element_handle(),timeout=10000)
        if not keep_open:key(el,'close').click()
        return
    expect(el.locator('.leaflet-control-attribution')).to_contain_text(credit)
    page.wait_for_function('(host)=>performance.getEntriesByType("resource").some(r=>r.name.startsWith("https://"+host+".example.test/"))',arg=name,timeout=14000)


def provider_near_point(url):
    import math
    p=urlsplit(url)
    if p.hostname not in PROVIDERS:return False
    z,x,y=(int(v) for v in p.path.removesuffix('.png').split('/')[-3:])
    n=2**z
    actual_x=(POINT['longitude']+180)/360*n
    actual_y=(1-math.asinh(math.tan(math.radians(POINT['latitude'])))/math.pi)/2*n
    return abs(x-int(actual_x))<=3 and abs(y-int(actual_y))<=3 and z>=11


def select_local(page,el,name):
    if name=='atlas':
        # The Atlas can pick its default online imagery only after the inventory reply.
        # Check that the initialization either completed or reported offline unavailability before
        # selecting the local layer. The separate late-inventory case deliberately skips this.
        page.wait_for_function('''() => {
          const r=document.querySelector('#atlas-region'),s=document.querySelector('#atlas-view-status');
          return r&&(!r.disabled||/区域清单暂不可用|Regional manifest unavailable/.test(s?.textContent||""));
        }''',timeout=24000)
        locator=page.locator('button[data-atlas="landcover"]')
        if locator.get_attribute('aria-pressed')!='true': locator.click()
        expect(locator).to_have_attribute('aria-pressed','true')
    else:
        locator=page.locator('#farm-map').locator('..').locator('[data-basemap="context"]')
        expect(locator).to_be_visible()
        locator.click()
        expect(locator).to_have_class('active')
    key(el,'fit').click()
    el.evaluate('e=>e.scrollIntoView({block:"center"})')


def calls(pg):
    return pg.evaluate('window.__gpsChecks.calls.length')


def choose_scenario(pg,kind):
    pg.evaluate('(kind)=>window.__gpsChecks.scenario=kind',kind)


def contexts(b,notes):
    """Only Playwright's fixed virtual device point and stub errors are visible to pages."""
    host=urlsplit(BASE).netloc
    for group,width,locale,offline in [('desktop',1280,'both',False),('english',1100,'en',False),('mobile',360,'zh',True)]:
        if ARGS.group not in ('all',group):continue
        ctx=b.new_context(viewport={'width':width,'height':940},has_touch=width<500,is_mobile=width<500,
            geolocation=POINT,permissions=['geolocation'],service_workers='allow' if offline else 'block')
        ctx.add_init_script(INSTRUMENT+'\nlocalStorage.setItem("farmsystem-language-v1",'+json.dumps(locale)+');')
        external=[]; irregular=[]; bad=[]; done=[]
        def record(req):
            u=urlsplit(req.url)
            if u.scheme not in ('http','https'):return
            if u.netloc!=host: external.append(req.url)
            if req.method!='GET' or '/api/' in u.path: irregular.append(req.url)
            s=unquote(req.url)
            if u.hostname not in PROVIDERS and any(str(POINT[k]) in s for k in ('latitude','longitude')):
                irregular.append(req.url)
        ctx.on('request',record)
        # Allow only fake tile images as external test replies. All other hosts are blocked.
        def reply(route):
            u=urlsplit(route.request.url)
            if u.netloc==host: route.continue_()
            elif u.hostname in PROVIDERS: route.fulfill(status=200,body=TILE,content_type='image/png')
            else: route.abort()
        ctx.route('**/*',reply)

        def new():
            page=ctx.new_page();page.set_default_timeout(16000)
            page.on('pageerror',lambda e:bad.append(str(e)))
            return page

        def ok(condition,label):
            assert condition,(width,locale,label,bad)
            done.append(label)

        pg=new()
        response=pg.request.get(BASE+'version.json')
        ok(response.ok and response.json()['version']==VERSION,'exact version')
        if offline:
            pg.goto(BASE,wait_until='domcontentloaded')
            pg.wait_for_function('!!navigator.serviceWorker.controller',timeout=65000)
            ok(pg.evaluate('async()=> (await navigator.serviceWorker.ready).scope')==BASE,'exact scoped offline service worker')
            if not ARGS.base:
                expected={path:hashlib.sha256((SITE/path).read_bytes()).hexdigest() for path in PRIVATE_ASSETS}
            else:
                expected={path:hashlib.sha256(pg.request.get(BASE+path).body()).hexdigest() for path in PRIVATE_ASSETS}
            ok(pg.evaluate("""async files=>{
              for(const [name,expected] of Object.entries(files)){
                const r=await caches.match(new URL(name,location.href));if(!r?.ok)return false;
                const h=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
                const sha=Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');
                if(sha!==expected)return false;
              }return true;
            }""",expected),'six offline GPS source assets match the verified site')
            pg.close();ctx.set_offline(True)
            pg=new()
            first=pg.goto(BASE+'#atlas',wait_until='domcontentloaded')
            ok(first is not None and first.ok and first.from_service_worker and
                not pg.evaluate('navigator.onLine'),'fresh offline Atlas navigation returned from service worker')

        for part,selector in MAPS:
            el,_=page_map(pg,part,selector)
            pg.wait_for_function('async()=> (await navigator.permissions.query({name:"geolocation"})).state==="granted"')
            select_local(pg,el,part)
            label_layout(el,locale);ok(True,part+' distinct visible fit and location labels')
            if part=='atlas':ok(calls(pg)==0,'mount and initial reset never requested the browser position')
            if width==1280:
                ok(map_resize(pg,el),part+' shrinking and restoring the live map preserves centre and zoom')
                # Leaflet rounds to screen pixels during resize. The GPS/reset comparison below
                # compares two actual, synchronous fit operations, not a post-resize approximation.
                key(el,'fit').click()
                state(el,'idle')
            home=el.evaluate(VIEW)
            initial=calls(pg)
            key(el,'locate').evaluate('e=>e.click()')
            ok(calls(pg)==initial and close_view(el.evaluate(VIEW),home),part+' no geolocation during mount, fit, or synthetic click')
            el.evaluate(PAN)
            last=el.evaluate(VIEW)
            ordinary=el.evaluate(VIEW_PROOF)
            assert not close_view(home,last),(part,home,last)
            (key(el,'locate').tap if offline else key(el,'locate').click)()
            state(el,'located','72 m')
            marks(el)
            expect(el.locator('[data-map-location-status]')).to_contain_text('默认地图范围' if locale!='en' else 'default map extent')
            ok(calls(pg)==initial+1 and pg.evaluate('window.__gpsChecks.calls.at(-1)')==
               {'enableHighAccuracy':True,'maximumAge':0,'timeout':12000},part+' genuine virtual-device callback centered outside Hainan with marker and accuracy')
            if width==1280:
                view=el.evaluate(VIEW)
                before=len(external)
                set_tiles(pg,el,'geo-a',blocked=True)
                ok(close_view(el.evaluate(VIEW),view) and el.evaluate(NEAR) is not None and
                   not any(urlsplit(url).hostname in PROVIDERS for url in external[before:]),
                   part+' new custom provider remains blocked after local GPS, with no tile request')
                key(el,'osm').click()
                state(el,'layer-locked')
                expect(key(el,'osm')).to_have_attribute('aria-pressed','false')
                if part=='atlas':
                    for mode in ('imagery','classes2025','crops2025'):
                        layer=pg.locator('[data-atlas="'+mode+'"]');layer.click()
                        state(el,'layer-locked')
                        expect(layer).to_have_attribute('aria-pressed','false')
                    expect(pg.locator('[data-atlas="landcover"]')).to_have_attribute('aria-pressed','true')
                else:
                    layer=pg.locator('[data-basemap="regional"]');layer.click()
                    state(el,'layer-locked')
                    expect(layer).not_to_have_class('active')
                    class_select=pg.locator('#spatial-data-mode')
                    class_select.select_option('classes2025')
                    state(el,'layer-locked')
                    expect(class_select).to_have_value('prediction')
                    expect(pg.locator('[data-basemap="context"]')).to_have_class('active')
                ok(close_view(el.evaluate(VIEW),view) and el.evaluate(NEAR) is not None and
                   not any(provider_near_point(url) or urlsplit(url).hostname=='tile.openstreetmap.org'
                           for url in external[before:]),
                   part+' new built-in online tile/classification sources cannot activate at the private viewport')
            if part=='overview' and not offline:
                private=el.evaluate(VIEW_PROOF)
                pg.locator('.fdx-pathways [data-workspace="atlas"]').click()
                expect(pg.locator('#hainan-atlas-map')).to_be_visible()
                pg.locator('.fdx-pathways [data-workspace="overview"]').click()
                el=pg.locator(selector)
                expect(key(el,'locate')).to_be_visible()
                expect(el.locator('.map-my-location-marker')).to_have_count(0)
                returned=el.evaluate(VIEW_PROOF,last)
                print('Synthetic navigation viewport witness '+json.dumps(
                    {'ordinary':ordinary,'private':private,'returned':returned},separators=(',',':')),flush=True)
                # Leaflet converts the old and new container origins to discrete pixels on re-mount.
                # Verify at display resolution, not a broader arbitrary geographic tolerance.
                ok(returned['timeOrigin']==ordinary['timeOrigin'] and returned['route']=='#overview' and
                   returned['center'][2]==ordinary['center'][2] and returned['deltaPx']<=1 and
                   returned['locationSeparationMetres']>1000000 and not returned['hasPersistedView'],
                   part+' navigation restores the prior ordinary viewport to one map pixel, not the private one')
                with pg.expect_download() as exported:
                    pg.locator('.fdx-tools .top-export').click()
                contents=Path(exported.value.path()).read_text()
                v=json.loads(contents)
                ctx_record=v.get('workingContext') or {}
                ok(all(str(POINT[k]) not in contents and str(POINT[k]) not in pg.url for k in ('latitude','longitude')) and
                   not set(ctx_record).intersection(('view','location','geolocation')),part+' exported project and navigation URL contain no private viewport')
            if offline:
                set_tiles(pg,el,'geo-a',blocked=True,keep_open=True,localized=True)
                expect(el.locator('.map-online-form')).to_be_visible()
                key(el,'fit').tap()
            else:key(el,'fit').click()
            state(el,'idle')
            reset_view=el.evaluate(VIEW)
            reset_calls=calls(pg)
            if offline:
                print('Synthetic mobile full-map tap '+json.dumps(
                    {'route':part,'before':home,'after':reset_view,'expectedCalls':initial+1,
                     'actualCalls':reset_calls,'marker':el.evaluate(NEAR) is not None,'externalCount':len(external)},
                     separators=(',',':')),flush=True)
                ok(close_view(reset_view,home) and el.evaluate(NEAR) is None and not external,
                   part+' at 360 px a real Reset tap works while the denied online-layer form stays open')
            ok(close_view(reset_view,home) and el.evaluate(NEAR) is None and reset_calls==initial+1,
               part+' fit restores the right original extent and clears marker without locating')
            if offline:
                key(el,'close').tap()
                expect(el.locator('.map-online-form')).to_be_hidden()
                closed=el.evaluate(VIEW_PROOF,reset_view)
                print('Synthetic mobile toolbar close '+json.dumps(
                    {'route':part,'view':closed,'calls':calls(pg),'expectedCalls':reset_calls},separators=(',',':')),flush=True)
                assert (closed['center'][2]==reset_view[2] and closed['deltaPx']<=1 and
                    closed['locationSeparationMetres']>1000000 and calls(pg)==reset_calls and el.evaluate(NEAR) is None),closed
                ok(double_tap_map(pg,el) and calls(pg)==reset_calls and el.evaluate(NEAR) is None,
                   part+' intentional double tap on the uncovered map still zooms without requesting position')
            if width==1100:
                # Do not revoke or re-grant permission in the positive context: Chromium can retain
                # the denial on its existing geolocation service even after Permissions reports granted.
                denied=b.new_context(viewport={'width':width,'height':940},geolocation=POINT,service_workers='block')
                denied.add_init_script(INSTRUMENT+'\nlocalStorage.setItem("farmsystem-language-v1","en");')
                denied.on('request',record)
                denied.route('**/*',reply)
                open_denied=denied.new_page()
                open_denied.set_default_timeout(16000)
                open_denied.on('pageerror',lambda e:bad.append(str(e)))
                cdp=denied.new_cdp_session(open_denied)
                context_id=cdp.send('Target.getTargetInfo')['targetInfo']['browserContextId']
                pipe=b.new_browser_cdp_session()
                permission={'permission':{'name':'geolocation'},'origin':urlsplit(BASE).scheme+'://'+host,
                            'browserContextId':context_id}
                pipe.send('Browser.setPermission',{**permission,'setting':'denied'})
                denied_map,_=page_map(open_denied,part,selector)
                select_local(open_denied,denied_map,part)
                open_denied.wait_for_function('async()=> (await navigator.permissions.query({name:"geolocation"})).state==="denied"')
                before=denied_map.evaluate(VIEW)
                key(denied_map,'locate').click()
                state(denied_map,'denied','Location permission was not granted')
                ok(close_view(denied_map.evaluate(VIEW),before) and denied_map.evaluate(NEAR) is None and calls(open_denied)==1,
                   part+' actual Chromium denied permission does not move the map')
                pipe.detach();cdp.detach();denied.close()
            if width!=1280:continue

            for scenario,target in [('deny','denied'),('timeout','timeout'),('unavailable','unavailable')]:
                el.evaluate(PAN)
                before=el.evaluate(VIEW)
                choose_scenario(pg,scenario)
                key(el,'locate').click()
                state(el,target)
                ok(close_view(el.evaluate(VIEW),before) and el.evaluate(NEAR) is None,
                   part+' '+scenario+' preserves viewport and has no marker')
            choose_scenario(pg,'late')
            key(el,'locate').click()
            state(el,'pending')
            stop='[data-map="fit"]' if part!='atlas' else '#atlas-home-view'
            (el.locator(stop) if part!='atlas' else pg.locator(stop)).click()
            state(el,'idle')
            pg.evaluate('(point)=>window.__gpsChecks.late({coords:point})',POINT)
            ok(close_view(el.evaluate(VIEW),home) and el.evaluate(NEAR) is None,
               part+' delayed browser result cannot undo reset')
            count=calls(pg)
            original_online_view=el.evaluate(VIEW)
            set_tiles(pg,el,'geo-a')
            el.evaluate(PAN)
            before=el.evaluate(VIEW)
            choose_scenario(pg,'deny')
            key(el,'locate').click()
            state(el,'denied')
            ok(close_view(el.evaluate(VIEW),before) and el.evaluate(NEAR) is None and
               'Synthetic geo-a' in el.locator('.leaflet-control-attribution').inner_text(),
               part+' denied online location does not restore extent or unload custom provider')
            choose_scenario(pg,'real')
            same_url=pg.url
            began=len(external)
            key(el,'locate').click()
            state(el,'confirm','viewport tile requests')
            ok(close_view(el.evaluate(VIEW),before) and el.evaluate(NEAR) is None and
               not any(provider_near_point(x) for x in external[began:]) and calls(pg)==count+2,
               part+' first virtual device fix stays local on active online provider')
            key(el,'locate-cancel').click()
            state(el,'cancelled')
            ok(close_view(el.evaluate(VIEW),before) and el.evaluate(NEAR) is None,
               part+' declining online movement keeps the current view')
            key(el,'locate').click()
            state(el,'confirm')
            set_tiles(pg,el,'geo-b')
            key(el,'locate-confirm').click()
            state(el,'reconfirm','online layer changed')
            ok(close_view(el.evaluate(VIEW),before) and el.evaluate(NEAR) is None and
                not any(provider_near_point(x) for x in external[began:]),part+' a different provider requires fresh confirmation')
            after=pg.evaluate('performance.now()')
            key(el,'locate-confirm').click()
            state(el,'located')
            marks(el)
            pg.wait_for_function(r"""({after,point})=>performance.getEntriesByType('resource').some(r=>{
              const u=new URL(r.name);
              if(u.hostname!=='geo-b.example.test'||r.startTime<after)return false;
              const [z,x,y]=u.pathname.replace(/\.png$/,'').split('/').slice(-3).map(Number),n=2**z;
              const tx=Math.floor((point.longitude+180)/360*n);
              const ty=Math.floor((1-Math.asinh(Math.tan(point.latitude*Math.PI/180))/Math.PI)/2*n);
              return z>=11&&Math.abs(x-tx)<=3&&Math.abs(y-ty)<=3;
            })""",arg={'after':after,'point':POINT},timeout=15000)
            ok(any(urlsplit(x).hostname=='geo-b.example.test' and provider_near_point(x) for x in external[began:]) and
               not any(urlsplit(x).hostname=='geo-a.example.test' and provider_near_point(x) for x in external[began:]),
               part+' only newly confirmed provider receives ordinary nearby viewport tile requests')
            ok(pg.url==same_url and pg.evaluate("""p=>[localStorage,sessionStorage].every(s=>
              Object.keys(s).every(k=>!String(s.getItem(k)).includes(String(p.latitude))&&
              !String(s.getItem(k)).includes(String(p.longitude))))""",POINT),part+' no precise URL or browser storage coordinates')
            before_count=calls(pg)
            key(el,'imagery').click()
            key(el,'reset').click()
            state(el,'idle')
            ok(close_view(el.evaluate(VIEW),original_online_view) and el.evaluate(NEAR) is None and
               'Synthetic geo-b' not in el.locator('.leaflet-control-attribution').inner_text() and calls(pg)==before_count,
               part+' removing a custom provider restores only the saved pre-GPS viewport before reviving any layers')
            key(el,'fit').click()
            state(el,'idle')
            ok(close_view(el.evaluate(VIEW),home) and el.evaluate(NEAR) is None and calls(pg)==before_count,
               part+' reset works independently of custom online location')
        if width==1280:
            pag=new()
            held=[]
            def hold_inventory(r): held.append(r)
            pag.route('**/aoi-inventory.json',hold_inventory)
            el,_=page_map(pag,'atlas','#hainan-atlas-map')
            expect(pag.locator('#atlas-region')).to_be_disabled()
            expect(pag.locator('[data-atlas="landcover"]')).to_have_attribute('aria-pressed','true')
            key(el,'locate').click()
            state(el,'located','72 m')
            view=el.evaluate(VIEW)
            marks(el)
            assert held,'the Atlas default-selection callback was not intercepted'
            started=len(external)
            for request in held: request.continue_()
            expect(pag.locator('#atlas-region')).to_be_enabled(timeout=20000)
            state(el,'located','72 m')
            ok(close_view(el.evaluate(VIEW),view) and el.evaluate(NEAR) is not None and
               pag.locator('[data-atlas="imagery"]').get_attribute('aria-pressed')=='false' and
               not external[started:],
               'late Atlas inventory does not auto-switch into an online provider at a private position')
            key(el,'fit').click()
            pag.locator('[data-atlas="imagery"]').click()
            expect(pag.locator('[data-atlas="imagery"]')).to_have_attribute('aria-pressed','true')
            ok(el.evaluate(NEAR) is None,'Atlas selection works after an explicit nonprivate reset')
            pag.close()
            empty=new()
            seeded=json.loads(subprocess.check_output(['node','--input-type=module','-e',EMPTY_CASE],cwd=ROOT))
            empty.add_init_script("localStorage.setItem('farmsystem-workspace-v2',"+json.dumps(json.dumps(seeded))+');')
            empty.goto(BASE+'#overview',wait_until='domcontentloaded')
            scope=empty.locator('#scope-object')
            expect(empty.locator('#scope')).to_have_value('village')
            expect(scope).to_have_value('no-farms')
            case=empty.locator('#farm-map')
            expect(key(case,'locate')).to_be_visible(timeout=35000)
            select_local(empty,case,'overview')
            empty_bounds=case.evaluate(VIEW)
            assert (18.3<empty_bounds[0]<18.34 and 109.1<empty_bounds[1]<109.14),empty_bounds
            key(case,'locate').click()
            state(case,'located','72 m')
            marks(case)
            case.evaluate("el=>{const map=el.querySelector('.leaflet-container').__gpsCheckMap;map.__realFit=map.fitBounds;map.fitBounds=function(){return this;};}")
            key(case,'fit').click()
            state(case,'reset-unavailable','Could not reset the map')
            marks(case)
            began=len(external)
            set_tiles(empty,case,'geo-a',blocked=True)
            ok(not external[began:] and case.evaluate(NEAR) is not None,
               'failed/no-op fit in the empty Case selection retains its marker and blocks provider disclosure')
            case.evaluate("el=>{const map=el.querySelector('.leaflet-container').__gpsCheckMap;map.fitBounds=map.__realFit;}")
            key(case,'fit').click()
            state(case,'idle')
            ok(close_view(case.evaluate(VIEW),empty_bounds) and case.evaluate(NEAR) is None,
               'a valid zero-parcel selection resets to its verified dataset extent')
            began=len(external)
            set_tiles(empty,case,'geo-a')
            ok(any(urlsplit(u).hostname=='geo-a.example.test' for u in external[began:]) and
               not any(provider_near_point(u) for u in external[began:]),
               'a provider can be enabled after a verified empty-selection reset, away from the private point')
            empty.close()
        if offline:
            pg.close();pg=new()
            response=pg.goto(BASE+'#overview',wait_until='domcontentloaded')
            ok(response is not None and response.ok and response.from_service_worker and not pg.evaluate('navigator.onLine'),
               'fresh offline Case Farm navigation returned from service worker')
        ok(not irregular and not bad,'no JS errors, geolocation API POSTs, or raw coordinates in requests')
        if offline:ok(not external,'offline local maps make no external requests in this fixture')
        notes.append({'width':width,'language':locale,'offline':offline,'passed':done})
        ctx.close()


def main():
    global BASE
    if not BASE:
        if ARGS.built:assert (SITE/'offline-manifest.json').is_file(),'build candidate before testing'
        srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(SITE)))
        Thread(target=srv.serve_forever,daemon=True).start()
        BASE='http://127.0.0.1:'+str(srv.server_address[1])+PREFIX
    assert urlsplit(BASE).path==PREFIX,BASE
    out=[]
    with sync_playwright() as p:
        exe=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH')
        b=p.chromium.launch(**({'executable_path':exe} if exe else {}))
        version=b.version
        contexts(b,out)
        b.close()
    report={'version':VERSION,'browser':version,'fixture':'one deliberately synthetic position and stub errors',
            'routePrefix':PREFIX,'group':ARGS.group,'contexts':out,'total':sum(len(x['passed']) for x in out),
            'publicSite':bool(ARGS.base),'externalStage2':False}
    ARGS.output.parent.mkdir(parents=True,exist_ok=True)
    ARGS.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(report,ensure_ascii=False))


if __name__=='__main__':main()
