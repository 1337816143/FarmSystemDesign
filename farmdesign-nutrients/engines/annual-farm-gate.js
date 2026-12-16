/**
 * One annual whole-farm N/P/K boundary, conditional on complete declarations.
 * The internal animal/manure chain is NOT a sale. Modelled food outflows leave
 * the household in full; household or manure recovery requires another scope.
 */
import {activeIndicators} from '../../src/farmdesign/native-decision-contract.js';
import {evaluateAnimalProductFlows,ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS} from './animal-product-flows.js';
import {evaluateDirectNpk,NPK_DIRECT_DECLARATION,NPK_DIRECT_UNITS} from './native-npk-direct.js';
import {evaluateFertilizerImports} from './fertilizer-imports.js';
import {evaluateCropProductFlows} from './crop-product-flows.js';
import {BEDDING_DECLARATION} from './bedding-to-manure.js';

export const FARM_GATE_SCOPE='one-year-elemental-farm-gate-no-manure-export';
export const FARM_GATE_SCHEMA='FarmSystemDesign.FarmGateNpk.v1';
export const FARM_GATE_UNITS=Object.freeze({...ANIMAL_FLOW_UNITS,...NPK_DIRECT_UNITS,
 fertilizer:'kg product/year',nutrients:'elemental N, P and K',siteHours:'stable|pasture|yard|off-farm',
 boundary:'kg element/year and kg element/ha/year'});
export const FARM_GATE_ASSUMPTIONS=Object.freeze({
 year:'complete-same-farm-year',
 transfers:'no-unrecorded-purchases-sales-or-stock-changes',
 manure:'all-own-manure-retained-no-export-no-fuel',
 household:'food-elements-leave-no-retention-respiration-or-returns',
 cropEnergy:'internal-no-additional-boundary-flow',
 area:'same-whole-farm-area'
});
export const FARM_GATE_ROWS=Object.freeze([
 ['ExportHouseholdManure','其中：家庭消费后外排','Of which: household outflow'],
 ['Inputs','全场输入','Farm inputs'],['Outputs','全场输出','Farm outputs'],
 ['Balance','全场养分收支差额','Farm nutrient balance']
].map(Object.freeze));
const elements=['N','P','K'];
const guard=(ok,code)=>{if(!ok)throw Object.assign(new Error('Farm nutrient boundary: '+code),{code});};
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER;
const posOrZero=x=>finite(x)&&x>=0;
const near=(x,y)=>finite(x)&&finite(y)&&Math.abs(x-y)<=1e-8+Math.abs(y)*1e-12;
const mapShape=(obj,shape)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&
 Object.keys(obj).length===Object.keys(shape).length&&Object.entries(shape).every(([k,v])=>Object.hasOwn(obj,k)&&obj[k]===v);
