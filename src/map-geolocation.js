/** One-shot browser location. All positions and viewport consents are ephemeral. */
const OPTIONS=Object.freeze({enableHighAccuracy:true,maximumAge:0,timeout:12000});
const CONSENT_WINDOW=15000;

export function createMapGeolocation({
 secure=()=>globalThis.isSecureContext!==false,device=()=>globalThis.navigator?.geolocation,
 external=()=>[],present=()=>{},paint=()=>{},erase=()=>{},now=()=>Date.now(),
 pulse=(fn,ms)=>setTimeout(fn,ms),stopTimer=id=>clearTimeout(id)
}={}){
 let run=0,busy=false,pending=null,timer=null,privateView=false,approvedSources=[];
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 function drop(){
  if(timer!==null){stopTimer(timer);timer=null;}
  pending=null;
 }
 function cancelPending(){run++;busy=false;drop();}
 function clear(keepViewPrivate=false){
  cancelPending();erase();
  if(!keepViewPrivate){privateView=false;approvedSources=[];}
  paint('idle');
 }
 function ask(point,tokens,changed=false){
  drop();
  pending={point,tokens,until:now()+CONSENT_WINDOW};
  const entry=pending;
  timer=pulse(()=>{
   if(pending!==entry)return;
   timer=null;pending=null;paint('expired');
  },CONSENT_WINDOW);
  paint(changed?'reconfirm':'confirm',point.accuracy);
 }
 function show(point,sources=[]){
  drop();
  // The workbench must not remember the personal viewport, including a follow-up pan.
  privateView=true;approvedSources=[...sources];
  try{present(point);}
  catch{erase();paint('unavailable');return;}
  paint('located',point.accuracy);
 }
 function request(){
  if(busy)return;
  clear(true);
  if(!secure()){paint('insecure');return;}
  let api;
  try{api=device();}catch{paint('denied');return;}
  if(typeof api?.getCurrentPosition!=='function'){paint('unavailable');return;}
  const id=++run;
  busy=true;paint('pending');
  const reject=error=>{
   if(!busy||id!==run)return;
   const code=error?.code;
   busy=false;paint(code===1?'denied':code===3?'timeout':'unavailable');
  };
  try{
   api.getCurrentPosition(value=>{
    if(!busy||id!==run)return;
    busy=false;
    const {latitude,longitude,accuracy}=value?.coords||{};
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180){
     paint('invalid');return;
    }
    if(Math.abs(latitude)>85.051129){paint('projection');return;}
    const point={lat:latitude,lng:longitude,accuracy:Number.isFinite(accuracy)&&accuracy>=0?accuracy:null};
    const current=external();
    if(current.length)ask(point,current);else show(point);
   },reject,{...OPTIONS});
  }catch(error){
   if(busy&&id===run)reject(error?.name==='SecurityError'?{code:1}:error);
  }
 }
 function approve(){
  if(!pending)return;
  const {point,tokens,until}=pending;
  if(now()>=until){drop();paint('expired');return;}
  const active=external();
  // Permission for an old tile layer must not transfer to a new provider/layer.
  if(active.length&&!same(tokens,active)){ask(point,active,true);return;}
  show(point,active);
 }
 function decline(){if(pending){drop();paint('cancelled');}}
 // Null denotes a new, still-unapproved source. Only already approved sources can
 // attach or resume on a private viewport, including a source loaded asynchronously.
 const permitsSources=sources=>!privateView||(Array.isArray(sources)&&sources.length>0&&sources.every(source=>approvedSources.includes(source)));
 return {request,approve,decline,cancelPending,clear,permitsSources,isPrivateView:()=>privateView};
}

export function validMapBounds(bounds){
 if(!bounds?.isValid())return false;
 const [west,south,east,north]=[bounds.getWest(),bounds.getSouth(),bounds.getEast(),bounds.getNorth()];
 return [west,south,east,north].every(Number.isFinite)&&west<east&&south<north&&
  west>=-180&&east<=180&&south>=-85.051129&&north<=85.051129;
}
export function atMapView(map,center,zoom){
 const actual=map.getCenter();
 return map.getZoom()===zoom&&Math.abs(actual.lat-center.lat)<1e-7&&Math.abs(actual.lng-center.lng)<1e-7;
}

/** Verify the actual synchronous Leaflet view before releasing a private viewport. */
export function fitKnownMapBounds(map,bounds,{padding=[0,0],maxZoom=map.getMaxZoom()}={}){
 const size=map.getSize();
 if(!validMapBounds(bounds)||size.x<=0||size.y<=0)return false;
 const padded=padding.map(value=>value*2);
 const zoom=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),maxZoom,map.getBoundsZoom(bounds,false,padded)));
 const midpoint=map.project(bounds.getSouthWest(),zoom).add(map.project(bounds.getNorthEast(),zoom)).divideBy(2);
 const expected=map.unproject(midpoint,zoom);
 if(![zoom,expected.lat,expected.lng].every(Number.isFinite))return false;
 map.stop();
 map.fitBounds(bounds,{padding,maxZoom,animate:false,reset:true});
 return atMapView(map,expected,zoom);
}
