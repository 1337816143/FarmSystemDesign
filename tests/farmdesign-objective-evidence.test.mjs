import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {digest} from '../src/farmdesign/document.js';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {syntheticAnnualHerd,herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';
import {input as nutrientDemo} from '../farmdesign-nutrients/demo.mjs';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {herdAnnualDeclaration,runHerdAnnualTrial} from '../src/farmdesign/annual-herd-panel.js';
import {ENERGY_UNITS,ENERGY_OBJECTIVE,ENERGY_CONFIRMATION} from '../src/farmdesign/annual-crop-energy-objective.js';
import {reviewSavedDecisions,projectSavedDecisions,savedBalanceFields} from '../src/farmdesign/native-candidate-review.js';
import {reviewAnnualProfitOnly,PROFIT_POINTER} from '../src/farmdesign/annual-profit-constraint.js';
import {REGULAR_LABOUR_POINTER} from '../src/farmdesign/annual-regular-constraint.js';
import {reviewObjectiveEvidence,compareArchivedObjectives,NITROGEN_GOAL} from '../src/farmdesign/native-objective-review.js';

const version='4.21.7.0',query=async(d,changes=[])=>({farmId:d.farmId,inputDigest:await digest(d),changes});
const examine=async(d,c={},changes=[])=>reviewObjectiveEvidence(d,await query(d,changes),c);
function row(d,id,key,limit=false,direction=1){
 const [EntityType,ObjName,Variable]=key.split(':');
 return {OuvID:id,CasID:d.farmId,EntityType,ObjName,Variable,Constrain:limit,Objective:true,Direction:direction,
   Minimum:470,Maximum:470,Original:92002,Weight:0};
}
function example(dual=false){
 const d=syntheticAnnualExample().data;
 d.tables.FRT[0].Price=2;d.optimization={
   variables:[{DvrID:8,CasID:d.farmId,EntityType:'Fertilizer',Variable:'AmountFertilizer',ObjID:1,Minimum:0,Maximum:100,ExactUse:false}],
   indicators:[row(d,71,PROFIT_POINTER,dual)]};
 return d;
}
const finance=async d=>({profitRun:await runAnnualTrial(d,annualDeclaration(d,{coverage:'yes',finance:'yes',
 'currency-mode':'literal-source-only','currency-source':'USD','no-other-ledgers':'yes',
 'FRT-0':'kg/kg','PST-0':'litre/litre'}))});
const change=[{id:8,value:27,unit:'kg'}];
function biomethane(){
 const d=example(),t=d.tables;
 Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8});
 t.MAN=[{ManID:4,FrmID:d.farmId,FractionToBiogas:0,FractionToFirewood:0}];
 Object.assign(t.PRD[0],{PrdID:31,AshContent:20,ToHomeUse:75,ToEnergyProduction:25,
   DegradationRateEP:.5,FullSelfSupply:true});
 d.optimization.indicators=[row(d,81,ENERGY_OBJECTIVE),row(d,38,'OrganicMatter:Organic matter balance:Balance')];
 return d;
}
const energy=async d=>({cropEnergy:{schema:ENERGY_CONFIRMATION,sourceInputDigest:await digest(d),units:{...ENERGY_UNITS},
 completeAnnualCoverage:true,noOtherEnergySources:true,
 tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),certifiedNoProductCropIds:[]}});
