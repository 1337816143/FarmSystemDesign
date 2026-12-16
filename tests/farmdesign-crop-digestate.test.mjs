import test from 'node:test';
import assert from 'node:assert/strict';
import {cropDigestateDemo} from '../farmdesign-feed/crop-digestate-demo.mjs';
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
import {evaluateManureStorage as storePools,MANURE_STORAGE_SCHEMA} from '../farmdesign-nutrients/engines/manure-storage.js';
import {evaluateCropDigestate as calc,DIGESTATE_SCOPE,DIGESTATE_UNITS,DIGESTATE_SCHEMA} from '../farmdesign-nutrients/engines/crop-digestate.js';

import {calculateStorage} from '../farmdesign-feed/manure-storage-panel.js';
import {digestateReady,calculateDigestate,renderDigestatePanel} from '../farmdesign-feed/crop-digestate-panel.js';

const review=d=>({schema:MANURE_STORAGE_SCHEMA,farmId:d.farmId,storageReviewed:true,fieldReviewed:true,
 rateBasis:'fraction-for-whole-storage-period'});
const notice=d=>({schema:DIGESTATE_SCHEMA,farmId:d.farmId,assignment:'all-crop-digestate-to-soil',
 household:'no-household-return',productsReviewed:true,fixedWithoutArea:[],noDegradation:[],
 dormantWeights:[],activeProducts:[2]});
const run=(d,changes={})=>calc(d,claim(d),review(d),{...notice(d),...changes});
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=1e-10,x+' != '+y);

test('crop digestate: annual formula, separate field loss and counted hectares',()=>{
 const d=cropDigestateDemo(),copy=structuredClone(d),x=run(d);
 assert.deepEqual(d,copy);assert.equal(x.areaHa,2.25);assert.equal(x.cropCount,1);
 assert.equal(x.scope,DIGESTATE_SCOPE);assert.equal(x.unit,DIGESTATE_UNITS);
 for(const k of ['searchEligible','native','nativeParity'])assert.equal(x[k],false);
 for(const k of ['N','P','K','GHG','ApplicationRate','CarbonBalance'])assert.equal(x.ownManure[k],undefined);
 const values={DM:79.75,OM:45,C:20.25,CarbonLossField:14.175};
 for(const [k,v] of Object.entries(values))close(x.digestate[k],v);
 const dm=256.704+(64/3)*.7+(64*4/15)*.94;
 const expected={DM:dm+79.75,OM:dm*.92+45,C:dm*.46+6.075};
 for(const [k,v] of Object.entries(expected)){close(x.ownManure[k],v);close(x.perHa[k],v/2.25);}
 // These alternative accounting conventions are not interchangeable.
 assert.notEqual(x.digestate.DM,100-45);
 assert.notEqual(x.ownManure.C,dm*.46+20.25);
});

test('fixed kilograms and full-self-supply weights have different denominators',()=>{
 const d=cropDigestateDemo(),p=d.tables.PRD[1];
 Object.assign(p,{FullSelfSupply:true,ToEnergyProduction:4,ToHomeUse:6});
 const x=run(d);
 close(x.digestate.DM,31.9);close(x.digestate.OM,18);close(x.digestate.C,8.1);
 p.ToHomeUse=16;close(run(d).digestate.DM,15.95);
 p.FullSelfSupply=false;close(run(d).digestate.DM,3.19);
 p.FreshYield*=4;close(run(d).digestate.DM,3.19);
});

