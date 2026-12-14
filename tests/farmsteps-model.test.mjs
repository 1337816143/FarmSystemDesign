import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {FARMSTEPS_IDENTITY} from '../src/farmsteps/identity.generated.js';
import {validateProject,baselinePlan,evaluatePlan,searchPlans,generateSequences,day,dominates} from '../src/farmsteps/model.js';
import {literatureExample,mixedExample} from '../src/farmsteps/fixtures.js';
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,`${x} != ${y}`);
function simple(){const p=literatureExample();p.planning.years=1;for(const x of p.plots){x.fixed=true;x.activityIds=['wheat','maize'];}return p;}
test('published coefficients preserve mm to m3 and annual area-weighted wheat-maize accounting',()=>{
 const p=simple(),r=baselinePlan(p).result;near(r.totals.grossMargin,2*(1229+1370));near(r.average.grossMargin,2599);near(r.totals.water,2*(296+166)*10);near(r.totals.labour,2*(160+87));assert.ok(r.feasible);
 for(const k of ['water','labour'])near(r.monthly.reduce((s,m)=>s+m[k],0),r.totals[k]);
});
test('multi-activity stocks add real quantities without treating poultry heads as hectares',()=>{
 const p=mixedExample();p.planning.years=1;const r=baselinePlan(p).result;near(p.referenceAreaHa,3);near(r.totals.grossMargin,2*2599+.6*3200+100*6+.4*4000);near(r.average.grossMargin,r.totals.grossMargin/3);near(r.totals.water,2*4620+.6*3000+100*1.5+.4*7000);
});
test('fixed non-crop activities alone can exhaust a shared monthly water or labour capacity',()=>{
 const p=mixedExample();p.capacities.water=Array(12).fill(0);p.capacities.labour=Array(12).fill(0);const r=searchPlans(p);assert.equal(r.complete,true);assert.equal(r.feasible,0);assert.ok(Object.keys(r.rejections).includes('month:water'));assert.ok(Object.keys(r.rejections).includes('month:labour'));
});
test('history spanning the window occupies land and books only remaining inputs but full harvest',()=>{
 const p=simple();p.planning.start='2027-01-01';p.plots=p.plots.slice(0,1);p.referenceAreaHa=1;p.plots[0].baseline=[];p.plots[0].history=[{activityId:'wheat',start:'2026-10-15',end:'2027-06-01'}];p.plots[0].fixed=false;
 const events={P1:p.plots[0].history},r=evaluatePlan(p,events);near(r.totals.grossMargin,1229);near(r.totals.labour,160*(day('2027-06-01')-day('2027-01-01'))/(day('2027-06-01')-day('2026-10-15')));
 assert.throws(()=>evaluatePlan(p,{P1:[]}),e=>e.code==='history');
});
test('a second-year cross-boundary harvest is booked once, duration inputs split across periods',()=>{
 const p=simple();p.planning.start='2027-01-01';p.planning.years=2;p.plots=p.plots.slice(0,1);p.plots[0].fixed=false;p.referenceAreaHa=1;
 const r=evaluatePlan(p,{P1:[{activityId:'wheat',start:'2027-10-15',end:'2028-06-01'}]});near(r.period[0].grossMargin,0);near(r.period[1].grossMargin,1229);near(r.totals.labour,160);assert.ok(r.period[0].labour>0&&r.period[1].labour>0);
});
test('calendar-year frequency permits one annual sowing across ordinary and leap years',()=>{
 const p=simple();p.planning.years=3;const r=baselinePlan(p).result;near(r.average.grossMargin,2599);assert.equal(generateSequences(p,p.plots[0]).sequences.length,1);
});
test('forbidden predecessor and historical repeat interval actually remove illegal sequences',()=>{
 const p=literatureExample();p.planning.years=1;p.plots=p.plots.slice(0,1);p.plots[0].activityIds=['wheat','maize'];p.activities.find(a=>a.id==='maize').forbiddenAfter=['wheat'];let r=generateSequences(p,p.plots[0]);assert.ok(r.sequences.every(seq=>!seq.some((e,i)=>i&&seq[i-1].activityId==='wheat'&&e.activityId==='maize')));
 p.plots[0].history=[{activityId:'sunflower',start:'2027-02-25',end:'2027-07-01'}];p.plots[0].activityIds=['sunflower'];r=generateSequences(p,p.plots[0]);assert.ok(r.sequences.every(seq=>seq.filter(e=>e.activityId==='sunflower').length===1));
});
test('fixed annual baseline is included in every generated farm plan and in each result',()=>{
 const r=searchPlans(literatureExample());assert.ok(r.frontier.length);for(const c of r.frontier){assert.deepEqual(c.schedules.P2,r.baseline.schedules.P2);near(c.result.rows.find(r=>r.plotId==='P2').period[0].grossMargin,2599);}
});
test('search caps are reported as incomplete and do not masquerade as exhaustive infeasibility',()=>{
 const p=literatureExample();p.planning.candidateLimit=1;const r=searchPlans(p);assert.equal(r.evaluated,1);assert.equal(r.complete,false);const q=literatureExample();q.planning.sequenceLimit=1;assert.equal(searchPlans(q).complete,false);
});
test('full farm, per-period, per-unit and harvest constraints operate on declared units',()=>{
 const p=simple();p.constraints=[{scope:'period',metric:'grossMargin',basis:'perHa',min:2600,max:null},{scope:'plot',plotId:'P1',metric:'labour',basis:'total',min:null,max:246},{scope:'harvestArea',activityId:'wheat',basis:'total',min:3,max:null},{scope:'production',activityId:'maize',basis:'total',min:17,max:null},{scope:'farm',metric:'water',basis:'total',min:null,max:9000}];const r=baselinePlan(p).result;assert.equal(r.violations.length,5);assert.equal(r.feasible,false);
});
test('custom seasonal monthly profiles preserve inputs and expose actual resource peaks',()=>{
 const p=simple(),w=p.activities.find(a=>a.id==='wheat');w.monthlyProfiles={labour:[0,0,0,0,1,0,0,0,0,0,0,0]};const r=baselinePlan(p).result;near(r.monthly.find(m=>m.label==='2028-05').labour,320);near(r.monthly.reduce((s,m)=>s+m.labour,0),r.totals.labour);p.capacities.labour[4]=300;assert.ok(baselinePlan(p).result.violations.some(v=>v.scope==='month'&&v.metric==='labour'));
});
test('Pareto directions keep economic-water tradeoffs and remove strictly dominated plans',()=>{
 const metrics=[{id:'grossMargin',direction:'max'},{id:'water',direction:'min'}],a={average:{grossMargin:10,water:5}},b={average:{grossMargin:9,water:7}},c={average:{grossMargin:11,water:6}};assert.ok(dominates(a,b,metrics));assert.ok(!dominates(a,c,metrics));assert.ok(!dominates(c,a,metrics));
 const r=searchPlans(literatureExample());assert.ok(r.frontier.every((a,i)=>r.frontier.every((b,j)=>i===j||!dominates(b.result,a.result,r.input.metrics))));
});
test('invalid units, missing coefficients, impossible capacities and duplicate IDs fail before search',()=>{
 for(const mutate of [p=>p.plots[0].unit='head',p=>delete p.activities[0].metrics.water,p=>p.capacities.water[0]=-1,p=>p.activities[1].id=p.activities[0].id,p=>p.plots[0].id='__proto__',p=>p.activities[0].metrics.water=-1]){const p=simple();mutate(p);assert.throws(()=>validateProject(p));}
});
test('unknown schedules and forged continuous crop flags cannot bypass calendars or rotation checks',()=>{
 const p=simple(),s=baselinePlan(p).schedules;s.P1[0].activityId='missing';assert.throws(()=>evaluatePlan(p,s),e=>e.code==='schedule');const q=baselinePlan(p).schedules;q.P1[0].continuous=true;assert.throws(()=>evaluatePlan(p,q),e=>e.code==='calendar');
});
test('search and normalization do not mutate the original imported project',()=>{
 const p=literatureExample(),before=JSON.stringify(p);const r=searchPlans(p);assert.equal(JSON.stringify(p),before);r.input.activities[0].metrics.water=1;assert.equal(JSON.stringify(p),before);
});
test('a variable baseline invalid under new succession rules is flagged without blocking alternatives',()=>{
 const p=literatureExample();p.plots=p.plots.slice(0,1);p.activities.find(a=>a.id==='maize').forbiddenAfter=['wheat'];const r=searchPlans(p);assert.equal(r.baseline.result.feasible,false);assert.ok(r.feasible>0);assert.ok(r.baseline.result.violations.some(v=>v.scope==='sequence'));
});
test('exported declared engine identity matches all actual planning sources',()=>{
 for(const entry of FARMSTEPS_IDENTITY.modules){const bytes=fs.readFileSync(new URL('../'+entry.path,import.meta.url));assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);}
 const {digest,notice,...payload}=FARMSTEPS_IDENTITY;assert.equal(createHash('sha256').update(JSON.stringify(payload)).digest('hex'),digest);
});
test('fixed continuous units retain only their baseline even when another eligible activity exists',()=>{
 const p=mixedExample(),orchard=p.activities.find(a=>a.kind==='orchard'),alternative={...structuredClone(orchard),id:'alternativeOrchard'};p.activities.push(alternative);const plot=p.plots.find(x=>x.resource==='orchard');plot.activityIds.push(alternative.id);assert.equal(generateSequences(p,plot).sequences.length,1);assert.equal(searchPlans(p).feasible,25);plot.fixed=false;assert.equal(generateSequences(p,plot).sequences.length,2);
});
test('removing a reporting metric cannot turn unknown monthly resource consumption into zero',()=>{
 const p=mixedExample();p.metrics=p.metrics.filter(m=>m.id!=='water');delete p.activities[0].metrics.water;assert.throws(()=>validateProject(p),e=>e.code==='coefficient');
});

