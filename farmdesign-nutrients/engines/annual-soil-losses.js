/**
 * Annual signed NutrientFlow.SoilLosses, limited 4.21.7.0 bookkeeping.
 * Rebuild both soil and farm boundaries from one document. No saved results,
 * external pool totals, substituted farm balances or solver inputs.
 */
import {activeIndicators} from '../../src/farmdesign/native-decision-contract.js';
import {evaluateManureDryMatter,MANURE_DM_SCHEMA,MANURE_DM_SCOPE,MANURE_DM_UNIT} from './manure-dry-matter.js';
import {SITE_SCHEMA,SITE_UNITS} from '../../src/farmdesign/annual-manure-sites.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../../src/farmdesign/annual-feed-intake.js';
import {evaluateAnimalProductFlows,ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS} from './animal-product-flows.js';
import {evaluateCropProductFlows} from './crop-product-flows.js';
import {evaluateBeddingToManure,BEDDING_DECLARATION} from './bedding-to-manure.js';
import {evaluateDirectNpk,NPK_DIRECT_DECLARATION,NPK_DIRECT_UNITS} from './native-npk-direct.js';
import {evaluateFertilizerImports} from './fertilizer-imports.js';
import {evaluateFarmGateNpk,FARM_GATE_SCHEMA,FARM_GATE_SCOPE,FARM_GATE_UNITS,FARM_GATE_ASSUMPTIONS} from './annual-farm-gate.js';

export const SOIL_LOSS_SCHEMA='FarmSystemDesign.AnnualSoilLosses.v1';
export const SOIL_LOSS_SCOPE='annual-elemental-soil-residual-mixed-farm-all-to-soil';
export const SOIL_LOSS_UNITS=Object.freeze({...FARM_GATE_UNITS,...SITE_UNITS,
 herdIntakeFactor:FEED_INTAKE_UNITS.herdIntakeFactor,grazingDuration:FEED_INTAKE_UNITS.grazingDuration,
 structure:FEED_INTAKE_UNITS.cropStructure,saturation:FEED_INTAKE_UNITS.cropSaturation,
 digesterCarbon:'45% of crop organic matter entering digestion',
 ratios:'storage, degradation, mineral N, microbial efficiency and losses as 0–1 fractions',
 microbialCN:'mass C per mass N',limits:'kg element/ha/year'});
export const SOIL_LOSS_ASSUMPTIONS=Object.freeze({...FARM_GATE_ASSUMPTIONS,
 herd:'reviewed annual hours, periods and site fractions',
 pools:'all own manure to soil; bedding and crop feed losses to one reviewed pool',
 returns:'raw crop returns; crop-only digestion; no field-specific own manure',
 signed:'4.21.7.0 signed release and digestate terms; not measured losses'});
export const SOIL_LOSS_ROWS=Object.freeze([
 ['SoilLosses','土壤收支残差','Soil budget residual'],
 ['GreenManure','作物直接还土净量','Net direct crop returns'],
 ['CropProductsToManure','作物进入粪肥及消化液','Crop material in manure and digestate'],
 ['OwnManure','场内粪肥净项','Net own-manure term'],
 ['TotalManure','含购肥的粪肥净项','Net manure incl. purchased fertilizer']
].map(Object.freeze));
const elements=['N','P','K'];
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const guard=(ok,code)=>{if(!ok)throw Object.assign(new Error('Soil budget: '+code),{code});};
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER&&(x===0||Math.abs(x)>=2**-1022);
const mass=x=>finite(x)&&x>=0;
const fraction=x=>mass(x)&&x<=1;
function checked(x){guard(finite(x),'loss-arithmetic');return x;}
const near=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12;
const exact=(obj,shape)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&
 Object.keys(obj).length===Object.keys(shape).length&&Object.entries(shape).every(([k,v])=>Object.hasOwn(obj,k)&&obj[k]===v);
