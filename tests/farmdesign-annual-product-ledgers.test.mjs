import test from 'node:test';
import assert from 'node:assert/strict';
import {productLedgerFixture as make,productLedgerDraft} from './fixtures/farmdesign-product-ledgers.mjs';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {declareAnnualProductUnits,reviewAnnualProductLedgers} from '../src/farmdesign/annual-product-ledgers.js';

const run=(d,extra)=>runAnnualTrial(d,annualDeclaration(d,{...productLedgerDraft(),...extra}));
async function inputs(d=make(),extra={}){
  const annual=await run(d,extra);
  return [d,annual,await declareAnnualProductUnits(annual,true)];
}
const get=async(d,extra)=>reviewAnnualProductLedgers(...await inputs(d,extra));
const close=(a,b)=>assert.ok(Math.abs(a-b)<=1e-10,JSON.stringify([a,b]));
test('crop margins aggregate repeated crop area and products, add subsidies, and keep a loss signed',async()=>{
  const args=await inputs(),before=structuredClone(args);
  const r=await reviewAnnualProductLedgers(...args);
  assert.deepEqual(args,before);
  assert.equal(r.currency,'USD');
  assert.equal(r.units.price,'USD/kg-fresh');
  assert.deepEqual(r.cropMargins.map(a=>[a.CropName,a.area,a.Returns,a.Subsidies,a.CultivationCosts,
    a.ContractWorkCosts,a.Margin,a.MarginPerHa]),[
    ['Crop <A>',2,620,4,14,6,604,302],['Crop B',1,400,10,450,30,-70,-70],
    ['Unplanted',0,0,0,0,0,0,null]
  ]);
  assert.equal(args[1].result.diagnostics['EconResults.GrossMarginCrops'],534);
  assert.equal(r.nativeParity,false);assert.equal(r.verifiedForEdits,false);
  assert.equal(r.searchEligible,false);assert.equal(r.wholeFarmFeasibility,'not-assessed');
  assert.equal(r.ranking,'not-assessed');
});
test('crop use is dry mass; digester appears only in the ratio; a surplus is not a sale',async()=>{
  const r=await get();
  assert.deepEqual(r.cropProducts.map(a=>[a.id,a.AmountProduced,a.AmountUsed,a.energy,a.PurchaseSaleBalance,
    a.SelfSupply,a.Returns,a.ReturnsPerHa]),[
    [1,100,4,0,-96,25,600,300],[2,100,75,25,-25,1,400,400],
    [3,0,6,0,6,0,0,null],[4,10,0,0,-10,null,20,10]
  ]);
  const d=make();
  Object.assign(d.tables.PRD[0],{ToSoil:2,ToBedding:2,ToAnimals:2,ToEnergyProduction:15});
  const a=(await get(d)).cropProducts[0];
  assert.deepEqual([a.AmountUsed,a.demand,a.SelfSupply,a.PurchaseSaleBalance,a.Returns],[10,25,4,-90,600]);
});
test('animal products use marketable fresh mass, not slaughter head counts or consumption-adjusted sales',async()=>{
  const r=await get();
  const [milk,meat]=r.animalProducts;
  assert.deepEqual([milk.Name,milk.headCount,milk.FreshPrice,milk.AmountProduced,milk.AmountUsed,
    milk.PurchaseSaleBalance,milk.Returns],['Cattle.Milk',4,2,7300,4,-7296,14600]);
  close(meat.AmountProduced,438);close(meat.Returns,1752);
  const d=make();
  d.tables.APR[0].ToHomeUse=7300;
  const changed=(await get(d)).animalProducts[0];
  assert.equal(changed.PurchaseSaleBalance,3);
  assert.equal(changed.Returns,milk.Returns);
});
test('unit confirmation is required and binds the new detail to one current annual result',async()=>{
  const [d,a,claim]=await inputs();
  await assert.rejects(declareAnnualProductUnits(a,1),{code:'ledger-units'});
  await assert.rejects(reviewAnnualProductLedgers(d,a),{code:'ledger-units'});
  await assert.rejects(reviewAnnualProductLedgers(d,a,{...claim,units:{...claim.units,animalUse:'kg-DM/year'}}),
    {code:'ledger-units'});
  const b=structuredClone(a);
  b.result.diagnostics['EconResults.GrossMarginCrops']+=1;
  await assert.rejects(reviewAnnualProductLedgers(d,b,claim),{code:'ledger-units'});
  await assert.rejects(reviewAnnualProductLedgers(d,b,await declareAnnualProductUnits(b,true)),
    {code:'inconsistent-annual-result'});
  d.tables.PRD[0].FreshPrice+=3;
  await assert.rejects(reviewAnnualProductLedgers(d,a,claim),{code:'stale-annual-result'});
  await assert.rejects(reviewAnnualProductLedgers(d,await run(d),claim),{code:'ledger-units'});
});
test('goal-only permits explicit zero weights with value, never an implicit sale or invented amount',async()=>{
  const d=make();
  d.optimization.indicators[0].Constrain=false;
  d.tables.PRD[3].FullSelfSupply=true;
  await assert.rejects(get(d));
  const a=(await get(d,{'no-allocation-0':'yes'})).cropProducts[3];
  assert.deepEqual([a.AmountUsed,a.energy,a.Returns,a.SelfSupply],[0,0,20,null]);
  d.optimization.indicators[0].Constrain=true;
  await assert.rejects(get(d,{'no-allocation-0':'yes'}),{code:'unallocated-self-supply'});
});
test('do not turn missing data, alternative routes or a converted amount into a source amount',async()=>{
  for(const change of [
    t=>{delete t.PRD[0].FreshPrice;},t=>{delete t.PRD[1].ToAnimals;},
    t=>{delete t.APR[1].ToHomeUse;},t=>{delete t.CRP[0].Subsidies;},
    t=>{t.PRD[1].ToBurning=1;},t=>{t.PRD[1].ToFireWood=1;},
    t=>{t.ECN[0].Currenc='';},t=>{t.PRD[1].DMContent=0;},
    t=>{t.APR[0].MarketableProportion=.9;},t=>{t.APR[1].MarketableProportion=.9;},
    t=>{t.APR[1].ToAnimals=1;},t=>{t.APR[0].FullSelfSupply=true;},
    t=>{t.APR[0].ProductType='eggs';},t=>{t.APR[1].FractionNonGrazPeriod=-1;},
    t=>{t.PRD[0].FrmID=1234;},t=>{t.PRD[1].PrdID=1;},t=>{t.PRD[1].CrpID=77;},
    t=>{t.CRP[0].Name=' ';},t=>{t.ANM[0].Name='a\u202Eb';},t=>{delete t.PRD[0].Name;},
    t=>{t.APR[0].Name='x'.repeat(257);},t=>{t.PRD[0].DMContent=Number.MIN_VALUE;},
    t=>{t.PRD[0].ToSoil=Number.MAX_VALUE;}
  ]){
    const d=make();change(d.tables);await assert.rejects(get(d),String(change));
  }
  await assert.rejects(get(make(),{'PST-0':'kg/tonne'}),{code:'different-price-basis'});
});
test('zero-area absent products and no product declarations must be explicit',async()=>{
  const d=make();
  d.tables.PRD.splice(2,1);d.tables.RCR.push({...d.tables.RCR[0],RcrID:7,CrpID:3,Area:1});
  await assert.rejects(get(d));
  const r=await get(d,{'no-product-0':'yes'});
  assert.equal(r.cropMargins[2].Margin,-8);assert.equal(r.cropMargins[2].Returns,0);
});
test('an active source indicator is required; corrupted identity/row limits are not silently truncated',async()=>{
  const d=make();
  d.optimization.indicators=[];
  await assert.rejects(get(d));
  const f=make();
  f.provenance.version='4.21.5.0';
  await assert.rejects(get(f));
  const large=make();
  for(let i=0;i<242;i++)large.tables.PRD.push({...large.tables.PRD[0],PrdID:5+i});
  await assert.rejects(get(large),{code:'ledger-row-count'});
});
