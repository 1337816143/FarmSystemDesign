import test from 'node:test';
import assert from 'node:assert/strict';
import {costFixture as make,costDraft} from './fixtures/farmdesign-enterprise-costs.mjs';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {declareAnnualProductUnits} from '../src/farmdesign/annual-product-ledgers.js';
import {declareEnterpriseCostUnits,reviewEnterpriseCosts} from '../src/farmdesign/annual-enterprise-costs.js';

async function inputs(d=make(),extra={}){
  const annual=await runAnnualTrial(d,annualDeclaration(d,{...costDraft(),...extra}));
  return [d,annual,await declareAnnualProductUnits(annual,true),await declareEnterpriseCostUnits(annual,true)];
}
const get=async(...args)=>reviewEnterpriseCosts(...await inputs(...args));

test('eight additional limited annual numbers, including signed excess hours',async()=>{
  const r=await get();
  const e=r.entries;
  assert.deepEqual(e,{'AnimalMargins.MarginPerHa':5230,Depreciation:260,Interest:610,
    TotalVariableCosts:860,TotalVariableCostsWithLabor:1034,TotalFarmCosts:2261,
    OwnLabourCosts:290,ReturnToLabour:15125/34});
  assert.deepEqual(r.basis.hours.Casual,{required:24,hired:30,residual:-6,available:0});
  assert.equal(r.basis.hours.Regular.residual,40);
  assert.equal(r.basis.householdHours,34);
  assert.equal(r.basis.operatingProfit,15125);
  assert.equal(r.basis.casualShortfallCost,0);
  assert.deepEqual(r.units,{annual:'USD/year',perHa:'USD/ha/year',hourly:'USD/h',hours:'h/year',area:'ha'});
  assert.equal(r.nativeParity,false);assert.equal(r.searchEligible,false);
  assert.equal(r.verifiedForEdits,false);assert.equal(r.wholeFarmFeasibility,'not-assessed');
  assert.equal(r.ranking,'not-assessed');
  assert.ok(!Object.hasOwn(e,'GrossMarginCropsRisk'));
});

test('the interest memo does not replace or duplicate the embedded charges',async()=>{
  const d=make(),a=await get(d);
  d.tables.MCH[0].MchNumber++;
  const b=await get(d);
  assert.equal(b.entries.Depreciation-a.entries.Depreciation,100);
  assert.equal(b.entries.Interest-a.entries.Interest,50);
  assert.equal(b.entries.TotalFarmCosts-a.entries.TotalFarmCosts,210);
  assert.equal(b.basis.operatingProfit-a.basis.operatingProfit,-210);
  d.tables.BLD[0].BldNumber++;
  const c=await get(d);
  assert.equal(c.entries.Interest-b.entries.Interest,150);
  assert.equal(c.entries.Depreciation-b.entries.Depreciation,60);
  assert.equal(c.entries.TotalFarmCosts-b.entries.TotalFarmCosts,420);
  d.tables.ECN[0].InterestRate=0;
  assert.equal((await get(d)).entries.Interest,0);
});

test('a casual shortfall is charged once and does not rewrite the budget profit',async()=>{
  const d=make();d.tables.ECN[0].HiredCasualLabor=18;
  const a=await get(d);
  assert.equal(a.basis.casualShortfallCost,30);
  assert.equal(a.basis.householdHours,46);
  assert.equal(a.basis.operatingProfit,15185);
  assert.equal(a.entries.ReturnToLabour,15185/46);
  assert.equal(a.entries.TotalVariableCostsWithLabor,1004);
  assert.equal(a.entries.TotalFarmCosts,2231);
  assert.equal(a.entries.OwnLabourCosts,320);
  d.tables.ECN[0].HiredCasualLabor=24;
  const b=await get(d);
  assert.equal(b.basis.casualShortfallCost,0);
  assert.equal(b.entries.TotalFarmCosts,2231);
  assert.equal(b.entries.TotalVariableCostsWithLabor,1004);
});