function fake(dual=false){
 const d=example(dual),ident='c'.repeat(64);
 d.provenance={version,archiveSHA256:ident,farmDBSHA256:ident,heuristicsDBSHA256:ident};
 const sha=x=>createHash('sha256').update(x).digest('hex');
 const input=Buffer.from('\ufeff'+JSON.stringify(d,null,1)),key=PROFIT_POINTER;
 const m={key,native:true,status:'finite',value:470,unit:'USD/year',isObjective:true,direction:1};
 const c={key,status:'finite',value:470,minimum:-3000,maximum:1100,enabled:dual};
 if(dual)c.minimum=c.maximum=470;
 const r={native:true,engineVersion:version,farmId:d.farmId,runtimeOptions:d.runtimeOptions,inputDigest:sha(input),
   metrics:[m],constraints:[c],identity:{version,archiveSHA256:ident,hashes:Object.fromEntries([
     'Input/FarmDB.mdb','Input/de.mdb','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'
   ].map(k=>[k,ident]))},modules:{EconResults:{AnimalMargins:{}}}};
 return {d,input,m,c,r,bytes:()=>Buffer.from(JSON.stringify(r))};
}
async function paired(dual=false){
 const q=fake(dual),claims=await finance(q.d),e=q.r.modules.EconResults;
 for(const [name,value] of Object.entries(claims.profitRun.result.diagnostics)){
   if(!name.startsWith('EconResults.'))continue;
   const keys=name.split('.');
   if(keys.length===3)e.AnimalMargins[keys[2]]=value;
   else e[keys[1]]=value;
 }
 return {...q,claims};
}
test('pure profit objective is not an enabled range, and the .20 range API still refuses it',async()=>{
 const d=example(),original=structuredClone(d),c=await finance(d),a=await examine(d,c);
 const v=a.rows[0];
 assert.equal(v.id,71);assert.equal(v.direction,'max');assert.equal(v.value,470);
 assert.equal(v.unit,'USD/year');assert.equal(v.weight,0);assert.equal(v.limitStatus,null);
 assert.deepEqual(a.counts,{objectives:1,measured:1,sharedWithLimits:0,objectiveOnly:1,unverified:0});
 assert.equal(a.ranking,'not-assessed');assert.equal(a.wholeFarmFeasibility,'not-assessed');
 assert(!a.native&&!a.nativeParity&&!a.searchEligible&&!a.verifiedForEdits);
 assert.deepEqual(d,original);
 await assert.rejects(reviewSavedDecisions(d,await query(d),c),{code:'no-active-operating-profit-limit'});
 assert.equal((await examine(d)).rows[0].value,null);
 assert.equal((await examine(d)).rows[0].reason,'not-confirmed');
});
test('the same profit output as a goal and an enabled limit is measured only once',async()=>{
 const d=example(true),c=await finance(d),a=await examine(d,c);
 assert.equal(a.counts.measured,1);assert.equal(a.counts.sharedWithLimits,1);assert.equal(a.counts.objectiveOnly,0);
 assert.equal(a.rows[0].value,470);assert.equal(a.rows[0].limitStatus,'within');
 await assert.rejects(reviewAnnualProfitOnly(d,c.profitRun),{code:'unsupported-profit-objective'});
 const x=(await projectSavedDecisions(d,await query(d,change))).document;
 const b=await examine(d,await finance(x),change);
 assert.equal(b.rows[0].value,466);assert.equal(b.rows[0].limitStatus,'below');
 assert.equal(b.ranking,'not-assessed');
});
test('input changes invalidate exact declarations, switch-only changes cannot reuse a run',async()=>{
 const d=example(),c=await finance(d),a=await examine(d,c);
 await assert.rejects(examine(d,c,change),{code:'stale-annual-result'});
 const x=(await projectSavedDecisions(d,await query(d,change))).document,b=await examine(d,await finance(x),change);
 assert.equal(b.rows[0].value,466);assert.equal(b.rows[0].limitStatus,null);
 assert.notEqual(a.vectorDigest,b.vectorDigest);assert.notEqual(a.editedInputDigest,b.editedInputDigest);
 d.optimization.indicators[0].Constrain=true;
 await assert.rejects(examine(d,c),{code:'stale-annual-result'});
});
test('unsupported roles and direction stay unverified, no injected value, no inferred unit, no stale result',async()=>{
 const d=example(),c=await finance(d);
 await assert.rejects(examine(d,{value:700}),{code:'unmatched-goal-evidence'});
 await assert.rejects(examine(d,{balance:{}}),{code:'unmatched-goal-evidence'});
 c.profitRun.result.diagnostics['EconResults.GeneralCosts']=0;
 await assert.rejects(examine(d,c),{code:'inconsistent-annual-result'});
 d.optimization.indicators[0].Direction=-1;
 assert.equal((await examine(d)).rows[0].reason,'unsupported-goal');
 await assert.rejects(examine(d,c),{code:'unmatched-goal-evidence'});
 d.optimization.indicators[0].Direction=1;
 delete d.optimization.indicators[0].Weight;
 await assert.rejects(examine(d,await finance(d)),{code:'unrecorded-goal-weight'});
 d.optimization.indicators.push({...d.optimization.indicators[0],Objective:false});
 await assert.rejects(examine(d),{code:'ambiguous-indicator'});
});

