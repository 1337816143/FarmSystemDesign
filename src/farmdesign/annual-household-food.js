/** A physical allocation ledger, not a dietary-adequacy estimate or optimization objective. */
import {evaluateAnnualAnimalProducts,AnnualInputError} from './annual-structure.js';
import {APR_DECLARATION,APR_SCOPE,APR_UNITS} from './annual-animal-products-contract.js';
import {FOOD_PROFILE,FOOD_DECLARATION,FOOD_SCOPE,FOOD_UNITS,FOOD_GROUPS,FOOD_NUTRIENTS} from './annual-household-food-contract.js';
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const observed=new Set(['Cereals','Other fruits','Vitamin A rich fruits','Milk and milk products','Flesh meats','None']);
const names=FOOD_NUTRIENTS.map(([n])=>n);
const guard=(ok,code)=>{if(!ok)throw new AnnualInputError(code);};
function quantity(value,max=Number.MAX_SAFE_INTEGER){
 guard(Number.isFinite(value)&&value>=0&&value<=max,'food-quantity');
 return value;
}
const record=()=>({supplied:0,own:0});
function accumulate(target,supplied,share){
 target.supplied=quantity(target.supplied+supplied);
 target.own=quantity(target.own+supplied*share);
}
function fraction(row){
 if(!row.supplied)return null;
 guard(row.own<=row.supplied,'food-invalid-share');
 return quantity(row.own/row.supplied*100,100);
}
const originAmounts=row=>({farmSourced:row.own,estimatedPurchaseComplement:quantity(row.supplied-row.own)});
function checkRetention(t){
 const keys=new Set(FOOD_GROUPS.map(([k])=>k));
 for(const row of t.DRF){
  guard(keys.delete(row.FoodGroup),'food-groups');
  guard(names.every(k=>row[k]===1),'food-retention');
 }
 guard(keys.size===0,'food-groups');
}
export function evaluateAnnualHouseholdFood(document,declaration){
 const input=structuredClone(document),claim=structuredClone(declaration);
 guard(claim?.schema===FOOD_DECLARATION&&claim.scope===FOOD_SCOPE&&
       claim.coverage==='complete-annual-document','coverage-unconfirmed');
 guard(claim.units&&!Array.isArray(claim.units)&&Object.keys(claim.units).length===Object.keys(FOOD_UNITS).length&&
   Object.entries(FOOD_UNITS).every(([key,value])=>claim.units[key]===value),'food-units-unconfirmed');
 // Reuse the annual 24-table, version, ownership, link, headcount, replacement
 // and marketable-product checks. No original output feeds these equations.
 const apr=evaluateAnnualAnimalProducts(input,{
   schema:APR_DECLARATION,scope:APR_SCOPE,coverage:claim.coverage,units:{...APR_UNITS},tableCounts:claim.tableCounts
 });
 const t=input.tables;
 guard(t.PRD.length&&t.APR.length&&t.HHD.length===1,'food-ledger');
 checkRetention(t);
 const ha=new Map();
 for(const r of t.RCR)ha.set(r.CrpID,quantity((ha.get(r.CrpID)||0)+quantity(r.Area)));
 const groups=new Map(FOOD_GROUPS.map(([g])=>[g,record()]));
 const nutrients=Object.fromEntries(names.map(k=>[k,{...record(),produced:0}]));
 let classifiedProducts=0,unallocatedCropProducts=0,homeProducts=0;
 function add(p,fresh,home,share,crop){
  const group=p.FoodGroup;
  guard(groups.has(group)&&observed.has(group),'food-group-scope');
  const dm=quantity(p.DMContent,100)/100;
  guard(dm>0,'food-dry-matter');
  const unit={
   Protein:quantity(p.ProteinContent,100)*10,
   Fat:quantity(p.FatContent,100)*10,
   Phosphorus:quantity(p.PContent,100)*dm*10000,
   Potassium:quantity(p.KContent,100)*dm*10
  };
  if(home>0||group!=='None'&&fresh>0){
   const type=crop?'crop':String(p.ProductType).toLowerCase();
   guard(crop?group!=='Flesh meats'&&group!=='Milk and milk products':
     (type==='meat'&&(group==='None'||group==='Flesh meats'))||
     (type==='milk'&&(group==='None'||group==='Milk and milk products')),'food-group-scope');
   // No positive source witness for PRD fat or meat macronutrients.
   guard((type==='milk'||unit.Fat===0)&&(type!=='meat'||unit.Protein===0),'food-macro-scope');
   guard(p.ProteinContent+p.FatContent<=p.DMContent,'food-macros');
   guard(home===0||fresh>0,'food-only-purchase');
  }
  if(home>0)homeProducts++;
  if(group!=='None'&&fresh>0)classifiedProducts++;
  accumulate(groups.get(group),home,share);
  for(const k of names){
   const entry=nutrients[k];
   // "None" can supply the household, but does not contribute to food production.
   if(group!=='None')entry.produced=quantity(entry.produced+quantity(unit[k]*fresh));
   accumulate(entry,quantity(unit[k]*home),share);
  }
 }
 for(const p of t.PRD){
  guard(typeof p.FullSelfSupply==='boolean','food-allocation');
  const fresh=quantity((ha.get(p.CrpID)||0)*quantity(p.FreshYield));
  const dm=quantity(p.DMContent,100)/100;
  guard(dm>0,'food-dry-matter');
  const assigned=uses.reduce((sum,key)=>quantity(sum+quantity(p[key])),0);
  if(p.FullSelfSupply&&assigned===0&&fresh>0)unallocatedCropProducts++;
  const weighted=p.FullSelfSupply&&assigned>0;
  const home=quantity(weighted?fresh*(p.ToHomeUse/assigned):p.ToHomeUse/dm);
  const share=weighted||assigned===0?1:Math.min(1,fresh*dm/assigned);
  // Count by product identifier, not by display name: names may repeat.
  guard(!weighted||!p.ToHomeUse||fresh>0,'food-unresolved-self');
  add(p,fresh,home,share,true);
 }
 const byId=new Map(apr.byProduct.map(r=>[r.aprId,r]));
 for(const p of t.APR){
  const {marketableFresh:fresh,householdFresh:home}=byId.get(p.AprID);
  const used=quantity(p.ToAnimals+home);
  guard(!(home>0&&p.ToAnimals>0&&used>fresh),'food-mixed-shortage');
  add(p,fresh,home,used?Math.min(1,fresh/used):1,false);
 }
 return {
  profile:FOOD_PROFILE,scope:FOOD_SCOPE,native:false,nativeParity:false,searchEligible:false,farmId:input.farmId,
  periods:'one-model-year',demand:null,adequacy:null,dietaryDiversity:null,classifiedProducts,homeProducts,unallocatedCropProducts,
  groups:Array.from(groups,([group,v])=>({group,suppliedFreshKg:v.supplied,selfSupplyPercent:fraction(v)})),
  nutrients:FOOD_NUTRIENTS.map(([key,,unit])=>({key,unit:unit+'/year',supplied:nutrients[key].supplied,
   classifiedProduced:nutrients[key].produced,selfSupplyPercent:fraction(nutrients[key])})),
  // Use unrounded group/nutrient amounts, never per-product purchase records or spending.
  // The original positive same-input amounts and shares were checked at aggregate level only.
  supplyBySource:t.HMR.length===1&&t.HMR[0]._Number===1?{
   method:'annual-allocation-by-modelled-farm-share',householdMembers:1,
   groups:Array.from(groups,([group,v])=>({group,unit:'kg fresh/year',...originAmounts(v)})),
   nutrients:FOOD_NUTRIENTS.map(([key,,unit])=>({key,unit:unit+'/year',...originAmounts(nutrients[key])}))
  }:null
 };
}
