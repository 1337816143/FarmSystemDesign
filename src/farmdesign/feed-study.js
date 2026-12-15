/**
 * Two-period SV / VEM study reconstruction. Calculated values are neither
 * original sFeed indicators nor proof of native feasibility. Do not silently
 * map them to an optimizer. See docs/FARMDESIGN_FEED_STUDY.md.
 */
import {evaluateAccounting} from './accounting.js';

const source='Farm DESIGN 4.21.7 §§6.3, 6.5, 9.7, 9.12–13; release 4.21.4; Ditzler et al. (2019) A2/A3';
const periods=[['Grazing','放牧期','Grazing'],['NonGrazing','非放牧期','Non-grazing']];
const fields=[
  ['OfferedDM','投喂干物质','Dry matter offered','kg DM'],
  ['NetDM','扣饲喂损失后干物质','Dry matter after feed losses','kg DM'],
  ['IntakeLoad','饱和负荷','Saturation load','SV'],
  ['IntakeCapacity','采食容量','Intake capacity','SV'],
  ['IntakeDeviationPct','干物质采食偏差（按饱和度）','DM intake deviation (saturation basis)','%'],
  ['EnergySupplied','饲料净能供应','Feed net energy supplied','VEM'],
  ['EnergyMaintenance','维持净能需求','Maintenance energy required','VEM'],
  ['EnergyGrowth','增重净能需求','Growth energy required','VEM'],
  ['EnergyRequired','净能总需求','Net energy required','VEM'],
  ['EnergyDeviationPct','净能供需偏差','Net energy deviation','%']
];
const db='78999631d35dbe9c280a0616240add94f36aa489dfef1c0ea19ecb8c1e7bf55d';
const system='SV; NE (VEM); DVE; DMD auto';
const hoursInYear=365*24;
const isNonnegative=v=>Number.isFinite(v)&&v>=0;
const isPositive=v=>Number.isFinite(v)&&v>0;
const fraction=v=>isNonnegative(v)&&v<=1;
const pct=(v,d)=>d>0?100*(v/d-1):null;
const untouched='尚未用原程序逐项重算 / Not replayed against the native engine';
const noDenominator='无正需求，百分比不定义 / No positive denominator';
const conflict='DK 基线放牧期能量：按年时数复算与论文不一致 / DK baseline grazing energy differs from the paper using annual hours';
const ranges={
  79:{RCR:[728,734],CRP:[1192,1200],PRD:[3182,3216],ANM:[444,447],APR:[469,476]},
  80:{RCR:[735,740],CRP:[1201,1208],PRD:[3217,3247],ANM:[448,454],APR:[477,482]}
};

function whereabouts(raw) {
  if(typeof raw!=='string')return null;
  const parts=raw.split('|');
  if(parts.length!==4||!parts.every(x=>/^\d+(?:\.\d+)?$/.test(x)))return null;
  const h=parts.map(Number);
  return Math.abs(h.reduce((s,x)=>s+x,0)-hoursInYear)<1e-7?h:null;
}

