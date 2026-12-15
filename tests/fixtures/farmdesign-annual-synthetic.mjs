/** Fabricated numbers and identifiers only. No original course table data. */
export function syntheticAnnualExample() {
  const farmId=81011;
  const names='FRM ENV ECN ROT RCR CRP PRD ANM APR ARR MAN FRT CFR CMR PST CPR GRP GCR MCH BLD HHD HMR DRI DRF'.split(' ');
  const tables=Object.fromEntries(names.map(k=>[k,[]]));
  const data={
    schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,tables,
    runtimeOptions:{networkMetrics:'None'},provenance:{version:'4.21.7.0',kind:'synthetic-example'}
  };
  const farmRow=props=>({FrmID:farmId,...props});
  tables.FRM=[farmRow({Name:'Fabricated simple farm'})];
  tables.ENV=[farmRow({EnvID:1})];
  tables.ROT=[farmRow({RotID:1})];
  tables.RCR=[{RcrID:1,RotID:1,CrpID:1,Area:2}];
  tables.CRP=[farmRow({CrpID:1,Costs:7,ContractWorkCosts:3,Subsidies:2,
    RegularLabour:10,CasualLabour:4,RegularLaborString:'',CasualLaborString:''})];
  tables.PRD=[farmRow({PrdID:1,CrpID:1,FreshYield:100,FreshPrice:3,DMContent:50,
    FullSelfSupply:false,ToHomeUse:4,ToAnimals:0,ToSoil:0,ToBedding:0,
    ToBurning:0,ToFireWood:0,ToEnergyProduction:0})];
  tables.ECN=[farmRow({EcnID:1,Currenc:'USD',InterestRate:0,LandCostsPerHa:5,GeneralCosts:12,
    LabourFarmConstant:5,LabourHerdConstant:0,FarmLaborString:'',HerdLaborString:'',
    HiredRegularLabor:3,HiredCasualLabor:2,RegularLabourPrice:8,CasualLabourPrice:5,
    OtherAnimalCosts:0,OtherLabourCosts:0,OffFarmLabourPrice:0})];
  tables.HHD=[farmRow({HhdID:1,Expenditures:0,Remittances:0,Pension:0})];
  tables.HMR=[farmRow({HmrID:1,HhdID:1,_Number:1,Status:'Normal',
    RegularLaborInput:40,CasualLaborInput:20,OffFarmLaborInput:0,
    RegularLaborString:'',CasualLaborString:''})];
  tables.FRT=[farmRow({FrtID:1,Amount:25,Price:2000})];
  tables.PST=[farmRow({PstID:1,Amount:2,Price:4})];
  const declaration={
    schema:'FarmSystemDesign.AnnualDeclaration.v1',coverage:'complete-annual-document',
    tableCounts:Object.fromEntries(names.map(k=>[k,tables[k].length])),certifiedBlankCasualIds:[],
    finance:{noSeparateCostOrRevenueLedgers:true,currency:{kind:'declared-three-letter-code',sourceLabel:'USD'},
      noProductCropIds:[],noAllocationProductIds:[],
      costUnitDeclarations:{FRT:[{id:1,amountUnit:'kg',pricePer:'metric-tonne'}],PST:[{id:1,amountUnit:'litre',pricePer:'litre'}]}}
  };
  // Hand-computed, not measured in the native program.
  return {data,declaration,expect:{'EconResults.OperatingProfit':470,'Budget.FreeBudget':446,
    'Labour.RegularRequired':25,'Labour.CasualRequired':8,'Labour.HouseholdFarmLabour':28,
    'Labour.HouseholdLeisureTime':32}};
}
