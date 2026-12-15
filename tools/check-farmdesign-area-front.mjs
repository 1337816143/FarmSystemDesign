// Independent, case-specific oracle for ONLY the two-objective area slice.
// It does not load the JS accountant, native code or the native optimization
// results to derive the linear controls. No optimizer point is injected or altered.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {optimizeBrowser, areaVariables} from '../src/farmdesign/browser-optimizer.js';

const source = new URL('../data/farmdesign/author-cases-2019.json',import.meta.url);
const {cases}=JSON.parse(readFileSync(source,'utf8'));
const earnings='EconResults.CropProductionValue',work='Labour.TotalRequired';
const leisure='Labour.HouseholdLeisureTime',regular='Labour.RegularSurplus';
const sum=a=>a.reduce((s,v)=>s+v,0);
const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol, a+' vs '+b);
const snap=v=>Number(v.toFixed(6));

function oracle(doc) {
  const {RCR,CRP,PRD,HMR,ANM,ARR,ECN}=doc.tables;
  const e=ECN[0];
  assert.equal(e.HiredRegularLabor,0);
  assert.equal(e.HiredCasualLabor,0);
  assert.equal(ARR.length,0);
  assert.ok(HMR.every(h=>h._Number===1));
  const decisions=doc.optimization.variables.filter(v=>
    v.EntityType==='RotationCrop' && v.Variable==='Area');
  assert.equal(decisions.length,4);
  const ids=decisions.map(v=>v.ObjID);
  const active=ids.map(id=>RCR.find(r=>r.RcrID===id));
  assert.equal(new Set(active.map(r=>r.RotID)).size,1);
  const fixed=RCR.filter(r=>!ids.includes(r.RcrID));
  const crop=r=>CRP.find(c=>c.CrpID===r.CrpID);
  const value=r=>sum(PRD.filter(p=>p.CrpID===r.CrpID).map(p=>p.FreshYield*p.FreshPrice));
  const hours=active.map(r=>crop(r).RegularLabour);
  const money=active.map(value);
  assert.ok(active.every(r=>crop(r).CasualLabour===0));
  assert.equal(new Set(hours).size,hours.length);
  const fixedMoney=sum(fixed.map(r=>r.Area*value(r)));
  const fixedRegular=e.LabourFarmConstant+e.LabourHerdConstant+
    sum(fixed.map(r=>r.Area*crop(r).RegularLabour))+
    sum(ANM.map(a=>a.AnmNumber*a.RegularLabour));
  const fixedCasual=sum(fixed.map(r=>r.Area*crop(r).CasualLabour))+
    sum(ANM.map(a=>a.AnmNumber*a.CasualLabour));
  const regularAvailable=sum(HMR.map(h=>h.RegularLaborInput));
  const household=sum(HMR.map(h=>h.RegularLaborInput+h.CasualLaborInput-h.OffFarmLaborInput));
  const fixedHours=fixedRegular+fixedCasual;
  const hoursLimit=Math.min(regularAvailable+fixedCasual,household);
  const total=sum(active.map(r=>r.Area));
  const score=x=>({
    [earnings]:fixedMoney+dot(x,money),
    [work]:fixedHours+dot(x,hours),
    [leisure]:household-fixedHours-dot(x,hours),
    [regular]:regularAvailable-fixedRegular-dot(x,hours)
  });
  function vertices(budget = hoursLimit) {
    const corners=[];
    // Fix all but one area at a lower/upper bound (area equality), or
    // all but two if the labour inequality also binds. These are all
    // vertex types for this bounded, four-variable, linear test problem.
    for(let code=0;code<3**4;code++) {
      const x=[],free=[];
      for(let i=0;i<4;i++){
        const trit=Math.floor(code/(3**i))%3;
        x.push([0,decisions[i].Minimum,decisions[i].Maximum][trit]);
        if(!trit) free.push(i);
      }
      const [j,k]=free,remaining=total-sum(x);
      if(free.length===1) x[j]=remaining;
      else if(free.length===2) {
        const time=budget-fixedHours-dot(x,hours);
        x[j]=(time-hours[k]*remaining)/(hours[j]-hours[k]);
        x[k]=remaining-x[j];
      } else continue;
      if(x.some((v,i)=>v<decisions[i].Minimum-1e-12||v>decisions[i].Maximum+1e-12)) continue;
      const scores=score(x);
      if(scores[work]>budget+1e-8)continue;
      if(!corners.some(c=>x.every((v,i)=>Math.abs(c.x[i]-v)<1e-12))) corners.push({x,scores});
    }
    assert.ok(corners.length);
    return corners;
  }
  const points=vertices();
  return {ids,score,vertices,points,total,hoursLimit};
}

export async function checkAreaStudy(doc, options={}) {
  const expected=oracle(doc);
  const variables=areaVariables(doc);
  assert.deepEqual(variables.map(v=>v.rcrId),expected.ids);
  const run=await optimizeBrowser(doc,{...options,variables,
    objectives:[{key:earnings,direction:'max'},{key:work,direction:'min'}],
    constraints:[{key:leisure,min:0},{key:regular,min:0}]});
  const exactMax=Math.max(...expected.points.map(p=>p.scores[earnings]));
  const exactMin=Math.min(...expected.points.map(p=>p.scores[work]));
  const sampledMax=Math.max(...run.candidates.map(c=>c.scores[earnings]));
  const sampledMin=Math.min(...run.candidates.map(c=>c.scores[work]));
  assert.ok(sampledMax<=exactMax+1e-5);
  assert.ok(sampledMin>=exactMin-1e-8);
  const gaps=[];
  for(const p of run.candidates) {
    const scores=expected.score(p.values);
    close(sum(p.values),expected.total);
    for(const key of [earnings,work,leisure,regular]) {
      close(p.scores[key],scores[key],key===earnings?1e-5:1e-8);
    }
    assert.ok(scores[regular]>=-1e-8 && scores[leisure]>=-1e-8);
    // Best value at no greater labour; a positive difference proves the
    // point is merely sample-nondominated, not necessarily Pareto-optimal.
    const max=Math.max(...expected.vertices(scores[work]).map(v=>v.scores[earnings]));
    const gap=max-scores[earnings];
    assert.ok(gap>=-1e-5);
    gaps.push(gap);
  }
  return {farmId:doc.farmId, settings:run.settings, evaluations:run.evaluations,
    evaluationsPassingSelectedBounds:run.feasible, areaHa:snap(expected.total), labourLimitH:snap(expected.hoursLimit),
    vertices:expected.points.length, sampledNonDominated:run.candidates.length,
    exactMaxVnd:snap(exactMax),sampledMaxVnd:snap(sampledMax), exactMinH:snap(exactMin),sampledMinH:snap(sampledMin),
    belowEnvelopeByMoreThanOneVnd:gaps.filter(v=>v>1).length,
    meanPositionGapVnd:snap(sum(gaps)/gaps.length),maxPositionGapVnd:snap(Math.max(...gaps))};
}
for (const farmId of [79,80]) {
  const doc=cases.find(d=>d.farmId===farmId);
  console.log(JSON.stringify(await checkAreaStudy(doc)));
  console.log(JSON.stringify(await checkAreaStudy(doc,{population:40,generations:40})));
}