const pick=(source,keys)=>Object.fromEntries(keys.map(k=>[k,source[k]]));
function combine(xs){
 if(xs.includes(null))return null;
 return xs.reduce((sum,x)=>checked(sum+checked(x)),0);
}
function pair(report,key,e,area){
 const [a,b]=['','PerHa'].map(suffix=>report.metrics.find(m=>m.key===key+'.'+e+suffix));
 guard(a?.unit==='kg '+e+'/year'&&b?.unit==='kg '+e+'/ha/year','loss-unit');
 if(a.status==='unavailable'||b.status==='unavailable')return null;
 guard(a.status==='finite'&&b.status==='finite'&&finite(a.value)&&finite(b.value)&&
  near(a.value/area,b.value),'loss-pair');
 return a.value;
}
function components(d,c){
 guard(c?.schema===SOIL_LOSS_SCHEMA&&c.farmId===d?.farmId&&c.coverage===SOIL_LOSS_SCOPE&&
  exact(c.units,SOIL_LOSS_UNITS)&&exact(c.assumptions,SOIL_LOSS_ASSUMPTIONS),'loss-confirmation');
 guard(Object.keys(c).every(k=>['schema','farmId','coverage','units','assumptions','areaHa','tableCounts',
  'dormantHerdIds','nonProductActivityIds','unallocatedFullSelfSupplyProductIds','digestion','zeroWeightIds',
  'blankSystemIds','beddingManureId','checkSavedLimits','limitUnits'].includes(k))&&
  (!Object.hasOwn(c,'checkSavedLimits')||typeof c.checkSavedLimits==='boolean'),'loss-confirmation');
 const {areaHa,tableCounts,nonProductActivityIds,unallocatedFullSelfSupplyProductIds}=c;
 const shared={nonProductActivityIds,unallocatedFullSelfSupplyProductIds};
 // First enforce the same closed farm boundary, 24-table ancestry and
 // household/fuel restrictions. Compare to this calculation only at the end.
 const gate=evaluateFarmGateNpk(d,{schema:FARM_GATE_SCHEMA,coverage:FARM_GATE_SCOPE,units:FARM_GATE_UNITS,
  assumptions:FARM_GATE_ASSUMPTIONS,areaHa,tableCounts,dormantHerdIds:c.dormantHerdIds,...shared});
 const animal={schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,
  tableCounts,areaHa,digestion:c.digestion,...shared};
 const sites=evaluateManureDryMatter(d,{schema:MANURE_DM_SCHEMA,farmId:d.farmId,units:MANURE_DM_UNIT,
  allToSoilReviewed:true,beddingAndFeedLossReviewed:true,beddingManureId:c.beddingManureId,animal,
  intake:{schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,
   units:FEED_INTAKE_UNITS,tableCounts,certifiedNoProductCropIds:nonProductActivityIds},
  site:{schema:SITE_SCHEMA,farmId:d.farmId,annualHoursReviewed:true,poolSharesReviewed:true,units:SITE_UNITS,
   zeroWeightIds:c.zeroWeightIds,blankSystemIds:c.blankSystemIds}});
 const animals=evaluateAnimalProductFlows(d,animal);
 const cropLedger={schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
  tableCounts:pick(tableCounts,['ROT','RCR','CRP','PRD']),...shared};
 const bedding=evaluateBeddingToManure(d,cropLedger),crops=evaluateCropProductFlows(d,cropLedger);
 const direct=evaluateDirectNpk(d,{schema:NPK_DIRECT_DECLARATION,coverage:'complete-same-farm-year-npk-components',
  units:NPK_DIRECT_UNITS,areaHa,tableCounts:pick(tableCounts,['FRM','ENV','ROT','RCR','CRP','PRD']),
  nonProductActivityIds,unallocatedSelfSupplyIds:unallocatedFullSelfSupplyProductIds});
 const imports=evaluateFertilizerImports(d,gate.areaHa);
 guard([gate,animals,bedding,crops,direct,imports].every(r=>r.native===false&&near(r.areaHa,gate.areaHa))&&
  sites.scope===MANURE_DM_SCOPE&&sites.unit===MANURE_DM_UNIT&&sites.farmId===d.farmId&&sites.native===false&&
  [gate,sites,animals,direct].every(x=>x.searchEligible===false),'loss-scope');
 guard(near(sites.total.AmountProduced,pair(animals,'AnimalsToManure','DM',gate.areaHa))&&
  near(sites.total.AmountBedding,bedding.modules.BeddingToManure.DM),'loss-manure-dm');
 return {gate,sites,animals,bedding,crops,direct,imports};
}
function cropReturns(t){
 const areas=new Map(t.CRP.map(c=>[c.CrpID,0]));
 for(const row of t.RCR)areas.set(row.CrpID,checked(areas.get(row.CrpID)+row.Area));
 const gross={N:0,P:0,K:0},energy={N:0,P:0,K:0,C:0,DM:0};
 let validRoute=true;
 for(const r of t.PRD){
  // Bedding has already validated all seven raw uses, yield, ash and N/P/K.
  const denominator=combine(uses.map(k=>r[k]));
  const dry=checked(areas.get(r.CrpID)*r.FreshYield*r.DMContent/100);
  const part=k=>r.FullSelfSupply?(denominator?checked(dry*(r[k]/denominator)):0):r[k];
  const soil=part('ToSoil'),dig=part('ToEnergyProduction');
  guard((!r.FullSelfSupply||!dry||((!r.ToSoil||soil>0)&&(!r.ToEnergyProduction||dig>0))),'loss-arithmetic');
  if(dig&&!fraction(r.DegradationRateEP))validRoute=false;
  energy.DM=checked(energy.DM+dig);
  // The crop-only digestion calculation uses 45% of incoming organic mass.
  // This is not the 50% used for bedding and excreta.
  energy.C=checked(energy.C+dig*(1-r.AshContent/100)*.45);
  for(const e of elements){
   gross[e]=checked(gross[e]+soil*r[e+'Content']/100);
   energy[e]=checked(energy[e]+dig*r[e+'Content']/100);
  }
 }
 const f=t.FRM[0],factor=f.Deposition_N2O_EF;
 const deduction=fraction(factor)?checked(gross.N*factor):null;
 const green={...gross,N:deduction===null?null:checked(gross.N-deduction)};
 // Do not extrapolate this empirical split to different digester settings
 // or to manure fermentation. The digestate term can be signed.
 const valid=!energy.DM||(validRoute&&f.BioEnergyMicrobialEff===.35&&f.BioEnergyMicrobialCtoN===12&&
  f.NLossDigestionEP===.015&&f.NLossDigestateAppl===.05);
 const mineralN=!valid?null:!energy.DM?0:checked((energy.N-energy.C*f.BioEnergyMicrobialEff/
  f.BioEnergyMicrobialCtoN)/(1-f.BioEnergyMicrobialEff));
 const adjustmentN=mineralN===null?null:!energy.DM?0:checked(mineralN*f.NLossDigestateAppl);
 return {gross,green,deduction,energy,mineralN,adjustmentN,validRoute};
}
function purchaseTerms(t,imports,area){
 const rows=imports.modules.FertilizerImports.ByFertilizer;
 const blocked=imports.zeroDryMatterIds.length?'loss-zero-dm':t.CFR.length?'loss-field-fertilizer':
  !rows?.length||rows.length!==t.FRT.length||rows.some((x,i)=>x.FrtID!==t.FRT[i].FrtID||
   !mass(x.ImportedKg)||!x.ImportedKg||!mass(x.ImportedDM)||!x.ImportedDM)?'loss-purchase':null;
 const gross=Object.fromEntries(elements.map(e=>[e,blocked?null:pair(imports,'FertilizerImports',e,area)]));
 const fertilizer=blocked?[]:rows.map((x,i)=>{
  const f=t.FRT[i];
  const NLossApplic=mass(x.N)&&fraction(f.FractionMineralNitrogen)&&fraction(f.ApplicationLoss)?
   checked(x.N*f.FractionMineralNitrogen*f.ApplicationLoss):null;
  return {id:x.FrtID,NLossApplic};
 });
 return {blocked,gross,fertilizer,lossN:blocked?null:combine(fertilizer.map(v=>v.NLossApplic))};
}
const lossRates=['ExcretionLoss','ApplicationLoss','FractionOxic','MineralNLossOxic',
 'MineralNLossAnoxic','DegradationRateOxic','DegradationRateAnoxic'];
