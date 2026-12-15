/**
 * Conditional study calculation, not the native engine. See
 * docs/FARMDESIGN_SOIL_STUDY.md for the required assumptions, sources and units.
 * Case metadata select eligibility only. No archived numbers replace outputs.
 */
import {evaluateAccounting} from './accounting.js';
import {digest} from './document.js';

export const SOIL_STUDY_VERSION='0.1.0';
export const SOIL_PROFILE='ditzler-2019-pooled-manure-ash-return';
const source='Farm DESIGN Manual 4.21.7 §§6.3–6.6, 6.8; Ditzler et al. 2019, Tables A2/A3';
// Dataset metadata and relationship structure are eligibility guards only:
// never read inputs or results from a precomputed scenario. Fingerprints use
// document.js canonical JSON on the *entire* bundled document, not an ID.
const doi='10.17632/n3sk27ggwf.1';
const database='78999631d35dbe9c280a0616240add94f36aa489dfef1c0ea19ecb8c1e7bf55d';
const manifests={
  79:{
    digest:'88290ab1c745c1672df6aa0f4d0bcce21c571b89872459809b0e9d6b382767f3',
    ranges:{ENV:[77,77],ROT:[139,141],RCR:[728,734],CRP:[1192,1200],PRD:[3182,3216],
      ANM:[444,447],APR:[469,476],MAN:[150,151],FRT:[336,338],CFR:[328,337],CMR:[1,0]},
    RCR:'139,1192 139,1193 139,1194 139,1195 140,1196 140,1199 141,1200',
    PRD:'1192 1192 1192 1192 1192 1193 1193 1193 1194 1194 1194 1194 1194 1195 1195 1195 1195 1195 1196 1197 1197 1197 1198 1198 1198 1198 1198 1198 1198 1198 1198 1198 1199 1199 1199',
    ANM:'7590|1170|0|0 8760|0|0|0 - 8760|0|0|0',APR:'445 446 446 446 446 446 446 447',MAN:'S P',
    CFR:'1192,337 1193,336 1193,337 1193,338 1194,336 1194,337 1194,338 1195,336 1195,337 1195,338',CMR:''
  },
  80:{
    digest:'cc0725a4901e89ad9d9ccad0aee2eb67a4b42d9fa8efc9d28d885446401ddfc4',
    ranges:{ENV:[78,78],ROT:[142,143],RCR:[735,740],CRP:[1201,1208],PRD:[3217,3247],
      ANM:[448,454],APR:[477,482],MAN:[152,152],FRT:[339,341],CFR:[338,345],CMR:[100,102]},
    RCR:'142,1201 142,1202 142,1203 142,1204 143,1205 143,1206',
    PRD:'1201 1201 1201 1201 1202 1202 1202 1203 1203 1204 1205 1205 1205 1205 1205 1205 1205 1205 1205 1205 1205 1205 1205 1205 1206 1206 1206 1207 1207 1208 1208',
    ANM:'4380|0|0|4380 4380|0|0|4380 8760|0|0|0 6341|0|0|2419 6341|0|0|2419 6341|0|0|2419 -',
    APR:'448 449 449 450 454 454',MAN:'S',
    CFR:'1201,341 1201,339 1202,341 1202,339 1203,340 1203,339 1204,340 1204,339',
    CMR:'1201,152 1202,152 1206,152'
  }
};
const links={RCR:['RotID','CrpID'],PRD:['CrpID'],ANM:['Whereabouts'],APR:['AnmID'],
  MAN:['ProducedAtSite'],CFR:['CrpID','FrtID'],CMR:['CrpID','ManID']};
function studyStructure(d){
  const ref=manifests[d.farmId];
  requireStudy(ref&&d.provenance?.doi===doi&&d.provenance?.farmDBSHA256===database,
    '仅限 2019 越南案例数据结构 / Requires the Vietnam 2019 study dataset');
  for(const [key,[lo,hi]] of Object.entries(ref.ranges)){
    const rows=d.tables[key], id=key[0]+key.slice(1).toLowerCase()+'ID';
    requireStudy(Array.isArray(rows)&&rows.length===hi-lo+1&&rows.every(r=>r[id]>=lo&&r[id]<=hi),
      key+': 研究数据行不完整或编号已变 / Missing or renumbered study rows');
    if(links[key]){
      const shape=[...rows].sort((a,b)=>a[id]-b[id])
        .map(r=>links[key].map(k=>r[k]===''?'-':r[k]).join(',')).join(' ');
      requireStudy(shape===ref[key],key+': 关联、粪肥场所或畜群场所时间已变 / Links or location records changed');
    }
  }
}