test('a separate cost affects total costs and the hourly return only',async()=>{
  const d=make(),a=await get(d);
  d.tables.ECN[0].GeneralCosts+=1000;
  const b=await get(d);
  assert.deepEqual(b.entries,{...a.entries,TotalFarmCosts:3261,ReturnToLabour:14125/34});
  d.tables.ECN[0].GeneralCosts+=20000;
  const c=await get(d);
  assert.equal(c.entries.ReturnToLabour,null);
  assert.equal(c.labourRestriction,'negative-profit');
  assert.equal(c.entries.TotalFarmCosts,23261);
});

test('unsupported labour allocations are blank, not zero; independent lines survive',async()=>{
  const cases=[
    ['ECN','HiredCasualLabor',64,'household-denominator'],
    ['ECN','HiredCasualLabor',69,'household-denominator'],
    ['ECN','HiredRegularLabor',44,'regular-allocation'],
    ['HMR','RegularLaborInput',30,'regular-allocation'],
    ['HMR','CasualLaborInput',2,'casual-availability'],
    ['ECN','CasualLabourPrice',0,'labour-basis'],
    ['ECN','RegularLabourPrice',0.25,'negative-household-charge']
  ];
  for(const [table,k,value,why] of cases){
    const d=make();d.tables[table][0][k]=value;
    const r=await get(d);
    assert.equal(r.labourRestriction,why);
    assert.equal(r.basis.casualShortfallCost,null);
    for(const key of ['TotalVariableCostsWithLabor','OwnLabourCosts','TotalFarmCosts','ReturnToLabour'])
      assert.equal(r.entries[key],null);
    assert.equal(r.entries.TotalVariableCosts,860);
    assert.equal(r.entries.Depreciation,260);
  }
});

test('no implied hourly or annual units and no stale currency or ledger',async()=>{
  const args=await inputs();
  await assert.rejects(declareEnterpriseCostUnits(args[1],false),{code:'cost-units'});
  for(const p of ['assets','work','labourPrice']){
    const t=structuredClone(args);t[3].units[p]='other';
    await assert.rejects(reviewEnterpriseCosts(...t),{code:'cost-units'});
  }
  const stale=structuredClone(args);stale[0].tables.MCH[0].Price+=1;
  await assert.rejects(reviewEnterpriseCosts(...stale),{code:'stale-annual-result'});
  const tamper=structuredClone(args);tamper[1].result.diagnostics['Labour.HouseholdFarmLabor']+=1;
  tamper[2]=await declareAnnualProductUnits(tamper[1],true);
  tamper[3]=await declareEnterpriseCostUnits(tamper[1],true);
  await assert.rejects(reviewEnterpriseCosts(...tamper),{code:'inconsistent-annual-result'});
  const m=make();m.tables.HMR[0].CasualLaborInput=null;
  await assert.rejects(get(m));
  assert.equal((await get(m,{'blank-casual':'yes'})).entries.OwnLabourCosts,290);
  await assert.rejects(get(make(),{'FRT-0':'kg/metric-tonne'}));
});

test('unvalidated mixed-farm, unsupported prices and direct costs fail closed',async()=>{
  for(const key of ['BLD','MCH']){
    const d=make();d.tables[key]=[];
    await assert.rejects(get(d),{code:'cost-mixed-profile'});
  }
  for(const [tab,k,v] of [['ECN','Currenc',''],['ANM','AnimalCosts',1],['ECN','OtherLabourCosts',1],
    ['MCH','Price',null],['MCH','Depreciation',-1],['ECN','InterestRate',undefined],['HMR','RegularLaborInput',null]]){
    const d=make();d.tables[tab][0][k]=v;await assert.rejects(get(d));
  }
  const d=make();d.tables.MCH[0].Price=Number.MIN_VALUE;
  await assert.rejects(get(d),{code:'cost-underflow'});
});
