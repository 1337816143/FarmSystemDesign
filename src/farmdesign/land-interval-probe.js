/**
 * Only declared land constraints on a decimal hectare grid. A bounded set of
 * rays is exploratory, not exhaustive, Pareto ranked or a whole-farm decision.
 */
import {digest} from './document.js';
import {reviewNativeLand} from './native-land-review.js';
import {activeIndicators,inspectDecisionSpace,projectDecisionInputs,requireDecision as check} from './native-decision-contract.js';

const abs=v=>v<0n?-v:v;
const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;};
const floor=(a,b)=>a/b-(a%b<0n?1n:0n); // always b>0
const ceil=(a,b)=>-floor(-a,b);
const add=(list,f)=>list.reduce((sum,x)=>sum+f(x),0n);
const indexSet=new Set(['Area','Areas','SumArea','CropArea','CropGroup','RotationCrop']);
function fraction(value){
  check(Number.isFinite(value),'invalid-number');
  const [significand,p='0']=String(value).toLowerCase().split('e');
  const places=(significand.split('.')[1]?.length??0)-Number(p);
  const n=BigInt(significand.replace('.',''));
  return places<=0?[n*10n**BigInt(-places),1n]:[n,10n**BigInt(places)];
}
function ticks(value,scale){
  const [n,m]=fraction(value);
  check(n>=0n&&n*scale%m===0n&&n*scale/m<=BigInt(Number.MAX_SAFE_INTEGER),'area-resolution');
  return n*scale/m;
}
function hectares(q,scale){
  const n=Number(q)/Number(scale);
  check(ticks(n,scale)===q,'area-resolution');
  return n;
}
function aborted(signal){if(signal?.aborted)throw new DOMException('Stopped','AbortError');}
function compile(d,decimals){
  check(Number.isInteger(decimals)&&decimals>=0&&decimals<=8,'invalid-resolution');
  const scale=10n**BigInt(decimals),{rows}=inspectDecisionSpace(d),active=activeIndicators(d);
  const variables=rows.filter(r=>r.pointer==='RotationCrop.Area');
  check(variables.length>0,'no-declared-area-variables');
  check(variables.length<=128&&active.length<=512&&d.tables.RCR.length<=2000,'scope-too-large');
  check(!variables.some(v=>v.blocked),'unsupported-exact-mode');
  const byId=new Map(variables.map((r,i)=>[r.id,i]));
  const fields=d.tables.RCR,initial=fields.map(r=>ticks(r.Area,scale));
  const variableIds=variables.map(r=>r.position);
  const declared=active.filter(r=>r.constraint&&indexSet.has(r.entity));
  check(declared.length>0,'no-declared-area-limits');
  const review=reviewNativeLand(d);
  const byOuv=new Map(review.rows.map(r=>[d.optimization.indicators[r.index].OuvID,r]));
  const scopeList=declared.map(row=>{
    const info=byOuv.get(row.id),scope=info?.scope;
    check(info?.status!=='unverified'&&scope,'unknown-land-limit');
    const idx=fields.flatMap((r,i)=>scope.kind==='farm'||r.RotID===scope.rotId?[i]:[]);
    check(idx.length,'empty-land-limit');
    let numerator=idx,divisor=null;
    if(scope.kind==='rotation-crop-group'){
      check(row.minimum>=0&&row.maximum<=1,'invalid-fraction-limits');
      const crops=new Set(d.tables.GCR.filter(r=>r.GrpID===scope.grpId).map(r=>r.CrpID));
      divisor=idx;numerator=idx.filter(i=>crops.has(fields[i].CrpID));
    }else check(scope.kind==='farm'||scope.kind==='rotation','unknown-land-limit');
    return {row,scope,numerator,divisor};
  });
  // Every term is a linear inequality offset + sum(coeff_i * ticks_i) >= 0.
  // For p/q <= G/D <= r/s, require D>=1, qG-pD>=0 and rD-sG>=0.
  const terms=[];
  function term(left,a,right,b,offset=0n){
    const factors=new Map();
    for(const i of left)factors.set(i,a);
    for(const i of right)factors.set(i,(factors.get(i)??0n)+b);
    const pairs=[...factors].filter(([,v])=>v!==0n);
    terms.push({pairs,initial:offset+add(pairs,([i,k])=>initial[i]*k),offset});
  }
  for(const v of variables){
    const [lo,q]=fraction(v.minimum),[hi,s]=fraction(v.maximum);
    term([v.position],q,[],0n,-lo*scale);term([v.position],-s,[],0n,hi*scale);
  }
  for(const {row,numerator:g,divisor:b} of scopeList){
    const [lo,q]=fraction(row.minimum),[hi,s]=fraction(row.maximum);
    if(b){term(b,1n,[],0n,-1n);term(g,q,b,-lo);term(b,hi,g,-s);}
    else {term(g,q,[],0n,-lo*scale);term(g,-s,[],0n,hi*scale);}
  }
  const satisfies=x=>terms.every(t=>t.offset+add(t.pairs,([i,k])=>x[i]*k)>=0n);
  const total=x=>add(x,v=>v);
  const aggregates=x=>scopeList.map(({row,numerator,divisor})=>{
    const n=add(numerator,i=>x[i]),den=divisor?add(divisor,i=>x[i]):scale;
    return {id:row.id,key:row.key,minimum:row.minimum,maximum:row.maximum,
      value:den>0n?Number(n)/Number(den):null,unit:divisor?'fraction':'ha',
      numerator:String(n),denominator:String(den)};
  });
  const coverage={areaVariables:variables.length,heldVariables:rows.length-variables.length,
    landLimits:declared.length,otherLimits:active.filter(r=>r.constraint).length-declared.length,
    pendingObjectives:active.filter(r=>r.objective).length};
  return {initial,scale,byId,fields,variableIds,variables,terms,satisfies,total,aggregates,coverage};
}
function* directions(c){
  const {variableIds:positions,initial}=c;
  const unit=()=>initial.map(()=>0n);
  for(const i of positions){const v=unit();v[i]=1n;yield ['axis',v];}
  if(positions.length<2)return;
  const equal=unit(),ratio=unit(),common=positions.reduce((g,i)=>gcd(g,initial[i]),0n);
  for(const i of positions){equal[i]=1n;if(common)ratio[i]=initial[i]/common;}
  yield ['together',equal];
  if(common)yield ['proportional',ratio];
  const rotated=new Map();
  for(const i of positions){
    const id=c.fields[i].RotID;
    if(!rotated.has(id))rotated.set(id,[]);
    rotated.get(id).push(i);
  }
  if(rotated.size>1)for(const ids of rotated.values()){
    if(ids.length<2)continue;
    const ray=unit(),step=ids.reduce((g,i)=>gcd(g,initial[i]),0n);
    for(const i of ids)ray[i]=1n;
    yield ['rotation',ray];
    if(step){
      const scaled=unit();
      for(const i of ids)scaled[i]=initial[i]/step;
      if(!ids.every(i=>scaled[i]===1n))yield ['rotation-ratio',scaled];
    }
  }
  for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){
    const v=unit();v[positions[i]]=1n;v[positions[j]]=-1n;yield ['transfer',v];
    v[positions[j]]=1n;yield ['pair',v];
  }
}
function boundaries(terms,v){
  let lo=null,hi=null;
  for(const t of terms){
    const slope=add(t.pairs,([i,k])=>v[i]*k);
    if(slope>0n){const b=ceil(-t.initial,slope);if(lo===null||b>lo)lo=b;}
    else if(slope<0n){const b=floor(t.initial,-slope);if(hi===null||b<hi)hi=b;}
    else if(t.initial<0n)return [];
    if(lo!==null&&hi!==null&&hi<lo)return [];
  }
  check(lo!==null&&hi!==null,'unbounded-line');
  return lo===hi?[lo]:[lo,hi];
}
export async function exploreLandIntervals(document,{decimals=6,maxLines=256,signal,onProgress}={}){
  check(Number.isSafeInteger(maxLines)&&maxLines>=1&&maxLines<=2048,'invalid-search-limit');
  aborted(signal);
  const d=structuredClone(document),c=compile(d,decimals),inputDigest=await digest(d);
  const initialTotal=c.total(c.initial),candidates=[],seen=new Set();
  let lines=0,capped=false;
  function collect(kind,x){
    const key=c.variableIds.map(i=>x[i]).join(',');
    if(seen.has(key))return;
    check(c.satisfies(x),'invalid-endpoint');
    const changes=c.variables.flatMap(v=>x[v.position]===c.initial[v.position]?[]:
      [{id:v.id,objectId:v.objectId,unit:'ha',before:v.original,value:hectares(x[v.position],c.scale)}]);
    const total=c.total(x),rotations=new Set(changes.map(e=>c.fields[c.variables[c.byId.get(e.id)].position].RotID));
    candidates.push({kind,changes,total:hectares(total,c.scale),changedTotal:total!==initialTotal,
      crossRotation:rotations.size>1,landLimits:'within',wholeFarmFeasibility:'not-assessed'});
    seen.add(key);
  }
  if(c.satisfies(c.initial))collect('baseline',c.initial);
  for(const [kind,v] of directions(c)){
    aborted(signal);
    if(lines>=maxLines){capped=true;break;}
    for(const k of boundaries(c.terms,v))collect(kind,c.initial.map((x,i)=>x+v[i]*k));
    lines++;
    if(lines%8===0||lines===1){
      onProgress?.({lines,points:candidates.length});aborted(signal);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  aborted(signal);
  return {inputDigest,farmId:d.farmId,decimals,maxLines,lines,capped,exhaustive:false,coverage:c.coverage,
    baseline:{total:hectares(initialTotal,c.scale),within:c.satisfies(c.initial)},
    candidates,searchEligible:false,wholeFarmFeasibility:'not-assessed',nativeParity:false};
}

/** Recheck every declared land bound on a new copy. No edits to the live document. */
export async function applyLandProbe(document,report,point){
  const d=structuredClone(document),q=structuredClone(point);
  const {inputDigest,farmId,decimals}=report??{};
  check(d.farmId===farmId&&inputDigest===await digest(d),'stale-input');
  const c=compile(d,decimals);
  check(Array.isArray(q?.changes)&&q.changes.length<=c.variables.length&&q.changes.every(edit=>{
    const v=c.variables[c.byId.get(edit?.id)];
    return v&&v.objectId===edit.objectId&&edit.unit==='ha'&&edit.before===v.original;
  }),'invalid-area-target');
  const projected=q.changes.length?await projectDecisionInputs(d,{farmId,inputDigest,changes:q.changes}):
    {document:d,sourceInputDigest:inputDigest,editedInputDigest:inputDigest,farmId};
  const x=projected.document.tables.RCR.map(r=>ticks(r.Area,c.scale));
  check(c.satisfies(x),'land-limit-violation');
  return {...projected,metrics:c.aggregates(x),total:hectares(c.total(x),c.scale),
    landLimits:'within',coverage:c.coverage,searchEligible:false,wholeFarmFeasibility:'not-assessed',nativeParity:false};
}
