import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACCOUNTING_VERSION,evaluateAccounting} from '../src/farmdesign/accounting.js';

const examples = JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm = (n=79) => structuredClone(examples.find(d=>d.farmId===n));
const metric = (result,key) => {
  const entry = result.metrics.find(m=>m.key===key);
  assert.ok(entry,'Metric missing: '+key);
  return entry;
};
function near(x,y,eps=1e-8) {
  assert.ok(Number.isFinite(x) && Math.abs(x-y)<=eps, String(x)+' ≠ '+y);
}

test('author case 79: archived 4.21.5.0 area and four household time reference values',()=>{
  const d=farm(), previous=structuredClone(d), result=evaluateAccounting(d);
  assert.deepEqual(d,previous);
  assert.equal(result.engineVersion,ACCOUNTING_VERSION);
  assert.equal(result.native,false);
  assert.equal(result.referenceManual,'4.21.7 (2019-04-25)');
  // FARMDESIGN_SOURCE_SPEC §7: historical native results, not tests of 4.21.7.0.
  const {Labour:l,Areas:a}=result.modules;
  near(a.FarmSize.Area,1.165);
  near(a.ByRotation.find(x=>x.RotID===139).Area,1.07);
  near(l.HouseholdAvailable,5773.5932);
  near(l.HouseholdFarmLabour,5377.17629);
  near(l.HouseholdOffFarmLabour,320);
  near(l.HouseholdLeisureTime,76.41691);
  assert.equal(metric(result,'Labour.HouseholdLeisureTime').unit,'h/year');
  near(l.RegularSurplus,396.41691);
  near(l.CasualSurplus,0);
});

test('case 80: check hand-summed components, not an independent native run',()=>{
  const {Areas:a,Labour:l,EconResults:e}=evaluateAccounting(farm(80)).modules;
  near(a.FarmSize.Area,.636);
  near(a.ByRotation.find(r=>r.Name==='Field').Area,.61);
  near(l.Skills.Regular.crop,2980.648);
  near(l.Skills.Regular.animal,2849.5);
  near(l.HouseholdLeisureTime,6346.1432-2980.648-2849.5-400);
  near(e.CropProductionValue,51162650.038912);
  near(e.CropOperatingCosts,25000);
});

test('archived water perturbation; national or annual rainfall is not substituted',()=>{
  const d=farm();
  d.tables.ENV[0].IrrigationWater=2000;
  d.tables.CRP.find(c=>c.CrpID===1192).WaterDemand=200;
  const w=evaluateAccounting(d).modules.WaterUse;
  near(w.WaterRequired,140); near(w.WaterAvailable,2000);
  near(w.WaterBalance,100*(2000-140)/140);
  near(w.WaterRequiredPerHa,140/1.165); near(w.WaterAvailablePerHa,2000/1.165);
  d.tables.ENV[0].IrrigationWater=70;
  near(evaluateAccounting(d).modules.WaterUse.WaterBalance,-50);
  d.tables.CRP.find(c=>c.CrpID===1192).WaterDemand=0;
  const result=evaluateAccounting(d);
  assert.equal(result.modules.WaterUse.WaterBalance,0);
  assert.ok(result.warnings.some(x=>x.includes('Zero demand')));
});

test('area grouping: repeated activity in two rotations; groups counted once per member',()=>{
  const d=farm(),t=d.tables;
  t.RCR=[{RcrID:1,RotID:139,CrpID:1192,Area:1},{RcrID:2,RotID:140,CrpID:1192,Area:1},
         {RcrID:3,RotID:140,CrpID:1193,Area:2}];
  t.GRP=[{GrpID:1,FrmID:79,Name:'group'}];
  t.GCR=[{GcrID:1,GrpID:1,CrpID:1192},{GcrID:2,GrpID:1,CrpID:1192}];
  const a=evaluateAccounting(d).modules.Areas;
  near(a.FarmSize.Area,4); near(a.Shannon,Math.log(2)); near(a.Margalef,1/Math.log(40000));
  assert.equal(a.ActivityCount,2); near(a.ByGroup[0].Area,2); near(a.ByGroup[0].Frequency,.5);
  near(a.ByGroup[0].ByRotation[1].Frequency,1/3);
  assert.equal(a.ByGroup[0].ByRotation[2].Frequency,null);
  t.RCR[2].Area=0;
  assert.equal(evaluateAccounting(d).modules.Areas.Shannon,0);
  t.RCR.forEach(r=>r.Area=0);
  const empty=evaluateAccounting(d);
  assert.equal(empty.modules.Areas.Margalef,null); assert.equal(empty.modules.Areas.Shannon,null);
  assert.equal(metric(empty,'WaterUse.WaterRequiredPerHa').status,'unavailable');
  t.RCR[0].Area=.0001;
  assert.equal(evaluateAccounting(d).modules.Areas.Margalef,null);
});

