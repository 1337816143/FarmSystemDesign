/** Ordered saved-decision review. A diagnostic, not an optimizer or a native verdict. */
import {digest} from './document.js';
import {activeIndicators,inspectDecisionSpace,projectDecisionInputs,requireDecision as check} from './native-decision-contract.js';
import {auditOriginalPair} from './native-reference-replay.js';
import {reviewNativeLand} from './native-land-review.js';
import {CASUAL_LABOUR_POINTER,HOUSEHOLD_LEISURE_POINTER,isAnnualLabourBound,reviewNativeAnnualLabour,
  readArchivedLabourComponent} from './annual-regular-constraint.js';
import {PROFIT_POINTER,reviewAnnualOperatingProfit} from './annual-profit-constraint.js';

const boundaries={
  native:false,nativeParity:false,verifiedForEdits:false,searchEligible:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',nativeDecisionOrder:'unverified'
};
const fields=['ParID','Amplitude','Probability','MultiFactor','Generations','InitialPopulation',
  'NumberNoImprov','Enrichment','Relative'];
const finite=Number.isFinite;
const status=(v,lo,hi)=>v<lo?'below':v>hi?'above':'within';
const isArray=a=>Array.isArray(a)&&Object.keys(a).length===a.length&&Object.keys(a).every((k,i)=>k===String(i));
const known=(obj,keys)=>obj!==null&&typeof obj==='object'&&Object.getPrototypeOf(obj)===Object.prototype&&
  Object.keys(obj).every(k=>keys.includes(k));
const feedKeys=['EDM','STR','TDN','CP'];
const feedNames=['GrazingPeriod.Deviation','NonGrazingPeriod.Deviation'];

/** Project edits by declared ID and unit only. Unchanged blocked variables stay protected.
 * request.changes may be empty for a baseline. The saved array order is not a DE dimension order.
 */
export async function projectSavedDecisions(document,request){
  const d=structuredClone(document),q=structuredClone(request);
  check(isArray(d?.optimization?.variables)&&isArray(d.optimization.indicators),'invalid-declarations');
  const space=inspectDecisionSpace(d);
  check(known(q,['farmId','inputDigest','changes'])&&q.farmId===d.farmId&&q.inputDigest===await digest(d),'stale-input');
  check(isArray(q.changes)&&q.changes.length<=space.rows.length&&
    q.changes.every(r=>known(r,['id','unit','value'])),'invalid-changes');
  const p=q.changes.length?await projectDecisionInputs(d,q):
    {document:d,sourceInputDigest:q.inputDigest,editedInputDigest:q.inputDigest};
  const decisions=space.rows.map((row,i)=>{
    const {id,pointer,objectId,unit,minimum,maximum,blocked,original}=row,
      value=p.document.tables[row.table][row.position][row.field],
      {ExactUse,ExactValue,ExactDeviation}=d.optimization.variables[i];
    return {id,pointer,objectId,unit,measurementUnit:decisionMeasurementUnit(unit),minimum,maximum,original,value,changed:original!==value,
      blocked,exactUse:ExactUse,exactValue:finite(ExactValue)?ExactValue:null,
      exactDeviation:finite(ExactDeviation)?ExactDeviation:null,
      status:blocked?'unverified':status(value,minimum,maximum)};
  });
  // Canonical settings digest includes every saved field, but never assumes a seed,
  // a population size, a native slot order or a default value for a missing setting.
  const saved=d.optimization.settings??null;
  check(saved===null||typeof saved==='object'&&!Array.isArray(saved),'invalid-settings');
  const settings={};
  for(const field of fields)if(saved&&Object.hasOwn(saved,field)){
    const value=saved[field];
    check(value===null||(field==='Relative'?typeof value==='boolean':finite(value)),'invalid-settings');
    settings[field]=value;
  }
  const vector=decisions.map(({id,pointer,objectId,unit,value})=>({id,pointer,objectId,unit,value}));
  return {document:p.document,manifest:{schema:'FarmSystemDesign.FarmDESIGN.SavedDecisionReview',schemaVersion:1,
    ...boundaries,farmId:d.farmId,sourceInputDigest:p.sourceInputDigest,editedInputDigest:p.editedInputDigest,
    settings,settingsDigest:await digest(saved),vectorDigest:await digest({sourceInputDigest:q.inputDigest,vector}),
    decisions,order:'saved-document',changedCount:decisions.filter(row=>row.changed).length}};
}

