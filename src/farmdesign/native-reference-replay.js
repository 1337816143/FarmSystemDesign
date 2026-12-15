/** Offline paired-output audit. This reads bytes already supplied to it; no remote resources. */
import {digest,parseDocument} from './document.js';
import {reviewNativeLand} from './native-land-review.js';
import {activeIndicators,requireDecision as check} from './native-decision-contract.js';

const version='4.21.7.0',hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/i.test(v);
const same=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-8+Math.abs(b)*1e-12;
function read(bytes,limit){
  check(bytes instanceof Uint8Array&&bytes.byteLength>0&&bytes.byteLength<=limit,'invalid-archive-size');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
async function rawDigest(bytes){
  const h=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(h)].map(v=>v.toString(16).padStart(2,'0')).join('');
}
function unique(items,key){
  const matched=items.filter(item=>item?.key===key);
  check(matched.length===1,'missing-or-duplicate-reference');
  return matched[0];
}
export async function auditOriginalPair(inputBytes,resultBytes){
  const bytes=new Uint8Array(inputBytes),outputs=new Uint8Array(resultBytes);
  const d=parseDocument(read(bytes,8*1024*1024)),r=JSON.parse(read(outputs,32*1024*1024));
  const p=d.provenance,i=r?.identity,h=i?.hashes;
  check(r?.native===true&&d.farmId===r.farmId&&p?.version===version&&i?.version===version&&
    r.engineVersion===version&&d.runtimeOptions?.networkMetrics==='None'&&
    r.runtimeOptions?.networkMetrics==='None','invalid-original-version');
  const rawInputDigest=await rawDigest(bytes);
  check(rawInputDigest===r.inputDigest,'original-input-hash');
  check(hash(p.archiveSHA256)&&p.archiveSHA256===i.archiveSHA256&&
    hash(p.farmDBSHA256)&&p.farmDBSHA256===h?.['Input/FarmDB.mdb']&&
    hash(p.heuristicsDBSHA256)&&p.heuristicsDBSHA256===h?.['Input/de.mdb']&&
    ['Bin/DAL.dll','Bin/DE.dll','Bin/ParetoDE.dll','Bin/FarmDESIGN.exe'].every(k=>hash(h[k])),'invalid-original-identity');
  check(Array.isArray(r.metrics)&&Array.isArray(r.constraints)&&r.metrics.length<=50000&&r.constraints.length<=5000,
    'invalid-reference-tables');
  const reviewed=reviewNativeLand(d),landById=new Map(reviewed.rows.map(x=>[d.optimization.indicators[x.index].OuvID,x]));
  const indicators=activeIndicators(d);
  const rows=indicators.map(row=>{
    const m=unique(r.metrics,row.key),c=unique(r.constraints,row.key);
    check(m.native===true&&m.status==='finite'&&c.status==='finite'&&same(m.value,c.value)&&c.enabled===row.constraint,
      'reference-value-conflict');
    if(row.constraint)check(c.minimum===row.minimum&&c.maximum===row.maximum,'reference-bound-conflict');
    const land=landById.get(row.id),independent=!!land?.scope;
    if(independent)check(same(land.value,m.value)&&(land.unit==='ratio'?'fraction':land.unit)===m.unit,
      'land-reference-conflict');
    const original=d.optimization.indicators.find(v=>v.OuvID===row.id)?.Original;
    return {...row,referenceValue:m.value,unit:m.unit??null,originalMatches:same(original,m.value),
      evidence:independent?'land-recomputed':'reference-internal-only'};
  });
  return {farmId:d.farmId,version,rawInputDigest,rawOutputDigest:await rawDigest(outputs),
    sourceInputDigest:await digest(d),archiveIdentity:i.archiveSHA256,rows,
    nativeParity:false,searchEligible:false,wholeFarmFeasibility:'not-assessed'};
}
