/**
 * Offline evaluator readiness only. It never assigns scores or ranks, and never
 * activates a disabled bound. It accepts an input and replaceable declarations,
 * not saved output values. The two kinds of energy are not interchangeable.
 */
import {digest,parseDocument} from './document.js';
import {activeIndicators,requireDecision as requireClaim} from './native-decision-contract.js';
import {reviewSavedDecisions,compareSavedDecisions} from './native-candidate-review.js';
import {PROFIT_POINTER,reviewAnnualProfitOnly,compareArchivedProfitOnly,
  compareArchivedOperatingProfit} from './annual-profit-constraint.js';
import {REGULAR_LABOUR_POINTER,HOUSEHOLD_LEISURE_POINTER,isAnnualLabourBound,reviewNativeAnnualLabour,
  readArchivedLabourComponent} from './annual-regular-constraint.js';
import {ENERGY_OBJECTIVE,reviewCropEnergyObjective,compareArchivedCropEnergy} from './annual-crop-energy-objective.js';

import {evaluateEnvironmentalObjectives,ENVIRONMENT_OBJECTIVES_SCOPE,ENVIRONMENT_OBJECTIVE_UNITS}
  from '../../farmdesign-nutrients/engines/annual-environmental-objectives.js';

export const OM_GOAL='OrganicMatter:Organic matter balance:Balance';
export const GHG_GOAL='GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa';
export const NITROGEN_GOAL='sNPK:NutrientFlow.Balance:N';
const sources=new Map([
  [OM_GOAL,['environment','max',false]],
  [GHG_GOAL,['environment','min',false]],
  [PROFIT_POINTER,['profitRun','max',null]],
  [REGULAR_LABOUR_POINTER,['herdRun','max',true]],
  [HOUSEHOLD_LEISURE_POINTER,['herdRun','max',null]],
  [NITROGEN_GOAL,['balance','min',true]],
  [ENERGY_OBJECTIVE,['cropEnergy','max',false]]
]);
const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
const undecided={native:false,nativeParity:false,verifiedForEdits:false,searchEligible:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',weightInterpretation:'not-assessed',
  nativeDecisionOrder:'unverified'};
export function objectiveBranch(r){
  const spec=sources.get(r.key);
  return r.objective&&spec&&spec[1]===r.direction&&(spec[2]===null||spec[2]===r.constraint)?spec[0]:null;
}
function inputClaims(d,claims){
  requireClaim(d?.provenance?.version==='4.21.7.0'&&d.runtimeOptions?.networkMetrics==='None','unsupported-goal-origin');
  requireClaim(claims&&typeof claims==='object'&&Object.getPrototypeOf(claims)===Object.prototype,'invalid-goal-evidence');
  const goals=activeIndicators(d).filter(r=>r.objective);
  const enabled=new Map();
  for(const r of goals){
    const branch=objectiveBranch(r);
    if(!branch)continue;
    if(!enabled.has(branch))enabled.set(branch,new Map());
    enabled.get(branch).set(r.key,r);
  }
  const shared={};
  for(const k of Object.keys(claims)){
    const r=enabled.get(k);
    requireClaim(r&&claims[k]!==undefined&&claims[k]!==null,'unmatched-goal-evidence');
    if([...r.values()].some(row=>row.constraint))shared[k]=claims[k];
  }
  return {shared,enabled};
}
const near=(v,r)=>Number.isFinite(v)&&Number.isFinite(r)&&Math.abs(v-r)<=1e-8+Math.abs(r)*1e-12;

const same=(v,r)=>near(v,r)&&Math.sign(v)===Math.sign(r);

