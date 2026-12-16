/** An offline, read-only cross-check of the saved gross bioenergy objective.
 * Scope: positive crop digestion or confirmed zero allocation, no other fuels.
 * This is not the feed energy balance, an optimization or net electricity.
 */
import {digest,parseDocument,TABLES,validateDocument} from './document.js';
import {evaluateCropDigestion,CROP_DIGESTION_VERSION} from './crop-digestion.js';
import {activeIndicators,inspectDecisionSpace,requireDecision as need} from './native-decision-contract.js';
import {auditOriginalPair} from './native-reference-replay.js';

export const ENERGY_OBJECTIVE='EnergyFlow:EnergyProduction:TotalEnergyProduced';
export const ENERGY_CONFIRMATION='FarmSystemDesign.FarmDESIGN.CropEnergyScope.v1';
export const ZERO_ENERGY_CONFIRMATION='FarmSystemDesign.FarmDESIGN.ZeroCropAllocation.v1';
export const ENERGY_UNITS=Object.freeze({
  area:'ha',freshYield:'kg fresh/ha/year',dryMatterAndAsh:'percent',
  cropUses:'kg DM/year or weights in full self-supply',degradation:'fraction',
  methaneInBiogas:'fraction',methaneHeatingValue:'MJ/m3 CH4 at STP'
});
const version='4.21.7.0',unit='MJ/year',uses=['ToAnimals','ToBedding','ToHomeUse','ToSoil','ToEnergyProduction'];
const normal=v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=2147483647;
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const same=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8+1e-12*Math.abs(b);
const ordered=a=>Array.isArray(a)&&a.length<=5000&&Object.keys(a).length===a.length&&
  Object.keys(a).every((k,i)=>k===String(i));
