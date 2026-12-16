/**
 * Annual elemental-carbon transfers in the original 4.21.7.0 accounting boundary.
 * Inputs are the current project only. No nutrient shares, saved outputs, GHG
 * coefficients or modeled carbon sequestration are used to fill missing values.
 */
import {evaluateAnimalProductFlows,ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS,ANIMAL_FLOW_SCOPE} from './animal-product-flows.js';
import {evaluateCropProductFlows} from './crop-product-flows.js';
import {evaluateFertilizerImports} from './fertilizer-imports.js';
import {validateAnnualGateRoutes} from './annual-farm-gate.js';
import {BEDDING_DECLARATION} from './bedding-to-manure.js';

export const CARBON_GATE_SCHEMA='FarmSystemDesign.FarmGateCarbon.v1';
export const CARBON_GATE_SCOPE='one-year-signed-elemental-carbon-boundary-no-manure-export';
export const CARBON_GATE_UNITS=Object.freeze({...ANIMAL_FLOW_UNITS,boundary:'kg elemental carbon/year and kg elemental carbon/ha/year',
 percent:'original annual outputs divided by annual inputs'});
export const CARBON_GATE_ASSUMPTIONS=Object.freeze({
 year:'one-complete-original-annual-farm-ledger',
 transfers:'complete-purchases-and-available-surplus-no-inventory-change',
 manure:'all-own-manure-retained-no-export-no-fuel',
 household:'specified-original-eighty-twenty-no-retention-or-recycling',
 area:'independent-confirmed-whole-farm-area'
});
export const CARBON_GATE_ROWS=Object.freeze([
 ['Inputs','balance','输入合计','Total inputs'],
 ['Outputs','balance','输出合计','Total outputs'],
 ['Balance','balance','收支差额','Balance'],
 ['FarmEfficiency','ratio','输出占输入比例','Output as a share of input'],
 ['ImportCrops','inputs','购入作物产品','Purchased crop products'],
 ['AnimalProductImportToHousehold','inputs','家庭外购畜产品','Animal products purchased for the household'],
 ['ImportManure','inputs','购入肥料','Purchased fertilizer'],
 ['ExportCropProducts','outputs','可外供作物产品','Crop product surplus available for export'],
 ['ExportAnimalProducts','outputs','可外供畜产品','Animal product surplus available for export'],
 ['ExportAnimalManure','outputs','外运畜粪','Manure exported from the farm'],
 ['ExportHouseholdManure','outputs','家庭消费后外排','Household carbon exported after use'],
 ['CropProductsToHousehold','home','家庭用作物产品','Crop products used at home'],
 ['AnimalProductsToHousehold','home','家庭用自产畜产品','Farm animal products used at home'],
 ['HouseholdRespiration','home','家庭呼吸碳项','Household respiration term'],
 ['HouseholdToManure','home','家庭回收还田','Household returns to fields'],
 ['FeedToAnimals','other','进入畜群的饲料碳','Carbon in feed reaching livestock'],
 ['AnimalRespiration','other','畜群呼吸碳项','Livestock respiration term'],
 ['Erosion','other','侵蚀带走的碳','Carbon removed by erosion']
].map(Object.freeze));

const okay=(x,code)=>{if(!x)throw Object.assign(new Error('Carbon accounting: '+code),{code});};
const signed=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER;
const mass=x=>signed(x)&&x>=0;
const close=(a,b)=>signed(a)&&signed(b)&&Math.abs(a-b)<=1e-8+1e-12*Math.abs(b);
const exact=(a,b)=>a!==null&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(b).length&&
 Object.entries(b).every(([k,v])=>Object.hasOwn(a,k)&&a[k]===v);
