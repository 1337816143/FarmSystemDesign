/**
 * Convert the independent annual animal-product ledger into transfer amounts.
 * No original outputs are consumed. Feed at the animal boundary already excludes
 * crop feed losses. Dry matter and carbon do not follow the N/P/K residual.
 */
import {evaluateAnnualAnimalProducts} from '../../src/farmdesign/annual-structure.js';
import {APR_DECLARATION,APR_PROFILE,APR_SCOPE,APR_UNITS} from '../../src/farmdesign/annual-animal-products-contract.js';
import {evaluateCropProductFlows} from './crop-product-flows.js';
import {BEDDING_DECLARATION} from './bedding-to-manure.js';

export const ANIMAL_FLOW_VERSION='0.1.0';
export const ANIMAL_FLOW_SCHEMA='FarmSystemDesign.AnimalProductFlowDeclaration.v1';
export const ANIMAL_FLOW_SCOPE='annual-animal-products-feed-and-pre-storage-excreta-only';
export const ANIMAL_FLOW_UNITS=Object.freeze({...APR_UNITS,area:'ha',freshCropYield:'kg fresh/ha/year',
  cropUses:'kg DM/year or relative weights for full self-supply',feedLoss:'percent crop feed before intake',
  dryMatter:'percent fresh mass',ashAndElements:'percent dry matter',carbon:'half of organic matter'});
