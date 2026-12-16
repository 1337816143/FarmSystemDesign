/** Separate view and confirmations for the optional energy/protein expansion. */
import {FEED_ENERGY_SCHEMA,FEED_ENERGY_UNITS} from '../src/farmdesign/annual-feed-energy.js';

const modeLabels=Object.freeze({
 'dutch-vem-dve':['荷兰 VEM／DVE','Dutch VEM / DVE'],
 'generic-me-mcal-cp':['代谢能（Mcal）与粗蛋白','Metabolizable energy (Mcal) and crude protein'],
 'generic-me-mj-cp':['代谢能（MJ）与粗蛋白','Metabolizable energy (MJ) and crude protein'],
 'generic-tdn-cp':['可消化养分总量（TDN）与粗蛋白','Total digestible nutrients (TDN) and crude protein']
});
const descriptorErrors={
 'feed-energy-system-unverified':['文件的能量、蛋白和采食体系组合超出本试算范围。仍可单独核算采食量与结构。','The file’s energy, protein and intake system combination is outside this section. Intake and structure can still be calculated separately.'],
 'conflicting-feed-evaluation-system':['有在用记录的饲料体系与农场设置不一致。请核对原文件。','An active feed record uses a different system from the farm setting. Check the source file.'],
 'feed-energy-units-unconfirmed':['需要确认能量和蛋白的单独输入单位。','Confirm the separate energy and protein units.'],
 'feed-system-rows-unconfirmed':['仍有在用记录的体系留空未确认。','Some active feed-system blanks are unconfirmed.'],
 'limited-dutch-profile-unconfirmed':['须确认 VEM／DVE 的已核对适用范围。','Confirm the limited Dutch VEM / DVE scope.'],
 'fractional-grazing-days-unverified':['放牧天数不是整数；尚未核对原版对此的处理。','Grazing days are fractional; original behavior is unverified.'],
 'pasture-hours-outside-grazing-period':['牧场活动时数超过所填放牧期可用时数。','Pasture hours exceed the time available in the specified grazing period.'],
 'manual-coefficients-with-dutch-profile':['VEM／DVE 路径不支持同时设置通用生产需求系数。','The supported VEM / DVE path does not combine explicit generic production coefficients.'],
 'positive-production-without-live-weight':['畜群记录了产出，但未给出正活重。','A producing herd needs a positive live weight.'],
 'multiple-animal-products-of-one-type':['同一畜群有多个同类生产项，原版结果尚未核对。','Multiple active products of the same type for one herd are unverified.'],
 'missing-dutch-milk-composition':['VEM／DVE 的泌乳核算需要奶脂和奶蛋白百分数。','The VEM / DVE milk calculation needs milk-fat and milk-protein percentages.'],
 'unverified-positive-animal-product-type':['本项只核对了肉和奶的正产出。','This section verifies positive meat or milk production only.'],
 'energy-row-limit':['留空的体系项目超过 250 项，未开展本项核算。','More than 250 feed-system blanks require confirmation; no energy result was calculated.']
};
const labels={ANM:['畜群','Herd'],PRD:['作物产品','Crop product'],APR:['畜产品','Animal product']};
const idKeys={ANM:'AnmID',PRD:'PrdID',APR:'AprID'};
const blankName=(table,id)=>'energy-blank-'+table+'-'+id;
export function energyRequired(scope){
 return !scope?[]:['energy-units',...(scope.dutch?['energy-dutch-profile']:[]),
  ...Object.entries(scope.blankFeedSystems).flatMap(([table,ids])=>ids.map(id=>blankName(table,id)))];
}
export function energyReady(scope,confirmed){
 return !!scope&&energyRequired(scope).every(k=>confirmed.has(k));
}
export function energyDeclaration(scope,confirmed){
 if(!energyReady(scope,confirmed))throw Object.assign(new Error('energy confirmations'),{code:'feed-energy-units-unconfirmed'});
 return {schema:FEED_ENERGY_SCHEMA,energyAndProteinReviewed:true,units:FEED_ENERGY_UNITS,
  dutchMilkProfileReviewed:scope.dutch&&confirmed.has('energy-dutch-profile'),
  certifiedBlankFeedSystems:Object.fromEntries(Object.entries(scope.blankFeedSystems).map(([k,ids])=>[k,[...ids]]))};
}
function summary(value,{t,esc,n,periodLabel}){
 if(!value)return '';
 const name=k=>k==='TDN'?t('能量','Energy'):t('蛋白','Protein');
 const cards=value.periods.flatMap(p=>['TDN','CP'].map(k=>{
  const row=p.indicators[k];
  return '<article data-feed-energy-card="'+esc(p.period+'-'+k)+'"><h4>'+periodLabel(p.period)+' · '+name(k)+
   '</h4><p class="feed-note" data-feed-energy-unit>'+esc(row.unit)+'</p><dl>'+
   [['available',t('供给','Available')],['required',t('需求','Required')],['deviationPercent',t('相对需求偏差（%）','Deviation from requirement (%)')]]
    .map(([field,label])=>'<div><dt>'+label+'</dt><dd data-feed-energy-field="'+field+'">'+n(row[field])+'</dd></div>').join('')+'</dl></article>';
 })).join('');
 const statuses={within:t('符合所列上下限','Within stated bounds'),outside:t('超出所列上下限','Outside stated bounds'),unverified:t('未核对','Unverified')};
 const bounds=value.bounds.length?'<div class="feed-scroll"><table><thead><tr>'+
  [t('时期和指标','Period and indicator'),t('偏差（%）','Deviation (%)'),t('下限','Min'),t('上限','Max'),t('核对','Check')].map(x=>'<th scope="col">'+x+'</th>').join('')+
  '</tr></thead><tbody>'+value.bounds.map(b=>'<tr data-feed-energy-bound="'+esc(b.indicator)+'"><th scope="row">'+periodLabel(b.object.split('.')[0])+
   ' · '+name(b.indicator)+'</th><td>'+n(b.value)+'</td><td>'+n(b.min)+'</td><td>'+n(b.max)+'</td><td>'+statuses[b.status]+'</td></tr>').join('')+
  '</tbody></table></div>':'<p>'+t('文件未启用本项支持的能量或蛋白偏差限制。','No supported source energy or protein deviation bounds are enabled.')+'</p>';
 return '<div data-feed-energy-results><h3 id="fd-feed-energy-results" tabindex="-1">'+t('两期能量与蛋白结果','Energy and protein results by period')+
  '</h3><div class="feed-grid">'+cards+'</div><h4>'+t('原项目的能量、蛋白偏差限制','Original energy and protein deviation bounds')+'</h4>'+bounds+
  '<p class="feed-note">'+t('偏差为（供给－需求）÷需求。负值表示供给不足。需求为零却有供给时，偏差显示为未核对。','Deviation is (supply − requirement) ÷ requirement. A negative value means a shortfall. A zero requirement with positive supply is unverified.')+'</p>'+
  '<p class="feed-energy-digest">'+t('本次文件及两套声明的 SHA‑256','SHA‑256 of this file and both declarations')+': <code>'+esc(value.inputDigest)+'</code></p></div>';
}
export function renderEnergyPanel(state,doc,basicReady,ui){
 if(!doc)return '';
 const {t,esc}=ui,{scope,confirmed,report,error,busy}=state;
 const message=error?t(...(Object.hasOwn(descriptorErrors,error)?descriptorErrors[error]:
  ['记录不足或超出原版对照范围，本项未生成结果。','Inputs are missing or outside the original comparison scope; no result.'])):'';
 const errorMarkup='<div id="fd-feed-energy-error" aria-live="polite">'+(message?'<p role="alert" data-feed-energy-error>'+message+'</p>':'')+'</div>';
 if(!scope)return '<section aria-labelledby="fd-feed-energy-heading"><h2 id="fd-feed-energy-heading" tabindex="-1">'+t('能量与蛋白（可选）','Energy and protein (optional)')+
  '</h2>'+(!basicReady?'<p>'+t('先核对上方的文件、单位和放牧记录。','Confirm the file, units and grazing records above first.')+'</p>':'')+errorMarkup+'</section>';
 const checkbox=(key,text)=>'<label><input type="checkbox" name="'+esc(key)+'"'+(confirmed.has(key)?' checked':'')+'> '+text+'</label>';
 const blanks=Object.entries(scope.blankFeedSystems).flatMap(([table,ids])=>{
  const rows=new Map(doc.tables[table].map(row=>[row[idKeys[table]],row]));
  return ids.map(id=>checkbox(blankName(table,id),t('原表的饲料体系留空，确认沿用此农场的体系：','Confirm this blank uses the farm’s system:')+
   ' '+t(...labels[table])+' '+esc(rows.get(id)?.Name||'#'+id)));
 }).join('');
 return '<section aria-labelledby="fd-feed-energy-heading"><h2 id="fd-feed-energy-heading" tabindex="-1">'+t('能量与蛋白（可选）','Energy and protein (optional)')+
  '</h2><p data-feed-energy-mode>'+t('根据文件识别：','Source profile: ')+t(...modeLabels[scope.key])+'. '+t('结果单位：','Result units: ')+'<code>'+esc(scope.energyUnit)+'</code> / <code>'+esc(scope.proteinUnit)+'</code>.'+
  '</p><p class="feed-note">'+t('此处只核对当前方案的两期饲料计算，不运行优化，也不判定整个农场是否可行。','These are two-period checks for this input, not an optimization or a whole-farm feasibility check.')+
  ' <a href="../docs/FARMDESIGN_ANNUAL_FEED_ENERGY.md">'+t('查看口径与原版对照','See units and original comparisons')+'</a></p>'+
  errorMarkup+'<form id="fd-feed-energy-confirm" method="dialog"><fieldset><legend>'+t('按当前文件确认能量与蛋白单位','Confirm feed energy and protein units for this file')+'</legend>'+
  checkbox('energy-units',t('已核对作物饲料系数按干重、畜产品饲料按鲜重；畜群维持与生产需求使用文件所列体系；牧场时数为全年小时。','I checked crop feed per dry kg and animal feed per fresh kg, maintenance and production in the stated system, and annual pasture hours.'))+
  (scope.dutch?checkbox('energy-dutch-profile',t('确认使用已核对的 VEM／DVE 路径；有泌乳时，每个畜群仅一项泌乳产出，并已核对奶脂、奶蛋白。','I confirm the checked VEM / DVE path: when present, one milk output per herd with checked fat and protein percentages.')):'')+
  blanks+'</fieldset><button id="fd-feed-energy-calculate" type="submit"'+(!energyReady(scope,confirmed)||busy?' disabled':'')+'>'+
  t('核算两期能量与蛋白','Calculate energy and protein by period')+'</button></form>'+
  '<div id="fd-feed-energy-output">'+summary(report,ui)+'</div></section>';
}