function nitrogenPool(r,C,organic,mineral){
 if(!mass(C)||!mass(organic)||!mass(mineral)||!lossRates.every(k=>fraction(r[k])))return null;
 const NLossExcretion=checked(mineral*r.ExcretionLoss);
 let NReleaseStor=0,NLossStorage=0;
 for(const [suffix,w] of [['Oxic',r.FractionOxic],['Anoxic',1-r.FractionOxic]]){
  const eff=r['MicrobialEff'+suffix],ratio=r['MicrobialCN'+suffix];
  if(!fraction(eff)||eff===1||!mass(ratio)||ratio===0)return null;
  const release=w*r['DegradationRate'+suffix]/(1-eff)*(organic-C*eff/ratio);
  NReleaseStor=checked(NReleaseStor+checked(release));
  NLossStorage=checked(NLossStorage+w*(mineral-NLossExcretion)*r['MineralNLoss'+suffix]);
 }
 // Preserve signed net release. A negative applied pool is outside scope.
 const preApplication=checked(mineral-NLossExcretion-NLossStorage+NReleaseStor);
 const OrganicN=checked(organic-NReleaseStor);
 if(preApplication<0||OrganicN<0)return null;
 const NLossApplic=checked(preApplication*r.ApplicationLoss),MineralN=checked(preApplication-NLossApplic);
 return {NLossExcretion,NReleaseStor,NLossStorage,NLossApplic,OrganicN,MineralN,N:checked(OrganicN+MineralN)};
}
function manurePools(t,sites,animal,bedding,feed){
 const cp=mass(feed.N)&&feed.DM>0?checked(625*feed.N/feed.DM):null;
 const dcp=cp>0?checked(.929-3.48/cp):null;
 const fecalN=fraction(dcp)?checked(feed.N*(1-dcp)):null;
 const urineN=mass(fecalN)&&mass(animal.N)?checked(animal.N-fecalN):null;
 const usable=mass(urineN)&&mass(animal.C)&&animal.DM>0;
 const pools=sites.pools.map(({manureId:id,site,share,beddingShare:w})=>{
  const r=t.MAN.find(m=>m.ManID===id);
  const mixed=k=>mass(animal[k])?checked(share*animal[k]+w*bedding[k]):null;
  const nitrogen=usable?nitrogenPool(r,mixed('C'),checked(share*.97*fecalN+w*bedding.N),
   checked(share*(urineN+.03*fecalN))):null;
  return {id,site,share,beddingShare:w,P:mixed('P'),K:mixed('K'),nitrogen};
 });
 const stage=k=>combine(pools.map(p=>p.nitrogen?.[k]??null));
 return {pools,stages:{excretion:stage('NLossExcretion'),storage:stage('NLossStorage'),
  release:stage('NReleaseStor'),application:stage('NLossApplic')}};
}
function activeLimits(d,c,metrics){
 if(c.checkSavedLimits!==true)return [];
 guard(c.limitUnits==='elemental-kg-per-ha-per-year','loss-limit-basis');
 const bounds=[];
 for(const row of activeIndicators(d)){
  if(!row.constraint||row.entity!=='sNPK'||row.name!=='NutrientFlow.SoilLosses'||!elements.includes(row.variable))continue;
  const {value,unit,reason}=metrics.find(x=>x.key==='SoilLosses.'+row.variable+'PerHa');
  bounds.push({id:row.id,key:row.key,minimum:row.minimum,maximum:row.maximum,value,unit,reason,
   status:value===null?'unavailable':value<row.minimum?'below':value>row.maximum?'above':'within'});
 }
 return bounds;
}
// Farm DESIGN Manual 4.21.7, pp. 38–39. Annual output / annual input;
// a percentage is intensive already. Do not create a second per-ha record.
// These are descriptive component ratios, not constraints or search scores.
function componentEfficiencies(e,{animals,crops,gate,crop,values,area,vol,balance,excretion,uptake,block}){
 const {inputs}=gate.trace.find(x=>x.element===e);
 const a=k=>pair(animals,k,e,area),p=k=>pair(crops,'CropProductFlows.'+k,e,area);
 const sum=(...xs)=>{
  if(!xs.every(mass))return null;
  const total=xs.reduce((s,v)=>s+v,0);
  return mass(total)?total:null;
 };
 // Keep questionable ratios out without erasing an independent soil result.
 const out=(key,output,input,verified,reason)=>{
  const valid=verified&&mass(input)&&mass(output);
  const raw=valid&&input>0?output/input*100:null;
  const value=mass(raw)&&(!output||raw>0)?raw:null;
  return {key,element:e,unit:'%',massUnit:'kg '+e+'/year',output:valid?output:null,input:valid?input:null,
   value,status:value===null?'unavailable':'finite',
   reason:value!==null?null:!valid?reason:input===0?'ratio-zero-input':'loss-reconciliation'};
 };
 const fromFeed=p('CropProductsToAnimals'),reused=a('AnimalProductsToAnimals');
 const herdIn=sum(fromFeed,reused);
 const herdOut=sum(reused,a('AnimalProductsToHousehold'),a('ExportAnimalProducts'));
 const herdOK=near(herdIn,a('FeedToAnimals'))&&near(herdIn,sum(herdOut,excretion));
 // CropProductsToManure already contains bedding, lost feed and crops sent
 // to digestion. Under this profile all manure stays on the farm.
 const manureIn=sum(excretion,inputs.ImportManure,values.CropProductsToManure);
 const manureOut=values.TotalManure,loss=e==='N'?vol:0;
 const manureOK=near(manureIn,sum(manureOut,loss));
 const sym=e==='N'?inputs.Fixation:0,other=e==='N'?inputs.NonSymbFixation:0;
 const soilIn=sum(manureOut,sym,other,inputs.Deposition);
 const transfers=sum(p('ExportCropProducts'),p('CropProductsToHousehold'),fromFeed,values.CropProductsToManure);
 const purchases=p('ImportCrops');
 const soilOut=mass(transfers)&&mass(purchases)?transfers-purchases:null;
 // Independent checks: net crop output + gross direct returns = net uptake
 // plus symbiotic fixation. At the gate, net crop output + farm surplus =
 // soil inputs plus N volatilization. Neither check substitutes for a term.
 const soilOK=manureOK&&finite(values.SoilLosses)&&finite(balance)&&mass(soilOut)&&
  near(sum(soilOut,crop.gross[e]),sum(uptake,sym))&&near(soilOut+balance,sum(soilIn,loss));
 return [
  out('AnimalEfficiency',herdOut,herdIn,herdOK,'ratio-herd'),
  out('ManureEfficiency',manureOut,manureIn,manureOK,manureOut===null?block:'loss-reconciliation'),
  out('SoilCropEfficiency',soilOut,soilIn,soilOK,values.SoilLosses===null?block:
   finite(soilOut)&&soilOut<0?'ratio-crop-deficit':'loss-reconciliation')
 ];
}