// The origin is application state, never a field to accept from imported JSON.
// An import is always a scenario, even if all its input bytes match the bundle.
export async function verifySoilStudyInput(document,{origin}={}){
  const unknown={inputKind:'scenario',matchesBundledDocument:false};
  const ref=manifests[document?.farmId];
  if(origin!=='bundled'||!ref||!globalThis.crypto?.subtle) return unknown;
  try{
    if(await digest(document)!==ref.digest) return unknown;
    return {inputKind:'matches-bundled-input',matchesBundledDocument:true};
  }catch{return unknown;}
}

const elements=['N','P','K'];
const labels={N:'氮',P:'磷',K:'钾'};
const rows=[
  ['OmBalance','全场有机质收支','Farm organic matter balance','kg OM/year'],
  ['OmBalancePerHa','单位面积有机质收支','Organic matter balance per ha','kg OM/ha/year'],
  ...elements.flatMap(k=>[
    ['Residual'+k,'土壤'+labels[k]+'收支余项','Soil '+k+' residual','kg '+k+'/year'],
    ['Residual'+k+'PerHa','单位面积土壤'+labels[k]+'收支余项','Soil '+k+' residual per ha','kg '+k+'/ha/year']
  ]),
  ['VolatilizedN','排泄、储存和施用挥发氮','Nitrogen volatilized through all three stages','kg N/year'],
  ['ManureProductionN2O','粪肥产生直接氧化亚氮','N₂O from manure production','kg N₂O/year'],
  ['ManureApplicationN2O','粪肥施用直接氧化亚氮','N₂O from manure application','kg N₂O/year'],
  ['ManureVolatilizationN2O','粪肥挥发间接氧化亚氮','Indirect N₂O from manure volatilization','kg N₂O/year'],
  ['ManureN2OSubtotal','粪肥氧化亚氮排放小计','Manure N₂O subtotal','kg CO₂eq/year']
];
class NotSupported extends Error {}
function requireStudy(condition,reason) {
  if(!condition) throw new NotSupported(reason);
}
function read(row,key,lo=0,hi=Infinity) {
  const v=row?.[key];
  requireStudy(Number.isFinite(v)&&v>=lo&&v<=hi, key+': 缺失或超出范围 / Missing or out of bounds');
  return v;
}
function fraction(row,key){return read(row,key,0,1);}
function pct(row,key){return read(row,key,0,100)/100;}
function finite(v,key){
  requireStudy(Number.isFinite(v),key+': 数值不可用 / Non-finite result');
  return v;
}
function positive(v,key){
  requireStudy(Number.isFinite(v)&&v>0,key+': 需要正数 / Positive value required');
  return v;
}
function requireZero(row,keys){
  for(const k of keys) requireStudy(row[k]===0,k+': 仅支持明确为零 / Must explicitly be zero');
}
const sum=(list,fn)=>list.reduce((s,r)=>s+fn(r),0);

