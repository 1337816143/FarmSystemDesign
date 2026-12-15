/** FarmDESIGN 4.21.7.0: annual farm-level pesticides, no crop allocation.
 * Evidence: Manual §§5.2 and 9.19–9.20; archived 4.21.7.0 nonzero
 * aggregate and per-product observations. This does not run the original.
 */
export const PESTICIDE_LEDGER_VERSION='0.1.0';
const DOC='FarmSystemDesign.FarmDESIGN.NativeTables';
const nonneg=x=>Number.isFinite(x)&&x>=0;
const usableId=x=>Number.isSafeInteger(x)&&x>=0;
const units=Object.freeze({
  kg:Object.freeze({concentration:'g/kg',price:'currency/kg'}),
  L:Object.freeze({concentration:'g/L',price:'currency/L'})
});
const product=(a,b)=>nonneg(a)&&nonneg(b)&&nonneg(a*b)?a*b:null;
function total(values) {
  let s=0;
  for(const v of values) {
    if(!nonneg(v)||!Number.isFinite(s+=v))return null;
  }
  return s;
}
function checkedFarmArea(t){
  if(!Array.isArray(t.ROT)||!Array.isArray(t.RCR)||!t.RCR.length||
      t.ROT.length>5000||t.RCR.length>5000)return null;
  const rotations=new Set(),rows=new Set();
  for(const r of t.ROT){
    if(!usableId(r?.RotID)||rotations.has(r.RotID))return null;
    rotations.add(r.RotID);
  }
  for(const r of t.RCR) {
    if(!usableId(r?.RcrID)||rows.has(r.RcrID)||!rotations.has(r.RotID)||!nonneg(r.Area))return null;
    rows.add(r.RcrID);
  }
  const a=total(t.RCR.map(r=>r.Area));return a>0?a:null;
}

function output(status, reason) {
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualPesticideLedger',engineVersion:PESTICIDE_LEDGER_VERSION,
    referenceVersion:'4.21.7.0',native:false,scope:'whole-farm-PST-only-not-field-recommendation',
    status,reason,sourceCurrency:null,areaHa:null,products:[],metrics:[]};
}

/**
 * Explicitly declare current source units. The historical manual labels PST
 * Price per tonne, whereas the observed executable multiplied Amount by raw
 * Price for these inputs. Only a matched unit-price interpretation is
 * admitted for monetary outputs; unknown/per-tonne inputs are not silently
 * multiplied or normalized.
 *
 * declaration {referenceVersion, emptyCPRConfirmed, emptyPSTConfirmed?,
 *              sourceCurrency?, units:[{pstId,quantity,concentration?,price?}]}
 */
export function evaluatePesticideLedger(document, declaration={}){
  if(document?.schema!==DOC||document.schemaVersion!==1||!Number.isSafeInteger(document.farmId)||document.farmId<=0)
    return output('unavailable','invalid-document');
  if(!declaration||declaration.referenceVersion!=='4.21.7.0')
    return output('unavailable','unconfirmed-reference-structure');
  const t=document.tables||{},rows=t.PST,crop=t.CPR;
  if(!Array.isArray(rows)||rows.length>5000||!Array.isArray(crop))
    return output('unavailable','missing-pesticide-ledger');
  if(crop.length)return output('unavailable','crop-level-allocation-unverified');
  if(declaration.emptyCPRConfirmed!==true)
    return output('unavailable','allocation-coverage-not-confirmed');
  if(!rows.length&&declaration.emptyPSTConfirmed!==true)
    return output('unavailable','empty-pesticide-ledger-not-confirmed');

  const ids=new Set();
  for(const r of rows){
    if(!usableId(r?.PstID)||ids.has(r.PstID)||r.FrmID!==document.farmId)
      return output('unavailable','wrong-or-duplicate-pesticide-identity');
    ids.add(r.PstID);
  }
  const declarations=new Map();
  if(!Array.isArray(declaration.units)||declaration.units.length>rows.length)
    return output('unavailable','invalid-unit-declarations');
  for(const d of declaration.units) {
    if(!d||!ids.has(d.pstId)||declarations.has(d.pstId))
      return output('unavailable','wrong-or-duplicate-unit-declaration');
    declarations.set(d.pstId,d);
  }

  const state=output('calculated',null),currencyRow=t.ECN;
  const candidateCurrency=Array.isArray(currencyRow)&&currencyRow.length===1&&currencyRow[0]?.FrmID===document.farmId
    ? currencyRow[0].Currenc : null;
  if(typeof candidateCurrency==='string'&&candidateCurrency.trim()&&candidateCurrency.length<=100&&
      declaration.sourceCurrency===candidateCurrency)state.sourceCurrency=candidateCurrency;
  state.areaHa=checkedFarmArea(t);
  for(const row of rows) {
    const unit=declarations.get(row.PstID), q=nonneg(row.Amount)?row.Amount:null;
    const quantityUnit=typeof unit?.quantity==='string'&&Object.hasOwn(units,unit.quantity)?unit.quantity:null;
    const required=quantityUnit===null?null:units[quantityUnit];
    const validConc=!!required&&unit.concentration===required.concentration&&nonneg(row.ActiveIngredients)&&
      (quantityUnit!=='kg'||row.ActiveIngredients<=1000);
    const grams=validConc?product(q,row.ActiveIngredients):null;
    const active=q===0?0:grams===null?null:grams/1000;
    const cost=state.sourceCurrency===null?null:q===0?0:required&&unit.price===required.price?product(q,row.Price):null;
    state.products.push({pstId:row.PstID,quantity:q,quantityUnit,activeIngredientKg:active,sourceCurrencyCost:cost,
      activeStatus:active===null?'unknown-amount-concentration-or-unit':'finite',
      costStatus:cost===null?'unknown-amount-price-or-currency':'finite'});
  }
  const declaredQuantities=state.products.every(r=>r.quantity===0||(nonneg(r.quantity)&&r.quantityUnit!==null));
  const sumUnit=unit=>declaredQuantities?total(state.products.filter(r=>r.quantityUnit===unit).map(r=>r.quantity)):null;
  const active=total(state.products.map(r=>r.activeIngredientKg));
  const cost=state.sourceCurrency===null?null:total(state.products.map(r=>r.sourceCurrencyCost));
  function add(key,value,unit,reason) {
    state.metrics.push({key:'PesticideLedger.'+key,value,unit,status:value===null?'unavailable':'finite',reason:value===null?reason:null});
  }
  add('ProductKg',sumUnit('kg'),'kg product/year','product-amount-or-unit-unconfirmed');
  add('ProductL',sumUnit('L'),'L product/year','product-amount-or-unit-unconfirmed');
  add('ActiveIngredientKg',active,'kg active ingredient/year','one-or-more-product-concentrations-unconfirmed');
  const pr=active===null||state.areaHa===null?null:active/state.areaHa;
  add('ActiveIngredientKgPerHa',nonneg(pr)?pr:null,'kg active ingredient/ha/year',
    active===null?'active-ingredient-total-unavailable':'unknown-or-zero-whole-farm-area');
  add('PesticideCost',cost,state.sourceCurrency===null?null:state.sourceCurrency+'/year',
    state.sourceCurrency===null?'unconfirmed-source-currency':'one-or-more-quantity-or-price-units-unconfirmed');
  if(state.metrics.some(m=>m.status==='unavailable'))state.status='partial';
  return state;
}
