import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {areaVariables, backFold, optimizeBrowser, SUPPORTED_METRICS, checkBaselineAreas}
  from '../src/farmdesign/browser-optimizer.js';

const source = new URL('../data/farmdesign/author-cases-2019.json', import.meta.url);
const {cases} = JSON.parse(readFileSync(source, 'utf8'));
const [a, b] = [79, 80].map(id => cases.find(d => d.farmId === id));
const earnings = 'EconResults.CropProductionValue', work = 'Labour.TotalRequired';
const sum = x => x.reduce((s,v) => s + v, 0);
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-10, x + ' vs ' + y);
const rowValues = d => areaVariables(d).map(v => v.value);
const defaults = doc => ({
  variables: areaVariables(doc),
  objectives: [{key:earnings,direction:'max'}, {key:work,direction:'min'}]
});

// Algebraic oracle, not an author calculation or a FarmDESIGN result.
// Both scores are known increasing/decreasing functions of the four
// selected hectares, so the sampled frontier can be checked independently.
function scoreVector(values) {
  const [x,y,z,w] = values;
  return {[earnings]: 100 * x + 70 * y + 30 * z + 20 * w, [work]: 17 * x + 6 * y + 2 * z + 9 * w};
}
function metrics(scores) {
  return {engine:'test-only oracle', engineVersion:'1', metrics: Object.entries(scores)
    .map(([key,value]) => ({key,value,unit:key===earnings?'test money':'test hours',status:'finite'}))};
}
const oracle = d => metrics(scoreVector(rowValues(d)));
const reject = async (p, code) => assert.rejects(p, error => error.code === code);
const testRun = (doc, options = {}, overrides = {}) =>
  optimizeBrowser(doc, {...defaults(doc),...options}, {evaluate:oracle,...overrides});
const sortedKeys = rows => [...new Set(rows.map(p=>JSON.stringify(p.values)))].sort();
const nonDominated = rows => rows.filter(x => !rows.some(y =>
  y.scores[earnings] >= x.scores[earnings] && y.scores[work] <= x.scores[work] &&
  (y.scores[earnings] > x.scores[earnings] || y.scores[work] < x.scores[work])));

test('4.21.5.0 input gates distinguish Field and Farm and explicitly report untested restrictions', async () => {
  for (const [d,id,selectedArea,total,max,sourceGate,decisionTotal] of [
    [a,728,1.07,1.165,1,'SumArea:Field:Area',10],
    [b,735,.61,.636,.6,'SumArea:Farm:Area',13]
  ]) {
    const allowed=areaVariables(d);
    assert.equal(allowed.length,4);
    allowed.forEach((v,i)=>{
      assert.equal(v.rcrId,id+i);assert.equal(v.min,.01);assert.equal(v.max,max);
    });
    const result=await testRun(d);
    close(result.totalArea,selectedArea);
    assert.equal(result.native,false);
    assert.equal(result.coverage.wholeFarmFeasibility,false);
    assert.equal(result.coverage.originalParity,false);
    assert.equal(result.coverage.totalNativeDecisions,decisionTotal);
    assert.equal(result.coverage.selectedAreaDecisions,4);
    assert.equal(result.coverage.untestedNativeConstraints.length,11);
    assert.ok(result.coverage.untestedNativeConstraints.includes(sourceGate));
    assert.equal(result.coverage.nativeObjectiveKeys.length,3);
    for (const c of result.candidates) {
      close(sum(c.values),selectedArea);
      close(sum(c.document.tables.RCR.map(r=>r.Area)),total);
      assert.deepEqual(c.document.tables.RCR.slice(4),d.tables.RCR.slice(4));
      assert.deepEqual(c.document.optimization,d.optimization);
      assert.deepEqual(c.scores,scoreVector(c.values));
      c.values.forEach((v,i)=>assert.ok(v>=allowed[i].min && v<=allowed[i].max));
    }
  }
});

