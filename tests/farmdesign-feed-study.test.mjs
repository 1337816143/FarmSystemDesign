import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {evaluateFeedStudy as evaluate} from '../src/farmdesign/feed-study.js';

const cases=JSON.parse(readFileSync(new URL('../data/farmdesign/author-cases-2019.json',import.meta.url),'utf8')).cases;
const farm=(id=79)=>structuredClone(cases.find(d=>d.farmId===id));
const terms=d=>evaluate(d).modules.StudyFeed;
const round=x=>Number(x.toFixed(2));
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,String(a)+' ≠ '+b);

test('paper A2/A3: exactly seven of eight rounded comparison values; DK grazing energy unresolved',()=>{
  let matched=0, disputed=[];
  for(const [id,published] of [[79,[-.95,4.04,-71.37,-4.79]],[80,[-12.48,-3.24,-27.74,-4.35]]]) {
    const d=farm(id), original=structuredClone(d), r=evaluate(d);
    assert.deepEqual(d,original);
    assert.equal(r.native,false);assert.equal(r.metrics.length,20);
    assert.equal(new Set(r.metrics.map(m=>m.key)).size,20);
    assert.ok(r.metrics.every(m=>m.key.startsWith('StudyFeed.')&&m.unit&&m.labelEn&&m.labelZh&&m.source));
    assert.deepEqual(r.rows.map(v=>[v.period,v.kind,v.unit]),[
      ['Grazing','DM','SV'],['Grazing','Energy','VEM'],['NonGrazing','DM','SV'],['NonGrazing','Energy','VEM']]);
    for(const [i,v] of r.rows.entries()) {
      assert.equal(v.status,'finite');
      assert.equal(v.comparison.field,v.kind==='DM'?'EDM':'TDN');
      assert.equal(v.comparison.unit,v.kind==='DM'?'kg SV':'kVEM');
      near(v.comparison.supplied,v.supplied/(v.kind==='DM'?1:1000));
      near(v.comparison.required,v.required/(v.kind==='DM'?1:1000));
      near(v.deviationPct,100*(v.supplied/v.required-1));
      if(round(v.deviationPct)===published[i])matched++;
      else disputed.push([id,v.period,v.kind,round(v.deviationPct),v.validation]);
    }
  }
  assert.equal(matched,7);
  assert.deepEqual(disputed,[[79,'Grazing','Energy',3.87,'disputed-reference']]);
});

test('DK uses fractional pasture hours and a single activity correction; saturation load is not physical dry mass',()=>{
  const d=farm(), r=evaluate(d), g=r.modules.StudyFeed.Grazing;
  near(g.EnergyMaintenance,365*250**.75*50.88*(1+.2*1170/8760));
  near(g.EnergyGrowth,0);near(g.EnergySupplied,1245162.99672);
  near(g.EnergyDeviationPct,3.868164083737069);
  near(g.OfferedDM,2105.2144);near(g.NetDM,1995.31368);
  near(g.IntakeLoad,2259.56736);near(g.IntakeCapacity,365*250*2.5/100);
  near(r.rows[0].netKgDM,g.NetDM);assert.notEqual(r.rows[0].supplied,r.rows[0].netKgDM);
  assert.ok(r.warnings.some(m=>m.includes('ANM 444')));
  assert.ok(r.warnings.some(m=>m.includes('ANM 447')));
  assert.equal(r.metrics.find(m=>m.key==='StudyFeed.Grazing.EnergyDeviationPct').validation,'disputed-reference');
  const herd=d.tables.ANM.find(x=>x.AnmID===444);
  herd.Whereabouts='8760|0|0|0';
  near(terms(d).Grazing.EnergyMaintenance,365*250**.75*50.88);
  near(terms(d).NonGrazing.EnergyMaintenance,r.modules.StudyFeed.NonGrazing.EnergyMaintenance);
});

test('NP applies the study-specific off-farm correction to grazing days, not an arbitrary half-year split',()=>{
  const d=farm(80),r=evaluate(d),s=r.modules.StudyFeed;
  const herd=(period,id)=>r.audit.herds.find(h=>h.period===period&&h.AnmID===id);
  near(herd('Grazing',451).animalDays,365*(1-2419/8760));
  near(herd('NonGrazing',448).animalDays,365*25);
  near(herd('Grazing',448).animalDays,0);
  near(herd('NonGrazing',450).growthVEM,365*5*40**.75*.05*438.356);
  near(s.Grazing.IntakeCapacity,6733.349375);near(s.NonGrazing.IntakeCapacity,4954.875);
  assert.ok(r.warnings.some(w=>w.includes('APR 479')));
  assert.ok(r.warnings.some(w=>w.includes('Off-farm hours')));
});

