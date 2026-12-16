import assert from 'node:assert/strict';
import test from 'node:test';
import {describeAnnualFeedEnergy,evaluateAnnualFeedEnergy,evaluateAnnualFeedIntake} from '../src/farmdesign/annual-structure.js';
import {feedDemo} from '../farmdesign-feed/demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS,calculatePeriodIntakeAndStructure} from '../src/farmdesign/annual-feed-intake.js';
import {FEED_ENERGY_SCHEMA,FEED_ENERGY_UNITS,calculatePeriodEnergyAndProtein,inspectEnergyProteinBounds} from '../src/farmdesign/annual-feed-energy.js';
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-9, String(x)+' != '+String(y));
const noOff=Array(24).fill('0').join('@');
const system='DMI; ME (MJ); CP; DMD auto';
const old='SV; NE (VEM); DVE; DMD auto';
const claims=()=>({intake:{schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
 certifiedNoProductCropIds:[]},energy:{schema:FEED_ENERGY_SCHEMA,energyAndProteinReviewed:true,units:FEED_ENERGY_UNITS,
 certifiedBlankFeedSystems:{ANM:[],PRD:[],APR:[]}}});
function fixture() {
 return {farmId:1,tables:{FRM:[{IntakeSystem:'DMI',EnergySystem:'ME',EnergyUnit:'MJ',ProteinSystem:'CP'}],CRP:[{CrpID:1}],
  RCR:[{CrpID:1,Area:2}],ANM:[{AnmID:1,LengthGrazingPeriod:100,Whereabouts:'7560|1200|0|0',OffFarmString:noOff,
   Weight:16,EDMFactor:2,STRFactor:.5,MEMaintenance:2,CPMaintenance:5,FeedEvaluationSystem:system}],
  PRD:[{PrdID:1,CrpID:1,FullSelfSupply:true,ToAnimals:1,ToSoil:1,ToBedding:0,ToHomeUse:0,ToBurning:0,ToFireWood:0,
   ToEnergyProduction:0,FreshYield:1000,DMContent:50,FractionNonGrazPeriod:.25,FeedLoss:20,
   SaturationValue:.8,StructureValue:-.2,VEM:12,DVE:100,FeedEvaluationSystem:system}],
  APR:[{AprID:1,AnmID:1,FullSelfSupply:false,ToAnimals:80,ToHomeUse:0,DMContent:25,FractionNonGrazPeriod:.25,
   ProductType:'Milk',Production:2,EnergyRequirement:3,ProteinRequirement:4,MarketableProportion:.5,
   VEM:7,DVE:27,FeedEvaluationSystem:system}]},optimization:{indicators:[
  {CasID:1,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'TDN',Constrain:true,Minimum:-20,Maximum:10},
  {CasID:1,EntityType:'sFeed',ObjName:'NonGrazingPeriod.Deviation',Variable:'CP',Constrain:true,Minimum:0,Maximum:40},
  {CasID:1,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'EDM',Constrain:true,Minimum:0,Maximum:40},
  {CasID:7,EntityType:'sFeed',ObjName:'GrazingPeriod.Deviation',Variable:'TDN',Constrain:true,Minimum:-20,Maximum:10}
 ]}};
}
const run=(d,claimsToUse=claims())=>({...calculatePeriodEnergyAndProtein(d.tables,new Map([[1,2]]),claimsToUse.intake,claimsToUse.energy),farmId:d.farmId});
test('generic MJ × dry/fresh use, metabolic maintenance, grazing and raw production',()=>{
 const d=fixture(),r=run(d);
 const [g,n]=r.periods.map(x=>x.indicators);
 assert.equal(r.feedSystem,'generic-me-mj-cp');assert.equal(r.searchEligible,false);
 assert.equal(g.TDN.unit,'GJ/year');assert.equal(g.CP.unit,'kg CP/year');
 close(g.TDN.available,4.02);close(n.TDN.available,1.34);close(g.CP.available,31.62);close(n.CP.available,10.54);
 close(g.TDN.required,4.72);close(n.TDN.required,11.66);close(g.CP.required,9.6);close(n.CP.required,25.44);
 close(g.TDN.deviationPercent,100*(4.02-4.72)/4.72);close(n.CP.deviationPercent,100*(10.54-25.44)/25.44);
 assert.deepEqual(inspectEnergyProteinBounds(d,r).map(x=>x.status),['within','outside']);
 assert.equal(inspectEnergyProteinBounds({...d,farmId:2},r).length,0);
 // Extension does not alter intake and structure.
 const s=calculatePeriodIntakeAndStructure(d.tables,new Map([[1,2]]),claims().intake);
 close(s.periods[0].indicators.EDM.available,255);
});
test('legacy VEM/DVE recovered milk constants differ from printed manual',()=>{
 const d=fixture(),a=d.tables.ANM[0],c=claims();
 d.tables.FRM[0]={IntakeSystem:'SV',EnergySystem:'NE',EnergyUnit:'VEM',ProteinSystem:'DVE'};
 Object.assign(a,{Weight:256,LengthGrazingPeriod:180,Whereabouts:'6600|2160|0|0',MEMaintenance:40,FeedEvaluationSystem:old});
 Object.assign(d.tables.PRD[0],{FeedEvaluationSystem:old,VEM:900,DVE:100});
 Object.assign(d.tables.APR[0],{FeedEvaluationSystem:old,Production:10,FatContent:4.3,ProteinContent:3.5,
  EnergyRequirement:0,ProteinRequirement:0,VEM:360,DVE:27.3});
 d.tables.APR.push({AprID:2,AnmID:1,FullSelfSupply:false,ToAnimals:0,ToHomeUse:0,DMContent:25,FractionNonGrazPeriod:0,
  ProductType:'Meat',Production:.25,EnergyRequirement:0,ProteinRequirement:0,VEM:0,DVE:0,FeedEvaluationSystem:old});
 assert.throws(()=>run(d,c),{code:'limited-dutch-profile-unconfirmed'});
 c.energy.dutchMilkProfileReviewed=true;
 const r=run(d,c),[g,n]=r.periods.map(x=>x.indicators);
 const fpcm=10.458, factor=.9925057, base=2560*factor;
 const milkEnergy=fpcm*442*factor, gainEnergy=800;
 const protein=(44+.2*256**.6)/.67+80+1.396*350+.000195*350**2;
 assert.equal(r.feedSystem,'dutch-vem-dve');
 assert.equal(g.TDN.unit,'kVEM/year');assert.equal(g.CP.unit,'kg DVE/year');
 close(g.TDN.available,291.6);close(n.TDN.available,97.2);
 close(g.TDN.required,(base*1.1+milkEnergy+gainEnergy)*.36);close(n.TDN.required,(base+milkEnergy+gainEnergy)*.37);
 close(g.CP.required,protein*.36);close(n.CP.required,protein*.37);
 d.tables.APR[0].EnergyRequirement=2;
 assert.throws(()=>run(d,c),{code:'manual-coefficients-with-dutch-profile'});
});
test('blocks conflicting/blank feed units and an incompatible profile',()=>{
 const d=fixture(),c=claims();
 d.tables.PRD[0].FeedEvaluationSystem='other';
 assert.throws(()=>run(d,c),{code:'conflicting-feed-evaluation-system'});
 d.tables.PRD[0].FeedEvaluationSystem='';
 assert.throws(()=>run(d,c),{code:'feed-system-rows-unconfirmed'});
 c.energy.certifiedBlankFeedSystems.PRD=[1];
 assert.equal(run(d,c).feedSystem,'generic-me-mj-cp');
 d.tables.FRM[0].EnergyUnit='kJ';
 assert.throws(()=>run(d,c),{code:'feed-energy-system-unverified'});
});
test('no silent demand where observations lack a denominator or supported period',()=>{
 const d=fixture(),c=claims();
 d.tables.ANM[0].Whereabouts='6200|2560|0|0';
 assert.throws(()=>run(d,c),{code:'pasture-hours-outside-grazing-period'});
 d.tables.ANM[0].Whereabouts='7560|1200|0|0';
 d.tables.ANM[0].Weight=0;
 assert.throws(()=>run(d,c),{code:'positive-production-without-live-weight'});
 d.tables.APR[0].Production=0;
 assert.equal(run(d,c).periods[0].indicators.TDN.deviationPercent,null);
 d.tables.PRD[0].ToAnimals=0;d.tables.APR[0].ToAnimals=0;
 assert.equal(run(d,c).periods[0].indicators.CP.deviationPercent,0);
});
test('positive unknown-product or duplicate milk cohort is unverified',()=>{
 const d=fixture(),c=claims();
 d.tables.APR[0].ProductType='Eggs';
 assert.throws(()=>run(d,c),{code:'unverified-positive-animal-product-type'});
 d.tables.APR[0].ProductType='Milk';
 d.tables.APR.push({...d.tables.APR[0],AprID:2});
 assert.throws(()=>run(d,c),{code:'multiple-animal-products-of-one-type'});
});

