/** Common Leaflet tools. Drawings are temporary unless explicitly exported. */
import {icon} from './utils.js';
const labels={
 plus:['放大','Zoom in'],minus:['缩小','Zoom out'],fit:['返回当前范围','Fit current area'],
 compare:['显示或隐藏资料叠加','Show or hide overlays'],fullscreen:['全屏','Full screen'],
 locate:['定位','Locate me'],box:['框选放大','Box zoom'],draw:['手绘范围','Draw area'],measure:['测距','Measure'],
 finish:['完成','Finish'],remove:['清除绘图','Clear drawings'],save:['导出 GeoJSON','Export GeoJSON'],
 imagery:['在线底图','Online basemap'],close:['关闭','Close'],wheel:['滚轮缩放','Wheel zoom'],
 apply:['载入在线图层','Load online layer'],reset:['关闭在线图层','Remove online layer'],global:['全球 Sentinel-2 2025 · 10 m','Global Sentinel-2 2025 · 10 m'],street:['OSM 街道底图','OSM street map']
};
const zoomMark={plus:'+',minus:'−',fit:icon('target'),compare:icon('layers'),fullscreen:icon('expand')};
const region=(map,p)=>map.containerPointToLatLng(map.mouseEventToContainerPoint(p));
const isActivePoint=p=>!!p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=85.051129;
const cleanPoint=p=>[Math.round(((((p.lng+180)%360)+360)%360-180)*1e7)/1e7,Math.round(p.lat*1e7)/1e7];
const crossesDateLine=coords=>coords.some((p,i)=>i>0&&Math.abs(p[0]-coords[i-1][0])>180);
function simpleRing(p){
 const orientation=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const on=(a,b,c)=>c[0]>=Math.min(a[0],b[0])&&c[0]<=Math.max(a[0],b[0])&&c[1]>=Math.min(a[1],b[1])&&c[1]<=Math.max(a[1],b[1]);
 const intersects=(a,b,c,d)=>{
  const o1=orientation(a,b,c),o2=orientation(a,b,d),o3=orientation(c,d,a),o4=orientation(c,d,b);
  return ((o1>0&&o2<0||o1<0&&o2>0)&&(o3>0&&o4<0||o3<0&&o4>0))||
   (o1===0&&on(a,b,c))||(o2===0&&on(a,b,d))||(o3===0&&on(c,d,a))||(o4===0&&on(c,d,b));
 };
 if(new Set(p.map(v=>v.join(','))).size!==p.length)return false;
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
  if(j===i+1||(i===0&&j===p.length-1))continue;
  if(intersects(p[i],p[(i+1)%p.length],p[j],p[(j+1)%p.length]))return false;
 }
 return true;
}
const shapeStyle={pane:'shared-map-drawings',color:'#16b6a1',weight:3,fillOpacity:.18,interactive:false};
function areaM2(points){
 const rad=Math.PI/180,R=6371008.8;
 let s=0;
 for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=(((b.lng-a.lng+180)%360+360)%360-180)*rad;
   s+=dx*(Math.sin(a.lat*rad)+Math.sin(b.lat*rad));
 }
 return Math.abs(s)*R*R/2;
}
export function parseOnlineLayer({kind,endpoint,layers,attribution,maxNativeZoom}){
 endpoint=String(endpoint??'').trim(); attribution=String(attribution??'').trim();
 if(!attribution||attribution.length>180||(/[<>&]/).test(attribution))throw Error('Invalid credit');
 if(endpoint.length>512||/[\u0000-\u0020<>"`\\]/.test(endpoint)||!endpoint.startsWith('https://'))throw Error('Invalid URL');
 if(!['xyz','wms'].includes(kind))throw Error('Invalid protocol');
 if(kind==='xyz'){
  if(!['{x}','{y}','{z}'].every(part=>endpoint.includes(part))||/[{}]/.test(endpoint.replace(/\{[xyz]\}/g,'')))throw Error('Invalid XYZ coordinates');
 }else if(/[{}]/.test(endpoint)||!/^[-_a-zA-Z0-9.:, ]{1,200}$/.test(String(layers??'').trim()))throw Error('Invalid WMS layers');
 const u=new URL(endpoint.replace(/\{[xyz]\}/g,'0'));
 // This public viewer never accepts or persists signed URLs, credentials or query tokens.
 if(u.username||u.password||u.hash||u.search||/^(localhost|.*\.localhost|.*\.local|\[.*\]|\d+\.\d+\.\d+\.\d+)$/i.test(u.hostname))throw Error('Only public HTTPS URLs without credentials or query strings');
 const z=Number(maxNativeZoom);
 if(!Number.isInteger(z)||z<1||z>23)throw Error('Invalid maximum source zoom');
 return {kind,endpoint,layers:String(layers??'').trim(),attribution,maxNativeZoom:z};
}
export function mountMapTools(L,map,{language='zh',fit,compare,fullHost=map.getContainer(),wheel=true,onOnline=()=>{},locationTileNotice=()=>false}={}){
 const t=(zh,en)=>language==='en'?en:language==='both'?zh+' / '+en:zh;
 const name=k=>t(...labels[k]);
 const container=map.getContainer();
 map.createPane('shared-online-basemap').style.zIndex='415';
 map.createPane('shared-map-drawings').style.zIndex='640';
 const host=document.createElement('div');host.className='shared-map-tools';host.dataset.i18nSkip='';
 const buttons=new Map(),marks=L.featureGroup().addTo(map);
 const state={mode:null,points:[],features:[],preview:null,start:null,ignoreUntil:0,drag:false,layer:null,disposed:false,locateId:0};
 let geo=null,armedUntil=0;
 const toolControl=L.control({position:'topright'});toolControl.onAdd=()=>host;toolControl.addTo(map);
 L.DomEvent.disableClickPropagation(host);L.DomEvent.disableScrollPropagation(host);
 const top=document.createElement('div');top.className='map-control-stack';
 const task=document.createElement('div');task.className='map-control-stack map-control-task';
 const make=(id,parent,contents)=>{const b=document.createElement('button');b.type='button';b.dataset.map=id;
  b.title=name(id);b.setAttribute('aria-label',name(id));if(contents)b.innerHTML=contents;else b.textContent=name(id);
  buttons.set(id,b);parent.append(b);return b;};
 ['plus','minus','fit','compare','fullscreen'].forEach(k=>{if(k!=='compare'||compare)make(k,top,zoomMark[k]);});
 const symbols={locate:'◎',box:'⊡',draw:'⬠',measure:'↔',imagery:'▧',wheel:'⇅'};
 for(const k of ['locate','box','draw','measure','imagery','wheel'])make(k,task,symbols[k]);
 host.append(top,task);
 const panel=L.control({position:'bottomright'});
 const tray=document.createElement('div');tray.className='map-tool-tray';tray.dataset.i18nSkip='';
 panel.onAdd=()=>tray;panel.addTo(map);L.DomEvent.disableClickPropagation(tray);L.DomEvent.disableScrollPropagation(tray);
 const status=document.createElement('output');status.setAttribute('aria-live','polite');status.dataset.mapStatus='';
 const work=document.createElement('div');work.className='map-tool-buttons';
 ['finish','remove','save'].forEach(k=>make(k,work));
 tray.append(status,work);tray.hidden=true;
 const online=document.createElement('form');online.hidden=true;online.className='map-online-form';
 const makeField=(kind,id,title)=>{const l=document.createElement('label');l.textContent=title;const field=document.createElement(kind);field.name=id;l.append(field);online.append(l);return field;};
 const kind=makeField('select','kind',t('协议','Protocol'));
 for(const k of ['xyz','wms'])kind.add(new Option(k.toUpperCase(),k));
 const endpoint=makeField('input','endpoint',t('授权的 HTTPS 地址','Licensed HTTPS service URL'));endpoint.placeholder='https://…/{z}/{x}/{y}.png';endpoint.autocomplete='off';endpoint.required=true;
 const layers=makeField('input','layers',t('WMS 图层名','WMS layer names'));layers.parentElement.hidden=true;
 kind.onchange=()=>{const w=kind.value==='wms';layers.parentElement.hidden=!w;layers.required=w;endpoint.placeholder=w?'https://…/wms':'https://…/{z}/{x}/{y}.png';};
 const attribution=makeField('input','attribution',t('署名及分辨率/日期（如已知）','Credit and resolution/date (if known)'));attribution.maxLength=180;attribution.required=true;
 const max=makeField('input','maxNativeZoom',t('服务原生最高缩放','Highest source zoom'));max.type='number';max.min=1;max.max=23;max.value=19;max.required=true;
 const note=document.createElement('small');note.textContent=t('仅载入屏幕内瓦片，不限海南范围；服务方会收到视窗请求。URL不保存，影像不进入模型或离线包。真实分辨率/成像时间取决于数据，不能用放大级别代替。','Loads only visible tiles wherever the provider has coverage. The provider receives viewport tile requests. URLs are not saved; images are not used by models or the offline bundle. Zoom alone is not source resolution or acquisition date.');
 const onActions=document.createElement('div');onActions.className='map-tool-buttons';
 const load=make('apply',onActions);load.type='submit';make('reset',onActions);make('close',onActions);
 const presets=document.createElement('div');presets.className='map-tool-buttons map-source-presets';
 make('global',presets);make('street',presets);
 const higher=document.createElement('a');
 higher.href='https://www.arcgis.com/apps/mapviewer/index.html?webmap=c03a526d94704bfb839445e80de95495&center=109.16,18.35&level=18';
 higher.target='_blank';higher.rel='noopener noreferrer';higher.textContent=t('到 Esri 查看高分影像（崖州示例）','View higher-resolution imagery at Esri (Yazhou)');
 presets.append(higher);online.prepend(presets);
 online.append(note,onActions);tray.append(online);
 function say(zh,en){tray.hidden=false;status.textContent=t(zh,en);}
 function showWork(){buttons.get('finish').hidden=!['measure','draw'].includes(state.mode);buttons.get('finish').disabled=state.points.length<(state.mode==='draw'?3:2);
  buttons.get('remove').hidden=!state.mode&&!state.features.length;buttons.get('save').hidden=!state.features.length;}
 function setMode(mode){
  if(state.preview){marks.removeLayer(state.preview);state.preview=null;}
  if(state.drag){map.dragging.enable();state.drag=false;}
  state.mode=mode;state.points=[];state.start=null;
  for(const k of ['box','draw','measure'])buttons.get(k).setAttribute('aria-pressed',String(k===mode));
  container.classList.toggle('map-tool-drafting',Boolean(mode));
  if(mode==='box'&&map.dragging.enabled()){map.dragging.disable();state.drag=true;}
  if(mode==='box')say('拖出矩形放大，也可点两个对角。','Drag a box to zoom, or click two corners.');
  if(mode==='draw')say('依次点出边界转折点，然后点完成。','Click boundary vertices, then Finish.');
  if(mode==='measure')say('依次点击测距节点，然后点完成。','Click points along the line, then Finish.');
  if(!mode&&!state.features.length&&online.hidden){tray.hidden=true;status.textContent='';}
  showWork();
 }
 function length(points){return points.reduce((sum,p,i)=>sum+(i?map.distance(points[i-1],p):0),0);}
 const number=(n,units)=>new Intl.NumberFormat(language==='en'?'en':'zh-CN',{maximumFractionDigits:2}).format(n)+' '+units;
 const lengthLabel=points=>{const n=length(points);return n>=1000?number(n/1000,'km'):number(n,'m');};
 function preview(){
  if(state.preview)marks.removeLayer(state.preview);
  const p=state.points;
  if(!p.length)return;
  state.preview=p.length===1?L.circleMarker(p[0],{...shapeStyle,radius:4}):state.mode==='draw'&&p.length>2?L.polygon(p,shapeStyle):L.polyline(p,shapeStyle);
  state.preview.addTo(marks);
  if(state.mode==='measure'&&p.length>=2)say('累计 '+lengthLabel(p),'Total '+lengthLabel(p));
  if(state.mode==='draw'&&p.length>=3){const a=number(areaM2(p)/1e4,'ha');say('绘区约 '+a,'Approximate area '+a);}
  showWork();
 }
 function finish(){
  const draw=state.mode==='draw',p=[...state.points];
  if(p.length<(draw?3:2))return;
  const coords=p.map(cleanPoint);
  if(draw&&(!simpleRing(coords)||areaM2(p)<.01)){
   say('范围需有面积且边界不能交叉。','The area must be nonzero and the boundary must not cross itself.');return;
  }
  if(crossesDateLine(draw?[...coords,coords[0]]:coords)){
   say('跨 180° 经线的图形请分两段绘制后导出。','Split drawings at the antimeridian before exporting.');return;
  }
  if(!draw&&length(p)<=0)return;
  const value=draw?areaM2(p)/1e4:length(p);
  const f={type:'Feature',properties:{kind:draw?'map-drawing':'distance',value:Math.round(value*100)/100,unit:draw?'ha':'m',use:'exploratory-not-a-legal-boundary'},geometry:draw?{type:'Polygon',coordinates:[[...coords,coords[0]]]}:{type:'LineString',coordinates:coords}};
  state.features.push(f);
  if(draw)L.polygon(p,shapeStyle).addTo(marks);else L.polyline(p,shapeStyle).addTo(marks);
  setMode(null);
  if(draw){const a=number(value,'ha');say('绘区约 '+a+'，非实测地界。','Approximate area '+a+'; not a surveyed boundary.');}
  else say('全线 '+lengthLabel(p),'Total line '+lengthLabel(p));
 }
 function addCorner(ll){
  if(!isActivePoint(ll))return;
  if(!state.start){state.start=ll;return;}
  const first=state.start;
  const b=L.latLngBounds(first,ll);
  if(map.distance(first,ll)<1){state.start=null;return;}
  state.ignoreUntil=Date.now()+350;
  const corners=[b.getSouthWest(),b.getSouthEast(),b.getNorthEast(),b.getNorthWest(),b.getSouthWest()];
  if(b.getNorth()-b.getSouth()<1e-7||b.getEast()-b.getWest()<1e-7){state.start=null;return;}
  const coordinates=corners.map(cleanPoint);
  if(crossesDateLine(coordinates)){
   setMode(null);map.fitBounds(b,{padding:[14,14],animate:false});
   say('已放大；跨 180° 经线的选区请分开框选后导出。','Zoomed; split extents at the antimeridian for export.');return;
  }
  state.features.push({type:'Feature',properties:{kind:'selected-extent',use:'search-area-not-a-legal-boundary'},
   geometry:{type:'Polygon',coordinates:[coordinates]}});
  L.rectangle(b,{...shapeStyle,fillOpacity:0,weight:1.6,dashArray:'6 4'}).addTo(marks);
  setMode(null);map.fitBounds(b,{padding:[14,14],animate:false});
  say('已放大到所框范围，可导出选区。','Zoomed to the selected box; the extent can be exported.');
 }
 const isControl=e=>e.target instanceof Element&&!!e.target.closest('.leaflet-control');
 function pointerDown(e){
  if(state.mode!=='box'||e.button!==0||isControl(e)||e.pointerType==='touch')return;
  state.down=region(map,e);state.x=e.clientX;state.y=e.clientY;
  if(container.setPointerCapture)try{container.setPointerCapture(e.pointerId);}catch{}
 }
 function pointerMove(e){
  if(!state.down||state.mode!=='box'||Math.hypot(e.clientX-state.x,e.clientY-state.y)<4)return;
  if(state.preview)marks.removeLayer(state.preview);
  state.preview=L.rectangle(L.latLngBounds(state.down,region(map,e)),shapeStyle).addTo(marks);
 }
 function pointerUp(e){
  if(!state.down)return;const start=state.down;state.down=null;
  if(container.hasPointerCapture?.(e.pointerId))container.releasePointerCapture(e.pointerId);
  if(state.mode!=='box'||Math.hypot(e.clientX-state.x,e.clientY-state.y)<4)return;
  state.ignoreUntil=Date.now()+400;state.start=start;addCorner(region(map,e));
 }
 function pointerCancel(){state.down=null;if(state.mode==='box'&&state.preview){marks.removeLayer(state.preview);state.preview=null;}}
 function clicked(e){
  if(Date.now()<state.ignoreUntil)return;
  if(state.mode==='box'){addCorner(e.latlng);return;}
  if(!['draw','measure'].includes(state.mode)||!isActivePoint(e.latlng)||state.points.length>=500)return;
  if(state.points.length&&map.distance(state.points.at(-1),e.latlng)<.1)return;
  state.points.push(e.latlng);preview();
 }
 function statusReady(){if(state.disposed)return;showWork();}
 let credit='',originalView=null;const initialMin=map.getMinZoom(),initialMax=map.getMaxZoom();
 function clearOnline(){
  if(!state.layer)return;
  map.removeLayer(state.layer);state.layer=null;
  if(credit&&map.attributionControl)map.attributionControl.removeAttribution(credit);
  credit='';container.classList.remove('map-online-active');map.setMinZoom(initialMin);map.setMaxZoom(initialMax);
  if(originalView)map.setView(originalView.center,originalView.zoom,{animate:false});
  originalView=null;
  onOnline(false);
  say('已恢复原专题与视窗。','Restored the original layer and viewport.');
 }
 function submit(e){
  e.preventDefault();
  let v;
  try{v=parseOnlineLayer(Object.fromEntries(new FormData(online)));}catch{
   say('请输入授权的公开 HTTPS 瓦片地址、署名和原生最高缩放。XYZ 需含 z/x/y 占位；WMS 需图层名。不要填密钥。','Enter an authorized public HTTPS tile URL, credit and maximum source zoom. Provide XYZ placeholders or WMS layers. Do not enter keys.');return;}
  showOnline(v);
 }
 const presetsData={
   global:{kind:'xyz',endpoint:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg',maxNativeZoom:14,
    attribution:'EOxCloudless 2025 · Sentinel-2 10 m',
    credit:'<a href="https://cloudless.eox.at/" target="_blank" rel="noopener noreferrer">EOxCloudless</a> by <a href="https://eox.at/" target="_blank" rel="noopener noreferrer">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2025) · <a href="https://cloudless.eox.at/license-non-commercial" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>'},
   street:{kind:'xyz',endpoint:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',maxNativeZoom:19,
    attribution:'OpenStreetMap · ODbL',
    credit:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'}
 };
 function showOnline(v){
  if(state.layer){
    map.removeLayer(state.layer);
    if(credit&&map.attributionControl)map.attributionControl.removeAttribution(credit);
  }else{
    originalView={center:map.getCenter(),zoom:map.getZoom()};
    onOnline(true);
  }
  credit=v.credit||v.attribution;container.classList.add('map-online-active');
  const options={pane:'shared-online-basemap',opacity:1,maxZoom:23,maxNativeZoom:v.maxNativeZoom,keepBuffer:1};
  state.layer=v.kind==='wms'?L.tileLayer.wms(v.endpoint,{...options,layers:v.layers,format:'image/png',version:'1.1.1'}):L.tileLayer(v.endpoint,options);
  if(map.attributionControl) map.attributionControl.addAttribution(credit);
  map.setMinZoom(2);map.setMaxZoom(23);
  const layer=state.layer;let shown=false;
  layer.on('tileload',()=>{if(!shown&&state.layer===layer){shown=true;say('在线底图 · '+v.attribution+'；原专题暂时隐藏。','Online basemap · '+v.attribution+'; original thematic layer hidden.');}});
  layer.on('tileerror',()=>{if(!shown&&state.layer===layer)say('当前位置瓦片不可用。检查覆盖、地址或服务许可。','No tiles at this viewport. Check coverage, address and service access.');});
  layer.addTo(map);
  say('正在载入在线底图 · '+v.attribution+'；原专题暂时隐藏。','Loading online basemap · '+v.attribution+'; original thematic layer hidden.');
  online.hidden=true;
 }
 online.addEventListener('submit',submit);
 function locate(){
  if(!navigator.geolocation){say('此浏览器不能定位。','Geolocation unavailable.');return;}
  const id=++state.locateId;
  say('等待浏览器定位授权。','Waiting for browser location permission.');
  navigator.geolocation.getCurrentPosition(p=>{
   if(state.disposed||id!==state.locateId)return;
   const ll=L.latLng(p.coords.latitude,p.coords.longitude);
   if(!isActivePoint(ll)){say('当前位置在地图可显示范围外。','Location is outside the map projection.');return;}
   if(geo)map.removeLayer(geo);
   geo=L.circleMarker(ll,{pane:'shared-map-drawings',radius:7,weight:2,color:'#fff',fillColor:'#2494ff',fillOpacity:1,interactive:false}).addTo(map);
   map.setView(ll,Math.min(15,map.getMaxZoom()),{animate:false});
   say('已定位，设备估计误差 ±'+Math.round(p.coords.accuracy)+' m。','Located, device accuracy ±'+Math.round(p.coords.accuracy)+' m.');
  },()=>{if(!state.disposed&&id===state.locateId)say('未获得位置：权限未开启或定位失败。','Location unavailable or permission denied.');},{enableHighAccuracy:false,maximumAge:30000,timeout:12000});
 }
 function action(e){
  const k=e.target.closest('button[data-map]')?.dataset.map;if(!k||k==='apply')return;
  if(k==='plus')map.zoomIn();if(k==='minus')map.zoomOut();if(k==='fit')fit?.();
  if(k==='compare'){const on=e.target.closest('button').getAttribute('aria-pressed')!=='true';compare(on);buttons.get(k).setAttribute('aria-pressed',String(on));}
  if(k==='fullscreen'){if(document.fullscreenElement)document.exitFullscreen?.().catch?.(()=>{});else if(fullHost.requestFullscreen)fullHost.requestFullscreen().catch(()=>say('浏览器未允许全屏。','Browser denied full screen.'));else say('此浏览器没有全屏接口。','Full screen is unavailable in this browser.');}
  if(k==='wheel'){const enabled=map.scrollWheelZoom.enabled();if(enabled)map.scrollWheelZoom.disable();else map.scrollWheelZoom.enable();buttons.get(k).setAttribute('aria-pressed',String(!enabled));}
  if(k==='locate'){
   setMode(null);clearOnline();
   if(locationTileNotice()&&Date.now()>armedUntil){
    armedUntil=Date.now()+15000;
    say('定位会让当前在线专题收到附近瓦片请求。如愿意，15 秒内再点定位。','The current online layer will receive tile requests around your location. Select Locate again within 15 seconds to continue.');
   }else{armedUntil=0;locate();}
  }
  if(['box','draw','measure'].includes(k)){online.hidden=true;setMode(state.mode===k?null:k);}
  if(k==='finish')finish();
  if(k==='remove'){marks.clearLayers();status.textContent='';state.features=[];setMode(null);}
  if(k==='save'&&state.features.length){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features:state.features},null,2)],{type:'application/geo+json'}));a.href=u;a.download='map-drawings.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  if(k==='imagery'){const open=online.hidden;setMode(null);online.hidden=!open;tray.hidden=!open&&!state.features.length;if(open){tray.scrollTop=0;buttons.get('global').focus({preventScroll:true});}}
  if(k==='close'){online.hidden=true;tray.hidden=!state.features.length&&!state.layer;buttons.get('imagery').focus();}
  if(k==='reset'){clearOnline();online.hidden=true;}
  if(k==='global'||k==='street')showOnline(presetsData[k]);
  statusReady();
 }
 const escape=e=>{if(e.key==='Escape'){setMode(null);online.hidden=true;tray.hidden=!state.features.length&&!state.layer;}};
 host.addEventListener('click',action);tray.addEventListener('click',action);
 if(wheel)map.scrollWheelZoom.enable();else map.scrollWheelZoom.disable();
 buttons.get('wheel').setAttribute('aria-pressed',String(wheel));
 map.on('click',clicked);
 container.addEventListener('pointerdown',pointerDown);container.addEventListener('pointermove',pointerMove);
 container.addEventListener('pointerup',pointerUp);container.addEventListener('pointercancel',pointerCancel);
 container.addEventListener('keydown',escape);
 const resized=()=>map.invalidateSize({pan:false});const ro=new ResizeObserver(resized);ro.observe(container);
 document.addEventListener('fullscreenchange',resized);
 showWork();
 return {isActive:()=>state.mode!==null||Date.now()<state.ignoreUntil,hasOnline:()=>!!state.layer,clearOnline,destroy(){
  state.disposed=true;ro.disconnect();document.removeEventListener('fullscreenchange',resized);map.off('click',clicked);
  for(const [ev,fn] of Object.entries({pointerdown:pointerDown,pointermove:pointerMove,pointerup:pointerUp,pointercancel:pointerCancel,keydown:escape}))container.removeEventListener(ev,fn);
 }};
}
