import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateCropProductFlows as evaluate} from '../farmdesign-nutrients/engines/crop-product-flows.js';
import {syntheticBeddingFlow} from './farmdesign-bedding-fixture.mjs';
const run=({data,declaration})=>evaluate(data,declaration);
const near=(v,x)=>assert.ok(Number.isFinite(v)&&Math.abs(v-x)<1e-10, 'expected '+x+' got '+v);
const closeRow=(row,ref)=>Object.entries(ref).forEach(([k,v])=>near(row[k],v));

test('hand calculation, six components, no double counting pre-intake loss or bedding',()=>{
 const f=syntheticBeddingFlow(),copy=structuredClone(f),r=run(f),a=r.modules.NutrientFlows;
 assert.deepEqual(f,copy);
 assert.equal(r.native,false);assert.equal(r.nativeParity,false);
 assert.equal(r.metrics.length,48);assert.equal(new Set(r.metrics.map(m=>m.key)).size,48);
 assert.equal(r.areaHa,3);
 closeRow(a.ImportCrops,{DM:110,OM:104.5,C:52.25,N:2.2,P:.33,K:.77});
 closeRow(a.CropProductsToAnimals,{DM:93,OM:87.9,C:43.95,N:1.83,P:.276,K:.645});
 assert.equal(a.ExportCropProducts.DM,0);assert.equal(a.CropProductsToHousehold.DM,0);
 assert.deepEqual(Object.keys(a).sort(),['CropProductsToAnimals','CropProductsToHousehold','ExportCropProducts','ImportCrops']);
 for(const [name,flow] of Object.entries(a))for(const [k,v] of Object.entries(flow)){
  near(r.modules.NutrientFlowsPerHa[name][k],v/3);
  for(const perHa of [false,true]){
   const m=r.metrics.find(x=>x.key==='CropProductFlows.'+name+'.'+k+(perHa?'PerHa':''));
   assert.equal(m.unit,'kg '+k+(perHa?'/ha':'')+'/year');assert.equal(m.status,'finite');near(m.value,perHa?v/3:v);
  }
 }
});
test('simultaneous import and export are not netted; whole-farm area includes all land',()=>{
 const f=syntheticBeddingFlow(),t=f.data.tables;
 Object.assign(t.PRD[1],{FullSelfSupply:false,ToHomeUse:6,ToSoil:3,ToFireWood:1,ToBurning:1});
 t.RCR.push({RcrID:99,RotID:17,CrpID:99,Area:2});t.CRP.push({FrmID:f.data.farmId,CrpID:99});
 Object.assign(f.declaration.tableCounts,{RCR:3,CRP:3});f.declaration.nonProductActivityIds=[99];
 const r=run(f),a=r.modules.NutrientFlows;
 assert.equal(r.areaHa,5);near(a.ImportCrops.DM,110);near(a.ExportCropProducts.DM,5);
 closeRow(a.ExportCropProducts,{DM:5,OM:4,C:2,N:.05,P:.01,K:.025});
 closeRow(a.CropProductsToHousehold,{DM:6,OM:4.8,C:2.4,N:.06,P:.012,K:.03});
 near(r.modules.NutrientFlowsPerHa.ExportCropProducts.DM,1);
});
test('relative household and feed weights are scale invariant; feed loss does not change household allocation',()=>{
 const f=syntheticBeddingFlow(),p=f.data.tables.PRD[1];
 p.ToHomeUse=4;
 const a=run(f).modules.NutrientFlows;
 near(a.CropProductsToHousehold.DM,10);near(a.CropProductsToAnimals.DM,91.5);
 for(const k of ['ToAnimals','ToHomeUse','ToBedding','ToEnergyProduction'])p[k]*=13;
 assert.deepEqual(run(f).modules.NutrientFlows,a);
 p.FeedLoss=100;
 near(run(f).modules.NutrientFlows.CropProductsToAnimals.DM,90);
 near(run(f).modules.NutrientFlows.CropProductsToHousehold.DM,10);
});
test('self-supply with no assigned use requires explicit confirmation and exports unallocated dry matter',()=>{
 const f=syntheticBeddingFlow(),p=f.data.tables.PRD[1];
 Object.assign(p,{ToAnimals:0,ToBedding:0,ToEnergyProduction:0});
 assert.throws(()=>run(f),{code:'unknown-unallocated-products'});
 f.declaration.unallocatedFullSelfSupplyProductIds=[p.PrdID];
 near(run(f).modules.NutrientFlows.ExportCropProducts.DM,20);
});
test('fixed feed purchase with no production; no phantom trade for weighted allocations',()=>{
 const f=syntheticBeddingFlow(),[p,q]=f.data.tables.PRD;
 p.FreshYield=0;q.ToAnimals=1;q.ToHomeUse=3;
 const a=run(f).modules.NutrientFlows;
 assert.equal(a.ImportCrops.DM,120);assert.equal(a.ExportCropProducts.DM,0);
 q.FreshYield=0;
 const b=run(f).modules.NutrientFlows;
 assert.equal(b.ImportCrops.DM,120);assert.equal(b.ExportCropProducts.DM,0);
 assert.equal(b.CropProductsToHousehold.DM,0);
});
test('invalid, incomplete or uncertain declarations cannot masquerade as zero mass',()=>{
 for(const change of [
  f=>{f.data.tables.PRD[0].AshContent=null;},f=>{f.data.tables.PRD[0].DMContent=0;},
  f=>{f.data.tables.PRD[0].ToHomeUse=-1;},f=>{f.data.tables.PRD[0].FeedLoss=105;},
  f=>{f.data.tables.PRD[0].FrmID++;},f=>{f.data.tables.PRD[1].PrdID=f.data.tables.PRD[0].PrdID;},
  f=>{f.data.provenance.version='4.21.5.0';},f=>{f.declaration.tableCounts.PRD++;},
  f=>{f.data.tables.PRD[0].FreshYield=Number.MAX_VALUE;},
  f=>{f.data.tables.PRD=[];f.declaration.tableCounts.PRD=0;f.declaration.nonProductActivityIds=[39,40];}
 ]){const f=syntheticBeddingFlow();change(f);assert.throws(()=>run(f));}
});
