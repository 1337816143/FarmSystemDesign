const notice25='https://agri.hainan.gov.cn/hnsnyt/xxgk/tzgg/xztz/202501/t20250122_3806963.html';
const attachment25='https://ynmaker.oss-cn-shenzhen.aliyuncs.com/Upload/Editor/2025-01-24/67933e79e5176.jpg';
const attachmentMirror25='https://www.abeedata.com/home/article/detail/8nnkyo';
const calls26='https://down.foodmate.net/info/sort/1/41007.html';
const draft26='https://file4.foodmate.net/foodvip/biaozhun/2026/cj20260410074157582.pdf#page=4';
const shenMarch='https://www.hnfarms.com.cn/xinwen/show-21259.html#:~:text='+encodeURIComponent('总面积约613亩');
const shenApril='https://www.hnfarms.com.cn/xinwen/show-21428.html#:~:text='+encodeURIComponent('自营的芒果基地达613亩');
const shenMay='https://www.hnfarms.com.cn/xinwen/show-21464.html#:~:text='+encodeURIComponent('2019年建设南田芒果示范基地');
const hainanDaily='https://news.hndaily.cn/html/2025-09/05/content_58469_18861822.htm#:~:text='+encodeURIComponent('总面积约613亩');

export function mountReports5128({E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods}){
 const doc=E('style',{},'#h5128-areca-pepper-reported .hn-located-table{width:100%;min-width:0;table-layout:fixed}#h5128-areca-pepper-reported th:first-child{width:38%}#h5128-areca-pepper-reported th:nth-child(2){width:27%}#h5128-areca-pepper-reported .hn-located-table th,#h5128-areca-pepper-reported .hn-located-table td{overflow-wrap:break-word;word-break:normal;vertical-align:top}#h5128-areca-pepper-reported .hn-sole-value{white-space:nowrap}#h5128-areca-pepper-reported .h5128-fact-unit{display:block}#h548-shenquan [data-h5128-approx]{white-space:nowrap}');
 document.head.append(doc);
 const num=(href,n,uz,ue,field)=>E('td',{'data-h5128-field':field},[
  valLink(href,n), E('span',{class:'h5128-fact-unit'},lang(uz,ue))
 ]);
 const box=agTab('槟榔与胡椒复合面积：两份资料的说法','Areca–pepper area: figures from two published sources','h5128-areca-pepper-reported',
  '两份资料都未注明统计年份、调查样本或分母面积。并列原说法，不画变化趋势。','Neither source specifies the reference year, survey sample, or total denominator area. The two reports are shown side by side, not as a trend.');
 box.dataset.h5128Scope='reported-with-no-reference-year';
 const date=(when)=>E('time',{datetime:when,class:'hn-sole-value'},when);
 const report=(row,z,e,when,area,az,ae,bound,href)=>E('tr',{'data-h5128-report':row},[
  E('th',{scope:'row'},[...lang(z,e),E('div',{class:'hn-subnotes'},date(when))]),
  num(href,area,az,ae,'area'),
  num(href,bound,'原文下限','Reported lower bound','share')
 ]);
 box.append(
  sourceTable([['资料','Source'],['复合面积','Area'],['占胡椒复合总面积','Pepper intercrop area share']],[
   report('agri-annex','省农业农村厅推荐模式附件','Provincial agriculture department guidance annex','2025-01-22','15','近，万亩','Approx., 10,000 mu','≥80%',attachment25),
   report('association-draft','团体规范征求意见稿编制说明','Explanatory note for draft association standard','2026-02','0.9','接近，万公顷','Approx., 10,000 ha','≥40%',draft26)
  ]),
  label('分母均指胡椒复合种植总面积，不是全部胡椒或全部槟榔种植面积。比例为各自原文下限，不表示实际树龄、采收面积或产值。','Both shares use the total area under pepper intercropping, not all pepper or areca acreage. They are lower bounds reported by each source, not tree-age, harvested-area, or output-value figures.','hn-subnotes'),
  links([['#h5128-areca-pepper-reported-sources','原附件页与统计口径','Original source pages and scope']])
 );
 hosts.get('systems').append(box);
 methods.append(E('section',{class:'hn-plate',id:'h5128-areca-pepper-reported-sources'},[
  heading('h3','槟榔与胡椒复合面积：原页与口径','Areca–pepper area: original pages and interpretation'),
  label('省厅附件印第13页，原通知链接保留；通知页有时无法打开，可直接看公开镜像的对应原页。后者为征求意见稿的编制说明印第3页，不是已实施的标准或官方年度统计。','The agriculture department figure is on printed page 13. If its official notice is temporarily unavailable, the corresponding original page can be opened from the public mirror. The second figure is on printed page 3 of a draft explanatory note, not a standard in force or official annual statistics.','hn-subnotes'),
  label('面积保留各自的近似值和原单位。两份报告的统计时点和总面积均不明；两个下限可以同时成立，不应估算面积变化或槟榔园比例。','The approximate areas retain their original units. The reference dates and total areas are unknown. Both lower bounds can hold; neither implies a change in area or the share of all areca orchards.','hn-subnotes'),
  links([[notice25,'省农业农村厅原通知','Provincial announcement',{target:'_blank',rel:'noopener noreferrer'}],
   [attachment25,'附件印13（公开镜像原页）','Annex p. 13 (original page on public mirror)',{target:'_blank',rel:'noopener noreferrer'}],
   [attachmentMirror25,'同附件公开阅读入口','Public copy of the same annex',{target:'_blank',rel:'noopener noreferrer'}],
   [calls26,'征询公告转载','Public copy of the draft consultation notice',{target:'_blank',rel:'noopener noreferrer'}],
   [draft26,'征求意见编制说明印3','Draft explanatory note p. 3',{target:'_blank',rel:'noopener noreferrer'}],
   ['#h5128-areca-pepper-reported','回面积口径对照','Return to the area comparison']])
 ]));
 const oldShen=hosts.get('stage').querySelector('#h548-shenquan');
 if(!oldShen) throw new Error('Existing Shenquan observation table is required');
 const oldRow=oldShen.querySelector('[data-h548-row="shq-mango-area"]');
 const linkedValue=oldRow?.querySelector('td:last-child a.hn-sole-value');
 const existingMethods=methods.querySelector('#h548-source-basis');
 if(!linkedValue||linkedValue.textContent!=='613'||!existingMethods)throw new Error('Existing Shenquan area or source section not found');
 const inherited=linkedValue.href;
 linkedValue.setAttribute('href',shenMarch);
 linkedValue.before(E('span',{'data-h5128-approx':'source-reported'},lang('约 ','Approx. ')));
 const shen=E('section',{class:'hn-plate',id:'h5128-shenquan-source-notes'},[
  heading('h3','长田芒果基地：原出处补充','Changtian mango site: source cross-check'),
  label('三月原报明确是长田自营示范基地总面积，后续报道并列印证同一规模；四月报道另确认此前首批已发。基地建设报告不等于每棵树的定植时间、首次挂果或全部土地采收。','The March report specifies the total area of the self-operated Changtian demonstration site. Later reports corroborate that area; the April report separately confirms dispatch of the first batch. Establishment does not date every tree, first bearing, or harvesting of the entire site.','hn-subnotes'),
  E('p',{class:'hn-subnotes'},[...lang('五月报告所述建设年份： ','Establishment year given in the May report: '),valLink(shenMay,'2019'),'。',...lang('报告使用南田示范基地名称，不另计一个独立地块。','The report uses the Nantian demonstration-site name; it does not establish a separate independent site.')]),
  links([[shenMarch,'三月公司原报道（约数原段）','March company report (approximate area)',{target:'_blank',rel:'noopener noreferrer'}],
   [shenApril,'四月公司报道（同值复证）','April company report (same figure)',{target:'_blank',rel:'noopener noreferrer'}],
   [inherited,'保留原链接定位','Previous source locator retained',{target:'_blank',rel:'noopener noreferrer'}],
   [hainanDaily,'海南日报同基地旁证','Hainan Daily corroboration for the same site',{target:'_blank',rel:'noopener noreferrer'}],
   ['#h548-shenquan','回原经营观察','Return to the observation table']])
 ]);
 existingMethods.after(shen);
 oldShen.append(links([['#h5128-shenquan-source-notes','补充：同一基地的原报道','Cross-check: reporting on the same site']]));
}
