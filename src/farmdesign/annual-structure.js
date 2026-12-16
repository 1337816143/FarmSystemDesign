/**
 * Independent annual accounting pilot using an explicit supported envelope.
 * No case-ID or topology hash gate; no native software/output or remote calls.
 * A valid envelope permits a model calculation, not an equivalence claim.
 */
import {validateDocument} from './document.js';
import {calculatePeriodEnergyAndProtein,describePeriodEnergyProfile,inspectEnergyProteinBounds} from './annual-feed-energy.js';
import {FEED_INTAKE_SCHEMA,calculatePeriodIntakeAndStructure,inspectIntakeStructureBounds} from './annual-feed-intake.js';
import {APR_DECLARATION,APR_ENGINE_VERSION,APR_MASS_UNIT,APR_PROFILE,APR_SCOPE,APR_TOTAL_FIELDS,APR_UNITS} from './annual-animal-products-contract.js';
import {HERD_DECLARATION,HERD_ENGINE_VERSION,HERD_INDICATORS,HERD_PROFILE,HERD_SCOPE,HERD_UNITS} from './annual-herd-contract.js';
export const ANNUAL_PROFILE='FarmSystemDesign/annual-accounting/4.21.7.0/structure-pilot-2';
export const ANNUAL_DECLARATION='FarmSystemDesign.AnnualDeclaration.v1';
const TABLE_KEYS = Object.freeze({FRM:'FrmID',ENV:'EnvID',ECN:'EcnID',ROT:'RotID',RCR:'RcrID',
  CRP:'CrpID',PRD:'PrdID',ANM:'AnmID',APR:'AprID',ARR:'ArrID',MAN:'ManID',FRT:'FrtID',
  CFR:'CfrID',CMR:'CmrID',PST:'PstID',CPR:'CprID',GRP:'GrpID',GCR:'GcrID',MCH:'MchID',
  BLD:'BldID',HHD:'HhdID',HMR:'HmrID',DRI:'DriID',DRF:'DrfID'});