test('zero-area fixed streams and dormant weights require separate exact confirmations',()=>{
 const d=cropDigestateDemo(),t=d.tables;
 t.CRP.push({...t.CRP[0],CrpID:3,Name:'External activity'});
 t.PRD.push({...t.PRD[1],PrdID:3,CrpID:3,DegradationRateEP:0});
 const c={activeProducts:[2,3],fixedWithoutArea:[3],noDegradation:[3]};
 for(const other of [{activeProducts:[2]},{noDegradation:[]},{fixedWithoutArea:[]},{fixedWithoutArea:[3,3]}])
  assert.throws(()=>run(d,{...c,...other}),{code:'digestate-product-coverage'});
 const x=run(d,c);close(x.digestate.DM,179.75);close(x.digestate.C,60.75);close(x.digestate.OM,135);
 t.PRD[2].DegradationRateEP=.25;
 const y=run(d,{...c,noDegradation:[]});close(y.digestate.C,50.625);
 t.PRD[2].FullSelfSupply=true;
 assert.throws(()=>run(d),{code:'digestate-product-coverage'});
 const z=run(d,{dormantWeights:[3]});
 close(z.digestate.C,20.25);assert.equal(z.cropCount,1);
 t.PRD[1].ToEnergyProduction=0;
 assert.throws(()=>run(d,{activeProducts:[],dormantWeights:[3]}),{code:'digestate-inactive-only'});
});

test('complete zero crop destination: no artificial mass; unresolved entries do not default to zero',()=>{
 const d=cropDigestateDemo(),p=d.tables.PRD[1];p.ToEnergyProduction=0;
 const z=run(d,{activeProducts:[]});assert.equal(z.cropCount,0);
 for(const v of Object.values(z.digestate))assert.equal(v,0);
 const s=storePools(d,claim(d),review(d));
 for(const k of ['DM','OM','C'])close(z.ownManure[k],s.pools.reduce((a,p)=>a+p[k],0));
 for(const v of [null,undefined,'0',-1,NaN]){p.ToEnergyProduction=v;assert.throws(()=>run(d,{activeProducts:[]}));}
});

test('crop and ordinary manure carbon losses differ: no texture scaling on the crop residual and no second field debit',()=>{
 const d=cropDigestateDemo(),x=run(d);
 const a=storePools(d,claim(d),review(d));
 d.tables.ENV[0].TextureFactor=.8;
 const b=storePools(d,claim(d),review(d));
 assert.notEqual(a.pools[0].CLossField,b.pools[0].CLossField);
 assert.deepEqual(x,run(d));
 assert.deepEqual(x,calc(d,claim(d),{...review(d),fieldReviewed:false},notice(d)));
 d.tables.MAN[0].DegradationRateOxic=.27;
 const y=run(d);assert.deepEqual(y.digestate,x.digestate);
 for(const k of ['DM','OM','C'])assert(y.ownManure[k]<x.ownManure[k]);
});

test('digestate rejects incomplete, stale, mixed and injected declarations and unreconciled area',()=>{
 const d=cropDigestateDemo();
 for(const c of [{schema:''},{farmId:7},{productsReviewed:false},{household:'recover'},
  {assignment:'export'},{ownManure:{DM:17}},{activeProducts:[2,2]},{dormantWeights:null}])
  assert.throws(()=>run(d,c));
 const a=claim(d);a.animal.areaHa=1;
 assert.throws(()=>calc(d,a,review(d),notice(d)));
 assert.throws(()=>calc(d,claim(d),{...review(d),storageReviewed:false},notice(d)));
});

test('digestate rejects unobserved routes, chemistry, external ledgers and household configurations',()=>{
 for(const mutate of [
  d=>d.tables.HMR[0]._Number=2,d=>delete d.tables.HHD[0].FrmID,d=>d.tables.HMR[0].FrmID=42,
  d=>d.tables.PRD[1].ToBurning=1,d=>d.tables.MAN[0].FractionToBiogas=.1,d=>d.tables.CMR.push({}),
  d=>d.tables.FRM[0].DigestateHumifCoeff=.301,d=>d.tables.FRM[0].DigestateHumifCoeff=null,
  d=>d.runtimeOptions.networkMetrics='Other',d=>d.auxiliaryTables={addon:[]},d=>d.extraFlow=2,
  d=>d.tables.PRD[1].AshContent=0,d=>d.tables.PRD[1].AshContent=100,d=>d.tables.PRD[1].DegradationRateEP=0,
  d=>d.tables.PRD[1].DegradationRateEP=1,d=>d.tables.PRD[1].DegradationRateEP=null,
  d=>d.tables.PRD[1].DegradationRateEP=1e-28,d=>d.tables.PRD[1].ToEnergyProduction=1e19
 ]){
  const d=cropDigestateDemo();mutate(d);assert.throws(()=>run(d),String(mutate));
 }
});

