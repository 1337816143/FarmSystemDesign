import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OSM_TILE_URL,watchOsmViewport} from '../src/map-tools.js';

const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const rect=(left,top,right,bottom)=>({left,top,right,bottom});
const img=(r=rect(0,0,256,256),naturalWidth=256,complete=true)=>({complete,naturalWidth,getBoundingClientRect:()=>r});
function model(tiles=[]){
 const listeners=new Map(),tasks=new Map(),status=[];let last=0;
 const layer={
  on:(name,f)=>listeners.set(name,f),off:(name,f)=>{if(listeners.get(name)===f)listeners.delete(name);},
  getContainer:()=>({querySelectorAll:()=>tiles})
 };
 const events=new EventTarget();
 const stop=watchOsmViewport(layer,{getBoundingClientRect:()=>rect(0,0,100,100)},phase=>status.push(phase),{
  wait:42,events,schedule:(cb,ms)=>{tasks.set(++last,{cb,ms});return last;},cancel:id=>tasks.delete(id)
 });
 return {status,tiles,events,stop,tasks,listeners,fire:id=>listeners.get(id)?.(),
  tick:()=>{const [id,t]=Array.from(tasks).sort((a,b)=>a[1].ms-b[1].ms)[0]||[];if(t){tasks.delete(id);t.cb();}}};
}
test('only one standard OSM source and one control, no OSM SW precache',()=>{
 const tools=source('src/map-tools.js');
 assert.match(OSM_TILE_URL,/^https:\/\/tile\.openstreetmap\.org\/\{z\}\/\{x\}\/\{y\}\.png$/);
 assert.equal(tools.split(OSM_TILE_URL).length-1,1);
 assert.match(tools,/referrerPolicy:'strict-origin-when-cross-origin',updateWhenIdle:true/);
 assert.match(tools,/keepBuffer:osm\?0:1/);
 assert.match(tools,/openstreetmap\.org\/copyright/);
 assert.doesNotMatch(source('src/map.js'),/tile\.openstreetmap\.org/);
 assert.doesNotMatch(source('src/app.js'),/\['osm','在线 OSM'\]/);
 assert.doesNotMatch(source('src/map-tools.js'),/make\('street'/);
 assert.doesNotMatch(source('sw.js'),/tile\.openstreetmap\.org/);
 assert.match(source('sw.js'),/u\.origin!==self\.location\.origin/);
});
test('loading becomes ready only when a successfully decoded tile is visible',()=>{
 const m=model([img()]);
 assert.deepEqual(m.status,['loading']);
 m.fire('load');assert.deepEqual(m.status,['loading']);
 m.tick();assert.deepEqual(m.status,['loading','ready']);
 m.stop();assert.equal(m.listeners.size,0);
});
test('partial response offers retry; tiles from elsewhere or empty images cannot claim success',()=>{
 const partial=model([img()]);partial.fire('tileerror');partial.fire('load');partial.tick();
 assert.deepEqual(partial.status,['loading','partial']);partial.stop();
 const failed=model([img(rect(300,300,556,556)),img(rect(0,0,256,256),0),img(rect(0,0,256,256),256,false)]);
 failed.fire('tileerror');failed.fire('load');failed.tick();assert.deepEqual(failed.status,['loading','failed']);failed.stop();
});
test('no images by the deadline fails; an incomplete visible viewport stays partial',()=>{
 const failed=model();assert.equal(Array.from(failed.tasks.values())[0].ms,42);failed.tick();
 assert.deepEqual(failed.status,['loading','failed']);failed.stop();
 const partial=model([img()]);partial.tick();assert.deepEqual(partial.status,['loading','partial']);partial.stop();
});
test('a changed viewport suppresses the old loaded result and disposal cancels all callbacks',()=>{
 const m=model();m.fire('load');const stale=Array.from(m.tasks.values())[0].cb;
 m.fire('loading');stale();assert.deepEqual(m.status,['loading','loading']);
 m.stop();m.events.dispatchEvent(new Event('offline'));m.tick();
 assert.deepEqual(m.status,['loading','loading']);assert.equal(m.tasks.size,0);
});
test('going offline is explicit and does not schedule repeated tile retries',()=>{
 const m=model([img()]);m.events.dispatchEvent(new Event('offline'));m.stop();
 m.events.dispatchEvent(new Event('online'));m.tick();
 assert.deepEqual(m.status,['loading','offline']);assert.equal(m.tasks.size,0);
});
