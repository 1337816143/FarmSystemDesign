/* Three company observations from two signed board reports. Different definitions: table only. */
const id='h5125-hirub-replanting-filings', sourceId='h5125-hirub-replanting-sources';
const src23='https://static.cninfo.com.cn/finalpage/2024-05-14/1220039783.PDF#page=6';
const src24='https://static.cninfo.com.cn/finalpage/2025-05-16/1223554845.PDF#page=6';
const mirror23='https://money.finance.sina.com.cn/corp/view/vCB_AllBulletinDetail.php?id=10201495';
const mirror24='https://file.finance.sina.com.cn/211.154.219.97%3A9494/MRGG/CNSESH_STOCK/2025/2025-5/2025-05-16/11111934.PDF#page=6';
const scope='listed-company-replanting-and-designation-no-regional-rate';
const rows=[
 ['cumulative-variety-practice','2023','良种良法项目累计种植','Cumulative planting: improved varieties and practices','8.2',src23],
 ['annual-renewal-planting','2024','当年更新种植','Replanting during the year','6.2',src24],
 ['designation-standardized-gardens','2024','划定标准化胶园','Area designated for standardized rubber gardens','180',src24]
];
export function mountHirub5125({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
 const B=(zh,en)=>E('span',{},lang(zh,en));
 const date=v=>E('time',{datetime:v,class:'hn-sole-value'},v);
 const X=(u,zh,en)=>[u,zh,en,{target:'_blank',rel:'noopener noreferrer'}];
 const card=agTab('海南橡胶：更新种植与标准化胶园','Hainan Rubber: replanting and standardized gardens',id,
  '上市公司董事会披露。累计种植、当年更新和划定范围分开列示。',
  'Listed-company board reports. Cumulative planting, annual replanting and designated area are reported separately.');
 card.dataset.h5125Type=scope;
 const table=E('table',{'data-h5125-table':'company-area-by-definition',class:'hn-hirub5125-table'},[
  E('caption',{},B('海南天然橡胶产业集团股份有限公司','Hainan Natural Rubber Industry Group')),
  E('thead',{},E('tr',{},[E('th',{scope:'col'},B('报告年','Report year')), E('th',{scope:'col'},B('原披露指标','Reported measure')), E('th',{scope:'col'},B('万亩','10,000 mu'))])),
  ...[rows.slice(0,1),rows.slice(1)].map(block=>E('tbody',{},block.map(([key,year,zh,en,v,url],i)=>E('tr',{'data-h5125-observation':key},[
   ...(i===0?[E('th',{scope:'rowgroup',rowspan:String(block.length)},date(year))]:[]),
   E('th',{scope:'row'},B(zh,en)), E('td',{'data-h5125-value':key},valLink(url,v))
  ]))))
 ]);
 card.append(E('style',{},`
 #h5125-hirub-replanting-filings .hn-hirub5125-table{min-width:0;width:100%;table-layout:fixed;margin:.4rem 0 .58rem;border-collapse:separate;border-spacing:0;font-size:.94rem;line-height:1.38}
 #h5125-hirub-replanting-filings .hn-hirub5125-table caption{caption-side:top;text-align:start;font-weight:650;color:#245039;margin:.2rem 0 .35rem}
 #h5125-hirub-replanting-filings .hn-hirub5125-table th,#h5125-hirub-replanting-filings .hn-hirub5125-table td{padding:.49rem .54rem;vertical-align:middle;text-align:start;white-space:normal}
 #h5125-hirub-replanting-filings .hn-hirub5125-table thead th{background:#edf4ee;color:#1d4734}
 #h5125-hirub-replanting-filings .hn-hirub5125-table thead th:first-child{width:23%}
 #h5125-hirub-replanting-filings .hn-hirub5125-table thead th:last-child{width:23%}
 #h5125-hirub-replanting-filings .hn-hirub5125-table th:last-child,#h5125-hirub-replanting-filings .hn-hirub5125-table td{text-align:end}
 #h5125-hirub-replanting-filings .hn-hirub5125-table td a{display:inline-block;font-variant-numeric:tabular-nums;white-space:nowrap}
 @media(max-width:600px){#h5125-hirub-replanting-filings .hn-hirub5125-table{font-size:.87rem}#h5125-hirub-replanting-filings .hn-hirub5125-table th,#h5125-hirub-replanting-filings .hn-hirub5125-table td{padding:.37rem .31rem}}
 `),table,
 label('公司口径。划定范围不是实际更新或验收面积，三项不连成趋势。','Company figures. The designated area is not the replanted or completed area. The three figures do not form a time series.','hn-subnotes'),
 links([['#'+sourceId,'查看原披露和口径','Original filings and definitions'],['#hn-data-workbench','返回图表工作台','Back to the chart workbench']]));
 hosts.get('economy').append(card);
 methods.append(E('section',{class:'hn-plate',id:sourceId,'data-h5125-type':scope},[
  heading('h3','海南橡胶：原监管披露与统计边界','Hainan Rubber: original filings and reporting limits'),
  E('p',{},[date('2024-05-14'),' ',B('披露的董事会报告记录良种良法项目累计种植。累计起点与项目地块清单未披露。','The board report gives cumulative project planting. It does not specify the start date or list the parcels.')]),
  links([X(src23,'公司董事会报告原第六页','Original board report, page six'),X(mirror23,'同一公告公开文本备链','Public text copy of the same filing')]),
  E('p',{},[date('2025-05-16'),' ',B('披露的董事会报告分别记录报告年度的更新种植和标准化胶园划定。划定不视为种植、现场验收或实际开割。','The board report distinguishes replanting during the reporting year from the designated area. Designation is not planting, verified completion or tapping.')]),
  links([X(src24,'公司董事会报告原第六页','Original board report, page six'),X(mirror24,'同一公告印面备链','Same filing, backup copy of the original page')]),
  label('只列公司治理报告原口径，不作全省面积、同一项目进度、树龄占比或一产估算。原披露站有时可能不可达。','These board disclosures do not estimate provincial area, common project progress, age shares or farm output value. The filing host may occasionally be unavailable.','hn-subnotes'),
  links([['#'+id,'返回公司面积表','Back to the company area table']])
 ]));
}
