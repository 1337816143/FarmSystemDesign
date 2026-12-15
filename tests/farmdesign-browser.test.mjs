import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clone,digest} from '../src/farmdesign/document.js';
import {evaluateAccounting} from '../src/farmdesign/accounting.js';
import {optimizeBrowser} from '../src/farmdesign/browser-optimizer.js';
import {browserMode,recalculate,measured,planSettings,toOptions,inspectCandidate,
    importedDocument,snapshot,sameAsAuthor,ensureDocument,searchMetric} from '../src/farmdesign/browser-state.js';
import {panels} from '../src/farmdesign/browser-panels.js';
import {pair} from '../src/farmdesign/i18n.js';
const catalog=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
const [a,b]=catalog.cases;
const fromFile=name=>readFileSync(new URL(name,import.meta.url),'utf8');
test('Pages uses independent browser code; original loopback remains an explicit, separate path',()=>{
  assert.equal(browserMode({hostname:'1337816143.github.io'}),true);
  assert.equal(browserMode({hostname:'127.0.0.1'}),false);
  assert.equal(browserMode({hostname:'127.0.0.1',search:'?fd=browser'}),true);
  assert.equal(browserMode({hostname:'localhost'}),false);
  assert.equal(browserMode({hostname:'[::1]'}),false);
  for(const file of ['browser-workbench.js','browser-state.js','browser-search.worker.js','browser-panels.js','browser-optimizer.js','accounting.js','input-panel.js']){
    const text=fromFile('../src/farmdesign/'+file);
    assert.doesNotMatch(text,/api\/farmdesign|localStorage\.clear\(|\.sendBeacon\(|XMLHttpRequest/);
    assert.ok(fromFile('../sw.js').includes('./src/farmdesign/'+file));
  }
  assert.match(fromFile('../src/farmdesign/ui.js'),/import \{[^}]*structuredKind[^}]*\} from '\.\/input-controls\.js'/);
});
test('editing inputs loses author status; genuine author labels require identical source content',()=>{
  assert.equal(sameAsAuthor(clone(a),catalog),true);
  const d=clone(a);d.tables.RCR[0].Area+=.01;
  assert.equal(sameAsAuthor(d,catalog),false);
  assert.ok(Math.abs(measured(recalculate(d),'Areas.FarmSize.Area').value-1.175)<1e-10);
  d.tables.RCR[0].Area=-1;assert.throws(()=>recalculate(d));
  d.tables.RCR[0].Area=.7;d.optimization.variables={};assert.throws(()=>ensureDocument(d));
});
test('browser records distinguish inputs from alleged outputs and reject tampering after serialization',async()=>{
  const run=await snapshot(a,recalculate(a));
  assert.equal(run.implementation.nativeExecuted,false);
  assert.equal(run.implementation.originalParity,'not-verified');
  assert.deepEqual(await importedDocument(JSON.parse(JSON.stringify(run))),a);
  run.result.metrics[0].value++;await assert.rejects(importedDocument(run),/DIGEST/);
  const archive={schema:'FarmSystemDesign.FarmDESIGN.Run',document:b,result:{value:123},inputDigest:await digest(b),resultDigest:await digest({value:123})};
  assert.deepEqual(await importedDocument(archive),b);
  archive.document=clone(a);await assert.rejects(importedDocument(archive),/DIGEST/);
});
test('out-of-range search settings, unresolved inputs and incompatible rotations cannot start search',()=>{
  const r=recalculate(a),settings=planSettings(a,r);
  assert.equal(settings.variables.filter(x=>x.active).length,4);
  assert.equal(settings.constraints.length,3);
  const invalid=fn=>{const edited=clone(settings);fn(edited);assert.throws(()=>toOptions(edited,r));};
  invalid(s=>{s.constraints[0].min=1e6;});
  invalid(s=>{s.variables[1].rotId=140;});
  invalid(s=>{s.variables[0].min=0;});
  invalid(s=>{s.objectives.push(s.objectives[0]);});
  invalid(s=>{s.population=41;});
  invalid(s=>{s.seed=2.7;});
  invalid(s=>{s.constraints.push({key:'unknown',min:0});});
  assert.equal(searchMetric({key:'Areas.Shannon',value:null,status:'unavailable'}),false);
  const noAreas=clone(a);noAreas.optimization.variables=[];
  const empty=planSettings(noAreas,r);
  assert.throws(()=>toOptions(empty,r),/AREA_GROUP/);
});
for(const [doc,passes,count] of [[a,31,8],[b,13,6]])test('real browser pipeline: recompute every sampled design for published case '+doc.farmId,async()=>{
  const original=clone(doc), r=recalculate(doc),options=toOptions(planSettings(doc,r),r);
  const report=await optimizeBrowser(doc,options,{evaluate:evaluateAccounting});
  assert.equal(report.evaluations,72);assert.equal(report.feasible,passes);assert.equal(report.candidates.length,count);
  const all=report.candidates.map(c=>inspectCandidate(doc,options,c));
  assert.ok(all.every(it=>it.document!==doc));
  const candidate=clone(report.candidates[0]);
  candidate.scores[options.objectives[0].key]*=2;
  assert.throws(()=>inspectCandidate(doc,options,candidate),/CANDIDATE_SCORE/);
  candidate.values[0]+=1;
  assert.throws(()=>inspectCandidate(doc,options,candidate),/CANDIDATE_AREA|CANDIDATE_BALANCE/);
  assert.deepEqual(doc,original);
  const {candidates,...meta}=report;
  const search={options,report:{...meta,candidates:candidates.map(({document,...other})=>other)}};
  const record=await snapshot(doc,r,search);
  assert.deepEqual(await importedDocument(JSON.parse(JSON.stringify(record))),doc);
});
test('untrusted input labels are escaped, unavailable indicators are not silently zeroed',()=>{
  const doc=clone(a);doc.tables.RCR[0].Name='<img onerror=1>';doc.tables.ECN[0].Currenc='<img onerror=2>';
  const result=recalculate(doc),state={document:doc,result,settings:planSettings(doc,result),catalog,plans:[]};
  for(const lang of ['zh','en','both']){
    const view=panels(state,lang,(zh,en)=>pair(zh,en,lang),()=>'<button></button>');
    const content=view.overview()+view.results()+view.setup()+view.sources();
    assert.ok(content.includes('&lt;img'));assert.ok(!content.includes('<img'));
    assert.match(view.results(),/Unavailable|不可用/);
  }
});

test('edits can be calculated but known source-area violations block search',()=>{
  for(const [doc,changed,scope] of [[a,.71,'Field'],[b,.16,'Farm']]){
    const changedDoc=clone(doc);changedDoc.tables.RCR[0].Area=changed;
    const r=recalculate(changedDoc),settings=planSettings(changedDoc,r);
    assert.ok(measured(r,'Areas.FarmSize.Area').value>measured(recalculate(doc),'Areas.FarmSize.Area').value);
    assert.throws(()=>toOptions(settings,r),new RegExp('INITIAL_AREA_CONSTRAINT: '+scope));
  }
  const edited=clone(a);edited.optimization.indicators.find(v=>v.Constrain&&v.EntityType==='SumArea').ObjName='unknown';
  const r=recalculate(edited);
  assert.throws(()=>toOptions(planSettings(edited,r),r),/AREA_SCOPE_UNKNOWN/);
});
test('an existing labour deficit is surfaced instead of silently removing the constraint',()=>{
  const r=recalculate(a);measured(r,'Labour.CasualSurplus').value=-1;
  const settings=planSettings(a,r);
  assert.throws(()=>toOptions(settings,r),/INITIAL_CONSTRAINT: Labour.CasualSurplus/);
});