const pick=(source,keys)=>Object.fromEntries(keys.map(k=>[k,source[k]]));
export function validateAnnualGateRoutes(d,c){
 const t=d.tables;
 guard(Object.keys(d).every(k=>['schema','schemaVersion','farmId','tables','provenance','optimization','runtimeOptions','auxiliaryTables'].includes(k)),'gate-external-ledger');
 guard((d.auxiliaryTables===undefined||mapShape(d.auxiliaryTables,{}))&&
   mapShape(d.runtimeOptions,{networkMetrics:'None'}),'gate-external-ledger');
 guard(d.optimization===undefined||(d.optimization!==null&&typeof d.optimization==='object'&&
   !Array.isArray(d.optimization)&&Object.keys(d.optimization).every(k=>['displayVariables','settings','variables','indicators'].includes(k))),
   'gate-external-ledger');
 guard(t.HHD.length===1&&t.HMR.length===1&&t.HMR[0]._Number===1&&t.HMR[0].HhdID===t.HHD[0].HhdID,
   'gate-household');
 guard(t.PRD.every(r=>r.ToBurning===0&&r.ToFireWood===0),'gate-crop-fuel');
 guard(t.CMR.length===0&&t.MAN.length>0&&t.MAN.length<=4,'gate-manure-allocations');
 const sites=new Map();
 for(const r of t.MAN){
  guard(['P','S','Y'].includes(r.ProducedAtSite)&&r.FractionToSoil===1&&r.FractionToBiogas===0&&
   r.FractionToFirewood===0&&typeof r.FullSelfSupply==='boolean'&&
   posOrZero(r.ProportionAtSite)&&r.ProportionAtSite>0&&r.ProportionAtSite<=1,'gate-manure-config');
  guard(t.MAN.filter(m=>m.ProducedAtSite===r.ProducedAtSite).length<=(r.ProducedAtSite==='S'?2:1),'gate-manure-config');
  sites.set(r.ProducedAtSite,(sites.get(r.ProducedAtSite)||0)+r.ProportionAtSite);
 }
 guard([...sites.values()].every(x=>Math.abs(x-1)<=1e-12),'gate-manure-share');
 const dormant=t.ANM.filter(r=>r.Whereabouts==='0|0|0|0').map(r=>r.AnmID);
 guard(Array.isArray(c.dormantHerdIds)&&dormant.length===c.dormantHerdIds.length&&dormant.every(id=>c.dormantHerdIds.includes(id)),'gate-inactive-herd');
 for(const r of t.ANM){
  // Whereabouts is the annual hours ledger. Do not infer site use from
  // default pasture/yard strings; the saved calendars may be disconnected.
  const raw=r.Whereabouts;
  guard(typeof raw==='string'&&/^\d{1,4}(\|\d{1,4}){3}$/.test(raw),'gate-animal-time');
  const [s,p,y,o]=raw.split('|').map(Number);
  const inactive=r.AnmNumber===0&&r.Weight===0&&r.EDMFactor===0&&r.ReplacementRate===0&&
   !t.ARR.some(x=>x.AnmID===r.AnmID||x.RepID===r.AnmID)&&
   !t.APR.some(x=>x.AnmID===r.AnmID&&!(x.Production===0&&x.ToAnimals===0&&x.ToHomeUse===0));
  if(s+p+y===0)guard(inactive&&c.dormantHerdIds.includes(r.AnmID),'gate-inactive-herd');
  guard(Number.isSafeInteger(r.LengthGrazingPeriod)&&r.LengthGrazingPeriod>=0&&r.LengthGrazingPeriod<=365&&p<=r.LengthGrazingPeriod*24,'gate-animal-time');
  guard((s+p+y===8760||(s+p+y===0&&inactive))&&o===0&&typeof r.OffFarmString==='string'&&/^0(@0){23}$/.test(r.OffFarmString),'gate-animal-time');
  guard((!s||sites.has('S'))&&(!p||sites.has('P'))&&(!y||sites.has('Y')),'gate-manure-site');
 }
 const byF=new Set(t.FRT.map(x=>x.FrtID)),byCrop=new Set(t.CRP.map(x=>x.CrpID));
 guard(t.CFR.every(r=>byF.has(r.FrtID)&&byCrop.has(r.CrpID)&&posOrZero(r.Amount)),'gate-field-link');
}
function readPair(r,prefix,name,e,area){
 const key=prefix+name+'.'+e;
 return checkedPair(r,key,e,area);
}
function checkedPair(r,key,e,area){
 const [v,h]=[key,key+'PerHa'].map(k=>r.metrics.find(x=>x.key===k));
 guard(v?.unit==='kg '+e+'/year'&&h?.unit==='kg '+e+'/ha/year','gate-unit');
 if(v.status==='unavailable'||h.status==='unavailable')return null;
 guard(v.status==='finite'&&h.status==='finite'&&posOrZero(v.value)&&posOrZero(h.value)&&
   near(v.value/area,h.value),'gate-mass');
 return v.value;
}
function combine(xs){
 if(xs.includes(null))return null;
 const result=xs.reduce((sum,value)=>sum+value,0);
 guard(posOrZero(result),'gate-overflow');
 return result;
}
export function evaluateFarmGateNpk(document,claim){
 const d=structuredClone(document),c=structuredClone(claim);
 guard(c?.schema===FARM_GATE_SCHEMA&&c.coverage===FARM_GATE_SCOPE&&mapShape(c.units,FARM_GATE_UNITS)&&
   mapShape(c.assumptions,FARM_GATE_ASSUMPTIONS),'gate-confirmation');
 guard(Object.keys(c).every(key=>['schema','coverage','units','assumptions','areaHa','tableCounts',
   'dormantHerdIds','nonProductActivityIds','unallocatedFullSelfSupplyProductIds','checkSavedLimits','limitUnits'].includes(key))&&
   (!Object.hasOwn(c,'checkSavedLimits')||typeof c.checkSavedLimits==='boolean'),'gate-confirmation');
 const shared={nonProductActivityIds:c.nonProductActivityIds,
  unallocatedFullSelfSupplyProductIds:c.unallocatedFullSelfSupplyProductIds};
 // The annual product module validates every table and its ownership links.
 const animals=evaluateAnimalProductFlows(d,{schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',
  units:{...ANIMAL_FLOW_UNITS},areaHa:c.areaHa,tableCounts:c.tableCounts,...shared});
 validateAnnualGateRoutes(d,c);
 const area=animals.areaHa;
 const crops=evaluateCropProductFlows(d,{schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
  tableCounts:pick(c.tableCounts,['ROT','RCR','CRP','PRD']),...shared});
 const direct=evaluateDirectNpk(d,{schema:NPK_DIRECT_DECLARATION,coverage:'complete-same-farm-year-npk-components',
  units:{...NPK_DIRECT_UNITS},areaHa:area,tableCounts:pick(c.tableCounts,['FRM','ENV','ROT','RCR','CRP','PRD']),
  nonProductActivityIds:shared.nonProductActivityIds,unallocatedSelfSupplyIds:shared.unallocatedFullSelfSupplyProductIds});
 const imports=evaluateFertilizerImports(d,area);
 guard([animals,crops,direct,imports].every(r=>r.native===false&&near(r.areaHa,area))&&
  animals.searchEligible===false&&direct.searchEligible===false,'gate-component-scope');
 const blocked=imports.zeroDryMatterIds.length?'gate-zero-DM':imports.inputStatus==='no-records'?'gate-no-purchases':null;
 const trace=[],metrics=[],efficiency=[];
 for(const e of elements){
  const p=k=>readPair(crops,'CropProductFlows.',k,e,area),a=k=>readPair(animals,'',k,e,area),n=k=>readPair(direct,'',k,e,area);
  const inputs={ImportCrops:p('ImportCrops'),AnimalProductImportToHousehold:a('AnimalProductImportToHousehold'),
    ImportManure:blocked?null:checkedPair(imports,'FertilizerImports.'+e,e,area),Deposition:n('Deposition')};
  if(e==='N'){inputs.Fixation=n('Fixation');inputs.NonSymbFixation=n('NonSymbFixation');}
  const home={CropProductsToHousehold:p('CropProductsToHousehold'),AnimalProductsToHousehold:a('AnimalProductsToHousehold'),
   AnimalProductImportToHousehold:inputs.AnimalProductImportToHousehold};
  const incoming=combine(Object.values(inputs)),homeOut=combine(Object.values(home));
  const outputs={ExportCropProducts:p('ExportCropProducts'),ExportAnimalProducts:a('ExportAnimalProducts'),
   ExportHouseholdManure:homeOut};
  const outgoing=combine(Object.values(outputs));
  // Unexplained negative excretion is an inconsistent ledger, not a valid
  // deficit. A negative farm balance on coherent data is allowed.
  const intakeOK=a('AnimalsToManure')!==null;
  const balance=incoming!==null&&outgoing!==null&&intakeOK?incoming-outgoing:null;
  const ratio=balance!==null&&incoming>0?100*(outgoing/incoming):null;
  guard(ratio===null||posOrZero(ratio),'gate-overflow');
  trace.push({element:e,inputs,home,outputs});
  const values={ExportHouseholdManure:homeOut,Inputs:incoming,Outputs:outgoing,Balance:balance};
  const unavailable=key=>(key==='Inputs'||key==='Balance')&&blocked?blocked:
   key==='Balance'&&!intakeOK?'gate-animal-ledger':'gate-component-unavailable';
  for(const [key] of FARM_GATE_ROWS)for(const scale of [false,true]){
    const total=values[key],value=total===null?null:scale?total/area:total;
    guard(value===null||finite(value),'gate-overflow');
    metrics.push({key:key+'.'+e+(scale?'PerHa':''),unit:'kg '+e+(scale?'/ha/year':'/year'),value,
     status:value===null?'unavailable':'finite',reason:value===null?unavailable(key):null});
  }
  // The two native tables repeat a single percentage. Never divide it by area.
  efficiency.push({element:e,unit:'%',value:ratio,status:ratio===null?'unavailable':'finite',
    reason:ratio===null?(incoming===0?'gate-zero-denominator':unavailable('Balance')):null});
 }
 const bounds=[];
 if(c.checkSavedLimits===true){
  guard(c.limitUnits==='elemental-kg-per-ha-per-year','gate-limit-basis');
  for(const row of activeIndicators(d)){
    if(!row.constraint||row.entity!=='sNPK'||row.name!=='NutrientFlow.Balance'||!elements.includes(row.variable))continue;
    const metric=metrics.find(m=>m.key==='Balance.'+row.variable+'PerHa');
    const {value,unit}=metric;
    bounds.push({id:row.id,key:row.key,minimum:row.minimum,maximum:row.maximum,value,unit,reason:metric.reason,
      status:value===null?'unavailable':value<row.minimum?'below':value>row.maximum?'above':'within'});
  }
 }
 return {farmId:d.farmId,scope:FARM_GATE_SCOPE,areaHa:area,referenceVersion:'4.21.7.0',engineVersion:'0.1.0',
  native:false,nativeParity:false,searchEligible:false,wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',
  metrics,trace,efficiency,bounds};
}
