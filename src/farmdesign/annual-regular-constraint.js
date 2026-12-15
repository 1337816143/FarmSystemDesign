/**
 * Read-only bridge between an explicitly confirmed annual herd-and-labour run
 * and one original OUV declaration. Never exposed to the area search or solver.
 */
import {canonical,digest} from './document.js';
import {HERD_PROFILE,HERD_REFERENCE,HERD_SCOPE,HERD_UNITS} from './annual-herd-contract.js';
import {runHerdAnnualTrial} from './annual-herd-panel.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {auditOriginalPair} from './native-reference-replay.js';

export const REGULAR_LABOUR_POINTER='sLabour:LabourBalance.Balance:Regular';
const metricKey='Labour.Balance.Regular';
const unit='h/year';
const boundaries={native:false,nativeParity:false,searchEligible:false,verifiedForEdits:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed'};

/**
 * The caller must supply an existing annual run from this exact document.
 * Neither OUV.Original nor a number embedded in the import can enable the bridge.
 */
export async function reviewAnnualRegularLabour(document,annualRun){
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
  const metric=verified.result.metrics.find(m=>m.key===metricKey);
  check(metric?.status==='finite'&&metric.source===HERD_PROFILE&&metric.unit===unit&&Number.isFinite(metric.value),
    'invalid-annual-measurement');
  const roles=activeIndicators(d),row=roles.find(r=>r.key===REGULAR_LABOUR_POINTER);
  check(row?.constraint,'no-active-regular-labour-limit');
  const {value}=metric;
  const status=value<row.minimum?'below':value>row.maximum?'above':'within';
  return {schema:'FarmSystemDesign.FarmDESIGN.RegularLabourLimit',schemaVersion:1,...boundaries,
    farmId:d.farmId,sourceInputDigest,sourceRunDigest:await digest(verified),
    declaration:verified.declaration,engine:verified.result.engine,engineVersion:verified.result.engineVersion,
    scope:HERD_SCOPE,profile:HERD_PROFILE,originalReference:HERD_REFERENCE,metricKey,unit,value,
    outputIndicator:row,status,otherLimitsNotChecked:roles.filter(r=>r.constraint).length-1,
    objectivesNotRanked:roles.filter(r=>r.objective).length,warnings:verified.result.warnings};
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
