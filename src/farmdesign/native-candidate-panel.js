/** Optional, isolated review inside Land limits. Never commits an edit, queues a search
 * or shares trial declarations with the main accounting page. */
import {download,esc} from '../utils.js';
import {digest,TABLES} from './document.js';
import {fieldPair} from './i18n.js';
import {inspectDecisionSpace,activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {reviewTrialWithObjectives,withdrawObjectiveBranch,objectiveBranch,OM_GOAL,GHG_GOAL} from './native-objective-review.js';
import {objectiveFields,objectiveDeclaration} from './native-objective-forms.js';
import {decisionMeasurementUnit,countIndicatorRoles,savedBalanceFields,savedResidualFields} from './native-candidate-review.js';
import {REGULAR_LABOUR_POINTER,CASUAL_LABOUR_POINTER,HOUSEHOLD_LEISURE_POINTER,isAnnualLabourBound}
  from './annual-regular-constraint.js';
import {PROFIT_POINTER} from './annual-profit-constraint.js';
import {herdAnnualPanel,emptyHerdAnnual,refreshHerdAnnualForm,herdAnnualDeclaration,runHerdAnnualTrial} from './annual-herd-panel.js';
import {annualEligibility,annualPanel,emptyAnnual,refreshAnnualForm,annualDraft,annualDeclaration,runAnnualTrial} from './annual-structure-panel.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from './annual-feed-intake.js';
import {energyRequired,energyReady,energyDeclaration,renderEnergyPanel} from '../../farmdesign-feed/energy-panel.js';

const table=(titles,body)=>'<div class="fd-table-scroll bd-annual-result-table"><table><thead><tr>'+
  titles.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const details=(title,body)=>'<details class="bd-study-details"><summary>'+esc(title)+'</summary>'+body+'</details>';
const readings={
  'goal-value':['试算值','Trial value'],
  'unrecorded-goal-weight':['目标权重未记录','Goal weight not recorded'],
  'not-confirmed':['待确认','Not confirmed'],
  'unsupported-goal':['该目标尚未核算','Goal not evaluated'],
  'zero-dm':['购肥量非零，干物率为零','Positive fertilizer purchase with zero dry matter'],
  'digestate-om':['消化液有机质待核对','Check digestate organic matter'],
  'crop-methane':['活跃作物的甲烷排放因子缺失或无效','Missing or invalid methane factor for an active crop'],
 'crop-humification':['还田作物产品的腐殖系数缺失或无效','Missing or invalid humification coefficient for a returned crop product'],
  'field-burning':['暂不核算田间焚烧排放','Field burning pathway not covered'],
  'ghg-input':['排放数据不全','Incomplete emissions inputs'],
  'om-input':['有机质数据不全','Incomplete organic matter inputs'],
  'residual-not-confirmed':['待核对土壤收支残差','Confirm soil budget residuals'],
  'residual-outside-scope':['该项目无法核对土壤残差限值','Soil residual limits unavailable for this project'],
  'loss-zero-dm':['已购肥料的干物率为零','Positive fertilizer purchase with zero dry matter'],
  'loss-field-fertilizer':['项目含分田块施肥记录','Project includes field-specific fertilizer applications'],
  'loss-purchase':['肥料购入量或组成不全','Missing fertilizer purchases or composition'],
  'loss-uptake':['作物养分吸收待核对','Check crop nutrient uptake'],
  'loss-excretion':['畜群养分排出待核对','Check herd excretion'],
  'loss-digester':['作物发酵与消化液待核对','Check crop digestion and digestate'],
  'loss-direct':['直接还土量待核对','Check direct crop returns'],
  'loss-fertilizer-n':['购肥施用时氮挥发待核对','Check N volatilization from applied fertilizer'],
  'loss-pools':['粪肥储存与施用待核对','Check manure storage and application'],
  'loss-reconciliation':['土壤收支分项未核平','Soil budget components do not reconcile'],
  'balance-not-confirmed':['待核对养分收支','Confirm farm nutrient balances'],
  'balance-outside-scope':['该项目无法核对收支限值','Balance limits unavailable for this project'],
  'gate-zero-DM':['已购肥料的干物率为零','Positive fertilizer purchase with zero dry matter'],
  'gate-no-purchases':['缺少肥料购入台账','Missing fertilizer purchase ledger'],
  'gate-animal-ledger':['饲料与畜产品养分待核对','Check feed and animal-product nutrients'],
  'gate-component-unavailable':['养分流量或含量不全','Missing quantity or composition'],
  'within':['区间内','Within'],'below':['低于下限','Below minimum'],'above':['高于上限','Above maximum'],
  'unverified':['未核对','Unchecked'],'unsupported-exact-mode':['精确值规则，只读','Exact mode, read-only'],
  'derived-herd-size':['后备畜群头数，只读','Derived herd size, read-only'],
  'objective-only':['仅目标','Objective only'],'unsupported-output':['未接入','Not connected'],
  'annual-labour-not-confirmed':['待核对用工','Confirm labour'],'annual-profit-not-confirmed':['待核对收支','Confirm finances'],
  'intake-not-confirmed':['待核对采食量','Confirm intake'],'energy-not-confirmed':['待核对能量与蛋白','Confirm energy and protein'],
  'ambiguous-boundary':['临界值待核对','Near boundary'],'undefined-measurement':['无法计算','Undefined'],
  'undefined-frequency':['轮作总面积为零','Zero rotation area']
};
const issues={
  'no-positive-crop-energy':['没有可核算的正值作物发酵产能。','No supported positive crop digestion energy.'],
  'manure-or-wood':['该项目含粪肥能源用途，不能按单一作物底物核算。','Manure energy use precludes a crop-only energy total.'],
  'crop-burning-or-wood':['该项目含焚烧或薪柴，不能按作物发酵核算总量。','Burning or fuelwood precludes a crop-digestion-only total.'],
  'unallocated-energy-product':['完全自给的产品尚未分配用途。','A self-supplied product has no allocation.'],
  'unallocated-self-supply':['完全自给的产品尚未分配用途，无法核对利润。','An unallocated self-supplied product prevents a profit check.'],
  'unrecorded-goal-weight':['未记录该目标权重，未核算目标值。','The objective weight is missing; the goal remains unchecked.'],
  'missing-currency':['项目没有填写币种。','The project has no currency.'],
  'manure-dm-recipient':['请核对接收垫料和饲喂前损耗的粪池。','Check the pool receiving bedding and pre-intake losses.'],
  'incomplete-objective-form':['请逐项核实本次试算的目标口径。','Check every declaration for these trial goals.'],
  'transfer-area':['请核对本次试算的全年全场面积（ha）。','Check the annual farm area in this trial (ha).'],
  'incomplete-residual-declaration':['请逐项核对土壤收支、各项符号及每公顷年度限值。','Confirm the complete soil budget, signed terms and annual limits per hectare.'],
  'loss-bedding':['请核对垫料、饲喂损耗及接收粪池。','Check bedding, feed losses and the receiving manure pool.'],
  'loss-profile':['请核对饲料消化率及畜群排出量。','Check feed digestibility and herd excretion.'],
  'loss-input':['请核对作物还田、粪肥及土壤收支记录。','Check crop returns, manure and soil budget records.'],
  'incomplete-balance-declaration':['请逐项核对，并另行确认按每公顷每年设定的限值。','Check the inputs and separately confirm the per-hectare annual basis of the limits.'],
  'gate-animals':['请核对畜群在场时间、粪肥去向和分配比例。','Check livestock hours and manure destinations and shares.'],
  'gate-paths':['此项不含焚烧、薪柴和额外交易。','This check excludes burning, fuelwood and additional transactions.'],
  'gate-input':['请核对全场购入、外供和家庭消费记录。','Check farm purchases, exports and household use.'],
  'transfer-feed-shortage':['畜产品返饲量超过可用自产量。','Refeeding exceeds available on-farm animal production.'],
  'transfer-DM':['有产出或使用记录的畜产品缺少有效干物率。','An animal product with positive fresh mass lacks a valid dry matter percentage.'],
  'invalid-decision-value':['检查可调区间、单位及畜群头数。','Check bounds, units and integer headcounts.'],
  'replacement-tie':['后备头数恰好处于半头边界，取整规则尚未核定。','Rounding at half a replacement head is not verified.'],
  'replacement-link':['缺少后备畜群关系。','Missing replacement relationship.'],
  'different-price-basis':['数量单位必须与单价分母一致。','Quantity and unit-price bases must match.'],
  'no-cost-input':['请先核对币种和各笔费用的量价单位。','Confirm currency and the cost units before checking profit.'],
  'scope-too-large':['当前项目超过交互试算的规模上限。','The project exceeds this interactive review’s size limits.']
};
const read=(t,key)=>t(...(Object.hasOwn(readings,key)?readings[key]:readings.unverified));
const num=value=>Number.isFinite(value)?String(value):'—';

function variables(doc,space,t){
  const names=table=>new Map((doc.tables[table]||[]).map(r=>[r[table==='ROT'?'RotID':'CrpID'],r.Name]));
  const rotations=names('ROT'),crops=names('CRP');
  const body=space.rows.map(v=>{
    const item=doc.tables[v.table][v.position];
    const name=v.table==='RCR'?[rotations.get(item.RotID)||'#'+item.RotID,crops.get(item.CrpID)||'#'+item.CrpID].join(' · '):item.Name;
    const label=[t(...fieldPair(v.table,v.field)),name,v.table+' #'+v.objectId].filter(Boolean).join(' · ');
    const unit=v.unit==='relative-weight'?t('分配权重','Allocation weight'):v.unit==='fraction'?t('比例','Fraction'):decisionMeasurementUnit(v.unit);
    const control=v.blocked?esc(read(t,v.blocked)):'<input type="number" required data-fdr-value="'+v.id+
      '" aria-label="'+esc(label)+'" step="'+(v.unit==='head'?'1':'any')+'" min="'+v.minimum+'" max="'+v.maximum+
      '" value="'+v.original+'">';
    return '<tr><th scope="row"><label>'+esc(label)+'</label><br><small>DVR '+v.id+' · '+esc(unit)+'</small></th>'+
      '<td>'+num(v.original)+(v.original<v.minimum||v.original>v.maximum?'<br><b>'+t('超出范围','Outside')+'</b>':'')+'<br><small>'+num(v.minimum)+' – '+num(v.maximum)+'</small></td><td><div class="bd-annual-fields"><label>'+
      control+'</label></div></td></tr>';
  }).join('');
  return '<form data-fdr-input method="dialog" novalidate>'+table([t('可调变量','Decision'),t('原值及范围','Saved / range'),t('试算值','Trial')],body)+
    '<div class="fd-buttons"><button type="submit" class="primary" data-fdr-check>'+t('核对试算输入','Check trial inputs')+
    '</button><button type="button" data-fdr-reset>'+t('还原原值','Restore saved values')+'</button></div></form>';
}

function outcomeName(v,t){
  if(v.key===PROFIT_POINTER)return t('经营利润','Operating profit');
  if(v.key===REGULAR_LABOUR_POINTER)return t('常规用工余缺','Regular labour balance');
  if(v.key===CASUAL_LABOUR_POINTER)return t('临时用工余缺','Casual labour balance');
  if(v.key===HOUSEHOLD_LEISURE_POINTER)return t('家庭闲暇','Household leisure');
  if(v.entity==='SumArea'&&v.variable==='Area')
    return v.name==='Farm'?t('全场面积','Total area'):v.name+' · '+t('轮作面积','Rotation area');
  if(v.entity==='Area'&&v.variable==='Frequency')return v.name+' · '+t('作物组面积占比','Crop group share');
  if(v.entity==='sFeed'&&['GrazingPeriod.Deviation','NonGrazingPeriod.Deviation'].includes(v.name)){
    const period=v.name==='GrazingPeriod.Deviation'?t('放牧期','Grazing'):t('非放牧期','Non-grazing');
    const kind={EDM:['采食量偏差','Intake deviation'],STR:['结构偏差','Structure deviation'],
      TDN:['能量偏差','Energy deviation'],CP:['蛋白偏差','Protein deviation']};
    if(Object.hasOwn(kind,v.variable))return period+' · '+t(...kind[v.variable]);
  }
  if(v.entity==='sNPK'&&['N','P','K'].includes(v.variable)){
    if(v.name==='NutrientFlow.SoilLosses')return t('土壤收支残差','Soil budget residual')+' · '+v.variable;
    if(v.name==='NutrientFlow.Balance')return t('全场养分收支','Farm nutrient balance')+' · '+v.variable;
  }
  if(v.key==='OrganicMatter:Organic matter balance:Balance')return t('有机质平衡','Organic matter balance');
  if(v.key==='EnergyFlow:EnergyProduction:TotalEnergyProduced')return t('能源总产量','Total energy produced');
  if(v.key==='GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa')
    return t('每公顷温室气体排放量','Greenhouse gas emissions per ha');
  return v.name+' · '+v.variable;
}

function measurement(v,t){
  if(v.value===null)return '';
  const used=v.value,short=Number(used.toPrecision(6));
  const sameSide=Math.sign(short-v.minimum)===Math.sign(used-v.minimum)&&Math.sign(short-v.maximum)===Math.sign(used-v.maximum);
  const shown=Number.isFinite(short)&&sameSide&&short!==used?'≈ '+num(short):num(used);
  const unit=v.unit==='fraction'?t('比例','fraction'):v.unit;
  return '<span title="'+esc(num(used)+' '+v.unit)+'">'+shown+' '+esc(unit)+'</span><br>';
}

function outcomes(r,t,objectives){
  const c=r.counts,goals=new Map(objectives?.rows.map(v=>[v.id,v]));
  const summary=objectives?.counts;
  const body=r.rows.map(v=>{
    const role=[v.constraint?t('约束','Limit'):'',v.objective?(v.direction==='max'?t('最大化','Maximize'):t('最小化','Minimize')):''].filter(Boolean).join(' · ');
    const label=outcomeName(v,t);
    const range=v.constraint?num(v.minimum)+' – '+num(v.maximum):'—';
    const g=goals.get(v.id),only=g&&!v.constraint;
    const value=measurement(only?{...v,unit:g.unit,value:g.value}:v,t);
    const state=only?g.reason||'goal-value':v.reason||v.status;
    return '<tr data-fdr-output="'+v.id+'"><th scope="row" title="'+esc(v.key)+'">'+esc(label)+'<br><small>OUV '+v.id+' · '+esc(role)+'</small></th>'+
      '<td>'+range+'</td><td>'+value+'<strong>'+esc(read(t,state))+'</strong></td></tr>';
  }).join('');
  return '<p data-fdr-report><b>'+t('本次调整 '+r.changedCount+' 项；已核对 '+c.checked+' / '+c.constraints+' 项约束。',
    r.changedCount+' edits. Checked '+c.checked+' / '+c.constraints+' limits.')+'</b> '+
    t('区间内 '+c.within+'，低于下限 '+c.below+'，高于上限 '+c.above+'，未核对 '+c.unverified+'。',
      c.within+' within, '+c.below+' below, '+c.above+' above, '+c.unverified+' unchecked.')+' '+
    (c.objectives?t(c.objectives+' 项目标中，'+c.dual+' 项同时设有约束。',c.dual+' of '+c.objectives+' objectives also have limits.'):'')+'</p>'+
    (summary?'<p data-fdr-goal-summary>'+t('目标值 '+summary.measured+' / '+summary.objectives+'，其中 '+summary.sharedWithLimits+' 项与已核对的约束共用数值。未核算的目标不按零计。',
      'Objective values: '+summary.measured+' / '+summary.objectives+'. '+summary.sharedWithLimits+' also serve as checked limits. Missing values are not zeros.')+'</p>':'')+
    table([t('指标及用途','Indicator and role'),t('原定区间','Saved range'),t('核对结果','Result')],body)+
    '<div class="fd-buttons"><button data-fdr-report-download type="button">'+t('导出本次核对记录','Download review')+
    '</button>'+(summary?'<button data-fdr-goal-download type="button">'+t('导出本次目标值','Download objective values')+'</button>':'')+
    (r.changedCount?'<button data-fdr-copy type="button">'+t('导出试算输入副本','Download trial input copy')+'</button>':'')+'</div>';
}

function intakeForm(doc,t){
  const active=new Set(doc.tables.RCR.filter(r=>r.Area>0).map(r=>r.CrpID)),products=new Set(doc.tables.PRD.map(r=>r.CrpID));
  const missing=doc.tables.CRP.filter(r=>active.has(r.CrpID)&&!products.has(r.CrpID));
  if(missing.length>250)return {html:'<p>'+t(...issues['scope-too-large'])+'</p>'};
  const checkbox=(key,label)=>'<label class="bd-annual-check"><input required type="checkbox" name="'+key+'"><span>'+esc(label)+'</span></label>';
  const counts=Object.fromEntries(Object.keys(TABLES).map(k=>[k,doc.tables[k].length]));
  const html='<form method="dialog" data-fdr-intake><fieldset><legend>'+t('采食量与结构','Intake and structure')+'</legend>'+
    '<p>'+Object.entries(counts).map(([k,n])=>k+' '+n).join(' · ')+'</p>'+
    checkbox('coverage',t('已核对 24 张表（含空表），属于同一农场和同一模拟年。','All 24 tables, including empty ones, cover this farm and year.'))+
    checkbox('units',t('面积按公顷、活重按千克/头、作物年产量按鲜重千克/公顷。作物饲喂量按年干重千克或自给分配权重，畜产品按年鲜重千克。已核对干物率、损耗百分数、非放牧期比例及采食和结构系数。',
      'I checked ha, kg live weight/head, annual crop yield in fresh kg/ha, crop feed in dry kg/year or self-supply weights, animal feed in fresh kg/year, dry-matter and loss percentages, non-grazing fractions, intake and structure factors.'))+
    checkbox('periods',t('已核对 365 天模拟年的放牧天数，没有场外时段。','I checked the grazing days in the 365-day year and no off-farm periods apply.'))+
    missing.map(r=>checkbox('no-product-'+r.CrpID,t('确认无产品记录的作物：','Confirmed crop without a product entry: ')+(r.Name||r.CrpID))).join('')+
    '</fieldset><div class="fd-buttons"><button type="submit" data-fdr-intake-check>'+t('核对采食量与结构','Check intake and structure')+'</button></div></form><div data-fdr-energy></div>';
  return {html,declare:form=>{
    check(form.checkValidity()&&[...form.querySelectorAll('input')].every(el=>el.checked),'feed-coverage-unconfirmed');
    return {schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
      tableCounts:counts,certifiedNoProductCropIds:missing.map(c=>c.CrpID)};
  }};
}

async function nutrientForm(doc,t,branch){
  const soil=branch==='residual';
  const fields=await (soil?savedResidualFields:savedBalanceFields)(doc);
  if(!fields)return '';
  // The optional per-ha consent on the nutrient page is mandatory for this
  // specific action. No area or checkbox is prefilled, including after edits.
  const title=soil?t('土壤氮磷钾收支残差','Soil N, P and K budget residuals'):
    t('全场氮磷钾收支','Whole-farm N, P and K balances');
  const action=soil?t('核对土壤残差限值','Check soil residual limits'):t('核对养分收支限值','Check nutrient balance limits');
  const help=soil?
    t('土壤输入扣除作物净吸收和侵蚀。正值为盈余，负值为缺口，单位为 kg 元素/ha/年。',
      'Soil inputs less net crop uptake and erosion. Positive values are surpluses, negative values deficits, in kg of element/ha/year.'):
    t('按全场输入减输出，除以本次试算的全场面积。只核对项目已设上下限的元素。',
      'Farm inputs minus outputs, divided by trial farm area. Only elements with enabled limits are checked.');
  return '<form method="dialog" data-fdr-'+branch+' autocomplete="off"><fieldset><legend>'+
    title+'</legend><p>'+help+'</p>'+
    fields.map(f=>{
      const label=esc(t(...f.label)),name=esc(f.key);
      return f.number?
        '<div class="bd-annual-fields"><label>'+label+'<input type="number" required min="0" step="any" name="'+name+'"></label></div>':
        '<label class="bd-annual-check"><input type="checkbox" required name="'+name+'" value="confirmed"><span>'+label+'</span></label>';
    }).join('')+
    '</fieldset><div class="fd-buttons"><button type="submit">'+action+'</button></div></form>';
}

function objectiveForm(doc,t,branch){
  const environment=branch==='environment';
  const keys=activeIndicators(doc).filter(r=>objectiveBranch(r)===branch).map(r=>r.key);
  const label=environment?[keys.includes(OM_GOAL)?t('有机质收支','OM balance'):null,
    keys.includes(GHG_GOAL)?t('温室气体排放','GHG emissions'):null].filter(Boolean).join(' · '):
    t('作物发酵产能','Crop digestion energy');
  const spec=objectiveFields(doc,branch);
  if(spec.blocked){
    const reason=Object.hasOwn(issues,spec.blocked)?t(...issues[spec.blocked]):
      t('请核对全年种养台账和场内粪肥去向。','Check the full crop, herd and manure ledgers.');
    return '<p>'+esc(label)+'：'+esc(reason)+'</p>';
  }
  const action=environment?t('核算环境目标值','Calculate environmental goals'):
    t('核算作物发酵产能','Calculate crop digestion energy');
  const help=environment?t('按全场面积核算每公顷年度值。此处不核对土壤或全场养分限值。',
    'Use the full farm area for annual values per hectare. Soil and farm nutrient limits are separate.'):
    t('按投料量、甲烷体积和低位热值计算全年产能（MJ/年），不含饲料能量。',
    'Use substrate amounts, methane volume and lower heating value. Annual production in MJ, not feed energy.');
  const counts=Object.entries(doc.tables).map(([k,rows])=>k+' '+rows.length).join(' · ');
  const body='<form method="dialog" data-fdr-goal="'+branch+'" autocomplete="off"><fieldset><legend>'+esc(label)+
    '</legend><p>'+esc(help)+'</p><p>'+esc(counts)+'</p>'+
    spec.fields.map(f=>{
      const name=esc(f.key),text=esc(t(...f.label));
      return f.number?'<div class="bd-annual-fields"><label>'+text+'<input required type="number" step="any" min="0" name="'+name+'"></label></div>':
        '<label class="bd-annual-check"><input required type="checkbox" name="'+name+'" value="confirmed"><span>'+text+'</span></label>';
    }).join('')+
    '</fieldset><div class="fd-buttons"><button type="submit">'+esc(action)+'</button></div></form>';
  return details(label,body);
}

async function confirmationForms(doc,r,t){
  const keys=new Set(r.rows.filter(v=>v.constraint).map(v=>v.key));
  const eligible=!annualEligibility(doc),sections=[];
  const goalKeys=new Set(r.rows.map(objectiveBranch).filter(Boolean));
  const feed=r.rows.some(v=>v.constraint&&v.entity==='sFeed')&&doc.provenance?.version==='4.21.7.0'&&
    doc.runtimeOptions?.networkMetrics==='None'&&Object.keys(TABLES).every(k=>Array.isArray(doc.tables[k]));
  const labourKeys=new Set(r.rows.filter(v=>isAnnualLabourBound(v)||objectiveBranch(v)==='herdRun').map(v=>v.key));
  if(eligible&&labourKeys.size){
    const names={
      [REGULAR_LABOUR_POINTER]:['核对常规用工','Check regular labour'],
      [CASUAL_LABOUR_POINTER]:['核对临时用工','Check casual labour'],
      [HOUSEHOLD_LEISURE_POINTER]:['核对家庭闲暇','Check household leisure']
    };
    const name=labourKeys.size===1?names[[...labourKeys][0]]:['核对年度用工与家庭闲暇','Check annual labour and household leisure'];
    sections.push(details(t(...name),herdAnnualPanel(doc,emptyHerdAnnual(),'en',t)));
  }
  if(eligible&&(keys.has(PROFIT_POINTER)||goalKeys.has('profitRun')))sections.push(details(t('核对经营利润（须确认收支）','Check profit (financial confirmation required)'),
    annualPanel(doc,emptyAnnual(),'en',t)));
  const intake=feed?intakeForm(doc,t):null;
  if(intake)sections.push(details(t('核对饲料偏差','Check feed deviations'),intake.html));
  if(r.rows.some(v=>v.reason==='balance-not-confirmed')){
    const html=await nutrientForm(doc,t,'balance');
    if(html)sections.push(details(t('核对养分收支限值','Check nutrient balance limits'),html));
  }
  if(r.rows.some(v=>v.reason==='balance-outside-scope')){
    sections.push('<p>'+t('养分收支限值需同一农场全年的作物、畜群、畜产品和家庭台账。',
      'Balance limits require annual crop, herd, animal-product and household records for the same farm.')+'</p>');
  }
  if(r.rows.some(v=>v.reason==='residual-not-confirmed')){
    const html=await nutrientForm(doc,t,'residual');
    if(html)sections.push(details(t('核对土壤残差限值','Check soil residual limits'),html));
  }
  if(r.rows.some(v=>v.reason==='residual-outside-scope')){
    sections.push('<p>'+t('土壤残差需另核对消化率、接收垫料的粪池和土壤收支分项。',
      'Soil residuals also require digestion, a receiving pool for bedding and soil budget components.')+'</p>');
  }
  for(const branch of ['cropEnergy','environment']){
    if(goalKeys.has(branch)){
      try{sections.push(objectiveForm(doc,t,branch));}
      catch{sections.push('<p>'+t('目标值需要完整的年度输入。','Objective values require complete annual inputs.')+'</p>');}
    }
  }
  return {intake,html:sections.length?'<p>'+t('按本次试算输入逐项确认，修改试算值后须重新核对。','Confirm the trial data below. Edits clear these confirmations.')+'</p>'+sections.join(''):''};
}

export async function mountDecisionReview(root,doc,t,signal,selectedLand){
  const space=inspectDecisionSpace(doc);
  check(space.rows.length<=256&&activeIndicators(doc).length<=512&&(doc.tables.RCR?.length??0)<=2000,'scope-too-large');
  const inputDigest=await digest(doc);
  if(signal.aborted)return;
  root.innerHTML='<p>'+t('按项目声明的上下限试改面积、畜群或其他投入，仅生成独立副本。结果不改写原项目，不判断全场可行性，也不排序。',
    'Try declared changes to areas, herds or other inputs in a separate copy. The original is unchanged. No whole-farm feasibility verdict or ranking.')+'</p>'+
    (selectedLand&&space.rows.some(v=>!v.blocked&&v.pointer==='RotationCrop.Area')?
      '<div class="fd-buttons"><button type="button" data-fdr-use-land>'+t('复制上方所选面积组合','Copy the selected areas from above')+
        '</button></div><p>'+t('仅替换下表面积，保留其他试算值。更换上方组合后需重新复制。',
          'Only trial areas are replaced. Other edits are kept. Copy again to use a different combination.')+'</p>':'')+
    variables(doc,space,t)+'<p role="status" data-fdr-note></p><div data-fdr-forms></div><div data-fdr-results></div>'+
    '<footer><a href="./docs/FARMDESIGN_SAVED_DECISIONS.md" target="_blank" rel="noopener noreferrer">'+
    t('试算范围与核对方法','Scope and checks')+'</a> · <a href="./docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md" target="_blank" rel="noopener noreferrer">'+
    t('目标值的口径','Objective definitions')+'</a></footer>';
  const find=s=>root.querySelector(s),note=find('[data-fdr-note]'),input=find('[data-fdr-input]'),
    forms=find('[data-fdr-forms]'),results=find('[data-fdr-results]');
  const live=id=>!signal.aborted&&id===revision;
  let revision=0,current=null,request=null,evidence={},inputs=null,scope=null;
  function clear(){
    revision++;note.textContent='';current=null;results.replaceChildren();setBusy(false);
  }
  function invalidate(){
    clear();request=null;inputs=null;scope=null;evidence={};forms.replaceChildren();
  }
  function values(){
    const changes=[];
    for(const v of space.rows){
      if(v.blocked)continue;
      const el=input.querySelector('[data-fdr-value="'+v.id+'"]');
      check(Number.isFinite(el.valueAsNumber)&&(el.valueAsNumber===v.original||el.checkValidity()),'invalid-decision-value');
      if(el.valueAsNumber!==v.original)changes.push({id:v.id,value:el.valueAsNumber,unit:v.unit});
    }
    return {inputDigest,farmId:doc.farmId,changes};
  }
  function fail(e){
    note.textContent=Object.hasOwn(issues,e?.code)?t(...issues[e.code]):
      t('本项未完成，请检查输入、声明及支持范围。','Check inputs, confirmations and the supported scope.');
  }
  async function run(form){
    if(form===input)invalidate();else withdraw(form);
    const id=revision;
    setBusy(true);
    note.textContent=t('核对中…','Checking…');
    try{
      if(form===input)request=values();
      check(request,'missing-trial');
      const next={...evidence};
      if(form!==input){
        const trial=inputs.doc;
        if(form.matches('[data-herd-annual-form]')){
          next.herdRun=await runHerdAnnualTrial(trial,herdAnnualDeclaration(trial,annualDraft(form)));
        }else if(form.matches('[data-annual-form]')){
          const declaration=annualDeclaration(trial,annualDraft(form));
          check(declaration.finance,'no-cost-input');
          next.profitRun=await runAnnualTrial(trial,declaration);
        }else if(form.matches('[data-fdr-goal]')){
          const branch=form.dataset.fdrGoal;
          check(form.checkValidity(),'incomplete-objective-form');
          next[branch]=await objectiveDeclaration(trial,branch,Object.fromEntries(new FormData(form)),inputs.hash);
        }else if(form.matches('[data-fdr-intake]')){
          next.feed={sourceInputDigest:inputs.hash,intake:inputs.intake.declare(form)};
        }else if(form.matches('[data-fdr-balance]')){
          next.balance={sourceInputDigest:inputs.hash,claims:Object.fromEntries(new FormData(form))};
        }else if(form.matches('[data-fdr-residual]')){
          next.residual={sourceInputDigest:inputs.hash,claims:Object.fromEntries(new FormData(form))};
        }else if(form.id==='fd-feed-energy-confirm'){
          check(scope&&next.feed,'feed-coverage-unconfirmed');
          next.feed={...next.feed,energy:energyDeclaration(scope,new Set(new FormData(form).keys()))};
        }else return;
      }
      if(!live(id))return;
      const checked=await reviewTrialWithObjectives(doc,request,next);
      if(!live(id))return;
      const {document:trial,review:r}=checked;
      if(form===input){
        const prepared=await confirmationForms(trial,r,t);
        if(!live(id))return;
        inputs={...prepared,doc:trial,hash:r.editedInputDigest,baseline:r.rows,goalBase:checked.objectives};
        forms.innerHTML=inputs.html;
        // These independent forms use the annual contracts for this copy only.
        const btn=find('[data-annual-run]');
        if(btn)btn.textContent=t('核对经营利润','Check operating profit');
      }else if(form.matches('[data-fdr-intake]')){
        const box=find('[data-fdr-energy]');
        box.replaceChildren();scope=null;
        if(r.rows.some(v=>v.reason==='energy-not-confirmed')){
          try{
            const {describeAnnualFeedEnergy}=await import('./annual-structure.js');
            if(!live(id))return;
            const mode=describeAnnualFeedEnergy(trial,next.feed.intake);
            check(energyRequired(mode).length<=252,'scope-too-large');
            box.innerHTML=renderEnergyPanel({scope:mode,confirmed:new Set(),report:null,busy:false,error:''},
              trial,true,{t,esc});
            const link=box.querySelector('a');
            if(link)link.setAttribute('href','./docs/FARMDESIGN_ANNUAL_FEED_ENERGY.md');
            for(const el of box.querySelectorAll('label'))el.classList.add('bd-annual-check');
            scope=mode;
          }catch{
            box.textContent=t('能量及蛋白未核对。','Energy and protein remain unchecked.');
          }
        }
      }
      evidence=next;current=checked;
      results.innerHTML=outcomes(r,t,checked.objectives);
      note.textContent=t('已核对 '+r.counts.checked+' / '+r.counts.constraints+' 项约束。详见下表。',
        'Checked '+r.counts.checked+' / '+r.counts.constraints+' limits. See the table below.');
    }catch(e){if(live(id))fail(e);}
    finally{if(live(id))setBusy(false);}
  }
  function setBusy(busy){
    results.setAttribute('aria-busy',String(busy));
    for(const btn of results.querySelectorAll('button'))btn.disabled=busy;
  }
  // Keep only independent, previously checked branches for this same trial.
  // A failed new check or a withdrawn declaration must not hide land results
  // or restore the previous value of the failed branch.
  function withdraw(form){
    revision++;note.textContent='';
    let stale,branch;
    if(form.matches('[data-herd-annual-form]')){
      delete evidence.herdRun;stale=['labour'];branch='herdRun';
    }else if(form.matches('[data-annual-form]')){
      delete evidence.profitRun;stale=['profit'];branch='profitRun';
    }else if(form.matches('[data-fdr-balance]')){
      delete evidence.balance;stale=['balance'];branch='balance';
    }else if(form.matches('[data-fdr-goal]')){
      branch=form.dataset.fdrGoal;
      if(branch==='cropEnergy'||branch==='environment')delete evidence[branch];
    }else if(form.matches('[data-fdr-residual]')){
      delete evidence.residual;stale=['residual'];
    }else if(form.matches('[data-fdr-intake]')){
      delete evidence.feed;stale=['intake','energy'];scope=null;
      find('[data-fdr-energy]').replaceChildren();
    }else if(form.id==='fd-feed-energy-confirm'){
      if(evidence.feed)delete evidence.feed.energy;
      stale=['energy'];
    }
    const active=current?.review,targets=current?.objectives;
    const discard=active&&stale&&active.sources.some(s=>stale.includes(s.group));
    const dropTarget=branch&&targets?.rows.some(r=>r.evidenceDigest&&
      objectiveBranch({...r,objective:true,constraint:r.alsoLimit})===branch);
    if(discard||dropTarget){
      stale=stale||[];
      const affected={'annual-labour-not-confirmed':'labour','annual-profit-not-confirmed':'profit',
        'intake-not-confirmed':'intake','energy-not-confirmed':'energy','balance-not-confirmed':'balance',
        'residual-not-confirmed':'residual'};
      const rows=active.rows.map((r,i)=>{
        const saved=inputs.baseline[i];
        return stale.includes(r.group||affected[saved.reason])?saved:r;
      });
      const sources=active.sources.filter(s=>!stale.includes(s.group));
      const view={...active,sources,rows,counts:countIndicatorRoles(rows)};
      const objectives=dropTarget?withdrawObjectiveBranch(targets,inputs.goalBase,branch):targets;
      current={...current,review:view,objectives};
      results.innerHTML=outcomes(view,t,objectives);
    }
    setBusy(false);
  }
  function changed(event){
    event.stopPropagation();
    const form=event.target.form;
    if(!form)return;
    if(form===input){invalidate();return;}
    withdraw(form);
    if(form.matches('[data-herd-annual-form]'))refreshHerdAnnualForm(form);
    else if(form.matches('[data-annual-form]'))refreshAnnualForm(form);
    else if(form.id==='fd-feed-energy-confirm')
      form.querySelector('button').disabled=!energyReady(scope,new Set(new FormData(form).keys()));
  }
  for(const type of ['input','change'])root.addEventListener(type,changed,{signal});
  root.addEventListener('submit',event=>{
    event.stopPropagation();event.preventDefault();run(event.target);
  },{signal});
  root.addEventListener('click',event=>{
    event.stopPropagation();
    const btn=event.target.closest('button');if(!btn)return;
    if(btn.matches('[data-fdr-reset]')){input.reset();run(input);return;}
    if(btn.matches('[data-fdr-use-land]')){
      const trial=selectedLand();
      if(!trial){
        note.textContent=t('请先在上方完成试算并选择面积组合。','Run the land probe and select a combination first.');
        return;
      }
      // This is a one-time copy of an already checked point from the same mounted
      // project. Retain non-land edits, then revalidate the entire sparse request.
      for(const v of space.rows){
        if(v.blocked||v.pointer!=='RotationCrop.Area')continue;
        input.querySelector('[data-fdr-value="'+v.id+'"]').value=trial.tables.RCR[v.position].Area;
      }
      run(input);return;
    }
    if(!current)return;
    const name='farmdesign-'+doc.farmId;
    if(btn.matches('[data-fdr-copy]')&&current.review.changedCount)
      download(name+'-trial-input.json',JSON.stringify(current.document,null,2));
    if(btn.matches('[data-fdr-goal-download]')&&current.objectives)
      download(name+'-objective-values.json',JSON.stringify(current.objectives,null,2));
    if(btn.matches('[data-fdr-report-download]'))
      download(name+'-decision-review.json',JSON.stringify(current.review,null,2));
  },{signal});
  await run(input);
}
