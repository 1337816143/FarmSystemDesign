import {esc} from '../utils.js';
import {digest,TABLES} from './document.js';

const VERSION='4.21.7.0';
const DECLARATION='FarmSystemDesign.AnnualDeclaration.v1';
const ORDER=Object.keys(TABLES),COST_FIELDS={FRT:'FrtID',PST:'PstID'};
const DEST=['ToSoil','ToAnimals','ToBedding','ToHomeUse','ToBurning','ToFireWood','ToEnergyProduction'];
const LABOUR=['RegularRequired','RegularSurplus','CasualRequired','CasualSurplus','TotalRequired',
  'HouseholdAvailable','HouseholdFarmLabour','HouseholdOffFarmLabour','HouseholdLeisureTime'].map(k=>'Labour.'+k);
const MONEY=['EconResults.OperatingProfit','Budget.FreeBudget'];
const PAIRS={'kg/kg':['kg','kg'],'kg/tonne':['kg','metric-tonne'],'litre/litre':['litre','litre']};
export const ANNUAL_FORM_LIMIT=250;
const value=(draft,key)=>Object.hasOwn(draft,key)?draft[key]:'';
const checked=(draft,key)=>value(draft,key)==='yes';
const err=code=>Object.assign(Error(code),{code});
export const emptyAnnual=()=>({draft:Object.create(null),pending:false,run:null,issue:''});

