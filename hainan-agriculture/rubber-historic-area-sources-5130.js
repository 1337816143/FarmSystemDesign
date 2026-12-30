/* Selected public area facts only. No tables or graphics copied from the source reports. */
const src={
 study:{title:['中国橡胶工业协会 · 何晓伟行业报告','China Rubber Industry Association · industry report by He Xiaowei'],release:'2015-02-05',base:'https://www.cria.org.cn/a/1766261824054935553',anchor:'海南天然橡胶农场种植、开割和产量情况'},
 reprint:{title:['中国橡胶工业协会转《海南日报》','Hainan Daily, reprinted by China Rubber Industry Association'],release:'2013-07-17',base:'https://www.cria.org.cn/a/1766263586904129538',anchor:'全省民营橡胶种植面积达403万亩'},
 e20:{title:['海南省发改委 · 2020年执行情况','Hainan Development and Reform Commission · 2020 implementation'],release:'2021-04-21',base:'https://plan.hainan.gov.cn/sfgw/gmjjshfzjh/202104/7a52e97288da434cb42124e893d1035c.shtml',anchor:'老残、低产胶园'},
 e25:{title:['海南省发改委 · 2025年执行情况','Hainan Development and Reform Commission · 2025 implementation'],release:'2026-02-03',base:'https://plan.hainan.gov.cn/sfgw/gmjjshfzjh/202602/51e59ed5ff004f4db369aae9b50a371d.shtml',anchor:'垦地融合发展胶园林下经济'}
};
const by={
 state:['国营','State farms'], private:['民营','Private farms'], total:['合计','Total'],
 provprivate:['海南民营','Private farms in Hainan'], baisha:['白沙县（所有制未说明）','Baisha County (ownership unspecified)']
};
const CROP=['天然橡胶','Natural rubber'], UNIT=['万亩','10,000 mu'];
const pl=['报告种植面积','Planted area as reported'], tap=['报告开割面积','Tapping area as reported'];
const datasets={ industry:'historic-rubber-industry-tapping-area-2013-14', execution:'provincial-rubber-garden-implementation' };
const areaRows=[["2013","state","381.3","301.0","study"],["2013","private","354.3","230.0","study"],["2013","total","735.6","531.0","study"],["2014","state","381.3","301.0","study"],["2014","private","378.7","230.0","study"],["2014","total","760.0","531.0","study"],["2012","provprivate","403","264.4","reprint"],["2012","baisha","41","26","reprint"]];
const eRows=[["2020","old","1.5","e20"],["2025","understory","4","e25"]];
const action={
 old:[['老残、低产胶园改造','Renovation of aging or low-yield rubber plantations'],['执行报告所列改造面积；不等于新定植或验收面积，未列树龄。','The implementation report gives area renovated, not new planting, certified completion or a stand age.']],
 understory:[['垦地融合发展胶园林下经济','Understorey development through reclamation–local cooperation'],['执行报告所列工作面积；不是当年新植、全省林下经济总面积或树龄统计。','The implementation report gives area covered by the work, not new planting, the provincial total understorey area, or stand ages.']]
};
const url=(s,q)=>src[s].base+'#:~:text='+encodeURIComponent(q||src[s].anchor);
const cover=[['rubber-historic-area-sources-5130.js',['橡胶种植与开割 · 历史行业报道','Rubber planting and tapping · historical industry reports'],['同一行业报告的两年数据可选；其他报道另表。','Two years from one industry report are selectable; the other report stays in a separate table.']],['rubber-historic-area-sources-5130.js',['橡胶胶园 · 省级执行记录','Rubber plantations · provincial implementation records'],['两个执行事项的原指标和对象分开保留。','The two activities retain separate measures and populations.']]];
export const rubber5130Coverage=cover.map(([file,family,state])=>({file:'hainan-agriculture/'+file,family,state}));
export const rubber5130Proof={areaRows,eRows,src};
export function rubber5130Facts(){
 const a=areaRows.filter(r=>r[4]==='study').flatMap(([y,g,p,t,s])=>[
  [datasets.industry,{id:'rubber5130-'+y+'-'+g+'-plant',start:y,crop:CROP,region:by[g],level:'行业报告 · Industry report',frequency:'年 · Annual',metric:'reported-industry-rubber-planted-area',labelOverride:pl,raw:p,unit:UNIT[0],unitLabel:UNIT,basis:['同一行业报告 · 海南天然橡胶农场','One industry report · natural rubber farms in Hainan'],source:src[s].title,release:src[s].release,url:url(s),facet:g}],
  [datasets.industry,{id:'rubber5130-'+y+'-'+g+'-tap',start:y,crop:CROP,region:by[g],level:'行业报告 · Industry report',frequency:'年 · Annual',metric:'reported-industry-rubber-tapping-area',labelOverride:tap,raw:t,unit:UNIT[0],unitLabel:UNIT,basis:['同一行业报告 · 海南天然橡胶农场','One industry report · natural rubber farms in Hainan'],source:src[s].title,release:src[s].release,url:url(s),facet:g}]
 ]);
 const e=eRows.map(([y,g,r,s])=>[datasets.execution,{id:'rubber5130-'+y+'-'+g,start:y,crop:CROP,region:['海南省','Hainan Province'],level:'省级执行事项 · Provincial implementation',frequency:'执行年度 · Implementation year',metric:'provincial-rubber-implementation-'+g,labelOverride:action[g][0],raw:r,unit:UNIT[0],unitLabel:UNIT,basis:action[g][1],source:src[s].title,release:src[s].release,url:url(s),facet:g}]);
 return [...a,...e];
}
export function mountRubber5130({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const id='h5130-rubber-historic-area', mId=id+'-sources', ex='h5130-rubber-province-execution';
 const tr=x=>E('span',{},lang(...x)), note=x=>label(...x,'hn-subnotes');
 const td=(s,r,mark=null)=>E('td',{'data-h5130-raw':r},valLink(url(s,mark),r));
 const back=label('各数字可点击查看原页；本专题不与省年鉴收获面积、历史开割株数或现今树龄合并。','Select a value to open its source. These figures stay separate from yearbook harvest area, counts of tapped trees and current stand ages.','hn-subnotes');
 const cols=[['年份','Year'],['对象','Coverage'],pl,tap];
 const rows=s=>areaRows.filter(r=>r[4]===s).map(([y,g,p,t,k])=>E('tr',{'data-h5130-area':y+'-'+g},[
  E('td',{class:'hn-sole-value'},y),E('th',{scope:'row'},tr(by[g])),
  td(k,p,g==='baisha'?'白沙橡胶种植面积为41万亩':null),td(k,t,g==='baisha'?'白沙橡胶种植面积为41万亩':null)
 ]));
 const mini=(heads,data)=>{const s=sourceTable(heads,data);s.classList.add('hn-5130-wrap');return s;};
 const a=agTab('橡胶历史种植与开割面积','Historical rubber planting and tapping areas',id,'单位：万亩。两组历史来源各自列示，不接成统一时间序列。','Unit: 10,000 mu. Two historical sources are shown separately, not as a single time series.');
 a.append(
  heading('h4','行业报告：分所有制记录','Industry report: by ownership'),
  mini(cols,rows('study')),
  heading('h4','另源报道：省民营与白沙','Separate report: provincial private farms and Baisha'),
  mini(cols,rows('reprint')),
  note(['白沙原文未明确所有制。旧报道与行业报告的民营覆盖口径未核同，不做跨来源增减。','The Baisha quote does not specify ownership. Private-farm coverage was not verified as equivalent across the two reports, so they are not used to calculate changes.']),
  links([['#'+mId,'查看来源与口径','Sources and definitions']])
 );
 const act=agTab('海南省橡胶园工作执行记录','Hainan rubber plantation implementation records',ex,'单位：万亩。分事项列示，不作面积累计或同指标趋势。','Unit: 10,000 mu. The two activities are separate, not an accumulated total or a trend for one measure.');
 act.append(mini([['年份','Year'],['执行事项','Reported activity'],['面积','Area']],eRows.map(([y,g,r,s])=>E('tr',{'data-h5130-execution':g},[
  E('td',{class:'hn-sole-value'},y),E('th',{scope:'row'},tr(action[g][0])),td(s,r)
 ]))),links([['#'+mId,'查看正式执行报告','Official implementation sources']]));
 hosts.get('stage').append(a,act);
 const style=E('style',{},'#h5130-rubber-historic-area h4{margin:1em 0 .4em}.hn-5130-wrap table{width:100%;table-layout:auto}.hn-5130-wrap th,.hn-5130-wrap td{overflow-wrap:normal;word-break:normal}.hn-5130-wrap td:nth-child(1),.hn-5130-wrap td[data-h5130-raw]{white-space:nowrap}.hn-5130-wrap td[data-h5130-raw] a{display:inline-block;padding:3px 1px}@media(max-width:720px){.h57-scroll.hn-5130-wrap > table.hn-located-table{min-width:0;width:100%;table-layout:fixed}.hn-5130-wrap table th,.hn-5130-wrap table td,.hn-5130-wrap table .hn-sole-value{min-width:0}.hn-5130-wrap table th,.hn-5130-wrap table td{padding:.36em .32em;font-size:.86em;overflow-wrap:break-word;word-break:normal}.hn-5130-wrap th:first-child{width:15%}.hn-5130-wrap th:nth-child(2){width:29%}.hn-5130-wrap th:nth-child(3),.hn-5130-wrap th:nth-child(4){width:28%}#h5130-rubber-province-execution .hn-5130-wrap th:nth-child(2){width:60%}#h5130-rubber-province-execution .hn-5130-wrap th:nth-child(3){width:25%}.hn-5130-wrap td[data-h5130-raw] a{padding:.22em 0;max-width:100%;white-space:nowrap}}');
 methods.append(E('section',{id:mId,class:'hn-plate'},[
  style,heading('h3','橡胶历史面积与省级执行：原来源','Rubber historical areas and provincial implementation: sources'),
  links([[url('study'),'行业报告：种植、开割原列','Industry report: planted and tapping area columns'],[url('reprint'),'《海南日报》报道：海南民营','Hainan Daily: private farms in Hainan'],[url('reprint','白沙橡胶种植面积为41万亩'),'同报道：白沙引述','Same report: Baisha statement']]),
  note(['行业原表的预测与预计产能没有写入面积图。报告未提供开割资格和生产季实际割胶的完整判别，不据此估算树龄。','Forecasts and capacity estimates are not included in the area charts. The report does not fully distinguish eligibility from actual seasonal tapping; it cannot be used to estimate stand ages.']),
  links([[url('e20'),'省发改委：老残、低产胶园改造','Hainan DRC: renovation of aging or low-yield plantations'],[url('e25'),'省发改委：胶园林下经济工作','Hainan DRC: rubber understorey development']]),
  note(action.old[1]),note(action.understory[1]),back,
  links([['#'+id,'返回历史面积','Back to historical areas'],['#'+ex,'返回执行记录','Back to implementation records']])
 ]));
}
