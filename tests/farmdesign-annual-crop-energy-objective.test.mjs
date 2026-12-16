import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {digest} from '../src/farmdesign/document.js';
import {ENERGY_CONFIRMATION,ENERGY_OBJECTIVE,ENERGY_UNITS,reviewCropEnergyObjective,compareArchivedCropEnergy}
  from '../src/farmdesign/annual-crop-energy-objective.js';

function example(){
  const d=syntheticAnnualExample().data,t=d.tables;
  Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8});
  t.MAN=[{ManID:4,FrmID:d.farmId,FractionToBiogas:0,FractionToFirewood:0}];
  Object.assign(t.PRD[0],{PrdID:31,AshContent:20,ToHomeUse:75,ToEnergyProduction:25,
    DegradationRateEP:.5,FullSelfSupply:true});
  d.optimization={variables:[],indicators:[{OuvID:14,CasID:d.farmId,EntityType:'EnergyFlow',
    ObjName:'EnergyProduction',Variable:'TotalEnergyProduced',Objective:true,Direction:1,Weight:0,
    Constrain:false,Original:90909}]};
  return d;
}
async function declaration(d){
  return {schema:ENERGY_CONFIRMATION,sourceInputDigest:await digest(d),units:{...ENERGY_UNITS},
    completeAnnualCoverage:true,noOtherEnergySources:true,
    tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
    certifiedNoProductCropIds:[]};
}
const run=async d=>reviewCropEnergyObjective(d,await declaration(d));
const near=(a,b)=>assert(Math.abs(a-b)<1e-12,JSON.stringify([a,b]));

test('gross methane objective from 25 kg DM/year, not the stored Original or a feed ration',async()=>{
  const d=example(),old=structuredClone(d),r=await run(d);
  assert.deepEqual(d,old);
  const row=r.byProduct[0];
  assert.equal(row.PrdID,31);assert.equal(row.SubstrateDM,25);
  near(row.SubstrateC,9); near(row.DegradedC,4.5);near(row.ResidueC,4.5);near(row.CH4Produced,5.04);
  near(row.EnergyProduced,180.432);near(r.value,180.432);assert.equal(r.unit,'MJ/year');
  assert.equal(r.outputIndicator.direction,'max');assert.equal(r.outputIndicator.weight,0);
  assert(!r.native&&!r.nativeParity&&!r.searchEligible&&!r.verifiedForEdits&&!r.completeEnergyLedger);
  assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.ranking,'not-assessed');
  assert.equal(r.sourceInputDigest,await digest(d));
  d.optimization.indicators[0].Original=1;
  near((await run(d)).value,180.432);
});

test('self-supply weights respond to all areas; a fixed annual destination stays fixed',async()=>{
  const d=example(),t=d.tables,p=t.PRD[0];
  t.ROT.push({...t.ROT[0],RotID:2});
  t.RCR.push({RcrID:19,RotID:2,CrpID:1,Area:4});
  near((await run(d)).value,541.296);
  p.ToHomeUse=3;p.ToEnergyProduction=1;
  near((await run(d)).value,541.296);
  p.FullSelfSupply=false;
  near((await run(d)).value,7.21728);
  t.RCR[0].Area=0;t.RCR[1].Area=2.5;
  near((await run(d)).value,7.21728);
  p.ToEnergyProduction=20;
  near((await run(d)).value,144.3456);
  p.ToEnergyProduction=0;
  await assert.rejects(run(d),{code:'no-positive-crop-energy'});
});

test('shared parent crop, identical names and multiple products retain their own identities',async()=>{
  const d=example(),t=d.tables,p=t.PRD[0];
  p.Name='same';
  t.PRD.push({...p,PrdID:98,ToHomeUse:50,ToEnergyProduction:50},{...p,PrdID:25,ToEnergyProduction:0});
  const r=await run(d);near(r.value,541.296);
  assert.deepEqual(r.byProduct.map(x=>[x.PrdID,x.SubstrateDM]),[[31,25],[98,50],[25,0]]);
  t.PRD.reverse();near((await run(d)).value,541.296);
});