// In the annual context the original shorthand for bedding omits dry matter,
// while fixed crop allocations are annual. Preserve the projection unit key.
export function decisionMeasurementUnit(unit){
  return unit==='kg/head/day'?'kg DM/head/day':unit==='kg DM'?'kg DM/year':unit;
}

export function countIndicatorRoles(rows){
  const bounds=rows.filter(r=>r.constraint),objectives=rows.filter(r=>r.objective);
  return {active:rows.length,constraints:bounds.length,objectives:objectives.length,
    dual:bounds.filter(r=>r.objective).length,checked:bounds.filter(r=>r.status!=='unverified').length,
    within:bounds.filter(r=>r.status==='within').length,below:bounds.filter(r=>r.status==='below').length,
    above:bounds.filter(r=>r.status==='above').length,unverified:bounds.filter(r=>r.status==='unverified').length};
}

// A farm-boundary balance and a signed soil residual have different inputs,
// consent keys, and output roles, even for the same element and unit.
const nutrients={
  balance:{section:'farmGate',metric:'Balance',prefix:'gate'},
  residual:{section:'soilLosses',metric:'SoilLosses',prefix:'loss'}
};
const branches=Object.keys(nutrients);
const matches=(row,branch)=>row.entity==='sNPK'&&row.name==='NutrientFlow.'+nutrients[branch].metric&&
  ['N','P','K'].includes(row.variable);
const near=(x,y)=>finite(x)&&finite(y)&&Math.abs(x-y)<=1e-8+1e-12*Math.abs(y);

/** Shared with the trial panel. A malformed or unsupported nutrient ledger
 * must not prevent the independent land, feed and labour checks. */
async function nutrientFields(doc,branch){
  const {section,prefix}=nutrients[branch];
  try{
    const {specification}=await import('../../farmdesign-nutrients/bridge.js');
    const {fields}=specification(section,doc);
    if(fields?.some(f=>f.key===prefix+'-limits'))return fields;
  }catch{/* This declaration stays unavailable. */}
  return null;
}

export const savedBalanceFields=doc=>nutrientFields(doc,'balance');
export const savedResidualFields=doc=>nutrientFields(doc,'residual');

/** The saved interval is per hectare, not the annual whole-farm result. Only
 * the independently completed trial form may request this additional check.
 * Do not import a precomputed quantity, including results from the nutrient tab.
 */
async function trialNutrients(d,hash,rows,branch,confirmation){
  const {section,prefix,metric}=nutrients[branch];
  check(known(confirmation,['sourceInputDigest','claims'])&&confirmation.sourceInputDigest===hash,
    'stale-'+branch+'-declaration');
  const wanted=rows.filter(v=>v.constraint&&matches(v,branch));
  check(wanted.length>0,'no-'+branch+'-limits');
  const {specification,calculateComponent}=await import('../../farmdesign-nutrients/bridge.js');
  const spec=specification(section,d);
  check(!spec.blocked,spec.blocked);
  const keys=spec.fields.map(f=>f.key),c=confirmation.claims;
  check(keys.includes(prefix+'-limits')&&keys.includes('area')&&new Set(keys).size===keys.length&&
    (branch!=='residual'||keys.includes('loss-signed'))&&
    known(c,keys)&&keys.every(k=>Object.hasOwn(c,k)&&(k==='area'||c[k]==='confirmed')),
    'incomplete-'+branch+'-declaration');
  check(typeof c.area==='string'&&c.area.length<=64&&/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(c.area)&&
    finite(Number(c.area))&&Number(c.area)>0,'transfer-area');
  const result=calculateComponent(section,d,c),seen=new Set(),bounds=[];
  // The entered area is independent corroboration, not an alternate divisor.
  // Use the actual trial ledger as in the nutrient component (including small
  // rounding differences in the confirmation within the component tolerance).
  const area=d.tables.RCR.reduce((s,r)=>s+r.Area,0);
  check(finite(area)&&area>0&&near(Number(c.area),area),'transfer-area');
  for(const group of result.groups){
    const b=group.bounds;if(!b)continue;
    const row=wanted.find(v=>v.id===b.id);
    check(row&&!seen.has(row.id)&&row.key===b.key&&group.element===row.variable&&
      b.minimum===row.minimum&&b.maximum===row.maximum&&b.unit==='kg '+row.variable+'/ha/year','unmatched-output');
    const cells=result.rows.filter(x=>x.group===row.variable&&x.id===prefix+'-'+metric+'.'+row.variable);
    const [annual,intensity]=cells[0]?.cells??[];
    check(cells.length===1&&annual?.unit==='kg '+row.variable+'/year'&&intensity?.unit===b.unit&&
      intensity.value===b.value,'unmatched-output');
    if(b.status==='unavailable'){
      check(b.value===null&&b.reason&&annual.value===null&&intensity.state==='unavailable','unmatched-output');
    }else{
      check(intensity.state==='finite'&&finite(annual.value)&&near(annual.value/area,b.value)&&
        Math.sign(annual.value)===Math.sign(b.value)&&
        b.status===status(b.value,row.minimum,row.maximum),'unmatched-output');
    }
    seen.add(row.id);bounds.push(b);
  }
  check(seen.size===wanted.length,'unmatched-output');
  return bounds;
}

