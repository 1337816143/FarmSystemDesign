export function mountObservations544(D,{E,lang,heading,label,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}) {
 const L=D.link, val=(u,v)=>E('span',{class:'hn-542-number'},valLink(u,v));
 const note=(z,e)=>label(z,e,'hn-subnotes');
 const inline=(u,v,z,e)=>[val(u,v),' ',...lang(z,e)];
 const methodLink=()=>links([['#h544-source-definitions','口径与原出处','Methods and original sources']]);
 const row=(h,x)=>E('tr',{},[E('th',{scope:'row'},h),...x.map(c=>E('td',{},c))]);
 const table=(heads,rs,min)=>{const t=sourceTable(heads,rs);t.style.maxWidth='100%';t.style.overflowX='auto';t.querySelector('table').style.minWidth=min+'px';return t;};
 const tag=(z,e)=>E('span',{class:'hn-544-tag'},lang(z,e));
 const finish=(s,site)=>{s.classList.add('hn-542-scope','hn-544-scope');s.append(methodLink());hosts.get(site).append(s);};
 const age=agTab('槟榔和芒果：已观测生育阶段','Areca nut and mango: observed stand stages','h544-observed-orchards',
  '按样地列出树龄、挂果与采收记录，不用其中一项推断另一项。',
  'Evidence from observed plots. Tree age, fruiting and harvest are distinct.');
 const ages=E('ul',{class:'hn-542-bars','aria-label':'原调查的槟榔林龄 / Areca stand ages in the survey'},D.age.map(([z,e,y,el])=>
  E('li',{class:'hn-542-bar-row'},[E('span',{},lang(z,e)),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+100*Number(y)/15+'%'})),E('span',{},[...inline(L.fgm,y,'年','years'),' · ',...inline(L.fgm,el,'米海拔','m elevation')])])
 ));
 age.append(heading('h4','屯昌枫木实验林场：槟榔','Fengmu Forest Farm, Tunchang: areca nut'),ages,
  note('三处是同一林场的林龄组，原未报观测年或初果、采收。','Three age classes at one forest farm; the observation year, first bearing and harvest were not reported.'),
  heading('h4','海南南部标准栽培园：红金龙芒果','Standard orchards in southern Hainan: Hongjinlong mango'),
  E('p',{class:'hn-544-age-line'},[...lang('这批园的树龄 ','Stand age in these orchards '),...inline(L.mng,'≥15','年','years'),' · ',...lang('共同日历','Shared crop calendar')]),
  E('div',{class:'hn-544-timeline'},D.mango.calendar.map(([z,e,mon])=>E('div',{},[tag(z,e),E('div',{},inline(L.mng,mon,'月','months'))]))),
  E('p',{class:'hn-subnotes'},D.mango.sites.flatMap(([z,e],i)=>[i?' · ':'',link(L.mng,z,e)])),
  note('这些是样园的管理季，未报各园首结果年或年度实收。箭头跨自然年。','The calendar describes these orchards only. Individual first-bearing years and annual harvests were not reported; the arrow crosses calendar years.'));
 finish(age,'stage');

 const f=agTab('白沙两处橡胶林下实际记录','Baisha: observations from two rubber understory sites','h544-baisha-sites',
  '同地点不同报道按时间分列，橡胶是否实际割胶与伴作是否已采分别核对。',
  'Reports from the same site are shown in order. Tapping, bearing and harvesting are tracked separately.');
 const event=(u,date,z,e,nums=[])=>E('li',{class:'hn-544-event'},[
  val(u,date),E('div',{},[E('span',{},lang(z,e)),...nums.map(([v,n,m])=>E('span',{class:'hn-544-event-measure'},inline(u,v,n,m)))])
 ]);
 f.append(heading('h4','元门乡红卫及红旗村：幼龄胶与凤梨','Hongwei and Hongqi, Yuanmen: young rubber and pineapple'),E('ol',{class:'hn-544-road'},[
  event(L.h1,'2021-06-01','实际幼苗抚管，凤梨仅见布置建议。','Rubber seedlings were tended; pineapple appears as a recommendation only.'),
  event(L.h2,'2023-03-06','报道实见行间凤梨和菜苗。胶苗高度：','The report saw pineapple and vegetable seedlings between rubber rows. Rubber height:',[['>3','米','m']]),
  event(L.h3,'2023-06-28','原报只称红旗村示范园，见凤梨挂果，未列具体地块号。','The article identifies a Hongqi demonstration plot; pineapple was fruiting, but no parcel ID is given.',[['>90','亩（整个示范区）','mu (whole demonstration site)'],['3','年（胶树约龄）','years (approx. rubber age)'],['>5','米（多数胶树）','m (most rubber trees)'],['20 / 4 / 2','米（宽行/窄行/株距）','m (wide row / narrow row / plant spacing)']])
 ]),heading('h4','南训村：胶园林下试点','Nanxun: rubber understory demonstration'),E('ol',{class:'hn-544-road'},[
  event(L.n1,'2025-06-26','报道见胶园内草菇和棚。','The report saw straw mushrooms and shelters within the rubber stand.',[['70','亩（原示范点）','mu (reported demonstration site)'],['50','棚','shelters']]),
  event(L.n2,'2025-10-22','另一原报列这些试点分项；照片见益智苗，未报实际采收。','A separate report lists these components and shows yizhi seedlings; harvesting was not reported.',[['20','亩（菌菇）','mu (mushrooms)'],['5','亩（广地龙）','mu (earthworm culture)'],['80','亩（益智）','mu (yizhi)'],['5','亩（粽叶）','mu (leaf crop)']])
 ]));
 finish(f,'systems');

 const a=agTab('万宁：凤梨官方产量','Wanning: official pineapple production','h544-wanning-pineapple',
  '市统计公报初步数，未给分作物产值或生产阶段。',
  'Preliminary county-level figures. The bulletin does not report crop value or stages.');
 a.append(E('div',{class:'hn-544-timeline'},[
   E('div',{},[tag('统计年度','Observation year'),E('div',{},val(L.wan,D.fruit[1][0]))]),
   E('div',{},[tag('凤梨产量','Pineapple output'),E('div',{},inline(L.wan,D.fruit[1][2],'万吨','ten thousand tonnes'))]),
   E('div',{},[tag('原报同比','Published year-on-year change'),E('div',{},val(L.wan,D.fruit[1][3]+'%'))])
  ]));
 finish(a,'territory');

 const old=agTab('香蕉：同一年、两份产业报告','Banana: two industry reports for the same year','h544-banana-vintages',
  '只并排呈现原报值；不入统一省级产值排行，不覆盖既有年度统计。',
  'Shown side by side without replacing annual statistics or creating a provincial crop ranking.');
 const [period,,vints]=D.fruit[0];
 const modeSel=E('select',{id:'h544-banana-measure'});
 const items=[['value','产值（亿元）','Reported output value (hundred million CNY)',2],['qty','产量（万吨）','Reported production (ten thousand tonnes)',3]];
 for(const [id,z,e] of items)modeSel.append(E('option',{value:id},z));
 const box=E('div',{id:'h544-banana-vintage-chart'});
 let active=preferredLanguage();
 function render(){
  const j=items.find(x=>x[0]===modeSel.value)?.[3]||2;
  const max=Math.max(...vints.map(x=>Number(x[j])));
  box.replaceChildren(E('ul',{class:'hn-542-bars','aria-label':'两个发布版本比较 / Comparison between the two reports'},vints.map(x=>E('li',{class:'hn-542-bar-row'},[
   E('span',{},lang(x[0],x[1])),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+100*Number(x[j])/max+'%'})),val(L[x[6]],x[j])
  ]))));
  for(const n of box.querySelectorAll('[data-profile-copy]'))n.hidden=active!=='both'&&n.dataset.profileCopy!==active;
 }
 function sync(next){
  active=next;
  items.forEach(([id,z,e],i)=>modeSel.options[i].text=next==='both'?z+' / '+e:next==='en'?e:z);
  render();
 }
 modeSel.addEventListener('change',render);
 old.append(E('p',{class:'hn-subnotes'},[...lang('观察年度','Observation year'),' ',val(L.b1,period)]),
  E('div',{class:'hn-542-control'},[E('label',{for:'h544-banana-measure'},lang('图示指标','Chart measure')),modeSel]),box,
  table([['报告版本','Report'],['原种植面积','Reported planted area'],['原收获面积','Reported harvested area']],vints.map((r,i)=>row(
   lang(r[0],r[1]),[
    inline(L[r[6]],r[4],i?'万公顷':'万亩',i?'ten thousand ha':'ten thousand mu'),
    r[5]?inline(L.bHarvest,r[5].replace('约',''),'万亩（约）','ten thousand mu (approx.)'):lang('此资料不列','Not reported in this source')
   ])),530));
 finish(old,'economy');
 sync(active);watchLanguage(sync);
 methods.append(E('section',{id:'h544-source-definitions',class:'hn-plate hn-542-scope hn-544-scope'},[
  heading('h3','现场记录、市公报和产业报告口径','Source notes for local observations and statistical releases'),
  note('枫木三龄组同场，每龄三个小区，胸径单位存在印刷冲突未引用。他园芒果日历为同品种五园的共同描述；历年叶片采样不等全年经营跟踪。','Fengmu age classes belong to one forest farm; the tree-diameter unit is inconsistent and omitted. The mango calendar is shared by the studied orchards. Leaf sampling is not annual harvest monitoring.'),
  links([[L.fgm,'海南大学学报表1与方法','Hainan University journal Table 1 and methods'],[L.mng,'热带作物学报材料与表1','Chinese Journal of Tropical Crops: study sites']]),
  note('首条为现场指导日期，后两条为公开报道日；后一篇只写红旗村，不能证明三条指同一宗。全园面积不等凤梨实际面积，挂果不等首采。南训同一项目两版样地面积不可相加或求差。','The first date is a field visit. The later dates are publication dates, and the final report names Hongqi only, not the same parcel. Whole-site area is not pineapple area; bearing is not first harvest. The two Nanxun reports cannot be summed or differenced.'),
  links([[L.h1,'红卫幼苗抚管原记录','Hongwei seedling care'],[L.h2,'红卫行间实地报道','Hongwei field report'],[L.h3,'红旗村凤梨挂果和胶树布局','Hongqi bearing and rubber spacing'],[L.n1,'南训草菇原报道','Nanxun mushroom report'],[L.n2,'南训分项原报道','Nanxun component report']]),
  note('万宁公报只报地方产量与原同比；没有分作物产值。香蕉为两期产业报告的二次来源，使用不同面积单位；未取得法定一产原始核算表，不算平均、差异趋势或省排名。','The Wanning bulletin gives local output and the published growth rate, not crop value. Banana estimates are secondary reports with different area units. They are not averaged, ranked or used as an official series.'),
  links([[L.wan,'万宁统计公报原段','Wanning statistical bulletin'],[L.b1,'香蕉较早一版同期报道','Contemporary coverage of the earlier banana report'],[L.b2,'香蕉较后一版发布留存','Archived later banana release'],[L.b3,'报告发布者的活动记录','Publisher’s release record'],[L.b4,'农业展望会正式对照页','Official agricultural outlook reference'],['#h544-observed-orchards','回样园图','Return to observed orchards'],['#h544-baisha-sites','回白沙经营现场','Return to the field observations']])
 ]));
 const css=document.createElement('style');
 css.textContent='.hn-544-scope .hn-544-timeline{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(8rem,100%),1fr));gap:.55rem;margin:.6rem 0}.hn-544-timeline>div{border-top:2px solid #31615a;padding:.42rem .6rem;background:#f1f6f3;min-width:0}.hn-544-tag{display:inline-block;font-size:.84rem;color:#254d44;font-weight:650}.hn-544-road{list-style:none;padding:0 .2rem;margin:.5rem 0 .85rem;border-left:2px solid #97b8ae}.hn-544-event{padding:.42rem .6rem;display:grid;grid-template-columns:minmax(6.1rem,max-content) 1fr;gap:.45rem;color:#253b35}.hn-544-event + .hn-544-event{border-top:1px dotted #b8cec5}.hn-544-event-measure{display:inline-block;margin:.12rem .38rem .12rem 0;color:#254a42}.hn-544-scope .hn-542-bar-row>span:last-child a,.hn-544-scope .hn-542-number a{white-space:nowrap}@media(max-width:510px){.hn-544-event{grid-template-columns:1fr;gap:.15rem}.hn-544-scope .hn-542-bar-row{grid-template-columns:minmax(5rem,1fr) minmax(2.1rem,.6fr) minmax(5.3rem,1fr)}}';
 document.head.append(css);
}
