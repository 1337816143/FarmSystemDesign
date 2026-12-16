import {esc} from '../utils.js';
import {digest,TABLES} from './document.js';
import {productsEligibility} from './annual-animal-products-panel.js';
import {FOOD_PROFILE,FOOD_SCOPE,FOOD_DECLARATION,FOOD_GROUPS,FOOD_NUTRIENTS,FOOD_UNITS} from './annual-household-food-contract.js';

const error=code=>Object.assign(Error(code),{code});
const checked=(draft,key)=>Object.hasOwn(draft,key)&&draft[key]==='yes';
const ready=draft=>checked(draft,'food-coverage')&&checked(draft,'food-units');
const declaration=doc=>({
 schema:FOOD_DECLARATION,scope:FOOD_SCOPE,coverage:'complete-annual-document',
 units:{...FOOD_UNITS},tableCounts:Object.fromEntries(Object.keys(TABLES).map(k=>[k,doc.tables[k].length]))
});
export const emptyAnnualFood=()=>({draft:Object.create(null),pending:false,run:null,issue:''});
export function foodDeclaration(doc,draft){
 if(!productsEligibility(doc)){
  if(checked(draft,'food-example'))return {mode:'example'};
  throw error('document-version-mode');
 }
 if(!checked(draft,'food-coverage'))throw error('coverage-unconfirmed');
 if(!checked(draft,'food-units'))throw error('food-units-unconfirmed');
 return {mode:'current',claim:declaration(doc)};
}
export function refreshFoodForm(form){
 const draft=Object.fromEntries(new FormData(form));
 form.querySelector('[data-food-run]').disabled=!(ready(draft)||checked(draft,'food-example'));
}
export async function runFoodTrial(doc,request){
 const example=request?.mode==='example';
 if(example?productsEligibility(doc):(!productsEligibility(doc)||request?.mode!=='current'))throw error('document-version-mode');
 const input=example?(await import('./annual-household-food-demo.js')).householdFoodExample():structuredClone(doc);
 const claim=example?declaration(input):structuredClone(request.claim);
 const {evaluateAnnualHouseholdFood}=await import('./annual-household-food.js');
 const result=evaluateAnnualHouseholdFood(input,claim);
 if(result.profile!==FOOD_PROFILE||result.scope!==FOOD_SCOPE||result.farmId!==input.farmId||result.native!==false||
    result.nativeParity!==false||result.searchEligible!==false||result.demand!==null||result.adequacy!==null||
    result.dietaryDiversity!==null||result.groups.length!==FOOD_GROUPS.length||result.nutrients.length!==FOOD_NUTRIENTS.length)
  throw error('food-response');
 return {schema:'FarmSystemDesign.HouseholdFoodReport.v1',inputSource:example?'synthetic-example':'current-document',
   sourceInputDigest:await digest(input),referenceVersion:'4.21.7.0',declaration:claim,result};
}
const issues=Object.freeze({
 'food-ledger':['仅核算有作物、畜产品和单户记录的农场。','This profile needs crop and animal product records and one household.'],
 'food-retention':['四项营养素的食物保留因子须为 1。','The four nutrient retention factors must all be 1.'],
 'food-groups':['保留因子表须包含 19 个分组，含未分类项，每组一行。','Enter one retention row for each of the 19 groups, including the unclassified group.'],
 'food-group-scope':['此食物组或产品对应关系超出已核范围。','This product or food-group assignment is outside the checked scope.'],
 'food-dry-matter':['每种产品的干物质含量必须大于 0。','Each product needs a positive dry matter percentage.'],
 'food-mixed-shortage':['同一畜产品同时饲喂和自用、且自产不足，无法确定各自份额。','There is not enough of an animal product for both feed and home use. Its allocation is unresolved.'],
 'food-macro-scope':['作物脂肪、肉类脂肪或肉类蛋白质有正值，超出已核范围。','Positive crop fat, meat fat or meat protein is outside the checked scope.'],
 'food-macros':['蛋白质和脂肪合计超过干物质含量。','Protein and fat together exceed dry matter.'],
 'food-only-purchase':['该家庭使用的产品没有自产量，纯外购分配尚未核实。','A product allocated to the household has no farm output. The purchases-only path is unverified.'],
 'food-unresolved-self':['自给产品有家庭分配权重，但没有产量。','A self-supply product has home-use weight but no output.'],
 'food-quantity':['核对鲜重、干物质、养分含量及各项用途的数值。','Check fresh weight, dry matter, composition and allocations.']
});
const table=(head,body)=>'<div class="fd-table-scroll bd-annual-result-table bd-food-ledger"><table><colgroup><col><col><col></colgroup><thead><tr>'+
 head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const label=(t,entry)=>t(entry[1],entry[0]==='None'?'Unclassified':entry[0]);
