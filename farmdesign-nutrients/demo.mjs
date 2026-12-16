/** Fabricated data only. No source-case material. */
import {cropDigestateDemo} from '../farmdesign-feed/crop-digestate-demo.mjs';
export function input(){
 const farmId=91877,F=x=>({FrmID:farmId,...x});
 return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,provenance:{version:'4.21.7.0',kind:'synthetic'},runtimeOptions:{networkMetrics:'None'},
  optimization:{indicators:['N','P','K'].map((e,i)=>({OuvID:i+1,CasID:farmId,EntityType:'sNPK',
   ObjName:'NutrientFlow.Balance',Variable:e,Constrain:true,Objective:false,Minimum:i===2?4:1,Maximum:8}))},tables:{
  FRM:[F({Name:'Fabricated nutrient farm',IntakeSystem:'SV',EnergySystem:'NE',EnergyUnit:'VEM',ProteinSystem:'DVE',CalculateDMD:true,Fixation_N2O_EF:.035,Deposition_N2O_EF:.7/15})],ECN:[F({EcnID:1,Currenc:null,LabourHerdConstant:0})],
  ENV:[F({EnvID:1,TextureFactor:1,MoistPeriodPf35:365,MeanTemperature:9.5,ActiveOM:2,OmDegradationRate:2,SoilDepth:.2,BulkDensity:1000,NDeposition:6,
    PDeposition:2,KDeposition:3,NonSymbFixation:1.25,ErosionAmount:.2,ErosionNContent:.15,ErosionPContent:.08,ErosionKContent:.5})],
  ROT:[F({RotID:1}),F({RotID:2})],
  PRD:[F({PrdID:1,CrpID:1,FreshYield:500,FeedEvaluationSystem:'SV; NE (VEM); DVE; DMD auto',VEM:571.5,DMContent:25,FullSelfSupply:false,AshContent:8,FeedLoss:5,
    ToSoil:0,ToAnimals:40,ToBedding:20,ToHomeUse:0,ToBurning:0,ToFireWood:0,ToEnergyProduction:0,
    NContent:2,PContent:.3,KContent:.5})],
  CRP:[F({CrpID:1,EffOrganicMatter:200,NFixation:30}),F({CrpID:2,EffOrganicMatter:0,NFixation:0})],
  RCR:[{RcrID:1,RotID:1,CrpID:1,Area:1},{RcrID:2,RotID:2,CrpID:1,Area:1},{RcrID:3,RotID:2,CrpID:2,Area:.5}],
  ANM:[F({AnmID:1,AnmNumber:1,ReplacementRate:0,BeddingSupplied:.1,Whereabouts:'7300|1460|0|0',OffFarmString:Array(24).fill(0).join('@'),
    LengthGrazingPeriod:100,Weight:400,EDMFactor:2.5})],
  APR:[F({AprID:1,AnmID:1,ProductType:'Milk',FeedEvaluationSystem:'SV; NE (VEM); DVE; DMD auto',FullSelfSupply:false,Production:.1,MarketableProportion:1,
    FractionNonGrazPeriod:.4,ToAnimals:5,ToHomeUse:11.5,DMContent:20,AshContent:10,NContent:2,PContent:.5,KContent:1}),
    F({AprID:2,AnmID:1,ProductType:'Meat',FullSelfSupply:false,Production:0,MarketableProportion:0,
    FractionNonGrazPeriod:0,ToAnimals:0,ToHomeUse:6,DMContent:30,AshContent:10,NContent:3,PContent:2,KContent:1})],
  ARR:[],CMR:[],PST:[],CPR:[],GRP:[],GCR:[],MCH:[],BLD:[],DRI:[],DRF:[],
  MAN:['P','S'].map((site,i)=>F({ManID:i+1,ProducedAtSite:site,FullSelfSupply:true,ProportionAtSite:1,
    FractionToSoil:1,FractionToBiogas:0,FractionToFirewood:0})),
  HHD:[F({HhdID:1})],HMR:[F({HmrID:1,HhdID:1,_Number:1})],
  FRT:[F({FrtID:1,Name:'Fabricated A',Amount:120,DMContent:50,NContent:10,PContent:5,KContent:1,OMContent:20}),
       F({FrtID:2,Name:'Fabricated B',Amount:80,DMContent:25,NContent:5,PContent:2,KContent:3,OMContent:20})],
  CFR:[{CfrID:1,CrpID:1,FrtID:1,Amount:9000}]
 }};
}

/** Fabricated mixed farm for the separate, closed soil budget. */
export function soilDemo(){
 const d=input(),t=d.tables;
 Object.assign(t.FRM[0],{BioEnergyMicrobialEff:.35,BioEnergyMicrobialCtoN:12,
  NLossDigestionEP:.015,NLossDigestateAppl:.05,Deposition_N2O_EF:.02,Residue_N2O_EF:.01});
 Object.assign(t.PRD[0],{FractionNonGrazPeriod:.6,SaturationValue:1.1,StructureValue:1.3,
  DegradationRateEP:.42,ToEnergyProduction:12,ToSoil:32,NContent:2.25});
 t.CRP[0].NFixation=.3;
 Object.assign(t.ANM[0],{STRFactor:1.2,FeedEvaluationSystem:t.PRD[0].FeedEvaluationSystem});
 for(const r of t.MAN)Object.assign(r,{FractionBeddingMaterial:r.ProducedAtSite==='S'?1:0,
  FractionOxic:.68,DegradationRateOxic:.24,DegradationRateAnoxic:.12,
  MicrobialEffOxic:.3,MicrobialEffAnoxic:.25,MicrobialCNOxic:9,MicrobialCNAnoxic:6,
  MineralNLossOxic:.15,MineralNLossAnoxic:.06,ExcretionLoss:.12,ApplicationLoss:.08});
 t.CFR=[];
 for(const row of t.FRT)Object.assign(row,{FractionMineralNitrogen:.18,ApplicationLoss:.04});
 d.optimization.indicators.push(...['N','P','K'].map((e,i)=>({OuvID:i+4,CasID:d.farmId,EntityType:'sNPK',
  ObjName:'NutrientFlow.SoilLosses',Variable:e,Constrain:true,Objective:false,Minimum:i===1?3:-12,Maximum:i===0?2:8})));
 return d;
}

/** Formulated case for elemental carbon in the crop, storage and digester paths. */
export function carbonSoilDemo(){
 const d=cropDigestateDemo(),t=d.tables;
 t.CRP[0].EffOrganicMatter=160;
 t.CRP[1].EffOrganicMatter=0;
 t.PRD[0].HumificationCoeff=.4;
 Object.assign(t.PRD[1],{ToSoil:80,HumificationCoeff:.4});
 Object.assign(t.ENV[0],{ErosionAmount:.05,ErosionOmContent:2,SoilDepth:.2,BulkDensity:1000,ActiveOM:.1,OmDegradationRate:1});
 t.FRT.push({FrtID:1,FrmID:d.farmId,Name:'Fabricated fertilizer',Amount:40,DMContent:50,OMContent:40,HumificationCoeff:.32,NContent:3,PContent:1,KContent:2});
 return d;
}
