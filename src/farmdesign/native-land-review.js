/** Diagnostics for original land pointers; not native or whole-farm optimization. */
const finite=Number.isFinite, id=v=>Number.isSafeInteger(v)&&v>0;
const name=v=>typeof v==='string'&&v.length<=1024&&v.trim().length>0;
const sumArea=rows=>{const area=rows.reduce((sum,row)=>sum+row.Area,0);return finite(area)?area:null;};
function index(rows,pk){
 if(!Array.isArray(rows))return null;
 const byId=new Map(),byName=new Map();
 for(const row of rows){
  if(!id(row?.[pk])||byId.has(row[pk]))return null;
  byId.set(row[pk],row);
  if(name(row.Name))byName.set(row.Name,byName.has(row.Name)?null:row[pk]);
 }
 return {byId,byName};
}
function landContext(tables){
 const rotations=index(tables?.ROT,'RotID');
 if(!rotations||!Array.isArray(tables?.RCR))return null;
 const byRotation=new Map(),ids=new Set();
 for(const row of tables.RCR){
  if(!id(row?.RcrID)||ids.has(row.RcrID)||!rotations.byId.has(row.RotID)||
   !id(row.CrpID)||!finite(row.Area)||row.Area<0)return null;
  ids.add(row.RcrID);
  const rows=byRotation.get(row.RotID)||[];
  rows.push(row);byRotation.set(row.RotID,rows);
 }
 const groups=index(tables?.GRP,'GrpID'),crops=index(tables?.CRP,'CrpID'),members=new Map();
 let validGroups=!!groups&&!!crops&&Array.isArray(tables?.GCR);
 if(validGroups)for(const row of tables.GCR){
  if(!groups.byId.has(row?.GrpID)||!crops.byId.has(row.CrpID)){validGroups=false;break;}
  const list=members.get(row.GrpID)||new Set();
  list.add(row.CrpID);members.set(row.GrpID,list);
 }
 return {rotations,groups,members,validGroups,crops,byRotation,rows:tables.RCR};
}
function measureLand(ctx,row,farmId){
 if(!ctx)return {reason:'unknown-area-input'};
 const {EntityType,ObjName,Variable}=row;
 if(EntityType==='SumArea'&&Variable==='Area'){
  const {byName}=ctx.rotations,rotId=byName.get(ObjName);
  if(ObjName==='Farm'){
   if(byName.has(ObjName))return {reason:'ambiguous-scope'};
   if(!ctx.rows.length)return {reason:'empty-scope'};
   return {value:sumArea(ctx.rows),unit:'ha',scope:{kind:'farm',farmId}};
  }
  if(!id(rotId))return {reason:byName.has(ObjName)?'ambiguous-scope':'unknown-scope'};
  const rows=ctx.byRotation.get(rotId)||[];
  if(!rows.length)return {reason:'empty-scope'};
  return {value:sumArea(rows),unit:'ha',scope:{kind:'rotation',rotId}};
 }
 if(EntityType==='Area'&&Variable==='Frequency'){
  if(!ctx.validGroups)return {reason:'unknown-group-input'};
  const possible=[],{byName:rotationNames}=ctx.rotations;
  for(let dot=ObjName.indexOf('.');dot>=0;dot=ObjName.indexOf('.',dot+1)){
   if(dot===0||dot===ObjName.length-1)continue;
   const rotationName=ObjName.slice(0,dot),itemName=ObjName.slice(dot+1);
   if(!rotationNames.has(rotationName))continue;
   if(ctx.groups.byName.has(itemName))possible.push({rotId:rotationNames.get(rotationName),grpId:ctx.groups.byName.get(itemName)});
   if(ctx.crops.byName.has(itemName))possible.push({});
  }
  if(possible.length!==1||!id(possible[0].rotId)||!id(possible[0].grpId))
   return {reason:possible.length>1?'ambiguous-scope':'unsupported-frequency-scope'};
  const {rotId,grpId}=possible[0],rows=ctx.byRotation.get(rotId)||[],crops=ctx.members.get(grpId);
  if(!crops?.size)return {reason:'unknown-group-members'};
  if(rows.some(r=>!ctx.crops.byId.has(r.CrpID)))return {reason:'unknown-crop'};
  const total=sumArea(rows),groupArea=sumArea(rows.filter(r=>crops.has(r.CrpID)));
  if(!(total>0)||groupArea===null)return {reason:'undefined-frequency'};
  return {value:groupArea/total,unit:'ratio',scope:{kind:'rotation-crop-group',rotId,grpId}};
 }
 return {reason:'unsupported-pointer'};
}
export function reviewNativeLand(document){
 const raw=document?.optimization?.indicators;
 if(!Array.isArray(raw))return {rows:[],counts:{constraints:0,objectives:0,evaluated:0,pending:0},originalFeasibility:'not-assessed'};
 const ctx=landContext(document.tables),rows=[];
 for(const [index,row] of raw.entries()){
  if(row?.Objective!==true&&row?.Constrain!==true)continue;
  const objective=row.Objective===true,constraint=row.Constrain===true;
  const entity=name(row.EntityType)?row.EntityType:null,object=name(row.ObjName)?row.ObjName:null,variable=name(row.Variable)?row.Variable:null;
  const source={entity,object,variable};
  const min=constraint&&finite(row.Minimum)?row.Minimum:null,max=constraint&&finite(row.Maximum)?row.Maximum:null;
  const direction=objective?(row.Direction===1?'max':row.Direction===-1?'min':null):null;
  const result=!entity||!object||!variable?{reason:'malformed-pointer'}
   :row.CasID!==undefined&&row.CasID!==document.farmId?{reason:'different-case'}
   :!constraint?{reason:'objective-not-checked'}
   :min===null||max===null||min>max?{reason:'invalid-limits'}
   :measureLand(ctx,row,document.farmId);
  const hasValue=finite(result.value);
  const epsilon=bound=>1e-12*Math.max(1,Math.abs(result.value),Math.abs(bound));
  rows.push({index,source,objective,constraint,direction,min,max,value:hasValue?result.value:null,
   unit:result.unit??null,scope:result.scope??null,
   status:hasValue?(result.value>=min-epsilon(min)&&result.value<=max+epsilon(max)?'within':'outside'):'unverified',
   reason:hasValue?null:result.reason??'non-finite-result'});
 }
 return {rows,counts:{constraints:rows.filter(r=>r.constraint).length,objectives:rows.filter(r=>r.objective).length,
  evaluated:rows.filter(r=>r.status!=='unverified').length,pending:rows.filter(r=>r.constraint&&r.status==='unverified').length},
  originalFeasibility:'not-assessed'};
}
