import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {digest} from '../src/farmdesign/document.js';
import {evaluateAccounting} from '../src/farmdesign/accounting.js';
import {COURSE_CASE_INDEX} from '../src/farmdesign/case-catalog.js';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {accountingAcceptance,BASE_KEYS,MANIFEST} from '../tools/farmdesign/accounting-acceptance.mjs';

// Tests of the verifier, not reference-program results. Only IDs and names are
// copied from the course index. Every course data row below is fabricated.
const published=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url))).cases;
const area='Areas.FarmSize.Area';
const fabricated=([id,name]=COURSE_CASE_INDEX[0])=>{
  const doc=structuredClone(syntheticAnnualExample().data);
  doc.farmId=id;
  for(const rows of Object.values(doc.tables))for(const row of rows)if('FrmID' in row)row.FrmID=id;
  doc.tables.FRM[0].Name=name;
  doc.provenance.note='private-marker-never-emit';
  return doc;
};
async function fakeRun(document,entries=[[area,2,'ha']]){
  const modules={};
  const metrics=entries.map(([key,value,unit,status])=>{
    const parts=key.split('.'),end=parts.pop();
    const target=parts.reduce((obj,p)=>obj[p]??={},modules);
    target[end]=value;
    return {key,value,unit,...(status?{status}:{})};
  });
  const result={engine:'FarmDESIGN',engineVersion:document.provenance.version??'4.21.5.0',
    farmId:document.farmId,metrics,modules};
  return {schema:'FarmSystemDesign.FarmDESIGN.Run',schemaVersion:1,document,result,
    inputDigest:await digest(document),resultDigest:await digest(result)};
}
const runCLI=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../tools/farmdesign/accounting-acceptance.mjs',import.meta.url)),...args],{encoding:'utf8'});

