export function mount560(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const B=x=>E('span',{class:'hn-sole-value'},String(x));
  const L=(z,e)=>E('span',{},lang(z,e));
  const joint=(p,l)=>p[0]===p[1]?p[0]:l==='en'?p[1]:l==='both'?p[0]+' / '+p[1]:p[0];
  const sync=(el,l)=>{for(const n of el.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;};
  const controls=(...entries)=>E('div',{class:'h560-controls'},entries.map(([id,z,e,choices])=>{
    const s=E('select',{id});for(const [value,zh,en] of choices){const q=E('option',{value},zh);q.h560Pair=[zh,en];s.append(q);}
    return E('div',{},[E('label',{for:id},lang(z,e)),s]);
  }));
  const localize=(el,l)=>{for(const opt of el.querySelectorAll('option'))if(opt.h560Pair)opt.textContent=joint(opt.h560Pair,l);};
  const td=(text,cap)=>E('td',{},[cap?E('span',{class:'h560-mobile-label'},lang(...cap)):null,...(Array.isArray(text)?text:[text])]);
  const cell=(r,field,url,type,cap)=>td(r[field]===''?B('—'):valLink(r[url],String(r[field])+(type||'')),cap);
  const unitPairs={'公顷':['公顷','ha'],'吨':['吨','t'],'万个':['万个','10,000 nuts'],'元/斤（500克）':['元/斤（500克）','CNY/500 g'],'亿元':['亿元','100 million CNY'],'个县市':['个县市','counties'],'个乡镇':['个乡镇','townships'],'个园':['个园','orchards'],'hm²':['hm²','ha'],'份':['份','samples']};
  const units=u=>L(...(unitPairs[u]||[u,u]));
  const pairBar=(name,raw,url,max,attrs={})=>E('li',attrs,[name,E('span',{class:'h560-track','aria-hidden':'true'},E('i',{style:'width:'+100*Number(raw)/max+'%'})),valLink(url,String(raw))]);
  document.head.append(E('style',{},`
    #h560-yearbook,#h560-areca,#h560-source,#h560-history,#h560-li{scroll-margin-top:5rem}
    .h560-controls{display:flex;flex-wrap:wrap;gap:.6rem .9rem;margin:.7rem 0}
    .h560-controls>div{min-width:0;display:grid;gap:.3rem}
    .h560-controls select{color:inherit;font:inherit;border:1px solid #88a99b;border-radius:6px;padding:.4rem .5rem;background:white;max-width:100%}
    .h560-big-table{min-width:0}.h560-big-table table{min-width:0!important;table-layout:fixed;width:100%}
    .h560-big-table th,.h560-big-table td{overflow-wrap:anywhere;vertical-align:top}
    .h560-mobile-label{display:none;font-size:.78rem;color:#436458;font-weight:400}
    .h560-bar{list-style:none;padding:0;display:grid;gap:.5rem}
    .h560-bar li{display:grid;grid-template-columns:minmax(7rem,1.45fr) minmax(3rem,1.6fr) minmax(3rem,.65fr);gap:.4rem;align-items:center}
    .h560-track{height:.83rem;display:block;background:#e8f0ed;border-radius:4px;overflow:hidden}
    .h560-track i{display:block;height:100%;background:#287969;border-radius:4px}
    .h560-sample-plot svg{width:100%;height:auto;min-width:0;display:block}
    .h560-sample-plot svg a:focus circle,.h560-sample-plot svg a:hover circle{stroke:#173e33;stroke-width:2.2;r:5.5}
    .h560-detail{min-height:2.1rem;padding:.5rem;background:#e8f0ed;border-radius:6px;margin:.3rem 0}
    .h560-big-table td .h560-sub{font-size:.8rem;display:block;color:#426353}
    @media(max-width:650px){
      .h560-controls{display:grid;grid-template-columns:minmax(0,1fr);gap:.42rem}
      .h560-controls select{width:100%}
      .h560-big-table table,.h560-big-table tbody{display:block}
      .h560-big-table thead{position:absolute;overflow:hidden;width:1px;height:1px;clip-path:inset(50%)}
      .h560-big-table tr{width:100%;box-sizing:border-box;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem .65rem;padding:.55rem .3rem;border-bottom:1px solid #b8cfc3}
      .h560-big-table th,.h560-big-table td{display:block;padding:0;border:0;min-width:0;width:auto!important}
      .h560-big-table th{grid-column:1/-1}
      .h560-mobile-label{display:block}
      .h560-bar li{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(3rem,.55fr)}
      .h560-detail{min-height:3rem}
    }
  `));
  function table(cols,rows){const x=sourceTable(cols,rows);x.classList.add('h560-big-table');return x;}
  function optCtl(){
   const el=controls(['h560-year','观察年度','Observation year',[['2023','2023','2023'],['2024','2024','2024']]],
    ['h560-year-view','查看','View',[['sector','一级行业原产值图','Top-level sector value chart'],['value','完整原产值与构成表','Full original value and share table'],['physical-year_end_area','作物年末面积图','Crop year-end area chart'],['physical-new_planting_area','作物当年新种面积图','Crop new planting area chart'],['physical-harvest_area','作物收获面积图','Crop harvested area chart'],['physical-aggregate_output','重量作物产量图（椰果单列）','Crop output weight (coconut separately)'],['physical-table','作物完整原表','Complete original crop table']]]);
   return el;
  }
  const y=agTab('海南省统计年鉴：原产值层级与作物物量','Hainan statistical yearbooks: gross output hierarchy and crop quantities','h560-yearbook',
    '观察年度按原表，非年鉴刊年。完整现价原值、原构成及作物物量可切换。旧公报与正式年鉴同年度同指标是统计版本或精度差异，不是新增独立调查。',
    'Observation years follow the original tables, not edition years. Switch between reported current-price values, original shares and crop quantities. Prior bulletins and yearbook figures for the same year and measure represent vintages or precision, not independent surveys.');
  const yc=optCtl(),yo=E('div',{id:'h560-year-data'});y.append(yc,yo,links([['#h560-source','官方原表和历史口径','Official tables and version definitions']]));hosts.get('crop').prepend(y);
  const years=yc.querySelector('#h560-year'),view=yc.querySelector('#h560-year-view');
  const measure=[['year_end_area','年末面积','Year-end area'],['new_planting_area','当年新种','New planting area'],['harvest_area','收获面积','Harvested area'],['aggregate_output','产品量','Output']];
  const vc=[['原行业层级','Published hierarchy'],['当年价（亿元）','Current-price output (100 million CNY)'],['占全省行业总值（%）','Share of total agricultural sectors (%)']];
  const pc=[['作物','Crop'],...measure.map(([m,z,e])=>[z,e])];
  function updateYear(l=preferredLanguage()){try{
   localize(yc,l);const yy=years.value,v=view.value,A=D.value[yy],P=D.physical[yy];
   if(v==='sector'){
    const r=A.filter(x=>x.parent==='total'),max=Math.max(...r.map(x=>+x.v));
    yo.replaceChildren(E('ul',{class:'h560-bar'},r.map(x=>pairBar(L(x.z,x.e),x.v,x.u,max,{'data-h560-sector':x.k}))),
      label('单位亿元；一级行业才同分母。下级品组原值和构成见完整表，不能把父子层相加。','Unit: 100 million CNY. Only top-level sectors share the denominator; subordinate groups are in the full table and must not be added to their parents.','hn-subnotes'));return;
   }
   if(v==='value'){
    const par=new Map(A.map(x=>[x.k,x]));
    yo.replaceChildren(table(vc,A.map(r=>{
     let name=L(r.z,r.e);const p=par.get(r.parent);
     const sub=p?E('small',{class:'h560-sub'},lang('上级：'+p.z,'Parent: '+p.e)):null;
     const same=r.same?E('span',{class:'h560-sub'},lang('旧公报同值，仅增原年鉴出处','Already in the prior bulletin; additional yearbook source only')):null;
     return E('tr',{'data-h560-value':r.k},[E('th',{scope:'row'},[name,sub,same]),cell(r,'v','u','',vc[1]),cell(r,'per','pu','%',vc[2])]);
    })),label('原百分比分母为全省农林牧渔业总产值，豆类比例原表未列，不填零。年度总量、子类和作物不得混用。','Original shares divide by total province agriculture, forestry, livestock and fisheries output. The bean-group share is absent and not zero. Sector totals, subgroups and crop-specific values must not be conflated.','hn-subnotes'));return;
   }
   if(v==='physical-table'){
    const names=[...new Map(P.map(x=>[x.c,x])).values()];
    yo.replaceChildren(table(pc,names.map(r=>{
     return E('tr',{'data-h560-physical':r.c},[E('th',{scope:'row'},L(r.z,r.e)),...measure.map(([m],i)=>{
       const x=P.find(q=>q.c===r.c&&q.m===m);
       return td([valLink(x.u,x.v),' ',units(x.unit),x.same?E('small',{class:'h560-sub'},lang('旧值的原单位复核，非第二观测','Original-unit corroboration of existing value, not another observation')):null],pc[i+1]);
     })]);
    })),label('年末、新种、收获和产量为不同量。重量原表未注鲜干；椰果量为计数。收获面积不等于实际首采、首次割胶或龄组。胡椒仅在已核正式年鉴的相应年度列示；原月报另有同年度统计版本，年末面积小于收获面积也不能用两者相减估计阶段。','Year-end area, new plantings, harvested area and output are different measures. The source does not specify fresh/dry weight. Coconut is a count. Harvested area does not establish first harvest, first tapping or an age group. Black pepper is shown only for the verified yearbook year; the earlier monthly bulletin is a separate statistical vintage. Smaller year-end than harvested area is not a stage decomposition.','hn-subnotes'));return;
   }
   const m=v.slice('physical-'.length),values=P.filter(x=>x.m===m),same=values.filter(x=>x.unit==='万个'),r=values.filter(x=>x.unit!=='万个'),max=Math.max(...r.map(x=>+x.v));
   yo.replaceChildren(E('ul',{class:'h560-bar'},r.map(x=>pairBar(L(x.z,x.e),x.v,x.u,max,{'data-h560-cropbar':x.c}))),units(r[0].unit),
     ...same.map(x=>E('p',{class:'hn-subnotes'},[L(x.z+'（果实数量单列）',x.e+' (separate nut count)'),' ',valLink(x.u,x.v),' ',units(x.unit)])),
     label('同一单位才绘在同图，原值与统计版本见全表。','Only one unit shares the chart; the full table gives original values and statistical vintages.','hn-subnotes'));
  }finally{sync(y,l);}}
  years.onchange=view.onchange=()=>updateYear();watchLanguage(updateYear);updateYear();

  const ac=agTab('槟榔种质调查：原始编号的树龄与海拔','Areca germplasm survey: original accessions, ages and elevations','h560-areca',
   '这是重发园内选取的候选资源，非代表性省域年龄清查。原面积字段在同一地段多次出现，只在表内逐编号留存，不加总或绘为经营面积。',
   'Candidate accessions come from selected severely affected orchards, not a representative provincial age inventory. Repeated plot areas remain attached to individual source records and are neither summed nor plotted as operating areas.');
  const acCtl=controls(['h560-areca-city','地区','Place',[['*','全部','All'],['屯昌','屯昌','Tunchang'],['琼海','琼海','Qionghai'],['万宁','万宁','Wanning']]],
    ['h560-areca-view','查看','View',[['age','逐编号树龄图','Age by original accession'],['height','逐编号海拔图','Elevation by original accession'],['table','全部原编号数据表','All original accession records']]]);
  const acBody=E('div',{id:'h560-areca-data'});ac.append(acCtl,acBody,links([['#h560-source','核查选样、原表和口径','Check selection, original table and scope']]));hosts.get('stage').prepend(ac);
  const county=acCtl.querySelector('#h560-areca-city'),av=acCtl.querySelector('#h560-areca-view');
  const acCols=[['地点与原编号','Location and original ID'],['原树龄（年）','Reported age (years)'],['海拔（m）','Elevation (m)'],['原重复面积（ha；不加总）','Reported repeated area (ha; non-additive)'],['地形／土壤','Terrain / soil']];
  const SVG='http://www.w3.org/2000/svg',S=(tag,attrs={},text)=>{const n=document.createElementNS(SVG,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n;};
  function updateAreca(l=preferredLanguage()){try{
   localize(acCtl,l);const rs=D.areca.filter(x=>county.value==='*'||x.city===county.value),m=av.value;
   if(m==='table'){
    acBody.replaceChildren(table(acCols,rs.map(r=>E('tr',{'data-h560-accession':r.id},[
      E('th',{scope:'row'},[L(r.z,r.e),' · ',B(r.id)]),cell(r,'age','u','',acCols[1]),cell(r,'height','u','',acCols[2]),cell(r,'area','u','',acCols[3]),td([L(r.tz,r.te),' / ',L(r.sz,r.se)],acCols[4])
     ]))));return;
   }
   const plot=E('div',{class:'h560-sample-plot'}),narrow=matchMedia('(max-width:650px)').matches,W=narrow?340:750,H=narrow?235:250,Lx=38,R=14,top=21,bottom=30;
   const max=Math.ceil(Math.max(...rs.map(x=>+x[m]))/(m==='age'?20:20))*20,lo=0,minId=+rs[0].id,maxId=+rs.at(-1).id;
   const X=r=>Lx+(W-Lx-R)*(maxId===minId?.5:(+r.id-minId)/(maxId-minId)),Y=n=>H-bottom-(H-top-bottom)*(n-lo)/(max-lo);
   const svg=S('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':joint(m==='age'?['原编号—树龄散点（年）','Original accession age scatter (years)']:['原编号—海拔散点（m）','Original accession elevation scatter (m)'],l)});
   for(let j=0;j<=4;j++){const v=max*j/4;svg.append(S('line',{x1:Lx,y1:Y(v),x2:W-R,y2:Y(v),stroke:'#dde8e1'}),S('text',{x:Lx-6,y:Y(v)+3,'text-anchor':'end','font-size':'10',fill:'#385a4e'},Number(v.toFixed(2))));}
   for(let j=0;j<=4;j++){const v=Math.round(minId+(maxId-minId)*j/4);svg.append(S('text',{x:X({id:v}),y:H-8,'text-anchor':'middle','font-size':'10',fill:'#385a4e'},v));}
   const d=E('p',{class:'h560-detail','aria-live':'polite'},lang('悬停、轻触或聚焦原编号可看数值；每点可打开同一正式原表。','Hover, tap or focus an accession to see its value; each point opens the formal table.'));
   const color={'屯昌':'#176d64','琼海':'#a55a34','万宁':'#416fa4'};
   for(const r of rs){
     const a=S('a',{href:r.u,target:'_blank',rel:'noopener noreferrer',tabindex:'0','data-h560-point':r.id});
     const title=joint([r.z,r.e],l)+' · '+r.id+' · '+r[m]+' '+(m==='age'?joint(['年','years'],l):'m');a.append(S('title',{},title),S('circle',{cx:X(r),cy:Y(+r[m]),r:narrow?'3.2':'4.2',fill:color[r.city],stroke:'#fff','stroke-width':'.6'}));
     function detail(){d.replaceChildren(L(r.z,r.e),' · ',B(r.id),' · ',L(m==='age'?'原树龄':'海拔',m==='age'?'Reported age':'Elevation'),' ',valLink(r.u,r[m]),' ',m==='age'?L('年','years'):B('m'));sync(d,l);}
     a.addEventListener('pointerenter',detail);a.addEventListener('focus',detail);svg.append(a);
   }
   plot.append(svg,E('p',{class:'hn-subnotes'},[L('横轴为原编号；点色为来源地。','Horizontal axis is original accession ID; color marks the source place.'),' ',...Object.entries(color).filter(([a])=>county.value==='*'||county.value===a).flatMap(([a,c])=>[E('span',{style:'color:'+c},' ● '),L(a,D.areca.find(x=>x.city===a).cityE)])]),d);
   acBody.replaceChildren(plot);
  }finally{sync(ac,l);}}
  county.onchange=av.onchange=()=>updateAreca();watchLanguage(updateAreca);matchMedia('(max-width:650px)').addEventListener('change',()=>updateAreca());updateAreca();

  const hc=agTab('槟榔行业历年原报：与企业周价分开','Historical areca industry reports, separate from weekly company prices','h560-history',
    '行业自报种植环节产值、鲜果历史均价和收购季均价。没有原统计样本与加权，不用于官方单品排名或全年均价推断。','Industry-reported planting-sector values, historic fresh-fruit mean quotes and a procurement-season mean. Sampling and weighting are unreported; not an official crop ranking or inferred calendar-year mean.');
  const hCols=[['观察期／指标','Observation / measure'],['原报数值','Reported value'],['发布日','Publication date']];
  hc.append(table(hCols,D.historical.map(r=>E('tr',{'data-h560-industry':r.id},[E('th',{scope:'row'},[B(r.period.replace('年原报告收购季','')),' ',r.period.includes('收购季')?L('原报告收购季','Reported procurement season'):null,' · ',L(r.z,r.e)]),td([valLink(r.u,r.v),' ',units(r.unit)],hCols[1]),td(valLink(r.u,r.pub),hCols[2])]))),links([['#hnprice','查看独立企业周价动态曲线','Open the separate weekly price chart'],['#h560-source','出处与行业口径','Sources and industry definitions']]));hosts.get('crop').append(hc);
  const li=agTab('儋州研究胶林实际建植与观测树龄','Danzhou research stands: actual planting years and observed ages','h560-li',
    '同一试验地四林分，2023年9月观察。各龄一林分，未记录割胶或省龄组；不拆为独立农场。','Four stands on one experimental field observed in September 2023. One stand per age; tapping and province-wide age groups are not established. Not independent farms.');
  const liCols=[['实际建植年','Planting year'],['原观察树龄（年）','Observed age (years)']];
  li.append(table(liCols,D.li.map(r=>E('tr',{'data-h560-li':r.year},[E('th',{scope:'row'},valLink(r.u,r.year)),td(valLink(r.au,r.age),liCols[1])]))),links([['#h560-source','原正式方法与表','Original published methods and table']]));hosts.get('stage').append(li);

  const sc=E('section',{id:'h560-source',class:'hn-plate'},[heading('h3','年鉴、槟榔种质、企业周价与实际胶林的直接出处','Direct sources: yearbooks, areca accessions, company prices and research stands')]);
  for(const yy of ['2023','2024']){
   const root=D.value[yy][0],pages=[...new Set(D.physical[yy].map(x=>x.u))];
   sc.append(E('details',{},[E('summary',{},[B(yy),' ',L('统计年度：原值与物量原表','Observation year: original value and physical tables')]),links([[root.u,'当年价原表','Original current-price table'],[root.pu,'构成原表','Original share table'],...pages.map(u=>[u,'作物物量原页','Original crop-quantity page'])])]));
  }
  sc.append(E('p',{class:'hn-subnotes'},[
    L('上一公报已有同年总量','The previous bulletin already has the same total'),' ',B('2023'),' · ',L('不新增独立值；后一年度初步与正式年鉴不等','No new independent value. The next year differs between the preliminary bulletin and yearbook'),' ',valLink(D.value['2024'][0].u,'2605.41'),' / ',B('2605.38'),' ',L('亿元，原口径并列。','100 million CNY, two published vintages.')
  ]),label('作物收获面积或年产量的前期资料仍保留，不与年鉴同指标加倍计数；年末面积和当年新植是不同流量／存量。橡胶的原公顷数精确复核旧万亩转换。','Earlier harvested-area or annual-output values remain available, not doubled with the same yearbook measures. Year-end area and new planting are different stock/flow quantities. The original rubber hectares corroborate the earlier converted area.','hn-subnotes'),
   heading('h4','原槟榔调查选样范围','Original areca selection and coverage'),
   table([['原范围指标','Original frame measure'],['原报值','Reported figure']],D.scope.map((r,i)=>E('tr',{'data-h560-scope':i},[E('th',{scope:'row'},L(r.z,r.e)),td([valLink(r.u,r.v),' ',units(r.unit)],['原报值','Reported figure'])]))),
   E('p',{class:'hn-subnotes'},[L('正文原称树龄范围','Text reports age range'),' ',B('7–22'),' ',L('年；表1实际编号','years; Table 1 accessions show'),' ',B('7–35'),' ',L('年。其中超过正文上限的编号','years. IDs exceeding the text’s upper limit'),' ',B('11'),' ',L('份（据表1计算）。候选资源、叶样和重发园的分母均分开，不算流行率、始果率或省域树龄。','(computed from Table 1). Accessions, leaves and affected orchards are different denominators; no disease prevalence, first bearing or provincial age distribution.')]),
   links([[D.areca[0].u,'期刊原表1','Journal Table 1'],[D.scope[0].u,'原调查与选样方法','Original survey and sampling methods'],[D.historical[0].u,'企业行业原文','Company industry report'],['https://blbbw.cn/index/point/detail.html?id=44','企业周价原报告入口','Company weekly source report'],[D.li[0].u,'胶林研究原方法','Rubber-stand methods'],[D.li[0].au,'胶林研究原表1','Rubber-stand Table 1'],['https://hnxwfbt.hinews.cn/xinwen/show-2840.html','琼中2025县级发布会原实录（旧值补原出处）','Qiongzhong original 2025 county briefing (existing values; source enrichment only)']]),
   links([['#h560-yearbook','回原年鉴图表','Return to yearbook charts'],['#h560-areca','回槟榔样本','Return to areca records'],['#h560-history','回行业历史值','Return to historical industry data'],['#h560-li','回地方胶林','Return to observed rubber stands']]));
  methods.append(sc);
}
