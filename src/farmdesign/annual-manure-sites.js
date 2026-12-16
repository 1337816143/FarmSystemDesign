/**
 * ManureProd: annual allocation weights only. 4.21.7.0 "AnimalDays"
 * is not elapsed time. No manure mass, losses or optimization inputs.
 */
import {prepareAnnualManureHerd} from './annual-structure.js';

export const SITE_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/annual-manure-sites-v1';
export const SITE_SCHEMA='FarmSystemDesign.FarmDESIGN.ManureSiteDeclaration.v1';
export const SITE_UNITS=Object.freeze({
 weight:'kg live mass per head',intake:'percent live mass per day',
 hours:'annual hours: stable|pasture|yard|off-farm',pool:'fraction of site, from 0 to 1'
});
const sites=['P','Y','S']; // output order; Whereabouts has a different order.
const close=x=>Math.abs(x-1)<=1e-12;
function need(ok,code){
 if(!ok)throw Object.assign(new Error('Unsupported annual manure location: '+code),{code});
}
function amount(x){
 need(Number.isFinite(x)&&(x===0||x>=2**-1022)&&x<=Number.MAX_SAFE_INTEGER,'manure-site-arithmetic');
 return x;
}
function exact(a,ids){
 return Array.isArray(a)&&a.length===ids.length&&new Set(a).size===a.length&&ids.every(id=>a.includes(id));
}
function verify(c,farmId,t){
 need(c?.schema===SITE_SCHEMA&&c.farmId===farmId&&c.annualHoursReviewed===true&&c.poolSharesReviewed===true,
  'manure-site-review');
 need(c.units&&Object.keys(c.units).length===Object.keys(SITE_UNITS).length&&
  Object.entries(SITE_UNITS).every(([k,v])=>Object.hasOwn(c.units,k)&&c.units[k]===v),'manure-site-units');
 need(exact(c.zeroWeightIds,t.ANM.filter(a=>a.Weight===0).map(a=>a.AnmID))&&
  exact(c.blankSystemIds,t.ANM.filter(a=>a.FeedEvaluationSystem==='').map(a=>a.AnmID)),'manure-site-exceptions');
 const zero=new Set(c.zeroWeightIds);
 for(const r of t.APR)if(zero.has(r.AnmID)){
  need(r.Production===0&&r.ToAnimals===0&&r.ToHomeUse===0,'manure-site-zero-product');
 }
 need(t.FRM[0].CalculateDMD===true,'manure-site-profile');
}
function weightByHerd(a,count){
 // Whereabouts and all 24 off-farm entries have already passed the feed
 // intake checks. Do not reconstruct the annual hours from default strings.
 const [stable,pasture,yard,off]=a.Whereabouts.split('|').map(Number);
 const hours={P:pasture,Y:yard,S:stable};
 need(off===0&&Object.values(hours).every(x=>Number.isSafeInteger(x)&&x>=0&&x<=8760)&&
  (stable+pasture+yard===8760||(count===0&&stable+pasture+yard===0)),'manure-site-hours');
 need(pasture<=a.LengthGrazingPeriod*24,'manure-site-pasture');
 need(a.EDMFactor<=100&&(a.Weight===0?a.EDMFactor===0:a.EDMFactor>0),'manure-site-factor');
 const factor=amount(count*a.Weight*a.EDMFactor/100);
 const weight=amount(factor*8760);
 need((!count||!a.Weight||weight>0)&&Number.isFinite(weight),'manure-site-arithmetic');
 return {animalId:a.AnmID,count,weight,hours,
  siteWeights:Object.fromEntries(sites.map(k=>[k,amount(factor*hours[k])]))};
}
function distribute(t,shares){
 need(t.CMR.length===0,'manure-site-crop-link');
 const groups={P:[],Y:[],S:[]};
 const pools=t.MAN.map(r=>{
  const site=r.ProducedAtSite,fraction=r.ProportionAtSite;
  need(sites.includes(site),'manure-site-code');
  need(typeof r.FullSelfSupply==='boolean'&&r.FractionToSoil===1&&
    r.FractionToBiogas===0&&r.FractionToFirewood===0,'manure-site-route');
  need(Number.isFinite(fraction)&&fraction>0&&fraction<=1,'manure-site-fraction');
  groups[site].push(fraction);
  const share=amount(fraction*shares[site]);
  need(!shares[site]||share>0,'manure-site-arithmetic');
  return {manureId:r.ManID,site,fraction,share};
 });
 for(const site of sites){
  const group=groups[site];
  need(group.length||!shares[site],'manure-site-missing-pool');
  // One active pool in pasture/yard. Only stables had a split witness.
  need(group.length<=(site==='S'?2:1),'manure-site-pool-count');
  if(group.length)need(close(group.reduce((s,x)=>s+x,0)),'manure-site-pool-total');
 }
 need(close(pools.reduce((sum,r)=>sum+r.share,0)),'manure-site-pool-total');
 return pools;
}
export function evaluateAnnualManureSites(document,intakeDeclaration,siteDeclaration){
 const {farmId,t,heads,feedProfile}=prepareAnnualManureHerd(document,intakeDeclaration);
 verify(siteDeclaration,farmId,t);
 const herds=t.ANM.map(a=>weightByHerd(a,heads.get(a.AnmID)));
 const annualWeight=herds.reduce((s,r)=>amount(s+r.weight),0);
 need(annualWeight>0,'manure-site-no-weight');
 const shares={};
 for(const site of sites){
  const weight=herds.reduce((s,r)=>amount(s+r.siteWeights[site]),0);
  const fraction=amount(weight/annualWeight);
  need(fraction<=1+1e-12&&(!weight||fraction>0),'manure-site-arithmetic');
  shares[site]=fraction;
 }
 need(close(shares.P+shares.Y+shares.S),'manure-site-unbalanced');
 return {profile:SITE_PROFILE,version:'0.1.0',farmId,feedProfile,native:false,nativeParity:false,
  searchEligible:false,annualWeight,shares,herds,pools:distribute(t,shares)};
}
