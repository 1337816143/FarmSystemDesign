/**
 * Additional annual costs and labour returns. Self-contained consumer of a
 * newly verified annual product ledger; never read a saved metric or objective.
 * Limited to the observed 4.21.7.0 mixed-enterprise, single-household profile.
 */
import {canonical,digest} from './document.js';
import {requireDecision as guard} from './native-decision-contract.js';
import {reviewAnnualProductLedgers} from './annual-product-ledgers.js';

const schema='FarmSystemDesign.AnnualEnterpriseCostBasis.v1';
const declarations=Object.freeze({
  assets:'unit-price-and-annual-percent',work:'hours/year',labourPrice:'source-currency/hour'
});
function finite(x){
  guard(Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER,'cost-range');
  return x===0?0:x;
}
function product(x,y){
  const value=finite(finite(x)*finite(y));
  guard(value!==0||x===0||y===0,'cost-underflow');
  return value;
}
function per(x,d){
  guard(finite(d)>0,'cost-denominator');
  const value=finite(finite(x)/d);
  guard(value!==0||x===0,'cost-underflow');
  return value;
}
function sum(rows,f=x=>x){return rows.reduce((s,x)=>finite(s+finite(f(x))),0);}
function agrees(x,y){
  guard(Math.abs(finite(x)-finite(y))<=1e-8+1e-12*Math.abs(y),'cost-consistency');
}
export async function declareEnterpriseCostUnits(run,confirmed){
  guard(confirmed===true,'cost-units');
  return {schema,sourceRunDigest:await digest(run),units:{...declarations}};
}

function assetAccount(rows,key){
  const capital=a=>product(a[key],a.Price);
  return {principal:sum(rows,capital),
    depreciation:sum(rows,a=>per(product(capital(a),a.Depreciation),100))};
}

function labourAccount(diagnostics,e,profit,variable,baseExpenses){
  const hours={};
  for(const kind of ['Regular','Casual']){
    const get=k=>finite(diagnostics['Labour.'+k+'.'+kind]);
    const required=sum(['FarmLabour','CropLabour','HerdLabour'],get),hired=get('HiredLabor');
    const available=get('OwnLabour'),residual=finite(required-hired);
    agrees(available-residual,get('Balance'));
    hours[kind]={required,hired,residual,available};
  }
  // Keep negative casual residuals. The signed account is not a time diary.
  const regular=hours.Regular,casual=hours.Casual;
  const total=finite(diagnostics['Labour.HouseholdFarmLabor']);
  agrees(finite(regular.residual+casual.residual),total);
  const reason=casual.available!==0?'casual-availability':
    regular.residual<=0||regular.residual>regular.available?'regular-allocation':
    !(total>0&&total>64*Number.EPSILON*(regular.required+casual.required+regular.hired+casual.hired))?'household-denominator':
    casual.required<=0||casual.hired<=0||e.CasualLabourPrice<=0||e.RegularLabourPrice<=0?'labour-basis':null;
  const entries={TotalVariableCostsWithLabor:null,TotalFarmCosts:null,OwnLabourCosts:null,ReturnToLabour:null};
  if(reason)return {hours,total,entries,shortfallCost:null,reason};
  const shortfallCost=product(Math.max(casual.residual,0),e.CasualLabourPrice);
  const householdCharge=finite(product(regular.residual,e.RegularLabourPrice)+
    product(Math.min(casual.residual,0),e.CasualLabourPrice));
  if(householdCharge<0)return {hours,total,entries,shortfallCost:null,reason:'negative-household-charge'};
  entries.TotalVariableCostsWithLabor=sum([variable,product(regular.hired,e.RegularLabourPrice),
    product(casual.hired,e.CasualLabourPrice),shortfallCost]);
  entries.TotalFarmCosts=sum([baseExpenses,shortfallCost]);
  entries.OwnLabourCosts=householdCharge;
  // Loss-making profiles have no reference for signed labour returns.
  if(profit>=0)entries.ReturnToLabour=per(profit,total);
  return {hours,total,entries,shortfallCost,reason:profit<0?'negative-profit':null};
}

