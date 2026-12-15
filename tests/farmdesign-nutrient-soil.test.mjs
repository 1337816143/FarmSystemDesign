import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateSoilOMComponents as om,evaluateNitrogenEmissions as gas}
  from '../farmdesign-nutrients/engines/soil-components.js';

// Synthetic farm. Two rotations share activity 11, a pond adds 0.5 ha,
// activity 13 has no area. Product rows must not multiply crop area.
function synthetic() {
  return {farmId:1,tables:{
    FRM:[{FrmID:1,Fixation_N2O_EF:.07,Deposition_N2O_EF:.04}],
    ENV:[{FrmID:1,ActiveOM:2,SoilDepth:.2,BulkDensity:1000,OmDegradationRate:2,
      MeanTemperature:9.5,MoistPeriodPf35:365,TextureFactor:1,NDeposition:7,NonSymbFixation:180}],
    ROT:[{RotID:1},{RotID:2}],
    RCR:[{RcrID:1,RotID:1,CrpID:11,Area:.5},{RcrID:2,RotID:2,CrpID:11,Area:1.5},
      {RcrID:3,RotID:2,CrpID:12,Area:.5},{RcrID:4,RotID:1,CrpID:13,Area:0}],
    CRP:[{CrpID:11,EffOrganicMatter:200,NFixation:15},{CrpID:12,EffOrganicMatter:0,NFixation:0},
      {CrpID:13}],
    PRD:[{CrpID:11,PrdID:1,ToSoil:420},{CrpID:11,PrdID:2,ToSoil:200}]
  }};
}
const omValues=d=>om(d).modules.SoilOMComponents;
const nValues=d=>gas(d).modules.NitrogenEmissions;
const near=(actual,expected)=>assert.ok(Number.isFinite(actual) &&
  Math.abs(actual-expected)<=1e-11*Math.max(1,Math.abs(expected)),actual+' vs '+expected);
const missing=report=>report.metrics.every(m=>m.status==='unavailable'&&m.value===null&&m.reason);

test('OM: 25,000 m² × 20 cm × 1 t/m³, 2% active, 2% decay',()=>{
  const d=synthetic(), baseline=structuredClone(d);
  const report=om(d,2.5);
  assert.equal(report.areaHa,2.5); assert.equal(report.trace.activeStockKgOM,100000);
  assert.deepEqual(omValues(d),{CropResidues:400,CropResiduesPerHa:160,
    SomBreakdown:2000,SomBreakdownPerHa:800});
  assert.equal(report.metrics[0].unit,'kg OM/year');
  assert.equal(report.metrics[1].unit,'kg OM/ha/year');
  assert.equal(report.native,false); assert.deepEqual(d,baseline);
});

test('OM: 10°C warming doubles SOM loss but halves retained EOM; negative °C accepted',()=>{
  const d=synthetic(), env=d.tables.ENV[0];
  for(const [temp,root,soil] of [[19.5,200,4000],[-.5,800,1000]]) {
    env.MeanTemperature=temp;
    near(omValues(d).CropResidues,root); near(omValues(d).SomBreakdown,soil);
  }
  Object.assign(env,{MeanTemperature:19.5,TextureFactor:.8,MoistPeriodPf35:73});
  near(omValues(d).CropResidues,1250); near(omValues(d).SomBreakdown,640);
});

test('OM: finite Celsius limits are local guards; no divide-by-zero or zero-day imputation',()=>{
  for(const temp of [-90,60]) {
    const d=synthetic(); d.tables.ENV[0].MeanTemperature=temp;
    assert.ok(om(d).metrics.every(m=>m.status==='finite'));
  }
  for(const [key,bad] of Object.entries({MeanTemperature:[-91,61,293.15,NaN,Infinity,'12',null],
    MoistPeriodPf35:[-1,0,1.25,366,undefined],TextureFactor:[0,-.1,Infinity]})) {
    for(const value of bad) {
      const d=synthetic(); d.tables.ENV[0][key]=value;
      assert.ok(missing(om(d))); near(nValues(d).FixationN,30);
    }
  }
});

