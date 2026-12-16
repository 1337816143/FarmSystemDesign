import {evaluateFarmGateNpk,FARM_GATE_SCHEMA,FARM_GATE_SCOPE,FARM_GATE_UNITS,
 FARM_GATE_ASSUMPTIONS,FARM_GATE_ROWS} from './engines/annual-farm-gate.js';
import {evaluateAnnualSoilLosses,SOIL_LOSS_SCHEMA,SOIL_LOSS_SCOPE,SOIL_LOSS_UNITS,
 SOIL_LOSS_ASSUMPTIONS,SOIL_LOSS_ROWS} from './engines/annual-soil-losses.js';
import {evaluateAnnualCarbonGate,CARBON_GATE_SCHEMA,CARBON_GATE_SCOPE,CARBON_GATE_UNITS,
 CARBON_GATE_ASSUMPTIONS,CARBON_GATE_ROWS} from './engines/annual-carbon-gate.js';
import {evaluateAnnualCarbonSoilAndCycling,CARBON_CROP_SCHEMA,CARBON_CROP_SCOPE,CARBON_SOIL_SCHEMA,CARBON_SOIL_SCOPE,
 CARBON_SOIL_UNITS,CARBON_SOIL_ROWS,CARBON_CYCLING_SCHEMA,CARBON_CYCLING_SCOPE,CARBON_CYCLING_RATIOS} from './engines/annual-carbon-soil-transfers.js';
import {describeCropDigestate,DIGESTATE_SCHEMA} from './engines/crop-digestate.js';
import {MANURE_DM_SCHEMA,MANURE_DM_UNIT} from './engines/manure-dry-matter.js';
import {MANURE_STORAGE_SCHEMA} from './engines/manure-storage.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {SITE_SCHEMA,SITE_UNITS} from '../src/farmdesign/annual-manure-sites.js';
import {TABLES} from '../src/farmdesign/document.js';
import {digestionProfile,evaluateAnimalProductFlows,ANIMAL_FLOW_NAMES,ANIMAL_FLOW_KEYS,ANIMAL_FLOW_SCHEMA,
 ANIMAL_FLOW_UNITS,ANIMAL_FLOW_SCOPE} from './engines/animal-product-flows.js';
