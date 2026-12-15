// Pure helpers shared by the browser UI and its reproducibility checks.
import {canonical,clone,digest,validateDocument} from './document.js';
import {evaluateAccounting} from './accounting.js';
import {checkBaselineAreas,areaVariables,SUPPORTED_METRICS} from './browser-optimizer.js';

export const BROWSER_RUN='FarmSystemDesign.FarmDESIGN.BrowserRun';
export const BROWSER_STORAGE='farmsystem-farmdesign-browser-v1';
export const acceptedMetric = m => m?.status==='finite' && Number.isFinite(m.value);
export const searchMetric = m => acceptedMetric(m) && [...SUPPORTED_METRICS].includes(m.key);
export const measured = (result,key) => result.metrics.find(m=>m.key===key);
export function browserMode(location=globalThis.location) {
  const local=['localhost','127.0.0.1','[::1]','::1'].includes(location?.hostname);
  return !local || new URLSearchParams(location?.search).get('fd')==='browser';
}

export function ensureDocument(doc) {
  const errors=validateDocument(doc);
  if(errors.length) throw Error(errors.slice(0,6).join('\n'));
  if(doc.optimization && (!Array.isArray(doc.optimization.variables) || !Array.isArray(doc.optimization.indicators))) {
    throw Error('Invalid optimization variables or indicators');
  }
  return doc;
}

export function recalculate(doc) {
  ensureDocument(doc);
  const result=evaluateAccounting(doc);
  if(!result?.engine || !result.engineVersion || !Array.isArray(result.metrics) ||
      result.metrics.some(m=>!m?.key || (m.status==='finite'?!Number.isFinite(m.value):m.value!==null)) ||
      new Set(result.metrics.map(m=>m.key)).size!==result.metrics.length) throw Error('Invalid accounting response');
  return result;
}

export function planSettings(doc,result) {
  const available=result.metrics.filter(searchMetric);
  const preferred=['EconResults.CropProductionValue','Labour.TotalRequired','Areas.Shannon','EconResults.CropOperatingCosts'];
  const ranked=[...new Set([...preferred,...available.map(m=>m.key)])].filter(key=>available.some(m=>m.key===key));
  // These are editable exploratory objectives, never substituted for the author settings.
  const objectives=ranked.slice(0,2).map(key=>({key,direction:/Required|Costs|Use|Emission/.test(key)?'min':'max'}));
  const variables=areaVariables(doc);
  const first=variables.find(v=>variables.filter(o=>o.rotId===v.rotId).length>=2)?.rotId;
  return {areaRules:doc.optimization?checkBaselineAreas(doc):[],rotation:first??variables[0]?.rotId,variables:variables.map(v=>({...v,active:v.rotId===first,sourceMin:v.min,sourceMax:v.max})),objectives,
          constraints:['Labour.HouseholdLeisureTime','Labour.RegularSurplus','Labour.CasualSurplus']
            .filter(key=>available.some(m=>m.key===key)).map(key=>({key,min:0,max:null})),
          population:12,generations:5,F:.15,CR:.85,seed:1701};
}

