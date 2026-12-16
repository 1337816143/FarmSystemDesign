import test from 'node:test';
import assert from 'node:assert/strict';
import {manureDryMatterDemo} from '../farmdesign-feed/manure-dry-matter-demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {SITE_SCHEMA,SITE_UNITS} from '../src/farmdesign/annual-manure-sites.js';
import {ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS} from '../farmdesign-nutrients/engines/animal-product-flows.js';
import {MANURE_DM_SCHEMA,MANURE_DM_UNIT} from '../farmdesign-nutrients/engines/manure-dry-matter.js';

function claim(d){
 const counts=Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length]));
 return structuredClone({schema:MANURE_DM_SCHEMA,farmId:d.farmId,units:MANURE_DM_UNIT,
  allToSoilReviewed:true,beddingAndFeedLossReviewed:true,
  beddingManureId:d.tables.MAN.find(r=>r.FractionBeddingMaterial===1)?.ManID,
  intake:{schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
   tableCounts:{...counts},certifiedNoProductCropIds:[2]},
  site:{schema:SITE_SCHEMA,farmId:d.farmId,units:SITE_UNITS,annualHoursReviewed:true,poolSharesReviewed:true,
   zeroWeightIds:[],blankSystemIds:[]},
  animal:{schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,areaHa:2.25,
   tableCounts:{...counts},nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[],
   digestion:{basis:'DMI; ME (MJ); CP; DMD auto',confirmed:true,zeroIds:[],blankIds:[1]}}});
}
import {evaluateManureStorage as calc,MANURE_STORAGE_SCHEMA,MANURE_STORAGE_SCOPE,MANURE_STORAGE_UNITS} from '../farmdesign-nutrients/engines/manure-storage.js';
import {storageReady,calculateStorage,renderStoragePanel} from '../farmdesign-feed/manure-storage-panel.js';

const review=d=>({schema:MANURE_STORAGE_SCHEMA,farmId:d.farmId,storageReviewed:true,fieldReviewed:true,
 rateBasis:'fraction-for-whole-storage-period'});
const run=d=>calc(d,claim(d),review(d));
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=1e-10,x+' != '+y);

test('stored manure: known masses, separate C losses and corrected field fraction',()=>{
 const d=manureDryMatterDemo(),copy=structuredClone(d),a=claim(d),b=review(d),r=calc(d,a,b);
 assert.equal(r.scope,MANURE_STORAGE_SCOPE);assert.equal(r.unit,MANURE_STORAGE_UNITS);
 assert.equal(r.farmId,d.farmId);
 for(const k of ['native','nativeParity','searchEligible'])assert.equal(r[k],false);
 for(const k of ['total','applied','dose','co2','optimizer'])assert(!Object.hasOwn(r,k));
 close(r.correctionG,.8);
 assert.deepEqual(r.pools.map(p=>p.manureId),[1,2,4]);
 const first=r.pools[0];close(first.storageFraction,.16);
 close(first.DM,256.704);close(first.OM,236.16768);
 close(first.C,118.08384);close(first.CLossStorage,22.49216);
 close(first.CLossField,59.04192);
 for(const [i,p] of r.pools.entries()){
  const dm=[305.6,64/3,64*4/15][i],om=dm*.92,loss=[.16,.3,.06][i],h=[.4,.36,.28][i];
  close(p.storageFraction,loss);close(p.DM,dm*(1-loss));close(p.OM,om*(1-loss));
  close(p.C,om*.5*(1-loss));close(p.C+p.CLossStorage,om/2);
  close(p.CLossField,p.C*(1-h/.8));assert.equal(p.fieldReason,null);
  assert(Math.abs(p.DM-(dm-om*loss))>.001);
  assert(Math.abs(p.CLossField-p.C*(1-h))>.001);
 }
 assert.deepEqual(d,copy);assert.deepEqual(a,claim(d));assert.deepEqual(b,review(d));
});

test('stored manure: independent oxic and anoxic streams and source order',()=>{
 const d=manureDryMatterDemo(),before=run(d),m=d.tables.MAN;
 m[1].DegradationRateAnoxic=.91;m[2].DegradationRateOxic=.84;
 assert.deepEqual(run(d),before);
 m.reverse();assert.deepEqual(run(d).pools,before.pools.slice().reverse());
 m[2].FractionOxic=.25;
 const after=run(d);close(after.pools[2].storageFraction,.08);
 assert.notEqual(after.pools[2].DM,before.pools[0].DM);
 assert.deepEqual(after.pools.slice(0,2),before.pools.slice().reverse().slice(0,2));
});

test('stored manure: mixed feed ash and bedding are tracked separately from dry matter',()=>{
 const d=manureDryMatterDemo(),before=run(d);
 d.tables.PRD[0].AshContent=12;
 const after=run(d);
 for(const [i,p] of after.pools.entries()){
  close(p.DM,before.pools[i].DM);
  close(p.OM,p.DM*.88);
  assert(p.C<before.pools[i].C);
 }
});