import {evaluatePesticideLedger} from '../src/farmdesign/native-pesticide-ledger.js';
import {evaluateCropProductFlows} from './engines/crop-product-flows.js';
import {evaluateBeddingUse,BEDDING_USE_SCHEMA,BEDDING_USE_SCOPE,BEDDING_USE_UNITS} from './engines/bedding-use.js';
import {evaluateBeddingToManure, BEDDING_DECLARATION} from './engines/bedding-to-manure.js';
import {evaluateFertilizerImports} from './engines/fertilizer-imports.js';
import {evaluateSoilOMComponents,evaluateNitrogenEmissions} from './engines/soil-components.js';
import {evaluateDirectNpk,NPK_DIRECT_DECLARATION,NPK_DIRECT_ROWS,NPK_DIRECT_SCOPE,NPK_DIRECT_UNITS} from './engines/native-npk-direct.js';
const yes=(claims,k)=>claims[k]==='confirmed';
const fault=code=>Object.assign(new Error(code),{code});
const keyOK=d=>d.schema==='FarmSystemDesign.FarmDESIGN.NativeTables'&&d.schemaVersion===1&&d.provenance?.version==='4.21.7.0'&&Number.isSafeInteger(d.farmId)&&d.farmId>0;
const checkbox=(key,zh,en,required=false)=>({key,label:[zh,en],required});
const areaField=(required)=>({key:'area',number:true,required,label:['独立确认的同年全场面积（ha）','Independently confirmed same-year farm area (ha)']});
const annual=['全场每年','Whole farm per year'],intensity=['每公顷每年','Per hectare per year'];
export const componentLabels={
  imports:['肥料购入及养分输入','Fertilizer purchases and nutrient inputs'],
  soil:['土壤与氮分项','Soil and nitrogen components'],
  bedding:['垫料供需与饲喂前损耗','Bedding requirements and pre-intake feed loss'],
  products:['作物产品流向','Crop product flows'],
  pesticides:['全场农药购入台账','Whole-farm pesticide ledger'],
  directNpk:['氮、磷、钾分项','Nitrogen, phosphorus and potassium components'],
  animalFlows:['畜产品与饲料流向','Animal products and feed flows'],
  farmGate:['全场氮磷钾收支','Whole-farm N, P and K balances'],
  soilLosses:['土壤氮磷钾收支残差','Soil N, P and K budget residuals'],
  carbonGate:['全场元素碳收支','Whole-farm elemental carbon balance'],
  carbonSoil:['作物、粪肥与土壤碳流向','Crop, manure and soil carbon transfers']
};
const definitions={
  ImportedKg:['购入实物','Product purchased','kg product/year'],ImportedDM:['干物质','Dry matter','kg DM/year'],
  N:['氮','N','kg N/year'],P:['磷元素','Elemental P','kg P/year'],K:['钾元素','Elemental K','kg K/year'],
  OM:['有机质','Organic matter','kg OM/year']
};
const beddingNames={
 DM:['干物质','Dry matter'],OM:['有机质','Organic matter'],C:['碳','Carbon'],
 N:['氮','Nitrogen'],P:['磷','Phosphorus'],K:['钾','Potassium']
};
const beddingTables=['ROT','RCR','CRP','PRD'];
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
function beddingLedger(d){
 const {ROT,RCR,CRP,PRD}=d.tables;
 if(![ROT,RCR,CRP,PRD].every(Array.isArray)||d.runtimeOptions?.networkMetrics!=='None')return null;
 const positive=new Set(RCR.filter(r=>r.Area>0).map(r=>r.CrpID)), productCrops=new Set(PRD.map(p=>p.CrpID));
 return {schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
  tableCounts:Object.fromEntries(beddingTables.map(k=>[k,d.tables[k].length])),
  nonProductActivityIds:CRP.filter(r=>positive.has(r.CrpID)&&!productCrops.has(r.CrpID)).map(r=>r.CrpID),
  unallocatedFullSelfSupplyProductIds:PRD.filter(p=>p.FullSelfSupply===true&&uses.every(k=>p[k]===0)).map(p=>p.PrdID)};
}
const soilNames={
  CropResidues:['根茬有效有机质输入','Root and stubble effective OM input'],
  SomBreakdown:['原土有机质降解量','Existing soil OM decomposition'],
  FixationN:['共生固氮量','Gross symbiotic N fixation'],
  FixationNetN:['扣除该途径排放的固氮量','Fixed N after this emission path'],
  FixationN2O:['共生固氮途径 N₂O','N₂O from symbiotic fixation'],
  FixationCO2eq:['共生固氮途径历史 CO₂ 当量','Historical CO₂e from fixation'],
  DepositionN:['外源大气氮沉降量','Gross atmospheric N deposition'],
  DepositionNetN:['扣除该途径排放的沉降氮','Deposited N after this emission path'],
  DepositionN2O:['氮沉降途径 N₂O','N₂O from atmospheric deposition'],
  DepositionCO2eq:['氮沉降途径历史 CO₂ 当量','Historical CO₂e from deposition']
};
const reasons={
  'carbon-fertilizer-zero-dm':['有购入量的肥料干物率为零。','Purchased fertilizer has zero dry matter.'],
  'carbon-fertilizer-no-records':['未提供肥料购入记录。','No fertilizer purchase records supplied.'],
  'carbon-fertilizer-composition':['缺少有效的肥料干物率或有机质含量。','A fertilizer dry matter or organic matter percentage is missing or invalid.'],
  'carbon-erosion-unconfirmed':['未确认侵蚀单位。','Erosion units have not been confirmed.'],
  'carbon-erosion-input':['缺少有效的侵蚀深度或土壤有机质含量。','Erosion depth or soil organic matter is missing or invalid.'],
  'carbon-zero-denominator':['输入为零，不计算比例。','No ratio when inputs are zero.'],
  'carbon-livestock':['未核定畜群的摄入、排泄或产品量。','Livestock intake, excreta or product amounts are incomplete.'],
  'carbon-cycle-livestock':['未核定饲料或畜产品碳量。','Feed or livestock-product carbon is unconfirmed.'],
  'carbon-cycle-crops':['未核定作物产品碳量和去向。','Crop-product carbon or destinations are unconfirmed.'],
  'carbon-cycle-field-om-review':['请核对土壤有机质和田间腐殖化系数。','Confirm soil organic matter and field humification coefficients.'],
  'carbon-cycle-soil-decay':['未核定土壤有机质降解所需参数。','Inputs for soil organic matter decay are incomplete.'],
  'carbon-cycle-manure-humification':['缺少适用的粪肥田间腐殖化系数。','A supported manure humification coefficient is missing.'],
  'carbon-cycle-fertilizer-humification':['缺少适用的购入肥料田间腐殖化系数。','A supported purchased-fertilizer humification coefficient is missing.'],
  'carbon-component':['分项资料不完整。','The component ledger is incomplete.'],
  'carbon-arithmetic':['数值超出可核算范围。','The result is outside the accounting range.'],
 'bedding-rate':['请核对各畜群的每头每日垫料配给量，零配给填 0。','Check the daily bedding allowance for each animal group. Enter zero for none.'],
 'bedding-count':['请核对畜群头数、体重和后备畜数量。','Check head counts, live weights and replacement animals.'],
 'bedding-off-farm':['仅限全年在场的畜群。','Only on-farm herds are supported.'],
 'bedding-allocation':['完全自给产品有垫料权重，但缺少对应产量。','A bedding weight has no corresponding harvest.'],
 'bedding-herd':['请核对整场台账、畜群及后备畜记录。','Check the full farm, herd and replacement records.'],
 'bedding-no-demand':['全年需求为零，不计算百分比。','Annual demand is zero; no percentage is defined.'],
 'ratio-crop-deficit':['扣除外购后的作物输出为负。','Crop output net of purchases is negative.'],
 'ratio-zero-input':['输入量为零，不计算百分比。','No percentage for zero input.'],
 'ratio-herd':['畜产品用途或饲养收支未核定。','Animal product uses or the feed balance are unresolved.'],
 'loss-zero-dm':['购肥量为正，干物率填零。','A positive fertilizer purchase has zero dry matter.'],
 'loss-field-fertilizer':['暂不核算已指定逐田块施肥的记录。','Field-specific fertilizer allocations are outside scope.'],
 'loss-purchase':['购肥量、干物率或养分含量未核定。','Purchases, dry matter or nutrient concentrations unresolved.'],
 'loss-excretion':['畜群排出的该元素未核定。','Herd excretion of this element is unresolved.'],
 'loss-digester':['发酵设定超出已核对范围。','Digester settings are outside the checked scope.'],
 'loss-fertilizer-n':['购肥的矿质氮比例或施用损失未核定。','Mineral N share or fertilizer application loss unresolved.'],
 'loss-pools':['粪肥池、消化率或氮损失数据不全或超出范围。','Manure pools, digestibility or N losses are unresolved or outside scope.'],
 'loss-uptake':['作物净吸收缺失或为负。','Net crop uptake is missing or negative.'],
 'loss-direct':['沉降、固氮、还土或侵蚀未核定。','Deposition, fixation, crop returns or erosion unresolved.'],
 'loss-reconciliation':['无法核对全场收支或粪肥流向。','Farm or manure accounting could not be reconciled.'],
 'gate-zero-DM':['购入量为正而干物率填零。','A positive fertilizer purchase has zero dry matter.'],
 'gate-no-purchases':['无购入台账。','Fertilizer purchase ledger missing.'],
 'gate-zero-denominator':['输入为零。','Zero inputs.'],
 'gate-animal-ledger':['请核对饲料摄入和畜产品养分。','Check nutrient intake and animal products.'],
 'gate-component-unavailable':['相应流向缺少可靠的数量或养分含量。','Required transfer or composition is unresolved.'],
 'transfer-confirm-dmd':['未核准饲料能量单位或记录。','Feed energy units or entries not confirmed.'],
 'transfer-no-dmd-profile':['自动消化率口径或返饲产品不在已核对范围。','Unsupported automatic digestibility or re-fed product.'],
 'transfer-home-shortage':['同一畜产品饲喂与家庭自用合计超过自产量，缺口无法可靠分配。','Feed and household claims exceed supply for the same animal product. Allocation of the shortage is unresolved.'],
 'transfer-negative-residual':['畜产品中该元素多于饲料摄入量，请核对产量或饲料台账。','Animal product content exceeds recorded feed intake. Check production and feed inputs.'],
 'transfer-missing-composition':['缺少本项所需的灰分或元素含量。','An ash or elemental concentration is missing.'],
 'incomplete-direct-component':['该分项所需的数量、含量或因子缺失或无效。','A required quantity, concentration or factor is missing or invalid.'],
 'product-amount-or-unit-unconfirmed':['数量或质量、体积单位尚未核准。','Quantity or its mass/volume unit is unconfirmed.'],
 'one-or-more-product-concentrations-unconfirmed':['至少一项有效成分浓度、数量或单位未核准。','A quantity, concentration or concentration unit is unconfirmed.'],
 'active-ingredient-total-unavailable':['有效成分总量未核定。','The total active-ingredient mass is unavailable.'],
 'unknown-or-zero-whole-farm-area':['全场面积缺失或未核准。','Whole-farm area is missing or unconfirmed.'],
 'pesticide-area-mismatch':['填报的全场面积与面积台账不一致。','Declared farm area differs from the area ledger.'],
 'unconfirmed-source-currency':['原币标签没有核准。','Source currency label is unconfirmed.'],
 'one-or-more-quantity-or-price-units-unconfirmed':['至少一项价格、数量或计价单位未核准。','At least one price, amount or unit is unconfirmed.'],
 'unknown-amount-concentration-or-unit':['数量或浓度单位未核准。','Quantity or concentration units were not confirmed.'],
 'unknown-amount-price-or-currency':['价格、计价单位或原币未核准。','Price, price basis or source currency was not confirmed.'],
 'missing-or-invalid-FRT':['缺少有效 FRT 表。','There is no valid FRT table.'],
 'no-records':['FRT 为空表；未记载并非实测零。','No FRT records; not observed zero.'],
 'invalid-or-unknown-area':['全场面积未核准。','Whole-farm area not verified.'],
 'invalid-farm-or-area-ledger':['轮作面积台账缺失或无效。','Invalid or incomplete area ledger.'],
 'whole-farm-area-mismatch':['填报面积与轮作台账不一致。','Declared area differs from the rotation ledger.'],
 'zero-DM':['有正购入量但干物率填零，成分待核。','Positive purchase with zero DM; composition unresolved.'],
 'OM-unconfirmed':['尚未确认土壤及根茬指标的单位和口径。','Soil and effective OM units unconfirmed.'],
 'N-unconfirmed':['固氮或沉降的氮输入单位未确认。','Fixation or deposition N input units unconfirmed.'],
 'EF-unconfirmed':['尚未确认因子是总氮排为 N₂O–N 的比例。','Factor not confirmed as a fraction of gross N emitted as N₂O–N.'],
 'invalid-texture-wet-period-or-temperature':['湿润期均温、天数或质地因子缺失或无效。','Missing or invalid moist-period temperature, days or texture factor.'],
 'invalid-depth-density-or-active-OM':['土层厚度、容重或活性有机质缺失或无效。','Missing or invalid depth, density or active organic matter.'],
 'invalid-crop-EOM':['作物有效有机质输入缺失或无效。','Missing or invalid crop effective OM.'],
 'carbon-root-input':['缺少有效根茬有机质量。','Effective crop residue organic matter is missing or invalid.'],
 'carbon-soil-correction':['请核对土壤质地、湿润期天数和均温。','Check soil texture, moist-period days and mean temperature.'],
 'carbon-retention-input':['有直接还田但缺少有效腐殖化系数，或保留比例超出范围。','Direct return has no valid humification coefficient, or retention falls outside scope.'],
 'carbon-crop-zero-dm':['作物有鲜产量但干物率填零。','Fresh crop yield is positive, but dry matter is zero.'],
 'carbon-purchase-unconfirmed':['未确认肥料购入量和成分。','Fertilizer purchases and composition have not been confirmed.'],
 'carbon-field-fertilizer':['涉及逐田块施肥，本项不计算粪肥合计及后续差额。','Field-specific fertilizer entries block the combined manure transfer and downstream totals.'],
 'carbon-manure-unconfirmed':['未确认全部粪肥与发酵条件。','Manure and digestion conditions have not been fully confirmed.'],
 'carbon-manure-source':['粪肥、饲料或发酵路径超出本项范围。','Manure, feed or digestion inputs are outside this calculation.'],
 'invalid-degradation-rate':['土壤降解率缺失或无效。','Missing or invalid soil OM degradation rate.']
};
function reason(code){
 if(Object.hasOwn(reasons,code))return reasons[code];
 if(/^missing-or-invalid-(Fixation|Deposition)-(N|EF)$/.test(code||''))return ['氮输入或排放因子缺失或无效。','Missing or invalid N input or emission factor.'];
 return ['分项输入缺失、无效或超出范围。','Component input is missing, invalid or out of range.'];
}
const pesticideOptions={
  quantity:[['kg','千克','kg'],['L','升','L']],
  concentration:[['g/kg','克/千克','g/kg'],['g/L','克/升','g/L']],
  price:[['currency/kg','原币/千克','source currency/kg'],['currency/L','原币/升','source currency/L'],
    ['currency/tonne','原币/公吨（不计算费用）','source currency/tonne (cost withheld)']]
};
function pesticideSpecification(d) {
  const {PST,CPR,ECN}=d.tables||{};
  if(d.runtimeOptions?.networkMetrics!=='None')return {blocked:'pesticide-input'};
  if(!Array.isArray(PST)||!Array.isArray(CPR))return {blocked:'pesticide-input'};
  if(CPR.length)return {blocked:'pesticide-crop-links'};
  if(PST.length>250)return {blocked:'row-limit'};
  const currency=ECN?.[0]?.Currenc;
  const fields=[checkbox('pst-no-cpr','我确认同一个农场和模拟年内，PST 覆盖全场购入且 CPR 无逐作物分配记录。',
    'I confirm that PST covers one farm and one model year and that no crop-level CPR allocation records apply.',true)];
  if(!PST.length)fields.push(checkbox('pst-empty','我已核对本年度没有农药购入，空表不是漏报。',
    'I checked that the empty table means no pesticide purchases for this year, not missing records.',true));
  fields.push(areaField(false));
  if(typeof currency==='string'&&currency.trim()&&currency.length<=100)
    fields.push({key:'pst-currency',text:true,label:['原币标签（填入以确认）: '+currency,'Source currency label (type to confirm): '+currency]});
  const value=x=>Number.isFinite(x)?' ['+x+']':'';
  for(const row of PST) {
    const name=(row.Name||'PST')+' #'+row.PstID;
    fields.push(
      {key:'pst-quantity-'+row.PstID,options:pesticideOptions.quantity,label:[
        name+' 数量单位'+value(row.Amount),name+' amount unit'+value(row.Amount)]},
      {key:'pst-concentration-'+row.PstID,options:pesticideOptions.concentration,label:[
        name+' 有效成分浓度单位'+value(row.ActiveIngredients),name+' active-ingredient concentration unit'+value(row.ActiveIngredients)]},
      {key:'pst-price-'+row.PstID,options:pesticideOptions.price,label:[
        name+' 单价口径'+value(row.Price),name+' price unit'+value(row.Price)]});
  }
  return {fields};
}
function npkLedger(d){
 const crops=beddingLedger(d),{FRM,ENV}=d.tables;
 if(!crops||!Array.isArray(FRM)||FRM.length!==1||!Array.isArray(ENV)||ENV.length!==1)return null;
 return {tableCounts:{FRM:FRM.length,ENV:ENV.length,...crops.tableCounts},
  nonProductActivityIds:crops.nonProductActivityIds,unallocatedSelfSupplyIds:crops.unallocatedFullSelfSupplyProductIds};
}
function npkSpecification(d){
 const ledger=npkLedger(d);
 if(!ledger)return {blocked:'npk-input'};
 const {tableCounts,nonProductActivityIds:non,unallocatedSelfSupplyIds:free}=ledger;
 if(non.length+free.length>250)return {blocked:'bedding-row-limit'};
 const counts=Object.entries(tableCounts).map(([k,n])=>k+' '+n).join(' · ');
 return {fields:[
  checkbox('npk-ledger','核对同一农场、同一年的完整记录：'+counts+'。','Confirm complete records for one farm and year: '+counts+'.',true),
  checkbox('npk-soil','沉降、固氮用 kg 元素/ha/年；排放因子为 N₂O–N 占总氮的比例（0–1）。侵蚀厚度用 mm/年，按每公顷每毫米 13,000 kg 土折算，元素含量为土重百分数。',
   'Deposition and fixation in kg of element/ha/year; N₂O–N factors as fractions of N (0–1). Erosion in mm/year at 13,000 kg soil/ha/mm, with elements as a percentage of soil mass.',true),
  checkbox('npk-crop','面积用 ha，鲜产量用 kg/ha/年，干物率按鲜重百分数，氮、磷、钾按干重百分数。普通用途用 kg 干物质/年，完全自给用途按权重。',
   'Area in ha, fresh yield in kg/ha/year, dry matter as a percentage of fresh mass and elemental N/P/K as percentages of dry matter. Ordinary uses in kg DM/year; full self-supply uses as weights.',true),
  ...non.map(id=>checkbox('npk-crop-'+id,'确认作物 #'+id+' 占地但无产品。','Confirm crop #'+id+' occupies land but has no product.',true)),
  ...free.map(id=>checkbox('npk-product-'+id,'确认完全自给产品 #'+id+' 未分配去向。','Confirm full self-supply product #'+id+' has no assigned use.',true)),
  areaField(true)
 ]};
}

