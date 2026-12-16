/**
 * One read-only OUV check. The annual accounting declaration, the imported
 * project and the entire recomputed run must agree. No access to the optimizer.
 */
import {canonical,digest} from './document.js';
import {ANNUAL_PROFILE} from './annual-structure.js';
import {ANNUAL_FORM_LIMIT,runAnnualTrial} from './annual-structure-panel.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {auditOriginalPair} from './native-reference-replay.js';

export const PROFIT_POINTER='EconomicResults:EconomicResults:OperatingProfit';
const version='4.21.7.0',metricKey='EconResults.OperatingProfit';
const subtotal=['GrossMarginCrops','GrossMarginAnimals'];
const costs=['GeneralCosts','LandCosts','EquipmentCosts','BuildingCosts','PesticideCosts',
  'ManureCosts','GreenManureCosts','RegularLabourCosts','CasualLabourCosts'];
const animalCosts=['FeedCosts','BeddingCosts','AnimalCosts','InterestCosts','OtherCosts'];
const animalTerms=['Returns',...animalCosts,'Margin'];
const keys=[...subtotal,...costs,...animalTerms.map(k=>'AnimalMargins.'+k),'OperatingProfit'];
const status=(v,{minimum,maximum})=>v<minimum?'below':v>maximum?'above':'within';
const match=(v,r)=>Number.isFinite(v)&&Number.isFinite(r)&&Math.abs(v-r)<=1e-8+Math.abs(r)*1e-12;
const ratio=v=>Number.isFinite(v)&&v>=0&&v<=1;

// A valid annual budget can have a wider scope than this native-limit check.
// In particular a user-entered price per tonne is valid for the independent
// budget, but does not match the direct amount × price convention checked here.
// No new revenue category. These are already represented in the independent
// annual ledger, and were checked only on an objective with no enabled limits.
const cropUses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
function confirmUnassignedProducts(t,finance,goalOnly){
  const ids=finance.noAllocationProductIds;
  if(!ids.length)return;
  // The reconstructed annual run has checked the complete ID set against this
  // document. A missing value is not zero; a price times yield is not a sale.
  check(goalOnly&&finance.noSeparateCostOrRevenueLedgers===true,'unallocated-self-supply');
  const crops=new Map(t.PRD.map(p=>[p.PrdID,p]));
  for(const id of ids){
    const p=crops.get(id);
    check(p?.FullSelfSupply===true&&cropUses.every(k=>p[k]===0)&&
      Number.isFinite(p.FreshPrice)&&p.FreshPrice>=0&&Number.isFinite(p.FreshYield)&&p.FreshYield>=0,
      'unallocated-self-supply');
  }
}
function priceBasis(t,finance,goalOnly){
  const {FRT,PST}=finance.costUnitDeclarations;
  check(FRT.length+PST.length<=ANNUAL_FORM_LIMIT&&
    [...FRT,...PST].every(row=>row.amountUnit===row.pricePer),'different-price-basis');
  confirmUnassignedProducts(t,finance,goalOnly);
  for(const m of t.MAN){
    check(typeof m.FullSelfSupply==='boolean'&&Number.isFinite(m.Price)&&m.Price>=0&&
      (m.FullSelfSupply||m.Price===0)&&ratio(m.FractionToSoil)&&ratio(m.FractionBeddingMaterial)&&
      ratio(m.ProportionAtSite),'unconfirmed-manure-cost');
  }
  const animals=new Map(t.ANM.map(r=>[r.AnmID,r]));
  const products=new Set(t.APR.map(r=>r.AnmID));
  check(t.ANM.every(a=>products.has(a.AnmID))&&t.ARR.every(r=>animals.get(r.RepID).ReplacementRate===0),
    'unsupported-profit-herd');
  for(const p of t.APR){
    const type=p.ProductType.toLowerCase();
    // A declared but inactive egg product cannot create returns, feed costs
    // or home use. A positive harvest, missing mass, nonzero use or sale
    // requires its own validated path. Do not broaden the active limit.
    const inactiveEgg=goalOnly&&type==='eggs'&&p.Production===0&&p.ToAnimals===0&&p.ToHomeUse===0&&
      p.FullSelfSupply===false&&p.MarketableProportion===1&&p.FractionNonGrazPeriod===0&&
      Number.isFinite(p.FreshPrice)&&p.FreshPrice>=0;
    check((inactiveEgg||type==='milk'||(type==='meat'&&p.MarketableProportion===animals.get(p.AnmID).Carcass/100))&&
      ratio(p.FractionNonGrazPeriod),'unsupported-profit-product');
  }
}
function profitLedger(diagnostics,value){
  const ledger=Object.fromEntries(keys.map(k=>[k,diagnostics['EconResults.'+k]]));
  check(keys.every(k=>Number.isFinite(ledger[k])),'missing-profit-term');
  const animal=animalCosts.reduce((margin,k)=>margin-ledger['AnimalMargins.'+k],ledger['AnimalMargins.Returns']);
  const profit=ledger.GrossMarginCrops+ledger.GrossMarginAnimals-costs.reduce((sum,k)=>sum+ledger[k],0);
  check(animal===ledger['AnimalMargins.Margin']&&animal===ledger.GrossMarginAnimals&&
    profit===value&&profit===ledger.OperatingProfit,'unreconciled-profit');
  return ledger;
}
// Separate entry points: an objective does not create a limit or change a saved switch.
export function reviewAnnualOperatingProfit(document,annualRun){
  return reviewProfit(document,annualRun,false);
}
export function reviewAnnualProfitOnly(document,annualRun){
  return reviewProfit(document,annualRun,true);
}
async function reviewProfit(document,annualRun,goalOnly){
  const d=structuredClone(document),run=structuredClone(annualRun);
  check(d?.provenance?.version===version&&d?.runtimeOptions?.networkMetrics==='None','unsupported-annual-origin');
  check(run?.schema==='FarmSystemDesign.FarmDESIGN.AnnualStructureRun'&&run.schemaVersion===1&&
    run.scope==='one-farm-one-household-one-member-one-model-year'&&run.originalReference===version&&
    run.searchEligible===false&&run.result?.farmId===d.farmId&&run.result.profile===ANNUAL_PROFILE,
    'missing-annual-confirmation');
  const sourceInputDigest=await digest(d);
  check(run.sourceInputDigest===sourceInputDigest,'stale-annual-result');
  const roles=activeIndicators(d),row=roles.find(r=>r.key===PROFIT_POINTER);
  if(goalOnly){
    check(row?.objective&&!row.constraint&&row.direction==='max','unsupported-profit-objective');
    const saved=d.optimization.indicators.filter(r=>r.OuvID===row.id);
    check(saved.length===1&&Number.isFinite(saved[0].Weight),'ambiguous-profit-objective');
  }else check(row?.constraint,'no-active-operating-profit-limit');
  const verified=await runAnnualTrial(d,run.declaration);
  check(canonical(verified)===canonical(run),'inconsistent-annual-result');
  const {result,declaration}=verified,finance=declaration.finance;
  const currency=d.tables.ECN[0].Currenc,unit=currency+'/year';
  check(result.supported==='annual-labour-and-budget'&&result.financeReason===null&&currency&&
    finance?.currency?.sourceLabel===currency&&result.currencyIdentity===finance.currency.kind,'unavailable-profit');
  priceBasis(d.tables,finance,goalOnly);
  const metric=result.metrics.find(m=>m.key===metricKey);
  check(metric?.status==='finite'&&metric.source===ANNUAL_PROFILE&&metric.unit===unit&&
    Number.isFinite(metric.value),'invalid-annual-measurement');
  const {value}=metric,ledger=profitLedger(result.diagnostics,value);
  return {schema:goalOnly?'FarmSystemDesign.FarmDESIGN.OperatingProfitObjective':
    'FarmSystemDesign.FarmDESIGN.OperatingProfitLimit',schemaVersion:1,
    native:false,nativeParity:false,searchEligible:false,verifiedForEdits:false,
    wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',
    farmId:d.farmId,sourceInputDigest,sourceRunDigest:await digest(verified),
    declaration,engine:result.engine,engineVersion:result.engineVersion,scope:verified.scope,
    profile:ANNUAL_PROFILE,originalReference:version,metricKey,unit,value,ledger,
    outputIndicator:row,status:goalOnly?null:status(value,row),
    otherLimitsNotChecked:roles.filter(r=>r.constraint).length-(goalOnly?0:1),
    objectivesNotRanked:roles.filter(r=>r.objective).length,warnings:result.warnings};
}

