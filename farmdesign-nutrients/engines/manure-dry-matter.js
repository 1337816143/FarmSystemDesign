/**
 * FarmDESIGN 4.21.7.0, Manures.ManureUses before storage.
 * One raw document only: neither stored results nor site weights are inputs.
 */
import {evaluateAnnualManureSites,SITE_PROFILE} from '../../src/farmdesign/annual-manure-sites.js';
import {evaluateAnimalProductFlows,ANIMAL_FLOW_SCOPE} from './animal-product-flows.js';
import {evaluateBeddingToManure,BEDDING_DECLARATION} from './bedding-to-manure.js';

export const MANURE_DM_SCHEMA='FarmSystemDesign.FarmDESIGN.ManureDryMatterDeclaration.v1';
export const MANURE_DM_SCOPE='annual-manure-dry-matter-before-treatment-all-to-soil-only';
export const MANURE_DM_UNIT='kg DM/year';
const fail=(ok,code)=>{
 if(!ok)throw Object.assign(new Error('Manure dry matter: '+code),{code});
};
function mass(v){
 fail(Number.isFinite(v)&&(v===0||v>=2**-1022)&&v<=Number.MAX_SAFE_INTEGER,'manure-dm-arithmetic');
 return v;
}
const same=(a,b)=>Math.abs(a-b)<=Math.max(a,b)*5e-12;

function destination(rows,id){
 const allocated=rows.filter(r=>r.FractionBeddingMaterial===1);
 fail(rows.every(r=>[0,1].includes(r.FractionBeddingMaterial))&&allocated.length===1,
  'manure-dm-bedding-share');
 fail(allocated[0].ManID===id,'manure-dm-bedding-review');
 fail(['S','Y'].includes(allocated[0].ProducedAtSite),'manure-dm-bedding-site');
 fail(rows.every(r=>r.FullSelfSupply===rows[0].FullSelfSupply),'manure-dm-mixed-mode');
 return allocated[0].ManID;
}

export function evaluateManureDryMatter(document,declaration){
 return prepareManureStorageInputs(document,declaration).allocation;
}
/** The optional storage calculation uses organic matter from these same ledgers. */
export function prepareManureStorageInputs(document,declaration){
 const doc=structuredClone(document),c=structuredClone(declaration);
 fail(c?.schema===MANURE_DM_SCHEMA&&c.farmId===doc?.farmId&&c.units===MANURE_DM_UNIT&&
  c.allToSoilReviewed===true&&c.beddingAndFeedLossReviewed===true,'manure-dm-review');
 const sites=evaluateAnnualManureSites(doc,c.intake,c.site);
 fail(sites.profile===SITE_PROFILE&&sites.farmId===doc.farmId&&sites.searchEligible===false,
  'manure-dm-sites');
 const target=destination(doc.tables.MAN,c.beddingManureId);
 const flow=evaluateAnimalProductFlows(doc,c.animal);
 const excretion=flow.metrics.find(x=>x.key==='AnimalsToManure.DM');
 fail(flow.scope===ANIMAL_FLOW_SCOPE&&flow.farmId===sites.farmId&&flow.searchEligible===false&&
  excretion?.status==='finite'&&excretion.unit===MANURE_DM_UNIT&&excretion.value>0,'manure-dm-excretion');
 // Use the same crop declarations for both calculations; do not accept
 // a second crop ledger or any values copied from a previous run.
 const bed=evaluateBeddingToManure(doc,{
  schema:BEDDING_DECLARATION,coverage:'complete-crop-product-ledger',
  tableCounts:Object.fromEntries(['ROT','RCR','CRP','PRD'].map(k=>[k,c.animal.tableCounts[k]])),
  nonProductActivityIds:c.animal.nonProductActivityIds,
  unallocatedFullSelfSupplyProductIds:c.animal.unallocatedFullSelfSupplyProductIds
 });
 const cropBeddingDM=mass(bed.trace.cropBeddingDM),cropFeedLossDM=mass(bed.trace.cropFeedLossDM);
 const produced=mass(excretion.value),bedding=mass(bed.modules.BeddingToManure.DM);
 fail(bed.scope==='crop-bedding-plus-pre-intake-crop-feed-loss-only'&&bed.areaHa===flow.areaHa&&
  same(bedding,mass(cropBeddingDM+cropFeedLossDM)),'manure-dm-bedding');
 const recipient=sites.pools.find(p=>p.manureId===target);
 // Direct-only bedding and a split bedding route were not witnessed.
 // The only yard recipient, like the other zero-weight recipient, received
 // pre-intake losses alone. Never divide bedding by excretion shares.
 fail(!cropBeddingDM||cropFeedLossDM>0,'manure-dm-direct-only');
 fail(recipient&&((recipient.site==='S'&&recipient.share>0)||
  (recipient.share===0&&cropBeddingDM===0&&cropFeedLossDM>0)),'manure-dm-recipient');
 const pools=sites.pools.map(({manureId,site,share})=>{
  const AmountProduced=mass(produced*share);
  fail(!share||AmountProduced>0,'manure-dm-arithmetic');
  const beddingShare=manureId===target?1:0;
  const AmountBedding=beddingShare*bedding;
  return {manureId,site,share,beddingShare,AmountProduced,AmountBedding,
   ToSoil:mass(AmountProduced+AmountBedding)};
 });
 const total={AmountProduced:produced,AmountBedding:bedding,ToSoil:mass(produced+bedding)};
 for(const k of Object.keys(total))
  fail(same(total[k],pools.reduce((s,p)=>mass(s+p[k]),0)),'manure-dm-unbalanced');
 const allocation={engineVersion:'0.1.0',scope:MANURE_DM_SCOPE,farmId:doc.farmId,unit:MANURE_DM_UNIT,
  native:false,nativeParity:false,searchEligible:false,trace:{cropBeddingDM,cropFeedLossDM},
  total,pools};
 const om=flow.metrics.find(x=>x.key==='AnimalsToManure.OM');
 const animalOM=om?.status==='finite'&&om.unit==='kg OM/year'?om.value:null;
 return {allocation,animalOM,beddingOM:bed.modules.BeddingToManure.OM};
}
