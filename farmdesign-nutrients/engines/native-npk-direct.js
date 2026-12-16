/**
 * Independent FarmDESIGN 4.21.7.0 N/P/K subflows. No native dependency values,
 * final soil residual, farm-gate balance, optimizer pass, or report reference as input.
 */
import {evaluateNitrogenEmissions} from './soil-components.js';

export const NPK_DIRECT_VERSION='0.1.0';
export const NPK_DIRECT_SCOPE='annual-direct-npk-components-only';
export const NPK_DIRECT_DECLARATION='FarmSystemDesign.DirectNpkComponents.v1';
export const NPK_DIRECT_UNITS=Object.freeze({
  area:'ha',soilDepthLost:'mm/year',erodedSoilPerMm:'13000 kg/ha/mm',
  climateInput:'kg element/ha/year',n2oFactor:'kg N2O-N/kg N, fraction',
  cropYield:'kg fresh/ha/year',dryMatter:'percent fresh mass',
  elementContent:'percent dry matter',fixedUse:'kg DM/year',selfSupplyUse:'relative weights'
});
const requiredTables={FRM:'FrmID',ENV:'EnvID',ROT:'RotID',RCR:'RcrID',CRP:'CrpID',PRD:'PrdID'};
const elements=['N','P','K'], dest=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
export const NPK_DIRECT_ROWS=Object.freeze([
  ['Deposition.N','大气净沉降氮','Net atmospheric nitrogen deposition'],
  ['Deposition.P','大气沉降磷','Atmospheric phosphorus deposition'],
  ['Deposition.K','大气沉降钾','Atmospheric potassium deposition'],
  ['Fixation.N','共生固氮（扣该途径的 N₂O–N）','Symbiotic fixation net of its N₂O–N'],
  ['NonSymbFixation.N','非共生固氮','Non-symbiotic nitrogen fixation'],
  ...elements.map(k=>['Erosion.'+k,'侵蚀流失的'+{N:'氮',P:'磷',K:'钾'}[k],'Erosion loss of '+k]),
  ['UptakeCrops.N','作物吸收氮（扣净共生固氮）','Crop nitrogen uptake net of symbiotic fixation'],
  ['UptakeCrops.P','收获物中的磷','Phosphorus in harvested products'],
  ['UptakeCrops.K','收获物中的钾','Potassium in harvested products'],
  ['GreenManure.P','作物产品直接还土的磷','Phosphorus in crop products returned to soil'],
  ['GreenManure.K','作物产品直接还土的钾','Potassium in crop products returned to soil']
].map(Object.freeze));
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER;
const nonneg=(x,max=Number.MAX_SAFE_INTEGER)=>finite(x)&&x>=0&&x<=max;
const id=x=>Number.isSafeInteger(x)&&x>0&&x<=2147483647;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
  (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const fail=code=>Object.assign(Error('Direct NPK: '+code),{code});
const need=(condition,code)=>{if(!condition)throw fail(code);};
const scalar=x=>finite(x)?x:null;
const same=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12;
function total(xs){
  let sum=0;
  for(const x of xs){if(!nonneg(x)||!nonneg(sum+=x))return null;}
  return sum;
}
function exactIds(expected,source,code){
  need(Array.isArray(source)&&source.length===expected.length&&source.every(id),'confirm-'+code);
  const ids=new Set(source);
  need(ids.size===expected.length&&expected.every(x=>ids.has(x)),'confirm-'+code);
}
function layout(d,decl){
  need(obj(d)&&id(d.farmId)&&d.schema==='FarmSystemDesign.FarmDESIGN.NativeTables'&&d.schemaVersion===1&&
    d.provenance?.version==='4.21.7.0'&&d.runtimeOptions?.networkMetrics==='None','document-scope');
  need(obj(decl)&&decl.schema===NPK_DIRECT_DECLARATION&&decl.coverage==='complete-same-farm-year-npk-components'&&
    obj(decl.units)&&Object.keys(decl.units).length===Object.keys(NPK_DIRECT_UNITS).length&&
    Object.entries(NPK_DIRECT_UNITS).every(([k,v])=>Object.hasOwn(decl.units,k)&&decl.units[k]===v),'unit-and-year-confirmation');
  const counts=decl.tableCounts,maps={},t=d.tables;
  need(obj(counts)&&Object.keys(counts).length===Object.keys(requiredTables).length&&obj(t),'ledger-confirmation');
  for(const [table,key] of Object.entries(requiredTables)){
    need(Object.hasOwn(counts,table)&&Array.isArray(t[table])&&counts[table]===t[table].length&&
      t[table].length<=5000,'ledger-'+table);
    const m=maps[table]=new Map();
    for(const row of t[table]) {
      need(obj(row)&&id(row[key])&&!m.has(row[key]),'row-'+table);
      if(table!=='RCR'||Object.hasOwn(row,'FrmID'))need(row.FrmID===d.farmId,'mixed-farm');
      m.set(row[key],row);
    }
  }
  need(t.FRM.length===1&&t.ENV.length===1,'farm-environment');
  const areaByCrop=new Map([...maps.CRP.keys()].map(k=>[k,0])),pairs=new Set();
  let area=0;
  for(const r of maps.RCR.values()){
    const key=r.RotID+':'+r.CrpID;
    need(maps.ROT.has(r.RotID)&&maps.CRP.has(r.CrpID)&&!pairs.has(key)&&nonneg(r.Area),'rotation-crop-ledger');
    pairs.add(key);
    areaByCrop.set(r.CrpID,areaByCrop.get(r.CrpID)+r.Area);
    area+=r.Area;
  }
  need(nonneg(area)&&area>0&&nonneg(decl.areaHa)&&decl.areaHa>0&&same(area,decl.areaHa),'farm-area-confirmation');
  const produced=new Set();
  for(const r of t.PRD){need(maps.CRP.has(r.CrpID),'product-crop-ledger');produced.add(r.CrpID);}
  exactIds([...areaByCrop].filter(([k,a])=>a>0&&!produced.has(k)).map(([k])=>k),decl.nonProductActivityIds,'non-product-activity');
  exactIds(t.PRD.filter(r=>r.FullSelfSupply===true&&dest.every(k=>r[k]===0)).map(r=>r.PrdID),
    decl.unallocatedSelfSupplyIds,'self-supply-allocation');
  return {t,area,areaByCrop};
}

function productAmounts(t,areaByCrop){
  return t.PRD.map(r=>{
    const h=areaByCrop.get(r.CrpID);
    const fresh=nonneg(r.FreshYield)?scalar(h*r.FreshYield):null;
    const dry=fresh===null||!nonneg(r.DMContent,100)||(fresh>0&&r.DMContent===0)?null:scalar(fresh*r.DMContent/100);
    let toSoil=null;
    if(r.FullSelfSupply===false&&nonneg(r.ToSoil))toSoil=r.ToSoil;
    if(r.FullSelfSupply===true){
      const parts=total(dest.map(k=>r[k]));
      if(parts!==null)toSoil=parts===0?0:dry===null?null:scalar(dry*r.ToSoil/parts);
    }
    return {r,dry,toSoil};
  });
}
function productMass(ledger,quantity,element){
  const field=element+'Content';
  return total(ledger.map(({r,[quantity]:kg})=>nonneg(kg)&&nonneg(r[field],100)?scalar(kg*r[field]/100):null));
}
const REFERENCES=Object.freeze({
  SoilLosses:['Deposition','NonSymbFixation','GreenManure','TotalManure','UptakeCrops','Erosion'],
  Balance:['ImportCrops','AnimalProductImportToHousehold','ImportManure','Fixation','Deposition','NonSymbFixation',
    'ExportCropProducts','ExportAnimalProducts','ExportAnimalManure','ExportHouseholdManure']
});
function unresolvedPointers(values){
  const fin=k=>finite(values[k]);
  return Object.entries(REFERENCES).flatMap(([target,fields])=>elements.map(element=>{
    const dependencies=fields.filter(f=>!['Fixation','NonSymbFixation'].includes(f)||element==='N').map(f=>f+'.'+element);
    return {key:'sNPK:NutrientFlow.'+target+':'+element,unit:'kg '+element+'/ha/year',
      status:'unavailable',value:null,knownDependencies:dependencies.filter(fin),
      unresolvedDependencies:dependencies.filter(k=>!fin(k))};
  }));
}

export function evaluateDirectNpk(document,declaration) {
  const d=structuredClone(document),decl=structuredClone(declaration),{t,area,areaByCrop}=layout(d,decl);
  const n=evaluateNitrogenEmissions(d,area).modules.NitrogenEmissions,env=t.ENV[0];
  const values={
    'Deposition.N':scalar(n.DepositionNetN),'Fixation.N':scalar(n.FixationNetN),
    'NonSymbFixation.N':nonneg(env.NonSymbFixation)?scalar(area*env.NonSymbFixation):null
  };
  const ledger=productAmounts(t,areaByCrop);
  for(const k of elements){
    if(k!=='N')values['Deposition.'+k]=nonneg(env[k+'Deposition'])?scalar(area*env[k+'Deposition']):null;
    const concentration=env['Erosion'+k+'Content'];
    values['Erosion.'+k]=nonneg(env.ErosionAmount)&&nonneg(concentration,100)?
      scalar(env.ErosionAmount*13000*concentration/100*area):null;
    const harvest=productMass(ledger,'dry',k);
    values['UptakeCrops.'+k]=k!=='N'?harvest:
      harvest!==null&&finite(values['Fixation.N'])?scalar(harvest-values['Fixation.N']):null;
    if(k!=='N')values['GreenManure.'+k]=productMass(ledger,'toSoil',k);
  }
  const metrics=NPK_DIRECT_ROWS.flatMap(([key,zh,en])=>{
    const unit='kg '+key.split('.').at(-1);
    const row=(k,v,u)=>({key:k,labelZh:zh,labelEn:en,unit:u,value:v,
      status:v===null?'unavailable':'finite',reason:v===null?'incomplete-direct-component':null});
    const v=values[key];
    return [row(key,v,unit+'/year'),row(key+'PerHa',v===null?null:scalar(v/area),unit+'/ha/year')];
  });
  return {native:false,nativeParity:false,searchEligible:false,engineVersion:NPK_DIRECT_VERSION,
    scope:NPK_DIRECT_SCOPE,farmId:d.farmId,areaHa:area,metrics,unresolvedPointers:unresolvedPointers(values)};
}
