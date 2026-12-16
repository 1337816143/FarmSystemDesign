/** Common Leaflet tools. Drawings are temporary unless explicitly exported. */
import {icon} from './utils.js';
import {atMapView,createMapGeolocation} from './map-geolocation.js';
const labels={
 plus:['放大','Zoom in'],minus:['缩小','Zoom out'],fit:['全图','Reset view'],
 compare:['显示或隐藏资料叠加','Show or hide overlays'],fullscreen:['全屏','Full screen'],
 locate:['我的位置','My location'],box:['框选放大','Box zoom'],draw:['手绘范围','Draw area'],measure:['测距','Measure'],
 finish:['完成','Finish'],remove:['清除绘图','Clear drawings'],save:['导出 GeoJSON','Export GeoJSON'],
 imagery:['在线底图','Online basemap'],close:['关闭','Close'],wheel:['滚轮缩放','Wheel zoom'],
 'locate-confirm':['在在线底图显示','Show on online map'],'locate-cancel':['暂不移动','Keep current view'],
 apply:['载入在线图层','Load online layer'],reset:['关闭在线图层','Remove online layer'],global:['全球 Sentinel-2 2025 · 10 m','Global Sentinel-2 2025 · 10 m'],osm:['OSM 底图','OSM map']
};
export const OSM_TILE_URL='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ONLINE=Object.freeze({key:'osm',kind:'xyz',endpoint:OSM_TILE_URL,maxNativeZoom:19,
 attribution:'OpenStreetMap',credit:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'});
