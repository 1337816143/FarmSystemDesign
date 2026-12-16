import test from 'node:test';
import assert from 'node:assert/strict';
import {soilDemo} from '../farmdesign-nutrients/demo.mjs';
import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';
import {evaluateAnnualCarbonGate,CARBON_GATE_SCHEMA,CARBON_GATE_SCOPE,CARBON_GATE_UNITS,CARBON_GATE_ASSUMPTIONS} from '../farmdesign-nutrients/engines/annual-carbon-gate.js';
import {digestionProfile} from '../farmdesign-nutrients/engines/animal-product-flows.js';
import {digest} from '../src/farmdesign/document.js';

const n=(expected,actual)=>assert(Number.isFinite(actual)&&Math.abs(expected-actual)<=1e-9+Math.abs(expected)*1e-12);
function fresh(){
 const d=soilDemo();
 d.tables.FRT[0].OMContent=40;
 d.tables.ENV[0].ErosionOmContent=2;
 return d;
}
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
function declaration(d,more={}){
 const t=d.tables,p=digestionProfile(t),positive=new Set(t.RCR.filter(v=>v.Area>0).map(v=>v.CrpID));
 return {schema:CARBON_GATE_SCHEMA,coverage:CARBON_GATE_SCOPE,farmId:d.farmId,units:{...CARBON_GATE_UNITS},
  assumptions:{...CARBON_GATE_ASSUMPTIONS},areaHa:t.RCR.reduce((a,b)=>a+b.Area,0),
  tableCounts:Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v.length])),
  nonProductActivityIds:t.CRP.filter(r=>positive.has(r.CrpID)&&!t.PRD.some(p=>p.CrpID===r.CrpID)).map(r=>r.CrpID),
  unallocatedFullSelfSupplyProductIds:t.PRD.filter(r=>r.FullSelfSupply&&uses.every(k=>r[k]===0)).map(r=>r.PrdID),
  dormantHerdIds:t.ANM.filter(r=>r.Whereabouts==='0|0|0|0').map(r=>r.AnmID),erosionReviewed:true,
  digestion:{basis:p.basis,confirmed:true,blankIds:p.blanks,zeroIds:p.zeros},...more};
}
const run=(d,c=declaration(d))=>evaluateAnnualCarbonGate(d,c);
const metric=(r,key)=>{const v=r.metrics.find(x=>x.key===key); assert(v,key);return v;};
const q=(r,k)=>metric(r,k).value;
const display=(kind,d)=>{
 const s=specification(kind,d);assert(!s.blocked,s.blocked);
 return calculateComponent(kind,d,Object.fromEntries(s.fields.map(f=>[f.key,f.number?'2.5':'confirmed'])));
};
test('elemental C and the signed carbon gate use annual and identical per-hectare project bases',async()=>{
 const d=fresh(),h=await digest(d),r=run(d);assert.equal(await digest(d),h);
 for(const [k,v] of Object.entries({ImportCrops:0,AnimalProductImportToHousehold:.81,ImportManure:14,
  ExportCropProducts:67.16,ExportAnimalProducts:1.8,ExportAnimalManure:0,ExportHouseholdManure:.369,
  CropProductsToHousehold:0,AnimalProductsToHousehold:1.035,HouseholdRespiration:1.476,HouseholdToManure:0,
  FeedToAnimals:17.93,AnimalRespiration:5.455,Erosion:65,Inputs:14.81,Outputs:69.329,Balance:-54.519})){
    n(v,q(r,k));n(v/2.5,q(r,k+'PerHa'));
    assert.equal(metric(r,k).unit,'kg C/year');assert.equal(metric(r,k+'PerHa').unit,'kg C/ha/year');
 }
 n(100*69.329/14.81,q(r,'FarmEfficiency'));assert.equal(metric(r,'FarmEfficiency').unit,'%');
 assert.equal(r.metrics.length,35);assert(!r.metrics.some(v=>v.key==='FarmEfficiencyPerHa'));
 assert.equal(r.native,false);assert.equal(r.searchEligible,false);assert.equal(r.ranking,'not-assessed');
 assert.deepEqual(display('carbonGate',d).rows.map(x=>x.id),['carbon-Inputs','carbon-Outputs','carbon-Balance']);
});
test('purchases alter only purchased C, inputs and balance, not crop and animal exports',()=>{
 const d=fresh(),base=run(d);d.tables.FRT[0].Amount+=10;
 const r=run(d);n(1,q(r,'ImportManure')-q(base,'ImportManure'));
 n(1,q(r,'Inputs')-q(base,'Inputs'));n(1,q(r,'Balance')-q(base,'Balance'));
 n(q(base,'Outputs'),q(r,'Outputs'));n(q(base,'HouseholdRespiration'),q(r,'HouseholdRespiration'));
});
test('crop consumption uses the same carbon once across farm surplus and the household split',()=>{
 const d=fresh(),base=run(d);d.tables.PRD[0].ToHomeUse+=10;
 const r=run(d);const c=10*(1-.08)*.5;
 n(c,q(r,'CropProductsToHousehold')-q(base,'CropProductsToHousehold'));
 n(-c,q(r,'ExportCropProducts')-q(base,'ExportCropProducts'));
 n(.2*c,q(r,'ExportHouseholdManure')-q(base,'ExportHouseholdManure'));
 n(.8*c,q(r,'HouseholdRespiration')-q(base,'HouseholdRespiration'));
 n(-.8*c,q(r,'Outputs')-q(base,'Outputs'));n(.8*c,q(r,'Balance')-q(base,'Balance'));
 n(q(base,'Inputs'),q(r,'Inputs'));
});
test('extra outside household food enters once and uses fresh animal-product mass',()=>{
 const d=fresh(),base=run(d);d.tables.APR[1].ToHomeUse+=3;
 const r=run(d),c=3*.3*(1-.1)*.5;
 n(c,q(r,'AnimalProductImportToHousehold')-q(base,'AnimalProductImportToHousehold'));
 n(.2*c,q(r,'ExportHouseholdManure')-q(base,'ExportHouseholdManure'));
 n(.8*c,q(r,'HouseholdRespiration')-q(base,'HouseholdRespiration'));
 n(c,q(r,'Inputs')-q(base,'Inputs'));n(.2*c,q(r,'Outputs')-q(base,'Outputs'));
});
test('zero, missing, and invalid positive purchase composition do not imply the same result',()=>{
 for(const invalid of [0,undefined,null]){
  const d=fresh(),base=run(d);d.tables.FRT[0].DMContent=invalid;
  if(invalid===undefined)delete d.tables.FRT[0].DMContent;
  const r=run(d);
  for(const k of ['ImportManure','Inputs','Balance','FarmEfficiency']){
   assert.equal(q(r,k),null);assert.equal(metric(r,k).status,'unavailable');
  }
  assert.equal(metric(r,'ImportManure').reason,invalid===0?'carbon-fertilizer-zero-dm':'carbon-fertilizer-composition');
  n(q(base,'Outputs'),q(r,'Outputs'));n(q(base,'HouseholdRespiration'),q(r,'HouseholdRespiration'));
 }
 for(const invalid of [-1,101]) {
  const d=fresh();d.tables.FRT[0].DMContent=invalid;
  assert.throws(()=>run(d),{code:'table-reference-or-type'});
 }
 const d=fresh(),base=run(d);d.tables.FRT[0].Amount=0;delete d.tables.FRT[0].OMContent;
 n(q(base,'ImportManure')-12,q(run(d),'ImportManure'));
 d.tables.FRT[0].Amount=120;d.tables.FRT[0].OMContent=0;
 n(q(base,'ImportManure')-12,q(run(d),'ImportManure'));
});
test('a complete zero-input ledger retains the signed balance but leaves its zero-denominator ratio blank',()=>{
 const d=fresh();
 for(const row of d.tables.FRT)row.Amount=0;
 d.tables.APR[1].ToHomeUse=0;
 const r=run(d);
 n(0,q(r,'Inputs'));
 assert(q(r,'Outputs')>0);
 n(-q(r,'Outputs'),q(r,'Balance'));
 assert.equal(q(r,'FarmEfficiency'),null);
 assert.equal(metric(r,'FarmEfficiency').reason,'carbon-zero-denominator');
});
test('erosion and digestion confirmations do not overwrite the independently supported farm totals',()=>{
 const d=fresh(),base=run(d);
 const r=run(d,declaration(d,{digestion:null,erosionReviewed:false}));
 assert.equal(q(r,'Erosion'),null);assert.equal(q(r,'AnimalRespiration'),null);
 n(q(base,'Inputs'),q(r,'Inputs'));n(q(base,'Outputs'),q(r,'Outputs'));
 d.tables.ENV[0].ErosionOmContent=null;
 assert.equal(metric(run(d),'Erosion').reason,'carbon-erosion-input');
 d.tables.ENV[0].ErosionAmount=0;
 n(0,q(run(d),'Erosion'));
 d.tables.PRD[0].ToBurning=1;
 assert.throws(()=>run(d),{code:'gate-crop-fuel'});
});
test('N P K aggregate is signed residual plus volatilization and does not double count positive erosion',()=>{
 const d=fresh(),base=display('soilLosses',d);
 d.tables.ENV[0].ErosionAmount+=.2;
 const moved=display('soilLosses',d);
 const old=(p,e)=>p.groups.find(x=>x.element===e).totalLosses;
 const rel=(p,k)=>p.rows.find(x=>x.id===k).cells[0].value;
 for(const e of ['N','P','K']){
  const [total,rate]=old(moved,e);
  const volatilization=e==='N'?rel(moved,'loss-Volatilization.N'):0;
  n(rel(moved,'loss-SoilLosses.'+e)+volatilization,total.value);
  n(total.value/2.5,rate.value);
  n(-.2*2.5*130*d.tables.ENV[0]['Erosion'+e+'Content'],total.value-old(base,e)[0].value);
 }
 d.tables.FRT[0].DMContent=0;
 assert(display('soilLosses',d).groups.every(g=>g.totalLosses.every(m=>m.value===null)));
});
