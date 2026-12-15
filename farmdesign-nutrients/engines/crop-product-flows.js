/**
 * Independent crop-product ledger for 4.21.7.0-shaped projects.
 * Only imports, exports, net crop feed and household allocation.
 * No transfer prices, whole-farm nutrient balance or optimizer are inferred.
 */
import {evaluateBeddingToManure} from './bedding-to-manure.js';

export const CROP_PRODUCT_FLOW_VERSION='0.1.0';
const destinations=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const paths=['ImportCrops','ExportCropProducts','CropProductsToAnimals','CropProductsToHousehold'];
const elements=['DM','OM','C','N','P','K'];
const mass=()=>Object.fromEntries(elements.map(k=>[k,0]));
const ledger=()=>Object.fromEntries(paths.map(k=>[k,mass()]));
function check(ok,code){
 if(!ok)throw Object.assign(new Error('Crop product ledger: '+code),{code});
}
function quantity(x){
 check(Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER,'crop-product-magnitude');
 return x;
}
function add(row,DM,p){
 const OM=DM*(1-p.AshContent/100);
 const amounts={DM,OM,C:OM*.5,N:DM*p.NContent/100,P:DM*p.PContent/100,K:DM*p.KContent/100};
 for(const k of elements)row[k]=quantity(row[k]+amounts[k]);
}

export function evaluateCropProductFlows(data,context){
 // Reuse complete ledger, identity, ownership, land, composition and weight checks.
 // Neither the computed bedding amount nor feed losses enter this ledger as products.
 const {areaHa}=evaluateBeddingToManure(data,context);
 const {RCR,PRD}=data.tables;
 check(PRD.length>0,'missing-products');
 const hectares=new Map();
 for(const r of RCR)hectares.set(r.CrpID,(hectares.get(r.CrpID)||0)+r.Area);
 const annual=ledger(),perHa=ledger(),metrics=[];
 for(const p of PRD){
  const fresh=(hectares.get(p.CrpID)||0)*p.FreshYield;
  check(fresh===0||p.DMContent>0,'unresolved-dry-matter-basis');
  const produced=quantity(fresh*p.DMContent/100);
  const assigned=destinations.reduce((sum,key)=>sum+p[key],0);
  // Fixed uses are kg DM/year. A self-supply split with positive weights
  // uses all production, avoiding rounding residuals in purchases or sales.
  const weighted=p.FullSelfSupply&&assigned>0;
  const used=weighted?produced:assigned;
  const use=k=>quantity(weighted?(p[k]/assigned)*produced:p[k]);
  // Account per product before summing: one product cannot cover another's deficit.
  add(annual.ImportCrops,Math.max(used-produced,0),p);
  add(annual.ExportCropProducts,Math.max(produced-used,0),p);
  add(annual.CropProductsToAnimals,quantity(use('ToAnimals')*(1-p.FeedLoss/100)),p);
  add(annual.CropProductsToHousehold,use('ToHomeUse'),p);
 }
 for(const path of paths)for(const k of elements){
  const key='CropProductFlows.'+path+'.'+k;
  const value=annual[path][k],rate=quantity(value/areaHa);
  perHa[path][k]=rate;
  metrics.push({key,unit:'kg '+k+'/year',value,status:'finite'},
               {key:key+'PerHa',unit:'kg '+k+'/ha/year',value:rate,status:'finite'});
 }
 return {engineVersion:CROP_PRODUCT_FLOW_VERSION,native:false,nativeParity:false,
   scope:'crop-product-trade-net-feed-and-household-only',areaHa,
   modules:{NutrientFlows:annual,NutrientFlowsPerHa:perHa},metrics};
}
