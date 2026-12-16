import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapGeolocation,fitKnownMapBounds,validMapBounds} from '../src/map-geolocation.js';

const sc=(latitude=18.35,longitude=109.16,accuracy=72)=>({coords:{latitude,longitude,accuracy}});
function build(options={}){
 const paints=[],request=[],positions=[],erases=[],timers=new Map();
 let counter=0,clock=100000,layers=[];
 const input={
  secure:()=>options.secure!==false,
  device:()=>Object.hasOwn(options,'device')?options.device:{getCurrentPosition:(ok,bad,config)=>request.push({ok,bad,config})},
  external:()=>[...layers],now:()=>clock,
  pulse:(fn,ms)=>{const n=++counter;timers.set(n,{fn,ms});return n;},
  stopTimer:id=>timers.delete(id),
  erase:()=>erases.push('erased'),
  paint:(phase,accuracy)=>paints.push({phase,accuracy}),
  present:v=>positions.push(v)
 };
 return {flow:createMapGeolocation(input),paints,request,positions,erases,timers,last:()=>paints.at(-1),
   layers:next=>{layers=next;},advance:n=>{clock+=n;}};
}

test('construct, approve, decline and reset do not request the browser; explicit request is one fresh high-accuracy attempt',()=>{
 const r=build();
 r.flow.approve();r.flow.decline();r.flow.clear();
 assert.equal(r.request.length,0);
 r.flow.request();r.flow.request();
 assert.equal(r.request.length,1);
 assert.deepEqual(r.request[0].config,{enableHighAccuracy:true,maximumAge:0,timeout:12000});
 assert.equal(r.last().phase,'pending');
 assert(!r.flow.isPrivateView());
});

test('without online tiles one success centers exact real-range coordinates and retains accuracy and ephemeral-view guard',()=>{
 const r=build();r.flow.request();r.request[0].ok(sc(39.924771,116.39125,250.5));
 assert.deepEqual(r.positions,[{lat:39.924771,lng:116.39125,accuracy:250.5}]);
 assert.deepEqual(r.last(),{phase:'located',accuracy:250.5});
 assert(r.flow.isPrivateView());
 r.flow.request();r.request[1].bad({code:1});
 assert(r.flow.isPrivateView(),'a failed retry must not remember a prior personal viewport');
 r.flow.clear();assert(!r.flow.isPrivateView());
});

test('permission errors are distinct and never publish a position or center',()=>{
 for(const [code,status] of [[1,'denied'],[2,'unavailable'],[3,'timeout'],[94,'unavailable']]){
  const r=build();r.flow.request();r.request[0].bad({code});
  assert.equal(r.last().phase,status);assert.equal(r.positions.length,0);
 }
 const a=build({secure:false});a.flow.request();assert.equal(a.last().phase,'insecure');assert.equal(a.request.length,0);
 const b=build({device:null});b.flow.request();assert.equal(b.last().phase,'unavailable');
 const c=build({device:{getCurrentPosition(){throw Object.assign(new Error(),{name:'SecurityError'});}}});
 c.flow.request();assert.equal(c.last().phase,'denied');
});

test('stale callbacks after reset or navigation never move the map',()=>{
 const r=build();r.flow.request();r.flow.clear();
 r.request[0].ok(sc());r.request[0].bad({code:1});
 assert.equal(r.last().phase,'idle');assert.deepEqual(r.positions,[]);
 r.flow.request();r.request[1].ok(sc(0,0,0));
 assert.deepEqual(r.positions,[{lat:0,lng:0,accuracy:0}]);
 assert.equal(r.last().phase,'located');
});

test('invalid coordinates are not wrapped or reset; valid polar geolocation is explicitly outside the projection',()=>{
 for(const [point,phase] of [[sc(NaN,0),'invalid'],[sc(10,181),'invalid'],[sc(91,0),'invalid'],[sc(87,15),'projection']]){
  const r=build();r.flow.request();r.request[0].ok(point);
  assert.equal(r.last().phase,phase);assert.equal(r.positions.length,0);
 }
 const r=build();r.flow.request();r.request[0].ok(sc(18.35,109.16,NaN));
 assert.equal(r.positions[0].accuracy,null);
});

test('online viewport stays still after first fix; approval must be for the current exact layer',()=>{
 const r=build(),layer={name:'configured'},newLayer={name:'configured'};
 r.layers([layer]);r.flow.request();r.request[0].ok(sc());
 assert.equal(r.last().phase,'confirm');assert.equal(r.last().accuracy,72);
 assert.equal(r.positions.length,0);assert(!r.flow.isPrivateView());
 r.layers([newLayer]);r.flow.approve();
 assert.equal(r.last().phase,'reconfirm');assert.equal(r.positions.length,0);
 r.flow.approve();assert.equal(r.positions.length,1);assert(r.flow.isPrivateView());
 assert.equal(r.request.length,1);assert.equal(r.timers.size,0);
});

