import {
 FEED_SELF_SCHEMA,FEED_SELF_UNITS,evaluateAnnualFeedSelfSupply
} from '../src/farmdesign/annual-feed-self-supply.js';
import {digest} from '../src/farmdesign/document.js';
import {csv} from '../src/utils.js';

// Keep the CSV schema independent of the page language. Only allowlisted
// labels, profile units, finite numbers and statuses can enter the export.
const exportPeriods=[
 ['Total','全年 / Year'],['GrazingPeriod','放牧期 / Grazing'],
 ['NonGrazingPeriod','非放牧期 / Non-grazing']
];
const exportIndicators=[
 ['EDM','采食量指标 / Intake',['kg EDM/year']],
 ['STR','饲料结构 / Structure',['kg STR/year']],
 ['TDN','能量 / Energy',['kVEM/year','1,000 Mcal/year','GJ/year','kg TDN/year']],
 ['CP','蛋白 / Protein',['kg DVE/year','kg CP/year']]
];
const exportStatuses={
 calculated:'已计算 / Calculated',
 'no-supply':'无供给 / No supply',
 'signed-or-cancelled':'有符号供给或相抵 / Signed or cancelled supply'
};
export function selfSupplyCsv(report){
 const periods=report?.periods;
 const byPeriod=Array.isArray(periods)?[report.annual,...periods]:[];
 if(byPeriod.length!==3||new Set(byPeriod.map(x=>x?.period)).size!==3)
  throw new TypeError('Invalid feed self-supply report');
 const rows=[['期段 / Period','指标代码 / Indicator code','指标 / Indicator','单位 / Unit',
  '自产供给 / Farm-sourced supply','总供给 / Total supply','自给率（%） / Self-supply (%)','状态 / Status']];
 for(const [key,label] of exportPeriods){
  const row=byPeriod.find(x=>x?.period===key);
  for(const [code,indicator,units] of exportIndicators){
   const m=row?.indicators?.[code];
   if(!m||!units.includes(m.unit)||!Object.hasOwn(exportStatuses,m.status)||
      !Number.isFinite(m.own)||!Number.isFinite(m.available)||
      (m.status==='calculated'?(!Number.isFinite(m.percent)||m.percent<0||m.percent>100):m.percent!==null))
    throw new TypeError('Invalid feed self-supply result row');
   rows.push([label,code,indicator,m.unit,m.own,m.available,m.percent,exportStatuses[m.status]]);
  }
 }
 return csv(rows);
}


