import assert from 'node:assert/strict';
import {evaluateBeddingToManure as f} from '../farmdesign-nutrients/engines/bedding-to-manure.js';
import {syntheticBeddingFlow as make} from './farmdesign-bedding-fixture.mjs';
const near=(a,b)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12);
const success=[];
const test=(label,func)=>{const {data,declaration,expected}=make();func(data,declaration,data.tables,expected);success.push(label);};
test('invented gross DM, OM, C, N, P, K and all hectare intensities',(d,a,t,expected)=>{
  const copy=structuredClone(d);
  const r=f(d,a);
  assert.equal(r.native,false);
  assert.deepEqual(copy,d);
  assert.equal(r.areaHa,3);assert.equal(r.metrics.length,12);
  assert.equal(r.trace.cropBeddingDM,25);assert.equal(r.trace.cropFeedLossDM,12);
  for(const [k,v]of Object.entries(expected)){
    near(r.modules.BeddingToManure[k],v);
    near(r.metrics.find(m=>m.key==='BeddingToManure.'+k+'PerHa').value,v/3);
  }
});
test('crop rows and land rows can be reordered',(d,a,t)=>{
  const baseline=f(d,a).modules;
  t.RCR.reverse();t.PRD.reverse();t.CRP.reverse();
  for(const [k,v]of Object.entries(f(d,a).modules.BeddingToManure))near(v,baseline.BeddingToManure[k]);
});
test('unrelated purchased, household, and previous record outputs not used',(d,a,t)=>{
  const r=f(d,a);t.FRT=[{Amount:1e6}];t.ANM=[{AnmNumber:1}];d.previousBeddingToManure={DM:99};
  assert.deepEqual(f(d,a),r);
});
test('affirmed full-self-supply with no use recorded is unallocated',(d,a,t)=>{
  for(const k of Object.keys(t.PRD[1]).filter(k=>k.startsWith('To')))t.PRD[1][k]=0;
  a.unallocatedFullSelfSupplyProductIds=[44];
  near(f(d,a).modules.BeddingToManure.DM,30);
});
test('confirmed nonproduct areas remain in denominator',(d,a,t)=>{
  t.PRD.pop();a.tableCounts.PRD--;a.nonProductActivityIds=[40];
  const r=f(d,a);assert.equal(r.areaHa,3);
  near(r.modules.BeddingToManure.DM,30);
  near(r.metrics.find(m=>m.key==='BeddingToManure.DMPerHa').value,10);
});
const reject=(label,revise,code)=>test(label,(d,a,t)=>{revise(d,a,t);assert.throws(()=>f(d,a),e=>e.code===code);});
reject('stop wrong version',d=>d.provenance.version='4.21.5.0','version-document-or-mode');
reject('stop another runtime',d=>d.runtimeOptions.networkMetrics='Simple','version-document-or-mode');
reject('reliable ledger count is required',(_,a)=>delete a.coverage,'ledger-not-confirmed');
reject('proof of no additional rows cannot follow row loss',(_,a,t)=>t.PRD.pop(),'missing-PRD');
reject('mixed case',(_,a,t)=>t.PRD[0].FrmID=123,'mixed-ownership');
reject('orphan crop reference from rotation',(_,a,t)=>t.RCR[0].CrpID=9,'invalid-land-link');
reject('orphan crop reference from product',(_,a,t)=>t.PRD[0].CrpID=9,'invalid-product-crop-link');
reject('repeated source ID',(_,a,t)=>t.PRD[0].PrdID=t.PRD[1].PrdID,'invalid-row-identity-PRD');
reject('repeated rotation crop route',(_,a,t)=>t.RCR[1].CrpID=t.RCR[0].CrpID,'ambiguous-rotation-crop-pair');
reject('farm area cannot be zero',(_,a,t)=>t.RCR.forEach(r=>r.Area=0),'zero-farm-area');
reject('positive yield requires known dry-matter basis',(_,a,t)=>t.PRD[1].DMContent=0,'unresolved-dry-matter-basis');
reject('missing independent product scope',(_,a,t)=>{t.PRD.pop();a.tableCounts.PRD--;},'unknown-crop-product-coverage');
reject('unknown zero-use allocation',(_,a,t)=>{
  for(const k of Object.keys(t.PRD[1]).filter(k=>k.startsWith('To')))t.PRD[1][k]=0;
},'unknown-unallocated-products');
reject('missing numerical loss fraction',(_,a,t)=>delete t.PRD[0].FeedLoss,'invalid-FeedLoss');
reject('invalid over 100 percent feeding loss',(_,a,t)=>t.PRD[0].FeedLoss=110,'invalid-FeedLoss');
reject('negative physical manure allocation',(_,a,t)=>t.PRD[0].ToBedding=-1,'invalid-ToBedding');
reject('undefined competing energy use',(_,a,t)=>delete t.PRD[1].ToEnergyProduction,'invalid-ToEnergyProduction');
reject('unknown ash content',(_,a,t)=>t.PRD[0].AshContent=null,'invalid-AshContent');
reject('unknown K concentration',(_,a,t)=>t.PRD[0].KContent=null,'invalid-KContent');
reject('numeric overflow is not reported',(_,a,t)=>t.PRD[0].FreshYield=1e22,'invalid-FreshYield');
console.log(JSON.stringify({syntheticChecks:success.length,checks:success}));
