/**
 * Read-only bridge between an explicitly confirmed annual herd-and-labour run
 * and explicitly enabled original OUV declarations. Does not run an optimizer.
 */
import {canonical,digest} from './document.js';
import {HERD_PROFILE,HERD_REFERENCE,HERD_SCOPE,HERD_UNITS} from './annual-herd-contract.js';
import {runHerdAnnualTrial} from './annual-herd-panel.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {auditOriginalPair} from './native-reference-replay.js';

export const REGULAR_LABOUR_POINTER='sLabour:LabourBalance.Balance:Regular';
export const CASUAL_LABOUR_POINTER='sLabour:LabourBalance.Balance:Casual';
export const HOUSEHOLD_LEISURE_POINTER='LabourBalance:Labour balance:HouseholdLeisureTime';
const regularMetric='Labour.Balance.Regular';
const fields=new Map([
  [REGULAR_LABOUR_POINTER,regularMetric],
  [CASUAL_LABOUR_POINTER,'Labour.Balance.Casual'],
  [HOUSEHOLD_LEISURE_POINTER,'Labour.HouseholdLeisureTime']
]);
export const isAnnualLabourBound=row=>row.constraint&&fields.has(row.key);
const leisureGoal=row=>row.objective&&row.key===HOUSEHOLD_LEISURE_POINTER&&row.direction==='max';
const unit='h/year';
const boundaries={native:false,nativeParity:false,searchEligible:false,verifiedForEdits:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed'};

/**
 * The caller must supply an existing annual run from this exact document.
 * Neither OUV.Original nor a number embedded in the import can enable the bridge.
 */
async function verifiedAnnualRun(document,annualRun){
  const d=structuredClone(document),run=structuredClone(annualRun);
  check(d?.provenance?.version===HERD_REFERENCE&&d?.runtimeOptions?.networkMetrics==='None','unsupported-annual-origin');
  check(run?.scope===HERD_SCOPE&&run.originalReference===HERD_REFERENCE&&run.searchEligible===false&&
    run.result?.farmId===d.farmId&&run.result?.profile===HERD_PROFILE,'missing-annual-confirmation');
  const sourceInputDigest=await digest(d);
  check(run.sourceInputDigest===sourceInputDigest,'stale-annual-result');
  check(run.declaration?.coverage==='complete-annual-document'&&
    canonical(run.declaration?.units)===canonical(HERD_UNITS),'missing-unit-confirmation');
  // Recalculate only the previously declared annual scope. All fields of the
  // passed run, not just the one convenient value, have to match.
  const verified=await runHerdAnnualTrial(d,run.declaration);
  check(canonical(verified)===canonical(run),'inconsistent-annual-result');
  return {d,verified,sourceInputDigest,sourceRunDigest:await digest(verified)};
}

function measurement(verified,metricKey){
  const matches=verified.result.metrics.filter(v=>v.key===metricKey),metric=matches[0];
  check(matches.length===1&&metric.status==='finite'&&metric.source===HERD_PROFILE&&metric.unit===unit&&
    Number.isFinite(metric.value),'invalid-annual-measurement');
  return metric.value;
}

export async function reviewAnnualRegularLabour(document,annualRun){
  const {d,verified,sourceInputDigest,sourceRunDigest}=await verifiedAnnualRun(document,annualRun);
  const roles=activeIndicators(d),row=roles.find(r=>r.key===REGULAR_LABOUR_POINTER);
  check(row?.constraint,'no-active-regular-labour-limit');
  const value=measurement(verified,regularMetric);
  const status=value<row.minimum?'below':value>row.maximum?'above':'within';
  return {schema:'FarmSystemDesign.FarmDESIGN.RegularLabourLimit',schemaVersion:1,...boundaries,
    farmId:d.farmId,sourceInputDigest,sourceRunDigest,
    declaration:verified.declaration,engine:verified.result.engine,engineVersion:verified.result.engineVersion,
    scope:HERD_SCOPE,profile:HERD_PROFILE,originalReference:HERD_REFERENCE,metricKey:regularMetric,unit,value,
    outputIndicator:row,status,otherLimitsNotChecked:roles.filter(r=>r.constraint).length-1,
    objectivesNotRanked:roles.filter(r=>r.objective).length,warnings:verified.result.warnings};
}

/** Recalculate the signed annual ledger once for all enabled labour roles of
 * this trial. Inactive declarations and OUV.Original are not measurements. */
export async function reviewNativeAnnualLabour(document,annualRun){
  const {d,verified,sourceInputDigest,sourceRunDigest}=await verifiedAnnualRun(document,annualRun);
  const rows=activeIndicators(d).filter(r=>isAnnualLabourBound(r)||leisureGoal(r));
  check(rows.length>0,'no-active-annual-labour-indicator');
  const outcomes=rows.map(row=>{
    const metricKey=fields.get(row.key),value=measurement(verified,metricKey),
      limitStatus=!row.constraint?null:value<row.minimum?'below':value>row.maximum?'above':'within';
    return {outputIndicator:row,metricKey,value,unit,limitStatus};
  });
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualLabourRoles',schemaVersion:1,...boundaries,
    farmId:d.farmId,sourceInputDigest,sourceRunDigest,outcomes};
}

