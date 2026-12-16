/**
 * Forms for a single projected copy. No defaults, saved output values, or
 * confirmations from the nutrient, digestion or annual accounting pages.
 */
import {digest,TABLES} from './document.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {objectiveBranch,OM_GOAL,GHG_GOAL} from './native-objective-review.js';
import {ENERGY_UNITS,ENERGY_CONFIRMATION,ZERO_ENERGY_CONFIRMATION,hasZeroCropAllocation} from './annual-crop-energy-objective.js';
import {specification} from '../../farmdesign-nutrients/bridge.js';
import {digestionProfile} from '../../farmdesign-nutrients/engines/animal-product-flows.js';
import {SOIL_LOSS_SCHEMA,SOIL_LOSS_SCOPE,SOIL_LOSS_UNITS,SOIL_LOSS_ASSUMPTIONS}
  from '../../farmdesign-nutrients/engines/annual-soil-losses.js';
import {ENVIRONMENT_OBJECTIVES_SCHEMA,ENVIRONMENT_OBJECTIVES_SCOPE}
  from '../../farmdesign-nutrients/engines/annual-environmental-objectives.js';

const box=(key,zh,en)=>({key,label:[zh,en],required:true});
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
function noProducts(t){
  const active=new Set(t.RCR.filter(r=>r.Area>0).map(r=>r.CrpID));
  const products=new Set(t.PRD.map(p=>p.CrpID));
  return t.CRP.filter(c=>active.has(c.CrpID)&&!products.has(c.CrpID)).map(c=>c.CrpID);
}

export function objectiveFields(doc,branch){
  check(branch==='cropEnergy'||branch==='environment','unknown-objective-form');
  const roles=activeIndicators(doc).filter(r=>objectiveBranch(r)===branch);
  if(!roles.length)return {blocked:'inactive-goal'};
  if(roles.some(r=>!Number.isFinite(doc.optimization.indicators.find(v=>v.OuvID===r.id)?.Weight)))
    return {blocked:'unrecorded-goal-weight'};
  if(doc.provenance?.version!=='4.21.7.0'||doc.runtimeOptions?.networkMetrics!=='None'||
    !Object.keys(TABLES).every(key=>Array.isArray(doc.tables[key])))return {blocked:'unsupported-goal-origin'};
  const t=doc.tables;
  if(branch==='cropEnergy'){
    if(t.MAN.some(m=>m.FractionToBiogas!==0||m.FractionToFirewood!==0))return {blocked:'manure-or-wood'};
    if(t.PRD.some(p=>p.ToBurning!==0||p.ToFireWood!==0))return {blocked:'crop-burning-or-wood'};
    const zero=!t.PRD.some(p=>p.ToEnergyProduction>0);
    if(zero&&!hasZeroCropAllocation(doc))return {blocked:'no-positive-crop-energy'};
    const missing=noProducts(t);
    if(missing.length>250)return {blocked:'scope-too-large'};
    return {fields:[
      ...(zero?[box('methane-zero','所有作物产品本年用于发酵的数量或权重均为零，已逐项确认，未留空。',
        'I confirm that each crop product’s annual amount or weight allocated to digestion is zero, not blank.')]:[]),
      box('methane-coverage','核对同一农场同一模拟年的全部台账。产能只来自作物底物发酵，不含粪肥、焚烧、薪柴或其他能源。',
        'All ledgers cover this farm and year. Energy comes only from crop digestion, with no manure, burning, fuelwood or other sources.'),
      box('methane-crops','面积为 ha，鲜产量为 kg/ha/年，干物质和灰分含量为百分比。作物去向按 kg 干物质/年或完全自给模式下的分配权重填写。',
        'Area in ha, fresh yield in kg/ha/year, dry matter and ash in percent. Uses are annual kg of dry matter or allocation weights for fully self-supplied products.'),
      box('methane-conversion','降解比例和沼气中甲烷比例为 0–1。甲烷低位热值按标准状态下的 MJ/m³ 计。',
        'Degradation and methane content of biogas are fractions from 0 to 1. Methane lower heating value is in MJ/m³ at standard conditions.'),
      ...missing.map(id=>box('methane-empty-'+id,'作物 #'+id+' 确无产品记录。','Crop #'+id+' has no product records.'))
    ]};
  }
  const soil=specification('soilLosses',doc);
  if(soil.blocked)return {blocked:soil.blocked};
  // The inputs overlap with soil budgets, but the objective form never grants
  // the independent permission to test a soil budget limit.
  const fields=soil.fields.filter(f=>f.key!=='loss-limits').map(f=>({...f,required:true}));
  if(roles.some(r=>r.key===OM_GOAL))fields.push(
    box('om-soil','根茬与直接还土量未重复填报。已核对土壤质地、活性有机质含量、土层厚度、容重、温度、湿润天数和侵蚀量。',
      'Stubble and roots do not double-count direct returns. Checked texture, active organic matter, depth, bulk density, temperature, moist days and erosion.'),
    box('om-manure','已核对粪肥储存与还田及外购肥量。直接还田作物产品和消化液分别用各自录入的腐殖系数（0 到 1）。有机质收支按 kg 有机质/ha/年计。',
      'Checked manure storage and application and purchased inputs. Directly returned crop products and digestate use their own recorded humification coefficients (0 to 1). Organic matter balance is in kg OM/ha/year.'));
  if(roles.some(r=>r.key===GHG_GOAL))fields.push(
    box('ghg-gases','已核对作物、畜群、粪肥和肥料的排放因子。作物甲烷因子按 kg CH₄/ha/年计，畜群按 kg CH₄/头/年计；氧化亚氮排放因子按氮量的比例计。',
      'Checked crop, herd, manure and fertilizer factors. Crop methane uses kg CH₄/ha/year; herd methane uses kg CH₄/head/year. Nitrous oxide factors are fractions of nitrogen.'),
    box('ghg-equivalents','沿用桌面版的折算系数：甲烷 21，氧化亚氮 310。温室气体排放按吨二氧化碳当量/ha/年计。',
      'Use the desktop coefficients of 21 for methane and 310 for nitrous oxide. Results are tonnes of CO₂ equivalent/ha/year.'));
  return {fields};
}