test('labour sensitivity, skill separation, negative leisure and impossible hired hours',()=>{
  const d=farm(),t=d.tables;
  t.ECN[0].HiredRegularLabor=100; t.ECN[0].HiredCasualLabor=80;
  t.HMR[0].OffFarmLaborInput+=330;
  const updated=evaluateAccounting(d), l=updated.modules.Labour;
  near(l.RegularSurplus,496.41691); near(l.CasualSurplus,80);
  near(l.HouseholdLeisureTime,76.41691+180-330);
  assert.ok(updated.warnings.some(s=>s.includes('violated')));
  t.ECN[0].HiredCasualLabor=366;
  assert.equal(evaluateAccounting(d).modules.Labour.HouseholdLeisureTime,null);
  t.ECN[0].HiredCasualLabor=0; t.HMR[0]._Number=2;
  const grouped=evaluateAccounting(d);
  assert.equal(grouped.modules.Labour.HouseholdAvailable,null);
  near(grouped.modules.Labour.TotalRequired,5377.17629);
});

test('crop destinations: allocation follows actual DM; oversupply and shortages remain distinct',()=>{
  const d=farm(),t=d.tables;
  const first=t.PRD.find(p=>p.PrdID===3182);
  Object.assign(first,{FreshYield:100,DMContent:50,FullSelfSupply:true,ToAnimals:1,ToHomeUse:3});
  let product=evaluateAccounting(d).modules.ProductAmounts.ByCropProduct[0];
  near(product.FreshKg,70); near(product.ProducedDM,35);
  near(product.DestinationsDM.ToAnimals,8.75); near(product.DestinationsDM.ToHomeUse,26.25);
  near(product.ImportedDM,0); near(product.ExportedDM,0);
  first.FullSelfSupply=false;
  product=evaluateAccounting(d).modules.ProductAmounts.ByCropProduct[0];
  near(product.ExportedDM,31); near(product.NetImportDM,-31);
  first.ToAnimals=42;
  product=evaluateAccounting(d).modules.ProductAmounts.ByCropProduct[0];
  near(product.ImportedDM,10); near(product.NetImportDM,10);
  first.ToHomeUse=0; first.ToAnimals=0; first.FullSelfSupply=true;
  const incomplete=evaluateAccounting(d);
  assert.equal(incomplete.modules.ProductAmounts.CropImportDM,null);
  assert.equal(incomplete.modules.ProductAmounts.CropUseDM,null);
  assert.ok(incomplete.modules.ProductAmounts.CropProductionDM>0);
});

test('conservation of crop product dry matter, application schedule and monetary boundaries',()=>{
  for (const doc of examples) {
    const result=evaluateAccounting(doc), p=result.modules.ProductAmounts;
    near(p.CropProductionDM+p.CropImportDM,p.CropUseDM+p.CropExportDM);
    for (const r of p.ByCropProduct) {
      near(r.ProducedDM+r.ImportedDM,r.UsedDM+r.ExportedDM);
      near(Object.values(r.DestinationsDM).reduce((a,b)=>a+b,0),r.UsedDM);
    }
    for (const f of result.modules.NutrientFlows.ByFertilizer) {
      near(f.AppliedKg,doc.tables.FRT.find(i=>i.FrtID===f.FrtID).Amount);
    }
  }
  const d=farm(),before=evaluateAccounting(d).modules;
  near(before.EconResults.CropProductionValue,52582855.99155);
  near(before.EconResults.CropOperatingCosts,2759999.8);
  near(before.EconResults.CropValueLessDirectCosts,49822856.19155);
  near(before.NutrientFlows.FertilizerN,223.3949);
  d.tables.FRT[0].Amount+=1000; // Imported stock must not be counted as another application.
  d.tables.CRP[0].ContractWorkCosts+=100; d.tables.ECN[0].GeneralCosts+=200;
  const after=evaluateAccounting(d);
  near(after.modules.NutrientFlows.FertilizerN,before.NutrientFlows.FertilizerN);
  near(after.modules.EconResults.CropValueLessDirectCosts,49822856.19155-70);
  near(after.modules.EconResults.GeneralCosts,200);
  assert.equal(metric(after,'EconResults.CropProductionValue').unit,'VND/year');
  assert.equal(metric(after,'Budget.FreeBudget').value,null);
  assert.equal(metric(after,'EconResults.OperatingProfit').status,'unavailable');
});

