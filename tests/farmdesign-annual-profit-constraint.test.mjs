import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {PROFIT_POINTER,reviewAnnualOperatingProfit,compareArchivedOperatingProfit} from '../src/farmdesign/annual-profit-constraint.js';

const draft={coverage:'yes',finance:'yes','currency-mode':'literal-source-only','currency-source':'USD',
  'no-other-ledgers':'yes','FRT-0':'kg/kg','PST-0':'litre/litre'};
function fixture(change={}){
  const {data:d}=syntheticAnnualExample();
  d.tables.FRT[0].Price=2;
  d.optimization={variables:[],indicators:[{
    CasID:d.farmId,OuvID:42,EntityType:'EconomicResults',ObjName:'EconomicResults',Variable:'OperatingProfit',
    Objective:true,Direction:1,Constrain:true,Minimum:0,Maximum:470,Original:77777,...change
  }]};
  return d;
}
const run=(d,change={})=>runAnnualTrial(d,annualDeclaration(d,{...draft,...change}));
const review=async(d,change)=>reviewAnnualOperatingProfit(d,await run(d,change));
const reject=(promise,code)=>assert.rejects(promise,{code});

function mixed(){
  const d=fixture(),t=d.tables;
  Object.assign(t.ECN[0],{InterestRate:10,OtherAnimalCosts:16});
  Object.assign(t.PRD[0],{ToAnimals:5,ToBedding:3,ToSoil:2});
  t.MCH.push({FrmID:d.farmId,MchID:1,MchNumber:2,Price:1000,Depreciation:10,OperationalCosts:5});
  t.BLD.push({FrmID:d.farmId,BldID:1,BldNumber:1,Price:2000,Depreciation:7,OperationalCosts:3});
  t.ANM.push({FrmID:d.farmId,AnmID:1,AnmNumber:2,ReplacementRate:0,AnimalCosts:0,Weight:500,
    Carcass:60,CarcassPrice:3,RegularLabour:2,CasualLabour:3,RegularLaborString:'',CasualLaborString:''});
  t.APR.push({FrmID:d.farmId,AprID:1,AnmID:1,ProductType:'Milk',Production:5,MarketableProportion:0.8,
    FreshPrice:2,ToAnimals:2,ToHomeUse:0,FractionNonGrazPeriod:0.2,FullSelfSupply:false});
  return d;
}

test('annual profit uses the whole farm, not profit per ha, free budget or saved Original; no solver access',async()=>{
  const d=fixture(),trial=await run(d),before=structuredClone({d,trial});
  const r=await reviewAnnualOperatingProfit(d,trial);
  assert.deepEqual({d,trial},before);
  assert.equal(r.outputIndicator.key,PROFIT_POINTER);
  assert.equal(r.outputIndicator.direction,'max');
  assert.equal(r.metricKey,'EconResults.OperatingProfit');
  assert.equal(r.value,470);assert.equal(r.unit,'USD/year');assert.equal(r.status,'within');
  assert.equal(trial.result.diagnostics['EconResults.OperatingProfitPerHa'],235);
  assert.equal(trial.result.diagnostics['Budget.FreeBudget'],446);
  assert.equal(r.ledger.GrossMarginCrops,584);assert.equal(r.ledger.ManureCosts,50);
  assert.equal(r.ledger.PesticideCosts,8);assert.equal(r.ledger.RegularLabourCosts,24);
  assert.equal(r.ledger.CasualLabourCosts,10);assert.equal(Object.keys(r.ledger).length,19);
  for(const k of ['native','nativeParity','searchEligible','verifiedForEdits'])assert.equal(r[k],false);
  assert.equal(r.ranking,'not-assessed');assert.equal(r.wholeFarmFeasibility,'not-assessed');
  assert.equal(r.objectivesNotRanked,1);assert.equal(r.otherLimitsNotChecked,0);
  assert.match(r.sourceRunDigest,/^[a-f0-9]{64}$/);assert.equal(r.sourceInputDigest,trial.sourceInputDigest);
});

test('mixed enterprise: all nine cost terms and the animal subledger are reconciled once',async()=>{
  const d=mixed(),r=await review(d);
  assert.deepEqual(r.ledger,{
    GrossMarginCrops:584,GrossMarginAnimals:5592,GeneralCosts:12,LandCosts:10,EquipmentCosts:420,
    BuildingCosts:300,PesticideCosts:8,ManureCosts:50,GreenManureCosts:12,RegularLabourCosts:24,CasualLabourCosts:10,
    'AnimalMargins.Returns':5840,'AnimalMargins.FeedCosts':34,'AnimalMargins.BeddingCosts':18,
    'AnimalMargins.AnimalCosts':0,'AnimalMargins.InterestCosts':180,'AnimalMargins.OtherCosts':16,
    'AnimalMargins.Margin':5592,OperatingProfit:5330
  });
  d.tables.ECN[0].GeneralCosts+=75;
  assert.equal((await review(d)).value,r.value-75);
  d.tables.PRD[0].ToHomeUse+=1;
  assert.equal((await review(d)).value,r.value-75);
  d.tables.PST[0].Amount+=1;
  assert.equal((await review(d)).value,r.value-79);
  d.tables.APR[0].FreshPrice+=1;
  assert.equal((await review(d)).value,r.value-79+2918);
});

