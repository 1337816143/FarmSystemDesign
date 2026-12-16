import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {feedDemo,mixedFeedDemo} from '../farmdesign-feed/demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {FEED_ENERGY_SCHEMA,FEED_ENERGY_UNITS} from '../src/farmdesign/annual-feed-energy.js';
import {evaluateAnnualFeedSelfSupply,FEED_SELF_SCHEMA,FEED_SELF_UNITS} from '../src/farmdesign/annual-feed-self-supply.js';
import {calculateSelfSupply,renderSelfPanel,selfSupplyCsv} from '../farmdesign-feed/self-supply-panel.js';

const claims=d=>structuredClone([{
 schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
 tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),certifiedNoProductCropIds:[2]
},{
 schema:FEED_ENERGY_SCHEMA,energyAndProteinReviewed:true,units:FEED_ENERGY_UNITS,
 certifiedBlankFeedSystems:{ANM:[],APR:[],PRD:[1]},dutchMilkProfileReviewed:false
},{schema:FEED_SELF_SCHEMA,farmId:d.farmId,units:FEED_SELF_UNITS,allUsesReviewed:true}]);
const run=(d,c=claims(d))=>evaluateAnnualFeedSelfSupply(d,...c);
const close=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-10,a+' != '+b);
const four=['EDM','STR','TDN','CP'];
test('feed self-supply: mixed sources, dry/fresh bases, pre-loss shares, period and annual weights',()=>{
 const d=mixedFeedDemo(),before=structuredClone(d);
 const result=run(d);
 assert.deepEqual(d,before);
 for(const k of ['searchEligible','native','nativeParity'])assert.equal(result[k],false);
 assert.equal(result.farmId,d.farmId);
 assert.deepEqual(result.periods.map(r=>r.period),['GrazingPeriod','NonGrazingPeriod']);
 const [crop,supplement,milk]=result.products;
 assert.deepEqual([crop.production,crop.assigned,crop.ownFraction],[1000,2000,.5]);
 assert.deepEqual([supplement.production,supplement.assigned,supplement.ownFraction],[0,100,0]);
 assert.deepEqual([milk.production,milk.assigned,milk.productionToUse,milk.ownFraction],[1460,80,18.25,1]);
 assert.deepEqual([crop.unit,milk.unit],['kg DM/year','kg fresh/year']);
 assert.deepEqual([crop.uses.ToAnimalsGrazPer,crop.uses.ToAnimalsNonGraz],[375,125]);
 assert.deepEqual([milk.supply[0].EDM,milk.supply[0].STR,milk.supply[0].TDN,milk.supply[0].CP],[20,0,.56,2.16]);
 // The second crop is entirely purchased, only used in the non-grazing period.
 const expected=[
  [[140,260],[75,150],[2.36,4.16],[17.16,32.16]],
  [[40,180],[25,150],[.6,2.8],[5,30]],
  [[180,440],[100,300],[2.96,6.96],[22.16,62.16]]
 ];
 for(const [i,row] of [...result.periods,result.annual].entries()){
  assert.deepEqual(Object.keys(row.indicators),four);
  for(const [j,k] of four.entries()){
   const v=row.indicators[k],[own,total]=expected[i][j];
   close(v.own,own);close(v.available,total);close(v.percent,100*own/total);assert.equal(v.status,'calculated');
  }
 }
 assert.notEqual(result.annual.indicators.EDM.percent,result.periods.reduce((s,r)=>s+r.indicators.EDM.percent,0)/2);
});
test('each supported non-feed allocation changes the annual crop source share, never the offered feed',()=>{
 for(const k of ['ToSoil','ToBedding','ToHomeUse','ToEnergyProduction']){
  const d=mixedFeedDemo(),p=d.tables.PRD[0];
  p.ToSoil=0;p[k]=750;
  const r=run(d);
  close(r.products[0].ownFraction,.8);
  close(r.annual.indicators.EDM.available,440);close(r.annual.indicators.EDM.own,276);
 }
 const d=mixedFeedDemo(),t=d.tables;
 t.ROT.push({...t.ROT[0],RotID:2});
 t.RCR.push({...t.RCR[0],RcrID:3,RotID:2,Area:1});
 close(run(d).products[0].ownFraction,.75);
 t.PRD.reverse();
 close(run(d).annual.indicators.EDM.own,260);
});
test('relative allocations use all destinations; unused output is neither feed nor 100% usable self-supply',()=>{
 const d=feedDemo(),p=d.tables.PRD[0];
 Object.assign(p,{ToAnimals:4,ToSoil:3,ToBedding:1,ToHomeUse:1,ToEnergyProduction:1});
 const a=run(d).products[0];
 assert.equal(a.assigned,1000);assert.equal(a.ownFraction,1);
 assert.deepEqual(a.uses,{ToAnimalsGrazPer:300,ToAnimalsNonGraz:100,ToSoil:300,ToBedding:100,ToHomeUse:100,ToEnergyProduction:100,ToBurning:0,ToFireWood:0});
 for(const k of ['ToAnimals','ToSoil','ToBedding','ToHomeUse','ToEnergyProduction'])p[k]=0;
 const c=claims(d);c[1].certifiedBlankFeedSystems.PRD=[];
 const r=run(d,c);
 assert.deepEqual([r.products[0].production,r.products[0].assigned,r.products[0].productionToUse,r.products[0].ownFraction],[1000,0,1,null]);
 assert.equal(r.annual.indicators.EDM.available,20);
 assert.equal(r.annual.indicators.STR.status,'no-supply');
 assert.equal(r.annual.indicators.STR.percent,null);
});
test('withholds empty periods, signed cancellation, nonphysical structure ratios and scope-free quantities',()=>{
 const d=mixedFeedDemo();
 for(const p of [...d.tables.PRD,...d.tables.APR])p.FractionNonGrazPeriod=0;
 const r=run(d);
 for(const k of four){
  const v=r.periods[1].indicators[k];
  assert.deepEqual([v.status,v.own,v.available,v.percent],['no-supply',0,0,null]);
  assert.deepEqual(r.annual.indicators[k],r.periods[0].indicators[k]);
 }
 for(const negative of [-2,-1.9999999999999,-1.5]){
  d.tables.PRD[1].StructureValue=negative;
  const v=run(d).annual.indicators.STR;
  assert.equal(v.status,'signed-or-cancelled');assert.equal(v.percent,null);
 }
 const base=run(feedDemo());assert.equal(base.annual.indicators.STR.percent,null);
 assert.equal(base.annual.indicators.STR.available,-80);
 for(const k of ['DM','DMD','DVE','ME'])assert.equal(k in r.annual.indicators,false);
});
test('confirmed source combination selects the display units, not the names of numeric slots',()=>{
 for(const [i,e,u,p,en,pr] of [
  ['DMI','ME','MJ','CP','GJ/year','kg CP/year'],
  ['DMI','ME','MCal','CP','1,000 Mcal/year','kg CP/year'],
  ['SV','TDN','g/kg','CP','kg TDN/year','kg CP/year'],
  ['SV','NE','VEM','DVE','kVEM/year','kg DVE/year']
 ]){
  const d=mixedFeedDemo(),t=d.tables,c=claims(d);
  Object.assign(t.FRM[0],{IntakeSystem:i,EnergySystem:e,EnergyUnit:u,ProteinSystem:p});
  const system=i+'; '+e+' ('+u+'); '+p+'; DMD auto';
  for(const row of [t.ANM[0],t.APR[0],t.PRD[1]])row.FeedEvaluationSystem=system;
  if(p==='DVE'){
   Object.assign(t.APR[0],{FatContent:4,ProteinContent:3,EnergyRequirement:0,ProteinRequirement:0});
   assert.throws(()=>run(d,c),{code:'limited-dutch-profile-unconfirmed'});
   c[1].dutchMilkProfileReviewed=true;
  }
  const result=run(d,c);
  for(const {indicators} of [...result.periods,result.annual]){
   assert.equal(indicators.EDM.unit,'kg EDM/year');assert.equal(indicators.STR.unit,'kg STR/year');
   assert.equal(indicators.TDN.unit,en);assert.equal(indicators.CP.unit,pr);
  }
 }
});
test('upstream confirmations, genuine animal-product validation and explicit use approval remain mandatory',()=>{
 const d=mixedFeedDemo(),[intake,energy,self]=claims(d);
 d.modules={FeedSelfSupply:{SelfSupplyTotal:{EDM:99}}};d.selfDeclaration=self;
 assert.throws(()=>evaluateAnnualFeedSelfSupply(d,intake,energy),{code:'self-supply-unconfirmed'});
 close(run(d).annual.indicators.EDM.percent,100*180/440);
 for(const [change,code] of [
  [c=>c[2].allUsesReviewed=false,'self-supply-unconfirmed'],
  [c=>c[2].farmId++,'self-supply-unconfirmed'],
  [c=>c[2].units.fixedUses='kg DM','self-supply-units'],
  [c=>c[2].units.unchecked=true,'self-supply-units'],
  [c=>c[0].sourceComplete=false,'feed-coverage-unconfirmed'],
  [c=>c[0].periodsReviewed=false,'feed-coverage-unconfirmed'],
  [c=>c[0].tableCounts.PRD--,'missing-rows-PRD'],
  [c=>c[0].certifiedNoProductCropIds=[],'feed-no-crop-product-coverage'],
  [c=>c[1].energyAndProteinReviewed=false,'feed-energy-units-unconfirmed'],
  [c=>c[1].certifiedBlankFeedSystems.PRD=[],'feed-system-rows-unconfirmed']
 ]){
  const c=claims(d);change(c);assert.throws(()=>run(d,c),{code});
 }
});
test('refuses incomplete, nonnative, outside-period, zero-only and unverified uses',()=>{
 for(const [change,code] of [
  [(t,d)=>d.provenance.version='4.21.5.0','document-version-mode'],
  [(t,d)=>d.runtimeOptions.networkMetrics='Both','document-version-mode'],
  [t=>t.FRM[0].CalculateDMD=false,'self-supply-feed-profile'],
  [t=>t.FRM[0].EnergyUnit='kJ','feed-energy-system-unverified'],
  [t=>t.PRD[1].FeedEvaluationSystem='different','conflicting-feed-evaluation-system'],
  [t=>t.PRD[0].ToBurning=1,'self-supply-fuel-unverified'],
  [t=>t.PRD[0].ToFireWood=1,'self-supply-fuel-unverified'],
  [t=>t.PRD[1].PrdID=100000,'self-supply-product-namespace'],
  [t=>t.PRD[1].FrmID++,'mixed-farm'],
  [t=>t.APR[0].ToHomeUse=1,'self-supply-animal-use-unverified'],
  [t=>t.APR[0].MarketableProportion=.001,'self-supply-animal-use-unverified'],
  [t=>t.APR[0].FullSelfSupply=true,'unverified-animal-full-self-supply'],
  [t=>t.ANM[0].LengthGrazingPeriod=0,'self-supply-inactive-period'],
  [t=>t.ANM[0].LengthGrazingPeriod=365,'self-supply-inactive-period'],
  [t=>t.ANM[0].LengthGrazingPeriod=100.5,'fractional-grazing-days-unverified'],
  [t=>t.ANM[0].OffFarmString='1@'+'0@'.repeat(22)+'0','off-farm-or-unverified-periods']
 ]){
  const d=mixedFeedDemo();change(d.tables,d);assert.throws(()=>run(d),{code});
 }
 for(const change of [
  t=>delete t.APR[0].ToHomeUse,t=>delete t.PRD[0].ToEnergyProduction,t=>delete t.PRD[1].FeedLoss,
  t=>t.APR[0].MarketableProportion=2,t=>t.PRD[1].ToAnimals=-1,t=>t.PRD[0].FreshYield=Number.MAX_VALUE,
  t=>t.RCR[0].Area=Number.NaN,t=>t.PRD[0].FractionNonGrazPeriod=1.01,
  t=>t.PRD[0].DMContent=0,t=>t.PRD[0].ToOther=1,t=>t.APR[0].AnmID=0,
  t=>t.PRD[0].PrdID=t.PRD[1].PrdID,t=>t.APR[0].DMContent=null
 ]){
  const d=mixedFeedDemo();change(d.tables);assert.throws(()=>run(d));
 }
});
test('UI uses an explicit declaration, current input digest and separately cached local assets',async()=>{
 const d=mixedFeedDemo(),[i,e]=claims(d);
 await assert.rejects(()=>calculateSelfSupply(d,i,e,false),{code:'self-supply-unconfirmed'});
 const a=await calculateSelfSupply(d,i,e,true);
 assert.match(a.inputDigest,/^[a-f0-9]{64}$/);
 d.tables.PRD[0].ToSoil=2500;
 const b=await calculateSelfSupply(d,i,e,true);
 assert.notEqual(a.inputDigest,b.inputDigest);assert.notEqual(a.annual.indicators.CP.percent,b.annual.indicators.CP.percent);
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 for(const name of ['src/farmdesign/annual-feed-self-supply.js','farmdesign-feed/self-supply-panel.js','docs/FARMDESIGN_ANNUAL_FEED_SELF_SUPPLY.md']){
  assert.ok(sw.includes("'./"+name+"'"));assert.ok(readFileSync(new URL('../'+name,import.meta.url)).length>0);
 }
 assert.equal(renderSelfPanel({},null,null,{}),'');
});