const animalPaths=['ROT','RCR','CRP','PRD','ANM','APR','ARR'];
function animalSpecification(d){
 const ledger=beddingLedger(d);
 if(!ledger||!Object.keys(TABLES).every(k=>Array.isArray(d.tables[k]))||Object.keys(d.tables).length!==24||
    !d.tables.APR.length||!d.tables.PRD.length)return {blocked:'transfer-input'};
 const non=ledger.nonProductActivityIds,free=ledger.unallocatedFullSelfSupplyProductIds;
 if(non.length+free.length>250)return {blocked:'bedding-row-limit'};
 const profile=digestionProfile(d.tables),extra=[];
 if(profile&&profile.zeros.length+profile.blanks.length+non.length+free.length<=250){
  extra.push(checkbox('animal-dmd','另算粪尿干物质、有机质与碳：已核实饲料能量口径为 '+profile.basis+'。返饲自产奶按原版计入全部奶干物质。',
   'Also estimate excreta dry matter, organic matter and C: feed basis checked as '+profile.basis+'. Re-fed milk enters at its full dry weight.'));
  for(const id of profile.blanks)extra.push(checkbox('animal-system-'+id,'作物产品 #'+id+' 的饲料标识为空，已核实按本场能量单位输入。',
   'I verified that crop product #'+id+' with no feed label uses the farm energy unit.'));
  for(const id of profile.zeros)extra.push(checkbox('animal-zero-'+id,'作物产品 #'+id+' 的能量输入确为零。',
   'I verified that crop product #'+id+' has a literal zero energy input.'));
 }
 const counts=animalPaths.map(k=>k+' '+d.tables[k].length).join(' · ');
 return {fields:[
  checkbox('animal-ledgers','同一农场、同一年，保留全部 24 张表及空表。核对记录：'+counts+'。',
    'All 24 tables, including empty tables, cover one farm and year. Check row counts: '+counts+'.',true),
  checkbox('animal-fresh','畜产品用 kg 鲜重/头/天，按 365 天计；饲喂、自用为 kg 鲜重/年。可用比例和非放牧期分配比例取 0–1，屠宰率取百分数。',
    'Animal product output in kg fresh/head/day over 365 days. Feed and home use in kg fresh/year. Marketable and non-grazing fractions 0–1, carcass in percent.',true),
  checkbox('animal-feed','作物鲜产量用 kg/ha/年，普通用途用 kg 干物质/年，完全自给使用相对权重。饲料损耗为饲喂前干物质的百分数。',
    'Fresh crop yield in kg/ha/year. Fixed allocations in kg DM/year, full self-supply as relative weights. Feed loss as a percentage of crop feed DM before intake.',true),
  checkbox('animal-composition','干物率按鲜重百分数；灰分和元素氮、磷、钾按干重百分数；碳按有机质的 50% 折算。',
    'Dry matter as percent of fresh mass; ash and elemental N/P/K as percent of dry matter. Carbon is half of organic matter.',true),
  ...non.map(id=>checkbox('animal-crop-'+id,'确认作物 #'+id+' 占地但无产品。','Confirm crop #'+id+' occupies land but has no product.',true)),
  ...free.map(id=>checkbox('animal-product-'+id,'确认完全自给产品 #'+id+' 未分配去向。','Confirm full self-supply product #'+id+' has no assigned use.',true)),
  ...extra,areaField(true)
 ]};
}
function animalFlows(d,areaHa,claims){
 if(areaHa===null)throw fault('area');
 const ledger=beddingLedger(d);
 let r;
 try{
  const profile=digestionProfile(d.tables);
  const digestion=profile&&yes(claims,'animal-dmd')?{basis:profile.basis,confirmed:true,
   blankIds:profile.blanks.filter(id=>yes(claims,'animal-system-'+id)),
   zeroIds:profile.zeros.filter(id=>yes(claims,'animal-zero-'+id))}:null;
  r=evaluateAnimalProductFlows(d,{digestion,schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',areaHa,
   units:{...ANIMAL_FLOW_UNITS},tableCounts:Object.fromEntries(Object.keys(TABLES).map(k=>[k,d.tables[k].length])),
   nonProductActivityIds:ledger.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds});
 }catch(e){throw fault(['transfer-area','transfer-feed-shortage','transfer-DM'].includes(e.code)?e.code:'transfer-input');}
 if(r.scope!==ANIMAL_FLOW_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||
   r.farmId!==d.farmId||r.metrics.length!==2*ANIMAL_FLOW_KEYS.length)throw fault('scope');
 const map=new Map(r.metrics.map(x=>[x.key,x]));
 const rows=ANIMAL_FLOW_KEYS.map(key=>{
  const [group,element]=key.split('.'),names=ANIMAL_FLOW_NAMES[group];
  return {id:'animal-'+key,group,groupLabel:names,elementLabel:beddingNames[element],label:names.map((v,i)=>v+' · '+beddingNames[element][i]),cells:[annual,intensity].map((label,i)=>{
   const x=map.get(key+(i?'PerHa':'')),unit='kg '+element+(i?'/ha/year':'/year');
   if(x?.unit!==unit||(x.status==='finite'?!Number.isFinite(x.value):x.status!=='unavailable'||x.value!==null||!x.reason))throw fault('scope');
   return cell(label,x.value,unit,x.reason);
  })};
 });
 return {method:['畜产品、饲料与粪尿养分','Animal products, feed and excreted nutrients'],rows,notes:[
   ['畜产品先按品种核算自用、调入或余量，不能用一种产品的结余弥补另一种产品的缺口。','Uses and surpluses are calculated per product. A surplus of one product cannot cover a shortage of another.'],
   ['饲料总量包括扣除损耗的作物饲料和畜产品饲料。粪尿中的氮、磷、钾按饲料摄入量减去可用畜产品所含元素量计算，未加垫料，未扣后续损失。','Total feed combines net crop feed and animal products. Excreted N, P and K equal intake less the elements in marketable animal products, before bedding and later losses.']
 ]};
}

const gateNutrients=['N','P','K'];
function gateSpec(d){
 const check=animalSpecification(d),{HHD,HMR,ANM,MAN,FRT,CMR,ENV}=d.tables;
 if(check.blocked)return check;
 if(HHD.length!==1||HMR.length!==1||HMR[0]._Number!==1||!ANM.length||!MAN.length||CMR.length||ENV.length!==1)
  return {blocked:'gate-input'};
 const core=check.fields.filter(f=>f.required&&f.key!=='area');
 const dormant=ANM.filter(v=>v.Whereabouts==='0|0|0|0');
 if(dormant.length+FRT.length+core.length>250)return {blocked:'row-limit'};
 const limits=Array.isArray(d.optimization?.indicators)&&d.optimization.indicators.some(x=>
   x?.Constrain===true&&x.EntityType==='sNPK'&&x.ObjName==='NutrientFlow.Balance'&&gateNutrients.includes(x.Variable));
 return {fields:[
  ...core.map(f=>({...f,key:f.key.replace('animal-','gate-')})),
  checkbox('gate-transfers','已核对全年的购入和外供，无台账外交易、库存变化或额外能源外供。',
   'All farm imports and exports are recorded, with no inventory changes or additional energy transfers.',true),
  checkbox('gate-household','家庭消费后，氮、磷、钾按全量离场计算，不计留存或回收还田。',
   'All N, P and K in household food leave the farm after use, with no retention or recycling.',true),
  checkbox('gate-manure','已核实畜群全年在场，粪肥不外运、不作燃料。活动时间依次为舍内、放牧、院内和场外年小时数。',
   'All livestock remain on site. No manure leaves the farm or enters fuel production. Annual hours: stable, pasture, yard, off-farm.',true),
  checkbox('gate-nitrogen','沉降、固氮以 kg 元素/ha/年计；排放因子为 N₂O–N 占总氮的比例（0–1）。',
   'Deposition and fixation in kg of element/ha/year; N₂O–N factors are fractions of gross N (0–1).',true),
  ...FRT.map(row=>checkbox('gate-purchase-'+row.FrtID,'肥料 #'+row.FrtID+' 填全年购入实物量（kg），不使用作物施入量。',
   'Fertilizer #'+row.FrtID+' is the annual purchase in kg of product, not the amount applied.',true)),
  ...dormant.map(row=>checkbox('gate-inactive-'+row.AnmID,'畜群 #'+row.AnmID+' 全年未饲养，无产出、返饲或自用。',
   'Herd #'+row.AnmID+' was inactive all year, with no output, refeeding or household use.',true)),
  ...(limits?[checkbox('gate-limits','另核对项目中的养分收支上下限：已确认按每公顷每年元素质量（kg）设定。',
   'Also check saved nutrient balance limits. The limits have been verified as kg of element per hectare per year.')]:[]),
  areaField(true)
 ]};
}
const gateTraceLabels={
 ImportCrops:['作物产品调入','Crop product inputs'],
 AnimalProductImportToHousehold:['家庭所需的外购畜产品','Animal products purchased for home use'],
 ImportManure:['购入肥料','Fertilizer purchases'],
 Deposition:['沉降','Deposition'],Fixation:['共生固氮','Symbiotic fixation'],NonSymbFixation:['非共生固氮','Non-symbiotic fixation'],
 CropProductsToHousehold:['家庭食用的作物产品','Crop products used by household'],
 AnimalProductsToHousehold:['家庭食用的自产畜产品','Own animal products used by household'],
 ExportCropProducts:['可外供作物产品','Crop product surplus'],
 ExportAnimalProducts:['可外供畜产品','Animal product surplus'],ExportHouseholdManure:['家庭消费后外排','Outflow after household use']
};
function gateReport(d,areaHa,claims){
 if(areaHa===null)throw fault('area');
 const ledger=beddingLedger(d),checkSavedLimits=yes(claims,'gate-limits');
 let r;
 try{
  r=evaluateFarmGateNpk(d,{schema:FARM_GATE_SCHEMA,coverage:FARM_GATE_SCOPE,units:{...FARM_GATE_UNITS},
   assumptions:{...FARM_GATE_ASSUMPTIONS},areaHa,checkSavedLimits,limitUnits:checkSavedLimits?'elemental-kg-per-ha-per-year':null,
   tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
   dormantHerdIds:d.tables.ANM.filter(v=>yes(claims,'gate-inactive-'+v.AnmID)).map(v=>v.AnmID),
   nonProductActivityIds:ledger.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds});
 }catch(err){
  const c=err.code||'';
  if(c==='transfer-area')throw fault(c);
  if(c.startsWith('gate-manure')||c.startsWith('gate-animal-')||c==='gate-inactive-herd')throw fault('gate-animals');
  if(c==='gate-crop-fuel'||c==='gate-external-ledger')throw fault('gate-paths');
  if(c==='transfer-feed-shortage'||c==='transfer-DM')throw fault(c);
  throw fault('gate-input');
 }
 if(r.scope!==FARM_GATE_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||
   r.farmId!==d.farmId||r.metrics.length!==24||r.efficiency.length!==3||r.trace.length!==3)throw fault('scope');
 const map=new Map(r.metrics.map(m=>[m.key,m]));
 const rows=gateNutrients.flatMap(e=>FARM_GATE_ROWS.map(([key,zh,en])=>{
  const id=key+'.'+e;
  return {id:'gate-'+id,group:e,label:[zh,en],cells:[annual,intensity].map((label,i)=>{
   const m=map.get(id+(i?'PerHa':'')),unit='kg '+e+(i?'/ha/year':'/year');
   if(m?.unit!==unit||(m.status==='finite'?!Number.isFinite(m.value):m.status!=='unavailable'||m.value!==null||!m.reason))
    throw fault('scope');
   return cell(label,m.value,unit,m.reason);
  })};
 }));
 const groups=gateNutrients.map(e=>{
  const {inputs,outputs,home}=r.trace.find(t=>t.element===e);
  const ratio=r.efficiency.find(x=>x.element===e);
  const traces=[['inputs',['输入来源','Inputs'],inputs],['outputs',['输出去向','Outputs'],outputs],
   ['home',['家庭消费构成','Household uses'],home]].map(([key,label,object])=>({key,label,
    items:Object.entries(object).map(([k,v])=>cell(gateTraceLabels[k],v,'kg '+e+'/year',
     k==='ImportManure'?map.get('Inputs.'+e).reason:'gate-component-unavailable'))}));
  return {element:e,name:beddingNames[e],traces,
   bounds:r.bounds.find(b=>b.key==='sNPK:NutrientFlow.Balance:'+e)||null,
   ratio:cell(['输出占输入比例','Output as a share of input'],ratio.value,ratio.unit,ratio.reason)};
 });
 return {method:['全场养分收支','Whole-farm nutrient balance'],rows,groups,notes:[
  ['收支差额为全场输入减输出。作物、饲料和自产粪肥在场内转移时不重复计入。','The balance is farm inputs minus outputs. Internal transfers of crops, feed and own manure are excluded.'],
  ['家庭外购的畜产品计入输入；家庭消费的氮、磷、钾按全量外排列入输出。','Purchased animal products for the household enter as inputs. All N, P and K used by the household leave as outputs.'],
  ['收支差额不代表土壤流失量。','Farm balances do not measure soil losses.']
 ]};
}