function pending(row){
  if(!row.constraint)return 'objective-only';
  for(const branch of branches)if(matches(row,branch))return branch+'-not-confirmed';
  if(row.key===PROFIT_POINTER)return 'annual-profit-not-confirmed';
  if(isAnnualLabourBound(row))return 'annual-labour-not-confirmed';
  if(row.entity==='sFeed'&&feedNames.includes(row.name)&&feedKeys.includes(row.variable))
    return ['EDM','STR'].includes(row.variable)?'intake-not-confirmed':'energy-not-confirmed';
  return 'unsupported-output';
}

/** Bind saved IDs, directions, weights and range checks to one exact input. When supplied,
 * the annual runs must re-compute in full and the feed declarations must be for this input.
 * This API never reads OUV.Original or a previously computed objective/constraint scalar.
 */
export async function reviewSavedDecisions(document,request,evidence={}){
  const supplied=structuredClone(evidence);
  check(known(supplied,['herdRun','profitRun','feed',...branches]),'invalid-evidence');
  const {document:d,manifest}=await projectSavedDecisions(document,request);
  const source=d.optimization.indicators,roles=activeIndicators(d);
  const byId=new Map(),indices=new Map();
  for(const [i,row] of source.entries()){
    if(row.OuvID!=null){
      check(!indices.has(row.OuvID),'ambiguous-indicator');
      indices.set(row.OuvID,i);
    }
  }
  for(const role of roles){
    const weight=source[indices.get(role.id)].Weight??null;
    check(weight===null||finite(weight),'invalid-weight');
    byId.set(role.id,{...role,weight,group:null,unit:null,value:null,
      lowerMargin:null,upperMargin:null,status:'unverified',reason:pending(role)});
  }
  for(const branch of branches){
    if(supplied[branch]!==undefined||!roles.some(v=>v.constraint&&matches(v,branch)))continue;
    if(await nutrientFields(d,branch))continue;
    for(const row of byId.values())if(row.reason===branch+'-not-confirmed')row.reason=branch+'-outside-scope';
  }
  const sources=[];
  function record(id,key,min,max,value,unit,group,reported){
    const row=byId.get(id);
    check(row?.constraint&&row.key===key&&row.minimum===min&&row.maximum===max&&!row.group,'unmatched-output');
    if(!finite(value)||reported==='unverified'){
      row.reason='undefined-measurement';return;
    }
    const result=status(value,min,max),lowerMargin=value-min,upperMargin=max-value;
    const expected=reported==='outside'?result!=='within':reported===result;
    // Legacy land and feed screens apply a tiny epsilon. Do not translate a
    // disagreement at the last digit into a definitive bound verdict.
    if(!expected||!finite(lowerMargin)||!finite(upperMargin)){
      row.reason='ambiguous-boundary';return;
    }
    Object.assign(row,{group,value,unit,lowerMargin,upperMargin,status:result,reason:null});
  }
  for(const r of reviewNativeLand(d).rows){
    const id=source[r.index].OuvID,row=byId.get(id);
    if(!r.constraint||!['SumArea','Area'].includes(row.entity))continue;
    if(r.status==='unverified'){row.reason=r.reason;continue;}
    const {entity,object,variable}=r.source;
    record(id,[entity,object,variable].join(':'),r.min,r.max,r.value,r.unit==='ratio'?'fraction':r.unit,'land',r.status);
  }
  if(supplied.herdRun!==undefined){
    check(supplied.herdRun?.sourceInputDigest===manifest.editedInputDigest,'stale-annual-result');
    const labor=await reviewNativeAnnualLabour(d,supplied.herdRun);
    const limits=labor.outcomes.filter(x=>isAnnualLabourBound(x.outputIndicator));
    check(labor.sourceInputDigest===manifest.editedInputDigest&&limits.length>0,'no-active-annual-labour-limit');
    for(const x of limits){
      const v=x.outputIndicator;
      record(v.id,v.key,v.minimum,v.maximum,x.value,x.unit,'labour',x.limitStatus);
    }
    sources.push({group:'labour',runDigest:labor.sourceRunDigest});
  }
  if(supplied.profitRun!==undefined){
    check(supplied.profitRun?.sourceInputDigest===manifest.editedInputDigest,'stale-annual-result');
    const a=await reviewAnnualOperatingProfit(d,supplied.profitRun),v=a.outputIndicator;
    check(v.key===PROFIT_POINTER&&a.sourceInputDigest===manifest.editedInputDigest,'unmatched-output');
    record(v.id,v.key,v.minimum,v.maximum,a.value,a.unit,'profit',a.status);
    sources.push({group:'profit',runDigest:a.sourceRunDigest});
  }
  if(supplied.feed!==undefined){
    const feed=supplied.feed;
    check(known(feed,['sourceInputDigest','intake','energy'])&&
      feed.sourceInputDigest===manifest.editedInputDigest,'stale-feed-declaration');
    const {evaluateAnnualFeedIntake,evaluateAnnualFeedEnergy}=await import('./annual-structure.js');
    const add=async(group,result,declaration)=>{
      check(result.searchEligible===false&&result.farmId===d.farmId,'unmatched-output');
      for(const b of result.bounds){
        check(b.unit==='percent','unknown-feed-unit');
        record(source[b.index].OuvID,'sFeed:'+b.object+':'+b.indicator,b.min,b.max,b.value,'%',group,b.status);
      }
      sources.push({group,declarationDigest:await digest(declaration)});
    };
    await add('intake',evaluateAnnualFeedIntake(d,feed.intake),feed.intake);
    if(feed.energy!==undefined)await add('energy',evaluateAnnualFeedEnergy(d,feed.intake,feed.energy),
      {intake:feed.intake,energy:feed.energy});
  }
  for(const branch of branches){
    if(supplied[branch]===undefined)continue;
    const list=await trialNutrients(d,manifest.editedInputDigest,roles,branch,supplied[branch]);
    for(const b of list){
      if(b.status==='unavailable'){
        byId.get(b.id).reason=b.reason;
      }else{
        record(b.id,b.key,b.minimum,b.maximum,b.value,b.unit,branch,b.status);
      }
    }
    sources.push({group:branch,declarationDigest:await digest(supplied[branch])});
  }
  const rows=[...byId.values()],counts=countIndicatorRoles(rows);
  return {document:d,review:{...manifest,sources,rows,counts}};
}

