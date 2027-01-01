import {fieldNames5140} from './sanya-retail-archive-5140.js?v=5.140';
/* Public chart workspace appended before existing instruments. It never rewrites their data or controls. */
import {quarterlyID,quarterlyBasis} from './official-quarterly-six-crop-5129.js?v=5.129';
const NS='http://www.w3.org/2000/svg';
const COLORS=['#176f60','#a8473d','#2c6391','#82519c','#856027','#347b8c','#90576f','#5f7333','#8d5638','#596783','#31714a','#735d91'];
const OTH=['不限','Any'];
const PLOT=[['line',['折线','Line']],['bar',['柱状','Bars']],['dot',['散点','Dots']],['combo',['组合图','Combination']]];
const PRESETS=[
 ['native',['原多作物预置','Original crop chart'],'#tenyear'],
 ['area',['省域十年收获面积','Annual harvested area'],{dataset:'annual',metric:'harvest',plot:'line'}],
 ['plant',['年鉴年末种植','Year-end planted area'],{dataset:'planted',metric:'plant-end',plot:'line'}],
 ['six-crop-quarter',['海南六作同期统计','Six Hainan crops, matching periods'],{dataset:quarterlyID,metric:'harvest',basis:quarterlyBasis.Q1[0],unit:'万亩',plot:'line'}],
 ['produce',['十年作物产量','Annual crop production'],{dataset:'annual',metric:'output',unit:'万吨',plot:'line'}],
 ['county',['水果市县年鉴','Fruit yearbook by county'],{dataset:'fruits',metric:'output',geo:'*',mode:'category',plot:'bar'}],
 ['county-perennial-2022',['橡胶椰子槟榔市县','Rubber, coconut and areca by county'],{dataset:'official-2022-perennial-county-yearbook',crop:'椰子',metric:'plant-end',unit:'公顷',axis:'category',plot:'bar'}],
 ['company-hq-rubber-2025',['海胶本部披露','Hainan Rubber HQ disclosure'],{dataset:'company-headquarters-rubber-2025-disclosure',metric:'hirub-hq-rubber-garden-area',axis:'category',plot:'dot'}],
 ['company-tapping-history',['海胶历史开割','Company tapping history'],{dataset:'company-historical-tapping-reports',axis:'category',plot:'dot'}],
 ['cultivar-records',['椰子与槟榔品种','Coconut and areca cultivars'],{dataset:'named-cultivar-technical',axis:'category',plot:'dot'}],
 ['local-mango-ages',['芒果地方树龄','Local mango ages'],{dataset:'mango-two-patent-sites',metric:'mango-case-age',unit:'年',axis:'category',plot:'dot'}],
 ['retail',['三亚零售','Sanya retail'],{dataset:'retail',crop:'芒果',metric:'price',unit:'元/500克',plot:'dot'}],
 ['compare-area',['橡胶＋槟榔 · 年末种植','Rubber + areca · year-end area'],{dataset:'planted',cropMulti:['橡胶','槟榔'],metric:'plant-end',unit:'公顷',plot:'line'}],
 ['compare-output',['橡胶＋槟榔 · 产量','Rubber + areca · production'],{dataset:'annual',cropMulti:['橡胶','槟榔'],metric:'output',unit:'万吨',plot:'dot'}],
 ['compare-value',['橡胶＋槟榔 · 同源产值','Rubber + areca · same-source value'],{dataset:'annual',cropMulti:['橡胶','槟榔'],metric:'gross',unit:'亿元',year:'2021',source:'人民网·海南省农业农村厅发布会现场报道',plot:'bar',axis:'category'}]
];
const sScope=r=>[r.dataset,r.region[0],r.level,r.crop[0],r.grade,r.frequency,r.basis[0],r.unit,r.source[0],r.release].join('\u0001');
const uniq=(arr,fn)=>{const p=new Map();for(const r of arr){let [key,l]=fn(r); if(key&&!p.has(key))p.set(key,l);}return [...p];};
const sorted=(xs)=>[...new Set(xs)].filter(Boolean).sort((a,b)=>String(a).localeCompare(String(b),'zh-CN'));
const numeric=r=>r.value!==null||r.low!==null&&r.high!==null;
export function mountWorkbench(model,X){
 const {E,lang,agTab,links,dashboard,methods,preferredLanguage,watchLanguage,nativeChart,nativeHost}=X;
 const makePair=(z,e)=>z===e?E('span',{class:'hn-wb-shared-label'},String(z??'')):E('span',{class:'hn-wb-pair'},lang(z,e));
 const N=x=>E('span',{class:'hn-sole-value'},String(x));
 const A=(v,url)=>url?E('a',{href:url,'class':'hn-wb-value hn-sole-value','data-wb-source-value':String(v),target:'_blank',rel:'noopener noreferrer'},String(v)):N(v);
 const t=(x)=>makePair(...x);
 const svg=(tag,attrs={},txt='')=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!=='')e.textContent=txt;return e;};
 let mode=preferredLanguage(), suppress=false, customLocaleDirty=false;
 const gradePair=r=>r.dataset==='retail'?(fieldNames5140[r.grade]||null):r.dataset.startsWith('areca-yearbook-x-')?({tropical:['热带作物表','Tropical crops table'],medicinal:['南药表','Medicinal crops table']}[r.grade]||null):null;
 const gradeDisplay=r=>gradePair(r)?t(gradePair(r)):r.grade;
 const str=([z,e])=>mode==='both'&&z!==e?z+' / '+e:mode==='en'?e:z;
 const numFormat=x=>new Intl.NumberFormat(mode==='en'?'en':'zh-CN',{maximumFractionDigits:6}).format(x);
 const localize=(host)=>host?.querySelectorAll('[data-profile-copy]').forEach(e=>{e.hidden=mode!=='both'&&e.dataset.profileCopy!==mode;});
 const main=agTab('图表工作台','Chart workbench','hn-data-workbench',
  '比较面积、产量与产值。',
  'Compare area, production and value.');
 main.classList.add('hn-wb');
 const nativeStage=E('div',{id:'hn-wb-exact-native-stage'});
 const customStage=E('div',{id:'hn-wb-custom-stage'});
 const methodTabs=E('div',{class:'hn-wb-preset hn-wb-front-tabs',role:'group','aria-label':'对比图与自定义图 / Comparison and custom charts'});
 const buttonNative=E('button',{type:'button','data-hn-wb-view':'native','aria-controls':'hn-wb-exact-native-stage','aria-pressed':'true'},t(['十年对比','Ten-year comparison']));
 const buttonCustom=E('button',{type:'button','data-hn-wb-view':'custom','aria-controls':'hn-wb-custom-stage','aria-pressed':'false'},t(['自定义','Custom charts']));
 methodTabs.append(buttonNative,buttonCustom);
 function chooseFront(which){
  const original=which==='native'&&!!(nativeChart&&nativeHost);
  if(nativeChart&&nativeHost)(original?nativeStage:nativeHost).prepend(nativeChart);
  nativeStage.hidden=!original;customStage.hidden=original;main.dataset.hnWorkbenchView=original?'native':'custom';
  buttonNative.setAttribute('aria-pressed',String(original));buttonCustom.setAttribute('aria-pressed',String(!original));
  if(!original&&customLocaleDirty)paintCustomLocale();
 }
 buttonNative.onclick=()=>chooseFront('native');buttonCustom.onclick=()=>chooseFront('custom');
 const legendInfo=E('p',{class:'hn-wb-rule'},t(['不同统计口径不会合成曲线；原表空格不作零，报价不作成交。','Definitions never merge into one line. Source gaps are not zero; quotations are not transactions.']));
 const help=agTab('图表工作台：数据集与口径说明','Chart workbench: datasets and definitions','hn-workbench-methods',
  '出处与口径在此独立登记。已经能够作图的数据和仍以原表、方法、地点背景呈现的资料分别标记。',
  'Source and scope are listed separately here. Chart-ready datasets and original tables or place-specific context are labelled distinctly.');
 help.classList.add('hn-wb');methods.append(help);
 document.head.append(E('style',{},`
 .hn-wb{min-width:0;scroll-margin-top:4.7rem}.hn-wb [hidden]{display:none!important}.hn-wb-pair>span:not([hidden])+span:not([hidden])::before{content:" / "}.hn-wb-preset,.hn-wb-filter,.hn-wb-zoom,.hn-wb-legend,.hn-wb-pager{display:flex;flex-wrap:wrap;gap:.35rem .55rem;align-items:center}.hn-wb-preset{margin:.2rem 0 .8rem}.hn-wb-filter{align-items:end}.hn-wb-filter label{display:grid;gap:.12rem;min-width:6rem;max-width:100%;font-size:.76rem;color:#344d43}.hn-wb-time-filter{margin-top:.4rem}.hn-wb-filter label input[type=date],.hn-wb-filter label select{font:inherit;max-width:min(14rem,100%);text-overflow:ellipsis;border:1px solid #aac2b6;padding:.34rem;border-radius:.4rem;background:#fff;color:#163a31}.hn-wb-preset a,.hn-wb button{font:inherit;font-size:.78rem;padding:.28rem .48rem;border:1px solid #a2bdaf;border-radius:.32rem;color:#214b40;background:#f2f8f4;cursor:pointer}.hn-wb button:disabled{opacity:.52;cursor:default}.hn-wb-preset a.link-main{background:#265f51;color:#fff}#hn-wb-multicrop-choices button[aria-pressed="true"]{background:#2d6656;color:#fff}.hn-wb-legend button[aria-pressed="false"]{opacity:.55;background:transparent}.hn-wb-rule{font-size:.8rem;line-height:1.4;color:#3d5349}.hn-wb-chart{border:1px solid #c4d6ca;border-radius:.6rem;background:#fff;padding:.55rem;margin:.65rem 0}.hn-wb-chart svg{width:100%;height:auto;display:block;overflow:visible}.hn-wb-chart svg text{font:13px system-ui,sans-serif;fill:#29483e}.hn-wb-tooltip{min-height:2.55rem;padding:.28rem .45rem;background:#eef6f0;border-radius:.35rem;font-size:.8rem;overflow-wrap:anywhere}.hn-wb-legend i{width:.62rem;height:.62rem;display:inline-block;border-radius:50%;margin-right:.3rem}.hn-wb .hn-wb-scroll{overflow:auto;max-height:23rem}.hn-wb-scroll table{min-width:100%;border-collapse:collapse}.hn-wb-scroll td,.hn-wb-scroll th{white-space:nowrap;padding:.3rem .42rem;text-align:start;font-size:.78rem}.hn-wb-scroll thead th{position:sticky;top:0;background:#eaf2ed}.hn-wb-zoom .hn-wb-range{display:flex;flex-wrap:wrap;gap:.3rem;max-width:100%}.hn-wb-zoom input[type=range]{width:clamp(4rem,22vw,10rem);accent-color:#277263}.hn-wb-pinned{display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr))}.hn-wb-pinned figure{min-width:0}.hn-wb-space-title{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap}.hn-wb svg a:focus-visible{outline:2px solid #245d80}.hn-wb-value{white-space:nowrap;text-underline-offset:.18em}.hn-wb-source-list{font-size:.78rem;max-height:17rem;overflow:auto}
 #hn-wb-custom-stage[data-h5107-company-filters] label[for="hn-wb-basis"]{grid-template-columns:minmax(0,1fr);inline-size:min(14rem,100%);min-inline-size:0}#hn-wb-custom-stage[data-h5107-company-filters] #hn-wb-basis{min-inline-size:0;inline-size:100%;max-inline-size:100%}
 .hn-wb-front-tabs{margin:.35rem 0 .45rem}.hn-wb-front-tabs button{font-weight:650}.hn-wb-front-tabs button[aria-pressed=true]{background:#165949;color:white;border-color:#165949}
 #hn-wb-exact-native-stage>#tenyear{margin:0;padding:0;border:0;background:transparent;box-shadow:none}
 #hn-wb-exact-native-stage>#tenyear>.v4-header{margin-top:.1rem}
 #hn-wb-exact-native-stage{max-width:100%;min-width:0}
 @media(max-width:540px){#hn-wb-exact-native-stage .v4-chart-tag{display:none}#hn-wb-exact-native-stage .hn-crop-plot-heading{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'charttitle crops' 'chartsub chartsub';gap:.25rem;align-items:center}#hn-wb-exact-native-stage #v4-chart-title{grid-area:charttitle;font-size:1rem;margin:0}#hn-wb-exact-native-stage .hn-crop-inline{grid-area:crops}#hn-wb-exact-native-stage #v4-chart-sub{grid-area:chartsub;margin:0}#hn-wb-exact-native-stage .v4-figure{padding-top:.55rem}#hn-wb-exact-native-stage .v4-zoom{margin:.4rem 0 .2rem}#hn-wb-exact-native-stage .v4-zoom button{font-size:.73rem;padding:.26rem .34rem}}
 .hn-wb-native-link{padding:.15rem 0;margin-bottom:.25rem;font-size:.86rem}
 @media(max-width:540px){.hn-wb-chart svg text{font-size:13px}.hn-wb-filter label{min-width:4.6rem}.hn-wb-filter label select{max-width:8.1rem}.hn-wb-chart{padding:.26rem}.hn-wb-tooltip{font-size:.74rem}}
 `));
 const constructs=[
 ['dataset',['数据集','Dataset']],['crop',['作物／品项','Crop/item']],['geo',['地区','Region']],['year',['年份','Year']],['level',['地理层级','Geographic level']],['metric',['指标','Measure']],
 ['source',['来源','Source']],['basis',['统计口径','Statistical basis']],['unit',['单位','Unit']],['grade',['规格','Specification']],['frequency',['频率','Frequency']],
 ['plot',['图型','Chart type']],['axis',['横轴','Horizontal axis']],['second',['第二指标','Second measure']]
 ];
 const fields=Object.fromEntries(constructs.map(([k])=>[k,E('select',{id:'hn-wb-'+k})]));
 const lower=E('input',{type:'date',id:'hn-wb-from','aria-label':'自观测日期 / From observation date'}),upper=E('input',{type:'date',id:'hn-wb-to','aria-label':'至观测日期 / To observation date'});
 const calendar=E('div',{class:'hn-wb-filter hn-wb-time-filter'},[E('label',{for:lower.id},[t(['观测自','Observed from']),lower]),E('label',{for:upper.id},[t(['观测至','Observed to']),upper])]);
 const fieldBox=E('div',{class:'hn-wb-filter'},constructs.map(([k,name])=>E('label',{for:fields[k].id},[t(name),fields[k]])));
 const mChoices=E('div',{id:'hn-wb-multicrop-choices',class:'hn-wb-preset'});
 const cropDetails=E('details',{id:'hn-wb-multicrop'},[E('summary',{},t(['多作物：自选组合','Multi-crop: choose a custom set'])),mChoices]);
 const capacity=E('p',{class:'hn-wb-rule','aria-live':'polite'});
 const presets=E('div',{class:'hn-wb-preset'});
 const charts=E('div',{class:'hn-wb-pinned',id:'hn-workbench-pinned'});
 const cLabel=E('h4',{},t(['固定的比较图','Pinned comparisons']));
 const cWrap=E('details',{open:''},[E('summary',{},t(['固定多张图','Pinned chart comparisons'])),charts]);
 let snapshots=[], extraSerial=0;
 const yearOf=r=>r.start.match(/^\d{4}/)?.[0]??'';
 let opts={dataset:'annual',crop:'*',cropMulti:[],geo:'*',year:'*',level:'*',dateMin:'',dateMax:'',metric:'harvest',source:'*',basis:'*',unit:'万亩',grade:'*',frequency:'*',plot:'line',axis:'time',second:'*'};
 function option(key,candidates,all=true){
  const s=fields[key],allopts=[...(all?[['*',OTH]]:[]),...candidates];
  let v=opts[key];if(!allopts.some(x=>x[0]===v))v=allopts.length?allopts[0][0]:'';
  opts[key]=v;
  s.replaceChildren(...allopts.map(([value,label])=>E('option',{value},Array.isArray(label)?str(label):String(label))));s.value=v;s.disabled=!candidates.length;
 }
 function completeDate(x,last=false){if(x.length===4)return x+(last?'-12-31':'-01-01');if(x.length===7){const d=new Date(Date.UTC(+x.slice(0,4),+x.slice(5),0)).getUTCDate();return x+'-'+(last?String(d).padStart(2,'0'):'01');}return x;}
 function matches(r,o,exclude=[]){
  const m=(x,v)=>exclude.includes(x)||!o[x]||o[x]==='*'||o[x]===v;
  const dates=!o.dateMin&&!o.dateMax||r.start&&(!o.dateMin||(r.end||completeDate(r.start,true))>=o.dateMin)&&(!o.dateMax||completeDate(r.start)<=o.dateMax);
  return dates&&(exclude.includes('crop')||!o.cropMulti?.length||o.cropMulti.includes(r.crop[0]))&&m('crop',r.crop[0])&&m('geo',r.region[0])&&m('level',r.level)&&m('year',yearOf(r))&&m('metric',r.metric)&&m('source',r.source[0])&&m('basis',r.basis[0])&&m('unit',r.unit)&&m('grade',r.grade)&&m('frequency',r.frequency);
 }
 function availablePrimary(){
  return model.get(opts.dataset).filter(r=>matches(r,opts));
 }
 function legalSecond(primary){
  if(opts.dataset===quarterlyID)return [];
  if(!primary.length||opts.plot!=='combo'||opts.crop==='*'||opts.geo==='*'||opts.unit==='*'||opts.axis!=='time')return [];
  if(new Set(primary.map(r=>r.frequency)).size!==1||primary.some(r=>!r.period||r.marketLayer))return [];
  const b=new Map(primary.filter(numeric).map(r=>[[r.crop[0],r.region[0],r.period,r.frequency,r.source[0],r.release].join('|'),r]));
  if(b.size<2||new Set(primary.map(r=>r.source[0]+'|'+r.release)).size!==1)return [];
  const bucket=new Map();
  for(const r of model.get(opts.dataset)){
   if(!numeric(r)||r.metric===opts.metric||r.unit===opts.unit||!['plant-end','plant-new','harvest','output','gross'].includes(r.metric)||!['plant-end','plant-new','harvest','output','gross'].includes(opts.metric))continue;
   const i=b.get([r.crop[0],r.region[0],r.period,r.frequency,r.source[0],r.release].join('|'));
   if(!i)continue;
   const sk=r.metric+'\u0001'+r.unit+'\u0001'+r.basis[0];if(!bucket.has(sk))bucket.set(sk,[]);bucket.get(sk).push(r);
  }
  return [...bucket].filter(([,rs])=>new Set(rs.map(x=>x.period)).size>=2).map(([k,rs])=>({k,rs,label:[rs[0].label[0]+' · '+rs[0].unitLabel[0],rs[0].label[1]+' · '+rs[0].unitLabel[1]]}));
 }
 function cascade(){
  option('dataset',model.types.map(x=>[x.id,x.label]),false);
  const basis=model.get(opts.dataset);
  const grains=uniq(basis,r=>[r.crop[0],r.crop]);
  option('crop',grains);
  mChoices.replaceChildren(...grains.map(([v,l])=>{
   const b=E('button',{type:'button','data-wb-multicrop':v,'aria-pressed':String(opts.cropMulti.includes(v))},t(l));
   b.onclick=()=>{opts.crop='*';opts.cropMulti=opts.cropMulti.includes(v)?opts.cropMulti.filter(x=>x!==v):[...opts.cropMulti,v];opts.second='*';refresh();};return b;
  }));
  if(opts.cropMulti.length){const b=E('button',{type:'button',id:'hn-wb-clear-multicrop'},t(['取消多选','Clear selection']));b.onclick=()=>{opts.cropMulti=[];refresh();};mChoices.append(b);}
  const bc=basis.filter(r=>matches(r,opts,['geo','level','year','metric','source','basis','unit','grade','frequency']));
  option('geo',uniq(bc,r=>[r.region[0],r.region]));
  const bg0=bc.filter(r=>matches(r,opts,['level','year','metric','source','basis','unit','grade','frequency']));
  const geoLevels={'省':['省','Province'],'市县':['市县','City/county'],'市':['市','City'],'乡镇':['乡镇','Township'],'区':['区','District'],'农贸市场':['农贸市场','Retail market'],'企业':['企业','Company'],'研究林分':['研究林分','Research stand'],'市县行核加':['市县行复加','Sum of county rows']};
  option('level',uniq(bg0,r=>[r.level,geoLevels[r.level]||r.level]));
  const bg=bg0.filter(r=>matches(r,opts,['year','metric','source','basis','unit','grade','frequency']));
  option('year',sorted(bg.map(yearOf)).map(x=>[x,x]));
  const by=bg.filter(r=>matches(r,opts,['metric','source','basis','unit','grade','frequency']));
  option('metric',uniq(by,r=>[r.metric,r.label]),false);
  const bm=by.filter(r=>matches(r,opts,['source','basis','unit','grade','frequency']));
  option('source',uniq(bm,r=>[r.source[0],r.source]));
  const bs=bm.filter(r=>matches(r,opts,['basis','unit','grade','frequency']));
  option('basis',uniq(bs,r=>[r.basis[0],r.basis]),opts.dataset!==quarterlyID);
  const bb=bs.filter(r=>matches(r,opts,['unit','grade','frequency']));
  option('unit',uniq(bb,r=>[r.unit,r.unitLabel]),false);
  const bu=bb.filter(r=>matches(r,opts,['grade','frequency']));
  option('grade',uniq(bu,r=>[r.grade,gradePair(r)||r.grade]));
  option('frequency',sorted(bu.filter(r=>matches(r,opts,['frequency'])).map(r=>r.frequency)).map(x=>[x,({'年':['年','Year'],'日':['日','Daily'],'月':['月','Monthly'],'周':['周','Weekly'],'年内累计':['年内累计','Year-to-date']})[x]||x]));
  option('plot',opts.dataset===quarterlyID?PLOT.filter(x=>x[0]!=='combo'):PLOT,false);
  option('axis',opts.dataset===quarterlyID?[['time',['时期','Time period']]]:[['time',['时期','Time period']],['category',['地区／作物分类','Region or crop']]],false);
  const legal=legalSecond(availablePrimary());option('second',legal.map(x=>[x.k,x.label]));
 }
 function createChart(pinned=false){
  const frame=E('figure',{class:'hn-wb-chart','data-wb-pinned':pinned?'yes':'no'});
  const compact=window.matchMedia('(max-width:540px)').matches;
  const W=compact?400:860,H=compact?235:320;
  const SVG=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'交互数据点 / Interactive data marks'});
  const info=E('div',{class:'hn-wb-tooltip','aria-live':'polite'});
  const caption=E('h4'); const meta=E('p',{class:'hn-wb-rule'});
  const leg=E('div',{class:'hn-wb-legend',role:'group','aria-label':'曲线显隐 / Toggle chart series'});
  const range=E('div',{class:'hn-wb-range'});
  const lo=E('input',{type:'range',min:'0',step:'1','aria-label':'起始观测位置 / First observation index'});
  const hi=E('input',{type:'range',min:'0',step:'1','aria-label':'终止观测位置 / Last observation index'});
  const from=E('output'),to=E('output');range.append(lo,from,hi,to);
  const zIn=E('button',{type:'button','data-wb-zoom':'in'},t(['放大','Zoom in']));
  const zOut=E('button',{type:'button','data-wb-zoom':'out'},t(['缩小','Zoom out']));
  const zReset=E('button',{type:'button','data-wb-zoom':'reset'},t(['还原','Reset']));
  const pin=E('button',{type:'button','data-wb-pin':pinned?'remove':'add'},t(pinned?['移除','Remove']:['固定此图','Pin this chart']));
  const zoom=E('div',{class:'hn-wb-zoom'},[zIn,zOut,zReset,range]);
  frame.append(E('div',{class:'hn-wb-space-title'},[caption,pin]),meta,zoom,SVG,leg,info);
  const hide=new Set();let lastTap=null,lastTapAt=0;
  let conf={}, data=[], second=[],stop=0,start=0, signatures={},xs=[],xi=new Map(),category=false,band=1;
  const idOf=r=>!category?r.period:(conf.crop==='*'?r.crop[0]+' · ':'')+(gradePair(r)?str(r.region):r.region[0])+(r.grade?' · '+(gradePair(r)?str(gradePair(r)):r.grade):'');
  function shownFact(r,right=false){return !hide.has(sScope(r)+(right?'|right':''));}
  const show=(r)=>{
   info.replaceChildren(t(r.crop),' · ',t(r.region),' · ',N(r.period||r.periodAsPrinted),' · ',t(r.label),' · ',
    ...(r.state==='interval'?[A(r.low,r.url),'–',A(r.high,r.url)]:[A(r.dataset==='farmchina-banana-origin-history'&&r.metric==='monitor-origin-price'?(r.rawDisplay??r.raw??'…'):(r.raw??'…'),r.url)]),' ',t(r.originalUnitLabel||r.unitLabel),' · ',t(r.source),
    ...(r.published?[' · ',t(['公布','Released']),' ',N(r.published)]:[]),...(r.publishedAux&&r.publishedAux!==r.published?[' · ',t(['页面元数据','Page metadata']),' ',N(r.publishedAux)]:[]),...(r.observedWindow?[' · ',N(r.observedWindow)]:[]),...(r.grade?[' · ',gradeDisplay(r)]:[]),...(r.note?[' · ',...(r.dataset==='retail'&&/^原表序号 (\d+)$/.test(r.note)?[t(['原表行号','Source row']),' ',N(r.note.split(' ').pop())]:[r.note])]:[]),...(r.notePair?[' · ',t(r.notePair)]:[]));localize(frame);
   info.dataset.wbFact=r.id;
  };
  function setup(a,b,o){
   [data,second,conf]=[a,b,{...o}];category=o.axis==='category'||!a.some(r=>r.period);
   const p=sorted([...a,...b].map(idOf));xs=p;xi=new Map(p.map((v,i)=>[v,i]));stop=Math.max(0,p.length-1);start=0;hide.clear();
   for(const ir of [lo,hi]){ir.max=String(stop);}
   lo.value='0';hi.value=String(stop);
   drawLeg();draw();
  }
  function drawLeg(){
   const items=new Map();for(const [seq,right] of [[data,false],[second,true]])for(const r of seq){if(!numeric(r))continue;const k=sScope(r)+(right?'|right':'');if(!items.has(k))items.set(k,r);}
   const entries=[...items], limit=conf.axis==='category'?Math.min(36,entries.length):Math.min(30,entries.length);
   signatures=Object.fromEntries(entries.map(([k],j)=>[k,COLORS[j%COLORS.length]]));
   leg.replaceChildren(...entries.slice(0,limit).map(([k,r])=>{
    const b=E('button',{type:'button','aria-pressed':!hide.has(k),'data-wb-toggle':k},[E('i',{style:'background:'+signatures[k]}),t(r.crop),' · ',t(r.region),...(r.grade?[' · ',gradeDisplay(r)]:[]),...(entries.length>1&&r.source[0]?[' · ',t(r.source)]:[]),...(k.endsWith('|right')?[' · ',t(r.label)]:[])]);
    b.onclick=()=>{if(hide.has(k))hide.delete(k);else hide.add(k);b.setAttribute('aria-pressed',String(!hide.has(k)));draw();};return b;}));
   if(entries.length>limit)leg.append(t(['多来源可分开筛选；其余系列在原表。','Use filters to isolate further source series; the table retains them.']));
   localize(frame);
  }
  function draw(){
   const a=+lo.value,b=+hi.value;
   from.textContent=xs[a]||'—';to.textContent=xs[b]||'—';zIn.disabled=b-a<2;zOut.disabled=a===0&&b>=stop;zReset.disabled=a===0&&b>=stop;
   const titles=[...new Set(data.map(x=>x.label[0]))];caption.replaceChildren(t(data[0]?.label??['未找到可绘指标','No plottable measure']));
   const plotted=data.filter(r=>numeric(r)&&shownFact(r)&&(xi.get(idOf(r))??-1)>=a&&(xi.get(idOf(r))??-1)<=b);
   const right=second.filter(r=>numeric(r)&&shownFact(r,true)&&(xi.get(idOf(r))??-1)>=a&&(xi.get(idOf(r))??-1)<=b);
   meta.replaceChildren(N(plotted.length),' ',t(['原数值点／区间','original points/intervals']),' · ',t(data[0]?.unitLabel??['—','—']),...(right.length?[' · ',t(['右轴','Right axis']),' ',t(right[0].unitLabel)]:[]));
   frame.dataset.visiblePointCount=String(plotted.length);frame.dataset.dualAxis=String(!!right.length);frame.dataset.window=String(a)+':'+String(b);
   SVG.replaceChildren();SVG.removeAttribute('hidden');
   if(plotted.length+right.length>1700){
    SVG.setAttribute('hidden','');info.replaceChildren(t(['当前选择包含大量原始点。可缩小原观测日期、选择品规或使用下表导出完整结果。','This selection contains many original points. Narrow the date window or specification, or export all rows from the source table.']));info.dataset.wbFact='';localize(frame);return;
   }
   if(!plotted.length){
    SVG.setAttribute('hidden','');info.replaceChildren(t([category?'所选分类未报可绘制的原值。':'所选时期或口径没有可绘制的原值。','No original values are available for the selected range or source scope.']));info.dataset.wbFact='';localize(frame);return;
   }
   const L=compact?60:88,R=right.length?(compact?63:78):(compact?27:32),T=26,B=compact?37:47;
   const vals=seq=>seq.flatMap(r=>r.state==='interval'?[r.low,r.high]:[r.value]);
   const lr=vals(plotted), rr=vals(right);
   const domain=arr=>{let min=0,max=0;for(const v of arr){if(v<min)min=v;if(v>max)max=v;}return [min,Math.max(min+1,max)];};
   const dl=domain(lr),dr=domain(rr);
   const scale=(v,[min,max])=>H-B-(H-B-T)*(v-min)/(max-min);
   const pushAxes=(v,n,rightSide)=>{
    const [mn,mx]=v;
    for(let s=0;s<=4;s++){const num=mn+(mx-mn)*s/4,y=scale(num,v);if(!rightSide)SVG.append(svg('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'#d8e6dc'}));SVG.append(svg('text',{x:rightSide?W-R+7:L-7,y:y+4,'text-anchor':rightSide?'start':'end',class:rightSide?'hn-wb-right-label':'hn-wb-left-label'},numFormat(+num.toPrecision(4))));}
   };
   pushAxes(dl,0,false);if(right.length)pushAxes(dr,0,true);
   let timeline=null;
   const datetime=t=>{if(/^\d{4}(?:-\d{2})?(?:-\d{2})?$/.test(t))return Date.parse(t.length===4?t+'-01-01':t.length===7?t+'-01':t);const x=t.split('–')[0];return /^(\d{4}-\d{2}-\d{2})$/.test(x)?Date.parse(x):NaN;};
   if(!category){const q=xs.map(datetime);if(q.filter(x=>Number.isFinite(x)).length===xs.length&&q[b]>q[a])timeline=q;}
   const xAt=j=>a===b?(W+L-R)/2:L+(W-L-R)*(timeline?(timeline[j]-timeline[a])/(timeline[b]-timeline[a]):(j-a)/(b-a));
   band=(W-L-R)/Math.max(1,b-a);
   const quarterly=conf.dataset===quarterlyID;
   const nt=quarterly?(compact?1:3):(compact?2:4);
   const ji=[...new Set([a,b,...Array.from({length:nt},(_,k)=>Math.round(a+(b-a)*(k+1)/(nt+1)))])].sort((u,v)=>u-v);
   const compactScrwf=compact&&!category&&!right.length&&plotted.every(r=>r.dataset==='farmchina-scrwf-listed-exchange-history');
   const cropAxis=new Map();
   const useCropAxis=category&&conf.dataset==='annual'&&conf.metric==='gross'&&xs.length<=4&&xs.every(key=>{
    const names=new Map(data.filter(row=>idOf(row)===key).map(row=>[row.crop[0],row.crop]));
    if(names.size!==1)return false;const entry=[...names.values()][0];
    const short=entry[0]==='橡胶'?['橡胶','Rubber']:entry[0]==='槟榔'?['槟榔','Areca']:entry;
    if([...cropAxis.values()].some(z=>z[0]===short[0])||short[0].length>5||short[1].length>10)return false;
    cropAxis.set(key,short);return true;
   });
   const tick=j=>{const tx=xs[j];if(!tx)return null;
    if(useCropAxis){const q=cropAxis.get(tx), align=a===b?'middle':j===a?'start':j===b?'end':'middle', x=xAt(j);
     const node=svg('text',{x,y:mode==='both'?H-22:H-11,'text-anchor':align,'data-wb-crop-axis':q[0]});
     node.append(svg('tspan',{x,'data-profile-copy':mode==='en'?'en':'zh'},mode==='en'?q[1]:q[0]));if(mode==='both')node.append(svg('tspan',{x,dy:'1.12em','data-profile-copy':'en'},q[1]));return node;}
const dateTxt=compact&&/^\d{4}-\d\d-\d\d/.test(tx)?tx.slice(2,10):tx.length>14?tx.slice(0,10):tx;return svg('text',{x:xAt(j),y:H-11,'text-anchor':'middle'},category?String(j+1):quarterly?tx.slice(0,4):dateTxt);};
   if(compactScrwf){
    // Prefer the endpoints and a centered month only if the actual rendered labels leave a gap.
    const mid=(xAt(a)+xAt(b))/2;
    const inner=ji.filter(j=>j!==a&&j!==b).sort((j,k)=>Math.abs(xAt(j)-mid)-Math.abs(xAt(k)-mid));
    const placed=[];
    for(const j of [...new Set([a,b,...inner])]){
     if(placed.length===3)break;
     const label=tick(j);if(!label)continue;
     label.setAttribute('data-wb-scrwf-mobile-x-tick','');SVG.append(label);
     const {x,width}=label.getBBox();const end=x+width;
     if(placed.some(([lo,hi])=>x<hi+10&&end>lo-10))label.remove();
     else placed.push([x,end]);
    }
   }else ji.forEach(j=>{const label=tick(j);if(label)SVG.append(label);});
   if(category&&!useCropAxis)meta.append(' · ',t(['横轴以原分类顺序编号','Horizontal axis uses category order']));
   if(quarterly)meta.append(' · ',t(data[0].basis),...(plotted.some(r=>r.precisionWarning)?[' · ',t(['† 原同比待核','† Published rate differs; see note'])]:[]));
   const lines=new Map();
   for(const [seq,isRight] of [[plotted,false],[right,true]]) for(const r of seq){
    const k=sScope(r)+(isRight?'|right':''),j=(xi.get(idOf(r))??-1);if(!lines.has(k))lines.set(k,[]);
    lines.get(k).push({r,j,axis:isRight});
   }
   const gap=(left,right)=>{
    if(left.frequency!==right.frequency)return false;
    if(left.dataset===quarterlyID)return left.basis[0]===right.basis[0]&&+right.start.slice(0,4)===+left.start.slice(0,4)+1;
    if(left.frequency==='年')return +right.start===+left.start+1;
    if(left.frequency==='日')return datetime(right.start)-datetime(left.start)===864e5;
    if(left.frequency==='月'&&/^\d{4}-\d\d$/.test(left.start)&&/^\d{4}-\d\d$/.test(right.start)){const months=t=>+t.slice(0,4)*12+ +t.slice(5);return months(right.start)===months(left.start)+1;}
    return false;
   };
   const countAt=new Map(),totalBars=new Map(),dotAt=new Map();
   const mangoRanges=new Map();
   for(const r of plotted){if(r.dataset!=='farmchina-mango-origin-may-ranges'||r.state!=='interval')continue;const k=idOf(r);if(!mangoRanges.has(k))mangoRanges.set(k,[]);mangoRanges.get(k).push(r.id);}
   if(mangoRanges.size)meta.append(' · ',t(['同月不同品种区间并排显示','Cultivar ranges within the same month are shown side by side']));
   if(conf.plot==='bar'||conf.plot==='combo')for(const r of plotted)if(r.value!==null){const j=xi.get(idOf(r));totalBars.set(j,(totalBars.get(j)??0)+1);}
   [...lines].forEach(([k,ls])=>{
    const p=ls.sort((a,b)=>a.j-b.j), color=signatures[k]||COLORS[0];
    p.forEach(({r,j,axis},i)=>{
     const ar=axis?dr:dl,col=conf.plot==='bar'||(conf.plot==='combo'&&!axis);
     const y0=scale(0,ar),x1=xAt(j),yw=r.value===null?null:scale(r.value,ar);
     const old=p[i-1];
     if(old&&yw!==null&&old.r.value!==null&&!category&&(conf.plot==='line'||(conf.plot==='combo'&&axis))&&gap(old.r,r)){
      SVG.append(svg('path',{d:'M'+xAt(old.j)+' '+scale(old.r.value,ar)+'L'+x1+' '+yw,stroke:color,'stroke-width':2,fill:'none',class:'hn-wb-line',...(r.dataset===quarterlyID?{'pointer-events':'none'}:{})}));
     }
     const elem=svg('a',{href:r.url,target:'_blank',rel:'noopener noreferrer',tabindex:0,'data-wb-fact':r.id,'data-wb-raw':r.raw??'', 'aria-label':str(r.crop)+' '+str(r.region)+' '+r.period+' '+(r.dataset==='farmchina-banana-origin-history'&&r.metric==='monitor-origin-price'?(r.rawDisplay??r.raw??'…'):(r.raw??[r.low,r.high].join('–')))});
     if(yw!==null&&col){
      const n=countAt.get(j)??0,count=totalBars.get(j)??1;countAt.set(j,n+1);const bw=Math.min(12,Math.max(.85,band*.67/count));const jitter=(n-(count-1)/2)*(bw+Math.min(1,bw*.18));
      elem.append(svg('rect',{x:x1+jitter-bw/2,y:Math.min(y0,yw),height:Math.max(1,Math.abs(y0-yw)),width:bw,fill:color,opacity:.73}));
     } else if(yw!==null){
      const n=dotAt.get(j)??0;dotAt.set(j,n+1);const jitter=category&&n>0?((n%7)-3)*1.2:0;elem.append(svg('circle',{cx:x1+jitter,cy:yw,r:8,fill:'transparent'}),svg('circle',{cx:x1+jitter,cy:yw,r:4.6,fill:color,stroke:'#fff','stroke-width':1}));
     } else if(r.dataset==='farmchina-mango-origin-may-ranges'){
      const group=mangoRanges.get(idOf(r))||[r.id], step=Math.min(compact?32:38,band/(group.length+1));
      const xx=x1+(group.indexOf(r.id)-(group.length-1)/2)*step, yHigh=scale(r.high,ar), yLow=scale(r.low,ar), targetWidth=Math.min(28,step*.86);
      elem.append(svg('rect',{x:xx-targetWidth/2,y:yHigh-5,width:targetWidth,height:Math.abs(yLow-yHigh)+10,fill:'transparent','data-wb-interval-target':''}));
      elem.append(svg('line',{x1:xx,x2:xx,y1:yLow,y2:yHigh,stroke:color,'stroke-width':4,'stroke-linecap':'round'}));
      for(const y of [yHigh,yLow])elem.append(svg('line',{x1:xx-5,x2:xx+5,y1:y,y2:y,stroke:color,'stroke-width':2}));
     } else {
      elem.append(svg('line',{x1,x2:x1,y1:scale(r.low,ar),y2:scale(r.high,ar),stroke:color,'stroke-width':3}));
     }
     if(r.precisionWarning){elem.dataset.wbSourceDiscrepancy='published-not-recomputed';elem.append(svg('text',{x:x1+5,y:yw-6,'pointer-events':'none'},'†'));}
     for(const e of ['pointerenter','focus','touchstart'])elem.addEventListener(e,()=>show(r));
     elem.addEventListener('click',e=>{
      if(r.dataset===quarterlyID){
       // The inline SVG href is retained for accessibility and copying; Chromium does not reliably activate its external target.
       e.preventDefault();
       if(e.detail!==0&&(e.pointerType==='touch'||window.matchMedia('(pointer:coarse)').matches)){
        const now=Date.now();if(lastTap!==r.id||now-lastTapAt>3000){lastTap=r.id;lastTapAt=now;show(r);return;}
       }
       window.open(r.url,'_blank','noopener,noreferrer');return;
      }
      if(e.pointerType==='touch'||window.matchMedia('(pointer:coarse)').matches){const now=Date.now();if(lastTap!==r.id||now-lastTapAt>3000){e.preventDefault();lastTap=r.id;lastTapAt=now;show(r);}}
     });
     if(r.dataset===quarterlyID){
      // Keep the clicked mark through SVG focus/tooltip changes between physical mouse down and up.
      elem.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&e.isPrimary)elem.setPointerCapture(e.pointerId);});
      elem.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();window.open(r.url,'_blank','noopener,noreferrer');}});
     }
     SVG.append(elem);
    });
   });
   info.replaceChildren(t(['悬浮或触屏查看原值，点击去原页。图中各频率和单位按受控筛选。','Hover or tap for the original value and click through to the source. Frequency and unit follow the active filters.']));info.dataset.wbFact='';
   localize(frame);
  }
  SVG.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();(e.deltaY<0?zIn:zOut).click();}},{passive:false});
  lo.oninput=()=>{if(+hi.value<+lo.value)hi.value=lo.value;draw();};
  hi.oninput=()=>{if(+lo.value>+hi.value)lo.value=hi.value;draw();};
  zIn.onclick=()=>{const n=+hi.value-+lo.value;if(n>=2){const m=Math.max(1,Math.floor(n/4));lo.value=String(+lo.value+m);hi.value=String(+hi.value-m);}draw();};
  zOut.onclick=()=>{const k=Math.max(2,Math.ceil((+hi.value-+lo.value)/2));lo.value=String(Math.max(0,+lo.value-k));hi.value=String(Math.min(stop,+hi.value+k));draw();};
  zReset.onclick=()=>{lo.value='0';hi.value=String(stop);draw();};
  return {frame,setup,pin,refresh:()=>{drawLeg();draw();}};
 }
 const current=createChart();
 const heads=[['时期','Period'],['作物','Crop'],['地区','Region'],['指标','Measure'],['原值','Original value'],['单位','Unit'],['原期频率','Frequency'],['原出版方／档','Source'],['状态与口径','Status and definition']];
 const table=E('table',{},[E('thead',{},E('tr',{},heads.map(x=>E('th',{scope:'col'},t(x)))))]);
 const tBody=E('tbody');table.append(tBody);
 let tableRows=[], tablePage=0;
 const prev=E('button',{type:'button','data-wb-page':'prev'},t(['上一页','Previous']));
 const next=E('button',{type:'button','data-wb-page':'next'},t(['下一页','Next']));
 const exportCsv=E('button',{type:'button','data-wb-export':'csv'},t(['导出筛选后的原值CSV','Export selected originals (CSV)']));
 const status=E('output',{'aria-live':'polite'});
 function showTable(){
  const pages=Math.max(1,Math.ceil(tableRows.length/35));tablePage=Math.min(tablePage,pages-1);
  status.textContent=(tablePage+1)+' / '+pages;prev.disabled=!tablePage;next.disabled=tablePage+1>=pages;
  tBody.replaceChildren(...tableRows.slice(tablePage*35,(tablePage+1)*35).map(r=>E('tr',{'data-wb-table-fact':r.id,'data-wb-state':r.state},[
   E('td',{},N(r.period||r.periodAsPrinted)),E('td',{},t(r.crop)),E('td',{},t(r.region)),E('td',{},t(r.label)),
   E('td',{},r.state==='interval'?[A(r.low,r.url),'–',A(r.high,r.url)]:[A(r.rawDisplay??r.raw??'…',r.url)]),
   E('td',{},t(r.originalUnitLabel||r.unitLabel)),E('td',{},N(r.frequency)),E('td',{},t(r.source)),E('td',{},[r.state==='blank'?(r.dataset===quarterlyID?t(['原表空白','Blank in the report']):t(['原报空或不可作报价','Source gap or not a quote'])):t(r.basis),...(r.grade?[' · ',gradeDisplay(r)]:[]),...(r.precisionWarning?[' · ',t(['† 原同比待核','† Check reported rate'])]:[])])
  ])));localize(main);
 }
 next.onclick=()=>{tablePage++;showTable();};prev.onclick=()=>{tablePage--;showTable();};
 exportCsv.onclick=()=>{
  const cols=['dataset','crop','region','level','start','end','periodAsPrinted','frequency','metric','basis','raw','low','high','unit','state','grade','marketLayer','published','publishedAux','observedWindow','url','release','source'];
  if(opts.dataset===quarterlyID)cols.push('originalUnit','plotRaw','sourceStatus','precisionWarning');
  const txt=cols.join(',')+'\r\n'+tableRows.map(r=>cols.map(k=>'"'+String(Array.isArray(r[k])?r[k][0]:r[k]??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  const u=URL.createObjectURL(new Blob(['\uFEFF',txt],{type:'text/csv;charset=utf-8;'}));const a=E('a',{href:u,download:'Hainan_original_data.csv'});a.click();setTimeout(()=>URL.revokeObjectURL(u),600);
 };
 const tbodyDetails=E('details',{},[E('summary',{},t(['查看筛选后的原数表与下载','Open filtered originals and download'])),E('div',{class:'hn-wb-pager'},[prev,status,next,exportCsv]),E('div',{class:'hn-wb-scroll',tabindex:'0',role:'region','aria-label':'筛选后原表 / Filtered originals'},table)]);
 function getSecond(a){return legalSecond(a).find(x=>x.k===opts.second)?.rs??[];}
 let priceWaitId=0;
 const needsPrice=()=>['market','drc'].includes(opts.dataset)&&!window.hnPriceSourceReady();
 function priceNotice(error){
  const msg=error?['价格原表未载入。','Price records could not be loaded.']:['正在读取价格原表…','Loading original price records…'];
  capacity.replaceChildren(t(msg));if(error){const b=E('button',{type:'button','data-wb-retry-prices':''},t(['重试','Retry']));b.onclick=refresh;capacity.append(' ',b);}
  fields.dataset.value=opts.dataset;current.frame.hidden=true;tbodyDetails.hidden=true;cropDetails.hidden=true;calendar.hidden=true;
  Object.entries(fields).forEach(([k,f])=>{if(k!=='dataset')f.disabled=true;});
  capacity.dataset.priceLoad=error?'failed':'loading';capacity.setAttribute('aria-busy',String(!error));localize(capacity);
 }
 function refresh(){
  const activeRequest=++priceWaitId;
  if(needsPrice()){priceNotice(false);window.hnEnsurePriceSource().then(()=>{if(activeRequest===priceWaitId)refresh();},()=>{if(activeRequest===priceWaitId)priceNotice(true);});return;}
  if(capacity.dataset.priceLoad){delete capacity.dataset.priceLoad;capacity.removeAttribute('aria-busy');current.frame.hidden=false;tbodyDetails.hidden=false;cropDetails.hidden=false;calendar.hidden=false;Object.values(fields).forEach(f=>{f.disabled=false});}
  fieldBox.closest('#hn-wb-custom-stage')?.toggleAttribute('data-h5107-company-filters',(opts.dataset==='company-historical-tapping-reports'||opts.dataset==='company-headquarters-rubber-2025-disclosure'));lower.value=opts.dateMin||'';upper.value=opts.dateMax||'';cascade();const primary=availablePrimary(), secondary=getSecond(primary);const vis=primary.filter(numeric);const thresholds=primary.filter(r=>r.state==='threshold').length;
  tableRows=[...primary,...secondary].sort((a,b)=>a.period.localeCompare(b.period)||a.region[0].localeCompare(b.region[0]));tablePage=0;showTable();
  current.setup(primary,secondary,opts);
  capacity.replaceChildren(N(primary.length),' ',t(['符合筛选的原始槽位','source cells in this selection']),' · ',N(vis.length),' ',t(['可显示数值或区间','numeric values or ranges']),' · ',N(primary.length-vis.length-thresholds),' ',t(['原未列或非报价','source gaps or non-quote slots']),...(thresholds?[' · ',N(thresholds),' ',t(['原文阈值仅列在表','source thresholds retained in the table only'])]:[]),...(opts.plot==='combo'&&!secondary.length?[' · ',t(['第二轴需同作物地区、同频率和同来源，且至少两期可对齐。','The second axis requires the same crop, region, frequency and source in at least two matching periods.'])]:[]));
  localize(main);
 }
 current.pin.onclick=()=>{
  const a=availablePrimary();if(!a.length)return;
  const b=getSecond(a),p=createChart(true),id=++extraSerial;
  p.frame.id='hn-wb-pinned-'+id;charts.append(p.frame);snapshots.push([id,p]);p.setup([...a],[...b],{...opts});
  p.pin.onclick=()=>{p.frame.remove();snapshots=snapshots.filter(x=>x[0]!==id);};localize(main);
 };
 const resetDependent=(k)=>{
  if(k==='dataset')opts={...opts,crop:'*',cropMulti:[],geo:'*',year:'*',level:'*',dateMin:'',dateMax:'',metric:'',source:'*',basis:'*',unit:'',grade:'*',frequency:'*',second:'*'};
  else if(k==='crop'){opts.cropMulti=[];opts.second='*';}
  else if(['geo','year','metric','source','basis','unit','grade','frequency','plot','axis'].includes(k))opts.second='*';
 };
 for(const [k] of constructs)fields[k].onchange=()=>{if(suppress)return;opts[k]=fields[k].value;resetDependent(k);refresh();};
 for(const [id,label,how] of PRESETS){
  if(hasNativeLink(how)){const a=E('a',{href:how,class:'link-main','data-wb-preset':id},t(label));a.addEventListener('click',()=>chooseFront('native'));presets.append(a);continue;}
  if(!model.types.some(x=>x.id===how.dataset))continue;
  const b=E('button',{type:'button','data-wb-preset':id},t(label));
  b.onclick=()=>{opts={...opts,crop:'*',cropMulti:[],geo:'*',year:'*',level:'*',dateMin:'',dateMax:'',metric:'',source:'*',basis:'*',unit:'',grade:'*',frequency:'*',plot:'line',axis:how.mode||'time',second:'*',...how};refresh();};presets.append(b);
 }
 dashboard.addEventListener('click',ev=>{const external=ev.target.closest?.('[data-h5129-open-workbench]');if(!external)return;
  const grain=external.dataset.h5129OpenWorkbench;if(!quarterlyBasis[grain])return;
  chooseFront('custom');
  opts={...opts,dataset:quarterlyID,crop:'*',cropMulti:[],geo:'*',year:'*',level:'*',dateMin:'',dateMax:'',metric:'harvest',source:'*',basis:quarterlyBasis[grain][0],unit:'万亩',grade:'*',frequency:'*',plot:'line',axis:'time',second:'*'};refresh();
 });
 function hasNativeLink(how){return typeof how==='string';}
 const catalog=E('ul',{class:'hn-wb-source-list'},model.types.map(ds=>E('li',{},[t(ds.label),' · ',N(ds.count),' ',t(['可筛原槽','queryable source cells']),...(ds.dedupExact?[' · ',N(ds.dedupExact),' ',t(['完全同源重复项不作新事实','identical occurrences excluded from duplicate counts'])]:[])])));
 lower.onchange=()=>{opts.dateMin=lower.value; if(opts.dateMax&&opts.dateMin>opts.dateMax)opts.dateMax=opts.dateMin;refresh();};
 upper.onchange=()=>{opts.dateMax=upper.value; if(opts.dateMin&&opts.dateMin>opts.dateMax)opts.dateMin=opts.dateMax;refresh();};
 let oldAnchors=[];const scanAnchors=()=>[...dashboard.querySelectorAll('section[id]')].filter(e=>e.id==='tenyear'||!e.closest('#hn-data-workbench')).flatMap(e=>{
  if(e.id==='tenyear')return [[e.id,['十年多作物比较','Ten-year crop comparison']]];
  const h=e.querySelector(':scope>h2,:scope>h3,:scope>div>h3'); if(!h||!e.id)return [];
  const zh=h.querySelector('[data-profile-copy="zh"]')?.textContent?.trim()||h.textContent?.trim(),en=h.querySelector('[data-profile-copy="en"]')?.textContent?.trim()||zh;
  return zh?[[e.id,[zh,en]]]:[];
 });
 const legacyCatalog=E('select',{id:'hn-wb-original-preset','aria-label':'全部原预置图表 / All original chart presets'});
 const showOld=E('button',{id:'hn-wb-open-original',type:'button'},t(['打开原预置','Open preset']));showOld.onclick=()=>{if(legacyCatalog.value)location.hash=legacyCatalog.value;};
 const updateLegacy=()=>{const current=legacyCatalog.value;legacyCatalog.replaceChildren(...oldAnchors.map(([id,l])=>E('option',{value:id},str(l))));if(oldAnchors.some(([x])=>x===current))legacyCatalog.value=current;else if(oldAnchors.some(([x])=>x==='tenyear'))legacyCatalog.value='tenyear';};
 const syncLegacy=()=>{oldAnchors=scanAnchors();updateLegacy();};syncLegacy();
 const keep=E('div',{class:'hn-wb-filter hn-wb-legacy'},[E('label',{for:legacyCatalog.id},[t(['全部原预置和原表','All original presets and tables']),legacyCatalog]),showOld]);
 const marketBoundary=E('p',{class:'hn-wb-rule'},[t(['万宁年度市场销售口径','Wanning annual market-sales scope']),': ',E('a',{href:'https://www.chinaqw.com/qx/2017/02-13/126077.shtml#:~:text=槟榔鲜果销售综合平均价格为8.13元/斤',rel:'noopener noreferrer',target:'_blank'},t(['鲜果、干果及子类原报','Reported fresh/dry fruit and grades'])),' · ',t(['保原销售综合均价，不用金额除销量替换。市场交易含市外货源，非本地一产。干果总项和白果、黑果分开，不合计；日收购价另筛。','Retain reported mean prices without replacing them with revenue divided by volume. Transactions include supplies from outside Wanning and do not measure local output. Dry total and white/black grades are not additive; daily purchases stay separate.'])]);
 const audit=E('details',{},[E('summary',{},t(['现有资产与适配清单','Asset inventory and adapter coverage'])),E('ul',{class:'hn-wb-source-list'},(model.inventory??[]).map(r=>E('li',{},[N(r.file),' · ',t(r.family),' · ',t(r.state)])))]);
 help.append(E('p',{class:'hn-wb-rule'},t(['三亚为五个农贸市场的零售监测，采价日期、发布时间、网页元日期分别保留。三果年鉴区分新增、等值、相容舍入和异版；旧值原样。','Sanya quotes are retail observations at five markets. Observation dates, publication times and page metadata stay separate. Fruit yearbook facts retain equal, rounded and different source editions without replacing the old data.'])),marketBoundary,catalog,audit,links([['#hn-data-workbench','回到工作台','Return to the workbench'],['#sources','查看网站已有来源总录','View the existing website source register']]));
 customStage.append(E('p',{class:'hn-wb-rule hn-wb-custom-intro'},t(['选定作物、来源、时期和图型后，可固定多张图比较。','Choose filters and chart type, then pin more than one comparison.'])),presets,keep,fieldBox,cropDetails,calendar,legendInfo,capacity,current.frame,tbodyDetails,cWrap);
 main.append(methodTabs,nativeStage,customStage,links([['#hn-workbench-methods','数据、口径与来源界面','Datasets, definitions and sources'],['#tenyear','所有原预置图保留：打开多作物图','Original presets remain: open the crop comparison']]));
 dashboard.prepend(main);refresh();chooseFront('native');
 function paintCustomLocale(){
  customLocaleDirty=false;suppress=true;
  try{
   updateLegacy();if(needsPrice()){priceNotice(capacity.dataset.priceLoad==='failed');}else{cascade();showTable();current.refresh();}snapshots.forEach(([,p])=>p.refresh());
  }finally{suppress=false;}
 }
 watchLanguage(nextMode=>{
  if(mode===nextMode)return;
  mode=nextMode;
  if(customStage.hidden){
   // Localize native links now; number formatting for the hidden custom charts is only needed when reopened.
   customLocaleDirty=true;localize(main);
  }else{paintCustomLocale();}
  localize(help);
 });
 return {chooseFront,syncLegacy};
}
