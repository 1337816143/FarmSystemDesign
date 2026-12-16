import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {artificialLand} from './fixtures/farmdesign-land-fabricated.mjs';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {syntheticAnnualHerd,herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';
import {feedDemo} from '../farmdesign-feed/demo.mjs';
import {energyRequired,energyDeclaration} from '../farmdesign-feed/energy-panel.js';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {herdAnnualDeclaration,runHerdAnnualTrial} from '../src/farmdesign/annual-herd-panel.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {describeAnnualFeedEnergy} from '../src/farmdesign/annual-structure.js';
import {digest} from '../src/farmdesign/document.js';
import {activeIndicators} from '../src/farmdesign/native-decision-contract.js';
import {projectSavedDecisions,reviewSavedDecisions,compareSavedDecisions} from '../src/farmdesign/native-candidate-review.js';

const request=async(d,changes=[])=>({farmId:d.farmId,inputDigest:await digest(d),changes});
const change=(id,value,unit='ha')=>({id,value,unit});
const run=async(d,changes=[],evidence={})=>reviewSavedDecisions(d,await request(d,changes),evidence);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const decision=(d,id,entity,variable,obj,unitMax)=>({DvrID:id,EntityType:entity,Variable:variable,ObjID:obj,
  Minimum:0,Maximum:unitMax,CasID:d.farmId,ExactUse:false});
const indicator=(d,id,entity,name,variable,lo,hi)=>({OuvID:id,CasID:d.farmId,EntityType:entity,ObjName:name,
  Variable:variable,Minimum:lo,Maximum:hi,Objective:true,Constrain:true,Direction:1,Original:-9999999,Weight:0});

function profitCase(){
  const {data:d}=syntheticAnnualExample();
  d.tables.FRT[0].Price=2;
  d.optimization={
    variables:[decision(d,85,'Fertilizer','AmountFertilizer',1,100)],
    indicators:[indicator(d,47,'EconomicResults','EconomicResults','OperatingProfit',470,470)]
  };
  return d;
}
const profitRun=d=>runAnnualTrial(d,annualDeclaration(d,{coverage:'yes',finance:'yes','currency-mode':'literal-source-only',
  'currency-source':'USD','no-other-ledgers':'yes','FRT-0':'kg/kg','PST-0':'litre/litre'}));
function herdCase(){
  const {data:d}=syntheticAnnualHerd();
  d.optimization={
    variables:[decision(d,70,'Animal','Number',1,100),decision(d,50,'Animal','Number',2,100)],
    indicators:[indicator(d,41,'sLabour','LabourBalance.Balance','Regular',11,13)]};
  return d;
}
const herdRun=d=>runHerdAnnualTrial(d,herdAnnualDeclaration(d,herdDemoDraft));

function feedCase(){
  const d=feedDemo();
  d.optimization.variables=[decision(d,2,'CropProduct','ToAnimals',1,5)];
  d.optimization.indicators.push({...d.optimization.indicators[2],Variable:'CP'});
  for(const [i,r] of d.optimization.indicators.entries())Object.assign(r,{OuvID:i+1,Objective:false});
  return d;
}
async function declarations(d){
  const intake={schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:{...FEED_INTAKE_UNITS},
    tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),certifiedNoProductCropIds:[2]};
  const scope=describeAnnualFeedEnergy(d,intake);
  return {sourceInputDigest:await digest(d),intake,energy:energyDeclaration(scope,new Set(energyRequired(scope)))};
}

test('measurement basis distinguishes bedding, annual quantities and self-supply weights',async()=>{
  const d=herdCase(),t=d.tables;
  t.ANM[0].BeddingSupplied=.5;
  t.PRD.push({...t.PRD[0],PrdID:2,FullSelfSupply:true});
  d.optimization.variables=[
    decision(d,41,'Animal','BeddingSupplied',1,10),
    decision(d,42,'CropProduct','ToHomeUse',1,20),
    decision(d,43,'CropProduct','ToHomeUse',2,20)
  ];
  const {review:r}=await run(d);
  assert.deepEqual(r.decisions.map(x=>[x.unit,x.measurementUnit]),[
    ['kg/head/day','kg DM/head/day'],['kg DM','kg DM/year'],['relative-weight','relative-weight']]);
  await assert.rejects(run(d,[change(42,4,'kg DM/year')]),{code:'invalid-decision-value'});
});

