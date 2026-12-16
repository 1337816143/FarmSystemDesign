import {mountMapTools} from './map-tools.js';
import {fitKnownMapBounds,validMapBounds} from './map-geolocation.js';
import {regionalLayer} from './regional-atlas-layers.js';
/** Local Leaflet engine, georeferenced historical imagery and untouched source polygons. */
import {CROPS,centroid} from './data.js';
import {createLandcoverLayer} from './landcover-layer.js';
import {esc,fmt,icon} from './utils.js';
export function project([lon,lat],z){const n=256*2**z,s=Math.sin(lat*Math.PI/180);return [(lon+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n];}
export function unproject([x,y],z){const n=256*2**z;return [x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI];}
const palette=['#82c9b0','#e4bd7a','#97bad0','#b7a0cb','#a9bf86','#e0a49a'];
const ll=p=>[p[1],p[0]];
const hasCaseExternalTiles=type=>type==='osm'||type==='regional';
export class FarmMap{
 constructor(el,options){
  this.el=el;this.o=options;this.layers={};this.plotLayers={};this.hidden=false;
  if(!globalThis.L){el.innerHTML='<div class="empty">地图引擎未加载，请刷新；未用虚构地图替代。</div>';return;}
  const L=globalThis.L;this.L=L;
  el.innerHTML='<div class="leaflet-host"></div><div class="map-location"><span class="map-dot"></span><div><b>YAZHOU · HAINAN</b><small>空间证据窗口 / 非已确认研究区</small></div></div><div class="map-north" aria-label="地图正北向上"><span>N</span>↑</div><div class="map-coordinate">WGS84 · EPSG:4326</div><div class="map-mini-legend"><span><i></i>公开预测边界 · 未地面核验</span><span><i class="sel"></i>选中单元</span></div>';
  const m=this.map=L.map(el.querySelector('.leaflet-host'),{zoomControl:false,attributionControl:true,scrollWheelZoom:false,zoomSnap:.25,zoomDelta:.5,minZoom:6,maxZoom:18,preferCanvas:false,fadeAnimation:true,zoomAnimation:true});
  m.attributionControl.setPrefix(false);
  m.attributionControl.addAttribution('<a href="https://source.coop/ftw/global-data" target="_blank" rel="noreferrer">FTW/PRUE · CC-BY-4.0</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap · ODbL</a>');
  m.createPane('imagery');m.getPane('imagery').style.zIndex=210;
  m.createPane('context');m.getPane('context').style.zIndex=240;
  m.createPane('source');m.getPane('source').style.zIndex=300;
  m.createPane('parcels');m.getPane('parcels').style.zIndex=450;
  m.getPane('imagery').style.pointerEvents='none';m.getPane('context').style.pointerEvents='none';
  this.plotGroup=L.featureGroup().addTo(m);this.connectionGroup=L.featureGroup().addTo(m);
  this.setBasemap(options.basemap||'satellite');
  this.setSourceLayers();
  this.setDataMode(options.dataMode || 'prediction');
  if(options.dataMode&&options.dataMode!=='prediction'){const note=document.createElement('small');note.textContent='10 m 原生；17/18级仅放大';this.el.querySelector('.map-mini-legend').append(note);}
  const selected=new Set(options.selectedIds),owners=options.data.farms.map(f=>f.id);
  for(const p of options.data.plots){
    const active=selected.has(p.farmId),crop=CROPS[options.allocation?.[p.id]||p.crop];
    const color=options.theme==='activity'?crop.color:options.theme==='owner'?palette[owners.indexOf(p.farmId)%palette.length]:options.theme==='area'?(p.areaHa<.3?'#bdd9cc':p.areaHa<1?'#88c6ad':'#4ca481'):'#a5e5c7';
    const layer=L.geoJSON({type:'Feature',geometry:p.geometry,properties:{id:p.id}},{pane:'parcels',style:{color,weight:active?1.3:.7,opacity:active?.92:.20,fillColor:color,fillOpacity:active?(options.opacity??.12):.01,className:'parcel',lineJoin:'round'}}).addTo(this.plotGroup);
    layer._p=p;layer._color=color;layer._active=active;
    layer.bindTooltip(`<b>${esc(p.id)}</b><span>${fmt(p.areaHa,2)} ha</span><small>公开预测边界 · ${esc(p.sourceId||'用户资料')}</small>`,{className:'field-tooltip',direction:'top',sticky:true,opacity:1});
    layer.on('mouseover',()=>{if(p.id!==this.o.selectedPlot)layer.setStyle({weight:2.4,opacity:1,fillOpacity:.22});});
    layer.on('mouseout',()=>this.styleLayer(layer));
    layer.on('click',()=>{if(this.tools?.isActive())return;this.highlight(p.id);options.onSelect?.(p.id);});
    layer.eachLayer(l=>{const path=l.getElement?.();if(path){path.dataset.plotId=p.id;path.setAttribute('aria-label',`${p.id}，公开预测单元，${fmt(p.areaHa,2)}公顷，未核实经营者`);path.setAttribute('tabindex','0');path.setAttribute('role','button');path.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.highlight(p.id);options.onSelect?.(p.id);}});}});
    this.plotLayers[p.id]=layer;
  }
  if(options.showResources){for(const f of options.data.farms.filter(f=>selected.has(f.id))){L.circleMarker(ll(f.center),{radius:5,color:'#f3cf8d',fillOpacity:1,weight:1}).bindTooltip(`${esc(f.name)} · 假设关系锚点，不是设施实测坐标`).addTo(this.connectionGroup);for(const p of options.data.plots.filter(p=>p.farmId===f.id)){L.polyline([ll(f.center),ll(centroid(p))],{color:'#ecd395',weight:1,opacity:.7,dashArray:'4 5',interactive:false}).addTo(this.connectionGroup);}}}
  if(options.controlsReady!==false)this.tools=mountMapTools(L,m,{language:options.language,fullHost:el,wheel:true,locationTileNotice:()=>[this.baseOnlineSource,this.classOnlineSource],
   locationInCoverage:point=>{const b=this.plotGroup.getBounds();return !b.isValid()||b.pad(.1).contains(point);},
   fit:()=>this.fit(false),onResetView:()=>this.rememberView(),compare:on=>{
    this.hidden=on;
    m.getPane('parcels').style.opacity=on?'0':'1';
    m.getPane('source').style.opacity=on?'0':'1';
  },onOnline:on=>{
    for(const layer of [this.base,this.contextLayer,this.classLayer]){
      if(layer&&on&&m.hasLayer(layer))m.removeLayer(layer);
      const source=layer===this.classLayer?this.classOnlineSource:layer===this.base?this.baseOnlineSource:null;
      if(layer&&!on&&!m.hasLayer(layer)&&(!source||this.tools.allowLocationSources([source],false)))layer.addTo(m);
    }
  }});
  L.control.scale({position:'bottomleft',imperial:false,maxWidth:110}).addTo(m);
  if(options.view)m.setView(ll(options.view.center),options.view.zoom,{animate:false});else this.fit(false);
  this.highlight(options.selectedPlot);
  Object.values(this.plotLayers).forEach(layer=>layer.eachLayer(l=>{const path=l.getElement?.();if(path&&!path.dataset.plotId){const p=layer._p;path.dataset.plotId=p.id;path.setAttribute('tabindex','0');path.setAttribute('role','button');path.setAttribute('aria-label',`${p.id}，${fmt(p.areaHa,2)}公顷，公开预测边界`);path.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.highlight(p.id);options.onSelect?.(p.id);}});}}));
  m.on('moveend',()=>{
   // Do not remember the personal viewport or follow-up pans until a reset.
   if(this.tools?.isPrivateView())return;
   this.rememberView();
  });
  m.on('mousemove',e=>{el.querySelector('.map-coordinate').textContent=`${Math.abs(e.latlng.wrap().lng).toFixed(5)}° ${e.latlng.wrap().lng<0?'W':'E'}  ${Math.abs(e.latlng.lat).toFixed(5)}° ${e.latlng.lat<0?'S':'N'} · WGS84`;});
  // Interactive maps already observe their actual Leaflet container in map-tools.js.
  if(!this.tools){this.resize=new ResizeObserver(()=>m.invalidateSize({pan:true,animate:false}));this.resize.observe(el);}
 }
 styleLayer(layer){const selected=layer._p.id===this.o.selectedPlot;layer.setStyle({color:selected?'#f6d18a':layer._color,weight:selected?2.5:layer._active?1.3:.7,opacity:selected?1:layer._active?.92:.2,fillColor:selected?'#eac16f':layer._color,fillOpacity:selected?.28:layer._active?(this.o.opacity??.12):.01});}
 highlight(id){this.o.selectedPlot=id;Object.values(this.plotLayers).forEach(l=>this.styleLayer(l));this.plotLayers[id]?.bringToFront();}
 setOpacity(v){this.o.opacity=v;Object.values(this.plotLayers).forEach(l=>this.styleLayer(l));}
 rememberView(){const c=this.map.getCenter();this.o.onView?.({center:[c.lng,c.lat],zoom:this.map.getZoom()});}
 fit(animate=true){
  const {L,map:m,o}=this,ps=o.data.plots.filter(p=>o.selectedIds.includes(p.farmId));
  let b=L.geoJSON({type:'FeatureCollection',features:ps.map(p=>({type:'Feature',geometry:p.geometry}))}).getBounds();
  if(!validMapBounds(b)){
   const extent=o.data.extent;
   if(Array.isArray(extent)&&extent.length===4&&extent.every(Number.isFinite)){
    const [w,s,e,n]=extent;
    if(w<e&&s<n)b=L.latLngBounds([[s,w],[n,e]]);
   }
   if(!validMapBounds(b))b=this.plotGroup.getBounds();
  }
  if(!validMapBounds(b))return false;
  if(!animate)return fitKnownMapBounds(m,b,{padding:[44,44],maxZoom:16});
  m.fitBounds(b,{padding:[44,44],maxZoom:16,animate:true,duration:.6});return true;
 }
 canSwitchDataMode(mode){return mode==='prediction'||!this.tools||this.tools.allowLocationSources(null);}
 setDataMode(mode){
  if(!this.canSwitchDataMode(mode))return false;
  this.tools?.clearOnline();
  this.classOnlineSource=mode==='prediction'?null:Symbol(mode);
  this.o.dataMode=mode;
  if(this.classLayer)this.map.removeLayer(this.classLayer);
  this.classLayer=null;
  this.map.getPane('parcels').style.display=mode==='prediction'?'':'none';
  this.map.getPane('source').style.display=mode==='prediction'?'':'none';
  if(mode!=='prediction'){
    this.classLayer=createLandcoverLayer(this.L,{cropsOnly:mode==='crops2025',pane:'source',opacity:.85}).addTo(this.map);
    this.classLayer.on('tileerror',()=>{this.el.querySelector('.map-coordinate').textContent='2025 分类服务暂不可用 / Classification service unavailable';});
    this.map.getPane('source').style.display='';
    if(this.layers.allFields)this.map.removeLayer(this.layers.allFields);
    if(this.layers.osmEvidence)this.map.removeLayer(this.layers.osmEvidence);
  }
  this.el.querySelector('.map-mini-legend').textContent=mode==='prediction'?'FTW 2025 预测边界；非地籍 / Predicted field boundaries':mode==='crops2025'?'2025 Crops=5；透明区可能是其他类别、云或无数据，切换完整分类核查 / Crops class only':'2025 分类：云=10；透明=无数据 / Clouds=10; transparent=no data';
 }
 setSourceLayers(){const {o,L,map:m}=this;if(o.osmPatches&&o.showOSM)this.layers.osmEvidence=L.geoJSON(o.osmPatches,{pane:'source',interactive:false,style:{color:'#ffc775',weight:1.6,fill:false,dashArray:'6 5',opacity:.8}}).addTo(m);if(o.allFields&&o.showAllFields)this.layers.allFields=L.geoJSON(o.allFields,{pane:'source',interactive:false,style:{color:'#a9c6d9',weight:.7,fill:false,opacity:.48}}).addTo(m);}
 setBasemap(type){
  if(hasCaseExternalTiles(type)&&this.tools&&!this.tools.allowLocationSources(null))return false;
  this.tools?.clearOnline();const {o,L,map:m}=this;this.o.basemap=type;
  const source=this.baseOnlineSource=hasCaseExternalTiles(type)?Symbol(type):null;
  const baseToken=this.baseToken=(this.baseToken||0)+1;if(this.base)m.removeLayer(this.base);if(this.contextLayer)m.removeLayer(this.contextLayer);this.base=null;this.el.classList.toggle('vector-mode',type==='context');
  this.el.querySelector('.map-coordinate').textContent='WGS84 · EPSG:4326';
  if(type==='regional'){this.el.querySelector('.map-coordinate').textContent='2025 多日期影像加载中 · 云区保留缺口';regionalLayer(L,'imagery',{pane:'imagery',opacity:1,attribution:'Copernicus Sentinel-2 C1 L2A · 2025 multi-date · RGB 10 m / SCL 20 m'}).then(layer=>{if(!this.map||this.baseToken!==baseToken)return;this.base=layer;if(!this.tools?.hasOnline()&&(!this.tools||this.tools.allowLocationSources([source],false)))layer.addTo(m);layer.on('tileerror',()=>{if(this.map&&this.base===layer)this.el.querySelector('.map-coordinate').textContent='影像服务暂不可用；可在海南图谱查看同源整岛概览';});layer.on('load',()=>{if(this.map&&this.base===layer)this.el.querySelector('.map-coordinate').textContent='2025多日期 · RGB原生10m · WGS84 · 无数据透明';});}).catch(()=>{if(this.map&&this.baseToken===baseToken)this.el.querySelector('.map-coordinate').textContent='全域影像暂不可用，请重试';});}
  if(type==='satellite'&&o.imagery){const im=o.imagery;this.base=L.imageOverlay('./data/evidence/'+im.filename,[[im.bbox[1],im.bbox[0]],[im.bbox[3],im.bbox[2]]],{pane:'imagery',className:'satellite-snapshot',opacity:1,attribution:'Contains modified Copernicus Sentinel data (2025) · 2025-03-22 · 10 m'}).addTo(m);this.base.on('error',()=>{if(this.map&&this.baseToken===baseToken)this.el.querySelector('.map-coordinate').textContent='影像加载失败 · 边界不是影像替代';});}
  if(type==='osm')this.base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'}).addTo(m);
  if(type==='context'||type==='satellite'&&!o.imagery){this.contextLayer=L.geoJSON(o.context||{type:'FeatureCollection',features:[]},{pane:'context',interactive:false,style:f=>{const t=f.properties?.tags||f.properties||{};const water=t.waterway||t.natural==='water';return {color:water?'#83aab5':t.highway?'#b2b9ad':'#7a9e88',weight:t.highway?1.8:1,fillColor:water?'#bad8df':t.landuse==='farmland'?'#dce8d8':'#ebeee7',fillOpacity:.75,opacity:.8};}}).addTo(m);}
 }
 destroy(){this.tools?.destroy();this.baseToken=(this.baseToken||0)+1;this.resize?.disconnect();if(this.map){
  // Leaflet 1.9.4 leaves a 250 ms zoom-transition timer after remove().
  // Disarm it before disposing the pane; otherwise rapid navigation dereferences a removed map.
  this.map._animatingZoom=false;this.map.stop();this.map.off();this.map.remove();this.map=null;
 }}
}
