import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {evaluateHouseholdStudy as evaluate} from '../src/farmdesign/household-study.js';
import {evaluateAccounting} from '../src/farmdesign/accounting.js';
const cases=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm=(id=79)=>structuredClone(cases.find(d=>d.farmId===id));
const values=(d,o)=>evaluate(d,o).modules.StudyBudget;
const near=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-7,String(x)+' ≠ '+y);

test('DK 79, 4.21.5.0 archive: farm income and free budget; ledger is not a cash-sale total',()=>{
  const d=farm(), original=structuredClone(d), r=evaluate(d), a=r.modules.StudyBudget;
  assert.deepEqual(d,original);
  assert.equal(r.native,false);
  assert.equal(r.metrics.length,19);
  assert.ok(r.metrics.every(m=>m.unit==='VND/year'&&m.status==='finite'&&m.key.startsWith('StudyBudget.')));
  assert.deepEqual(r.warnings,[]);
  near(a.CropOutput,52582855.99155);near(a.CropDirect,2759999.8);
  near(a.CropFertilizer,14460184);near(a.CropMargin,35362672.19155);
  near(a.AnimalOutput,166615159.85);near(a.LivestockInterest,6666375);near(a.Feed,74880840);
  near(a.AnimalMargin,85067944.85);
  near(a.FarmIncome,120430617.04155);near(a.OffFarmAndTransfers,5500000);
  near(a.CropFood,17777500);near(a.AnimalFood,27377999.85);
  near(a.FoodCosts,45155499.85);near(a.OtherExpenditures,18880000);
  near(a.FreeBudget,61895117.19154998);
  // No attempt to upgrade a standalone study result to a native total.
  assert.equal(evaluateAccounting(d).modules.EconResults.OperatingProfit,null);
  assert.equal(evaluateAccounting(d).modules.Budget.FreeBudget,null);
});

test('general cost perturbation matches historical probe; pension and remittances only affect household income',()=>{
  const d=farm(),a=values(d);
  d.tables.ECN[0].GeneralCosts+=1000;
  near(values(d).FreeBudget,61895117.19154998-1000);
  d.tables.ECN[0].GeneralCosts-=1000;
  near(values(d).FreeBudget,a.FreeBudget);
  Object.assign(d.tables.HHD[0],{Pension:3600,Remittances:1500});
  const b=values(d);near(b.FarmIncome,a.FarmIncome);near(b.FreeBudget,a.FreeBudget+5100);
  d.tables.ECN[0].HiredRegularLabor=8;
  near(values(d).FreeBudget,b.FreeBudget-8*15000);
  d.tables.HMR[0].OffFarmLaborInput+=1;
  near(values(d).FreeBudget,b.FreeBudget-8*15000+17187.5);
});

test('fresh, dry and capital units follow the Vietnam dataset rather than summed sales',()=>{
  const d=farm(),a=values(d);
  d.tables.FRT[0].Price+=10;
  near(values(d).FreeBudget,a.FreeBudget-529.69*10);
  const fish=d.tables.APR.find(r=>r.AprID===476);
  fish.FreshPrice+=10;
  const b=values(d);
  // Self-consumed output affects farm income and food cost equally.
  near(b.FarmIncome,a.FarmIncome-529.69*10+60*.01369863*365*10);
  near(b.AnimalFood,a.AnimalFood+60*.01369863*365*10);
  near(b.FreeBudget,a.FreeBudget-529.69*10);
  d.tables.APR.find(r=>r.AprID===470).ToHomeUse+=1;
  near(values(d).FreeBudget,b.FreeBudget-d.tables.APR.find(r=>r.AprID===470).FreshPrice);
  const c=values(d);
  d.tables.ECN[0].InterestRate+=1;
  near(values(d).FreeBudget,c.FreeBudget-6666375/8.7);
});

test('NP 80 is unresolved by default: no invented egg disposition or firewood treatment',()=>{
  const d=farm(80),original=structuredClone(d), r=evaluate(d);
  assert.ok(r.warnings.some(w=>w.includes('APR 479')));
  assert.ok(r.warnings.some(w=>w.includes('ToFireWood')));
  assert.ok(r.metrics.every(m=>m.value===null&&m.status==='unavailable'&&m.reason));
  assert.equal(values(d,{firewood:'deduct'}).FreeBudget,null);
  assert.deepEqual(d,original);
  d.tables.APR.find(r=>r.AprID===479).FullSelfSupply=false;
  assert.equal(values(d).FarmIncome,null);
  assert.equal(values(d,{firewood:'other'}).FreeBudget,null);
});