function validatedEnvironment(document,entry,expectedDigest){
  requireClaim(entry&&Object.keys(entry).length===2&&own(entry,'claim')&&own(entry,'sourceInputDigest')&&
    entry.sourceInputDigest===expectedDigest,'stale-environment-declaration');
  const profile=entry.claim?.soilProfile;
  // A prior residual-bound declaration cannot stand in for objective consent.
  requireClaim(profile&&!own(profile,'checkSavedLimits')&&!own(profile,'limitUnits'),
    'unexpected-environment-limits');
  const scope=evaluateEnvironmentalObjectives(document,entry.claim);
  const ha=document.tables.RCR.reduce((s,r)=>s+r.Area,0);
  requireClaim(scope.referenceVersion===document.provenance.version&&scope.farmId===document.farmId&&
    scope.scope===ENVIRONMENT_OBJECTIVES_SCOPE&&scope.native===false&&scope.nativeParity===false&&
    scope.ranking==='not-assessed'&&scope.searchEligible===false&&ha>0&&same(ha,scope.areaHa)&&
    same(ha,profile.areaHa),'unmatched-environment-source');
  return scope;
}

/** Recompute the module split as well as the reported total, never the other way round. */
function archiveEnvironment(goal,env,modules,refValue){
  const terms=[];
  function pair(v,r){
    requireClaim(Number.isFinite(v)&&Number.isFinite(r),'missing-environment-reference');
    terms.push(same(v,r));
  }
  if(goal.key===OM_GOAL){
    const annual=modules?.OmBalance,perHa=modules?.OmBalancePerHa;
    requireClaim(refValue===perHa?.Balance&&env.om.perHa.Balance===goal.value,'unmatched-environment-total');
    for(const [key,v] of Object.entries(env.om.annual)){
      pair(v,annual?.[key]);pair(env.om.perHa[key],perHa?.[key]);
      requireClaim(same(annual[key]/env.areaHa,perHa[key]),'unmatched-environment-reference-area');
    }
  }else{
    const gh=modules?.GHGs,x=env.ghg;
    requireClaim(refValue===gh?.TotalEmissionCO2eqPerHa&&x.TotalEmissionCO2eqPerHa===goal.value&&
      x.groupUnit==='kg CO2eq/year','unmatched-environment-total');
    pair(x.TotalEmissionCO2eq,gh?.TotalEmissionCO2eq);
    pair(x.TotalEmissionCO2eqPerHa,refValue);
    requireClaim(same(gh.TotalEmissionCO2eq/env.areaHa,refValue),'unmatched-environment-reference-area');
    for(const [key,v] of Object.entries(x.groups))pair(v,gh[key]?.CO2eq);
  }
  return terms;
}

/** The rows stay in source declaration order, not a presumed DE ordering. */
export async function reviewObjectiveEvidence(document,request,evidence={}){
  const d=structuredClone(document),q=structuredClone(request),c=structuredClone(evidence);
  const {shared,enabled}=inputClaims(d,c);
  const {document:edited,review:trial}=await reviewSavedDecisions(d,q,shared);
  return measureGoals(edited,trial,c,enabled);
}

