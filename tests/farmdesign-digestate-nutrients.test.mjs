import test from 'node:test';
import assert from 'node:assert/strict';
import {soilDemo} from '../farmdesign-nutrients/demo.mjs';
import {specification,calculateComponent} from '../farmdesign-nutrients/bridge.js';

function preview(edit=()=>{}){
 const d=soilDemo();
 edit(d.tables);
 const claims=Object.fromEntries(specification('soilLosses',d).fields.map(f=>[f.key,f.number?'2.5':'confirmed']));
 const before=structuredClone({d,claims});
 const r=calculateComponent('soilLosses',d,claims);
 assert.deepEqual({d,claims},before);
 assert.equal(r.rows.length,16);
 assert.deepEqual(r.groups.map(g=>g.traces.length),[5,3,3]);
 return r;
}
const trace=(r,e,k)=>r.groups.find(g=>g.element===e).traces.find(t=>t.key===k).items;
function read(r,e,section,name){
 const cells=trace(r,e,section).filter(item=>item.label[1]===name);
 assert.equal(cells.length,1,name);
 const [c]=cells;
 assert.equal(c.unit,'kg '+e+'/year');assert.equal(c.state,'finite');
 return c.value;
}
function verify(r,n,p,k,mineral){
 for(const [e,zh,x] of [['N','氮',n],['P','磷',p],['K','钾',k]]){
  const sources=trace(r,e,'manure');
  assert.equal(sources.length,4);assert(sources.some(c=>c.label[0]==='施用前消化液总'+zh));
  assert(!sources.some(c=>c.label[1]==='Crop inputs to digestion'));
  near(read(r,e,'manure','Total digestate '+e+' before application'),x);
 }
 near(read(r,'N','signed','Digestate mineral N term'),mineral);
 near(read(r,'N','signed','Digestate organic N term'),n-mineral);
 assert(r.notes.some(([zh,en])=>zh.includes('带符号')&&en.includes('crop-only pathway')));
}
const near=(x,y)=>assert(Number.isFinite(x)&&Math.abs(x-y)<1e-10,JSON.stringify([x,y]));
const baseline=(.27-12*.92*.45*.35/12)/.65;

test('total digestate N, P and K reuse the incoming crop mass before field losses, not new flows',()=>{
 const r=preview();
 verify(r,.27,.036,.06,baseline);
 // Crop mineralization uses incoming C, not degraded C; no extra digestion correction.
 const differentRate=preview(t=>{t.PRD[0].DegradationRateEP=.73;});
 verify(differentRate,.27,.036,.06,baseline);
 const noInput=preview(t=>{t.PRD[0].ToEnergyProduction=0;});
 verify(noInput,0,0,0,0);
});
test('organic N is a residual under the signed accounting convention, including N-poor material',()=>{
 const r=preview(t=>{t.PRD.push({...t.PRD[0],PrdID:2,ToAnimals:0,ToBedding:0,ToSoil:0,
    ToEnergyProduction:60,NContent:.05,FreshYield:150});});
 const mineral=(.30-72*.92*.45*.35/12)/.65;
 assert(mineral<0);
 verify(r,.30,.216,.36,mineral);
 assert(read(r,'N','signed','Digestate organic N term')>.30);
});
test('raw kg and proportional allocations yield distinct incoming nutrient amounts',()=>{
 const r=preview(t=>{t.PRD[0].FullSelfSupply=true;t.PRD[0].ToHomeUse=21;});
 const kg=12*(2*500*.25)/(40+20+32+12+21);
 verify(r,kg*.0225,kg*.003,kg*.005,kg*(.0225-.92*.45*.35/12)/.65);
});
test('unsupported digester terms keep original crop-input labels and do not yield an organic nitrogen estimate',()=>{
 for(const edit of [
  t=>{t.FRM[0].BioEnergyMicrobialEff=.31;},t=>{t.FRM[0].BioEnergyMicrobialCtoN=null;},
  t=>{t.FRM[0].NLossDigestionEP=.013;},t=>{t.FRM[0].NLossDigestateAppl=null;},
  t=>{t.PRD[0].DegradationRateEP=null;},
  t=>{t.PRD[0].ToEnergyProduction=0;t.FRM[0].BioEnergyMicrobialEff=null;}
 ]){
  const r=preview(edit);
  for(const e of 'NPK'){
   const cells=trace(r,e,'manure');
   assert(cells.some(c=>c.label[1]==='Crop inputs to digestion'));
   assert(!cells.some(c=>c.label[1].startsWith('Total digestate ')));
  }
  assert(!trace(r,'N','signed').some(c=>c.label[1]==='Digestate organic N term'));
  assert(!r.notes.some(([zh,en])=>en.includes('crop-only pathway')));
 }
});
test('withheld fertilizer terms do not silently become zero or erase independently traced digestate',()=>{
 const r=preview(t=>{t.FRT[0].DMContent=0;});
 verify(r,.27,.036,.06,baseline);
 assert(r.rows.find(x=>x.id==='loss-OwnManure.N').cells.every(c=>c.value===null));
 assert(r.rows.find(x=>x.id==='loss-SoilLosses.N').cells.every(c=>c.value===null));
});
