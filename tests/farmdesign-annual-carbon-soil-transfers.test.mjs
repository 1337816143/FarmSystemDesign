import test from 'node:test';
import assert from 'node:assert/strict';
import {project,declared} from './fixtures/farmdesign-carbon-soil-synthetic.mjs';
import {evaluateAnnualCarbonCropTerms as crops,evaluateAnnualCarbonSoilTerms as book,
 CARBON_CROP_SCOPE,CARBON_SOIL_SCOPE} from '../farmdesign-nutrients/engines/annual-carbon-soil-transfers.js';
const get=(r,k)=>[...r.metrics,...(r.components??[])].find(x=>x.key===k);
const calc=(d,c=declared(d))=>book(d,c);
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
const withheld=(r,key,reason)=>{
 for(const k of [key,key+'PerHa'])assert.deepEqual([get(r,k).status,get(r,k).value,get(r,k).reason],['unavailable',null,reason]);
};
const masses=[305.6,64/3,64*4/15], kinetics=[.16,.3,.06];
// Independent arithmetic from the documented fabricated animal and crop ledgers.
const stored=masses.reduce((sum,x,i)=>sum+x*.46*(1-kinetics[i]),0);
const storageLoss=masses.reduce((sum,x,i)=>sum+x*.46*kinetics[i],0);
const digestateC=20.25,digestateFieldC=14.175,digestateDegradedC=20.25;
const manure=stored+(digestateC-digestateFieldC)+4;
const volatile=storageLoss+digestateDegradedC+digestateFieldC;
const root=160*2/.8*.5, retained=(400*.46+80*.45)*.5, green=root+retained;
const uptake=(1000*.46+100*.45)+root-(400*.46+80*.45)*.5;
const eroded=2.25*13000*.05*.02*.5;
const soil=green+manure-eroded,total=soil+volatile;

test('six signed original C terms, monitored constituents and both annual units',()=>{
 const d=project(), c=declared(d), snapshot=structuredClone({d,c}), r=book(d,c);
 assert.deepEqual({d,c},snapshot);assert.equal(r.referenceVersion,'4.21.7.0');assert.equal(r.scope,CARBON_SOIL_SCOPE);
 for(const k of ['native','nativeParity','searchEligible'])assert.equal(r[k],false);
 assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.metrics.length,12);
 const expected={UptakeCrops:uptake,GreenManure:green,TotalManure:manure,Volatilization:volatile,SoilLosses:soil,
  TotalLosses:total,OwnManure:stored+digestateC-digestateFieldC,ImportManure:4,Erosion:eroded};
 for(const [k,v] of Object.entries(expected)){
  assert.equal(get(r,k).unit,'kg C/year');assert.equal(get(r,k+'PerHa').unit,'kg C/ha/year');
  near(get(r,k).value,v);near(get(r,k+'PerHa').value,v/2.25);
 }
 assert.notEqual(get(r,'SoilLosses').value,soil-uptake);
 assert.notEqual(get(r,'Volatilization').value,volatile+59.04192);
 assert(!r.metrics.some(x=>/CO2|CO₂|sequest/i.test(x.unit+x.key)));
});

test('crop branch is usable independently and preserves the fixed versus weighted uses',()=>{
 const d=project(), c=declared(d);
 const before=crops(d,c.crop);assert.equal(before.scope,CARBON_CROP_SCOPE);assert.equal(before.metrics.length,4);
 near(get(before,'GreenManure').value,green);near(get(before,'UptakeCrops').value,uptake);
 d.tables.PRD[1].ToSoil+=20;
 const fixed=crops(d,c.crop);
 near(get(fixed,'GreenManure').value,green+20*.45*.5);near(get(fixed,'UptakeCrops').value,uptake-20*.45*.5);
 d.tables.PRD[1].FreshYield*=2;
 const raised=crops(d,c.crop);near(get(raised,'GreenManure').value,get(fixed,'GreenManure').value);
 near(get(raised,'UptakeCrops').value,get(fixed,'UptakeCrops').value+45);
 d.tables.PRD[0].ToHomeUse=2.5;
 const weighted=crops(d,c.crop);near(get(weighted,'GreenManure').value,get(raised,'GreenManure').value-46);
 near(get(weighted,'UptakeCrops').value,get(raised,'UptakeCrops').value+46);
});

