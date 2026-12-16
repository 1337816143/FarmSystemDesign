import test from 'node:test';
import assert from 'node:assert/strict';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {reviewAnnualProfitOnly,reviewAnnualOperatingProfit} from '../src/farmdesign/annual-profit-constraint.js';
import {reviewTrialWithObjectives} from '../src/farmdesign/native-objective-review.js';
import {digest} from '../src/farmdesign/document.js';

function fixture(){
  const {data:d}=syntheticAnnualExample(),t=d.tables;
  Object.assign(t.PRD[0],{ToHomeUse:0,FullSelfSupply:true});
  t.FRT[0].Price=2;
  t.ANM.push({FrmID:d.farmId,AnmID:1,AnmNumber:2,ReplacementRate:0,AnimalCosts:0,
    Weight:2,Carcass:60,CarcassPrice:3,RegularLabour:2,CasualLabour:3,
    RegularLaborString:'',CasualLaborString:''});
  t.APR.push({FrmID:d.farmId,AprID:1,AnmID:1,ProductType:'Eggs',Production:0,
    MarketableProportion:1,FreshPrice:3,ToAnimals:0,ToHomeUse:0,FractionNonGrazPeriod:0,
    FullSelfSupply:false});
  d.optimization={variables:[],indicators:[{CasID:d.farmId,OuvID:42,EntityType:'EconomicResults',
    ObjName:'EconomicResults',Variable:'OperatingProfit',Objective:true,Direction:1,Weight:0,
    Constrain:false,Minimum:0,Maximum:1,Original:9999}]};
  return d;
}
const setting={coverage:'yes',finance:'yes','currency-mode':'literal-source-only','currency-source':'USD',
  'no-other-ledgers':'yes','FRT-0':'kg/kg','PST-0':'litre/litre','no-allocation-0':'yes'};
const run=(d,opt={})=>runAnnualTrial(d,annualDeclaration(d,{...setting,...opt}));
const trial=async(d,opt)=>reviewAnnualProfitOnly(d,await run(d,opt));
const request=async d=>({inputDigest:await digest(d),farmId:d.farmId,changes:[]});

test('price times unassigned production remains crop output value; an inactive egg line contributes nothing',async()=>{
  const d=fixture(),copy=structuredClone(d),profitRun=await run(d);
  const result=await trial(d);
  assert.equal(result.ledger.GrossMarginCrops,2*(3*100+2-7-3));
  assert.equal(result.ledger['AnimalMargins.Returns'],0);
  assert.equal(result.ledger['AnimalMargins.FeedCosts'],0);
  assert.equal(result.ledger.GrossMarginAnimals,0);
  assert.equal(result.value,584-12-10-50-8-24-10);
  assert.equal(result.unit,'USD/year');
  assert.equal(result.status,null);assert.equal(result.searchEligible,false);
  assert(result.warnings.includes('declared-no-allocation-is-not-sale'));
  const r=await reviewTrialWithObjectives(d,await request(d),{profitRun});
  assert.equal(r.objectives.rows[0].value,result.value);
  assert.equal(r.objectives.rows[0].limitStatus,null);
  assert.equal(r.review.counts.constraints,0);assert.equal(r.objectives.counts.objectiveOnly,1);
  assert.deepEqual(copy,d);
});

test('every self-supplied product with no explicit use needs separate confirmation',async()=>{
  const d=fixture(),t=d.tables;
  t.PRD.push({...t.PRD[0],PrdID:2,FreshPrice:1});
  await assert.rejects(trial(d),{code:'unavailable-profit'});
  await assert.rejects(trial(d,{'no-allocation-0':'','no-allocation-1':'yes'}),{code:'unavailable-profit'});
  const r=await trial(d,{'no-allocation-1':'yes'});
  assert.equal(r.value,670);
  const a=await run(d,{'no-allocation-1':'yes'});
  a.declaration.finance.noAllocationProductIds=[1,1];
  await assert.rejects(reviewAnnualProfitOnly(d,a));
  for(const k of ['ToHomeUse','ToAnimals','ToSoil','ToFireWood','ToBedding','ToEnergyProduction','ToBurning']){
    const x=fixture();
    delete x.tables.PRD[0][k];
    await assert.rejects(trial(x));
  }
});

test('positive eggs or nonzero destinations cannot be masked by a zero price, market fraction or output',async()=>{
  for(const v of [{Production:1},{Production:Number.MIN_VALUE,FreshPrice:0},{Production:1,MarketableProportion:0},
    {Production:null},{ToAnimals:2},{ToHomeUse:1},{ToHomeUse:null},{FractionNonGrazPeriod:0.1},
    {ProductType:'Wool'},{FullSelfSupply:true},{MarketableProportion:0.5},{MarketableProportion:null},
    {FreshPrice:null},{Production:-1},{ToAnimals:-1}]){
    const d=fixture();Object.assign(d.tables.APR[0],v);
    await assert.rejects(trial(d));
  }
  const d=fixture();d.tables.APR[0].FreshPrice=777;
  assert.equal((await trial(d)).value,470);
});

test('active limits, unsupported cost paths and missing units stay out of this extension',async()=>{
  const d=fixture();d.optimization.indicators[0].Constrain=true;
  await assert.rejects(trial(d),{code:'unsupported-profit-objective'});
  await assert.rejects(reviewAnnualOperatingProfit(d,await run(d)),{code:'unallocated-self-supply'});
  d.tables.PRD[0].FullSelfSupply=false;
  await assert.rejects(reviewAnnualOperatingProfit(d,await run(d)),{code:'unsupported-profit-product'});
  for(const v of [x=>x.ECN[0].Currenc='',x=>x.APR.length=0,x=>x.PRD[0].SaleAmount=100,
    x=>x.CFR.push({CfrID:1,CrpID:1,FrtID:1,Amount:2}),x=>x.HHD[0].Pension=3,x=>x.ANM[0].AnimalCosts=2]){
    const bad=fixture();v(bad.tables);await assert.rejects(trial(bad));
  }
  await assert.rejects(trial(fixture(),{'no-other-ledgers':''}));
  await assert.rejects(trial(fixture(),{'currency-source':'EUR'}));
  await assert.rejects(trial(fixture(),{'FRT-0':'kg/tonne'}));
});

test('changing a price or destination invalidates old evidence and recomputes positive costs',async()=>{
  const d=fixture(),stale=await run(d);
  d.tables.PRD[0].FreshPrice=4;
  await assert.rejects(reviewAnnualProfitOnly(d,stale),{code:'stale-annual-result'});
  assert.equal((await trial(d)).value,670);
  const second=await run(d);
  d.tables.PRD[0].ToAnimals=1;
  await assert.rejects(reviewAnnualProfitOnly(d,second),{code:'stale-annual-result'});
  const paid=await trial(d);
  assert.equal(paid.ledger['AnimalMargins.FeedCosts'],800);
  assert.equal(paid.value,-130);
  assert(!paid.warnings.includes('declared-no-allocation-is-not-sale'));
  const forged=await run(d);forged.result.diagnostics['EconResults.OperatingProfit']=500;
  await assert.rejects(reviewAnnualProfitOnly(d,forged),{code:'inconsistent-annual-result'});
});