// Names from the recognised .7 schema, not input data.
const COLUMNS=Object.freeze({
  FRM:new Set('FrmID Name Description IntakeSystem EnergySystem EnergyUnit ProteinSystem CalculateDMD ProportionCH4inBiogas LowerHeatingValueCH4 Modules BioEnergyMicrobialEff BioEnergyMicrobialCtoN NLossDigestionEP NLossDigestateAppl DigestateHumifCoeff FoodGroups Residue_N2O_EF Fixation_N2O_EF Deposition_N2O_EF LowerBoundaryDDS LowerBoundaryNFD'.split(' ')),
  ENV:new Set('EnvID FrmID SoilType ActiveOM OmDegradationRate SoilDepth BulkDensity TextureFactor SoilPh Pw KValue Lime NonSymbFixation NDeposition PDeposition KDeposition MeanTemperature MoistPeriodPf35 IrrigationWater ErosionAmount ErosionOmContent ErosionNContent ErosionPContent ErosionKContent'.split(' ')),
  ECN:new Set('EcnID FrmID Currenc InterestRate LandCostsPerHa GeneralCosts OtherLabourCosts OtherAnimalCosts CasualLabourPrice RegularLabourPrice LabourFarmConstant LabourHerdConstant FarmLaborString HerdLaborString OffFarmLabourPrice HiredRegularLabor HiredCasualLabor'.split(' ')),
  ROT:new Set('RotID FrmID Name'.split(' ')),
  RCR:new Set('RcrID Name RotID CrpID Area'.split(' ')),
  CRP:new Set('CrpID FrmID Name NFixation EffOrganicMatter Costs ContractWorkCosts Subsidies RegularLabour CasualLabour WaterDemand Crop_CH4_EF MethaneEmissionString RegularLaborString CasualLaborString HumificationCoeff RootShootRatio FractionShootNfixation FractionNonShootNfixation ErosionCFactor SpeciesNumber SpeciesProportions ScoreEffort ScoreRisk ScoreComplexity ScoreSatisfaction'.split(' ')),
  PRD:new Set('PrdID CrpID Name ToSoil ToAnimals FractionNonGrazPeriod ToBedding ToHomeUse ToBurning ToFireWood FullSelfSupply FreshYield DMContent FeedLoss NContent PContent KContent AshContent HumificationCoeff SaturationValue StructureValue TDN VEM DVE OEB EnergyFireWood FreshPrice FeedEvaluationSystem FrmID LowerHeatingValue ToEnergyProduction DegradationRateEP FoodGroup Carbohydrates DietaryEnergy DietaryFiber ProteinContent FatContent Magnesium Manganese Calcium Sodium Iron Zinc Sulfur VitaminA VitaminC Tiamin Riboflavin Folate Niacin VitaminB6 VitaminB12 Copper VitaminD VitaminE OEB2 VEVI'.split(' ')),
  ANM:new Set('AnmID FrmID Name LengthGrazingPeriod AnmNumber ReplacementRate Breed Age Weight Carcass BeddingSupplied EDMFactor STRFactor MEMaintenance CPMaintenance RegularLabour FeedEvaluationSystem CarcassPrice CasualLabour Enteric_CH4_EF Manure_CH4_EF LivestockUnits RegularLaborString CasualLaborString Whereabouts InPastureString InYardString OffFarmString GrazingPeriodString FarmManagementString AnimalCosts ScoreEffort ScoreRisk ScoreComplexity ScoreSatisfaction'.split(' ')),
  APR:new Set('AprID FrmID Name ToAnimals FractionNonGrazPeriod ToHomeUse DMContent NContent PContent KContent AshContent TDN VEM DVE OEB FreshPrice FeedEvaluationSystem FullSelfSupply ProductType AnmID Production ProteinContent FatContent MarketableProportion EnergyRequirement ProteinRequirement FoodGroup Carbohydrates DietaryEnergy DietaryFiber Magnesium Manganese Calcium Sodium Iron Zinc Sulfur VitaminA VitaminC Tiamin Riboflavin Folate Niacin VitaminB6 VitaminB12 Copper VitaminD VitaminE'.split(' ')),
  ARR:new Set('ArrID AnmID RepID'.split(' ')),
  MAN:new Set('ManID FrmID Name ProducedAtSite ProportionAtSite Price ExcretionLoss ApplicationLoss FractionOxic MineralNLossOxic DegradationRateOxic MicrobialEffOxic MicrobialCNOxic MineralNLossAnoxic DegradationRateAnoxic MicrobialEffAnoxic MicrobialCNAnoxic HumificationCoeff FullSelfSupply LowerHeatingValue DegradationRateEP ManureNitrogen_N2O_EF Volatilization_N2O_EF AppliedNitrogen_N2O_EF FractionToSoil FractionToBiogas FractionToFirewood FractionBeddingMaterial'.split(' ')),
  FRT:new Set('FrmID Name Amount DMContent OMContent NContent PContent KContent Price ApplicationLoss HumificationCoeff FractionMineralNitrogen FrtID AppliedNitrogen_N2O_EF'.split(' ')),
  CFR:new Set('CfrID CrpID FrtID Name Amount'.split(' ')),
  CMR:new Set('CmrID CrpID ManID Name Amount'.split(' ')),
  PST:new Set('PstID FrmID Name Amount Price ActiveIngredients'.split(' ')),
  CPR:new Set('CprID CrpID PstID Name ApplicationRate'.split(' ')),
  GRP:new Set('GrpID FrmID Name'.split(' ')),
  GCR:new Set('GcrID GrpID CrpID'.split(' ')),
  MCH:new Set('MchID FrmID Name MchNumber Price Depreciation OperationalCosts'.split(' ')),
  BLD:new Set('BldID FrmID Name BldNumber Price Depreciation OperationalCosts'.split(' ')),
  HHD:new Set('HhdID FrmID Name Expenditures Pension Remittances'.split(' ')),
  HMR:new Set('HmrID FrmID Name BirthYear Gender BodyWeight Length Group1 Group2 ConsumerUnits RegularLaborInput CasualLaborInput RegularLaborString CasualLaborString Status Age HhdID OffFarmLaborInput _Number'.split(' ')),
  DRI:new Set('DriID Sex Age Status DietaryEnergy Carbohydrates DietaryFiber Fat Protein Phosphorus Potassium Magnesium Manganese Calcium Sodium Iron Zinc Sulfur VitaminA VitaminC Tiamin Riboflavin Folate Niacin VitaminB6 VitaminB12 Copper VitaminD VitaminE'.split(' ')),
  DRF:new Set('DrfID FoodGroup DietaryEnergy Carbohydrates DietaryFiber Fat Protein Phosphorus Potassium Magnesium Manganese Calcium Sodium Iron Zinc Sulfur VitaminA VitaminC Tiamin Riboflavin Folate Niacin VitaminB6 VitaminB12 Copper VitaminD VitaminE'.split(' '))
});