export function annualEligibility(doc){
  if(doc?.provenance?.version!==VERSION||doc?.runtimeOptions?.networkMetrics!=='None')return 'document-version-mode';
  if(!doc.tables||Object.keys(doc.tables).length!==ORDER.length||ORDER.some(k=>!Array.isArray(doc.tables[k])))return 'table-set';
  if(doc.tables.HHD.length!==1||doc.tables.HMR.length!==1||doc.tables.HMR[0]?._Number!==1)return 'household-size';
  return '';
}
function fields(doc){
  const {ECN,FRT,PST,HMR,CRP,RCR,PRD}=doc.tables;
  const active=new Set(RCR.filter(r=>r.Area>0).map(r=>r.CrpID)), productive=new Set(PRD.map(r=>r.CrpID));
  return {
    currency:ECN[0]?.Currenc,tooMany:FRT.length+PST.length>ANNUAL_FORM_LIMIT,
    blank:HMR[0].CasualLaborInput===null?[HMR[0]]:[],
    noProducts:CRP.filter(r=>active.has(r.CrpID)&&!productive.has(r.CrpID)),
    noAllocations:PRD.filter(r=>r.FullSelfSupply===true&&DEST.every(k=>r[k]===0))
  };
}
export function annualDeclaration(doc,draft){
  const issue=annualEligibility(doc);if(issue)throw err(issue);
  if(!checked(draft,'coverage'))throw err('coverage-unconfirmed');
  const {currency,tooMany,blank,noProducts,noAllocations}=fields(doc);
  const result={schema:DECLARATION,coverage:'complete-annual-document',
    tableCounts:Object.fromEntries(ORDER.map(k=>[k,doc.tables[k].length])),
    certifiedBlankCasualIds:checked(draft,'blank-casual')?blank.map(row=>row.HmrID):[]};
  // The file's claims cannot enable the financial scope: only this run's explicit UI declarations can.
  if(checked(draft,'finance')&&typeof currency==='string'&&currency.length&&!tooMany)result.finance={
    noSeparateCostOrRevenueLedgers:checked(draft,'no-other-ledgers'),
    currency:{kind:value(draft,'currency-mode'),sourceLabel:value(draft,'currency-source')},
    noProductCropIds:noProducts.filter((_,i)=>checked(draft,'no-product-'+i)).map(row=>row.CrpID),
    noAllocationProductIds:noAllocations.filter((_,i)=>checked(draft,'no-allocation-'+i)).map(row=>row.PrdID),
    costUnitDeclarations:Object.fromEntries(Object.entries(COST_FIELDS).map(([table,key])=>[table,
      doc.tables[table].flatMap((row,i)=>{
        const pair=value(draft,table+'-'+i), entry=Object.hasOwn(PAIRS,pair)?PAIRS[pair]:null;
        return entry&&(table==='PST'||entry[0]!=='litre')?[{id:row[key],amountUnit:entry[0],pricePer:entry[1]}]:[];
      })]))
  };
  return result;
}
export async function runAnnualTrial(doc,declaration,load=()=>import('./annual-structure.js')){
  const input=structuredClone(doc),claims=structuredClone(declaration);
  const {evaluateAnnualStructure}=await load(),result=evaluateAnnualStructure(input,claims);
  const hasMoney=result.supported==='annual-labour-and-budget';
  const metrics=new Map((Array.isArray(result.metrics)?result.metrics:[]).map(m=>[m?.key,m]));
  const numeric=(key,unit)=>{
    const row=metrics.get(key);return row?.status==='finite'&&Number.isFinite(row.value)&&row.unit===unit;
  };
  const currencyUnit=claims.finance?.currency?.sourceLabel+'/year';
  if(result.native!==false||result.nativeParity!==false||result.verifiedForEdits!==false||
     result.farmId!==input.farmId||!Array.isArray(result.warnings)||result.metrics?.length!==11||metrics.size!==11||
     !['annual-labour-and-budget','annual-labour-only'].includes(result.supported)||
     LABOUR.some(key=>!numeric(key,'h/year'))||
     MONEY.some(key=>hasMoney?!numeric(key,currencyUnit):metrics.get(key)?.status!=='unavailable'||
       metrics.get(key)?.value!==null||metrics.get(key)?.unit!==null)||
     (hasMoney?(!claims.finance||!result.currencyIdentity||result.financeReason!==null):
       (result.currencyIdentity!==null||typeof result.financeReason!=='string')))throw err('annual-response');
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualStructureRun',schemaVersion:1,
    scope:'one-farm-one-household-one-member-one-model-year',searchEligible:false,originalReference:VERSION,
    sourceInputDigest:await digest(input),declaration:claims,result};
}
export const annualDraft=form=>Object.assign(Object.create(null),Object.fromEntries(new FormData(form)));
export function refreshAnnualForm(form){
  const draft=annualDraft(form),finance=form.querySelector('[data-annual-finance-fields]');
  if(finance){
    const enabled=checked(draft,'finance');
    if(!enabled&&!finance.disabled)for(const field of finance.querySelectorAll('input,select')){
      if(field.type==='checkbox')field.checked=false;else field.value='';
    }
    finance.disabled=!enabled;
  }
  const run=form.querySelector('[data-annual-run]');
  if(run)run.disabled=!checked(draft,'coverage')||
    (!!form.elements.namedItem('blank-casual')&&!checked(draft,'blank-casual'));
}
const TEXT={
  'document-version-mode':['项目需采用 4.21.7.0 年度结构并关闭网络指标。','The project must use the 4.21.7.0 annual structure with network metrics disabled.'],
  'table-set':['需提供完整的 24 张表；没有记录的表也须保留为空表。','All 24 tables are required, including empty tables.'],
  'household-size':['目前只支持一个农场、一个家庭、一个成员。','Only one farm, one household and one member are supported.'],
  'coverage-unconfirmed':['请检查并确认表格覆盖范围。','Review and confirm the input coverage.'],
  'casual-documentation':['请确认该家庭临时工时空值代表零，而非漏录。','Confirm the blank household casual labour field means zero, not missing.'],
  'missing-currency':['输入未提供原币标签。仍可核算工时。','No source currency label. Labour can still be calculated.'],
  'cost-scope-unconfirmed':['尚未确认本模拟年收入及费用的覆盖范围。','The scope of annual costs and receipts is unconfirmed.'],
  'currency-declaration':['需选择币种口径，并输入完全一致的原币标签。','Choose a currency interpretation and match the input label exactly.'],
  'currency-code':['浏览器不能将标签识别为三位币种代码。可仅保留原标签，但不能折汇。','The label is not a recognized currency code. Keep it as a source label without conversion.'],
  'currency-registry-unavailable':['当前浏览器无法核验币种代码。可选仅保留原币标签。','Currency-code verification is unavailable in this browser. You may keep the source label.'],
  'price-units-unconfirmed':['请逐条声明肥料及农药数量和价格的单位。','Declare quantity and price units for every fertilizer and pesticide row.'],
  'unsupported-price-unit-pair':['该数量和价格单位组合暂不支持。','This pair of quantity and price units is not supported.'],
  'missing-product-coverage':['有占地但无产品记录的作物。须逐项确认并非漏录。','Planted activities lack product records. Confirm each is genuinely non-producing.'],
  'unresolved-product-allocation':['有自给产品未填用途权重。须逐项确认其用途确未分配。','Some self-supply products lack destination weights. Confirm each is genuinely unallocated.'],
  'nonannual-labour':['活动包含分时段工时，此试算仅接受年尺度输入。','Some activities use period labour. This pilot requires annual inputs.'],
  'allocation-ledger':['金额暂不支持含逐作物投入分配台账的项目。','Finances are not supported for projects with crop-level input allocation ledgers.'],
  'literal-source-currency-not-convertible':['只保留原币标签，不折汇、不跨项目比较。','Source label retained only. Do not convert or compare across projects.'],
  'declared-blank-casual-input-as-zero':['仅按本次声明把家庭临时工时空值计作零小时，其他缺项不补零。','Only the explicitly certified blank household casual labour field was counted as zero.'],
  'declared-no-allocation-is-not-sale':['按声明将对应产品计为未分配，并未判为售出。','Those products were expressly unallocated, not assumed sold.'],
  'annual-load':['年度核算未能加载；基础核算未变。','Annual accounting did not load. Existing basic results are unchanged.'],
  'annual-response':['结果缺少所需单位、数值或状态，未显示。','A required unit, value or status is missing. No result was displayed.']
};
function reason(code,t){
  if(Object.hasOwn(TEXT,code))return t(...TEXT[code]);
  return t('当前字段或数值超出支持范围。','A field or value is outside the supported envelope.')+' ('+String(code||'annual-input')+')';
}
const select=(current,item)=>current===item?' selected':'';
function checkbox(t,draft,name,zh,en){
  return '<label class="bd-annual-check"><input type="checkbox" name="'+name+'" value="yes"'+
    (checked(draft,name)?' checked':'')+'> <span>'+t(zh,en)+'</span></label>';
}
const formatted=(x,lang)=>Number.isFinite(x)?x.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:10}):'—';
export function annualFeedback(state,lang,t){
  if(state.pending)return '<p class="fd-alert" role="status">'+t('正在此浏览器核算…','Calculating in this browser…')+'</p>';
  if(state.issue)return '<p class="fd-alert error" role="alert" data-annual-issue="'+esc(state.issue)+'">'+esc(reason(state.issue,t))+'</p>';
  if(!state.run)return '';
  const {result,declaration}=state.run,money=result.supported==='annual-labour-and-budget';
  const notices=result.warnings.filter(w=>['literal-source-currency-not-convertible','declared-blank-casual-input-as-zero','declared-no-allocation-is-not-sale'].includes(w));
  const unavailable=!money?'<p class="fd-alert warning" data-annual-finance-withheld="'+esc(result.financeReason)+'">'+
      (!declaration.finance&&result.financeReason!=='missing-currency'
        ?t('本次仅核算工时。需要金额时，请声明原币、账目和量价单位。','Only labour was calculated. Declare the original currency, ledgers and cost units for monetary results.')
        :esc(reason(result.financeReason,t)))+'</p>':'';
  return '<section class="fd-panel bd-study-card" data-annual-results="'+esc(result.supported)+'" aria-labelledby="bd-annual-results">'+
    '<div class="fd-section-heading"><div><span class="fd-kicker">'+t('按年 · 不进入面积优化','ANNUAL · NOT USED IN AREA SEARCH')+
    '</span><h2 id="bd-annual-results" tabindex="-1">'+t('年度核算结果','Annual results')+'</h2></div>'+
    '<button type="button" data-fd-action="annual-export">'+t('导出声明与结果','Export declarations and results')+'</button></div>'+
    '<p>'+esc(t('网页独立计算 v'+result.engineVersion+'。不等同于原版结果。','Independent browser calculation v'+result.engineVersion+'. Not an original-model result.'))+'</p>'+
    (money?'<div data-profit-constraint-slot></div>':'')+
    unavailable+(notices.length?'<ul class="bd-warnings">'+notices.map(w=>'<li>'+esc(reason(w,t))+'</li>').join('')+'</ul>':'')+
    '<div class="fd-table-scroll bd-annual-result-table"><table><colgroup><col><col><col></colgroup><thead><tr>'+
    [t('指标','Indicator'),t('数值','Value'),t('单位','Unit')].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
    result.metrics.map(m=>'<tr data-annual-metric="'+esc(m.key)+'"><th scope="row">'+esc(t(m.labelZh,m.labelEn))+'</th>'+
      '<td class="bd-value">'+(m.status==='finite'?esc(formatted(m.value,lang)):t('未计算','Not calculated'))+'</td><td>'+
      esc(m.unit||'—')+'</td></tr>').join('')+'</tbody></table></div></section>';
}
export function annualPanel(doc,state,lang,t){
  const issue=annualEligibility(doc),draft=state.draft;
  const heading='<header class="fd-section-heading"><div><span class="fd-kicker">'+
    t('试验功能 · 原版结构参照','EXPERIMENTAL · ORIGINAL STRUCTURE REFERENCE')+' '+VERSION+'</span><h2>'+
    t('年度劳动与家庭收支','Annual labour and household finances')+'</h2></div></header><p>'+
    t('支持单农场、单户、单成员的一整年用工和收支。网页独立核算，已启用的年度经营利润区间可单独核对。结果不参与优化。',
      'One model year for a single farm and one member in a single household. The browser computes the accounts independently and can check an enabled annual profit limit. Results do not enter optimization.')+'</p>';
  const docs='<footer><a href="./docs/FARMDESIGN_ANNUAL_STRUCTURE.md" target="_blank" rel="noopener noreferrer">'+
    t('支持范围、单位与公式','Supported input, units and formulas')+' ↗</a></footer>';
  if(issue)return '<section class="fd-panel bd-study-card bd-annual-panel" data-fd-annual>'+heading+
    '<p class="fd-alert warning" role="status" data-annual-ineligible="'+issue+'">'+esc(reason(issue,t))+'</p><p>'+
    t('请用“导入 JSON”加载有权使用的完整项目。现有 2019 年内置案例请使用基础或专项核算。',
      'Use Import JSON for a complete project you may use. Use the basic or component sections for the bundled 2019 cases.')+'</p>'+docs+'</section>';

  const {currency,tooMany,blank,noProducts,noAllocations}=fields(doc);
  const canFinance=typeof currency==='string'&&currency.length&&!tooMany;
  const one=state.pending?' disabled':'';
  const counts='<ul class="bd-annual-counts">'+ORDER.map(k=>'<li><code>'+k+'</code><span>'+esc(t(...TABLES[k]))+
    '</span><strong>'+doc.tables[k].length+'</strong></li>').join('')+'</ul>';
  const scope=checkbox(t,draft,'coverage','我已核对：表、记录及空表覆盖这个农场的一整年，没有漏报。',
    'I reviewed the tables, row counts and blank tables; they cover the whole model year.')+
    (blank.length?checkbox(t,draft,'blank-casual','我确认：家庭临时工时字段为空，因为该户没有这类工时。',
      'I confirm the blank household casual labour field means zero hours.'):'');
  const qualifiers=noProducts.map((r,i)=>checkbox(t,draft,'no-product-'+i,
    '作物 '+esc(r.Name||r.CrpID)+' 确认无可报告产品。','No reportable product for '+esc(r.Name||r.CrpID)+'.')).join('')+
    noAllocations.map((r,i)=>checkbox(t,draft,'no-allocation-'+i,'自给产品 '+esc(r.Name||r.PrdID)+' 未分配用途；其产值计入作物毛利，不作为销售收入。',
      'No use assigned to '+esc(r.Name||r.PrdID)+'. Its production value enters the crop margin, not cash sales.')).join('');
  const rowOptions=[['','请选择','Choose'],['kg/kg','千克 · 每千克','kg · per kg'],
    ['kg/tonne','千克 · 每公吨','kg · per tonne'],['litre/litre','升 · 每升','L · per L']];
  const costs=Object.entries(COST_FIELDS).map(([table,key])=>doc.tables[table].map((r,i)=>{
    const name=table+'-'+i;
    return '<label class="bd-annual-unit"><span>'+t(table==='FRT'?'肥料':'农药',table==='FRT'?'Fertilizer':'Pesticide')+
      ' · '+esc(r.Name||table)+' #'+esc(r[key])+'</span><small>'+t('原数量','Source quantity')+' '+esc(formatted(r.Amount,lang))+
      ' · '+t('原单价','Source price')+' '+esc(formatted(r.Price,lang))+'</small><select name="'+name+'">'+
      rowOptions.filter(([v])=>table==='PST'||v!=='litre/litre').map(([v,zh,en])=>'<option value="'+v+'"'+
        select(value(draft,name),v)+'>'+t(zh,en)+'</option>').join('')+'</select></label>';
  }).join('')).join('');
  const finance=canFinance?
    checkbox(t,draft,'finance','我需要核算经营利润和家庭自由预算。','Calculate operating profit and household free budget.')+
    '<fieldset class="bd-annual-finance" data-annual-finance-fields'+(!checked(draft,'finance')?' disabled':'')+'>'+
    '<legend>'+t('金额、台账及量价单位','Currency, ledgers and price units')+'</legend><p>'+
    t('项目原币标签：','Input currency label: ')+' <code>'+esc(currency)+'</code>. '+
    t('请查原始账目，不能按表名推断单位。','Confirm units from the underlying ledger instead of inferring them from table names.')+'</p>'+
    '<div class="bd-annual-fields"><label>'+t('币种口径','Currency interpretation')+'<select name="currency-mode">'+
    [['','请选择','Choose'],['declared-three-letter-code','已核实的三位币种','Known 3-letter currency'],
    ['literal-source-only','原币标签，不折汇','Source label; no conversion']].map(([v,zh,en])=>'<option value="'+v+'"'+
      select(value(draft,'currency-mode'),v)+'>'+t(zh,en)+'</option>').join('')+'</select></label><label>'+
    t('按原样输入币种标签','Type the exact input currency label')+'<input type="text" name="currency-source" autocomplete="off" maxlength="80" value="'+
      esc(value(draft,'currency-source'))+'"></label></div>'+
    checkbox(t,draft,'no-other-ledgers','我确认：金额采用这个币种，收支均在当前年度表内，没有另行的费用或收入台账。',
      'All monetary fields use this currency. Relevant costs and receipts are in this model year, with no separate ledger.')+
    qualifiers+'<div class="bd-annual-fields">'+costs+'</div></fieldset>':
    '<p class="fd-alert warning" data-annual-finance-unavailable>'+
      (tooMany?t('预览最多核对 250 条肥料及农药单位。仍可核算工时。',
        'This preview can check units for up to 250 fertilizer and pesticide rows. Labour is still available.'):
        t('原币标签为空，不能核算金额。','No source currency label; financial results are unavailable.'))+'</p>';
  return '<div class="bd-annual" data-fd-annual><section class="fd-panel bd-study-card bd-annual-panel">'+heading+
    '<form data-annual-form method="dialog"><fieldset'+one+'><legend>'+t('1. 核对用工范围','1. Confirm the labour scope')+
    '</legend><details class="bd-study-details"><summary>'+t('查看已导入的 24 张表及记录数','Review the 24 imported tables and row counts')+
    '</summary>'+counts+'</details>'+scope+'</fieldset><fieldset'+one+'><legend>'+t('2. 金额（可选）','2. Finances (optional)')+
    '</legend>'+finance+'</fieldset><div class="fd-buttons"><button type="submit" class="primary" data-annual-run'+
    (state.pending||!checked(draft,'coverage')||(blank.length&&!checked(draft,'blank-casual'))?' disabled':'')+'>'+
    t('核算当前项目','Run annual accounting')+'</button></div></form>'+docs+'</section><div data-annual-feedback aria-live="polite">'+
    annualFeedback(state,lang,t)+'</div></div>';
}
