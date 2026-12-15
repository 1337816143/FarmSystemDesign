/**
 * Vietnam household-budget study profile only. No native runtime and no
 * assumption that farm income equals the native OperatingProfit indicator.
 * See docs/FARMDESIGN_HOUSEHOLD_STUDY.md before using the scenario options.
 */
import {evaluateAccounting} from './accounting.js';

const database='78999631d35dbe9c280a0616240add94f36aa489dfef1c0ea19ecb8c1e7bf55d';
const source='Ditzler et al. 2019 §2.2.1 Eq. 2, Table A4; Farm DESIGN manual 4.21.7 §§6.12–13, 9.7; historical profile';
// Identity ranges protect against a silently deleted item in a legacy data
// table. They select the study input profile only, never a cached result.
const ranges={
  79:{HHD:[85,85],HMR:[341,345],CRP:[1192,1200],PRD:[3182,3216],ANM:[444,447],
    APR:[469,476],FRT:[336,338],CFR:[328,337],CMR:[1,0],MAN:[150,151],ROT:[139,141],RCR:[728,734]},
  80:{HHD:[86,86],HMR:[346,350],CRP:[1201,1208],PRD:[3217,3247],ANM:[448,454],
    APR:[477,482],FRT:[339,341],CFR:[338,345],CMR:[100,102],MAN:[152,152],ROT:[142,143],RCR:[735,740]}
};
const fields=[
  ['CropOutput','作物产品总值','Crop output value'],
  ['CropDirect','作物直接费用及外包费','Crop and contract costs'],
  ['CropFertilizer','肥料施用成本','Fertilizer costs'],
  ['CropMargin','作物产值减直接费用及肥料成本','Crop value less direct and fertilizer costs'],
  ['AnimalOutput','畜禽与水产总值','Animal and aquaculture output value'],
  ['LivestockInterest','畜群资金利息','Interest on animal capital'],
  ['Feed','饲料价值','Feed value'],
  ['AnimalOther','养殖其他费用','Other livestock costs'],
  ['AnimalMargin','养殖产值减利息、饲料和其他养殖费用','Animal value less interest, feed and other livestock costs'],
  ['FirewoodValue','薪柴用途价值','Firewood use value'],
  ['HiredLabour','雇工成本','Hired labour cost'],
  ['LandAndGeneral','土地和一般管理费用','Land and general costs'],
  ['FarmIncome','家庭农业收入','Household farm income'],
  ['OffFarmAndTransfers','农外收入、养老金及汇款','Off-farm income, pension and remittances'],
  ['CropFood','作物食品消费价值','Crop food consumed'],
  ['AnimalFood','畜禽水产食品消费价值','Animal food consumed'],
  ['FoodCosts','家庭食物支出（含自产自食估值）','Food costs incl. own produce'],
  ['OtherExpenditures','非食物家庭支出','Other household expenditures'],
  ['FreeBudget','家庭自由预算','Household free budget']
];

