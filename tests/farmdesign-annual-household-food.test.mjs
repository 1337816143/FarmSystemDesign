import test from 'node:test';
import assert from 'node:assert/strict';
import {householdFoodExample as example} from '../src/farmdesign/annual-household-food-demo.js';
import {evaluateAnnualHouseholdFood as evaluate} from '../src/farmdesign/annual-household-food.js';
import {foodDeclaration,foodFeedback,runFoodTrial} from '../src/farmdesign/annual-household-food-panel.js';
const checked={'food-coverage':'yes','food-units':'yes'};
const claim=doc=>foodDeclaration(doc,checked).claim;
const run=(doc=example())=>evaluate(doc,claim(doc));
const fails=(edit,code)=>{
 const doc=example(); edit(doc.tables);
 assert.throws(()=>run(doc),e=>e.code===code);
};
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
const find=(a,key)=>a.nutrients.find(x=>x.key===key);
test('Annual household food: current project is immutable; allocation differs from classified annual output',()=>{
 const doc=example(),snapshot=structuredClone(doc),result=run(doc);
 assert.deepEqual(doc,snapshot);
 assert.equal(result.groups.length,19);
 assert.deepEqual(result.groups.filter(x=>x.suppliedFreshKg),[
  {group:'Milk and milk products',suppliedFreshKg:20,selfSupplyPercent:100},
  {group:'Other fruits',suppliedFreshKg:200,selfSupplyPercent:50}]);
 assert.equal(result.groups.filter(x=>x.selfSupplyPercent===null).length,17);
 assert.deepEqual(result.nutrients.map(x=>[x.key,x.unit,x.supplied,x.classifiedProduced]),[
  ['Protein','g/year',4600,5095],['Fat','g/year',800,1460],
  ['Phosphorus','mg/year',170000,186500],['Potassium','g/year',290,323]]);
 almost(find(result,'Protein').selfSupplyPercent,2600/4600*100);
 almost(find(result,'Phosphorus').selfSupplyPercent,95000/170000*100);
 almost(find(result,'Potassium').selfSupplyPercent,165/290*100);
 assert.equal(result.native,false);assert.equal(result.nativeParity,false);assert.equal(result.searchEligible,false);
 assert.deepEqual([result.demand,result.adequacy,result.dietaryDiversity],[null,null,null]);
});
test('Annual household food: full self-supply includes all uses and an unallocated product can still be produced',()=>{
 const d=example(),p=d.tables.PRD[0];Object.assign(p,{FullSelfSupply:true,ToSoil:3,ToAnimals:1,ToBedding:2,
  ToHomeUse:2,ToBurning:1,ToFireWood:1,ToEnergyProduction:10});
 const result=run(d),group=result.groups.find(x=>x.group==='Other fruits');
 assert.equal(group.suppliedFreshKg,20);assert.equal(group.selfSupplyPercent,100);
 Object.assign(p,{ToSoil:0,ToAnimals:0,ToBedding:0,ToHomeUse:0,ToBurning:0,ToFireWood:0,ToEnergyProduction:0});
 const none=run(d);
 assert.equal(none.unallocatedCropProducts,1);assert.equal(find(none,'Protein').classifiedProduced,5095);
 assert.equal(find(none,'Protein').supplied,600);
});
test('Annual household food: duplicate names do not net a shortage against a surplus',()=>{
 const d=example(),p=d.tables.PRD[0];d.tables.PRD.push({...p,PrdID:2,FreshYield:400,ToHomeUse:25});
 const group=run(d).groups.find(x=>x.group==='Other fruits');
 assert.equal(group.suppliedFreshKg,300);almost(group.selfSupplyPercent,200/300*100);
});
test('Annual household food: unclassified supply is distinct and absent denominators stay null',()=>{
 const d=example(),t=d.tables;t.PRD[0].FoodGroup='None';t.APR[0].FoodGroup='None';
 const output=run(d);
 assert.equal(output.classifiedProducts,0);assert.equal(output.groups.find(x=>x.group==='None').suppliedFreshKg,220);
 assert.equal(find(output,'Protein').classifiedProduced,0);assert.equal(find(output,'Protein').supplied,4600);
 t.APR[0].ToHomeUse=t.PRD[0].ToHomeUse=0;
 const empty=run(d);
 assert.equal(empty.homeProducts,0);
 assert.ok([...empty.groups,...empty.nutrients].every(v=>v.selfSupplyPercent===null));
 const html=foodFeedback({run:{inputSource:'current-document',result:empty}},d,'en',(_,en)=>en);
 assert.match(html,/data-food-no-home/);assert.match(html,/data-food-no-output/);assert.doesNotMatch(html,/NaN|Infinity|0%/);
});
test('Annual household food: dry-basis P and K and fresh-basis protein do not share a mass basis',()=>{
 const d=example(),t=d.tables;
 t.PRD[0].DMContent=50;
 const result=run(d);
 assert.equal(find(result,'Protein').supplied,2600);assert.equal(find(result,'Phosphorus').supplied,170000);
 assert.equal(find(result,'Potassium').supplied,290);
 assert.equal(find(result,'Protein').classifiedProduced,5095);assert.equal(find(result,'Phosphorus').classifiedProduced,336500);
});
test('Annual household food: replacement ambiguity, animal use competition and composition checks',()=>{
 fails(t=>{t.APR[0].ToAnimals=30;},'food-mixed-shortage');
 fails(t=>{t.APR[0].FullSelfSupply=true;},'apr-self-supply');
 fails(t=>{t.ANM[0].ReplacementRate=.1;},'replacement-link');
 fails(t=>{t.PRD[0].FullSelfSupply=true;t.PRD[0].FreshYield=0;},'food-unresolved-self');
 fails(t=>{t.PRD[0].FreshYield=0;},'food-only-purchase');
 fails(t=>{t.PRD[0].DMContent=0;},'food-dry-matter');
 fails(t=>{t.PRD[0].ProteinContent=26;},'food-macros');
 fails(t=>{t.PRD[0].FatContent=1;},'food-macro-scope');
 fails(t=>{t.APR[0].ProteinContent=null;},'food-quantity');
 fails(t=>{t.RCR[0].Area=Number.MAX_SAFE_INTEGER;},'food-quantity');
 fails(t=>{t.PRD[0].ToHomeUse=-1;},'food-quantity');
});
test('Annual household food: no silent retention, category, or custody substitutions',()=>{
 fails(t=>{t.DRF.pop();},'food-groups');
 fails(t=>{t.DRF[0].FoodGroup=t.DRF[1].FoodGroup;},'food-groups');
 fails(t=>{t.DRF[0].Protein=.9;},'food-retention');
 fails(t=>{t.DRF[0].Potassium='1';},'food-retention');
 fails(t=>{t.PRD[0].FoodGroup='Spices, condiments, beverages';},'food-group-scope');
 fails(t=>{t.APR[0].FoodGroup='Cereals';},'food-group-scope');
 fails(t=>{t.PRD[0].FoodGroup=undefined;},'table-reference-or-type');
 fails(t=>{t.PRD[0].FrmID++;},'mixed-farm');
 fails(t=>{t.PRD.length=0;},'food-ledger');
 fails(t=>{t.APR.length=0;},'food-ledger');
});
test('Annual household food: exact version, case mode, counts, coverage and unit contract',()=>{
 const d=example(),c=claim(d);
 assert.throws(()=>evaluate(d,{...c,coverage:'partial'}),e=>e.code==='coverage-unconfirmed');
 assert.throws(()=>evaluate(d,{...c,units:{...c.units,yearDays:366}}),e=>e.code==='food-units-unconfirmed');
 assert.throws(()=>evaluate(d,{...c,tableCounts:{...c.tableCounts,PRD:0}}),e=>e.code==='missing-rows-PRD');
 for(const bad of [{provenance:{version:'4.21.5.0'}},{runtimeOptions:{networkMetrics:'Simple'}}])
  assert.throws(()=>evaluate({...d,...bad},c),e=>e.code==='document-version-mode');
 assert.throws(()=>foodDeclaration(d,{}),e=>e.code==='coverage-unconfirmed');
 assert.throws(()=>foodDeclaration(d,{'food-coverage':'yes'}),e=>e.code==='food-units-unconfirmed');
});
test('Annual household food: example and current inputs never share an identity; no raw input in export',async()=>{
 const d=example();d.tables.PRD[0].Name='<script>private input</script>';
 const a=await runFoodTrial(d,foodDeclaration(d,checked));
 const old={provenance:{version:'4.21.5.0'}},sample=foodDeclaration(old,{'food-example':'yes'});
 const b=await runFoodTrial(old,sample);
 assert.equal(a.inputSource,'current-document');assert.equal(b.inputSource,'synthetic-example');
 assert.notEqual(a.sourceInputDigest,b.sourceInputDigest);
 await assert.rejects(runFoodTrial(d,sample),e=>e.code==='document-version-mode');
 await assert.rejects(runFoodTrial(old,foodDeclaration(d,checked)),e=>e.code==='document-version-mode');
 assert.doesNotMatch(JSON.stringify(a),/private input|<script>|ToHomeUse|HmrID/);
 const html=foodFeedback({run:a},d,'en',(_,en)=>en);
 assert.doesNotMatch(html,/private input|<script>|undefined|NaN/);
 assert.match(html,/4,600/);assert.match(html,/5,095/);assert.match(html,/mg\/year/);
});
