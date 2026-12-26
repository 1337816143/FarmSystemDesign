/* Additive regional charts and original source tables; do not change existing totals. */
export function mountRegional542(D, helpers) {
 const {E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage}=helpers;
 const unique=a=>[...new Set(a)], copy=(z,e)=>[z,e];
 const names={
  '全市总计':'Municipal total','和庆镇':'Heqing','那大镇':'Nada','邢大镇':'Xingda (source label, unconfirmed)','兰洋镇':'Lanyang','南丰镇':'Nanfeng','大成镇':'Dacheng','雅星镇':'Yaxing','海头镇':'Haitou','白马井镇':'Baimajing','王五镇':'Wangwu','排浦镇':'Paipu','峨蔓镇':'Eman','木棠镇':'Mutang','中和镇':'Zhonghe','新州镇':'Xinzhou','东成镇':'Dongcheng','光村镇':'Guangcun','洋浦':'Yangpu',
  '天然橡胶':'Natural rubber','天然橡胶（干胶）':'Natural rubber (dry)','橡胶':'Rubber','槟榔':'Areca nut','槟榔（干果）':'Areca nut (dry)','芒果':'Mango','香蕉':'Banana','椰子':'Coconut','菠萝':'Pineapple','水果':'Fruit','果园水果':'Orchard fruit','热作水果':'Tropical fruit','火龙果':'Dragon fruit','菠萝蜜':'Jackfruit','龙眼':'Longan','莲雾':'Wax apple','杨桃':'Starfruit',
  '海棠区':'Haitang','天涯区':'Tianya','崖州区':'Yazhou','万宁市':'Wanning','东方市':'Dongfang','儋州市':'Danzhou','琼中县':'Qiongzhong','白沙县':'Baisha',
  '新中农场':'Xinzhong Farm','广坝农场':'Guangba Farm','四队':'Team Four','红城队':'Hongcheng Team','红旗队':'Hongqi Team','西联农场':'Xilian Farm','金富队':'Jinfu Team','阳江农场':'Yangjiang Farm','打安镇':'Da’an Town','龙江农场':'Longjiang Farm','东西':'East–west','南北':'North–south',
  '原表未另标加工口径':'Processing basis not specified','本原行未注明干鲜，不跨源补':'Fresh/dry basis not specified in this row','明列干果':'Dry nuts specified','明列干胶':'Dry rubber specified',
  '吨':'t','万个':'10,000 fruits','个':'fruit'
 };
 const textName=z=>names[z]??z;
 const L=z=>lang(z,textName(z));
 const blank=()=>E('span',{class:'hn-542-missing'},'—');
 const fmt=v=>String(v).replace(/^(-?)(\d+)(\.\d+)?$/,(_,sign,int,dec)=>sign+int.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(dec||''));
 const number=(v,u,tip='')=>v===null||v===undefined||v===''?blank():E('span',{class:'hn-542-number',title:tip},valLink(u,fmt(v)));
 const yn=(y)=>E('span',{class:'hn-sole-value'},String(y));
 const cell=(node,attrs={})=>E('td',attrs,node);
 const row=(head,rest,attrs={})=>E('tr',attrs,[E('th',{scope:'row'},head),...rest]);
 const statement=(z,e)=>label(z,e,'hn-subnotes');
 const tbl=(headers,rows,min=500)=>{const t=sourceTable(headers,rows);t.querySelector('table').style.minWidth=min+'px';t.style.maxWidth='100%';t.style.overflowX='auto';return t;};
 let m=preferredLanguage();
 const opts=[];
 const control=(key,z,e,values,initial,onchange)=>{
  const id='h542-select-'+key;const name=E('label',{for:id},lang(z,e));const select=E('select',{id});select.style.maxWidth='100%';
  for(const [v,zh,en] of values){const n=E('option',{value:v},zh);opts.push([n,zh,en]);select.append(n);}
  select.value=initial;
  select.addEventListener('change',onchange);
  return [E('div',{class:'hn-542-control'},[name,select]),select];
 };
 const show=(p,o)=>{p.replaceChildren(...o);for(const e of p.querySelectorAll('[data-profile-copy]'))e.hidden=m!=='both'&&e.dataset.profileCopy!==m;};
 const refreshLanguage=next=>{m=next;for(const [n,zh,en] of opts)n.textContent=next==='en'?en:next==='both'&&zh!==en?zh+' / '+en:zh;};
 const controlsStyle=E('style',{},'.hn-542-controls{display:flex;gap:.65rem 1rem;flex-wrap:wrap;margin:.55rem 0 .85rem}.hn-542-control{display:grid;gap:.12rem;min-width:0}.hn-542-control select{font:inherit;padding:.3rem .4rem;border:1px solid #879e90;border-radius:.4rem;background:white;color:#152d24}.hn-542-bars{list-style:none;padding:0;display:grid;gap:.45rem;margin:.35rem 0 .85rem}.hn-542-bar-row{display:grid;grid-template-columns:minmax(5rem,7rem) minmax(1rem,1fr) minmax(3.7rem,auto);gap:.45rem;align-items:center}.hn-542-barrail{height:.62rem;background:#e4e9de;border-radius:.3rem;overflow:hidden}.hn-542-barfill{display:block;background:#46766a;height:100%;border-radius:.3rem}.hn-542-number,.hn-542-missing{font-variant-numeric:tabular-nums;white-space:nowrap}@media(max-width:500px){.hn-542-bar-row{grid-template-columns:minmax(3.8rem,5rem) minmax(1rem,1fr) minmax(3rem,auto);gap:.25rem}}');
 controlsStyle.append('.hn-copy-shared .hn-542-scope .hn-i18n[data-profile-copy=en]{margin-inline-start:.4em}.hn-542-scope table th:first-child{min-width:6rem;overflow-wrap:normal;word-break:normal}.hn-542-scope table td,.hn-542-scope table th{padding-inline:.45rem}.hn-542-scope .hn-542-control select{width:100%}.hn-542-scope .hn-542-bars .hn-i18n{overflow-wrap:normal;word-break:normal}@media(max-width:500px){.hn-copy-shared .hn-542-scope h2 .hn-i18n[data-profile-copy=en],.hn-copy-shared .hn-542-scope h3 .hn-i18n[data-profile-copy=en],.hn-copy-shared .hn-542-scope .hn-542-controls label .hn-i18n[data-profile-copy=en],.hn-copy-shared .hn-542-scope .hn-542-bars .hn-i18n[data-profile-copy=en]{display:block;margin-inline-start:0}.hn-542-scope .hn-542-controls{display:grid;grid-template-columns:minmax(0,1fr)}.hn-542-scope table th:first-child{min-width:6.2rem}.hn-542-scope .hn-subnotes{line-height:1.42}}');
 document.head.append(controlsStyle);
 const dz=agTab('儋州：乡镇六作物面积与产量','Danzhou: six crops by town','h542-danzhou-town-crops',
  '同一年鉴的四项原数可按乡镇横看。产量分重量和椰果数；留空是原表未列，不是零。',
  'Compare four yearbook measures across crops within a town. Output uses separate weight and coconut-count scales; a dash means not reported, never zero.');
 const dm=E('div',{'data-h542-output':'danzhou'});
 const units=[['年末面积（亩）','Area at year end (mu)'],['新种面积（亩）','New plantings (mu)'],['收获面积（亩）','Harvested area (mu)'],['产量（按原件单位）','Output (original unit)']];
 const crops=['橡胶','槟榔','芒果','香蕉','菠萝','椰子'];
 const regions=unique(D.danzhou.map(q=>q[0]));
 const [areaPick,areaSel]=control('danzhou-town','乡镇／范围','Town or coverage',regions.map(x=>[x,x,textName(x)]),'和庆镇',drawD);
 const [metricPick,metricSel]=control('danzhou-metric','图示指标','Chart measure',units.map(([z,e],i)=>[String(i),z,e]),'2',drawD);
 function drawD(){
  const here=areaSel.value,k=+metricSel.value;
  const q=D.danzhou.filter(x=>x[0]===here);
  const tableRows=crops.map(c=>{
   const x=q.find(x=>x[1]===c);
   if(!x&&here==='全市总计')return row(L(c),[cell(link('#h517-danzhou','见已列全市合计','See existing municipal total'),{colspan:'5'})]);
   if(!x)return row(L(c),[cell(blank(),{colspan:'5'})]);
   return row(L(c),x.slice(2,6).map(n=>cell(number(n,x[7]))).concat(cell(L(x[6]))));
  });
  const defined=q.filter(x=>x[k+2]!==null);
  const groups=k!==3?[['亩','mu',defined]]:[['吨','t',defined.filter(x=>x[6]==='吨')],['万个','10,000 fruits',defined.filter(x=>x[6]==='万个')]];
  const charts=[];
  for(const [zu,eu,r] of groups){
   if(!r.length)continue;const max=Math.max(1,...r.map(x=>Number(x[k+2])));
   charts.push(E('h4',{},[...lang(...units[k]),' · ',...lang(zu,eu)]));
   charts.push(E('ul',{class:'hn-542-bars'},crops.filter(c=>r.some(x=>x[1]===c)).map(c=>{
    const x=r.find(y=>y[1]===c),v=Number(x[k+2]);
    return E('li',{class:'hn-542-bar-row'},[E('span',{},L(c)),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+Math.max(0,100*v/max)+'%'})),number(x[k+2],x[7])]);
   })));
  }
  const notes=[];
  if(here==='全市总计')notes.push(statement('橡胶、槟榔、芒果和椰子的全市合计已在原表专区展示；此处只有未重复的作物。','Municipal rubber, areca, mango and coconut totals link to the existing table; only new municipal figures are rendered here.'));
  if(q.some(x=>x[8]))notes.push(statement('这一行原电子文显示“邢大镇”，暂不与那大镇合并或定位。','The electronic table gives Xingda for this row. It has not been mapped or merged into Nada.'));
  show(dm,[...notes,...charts,statement('手机可横滑查看完整原表。','Swipe the table sideways for all columns.'),tbl([copy('作物','Crop'),...units,copy('产量单位','Output unit')],tableRows,680)]);
 }
 dz.append(E('div',{class:'hn-542-controls'},[areaPick,metricPick]),dm,links([['#h542-regional-origins','原年鉴与单位','Original yearbook and units']]));
 dz.classList.add('hn-542-scope');
 hosts.get('territory').append(dz);
 const sy=agTab('三亚：区级作物产量','Sanya: crop output by district','h542-sanya-district',
  '海棠、天涯、崖州原统计公报。仅区级原报；果数与重量不相加，也不与三亚市总表相加。',
  'Original Haitang, Tianya and Yazhou releases. Keep district observations separate from the city total and fruit counts separate from weights.');
 const sm=E('div',{'data-h542-output':'sanya'});
 const [yearPick,yearSel]=control('sanya-year','观察年','Observation year',[['all','全部','All'],...unique(D.sanya.map(x=>x[1])).sort().map(x=>[x,x,x])],'2025',drawS);
 const [zonePick,zoneSel]=control('sanya-district','统计区','District',[['all','全部','All'],...unique(D.sanya.map(x=>x[0])).map(x=>[x,x,textName(x)])],'all',drawS);
 function drawS(){
  const q=D.sanya.filter(x=>(yearSel.value==='all'||x[1]===yearSel.value)&&(zoneSel.value==='all'||x[0]===zoneSel.value));
  show(sm,q.length?[tbl([copy('统计区','District'),copy('观察年','Observation year'),copy('原报作物','Reported crop'),copy('产量','Output'),copy('原单位','Original unit'),copy('原报同比','Reported YoY'),copy('干鲜或范围','Basis')],q.map(x=>row(L(x[0]),[cell(yn(x[1])),cell(L(x[2])),cell(number(x[4],x[9])),cell(L(x[3])),cell(number(x[5]?x[5].replace(/%$/,'')+'%':null,x[9])),cell(L(x[6]))])),680)]:[statement('该区当年没有已核明细。','No verified crop-level figures for this district and year.')]);
 }
 sy.append(E('div',{class:'hn-542-controls'},[yearPick,zonePick]),sm,links([['#h542-regional-origins','各区公报与统计口径','District releases and definitions']]));
 sy.classList.add('hn-542-scope');
 hosts.get('territory').append(sy);
 const st=agTab('橡胶样地：原树龄、株行距与开割','Rubber plots: reported ages, spacing and first tapping','h542-rubber-stand-age',
  '样地研究实列定植年、树龄及配置；开割只取另文明确记载的实际开割年份。样地不是全省或树群比例。',
  'Trial records report planting years, ages and spacings; first tapping is shown only when a study explicitly records it. These plots do not supply province-wide age shares.');
 const wm=E('div',{'data-h542-output':'stand'});
 const [standPick,standSel]=control('stand-places','样地所在市县','Trial county',[['all','全部','All'],...unique(D.stand.map(x=>x[2])).map(x=>[x,x,textName(x)])],'all',drawW);
 function drawW(){
  const q=D.stand.filter(x=>standSel.value==='all'||x[2]===standSel.value);
  show(wm,[tbl([copy('场地','Site'),copy('品系','Clone'),copy('定植年','Planted year'),copy('原树龄（年）','Reported age (years)'),copy('株距（m）','Within-row (m)'),copy('行距（m）','Between-row (m)'),copy('行向','Orientation')],q.map(x=>row([...L(x[2]),' · ',...L(x[3])],[cell(valLink(x[10],x[4])),cell(x[5]?valLink(x[10],x[5]):blank()),...x.slice(6,9).map(n=>cell(number(n,x[10]))),cell(L(x[9]))])),640)]);
 }
 const r1='https://www.rdzwxb.com/EN/10.3969/j.issn.1000-2561.2023.03.009#:~:text='+encodeURIComponent('2009年7月定植');
 const r2='https://www.rdzwxb.com/EN/10.3969/j.issn.1000-2561.2023.03.009#:~:text='+encodeURIComponent('试验区2019年开割');
 st.append(tbl([copy('原地研究','Specific study site'),copy('实际定植','Reported planting'),copy('实际开割','Reported first tapping'),copy('界限','Scope')],[
  row(lang('儋州热科院试验场，五品系对比区','CATAS Danzhou, five-clone comparison trial'),[cell(number('2009-07',r1)),cell(valLink(r2,'2019')),cell(lang('此前部分品系达到茎围条件，不等于已经割胶。','Some clones previously met the girth criterion without being tapped.'))]),
 ]),links([['#h539-stage-source-boundaries','六队样地已列原来源','Existing Team Six source'],['#h542-regional-origins','树龄来源与口径','Sources and age definitions']]),E('div',{class:'hn-542-controls'},standPick),wm);
 st.classList.add('hn-542-scope');
 hosts.get('stage').append(st);
 const refs=unique(D.sanya.map(x=>JSON.stringify([x[0],x[1],x[7],x[9].split('#')[0]]))).map(x=>JSON.parse(x));
 methods.append(E('section',{id:'h542-regional-origins',class:'hn-plate hn-542-scope'},[
  heading('h3','区域年报、样地与原口径','Regional releases, trial plots and definitions'),
  statement('儋州只比较同一统计年度和原列。乡镇和洋浦行不替换全市合计，局部相加差异不分配；原未列、真零、电子异字分别保留。','Compare only like columns from the same Danzhou yearbook year. Town and Yangpu rows never replace city totals. Differences in sums are not reassigned; blanks, zeroes and one text-label discrepancy remain distinct.'),
  links(unique(D.danzhou.map(x=>x[7])).map((u,i)=>[u,'儋州年鉴原页 '+u.split('=').at(-1),'Original Danzhou yearbook page '+u.split('=').at(-1)])),
  statement('三亚区级同比沿用原报。只有原表明示才标干果或干胶，其他不补；椰果的个与万个保持原显示。不同统计层级、果类总计与分项不可相加。','Use original reported growth. Dry basis is labelled only where explicit. Fruit and ten-thousand-fruit count units stay as published. Do not sum totals with subcategories or district rows with city totals.'),
  tbl([copy('统计区','District'),copy('观察年','Observation year'),copy('原发布或封日','Release or cover date'),copy('原统计公报','Original release')],refs.map(x=>row(L(x[0]),[cell(yn(x[1])),cell(number(x[2],x[3])),cell(link(x[3],'查看原报','Open original report',{target:'_blank',rel:'noopener noreferrer'}))])),480),
  statement('样地树龄只沿用各研究原表，不以定植年加树龄反推出共同观察年，不能判断实际割胶；胶树茎围达标与试区首次开割分别记录。','Use reported ages directly, without reconstructing a common survey year or inferring tapping. Meeting a trunk-girth criterion is separate from the first tapping actually reported for a trial.'),
  links([[D.stand[0][10],'王祥军等原表：品系与布局','Wang et al.: clone and spacing table'],[r1,'张晓飞等：原试地定植','Zhang et al.: trial planting'],[r2,'张晓飞等：实际开割原节','Zhang et al.: first reported tapping'],['#h542-danzhou-town-crops','回儋州作物图表','Return to Danzhou crops'],['#h542-sanya-district','回三亚区级表','Return to district tables'],['#h542-rubber-stand-age','回橡胶样地表','Return to rubber plot records']]),
 ]));
 // Do not rebuild the numeric DOM when the language changes.
 refreshLanguage(m);drawD();drawS();drawW();watchLanguage(refreshLanguage);
}
