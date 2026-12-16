import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateDirectNpk,NPK_DIRECT_DECLARATION,NPK_DIRECT_SCOPE,NPK_DIRECT_UNITS}
  from '../farmdesign-nutrients/engines/native-npk-direct.js';

function fixture(){
  const farmId=21001,row=attrs=>({FrmID:farmId,...attrs});
  const product=p=>row({FullSelfSupply:false,ToSoil:0,ToAnimals:0,ToBedding:0,ToHomeUse:0,ToBurning:0,
    ToFireWood:0,ToEnergyProduction:0,...p});
  const tables={
    FRM:[row({Fixation_N2O_EF:.1,Deposition_N2O_EF:.05})],
    ENV:[row({EnvID:1,NDeposition:6,PDeposition:2,KDeposition:3,NonSymbFixation:1.25,ErosionAmount:.2,
      ErosionNContent:.15,ErosionPContent:.08,ErosionKContent:.5,BulkDensity:1800})],
    ROT:[row({RotID:3})],RCR:[{RcrID:2,RotID:3,CrpID:4,Area:2},{RcrID:6,RotID:3,CrpID:5,Area:1}],
    CRP:[row({CrpID:4,NFixation:8}),row({CrpID:5,NFixation:4})],
    PRD:[product({PrdID:7,CrpID:4,FreshYield:1000,DMContent:50,NContent:1.5,PContent:.2,KContent:1.1,ToSoil:12}),
      product({PrdID:8,CrpID:5,FreshYield:300,DMContent:20,NContent:2,PContent:.4,KContent:2,
        ToSoil:1,ToAnimals:2,FullSelfSupply:true})]
  };
  const d={schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,
    provenance:{version:'4.21.7.0',kind:'only-fabricated'},runtimeOptions:{networkMetrics:'None'},tables};
  return {d,decl:{schema:NPK_DIRECT_DECLARATION,coverage:'complete-same-farm-year-npk-components',
    units:{...NPK_DIRECT_UNITS},areaHa:3,tableCounts:Object.fromEntries(Object.entries(tables).map(([k,v])=>[k,v.length])),
    nonProductActivityIds:[],unallocatedSelfSupplyIds:[]}};
}
const vals=r=>Object.fromEntries(r.metrics.map(m=>[m.key,m]));
const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-10,value+' != '+expected);
const matches=code=>e=>e.code===code;
test('Every supported raw component and its annual area intensity agree with a fabricated hand case',()=>{
  const {d,decl}=fixture(),original=structuredClone(d);
  const r=evaluateDirectNpk(d,decl),byKey=vals(r);
  const expected={'Deposition.N':17.1,'Deposition.P':6,'Deposition.K':9,'Fixation.N':18,'NonSymbFixation.N':3.75,
    'Erosion.N':11.7,'Erosion.P':6.24,'Erosion.K':39,'UptakeCrops.N':-1.8,'UptakeCrops.P':2.24,
    'UptakeCrops.K':12.2,'GreenManure.P':.104,'GreenManure.K':.532};
  assert.equal(r.scope,NPK_DIRECT_SCOPE);assert.equal(r.metrics.length,26);
  for(const [k,v] of Object.entries(expected)){
    const element=k.split('.').at(-1);
    near(byKey[k].value,v);near(byKey[k+'PerHa'].value,v/3);
    assert.equal(byKey[k].unit,'kg '+element+'/year');
    assert.equal(byKey[k+'PerHa'].unit,'kg '+element+'/ha/year');
  }
  assert.equal(r.native,false);assert.equal(r.nativeParity,false);assert.equal(r.searchEligible,false);
  assert.deepEqual(d,original);
  d.tables.ENV[0].BulkDensity=900;
  assert.equal(vals(evaluateDirectNpk(d,decl))['Erosion.N'].value,byKey['Erosion.N'].value);
});
test('Unresolved nutrient constraints show dependencies without any guessed value or status',()=>{
  const {d,decl}=fixture(),r=evaluateDirectNpk(d,decl);
  assert.equal(r.unresolvedPointers.length,6);
  for(const p of r.unresolvedPointers)assert.ok(p.key.startsWith('sNPK:NutrientFlow.')&&p.status==='unavailable'&&p.value===null);
  const p=r.unresolvedPointers.find(x=>x.key==='sNPK:NutrientFlow.SoilLosses:P');
  assert.deepEqual(p.unresolvedDependencies,['TotalManure.P']);
  const n=r.unresolvedPointers.find(x=>x.key==='sNPK:NutrientFlow.SoilLosses:N');
  assert.deepEqual(n.unresolvedDependencies,['GreenManure.N','TotalManure.N']);
  assert.ok(!Object.keys(vals(r)).some(k=>k.includes('Balance')||k.includes('SoilLosses')));
});
test('Related inputs are not replaced by zero when missing; independent components still appear',()=>{
  const {d,decl}=fixture();
  delete d.tables.FRM[0].Deposition_N2O_EF;
  delete d.tables.PRD[0].PContent;
  d.tables.ENV[0].ErosionNContent=null;
  const byKey=vals(evaluateDirectNpk(d,decl));
  for(const k of ['Deposition.N','Erosion.N','UptakeCrops.P','GreenManure.P'])
    assert.equal(byKey[k].value,null,k);
  near(byKey['Deposition.P'].value,6);
  near(byKey['Erosion.K'].value,39);
  near(byKey['UptakeCrops.N'].value,-1.8);
  assert.equal(byKey['GreenManure.N'],undefined);
});
test('The area and annual coverage are declared independently; inputs from another farm or version are rejected',()=>{
  for(const [change,code] of [
    [(d,c)=>c.areaHa=2,'farm-area-confirmation'],
    [(d,c)=>c.units.elementContent='as P2O5','unit-and-year-confirmation'],
    [(d,c)=>c.coverage='assumed','unit-and-year-confirmation'],
    [d=>d.provenance.version='4.21.5.0','document-scope'],
    [d=>d.runtimeOptions.networkMetrics='All','document-scope'],
    [d=>d.tables.PRD[1].FrmID++,'mixed-farm'],
    [d=>d.tables.RCR[1].RotID++,'rotation-crop-ledger'],
    [(d,c)=>c.tableCounts.PRD++,'ledger-PRD'],
    [d=>d.tables.PRD[1].PrdID=7,'row-PRD'],
    [d=>d.tables.PRD[1].CrpID=2,'product-crop-ledger']
  ]){
    const {d,decl}=fixture();change(d,decl);
    assert.throws(()=>evaluateDirectNpk(d,decl),matches(code),code);
  }
});
test('No-product activities and unallocated full self-supply must be separately confirmed',()=>{
  const {d,decl}=fixture();
  d.tables.PRD[1].ToSoil=0;d.tables.PRD[1].ToAnimals=0;
  assert.throws(()=>evaluateDirectNpk(d,decl),matches('confirm-self-supply-allocation'));
  decl.unallocatedSelfSupplyIds=[8];
  near(vals(evaluateDirectNpk(d,decl))['GreenManure.P'].value,.024);
  d.tables.PRD.pop();decl.tableCounts.PRD--;decl.unallocatedSelfSupplyIds=[];
  assert.throws(()=>evaluateDirectNpk(d,decl),matches('confirm-non-product-activity'));
  decl.nonProductActivityIds=[5];
  near(vals(evaluateDirectNpk(d,decl))['UptakeCrops.P'].value,2);
});