test('stored manure: eligibility, declared units and required pre-treatment guards are re-run',()=>{
 const d=manureDryMatterDemo(),r=review(d),c=claim(d);
 for(const patch of [{schema:'unknown'},{farmId:0},{fieldReviewed:'true'},{storageReviewed:false},{rateBasis:'daily'}])
  assert.throws(()=>calc(d,c,{...r,...patch}),{code:'storage-review'});
 const bad=structuredClone(c);bad.allToSoilReviewed=false;
 assert.throws(()=>calc(d,bad,r),{code:'manure-dm-review'});
 d.tables.MAN[0].FractionBeddingMaterial=.5;
 assert.throws(()=>calc(d,c,r),{code:'manure-dm-bedding-share'});
});

test('stored manure: rates are whole-storage fractions, not percentages; unsupported active losses withheld',()=>{
 for(const k of ['FractionOxic','DegradationRateOxic','DegradationRateAnoxic']){
  for(const v of [undefined,null,'0.1',NaN,Infinity,-.001,1.1,15,Number.MIN_VALUE]){
   const d=manureDryMatterDemo();d.tables.MAN[0][k]=v;
   assert.throws(()=>run(d));
  }
 }
 for(const v of [0,1]){
  for(const [idx,key] of [[0,'DegradationRateOxic'],[0,'DegradationRateAnoxic'],[1,'DegradationRateOxic'],[2,'DegradationRateAnoxic']]){
   const d=manureDryMatterDemo();d.tables.MAN[idx][key]=v;
   assert.throws(()=>run(d),{code:'storage-active-rate'});
  }
 }
});

test('stored manure: unconfirmed or absent environment does not replace field losses with zero',()=>{
 const d=manureDryMatterDemo(),before=run(d);
 for(const i of ['pending','missing','temperature','period','texture']){
  const x=structuredClone(d),r=review(x);
  if(i==='pending')r.fieldReviewed=false;
  if(i==='missing')delete x.tables.ENV[0].MoistPeriodPf35;
  if(i==='temperature')x.tables.ENV[0].MeanTemperature=70;
  if(i==='period')x.tables.ENV[0].MoistPeriodPf35=366;
  if(i==='texture')x.tables.ENV[0].TextureFactor=0;
  const now=calc(x,claim(x),r);
  assert.equal(now.correctionG,null);
  for(const [n,p] of now.pools.entries()){
   for(const k of ['DM','OM','C','CLossStorage'])assert.equal(p[k],before.pools[n][k]);
   assert.equal(p.CLossField,null);
   assert.equal(p.fieldReason,i==='pending'?'storage-field-unconfirmed':'storage-environment');
  }
 }
});

test('stored manure: field conditions only affect C lost after application; no extrapolation to negative losses',()=>{
 const d=manureDryMatterDemo(),before=run(d);
 d.tables.ENV[0].MeanTemperature=19.5;
 let x=run(d);close(x.correctionG,1.6);close(x.pools[0].CLossField,x.pools[0].C*.75);
 for(const [i,p] of x.pools.entries()){
  assert.equal(p.C,before.pools[i].C);assert.equal(p.CLossStorage,before.pools[i].CLossStorage);
 }
 d.tables.ENV[0].MeanTemperature=9.5;
 for(const h of [null,'0.4',-2,0,.8,.81,1,1.1]){
  d.tables.MAN[0].HumificationCoeff=h;x=run(d);
  assert.equal(x.pools[0].CLossField,null);assert.equal(x.pools[0].fieldReason,'storage-humification');
  assert.equal(x.pools[0].C,before.pools[0].C);
  assert.deepEqual(x.pools.slice(1),before.pools.slice(1));
 }
});

test('stored manure: nonfinite or undefined cells fail the document validation before interpretation',()=>{
 for(const h of [undefined,NaN,Infinity,-Infinity]){
  const d=manureDryMatterDemo();d.tables.MAN[0].HumificationCoeff=h;
  assert.throws(()=>run(d),{code:'table-reference-or-type'});
 }
});

test('stored manure: field confirmation is separate and output fingerprint is input-bound',async()=>{
 const d=manureDryMatterDemo(),a=claim(d);
 const dm={checked:new Set(['dm-units','dm-composition','dm-soil','dm-digest','dm-to-1','dm-blank-1']),area:'2.25'};
 const sites=new Set(['site-annual','site-pools']),state={checked:new Set(['storage-coverage'])};
 assert(!storageReady(state));
 await assert.rejects(calculateStorage(d,a.intake,sites,dm,state),{code:'storage-review'});
 state.checked.add('storage-rates');assert(storageReady(state));
 const partial=await calculateStorage(d,a.intake,sites,dm,state);
 assert(partial.pools.every(p=>p.CLossField===null));
 state.checked.add('storage-field');
 const all=await calculateStorage(d,a.intake,sites,dm,state);
 assert(all.pools.every(p=>p.CLossField>0));assert.notEqual(all.inputDigest,partial.inputDigest);
 assert.match(all.inputDigest,/^[0-9a-f]{64}$/);
 d.tables.MAN[0].Name='<script>not a label</script>';
 const update=await calculateStorage(d,a.intake,sites,dm,state);
 assert.notEqual(update.inputDigest,all.inputDigest);
 const ui={t:(z,e)=>e,n:String,esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;')};
 const html=renderStoragePanel({...state,report:update},d,ui);
 assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));
 assert(html.includes('C lost in the field')&&html.includes('not carbon dioxide'));
 assert(html.includes('not a field dose')&&html.includes('whole-farm OwnManure'));
 assert.equal((html.match(/data-storage-row=/g)||[]).length,3);
});
