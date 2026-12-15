import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {evaluateAccounting} from '../src/farmdesign/accounting.js';
import {evaluateEmissionsComponents} from '../src/farmdesign/emissions-components.js';
import {evaluateSoilStudy,verifySoilStudyInput,SOIL_PROFILE} from '../src/farmdesign/soil-balances.js';

const examples=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm=(id=79)=>structuredClone(examples.find(x=>x.farmId===id));
const run=d=>evaluateSoilStudy(d,{profile:SOIL_PROFILE});
const terms=d=>run(d).modules.SoilStudy;
const near=(x,y,tol=1e-8)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=tol,x+' ≠ '+y);
const unavailable=r=>{
  assert.equal(r.trace,null);
  assert.ok(r.metrics.length>0&&r.metrics.every(m=>m.status==='unavailable'&&m.value===null&&m.reason));
  assert.ok(Object.values(r.modules.SoilStudy).every(v=>v===null));
};

test('study profile opt-in, separate namespace and no mutation of the input or base application',()=>{
  const d=farm(),snapshot=structuredClone(d);
  unavailable(evaluateSoilStudy(d)); unavailable(evaluateSoilStudy(d,{profile:'other'}));
  const result=run(d);
  assert.deepEqual(d,snapshot);
  assert.equal(result.native,false); assert.equal(result.scope,'study-only');
  assert.ok(result.metrics.every(m=>m.key.startsWith('SoilStudy.')&&m.status==='finite'&&m.unit&&m.source));
  assert.ok(result.warnings.some(w=>w.includes('P/K')));
  assert.deepEqual(result.trace.unlistedCropIDs,[1200]);
  assert.deepEqual(Object.keys(result.modules),['SoilStudy']);
  assert.equal(evaluateAccounting(d).modules.OmBalance.Balance,null);
  assert.equal(evaluateAccounting(d).modules.GHGs.TotalEmissionCO2eq,null);
});

test('historical DK79 raw OM and unit conversion; NP80 hand calculation, not a second native target',()=>{
  const dk=terms(farm()), np=terms(farm(80));
  // Archived tests/farmdesign_native.py: OmBalance.Balance is whole-farm kg/year.
  near(dk.OmBalance,.328029642750721,1e-10);
  near(dk.OmBalancePerHa,.328029642750721/1.165,1e-10);
  near(np.OmBalance,.10815766726221908,1e-10);
  near(np.OmBalancePerHa,.10815766726221908/.636,1e-10);
  assert.equal(Math.round(dk.OmBalancePerHa),0);
  assert.equal(Math.round(np.OmBalancePerHa),0);
});

test('Ditzler et al. A2/A3: six distinct NPK residuals within printed precision',()=>{
  for(const [id,targets] of [[79,[237.13,73.81,144.68]],[80,[336.86,27,490.32]]]){
    const {trace:t,modules:{SoilStudy:s}}=run(farm(id));
    for(const [i,k] of ['N','P','K'].entries()){
      const value=s['Residual'+k+'PerHa'];
      near(value,targets[i],.005);
      near(value*t.areaHa,s['Residual'+k]);
    }
    if(id===80) assert.notEqual(Math.round(s.ResidualNPerHa),333); // Table 1 conflict
  }
});

test('manure N stages, mass conservation, negative microbial release, no off-farm correction duplicated',()=>{
  for(const id of [79,80]){
    const {trace:{flows,manure:m,feed:f}}=run(farm(id));
    near(m.fecalN+m.urineN+flows.N.animalProduct,f.intakeN);
    near(f.intakeN+f.feedLossN,flows.N.feed);
    near(m.organicN+m.mineralN,m.producedN+m.excretionLoss);
    near(m.producedN-m.storageLoss,m.appliedN);
    near(m.appliedN-m.applicationLoss,flows.N.manureToSoil);
    near(m.volatilizedN,m.excretionLoss+m.storageLoss+m.applicationLoss);
    near(m.release,id===79?7.7796300928668405:-4.1750494803669485);
  }
});

