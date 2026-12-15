/**
 * Pure, independent, annual browser accounting. Input: NativeTables v1.
 * Reference: Farm DESIGN Manual 4.21.7, 25 Apr 2019. Public examples:
 * 4.21.5.0. This is not a version of the original executable or a claim of
 * numerical parity; see docs/FARMDESIGN_BROWSER_ACCOUNTING.md.
 */
import {validateDocument} from './document.js';

export const ACCOUNTING_VERSION = '0.1.0';
const uses = ['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const nonnegative = x => Number.isFinite(x) && x >= 0;
const check = (value, name) => {
  if (!nonnegative(value)) throw new Error(name + ': 需要非负有限数 / Expected a finite nonnegative number');
  return value;
};
const sum = (items, getter) => {
  let result = 0;
  for (const item of items) {
    const value = getter(item);
    if (!Number.isFinite(value) || !Number.isFinite(result += value)) return null;
  }
  return result;
};
const per = (x, a) => Number.isFinite(x) && a > 0 && Number.isFinite(x/a) ? x/a : null;
const defined = (values, fn) => {
  if (!values.every(Number.isFinite)) return null;
  const x = fn(...values);
  return Number.isFinite(x) ? x : null;
};
const plus = (a,b) => defined([a,b], (x,y)=>x+y);
const minus = (a,b) => defined([a,b], (x,y)=>x-y);
const times = (a,b) => defined([a,b], (x,y)=>x*y);
const read = (row, name) => nonnegative(row[name]) ? row[name] : null;
const requiredReason = '必要输入缺失、超出有效范围或当前不支持 / Missing, invalid or unsupported input';
const areaReason = '有效面积不足 / Insufficient area';
const manual = section => 'Farm DESIGN Manual 4.21.7 §' + section;

export function evaluateAccounting(document) {
  const issues = validateDocument(document);
  if (issues.length) throw new Error(issues.slice(0,12).join('\n'));
  const t = document.tables, e = t.ECN[0], env = t.ENV[0];
  for (const name of ['CRP','ROT','RCR']) {
    if (!Array.isArray(t[name])) throw new Error(name + ': 缺少面积输入表 / Area input table missing');
  }
  if (t.RCR.length===0) throw new Error('RCR: 缺少轮作面积记录 / No rotation-area rows');
  const currency = typeof e.Currenc==='string' && e.Currenc.trim() ? e.Currenc.trim() : null;
  const warnings = [], metrics = [], modules = {};
  function metric(key, labelZh, labelEn, unit, value, source, reason = requiredReason) {
    const finite = Number.isFinite(value);
    const v = finite ? (Object.is(value,-0) ? 0 : value) : null;
    metrics.push({key,label:labelZh+' / '+labelEn,labelZh,labelEn,unit,value:v,
      status:finite?'finite':'unavailable',source,reason:finite?null:reason});
    const path = key.split('.');
    let o = modules;
    for (const k of path.slice(0,-1)) o = (o[k] ??= {});
    o[path.at(-1)] = v;
  }

  // A single calendar-year activity can have several products or crop cycles.
  // RCR area is counted once, and activity identity is CrpID, never Name.
  const crops = new Map(t.CRP.map(c=>[c.CrpID,{CrpID:c.CrpID,Name:c.Name,Area:0}]));
  const rotations = new Map(t.ROT.map(r=>[r.RotID,{RotID:r.RotID,Name:r.Name,Area:0,ByCrop:{}}]));
  const area = sum(t.RCR,r=>check(r.Area,'RCR.Area'));
  if (area === null) throw new Error('RCR.Area: 面积和溢出 / Area total overflow');
  for (const r of t.RCR) {
    const rot = rotations.get(r.RotID);
    crops.get(r.CrpID).Area += r.Area;
    rot.Area += r.Area;
    rot.ByCrop[r.CrpID] = (rot.ByCrop[r.CrpID] ?? 0) + r.Area;
  }
  const cropArea = row => crops.get(row.CrpID).Area;
  const byCrop = [...crops.values()];
  const active = byCrop.filter(c=>c.Area>0);
  const groups = new Map((t.GRP??[]).map(g=>[g.GrpID,{GrpID:g.GrpID,Name:g.Name,ids:new Set()}]));
  for (const link of t.GCR??[]) groups.get(link.GrpID).ids.add(link.CrpID);
  if (groups.size * rotations.size > 100000)
    throw new Error('GRP × ROT: 作物组与轮作交叉表过大 / Group-by-rotation output limit exceeded');
  const byGroup = [...groups.values()].map(g=>{
    if (!Array.isArray(t.GCR)) return {GrpID:g.GrpID,Name:g.Name,Area:null,Frequency:null,ByRotation:null};
    const ids = [...g.ids];
    const a = sum(ids,id=>crops.get(id).Area);
    const ByRotation = [...rotations.values()].map(r=>{
      const x = sum(ids,id=>r.ByCrop[id]??0);
      return {RotID:r.RotID,Area:x,Frequency:per(x,r.Area)};
    });
    return {GrpID:g.GrpID,Name:g.Name,Area:a,Frequency:per(a,area),ByRotation};
  });
  modules.Areas = {ByCrop:byCrop,ByRotation:[...rotations.values()],ByGroup: Array.isArray(t.GRP) ? byGroup : null};
  if (groups.size && !Array.isArray(t.GCR))
    warnings.push('缺少作物组成员表 GCR / The crop group membership table is missing.');
  const areaSource = manual('6.1, 9.8–9.11');
  metric('Areas.FarmSize.Area','农场总面积','Total farm area','ha',area,areaSource);
  metric('Areas.ActivityCount','有面积的生产活动数','Activities with positive area','count',active.length,areaSource);
  const shannon = area>0 ? sum(active,c=>{const p=c.Area/area; return -p*Math.log(p);}) : null;
  const margalef = area>0 && area*10000!==1 && Number.isFinite(area*10000)
    ? (active.length-1)/Math.log(area*10000) : null;
  metric('Areas.Shannon','生产活动多样性（Shannon）','Activity diversity (Shannon)','index',shannon,areaSource,areaReason);
  metric('Areas.Margalef','生产活动丰富度（Margalef）','Activity richness (Margalef)','index',margalef,areaSource,areaReason);
  if (t.CRP.some(c=>cropArea(c)>0 && c.SpeciesNumber!==1)) {
    warnings.push('多样性按活动编号统计，未拆分混种物种 / Diversity uses activity IDs without splitting mixed species.');
  }

  // Irrigation demand is a static input at target yield, not a water response model.
  const cropTotal = name => sum(t.CRP.filter(c=>cropArea(c)>0),c=>times(cropArea(c),read(c,name)));
  const waterSource = 'FARMDESIGN_SOURCE_SPEC §3.5 (4.21.5.0); '+manual('9.2, 9.6');
  const demand = cropTotal('WaterDemand'), supply = read(env,'IrrigationWater');
  const balance = defined([supply,demand],(a,b)=>b>0 ? 100*(a-b)/b : 0);
  metric('WaterUse.WaterRequired','目标产量所需灌溉水','Irrigation required at target yield','m³/year',demand,waterSource);
  metric('WaterUse.WaterAvailable','可用灌溉水','Available irrigation water','m³/year',supply,waterSource);
  metric('WaterUse.WaterBalance','灌溉水余缺率','Irrigation surplus or deficit','%',balance,waterSource);
  if (demand===0 && balance===0) metrics.at(-1).basis='zero-demand-convention';
  metric('WaterUse.WaterRequiredPerHa','单位面积需水量','Required water per hectare','m³/ha/year',per(demand,area),waterSource,area?requiredReason:areaReason);
  metric('WaterUse.WaterAvailablePerHa','单位面积可用水量','Available water per hectare','m³/ha/year',per(supply,area),waterSource,area?requiredReason:areaReason);
  if (demand===0 && balance===0) warnings.push('需水输入为零，按 4.21.5.0 约定余缺率记 0，不能据此判断供需相等。 / Zero demand: 4.21.5.0 reports 0 by convention, not evidence of equal supply.');

  // Annual labour balances, separate by skill. No substitution between skills.
  const labourSource = manual('6.7, 9.3, 9.5, 9.6, 9.12');
  const animalsKnown = Array.isArray(t.ANM) && Array.isArray(t.ARR) && t.ARR.length===0;
  const animalTotal = name => animalsKnown ? sum(t.ANM.filter(a=>a.AnmNumber>0),a=>times(a.AnmNumber,read(a,name))) : null;
  const oneMemberPerRow = t.HMR?.length>0 && t.HMR.every(p=>p._Number===1);
  const householdTotal = name => oneMemberPerRow ? sum(t.HMR,p=>read(p,name)) : null;
  const householdIssue = !Array.isArray(t.HMR)?'缺少 HMR 家庭成员表 / Missing HMR table':
    !t.HMR.length ? 'HMR 未列家庭成员 / No HMR records':
    !oneMemberPerRow ? '家庭工时需要每人一行的 HMR 记录 / Household labour requires one HMR row per person' : null;
  const herdIssue = !Array.isArray(t.ANM) || !Array.isArray(t.ARR)
    ? '缺少 ANM 或 ARR / Missing ANM or ARR table'
    : t.ARR.length ? '暂不支持畜群替代关系 ARR / Herd replacement links in ARR not supported' : null;
  const householdIssues = ['RegularLaborInput','CasualLaborInput','OffFarmLaborInput']
    .filter(name=>oneMemberPerRow && householdTotal(name)===null)
    .map(name=>'HMR.'+name+': 未填写或工时无效 / Missing or invalid hours');
  warnings.push(...[householdIssue,herdIssue,...householdIssues].filter(Boolean));
  const familyReason = householdIssue || householdIssues.join('; ') || requiredReason;
  const workReason = [herdIssue,householdIssue,...householdIssues].filter(Boolean).join('; ') || requiredReason;
  const fixed = plus(read(e,'LabourFarmConstant'),read(e,'LabourHerdConstant'));
  const labour = {};
  for (const [skill,zh] of [['Regular','常规'],['Casual','临时']]) {
    const crop = cropTotal(skill+'Labour'), animal = animalTotal(skill+'Labour');
    const required = plus(plus(crop,animal),skill==='Regular'?fixed:0);
    const hired = read(e,'Hired'+skill+'Labor');
    const available = householdTotal(skill+'LaborInput');
    const overHired = hired!==null && required!==null && hired>required;
    if (overHired) warnings.push(zh+'雇工超出需求，家庭用工无法分配。 / '+skill+' hired hours exceed demand.');
    const family = overHired?null:minus(required,hired);
    const surplus = minus(available,family);
    labour[skill] = {crop,animal,required,hired,available,family,surplus};
    metric('Labour.'+skill+'Required',zh+'用工需求',skill+' labour required','h/year',required,labourSource,herdIssue || requiredReason);
    metric('Labour.'+skill+'Surplus','家庭'+zh+'用工余缺',skill+' family labour surplus','h/year',surplus,labourSource,
      [herdIssue,householdIssue,...householdIssues.filter(v=>v.includes(skill+'LaborInput'))].filter(Boolean).join('; ') || requiredReason);
  }
  const total = key=>plus(labour.Regular[key],labour.Casual[key]);
  const offFarm = householdTotal('OffFarmLaborInput');
  const leisure = minus(minus(total('available'),total('family')),offFarm);
  modules.Labour.Skills = labour;
  metric('Labour.TotalRequired','农场总用工需求','Total farm labour required','h/year',total('required'),labourSource,herdIssue || requiredReason);
  metric('Labour.HouseholdAvailable','家庭可用工时','Household time available','h/year',total('available'),labourSource,familyReason);
  metric('Labour.HouseholdFarmLabour','家庭农场用工','Household work on farm','h/year',total('family'),labourSource,herdIssue || requiredReason);
  metric('Labour.HouseholdOffFarmLabour','家庭农外用工','Household work off farm','h/year',offFarm,labourSource,familyReason);
  metric('Labour.HouseholdLeisureTime','家庭闲暇时间','Household leisure time','h/year',leisure,labourSource,workReason);
  if ([labour.Regular.surplus,labour.Casual.surplus,leisure].some(x=>x!==null && x<0))
    warnings.push('年度工时有缺口，请核对各类用工和家庭闲暇。 / A labour or leisure constraint is violated.');

  // Crop product ledger. Never net unrelated imports against different exports.
  const productSource = manual('6.2, 7.4, 9.7');
  const products = (t.PRD??[]).map(p=>{
    const fresh = times(cropArea(p),read(p,'FreshYield'));
    const dry = per(times(fresh,read(p,'DMContent')),100);
    const value = currency ? times(fresh,read(p,'FreshPrice')) : null;
    const weights = sum(uses,k=>read(p,k));
    const valid = dry!==null && weights!==null && typeof p.FullSelfSupply==='boolean' &&
      (!p.FullSelfSupply || weights>0 || dry===0);
    const destinations = valid ? Object.fromEntries(uses.map(k=>[k,p.FullSelfSupply?
      (weights>0 ? dry*(p[k]/weights) : 0) : p[k]])) : null;
    const used = valid ? (p.FullSelfSupply?dry:weights) : null;
    const net = minus(used,dry);
    return {PrdID:p.PrdID,CrpID:p.CrpID,Name:p.Name,FreshKg:fresh,ProducedDM:dry,Value:value,
      DestinationsDM:destinations,UsedDM:used,NetImportDM:net,
      ImportedDM:net===null?null:Math.max(0,net),ExportedDM:net===null?null:Math.max(0,-net)};
  });
  const productTotal = key => products.length?sum(products,p=>p[key]):null;
  modules.ProductAmounts = {ByCropProduct:Array.isArray(t.PRD)?products:null};
  const productRows = new Set(products.map(p=>p.CrpID));
  const missingProducts = active.filter(c=>!productRows.has(c.CrpID)).map(c=>c.CrpID);
  if (missingProducts.length) warnings.push('作物产值仅汇总已列产品。未列 PRD 的活动编号 / Crop value includes only listed products. Activity IDs without PRD: '+missingProducts.slice(0,10).join(', ') + (missingProducts.length>10?'…':''));
  if (!products.length) warnings.push(Array.isArray(t.PRD)?'PRD 表无产品行 / Empty PRD table':'缺少 PRD 表 / Missing PRD table');
  metric('ProductAmounts.CropProductionDM','作物产品产量（含副产品）','Crop products including by-products','kg DM/year',productTotal('ProducedDM'),productSource);
  metric('ProductAmounts.CropUseDM','场内使用的作物产品','Crop products used on farm','kg DM/year',productTotal('UsedDM'),productSource);
  metric('ProductAmounts.CropImportDM','作物产品调入量','Crop product imports','kg DM/year',productTotal('ImportedDM'),productSource);
  metric('ProductAmounts.CropExportDM','作物产品调出量','Crop product exports','kg DM/year',productTotal('ExportedDM'),productSource);
  if (products.some(p=>p.UsedDM===null)) warnings.push('部分作物产品缺少用途权重或物料输入。 / Some products lack allocation weights or mass inputs.');

  const money = (currency??'currency')+'/year';
  const econSource = manual('6.12, 9.3, 9.6–9.7');
  const production = productTotal('Value'), cultivation = cropTotal('Costs'), contracts = cropTotal('ContractWorkCosts');
  const direct = plus(cultivation,contracts);
  const econMetric = (key,zh,en,x) => metric('EconResults.'+key,zh,en,money,currency?x:null,econSource,
    currency?requiredReason:'缺少 ECN.Currenc 币种 / Missing currency in ECN.Currenc');
  econMetric('CropProductionValue','已列作物产品产值（含自用）','Listed crop value incl. own use',production);
  econMetric('CropOperatingCosts','作物直接投入及外包费','Direct cultivation and contract costs',direct);
  econMetric('CropValueLessDirectCosts','作物产值减直接投入及外包费','Crop value less direct and contract costs',minus(production,direct));
  econMetric('LandCosts','土地费用','Land costs',times(area,read(e,'LandCostsPerHa')));
  econMetric('GeneralCosts','一般管理费用','General costs',read(e,'GeneralCosts'));
  if (!currency) warnings.push('未设币种，金额指标不展示。 / Currency not specified; monetary indicators withheld.');
  if (t.CRP.some(c=>c.Subsidies!==0 && cropArea(c)>0))
    warnings.push('作物产值扣直接费用的指标未含补贴。 / Subsidies are excluded from crop value less direct costs.');

  // Physical fertilizer input, not whole-farm nutrient balances. Do not add
  // FRT.Amount a second time; CFR is the crop-level application schedule.
  const fertSource = manual('9.17–9.18');
  const schedule = new Map((t.FRT??[]).map(f=>[f.FrtID,[]]));
  for (const r of t.CFR??[]) schedule.get(r.FrtID).push(r);
  const fertKnown = t.CFR?.length>0 && t.FRT?.length>0;
  const fertReason = !Array.isArray(t.FRT) || !Array.isArray(t.CFR)
    ? '缺少 FRT 或 CFR / Missing FRT or CFR table'
    : !fertKnown ? '无逐作物施肥记录，库存量未折算为施入量 / No CFR application records; fertilizer stock is not application' : requiredReason;
  const fertilizer = (t.FRT??[]).map(f=>{
    const amount = fertKnown ? sum(schedule.get(f.FrtID),r=>times(cropArea(r),read(r,'Amount'))) : null;
    const dm = per(times(amount,read(f,'DMContent')),100);
    const result = {FrtID:f.FrtID,Name:f.Name,AppliedKg:amount,AppliedDM:dm};
    for (const element of ['N','P','K']) result[element] = per(times(dm,read(f,element+'Content')),100);
    return result;
  });
  modules.NutrientFlows = {ByFertilizer:Array.isArray(t.FRT)?fertilizer:null};
  for (const [element,zh] of [['N','氮'],['P','磷'],['K','钾']]) {
    const input = fertKnown ? sum(fertilizer,f=>f[element]) : null;
    metric('NutrientFlows.Fertilizer'+element,'施入肥料中的'+zh+'（损失前）','Fertilizer '+element+' applied before losses',
      'kg '+element+'/year',input,fertSource,fertReason);
  }

  // Explicitly separate unimplemented native outputs from numeric zero.
  const unavailable = [
    ['Budget.FreeBudget','家庭自由预算','Household free budget',money,'畜牧、家庭食物和支出核算未完成 / Livestock, food and household expenditure accounts incomplete'],
    ['EconResults.OperatingProfit','经营利润','Operating profit',money,'未核算全部收支 / Incomplete farm revenue and cost accounts'],
    ['GHGs.TotalEmissionCO2eq','温室气体总排放','Total greenhouse gas emissions','Mg CO₂eq/year','粪肥、饲料及土壤排放链未完成 / Manure, feed and soil emissions incomplete'],
    ['OmBalance.Balance','有机质收支','Organic matter balance','kg OM/year','土壤与粪肥有机质核算未完成 / Soil and manure accounts incomplete']
  ];
  for (const [key,zh,en,unit,reason] of unavailable) metric(key,zh,en,unit,null,'FARMDESIGN_BROWSER_ACCOUNTING',reason);
  return {engine:'FarmSystemDesign accounting',engineVersion:ACCOUNTING_VERSION,native:false,
    referenceManual:'4.21.7 (2019-04-25)',farmId:document.farmId,currency,modules,metrics,warnings};
}