test('ordering has no meaning; a change to a residue actually propagates to the annual and per-ha rows',()=>{
 const d=cropDigestateDemo(),a=run(d);
 for(const key of ['PRD','RCR','CRP','MAN'])d.tables[key].reverse();
 const b=run(d);for(const k of ['DM','OM','C'])close(a.ownManure[k],b.ownManure[k]);
 d.tables.PRD[0].ToEnergyProduction*=2;
 const c=run(d);for(const k of ['DM','OM','C']){
  close(c.digestate[k],2*a.digestate[k]);
  close(c.ownManure[k]-a.ownManure[k],a.digestate[k]*(k==='C'?.3:1));
  close(c.perHa[k]-a.perHa[k],(c.ownManure[k]-a.ownManure[k])/2.25);
 }
});

test('digestate UI: both reviews required, fresh upstream fingerprint and source labels escaped',async()=>{
 const d=cropDigestateDemo(),a=claim(d);
 const dm={checked:new Set(['dm-units','dm-composition','dm-soil','dm-digest','dm-to-1','dm-blank-1']),area:'2.25'};
 const sites=new Set(['site-annual','site-pools']),stored={checked:new Set(['storage-rates','storage-coverage'])};
 const state={checked:new Set(['digestate-products'])};
 const calculate=()=>calculateDigestate(d,a.intake,sites,dm,stored,state);
 assert(!digestateReady(state));await assert.rejects(calculate(),{code:'digestate-review'});
 d.tables.PRD[1].Name='<script>untrusted label</script>';
 stored.report=await calculateStorage(d,a.intake,sites,dm,stored);
 await assert.rejects(calculate(),{code:'digestate-review'});
 state.checked.add('digestate-soil');assert(digestateReady(state));
 const r=await calculate();
 assert.match(r.inputDigest,/^[0-9a-f]{64}$/);assert.notEqual(r.inputDigest,stored.report.inputDigest);
 const ui={t:(z,e)=>e,n:String,esc:s=>String(s).replaceAll('<','&lt;').replaceAll('>','&gt;')};
 const html=renderDigestatePanel({...state,report:r},d,ui);
 assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));
 assert.equal((html.match(/data-digestate-row=/g)||[]).length,5);
 assert(html.includes('stored manure C + digestate C')&&html.includes('kg C/year')&&html.includes('kg/ha/year'));
 d.tables.PRD[1].ToEnergyProduction=96;
 await assert.rejects(calculate(),{code:'digestate-upstream'});
 stored.report=await calculateStorage(d,a.intake,sites,dm,stored);
 const changed=await calculate();assert.notEqual(changed.inputDigest,r.inputDigest);
 close(changed.digestate.DM,.96*r.digestate.DM);
});

test('equivalent recomputation excludes stale reports and saved values',()=>{
 const d=cropDigestateDemo(),baseline=run(d);
 d.optimization={variables:[],displayVariables:[],indicators:[{Original:9e13}]};
 assert.deepEqual(run(d),baseline);
 d.latestReport={OwnManure:{OM:12345}};
 assert.throws(()=>run(d),{code:'digestate-boundary'});
 delete d.latestReport;
 d.provenance.version='4.21.5.0';
 // Deliberately stale version must never admit a 4.21.7 calculation.
 assert.throws(()=>run(d));
});