test('independent evaluation cannot drop all or part of a fixed activity',()=>{
 for(const [p,id] of [[literatureExample(),'P2'],[mixedExample(),'unit_livestock1']]){
  const schedules=baselinePlan(p).schedules;
  for(const events of [[],schedules[id].slice(0,-1)]){
   assert.throws(()=>evaluatePlan(p,{...schedules,[id]:events}),e=>e.code==='schedule'&&e.detail===id);
  }
  assert.deepEqual(evaluatePlan(p,schedules),baselinePlan(p).result);
 }
 const p=simple();p.plots[1].baseline.push('wheat');
 assert.throws(()=>validateProject(p),e=>e.code==='baseline');
});
test('product and harvested-area constraints require absolute values, not per-hectare rates',()=>{
 const p=simple();
 for(const scope of ['production','harvestArea']){
  const constraint={scope,activityId:'maize',basis:'perHa',min:10,max:null};
  p.constraints=[constraint];
  assert.throws(()=>validateProject(p),e=>e.code==='units');
  assert.throws(()=>searchPlans(p),e=>e.code==='units');
  constraint.basis='total';
  assert.equal(baselinePlan(p).result.feasible,scope==='production');
 }
});
test('harvest booking includes the entire historical crop; monthly limits cover only use inside the window',()=>{
 const p=simple();p.planning.start='2027-01-01';p.plots.length=1;p.referenceAreaHa=1;
 const history=[{activityId:'wheat',start:'2026-10-15',end:'2027-06-01'}];
 Object.assign(p.plots[0],{fixed:false,baseline:[],history});
 const expected=2960*(day(history[0].end)-day(p.planning.start))/(day(history[0].end)-day(history[0].start));
 for(const timing of ['duration','harvest']){
  p.metrics.find(m=>m.id==='water').timing=timing;
  const result=evaluatePlan(p,{P1:history});
  near(result.totals.water,timing==='harvest'?2960:expected);
  near(result.monthly.reduce((sum,m)=>sum+m.water,0),expected);
 }
 assert.throws(()=>evaluatePlan(p,{P1:[{...history[0],continuous:true}]}),e=>e.code==='history');
});
test('an empty final unit yields no Cartesian candidates or partial answers',()=>{
 const p=literatureExample(),result=searchPlans(p,{allowSequence:plot=>plot.id!=='P2'});
 assert.equal(result.possible,'0');assert.equal(result.evaluated,0);assert.equal(result.complete,true);
 assert.deepEqual(result.frontier,[]);
});