test('4.21.7 manual p.58 back-fold divides the overshoot by F, rather than clipping', () => {
  close(backFold(.13,.2,1,.5),.34);
  close(backFold(1.1,.2,1,.5),.8);
  close(backFold(1.9,.2,1,2),.55);
  close(backFold(.75,.2,1,0),.75);
  assert.throws(()=>backFold(1.1,.2,1,0),/ZERO_FOLD/);
  assert.throws(()=>backFold(1.1,.2,1,NaN),/INVALID_FOLD/);
});

test('archive exactly matches brute-force dominance over every sampled decision, including constraints', async () => {
  for (const doc of [a,b]) {
    const seen=[], progress=[];
    const max = scoreVector(rowValues(doc))[work];
    const run=await testRun(doc,{constraints:[{key:work,max}]},{
      evaluate: d => { const values=rowValues(d); const scores=scoreVector(values);
        seen.push({values,scores});return metrics(scores); },
      onProgress:x=>progress.push(x)
    });
    const valid=seen.filter(t=>t.scores[work]<=max);
    assert.equal(run.feasible,valid.length);
    assert.equal(run.evaluations,72);
    assert.equal(run.failures[work],seen.length-valid.length);
    assert.ok(run.failures[work] > 0);
    assert.deepEqual(sortedKeys(run.candidates),sortedKeys(nonDominated(valid)));
    assert.equal(run.candidates.length,sortedKeys(run.candidates).length);
    assert.deepEqual(progress.map(g=>g.generation),[0,1,2,3,4,5]);
    assert.equal(progress.at(-1).frontier,run.candidates.length);
    for (const c of run.candidates) {
      const dist = Math.hypot(...c.values.map((v,i)=>(v-run.baseline.values[i])/
        (run.variables[i].max-run.variables[i].min)));
      close(dist,c.distances.DVR_low_upp);
      for(const x of Object.values(c.distances)) assert.ok(Number.isFinite(x) && x>=0);
    }
  }
});

test('seeded search is repeatable, isolated from the input case and does not alter native settings', async () => {
  const clone=structuredClone(a), opts=defaults(a);
  const before=structuredClone(opts);
  const run1=await testRun(a,opts), run2=await testRun(a,opts), run3=await testRun(a,{seed:0});
  assert.deepEqual(run1,run2);
  assert.notDeepEqual(sortedKeys(run1.candidates),sortedKeys(run3.candidates));
  assert.deepEqual(clone,a);assert.deepEqual(before,opts);
  assert.equal(run1.settings.seed,1701);
  assert.equal(run1.settings.originalCount,2);
  assert.equal(run1.settings.population,12);
  assert.equal(run1.settings.generations,5);
  assert.equal(run1.settings.F,.15);assert.equal(run1.settings.CR,.85);
  assert.equal(a.optimization.settings.MultiFactor,600);
  assert.equal(a.optimization.settings.Generations,10000);
  run1.candidates[0].document.tables.RCR[5].Area=42;
  assert.deepEqual(a,clone);
});

test('relative mode never advertises a tie or partial gain as a strict all-objective gain', async () => {
  const seen=[];
  const run=await testRun(b,{relative:true},{evaluate:d=>{
    const values=rowValues(d),scores=scoreVector(values);seen.push({values,scores});return metrics(scores);
  }});
  const better=seen.filter(p=>p.scores[earnings]>run.baseline.scores[earnings]&&
    p.scores[work]<run.baseline.scores[work]);
  assert.deepEqual(sortedKeys(run.candidates),sortedKeys(nonDominated(better)));
  const flat=await testRun(b,{relative:true},{evaluate:()=>metrics({[earnings]:1,[work]:1})});
  assert.equal(flat.candidates.length,0);assert.equal(flat.feasible,flat.evaluations);
});

test('one objective finds sampled maximum; reversed direction finds sampled minimum', async () => {
  for(const direction of ['min','max']){
    const values=[];
    const result=await testRun(a,{objectives:[{key:earnings,direction}]},{evaluate:d=>{
      values.push(scoreVector(rowValues(d))[earnings]);return oracle(d);
    }});
    assert.ok(result.candidates.length>0);
    for(const c of result.candidates) assert.equal(c.scores[earnings],Math[direction](...values));
  }
});

