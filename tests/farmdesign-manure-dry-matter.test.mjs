import test from 'node:test';
import assert from 'node:assert/strict';
import {manureDryMatterDemo} from '../farmdesign-feed/manure-dry-matter-demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {SITE_SCHEMA,SITE_UNITS} from '../src/farmdesign/annual-manure-sites.js';
import {ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS} from '../farmdesign-nutrients/engines/animal-product-flows.js';
import {evaluateManureDryMatter,MANURE_DM_SCHEMA,MANURE_DM_SCOPE,MANURE_DM_UNIT} from '../farmdesign-nutrients/engines/manure-dry-matter.js';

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
const run=(d,c=claim(d))=>evaluateManureDryMatter(d,c);
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=1e-10,x+' != '+y);
function rejects(mutate,code){
 const d=manureDryMatterDemo();mutate(d.tables,d);
 assert.throws(()=>run(d),code?{code}:undefined);
}
test('dry matter: one crop, two herds, two stable types and separate bedding destination',()=>{
 const d=manureDryMatterDemo(),copy=structuredClone(d),c=claim(d),r=run(d,c);
 // 1,000 kg produced; weights 1:.5:1 for feed, bedding and soil.
 // 400 feed - 80 lost = 320; digestibility 12/15 so 64 go to excreta.
 // 200 direct + 80 lost = 280 bedding, not a second intake deduction.
 assert.deepEqual(r.trace,{cropBeddingDM:200,cropFeedLossDM:80});
 close(r.total.AmountProduced,64);close(r.total.AmountBedding,280);close(r.total.ToSoil,344);
 assert.deepEqual(r.pools.map(v=>[v.manureId,v.site,v.beddingShare]),[[1,'S',1],[2,'P',0],[4,'S',0]]);
 for(const [i,v] of r.pools.entries()){
  const share=[.4,1/3,4/15][i],bed=i===0?280:0;
  close(v.share,share);close(v.AmountProduced,64*share);
  close(v.AmountBedding,bed);close(v.ToSoil,64*share+bed);
 }
 assert.equal(r.unit,'kg DM/year');assert.equal(r.scope,MANURE_DM_SCOPE);
 for(const k of ['native','nativeParity','searchEligible'])assert.equal(r[k],false);
 for(const k of ['AvailableForSoil','Applied','AmountSold','CheckSum','ToExport','N','P','K','optimizer']){
  assert(!Object.hasOwn(r.total,k)&&!r.pools.some(p=>Object.hasOwn(p,k)));
 }
 assert.deepEqual(d,copy);assert.deepEqual(c,claim(d));
});
test('dry matter: IDs, not array order, control the bedding location',()=>{
 const d=manureDryMatterDemo(),before=run(d),old=claim(d);
 d.tables.MAN.reverse();d.tables.ANM.reverse();
 assert.deepEqual(run(d).pools,before.pools.slice().reverse());
 d.tables.MAN.forEach(r=>r.FractionBeddingMaterial=Number(r.ManID===4));
 assert.throws(()=>run(d,old),{code:'manure-dm-bedding-review'});
 const after=run(d);assert.deepEqual(after.total,before.total);
 for(const cur of after.pools){
  const prev=before.pools.find(x=>x.manureId===cur.manureId);
  close(cur.AmountProduced,prev.AmountProduced);close(cur.AmountBedding,cur.manureId===4?280:0);
 }
});
test('dry matter: losses can enter a yard with no excretion weight',()=>{
 const d=manureDryMatterDemo(),{MAN,PRD}=d.tables;
 MAN[0].ProducedAtSite='Y';MAN[0].ProportionAtSite=1;MAN[2].ProportionAtSite=1;
 PRD[0].ToBedding=0;
 for(const row of MAN)row.FullSelfSupply=true;
 const r=run(d);
 // 500 feed, 100 lost; 400 *.2 excreted, none of it assigned to the yard.
 close(r.total.AmountProduced,80);close(r.total.ToSoil,180);
 const yard=r.pools.find(p=>p.site==='Y');assert.equal(yard.share,0);
 assert.equal(yard.AmountProduced,0);assert.equal(yard.AmountBedding,100);assert.equal(yard.ToSoil,100);
 d.tables.ANM[0].Whereabouts='6570|1460|730|0';
 assert.throws(()=>run(d),{code:'manure-dm-recipient'});
});
test('dry matter: ordinary annual kg do not scale with crop production; zero bedding remains zero',()=>{
 const d=manureDryMatterDemo(),p=d.tables.PRD[0];
 Object.assign(p,{FullSelfSupply:false,ToAnimals:125,ToBedding:0,FeedLoss:0,ToSoil:4});
 const r=run(d);close(r.total.AmountProduced,25);close(r.total.ToSoil,25);assert.equal(r.total.AmountBedding,0);
 p.FreshYield=1500;assert.deepEqual(run(d),r);
 p.ToBedding=10;p.FeedLoss=20;
 const x=run(d);close(x.total.AmountProduced,20);close(x.total.AmountBedding,35);close(x.total.ToSoil,55);
});
test('dry matter: declaration, location, crop ledger and digestion cover the same confirmed input',()=>{
 const d=manureDryMatterDemo();
 for(const mutate of [
  c=>delete c.schema,c=>c.farmId++,c=>c.units='kg fresh/year',c=>c.beddingManureId=4,
  c=>c.beddingAndFeedLossReviewed=false,c=>c.allToSoilReviewed=false,c=>delete c.site,
  c=>c.site.farmId++,c=>c.site.annualHoursReviewed=false,c=>c.site.poolSharesReviewed=false,
  c=>c.intake.tableCounts.MAN--,c=>c.animal.tableCounts.APR--,c=>c.animal.areaHa=3,
  c=>c.animal.nonProductActivityIds=[],c=>c.animal.units.dryMatter='fraction',
  c=>delete c.animal.digestion,c=>c.animal.digestion.confirmed=false,c=>c.animal.digestion.blankIds=[],
  c=>c.animal.digestion.basis='DMI; ME (MCal); CP; DMD auto',c=>c.animal.digestion.zeroIds=[1]
 ]){
  const c=claim(d);mutate(c);assert.throws(()=>run(d,c));
 }
 const baseline=run(d);d.provenance.claims=claim(d);d.provenance.AmountProduced=456;
 assert.throws(()=>evaluateManureDryMatter(d,{}));assert.deepEqual(run(d),baseline);
});
test('dry matter: unsupported destinations, missing or split bedding, external routes and invalid profile fail closed',()=>{
 for(const value of [undefined,NaN,Infinity,-1,.9,'1',true,null,2]){
  rejects(t=>t.MAN[0].FractionBeddingMaterial=value);
 }
 rejects(t=>t.MAN[0].FractionBeddingMaterial=0,'manure-dm-bedding-share');
 rejects(t=>t.MAN[2].FractionBeddingMaterial=1,'manure-dm-bedding-share');
 rejects(t=>t.MAN[0].FractionBeddingMaterial=t.MAN[2].FractionBeddingMaterial=.5,'manure-dm-bedding-share');
 rejects(t=>{t.MAN[0].FractionBeddingMaterial=0;t.MAN[1].FractionBeddingMaterial=1;},'manure-dm-bedding-site');
 rejects(t=>t.MAN[1].FullSelfSupply=true,'manure-dm-mixed-mode');
 rejects(t=>t.PRD[0].FeedLoss=0,'manure-dm-direct-only');
 for(const mutate of [
  t=>t.MAN[0].FrmID++,t=>t.MAN[0].ManID=t.MAN[1].ManID,t=>t.MAN[0].FractionToBiogas=.01,
  t=>t.MAN[0].FractionToFirewood=1,t=>t.MAN[0].FractionToSoil=.5,t=>t.MAN[0].ProportionAtSite=.25,
  t=>t.ANM[0].Whereabouts='7299|1460|0|1',t=>t.FRM[0].CalculateDMD=false,
  t=>t.PRD[0].FeedLoss=100,t=>t.PRD[0].VEM=NaN,t=>t.PRD[0].ToBedding=-1,
  t=>t.PRD[0].FreshYield=Number.MAX_VALUE,t=>t.APR[0].ToAnimals=20,
  (t,d)=>d.provenance.version='4.21.5.0',(t,d)=>d.runtimeOptions.networkMetrics='Simple'
 ])rejects(mutate);
});
test('dry matter: re-fed milk contributes its full dry mass only on a supported profile',()=>{
 const d=manureDryMatterDemo(),t=d.tables;
 Object.assign(t.FRM[0],{IntakeSystem:'SV',EnergySystem:'NE',EnergyUnit:'VEM',ProteinSystem:'DVE'});
 const basis='SV; NE (VEM); DVE; DMD auto';
 for(const a of t.ANM)a.FeedEvaluationSystem=basis;
 Object.assign(t.APR[0],{ToAnimals:5,FeedEvaluationSystem:basis,VEM:740});
 t.PRD[0].VEM=571.5;
 const c=claim(d);c.animal.digestion.basis=basis;
 // 320 kg crop feed * (1 - (571.5 + 210)/1563) + 5 kg milk * .25.
 close(run(d,c).total.AmountProduced,161.25);
 t.APR[0].ToAnimals=0;close(run(d,c).total.AmountProduced,160);
 t.APR[0].ToAnimals=5;t.APR[0].ProductType='Unclassified';
 assert.throws(()=>run(d,c));
});
test('dry matter: a declared zero energy entry differs from an omitted value',()=>{
 const d=manureDryMatterDemo();d.tables.PRD[0].VEM=0;
 assert.throws(()=>run(d),{code:'manure-dm-excretion'});
 const c=claim(d);c.animal.digestion.zeroIds=[1];
 close(run(d,c).total.AmountProduced,320);
 delete d.tables.PRD[0].VEM;assert.throws(()=>run(d,c));
});
test('dry matter: panel confirmations, safe names and fingerprint invalidation',async()=>{
 const {dryMatterReady,calculateDryMatter,renderDryMatterPanel}=await import('../farmdesign-feed/manure-dry-matter-panel.js');
 const d=manureDryMatterDemo(),c=claim(d),siteChecked=new Set(['site-annual','site-pools']);
 const state={checked:new Set(['dm-units','dm-composition','dm-soil','dm-digest','dm-to-1','dm-blank-1']),area:'2.25'};
 const calc=()=>calculateDryMatter(d,c.intake,siteChecked,state);
 for(const key of [...state.checked]){
  state.checked.delete(key);assert(!dryMatterReady(d,state));await assert.rejects(calc,{code:'manure-dm-review'});state.checked.add(key);
 }
 for(const bad of ['',' ','+2.25','2.25ha','2e0','Infinity','0','0.0','0x2','2,25']){
  assert(!dryMatterReady(d,{...state,area:bad}));
 }
 siteChecked.delete('site-pools');await assert.rejects(calc,{code:'manure-site-review'});siteChecked.add('site-pools');
 const r=await calc();assert.match(r.inputDigest,/^[0-9a-f]{64}$/);
 d.tables.MAN[0].Name='<b id=unsafe>Shown only as text</b>';
 const next=await calc();assert.notEqual(next.inputDigest,r.inputDigest);assert.deepEqual(next.total,r.total);
 const html=()=>renderDryMatterPanel({...state,report:next},d,{t:(zh,en)=>en,n:String,esc:x=>String(x).replaceAll('<','&lt;')});
 assert(!html().includes('<b id=unsafe>'));assert(html().includes('&lt;b id=unsafe>'));
 d.tables.MAN[0].FractionBeddingMaterial=.5;
 assert.match(html(),/data-dm-unavailable/);assert(!html().includes('data-dm-results'));
 await assert.rejects(calc);
});
