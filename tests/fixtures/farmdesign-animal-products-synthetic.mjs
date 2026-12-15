import {syntheticAnnualHerd} from './farmdesign-herd-synthetic.mjs';
/** Hand-computed settings; contains no original case data. */
export function syntheticAnimalProducts(){
  const {data}=syntheticAnnualHerd(),{tables,farmId}=data;
  tables.FRM[0].Name='Invented annual products farm';
  tables.ANM[0].AnmNumber=11;tables.ANM[0].ReplacementRate=.24;
  tables.ANM[1].AnmNumber=0;tables.ANM[1].Carcass=60;
  tables.APR=[
    [1,2,'Invented carcass output','Meat',.5,.6,80,.25,120,false],
    [2,1,'Invented milk requirement','Milk',0,1,300,.75,100,false],
    [3,4,'Invented dormant self-supply','Other',0,0,0,0,0,true]
  ].map(([AprID,AnmID,Name,ProductType,Production,MarketableProportion,ToAnimals,FractionNonGrazPeriod,ToHomeUse,FullSelfSupply])=>({
    AprID,AnmID,FrmID:farmId,Name,ProductType,Production,MarketableProportion,ToAnimals,FractionNonGrazPeriod,ToHomeUse,FullSelfSupply
  }));
  return {data,expect:{marketableFresh:328.5,feedGrazingFresh:135,feedNonGrazingFresh:245,
    householdFresh:220,importFresh:400,exportFresh:128.5}};
}
