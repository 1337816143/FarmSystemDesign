import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../src/farmdesign/document.js';
import {evaluateAnnualHerdLabour} from '../src/farmdesign/annual-structure.js';
import {emptyHerdAnnual,herdAnnualDeclaration,herdAnnualFeedback,herdAnnualPanel,runHerdAnnualTrial} from '../src/farmdesign/annual-herd-panel.js';
import {HERD_INDICATORS} from '../src/farmdesign/annual-herd-contract.js';
import {herdDemoDraft,syntheticAnnualHerd} from './fixtures/farmdesign-herd-synthetic.mjs';
const reason=code=>e=>e.code===code;
const declaration=d=>herdAnnualDeclaration(d,herdDemoDraft);
const calculate=d=>evaluateAnnualHerdLabour(d,declaration(d));
const values=r=>Object.fromEntries(r.metrics.map(m=>[m.key,m.value]));
const en=(_,e)=>e;

test('18 annual indicators hand-check, replacement counts override stale counts but never edit source',async()=>{
  const {data,expect}=syntheticAnnualHerd(),original=structuredClone(data);
  const claims={...declaration(data),extra:'untrusted-document-content'};
  const report=await runHerdAnnualTrial(data,claims);
  assert.equal(report.result.metrics.length,18);
  const computed=values(report.result);
  for(const [k,v] of Object.entries(expect))assert.ok(Math.abs(computed[k]-v)<1e-12,k);
  assert.deepEqual(report.result.cohorts.map(r=>[r.recordedHeads,r.modeledHeads,r.parentId]),
    [[41,41,null],[20,7,1],[1,7,1],[10,10,null]]);
  assert.equal(report.originalReference,'4.21.7.0');
  assert.equal(report.result.native,false);
  assert.equal(report.result.nativeParity,false);
  assert.equal(report.searchEligible,false);
  assert.equal(report.sourceInputDigest,await digest(original));
  assert.deepEqual(data,original);
  assert.equal(Object.hasOwn(report,'document'),false);
  assert.ok(!JSON.stringify(report).includes('Example parent'));
  assert.ok(!JSON.stringify(report).includes('untrusted-document-content'));
  for(const message of ['modeled-replacement-counts','declared-blank-casual-input-as-zero','signed-accounting-residual'])
    assert.ok(report.result.warnings.includes(message));
});
test('Deficits and excess hired labour remain signed, not null or clamped',()=>{
  const {data}=syntheticAnnualHerd();
  data.tables.HMR[0].RegularLaborInput=100;
  let r=values(calculate(data));
  assert.equal(r['Labour.Balance.Regular'],-69);
  assert.equal(r['Labour.Balance.Casual'],4);
  assert.equal(r['Labour.HouseholdLeisureTime'],-65);
  data.tables.ECN[0].HiredRegularLabor=300;
  r=values(calculate(data));
  assert.equal(r['Labour.HouseholdFarmLabor'],-132);
  assert.equal(r['Labour.HouseholdLeisureTime'],232);
});
test('Claims are per run, with distinct unit and null-casual confirmation',()=>{
  const {data}=syntheticAnnualHerd();
  data.herdAnnualDeclaration=declaration(data);
  assert.throws(()=>herdAnnualDeclaration(data,{}),reason('coverage-unconfirmed'));
  assert.throws(()=>herdAnnualDeclaration(data,{'herd-coverage':'yes'}),reason('herd-units-unconfirmed'));
  assert.throws(()=>herdAnnualDeclaration(data,{'herd-coverage':'yes','herd-units':'yes'}),reason('casual-documentation'));
  const wrongUnits=declaration(data);wrongUnits.units.liveWeight='kg/herd';
  assert.throws(()=>evaluateAnnualHerdLabour(data,wrongUnits),reason('herd-units-unconfirmed'));
  const wrongYear=declaration(data);wrongYear.scope='3-years';
  assert.throws(()=>evaluateAnnualHerdLabour(data,wrongYear),reason('coverage-unconfirmed'));
  const altered=declaration(data);altered.tableCounts.ANM--;
  assert.throws(()=>evaluateAnnualHerdLabour(data,altered),reason('missing-rows-ANM'));
  data.tables.HMR[0].CasualLaborInput=0;
  assert.deepEqual(declaration(data).certifiedBlankCasualIds,[]);
  assert.ok(!calculate(data).warnings.includes('declared-blank-casual-input-as-zero'));
  delete data.tables.HMR[0].CasualLaborInput;
  assert.throws(()=>calculate(data),reason('invalid-CasualLaborInput'));
});
test('Unsupported replacement, household and unit structures fail closed',()=>{
  for(const [edit,code] of [
    [d=>d.provenance.version='4.21.5.0','document-version-mode'],
    [d=>delete d.tables.CMR,'table-set'],
    [d=>d.tables.HMR[0]._Number=2,'household-size'],
    [d=>d.tables.HMR[0].OffFarmLaborInput=3,'unsupported-OffFarmLaborInput'],
    [d=>d.tables.ANM[0].RegularLaborString='12:18','nonannual-labour'],
    [d=>d.tables.ANM[0].AnmNumber=41.5,'fractional-AnmNumber'],
    [d=>d.tables.ANM[0].ReplacementRate=1.6,'invalid-ReplacementRate'],
    [d=>{d.tables.ANM[0].AnmNumber=25;d.tables.ANM[0].ReplacementRate=.1;},'replacement-tie'],
    [d=>{d.tables.ANM[0].AnmNumber=0;},'empty-parent'],
    [d=>d.tables.ARR=[],'replacement-link'],
    [d=>d.tables.ARR.push({ArrID:3,AnmID:1,RepID:2}),'complex-replacement'],
    [d=>d.tables.ARR.push({ArrID:3,AnmID:2,RepID:4}),'complex-replacement'],
    [d=>{d.tables.ANM[3].ReplacementRate=.1;d.tables.ARR.push({ArrID:3,AnmID:4,RepID:2});},'complex-replacement'],
    [d=>{d.tables.ANM[1].ReplacementRate=.1;d.tables.ANM[1].AnmNumber=0;},'unsupported-ReplacementRate'],
    [d=>d.tables.ANM[0].Weight=null,'invalid-Weight'],
    [d=>{d.tables.ECN[0].LabourFarmConstant=Number.MAX_SAFE_INTEGER;d.tables.ECN[0].HiredRegularLabor=Number.MAX_SAFE_INTEGER;},'herd-labour-overflow'],
    [d=>d.tables.ANM[0].LivestockUnits=null,'invalid-LivestockUnits'],
    [d=>d.tables.ANM[0].FrmID++,'mixed-farm']
  ]){
    const {data}=syntheticAnnualHerd();edit(data);assert.throws(()=>calculate(data),reason(code),code);
  }
});
test('Confirmed empty herds give explicit zero; malformed outputs are neither shown nor exported',async()=>{
  const {data}=syntheticAnnualHerd();
  data.tables.ANM=[];data.tables.ARR=[];data.tables.ECN[0].LabourHerdConstant=0;
  const claim=declaration(data),result=calculate(data);
  assert.deepEqual(result.cohorts,[]);
  assert.equal(values(result)['Herd.LiveWeight'],0);
  for(const edit of [r=>r.nativeParity=true,r=>r.searchEligible=true,r=>r.farmId++,r=>r.metrics[0].unit='ha',r=>r.metrics.pop()]){
    const invalid=structuredClone(result);edit(invalid);
    await assert.rejects(runHerdAnnualTrial(data,claim,async()=>({evaluateAnnualHerdLabour:()=>invalid})),reason('herd-annual-response'));
  }
  data.tables.ECN[0].LabourHerdConstant=1;
  assert.throws(()=>calculate(data),reason('unsupported-LabourHerdConstant'));
});
test('Panel links to evidence, escapes input labels and caches all added scripts',async()=>{
  const {data}=syntheticAnnualHerd();
  data.tables.ANM[0].Name='<img onerror="private">';
  const form=herdAnnualPanel(data,emptyHerdAnnual(),'en',en);
  assert.match(form,/data-herd-annual-run class="primary" disabled/);
  assert.match(form,/ARMDESIGN_ANNUAL_HERD_LABOUR.md/);
  const run=await runHerdAnnualTrial(data,declaration(data));
  const shown=herdAnnualFeedback({run},data,'en',en);
  assert.ok(shown.includes('&lt;img'));
  assert.ok(!shown.includes('<img'));
  assert.equal((shown.match(/data-herd-annual-metric=/g)||[]).length,HERD_INDICATORS.length);
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const file of ['src/farmdesign/annual-herd-contract.js','src/farmdesign/annual-herd-panel.js','docs/FARMDESIGN_ANNUAL_HERD_LABOUR.md'])
    assert.ok(sw.includes("'./"+file+"'"));
});
