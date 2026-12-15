import test from 'node:test';
import assert from 'node:assert/strict';
import {ORIGINAL_REFERENCE_RELEASE,WEB_PREVIEW_RELEASE,PUBLIC_FARMDESIGN_BENCHMARK,benchmarkSummary} from '../src/farmdesign/release-evidence.js';
import {ORIGINAL_REFERENCE_TARGET,STUDY_PREVIEW_VERSION} from '../src/farmdesign/study-preview.js';
import {browserMode} from '../src/farmdesign/browser-state.js';
import {PROVENANCE,modelProvenance} from '../src/model-provenance.js';

test('release evidence keeps the public base accounting separate from source land diagnostics',()=>{
  const {originalCases:n,checksPerAccountingCase:k,browserAccounting:a,sourceLandCheck:g,combined:c}=PUBLIC_FARMDESIGN_BENCHMARK;
  assert.equal(a.checks,n*k);
  assert.equal(a.comparable,a.exact+a.oneUlp+a.twoUlps);
  assert.equal(a.checks,a.comparable+a.unavailable);
  assert.equal(g.checks,g.area+g.frequency);assert.equal(g.checks,g.exact+g.oneUlp);
  assert.equal(g.publishedFeature,true);
  assert.equal(g.optimizerFeature,false);
  assert.equal(c.checks,a.checks+g.checks);
  assert.equal(c.comparable,a.comparable+g.checks);
  assert.equal(c.exact,a.exact+g.exact);
  assert.equal(c.roundingOnly,a.oneUlp+a.twoUlps+g.oneUlp);
  assert.equal(c.unavailable,a.unavailable);
  assert.equal(PUBLIC_FARMDESIGN_BENCHMARK.originalOptimizerVerified,false);
  assert.match(benchmarkSummary((_,en)=>en),/115 of 204.+89/);
  assert.match(benchmarkSummary((_,en)=>en),/not used by the optimizer.+139 of 228/);
});

test('4.21.7.0 comparison, independent preview and legacy original remain distinct',()=>{
  assert.equal(WEB_PREVIEW_RELEASE,STUDY_PREVIEW_VERSION);
  assert.equal(ORIGINAL_REFERENCE_RELEASE,ORIGINAL_REFERENCE_TARGET);
  assert.equal(ORIGINAL_REFERENCE_RELEASE,'4.21.7.0');
  assert.equal(PROVENANCE.farmdesign.version,'4.21.5.0');
  assert.match(modelProvenance('farmdesign','en'),/4\.21\.5\.0/);
  assert.equal(browserMode({hostname:'1337816143.github.io',search:''}),true);
  assert.equal(browserMode({hostname:'127.0.0.1',search:''}),false);
  assert.equal(browserMode({hostname:'127.0.0.1',search:'?fd=browser'}),true);
  assert.equal(browserMode({hostname:'localhost',search:''}),false);
});