test('the manifest retains the two author inputs and all six independent course slots',async()=>{
  assert.deepEqual(MANIFEST.map(m=>[m.id,m.version]),[
    [79,'4.21.5.0'],[80,'4.21.5.0'],...[6,17,32,33,34,35].map(id=>[id,'4.21.7.0'])]);
  const report=await accountingAcceptance();
  assert.equal(BASE_KEYS.length,34);
  const [p,c]=report.totals;
  assert.equal(p.expectedChecks,68);
  assert.equal(p.checks,68);
  assert.equal(p.missingWeb+p.missingReference,68);
  assert.equal(p.comparable,0);
  assert.equal(c.expectedChecks,204);
  assert.equal(c.checks,0);
  assert.ok(report.cases.slice(2).every(row=>row.source==='missing-input'&&row.checks===0));
  assert.equal(report.allDirectKeysMatched,false);
  assert.equal(report.optimizerParity,'not-tested');
  assert.equal(report.wholeModelParity,'not-tested');
});
test('every slot can be replayed and only whitelisted descriptors leave the checker',async()=>{
  const fixtures=[...published,...COURSE_CASE_INDEX.map(fabricated)];
  const runs=await Promise.all(fixtures.map(doc=>{
    const a=evaluateAccounting(doc).metrics.find(m=>m.key===area);
    return fakeRun(doc,[[area,a.value,'ha'],['private-marker-never-emit.FarmSize.Area',999,'ha']]);
  }));
  const report=await accountingAcceptance(runs.reverse());
  assert.deepEqual(report.totals.map(t=>[t.runs,t.checks,t.matched]),[[2,68,2],[6,204,6]]);
  assert.equal(report.nativeRunAuthenticity,'not-verified');
  assert.equal(report.allDirectKeysMatched,false);
  for(const row of report.cases){
    assert.deepEqual(row.keys.exact,[area]);
    assert.deepEqual(Object.values(row.keys).flat().sort(),[...BASE_KEYS].sort());
  }
  const output=JSON.stringify(report);
  for(const r of runs)for(const value of ['private-marker-never-emit',r.inputDigest,r.resultDigest,r.document.tables.FRM[0].Name])assert.equal(output.includes(value),false);
});
test('missing, wrong-unit, rounding-only and out-of-tolerance cases are disjoint, including real zeroes',async()=>{
  const run=await fakeRun(fabricated(),[
    [area,2.000000001,'ha'],['Areas.ActivityCount',2,'count'],['Areas.Shannon',0,'index'],
    ['Areas.Margalef',null,'index'],['Labour.RegularRequired',25,'h/ha/year'],
    ['Labour.CasualRequired',8,''],['Labour.RegularSurplus',18,'h/year','undefined'],
    ['Other.TotalRequired',33,'h/year'],['WaterUse.WaterRequired',0,'m3/year']]);
  const {cases,totals}=await accountingAcceptance([run]);
  const {keys}=cases[2];
  assert.deepEqual(keys.exact,['Areas.Shannon']);
  assert.deepEqual(keys.withinTolerance,[area]);
  assert.deepEqual(keys.outsideTolerance,['Areas.ActivityCount']);
  assert.deepEqual(keys.unitConflict,['Labour.RegularRequired','Labour.CasualRequired']);
  assert.ok(keys.missingReference.includes('Areas.Margalef'));
  assert.ok(keys.missingReference.includes('Labour.TotalRequired'));
  assert.ok(keys.missingReference.includes('Labour.RegularSurplus'));
  assert.ok(keys.missingWeb.includes('WaterUse.WaterRequired'));
  assert.equal(totals[1].comparable,3);
  assert.equal(totals[1].matched,2);
});
test('water unit typography accepted but an area denominator is never discarded',async()=>{
  const doc=published[0];
  const water='WaterUse.WaterRequired';
  const value=evaluateAccounting(doc).metrics.find(m=>m.key===water).value;
  assert.ok(Number.isFinite(value));
  for(const [unit,status] of [['m3/year','exact'],['m3/ha/year','unitConflict']]){
    const {cases}=await accountingAcceptance([await fakeRun(doc,[[water,value,unit]])]);
    assert.ok(cases[0].keys[status].includes(water));
  }
});
test('imports reject unknown, duplicate, altered or mislabeled cases',async()=>{
  const doc=fabricated();
  const reject=(r,re)=>assert.rejects(accountingAcceptance([r]),re);
  await assert.rejects(accountingAcceptance([doc,await fakeRun(doc)]),/DUPLICATE_CASE/);
  await reject({...doc,farmId:0},/UNKNOWN_CASE/);
  await reject({...doc,schemaVersion:0},/INPUT_SCHEMA/);
  await reject({...doc,provenance:{version:'4.21.5.0'}},/INPUT_VERSION/);
  const renamed=fabricated();renamed.tables.FRM[0].Name='different';
  await reject(renamed,/COURSE_NAME/);
  const partial=fabricated();delete partial.tables.BLD;
  await reject(partial,/INPUT_TABLES/);
  const altered=structuredClone(published[0]);altered.tables.RCR[0].Area+=0.1;
  await reject(altered,/CHANGED_PUBLIC_CASE/);
});
test('hash edits, duplicate metrics, browser results, version drift and conflicting module values all fail closed',async()=>{
  const run=await fakeRun(fabricated());
  for(const [change,reason] of [
    [r=>r.document.provenance.note='altered',/RUN_DIGEST/],
    [r=>r.result.extra=true,/RUN_DIGEST/],
    [r=>r.result.engineVersion='4.21.5.0',/REFERENCE_VERSION/],
    [r=>r.result.native=false,/REFERENCE_IDENTITY/],
    [r=>r.result.farmId=17,/REFERENCE_IDENTITY/],
    [r=>r.result.engine='browser',/REFERENCE_IDENTITY/]
  ]){
    const copy=structuredClone(run);
    change(copy);
    await assert.rejects(accountingAcceptance([copy]),reason);
  }
  const duplicate=await fakeRun(fabricated(),[[area,2,'ha'],[area,2,'ha']]);
  await assert.rejects(accountingAcceptance([duplicate]),/DUPLICATE_METRIC/);
  run.result.modules.Areas.FarmSize.Area=5;
  run.resultDigest=await digest(run.result);
  await assert.rejects(accountingAcceptance([run]),/REFERENCE_MODULE/);
});
test('CLI exit status separates informational gaps, strict gaps, discrepancies, and rejected files',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'fd-accept-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'private-marker-never-emit.json');
  assert.equal(runCLI().status,0);
  assert.equal(runCLI('--require-all').status,2);
  writeFileSync(file,JSON.stringify(await fakeRun(fabricated(),[[area,3,'ha']])));
  const mismatch=runCLI(file,'--require-all');
  assert.equal(mismatch.status,1);
  assert.equal(JSON.parse(mismatch.stdout).totals[1].outsideTolerance,1);
  assert.ok(!mismatch.stdout.includes('private-marker-never-emit'));
  for(const data of ['{private-marker-never-emit','{"schema":"private-marker-never-emit"}']){
    writeFileSync(file,data);
    const rejected=runCLI(file);
    assert.equal(rejected.status,3);
    assert.equal(rejected.stdout,'');
    assert.ok(!rejected.stderr.includes('private-marker-never-emit'));
  }
});
