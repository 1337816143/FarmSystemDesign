/* Selected observations and quoted quantities, written from institution sources. No contact, coordinates, or linked raw data. */
const china='https://www.chinaflux.org/gczd/index.aspx?nodeid=1184';
const chinaAlt='https://www.chinaflux.org/general/index.aspx?nodeid=441';
const guide='https://www.chinaflux.org/upload/fckeditor/2015717103034055585.pdf#page=30';
const upei='https://projects.upei.ca/testforneal/files/2023/12/2022-Hainan-Report-Chapter-8.pdf';
const fragment=(url,quote)=>url+'#:~:text='+encodeURIComponent(quote);
const institution=['中国通量观测研究联盟 · 儋州站中文站介','ChinaFLUX · Danzhou station profile'];
const chapter=['刘海清 · 爱德华王子岛大学岛屿研究所出版章','Haiqing Liu · University of Prince Edward Island chapter'];
const stationId='h5127-danzhou-canopy', plantId='h5127-coconut-planting', priceId='h5127-coconut-origin-prices';
const sourceId='h5127-field-source-context';
const statKey='danzhou-chinaflux-station-observations',plantKey='jinjiling-coconut-planting-report',priceKey='upei-coconut-origin-reported-ranges';
const based={
 station:['同站两座不同龄组观测小区，不是全省龄级、商业胶园或开割验证。','Two observation plots at one station; not provincial age statistics, commercial farms or a record of tapping.'],
 company:['红明片区包含在金鸡岭分公司原报新植面积内，不相加。个案不说明现存树龄、挂果或产值。','Hongming is part of the branch total, not additional. This case does not establish current tree age, fruiting or output value.'],
 price:['作者未报价格观测年、成交样本及数量权重。只列田头范围，与零售、货态混价、年度序列和一产估值分开。','Observation year, transaction sample and volume weights are not reported. These farm-gate ranges are not retail prices, an annual series or a basis for valuing production.']
};
const stationRows=[
 {id:'tower-a',name:['塔 A · 原报成龄林','Tower A · adult stand (source label)'],plant:'2001',canopy:'14.0',plantURL:fragment(china,'塔A为成龄橡胶林（2001年种植）'),canopyURL:fragment(china,'平均高度14.0')},
 {id:'tower-b',name:['塔 B · 原报幼龄林','Tower B · young stand (source label)'],plant:'2008',canopy:'9.0',plantURL:fragment(china,'塔B为幼龄橡胶林（2008年种植）'),canopyURL:fragment(china,'平均高度9.0')}
];
const plantRows=[
 {id:'jinjiling',name:['金鸡岭分公司原报新植','Jinjiling Branch, reported new planting'],area:'1133'},
 {id:'hongming',name:['其中：红明片区','Of which: Hongming area'],area:'143'}
];
const priceRows=[
 {id:'tall',name:['本地高种鲜椰','Local tall fresh coconut'],low:'3',high:'5',approx:true},
 {id:'dwarf',name:['矮种鲜椰','Dwarf fresh coconut'],low:'5',high:'6',approx:false}
];
export const field5127Coverage=[
 {file:'hainan-agriculture/field-observations-coconut-context-5127.js',family:['儋州胶林实地观测与椰子历史报告','Danzhou rubber field observations and historical coconut report'],state:['三种不同数据集：同站定植和冠高、企业地方种植及原报无年田头区间。','Three separate datasets: station establishment and canopy, local company planting, and undated farm-gate ranges.'],scope:based.station,href:china}
];
export function field5127Facts(){
 const st=stationRows.flatMap(r=>[
  [statKey,{id:'field5127-'+r.id+'-planted-year',crop:'橡胶',region:r.name,level:'站点样地',start:r.plant,printedPeriod:r.plant,frequency:'个案',metric:'field5127-rubber-planted-year',labelOverride:['定植年','Planting year'],raw:r.plant,unit:'年号',unitLabel:['年份','calendar year'],source:institution,url:r.plantURL,basis:['站介原定植年','Reported planting year from station profile'],scope:based.station}],
  [statKey,{id:'field5127-'+r.id+'-canopy',crop:'橡胶',region:r.name,level:'站点样地',start:'2014',printedPeriod:'2014年底',frequency:'单期站点观察',metric:'field5127-rubber-canopy',labelOverride:['林冠平均高度','Mean canopy height'],raw:r.canopy,unit:'米',unitLabel:['米','m'],source:institution,url:r.canopyURL,basis:['同站2014年底观测','End-2014 observations at one station'],scope:based.station}]
 ]);
 const pl=plantRows.map((r,i)=>[plantKey,{id:'field5127-'+r.id+'-area',crop:'椰子',region:r.name,level:'公司地方个案',start:'2019',printedPeriod:'2019',frequency:'个案',metric:i?'field5127-coconut-plant-part':'field5127-coconut-plant-whole',labelOverride:i?['分公司总量中的红明子项','Hongming subset of the branch area']:['分公司报告的定植面积','Reported area planted by branch'],raw:r.area,unit:'亩',unitLabel:['亩','mu'],source:chapter,url:upei+'#page=8',basis:based.company,published:'2023-04'}]);
 const pr=priceRows.map(r=>[priceKey,{id:'field5127-fresh-'+r.id, crop:'椰子',region:['海南 · 作者报道','Hainan · chapter account'],level:'作者报道',printedPeriod:'观测年未报／Observation year not stated',frequency:'观察期未报',metric:'field5127-origin-'+r.id,labelOverride:r.name,low:r.low,high:r.high,unit:'元/个',unitLabel:['元/个','CNY/nut'],source:chapter,url:upei+'#page=6',basis:based.price,published:'2023-04',note:r.approx?'原文约数／Approximate in source':''}]);
 return [...st,...pl,...pr];
}
export function mountField5127({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
 const B=(z,e)=>z===e?E('span',{},z):E('span',{},lang(z,e));
 const s=(v)=>E('span',{class:'hn-sole-value'},v);
 const unit=(u,z,e)=>[valLink(u[0],u[1]),' ',B(z,e)];
 const row=(a,h,n)=>E('tr',{'data-h5127-item':a},[E('th',{scope:'row'},h),...(n.map(c=>E('td',{},c)))]);
 const table=(id,c,headers,rows)=>E('div',{class:'h5127-over',tabindex:'0',role:'region','aria-label':c.join(' / '),'data-h5127-table':id},E('table',{},[
   E('caption',{},B(...c)),
   E('thead',{},E('tr',{},headers.map(v=>E('th',{scope:'col'},B(...v))))),
   E('tbody',{},rows)
 ]));
 const ext=(u,z,e)=>[u,z,e,{target:'_blank',rel:'noopener noreferrer'}];
 const jump=(id,z,e)=>links([['#'+id,z,e]]);
 const card1=agTab('儋州胶林通量站的树龄观察','Rubber stand observations at the Danzhou flux station',stationId,
  '同一观测站两座塔，各自报告定植年和同一时点的实地平均冠高。原“成龄／幼龄”是站介当时的分组。','The two towers have separately reported planting years and recorded mean canopy heights from the same period. Adult and young are the source’s historical stand labels.');
 const table1=table('canopies',['同站两片橡胶观测林','Two rubber stands at one station'],[['观测样地','Observation plot'],['定植年','Planting year'],['年底平均冠高','Mean canopy height at year-end']],stationRows.map(r=>row(r.id,B(...r.name),[[valLink(r.plantURL,r.plant)],unit([r.canopyURL,r.canopy],'米','m')])));
 card1.append(E('p',{class:'hn-subnotes','data-h5127-date':'canopy'},[B('冠高观测：','Canopy observed: '),E('time',{datetime:'2014',class:'hn-sole-value'},'2014'),B(' 年底',' year-end')]),table1,label(...based.station,'hn-subnotes'),jump(sourceId+'-flux','查看观测原页','Station sources'));
 const card2=agTab('金鸡岭分公司椰子新植记录','Coconut planting reported for Jinjiling Branch',plantId,...based.company);
 card2.append(E('p',{class:'hn-subnotes','data-h5127-date':'plant'},[B('定植年：','Planting year: '),E('time',{datetime:'2019',class:'hn-sole-value'},'2019')]),
  table('company',['一个分公司与其包含的片区','One branch and an area within it'],[['原报告范围','Reported scope'],['新植面积','New planting area']],plantRows.map(r=>row(r.id,B(...r.name),[unit([upei+'#page=8',Number(r.area).toLocaleString('en-US')],'亩','mu')]))),
  jump(sourceId+'-plant','查看新植原页','Planting source'));
 const card3=agTab('鲜椰田头价格：未报告观测年份','Fresh coconut farm-gate ranges: observation year not stated',priceId,...based.price);
 card3.append(table('price',['两类鲜椰的原报田头区间','Reported farm-gate ranges for two fresh coconut types'],[['鲜椰类别','Fresh coconut type'],['原报田头价','Reported farm-gate price']],
  priceRows.map(r=>row(r.id,B(...r.name),[[(r.approx?B('约 ','Approx. '):null),...unit([upei+'#page=6',r.low+'–'+r.high],'元/个','CNY/nut')]]))),
  jump(sourceId+'-price','查看田头价原页','Farm-gate price source'));
 hosts.get('stage').append(card1,card2);hosts.get('market').append(card3);
 methods.append(E('section',{class:'hn-plate',id:sourceId},[
  heading('h3','儋州观测与椰子历史资料：原页和比较边界','Danzhou and coconut records: original pages and comparison limits'),
  E('div',{id:sourceId+'-flux'},[heading('h4','中国通量观测研究联盟儋州站','ChinaFLUX Danzhou station'),
   label('来源为中文台站概况，不是经营记录。站点简介和指南是同一站的资料。这里没有引入坐标、通量数据集或开割和产量推断。','The Chinese station profile is not a farm record. Both links describe the same station. No coordinates, flux dataset, or inference on tapping and production is reproduced.','hn-subnotes'),
   links([ext(china,'中文站点原介绍','Original Chinese station profile'),ext(chinaAlt,'同站中文备用页','Alternate official Chinese station page'),ext(guide,'官方站点指南 · 原版儋州页','Station guide · original Danzhou page')]),
   jump(stationId,'返回站点表','Back to the station table')]),
  E('div',{id:sourceId+'-plant'},[heading('h4','原报告公司个案','Company case in the source chapter'),links([ext(upei+'#page=8','岛屿研究所出版章 · 公司定植原段','UPEI publication · original company planting passage')]),label(...based.company,'hn-subnotes'),jump(plantId,'返回公司表','Back to the company table')]),
  E('div',{id:sourceId+'-price'},[heading('h4','书章田头报价背景','Farm-gate price background in the source chapter'),links([ext(upei+'#page=6','岛屿研究所出版章 · 田头价原段','UPEI publication · original farm-gate price passage')]),label(...based.price,'hn-subnotes'),jump(priceId,'返回田头价表','Back to the farm-gate price table')]),
  label('外部源可能暂时无法打开；链接保留原页，不将转述另记为一种观测。','Some external links may be temporarily unavailable. A linked copy is not an additional observation.','hn-subnotes')
 ]));
 document.head.append(E('style',{'data-h5127-style':'source-card-and-longgun-column'},`
 .h5127-over{overflow-x:auto;max-width:100%;margin:.35rem 0;min-width:0}.h5127-over table{width:100%;border-collapse:separate;border-spacing:0;margin:0;line-height:1.42}
 .h5127-over caption{text-align:start;font-weight:700;color:#245039;margin:.12rem 0 .42rem}
 .h5127-over td,.h5127-over th{padding:.44rem .58rem;vertical-align:middle;text-align:start;overflow-wrap:normal}
 .h5127-over thead th{background:#edf4ee;color:#1d4734}.h5127-over td{text-align:end}.h5127-over td a{display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums}
 .h5127-over:focus-visible,.h5127-over a:focus-visible{outline:2px solid #28784f;outline-offset:1px}
 [data-h5127-date]{margin:.33rem 0 .55rem}[data-h5127-date] time{margin:0 .18rem;font-variant-numeric:tabular-nums}
 @media(max-width:600px){.h5127-over table{font-size:.84rem}.h5127-over th,.h5127-over td{padding:.34rem .31rem}.h5127-over th span{overflow-wrap:anywhere}}
 @media(min-width:850px){
  #h5126-local-operating-cases [data-h5126-table="longgun"] table{table-layout:fixed}
  #h5126-local-operating-cases [data-h5126-table="longgun"] tr th:first-child{width:auto}
  #h5126-local-operating-cases [data-h5126-table="longgun"] thead tr th:nth-child(1){width:12%}
  #h5126-local-operating-cases [data-h5126-table="longgun"] thead tr th:nth-child(2){width:61%}
  #h5126-local-operating-cases [data-h5126-table="longgun"] thead tr th:nth-child(3){width:27%}
 }
 `));
}