test('manure N₂O plus the six-source component result matches one historical DK79 aggregate',()=>{
  const d=farm(),s=terms(d);
  const other=evaluateEmissionsComponents(d).modules.EmissionsComponents;
  near(s.ManureProductionN2O,121.72553888611169*.01*44/28);
  near(s.ManureApplicationN2O,113.45536140619164*.02*44/28);
  near(s.ManureVolatilizationN2O,12.121364142253059*.01*44/28);
  near(s.ManureN2OSubtotal,1757.4050058813582);
  near((s.ManureN2OSubtotal+other.CoveredSubtotal)/1000,7.55532112945941,1e-11);
  assert.ok(!Object.hasOwn(s,'TotalEmissionCO2eq'));
  for(const m of d.tables.MAN) m.AppliedNitrogen_N2O_EF=0;
  const changed=terms(d);
  near(s.ManureN2OSubtotal-changed.ManureN2OSubtotal,s.ManureApplicationN2O*310);
  near(changed.ResidualN,s.ResidualN); near(changed.OmBalance,s.OmBalance);
});

test('counterfactuals: fertilizer dose, atmospheric deposition, residue input, active organic matter',()=>{
  const d=farm(),t=d.tables, base=terms(d);
  const link=t.CFR.find(r=>r.CrpID===1192&&r.FrtID===337);
  link.Amount+=10;
  const fertilized=terms(d);
  near(fertilized.ResidualN-base.ResidualN,.7*10*.08);
  near(fertilized.ResidualP-base.ResidualP,.7*10*.052284);
  near(fertilized.ResidualK-base.ResidualK,.7*10*.0166);
  near(fertilized.OmBalance,base.OmBalance);
  t.ENV[0].NDeposition+=2;
  near(terms(d).ResidualNPerHa-fertilized.ResidualNPerHa,2);
  const g=275/365*2**((23.08-9.5)/10);
  t.CRP.find(r=>r.CrpID===1192).EffOrganicMatter+=100;
  near(terms(d).OmBalance-base.OmBalance,70/g);
  t.ENV[0].ActiveOM+=.1;
  near(terms(d).OmBalance-base.OmBalance,70/g-1.165*.001*.2*10000*1000*.015*g);
});

test('ash accounting uses both fuelwood and burning, and no nitrogen returned by that route',()=>{
  const d=farm(80), prior=terms(d);
  for(const r of d.tables.PRD) if(r.ToFireWood) r.ToFireWood=0;
  const after=terms(d);
  near(prior.ResidualP-after.ResidualP,2515*.0007);
  near(prior.ResidualK-after.ResidualK,2515*.0048);
  near(prior.ResidualN,after.ResidualN);
  const burnt=d.tables.PRD.find(r=>r.ToBurning>0);
  burnt.ToHomeUse=burnt.ToBurning; burnt.ToBurning=0;
  assert.ok(terms(d).ResidualP<after.ResidualP);
  near(terms(d).ResidualN,after.ResidualN);
});

test('renamed and reordered rows are re-evaluated as scenarios; no hard-coded names',()=>{
  const d=farm(), s=terms(d);
  for(const table of Object.values(d.tables)) {
    table.reverse();
    for(const r of table) {
      if(Object.hasOwn(r,'Name')) r.Name='test';
    }
  }
  const next=terms(d);
  for(const key in s) near(next[key],s[key]);
});