function inputs(t,a){
  for(const name of ['PRD','MAN','FRT','CFR','ANM','APR','ARR','CMR']){
    requireStudy(Array.isArray(t[name])&&(['ARR','CMR'].includes(name)||t[name].length>0),
      name+': 数据表缺失或为空 / Missing or empty table');
  }
  const farm=t.FRM[0], env=t.ENV[0], A=positive(a.Areas.FarmSize.Area,'Farm area');
  requireStudy(farm.CalculateDMD===true&&farm.EnergySystem==='NE'&&farm.EnergyUnit==='VEM',
    '仅按 VEM 自动计算消化率 / Requires VEM with automatic digestibility');
  requireZero(env,['ErosionAmount']);
  requireStudy(t.ARR.length===0,'暂不支持畜群替代 / Herd replacement not supported');
  for(const r of t.CMR) requireZero(r,['Amount']);
  for(const r of t.FRT) { requireZero(r,['OMContent','ApplicationLoss']); positive(r.DMContent,'FRT.DMContent'); }
  const areas=new Map(a.Areas.ByCrop.map(x=>[x.CrpID,x.Area]));
  const cropped=new Set(t.PRD.map(x=>x.CrpID));
  const unlisted=[];
  for(const r of t.CRP) if(areas.get(r.CrpID)>0){
    requireZero(r,['NFixation']);
    if(!cropped.has(r.CrpID)){
      // Study DK includes a pond with area, no crop product and zero EOM.
      requireZero(r,['EffOrganicMatter']);
      unlisted.push(r.CrpID);
    }
  }
  const byId=new Map(t.PRD.map(r=>[r.PrdID,r]));
  const products=a.ProductAmounts.ByCropProduct.map(p=>{
    const d=p.DestinationsDM, r=byId.get(p.PrdID);
    requireStudy(!!d,'PRD: 产品分配无效 / Unresolved allocation');
    requireZero(d,['ToSoil','ToBedding','ToEnergyProduction']);
    const feed=read(d,'ToAnimals');
    if(read(p,'FreshKg')>0||read(p,'UsedDM')>0) positive(r.DMContent,'PRD.DMContent');
    if(feed>0) requireStudy(r.FeedEvaluationSystem==='SV; NE (VEM); DVE; DMD auto',
      'PRD: 饲料评价系统不匹配 / Unsupported feed system');
    return {r,feed,harvest:read(p,'ProducedDM'),ashSource:read(d,'ToBurning')+read(d,'ToFireWood')};
  });
  const herd=new Map(t.ANM.map(r=>[r.AnmID,r]));
  for(const r of t.ANM) {
    requireZero(r,['ReplacementRate']);
    if(r.AnmNumber>0&&read(r,'Weight')>0){
      const management=typeof r.FarmManagementString==='string'?r.FarmManagementString.split('@'):null;
      requireStudy(management?.length===24&&management.every(v=>v==='True'),
        'ANM: 仅支持全年管理 / Requires full-year management');
    }
  }
  const animals=t.APR.map(r=>{
    requireZero(r,['ToAnimals']);
    const h=herd.get(r.AnmID), fresh=read(r,'Production')*read(h,'AnmNumber')*365;
    if(fresh>0) positive(r.DMContent,'APR.DMContent');
    if(fresh>0) requireStudy(h.Carcass===100&&['Meat','Egg'].includes(r.ProductType)&&r.MarketableProportion===1&&h.Weight>0,
      'APR: 不支持该畜产品口径 / Unsupported animal product or yield basis');
    return {r,dm:fresh*pct(r,'DMContent')};
  });
  const man=t.MAN[0];
  const shared=['FractionOxic','HumificationCoeff','ExcretionLoss','ApplicationLoss',
    ...['Oxic','Anoxic'].flatMap(s=>['DegradationRate','MineralNLoss','MicrobialEff','MicrobialCN'].map(k=>k+s))];
  const sites=new Set();
  for(const r of t.MAN){
    requireStudy(['S','P','Y'].includes(r.ProducedAtSite)&&!sites.has(r.ProducedAtSite)&&r.ProportionAtSite===1&&r.FractionToSoil===1,
      'MAN: 需要每个地点单一粪肥且全部还田 / Requires one manure per site and full field return');
    sites.add(r.ProducedAtSite);
    requireZero(r,['FractionToBiogas','FractionToFirewood']);
    requireStudy(shared.every(k=>r[k]===man[k]),'MAN: 不同处理参数不可合并 / Nonuniform manure treatment');
  }
  // Only a pooled farm calculation. Never impute missing manure sites.
  for(const r of t.ANM) if(r.AnmNumber>0&&r.Weight>0){
    const raw=typeof r.Whereabouts==='string'?r.Whereabouts.split('|'):[];
    requireStudy(raw.length===4&&raw.every(v=>/^\d+(?:\.\d+)?$/.test(v))&&
      Math.abs(sum(raw,Number)-8760)<1e-7 && ['S','P','Y'].every((s,i)=>Number(raw[i])===0||sites.has(s)),
      'ANM: 场所时间或粪肥类型无效 / Invalid location hours or missing manure site');
  }
  return {A,env,products,animals,areas,man,unlisted};
}