test('editable bounds apply; locked area and untouched decisions stay fixed', async () => {
  const vars=areaVariables(a).slice(0,3);
  vars[0].min=vars[0].max=vars[0].value;vars[1].min=.08;vars[1].max=.12;
  const run=await testRun(a,{variables:vars, F:2, CR:1});
  for(const c of run.candidates){
    assert.equal(c.values[0],.7);
    assert.ok(c.values[1]>=.08 && c.values[1]<=.12);
    assert.equal(c.document.tables.RCR[3].Area,.12);
    close(sum(c.values),.95);
  }
});

test('ineligible, stale, unsupported and ambiguous decisions cannot be executed',async()=>{
  const v=areaVariables(a);
  await reject(testRun(a,{variables:[v[0]]}),'SELECT_2_TO_64_AREAS');
  await reject(testRun(a,{variables:[v[0],v[0]]}),'INVALID_OR_STALE_AREA');
  for (const attr of [{table:'__proto__'},{field:'Name'},{row:6},{rcrId:735},{value:0.3},{ExactUse:true}]) {
    await reject(testRun(a,{variables:[{...v[0],...attr},v[1]]}),'INVALID_OR_STALE_AREA');
  }
  await reject(testRun(a,{variables:[{...v[0],min:0},v[1]]}),'OUT_OF_RANGE');
  await reject(testRun(a,{variables:[{...v[0],min:.75},v[1]]}),'INITIAL_AREA');
  const mixed=structuredClone(a);mixed.tables.RCR[2].RotID+=1;
  await reject(testRun(mixed),'MIXED_ROTATIONS');
  const exact=structuredClone(a);exact.optimization.variables[4].ExactUse=true;
  assert.equal(areaVariables(exact).length,3);
  await reject(testRun(exact,{variables:v}),'INVALID_OR_STALE_AREA');
  const duplicate=structuredClone(a);duplicate.optimization.variables.push(duplicate.optimization.variables[4]);
  assert.equal(areaVariables(duplicate).length,3);
  assert.deepEqual(areaVariables(null),[]);
});

test('early validation rejects conflicting, unattested, invalid or infeasible requests',async()=>{
  const {objectives:[o]}=defaults(b);
  await reject(testRun(b,{constraints:[{key:work,min:1e6}]}),'INITIAL_CONSTRAINT');
  await reject(testRun(b,{constraints:[{key:work,min:4,max:3}]}),'INVALID_CONSTRAINT');
  await reject(testRun(b,{constraints:[{key:work,min:Infinity}]}),'INVALID_CONSTRAINT');
  await reject(testRun(b,{constraints:[{key:work}]}),'INVALID_CONSTRAINT');
  await reject(testRun(b,{objectives:[{...o,direction:'best'}]}),'INVALID_DIRECTION');
  await reject(testRun(b,{objectives:[o,o]}),'INVALID_METRIC');
  await reject(testRun(b,{objectives:[{...o,key:'Budget.FreeBudget'}]}),'INVALID_METRIC');
  await reject(testRun(b,{objectives:[]}),'INVALID_METRICS');
  for(const bad of [{F:-.1},{F:2.1},{CR:1.1},{CR:'0.7'},{population:3},{population:41},
    {generations:41},{generations:1.5},{seed:Infinity},{seed:2**32},{seed:-1}]) {
    await reject(testRun(b,bad),'OUT_OF_RANGE');
  }
  assert.ok(!SUPPORTED_METRICS.includes('Budget.FreeBudget'));
});

