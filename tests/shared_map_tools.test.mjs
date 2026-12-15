import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseOnlineLayer} from '../src/map-tools.js';
import {PROVENANCE,modelProvenance} from '../src/model-provenance.js';
const xyz={kind:'xyz',endpoint:'https://imagery.example.org/services/{z}/{x}/{y}.png',attribution:'Example imagery',maxNativeZoom:19};
test('only explicitly configured public HTTPS XYZ and WMS inputs',()=>{
 assert.equal(parseOnlineLayer(xyz).endpoint,xyz.endpoint);
 assert.equal(parseOnlineLayer({...xyz,kind:'wms',endpoint:'https://imagery.example.org/wms',layers:'public:imagery'}).layers,'public:imagery');
 for(const endpoint of ['http://example.org/{z}/{x}/{y}','https://user:secret@example.org/{z}/{x}/{y}','https://example.org/{z}/{x}/{y}?token=123','https://localhost/{z}/{x}/{y}','https://192.168.0.1/{z}/{x}/{y}','https://example.org/{z}/{x}/{other}','javascript:alert(1)']){
  assert.throws(()=>parseOnlineLayer({...xyz,endpoint}));
 }
 assert.throws(()=>parseOnlineLayer({...xyz,attribution:'<iframe>'}));
 assert.throws(()=>parseOnlineLayer({...xyz,maxNativeZoom:99}));
 assert.throws(()=>parseOnlineLayer({...xyz,kind:'wms',endpoint:'https://example.org/wms',layers:''}));
});
test('the 20 dates reported are actual acquisitions across 114 source-resolution tiles',()=>{
 const relative='../data/hainan/regional/imagery-local/';
 const read=name=>JSON.parse(fs.readFileSync(new URL(relative+name,import.meta.url)));
 const blocks=read('manifest.json').records.filter(r=>r.level===0);
 assert.equal(blocks.length,114);
 const dates=[...new Set(blocks.flatMap(x=>read(x.metadata).actual_dates))].sort();
 assert.equal(dates.length,20);assert.equal(dates[0],'2025-01-03');assert.equal(dates.at(-1),'2025-12-20');
});
test('source versions distinguish the browser compatibility layer from author packages',()=>{
 assert.equal(PROVENANCE.farmdesign.version,'4.21.5.0');
 assert.equal(PROVENANCE.farmsteps.browser,'farmsteps-compatible-0.1.1');
 for(const lang of ['zh','en','both']) {
  assert.match(modelProvenance('farmdesign',lang),/data\.mendeley\.com/);
  assert.match(modelProvenance('farmsteps',lang),/git\.wur\.nl/);
 }
});
