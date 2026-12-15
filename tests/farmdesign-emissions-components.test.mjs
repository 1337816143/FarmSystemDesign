import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {evaluateEmissionsComponents} from '../src/farmdesign/emissions-components.js';

const cases=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm=()=>structuredClone(cases.find(d=>d.farmId===79));
const terms=d=>evaluateEmissionsComponents(d).modules.EmissionsComponents;
const near=(value,expected)=>assert.ok(Number.isFinite(value) && Math.abs(value-expected)<1e-8,
  String(value)+' ≠ '+expected);

function responseScenario() {
  const d=farm(),t=d.tables;
  Object.assign(t.ENV.find(e=>e.EnvID===77),{IrrigationWater:2000});
  Object.assign(t.CRP.find(c=>c.CrpID===1192),{WaterDemand:200,Crop_CH4_EF:.5});
  Object.assign(t.ANM.find(a=>a.AnmID===444),{Enteric_CH4_EF:40,Manure_CH4_EF:.2});
  Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8,
    BioEnergyMicrobialEff:.35,BioEnergyMicrobialCtoN:12,NLossDigestionEP:.015,
    NLossDigestateAppl:.05,DigestateHumifCoeff:.3,Residue_N2O_EF:.01,
    Fixation_N2O_EF:.01,Deposition_N2O_EF:.01});
  Object.assign(t.PRD.find(p=>p.PrdID===3189),{ToEnergyProduction:100,DegradationRateEP:.5});
  return d;
}

test('six-source change matches the archived aggregate change, not its absolute GHG total',()=>{
  const base=farm(),trial=responseScenario(), snapshot=structuredClone(trial);
  const a=terms(base), b=terms(trial);
  assert.deepEqual(trial,snapshot);
  near(a.CoveredSubtotal,5797.9161235780575);
  near(b.CropCH4,.7*.5); near(b.EntericCH4,40); near(b.ManureCH4,.2);
  near(b.DepositionN2O,20*1.165*.01*44/28);
  near(b.FertilizerN2O,a.FertilizerN2O);
  near(b.ToBurningDM-a.ToBurningDM,-.1*5622*.929*100/101);
  // Original .5: Mg CO2eq/year. Independent subtotal: kg CO2eq/year.
  near(b.CoveredSubtotal-a.CoveredSubtotal,(7.861201548306375-7.55532112945941)*1000);
  assert.ok(a.CoveredSubtotal<7.55532112945941*1000);
  assert.equal(evaluateEmissionsComponents(trial).scope,'six-source-subtotal-only');
});

test('field burning follows allocated dry matter, applies the 0.8 factor once and converts g to kg',()=>{
  const d=farm(), t=d.tables;
  for(const r of t.PRD) if(r.ToBurning) Object.assign(r,{ToBurning:0,ToSoil:1});
  Object.assign(t.PRD[0],{FullSelfSupply:false,ToBurning:1000});
  const a=terms(d);
  near(a.CombustedDM,800); near(a.BurningCO2,1212);
  near(a.BurningCO,73.6); near(a.BurningCH4,2.16); near(a.BurningN2O,.056); near(a.BurningNOx,2);
  near(a.CoveredSubtotal,1212+2.16*21+(.056+a.FertilizerN2O)*310);
});

test('fertilizer calculation is application specific; losses and missing schedules block the subtotal',()=>{
  const d=farm(),f=d.tables.FRT[0];
  near(terms(d).FertilizerN2O,223.3949*.02*44/28);
  f.AppliedNitrogen_N2O_EF=.01;
  near(terms(d).FertilizerN2O,(223.3949*.02-529.69*.13*.01)*44/28);
  f.ApplicationLoss=.15;
  assert.equal(terms(d).FertilizerN2O,null);
  assert.equal(terms(d).CoveredSubtotal,null);
  f.ApplicationLoss=0; d.tables.CFR=[];
  assert.equal(terms(d).CoveredSubtotal,null);
  near(terms(d).ToBurningDM,2840.94666);
});

test('unknown is not zero, unsupported herds do not disable crop terms',()=>{
  const d=responseScenario();
  d.tables.ARR=[{ArrID:1,AnmID:444,RepID:445}];
  assert.equal(terms(d).EntericCH4,null); assert.equal(terms(d).CoveredSubtotal,null);
  near(terms(d).CropCH4,.35);
  d.tables.ARR=[]; d.tables.FRM[0].Deposition_N2O_EF=10;
  assert.equal(terms(d).DepositionN2O,null); near(terms(d).ManureCH4,.2);
  const r=evaluateEmissionsComponents(farm());
  assert.ok(r.warnings.some(w=>w.includes('entered as zero')));
  assert.ok(r.metrics.every(m=>m.key.startsWith('EmissionsComponents.')));
  assert.ok(!r.metrics.some(m=>m.key.endsWith('TotalEmissionCO2eq')));
});