/** Optional local QA only. Never take a bound decision from a stored Original. */
export function compareArchivedOperatingProfit(document,annualRun,originalInputBytes,originalOutputBytes){
  return compareProfit(document,annualRun,originalInputBytes,originalOutputBytes,false);
}
export function compareArchivedProfitOnly(document,annualRun,originalInputBytes,originalOutputBytes){
  return compareProfit(document,annualRun,originalInputBytes,originalOutputBytes,true);
}
async function compareProfit(document,annualRun,originalInputBytes,originalOutputBytes,goalOnly){
  const bytes=new Uint8Array(originalOutputBytes);
  const [review,archive]=await Promise.all([reviewProfit(document,annualRun,goalOnly),
    auditOriginalPair(originalInputBytes,bytes)]);
  check(archive.farmId===review.farmId&&archive.sourceInputDigest===review.sourceInputDigest,
    'different-archived-input');
  const item=archive.rows.find(r=>r.key===PROFIT_POINTER),row=review.outputIndicator;
  check(item?.id===row.id&&item.unit===review.unit&&item.constraint===!goalOnly&&
    item.minimum===row.minimum&&item.maximum===row.maximum,'unmatched-annual-reference');
  const original=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const econ=original.modules?.EconResults;
  const metric=original.metrics.find(r=>r.key===PROFIT_POINTER);
  const saved=original.constraints.find(r=>r.key===PROFIT_POINTER);
  check(metric.isObjective===row.objective&&(!row.objective||metric.direction===(row.direction==='max'?1:-1))&&
    econ?.OperatingProfit===item.referenceValue&&saved.value===item.referenceValue,'unmatched-profit-reference');
  const terms=keys.map(key=>{
    const v=review.ledger[key],ref=key.split('.').reduce((x,k)=>x?.[k],econ);
    check(Number.isFinite(ref),'missing-profit-reference-term');
    return {key,withinTolerance:match(v,ref),bitIdentical:Object.is(v,ref)};
  });
  const referenceStatus=goalOnly?null:status(item.referenceValue,item);
  return {...review,comparison:{rawInputDigest:archive.rawInputDigest,rawOutputDigest:archive.rawOutputDigest,
    archiveIdentity:archive.archiveIdentity,recordedValue:item.referenceValue,
    bitIdentical:Object.is(review.value,item.referenceValue),withinTolerance:match(review.value,item.referenceValue),
    terms,allTermsWithinTolerance:terms.every(term=>term.withinTolerance),
    boundStatusMatches:goalOnly?null:review.status===referenceStatus,referenceStatus}};
}