test('two published inputs preserve declared order, objective weights (including zero), roles and identity',async()=>{
  const {cases}=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
  for(const d of cases){
    const before=structuredClone(d),{review:r,document:copy}=await run(d);
    assert.deepEqual(copy,before);assert.deepEqual(d,before);assert.notEqual(copy,d);
    assert.equal(r.sourceInputDigest,r.editedInputDigest);assert.equal(r.settingsDigest,await digest(d.optimization.settings));
    assert.deepEqual(r.decisions.map(x=>x.id),d.optimization.variables.map(x=>x.DvrID));
    assert.deepEqual(r.rows.map(x=>x.id),d.optimization.indicators.filter(x=>x.Objective||x.Constrain).map(x=>x.OuvID));
    assert(r.rows.filter(x=>x.objective).every(x=>x.weight===0));
    assert.deepEqual(r.counts,{active:12,constraints:11,objectives:3,dual:2,checked:1,within:1,below:0,above:0,unverified:10});
    assert.equal(r.ranking,'not-assessed');assert.equal(r.wholeFarmFeasibility,'not-assessed');
    assert.equal(r.nativeDecisionOrder,'unverified');assert.equal(r.order,'saved-document');
    for(const key of ['native','nativeParity','searchEligible','verifiedForEdits'])assert.equal(r[key],false);
  }
});

test('order-independent requests produce one input, but a reordered or changed source invalidates a stale request',async()=>{
  const d=artificialLand(),first=[change(2,2),change(1,1)],q=await request(d,first);
  const a=await reviewSavedDecisions(d,q),b=await run(d,[...first].reverse());
  assert.deepEqual(a,b);assert.equal(a.review.changedCount,2);
  assert.deepEqual(a.review.decisions.map(x=>x.value),[1,2,1]);assert.equal(a.review.rows[2].value,1/3);
  assert.equal(a.review.rows[2].unit,'fraction');assert.equal(a.review.rows[2].lowerMargin,1/3-.25);
  assert.notEqual(a.review.sourceInputDigest,a.review.editedInputDigest);
  assert.notEqual(a.review.vectorDigest,(await run(d)).review.vectorDigest);
  for(const edit of [x=>x.optimization.variables.reverse(),x=>x.optimization.indicators[2].Maximum=.4,
    x=>x.optimization.settings={MultiFactor:200},x=>x.tables.RCR[2].Area=2]){
    const other=structuredClone(d);edit(other);
    await assert.rejects(reviewSavedDecisions(other,q),{code:'stale-input'});
  }
});

test('undefined frequency, over-limit and precision boundary never produce a made-up pass',async()=>{
  const d=artificialLand(),y=await run(d,[change(1,0),change(2,0)]);
  assert.equal(y.review.rows[2].status,'unverified');assert.equal(y.review.rows[2].reason,'undefined-frequency');
  assert.equal(y.review.rows[0].status,'below');assert.equal(y.review.rows[0].lowerMargin,-2);
  const z=await run(d,[change(1,10)]);assert.equal(z.review.rows[0].status,'above');assert.equal(z.review.rows[0].upperMargin,-6);
  d.optimization.indicators[0].Maximum=4-1e-13;
  const edge=(await run(d)).review.rows[0];assert.equal(edge.reason,'ambiguous-boundary');assert.equal(edge.status,'unverified');
});

