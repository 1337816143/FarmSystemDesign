import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {artificialLand} from './fixtures/farmdesign-land-fabricated.mjs';
import {applyLandProbe,exploreLandIntervals} from '../src/farmdesign/land-interval-probe.js';
import {reviewNativeLand} from '../src/farmdesign/native-land-review.js';

test('variable totals, multiple rotations and cross-rotation movement; live input untouched',async()=>{
  const d=artificialLand(),before=structuredClone(d),r=await exploreLandIntervals(d);
  assert.deepEqual(r.coverage,{areaVariables:3,heldVariables:0,landLimits:3,otherLimits:1,pendingObjectives:2});
  assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.searchEligible,false);
  assert.ok(r.candidates.some(p=>p.changedTotal));assert.ok(r.candidates.some(p=>p.crossRotation));
  const ids=new Set();
  for(const p of r.candidates){
    const result=await applyLandProbe(d,r,p);
    assert.equal(result.total,p.total);assert.equal(result.metrics.length,3);
    assert.equal(result.wholeFarmFeasibility,'not-assessed');
    const key=JSON.stringify(result.document.tables.RCR);
    assert.ok(!ids.has(key));ids.add(key);
    assert.deepEqual(reviewNativeLand(result.document).rows.slice(0,3).map(x=>x.status),['within','within','within']);
  }
  assert.deepEqual(d,before);
});

test('positive denominator, inclusive one-quarter and three-quarter limits without epsilon',async()=>{
  const d=artificialLand(),r=await exploreLandIntervals(d);
  const attempt=(a,b,c=1)=>applyLandProbe(d,r,{changes:[a,b,c].map((value,i)=>({id:i+1,
    objectId:i+1,unit:'ha',before:d.tables.RCR[i].Area,value}))});
  assert.equal((await attempt(1,3)).metrics[2].value,0.25);
  assert.equal((await attempt(3,1)).metrics[2].value,0.75);
  await assert.rejects(attempt(0,0,4),/land-limit-violation/);
  await assert.rejects(attempt(0.999999,3),/land-limit-violation/);
  await assert.rejects(attempt(3.000001,1),/land-limit-violation/);
});

test('zero rotation denominator is forbidden even when frequency limits span [0,1]',async()=>{
  const d=artificialLand();
  Object.assign(d.optimization.indicators[2],{Minimum:0,Maximum:1});
  const r=await exploreLandIntervals(d);
  await assert.rejects(applyLandProbe(d,r,{changes:[0,0,4].map((value,i)=>({id:i+1,
    objectId:i+1,unit:'ha',before:d.tables.RCR[i].Area,value}))}),/land-limit-violation/);
});

test('interval is not silently imposed as exact farm area; explicit equality is respected',async()=>{
  const d=artificialLand();
  Object.assign(d.optimization.indicators[0],{Minimum:4,Maximum:4});
  const r=await exploreLandIntervals(d);
  assert.ok(r.candidates.length>1);assert.ok(r.candidates.every(p=>p.total===4));
  d.optimization.indicators[0].Minimum=4.001;
  await assert.rejects(exploreLandIntervals(d),/invalid-limits/);
});

test('cap, progress, cancellation, malformed and stale requests',async()=>{
  const d=artificialLand(),r=await exploreLandIntervals(d,{maxLines:1});
  assert.equal(r.lines,1);assert.equal(r.capped,true);assert.equal(r.exhaustive,false);
  const ac=new AbortController();
  await assert.rejects(exploreLandIntervals(d,{signal:ac.signal,onProgress:()=>ac.abort()}),{name:'AbortError'});
  await assert.rejects(exploreLandIntervals(d,{maxLines:2049}),/invalid-search-limit/);
  const p=structuredClone(r.candidates.find(p=>p.changes.length));p.changes[0].objectId++;
  await assert.rejects(applyLandProbe(d,r,p),/invalid-area-target/);
  d.tables.RCR[0].Area+=0.01;
  await assert.rejects(applyLandProbe(d,r,r.candidates[0]),/stale-input/);
});

test('unknown or ambiguous land references and missing decisions fail closed',async()=>{
  const d=artificialLand();
  d.tables.CRP[0].Name='Fruit';
  await assert.rejects(exploreLandIntervals(d),/unknown-land-limit/);
  d.tables.CRP[0].Name='Crop 1';d.optimization.indicators[1].ObjName='Unknown';
  await assert.rejects(exploreLandIntervals(d),/unknown-land-limit/);
  d.optimization.variables=[];
  await assert.rejects(exploreLandIntervals(d),/no-declared-area-variables/);
});

test('no rounding off-grid inputs and no claim of whole-farm infeasibility if no endpoint found',async()=>{
  const d=artificialLand();d.tables.RCR[0].Area=2.00001;
  await assert.rejects(exploreLandIntervals(d,{decimals:3}),/area-resolution/);
  d.optimization.indicators[0].Minimum=40;d.optimization.indicators[0].Maximum=42;
  const r=await exploreLandIntervals(d);assert.equal(r.candidates.length,0);
  assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.exhaustive,false);
});

test('both public 2019 cases retain pending non-land checks and support changing farm area',async()=>{
  const {cases}=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
  for(const d of cases){
    const r=await exploreLandIntervals(d);
    assert.ok(r.candidates.some(p=>p.changedTotal));
    assert.equal(r.coverage.pendingObjectives,3);assert.equal(r.coverage.otherLimits,10);
  }
});
