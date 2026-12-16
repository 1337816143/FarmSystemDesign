// FarmDESIGN 4.21.7.0, annual planted-area indices; no species-survey inference.
export function cropDiversity(doc) {
  const unavailable=reason=>({status:'unavailable',reason});
  if(doc?.schema!=='FarmSystemDesign.FarmDESIGN.NativeTables'||doc.schemaVersion!==1||doc.provenance?.version!=='4.21.7.0')return unavailable('version');
  const {FRM,ROT,CRP,RCR}=doc.tables??{}, id=n=>Number.isSafeInteger(n)&&n>0;
  if(!id(doc.farmId)||!Array.isArray(FRM)||FRM.length!==1||FRM[0]?.FrmID!==doc.farmId)return unavailable('structure');
  const map=(rows,key,farm)=>{
    if(!Array.isArray(rows)||rows.length>20000)return null;
    const m=new Map();
    for(const r of rows){
      if(!id(r?.[key])||m.has(r[key])||(farm&&r.FrmID!==doc.farmId))return null;
      m.set(r[key],r);
    }
    return m;
  };
  const crops=map(CRP,'CrpID',true),rotations=map(ROT,'RotID',true),occurrences=map(RCR,'RcrID',false);
  if(!crops||!rotations||!occurrences)return unavailable('structure');
  const byCrop=new Map();
  for(const {CrpID,RotID,Area} of occurrences.values()){
    if(!crops.has(CrpID)||!rotations.has(RotID)||!Number.isFinite(Area)||Area<0)return unavailable('area');
    if(Area===0)continue;
    const c=crops.get(CrpID);
    if(c.SpeciesNumber!==1||c.SpeciesProportions!=='1')return unavailable('species');
    byCrop.set(CrpID,(byCrop.get(CrpID)??0)+Area);
  }
  const active=byCrop.size,area=[...byCrop.values()].reduce((s,a)=>s+a,0),sqMetres=area*10000;
  if(active<2||!Number.isFinite(sqMetres)||sqMetres<=1||sqMetres>Number.MAX_SAFE_INTEGER)return unavailable('domain');
  let shannon=0;
  for(const a of byCrop.values()){
    const p=a/area;
    if(!(p>0&&p<1))return unavailable('precision');
    shannon-=p*Math.log(p);
  }
  const margalef=(active-1)/Math.log(sqMetres);
  if(!Number.isFinite(shannon)||!Number.isFinite(margalef))return unavailable('precision');
  return {status:'computed',activeCropActivities:active,areaHa:area,shannon,margalef};
}