test('standalone confirmations cannot substitute a different basis or survive input edits',async()=>{
  const d=example(),c=await declaration(d);
  for(const bad of [null,{...c,completeAnnualCoverage:1},{...c,noOtherEnergySources:false},
    {...c,extra:1},{...c,units:{...c.units,area:'m2'}},{...c,tableCounts:{...c.tableCounts,MAN:0}},
    {...c,certifiedNoProductCropIds:[1]}]) await assert.rejects(reviewCropEnergyObjective(d,bad));
  const deferred=reviewCropEnergyObjective(d,c);d.tables.RCR[0].Area=4;c.noOtherEnergySources=false;
  near((await deferred).value,180.432);
  c.noOtherEnergySources=true;
  await assert.rejects(reviewCropEnergyObjective(d,c),{code:'stale-energy-confirmation'});
  near((await run(d)).value,360.864);
});

test('require the exact list of active crop IDs without a product',async()=>{
  const d=example(),t=d.tables;
  t.CRP.push({...t.CRP[0],CrpID:22});
  t.RCR.push({...t.RCR[0],CrpID:22,RcrID:177});
  await assert.rejects(run(d),{code:'energy-crop-coverage'});
  const c=await declaration(d);c.certifiedNoProductCropIds.push(22);
  near((await reviewCropEnergyObjective(d,c)).value,180.432);
  c.certifiedNoProductCropIds.push(22);
  await assert.rejects(reviewCropEnergyObjective(d,c),{code:'energy-crop-coverage'});
});

