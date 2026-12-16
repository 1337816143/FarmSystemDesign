import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {artificialLand} from './fixtures/farmdesign-land-fabricated.mjs';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {syntheticAnnualHerd,herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';
import {input as nutrientDemo,soilDemo} from '../farmdesign-nutrients/demo.mjs';
import {feedDemo} from '../farmdesign-feed/demo.mjs';
import {energyRequired,energyDeclaration} from '../farmdesign-feed/energy-panel.js';
import {annualDeclaration,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';
import {herdAnnualDeclaration,runHerdAnnualTrial} from '../src/farmdesign/annual-herd-panel.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {describeAnnualFeedEnergy} from '../src/farmdesign/annual-structure.js';
import {digest} from '../src/farmdesign/document.js';
import {activeIndicators} from '../src/farmdesign/native-decision-contract.js';
import {projectSavedDecisions,reviewSavedDecisions,compareSavedDecisions,savedBalanceFields,savedResidualFields} from '../src/farmdesign/native-candidate-review.js';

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

function balanceCase(){
  const d=nutrientDemo();
  d.optimization.variables=[decision(d,11,'Fertilizer','AmountFertilizer',1,500),
    decision(d,12,'RotationCrop','Area',1,6)];
  d.optimization.indicators.push({...indicator(d,5,'SumArea','Farm','Area',2,3),Objective:false},
    {...indicator(d,6,'sNPK','NutrientFlow.SoilLosses','N',-80,80),Objective:false});
  return d;
}
async function gateClaims(d){
  const fields=await savedBalanceFields(d);
  const area=d.tables.RCR.reduce((sum,r)=>sum+r.Area,0);
  return {sourceInputDigest:await digest(d),
    claims:Object.fromEntries(fields.map(f=>[f.key,f.number?String(area):'confirmed']))};
}
const balanceTrial=async d=>(await run(d,[],{balance:await gateClaims(d)})).review;
const closeBalance=(a,b)=>assert(Number.isFinite(a)&&Math.abs(a-b)<1e-10);
test('trial balances: disjoint keys, signed per-hectare margins and exact inclusive endpoints',async()=>{
  const d=balanceCase(),before=structuredClone(d),basic=(await run(d)).review;
  assert.equal(basic.counts.checked,1);
  assert.equal(basic.rows.filter(x=>x.reason==='balance-not-confirmed').length,3);
  const r=await balanceTrial(d),[n,p,k,land,soil]=r.rows;
  assert.deepEqual(d,before);
  assert.equal(r.rows.length,5);assert.equal(r.counts.checked,4);
  assert.deepEqual(r.rows.map(x=>x.status),['above','within','below','within','unverified']);
  assert.deepEqual(land,basic.rows[3]);assert.deepEqual(soil,basic.rows[4]);assert.equal(soil.value,null);
  closeBalance(n.value,(7+14.3+57.9+3.125+.054-3.8-.08-.1)/2.5);
  closeBalance(p.value,(3.4+5+.036-.57-.02-.0475)/2.5);
  closeBalance(k.value,(1.2+7.5+.018-.95-.04-.041)/2.5);
  for(const x of [n,p,k]){
    assert.equal(x.unit,'kg '+x.variable+'/ha/year');
    assert.equal(x.lowerMargin,x.value-x.minimum);assert.equal(x.upperMargin,x.maximum-x.value);
    const role=d.optimization.indicators.find(v=>v.OuvID===x.id);
    role.Minimum=role.Maximum=x.value;role.Original=-123;
  }
  assert.equal((await balanceTrial(d)).counts.within,4);
  assert.equal(r.sources.length,1);assert.equal(r.sources[0].group,'balance');
  assert.equal(r.sources[0].declarationDigest,await digest(await gateClaims(before)));
  assert(!r.searchEligible&&!r.nativeParity&&r.wholeFarmFeasibility==='not-assessed');
  Object.assign(d.optimization.indicators[0],{Constrain:false,Objective:true,Direction:-1});
  Object.assign(d.optimization.indicators[1],{Objective:true,Direction:-1});
  d.optimization.indicators.reverse();
  const changed=await balanceTrial(d);
  assert.deepEqual(changed.rows.map(x=>x.id),[6,5,3,2,1]);
  assert.equal(changed.rows[4].reason,'objective-only');assert.equal(changed.rows[4].value,null);
  assert.equal(changed.rows[3].value,p.value);assert.equal(changed.counts.dual,1);
  assert.equal(changed.rows[3].direction,'min');assert.equal(changed.counts.checked,3);
});
test('trial balances: require every dedicated confirmation with exact identity; no submitted results',async()=>{
  const d=balanceCase(),c=await gateClaims(d);
  assert.equal(c.claims['gate-limits'],'confirmed');assert.equal(c.claims.area,'2.5');
  for(const k of Object.keys(c.claims)){
    const copy=structuredClone(c);delete copy.claims[k];
    await assert.rejects(run(d,[],{balance:copy}),{code:'incomplete-balance-declaration'});
  }
  for(const patch of [{'gate-limits':'yes'},{'gate-purchase-1':true},{'gate-crop-2':1},
    {area:2.5},{area:'2.5 ha'},{area:'0x10'},{area:'-1'},{area:'0'},{area:'1e999'},{area:'2.75'},
    {nutrientBalance:1},{'animal-ledgers':'confirmed'},{bound:42}]){
    await assert.rejects(run(d,[],{balance:{...c,claims:{...c.claims,...patch}}}),e=>!!e.code);
  }
  await assert.rejects(run(d,[],{balance:{...c,result:1}}),{code:'stale-balance-declaration'});
  await assert.rejects(run(d,[],{balance:null}),{code:'stale-balance-declaration'});
  for(const role of d.optimization.indicators.slice(0,3))role.Constrain=false;
  assert.equal(await savedBalanceFields(d),null);
  await assert.rejects(run(d,[],{balance:{...c,sourceInputDigest:await digest(d)}}),{code:'no-balance-limits'});
});
test('trial balances: the entered area corroborates the ledger; it never replaces the denominator',async()=>{
  const d=balanceCase(),c=await gateClaims(d),expected=await balanceTrial(d);
  c.claims.area='2.500000002';
  const accepted=(await run(d,[],{balance:c})).review;
  assert.deepEqual(accepted.rows,expected.rows);
  c.claims.area='2.50000002';
  await assert.rejects(run(d,[],{balance:c}),{code:'transfer-area'});
});
test('trial balances: changing fertilizer or area needs fresh consent, new mass and denominator',async()=>{
  const d=balanceCase(),balance=await gateClaims(d),r=await balanceTrial(d);
  const edits=[change(11,140,'kg')],edited=(await run(d,edits)).document;
  await assert.rejects(run(d,edits,{balance}),{code:'stale-balance-declaration'});
  const a=(await run(d,edits,{balance:await gateClaims(edited)})).review;
  closeBalance(a.rows[0].value-r.rows[0].value,20*.5*.1/2.5);
  closeBalance(a.rows[1].value-r.rows[1].value,20*.5*.05/2.5);
  assert.notEqual(a.editedInputDigest,r.editedInputDigest);
  assert.equal(a.sourceInputDigest,r.sourceInputDigest);
  assert.notEqual(a.sources[0].declarationDigest,r.sources[0].declarationDigest);
  const larger=[change(12,2)],next=(await run(d,larger)).document;
  await assert.rejects(run(d,larger,{balance}),{code:'stale-balance-declaration'});
  const staleArea={...balance,sourceInputDigest:await digest(next)};
  await assert.rejects(run(d,larger,{balance:staleArea}),{code:'transfer-area'});
  const b=(await run(d,larger,{balance:await gateClaims(next)})).review;
  assert.equal(b.rows[3].value,3.5);assert.equal(b.rows[3].status,'above');
  closeBalance(b.rows[1].value,(r.rows[1].value*2.5+2-500*.25*.003)/3.5);
  assert.equal(d.tables.RCR[0].Area,1);assert.equal(d.tables.FRT[0].Amount,120);
});
test('trial balances: uncertain fertilizer, conflicting uses and unsupported cases do not become zero',async()=>{
  const d=balanceCase();d.tables.FRT[0].DMContent=0;
  const withheld=await balanceTrial(d);
  assert.equal(withheld.counts.checked,1);
  assert(withheld.rows.slice(0,3).every(v=>v.status==='unverified'&&v.value===null&&
    v.lowerMargin===null&&v.upperMargin===null&&v.reason==='gate-zero-DM'));
  assert.equal(withheld.rows[3].status,'within');
  const partial=balanceCase();partial.tables.FRT[1].PContent=null;
  assert.deepEqual((await balanceTrial(partial)).rows.slice(0,3).map(r=>r.group),['balance',null,'balance']);
  const conflict=balanceCase();conflict.tables.APR[0].ToHomeUse=35;
  assert.equal((await balanceTrial(conflict)).counts.checked,1);
  const fuel=balanceCase();fuel.tables.PRD[0].ToBurning=1;
  await assert.rejects(balanceTrial(fuel),{code:'gate-paths'});
  const dormant=balanceCase();
  dormant.tables.ANM.push({...dormant.tables.ANM[0],AnmID:7,AnmNumber:0,Weight:0,EDMFactor:0,
    Whereabouts:'0|0|0|0',LengthGrazingPeriod:0});
  const c=await gateClaims(dormant);assert.equal(c.claims['gate-inactive-7'],'confirmed');
  delete c.claims['gate-inactive-7'];
  await assert.rejects(run(dormant,[],{balance:c}),{code:'incomplete-balance-declaration'});
  assert.equal((await balanceTrial(dormant)).counts.checked,4);
  for(const change of [d=>d.tables.APR=[],d=>d.provenance.version='4.21.5.0',d=>d.tables.HMR[0]._Number=2]){
    const other=balanceCase();change(other);assert.equal(await savedBalanceFields(other),null);
    const r=(await run(other)).review;assert.equal(r.counts.checked,1);assert.equal(r.rows[0].reason,'balance-outside-scope');
  }
});
async function balancePair(){
  const d=balanceCase(),p=fabricatedPair();
  d.provenance=p.d.provenance;
  d.optimization.indicators=d.optimization.indicators.slice(0,1);
  const input=Buffer.from(JSON.stringify(d)),balance=await gateClaims(d);
  const output=JSON.parse(p.bytes()),m=output.metrics[0],c=output.constraints[0];
  output.farmId=d.farmId;output.inputDigest=sha(input);
  const n=78.399,rate=n/2.5,key='sNPK:NutrientFlow.Balance:N';
  Object.assign(m,{key,value:rate,unit:null,isObjective:false});
  Object.assign(c,{key,value:rate,minimum:1,maximum:8});
  const modules=output.modules={Areas:{FarmSize:{Area:2.5}},NutrientFlows:{Balance:{N:n}},NutrientFlowsPerHa:{Balance:{N:rate}}};
  const replay=()=>compareSavedDecisions(input,Buffer.from(JSON.stringify(output)),{balance});
  return {m,c,modules,replay};
}
test('trial balance references: a blank metric unit stays blank, both archived ledgers must corroborate the basis',async()=>{
  const ok=await balancePair(),[row]=(await ok.replay()).rows;
  assert.equal(row.unitKnown,false);assert.equal(row.unitBasis,'confirmed-annual-and-per-ha-balances');
  assert(row.comparable&&row.sameInterval&&row.withinTolerance&&row.signMatches);
  for(const change of [
    p=>p.m.unit='kg N/year',p=>p.m.unit='kg P/ha/year',p=>delete p.m.unit,
    p=>delete p.modules.NutrientFlows,p=>p.modules.NutrientFlowsPerHa.Balance.N=78.399,
    p=>p.modules.NutrientFlows.Balance.N+=.1,p=>p.modules.Areas.FarmSize.Area=1,
    p=>delete p.modules.Areas,p=>p.c.value+=1e-11,p=>p.c.minimum=.5
  ]){
    const p=await balancePair();change(p);
    await assert.rejects(p.replay(),e=>!!e.code);
  }
});

function mixedCase(){
  const d=soilDemo();
  d.optimization.variables=balanceCase().optimization.variables;
  d.optimization.indicators.push({...indicator(d,10,'SumArea','Farm','Area',2,3),Objective:false});
  return d;
}
async function residualClaims(d){
  const fields=await savedResidualFields(d);
  const area=d.tables.RCR.reduce((sum,r)=>sum+r.Area,0);
  return {sourceInputDigest:await digest(d),
    claims:Object.fromEntries(fields.map(f=>[f.key,f.number?String(area):'confirmed']))};
}
const allInputs=async d=>({balance:await gateClaims(d),residual:await residualClaims(d)});
const mixedTrial=async d=>(await run(d,[],await allInputs(d))).review;

test('soil residuals: keep signed residuals and whole-farm balances in separate rows and declarations',async()=>{
  const d=mixedCase(),before=structuredClone(d),claims=await allInputs(d);
  const basic=(await run(d)).review;
  assert.deepEqual(basic.rows.map(v=>v.reason),[...Array(3).fill('balance-not-confirmed'),
    ...Array(3).fill('residual-not-confirmed'),null]);
  const a=(await run(d,[],{balance:claims.balance})).review;
  const z=(await run(d,[],{residual:claims.residual})).review;
  const both=(await run(d,[],claims)).review;
  assert.deepEqual(d,before);
  assert.equal(a.counts.checked,4);assert.equal(z.counts.checked,4);assert.equal(both.counts.checked,7);
  assert.deepEqual(a.rows.slice(3),basic.rows.slice(3));
  assert.deepEqual(z.rows.slice(0,3),basic.rows.slice(0,3));
  assert.deepEqual(both.rows,[...a.rows.slice(0,3),...z.rows.slice(3)]);
  assert.deepEqual(both.sources,[...a.sources,...z.sources]);
  assert.notEqual(both.sources[0].declarationDigest,both.sources[1].declarationDigest);
  const [n,p,k]=both.rows.slice(3);
  closeBalance(n.value,(14.7+3.125+.7056+8.299682571045862-5.046-9.75)/2.5);
  closeBalance(p.value,2.7305/2.5);closeBalance(k.value,-24.593/2.5);
  assert.deepEqual([n,p,k].map(r=>r.status),['above','below','within']);
  assert(k.value<0&&k.lowerMargin>0&&k.upperMargin>0);
  for(const [i,row] of [n,p,k].entries()){
    assert.equal(row.group,'residual');assert.notEqual(row.value,both.rows[i].value);
    assert.equal(row.unit,'kg '+row.variable+'/ha/year');
    const role=d.optimization.indicators[i+3];
    role.Minimum=role.Maximum=row.value;role.Original=123456;
  }
  assert((await mixedTrial(d)).rows.slice(3,6).every(r=>r.status==='within'&&r.lowerMargin===0&&r.upperMargin===0));
  Object.assign(d.optimization.indicators[3],{Objective:true,Direction:-1,Constrain:false});
  Object.assign(d.optimization.indicators[4],{Objective:true,Direction:1});
  d.optimization.indicators.reverse();
  const byId=new Map((await mixedTrial(d)).rows.map(row=>[row.id,row]));
  assert.equal(byId.get(4).reason,'objective-only');assert.equal(byId.get(4).value,null);
  assert.equal(byId.get(5).direction,'max');assert.equal(byId.get(5).status,'within');
  assert(!both.nativeParity&&!both.searchEligible&&both.wholeFarmFeasibility==='not-assessed');
});

test('soil residuals: no shared consent, partial consent, stale area or precomputed measurements',async()=>{
  const d=mixedCase(),{balance,residual}=await allInputs(d);
  for(const key of ['loss-signed','loss-limits','loss-dmd','loss-recipient-2','area'])assert(Object.hasOwn(residual.claims,key));
  for(const key of Object.keys(residual.claims)){
    const copy=structuredClone(residual);delete copy.claims[key];
    await assert.rejects(run(d,[],{balance,residual:copy}),{code:'incomplete-residual-declaration'});
  }
  for(const patch of [{'loss-signed':true},{'loss-limits':'yes'},{'gate-limits':'confirmed'},{area:'2.50002'},{area:'-1'},
    {area:'2.5 ha'},{area:'0x2'},{soilValue:0},{point:1},{unit:'kg/ha'},{n:-1}]){
    await assert.rejects(run(d,[],{residual:{...residual,claims:{...residual.claims,...patch}}}),e=>!!e.code);
  }
  await assert.rejects(run(d,[],{balance:residual}),{code:'incomplete-balance-declaration'});
  await assert.rejects(run(d,[],{residual:balance}),{code:'incomplete-residual-declaration'});
  await assert.rejects(run(d,[],{residual:{...residual,value:42}}),{code:'stale-residual-declaration'});
  const same={...residual,claims:{...residual.claims,area:'2.500000002'}};
  assert.deepEqual((await run(d,[],{residual:same})).review.rows,(await run(d,[],{residual})).review.rows);
  for(const role of d.optimization.indicators.slice(3,6))role.Constrain=false;
  assert.equal(await savedResidualFields(d),null);assert(await savedBalanceFields(d));
  await assert.rejects(run(d,[],{residual:{...residual,sourceInputDigest:await digest(d)}}),{code:'no-residual-limits'});
});

test('soil residuals: changes recalculate both ledgers and require fresh declarations',async()=>{
  const d=mixedCase(),old=await allInputs(d),base=await mixedTrial(d),changes=[change(11,140,'kg')];
  const doc=(await run(d,changes)).document,claims=await allInputs(doc);
  await assert.rejects(run(d,changes,{...claims,residual:old.residual}),{code:'stale-residual-declaration'});
  await assert.rejects(run(d,changes,{...claims,balance:old.balance}),{code:'stale-balance-declaration'});
  const changed=(await run(d,changes,claims)).review;
  closeBalance(changed.rows[0].value-base.rows[0].value,20*.5*.1/2.5);
  closeBalance(changed.rows[3].value-base.rows[3].value,20*.5*.1*(1-.18*.04)/2.5);
  closeBalance(changed.rows[4].value-base.rows[4].value,20*.5*.05/2.5);
  const areaChanges=[change(12,2)],bigger=(await run(d,areaChanges)).document;
  const stale=await residualClaims(bigger);stale.claims.area='2.5';
  await assert.rejects(run(d,areaChanges,{residual:stale}),{code:'transfer-area'});
  const updated=(await run(d,areaChanges,await allInputs(bigger))).review;
  assert.equal(updated.rows[6].value,3.5);assert.notEqual(updated.rows[3].value,changed.rows[3].value);
  assert.equal(d.tables.FRT[0].Amount,120);assert.equal(d.tables.RCR[0].Area,1);
});

test('soil residuals: preserve unrelated limits when soil prerequisites or fertilizer basis fail',async()=>{
  const d=mixedCase();d.tables.FRT[0].DMContent=0;
  const r=await mixedTrial(d);assert.equal(r.counts.checked,1);
  for(const [i,v] of r.rows.slice(0,6).entries()){
    assert.equal(v.status,'unverified');assert.equal(v.reason,i<3?'gate-zero-DM':'loss-zero-dm');
    assert.equal(v.value,null);assert.equal(v.upperMargin,null);assert.equal(v.lowerMargin,null);
  }
  const f=mixedCase();f.tables.CFR=nutrientDemo().tables.CFR;
  const c=await mixedTrial(f);assert.equal(c.counts.checked,4);
  assert(c.rows.slice(3,6).every(v=>v.value===null&&v.reason==='loss-field-fertilizer'));
  assert.deepEqual(c.rows.slice(0,3),(await balanceTrial(f)).rows.slice(0,3));
  const missing=mixedCase();missing.tables.MAN[1].FractionBeddingMaterial=0;
  assert.equal(await savedResidualFields(missing),null);
  const k=await balanceTrial(missing);assert.equal(k.counts.checked,4);
  assert(k.rows.slice(3,6).every(v=>v.value===null&&v.reason==='residual-outside-scope'));
});

async function residualPair(){
  const d=mixedCase(),p=fabricatedPair();
  d.provenance=p.d.provenance;
  d.optimization.indicators=d.optimization.indicators.slice(5,6);
  const input=Buffer.from(JSON.stringify(d)),residual=await residualClaims(d);
  const output=JSON.parse(p.bytes()),m=output.metrics[0],c=output.constraints[0];
  output.farmId=d.farmId;output.inputDigest=sha(input);
  const k=-24.593,rate=k/2.5,key='sNPK:NutrientFlow.SoilLosses:K';
  Object.assign(m,{key,value:rate,unit:'kg element/ha/year',isObjective:false});
  Object.assign(c,{key,value:rate,minimum:-12,maximum:8});
  const modules=output.modules={Areas:{FarmSize:{Area:2.5}},NutrientFlows:{SoilLosses:{K:k}},NutrientFlowsPerHa:{SoilLosses:{K:rate}}};
  const replay=()=>compareSavedDecisions(input,Buffer.from(JSON.stringify(output)),{residual});
  return {m,c,modules,replay};
}
test('soil references: generic elemental units require the named element in both ledgers',async()=>{
  const ok=await residualPair(),[row]=(await ok.replay()).rows;
  assert(row.unitKnown&&row.comparable&&row.sameInterval&&row.withinTolerance&&row.signMatches);
  assert.equal(row.unitBasis,'confirmed-annual-and-per-ha-soil-residuals');
  for(const change of [
    p=>p.m.unit='kg N/ha/year',p=>p.m.unit='kg element/year',p=>p.m.unit=null,p=>delete p.m.unit,
    p=>p.modules.NutrientFlowsPerHa.SoilLosses.K*=-1,p=>p.modules.NutrientFlows.SoilLosses.K+=.2,
    p=>p.modules.NutrientFlows={Balance:{K:-24.593}},p=>p.modules.Areas.FarmSize.Area=1,
    p=>delete p.modules.NutrientFlowsPerHa.SoilLosses.K,p=>p.c.value+=1e-11,p=>p.c.minimum=-11
  ]){
    const p=await residualPair();change(p);await assert.rejects(p.replay(),e=>!!e.code);
  }
});
