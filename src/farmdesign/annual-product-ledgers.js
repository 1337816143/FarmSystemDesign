/**
 * The annual economics drill-down is separate from the 19-term profit ledger.
 * It never patches annual results, evaluates objectives or reads saved outcomes.
 */
import {canonical,digest} from './document.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {PROFIT_POINTER,reviewAnnualOperatingProfit,reviewAnnualProfitOnly} from './annual-profit-constraint.js';
import {ANNUAL_FORM_LIMIT} from './annual-structure-panel.js';
import {prepareAnnualBeddingHerd as annualHeads} from './annual-structure.js';

const UNITS=Object.freeze({
  costsAndSubsidies:'source-currency/ha/year',freshPrice:'source-currency/kg-fresh',
  cropYield:'kg-fresh/ha/year',cropDestinations:'kg-DM/year-or-self-supply-weights',
  animalYield:'kg-fresh/head/day',animalUse:'kg-fresh/year'
});
const ORDINARY_USES=['ToSoil','ToAnimals','ToBedding','ToHomeUse'];
const scope='FarmSystemDesign.AnnualProductUnits.v1';
const numeric=x=>{
  check(Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER,'ledger-number');
  return x===0?0:x;
};
function mult(a,b){
  const x=numeric(a*b);
  check(x!==0||a===0||b===0,'ledger-underflow');
  return x;
}
function ratio(x,d){
  if(d===0)return null;
  const y=numeric(x/d);
  check(y!==0||x===0,'ledger-underflow');
  return y;
}
function label(item){
  const s=item?.Name;
  check(typeof s==='string'&&s.trim().length>0&&s.length<=256&&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s),'ledger-name');
  return s;
}
function reconcile(rows,key,total){
  const actual=rows.reduce((s,r)=>numeric(s+r[key]),0);
  check(Number.isFinite(total)&&Math.abs(actual-total)<=1e-8+1e-12*Math.abs(total),'ledger-sum');
}

/** Bind this additional units declaration to this run, not to an editable farm ID. */
export async function declareAnnualProductUnits(annualRun,confirmed){
  check(confirmed===true,'ledger-units');
  return {schema:scope,sourceRunDigest:await digest(annualRun),units:{...UNITS}};
}