test('regular labour uses an exact rechecked herd run, never a pasted objective',async()=>{
 const d=syntheticAnnualHerd().data;
 d.optimization={variables:[],indicators:[{...row(d,23,REGULAR_LABOUR_POINTER,true),Minimum:11,Maximum:13}]};
 const herdRun=await runHerdAnnualTrial(d,herdAnnualDeclaration(d,herdDemoDraft));
 const a=await examine(d,{herdRun});
 assert.equal(a.rows[0].value,11);assert.equal(a.rows[0].unit,'h/year');assert.equal(a.rows[0].limitStatus,'within');
 herdRun.result.metrics[0].value=102;
 await assert.rejects(examine(d,{herdRun}),{code:'inconsistent-annual-result'});
});
test('crop-energy goal recomputes methane; missing OM is not filled and role order stays unchanged',async()=>{
 const d=biomethane(),c=await energy(d),a=await examine(d,c);
 assert.deepEqual(a.rows.map(v=>v.id),[81,38]);assert.equal(a.rows[1].reason,'not-confirmed');
 assert.equal(a.rows[1].value,null);assert.equal(a.rows[1].unit,null);
 assert.equal(a.rows[0].unit,'MJ/year');assert(Math.abs(a.rows[0].value-180.432)<1e-10);
 await assert.rejects(examine(d,c,change),{code:'stale-energy-confirmation'});
 d.tables.PRD[0].ToEnergyProduction=0;
 await assert.rejects(examine(d,await energy(d)),{code:'no-positive-crop-energy'});
});
test('nitrogen requires independent positive area, its own declarations, and one per-hectare balance',async()=>{
 const d=nutrientDemo();d.optimization.variables=[];
 Object.assign(d.optimization.indicators[0],{Objective:true,Weight:0,Direction:-1});
 const f=await savedBalanceFields(d),balance={sourceInputDigest:await digest(d),
    claims:Object.fromEntries(f.map(v=>[v.key,v.number?'2.5':'confirmed']))};
 const a=await examine(d,{balance});
 assert.equal(a.rows.length,1);assert.equal(a.rows[0].key,NITROGEN_GOAL);assert.equal(a.rows[0].unit,'kg N/ha/year');
 assert.equal(a.rows[0].direction,'min');assert(Number.isFinite(a.rows[0].value));
 assert.equal((await examine(d)).rows[0].value,null);
 balance.claims.area='0';
 await assert.rejects(examine(d,{balance}),{code:'transfer-area'});
 balance.claims.area='2.5';delete balance.claims['gate-limits'];
 await assert.rejects(examine(d,{balance}),{code:'incomplete-balance-declaration'});
});
test('archived single-goal comparison checks all 19 ledger terms without judging dormant limits',async()=>{
 const {input,bytes,claims,r,c,m}=await paired(),go=()=>compareArchivedObjectives(input,bytes(),claims);
 const a=await go(),v=a.rows[0];
 assert(v.comparable&&v.withinTolerance&&v.partsMatch);assert.equal(v.sameInterval,null);assert.equal(v.partsChecked,19);
 assert.equal(v.value,470);assert.equal(a.counts.matching,1);
 r.modules.EconResults.GeneralCosts++;
 const b=await go();assert(b.rows[0].withinTolerance&&!b.rows[0].partsMatch);assert.equal(b.counts.matching,0);
 m.direction=-1;await assert.rejects(go(),{code:'unmatched-reference-role'});
 m.direction=1;c.enabled=true;await assert.rejects(go(),{code:'reference-value-conflict'});
});
test('tiny differences can reverse a true limit verdict; no comparison may conceal that',async()=>{
 const {input,bytes,claims,r,c,m}=await paired(true),go=()=>compareArchivedObjectives(input,bytes(),claims);
 assert.equal((await go()).counts.matching,1);
 r.modules.EconResults.OperatingProfit=m.value=c.value=470+1e-10;
 const bad=await go(),v=bad.rows[0];
 assert.equal(v.exact,false);assert(v.withinTolerance);assert.equal(v.sameInterval,false);assert.equal(bad.counts.matching,0);
 r.inputDigest='7'.repeat(64);await assert.rejects(go(),{code:'original-input-hash'});
});