test('declining, going home, or expiring an online confirmation drops the locally held position',()=>{
 for(const action of ['decline','clear','expire']) {
  const r=build();r.layers([{}]);r.flow.request();r.request[0].ok(sc());
  assert.equal(r.timers.size,1);assert.equal(r.timers.values().next().value.ms,15000);
  if(action==='expire'){r.advance(15000);r.flow.approve();}
  else r.flow[action]();
  assert.equal(r.last().phase,{decline:'cancelled',clear:'idle',expire:'expired'}[action]);
  r.flow.approve();assert.equal(r.positions.length,0);assert.equal(r.timers.size,0);
 }
});

test('finishing consent after disabling the online source does not require consent for any new provider',()=>{
 const r=build();r.layers(['old-provider']);r.flow.request();r.request[0].ok(sc());
 r.layers([]);r.flow.approve();assert.equal(r.positions.length,1);
 assert.equal(r.request.length,1);
});

test('new external providers remain blocked at a private local fix until the view is explicitly reset',()=>{
 const d=build(),x={};d.flow.request();d.request[0].ok(sc());
 assert.equal(d.flow.isPrivateView(),true);
 for(const inputs of [null,[],[x],[null]])assert.equal(d.flow.permitsSources(inputs),false);
 d.flow.clear(true);
 assert.equal(d.flow.permitsSources([x]),false);
 d.flow.clear();
 assert.equal(d.flow.permitsSources([x]),true);
 assert.equal(d.flow.permitsSources(null),true);
});

test('only the same consented provider may attach later; no provider can inherit another provider\'s permission',()=>{
 const d=build(),a=Symbol('first'),b=Symbol('second');d.layers([a]);
 d.flow.request();d.request[0].ok(sc());
 assert.equal(d.flow.permitsSources([b]),true,'the original viewport is still ordinary before the first pan');
 d.flow.approve();
 assert.equal(d.flow.permitsSources([a]),true);
 assert.equal(d.flow.permitsSources([b]),false);
 assert.equal(d.flow.permitsSources([a,b]),false);
 assert.equal(d.flow.permitsSources(null),false);
 d.flow.clear();
 assert.equal(d.flow.permitsSources([b]),true);
});


test('reset only succeeds on a valid safe viewport at the independently predicted centre and zoom',()=>{
 const point=(x,y)=>({x,y,add:q=>point(x+q.x,y+q.y),divideBy:q=>point(x/q,y/q)});
 const bounds={isValid:()=>true,getWest:()=>109,getEast:()=>111,getSouth:()=>18,getNorth:()=>20,
  getSouthWest:()=>({lat:18,lng:109}),getNorthEast:()=>({lat:20,lng:111})};
 let current={lat:40,lng:6},z=15,work=false;
 const m={getMaxZoom:()=>18,getMinZoom:()=>3,getSize:()=>({x:500,y:400}),getBoundsZoom:(b,inner,pad)=>{
  assert.equal(b,bounds);assert.equal(inner,false);assert.deepEqual(pad,[88,88]);return 10;
 },getCenter:()=>current,getZoom:()=>z,
 project:c=>point(c.lng,c.lat),unproject:q=>({lat:q.y,lng:q.x}),stop:()=>{},
 fitBounds:(b,opt)=>{assert.equal(b,bounds);assert.equal(opt.animate,false);assert.equal(opt.reset,true);
  if(work){current={lat:19,lng:110};z=10;}
 }};
 assert.equal(validMapBounds(bounds),true);
 assert.equal(validMapBounds({...bounds,getEast:()=>181}),false);
 assert.equal(fitKnownMapBounds(m,bounds,{padding:[44,44],maxZoom:16}),false);
 work=true;
 assert.equal(fitKnownMapBounds(m,bounds,{padding:[44,44],maxZoom:16}),true);
});

test('cancelling work during an unsuccessful reset does not unlock or erase an existing private position',()=>{
 const d=build();
 d.flow.request();d.request[0].ok(sc());
 assert.equal(d.flow.isPrivateView(),true);
 const erases=d.erases.length;
 d.flow.cancelPending();
 assert.equal(d.flow.isPrivateView(),true);
 assert.equal(d.flow.permitsSources(null),false);
 assert.equal(d.erases.length,erases);
});
