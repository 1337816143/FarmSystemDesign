/**
 * Annual component estimates, independent of the restricted soil-study profile.
 * These are not whole-farm balances or an implementation of current GHG rules.
 * Sources and limits: docs/FARMDESIGN_SOIL_COMPONENTS.md.
 */
export const SOIL_COMPONENTS_VERSION = '0.1.0';
const source = 'FARMDESIGN_SOIL_COMPONENTS: Groot et al. (2012), 4.21.0 manual, 4.21.5.0 metadata';
const valid = x => Number.isFinite(x) && x >= 0;
const positive = x => valid(x) && x > 0;
const percent = x => valid(x) && x <= 100 ? x / 100 : null;
const fraction = x => valid(x) && x <= 1 ? x : null;
const mass = (...xs) => {
  if (!xs.every(valid)) return null;
  const n = xs.reduce((a,b)=>a*b,1);
  return valid(n) ? n : null;
};
const rate = (n,a) => valid(n) && positive(a) && valid(n/a) ? n/a : null;

// RCR is the annual area ledger, including areas without PRD rows.
function areas(doc, expectedAreaHa) {
  const t=doc?.tables, fail={area:null, issue:'invalid-farm-or-area-ledger'};
  if (!Number.isSafeInteger(doc?.farmId) || doc.farmId <= 0 || !t) return fail;
  const maps={};
  for (const [table,id] of [['ROT','RotID'],['CRP','CrpID'],['RCR','RcrID']]) {
    const rows=t[table], map=maps[table]=new Map();
    if (!Array.isArray(rows) || !rows.length || rows.length>5000) return fail;
    for (const r of rows) {
      if (!r || Array.isArray(r) || !Number.isSafeInteger(r[id]) || map.has(r[id]) ||
          (Object.hasOwn(r,'FrmID') && r.FrmID!==doc.farmId)) return fail;
      map.set(r[id],r);
    }
  }
  const cropAreas=new Map();
  let area=0;
  for (const {RotID,CrpID,Area} of maps.RCR.values()) {
    if (!maps.ROT.has(RotID) || !maps.CRP.has(CrpID) || !valid(Area)) return fail;
    if (Area>0) cropAreas.set(CrpID,(cropAreas.get(CrpID)??0)+Area);
    area+=Area;
  }
  if (!positive(area)) return fail;
  if (expectedAreaHa!==undefined && (!positive(expectedAreaHa) ||
      Math.abs(area-expectedAreaHa) > 1e-10*Math.max(area,expectedAreaHa)))
    return {area:null,issue:'whole-farm-area-mismatch'};
  function cropTotal(key) {
    let result=0;
    for (const [id,a] of cropAreas) {
      const n=mass(a,maps.CRP.get(id)[key]);
      if (n===null || !Number.isFinite(result+=n)) return null;
    }
    return result;
  }
  const single=rows=>Array.isArray(rows) && rows.length===1 &&
    rows[0]?.FrmID===doc.farmId ? rows[0] : {};
  return {area,cropTotal,env:single(t.ENV),farm:single(t.FRM)};
}

function report(name,scope,context,values,units,trace,issues) {
  const out={}, metrics=[];
  function add(key,unit,value,issue) {
    out[key]=value;
    metrics.push({key:name+'.'+key,unit,value,status:value===null?'unavailable':'finite',
      reason:value===null ? context.issue??issue??'arithmetic-out-of-bounds' : null});
  }
  for (const [key,value] of Object.entries(values)) {
    add(key,units[key]+'/year',value,issues[key]);
    add(key+'PerHa',units[key]+'/ha/year',rate(value,context.area),issues[key]);
  }
  return {engineVersion:SOIL_COMPONENTS_VERSION,native:false,scope,source,areaHa:context.area,
    trace,modules:{[name]:out},metrics};
}

export function evaluateSoilOMComponents(document,expectedAreaHa) {
  const c=areas(document,expectedAreaHa);
  const {TextureFactor:u,MoistPeriodPf35:w,MeanTemperature:t,ActiveOM,OmDegradationRate,
    BulkDensity,SoilDepth}=c.env??{};
  // Local plausibility guard for Celsius, not a native calibration claim.
  const g=positive(u) && Number.isInteger(w) && w>=1 && w<=365 &&
    Number.isFinite(t) && t>=-90 && t<=60 ? mass(u,w/365,2**((t-9.5)/10)) : null;
  const correction=positive(g) ? g : null;
  const baseEOM=c.cropTotal?.('EffOrganicMatter')??null;
  const activeStock=positive(SoilDepth) && positive(BulkDensity) ?
    mass(c.area,10000,SoilDepth,BulkDensity,percent(ActiveOM)) : null;
  const values={CropResidues:rate(baseEOM,correction),
    SomBreakdown:mass(activeStock,percent(OmDegradationRate),correction)};
  const badG=correction===null?'invalid-texture-wet-period-or-temperature':null;
  const issues={
    CropResidues:badG??(baseEOM===null?'invalid-crop-EOM':null),
    SomBreakdown:badG??(activeStock===null?'invalid-depth-density-or-active-OM':
      percent(OmDegradationRate)===null?'invalid-degradation-rate':null)
  };
  return report('SoilOMComponents','root-stubble-EOM-and-existing-SOM-decay-only',c,values,
    {CropResidues:'kg OM',SomBreakdown:'kg OM'},
    {correctionG:correction,baseEOMkgPerYear:baseEOM,activeStockKgOM:activeStock},issues);
}

export function evaluateNitrogenEmissions(document,expectedAreaHa) {
  const c=areas(document,expectedAreaHa), values={}, units={}, issues={};
  const gross={Fixation:c.cropTotal?.('NFixation')??null,Deposition:mass(c.area,c.env?.NDeposition)};
  const trace={kgN2OPerKgN2ON:44/28,historicalGWP_N2O:310};
  for (const [path,n] of Object.entries(gross)) {
    const ef=fraction(c.farm?.[path+'_N2O_EF']);
    const gas=mass(n,ef,trace.kgN2OPerKgN2ON);
    trace[path+'EF']=ef;
    const missing=n===null?'missing-or-invalid-'+path+'-N':null;
    issues[path+'N']=missing;
    issues[path+'NetN']=issues[path+'N2O']=issues[path+'CO2eq']=
      missing??(ef===null?'missing-or-invalid-'+path+'-EF':null);
    values[path+'N']=n;                       // gross N, before emissions
    values[path+'NetN']=mass(n,ef===null?null:1-ef);
    values[path+'N2O']=gas;
    values[path+'CO2eq']=mass(gas,trace.historicalGWP_N2O);
    units[path+'N']=units[path+'NetN']='kg N';
    units[path+'N2O']='kg N₂O';
    units[path+'CO2eq']='kg CO₂eq';
  }
  return report('NitrogenEmissions','symbiotic-fixation-and-deposition-only',c,values,units,trace,issues);
}