const close=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.sign(x)===Math.sign(y)&&
  Math.abs(x-y)<=1e-8+1e-12*Math.abs(y);

/** For an already paired original result only. The casual component may not
 * carry a unit label; verify annual hours via §6.7 AND its original ledger. */
export function readArchivedLabourComponent(record,key){
  const casual=key===CASUAL_LABOUR_POINTER;
  check(casual||key===HOUSEHOLD_LEISURE_POINTER,'no-archived-labour-component');
  const a=record?.modules?.Labour,metricKey=fields.get(key);
  const matching=record?.metrics?.filter(x=>x?.key===metricKey),m=matching?.[0];
  const value=casual?a?.Balance?.Casual:a?.HouseholdLeisureTime;
  check(matching?.length===1&&m.native===true&&m.status==='finite'&&Number.isFinite(value)&&
    Object.is(m.value,value),'unmatched-labour-component');
  const originalUnit=m.unit;
  check(originalUnit===unit||casual&&originalUnit===null,'unmatched-labour-unit');
  let components;
  if(casual){
    components=['OwnLabour','FarmLabour','CropLabour','HerdLabour','HiredLabor'].map(k=>a?.[k]?.Casual);
    const [own,farm,crop,herd,hired]=components;
    check(components.every(Number.isFinite)&&close(own-((farm+crop+herd)-hired),value),'unmatched-labour-ledger');
  }else{
    const {HouseholdAvailableWorkTime:avail,HouseholdFarmLabor:farm,HouseholdOffFarmLabor:off}=a;
    components=[avail,farm,off];
    check(components.every(Number.isFinite)&&close(avail-farm-off,value),'unmatched-labour-ledger');
  }
  return {metricKey,value,unit,originalUnit,componentsCompared:components.length,
    unitBasis:originalUnit===unit?'reported':'confirmed-annual-labour-ledger-and-manual'};
}

/** Compare actual annual component outputs. This does not infer that either
 * was enabled as a limit/goal in the original saved projects. */
export async function compareArchivedAnnualLabourComponents(document,annualRun,originalInputBytes,originalOutputBytes){
  const input=new Uint8Array(originalInputBytes),output=new Uint8Array(originalOutputBytes);
  const [v,archive]=await Promise.all([verifiedAnnualRun(document,annualRun),auditOriginalPair(input,output)]);
  check(archive.farmId===v.d.farmId&&archive.sourceInputDigest===v.sourceInputDigest,'different-archived-input');
  const record=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(output));
  const rows=[CASUAL_LABOUR_POINTER,HOUSEHOLD_LEISURE_POINTER].map(key=>{
    const raw=readArchivedLabourComponent(record,key),value=measurement(v.verified,raw.metricKey);
    return {key,metricKey:raw.metricKey,unit:raw.unit,originalUnit:raw.originalUnit,unitBasis:raw.unitBasis,
      componentsCompared:raw.componentsCompared,referenceSign:Math.sign(raw.value),
      sameSign:Math.sign(value)===Math.sign(raw.value),withinTolerance:close(value,raw.value),
      bitIdentical:Object.is(value,raw.value),originalSavedRole:archive.rows.some(r=>r.key===key)};
  });
  return {referenceVersion:archive.version,sourceInputDigest:archive.sourceInputDigest,rawInputDigest:archive.rawInputDigest,
    rawOutputDigest:archive.rawOutputDigest,...boundaries,rows};
}

/** Private, optional numerical audit. A matching single observation is not solver parity. */
export async function compareArchivedRegularLabour(document,annualRun,originalInputBytes,originalOutputBytes){
  const [review,archive]=await Promise.all([reviewAnnualRegularLabour(document,annualRun),
    auditOriginalPair(originalInputBytes,originalOutputBytes)]);
  check(archive.farmId===review.farmId&&archive.sourceInputDigest===review.sourceInputDigest,
    'different-archived-input');
  const item=archive.rows.find(r=>r.key===REGULAR_LABOUR_POINTER);
  check(item?.id===review.outputIndicator.id&&item.unit===unit&&item.constraint&&
    item.minimum===review.outputIndicator.minimum&&item.maximum===review.outputIndicator.maximum,'unmatched-annual-reference');
  const nativeStatus=item.referenceValue<item.minimum?'below':item.referenceValue>item.maximum?'above':'within';
  const exact=Object.is(review.value,item.referenceValue);
  return {...review,comparison:{rawInputDigest:archive.rawInputDigest,rawOutputDigest:archive.rawOutputDigest,
    archiveIdentity:archive.archiveIdentity,recordedValue:item.referenceValue,bitIdentical:exact,
    boundStatusMatches:review.status===nativeStatus,referenceStatus:nativeStatus}};
}