function carbonSpec(d){
 const gate=gateSpec(d);
 if(gate.blocked)return gate;
 const scope=gate.fields.filter(f=>!['gate-limits','gate-nitrogen','gate-household'].includes(f.key))
  .map(f=>({...f,key:f.key.replace(/^gate-/,'carbon-')}));
 const additional=animalSpecification(d).fields.filter(f=>!f.required)
  .map(f=>({...f,key:f.key.replace(/^animal-/,'carbon-')}));
 return {fields:[
  ...scope,
  checkbox('carbon-household','家庭消费的碳按原版分为呼吸项和消费后外排，不留存、不还田。',
   'Use the original split between household respiration and post-consumption exports, with no retention or recycling.',true),
  checkbox('carbon-erosion','另核侵蚀碳：侵蚀深度按 mm/年，土壤有机质含量按质量百分数。',
   'Also calculate erosion carbon: annual erosion depth in mm and soil organic matter as a mass percentage.'),
  ...additional
 ]};
}
const carbonTraceGroups=[
 ['inputs',['输入来源','Inputs']],
 ['outputs',['输出去向','Outputs']],
 ['home',['家庭消费与外排','Household use and outflows']],
 ['other',['另列的畜群和侵蚀碳项','Livestock and erosion terms shown separately']]
];
function carbonReport(d,areaHa,claims){
 if(areaHa===null)throw fault('area');
 const ledger=beddingLedger(d),p=digestionProfile(d.tables);
 const digestion=p&&yes(claims,'carbon-dmd')?{basis:p.basis,confirmed:true,
   blankIds:p.blanks.filter(id=>yes(claims,'carbon-system-'+id)),zeroIds:p.zeros.filter(id=>yes(claims,'carbon-zero-'+id))}:null;
 let r;
 try{
  r=evaluateAnnualCarbonGate(d,{schema:CARBON_GATE_SCHEMA,coverage:CARBON_GATE_SCOPE,
   units:{...CARBON_GATE_UNITS},assumptions:CARBON_GATE_ASSUMPTIONS,farmId:d.farmId,areaHa,digestion,
   erosionReviewed:yes(claims,'carbon-erosion'),
   tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
   dormantHerdIds:d.tables.ANM.filter(x=>yes(claims,'carbon-inactive-'+x.AnmID)).map(x=>x.AnmID),
   nonProductActivityIds:ledger.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds});
 }catch(err){
  const k=err.code||'';
  if(['transfer-area','transfer-feed-shortage','transfer-DM','gate-crop-fuel','gate-external-ledger'].includes(k))
   throw fault(k.startsWith('gate-')?'gate-paths':k);
  if(k.startsWith('gate-manure')||k.startsWith('gate-animal-')||k==='gate-inactive-herd')throw fault('gate-animals');
  throw fault('carbon-input');
 }
 if(r.scope!==CARBON_GATE_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||
    r.farmId!==d.farmId||r.metrics.length!==CARBON_GATE_ROWS.length*2-1)throw fault('scope');
 const map=new Map(r.metrics.map(m=>[m.key,m]));
 const fmt=(k,zh,en,ha=false,isRatio=false)=>{
  const m=map.get(k+(ha?'PerHa':'')),unit=isRatio?'%':ha?'kg C/ha/year':'kg C/year';
  if(m?.unit!==unit||(m.status==='finite'?!Number.isFinite(m.value):m.status!=='unavailable'||m.value!==null||!m.reason))
   throw fault('scope');
  return cell(zh&&en?[zh,en]:ha?intensity:annual,m.value,m.unit,m.reason);
 };
 const rows=CARBON_GATE_ROWS.filter(([,group])=>group==='balance').map(([key,group,zh,en])=>({
  id:'carbon-'+key,group:'C',label:[zh,en],cells:[fmt(key),fmt(key,null,null,true)]
 }));
 const traces=carbonTraceGroups.map(([key,label])=>({key,label,items:CARBON_GATE_ROWS.filter(([,group])=>group===key)
  .map(([item,group,zh,en])=>fmt(item,zh,en))}));
 return {method:['年度元素碳收支','Annual elemental carbon balance'],rows,
  groups:[{element:'C',name:['碳元素','Elemental carbon'],traces,bounds:null,
   ratio:fmt('FarmEfficiency','输出占输入比例','Output as a share of input',false,true)}],notes:[
    ['收支差额为已列输入减输出，可为负。此口径不将作物从空气吸收的碳计入输入。','The balance is the listed inputs minus outputs and can be negative. It does not credit carbon taken up from the air by crops.'],
    ['家庭外购畜产品只记一次输入。原版把家庭使用的碳分为 80% 呼吸项及 20% 消费后外排；总输出只纳入后者。','Count purchased household animal products once as an input. The original calculation assigns 80% of household carbon to respiration and 20% to post-consumption exports. Only the latter enters total outputs.'],
    ['畜群呼吸和侵蚀另列，不加进输出合计。这里用 kg C，未换算为 CO₂ 当量。','Livestock respiration and erosion are shown separately; neither is added to total outputs. Values are kg of C, not CO₂ equivalent.']
   ]};
}