test('unknown, duplicate or changing metric definitions cannot be treated as comparable scores',async()=>{
  for (const [value,status] of [[null,'finite'],[2,'unavailable'],[NaN,'finite'],[Infinity,'finite']]) {
    await reject(testRun(a,{}, {evaluate:d=>{const out=oracle(d);
      Object.assign(out.metrics[0],{value,status});return out;}}),'METRIC_UNAVAILABLE');
  }
  await reject(testRun(a,{}, {evaluate:d=>{const out=oracle(d);
    out.metrics.push(out.metrics[0]);return out;}}),'METRIC_UNAVAILABLE');
  let n=0;
  await reject(testRun(a,{}, {evaluate:d=>{const out=oracle(d);
    if(n++) out.metrics[0].unit='different unit';return out;}}),'UNIT_CHANGED');
  let j=0;
  await reject(testRun(a,{}, {evaluate:d=>({...oracle(d),engineVersion:String(j++)})}),'ACCOUNTING_ENGINE_CHANGED');
});

test('abort before or during a run never yields a partial result masquerading as completed',async()=>{
  const c=new AbortController();
  await assert.rejects(testRun(a,{}, {signal:c.signal, onProgress:r=>{
    if(r.generation===1)c.abort();}}), {name:'AbortError'});
  await assert.rejects(testRun(a,{}, {signal:c.signal}),{name:'AbortError'});
});

test('extreme legal settings, flat scores and unchanged bounds preserve area and finite distances',async()=>{
  const run=await testRun(b,{population:4,generations:3,seed:4294967295,F:0,CR:0},
    {evaluate:()=>metrics({[earnings]:1,[work]:1})});
  assert.equal(run.evaluations,16);assert.ok(run.candidates.length<=4);
  for(const c of run.candidates){
    close(sum(c.values),.61);assert.equal(c.distances.OBJ,0);
  }
});

test('actual annual accounting replays every sampled candidate on both published input cases', async () => {
  const {evaluateAccounting}=await import('../src/farmdesign/accounting.js');
  const leisure='Labour.HouseholdLeisureTime', regular='Labour.RegularSurplus';
  for (const [doc,area,group,valid,count] of [[a,1.07,'Field',31,8],[b,.636,'Farm',13,6]]) {
    const opts={...defaults(doc),constraints:[{key:leisure,min:0},{key:regular,min:0}]};
    const before=JSON.stringify(doc);
    const run=await optimizeBrowser(doc,opts);
    const replay=await optimizeBrowser(doc,opts);
    assert.equal(run.accountingEngine,'FarmSystemDesign accounting');
    assert.equal(run.units[work],'h/year');assert.equal(run.units[earnings],'VND/year');
    assert.equal(run.evaluations,72);assert.equal(run.feasible,valid);
    assert.equal(run.candidates.length,count);
    assert.deepEqual(sortedKeys(run.candidates),sortedKeys(replay.candidates));
    assert.equal(run.coverage.baselineAreaChecks.length,1);
    const check=run.coverage.baselineAreaChecks[0];
    assert.equal(check.scope,group);assert.equal(check.withinRange,true);close(check.value,area);
    assert.deepEqual(sortedKeys(run.candidates),sortedKeys(nonDominated(run.candidates)));
    for (const c of run.candidates) {
      const actual=evaluateAccounting(c.document);
      for(const [k,x] of Object.entries(c.scores)){
        const metric=actual.metrics.find(m=>m.key===k);
        assert.equal(metric.value,x);assert.equal(metric.unit,run.units[k]);
      }
      assert.ok(c.scores[leisure]>=0&&c.scores[regular]>=0);
      assert.deepEqual(rowValues(c.document),c.values);
      close(sum(c.values),sum(rowValues(doc)));
      assert.deepEqual(c.document.tables.PRD,doc.tables.PRD);
      assert.deepEqual(c.document.tables.HMR,doc.tables.HMR);
    }
    assert.equal(JSON.stringify(doc),before);
    // A recorded 0 m³/year is not a useful varying objective in these two cases.
    const water=await optimizeBrowser(doc,{...opts,objectives:[{key:'WaterUse.WaterRequired',direction:'min'}]});
    assert.deepEqual(water.diagnostics.objectiveRanges,
      [{key:'WaterUse.WaterRequired',min:0,max:0,constant:true}]);
    assert.ok(water.diagnostics.correlations.every(r=>r.pearson===null));
  }
});