test('bilingual CSV keeps units and scoped results, without releasing input or computing again',()=>{
 const result=run(mixedFeedDemo());
 result.privateInput='=WEBSERVICE("secret")';
 const csv=selfSupplyCsv(result);
 assert.ok(csv.startsWith('\uFEFF'));
 const lines=csv.split('\r\n');
 assert.equal(lines.length,13);
 assert.match(lines[1],/"全年 \/ Year","EDM","采食量指标 \/ Intake","kg EDM\/year","180","440"/);
 assert.deepEqual(lines.slice(1).map(s=>s.split('","')[0].slice(1)),
  [...Array(4).fill('全年 / Year'),...Array(4).fill('放牧期 / Grazing'),...Array(4).fill('非放牧期 / Non-grazing')]);
 assert.doesNotMatch(csv,/private|secret|farmId|products|FarmSystemDesign/);
 assert.ok(lines.some(s=>s.includes('"1,000 Mcal/year"')||s.includes('"GJ/year"')||s.includes('"kVEM/year"')||s.includes('"kg TDN/year"')));
});
test('CSV leaves undefined shares empty and denies unsupported injected fields',()=>{
 const result=run(mixedFeedDemo());
 const g=result.periods[0].indicators.STR;
 Object.assign(g,{percent:null,status:'signed-or-cancelled',own:-1,available:0});
 assert.match(selfSupplyCsv(result),/"-1","0","","有符号供给或相抵 \/ Signed or cancelled supply"/);
 Object.assign(g,{percent:null,status:'no-supply',own:0,available:0});
 assert.match(selfSupplyCsv(result),/"0","0","","无供给 \/ No supply"/);
 for(const invalidate of [x=>x.periods.pop(),x=>x.periods[0].period='=HYPERLINK("no")',x=>x.annual.indicators.CP.unit='   =no',
  x=>x.annual.indicators.CP.status='constructor',x=>x.annual.indicators.CP.own='=no',x=>x.annual.indicators.CP.percent=Infinity]){
  const copy=structuredClone(result);invalidate(copy);
  assert.throws(()=>selfSupplyCsv(copy),/Invalid feed self-supply/);
 }
});
