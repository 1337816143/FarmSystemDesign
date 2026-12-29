/* Hainan Rubber company headquarters only. Two original values; no pooling with Hainan province, harvest or tapping series. */
export const hq2025Source="https://www.shclearing.com.cn/xxpl/fxpl/scp/202610/t20261020_1886864.html#js_index";
export const hq2025Year="2025";
export const hq2025RatingIssued="2026-09-29";
export const hq2025Disclosed="2026-10-20";
export const hq2025Rows=[{"id":"hirub-hq-rubber-garden-area-2025","crop":["天然橡胶","Natural rubber"],"region":["海南橡胶本部（海南省）","Hainan Rubber headquarters operations (Hainan only)"],"level":"企业 · Company","start":"2025","printedPeriod":"2025","frequency":"年 · Annual","metric":"hirub-hq-rubber-garden-area","facet":"hirub-hq-rubber-garden-area","labelOverride":["胶园面积","Rubber garden area"],"basis":["原披露本部胶园面积，未标为年末、收获、达标或开割面积。","Rubber garden area as disclosed for headquarters operations. Not labelled as year-end, harvested, eligible or actually tapped."],"raw":"326.5","unit":"万亩","unitLabel":["万亩","10,000 mu"],"url":"https://www.shclearing.com.cn/xxpl/fxpl/scp/202610/t20261020_1886864.html#js_index","release":"2026-09-29","published":"2026-10-20","source":["上海清算所披露评级报告，印6图表3","Rating report disclosed via Shanghai Clearing House, Table 3 on print p. 6"],"note":"印6图表3（物11）；海南橡胶本部（海南省）；仅一年度 / Table 3, physical p. 11; company HQ in Hainan; one reporting year only."},{"id":"hirub-hq-rubber-production-2025","crop":["天然橡胶","Natural rubber"],"region":["海南橡胶本部（海南省）","Hainan Rubber headquarters operations (Hainan only)"],"level":"企业 · Company","start":"2025","printedPeriod":"2025","frequency":"年 · Annual","metric":"hirub-hq-rubber-production","facet":"hirub-hq-rubber-production","labelOverride":["产量","Production"],"basis":["图表3原栏写“产量”，前页的种植章节表述为干胶产量；不是加工量。","The table labels this “Production”; the cultivation section on the previous page describes dry rubber output. Not processing volume."],"raw":"8.14","unit":"万吨","unitLabel":["万吨","10,000 t"],"url":"https://www.shclearing.com.cn/xxpl/fxpl/scp/202610/t20261020_1886864.html#js_index","release":"2026-09-29","published":"2026-10-20","source":["上海清算所披露评级报告，印6图表3","Rating report disclosed via Shanghai Clearing House, Table 3 on print p. 6"],"note":"印6图表3（物11）；海南橡胶本部（海南省）；仅一年度 / Table 3, physical p. 11; company HQ in Hainan; one reporting year only."}];

export const hq2025Facts=()=>hq2025Rows.map(r=>['company-headquarters-rubber-2025-disclosure',r]);
export const hq2025Coverage=[{file:'hainan-agriculture/company-hq-rubber-disclosure-5108.js',family:['海胶本部2025年评级披露','Hainan Rubber headquarters: 2025 figures in rating disclosure'],state:['两项企业原量分指标显示；不作省值、开割值或时间趋势','Two disclosed company measures, separated by measure. Not provincial figures, tapping figures or a time trend.']}];
export function mountHq2025({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const bi=x=>E('span',{},lang(x[0],x[1]));
 const title=['海南橡胶本部：生产经营披露','Hainan Rubber operations in Hainan: company disclosure'];
 const heads=[['指标原名','Measure as reported'],['观察年','Observation year'],['原值与单位','Source value and unit'],['口径','Scope']];
 const note=['只含海南橡胶本部（海南省），不代表全省、海胶境外或农垦集团合计。评级表为公司提供、东方金诚整理。','Hainan operations of Hainan Rubber only, excluding the province as a whole, overseas operations and other reclamation-group businesses. The agency compiled the company-supplied figures.'];
 const c=agTab(title[0],title[1],'h5108-rubber-hq-disclosure',note[0],note[1]);
 c.append(sourceTable(heads,hq2025Rows.map(x=>E('tr',{'data-h5108-original':x.id},[
  E('th',{scope:'row'},bi(x.labelOverride)),E('td',{},hq2025Year),
  E('td',{},[E('span',{'data-h5108-raw':x.raw,title:'打开上海清算所附件列表；首份主体评级，印6图表3（物11） / Open disclosure attachment list; first rating report, Table 3 on print p. 6 (PDF page 11)'},valLink(x.url,x.raw)),E('small',{style:'display:block;white-space:nowrap;font-weight:normal'},bi(x.unitLabel))]), E('td',{},bi(x.basis))
 ]))), links([['#h5108-rubber-hq-disclosure-source','原来源及打开位置','Original source and opening instructions']]));
 hosts.get('stage').append(c);
 const ds=(prev,post,date)=>E('p',{},[bi(prev),' ',E('span',{class:'hn-sole-value'},date),' ',bi(post)]);
 methods.append(E('section',{id:'h5108-rubber-hq-disclosure-source',class:'hn-plate'},[
  heading('h3','海胶本部评级表源与统计口径','Rating report and scope for Hainan Rubber operations in Hainan'),
  label(...note,'hn-subnotes'),
  label('上海清算所页面进入“下载附件”，选首项《海南省农垦投资控股集团有限公司主体信用评级报告》，见 PDF 物理第11页、印6图表3；第10页为干胶种植环节语境。','Open the first attachment, the credit-rating report on Hainan State Farms Investment Holdings Group. See PDF page 11 (printed p. 6), Table 3. PDF page 10 gives the dry-rubber cultivation context.','hn-subnotes'),
  ds(['评级签发：','Rating issued:'],['',''],hq2025RatingIssued),
  ds(['对外披露：','Disclosure date:'],['',''],hq2025Disclosed),
  links([[hq2025Source,'打开上海清算所正式附件列表','Open Shanghai Clearing House attachment list'],['#h5108-rubber-hq-disclosure','回企业数据','Return to company data']])
 ]));
}
