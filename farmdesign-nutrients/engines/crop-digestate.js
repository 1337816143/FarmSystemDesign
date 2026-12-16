/**
 * FarmDESIGN 4.21.7.0: the crop-only digester contribution to the
 * model's annual OwnManure DM/OM/C. No field dose, N/P/K, gas emissions
 * or optimization objective. Always recompute both branches from input.
 */
import {evaluateCropDigestion} from '../../src/farmdesign/crop-digestion.js';
import {evaluateManureStorage,MANURE_STORAGE_SCOPE} from './manure-storage.js';

export const DIGESTATE_SCHEMA='FarmSystemDesign.FarmDESIGN.CropDigestateReview.v1';
export const DIGESTATE_SCOPE='crop-digestate-plus-all-soil-stored-manure-dm-om-c';
export const DIGESTATE_UNITS=Object.freeze({DM:'kg DM/year',OM:'kg OM/year',C:'kg C/year',
 CarbonLossField:'kg C/year',DMPerHa:'kg DM/ha/year',OMPerHa:'kg OM/ha/year',CPerHa:'kg C/ha/year'});
const keys=['DM','OM','C'];
const guard=(ok,code)=>{if(!ok)throw Object.assign(new Error('Crop digestate: '+code),{code});};
const nonnegative=x=>x===0||Number.isFinite(x)&&x>=2**-1022&&x<=Number.MAX_SAFE_INTEGER;
const checked=x=>(guard(nonnegative(x),'digestate-number'),x);
const positive=x=>(guard(x>0&&nonnegative(x),'digestate-positive'),x);
const close=(a,b)=>nonnegative(a)&&nonnegative(b)&&Math.abs(a-b)<=5e-12*Math.max(a,b);
function exactIds(actual,expected){
 return Array.isArray(actual)&&actual.length===expected.length&&
  new Set(actual).size===expected.length&&expected.every(n=>actual.includes(n));
}
const shape=(a,fields)=>a!==null&&typeof a==='object'&&!Array.isArray(a)&&
 Object.keys(a).length===fields.length&&fields.every(k=>Object.hasOwn(a,k));

/** Availability and coverage only; never a substitute for validation or confirmation. */
export function describeCropDigestate(doc){
 const t=doc.tables;
 guard(Object.keys(doc).every(k=>['schema','schemaVersion','farmId','tables','provenance','optimization','runtimeOptions','auxiliaryTables'].includes(k))&&
  (doc.auxiliaryTables===undefined||shape(doc.auxiliaryTables,[]))&&
  shape(doc.runtimeOptions,['networkMetrics'])&&doc.runtimeOptions.networkMetrics==='None',
  'digestate-boundary');
 guard(doc.optimization===undefined||doc.optimization&&!Array.isArray(doc.optimization)&&
  typeof doc.optimization==='object'&&Object.keys(doc.optimization).every(k=>['displayVariables','settings','variables','indicators'].includes(k)),
  'digestate-boundary');
 guard(t.HHD.length===1&&t.HMR.length===1&&t.HMR[0]._Number===1&&
  t.HHD[0].FrmID===doc.farmId&&t.HMR[0].FrmID===doc.farmId&&t.HHD[0].HhdID===t.HMR[0].HhdID,'digestate-household');
 guard(t.CMR.length===0&&t.MAN.every(m=>m.FractionToBiogas===0&&m.FractionToSoil===1&&m.FractionToFirewood===0)&&
  t.PRD.every(r=>r.ToBurning===0&&r.ToFireWood===0),'digestate-route');
 const area=new Map(t.CRP.map(r=>[r.CrpID,0]));
 let totalArea=0;
 for(const r of t.RCR){
  area.set(r.CrpID,checked(area.get(r.CrpID)+r.Area));
  totalArea=checked(totalArea+r.Area);
 }
 const fixedWithoutArea=[],zeroLoss=[],dormant=[],selected=[];
 for(const p of t.PRD){
  checked(p.ToEnergyProduction);
  if(p.ToEnergyProduction===0)continue;
  const field=area.get(p.CrpID);
  guard([p.AshContent,p.FreshYield,p.DMContent].every(x=>x>0&&nonnegative(x))&&
   p.AshContent<100&&p.DMContent<=100&&
   nonnegative(p.DegradationRateEP)&&p.DegradationRateEP<1,'digestate-product');
  if(p.FullSelfSupply&&field===0){
   guard(p.DegradationRateEP>0,'digestate-inactive-only');
   dormant.push(p.PrdID);continue;
  }
  if(!p.FullSelfSupply&&field===0)fixedWithoutArea.push(p.PrdID);
  if(p.DegradationRateEP===0){
   guard(!p.FullSelfSupply&&field===0,'digestate-zero-loss');
   zeroLoss.push(p.PrdID);
  }
  selected.push(p.PrdID);
 }
 guard(!dormant.length||selected.length,'digestate-inactive-only');
 return {areaHa:positive(totalArea),activeProducts:selected,fixedWithoutArea,noDegradation:zeroLoss,dormantWeights:dormant};
}

