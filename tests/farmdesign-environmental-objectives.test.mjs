import {digest} from "../src/farmdesign/document.js";
import {projectDecisionInputs} from "../src/farmdesign/native-decision-contract.js";
import assert from 'node:assert/strict';
import test from 'node:test';
import {soilDemo} from '../farmdesign-nutrients/demo.mjs';
import {evaluateEnvironmentalObjectives as calc,ENVIRONMENT_OBJECTIVES_SCHEMA as schema,
 ENVIRONMENT_OBJECTIVES_SCOPE as coverage,ENVIRONMENT_OBJECTIVE_UNITS as units} from '../farmdesign-nutrients/engines/annual-environmental-objectives.js';
import {SOIL_LOSS_SCHEMA,SOIL_LOSS_SCOPE,SOIL_LOSS_UNITS,SOIL_LOSS_ASSUMPTIONS} from '../farmdesign-nutrients/engines/annual-soil-losses.js';
const [OM,GHG]=Object.keys(units);
const close=(x,y)=>assert(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-8, x+' versus '+y);

function setup(edit=()=>{}){
 const d=soilDemo(), t=d.tables, id=d.farmId;
 t.FRM[0].DigestateHumifCoeff=.3;t.ENV[0].ErosionOmContent=2;t.PRD[0].HumificationCoeff=.2;
 for(const r of t.CRP)r.Crop_CH4_EF=0;
 Object.assign(t.ANM[0],{Enteric_CH4_EF:4,Manure_CH4_EF:3});
 for(const r of t.MAN)Object.assign(r,{HumificationCoeff:.5,ManureNitrogen_N2O_EF:.01,
  Volatilization_N2O_EF:.02,AppliedNitrogen_N2O_EF:.03});
 for(const r of t.FRT)Object.assign(r,{HumificationCoeff:.2,ApplicationLoss:0,AppliedNitrogen_N2O_EF:.08});
 const indicator=(key,id2,Direction,Min,Max)=>{
  const [EntityType,ObjName,Variable]=key.split(':');
  return {OuvID:id2,CasID:id,EntityType,ObjName,Variable,Objective:true,Direction,Constrain:true,Minimum:Min,Maximum:Max,
   Original:123456789};
 };
 const a=t.RCR.reduce((s,x)=>s+x.Area,0);
 d.optimization.indicators.push(indicator(OM,888,1,-1000,0),indicator(GHG,889,-1,0,1));
 edit(d);
 const c={schema,farmId:id,coverage,unitBasisReviewed:true,soilProfile:{
  schema:SOIL_LOSS_SCHEMA,farmId:id,coverage:SOIL_LOSS_SCOPE,units:SOIL_LOSS_UNITS,assumptions:SOIL_LOSS_ASSUMPTIONS,areaHa:a,
  tableCounts:Object.fromEntries(Object.entries(t).map(([key,r])=>[key,r.length])),
  dormantHerdIds:[],nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[],
  digestion:{confirmed:true,basis:'SV; NE (VEM); DVE; DMD auto',blankIds:[],zeroIds:[]},
  zeroWeightIds:[],blankSystemIds:[],beddingManureId:2
 }};
 return [d,c];
}
const run=(edit)=>calc(...setup(edit));

