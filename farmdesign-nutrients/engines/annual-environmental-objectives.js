/**
 * Scoped annual environmental objectives for FarmDESIGN 4.21.7.0.
 * Uses independent calculations from one input document. Archived output is
 * never a calculation input, and neither partial components nor unverified
 * pathways qualify as a whole-farm environmental objective.
 */
import {activeIndicators, requireDecision} from '../../src/farmdesign/native-decision-contract.js';
import {evaluateAnnualSoilLosses} from './annual-soil-losses.js';
import {evaluateManureStorage, MANURE_STORAGE_SCHEMA, MANURE_STORAGE_SCOPE} from './manure-storage.js';
import {MANURE_DM_SCHEMA, MANURE_DM_UNIT} from './manure-dry-matter.js';
import {ANIMAL_FLOW_SCHEMA, ANIMAL_FLOW_UNITS} from './animal-product-flows.js';
import {evaluateSoilOMComponents,evaluateNitrogenEmissions} from './soil-components.js';
import {FEED_INTAKE_SCHEMA, FEED_INTAKE_UNITS} from '../../src/farmdesign/annual-feed-intake.js';
import {SITE_SCHEMA, SITE_UNITS} from '../../src/farmdesign/annual-manure-sites.js';

export const ENVIRONMENT_OBJECTIVES_SCHEMA='FarmSystemDesign.FarmDESIGN.EnvironmentObjectives.v1';
export const ENVIRONMENT_OBJECTIVES_SCOPE='reviewed-annual-environment-mixed-farm';
export const ENVIRONMENT_OBJECTIVE_UNITS=Object.freeze({
 'OrganicMatter:Organic matter balance:Balance':'kg OM/ha/year',
 'GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa':'t CO2eq/ha/year'
});
const OM_KEY='OrganicMatter:Organic matter balance:Balance';
const GHG_KEY='GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa';
const USES=Object.freeze(['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction']);
const N2O_PER_N=44/28, GWP_CH4=21, GWP_N2O=310;
const numeric=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER&&(x===0||Math.abs(x)>=2**-1022);
const nonnegative=x=>numeric(x)&&x>=0;
const fraction=x=>nonnegative(x)&&x<=1;
const percentage=x=>nonnegative(x)&&x<=100;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x,keys)=>obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(bool,code)=>requireDecision(bool,'environment-'+code);
const near=(a,b)=>numeric(a)&&numeric(b)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12;
const number=x=>(need(numeric(x),'arithmetic'),x);
const sum=xs=>xs.some(x=>!numeric(x))?null:xs.reduce((a,b)=>number(a+b),0);
const scale=(x,d)=>x===null?null:number(x/d);
function product(...xs){
 if(!xs.every(nonnegative))return null;
 const r=number(xs.reduce((a,b)=>a*b,1));
 need(r!==0||xs.some(x=>x===0),'underflow');
 return r;
}
function component(report,k){
 return report.metrics.find(x=>x.key===k)?.value??null;
}
function cropTerms(t){
 const area=new Map(t.CRP.map(r=>[r.CrpID,0]));
 for(const r of t.RCR)area.set(r.CrpID,number(area.get(r.CrpID)+r.Area));
 const ledger=t.PRD.map(r=>{
  const total=sum(USES.map(k=>r[k]));
  const dry=product(area.get(r.CrpID),r.FreshYield,r.DMContent/100);
  need(nonnegative(total)&&nonnegative(dry),'crop-allocation');
  const partition=k=>number(r.FullSelfSupply?(total===0?0:dry*(r[k]/total)):r[k]);
  const soil=partition('ToSoil'),dig=partition('ToEnergyProduction');
  const greenOM=product(soil,1-r.AshContent/100),h=r.HumificationCoeff;
  // No default. The course set happened to enter 0.2 for each active
  // crop-product return, but the original reads the product-specific field.
  const greenRetainedOM=soil===0?0:fraction(h)?product(greenOM,h):null;
  return {PrdID:r.PrdID,CrpID:r.CrpID,soil,dig,burn:partition('ToBurning'),
   greenOM,greenRetainedOM,humification:fraction(h)?h:null,
   greenN:product(soil,r.NContent/100),
   digestiveOM:!dig?0:fraction(r.DegradationRateEP)?product(dig,1-r.AshContent/100,1-r.DegradationRateEP):null};
 });
 const crops=t.CRP.filter(x=>area.get(x.CrpID)>0).map(x=>{
  const areaHa=area.get(x.CrpID),ch4=product(areaHa,x.Crop_CH4_EF);
  return {CrpID:x.CrpID,areaHa,ch4,co2eq:product(ch4,GWP_CH4),baseResidueOM:product(areaHa,x.EffOrganicMatter)};
 });
 return {ledger,crops,greenOM:sum(ledger.map(x=>x.greenOM)),greenRetainedOM:sum(ledger.map(x=>x.greenRetainedOM)),
  greenN:sum(ledger.map(x=>x.greenN)),digDM:sum(ledger.map(x=>x.dig)),digOM:sum(ledger.map(x=>x.digestiveOM)),
  burnDM:sum(ledger.map(x=>x.burn)),cropCH4:sum(crops.map(x=>x.ch4))};
}
function purchased(t,siteFactor){
 const top=t.FRT.some(r=>r.Amount>0&&r.DMContent===0)?'zero-dm':
  t.CFR.length>0?'field-fertilizer':t.FRT.length===0?'no-purchase-ledger':null;
 const rows=t.FRT.map(r=>{
  if(top)return {id:r.FrtID,amountOM:null,lossOM:null,appliedN2O:null};
  const valid=nonnegative(r.Amount)&&percentage(r.DMContent)&&percentage(r.OMContent);
  const amountOM=valid?product(r.Amount,r.DMContent/100,r.OMContent/100):null;
  const h=r.HumificationCoeff;
  const lossOM=amountOM===0?0:!nonnegative(siteFactor)||siteFactor===0||!fraction(h)||h===0||h>=siteFactor?null:
   product(amountOM,1-h/siteFactor);
  const ef=r.AppliedNitrogen_N2O_EF;
  // The original dose for this emission reads purchase amount and
  // the recorded N percentage, without subtracting application losses
  // or converting purchase amount to DM. This is not a field-N dose.
  // Retain the surrounding supported-purchase and data-quality gates.
  const appliedN2O=nonnegative(r.Amount)&&percentage(r.DMContent)&&percentage(r.NContent)&&
   fraction(ef)&&fraction(r.ApplicationLoss)?product(r.Amount,r.NContent/100,ef,N2O_PER_N):null;
  return {id:r.FrtID,amountOM,lossOM,appliedN2O};
 });
 return {block:top,rows,addedOM:top?null:sum(rows.map(x=>x.amountOM)),lossOM:top?null:sum(rows.map(x=>x.lossOM)),
  appliedN2O:top?null:sum(rows.map(x=>x.appliedN2O))};
}
function reviewedStorage(d,c){
 const tableCounts=c.tableCounts, id=c.beddingManureId;
 try{
  return evaluateManureStorage(d,{
   schema:MANURE_DM_SCHEMA,farmId:d.farmId,units:MANURE_DM_UNIT,allToSoilReviewed:true,
   beddingAndFeedLossReviewed:true,beddingManureId:id,
   intake:{schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,
    units:FEED_INTAKE_UNITS,tableCounts,certifiedNoProductCropIds:c.nonProductActivityIds},
   site:{schema:SITE_SCHEMA,farmId:d.farmId,annualHoursReviewed:true,poolSharesReviewed:true,units:SITE_UNITS,
    zeroWeightIds:c.zeroWeightIds,blankSystemIds:c.blankSystemIds},
   animal:{schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,
    tableCounts,areaHa:c.areaHa,digestion:c.digestion,nonProductActivityIds:c.nonProductActivityIds,
    unallocatedFullSelfSupplyProductIds:c.unallocatedFullSelfSupplyProductIds}
  },{schema:MANURE_STORAGE_SCHEMA,farmId:d.farmId,storageReviewed:true,fieldReviewed:true,
   rateBasis:'fraction-for-whole-storage-period'});
 }catch(e){
  if(['storage-rates','storage-active-rate','storage-arithmetic','storage-composition','storage-mass'].includes(e?.code))
   return {scope:MANURE_STORAGE_SCOPE,unavailable:e.code,pools:[]};
  throw e;
 }
}
function manureEmissions(rows,soil){
 const byId=new Map(rows.map(r=>[r.ManID,r]));
 return soil.pools.map(({id,nitrogen:n})=>{
  const r=byId.get(id);
  need(r,'manure-id');
  if(!n)return {id,directN2O:null,appliedN2O:null,indirectN2O:null,co2eq:null};
  const {N,NLossStorage,NLossExcretion,NLossApplic}=n;
  const emission=(base,ef)=>fraction(ef)?product(base,ef,N2O_PER_N):null;
  const directN2O=emission(sum([N,NLossStorage,NLossApplic]),r.ManureNitrogen_N2O_EF);
  const appliedN2O=emission(sum([N,NLossApplic]),r.AppliedNitrogen_N2O_EF);
  const indirectN2O=emission(sum([NLossExcretion,NLossStorage,NLossApplic]),r.Volatilization_N2O_EF);
  return {id,directN2O,appliedN2O,indirectN2O,co2eq:product(sum([directN2O,appliedN2O,indirectN2O]),GWP_N2O)};
 });
}
function getOM(d,c,soil,cr,buy){
 const field=evaluateSoilOMComponents(d,c.areaHa),g=field.trace.correctionG;
 const pools=reviewedStorage(d,c);
 need(pools.scope===MANURE_STORAGE_SCOPE,'storage-scope');
 if(!pools.unavailable)need(pools.pools.length===d.tables.MAN.length&&(g===null&&pools.correctionG===null||near(g,pools.correctionG)),'storage-area');
 const kept=pools.unavailable?null:sum(pools.pools.map(x=>x.OM));
 const fieldLoss=pools.unavailable?null:sum(pools.pools.map(x=>product(x.CLossField,2)));
 const digHumif=d.tables.FRM[0].DigestateHumifCoeff;
 // In the supported evidence the original *adds kg digestate C loss as
 // is* to ManureBreakdown, unlike ordinary manure/fertilizer field losses.
 const digLossC=cr.digDM===0?0:fraction(digHumif)?product(cr.digOM,.45,1-digHumif):null;
 const hasFactor=nonnegative(g)&&g>0;
 const byCrop=cr.crops.map(x=>({CrpID:x.CrpID,areaHa:x.areaHa,
  rootStubbleOM:hasFactor?scale(x.baseResidueOM,g):null}));
 const byCropProduct=cr.ledger.map(x=>({PrdID:x.PrdID,CrpID:x.CrpID,returnedDM:x.soil,
  humification:x.humification,appliedOM:x.greenOM,
  effectiveOM:hasFactor?scale(x.greenRetainedOM,g):null}));
 const residualOM=component(field,'SoilOMComponents.CropResidues');
 need(residualOM===null||near(residualOM,sum(byCrop.map(x=>x.rootStubbleOM))),'crop-residues-reconciliation');
 const env=d.tables.ENV[0];
 const terms={
  CropResidues:residualOM,
  GreenManure:hasFactor?sum(byCropProduct.map(x=>x.effectiveOM)):null,
  Manure:sum([kept,cr.digOM]),
  AddedManure:buy.addedOM,
  ManureBreakdown:sum([fieldLoss,buy.lossOM,digLossC]),
  SomBreakdown:component(field,'SoilOMComponents.SomBreakdown'),
  Erosion:percentage(env.ErosionOmContent)?product(c.areaHa,env.ErosionAmount,13000,env.ErosionOmContent/100):null
 };
 const omitted=buy.block??pools.unavailable??(cr.digOM===null||digLossC===null?'digestate-om':
  cr.greenRetainedOM===null?'crop-humification':Object.values(terms).includes(null)?'om-input':null);
 const Balance=omitted?null:sum([terms.CropResidues,terms.GreenManure,terms.Manure,terms.AddedManure,
  -terms.ManureBreakdown,-terms.SomBreakdown,-terms.Erosion]);
 const annual={...terms,Balance},perHa=Object.fromEntries(Object.entries(annual).map(([k,x])=>[k,scale(x,soil.areaHa)]));
 return {annual,perHa,annualUnit:'kg OM/year',perHaUnit:'kg OM/ha/year',reason:omitted,
  cropInputs:{units:{areaHa:'ha',rootStubbleOM:'kg OM/year',returnedDM:'kg DM/year',
   humification:'fraction',appliedOM:'kg OM/year',effectiveOM:'kg OM/year'},byCrop,byCropProduct},
  trace:{g,greenOM:cr.greenOM,digesterSubstrateDM:cr.digDM,digestateOM:cr.digOM,
  digestateCLoss:digLossC,manurePoolOM:kept,manurePoolFieldOMLoss:fieldLoss,fertilizerFieldOMLoss:buy.lossOM}};
}
function getGHG(d,c,soil,cr,buy){
 const t=d.tables,n=evaluateNitrogenEmissions(d,c.areaHa),r=t.FRM[0].Residue_N2O_EF;
 const manure=manureEmissions(t.MAN,soil),herds=t.ANM.map(x=>({
  id:x.AnmID,entericCH4:product(x.AnmNumber,x.Enteric_CH4_EF),manureCH4:product(x.AnmNumber,x.Manure_CH4_EF)
 }));
 const subs={
  fixationN2O:component(n,'NitrogenEmissions.FixationN2O'),
  depositionN2O:component(n,'NitrogenEmissions.DepositionN2O'),
  residueN2O:fraction(r)?product(cr.greenN,r,N2O_PER_N):null,
  cropCH4:cr.cropCH4,burningCO2eq:cr.burnDM===0?0:null,
  entericCH4:sum(herds.map(x=>x.entericCH4)),manureCH4:sum(herds.map(x=>x.manureCH4)),
  manureDirectN2O:sum(manure.map(x=>x.directN2O)),manureAppliedN2O:sum(manure.map(x=>x.appliedN2O)),
  manureIndirectN2O:sum(manure.map(x=>x.indirectN2O)),fertilizerN2O:buy.appliedN2O
 };
 const groups={
  FixationEmission:product(subs.fixationN2O,GWP_N2O),
  DepositionEmission:product(subs.depositionN2O,GWP_N2O),
  ResidueEmission:product(subs.residueN2O,GWP_N2O),
  SumCropEmission:product(subs.cropCH4,GWP_CH4),
  SumAnimalEmission:product(sum([subs.entericCH4,subs.manureCH4]),GWP_CH4),
  SumManureEmission:sum(manure.map(x=>x.co2eq)),
  SumFertilizerEmission:product(subs.fertilizerN2O,GWP_N2O),
  SumBurningEmission:subs.burningCO2eq
 };
 const reason=buy.block??(cr.cropCH4===null?'crop-methane':cr.burnDM!==0?'field-burning':
  Object.values(groups).includes(null)?'ghg-input':null);
 const total=reason?null:scale(sum(Object.values(groups)),1000);
 return {TotalEmissionCO2eq:total,TotalEmissionCO2eqPerHa:scale(total,soil.areaHa),reason,
  groups,groupUnit:'kg CO2eq/year',annualUnit:'t CO2eq/year',perHaUnit:'t CO2eq/ha/year',
  components:subs,manure,herds,crops:cr.crops.map(({CrpID,areaHa,ch4,co2eq})=>(
   {CrpID,areaHa,ch4,co2eq})),cropUnits:{areaHa:'ha',ch4:'kg CH4/year',co2eq:'kg CO2eq/year'},
  historicalGWP:{CH4:GWP_CH4,N2O:GWP_N2O}};
}