test('inclusive limits, signed losses, a constraint-only declaration, and no tolerance in the bound decision',async()=>{
  for(const [min,max,want] of [[0,470,'within'],[470,470,'within'],[470,900,'within'],
    [470+1e-10,800,'below'],[-100,470-1e-10,'above']]){
    const d=fixture({Minimum:min,Maximum:max,Objective:false});
    const r=await review(d);
    assert.equal(r.status,want);assert.equal(r.outputIndicator.direction,null);
    assert.equal(r.objectivesNotRanked,0);
  }
  const d=fixture({Minimum:-30,Maximum:0});
  d.tables.ECN[0].GeneralCosts+=500;const r=await review(d);
  assert.equal(r.value,-30);assert.equal(r.status,'within');
});

test('do not borrow another pointer, objective-only declaration, cross-project row, missing bounds or duplicate',async()=>{
  for(const edit of [{Constrain:false},{Variable:'OperatingProfitPerHa'},{ObjName:'Other'},
    {EntityType:'Budget',Variable:'FreeBudget'}]){
    await reject(review(fixture(edit)),'no-active-operating-profit-limit');
  }
  for(const [edit,reason] of [[{CasID:13},'different-case'],[{Minimum:null},'invalid-limits'],
    [{Maximum:-5},'invalid-limits'],[{Direction:0},'invalid-direction'],[{Constrain:1},'invalid-role']]){
    await reject(review(fixture(edit)),reason);
  }
  const d=fixture(),rows=d.optimization.indicators;
  rows.push({...rows[0],OuvID:47});
  await reject(review(d),'ambiguous-indicator');
});

test('source labels must match exactly; every price needs confirmation; never turn a converted cost into an original limit',async()=>{
  for(const change of [{finance:''},{'currency-source':'usd'},{'no-other-ledgers':''},{'FRT-0':''},{'PST-0':''}]){
    await reject(review(fixture(),change),'unavailable-profit');
  }
  for(const key of ['FRT-0','PST-0']){
    const d=fixture(),trial=await run(d,{[key]:'kg/tonne'});
    assert.equal(trial.result.supported,'annual-labour-and-budget');
    await reject(reviewAnnualOperatingProfit(d,trial),'different-price-basis');
  }
  const d=fixture();d.tables.ECN[0].Currenc='Budget tokens';
  const r=await review(d,{'currency-source':'Budget tokens','PST-0':'kg/kg'});
  assert.equal(r.unit,'Budget tokens/year');assert.equal(r.value,470);
  assert.ok(r.warnings.includes('literal-source-currency-not-convertible'));
  d.tables.ECN[0].Currenc=null;await reject(review(d),'unavailable-profit');
});

test('no silent zero for missing costs, joins, household accounts, replacement herds or unsupported products',async()=>{
  for(const [table,key] of [['ECN','GeneralCosts'],['ECN','CasualLabourPrice'],['CRP','ContractWorkCosts'],
    ['CRP','Costs'],['FRT','Price'],['PST','Price'],['PRD','FreshPrice'],['PRD','ToHomeUse'],
    ['MCH','Depreciation'],['BLD','OperationalCosts'],['ANM','AnimalCosts'],['APR','Production']]){
    const d=mixed();delete d.tables[table][0][key];await reject(review(d),'unavailable-profit');
  }
  for(const change of [t=>t.CFR.push({CfrID:1,CrpID:1,FrtID:1,Amount:2}),
    t=>t.CPR.push({CprID:1,CrpID:1,PstID:1,ApplicationRate:1}),t=>t.HHD[0].Pension=12,
    t=>t.ANM[0].AnimalCosts=11,t=>t.APR[0].FullSelfSupply=true,t=>t.ECN[0].OtherLabourCosts=5,
    t=>t.PRD[0].DMContent=0,t=>t.PRD.length=0]){
    const d=mixed();change(d.tables);await reject(review(d),'unavailable-profit');
  }
  const noProduct=mixed();noProduct.tables.APR=[];await reject(review(noProduct),'unsupported-profit-herd');
  for(const change of [{FractionNonGrazPeriod:null},{ProductType:'eggs'},{ProductType:'Meat'}]){
    const d=mixed();Object.assign(d.tables.APR[0],change);await reject(review(d),'unsupported-profit-product');
  }
  const unassigned=fixture();
  Object.assign(unassigned.tables.PRD[0],{FullSelfSupply:true,ToHomeUse:0});
  await reject(review(unassigned,{'no-allocation-0':'yes'}),'unallocated-self-supply');
  const manure=mixed();
  manure.tables.MAN.push({FrmID:manure.farmId,ManID:1,ProducedAtSite:'P',Price:2,FullSelfSupply:true,
    ProportionAtSite:1,FractionToSoil:1,FractionBeddingMaterial:0,FractionToFirewood:0,FractionToBiogas:0});
  assert.equal((await review(manure)).value,5330);
  manure.tables.MAN[0].FullSelfSupply=false;
  await reject(review(manure),'unconfirmed-manure-cost');
  delete manure.tables.MAN[0].Price;
  await reject(review(manure),'unconfirmed-manure-cost');
});

