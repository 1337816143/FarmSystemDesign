/**
 * An independent annual crop-residue ledger, not total farm biogas production.
 * Farm DESIGN Manual 4.21.7 §§6.9, 7.4, 9.1, 9.7; historical 4.21.5.0
 * counterfactual: FARMDESIGN_SOURCE_SPEC §§3.5 and 7.
 */
import {evaluateAccounting} from './accounting.js';

export const CROP_DIGESTION_VERSION='0.1.0';
const number=x=>Number.isFinite(x) && x>=0 ? x : null;
const fraction=x=>number(x)!==null && x<=1 ? x : null;
const mass=(x,y)=>x!==null && y!==null ? number(x*y) : null;
const carbonFractionOfCropOM = 0.45;
const source='Farm DESIGN Manual 4.21.7 §§6.9, 7.4, 9.1, 9.7; FARMDESIGN_SOURCE_SPEC §§3.5, 7 (4.21.5.0)';
const fields=[
  ['SubstrateDM','作物发酵底物干重','Crop dry matter to digester','kg DM/year'],
  ['SubstrateC','作物发酵底物含碳量','Crop substrate carbon','kg C/year'],
  ['DegradedC','作物底物降解碳','Degraded crop carbon','kg C/year'],
  ['ResidueC','作物消化残余碳','Residual crop carbon','kg C/year'],
  ['CH4Produced','作物底物甲烷产量','Methane from crop substrates','m³ CH₄ (STP)/year'],
  ['EnergyProduced','作物底物甲烷能量','Methane energy from crop substrates','MJ/year']
];

export function evaluateCropDigestion(document) {
  // Recompute the allocation under the same input; never consume a stale
  // result from another farm, a previous area, or a previous product use.
  const ledger=evaluateAccounting(document).modules.ProductAmounts.ByCropProduct;
  const t=document.tables, farm=t.FRM[0], warnings=[];
  const methane=fraction(farm.ProportionCH4inBiogas);
  const lhv=number(farm.LowerHeatingValueCH4);
  const rows=new Map((t.PRD??[]).map(p=>[p.PrdID,p]));
  const reasons=new Set();
  if(!ledger?.length) reasons.add('缺少 PRD 产品记录 / No PRD rows');
  const detail=(ledger??[]).map(item=>{
    const p=rows.get(item.PrdID);
    const dm=number(item.DestinationsDM?.ToEnergyProduction);
    if(dm===null) reasons.add('PRD.'+p.PrdID+': 无有效用途分配 / Unresolved allocation');
    const ash=number(p.AshContent);
    const rate=fraction(p.DegradationRateEP);
    if(dm>0 && ash===null) reasons.add('PRD.'+p.PrdID+'.AshContent: 缺少灰分 / Missing ash content');
    // AshContent is an input percentage. DegradationRateEP and methane are
    // fractions. The 0.45 factor here is for plant material, not manure.
    const c=dm===0 ? 0 : mass(dm,ash!==null && ash<=100?(1-ash/100)*carbonFractionOfCropOM:null);
    if(c>0 && rate===null) reasons.add('PRD.'+p.PrdID+'.DegradationRateEP: 应为 0–1 / Expected a fraction');
    const degraded=c===0?0:mass(c,rate);
    const residue=degraded!==null && c!==null ? number(c-degraded) : null;
    if(degraded>0 && methane===null) reasons.add('FRM.ProportionCH4inBiogas: 应为 0–1 / Expected a fraction');
    // C -> CH4 mass (16/12) -> volume at STP (22.4/16 m³/kg CH4).
    const gas=degraded===0 ? 0 : mass(mass(degraded,methane),22.4/12);
    if(gas>0 && !(lhv>0)) reasons.add('FRM.LowerHeatingValueCH4: 必须提供正的 MJ/m³ 低位热值 / Positive MJ/m³ required');
    const energy=gas===0 ? 0 : mass(gas,lhv>0?lhv:null);
    return {PrdID:p.PrdID,CrpID:p.CrpID,SubstrateDM:dm,SubstrateC:c,
      DegradedC:degraded,ResidueC:residue,CH4Produced:gas,EnergyProduced:energy};
  });
  const totals={ByProduct:ledger?detail:null};
  const metrics=fields.map(([name,labelZh,labelEn,unit])=>{
    let value=detail.length ? 0 : null;
    for(const row of detail){
      if(row[name]===null){value=null; break;}
      value=number(value+row[name]);
      if(value===null) break;
    }
    totals[name]=value;
    return {key:'CropDigestion.'+name,label:labelZh+' / '+labelEn,labelZh,labelEn,unit,value,
      status:value===null?'unavailable':'finite',source,
      reason:value===null ? [...reasons].join('; ') || '数值溢出 / Numeric overflow' : null};
  });
  if(!Array.isArray(t.MAN) || t.MAN.some(m=>m.FractionToBiogas!==0))
    warnings.push('未计入粪肥发酵，结果仅含作物底物。 / Manure digestion is not included; crop substrates only.');
  if(totals.SubstrateDM===0)
    warnings.push('无作物产品分配至发酵，按零投入核算。 / No crop product was allocated to digestion.');
  if(totals.DegradedC>0 && methane===0)
    warnings.push('甲烷比例填写为 0，请核对该情景。 / Methane fraction entered as zero; verify the scenario.');
  return {engine:'FarmSystemDesign crop digestion',engineVersion:CROP_DIGESTION_VERSION,native:false,
    referenceManual:'4.21.7 (2019-04-25)',farmId:document.farmId,scope:'crop-substrates-only',
    modules:{CropDigestion:totals},metrics,warnings};
}