test('unknown, misidentified, zero or mixed fuel inputs and non-objective roles never enter this diagnostic',async()=>{
  for(const change of [
    d=>d.provenance.version='4.21.5.0',d=>d.runtimeOptions.networkMetrics='Other',
    d=>d.tables.MAN=[],d=>delete d.tables.MAN[0].FractionToBiogas,d=>d.tables.MAN[0].FractionToBiogas=.1,
    d=>d.tables.MAN[0].FractionToFirewood=.2,d=>d.tables.MAN[0].FrmID++,
    d=>d.tables.PRD[0].ToBurning=1,d=>d.tables.PRD[0].ToFireWood=1,d=>d.tables.PRD[0].AshContent=null,
    d=>d.tables.PRD[0].FullSelfSupply=1,d=>d.tables.PRD[0].ToEnergyProduction='25',
    d=>d.tables.PRD[0].ToBedding=-1,d=>d.tables.PRD[0].DegradationRateEP=50,
    d=>d.tables.PRD[0].DegradationRateEP=null,d=>d.tables.PRD[0].CrpID=5,d=>d.tables.PRD[0].FreshYield=1e50,
    d=>d.tables.PRD.push({...d.tables.PRD[0]}),d=>d.tables.RCR.push({...d.tables.RCR[0],RcrID:122}),
    d=>d.tables.RCR[0].Area=0,d=>d.tables.RCR[0].Area=1e15,d=>d.tables.FRM[0].LowerHeatingValueCH4=0,
    d=>d.tables.FRM[0].ProportionCH4inBiogas=60,d=>d.tables.FRM[0].ProportionCH4inBiogas=null,
    d=>delete d.tables.PST,d=>Object.assign(d.tables.PRD[0],{ToEnergyProduction:0,ToHomeUse:0}),
    d=>d.optimization.indicators[0].Variable='Other',d=>d.optimization.indicators[0].Objective=false,
    d=>d.optimization.indicators[0].Direction=-1,d=>d.optimization.indicators[0].Weight=null,
    d=>Object.assign(d.optimization.indicators[0],{Constrain:true,Minimum:0,Maximum:12}),
    d=>d.optimization.indicators.push({...d.optimization.indicators[0],OuvID:22})
  ]){
    const d=example();change(d);
    await assert.rejects(run(d),e=>!!e.code,String(change));
  }
});

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function pair(){
  const d=example(),version='4.21.7.0',hash='c'.repeat(64);
  d.provenance={version,archiveSHA256:hash,farmDBSHA256:hash,heuristicsDBSHA256:hash};
  const input=Buffer.from('\ufeff'+JSON.stringify(d,null,2));
  const metric={key:ENERGY_OBJECTIVE,native:true,status:'finite',value:180.432,
    unit:'MJ/year',isObjective:true,direction:1};
  const c={key:ENERGY_OBJECTIVE,status:'finite',value:180.432,enabled:false};
  const crop={CropID:1,AmountCarbon:9,ResidueC:4.5,CH4Produced:5.04,EnergyProduced:180.432};
  const manure={ManureID:4,Mass:{DM:0,OM:0,C:0,N:0,P:0,K:0},AmountCarbon:0,ResidueC:0,
    CH4Produced:0,EnergyProduced:0};
  const Energy={EnergyManure:{4:manure},EnergyCropProds:{31:crop},TotalEnergyProduced:180.432};
  const result={farmId:d.farmId,native:true,engineVersion:version,runtimeOptions:d.runtimeOptions,
    inputDigest:sha(input),metrics:[metric],constraints:[c],
    identity:{version,archiveSHA256:hash,hashes:Object.fromEntries([
      'Input/FarmDB.mdb','Input/de.mdb','Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'
    ].map(k=>[k,hash]))},modules:{Energy}};
  return {d,input,result,metric,c,crop,manure,Energy,bytes:()=>Buffer.from(JSON.stringify(result))};
}
test('paired reference and source bytes: normalization cannot replace the raw hash',async()=>{
  const {d,input,crop,bytes}=pair(),confirm=await declaration(d);
  const q=await compareArchivedCropEnergy(input,bytes(),confirm);
  assert(q.objective.withinTolerance&&q.objective.sameSign);
  assert(q.products.length===4&&q.products.every(x=>x.productId===31&&x.sameSign&&x.withinTolerance));
  assert.equal(q.rawInputDigest,sha(input));assert.equal(q.rawOutputDigest,sha(bytes()));
  assert.equal(q.sourceInputDigest,await digest(d));assert.notEqual(q.sourceInputDigest,q.rawInputDigest);
  await assert.rejects(compareArchivedCropEnergy(input.slice(3),bytes(),confirm),{code:'original-input-hash'});
  crop.ResidueC=0;
  const bad=await compareArchivedCropEnergy(input,bytes(),confirm);
  assert(bad.objective.withinTolerance);
  assert.deepEqual(bad.products.filter(x=>!x.withinTolerance&&!x.sameSign).map(x=>x.key),['ResidueC']);
});
test('a coherent but different output stays different, not used in the calculation',async()=>{
  const p=pair();
  p.metric.value=p.c.value=p.Energy.TotalEnergyProduced=p.crop.EnergyProduced=219;
  const q=await compareArchivedCropEnergy(p.input,p.bytes(),await declaration(p.d));
  assert.equal(q.objective.reference,219);near(q.objective.value,180.432);
  assert(!q.objective.withinTolerance&&q.objective.sameSign);
  assert.equal(q.products.filter(r=>!r.withinTolerance).length,1);
});
test('missing or contradictory reference units, roles, products or manure terms cannot pass',async()=>{
  for(const change of [
    p=>p.metric.unit=null,p=>p.metric.unit='MJ',p=>p.metric.direction=-1,p=>p.metric.isObjective=false,
    p=>p.c.enabled=true,p=>p.c.value=0,p=>p.result.metrics.push({...p.metric}),p=>p.result.identity.archiveSHA256='e'.repeat(64),
    p=>p.Energy.TotalEnergyProduced=99,p=>p.crop.CropID=31,p=>delete p.crop.ResidueC,
    p=>p.crop.AmountCarbon=-.01,p=>p.crop.EnergyProduced=9,p=>p.Energy.EnergyCropProds={1:p.crop},
    p=>p.Energy.EnergyCropProds[77]=p.crop,p=>delete p.Energy.EnergyManure,
    p=>p.manure.ManureID=31,p=>p.manure.Mass=0,p=>delete p.manure.Mass.P,
    p=>p.manure.Mass.OM=.01,p=>p.manure.ResidueC=.001,p=>p.manure.EnergyProduced=1
  ]){
    const p=pair();change(p);
    await assert.rejects(compareArchivedCropEnergy(p.input,p.bytes(),await declaration(p.d)),e=>!!e.code,String(change));
  }
});

