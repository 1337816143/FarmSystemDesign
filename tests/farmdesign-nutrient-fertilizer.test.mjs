import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateFertilizerImports as run} from '../farmdesign-nutrients/engines/fertilizer-imports.js';

const row = (extra={}) => ({FrtID:1, FrmID:7, Amount:500, DMContent:80,
  NContent:12, PContent:4, KContent:2, OMContent:35, ...extra});
const doc = (...FRT) => ({farmId:7,tables:{FRT}});
const totals = report => report.modules.FertilizerImports;
const metric = (report,key) => report.metrics.find(m=>m.key === 'FertilizerImports.' + key);

test('FRT: wet kg to dry kg to elemental kg, then divide once by farm area', () => {
  const report=run(doc(row(), row({FrtID:2, Amount:100, DMContent:50,
    NContent:4, PContent:2, KContent:0, OMContent:40})), 2.5);
  const x=totals(report);
  assert.deepEqual([x.ImportedKg,x.ImportedDM,x.N,x.P,x.K,x.OM],[600,450,50,17,8,160]);
  assert.deepEqual([x.NPerHa,x.PPerHa,x.KPerHa,x.OMPerHa],[20,6.8,3.2,64]);
  assert.deepEqual(x.ByFertilizer.map(f=>f.N),[48,2]);
  assert.equal(metric(report,'N').unit,'kg N/year');
  assert.equal(metric(report,'NPerHa').unit,'kg N/ha/year');
  assert.equal(report.inputStatus,'reported');
  assert.equal(report.native,false);
});

test('FRT: no application, storage, on-farm manure or byproduct inference', () => {
  const d=doc(row({ApplicationLoss:0.9, FractionMineralNitrogen:0.7}));
  const base=run(d,3);
  Object.assign(d.tables,{CFR:[{FrtID:1,Amount:777}],RCR:[{Area:40}],
    MAN:[{ProducedAtSite:'E',Amount:900}],CMR:[{Amount:100}],PRD:[{ToSoil:23}]});
  const snapshot=structuredClone(d);
  assert.deepEqual(run(d,3),base);
  assert.equal(totals(base).N,48);
  assert.deepEqual(d,snapshot);
});

test('FRT: no records, absent input and explicit zero carry distinct evidence', () => {
  const empty=run(doc(),1), missing=run({farmId:7,tables:{}},1);
  assert.equal(empty.inputStatus,'no-records');
  assert.equal(missing.inputStatus,'unavailable');
  assert.equal(totals(empty).N,null);
  assert.equal(totals(missing).N,null);
  assert.deepEqual(totals(empty).ByFertilizer,[]);
  assert.equal(totals(missing).ByFertilizer,null);
  assert.equal(totals(run(doc({FrtID:2,Amount:0}),1)).N,0);
  const zeroDM=run(doc(row({DMContent:0})),1);
  assert.deepEqual(zeroDM.zeroDryMatterIds,[1]);
  assert.equal(totals(zeroDM).ImportedKg,500);
  assert.equal(totals(zeroDM).N,0);
});

test('FRT: unknown or invalid area leaves valid annual totals intact', () => {
  for (const area of [undefined,null,0,-1,Infinity,NaN,'2']) {
    const report=run(doc(row()),area);
    assert.equal(totals(report).N,48);
    assert.equal(totals(report).NPerHa,null);
    assert.equal(metric(report,'NPerHa').reason,'invalid-or-unknown-area');
  }
  assert.equal(metric(run(doc(row()),Number.MIN_VALUE),'NPerHa').reason,'rate-overflow');
});

test('FRT: unknown percentage invalidates that quantity, never a partial sum', () => {
  for (const bad of [null,undefined,'5',false,-0.1,100.1,Infinity,NaN]) {
    const r=run(doc(row(),row({FrtID:2,NContent:bad})),4), x=totals(r);
    assert.equal(r.inputStatus,'incomplete');
    assert.equal(x.N,null); assert.equal(x.NPerHa,null);
    assert.equal(x.P,32); assert.equal(x.PPerHa,8);
    const y=totals(run(doc(row({DMContent:bad})),4));
    assert.equal(y.ImportedKg,500); assert.equal(y.ImportedDM,null); assert.equal(y.P,null);
  }
});

test('FRT: reject duplicate, unidentifiable, cross-farm or oversized records', () => {
  for (const d of [doc(row(),row()), doc(null), doc({}), doc(row({FrmID:9})),doc(...Array(5001))]) {
    const report=run(d,1);
    assert.equal(report.inputStatus,'unavailable');
    assert.equal(totals(report).N,null);
  }
});

test('FRT: invalid amounts and aggregate overflow do not become zero or infinity', () => {
  for (const bad of [null,undefined,'0',false,-1,Infinity,NaN]) {
    const r=totals(run(doc(row({Amount:bad})),2));
    assert.equal(r.ImportedKg,null); assert.equal(r.N,null);
  }
  const huge={Amount:Number.MAX_VALUE,DMContent:100,NContent:100};
  const x=totals(run(doc(row(huge),row({...huge,FrtID:2})),1));
  assert.equal(x.ImportedKg,null); assert.equal(x.N,null);
});