test('the browser contract requires all six ledger declarations, a matching area and explicit allocations',async()=>{
 const {calculateComponent,specification}=await import('../farmdesign-nutrients/bridge.js');
 const {input}=await import('../farmdesign-nutrients/demo.mjs');
 const d=input(),calc=c=>calculateComponent('directNpk',d,c);
 const claims=Object.fromEntries(specification('directNpk',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
 for(const key of Object.keys(claims))assert.throws(()=>calc({...claims,[key]:''}),matches('confirmation'));
 assert.throws(()=>calc({...claims,area:'0'}),matches('area'));
 assert.throws(()=>calc({...claims,area:'3'}),matches('npk-area'));
 d.tables.PRD[0].FullSelfSupply=true;
 for(const k of ['ToBedding','ToAnimals'])d.tables.PRD[0][k]=0;
 assert.throws(()=>calc(claims),matches('confirmation'));
 claims['npk-product-1']='confirmed';
 delete d.tables.ENV[0].KDeposition;
 const report=calc(claims);
 assert.equal(report.rows.length,13);
 assert.ok(report.rows.find(r=>r.id==='npk-Deposition.K').cells.every(c=>c.state==='unavailable'&&c.value===null));
 assert.equal(report.rows.find(r=>r.id==='npk-GreenManure.K').cells[0].value,0);
 d.tables.PRD[0].FrmID++;assert.throws(()=>calc(claims),matches('npk-input'));
 d.provenance.version='4.21.5.0';assert.throws(()=>calc(claims),matches('version'));
});