export function evaluateFeedStudy(document) {
  const base=evaluateAccounting(document),t=document.tables, p=document.provenance, f=t.FRM[0];
  const profile=ranges[document.farmId], issues=new Set(), warnings=new Set();
  const block=message=>issues.add(message);
  const ledger=Object.fromEntries(periods.map(([k])=>[k,{OfferedDM:0,NetDM:0,IntakeLoad:0,IntakeCapacity:0,
    EnergySupplied:0,EnergyMaintenance:0,EnergyGrowth:0}]));
  const audit={feed:[],herds:[]};
  function finish() {
    const StudyFeed={},metrics=[],rows=[];
    for(const [key] of periods) {
      const x=ledger[key];
      x.EnergyRequired=x.EnergyMaintenance+x.EnergyGrowth;
      x.IntakeDeviationPct=pct(x.IntakeLoad,x.IntakeCapacity);
      x.EnergyDeviationPct=pct(x.EnergySupplied,x.EnergyRequired);
      if(fields.some(([k])=>x[k]!==null&&!Number.isFinite(x[k])))block('数值超界 / Numeric overflow');
    }
    const issue=[...issues].join('; ');
    for(const [key,zh,en] of periods) {
      const a=StudyFeed[key]={}, dkEnergy=document.farmId===79&&key==='Grazing';
      for(const [name,captionZh,captionEn,unit] of fields) {
        const value=a[name]=issue?null:ledger[key][name];
        const disputed=dkEnergy&&['EnergyMaintenance','EnergyRequired','EnergyDeviationPct'].includes(name);
        const labelZh=zh+'：'+captionZh,labelEn=en+': '+captionEn;
        metrics.push({key:'StudyFeed.'+key+'.'+name,label:labelZh+' / '+labelEn,labelZh,labelEn,unit,
          value,status:value===null?'unavailable':'finite',reason:issue||(value===null?noDenominator:null),
          validation:disputed?'disputed-reference':'study-estimate',note:disputed?conflict:untouched,source});
      }
      for(const [kind,supply,requirement,deviation,unit] of [
        ['DM','IntakeLoad','IntakeCapacity','IntakeDeviationPct','SV'],
        ['Energy','EnergySupplied','EnergyRequired','EnergyDeviationPct','VEM']]) {
        const disputed=dkEnergy&&kind==='Energy';
        rows.push({period:key,periodZh:zh,periodEn:en,kind,unit,
          offeredKgDM:kind==='DM'?a.OfferedDM:null,netKgDM:kind==='DM'?a.NetDM:null,
          supplied:a[supply],required:a[requirement],deviationPct:a[deviation],
          comparison:kind==='DM'?
            {field:'EDM',unit:'kg SV',supplied:a[supply],required:a[requirement]}:
            {field:'TDN',unit:'kVEM',supplied:a[supply]===null?null:a[supply]/1000,
              required:a[requirement]===null?null:a[requirement]/1000},
          status:a[deviation]===null?'unavailable':'finite',
          reason:issue||(a[deviation]===null?noDenominator:null),
          validation:disputed?'disputed-reference':'study-estimate',note:disputed?conflict:untouched});
      }
    }
    if(!issue&&document.farmId===79)warnings.add(conflict);
    return {engine:'FarmSystemDesign study feed balances',engineVersion:'0.1.0',
      native:false,scope:'vietnam-2019-SV-VEM-study-profile',farmId:document.farmId,
      referenceDataset:'10.17632/n3sk27ggwf.1',modules:{StudyFeed},metrics,rows,
      audit:issue?null:audit,warnings:[...issues,...warnings]};
  }
  if(!profile||p?.doi!=='10.17632/n3sk27ggwf.1'||p.farmDBSHA256!==db)
    block('限 2019 越南研究输入 / Requires the 2019 Vietnam study profile');
  if(f.IntakeSystem!=='SV'||f.EnergySystem!=='NE'||f.EnergyUnit!=='VEM'||f.ProteinSystem!=='DVE'||f.CalculateDMD!==true)
    block('仅支持 SV、NE (VEM)、DVE 研究口径 / Requires SV, NE (VEM), DVE study settings');
  if(!Array.isArray(t.ARR)||t.ARR.length)block('ARR: 替代关系表须存在且为空 / Requires an explicitly empty replacement table');
  for(const [key,[lo,hi]] of Object.entries(profile??{})) {
    const id=key[0]+key.slice(1).toLowerCase()+'ID';
    if(t[key]?.length!==hi-lo+1||t[key].some(r=>!Number.isInteger(r[id])||r[id]<lo||r[id]>hi))
      block(key+': 饲料或畜群记录不完整或已变动 / Missing or changed study record IDs');
  }
  if(issues.size)return finish();

  const products=new Map(base.modules.ProductAmounts.ByCropProduct.map(row=>[row.PrdID,row]));
  for(const r of t.PRD) {
    const a=products.get(r.PrdID), label='PRD '+r.PrdID+': ';
    if(typeof r.FullSelfSupply!=='boolean'||!isNonnegative(r.ToAnimals)) {block(label+'饲用量无效 / Invalid feed amount'); continue;}
    if(r.ToAnimals===0) {
      if(r.FullSelfSupply&&a.FreshKg>0&&!a.DestinationsDM)
        block(label+'自给产品用途不明 / Unresolved self-supply allocation');
      continue;
    }
    const kg=a.DestinationsDM?.ToAnimals;
    if(!isNonnegative(kg)||!isPositive(r.DMContent)||!fraction(r.FractionNonGrazPeriod)||
       !isNonnegative(r.FeedLoss)||r.FeedLoss>100||!isPositive(r.SaturationValue)||
       !isNonnegative(r.VEM)||r.FeedEvaluationSystem!==system) {
      block(label+'需有效的饲料用量、损失率、时期比例、SV 与 VEM / Invalid feed mass, loss, period split, SV or VEM'); continue;
    }
    for(const [period] of periods) {
      const s=ledger[period];
      const offered=kg*(period==='Grazing'?1-r.FractionNonGrazPeriod:r.FractionNonGrazPeriod);
      const net=offered*(1-r.FeedLoss/100);
      s.OfferedDM+=offered;s.NetDM+=net;s.IntakeLoad+=net*r.SaturationValue;s.EnergySupplied+=net*r.VEM;
      audit.feed.push({period,PrdID:r.PrdID,offeredKgDM:offered,netKgDM:net,sv:net*r.SaturationValue,vem:net*r.VEM});
    }
  }

  const growth=new Map();
  for(const r of t.APR) {
    if(r.FullSelfSupply&&r.ToHomeUse===0&&r.ToAnimals===0&&r.Production>0)
      warnings.add('APR '+r.AprID+': 自给产品用途未分配，情景假定不作饲料 / Unallocated self-supply output assumed not fed');
    if(typeof r.FullSelfSupply!=='boolean'||!isNonnegative(r.ToHomeUse)||!isNonnegative(r.Production)||
       r.ToAnimals!==0||r.EnergyRequirement!==0||
       (r.Production>0&&(!['Meat','Egg'].includes(r.ProductType)||r.MarketableProportion!==1))) {
      block('APR '+r.AprID+': 畜产品饲用或生产参数不在本口径内 / Unsupported animal feed or production input');continue;
    }
    if(r.ProductType==='Meat')growth.set(r.AnmID,(growth.get(r.AnmID)??0)+r.Production*1000);
  }
  for(const r of t.ANM) {
    const label='ANM '+r.AnmID+': ';
    // Purchased food has its own dummy animal entity; its consumption
    // must not be interpreted as a live herd with a free ration.
    if(r.Weight===0&&r.MEMaintenance===0&&r.EDMFactor===0&&r.Whereabouts===''&&
      !growth.get(r.AnmID)&&['Purchased food','External food'].includes(r.Name))continue;
    const h=whereabouts(r.Whereabouts), g=r.LengthGrazingPeriod;
    if(!h||![0,365].includes(g)||h[1]>g*24||!isPositive(r.Weight)||!isPositive(r.MEMaintenance)||
       typeof r.FarmManagementString!=='string'||!/^True(?:@True){23}$/.test(r.FarmManagementString)||
       !isPositive(r.EDMFactor)||r.ReplacementRate!==0||r.Carcass!==100||
       (r.FeedEvaluationSystem!==system&&!(r.Name==='Fish pond'&&r.FeedEvaluationSystem===''))) {
      block(label+'畜群、在场时数、饲料制或季长不在本口径内 / Unsupported herd, location hours, feed system or period length');
      continue;
    }
    if(r.Name==='Fish pond'&&r.FeedEvaluationSystem==='')
      warnings.add(label+'鱼塘未单列饲料制，情景按农场 VEM 计 / Fish pond uses the farm VEM assumption');
    if(h[1]>0&&typeof r.InPastureString==='string'&&r.InPastureString.split('@').every(n=>n==='0'))
      warnings.add(label+'年度牧场时间与分期记录冲突，本情景采用年度时数 / Annual pasture hours conflict with the period series; using annual hours');
    if(g===0&&h[3]>0)
      warnings.add('场外时数仅调整放牧期，不从非放牧期另扣 / Off-farm hours adjust grazing days only in this scenario');
    const mw=r.Weight**.75, gain=growth.get(r.AnmID)??0;
    for(const [period] of periods) {
      const s=ledger[period], days=r.AnmNumber*(period==='Grazing'?g*(1-h[3]/hoursInYear):365-g);
      const capacity=days*r.Weight*r.EDMFactor/100;
      const maintenance=days*mw*r.MEMaintenance*(1+.2*h[1]/hoursInYear);
      const gainEnergy=days*mw*.05*gain;
      s.IntakeCapacity+=capacity;s.EnergyMaintenance+=maintenance;s.EnergyGrowth+=gainEnergy;
      audit.herds.push({period,AnmID:r.AnmID,animalDays:days,svCapacity:capacity,maintenanceVEM:maintenance,growthVEM:gainEnergy});
    }
  }
  return finish();
}
