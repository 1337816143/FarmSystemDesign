/** Fabricated inputs only, adapted from the existing crop digestate example. */
import {carbonSoilDemo} from '../../farmdesign-nutrients/demo.mjs';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../../src/farmdesign/annual-feed-intake.js';
import {SITE_SCHEMA,SITE_UNITS} from '../../src/farmdesign/annual-manure-sites.js';
import {ANIMAL_FLOW_SCHEMA,ANIMAL_FLOW_UNITS,digestionProfile} from '../../farmdesign-nutrients/engines/animal-product-flows.js';
import {MANURE_DM_SCHEMA,MANURE_DM_UNIT} from '../../farmdesign-nutrients/engines/manure-dry-matter.js';
import {MANURE_STORAGE_SCHEMA} from '../../farmdesign-nutrients/engines/manure-storage.js';
import {DIGESTATE_SCHEMA} from '../../farmdesign-nutrients/engines/crop-digestate.js';
import {CARBON_CROP_SCHEMA,CARBON_CROP_SCOPE,CARBON_SOIL_SCHEMA,CARBON_SOIL_SCOPE,CARBON_SOIL_UNITS} from '../../farmdesign-nutrients/engines/annual-carbon-soil-transfers.js';
export const project=carbonSoilDemo;
export function declared(d){
 const t=d.tables,p=digestionProfile(t),counts=Object.fromEntries(Object.entries(t).map(([k,x])=>[k,x.length]));
 const farmId=d.farmId,areaHa=2.25,nonProductActivityIds=[2],unallocatedFullSelfSupplyProductIds=[];
 const units=CARBON_SOIL_UNITS;
 const crop={schema:CARBON_CROP_SCHEMA,coverage:CARBON_CROP_SCOPE,farmId,areaHa,units,
    tableCounts:Object.fromEntries(['ROT','RCR','CRP','PRD'].map(k=>[k,counts[k]])),retentionReviewed:true,
    nonProductActivityIds,unallocatedFullSelfSupplyProductIds};
 const beforeTreatment={schema:MANURE_DM_SCHEMA,farmId,units:MANURE_DM_UNIT,allToSoilReviewed:true,beddingAndFeedLossReviewed:true,
  beddingManureId:t.MAN.find(m=>m.FractionBeddingMaterial===1)?.ManID,
  intake:{schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,tableCounts:counts,certifiedNoProductCropIds:[2]},
  site:{schema:SITE_SCHEMA,farmId,units:SITE_UNITS,annualHoursReviewed:true,poolSharesReviewed:true,zeroWeightIds:[],blankSystemIds:[]},
  animal:{schema:ANIMAL_FLOW_SCHEMA,coverage:'complete-same-farm-year',units:ANIMAL_FLOW_UNITS,areaHa,tableCounts:counts,
    nonProductActivityIds,unallocatedFullSelfSupplyProductIds,digestion:{basis:p?.basis,confirmed:true,blankIds:[1],zeroIds:[]}}};
 const storage={schema:MANURE_STORAGE_SCHEMA,farmId,storageReviewed:true,fieldReviewed:false,rateBasis:'fraction-for-whole-storage-period'};
 const digestate={schema:DIGESTATE_SCHEMA,farmId,assignment:'all-crop-digestate-to-soil',household:'no-household-return',
    productsReviewed:true,activeProducts:[2],noDegradation:[],fixedWithoutArea:[],dormantWeights:[]};
 return {schema:CARBON_SOIL_SCHEMA,coverage:CARBON_SOIL_SCOPE,units,farmId,crop,
   manure:{beforeTreatment,storage,digestate,dormantHerdIds:[]},purchaseReviewed:true,erosionReviewed:true};
}