test('metrics have unique paths, bilingual labels, units and provenance; unsupported is not zero',()=>{
  for (const d of examples) {
    const r=evaluateAccounting(d);
    assert.equal(new Set(r.metrics.map(m=>m.key)).size,r.metrics.length);
    assert.ok(r.metrics.filter(m=>m.status==='finite').length>=30);
    for (const m of r.metrics) {
      assert.ok(m.unit && m.labelZh && m.labelEn && m.source);
      assert.equal(m.key.split('.').reduce((o,k)=>o[k],r.modules),m.value);
      if (m.status==='finite') assert.ok(Number.isFinite(m.value));
      else {assert.equal(m.status,'unavailable');assert.equal(m.value,null);assert.ok(m.reason);}
    }
  }
});

test('no silent treatment of missing, malformed or unsupported input as observed zero',()=>{
  const d=farm(),t=d.tables;
  t.CRP[0].WaterDemand=null; t.PRD[0].FreshPrice=null;
  const r=evaluateAccounting(d);
  assert.equal(r.modules.WaterUse.WaterRequired,null);
  assert.equal(r.modules.EconResults.CropProductionValue,null);
  near(r.modules.Areas.FarmSize.Area,1.165);
  const f=farm();
  f.tables.ECN[0].Currenc='';
  assert.equal(evaluateAccounting(f).modules.EconResults.CropOperatingCosts,null);
  delete f.tables.CFR;
  assert.equal(evaluateAccounting(f).modules.NutrientFlows.FertilizerN,null);
  const g=farm();
  g.tables.RCR[0].CrpID=99999; assert.throws(()=>evaluateAccounting(g),/missing CRP/);
  g.tables.RCR[0].CrpID=1192; g.tables.RCR[0].Area=-1;
  assert.throws(()=>evaluateAccounting(g),/nonnegative/);
  g.tables.RCR[0].Area=1; g.tables.PRD[0].DMContent=200;
  assert.throws(()=>evaluateAccounting(g),/0\.\.100 percent/);
});

test('absent, empty and explicitly zero inputs remain distinguishable',()=>{
  const d=farm(),t=d.tables;
  delete t.CFR;
  const absent=evaluateAccounting(d);
  assert.match(metric(absent,'NutrientFlows.FertilizerN').reason,/Missing FRT or CFR/);
  assert.equal(absent.modules.NutrientFlows.ByFertilizer[0].AppliedKg,null);
  t.CFR=[];
  const empty=evaluateAccounting(d);
  assert.match(metric(empty,'NutrientFlows.FertilizerN').reason,/No CFR/);
  assert.equal(empty.modules.NutrientFlows.ByFertilizer[0].N,null);
  t.CFR=[{CfrID:1000,CrpID:1192,FrtID:336,Amount:0}];
  assert.equal(evaluateAccounting(d).modules.NutrientFlows.FertilizerN,0);
  t.HMR[0].CasualLaborInput=null;
  const blocked=evaluateAccounting(d);
  assert.match(metric(blocked,'Labour.HouseholdLeisureTime').reason,/CasualLaborInput/);
  near(blocked.modules.Labour.HouseholdFarmLabour,5377.17629);
  assert.equal(blocked.modules.Labour.HouseholdAvailable,null);
  assert.equal(metric(blocked,'WaterUse.WaterBalance').basis,'zero-demand-convention');
  t.RCR=[];
  assert.throws(()=>evaluateAccounting(d),/No rotation-area rows/);
});

test('do not replace the Field scope in case 79 with Farm scope in case 80',()=>{
  for (const n of [79,80]) {
    const d=farm(n),a=evaluateAccounting(d).modules.Areas;
    const c=d.optimization.indicators.find(i=>i.EntityType==='SumArea' && i.Constrain);
    assert.equal(c.ObjName,n===79?'Field':'Farm');
    const field=a.ByRotation.find(r=>r.Name==='Field').Area;
    const target=n===79?field:a.FarmSize.Area;
    assert.ok(target>=c.Minimum-1e-10 && target<=c.Maximum+1e-10);
    if(n===79) assert.ok(a.FarmSize.Area>c.Maximum);
  }
});
