/** Two wholly invented crop products and three hectares. */
export function syntheticBeddingFlow() {
  const farmId=75401;
  const f=obj=>({FrmID:farmId,...obj});
  const crop=(id)=>f({CrpID:id});
  const product=(id,CrpID,overrides)=>f({PrdID:id,CrpID,
    FreshYield:50,DMContent:20,FullSelfSupply:false,AshContent:5,FeedLoss:10,
    ToSoil:0,ToAnimals:100,ToBedding:20,ToHomeUse:0,ToBurning:0,ToFireWood:0,ToEnergyProduction:0,
    NContent:2,PContent:.3,KContent:.7,...overrides});
  const tables={
    ROT:[f({RotID:17})],
    RCR:[{RcrID:41,RotID:17,CrpID:39,Area:1},{RcrID:42,RotID:17,CrpID:40,Area:2}],
    CRP:[crop(39),crop(40)],
    PRD:[product(43,39,{}),product(44,40,{FullSelfSupply:true,FeedLoss:40,AshContent:20,
       ToAnimals:1,ToBedding:1,ToEnergyProduction:2,NContent:1,PContent:.2,KContent:.5})]
  };
  return {
    data:{schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,tables,
      runtimeOptions:{networkMetrics:'None'},provenance:{version:'4.21.7.0',kind:'invented-test'}},
    declaration:{schema:'FarmSystemDesign.CropBeddingLedger.v1',coverage:'complete-crop-product-ledger',
      tableCounts:{ROT:1,RCR:2,CRP:2,PRD:2},nonProductActivityIds:[],unallocatedFullSelfSupplyProductIds:[]},
    expected:{DM:37,OM:34.1,C:17.05,N:.67,P:.104,K:.245}
  };
}