test('independent dry-matter, carbon and volume arithmetic over mixed use plans',async()=>{
  // Deterministic synthetic inputs: no private seed or original optimization population.
  let s=937;
  const next=()=>((s=s*48271%2147483647)/2147483647);
  for(let i=0;i<64;i++){
    const d=example(),t=d.tables,f=t.FRM[0];
    f.ProportionCH4inBiogas=.3+.5*next();
    f.LowerHeatingValueCH4=30+12*next();
    t.ROT.push({...t.ROT[0],RotID:3});
    t.CRP.push({...t.CRP[0],CrpID:11});
    const a=1+4*next(),b=.1+3*next(),c=.1+2*next();
    t.RCR[0].Area=a;
    t.RCR.push({RcrID:3,RotID:3,CrpID:1,Area:b},{RcrID:4,RotID:3,CrpID:11,Area:c});
    let gross=0;
    t.PRD=Array.from({length:5},(_,j)=>{
      const p={...t.PRD[0],PrdID:83+j,CrpID:j<3?1:11,FreshYield:300+2000*next(),
        DMContent:12+65*next(),AshContent:2+13*next(),DegradationRateEP:next(),
        ToHomeUse:15*next(),ToAnimals:5*next(),ToSoil:5*next(),ToBedding:5*next(),
        FullSelfSupply:j%2===0,ToEnergyProduction:j===3?0:5*next()};
      const share=p.ToEnergyProduction/(p.ToAnimals+p.ToSoil+p.ToHomeUse+p.ToBedding+p.ToEnergyProduction);
      const kg=p.FullSelfSupply?(j<3?a+b:c)*p.FreshYield*p.DMContent*.01*share:p.ToEnergyProduction;
      const kgCH4=kg*(100-p.AshContent)*.0045*p.DegradationRateEP*f.ProportionCH4inBiogas*16/12;
      gross+=kgCH4*22.4/16*f.LowerHeatingValueCH4;
      return p;
    });
    const r=await run(d);
    assert.equal(r.byProduct.length,5);
    assert(Math.abs(r.value-gross)<1e-10+Math.abs(gross)*1e-13);
    assert.equal(r.byProduct[3].EnergyProduced,0);
  }
});

test('an exact zero and a tiny positive are distinguishable even within a numerical tolerance',async()=>{
  const p=pair();p.d.tables.PRD.push({...p.d.tables.PRD[0],PrdID:33,ToEnergyProduction:0});
  const input=Buffer.from(JSON.stringify(p.d));
  p.result.inputDigest=sha(input);
  p.Energy.EnergyCropProds[33]={CropID:1,AmountCarbon:1e-12,ResidueC:1e-12,CH4Produced:0,EnergyProduced:0};
  const r=await compareArchivedCropEnergy(input,p.bytes(),await declaration(p.d));
  assert.equal(r.products.length,8);
  const carbon=r.products.find(x=>x.productId===33&&x.key==='AmountCarbon');
  assert(carbon.withinTolerance&&!carbon.sameSign&&!carbon.exact);
});
