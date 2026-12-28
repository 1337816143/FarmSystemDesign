/* Source-specific crop areas and cases. Existing timeline and rankings are untouched. */
export function mountScope543(D, {E, lang, label, heading, link, links, agTab, valLink, sourceTable, hosts, methods, preferredLanguage, watchLanguage}) {
  const row=(h,a)=>E('tr',{},[E('th',{scope:'row'},h),...a.map(x=>E('td',{},x))]);
  const fmt=v=>String(v).replace(/^(-?)(\d+)(\.?\d*%?)$/,(_,sign,n,tail)=>sign+n.replace(/\B(?=(\d{3})+(?!\d))/g,',')+tail);
  const val=(v,u)=>E('span',{class:'hn-542-number'},valLink(u,fmt(v)));
  const notes=(z,e)=>label(z,e,'hn-subnotes');
  const tab=(h,r,w)=>{const t=sourceTable(h,r);t.style.maxWidth='100%';t.style.overflowX='auto';t.querySelector('table').style.minWidth=w+'px';return t;};
  let active=preferredLanguage();
  const titleUpdates=[];
  const form=(id,z,e,rows,fn)=>{
    const select=E('select',{id});select.style.maxWidth='100%';
    rows.forEach(([k,zh,en])=>{const o=E('option',{value:k},zh);select.append(o);titleUpdates.push([o,zh,en]);});
    select.addEventListener('change',fn);
    return [E('div',{class:'hn-542-control'},[E('label',{for:id},lang(z,e)),select]),select];
  };
  const show=(box,nodes)=>{box.replaceChildren(...nodes);box.querySelectorAll('[data-profile-copy]').forEach(n=>n.hidden=active!=='both'&&n.dataset.profileCopy!==active);};
  const sync=next=>{active=next;titleUpdates.forEach(([o,z,e])=>o.textContent=next==='en'?e:next==='both'&&z!==e?z+' / '+e:z);};
  const bar=(h,v,u,max)=>E('li',{class:'hn-542-bar-row'},[E('span',{},h),E('span',{class:'hn-542-barrail','aria-hidden':'true'},E('span',{class:'hn-542-barfill',style:'width:'+100*Number(String(v).replace('%',''))/max+'%'})),val(v,u)]);
  const bars=(name,data)=>{const m=Math.max(1,...data.map(x=>Number(String(x[1]).replace('%',''))));return E('ul',{class:'hn-542-bars','aria-label':name},data.map(x=>bar(...x,m)));};
  const age=agTab('橡胶：研究估算的七个树龄组','Rubber: modelled areas by age group','h543-rubber-model-age',
    '这是研究估算的面积分布，与实际割胶、市县台账、样地记录分列。',
    'A research estimate kept separate from tapping records, county statistics and observed plots.');
  age.classList.add('hn-542-scope','hn-543-scope');
  const sumAge=D.rubber.reduce((s,r)=>s+Number(r[1]),0);
  const ageExact='https://rdswxb.hainanu.edu.cn/fileRDSWXB/journal/article/rdswxb/2025/4/PDF/20240121.pdf#page=4';
  const ageGraph=E('div',{id:'h543-rubber-age-graph'});
  const [ageBox,ageUnit]=form('h543-rubber-age-unit','年龄分布图示指标','Age profile measure',[['area','原面积（公顷）','Published area (ha)'],['share','七组内占比（派生）','Share within the seven groups (derived)']],drawAge);
  function drawAge(){const share=ageUnit.value==='share';const data=D.rubber.map((r,i)=>[E('span',{},['1–5','6–10','11–15','16–20','21–25','26–30','>30'][i]),share?(100*Number(r[1])/sumAge).toFixed(2)+'%':r[1],share?ageExact:r[2]]);const g=share?E('ul',{class:'hn-542-bars','aria-label':'七组内派生占比，满格100% / Derived shares; full rail 100%', 'data-h543-share-scale':'100'},data.map(x=>bar(...x,100))):bars('原七龄组面积（公顷） / Published areas by age group (ha)',data);show(ageGraph,share?[E('p',{class:'hn-subnotes'},[...lang('占比图满格代表','Full share rail represents '),E('span',{class:'hn-sole-value'},'100%')]),g]:[g]);}
  age.append(E('p',{class:'hn-subnotes'},[...lang('估值参考年：','Valuation reference year: '),E('span',{class:'hn-542-number'},valLink(D.rubberExact,'2022'))]),E('div',{class:'hn-542-controls'},ageBox),ageGraph,
    E('p',{class:'hn-subnotes',id:'h543-rubber-age-denominator'},[...lang('占比仅由原七组面积相加后计算：分母','Shares use only the sum of the seven published age groups: denominator '),val(sumAge.toFixed(2),ageExact),' ',...lang('公顷。原面积不变，百分比为派生且四舍五入；不代表省级实际割胶率。','ha. Original areas are unchanged; percentages are derived and rounded. They are not actual provincial tapping rates.')]),
    notes('面积单位为公顷；引用方法和原表表头印法不同，见来源说明。树龄不代表开割状态。','Areas are in hectares; see the source note on the table header. Tree age does not establish tapping status.'),
    links([['#h543-crop-methods','核对模型口径','Read the model and source notes']]));
  hosts.get('stage').append(age);
  const placeEn={'海口市':'Haikou','三亚市':'Sanya','五指山市':'Wuzhishan','文昌市':'Wenchang','琼海市':'Qionghai','万宁市':'Wanning','定安县':'Ding’an','屯昌县':'Tunchang','澄迈县':'Chengmai','临高县':'Lingao','儋州地区':'Danzhou area (as listed)','东方市':'Dongfang','乐东县':'Ledong','琼中县':'Qiongzhong','保亭县':'Baoting','陵水县':'Lingshui','白沙县':'Baisha','昌江县':'Changjiang','总计':'Reported total'};
  const ch=[['年末面积（亩）','Area at year end (mu)'],['收获面积（亩）','Harvested area (mu)'],['原报面积占比','Reported planted area share'],['产量（万个）','Output (10,000 fruits)'],['原报产量占比','Reported output share']];
  const coconut=agTab('椰子：省林业规划市县原表','Coconut: local figures from the forestry plan','h543-coconut-forestry-table',
    '同一规划原表的面积、份额、果数。底数年份尚不能定入年度序列；不作为当前种植或树龄数据。',
    'Areas, reported shares and counts from one planning table. The observation year is not settled; these figures are not a current baseline or tree-age profile.');
  coconut.classList.add('hn-542-scope','hn-543-scope');
  const graph=E('div',{'data-h543-output':'coconut'});
  const [metricBox,metric]=form('h543-coconut-metric','图示指标','Chart measure',ch.map(([z,e],i)=>[String(i+1),z,e]),draw);
  const [numberBox,number]=form('h543-coconut-count','图示范围','Chart coverage',[['6','显示前六','Top six'],['all','显示全部','All places']],draw);
  function draw(){
    const k=+metric.value, score=row=>Number(row[k].replace('%',''));
    const ordered=D.coconut.slice(0,18).sort((a,b)=>score(b)-score(a));
    const result=number.value==='all'?ordered:ordered.slice(0,6);
    show(graph,[heading('h4',...ch[k-1]),bars('省林业规划的椰子原表图 / Coconut planning table',result.map(r=>[lang(r[0],placeEn[r[0]]),r[k],D.coconutImage]))]);
  }
  const cells=D.coconut.map((r,i)=>row(lang(r[0],placeEn[r[0]]),r.slice(1).map((v,j)=>i===18&&j===0?[val(v,D.coconutImage),' ',...lang('（原印不闭）','(printed total does not reconcile)')]:val(v,D.coconutImage))));
  coconut.append(E('div',{class:'hn-542-controls'},[metricBox,numberBox]),graph,
    notes('手机可横滑核对所有原表字段。','Swipe sideways to see all original table columns.'),
    tab([['原地名','Original place'],...ch],cells,760),
    links([['#h543-crop-methods','查看刊表年份与合计差异','Read year and total caveats']]));
  hosts.get('territory').append(coconut);
  const field=agTab('县域两项经营记录','Two records from specific counties','h543-county-crop-evidence',
    '县级鲜乳胶产值与单个实勘地块分别呈现。不加成全省数据，不推算实收或树龄比例。',
    'County fresh-latex value and the crop inventory of one inspected site are separate observations. No province-wide totals, yields or age shares are inferred.');
  field.classList.add('hn-542-scope','hn-543-scope');
  const [b,ld]=[D.baisha,D.ledong];
  field.append(
    tab([['位置与原报条件','Place and reported scope'],['事实量','Reported measure'],['范围','Limit']],[
    row(lang('白沙县天然橡胶鲜乳胶','Baisha county fresh rubber latex'),[[E('span',{class:'hn-542-number'},valLink(b.link,'2024')),' · ',val(b.value,b.link),' ',...lang('亿元','hundred million CNY')],lang('县域鲜乳胶产值；不含另报林下值，不等干胶价。','County fresh-latex output value only; excludes the separate understory figure and is not a dry-rubber price.')]),
    row(lang('乐东大安镇南木村：槟榔','Nanmu, Ledong: areca nut'),[[val(ld.arecaCount,ld.link),' ',...lang('株（约）','plants, approx.'),' · ',val(ld.arecaAge,ld.link),' ',...lang('年（约）','years, approx.')],lang('现场原列生长期，未证初果；实勘日未给。','Reported as growing at inspection; neither first fruiting nor an exact inspection date is stated.')]),
    row(lang('同一实勘记录：百香果','Same inspection record: passion fruit'),[[val(ld.passionCount,ld.link),' ',...lang('株（约）','plants, approx.'),' · ',val(ld.passionAge,ld.link),' ',...lang('年（约）','year, approx.')],lang('原写“成果期”，不是首采；不证明整宗套种布局。','The listing describes a fruiting stage, not first harvest or a whole-parcel intercropping layout.')]),
    ],610),
    E('p',{class:'hn-subnotes'},[...lang('乐东一宗公开交易面积 ','Area of the single Ledong listing '),val(ld.area,ld.link),' ',...lang('亩，不证整宗套种面积。','mu, not verified intercropped area.')]),
    links([['#h543-crop-methods','查看两个记录的出处','Open sources for both records']]));
  hosts.get('stage').append(field);
  methods.append(E('section',{id:'h543-crop-methods',class:'hn-plate hn-542-scope hn-543-scope'},[
    heading('h3','树龄模型、历史椰表与县域记录的口径','Definitions for the age model, coconut table and county observations'),
    notes('曾慧芬等原表2按文献遥感模型估龄，沿用历史识别，重新估龄的影像年份未披露，2022仅为估值参考年，不能视作2022年的新影像普查。原表面积列印hm⁻²，方法§2.1用hm²；此处依方法用公顷。原未公布市县×龄组矩阵，不派生实际开割率。','Zeng et al. derive age classes from an earlier remote-sensing method, with no date disclosed for the re-estimation imagery; 2022 is only the valuation reference year, not a new census. The table header prints hm⁻²; §2.1 defines area in hm², used here as hectares. No county-by-age matrix or tapping rate is derived.'),
    links([[D.rubberExact,'曾慧芬等论文表2与方法','Zeng et al.: Table 2 and methods'],['https://rdswxb.hainanu.edu.cn/fileRDSWXB/journal/article/rdswxb/2025/4/PDF/20240121.pdf#page=4','正式论文表2原印601','Formal Table 2, printed page 601',{target:'_blank',rel:'noopener noreferrer'}]]),
    notes('椰子资料为琼林〔2021〕291号规划印2表2：脚注写“2020年海南省统计年鉴”，正文写2020年，尚未核明观测年。当地各行和刊载合计逐格保留；年末面积合计与逐地复算分别列明。陵水原收获大于年末面积，两原数均保留，不计算比例。','Coconut figures come from page 2, Table 2 of forestry plan No. 291 (2021). The footnote names the 2020 yearbook; the prose says 2020. The observation year remains unresolved. The printed area total and the sum of local rows differ; neither is used in an annual chart. Lingshui’s reported harvested area exceeds year-end area; no ratio is computed.'),
    E('p',{class:'hn-subnotes'},[...lang('年末面积原印合计 ','Printed year-end area total '),val('51790',D.coconutImage),' · ',...lang('逐行重加 ','Sum of the local rows '),val('517905',D.coconutImage),' ',...lang('亩；只记录差异。','mu; shown separately.')]),
    links([[D.coconutImage,'原印2表2（同版留存图）','Original p. 2 Table 2 (archived image)'],[D.coconutNotice,'海南省林业局原通知','Original Hainan Forestry notice'],[D.coconutConfirmation,'国家林草局确认规划','National forestry bureau’s confirmation']]),
    notes('白沙县长在省人大媒体原问答明确当年鲜乳胶产值，局部口径，不与干胶或全省排行合并。乐东县产权公开项目的全宗面积与地籍名分列，不能推认现种橡胶、真实开始结果日、首采或实缴；原公告有发布日期，评估基准不是踏勘日。','Baisha’s county head gave the fresh-latex figure in the official press transcript. Do not compare it with provincial figures or dry rubber. Ledong’s inventory refers to the whole listed parcel, not the cadastral land-use label or a sale, first-fruiting or harvest date; valuation and inspection dates are distinct.'),
    links([[b.link,'白沙县原问答准确段落','Open Baisha’s original statement'],[ld.link,'乐东现场清点条款','Open Ledong’s inspection disclosure'],['#h543-rubber-model-age','回胶龄估算','Return to modelled rubber ages'],['#h543-coconut-forestry-table','回椰子历史表','Return to coconut table'],['#h543-county-crop-evidence','回现场与产值','Return to county records']])
  ]));
  sync(active);draw();drawAge();watchLanguage(next=>{sync(next);drawAge();});
}
