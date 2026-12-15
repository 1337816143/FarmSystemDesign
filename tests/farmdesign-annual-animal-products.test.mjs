import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest} from '../src/farmdesign/document.js';
import {evaluateAnnualAnimalProducts,evaluateAnnualHerdLabour} from '../src/farmdesign/annual-structure.js';
import {APR_DECLARATION,APR_FIELDS,APR_REFERENCE,APR_SCOPE} from '../src/farmdesign/annual-animal-products-contract.js';
import {herdAnnualDeclaration} from '../src/farmdesign/annual-herd-panel.js';
import {annualProductsDeclaration,annualProductsFeedback,annualProductsPanel,emptyAnnualProducts,runAnnualProductsTrial} from '../src/farmdesign/annual-animal-products-panel.js';
import {syntheticAnimalProducts} from './fixtures/farmdesign-animal-products-synthetic.mjs';
import {herdDemoDraft} from './fixtures/farmdesign-herd-synthetic.mjs';

const draft={'apr-coverage':'yes','apr-units':'yes'},en=(_,en)=>en;
const declare=d=>annualProductsDeclaration(d,draft);
const evalProducts=d=>evaluateAnnualAnimalProducts(d,declare(d));
const hasCode=code=>error=>error.code===code;
const roundMass=row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Math.round(v*1e9)/1e9]));

