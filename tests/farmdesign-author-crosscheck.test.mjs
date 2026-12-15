// Public Vietnam study cross-check. No private cases or native binaries are needed.
// Ditzler et al. (2019), Agricultural Systems 173, 49–63, Table 1.
// Paper: https://doi.org/10.1016/j.agsy.2019.02.008
// Author data: https://doi.org/10.17632/n3sk27ggwf.1
// Published values are rounded to whole h/year, not a new native engine run.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=process.env.FARMDESIGN_ROOT
    ? pathToFileURL(resolve(process.env.FARMDESIGN_ROOT)+'/') : new URL('../',import.meta.url);
const {evaluateAccounting}=await import(new URL('src/farmdesign/accounting.js',root));
const bytes=readFileSync(new URL('data/farmdesign/author-cases-2019.json',root));
const sha=createHash('sha256').update(bytes).digest('hex');
const {source,cases}=JSON.parse(bytes);
const table1=[
  {name:'DK',id:79,hours:[5377,320,76],dvr:10},
  {name:'NP',id:80,hours:[5830,400,116],dvr:13}
];
test('historical input identity, distinct from a current-release certification',()=>{
  assert.equal(sha,'fd3731eed71b4ede98a459aa0e75741af20ef4812345ce96dbe5b49360726109');
  assert.equal(source.version,'4.21.5.0');
  assert.equal(source.datasetDOI,'10.17632/n3sk27ggwf.1');
  assert.deepEqual(cases.map(d=>d.farmId),[79,80]);
});
for (const row of table1) {
  const d=cases.find(x=>x.farmId===row.id);
  test(row.name+': Table 1 total farm work, off-farm work and leisure at published precision',()=>{
    const result=evaluateAccounting(d);
    assert.equal(result.native,false);
    const names=['TotalRequired','HouseholdOffFarmLabour','HouseholdLeisureTime'];
    for(const [i,k] of names.entries()) {
      const selected=result.metrics.filter(m=>m.key==='Labour.'+k);
      assert.equal(selected.length,1);
      const [m]=selected;
      assert.equal(m.status,'finite');
      assert.equal(m.unit,'h/year');
      assert.ok(Number.isFinite(m.value));
      assert.equal(Math.round(m.value),row.hours[i],k);
    }
    const e=d.tables.ECN[0];
    assert.equal(e.HiredRegularLabor+e.HiredCasualLabor,0);
  });
  test(row.name+': archived three objectives differ from four-objective paper setup',()=>{
    const o=d.optimization;
    assert.equal(o.variables.length,row.dvr);
    assert.equal(o.indicators.filter(i=>i.Constrain).length,11);
    assert.deepEqual(o.indicators.filter(i=>i.Objective).map(i=>i.Variable).sort(),
       ['Balance','FreeBudget','HouseholdLeisureTime']);
    assert.ok(o.indicators.every(i=>i.CasID===row.id));
    assert.equal(o.settings.Generations,10000);
  });
}