const exactKeys=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const boundaries={native:false,nativeParity:false,searchEligible:false,completeEnergyLedger:false,
  wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',verifiedForEdits:false};

/** An explicit all-zero substrate decision, not an absent product, missing
 * coefficient, underflow or a positive allocation yielding no methane.
 * Limit this branch to active crop-product controls on productive fields.
 * Plain zero-valued defaults with no adjustable fermentation rate stay closed.
 */
export function hasZeroCropAllocation(d){
  try{
    const t=d.tables,f=t.FRM[0];
    if(!t.RCR.length||!t.RCR.every(r=>normal(r.Area)&&r.Area>0)||
       !t.MAN.length||!t.MAN.every(m=>m.FractionToBiogas===0&&m.FractionToFirewood===0&&m.FractionToSoil===1)||
       !normal(f.ProportionCH4inBiogas)||f.ProportionCH4inBiogas<=0||f.ProportionCH4inBiogas>1||
       !normal(f.LowerHeatingValueCH4)||f.LowerHeatingValueCH4<=0)return false;
    const area=new Map();
    for(const r of t.RCR)area.set(r.CrpID,(area.get(r.CrpID)??0)+r.Area);
    const parents=new Set(t.PRD.map(p=>p.CrpID));
    if([...area.keys()].some(k=>!parents.has(k))||!t.PRD.every(p=>
      p.ToEnergyProduction===0&&p.ToBurning===0&&p.ToFireWood===0&&uses.every(k=>normal(p[k]))&&
      typeof p.FullSelfSupply==='boolean'&&(!p.FullSelfSupply||uses.some(k=>p[k]>0))&&
      normal(p.FreshYield)&&normal(p.DMContent)&&p.DMContent>0&&p.DMContent<=100&&
      normal(p.AshContent)&&p.AshContent<100&&normal(p.DegradationRateEP)&&p.DegradationRateEP<=1))return false;
    if(!t.APR.every(p=>id(p.AprID)&&p.FrmID===d.farmId&&
      ['ToEnergyProduction','ToBurning','ToFireWood'].every(k=>!Object.hasOwn(p,k)||p[k]===0)))return false;
    const slots=inspectDecisionSpace(d).rows.filter(r=>r.pointer==='CropProduct.ToEnergyProduction');
    let convertible=false;
    for(const r of slots){
      const p=t.PRD[r.position],yieldDM=area.get(p.CrpID)*p.FreshYield*p.DMContent/100;
      if(r.blocked||r.minimum!==0||r.original!==0||r.maximum<=0||!normal(yieldDM)||yieldDM<=0)return false;
      // Confirm that at least one allowed increase could actually yield
      // positive methane energy, even if some products are non-degradable.
      const step=Math.min(1,r.maximum),total=uses.reduce((s,k)=>s+p[k],step);
      const dm=p.FullSelfSupply?yieldDM*(step/total):step;
      const heat=dm*(1-p.AshContent/100)*0.45*p.DegradationRateEP*
        f.ProportionCH4inBiogas*(22.4/12)*f.LowerHeatingValueCH4;
      if(normal(heat)&&heat>0)convertible=true;
    }
    return convertible;
  }catch{return false;}
}

function scope(d,c){
  need(id(d?.farmId)&&d?.provenance?.version===version&&d.runtimeOptions?.networkMetrics==='None',
    'unsupported-energy-origin');
  const t=d.tables,keys=Object.keys(TABLES);
  const zero=c?.schema===ZERO_ENERGY_CONFIRMATION;
  need(exactKeys(c,[...(zero?['confirmedZeroAllocation']:[]),'schema','sourceInputDigest','units','completeAnnualCoverage','noOtherEnergySources',
    'tableCounts','certifiedNoProductCropIds'])&&(zero?c.confirmedZeroAllocation===true:c.schema===ENERGY_CONFIRMATION)&&
    c.completeAnnualCoverage===true&&c.noOtherEnergySources===true,
    'energy-scope-unconfirmed');
  need(exactKeys(c.units,Object.keys(ENERGY_UNITS))&&
    Object.entries(ENERGY_UNITS).every(([k,v])=>c.units[k]===v),'energy-units-unconfirmed');
  need(exactKeys(t,keys)&&exactKeys(c.tableCounts,keys)&&keys.every(k=>ordered(t[k])&&
    t[k].length===c.tableCounts[k]&&t[k].every(plain)),'energy-table-counts');
  need(!validateDocument(d).length,'energy-input');
  need(ordered(d.optimization?.indicators)&&d.optimization.indicators.every(plain),'invalid-energy-indicators');
  const role=activeIndicators(d).find(r=>r.key===ENERGY_OBJECTIVE);
  need(role?.objective&&role.direction==='max'&&!role.constraint,'unsupported-energy-role');
  const saved=d.optimization.indicators.filter(r=>r.OuvID===role.id);
  need(saved.length===1&&Number.isFinite(saved[0].Weight),'ambiguous-energy-role');
  for(const [key,pk] of Object.entries({MAN:'ManID',ROT:'RotID',CRP:'CrpID',PRD:'PrdID'})){
    need(t[key].length>0&&t[key].every(r=>id(r[pk])&&r.FrmID===d.farmId),'energy-identity');
  }
  need(t.MAN.every(m=>m.FractionToBiogas===0&&m.FractionToFirewood===0),'manure-or-wood');
  const f=t.FRM[0];
  need(normal(f.ProportionCH4inBiogas)&&f.ProportionCH4inBiogas>0&&f.ProportionCH4inBiogas<=1&&
    normal(f.LowerHeatingValueCH4)&&f.LowerHeatingValueCH4>0,'energy-conversion');
  const areas=new Map(t.CRP.map(r=>[r.CrpID,0])),seen=new Set();
  for(const r of t.RCR){
    const tag=r.RotID+':'+r.CrpID;
    need(id(r.RcrID)&&id(r.RotID)&&id(r.CrpID)&&normal(r.Area)&&!seen.has(tag),'energy-area');
    seen.add(tag);areas.set(r.CrpID,r.Area+areas.get(r.CrpID));
  }
  const ha=t.RCR.reduce((sum,r)=>sum+r.Area,0);
  need(normal(ha)&&ha>0,'energy-area');
  const products=new Set(t.PRD.map(r=>r.CrpID));
  const missing=[...areas].filter(([key,n])=>n>0&&!products.has(key));
  const allowed=c.certifiedNoProductCropIds;
  need(ordered(allowed)&&allowed.length===missing.length&&allowed.every(id)&&
    missing.every(([key])=>allowed.includes(key)),'energy-crop-coverage');
  const masses=new Map();
  for(const p of t.PRD){
    need(p.ToBurning===0&&p.ToFireWood===0,'crop-burning-or-wood');
    need(typeof p.FullSelfSupply==='boolean'&&normal(p.FreshYield)&&normal(p.DMContent)&&p.DMContent<=100&&
      normal(p.AshContent)&&p.AshContent<=100&&normal(p.DegradationRateEP)&&p.DegradationRateEP<=1&&
      uses.every(k=>normal(p[k])),'energy-product-input');
    const weights=uses.reduce((s,k)=>s+p[k],0);
    need(normal(weights)&&(!p.FullSelfSupply||weights>0),'unallocated-energy-product');
    const harvest=areas.get(p.CrpID)*p.FreshYield*p.DMContent/100;
    need(normal(harvest),'energy-overflow');
    const amount=p.FullSelfSupply?harvest*(p.ToEnergyProduction/weights):p.ToEnergyProduction;
    need(normal(amount),'energy-overflow');
    masses.set(p.PrdID,{cropId:p.CrpID,amount});
  }
  return {role:{...role,weight:saved[0].Weight},masses};
}

/** Recompute on an isolated input with an external, input-bound unit/coverage declaration.
 * A different, explicit declaration is needed for zero allocation.
 */
export async function reviewCropEnergyObjective(document,confirmation){
  const d=structuredClone(document),c=structuredClone(confirmation);
  const {role,masses}=scope(d,c),sourceInputDigest=await digest(d);
  need(sourceInputDigest===c.sourceInputDigest,'stale-energy-confirmation');
  const result=evaluateCropDigestion(d),ledger=result.modules.CropDigestion;
  const products=ledger.ByProduct,seen=new Set();
  need(result.scope==='crop-substrates-only'&&result.farmId===d.farmId&&
    products?.length===masses.size,'incomplete-energy-ledger');
  for(const row of products){
    const source=masses.get(row.PrdID);
    need(source&&row.CrpID===source.cropId&&!seen.has(row.PrdID)&&same(row.SubstrateDM,source.amount),
      'energy-product-identity');
    seen.add(row.PrdID);
    need(['SubstrateDM','SubstrateC','ResidueC','DegradedC','CH4Produced','EnergyProduced'].every(k=>normal(row[k]))&&
      same(row.ResidueC+row.DegradedC,row.SubstrateC),'unbalanced-crop-energy');
  }
  const metric=result.metrics.find(m=>m.key==='CropDigestion.EnergyProduced');
  need(metric?.status==='finite'&&metric.unit===unit&&normal(metric.value)&&metric.value===ledger.EnergyProduced&&
    normal(ledger.CH4Produced)&&same(metric.value,ledger.CH4Produced*d.tables.FRM[0].LowerHeatingValueCH4),
    'unbalanced-crop-energy');
  if(c.schema===ZERO_ENERGY_CONFIRMATION){
    need(hasZeroCropAllocation(d)&&metric.value===0&&ledger.CH4Produced===0&&
      products.every(p=>['SubstrateDM','SubstrateC','ResidueC','DegradedC','CH4Produced','EnergyProduced']
        .every(k=>p[k]===0)),'invalid-zero-crop-allocation');
  }else need(metric.value>0&&ledger.CH4Produced>0,'no-positive-crop-energy');
  return {schema:'FarmSystemDesign.FarmDESIGN.CropEnergyObjective',schemaVersion:1,...boundaries,
    originalReference:version,sourceInputDigest,confirmationDigest:await digest(c),farmId:d.farmId,
    engineVersion:CROP_DIGESTION_VERSION,scope:'annual-crop-digestion-only',outputIndicator:role,
    unit,value:metric.value,byProduct:products};
}

const map={AmountCarbon:'SubstrateC',ResidueC:'ResidueC',CH4Produced:'CH4Produced',EnergyProduced:'EnergyProduced'};
const compare=(value,reference)=>({value,reference,exact:Object.is(value,reference),
  sameSign:Math.sign(value)===Math.sign(reference),withinTolerance:same(value,reference)});

/** In the zero branch, a small nonzero number is not a match. Require
 * both native ledgers and their exported metric rows, including unused
 * destinations; never let omissions silently count as zero.
 */
function checkZeroEnergyReference(d,original){
  const e=original.modules.Energy,p=original.modules.ProductAmounts?.Products;
  const channels=['ToEnergyProduction','ToFireWood','ToBurning'];
  const solids=['DM','OM','C','N','P','K'];
  const keys=[...d.tables.PRD.map(x=>String(100000+x.PrdID)),...d.tables.APR.map(x=>String(200000+x.AprID))];
  need(new Set(keys).size===keys.length&&exactKeys(p,keys),'zero-energy-reference-products');
  const wanted=new Set(['Energy.TotalEnergyProduced','Energy.CarbonLossField']);
  for(const id of keys)for(const field of channels)wanted.add('ProductAmounts.Products.'+id+'.'+field);
  for(const id of Object.keys(e.EnergyCropProds))
    for(const field of Object.keys(map))wanted.add('Energy.EnergyCropProds.'+id+'.'+field);
  for(const prefix of ['Energy.Digestate',...Object.keys(e.EnergyManure).map(id=>'Energy.EnergyManure.'+id)]){
    for(const field of solids)wanted.add(prefix+'.Mass.'+field);
    for(const field of Object.keys(map))wanted.add(prefix+'.'+field);
  }
  wanted.add('Energy.Digestate.MineralN');wanted.add('Energy.Digestate.OrganicN');
  const matched=new Set();
  for(const row of original.metrics){
    if(!wanted.has(row?.key)){
      // Keep identity fields separate from the numeric zero checks. An
      // extra allocation or energy source cannot hide behind a zero total.
      if(row?.key?.startsWith('Energy.')){
        const ref=row.key.split('.').reduce((parent,k)=>parent?.[k],original.modules);
        need(/\.(CropID|ManureID)$/.test(row.key)&&Number.isSafeInteger(ref)&&row.value===ref&&
          row.native===true&&row.status==='finite','unexpected-zero-energy-field');
      }else need(!/^ProductAmounts\.Products\..*\.(ToEnergyProduction|ToFireWood|ToBurning)$/.test(row?.key),
        'unexpected-zero-energy-field');
      continue;
    }
    const reported=row.key.split('.').reduce((parent,k)=>parent?.[k],original.modules);
    need(!matched.has(row.key)&&reported===0&&row.value===0&&row.status==='finite'&&row.native===true&&
      (row.key!=='Energy.TotalEnergyProduced'||row.unit===unit),'nonzero-or-invalid-energy-reference');
    matched.add(row.key);
  }
  need(matched.size===wanted.size,'missing-zero-energy-reference');
}

/** Original reports are comparison targets only and must resolve to the same inputs.
 * EnergyCropProds is keyed by product ID; its CropID identifies the parent crop.
 */
export async function compareArchivedCropEnergy(inputBytes,outputBytes,confirmation){
  need(inputBytes instanceof Uint8Array&&inputBytes.byteLength>0&&inputBytes.byteLength<=8*1024*1024&&
    outputBytes instanceof Uint8Array&&outputBytes.byteLength>0&&outputBytes.byteLength<=32*1024*1024,
    'invalid-archive-size');
  const input=new Uint8Array(inputBytes),output=new Uint8Array(outputBytes),c=structuredClone(confirmation);
  const archive=await auditOriginalPair(input,output),decode=x=>new TextDecoder('utf-8',{fatal:true}).decode(x);
  const d=parseDocument(decode(input)),original=JSON.parse(decode(output));
  const r=await reviewCropEnergyObjective(d,c);
  const ref=archive.rows.find(v=>v.key===ENERGY_OBJECTIVE);
  const metric=original.metrics.find(v=>v?.key===ENERGY_OBJECTIVE);
  const constraint=original.constraints.find(v=>v?.key===ENERGY_OBJECTIVE);
  const zero=c.schema===ZERO_ENERGY_CONFIRMATION,valid=v=>normal(v)&&(zero?v===0:v>0);
  need(valid(constraint?.value)&&constraint.enabled===false,'energy-reference-limit');
  need(r.sourceInputDigest===archive.sourceInputDigest&&ref?.id===r.outputIndicator.id&&
    ref?.unit===unit&&metric.isObjective===true&&metric.direction===1&&valid(ref.referenceValue),'energy-reference-mismatch');
  const energy=original.modules?.Energy,manures=energy?.EnergyManure,crops=energy?.EnergyCropProds;
  need(exactKeys(manures,d.tables.MAN.map(m=>String(m.ManID)))&&d.tables.MAN.every(m=>{
    const row=manures[m.ManID];
    return row?.ManureID===m.ManID&&['DM','OM','C','N','P','K'].every(k=>row.Mass?.[k]===0)&&
      Object.keys(map).every(k=>row[k]===0);
  }),'unconfirmed-manure-reference');
  need(exactKeys(crops,r.byProduct.map(p=>String(p.PrdID))),'missing-energy-products');
  let gross=0;
  const comparisons=[];
  for(const row of r.byProduct){
    const originalProduct=crops[row.PrdID];
    need(originalProduct?.CropID===row.CrpID,'energy-reference-crop');
    for(const [key,k] of Object.entries(map)){
      const reference=originalProduct[key];
      need(normal(reference),'invalid-energy-reference');
      comparisons.push({productId:row.PrdID,key,...compare(row[k],reference)});
    }
    gross+=originalProduct.EnergyProduced;
  }
  if(zero)checkZeroEnergyReference(d,original);
  need(valid(gross)&&valid(energy.TotalEnergyProduced)&&
    same(gross,energy.TotalEnergyProduced)&&same(gross,ref.referenceValue)&&same(energy.TotalEnergyProduced,ref.referenceValue),
    'unreconciled-energy-reference');
  return {...boundaries,farmId:d.farmId,unit,originalReference:version,sourceInputDigest:r.sourceInputDigest,
    rawInputDigest:archive.rawInputDigest,rawOutputDigest:archive.rawOutputDigest,archiveIdentity:archive.archiveIdentity,
    objective:compare(r.value,ref.referenceValue),products:comparisons};
}
