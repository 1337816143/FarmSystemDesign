/**
 * FeedSelfSupply for one declared 4.21.7.0 model year.
 * No native output, household purchases, price, or optimization result is an input.
 */
import {
 evaluateAnnualAnimalProducts,evaluateAnnualFeedEnergy,evaluateAnnualFeedIntake
} from './annual-structure.js';
import {APR_DECLARATION,APR_SCOPE,APR_UNITS} from './annual-animal-products-contract.js';

export const FEED_SELF_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/feed-self-supply-v1';
export const FEED_SELF_SCHEMA='FarmSystemDesign.FarmDESIGN.FeedSelfSupplyDeclaration.v1';
export const FEED_SELF_UNITS=Object.freeze({...APR_UNITS,
 cropAllocation:'kg dry matter/year or relative weights for full self-supply'});
const keys=['EDM','STR','TDN','CP'];
const nonFeed=['ToSoil','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const periods=['GrazingPeriod','NonGrazingPeriod'];
const limit=Number.MAX_SAFE_INTEGER;
function need(ok,code){
 if(!ok)throw Object.assign(new Error('Unsupported feed self-supply: '+code),{code});
}
function finite(x){
 need(Number.isFinite(x)&&Math.abs(x)<=limit,'self-supply-arithmetic');
 return x;
}
function verifyClaim(c,id){
 need(c?.schema===FEED_SELF_SCHEMA&&c.farmId===id&&c.allUsesReviewed===true,'self-supply-unconfirmed');
 const units=c.units;
 need(units&&Object.keys(units).length===Object.keys(FEED_SELF_UNITS).length&&
  Object.entries(FEED_SELF_UNITS).every(([k,v])=>Object.hasOwn(units,k)&&units[k]===v),'self-supply-units');
}
function allocation(table,id,production,uses){
 const assigned=Object.values(uses).reduce((sum,q)=>finite(sum+finite(q)),0);
 // ProductAmounts reports an uncapped ratio (1 when unassigned). Only
 // the feed contribution is capped. No use implies no attributable feed.
 const productionToUse=assigned>0?finite(production/assigned):1;
 return {table,id,unit:table==='PRD'?'kg DM/year':'kg fresh/year',production,uses,assigned,
  productionToUse,ownFraction:assigned>0?Math.min(1,productionToUse):null};
}
function cropAllocation(p,area){
 // All annual allocations, area, fresh yield, dry matter and the active
 // period split have already passed the integrity and intake guards.
 need(p.ToBurning===0&&p.ToFireWood===0,'self-supply-fuel-unverified');
 const production=finite(area*p.FreshYield*p.DMContent/100);
 const total=nonFeed.reduce((sum,k)=>finite(sum+p[k]),p.ToAnimals);
 const use=x=>p.FullSelfSupply&&total>0?finite(x/total*production):x;
 const feed=use(p.ToAnimals);
 const f=p.FractionNonGrazPeriod;
 need(Number.isFinite(f)&&f>=0&&f<=1,'self-supply-fraction');
 return allocation('PRD',p.PrdID,production,{ToAnimalsGrazPer:feed*(1-f),ToAnimalsNonGraz:feed*f,
  ...Object.fromEntries(nonFeed.map(k=>[k,use(p[k])]))});
}
function animalAllocation(p,row){
 need(row&&row.aprId===p.AprID&&row.anmId===p.AnmID,'self-supply-animal-reference');
 const result=allocation('APR',p.AprID,row.marketableFresh,{
  ToAnimalsGrazPer:row.feedGrazingFresh,ToAnimalsNonGraz:row.feedNonGrazingFresh,
  ToHomeUse:row.householdFresh,ToSoil:0,ToBedding:0,ToBurning:0,ToFireWood:0,ToEnergyProduction:0});
 // Only active feeds derived entirely from the farm's own milk and
 // without simultaneous household use were observed in this profile.
 if(p.ToAnimals>0)need(p.ProductType.toLowerCase()==='milk'&&row.householdFresh===0&&
  result.ownFraction===1,'self-supply-animal-use-unverified');
 return result;
}
function supply(row,p,index){
 const q=index?row.uses.ToAnimalsNonGraz:row.uses.ToAnimalsGrazPer;
 if(q===0)return {EDM:0,STR:0,TDN:0,CP:0};
 const crop=row.table==='PRD';
 // Crop feed is dry and loses a fraction before feeding. Animal feed
 // is fresh: only its EDM contribution needs dry-matter conversion.
 const net=crop?q*(1-p.FeedLoss/100):q;
 return {EDM:finite(crop?net*p.SaturationValue:net*p.DMContent/100),
  STR:crop?finite(net*p.StructureValue):0,TDN:finite(net*p.VEM/1000),CP:finite(net*p.DVE/1000)};
}
function metric(own,available,magnitude,unit){
 // A zero native placeholder is not evidence of 0% own supply. A signed
 // structure index can also cancel or have no physical percentage.
 const status=magnitude===0?'no-supply':
  available<=1e-12*magnitude||own<0||own>available?'signed-or-cancelled':'calculated';
 return {own,available,unit,status,percent:status==='calculated'?(own===available?100:finite(100*own/available)):null};
}
function summarize(rows,intake,energy){
 const totals=Object.fromEntries(keys.map(k=>[k,{own:0,available:0,magnitude:0}]));
 const units={EDM:'kg EDM/year',STR:'kg STR/year',TDN:energy.periods[0].indicators.TDN.unit,CP:energy.periods[0].indicators.CP.unit};
 const byPeriod=periods.map((period,index)=>{
  const i=intake.periods[index],e=energy.periods[index];
  need(i.period===period&&e.period===period,'self-supply-period');
  if(rows.some(r=>index?r.uses.ToAnimalsNonGraz>0:r.uses.ToAnimalsGrazPer>0))
   need(i.indicators.EDM.required>0,'self-supply-inactive-period');
  const indicators={};
  for(const k of keys){
   let own=0,available=0,magnitude=0;
   for(const row of rows){
    const x=row.supply[index][k];
    available=finite(available+x);
    magnitude=finite(magnitude+Math.abs(x));
    own=finite(own+x*(row.ownFraction??0));
   }
   const expected=(i.indicators[k]??e.indicators[k]).available;
   need(Math.abs(available-expected)<=1e-12*Math.max(1,magnitude),'self-supply-allocation-mismatch');
   indicators[k]=metric(own,available,magnitude,units[k]);
   const total=totals[k];
   total.own=finite(total.own+own);
   total.available=finite(total.available+available);
   total.magnitude=finite(total.magnitude+magnitude);
  }
  return {period,indicators};
 });
 // Sum contributions and availability separately. Do not average percentages.
 const annual={period:'Total',indicators:Object.fromEntries(keys.map(k=>{
  const {own,available,magnitude}=totals[k];
  return [k,metric(own,available,magnitude,units[k])];
 }))};
 return {periods:byPeriod,annual};
}
export function evaluateAnnualFeedSelfSupply(document,intakeDeclaration,energyDeclaration,selfDeclaration){
 const d=structuredClone(document);
 verifyClaim(selfDeclaration,d?.farmId);
 // Recompute both denominators and the fresh-product ledger using the
 // existing annual validators, never imported summaries or a prior UI result.
 const intake=evaluateAnnualFeedIntake(d,intakeDeclaration);
 const energy=evaluateAnnualFeedEnergy(d,intakeDeclaration,energyDeclaration);
 const t=d.tables;
 need(t.FRM[0].CalculateDMD===true,'self-supply-feed-profile');
 const animal=evaluateAnnualAnimalProducts(d,{schema:APR_DECLARATION,scope:APR_SCOPE,
  coverage:'complete-annual-document',tableCounts:intakeDeclaration.tableCounts,units:APR_UNITS});
 const areas=new Map(t.CRP.map(c=>[c.CrpID,0]));
 for(const r of t.RCR)areas.set(r.CrpID,finite(areas.get(r.CrpID)+r.Area));
 const rows=[];
 function add(row,p){
  // Preserve the positive native product namespace; avoid offset collisions.
  need(row.id<100000,'self-supply-product-namespace');
  rows.push({...row,supply:periods.map((_,j)=>supply(row,p,j))});
 }
 for(const p of t.PRD)add(cropAllocation(p,areas.get(p.CrpID)),p);
 for(const [j,p] of t.APR.entries())add(animalAllocation(p,animal.byProduct[j]),p);
 return {profile:FEED_SELF_PROFILE,version:'0.1.0',native:false,nativeParity:false,searchEligible:false,
  farmId:d.farmId,feedSystem:energy.feedSystem,products:rows,...summarize(rows,intake,energy)};
}
