/**
 * Offline, read-only check of the 34 basic accounting keys. No optimizer, no
 * native executable, no network and no course outputs in the repository.
 */
import {readFileSync, statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {ACCOUNTING_VERSION, evaluateAccounting} from '../../src/farmdesign/accounting.js';
import {CASE_DATASET, COURSE_CASE_INDEX, publishedCases} from '../../src/farmdesign/case-catalog.js';
import {canonical, digest, DOCUMENT_SCHEMA, TABLES, validateDocument} from '../../src/farmdesign/document.js';
import {ORIGINAL_REFERENCE_RELEASE, PUBLIC_FARMDESIGN_BENCHMARK} from '../../src/farmdesign/release-evidence.js';

const RUN='FarmSystemDesign.FarmDESIGN.Run';
const published=publishedCases(JSON.parse(readFileSync(
  new URL('../../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')));
const {absoluteTolerance,relativeTolerance,checksPerAccountingCase}=PUBLIC_FARMDESIGN_BENCHMARK;

// Freeze the comparison scope. Removed browser keys still count as gaps; new
// indicators must first have an agreed definition before admission here.
export const BASE_KEYS=Object.freeze([
  'Areas.FarmSize.Area','Areas.ActivityCount','Areas.Shannon','Areas.Margalef',
  'WaterUse.WaterRequired','WaterUse.WaterAvailable','WaterUse.WaterBalance',
  'WaterUse.WaterRequiredPerHa','WaterUse.WaterAvailablePerHa',
  'Labour.RegularRequired','Labour.RegularSurplus','Labour.CasualRequired','Labour.CasualSurplus',
  'Labour.TotalRequired','Labour.HouseholdAvailable','Labour.HouseholdFarmLabour',
  'Labour.HouseholdOffFarmLabour','Labour.HouseholdLeisureTime',
  'ProductAmounts.CropProductionDM','ProductAmounts.CropUseDM',
  'ProductAmounts.CropImportDM','ProductAmounts.CropExportDM',
  'EconResults.CropProductionValue','EconResults.CropOperatingCosts',
  'EconResults.CropValueLessDirectCosts','EconResults.LandCosts','EconResults.GeneralCosts',
  'NutrientFlows.FertilizerN','NutrientFlows.FertilizerP','NutrientFlows.FertilizerK',
  'Budget.FreeBudget','EconResults.OperatingProfit','GHGs.TotalEmissionCO2eq','OmBalance.Balance'
]);
export const MANIFEST=Object.freeze([
  ...CASE_DATASET.ids.map(id=>({id,group:'published',version:CASE_DATASET.nativeVersion})),
  ...COURSE_CASE_INDEX.map(([id])=>({id,group:'course',version:ORIGINAL_REFERENCE_RELEASE}))
].map(Object.freeze));
class ReplayError extends Error {}
const assert=(condition,code)=>{if(!condition)throw new ReplayError(code);};
assert(published.length===CASE_DATASET.ids.length,'PUBLIC_CATALOG');
assert(new Set(MANIFEST.map(m=>m.id)).size===MANIFEST.length &&
  COURSE_CASE_INDEX.length===PUBLIC_FARMDESIGN_BENCHMARK.originalCases,'CASE_MANIFEST');
assert(new Set(BASE_KEYS).size===checksPerAccountingCase && BASE_KEYS.length===checksPerAccountingCase,'SCOPE');
const scope=new Set(BASE_KEYS);
function selectedMetrics(metrics) {
  assert(Array.isArray(metrics),'MISSING_METRICS');
  const found=new Map();
  for(const m of metrics) {
    if(!scope.has(m?.key))continue; // No guesses from field suffixes or display labels.
    assert(!found.has(m.key),'DUPLICATE_METRIC');
    found.set(m.key,m);
  }
  return found;
}
function sameUnit(key,web,native) {
  if(!web || !native || typeof web!=='string'||typeof native!=='string')return false;
  if(web===native)return true;
  if(key.startsWith('WaterUse.') && ['m³/year','m³/ha/year'].includes(web))
    return native===web.replace('³','3');
  return key==='GHGs.TotalEmissionCO2eq' && web==='Mg CO₂eq/year' && native==='t CO2eq/year';
}
function compare(web,reference) {
  if(!web || web.status!=='finite' || !Number.isFinite(web.value))return 'missingWeb';
  if(!reference || !Number.isFinite(reference.value) ||
     (reference.status!==undefined && reference.status!=='finite'))return 'missingReference';
  if(!sameUnit(web.key,web.unit,reference.unit))return 'unitConflict';
  if(Object.is(web.value,reference.value))return 'exact';
  return Math.abs(web.value-reference.value)<=absoluteTolerance+relativeTolerance*Math.abs(reference.value)
    ? 'withinTolerance' : 'outsideTolerance';
}
const pubInput=({tables,auxiliaryTables,optimization,runtimeOptions,functionalDiversity})=>
  canonical({tables,auxiliaryTables,optimization,runtimeOptions,functionalDiversity});

async function readRecord(record) {
  assert(record?.schemaVersion===1 && [DOCUMENT_SCHEMA,RUN].includes(record.schema),'INPUT_SCHEMA');
  const isRun=record.schema===RUN;
  const doc=isRun?record.document:record;
  const entry=MANIFEST.find(m=>m.id===doc?.farmId);
  assert(entry,'UNKNOWN_CASE');
  assert(!validateDocument(doc).length && Object.keys(TABLES).every(k=>Array.isArray(doc.tables[k])),'INPUT_TABLES');
  if(entry.group==='published') {
    const original=published.find(x=>x.farmId===entry.id);
    assert(pubInput(doc)===pubInput(original),'CHANGED_PUBLIC_CASE');
    assert(doc.provenance?.version===undefined || doc.provenance.version===entry.version,'INPUT_VERSION');
  } else {
    assert(doc.provenance?.version===entry.version,'INPUT_VERSION');
    assert(doc.tables.FRM[0].Name===COURSE_CASE_INDEX.find(([id])=>id===entry.id)[1],'COURSE_NAME');
  }
  if(!isRun)return {doc,source:entry.group==='course'?'declared-course-input':'matched-public-input'};
  const r=record.result;
  assert(r?.engine==='FarmDESIGN' && r.native!==false && r.farmId===entry.id,'REFERENCE_IDENTITY');
  assert(r.engineVersion===entry.version,'REFERENCE_VERSION');
  assert(await digest(doc)===record.inputDigest && await digest(r)===record.resultDigest,'RUN_DIGEST');
  // NativeHost flattens numeric module fields to dot-path metrics. Compare
  // only those exact descriptors, never same-named leaves of other modules.
  const reference=selectedMetrics(r.metrics);
  for(const [key,m] of reference) {
    if(m.value===null)continue;
    const node=key.split('.').reduce((o,k)=>o && Object.hasOwn(o,k)?o[k]:undefined,r.modules);
    assert(Number.isFinite(m.value) && node===m.value,'REFERENCE_MODULE');
  }
  return {doc,reference,source:'supplied-run-not-authenticated'};
}

export async function accountingAcceptance(records=[]) {
  assert(Array.isArray(records) && records.length<=MANIFEST.length,'RECORD_COUNT');
  const byId=new Map();
  for(const r of records) {
    const item=await readRecord(r);
    assert(!byId.has(item.doc.farmId),'DUPLICATE_CASE');
    byId.set(item.doc.farmId,item);
  }
  const cases=MANIFEST.map(entry=>{
    const input=byId.get(entry.id);
    const doc=input?.doc??published.find(x=>x.farmId===entry.id);
    if(!doc)return {...entry,source:'missing-input',checks:0,comparable:0};
    const result=evaluateAccounting(doc);
    assert(result.native===false && result.farmId===entry.id,'WEB_IDENTITY');
    const current=selectedMetrics(result.metrics);
    const keys={exact:[],withinTolerance:[],outsideTolerance:[],unitConflict:[],missingReference:[],missingWeb:[]};
    for(const k of BASE_KEYS)keys[compare(current.get(k),input?.reference?.get(k))].push(k);
    const matched=keys.exact.length+keys.withinTolerance.length;
    return {...entry,source:input?.source??'bundled-public-input',checks:BASE_KEYS.length,
      comparable:matched+keys.outsideTolerance.length,matched,keys};
  });
  const totals=['published','course'].map(group=>{
    const rows=cases.filter(c=>c.group===group);
    const total=f=>rows.reduce((n,c)=>n+f(c),0);
    return {group,version:rows[0].version,expectedCases:rows.length,
      inputs:total(c=>Number(c.checks>0)),runs:total(c=>Number(c.source==='supplied-run-not-authenticated')),
      expectedChecks:BASE_KEYS.length*rows.length,checks:total(c=>c.checks),
      comparable:total(c=>c.comparable),matched:total(c=>c.matched??0),
      ...Object.fromEntries(['outsideTolerance','unitConflict','missingReference','missingWeb']
        .map(k=>[k,total(c=>c.keys?.[k].length??0)]))};
  });
  return {scope:'basic-accounting-direct-keys-v1',webEngine:ACCOUNTING_VERSION,
    absoluteTolerance,relativeTolerance,totals,cases,
    allDirectKeysMatched:totals.every(t=>t.matched===t.expectedChecks),
    nativeRunAuthenticity:'not-verified',optimizerParity:'not-tested',wholeModelParity:'not-tested'};
}

// Avoid echoing filenames, private values, source notes, input hashes or JSON
// parser excerpts. Distinct nonzero codes support a fail-closed local test gate.
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const args=process.argv.slice(2),strict=args.includes('--require-all');
    const files=args.filter(f=>f!=='--require-all');
    assert(files.length<=MANIFEST.length,'RECORD_COUNT');
    const records=files.map(file=>{
      const stat=statSync(file);
      assert(stat.isFile() && stat.size<=16*1024*1024,'FILE_SIZE');
      return JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
    });
    const report=await accountingAcceptance(records);
    console.log(JSON.stringify(report,null,2));
    if(report.totals.some(t=>t.outsideTolerance || t.unitConflict))process.exitCode=1;
    else if(strict && !report.allDirectKeysMatched)process.exitCode=2;
  } catch(error) {
    const code=error instanceof ReplayError?error.message:'INVALID_INPUT';
    console.error('FarmDESIGN accounting replay rejected: '+code);
    process.exitCode=3;
  }
}