function carbonSoilReview(d){
 const spec=animalSpecification(d);
 if(spec.blocked)return spec;
 if(!d.tables.ANM.length||d.tables.ENV.length!==1||d.tables.FRM.length!==1)return {blocked:'transfer-input'};
 const dormant=d.tables.ANM.filter(x=>x.Whereabouts==='0|0|0|0').map(x=>x.AnmID);
 const zero=d.tables.ANM.filter(x=>x.Weight===0).map(x=>x.AnmID);
 const blank=d.tables.ANM.filter(x=>x.FeedEvaluationSystem==='').map(x=>x.AnmID);
 if(spec.fields.length+dormant.length+zero.length+blank.length>250)return {blocked:'row-limit'};
 const extra=[
  ...dormant.map(id=>checkbox('cs-inactive-'+id,'确认畜群 #'+id+' 全年未饲养。','Confirm herd #'+id+' was inactive all year.')),
  ...zero.map(id=>checkbox('cs-weight-'+id,'确认畜群 #'+id+' 活重为零。','Confirm herd #'+id+' has zero live weight.')),
  ...blank.map(id=>checkbox('cs-site-system-'+id,'确认畜群 #'+id+' 沿用本场饲料单位。','Confirm herd #'+id+' uses the farm feed basis.'))
 ];
 const fromAnimal=spec.fields.map(f=>f.key==='area'?f:({...f,key:f.key.replace('animal-','cs-'),
   required:f.key==='animal-fresh'?false:f.required}));
 return {fields:[...fromAnimal,
  checkbox('cs-retention','根茬有效有机质按 kg/公顷/年，直接还田腐殖化系数按 0–1；核对质地、湿润期天数和均温。',
   'Root and stubble effective OM is in kg/ha/year; direct return humification is a 0–1 fraction. Check soil texture, moist-period days and mean temperature.',true),
  checkbox('cs-site-hours','核对全年及放牧期采食量、畜群全年所在地、各粪池分配比例和垫料去向。',
   'Check full-year and grazing-period feed intake, herd locations, manure pool shares and bedding allocation.'),
  checkbox('cs-manure-storage','粪肥全还田，不作燃料或发酵；贮存好氧占比和降解率按 0–1。',
   'All manure returns to soil, with no fuel or digestion routes. Oxic shares and storage loss rates use 0–1.'),
  checkbox('cs-digestion','只有作物进入发酵，消化残余全还田；没有家庭排泄物回收。',
   'Only crop products enter the digester, all digestate returns to soil, and household waste is not recovered.'),
  ...extra,
  checkbox('cs-fertilizer','核对肥料全年购入实物量（kg）、干物率和有机质干基百分数，不用逐田块施用量。',
   'Check annual purchases in kg of product, dry matter and organic matter percentages. Do not use field application doses.'),
  checkbox('cs-erosion','核对年侵蚀深度（mm）和土壤有机质含量（质量百分数）。',
   'Check annual erosion depth in mm and soil organic matter as a percentage by mass.'),
  checkbox('cs-om-field','核算碳固持项：确认表土深度、容重、活性有机质含量及降解率，以及粪肥和购肥的田间腐殖化系数。',
   'For carbon immobilization, confirm topsoil depth, bulk density, active organic matter and its decay rate, plus manure and fertilizer humification.')
 ]};
}
function carbonSoilAnimal(d,areaHa,claims,ledger){
 const p=digestionProfile(d.tables);
 if(!p||!['cs-fresh','cs-dmd',...p.blanks.map(id=>'cs-system-'+id),...p.zeros.map(id=>'cs-zero-'+id)].every(k=>yes(claims,k)))return null;
 return {schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,
  tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),areaHa,
  nonProductActivityIds:ledger.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds,
  digestion:{basis:p.basis,confirmed:true,blankIds:p.blanks,zeroIds:p.zeros}};
}
function carbonSoilSource(d,claims,ledger,animal){
 if(animal===null)return null;
 const keys=['cs-site-hours','cs-manure-storage','cs-digestion'];
 const t=d.tables, ids=(p)=>t.ANM.filter(p).map(x=>x.AnmID);
 const dormantHerdIds=ids(x=>x.Whereabouts==='0|0|0|0'),zeroWeightIds=ids(x=>x.Weight===0),blankSystemIds=ids(x=>x.FeedEvaluationSystem==='');
 keys.push(...dormantHerdIds.map(id=>'cs-inactive-'+id),...zeroWeightIds.map(id=>'cs-weight-'+id),...blankSystemIds.map(id=>'cs-site-system-'+id));
 if(!keys.every(k=>yes(claims,k)))return null;
 const manureRecipients=t.MAN.filter(x=>x.FractionBeddingMaterial===1);
 if(manureRecipients.length!==1)return null;
 let partition;
 try{partition=describeCropDigestate(d);}catch(e){if(e.code)return null;throw e;}
 const farmId=d.farmId,tableCounts=animal.tableCounts;
 return {dormantHerdIds,beforeTreatment:{schema:MANURE_DM_SCHEMA,farmId,units:MANURE_DM_UNIT,
  allToSoilReviewed:true,beddingAndFeedLossReviewed:true,beddingManureId:manureRecipients[0].ManID,
  intake:{schema:FEED_INTAKE_SCHEMA,units:FEED_INTAKE_UNITS,sourceComplete:true,periodsReviewed:true,tableCounts,
    certifiedNoProductCropIds:ledger.nonProductActivityIds},
  site:{schema:SITE_SCHEMA,units:SITE_UNITS,farmId,annualHoursReviewed:true,poolSharesReviewed:true,zeroWeightIds,blankSystemIds},
  animal},
  storage:{schema:MANURE_STORAGE_SCHEMA,farmId,storageReviewed:true,fieldReviewed:false,rateBasis:'fraction-for-whole-storage-period'},
  digestate:{schema:DIGESTATE_SCHEMA,farmId,assignment:'all-crop-digestate-to-soil',household:'no-household-return',productsReviewed:true,
   activeProducts:partition.activeProducts,fixedWithoutArea:partition.fixedWithoutArea,dormantWeights:partition.dormantWeights,
   noDegradation:partition.noDegradation}
 };
}
const carbonCycleLabels={
 AnimalEfficiency:[['畜产品碳 / 饲料碳','Animal-product carbon / feed carbon'],
  ['自产畜产品碳（返饲、自用和外供）','Own-product carbon for refeeding, household and export'],['饲料碳','Feed carbon']],
 ManureEfficiency:[['计入土壤碳 / 粪肥及转入物料碳','Credited soil carbon / manure and material inputs'],
  ['粪肥与购肥计入土壤的碳','Manure and purchased fertilizer carbon credited to soil'],['畜群排泄、作物转入和购肥碳','Excreta, crop-transfer and purchased fertilizer carbon']],
 SoilCropEfficiency:[['作物净产出碳 / 粪肥与购肥计入碳','Net crop output carbon / credited manure and fertilizer carbon'],
  ['作物外供、自用、饲喂、转入粪肥扣除购入的碳','Crop export, household, feed and manure transfers minus purchases'],
  ['粪肥与购肥计入土壤的碳','Manure and purchased fertilizer carbon credited to soil']]
};
function carbonSoilReport(d,areaHa,claims){
 if(areaHa===null)throw fault('area');
 const ledger=beddingLedger(d),farmId=d.farmId;
 const dormantHerdIds=d.tables.ANM.filter(x=>x.Whereabouts==='0|0|0|0'&&yes(claims,'cs-inactive-'+x.AnmID)).map(x=>x.AnmID);
 const animal=carbonSoilAnimal(d,areaHa,claims,ledger);
 let r;
 try{
  r=evaluateAnnualCarbonSoilAndCycling(d,{schema:CARBON_SOIL_SCHEMA,coverage:CARBON_SOIL_SCOPE,farmId,units:CARBON_SOIL_UNITS,
   crop:{schema:CARBON_CROP_SCHEMA,coverage:CARBON_CROP_SCOPE,farmId,areaHa,units:CARBON_SOIL_UNITS,retentionReviewed:yes(claims,'cs-retention'),
    tableCounts:ledger.tableCounts,nonProductActivityIds:ledger.nonProductActivityIds,
    unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds},
   manure:carbonSoilSource(d,claims,ledger,animal),purchaseReviewed:yes(claims,'cs-fertilizer'),erosionReviewed:yes(claims,'cs-erosion')},
   {schema:CARBON_CYCLING_SCHEMA,farmId,dormantHerdIds,animal,fieldOMReviewed:yes(claims,'cs-om-field')});
 }catch(err){const code=err.code;if(code==='carbon-crop-area')throw fault('transfer-area');
  if(code==='carbon-crop-fuel'||code==='carbon-crop-external-ledger')throw fault('gate-paths');
  if(code)throw fault('transfer-input');throw err;}
 if(r.scope!==CARBON_SOIL_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||r.farmId!==farmId||
     r.metrics.length!==12||r.components.length!==6)throw fault('scope');
 if(r.cycling.scope!==CARBON_CYCLING_SCOPE||r.cycling.ratios.length!==CARBON_CYCLING_RATIOS.length||r.cycling.immobilization.length!==2)throw fault('scope');
 const map=new Map([...r.metrics,...r.components,...r.cycling.immobilization].map(m=>[m.key,m]));
 const fmt=(key,label,ha=false)=>{
  const m=map.get(key+(ha?'PerHa':'')),unit=ha?'kg C/ha/year':'kg C/year';
  if(m?.unit!==unit||(m.status==='finite'?!Number.isFinite(m.value):m.status!=='unavailable'||m.value!==null||!m.reason))throw fault('scope');
  return cell(label,m.value,unit,m.reason);
 };
 const rows=CARBON_SOIL_ROWS.map(([k,zh,en])=>({id:'cs-'+k,group:'C',label:[zh,en],cells:[fmt(k,annual),fmt(k,intensity,true)]}));
 const traces=[{key:'contributions',label:['计入碳量','Carbon terms'],items:[
  fmt('OwnManure',['场内粪肥计入土壤的碳','Carbon credited from own manure']),fmt('ImportManure',['购入肥料碳','Carbon in purchased fertilizer']),
  fmt('Erosion',['侵蚀带走的碳','Carbon removed by erosion'])]}];
 const ratios=r.cycling.ratios.map((m,i)=>{
  if(m?.key!==CARBON_CYCLING_RATIOS[i]||m.unit!=='%'||m.flowUnit!==CARBON_SOIL_UNITS.annual||
   (m.status==='finite'?!(Number.isFinite(m.value)&&Number.isFinite(m.numerator)&&m.denominator>0):
   m.status!=='unavailable'||m.value!==null||!m.reason))throw fault('scope');
  const [label,num,den]=carbonCycleLabels[m.key];
  return {id:m.key,label,result:cell(label,m.value,m.unit,m.reason),
   parts:[cell(num,m.numerator,m.flowUnit,m.reason),cell(den,m.denominator,m.flowUnit,m.reason)]};
 });
 const cycling={ratios,immobilization:[fmt('Immobilization',annual),fmt('Immobilization',intensity,true)]};
 return {method:['年度作物、粪肥和土壤碳核算','Annual crop, manure and soil carbon ledger'],rows,cycling,
  groups:[{element:'C',name:['元素碳','Elemental carbon'],traces,bounds:null}],notes:[
   ['土壤碳残差＝根茬与直接还田留存碳＋粪肥与购肥计入碳－侵蚀碳。合计再加挥发碳。',
    'Soil carbon residual = retained roots and crop returns + credited manure and fertilizer − erosion. The total adds volatilized carbon.'],
   ['挥发项包括普通粪肥储存碳损失、作物发酵降解碳和消化残余田间碳损失，单位为元素碳。',
    'The volatilized term includes manure storage losses, degraded digester C and the digestate field term, in elemental carbon.']
  ]};
}