test('OM preserves signed per-hectare objective and legacy digestate accounting',()=>{
 const x=run(),{annual,perHa,trace}=x.om,c=12*.92*.58;
 close(trace.digesterSubstrateDM,12);close(trace.digestateOM,c);close(trace.digestateCLoss,c*.45*.7);
 close(annual.CropResidues,400);close(annual.GreenManure,32*.92*.2);close(annual.Erosion,130);
 close(annual.SomBreakdown,2000);close(annual.AddedManure,16);close(trace.fertilizerFieldOMLoss,12.8);
 close(annual.Manure,trace.manurePoolOM+c);
 close(annual.ManureBreakdown,trace.manurePoolOM*.5+12.8+c*.45*.7);
 close(annual.Balance,400+32*.92*.2+trace.manurePoolOM*(1-.5)+c+16-12.8-c*.45*.7-2000-130);
 close(perHa.Balance,annual.Balance/2.5);
 assert(annual.Balance<0);assert.equal(x.rows[0].direction,'max');assert.equal(x.rows[0].unit,'kg OM/ha/year');
 close(x.rows[0].value,perHa.Balance);assert.equal(x.rows[0].limitStatus,'within');
});
test('ghg annual t, normalized t/ha, and fresh FRT factor use distinct bases',()=>{
 const x=run(), r=x.ghg,s=r.components;
 close(s.fixationN2O,.6*.035*44/28);close(s.depositionN2O,15*.02*44/28);close(s.residueN2O,32*.0225*.01*44/28);
 close(s.entericCH4,4);close(s.manureCH4,3);close(s.fertilizerN2O,16*.08*44/28);
 close(r.groups.SumFertilizerEmission,16*.08*44/28*310);
 close(r.groups.SumAnimalEmission,7*21);
 close(r.TotalEmissionCO2eq,Object.values(r.groups).reduce((a,b)=>a+b,0)/1000);
 close(r.TotalEmissionCO2eqPerHa,r.TotalEmissionCO2eq/2.5);
 const row=x.rows.find(x=>x.key===GHG);
 close(row.value,r.TotalEmissionCO2eqPerHa);assert.equal(row.unit,'t CO2eq/ha/year');assert.equal(row.direction,'min');
 assert.equal(x.searchEligible,false);assert.equal(x.nativeParity,false);assert.equal(x.wholeFarmFeasibility,'not-assessed');
});
test('base values are rebuilt after an FRT quantity change',()=>{
 const x=run(),y=run(d=>d.tables.FRT[0].Amount+=50);
 close(y.om.annual.Balance-x.om.annual.Balance,50*.5*.20*.20);
 close(y.ghg.TotalEmissionCO2eq-x.ghg.TotalEmissionCO2eq,50*.10*.08*44/28*310/1000);
});
test('crop methane is area weighted once per activity and augments the same GHG denominator',()=>{
 const base=run(),x=run(d=>{
  d.tables.CRP[0].Crop_CH4_EF=.4;d.tables.CRP[1].Crop_CH4_EF=1.7;
 });
 close(x.ghg.components.cropCH4,2*.4+.5*1.7);
 assert.deepEqual(x.ghg.crops.map(x=>x.areaHa),[2,.5]);close(x.ghg.crops[1].ch4,.85);
 close(x.ghg.TotalEmissionCO2eq-base.ghg.TotalEmissionCO2eq,(2*.4+.5*1.7)*21/1000);
 close(x.ghg.TotalEmissionCO2eqPerHa,x.ghg.TotalEmissionCO2eq/2.5);
 close(x.om.annual.Balance,base.om.annual.Balance);
});
test('burning or missing/malformed gas inputs cannot silently yield a GHG total',()=>{
 assert.throws(()=>run(d=>d.tables.PRD[0].ToBurning=1),/gate-crop-fuel/);
 for(const bad of [undefined,null,-.01,'2']){
  const x=run(d=>{
   if(bad===undefined)delete d.tables.CRP[0].Crop_CH4_EF;
   else d.tables.CRP[0].Crop_CH4_EF=bad;
  });
  assert.equal(x.ghg.reason,'crop-methane');assert.equal(x.ghg.TotalEmissionCO2eq,null);
  assert.equal(x.ghg.groups.SumCropEmission,null);assert(Number.isFinite(x.om.annual.Balance));
 }
 const x=run(d=>delete d.tables.FRM[0].Residue_N2O_EF);
 assert.equal(x.ghg.TotalEmissionCO2eq,null);assert.equal(x.ghg.groups.ResidueEmission,null);
 assert(Number.isFinite(x.om.annual.Balance));
});
test('receiving positive FRT amount with zero declared dry share withholds dependent totals',()=>{
 const x=run(d=>d.tables.FRT[0].DMContent=0);
 for(const row of x.rows){
  assert.equal(row.value,null);assert.equal(row.reason,'zero-dm');assert.equal(row.limitStatus,'unavailable');
 }
 assert.equal(x.om.annual.AddedManure,null);assert.equal(x.om.annual.ManureBreakdown,null);
 assert.equal(x.ghg.components.fertilizerN2O,null);
 assert(x.trace.fertilizer.every(r=>r.amountOM===null&&r.appliedN2O===null&&r.lossOM===null));
 close(x.om.annual.GreenManure,32*.92*.2);close(x.ghg.components.entericCH4,4);
});
test('purchased fertilizer GHG preserves the native gross basis with nonzero application loss',()=>{
 const base=run(),x=run(d=>d.tables.FRT[0].ApplicationLoss=.27);
 close(x.ghg.groups.SumFertilizerEmission,base.ghg.groups.SumFertilizerEmission);
 close(x.ghg.TotalEmissionCO2eq,base.ghg.TotalEmissionCO2eq);
 close(x.om.annual.Balance,base.om.annual.Balance);
 for(const bad of [undefined,null,-1,1.1]){
  const x=run(d=>{if(bad===undefined)delete d.tables.FRT[0].ApplicationLoss;else d.tables.FRT[0].ApplicationLoss=bad;});
  assert.equal(x.ghg.TotalEmissionCO2eq,null);
  assert.equal(x.ghg.components.fertilizerN2O,null);assert(Number.isFinite(x.om.annual.Balance));
 }
});
test('direct crop return uses the recorded coefficient, including explicit zero or one',()=>{
 const base=run();
 for(const h of [0,.46,1]){
  const x=run(d=>d.tables.PRD[0].HumificationCoeff=h);
  close(x.om.annual.GreenManure,32*.92*h);
  close(x.om.annual.Balance-base.om.annual.Balance,32*.92*(h-.2));
  close(x.om.cropInputs.byCropProduct[0].effectiveOM,32*.92*h);
  close(x.om.cropInputs.byCrop[0].rootStubbleOM,400);
  close(x.ghg.TotalEmissionCO2eq,base.ghg.TotalEmissionCO2eq);
 }
});
test('missing or invalid active return coefficient withholds only dependent OM results',()=>{
 for(const h of [undefined,null,-.2,1.3,'0.2']){
  const x=run(d=>{if(h===undefined)delete d.tables.PRD[0].HumificationCoeff;else d.tables.PRD[0].HumificationCoeff=h;});
  assert.equal(x.om.annual.GreenManure,null);assert.equal(x.om.annual.Balance,null);
  assert.equal(x.om.reason,'crop-humification');assert(Number.isFinite(x.ghg.TotalEmissionCO2eq));
 }
 const x=run(d=>{d.tables.PRD[0].ToSoil=0;delete d.tables.PRD[0].HumificationCoeff;});
 close(x.om.annual.GreenManure,0);assert(Number.isFinite(x.om.annual.Balance));
});
test('digestate humification is read from input and does not use the direct return coefficient',()=>{
 const base=run();
 for(const h of [0,.41,1]){
  const x=run(d=>d.tables.FRM[0].DigestateHumifCoeff=h), C=x.om.trace.digestateOM*.45;
  close(x.om.trace.digestateCLoss,C*(1-h));
  close(x.om.annual.Balance-base.om.annual.Balance,C*(h-.3));
  close(x.om.annual.GreenManure,base.om.annual.GreenManure);
  close(x.ghg.TotalEmissionCO2eq,base.ghg.TotalEmissionCO2eq);
 }
 for(const h of [undefined,null,-.2,1.1]){
  const x=run(d=>{if(h===undefined)delete d.tables.FRM[0].DigestateHumifCoeff;else d.tables.FRM[0].DigestateHumifCoeff=h;});
  assert.equal(x.om.annual.Balance,null);assert.equal(x.om.reason,'digestate-om');assert(Number.isFinite(x.ghg.TotalEmissionCO2eq));
 }
 const x=run(d=>d.tables.MAN[0].HumificationCoeff=1);
 assert.equal(x.om.annual.Balance,null);assert(Number.isFinite(x.ghg.TotalEmissionCO2eq));
});
test('this model cannot take archived objective outputs or mutate project inputs',()=>{
 const [d,c]=setup(),n=structuredClone(d),initial=calc(d,c);
 assert.deepEqual(d,n);d.optimization.indicators.forEach(r=>r.Original=-2e9);
 assert.deepEqual(calc(d,c),initial);
 for(const change of [q=>q.unitBasisReviewed=false,q=>q.farmId++,
  q=>q.rawObjective=1,q=>q.soilProfile.areaHa=100]) {
  const own=structuredClone(c);change(own);assert.throws(()=>calc(d,own));
 }
});
test('invalid source identity and missing fertilizer case declarations reject or withhold',()=>{
 assert.throws(()=>run(d=>d.tables.FRT[0].FrtID=d.tables.FRT[1].FrtID),{code:'table-reference-or-type'});
 assert.throws(()=>run(d=>d.tables.MAN[0].FractionToBiogas=.1));
 assert.throws(()=>run(d=>d.provenance.version='5.1.0.0'));
 const x=run(d=>d.tables.CFR.push({CfrID:17,CrpID:1,FrtID:1,Amount:20}));
 assert.equal(x.ghg.reason,'field-fertilizer');assert.equal(x.om.reason,'field-fertilizer');
});
test('numeric values and saved ranges remain separate, with exact per-hectare check',()=>{
 const x=run(d=>{const z=d.optimization.indicators.find(x=>x.OuvID===888);z.Maximum=-800;z.Minimum=-999;});
 const row=x.rows.find(x=>x.key===OM);assert.equal(row.limitStatus,'above');assert.equal(row.minimum,-999);
 const y=run(d=>{const z=d.optimization.indicators.find(x=>x.OuvID===889);z.Maximum=0;z.Minimum=0;});
 assert.equal(y.rows.find(x=>x.key===GHG).limitStatus,'above');
});
test('reviewed edited candidate gets new farm area, not baseline output or denominator',async()=>{
 const [d,c]=setup(),x=calc(d,c),id=d.farmId;
 d.optimization.variables=[
  {DvrID:1,CasID:id,EntityType:'Fertilizer',Variable:'AmountFertilizer',ObjID:1,Minimum:50,Maximum:200,ExactUse:false},
  {DvrID:2,CasID:id,EntityType:'RotationCrop',Variable:'Area',ObjID:1,Minimum:.5,Maximum:2,ExactUse:false}
 ];
 const projected=await projectDecisionInputs(d,{farmId:id,inputDigest:await digest(d),
  changes:[{id:1,value:170,unit:'kg'},{id:2,value:1.4,unit:'ha'}]});
 assert.notEqual(projected.sourceInputDigest,projected.editedInputDigest);
 assert.throws(()=>calc(projected.document,c));
 c.soilProfile.areaHa=2.9;
 const y=calc(projected.document,c);
 close(y.areaHa,2.9);
 close(y.om.annual.Balance-x.om.annual.Balance,.4*(200-800-52)+50*.5*.2*.2);
 close(y.om.perHa.Balance,y.om.annual.Balance/2.9);
 close(y.ghg.TotalEmissionCO2eq-x.ghg.TotalEmissionCO2eq,
  (.4*(6*.02+.3*.035)+50*.10*.08)*44/28*310/1000);
 close(y.ghg.TotalEmissionCO2eqPerHa,y.ghg.TotalEmissionCO2eq/2.9);
 assert.equal(y.searchEligible,false);
});