function calculate(t,a){
  const {A,env,products,animals,areas,man:m,unlisted}=inputs(t,a);
  const flows={}, out={};
  for(const k of elements) {
    const content=r=>pct(r,k+'Content');
    const fertilizer=read(a.NutrientFlows,'Fertilizer'+k);
    const deposition=A*read(env,k+'Deposition');
    const nonSymbiotic=k==='N'?A*read(env,'NonSymbFixation'):0;
    const harvest=sum(products,p=>p.harvest*content(p.r));
    const feed=sum(products,p=>p.feed*content(p.r));
    const animalProduct=sum(animals,p=>p.dm*content(p.r));
    const ashReturn=k==='N'?0:sum(products,p=>p.ashSource*content(p.r));
    requireStudy(animalProduct<=feed,k+': 畜产品养分超出饲料供应 / Animal nutrients exceed feed');
    flows[k]={fertilizer,deposition,nonSymbiotic,harvest,feed,animalProduct,ashReturn};
  }
  let intakeDM=0, intakeN=0, manureOM=0;
  for(const {r,feed} of products) if(feed>0){
    const ingested=feed*(1-pct(r,'FeedLoss'));
    const dmd=(read(r,'VEM')+210)/1563;
    requireStudy(dmd<=1,'PRD: 干物质消化率超过 1 / Digestibility exceeds one');
    intakeDM+=ingested;
    intakeN+=ingested*pct(r,'NContent');
    // Excreted OM and unconsumed feed end in the same manure pool.
    manureOM+=(feed-ingested*dmd)*(1-pct(r,'AshContent'));
  }
  positive(manureOM,'Manure OM');
  const cp=625*positive(intakeN,'Feed N')/positive(intakeDM,'Feed dry matter');
  const dcp=.929-3.48/cp;
  requireStudy(dcp>=0&&dcp<=1,'蛋白质消化率无效 / Invalid protein digestibility');
  const fecalN=intakeN*(1-dcp), urineN=intakeN-flows.N.animalProduct-fecalN;
  requireStudy(urineN>=0,'饲料氮不足 / Insufficient digestible feed N');
  const feedLossN=flows.N.feed-intakeN;
  const organicN=.97*fecalN+feedLossN;
  const mineralN=.03*fecalN+urineN;
  const excretionLoss=mineralN*fraction(m,'ExcretionLoss');
  const mineralAfterExcretion=mineralN-excretionLoss;
  const producedN=organicN+mineralAfterExcretion;
  const ox=fraction(m,'FractionOxic');
  let release=0, storageLoss=0, degradation=0;
  for(const [suffix,share] of [['Oxic',ox],['Anoxic',1-ox]]){
    const decay=fraction(m,'DegradationRate'+suffix);
    const efficiency=fraction(m,'MicrobialEff'+suffix);
    const cn=positive(m['MicrobialCN'+suffix],'MicrobialCN'+suffix);
    requireStudy(efficiency<1,'微生物效率不可为 1 / Microbial efficiency must be below one');
    // Negative N release represents immobilization. Do not round or clamp it.
    release+=share*.5*decay*manureOM/(1-efficiency)*(organicN/(.5*manureOM)-efficiency/cn);
    storageLoss+=share*mineralAfterExcretion*fraction(m,'MineralNLoss'+suffix);
    degradation+=share*decay;
  }
  const mineralAtApplication=mineralAfterExcretion-storageLoss+release;
  requireStudy(mineralAtApplication>=0&&organicN-release>=0,
    '储存后矿质氮或有机氮为负 / Negative nitrogen pool after storage');
  const appliedN=producedN-storageLoss;
  const applicationLoss=mineralAtApplication*fraction(m,'ApplicationLoss');
  const volatilizedN=excretionLoss+storageLoss+applicationLoss;
  out.VolatilizedN=volatilizedN;
  for(const k of elements){
    const f=flows[k], key='Residual'+k;
    f.manureToSoil=f.feed-f.animalProduct-(k==='N'?volatilizedN:0);
    out[key]=f.fertilizer+f.deposition+f.nonSymbiotic-f.harvest+f.manureToSoil+f.ashReturn;
    out[key+'PerHa']=out[key]/A;
  }
  const g=positive(positive(env.TextureFactor,'TextureFactor')*read(env,'MoistPeriodPf35',0,365)/
    365*2**((read(env,'MeanTemperature',-Infinity)-9.5)/10),'Soil correction');
  const stock=A*pct(env,'ActiveOM')*positive(env.SoilDepth,'SoilDepth')*10000*positive(env.BulkDensity,'BulkDensity');
  const soilLoss=stock*pct(env,'OmDegradationRate')*g;
  const cropResidue=sum(t.CRP,r=>areas.get(r.CrpID)>0?areas.get(r.CrpID)*read(r,'EffOrganicMatter'):0)/g;
  const manureReturn=manureOM*(1-degradation)*fraction(m,'HumificationCoeff')/g;
  out.OmBalance=cropResidue+manureReturn-soilLoss;
  out.OmBalancePerHa=out.OmBalance/A;
  const trace={areaHa:A,flows,unlistedCropIDs:unlisted,feed:{intakeDM,intakeN,cp,dcp,feedLossN},
    manure:{fecalN,urineN,organicN,mineralN,excretionLoss,producedN,release,storageLoss,appliedN,applicationLoss,volatilizedN},
    om:{g,stock,soilLoss,cropResidue,manureOM,degradation,manureReturn}};
  for(const section of [out,...Object.values(flows),trace.feed,trace.manure,trace.om])
    for(const [k,v] of Object.entries(section)) finite(v,k);
  // Different coefficients by site cannot be applied to a pooled total.
  for(const [key,field,n] of [['ManureProductionN2O','ManureNitrogen_N2O_EF',producedN],
    ['ManureApplicationN2O','AppliedNitrogen_N2O_EF',appliedN],
    ['ManureVolatilizationN2O','Volatilization_N2O_EF',volatilizedN]]){
    const ef=m[field];
    if(Number.isFinite(ef)&&ef>=0&&ef<=1&&t.MAN.every(r=>r[field]===ef)&&Number.isFinite(n*ef*44/28))
      out[key]=n*ef*44/28;
  }
  const kg=out.ManureProductionN2O+out.ManureApplicationN2O+out.ManureVolatilizationN2O;
  if(Number.isFinite(kg*310)) out.ManureN2OSubtotal=kg*310;
  return {trace,out};
}

