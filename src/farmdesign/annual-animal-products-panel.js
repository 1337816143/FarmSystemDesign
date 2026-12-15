import {esc} from '../utils.js';
import {digest,TABLES} from './document.js';
import {APR_DECLARATION,APR_ENGINE_VERSION,APR_FIELDS,APR_MASS_UNIT,APR_PROFILE,APR_REFERENCE,
  APR_SCOPE,APR_TOTAL_FIELDS,APR_UNITS} from './annual-animal-products-contract.js';

const error=code=>Object.assign(Error(code),{code});
const checked=(draft,key)=>Object.hasOwn(draft,key)&&draft[key]==='yes';
const ready=draft=>checked(draft,'apr-coverage')&&checked(draft,'apr-units');
const tableCounts=doc=>Object.fromEntries(Object.keys(TABLES).map(k=>[k,doc.tables[k].length]));
export const emptyAnnualProducts=()=>({draft:Object.create(null),pending:false,run:null,issue:''});
export function productsEligibility(doc){
  return doc?.provenance?.version===APR_REFERENCE&&doc?.runtimeOptions?.networkMetrics==='None'&&
    doc.tables&&Object.keys(doc.tables).length===Object.keys(TABLES).length&&
    Object.keys(TABLES).every(k=>Array.isArray(doc.tables[k]));
}
export function annualProductsDeclaration(doc,draft){
  if(!productsEligibility(doc))throw error('document-version-mode');
  if(!checked(draft,'apr-coverage'))throw error('coverage-unconfirmed');
  if(!checked(draft,'apr-units'))throw error('apr-units-unconfirmed');
  return {schema:APR_DECLARATION,scope:APR_SCOPE,coverage:'complete-annual-document',
    tableCounts:tableCounts(doc),units:{...APR_UNITS}};
}
export function refreshAnnualProductsForm(form){
  const draft=Object.fromEntries(new FormData(form));
  form.querySelector('[data-annual-products-run]').disabled=!ready(draft);
}
const supported=(value,allowSigned=false)=>Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER&&(allowSigned||value>=0);
export async function runAnnualProductsTrial(doc,declaration,load=()=>import('./annual-structure.js')){
  const input=structuredClone(doc),claims=structuredClone(declaration);
  const {evaluateAnnualAnimalProducts}=await load();
  const out=evaluateAnnualAnimalProducts(input,claims);
  const ids=new Map(input.tables.APR.map(r=>[r.AprID,r.AnmID])),hasRows=ids.size!==0;
  if(out?.native!==false||out?.nativeParity!==false||out?.searchEligible!==false||out?.profile!==APR_PROFILE||
     out?.engineVersion!==APR_ENGINE_VERSION||out?.farmId!==input.farmId||out?.unit!==APR_MASS_UNIT||
     out?.availability!==(hasRows?'calculated':'empty-ledger')||!Array.isArray(out.byProduct)||
     out.byProduct.length!==ids.size||new Set(out.byProduct.map(r=>r?.aprId)).size!==ids.size||
     out.byProduct.some(r=>!ids.has(r?.aprId)||ids.get(r.aprId)!==r.anmId||
       APR_FIELDS.some(([k])=>!supported(r[k],k==='netImportFresh')))||
     (hasRows?(!out.totals||APR_TOTAL_FIELDS.some(([k])=>!supported(out.totals[k]))):out.totals!==null))
    throw error('apr-response');
  const pick=(obj,fields)=>Object.fromEntries(fields.map(([k])=>[k,obj[k]]));
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualAnimalProductsRun',schemaVersion:1,
    scope:APR_SCOPE,originalReference:APR_REFERENCE,searchEligible:false,sourceInputDigest:await digest(input),
    declaration:{schema:APR_DECLARATION,scope:APR_SCOPE,coverage:'complete-annual-document',
      units:{...APR_UNITS},tableCounts:tableCounts(input)},
    result:{engine:'FarmSystemDesign animal product ledger',engineVersion:APR_ENGINE_VERSION,profile:APR_PROFILE,
      native:false,nativeParity:false,farmId:input.farmId,unit:APR_MASS_UNIT,availability:out.availability,
      byProduct:out.byProduct.map(r=>({aprId:r.aprId,anmId:r.anmId,...pick(r,APR_FIELDS)})),
      totals:out.totals&&pick(out.totals,APR_TOTAL_FIELDS)}};
}
const issues=Object.freeze({
  'coverage-unconfirmed':['请核对全场同一年度的记录范围。','Confirm the complete records for the same farm and year.'],
  'apr-units-unconfirmed':['请核对鲜重、时间和比例单位。','Confirm fresh weight, time and allocation units.'],
  'apr-positive-product-type':['这个畜产品有可用鲜量，但不是已核对的奶或肉。','A product with positive marketable yield is outside the checked milk and meat scope.'],
  'apr-carcass-marketability-conflict':['肉产品的屠宰率与可用比例不一致。未核定这类输入。','Meat carcass and marketable fractions differ. This input has not been verified.'],
  'apr-self-supply':['此自给产品有正产量或用途。暂不核算自给分配。','A self-supply product has positive production or allocated use. That branch is not verified.'],
  'replacement-tie':['后备畜群恰在半头取整边界，暂不试算。','A replacement herd lies at the unresolved half-head boundary.'],
  'complex-replacement':['畜群存在多级、循环或多个来源的后备关系。','The herd has a chained, cyclic or shared replacement relation.'],
  'apr-response':['畜产品结果缺少指标、单位或对应产品。','Required product results or units were missing.'],
  'annual-products-load':['畜产品核算未加载。','Animal product calculation did not load.']
});
const value=(x,lang)=>esc(x.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:11}));
const checkbox=(t,draft,key,zh,en)=>'<label class="bd-annual-check"><input type="checkbox" name="'+key+'" value="yes"'+
  (checked(draft,key)?' checked':'')+'> <span>'+t(zh,en)+'</span></label>';