test('changing a declaration, input, limit, metric or economic diagnostic invalidates a saved result',async()=>{
  const d=fixture(),r=await run(d);
  await reject(reviewAnnualOperatingProfit(d,null),'missing-annual-confirmation');
  for(const edit of [d=>d.tables.ECN[0].GeneralCosts++,d=>d.optimization.indicators[0].Maximum++]){
    const other=structuredClone(d);edit(other);await reject(reviewAnnualOperatingProfit(other,r),'stale-annual-result');
  }
  const obsolete=structuredClone(d);obsolete.provenance.version='4.21.5.0';
  await reject(reviewAnnualOperatingProfit(obsolete,r),'unsupported-annual-origin');
  for(const edit of [r=>r.result.metrics.find(m=>m.key==='EconResults.OperatingProfit').value++,
      r=>r.result.diagnostics['EconResults.ManureCosts']++,r=>r.result.currencyIdentity='guess',
      r=>r.declaration.finance.currency.sourceLabel='EUR',r=>r.result.diagnostics['Budget.FreeBudget']++]){
    const forged=structuredClone(r);edit(forged);
    await reject(reviewAnnualOperatingProfit(d,forged),'inconsistent-annual-result');
  }
});

// Protocol-only synthetic archive. No private course inputs or outputs.
async function pair(){
  const d=fixture(),h='a'.repeat(64);
  Object.assign(d.provenance,{archiveSHA256:h,farmDBSHA256:h,heuristicsDBSHA256:h});
  const trial=await run(d),input=Buffer.from('\uFEFF'+JSON.stringify(d));
  const econ={AnimalMargins:{}};
  for(const [key,v] of Object.entries(trial.result.diagnostics)){
    if(key.startsWith('EconResults.AnimalMargins.'))econ.AnimalMargins[key.split('.').at(-1)]=v;
    else if(key.startsWith('EconResults.'))econ[key.split('.').at(-1)]=v;
  }
  const r={native:true,engineVersion:'4.21.7.0',farmId:d.farmId,runtimeOptions:d.runtimeOptions,
    inputDigest:createHash('sha256').update(input).digest('hex'),modules:{EconResults:econ},
    identity:{version:'4.21.7.0',archiveSHA256:h,hashes:Object.fromEntries(
      ['Bin/FarmDESIGN.exe','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Input/FarmDB.mdb','Input/de.mdb'].map(k=>[k,h]))},
    metrics:[{key:PROFIT_POINTER,value:470,native:true,unit:'USD/year',status:'finite',isObjective:true,direction:1}],
    constraints:[{key:PROFIT_POINTER,value:470,enabled:true,status:'finite',minimum:0,maximum:470}]};
  const compare=()=>compareArchivedOperatingProfit(d,trial,input,Buffer.from(JSON.stringify(r)));
  return {r,d,compare};
}
test('local archive replay ties exact input to output, units, roles, constraints and every ledger term',async()=>{
  const {r,compare}=await pair();
  const {comparison:c}=await compare();assert.equal(c.terms.length,19);
  assert(c.allTermsWithinTolerance&&c.bitIdentical&&c.boundStatusMatches);
  r.modules.EconResults.BuildingCosts=0.02;
  const mismatch=(await compare()).comparison;
  assert(mismatch.bitIdentical&&!mismatch.allTermsWithinTolerance);
  assert.deepEqual(mismatch.terms.filter(x=>!x.withinTolerance).map(x=>x.key),['BuildingCosts']);
  r.modules.EconResults.BuildingCosts=0;
  for(const item of [r.modules.EconResults,r.metrics[0],r.constraints[0]]){
    item[item===r.modules.EconResults?'OperatingProfit':'value']=470+1e-10;
  }
  const near=(await compare()).comparison;
  assert(near.withinTolerance&&!near.bitIdentical&&!near.boundStatusMatches);
  assert.equal(near.referenceStatus,'above');
});
test('contradictory native proof cannot establish a comparison',async()=>{
  for(const [edit,code] of [
    [r=>r.inputDigest='b'.repeat(64),'original-input-hash'],
    [r=>r.metrics[0].unit='EUR/year','unmatched-annual-reference'],
    [r=>r.metrics[0].direction=-1,'unmatched-profit-reference'],
    [r=>r.modules.EconResults.OperatingProfit=600,'unmatched-profit-reference'],
    [r=>delete r.modules.EconResults.AnimalMargins.FeedCosts,'missing-profit-reference-term'],
    [r=>r.constraints[0].maximum++,'reference-bound-conflict'],
    [r=>r.constraints[0].enabled=false,'reference-value-conflict']]){
    const {r,compare}=await pair();edit(r);await reject(compare(),code);
  }
});
