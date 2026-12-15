import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonical,clone,digest} from '../src/farmdesign/document.js';
import {recalculate,planSettings,searchMetric,snapshot} from '../src/farmdesign/browser-state.js';
import {exactStudyCase,runStudySections,runStudyHypothesis,exportStudyPreview,STUDY_EXPORT_SCHEMA} from '../src/farmdesign/study-preview.js';

const catalog=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url)));
const byId=key=>clone(catalog.cases.find(d=>d.farmId===key));
const metric=(result,suffix)=>result.metrics.find(x=>x.key.endsWith('.'+suffix));
const near=(value,expected)=>assert.ok(Number.isFinite(value)&&Math.abs(value-expected)<1e-7,`${value} ≠ ${expected}`);

test('case 79 supplemental values and explicit non-native method names',()=>{
  const case79=byId(79),before=canonical(case79),r=runStudySections(case79,catalog);
  assert.equal(r.unchangedPublishedInput,true);
  const {household,digestion,emissions}=r;
  near(metric(household,'FarmIncome').value,120430617.04155);
  near(metric(household,'FreeBudget').value,61895117.19155);
  assert.equal(metric(household,'FreeBudget').unit,'VND/year');
  assert.deepEqual(digestion.metrics.map(m=>m.value),Array(6).fill(0));
  near(metric(emissions,'CoveredSubtotal').value,5797.9161235780575);
  assert.equal(metric(emissions,'CoveredSubtotal').unit,'kg CO₂eq/year');
  assert.equal(canonical(case79),before);
  assert.equal(emissions.excluded.length,4);
  assert.deepEqual(emissions.historicalGWP,{CH4:21,N2O:310});
});

test('known NP uncertainty cannot be overridden by partial, default or invalid scenario controls',()=>{
  const case80=byId(80),before=canonical(case80),r=runStudySections(case80,catalog);
  assert.equal(r.unchangedPublishedInput,true);
  assert.equal(metric(r.household,'FreeBudget').value,null);
  assert.ok(r.household.warnings.some(x=>x.includes('479')));
  for(const options of [undefined,{}, {eggs:'none-at-home'},{firewood:'retain'},
    {eggs:'default',firewood:'retain'},{eggs:'all-at-home',firewood:'default'}]){
    assert.throws(()=>runStudyHypothesis(case80,catalog,options),/STUDY_ASSUMPTIONS/);
  }
  assert.equal(canonical(case80),before);
});

test('four explicit NP hypotheses remain separate and changing case or input disallows them',()=>{
  const case80=byId(80), modified=byId(80), original=clone(case80);
  const a=runStudyHypothesis(case80,catalog,{eggs:'none-at-home',firewood:'retain'});
  const b=runStudyHypothesis(case80,catalog,{eggs:'none-at-home',firewood:'deduct'});
  const c=runStudyHypothesis(case80,catalog,{eggs:'all-at-home',firewood:'deduct'});
  const d=runStudyHypothesis(case80,catalog,{eggs:'all-at-home',firewood:'retain'});
  near(metric(a.report,'FreeBudget').value,41116492.31095);
  near(metric(b.report,'FreeBudget').value,39742175.37105929);
  near(metric(c.report,'FreeBudget').value,37552175.37105928);
  near(metric(d.report,'FreeBudget').value,38926492.31095);
  near(metric(b.report,'FreeBudget').value-metric(c.report,'FreeBudget').value,2190000);
  modified.tables.ECN[0].GeneralCosts+=1000;
  assert.equal(exactStudyCase(modified,catalog),false);
  assert.throws(()=>runStudyHypothesis(modified,catalog,a.assumptions),/STUDY_ASSUMPTIONS/);
  assert.throws(()=>runStudyHypothesis(byId(79),catalog,a.assumptions),/STUDY_ASSUMPTIONS/);
  assert.deepEqual(case80,original);
});

test('specialized outputs remain outside optimization, base results and normal saved plan JSON',async()=>{
  const case79=byId(79),base=recalculate(case79), settings=planSettings(case79,base);
  const study=runStudySections(case79,catalog);
  for(const key of ['household','digestion','emissions'])for(const m of study[key].metrics){
    assert.equal(searchMetric(m),false);
    assert.equal(base.metrics.find(x=>x.key===m.key),undefined);
    assert.ok(![...settings.objectives,...settings.constraints].some(c=>c.key===m.key));
  }
  for(const key of ['Budget.FreeBudget','EconResults.OperatingProfit','GHGs.TotalEmissionCO2eq'])
    assert.equal(base.metrics.find(m=>m.key===key).value,null);
  const record=await snapshot(case79,base);
  assert.equal(record.result.modules.StudyBudget,undefined);
  assert.equal(record.hypotheticalHousehold,undefined);
  assert.equal(record.implementation.nativeExecuted,false);
});

test('component JSON retains explicit assumptions, measures and digests without raw inputs',async()=>{
  const case80=byId(80);
  const base=await exportStudyPreview(case80,catalog);
  assert.equal(base.schema,STUDY_EXPORT_SCHEMA);
  assert.equal(base.hypotheticalHousehold,null);
  assert.equal(base.containsInputTables,false);
  assert.equal(metric(base.methods.household,'FreeBudget').value,null);
  assert.equal(base.nativeExecuted,false);
  assert.equal(base.searchEligible,false);
  assert.equal(base.latestOriginalParity,'not-verified');
  const options={eggs:'all-at-home',firewood:'deduct',undesired:'measurements'};
  const report=await exportStudyPreview(case80,catalog,options);
  assert.equal(report.inputDigest,await digest(case80));
  assert.equal(report.inputDigest,base.inputDigest);
  const h=report.hypotheticalHousehold;
  assert.notEqual(h.scenarioInputDigest,report.inputDigest);
  assert.equal(h.observation,false);
  assert.equal(h.doesNotModifyInput,true);
  assert.equal(h.sourceAPR,479);
  assert.deepEqual(h.assumptions,{eggs:'all-at-home',firewood:'deduct'});
  assert.equal(metric(report.methods.household,'FreeBudget').value,null);
  near(metric(h,'FreeBudget').value,37552175.37105928);
  const {contentDigest,...rest}=report;
  assert.equal(contentDigest,await digest(rest));
  assert.equal(report.document,undefined);
  assert.ok(!canonical(report).includes('"tables"'));
});

test('missing records stay null independently of explicit zero allocation and historical totals',()=>{
  const doc=byId(79);
  doc.tables.FRT[0].ApplicationLoss=.15;
  const r=runStudySections(doc,catalog);
  assert.equal(r.unchangedPublishedInput,false);
  assert.equal(metric(r.emissions,'CoveredSubtotal').value,null);
  assert.match(metric(r.emissions,'FertilizerN2O').reason,/Unverified applied-N/);
  assert.equal(metric(r.digestion,'SubstrateDM').value,0);
  delete doc.tables.PRD;
  const missing=runStudySections(doc,catalog);
  assert.equal(metric(missing.digestion,'SubstrateDM').value,null);
});