function cropAccounts(t){
  const crops=new Map(t.CRP.map(c=>[c.CrpID,{id:c.CrpID,CropName:label(c),area:0,Returns:0}]));
  for(const r of t.RCR){
    const crop=crops.get(r.CrpID);
    crop.area=numeric(crop.area+r.Area);
  }
  const cropProducts=t.PRD.map(p=>{
    const crop=crops.get(p.CrpID),a=crop.area;
    const fresh=mult(a,p.FreshYield),produced=mult(fresh,ratio(p.DMContent,100));
    // The 4.21.7.0 archived product accounts differ by column. The amount
    // column omits energy, while the ratio includes it in its denominator.
    // Burning/firewood are already blocked by the annual accounting profile.
    const conventional=ORDINARY_USES.reduce((s,k)=>numeric(s+p[k]),0);
    const all=numeric(conventional+p.ToEnergyProduction);
    const allocated=x=>p.FullSelfSupply?(all===0?0:mult(produced,ratio(x,all))):x;
    const used=allocated(conventional),energy=allocated(p.ToEnergyProduction);
    const demand=p.FullSelfSupply?(all===0?0:produced):all;
    const value=mult(fresh,p.FreshPrice);
    crop.Returns=numeric(crop.Returns+value);
    return {id:p.PrdID,cropId:p.CrpID,Name:crop.CropName+'.'+label(p),area:a,
      AmountProduced:produced,AmountUsed:used,energy,demand,
      PurchaseSaleBalance:numeric(used-produced),SelfSupply:ratio(produced,demand),
      Returns:value,ReturnsPerHa:ratio(value,a)};
  });
  const cropMargins=t.CRP.map(c=>{
    const item=crops.get(c.CrpID),a=item.area;
    const CultivationCosts=mult(c.Costs,a),ContractWorkCosts=mult(c.ContractWorkCosts,a);
    // Manual 4.21.7 p.52 prints a minus before subsidy. The archived
    // positive-subsidy rows and the verified whole-farm ledger ADD it.
    const Subsidies=mult(c.Subsidies,a);
    const Margin=numeric(item.Returns+Subsidies-CultivationCosts-ContractWorkCosts);
    return {...item,CultivationCosts,ContractWorkCosts,Subsidies,Margin,MarginPerHa:ratio(Margin,a)};
  });
  return {cropMargins,cropProducts};
}
function animalAccounts(doc,counts){
  const t=doc.tables,heads=annualHeads(doc,counts),animals=new Map(t.ANM.map(a=>[a.AnmID,label(a)]));
  return t.APR.map(p=>{
    const type=p.ProductType.toLowerCase();
    // Other active species/products and edible fractions have no supporting
    // native product-level comparisons under this accounting profile.
    check((type==='milk'&&p.MarketableProportion===1)||(type==='meat'&&p.ToAnimals===0)||
      (type==='eggs'&&p.Production===0&&p.ToAnimals===0&&p.ToHomeUse===0),'ledger-animal');
    const count=heads.get(p.AnmID);
    const produced=mult(mult(mult(p.Production,p.MarketableProportion),365),count);
    const used=numeric(p.ToAnimals+p.ToHomeUse);
    return {id:p.AprID,animalId:p.AnmID,Name:animals.get(p.AnmID)+'.'+label(p),headCount:count,
      FreshPrice:p.FreshPrice,AmountProduced:produced,AmountUsed:used,
      PurchaseSaleBalance:numeric(used-produced),Returns:mult(produced,p.FreshPrice)};
  });
}

export async function reviewAnnualProductLedgers(document,annualRun,unitsClaim){
  const d=structuredClone(document),run=structuredClone(annualRun),claim=structuredClone(unitsClaim);
  const role=activeIndicators(d).find(o=>o.key===PROFIT_POINTER);
  check(role&&run?.result?.supported==='annual-labour-and-budget','ledger-profit');
  const t=d.tables;
  check(t.CRP.length+t.PRD.length+t.APR.length<=ANNUAL_FORM_LIMIT,'ledger-row-count');
  check(claim?.schema===scope&&canonical(claim)===canonical(await declareAnnualProductUnits(run,true)),'ledger-units');
  const profit=await (role.constraint?reviewAnnualOperatingProfit:reviewAnnualProfitOnly)(d,run);
  check(profit.sourceRunDigest===claim.sourceRunDigest,'ledger-stale');
  const currency=profit.declaration.finance.currency.sourceLabel;
  check(!/[\u0080-\u009f\u202a-\u202e\u2066-\u2069]/u.test(currency),'ledger-currency');
  const {cropMargins,cropProducts}=cropAccounts(t);
  const animalProducts=animalAccounts(d,profit.declaration.tableCounts);
  reconcile(cropMargins,'Margin',profit.ledger.GrossMarginCrops);
  reconcile(animalProducts,'Returns',profit.ledger['AnimalMargins.Returns']);
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualProductLedgers',schemaVersion:1,
    native:false,nativeParity:false,verifiedForEdits:false,searchEligible:false,
    wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',
    farmId:d.farmId,originalReference:profit.originalReference,sourceInputDigest:profit.sourceInputDigest,
    sourceRunDigest:profit.sourceRunDigest,scope:profit.scope,currency,
    units:{annual:profit.unit,perHa:currency+'/ha/year',price:currency+'/kg-fresh',
      crop:'kg DM/year',animal:'kg fresh/year',selfSupply:'ratio',area:'ha'},
    cropMargins,cropProducts,animalProducts};
}
