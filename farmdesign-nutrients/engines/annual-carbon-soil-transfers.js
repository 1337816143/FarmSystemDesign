/** FarmDESIGN 4.21.7.0, annual elemental C, not CO₂e or a soil stock change. */
import {evaluateBeddingToManure,BEDDING_DECLARATION} from './bedding-to-manure.js';
import {evaluateSoilOMComponents} from './soil-components.js';
import {evaluateFertilizerImports} from './fertilizer-imports.js';
import {validateAnnualGateRoutes} from './annual-farm-gate.js';
import {evaluateCropDigestate,DIGESTATE_SCHEMA} from './crop-digestate.js';
import {evaluateManureStorage,MANURE_STORAGE_SCHEMA} from './manure-storage.js';
import {evaluateCropDigestion} from '../../src/farmdesign/crop-digestion.js';
import {evaluateCropProductFlows} from './crop-product-flows.js';
import {evaluateAnimalProductFlows,ANIMAL_FLOW_SCOPE} from './animal-product-flows.js';

export const CARBON_CROP_SCHEMA='FarmSystemDesign.FarmDESIGN.CarbonCropReview.v1';
export const CARBON_CROP_SCOPE='reviewed-annual-root-stubble-and-direct-crop-returns';
export const CARBON_SOIL_SCHEMA='FarmSystemDesign.FarmDESIGN.CarbonSoilReview.v1';
export const CARBON_SOIL_SCOPE='reviewed-annual-elemental-carbon-soil-and-loss-totals';
export const CARBON_SOIL_UNITS=Object.freeze({annual:'kg C/year',perHa:'kg C/ha/year'});
export const CARBON_SOIL_ROWS=Object.freeze([
 ['UptakeCrops','作物吸收核算量','Crop carbon uptake term'],
 ['GreenManure','根茬与作物直接还田留存的碳','Carbon retained from roots and crop returns'],
 ['TotalManure','粪肥和购入肥料计入土壤的碳','Carbon credited from manure and purchased fertilizer'],
 ['Volatilization','挥发碳核算项','Volatilized carbon term'],
 ['SoilLosses','土壤碳收支残差','Soil carbon budget residual'],
 ['TotalLosses','土壤残差与挥发碳合计','Soil residual plus volatilized carbon']
].map(Object.freeze));
export const CARBON_CYCLING_SCHEMA='FarmSystemDesign.FarmDESIGN.CarbonCyclingReview.v1';
export const CARBON_CYCLING_SCOPE='reviewed-annual-carbon-ratios-and-immobilization';
export const CARBON_CYCLING_RATIOS=Object.freeze(['AnimalEfficiency','ManureEfficiency','SoilCropEfficiency']);
const structure=['ROT','RCR','CRP','PRD'];
const routes=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const object=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const shape=(o,keys)=>object(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const okay=(yes,code)=>{if(!yes)throw Object.assign(new Error('Carbon soil accounting: '+code),{code});};
const signed=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER;
const mass=x=>signed(x)&&x>=0;
const positive=x=>mass(x)&&x>0;
const near=(a,b)=>signed(a)&&signed(b)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12;
const none=reason=>({value:null,reason});
const figure=(n,reason='carbon-soil-arithmetic')=>signed(n)?{value:n===0?0:n,reason:null}:none(reason);
const nonnegative=(x,reason)=>mass(x)?figure(x):none(reason);
const describe=(claim,id,schema,scope)=>claim.schema===schema&&claim.coverage===scope&&claim.farmId===id&&
 shape(claim.units,['annual','perHa'])&&claim.units.annual===CARBON_SOIL_UNITS.annual&&claim.units.perHa===CARBON_SOIL_UNITS.perHa;
function terms(vals,area){
 return Object.entries(vals).flatMap(([key,n])=>[false,true].map(perHa=>{
  const value=n.value===null?null:perHa?n.value/area:n.value;
  const x=signed(value)?value:null;
  return {key:key+(perHa?'PerHa':''),value:x,status:x===null?'unavailable':'finite',
   unit:perHa?CARBON_SOIL_UNITS.perHa:CARBON_SOIL_UNITS.annual,reason:x===null?n.reason||'carbon-soil-arithmetic':null};
 }));
}
const frontShape=t=>object(t)&&['ENV','FRM','APR','ANM','PRD','CRP','RCR','ROT'].every(k=>Array.isArray(t[k]))&&
 t.ENV.length===1&&t.FRM.length===1&&t.ANM.length>0&&t.APR.length>0&&t.PRD.length>0;
function cropBranch(d,c){
 okay(shape(c,['schema','coverage','farmId','units','areaHa','tableCounts','nonProductActivityIds',
  'unallocatedFullSelfSupplyProductIds','retentionReviewed'])&&describe(c,d?.farmId,CARBON_CROP_SCHEMA,CARBON_CROP_SCOPE)&&
  c.retentionReviewed===true&&positive(c.areaHa)&&frontShape(d?.tables),'carbon-crop-review');
 const t=d.tables;
 okay(Object.keys(d).every(k=>['schema','schemaVersion','farmId','tables','provenance','optimization','runtimeOptions','auxiliaryTables'].includes(k))&&
  (d.auxiliaryTables===undefined||shape(d.auxiliaryTables,[]))&&shape(d.runtimeOptions,['networkMetrics'])&&
  d.runtimeOptions.networkMetrics==='None'&&(d.optimization===undefined||object(d.optimization)&&
   Object.keys(d.optimization).every(k=>['displayVariables','settings','variables','indicators'].includes(k))), 'carbon-crop-external-ledger');
 okay(t.PRD.every(p=>p.ToBurning===0&&p.ToFireWood===0),'carbon-crop-fuel');
 okay(t.ENV[0].FrmID===d.farmId&&t.FRM[0].FrmID===d.farmId,'carbon-crop-farm');
 okay(shape(c.tableCounts,structure),'carbon-crop-table-counts');
 const bed=evaluateBeddingToManure(d,{schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
   tableCounts:c.tableCounts,nonProductActivityIds:c.nonProductActivityIds,
   unallocatedFullSelfSupplyProductIds:c.unallocatedFullSelfSupplyProductIds});
 const area=bed.areaHa,soil=evaluateSoilOMComponents(d,c.areaHa);
 okay(positive(area)&&Math.abs(area-c.areaHa)<=1e-10*Math.max(area,c.areaHa)&&positive(soil.areaHa)&&near(soil.areaHa,area),'carbon-crop-area');
 const g=soil.trace.correctionG, root=soil.modules.SoilOMComponents.CropResidues;
 if(!positive(g)||!mass(root)){
  const reason=positive(g)?'carbon-root-input':'carbon-soil-correction';
  return {area,uptake:none(reason),green:none(reason)};
 }
 const areas=new Map();for(const {CrpID,Area} of t.RCR)areas.set(CrpID,(areas.get(CrpID)??0)+Area);
 let harvest=0,retained=0,unretained=0;
 for(const p of t.PRD){
  const fresh=(areas.get(p.CrpID)??0)*p.FreshYield;
  if(fresh>0&&p.DMContent===0){const m=none('carbon-crop-zero-dm');return {area,uptake:m,green:m};}
  const y=fresh*p.DMContent/100, frac=(1-p.AshContent/100)*.5;
  const total=routes.reduce((v,k)=>v+p[k],0);
  const direct=p.FullSelfSupply?(total?p.ToSoil/total*y:0):p.ToSoil;
  harvest+=y*frac;
  if(direct===0)continue;
  const h=p.HumificationCoeff;
  // Do not cap a factor outside the observed/application range or fill a blank with 0.
  if(!mass(h)||h>1||h/g>1){const m=none('carbon-retention-input');return {area,uptake:m,green:m};}
  retained+=direct*frac*(h/g);unretained+=direct*frac*(1-h/g);
 }
 return {area,uptake:figure(harvest+root*.5-unretained),green:nonnegative(root*.5+retained,'carbon-soil-arithmetic')};
}
/** Only the two original annual crop/soil transfers; no whole-farm output. */
export function evaluateAnnualCarbonCropTerms(document,claim){
 const d=structuredClone(document),c=structuredClone(claim),p=cropBranch(d,c);
 return {farmId:d.farmId,areaHa:p.area,referenceVersion:'4.21.7.0',scope:CARBON_CROP_SCOPE,native:false,
  nativeParity:false,searchEligible:false,metrics:terms({UptakeCrops:p.uptake,GreenManure:p.green},p.area)};
}
function purchased(d,area){
 const r=evaluateFertilizerImports(d,area);
 if(r.zeroDryMatterIds.length)return none('carbon-fertilizer-zero-dm');
 if(d.tables.CFR.length)return none('carbon-field-fertilizer');
 const m=r.metrics.find(x=>x.key==='FertilizerImports.OM');
 if(m?.status!=='finite'||m.unit!=='kg OM/year'||!mass(m.value))return none(r.inputStatus==='no-records'?'carbon-fertilizer-no-records':'carbon-fertilizer-composition');
 return figure(.5*m.value);
}
function erosion(d,area,confirmed){
 if(!confirmed)return none('carbon-erosion-unconfirmed');
 const {ErosionAmount:depth,ErosionOmContent:om}=d.tables.ENV[0];
 if(!mass(depth))return none('carbon-erosion-input');
 if(depth===0)return figure(0);
 if(!mass(om)||om>100)return none('carbon-erosion-input');
 return nonnegative(area*13000*depth*(om/100)*.5,'carbon-soil-arithmetic');
}
function manureBranch(d,c,area,assessFieldOM=false){
 if(c.manure===null){const m=none('carbon-manure-unconfirmed');return {own:m,volatile:m};}
 const m=c.manure;
 okay(shape(m,['beforeTreatment','storage','digestate','dormantHerdIds'])&&
  shape(m.storage,['schema','farmId','storageReviewed','fieldReviewed','rateBasis'])&&m.storage.schema===MANURE_STORAGE_SCHEMA&&
  typeof m.storage.fieldReviewed==='boolean'&&m.digestate?.schema===DIGESTATE_SCHEMA&&
  Array.isArray(m.dormantHerdIds),'carbon-manure-review');
 let stored,dig;
 try{
  validateAnnualGateRoutes(d,{dormantHerdIds:m.dormantHerdIds});
  // Ordinary field losses are not part of this original C-volatilization term.
  const storage={...m.storage,fieldReviewed:false};
  stored=evaluateManureStorage(d,m.beforeTreatment,{...storage,fieldReviewed:assessFieldOM});
  dig=evaluateCropDigestate(d,m.beforeTreatment,storage,m.digestate);
 }catch(e){
  if(typeof e.code==='string'){
   const m=none('carbon-manure-source');return {own:m,volatile:m};
  }
  throw e;
 }
 okay(stored.farmId===d.farmId&&dig.farmId===d.farmId&&near(dig.areaHa,area)&&stored.pools.length===d.tables.MAN.length&&
     stored.pools.every(p=>mass(p.CLossStorage))&&mass(dig.ownManure.C)&&mass(dig.digestate.CarbonLossField),'carbon-manure-reconciliation');
 let degraded=0,substrate=0;
 if(dig.cropCount){
  const raw=evaluateCropDigestion(d),q=raw.modules.CropDigestion;
  okay(raw.farmId===d.farmId&&raw.scope==='crop-substrates-only'&&mass(q.SubstrateC)&&mass(q.DegradedC)&&
    near(q.SubstrateC,q.DegradedC+dig.digestate.C),'carbon-manure-reconciliation');
  degraded=q.DegradedC;substrate=q.SubstrateC;
 }
 // Native 4.21.7.0 purchases use a direct (no-storage) fertilizer pool in this scope.
 // Avoid adding human/animal respiration, ordinary manure field loss, or CO₂e.
 const loss=stored.pools.reduce((v,p)=>v+p.CLossStorage,0)+degraded+dig.digestate.CarbonLossField;
 const soilField=stored.pools.every(p=>mass(p.CLossField))?
   nonnegative(stored.pools.reduce((v,p)=>v+p.CLossField,0),'carbon-soil-arithmetic'):none('carbon-cycle-manure-humification');
 return {own:figure(dig.ownManure.C),volatile:nonnegative(loss,'carbon-soil-arithmetic'),
  substrate:figure(substrate),soilField,digestateField:figure(dig.digestate.CarbonLossField)};
}
function add(values,combination,reason='carbon-soil-arithmetic'){
 const first=values.find(c=>c.value===null);
 return first?none(first.reason||reason):figure(combination(...values.map(x=>x.value)),reason);
}
function purchaseFieldOM(d,g,buy){
 if(buy.value===null)return buy;
 if(!positive(g))return none('carbon-soil-correction');
 let om=0,loss=0;
 for(const {Amount:a,DMContent:dm,OMContent:content,HumificationCoeff:h} of d.tables.FRT){
  if(a===0)continue;
  if(!positive(a)||!mass(dm)||dm>100||!mass(content)||content>100)return none('carbon-fertilizer-composition');
  const n=(a*dm/100)*(content/100);
  if(n===0)continue;
  if(!positive(h)||h>=g||h>=1)return none('carbon-cycle-fertilizer-humification');
  om+=n;loss+=n*(1-h/g);
 }
 return near(om*.5,buy.value)?nonnegative(loss,'carbon-soil-arithmetic'):none('carbon-fertilizer-composition');
}
function annualCarbonCycling(d,c,cy,{p,manure,buy,gross}){
 const area=p.area, missingLivestock=()=>none('carbon-cycle-livestock');
 let animal=missingLivestock;
 if(cy.animal!==null)try{
  validateAnnualGateRoutes(d,{dormantHerdIds:cy.dormantHerdIds});
  const report=evaluateAnimalProductFlows(d,cy.animal);
  if(report.scope===ANIMAL_FLOW_SCOPE&&report.farmId===d.farmId&&near(report.areaHa,area)&&report.native===false&&report.searchEligible===false)
   animal=k=>{
    const m=report.metrics.find(x=>x.key===k+'.C'&&x.unit===CARBON_SOIL_UNITS.annual);
    return m?.status==='finite'?nonnegative(m.value,'carbon-cycle-livestock'):missingLivestock();
   };
 }catch(e){if(!e.code)throw e;}
 let crop=()=>none('carbon-cycle-crops'),cropToManure=manure.own.value===null?manure.own:crop();
 const context={schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',tableCounts:c.crop.tableCounts,
  nonProductActivityIds:c.crop.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:c.crop.unallocatedFullSelfSupplyProductIds};
 try{
  const output=evaluateCropProductFlows(d,context),bedding=evaluateBeddingToManure(d,context);
  if(near(output.areaHa,area)&&near(bedding.areaHa,area)&&output.native===false){
   crop=k=>nonnegative(output.modules.NutrientFlows[k]?.C,'carbon-cycle-crops');
   if(manure.substrate)cropToManure=add([manure.substrate,nonnegative(bedding.modules.BeddingToManure.C,'carbon-cycle-crops')],(a,b)=>a+b);
  }
 }catch(e){if(!e.code)throw e;}
 const ratio=(key,num,den)=>{
  const v=num.value===null?num:den.value===null?den:den.value===0?none('carbon-zero-denominator'):
   num.value<0?none('ratio-crop-deficit'):figure(100*(num.value/den.value));
  return {key,unit:'%',value:v.value,reason:v.reason,status:v.value===null?'unavailable':'finite',
   numerator:num.value,denominator:den.value,flowUnit:CARBON_SOIL_UNITS.annual};
 };
 const ratios=[
  ratio('AnimalEfficiency',add(['AnimalProductsToAnimals','AnimalProductsToHousehold','ExportAnimalProducts'].map(animal),(a,b,c)=>a+b+c),animal('FeedToAnimals')),
  ratio('ManureEfficiency',gross,add([animal('AnimalsToManure'),cropToManure,buy],(a,b,c)=>a+b+c)),
  ratio('SoilCropEfficiency',add([crop('ExportCropProducts'),crop('CropProductsToHousehold'),crop('CropProductsToAnimals'),cropToManure,crop('ImportCrops')],
   (ex,home,feed,toManure,im)=>ex+home+feed+toManure-im),gross)
 ];
 let immobilization=none('carbon-cycle-field-om-review');
 if(cy.fieldOMReviewed){
  const soil=evaluateSoilOMComponents(d,area),soilDecay=nonnegative(soil.modules.SoilOMComponents.SomBreakdown,'carbon-cycle-soil-decay');
  const ordinary=manure.soilField??manure.own,digestate=manure.digestateField??manure.own;
  const purchasedDecay=purchaseFieldOM(d,soil.trace.correctionG,buy);
  // In the original OM decomposition account the digestate field number
  // is already included without doubling. Erosion is not subtracted here.
  immobilization=add([gross,p.green,soilDecay,ordinary,purchasedDecay,digestate],
   (input,retained,decay,ordinaryC,purchasedOM,digestateTerm)=>input+retained-.5*(decay+2*ordinaryC+purchasedOM+digestateTerm));
 }
 return {scope:CARBON_CYCLING_SCOPE,ratios,immobilization:terms({Immobilization:immobilization},area)};
}
/** All source amounts are recalculated from one explicitly reviewed document. */
function evaluateCarbonSoil(document,claim,cycling){
 const d=structuredClone(document),c=structuredClone(claim),cy=structuredClone(cycling);
 if(cy!==null)okay(shape(cy,['schema','farmId','animal','dormantHerdIds','fieldOMReviewed'])&&
  cy.schema===CARBON_CYCLING_SCHEMA&&cy.farmId===d?.farmId&&typeof cy.fieldOMReviewed==='boolean'&&
  Array.isArray(cy.dormantHerdIds)&&(cy.animal===null||object(cy.animal)),'carbon-cycling-review');
 okay(shape(c,['schema','coverage','farmId','units','crop','manure','purchaseReviewed','erosionReviewed'])&&
  describe(c,d?.farmId,CARBON_SOIL_SCHEMA,CARBON_SOIL_SCOPE)&&typeof c.purchaseReviewed==='boolean'&&typeof c.erosionReviewed==='boolean','carbon-soil-review');
 okay(object(d?.tables)&&['FRT','CFR','CMR','MAN','HHD','HMR'].every(k=>Array.isArray(d.tables[k])), 'carbon-soil-input');
 const p=cropBranch(d,c.crop), area=p.area;
 const manure=manureBranch(d,c,area,cy?.fieldOMReviewed===true), buy=c.purchaseReviewed?purchased(d,area):none('carbon-purchase-unconfirmed'),
  removed=erosion(d,area,c.erosionReviewed);
 const gross=add([manure.own,buy],(a,b)=>a+b);
 // Native C does not subtract uptake from this residual (its multi-element subtotal restores that C).
 const soil=add([p.green,gross,removed],(g,m,e)=>g+m-e);
 const whole=add([soil,manure.volatile],(a,b)=>a+b);
 const values={UptakeCrops:p.uptake,GreenManure:p.green,TotalManure:gross,
  Volatilization:manure.volatile,SoilLosses:soil,TotalLosses:whole};
 return {farmId:d.farmId,areaHa:area,referenceVersion:'4.21.7.0',scope:CARBON_SOIL_SCOPE,
  native:false,nativeParity:false,searchEligible:false,wholeFarmFeasibility:'not-assessed',
  metrics:terms(values,area),components:terms({OwnManure:manure.own,ImportManure:buy,Erosion:removed},area),
  ...(cy===null?{}:{cycling:annualCarbonCycling(d,c,cy,{p,manure,buy,gross})})};
}
export function evaluateAnnualCarbonSoilTerms(document,claim){
 return evaluateCarbonSoil(document,claim,null);
}
export function evaluateAnnualCarbonSoilAndCycling(document,claim,cycling){
 okay(object(cycling),'carbon-cycling-review');
 return evaluateCarbonSoil(document,claim,cycling);
}
