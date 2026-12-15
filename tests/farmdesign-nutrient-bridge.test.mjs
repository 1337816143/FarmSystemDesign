import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';
import {input} from '../farmdesign-nutrients/demo.mjs';
const F={purchases:'confirmed','row-0':'confirmed','row-1':'confirmed',area:'2.5'};
const S={cover:'confirmed',om:'confirmed',n:'confirmed',ef:'confirmed',area:'2.5'};
const val=(r,k,i=0)=>r.rows.find(x=>x.id===k).cells[i].value;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10);
test('purchase vs application are independent; all masses and area rates match hand calculation',()=>{
 const d=input(),copy=structuredClone(d),r=calculateComponent('imports',d,F);
 for(const [k,n] of Object.entries({ImportedKg:200,ImportedDM:80,N:7,P:3.4,K:1.2,OM:16})){
  near(val(r,'import-'+k),n);near(val(r,'import-'+k,1),n/2.5);
 }
 assert.deepEqual(d,copy);d.tables.CFR[0].Amount=8e8;assert.deepEqual(calculateComponent('imports',d,F),r);
});
test('area not audited or mismatched withholds only per-ha quantities',()=>{
 for(const area of ['',0,'0','3','junk']){
  const r=calculateComponent('imports',input(),{...F,area});
  near(val(r,'import-N'),7);assert.equal(val(r,'import-N',1),null);
 }
});
test('wet positive purchase with DM recorded zero withholds composition, not product weight',()=>{
 const d=input();d.tables.FRT[0].DMContent=0;
 const r=calculateComponent('imports',d,F);
 assert.equal(val(r,'purchase-1'),120);assert.equal(val(r,'purchase-1',1),null);
 assert.equal(val(r,'import-ImportedKg'),200);assert.equal(val(r,'import-N'),null);
 d.tables.FRT=[];assert.equal(val(calculateComponent('imports',d,F),'import-N'),null);
 delete d.tables.FRT;assert.equal(val(calculateComponent('imports',d,F),'import-N'),null);
});
test('metadata cannot declare units or scope on behalf of the user',()=>{
 const d=input();d.provenance.claims=F;
 assert.throws(()=>calculateComponent('imports',d,{}),{code:'confirmation'});
 assert.throws(()=>calculateComponent('imports',d,{...F,'row-0':''}),{code:'confirmation'});
});
test('exact separate soil and N figures; no total, no duplicate deposition, and no dependence on FRT',()=>{
 const d=input(),copy=structuredClone(d),r=calculateComponent('soil',d,S);
 for(const [k,n] of Object.entries({CropResidues:400,SomBreakdown:2000,FixationN:60,DepositionN:15,FixationN2O:3.3,DepositionN2O:1.1,DepositionCO2eq:341}))near(val(r,k),n);
 assert.equal(r.rows.filter(x=>x.id==='DepositionN2O').length,1);assert.equal(r.rows.length,10);
 assert.ok(!r.rows.some(x=>/total|balance/i.test(x.id)));assert.deepEqual(d,copy);
 d.tables.FRT[0].Amount=1e6;assert.deepEqual(calculateComponent('soil',d,S),r);
});
test('setup gates OM, gross N and factor-derived values independently',()=>{
 const r=calculateComponent('soil',input(),{...S,ef:'',om:''});
 assert.equal(val(r,'SomBreakdown'),null);near(val(r,'DepositionN'),15);
 for(const k of ['FixationNetN','DepositionNetN','FixationN2O','DepositionN2O','FixationCO2eq','DepositionCO2eq'])assert.equal(val(r,k),null);
 const n=calculateComponent('soil',input(),{...S,n:''});
 near(val(n,'CropResidues'),400);assert.equal(val(n,'DepositionN'),null);
});
test('older edition and invalid area fail closed; no overclaimed full emissions path',()=>{
 const d=input();d.provenance.version='4.21.5.0';
 assert.equal(specification('soil',d).blocked,'version');
 assert.throws(()=>calculateComponent('soil',d,S),{code:'version'});
 assert.throws(()=>calculateComponent('soil',input(),{...S,area:'0'}),{code:'area'});
 assert.ok(calculateComponent('soil',input(),{...S,area:'3'}).rows.flatMap(r=>r.cells).every(c=>c.value===null));
 assert.throws(()=>calculateComponent('all-emissions',input(),S),{code:'scope'});
});

test('bedding needs new confirmation, handles expected units and area without mixing flows',()=>{
 const d=input();
 const c={'bedding-ledger':'confirmed','bedding-units':'confirmed','bedding-crop-2':'confirmed',area:'2.5'};
 assert.throws(()=>calculateComponent('bedding',d,{...c,'bedding-crop-2':''}),{code:'confirmation'});
 assert.throws(()=>calculateComponent('bedding',d,{...c,area:'2'}),{code:'bedding-area'});
 const r=calculateComponent('bedding',d,c);
 assert.equal(r.rows.find(r=>r.id==='bedding-dm').cells[0].value,20);
 assert.equal(r.rows.find(r=>r.id==='feed-loss-dm').cells[0].value,2);
 assert.deepEqual(r.rows.find(r=>r.id==='bedding-total-DM').cells.map(v=>v.value),[22,8.8]);
 d.tables.PRD[0].FeedLoss=null;
 assert.throws(()=>calculateComponent('bedding',d,c),{code:'bedding-input'});
});
