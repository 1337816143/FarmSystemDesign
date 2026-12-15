import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonical,clone,digest} from '../src/farmdesign/document.js';
import {recalculate,planSettings,searchMetric} from '../src/farmdesign/browser-state.js';
import {exportStudyPreview,runOptionalStudy,ORIGINAL_REFERENCE_TARGET} from '../src/farmdesign/study-preview.js';
const catalog=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url)));
const doc=id=>clone(catalog.cases.find(d=>d.farmId===id));
const near=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,`${a} ≠ ${b}`);

test('manual workflow opt-in and distinct 4.21.7.0 original target',async()=>{
  const d=doc(79),r=await exportStudyPreview(d,catalog);
  assert.equal(r.originalReferenceTarget,ORIGINAL_REFERENCE_TARGET);
  assert.equal(ORIGINAL_REFERENCE_TARGET,'4.21.7.0');
  assert.equal(r.referenceTargetParity,'not-verified');
  assert.equal(r.methods.soil,null);assert.equal(r.methods.feed,null);
  assert.equal(r.nativeExecuted,false);assert.equal(r.searchEligible,false);
  const fake=(await exportStudyPreview(d,catalog,null,{soil:'true',feed:1})).methods;
  assert.equal(fake.soil,null);assert.equal(fake.feed,null);
});

test('independent 79 benchmark approaches the paper and archive with the explicit unresolved feed difference',async()=>{
  const d=doc(79),before=canonical(d);
  const s=await runOptionalStudy(d,'soil','bundled');
  const f=await runOptionalStudy(d,'feed','bundled');
  assert.equal(s.inputEvidence.matchesBundledDocument,true);
  assert.equal(f.inputEvidence.inputKind,'matches-bundled-input');
  assert.equal(s.report.inputKind,'scenario');
  assert.equal(f.report.rows.length,4);
  near(s.report.modules.SoilStudy.OmBalance,.328029642750721);
  near(s.report.modules.SoilStudy.ResidualNPerHa,237.125856);
  near(s.report.modules.SoilStudy.ManureN2OSubtotal,1757.405006);
  const graz=f.report.rows[1],intake=f.report.rows[0];
  assert.equal(graz.validation,'disputed-reference');
  near(graz.deviationPct,3.868164);
  assert.ok(Math.abs(graz.deviationPct-4.04)>.17);
  assert.equal(graz.comparison.unit,'kVEM');
  near(graz.comparison.supplied,graz.supplied/1000);
  assert.equal(intake.comparison.unit,'kg SV');
  assert.notEqual(intake.supplied,intake.netKgDM);
  assert.equal(canonical(d),before);
});

test('same bytes imported or restored remain a scenario; edited and forged source claims do not upgrade',async()=>{
  const d=doc(80);
  for(const origin of ['imported','restored','applied','edited','unknown']){
    for(const option of ['soil','feed']){
      const result=await runOptionalStudy(d,option,origin);
      assert.equal(result.inputEvidence.inputKind,'scenario');
      assert.equal(result.inputEvidence.matchesBundledDocument,false);
    }
  }
  d.tables.FRT[0].Price+=1;
  d.origin='bundled';d.inputEvidence={inputKind:'matches-bundled-input',matchesBundledDocument:true};
  assert.equal((await runOptionalStudy(d,'soil','bundled')).inputEvidence.matchesBundledDocument,false);
  assert.equal((await runOptionalStudy(d,'feed')).inputEvidence.inputKind,'scenario');
});

test('soil nutrient estimates and feed reports export independently of objectives and raw tables',async()=>{
  const d=doc(80), report=await exportStudyPreview(d,catalog,null,{soil:true,feed:true,origin:'imported'});
  const base=recalculate(d); const setup=planSettings(d,base);
  const {soil,feed}=report.methods;
  assert.equal(soil.calculationMode,feed.calculationMode);
  assert.equal(soil.calculationMode,'scenario');
  assert.equal(soil.inputEvidence.inputKind,'scenario');
  assert.equal(feed.inputEvidence.inputKind,'scenario');
  assert.equal(soil.metrics.length,13);assert.equal(feed.metrics.length,20);
  near(soil.metrics.find(m=>m.key==='SoilStudy.ResidualNPerHa').value,336.862806);
  for (const m of [...soil.metrics,...feed.metrics]){
    assert.ok(!searchMetric(m)&&!base.metrics.some(b=>b.key===m.key));
    assert.ok(![...setup.objectives,...setup.constraints].some(o=>o.key===m.key));
  }
  assert.ok(!base.metrics.some(m=>m.key==='StudyFeed.Grazing.IntakeCapacity'));
  assert.equal(report.document,undefined);
  assert.equal(report.hypotheticalHousehold,null);
  assert.equal(report.inputDigest,await digest(d));
  const {contentDigest,...rest}=report;assert.equal(contentDigest,await digest(rest));
});

test('unsupported erosion or period lengths remain null, with reasons and within their own method',async()=>{
  const d=doc(79);
  d.tables.ENV[0].ErosionAmount=1;
  const s=await runOptionalStudy(d,'soil','edited');
  const f=await runOptionalStudy(d,'feed','edited');
  assert.ok(s.report.metrics.every(m=>m.value===null&&m.status==='unavailable'&&m.reason));
  assert.ok(f.report.metrics.some(m=>m.status==='finite'));
  d.tables.ANM[0].LengthGrazingPeriod=180;
  const refused=await runOptionalStudy(d,'feed','edited');
  assert.ok(refused.report.metrics.every(m=>m.value===null&&m.reason));
  assert.throws(()=>recalculate({...d,farmId:123}),/farm identity mismatch/);
});
