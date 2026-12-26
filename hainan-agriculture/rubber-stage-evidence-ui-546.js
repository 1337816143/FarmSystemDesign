export function mountRubberStage546(D,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
 const U=D.urls;
 const method=()=>links([['#h546-original-sources','来源与口径','Sources and definitions']]);
 const note=(z,e)=>label(z,e,'hn-subnotes');
 const unit=(url,v,z,e)=>E('span',{class:'hn-546-num'},[valLink(url,String(v)),...(z?[ ' ',...(z===e?[z]:lang(z,e))]:[])]);
 const mono=x=>E('span',{class:'hn-sole-value'},String(x));
 const toggle=(sel,arr,render)=>{let active=preferredLanguage();const update=a=>{active=a;arr.forEach(([v,z,e],i)=>sel.options[i].text=a==='both'?z+' / '+e:a==='en'?e:z);render(active);};for(const [k,z] of arr)sel.append(E('option',{value:k},z));sel.addEventListener('change',()=>render(active));update(active);watchLanguage(update);};
 const apply=(n,a)=>{for(const x of n.querySelectorAll('[data-profile-copy]'))x.hidden=a!=='both'&&x.dataset.profileCopy!==a;};
 const bars=(rows,aria)=>{const max=Math.max(1,...rows.map(r=>r.scale));return E('ul',{class:'hn-542-bars hn-546-bars','aria-label':aria},rows.map(r=>E('li',{class:'hn-542-bar-row'},[
 E('span',{},r.label),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+r.scale*100/max+'%;background:'+ (r.color||'#31615a')})),r.value])));};
 const compare=({id,zh,en,dz,de,host,rows,modes,date,table,units})=>{
  const sec=agTab(zh,en,id,dz,de);sec.classList.add('hn-546');
  const sel=E('select',{id:id+'-select','aria-controls':id+'-content'});
  const viz=E('div',{id:id+'-content'});
  sec.append(E('div',{class:'hn-542-control'},[E('label',{for:id+'-select'},lang('比较字段','Compare measure')),sel]),viz,method());hosts.get(host).append(sec);
  function draw(a){
   const i=modes.findIndex(r=>r[0]===sel.value);
   if(i===modes.length-1){viz.replaceChildren(table());apply(viz,a);return;}
   const spec=units[i];
   viz.replaceChildren(bars(rows.map(r=>({label:date(r),scale:Number(r[i+1]),value:unit(r[4]||U.island,r[i+1],...spec)})),zh+' / '+en));
   apply(viz,a);
  }
  toggle(sel,modes,draw);return sec;
 };
 const corp=compare({id:'h546-company-prc',zh:'海垦控股：境内胶园种植与可割资格',en:'State Farms holding group: planted and eligible estates in China',dz:'集团全部境内胶园；含海南以外，不等于海南省。原“开割率”按可割资格面积而非当年实割。两份披露的期末与半年报分别展示。',de:'Group estates across China, not Hainan province. The original tapping ratio is area qualifying for tapping, not area actually tapped. Half-year and year-end observations retain their source dates.',host:'stage',rows:D.corporate,modes:[['area','种植面积','Planted area'],['eligible','具有可割资格面积','Tapping-eligible area'],['ratio','原表可割面积比例','Reported eligible-area share'],['table','原表全部','Complete table']],date:r=>mono(r[0]),units:[['千亩','thousand mu'],['千亩','thousand mu'],['%','%']],table:()=>sourceTable([['观察日','Observation date'],['种植／千亩','Planted / thousand mu'],['可割／千亩','Eligible / thousand mu'],['原比例／%','Reported share / %'],['披露日','Disclosure date']],D.corporate.map(r=>E('tr',{},[E('th',{scope:'row'},mono(r[0])),...r.slice(1,4).map(v=>E('td',{},valLink(r[4],v))),E('td',{},valLink(r[4],r[5]))])))});
 corp.append(note('原显示比例的少量复算差异见来源页。不能把两份报告的资格面积变化当现场产量或树龄变化。','Small discrepancies in recomputed original ratios are described on the sources page. Changes in qualifying areas do not establish production or stand-age changes.'));
 const isl=compare({id:'h546-island-company',zh:'海南橡胶本部（海南省）：企业胶园与产量',en:'Hainan Rubber: island headquarters estates and output',dz:'上市公司本部，来源为公司供数的评级报告图表7。它不是海垦控股集团境内总数，也不是省全部经营者。半年及第一季度不列作完整年度。',de:'Listed-company headquarters figures, based on company data compiled in a credit-rating report. Neither the holding group’s national estate total nor all Hainan growers. Half-year and first-quarter rows are not full years.',host:'territory',rows:D.island,modes:[['area','胶园面积','Estate area'],['output','报告产量','Reported output'],['table','原表全部','Complete table']],date:r=>mono(r[0]),units:[['万亩','ten thousand mu'],['万吨','ten thousand tonnes']],table:()=>sourceTable([['观察期','Observation period'],['胶园面积／万亩','Estate area / 10,000 mu'],['产量／万吨','Output / 10,000 tonnes']],D.island.map(r=>E('tr',{},[E('th',{scope:'row'},mono(r[0])),...r.slice(1,3).map(v=>E('td',{},valLink(r[4]||U.island,v)))])))});
 const price=agTab('海南鲜胶乳折干价：农业农村部两司独立发布','Hainan fresh latex, dry equivalent: two Ministry series','h546-ministry-prices','市场与信息化司的季度价、月价与农垦局旧月序列不同。仅同月两来源价格作并排，不合并或平均。','Quarterly and monthly prices from the Market and Information Department are separate from the existing Reclamation Department series. Only the same-month sources are juxtaposed; neither combined nor averaged.');
 price.classList.add('hn-546');hosts.get('market').append(price);
 const priceRow=(p,sourceZ,sourceE,unitsZ,unitsE)=>({label:[...lang(sourceZ,sourceE)],scale:unitsZ==='元/吨'?Number(p[1]):Number(p[1])*1000,value:unit(p[4]||p[3],p[1],unitsZ,unitsE)});
 price.append(heading('h4','独立季度报告','Separate quarterly report'),
 E('p',{},[mono(D.priceQuarter[0]),' · ',unit(U.q3,D.priceQuarter[1],'元/公斤','CNY/kg'),' · ',...lang('原同比','Reported year on year'),' ',valLink(U.q3,D.priceQuarter[2])]),
 E('p',{class:'hn-subnotes'},[...lang('报告成文','Report dated'),' ',valLink(U.q3,D.priceQuarter[3]),'；',...lang('首次公示时刻不详','First public availability time unknown')]),
 heading('h4','同月两源差异（柱长作单位换算）','Same-month contrast (bars use unit conversion)'),
 E('p',{},mono(D.priceMonth[0])),
 bars([priceRow(D.priceMonth,'市场与信息化司','Market & Information Dept.','元/公斤','CNY/kg'),priceRow(D.oldPrice,'农垦局（旧序列原点）','Reclamation Dept. (existing series)','元/吨','CNY/t')],'Same-month source comparison'),
 E('p',{class:'hn-subnotes'},[...lang('市场司原环比','Market department month-on-month'),' ',valLink(U.nov,D.priceMonth[2]),' · ',
 ...lang('报告成文','Report dated'),' ',valLink(U.nov,D.priceMonth[3]),' · ',...lang('农垦局公布','Reclamation department publication'),' ',valLink(U.reclamation,D.oldPrice[2])]),
 note('价格换算仅统一柱长；样本框和成交权重未公开，两个原值保留。季度价不拆成月价，月价不代表全年一产价值。','Only chart length is converted to a common unit. Sampling and transaction weights are unpublished. Both original prices are retained; quarterly prices are not monthly estimates or annual output value.'),method());
 const plot=agTab('儋州热科院：真实橡胶地块、树龄及割胶','CATAS Danzhou: actual rubber plots, ages and tapping','h546-danzhou-pan','一个真实试验农场的8块，不是8户。原表将林下覆盖与树冠分列，记录真实已割／未割，未割年数保空。','Eight plots in a single experimental farm, not eight farms. The source separates canopy cover, vegetation coverage, and reported tapping. Tapping years for untapped plots are unreported.');
 plot.classList.add('hn-546');hosts.get('stage').append(plot);
 const choose=E('select',{id:'h546-plot-select','aria-controls':'h546-plot-body'}),pv=E('div',{id:'h546-plot-body'});
 const ps=[['age','树龄','Stand age'],['canopy','树冠覆盖范围','Canopy cover range'],['table','完整地块原表','Complete plot table']];
 plot.append(E('p',{class:'hn-subnotes'},[mono('2024-04–2025-03'),' · ',...lang('研究观测期间，无各地块割胶日精确记录','Observation period; exact tapping dates by plot not reported')]),E('div',{class:'hn-542-control'},[E('label',{for:'h546-plot-select'},lang('比较字段','Compare measure')),choose]),pv,method());
 const plotName=r=>E('span',{},[mono(r[1]),' · ',...lang(r[2],r[3])]);
 const status=r=>r[8]===null?link(U.pan,'未割','Untapped',{target:'_blank',rel:'noopener'}):link(U.pan,'已割','Tapped',{target:'_blank',rel:'noopener'});
 const plotTable=()=>sourceTable([['地块及配置','Plot and system'],['树龄／年','Stand age / yrs'],['株行距／米','Spacing / m'],['树冠覆盖／%','Canopy / %'],['植被覆盖／%','Vegetation / %'],['割胶','Tapping'],['已割年数','Years tapped'],['间隔／天','Interval / days']],D.plots.map(r=>E('tr',{},[
 E('th',{scope:'row'},[mono(r[0]),' ',plotName(r)]),...[r[4],r[5],r[6],r[7]].map(v=>E('td',{},valLink(U.pan,v))),E('td',{},status(r)),E('td',{},r[8]===null?'—':valLink(U.pan,r[8])),E('td',{},r[9]===null?'—':valLink(U.pan,r[9]))])));
 function drawPlot(a){const i=ps.findIndex(t=>t[0]===choose.value);if(i===2)pv.replaceChildren(plotTable());else {
 const out=E('ul',{class:'hn-542-bars hn-546-bars'},D.plots.map(r=>{
  const [lo,hi]=i===0?[0,Number(r[4])]:r[6].split('–').map(Number);
  return E('li',{class:'hn-542-bar-row'},[plotName(r),E('span',{class:'hn-542-barrail hn-546-range','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'position:absolute;left:'+lo*(i===0?10:1)+'%;width:'+(hi-lo)*(i===0?10:1)+'%;background:'+(r[8]===null?'#9a7950':'#31615a')})),E('span',{},[unit(U.pan,i===0?r[4]:r[6],i===0?'年':'%',i===0?'yrs':'%'),' · ',status(r)])]);
 }));pv.replaceChildren(out); }apply(pv,a);}
 toggle(choose,ps,drawPlot);
 const st=agTab('胡椒与槟榔间作：现行推荐性地方标准','Pepper–areca intercropping: current recommended local standard','h546-areca-pepper-standard','标准推荐参数独立展示，不能当已调查生产系统、强制阈值或实测效益；槟榔作胡椒活支柱不在此规范范围。','Recommended parameters, not observed farms, mandatory thresholds or measured outcomes. Areca used as a live support for pepper is outside this standard’s scope.');
 st.classList.add('hn-546');hosts.get('systems').append(st);
 const s3=U.rules+'#page=7';
 st.append(E('p',{},[valLink(U.std,'DB46/T 716—2025'),' · ',...lang('实施日期','Effective date'),' ',valLink(U.std,'2025-10-31')]),
 E('div',{class:'hn-546-rule-columns'},D.standard.map(r=>E('div',{},[heading('h4',r[0],r[1]),
 E('dl',{},[['株距','Within-row spacing',r[2],'米','m'],['行距','Between-row spacing',r[3],'米','m'],['栽植密度','Plant density',r[4],'株/公顷','plants/ha']].flatMap(([z,e,n,zu,eu])=>[E('dt',{},lang(z,e)),E('dd',{},unit(s3,n,zu,eu))]))]))),
 E('p',{},[...lang('标准原图中E隔距为胡椒行距','In the original geometry, gap E equals'),' ',valLink(s3,'1/3'),' ',...lang('，相邻槟榔行错位。','of pepper row spacing, with adjacent areca rows staggered.')]),method());
 methods.append(E('section',{id:'h546-original-sources',class:'hn-plate hn-546'},[
 heading('h3','胶园企业、两司价格、实地配置及槟榔规范的原始来源','Original sources: estate holdings, ministry prices, field configurations and standard'),
 note('海垦控股境内可割资格和海南橡胶上市公司海南本部胶园是两个来源口径。不可加总或用企业比例估全省。', 'Qualifying national estates and the island subsidiary’s estate area belong to separate company-reporting scopes. Neither is summed or extrapolated to a province share.'),
 E('p',{},[mono('2020-12-31'),' · ',...lang('原比例','Reported share'),' ',valLink(U.hk2,'60.6%'),' · ',...lang('复算（非原数）','Recalculation (not original)'),' ',valLink(U.hk2,'60.680%'),'; ',mono('2021-12-31'),' · ',...lang('原比例','Reported share'),' ',valLink(U.hk2,'60.0%'),' · ',...lang('复算（非原数）','Recalculation (not original)'),' ',valLink(U.hk2,'59.839%')]),
 links([[U.hk1,'港交所早期通函原表','HKEX earlier offering circular, original table'],[U.hk2,'港交所后期通函原表','HKEX later offering circular, original table'],[U.island,'东方金诚原始图表7（公司供数）','Golden Credit Rating report table 7 (company data)']]),
 note('市场司的报告标成文日期（实际首次公开时刻不详）；农垦局是正式网页发布日。季度/月报和原单位分开，禁止用价格×全年产量补出一产统计。','Market-department report dates are document dates (first public access time unknown); the Reclamation department has a web publication date. Keep separate frequency and units and do not estimate primary output from annual quantity multiplied by a quote.'),
 links([[U.q3,'市场司季度原报告','Market Department quarterly original'],[U.nov,'市场司月原报告','Market Department monthly original'],[U.reclamation,'农垦局原月数据（已有）','Reclamation Department month (existing series)']]),
 note('儋州同一实际地块研究：表1配置、树龄、覆盖与割胶记录单列；不把配置地块当独立农场、全省或生态产效样本。','The Danzhou experiment records plot configuration, age, cover and tapping in table 1. These plots are not independent farms, province estimates or yield-effect observations.'),
 links([[U.pan,'原正式出版HTML表1','Original publisher HTML table 1'],[U.panPDF,'PMC同版物5表1','PMC published PDF, page 5']]),
 note('规范推荐不是实际布局；适用地类及经营情况必须现场核对。','Recommendations are not actual layouts. Check land-use applicability and farm conditions separately.'),
 links([[U.std,'地方标准官方登记','Official standard registry'],[s3,'正规全文原图2和表1','Official document, figure 2 and table 1'],[U.rules+'#page=5','规范适用范围原文','Original scope']])
 ]));
 const css=E('style');css.textContent='.hn-546 .hn-542-control{min-width:0;max-width:100%}.hn-546 .hn-542-control select{min-width:0;width:min(100%,32rem);max-width:100%;box-sizing:border-box}.hn-546 .hn-542-bar-row{grid-template-columns:minmax(8rem,1.2fr) minmax(0,2fr) minmax(12rem,1.2fr);gap:.55rem;align-items:center}.hn-546 .hn-542-bar-row>*{min-width:0}.hn-546-range{position:relative}.hn-546-range .hn-542-barfill{height:100%}.hn-546-num a{font-variant-numeric:tabular-nums}.hn-546-rule-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(14rem,100%),1fr));gap:1rem}.hn-546-rule-columns>div{background:#f1f6f3;border-top:2px solid #31615a;padding:.65rem}.hn-546-rule-columns dl{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.hn-546-rule-columns dt{font-size:.9rem}.hn-546-rule-columns dd{margin:0;text-align:right}.hn-546 .dense{white-space:normal}.hn-546 .hn-542-barrail{min-height:.6rem}@media(max-width:430px){.hn-546 .hn-542-bar-row{grid-template-columns:minmax(0,1fr) minmax(0,11rem);gap:.2rem}.hn-546 .hn-542-bar-row>span:first-child{grid-column:1/-1;font-weight:600}.hn-546 .hn-546-rule-columns dl{grid-template-columns:1fr 1fr}.hn-546 .hn-542-bar-row>span:last-child{text-align:right}}';
 document.head.append(css);
}