export class AnnualInputError extends Error {
  constructor(code) {super('Unsupported annual profile: '+code);this.name='AnnualInputError';this.code=code;}
}
function guard(ok,code) { if(!ok) throw new AnnualInputError(code); }
function num(row,k,max=Number.MAX_SAFE_INTEGER) {
  const v=row[k];
  guard(Number.isFinite(v)&&v>=0&&v<=max,'invalid-'+k);
  return v;
}
function zero(row,k) { guard(row[k]===0,'unsupported-'+k); }
function count(row,k) {
  const v=num(row,k,2147483647);
  guard(Number.isSafeInteger(v),'fractional-'+k);
  return v;
}
function total(rows,f) {
  let x=0;
  for(const r of rows)x+=f(r);
  guard(Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER,'overflow');
  return x;
}
function resolveHerd(t,strict=false) {
  const heads=new Map(t.ANM.map(a=>[a.AnmID,count(a,'AnmNumber')]));
  const parents=new Set(t.ARR.map(r=>r.AnmID)), childToParent=new Map();
  const byAnimal=new Map(t.ANM.map(r=>[r.AnmID,r]));
  for(const a of t.ANM) {
    const rate=num(a,'ReplacementRate',1);
    if(rate>0&&a.AnmNumber>0) guard(parents.has(a.AnmID),'replacement-link');
  }
  for(const relation of t.ARR) {
    const {AnmID:id,RepID:child}=relation;
    guard(!childToParent.has(child)&&!parents.has(child),'complex-replacement');
    const parent=byAnimal.get(id);
    if(strict)zero(byAnimal.get(child),'ReplacementRate');
    const amount=heads.get(id)*parent.ReplacementRate;
    guard(parent.ReplacementRate>0&&amount>0,'empty-parent');
    // Observed examples cover non-ties only. Do not infer tie-breaking rules.
    guard(Math.abs(amount%1-.5)>Math.max(1e-10,Number.EPSILON*amount*8),'replacement-tie');
    childToParent.set(child,id); heads.set(child,Math.round(amount));
  }
  const headTotal=total(heads.values(),q=>q);
  if(headTotal===0)zero(t.ECN[0],'LabourHerdConstant');
  return {heads,headTotal,childToParent};
}
function setup(t,contract,herd) {
  const eco=t.ECN[0],house=t.HHD[0],member=t.HMR[0];
  guard(t.HMR.length===1&&t.HHD.length===1&&member._Number===1,'household-size');
  zero(member,'OffFarmLaborInput');
  function inactive(row,key) {guard(row[key]===''||row[key]===null,'nonannual-labour');}
  for(const key of ['FarmLaborString','HerdLaborString'])inactive(eco,key);
  for (const group of ['CRP','ANM','HMR'])
    for (const row of t[group]) for(const key of ['RegularLaborString','CasualLaborString'])inactive(row,key);
  exactIds(contract.certifiedBlankCasualIds,member.CasualLaborInput===null?[member.HmrID]:[],'casual-documentation');
  if(member.CasualLaborInput!==null)num(member,'CasualLaborInput');
  guard(member.Status==='Normal','household-status');

  const area=new Map(t.CRP.map(c=>[c.CrpID,0]));
  for(const r of t.RCR) area.set(r.CrpID,area.get(r.CrpID)+num(r,'Area'));
  const ha=total(area.values(),a=>a);
  guard(ha>0,'farm-area');
  const {heads,headTotal}=herd??resolveHerd(t);
  const crop=k=>total(t.CRP,r=>area.get(r.CrpID)*num(r,k));
  const animals=k=>total(t.ANM,r=>{
    const n=heads.get(r.AnmID);
    return herd&&n===0?0:n*num(r,k);
  });
  return {area,ha,heads,headTotal,eco,house,member,animals,crop};
}

function labour({eco,member,animals,crop},warnings,diag,groupByKind=false) {
  const result={};
  let hiredTotal=0,signedTotal=0;
  for(const kind of ['Regular','Casual']) {
    const farm=kind==='Regular'?num(eco,'LabourFarmConstant'):0;
    const field=crop(kind+'Labour');
    const herd=animals(kind+'Labour')+(kind==='Regular'?num(eco,'LabourHerdConstant'):0);
    const hired=num(eco,'Hired'+kind+'Labor');
    const input=kind+'LaborInput';
    // A blank casual-labour field may be counted as zero only when the
    // declaration explicitly certifies its row. Other missing data are not zero.
    const blank=kind==='Casual'&&member[input]===null;
    const own=blank?0:num(member,input);
    if(blank) warnings.push('declared-blank-casual-input-as-zero');
    const required=farm+field+herd;
    const signed=required-hired;
    const balance=own-signed;
    if(groupByKind&&(signed<0||balance<0)&&!warnings.includes('signed-accounting-residual'))warnings.push('signed-accounting-residual');
    const parts={FarmLabour:farm,CropLabour:field,HerdLabour:herd,
      HiredLabor:hired,OwnLabour:own,Balance:balance};
    for(const [k,v] of Object.entries(parts)) diag['Labour.'+k+'.'+kind]=v;
    result[kind+'Required']=required;
    result[kind+'Surplus']=balance;
    hiredTotal+=hired;signedTotal+=signed;
  }
  result.TotalRequired=result.RegularRequired+result.CasualRequired;
  result.HouseholdAvailable=diag['Labour.HouseholdAvailableWorkTime']=
    diag['Labour.OwnLabour.Regular']+diag['Labour.OwnLabour.Casual'];
  result.HouseholdFarmLabour=diag['Labour.HouseholdFarmLabor']=groupByKind?signedTotal:result.TotalRequired-hiredTotal;
  result.HouseholdOffFarmLabour=diag['Labour.HouseholdOffFarmLabor']=member.OffFarmLaborInput;
  result.HouseholdLeisureTime=diag['Labour.HouseholdLeisureTime']=
    result.HouseholdAvailable-result.HouseholdFarmLabour-result.HouseholdOffFarmLabour;
  return result;
}

