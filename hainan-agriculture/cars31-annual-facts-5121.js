/* Six cited report facts, independently expressed. No monthly tables or datasets. */
export const carsAnnual=[{"as_printed":"52.35","unit":"万亩","metric":"reported_annual_cultivation_area","href":"https://www.cars31.cn/contents/9/1629.html"},{"as_printed":"50.26","unit":"万亩","metric":"reported_annual_harvest_area","href":"https://www.cars31.cn/contents/9/1629.html"},{"as_printed":"128.57","unit":"万吨","metric":"reported_annual_output","href":"https://www.cars31.cn/contents/9/1629.html"},{"as_printed":"33.43","unit":"亿元","metric":"reported_annual_output_value","href":"https://www.cars31.cn/contents/9/1629.html"},{"as_printed":"2.6","unit":"元/公斤","metric":"mean_production_area_purchase_price_monitored","href":"https://www.cars31.cn/contents/9/1629.html"},{"as_printed":"6.9","unit":"亿元","metric":"reported_year_on_year_output_value_change","href":"https://www.cars31.cn/contents/9/1629.html"}];
const annualId='cars31-hainan-annual-banana-monitor', aPanel='h5121-banana-cars31-annual', sourceID='h5121-banana-cars31-annual-sources';
const region=['海南省','Hainan'];
const api=['国家香蕉（芒果）产业技术体系 · 产业经济岗位 王芳','National Banana (Mango) Industry Technology System · Fang Wang'];
const annualScope=['产业监测报告值。种植面积未明为年末，项目监测点均价也不等于全省到账。年鉴与原35亿元媒体报道原样保留；以下不纳入同口径产值排名。','Figures from the industry monitoring report. Planting area is not defined as year-end area; the monitored mean is not province-wide receipts. The yearbook figures and the earlier media report are retained separately. These figures do not enter comparable output-value rankings.'];
const metrics=[
 [['报告种植面积','Reported planted area'],['万亩','10,000 mu'],'planting-area','种植面积约为',true],
 [['报告收获面积','Reported harvested area'],['万亩','10,000 mu'],'harvest-area','收获面积约为',true],
 [['报告总产量','Reported annual output'],['万吨','10,000 t'],'annual-output','年产量约为',true],
 [['报告产值','Reported output value'],['亿元','100 million CNY'],'output-value','产值',false],
 [['监测点产地收购均价','Mean purchase price at monitored locations'],['元/公斤','CNY/kg'],'site-origin-price','产地综合平均价格为',false],
 [['原报告产值同比增加额','Reported annual change in output value'],['亿元','100 million CNY'],'value-change','产值增加',false]
];
const deep=(u,s)=>u+'#:~:text='+encodeURIComponent(s);
const annualURL=(r,i)=>deep(r.href,metrics[i][3]);
export const cars5121Coverage=[{file:'hainan-agriculture/cars31-annual-facts-5121.js',family:['海南香蕉产业年度报告','Hainan annual banana industry report'],state:['报告事实六项独立列示；原年鉴和媒体口径全部保留。','Six cited facts shown separately. The yearbook and earlier media account are retained unchanged.'],url:carsAnnual[0].href}];
export function cars5121Facts(){
 const a=carsAnnual.map((r,i)=>{
  const [labels,units,key,,approx]=metrics[i]; return [annualId,{
   id:'cars31-annual-2021-'+key,crop:'香蕉',region,level:'省级监测',start:'2021',printedPeriod:'2021',frequency:'年',grade:'产业监测原报告',metric:'cars31-'+key,labelOverride:labels,raw:r.as_printed,unit:r.unit,unitLabel:units,source:api,url:annualURL(r,i),published:'2022-07-11',scope:['年度产业监测报告，非同口径排名','Annual industry monitoring, excluded from comparable rankings'],
   status:approx?['原报告约数','Approximate in the source']:['原报告数值','Value as reported']
  }];
 });
 return a;
}
export function mountCars5121({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const bi=(z,e)=>E('span',{},lang(z,e));
 const ext=(u,z,e)=>E('a',{href:u,target:'_blank',rel:'noopener noreferrer'},bi(z,e));
 const note=(z,e)=>E('small',{class:'hn-subnotes'},bi(z,e));
 const unit=(u)=>u[0]===u[1]?E('span',{},u[0]):bi(...u);
 const ann=agTab('海南香蕉产业监测：2021年度','Hainan banana industry monitoring: annual report',aPanel,...annualScope);
 ann.append(E('p',{class:'hn-subnotes'},[
  E('time',{datetime:'2022-07-11',class:'hn-sole-value'},'2022-07-11'),' ',ext(carsAnnual[0].href,'正式原报告（王芳）','Original report (Fang Wang)')
 ]));
 ann.append(sourceTable([['指标','Indicator'],['原报告数值及单位','Reported value and unit'],['说明','Note']],carsAnnual.map((r,i)=>{
  const [labs,un,,,approx]=metrics[i]; const n=i===3?['核算公式、底表及估值边界未报告。','Calculation, underlying table and valuation boundary not disclosed.']:
   i===4?['项目监测点实地调查；非统货官方全年实付。','Survey at project monitoring locations; not the official annual paid price for all grades.']:
   i===5?['比上年原报告增加额；不从差值生成上年观测。','Increase from previous year as reported; not used to create a prior-year point.']:
   i===0?['报告措辞为种植面积，未明确年末。','Report says planted area, without defining it as year-end.']:
   ['原报告注明约数。','Approximate in the report.'];
  return E('tr',{'data-h5121-annual-metric':r.metric},[
   E('th',{scope:'row'},bi(...labs)),E('td',{},[...(approx?[bi('约','approx. '),' ']:[]),valLink(annualURL(r,i),r.as_printed),' ',unit(un)]),E('td',{},bi(...n))
  ]);
 })));
 ann.append(links([['#h57-selection','查看原经济口径对照','View the existing value comparison'],['#'+sourceID,'年鉴、媒体与监测口径','Yearbook, media and monitoring sources'],['#hn-data-workbench','图表工作台','Chart workbench']]));
 hosts.get('economy').append(ann);
 const rgp=E('section',{class:'hn-plate',id:sourceID},[heading('h3','香蕉产业年度报告与官方年鉴：来源','Banana industry annual report and statistical yearbook'),label(...annualScope,'hn-subnotes')]);
 const cross=[
  ['https://www.hainan.gov.cn/hainan/tjnj/202609/c73b5a05802546e2b465bd9b9bba0205/files/91b4a76dd482407f94d54ca77eee68bb.pdf#page=290','海南统计年鉴表12-12：年度香蕉原表','Hainan Statistical Yearbook, original banana table 12-12'],
  ['https://www.hainan.gov.cn/hainan/tjgb/202202/776eb030f7534176b359c34c9af5c21c/files/1e4748ff71394ea490c116f0d339e5ae.pdf#page=9','海南统计月报：全年原表','Hainan Statistical Bulletin, original annual figures'],
  ['https://www.nfncb.cn/xjt/35523.html#:~:text=35%E4%BA%BF%E5%85%83','早前媒体摘报 35 亿元','Earlier media account (value in original report)']
 ];
 rgp.append(links(cross.map(x=>[...x,{target:'_blank',rel:'noopener noreferrer'}])),links([['#'+aPanel,'查看海南年度监测','Hainan annual report facts']])); methods.append(rgp);
}
