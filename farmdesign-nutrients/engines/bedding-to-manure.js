/**
 * One independent annual crop-side flow in the FarmDESIGN 4.21.7 convention:
 * crop bedding dry matter + crop feed dry matter lost before intake.
 * Not total livestock manure, soil application, excretion, storage, or decay.
 */
export const BEDDING_FLOW_VERSION='0.1.0';
export const BEDDING_DECLARATION='FarmSystemDesign.CropBeddingLedger.v1';
const keys=Object.freeze({ROT:'RotID',RCR:'RcrID',CRP:'CrpID',PRD:'PrdID'});
const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const factors={N:'NContent',P:'PContent',K:'KContent'};
const units={DM:'kg DM',OM:'kg OM',C:'kg C',N:'kg N',P:'kg P',K:'kg K'};
export class BeddingInputError extends Error {
  constructor(code){super('Bedding/feeding-loss ledger: '+code);this.name='BeddingInputError';this.code=code;}
}
function need(ok,code){if(!ok)throw new BeddingInputError(code);}
function validId(id){return Number.isSafeInteger(id)&&id>0&&id<=2147483647;}
function number(x,tag,limit=Number.MAX_SAFE_INTEGER){
  need(Number.isFinite(x)&&x>=0&&x<=limit,'invalid-'+tag);
  return x;
}
function obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)&&
  (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);}
function assertIds(amount,expect,tag){
  need(Array.isArray(amount)&&amount.every(validId)&&amount.length===expect.length,'unknown-'+tag);
  const seen=new Set(amount);
  need(seen.size===amount.length&&expect.every(id=>seen.has(id)),'unknown-'+tag);
}
export function evaluateBeddingToManure(data,context){
  // Inputs are plain already-parsed data. No imported code or metadata becomes executable.
  need(obj(data)&&data.schema==='FarmSystemDesign.FarmDESIGN.NativeTables'&&data.schemaVersion===1&&
    data.provenance?.version==='4.21.7.0'&&data.runtimeOptions?.networkMetrics==='None'&&validId(data.farmId),
    'version-document-or-mode');
  need(obj(context)&&context.schema===BEDDING_DECLARATION&&
    context.coverage==='complete-crop-product-ledger'&&obj(context.tableCounts),
    'ledger-not-confirmed');
  const tables=data.tables,scope={};
  need(obj(tables)&&Object.keys(context.tableCounts).length===4,'incomplete-table-declaration');
  for(const [table,id]of Object.entries(keys)){
    need(Object.hasOwn(context.tableCounts,table)&&Array.isArray(tables[table])&&
       tables[table].length===context.tableCounts[table]&&tables[table].length<=5000,'missing-'+table);
    const m=new Map();
    for(const r of tables[table]){
      need(obj(r)&&validId(r[id])&&!m.has(r[id]),'invalid-row-identity-'+table);
      if(table!=='RCR'||Object.hasOwn(r,'FrmID'))need(r.FrmID===data.farmId,'mixed-ownership');
      m.set(r[id],r);
    }
    scope[table]=m;
  }
  let areaHa=0;
  const areas=new Map([...scope.CRP.keys()].map(id=>[id,0])),pair=new Set();
  for(const row of scope.RCR.values()){
    need(scope.ROT.has(row.RotID)&&areas.has(row.CrpID),'invalid-land-link');
    const key=row.RotID+':'+row.CrpID;
    need(!pair.has(key),'ambiguous-rotation-crop-pair');
    pair.add(key);
    const a=number(row.Area,'Area');
    areas.set(row.CrpID,number(areas.get(row.CrpID)+a,'area-overflow'));
    areaHa=number(areaHa+a,'area-overflow');
  }
  need(areaHa>0,'zero-farm-area');
  const sources=new Set();
  for(const p of scope.PRD.values()){need(areas.has(p.CrpID),'invalid-product-crop-link');sources.add(p.CrpID);}
  assertIds(context.nonProductActivityIds,
    [...areas].filter(([id,a])=>a>0&&!sources.has(id)).map(([id])=>id),'crop-product-coverage');

  const result=Object.fromEntries(Object.keys(units).map(k=>[k,0]));
  let cropBeddingDM=0,cropFeedLossDM=0;
  const unallocated=[];
  for(const r of scope.PRD.values()){
    need(typeof r.FullSelfSupply==='boolean','invalid-FullSelfSupply');
    const a=areas.get(r.CrpID),fresh=number(a*number(r.FreshYield,'FreshYield'),'fresh-product-overflow');
    const dmContent=number(r.DMContent,'DMContent',100);
    need(!r.FullSelfSupply||fresh===0||dmContent>0,'unresolved-dry-matter-basis');
    const dry=fresh*dmContent/100;
    const amounts=Object.fromEntries(uses.map(k=>[k,number(r[k],k)]));
    const total=number(Object.values(amounts).reduce((u,x)=>u+x,0),'allocation-overflow');
    if(r.FullSelfSupply&&total===0)unallocated.push(r.PrdID);
    const f=r.FullSelfSupply?(total>0?dry/total:0):1;
    const bed=number(amounts.ToBedding*f,'bedding-overflow');
    const lost=number(amounts.ToAnimals*f*number(r.FeedLoss,'FeedLoss',100)/100,'feed-loss-overflow');
    cropBeddingDM=number(cropBeddingDM+bed,'bedding-total-overflow');
    cropFeedLossDM=number(cropFeedLossDM+lost,'feed-loss-total-overflow');
    const DM=number(bed+lost,'dry-matter-overflow');
    const OM=DM*(1-number(r.AshContent,'AshContent',100)/100);
    const pkg={DM,OM,C:OM*.5};
    for(const key of Object.keys(factors))pkg[key]=DM*number(r[factors[key]],factors[key],100)/100;
    for(const [k,v]of Object.entries(pkg))result[k]=number(result[k]+v,'aggregate-'+k);
  }
  assertIds(context.unallocatedFullSelfSupplyProductIds,unallocated,'unallocated-products');
  const metrics=[];
  for(const [k,v]of Object.entries(result)){
    metrics.push({key:'BeddingToManure.'+k,unit:units[k]+'/year',status:'finite',value:v});
    metrics.push({key:'BeddingToManure.'+k+'PerHa',unit:units[k]+'/ha/year',status:'finite',
      value:number(v/areaHa,'area-intensity-'+k)});
  }
  return {engineVersion:BEDDING_FLOW_VERSION,native:false,nativeParity:false,
    scope:'crop-bedding-plus-pre-intake-crop-feed-loss-only',
    areaHa,trace:{cropBeddingDM,cropFeedLossDM,carbonFractionOfOrganicMatter:.5},
    modules:{BeddingToManure:result},metrics};
}
