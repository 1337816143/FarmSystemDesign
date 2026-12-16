/**
 * Whole-farm bedding supply and herd requirements, one 365-day model year.
 * Bedding input to manure also contains feed lost before intake. That loss
 * is NOT a second source of bedding for the original Destination balance.
 */
import {evaluateBeddingToManure} from './bedding-to-manure.js';
import {prepareAnnualBeddingHerd} from '../../src/farmdesign/annual-structure.js';

export const BEDDING_USE_SCHEMA='FarmSystemDesign.FarmDESIGN.BeddingUse.v1';
export const BEDDING_USE_SCOPE='4.21.7.0/crop-bedding-and-annual-herd';
export const BEDDING_USE_UNITS=Object.freeze({
 allocation:'kg DM/year or full-self-supply weights',rate:'kg/head/day',basis:'same dry basis as crop bedding',
 demand:'kg/year',yearDays:365,deviation:'percent of requirement'
});
const fields=['schema','farmId','coverage','units','herdReviewed','tableCounts'];
const valid=n=>Number.isFinite(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER&&(n===0||Math.abs(n)>=2**-1022);
function requireValue(ok,code='bedding-arithmetic'){
 if(!ok)throw Object.assign(new Error('Unsupported bedding use: '+code),{code});
}
function amount(x){
 requireValue(valid(x)&&x>=0);
 return x;
}
function exact(record,keys){
 return record!==null&&typeof record==='object'&&!Array.isArray(record)&&
  Object.keys(record).length===keys.length&&keys.every(k=>Object.hasOwn(record,k));
}
function assessHerd(a,heads){
 const rate=a.BeddingSupplied,count=heads.get(a.AnmID);
 requireValue(valid(rate)&&rate>=0,'bedding-rate');
 requireValue(Number.isSafeInteger(count)&&count>=0&&count<=2147483647,'bedding-count');
 // All positive reference rates have the same stored and resolved head count.
 // Do not guess which count a conflicting replacement row multiplies.
 requireValue(!rate||(count>0&&count===a.AnmNumber&&valid(a.Weight)&&a.Weight>0),'bedding-count');
 requireValue(typeof a.Whereabouts==='string'&&/^\d+\|\d+\|\d+\|0$/u.test(a.Whereabouts)&&
  typeof a.OffFarmString==='string'&&/^0(?:@0){23}$/u.test(a.OffFarmString),'bedding-off-farm');
 const hours=a.Whereabouts.split('|').reduce((s,x)=>s+Number(x),0);
 requireValue(hours===8760||(!count&&!hours),'bedding-off-farm');
 const required=amount(amount(rate*count)*365);
 requireValue(!rate||required>0);
 return {animalId:a.AnmID,heads:count,kgPerHeadDay:rate,kgPerYear:required};
}
function checkAllocation(t,expected){
 const area=new Map(t.CRP.map(c=>[c.CrpID,0]));
 for(const row of t.RCR)area.set(row.CrpID,amount(area.get(row.CrpID)+amount(row.Area)));
 const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
 let sum=0;
 for(const p of t.PRD){
  const bedding=amount(p.ToBedding);
  if(!bedding)continue;
  if(!p.FullSelfSupply){sum=amount(sum+bedding);continue;}
  const weight=uses.reduce((s,k)=>amount(s+amount(p[k])),0);
  // A positive bedding weight without matching production has no positive
  // 4.21.7.0 witness. Do not report it as contributed straw.
  const dry=amount(area.get(p.CrpID)*amount(p.FreshYield)*amount(p.DMContent)/100);
  requireValue(weight>0&&dry>0,'bedding-allocation');
  const contribution=amount(dry*amount(bedding/weight));
  requireValue(contribution>0);
  sum=amount(sum+contribution);
 }
 requireValue(valid(expected)&&Math.sign(sum)===Math.sign(expected)&&
  Math.abs(sum-expected)<=1e-12*Math.max(sum,expected));
}

export function evaluateBeddingUse(document,ledger,declaration){
 const c=declaration;
 requireValue(exact(c,fields)&&c.schema===BEDDING_USE_SCHEMA&&c.coverage===BEDDING_USE_SCOPE&&
  c.herdReviewed===true&&c.farmId===document?.farmId&&exact(c.units,Object.keys(BEDDING_USE_UNITS))&&
  Object.entries(BEDDING_USE_UNITS).every(([k,v])=>c.units[k]===v),'bedding-review');
 const heads=prepareAnnualBeddingHerd(document,c.tableCounts);
 const t=document.tables;
 requireValue(t.ANM.length>0&&[...heads.values()].some(n=>n>0),'bedding-count');
 const cropLedger=evaluateBeddingToManure(document,ledger);
 const Supply=amount(cropLedger.trace.cropBeddingDM);
 checkAllocation(t,Supply);
 const herds=t.ANM.map(a=>assessHerd(a,heads));
 const Demand=herds.reduce((s,a)=>amount(s+a.kgPerYear),0);
 // Preserve the sign. The desktop's zero placeholder is not a meaningful
 // relative balance without demand, even when some straw is available.
 const Balance=Demand===0?null:(Supply-Demand)*100/Demand;
 requireValue(Balance===null||(valid(Balance)&&Math.sign(Balance)===Math.sign(Supply-Demand)));
 return {schema:BEDDING_USE_SCHEMA,scope:BEDDING_USE_SCOPE,referenceVersion:'4.21.7.0',farmId:document.farmId,
  units:BEDDING_USE_UNITS,native:false,nativeParity:false,searchEligible:false,
  modules:{BeddingUse:{Supply,Demand,Balance}},herds,cropLedger,
  deviationStatus:Balance===null?'no-demand':'finite'};
}
