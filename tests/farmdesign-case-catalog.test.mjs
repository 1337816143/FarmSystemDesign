import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {CASE_DATASET,COURSE_CASE_INDEX,caseSummary,declaredCaseVersion,publishedCases,renderCaseCatalog} from '../src/farmdesign/case-catalog.js';
import {pair} from '../src/farmdesign/i18n.js';
const source=()=>JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8'));
const renderer=(state,lang)=>renderCaseCatalog(state,(z,e)=>pair(z,e,lang),(key,label)=>`<button data-action="${key}">${label}</button>`);
test('two licensed originals only; data is unchanged and observations retain source currency',()=>{
  const raw=source(), allowed=publishedCases(raw);
  assert.deepEqual(allowed.map(d=>d.farmId),[79,80]);
  assert.equal(CASE_DATASET.nativeVersion,'4.21.5.0');
  assert.deepEqual(allowed.map(d=>caseSummary(d)).map(d=>[d.name,Math.round(d.area*1000),d.activities,d.currency,d.tableCount]),
    [['Vietnam_DK4_LD_E2',1165,7,'VND',24],['Vietnam_NP10_LD_E2',636,6,'VND',24]]);
  assert.deepEqual(raw,source());
});
test('unsupported case identity, empty source, license mismatch and duplicate source IDs fail closed',()=>{
  assert.deepEqual(publishedCases(null),[]);
  const raw=source();raw.source.license='unknown';assert.deepEqual(publishedCases(raw),[]);
  const r=source();r.cases.push({...r.cases[0],farmId:6});r.cases.push(structuredClone(r.cases[0]));
  assert.deepEqual(publishedCases(r).map(d=>d.farmId),[80]);
  const wrong=source();wrong.cases[0].provenance.doi='unverified';assert.deepEqual(publishedCases(wrong).map(d=>d.farmId),[80]);
});
test('untrusted declared version is visible only when it has exact version shape',()=>{
  assert.equal(declaredCaseVersion({provenance:{version:'4.21.7.0'}}),'4.21.7.0');
  for(const version of [null,'4.21.7.0\n','please run code','4.21.7','<script>','v4.21.7.0'])
    assert.equal(declaredCaseVersion({provenance:{version}}),null);
});
test('catalog separates the six non-bundled course checks, 4.21.5 portable, and fabricated demo',()=>{
  const text=renderer({catalog:source()},'both');
  assert.equal((text.match(/data-fd-public-case/g)||[]).length,2);
  for(const term of ['4.21.5.0','4.21.7.0','CC BY 4.0','Inputs and outputs are not included','not an author farm','not counted as FarmDESIGN cases'])
    assert.ok(text.includes(term),term);
  assert.match(text,/6 个课程案例/);
  assert.deepEqual(COURSE_CASE_INDEX.map(row=>row[0]),[6,17,32,33,34,35]);
  assert.equal((text.match(/data-fd-course-case/g)||[]).length,6);
  for(const title of ['NL farm','Mexico farm','France farm','Nepal farm','India farm (south)','_Exercise']) assert.ok(text.includes(title),title);
  assert.doesNotMatch(text,/libfile_|\.mdb\/|data-fd-course-case="0"/);
});
test('staged input review escapes non-author text and exposes confirm and cancel actions',()=>{
  const raw=source(), input=structuredClone(raw.cases[0]);
  input.provenance.version='4.21.7.0';input.tables.FRM[0].Name='<img src=x>';
  const text=renderer({catalog:raw,caseImport:{document:input,fileName:'<svg>.json'}},'en');
  assert.match(text,/4\.21\.7\.0.*Source not verified/);
  assert.match(text,/&lt;img src=x&gt;.*&lt;svg&gt;\.json/);
  assert.match(text,/case-import-apply/);
  assert.match(text,/case-import-cancel/);
  assert.doesNotMatch(text,/<svg>|<img src=x>/);
});