function metrics(row,fields,lang,t){
  return '<div class="fd-table-scroll bd-annual-result-table"><table><colgroup><col><col><col></colgroup><thead><tr>'+
    [t('指标','Indicator'),t('数值','Value'),t('单位','Unit')].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
    fields.map(([key,zh,en])=>'<tr data-annual-products-metric="'+key+'"><th scope="row">'+t(zh,en)+'</th><td class="bd-value">'+
      value(row[key],lang)+'</td><td>'+t('千克鲜重/年',APR_MASS_UNIT)+'</td></tr>').join('')+'</tbody></table></div>';
}
export function annualProductsFeedback(state,doc,lang,t){
  if(state.pending)return '<p class="fd-alert" role="status">'+t('正在本地核算…','Calculating locally…')+'</p>';
  if(state.issue)return '<p class="fd-alert error" role="alert" data-annual-products-issue="'+esc(state.issue)+'">'+
    (Object.hasOwn(issues,state.issue)?t(...issues[state.issue]):t('有输入超出此核算范围，未生成结果。','An input is outside the supported scope. No result was calculated.'))+'</p>';
  if(!state.run)return '';
  const {totals,byProduct}=state.run.result, names=new Map(doc.tables.APR.map(r=>[r.AprID,r.Name]));
  return '<section class="fd-panel bd-study-card" data-annual-products-results aria-labelledby="bd-annual-products-results">'+
    '<div class="fd-section-heading"><div><h2 id="bd-annual-products-results" tabindex="-1">'+t('年度畜产品鲜量结果','Annual animal product results')+
    '</h2></div><button type="button" data-fd-action="annual-products-export">'+t('导出声明与结果','Export declarations and results')+'</button></div>'+
    (totals?'<p>'+t('缺口与余量逐产品分别加总，不相互抵消。','Needs and surpluses are summed by product without offsetting each other.')+
      '</p><div data-annual-products-totals>'+metrics(totals,APR_TOTAL_FIELDS,lang,t)+'</div>'+
      byProduct.map(row=>'<details class="bd-study-details" data-annual-product="'+row.aprId+'"><summary>'+
        esc(names.get(row.aprId)||'#'+row.aprId)+' · '+t('可用鲜量 ','Marketable fresh production ')+value(row.marketableFresh,lang)+' '+
        t('千克/年','kg/year')+'</summary>'+metrics(row,APR_FIELDS,lang,t)+'</details>').join(''):
      '<p role="status" data-annual-products-empty>'+t('畜产品表没有记录，不报全场产量。','The animal product ledger is empty. No whole-farm amount is reported.')+'</p>')+'</section>';
}
export function annualProductsPanel(doc,state,lang,t){
  return '<section class="fd-panel bd-study-card bd-annual-panel" aria-labelledby="annual-products-title">'+
    '<div class="fd-section-heading"><div><h2 id="annual-products-title">'+t('年度畜产品鲜量','Annual animal products')+
    '</h2><p>'+t('计算奶、肉的可用鲜量、饲喂及家庭自用，把缺口和余量分开。此项不计算营养、收益或优化。',
      'Track marketable milk and meat, feed and home use, shortages and surpluses. This does not calculate nutrition, revenue or optimization.')+'</p></div></div>'+
    '<form method="dialog" data-annual-products-form><fieldset'+(state.pending?' disabled':'')+'><legend>'+
    t('核对年度和畜产品单位','Confirm model year and product units')+'</legend>'+
    checkbox(t,state.draft,'apr-coverage','我已核对完整的 24 张表（含空表），畜群、后备关系和产品属于同一个农场和模拟年。',
      'I checked all 24 tables including empty tables. Herds, replacements and products refer to the same farm and model year.')+
    checkbox(t,state.draft,'apr-units','采用 365 天模型年。产量是每头每日千克鲜重，固定用途是每年千克鲜重；可用比例和非放牧期比例为 0 至 1，屠宰率为百分数。',
      'Use a 365-day model year. Production is kg fresh/head/day; fixed uses are kg fresh/year. Marketability and non-grazing shares are 0–1 and carcass rate is a percent.')+
    '</fieldset><div class="fd-buttons"><button type="submit" data-annual-products-run class="primary"'+
    (state.pending||!ready(state.draft)?' disabled':'')+'>'+t('核算畜产品','Calculate animal products')+
    '</button></div></form><footer><a href="./docs/FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md" target="_blank" rel="noopener noreferrer">'+
    t('查看 4.21.7.0 对照范围','Read the 4.21.7.0 comparison scope')+'</a></footer></section>'+
    '<div data-annual-products-feedback aria-live="polite">'+annualProductsFeedback(state,doc,lang,t)+'</div>';
}