async function measureGoals(edited,trial,c,enabled,strictWeights=true){
  const environment=own(c,'environment')?validatedEnvironment(edited,c.environment,trial.editedInputDigest):null;
  const rows=[];
  for(const role of trial.rows.filter(x=>x.objective)){
    const {id,key,direction,constraint,weight}=role,branch=sources.get(key)?.[0];
    const row={id,key,direction,weight,alsoLimit:constraint,limitStatus:null,group:null,value:null,unit:null,
      evidenceDigest:null,reason:'unsupported-goal'};
    rows.push(row);
    if(!branch||enabled.get(branch)?.get(key)?.id!==id)continue;
    if(!own(c,branch)){row.reason=Number.isFinite(weight)?'not-confirmed':'unrecorded-goal-weight';continue;}
    if(!Number.isFinite(weight)){
      requireClaim(!strictWeights,'unrecorded-goal-weight');
      row.reason='unrecorded-goal-weight';continue;
    }
    row.evidenceDigest=await digest(c[branch]);
    if(constraint){
      if(role.status==='unverified'){row.reason=role.reason;continue;}
      requireClaim(['within','above','below'].includes(role.status)&&Number.isFinite(role.value)&&
        typeof role.unit==='string'&&role.unit.length>0,'bad-shared-measurement');
      Object.assign(row,{value:role.value,unit:role.unit,group:role.group,limitStatus:role.status,reason:null});
    }else if(branch==='environment'){
      const envRow=environment.rows.find(r=>r.id===id);
      const v=environment.values[key];
      requireClaim(envRow?.key===key&&envRow.direction===direction&&envRow.objective&&
        !envRow.constraint&&envRow.limitStatus===null&&v&&v.unit===ENVIRONMENT_OBJECTIVE_UNITS[key]&&
        envRow.unit===v.unit&&envRow.value===v.value&&envRow.reason===v.reason&&envRow.status===v.status,
        'unmatched-environment-role');
      const x=key===OM_GOAL?environment.om:environment.ghg;
      const perHa=key===OM_GOAL?x.perHa.Balance:x.TotalEmissionCO2eqPerHa;
      const annual=key===OM_GOAL?x.annual.Balance:x.TotalEmissionCO2eq;
      requireClaim(x.perHaUnit===v.unit&&x.annualUnit===(key===OM_GOAL?'kg OM/year':'t CO2eq/year')&&
        perHa===v.value,'unmatched-environment-unit');
      row.unit=v.unit;
      if(v.value===null){
        requireClaim(annual===null&&v.status==='unavailable'&&typeof v.reason==='string'&&v.reason,
          'unmatched-environment-missing');
        row.reason=v.reason;continue;
      }
      requireClaim(v.status==='finite'&&v.reason===null&&same(annual/environment.areaHa,v.value),
        'unmatched-environment-area');
      Object.assign(row,{value:v.value,group:key===OM_GOAL?'organic-matter':'greenhouse-gases',reason:null});
    }else if(key===HOUSEHOLD_LEISURE_POINTER){
      requireClaim(c.herdRun?.sourceInputDigest===trial.editedInputDigest,'stale-annual-result');
      const res=await reviewNativeAnnualLabour(edited,c.herdRun),m=res.outcomes.find(r=>r.outputIndicator.id===id);
      requireClaim(m?.outputIndicator.key===key&&m.outputIndicator.objective&&m.outputIndicator.direction===direction&&
        !m.outputIndicator.constraint&&m.limitStatus===null&&res.sourceInputDigest===trial.editedInputDigest&&
        res.farmId===trial.farmId&&Number.isFinite(m.value)&&m.unit==='h/year','unmatched-goal');
      Object.assign(row,{value:m.value,unit:m.unit,group:'labour',reason:null});
    }else{
      const r=key===PROFIT_POINTER?await reviewAnnualProfitOnly(edited,c.profitRun):
        await reviewCropEnergyObjective(edited,c.cropEnergy);
      requireClaim(r.outputIndicator.id===id&&r.outputIndicator.key===key&&r.outputIndicator.objective&&
        !r.outputIndicator.constraint&&r.outputIndicator.direction===direction&&
        r.sourceInputDigest===trial.editedInputDigest&&r.farmId===trial.farmId&&Number.isFinite(r.value),
        'unmatched-goal');
      Object.assign(row,{unit:r.unit,value:r.value,group:key===PROFIT_POINTER?'profit':'crop-methane',reason:null});
    }
  }
  return {schema:'FarmSystemDesign.FarmDESIGN.ObjectiveEvidence',schemaVersion:1,...undecided,
    sourceInputDigest:trial.sourceInputDigest,editedInputDigest:trial.editedInputDigest,
    settingsDigest:trial.settingsDigest,vectorDigest:trial.vectorDigest,
    farmId:trial.farmId,order:'saved-document',rows,counts:counts(rows)};
}

function counts(rows){
  const measured=rows.filter(r=>r.reason===null),dual=measured.filter(r=>r.alsoLimit).length;
  return {objectives:rows.length,measured:measured.length,sharedWithLimits:dual,
    objectiveOnly:measured.length-dual,unverified:rows.length-measured.length};
}

/** One evaluation for the optional panel. Shared roles use the same fresh
 * measurement. A missing weight does not invalidate a legitimate limit. */