function lossSpec(d){
 const gate=gateSpec(d);
 if(gate.blocked)return gate;
 const {ANM,MAN}=d.tables;
 const recipients=MAN.filter(m=>m.FractionBeddingMaterial===1);
 if(recipients.length!==1)return {blocked:'loss-bedding'};
 const id=recipients[0].ManID;
 const fields=gate.fields.filter(f=>f.key!=='area'&&f.key!=='gate-limits')
  .map(f=>({...f,key:f.key.replace('gate-','loss-')}));
 const profile=digestionProfile(d.tables);
 if(!profile)return {blocked:'loss-profile'};
 const review=animalSpecification(d).fields.filter(f=>!f.required)
  .map(f=>({...f,key:f.key.replace('animal-','loss-'),required:true}));
 if(!review.length)return {blocked:'loss-count'};
 const zero=ANM.filter(a=>a.Weight===0),blank=ANM.filter(a=>a.FeedEvaluationSystem==='');
 if(fields.length+review.length+zero.length+blank.length>250)return {blocked:'loss-count'};
 const limits=Array.isArray(d.optimization?.indicators)&&d.optimization.indicators.some(x=>
  x?.Constrain===true&&x.EntityType==='sNPK'&&x.ObjName==='NutrientFlow.SoilLosses'&&gateNutrients.includes(x.Variable));
 return {fields:[...fields,...review,
  checkbox('loss-soil','侵蚀深度以 mm/年计，每毫米按 13,000 kg 土壤/ha 换算。土壤养分含量为元素质量百分比。',
   'Eroded depth in mm/year at 13,000 kg soil/ha/mm; element concentrations in percent by mass.',true),
  checkbox('loss-herd','已核对放牧期天数、场内各地点分配比例、每头活重（kg）、采食量（活重百分比/天）及饲料结构与饱腹系数。',
   'Checked grazing days, site shares, kg live mass/head, daily intake as % live mass and feed structure and saturation factors.',true),
  checkbox('loss-recipient-'+id,'自产粪肥全部还田；垫料和饲喂前损耗只进粪池 #'+id+'。自产粪肥不分田块指定、不发酵。',
   'All own manure returns to soil. Only pool #'+id+' receives bedding and pre-intake losses. No field-specific own manure or manure digestion.',true),
  checkbox('loss-rates','矿质氮比例、好氧比例、降解率、损失率、微生物效率均为 0–1；微生物碳氮比为质量比。',
   'Mineral N shares, oxic shares, degradation, losses and microbial efficiencies are fractions from 0 to 1. Microbial C:N is a mass ratio.',true),
  checkbox('loss-signed','作物发酵前碳量按有机质的 45% 计算。保留原版储存净释放及消化液核算项的正负号。',
   'Crop carbon entering digestion is 45% of organic mass. Keep the original signs of net storage release and digestate terms.',true),
  ...zero.map(a=>checkbox('loss-weight-'+a.AnmID,'畜群 #'+a.AnmID+' 活重确为零，无产出。','Herd #'+a.AnmID+' has zero live weight and no output.',true)),
  ...blank.map(a=>checkbox('loss-blank-'+a.AnmID,'畜群 #'+a.AnmID+' 的饲料标识为空，确认同一套口径。','Herd #'+a.AnmID+' has a blank feed label and uses the farm basis.',true)),
  ...(limits?[checkbox('loss-limits','另核对土壤收支残差上下限，已确认限值按 kg 元素/ha/年填写。',
   'Also check saved soil residual limits, confirmed as kg of element per hectare per year.')]:[]),
  areaField(true)]};
}
const lossTraceLabels={...gateTraceLabels,GreenManure:['作物直接还土净量','Net direct returns'],
 TotalManure:['含购肥的粪肥净项','Net manure incl. fertilizer'],UptakeCrops:['作物净吸收','Net crop uptake'],
 Erosion:['侵蚀','Erosion'],AnimalsToManure:['畜群排出','Herd excretion'],BeddingToManure:['垫料与饲喂前损耗','Bedding and feed losses'],
 CropProductsToFermentation:['作物进入发酵','Crop inputs to digestion'],excretion:['排泄','Excretion'],
 storage:['储存','Storage'],application:['粪肥施用','Manure application'],fertilizer:['购肥施用','Fertilizer application'],
 digestate:['消化液施用修正项','Digestate application adjustment'],release:['储存净释放','Net release in storage'],
 digestateOrganicN:['消化液有机氮核算项','Digestate organic N term'],
 digestateMineralN:['消化液矿质氮核算项','Digestate mineral N term'],greenManureNDeduction:['直接还土氮扣减','Deduction from direct returns']};
const digestateLabel={
 N:['施用前消化液总氮','Total digestate N before application'],
 P:['施用前消化液总磷','Total digestate P before application'],
 K:['施用前消化液总钾','Total digestate K before application']
};
// Reuse the confirmed, crop-only annual soil calculation. No independent
// fertilizer, loss or yield assumptions enter this presentation layer.
function beforeApplication(r,t){
 const f=t.FRM[0];
 if(f.BioEnergyMicrobialEff!==.35||f.BioEnergyMicrobialCtoN!==12||
    f.NLossDigestionEP!==.015||f.NLossDigestateAppl!==.05)return null;
 const total=Object.fromEntries(r.trace.map(row=>[row.element,row.manure.CropProductsToFermentation]));
 if(!gateNutrients.every(e=>Number.isFinite(total[e])&&total[e]>=0)||!Number.isFinite(r.digestateMineralN))return null;
 const organic=total.N-r.digestateMineralN;
 if(!Number.isFinite(organic)||organic<0||organic>Number.MAX_SAFE_INTEGER||(organic!==0&&organic<2**-1022))return null;
 return {digestateOrganicN:organic};
}
const transferLabels={
 AnimalEfficiency:[['畜群','Livestock'],['返饲、自用和可外供的畜产品','Animal products fed back, used at home or available for export'],
  ['饲喂损耗扣除后的作物和畜产品','Crop and animal feed after losses']],
 ManureEfficiency:[['粪肥','Manure'],['归入土壤的肥料净项','Net fertilizer credited to soil'],
  ['排泄物、垫料、饲料损耗、消化液及购肥','Excreta, bedding, feed loss, digestate and purchased fertilizer']],
 SoilCropEfficiency:[['土壤与作物','Soil and crops'],['作物产品转出量减外购量','Crop products transferred out less imports'],
  ['肥料净项与沉降','Net fertilizer and deposition']]
};
function efficiencyCells(rows,e){
 if(!Array.isArray(rows)||rows.length!==3)throw fault('scope');
 return Object.entries(transferLabels).map(([key,[label,output,source]])=>{
  const term=rows.find(v=>v.key===key),unit='kg '+e+'/year';
  if(!term||term.element!==e||term.unit!=='%'||term.massUnit!==unit||
    (term.status==='finite'?!Number.isFinite(term.value)||!Number.isFinite(term.output)||!(term.input>0):
      term.status!=='unavailable'||term.value!==null||!term.reason))throw fault('scope');
  const input=key==='SoilCropEfficiency'&&e==='N'?['肥料净项、沉降及固氮','Net fertilizer, deposition and fixation']:source;
  return {key,label,ratio:cell(label,term.value,'%',term.reason),
   output:cell(output,term.output,unit,term.reason),input:cell(input,term.input,unit,term.reason)};
 });
}
function lossReport(d,areaHa,claims){
 if(areaHa===null)throw fault('area');
 const {ANM,MAN}=d.tables,profile=digestionProfile(d.tables),ledger=beddingLedger(d);
 const checkSavedLimits=yes(claims,'loss-limits');
 let r;
 try{
  r=evaluateAnnualSoilLosses(d,{schema:SOIL_LOSS_SCHEMA,coverage:SOIL_LOSS_SCOPE,units:SOIL_LOSS_UNITS,
   assumptions:SOIL_LOSS_ASSUMPTIONS,farmId:d.farmId,areaHa,checkSavedLimits,
   limitUnits:checkSavedLimits?'elemental-kg-per-ha-per-year':null,
   tableCounts:Object.fromEntries(Object.entries(d.tables).map(([k,v])=>[k,v.length])),
   dormantHerdIds:ANM.filter(v=>yes(claims,'loss-inactive-'+v.AnmID)).map(v=>v.AnmID),
   nonProductActivityIds:ledger.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:ledger.unallocatedFullSelfSupplyProductIds,
   zeroWeightIds:ANM.filter(a=>yes(claims,'loss-weight-'+a.AnmID)).map(a=>a.AnmID),
   blankSystemIds:ANM.filter(a=>yes(claims,'loss-blank-'+a.AnmID)).map(a=>a.AnmID),
   beddingManureId:MAN.find(m=>yes(claims,'loss-recipient-'+m.ManID))?.ManID,
   digestion:{basis:profile.basis,confirmed:yes(claims,'loss-dmd'),
    blankIds:profile.blanks.filter(id=>yes(claims,'loss-system-'+id)),zeroIds:profile.zeros.filter(id=>yes(claims,'loss-zero-'+id))}});
 }catch(err){
  const code=err.code||'';
  if(['transfer-area','transfer-feed-shortage','transfer-DM','loss-bedding'].includes(code))throw fault(code);
  if(code==='manure-dm-excretion')throw fault('loss-profile');
  if(code.startsWith('manure-dm-'))throw fault('loss-bedding');
  if(code.startsWith('manure-site')||code.startsWith('gate-manure'))throw fault('gate-animals');
  throw fault('loss-input');
 }
 if(r.scope!==SOIL_LOSS_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||
  r.farmId!==d.farmId||r.metrics.length!==32||r.trace.length!==3)throw fault('scope');
 const map=new Map(r.metrics.map(m=>[m.key,m]));
 const rows=gateNutrients.flatMap(e=>{
  const labels=[...SOIL_LOSS_ROWS];
  if(e==='N')labels.push(['Volatilization','挥发净项','Net volatilization term']);
  return labels.map(([key,zh,en])=>{
   const id=key+'.'+e;
   return {id:'loss-'+id,group:e,label:[zh,en],cells:[annual,intensity].map((label,i)=>{
    const m=map.get(id+(i?'PerHa':'')),unit='kg '+e+(i?'/ha/year':'/year');
    if(m?.unit!==unit||(m.status==='finite'?!Number.isFinite(m.value):m.status!=='unavailable'||m.value!==null||!m.reason))
     throw fault('scope');
    return cell(label,m.value,unit,m.reason);
   })};
  });
 });
 const digestate=beforeApplication(r,d.tables);
 const groups=gateNutrients.map(e=>{
  const {inputs,outputs,manure,terms,efficiencies,totalLosses}=r.trace.find(t=>t.element===e);
  const sections=[['inputs',['土壤输入','Soil inputs'],inputs],['outputs',['土壤扣除项','Deductions'],outputs],
   ['manure',['粪肥净项的来源','Sources before volatilization'],manure]];
  if(e==='N')sections.push(['terms',['挥发净项的构成','Components of net volatilization'],terms],
   ['signed',['中间核算项（不另加总）','Intermediate terms, not added again'],
    {release:r.stages.release,digestateMineralN:r.digestateMineralN,...digestate,
     greenManureNDeduction:r.greenManureNDeduction}]);
  const traces=sections.map(([key,label,values])=>({key,label,items:Object.entries(values).map(([k,v])=>
    cell(digestate&&k==='CropProductsToFermentation'?digestateLabel[e]:lossTraceLabels[k],
     v,'kg '+e+'/year',map.get('SoilLosses.'+e).reason))}));
  return {element:e,name:beddingNames[e],traces,efficiencies:efficiencyCells(efficiencies,e),
   totalLosses:[annual,intensity].map((label,i)=>cell(label,totalLosses===null?null:i?totalLosses/areaHa:totalLosses,
    'kg '+e+(i?'/ha/year':'/year'),map.get('SoilLosses.'+e).reason)),bounds:r.bounds.find(b=>b.key==='sNPK:NutrientFlow.SoilLosses:'+e)||null};
 });
 return {method:['土壤收支残差与分项','Soil budget residuals and components'],rows,groups,notes:[
  ['残差为沉降、非共生固氮、作物直接还土和粪肥净项之和，减去作物净吸收和侵蚀。负值表示账面缺口，不代表实测淋失。','Residual = deposition + non-symbiotic N fixation + direct crop returns + net manure − net crop uptake − erosion. A negative residual is a budget deficit, not measured leaching.'],
  ['场内粪肥净项已扣除购肥施用时的氮挥发；含购肥的净项再加购入总量。各行不可直接相加。','The own-manure term already deducts N volatilization from purchased fertilizer. The total then adds gross purchases. The rows are not additive.'],
  ...(digestate?[['仅用作物发酵时，本模型中施用前消化液的总氮、总磷、总钾分别等于发酵原料的氮、磷、钾投入量。有机氮核算项等于总氮减去带符号的矿质氮项。',
   'For this crop-only pathway, digestate N, P and K before application equal the corresponding crop inputs. Organic N is total N minus the signed mineral term.']]:[]),
  ['储存净释放和消化液修正项保留原版符号。负的消化液矿质氮核算项不表示氮存量为负。','Storage release and digestate adjustments retain the original signs. A negative digestate mineral N term is not a negative physical stock.'],
  ['原版合计项为土壤收支残差加挥发净项。侵蚀已在残差中扣除，不重复加总。','The original aggregate adds the soil budget residual and net volatilization. Erosion is already deducted in the residual and is not added again.'],
  ['仅核对所选土壤残差限值，不判断整个方案是否可行。','Only selected soil residual limits are checked. Overall feasibility is not assessed.']
 ]};
}

