import assert from 'node:assert/strict';
import test from 'node:test';
import {input} from '../farmdesign-nutrients/demo.mjs';
import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';
import {evaluateFarmGateNpk,FARM_GATE_SCHEMA,FARM_GATE_SCOPE,FARM_GATE_UNITS,
 FARM_GATE_ASSUMPTIONS} from '../farmdesign-nutrients/engines/annual-farm-gate.js';

const claims=d=>({dormantHerdIds:[],schema:FARM_GATE_SCHEMA,coverage:FARM_GATE_SCOPE,
 units:{...FARM_GATE_UNITS},assumptions:{...FARM_GATE_ASSUMPTIONS},
 tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
 areaHa:2.5,nonProductActivityIds:[2],unallocatedFullSelfSupplyProductIds:[],
 checkSavedLimits:true,limitUnits:'elemental-kg-per-ha-per-year'});
const run=(d,c=claims(d))=>evaluateFarmGateNpk(d,c);
const metric=(r,k)=>r.metrics.find(x=>x.key===k);
const value=(r,k)=>metric(r,k).value;
const close=(x,y)=>assert(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-11);
const confirm=d=>Object.fromEntries(specification('farmGate',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
const expectError=(d,c,code)=>assert.throws(()=>run(d,c),e=>!code||e.code===code);

test('NPK farm gate: each element has its own annual inputs, outputs, difference and intensity',()=>{
 const d=input(),before=structuredClone(d),r=run(d);
 assert.deepEqual(d,before);
 assert.equal(r.native,false);assert.equal(r.nativeParity,false);assert.equal(r.searchEligible,false);
 assert.equal(r.wholeFarmFeasibility,'not-assessed');assert.equal(r.ranking,'not-assessed');
 assert.equal(new Set(r.metrics.map(x=>x.key)).size,24);
 const expected={
  N:{incoming:7+14.3+57.9+3.125+.054,home:.1,outgoing:3.8+.08+.1},
  P:{incoming:3.4+5+.036,home:.0475,outgoing:.57+.02+.0475},
  K:{incoming:1.2+7.5+.018,home:.041,outgoing:.95+.04+.041}
 };
 for(const [e,{incoming,home,outgoing}] of Object.entries(expected)){
  for(const [name,annual] of Object.entries({ExportHouseholdManure:home,Inputs:incoming,Outputs:outgoing,Balance:incoming-outgoing})){
   for(const intensity of [false,true]){
    const x=metric(r,name+'.'+e+(intensity?'PerHa':''));
    assert.equal(x.status,'finite');assert.equal(x.reason,null);
    assert.equal(x.unit,'kg '+e+(intensity?'/ha/year':'/year'));close(x.value,intensity?annual/2.5:annual);
   }
  }
  const share=r.efficiency.find(x=>x.element===e);
  assert.equal(share.unit,'%');close(share.value,100*outgoing/incoming);
 }
 assert.equal(r.efficiency.length,3);
 assert.deepEqual(Object.keys(r.trace[1].inputs),['ImportCrops','AnimalProductImportToHousehold','ImportManure','Deposition']);
});
test('NPK farm gate: internal transfers are not new purchases; household imports appear on both sides',()=>{
 const d=input(),base=run(d);d.tables.APR[1].ToHomeUse+=4;
 const more=run(d);
 for(const [e,rate] of [['N',.03],['P',.02],['K',.01]]){
  const delta=4*.3*rate;
  for(const key of ['Inputs','Outputs','ExportHouseholdManure'])
   close(value(more,key+'.'+e)-value(base,key+'.'+e),delta);
  close(value(more,'Balance.'+e),value(base,'Balance.'+e));
 }
 d.tables.CFR[0].Amount*=3;
 assert.deepEqual(more,run(d));
 d.tables.PRD[0].ToBedding-=10;d.tables.PRD[0].ToHomeUse+=10;
 const other=run(d);close(value(other,'ExportHouseholdManure.N')-value(more,'ExportHouseholdManure.N'),.2);
 close(value(other,'Inputs.N'),value(more,'Inputs.N'));
});
test('NPK farm gate: field application is not purchase, own manure retained is not an export',()=>{
 const d=input(),r=run(d);
 d.tables.MAN[0].FullSelfSupply=false;
 d.tables.CFR=[];
 assert.deepEqual(r,run(d));
 d.tables.FRT[0].Amount+=2;
 const changed=run(d);
 close(value(changed,'Inputs.N')-value(r,'Inputs.N'),.1);
 close(value(changed,'Balance.P')-value(r,'Balance.P'),.05);
 close(value(changed,'Outputs.K'),value(r,'Outputs.K'));
});
test('NPK farm gate: positive fertilizer purchases with zero dry matter withhold 15 values, no limit verdict',()=>{
 const d=input();d.tables.FRT[1].DMContent=0;
 const r=run(d);
 assert.equal(r.metrics.filter(x=>x.value===null).length,12);
 assert(r.efficiency.every(x=>x.value===null&&x.reason==='gate-zero-DM'));
 assert(r.bounds.every(x=>x.value===null&&x.status==='unavailable'));
 assert.equal(metric(r,'Outputs.K').status,'finite');
 assert.equal(metric(r,'Balance.KPerHa').reason,'gate-zero-DM');
 assert.equal(metric(r,'ExportHouseholdManure.P').status,'finite');
 d.tables.FRT=[];d.tables.CFR=[];
 assert.equal(metric(run(d),'Balance.N').reason,'gate-no-purchases');
});
test('NPK farm gate: negative balances are signed; efficiency can exceed 100%; zero denominator withheld',()=>{
 const d=input();d.tables.FRT.forEach(x=>x.KContent=0);d.tables.ENV[0].KDeposition=.05;
 const r=run(d);
 assert(value(r,'Balance.K')<0);assert(r.efficiency[2].value>100);assert.equal(r.bounds[2].status,'below');
 d.tables.ENV[0].KDeposition=0;d.tables.APR[1].ToHomeUse=0;
 const zero=run(d);assert.equal(value(zero,'Inputs.K'),0);assert(value(zero,'Balance.K')<0);
 assert.equal(zero.efficiency[2].reason,'gate-zero-denominator');assert.equal(zero.efficiency[2].value,null);
});
test('NPK farm gate: unknown or hidden household and manure flows are not assumed away',()=>{
 for(const change of [
  d=>d.tables.HHD.push({...d.tables.HHD[0],HhdID:2}),d=>d.tables.HMR[0]._Number=2,
  d=>d.tables.HMR[0].HhdID=3,d=>d.tables.HHD[0].HouseholdToManure=.1,
  d=>d.tables.MAN[1].FractionToFirewood=.5,d=>d.tables.MAN[0].FractionToSoil=.98,
  d=>d.tables.MAN[1].ProducedAtSite='Y',d=>d.tables.MAN[1].ProportionAtSite=.8,
  d=>d.tables.MAN[0].FractionToBiogas=.1,d=>d.tables.MAN[0].FullSelfSupply=null,
  d=>d.tables.CMR.push({CmrID:1,ManID:1,CrpID:1,Amount:12}),
  d=>d.tables.PRD[0].ToBurning=1,d=>d.tables.PRD[0].ToFireWood=2,
  d=>d.optimization.householdReturns=1,d=>d.optimization.extraLedger={amount:5},
  d=>d.auxiliaryTables={other:[{quantity:1}]},d=>d.runtimeOptions.extraFlow=2,d=>d.householdReturns=true,
  d=>d.tables.ANM[0].Whereabouts='7100|1460|0|200',
  d=>d.tables.ANM[0].Whereabouts='0|0|0|0',d=>d.tables.ANM[0].Whereabouts='9000|0|0|0',
  d=>d.tables.ANM[0].LengthGrazingPeriod=2,d=>d.tables.ANM[0].OffFarmString='0@0',
  d=>d.tables.CFR[0].FrtID=88,d=>d.tables.FRT[0].FrmID+=100,
  d=>d.tables.HHD[0].FrmID++,d=>d.tables.MAN[0].FrmID++,
  d=>d.runtimeOptions.networkMetrics='Unverified',d=>d.provenance.version='4.21.5.0'
 ]){
  const d=input();change(d);assert.throws(()=>run(d),undefined,String(change));
 }
});
test('NPK farm gate: all unit, coverage and annual scope declarations are explicit',()=>{
 const d=input();
 for(const key of Object.keys(FARM_GATE_ASSUMPTIONS)){
  const c=claims(d);delete c.assumptions[key];expectError(d,c,'gate-confirmation');
 }
 const unknown=claims(d);unknown.extraHouseholdReturn=1;expectError(d,unknown,'gate-confirmation');
 const truthy=claims(d);truthy.checkSavedLimits='true';expectError(d,truthy,'gate-confirmation');
 const changed=claims(d);changed.units.nutrients='N, P2O5, K2O';expectError(d,changed,'gate-confirmation');
 const stale=claims(d);stale.tableCounts.FRT--;expectError(d,stale);
 const missing=claims(d);missing.nonProductActivityIds=[];expectError(d,missing);
 const area=claims(d);area.areaHa=3;expectError(d,area,'transfer-area');
 const confirmation=claims(d);confirmation.dormantHerdIds=[1];expectError(d,confirmation,'gate-inactive-herd');
});
test('NPK farm gate: inactive herd row needs explicit confirmation and no activity',()=>{
 const d=input();
 d.tables.ANM.push({...d.tables.ANM[0],AnmID:2,AnmNumber:0,Weight:0,EDMFactor:0,Whereabouts:'0|0|0|0',LengthGrazingPeriod:0});
 const c=claims(d);expectError(d,c,'gate-inactive-herd');c.dormantHerdIds=[2];
 close(value(run(d,c),'Balance.N'),value(run(input()),'Balance.N'));
 d.tables.ANM[1].AnmNumber=1;expectError(d,c,'gate-inactive-herd');
});
test('NPK farm gate: incomplete composition, competing home/feed uses and negative excretion stay unresolved',()=>{
 const d=input();d.tables.APR[0].ToHomeUse=35;
 const shortage=run(d);assert(shortage.metrics.every(x=>x.value===null));
 const u=input();u.tables.APR[0].NContent=null;
 assert.equal(value(run(u),'Balance.N'),null);assert.notEqual(value(run(u),'Balance.K'),null);
 const p=input();p.tables.APR[0].NContent=80;
 assert.equal(metric(run(p),'Balance.N').reason,'gate-animal-ledger');
 assert.equal(metric(run(p),'Balance.P').status,'finite');
 const f=input();f.tables.FRT[1].PContent=null;
 assert.equal(value(run(f),'Inputs.P'),null);assert.notEqual(value(run(f),'Inputs.N'),null);
});
test('NPK farm gate: only exact saved balance bounds, inclusive and per ha, no stale Original substitution',()=>{
 const d=input(),r=run(d);
 assert.deepEqual(r.bounds.map(b=>b.status),['above','within','below']);
 for(const row of d.optimization.indicators){
  row.Original=-9876;row.Minimum=row.Maximum=value(r,'Balance.'+row.Variable+'PerHa');
 }
 assert(run(d).bounds.every(b=>b.status==='within'));
 const absent=claims(d);absent.checkSavedLimits=false;assert.deepEqual(run(d,absent).bounds,[]);
 const bad=claims(d);bad.limitUnits='kg/farm/year';expectError(d,bad,'gate-limit-basis');
 d.optimization.indicators[0].ObjName='NutrientFlow.SoilLosses';d.optimization.indicators[1].Objective=true;
 d.optimization.indicators[1].Constrain=false;d.optimization.indicators[1].Direction=1;
 assert.equal(run(d).bounds.length,1);
 d.optimization.indicators[2].CasID+=1;expectError(d,claims(d),'different-case');
 const other=input();other.optimization.indicators[0].Minimum=1e120;
 expectError(other,claims(other),'invalid-limits');
});
test('NPK farm gate: public bridge requires independent confirmations, exposes limits only by opt-in',()=>{
 const d=input(),base=confirm(d);
 for(const f of specification('farmGate',d).fields.filter(x=>x.required)){
  const incomplete={...base};delete incomplete[f.key];
  assert.throws(()=>calculateComponent('farmGate',d,incomplete),e=>e.code==='confirmation');
 }
 const result=calculateComponent('farmGate',d,base);
 assert.equal(result.rows.length,12);assert.equal(result.groups.length,3);
 assert.deepEqual(result.groups.map(g=>g.bounds.status),['above','within','below']);
 delete base['gate-limits'];assert(calculateComponent('farmGate',d,base).groups.every(g=>g.bounds===null));
 const gap=input();gap.tables.FRT[0].DMContent=0;
 const blocked=calculateComponent('farmGate',gap,confirm(gap));
 assert(blocked.groups.every(g=>g.ratio.state==='unavailable'&&g.bounds.status==='unavailable'));
 assert.equal(blocked.rows.flatMap(x=>x.cells).filter(c=>c.state==='finite').length,12);
});