const osmMessages={
 loading:['正在载入 OSM 街道底图…','Loading OpenStreetMap street map…'],
 ready:['正在显示 OSM 街道底图。再次点击「OSM 底图」可恢复原地图。','Showing OpenStreetMap. Select OSM map again to restore the previous map.'],
 partial:['部分 OSM 瓦片未载入。可关闭底图后重新打开。','Some OSM tiles did not load. Turn OSM map off and on to retry.'],
 failed:['OSM 未能载入，已恢复原图层。可点击「OSM 底图」重试。','OSM did not load. The previous layer was restored. Select OSM map to retry.'],
 offline:['OSM 需要联网，当前使用原图层。恢复网络后可重试。','OSM requires a network connection. The previous layer remains available. Reconnect and try again.']
};
const zoomMark={plus:'+',minus:'−',compare:icon('layers'),fullscreen:icon('expand')};
const gpsGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.7" fill="currentColor" stroke="none"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>';
const osmGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5 9 3l6 2.5L21 3v15l-6 2.5L9 18l-6 2.5v-15Zm6-2.5v15m6-12.5v15"/></svg>';
const fitGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="7" y="8" width="10" height="8" rx="1"/><path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4"/></svg>';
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
// Track only the visible viewport. Browser caching follows the provider's HTTP headers;
// the public tiles never enter the application's service-worker or offline bundle.
export function watchOsmViewport(layer,container,report,{wait=12000,events=globalThis,schedule=setTimeout,cancel=clearTimeout}={}){
 let handle=null,generation=0,errors=0,ended=false;
 function stopTimer(){if(handle!==null){cancel(handle);handle=null;}}
 function visible(){
  const b=container.getBoundingClientRect();
  return Array.from(layer.getContainer()?.querySelectorAll('img.leaflet-tile-loaded')||[]).some(img=>{
   if(!img.complete||img.naturalWidth===0)return false;
   const r=img.getBoundingClientRect();return r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom;
  });
 }
 function finish(epoch,expired=false){
  if(ended||epoch!==generation)return;
  stopTimer();
  report(visible()?(errors||expired?'partial':'ready'):'failed');
 }
 function loading(){
  if(ended)return;
  const epoch=++generation;errors=0;stopTimer();
  report('loading');handle=schedule(()=>finish(epoch,true),wait);
 }
 function failedTile(){errors+=1;}
 // Do not remove the layer inside Leaflet's tile-ready event dispatch.
 function loaded(){
  const epoch=generation;stopTimer();handle=schedule(()=>finish(epoch),0);
 }
 function offline(){if(!ended)report('offline');}
 layer.on('loading',loading);layer.on('tileerror',failedTile);layer.on('load',loaded);
 events.addEventListener('offline',offline);loading();
 return ()=>{
  ended=true;stopTimer();events.removeEventListener('offline',offline);
  layer.off('loading',loading);layer.off('tileerror',failedTile);layer.off('load',loaded);
 };
}
export function mountMapTools(L,map,{language='zh',fit,onResetView=()=>{},compare,fullHost=map.getContainer(),wheel=true,onOnline=()=>{},
 locationTileNotice=()=>[],locationInCoverage=()=>true}={}){
 const t=(zh,en)=>language==='en'?en:language==='both'?zh+' / '+en:zh;
 const name=k=>t(...labels[k]);
 const container=map.getContainer();
 map.createPane('shared-online-basemap').style.zIndex='415';
 map.createPane('shared-map-drawings').style.zIndex='640';
 const locationPane=map.createPane('shared-map-location');locationPane.style.zIndex='650';locationPane.style.pointerEvents='none';
 const host=document.createElement('div');host.className='shared-map-tools';host.dataset.i18nSkip='';
 const buttons=new Map(),marks=L.featureGroup().addTo(map);
 const state={mode:null,points:[],features:[],preview:null,start:null,ignoreUntil:0,drag:false,layer:null,disposed:false};
 let locationPoint=null,accuracyRing=null;
 const toolControl=L.control({position:'topright'});toolControl.onAdd=()=>host;toolControl.addTo(map);
 L.DomEvent.disableClickPropagation(host);L.DomEvent.disableScrollPropagation(host);
 const top=document.createElement('div');top.className='map-control-stack';
 const task=document.createElement('div');task.className='map-control-stack map-control-task';
 const make=(id,parent,contents)=>{const b=document.createElement('button');b.type='button';b.dataset.map=id;
  b.title=name(id);b.setAttribute('aria-label',name(id));if(contents)b.innerHTML=contents;else b.textContent=name(id);
  buttons.set(id,b);parent.append(b);return b;};
 ['plus','minus','compare','fullscreen'].forEach(k=>{if(k!=='compare'||compare)make(k,top,zoomMark[k]);});
 const symbols={box:'⊡',draw:'⬠',measure:'↔',imagery:'▧',wheel:'⇅'};
 for(const k of ['box','draw','measure','imagery','wheel'])make(k,task,symbols[k]);
 const navigation=document.createElement('div');navigation.className='map-viewport-actions';
 const quickBasemap=document.createElement('div');quickBasemap.className='map-quick-basemap';
 function labelledButton(key,parent,glyph){
  const b=make(key,parent,glyph),caption=document.createElement('span');
  caption.textContent=name(key);b.append(caption);return b;
 }
 for(const [key,glyph] of [['fit',fitGlyph],['locate',gpsGlyph]])labelledButton(key,navigation,glyph);
 const osmButton=labelledButton('osm',quickBasemap,osmGlyph);
 osmButton.setAttribute('aria-pressed','false');osmButton.dataset.state='idle';
 const feedback=document.createElement('div');feedback.className='map-location-feedback';feedback.hidden=true;
 const locationText=document.createElement('output');locationText.dataset.mapLocationStatus='';locationText.setAttribute('aria-live','polite');
 const consent=document.createElement('div');consent.className='map-tool-buttons';consent.hidden=true;
 make('locate-confirm',consent);make('locate-cancel',consent);
 feedback.append(locationText,consent);
 host.append(quickBasemap,top,task,navigation,feedback);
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
 make('global',presets);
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
 let credit='',originalView=null,onlineKey=null,stopOsm=null;const initialMin=map.getMinZoom(),initialMax=map.getMaxZoom();
 function osmStatus(phase,announce=true){
  osmButton.dataset.state=phase;
  osmButton.setAttribute('aria-pressed',String(onlineKey==='osm'));
  osmButton.setAttribute('aria-busy',String(phase==='loading'));
  osmButton.title=phase==='idle'?name('osm'):t(...osmMessages[phase]);
  if(announce&&phase!=='idle')say(...osmMessages[phase]);
 }
 function clearOnline(announce=true){
  if(!state.layer)return;
  const leavingPrivate=locationFlow.isPrivateView();
  if(leavingPrivate)locationFlow.cancelPending();
  stopOsm?.();stopOsm=null;
  map.removeLayer(state.layer);state.layer=null;onlineKey=null;osmStatus('idle',false);
  if(credit&&map.attributionControl)map.attributionControl.removeAttribution(credit);
  credit='';container.classList.remove('map-online-active','map-osm-active');map.setMinZoom(initialMin);map.setMaxZoom(initialMax);
  // The old viewport was recorded before the online layer was loaded and is never
  // personal. Restore it synchronously before an underlying provider can resume.
  const previous=originalView;originalView=null;
  let restored=false;
  if(previous){
   try{
    map.stop();map.setView(previous.center,previous.zoom,{animate:false,reset:true});
    restored=atMapView(map,previous.center,previous.zoom);
   }catch{/* A previously indexed viewport still needs a successful restoration. */}
  }
  if(leavingPrivate){
   if(restored)locationFlow.clear();else paintLocation('reset-unavailable');
  }
  onOnline(false);
  if(announce)say('已恢复原专题与视窗。','Restored the original layer and viewport.');
 }
 function submit(e){
  e.preventDefault();
  let v;
  try{v=parseOnlineLayer(Object.fromEntries(new FormData(online)));}catch{
   say('请输入授权的公开 HTTPS 瓦片地址、署名和原生最高缩放。XYZ 需含 z/x/y 占位；WMS 需图层名。不要填密钥。','Enter an authorized public HTTPS tile URL, credit and maximum source zoom. Provide XYZ placeholders or WMS layers. Do not enter keys.');return;}
  if(/(?:^|\.)tile\.openstreetmap\.org$/i.test(new URL(v.endpoint).hostname)){toggleOsm();return;}
  showOnline(v);
 }
 const presetsData={
   global:{kind:'xyz',endpoint:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg',maxNativeZoom:14,
    attribution:'EOxCloudless 2025 · Sentinel-2 10 m',
    credit:'<a href="https://cloudless.eox.at/" target="_blank" rel="noopener noreferrer">EOxCloudless</a> by <a href="https://eox.at/" target="_blank" rel="noopener noreferrer">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2025) · <a href="https://cloudless.eox.at/license-non-commercial" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a>'}
 };
 function toggleOsm(){
  if(onlineKey==='osm'){clearOnline();return;}
  if(globalThis.navigator?.onLine===false){osmStatus('offline');return;}
  showOnline(OSM_ONLINE);
 }
 function showOnline(v){
  if(!allowLocationSources(null))return;
  if(state.layer){
    stopOsm?.();stopOsm=null;
    map.removeLayer(state.layer);
    if(credit&&map.attributionControl)map.attributionControl.removeAttribution(credit);
  }else{
    originalView={center:map.getCenter(),zoom:map.getZoom()};
    onOnline(true);
  }
  onlineKey=v.key||null;container.classList.add('map-online-active');
  const osm=onlineKey==='osm';
  container.classList.toggle('map-osm-active',osm);
  if(!osm)osmStatus('idle',false);
  credit=v.credit||v.attribution;
  const options={pane:'shared-online-basemap',opacity:1,maxZoom:23,maxNativeZoom:v.maxNativeZoom,keepBuffer:osm?0:1};
  if(osm)Object.assign(options,{referrerPolicy:'strict-origin-when-cross-origin',updateWhenIdle:true});
  state.layer=v.kind==='wms'?L.tileLayer.wms(v.endpoint,{...options,layers:v.layers,format:'image/png',version:'1.1.1'}):L.tileLayer(v.endpoint,options);
  if(map.attributionControl) map.attributionControl.addAttribution(credit);
  map.setMinZoom(2);map.setMaxZoom(23);
  const layer=state.layer;let shown=false;
  if(osm){
   stopOsm=watchOsmViewport(layer,container,(phase)=>{
    if(state.disposed||state.layer!==layer)return;
    if(phase==='failed'||phase==='offline')clearOnline(false);
    osmStatus(phase);
   });
  }else{
   layer.on('tileload',()=>{if(!shown&&state.layer===layer){shown=true;say('在线底图 · '+v.attribution+'；原专题暂时隐藏。','Online basemap · '+v.attribution+'; original thematic layer hidden.');}});
   layer.on('tileerror',()=>{if(!shown&&state.layer===layer)say('当前位置瓦片不可用。检查覆盖、地址或服务许可。','No tiles at this viewport. Check coverage, address and service access.');});
   say('正在载入在线底图 · '+v.attribution+'；原专题暂时隐藏。','Loading online basemap · '+v.attribution+'; original thematic layer hidden.');
  }
  online.hidden=true;
  layer.addTo(map);
 }
 online.addEventListener('submit',submit);
 const locationMessages={
  insecure:['定位需要 HTTPS 安全连接。','Location requires a secure HTTPS connection.'],
  unavailable:['无法取得位置。请检查设备的定位服务。','Location unavailable. Check your device location services.'],
  denied:['未获定位权限。请在浏览器的网站设置中允许定位后重试。','Location permission was not granted. Check this site’s permissions in your browser.'],
  timeout:['定位超时，地图没有移动。请重试。','Location timed out. The map did not move. Try again.'],
  invalid:['浏览器返回的位置无效，地图没有移动。','The browser returned an invalid position. The map did not move.'],
  projection:['位置在此地图的投影范围外，地图没有移动。','This position is outside the map projection. The map did not move.'],
  pending:['正在获取浏览器位置…','Getting your browser location…'],
  expired:['确认已过期，地图没有移动。可重新定位。','Confirmation expired. The map did not move. Request your location again.'],
  cancelled:['地图保持在原来的视图。','The map stayed at the current view.'],
  'layer-locked':['为避免把位置发给其他服务，请先点「全图」，再选择新在线图层。','To keep your location private, select Reset view before switching to another online layer.'],
  'reset-unavailable':['未能返回默认范围，当前位置仍受保护。','Could not reset the map. Your location remains protected.']
 };
 let outsideLocation=false;
 const locationFlow=createMapGeolocation({
  external:()=>{
   if(state.layer)return [state.layer];
   const hints=locationTileNotice();
   return Array.isArray(hints)?hints.filter(Boolean):[];
  },
  erase:()=>{
   if(locationPoint){map.removeLayer(locationPoint);locationPoint=null;}
   if(accuracyRing){map.removeLayer(accuracyRing);accuracyRing=null;}
  },
  present:({lat,lng,accuracy})=>{
   outsideLocation=!locationInCoverage({lat,lng});
   setMode(null);
   const ll=L.latLng(lat,lng),pane='shared-map-location';
   if(accuracy>0&&accuracy<=20000000)
    accuracyRing=L.circle(ll,{pane,radius:accuracy,color:'#126fcb',weight:2,opacity:.8,fillOpacity:.14,
     interactive:false,className:'map-my-location-accuracy'}).addTo(map);
   locationPoint=L.circleMarker(ll,{pane,radius:8,weight:2.5,color:'#fff',fillColor:'#126fcb',fillOpacity:1,
    interactive:false,className:'map-my-location-marker'}).addTo(map);
   const target=accuracyRing?map.getBoundsZoom(accuracyRing.getBounds(),false,[32,32]):15;
   const zoom=Math.max(map.getMinZoom(),Math.min(Number.isFinite(target)?target:15,15,map.getMaxZoom()));
   map.stop();map.setView(ll,zoom,{animate:false,reset:true});
  },
  paint:paintLocation
 });
 function paintLocation(phase,accuracy){
   const awaiting=phase==='confirm'||phase==='reconfirm';
   feedback.hidden=phase==='idle';consent.hidden=!awaiting;
   locationText.dataset.state=phase;
   buttons.get('locate').setAttribute('aria-busy',String(phase==='pending'));
   if(!awaiting&&phase!=='located'){
    locationText.textContent=phase==='idle'?'':t(...locationMessages[phase]);return;
   }
   const a=accuracy===null?['浏览器未提供精度。','No accuracy estimate was supplied.']:
    ['浏览器估计误差约 '+number(accuracy,'m')+'。','Estimated accuracy: about '+number(accuracy,'m')+'.'];
   if(awaiting)locationText.textContent=t(
    (phase==='reconfirm'?'在线图层已更换，请再次确认。':'已取得位置。')+a[0]+' 移动后，在线图层服务会收到附近视窗的瓦片请求。',
    (phase==='reconfirm'?'The online layer changed. Confirm again. ':'Location obtained. ')+a[1]+' Moving the map sends nearby viewport tile requests to its provider.');
   else locationText.textContent=t(
    '已显示我的位置。'+a[0]+(outsideLocation?' 当前在默认地图范围之外；专题资料只在其覆盖范围内显示。':''),
    'My location is shown. '+a[1]+(outsideLocation?' This is outside the default map extent. Thematic data only appear where available.':''));
 }
 function allowLocationSources(sources,notify=true){
  const allowed=locationFlow.permitsSources(sources);
  if(!allowed&&notify)paintLocation('layer-locked');
  return allowed;
 }
 function resetView(){
  locationFlow.cancelPending();
  let moved=false;
  try{moved=fit?.()===true;}catch{/* Do not unlock the current position on a failed reset. */}
  if(!moved){paintLocation('reset-unavailable');return false;}
  locationFlow.clear();
  onResetView();
  return true;
 }
 function action(e){
  // Leaflet 1.9's touch double-click listener separately watches bubbling native clicks.
  // Stop control clicks here so quickly tapping two different controls cannot zoom the map;
  // leave default button/form actions and all gestures on the map surface alone.
  e.stopPropagation();
  const k=e.target.closest('button[data-map]')?.dataset.map;if(!k||k==='apply')return;
  if(k==='plus')map.zoomIn();if(k==='minus')map.zoomOut();
  if(k==='fit')resetView();
  if(k==='compare'){const on=e.target.closest('button').getAttribute('aria-pressed')!=='true';compare(on);buttons.get(k).setAttribute('aria-pressed',String(on));}
  if(k==='fullscreen'){if(document.fullscreenElement)document.exitFullscreen?.().catch?.(()=>{});else if(fullHost.requestFullscreen)fullHost.requestFullscreen().catch(()=>say('浏览器未允许全屏。','Browser denied full screen.'));else say('此浏览器没有全屏接口。','Full screen is unavailable in this browser.');}
  if(k==='wheel'){const enabled=map.scrollWheelZoom.enabled();if(enabled)map.scrollWheelZoom.disable();else map.scrollWheelZoom.enable();buttons.get(k).setAttribute('aria-pressed',String(!enabled));}
  if(k==='locate'&&e.isTrusted)locationFlow.request();
  if(k==='locate-confirm'&&e.isTrusted)locationFlow.approve();
  if(k==='locate-cancel')locationFlow.decline();
  if(['box','draw','measure'].includes(k)){online.hidden=true;setMode(state.mode===k?null:k);}
  if(k==='finish')finish();
  if(k==='remove'){marks.clearLayers();status.textContent='';state.features=[];setMode(null);}
  if(k==='save'&&state.features.length){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features:state.features},null,2)],{type:'application/geo+json'}));a.href=u;a.download='map-drawings.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
  if(k==='imagery'){const open=online.hidden;setMode(null);online.hidden=!open;tray.hidden=!open&&!state.features.length;if(open){tray.scrollTop=0;buttons.get('global').focus({preventScroll:true});}}
  if(k==='close'){online.hidden=true;tray.hidden=!state.features.length&&!state.layer;buttons.get('imagery').focus({preventScroll:true});}
  if(k==='reset'){clearOnline();online.hidden=true;}
  if(k==='global')showOnline(presetsData.global);
  if(k==='osm')toggleOsm();
  statusReady();
 }
 const escape=e=>{if(e.key==='Escape'){locationFlow.decline();setMode(null);online.hidden=true;tray.hidden=!state.features.length&&!state.layer;}};
 host.addEventListener('click',action);tray.addEventListener('click',action);
 if(wheel)map.scrollWheelZoom.enable();else map.scrollWheelZoom.disable();
 buttons.get('wheel').setAttribute('aria-pressed',String(wheel));
 map.on('click',clicked);
 container.addEventListener('pointerdown',pointerDown);container.addEventListener('pointermove',pointerMove);
 container.addEventListener('pointerup',pointerUp);container.addEventListener('pointercancel',pointerCancel);
 container.addEventListener('keydown',escape);
 // Keep the same geographic center when controls, language or the surrounding layout
 // change the map size. With pan:false Leaflet changes its center by half the size delta.
 const attributionBox=map.attributionControl?.getContainer?.();
 function fitTray(){
  if(state.disposed||!container.isConnected)return;
  const frame=container.getBoundingClientRect(),nav=navigation.getBoundingClientRect();
  const credits=attributionBox?.getBoundingClientRect().height||0;
  // Keep the scrollable bottom form below both labelled navigation controls,
  // including when a rejected new layer leaves the form open.
  const maxHeight=Math.max(0,Math.floor(frame.bottom-nav.bottom-credits-20))+'px';
  if(tray.style.getPropertyValue('--map-tray-room')!==maxHeight)tray.style.setProperty('--map-tray-room',maxHeight);
 }
 const resized=()=>{map.invalidateSize({pan:true,animate:false});fitTray();};
 const ro=new ResizeObserver(resized);ro.observe(container);
 const controlsObserver=new ResizeObserver(fitTray);controlsObserver.observe(navigation);
 if(attributionBox)controlsObserver.observe(attributionBox);
 document.addEventListener('fullscreenchange',resized);
 fitTray();
 showWork();
 return {isActive:()=>state.mode!==null||Date.now()<state.ignoreUntil,hasOnline:()=>!!state.layer,clearOnline,
  resetView,isPrivateView:locationFlow.isPrivateView,allowLocationSources,destroy(){
  state.disposed=true;stopOsm?.();stopOsm=null;locationFlow.clear(true);ro.disconnect();controlsObserver.disconnect();document.removeEventListener('fullscreenchange',resized);map.off('click',clicked);
  for(const [ev,fn] of Object.entries({pointerdown:pointerDown,pointermove:pointerMove,pointerup:pointerUp,pointercancel:pointerCancel,keydown:escape}))container.removeEventListener(ev,fn);
 }};
}