const uses=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];

function economics(t,{area,ha,heads,headTotal,eco,house,member,crop},contract,warnings,diag) {
  guard(eco.Currenc,'missing-currency');
  const finance=contract.finance;
  guard(finance&&finance.noSeparateCostOrRevenueLedgers===true,'cost-scope-unconfirmed');
  const currency=finance.currency;
  guard(currency&&currency.sourceLabel===eco.Currenc,'currency-declaration');
  if(currency.kind==='declared-three-letter-code'){
    guard(typeof globalThis.Intl?.supportedValuesOf==='function','currency-registry-unavailable');
    guard(/^[A-Z]{3}$/.test(eco.Currenc)&&Intl.supportedValuesOf('currency').includes(eco.Currenc),'currency-code');
  } else if(currency.kind==='literal-source-only'){
    // This is an isolated model unit, not an identification of the issuing
    // currency. An app must never compare or aggregate across these units.
    warnings.push('literal-source-currency-not-convertible');
  } else guard(false,'currency-declaration');
  for(const k of ['Expenditures','Remittances','Pension'])zero(house,k);
  for(const k of ['OffFarmLabourPrice','OtherLabourCosts'])zero(eco,k);
  guard(!(t.CMR.length||t.CFR.length||t.CPR.length),'allocation-ledger');
  const usedProductCropIds=new Set(t.PRD.map(r=>r.CrpID));
  exactIds(finance.noProductCropIds,[...area].filter(([id,a])=>a>0&&!usedProductCropIds.has(id)).map(([id])=>id),'missing-product-coverage');
  const factors=declaredCosts(t,finance.costUnitDeclarations);
  for(const r of t.MAN) {
    guard(['P','S','Y'].includes(r.ProducedAtSite),'external-manure');
    zero(r,'FractionToFirewood');zero(r,'FractionToBiogas');
  }
  const rate=num(eco,'InterestRate',100);
  const asset=(table,k,capitalFraction)=>total(t[table],r=>count(r,k)*num(r,'Price')*
    (num(r,'Depreciation',100)+num(r,'OperationalCosts',100)+capitalFraction*rate)/100);
  const purchased=table=>total(t[table],r=>num(r,'Amount')*(num(r,'Price')*factors[table].get(r[TABLE_KEYS[table]])));
  const cost={
    GeneralCosts:num(eco,'GeneralCosts'),
    LandCosts:ha*num(eco,'LandCostsPerHa'),
    EquipmentCosts:asset('MCH','MchNumber',.6),
    BuildingCosts:asset('BLD','BldNumber',.5),
    PesticideCosts:purchased('PST'),
    ManureCosts:purchased('FRT'),
    GreenManureCosts:0,
    RegularLabourCosts:num(eco,'HiredRegularLabor')*num(eco,'RegularLabourPrice'),
    CasualLabourCosts:num(eco,'HiredCasualLabor')*num(eco,'CasualLabourPrice')
  };
  for(const r of t.ANM)zero(r,'AnimalCosts');
  if(headTotal===0)zero(eco,'OtherAnimalCosts');
  const animals={
    AnimalCosts:0, OtherCosts:num(eco,'OtherAnimalCosts'),
    InterestCosts:total(t.ANM,r=>heads.get(r.AnmID)*num(r,'Weight')*
      num(r,'Carcass',100)/100*num(r,'CarcassPrice'))*rate/100,
    Returns:total(t.APR,r=>num(r,'Production')*num(r,'MarketableProportion',1)*
      num(r,'FreshPrice')*365*heads.get(r.AnmID)),
    FeedCosts:0,BeddingCosts:0
  };
  let HomeConsumption=0;
  let GrossMarginCrops=crop('Subsidies')-crop('Costs')-crop('ContractWorkCosts');
  const zeroWeightProducts=[];
  for(const r of t.PRD) {
    const fresh=area.get(r.CrpID)*num(r,'FreshYield'),price=num(r,'FreshPrice');
    const dm=num(r,'DMContent',100);
    guard(dm>0,'missing-dry-matter');
    guard(typeof r.FullSelfSupply==='boolean','self-supply');
    zero(r,'ToFireWood');zero(r,'ToBurning');
    if(headTotal===0){zero(r,'ToAnimals');zero(r,'ToBedding');}
    GrossMarginCrops+=fresh*price;
    const assigned=total(uses,k=>num(r,k));
    // All destinations enter the normalization, including energy.
    // A zero-weight self-supply row has no allocated use in this profile.
    if(r.FullSelfSupply&&assigned===0)zeroWeightProducts.push(r.PrdID);
    function use(k){
      if(!r[k]||!price)return 0;
      return r.FullSelfSupply?fresh*price*r[k]/assigned:r[k]*price*100/dm;
    }
    animals.FeedCosts+=use('ToAnimals');animals.BeddingCosts+=use('ToBedding');
    cost.GreenManureCosts+=use('ToSoil');HomeConsumption+=use('ToHomeUse');
  }
  exactIds(finance.noAllocationProductIds,zeroWeightProducts,'unresolved-product-allocation');
  if(zeroWeightProducts.length)warnings.push('declared-no-allocation-is-not-sale');
  for(const r of t.APR) {
    guard(['meat','milk','eggs'].includes(String(r.ProductType).toLowerCase()),'animal-product-type');
    guard(r.FullSelfSupply===false,'animal-self-supply');
    animals.FeedCosts+=num(r,'ToAnimals')*r.FreshPrice;
    HomeConsumption+=num(r,'ToHomeUse')*r.FreshPrice;
  }
  animals.Margin=animals.Returns-animals.FeedCosts-animals.BeddingCosts-
    animals.AnimalCosts-animals.InterestCosts-animals.OtherCosts;
  const OperatingProfit=GrossMarginCrops+animals.Margin-total(Object.values(cost),x=>x);
  const econ={...cost,GrossMarginCrops,GrossMarginAnimals:animals.Margin,HomeConsumption,
    OperatingProfit,OperatingProfitPerHa:OperatingProfit/ha};
  // Off-farm labor, pension, remittances and other expenditures are validated
  // as zero before reaching this branch. This is not a nonzero-income model.
  const budget={
    FarmIncome:OperatingProfit,OffFarmIncome:0,TotalHouseholdIncome:OperatingProfit,
    FoodCosts:HomeConsumption,OtherExpenditures:0,TotalHouseholdExpenditures:HomeConsumption,
    FreeBudget:OperatingProfit-HomeConsumption,ProportionFoodCosts:HomeConsumption>0?1:0,
    HouseholdSize:member._Number
  };
  for(const [block,obj] of [['EconResults',econ],['EconResults.AnimalMargins',animals],['Budget',budget]])
    for(const [k,v] of Object.entries(obj))diag[block+'.'+k]=v;
  return {OperatingProfit,FreeBudget:budget.FreeBudget,currencyIdentity:currency.kind};
}

