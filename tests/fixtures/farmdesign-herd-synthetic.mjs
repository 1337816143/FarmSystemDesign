/** Invented input; numbers are hand checks, not native results. */
import {syntheticAnnualExample} from './farmdesign-annual-synthetic.mjs';
export const herdDemoDraft=Object.freeze({'herd-coverage':'yes','herd-units':'yes','herd-blank-casual':'yes'});
export function syntheticAnnualHerd(){
  const {data}=syntheticAnnualExample();
  const {tables,farmId}=data;
  tables.FRM[0].Name='Fabricated herd and labour farm';
  tables.ANM=[
    [1,'Example parent',41,.16,2,1,200,1], [2,'Example cohort A',20,0,3,5,25,.24],
    [3,'Example cohort B',1,0,4,6,20,.2], [4,'Unrelated example herd',10,0,.7,0,21,.31]
  ].map(([AnmID,Name,AnmNumber,ReplacementRate,RegularLabour,CasualLabour,Weight,LivestockUnits])=>({
    FrmID:farmId,AnmID,Name,AnmNumber,ReplacementRate,RegularLabour,CasualLabour,Weight,LivestockUnits,
    RegularLaborString:'',CasualLaborString:''
  }));
  tables.ARR=[{ArrID:1,AnmID:1,RepID:2},{ArrID:2,AnmID:1,RepID:3}];
  Object.assign(tables.ECN[0],{LabourHerdConstant:9,HiredCasualLabor:130});
  Object.assign(tables.HMR[0],{RegularLaborInput:180,CasualLaborInput:null});
  return {data,expect:{
    'Herd.LiveWeight':8725,'Herd.LivestockUnits':47.18,'Labour.FarmLabour.Regular':5,'Labour.FarmLabour.Casual':0,
    'Labour.CropLabour.Regular':20,'Labour.CropLabour.Casual':8,'Labour.HerdLabour.Regular':147,'Labour.HerdLabour.Casual':118,
    'Labour.HiredLabor.Regular':3,'Labour.HiredLabor.Casual':130,'Labour.OwnLabour.Regular':180,'Labour.OwnLabour.Casual':0,
    'Labour.Balance.Regular':11,'Labour.Balance.Casual':4,'Labour.HouseholdAvailableWorkTime':180,
    'Labour.HouseholdFarmLabor':165,'Labour.HouseholdOffFarmLabor':0,'Labour.HouseholdLeisureTime':15
  }};
}