test('no guessed paths, exact modes, tampered units, array holes or duplicate indicators',async()=>{
  const d=artificialLand(),q=await request(d);
  for(const changes of [[change(1,0,'kg')],[change(1,-1)],[change(2,1.4),change(2,1.4)],[change(2,NaN)],
    [change(3,Infinity)],[change(0,1)],[{...change(1,1),target:'ECN'}],Array(1)]){
    await assert.rejects(reviewSavedDecisions(d,{...q,changes}));
  }
  await assert.rejects(reviewSavedDecisions(d,q,{values:[1]}),{code:'invalid-evidence'});
  d.optimization.variables[0].ExactUse=true;
  assert.equal((await run(d)).review.decisions[0].status,'unverified');
  await assert.rejects(run(d,[change(1,0)]),{code:'unsupported-exact-mode'});
  d.optimization.indicators.push({...d.optimization.indicators[0],Objective:false,Constrain:false});
  await assert.rejects(run(d),{code:'ambiguous-indicator'});
});

test('annual profit: zero-width bound, explicit dual role, both signs, unconfirmed and stale labour/finance',async()=>{
  const d=profitCase(),original=await profitRun(d),input=structuredClone(d);
  const a=(await run(d,[],{profitRun:original})).review;
  assert.equal(a.rows[0].value,470);assert.equal(a.rows[0].unit,'USD/year');
  assert.equal(a.counts.dual,1);assert.equal(a.rows[0].weight,0);assert.equal(a.rows[0].direction,'max');
  assert.equal(a.rows[0].lowerMargin,0);assert.equal(a.rows[0].upperMargin,0);
  const pending=(await run(d)).review.rows[0];
  assert.equal(pending.value,null);assert.equal(pending.reason,'annual-profit-not-confirmed');
  for(const [amount,value,status] of [[24,472,'above'],[26,468,'below']]){
    const q=await request(d,[change(85,amount,'kg')]);
    await assert.rejects(reviewSavedDecisions(d,q,{profitRun:original}),{code:'stale-annual-result'});
    const changed=await projectSavedDecisions(d,q);
    const run2=await profitRun(changed.document);
    const row=(await reviewSavedDecisions(d,q,{profitRun:run2})).review.rows[0];
    assert.equal(row.value,value);assert.equal(row.status,status);
    run2.result.diagnostics['EconResults.OperatingProfit']++;
    await assert.rejects(reviewSavedDecisions(d,q,{profitRun:run2}),{code:'inconsistent-annual-result'});
  }
  assert.deepEqual(d,input);
  d.optimization.indicators[0].Constrain=false;
  const role=(await run(d)).review.rows[0];
  assert.equal(role.reason,'objective-only');assert.equal(role.minimum,null);
  await assert.rejects(run(d,[],{profitRun:await profitRun(d)}),{code:'no-active-operating-profit-limit'});
});

test('derived heads are read-only; labour re-evaluation requires a fresh candidate and confirmed herd run',async()=>{
  const d=herdCase(),original=await herdRun(d);
  const a=await run(d,[],{herdRun:original});
  assert.equal(a.review.rows[0].value,11);assert.equal(a.review.rows[0].status,'within');
  assert.equal(a.review.decisions[1].blocked,'derived-herd-size');
  await assert.rejects(run(d,[change(50,21,'head')]),{code:'derived-herd-size'});
  await assert.rejects(run(d,[change(70,1.5,'head')]),{code:'invalid-decision-value'});
  const edits=[change(70,42,'head')],{document:copy}=await run(d,edits);
  assert.equal(copy.tables.ANM[1].AnmNumber,20);
  assert.equal((await run(d,edits)).review.rows[0].value,null);
  await assert.rejects(run(d,edits,{herdRun:original}),{code:'stale-annual-result'});
  const checked=await run(d,edits,{herdRun:await herdRun(copy)});
  assert.equal(checked.review.rows[0].value,9);assert.equal(checked.review.rows[0].lowerMargin,-2);
  assert.equal(checked.review.rows[0].status,'below');
});