const labels={
  RegularRequired:['常规用工需求','Regular labour required'],
  RegularSurplus:['家庭常规用工余缺','Regular family labour surplus'],
  CasualRequired:['临时用工需求','Casual labour required'],
  CasualSurplus:['家庭临时用工余缺','Casual family labour surplus'],
  TotalRequired:['农场总用工需求','Total farm labour required'],
  HouseholdAvailable:['家庭可用工时','Household time available'],
  HouseholdFarmLabour:['家庭农场用工','Household work on farm'],
  HouseholdOffFarmLabour:['家庭农外用工','Household work off farm'],
  HouseholdLeisureTime:['家庭闲暇时间','Household leisure time'],
  OperatingProfit:['经营利润（含家庭劳动回报）','Operating profit including return to family labour'],
  FreeBudget:['家庭自由预算','Household free budget']
};

function apply(t,id,contract) {
  const state=setup(t,contract),warnings=['annual-only','structurally-supported-not-native'],diagnostics={};
  const work=labour(state,warnings,diagnostics);
  let money={OperatingProfit:null,FreeBudget:null},currencyIdentity=null,financeReason=null;
  // Do not expose a partly computed monetary table after a guard failure.
  const calculatedMoney={};
  try {
    const {currencyIdentity:identity,...value}=economics(t,state,contract,warnings,calculatedMoney);
    for(const v of [...Object.values(calculatedMoney),...Object.values(value)])
      guard(Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER,'finance-overflow');
    guard(Object.keys(calculatedMoney).length===30,'finance-scope');
    money=value;currencyIdentity=identity;
    Object.assign(diagnostics,calculatedMoney);
  } catch(error) {
    if(!(error instanceof AnnualInputError))throw error;
    financeReason=error.code;warnings.push('finance-withheld:'+financeReason);
  }
  const currency=state.eco.Currenc||null,metrics=[];
  for(const [k,value] of Object.entries({...work,...money})) {
    const [labelZh,labelEn]=labels[k];
    const labourRow=Object.hasOwn(work,k);
    if(labourRow)guard(Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER,'labour-overflow');
    const key=(labourRow?'Labour.':k==='OperatingProfit'?'EconResults.':'Budget.')+k;
    const unit=labourRow?'h/year':currencyIdentity?currency+'/year':null;
    metrics.push({key,labelZh,labelEn,unit,value,source:ANNUAL_PROFILE,
      status:value===null?'unavailable':'finite',reason:value===null?financeReason:null});
  }
  for(const [k,v] of Object.entries(diagnostics))
    guard(Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER,'diagnostic-overflow');
  guard(metrics.length===11&&Object.keys(diagnostics).length===(currencyIdentity?46:16),'internal-scope');
  return {engine:'FarmSystemDesign annual structure pilot',engineVersion:'0.2.0',profile:ANNUAL_PROFILE,
    native:false,nativeParity:false,nativeValidation:'not-established-by-evaluator',
    verifiedForEdits:false,supported:currencyIdentity?'annual-labour-and-budget':'annual-labour-only',
    currencyIdentity,financeReason,farmId:id,metrics,diagnostics,warnings};
}