export async function reviewTrialWithObjectives(document,request,evidence={}){
  const d=structuredClone(document),q=structuredClone(request),declarations=structuredClone(evidence);
  requireClaim(declarations&&Object.getPrototypeOf(declarations)===Object.prototype,'invalid-evidence');
  const active=activeIndicators(d),roles=active.filter(x=>x.objective),limits={...declarations};
  delete limits.environment;delete limits.cropEnergy;
  if(roles.some(r=>!r.constraint&&objectiveBranch(r)==='profitRun'))delete limits.profitRun;
  if(roles.some(r=>!r.constraint&&r.key===HOUSEHOLD_LEISURE_POINTER&&objectiveBranch(r)==='herdRun')&&
    !active.some(isAnnualLabourBound))delete limits.herdRun;
  const trial=await reviewSavedDecisions(d,q,limits);
  if(!roles.length||d.provenance?.version!=='4.21.7.0'||d.runtimeOptions?.networkMetrics!=='None'){
    requireClaim(Object.keys(limits).length===Object.keys(declarations).length,'unmatched-goal-evidence');
    return trial;
  }
  const c={};
  for(const row of trial.review.rows){
    const k=objectiveBranch(row);
    if(k&&own(declarations,k)&&(!row.constraint||Number.isFinite(row.weight)))c[k]=declarations[k];
  }
  requireClaim(Object.keys(declarations).every(k=>own(limits,k)||own(c,k)),'unmatched-goal-evidence');
  const {enabled}=inputClaims(d,c);
  const objectives=await measureGoals(trial.document,trial.review,c,enabled,false);
  return {...trial,objectives};
}

/** Same-input withdrawal for rendering only. Never accepted as a declaration. */
export function withdrawObjectiveBranch(report,baseline,branch){
  if(!report||!branch)return report;
  requireClaim(report.editedInputDigest===baseline?.editedInputDigest&&report.vectorDigest===baseline.vectorDigest&&
    report.sourceInputDigest===baseline.sourceInputDigest&&report.rows.length===baseline.rows.length,
    'stale-goal-baseline');
  const rows=report.rows.map((r,i)=>{
    requireClaim(r.id===baseline.rows[i].id&&r.key===baseline.rows[i].key&&baseline.rows[i].value===null,
      'unmatched-goal-baseline');
    return sources.get(r.key)?.[0]===branch?baseline.rows[i]:r;
  });
  return {...report,rows,counts:counts(rows)};
}

