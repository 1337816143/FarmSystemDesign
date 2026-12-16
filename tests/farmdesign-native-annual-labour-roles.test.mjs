/** Invented cases, not a native optimization run or native output. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {digest} from '../src/farmdesign/document.js';
import {syntheticAnnualHerd,herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';
import {runHerdAnnualTrial,herdAnnualDeclaration} from '../src/farmdesign/annual-herd-panel.js';
import {
  CASUAL_LABOUR_POINTER as casual,HOUSEHOLD_LEISURE_POINTER as leisure,REGULAR_LABOUR_POINTER as regular,
  reviewNativeAnnualLabour,readArchivedLabourComponent,compareArchivedAnnualLabourComponents
} from '../src/farmdesign/annual-regular-constraint.js';
import {projectSavedDecisions,reviewSavedDecisions,compareSavedDecisions} from '../src/farmdesign/native-candidate-review.js';
import {reviewObjectiveEvidence,reviewTrialWithObjectives,compareArchivedObjectives} from '../src/farmdesign/native-objective-review.js';

function role(d,id,key,lo,hi,goal,limit,dir=1){
  const [EntityType,ObjName,Variable]=key.split(':');
  return {CasID:d.farmId,OuvID:id,EntityType,ObjName,Variable,Minimum:lo,Maximum:hi,Objective:goal,
    Constrain:limit,Direction:dir,Weight:0,Original:99999};
}
const query=async(d,changes=[])=>({farmId:d.farmId,inputDigest:await digest(d),changes});
const annual=d=>runHerdAnnualTrial(d,herdAnnualDeclaration(d,herdDemoDraft));
const trial=async d=>reviewTrialWithObjectives(d,await query(d),{herdRun:await annual(d)});
const map=a=>Object.fromEntries(a.map(x=>[x.key,x]));
const sha=b=>createHash('sha256').update(b).digest('hex');
const roles=x=>[x.EntityType,x.ObjName,x.Variable].join(':');
function make(style='mixed'){
  const d=syntheticAnnualHerd().data;
  d.optimization={variables:[{CasID:d.farmId,DvrID:1,EntityType:'RotationCrop',Variable:'Area',ObjID:d.tables.RCR[0].RcrID,
    Minimum:1,Maximum:12,ExactUse:false}],indicators:[
    role(d,12,casual,4,4,false,true), role(d,18,leisure,15,15,true,style!=='goal-only'),
    role(d,19,regular,11,11,true,true)
  ]};
  if(style==='goal-only')d.optimization.indicators=d.optimization.indicators.filter(x=>x.OuvID===18);
  return d;
}
function inventedArchive(d){
  const h='b'.repeat(64),value={[casual]:4,[leisure]:15,[regular]:11};
  Object.assign(d.provenance,{archiveSHA256:h,farmDBSHA256:h,heuristicsDBSHA256:h});
  const input=Buffer.from('\ufeff'+JSON.stringify(d));
  const L={Balance:{Regular:11,Casual:4},OwnLabour:{Casual:0},FarmLabour:{Casual:0},CropLabour:{Casual:8},
    HerdLabour:{Casual:118},HiredLabor:{Casual:130},HouseholdAvailableWorkTime:180,HouseholdFarmLabor:165,
    HouseholdOffFarmLabor:0,HouseholdLeisureTime:15};
  const metric=(key,v,unit,isObjective=false,direction=null)=>({key,status:'finite',value:v,unit,native:true,isObjective,direction});
  const r={native:true,engineVersion:'4.21.7.0',farmId:d.farmId,runtimeOptions:d.runtimeOptions,inputDigest:sha(input),
    identity:{version:'4.21.7.0',archiveSHA256:h,hashes:Object.fromEntries(
      ['Bin/FarmDESIGN.exe','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Input/FarmDB.mdb','Input/de.mdb'].map(k=>[k,h]))},
    metrics:d.optimization.indicators.map(v=>metric(roles(v),value[roles(v)],v.OuvID===12?null:'h/year',v.Objective,v.Direction))
      .concat([metric('Labour.Balance.Casual',4,null),metric('Labour.HouseholdLeisureTime',15,'h/year')]),
    constraints:d.optimization.indicators.map(v=>({key:roles(v),value:value[roles(v)],
      enabled:v.Constrain,status:'finite',minimum:v.Minimum,maximum:v.Maximum})),modules:{Labour:L}};
  return {input,r,bytes:()=>Buffer.from(JSON.stringify(r))};
}

test('the two publicly archived author cases save the exact leisure pointer and maximization role',()=>{
  const a=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
  assert.equal(a.cases.length,2);
  for(const c of a.cases){
    const row=c.optimization.indicators.find(r=>roles(r)===leisure);
    assert(row?.Objective&&row.Constrain&&row.Direction===1);
  }
});

test('separate signed labour roles use one confirmed annual ledger, preserving units, weights and closed original limits',async()=>{
  const d=make(),before=structuredClone(d),a=await trial(d), rows=map(a.review.rows), goals=map(a.objectives.rows);
  assert.deepEqual(a.review.rows.map(x=>x.id),[12,18,19]);
  assert.deepEqual(a.objectives.rows.map(x=>x.id),[18,19]);
  for(const [key,v] of [[casual,4],[leisure,15],[regular,11]]){
    assert.equal(rows[key].value,v);assert.equal(rows[key].unit,'h/year');assert.equal(rows[key].status,'within');
    assert.equal(rows[key].lowerMargin,0);assert.equal(rows[key].upperMargin,0);
  }
  assert.equal(goals[leisure].value,rows[leisure].value);assert.equal(goals[leisure].limitStatus,'within');
  assert.equal(goals[leisure].weight,0);assert(!Object.hasOwn(goals,casual));
  assert.deepEqual(a.review.sources.map(x=>x.group),['labour']);assert.deepEqual(d,before);
  assert.equal(a.review.wholeFarmFeasibility,'not-assessed');assert(!a.review.searchEligible&&!a.objectives.nativeParity);
});

test('an objective-only household leisure has no bound verdict and never falls back to saved Original',async()=>{
  const d=make('goal-only'),q=await query(d),a=await annual(d);
  assert.equal((await reviewTrialWithObjectives(d,q,{})).objectives.rows[0].value,null);
  const b=await reviewTrialWithObjectives(d,q,{herdRun:a});
  assert.equal(b.review.counts.checked,0);assert.equal(b.objectives.rows[0].value,15);
  assert.equal(b.objectives.rows[0].limitStatus,null);assert.equal(b.objectives.rows[0].alsoLimit,false);
  assert.equal((await reviewObjectiveEvidence(d,q,{herdRun:a})).rows[0].value,15);
  await assert.rejects(reviewSavedDecisions(d,q,{herdRun:a}),{code:'no-active-annual-labour-limit'});
});

test('edits invalidate prior evidence and leave a negative value and matching interval, never clipped to zero',async()=>{
  const d=make(),base=await annual(d),q=await query(d,[{id:1,value:d.tables.RCR[0].Area+2,unit:'ha'}]);
  await assert.rejects(reviewTrialWithObjectives(d,q,{herdRun:base}),{code:'stale-annual-result'});
  const edited=(await projectSavedDecisions(d,q)).document,a=await annual(edited);
  const out=await reviewTrialWithObjectives(d,q,{herdRun:a}),r=map(out.review.rows);
  assert.equal(r[casual].value,-4);assert.equal(r[casual].status,'below');
  assert.equal(r[leisure].value,-13);assert.equal(r[leisure].status,'below');
  assert.equal(r[leisure].lowerMargin,-28);assert.equal(r[regular].value,-9);
  assert.notEqual((await query(d)).inputDigest,out.review.editedInputDigest);
});

test('disabled/unknown pointers stay disabled and casual only enables its corresponding limit',async()=>{
  const d=make(),a=d.optimization.indicators[0];a.Constrain=false;a.Objective=true;
  const p=await trial(d);
  assert.equal(map(p.objectives.rows)[casual].reason,'unsupported-goal');assert.equal(map(p.review.rows)[casual].value,null);
  a.Objective=false;assert(!Object.hasOwn(map((await trial(d)).review.rows),casual));
  d.optimization.indicators[1].ObjName='Labour balance other';
  const c=await trial(d);
  assert.equal(c.objectives.rows[0].reason,'unsupported-goal');assert.equal(c.review.rows[0].status,'unverified');
});

test('a valid leisure limit survives a minimization objective (unsupported here) or a missing goal weight',async()=>{
  const d=make();d.optimization.indicators[1].Direction=-1;
  let r=await trial(d);
  assert.equal(map(r.review.rows)[leisure].value,15);assert.equal(map(r.objectives.rows)[leisure].reason,'unsupported-goal');
  d.optimization.indicators[1].Direction=1;delete d.optimization.indicators[1].Weight;
  r=await trial(d);
  assert.equal(map(r.review.rows)[leisure].value,15);assert.equal(map(r.objectives.rows)[leisure].reason,'unrecorded-goal-weight');
  const q=await query(d),a=await annual(d);
  await assert.rejects(reviewObjectiveEvidence(d,q,{herdRun:a}),{code:'unrecorded-goal-weight'});
});

test('archive check keeps the missing casual unit and needs a matching signed original ledger',async()=>{
  const d=make(),p=inventedArchive(d),r=await annual(d);
  const a=await compareArchivedAnnualLabourComponents(d,r,p.input,p.bytes());
  assert(a.rows.every(x=>x.bitIdentical&&x.sameSign&&x.withinTolerance));
  assert.equal(a.rows[0].originalUnit,null);assert.equal(a.rows[0].unitBasis,'confirmed-annual-labour-ledger-and-manual');
  const b=await compareSavedDecisions(p.input,p.bytes(),{herdRun:r}),c=map(b.rows)[casual];
  assert(c.comparable&&c.sameInterval&&c.signMatches);assert(!c.unitKnown);
  assert.equal((await compareArchivedObjectives(p.input,p.bytes(),{herdRun:r})).counts.matching,2);
  p.r.modules.Labour.HiredLabor.Casual=129;
  await assert.rejects(compareSavedDecisions(p.input,p.bytes(),{herdRun:r}),{code:'unmatched-labour-ledger'});
});

test('duplicate archive fields, inconsistent units, forged results, stale archives and off-farm hours fail closed',async()=>{
  const d=make(),p=inventedArchive(d),r=await annual(d),m=p.r.metrics.find(x=>x.key==='Labour.Balance.Casual');
  p.r.metrics.push({...m});assert.throws(()=>readArchivedLabourComponent(p.r,casual),{code:'unmatched-labour-component'});
  p.r.metrics.pop();m.unit='d/month';assert.throws(()=>readArchivedLabourComponent(p.r,casual),{code:'unmatched-labour-unit'});
  r.result.metrics.find(x=>x.key==='Labour.HouseholdLeisureTime').value-=1;
  await assert.rejects(reviewNativeAnnualLabour(d,r),{code:'inconsistent-annual-result'});
  const n=make(),p2=inventedArchive(n);n.tables.HMR[0].RegularLaborInput=177;
  await assert.rejects(compareArchivedAnnualLabourComponents(n,await annual(n),p2.input,p2.bytes()),{code:'different-archived-input'});
  d.tables.HMR[0].OffFarmLaborInput=1;await assert.rejects(annual(d),{code:'unsupported-OffFarmLaborInput'});
});