test('a tiny nonzero cost cannot stand in for a zero term even when the same total passes',async()=>{
 const {input,bytes,claims,r}=await paired();
 const e=r.modules.EconResults,key=Object.keys(e).find(k=>e[k]===0);
 assert(key);e[key]=1e-12;
 const a=await compareArchivedObjectives(input,bytes(),claims),v=a.rows[0];
 assert.equal(v.exact,true);assert(v.withinTolerance);assert.equal(v.partsMatch,false);
 assert.equal(a.counts.matching,0);
});

import {trialGoals} from './fixtures/farmdesign-goals-synthetic.mjs';
import {objectiveFields,objectiveDeclaration} from '../src/farmdesign/native-objective-forms.js';
import {reviewTrialWithObjectives,withdrawObjectiveBranch,OM_GOAL,GHG_GOAL}
  from '../src/farmdesign/native-objective-review.js';
import {evaluateEnvironmentalObjectives} from '../farmdesign-nutrients/engines/annual-environmental-objectives.js';

const valuesOf=(fields,area='2.5')=>Object.fromEntries(fields.map(r=>[r.key,r.number?area:'confirmed']));
const confirm=async(d,branch='environment',area)=>objectiveDeclaration(d,branch,
  valuesOf(objectiveFields(d,branch).fields,area),await digest(d));
const decisionView=async(d,c={},changes=[])=>reviewTrialWithObjectives(d,await query(d,changes),c);

test('the objective view cannot grant soil limit consent or copy another declaration',async()=>{
  const d=trialGoals(),fields=objectiveFields(d,'environment').fields,h=await digest(d);
  const c=valuesOf(fields);
  for(const key of ['area','loss-signed','loss-herd','ghg-equivalents','om-manure','om-soil'])assert(Object.hasOwn(c,key));
  assert(!Object.hasOwn(c,'loss-limits'));assert(!Object.hasOwn(c,'gate-limits'));
  for(const key of Object.keys(c)){
    const empty={...c};delete empty[key];
    await assert.rejects(objectiveDeclaration(d,'environment',empty,h),{code:'incomplete-objective-form'});
  }
  await assert.rejects(objectiveDeclaration(d,'environment',{...c,'loss-limits':'confirmed'},h),{code:'incomplete-objective-form'});
  for(const area of ['','0','1','0x2','-2.5','2,5','Infinity','1e999'])
    await assert.rejects(objectiveDeclaration(d,'environment',{...c,area},h),{code:'transfer-area'});
  const environment=await confirm(d);
  assert(!Object.hasOwn(environment.claim.soilProfile,'checkSavedLimits'));
  environment.claim.soilProfile.checkSavedLimits=true;
  await assert.rejects(examine(d,{environment}),{code:'unexpected-environment-limits'});
});

