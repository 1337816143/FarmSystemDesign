/** Fabricated data only. No source-case material. */
export function input(){
 const farmId=91877,F=x=>({FrmID:farmId,...x});
 return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,provenance:{version:'4.21.7.0',kind:'synthetic'},tables:{
  FRM:[F({Name:'Fabricated nutrient farm',Fixation_N2O_EF:.035,Deposition_N2O_EF:.7/15})],ECN:[F({EcnID:1})],
  ENV:[F({EnvID:1,TextureFactor:1,MoistPeriodPf35:365,MeanTemperature:9.5,ActiveOM:2,OmDegradationRate:2,SoilDepth:.2,BulkDensity:1000,NDeposition:6})],
  ROT:[F({RotID:1}),F({RotID:2})],PRD:[],
  CRP:[F({CrpID:1,EffOrganicMatter:200,NFixation:30}),F({CrpID:2,EffOrganicMatter:0,NFixation:0})],
  RCR:[{RcrID:1,RotID:1,CrpID:1,Area:1},{RcrID:2,RotID:2,CrpID:1,Area:1},{RcrID:3,RotID:2,CrpID:2,Area:.5}],
  FRT:[F({FrtID:1,Name:'Fabricated A',Amount:120,DMContent:50,NContent:10,PContent:5,KContent:1,OMContent:20}),
       F({FrtID:2,Name:'Fabricated B',Amount:80,DMContent:25,NContent:5,PContent:2,KContent:3,OMContent:20})],
  CFR:[{CfrID:1,CrpID:1,FrtID:1,Amount:9000}]
 }};
}
