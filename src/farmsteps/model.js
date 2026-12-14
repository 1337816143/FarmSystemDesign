/** Independent, bounded FarmSTEPS-method workbench; not the original Windows engine. */
export const SCHEMA='FarmSystemDesign.FarmSTEPS.Workspace.v1';
export const ENGINE='farmsteps-compatible-0.1.1';
const DAY=86400000,EPS=1e-8;
const copy=x=>structuredClone(x);
function fail(code,detail=''){const e=new Error(code);e.code=code;e.detail=detail;throw e;}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
export function day(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail('date',value);const n=Date.parse(value+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value)fail('date',value);return n/DAY;}
export const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
function anniversary(start,year){const s=String(year)+start.slice(4);return day(s);}
function monthDay(s){return typeof s==='string'&&/^\d{2}-\d{2}$/.test(s)&&s!=='02-29'&&(()=>{try{day('2027-'+s);return true;}catch{return false;}})();}
const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
const nameId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x)&&!['__proto__','prototype','constructor'].includes(x);
const named=x=>x&&typeof x.zh==='string'&&typeof x.en==='string'&&x.zh.length<=300&&x.en.length<=300;
const capacity=(a,i)=>a?.length===12?a[i%12]:null;
export function validateProject(input){
 const p=copy(input);if(!p||p.schema!==SCHEMA||!named(p.name))fail('schema');
 if(!p.planning||!Number.isInteger(p.planning.years)||p.planning.years<1||p.planning.years>6)fail('planning');
 day(p.planning.start);if(p.planning.start.slice(5)==='02-29')fail('date');
 if(p.planning.maxFallowDays!==null&&(!finite(p.planning.maxFallowDays)||p.planning.maxFallowDays<0))fail('planning');
 for(const [k,max]of [['candidateLimit',100000],['sequenceLimit',5000]])if(!Number.isInteger(p.planning[k])||p.planning[k]<1||p.planning[k]>max)fail('limit',k);
 if(!finite(p.referenceAreaHa)||p.referenceAreaHa<=0)fail('area');
 if(!Array.isArray(p.metrics)||!p.metrics.length||p.metrics.length>16)fail('metrics');
 const keys=new Set();for(const m of p.metrics){if(!nameId(m.id)||!named(m.name)||typeof m.unit!=='string'||keys.has(m.id)||!['duration','harvest'].includes(m.timing)||!['min','max',null].includes(m.direction))fail('metrics',m.id);keys.add(m.id);}
 if(!p.metrics.some(m=>m.direction))fail('objective');
 if(!Array.isArray(p.activities)||!p.activities.length||p.activities.length>32)fail('activities');
 const ids=new Set();for(const a of p.activities){
  if(!nameId(a.id)||!named(a.name)||ids.has(a.id)||!['crop','orchard','livestock','aquaculture'].includes(a.kind)||!['cropland','orchard','housing','pond'].includes(a.resource)||!['ha','head'].includes(a.unit))fail('activities',a.id);ids.add(a.id);
  if(a.kind==='livestock'?(a.resource!=='housing'||a.unit!=='head'):(a.unit!=='ha'||a.resource!==({crop:'cropland',orchard:'orchard',aquaculture:'pond'})[a.kind]))fail('units',a.id);
  if(!['seasonal','continuous'].includes(a.pattern)||a.kind==='crop'&&a.pattern!=='seasonal'||a.kind!=='crop'&&a.pattern!=='continuous')fail('calendar',a.id);
  if(a.pattern==='seasonal'&&(!monthDay(a.calendar?.start)||!monthDay(a.calendar?.end)||a.calendar.start===a.calendar.end))fail('calendar',a.id);
  if(!a.metrics||p.metrics.some(m=>!finite(a.metrics[m.id])))fail('coefficient',a.id);
  if(['water','labour'].some(k=>!finite(a.metrics[k])))fail('coefficient',a.id);
  if(['water','labour','pesticide'].some(k=>a.metrics[k]!==undefined&&a.metrics[k]<0)||a.yield!==undefined&&(!finite(a.yield)||a.yield<0))fail('coefficient',a.id);
  if(!finite(a.minRepeatYears)||a.minRepeatYears<0||!finite(a.maxPerYear)||a.maxPerYear<=0||a.maxPerYear>12)fail('rotation',a.id);
  if(!Array.isArray(a.forbiddenAfter)||a.forbiddenAfter.some(x=>!nameId(x)))fail('rotation',a.id);
  for(const profile of Object.values(a.monthlyProfiles||{}))if(!Array.isArray(profile)||profile.length!==12||profile.some(x=>!finite(x)||x<0)||Math.abs(profile.reduce((x,y)=>x+y,0)-1)>EPS)fail('profile',a.id);
 }
 for(const a of p.activities)if(a.forbiddenAfter.some(id=>!ids.has(id)))fail('rotation',a.id);
 if(!Array.isArray(p.plots)||!p.plots.length||p.plots.length>16)fail('plots');
 const plots=new Set();for(const x of p.plots){
  if(!nameId(x.id)||!named(x.name)||plots.has(x.id)||!finite(x.quantity)||x.quantity<=0||!Array.isArray(x.activityIds)||!x.activityIds.length||new Set(x.activityIds).size!==x.activityIds.length)fail('plots',x.id);plots.add(x.id);
  if(x.activityIds.some(id=>!ids.has(id)))fail('activities',x.id);
  if(x.activityIds.some(id=>{const a=p.activities.find(a=>a.id===id);return a.unit!==x.unit||a.resource!==x.resource;}))fail('units',x.id);
  if(typeof x.fixed!=='boolean'||!Array.isArray(x.baseline)||new Set(x.baseline).size!==x.baseline.length||x.baseline.some(id=>!x.activityIds.includes(id)))fail('baseline',x.id);
  if(x.fixed&&!x.baseline.length)fail('baseline',x.id);
  if(p.activities.filter(a=>x.activityIds.includes(a.id)).every(a=>a.pattern==='continuous')&&x.baseline.length>1)fail('baseline',x.id);
  if(!Array.isArray(x.history))fail('history',x.id);
  let previous=-Infinity;for(const h of [...x.history].sort((a,b)=>day(a.start)-day(b.start))){const a=p.activities.find(a=>a.id===h.activityId);if(!a||a.resource!==x.resource||a.unit!==x.unit||day(h.start)>=day(h.end)||day(h.start)<previous||day(h.start)>=day(p.planning.start))fail('history',x.id);previous=day(h.end);}
 }
 p.capacities||={};for(const k of ['water','labour']){p.capacities[k]??=Array(12).fill(null);const v=p.capacities[k];if(!Array.isArray(v)||v.length!==12||v.some(x=>x!==null&&(!finite(x)||x<0)))fail('capacity',k);}
 if(!Array.isArray(p.constraints)||p.constraints.length>64)fail('constraints');
 for(const c of p.constraints){
  if(!['period','farm','plot','harvestArea','production'].includes(c.scope)||!['total','perHa'].includes(c.basis)||c.scope==='plot'&&!plots.has(c.plotId))fail('constraints');
  if(['harvestArea','production'].includes(c.scope)?!ids.has(c.activityId):!keys.has(c.metric))fail('constraints');
  // Annual harvested area and product output are absolute; never read per-ha as total.
  if(['harvestArea','production'].includes(c.scope)&&c.basis!=='total')fail('units',c.activityId);
  if(c.scope==='harvestArea'&&p.activities.find(a=>a.id===c.activityId).unit!=='ha')fail('units');
  if(c.scope==='production'&&!finite(p.activities.find(a=>a.id===c.activityId).yield))fail('coefficient',c.activityId);
  if(c.min!==null&&!finite(c.min)||c.max!==null&&!finite(c.max)||c.min===null&&c.max===null||c.min!==null&&c.max!==null&&c.min>c.max)fail('constraints');
 }
 return p;
}
export function timeline(p){const start=day(p.planning.start),year=+p.planning.start.slice(0,4),bounds=Array.from({length:p.planning.years+1},(_,i)=>anniversary(p.planning.start,year+i));const months=[];let t=start;while(t<bounds.at(-1)){const d=new Date(t*DAY),next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)/DAY;months.push({start:t,end:Math.min(next,bounds.at(-1)),month:d.getUTCMonth(),label:iso(t).slice(0,7)});t=next;}return {start,end:bounds.at(-1),bounds,months};}
function eventFor(a,year){const start=day(year+'-'+a.calendar.start);let end=day(year+'-'+a.calendar.end);if(end<=start)end=day((year+1)+'-'+a.calendar.end);return {activityId:a.id,start:iso(start),end:iso(end)};}
function validNext(p,x,sequence,event){
 const a=p.activities.find(a=>a.id===event.activityId),start=day(event.start),end=day(event.end),previous=sequence.at(-1);
 if(previous&&(day(previous.end)>start||a.forbiddenAfter.includes(previous.activityId)))return false;
 const same=sequence.filter(e=>e.activityId===a.id);
 if(same.some(e=>(start-day(e.start))/365.2425+EPS<a.minRepeatYears))return false;
 // Explicit frequency contract: count sowings in any rolling calendar window, including supplied history.
 const windowYears=Math.max(1,Math.ceil(1/a.maxPerYear)),allowed=Math.max(1,Math.floor(a.maxPerYear*windowYears+EPS));
 const d=new Date(start*DAY),windowStart=Date.UTC(d.getUTCFullYear()-windowYears,d.getUTCMonth(),d.getUTCDate())/DAY;
 if(same.filter(e=>day(e.start)>windowStart).length>=allowed)return false;
 if(p.planning.maxFallowDays!==null&&p.planning.maxFallowDays!==undefined&&start-Math.max(day(p.planning.start),previous?day(previous.end):-Infinity)>p.planning.maxFallowDays)return false;
 return end>start;
}
export function generateSequences(project,plot){
 const p=project,t=timeline(p),year=+p.planning.start.slice(0,4),history=copy(plot.history).sort((a,b)=>day(a.start)-day(b.start)),eligible=p.activities.filter(a=>plot.activityIds.includes(a.id));
 if(eligible.every(a=>a.pattern==='continuous')){const options=plot.fixed?eligible.filter(a=>plot.baseline.includes(a.id)):eligible;return {sequences:options.map(a=>[...history,{activityId:a.id,start:iso(t.start),end:iso(t.end),continuous:true}]),complete:true,nodes:options.length};}
 const events=[];for(const a of eligible)for(let y=year-1;y<=year+p.planning.years;y++){const e=eventFor(a,y);if(day(e.start)>=t.start&&day(e.end)<=t.end)events.push(e);}
 events.sort((a,b)=>day(a.start)-day(b.start)||a.activityId.localeCompare(b.activityId));
 if(plot.fixed){const chosen=events.filter(e=>plot.baseline.includes(e.activityId)),seq=[...history];for(const e of chosen){if(!validNext(p,plot,seq,e))fail('baseline',plot.id);seq.push(e);}return {sequences:[seq],complete:true,nodes:chosen.length};}
 let complete=true,nodes=0;const sequences=[],limit=p.planning.sequenceLimit;
 const visit=(seq,index)=>{
  if(++nodes>limit*100){complete=false;return;}
  const gap=t.end-Math.max(t.start,seq.at(-1)?day(seq.at(-1).end):t.start),max=p.planning.maxFallowDays;
  if(max==null||gap<=max){if(sequences.length>=limit){complete=false;return;}sequences.push(copy(seq));}
  for(let i=index;i<events.length;i++){if(!complete)return;const e=events[i];if(validNext(p,plot,seq,e))visit([...seq,e],i+1);}
 };
 visit(history,0);return {sequences,complete,nodes};
}
function profileShare(profile,start,end,from,to,continuous){
 let t=start,total=0,share=0;
 while(t<end){const d=new Date(t*DAY),month=d.getUTCMonth(),first=Date.UTC(d.getUTCFullYear(),month,1)/DAY,next=Date.UTC(d.getUTCFullYear(),month+1,1)/DAY,last=Math.min(end,next),denominator=continuous?next-first:last-t;const weight=profile[month];total+=weight;share+=weight*overlap(t,last,from,to)/denominator;t=last;}
 if(!continuous&&Math.abs(total-1)>EPS)fail('profile');return share;
}
function bucketMetrics(p,plot,events,t){
 const period=Array.from({length:p.planning.years},()=>Object.fromEntries(p.metrics.map(m=>[m.id,0]))),monthly=t.months.map(()=>({water:0,labour:0})),harvests=Array.from({length:p.planning.years},()=>({}));
 for(const e of events){
  const a=p.activities.find(a=>a.id===e.activityId),start=day(e.start),end=day(e.end),qty=plot.quantity;
  for(let j=0;j<period.length;j++){
   const from=t.bounds[j],to=t.bounds[j+1],duration=overlap(start,end,from,to),fraction=e.continuous?duration/(to-from):duration/(end-start),atHarvest=end>from&&end<=to;
   for(const m of p.metrics){let share=e.continuous||m.timing==='duration'?fraction:atHarvest?1:0;if(a.monthlyProfiles?.[m.id]&&(e.continuous||m.timing==='duration'))share=profileShare(a.monthlyProfiles[m.id],start,end,from,to,e.continuous);period[j][m.id]+=a.metrics[m.id]*qty*share;}
   if(!e.continuous&&atHarvest||e.continuous&&duration>0){harvests[j][a.id]||={quantity:0,production:0};harvests[j][a.id].quantity+=qty;harvests[j][a.id].production+=qty*(a.yield||0)*(e.continuous?fraction:1);}
  }
  for(let i=0;i<t.months.length;i++){
   const b=t.months[i],duration=overlap(start,end,b.start,b.end);if(!duration)continue;
   for(const key of ['water','labour']){
    let fraction=duration/(end-start);
    if(e.continuous){let v=0;for(let j=0;j<p.planning.years;j++)v+=overlap(start,end,Math.max(b.start,t.bounds[j]),Math.min(b.end,t.bounds[j+1]))/(t.bounds[j+1]-t.bounds[j]);fraction=v;}
    // An optional calendar-month profile replaces the uniform input schedule.
    const profile=a.monthlyProfiles?.[key];if(profile)fraction=profileShare(profile,start,end,b.start,b.end,e.continuous);
    monthly[i][key]+=(a.metrics[key]||0)*qty*fraction;
   }
  }
 }
 return {plotId:plot.id,quantity:plot.quantity,unit:plot.unit,period,monthly,harvests,events:copy(events)};
}
function inRange(v,c){return (c.min===null||v>=c.min-EPS)&&(c.max===null||v<=c.max+EPS);}
function baselineEvents(p,x,t){
 const events=copy(x.history),year=+p.planning.start.slice(0,4);
 for(const id of x.baseline){
  const a=p.activities.find(a=>a.id===id);
  if(a.pattern==='continuous')events.push({activityId:id,start:iso(t.start),end:iso(t.end),continuous:true});
  else for(let y=year-1;y<=year+p.planning.years;y++){
   const e=eventFor(a,y);
   if(day(e.start)>=t.start&&day(e.end)<=t.end)events.push(e);
  }
 }
 return events.sort((a,b)=>day(a.start)-day(b.start));
}
function sameEvent(a,b){
 return a.activityId===b.activityId&&a.start===b.start&&a.end===b.end&&!!a.continuous===!!b.continuous;
}
export function evaluatePlan(project,schedules,{validated=false,baseline=false}={}){
 const p=validated?project:validateProject(project),t=timeline(p);
 for(const x of p.plots){const events=schedules[x.id];if(!Array.isArray(events))fail('schedule',x.id);for(const h of x.history)if(!events.some(e=>sameEvent(e,h)))fail('history',x.id);
  for(const e of events){const a=p.activities.find(a=>a.id===e.activityId);if(!a||a.resource!==x.resource||a.unit!==x.unit||day(e.start)>=day(e.end))fail('schedule',x.id);if(day(e.start)<t.start){if(!x.history.some(h=>sameEvent(e,h)))fail('history',x.id);}else{if(!x.activityIds.includes(a.id)||x.fixed&&!x.baseline.includes(a.id))fail('schedule',x.id);if(a.pattern==='continuous'){if(!e.continuous||day(e.start)!==t.start||day(e.end)!==t.end)fail('schedule',x.id);}else{const expected=eventFor(a,+e.start.slice(0,4));if(e.continuous||e.start!==expected.start||e.end!==expected.end||day(e.end)>t.end)fail('calendar',x.id);}}}
  // A fixed unit must retain the entire baseline, not merely a subset of allowed IDs.
  if(x.fixed){
   const expected=baselineEvents(p,x,t);
   if(events.length!==expected.length||events.some((e,i)=>!sameEvent(e,expected[i])))fail('schedule',x.id);
  }
 }
 const rows=p.plots.map(x=>bucketMetrics(p,x,schedules[x.id],t)),sequenceViolations=[];
 // Imported/evaluated schedules use the same succession and occupancy checks as generation.
 for(const x of p.plots){const events=rows.find(r=>r.plotId===x.id).events;let seq=[];for(const e of events){if(!p.activities.some(a=>a.id===e.activityId&&a.resource===x.resource&&a.unit===x.unit)||!finite(day(e.start))||day(e.start)>=day(e.end))fail('schedule',x.id);for(const code of [seq.at(-1)&&day(seq.at(-1).end)>day(e.start)?'overlap':null,day(e.start)>=t.start&&!e.continuous&&!validNext(p,x,seq,e)?'rotation':null].filter(Boolean)){if(!baseline)fail(code,x.id);sequenceViolations.push({scope:'sequence',metric:code,plotId:x.id});}seq.push(e);}if(p.planning.maxFallowDays!==null&&t.end-Math.max(t.start,seq.at(-1)?day(seq.at(-1).end):t.start)>p.planning.maxFallowDays)sequenceViolations.push({scope:'sequence',metric:'fallow',plotId:x.id});}
 const period=Array.from({length:p.planning.years},(_,j)=>Object.fromEntries(p.metrics.map(m=>[m.id,rows.reduce((s,r)=>s+r.period[j][m.id],0)]))),totals=Object.fromEntries(p.metrics.map(m=>[m.id,period.reduce((s,r)=>s+r[m.id],0)])),average=Object.fromEntries(p.metrics.map(m=>[m.id,totals[m.id]/p.planning.years/p.referenceAreaHa]));
 const monthly=t.months.map((b,i)=>({...b,water:rows.reduce((s,r)=>s+r.monthly[i].water,0),labour:rows.reduce((s,r)=>s+r.monthly[i].labour,0)})),violations=[...sequenceViolations];
 for(const [i,b]of monthly.entries())for(const metric of ['water','labour']){const max=capacity(p.capacities?.[metric],b.month);if(max!==null&&max!==undefined&&b[metric]>max+EPS)violations.push({scope:'month',metric,period:i,value:b[metric],max});}
 for(const c of p.constraints){let values=[];
  if(c.scope==='farm')values=[c.basis==='perHa'?average[c.metric]:totals[c.metric]];
  if(c.scope==='period')values=period.map(r=>r[c.metric]/(c.basis==='perHa'?p.referenceAreaHa:1));
  if(c.scope==='plot'){const r=rows.find(r=>r.plotId===c.plotId);values=[r.period.reduce((s,b)=>s+b[c.metric],0)/p.planning.years/(c.basis==='perHa'?r.quantity:1)];}
  if(['harvestArea','production'].includes(c.scope))values=period.map((_,j)=>rows.reduce((s,r)=>s+(r.harvests[j][c.activityId]?.[c.scope==='harvestArea'?'quantity':'production']||0),0));
  values.forEach((value,i)=>{if(!inRange(value,c))violations.push({...c,value,period:i});});
 }
 return {feasible:!violations.length,violations,rows,period,monthly,totals,average};
}
export function baselinePlan(project){
 const p=validateProject(project),t=timeline(p),schedules={};
 for(const x of p.plots)schedules[x.id]=baselineEvents(p,x,t);
 return {schedules,result:evaluatePlan(p,schedules,{validated:true,baseline:true})};
}
export function dominates(a,b,metrics){let better=false;for(const m of metrics.filter(m=>m.direction)){const x=a.average[m.id],y=b.average[m.id],d=m.direction==='max'?x-y:y-x;if(d<-EPS)return false;if(d>EPS)better=true;}return better;}
export function searchPlans(input,{onProgress=()=>{},cancelled=()=>false,allowSequence=()=>true}={}){
 const p=validateProject(input),choices=p.plots.map(plot=>{
  const generated=generateSequences(p,plot);
  return {...generated,sequences:generated.sequences.filter(events=>allowSequence(plot,events))};
 }),baseline=baselinePlan(p),frontier=[],rejections={};let evaluated=0,feasible=0,stopped=false;
 const possible=choices.reduce((n,x)=>n*BigInt(x.sequences.length),1n).toString();
 const visit=(index,schedules)=>{
  if(stopped)return;
  if(index<p.plots.length){for(const seq of choices[index].sequences){visit(index+1,{...schedules,[p.plots[index].id]:seq});if(stopped)break;}return;}
  if(cancelled()||evaluated>=p.planning.candidateLimit){stopped=true;return;}
  evaluated++;const result=evaluatePlan(p,schedules,{validated:true});if(!result.feasible){for(const v of result.violations){const key=v.scope+':'+(v.metric||v.activityId);rejections[key]=(rejections[key]||0)+1;}}
  else{feasible++;if(!frontier.some(c=>dominates(c.result,result,p.metrics))){for(let i=frontier.length-1;i>=0;i--)if(dominates(result,frontier[i].result,p.metrics))frontier.splice(i,1);frontier.push({id:'plan-'+evaluated,schedules:copy(schedules),result});if(frontier.length>=512)stopped=true;}}
  if(evaluated%100===0)onProgress({evaluated,feasible,frontier:frontier.length,possible});
 };
 // Do not traverse a huge Cartesian prefix when a later unit has no choices.
 if(possible!=='0')visit(0,{});
 frontier.sort((a,b)=>b.result.average.grossMargin-a.result.average.grossMargin);
 return {schema:'FarmSystemDesign.FarmSTEPS.Run.v1',engine:ENGINE,createdAt:new Date().toISOString(),input:p,baseline,evaluated,feasible,possible,complete:!stopped&&choices.every(x=>x.complete),sequenceCounts:choices.map((x,i)=>({plotId:p.plots[i].id,count:x.sequences.length,complete:x.complete})),rejections,frontier};
}
