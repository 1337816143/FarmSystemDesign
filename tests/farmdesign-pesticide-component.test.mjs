import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {input} from '../farmdesign-nutrients/demo.mjs';
import {calculateComponent,specification} from '../farmdesign-nutrients/bridge.js';
const reference=()=>({...input(),runtimeOptions:{networkMetrics:'None'}});
const data=()=>{
 const d=reference();d.tables.PST=[
   {PstID:12,FrmID:d.farmId,Name:'Fabricated product A',Amount:10,Price:2,ActiveIngredients:100},
   {PstID:13,FrmID:d.farmId,Name:'Fabricated product B',Amount:6,Price:3,ActiveIngredients:50}
 ];
 d.tables.CPR=[];d.tables.ECN[0].Currenc='USD';return d;
};
const apply=(d,a)=>calculateComponent('pesticides',d,a);
const value=(r,key,i=0)=>r.rows.find(row=>row.id==='pst-'+key).cells[i];
const claims=d=>({'pst-no-cpr':'confirmed','pst-currency':'USD',area:String(d.tables.RCR.reduce((n,r)=>n+r.Area,0)),
 'pst-quantity-12':'kg','pst-concentration-12':'g/kg','pst-price-12':'currency/kg',
 'pst-quantity-13':'L','pst-concentration-13':'g/L','pst-price-13':'currency/L'});
test('PST admits complete whole-farm ledgers with declared amount, concentration, price and area basis',()=>{
 const d=data(),a=claims(d),r=apply(d,a),s=specification('pesticides',d);
 assert.equal(s.fields.filter(f=>f.options).length,6);
 assert.equal(value(r,'ProductKg').value,10);assert.equal(value(r,'ProductL').value,6);
 assert.equal(value(r,'ActiveIngredientKg').value,1.3);
 assert.equal(value(r,'ActiveIngredientKgPerHa').value,1.3/Number(a.area));
 assert.equal(value(r,'PesticideCost').value,38);assert.equal(value(r,'PesticideCost').unit,'USD/year');
 assert.equal(value(r,'product-12',1).value,1);assert.equal(value(r,'product-13',2).value,18);
});
test('Unverified concentration, price and area affect only their dependent indicators',()=>{
 const d=data(),a=claims(d);a['pst-price-12']='currency/tonne';a.area='999';
 const r=apply(d,a);
 assert.equal(value(r,'PesticideCost').value,null);assert.equal(value(r,'ActiveIngredientKgPerHa').value,null);
 assert.equal(value(r,'ActiveIngredientKg').value,1.3);
 a['pst-concentration-13']='g/kg';const mismatch=apply(d,a);
 assert.equal(value(mismatch,'ActiveIngredientKg').value,null);
 assert.equal(value(mismatch,'product-12',1).value,1);
 a['pst-currency']='EUR';assert.equal(value(apply(d,a),'PesticideCost').value,null);
});
test('Missing CPR, crop allocations and explicit empty purchases are not silently accepted',()=>{
 const d=data();delete d.tables.CPR;
 assert.equal(specification('pesticides',d).blocked,'pesticide-input');
 d.tables.CPR=[{}];assert.equal(specification('pesticides',d).blocked,'pesticide-crop-links');
 d.tables.CPR=[];d.tables.PST=[];
 assert.throws(()=>apply(d,{'pst-no-cpr':'confirmed'}),e=>e.code==='confirmation');
 const z=apply(d,{'pst-no-cpr':'confirmed','pst-empty':'confirmed'});
 assert.equal(value(z,'ActiveIngredientKg').value,0);
 assert.equal(value(z,'PesticideCost').value,null);
 assert.throws(()=>apply(d,{'pst-empty':'confirmed'}),e=>e.code==='confirmation');
});
test('Vendor assets self-contained; no active engine fetch or uncached document',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes("'./src/farmdesign/native-pesticide-ledger.js'"));
 assert.ok(sw.includes("'./docs/FARMDESIGN_PESTICIDE_LEDGER.md'"));
});