export async function reviewEnterpriseCosts(document,annualRun,productUnits,costUnits){
  const d=structuredClone(document),run=structuredClone(annualRun);
  const productClaim=structuredClone(productUnits),claim=structuredClone(costUnits);
  guard(claim?.schema===schema&&canonical(claim)===canonical(await declareEnterpriseCostUnits(run,true)),
    'cost-units');
  // Replays the complete run, original line items, price units, role, currency,
  // product coverage and ledger sums before using any of its diagnostics.
  const books=await reviewAnnualProductLedgers(d,run,productClaim);
  guard(books.sourceRunDigest===claim.sourceRunDigest,'cost-stale');
  const t=d.tables,e=t.ECN[0],diag=run.result.diagnostics;
  const account=k=>finite(diag['EconResults.'+k]);
  const herd=k=>account('AnimalMargins.'+k);
  const crops=k=>sum(books.cropMargins,r=>r[k]);
  const area=crops('area'),gross=account('GrossMarginAnimals');
  const machinery=assetAccount(t.MCH,'MchNumber'),buildings=assetAccount(t.BLD,'BldNumber');
  guard(area>0&&books.animalProducts.some(x=>x.headCount>0)&&machinery.principal>0&&buildings.principal>0,
    'cost-mixed-profile');
  guard(herd('AnimalCosts')===0&&t.ANM.every(a=>a.AnimalCosts===0),'cost-direct-animal');
  const depreciation=sum([machinery.depreciation,buildings.depreciation]);
  // This separate interest memo uses .5 for both. EquipmentCosts itself
  // still includes .6 for machinery. Neither memo is added to expenses again.
  const interest=sum([per(product(machinery.principal,e.InterestRate),200),
    per(product(buildings.principal,e.InterestRate),200),herd('InterestCosts')]);
  const variable=sum([crops('CultivationCosts'),crops('ContractWorkCosts'),herd('OtherCosts'),herd('FeedCosts'),
    herd('BeddingCosts'),account('GreenManureCosts'),account('PesticideCosts'),account('ManureCosts')]);
  const expenses=sum([variable,herd('InterestCosts'),account('GeneralCosts'),account('LandCosts'),
    account('EquipmentCosts'),account('BuildingCosts'),account('RegularLabourCosts'),account('CasualLabourCosts')]);
  const profit=account('OperatingProfit');
  agrees(expenses,sum([crops('Returns'),crops('Subsidies'),herd('Returns'),-profit]));
  const perHaProfit=account('OperatingProfitPerHa'),homeUseValue=account('HomeConsumption');
  agrees(perHaProfit,per(profit,area));
  const work=labourAccount(diag,e,profit,variable,expenses);
  const entries={'AnimalMargins.MarginPerHa':per(gross,area),Depreciation:depreciation,
    Interest:interest,TotalVariableCosts:variable,...work.entries};
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualEnterpriseCosts',schemaVersion:1,
    native:false,nativeParity:false,searchEligible:false,verifiedForEdits:false,
    wholeFarmFeasibility:'not-assessed',ranking:'not-assessed',
    farmId:books.farmId,originalReference:books.originalReference,scope:books.scope,
    sourceInputDigest:books.sourceInputDigest,sourceRunDigest:books.sourceRunDigest,
    currency:books.currency,units:{annual:books.units.annual,perHa:books.units.perHa,
      hourly:books.currency+'/h',hours:'h/year',area:'ha'},
    entries,basis:{area,animalMargin:gross,operatingProfit:profit,perHaProfit,homeUseValue,hours:work.hours,
      householdHours:work.total,casualShortfallCost:work.shortfallCost},
    labourRestriction:work.reason};
}