/** Same-input comparison only. No reference field is sent to a calculator. */
export async function compareArchivedObjectives(inputBytes,outputBytes,evidence={}){
  requireClaim(inputBytes instanceof Uint8Array&&inputBytes.length>0&&inputBytes.length<=8*1024*1024&&
    outputBytes instanceof Uint8Array&&outputBytes.length>0&&outputBytes.length<=32*1024*1024,'invalid-archive-size');
  const input=new Uint8Array(inputBytes),output=new Uint8Array(outputBytes),c=structuredClone(evidence);
  const decode=x=>new TextDecoder('utf-8',{fatal:true}).decode(x);
  const doc=parseDocument(decode(input)),{shared}=inputClaims(doc,c);
  const request={farmId:doc.farmId,inputDigest:await digest(doc),changes:[]};
  const review=await reviewObjectiveEvidence(doc,request,c);
  const audit=await compareSavedDecisions(input,output,shared),record=JSON.parse(decode(output));
  requireClaim(review.sourceInputDigest===audit.sourceInputDigest&&review.editedInputDigest===request.inputDigest&&
    review.vectorDigest===audit.vectorDigest&&review.settingsDigest===audit.settingsDigest,'unmatched-goal-source');
  const environment=own(c,'environment')?validatedEnvironment(doc,c.environment,request.inputDigest):null;
  const refs=new Map(audit.rows.map(r=>[r.id,r])),entries=[];
  for(const goal of review.rows){
    const ref=refs.get(goal.id),r=record.metrics.find(r=>r.key===goal.key),b=record.constraints.find(r=>r.key===goal.key);
    requireClaim(ref?.key===goal.key&&r?.isObjective===true&&r.direction===(goal.direction==='max'?1:-1)&&
      b?.enabled===goal.alsoLimit&&r.value===b.value,'unmatched-goal-reference');
    const row={...goal,rawReferenceUnitKnown:ref.unitKnown,unitBasis:null,
      comparable:false,exact:null,sameSign:null,withinTolerance:null,sameInterval:null,partsChecked:0,partsMatch:null};
    entries.push(row);
    if(goal.reason!==null)continue;
    if(goal.alsoLimit){
      if(!ref.comparable){row.reason='missing-limit-reference';continue;}
      row.sameInterval=ref.sameInterval;
      row.unitBasis=ref.unitBasis??'reported';
    }else{
      requireClaim(!ref.comparable&&goal.limitStatus===null,'invented-limit');
      requireClaim(r.unit===goal.unit&&ref.unitKnown,'unmatched-goal-unit');
      row.unitBasis='reported';
    }
    if(goal.key===PROFIT_POINTER){
      const run=goal.alsoLimit?compareArchivedOperatingProfit:compareArchivedProfitOnly;
      const result=await run(doc,c.profitRun,input,output);
      requireClaim(result.value===goal.value&&result.comparison.rawInputDigest===audit.rawInputDigest&&
        result.comparison.rawOutputDigest===audit.rawOutputDigest,'unmatched-profit-objective');
      row.partsChecked=result.comparison.terms.length;
      row.partsMatch=result.comparison.allTermsWithinTolerance&&result.comparison.terms.every(({key})=>{
        const value=key.split('.').reduce((node,part)=>node[part],record.modules.EconResults);
        return Math.sign(result.ledger[key])===Math.sign(value);
      });
    }else if(goal.key===ENERGY_OBJECTIVE){
      const result=await compareArchivedCropEnergy(input,output,c.cropEnergy);
      requireClaim(result.objective.value===goal.value&&result.rawInputDigest===audit.rawInputDigest&&
        result.rawOutputDigest===audit.rawOutputDigest,'unmatched-crop-objective');
      row.partsChecked=result.products.length;
      row.partsMatch=result.products.every(x=>x.withinTolerance&&x.sameSign);
    }else if(goal.key===OM_GOAL||goal.key===GHG_GOAL){
      const terms=archiveEnvironment(goal,environment,record.modules,r.value);
      row.partsChecked=terms.length;
      row.partsMatch=terms.every(Boolean);
    }else if(goal.key===HOUSEHOLD_LEISURE_POINTER){
      const v=readArchivedLabourComponent(record,goal.key);
      requireClaim(Object.is(v.value,r.value)&&v.unit===goal.unit&&r.unit==='h/year','unmatched-labour-total');
    }else if(goal.key===REGULAR_LABOUR_POINTER){
      requireClaim(r.value===record.modules?.Labour?.Balance?.Regular&&r.unit==='h/year','unmatched-labour-total');
    }else if(goal.key===NITROGEN_GOAL){
      requireClaim(r.value===record.modules?.NutrientFlowsPerHa?.Balance?.N&&
        row.unitBasis==='confirmed-annual-and-per-ha-balances'&&goal.unit==='kg N/ha/year','unmatched-nitrogen-total');
    }else requireClaim(false,'unsupported-goal');
    Object.assign(row,{comparable:true,exact:Object.is(goal.value,r.value),sameSign:Math.sign(goal.value)===Math.sign(r.value),
      withinTolerance:near(goal.value,r.value)});
  }
  return {...review,rows:entries,rawInputDigest:audit.rawInputDigest,rawOutputDigest:audit.rawOutputDigest,
    archiveIdentity:audit.archiveIdentity,counts:{...review.counts,compared:entries.filter(r=>r.comparable).length,
      matching:entries.filter(r=>r.comparable&&r.sameSign&&r.withinTolerance&&r.sameInterval!==false&&r.partsMatch!==false).length}};
}
