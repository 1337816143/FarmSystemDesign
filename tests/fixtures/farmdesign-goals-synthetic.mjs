/** Fabricated data for cross-role tests; no source project. */
import {soilDemo} from '../../farmdesign-nutrients/demo.mjs';
import {OM_GOAL,GHG_GOAL} from '../../src/farmdesign/native-objective-review.js';

export function trialGoals(){
  const d=soilDemo(),t=d.tables;
  t.FRM[0].DigestateHumifCoeff=.3;
  t.PRD[0].HumificationCoeff=.2;
  t.ENV[0].ErosionOmContent=2;
  for(const r of t.CRP)r.Crop_CH4_EF=0;
  Object.assign(t.ANM[0],{Enteric_CH4_EF:4,Manure_CH4_EF:3});
  for(const r of t.MAN)Object.assign(r,{HumificationCoeff:.5,ManureNitrogen_N2O_EF:.01,
    Volatilization_N2O_EF:.02,AppliedNitrogen_N2O_EF:.03});
  for(const r of t.FRT)Object.assign(r,{HumificationCoeff:.2,ApplicationLoss:0,AppliedNitrogen_N2O_EF:.08});
  const row=(id,key,Direction)=>{
    const [EntityType,ObjName,Variable]=key.split(':');
    return {OuvID:id,CasID:d.farmId,EntityType,ObjName,Variable,Constrain:false,Objective:true,Direction,
      Minimum:4000,Maximum:4001,Original:12345,Weight:0};
  };
  Object.assign(d.optimization.indicators[0],{Objective:true,Direction:-1,Weight:0});
  d.optimization.indicators.push(row(512,GHG_GOAL,-1),row(39,OM_GOAL,1));
  d.optimization.variables=[
    {DvrID:1,CasID:d.farmId,EntityType:'Fertilizer',Variable:'AmountFertilizer',ObjID:1,Minimum:50,Maximum:200,ExactUse:false},
    {DvrID:2,CasID:d.farmId,EntityType:'RotationCrop',Variable:'Area',ObjID:1,Minimum:.5,Maximum:2,ExactUse:false}
  ];
  return d;
}