function plain(v) {
  return v!==null&&typeof v==='object'&&!Array.isArray(v)&&
    (Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
}
function exactIds(asserted,expected,key) {
  guard(Array.isArray(asserted)&&asserted.length===expected.length&&asserted.every(Number.isSafeInteger),key);
  const set=new Set(asserted);
  guard(set.size===asserted.length&&expected.every(x=>set.has(x)),key);
}
function declaredCosts(t,claims) {
  guard(plain(claims)&&Object.keys(claims).length===2,'price-units-unconfirmed');
  const maps={};
  for(const table of ['FRT','PST']){
    const rows=t[table],c=claims[table];
    guard(Array.isArray(c)&&c.length===rows.length,'price-units-unconfirmed');
    const pk=TABLE_KEYS[table],found=new Set(rows.map(row=>row[pk]));
    const map=new Map();maps[table]=map;
    for(const claim of c){
      guard(plain(claim)&&Object.keys(claim).length===3&&found.has(claim.id)&&!map.has(claim.id),
        'price-unit-id');
      const {amountUnit,pricePer}=claim;
      if(amountUnit==='kg'&&pricePer==='kg')map.set(claim.id,1);
      else if(amountUnit==='kg'&&pricePer==='metric-tonne')map.set(claim.id,1/1000);
      else if(table==='PST'&&amountUnit==='litre'&&pricePer==='litre')map.set(claim.id,1);
      else guard(false,'unsupported-price-unit-pair');
    }
  }
  return maps;
}
function shape(d,contract) {
  guard(plain(d)&&d.schema==='FarmSystemDesign.FarmDESIGN.NativeTables'&&d.schemaVersion===1&&
    d.provenance?.version==='4.21.7.0'&&d.runtimeOptions?.networkMetrics==='None'&&
    Number.isSafeInteger(d.farmId)&&d.farmId>0&&d.farmId<=2147483647,'document-version-mode');
  guard(plain(contract)&&contract.schema===ANNUAL_DECLARATION&&
    contract.coverage==='complete-annual-document'&&plain(contract.tableCounts),'coverage-unconfirmed');
  const t=d.tables,counts=contract.tableCounts,tables=Object.keys(TABLE_KEYS);
  guard(plain(t)&&Object.keys(t).length===tables.length&&Object.keys(counts).length===tables.length,
    'table-set');
  for(const k of tables){
    const key=TABLE_KEYS[k];
    guard(Object.hasOwn(t,k)&&Object.hasOwn(counts,k)&&Array.isArray(t[k])&&
      t[k].length===counts[k]&&t[k].length<=5000,'missing-rows-'+k);
    for(const row of t[k]){
      guard(plain(row)&&Object.keys(row).every(c=>COLUMNS[k].has(c)),'unknown-column-'+k);
      guard(Number.isSafeInteger(row[key])&&row[key]>=((k==='DRI'||k==='DRF')?0:1)&&row[key]<=2147483647,'invalid-id-'+k);
      if(COLUMNS[k].has('FrmID'))guard(Object.hasOwn(row,'FrmID')&&row.FrmID===d.farmId,'mixed-farm');
    }
  }
  guard(validateDocument(d).length===0,'table-reference-or-type');
  const val=t.ECN[0].Currenc;
  guard(val===null||(typeof val==='string'&&val===val.trim()&&val.length<=80&&
    !/[\u0000-\u001f\u007f]/u.test(val)),'invalid-currency-field');
  // Alternative rows for the same activity in a rotation have not been tested;
  // the same crop in two different rotations is supported.
  guard(new Set(t.RCR.map(r=>r.RotID+':'+r.CrpID)).size===t.RCR.length,'ambiguous-rotation-activity');
}
// The declaration comes from the caller's import/QA, not from the document's
// provenance claim. These are assertions about submitted data, not security,
// a license, or proof that native was run. The output never attests parity.
export function evaluateAnnualStructure(document,declaration) {
  const d=structuredClone(document),contract=structuredClone(declaration);
  shape(d,contract);
  return apply(d.tables,d.farmId,contract);
}


/** Annual livestock and labour only; does not expose a finance or optimizer result. */
export function evaluateAnnualHerdLabour(document,declaration) {
  const d=structuredClone(document),claim=structuredClone(declaration);
  guard(plain(claim)&&claim.schema===HERD_DECLARATION&&claim.scope===HERD_SCOPE&&
    claim.coverage==='complete-annual-document','coverage-unconfirmed');
  guard(plain(claim.units)&&Object.keys(claim.units).length===Object.keys(HERD_UNITS).length&&
    Object.entries(HERD_UNITS).every(([k,v])=>Object.hasOwn(claim.units,k)&&claim.units[k]===v),'herd-units-unconfirmed');
  const contract={...claim,schema:ANNUAL_DECLARATION};
  shape(d,contract);
  const t=d.tables,herd=resolveHerd(t,true),state=setup(t,contract,herd);
  const diagnostics={},warnings=['annual-only','structurally-supported-not-native'];
  const work=labour(state,warnings,diagnostics,true);
  for(const v of Object.values(work))
    guard(Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER,'herd-labour-overflow');
  diagnostics['Herd.LiveWeight']=state.animals('Weight');
  diagnostics['Herd.LivestockUnits']=state.animals('LivestockUnits');
  const metrics=HERD_INDICATORS.map(([key,labelZh,labelEn,unit])=>{
    const value=diagnostics[key];
    guard(Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER,'herd-labour-overflow');
    return {key,labelZh,labelEn,unit,value,source:HERD_PROFILE,status:'finite'};
  });
  const cohorts=t.ANM.map(row=>({animalId:row.AnmID,parentId:herd.childToParent.get(row.AnmID)??null,
    recordedHeads:row.AnmNumber,modeledHeads:herd.heads.get(row.AnmID)}));
  if(cohorts.some(r=>r.recordedHeads!==r.modeledHeads))warnings.push('modeled-replacement-counts');
  if(diagnostics['Labour.HouseholdLeisureTime']<0&&!warnings.includes('signed-accounting-residual'))
    warnings.push('signed-accounting-residual');
  return {engine:'FarmSystemDesign annual herd and labour',engineVersion:HERD_ENGINE_VERSION,
    profile:HERD_PROFILE,native:false,nativeParity:false,nativeValidation:'not-established-by-evaluator',
    searchEligible:false,verifiedForEdits:false,farmId:d.farmId,metrics,cohorts,warnings};
}

/** Original-version animal product quantities, separate from money and feed balances. */
export function evaluateAnnualAnimalProducts(document,declaration) {
  const d=structuredClone(document),claim=structuredClone(declaration);
  guard(plain(claim)&&claim.schema===APR_DECLARATION&&claim.scope===APR_SCOPE&&
    claim.coverage==='complete-annual-document','coverage-unconfirmed');
  guard(plain(claim.units)&&Object.keys(claim.units).length===Object.keys(APR_UNITS).length&&
    Object.entries(APR_UNITS).every(([k,v])=>Object.hasOwn(claim.units,k)&&claim.units[k]===v),'apr-units-unconfirmed');
  shape(d,{schema:ANNUAL_DECLARATION,coverage:claim.coverage,tableCounts:claim.tableCounts});
  const t=d.tables,{heads}=resolveHerd(t,true);
  const animals=new Map(t.ANM.map(row=>[row.AnmID,row]));
  const byProduct=[],totalMass=Object.fromEntries(APR_TOTAL_FIELDS.map(([k])=>[k,0]));
  for(const r of t.APR){
    const type=typeof r.ProductType==='string'?r.ProductType.toLowerCase():null;
    guard(type!==null&&typeof r.FullSelfSupply==='boolean','apr-product-and-allocation');
    const fraction=num(r,'MarketableProportion',1),marketableFresh=num(r,'Production')*fraction*heads.get(r.AnmID)*APR_UNITS.yearDays;
    guard(Number.isFinite(marketableFresh)&&marketableFresh<=Number.MAX_SAFE_INTEGER,'apr-overflow');
    if(marketableFresh>0) {
      guard(type==='meat'||type==='milk','apr-positive-product-type');
      if(type==='meat')guard(num(animals.get(r.AnmID),'Carcass',100)/100===fraction,'apr-carcass-marketability-conflict');
    }
    const feed=num(r,'ToAnimals'),householdFresh=num(r,'ToHomeUse'),nonGrazing=num(r,'FractionNonGrazPeriod',1);
    if(r.FullSelfSupply)guard(marketableFresh===0&&feed===0&&householdFresh===0,'apr-self-supply');
    const feedGrazingFresh=feed*(1-nonGrazing),feedNonGrazingFresh=feed*nonGrazing;
    const allUses=feedGrazingFresh+feedNonGrazingFresh+householdFresh;
    guard(Number.isFinite(allUses)&&allUses<=Number.MAX_SAFE_INTEGER,'apr-overflow');
    const netImportFresh=allUses-marketableFresh;
    const row={aprId:r.AprID,anmId:r.AnmID,marketableFresh,feedGrazingFresh,feedNonGrazingFresh,householdFresh,
      netImportFresh,importFresh:Math.max(0,netImportFresh),exportFresh:Math.max(0,-netImportFresh)};
    byProduct.push(row);
    for(const [k] of APR_TOTAL_FIELDS){
      totalMass[k]+=row[k];
      guard(Number.isFinite(totalMass[k])&&totalMass[k]<=Number.MAX_SAFE_INTEGER,'apr-overflow');
    }
  }
  return {engine:'FarmSystemDesign animal product ledger',engineVersion:APR_ENGINE_VERSION,profile:APR_PROFILE,
    native:false,nativeParity:false,searchEligible:false,farmId:d.farmId,unit:APR_MASS_UNIT,byProduct,
    totals:byProduct.length?totalMass:null,availability:byProduct.length?'calculated':'empty-ledger'};
}

/** Two-period intake/structure pilot; never enters search or other accounting. */
function feedCase(document,declaration){
  const d=structuredClone(document),claim=structuredClone(declaration);
  guard(plain(claim)&&claim.schema===FEED_INTAKE_SCHEMA&&claim.sourceComplete===true,'feed-coverage-unconfirmed');
  shape(d,{schema:ANNUAL_DECLARATION,coverage:'complete-annual-document',tableCounts:claim.tableCounts});
  const t=d.tables,{heads}=resolveHerd(t,true);
  return {d,t,heads,claim};
}
export function evaluateAnnualFeedIntake(document,declaration) {
  const {d,t,heads,claim}=feedCase(document,declaration);
  const result={...calculatePeriodIntakeAndStructure(t,heads,claim),farmId:d.farmId};
  return {...result,bounds:inspectIntakeStructureBounds(d,result)};
}
export function describeAnnualFeedEnergy(document,intakeDeclaration){
  const {t,heads,claim}=feedCase(document,intakeDeclaration);
  return describePeriodEnergyProfile(t,heads,claim);
}
export function evaluateAnnualFeedEnergy(document,intakeDeclaration,energyDeclaration){
  const {d,t,heads,claim}=feedCase(document,intakeDeclaration),energyClaim=structuredClone(energyDeclaration);
  const result={...calculatePeriodEnergyAndProtein(t,heads,claim,energyClaim),farmId:d.farmId};
  return {...result,bounds:inspectEnergyProteinBounds(d,result)};
}

/** Reuse the same native-input and non-tie replacement guards as annual feed. */
export function prepareAnnualManureHerd(document,intakeDeclaration){
  const {d,t,heads,claim}=feedCase(document,intakeDeclaration);
  const profile=describePeriodEnergyProfile(t,heads,claim);
  return {farmId:d.farmId,t,heads,feedProfile:profile.key};
}

/** Shared replacement logic for the bedding account; no feed profile is assumed. */
export function prepareAnnualBeddingHerd(document,tableCounts){
  const d=structuredClone(document);
  shape(d,{schema:ANNUAL_DECLARATION,coverage:'complete-annual-document',tableCounts});
  return resolveHerd(d.tables,true).heads;
}