test('missing, reporting zero or bad residue coefficients are not interchangeable',()=>{
 for(const hv of [undefined,null,-.02,1,.81,'0.4']){
  const d=project();if(hv===undefined)delete d.tables.PRD[1].HumificationCoeff;else d.tables.PRD[1].HumificationCoeff=hv;const r=calc(d);
  for(const name of ['UptakeCrops','GreenManure','SoilLosses','TotalLosses'])withheld(r,name,'carbon-retention-input');
  near(get(r,'TotalManure').value,manure);near(get(r,'Volatilization').value,volatile);
 }
 const d=project();d.tables.PRD[1].HumificationCoeff=0;const explicit=calc(d);
 near(get(explicit,'GreenManure').value,green-18);near(get(explicit,'UptakeCrops').value,uptake-18);
 assert.equal(get(explicit,'GreenManure').status,'finite');
 const inactive=project();inactive.tables.PRD[1].ToSoil=0;delete inactive.tables.PRD[1].HumificationCoeff;
 near(get(calc(inactive),'GreenManure').value,green-18);near(get(calc(inactive),'UptakeCrops').value,uptake+18);
});

test('soil correction and root EOM are separate from livestock volatilization',()=>{
 for(const mode of ['temp','EOM','missingFactor']){
  const d=project();if(mode==='temp')d.tables.ENV[0].MeanTemperature=90;
  if(mode==='EOM')d.tables.CRP[0].EffOrganicMatter=null;
  if(mode==='missingFactor')delete d.tables.ENV[0].TextureFactor;
  const r=calc(d), reason=mode==='EOM'?'carbon-root-input':'carbon-soil-correction';
  for(const k of ['UptakeCrops','GreenManure','SoilLosses','TotalLosses'])withheld(r,k,reason);
  near(get(r,'Volatilization').value,volatile);
 }
 const x=project();x.tables.ENV[0].TextureFactor=2;const f=calc(x);
 near(get(f,'GreenManure').value,green/2);near(get(f,'UptakeCrops').value,uptake-root/2-retained/2);
 near(get(f,'Volatilization').value,volatile);near(get(f,'TotalManure').value,manure);
});

test('purchase series sign and strict blank/zero/field application distinctions',()=>{
 for(const [field,value,reason] of [['DMContent',0,'carbon-fertilizer-zero-dm'],
  ['DMContent',null,'carbon-fertilizer-composition'],['OMContent',undefined,'carbon-fertilizer-composition']]){
  const d=project();if(value===undefined)delete d.tables.FRT[0][field];else d.tables.FRT[0][field]=value;const r=calc(d);
  for(const k of ['TotalManure','SoilLosses','TotalLosses'])withheld(r,k,reason);
  near(get(r,'UptakeCrops').value,uptake);near(get(r,'GreenManure').value,green);near(get(r,'Volatilization').value,volatile);
 }
 const x=project();x.tables.FRT[0].Amount=0;delete x.tables.FRT[0].DMContent;const f=calc(x);
 near(get(f,'ImportManure').value,0);near(get(f,'TotalLosses').value,total-4);
 x.tables.FRT[0].Amount=50;x.tables.FRT[0].DMContent=50;
 const plus=calc(x);near(get(plus,'TotalLosses').value,total+1);near(get(plus,'Volatilization').value,volatile);
 x.tables.CFR.push({CfrID:1,CrpID:1,FrtID:1,Amount:7});const mapped=calc(x);
 withheld(mapped,'TotalManure','carbon-field-fertilizer');withheld(mapped,'SoilLosses','carbon-field-fertilizer');
 withheld(mapped,'TotalLosses','carbon-field-fertilizer');near(get(mapped,'Volatilization').value,volatile);
 x.tables.CFR=[];x.tables.FRT=[];const absent=calc(x);withheld(absent,'SoilLosses','carbon-fertilizer-no-records');
});

