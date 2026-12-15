import {calculatePeriodIntakeAndStructure,inspectIntakeStructureBounds,FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import assert from 'node:assert/strict';
const isClose=(a,b)=>assert.ok(Math.abs(a-b)<1e-12);
const d={farmId:1,tables:{
 FRM:[{IntakeSystem:'DMI'}],CRP:[{CrpID:1}],RCR:[{CrpID:1,Area:2}],ANM:[
  {AnmID:1,LengthGrazingPeriod:100,Whereabouts:'8760|0|0|0',OffFarmString:Array(24).fill('0').join('@'),Weight:100,EDMFactor:2,STRFactor:.5}
 ],PRD:[{CrpID:1,FullSelfSupply:true,ToAnimals:1,ToSoil:1,ToBedding:0,ToHomeUse:0,ToBurning:0,ToFireWood:0,
  ToEnergyProduction:0,FreshYield:1000,DMContent:50,FractionNonGrazPeriod:.25,FeedLoss:20,
  SaturationValue:.8,StructureValue:-.2}],
 APR:[{AnmID:1,FullSelfSupply:false,ToAnimals:80,DMContent:25,FractionNonGrazPeriod:.25}]
 },optimization:{indicators:[
  {CasID:1,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'EDM',Constrain:true,Minimum:-25,Maximum:-20},
  {CasID:1,EntityType:'sFeed',ObjName:'NonGrazingPeriod.Deviation',Variable:'STR',Constrain:true,Minimum:0,Maximum:50},
  {CasID:1,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'TDN',Constrain:true,Minimum:0,Maximum:50},
  {CasID:2,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'EDM',Constrain:true,Minimum:0,Maximum:50}
 ]}};
const c={schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,certifiedNoProductCropIds:[]};
const run=(value,claim=c)=>({...calculatePeriodIntakeAndStructure(value.tables,new Map([[1,2]]),claim),farmId:value.farmId});
const z=run(d);
assert.equal(z.searchEligible,false);
assert.deepEqual(z.periods.map(p=>p.period),['GrazingPeriod','NonGrazingPeriod']);
assert.deepEqual(z.periods.map(p=>Object.values(p.indicators).map(x=>[x.available,x.required])),[[[255,400],[-60,200]],[[85,1060],[-20,530]]]);
isClose(z.periods[0].indicators.EDM.deviationPercent,-36.25);isClose(z.periods[0].indicators.STR.deviationPercent,-130);
isClose(z.periods[1].indicators.EDM.deviationPercent,-91.98113207547169);
assert.deepEqual(inspectIntakeStructureBounds(d,z).map(r=>r.status),['outside','outside']);
assert.equal(inspectIntakeStructureBounds({...d,farmId:4},z).length,0);
assert.throws(()=>run(d,{...c,sourceComplete:false}),{code:'feed-coverage-unconfirmed'});
assert.throws(()=>run(d,{...c,units:{}}),{code:'feed-units-unconfirmed'});
let local=structuredClone(d);local.tables.ANM[0].OffFarmString='1@'+Array(23).fill('0').join('@');
assert.throws(()=>run(local),{code:'off-farm-or-unverified-periods'});
local=structuredClone(d);local.tables.PRD=[];assert.throws(()=>run(local),{code:'feed-no-crop-product-coverage'});
local=structuredClone(d);local.tables.ANM[0].Weight=0;assert.equal(run(local).periods[0].indicators.EDM.deviationPercent,null);
local=structuredClone(d);local.tables.APR[0]={...local.tables.APR[0],ToAnimals:0,ToHomeUse:0,FullSelfSupply:true,Production:1,MarketableProportion:1};
assert.throws(()=>run(local),{code:'unverified-animal-full-self-supply'});
console.log('synthetic checks passed');