test('public demo wrapper exposes the optional profile and demands its own explicit units and blank approval',()=>{
 const d=feedDemo(),original=structuredClone(d),c=claims();
 c.intake.tableCounts=Object.fromEntries(Object.entries(d.tables).map(([k,rows])=>[k,rows.length]));
 c.intake.certifiedNoProductCropIds=[2];
 const descriptor=describeAnnualFeedEnergy(d,c.intake);
 assert.deepEqual(descriptor,{key:'generic-me-mj-cp',dutch:false,energyUnit:'GJ/year',proteinUnit:'kg CP/year',blankFeedSystems:{ANM:[],PRD:[1],APR:[]}});
 assert.throws(()=>evaluateAnnualFeedEnergy(d,c.intake,c.energy),{code:'feed-system-rows-unconfirmed'});
 assert.equal(evaluateAnnualFeedIntake(d,c.intake).periods[0].indicators.EDM.available,255);
 c.energy.certifiedBlankFeedSystems.PRD=[1];
 const r=evaluateAnnualFeedEnergy(d,c.intake,c.energy);
 assert.deepEqual(d,original);
 assert.equal(r.farmId,d.farmId);assert.equal(r.native,false);assert.equal(r.nativeParity,false);
 assert.equal(r.searchEligible,false);
 assert.equal(r.bounds.length,1);assert.equal(r.bounds[0].indicator,'TDN');assert.equal(r.bounds[0].status,'outside');
 assert.equal(r.bounds[0].min,-5);assert.equal(r.bounds[0].max,5);
 // A user-selected declaration is separate from any arbitrary imported metadata.
 d.energyDeclaration=c.energy;
 assert.throws(()=>evaluateAnnualFeedEnergy(d,c.intake),{code:'feed-energy-units-unconfirmed'});
 const other=structuredClone(d);other.tables.FRM[0].EnergySystem='unverified';
 assert.throws(()=>describeAnnualFeedEnergy(other,c.intake),{code:'feed-energy-system-unverified'});
 assert.equal(evaluateAnnualFeedIntake(other,c.intake).periods[0].indicators.EDM.available,255);
});

test('energy wrapper refuses a foreign farm, an older version, partial rows and an unconfirmed unit basis',()=>{
 const c=claims(),demo=feedDemo();
 c.intake.tableCounts=Object.fromEntries(Object.entries(demo.tables).map(([k,rows])=>[k,rows.length]));
 c.intake.certifiedNoProductCropIds=[2];
 c.energy.certifiedBlankFeedSystems.PRD=[1];
 for(const [change,code] of [
  [(d)=>d.tables.PRD[0].FrmID++,'mixed-farm'],
  [(d)=>d.provenance.version='4.21.5.0','document-version-mode'],
  [(d)=>d.tables.PRD.pop(),'missing-rows-PRD'],
  [(d,energy)=>energy.units.cropEnergyAndProtein='per kg wet mass','feed-energy-units-unconfirmed']
 ]){
  const d=structuredClone(demo),energy=structuredClone(c.energy);change(d,energy);
  assert.throws(()=>evaluateAnnualFeedEnergy(d,c.intake,energy),{code});
 }
});
