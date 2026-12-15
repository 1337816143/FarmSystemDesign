import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {artificialLand} from './fixtures/farmdesign-land-fabricated.mjs';
import {digest} from '../src/farmdesign/document.js';
import {activeIndicators,inspectDecisionSpace,projectDecisionInputs} from '../src/farmdesign/native-decision-contract.js';
import {auditOriginalPair} from '../src/farmdesign/native-reference-replay.js';

const data=name=>JSON.parse(readFileSync(new URL('../data/farmdesign/'+name,import.meta.url),'utf8'));
const request=async(d,changes)=>({farmId:d.farmId,inputDigest:await digest(d),changes});
function add(d,entity,variable,objectId=1,maximum=100){
  const a=d.optimization.variables;
  a.push({DvrID:a.length+1,CasID:d.farmId,EntityType:entity,Variable:variable,
    ObjID:objectId,Minimum:0,Maximum:maximum,ExactUse:false});
}
function pair(){
  const d=artificialLand(),hash='a'.repeat(64);
  d.provenance={version:'4.21.7.0',archiveSHA256:hash,farmDBSHA256:hash,heuristicsDBSHA256:hash};
  d.runtimeOptions={networkMetrics:'None'};
  const input=Buffer.from('\ufeff'+JSON.stringify(d,null,1)),measurements=[4,3,2/3,4,2];
  const r={native:true,engineVersion:'4.21.7.0',farmId:d.farmId,runtimeOptions:d.runtimeOptions,
    inputDigest:createHash('sha256').update(input).digest('hex'),identity:{version:'4.21.7.0',
      archiveSHA256:hash,hashes:Object.fromEntries(['Input/FarmDB.mdb','Input/de.mdb','Bin/DAL.dll','Bin/DE.dll',
        'Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'].map(k=>[k,hash]))},
    metrics:activeIndicators(d).map((row,i)=>({key:row.key,native:true,status:'finite',
      value:measurements[i],unit:['ha','ha','fraction','h/year',null][i]})),
    constraints:activeIndicators(d).map((row,i)=>({key:row.key,enabled:row.constraint,
      value:measurements[i],status:'finite',minimum:row.minimum,maximum:row.maximum}))};
  return {d,r,input,bytes:()=>Buffer.from(JSON.stringify(r))};
}
test('declaration fields map to public field definitions and preserve identities',()=>{
  const map=data('native-field-map.json'),{cases}=data('author-cases-2019.json');
  const rows=cases.flatMap(d=>inspectDecisionSpace(d).rows);
  assert.equal(rows.length,23);
  for(const row of rows){
    const t=map[row.table];assert.equal(t.primaryKey,row.pk);
    assert.equal(t.entityType+'.'+t.properties[row.field],row.pointer);
  }
});
test('herd and fertilizer fields use saved tokens; fractional head counts and replacement children are protected',async()=>{
  const d=artificialLand();
  d.tables.ANM=[{AnmID:1,AnmNumber:3},{AnmID:2,AnmNumber:1}];d.tables.ARR=[{ArrID:1,AnmID:1,RepID:2}];
  d.tables.FRT=[{FrtID:1,Amount:10}];add(d,'Animal','Number');add(d,'Animal','Number',2);add(d,'Fertilizer','AmountFertilizer');
  const r=await projectDecisionInputs(d,await request(d,[{id:4,value:4,unit:'head'},{id:6,value:30,unit:'kg'}]));
  assert.equal(r.document.tables.ANM[0].AnmNumber,4);assert.equal(r.document.tables.FRT[0].Amount,30);
  assert.equal(d.tables.ANM[0].AnmNumber,3);assert.equal(r.wholeFarmFeasibility,'not-assessed');
  await assert.rejects(projectDecisionInputs(d,await request(d,[{id:5,value:2,unit:'head'}])),/derived-herd-size/);
  await assert.rejects(projectDecisionInputs(d,await request(d,[{id:4,value:4.5,unit:'head'}])),/invalid-decision-value/);
});
test('own-only destinations are proportional weights, not kilograms; fraction is always a ratio',async()=>{
  const d=artificialLand();
  d.tables.PRD=[{PrdID:1,CrpID:1,ToSoil:5,FullSelfSupply:true,FractionNonGrazPeriod:0.5}];
  add(d,'CropProduct','ToSoil');add(d,'CropProduct','FractionNonGrazPeriod',1,1);
  assert.deepEqual(inspectDecisionSpace(d).rows.slice(-2).map(r=>r.unit),['relative-weight','fraction']);
  await assert.rejects(projectDecisionInputs(d,await request(d,[{id:4,unit:'kg DM',value:4}])),/invalid-decision-value/);
  d.tables.PRD[0].FullSelfSupply=false;
  assert.equal(inspectDecisionSpace(d).rows[3].unit,'kg DM');
});
test('unknown, cross-case and repeated pointers cannot write arbitrary fields',async()=>{
  for(const [v,err] of [[{Variable:'__proto__'},/unknown-pointer/],[{CasID:102},/different-case/],
    [{ObjID:2},/duplicate-target/],[{DvrID:2},/ambiguous-decision/],[{ObjID:405},/missing-target/]]){
    const d=artificialLand();Object.assign(d.optimization.variables[0],v);
    assert.throws(()=>inspectDecisionSpace(d),err);
  }
  const d=artificialLand();d.optimization.variables[0].ExactUse=true;
  await assert.rejects(projectDecisionInputs(d,await request(d,[{id:1,unit:'ha',value:1}])),/unsupported-exact-mode/);
});
test('one OUV can be both a constraint and objective; omitted directions are not inferred',()=>{
  const d=artificialLand(),rows=activeIndicators(d);
  assert.equal(rows.length,5);assert.equal(rows.filter(x=>x.objective).length,2);
  assert.equal(rows.filter(x=>x.constraint).length,4);
  d.optimization.indicators[3].Direction=0;
  assert.throws(()=>activeIndicators(d),/invalid-direction/);
});
test('reference pairs use raw SHA not canonical SHA and separate internal checks from independent land checks',async()=>{
  const a=pair(),r=await auditOriginalPair(a.input,a.bytes());
  assert.equal(r.rows.filter(x=>x.evidence==='land-recomputed').length,3);
  assert.equal(r.rows.filter(x=>x.evidence==='reference-internal-only').length,2);
  assert.equal(r.rows.at(-1).unit,null);assert.equal(r.nativeParity,false);
  assert.equal(r.sourceInputDigest,await digest(a.d));
  assert.notEqual(r.rawInputDigest,r.sourceInputDigest);
  await assert.rejects(auditOriginalPair(Buffer.from(JSON.stringify(a.d)),a.bytes()),/original-input-hash/);
});
test('reject mispaired reference, different mode, conflicting constraint and misleading land result',async()=>{
  for(const [edit,err] of [[r=>r.farmId++,/invalid-original-version/],
    [r=>r.runtimeOptions.networkMetrics='Other',/invalid-original-version/],
    [r=>r.identity.hashes['Input/de.mdb']='b'.repeat(64),/invalid-original-identity/],
    [r=>r.metrics.push(r.metrics[0]),/missing-or-duplicate-reference/],
    [r=>r.constraints[0].maximum++,/reference-bound-conflict/],
    [r=>r.constraints[0].value++,/reference-value-conflict/],
    [r=>{r.constraints[0].value++;r.metrics[0].value++;},/land-reference-conflict/]]){
    const a=pair();edit(a.r);await assert.rejects(auditOriginalPair(a.input,a.bytes()),err);
  }
});