test('feed recomputation explicitly checks intake and energy declarations; self-supply is not kg',async()=>{
  const d=feedCase(),feed=await declarations(d),before=structuredClone(d);
  assert.equal((await run(d)).review.counts.checked,0);
  const partial={sourceInputDigest:feed.sourceInputDigest,intake:feed.intake};
  const a=await run(d,[],{feed:partial});
  assert.equal(a.review.counts.checked,2);assert.equal(a.review.rows[0].value,-36.25);
  assert.equal(a.review.rows[0].unit,'%');assert.equal(a.review.rows[1].status,'below');
  assert.equal(a.review.rows[2].reason,'energy-not-confirmed');
  const all=await run(d,[],{feed});assert.equal(all.review.counts.checked,4);
  assert.deepEqual(all.review.rows.map(r=>r.group),['intake','intake','energy','energy']);
  await assert.rejects(run(d,[change(2,3,'kg DM')]),{code:'invalid-decision-value'});
  const edits=[change(2,3,'relative-weight')];
  await assert.rejects(run(d,edits,{feed}),{code:'stale-feed-declaration'});
  const e=await run(d,edits),fresh=await run(d,edits,{feed:await declarations(e.document)});
  assert.equal(fresh.review.rows[0].value,-6.25);
  assert.deepEqual(d,before);
  feed.intake.sourceComplete=false;
  await assert.rejects(run(d,[],{feed}),{code:'feed-coverage-unconfirmed'});
});

function fabricatedPair(){
  const d=profitCase(),hash='c'.repeat(64),version='4.21.7.0';
  d.provenance={version,archiveSHA256:hash,farmDBSHA256:hash,heuristicsDBSHA256:hash};
  const key=activeIndicators(d)[0].key,input=Buffer.from('\ufeff'+JSON.stringify(d,null,1));
  const m={key,native:true,status:'finite',value:470,unit:'USD/year',isObjective:true,direction:1};
  const c={key,status:'finite',value:470,minimum:470,maximum:470,enabled:true};
  const output={native:true,engineVersion:version,farmId:d.farmId,runtimeOptions:d.runtimeOptions,inputDigest:sha(input),
    metrics:[m],constraints:[c],identity:{version,archiveSHA256:hash,hashes:Object.fromEntries([
      'Input/FarmDB.mdb','Input/de.mdb','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'
    ].map(k=>[k,hash]))}};
  return {d,input,m,c,bytes:()=>Buffer.from(JSON.stringify(output))};
}

test('offline pair: preserve missing units; a tiny numeric mismatch can still reverse the interval decision',async()=>{
  const {d,input,m,c,bytes}=fabricatedPair(),runs={profitRun:await profitRun(d)};
  const r=await compareSavedDecisions(input,bytes(),runs);
  assert.equal(r.rawInputDigest,sha(input));assert.notEqual(r.rawInputDigest,r.sourceInputDigest);
  assert.equal(r.rows[0].bitIdentical,true);assert.equal(r.rows[0].comparable,true);
  assert.equal(r.rows[0].withinTolerance,true);assert.equal(r.rows[0].sameInterval,true);
  m.value=c.value=470+1e-10;
  const n=await compareSavedDecisions(input,bytes(),runs);
  assert.equal(n.rows[0].bitIdentical,false);assert.equal(n.rows[0].withinTolerance,true);assert.equal(n.rows[0].sameInterval,false);
  m.unit=null;
  const missing=await compareSavedDecisions(input,bytes(),runs);
  assert.equal(missing.rows[0].unitKnown,false);assert.equal(missing.rows[0].comparable,false);
  assert.equal(missing.rows[0].withinTolerance,null);
  m.unit='USD/ha/year';
  await assert.rejects(compareSavedDecisions(input,bytes(),runs),{code:'reference-unit-mismatch'});
  m.direction=-1;
  await assert.rejects(compareSavedDecisions(input,bytes(),runs),{code:'unmatched-reference-role'});
  await assert.rejects(compareSavedDecisions(Buffer.from(JSON.stringify(d)),bytes(),runs),{code:'original-input-hash'});
});
