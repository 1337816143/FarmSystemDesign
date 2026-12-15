import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {syntheticAnnualHerd,herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';
import {digest} from '../src/farmdesign/document.js';
import {herdAnnualDeclaration,runHerdAnnualTrial} from '../src/farmdesign/annual-herd-panel.js';
import {REGULAR_LABOUR_POINTER,reviewAnnualRegularLabour,compareArchivedRegularLabour} from '../src/farmdesign/annual-regular-constraint.js';

function fixture(){
  const {data:d}=syntheticAnnualHerd();
  d.optimization={variables:[],indicators:[
    {CasID:d.farmId,OuvID:12,EntityType:'sLabour',ObjName:'LabourBalance.Balance',Variable:'Regular',
      Objective:true,Constrain:true,Direction:1,Minimum:0,Maximum:11,Original:77777},
    {CasID:d.farmId,OuvID:21,EntityType:'sFeed',ObjName:'Other',Variable:'CP',
      Objective:false,Constrain:true,Direction:-1,Minimum:0,Maximum:5}
  ]};
  return d;
}
const run=d=>runHerdAnnualTrial(d,herdAnnualDeclaration(d,herdDemoDraft));
const review=async d=>reviewAnnualRegularLabour(d,await run(d));
function syntheticReference(d){
  const h='c'.repeat(64);
  Object.assign(d.provenance,{archiveSHA256:h,farmDBSHA256:h,heuristicsDBSHA256:h});
  const input=Buffer.from('\ufeff'+JSON.stringify(d));
  const values=[11,2];
  const r={native:true,engineVersion:'4.21.7.0',farmId:d.farmId,runtimeOptions:d.runtimeOptions,
    inputDigest:createHash('sha256').update(input).digest('hex'),
    identity:{version:'4.21.7.0',archiveSHA256:h,hashes:Object.fromEntries(
      ['Bin/FarmDESIGN.exe','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Input/FarmDB.mdb','Input/de.mdb'].map(k=>[k,h]))},
    metrics:d.optimization.indicators.map((v,i)=>({key:[v.EntityType,v.ObjName,v.Variable].join(':'),value:values[i],
      native:true,unit:i===0?'h/year':'%',status:'finite'})),
    constraints:d.optimization.indicators.map((v,i)=>({key:[v.EntityType,v.ObjName,v.Variable].join(':'),value:values[i],
      enabled:true,status:'finite',minimum:v.Minimum,maximum:v.Maximum}))};
  return {input,r,bytes:()=>Buffer.from(JSON.stringify(r))};
}

test('only the signed annual regular balance is projected; retains roles, unit, declaration and exact input identity',async()=>{
  const d=fixture(),original=structuredClone(d),trial=await run(d),before=structuredClone(trial);
  const r=await reviewAnnualRegularLabour(d,trial);
  assert.deepEqual(d,original);assert.deepEqual(trial,before);assert.deepEqual(r.declaration,trial.declaration);
  assert.equal(r.sourceInputDigest,await digest(d));assert.equal(r.sourceRunDigest,await digest(trial));
  assert.equal(r.farmId,d.farmId);assert.equal(r.metricKey,'Labour.Balance.Regular');
  assert.equal(r.outputIndicator.key,REGULAR_LABOUR_POINTER);assert.ok(r.outputIndicator.constraint&&r.outputIndicator.objective);
  assert.equal(r.outputIndicator.direction,'max');assert.equal(r.unit,'h/year');assert.equal(r.value,11);
  assert.equal(r.status,'within');assert.equal(r.otherLimitsNotChecked,1);assert.equal(r.objectivesNotRanked,1);
  assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.ranking,'not-assessed');
  assert.equal(r.searchEligible,false);assert.equal(r.nativeParity,false);assert.equal(r.verifiedForEdits,false);
  assert.ok(!('tables' in r));assert.ok(!('Original' in r.outputIndicator));
});
test('bounds are inclusive, retaining negative and positive balances without clipping',async()=>{
  const d=fixture();
  d.tables.HMR[0].RegularLaborInput-=11;
  assert.equal((await review(d)).status,'within');
  d.tables.HMR[0].RegularLaborInput--;
  const shortage=await review(d);
  assert.equal(shortage.value,-1);assert.equal(shortage.status,'below');
  d.tables.HMR[0].RegularLaborInput+=13;
  assert.equal((await review(d)).status,'above');
});
test('missing, unrelated, inactive or duplicated indicator cannot be inferred from a nearby metric',async()=>{
  const d=fixture(),x=d.optimization.indicators[0];
  x.Variable='Casual';await assert.rejects(review(d),/no-active-regular-labour-limit/);
  x.Variable='Regular';x.Constrain=false;
  await assert.rejects(review(d),/no-active-regular-labour-limit/);
  x.Constrain=true;d.optimization.indicators.push({...x,OuvID:42});
  await assert.rejects(review(d),/ambiguous-indicator/);
});
test('reject missing confirmation, prefilled claims, changed units, forged result, stale case and binding mismatches',async()=>{
  const d=fixture(),r=await run(d);
  await assert.rejects(reviewAnnualRegularLabour(d,null),/missing-annual-confirmation/);
  for(const [mutate,reason] of [
    [x=>x.result.farmId++,/missing-annual-confirmation/],
    [x=>x.searchEligible=true,/missing-annual-confirmation/],
    [x=>x.declaration.units.farmLabour='days',/missing-unit-confirmation/],
    [x=>x.declaration.certifiedBlankCasualIds=[],/casual-documentation/],
    [x=>x.result.metrics.find(m=>m.key==='Labour.Balance.Regular').value++,/inconsistent-annual-result/],
    [x=>x.result.metrics.find(m=>m.key==='Labour.Balance.Regular').unit='h/month',/inconsistent-annual-result/]
  ]){
    const bad=structuredClone(r);mutate(bad);
    await assert.rejects(reviewAnnualRegularLabour(d,bad),reason);
  }
  d.tables.RCR[0].Area++;await assert.rejects(reviewAnnualRegularLabour(d,r),/stale-annual-result/);
});
test('archived values and bound status are separate comparisons, not an optimizer pass',async()=>{
  const d=fixture(),ref=syntheticReference(d),trial=await run(d);
  const same=await compareArchivedRegularLabour(d,trial,ref.input,ref.bytes());
  assert.ok(same.comparison.bitIdentical&&same.comparison.boundStatusMatches);
  assert.notEqual(same.sourceInputDigest,same.comparison.rawInputDigest);
  ref.r.metrics[0].value=ref.r.constraints[0].value=10;
  const shifted=await compareArchivedRegularLabour(d,trial,ref.input,ref.bytes());
  assert.ok(!shifted.comparison.bitIdentical&&shifted.comparison.boundStatusMatches);
  ref.r.metrics[0].value=ref.r.constraints[0].value=-2;
  const inconsistent=await compareArchivedRegularLabour(d,trial,ref.input,ref.bytes());
  assert.ok(!inconsistent.comparison.bitIdentical&&!inconsistent.comparison.boundStatusMatches);
  assert.equal(inconsistent.comparison.referenceStatus,'below');assert.equal(inconsistent.nativeParity,false);
});
test('wrong reference unit and a second internally consistent pair with different input are rejected',async()=>{
  const d=fixture(),ref=syntheticReference(d),trial=await run(d);
  ref.r.metrics[0].unit='h/ha/year';
  await assert.rejects(compareArchivedRegularLabour(d,trial,ref.input,ref.bytes()),/unmatched-annual-reference/);
  const other=fixture();other.tables.HMR[0].RegularLaborInput++;
  const second=syntheticReference(other);
  await assert.rejects(compareArchivedRegularLabour(d,trial,second.input,second.bytes()),/different-archived-input/);
});