test('OM: no soil at zero depth; reject only the affected component, not genuine zeros',()=>{
  const d=synthetic(), e=d.tables.ENV[0];
  Object.assign(e,{SoilDepth:0,OmDegradationRate:0});
  assert.equal(omValues(d).SomBreakdown,null); assert.equal(omValues(d).CropResidues,400);
  e.SoilDepth=.2;
  assert.equal(omValues(d).SomBreakdown,0);
  d.tables.CRP[0].EffOrganicMatter=null;
  assert.equal(omValues(d).CropResidues,null); assert.equal(omValues(d).SomBreakdown,0);
  d.tables.CRP[0].EffOrganicMatter=0;
  assert.equal(omValues(d).CropResidues,0);
  for(const [key,value] of [['ActiveOM',101],['OmDegradationRate',-1],['BulkDensity',0],
    ['BulkDensity',Number.MAX_VALUE]]) {
    const s=synthetic();s.tables.ENV[0][key]=value;
    assert.equal(omValues(s).SomBreakdown,null); near(omValues(s).CropResidues,400);
  }
});

test('N: fixed 30 kg, deposited 17.5 kg; 2.1/0.7 kg N as N₂O, not net N times EF',()=>{
  const d=synthetic(), copy=structuredClone(d);
  const r=gas(d,2.5), x=r.modules.NitrogenEmissions;
  near(x.FixationN,30); near(x.DepositionN,17.5);
  near(x.FixationNetN,27.9); near(x.DepositionNetN,16.8);
  near(x.FixationN2O,3.3); near(x.DepositionN2O,1.1);
  near(x.FixationCO2eq,1023); near(x.DepositionCO2eq,341);
  near(x.FixationCO2eqPerHa,409.2); near(x.DepositionCO2eqPerHa,136.4);
  assert.equal(r.metrics.find(m=>m.key.endsWith('.FixationN2O')).unit,'kg N₂O/year');
  assert.equal(r.metrics.find(m=>m.key.endsWith('.DepositionCO2eq')).unit,'kg CO₂eq/year');
  assert.equal(r.trace.historicalGWP_N2O,310);
  assert.equal(r.native,false); assert.deepEqual(d,copy);
  assert.ok(!('TotalEmissionCO2eq' in x));
});

test('N: no double counting of non-symbiotic fixation or residues; EF fractions, not percentages',()=>{
  const d=synthetic(), base=gas(d);
  d.tables.ENV[0].NonSymbFixation=1000; d.tables.PRD=[];
  assert.deepEqual(gas(d),base);
  d.tables.FRM[0].Deposition_N2O_EF=0; d.tables.FRM[0].Fixation_N2O_EF=1;
  near(nValues(d).DepositionN2O,0); near(nValues(d).DepositionNetN,17.5);
  near(nValues(d).FixationNetN,0);
  for(const invalid of [-1,7,undefined,'0.07',null,NaN,Infinity]) {
    d.tables.FRM[0].Fixation_N2O_EF=invalid;
    const x=nValues(d);
    assert.equal(x.FixationN2O,null); assert.equal(x.FixationNetN,null);
    assert.equal(x.FixationCO2eq,null); near(x.FixationN,30); near(x.DepositionNetN,17.5);
  }
  d.tables.CRP[0].NFixation=null;
  assert.equal(nValues(d).FixationN,null); near(nValues(d).DepositionN,17.5);
});

test('Common: reject inconsistent area, missing links, duplicate keys and foreign farm rows',()=>{
  for(const evaluate of [om,gas]) {
    for(const expected of [2,0,'2.5',null,NaN]) assert.ok(missing(evaluate(synthetic(),expected)));
    for(const alter of [
      t=>t.RCR[0].Area=-1,t=>t.RCR[0].Area=Infinity,t=>t.RCR[0].CrpID=99,t=>t.RCR[0].RotID=99,
      t=>t.CRP[0].FrmID=2,t=>t.CRP.push(t.CRP[0]),t=>t.RCR.push(t.RCR[0]),
      t=>t.RCR.forEach(r=>r.Area=0),t=>t.RCR=[],t=>delete t.ROT
    ]) {
      const d=synthetic(); alter(d.tables); assert.ok(missing(evaluate(d)));
    }
    assert.ok(missing(evaluate(null)));
  }
});