export async function calculateSelfSupply(doc,intake,energy,checked){
 const declaration={schema:FEED_SELF_SCHEMA,farmId:doc.farmId,units:FEED_SELF_UNITS,allUsesReviewed:checked};
 const result=evaluateAnnualFeedSelfSupply(doc,intake,energy,declaration);
 const inputDigest=await digest({document:doc,intake,energy,selfSupply:declaration});
 return {...result,inputDigest};
}
const errors={
 'self-supply-fuel-unverified':['当前仅核对了焚烧和薪柴用量均为零的方案。','Only zero burning and firewood allocations are covered.'],
 'self-supply-animal-use-unverified':['畜产品饲喂仅核对了自产奶全额供应且未同时留作家用的情况。','Animal-product feed is limited to fully farm-sourced milk without simultaneous household use.'],
 'self-supply-feed-profile':['只支持文件中已启用自动消化率的饲料体系。','Only the source profile with automatic digestibility enabled is supported.'],
 'self-supply-inactive-period':['有饲喂分配的时期缺少对应的畜群采食需求。','Feed is allocated in a period with no matching herd intake requirement.'],
 'self-supply-product-namespace':['产品编号超出本版可核对的范围。','A product identifier lies outside the supported range.'],
 'self-supply-fraction':['请核对各作物产品分给非放牧期的比例。','Check every crop product’s non-grazing share.']
};
function reportMarkup(value,doc,{t,esc,n,periodLabel}){
 const period=p=>p==='Total'?t('全年','Year'):periodLabel(p);
 const names={EDM:t('采食量指标','Intake'),STR:t('饲料结构','Structure'),
  TDN:t('能量','Energy'),CP:t('蛋白','Protein')};
 const number=x=>x!==0&&Math.abs(x)<1e-6?esc(x.toExponential(3)):n(x);
 const pct=x=>x==null?'—':x>0&&x<.01?'&lt;0.01%':x<100&&x>99.99?'&gt;99.99%':n(Math.round(100*x)/100)+'%';
 const data=[value.annual,...value.periods];
 const cards=Object.entries(value.annual.indicators).map(([key,m])=>
  '<article data-self-card="'+key+'"><h4>'+names[key]+' · '+esc(m.unit)+'</h4><dl>'+
  data.map(row=>'<div><dt>'+period(row.period)+'</dt><dd data-self-percent="'+row.period+'-'+key+'">'+
   pct(row.indicators[key].percent)+'</dd></div>').join('')+'</dl></article>').join('');
 const table=(title,columns,body)=>'<details><summary>'+title+'</summary><div class="feed-scroll" tabindex="0" role="region" aria-label="'+title+'">'+
  '<table><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div></details>';
 const byPeriod=table(t('分期与全年供给量','Supply by period and year'),[t('时期','Period'),t('指标','Indicator'),
  t('自产供给','Farm-sourced'),t('总供给','Total available'),t('自给率','Self-supply')],
  data.flatMap(row=>Object.entries(row.indicators).map(([k,m])=>
   '<tr data-self-balance="'+row.period+'-'+k+'"><th scope="row">'+period(row.period)+'</th><td>'+names[k]+' · '+esc(m.unit)+
   '</td><td>'+number(m.own)+'</td><td>'+number(m.available)+'</td><td>'+pct(m.percent)+'</td></tr>')).join(''));
 const labels=new Map([...doc.tables.PRD.map(r=>['PRD'+r.PrdID,r.Name]),...doc.tables.APR.map(r=>['APR'+r.AprID,r.Name])]);
 const feed=value.products.filter(r=>r.uses.ToAnimalsGrazPer>0||r.uses.ToAnimalsNonGraz>0);
 const byProduct=feed.length?table(t('饲喂产品的自产比例','Farm share of each feed product'),
  [t('产品','Product'),t('单位','Unit'),t('产量','Output'),t('全部分配量','All uses'),t('放牧期饲喂','Grazing feed'),
   t('非放牧期饲喂','Non-grazing feed'),t('自产比例','Farm share')],
  feed.map(r=>'<tr data-self-product="'+r.table+'-'+r.id+'"><th scope="row">'+
   esc(String(labels.get(r.table+r.id)||'').slice(0,120))+' ('+r.table+' '+r.id+')</th><td>'+esc(r.unit)+'</td><td>'+
   number(r.production)+'</td><td>'+number(r.assigned)+'</td><td>'+number(r.uses.ToAnimalsGrazPer)+'</td><td>'+
   number(r.uses.ToAnimalsNonGraz)+'</td><td>'+pct(100*r.ownFraction)+'</td></tr>').join('')):'';
 return '<div data-self-results><h3 id="fd-self-results" tabindex="-1">'+t('自产饲料占总供给的比例','Share of feed supplied by the farm')+
  '</h3><button type="button" data-self-export>'+t('下载自给率 CSV','Download self-supply CSV')+
  '</button><div class="feed-grid">'+cards+'</div><p class="feed-note">'+
  t('全年自给率按全年自产供给量除以全年总供给量计算。总供给为零或结构指标抵消后比例无意义时显示“—”。',
    'Annual shares use annual farm-sourced supply divided by annual availability. A dash means no supply or a signed structure balance without an interpretable share.')+
  '</p>'+byPeriod+byProduct+'<p class="feed-note">'+
  t('产品分配量按扣除饲喂损耗前的数量列示；作物按干重、畜产品按鲜重。各项供给量已扣除相应损耗。EDM 为采食当量，STR 为结构当量，均按千克计。',
    'Allocated feed is before losses, in dry mass for crops and fresh mass for animal products. Supply is net of applicable losses. EDM and STR use kilograms of intake and structure equivalents.')+
  '</p><p class="feed-self-digest">'+t('输入内容及三项确认的 SHA‑256','SHA‑256 of inputs and three declarations')+': <code>'+esc(value.inputDigest)+'</code></p></div>';
}
export function renderSelfPanel(state,doc,energyReport,ui){
 if(!doc)return '';
 const {t}=ui;
 const intro='<section aria-labelledby="fd-self-heading"><h2 id="fd-self-heading" tabindex="-1">'+
  t('饲料自给率','Feed self-supply')+'</h2>';
 if(!energyReport)return intro+'<p>'+t('请先完成上面的能量与蛋白核算。','First calculate energy and protein above.')+'</p></section>';
 const error=state.error?t(...(Object.hasOwn(errors,state.error)?errors[state.error]:
  ['产品产量或用途超出本项核对范围，未计算自给率。','Product output or allocation is outside this scope. No self-supply result.'])):'';
 return intro+'<p>'+t('分别核算采食量指标、饲料结构、能量与蛋白的自产比例。','Calculate farm shares of intake, structure, energy and protein separately.')+
  ' <a href="../docs/FARMDESIGN_ANNUAL_FEED_SELF_SUPPLY.md">'+t('计算方法与适用范围','Method and scope')+'</a></p>'+
  '<form method="dialog" id="fd-self-confirm"><label><input type="checkbox" name="self-uses"'+(state.checked?' checked':'')+'> '+
  t('已核对全部用途。作物分配按年干重或自给权重，畜产品分配按年鲜重；日产量按每头鲜重，可用比例为 0–1，胴体率为 0–100%。',
   'I checked all uses. Crop allocations are annual dry mass or self-supply weights. Animal products use annual fresh mass, daily output per head, a marketable fraction of 0–1 and carcass percentage of 0–100%.')+
  '</label><button id="fd-self-calculate" type="submit"'+(!state.checked||state.busy?' disabled':'')+'>'+t('核算饲料自给率','Calculate feed self-supply')+
  '</button></form><div aria-live="polite" id="fd-self-output">'+(error?'<p role="alert" data-self-error>'+error+'</p>':'')+
  (state.report?reportMarkup(state.report,doc,ui):'')+'</div></section>';
}