export function evaluateAnnualSoilLosses(document,claim){
 const d=structuredClone(document),c=structuredClone(claim);
 const {gate,sites,animals,bedding,crops,direct,imports}=components(d,c);
 const t=d.tables,area=gate.areaHa;
 const animal=Object.fromEntries(['DM','C',...elements].map(e=>[e,pair(animals,'AnimalsToManure',e,area)]));
 const feed={N:pair(animals,'FeedToAnimals','N',area),DM:pair(animals,'FeedToAnimals','DM',area)};
 const bed=bedding.modules.BeddingToManure;
 const crop=cropReturns(t),purchase=purchaseTerms(t,imports,area);
 const {pools,stages}=manurePools(t,sites,animal,bed,feed);
 const terms={...pick(stages,['excretion','storage','application']),fertilizer:purchase.lossN,digestate:crop.adjustmentN};
 const rawVol=combine(Object.values(terms)),vol=mass(rawVol)?rawVol:null;
 const volBlock=purchase.blocked||(crop.adjustmentN===null?'loss-digester':purchase.lossN===null?
  'loss-fertilizer-n':'loss-pools');
 const metrics=[],trace=[];
 function add(key,e,total,why){
  for(const rate of [false,true]){
   const value=total===null?null:checked(rate?total/area:total);
   guard(!total||value!==0,'loss-arithmetic');
   metrics.push({key:key+'.'+e+(rate?'PerHa':''),unit:'kg '+e+(rate?'/ha/year':'/year'),value,
    status:value===null?'unavailable':'finite',reason:value===null?why:null});
  }
 }
 for(const e of elements){
  const n=e==='N',get=k=>pair(direct,k,e,area);
  const Deposition=get('Deposition'),UptakeCrops=get('UptakeCrops'),Erosion=get('Erosion');
  const GreenManure=crop.green[e];
  if(!n)guard(near(GreenManure,get('GreenManure')),'loss-green-reconciliation');
  const CropProductsToManure=crop.validRoute?combine([bed[e],crop.energy[e]]):null;
  const OwnManure=combine([animal[e],CropProductsToManure,n?(vol===null?null:-vol):0]);
  const TotalManure=combine([OwnManure,purchase.gross[e]]);
  const inputs={Deposition,...(n?{NonSymbFixation:get('NonSymbFixation')}:{}),GreenManure,TotalManure};
  const outputs={UptakeCrops,Erosion};
  const incoming=combine(Object.values(inputs)),outgoing=combine(Object.values(outputs));
  const residual=mass(incoming)&&mass(outgoing)&&mass(UptakeCrops)?checked(incoming-outgoing):null;
  // Two distinct reconstructions must close. Neither is a fallback for the
  // other. In particular an incomplete feed/household path cannot be masked.
  const balance=pair(gate,'Balance',e,area);
  const viaGate=balance===null||!mass(Erosion)||(n&&(vol===null||crop.deduction===null))?null:
   checked(balance-Erosion-(n?vol+crop.deduction:0));
  const applied=combine(pools.map(p=>n?p.nitrogen?.N??null:p[e]));
  const viaPools=combine([applied,crop.validRoute?crop.energy[e]:null,purchase.gross[e],
   n?(purchase.lossN===null?null:-purchase.lossN):0,n?(crop.adjustmentN===null?null:-crop.adjustmentN):0]);
  const manureOK=mass(OwnManure)&&mass(TotalManure)&&near(viaPools,TotalManure);
  const SoilLosses=manureOK&&near(residual,viaGate)?residual:null;
  const block=purchase.blocked||(!crop.validRoute?'loss-digester':n&&vol===null?volBlock:
   !mass(animal[e])?'loss-excretion':!mass(purchase.gross[e])?'loss-purchase':!manureOK?'loss-reconciliation':
    !mass(UptakeCrops)?'loss-uptake':residual===null?'loss-direct':'loss-reconciliation');
  // Do not present a dependent subtotal when a cross-check fails.
  const values={SoilLosses,GreenManure,CropProductsToManure,
   OwnManure:mass(OwnManure)&&(TotalManure===null||manureOK)?OwnManure:null,
   TotalManure:manureOK?TotalManure:null};
  inputs.TotalManure=values.TotalManure;
  const efficiencies=componentEfficiencies(e,{animals,crops,gate,crop,values,area,vol,balance,
   excretion:animal[e],uptake:UptakeCrops,block});
  // Native TotalLosses is the signed soil residual plus the volatilization term.
  // Erosion is already deducted in the residual. Do not add it back.
  const totalLosses=SoilLosses===null||(n&&vol===null)?null:checked(SoilLosses+(n?vol:0));
  trace.push({element:e,inputs,outputs,efficiencies,totalLosses,manure:{AnimalsToManure:animal[e],BeddingToManure:bed[e],
   CropProductsToFermentation:crop.validRoute?crop.energy[e]:null,ImportManure:purchase.gross[e]},
   reconciliation:{farmBalance:balance,viaGate,viaPools},...(n?{terms}:{})});
  for(const [key] of SOIL_LOSS_ROWS)add(key,e,values[key],
   key==='GreenManure'?'loss-direct':key==='CropProductsToManure'?'loss-digester':block);
  if(n)add('Volatilization','N',vol,volBlock);
 }
 return {farmId:d.farmId,scope:SOIL_LOSS_SCOPE,areaHa:area,referenceVersion:'4.21.7.0',engineVersion:'0.1.0',
  native:false,nativeParity:false,searchEligible:false,wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',
  metrics,trace,pools,stages,fertilizer:purchase.fertilizer,digestateMineralN:crop.mineralN,
  greenManureNDeduction:crop.deduction,bounds:activeLimits(d,c,metrics)};
}
