import test from 'node:test';
import assert from 'node:assert/strict';
import {input} from '../farmdesign-nutrients/demo.mjs';
import {specification,calculateComponent} from '../farmdesign-nutrients/bridge.js';
import {BEDDING_DECLARATION} from '../farmdesign-nutrients/engines/bedding-to-manure.js';
import {evaluateBeddingUse,BEDDING_USE_SCHEMA,BEDDING_USE_SCOPE,BEDDING_USE_UNITS}
 from '../farmdesign-nutrients/engines/bedding-use.js';

const counts=(d,keys=Object.keys(d.tables))=>Object.fromEntries(keys.map(k=>[k,d.tables[k].length]));
const ledger=d=>({schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
 tableCounts:counts(d,['ROT','RCR','CRP','PRD']),nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[]});
const review=d=>({schema:BEDDING_USE_SCHEMA,coverage:BEDDING_USE_SCOPE,units:{...BEDDING_USE_UNITS},farmId:d.farmId,
 tableCounts:counts(d),herdReviewed:true});
const run=(d,c=review(d),l=ledger(d))=>evaluateBeddingUse(d,l,c);
const read=d=>run(d).modules.BeddingUse;
function ui(d,include=true){
 const basis=Object.fromEntries(specification('bedding',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
 if(!include)delete basis['bedding-use'];
 return calculateComponent('bedding',d,basis).rows;
}
const cell=(rows,id)=>rows.find(r=>r.id===id)?.cells[0];
function change(action){const d=input();action(d.tables,d);return d;}
const near=(a,b)=>assert(Number.isFinite(a)&&Math.abs(a-b)<1e-10);

test('annual supply excludes feed loss; demand uses 365 days, not stable hours or non-grazing days',()=>{
 const d=input(),before=structuredClone(d);
 const r=run(d),v=r.modules.BeddingUse;
 assert.deepEqual(d,before);assert(!r.native&&!r.nativeParity&&!r.searchEligible);
 assert.equal(r.scope,BEDDING_USE_SCOPE);
 assert.equal(v.Supply,20);assert.equal(v.Demand,36.5);near(v.Balance,-45.205479452054796);
 assert.equal(r.cropLedger.modules.BeddingToManure.DM,22);
 assert.deepEqual(r.herds,[{animalId:1,heads:1,kgPerHeadDay:.1,kgPerYear:36.5}]);
 d.tables.PRD[0].FeedLoss=10;d.tables.ANM[0].Whereabouts='8760|0|0|0';d.tables.ANM[0].LengthGrazingPeriod=0;
 assert.deepEqual(read(d),v);assert.equal(run(d).cropLedger.modules.BeddingToManure.DM,24);
});
test('fixed bedding is allocated without own crop area; weighted bedding uses all seven destinations',()=>{
 const d=change(t=>{t.RCR[0].Area=t.RCR[1].Area=0;});
 assert.equal(read(d).Supply,20);
 d.tables.PRD[0].FullSelfSupply=true;
 assert.throws(()=>run(d),{code:'bedding-allocation'});
 const w=change(t=>Object.assign(t.PRD[0],{FullSelfSupply:true,ToSoil:10,ToHomeUse:10,
  ToEnergyProduction:10,ToBurning:5,ToFireWood:5}));
 const v=read(w);near(v.Supply,50);near(v.Balance,100*(50-36.5)/36.5);
 w.tables.PRD[0].ToBedding=0;near(read(w).Balance,-100);
 w.tables.PRD[0].ToAnimals=0;w.tables.PRD[0].ToBedding=40;
 w.tables.ANM[0].BeddingSupplied=2*125*.5/365;near(read(w).Balance,0);
});
test('a zero requirement never returns a percentage, including with some supply',()=>{
 for(const supply of [0,20]){
  const d=change(t=>{t.ANM[0].BeddingSupplied=0;t.PRD[0].ToBedding=supply;});
  const r=run(d);
  assert.deepEqual(r.modules.BeddingUse,{Supply:supply,Demand:0,Balance:null});
  assert.equal(r.deviationStatus,'no-demand');
  const shown=ui(d),deviation=cell(shown,'bedding-deviation');
  assert.equal(cell(shown,'bedding-demand').value,0);
  assert.equal(deviation.state,'unavailable');assert.equal(deviation.value,null);
  assert.match(deviation.reason[1],/zero/);
 }
});
test('a positive rate requires consistent replacement counts; no rounding at a half-head tie',()=>{
 const d=change(t=>{
  const parent=t.ANM[0];parent.AnmNumber=10;
  t.ANM.push({...parent,AnmID:2,AnmNumber:2,BeddingSupplied:.05});
  parent.ReplacementRate=.22;t.ARR.push({ArrID:1,AnmID:1,RepID:2});
 });
 near(read(d).Demand,365+36.5);
 d.tables.ANM.reverse();near(read(d).Demand,401.5);
 d.tables.ANM[0].AnmNumber=1;
 assert.throws(()=>run(d),{code:'bedding-count'});
 d.tables.ANM[0].BeddingSupplied=0;near(read(d).Demand,365);
 d.tables.ANM[1].ReplacementRate=.25;
 assert.throws(()=>run(d),{code:'replacement-tie'});
});
test('missing or malformed rates do not become zero and do not disable valid crop-only reporting',()=>{
 for(const bad of [null,undefined,-1,NaN,Infinity,-Infinity,'0',false,Number.MIN_VALUE,Number.MAX_SAFE_INTEGER]){
  const d=change(t=>{t.ANM[0].BeddingSupplied=bad;});
  assert.throws(()=>run(d));
  const rows=ui(d);
  assert.equal(cell(rows,'bedding-dm').value,20);
  assert.equal(cell(rows,'bedding-demand').state,'unavailable');
  assert.equal(cell(rows,'bedding-deviation').state,'unavailable');
  assert.equal(cell(rows,'bedding-total-DM').value,22);
 }
});
test('foreign scope, unit, coverage, rate, version, period and crop allocation are rejected',()=>{
 const records=[
  t=>{t.ANM[0].AnmNumber=1.5;},t=>{t.ANM[0].Weight=0;},
  t=>{t.ANM[0].FrmID++;},t=>{t.ANM[0].Whereabouts='8750|0|0|10';},
  t=>{t.ANM[0].OffFarmString='1'+t.ANM[0].OffFarmString.slice(1);},
  t=>{t.ANM[0].Whereabouts='8000|0|0|0';},t=>{t.ANM[0].AnmNumber=0;},
  t=>{t.PRD[0].ToBedding=Number.MIN_VALUE;},t=>{t.PRD[0].ToBedding=-.01;},
  t=>{t.PRD[0].FullSelfSupply=true;t.PRD[0].ToBedding=1e-300;t.PRD[0].ToSoil=1e14;},
  (t,d)=>{d.provenance.version='4.21.5.0';},(t,d)=>{d.runtimeOptions.networkMetrics='Full';}
 ];
 for(const changeRecord of records)assert.throws(()=>run(change(changeRecord)),undefined,String(changeRecord));
 for(const alter of [
  c=>{c.farmId++;},c=>{c.herdReviewed=false;},c=>{c.tableCounts.ANM++;},c=>{delete c.tableCounts.ARR;},
  c=>{c.units.rate='kg/head/year';},c=>{c.units.yearDays=366;},c=>{c.units.basis='fresh';},
  c=>{c.BeddingUse={Balance:99};}
 ]){
  const d=input(),c=review(d);alter(c);assert.throws(()=>run(d,c));
 }
});
test('only a separate herd review unlocks the balance and does not change existing crop-only totals',()=>{
 const d=input(),r=ui(d),without=ui(d,false);
 assert.equal(specification('bedding',d).fields.find(f=>f.key==='bedding-use').required,false);
 assert(!specification('products',d).fields.some(f=>f.key==='bedding-use'));
 assert.equal(without.length,8);assert.equal(r.length,10);
 assert.equal(cell(without,'bedding-demand'),undefined);
 assert.equal(cell(r,'bedding-demand').unit,'kg/year');
 assert.equal(cell(r,'bedding-deviation').unit,'%');
 for(const row of without)assert.deepEqual(r.find(x=>x.id===row.id).cells,row.cells);
});