/** Solver-facing values are recalculated from this candidate document and
 * explicitly scoped. This does not run or enable a search. */
export function evaluateEnvironmentalObjectives(document,claim){
 const d=structuredClone(document),q=structuredClone(claim);
 need(exact(q,['schema','farmId','coverage','unitBasisReviewed','soilProfile'])&&
  q.schema===ENVIRONMENT_OBJECTIVES_SCHEMA&&q.farmId===d?.farmId&&q.coverage===ENVIRONMENT_OBJECTIVES_SCOPE&&
  q.unitBasisReviewed===true&&obj(q.soilProfile),'review');
 const soil=evaluateAnnualSoilLosses(d,q.soilProfile);
 const c={...q.soilProfile,areaHa:soil.areaHa};
 need(near(q.soilProfile.areaHa,soil.areaHa)&&soil.native===false&&soil.searchEligible===false,'area');
 const cr=cropTerms(d.tables);
 const {correctionG:g}=evaluateSoilOMComponents(d,c.areaHa).trace;
 const buy=purchased(d.tables,g);
 const om=getOM(d,c,soil,cr,buy),ghg=getGHG(d,c,soil,cr,buy);
 const values={
  [OM_KEY]:{value:om.perHa.Balance,reason:om.reason,unit:ENVIRONMENT_OBJECTIVE_UNITS[OM_KEY],
   status:om.perHa.Balance===null?'unavailable':'finite'},
  [GHG_KEY]:{value:ghg.TotalEmissionCO2eqPerHa,reason:ghg.reason,unit:ENVIRONMENT_OBJECTIVE_UNITS[GHG_KEY],
   status:ghg.TotalEmissionCO2eqPerHa===null?'unavailable':'finite'}
 };
 const rows=activeIndicators(d).filter(row=>Object.hasOwn(ENVIRONMENT_OBJECTIVE_UNITS,row.key)).map(row=>{
  const {value,reason}=values[row.key],unit=ENVIRONMENT_OBJECTIVE_UNITS[row.key];
  const limitStatus=!row.constraint?null:value===null?'unavailable':value<row.minimum?'below':value>row.maximum?'above':'within';
  return {...row,unit,value,reason,status:value===null?'unavailable':'finite',limitStatus};
 });
 return {engineVersion:'0.2.0',referenceVersion:'4.21.7.0',scope:ENVIRONMENT_OBJECTIVES_SCOPE,
  farmId:d.farmId,areaHa:soil.areaHa,native:false,nativeParity:false,searchEligible:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',rows,values,om,ghg,
  trace:{fertilizer:buy.rows,cropLedger:cr.ledger}};
}
