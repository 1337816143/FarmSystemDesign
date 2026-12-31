import {DISPLAY_LANGUAGE_EVENT,preferredLanguage,selectLanguage,watchLanguage,displayText} from '../src/display-language.js';

const labels = new Map(Object.entries({
 '跳到正文':'Skip to content','海南农业结构':'Hainan Agricultural Profile','2016–2025 年海南作物生产与经济贡献对比':'Hainan crop production and economic contribution, 2016–2025',
 '园地、林地、耕地合计':'Orchards, woodland and cultivated land','占调查土地 · 2022':'Share of surveyed land · 2022','种植业产值':'Crop-sector output value','占农林牧渔业总产值 · 2025':'Share of agriculture, forestry, livestock and fisheries output · 2025','占全省农林牧渔业 · 2025':'Share of agriculture, forestry, livestock and fisheries · 2025',
 '章节':'Sections','十年比较':'Ten-year comparison','经济贡献':'Economic contribution','收购价格':'Purchase prices','重点树种':'Priority tree crops','土地':'Land','产值构成':'Output by sector','作物附表':'Crop tables','林下经济':'Understory economy','来源':'Sources','打印 / PDF':'Print / PDF','回到顶部 ↑':'Back to top ↑',
 '作物比较 · 海南全省':'Crop comparison · Hainan Province','哪些作物占主要地位？':'Which crops account for the most area and production?','面积：':'Area:','产量：':'Production:','海南作物分类和原表':'Official crop categories and source tables',
 '收获面积':'Harvested area','产量':'Production','产值':'Output value','重量 · 万吨':'By mass · 10,000 tonnes','椰果 · 亿个':'Coconuts · 100 million nuts','分作物':'By crop','农业各行业':'By sector','单一作物':'Individual crops','统计分类':'Statistical categories','展开分类原表':'Open official crop categories',
 '打印 / PDF':'Print / PDF','数据出处':'Source','出处':'Source','海南':'Hainan','农业数据图谱':'Agricultural data atlas','（合计）':' (total)',
 '主要作物产量（重量）':'Major crops by weight','椰子果实产量':'Coconut production by count','海南农业各行业总产值':'Hainan agricultural output by sector','主要作物产值（可核实的年份）':'Crop output values in verified years',
 '只绘收获面积，不混入播种、种植总面积和挂果面积。相邻有数据才连线。':'Harvested area only, excluding sown, planted and bearing area. A line connects only adjacent years with data.',
 '恢复默认':'Reset selection','全选本组':'Select all','清空':'Clear','主要作物收获面积':'Harvested area of major crops','主要作物产量':'Production of major crops','主要作物产值':'Output value of major crops',
 '悬停、轻触或用键盘聚焦数据点，可查看实际数值。':'Hover, tap or focus a data point to see its value.','请选择至少一个品项。':'Select at least one item.','所选品项没有当前口径的已核实数值。可切换指标或查看下方说明。':'No verified values are available for this selection. Change the metric or check the notes.',
 '数据明细':'Data table','同一张表核对各作物':'Compare crops in the same table','排序':'Sort','2025 年高到低':'2025, high to low','按品项顺序':'Default item order','按有数据的年数':'Number of years with data','同年三指标':'Three measures in one year','年份':'Year','选择同年对照年份':'Year for comparison','显示无数据项':'Show items without data','导出当前 CSV':'Export current CSV',
 '榴莲及其他尚不能逐年比较的数字':'Durian and other figures without a comparable annual series','该视图只显示椰果个数，不与重量换算。':'Counts only; not converted to weight.','品项':'Item','总量':'Total','最后已核年':'Latest verified year','已核年份':'Verified years','出处':'Source','原表未单列':'Not listed separately in the source',
 '海南农业的主要产值来源':'What contributes to Hainan’s agricultural output value?','经济贡献 · 三个分母':'Economic contribution · three different baselines','全省行业、种植业内部和热带经济作物内部，是三种不同的比较。':'These are three separate comparisons: all sectors, the crop sector and tropical cash crops.',
 '种植业贡献过半，渔业第二':'Crop production accounts for over half; fisheries rank second','水果占种植业约四分之一到三分之一':'Fruit accounts for roughly one-quarter to one-third of crop-sector value','同场发布的热作数据中，槟榔占最大份额':'Areca nut leads in this set of tropical-crop figures',
 '海南农产品收购价格':'Agricultural purchase prices in Hainan','价格资料 · 2016—2026':'Price records · 2016–2026','按来源查看实际核到的日、周、月报价。不同监测点、品种等级、价格环节和货态各自保留；不把批发、零售或政策价当作农户卖价。':'Browse verified daily, weekly and monthly quotations by source. Locations, grades, marketing stages and product forms are kept separate. Wholesale, retail and policy prices are not treated as farm-gate prices.',
 '资料核查至 2026-12-26（北京时间）':'Sources checked through 26 Dec 2026 (Beijing time)','数据来源':'Source','品种 / 等级 / 地区':'Product / grade / area','时间尺度':'Time scale','按年筛选':'Filter by year',
 '下载所选原始记录 CSV':'Download selected source records (CSV)','放大时间范围':'Zoom into time range','缩小时间范围':'Zoom out of time range','重置时间范围':'Reset time range','＋ 放大':'+ Zoom in','− 缩小':'− Zoom out','恢复全段':'Reset range','起始日期':'Start date','结束日期':'End date','价格明细':'Price records','实际期间':'Observation period','原频率':'Original frequency','品种 · 等级':'Product · grade','地域':'Area','价格':'Price','数量 / 条数':'Quantity / observations','出处与口径':'Source and definition',
 '2016—2026：所选来源的已核年份覆盖':'2016–2026: verified coverage of selected source','资料档案与未补齐的作物':'Source archive and data gaps','全部年份':'All years','全部品种 / 等级 / 地区':'All products / grades / areas','原始':'As reported','原始频率':'Original frequency','按周聚合':'Aggregate weekly','按月聚合':'Aggregate monthly','日':'Daily','周':'Weekly','月':'Monthly','年':'Annual','Hainan':'Hainan','海南省':'Hainan Province','查看原出处':'View original source','首份原表 ↗':'First source table ↗','关闭数据提示':'Close data tip',
 '海南农林复合，优先研究哪些树？':'Which tree crops are priorities for agroforestry research?','同年同口径：五个关注对象的收获面积':'Harvested area of five priority crops on a common basis','土地是怎么分的':'How is the land classified?','每 100 公顷调查土地的构成':'Composition of 100 hectares of surveyed land','土地调查口径与其他年份':'Land-survey definitions and other years','农业产值来自哪些行业':'Where does agricultural output value come from?','五个行业的产值占比':'Shares of output across five sectors','作物原表和分项数据':'Official crop tables and subcategories','展开作物统计层级、同年面积与产量':'Open the crop hierarchy, harvested area and production','专项面积与产值':'Special-purpose area and value statistics','农林复合与林下经济':'Agroforestry and the understory economy','橡胶农林复合':'Rubber agroforestry','数据出处':'Data sources','表图数据可回到对应公报、月报或研究表。':'Follow the links to the original bulletins, monthly reports and research tables.','海南农业结构 · v5.31 · 2026 年 12 月':'Hainan Agricultural Profile · v5.31 · December 2026',
 '水果（含果用瓜）':'Fruit (including fruit melons)','水果（总类）':'Fruit (total)','水果':'Fruit','园林水果':'Orchard fruit','果用瓜':'Fruit melons','柑橘橙柚':'Citrus (combined)','柑橘橙柚（合列）':'Citrus (combined)','蔬菜（含菜用瓜）':'Vegetables (including gourds)','蔬菜':'Vegetables','粮食':'Grain crops','豆类（粮食口径）':'Pulses (grain classification)','种植业':'Crop production','林业':'Forestry','牧业':'Livestock','渔业':'Fisheries','农林牧渔专业及辅助性活动':'Agricultural support services','农林牧渔业':'Agriculture, forestry, livestock and fisheries','耕地':'Cultivated land','园地':'Orchards','林地':'Woodland',
 '橡胶':'Rubber','槟榔':'Areca nut','芒果':'Mango','香蕉':'Banana','椰子':'Coconut','菠萝':'Pineapple','胡椒':'Black pepper','荔枝':'Lychee','龙眼':'Longan','火龙果':'Dragon fruit','莲雾':'Wax apple','榴莲':'Durian','稻谷':'Paddy rice',
 '鲜果':'Fresh fruit','干果':'Dried fruit','带壳':'In shell','万亩':'10,000 mu','万吨':'10,000 t','亿个':'100 million nuts','亿元':'100 million yuan','元/斤':'yuan / jin','元/公斤':'yuan / kg','元/吨':'yuan / t','总产值（当年价格）':'Gross output value (current prices)',
}));
Object.entries({"新华指数 · 乐东皇帝蕉":"Xinhua · Ledong emperor bananas","新华指数 · 海南皇帝蕉（三等级）":"Xinhua · Hainan emperor banana grades","新华指数 · 槟榔市县采集点":"Xinhua · county areca buying prices","新华正式周报逐日报价；同日同品规重复刊载只计一次。":"Daily figure from the original Xinhua bulletin; identical repeated quotations counted once.","新华当期原表1；一个市县、一个采价日。":"Original Xinhua Table 1; one county and one sampling day.","生果·市县收购均价":"Fresh fruit · local buying price","皇帝蕉一等":"Emperor banana · grade 1","皇帝蕉二等":"Emperor banana · grade 2","皇帝蕉三等":"Emperor banana · grade 3","乐东黎族自治县":"Ledong Li Autonomous County"}).forEach(([key,value])=>labels.set(key,value));
Object.entries({"新华指数 · 海南产区香蕉统货（日）": "Xinhua Index · Hainan ordinary bananas (daily)", "中国农业科学院会议资料 · 海南芒果地头价": "CAAS outlook conference · Hainan farmgate mango quotations", "海南产区·统货（日）": "Hainan ordinary grade (daily)", "海南监测产区": "Hainan monitored producing areas", "原始日频率": "Daily (original frequency)", "原始月频率": "Monthly (original frequency)", "零散观察：仅列原始报价": "Scattered original quotations", "连续观测或可作趋势": "Continuous or trend-capable observations", "资料出处 ↗": "Original source ↗", "发布入口 ↗": "Publisher archive ↗", "香蕉 · 海南产区·统货（日）": "Ordinary bananas · Hainan (daily)", "香蕉 · 海南产区·统货（日） · 海南监测产区": "Ordinary bananas · Hainan monitored areas (daily)"}).forEach(([key,value])=>labels.set(key,value));
Object.entries({"海南省发改委 · 2020槟榔市县日价":"Hainan DRC · 2020 areca county daily quotes","海南省发改委 · 橡胶日价（2018/540制度）":"Hainan DRC · rubber daily quotes (2018/540 protocol)","海南省发改委 · 2021槟榔市县日价":"Hainan DRC · 2021 areca county daily quotes","海南省发改委 · 橡胶日价（2021/1052制度）":"Hainan DRC · rubber daily quotes (2021/1052 protocol)","海南省发改委 · 2025槟榔市县日价":"Hainan DRC · 2025 areca county daily quotes","海南省发改委 · 橡胶日价（2026/518制度）":"Hainan DRC · rubber daily quotes (2026/518 protocol)","海南省发改委 · 2026槟榔市县日价":"Hainan DRC · 2026 areca county daily quotes","海南省发改委 · 橡胶月价（2018/540制度）":"Hainan DRC · rubber monthly quotes (2018/540 protocol)","海南省发改委 · 橡胶月价（2021/1052制度）":"Hainan DRC · rubber monthly quotes (2021/1052 protocol)","海南省发改委 · 橡胶月价（2026/518制度）":"Hainan DRC · rubber monthly quotes (2026/518 protocol)","天然橡胶":"Natural rubber","鲜果·符合加工品质":"Fresh fruit for processing","加工品质鲜果·市县均价":"Fresh processing-grade fruit · monitoring county average","收购站原料胶·折干":"Station-grade raw rubber · dry-content equivalent","全省监测原汇总":"Published province-wide monitor aggregate","海南全省监测":"Province-wide monitoring","海南12报送市县":"12 reporting counties","日":"Day","月":"Month","周":"Week","资料出处 ↗":"Official source ↗","发布入口 ↗":"Source archive ↗","海口市":"Haikou","三亚市":"Sanya","三沙市":"Sansha","儋州市":"Danzhou","五指山市":"Wuzhishan","琼海市":"Qionghai","文昌市":"Wenchang","万宁市":"Wanning","东方市":"Dongfang","定安县":"Ding’an","屯昌县":"Tunchang","澄迈县":"Chengmai","临高县":"Lingao","白沙县":"Baisha","昌江县":"Changjiang","乐东县":"Ledong","陵水县":"Lingshui","保亭县":"Baoting","琼中县":"Qiongzhong","洋浦":"Yangpu","洋浦经济开发区":"Yangpu Economic Development Zone","仙沟镇":"Xiangou Town"}).forEach(([a,b])=>labels.set(a,b));
Object.entries({"海南省发改委 · 早期橡胶日价（折干未注明）":"Hainan DRC · early daily rubber quotes (dry basis unspecified)","海南省发改委 · 2022槟榔市县日价":"Hainan DRC · 2022 areca county daily quotes","海南省发改委 · 2023槟榔市县日价":"Hainan DRC · 2023 areca county daily quotes","海南省发改委 · 2024槟榔市县日价":"Hainan DRC · 2024 areca county daily quotes","收购站原料胶·原未示折干口径":"Station-grade raw rubber · dry basis not stated","海南12监测市县（含东方，不含澄迈）":"12 monitoring counties including Dongfang, excluding Chengmai","海南12监测市县（含澄迈，不含东方）":"12 monitoring counties including Chengmai, excluding Dongfang","五指山县":"Wuzhishan"}).forEach(([a,b])=>labels.set(a,b));
Object.entries({'槟榔帮帮网 · 海南生果企业周价':'Hainan Duoyuan / BLB · fresh areca weekly company quotes','生果·企业周监测':'Fresh fruit · company weekly monitoring','海南企业样本':'Hainan company sample','企业原报周均；样本与权重未披露':'Published company weekly mean; sampling and weights not disclosed'}).forEach(([a,b])=>labels.set(a,b));
Object.entries({"新华·海南农垦 · 槟榔生果各采集点日价":"Xinhua–Hainan Reclamation · fresh areca collection-point quotes","万宁市场 · 槟榔鲜干白黑果销售均价":"Wanning market · areca sales means by product form","零散原值与点图":"Sparse original quotes and dot plots","生果·采集点均价":"Fresh fruit · collection-point mean","万宁市场":"Wanning market","原始年频率":"Annual (original frequency)","屯昌采集点":"Tunchang collection point","乐东采集点":"Ledong collection point","定安采集点":"Ding’an collection point","琼中采集点":"Qiongzhong collection point","保亭采集点":"Baoting collection point","三亚采集点":"Sanya collection point","琼海采集点":"Qionghai collection point","万宁采集点":"Wanning collection point","陵水采集点":"Lingshui collection point","鲜果·销售综合均价":"Fresh fruit · composite market sales mean","干果·销售综合均价":"Dried fruit · composite market sales mean","白果·销售均价":"White dried fruit · market sales mean","黑果·销售均价":"Black dried fruit · market sales mean"}).forEach(([a,b])=>labels.set(a,b));
Object.entries({"种植面积":"Planted area","主要作物种植面积（年末）":"Year-end planted area by crop","年鉴年末面积":"Year-end area in the statistical yearbook","放大年份":"Zoom in","缩小年份":"Zoom out","查看全部年份":"Show all years","比较 2016–2025 年的种植（年末）面积、收获面积、产量和产值。":"Compare planted area at year-end, harvested area, production, and output value for 2016–2025.","只绘正式年鉴发布的年末面积，不混播种、当年新种或收获。原年鉴公顷值与换算万亩可点回原表，不补缺年。":"Official yearbook year-end area only: excludes sown area, new planting and harvested area. Exact hectares and displayed conversions link to the source. Missing years are not filled."}).forEach(([a,b])=>labels.set(a,b));
const sourceState = new WeakMap();
const ariaState = new WeakMap();
const controls = [...document.querySelectorAll('[data-profile-language]')];
const textIn = node => node.parentElement || node;
const localizedBoundary='script,style,[data-profile-copy],.profile-bar';
const ignore = node => textIn(node).closest?.(localizedBoundary);
let mode = preferredLanguage();
const cropNames = [...labels.keys()].filter(s => /^(橡胶|槟榔|芒果|香蕉|椰子|菠萝|胡椒|荔枝|龙眼|火龙果|莲雾|榴莲|稻谷|鲜果|干果|带壳|海南省)$/.test(s));
const crop = new RegExp(cropNames.join('|'),'g');
function translated(s,context){
  const key = s.trim(), result=labels.get(key);
  if (result) return s.replace(key,result);
  if (/(^|[-–—])20[0-9]{2}/.test(key) && context?.matches('title,[data-v4point]'))
    return s.replace(/([0-9]{4})年/g,'$1').replace(crop,c=>labels.get(c)).replace(/万亩|万吨|亿个|亿元|收获面积/g,c=>labels.get(c));
  if (context?.closest('#pr-sku,#pr-legend,#pr-tip,#pr-body') && key.includes(' · ')){
    const items=key.split(' · '); const mapped=items.map(p=>labels.get(p)||p.replace(crop,c=>labels.get(c)));
    if(items.some((p,i)=>p!==mapped[i]))return s.replace(key,mapped.join(' · '));
  }
  if (context?.closest('#pr-sku,#pr-legend,#pr-tip,#v4-choices') && key.length<=70)
    return s.replace(crop,c=>labels.get(c));
  return s;
}
function display(source,context){
 const key=source.trim();
 if(context?.id==='v4-chart-sub'){
   const info=key.match(/^单位：([^·｜]+?)( · 当年价)?｜勾选 (\d+) 项 · 当前有数据 (\d+) 项$/u);
   if(info&&mode!=='zh'){
     const [,unit,current,selected,withData]=info;
     const name=labels.get(unit.trim())??unit;
     if(mode==='en')return 'Unit: '+name+(current?' · Current prices':'')+' | '+selected+' selected · '+withData+' with data';
     return '单位 / Unit: '+name+(current?' · 当年价 / Current prices':'')+' | '+selected+' 已选 / selected · '+withData+' 有数据 / with data';
   }
 }
 if(context?.closest('#v4-point')&&mode!=='zh'){
   const u=key.match(/^([\d,.]+)\s+(万亩|万吨|亿个|亿元)$/u);
   if(u)return u[1]+' '+(mode==='both'?u[2]+' / ':'')+labels.get(u[2]);
   const yr=key.match(/^(20\d\d) · (.+)$/u);
   if(yr&&labels.has(yr[2]))return yr[1]+' · '+(mode==='both'?yr[2]+' / ':'')+labels.get(yr[2]);
 }
 if(mode!=='zh'&&context?.closest('#hnprice')){
  const numberRange=key.match(/^((?:20\d{2})(?:-\d{2}){0,2} – (?:20\d{2})(?:-\d{2}){0,2}) · 共 (\d+) 条记录( · 缩放范围内)?$/u);
  if(numberRange)return numberRange[1]+' · '+numberRange[2]+(mode==='both'?' 条记录 / records':' records')+(numberRange[3]?(mode==='both'?' · 缩放范围内 / in selected range':' · in selected range'):'');
  const daily=key.match(/^共 (\d+) 条记录( · 缩放范围内)?$/u);
  if(daily)return daily[1]+(mode==='both'?' 条记录 / records':' records')+(daily[2]?(mode==='both'?' · 缩放范围内 / in selected range':' · in selected range'):'');
  const count=key.match(/^(\d+) (个有价时段|条有效报价)$/u);
  if(count){const english=count[2]==='个有价时段'?'quoted periods':'valid quotations';return count[1]+' '+(mode==='both'?count[2]+' / ':'')+english;}
 }
 const en=translated(source,context);
 if(mode==='both'){
  const fixed={
    '2016–2025 年海南作物生产与经济贡献对比':'2016–2025 · 海南作物生产与经济贡献对比 / Hainan crop production and economic contribution',
    '占调查土地 · 2022':'占调查土地 / Share of surveyed land · 2022',
    '价格资料 · 2016—2026':'2016–2026 · 收购价格资料 / Procurement price records',
    '2016—2026：所选来源的已核年份覆盖':'2016–2026 · 所选来源的已核年份覆盖 / Verified coverage of the selected source',
    '占全省农林牧渔业 · 2025':'占全省农林牧渔业 / Share of agriculture, forestry, livestock and fisheries · 2025',
    '占农林牧渔业总产值 · 2025':'占农林牧渔业总产值 / Share of agriculture, forestry, livestock and fisheries output · 2025'
  }[source.trim()];
  if(fixed)return source.replace(source.trim(),fixed);
 }
 return mode==='en'?en:mode==='both'&&en!==source?source.trim()+' / '+en.trim():source;
}
function optionValue(el){
 if(el.tagName==='OPTION'&&!el.hasAttribute('value')&&/[\u3400-\u9fff]/u.test(el.textContent))el.value=el.textContent.trim();
}
function localize(node,knownVisibleToTraversal=false){
 if(!node) return;
 if(node.nodeType===Node.TEXT_NODE){
  if(!node.parentElement||(!knownVisibleToTraversal&&ignore(node)))return;
  optionValue(node.parentElement);
  const value=node.nodeValue, prev=sourceState.get(node);
  const source=prev?.display===value?prev.source:value, target=display(source,node.parentElement);
  if(target!==value)node.nodeValue=target;
  sourceState.set(node,{source,display:target});
  return;
 }
 if(node.nodeType!==Node.ELEMENT_NODE||(knownVisibleToTraversal?node.matches(localizedBoundary):node.closest(localizedBoundary)))return;
 optionValue(node);
 const value=node.getAttribute('aria-label'), prev=ariaState.get(node);
 if(value){
   const source=prev?.display===value?prev.source:value, target=display(source,node);
   if(target!==value)node.setAttribute('aria-label',target);
   ariaState.set(node,{source,display:target});
 }
 for(let child=node.firstChild;child;child=child.nextSibling)localize(child,true);
}
function render(next){
  mode=next;
  document.documentElement.lang=mode==='en'?'en':'zh-CN';
  document.querySelector('.profile-bar').dataset.mode=mode;
  const edition=document.querySelector('meta[name="hainan-data-edition"]')?.content||'v5.41';
 document.title=mode==="both"?`海南农业数据库 / Hainan agricultural database · ${edition}`:displayText(mode,`海南农业数据库 · ${edition}`,`Hainan agricultural database · ${edition}`);
  document.getElementById('profile-back-label').textContent=displayText(mode,'返回海南图谱','Back to Hainan atlas');
  document.getElementById('profile-back').href='../?lang='+mode+'#atlas';
  document.querySelectorAll('[data-profile-copy]').forEach(el=>{const h=mode!=='both'&&el.dataset.profileCopy!==mode;if(el.hidden!==h)el.hidden=h;});
  controls.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.profileLanguage===mode)));
  localize(document.body);
}
controls.forEach(btn=>btn.addEventListener('click',()=>{
 const next=btn.dataset.profileLanguage;
 if(next===mode)return; // Re-clicking the already displayed locale must not mutate the view.
 // Normally selectLanguage broadcasts synchronously on a storage change. When a URL
 // override differs from saved storage, returning to the saved locale needs the same
 // event so chart, workbench, tables and page copy all switch together.
 if(selectLanguage(next,{link:true})&&mode!==next){
  globalThis.dispatchEvent(new CustomEvent(DISPLAY_LANGUAGE_EVENT,{detail:{language:next}}));
 }
}));
watchLanguage(next=>{if(next!==mode)render(next);});
render(mode);
const observer=new MutationObserver(changes=>{
  for(const change of changes){
    if(change.type==='characterData')localize(change.target);
    else for(const node of change.addedNodes)localize(node);
  }
});
observer.observe(document.body,{subtree:true,childList:true,characterData:true});

(function(){
  function openEvidence(id){
    if(!/^#h(?:51[01789]|52[012345689]|53[01])-[a-z0-9-]+$/.test(id || '')) return;
    const panel = document.getElementById(id.slice(1));
    if(!panel || panel.tagName !== 'DETAILS') return;
    panel.open = true;
    for(let parent=panel.parentElement; parent; parent=parent.parentElement){if(parent.tagName==='DETAILS') parent.open=true;}
  }
  document.addEventListener('click', function(ev){
    const link=ev.target.closest && ev.target.closest('a[data-h510-expand]');
    if(link) openEvidence(link.getAttribute('href'));
  });
  window.addEventListener('hashchange',function(){openEvidence(location.hash);});
  openEvidence(location.hash);
})();
