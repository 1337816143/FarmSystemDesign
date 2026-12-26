export function mountEstate553(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
 const S=x=>E('span',{class:'hn-sole-value'},String(x)), V=(u,v)=>valLink(u,String(v)), L=(z,e)=>z===e?S(z):E('span',{},lang(z,e)), note=(z,e)=>label(z,e,'hn-subnotes');
 const un={'亩':'mu','万亩':'10,000 mu','万株':'10,000 trees','公顷':'ha','株':'trees','吨':'tonnes','立方米':'m³','米':'m','年':'yrs','个':''};
 const unit=z=>L(z,un[z]??z);
 const unitGiven=(z,e)=>L(z,e||z);
 const source=()=>links([['#h553-sources','原始来源与口径','Original sources and definitions']]);
 const compact=E('style',{},`
 .hn-553 .hn-542-control{display:flex;flex-wrap:wrap;max-width:100%;gap:.5rem 1rem;align-items:center}.hn-553 select{width:min(100%,24rem);max-width:100%;box-sizing:border-box}
 .hn-553-rows{display:grid;grid-template-columns:1fr;gap:.25rem}.hn-553 .measure-list{display:grid;grid-template-columns:1fr;gap:.18rem}.hn-553 .measure-list>span{display:flex;flex-wrap:wrap;gap:.12rem .25rem;align-items:baseline}
 .hn-553 .measure-list a{font-weight:600}.hn-553 .hn-542-bar-row{grid-template-columns:minmax(6rem,1fr) minmax(0,1.5fr) minmax(5rem,1fr)}.hn-553 .chart-note{color:#526b63;font-size:.88rem}
 @media(max-width:600px){
 #h553-forest-age .hn-located-table,#h553-actual-operation .hn-located-table,#h553-field-stages .hn-located-table{display:block;min-width:0;width:100%}
 #h553-forest-age thead,#h553-actual-operation thead,#h553-field-stages thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
 #h553-forest-age :is(tbody,tr),#h553-actual-operation :is(tbody,tr),#h553-field-stages :is(tbody,tr){display:block;width:100%;min-width:0}
 #h553-forest-age tbody tr,#h553-actual-operation tbody tr,#h553-field-stages tbody tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(75px,.9fr);gap:3px 8px;padding:9px 3px 10px;border-bottom:1px solid var(--hn-border);box-sizing:border-box}
 #h553-forest-age :is(th,td),#h553-actual-operation :is(th,td),#h553-field-stages :is(th,td){display:block;width:auto;min-width:0;padding:0;border:none;overflow-wrap:anywhere}
 #h553-forest-age tbody th,#h553-actual-operation tbody th,#h553-field-stages tbody th{grid-column:1/-1;font-weight:700}
 #h553-actual-operation td:nth-child(2),#h553-field-stages td:nth-child(3),#h553-field-stages td:nth-child(4){grid-column:1/-1}
 .hn-553 .hn-542-bar-row{grid-template-columns:minmax(0,.7fr) minmax(0,1.1fr) minmax(0,.9fr);gap:.3rem}
 .hn-553 .measure-list{gap:.4rem}.hn-553 .measure-list>span{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,.7fr);gap:2px 6px}.hn-553 .measure-list>span>span:last-child{grid-column:2;justify-self:start}
 }`);document.head.append(compact);
 let preferred=preferredLanguage(); const apply=(n,a)=>{for(const x of n.querySelectorAll('[data-profile-copy]'))x.hidden=a!=='both'&&x.dataset.profileCopy!==a;}
 const ageEN=['Young stands','Middle-aged stands','Near mature','Mature','Overmature'];
 const forest=agTab('海胶认证林木龄组：两分公司库存与集团蓄积','Hainan Rubber certified forest: two branch age inventories and group growing stock','h553-forest-age','林木龄组包含不同树种，不是橡胶树龄或实际开割。两分公司以盘点及补查为基础，和后续集团认证范围重叠，不能相加。','Forest age classes cover different species, not rubber tree age or actual tapping. The branch inventory and supplementary survey overlap with the later group certification scope; do not sum them.');
 forest.classList.add('hn-553');
 const sc=E('select',{id:'h553-forest-scope','aria-controls':'h553-forest-viz'}), cm=E('select',{id:'h553-forest-measure','aria-controls':'h553-forest-viz'}), viz=E('div',{id:'h553-forest-viz'});
 const scopes=[['xilian','西联：盘点及补查','Xilian: inventory and supplementary survey'],['bayi','八一：盘点及补查','Bayi: inventory and supplementary survey'],['group','集团认证乔木林：蓄积','Certified group: growing stock']];
 const modes=[['share','面积比例','Area share'],['amount','原面积','Original area'],['stock','蓄积','Growing stock'],['table','全部字段','Complete table']];
 for(const [k,z] of scopes)sc.append(E('option',{value:k},z));for(const [k,z] of modes)cm.append(E('option',{value:k},z));
 forest.append(E('div',{class:'hn-542-control'},[E('label',{for:sc.id},lang('统计范围','Scope')),sc,E('label',{for:cm.id},lang('显示字段','Measure')),cm]),viz,source());hosts.get('stage').append(forest);
 const ageLabel=(r,i)=>L(r.age_class_cn,ageEN[i]);const val=(r,key)=>V(r.exact_source_url,r[key]);
 function drawAge(a){preferred=a;
  for(const [i,[k,z,e]] of scopes.entries())sc.options[i].text=a==='both'?z+' / '+e:a==='en'?e:z;
  const group=sc.value==='group';
  for(const [i,[k,z,e]] of modes.entries()){cm.options[i].hidden=group&&(i===0||i===1);cm.options[i].disabled=group&&(i===0||i===1);cm.options[i].text=a==='both'?z+' / '+e:a==='en'?e:z;}
  if(group&&['share','amount'].includes(cm.value))cm.value='stock';
  const rr=group?D.groupStock:D.branchAge.filter(r=>r.source_group.toLowerCase().startsWith(sc.value));
  const day=group?E('p',{class:'hn-subnotes'},[S('2022'),' ',...lang('调查基年；','survey base year; '),S('2023-06-27'),' ',...lang('正式报告。原面积比例保留在既有集团图表。','official report. Area shares remain in the existing group chart.')]):E('p',{class:'hn-subnotes'},[S('2019'),' ',...lang('盘点＋现场补查；','inventory + supplementary field survey; '),S('2020-08'),' ',...lang('方案编制。','plan compiled.')]);
  const m=cm.value;
  if(m==='table'){
   let cols=group?[[ '原龄组','Age class'],['蓄积／立方米','Growing stock / m³'],['原蓄积比例','Reported stock share']]:[['原龄组','Age class'],['面积／亩','Area / mu'],['原面积比例','Reported area share'],['蓄积／立方米','Growing stock / m³'],['原蓄积比例','Reported stock share']];
   const map=rr.map((r,i)=>E('tr',{'data-553-age':r.age_class_cn},[E('th',{scope:'row'},ageLabel(r,i)),...(!group?[E('td',{},val(r,'original_area')),E('td',{},[val(r,'original_area_pct'),'%'])]:[]),E('td',{},val(r,'original_stock_m3')),E('td',{},val(r,'original_print_stock_pct'))]));
   viz.replaceChildren(day,sourceTable(cols,map));
  }else{
   let key=m==='share'?'original_area_pct':m==='amount'?'original_area': 'original_stock_m3';let u=m==='share'?'%':m==='amount'?'亩':'立方米';
   let max=Math.max(...rr.map(r=>Number(r[key])),1);if(m==='share')max=100;
   const list=E('ul',{class:'hn-542-bars hn-553-rows'},rr.map((r,i)=>E('li',{'data-553-age':r.age_class_cn,class:'hn-542-bar-row'},[ageLabel(r,i),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+Number(r[key])*100/max+'%;background:#31615a'})),E('span',{},[val(r,key),' ',unit(u)])])));
   viz.replaceChildren(day,list);
  }
  apply(viz,a);
 }
 sc.addEventListener('change',()=>drawAge(preferredLanguage()));cm.addEventListener('change',()=>drawAge(preferredLanguage()));drawAge(preferred);watchLanguage(drawAge);
 const op=agTab('胶园生产库存与幼苗抚管：历史企业记录','Historical rubber operating stocks and young-stand tending','h553-actual-operation','原报“已开割”是公司分支历史经营库存，不是当年新开割或当日实际仍割。集团另记抚管面积，是活动覆盖，不是幼林面积。','Reported tapped estates are historical company operating stocks, not new tapping in a given year or daily active tapping. Separately reported group tending is activity coverage, not young-stand inventory.');
 op.classList.add('hn-553');
 const ep=['Xilian branch','Xilian branch','Xilian branch','Xilian branch','Xilian branch','Bayi branch','Bayi branch','Bayi branch','14 certified branches'];
 const om=['Planted rubber area','Reported tapped area','Reported young-stand area','Trees reported tapped','Young trees reported','Planted rubber area','Reported tapped area','Reported young-stand area','Young rubber tending coverage (age 2–7)'];
 op.append(sourceTable([['范围','Scope'],['原观察期','Period'],['原指标','Measure'],['原量','Reported value'],['单位','Unit']],D.operations.map((r,i)=>E('tr',{'data-553-operation':i},[E('th',{scope:'row'},L(r.management_scope,ep[i])),E('td',{},S(i===8?'2022':'2019 / 2020-08')),E('td',{},L(r.original_metric,om[i])),E('td',{},V(r.exact_source_url,r.original_value)),E('td',{},unit(r.original_unit))]))),source());hosts.get('stage').append(op);
 const stage=agTab('独立地方观察：真实定植、挂果与配置','Local observations: planting, bearing and configuration','h553-field-stages','来自原学术试验或地方公开报道，分别保留同场与不同经营主体。挂果不等于商业首收，原报道约量不变成精确数或全省比例。','From an original field experiment and local public reports, keeping same-site history and separate operators distinct. Bearing is not first commercial harvest. Approximate quantities remain approximate and are not province-wide shares.');
 stage.classList.add('hn-553');
 const valueList=r=>r.v.length?E('div',{class:'measure-list'},r.v.map(x=>E('span',{},[L(x.zh,x.en),E('span',{},[V(r.url,x.v),' ',unitGiven(x.unit,x.unitEn)])]))):V(r.url,'↗');
 stage.append(sourceTable([['地方／范围','Site / scope'],['时点','Period'],['实际记录','Observation'],['原量／布局','Original figure / layout']],D.stage.map(r=>E('tr',{'data-553-field':r.id},[E('th',{scope:'row'},L(...r.site)),E('td',{},S(r.time)),E('td',{},L(...r.event)),E('td',{},valueList(r))]))),source());hosts.get('stage').append(stage);
 const linksC=[D.sourceCompany[0].source_table_url,D.sourceCompany[1].source_table_url];
 const src=E('section',{id:'h553-sources',class:'hn-plate hn-553'},[
 heading('h3','林木库存、企业原表与地方阶段：原始来源','Forest inventories, company original tables and local stages: sources'),
 note('集团认证报告原成熟林蓄积占比重复印百分号，原字面保留；面积比例已在原图展示，不另列。两分公司2019年盘点与补查的林木总面积不同于后续认证总范围；西联幼龄组有菠萝蜜，八一幼龄组有油茶。八一开割和中小苗原面积相加与原总量末位差保留。公司自报不能用于省树龄、开割比例或产值。','The group report prints a doubled percent sign for mature-stand growing-stock share; its original text is retained. Area shares remain in the existing chart. Branch inventory areas differ from later certified areas; young stands include jackfruit in Xilian and oil tea in Bayi. The reported Bayi tapping and young-stand areas differ slightly from their total when added. Company reports do not establish provincial age, tapping shares or output value.'),
 links([[D.notes.fscGroup,'集团监测原龄组和蓄积','Group monitoring age classes and stock'],[D.notes.fscPrimary,'同母集团经营方案','Same-family management plan'],[D.branchAge[0].exact_source_url,'西联补查原方案','Xilian inventory original plan'],[D.branchAge[5].exact_source_url,'八一补查原方案','Bayi inventory original plan'],[D.notes.bayiMonitor,'八一后续监测（非独立更新的原龄组）','Bayi subsequent monitoring (same age groups)'],['#h534-fsc-tree-age','回原集团龄组面积','Return to existing group area chart'],['#h553-forest-age','回本期龄组和蓄积','Return to added age/stock chart']]),
 note('分公司原抚管活动和集团库存不相加。集团多年累计割胶及产量、产值留作原来源，不拆成年量或估省一产。','Tending activity coverage and group inventory are separate. Multi-year cumulative tapping, production and value remain an original source, not annual figures or provincial primary output.'),
 links([[D.operations[0].exact_source_url,'西联原经营状态','Xilian original operating stocks'],[D.operations[5].exact_source_url,'八一原经营状态','Bayi original operating stocks'],[D.operations[8].exact_source_url,'集团真实抚管原段','Group tending activity original'],[D.notes.cumulative,'多年累计原报告，非年度','Cumulative report, not annual'],['#h553-actual-operation','回历史胶园经营数据','Return to operating records']]),
 note('两份公开评级报告的原表同为海南橡胶本部（海南省），公司供数、评级者整理；签署日不是已知公开日期，不当作省级、全球或FSC数据。已上共同行不增加第二条，本期只补前一自然年及半年期。','The two published rating tables cover the same Hainan Rubber island headquarters; company-supplied data compiled by the rating agency. Signing dates are not established publication times. Neither provincial, global nor FSC figures. Overlapping rows remain single records; only the earlier full year and half-year are added.'),
 links([[linksC[0],'2025年2月27日成文报告图表7','Rating report dated 27 February 2025, Table 7'],[linksC[1],'2025年6月20日成文报告图表7','Rating report dated 20 June 2025, Table 7'],['#h546-island-company','回公司本部面积、产量','Return to company area/output']]),
 note('文昌试验的可可间作与后来椰果、可可鲜果称量属于同一原研究，已收阶段只增强原定位。牛平部分槟榔定植后有补栽；屯昌六镇项目与后续单园采摘报道不可认作同一批树。长兴红毛丹早期农户与后期村企不同；后者首次挂果部分定植日未知，预计采收量未录。地方采访或样地不能给省均阶段。','The Wenchang cacao planting and later coconut/cacao fruit measurements belong to the same original study. Niuping included replacement planting; the six-town Tunchang project and a subsequent single-estate harvest are not established as the same palms. Early Changxing growers and the later village company differ; the planting date of its first-bearing area is unknown. Forecast harvest excluded. None establishes provincial averages.'),
 links([[D.stage[0].url,'文昌原配置方法','Wenchang original configuration'],[D.notes.zhaoBearing,'同场结果期测量原文','Same-trial bearing measurements'],['#h57-case-HN-WC-COCONUT-CACAO','回已收文昌原研究','Return to existing Wenchang study'],[D.stage[2].url,'牛平匿名经营户实际阶段','Niuping grower reported stage'],[D.stage[3].url,'屯昌2022人民日报原版','Tunchang 2022 People’s Daily print'],[D.stage[5].url,'长兴早期红毛丹报道','Changxing early rambutan report'],[D.stage[8].url,'长兴村企首次挂果原段','Changxing village company first bearing'],['#h553-field-stages','回地方实际阶段','Return to local stages']])
 ]);methods.append(src);
 const fix=()=>{for(const n of [forest,op,stage,src])apply(n,preferredLanguage())};watchLanguage(fix);fix();
}
