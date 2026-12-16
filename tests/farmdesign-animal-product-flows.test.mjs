import test from 'node:test';
import assert from 'node:assert/strict';
import {input} from '../farmdesign-nutrients/demo.mjs';
import {specification,calculateComponent} from '../farmdesign-nutrients/bridge.js';
import {ANIMAL_FLOW_KEYS,ANIMAL_FLOW_UNITS,ANIMAL_FLOW_SCOPE,ANIMAL_FLOW_SCHEMA,
 evaluateAnimalProductFlows} from '../farmdesign-nutrients/engines/animal-product-flows.js';

const decl=d=>({schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',
 digestion:{basis:'SV; NE (VEM); DVE; DMD auto',confirmed:true,blankIds:[],zeroIds:[]},
 areaHa:2.5,units:{...ANIMAL_FLOW_UNITS},tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
 nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[]});
const run=(d,c=decl(d))=>evaluateAnimalProductFlows(d,c);
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-10,JSON.stringify({x,y}));
const at=(r,key)=>r.metrics.find(m=>m.key===key);
const read=(r,key)=>at(r,key).value;
const claim=d=>Object.fromEntries(specification('animalFlows',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
const calc=(d,c=claim(d))=>calculateComponent('animalFlows',d,c);
test('Animal products: hand calculation of six flows, two scales, no sale, GHG or full manure total',()=>{
 const d=input(),copy=structuredClone(d),c=decl(d),r=run(d,c);
 assert.equal(r.engineVersion,'0.1.0');assert.equal(r.scope,ANIMAL_FLOW_SCOPE);
 assert.equal(r.farmId,d.farmId);assert.equal(r.searchEligible,false);assert.equal(r.native,false);
 assert.equal(r.nativeParity,false);assert.equal(r.metrics.length,72);
 assert.equal(new Set(r.metrics.map(m=>m.key)).size,72);
 // Milk: 36.5 kg fresh, 5 kg feed, 11.5 kg home use, 20 kg surplus.
 // Separate product with no production: 6 kg fresh purchased for the household.
 // Crop feed after loss: 38 kg DM. Total feed N=.76+.02; output N=.146.
 const annual={
  AnimalProductsToAnimals:[1,.9,.45,.02,.005,.01],
  AnimalProductsToHousehold:[2.3,2.07,1.035,.046,.0115,.023],
  AnimalProductImportToHousehold:[1.8,1.62,.81,.054,.036,.018],
  ExportAnimalProducts:[4,3.6,1.8,.08,.02,.04],
  FeedToAnimals:[39,35.86,17.93,.78,.119,.2],
  AnimalsToManure:[20,18.38,9.19,.634,.0825,.127]
 };
 for(const [name,vals] of Object.entries(annual)){
  const el=['DM','OM','C','N','P','K'];
  vals.forEach((n,i)=>{
   for(const ha of [false,true]){
    const key=name+'.'+el[i]+(ha?'PerHa':'');
    const x=at(r,key);close(x.value,ha?n/2.5:n);
    assert.equal(x.unit,'kg '+el[i]+(ha?'/ha/year':'/year'));assert.equal(x.status,'finite');assert.equal(x.reason,null);
   }
  });
 }
 assert.deepEqual(d,copy);assert.deepEqual(c,decl(d));
 assert.ok(!r.metrics.some(m=>/TotalManure|OwnManure|Balance|Losses|Money/.test(m.key)));
});
test('Animal products: no file-supplied proof, repeated confirmation, strictly positive area and same-farm scope',()=>{
 const d=input(),claims=claim(d);
 for(const k of Object.keys(claims).filter(k=>k!=='animal-dmd'))assert.throws(()=>calc(d,{...claims,[k]:''}),{code:'confirmation'});
 for(const a of ['0','-1','not numeric','3','Infinity'])assert.throws(()=>calc(d,{...claims,area:a}));
 d.provenance.confirmation=claims;
 assert.throws(()=>calc(d,{}),{code:'confirmation'});
 const c=decl(d);c.units.dryMatter='fraction';
 assert.throws(()=>run(d,c),{code:'transfer-confirmation'});
 assert.throws(()=>run(d,{...decl(d),nonProductActivityIds:[]}));
 const x=decl(d);x.tableCounts.APR--;
 assert.throws(()=>run(d,x),{code:'missing-rows-APR'});
 for(const mutate of [
  d=>d.tables.APR[0].FrmID++,d=>d.tables.ANM[0].FrmID++,
  d=>d.tables.APR[1].AprID=1,d=>d.tables.RCR[0].RotID=9,
  d=>d.tables.APR[0].AnmID=222,d=>d.provenance.version='4.21.5.0',
  d=>d.runtimeOptions.networkMetrics='Simple',d=>delete d.tables.ARR,
  d=>d.tables.APR=[],d=>d.tables.PRD=[],d=>d.tables.APR[0].FullSelfSupply=true,
  d=>d.tables.APR[0].ProductType='unsupported',d=>d.tables.APR[0].MarketableProportion=2,
  d=>d.tables.APR[0].DMContent=0,d=>d.tables.APR[0].NContent=-1,
  d=>d.tables.APR[0].AshContent=101,d=>d.tables.APR[0].ToAnimals=Number.MAX_VALUE,
  d=>d.tables.APR[0].Production=Number.MAX_VALUE
 ]){
  const z=input();mutate(z);assert.throws(()=>run(z));assert.throws(()=>calc(z));
 }
});
test('Animal products: APR fixed fresh use differs from crop DM allocations and full self-supply weighting',()=>{
 const d=input(),base=run(d);
 const crop=d.tables.PRD[0];crop.FullSelfSupply=true;crop.ToAnimals=2;crop.ToBedding=3;
 // 250 kg crop DM * 2/5 * 95% + 1 kg from milk.
 const r=run(d);close(read(r,'FeedToAnimals.DM'),96);
 close(read(r,'FeedToAnimals.N'),1.92);
 close(read(r,'AnimalsToManure.N'),1.774);
 close(read(r,'AnimalProductsToAnimals.N'),read(base,'AnimalProductsToAnimals.N'));
 crop.ToAnimals=crop.ToBedding=0;
 assert.throws(()=>run(d));
 const c=decl(d);c.unallocatedFullSelfSupplyProductIds=[1];
 close(read(run(d,c),'FeedToAnimals.DM'),1);
 assert.throws(()=>calc(d,{...claim(d),'animal-product-1':''}),{code:'confirmation'});
});
test('Animal products: independent products cannot offset each other; no inferred allocation priority or feed purchases',()=>{
 const d=input(),p=d.tables.APR[0];
 p.ToHomeUse=35;
 const r=run(d);
 for(const flow of ['AnimalProductImportToHousehold','AnimalProductsToHousehold'])
  for(const name of ['DM','OM','C','N','P','K']){
   const x=at(r,flow+'.'+name);
   assert.equal(x.status,'unavailable');assert.equal(x.reason,'transfer-home-shortage');assert.equal(x.value,null);
  }
 close(read(r,'ExportAnimalProducts.N'),0);close(read(r,'AnimalProductsToAnimals.N'),.02);
 close(read(r,'AnimalsToManure.N'),.634);
 p.ToAnimals=0;p.ToHomeUse=46.5;
 const shortage=run(d);close(read(shortage,'AnimalProductImportToHousehold.N'),.094);
 close(read(shortage,'AnimalProductsToHousehold.N'),.146);
 p.ToAnimals=37;p.ToHomeUse=0;
 assert.throws(()=>run(d),{code:'transfer-feed-shortage'});
});
test('Animal products: composition gaps, contradictory residuals, inert rows and explicit zeros handled separately',()=>{
 const d=input(),p=d.tables.APR[0];
 delete p.KContent;delete p.AshContent;
 const r=run(d);
 for(const key of ['FeedToAnimals.K','AnimalsToManure.K','AnimalProductsToHousehold.OM','ExportAnimalProducts.C']){
  assert.equal(read(r,key),null);assert.equal(at(r,key).reason,'transfer-missing-composition');
 }
 close(read(r,'AnimalsToManure.N'),.634);close(read(r,'AnimalProductImportToHousehold.K'),.018);
 p.PContent=0;
 close(read(run(d),'ExportAnimalProducts.P'),0);
 p.NContent=50;
 assert.equal(at(run(d),'AnimalsToManure.N').reason,'transfer-negative-residual');
 const z=input();z.tables.APR.push({...z.tables.APR[1],AprID:3,FullSelfSupply:true,DMContent:null,ToHomeUse:0});
 assert.deepEqual(run(z).metrics,run(input()).metrics);
});
test('Animal products: modelled replacements, not nominal heads, determine annual production',()=>{
 const d=input(),a=d.tables.ANM[0];
 a.AnmNumber=8;a.ReplacementRate=.21;
 d.tables.ANM.push({...a,AnmID:2,AnmNumber:0,ReplacementRate:0});
 d.tables.ARR.push({ArrID:1,AnmID:1,RepID:2});
 d.tables.APR[0].AnmID=2;
 close(read(run(d),'ExportAnimalProducts.DM'),11.3);
 a.ReplacementRate=.3125;
 assert.throws(()=>run(d),{code:'replacement-tie'});
});
test('Animal products: no double-counting field application, precomputed reports, price, bedding or a case identifier',()=>{
 const d=input(),r=run(d);
 d.tables.FRT[0].Amount=1e6;d.tables.CFR[0].Amount=1e6;d.tables.PRD[0].ToBedding=1e6;
 d.tables.APR[0].FreshPrice=1e6;
 d.modules={NutrientFlows:{AnimalProductsToAnimals:{N:100}}};
 d.farmId=84848;for(const table of Object.values(d.tables))for(const x of table)if(Object.hasOwn(x,'FrmID'))x.FrmID=d.farmId;
 assert.deepEqual(run(d).metrics,r.metrics);
 const ui=calc(d);assert.equal(ui.rows.length,36);
 for(const key of ANIMAL_FLOW_KEYS){
  const row=ui.rows.find(x=>x.id==='animal-'+key);
  assert.deepEqual(row.cells.map(c=>c.value),[read(r,key),read(r,key+'PerHa')]);
 }
});

test('Feed evaluation: four auto-DMD profiles and 95% cap use the energy unit selected in FRM',()=>{
 for(const [intake,system,unit,protein,energy] of [
  ['SV','NE','VEM','DVE',571.5],['DMI','ME','MJ','CP',7.5],
  ['DMI','ME','MCal','CP',7.5/4.184],['SV','TDN','g/kg','CP',500]
 ]){
  const d=input(),p=d.tables.PRD[0],basis=intake+'; '+system+' ('+unit+'); '+protein+'; DMD auto';
  Object.assign(d.tables.FRM[0],{IntakeSystem:intake,EnergySystem:system,EnergyUnit:unit,ProteinSystem:protein});
  Object.assign(p,{FeedEvaluationSystem:basis,VEM:energy,TDN:987});
  const milk=d.tables.APR[0];
  milk.FeedEvaluationSystem=basis;
  const verifiedMilk=['VEM','MCal'].includes(unit);
  const c=decl(d);c.digestion.basis=basis;
  if(!verifiedMilk){
   assert.equal(at(run(d,c),'AnimalsToManure.DM').reason,'transfer-no-dmd-profile');
   milk.ToAnimals=0;
  }
  close(read(run(d,c),'AnimalsToManure.DM'),19+Number(verifiedMilk));
  close(read(run(d,c),'AnimalsToManure.OM'),19*.92+(verifiedMilk ? .9 : 0));
  p.VEM=unit==='VEM'?1400:unit==='g/kg'?975:unit==='MJ'?14.5:3.5;
  close(read(run(d,c),'AnimalsToManure.DM'),38*.05+Number(verifiedMilk));
  assert.equal(calc(d).rows.find(r=>r.id==='animal-AnimalsToManure.C').cells[0].state,'finite');
 }
});
test('Feed evaluation: no implicit recognition of blank, conflicting, manual or zero-energy entries',()=>{
 const d=input(),p=d.tables.PRD[0],c=decl(d);
 const key='AnimalsToManure.DM';
 for(const dig of [undefined,{...c.digestion,confirmed:false},{...c.digestion,basis:'ME'},{...c.digestion,blankIds:[1]}]){
  const r=run(d,{...c,digestion:dig});
  assert.equal(at(r,key).reason,'transfer-confirm-dmd');close(read(r,'AnimalsToManure.N'),.634);
 }
 p.FeedEvaluationSystem='';
 assert.equal(read(run(d),key),null);
 c.digestion.blankIds=[1];close(read(run(d,c),key),20);
 p.VEM=0;assert.equal(read(run(d,c),key),null);
 c.digestion.zeroIds=[1];close(read(run(d,c),key),38*(1-210/1563)+1);
 const claims=claim(d);
 for(const id of ['animal-system-1','animal-zero-1','animal-dmd']){
  assert.equal(calc(d,{...claims,[id]:''}).rows.find(x=>x.id==='animal-'+key).cells[0].state,'unavailable');
 }
 p.FeedEvaluationSystem='DMI; ME (MJ); CP; DMD auto';
 assert.equal(at(run(d),key).reason,'transfer-no-dmd-profile');
 const z=input();delete z.tables.PRD[0].VEM;
 assert.equal(read(run(z),key),null);
 const y=input();y.tables.FRM[0].CalculateDMD=false;
 assert.equal(read(run(y),key),null);
 const x=input();x.tables.APR[0].ProductType='Meat';x.tables.ANM[0].Carcass=100;
 assert.equal(read(run(x),key),null);close(read(run(x),'AnimalsToManure.N'),.634);
});
test('Feed evaluation: independent intake and return paths, ordinary and self-supply units',()=>{
 const d=input(),crop=d.tables.PRD[0],milk=d.tables.APR[0];
 crop.FullSelfSupply=true;crop.ToAnimals=2;crop.ToBedding=3;
 const r=run(d);
 close(read(r,'AnimalsToManure.DM'),48.5);
 close(read(r,'AnimalsToManure.OM'),44.6);
 close(read(r,'AnimalsToManure.CPerHa'),8.92);
 milk.Production=.2;milk.ToHomeUse=0;
 close(read(run(d),'AnimalsToManure.DM'),48.5);
 milk.ToAnimals=0;close(read(run(d),'AnimalsToManure.DM'),47.5);
 crop.FeedLoss=100;close(read(run(d),'AnimalsToManure.DM'),0);
});