export async function objectiveDeclaration(document,branch,form,expectedDigest){
  const d=structuredClone(document),data=structuredClone(form),hash=await digest(d);
  check(hash===expectedDigest,'stale-objective-form');
  const spec=objectiveFields(d,branch);
  check(!spec.blocked,spec.blocked);
  const fields=spec.fields,keys=fields.map(f=>f.key);
  check(data&&Object.getPrototypeOf(data)===Object.prototype&&Object.keys(data).length===keys.length&&
    new Set(keys).size===keys.length&&fields.every(f=>Object.hasOwn(data,f.key)&&
      (f.number?f.key==='area':data[f.key]==='confirmed')),'incomplete-objective-form');
  const t=d.tables,tableCounts=Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v.length]));
  if(branch==='cropEnergy')return {
    ...(Object.hasOwn(data,'methane-zero')?{schema:ZERO_ENERGY_CONFIRMATION,confirmedZeroAllocation:true}:
      {schema:ENERGY_CONFIRMATION}),sourceInputDigest:hash,units:{...ENERGY_UNITS},
    completeAnnualCoverage:true,noOtherEnergySources:true,tableCounts,certifiedNoProductCropIds:noProducts(t)};
  const area=data.area,actual=t.RCR.reduce((sum,r)=>sum+r.Area,0);
  check(typeof area==='string'&&area.length<=64&&/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(area)&&
    Number.isFinite(Number(area))&&Number(area)>0&&Number.isFinite(actual)&&actual>0&&
    Math.abs(Number(area)-actual)<=1e-8+Math.abs(actual)*1e-12,'transfer-area');
  const profile=digestionProfile(t),yes=key=>data[key]==='confirmed';
  check(profile&&yes('loss-dmd')&&yes('loss-signed'),'incomplete-objective-form');
  const soilProfile={schema:SOIL_LOSS_SCHEMA,farmId:d.farmId,coverage:SOIL_LOSS_SCOPE,units:{...SOIL_LOSS_UNITS},
    assumptions:{...SOIL_LOSS_ASSUMPTIONS},areaHa:Number(area),tableCounts,
    nonProductActivityIds:noProducts(t),
    unallocatedFullSelfSupplyProductIds:t.PRD.filter(r=>r.FullSelfSupply===true&&uses.every(k=>r[k]===0)).map(r=>r.PrdID),
    dormantHerdIds:t.ANM.filter(r=>yes('loss-inactive-'+r.AnmID)).map(r=>r.AnmID),
    zeroWeightIds:t.ANM.filter(r=>yes('loss-weight-'+r.AnmID)).map(r=>r.AnmID),
    blankSystemIds:t.ANM.filter(r=>yes('loss-blank-'+r.AnmID)).map(r=>r.AnmID),
    beddingManureId:t.MAN.find(r=>yes('loss-recipient-'+r.ManID))?.ManID,
    digestion:{basis:profile.basis,confirmed:true,blankIds:profile.blanks.filter(id=>yes('loss-system-'+id)),
      zeroIds:profile.zeros.filter(id=>yes('loss-zero-'+id))}};
  return {sourceInputDigest:hash,claim:{schema:ENVIRONMENT_OBJECTIVES_SCHEMA,farmId:d.farmId,
    coverage:ENVIRONMENT_OBJECTIVES_SCOPE,unitBasisReviewed:true,soilProfile}};
}
