import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {evaluateAnnualStructure} from '../src/farmdesign/annual-structure.js';
import {annualDeclaration,annualEligibility,annualFeedback,annualPanel,emptyAnnual,runAnnualTrial} from '../src/farmdesign/annual-structure-panel.js';

const draft={coverage:'yes',finance:'yes','currency-mode':'declared-three-letter-code','currency-source':'USD',
  'no-other-ledgers':'yes','FRT-0':'kg/tonne','PST-0':'litre/litre'};
const get=(result,k)=>result.metrics.find(m=>m.key===k);
const en=(_,label)=>label;
const err=code=>e=>e.code===code;
function blocked(doc,claims,code){
  const result=evaluateAnnualStructure(doc,claims);
  assert.equal(result.financeReason,code);
  assert.equal(result.supported,'annual-labour-only');
  assert.equal(result.metrics.filter(m=>m.status==='finite').length,9);
  for(const k of ['EconResults.OperatingProfit','Budget.FreeBudget']){
    const m=get(result,k);assert.equal(m.status,'unavailable');assert.equal(m.unit,null);assert.equal(m.value,null);
  }
  assert.equal(Object.keys(result.diagnostics).length,16);
}
test('hand calculation, exact declared units and immutable inputs',async()=>{
  const {data,expect,declaration}=syntheticAnnualExample(),original=structuredClone(data);
  const claims=annualDeclaration(data,draft);
  assert.deepEqual(claims,declaration);
  const run=await runAnnualTrial(data,claims);
  for(const [k,x] of Object.entries(expect))assert.equal(get(run.result,k).value,x);
  assert.equal(run.result.diagnostics['EconResults.ManureCosts'],50);
  assert.equal(run.result.diagnostics['EconResults.PesticideCosts'],8);
  assert.equal(run.result.native,false);
  assert.equal(run.result.nativeParity,false);
  assert.equal(run.searchEligible,false);
  assert.match(run.sourceInputDigest,/^[a-f\d]{64}$/);
  assert.ok(!Object.hasOwn(run,'document'));
  assert.deepEqual(data,original);
});
test('declarations on the source cannot enter the run',()=>{
  const {data,declaration}=syntheticAnnualExample();
  data.annualDeclaration=declaration;
  assert.throws(()=>annualDeclaration(data,{}),err('coverage-unconfirmed'));
  const safe=annualDeclaration(data,{coverage:'yes'});
  assert.equal(Object.hasOwn(safe,'finance'),false);
  blocked(data,safe,'cost-scope-unconfirmed');
});
test('each quantity and price unit must be explicitly and separately confirmed',()=>{
  const {data}=syntheticAnnualExample();
  for(const key of ['FRT-0','PST-0']){
    const {[key]:omitted,...other}=draft;
    blocked(data,annualDeclaration(data,other),'price-units-unconfirmed');
  }
  blocked(data,annualDeclaration(data,{...draft,'FRT-0':'litre/litre'}),'price-units-unconfirmed');
  const invalid=annualDeclaration(data,draft);
  invalid.finance.costUnitDeclarations.PST[0].pricePer='metric-tonne';
  blocked(data,invalid,'unsupported-price-unit-pair');
  const revised=evaluateAnnualStructure(data,annualDeclaration(data,{...draft,'FRT-0':'kg/kg'}));
  assert.equal(revised.diagnostics['EconResults.ManureCosts'],50000);
  assert.equal(get(revised,'EconResults.OperatingProfit').value,-49480);
});
test('unknown currency and literal labels are not guessed or converted',()=>{
  const {data}=syntheticAnnualExample();
  blocked(data,annualDeclaration(data,{...draft,'currency-source':'EUR'}),'currency-declaration');
  data.tables.ECN[0].Currenc='Ledger unit';
  blocked(data,annualDeclaration(data,{...draft,'currency-source':'Ledger unit'}),'currency-code');
  const literal=evaluateAnnualStructure(data,annualDeclaration(data,{...draft,'currency-mode':'literal-source-only','currency-source':'Ledger unit'}));
  assert.equal(literal.currencyIdentity,'literal-source-only');
  assert.equal(get(literal,'Budget.FreeBudget').unit,'Ledger unit/year');
  assert.ok(literal.warnings.includes('literal-source-currency-not-convertible'));
  data.tables.ECN[0].Currenc=null;
  blocked(data,annualDeclaration(data,draft),'missing-currency');
});
test('incomplete or unsupported methods fail closed',()=>{
  for(const [change,code] of [
    [d=>delete d.tables.DRF,'table-set'],[d=>d.provenance.version='4.21.5.0','document-version-mode'],
    [d=>d.runtimeOptions.networkMetrics='All','document-version-mode'],[d=>d.tables.HMR[0]._Number=2,'household-size']
  ]){
    const {data}=syntheticAnnualExample();change(data);
    assert.equal(annualEligibility(data),code);
    assert.throws(()=>annualDeclaration(data,draft),err(code));
  }
  const {data}=syntheticAnnualExample();
  data.tables.HMR[0].RegularLaborString='period-coded';
  assert.throws(()=>evaluateAnnualStructure(data,annualDeclaration(data,draft)),err('nonannual-labour'));
});
test('negative hours and narrow documented blank exception',()=>{
  const {data}=syntheticAnnualExample(),m=data.tables.HMR[0];
  m.RegularLaborInput=5;m.CasualLaborInput=2;
  const result=evaluateAnnualStructure(data,annualDeclaration(data,draft));
  for(const [k,x] of Object.entries({HouseholdLeisureTime:-21,RegularSurplus:-17,CasualSurplus:-4}))
    assert.equal(get(result,'Labour.'+k).value,x);
  m.CasualLaborInput=null;
  assert.throws(()=>evaluateAnnualStructure(data,annualDeclaration(data,draft)),err('casual-documentation'));
  const confirmed=evaluateAnnualStructure(data,annualDeclaration(data,{...draft,'blank-casual':'yes'}));
  assert.ok(confirmed.warnings.includes('declared-blank-casual-input-as-zero'));
  delete m.CasualLaborInput;
  assert.throws(()=>evaluateAnnualStructure(data,annualDeclaration(data,{...draft,'blank-casual':'yes'})),err('invalid-CasualLaborInput'));
});
test('missing product or allocation is not assumed as no product or sale',()=>{
  const {data}=syntheticAnnualExample();
  Object.assign(data.tables.PRD[0],{FullSelfSupply:true,ToHomeUse:0});
  blocked(data,annualDeclaration(data,draft),'unresolved-product-allocation');
  const value=evaluateAnnualStructure(data,annualDeclaration(data,{...draft,'no-allocation-0':'yes'}));
  assert.ok(value.warnings.includes('declared-no-allocation-is-not-sale'));
  data.tables.PRD=[];
  blocked(data,annualDeclaration(data,draft),'missing-product-coverage');
  const claim=annualDeclaration(data,{...draft,'no-product-0':'yes'});
  assert.deepEqual(claim.finance.noProductCropIds,[1]);
  data.tables.HHD[0].Remittances=1;
  blocked(data,claim,'unsupported-Remittances');
});
test('malformed evaluator results cannot be displayed or exported',async()=>{
  const {data}=syntheticAnnualExample(),claim=annualDeclaration(data,{coverage:'yes'});
  const correct=evaluateAnnualStructure(data,claim);
  for(const mutate of [
    r=>r.farmId++,r=>r.nativeParity=true,r=>r.metrics[0].unit='USD/year',
    r=>Object.assign(get(r,'Budget.FreeBudget'),{value:4,unit:'USD/year',status:'finite'}),
    r=>r.metrics[0].status='unavailable'
  ]){
    const modified=structuredClone(correct);mutate(modified);
    await assert.rejects(runAnnualTrial(data,claim,async()=>({evaluateAnnualStructure:()=>modified})),err('annual-response'));
  }
});
test('untrusted field labels are escaped and no withheld money is rendered as zero',async()=>{
  const {data}=syntheticAnnualExample();
  data.tables.ECN[0].Currenc='<img id="fake" onerror="fake">';
  data.tables.FRT[0].Name=data.tables.ECN[0].Currenc;
  const out=annualPanel(data,emptyAnnual(),'en',en);
  assert.ok(out.includes('&lt;img'));assert.ok(!out.includes('<img'));
  const run=await runAnnualTrial(data,annualDeclaration(data,{coverage:'yes'}));
  assert.equal((annualFeedback({...emptyAnnual(),run},'en',en).match(/Not calculated/g)||[]).length,2);
});
test('offline cache source contains both modules and their support document',async()=>{
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  for(const f of ['./src/farmdesign/annual-structure.js','./src/farmdesign/annual-structure-panel.js','./docs/FARMDESIGN_ANNUAL_STRUCTURE.md'])
    assert.ok(sw.includes("'"+f+"'"));
});
