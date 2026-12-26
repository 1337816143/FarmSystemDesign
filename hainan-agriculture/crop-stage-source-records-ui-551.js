export function mountCropStage551(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
 const css=E('style',{},"#h551-stock-viz .hn-542-bar-row,#h551-flow-viz .hn-542-bar-row,#h551-ledong-viz .hn-542-bar-row{grid-template-columns:minmax(11rem,clamp(11rem,20vw,17rem)) minmax(1rem,1fr) minmax(3.8rem,auto);gap:.6rem} @media(max-width:600px){#h551-stock-viz .hn-542-bar-row,#h551-flow-viz .hn-542-bar-row,#h551-ledong-viz .hn-542-bar-row{grid-template-columns:minmax(0,8rem) minmax(1rem,1fr) minmax(3rem,auto);gap:.4rem}#h551-danzhou-xinying .hn-located-table,#h551-baisha-yizhi .hn-located-table{display:block;min-width:0!important;width:100%}#h551-danzhou-xinying .hn-located-table tbody,#h551-baisha-yizhi .hn-located-table tbody{display:block;width:100%}#h551-danzhou-xinying .hn-located-table thead,#h551-baisha-yizhi .hn-located-table thead{display:none}#h551-danzhou-xinying .hn-located-table tr,#h551-baisha-yizhi .hn-located-table tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(4.3rem,auto);gap:.15rem .65rem;border-bottom:1px solid #cdd4c7;padding:.45rem 0}#h551-danzhou-xinying .hn-located-table td,#h551-danzhou-xinying .hn-located-table th,#h551-baisha-yizhi .hn-located-table td,#h551-baisha-yizhi .hn-located-table th{padding:.05rem 0;border:0;min-width:0;white-space:normal}#h551-danzhou-xinying .hn-located-table th,#h551-baisha-yizhi .hn-located-table th{grid-column:1/-1}#h551-danzhou-xinying .hn-located-table td:nth-child(2),#h551-baisha-yizhi .hn-located-table td:nth-child(2){grid-column:1;grid-row:2/4}#h551-danzhou-xinying .hn-located-table td:nth-child(3),#h551-baisha-yizhi .hn-located-table td:nth-child(3){grid-column:2;grid-row:2;text-align:right;font-weight:600}#h551-danzhou-xinying .hn-located-table td:nth-child(4),#h551-baisha-yizhi .hn-located-table td:nth-child(4){grid-column:2;grid-row:3;text-align:right;font-size:.82em}}");document.head.append(css);
 const L=(z,e)=>E('span',{},lang(z,e));
 const V=(u,v)=>valLink(u,String(v));
 const S=v=>E('span',{class:'hn-sole-value'},String(v));
 const note=(z,e)=>label(z,e,'hn-subnotes');
 const source=()=>links([['#h551-sources','原始来源与口径','Original sources and definitions']]);
 const U=(z)=>L(z,({'吨':'tonnes','万个':'10,000 fruits','万亩':'10,000 mu','亩':'mu','万株':'10,000 trees','万斤':'10,000 jin','万元':'10,000 yuan','亿元':'100 million yuan'})[z]||z);
 const bar=(name,n,display,max,c='#31615a')=>E('li',{class:'hn-542-bar-row'},[name,E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'background:'+c+';width:'+100*Math.abs(n)/max+'%'})),display]);
 const mode=(panel,id,viz,choices,render)=>{
  const sel=E('select',{id,style:'box-sizing:border-box;width:min(100%,32rem);max-width:100%','aria-controls':viz.id});
  for(const [k,z,e] of choices)sel.append(E('option',{value:k},z));
  panel.append(E('div',{class:'hn-542-control'},[E('label',{for:id},lang('选择显示指标','Choose displayed measure')),sel]),viz,source());
  function draw(a){choices.forEach(([k,z,e],i)=>sel.options[i].text=a==='both'?z+' / '+e:a==='en'?e:z);
   render(sel.value);
   for(const x of viz.querySelectorAll('[data-profile-copy]')) x.hidden=a!=='both'&&x.dataset.profileCopy!==a;
  }
  sel.addEventListener('change',()=>draw(preferredLanguage()));watchLanguage(draw);draw(preferredLanguage());return sel;
 };
 const stockNames=[['初产期','Early production'],['旺产期','Peak production'],['降产衰老期','Declining/older production'],['中小苗','Young stands']];
 const st=agTab('海胶集团胶林分期库存','Hainan Rubber Group: year-end stand stages','h551-hairub-stock',
  '招股说明书表6.6本公司胶林时点存量。前三组为开割以后年数；中小苗不处于割龄序列。不是全省定植树龄或当年实际采胶面积。',
  'Company stock at one date from IPO Table 6.6. The first three groups use years since tapping began; young stands are outside that age sequence. These are not province-wide planting ages or actual annual tapping area.');
 st.append(E('p',{class:'hn-subnotes'},[...lang('观察时点','Observation period'),' ',V(D.stock[0].source_url,'2009'),' ',...lang('年末','year-end'),' · ',...lang('原公司合计','Original company total'),' ',V(D.stock[0].source_url,D.stock[0].denominator_area),' ',U('万亩'),' · ',...lang('正式公布','Published'),' ',V(D.stock[0].source_url,D.stock[0].published_date)]));
 const sv=E('div',{id:'h551-stock-viz'});
 mode(st,'h551-stock-mode',sv,[['share','原库存分期占比 (%)','Original stage stock (%)'],['area','面积（万亩）','Area (10,000 mu)'],['table','完整原表','Complete source table']],k=>{
  const viz=sv;
  if(k==='table')viz.replaceChildren(sourceTable([['原阶段','Stage'],['原割龄口径','Tapping-age basis'],['面积（万亩）','Area (10,000 mu)'],['比例 (%)','Share (%)']],D.stock.map((r,i)=>E('tr',{'data-551-stock':i},[E('th',{scope:'row'},lang(...stockNames[i])),E('td',{},i===3?lang('非割龄序列','Outside tapping-age sequence'):[V(r.source_url,['1–5','6–24','≥25'][i]),' ',L('年','years')]),E('td',{},V(r.source_url,r.area)),E('td',{},V(r.source_url,r.original_share_pct))]))));
  else viz.replaceChildren(E('ul',{class:'hn-542-bars'},D.stock.map((r,i)=>bar(L(...stockNames[i]),Number(k==='area'?r.area:r.original_share_pct),V(r.source_url,k==='area'?r.area:r.original_share_pct),k==='area'?Math.max(...D.stock.map(x=>Number(x.area))):100,['#71948a','#31615a','#b48759','#9aa6a3'][i]))));
 });hosts.get('stage').append(st);
 const fl=agTab('海胶集团：年度定植与开始割胶','Hainan Rubber Group: annual planting and tapping entry','h551-hairub-flow',
  '招股说明书表6.13原本公司中小苗流量。不同年度披露范围可能变化；年度新增不等于年末库存、全省采胶面积或全部在割树木。',
  'Company young-stand flows in IPO Table 6.13. Reporting coverage changes across years. Entries are not year-end stock, provincial tapping area, or all active tapping trees.');
 const fv=E('div',{id:'h551-flow-viz'}); mode(fl,'h551-flow-mode',fv,[['area','当年面积（亩）','Annual area (mu)'],['trees','当年株数（万株）','Annual trees (10,000)'],['table','完整两列原表','Complete two-column table']],k=>{
  const kind=r=>r.original_category==='当年定植'?L('当年定植','Planted that year'):L('当年开割','Began tapping that year'); const v=r=>k==='area'?r.area_mu:r.tree_count_10k;
  if(k==='table')fv.replaceChildren(sourceTable([['观察年','Year'],['当年流量类别','Annual flow'],['面积（亩）','Area (mu)'],['株数（万株）','Trees (10,000)']],D.flow.map((r,i)=>E('tr',{'data-551-flow':i},[E('th',{scope:'row'},S(r.observed_calendar_year)),E('td',{},kind(r)),E('td',{},V(r.source_url,r.area_mu)),E('td',{},V(r.source_url,r.tree_count_10k))]))));
  else fv.replaceChildren(E('ul',{class:'hn-542-bars'},D.flow.map(r=>bar(E('span',{},[S(r.observed_calendar_year),' · ',kind(r)]),Number(v(r)),V(r.source_url,v(r)),Math.max(...D.flow.map(x=>Number(v(x)))),r.original_category==='当年定植'?'#71948a':'#31615a'))));
 });hosts.get('stage').append(fl);
 const le=agTab('乐东年度作物产量','Ledong: annual crop output','h551-ledong-output',
 '统计局正式公报表2初步统计。类别总量与子项重叠，不相加；干胶、槟榔货态未注明与椰子果数分别保原单位。不能用这些量推单品一产产值。',
 'Preliminary figures in official Statistics Bureau Table 2. Totals overlap component crops and are not additive. Dry rubber, unspecified areca product basis, and coconut fruit counts retain their reported units. No crop-specific production value is inferred.');
 const leNames=['Grain','Vegetables (incl. vegetable melons)','Fruit melons','Watermelon','Melon','Hami melon','Fruit total','Pineapple','Mango','Banana','Lychee','Longan','Rubber (dry)','Coconut','Areca'];
 const cl={'单列':'Separate item','类计':'Category total','果用瓜子项':'Fruit melon component','水果子项':'Fruit component','单列／干胶':'Separate / dry rubber','单列／计数非吨':'Separate / count, not weight','单列／原未标货态':'Separate / product basis unspecified'};
 const cNames=['Tropical fruit harvested area','Vegetable harvested area (incl. vegetable melons)','Agriculture, forestry, livestock, fishery and service output value','Crop-sector output value'];
 const lv=E('div',{id:'h551-ledong-viz'}); le.append(E('p',{class:'hn-subnotes'},[...lang('统计年度','Observation year'),' ',S('2025'),' · ',...lang('公报显示时间（北京时间）','Displayed release time (Beijing)'),' ',V(D.ledong[0].source_url,D.ledong[0].publication_datetime)]));
 mode(le,'h551-ledong-mode',lv,[['production','原报产量（按单位分组）','Reported output (by unit)'],['yoy','原报同比 (%)','Reported YoY (%)'],['table','完整原表','Complete source table'],['context','全类面积与行业总值','Aggregate area and sector values']],k=>{
  if(k==='table')lv.replaceChildren(sourceTable([['作物 / 类别','Crop / category'],['原单位','Original unit'],['原产量','Reported output'],['原同比 (%)','Reported YoY (%)'],['口径','Basis']],D.ledong.map((r,i)=>E('tr',{'data-551-ledong':i},[E('th',{scope:'row'},lang(r.crop,leNames[i])),E('td',{},U(r.unit)),E('td',{},V(r.source_url,r.production)),E('td',{},V(r.source_url,r.original_yoy_pct)),E('td',{},lang(r.classification,cl[r.classification]))]))));
  else if(k==='context')lv.replaceChildren(sourceTable([['全类或行业','Aggregate / sector'],['原单位','Original unit'],['原值','Reported value'],['原同比 (%)','Reported YoY (%)']],D.ledongContext.map((r,i)=>E('tr',{'data-551-ledong-context':i},[E('th',{scope:'row'},lang(r.variable,cNames[i])),E('td',{},U(r.unit)),E('td',{},V(r.source_url,r.value)),E('td',{},V(r.source_url,r.original_yoy_pct))]))),note('这四行只为面积和行业口径，不是四种作物的产值。','These four rows describe aggregate area or sector-wide values, not four crop-specific values.'));
  else if(k==='yoy')lv.replaceChildren(E('ul',{class:'hn-542-bars'},D.ledong.map((r,i)=>bar(L(r.crop,leNames[i]),Number(r.original_yoy_pct),V(r.source_url,r.original_yoy_pct),Math.max(...D.ledong.map(x=>Math.abs(Number(x.original_yoy_pct)))),Number(r.original_yoy_pct)<0?'#af7958':'#31615a'))));
  else {const wt=D.ledong.filter(r=>r.unit==='吨'),co=D.ledong.find(r=>r.unit==='万个');
   lv.replaceChildren(heading('h4','重量口径（吨）','Weight (tonnes)'),E('ul',{class:'hn-542-bars'},wt.map(r=>bar(L(r.crop,leNames[D.ledong.indexOf(r)]),Number(r.production),V(r.source_url,r.production),Math.max(...wt.map(x=>Number(x.production))),r.classification==='类计'?'#7b9b93':'#31615a'))),heading('h4','椰子果数（万个）','Coconut count (10,000 fruits)'),E('p',{},V(co.source_url,co.production)));}
 });hosts.get('crop').append(le);
 const lng=agTab('儋州西联新盈：定植与伴作实际采摘','Danzhou Xilian Xinying: planting and reported intercrop harvest','h551-danzhou-xinying',
 '同一项目不同披露日期。榴莲蜜属于菠萝蜜，不是榴莲；面积、植株、累计采摘各为独立指标。不同来源的凤梨面积或株数不累计；未报年度净产量、第一次采摘或销额。',
 'Different disclosures for the same project. The planted tree is a type of jackfruit, not durian. Area, trees, and cumulative harvesting are distinct measures. Do not add repeated pineapple acreage or counts; calendar-year net yield, first harvest, and sales are unreported.');
 const xn=['Project area','Actual pineapple intercrop area','Jackfruit planting area','Jackfruit trees planted','Pineapple seedlings between rows','Cumulative pineapple picking as reported'];
 lng.append(sourceTable([['观察或报道日期','Observation / report date'],['指标','Measure'],['原报数量','Reported quantity'],['原单位','Original unit']],D.xinying.map((r,i)=>E('tr',{'data-551-xinying':i},[E('th',{scope:'row'},S(r.observation_or_reporting_day)),E('td',{},lang(r.crop+' · '+r.metric,xn[i])),E('td',{},[i===5?L('约','Approx.'):'',i===5?' ':'',V(r.source_url,r.value)]),E('td',{},U(r.native_unit))]))),source());hosts.get('stage').append(lng);
 const ba=agTab('白沙青松乡：益智地方种植与收获','Baisha Qingsong: local alpinia planting and harvest','h551-baisha-yizhi',
 '县政府转载海南日报采访中的原报年份，非全乡胶下种植或全省统计。报道产值为约量，不作为单品省值、精确降幅或单位面积收益。',
 'Years reported in a county-government reprint of a Hainan Daily interview. These are not all rubber-understory area or a provincial census. Approximate reported values are not provincial crop figures, exact trends, or returns per unit area.');
 const bn=['Cumulative planted area','Harvested area','Reported output value','Harvested area','Reported output value'];
 ba.append(sourceTable([['观察年','Year'],['原指标','Reported measure'],['原报数','Reported figure'],['原单位','Original unit']],D.baishaGovernment.map((r,i)=>E('tr',{'data-551-baisha':i},[E('th',{scope:'row'},S(r.observed_period)),E('td',{},lang(r.variable,bn[i])),E('td',{},r.value_num?V(r.source_url,r.value_num):V(r.source_url,r.displayed_value.replace('多','+'))),E('td',{},U(r.unit))]))),source());hosts.get('stage').append(ba);
 methods.append(E('section',{id:'h551-sources',class:'hn-plate'},[
  heading('h3','公司胶林历史库存、乐东统计与地方采收：原始来源','Original sources: historical company stages, Ledong statistics and local harvesting'),
  note('公司招股说明书正式原表：年末库存与年度定植、开割流量是两表。2008年末公司剥离十个基地；本期序列不代表同一固定农场总体，不纳入随后仅前三季度的年内流量。','IPO tables separately describe year-end stock and annual flows into planting and tapping. The company divested ten bases at the end of 2008, so these are not a fixed population; subsequent incomplete-year flows are excluded.'),
  links([[D.stock[0].source_url,'招股书表6.6（库存）','IPO Table 6.6 (stock)'],[D.flow[0].source_url,'招股书表6.13（流量）','IPO Table 6.13 (flows)'],['#h551-hairub-stock','回胶林库存','Return to stock'],['#h551-hairub-flow','回年度流量','Return to annual flows']]),
  note('乐东统计局公报正式公布时点见原页面。表2的原同比直接使用，原口径未披明的槟榔货态仍未标；行业金额不分配给单品，不把类别总量与组成相加。','The Ledong Statistics Bureau bulletin gives its release timestamp. Table 2 growth rates are reported directly. Areca product basis is unspecified. Sectoral values are not allocated to crops, and components are not added to totals.'),
  links([[D.ledong[0].source_url,'乐东公报表2','Ledong bulletin Table 2'],[D.ledongContext[0].source_url,'收获面积原文','Harvested-area source paragraph'],[D.ledongContext[2].source_url,'产业总值原文','Sector value source paragraph'],['#h551-ledong-output','回乐东图表','Return to Ledong charts']]),
  note('西联项目的累计采摘是正式海垦集团官网现场披露；此前面积、株数为同场不同日期，无重复累加。白沙数据为政府转载的地方记者采访，原“多”保留，不计算比例。','Cumulative Xilian picking is a field disclosure on the state-farm group website; earlier areas and tree counts concern the same site, not cumulative additions. Baisha figures come from a government reprint of a local interview, preserving the original approximation.'),
  links([[D.xinying[0].source_url,'西联基地原公告','Original Xilian notice'],[D.xinying[2].source_url,'人民网定植原文','People’s Daily Online planting report'],[D.xinying[4].source_url,'海垦集团现场观摩','State-farm group field visit'],[D.xinying[5].source_url,'海垦集团实际采摘','State-farm group reported picking'],[D.baishaGovernment[0].source_url,'白沙县政府转载原文','Baisha government reprint'],['#h551-danzhou-xinying','回儋州地块记录','Return to Danzhou field data'],['#h551-baisha-yizhi','回白沙地方记录','Return to Baisha field data']])
 ]));
}