export const ANIMAL_FLOW_COMPONENTS=Object.freeze(['DM','OM','C','N','P','K']);
export const ANIMAL_FLOW_NAMES=Object.freeze({
  AnimalProductsToAnimals:Object.freeze(['用于饲喂的畜产品','Animal products used as feed']),
  AnimalProductsToHousehold:Object.freeze(['家庭自用的自产畜产品','Farm-produced animal products for the household']),
  AnimalProductImportToHousehold:Object.freeze(['家庭所需的外购畜产品','Animal products needed from outside the farm for the household']),
  ExportAnimalProducts:Object.freeze(['畜产品可外供余量','Animal product surplus available for export']),
  FeedToAnimals:Object.freeze(['进入畜群的饲料总量','Total feed reaching the herd']),
  AnimalsToManure:Object.freeze(['进入粪尿的干物质与养分','Dry matter and nutrients in livestock excreta'])
});
const names=Object.keys(ANIMAL_FLOW_NAMES);
export const ANIMAL_FLOW_KEYS=Object.freeze(names.flatMap(k=>ANIMAL_FLOW_COMPONENTS.map(e=>k+'.'+e)));
const check=(ok,code)=>{if(!ok)throw Object.assign(new Error('Annual animal transfers: '+code),{code});};
const quantity=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(v)&&v>=0&&v<=max;
const mass=v=>{check(quantity(v),'transfer-overflow');return v;};
const empty=()=>Object.fromEntries(ANIMAL_FLOW_COMPONENTS.map(e=>[e,0]));
function add(flow,kg,p){
  if(kg===0)return;
  check(quantity(kg)&&quantity(p.DMContent,100)&&p.DMContent>0,'transfer-DM');
  const DM=mass(kg*(p.DMContent/100));
  check(DM>0,'transfer-DM');
  const percent=v=>quantity(v,100)?mass(DM*(v/100)):null;
  const OM=quantity(p.AshContent,100)?mass(DM*(1-p.AshContent/100)):null;
  const terms={DM,OM,C:OM===null?null:OM*.5,N:percent(p.NContent),P:percent(p.PContent),K:percent(p.KContent)};
  for(const [k,v] of Object.entries(terms))flow[k]=v===null||flow[k]===null?null:mass(flow[k]+v);
}
const feedUses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const automaticProfiles=new Map([
 ['SV; NE (VEM); DVE; DMD auto',energy=>(energy+210)/1563],
 ['DMI; ME (MCal); CP; DMD auto',energy=>energy*4.184/15],
 ['DMI; ME (MJ); CP; DMD auto',energy=>energy/15],
 ['SV; TDN (g/kg); CP; DMD auto',energy=>energy/1000]
]);
// FarmDESIGN stores the selected energy value in PRD.VEM for all four systems.
// A blank evaluation label or a literal zero needs separate user review.
export function digestionProfile(t){
  const farm=t.FRM?.[0];
  if(!farm||farm.CalculateDMD!==true)return null;
  const {IntakeSystem:intake,EnergySystem:system,EnergyUnit:unit,ProteinSystem:protein}=farm;
  if(![intake,system,unit,protein].every(v=>typeof v==='string'))return null;
  const basis=intake+'; '+system+' ('+unit+'); '+protein+'; DMD auto';
  if(!automaticProfiles.has(basis))return null;
  const cropArea=new Map();
  for(const field of t.RCR)cropArea.set(field.CrpID,(cropArea.get(field.CrpID)||0)+field.Area);
  const blanks=[],zeros=[],feeds=[];
  for(const row of t.PRD){
    if(!(row.ToAnimals>0))continue;
    let feed=row.ToAnimals;
    if(row.FullSelfSupply){
      const total=feedUses.reduce((sum,k)=>sum+row[k],0);
      feed=(cropArea.get(row.CrpID)||0)*row.FreshYield*(row.DMContent/100)*(row.ToAnimals/total);
    }
    if(!quantity(feed))return null;
    if(!feed)continue;
    if(row.FeedEvaluationSystem==='')blanks.push(row.PrdID);
    else if(row.FeedEvaluationSystem!==basis)return null;
    const energy=row.VEM;
    if(!quantity(energy))return null;
    if(energy===0)zeros.push(row.PrdID);
    feeds.push({feed,row,digestibility:Math.min(.95,automaticProfiles.get(basis)(energy))});
  }
  if(!feeds.length||blanks.length+zeros.length>250)return null;
  const milk=t.APR.filter(row=>row.ToAnimals>0);
  if(milk.some(row=>!['VEM','MCal'].includes(unit)||row.FeedEvaluationSystem!==basis||
        typeof row.ProductType!=='string'||row.ProductType.toLowerCase()!=='milk'||row.FullSelfSupply!==false))return null;
  return {basis,unit,feeds,blanks,zeros,milk};
}
function fecalMatter(t,review){
  const p=digestionProfile(t);
  if(!p)return {reason:'transfer-no-dmd-profile'};
  const same=(arr,required)=>Array.isArray(arr)&&arr.length===required.length&&
    new Set(arr).size===arr.length&&required.every(id=>arr.includes(id));
  if(!review||review.basis!==p.basis||review.confirmed!==true||!same(review.blankIds,p.blanks)||
      !same(review.zeroIds,p.zeros))return {reason:'transfer-confirm-dmd'};
  let DM=0,OM=0;
  function accrue(kg,row){
    DM=mass(DM+mass(kg));
    OM=OM===null||!quantity(row.AshContent,100)?null:mass(OM+kg*(1-row.AshContent/100));
  }
  for(const {feed,row,digestibility} of p.feeds)
    accrue(feed*(1-row.FeedLoss/100)*(1-digestibility),row);
  // The 4.21.7 archive includes re-fed farm milk DM fully here, despite the
  // separate APR feed table's DMD placeholder of 1. Not a physiological estimate.
  for(const row of p.milk)accrue(row.ToAnimals*(row.DMContent/100),row);
  return {DM,OM,C:OM===null?null:OM*.5,reason:''};
}

