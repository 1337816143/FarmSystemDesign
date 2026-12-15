import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateCropDigestion} from '../src/farmdesign/crop-digestion.js';

const examples=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm=()=>structuredClone(examples.find(d=>d.farmId===79));
const residue=d=>d.tables.PRD.find(p=>p.PrdID===3189);
const evaluate=d=>evaluateCropDigestion(d).modules.CropDigestion;
const near=(value,expected)=>assert.ok(Number.isFinite(value) && Math.abs(value-expected)<1e-8,
  String(value)+' ≠ '+expected);

function historicalPerturbation() {
  const d=farm(),t=d.tables;
  Object.assign(t.ENV.find(e=>e.EnvID===77),{IrrigationWater:2000});
  Object.assign(t.CRP.find(c=>c.CrpID===1192),{WaterDemand:200,Crop_CH4_EF:.5});
  Object.assign(t.ANM.find(a=>a.AnmID===444),{Enteric_CH4_EF:40,Manure_CH4_EF:.2});
  Object.assign(t.FRM[0],{ProportionCH4inBiogas:.6,LowerHeatingValueCH4:35.8,
    BioEnergyMicrobialEff:.35,BioEnergyMicrobialCtoN:12,NLossDigestionEP:.015,
    NLossDigestateAppl:.05,DigestateHumifCoeff:.3,Residue_N2O_EF:.01,
    Fixation_N2O_EF:.01,Deposition_N2O_EF:.01});
  Object.assign(residue(d),{ToEnergyProduction:100,DegradationRateEP:.5});
  return d;
}

test('crop-only digestion: four archived 4.21.5.0 benchmark values and mass balance',()=>{
  const d=historicalPerturbation(), snapshot=structuredClone(d), r=evaluateCropDigestion(d);
  assert.deepEqual(d,snapshot);
  assert.equal(r.native,false);
  assert.equal(r.scope,'crop-substrates-only');
  const c=r.modules.CropDigestion;
  // Archived perturbation: one active product, no manure fed to the digester.
  near(c.SubstrateDM,.1*5622*.929*100/101);
  near(c.SubstrateC,217.34245657425748);
  near(c.ResidueC,108.67122828712874);
  near(c.DegradedC+c.ResidueC,c.SubstrateC);
  near(c.CH4Produced,121.71177568158417);
  near(c.EnergyProduced,4357.281569400713);
  assert.equal(r.metrics.find(m=>m.key==='CropDigestion.CH4Produced').unit,'m³ CH₄ (STP)/year');
  assert.ok(!r.metrics.some(m=>m.key.startsWith('Energy.Total')));
});

test('independent destinations, changed weights, changes in area and reversion',()=>{
  const d=historicalPerturbation(), p=residue(d), initial=evaluate(d).EnergyProduced;
  d.tables.RCR.find(r=>r.CrpID===1193).Area=.2;
  near(evaluate(d).EnergyProduced,2*initial);
  d.tables.RCR.find(r=>r.CrpID===1193).Area=.1;
  near(evaluate(d).EnergyProduced,initial);
  p.ToBurning=100;
  near(evaluate(d).SubstrateDM,.1*5622*.929*.5);
  p.FullSelfSupply=false;
  near(evaluate(d).SubstrateDM,100);
  near(evaluate(d).SubstrateC,100*(1-.066)*.45);
  p.DegradationRateEP=0;
  near(evaluate(d).EnergyProduced,0);
});

test('zero substrate is distinct from missing allocations, missing heating value and invalid factors',()=>{
  const d=farm();
  assert.ok(evaluateCropDigestion(d).metrics.every(m=>m.value===0));
  const trial=historicalPerturbation();
  trial.tables.FRM[0].LowerHeatingValueCH4=0;
  near(evaluate(trial).CH4Produced,121.71177568158417);
  assert.equal(evaluate(trial).EnergyProduced,null);
  trial.tables.FRM[0].ProportionCH4inBiogas=60;
  assert.equal(evaluate(trial).CH4Produced,null);
  near(evaluate(trial).ResidueC,108.67122828712874);
  residue(trial).DegradationRateEP=1.5;
  assert.equal(evaluate(trial).DegradedC,null);
  residue(trial).AshContent=null;
  assert.equal(evaluate(trial).SubstrateC,null);
  residue(trial).ToEnergyProduction=null;
  assert.equal(evaluate(trial).SubstrateDM,null);
  delete trial.tables.PRD;
  assert.ok(evaluateCropDigestion(trial).metrics.every(m=>m.status==='unavailable' && m.value===null));
});

test('two substrates are additive, and co-digestion is never mislabeled as whole-farm output',()=>{
  const d=historicalPerturbation(), t=d.tables;
  const duplicate={...residue(d),PrdID:95001};
  t.PRD.push(duplicate);
  t.MAN[0].FractionToBiogas=.1;
  const r=evaluateCropDigestion(d);
  near(r.modules.CropDigestion.EnergyProduced,2*4357.281569400713);
  assert.ok(r.warnings.some(w=>w.includes('Manure')));
  assert.ok(r.metrics.every(m=>m.key.startsWith('CropDigestion.')));
});
