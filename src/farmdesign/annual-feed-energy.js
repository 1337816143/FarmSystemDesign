/** Energy and protein for verified FarmDESIGN 4.21.7.0 feed profiles. */
import {preparePeriodIntakeStructure} from './annual-feed-intake.js';

export const FEED_ENERGY_PROFILE='FarmSystemDesign/FarmDESIGN/4.21.7.0/feed-energy-protein-v1';
export const FEED_ENERGY_VERSION='0.1.0';
export const FEED_ENERGY_SCHEMA='FarmSystemDesign.FarmDESIGN.FeedEnergyDeclaration.v1';
export const FEED_ENERGY_UNITS=Object.freeze({
 cropEnergyAndProtein:'native energy per kg DM and protein g per kg DM',
 animalFeedEnergyAndProtein:'native energy per kg fresh and protein g per kg fresh',
 maintenanceEnergyAndProtein:'native energy and protein g per kg metabolic weight per day',
 outputEnergyAndProtein:'native energy and protein g per kg raw animal production',
 animalProduction:'raw kg per head per day',milkComposition:'mass percentages',pastureHours:'farm year hours'
});
const profiles=Object.freeze({
 'SV|NE|VEM|DVE':Object.freeze({key:'dutch-vem-dve',energyUnit:'kVEM/year',proteinUnit:'kg DVE/year',dutch:true}),
 'DMI|ME|MCal|CP':Object.freeze({key:'generic-me-mcal-cp',energyUnit:'1,000 Mcal/year',proteinUnit:'kg CP/year',dutch:false}),
 'DMI|ME|MJ|CP':Object.freeze({key:'generic-me-mj-cp',energyUnit:'GJ/year',proteinUnit:'kg CP/year',dutch:false}),
 'SV|TDN|g/kg|CP':Object.freeze({key:'generic-tdn-cp',energyUnit:'kg TDN/year',proteinUnit:'kg CP/year',dutch:false})
});
const limit=Number.MAX_SAFE_INTEGER,valid=Number.isFinite;
function need(ok,code){if(!ok)throw Object.assign(new Error('Unsupported feed energy and protein: '+code),{code});}
function val(x,label,max=limit){need(valid(x)&&x>=0&&x<=max,'invalid-'+label);return x;}
const add=(x,y,label)=>val(x+val(y,label),label);
const tuple=(f)=>[f.IntakeSystem,f.EnergySystem,f.EnergyUnit,f.ProteinSystem].join('|');
function getProfile(f){
 const key=tuple(f),profile=Object.hasOwn(profiles,key)?profiles[key]:null;
 need(profile,'feed-energy-system-unverified');
 return profile;
}
function findBlankFeedRows(t,feed){
 const f=t.FRM[0],system=f.IntakeSystem+'; '+f.EnergySystem+' ('+f.EnergyUnit+'); '+f.ProteinSystem+'; DMD auto';
 const blank={ANM:[],PRD:[],APR:[]};
 const verify=(table,id,raw)=>{
  if(raw==='')blank[table].push(id);
  else need(raw===system,'conflicting-feed-evaluation-system');
 };
 for(const [i,[head,weight]] of feed.herd.entries()){
  const r=t.ANM[i];if(head>0&&weight>0)verify('ANM',r.AnmID,r.FeedEvaluationSystem);
 }
 for(const [i,[use]] of feed.farmCrops.entries()){
  const r=t.PRD[i];if(use>0)verify('PRD',r.PrdID,r.FeedEvaluationSystem);
 }
 const headByAnimal=new Map(t.ANM.map((r,i)=>[r.AnmID,feed.herd[i][0]]));
 for(const [i,[use]] of feed.farmAnimalProducts.entries()){
  const r=t.APR[i];if(use>0||(headByAnimal.get(r.AnmID)>0&&r.Production>0))verify('APR',r.AprID,r.FeedEvaluationSystem);
 }
 return blank;
}
export function describePeriodEnergyProfile(t,heads,intakeClaim){
 const feed=preparePeriodIntakeStructure(t,heads,intakeClaim);
 const profile=getProfile(t.FRM[0]),blankFeedSystems=findBlankFeedRows(t,feed);
 return {key:profile.key,dutch:profile.dutch,energyUnit:profile.energyUnit,proteinUnit:profile.proteinUnit,blankFeedSystems};
}
function verifyEnergyInputs(t,claim,feed,profile){
 need(claim?.schema===FEED_ENERGY_SCHEMA&&claim.energyAndProteinReviewed===true,'feed-energy-units-unconfirmed');
 const units=claim.units??{};
 need(Object.keys(units).length===Object.keys(FEED_ENERGY_UNITS).length&&
   Object.entries(FEED_ENERGY_UNITS).every(([key,value])=>Object.hasOwn(units,key)&&units[key]===value),
   'feed-energy-units-unconfirmed');
 const blank=findBlankFeedRows(t,feed);
 need(claim.certifiedBlankFeedSystems&&
   Object.keys(claim.certifiedBlankFeedSystems).length===Object.keys(blank).length,
   'feed-system-rows-unconfirmed');
 for(const [key,ids] of Object.entries(blank)){
  const confirmed=claim.certifiedBlankFeedSystems[key];
  need(Array.isArray(confirmed)&&confirmed.length===ids.length&&new Set(confirmed).size===ids.length&&
    ids.every(id=>confirmed.includes(id)),'feed-system-rows-unconfirmed');
 }
 if(profile.dutch)need(claim.dutchMilkProfileReviewed===true,'limited-dutch-profile-unconfirmed');
}
function requirements(t,feed,profile){
 const byHerd=new Map(t.ANM.map((r,i)=>[r.AnmID,{...r,source:feed.herd[i],production:[]}]));
 for(const p of t.APR){
  const owner=byHerd.get(p.AnmID);
  need(owner,'missing-herd-reference');
  if(!owner.source[0])continue;
  const prod=val(p.Production,'Production');
  if(!prod)continue;
  const kind=typeof p.ProductType==='string'?p.ProductType.toLowerCase():null;
  need(kind==='milk'||kind==='meat','unverified-positive-animal-product-type');
  need(!owner.production.some(x=>x.kind===kind),'multiple-animal-products-of-one-type');
  const v={kind,prod};
  if(profile.dutch){
   need(p.EnergyRequirement===0&&p.ProteinRequirement===0,'manual-coefficients-with-dutch-profile');
   if(kind==='milk'){
    v.fat=val(p.FatContent,'FatContent',100);
    v.protein=val(p.ProteinContent,'ProteinContent',100);
    need(v.fat>0&&v.protein>0,'missing-dutch-milk-composition');
   }
  }else{
   v.energy=val(p.EnergyRequirement,'EnergyRequirement');
   v.protein=val(p.ProteinRequirement,'ProteinRequirement');
  }
  owner.production.push(v);
 }
 return [...byHerd.values()].map(a=>{
  const [heads,w,days]=a.source;
  need(w>0||!a.production.length,'positive-production-without-live-weight');
  if(!heads||!w)return {heads:0,w,days,pasture:0,base:0,cp:0,extra:0};
  const pasture=Number(a.Whereabouts.split('|')[1]);
  need(pasture<=days*24,'pasture-hours-outside-grazing-period');
  const mw=Math.pow(w,.75),base=val(a.MEMaintenance,'MEMaintenance')*mw;
  if(!profile.dutch){
   const extra=a.production.reduce((s,p)=>add(s,p.prod*p.energy,'energy-production'),0);
   const cp=a.production.reduce((s,p)=>add(s,p.prod*p.protein,'protein-production'),
     val(a.CPMaintenance,'CPMaintenance')*mw);
   return {heads,w,days,pasture,base,cp,extra};
  }
  const milk=a.production.find(r=>r.kind==='milk'),gain=a.production.find(r=>r.kind==='meat');
  const g=(gain?.prod??0)*1000;
  const fpcm=milk?(.337+.116*milk.fat+.06*milk.protein)*milk.prod:0;
  const c=milk?1+(fpcm-15)*.00165:1;
  const gramsMilkProtein=milk?milk.prod*milk.protein*10:0;
  // Older manual prints 443 and .000196. Recovered 4.21.7.0 course
  // behavior uses 442 and .000195 in its limited supported milk profile.
  const extra=.05*mw*g+fpcm*442*c;
  const cp=(2.75*Math.sqrt(w)+.2*Math.pow(w,.6))/.67+.005*mw*g+
    1.396*gramsMilkProtein+.000195*gramsMilkProtein**2;
  return {heads,w,days,pasture,base:base*c,cp,extra};
 });
}
/** Internal kernel: caller must first validate the document and compute its replacement herd counts. */
export function calculatePeriodEnergyAndProtein(t,heads,intakeClaim,claim){
 const feed=preparePeriodIntakeStructure(t,heads,intakeClaim);
 const profile=getProfile(t.FRM[0]);
 verifyEnergyInputs(t,claim,feed,profile);
 const demands=requirements(t,feed,profile);
 const crop=t.PRD.map((r,i)=>{
  const [use,f,loss]=feed.farmCrops[i];
  return use>0?[use,f,loss,val(r.VEM,'PRD-energy'),val(r.DVE,'PRD-protein')]:[0,0,0,0,0];
 });
 const product=t.APR.map((r,i)=>{
  const [use,f]=feed.farmAnimalProducts[i];
  return use>0?[use,f,val(r.VEM,'APR-energy'),val(r.DVE,'APR-protein')]:[0,0,0,0];
 });
 const periods=['GrazingPeriod','NonGrazingPeriod'].map((period,i)=>{
  const share=f=>i?f:1-f;
  let suppliedEnergy=0,suppliedProtein=0,requiredEnergy=0,requiredProtein=0;
  const push=(feed,e,p)=>{
   suppliedEnergy=add(suppliedEnergy,feed*e/1000,'offered-energy');
   suppliedProtein=add(suppliedProtein,feed*p/1000,'offered-protein');
  };
  for(const [dry,f,loss,e,p] of crop)push((dry*share(f))*(1-loss/100),e,p);
  for(const [fresh,f,e,p] of product)push(fresh*share(f),e,p);
  for(const {heads,days,pasture,base,cp,extra} of demands){
   const duration=i?365-days:days;
   if(!duration||!heads)continue;
   const activity=i?1:1+.2*pasture/(duration*24);
   requiredEnergy=add(requiredEnergy,(base*activity+extra)*heads*duration/1000,'required-energy');
   requiredProtein=add(requiredProtein,cp*heads*duration/1000,'required-protein');
  }
  const metric=(available,required,unit)=>{
   const raw=required?100*(available-required)/required:available===0?0:null;
   return {available,required,deviationPercent:valid(raw)?raw:null,unit};
  };
  return {period,indicators:{TDN:metric(suppliedEnergy,requiredEnergy,profile.energyUnit),
   CP:metric(suppliedProtein,requiredProtein,profile.proteinUnit)}};
 });
 return {profile:FEED_ENERGY_PROFILE,version:FEED_ENERGY_VERSION,feedSystem:profile.key,
  native:false,nativeParity:false,searchEligible:false,periods};
}

