export function mountLocal555(D,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
 const L=(pair)=>E('span',{},lang(...pair));
 const foot=(z,e)=>label(z,e,'hn-subnotes');
 const B=(raw)=>E('span',{class:'hn-sole-value'},raw);
 const joint=(pair,l)=>l==='en'?pair[1]:l==='both'?pair[0]+' / '+pair[1]:pair[0];
 const data=(r,s)=>s?valLink(r.url,s):B('—');
 const columns={county:[['品目与量类','Crop and measure'],['原报值','Reported value'],['原报同比','Reported YoY']],
   age:[['样区与原编号','Plot and original code'],['种植年限（年）','Years planted'],['海拔（米）','Elevation (m)']],
   measures:[['事件／作业','Event or operation'],['原报数值或日期','Reported value or date']]};
 const style=E('style',{},`
 :is(#h555-county-viz,#h555-stage-viz,#h555-local-sources,[id^=h555-row-]){scroll-margin-top:4.5rem}
 .h555-controls{display:flex;flex-wrap:wrap;align-items:flex-start;gap:.7rem 1rem;margin:.8rem 0}
 .h555-controls div{display:grid;min-width:0;gap:.24rem;font-size:.9rem}
 .h555-controls select{width:100%;max-width:29rem;padding:.42rem .55rem;font:inherit;color:inherit;background:#fff;border:1px solid #8aa79d;border-radius:7px}
 .h555-context{display:flex;flex-wrap:wrap;align-items:baseline;gap:.35rem .65rem;margin:.55rem 0;color:#37594f}
 :is(#h555-county-viz,#h555-stage-viz) table{width:100%;table-layout:fixed}
 :is(#h555-county-viz,#h555-stage-viz) th:first-child{width:48%}
 :is(#h555-county-viz,#h555-stage-viz) td{overflow-wrap:anywhere}
 .h555-sub{display:block;color:#46655a;font-size:.83rem;font-weight:400;margin-top:.16rem}
 .h555-mobile{display:none;color:#46655a;font-size:.78rem}
 .h555-plot{list-style:none;display:grid;gap:.43rem;margin:.72rem 0;padding:0}
 .h555-plot li{display:grid;grid-template-columns:minmax(6rem,1.15fr) minmax(3.5rem,1.45fr) minmax(3.15rem,.33fr);gap:.45rem;align-items:center}
 .h555-plot li>span:first-child{overflow-wrap:anywhere;line-height:1.34}
 .h555-track{position:relative;border-radius:3px;height:.8rem;background:#e8f0ed}
 .h555-track.h555-yoy:before{position:absolute;content:'';top:0;left:50%;height:100%;border-left:1px solid #728c83}
 .h555-mark{position:absolute;background:#24725e;top:0;height:100%;border-radius:2px}
 .h555-mark.h555-negative{background:#a25c32}
 #h555-local-sources details{margin:.7rem 0}
 @media(max-width:650px){
   .h555-controls{display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}
   .h555-controls select{width:100%;max-width:100%;text-overflow:ellipsis}
   :is(#h555-county-viz,#h555-stage-viz) table{display:block;min-width:0}
   :is(#h555-county-viz,#h555-stage-viz) thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
   :is(#h555-county-viz,#h555-stage-viz) tbody{display:block}
   :is(#h555-county-viz,#h555-stage-viz) tr{display:grid;grid-template-columns:1fr 1fr;gap:.28rem .55rem;padding:.55rem .2rem;border-bottom:1px solid #c5d9d0;width:100%;box-sizing:border-box}
   :is(#h555-county-viz,#h555-stage-viz) :is(th,td){display:block;padding:0;border:0;min-width:0}
   :is(#h555-county-viz,#h555-stage-viz) th:first-child{width:auto;grid-column:1/-1;overflow-wrap:anywhere}
   :is(#h555-county-viz,#h555-stage-viz) tr[data-h555-type=measures] td{grid-column:1/-1}
   .h555-mobile{display:block}
   .h555-plot li{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(2.75rem,.4fr);gap:.3rem}
 }
 `);
 document.head.append(style);
 function table(g,type){
   const desc=columns[type], rowname=(r)=>[L(r.name), ...(type==='county'?[E('small',{class:'h555-sub'},L(r.hint))]:r.code?[' · ',B(r.code)]:[])];
   const wrap=(r,field,el)=>E('td',{'data-h555-field':field},[E('span',{class:'h555-mobile'},L(desc[field])),el]);
   return sourceTable(desc,g.rows.map(r=>{
     const quantity=(v,unit=[])=>E('span',{},[data(r,v),...(v&&unit[0]?[' ',L(unit)]:[])]);
     const vals=type==='county'?[quantity(r.amount,r.unit),quantity(r.yoy?r.yoy+'%':'')]:type==='age'?r.values.map(a=>quantity(a)):[quantity(r.value,r.unit)];
     return E('tr',{id:'h555-row-'+r.id,'data-h555-row':r.id,'data-h555-type':type},[
       E('th',{scope:'row'},rowname(r)),...vals.map((x,i)=>wrap(r,i+1,x))]);
   }));
 }
 function plot(g,type){
   const isYoY=type==='county'; const f=r=>isYoY?r.yoy:r.values[0]; const rows=g.rows.filter(r=>f(r)); const max=Math.max(1,...rows.map(r=>Math.abs(Number(f(r)))));
   const out=E('ul',{class:'h555-plot','aria-label':isYoY?'原报同比 / Published year-on-year change':'原报种植年限 / Reported years planted'});
   for(const r of rows){const value=Number(f(r)),w=Math.abs(value)/max*(isYoY?50:100), left=isYoY?(value<0?50-w:50):0;
     const item=E('li',{'data-h555-bar':r.id},[E('span',{},[L(r.name),...(r.code?[' · ',B(r.code)]:r.hint?[E('small',{class:'h555-sub'},L(r.hint))]:[])]),
       E('span',{'aria-hidden':'true',class:'h555-track'+(isYoY?' h555-yoy':'')},E('span',{class:'h555-mark'+(value<0?' h555-negative':''),style:'width:'+w+'%;left:'+left+'%'})),
       data(r,f(r)+(isYoY?'%':''))]);out.append(item);
   }
   return E('div',{},[out,isYoY?foot('图采用公开原报同比，未发布不计算；物量和行业原值见表。','Only published rates are plotted. The table holds physical outputs and separately reported sector totals.'):
     foot('图中数值为种植年限（年）；海拔和原表链接见数据表。','Bars show years planted. Open the table for elevation and exact source links.')]);
 }
 function panel(p,groups,host){
  const county=p==='county', base='h555-'+p;
  const ctl=E('select',{id:base+'-choice','aria-controls':base+'-data'});
  const v=E('select',{id:base+'-view','aria-controls':base+'-data'});
  const option=(k,s)=>E('option',{value:k},s);
  for(const g of groups)ctl.append(option(g.id,g.where[0]+' · '+g.span+' · '+g.name[0]));
  v.append(option('plot','图表'),option('table','原数表'));
  const selector=(id,names)=>E('div',{},[E('label',{for:id.id},lang(...names)),id]);
  const about=E('div',{}), shown=E('div',{id:base+'-data'});
  const pane=county?agTab('县域作物统计：琼中与白沙','County crop statistics: Qiongzhong and Baisha',base+'-viz',
    '琼中全年公报、白沙季度调查及半年累计各列，按原始单位，不合成全省序列。','Qiongzhong’s annual bulletin and Baisha’s quarterly and half-year releases stay separate, in their original units.'):
    agTab('槟榔历史样区与橡胶作业记录','Historic areca plots and rubber operations',base+'-viz',
    '定向样区、单胶园试验及企业年度披露各列。年龄、实际开割与公司种植量分开。','Purposively sampled plots, a single-stand trial and company reporting stay separate. Tree age, tapping and company planting are distinct.');
  pane.append(E('div',{class:'h555-controls'},[selector(ctl,county?['地区与期次','Area and period']:['资料','Record']),selector(v,['查看','View'])]),about,shown,links([['#h555-local-sources','原始出处与口径','Original sources and definitions']]));
  if(county) document.querySelector('#h554-county-viz')?.after(pane); else hosts.get(host).prepend(pane);
  if(!pane.isConnected)hosts.get(host).append(pane);
  const compactLabels={
    'qz-table':['琼中作物','Qiongzhong crops'], 'qz-sector':['琼中面积与产值','Qiongzhong area / value'],
    'bs-q1':['白沙一季度','Baisha Q1'], 'bs-h1':['白沙上半年','Baisha H1'],
    'tan-areca':['槟榔样区','Areca plots'], 'li-danzhou':['儋州胶园','Danzhou rubber'], 'corporate':['企业年报','Company report']
  };
  function update(l=preferredLanguage()){
    const g=groups.find(x=>x.id===ctl.value);if(!g)return;
    const t=county?'county':g.id==='tan-areca'?'age':'measures';const canPlot=t!=='measures';
    for(const o of ctl.options){const x=groups.find(g0=>g0.id===o.value);o.textContent=matchMedia('(max-width:650px)').matches?joint(compactLabels[x.id],l)+' · '+x.span.slice(0,4):joint(x.where,l)+' · '+x.span+' · '+joint(x.name,l);}
    v.options[0].textContent=joint(county?['同比图','YoY chart']:['种植年限图','Planting-age chart'],l);
    v.options[1].textContent=joint(['原数表','Source table'],l);v.disabled=!canPlot;
    if(!canPlot)v.value='table';
    const date=g.pub[0]===g.pub[1]?B(g.pub[0]):L(g.pub);
    about.replaceChildren(E('div',{class:'h555-context'},[L(county?['统计期','Observation period']:['来源年度','Record year']),B(g.span),' · ',...(county||g.id==='corporate'?[L(['发布','Published'])]:[]),date]),foot(...g.rule));
    shown.replaceChildren(v.value==='plot'?plot(g,t):table(g,t));
    for(const n of pane.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;
  }
  ctl.addEventListener('change',()=>{if(!county&&ctl.value==='tan-areca')v.value='plot';update()});
  v.addEventListener('change',()=>update());
  const showRow=()=>{
   const h=location.hash;if(!h.startsWith('#h555-row-'))return;
   const name=h.slice(10);const g=groups.find(x=>x.rows.some(r=>r.id===name));if(!g)return;
   ctl.value=g.id;v.value='table';update();
  };
  window.addEventListener('hashchange',showRow);matchMedia('(max-width:650px)').addEventListener('change',()=>update());update();showRow();watchLanguage(update);
 }
 panel('county',D.county,'crop');panel('stage',D.stage,'stage');
 const source=E('section',{id:'h555-local-sources',class:'hn-plate'},[heading('h3','县域、样区与企业原出处','County, field and company sources')]);
 for(const g of [...D.county,...D.stage]){
   const pages=[...new Set(g.rows.map(r=>r.url))];
   const list=pages.length===1?[pages[0]]:g.id==='li-danzhou'?pages:[pages[0]];
   const original=(u,i)=>E('a',{href:u,target:'_blank',rel:'noopener noreferrer'},L(g.id==='li-danzhou'?(i===0?['原文印1039：地块和作物配置','Original p. 1039: site and crop layout']:['原文印1040：操作与测定','Original p. 1040: operations and measurement']):['查看原表／原段','Open original table or passage']));
   source.append(E('details',{id:'h555-source-'+g.id},[E('summary',{},[L(g.title),' · ',B(g.span)]),foot(...g.rule),E('ul',{},list.map((u,i)=>E('li',{},original(u,i))))]));
 }
 source.append(links([['#h555-county-viz','回县域统计','Back to county statistics'],['#h555-stage-viz','回样区和作业','Back to plot and operations']]));methods.append(source);
}