export function specification(section,d){
 if(!keyOK(d))return {blocked:'version'};
 if(section==='pesticides')return pesticideSpecification(d);
 if(section==='soilLosses')return lossSpec(d);
 if(section==='farmGate')return gateSpec(d);
 if(section==='carbonGate')return carbonSpec(d);
 if(section==='carbonSoil')return carbonSoilReview(d);
 if(section==='animalFlows')return animalSpecification(d);
 if(section==='directNpk')return npkSpecification(d);
 if(section==='imports'){
  const frt=Array.isArray(d.tables.FRT)?d.tables.FRT:[];
  if(frt.length>250)return {blocked:'row-limit'};
  return {fields:[
   checkbox('purchases','我核实是本年度购入台账，不是逐田块施用。','I checked the year’s purchase ledger, not field application.',true),
   ...frt.map((r,i)=>checkbox('row-'+i,'记录 #'+r.FrtID+'：实物 kg/年，干物率为百分数，N/P/K/有机质为干基百分数，P/K 按元素。',
    'Record #'+r.FrtID+': product kg/year, DM as mass percent, N/P/K/OM percentages of dry matter, elemental P and K.',true)),areaField(false)
  ]};
 }
 if(section==='bedding'||section==='products'){
  const a=beddingLedger(d);
  if(!a)return {blocked:'bedding-input'};
  const counts=beddingTables.map(k=>k+' '+a.tableCounts[k]).join(' · ');
  const non=a.nonProductActivityIds,free=a.unallocatedFullSelfSupplyProductIds;
  if(non.length+free.length>250)return {blocked:'bedding-row-limit'};
  return {fields:[
   checkbox('bedding-ledger','确认这四张表涵盖同一年、同一农场的完整台账：'+counts+'。','Confirm these complete ledgers cover the same farm and year: '+counts+'.',true),
   checkbox('bedding-units','核对面积为公顷、鲜产量为千克/公顷/年、普通用途分配为千克干物质/年、完全自给用途按相对权重，干物率按鲜重百分数；灰分及元素 N/P/K 按干重百分数；饲喂前损耗是投入饲料干物质的百分数。','Confirm hectares, kg fresh yield/ha/year, ordinary allocations in kg DM/year, full self-supply allocations as relative weights, DM as a percentage of fresh mass, ash and elemental N/P/K as percentages of dry mass, and feed loss as a percentage of offered feed dry matter.',true),
   ...non.map(id=>checkbox('bedding-crop-'+id,'确认作物 #'+id+' 占地但无产品。','Confirm crop #'+id+' occupies land but has no product.',true)),
   ...free.map(id=>checkbox('bedding-product-'+id,'确认产品 #'+id+' 完全自给，但未分配到任何用途。','Confirm full self-supply product #'+id+' has no assigned use.',true)),
   ...(section==='bedding'?[checkbox('bedding-use',
    '同时核算垫料需求（可选）：已核对全年畜群和后备畜头数。每头每日配给量以千克计，与作物垫料供给采用同一干基。',
    'Optional herd balance: I checked annual herd and replacement counts. Daily kg per head use the same dry basis as crop bedding.')]:[]),
   areaField(true)
  ]};
 }
 if(section!=='soil')return {blocked:'scope'};
 return {fields:[
  checkbox('cover','轮作台账覆盖全场，包括无产品记录的占地。','The ledger covers the whole farm, including areas without products.',true),areaField(true),
  checkbox('om','根茬有效有机质为 kg OM/ha/年，湿润期均温 °C，土层深度 m、容重 kg/m³，土壤组成和降解率为百分数。',
   'I checked EOM in kg OM/ha/year, mean moist-period temperature in °C, depth in m, bulk density in kg/m³, and percent composition and decay.'),
  checkbox('n','共生固氮和大气沉降单位均为 kg N/ha/年。','Fixation and deposition are in kg N/ha/year.'),
  checkbox('ef','因子是总氮排为 N₂O–N 的比例 0–1，不是百分数或 kg N₂O/kg N。',
   'The factors are 0–1 fractions of gross N emitted as N₂O–N, not percentages or kg N₂O/kg N.')
 ]};
}
const cell=(label,n,unit,issue)=>Number.isFinite(n)?{label,value:n,unit,state:'finite'}:
 {label,value:null,unit,state:'unavailable',reason:reason(issue)};
