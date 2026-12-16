import test from 'node:test';
import assert from 'node:assert/strict';
import {soilDemo} from '../farmdesign-nutrients/demo.mjs';
import {specification,calculateComponent} from '../farmdesign-nutrients/bridge.js';
import {evaluateAnnualSoilLosses,SOIL_LOSS_SCHEMA,SOIL_LOSS_SCOPE,SOIL_LOSS_UNITS,SOIL_LOSS_ASSUMPTIONS}
 from '../farmdesign-nutrients/engines/annual-soil-losses.js';

const declaration=d=>({schema:SOIL_LOSS_SCHEMA,farmId:d.farmId,coverage:SOIL_LOSS_SCOPE,
 units:{...SOIL_LOSS_UNITS},assumptions:{...SOIL_LOSS_ASSUMPTIONS},areaHa:2.5,
 tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
 nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[],dormantHerdIds:[],beddingManureId:2,
 zeroWeightIds:[],blankSystemIds:[],digestion:{basis:'SV; NE (VEM); DVE; DMD auto',confirmed:true,blankIds:[],zeroIds:[]},
 checkSavedLimits:true,limitUnits:'elemental-kg-per-ha-per-year'});
const run=(d=soilDemo(),c=declaration(d))=>evaluateAnnualSoilLosses(d,c);
const row=(r,k)=>r.metrics.find(x=>x.key===k);
const value=(r,k)=>row(r,k).value;
const near=(a,b)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=1e-10,JSON.stringify([a,b]));
function withheld(r,k,reason){
 const x=row(r,k);
 assert.equal(x.value,null,k);assert.equal(x.status,'unavailable');
 if(reason)assert.equal(x.reason,reason);
}
function mutate(fn){
 const d=soilDemo();fn(d.tables,d);return run(d);
}
function rejects(fn,code){
 assert.throws(()=>mutate(fn),code?{code}:undefined);
}
test('soil budget: one complete fabricated ledger, both scales and two independent closure checks',()=>{
 const d=soilDemo(),c=declaration(d),before=structuredClone({d,c}),r=run(d,c);
 assert.deepEqual({d,c},before);
 for(const k of ['native','nativeParity','searchEligible'])assert.equal(r[k],false);
 assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.ranking,'not-assessed');
 assert.equal(r.metrics.length,32);assert.equal(new Set(r.metrics.map(x=>x.key)).size,32);
 assert.equal(r.scope,SOIL_LOSS_SCOPE);
 for(const entry of r.metrics.filter(x=>!x.key.endsWith('PerHa'))){
  const e=entry.key.at(-1),rate=row(r,entry.key+'PerHa');
  assert.equal(entry.unit,'kg '+e+'/year');assert.equal(rate.unit,'kg '+e+'/ha/year');
  near(rate.value,entry.value/2.5);
 }
 // 2 ha cropped; 2.5 ha in the boundary. Rotation land is not a product.
 near(value(r,'GreenManure.N'),32*.0225*.98);near(value(r,'GreenManure.K'),32*.005);
 near(value(r,'CropProductsToManure.P'),(20+40*.05+12)*.003);
 near(value(r,'Volatilization.N'),.19431742895413764);
 near(value(r,'OwnManure.N'),.729+.495+.27-.19431742895413764);
 near(value(r,'TotalManure.N'),value(r,'OwnManure.N')+120*.5*.1+80*.25*.05);
 near(value(r,'SoilLosses.N'),14.7+3.125+.7056+8.299682571045862-5.046-9.75);
 near(value(r,'SoilLosses.P'),2.7305);near(value(r,'SoilLosses.K'),-24.593);
 for(const t of r.trace){
  near(t.reconciliation.viaGate,value(r,'SoilLosses.'+t.element));
  near(t.reconciliation.viaPools,value(r,'TotalManure.'+t.element));
  if(t.element!=='N')assert(!('terms' in t)&&!('NonSymbFixation' in t.inputs));
 }
});
test('only exact, enabled, explicitly reviewed per-ha soil limits; saved Original is ignored',()=>{
 const d=soilDemo(),c=declaration(d),a=run(d,c);
 assert.deepEqual(a.bounds.map(x=>x.status),['above','below','within']);
 for(const b of a.bounds){
  assert.equal(b.key,'sNPK:NutrientFlow.SoilLosses:'+b.key.at(-1));
  near(b.value,value(a,'SoilLosses.'+b.key.at(-1)+'PerHa'));
 }
 const rows=d.optimization.indicators;
 rows.forEach(r=>{r.Original=1e6;});assert.deepEqual(run(d,c),a);
 rows[3].Minimum=rows[3].Maximum=a.bounds[0].value;
 rows[4].Constrain=false;rows[4].Objective=true;rows[4].Direction=1;
 rows[5].ObjName='NutrientFlow.SoilLossesOther';
 assert.deepEqual(run(d,c).bounds.map(x=>x.status),['within']);
 rows.push({...rows[3],OuvID:10});
 assert.throws(()=>run(d,c),{code:'ambiguous-indicator'});
 assert.equal(run(d,{...c,checkSavedLimits:false}).bounds.length,0);
 rows.pop();rows[3].Minimum=Number.NaN;
 assert.throws(()=>run(d,c),{code:'invalid-limits'});
});
test('claims exclude supplied intermediates, stale exceptions, wrong units, areas, ownership or external flows',()=>{
 const d=soilDemo(),base=declaration(d);
 for(const bad of [{schema:'v0'},{areaHa:3},{farmId:1},{nonProductActivityIds:[]},{tableCounts:{}},
  {limitUnits:'kg per farm'},{checkSavedLimits:1},{beddingManureId:1},{blankSystemIds:[2]},{zeroWeightIds:[1]},
  {dormantHerdIds:[10]},{precomputedBalance:[1,2,3]},{reportedSoil:{N:2}},{digestateMineralN:0},
  {units:{...base.units,ratios:'percent'}},{assumptions:{...base.assumptions,year:'season'}}]){
  assert.throws(()=>run(d,{...base,...bad}));
 }
 rejects((t,d)=>{d.provenance.version='4.21.5.0';});
 rejects((t,d)=>{d.nativeResults=[];});
 rejects((t,d)=>{d.auxiliaryTables={another:[]};});
 rejects(t=>{t.MAN[0].FrmID=2;});
 assert.throws(()=>run(d,{...base,digestion:null}),{code:'manure-dm-excretion'});
 rejects(t=>{t.ANM[0].Whereabouts='7000|1460|0|300';});
 rejects(t=>{t.MAN[0].FractionToSoil=.95;});
 rejects(t=>{t.MAN[0].FractionToBiogas=.1;});
 rejects(t=>{t.PRD[0].ToBurning=1;});
 rejects(t=>{t.MAN[0].ProportionAtSite=.1;});
 rejects(t=>{t.CMR.push({CmrID:1,CrpID:1,ManID:2,Amount:1});});
 rejects(t=>{t.PRD[0].ToEnergyProduction=Number.MAX_VALUE;});
 rejects(t=>{t.MAN[0].DegradationRateOxic=NaN;},'table-reference-or-type');
});
test('one whole bedding destination; routing and herd shares remain independent',()=>{
 const a=run(),b=mutate(t=>{t.MAN.reverse();});
 assert.deepEqual(b.pools,a.pools.slice().reverse());
 for(const e of 'NPK')near(value(b,'SoilLosses.'+e),value(a,'SoilLosses.'+e));
 const p=a.pools[0],s=a.pools[1];
 near(p.share,1/6);near(s.share,5/6);near(p.P,.0825/6);near(s.P,.0825*5/6+22*.003);
 rejects(t=>{for(const m of t.MAN)m.FractionBeddingMaterial=.5;},'manure-dm-bedding-share');
 rejects(t=>{t.MAN[0].FullSelfSupply=false;},'manure-dm-mixed-mode');
 rejects(t=>{t.PRD[0].FeedLoss=0;},'manure-dm-direct-only');
 const d=soilDemo();d.tables.MAN[0].FractionBeddingMaterial=1;d.tables.MAN[1].FractionBeddingMaterial=0;
 assert.throws(()=>run(d,{...declaration(d),beddingManureId:1}),{code:'manure-dm-bedding-site'});
 const split=mutate(t=>{
  t.MAN[1].ProportionAtSite=.3;
  t.MAN.push({...t.MAN[1],ManID:3,ProportionAtSite:.7,FractionBeddingMaterial:0});
 });
 for(const e of 'NPK')near(value(split,'SoilLosses.'+e),value(a,'SoilLosses.'+e));
});
test('green returns use the annual ledger factor, not the residue emission factor; full self-supply uses all destinations',()=>{
 const a=run(),b=mutate(t=>{t.FRM[0].Residue_N2O_EF=.75;});
 assert.deepEqual(b.metrics,a.metrics);
 const c=mutate(t=>{t.FRM[0].Deposition_N2O_EF=.1;});
 near(value(c,'GreenManure.N'),.72*.9);
 near(value(c,'SoilLosses.N')-value(a,'SoilLosses.N'),-(15+.72)*.08);
 const d=mutate(t=>{t.PRD[0].FullSelfSupply=true;t.PRD[0].ToHomeUse=21;});
 const kg=2*500*.25/(40+20+32+12+21);
 near(value(d,'GreenManure.N'),kg*32*.0225*.98);
 near(value(d,'CropProductsToManure.P'),kg*(20+40*.05+12)*.003);
 for(const e of 'NPK')assert.equal(row(d,'SoilLosses.'+e).status,'finite');
});
test('signed digestion adjustment and storage release are retained, never clipped to zero',()=>{
 const r=mutate(t=>{t.PRD.push({...t.PRD[0],PrdID:2,ToAnimals:0,ToBedding:0,ToSoil:0,
  ToEnergyProduction:60,NContent:.05,FreshYield:150});});
 const mineral=(12*.0225+60*.0005-72*.92*.45*.35/12)/.65;
 assert(mineral<0);near(r.digestateMineralN,mineral);near(r.trace[0].terms.digestate,.05*mineral);
 assert(r.pools[0].nitrogen.NReleaseStor<0);assert(r.pools[1].nitrogen.NReleaseStor>0);
 for(const {nitrogen:x} of r.pools)near(x.OrganicN+x.MineralN,x.N);
 near(value(r,'Volatilization.N'),r.stages.excretion+r.stages.storage+r.stages.application+.0504+.05*mineral);
 assert.equal(row(r,'SoilLosses.N').status,'finite');
 const empty=mutate(t=>{t.PRD[0].ToEnergyProduction=0;delete t.FRM[0].BioEnergyMicrobialEff;});
 assert.equal(empty.digestateMineralN,0);assert.equal(row(empty,'SoilLosses.N').status,'finite');
});
test('each soil input changes only its own physical term; no double addition of symbiotic fixation',()=>{
 const a=run();
 for(const e of 'NPK'){
  const b=mutate(t=>{t.ENV[0]['Erosion'+e+'Content']+=.1;});
  near(value(b,'SoilLosses.'+e)-value(a,'SoilLosses.'+e),-2.5*.2*13000*.001);
  for(const k of 'NPK')if(k!==e)near(value(b,'SoilLosses.'+k),value(a,'SoilLosses.'+k));
 }
 const c=mutate(t=>{t.CRP[0].NFixation+=.5;});
 near(value(c,'SoilLosses.N')-value(a,'SoilLosses.N'),.5*2*(1-.035));
 const d=mutate(t=>{t.ENV[0].NonSymbFixation+=2;});
 near(value(d,'SoilLosses.N')-value(a,'SoilLosses.N'),5);
 const e=mutate(t=>{t.FRT[0].ApplicationLoss+=.01;});
 near(value(e,'SoilLosses.N')-value(a,'SoilLosses.N'),-6*.18*.01);
 near(value(e,'OwnManure.N')-value(a,'OwnManure.N'),-6*.18*.01);
 near(value(e,'TotalManure.K'),value(a,'TotalManure.K'));
});
test('zero DM, incomplete purchase ledger or field-level fertilizer do not become zero inputs',()=>{
 for(const [edit,why] of [
  [t=>{t.FRT[0].DMContent=0;},'loss-zero-dm'],[t=>{t.FRT[1].DMContent=null;},'loss-purchase'],
  [t=>{t.FRT=[];},'loss-purchase'],[t=>{t.FRT[0].Amount=0;},'loss-purchase'],
  [t=>{t.CFR=[{CfrID:1,CrpID:1,FrtID:1,Amount:7}];},'loss-field-fertilizer']]){
  const r=mutate(edit);
  assert.equal(r.metrics.filter(m=>m.status==='finite').length,16);
  for(const e of 'NPK'){
   withheld(r,'SoilLosses.'+e,why);withheld(r,'TotalManure.'+e+'PerHa',why);
   assert.equal(row(r,'GreenManure.'+e).status,'finite');
  }
  withheld(r,'Volatilization.N',why);withheld(r,'OwnManure.N',why);
  near(value(r,'OwnManure.P'),.1845);near(value(r,'OwnManure.K'),.297);
  assert(r.bounds.every(x=>x.value===null&&x.status==='unavailable'&&x.reason===why));
 }
});
test('missing or unsupported N pathways block N only; no area target or P/K borrowed',()=>{
 const a=run();
 for(const edit of [
  t=>{t.MAN[0].FractionOxic=1.1;},t=>{t.MAN[1].MineralNLossAnoxic=null;},
  t=>{t.MAN[0].MicrobialCNOxic=0;},t=>{t.MAN[1].MicrobialEffAnoxic=1;},
  t=>{t.MAN[0].ExcretionLoss=Number.MIN_VALUE;},
  t=>{t.FRT[0].ApplicationLoss=20;},t=>{t.FRT[1].FractionMineralNitrogen=null;},
  t=>{t.FRT[1].NContent=null;},t=>{t.FRM[0].NLossDigestionEP=.02;},
  t=>{t.FRM[0].BioEnergyMicrobialEff=0;},t=>{t.FRM[0].NLossDigestateAppl=null;},
  t=>{t.FRM[0].BioEnergyMicrobialCtoN=0;},t=>{t.FRM[0].Deposition_N2O_EF=null;},
  t=>{t.ENV[0].NonSymbFixation=null;},t=>{t.CRP[0].NFixation=12;},
  t=>{t.APR[0].NContent=25;},t=>{t.PRD[0].NContent=0;}
 ]){
  const r=mutate(edit);
  withheld(r,'SoilLosses.N');assert.equal(r.bounds[0].status,'unavailable');
  for(const e of ['P','K'])near(value(r,'SoilLosses.'+e),value(a,'SoilLosses.'+e));
 }
 const unknown=mutate(t=>{delete t.PRD[0].DegradationRateEP;});
 for(const e of 'NPK')withheld(unknown,'SoilLosses.'+e,'loss-digester');
});
test('one uncertain element or an unreconciled household leaves only defensible subtotals',()=>{
 const p=mutate(t=>{t.FRT[0].PContent=null;});
 withheld(p,'SoilLosses.P','loss-purchase');withheld(p,'TotalManure.P','loss-purchase');
 assert.equal(row(p,'OwnManure.P').status,'finite');
 for(const e of ['N','K'])assert.equal(row(p,'SoilLosses.'+e).status,'finite');
 const k=mutate(t=>{t.ENV[0].ErosionKContent=null;});
 withheld(k,'SoilLosses.K','loss-direct');
 assert.equal(row(k,'TotalManure.K').status,'finite');
 const conflict=mutate(t=>{t.APR[0].ToHomeUse=35;});
 for(const e of 'NPK')withheld(conflict,'SoilLosses.'+e,'loss-reconciliation');
});
test('UI requires independent confirmations, clears optional limits and never reads a reference result',()=>{
 const d=soilDemo(),fields=specification('soilLosses',d).fields;
 const base=Object.fromEntries(fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
 assert.equal(new Set(fields.map(x=>x.key)).size,fields.length);
 assert(fields.every(f=>f.key==='area'||f.key.startsWith('loss-')));
 for(const f of fields.filter(x=>x.required)){
  const incomplete={...base};delete incomplete[f.key];
  assert.throws(()=>calculateComponent('soilLosses',d,incomplete),{code:'confirmation'});
 }
 const r=calculateComponent('soilLosses',d,base);
 assert.equal(r.rows.length,16);assert.deepEqual(r.groups.map(g=>g.bounds.status),['above','below','within']);
 assert.equal(r.groups[0].traces.length,5);
 delete base['loss-limits'];assert(calculateComponent('soilLosses',d,base).groups.every(g=>g.bounds===null));
 delete d.tables.MAN[1].FractionBeddingMaterial;assert.equal(specification('soilLosses',d).blocked,'loss-bedding');
});
