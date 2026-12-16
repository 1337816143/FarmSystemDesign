/** Fictional enterprise accounts for the annual budget UI. */
import {syntheticAnnualExample} from './farmdesign-annual-synthetic.mjs';

export function productLedgerFixture(){
  const {data:d}=syntheticAnnualExample(),t=d.tables,FrmID=d.farmId;
  t.FRM[0].Name='Illustrative enterprise farm';
  t.FRT[0].Price=2;
  t.CRP[0].Name='Crop <A>';
  t.PRD[0].Name='Fruit';
  t.RCR[0].Area=1.25;
  t.ROT.push({...t.ROT[0],RotID:2});
  t.RCR.push({...t.RCR[0],RcrID:2,RotID:2,Area:0.75},{...t.RCR[0],RcrID:3,Area:1,CrpID:2});
  t.CRP.push({...t.CRP[0],CrpID:2,Name:'Crop B',Costs:450,ContractWorkCosts:30,Subsidies:10},
    {...t.CRP[0],CrpID:3,Name:'Unplanted'});
  t.PRD.push({...t.PRD[0],PrdID:2,CrpID:2,Name:'Cob',FreshYield:200,FreshPrice:2,
      FullSelfSupply:true,ToHomeUse:1,ToAnimals:1,ToBedding:1,ToEnergyProduction:1},
    {...t.PRD[0],PrdID:3,CrpID:3,Name:'Feed',ToHomeUse:0,ToAnimals:6},
    {...t.PRD[0],PrdID:4,Name:'Straw',FreshYield:10,FreshPrice:1,ToHomeUse:0});
  t.ANM.push({FrmID,AnmID:1,Name:'Cattle',AnmNumber:4,ReplacementRate:0,AnimalCosts:0,Weight:500,
    Carcass:60,CarcassPrice:3,RegularLabour:2,CasualLabour:3,RegularLaborString:'',CasualLaborString:''});
  t.APR.push({FrmID,AprID:1,AnmID:1,Name:'Milk',ProductType:'Milk',Production:5,MarketableProportion:1,
    FreshPrice:2,ToAnimals:3,ToHomeUse:1,FractionNonGrazPeriod:0.2,FullSelfSupply:false},
    {FrmID,AprID:2,AnmID:1,Name:'Meat',ProductType:'Meat',Production:0.5,MarketableProportion:0.6,
    FreshPrice:4,ToAnimals:0,ToHomeUse:0,FractionNonGrazPeriod:0,FullSelfSupply:false});
  d.optimization={variables:[],indicators:[{
    CasID:d.farmId,OuvID:42,EntityType:'EconomicResults',ObjName:'EconomicResults',Variable:'OperatingProfit',
    Objective:true,Direction:1,Constrain:true,Weight:1,Minimum:-1000,Maximum:999999,Original:77777
  }]};
  return d;
}
export function productLedgerDraft(){
  return {coverage:'yes',finance:'yes','currency-mode':'literal-source-only','currency-source':'USD',
    'no-other-ledgers':'yes','FRT-0':'kg/kg','PST-0':'litre/litre'};
}