function metricMap(r,scope,name,keys){
 if(r.native!==false||r.scope!==scope||r.metrics.length!==keys.length*2)throw fault('scope');
 const m=new Map(r.metrics.map(x=>[x.key,x]));
 if(m.size!==keys.length*2)throw fault('scope');
 for(const k of keys.flatMap(k=>[k,k+'PerHa'])){
  const x=m.get(name+'.'+k);
  if(!x||typeof x.unit!=='string'||(x.status==='finite'?!Number.isFinite(x.value):x.status!=='unavailable'||x.value!==null||!x.reason))throw fault('scope');
 }
 return m;
}
function metricCells(map,name,key,block1,block2=block1){
 return [annual,intensity].map((label,i)=>{
  const row=map.get(name+'.'+key+(i?'PerHa':'')),issue=i?block2:block1;
  return cell(label,issue?null:row.value,row.unit,issue||row.reason);
 });
}
function imports(d,claims,a){
 const ledger=a===null?null:evaluateSoilOMComponents({...d,tables:{...d.tables,ENV:[]}},a);
 const r=evaluateFertilizerImports(d,ledger?.areaHa??null),name='FertilizerImports',keys=Object.keys(definitions);
 const map=metricMap(r,'annual-gross-FRT-imports-only',name,keys);
 const f=new Map((Array.isArray(d.tables.FRT)?d.tables.FRT:[]).map(v=>[v.FrtID,v]));
 const zero=new Set(r.zeroDryMatterIds);
 const rows=(r.modules[name].ByFertilizer||[]).map(x=>({id:'purchase-'+x.FrtID,
  label:[(f.get(x.FrtID)?.Name||'肥料')+' #'+x.FrtID,(f.get(x.FrtID)?.Name||'Fertilizer')+' #'+x.FrtID],
  cells:keys.map(k=>{const stop=zero.has(x.FrtID)&&k!=='ImportedKg';return cell(definitions[k].slice(0,2),stop?null:x[k],definitions[k][2],stop?'zero-DM':'missing');})}));
 for(const k of keys){
  const incomplete=zero.size&&k!=='ImportedKg'?'zero-DM':null;
  const areaIssue=a!==null&&ledger?.areaHa===null?ledger.metrics[0]?.reason:undefined;
  rows.push({id:'import-'+k,label:definitions[k].slice(0,2),cells:metricCells(map,name,k,incomplete,incomplete||areaIssue)});
 }
 return {method:['FRT 独立折干算法 '+r.engineVersion,'Independent FRT dry matter method '+r.engineVersion],
  rows,notes:[['不等于田块施用；未扣储存或施用损失，不推算排放。','Purchases are not field application; no loss or emissions are inferred.'],
   ...(r.inputStatus==='no-records'?[reason('no-records')]:[]),...(zero.size?[reason('zero-DM')]:[])]};
}
function soil(d,claims,a){
 if(a===null)throw fault('area');
 const omReady=yes(claims,'om'),nReady=yes(claims,'n'),efReady=yes(claims,'ef');
 const om=evaluateSoilOMComponents(omReady?d:{...d,tables:{...d.tables,ENV:[]}},a);
 const ns=nReady&&efReady?d:structuredClone(d);
 if(!nReady){for(const row of ns.tables.CRP||[])row.NFixation=null;if(ns.tables.ENV?.[0])ns.tables.ENV[0].NDeposition=null;}
 if(!efReady&&ns.tables.FRM?.[0]){ns.tables.FRM[0].Fixation_N2O_EF=null;ns.tables.FRM[0].Deposition_N2O_EF=null;}
 const n=evaluateNitrogenEmissions(ns,a);
 const omKeys=['CropResidues','SomBreakdown'],nKeys=Object.keys(soilNames).filter(k=>!omKeys.includes(k));
 const o=metricMap(om,'root-stubble-EOM-and-existing-SOM-decay-only','SoilOMComponents',omKeys);
 const m=metricMap(n,'symbiotic-fixation-and-deposition-only','NitrogenEmissions',nKeys);
 const rows=omKeys.map(k=>({id:k,label:soilNames[k],cells:metricCells(o,'SoilOMComponents',k,omReady?null:'OM-unconfirmed')}));
 for(const k of nKeys){
  const gross=k==='FixationN'||k==='DepositionN';
  rows.push({id:k,label:soilNames[k],cells:metricCells(m,'NitrogenEmissions',k,!nReady?'N-unconfirmed':!gross&&!efReady?'EF-unconfirmed':null)});
 }
 return {method:['土壤和氮途径独立算法 '+om.engineVersion+'，历史 CO₂ 当量系数 310。',
  'Independent soil and nitrogen components '+om.engineVersion+', historical N₂O GWP 310.'],
  rows,notes:[['原六源小计已经含沉降；本页不加总、不报告全场总排放。',
   'Deposition is already in the earlier six-source subtotal. No subtotal or whole-farm total is calculated here.'],
   ['有机质输入和损失分列，不推断净收支、实际淋失或田块施用。',
    'Organic matter input and loss are separate. No net balance, measured leaching or application is inferred.']]};
}
function bedding(d,a,claims){
 if(a===null)throw fault('area');
 const ledger=beddingLedger(d);
 const requirement=yes(claims,'bedding-use');
 let r,use,blocked;
 if(requirement){
  try{
   const check={schema:BEDDING_USE_SCHEMA,coverage:BEDDING_USE_SCOPE,farmId:d.farmId,units:BEDDING_USE_UNITS,
    herdReviewed:true,tableCounts:Object.fromEntries(Object.entries(d.tables).map(([t,rows])=>[t,rows.length]))};
   const result=evaluateBeddingUse(d,ledger,check);
   use=result.modules.BeddingUse;r=result.cropLedger;
  }catch(e){
   blocked=Object.hasOwn(reasons,e.code)&&e.code.startsWith('bedding-')?e.code:'bedding-herd';
  }
 }
 // A missing daily rate cannot delete already verified crop allocations.
 try{r??=evaluateBeddingToManure(d,ledger);}
 catch{throw fault('bedding-input');}
 if(Math.abs(r.areaHa-a)>1e-8+Math.abs(a)*1e-12)throw fault('bedding-area');
 const name='BeddingToManure',keys=Object.keys(beddingNames);
 const map=metricMap(r,'crop-bedding-plus-pre-intake-crop-feed-loss-only',name,keys);
 const whole=v=>cell(annual,v,'kg DM/year');
 const rows=[
  {id:'bedding-dm',label:requirement?['作物垫料供给','Crop bedding supply']:['作物垫料干物质','Crop bedding dry matter'],
   cells:[whole(r.trace.cropBeddingDM)]},
  ...(requirement?[
   {id:'bedding-demand',label:['畜群垫料需求','Herd bedding requirement'],cells:[cell(annual,use?.Demand,'kg/year',blocked)]},
   {id:'bedding-deviation',label:['供给相对需求的偏差','Supply relative to requirement'],
    cells:[cell(['全年','Annual'],use?.Balance,'%',blocked||'bedding-no-demand')]}
  ]:[]),
  {id:'feed-loss-dm',label:['饲喂前损失的作物饲料干物质','Crop feed dry matter lost before intake'],cells:[whole(r.trace.cropFeedLossDM)]},
  ...keys.map(k=>({id:'bedding-total-'+k,label:requirement?
   ['垫料与损耗合计：'+beddingNames[k][0],'Bedding plus loss: '+beddingNames[k][1]]:beddingNames[k],
   cells:metricCells(map,name,k)}))
 ];
 const method=requirement?['垫料供需及饲喂前损耗','Bedding balance and pre-intake feed loss']:
  ['垫料及饲喂前损耗合计','Combined crop bedding and pre-intake feed loss'];
 return {method,rows,notes:[
  ...(requirement?[
   ['各畜群按头数 × 每头每日配给量 × 365 天计算年需求。偏差以需求为分母，负值表示短缺，正值表示有余。',
    'Annual requirement sums head count × daily allowance per head × 365. Deviation is measured against demand: negative means a shortage, positive a surplus.'],
   ['作物垫料供给不含饲喂损耗。只有进入粪肥的物料合计才包括损耗。','Crop bedding supply excludes lost feed. The material entering manure includes both.']
  ]:[]),
  ['本项不计牲畜排泄、储存损失或实际还田，不计入全场有机质收支或优化。','Excretion, storage losses and field application are excluded. Not used for whole-farm OM balances or optimization.']]};
}
const flowNames={
 ImportCrops:['按台账推算的作物产品调入','Crop product input inferred from the ledger'],
 ExportCropProducts:['按台账推算的作物产品调出','Crop product output inferred from the ledger'],
 CropProductsToAnimals:['饲喂量（扣饲喂前损耗）','Crop feed (after pre-intake loss)'],
 CropProductsToHousehold:['分配给家庭的作物产品','Crop products allocated to the household']
};
function products(d,a){
 if(a===null)throw fault('area');
 let r;
 try{r=evaluateCropProductFlows(d,beddingLedger(d));}
 catch{throw fault('bedding-input');}
 if(Math.abs(r.areaHa-a)>1e-8+Math.abs(a)*1e-12)throw fault('bedding-area');
 const keys=Object.keys(flowNames).flatMap(path=>Object.keys(beddingNames).map(k=>path+'.'+k));
 const map=metricMap(r,'crop-product-trade-net-feed-and-household-only','CropProductFlows',keys);
 const rows=Object.entries(flowNames).flatMap(([path,group])=>Object.entries(beddingNames).map(([k,n])=>({
  id:'products-'+path+'-'+k,label:[group[0]+' · '+n[0],group[1]+' · '+n[1]],
  cells:metricCells(map,'CropProductFlows',path+'.'+k)
 })));
 return {method:['作物产品的四条流向','Four crop product flows'],rows,notes:[
  ['逐产品计算时，年产出不足以覆盖用途分配的差额列为调入，未分配的产出列为调出。它们不是交易单据，也不推算销售额。','For each product, allocations above production are recorded as inferred inputs, and unallocated production as inferred outputs. These are not transaction records or sales revenue.'],
  ['家庭分配不等于实际摄入；不从本表推算全场收支或优化指标。','Household allocations do not measure actual intake. These results are not used for whole-farm balances or optimization.']]};
}
const pesticideMetrics={
 ProductKg:['购入量（质量）','Product purchases by mass'],
 ProductL:['购入量（体积）','Product purchases by volume'],
 ActiveIngredientKg:['有效成分总量','Total active ingredient'],
 ActiveIngredientKgPerHa:['按全场面积折算的有效成分','Active ingredient per whole-farm hectare'],
 PesticideCost:['购入成本','Purchase cost']
};
function pesticides(d,claims,area){
  const form={referenceVersion:'4.21.7.0',emptyCPRConfirmed:yes(claims,'pst-no-cpr'),emptyPSTConfirmed:yes(claims,'pst-empty'),
    sourceCurrency:claims['pst-currency'],units:d.tables.PST.map(({PstID})=>({pstId:PstID,
      quantity:claims['pst-quantity-'+PstID],concentration:claims['pst-concentration-'+PstID],price:claims['pst-price-'+PstID]}))};
  const r=evaluatePesticideLedger(d,form);
  if(r.native!==false||!['calculated','partial'].includes(r.status)||
    r.scope!=='whole-farm-PST-only-not-field-recommendation'||r.metrics.length!==Object.keys(pesticideMetrics).length||
    r.products.length!==d.tables.PST.length)throw fault('pesticide-input');
  const areaIssue=area===null||r.areaHa===null?'unknown-or-zero-whole-farm-area':
    Math.abs(area-r.areaHa)>1e-8+Math.abs(area)*1e-12?'pesticide-area-mismatch':null;
  const names=new Map(d.tables.PST.map(row=>[row.PstID,row.Name||'PST #'+row.PstID]));
  const rows=r.metrics.map(m=>{
    const key=m.key.slice('PesticideLedger.'.length),problem=key==='ActiveIngredientKgPerHa'?areaIssue:null;
    if(!Object.hasOwn(pesticideMetrics,key))throw fault('pesticide-input');
    return {id:'pst-'+key,label:pesticideMetrics[key],cells:[cell(annual,problem?null:m.value,m.unit,problem||m.reason)]};
  });
  for(const row of r.products)rows.push({id:'pst-product-'+row.pstId,label:[names.get(row.pstId),names.get(row.pstId)],
    cells:[cell(['购入量','Product purchased'],row.quantityUnit===null?null:row.quantity,row.quantityUnit&&row.quantityUnit+' product/year',
      'product-amount-or-unit-unconfirmed'),
      cell(['有效成分','Active ingredient'],row.activeIngredientKg,'kg active ingredient/year',row.activeStatus),
      cell(['购入成本','Purchase cost'],row.sourceCurrencyCost,r.sourceCurrency&&r.sourceCurrency+'/year',row.costStatus)]});
  return {method:['按年度核算全场农药购入','Annual whole-farm pesticide purchases'],rows,notes:[
    ['千克和升分列；只有独立核准的全场面积与台账一致时才给每公顷量。','Kilograms and litres are separate. Per-hectare values require an independent area confirmation matching the ledger.'],
    ['单价的质量或体积单位须与购入数量一致。未知、每公吨或不相符的单位不计算费用。','Price must be stated per the purchase unit. Unknown, tonne-based and unmatched prices do not produce a cost.'],
    ['购入量和有效成分不是实际施药量。只核算全场 PST 台账，不用于逐作物施药或优化。','Purchases and active ingredients are not field-applied amounts. No crop-level dose or optimizer uses this ledger.']
  ]};
}
function directNpk(d,areaHa){
 if(areaHa===null)throw fault('area');
 let r;
 try{
  r=evaluateDirectNpk(d,{schema:NPK_DIRECT_DECLARATION,coverage:'complete-same-farm-year-npk-components',
   areaHa,units:{...NPK_DIRECT_UNITS},...npkLedger(d)});
 }catch(e){throw fault(e.code==='farm-area-confirmation'?'npk-area':'npk-input');}
 if(r.scope!==NPK_DIRECT_SCOPE||r.native!==false||r.nativeParity!==false||r.searchEligible!==false||
   r.farmId!==d.farmId||r.metrics.length!==2*NPK_DIRECT_ROWS.length)throw fault('scope');
 const byKey=new Map(r.metrics.map(x=>[x.key,x]));
 const rows=NPK_DIRECT_ROWS.map(([k,zh,en])=>({id:'npk-'+k,label:[zh,en],cells:[annual,intensity].map((label,i)=>{
  const x=byKey.get(k+(i?'PerHa':'')),unit='kg '+k.split('.').at(-1)+(i?'/ha/year':'/year');
  if(x?.unit!==unit||(x.status==='finite'?!Number.isFinite(x.value):x.status!=='unavailable'||x.value!==null||!x.reason))throw fault('scope');
  return cell(label,x.value,unit,x.reason);
 })}));
 return {method:['氮、磷、钾的年度流量分项','Annual N, P and K flow components'],rows,notes:[
  ['净沉降氮与净共生固氮也见土壤与氮分项，不重复加总。作物吸收氮扣除净共生固氮后可能为负。','Net N deposition and net symbiotic fixation also appear in the soil section. Do not sum them twice. Crop N uptake after subtracting net fixation can be negative.'],
  ['本分项只列直接还土的磷、钾。土壤残差和全场收支需分别核对。','This section includes direct P and K returns only. Soil residuals and farm balances require separate checks.']
 ]};
}
export function calculateComponent(section,d,claims={}){
 const spec=specification(section,d);
 if(spec.blocked)throw fault(spec.blocked);
 if(spec.fields.some(f=>f.required&&(f.number?!claims[f.key]:!yes(claims,f.key))))throw fault('confirmation');
 const entered=typeof claims.area==='string'&&claims.area.trim()?Number(claims.area):NaN;
 const a=Number.isFinite(entered)&&entered>0?entered:null;
 if(section==='soilLosses')return lossReport(d,a,claims);
 if(section==='farmGate')return gateReport(d,a,claims);
 if(section==='carbonGate')return carbonReport(d,a,claims);
 if(section==='carbonSoil')return carbonSoilReport(d,a,claims);
 if(section==='animalFlows')return animalFlows(d,a,claims);
 if(section==='directNpk')return directNpk(d,a);
 return section==='pesticides'?pesticides(d,claims,a):section==='imports'?imports(d,claims,a):section==='bedding'?bedding(d,a,claims):section==='products'?products(d,a):soil(d,claims,a);
}