/** Offline validation only: compare freshly recomputed rows to the archived *same input*.
 * An input/output file hash is a pairing check, not proof of who produced the files.
 * No optimizer generation, native row verdict or result is inferred from these records.
 */
export async function compareSavedDecisions(inputBytes,outputBytes,evidence={}){
  const input=new Uint8Array(inputBytes),output=new Uint8Array(outputBytes),runs=structuredClone(evidence);
  const audit=await auditOriginalPair(input,output);
  const read=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const d=read(input),archive=read(output);
  const {review}=await reviewSavedDecisions(d,{farmId:audit.farmId,inputDigest:audit.sourceInputDigest,changes:[]},runs);
  const refs=new Map(audit.rows.map(r=>[r.id,r])),metrics=new Map(archive.metrics.map(m=>[m.key,m]));
  check(refs.size===review.rows.length,'reference-count-mismatch');
  const rows=review.rows.map(row=>{
    const ref=refs.get(row.id),m=metrics.get(row.key);
    check(ref?.key===row.key&&ref.constraint===row.constraint&&m?.isObjective===row.objective&&
      (!row.objective||m.direction===(row.direction==='max'?1:-1)),'unmatched-reference-role');
    const result={id:row.id,group:row.group,key:row.key,comparable:false,
      unitKnown:typeof ref.unit==='string'&&ref.unit.trim().length>0,
      bitIdentical:null,withinTolerance:null,sameInterval:null,signMatches:null};
    if(row.status==='unverified')return result;
    // 4.21.7.0's farm balance may have a null unit. Preserve unitKnown=false.
    // For soil residuals a null unit is invalid. The generic unit "element"
    // must also be tied to the exact key and to both archived ledgers.
    if(branches.includes(row.group)){
      const {metric}=nutrients[row.group];
      const e=row.variable,area=archive.modules?.Areas?.FarmSize?.Area;
      const whole=archive.modules?.NutrientFlows?.[metric]?.[e],perHa=archive.modules?.NutrientFlowsPerHa?.[metric]?.[e];
      const enabled=archive.constraints.find(x=>x.key===row.key),farm=row.group==='balance';
      check(matches(row,row.group)&&row.unit==='kg '+e+'/ha/year'&&
        (m.unit===row.unit||(farm?m.unit===null:m.unit==='kg element/ha/year')),'reference-unit-mismatch');
      check(finite(area)&&area>0&&near(area,d.tables.RCR.reduce((s,r)=>s+r.Area,0))&&
        finite(whole)&&near(whole/area,perHa)&&Math.sign(whole)===Math.sign(perHa)&&near(perHa,ref.referenceValue)&&
        Math.sign(perHa)===Math.sign(ref.referenceValue)&&enabled.value===ref.referenceValue&&
        status(perHa,ref.minimum,ref.maximum)===status(ref.referenceValue,ref.minimum,ref.maximum),
        'reference-'+row.group+'-basis');
      result.unitBasis=farm?'confirmed-annual-and-per-ha-balances':'confirmed-annual-and-per-ha-soil-residuals';
    }else if(row.group==='labour'&&[CASUAL_LABOUR_POINTER,HOUSEHOLD_LEISURE_POINTER].includes(row.key)){
      const source=readArchivedLabourComponent(archive,row.key);
      check(row.unit===source.unit&&Object.is(ref.referenceValue,source.value)&&
        (ref.unit===source.unit||row.key===CASUAL_LABOUR_POINTER&&ref.unit===null),'reference-annual-labour-basis');
      result.unitBasis=result.unitKnown?'reported':'confirmed-annual-labour-ledger-and-manual';
    }else{
      if(!result.unitKnown)return result;
      check(row.unit===ref.unit,'reference-unit-mismatch');
    }
    const r=ref.referenceValue,v=row.value;
    return {...result,comparable:true,bitIdentical:Object.is(v,r),
      withinTolerance:Math.abs(v-r)<=1e-8+1e-12*Math.abs(r),
      sameInterval:row.status===status(r,ref.minimum,ref.maximum),
      signMatches:Math.sign(r)===Math.sign(v)};
  });
  return {...boundaries,referenceVersion:audit.version,farmId:d.farmId,
    sourceInputDigest:audit.sourceInputDigest,rawInputDigest:audit.rawInputDigest,
    rawOutputDigest:audit.rawOutputDigest,archiveIdentity:audit.archiveIdentity,
    vectorDigest:review.vectorDigest,settingsDigest:review.settingsDigest,
    counts:review.counts,rows};
}