test('wet erosion enters just once; negative residual and combined term are not clamped',()=>{
 const d=project();d.tables.ENV[0].ErosionAmount=6;
 const r=calc(d), delta=2.25*13000*(6-.05)*.02*.5;
 near(get(r,'SoilLosses').value,soil-delta);near(get(r,'TotalLosses').value,total-delta);
 near(get(r,'Volatilization').value,volatile);assert(get(r,'TotalLosses').value<0);
 const c=declared(d);c.erosionReviewed=false;const unreviewed=calc(d,c);
 withheld(unreviewed,'SoilLosses','carbon-erosion-unconfirmed');near(get(unreviewed,'GreenManure').value,green);
 d.tables.ENV[0].ErosionAmount=0;delete d.tables.ENV[0].ErosionOmContent;
 near(get(calc(d),'TotalLosses').value,total+eroded);
});

test('unsupported manure, crop fuel, injected ledgers and incompatible version fail closed',()=>{
 const d=project(), c=declared(d);
 const pending=calc(d,{...c,manure:null});for(const k of ['TotalManure','Volatilization','SoilLosses','TotalLosses'])withheld(pending,k,'carbon-manure-unconfirmed');
 near(get(pending,'GreenManure').value,green);
 d.tables.MAN[0].FractionToSoil=.5;const partial=calc(d);
 withheld(partial,'TotalManure','carbon-manure-source');withheld(partial,'Volatilization','carbon-manure-source');
 near(get(partial,'UptakeCrops').value,uptake);
 assert.throws(()=>calc(project(),{...c,output:{TotalLosses:88}}),{code:'carbon-soil-review'});
 assert.throws(()=>crops({...project(),computed:{UptakeCrops:10}},c.crop),{code:'carbon-crop-external-ledger'});
 const pres=project();pres.tables.PRD[1].ToBurning=1;
 assert.throws(()=>calc(pres),{code:'carbon-crop-fuel'});
 const old=project();old.provenance.version='4.21.5.0';assert.throws(()=>calc(old),{code:'version-document-or-mode'});
 assert.throws(()=>calc(project(),{...c,crop:{...c.crop,areaHa:7}}),{code:'carbon-crop-area'});
});

import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';
test('web workbench displays actual annual and per-hectare terms only after their own checks',()=>{
 const d=project(),f=specification('carbonSoil',d);assert(!f.blocked);
 const c=Object.fromEntries(f.fields.map(x=>[x.key,x.number?'2.25':'confirmed']));
 const run=(p,form)=>calculateComponent('carbonSoil',p,form);
 const value=(r,k,offset=0)=>r.rows.find(x=>x.id==='cs-'+k).cells[offset];
 const active=run(d,c);assert.equal(active.rows.length,6);
 assert.equal(active.groups.length,1);assert(!Object.hasOwn(active.groups[0],'ratio'));
 near(value(active,'TotalLosses').value,total);near(value(active,'TotalLosses',1).value,total/2.25);
 for(const [flag,key] of [['cs-manure-storage','Volatilization'],['cs-digestion','Volatilization'],['cs-fertilizer','TotalManure'],['cs-erosion','SoilLosses']]){
  assert(Object.hasOwn(c,flag));
  const next={...c};delete next[flag];const t=run(d,next);
  assert.equal(value(t,key).state,'unavailable');assert.equal(value(t,'TotalLosses').state,'unavailable');
  near(value(t,'GreenManure').value,green);
 }
 const bad={...c};delete bad['cs-retention'];assert.throws(()=>run(d,bad),{code:'confirmation'});
 const changed=project();changed.tables.FRT[0].Amount=50;near(value(run(changed,c),'TotalLosses').value,total+1);
 const old=project();old.provenance.version='4.21.5.0';assert.deepEqual(specification('carbonSoil',old),{blocked:'version'});
});