test('final population and archive diagnostics are separate and reproducible', async () => {
  const run=await testRun(a,{constraints:[{key:work,max:scoreVector(rowValues(a))[work]}]});
  const {constraints,finalPopulation,generations,objectiveRanges,correlations}=run.diagnostics;
  assert.equal(finalPopulation.length,run.settings.population);
  assert.equal(generations.length,run.settings.generations+1);
  assert.equal(generations.at(-1).frontier,run.candidates.length);
  assert.ok(generations.every(g=>g.replacements>=0&&g.replacements<=run.settings.population));
  assert.equal(constraints.length,1);
  assert.equal(constraints[0].tested,run.evaluations);
  assert.equal(constraints[0].failed,run.failures[work]);
  for (const p of finalPopulation) {
    if(p.feasible) {
      assert.ok(Number.isInteger(p.rank) && p.rank>=1);
      assert.ok(Number.isFinite(p.nearestWithinRank) && p.nearestWithinRank>=0);
      if(p.rank===1)assert.ok(nonDominated(finalPopulation.filter(q=>q.feasible)).includes(p));
    } else {assert.equal(p.rank,null);assert.equal(p.nearestWithinRank,null);}
  }
  assert.equal(objectiveRanges.length,2);
  assert.ok(objectiveRanges.every(r=>r.min<r.max&&!r.constant));
  assert.equal(correlations.length,2*run.variables.length);
  for(const r of correlations) {
    const index=run.variables.findIndex(v=>v.rcrId===r.rcrId);
    const xs=run.candidates.map(c=>c.values[index]),ys=run.candidates.map(c=>c.scores[r.objective]);
    const centered=vs=>vs.map(v=>v-sum(vs)/vs.length);
    const x=centered(xs),y=centered(ys);
    const expected=sum(x.map((v,i)=>v*y[i]))/Math.hypot(...x)/Math.hypot(...y);
    close(r.pearson,expected);
    assert.equal(r.n,run.candidates.length);
  }
});

test('unrecognized area pointers do not become whole farm gates; absent units are rejected', async () => {
  const doc=structuredClone(a);
  doc.optimization.indicators.find(o=>o.EntityType==='SumArea').ObjName='NoSuchRotation';
  assert.equal(checkBaselineAreas(doc)[0].value,null);
  assert.equal(checkBaselineAreas(doc)[0].withinRange,null);
  await reject(testRun(doc),'AREA_SCOPE_UNKNOWN');
  await reject(testRun(a,{}, {evaluate:d=>{const out=oracle(d);delete out.metrics[0].unit;return out;}}),
    'MISSING_UNIT');
});

test('source area gate rejects out-of-scope starting areas before scoring any point', async () => {
  let calls=0;
  for(const [doc,id,value] of [[a,728,.71],[a,728,.60],[b,739,.007]]) {
    const modified=structuredClone(doc);
    modified.tables.RCR.find(r=>r.RcrID===id).Area=value;
    assert.equal(checkBaselineAreas(modified)[0].withinRange,false);
    await reject(testRun(modified,{}, {evaluate:d=>{calls++;return oracle(d);}}),'INITIAL_AREA_CONSTRAINT');
  }
  assert.equal(calls,0);
  const yard=structuredClone(a);
  yard.tables.RCR.find(r=>r.RcrID===734).Area=.05;
  assert.equal(checkBaselineAreas(yard)[0].withinRange,true);
  assert.ok((await testRun(yard)).candidates.length>0);
});

test('casual hours are fixed in the four selected rows of both public cases', async()=>{
  const constraints=['Labour.HouseholdLeisureTime','Labour.RegularSurplus','Labour.CasualSurplus']
    .map(key=>({key,min:0}));
  for(const doc of [a,b]){
    const duo=await optimizeBrowser(doc,{...defaults(doc),constraints:constraints.slice(0,2)});
    const trio=await optimizeBrowser(doc,{...defaults(doc),constraints});
    assert.deepEqual(sortedKeys(duo.candidates),sortedKeys(trio.candidates));
    assert.equal(trio.failures['Labour.CasualSurplus'],0);
    assert.equal(trio.feasible,duo.feasible);
  }
});