test('NP what-ifs: compare only published rounding, preserve the food discrepancy and sensitivity',()=>{
  const d=farm(80), egg=d.tables.APR.find(r=>r.AprID===479), rate=22712.13;
  // This is a user-declared scenario, not an inferred property of the file.
  egg.FullSelfSupply=false;
  const keep=values(d,{firewood:'retain'}), deduct=values(d,{firewood:'deduct'});
  near(keep.FarmIncome,70040925.322662);near(keep.FreeBudget,41116492.31095);
  near(deduct.FirewoodValue,(1010+1505)/.915*500);
  near(keep.FreeBudget-deduct.FreeBudget,deduct.FirewoodValue);
  near(deduct.FarmIncome,68666608.38277128);
  near(deduct.FoodCosts,26535100.011712);
  near(deduct.FreeBudget,39742175.37105929);
  assert.equal(Math.round(deduct.FarmIncome/rate),3023);
  assert.equal(Math.round(deduct.FreeBudget/rate),1750);
  assert.equal(Math.round(deduct.FoodCosts/rate),1168);
  assert.notEqual(Math.round(deduct.FoodCosts/rate),3356);
  egg.FullSelfSupply=true;egg.ToHomeUse=1;
  near(values(d,{firewood:'deduct'}).FreeBudget,deduct.FreeBudget-2190000);
});

test('missing, conflicting and out-of-profile inputs do not become zeros or native estimates',()=>{
  for(const change of [
    d=>{delete d.provenance;},d=>{d.provenance.farmDBSHA256='other';},
    d=>{d.tables.ECN[0].Currenc='EUR';},d=>{delete d.tables.BLD;},
    d=>{d.tables.MCH=[{MchID:1}];},d=>{d.tables.ARR=[{ArrID:1,AnmID:444,RepID:445}];},
    d=>{d.tables.HMR[0]._Number=2;},d=>{d.tables.MAN[0].ProducedAtSite='E';},
    d=>{d.tables.CRP[0].Subsidies=1;},d=>{d.tables.ANM[0].AnimalCosts=500;},
    d=>{d.tables.PRD[0].ToEnergyProduction=1;},d=>{d.tables.APR[0].MarketableProportion=.9;},
    d=>{d.tables.FRT[0].Price=null;},d=>{d.tables.CFR=[];},d=>{d.tables.HHD[0].Expenditures=-1;},
    d=>{d.tables.PRD[0].FreshPrice=Number.MAX_VALUE;},
    d=>{d.tables.PRD.find(r=>r.PrdID===3187).ToHomeUse=1;},
    d=>{d.tables.ECN[0].HiredRegularLabor=1e6;}
  ]) {
    const d=farm();change(d);
    const r=evaluate(d);
    assert.ok(r.warnings.length>0,change.toString());
    assert.equal(r.modules.StudyBudget.FreeBudget,null,change.toString());
  }
});

test('study profile rejects invalid DM, priced residue disposal, carcass overflow and silently deleted products',()=>{
  for (const change of [
    d=>{d.tables.PRD.find(p=>p.PrdID===3187).DMContent=0;},
    d=>{d.tables.PRD.find(p=>p.PrdID===3189).FreshPrice=10000;},
    d=>{d.tables.ANM.find(p=>p.AnmID===444).Carcass=120;},
    d=>{d.tables.APR=d.tables.APR.filter(p=>p.AprID!==469);},
    d=>{d.tables.APR[0].AprID=8888;},
    d=>{d.farmId=90;for(const rows of Object.values(d.tables))for(const row of rows)if('FrmID' in row)row.FrmID=90;}
  ]) {
    const d=farm();change(d);
    assert.equal(values(d).FreeBudget,null,change.toString());
  }
  const shuffled=farm();
  for(const rows of Object.values(shuffled.tables))rows.reverse();
  near(values(shuffled).FreeBudget,61895117.19155);
});
