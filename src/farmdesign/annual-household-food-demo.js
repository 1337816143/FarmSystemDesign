/** Two invented foods. This example does not use the open farm or a course case. */
import {TABLES} from './document.js';
import {FOOD_GROUPS} from './annual-household-food-contract.js';
export function householdFoodExample(){
 const farmId=91057,F=row=>({FrmID:farmId,...row});
 const tables=Object.fromEntries(Object.keys(TABLES).map(k=>[k,[]]));
 Object.assign(tables,{
  FRM:[F({Name:'Household food example'})],ENV:[F({EnvID:1})],
  ECN:[F({EcnID:1,Currenc:null,LabourHerdConstant:0})],
  ROT:[F({RotID:1})],CRP:[F({CrpID:1,Name:'Fruit trees'})],
  RCR:[{RcrID:1,RotID:1,CrpID:1,Area:2}],
  PRD:[F({PrdID:1,CrpID:1,Name:'Fruit',FreshYield:100,DMContent:25,FullSelfSupply:false,
   ToAnimals:40,ToBedding:10,ToHomeUse:50,ToFireWood:0,ToEnergyProduction:0,ToSoil:0,ToBurning:0,
   FoodGroup:'Other fruits',ProteinContent:2,FatContent:0,PContent:.3,KContent:.5})],
  ANM:[F({AnmID:1,Name:'Dairy',AnmNumber:1,ReplacementRate:0})],
  APR:[F({AprID:1,AnmID:1,Name:'Milk',ProductType:'Milk',FullSelfSupply:false,
   Production:.1,MarketableProportion:1,FractionNonGrazPeriod:0,ToAnimals:0,ToHomeUse:20,
   DMContent:20,FoodGroup:'Milk and milk products',ProteinContent:3,FatContent:4,PContent:.5,KContent:1})],
  HHD:[F({HhdID:1})],HMR:[F({HmrID:1,HhdID:1,_Number:1})],
  DRF:FOOD_GROUPS.map(([FoodGroup],i)=>({DrfID:i+1,FoodGroup,Protein:1,Fat:1,Phosphorus:1,Potassium:1}))
 });
 return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,
  provenance:{version:'4.21.7.0',kind:'synthetic'},runtimeOptions:{networkMetrics:'None'},
  optimization:{variables:[],indicators:[]},tables};
}