test('distinct OM and GHG outputs use per-hectare denominators, preserve signs and do not count as limits',async()=>{
  const d=trialGoals(),environment=await confirm(d);
  const v=await decisionView(d,{environment});
  assert.deepEqual(v.objectives,await examine(d,{environment}));
  assert.deepEqual(v.objectives.rows.map(r=>r.id),[1,512,39]);
  assert.deepEqual(v.objectives.rows.map(r=>r.direction),['min','min','max']);
  assert.deepEqual(v.objectives.rows.map(r=>r.unit),[null,'t CO2eq/ha/year','kg OM/ha/year']);
  assert.equal(v.objectives.rows[0].value,null);
  assert.equal(v.objectives.rows[1].value>0,true);assert.equal(v.objectives.rows[2].value<0,true);
  const direct=evaluateEnvironmentalObjectives(d,environment.claim);
  assert.equal(v.objectives.rows[1].value,direct.ghg.TotalEmissionCO2eq/2.5);
  assert.equal(v.objectives.rows[2].value,direct.om.annual.Balance/2.5);
  assert.equal(v.objectives.counts.measured,2);assert.equal(v.objectives.counts.sharedWithLimits,0);
  assert.equal(v.review.counts.checked,0);assert.equal(v.review.counts.constraints,6);
  for(const o of v.objectives.rows){assert.equal(o.limitStatus,null);assert.equal(o.weight,0);}
  const f=await savedBalanceFields(d),balance={sourceInputDigest:await digest(d),claims:valuesOf(f)};
  const both=await decisionView(d,{environment,balance}),base=await decisionView(d),only=await decisionView(d,{balance});
  assert.equal(both.objectives.counts.measured,3);assert.equal(both.review.counts.checked,3);
  assert.equal(both.objectives.counts.sharedWithLimits,1);
  assert.deepEqual(withdrawObjectiveBranch(both.objectives,base.objectives,'environment'),only.objectives);
  assert.deepEqual(withdrawObjectiveBranch(both.objectives,base.objectives,'balance'),v.objectives);
  assert.deepEqual(only.review,both.review);
  assert.equal(both.objectives.ranking,'not-assessed');assert.equal(both.objectives.searchEligible,false);
});

test('fresh environmental checks are bound to exactly the new trial, not the baseline area',async()=>{
  const d=trialGoals(),h=await digest(d),environment=await confirm(d),changes=[{id:2,value:1.4,unit:'ha'}];
  const a=await decisionView(d,{environment}),p=await projectSavedDecisions(d,await query(d,changes));
  await assert.rejects(decisionView(d,{environment},changes),{code:'stale-environment-declaration'});
  await assert.rejects(confirm(p.document),{code:'transfer-area'});
  await assert.rejects(objectiveDeclaration(p.document,'environment',{},h),{code:'stale-objective-form'});
  const fresh=await confirm(p.document,'environment','2.9');
  const v=await decisionView(d,{environment:fresh},changes);
  assert.equal(v.objectives.editedInputDigest,p.manifest.editedInputDigest);
  assert.notEqual(a.objectives.rows[2].value,v.objectives.rows[2].value);
  assert.equal(v.objectives.rows[2].value,evaluateEnvironmentalObjectives(p.document,fresh.claim).om.annual.Balance/2.9);
  assert.throws(()=>withdrawObjectiveBranch(v.objectives,a.objectives,'environment'),{code:'stale-goal-baseline'});
  assert.equal(h,await digest(d));
});

test('positive purchases with zero dry matter remain unavailable, not zero; scope and direction are independent',async()=>{
  const d=trialGoals();d.tables.FRT[0].DMContent=0;
  let result=await examine(d,{environment:await confirm(d)});
  assert.deepEqual(result.rows.slice(1).map(x=>[x.reason,x.value]),[['zero-dm',null],['zero-dm',null]]);
  d.tables.FRT[0].DMContent=50;
  const clean=await examine(d,{environment:await confirm(d)});
  d.tables.CRP[0].Crop_CH4_EF=.1;
  result=await examine(d,{environment:await confirm(d)});
  assert.equal(result.rows[1].reason,null);
  assert(Math.abs(result.rows[1].value-clean.rows[1].value-(2*.1*21/1000/2.5))<1e-12);
  assert.equal(result.rows[2].value,clean.rows[2].value);
  delete d.tables.CRP[0].Crop_CH4_EF;
  result=await examine(d,{environment:await confirm(d)});
  assert.equal(result.rows[1].value,null);assert.equal(result.rows[1].reason,'crop-methane');assert(result.rows[2].value<0);
  d.tables.CRP[0].Crop_CH4_EF=.1;
  d.optimization.indicators.at(-2).Direction=1;
  result=await examine(d,{environment:await confirm(d)});
  assert.equal(result.rows[1].reason,'unsupported-goal');assert(result.rows[2].value<0);
  d.optimization.indicators.at(-1).Constrain=true;
  assert.equal(objectiveFields(d,'environment').blocked,'inactive-goal');
  await assert.rejects(examine(d,{environment:{}}),{code:'unmatched-goal-evidence'});
});