function cropAmounts(doc,expected){
 const t=doc.tables;
 const h=t.FRM[0].DigestateHumifCoeff;
 guard(h===.3,'digestate-humification');
 if(!expected.length){
  // Only an explicit, complete zero allocation is a structural zero. In a
  // full-self-supply ledger with no destination at all, never coerce a null
  // accounting result to zero when any crop is assigned to a digester.
  guard(t.PRD.length&&t.PRD.every(p=>p.ToEnergyProduction===0),'digestate-missing');
  return {DM:0,OM:0,C:0,CarbonLossField:0};
 }
 const raw=evaluateCropDigestion(doc);
 guard(raw.scope==='crop-substrates-only'&&raw.farmId===doc.farmId,'digestate-scope');
 const r=raw.modules.CropDigestion;
 guard(r.ByProduct?.length===t.PRD.length&&r.ByProduct.every(q=>['SubstrateDM','SubstrateC','ResidueC','DegradedC'].every(k=>nonnegative(q[k])))&&
  exactIds(r.ByProduct.filter(q=>q.SubstrateDM>0).map(q=>q.PrdID),expected),'digestate-allocation');
 const rates=new Map(t.PRD.map(p=>[p.PrdID,p.DegradationRateEP]));
 for(const q of r.ByProduct){
  if(!q.SubstrateDM)continue;
  guard(q.SubstrateC>0&&q.ResidueC>0&&close(q.ResidueC+q.DegradedC,q.SubstrateC)&&
   (rates.get(q.PrdID)===0?q.DegradedC===0&&q.ResidueC===q.SubstrateC:
    q.DegradedC>0&&q.ResidueC<q.SubstrateC),'digestate-carbon');
 }
 guard(close(r.ResidueC+r.DegradedC,r.SubstrateC)&&r.DegradedC>0,'digestate-carbon');
 // In this version digestate dry mass falls by degraded C, not by all
 // degraded OM. Crop carbon is 45% of OM; the MAN branch uses 50%.
 const DM=positive(r.SubstrateDM-r.DegradedC),C=positive(r.ResidueC),OM=positive(C/.45);
 guard(OM<DM&&DM<r.SubstrateDM&&C<r.SubstrateC,'digestate-composition');
 return {DM,OM,C,CarbonLossField:positive(C*(1-h))};
}

export function evaluateCropDigestate(document,beforeTreatment,storage,review){
 const doc=structuredClone(document);
 guard(shape(review,['schema','farmId','assignment','household','productsReviewed','fixedWithoutArea',
  'noDegradation','dormantWeights','activeProducts'])&&review.schema===DIGESTATE_SCHEMA&&
  review.farmId===doc?.farmId&&review.assignment==='all-crop-digestate-to-soil'&&
  review.household==='no-household-return'&&review.productsReviewed===true,'digestate-review');
 const stored=evaluateManureStorage(doc,beforeTreatment,storage);
 guard(stored.scope===MANURE_STORAGE_SCOPE&&stored.farmId===doc.farmId&&stored.pools.length===doc.tables.MAN.length,
  'digestate-storage');
 const expected=describeCropDigestate(doc),{areaHa,activeProducts}=expected;
 guard(['activeProducts','fixedWithoutArea','noDegradation','dormantWeights'].every(k=>exactIds(review[k],expected[k])),
  'digestate-product-coverage');
 guard(close(areaHa,beforeTreatment.animal.areaHa),'digestate-area');
 const digestate=cropAmounts(doc,activeProducts);
 const byKey=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
 const storedPools=byKey(k=>stored.pools.reduce((s,p)=>positive(s+p[k]),0));
 // Adjust only the crop digestate carbon. Applying the regular manure
 // field correction here or subtracting CLossField a second time is wrong.
 const ownManure=byKey(k=>positive(storedPools[k]+digestate[k]-(k==='C'?digestate.CarbonLossField:0)));
 const perHa=byKey(k=>positive(ownManure[k]/areaHa));
 guard(keys.every(k=>close(perHa[k]*areaHa,ownManure[k])&&
  (activeProducts.length?ownManure[k]>storedPools[k]:ownManure[k]===storedPools[k])),'digestate-sum');
 return {engineVersion:'0.1.0',scope:DIGESTATE_SCOPE,unit:DIGESTATE_UNITS,farmId:doc.farmId,
  native:false,nativeParity:false,searchEligible:false,areaHa,cropCount:activeProducts.length,
  digestate,storedPools,ownManure,perHa};
}
