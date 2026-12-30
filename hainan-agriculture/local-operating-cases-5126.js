/* Selected institutional facts from seven public notices and reports. No personal records. */
const id='h5126-local-operating-cases', srcId=id+'-sources';
const uBang='https://www.nongjiao.com/auction/detail-17545',lot=x=>'https://www.nongjiao.com/auction/detail-'+x;
const u19='https://www.sohu.com/a/345989443_482345',u22='https://news.hndaily.cn/html/2022-10/16/content_58545_15389321.htm';
const A=(u,term)=>u+'#:~:text='+encodeURIComponent(term);
const mu=['亩','mu'],years=['年','years'],yrCny=['元/年','CNY/year'],cny=['元','CNY'],tree=['株','trees'];
const ji=[
 ['18350','15.13','199','4539','116446.85'],
 ['18341','60.84','1128',null,'468250.25'],
 ['18348','34.9','643','10470','268605.09'],
 ['18349','34.41','509','10323','264833.85']
];
export function mountLocalOperating5126({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
 const B=([zh,en])=>E('span',{},lang(zh,en));
 const S=t=>E('span',{class:'hn-sole-value'},t);
 const l=(u,z,e)=>[u,z,e,{target:'_blank',rel:'noopener noreferrer'}];
 const metric=(v,u,unit)=>[valLink(u,v),...(unit?[' ',B(unit)]:[])];
 const note=(zh,en)=>label(zh,en,'hn-subnotes');
 const row=(k,h,val)=>E('tr',{'data-h5126-measure':k},[E('th',{scope:'row'},h),E('td',{},val)]);
 const noteLink=(target,zh,en)=>links([['#'+target,zh,en]]);
 const datesBar=(caseKey,url,t0,t1,phrase)=>E('p',{class:'h5126-dates','data-h5126-public-dates':caseKey},[
  E('span',{},[B(['公告日期','Notice published']),E('time',{datetime:t0},valLink(A(url,t0),t0))]),
  E('span',{},[B(['公告所列竞价日','Auction date as scheduled']),E('time',{datetime:t1},valLink(A(url,phrase),t1))])
 ]);

 const tab=(key,zh,en,heads,rs)=>E('div',{class:'h5126-over',tabindex:'0',role:'region','aria-label':(document.documentElement.lang==='en'?en:zh),'data-h5126-table':key},E('table',{},[
  E('caption',{},B([zh,en])),
  E('thead',{},E('tr',{},heads.map(h=>E('th',{scope:'col'},B(h))))),
  E('tbody',{},rs)
 ]));
 const h=[['原报项目','Reported measure'],['原值','Reported value']];
 const tBang=tab('bangxi','白沙邦溪：两批胶树与林下地块','Bangxi, Baisha: two rubber cohorts and understorey land',h,[
  row('rubber-2024',[S('2024'),' ',B(['年定植胶树','rubber planting'])],metric('362',A(uBang,'2024年定植362亩'),mu)),
  row('rubber-2026',[S('2026'),' ',B(['年定植胶树','rubber planting'])],metric('265.2',A(uBang,'2026年定植265.2亩'),mu)),
  row('rubber-total',B(['本宗林下地块面积','Listed understorey area']),metric('627.2',A(uBang,'627.2亩'),mu)),
  row('rubber-spacing',B(['公告株行距','Reported row and tree spacing']),metric('7 × 2.8',A(uBang,'7*2.8'),['米','m'])),
  row('rubber-canopy',B(['公告郁闭度等级','Reported canopy-closure class']),metric('0',A(uBang,'郁闭度0级'))),
  row('rubber-bid',B(['竞拍成功公示年租','Winning annual rent bid']),metric('250,754',A(uBang,'竞拍成功'),yrCny)),
  row('rubber-term',B(['公告租期','Advertised term']),metric('3',A(uBang,'一年一付'),years))
 ]);
 const tJi=tab('jiacha','琼中加钗：同一椰子项目四宗地块','Jiacha, Qiongzhong: four lots in one coconut project',[
  ['平台宗地','Platform lot'],['挂牌面积','Listed area'],['公告现存椰子','Reported coconut trees'],['公示成交年租','Winning annual rent bid']
 ],ji.map(([lotId,area,stock,rate])=>{
  const url=lot(lotId);
  return E('tr',{'data-h5126-lot':lotId},[
   E('th',{scope:'row'},[valLink(url,lotId),...(!rate?[E('small',{class:'h5126-state'},B(['竞拍结束、无最新出价','Auction ended; no latest bid']))]:[])]),
   E('td',{'data-h5126-metric':'area'},metric(area,A(url,area+'亩'),mu)),
   E('td',{'data-h5126-metric':'stock'},metric(stock,A(url,'现存株数'+stock+'株'),tree)),
   E('td',{'data-h5126-metric':'winning-bid'},rate?metric(rate,A(url,'竞拍成功'),yrCny):E('span',{class:'h5126-state','data-h5126-missing':'not-winning-bid'},B(['无成交报价','No winning bid shown'])))
  ]);
 }));
 const tFee=tab('jiacha-clauses','琼中加钗：公告期限、等级与费用条款','Jiacha, Qiongzhong: notice terms, class and charges',h,[
  row('coconut-project-date',B(['项目名称中的年份','Year in the project name']),metric('2020',lot('18350'))),
  row('coconut-lease-term',B(['四宗公告租期','Advertised term for the four lots']),metric('12',A(lot('18350'),'12年'),years)),
  row('coconut-canopy',B(['四宗公告郁闭度等级','Reported canopy-closure class for the four lots']),metric('1',A(lot('18350'),'郁闭度1级'))),
  row('coconut-no-bid-reserve',B(['无成交宗地所列底价','Reserve for the lot without a winning bid']),metric('18,252',A(lot('18341'),'暂无最新出价'),yrCny)),
  ...ji.map(([lotId,a,b,c,fee])=>row('coconut-charge-'+lotId,[B(['补偿及前期开发费条款','Compensation and initial development charges']),E('small',{class:'h5126-state'},S(lotId))],metric(Number(fee).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),A(lot(lotId),fee),cny)))
 ]);
 const pData=[
 ['harvest-area-2018','2018',['镇级报道追述的收获面积','Town harvest area reported retrospectively'],'1.8',['万亩','10,000 mu'],A(u19,'采摘菠萝1.8万亩')],
 ['harvest-output-2018','2018',['镇级报道追述的总产量','Town output reported retrospectively'],'12,600',['万斤','10,000 jin'],A(u19,'12600万斤')],
 ['output-value-2018','2018',['镇级报道所称产值','Value reported for the town'],'15,120',['万元','10,000 CNY'],A(u19,'15120万元')],
 ['planted-area-2019','2019',['报道时约种植面积','Approximate planted area when reported'],'3.6',['万亩','10,000 mu'],A(u19,'3.6万亩')],
 ['shuipo-fruit-2019','2019',['水坡村反季金菠萝上市地块','Shuipo off-season golden pineapple marketed from a reported plot'],'50',mu,A(u19,'反季节金菠萝')],
 ['planted-area-2022','2022',['报道时约种植面积','Approximate planted area when reported'],'3.6',['万亩','10,000 mu'],A(u22,'3.6万亩')],
 ['assumed-harvest-2022','2022',['产量估算所用收获面积（假设）','Harvest area assumed for the calculation'],'1.8',['万亩','10,000 mu'],A(u22,'按收获1.8万亩')],
 ['conditional-output-2022','2022',['上述条件下估算产量','Output estimate under that assumption'],'5.5–6.5',['万吨','10,000 t'],A(u22,'5.5万吨至6.5万吨')]
 ];
 const tP=tab('longgun','万宁龙滚：镇级菠萝与水坡村地块','Longgun, Wanning: town pineapple figures and a Shuipo plot',[
  ['年份','Year'],...h
 ],pData.map(([k,y,title,v,u,url],i)=>E('tr',{'data-h5126-measure':k,'data-h5126-period':y},[
  ...(pData[i-1]?.[1]===y?[]:[E('th',{scope:'rowgroup',rowspan:String(pData.filter(r=>r[1]===y).length)},S(y))]),
  E('th',{scope:'row'},B(title)),E('td',{},metric(v,url,u))
 ])));
 const card=agTab('地方经营与种植记录','Local operating and planting records',id,
  '三个地点分别列示。地块公告、竞拍报价、镇级报道与条件估算使用各自口径。',
  'Three local cases are shown separately. Listings, auction bids, town reports and conditional estimates retain their own definitions.');
 card.dataset.h5126Type='separate-local-source-facts';
 const tabs=[
  [id+'-bangxi',tBang,['公告拟种工业辣椒，明确禁种香蕉和木薯。年租为公示报价；签约、付款和实际间作均未核实。','Industrial chilli was proposed; banana and cassava were explicitly prohibited. The annual amount is a bid. No contract, payment or actual intercropping was verified.']],
  [id+'-jiacha',tJi,['同一项目，四宗不是四个独立经营样本。原只报现存株数，未报龄级或挂果。','The lots are from the same project, not four independent farming samples. The notices give existing tree counts, not age classes or bearing status.']],
  [id+'-longgun',tP,['报道称的产值未说明核算环节。末两项为条件估算，不写入实际收获序列或全省排名。','The reported value has no stated accounting basis. The last two figures are inputs to or results of a conditional estimate, not actual harvest observations or provincial ranking.']]
 ];
 card.append(E('style',{},`
 #${id} .h5126-block{margin:.9rem 0 1.25rem;min-width:0}
 #${id} .h5126-over{overflow-x:auto;max-width:100%;margin:.25rem 0 .4rem}
 #${id} table{width:100%;min-width:0;table-layout:auto;border-collapse:separate;border-spacing:0;line-height:1.4;font-size:.94rem;margin:0}
 #${id} caption{text-align:start;font-weight:700;color:#245039;margin:.16rem 0 .45rem}
 #${id} th,#${id} td{padding:.43rem .54rem;text-align:start;vertical-align:middle;white-space:normal;overflow-wrap:anywhere}
 #${id} thead th{background:#edf4ee;color:#1d4734}
 #${id} th:last-child,#${id} td:last-child{text-align:end}
 #${id} td a{display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums}
 #${id} a:focus-visible,#${id} .h5126-over:focus-visible{outline:2px solid #28784f;outline-offset:1px}
 #${id} .h5126-state{display:block;color:#476552;font-size:.86em;margin:.12rem 0}
 #${id} .h5126-sources{margin:.35rem 0}
 #${id} .h5126-dates{color:#415d4a;font-size:.88rem;display:flex;flex-wrap:wrap;gap:.24rem .85rem;margin:.25rem 0 .47rem}
 #${id} .h5126-dates>span{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:.1rem .33rem}
 #${id} .h5126-dates time{white-space:nowrap;font-variant-numeric:tabular-nums}
 #${id} [data-h5126-table="longgun"] tr th:first-child{width:17%}
 #${id} [data-h5126-table="longgun"] thead th:first-child .hn-i18n{white-space:nowrap}
 @media(max-width:600px){#${id} table{font-size:.83rem}#${id} td,#${id} th{padding:.38rem .31rem}#${id} [data-h5126-table="jiacha"] table{min-width:19.4rem}#${id} [data-h5126-table="longgun"] tr th:first-child{width:auto}}
 `));
 for(const [section,table,caveat] of tabs){
  const extra=section.endsWith('jiacha')?[tFee,note('公告费用只是条款金额；均为三级林地所列信息，不证明付款、合同执行、林龄或成活率。','Charges are listed conditions, not verified payments. The notices list Grade III forest land; they do not verify contracts, age or survival rates.')]:[];
  const target=section.slice(id.length+1);
  const releaseDates=target==='bangxi'?datesBar(target,uBang,'2026-11-20','2026-11-27','2026年11月27日'):
   target==='jiacha'?datesBar(target,lot('18341'),'2026-12-15','2026-12-22','2026年12月22日'):null;
  card.append(E('section',{id:section,class:'h5126-block'},[releaseDates,table,note(...caveat),...extra,noteLink(srcId+'-'+target,'查看原页及口径','Original pages and reporting scope')]));
 }
 hosts.get('stage').append(card);
 methods.append(E('section',{class:'hn-plate',id:srcId},[
  heading('h3','地方经营与种植记录：原页和统计边界','Local operating and planting records: original pages and scope'),
  E('div',{id:srcId+'-bangxi'},[
   heading('h4','白沙邦溪','Bangxi, Baisha'),
   links([l(uBang,'海南农村产权平台首发项目和竞拍结果','Original property listing and auction result')]),
   note('挂牌类别与“重要揭示”中的一级林地按来源并列理解。两个定植批次是公告所述现场，不据此推算全县树龄。','Read the platform category and the Grade I forest land disclosure separately. The planting cohorts describe this listing only, not county-wide age structure.'),
   noteLink(id+'-bangxi','返回邦溪表','Back to the Bangxi table')
  ]),
  E('div',{id:srcId+'-jiacha'},[
   heading('h4','琼中加钗','Jiacha, Qiongzhong'),
   links(ji.map(([n])=>l(lot(n),'平台原宗地 '+n,'Original platform lot '+n))),
   note('项目名称年份不是每棵树的定植年。未成交宗地的挂牌底价不同于成交年租；各页费用条款不等于实付。','The project-name year is not the planting year of every tree. The reserve on the unawarded lot is not a winning bid. Listed charges are not verified payments.'),
   noteLink(id+'-jiacha','返回加钗表','Back to the Jiacha tables')
  ]),
  E('div',{id:srcId+'-longgun'},[
   heading('h4','万宁龙滚','Longgun, Wanning'),
   links([l(u19,'万宁地方发布的原报道（搜狐承载）','Original Wanning local report (hosted on Sohu)'),l(u22,'海南日报原报纸报道','Original Hainan Daily report')]),
   note('较早报道追述上一个生产年，也另报发布当时面积。较晚报道收获面积作为估算条件，未报告同口径当年实收面积。','The earlier report gives the previous production year and separately describes area at publication. The later report assumes a harvest area for an estimate; it gives no actual annual harvest-area observation on that basis.'),
   noteLink(id+'-longgun','返回龙滚表','Back to the Longgun table')
  ]),
  note('原外部平台偶有暂时访问失败，链接仍指相应原宗或报道。','External hosts may occasionally be unavailable. Links still point to the original lot or report.')
 ]));
}