const value=(x,reason=null)=>x===null?{value:null,reason}:{value:x===0?0:x,reason:null};
function sum(items,reason) {
 if(items.some(x=>x.value===null))return value(null,items.find(x=>x.value===null)?.reason||reason);
 const n=items.reduce((s,x)=>s+x.value,0);
 return mass(n)?value(n):value(null,reason);
}
function measured(report,key,area){
 const annual=report.metrics.find(x=>x.key===key),perHa=report.metrics.find(x=>x.key===key+'PerHa');
 okay(annual?.unit==='kg C/year'&&perHa?.unit==='kg C/ha/year','carbon-source-unit');
 if(annual.status==='unavailable'||perHa.status==='unavailable')
  return value(null,annual.reason||perHa.reason||'carbon-component');
 okay(annual.status==='finite'&&perHa.status==='finite'&&mass(annual.value)&&
  mass(perHa.value)&&close(annual.value/area,perHa.value),'carbon-source');
 return value(annual.value);
}
function fertilizer(d,area){
 const r=evaluateFertilizerImports(d,area);
 if(r.zeroDryMatterIds.length)return value(null,'carbon-fertilizer-zero-dm');
 const om=r.metrics.find(x=>x.key==='FertilizerImports.OM');
 if(om?.status!=='finite'||om.unit!=='kg OM/year'||!mass(om.value))
  return value(null,r.inputStatus==='no-records'?'carbon-fertilizer-no-records':'carbon-fertilizer-composition');
 // FarmDESIGN takes one half of the purchased organic matter as elemental carbon.
 return value(.5*om.value);
}
function erosion(d,area,reviewed){
 if(!reviewed)return value(null,'carbon-erosion-unconfirmed');
 const {ErosionAmount:depth,ErosionOmContent:om}=d.tables.ENV[0];
 if(!mass(depth))return value(null,'carbon-erosion-input');
 if(depth===0)return value(0);
 if(!mass(om)||om>100)return value(null,'carbon-erosion-input');
 const c=area*13000*depth*(om/100)*.5;
 return mass(c)?value(c):value(null,'carbon-arithmetic');
}
export function evaluateAnnualCarbonGate(document,claim){
 const d=structuredClone(document),c=structuredClone(claim);
 okay(c?.schema===CARBON_GATE_SCHEMA&&c.coverage===CARBON_GATE_SCOPE&&c.farmId===d?.farmId&&
  exact(c.units,CARBON_GATE_UNITS)&&exact(c.assumptions,CARBON_GATE_ASSUMPTIONS)&&
  typeof c.erosionReviewed==='boolean'&&Object.keys(c).every(k=>[
   'schema','coverage','units','assumptions','farmId','areaHa','tableCounts','dormantHerdIds',
   'nonProductActivityIds','unallocatedFullSelfSupplyProductIds','digestion','erosionReviewed'
  ].includes(k)),'carbon-confirmation');
 const shared={nonProductActivityIds:c.nonProductActivityIds,
  unallocatedFullSelfSupplyProductIds:c.unallocatedFullSelfSupplyProductIds};
 const a=evaluateAnimalProductFlows(d,{schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',
  units:{...ANIMAL_FLOW_UNITS},areaHa:c.areaHa,tableCounts:c.tableCounts,digestion:c.digestion||null,...shared});
 validateAnnualGateRoutes(d,c);
 const area=a.areaHa,p=evaluateCropProductFlows(d,{schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
  tableCounts:Object.fromEntries(['ROT','RCR','CRP','PRD'].map(k=>[k,c.tableCounts[k]])),...shared});
 okay(a.scope===ANIMAL_FLOW_SCOPE&&p.scope==='crop-product-trade-net-feed-and-household-only'&&
  a.farmId===d.farmId&&close(area,p.areaHa)&&[a,p].every(r=>r.native===false&&r.nativeParity===false),'carbon-source');
 const crop=k=>measured(p,'CropProductFlows.'+k+'.C',area),animal=k=>measured(a,k+'.C',area),part=(x,f)=>value(x.value===null?null:x.value*f,x.reason);
 const incoming={ImportCrops:crop('ImportCrops'),AnimalProductImportToHousehold:animal('AnimalProductImportToHousehold'),
  ImportManure:fertilizer(d,area)};
 const home={CropProductsToHousehold:crop('CropProductsToHousehold'),AnimalProductsToHousehold:animal('AnimalProductsToHousehold')};
 const household=sum([...Object.values(home),incoming.AnimalProductImportToHousehold],'carbon-home');
 // This is the original fixed C accounting convention, not a prediction of human metabolism.
 const HouseholdRespiration=part(household,.8),outgoing={ExportCropProducts:crop('ExportCropProducts'),
  ExportAnimalProducts:animal('ExportAnimalProducts'),ExportAnimalManure:value(0),
  ExportHouseholdManure:part(household,1-.8)};
 const Inputs=sum(Object.values(incoming),'carbon-arithmetic'),Outputs=sum(Object.values(outgoing),'carbon-arithmetic');
 const b=Inputs.value===null||Outputs.value===null?null:Inputs.value-Outputs.value;
 const Balance=signed(b)?value(b):value(null,Inputs.reason||Outputs.reason||'carbon-arithmetic');
 const ratio=Balance.value===null||Inputs.value===0?null:100*(Outputs.value/Inputs.value);
 const FarmEfficiency=mass(ratio)?value(ratio):value(null,Inputs.value===0?'carbon-zero-denominator':Balance.reason||'carbon-arithmetic');
 const FeedToAnimals=animal('FeedToAnimals'),excreta=animal('AnimalsToManure');
 const marketed=sum([animal('AnimalProductsToAnimals'),home.AnimalProductsToHousehold,outgoing.ExportAnimalProducts],'carbon-livestock');
 const residual=[FeedToAnimals,excreta,marketed].some(x=>x.value===null)?null:FeedToAnimals.value-excreta.value-marketed.value;
 const AnimalRespiration=mass(residual)?value(residual):value(null,
  FeedToAnimals.reason||excreta.reason||marketed.reason||'carbon-livestock');
 const values={Inputs,Outputs,Balance,FarmEfficiency,...incoming,...outgoing,...home,HouseholdRespiration,
  HouseholdToManure:value(0),FeedToAnimals,AnimalRespiration,Erosion:erosion(d,area,c.erosionReviewed)};
 const metrics=[];
 for(const [key,group] of CARBON_GATE_ROWS){
  const r=values[key];
  const ratio=group==='ratio';
  for(const perHa of ratio?[false]:[false,true]){
   const x=r.value===null?null:perHa?r.value/area:r.value;
   const v=signed(x)?x:null;
   metrics.push({key:key+(perHa?'PerHa':''),value:v,unit:ratio?'%':perHa?'kg C/ha/year':'kg C/year',
    status:v===null?'unavailable':'finite',reason:v===null?r.reason||'carbon-arithmetic':null});
  }
 }
 return {farmId:d.farmId,areaHa:area,scope:CARBON_GATE_SCOPE,referenceVersion:'4.21.7.0',engineVersion:'0.1.0',
  native:false,nativeParity:false,searchEligible:false,wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',metrics};
}