export function evaluateHouseholdStudy(document,options={}) {
  const base=evaluateAccounting(document), a=base.modules, t=document.tables;
  const e=t.ECN[0], h=t.HHD?.[0], p=document.provenance;
  const issues=new Set(), warnings=[], x={};
  const block=message=>issues.add(message);
  const read=(row,name,key)=>{
    const v=row?.[name];
    if(!Number.isFinite(v) || v<0) {
      block(key+'.'+name+': 缺失或无效 / Missing or invalid');
      return NaN;
    }
    return v;
  };
  const sum=(rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
  function finish() {
    const reason=[...issues].join('; ');
    const StudyBudget={}, metrics=fields.map(([key,labelZh,labelEn])=>{
      const value=reason?null:x[key];
      StudyBudget[key]=value;
      return {key:'StudyBudget.'+key,label:labelZh+' / '+labelEn,labelZh,labelEn,
        unit:'VND/year',status:reason?'unavailable':'finite',value,source,reason:reason||null};
    });
    return {engine:'FarmSystemDesign study household budget',engineVersion:'0.1.0',
      native:false,scope:'vietnam-2019-study-profile',farmId:document.farmId,
      currency:'VND',referenceDataset:'10.17632/n3sk27ggwf.1',
      firewoodPolicy:x.FirewoodValue>0?options.firewood??null:'not-applicable',
      modules:{StudyBudget},metrics,warnings:[...warnings,...issues]};
  }
  // The application prices are VND/kg in this dataset, not a generic
  // assumption for other databases or software versions.
  if(p?.doi!=='10.17632/n3sk27ggwf.1'||p.farmDBSHA256!==database||base.currency!=='VND')
    block('本口径限于 2019 越南 VND 数据集 / This profile requires the 2019 Vietnam VND dataset');
  for(const key of ['BLD','MCH','ARR','PST','CPR']) {
    if(!Array.isArray(t[key])||t[key].length)
      block(key+': 需要明确为空的记录表 / This table must be present and empty');
  }
  for(const key of ['HHD','HMR','CRP','PRD','ANM','APR','FRT','CFR','MAN']) {
    if(!t[key]?.length)block(key+': 数据不全 / Missing data');
  }
  if(!Array.isArray(t.CMR))block('CMR: 缺少粪肥施用表 / Missing manure application table');
  if(issues.size)return finish();

  const profile=ranges[document.farmId];
  if(!profile)block('仅限越南案例 79、80 / Vietnam study farms 79 and 80 only');
  else for(const [key,[first,last]] of Object.entries(profile)) {
    const id=key[0]+key.slice(1).toLowerCase()+'ID';
    if(t[key].length!==last-first+1||t[key].some(row=>!Number.isInteger(row[id])||row[id]<first||row[id]>last))
      block(key+': 原始记录编号不完整或已变动 / Original record IDs incomplete or changed');
  }
  if(issues.size)return finish();
  if(t.HHD.length!==1 || t.HMR.some(r=>r._Number!==1))
    block('HHD/HMR: 需单户且一人一行 / Requires one household and one row per person');
  if(t.MAN.some(m=>!['S','P'].includes(m.ProducedAtSite)||m.Price!==0||m.FractionToBiogas!==0||m.FractionToFirewood!==0))
    block('MAN: 暂不计价或处理外购及能源用粪肥 / Priced, external or energy manure unsupported');
  if(t.CRP.some(c=>c.Subsidies!==0)||e.OtherLabourCosts!==0)
    block('CRP.Subsidies / ECN.OtherLabourCosts: 仅支持零值 / Only zero entries supported');
  if(t.ANM.some(r=>r.ReplacementRate!==0||r.AnimalCosts!==0))
    block('ANM: 暂不核算畜群更替或逐畜成本 / Replacement or per-animal costs unsupported');
  if(t.ANM.some(r=>!Number.isFinite(r.Carcass)||r.Carcass<0||r.Carcass>100))
    block('ANM.Carcass: 胴体率超界 / Carcass rate must be 0–100%');
  const cropIds=new Set(t.PRD.map(r=>r.CrpID));
  // The archived fish pond records area under CRP but production under APR.
  const producing=new Set(t.APR.filter(r=>r.Production>0).map(r=>r.AnmID));
  const ponds=new Set(t.ANM.filter(r=>producing.has(r.AnmID)&&r.Name==='Fish pond').map(r=>r.Name));
  if(a.Areas.ByCrop.some(c=>c.Area>0&&!cropIds.has(c.CrpID)&&!ponds.has(c.Name)))
    block('PRD: 有面积的作物活动缺产品 / Product missing for an active crop');

  const detail=a.EconResults;
  x.CropOutput=read(detail,'CropProductionValue','EconResults');
  x.CropDirect=read(detail,'CropOperatingCosts','EconResults');
  x.LandAndGeneral=read(detail,'LandCosts','EconResults')+read(detail,'GeneralCosts','EconResults');
  const applied=new Map(a.NutrientFlows.ByFertilizer.map(r=>[r.FrtID,r]));
  x.CropFertilizer=sum(t.FRT,r=>read(applied.get(r.FrtID),'AppliedKg','CFR')*read(r,'Price','FRT'));
  x.CropMargin=x.CropOutput-x.CropDirect-x.CropFertilizer;
  const products=new Map(a.ProductAmounts.ByCropProduct.map(r=>[r.PrdID,r]));
  x.CropFood=x.Feed=x.FirewoodValue=0;
  for(const r of t.PRD) {
    const d=products.get(r.PrdID).DestinationsDM, k='PRD '+r.PrdID;
    if(!d||d.ToBedding!==0||d.ToEnergyProduction!==0) {
      block(k+': 用途不明或有垫料、能源生产 / Unresolved, bedding or energy allocation');
      continue;
    }
    if(r.FullSelfSupply&&products.get(r.PrdID).FreshKg>0&&!(r.DMContent>0))
      block(k+': 自给产品正产量要求有效干物质比例 / Positive self-supply production requires a dry-matter fraction');
    if(r.FreshPrice>0&&(d.ToBurning>0||d.ToSoil>0))
      block(k+': 还田或焚烧产品估值未核 / Priced soil return or burning unresolved');
    if(!d.ToAnimals&&!d.ToHomeUse&&!d.ToFireWood)continue;
    if(r.FullSelfSupply&&Object.values(d).filter(v=>v>0).length>1)
      block(k+': 自给产品多用途估值待核 / Valuation of mixed self-supply uses unresolved');
    const dm=read(r,'DMContent',k)/100;
    if(!(dm>0)) {block(k+': 有用途但缺有效干物质比例 / Missing dry-matter fraction');continue;}
    const price=read(r,'FreshPrice',k)/dm;
    x.CropFood+=d.ToHomeUse*price;
    x.Feed+=d.ToAnimals*price;
    x.FirewoodValue+=d.ToFireWood*price;
  }
  if(x.FirewoodValue>0) {
    if(!['deduct','retain'].includes(options.firewood))
      block('PRD.ToFireWood: 需指定薪柴价值是否扣除 / Choose how to account for firewood value');
    else warnings.push(options.firewood==='deduct'?
      '情景假设：从农业收入中扣除薪柴价值 / Scenario: deduct firewood value from farm income':
      '情景假设：农业收入保留薪柴价值 / Scenario: retain firewood value in farm income');
  }
  const animals=new Map(t.ANM.map(r=>[r.AnmID,r]));
  x.AnimalOutput=x.AnimalFood=0;
  for(const r of t.APR) {
    const k='APR '+r.AprID, animal=animals.get(r.AnmID);
    const kg=animal.AnmNumber*read(r,'Production',k)*365, price=read(r,'FreshPrice',k);
    if(kg>0&&(r.MarketableProportion!==1||animal.Carcass!==100||!['Egg','Meat'].includes(r.ProductType)))
      block(k+': 畜产品种类或可售比例不支持 / Unsupported output class or marketable fraction');
    x.AnimalOutput+=kg*price;
    const home=read(r,'ToHomeUse',k), feed=read(r,'ToAnimals',k);
    if(typeof r.FullSelfSupply!=='boolean'||feed>0)
      block(k+': 畜产品用途不支持 / Unsupported animal product allocation');
    if(r.FullSelfSupply&&kg>0&&home===0)
      block(k+': 有产量但自给用途未分配 / Positive production with no assigned self-supply use');
    x.AnimalFood+=(r.FullSelfSupply?kg:home)*price;
  }
  x.LivestockInterest=sum(t.ANM,r=>r.AnmNumber*read(r,'Weight','ANM')*read(r,'CarcassPrice','ANM')*
    read(r,'Carcass','ANM')/100)*read(e,'InterestRate','ECN')/100;
  x.AnimalOther=read(e,'OtherAnimalCosts','ECN');
  x.AnimalMargin=x.AnimalOutput-x.LivestockInterest-x.Feed-x.AnimalOther;
  x.HiredLabour=sum(['Regular','Casual'],skill=>read(e,'Hired'+skill+'Labor','ECN')*read(e,skill+'LabourPrice','ECN'));
  x.FarmIncome=x.CropMargin+x.AnimalMargin-x.HiredLabour-x.LandAndGeneral-
    (options.firewood==='deduct'?x.FirewoodValue:0);
  x.OffFarmAndTransfers=read(a.Labour,'HouseholdOffFarmLabour','Labour')*read(e,'OffFarmLabourPrice','ECN')+
    read(h,'Pension','HHD')+read(h,'Remittances','HHD');
  x.FoodCosts=x.CropFood+x.AnimalFood;
  x.OtherExpenditures=read(h,'Expenditures','HHD');
  x.FreeBudget=x.FarmIncome+x.OffFarmAndTransfers-x.FoodCosts-x.OtherExpenditures;
  if(e.HiredRegularLabor>a.Labour.RegularRequired||e.HiredCasualLabor>a.Labour.CasualRequired)
    block('ECN: 雇工超过对应工种需求 / Hired hours exceed the corresponding labour demand');
  if(fields.some(([k])=>!Number.isFinite(x[k])))block('输入不足或计算超限 / Incomplete inputs or numeric overflow');
  return finish();
}
