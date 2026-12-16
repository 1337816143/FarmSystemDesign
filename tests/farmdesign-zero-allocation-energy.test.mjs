/** Fabricated methane allocation and reference rows only. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {syntheticAnnualExample} from './fixtures/farmdesign-annual-synthetic.mjs';
import {digest} from '../src/farmdesign/document.js';
import {projectDecisionInputs} from '../src/farmdesign/native-decision-contract.js';
import {objectiveFields,objectiveDeclaration} from '../src/farmdesign/native-objective-forms.js';
import {reviewTrialWithObjectives} from '../src/farmdesign/native-objective-review.js';
import {ENERGY_CONFIRMATION,ZERO_ENERGY_CONFIRMATION,ENERGY_OBJECTIVE,
  reviewCropEnergyObjective,compareArchivedCropEnergy} from '../src/farmdesign/annual-crop-energy-objective.js';

function fixture(weighted=true){
  const d=syntheticAnnualExample().data,t=d.tables;
  Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8});
  t.MAN=[{ManID:4,FrmID:d.farmId,FractionToBiogas:0,FractionToFirewood:0,FractionToSoil:1}];
  Object.assign(t.PRD[0],{PrdID:23,AshContent:20,ToEnergyProduction:0,ToHomeUse:75,FullSelfSupply:weighted,DegradationRateEP:.5});
  d.optimization={
    variables:[{DvrID:27,CasID:d.farmId,EntityType:'CropProduct',Variable:'ToEnergyProduction',ObjID:23,
      Minimum:0,Maximum:40,ExactUse:false}],
    indicators:[{OuvID:18,CasID:d.farmId,EntityType:'EnergyFlow',ObjName:'EnergyProduction',Variable:'TotalEnergyProduced',
      Constrain:false,Direction:1,Weight:0,Objective:true,Original:654321}]
  };
  return d;
}
const answers=d=>Object.fromEntries(objectiveFields(d,'cropEnergy').fields.map(f=>[f.key,'confirmed']));
const approve=async d=>objectiveDeclaration(d,'cropEnergy',answers(d),await digest(d));
const request=async(d,changes=[])=>({changes,inputDigest:await digest(d),farmId:d.farmId});

test('an explicit zero takes its own confirmation and cannot be inferred from a stored objective',async()=>{
  const d=fixture(),form=answers(d),q=await request(d);
  assert.equal(form['methane-zero'],'confirmed');
  delete form['methane-zero'];
  await assert.rejects(objectiveDeclaration(d,'cropEnergy',form,q.inputDigest),{code:'incomplete-objective-form'});
  const c=await approve(d);assert.equal(c.schema,ZERO_ENERGY_CONFIRMATION);
  await assert.rejects(reviewCropEnergyObjective(d,{...c,confirmedZeroAllocation:false}),{code:'energy-scope-unconfirmed'});
  const old={...c,schema:ENERGY_CONFIRMATION};delete old.confirmedZeroAllocation;
  await assert.rejects(reviewCropEnergyObjective(d,old),{code:'no-positive-crop-energy'});
  const empty=await reviewTrialWithObjectives(d,q);
  assert.equal(empty.objectives.rows[0].value,null);
  const audit=await reviewTrialWithObjectives(d,q,{cropEnergy:c}),row=audit.objectives.rows[0];
  assert.equal(row.value,0);assert.equal(row.unit,'MJ/year');assert.equal(row.limitStatus,null);
  assert.equal(audit.objectives.counts.measured,1);assert.equal(audit.review.counts.constraints,0);
  assert.equal(await digest(d),q.inputDigest);assert.equal(d.optimization.indicators[0].Original,654321);
});

test('switching a weight or an annual amount off and on requires a new input-bound declaration each time',async()=>{
  for(const weighted of [true,false]){
    const d=fixture(weighted),c=await approve(d);
    const unit=weighted?'relative-weight':'kg DM';
    const q=await request(d,[{id:27,unit,value:25}]);
    const e=(await projectDecisionInputs(d,q)).document;
    await assert.rejects(reviewCropEnergyObjective(e,c),{code:'stale-energy-confirmation'});
    await assert.rejects(reviewCropEnergyObjective(e,{...c,sourceInputDigest:await digest(e)}),{code:'invalid-zero-crop-allocation'});
    assert(!Object.hasOwn(answers(e),'methane-zero'));
    const positive=await approve(e);
    assert.equal(positive.schema,ENERGY_CONFIRMATION);
    const trial=await reviewTrialWithObjectives(d,q,{cropEnergy:positive});
    assert(Math.abs(trial.objectives.rows[0].value-180.432)<1e-9);
    await assert.rejects(reviewCropEnergyObjective(d,positive),{code:'stale-energy-confirmation'});
    assert.equal((await reviewCropEnergyObjective(d,c)).value,0);
  }
});

test('unknown sources, invalid coefficients or no usable allocation control cannot produce a structural zero',async()=>{
  for(const change of [
    t=>delete t.PRD[0].ToEnergyProduction,t=>t.PRD[0].ToEnergyProduction=null,t=>t.PRD[0].ToEnergyProduction='0',
    t=>t.PRD[0].ToBurning=Number.MIN_VALUE,t=>t.PRD[0].ToFireWood=1,t=>t.PRD[0].ToSoil=null,
    t=>t.PRD[0].ToHomeUse=0,t=>t.PRD[0].AshContent=100,t=>t.PRD[0].DMContent=0,
    t=>t.PRD[0].FreshYield=0,t=>t.PRD[0].DegradationRateEP=0,t=>t.PRD[0].DegradationRateEP=null,
    t=>t.MAN[0].FractionToBiogas=Number.MIN_VALUE,t=>t.MAN[0].FractionToFirewood=1,
    t=>t.MAN[0].FractionToSoil=.9,t=>t.MAN=[],t=>t.FRM[0].LowerHeatingValueCH4=null,
    t=>t.FRM[0].ProportionCH4inBiogas=0,t=>t.RCR[0].Area=0,
    (_,v)=>v[0].Minimum=1,(_,v)=>v[0].Maximum=0,(_,v)=>v[0].ExactUse=true,
    (_,v)=>v[0].ObjID++,(_,v)=>v.length=0
  ]){
    const d=fixture(),c=await approve(d);
    change(d.tables,d.optimization.variables);
    c.sourceInputDigest=await digest(d);
    assert(objectiveFields(d,'cropEnergy').blocked,String(change));
    await assert.rejects(reviewCropEnergyObjective(d,c),e=>!!e.code,String(change));
  }
});

test('a positive assignment that degrades to no gas, or underflows, is not a zero allocation',async()=>{
  const d=fixture(false);
  d.tables.PRD[0].ToEnergyProduction=1;
  d.tables.PRD[0].DegradationRateEP=0;
  await assert.rejects(reviewCropEnergyObjective(d,await approve(d)),{code:'no-positive-crop-energy'});
  d.tables.PRD[0].DegradationRateEP=.5;
  d.tables.PRD[0].ToEnergyProduction=Number.MIN_VALUE;
  assert(!Object.hasOwn(answers(d),'methane-zero'));
  await assert.rejects(reviewCropEnergyObjective(d,await approve(d)),{code:'no-positive-crop-energy'});
  d.tables.PRD[0].ToEnergyProduction=1e-16;
  const tiny=await reviewCropEnergyObjective(d,await approve(d));
  assert(tiny.value>0&&tiny.value<1e-8);
});

function syntheticPair(){
  const d=fixture(),version='4.21.7.0',hash='b'.repeat(64);
  d.provenance={version,archiveSHA256:hash,farmDBSHA256:hash,heuristicsDBSHA256:hash};
  const input=Buffer.from(JSON.stringify(d)),inputDigest=createHash('sha256').update(input).digest('hex');
  const identity={version,archiveSHA256:hash,hashes:Object.fromEntries(['Input/FarmDB.mdb','Input/de.mdb',
    'Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'].map(k=>[k,hash]))};
  const metric=(key,unit=null)=>({key,unit,native:true,value:0,status:'finite'});
  const slots={AmountCarbon:0,ResidueC:0,CH4Produced:0,EnergyProduced:0};
  const unused=()=>({...slots,Mass:{DM:0,OM:0,C:0,N:0,P:0,K:0}});
  const Energy={TotalEnergyProduced:0,CarbonLossField:0,Digestate:{...unused(),MineralN:0,OrganicN:0},
    EnergyCropProds:{23:{...slots,CropID:1}},EnergyManure:{4:{...unused(),ManureID:4}}};
  const products={100023:{ToEnergyProduction:0,ToBurning:0,ToFireWood:0}};
  const modules={Energy,ProductAmounts:{Products:products}};
  const metrics=[{...metric(ENERGY_OBJECTIVE,'MJ/year'),isObjective:true,direction:1}];
  const append=(o,path)=>{for(const [key,value] of Object.entries(o)){
    const name=path?path+'.'+key:key;
    if(typeof value==='object')append(value,name);
    else metrics.push({...metric(name,name==='Energy.TotalEnergyProduced'?'MJ/year':null),value});
  }};
  append(modules,'');
  const result={farmId:d.farmId,native:true,engineVersion:version,runtimeOptions:d.runtimeOptions,identity,
    inputDigest,metrics,constraints:[{key:ENERGY_OBJECTIVE,enabled:false,status:'finite',value:0}],modules};
  return {d,input,result,metrics,products,Energy,bytes:()=>Buffer.from(JSON.stringify(result))};
}

test('the zero objective must agree with its module, native exports and every source ledger exactly',async()=>{
  const p=syntheticPair();
  const r=await compareArchivedCropEnergy(p.input,p.bytes(),await approve(p.d));
  assert(r.objective.exact&&r.objective.sameSign&&r.products.every(v=>v.exact));
  for(const change of [
    q=>q.metrics[0].value=1e-15,q=>q.result.constraints[0].value=1e-15,
    q=>q.Energy.TotalEnergyProduced=1e-15,q=>q.Energy.EnergyCropProds[23].AmountCarbon=1e-15,
    q=>q.Energy.EnergyManure[4].Mass.C=1e-15,q=>q.products[100023].ToFireWood=1e-15,
    q=>q.products[100023].ToEnergyProduction=null,q=>delete q.products[100023].ToBurning,
    q=>q.Energy.Digestate.Mass.C=1e-15,q=>q.Energy.CarbonLossField=1e-15,
    q=>q.metrics.find(r=>r.key==='Energy.TotalEnergyProduced').unit='kWh/year',
    q=>q.metrics.find(r=>r.key.endsWith('.ToEnergyProduction')).value=Number.MIN_VALUE,
    q=>q.metrics.pop(),q=>q.metrics.push(q.metrics.at(-1)),
    q=>q.metrics.push({...q.metrics[0],key:'Energy.EnergyCropProds.227.EnergyProduced',value:.1}),
    q=>q.metrics.push({...q.metrics[0],key:'ProductAmounts.Products.109745.ToEnergyProduction',value:.1}),
    q=>q.metrics.find(r=>r.key.endsWith('.CropID')).value=3
  ]){
    const v=syntheticPair();change(v);
    await assert.rejects(compareArchivedCropEnergy(v.input,v.bytes(),await approve(v.d)),e=>!!e.code,String(change));
  }
});
