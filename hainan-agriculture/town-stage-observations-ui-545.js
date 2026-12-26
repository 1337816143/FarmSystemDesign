export function mountTownStage545(D,{E,lang,label,heading,link,links,agTab,valLink,hosts,methods,preferredLanguage,watchLanguage}) {
 const O=D.a;
 const labelScope=(z,e)=>label(z,e,'hn-subnotes');
 const unit=(url,v,z,e)=>E('span',{class:'hn-545-measure'},[valLink(url,v),' ',...lang(z,e)]);
 const toMethod=()=>links([['#h545-source-definitions','统计与现场记录口径','Sources and definitions']]);
 const nnum=x=>Number(String(x).replace(/[^0-9.\-]/g,''));
 const langApply=(node,active)=>{for(const n of node.querySelectorAll('[data-profile-copy]'))n.hidden=active!=='both'&&n.dataset.profileCopy!==active;};
 const modes=[['area','累计种植面积','Planted area'],['output','报道产量','Reported output'],['value','报道产值','Reported value'],['table','原数据表（全部）','Original full table']];
 const oldHeading=document.getElementById('h513-shiyuetian');
 const oldWrap=oldHeading?.nextElementSibling?.nextElementSibling;
 const oldTable=oldWrap?.querySelector('table');
 if(oldTable && oldTable.tBodies[0]?.rows.length===D.townYearMetricFactors.length){
  oldWrap.id='h545-town-original-table';
  const choose=E('select',{id:'h545-town-measure','aria-controls':'h545-town-bars h545-town-original-table'});
  const chart=E('div',{id:'h545-town-bars',class:'hn-545-bars-container'});
  const enhanced=E('div',{id:'h545-town-chart',class:'hn-545-scope'},[
    E('div',{class:'hn-542-control'},[E('label',{for:'h545-town-measure'},lang('比较指标','Compare by')),choose]),chart,
    labelScope('同一份镇级报告，柱长按该指标统一单位换算，数值仍显示原报单位。未列值不作零。','One township report. Bar lengths use common units within each measure, while links retain the original units. Unreported is not zero.'),toMethod()
  ]);
  let active=preferredLanguage();
  const rs=Array.from(oldTable.tBodies[0].rows);
  const asPair=n=>Array.from(n.querySelectorAll('[data-profile-copy]')).slice(0,2).map(x=>x.textContent.trim());
  const makeChart=()=>{
    const z=modes.findIndex(m=>m[0]===choose.value);
    const j=z<0?0:z;
    oldWrap.hidden=j===3?false:true;
    chart.hidden=j===3;
    if(j===3){chart.replaceChildren();return;}
    const raw=rs.map((r,i)=>{
      const a=r.cells[j+1].querySelector('a');
      const q=a?.querySelector('[data-h511-shared-value]')?.textContent;
      const factor=D.townYearMetricFactors[i][j];
      return {k:asPair(r.cells[0]),a,q:Number.isFinite(nnum(q))&&q!=null&&factor!=null?nnum(q)*factor:null};
    });
    const max=Math.max(...raw.filter(r=>r.q!=null).map(r=>r.q),1);
    chart.replaceChildren(E('ul',{class:'hn-542-bars','aria-label':'昌江十月田镇 / Shiyuetian, Changjiang'},raw.map(({k,a,q})=>E('li',{class:'hn-542-bar-row'},[
      E('span',{},lang(k[0],k[1])),
      E('span',{class:'hn-542-barrail','aria-hidden':'true'},q==null?[]:E('span',{class:'hn-542-barfill',style:'width:'+100*q/max+'%'})),
      q==null?E('span',{class:'hn-545-missing'},lang('未报道','Not reported')):a.cloneNode(true)
    ]))));
    langApply(chart,active);
  };
  for(const [key,z,e] of modes)choose.append(E('option',{value:key},z));
  const update=next=>{active=next;modes.forEach(([k,z,e],i)=>{choose.options[i].text=next==='both'?z+' / '+e:next==='en'?e:z;});makeChart();};
  choose.addEventListener('change',makeChart);
  const front=agTab('昌江十月田镇：同年作物比较','Shiyuetian, Changjiang: same-year crop figures','h545-town-front',
   '同一镇、同一观测年的原始数据显示；可切换种植面积、产量、产值或完整原表。',
   'Original township observations from one year. Switch between planted area, output, output value and the complete table.');
  front.classList.add('hn-542-scope','hn-545-scope');
  oldWrap.before(links([['#h545-town-front','看图及完整原数据表','View the chart and complete original table']]));
  front.append(enhanced,oldWrap);hosts.get('territory').append(front);
  update(active);watchLanguage(update);
 }
 const comparator=agTab('昌江十月田镇：另一篇现场报道','Shiyuetian, Changjiang: a separate field report','h545-town-other-report',
  '同一镇、不同来源。报道没有给出完整观察年，不能替换已有年度表。',
  'Same township, different source. Its observation year is not specified and it does not replace the existing annual table.');
 comparator.classList.add('hn-542-scope','hn-545-scope');
 const selector=E('select',{id:'h545-report-measure','aria-controls':'h545-other-bars'});
 const viz=E('div',{id:'h545-other-bars'});
 const series=[['area','种植面积','Planted area'],['value','报道年产值','Annual value reported']];
 let active=preferredLanguage();
 function draw(){
  const isValue=selector.value==='value';const i=isValue?2:1;const k=isValue?4:3;
  const max=Math.max(...D.townDifferentReport.map(x=>nnum(x[i])));
  const reference=(r)=>{
   const text=r[i],num=text.replace(/^约/,'');
   return E('span',{class:'hn-545-measure'},[...(text.startsWith('约')?lang('约 ','Approx. '):[]),
    unit(r[k],num,isValue?'亿元':'万亩',isValue?'hundred million CNY':'ten thousand mu')]);
  };
  viz.replaceChildren(E('ul',{class:'hn-542-bars'},D.townDifferentReport.map(r=>E('li',{class:'hn-542-bar-row'},[
    E('span',{},lang(r[0][0],r[0][1])),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+100*nnum(r[i])/max+'%'})),reference(r)
  ]))));
  langApply(viz,active);
 }
 for(const [key,z] of series)selector.append(E('option',{value:key},z));
 function sync(next){active=next;series.forEach(([k,z,e],i)=>{selector.options[i].text=next==='both'?z+' / '+e:next==='en'?e:z;});draw();}
 selector.addEventListener('change',draw);
 const single=E('div',{id:'h545-haoqing-grower'},[
   heading('h4','镇内好清村：一户凤梨实际采收口述','Haoqing village: one grower reported a pineapple harvest'),
   E('p',{class:'hn-subnotes'},[...lang('采访日期 ','Interview date '),valLink(O.grower,D.interviewDate),' · ',...lang('观察到采收报告，无首采记录','Harvest reported; first harvest date unknown')]),
   E('div',{class:'hn-545-tiles'},D.singleGrower.map(([v,z,e,u])=>{
      const m=/^(约|近)(.*)$/.exec(v);
      const val=m?E('span',{},[...lang(m[1]+' ',m[1]==='约'?'Approx. ':'Nearly '),...unit(u,m[2],z,e).childNodes]):unit(u,v,z,e);
      return E('div',{},[val]);
   })),
   labelScope('各约数为单一经营者受访陈述，不是实账净利、同一镇均值或首次采收。','Numbers are a grower’s report, not audited profit, a township average or a first harvest.')
 ]);
 comparator.append(E('p',{class:'hn-subnotes'},[...lang('原日报发布 ','Original report publication '),valLink(O.originalPaper,D.thirdPartyDate)]),
    E('div',{class:'hn-542-control'},[E('label',{for:'h545-report-measure'},lang('比较指标','Compare by')),selector]),viz,single,toMethod());
 hosts.get('territory').append(comparator);sync(active);watchLanguage(sync);
 const stages=agTab('三亚：两处林下作物的实地阶段','Sanya: field stages for two understory crops','h545-sanya-field-stages',
  '已见苗期和生长状态，不能写成采收、利润或保产。',
  'Documented planting and growth, without harvest, profit or main-crop yield data.');
 stages.classList.add('hn-542-scope','hn-545-scope');
 const step=(url,d,z,e)=>E('li',{},[E('strong',{},valLink(url,d)),E('span',{},lang(z,e))]);
 stages.append(heading('h4','天涯南岛：胶林下组培生姜','Nandao, Tianya: tissue-cultured ginger under rubber'),
   E('ol',{class:'hn-545-timeline'},[
    step(O.gingerPlant,'2026-07','月底首批组培苗实际移入胶林。','First tissue-cultured seedlings moved into the rubber stand late in the month.'),
    step(O.gingerObservation,'2026-12-04','市政府网页刊发现场观测，姜苗在生长；无当次收获。','The municipal field report documented growing ginger; it did not record a harvest.')
   ]),
   E('p',{},unit(O.gingerArea,'30','亩（示范地，不是采收面积）','mu (demonstration area, not harvested area)')),
   heading('h4','海棠田湾下村：槟榔林下紫山药','Tianwanxia, Haitang: purple yam under areca'),
   E('ol',{class:'hn-545-timeline'},[step(O.yam,'2026-09-11','原报道现场见紫山药长势。未公布该套作面积、槟榔龄或采收。','The report observed growing purple yam. No intercropped area, areca age or harvest was published.')]),
   toMethod());
 hosts.get('stage').append(stages);
 methods.append(E('section',{id:'h545-source-definitions',class:'hn-plate hn-542-scope hn-545-scope'},[
   heading('h3','十月田镇报道与三亚实地记录来源','Sources: Shiyuetian reports and Sanya field records'),
   labelScope('原有昌江镇表有四种作物的产量和报道产值，其他作物只给种植。新图只改变展示，不换分母，不增加旧数据记录。另一报道观察年不明，不可同比或叠加。','The existing township table reports output and value for four crops and planted area only for the others. Its visualisation does not add records or change denominators. The other report gives no observation year and cannot be used for a trend or total.'),
   links([[O.earlier,'年度报告原段','Original annual report paragraph'],[O.originalPaper,'海南日报原刊','Hainan Daily original'],[O.verifiedReport,'上海农业农村委同文保存','Same report preserved by the Shanghai authority'],[O.grower,'单户采访原段','Original single-grower interview']]),
   labelScope('南岛三亚稿所列为示范地和生长记录，排除既往估产及规划。田湾下村同文的夏闲地薏米与地瓜轮作面积是另一配置，不用于本条。琼海大路现场已在旧版，未加第二条。','The Nandao report covers a demonstration area and observed growth; estimates and plans are excluded. The same Tianwanxia report covers an unrelated coix–sweet potato rotation; its area is not used here. Dalu, Qionghai, is already listed and not added again.'),
   links([[O.gingerPlant,'南岛首批移栽原段','Original Nandao transplant paragraph'],[O.gingerArea,'天涯政府现场原文','Tianya municipal field report'],[O.gingerGovAdditional,'三亚农业农村局工作记录','Sanya agriculture department note'],[O.yam,'田湾下村现场原报','Tianwanxia field report'],[O.yamGov,'省厅所载现场报道','Field coverage carried by the Hainan authority'],['#h545-sanya-field-stages','回三亚阶段','Return to Sanya field stages']])
 ]));
 const css=document.createElement('style');
 css.textContent='.hn-545-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(10rem,100%),1fr));gap:.55rem;margin:.55rem 0}.hn-545-tiles>div{padding:.55rem;border-top:2px solid #31615a;background:#f1f6f3}.hn-545-measure{min-width:0}.hn-545-missing{color:#52615a;font-size:.86rem}.hn-545-timeline{padding-left:1.25rem}.hn-545-timeline>li{margin:.3rem 0;display:grid;grid-template-columns:minmax(8rem,auto) 1fr;gap:.65rem;border-bottom:1px solid #d8e4dd;padding:.35rem 0}.hn-545-scope .hn-542-bar-row{grid-template-columns:minmax(7rem,1fr) minmax(0,2fr) minmax(13rem,1fr)}.hn-545-scope .hn-542-bar-row>*{min-width:0}#h545-town-bars a>[data-profile-copy=zh]:not([hidden])+[data-profile-copy=en]:not([hidden])::before{content:" / "}#h545-town-chart{margin:0 0 .8rem}#h545-town-original-table[hidden]{display:none!important}@media(max-width:430px){.hn-545-timeline>li{grid-template-columns:1fr;gap:.15rem}.hn-545-timeline{padding-right:.2rem}.hn-545-scope .hn-542-bar-row{grid-template-columns:minmax(0,1fr) minmax(0,11rem);gap:.16rem .55rem;align-items:center}.hn-545-scope .hn-542-bar-row>span:first-child{grid-column:1/-1;font-weight:600}.hn-545-scope .hn-542-barrail{min-height:.52rem}.hn-545-scope .hn-542-bar-row .hn-545-measure{max-width:14rem;text-align:right}.hn-545-scope .hn-542-bar-row>a{text-align:right}}';
 document.head.append(css);
}
