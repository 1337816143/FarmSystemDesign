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
 zeroWeightIds:[],blankSystemIds:[],digestion:{basis:'SV; NE (VEM); DVE; DMD auto',confirmed:true,blankIds:[],zeroIds:[]}});
const run=(edit=()=>{})=>{
 const d=soilDemo();edit(d.tables,d);
 const c=declaration(d),before=structuredClone({d,c}),r=evaluateAnnualSoilLosses(d,c);
 assert.deepEqual({d,c},before);
 return r;
};
const component=(r,e,k)=>r.trace.find(t=>t.element===e).efficiencies.find(t=>t.key===k+'Efficiency');
const near=(a,b)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=1e-10,JSON.stringify({a,b}));
const expected=(row,output,input)=>{
 near(row.output,output);near(row.input,input);near(row.value,output/input*100);
 assert.equal(row.unit,'%');assert.equal(row.massUnit,'kg '+row.element+'/year');
 assert.equal(row.status,'finite');assert.equal(row.reason,null);
};
const absent=(x,why)=>{
 assert.equal(x.status,'unavailable');assert.equal(x.value,null);assert(x.reason);
 if(why)assert.equal(x.reason,why);
};
test('three distinct ratios per nutrient, no duplicate per-ha or farm fraction',()=>{
 const r=run();
 assert.equal(r.metrics.length,32);
 assert(r.metrics.every(x=>!x.key.includes('Efficiency')));
 assert.deepEqual(r.bounds,[]);assert.equal(r.searchEligible,false);assert.equal(r.nativeParity,false);
 for(const t of r.trace)assert.deepEqual(t.efficiencies.map(x=>x.key),['AnimalEfficiency','ManureEfficiency','SoilCropEfficiency']);
 // 36.5 kg milk including the 5 kg fed back. Omit the separately purchased meat.
 expected(component(r,'N','Animal'),36.5*.2*.02,40*.95*.0225+5*.2*.02);
 expected(component(r,'P','Animal'),36.5*.2*.005,40*.95*.003+5*.2*.005);
 expected(component(r,'K','Animal'),36.5*.2*.01,40*.95*.005+5*.2*.01);
 // Excreta, raw purchases and the single crop destination including lost feed and digestate.
 const n=.729+7+(20+2+12)*.0225,net=n-.19431742895413764;
 expected(component(r,'N','Manure'),net,n);
 expected(component(r,'P','Manure'),3.5845,3.5845);
 expected(component(r,'K','Manure'),1.497,1.497);
 // 250 kg harvest; 32 kg direct returns. The gross return, not its net N term.
 expected(component(r,'N','SoilCrop'),218*.0225,net+14.7+3.125+.579);
 expected(component(r,'P','SoilCrop'),218*.003,3.5845+5);
 expected(component(r,'K','SoilCrop'),218*.005,1.497+7.5);
});
test('no double counting imports, household purchases, feed losses or digestion',()=>{
 const r=run(),imports=run(t=>{t.PRD[0].ToHomeUse=180;t.APR[1].ToHomeUse=78;});
 const moved=run(t=>{t.PRD[0].ToEnergyProduction+=3;});
 for(const e of 'NPK'){
  for(const k of ['Animal','Manure','SoilCrop'])near(component(r,e,k).value,component(imports,e,k).value);
  near(component(moved,e,'SoilCrop').output,component(r,e,'SoilCrop').output);
 }
 near(component(moved,'N','Manure').input-component(r,'N','Manure').input,3*.0225);
 const reduced=run(t=>{t.PRD[0].FreshYield=100;});
 near(component(reduced,'N','SoilCrop').output,(50-32)*.0225);
});
test('full self-supply and percentage greater than 100 are not silently rescaled',()=>{
 const r=run(t=>{t.PRD[0].FullSelfSupply=true;});
 const w=32+40+20+12;
 near(component(r,'N','Animal').input,250*40/w*.95*.0225+.02);
 near(component(r,'N','SoilCrop').output,250*(1-32/w)*.0225);
 const higher=run(t=>{t.PRD[0].FreshYield=5000;});
 const ratio=component(higher,'K','SoilCrop');
 expected(ratio,(2500-32)*.005,8.997);assert(ratio.value>100);
});
test('zero input is undefined; a supported zero output with positive input stays zero',()=>{
 const r=run(t=>{for(const row of [...t.PRD,...t.APR,...t.FRT])row.PContent=0;t.ENV[0].PDeposition=0;});
 for(const k of ['Animal','Manure','SoilCrop']){
  const x=component(r,'P',k);
  absent(x,'ratio-zero-input');assert.equal(x.input,0);assert.equal(x.output,0);
  assert.equal(component(r,'N',k).status,'finite');
 }
 const y=run(t=>{for(const p of [...t.PRD,...t.APR])p.PContent=0;});
 expected(component(y,'P','SoilCrop'),0,8.4);
});
test('withhold only affected ratios for failed purchase, household or N reconciliations',()=>{
 for(const [fn,code] of [[t=>{t.FRT[0].DMContent=0;},'loss-zero-dm'],
  [t=>{t.CFR=[{CfrID:1,CrpID:1,FrtID:1,Amount:7}];},'loss-field-fertilizer']]){
  const r=run(fn);
  for(const e of 'NPK'){
   assert.equal(component(r,e,'Animal').status,'finite');
   for(const k of ['Manure','SoilCrop'])absent(component(r,e,k),code);
  }
 }
 const home=run(t=>{t.APR[0].ToHomeUse=99;});
 absent(component(home,'N','Animal'),'ratio-herd');
 absent(component(home,'N','SoilCrop'));
 const n=run(t=>{t.MAN[0].MicrobialCNOxic=0;});
 absent(component(n,'N','Manure'));absent(component(n,'N','SoilCrop'));
 assert.equal(component(n,'N','Animal').status,'finite');
 for(const e of 'PK')for(const k of ['Manure','SoilCrop'])assert.equal(component(n,e,k).status,'finite');
 const short=run(t=>{t.PRD[0].FreshYield=30;});
 for(const e of 'NPK')absent(component(short,e,'SoilCrop'));
});
test('no imported percentages, overwritten saved values, unchecked scope or unsupported paths',()=>{
 const baseline=run();
 const changed=run((t,d)=>{for(const v of d.optimization.indicators)v.Original=1e6;});
 assert.deepEqual(changed.trace,baseline.trace);
 const d=soilDemo(),c=declaration(d);
 assert.throws(()=>evaluateAnnualSoilLosses(d,{...c,efficiencies:[1,2,3]}),{code:'loss-confirmation'});
 assert.throws(()=>run(t=>{t.MAN[0].FractionToBiogas=.1;}));
 assert.throws(()=>run(t=>{t.PRD[0].ToFireWood=1;}));
 const values=Object.fromEntries(specification('soilLosses',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
 const report=calculateComponent('soilLosses',d,values);
 for(const group of report.groups){
  assert.equal(group.efficiencies.length,3);
  for(const x of group.efficiencies){
   assert.equal(x.ratio.unit,'%');assert.equal(x.input.unit,'kg '+group.element+'/year');
   assert.equal(x.output.unit,x.input.unit);near(x.ratio.value,x.output.value/x.input.value*100);
  }
 }
 delete values['loss-signed'];
 assert.throws(()=>calculateComponent('soilLosses',d,values),{code:'confirmation'});
});