export function evaluateAnimalProductFlows(document,declaration){
  const d=structuredClone(document),c=structuredClone(declaration);
  check(c?.schema===ANIMAL_FLOW_SCHEMA&&c.coverage==='complete-same-farm-year'&&
    c.units&&Object.keys(c.units).length===Object.keys(ANIMAL_FLOW_UNITS).length&&
    Object.entries(ANIMAL_FLOW_UNITS).every(([k,v])=>Object.hasOwn(c.units,k)&&c.units[k]===v),'transfer-confirmation');
  const apr=evaluateAnnualAnimalProducts(d,{schema:APR_DECLARATION,scope:APR_SCOPE,coverage:'complete-annual-document',
    tableCounts:c.tableCounts,units:{...APR_UNITS}});
  check(apr.profile===APR_PROFILE&&apr.native===false&&apr.nativeParity===false&&apr.searchEligible===false&&
    apr.farmId===d.farmId&&apr.availability==='calculated'&&apr.byProduct.length>0&&
    apr.byProduct.length===d.tables.APR.length,'transfer-annual-input');
  const crops=evaluateCropProductFlows(d,{schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
    tableCounts:Object.fromEntries(['ROT','RCR','CRP','PRD'].map(k=>[k,c.tableCounts[k]])),
    nonProductActivityIds:c.nonProductActivityIds,unallocatedFullSelfSupplyProductIds:c.unallocatedFullSelfSupplyProductIds});
  check(crops.scope==='crop-product-trade-net-feed-and-household-only'&&crops.native===false&&
    crops.nativeParity===false,'transfer-crop-input');
  const {areaHa}=crops;
  check(quantity(c.areaHa)&&c.areaHa>0&&areaHa>0&&Math.abs(areaHa-c.areaHa)<=1e-8+areaHa*1e-12,'transfer-area');
  const items=new Map(d.tables.APR.map(v=>[v.AprID,v]));
  const totals=Object.fromEntries(names.map(k=>[k,empty()]));
  const marketed=empty();
  let contested=false;
  for(const row of apr.byProduct){
    const item=items.get(row.aprId);
    check(item&&item.AnmID===row.anmId,'transfer-product-id');
    const feed=mass(item.ToAnimals);
    check(feed<=row.marketableFresh,'transfer-feed-shortage');
    add(marketed,row.marketableFresh,item);
    add(totals.AnimalProductsToAnimals,feed,item);
    add(totals.ExportAnimalProducts,row.exportFresh,item);
    if(feed>0&&row.householdFresh>0&&row.importFresh>0){
      // No verified priority between home use and feeding in this branch.
      contested=true;continue;
    }
    add(totals.AnimalProductsToHousehold,Math.min(row.householdFresh,row.marketableFresh),item);
    add(totals.AnimalProductImportToHousehold,row.importFresh,item);
  }
  for(const element of ANIMAL_FLOW_COMPONENTS){
    const fromCrop=mass(crops.modules.NutrientFlows.CropProductsToAnimals[element]);
    const fromAnimal=totals.AnimalProductsToAnimals[element];
    totals.FeedToAnimals[element]=fromAnimal===null?null:mass(fromCrop+fromAnimal);
  }
  const fecal=fecalMatter(d.tables,c.digestion);
  const metrics=[];
  for(const key of ANIMAL_FLOW_KEYS){
    const [path,element]=key.split('.');
    let reason='',v=totals[path][element];
    if(path==='AnimalsToManure'&&['DM','OM','C'].includes(element)){
      v=fecal[element]??null;reason=fecal.reason;
    }else if(path==='AnimalsToManure'){
      const fed=totals.FeedToAnimals[element],output=marketed[element];
      v=fed===null||output===null?null:fed-output;
      if(v!==null&&v<0){v=null;reason='transfer-negative-residual';}
    }
    if(contested&&(path==='AnimalProductsToHousehold'||path==='AnimalProductImportToHousehold')){
      v=null;reason='transfer-home-shortage';
    }
    for(const intensity of [false,true]){
      const value=v===null?null:mass(intensity?v/areaHa:v);
      metrics.push({key:key+(intensity?'PerHa':''),unit:'kg '+element+(intensity?'/ha/year':'/year'),value,
        status:value===null?'unavailable':'finite',reason:value===null?reason||'transfer-missing-composition':null});
    }
  }
  return {engineVersion:ANIMAL_FLOW_VERSION,scope:ANIMAL_FLOW_SCOPE,
    farmId:d.farmId,areaHa,native:false,nativeParity:false,searchEligible:false,metrics};
}
