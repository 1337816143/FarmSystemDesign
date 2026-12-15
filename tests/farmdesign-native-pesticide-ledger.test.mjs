import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluatePesticideLedger as run} from '../src/farmdesign/native-pesticide-ledger.js';
function data(){
  return {schema:'FarmSystemDesign.FarmDESIGN.NativeTables',schemaVersion:1,farmId:11,tables:{
    ROT:[{RotID:31}],RCR:[{RcrID:41,RotID:31,Area:1},{RcrID:42,RotID:31,Area:2}],
    ECN:[{FrmID:11,Currenc:'USD'}],CPR:[],
    PST:[{FrmID:11,PstID:51,Amount:30,Price:4,ActiveIngredients:40},
      {FrmID:11,PstID:52,Amount:20,Price:5,ActiveIngredients:90}]}};
}
function claim(){
  return {referenceVersion:'4.21.7.0',emptyCPRConfirmed:true,sourceCurrency:'USD',
    units:[{pstId:51,quantity:'kg',concentration:'g/kg',price:'currency/kg'},
      {pstId:52,quantity:'L',concentration:'g/L',price:'currency/L'}]};
}
const values=r=>Object.fromEntries(r.metrics.map(x=>[x.key.split('.')[1],x.value]));
test('confirmed kg and L ledgers do not mix product quantities; ingredient masses and costs sum',()=>{
  const d=data(), before=structuredClone(d),r=run(d,claim()),v=values(r);
  assert.deepEqual(d,before);
  assert.deepEqual(v,{ProductKg:30,ProductL:20,ActiveIngredientKg:3,ActiveIngredientKgPerHa:1,PesticideCost:220});
  assert.deepEqual(r.products.map(x=>x.activeIngredientKg),[1.2,1.8]);
  assert.equal(r.native,false);assert.equal(r.status,'calculated');
});
test('per-tonne pricing is not interpreted as browser branch price per kg',()=>{
  const u=claim();u.units[0].price='currency/tonne';const r=run(data(),u);
  assert.equal(values(r).PesticideCost,null);assert.equal(values(r).ActiveIngredientKg,3);
  assert.equal(r.products[1].sourceCurrencyCost,100);
});
test('unit-rate mismatch cannot invent active ingredient output or silently treat all products as kg',()=>{
  const u=claim();u.units[0].concentration='g/L';
  assert.equal(values(run(data(),u)).ActiveIngredientKg,null);
  u.units.shift();const v=values(run(data(),u));
  assert.deepEqual(v,{ProductKg:null,ProductL:null,ActiveIngredientKg:null,ActiveIngredientKgPerHa:null,PesticideCost:null});
});
test('allocation ledger, missing coverage and falsely asserting original reference all fail closed',()=>{
  const d=data(),u=claim();d.tables.CPR=[{ApplicationRate:0}];
  assert.equal(run(d,u).reason,'crop-level-allocation-unverified');
  d.tables.CPR=[];u.emptyCPRConfirmed=false;
  assert.equal(run(d,u).reason,'allocation-coverage-not-confirmed');
  u.referenceVersion='5.x';
  assert.equal(run(d,u).reason,'unconfirmed-reference-structure');
});
test('declared empty ledgers can produce zero, whereas missing files cannot',()=>{
  const d=data(),u=claim();d.tables.PST=[];u.units=[];
  assert.equal(run(d,u).reason,'empty-pesticide-ledger-not-confirmed');
  u.emptyPSTConfirmed=true;
  assert.deepEqual(values(run(d,u)),{ProductKg:0,ProductL:0,ActiveIngredientKg:0,ActiveIngredientKgPerHa:0,PesticideCost:0});
  delete d.tables.PST;assert.equal(run(d,u).reason,'missing-pesticide-ledger');
});
test('reported zero quantities do not fabricate missing positive inputs',()=>{
  const d=data(),u=claim();d.tables.PST[0].Amount=0;d.tables.PST[0].Price=null;d.tables.PST[0].ActiveIngredients=null;u.units.shift();
  assert.deepEqual(values(run(d,u)),{ProductKg:0,ProductL:20,ActiveIngredientKg:1.8,ActiveIngredientKgPerHa:.6,PesticideCost:100});
});
test('ambiguous source currency or area withholds only the dependent results',()=>{
  const d=data(),u=claim();u.sourceCurrency='EUR';d.tables.RCR[1].RcrID=41;
  const r=run(d,u),v=values(r);
  assert.equal(r.status,'partial');assert.equal(v.PesticideCost,null);assert.equal(v.ActiveIngredientKgPerHa,null);
  assert.equal(v.ActiveIngredientKg,3);
});
test('unknown, foreign, or duplicated identities do not authorize ledger calculations',()=>{
  const d=data(),u=claim();u.units[1].pstId=51;
  assert.equal(run(d,u).reason,'wrong-or-duplicate-unit-declaration');
  d.tables.PST[0].FrmID=99;assert.equal(run(d,claim()).reason,'wrong-or-duplicate-pesticide-identity');
});
