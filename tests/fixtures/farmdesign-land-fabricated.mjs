/** Entirely synthetic. No course case data or original outputs. */
export function artificialLand(size=3){
  const farmId=101;
  const fields=Array.from({length:size},(_,i)=>({RcrID:i+1,RotID:i===2?2:1,CrpID:i+1,Area:i===0?2:1}));
  const crops=fields.map(r=>({CrpID:r.CrpID,FrmID:farmId,Name:'Crop '+r.CrpID}));
  const threshold=(id,entity,name,variable,min,max)=>({OuvID:id,CasID:farmId,EntityType:entity,ObjName:name,
    Variable:variable,Minimum:min,Maximum:max,Constrain:true,Objective:false,Direction:-1,Original:0});
  return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId,
    tables:{FRM:[{FrmID:farmId,Name:'Fixture'}],ECN:[{EcnID:1,FrmID:farmId,Currenc:'USD'}],ENV:[{EnvID:1,FrmID:farmId}],
      ROT:[{RotID:1,Name:'First.A'},{RotID:2,Name:'Second'}],RCR:fields,CRP:crops,
      GRP:[{GrpID:7,Name:'Fruit'}],GCR:[{GcrID:1,GrpID:7,CrpID:1}]},
    optimization:{variables:fields.map((f,i)=>({DvrID:i+1,CasID:farmId,EntityType:'RotationCrop',
      ObjID:f.RcrID,Variable:'Area',Minimum:0,Maximum:10,ExactUse:false})),indicators:[
      threshold(1,'SumArea','Farm','Area',size,2*size),
      threshold(2,'SumArea','First.A','Area',0,2*size),
      threshold(3,'Area','First.A.Fruit','Frequency',size>3?0:0.25,0.75),
      {...threshold(4,'sLabour','LabourBalance.Balance','Regular',0,8),Objective:true},
      {...threshold(5,'EconomicResults','Farm','OperatingProfit',0,0),Constrain:false,Objective:true,Direction:1}
    ]}};
}
