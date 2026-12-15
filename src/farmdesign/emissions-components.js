/**
 * Annual emissions components only, not the whole-farm GHG balance.
 * Historical factors from Farm DESIGN Manual 4.21.7 §§6.8 and 9.
 * See FARMDESIGN_EMISSIONS_COMPONENTS for scope and evidence.
 */
import {evaluateAccounting} from './accounting.js';

export const EMISSIONS_COMPONENTS_VERSION='0.1.0';
const valid=x=>Number.isFinite(x) && x>=0;
const frac=x=>valid(x) && x<=1 ? x : null;
function product(...values) {
  if (!values.every(valid)) return null;
  const result=values.reduce((acc,x)=>acc*x,1);
  return valid(result)?result:null;
}
function sum(values){
  if (!values.every(valid)) return null;
  const result=values.reduce((acc,x)=>acc+x,0);
  return valid(result)?result:null;
}
const historicalGWP=Object.freeze({CH4:21,N2O:310});
const fieldBurningGPerKg=Object.freeze({CO2:1515,CO:92,CH4:2.7,N2O:.07,NOx:2.5});
const source='Farm DESIGN Manual 4.21.7 §§6.8, 9.1, 9.2, 9.6, 9.7, 9.12, 9.17–9.18';

export function evaluateEmissionsComponents(document){
  const a=evaluateAccounting(document).modules;
  const t=document.tables, farm=t.FRM[0], env=t.ENV[0];
  const metrics=[], warnings=[];
  const c={};
  function add(name,labelZh,labelEn,unit,value,reason) {
    c[name]=value;
    metrics.push({key:'EmissionsComponents.'+name,label:labelZh+' / '+labelEn,labelZh,labelEn,
      source,unit,value,status:value===null?'unavailable':'finite',
      reason:value===null?(reason || '必要输入缺失或无效 / Missing or invalid input'):null});
  }

  const byCrop=new Map(t.CRP.map(crop=>[crop.CrpID,crop]));
  const active=a.Areas.ByCrop.filter(x=>x.Area>0);
  const cropCH4=sum(active.map(x=>product(x.Area,byCrop.get(x.CrpID).Crop_CH4_EF)));
  add('CropCH4','种植活动甲烷排放','Crop management methane','kg CH₄/year',cropCH4);
  const hasHerd=Array.isArray(t.ANM) && Array.isArray(t.ARR);
  const herdReady=hasHerd && !t.ARR.length;
  const herdIssue=!hasHerd?'缺少 ANM 或 ARR / Missing ANM or ARR':!herdReady?
    '替代畜群数量未核算 / Herd replacement is not supported':null;
  const herdCH4=key=>herdReady ? sum(t.ANM.filter(x=>x.AnmNumber>0).map(x=>product(x.AnmNumber,x[key]))) : null;
  add('EntericCH4','动物肠道甲烷排放','Enteric methane','kg CH₄/year',herdCH4('Enteric_CH4_EF'),herdIssue);
  add('ManureCH4','按存栏计的粪肥甲烷排放','Manure methane from head counts','kg CH₄/year',herdCH4('Manure_CH4_EF'),herdIssue);
  const depositionN=product(a.Areas.FarmSize.Area,env.NDeposition);
  add('DepositionN2O','氮沉降产生的氧化亚氮','N₂O from nitrogen deposition','kg N₂O/year',
    product(depositionN,frac(farm.Deposition_N2O_EF),44/28));

  // Zero application loss only. For nonzero losses, the manual does not
  // uniquely identify the versioned input basis for the emission factor.
  const applications=a.NutrientFlows.ByFertilizer;
  const byFertilizer=new Map((t.FRT??[]).map(f=>[f.FrtID,f]));
  const known=t.CFR?.length>0 && applications?.length>0;
  const uncertain=known && applications.some(x=>x.N>0 && byFertilizer.get(x.FrtID).ApplicationLoss!==0);
  const fertN2O=known && !uncertain ? sum(applications.map(x=>x.N===0?0:
    product(x.N,frac(byFertilizer.get(x.FrtID).AppliedNitrogen_N2O_EF),44/28))) : null;
  add('FertilizerN2O','肥料施用直接氧化亚氮排放','Direct fertilizer N₂O','kg N₂O/year',fertN2O,
    !known?'缺少逐作物施肥记录 / No application records':uncertain?
      '有施用损失或损失率未知，氮基数待核 / Unverified applied-N basis with nonzero or missing losses':null);

  const products=a.ProductAmounts.ByCropProduct;
  const toBurn=products?.length ? sum(products.map(p=>p.DestinationsDM?.ToBurning)) : null;
  const combusted=product(toBurn,.8);
  add('ToBurningDM','分配至田间焚烧的残体','Residue directed to field burning','kg DM/year',toBurn);
  add('CombustedDM','实际燃烧干物质（燃烧系数 0.8）','Combusted dry matter (factor 0.8)','kg DM/year',combusted);
  const gases=[['CO2','二氧化碳','CO₂'],['CO','一氧化碳','CO'],['CH4','甲烷','CH₄'],
    ['N2O','氧化亚氮','N₂O'],['NOx','氮氧化物','NOₓ']];
  for(const [gas,zh,en] of gases) {
    add('Burning'+gas,'田间焚烧'+zh,'Field-burning '+en,'kg '+en+'/year',
      product(combusted,fieldBurningGPerKg[gas],1/1000));
  }

  // Do not silently omit a missing component. CO and NOx are not counted
  // in this historical CO2e subtotal; all gas values remain available.
  const ch4=sum([c.CropCH4,c.EntericCH4,c.ManureCH4,c.BurningCH4]);
  const n2o=sum([c.DepositionN2O,c.FertilizerN2O,c.BurningN2O]);
  const subtotal=sum([c.BurningCO2,product(ch4,historicalGWP.CH4),product(n2o,historicalGWP.N2O)]);
  add('CoveredSubtotal','六项排放小计（非全场总排放）','Six-source subtotal, not whole-farm emissions','kg CO₂eq/year',
    subtotal,'至少一项排放不可用 / One or more source terms unavailable');
  if(active.length && active.every(x=>byCrop.get(x.CrpID).Crop_CH4_EF===0))
    warnings.push('种植甲烷排放系数均填为零，未据此认定实际排放为零。 / All crop methane factors entered as zero; not a measured outcome.');
  if(herdReady && t.ANM.some(x=>x.AnmNumber>0) && t.ANM.every(x=>x.AnmNumber===0 ||
    (x.Enteric_CH4_EF===0 && x.Manure_CH4_EF===0)))
    warnings.push('畜群甲烷排放系数均填为零。 / All herd methane factors entered as zero.');
  return {engine:'FarmSystemDesign emissions components',engineVersion:EMISSIONS_COMPONENTS_VERSION,native:false,
    farmId:document.farmId,scope:'six-source-subtotal-only',referenceManual:'4.21.7 (2019-04-25)',
    historicalGWP:{...historicalGWP},excluded:['Manure production and application N2O','Volatilization N2O',
      'Symbiotic fixation N2O','Residue application N2O'],
    modules:{EmissionsComponents:c},metrics,warnings};
}