export function foodFeedback(state,doc,lang,t){
 if(state.pending)return '<p class="fd-alert" role="status">'+t('正在本地核算…','Calculating locally…')+'</p>';
 if(state.issue)return '<p class="fd-alert error" role="alert" data-food-issue="'+esc(state.issue)+'">'+
  (Object.hasOwn(issues,state.issue)?t(...issues[state.issue]):t('请核对农场、年份、单位和产品记录，当前输入未通过检查。','Check the farm, model year, units and product records. The input did not pass validation.'))+'</p>';
 if(!state.run)return '';
 const example=state.run.inputSource==='synthetic-example';
 const {groups,nutrients,classifiedProducts,homeProducts,unallocatedCropProducts,supplyBySource}=state.run.result;
 const locale=lang==='zh'?'zh-CN':'en-US';
 const value=x=>esc(x>0&&(x<.001||x>=1e7)?x.toExponential(2):x.toLocaleString(locale,{maximumSignificantDigits:7}));
 const share=x=>x===null?'—':x>0&&x<.01?'&lt;0.01%':x>99.99&&x<100?'&gt;99.99%':
  esc(x.toLocaleString(locale,{maximumFractionDigits:2}))+'%';
 const total=t('年供给量','Annual supply'),owned=t('自产占比','Farm share');
 const groupRows=groups.map((row,i)=>row.suppliedFreshKg>0?'<tr data-food-group="'+i+'"><th scope="row">'+label(t,FOOD_GROUPS[i])+
  '</th><td class="bd-value">'+value(row.suppliedFreshKg)+'</td><td>'+share(row.selfSupplyPercent)+'</td></tr>':'').join('');
 const nutrientRows=nutrients.map((row,i)=>'<tr data-food-nutrient="'+row.key+'"><th scope="row">'+label(t,FOOD_NUTRIENTS[i])+
  ' ('+esc(row.unit)+')</th><td class="bd-value">'+value(row.supplied)+'</td><td>'+share(row.selfSupplyPercent)+'</td></tr>').join('');
 const sourceHeaders=[t('自产量','Farm-sourced'),t('估算外购补足量','Estimated purchase complement')];
 const sourceRow=(name,row,kind,index)=>'<tr data-food-source-'+kind+'="'+index+'"><th scope="row">'+name+
  '</th><td class="bd-value" data-food-source-own>'+value(row.farmSourced)+'</td>'+
  '<td class="bd-value" data-food-source-complement>'+value(row.estimatedPurchaseComplement)+'</td></tr>';
 const sourceBlock=supplyBySource&&homeProducts?'<details class="bd-food-origins" data-food-source-split><summary>'+
  t('按来源查看年供给量','Annual supply by source')+'</summary>'+
  '<p>'+t('外购补足量按年供给量减自产量推算。','Estimated purchase complement is annual supply minus farm-sourced supply.')+'</p>'+
  table([t('食物组（千克鲜重/年）','Food group (kg fresh/year)'),...sourceHeaders],
   supplyBySource.groups.map((row,i)=>groups[i].suppliedFreshKg>0?sourceRow(label(t,FOOD_GROUPS[i]),row,'group',i):'').join(''))+
  table([t('营养素','Nutrient'),...sourceHeaders],supplyBySource.nutrients.map((row,i)=>
   sourceRow(label(t,FOOD_NUTRIENTS[i])+' ('+esc(row.unit)+')',row,'nutrient',row.key)).join(''))+'</details>':'';
 const output=nutrients.map((row,i)=>'<div data-food-output="'+row.key+'"><span>'+label(t,FOOD_NUTRIENTS[i])+
  '</span><strong>'+value(row.classifiedProduced)+'</strong><small>'+esc(row.unit)+'</small></div>').join('');
 return '<section class="fd-panel bd-study-card" data-food-results aria-labelledby="bd-food-results"><div class="fd-section-heading"><h2 id="bd-food-results" tabindex="-1">'+
  (example?t('虚构示例：家庭食物年供给','Illustrative data: annual household food supply'):t('本农场：家庭食物年供给','Current farm: annual household food supply'))+
  '</h2><button type="button" data-fd-action="annual-food-export">'+t('导出结果','Export results')+'</button></div>'+
  (example?'<p>'+t('水果年产 200 千克，各用途共需 400 千克。家庭自用的 200 千克中，按比例有 100 千克来自本场。','The farm produces 200 kg of fruit for 400 kg of total uses. Of the 200 kg allocated to the household, 100 kg comes from the farm.')+'</p>':'')+
  (homeProducts?table([t('食物组','Food group'),t('鲜重（千克/年）','Fresh kg/year'),owned],groupRows)+
  table([t('营养素','Nutrient'),total,owned],nutrientRows):'<p data-food-no-home>'+t('没有产品分配给家庭。','No products were allocated to the household.')+'</p>')+
  '<p>'+t('供给量按家庭自用分配核算，含估算的外购补足和未分类产品。供给量为零时不报比例。','Supply uses household allocations, including estimated purchase complements and unclassified products. Shares are blank when supply is zero.')+'</p>'+
  sourceBlock+
  '<h3>'+t('已分类食品的年产出','Annual production from classified foods')+'</h3>'+
  (classifiedProducts?'<div class="bd-study-metrics">'+output+'</div>':'<p data-food-no-output>'+t('没有已分类食品的正产量。','No positive production was recorded for classified foods.')+'</p>')+
  (unallocatedCropProducts?'<p>'+t('未分配用途的自给作物产品：','Self-supply crop products with no assigned uses: ')+unallocatedCropProducts+
    t(' 种。已分类部分只计产出。',' items. Classified items count only towards production.')+'</p>':'')+
  '<p>'+t('以上为录入的分配量和成分折算值，不代表实际摄入或饮食是否达标。','These values use recorded allocations and composition, not measured intake or dietary adequacy.')+'</p></section>';
}
export function foodPanel(doc,state,lang,t){
 const active=productsEligibility(doc);
 const checkbox=(key,zh,en)=>'<label class="bd-annual-check"><input type="checkbox" name="'+key+'" value="yes"'+(checked(state.draft,key)?' checked':'')+
  '><span>'+t(zh,en)+'</span></label>';
 return '<section class="fd-panel bd-study-card bd-annual-panel" data-food-panel aria-labelledby="annual-food-title"><div class="fd-section-heading"><div><h2 id="annual-food-title">'+
  t('家庭食物供给与自给率','Household food supply and self-supply')+'</h2><p>'+
  t('按食物组核算自用鲜重与自产占比，另算蛋白质、脂肪、磷和钾的供给量及已分类食品产出。','Compare fresh food allocations and farm-sourced shares with protein, fat, phosphorus and potassium supplied and produced.')+
  '</p></div></div><form method="dialog" data-annual-food-form><fieldset'+(state.pending?' disabled':'')+'><legend>'+
  (active?t('核对本农场数据','Check this farm’s records'):t('独立演示','Separate example'))+'</legend>'+
  (active?checkbox('food-coverage','24 张表属于同一农场和年度，作物与畜产品、家庭自用和各用途记录齐全，未分配给家庭的产品用量为零。','All 24 tables cover one farm and year. Products, uses and household allocations are complete, with zero entered where no amount is assigned.')+
   checkbox('food-units','作物产量按鲜重千克/公顷；用途按干重千克/年或自给权重。畜产品按鲜重千克/头/日，用途按鲜重千克/年。蛋白质和脂肪为鲜基百分数，磷钾为干基百分数，四项保留因子均为 1。','Crop yield is kg fresh/ha; uses are kg dry matter/year or self-supply weights. Animal output is kg fresh/head/day, uses kg fresh/year. Protein and fat are fresh-weight percentages, P and K dry-weight percentages. All four retention factors are 1.'):
   '<input name="food-example" value="yes" type="hidden"><p>'+t('此项支持 4.21.7.0 年度表。示例使用虚构的水果和牛奶数据，不读取或改写当前农场。','This calculation requires 4.21.7.0 annual tables. The example uses invented fruit and milk data, separate from the current farm.')+'</p>')+
  '<div class="fd-buttons"><button type="submit" data-food-run'+(active&&!ready(state.draft)?' disabled':'')+'>'+
  (active?t('计算供给量','Calculate supply'):t('查看虚构示例','Run illustrative example'))+'</button>'+
  '<a class="fd-file" href="./docs/FARMDESIGN_HOUSEHOLD_FOOD.md">'+t('公式与适用范围','Methods and scope')+'</a></div></fieldset></form>'+
  '<div data-food-feedback aria-live="polite">'+foodFeedback(state,doc,lang,t)+'</div></section>';
}
