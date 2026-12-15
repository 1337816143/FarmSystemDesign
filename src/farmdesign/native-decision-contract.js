/** Map saved DVR declarations to native input rows. Never accept user-chosen paths. */
import {digest,validateDocument} from './document.js';

const slots=new Map([
  ['RotationCrop.Area', ['RCR','RcrID','Area','ha']],
  ['Animal.Number', ['ANM','AnmID','AnmNumber','head']],
  ['Animal.ReplacementRate', ['ANM','AnmID','ReplacementRate','fraction']],
  ['Animal.BeddingSupplied', ['ANM','AnmID','BeddingSupplied','kg/head/day']],
  ['Fertilizer.AmountFertilizer', ['FRT','FrtID','Amount','kg']],
  ['HouseholdMember.OffFarmLaborInput', ['HMR','HmrID','OffFarmLaborInput','h/year']],
  ['Economics.HiredRegularLabor', ['ECN','EcnID','HiredRegularLabor','h/year']],
  ['CropProduct.FractionNonGrazPeriod', ['PRD','PrdID','FractionNonGrazPeriod','fraction']],
  ...['ToAnimals','ToBedding','ToHomeUse','ToSoil','ToEnergyProduction'].map(k=>
    ['CropProduct.'+k,['PRD','PrdID',k,'kg DM']])
]);
const positive=v=>Number.isSafeInteger(v)&&v>0;
const finite=Number.isFinite;
export function requireDecision(ok,code){
  if(!ok)throw Object.assign(new Error(code),{code});
}
const check=requireDecision;
function consistent(value,unit){
  return finite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER&&
    (unit!=='fraction'||value<=1)&&(unit!=='head'||Number.isSafeInteger(value));
}

export function inspectDecisionSpace(document){
  check(validateDocument(document).length===0&&positive(document.farmId),'invalid-input');
  const variables=document.optimization?.variables;
  check(Array.isArray(variables)&&variables.length<=5000,'invalid-variables');
  const ids=new Set(),targets=new Set();
  const rows=variables.map(v=>{
    check(positive(v?.DvrID)&&!ids.has(v.DvrID),'ambiguous-decision');
    ids.add(v.DvrID);
    check(v.CasID===document.farmId&&positive(v.ObjID),'different-case');
    check(typeof v.EntityType==='string'&&typeof v.Variable==='string','unknown-pointer');
    const pointer=v.EntityType+'.'+v.Variable,slot=slots.get(pointer);
    check(slot&&pointer.split('.').length===2,'unknown-pointer');
    const [table,pk,field,baseUnit]=slot;
    const tag=table+':'+v.ObjID+':'+field;
    check(!targets.has(tag),'duplicate-target');targets.add(tag);
    const position=document.tables[table]?.findIndex(r=>r[pk]===v.ObjID);
    check(position>=0,'missing-target');
    const row=document.tables[table][position];
    if(baseUnit==='kg DM')check(typeof row.FullSelfSupply==='boolean','unspecified-allocation');
    const unit=baseUnit==='kg DM'&&row.FullSelfSupply?'relative-weight':baseUnit;
    check(consistent(row[field],unit),'invalid-input-value');
    check(consistent(v.Minimum,unit)&&consistent(v.Maximum,unit)&&v.Minimum<=v.Maximum,'invalid-limits');
    check(typeof v.ExactUse==='boolean','unknown-exact-mode');
    if(unit==='head')check(Array.isArray(document.tables.ARR),'missing-herd-links');
    const dependent=unit==='head'&&document.tables.ARR.some(link=>link.RepID===v.ObjID);
    const blocked=v.ExactUse?'unsupported-exact-mode':dependent?'derived-herd-size':null;
    return {id:v.DvrID,pointer,table,pk,position,field,objectId:v.ObjID,unit,original:row[field],
      minimum:v.Minimum,maximum:v.Maximum,blocked};
  });
  return {farmId:document.farmId,rows,wholeFarmFeasibility:'not-assessed',searchEligible:false};
}

/** Requests are sparse input edits, not a claim that a candidate meets any constraints. */
export async function projectDecisionInputs(document,request){
  const d=structuredClone(document),q=structuredClone(request);
  check(q?.farmId===d.farmId&&q.inputDigest===await digest(d),'stale-input');
  const {rows}=inspectDecisionSpace(d);
  check(Array.isArray(q.changes)&&q.changes.length>0&&q.changes.length<=rows.length,'invalid-changes');
  const allowed=new Map(rows.map(r=>[r.id,r])),seen=new Set();
  for(const edit of q.changes){
    const slot=allowed.get(edit?.id);
    check(slot&&!seen.has(edit.id),'unknown-or-duplicate-decision');
    seen.add(edit.id);
    check(!slot.blocked,slot.blocked);
    check(slot.unit===edit.unit&&consistent(edit.value,slot.unit)&&edit.value>=slot.minimum&&edit.value<=slot.maximum,
      'invalid-decision-value');
    d.tables[slot.table][slot.position][slot.field]=edit.value;
  }
  check(!validateDocument(d).length,'invalid-edited-input');
  return {document:d,sourceInputDigest:q.inputDigest,editedInputDigest:await digest(d),farmId:d.farmId,
    wholeFarmFeasibility:'not-assessed',searchEligible:false};
}

/** A row can carry both roles. A stale Original column is never a measurement. */
export function activeIndicators(document){
  const source=document.optimization?.indicators;
  check(Array.isArray(source)&&source.length<=5000,'invalid-indicators');
  const ids=new Set(),names=new Set(),active=[];
  for(const row of source){
    check(row&&typeof row.Objective==='boolean'&&typeof row.Constrain==='boolean','invalid-role');
    if(!row.Objective&&!row.Constrain)continue;
    check(positive(row.OuvID)&&!ids.has(row.OuvID),'ambiguous-indicator');
    check(row.CasID===document.farmId,'different-case');
    const parts=[row.EntityType,row.ObjName,row.Variable];
    check(parts.every(k=>typeof k==='string'&&k.length>0&&k.length<=1024&&k.trim()===k&&!k.includes(':')),'invalid-pointer');
    const key=parts.join(':');
    check(!names.has(key),'ambiguous-indicator');
    ids.add(row.OuvID);names.add(key);
    if(row.Constrain)check(finite(row.Minimum)&&finite(row.Maximum)&&row.Minimum<=row.Maximum,'invalid-limits');
    if(row.Objective)check(row.Direction===1||row.Direction===-1,'invalid-direction');
    active.push({id:row.OuvID,key,entity:row.EntityType,name:row.ObjName,variable:row.Variable,
      objective:row.Objective,constraint:row.Constrain,direction:row.Objective?(row.Direction===1?'max':'min'):null,
      minimum:row.Constrain?row.Minimum:null,maximum:row.Constrain?row.Maximum:null});
  }
  return active;
}
