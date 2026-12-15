/** Fabricated to exercise the four annual intake/structure metrics. */
export function feedDemo(){
  const id=81037;
  const tables=Object.fromEntries('FRM ENV ECN ROT RCR CRP PRD ANM APR ARR MAN FRT CFR CMR PST CPR GRP GCR MCH BLD HHD HMR DRI DRF'.split(' ').map(k=>[k,[]]));
  Object.assign(tables,{
    FRM:[{FrmID:id,Name:'Fabricated feed example',IntakeSystem:'DMI'}],
    ENV:[{FrmID:id,EnvID:1}],ECN:[{FrmID:id,EcnID:1,Currenc:null,LabourHerdConstant:0}],
    ROT:[{FrmID:id,RotID:1,Name:'Fabricated rotation'}],
    RCR:[{RcrID:1,RotID:1,CrpID:1,Area:2},{RcrID:2,RotID:1,CrpID:2,Area:.25}],
    CRP:[{FrmID:id,CrpID:1,Name:'Example forage'},{FrmID:id,CrpID:2,Name:'Unharvested ground cover'}],
    ANM:[{FrmID:id,AnmID:1,AnmNumber:2,ReplacementRate:0,LengthGrazingPeriod:100,Weight:100,
      EDMFactor:2,STRFactor:.5,Whereabouts:'8760|0|0|0',OffFarmString:Array(24).fill('0').join('@')}],
    PRD:[{FrmID:id,PrdID:1,CrpID:1,FullSelfSupply:true,ToAnimals:1,ToSoil:1,ToBedding:0,ToHomeUse:0,
      ToBurning:0,ToFireWood:0,ToEnergyProduction:0,FreshYield:1000,DMContent:50,FractionNonGrazPeriod:.25,
      FeedLoss:20,SaturationValue:.8,StructureValue:-.2}],
    APR:[{FrmID:id,AprID:1,AnmID:1,FullSelfSupply:false,ToAnimals:80,DMContent:25,FractionNonGrazPeriod:.25}]
  });
  const bound=(ObjName,Variable,Minimum,Maximum)=>({CasID:id,EntityType:'sFeed',ObjName,Variable,Constrain:true,Minimum,Maximum});
  return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId:id,tables,
    provenance:{version:'4.21.7.0',type:'fabricated-training'},runtimeOptions:{networkMetrics:'None'},
    optimization:{variables:[],indicators:[bound('GrazingPeriod.Deviation','EDM',-40,0),
      bound('NonGrazingPeriod.Deviation','STR',-25,0),bound('GrazingPeriod.Deviation','TDN',-5,5)]}};
}