test('APR uses the shared cohort resolver and preserves fresh production, allocation and net trade by product',async()=>{
  const {data,expect}=syntheticAnimalProducts(),original=structuredClone(data);
  const report=await runAnnualProductsTrial(data,{...declare(data),privateField:'do-not-include'});
  const herd=evaluateAnnualHerdLabour(data,herdAnnualDeclaration(data,herdDemoDraft));
  assert.equal(herd.cohorts.find(r=>r.animalId===2).modeledHeads,3);
  assert.equal(report.result.byProduct[0].marketableFresh,.5*.6*3*365);
  assert.deepEqual(roundMass(report.result.byProduct[0]),{
    aprId:1,anmId:2,marketableFresh:328.5,feedGrazingFresh:60,feedNonGrazingFresh:20,householdFresh:120,
    netImportFresh:-128.5,importFresh:0,exportFresh:128.5
  });
  assert.equal(report.result.byProduct[1].netImportFresh,400);
  assert.deepEqual(roundMass(report.result.totals),expect);
  assert.equal(report.result.unit,'kg fresh/year');assert.equal(report.result.nativeParity,false);
  assert.equal(report.searchEligible,false);assert.equal(report.originalReference,APR_REFERENCE);
  assert.equal(report.sourceInputDigest,await digest(original));assert.deepEqual(data,original);
  for(const privateContent of ['do-not-include','Invented carcass output','document'])
    assert.equal(JSON.stringify(report).includes('"'+privateContent+'"'),false);
});
test('APR coverage and units require separate confirmation, even when the file carries declarations',()=>{
  const {data}=syntheticAnimalProducts();
  data.annualProductsDeclaration=declare(data);
  assert.throws(()=>annualProductsDeclaration(data,{}),hasCode('coverage-unconfirmed'));
  assert.throws(()=>annualProductsDeclaration(data,{'apr-coverage':'yes'}),hasCode('apr-units-unconfirmed'));
  const contract=declare(data);
  assert.equal(contract.schema,APR_DECLARATION);assert.equal(contract.scope,APR_SCOPE);
  for(const [field,bad] of [['dailyProduction','kg DM/whole herd/day'],['fixedUses','kg fresh/day'],
    ['usableFraction','percent'],['nonGrazingFraction','hours'],['carcass','fraction'],['yearDays',366]]){
    const wrong=structuredClone(contract);wrong.units[field]=bad;
    assert.throws(()=>evaluateAnnualAnimalProducts(data,wrong),hasCode('apr-units-unconfirmed'));
  }
  contract.tableCounts.APR--;
  assert.throws(()=>evaluateAnnualAnimalProducts(data,contract),hasCode('missing-rows-APR'));
});
test('A physical product ledger needs no household or currency data; empty is distinguished from zero',()=>{
  const {data,expect}=syntheticAnimalProducts();
  data.tables.HMR=[];data.tables.HHD=[];data.tables.ECN[0].Currenc=null;
  assert.deepEqual(roundMass(evalProducts(data).totals),expect);
  data.tables.APR=[];
  const empty=evalProducts(data);
  assert.equal(empty.totals,null);assert.deepEqual(empty.byProduct,[]);
  assert.equal(empty.availability,'empty-ledger');
  delete data.tables.APR;
  assert.throws(()=>evalProducts(data),hasCode('document-version-mode'));
});
test('Unverified APR or replacement branches withhold results',()=>{
  for(const [edit,code] of [
    [d=>d.provenance.version='4.21.5.0','document-version-mode'],
    [d=>d.tables.APR[0].ProductType='Eggs','apr-positive-product-type'],
    [d=>d.tables.APR[0].FullSelfSupply=true,'apr-self-supply'],
    [d=>d.tables.APR[2].ToHomeUse=1,'apr-self-supply'],
    [d=>d.tables.APR[0].MarketableProportion=.7,'apr-carcass-marketability-conflict'],
    [d=>d.tables.APR[0].MarketableProportion=null,'invalid-MarketableProportion'],
    [d=>d.tables.APR[0].FractionNonGrazPeriod=25,'invalid-FractionNonGrazPeriod'],
    [d=>d.tables.APR[0].Production=Number.MAX_SAFE_INTEGER,'apr-overflow'],
    [d=>d.tables.APR[0].ToAnimals=Number.MAX_SAFE_INTEGER,'apr-overflow'],
    [d=>d.tables.APR[0].AnmID=0,'table-reference-or-type'],
    [d=>d.tables.APR[1].AprID=d.tables.APR[0].AprID,'table-reference-or-type'],
    [d=>d.tables.APR[0].FrmID++,'mixed-farm'],
    [d=>{d.tables.ANM[0].AnmNumber=5;d.tables.ANM[0].ReplacementRate=.5;},'replacement-tie'],
    [d=>d.tables.ARR.push({ArrID:3,AnmID:3,RepID:2}),'complex-replacement']
  ]){
    const {data}=syntheticAnimalProducts();edit(data);
    assert.throws(()=>evalProducts(data),hasCode(code),code);
  }
});
test('APR bridge rejects unexpected outputs and whitelists exported fields',async()=>{
  const {data}=syntheticAnimalProducts(),claims=declare(data),valid=evalProducts(data);
  for(const change of [
    r=>r.unit='kg DM/year',r=>r.farmId++,r=>r.nativeParity=true,r=>r.byProduct.pop(),
    r=>r.byProduct[0].anmId++,r=>r.totals=null,r=>delete r.byProduct[0].netImportFresh
  ]){
    const r=structuredClone(valid);change(r);
    await assert.rejects(runAnnualProductsTrial(data,claims,async()=>({evaluateAnnualAnimalProducts:()=>r})),hasCode('apr-response'));
  }
  valid.byProduct[0].futureField='do-not-include';
  const safe=await runAnnualProductsTrial(data,claims,async()=>({evaluateAnnualAnimalProducts:()=>valid}));
  assert.ok(!JSON.stringify(safe).includes('do-not-include'));
});
test('Panel escapes names, renders every product and includes offline shell assets',async()=>{
  const {data}=syntheticAnimalProducts();
  data.tables.APR[0].Name='<script>bad</script>';
  const form=annualProductsPanel(data,emptyAnnualProducts(),'en',en);
  assert.match(form,/data-annual-products-run class="primary" disabled/);
  const run=await runAnnualProductsTrial(data,declare(data));
  const view=annualProductsFeedback({run},data,'en',en);
  assert.ok(!view.includes('<script>')&&view.includes('&lt;script&gt;'));
  assert.equal((view.match(/data-annual-products-metric=/g)||[]).length,3*APR_FIELDS.length+6);
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const f of ['src/farmdesign/annual-animal-products-contract.js','src/farmdesign/annual-animal-products-panel.js','docs/FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md'])
    assert.ok(sw.includes("'./"+f+"'"));
});