/** Imported 4.21.7.0 active percentages, using the freshly calculated current case. */
export function inspectEnergyProteinBounds(document,result){
 if(result?.profile!==FEED_ENERGY_PROFILE||result.version!==FEED_ENERGY_VERSION||result.farmId!==document.farmId||
    result.searchEligible!==false||!Array.isArray(result.periods)||!Array.isArray(document.optimization?.indicators))return [];
 const checked=[];
 for(const [index,row] of document.optimization.indicators.entries()){
  if(row?.Constrain!==true||row.CasID!==document.farmId||row.EntityType!=='sFeed'||
     !['TDN','CP'].includes(row.Variable)||!['GrazingPeriod.Deviation','NonGrazingPeriod.Deviation'].includes(row.ObjName))continue;
  const period=result.periods.find(p=>p.period+'.Deviation'===row.ObjName);
  const value=period?.indicators?.[row.Variable]?.deviationPercent;
  const min=row.Minimum,max=row.Maximum,supported=valid(value)&&valid(min)&&valid(max)&&min<=max;
  const eps=b=>1e-12*Math.max(1,Math.abs(value),Math.abs(b));
  checked.push({index,object:row.ObjName,indicator:row.Variable,min:valid(min)?min:null,
   max:valid(max)?max:null,value:valid(value)?value:null,unit:'percent',
   status:!supported?'unverified':value>=min-eps(min)&&value<=max+eps(max)?'within':'outside'});
 }
 return checked;
}
