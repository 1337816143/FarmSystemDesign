import {datasets5150} from './harvest-status-5150.js?v=5.150';
import {datasets5149} from './provincial-quarterly-originals-5149.js?v=5.149';
import {datasets5148} from './parity-price-sensitivity-5148.js?v=5.148';
import {datasets5146} from './mango-market-5146.js?v=5.146';
import {datasets5145} from './planning-evidence-5145.js?v=5.145';
import {datasets5144} from './orchard-output-5144.js?v=5.144';
import {datasets5143} from './sanya-yearbook-5143.js?v=5.143';
import {datasets5142} from './stand-decision-5142.js?v=5.142';
import {quoteDelta,retailDelta,workbenchMonthly5141} from './sanya-december-2026-5141.js?v=5.141';
import {retail5140,fieldNames5140} from './sanya-retail-archive-5140.js?v=5.140';
import {datasets5137} from './yearbook-comparison-5137.js?v=5.139';
import {datasets5136} from './areca-case-5136.js?v=5.136';
/* Source adapters for the public Hainan database. Existing views retain ownership of their originals. */
const y=/^\d{4}$/, full=/^\d{4}-\d{2}-\d{2}$/;
const num=s=>typeof s==='number'&&Number.isFinite(s)?s:typeof s==='string'&&/^[-+]?\d+(?:\.\d+)?$/.test(s.trim().replaceAll(',',''))?+s.trim().replaceAll(',',''):null;
const people2021Originals=new Set(["http://hi.people.com.cn/n2/2022/0524/c231190-35284064.html#:~:text=%E4%BA%A7%E5%80%BC%E7%BA%A62.89%E4%BA%BF%E5%85%83","http://hi.people.com.cn/n2/2022/0524/c231190-35284064.html#:~:text=%E4%BA%A7%E5%80%BC210%E4%BA%BF%E5%85%83","http://hi.people.com.cn/n2/2022/0524/c231190-35284064.html#:~:text=%E4%BA%A7%E5%80%BC42.3%E4%BA%BF%E5%85%83"]);
const legal=s=>typeof s==='string'&&(/^https:\/\//.test(s)||people2021Originals.has(s));
const l=x=>Array.isArray(x)?x:[x||'未报',x||'Not stated'];
import {datasets5135} from './crop-evidence-5135.js?v=5.135';
const DOC={...datasets5150,...datasets5149,...datasets5148,...datasets5146,...datasets5145,...datasets5144,...datasets5143,...datasets5142,...datasets5135,...datasets5136,...datasets5137,
 'rubber-estimated-value-2025':['海南橡胶 · 分季估算价值','Hainan rubber · value by quarter'],
 'banana-monitor-value-estimates':['海南香蕉 · 主产区监测量价估值','Hainan bananas · value at monitored origin prices'],
 'banana-monitor-value-part-year':['海南香蕉 · 量价年内累计','Hainan bananas · monitored value, year to date'],
 'duoyuan-areca-price-2016':['槟榔鲜果 · 2016企业分环节价格','Fresh areca · Duoyuan prices by transaction stage, 2016'],
 'duoyuan-areca-reported-gross-2017':['海南槟榔 · 种植与采摘产值','Hainan areca · growing and picking value'],
 'duoyuan-areca-industry-gross':['槟榔行业产值 · 全国市场背景','Areca industry value · national market context'],

 all:'海南统计资料 / Hainan statistics',
 annual:['海南全省 · 原多年比较','Hainan province · original annual series'],
 planted:['官方年鉴 · 年末面积视图','Official yearbooks · year-end planted area'],
 yearbook:['现有多年生年鉴 · 省与市县','Perennial yearbooks · province and counties'],
 fruits:['海南年鉴三果 · 省与市县','Three fruits in the Hainan yearbook · province and counties'],
 market:['现有专门价格 · 原期与品规','Existing price publications · original periods and grades'],
 drc:['海南发改委 · 官方监测日/月原表','Hainan DRC · daily and monthly monitoring'],
 retail:['三亚市发改委 · 农贸市场零售','Sanya DRC · retail markets'],
 regional:['儋州乡镇与三亚各区 · 原表','Danzhou towns and Sanya districts · original tables'],
 periodic:['海南省 · 同期官方公报','Hainan province · periodic official release'],
 'provincial-six-crop-matched-quarters':['海南省 · 六作同期统计','Hainan province · six crops, matching periods'],
 local:['既有市县公报、地方树龄与现场资料','Existing county bulletins, local stands and field evidence'],
 company:['企业资产、运营与监测原表','Company asset, operating and monitoring tables'],
 research:['原研究、林分与场地专题','Research, stand and field observations'],
 "areca-survey-price":["槟榔监测季收购价 · 论文原表", "Areca seasonal purchase monitoring · journal table"],
 "areca-farm-budget":["槟榔经营户成本收益 · 原调查", "Areca farm costs and returns · original survey"],
 "banana-official-2022":["香蕉省县 · 2022年年鉴", "Bananas by province/county · 2022 yearbook"],
 "banana-mapped-cohorts":["香蕉遥感识别组 · 研究层", "Banana establishment cohorts · mapped research"],
 "historic-areca-company":["槟榔市县 · 2016企业调查", "Areca by county · 2016 company survey"],
 "rubber-study-stand":["橡胶真实林分 · 龄组光环境", "Observed rubber stands · age class and light"],
 "areca-age-sample":["槟榔已选样株 · 龄组记录", "Selected areca plants · age records"],
 "rubber-mapped-age-model":["橡胶树龄模型 · 七龄组", "Rubber age model · seven classes"],
 "historic-coconut-forestry":["椰子林业规划原表 · 观测年未定", "Coconut planning table · observation year unresolved"],
 "rubber-industry-awards":["橡胶政策奖励 · 报道原数", "Rubber policy awards · published amount"],
 "official-value-hierarchy":["海南年鉴产值 · 父子分类独立", "Hainan yearbook output value · separate total and components"],
 "areca-fengmu-stand":["屯昌枫木槟榔 · 现场三龄组", "Fengmu areca · three observed stand ages"],
 "shiyuetian-reported":["昌江十月田 · 乡镇报告与单户自述", "Shiyuetian, Changjiang · township report and separate grower"],
 "rubber-domestic-estates-hkex":["海垦控股境内胶园 · 资格面积", "State Farms PRC estates · tapping-eligible area"],
 "rubber-island-headquarters":["海南橡胶本部 · 原胶园与产量", "Hainan Rubber island headquarters · estate and output"],
 "danzhou-pan-observed-plots":["儋州橡胶试验场 · 真实布局与割胶", "Danzhou rubber farm · plot and tapping observations"],
 "danzhou-chinaflux-station-observations":["儋州通量站 · 定植和冠高", "Danzhou flux station · planting years and canopy"],
 "jinjiling-coconut-planting-report":["金鸡岭椰子 · 公司历史个案", "Jinjiling coconuts · historical company case"],
 "upei-coconut-origin-reported-ranges":["鲜椰田头区间 · 未报告观测年", "Fresh coconut farm-gate ranges · observation year unstated"],
 "areca-historical-reported-range":["海南槟榔历史报道 · 鲜果产量区间", "Historical areca report · fresh-output range"],
 "official-2022-perennial-county-yearbook":["2022市县橡胶、椰子、槟榔 · 官方年鉴","Rubber, coconut and areca by county · 2022 official yearbook"],
 "company-headquarters-rubber-2025-disclosure":["海胶本部 · 2025年评级披露","Hainan Rubber headquarters · 2025 figures in rating disclosure"],
 "company-historical-tapping-reports":["海胶企业 · 两个历史开割报道","Hainan Rubber Group · two historical tapping reports"],
 "named-cultivar-technical":["椰子与槟榔 · 已命名品种资料","Coconut and areca · named cultivar records"],
 "mango-two-patent-sites":["台农一号芒果 · 两个地方果园","Tainong No. 1 mango · two local orchards"],
 "farmchina-banana-origin-history":["香蕉历年月报 · 补录可比指标","Historical banana bulletins · added comparable measures"],
 "farmchina-mango-origin-may-ranges":["农垦五月芒果 · 新增产地品种区间","FarmChina May mango · newly added origin price ranges"],
 "farmchina-scrwf-listed-exchange-history":["海南国产标准胶 · 电商成交","Hainan standard rubber · electronic exchange transactions"],
 "cars31-hainan-annual-banana-monitor":["香蕉产业体系 · 海南年度监测","Banana industry system · Hainan annual monitoring"],
 "rubber-understory-closed-auctions-2026":["海胶林下用地 · 四宗公开竞拍","Rubber understorey land · four public auctions"],
 "historic-rubber-industry-tapping-area-2013-14":["橡胶种植与开割 · 历史行业统计","Rubber planting and tapping · historical industry data"],
 "provincial-rubber-garden-implementation":["橡胶胶园 · 省级执行事项","Rubber plantations · provincial implementation"],
 "rubber-historic-tapping-original-scopes":["橡胶历史割胶记录","Historical rubber tapping records"],
 "hirub-fsc-afforestation-annual":["海胶人工造林 · 年度原表","Hainan Rubber afforestation · annual figures"],
 "hirub-fsc-afforestation-reported-totals":["海胶人工造林 · 单独累计","Hainan Rubber afforestation · cumulative totals (separate)"],
 "explicit-located-measurements":["分层场地／产业测量 · 原证与口径", "Selected original measurements · separate site and industry scopes"]
};
const units={'万亩':['万亩','10,000 mu'],'千亩':['千亩','1,000 mu'],'公顷':['公顷','ha'],'亩':['亩','mu'],'万吨':['万吨','10,000 t'],'吨':['吨','t'],'万个':['万个','10,000 fruits'],'亿个':['亿个','100 million fruits'],'亿元':['亿元','CNY 100m'],'万元':['万元','CNY 10,000'],'元/斤':['元/斤','CNY/500g'],'元/500克':['元/500克','CNY/500g'],'元/公斤':['元/公斤','CNY/kg'],'元/吨':['元/吨','CNY/t'],'元/个':['元/个','CNY/item'],'%':['%','%'],'年':['年','years'],'米':['米','m'],'株':['株','plants']};
const crops={'橡胶':['橡胶','Natural rubber'],'天然橡胶':['橡胶','Natural rubber'],'槟榔':['槟榔','Areca nut'],'蕉':['香蕉','Banana'],'香蕉':['香蕉','Banana'],'芒果':['芒果','Mango'],'菠萝':['菠萝','Pineapple'],'凤梨':['菠萝','Pineapple'],'椰子':['椰子','Coconut'],'胡椒':['胡椒','Pepper'],'荔枝':['荔枝','Lychee'],'龙眼':['龙眼','Longan'],'火龙果':['火龙果','Dragon fruit'],'莲雾':['莲雾','Wax apple'],'榴莲':['榴莲','Durian'],'粮食':['粮食','Grain'],'园林水果':['园林水果','Orchard fruits'],'水果':['水果','Fruits'],'花卉':['花卉','Flowers'],'水果（含果用瓜）':['水果（含果用瓜）','Fruit including melons'],'蔬菜（含菜用瓜）':['蔬菜（含菜用瓜）','Vegetables including edible gourds']};
const metricCN={'plant-end':['年末种植面积','Area at year-end'],'plant-new':['当年新种面积','Newly sown in the year'],'harvest':['收获面积','Harvest area'],'sown':['播种面积','Sown area'],'output':['产量','Production'],'gross':['产值','Gross output value'],'price':['价格','Price'],'area-other':['面积（源口径）','Area (source definition)'],'yoy':['原同比','Published YoY']};
function sourceMetric(x){
 if(/年末面积|年末种植/.test(x))return 'plant-end';
 if(/当年新种|新植|当年定植/.test(x))return 'plant-new';
 if(/收获/.test(x)&&/面积/.test(x))return 'harvest';
 if(/播种/.test(x))return 'sown';
 if(/产量/.test(x))return 'output';
 if(/产值/.test(x))return 'gross';
 if(/面积/.test(x))return 'area-other';
 return 'native:'+x;
}
const ENDICT={...crops,...fieldNames5140,'第一农贸市场':['第一农贸市场','No. 1 Farmers Market'],'第二农贸市场':['第二农贸市场','No. 2 Farmers Market'],'第三农贸市场':['第三农贸市场','No. 3 Farmers Market'],'港门村市场':['港门村市场','Gangmen Village Market'],'鸿港新贸城':['鸿港新贸城','Honggang Trade Center'],'海南省':['海南省','Hainan Province'],'三亚市':['三亚市','Sanya'],'儋州市':['儋州市','Danzhou'],'海口市':['海口市','Haikou']};
const keyPair=z=>Array.isArray(z)?z:ENDICT[z]||l(z);
const distinctPrice=(r,m)=>r.grain==='日'&&r.end&&r.date!==r.end?'原报区间／范围':m||r.note||r.grade||'原报价格';
const dateLabel=(s,e)=>s===e||!e?s:s+'–'+e;
const formatID=(source,index)=>source+':'+index;
const sourceAlias=(name)=>Array.isArray(name)?name:l(name||'正式原表');
const parseDate=(x)=>{
 if(x===null||x===undefined)return '';
 let q=String(x);return full.test(q)||y.test(q)||/^\d{4}-(0[1-9]|1[0-2])$/.test(q)?q:'';
};
function buildFact(o){
 const ok=legal(o.url), raw=o.raw??null, vi=num(o.plotRaw===undefined?raw:o.plotRaw), low=num(o.low), high=num(o.high);
 const p=parseDate(o.start),e=parseDate(o.end),value=o.state==='blank'?null:vi;
 const state=o.state==='blank'?'blank':value!==null?'value':low!==null&&high!==null?'interval':o.state||'blank';
 const cr=keyPair(o.crop),rg=keyPair(o.region), mt=o.labelOverride||metricCN[o.metric]||sourceAlias(o.metric.replace(/^native:/,''));
 return {id:o.id,dataset:o.dataset,crop:cr,region:rg,level:o.level||'原范围',period:dateLabel(p,e),start:p,end:e,periodAsPrinted:o.printedPeriod||'',frequency:o.frequency||'原频率未明',metric:o.metric,label:mt,basis:sourceAlias(o.basis||mt),unit:o.unit,unitLabel:o.unitLabel||units[o.unit]||l(o.unit),source:sourceAlias(o.source),url:ok?o.url:'',published:o.published||'',publishedAux:o.publishedAux||'',observedWindow:o.observedWindow||'',grade:o.grade||'',evidence:o.evidence||'原报',raw:state==='blank'?o.rawShown??null:raw,value,low,high,state,release:o.release||'',note:o.note||'',marketLayer:o.marketLayer||'',facet:o.facet||'',...(o.rawDisplay?{rawDisplay:o.rawDisplay}:{}),...(o.originalUnit?{originalUnit:o.originalUnit,originalUnitLabel:o.originalUnitLabel,plotRaw:o.plotRaw,sourceStatus:o.sourceStatus,precisionWarning:o.precisionWarning,notePair:o.notePair}:{})};
}
function canonicalKey(d){
 return [d.dataset,d.crop[0],d.region[0],d.level,d.period,d.metric,d.basis[0],d.unit,d.frequency,d.grade,d.release,d.source[0],d.url,d.state,String(d.raw),String(d.low),String(d.high)].join('\u0001');
}
export function buildWorkbenchSources({periodic,regional,perennial,local,extension,inventory,additional=[]}){
 const by=new Map(),counts={},fp={}; const f=(dataset,o)=>{
  if(!o||!o.metric||!o.crop||!o.unit||!legal(o.url))return;
  const d=buildFact({dataset,...o});if(!d.period&&!d.periodAsPrinted&&d.evidence==='原报')return;
  if(!by.has(dataset)){by.set(dataset,new Map());counts[dataset]=0;fp[dataset]=0;}
  const ds=by.get(dataset),k=canonicalKey(d);if(ds.has(k)){fp[dataset]++;return;}ds.set(k,d);counts[dataset]++;
 };
 const read=id=>window.hnReadOriginalJSON(id);
 const Ann=read('v3-data').rows;
 Ann.forEach((r,i)=>f('annual',{id:formatID('annual',i),crop:r[0],region:'海南省',level:'省',start:r[2],frequency:'年',metric:r[1]==='output'?'output':r[1]==='value'?'gross':sourceMetric(r[5]),raw:r[3],unit:r[4],basis:r[5],url:r[6],source:r[7],note:r[8],release:r[7]}));
 read('v4-official-planted-5102').forEach((r,i)=>f('planted',{id:formatID('planted',i),crop:r[0],region:'海南省',level:'省',start:r[2],frequency:'年',metric:'plant-end',raw:r[9],unit:'公顷',basis:'正式年鉴原列年末面积',url:r[6],source:r[7],release:r[7],note:r[8]}));
 for(const [i,a] of perennial.rows.entries()){
  for(const [j,r] of a.slots.entries())f('yearbook',{id:formatID('yearbook',i+'-'+j),crop:a.cropLabel||a.crop,region:a.geo||a.region,level:a.scope==='province'?'省':'市县',start:a.year,frequency:'年',metric:sourceMetric(r.metric),raw:r.raw,state:r.raw===null?'blank':undefined,unit:r.unit,basis:r.metric,url:a.source,source:'海南统计年鉴'+a.edition,release:a.edition,note:r.status});
 }
 const data=extension??{};const metrics=['plant-end','plant-new','harvest','output'];
 for(const x of data.yearbook??[]){f('fruits',{id:x[11],crop:x[1],region:[x[4],x[5]],level:x[2]==='province'?'省':'市县',start:x[3],frequency:'年',metric:metrics[x[6]],raw:x[7],unit:x[6]===3?'吨':'公顷',basis:metricCN[metrics[x[6]]],source:'海南统计年鉴2025 表12-12',release:'2025',url:x[8],state:x[7]===null?'blank':undefined,note:({new:'该统计键未见前版等义值',variant:'同指标存在另一原版本；不覆盖',equal:'同前版原值，保原来源链接',rounded:'与另一发布的舍入值相容；不覆盖',blank:'原表空，不作0'})[x[9]]});}
 const deferredCounts={"market": [3394, 0], "drc": [16432, 0]};const lazy={market:()=>{const rawPrice=read('hnprice-data'), authority=new Map(rawPrice.sources.map(r=>[r[0],[r[1],r[4]||({xa:'Xinhua · Hainan weighted fresh areca',xhb:'Xinhua · Hainan ordinary bananas',xhc:'Xinhua · Chengmai emperor bananas'}[r[0]])||r[0]]]));
 for(const [key,seq] of Object.entries({...rawPrice,price_append_5141:quoteDelta})){
  if(!Array.isArray(seq)||!(key==='rows'||key==='sanya_mango_today_557'||key==='sanya_mango_explicit_previous_599'||key.startsWith('price_append_')))continue;
  for(const [i,r] of seq.entries()){
   const layer=r.id==='sm'?'三亚监测；按原表价格层级':r.id==='xa'?'汇总监测':r.id==='h5101wanningmarket'?'市场销售均价':'按原来源地区和品规';
   f('market',{id:formatID(key,i),crop:r.item,region:[r.area,r.area_en||r.area],start:r.date,end:r.end,frequency:r.grain,metric:'price',raw:r.raw_price??r.value,low:r.lo,high:r.hi,unit:r.unit,grade:r.grade,basis:distinctPrice(r,r.grain==='年'?r.note:null),source:authority.get(r.id)||r.id,url:r.url,published:r.source_published_at,marketLayer:layer,release:r.id,note:r.note});
  }
 }
 for(const row of workbenchMonthly5141)f('market',row);
 },drc:()=>{const rawPrice=read('hnprice-data');
 for(const [i,r] of rawPrice.drc_compact_rows.entries()){
  const doc=rawPrice.drc_official_docs[r[0]];if(!doc)continue;
  f('drc',{id:formatID('drc',i),crop:r[4],region:r[6],level:r[14]==='county'?'市县':r[14]==='provincial'?'省':'监测区域',start:r[2],frequency:r[3],metric:'price',raw:r[8]===null?null:r[12]||r[8],rawShown:r[12],unit:r[7],grade:r[5],basis:r[5],state:r[11]==='published_purchase_price'?undefined:'blank',note:r[9],publishedAux:doc[2],source:['海南省发展和改革委员会 · '+r[1],'Hainan DRC · '+r[1]],url:r[18]||doc[0],published:doc[1],marketLayer:'官方采购监测',release:r[1]});
 }
 }};
 const cached=new Map();function getRows(id){if(cached.has(id))return cached.get(id);if(lazy[id]){lazy[id]();delete lazy[id];if(counts[id]!==deferredCounts[id][0]||fp[id]!==deferredCounts[id][1])throw Error('Price source manifest mismatch '+id);}const rows=[...(by.get(id)?.values()??[])];cached.set(id,rows);return rows;}
 for(const x of [...(data.retail??[]),...retail5140,...retailDelta])f('retail',{id:x[11],crop:x[4],region:x[6],level:'农贸市场',start:x[0],frequency:'日',metric:'price',grade:x[5],raw:x[9]===null?null:x[8],rawShown:x[8],unit:x[7],basis:'农贸市场零售监测',source:['三亚市发展和改革委员会','Sanya DRC'],url:x[10]+'#:~:text='+encodeURIComponent(x[5]),observedWindow:x[1],published:x[2],publishedAux:x[3],marketLayer:'零售',state:x[9]===null?'blank':undefined,note:'原表序号 '+x[12]});
 for(const [i,r] of regional.danzhou.entries()){
  for(const [j,[m,u]] of [['plant-end','亩'],['plant-new','亩'],['harvest','亩'],['output',r[6]]].entries()){
      f('regional',{id:formatID('danzhou',i+'-'+j),crop:r[1],region:r[0],level:r[0].includes('全市')?'市':'乡镇',start:'2024',frequency:'年',metric:m,raw:r[j+2]||null,unit:u,basis:metricCN[m],source:'儋州市统计年鉴原表',url:r[7],note:'橡胶或果园的期末面积不等于实际开割或采收阶段'});
  }
 }
 for(const [i,r] of regional.sanya.entries())f('regional',{id:formatID('sanyaDistrict',i),crop:r[2],region:r[0],level:'区',start:r[1],frequency:'年',metric:'output',raw:r[4],unit:r[3],basis:r[6],source:'三亚各区统计公报',url:r[9],published:r[7]});
 for(const p of periodic.periods){
  const a=p.id.match(/^(\d{4})-(H1|Jan–Sep|Q1|Q3|Q4)$/);if(!a)continue;
  const start=a[1]+'-01-01',end=a[1]+'-'+({H1:'06-30',Q1:'03-31',Q3:'09-30','Jan–Sep':'09-30',Q4:'12-31'}[a[2]]);
  for(const r of p.rows){
   const z='收获面积'; // The printed area header is identical for vegetables and all other crops in these three bulletins.
   for(const [q,v,u,b] of [['area',r.area,'万亩',z],['output',r.output,r.outputUnit,'原报产量']])if(u)f('periodic',{id:formatID(p.id,r.id+'-'+q),crop:r.name,region:'海南省',level:'省',start,end,frequency:'年内累计',metric:q==='output'?'output':sourceMetric(z),raw:v,unit:u,basis:[b+' · '+a[2],(q==='area'?'Harvested area':'Total output')+' · '+a[2]],source:p.sourceLabel,url:p.url,published:p.published,release:p.id,note:p.scope[0]});
  }
 }
 for(const pack of local){
  for(const [kind,seq] of Object.entries(pack)){
   if(!['county','stage','context'].includes(kind)||!Array.isArray(seq))continue;
   for(const v of seq){
    if(!v||!Array.isArray(v.rows)||!v.where)continue;
    for(const r of v.rows){
     const hint=r.hint?.[0]??r.metric?.[0]??v.name?.[0]??'原始列';
     const region=Array.isArray(v.where)?v.where:l(v.where);
     const unit=Array.isArray(r.unit)?r.unit[0]:r.unit;
     const n=num(r.amount??r.value);if((n===null&&r.amount!==null&&r.value!==null)||!unit||!r.url)continue;
     f('local',{id:formatID(v.id,r.id),crop:r.name||r.label||v.name,region,level:kind==='county'?'市县':'现场或地方范围',start:parseDate(v.span),printedPeriod:String(v.span??'原未载'),frequency:kind==='county'&&y.test(String(v.span))?'年':'个案或现场',metric:sourceMetric(hint),raw:r.amount??r.value,unit,basis:[hint,'Source measure: '+(r.hint?.[1]??r.metric?.[1]??v.name?.[1]??'original label')],source:v.title,url:r.url,published:Array.isArray(v.pub)?v.pub[0]:v.pub,evidence:kind==='county'?'官方地方公报':'现场、研究或项目说明（看原出处）',note:Array.isArray(v.rule)?v.rule[0]:v.rule,release:v.id});
    }
   }
  }
 }
 for(const [k,x] of additional)f(k,x);
 return {get:getRows,types:Object.keys(DOC).filter(id=>id!=='all'&&(counts[id]||deferredCounts[id])).map(id=>({id,label:DOC[id],count:counts[id]??deferredCounts[id][0],dedupExact:fp[id]??deferredCounts[id]?.[1]??0,get facts(){getRows(id);return by.get(id)}})),inventory,units,metricCN};
}