test('seasonal reallocation conserves dry-matter, saturation and energy supply across periods',()=>{
  const d=farm(80), a=terms(d);
  d.tables.PRD.find(x=>x.PrdID===3245).FractionNonGrazPeriod=.32;
  const b=terms(d);
  near(a.Grazing.OfferedDM-b.Grazing.OfferedDM,6000*.2);
  near(b.NonGrazing.NetDM-a.NonGrazing.NetDM,6000*.2*.95);
  near(a.Grazing.EnergySupplied-b.Grazing.EnergySupplied,6000*.2*.95*629);
  for(const key of ['OfferedDM','NetDM','IntakeLoad','EnergySupplied'])
    near(a.Grazing[key]+a.NonGrazing[key],b.Grazing[key]+b.NonGrazing[key]);
  const feed=evaluate(d).audit.feed;
  near(feed.filter(x=>x.PrdID===3245).reduce((v,x)=>v+x.netKgDM,0),5700);
});

test('activity area changes home-produced feed, not fixed purchases; self-supply uses effective kg DM',()=>{
  const d=farm(), a=evaluate(d);
  const get=(r,id)=>r.audit.feed.filter(x=>x.PrdID===id).reduce((s,x)=>s+x.offeredKgDM,0);
  const p=d.tables.PRD.find(x=>x.PrdID===3187);
  const active=d.tables.RCR.filter(x=>x.CrpID===p.CrpID);
  const expected=active.reduce((s,x)=>s+x.Area,0)*p.FreshYield*p.DMContent/100;
  near(get(a,3187),expected);
  p.ToAnimals*=5;near(get(evaluate(d),3187),expected);
  for(const x of active)x.Area*=.5;
  const b=evaluate(d);near(get(b,3187),expected*.5);near(get(b,3200),3700);
  d.tables.PRD.find(x=>x.PrdID===3200).FeedLoss=100;
  assert.ok(evaluate(d).audit.feed.filter(x=>x.PrdID===3200).every(v=>v.netKgDM===0));
});

test('zero demand leaves supply visible, ratios unavailable rather than false zero',()=>{
  const d=farm();
  d.tables.ANM.find(x=>x.AnmID===444).AnmNumber=0;
  const r=evaluate(d),g=r.modules.StudyFeed.Grazing;
  near(g.IntakeCapacity,0);near(g.EnergyRequired,0);near(g.IntakeLoad,2259.56736);
  assert.equal(g.IntakeDeviationPct,null);assert.equal(g.EnergyDeviationPct,null);
  assert.ok(r.rows.slice(0,2).every(row=>row.status==='unavailable'&&row.reason));
  assert.equal(r.rows[2].status,'finite');
});

test('out-of-profile dates, units, missing data, invalid hours, milk and growth assumptions fail closed',()=>{
  for(const change of [
    d=>{delete d.provenance;},d=>{d.tables.FRM[0].EnergyUnit='MJ';},
    d=>{delete d.tables.ARR;},d=>{d.tables.ARR=[{ArrID:1,AnmID:444,RepID:445}];},
    d=>{d.tables.PRD.find(p=>p.PrdID===3187).DMContent=0;},
    d=>{d.tables.PRD.find(p=>p.PrdID===3200).FeedLoss=101;},
    d=>{d.tables.PRD.find(p=>p.PrdID===3200).VEM=1e308;},
    d=>{d.tables.PRD.find(p=>p.PrdID===3200).FractionNonGrazPeriod=-.1;},
    d=>{d.tables.PRD.find(p=>p.PrdID===3200).SaturationValue=null;},
    d=>{d.tables.APR[0].ProductType='Milk';},d=>{d.tables.APR[0].ToAnimals=1;},
    d=>{d.tables.ANM[0].LengthGrazingPeriod=180;},d=>{d.tables.ANM[0].Whereabouts='7590|1171|0|0';},
    d=>{d.tables.ANM[0].Whereabouts='8760||0|0';},d=>{d.tables.ANM[0].ReplacementRate=1;},
    d=>{d.tables.ANM[0].Whereabouts='-1|8761|0|0';},d=>{d.tables.APR.shift();},
    d=>{d.tables.ANM[0].FarmManagementString='False';}
  ]) {
    const d=farm();change(d);const r=evaluate(d);
    assert.ok(r.metrics.every(m=>m.value===null&&m.status==='unavailable'&&m.reason),change.toString());
    assert.equal(r.audit,null);
    assert.ok(r.rows.every(row=>row.comparison.supplied===null&&row.comparison.required===null));
  }
});