export function toOptions(settings,result) {
  const {population,generations,F,CR,seed,objectives,constraints}=settings;
  if(!Number.isInteger(population)||population<4||population>40||
     !Number.isInteger(generations)||generations<1||generations>40||
     !Number.isFinite(F)||F<0||F>2||!Number.isFinite(CR)||CR<0||CR>1||
     !Number.isInteger(seed)||seed<0||seed>0xffffffff) throw Error('PARAMETER');
  for(const area of settings.areaRules||[]){
    if(area.withinRange==null)throw Error('AREA_SCOPE_UNKNOWN: '+String(area.scope));
    if(!area.withinRange)throw Error('INITIAL_AREA_CONSTRAINT: '+area.scope+' '+Number(area.value.toPrecision(12))+' ha ['+area.min+', '+area.max+']');
  }
  const selected=settings.variables.filter(v=>v.active);
  if(selected.length<2 || new Set(selected.map(v=>v.rotId)).size!==1) throw Error('AREA_GROUP');
  const variables=selected.map(v=>{
    if(![v.min,v.max,v.value].every(Number.isFinite)||v.min<0||v.min<v.sourceMin||v.max>v.sourceMax||v.min>=v.max||v.min>v.value||v.max<v.value)
      throw Error('AREA_BOUNDS: '+v.name);
    return {table:'RCR',row:v.row,field:'Area',min:v.min,max:v.max,rcrId:v.rcrId,rotId:v.rotId,value:v.value};
  });
  if(!objectives.length || new Set(objectives.map(o=>o.key)).size!==objectives.length) throw Error('OBJECTIVES');
  if(new Set(constraints.map(c=>c.key)).size!==constraints.length) throw Error('CONSTRAINTS');
  for(const rule of [...objectives,...constraints]) {
    if(!searchMetric(measured(result,rule.key))) throw Error('METRIC: '+rule.key);
  }
  const cleaned=constraints.map(({key,min,max})=>{
    const value=measured(result,key).value;
    if((min==null&&max==null)||(min!=null&&!Number.isFinite(min))||(max!=null&&!Number.isFinite(max))||
        (min!=null&&max!=null&&min>max)) throw Error('BOUNDS: '+key);
    if((min!=null&&min>value)||(max!=null&&max<value)) throw Error('INITIAL_CONSTRAINT: '+key);
    return {key,...min!=null?{min}:{},...max!=null?{max}:{}};
  });
  return clone({population,generations,F,CR,seed,objectives,constraints:cleaned,variables});
}

const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
export function inspectCandidate(baseline,options,candidate) {
  const doc=clone(baseline), {variables,objectives,constraints}=options;
  const values=candidate.values;
  if(!Array.isArray(values)||values.length!==variables.length) throw Error('CANDIDATE_SIZE');
  let before=0,after=0;
  variables.forEach(({table,row,field,min,max},i)=>{
    const value=values[i];
    if(table!=='RCR'||field!=='Area'||!Number.isFinite(value)||value<min-1e-9||value>max+1e-9)
      throw Error('CANDIDATE_AREA');
    before+=doc.tables.RCR[row].Area; after+=value;
    doc.tables.RCR[row].Area=value;
  });
  if(!near(before,after)) throw Error('CANDIDATE_BALANCE');
  const result=recalculate(doc);
  for(const {key} of objectives) {
    const m=measured(result,key);
    if(!acceptedMetric(m)||!near(m.value,candidate.scores?.[key])) throw Error('CANDIDATE_SCORE: '+key);
  }
  for(const {key,min,max} of constraints) {
    const m=measured(result,key);
    if(!acceptedMetric(m)||(min!=null&&m.value<min-1e-9)||(max!=null&&m.value>max+1e-9)) throw Error('CANDIDATE_CONSTRAINT: '+key);
  }
  return {document:doc,result};
}

export function sameAsAuthor(doc,catalog) {
  const original=catalog.cases.find(c=>c.farmId===doc.farmId);
  return !!original && canonical(doc)===canonical(original);
}
export async function snapshot(doc,result,search=null) {
  const copy=clone(doc),values=clone(result);
  const run={
    schema:BROWSER_RUN, schemaVersion:1, savedAt:new Date().toISOString(),
    document:copy,result:values,
    implementation:{engine:values.engine,version:values.engineVersion,type:'independent-browser',
      nativeExecuted:false,originalParity:'not-verified',scope:'partial-accounting'},
    search:search?clone(search):null
  };
  return {...run,contentDigest:await digest(run)};
}
export async function importedDocument(raw) {
  if(raw?.schema===BROWSER_RUN) {
    const {contentDigest,...payload}=raw;
    if(raw.schemaVersion!==1||await digest(payload)!==contentDigest) throw Error('DIGEST');
    return ensureDocument(raw.document);
  }
  if(raw?.schema==='FarmSystemDesign.FarmDESIGN.Run') {
    if(await digest(raw.document)!==raw.inputDigest||await digest(raw.result)!==raw.resultDigest) throw Error('DIGEST');
    return ensureDocument(raw.document);
  }
  return ensureDocument(raw);
}
