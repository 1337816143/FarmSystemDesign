import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manureSitesDemo,feedDemo} from '../farmdesign-feed/demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {evaluateAnnualManureSites,SITE_SCHEMA,SITE_UNITS} from '../src/farmdesign/annual-manure-sites.js';
import {calculateSites,renderSitesPanel,siteConfirmationKeys,siteReady} from '../farmdesign-feed/manure-sites-panel.js';

const claims=d=>structuredClone([
 {schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
  tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),certifiedNoProductCropIds:[2]},
 {schema:SITE_SCHEMA,farmId:d.farmId,annualHoursReviewed:true,poolSharesReviewed:true,units:SITE_UNITS,
  zeroWeightIds:d.tables.ANM.filter(a=>a.Weight===0).map(a=>a.AnmID),
  blankSystemIds:d.tables.ANM.filter(a=>a.FeedEvaluationSystem==='').map(a=>a.AnmID)}
]);
const run=(d,c=claims(d))=>evaluateAnnualManureSites(d,...c);
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=1e-11,x+' != '+y);
function rejects(mutator,code){
 const d=manureSitesDemo();mutator(d.tables,d);
 assert.throws(()=>run(d),code?{code}:undefined);
}
test('manure locations: unequal hours, distinct site order and stable split; no physical mass or time claim',()=>{
 const d=manureSitesDemo(),before=structuredClone(d),r=run(d);
 assert.deepEqual(d,before);
 assert.equal(r.annualWeight,70080);assert.deepEqual(r.shares,{P:1/3,Y:1/24,S:5/8});
 assert.deepEqual(r.herds.map(a=>[a.count,a.weight]),[[2,35040],[1,35040]]);
 assert.deepEqual(r.pools.map(a=>[a.site,a.fraction,a.share]),
  [['S',.6,.375],['P',1,1/3],['Y',1,1/24],['S',.4,.25]]);
 for(const k of ['native','nativeParity','searchEligible'])assert.equal(r[k],false);
 for(const k of ['mass','days','DM','OM','N','C','P','K','applied','optimizer'])assert.equal(k in r,false);
 d.tables.ANM.reverse();d.tables.MAN.reverse();
 assert.deepEqual(run(d).shares,r.shares);assert.deepEqual(run(d).pools,r.pools.slice().reverse());
});
test('effective headcounts, live weight, intake factor and annual location hours all matter',()=>{
 const d=manureSitesDemo(),t=d.tables;
 t.ANM[0].AnmNumber=10;t.ANM[0].ReplacementRate=.21;
 t.ANM[1].AnmNumber=80;t.ANM[1].EDMFactor=3;
 t.ARR=[{ArrID:1,AnmID:1,RepID:2}];
 const r=run(d);
 assert.deepEqual(r.herds.map(h=>h.count),[10,2]);
 assert.equal(r.annualWeight,(20+12)*8760);
 close(r.shares.P,(20*1460+12*4380)/(32*8760));
 close(r.shares.Y,(20*730)/(32*8760));
 close(r.shares.S,(20*6570+12*4380)/(32*8760));
 t.ANM[1].AnmNumber=4;
 t.ANM[0].InPastureString=Array(24).fill('0').join('@');
 assert.deepEqual(run(d).shares,r.shares);
 t.ANM[0].ReplacementRate=.25;assert.throws(()=>run(d),{code:'replacement-tie'});
});
test('location shares use one annual record; no speculative activity outside checked hours',()=>{
 for(const where of ['8000|0|0|760','8760|1|0|0','0|0|0|0','8760|0|0','6570|1460.0|730|0',
  '8760|0|0|0 ','8760|-1|1|0','8760|||0','the farm','0|8760|0|0',null]){
  rejects(t=>{t.ANM[0].Whereabouts=where;});
 }
 rejects(t=>{t.ANM[0].OffFarmString=Array(24).fill('1').join('@');},'off-farm-or-unverified-periods');
 rejects(t=>{t.ANM[0].LengthGrazingPeriod=50;},'manure-site-pasture');
 rejects(t=>{t.ANM[1].Weight=0;},'manure-site-factor');
 for(const edm of [0,101,-1,'2',null,NaN,Infinity,Number.MIN_VALUE])rejects(t=>{t.ANM[0].EDMFactor=edm;});
 rejects(t=>{t.ANM[0].Weight=Number.MAX_SAFE_INTEGER;},'manure-site-arithmetic');
 rejects(t=>{for(const h of t.ANM)h.AnmNumber=0;},'manure-site-no-weight');
});
test('pool shares require covered locations with valid fractions; no alternate destination assumed',()=>{
 rejects(t=>{t.MAN=t.MAN.filter(m=>m.ProducedAtSite!=='Y');},'manure-site-missing-pool');
 rejects(t=>{t.MAN[1].ProportionAtSite=.8;},'manure-site-pool-total');
 rejects(t=>{t.MAN[0].ProportionAtSite=.7;},'manure-site-pool-total');
 for(const p of [NaN,Infinity])rejects(t=>{t.MAN[0].ProportionAtSite=p;},'table-reference-or-type');
 for(const p of [0,-1,2,'1',null])rejects(t=>{t.MAN[0].ProportionAtSite=p;},'manure-site-fraction');
 for(const p of ['X','s','S ','toString','__proto__',null])rejects(t=>{t.MAN[0].ProducedAtSite=p;},'manure-site-code');
 for(const [key,v] of [['FractionToBiogas',.01],['FractionToFirewood',1],['FractionToSoil',.7],['FullSelfSupply',0]]){
  rejects(t=>{t.MAN[0][key]=v;},'manure-site-route');
 }
 rejects(t=>t.CMR.push({CmrID:1,CrpID:1,ManID:1,Amount:1}),'manure-site-crop-link');
 for(const i of [0,1,2])rejects(t=>{
  const r=t.MAN[i];r.ProportionAtSite/=2;t.MAN.push({...r,ManID:9});
 },'manure-site-pool-count');
 const d=manureSitesDemo();d.tables.ANM.forEach(a=>{a.Whereabouts='8760|0|0|0';});
 assert.deepEqual(run(d).shares,{P:0,Y:0,S:1});
 d.tables.MAN=d.tables.MAN.filter(m=>m.ProducedAtSite==='S');
 assert.deepEqual(run(d).pools.map(p=>p.share),[.6,.4]);
});
test('individually confirmed zero-weight rows or blank feed settings do not invent a contribution',()=>{
 const d=manureSitesDemo(),t=d.tables,r=run(d);
 t.ANM.push({...t.ANM[0],AnmID:3,Weight:0,EDMFactor:0,FeedEvaluationSystem:''});
 t.ANM[1].FeedEvaluationSystem='';
 const c=claims(d);assert.deepEqual(run(d,c).shares,r.shares);assert.equal(run(d,c).herds[2].weight,0);
 c[1].zeroWeightIds=[];assert.throws(()=>run(d,c),{code:'manure-site-exceptions'});
 const b=claims(d);b[1].blankSystemIds=[2,2];assert.throws(()=>run(d,b),{code:'manure-site-exceptions'});
 const conflict=structuredClone(d);conflict.tables.APR[0].AnmID=3;
 assert.throws(()=>run(conflict),{code:'manure-site-zero-product'});
 const keys=siteConfirmationKeys(d);
 assert.deepEqual(keys,['site-annual','site-pools','site-zero-3','site-system-2','site-system-3']);
 assert.equal(siteReady(d,new Set(keys)),true);assert.equal(siteReady(d,new Set(keys.slice(0,-1))),false);
 t.ANM[2].Whereabouts='0|0|0|0';assert.throws(()=>run(d));
 t.ANM[2].AnmNumber=0;assert.deepEqual(run(d).shares,r.shares);
});
test('one farm, version, feed profile, evidence coverage and declared units are mandatory',()=>{
 for(const bad of [c=>delete c[1].units.hours,c=>c[1].units.pool='percentage',c=>c[1].units.extra='hours',
  c=>c[1].annualHoursReviewed=false,c=>c[1].poolSharesReviewed=1,c=>c[1].farmId=1,
  c=>c[0].sourceComplete=false,c=>c[0].tableCounts.MAN=0,c=>c[0].certifiedNoProductCropIds=[]]){
  const d=manureSitesDemo(),c=claims(d);bad(c);assert.throws(()=>run(d,c));
 }
 rejects(t=>{t.FRM[0].CalculateDMD=false;},'manure-site-profile');
 rejects(t=>{t.FRM[0].EnergyUnit='unknown';},'feed-energy-system-unverified');
 rejects(t=>{t.ANM[0].FeedEvaluationSystem='unverified';},'conflicting-feed-evaluation-system');
 rejects(t=>{t.MAN[0].FrmID++;},'mixed-farm');
 rejects(t=>{t.MAN[0].ProportionOfTotal=.4;},'unknown-column-MAN');
 rejects(t=>{t.ANM.push({...t.ANM[0]});},'table-reference-or-type');
 rejects((_,d)=>{d.provenance.version='4.21.5.0';},'document-version-mode');
 const d=manureSitesDemo();d.output={AnimalDays:1,SiteDays:[1,0,0]};assert.equal(run(d).annualWeight,70080);
});
test('location panel: exceptions, local digest, labels and no result until explicitly confirmed',async()=>{
 const d=manureSitesDemo(),keys=new Set(siteConfirmationKeys(d));
 assert.equal(siteReady(feedDemo(),keys),false);
 await assert.rejects(calculateSites(d,claims(d)[0],new Set()),{code:'manure-site-review'});
 const a=await calculateSites(d,claims(d)[0],keys);
 assert.match(a.inputDigest,/^[a-f0-9]{64}$/);
 d.tables.MAN[0].Name='<img src=x>';const b=await calculateSites(d,claims(d)[0],keys);
 assert.notEqual(a.inputDigest,b.inputDigest);
 const ui={t:(_z,en)=>en,esc:s=>String(s).replaceAll('<','&lt;'),n:x=>String(x)};
 const html=renderSitesPanel({checked:keys,report:b},d,true,ui);
 assert.ok(!html.includes('<img'));assert.match(html,/&lt;img/);
 assert.match(html,/neither elapsed days nor manure mass/);
 assert.match(html,/data-site-share="Y">4.17%/);assert.match(html,/data-site-weight>70080/);
 for(const file of ['src/farmdesign/annual-manure-sites.js','farmdesign-feed/manure-sites-panel.js','docs/FARMDESIGN_ANNUAL_MANURE_SITES.md']){
  assert.ok(readFileSync('sw.js','utf8').includes("'./"+file+"'"));assert.ok(readFileSync(file,'utf8').length>300);
 }
});
