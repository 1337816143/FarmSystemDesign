/** FarmDESIGN 4.21.7.0 two-period intake and structure only. Not an optimizer. */
export const FEED_INTAKE_VERSION='0.1.0';
export const FEED_INTAKE_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/feed-intake-structure-v1';
export const FEED_INTAKE_SCHEMA='FarmSystemDesign.FarmDESIGN.FeedIntakeDeclaration.v1';
export const FEED_INTAKE_UNITS=Object.freeze({
 area:'ha',grazingDuration:'days per 365-day model year',weight:'kg live mass per head',
 herdIntakeFactor:'percent live mass per day',cropYield:'kg fresh per ha per year',
 cropFeedAndUses:'kg dry matter per year or weights in FSS',cropSaturation:'native intake factor',
 cropStructure:'native structure per kg dry matter',animalFeed:'kg fresh per year',
 dryMatterAndCropLoss:'percent from 0 to 100',nonGrazing:'fraction from 0 to 1'
});
const cropUses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const valid=Number.isFinite,limit=Number.MAX_SAFE_INTEGER;
function need(ok,code){if(!ok)throw Object.assign(new Error('Unsupported intake and structure: '+code),{code});}
function amount(v,key,max=limit){need(valid(v)&&v>=0&&v<=max,'invalid-'+key);return v;}
const read=(row,key,max)=>amount(row[key],key,max);
function signed(v,key){need(valid(v)&&Math.abs(v)<=limit,'invalid-'+key);return v;}
function modeAndCover(t,claim,heads){
 need(claim?.schema===FEED_INTAKE_SCHEMA&&claim.sourceComplete===true&&claim.periodsReviewed===true,'feed-coverage-unconfirmed');
 const units=claim.units??{};
 need(Object.keys(units).length===Object.keys(FEED_INTAKE_UNITS).length&&
   Object.entries(FEED_INTAKE_UNITS).every(([k,v])=>Object.hasOwn(units,k)&&units[k]===v),'feed-units-unconfirmed');
 need(['DMI','SV'].includes(t.FRM[0].IntakeSystem),'unverified-intake-system');
 need(heads instanceof Map&&heads.size===t.ANM.length,'unverified-animal-counts');
 // Annual pasture vs stable calculations were replayed for no off-farm time.
 for(const a of t.ANM){
  const where=a.Whereabouts;
  need(typeof where==='string'&&/^\d+\|\d+\|\d+\|0$/u.test(where),'off-farm-or-unverified-location');
  need(typeof a.OffFarmString==='string'&&/^0(?:@0){23}$/u.test(a.OffFarmString),
   'off-farm-or-unverified-periods');
  const whereHours=where.split('|').map(Number).reduce((s,n)=>s+n,0);
  const count=amount(heads.get(a.AnmID),'modeled-headcount',2147483647);
  need(Number.isInteger(count),'unverified-animal-counts');
  need(whereHours===8760||(whereHours===0&&(count===0||a.Weight===0)),'unverified-location-hours');
 }
}
export function preparePeriodIntakeStructure(t,heads,claim) {
 // Internal kernel only; caller must use the FarmDESIGN NativeTables v1
 // integrity/ownership/coverage guards and resolveHerd(t,true) before calling.
 modeAndCover(t,claim,heads);
 const area=new Map(t.CRP.map(p=>[p.CrpID,0]));
 for(const r of t.RCR){
  need(area.has(r.CrpID),'unverified-crop-reference');
  area.set(r.CrpID,amount(area.get(r.CrpID)+read(r,'Area'),'crop-area'));
 }
 const idsWithProducts=new Set(t.PRD.map(p=>p.CrpID));
 const missing=[...area].filter(([id,ha])=>ha>0&&!idsWithProducts.has(id)).map(([id])=>id);
 need(Array.isArray(claim.certifiedNoProductCropIds)&&claim.certifiedNoProductCropIds.length===missing.length&&
   new Set(claim.certifiedNoProductCropIds).size===missing.length&&missing.every(id=>claim.certifiedNoProductCropIds.includes(id)),
   'feed-no-crop-product-coverage');
 const farmCrops=t.PRD.map(p=>{
  need(area.has(p.CrpID),'unverified-crop-reference');
  need(typeof p.FullSelfSupply==='boolean','unverified-crop-use-mode');
  const toAnimals=read(p,'ToAnimals');
  const total=cropUses.reduce((sum,k)=>amount(sum+read(p,k),'use-weights'),0);
  const yieldFresh=read(p,'FreshYield');
  const dm=read(p,'DMContent',100);
  const production=amount(area.get(p.CrpID)*yieldFresh*dm/100,'crop-dry-yield');
  need(!(area.get(p.CrpID)*yieldFresh>0&&dm===0),'unverified-crop-dry-matter');
  const used=p.FullSelfSupply&&total>0?toAnimals/total*production:toAnimals;
  if(used===0)return [0,0,0,0,0];
  return [used,read(p,'FractionNonGrazPeriod',1),read(p,'FeedLoss',100),read(p,'SaturationValue'),signed(p.StructureValue,'StructureValue')];
 });
 const farmAnimalProducts=t.APR.map(p=>{
  need(heads.has(p.AnmID)&&typeof p.FullSelfSupply==='boolean','unverified-animal-product');
  const use=read(p,'ToAnimals');
  // Active APR self-supply remains outside the animal-product replay scope.
  if(p.FullSelfSupply){
   const gross=read(p,'Production')*read(p,'MarketableProportion',1)*heads.get(p.AnmID)*365;
   need(gross===0&&p.ToHomeUse===0&&use===0,'unverified-animal-full-self-supply');
  }
  if(use===0)return [0,0,0];
  const dm=read(p,'DMContent',100);
  need(dm>0,'unverified-animal-dry-matter');
  return [use,read(p,'FractionNonGrazPeriod',1),dm];
 });
 const herd=t.ANM.map(a=>{
  const head=heads.get(a.AnmID),weight=read(a,'Weight');
  const days=read(a,'LengthGrazingPeriod',365);
  need(Number.isInteger(days),'fractional-grazing-days-unverified');
  return [head,weight,days,read(a,'EDMFactor'),read(a,'STRFactor')];
 });
 return {farmCrops,farmAnimalProducts,herd};
}
export function calculatePeriodIntakeAndStructure(t,heads,claim) {
 const {farmCrops,farmAnimalProducts,herd}=preparePeriodIntakeStructure(t,heads,claim);
 return {profile:FEED_INTAKE_PROFILE,version:FEED_INTAKE_VERSION,native:false,nativeParity:false,searchEligible:false,
  periods:['GrazingPeriod','NonGrazingPeriod'].map((period,i)=>{
   const supplied={EDM:0,STR:0},required={EDM:0,STR:0},indicators={};
   const fraction=v=>i?v:1-v;
   function add(acc,key,x){
    const check=key==='STR'&&acc===supplied?signed:amount;
    acc[key]=check(acc[key]+check(x,key),key);
   }
   // Crop usage is dry mass; APR usage is fresh mass. Do not expose their
   // mixed legacy "Available.DM" sum as a physical kg-DM quantity.
   for(const [use,f,loss,sv,str] of farmCrops){
    const dry=(use*fraction(f))*(1-loss/100);
    add(supplied,'EDM',dry*sv);add(supplied,'STR',dry*str);
   }
   for(const [fresh,f,dm] of farmAnimalProducts)add(supplied,'EDM',(fresh*fraction(f))*dm/100);
   for(const [head,w,g,edm,str] of herd){
    const intake=head*(w*edm/100)*(i?365-g:g);
    add(required,'EDM',intake);add(required,'STR',intake*str);
   }
   for(const key of ['EDM','STR']){
    const available=supplied[key],demand=required[key];
    const deviationPercent=demand?100*(available-demand)/demand:available===0?0:null;
    indicators[key]={available,required:demand,deviationPercent:valid(deviationPercent)?deviationPercent:null};
   }
   return {period,indicators};
  })};
}
/** Checked inputs/current-case diagnostics only; never proves native feasibility. */
export function inspectIntakeStructureBounds(document,result){
 if(result?.profile!==FEED_INTAKE_PROFILE||result.version!==FEED_INTAKE_VERSION||
    result.farmId!==document.farmId||result.searchEligible!==false||!Array.isArray(result.periods))return [];
 const raw=document.optimization?.indicators;
 if(!Array.isArray(raw))return [];
 const rows=[];
 for(const [index,row] of raw.entries()){
  if(row?.Constrain!==true||row.CasID!==document.farmId||row.EntityType!=='sFeed'||
    !['EDM','STR'].includes(row.Variable)||!['GrazingPeriod.Deviation','NonGrazingPeriod.Deviation'].includes(row.ObjName))continue;
  const period=result.periods.find(x=>x.period+'.Deviation'===row.ObjName);
  const value=period?.indicators?.[row.Variable]?.deviationPercent;
  const min=row.Minimum,max=row.Maximum;
  const supported=valid(value)&&valid(min)&&valid(max)&&min<=max;
  const eps=b=>1e-12*Math.max(1,Math.abs(value),Math.abs(b));
  rows.push({index,object:row.ObjName,indicator:row.Variable,min:valid(min)?min:null,
   max:valid(max)?max:null,value:valid(value)?value:null,unit:'percent',
   status:!supported?'unverified':value>=min-eps(min)&&value<=max+eps(max)?'within':'outside'});
 }
 return rows;
}