export function evaluateSoilStudy(document,{profile}={}){
  const a=evaluateAccounting(document);
  const result={engine:'FarmSystemDesign soil study',engineVersion:SOIL_STUDY_VERSION,native:false,
    scope:'study-only',inputKind:'scenario',referenceDataset:doi,profile:profile===SOIL_PROFILE?SOIL_PROFILE:null,farmId:document.farmId,
    referenceManual:'4.21.7 (2019-04-25)',modules:{SoilStudy:{}},metrics:[],trace:null,warnings:[]};
  let out={},reason;
  try{
    requireStudy(profile===SOIL_PROFILE,'需明确选择 2019 研究假设 / Explicit study profile required');
    studyStructure(document);
    const calc=calculate(document.tables,a.modules);
    out=calc.out; result.trace=calc.trace;
    result.warnings.push('限研究情景：按已列产品合并全场粪肥，燃烧与薪柴中的磷钾全量返田。 / Study only: listed products, pooled manure, full P/K ash return from burning and fuelwood.',
      '土壤收支余项不是实测淋失量。 / Residuals are not measured leaching.');
    if(document.tables.ANM.some(r=>typeof r.Whereabouts==='string'&&Number(r.Whereabouts.split('|')[3])>0))
      result.warnings.push('场外时数保留原记录；对已列饲料产生的粪肥不再按场外时数扣减。 / Off-farm hours as recorded; no second off-farm reduction of manure from listed feed.');
    if(calc.trace.unlistedCropIDs.length) result.warnings.push('未列作物产品的活动仅计入面积 / Area-only activities without crop products: '+calc.trace.unlistedCropIDs.join(', '));
  }catch(error){
    if(!(error instanceof NotSupported)) throw error;
    reason=error.message;
    result.warnings.push(reason);
  }
  for(const [name,labelZh,labelEn,unit] of rows){
    const value=Number.isFinite(out[name])?out[name]:null;
    result.modules.SoilStudy[name]=value;
    result.metrics.push({key:'SoilStudy.'+name,label:labelZh+' / '+labelEn,labelZh,labelEn,source,unit,
      value,status:value===null?'unavailable':'finite',reason:value===null?
        reason||'粪肥排放系数缺失、不一致或无效 / Missing, nonuniform or invalid manure emission factors':null});
  }
  return result;
}

