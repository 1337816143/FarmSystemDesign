/**
 * FarmDESIGN 4.21.7.0. Independent annual reconstruction of the Applied
 * manure pools' DM, OM, C and two C-loss terms. No N or field dose.
 */
import {prepareManureStorageInputs} from './manure-dry-matter.js';
import {evaluateSoilOMComponents} from './soil-components.js';

export const MANURE_STORAGE_SCHEMA='FarmSystemDesign.FarmDESIGN.ManureStorageDeclaration.v1';
export const MANURE_STORAGE_SCOPE='annual-all-soil-manure-pools-dm-om-c-and-carbon-loss-only';
export const MANURE_STORAGE_UNITS=Object.freeze({
 DM:'kg DM/year',OM:'kg OM/year',C:'kg C/year',CLossStorage:'kg C/year',CLossField:'kg C/year'
});
function need(ok,code){
 if(!ok)throw Object.assign(new Error('Manure storage: '+code),{code});
}
const supported=x=>Number.isFinite(x)&&x>=2**-1022&&x<=Number.MAX_SAFE_INTEGER;
function kg(x){need(supported(x),'storage-mass');return x;}
const rate=x=>x===0||supported(x)&&x<=1;

function checkStorage(row){
 const {FractionOxic:f,DegradationRateOxic:o,DegradationRateAnoxic:a}=row;
 need(rate(f)&&rate(o)&&rate(a),'storage-rates');
 // Unused rates are not a second loss. Both active streams require
 // positive, partial degradation; complete/zero active loss is unverified.
 need((f===0||o>0&&o<1)&&(f===1||a>0&&a<1),'storage-active-rate');
 const r=f*o+(1-f)*a;
 need(supported(r)&&r<1,'storage-arithmetic');
 return r;
}

function fieldLoss(C,row,reviewed,g){
 const h=row.HumificationCoeff;
 let reason=null;
 if(!reviewed)reason='storage-field-unconfirmed';
 else if(!supported(g))reason='storage-environment';
 else if(!supported(h)||h>=1||!supported(h/g)||h/g>=1)reason='storage-humification';
 if(reason)return {CLossField:null,fieldReason:reason};
 const value=C*(1-h/g);
 return supported(value)&&value<C?{CLossField:value,fieldReason:null}:
  {CLossField:null,fieldReason:'storage-humification'};
}

export function evaluateManureStorage(document,beforeTreatment,storage){
 const doc=structuredClone(document),review=structuredClone(storage);
 need(review?.schema===MANURE_STORAGE_SCHEMA&&review.farmId===doc?.farmId&&
  review.storageReviewed===true&&typeof review.fieldReviewed==='boolean'&&
  review.rateBasis==='fraction-for-whole-storage-period','storage-review');
 // Recalculate pre-treatment quantities from the source document, not an
 // annual report, a screen value, or previously stored allocation shares.
 const {allocation,animalOM,beddingOM}=prepareManureStorageInputs(doc,beforeTreatment);
 need(supported(animalOM)&&animalOM<=allocation.total.AmountProduced&&
  (beddingOM===0||supported(beddingOM))&&beddingOM<=allocation.total.AmountBedding,
  'storage-composition');
 const g=review.fieldReviewed?evaluateSoilOMComponents(doc,beforeTreatment.animal.areaHa).trace.correctionG:null;
 const rows=new Map(doc.tables.MAN.map(r=>[r.ManID,r]));
 const pools=allocation.pools.map(p=>{
  const row=rows.get(p.manureId);
  const r=checkStorage(row);
  const startDM=kg(p.ToSoil),startOM=kg(animalOM*p.share+beddingOM*p.beddingShare);
  need(startOM<startDM,'storage-composition');
  const startC=kg(startOM*.5);
  // Version 4.21.7.0 scales DM and OM separately. Subtracting an OM loss
  // from initial DM is not the observed dry-matter calculation.
  const DM=kg(startDM*(1-r)),OM=kg(startOM*(1-r)),C=kg(OM*.5);
  const CLossStorage=kg(startC*r);
  need(DM<startDM&&OM<startOM&&C<startC&&Math.abs(C+CLossStorage-startC)<=5e-12*startC,'storage-arithmetic');
  return {manureId:p.manureId,site:p.site,storageFraction:r,DM,OM,C,CLossStorage,
   ...fieldLoss(C,row,review.fieldReviewed,g)};
 });
 return {engineVersion:'0.1.0',scope:MANURE_STORAGE_SCOPE,unit:MANURE_STORAGE_UNITS,
  native:false,nativeParity:false,searchEligible:false,farmId:doc.farmId,
  correctionG:supported(g)?g:null,pools};
}