test('goal-only profit and crop digestion do not invent a range or overwrite a legacy bound check',async()=>{
  const d=example(),f=await finance(d),v=await decisionView(d,f);
  assert.equal(v.objectives.rows[0].value,470);assert.equal(v.review.counts.constraints,0);
  const legacy=example(true);delete legacy.optimization.indicators[0].Weight;
  const prev=await decisionView(legacy,await finance(legacy));
  assert.equal(prev.review.counts.checked,1);assert.equal(prev.objectives.rows[0].reason,'unrecorded-goal-weight');
  assert.equal(prev.objectives.rows[0].value,null);
  const a=biomethane(),allow=await confirm(a,'cropEnergy'),c=await decisionView(a,{cropEnergy:allow});
  assert.equal(c.objectives.counts.measured,1);assert.equal(c.review.counts.constraints,0);
  assert.equal(c.objectives.rows[0].unit,'MJ/year');assert.equal(c.objectives.rows[1].value,null);
  await assert.rejects(objectiveDeclaration(a,'cropEnergy',{},await digest(a)),{code:'incomplete-objective-form'});
  a.tables.PRD[0].ToEnergyProduction=0;
  assert.equal(objectiveFields(a,'cropEnergy').blocked,'no-positive-crop-energy');
});

test('a synthetic archive detects a wrong unit, wrong denominator, hidden offset, or changed gas components',async()=>{
  const d=trialGoals();d.optimization.indicators=d.optimization.indicators.slice(-2);
  const s=fake();d.provenance=s.d.provenance;
  const input=Buffer.from(JSON.stringify(d)),environment=await confirm(d);
  const x=evaluateEnvironmentalObjectives(d,environment.claim),r=s.r;
  r.inputDigest=createHash('sha256').update(input).digest('hex');r.farmId=d.farmId;
  r.metrics=x.rows.map(o=>({key:o.key,value:o.value,direction:o.direction==='max'?1:-1,
    isObjective:true,unit:o.unit,status:'finite',native:true}));
  r.constraints=x.rows.map(o=>({key:o.key,enabled:false,value:o.value,minimum:0,maximum:1,status:'finite'}));
  const totals=Object.fromEntries(Object.entries(x.ghg.groups).map(([k,v])=>[k,{CO2eq:v}]));
  r.modules={OmBalance:{...x.om.annual},OmBalancePerHa:{...x.om.perHa},GHGs:{
    TotalEmissionCO2eq:x.ghg.TotalEmissionCO2eq,TotalEmissionCO2eqPerHa:x.ghg.TotalEmissionCO2eqPerHa,...totals}};
  const run=()=>compareArchivedObjectives(input,Buffer.from(JSON.stringify(r)),{environment});
  assert.deepEqual((await run()).rows.map(v=>[v.key,v.partsChecked,v.partsMatch]),[[GHG_GOAL,10,true],[OM_GOAL,16,true]]);
  const original=r.metrics[0].unit;r.metrics[0].unit='kg CO2eq/year';
  await assert.rejects(run(),{code:'unmatched-goal-unit'});r.metrics[0].unit=original;
  r.modules.OmBalance.Balance++;await assert.rejects(run(),{code:'unmatched-environment-reference-area'});r.modules.OmBalance.Balance--;
  r.modules.OmBalance.Manure++;r.modules.OmBalancePerHa.Manure+=.4;
  r.modules.GHGs.SumAnimalEmission.CO2eq++;
  const bad=await run();assert.equal(bad.counts.matching,0);
  assert(bad.rows.every(v=>v.withinTolerance&&!v.partsMatch));
});
