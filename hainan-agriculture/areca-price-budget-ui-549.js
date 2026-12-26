export function mountArecaPriceBudget549(D,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const st=E('style');st.textContent=`.h549-bars .hn-542-bar-row{grid-template-columns:minmax(6rem,14rem) minmax(1rem,1fr) minmax(4.5rem,auto);gap:.6rem}.h549-bars .hn-542-barrail{background:#e7e9e0}.h549-pricepoint{position:relative}.h549-pricepoint::after{position:absolute;z-index:2;right:0;bottom:calc(100% + .15rem);max-width:100%;padding:.35rem .52rem;background:#244941;color:#fff;border-radius:.35rem;box-shadow:0 2px 6px #1b392c44;content:attr(data-h549-tip);font-size:.82rem;opacity:0;pointer-events:none;transition:opacity .1s}.h549-pricepoint:hover::after,.h549-pricepoint:focus-within::after{opacity:1}.h549-pricepoint .hn-542-barrail{cursor:help}.h549-compact .hn-sole-value{font-weight:650;white-space:nowrap}.h549-compact .hn-located-table{width:100%;min-width:0}.h549-compact .hn-subnotes{margin-top:.4rem;margin-bottom:.55rem}.h549-select{box-sizing:border-box;width:min(100%,32rem)}.h550-line-plot{width:100%;display:block;background:#fdfdf8;border:1px solid #d7ded2;border-radius:.6rem;box-sizing:border-box}.h550-linepoint:focus,.h550-linepoint:hover{outline:none}.h550-linepoint:focus .h550-point,.h550-linepoint:hover .h550-point{stroke:#9d5436;stroke-width:3;fill:#fdfdf8}.h550-linepoint{cursor:pointer}.h550-line-info{min-height:1.75rem;font-weight:650;color:#234941;margin:.5rem 0}.h550-line-info a{white-space:nowrap}@media(max-width:600px){.h549-bars .hn-542-bar-row{grid-template-columns:minmax(0,7rem) minmax(1rem,1fr) minmax(3.3rem,auto);gap:.35rem}.h549-compact .h57-scroll{overflow:visible}.h549-compact .hn-located-table{width:100%;min-width:0!important}.h549-compact .hn-located-table thead{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}.h549-compact .hn-located-table tbody{display:block}.h549-compact .hn-located-table tr{display:block;border:1px solid #d8ded3;border-radius:.6rem;margin:.55rem 0;padding:.35rem}.h549-compact .hn-located-table tbody td,.h549-compact .hn-located-table tbody th{width:auto!important;min-width:0!important;display:block;border:0;white-space:normal;overflow-wrap:anywhere;padding:.43rem}.h549-compact .hn-located-table tbody td+td{border-top:1px dashed #d8ded3}.h549-compact .hn-located-table td::before{display:block;content:attr(data-h549-label);color:#426258;font-size:.77rem;font-weight:650;margin-bottom:.12rem}}`;
  document.head.append(st);
  const fix=(u,x)=>valLink(u,String(x)),note=(z,e)=>label(z,e,'hn-subnotes'), mono=x=>E('span',{class:'hn-sole-value'},String(x));
  const lc=(z,e)=>E('span',{},lang(z,e)), cap=(x)=>x.map(y=>String(y)).join(' / ');
  const unit=(z,e)=>z===e?mono(z):E('span',{},lang(z,e));
  const sourceNav=()=>links([['#h549-areca-sources','原始来源与口径','Original sources and reporting basis']]);
  const cl=(area,a)=>{for(const x of area.querySelectorAll('[data-profile-copy]'))x.hidden=a!=='both'&&x.dataset.profileCopy!==a;};
  const mkTable=(heads,rows,a)=>{
    const t=sourceTable(heads,rows);
    t.querySelectorAll('tbody tr').forEach(row=>[...row.children].forEach((x,i)=>{if(i>0&&heads[i])x.setAttribute('data-h549-label',a==='both'?cap(heads[i]):heads[i][a==='en'?1:0]);}));
    return t;
  };
  function choose(select,items,draw) {
    for(const [v,z] of items)select.append(E('option',{value:v},z));
    function paint(a){items.forEach(([v,z,en],i)=>select.options[i].text=a==='both'?z+' / '+en:a==='en'?en:z);draw(a);}
    select.addEventListener('change',()=>paint(preferredLanguage()));watchLanguage(paint);paint(preferredLanguage());
  }
  function bar(name,val,source,scale,attrs={}) {
    return E('li',{class:'hn-542-bar-row',...attrs},[name,E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'background:#31615a;width:'+Math.max(0,Math.min(100,100*Number(val)/scale))+'%'})),fix(source,val)]);
  }
  const BM=D.budgetMeta, PM=D.priceMeta;
  const price=agTab('海南鲜槟榔收购价：采收旺季均价','Hainan fresh areca procurement prices: peak harvest averages','h549-areca-season-price','期刊作者汇编海南省价格监测中心日报。只绘旺季均，不替换原日报、月均或其他行业价格。所有值为加工用鲜果的收购价格。','A journal compilation of published price-monitoring reports. Peak-window means only, not replacements for daily bulletins, monthly summaries, or other industry series. Fresh processing-grade fruit prices.');
  price.classList.add('h549-compact');
  const psel=E('select',{id:'h549-price-mode',class:'h549-select','aria-controls':'h549-price-viz'}),pv=E('div',{id:'h549-price-viz'});
  price.append(E('p',{class:'hn-subnotes'},[...lang('均价观察窗：每年','Mean observation window each year:'),' ',fix(PM.methods,'10-01 – 12-15'),' · ',...lang('正式发表','Published'),' ',fix(PM.pub,PM.published),' · ',...lang('单位：元','Unit: CNY'),' / 500 g']),
   E('div',{class:'hn-542-control'},[E('label',{for:psel.id},lang('数据口径与视图','Reporting basis and view')),psel]),pv,sourceNav());
  hosts.get('market').append(price);
  const priceModes=[['mean','旺季均价（横条）','Peak-window mean (bars)'],['line','旺季均价（折线）','Peak-window mean (line)'],['extrema','原表极值与日期','Published extrema and dates'],['spread','原表波幅与标准差','Published range and standard deviation'],['full','九年原表','All nine years'],['other','另列旬均与市县均','Separate ten-day and county means']];
  function renderPeakLine(a,rows){
    const ns='http://www.w3.org/2000/svg', node=(tag,attrs={},txt)=>{const x=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(txt!==undefined)x.textContent=txt;return x;};
    const W=Math.max(270,(pv.clientWidth||600)-2), H=W<500?238:292, L=W<500?28:42,R=W<500?12:24,T=23,B=35;
    const chart=node('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':a==='zh'?'2016至2024年同旺季鲜槟榔价格折线图':a==='en'?'2016 to 2024 fresh areca peak-window price line chart':'2016–2024 旺季鲜槟榔价格 / Peak-window fresh areca prices',class:'h550-line-plot',width:'100%',height:H});
    const px=i=>L+i*(W-L-R)/(rows.length-1), py=v=>T+(40-Number(v))*(H-T-B)/40;
    for(let k=0;k<=40;k+=10){
      let y=py(k);chart.append(node('line',{x1:L,y1:y,x2:W-R,y2:y,stroke:'#d8e0d3','stroke-width':k===0?1.5:1}),node('text',{x:L-6,y:y+4,'text-anchor':'end',fill:'#4e675e','font-size':W<500?10:12},k));
    }
    rows.forEach((x,i)=>chart.append(node('text',{x:px(i),y:H-B+19,'text-anchor':'middle',fill:'#4e675e','font-size':W<500?9.3:12},x.observation_year)));
    chart.append(node('polyline',{points:rows.map((x,i)=>px(i)+','+py(x.original_mean)).join(' '),fill:'none',stroke:'#31615a','stroke-width':2.6,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}));
    const detail=E('div',{class:'h550-line-info',role:'status','aria-live':'polite','data-h550-line-detail':'true'});
    let valueUnit=a==='zh'?'元/500克':a==='en'?'CNY/500 g':'元 / CNY · 500 g';
    const show=x=>detail.replaceChildren(mono(x.observation_year),document.createTextNode(' · '),fix(x.source_url,x.original_mean),document.createTextNode(' '+valueUnit));
    rows.forEach((x,i)=>{
      const t=x.observation_year+' · '+x.original_mean+' '+valueUnit;
      const g=node('a',{href:x.source_url,target:'_blank',rel:'noopener noreferrer','aria-label':t,tabindex:0,class:'h550-linepoint','data-h550-line-year':x.observation_year});
      g.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',x.source_url);
      g.append(node('circle',{cx:px(i),cy:py(x.original_mean),r:13,fill:'transparent'}),node('circle',{cx:px(i),cy:py(x.original_mean),r:4.6,fill:'#31615a',stroke:'#fdfdf8','stroke-width':1.1,class:'h550-point'}));
      g.addEventListener('pointerenter',()=>show(x));g.addEventListener('focus',()=>show(x));g.addEventListener('pointerdown',()=>show(x));
      chart.append(g);
    });
    show(rows[rows.length-1]);return [chart,detail,note('同一旺季均价按年连线。悬停或键盘聚焦圆点查看确切价格，点圆点或下方数值直接打开原表。','One peak-window mean per year. Hover or focus a point to see its exact value; click a point or the displayed value to open the original table.')];
  }
  function drawPrice(a) {
    const m=psel.value,rows=D.prices;
    const year=x=>E('th',{scope:'row'},fix(x.source_url,x.observation_year));
    const td=(x,z)=>E('td',{},fix(x.source_url,z));
    if(m==='mean'){
      pv.replaceChildren(E('ul',{class:'hn-542-bars h549-bars','aria-label':'Annual peak-period mean procurement prices'},rows.map(x=>bar(fix(x.source_url,x.observation_year),x.original_mean,x.source_url,40,{'class':'hn-542-bar-row h549-pricepoint','data-h549-price-year':x.observation_year,'data-h549-tip':x.observation_year+' · '+x.original_mean+(a==='zh'?' 元/500克':a==='en'?' CNY/500 g':' 元 / CNY · 500 g')}))),note('相同观测窗口逐年列示；这些历史结果由后来文章发表，并非当年实时可获得的估计。','One observation window per year. The compilation was published later; it is not a contemporaneously accessible estimate.'));
    }else if(m==='line'){
      pv.replaceChildren(...renderPeakLine(a,rows),note('相同观测窗口；后来文章汇编，不是观测当年即时可用的价格。','One observation window; the later publication is not a price available contemporaneously.'));
    }else if(m==='extrema'){
      pv.replaceChildren(note('原表至少八年有一端极值日期在均价窗口外。极值并非确定同一均价样本，且均为价格监测日均而非逐户成交。','In at least eight years, a reported extreme falls outside the mean window. Extrema need not share the mean denominator and are monitored daily averages, not individual transactions.'),
       mkTable([['年份','Year'],['最低价','Minimum price'],['最低价日期','Minimum date'],['最高价','Maximum price'],['最高价日期','Maximum date']],rows.map(x=>E('tr',{},[year(x),td(x,x.original_min),td(x,x.original_min_date),td(x,x.original_max),td(x,x.original_max_date)])),a));
    }else if(m==='spread'){
      pv.replaceChildren(note('波幅为表列最高与最低原差；未核标准差是否和旺季均价共用同一日序列，不作为估计均价的置信区间。','The range is the published maximum minus minimum. The standard deviation cannot be assumed to use the mean-window series and is not a confidence interval.'),
        mkTable([['年份','Year'],['原波幅','Reported range'],['原标准差','Reported SD']],rows.map(x=>E('tr',{},[year(x),td(x,x.original_range),td(x,x.original_sd)])),a));
    }else if(m==='full'){
      pv.replaceChildren(note('各原表位置独立保留，不补缺、不合不同窗口。每数皆链接到正式印64原表。','Original cells are retained. No filling or pooling across windows. Each figure links to printed Table 1.'),
      mkTable([['年份','Year'],['最低价','Min price'],['最低日期','Min date'],['最高价','Max price'],['最高日期','Max date'],['旺季平均','Peak mean'],['波幅','Range'],['标准差','SD']],rows.map(x=>E('tr',{'data-h549-full-price':x.observation_year},[year(x),td(x,x.original_min),td(x,x.original_min_date),td(x,x.original_max),td(x,x.original_max_date),td(x,x.original_mean),td(x,x.original_range),td(x,x.original_sd)])),a));
    }else{
      const aux=(list)=>mkTable([['原口径','Reported scope'],['原数','Reported value']],list.map(x=>E('tr',{},[E('th',{scope:'row'},lang(x.zh,x.en)),E('td',{},fix(PM.methods,x.value))])),a);
      pv.replaceChildren(E('p',{class:'hn-subnotes'},[...lang('观察年度','Observation year'),' ',fix(PM.methods,'2024')]),heading('h4','部分旬均：原文明确两端','Selected ten-day means: reported endpoints'),aux(D.separate2024.tenDay),heading('h4','市县另口径的首尾','County-period endpoints, separate basis'),E('p',{class:'hn-subnotes'},[...lang('观察时段','Observation period'),' ',fix(PM.methods,'09-01 – 12-31'),' · ',fix(PM.methods,'12'),' ',...lang('个市县；其余柱未报可读精值。','local jurisdictions; other chart bars lack readable exact labels.')]),aux(D.separate2024.counties),note('两种口径都不是上述旺季均，更不是全年的逐日记录或不同省份实收量。','Neither basis is the peak-period mean; neither is an annual daily series or realized production volume.'));
    }
    cl(pv,a);
  }
  choose(psel,priceModes,drawPrice);
  let lastLineWidth=pv.clientWidth; if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(()=>{const w=pv.clientWidth;if(w!==lastLineWidth){lastLineWidth=w;if(psel.value==='line')drawPrice(preferredLanguage());}});ro.observe(pv);}

  const L={
   '发放问卷':['Questionnaires issued','份','forms'],'有效问卷':['Valid questionnaires','份','forms'],'有效率':['Valid response rate','%','%'],'槟榔种植总面积':['Planted area of respondents','公顷','ha'],'最小种植规模':['Smallest holding planted to areca','公顷','ha'],'最大种植规模':['Largest holding planted to areca','公顷','ha'],
   '肥料费用':['Fertilizer cost','万元/公顷','10,000 CNY/ha'],'肥料比重':['Fertilizer share','%','%'],'农药费用':['Pesticide cost','万元/公顷','10,000 CNY/ha'],'农药比重':['Pesticide share','%','%'],'燃料动力费用':['Fuel and power','万元/公顷','10,000 CNY/ha'],'燃料动力比重':['Fuel and power share','%','%'],'社会化服务费用':['Contracted farm services','万元/公顷','10,000 CNY/ha'],'社会化服务比重':['Contracted services share','%','%'],'生产和灌溉用具费用':['Production and irrigation equipment','万元/公顷','10,000 CNY/ha'],'生产和灌溉用具比重':['Production and irrigation equipment share','%','%'],'物资与服务小计':['Materials and services subtotal','万元/公顷','10,000 CNY/ha'],'物资与服务合计比重':['Total materials and services share','%','%'],
   '家庭用工':['Family labour as reported','工/公顷/年','work units/ha/year'],'雇佣用工':['Hired labour as reported','工/公顷/年','work units/ha/year'],'合计用工':['Total labour as reported','工/公顷/年','work units/ha/year'],'作者核算工资日标准':['Daily labour valuation used by authors','元/日','CNY/day'],
   '物资与服务费用':['Materials and services costs','万元/公顷','10,000 CNY/ha'],'物资与服务费用比重':['Materials and service share of total','%','%'],'人工成本':['Labour cost incl. imputed family labour','万元/公顷','10,000 CNY/ha'],'人工成本比重':['Labour share of total','%','%'],'土地成本':['Land cost','万元/公顷','10,000 CNY/ha'],'土地成本比重':['Land share of total','%','%'],'总成本':['Total cost','万元/公顷','10,000 CNY/ha'],'总成本合计比重':['Total cost share','%','%'],
   '作者报平均面积鲜果产量':['Reported fresh-fruit output per area','千克/公顷','kg/ha'],'鲜果最高收购价格':['Highest sample procurement price','元/千克','CNY/kg'],'鲜果最低收购价格':['Lowest sample procurement price','元/千克','CNY/kg'],'鲜果收购价格':['Mean fresh-fruit procurement price','元/千克','CNY/kg'],'单位面积产值':['Gross output value per area','万元/公顷','10,000 CNY/ha'],'单位面积净利润':['Net profit per area, as reported','万元/公顷','10,000 CNY/ha'],'成本利润率':['Profit-to-cost ratio, as reported','%','%'],
   '户均槟榔总收入':['Areca gross income per household','万元/户','10,000 CNY/household'],'槟榔总收入占户均农业总收入比':['Areca share of household agricultural income','%','%'],'槟榔总收入占户均家庭总收入比':['Areca share of total household income','%','%']
  };
  function record(k,anchor=''){const rows=D.budget.filter(x=>x.metric_original===k&&(!anchor||x.anchor.includes(anchor)));if(rows.length!==1)throw new Error('Unexpected areca record '+k+' '+anchor+' '+rows.length);return rows[0];}
  const ordinary=D.budget.filter(x=>x.metric_original!=='单位面积产量（表头错印）'&&x.metric_original!=='物资与服务小计'&&!(x.anchor==='印61 T3'&&['总成本','人工成本','土地成本','物资与服务费用'].includes(x.metric_original)));
  if(ordinary.length!==39) throw new Error('Areca budget canonical count '+ordinary.length);
  const b=agTab('海南槟榔经营调查：鲜果收入、成本与劳动','Hainan areca operating survey: fresh-fruit revenue, costs and labour','h549-areca-household-budget','八个重点种植县区的经营户问卷；含部分病园及初挂小果的园。非全省统计、非随机代表性样本、非实到账记录或干鲜转换依据。','Survey of growers in eight principal producing areas; includes affected orchards and early-bearing plots. Not a province-wide representative sample, actual bank receipts or a fresh/dry conversion basis.');
  b.classList.add('h549-compact');
  const bs=E('select',{id:'h549-budget-mode',class:'h549-select','aria-controls':'h549-budget-viz'}),bv=E('div',{id:'h549-budget-viz'});
  b.append(E('p',{class:'hn-subnotes'},[...lang('经营核算年度','Operating year'),' ',fix(BM.intro,BM.observationYear),' · ',...lang('访问时段','Survey period'),' ',fix(BM.intro,BM.surveyPeriod),' · ',...lang('期刊发表','Journal issue'),' ',fix(BM.pub,BM.published)]),
   E('div',{class:'hn-542-control'},[E('label',{for:bs.id},lang('经营指标','Operating measures')),bs]),bv,sourceNav());hosts.get('economy').append(b);
  const bModes=[['account','单位面积核算与鲜果价格','Per-area accounts and fresh fruit price'],['cost','成本构成及份额','Costs and shares'],['labour','家庭及雇工','Family and hired labour'],['sample','调查范围与家庭收入','Survey coverage and household income'],['table','全部不重复原数据','Complete distinct valid source values']];
  const trow=(r)=>{const v=L[r.metric_original];if(!v)throw new Error('Missing valid record label '+r.metric_original);return E('tr',{'data-h549-b-record':r.metric_original},[E('th',{scope:'row'},lang(r.metric_original==='作者报平均面积鲜果产量'?'鲜果产量（面积均值）':r.metric_original,v[0])),E('td',{},fix(r.source_url,r.observation_original)),E('td',{},unit(v[1],v[2]))]);};
  const simple=(rows,a)=>mkTable([['原指标','Original measure'],['原数','Original value'],['单位','Unit']],rows.map(trow),a);
  const costrow=(name,cost,share)=>E('tr',{'data-h549-cost':cost.metric_original},[E('th',{scope:'row'},lang(name[0],name[1])),E('td',{},fix(cost.source_url,cost.observation_original)),E('td',{},fix(share.source_url,share.observation_original))]);
  function drawBudget(a){
   if(bs.value==='account'){
    const acc=[record('单位面积产值'),record('单位面积净利润'),record('总成本','T2')],yr=record('作者报平均面积鲜果产量'),pr=record('鲜果收购价格'),lo=record('鲜果最低收购价格'),hi=record('鲜果最高收购价格'),rate=record('成本利润率');
    bv.replaceChildren(heading('h4','面积经营账','Per-area operating account'),E('p',{class:'hn-subnotes'},lang('单位：万元/公顷','Unit: 10,000 CNY/ha')),E('ul',{class:'hn-542-bars h549-bars'},acc.map(r=>bar(lc(r.metric_original,L[r.metric_original][0]),r.observation_original,r.source_url,20,{'data-h549-account':r.metric_original}))),note('农户账面平均，作者原净利润与两显示额相减存在小数位差，保原数不修；家庭工折价及地租等不全是现金。','Published sample averages. Displayed gross value minus cost differs slightly from stated net profit; originals are not overwritten. Imputed labour and land cost are not all cash expenditure.'),heading('h4','鲜果产量、样本收购价与核算比例','Fresh-fruit output, sample price and accounting ratio'),simple([yr,pr,lo,hi,rate],a),note('价格为受访样本市场收购价，无逐笔日付记录；鲜果价不可乘不明确鲜干的官方统计量。','Sample procurement prices, not timestamped individual receipts. Do not apply them to official crop quantities without a defined fresh/dry basis.'));
   }else if(bs.value==='cost'){
    const top=[['物资与服务','Materials and services','物资与服务费用','物资与服务费用比重'],['人工','Labour','人工成本','人工成本比重'],['土地','Land','土地成本','土地成本比重'],['总成本','Total cost','总成本','总成本合计比重']];
    const parts=[['肥料','Fertilizer','肥料费用','肥料比重'],['农药','Pesticide','农药费用','农药比重'],['燃料动力','Fuel and power','燃料动力费用','燃料动力比重'],['社会化服务','Contracted services','社会化服务费用','社会化服务比重'],['生产及灌溉工具','Production and irrigation equipment','生产和灌溉用具费用','生产和灌溉用具比重']];
    const cols=(z,e)=>[['项目','Category'],['万元/公顷','10,000 CNY/ha'],[z,e]];
    const tot=record('物资与服务合计比重');
    bv.replaceChildren(heading('h4','总成本层','Total production costs'),mkTable(cols('占总成本（%）','Share of total cost (%)'),top.map(x=>costrow(x,record(x[2],'T2'),record(x[3],'T2'))),a),heading('h4','物资与服务分项','Materials and services detail'),mkTable(cols('占物资及服务（%）','Share of materials/services (%)'),parts.map(x=>costrow(x,record(x[2],'T1'),record(x[3],'T1'))).concat(E('tr',{},[E('th',{scope:'row'},lang('小计','Subtotal')),E('td',{},lang('同上表物资与服务','Equals materials/services above')),E('td',{},fix(tot.source_url,tot.observation_original))])),a),note('两层百分比分母不同。燃料原表与正文、物资服务原表之间有小差；原详细来源并列，不作修订或强行合算。','The two percentage denominators differ. Fuel and materials figures have minor source discrepancies. Both readings are documented, not overwritten or combined.'));
   }else if(bs.value==='labour'){
    bv.replaceChildren(heading('h4','每公顷一年用工及折算规则','Labour units per hectare per year and valuation rule'),simple(['家庭用工','雇佣用工','合计用工','作者核算工资日标准'].map(x=>record(x)),a),note('原文家庭劳力按工日折价，合计用工不当实际工资支付人数；最后一项是作者核算规则，不是样本实薪。','The paper imputes family labour using workdays. Total work units are not paid headcounts; the last figure is the accounting rule, not observed wages.'));
   }else if(bs.value==='sample'){
    bv.replaceChildren(heading('h4','有效样本与种植规模','Valid sample and planted area'),simple(['发放问卷','有效问卷','有效率','槟榔种植总面积','最小种植规模','最大种植规模'].map(x=>record(x)),a),heading('h4','样本家庭收入构成','Income composition of surveyed households'),simple(['户均槟榔总收入','槟榔总收入占户均农业总收入比','槟榔总收入占户均家庭总收入比'].map(x=>record(x)),a),note('种植面积是受访户覆盖而非收获率。家庭收入与面积利润的单位、分母、时间定义不同，不按两者反推规模。','Planted area covers respondents, not the harvesting rate. Household income and per-area profit have different denominators and are not used to infer farm size.'));
   }else{
    bv.replaceChildren(note('同报告同指标同值仅列一次。源文错误表头的产量格和两处冲突另在来源说明，不当可靠数量。','Identical repeated metrics appear once. The mislabelled output cell and conflicting readings are documented in the sources, not promoted as reliable quantities.'),simple(ordinary,a));
   }
   cl(bv,a);
  }
  choose(bs,bModes,drawBudget);
  const dalu=agTab('琼海大路：既有胡椒采收与配置实况','Dalu, Qionghai: documented pepper harvest and configurations','h550-dalu-harvest',
    '同一基地的历史现场说明，不新增经营点或重复计算产量。','Historical reporting from one demonstration base; no additional site or duplicated output.');
  dalu.append(E('p',{class:'hn-subnotes'},[fix('https://www.catassbri.cn/contents/3991/220701.html#:~:text=%E6%88%91%E6%89%80%E7%90%BC%E6%B5%B7%E5%A4%A7%E8%B7%AF%E8%83%A1%E6%A4%92%E5%9F%BA%E5%9C%B0%E5%B7%B2%E5%91%88%E7%8E%B0%E5%87%BA%E4%B8%80%E7%89%87%E7%B9%81%E5%BF%99%E7%9A%84%E9%87%87%E6%94%B6%E6%99%AF%E8%B1%A1','2018-07-10'),' · ',...lang('香饮所当时记录热引1号胡椒正在采收，非首次采收；未报告槟榔树龄、首采或产量。','CATAS reported Reyin No. 1 pepper being harvested at that time, not first harvest. Areca age, first harvest and output were unreported.')]),
    E('p',{class:'hn-subnotes'},lang('同基地三种不同示范：胡椒—槟榔间作、胡椒宽窄行机械深翻肥培、传统胡椒高产栽培。既有鲜产均值及单株极值都是基地报道，非间作单臂。','The same base includes pepper–areca intercropping, mechanised wide/narrow-row pepper management, and a traditional high-yield pepper demonstration. Existing fresh output and plant maxima refer to the base, not an identified treatment.')),
    links([['#h550-dalu-pepper-mean','查看已列基地鲜产原数','Existing reported base output'],['#h550-dalu-pepper-max','查看已列单株鲜产原数','Existing reported plant maximum'],['#h57-case-HN-QH-DALU-PEPPER-ARECA-DEMO-2018','原有实地案例及取样边界','Existing field case and sampling scope']]));
  hosts.get('systems').append(dalu);

  const toledoMain='https://www.nature.com/articles/s43247-026-03794-4';
  const toledoMethod=toledoMain+'#:~:text=In%20China%2C%20we%20conducted%20research%20on%20three%20cocoa%20farms';
  const toledoCaption=toledoMain+'#:~:text=In%20China%2C%20categories%20were%20monoculture';
  const toledoData='https://zenodo.org/records/20024210/preview/Data_SEM.csv?include_deleted=0';
  const cocoa=agTab('万宁兴隆可可园：实际配置与冠层覆盖','Xinglong, Wanning: observed cocoa systems and canopy cover','h550-xinglong-cocoa-canopy',
    '同一植物园研究地点的三个可可园，原始资料按样方给冠层。不同遮荫类型各只有一个园，不能按九个独立农场或海南普遍覆盖估计。','Three cocoa sites at one botanical-garden study location. Source canopy values are by plot. One site per shade regime, not nine independent farms or a provincial estimate.');
  const cocoaGroups=[
    ['可可无荫树','Unshaded cocoa',[['NO1','0'],['NO2','0'],['NO3','0']]],
    ['可可＋槟榔','Cocoa + areca palms',[['AO1','19.1'],['AO2','21.8'],['AO3','15.5']]],
    ['可可＋椰子','Cocoa + coconut palms',[['SO1','57.4'],['SO2','40.2'],['SO3','43.3']]]
  ];
  cocoa.append(E('p',{class:'hn-subnotes'},[...lang('海南观测季','Hainan observation season'),' ',fix(toledoMain,'2023-03 – 07'),' · ',...lang('真实园数','Cocoa sites'),' ',fix(toledoMethod,'3'),' · ',...lang('每园样方','Plots per site'),' ',fix(toledoMethod,'3'),' · ',...lang('合计原样方','Total plots'),' ',fix(toledoMethod,'9'),' · ',...lang('样方规格','Plot size'),' ',fix(toledoMethod,'10×10'),' ',...lang('米','m')]),
    E('p',{class:'hn-subnotes'},[...lang('每园面积','Each site area'),' ',fix(toledoMethod,'<2'),' ',...lang('公顷；园间最短','ha; sites at least'),' ',fix(toledoMethod,'100'),' ',...lang('米；样方间最短','m apart; plots at least'),' ',fix(toledoMethod,'10'),' ',...lang('米。冠层原按每样方','m apart. Per-plot canopy based on'),' ',fix(toledoMethod,'5'),' ',...lang('张照片计算。','photographs.')]),
    E('p',{class:'hn-subnotes'},lang('下图为同篇公开Data_SEM的各样方冠层百分比；同一样方重复记录的同一覆盖值仅显示一次。','Bars show canopy percent for each plot in the study’s public Data_SEM file. The same canopy value repeated across flower records is displayed once.')),
    ...cocoaGroups.flatMap(([z,e,rr])=>[heading('h4',z,e),E('ul',{class:'hn-542-bars h549-bars','aria-label':z+' / '+e},rr.map(([id,val])=>E('li',{class:'hn-542-bar-row','data-h550-cocoa-plot':id},[mono(id),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'background:#31615a;width:'+Number(val)+'%'})),E('span',{},[fix(toledoData,val),'%'])])))]),
    note('原方法将槟榔荫蔽组划为低覆盖，椰荫蔽组中覆盖；原图注与正文、个别原样方数不完全一致。未据此调整任何组别。表内不报告坐果、可可实收或槟榔/椰子保产。','Published classes are low shade for areca and intermediate shade for coconut. Figure-caption, method and individual plot values do not fully agree; no groups were reassigned. This is not fruit-set, harvested cocoa or companion-crop yield evidence.'),
    links([['#h550-cocoa-sources','原始来源、分组与范围','Original sources, classes and scope']]));
  hosts.get('stage').append(cocoa);
  methods.append(E('section',{class:'hn-plate h549-compact',id:'h550-cocoa-sources'},[
    heading('h3','兴隆可可园：原始冠层与样本边界','Xinglong cocoa plots: original canopy and sampling scope'),
    note('正式方法描述槟榔荫组与椰荫组仅各一个园；同一组人员管理、园内三个重复样方，不能作为九个独立经营者或农林复合因果实验。资料仓冠层值为每样方同一显示值，在花记录中重复。','The areca and coconut shade regimes each correspond to one site. Common management and three within-site plots do not provide nine independent operators or a causal experiment. Canopy values repeat across flower records at the same plot.'),
    E('p',{class:'hn-subnotes'},[...lang('原方法槟榔低荫组','Methods: low areca shade'),' ',fix(toledoMethod,'<30%'),' · ',...lang('正式图2图注却写','Fig. 2 caption instead gives'),' ',fix(toledoCaption,'30–40%'),'；',...lang('原方法及图注椰荫组','Methods and caption: coconut shade'),' ',fix(toledoMethod,'40–50%'),'，',...lang('但原仓 SO1 高于此区间（精值见前图）。三条原口径并留，不重组。','while original plot SO1 exceeds it (exact value in the chart). These source statements are retained without reassignment.')]),
    note('研究地为万宁兴隆热带植物园，位置只到研究地，原样方坐标未公开。来源未提供可用的本地可可成熟产量或槟榔、椰子实收；不生成配置效应、省树龄或经营份额。','The study-location coordinates are for Xinglong Tropical Botanical Garden, not individual plots. These records provide no mature cocoa yield or harvested areca/coconut measure and support no province-wide inference.'),
    links([[toledoMethod,'正式方法园地原段','Original study-design paragraph'],[toledoCaption,'正式图2图注','Original Fig. 2 caption'],[toledoData,'Zenodo同篇数据原表','Original Data_SEM file on Zenodo'],['https://zenodo.org/records/20024210','公开数据与代码记录','Public data and code record'],['#h550-xinglong-cocoa-canopy','返回冠层数据','Return to canopy data']]) ]));
  methods.append(E('section',{class:'hn-plate h549-compact',id:'h549-areca-sources'},[
   heading('h3','鲜槟榔价格与生产成本：原始来源','Fresh areca prices and production costs: sources and scope'),
   heading('h4','陈君等：旺季价格','Chen et al.: peak-season prices'),
   note('期刊作者整理同一省级价格监测中心日报，不是第二套独立样本。均价观测窗和原极值日期不一致，不能把波幅/标准差当均值的同口径置信区间。作者文章到后来发表才可获得，不用于提前获得的历史回放输入；原日报继续独立。','The journal compiles the same provincial price-monitoring reports, not a second sample. Mean windows and extreme dates do not necessarily align; the range and SD are not a confidence interval. The later publication cannot be treated as information already available at the historical observation dates. Original daily reports remain separate.'),
   links([[PM.pub,'陈君等正式原刊','Chen et al., journal article'],[PM.methods,'原均价、旬、市县定义（印62）','Mean and other reporting windows (printed p62)'],[PM.table,'九年原表1（印64）','Original nine-year Table 1 (printed p64)'],['#h549-areca-season-price','返回价格数据','Return to price data']]),
   heading('h4','申丹艳等：八地产经营户调查','Shen et al.: surveyed holdings in eight producing areas'),
   note('实地范围定安、屯昌、琼海、万宁、琼中、保亭、陵水、三亚。定向调查没有地区权重或成熟/采收占比，不把调研均值作为全省产值、实际现金流或正常盛产园收益。人工包含家庭用工折价，土地费用含机会成本。表3橡胶和甘蔗来自其他材料，不是同一家户对照，本表不引这两列。','The survey covers Ding’an, Tunchang, Qionghai, Wanning, Qiongzhong, Baoting, Lingshui and Sanya. No regional weights or bearing/harvesting shares are supplied. Labour includes imputed family work and land costs include opportunity costs. External rubber and sugarcane rows in Table 3 are not matched respondent controls and are excluded.'),
   E('p',{class:'hn-subnotes'},[...lang('原表1燃料动力占物资服务','Fuel share of materials/services, printed T1'),' ',fix(BM.t1,'3.90%'),'；',...lang('正文原报','Text reports'),' ',fix(BM.t1,'4.1%'),'。']),
   E('p',{class:'hn-subnotes'},[...lang('原表1、2物资服务','Materials/services, T1 and T2'),' ',fix(BM.t23,'1.54'),'；',...lang('表3原写','T3 prints'),' ',fix(BM.t23,'1.53'),' ',...lang('万元/公顷；不改正原作者。','10,000 CNY/ha; retain the discrepancy.')]),
   E('p',{class:'hn-subnotes'},[...lang('表3单位面积产量格原写','The T3 output cell prints'),' ',fix(BM.t23,'0.69'),'；',...lang('表头误标万元/公顷，单位不明，不呈为数量。正文鲜果产量以正文为依据，不自行换算错表。','The heading is mislabelled in monetary units; it is not a usable quantity. Fresh-fruit output relies on the explicit prose, not an inferred correction.')]),
   note('同一篇中的总成本、人工、土地和物资服务相同重复格仅保一次；原净利润和两显示额的复算差不覆盖，成本利润率仅原显示。与陈君同年度旺季均价窗口/调查来源不同，且鲜果计量单位不同，不合成价格趋势或省一级产值排名。','Repeated identical cost fields are displayed once; the printed net profit and ratio remain as reported despite rounding discrepancies. Chen’s compilation and the survey have different windows, sources and units. Do not combine them into a price trend or provincial ranking.'),
   links([[BM.pub,'申丹艳等正式原刊','Shen et al., journal article'],[BM.intro,'印59：样本与方法','Printed p59: survey and method'],[BM.t1,'印60：物资及劳动','Printed p60: materials and labour'],[BM.t23,'印61：总成本、收益和家庭','Printed p61: total costs, returns and households'],['#h549-areca-household-budget','返回样本经营账','Return to operating accounts']])
  ]));
}
