/** Fabricated to exercise the annual intake/structure and energy/protein metrics. */
export function feedDemo(){
  const id=81037;
  const system='DMI; ME (MJ); CP; DMD auto';
  const tables=Object.fromEntries('FRM ENV ECN ROT RCR CRP PRD ANM APR ARR MAN FRT CFR CMR PST CPR GRP GCR MCH BLD HHD HMR DRI DRF'.split(' ').map(k=>[k,[]]));
  Object.assign(tables,{
    FRM:[{FrmID:id,Name:'Fabricated feed example',CalculateDMD:true,IntakeSystem:'DMI',EnergySystem:'ME',EnergyUnit:'MJ',ProteinSystem:'CP'}],
    ENV:[{FrmID:id,EnvID:1}],ECN:[{FrmID:id,EcnID:1,Currenc:null,LabourHerdConstant:0}],
    ROT:[{FrmID:id,RotID:1,Name:'Fabricated rotation'}],
    RCR:[{RcrID:1,RotID:1,CrpID:1,Area:2},{RcrID:2,RotID:1,CrpID:2,Area:.25}],
    CRP:[{FrmID:id,CrpID:1,Name:'Example forage'},{FrmID:id,CrpID:2,Name:'Unharvested ground cover'}],
    ANM:[{FrmID:id,AnmID:1,AnmNumber:2,ReplacementRate:0,LengthGrazingPeriod:100,Weight:100,
      EDMFactor:2,STRFactor:.5,MEMaintenance:2,CPMaintenance:5,FeedEvaluationSystem:system,Whereabouts:'8760|0|0|0',OffFarmString:Array(24).fill('0').join('@')}],
    PRD:[{FrmID:id,PrdID:1,CrpID:1,FullSelfSupply:true,ToAnimals:1,ToSoil:1,ToBedding:0,ToHomeUse:0,
      ToBurning:0,ToFireWood:0,ToEnergyProduction:0,FreshYield:1000,DMContent:50,FractionNonGrazPeriod:.25,
      FeedLoss:20,SaturationValue:.8,StructureValue:-.2,VEM:12,DVE:100,FeedEvaluationSystem:''}],
    APR:[{FrmID:id,AprID:1,AnmID:1,FullSelfSupply:false,ToAnimals:80,ToHomeUse:0,DMContent:25,FractionNonGrazPeriod:.25,
      ProductType:'Milk',Production:2,EnergyRequirement:3,ProteinRequirement:4,MarketableProportion:1,VEM:7,DVE:27,FeedEvaluationSystem:system}]
  });
  const bound=(ObjName,Variable,Minimum,Maximum)=>({CasID:id,EntityType:'sFeed',ObjName,Variable,Constrain:true,Minimum,Maximum});
  return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId:id,tables,
    provenance:{version:'4.21.7.0',type:'fabricated-training'},runtimeOptions:{networkMetrics:'None'},
    optimization:{variables:[],indicators:[bound('GrazingPeriod.Deviation','EDM',-40,0),
      bound('NonGrazingPeriod.Deviation','STR',-25,0),bound('GrazingPeriod.Deviation','TDN',-5,5)]}};
}

/** Fabricated mixed-source case with unequal period totals and no course data. */
export function mixedFeedDemo(){
 const doc=feedDemo();
 const {FRM,PRD,APR,ANM}=doc.tables;
 FRM[0].Name='Mixed feed example';
 Object.assign(PRD[0],{Name:'Mixed forage',FullSelfSupply:false,ToAnimals:500,ToSoil:1500,StructureValue:.5});
 PRD.push({...PRD[0],PrdID:2,Name:'Supplement',FreshYield:0,ToAnimals:100,ToSoil:0,
  FractionNonGrazPeriod:1,FeedLoss:0,SaturationValue:1,StructureValue:1,VEM:16,DVE:200,
  FeedEvaluationSystem:ANM[0].FeedEvaluationSystem});
 Object.assign(APR[0],{Name:'Milk',FractionNonGrazPeriod:0});
 return doc;
}

/** Two fabricated equal-weight herds and two stable pools. */
export function manureSitesDemo(){
 const doc=feedDemo(),{FRM,ANM,MAN}=doc.tables;
 FRM[0].Name='Fabricated location example';
 Object.assign(ANM[0],{Name:'Herd A',Whereabouts:'6570|1460|730|0'});
 ANM.push({...ANM[0],AnmID:2,Name:'Herd B',AnmNumber:1,Weight:200,
  LengthGrazingPeriod:200,Whereabouts:'4380|4380|0|0'});
 for(const [site,fraction] of [['S',.6],['P',1],['Y',1],['S',.4]]){
  MAN.push({ManID:MAN.length+1,FrmID:doc.farmId,Name:site+' '+(MAN.length+1),ProducedAtSite:site,
   ProportionAtSite:fraction,FullSelfSupply:false,FractionToSoil:1,FractionToBiogas:0,FractionToFirewood:0});
 }
 return doc;
}