test('fail closed on unsupported or incomplete treatment, product, environmental and herd records',()=>{
  const edits=[
    t=>{t.PRD.find(r=>r.PrdID===3187).DMContent=0;},t=>{t.APR[0].DMContent=0;},
    t=>{t.FRT[0].DMContent=0;}, t=>{t.ANM[0].Whereabouts='0|0|0|8760';},
    t=>{t.ANM[0].FarmManagementString=0;},t=>{t.APR.shift();},t=>{t.PRD.pop();},
    t=>{t.APR[0].AnmID=447;},t=>{t.CFR.pop();}, t=>{t.PRD[0].CrpID=1193;},
    t=>{delete t.MAN;}, t=>{delete t.CMR;},t=>{delete t.ARR;},
    t=>{t.MAN[1].DegradationRateOxic=.42;}, t=>{t.MAN[0].FractionToSoil=.5;},
    t=>{t.MAN[0].FractionToBiogas=.5;},t=>{t.MAN[0].MineralNLossOxic=null;},
    t=>{t.MAN.pop();},t=>{t.ANM[0].FarmManagementString='True';},
    t=>{t.ANM[0].ReplacementRate=.06;},t=>{t.ANM[0].Whereabouts='0|0|0|0';},
    t=>{t.APR[0].ToAnimals=1;}, t=>{t.APR[0].MarketableProportion=.5;},
    t=>{t.APR[0].Production=500;}, t=>{t.FRM[0].CalculateDMD=false;},
    t=>{t.FRM[0].EnergyUnit='kJ';}, t=>{t.CFR=[];}, t=>{t.FRT[0].ApplicationLoss=.1;},
    t=>{t.ENV[0].ErosionAmount=.1;},t=>{t.ENV[0].MoistPeriodPf35=0;},
    t=>{t.ENV[0].OMDegradationRate=0;delete t.ENV[0].OmDegradationRate;},
    t=>{t.ENV[0].MeanTemperature=1e70;},t=>{t.CRP[0].NFixation=1;},
    t=>{t.PRD[0].NContent=null;}, t=>{t.PRD[0].ToSoil=1;},
    t=>{t.PRD[0].ToBedding=1;},t=>{t.PRD[0].ToEnergyProduction=1;},
    t=>{t.PRD.find(r=>r.ToAnimals).VEM=1500;}, t=>{t.PRD.find(r=>r.ToAnimals).FeedLoss=null;},
    t=>{t.RCR.forEach(r=>r.Area=0);}
  ];
  for(const edit of edits){ const d=farm();edit(d.tables);unavailable(run(d)); }
});

test('unknown or nonuniform manure emission factors disable the impacted component, never become zeros',()=>{
  const d=farm();
  for(const f of [null,.05,2]){
    d.tables.MAN[0].Volatilization_N2O_EF=f;
    const s=terms(d);
    assert.equal(s.ManureVolatilizationN2O,null);assert.equal(s.ManureN2OSubtotal,null);
    assert.ok(s.ManureApplicationN2O>0&&s.OmBalance>0);
  }
});

test('invalid native documents fail validation before any arithmetic',()=>{
  const d=farm();
  d.tables.PRD[0].NContent=101;
  assert.throws(()=>run(d),/NContent/);
  const e=farm();e.tables.APR[0].AnmID=-1000;
  assert.throws(()=>run(e),/AnmID/);
});

test('same ID, imported, edited and copied metadata do not assert bundled author input',async()=>{
  for(const id of [79,80]){
    const d=farm(id);
    const original=await verifySoilStudyInput(d,{origin:'bundled'});
    assert.equal(original.inputKind,'matches-bundled-input');
    for(const origin of [undefined,'edited','imported']) {
      const r=await verifySoilStudyInput(d,{origin});
      assert.equal(r.inputKind,'scenario'); assert.equal(r.matchesBundledDocument,false);
    }
    const before=terms(d);
    d.tables.ENV[0].KDeposition+=5;
    assert.equal((await verifySoilStudyInput(d,{origin:'bundled'})).inputKind,'scenario');
    assert.equal(run(d).inputKind,'scenario');
    near(terms(d).ResidualKPerHa-before.ResidualKPerHa,5);
    const unrelated=farm(id);
    unrelated.optimization={};
    assert.equal((await verifySoilStudyInput(unrelated,{origin:'bundled'})).inputKind,'scenario');
    const forged=farm(id);
    forged.provenance.farmDBSHA256='0'.repeat(64);
    unavailable(run(forged));
    assert.equal((await verifySoilStudyInput(forged,{origin:'bundled'})).inputKind,'scenario');
  }
  const d=farm(80);
  assert.ok(run(d).warnings.some(m=>m.includes('off-farm')));
  d.tables.ANM[0].Whereabouts='8760|0|0|0'; unavailable(run(d));
});

