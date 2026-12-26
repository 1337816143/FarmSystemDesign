export function mountCounties554(groups,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}){
  const all=Object.fromEntries(groups.map(x=>[x.id,x]));
  const L=(z,e)=>E('span',{},lang(z,e)), N=(z)=>E('span',{class:'hn-sole-value'},z);
  const T=(x)=>L(...x), note=(z,e)=>label(z,e,'hn-subnotes');
  const nav=(r)=>r.startsWith('archive-')?'h554-'+r:r.startsWith('h544-')?r:'h554-row-'+r;
  for(const r of groups.flatMap(g=>g.rows)) for(const key of r.reuse.filter(x=>x.startsWith('archive-'))){
    const el=key.startsWith('archive-518-')?document.querySelector('[data-h518-id="'+key.slice(12)+'"]'):
      document.querySelector('[data-h529-row="'+key.slice(12)+'"] th');
    if(el&&!document.getElementById(nav(key)))el.prepend(E('span',{id:nav(key),class:'h554-old-anchor','aria-hidden':'true'}));
  }
  const style=E('style',{},`
  .h554-controls {display:flex;align-items:flex-start;gap:.85rem;flex-wrap:wrap;margin:.9rem 0}
  #h554-county-viz .h554-control {display:grid;gap:.24rem;min-width:0}
  #h554-county-viz select {max-width:100%;width:min(100%,20rem);font:inherit;color:inherit;background:#fff;border:1px solid #8aa79d;border-radius:6px;padding:.35rem .45rem}
  #h554-county-viz .h554-dates {display:flex;flex-wrap:wrap;gap:.35rem 1rem;margin:.45rem 0;font-size:.88rem;color:#355a50}
  #h554-county-viz .h554-dates>span {display:flex;flex-wrap:wrap;gap:.22rem}
  #h554-county-viz .h554-foot {margin-top:.6rem}
  #h554-county-viz .h554-row-title {width:26%;}
  #h554-county-viz .h554-field {overflow-wrap:anywhere;}
  #h554-county-viz .hn-located-table {width:100%;table-layout:fixed;}
  #h554-county-viz .h554-source-type {display:block;color:#46655a;font-weight:400;font-size:.83rem;}
  #h554-county-viz .h554-field .h554-mobile-label,#h554-county-viz .h554-source-short {display:none}
  #h554-county-viz .h554-values {font-variant-numeric:tabular-nums}
  #h554-county-viz a.h554-reused {font-size:.79rem;font-weight:500}
  #h554-county-viz .h554-chart {display:grid;gap:.32rem;margin:.7rem 0 0;padding:0;list-style:none}
  #h554-county-viz .h554-bars {display:grid;grid-template-columns:minmax(7rem,1.16fr) minmax(4rem,1.5fr) minmax(3.4rem,.48fr);gap:.45rem;align-items:center}
  #h554-county-viz .h554-slot {position:relative;height:.8rem;min-width:0;background:#e8f0ed;border-radius:3px}
  #h554-county-viz .h554-slot::before {content:"";position:absolute;top:0;height:100%;left:50%;border-left:1px solid #729085}
  #h554-county-viz .h554-mark {position:absolute;top:0;height:100%;background:#24725e;border-radius:2px}
  #h554-county-viz .h554-mark.neg {background:#a25c32}
  #h554-county-source li {margin:.42rem 0}
  .h554-old-anchor {scroll-margin-top:6rem}
  @media(max-width:650px) {
    #h554-county-viz .h554-controls {display:grid;grid-template-columns:1fr;gap:.5rem}
    #h554-county-viz .h554-dates {display:grid}
    #h554-county-viz .hn-located-table {display:block;min-width:0;width:100%}
    #h554-county-viz .hn-located-table thead {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    #h554-county-viz .hn-located-table tbody {display:block}
    #h554-county-viz .hn-located-table tr {width:100%;display:grid;grid-template-columns:1fr 1fr;min-width:0;gap:.32rem .55rem;padding:.6rem .2rem;border-bottom:1px solid #c5d9d0;box-sizing:border-box}
    #h554-county-viz .hn-located-table :is(th,td) {display:block;min-width:0;padding:0;border:0;overflow-wrap:anywhere}
    #h554-county-viz .hn-located-table th {grid-column:1/-1;width:auto;}
    #h554-county-viz .h554-field .h554-mobile-label {display:block;color:#46655a;font-size:.78rem}
    #h554-county-viz .h554-source-full {display:none}
    #h554-county-viz .h554-source-short {display:inline}
    #h554-county-viz .h554-bars {grid-template-columns:minmax(0,1.13fr) minmax(0,.9fr) minmax(2.9rem,.49fr);gap:.27rem}
    #h554-county-viz .h554-bars>span:first-child {overflow-wrap:anywhere}
  }`);
  document.head.append(style);
  const panel=agTab('市县作物统计：产量、面积与原报同比','City and county crop statistics','h554-county-viz',
    '沿用市县政府原表。万宁年内各期从一月起累计；分项与总项不相加。原始缺项不填补。',
    'Figures follow official city and county tables. Wanning’s intra-year periods accumulate from January. Do not add components to totals. Original gaps remain unfilled.');
  const result=E('div',{id:'h554-result'}), dates=E('div',{class:'h554-dates'}), scoped=E('div',{}),
    select=E('select',{id:'h554-period','aria-controls':'h554-result'}),
    mode=E('select',{id:'h554-mode','aria-controls':'h554-result'});
  for(const g of groups)select.append(E('option',{value:g.id},g.loc[0]+' '+(g.id.includes('25')?'2025':g.id.includes('26')?'2026':'2024')+' '+g.period[0].replace(/^\d{4} /,'')));
  mode.append(E('option',{value:'bars'},'同比图'),E('option',{value:'table'},'原数表'));
  const control=(e,z,n)=>E('div',{class:'h554-control'},[E('label',{for:e.id},lang(z,n)),e]);
  panel.append(E('div',{class:'h554-controls'},[control(select,'地区与观察期','Area and observation period'),control(mode,'查看','View')]),dates,scoped,result,
    E('div',{class:'h554-foot'},links([['#h554-county-source','出处、原表位置与统计口径','Original tables, row locations and definitions']])));
  hosts.get('crop').prepend(panel);
  const isLocal=(k)=>!k.startsWith('archive-')&&!k.startsWith('h544-');
  const jump=(key,kind='exact')=>E('a',{href:'#'+nav(key),class:'h554-reused','data-h554-reuse':key},kind==='related'?lang('见表二原量','Related figure'):lang('见原值','Existing figure'));
  const columns=[['品目／量类','Crop / measure'],['本期','Current period'],['上年同段','Same period last year'],['原表增减','Published change'],['原报同比','Published YoY']];
  const mobileCols=[['本期','Current'],['上年同段','Prior'],['原表增减','Change'],['原报同比','YoY']];
  const field=(v,r,i)=>{
    const rule=r.reuse[[0,1,-1,2][i]];
    let item=rule?jump(rule,r.id==='cc25-context-16'?'related':'exact'):v?valLink(r.url,i===3?v+'%':v):N(r.missing&&r.missing!=='unit'&&i===0?r.missing:'—');
    if(r.missing==='unit'&&i===0) item=E('a',{href:r.url,target:'_blank',rel:'noopener noreferrer'},lang('原文单位未列','Unit not stated in source'));
    if(r.missing==='unit'&&i===3) item=N('—');
    return E('td',{class:'h554-field h554-values','data-h554-field':i},[E('span',{class:'h554-mobile-label'},lang(...mobileCols[i])),item]);
  };
  function render(l=preferredLanguage()){
    const g=all[select.value]; if(!g)return;
    for(const opt of select.options){
      const x=all[opt.value], y=x.span.slice(0,4);
      const short=x.signed&&x.id!=='wn24'?'01–'+x.span.slice(-5,-3):'';
      const whole=x.id==='cc25-context'?['专项','Scope'] : short?[short,short]:['全年','Full year'];
      const both=x.id==='cc25-context'?' · 专项/Scope':short?' · '+short:'';
      opt.textContent=l==='en'?x.loc[1]+' · '+y+' · '+whole[1]:l==='both'?x.loc[0]+' '+x.loc[1]+' · '+y+both:x.loc[0]+' · '+y+' · '+whole[0];
    }
    mode.options[0].textContent=l==='en'?'Year-on-year chart':l==='both'?'同比图 / YoY chart':'同比图';
    mode.options[1].textContent=l==='en'?'Source table':l==='both'?'原数表 / Source table':'原数表';
    const datum=(z,e,v)=>E('span',{},[L(z,e),N(v)]);
    dates.replaceChildren(datum('观察期','Observation window',g.span),datum('页面发布','Publication',g.pub), ...(g.signed?[datum('原表署日','Table dated',g.signed)]:[]));
    const limit=g.id.startsWith('wn2')&&g.id!=='wn24'
      ?note('表内为年内累计量；仅与上年同段比较。原表未列粮食数值。','These are year-to-date totals, compared with the same period last year. Grain is missing from the source table.')
      :g.id==='cc25-context'?note('这是县域专项面积与行业总量。种植业产值未分配到具体作物。','These are county activity areas and sector totals; the crop-production value is not allocated to individual crops.')
      :g.id==='wn24'?note('干胶正文与尾表采用不一致的原报值。两者保留各自出处，未合成或替换。','The report text and end table give different dry-rubber figures. Both retain their original sources without reconciliation.')
      :note('本期只代表本市县。产量、种植／收获面积及单个果实数各按原单位。','This period covers this city or county only. Output, planted or harvested area, and counts of fruits retain their original units.');
    scoped.replaceChildren(limit);
    const rows=g.rows, abs=Math.max(1,...rows.filter(r=>r.raw[3]&&!r.reuse[2]&&r.missing!=='unit').map(r=>Math.abs(Number(r.raw[3]))));
    if(mode.value==='table'){
      const tab=sourceTable(columns,rows.map(r=>E('tr',{id:nav(r.id),'data-h554-row':r.id},[
        E('th',{scope:'row',class:'h554-row-title'},[T(r.crop),E('small',{class:'h554-source-type'},[T(r.metric),' · ',r.unit[0]?T(r.unit):L('单位未明','Unit not stated'),E('span',{class:'h554-source-full'},[' · ',T(r.section)]),...(g.id==='wn24'&&r.crop[0]==='橡胶（干胶）'?[E('span',{class:'h554-source-short'},[' · ',r.section[0].includes('尾表')?L('尾表','End table'):L('正文','Text')])]:[])])]),
        ...r.raw.map((v,i)=>field(v,r,i))
      ])));
      result.replaceChildren(tab);
    }else{
      const data=rows.filter(r=>(r.raw[3] ||r.reuse[2])&&r.missing!=='unit');
      const plot=E('ul',{class:'h554-chart','aria-label':'原报同比，按来源单独显示 / Published year-on-year change, shown by source'});
      for(const r of data){
        const v=Number(r.raw[3]), w=Math.abs(v)/abs*50;
        const slot=r.reuse[2]?E('span',{'aria-hidden':'true'},''):E('span',{class:'h554-slot','aria-hidden':'true'},E('span',{class:'h554-mark'+(v<0?' neg':''),style:'width:'+w+'%;left:'+(v<0?50-w:50)+'%'}));
        const source=g.id==='wn24'&&r.crop[0]==='橡胶（干胶）'?E('small',{class:'h554-source-type'},T(r.section)):null;
        plot.append(E('li',{class:'h554-bars','data-h554-chart-row':r.id},[E('span',{},[T(r.crop),...(r.metric[0]==='产量'?[]:[' · ',T(r.metric)]),source]),slot,r.reuse[2]?jump(r.reuse[2]):valLink(r.url,r.raw[3]+'%')]));
      }
      result.replaceChildren(plot, note('图仅显示各原报同比；空值不绘。正、负变化以中线分开，详细原数见表。','Chart shows published changes only, omitting gaps. The midpoint separates increases and decreases; switch to the table for exact original measurements.'));
    }
    for(const n of panel.querySelectorAll('[data-profile-copy]'))n.hidden=l!=='both'&&n.dataset.profileCopy!==l;
  }
  select.addEventListener('change',()=>render());mode.addEventListener('change',()=>render());
  function beforeHash(key){
    if(!isLocal(key))return;
    const x=groups.find(g=>g.rows.some(r=>r.id===key));if(!x)return;
    select.value=x.id;mode.value='table';render();
  }
  const hashSetup=()=>{let h=location.hash;if(h.startsWith('#h554-row-'))beforeHash(h.slice(10));};
  window.addEventListener('hashchange',hashSetup);
  const src=E('section',{id:'h554-county-source',class:'hn-plate'},[heading('h3','市县作物原表与口径','Original city and county tables')]);
  for(const g of groups){
    const urls=[...new Map(g.rows.map(s=>[s.section[0],s])).values()];
    const d=E('details',{id:'h554-source-'+g.id},[
      E('summary',{},[T(g.loc),' · ',N(g.span)]),
      E('p',{},[L('页面发布','Publication'),' ',N(g.pub), ...(g.signed?[' · ',L('尾表署日','Table dated'),' ',N(g.signed)]:[])]),
      E('ul',{},urls.map(r=>E('li',{},E('a',{href:r.url,target:'_blank',rel:'noopener noreferrer'},T(r.section)))))
    ]);
    src.append(d);
  }
  const exact=(id)=>groups.flatMap(g=>g.rows).find(r=>r.id===id).url;
  src.append(
    note('昌江第十节“热带水果”近似量和表二“水果”精确量同量级，只在表二保留精确值；术语不能自动等同。农业、种植业及林业总值为独立分类，不能拆算单品一产。','Changjiang’s rounded “tropical fruit” in section X is consistent in magnitude with the exact “fruit” total in table 2, but the labels are not automatically interchangeable. Sector-level values may not be apportioned to individual crops.'),
    links([[exact('cc25-context-16'),'昌江第十节约数原文','Changjiang section X: rounded wording'],[exact('wn24-25'),'万宁蔬菜播种面积原文：未明单位','Wanning vegetable sown area: unit unreported'],[exact('wn24-20'),'万宁干胶：尾表项','Wanning dry rubber: end table'],[exact('wn24-28'),'万宁干胶：正文','Wanning dry rubber: report text']]),
    note('万宁半年椰子同比在正文与尾表不一致；一季度干咖啡同比尾表较正文多一位小数。图表采用尾表原数，不追改正文。万宁粮食缺项保留原符号，不视为零。','The Wanning half-year coconut growth differs between the text and end table; Q1 dry-coffee growth has finer precision in the end table. Charts use the end table without overwriting the report text. The original grain gap symbols do not mean zero.'),
    E('ul',{},[
      E('li',{},[L('上半年椰子：正文原报','Half-year coconuts: report text'), ' ',valLink(exact('wn25-h1-19').split('#')[0]+'#:~:text=6.1%25','6.1%')]),
      E('li',{},[L('一季度咖啡：正文原报','First-quarter coffee: report text'), ' ', valLink(exact('wn25-q1-8').split('#')[0]+'#:~:text=240%25','240%')])
    ]),
    links([[exact('wn25-h1-19'),'半年椰子尾表','Half-year coconut in end table'],[exact('wn25-q1-8'),'一季度咖啡尾表','Q1 coffee in end table'],['#h554-county-viz','返回图表','Back to visualization']]));
  methods.append(src);
  render();hashSetup();watchLanguage(render);
}
