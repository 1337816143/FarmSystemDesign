/* Four institution-level public auction results. No bidder, payment, entitlement or implemented companion crop is recorded. */
export const scope5115='rubber-understory-closed-auctions-2026';
const rows=[
 ['17689','H1-20261126-0006',['琼中·阳江分公司阳江8队','Qiongzhong · Yangjiang Branch, Team 8'],'2026-11-26','2026-12-04','987.12','118454.4','8',['益智','Yizhi (Alpinia oxyphylla)'],[['2022',['年定植中小苗',' planted: young rubber']],['2010、2013、2015',['年定植组，原称开割树',' planting cohorts, described as tapping trees']]],'7 × 2.8','3','1.5',null,null,['原条款年付，每三年递增百分之五。','Rent is due annually and the original conditions specify a five-percent increase every three years.']],
 ['17690','H1-20261126-0007',['琼中·阳江分公司阳江13队、阳江33队、新进03队','Qiongzhong · Yangjiang Branch, Yangjiang Teams 13 and 33 and Xinjin Team 03'],'2026-11-26','2026-12-04','633.11','250078.45','2',['凤梨','Pineapple'],[['2026',['年定植中小苗',' planted: young rubber']]],'7 × 2.8','0','1.5',null,null,null],
 ['17966','H1-20261204-0001',['琼中·长征分公司乘坡21队、22队','Qiongzhong · Changzheng Branch, Chengpo Teams 21 and 22'],'2026-12-04','2026-12-18','1142.91','97147.35','8',['益智','Yizhi (Alpinia oxyphylla)'],[['2004、1999、1998、1971、1996',['年更新定植；未报实际割胶状态',' replanting cohorts; actual tapping status not stated']]],'7 × 3','3','1',null,null,null],
 ['17694','H1-20261126-0011',['澄迈·西达分公司红岗片5队','Chengmai · Xida Branch, Honggang Team 5'],'2026-11-26','2026-12-04','73.84','22152','3',['凤梨','Pineapple'],[['2026',['年重新定植橡胶',' rubber replanted']]],'7 × 2.8','0','1','2','2584',null]
];
const us=[['亩','mu'],['元/年','CNY/year'],['年','years'],['株','trees']];
const metrics=[
 ['lease-listed-area',['挂牌流转面积','Listed lease area'],us[0],5],
 ['lease-auction-annual-result',['竞拍公示年租','Published winning annual rent'],us[1],6],
 ['lease-listed-term',['公告租期','Advertised lease term'],us[2],7],
 ['lease-existing-rubber-stems',['挂牌说明所载橡胶株数','Rubber trees reported in the listing'],us[3],14]
];
const source=['海南农村产权交易服务平台','Hainan Rural Property Rights Trading Service'];
const title=['海胶林下用地 · 四宗公开竞拍','Rubber understorey land · four public auctions'];
const basis=['单宗挂牌与竞拍公示；未核签约、支付或伴作实施。','Individual listing and auction result; contract, payment and actual intercropping are unverified.'];
const url=(r,stand=false)=>'https://www.nongjiao.com/auction/detail-'+r[0]+(stand?'#:~:text='+encodeURIComponent('重要揭示'):'');
export const auction5115ProofView=rows.map(r=>({id:r[0],code:r[1],noticeDate:r[3],scheduledAuction:r[4],area:r[5],annualBid:r[6],term:r[7],trees:r[14],source:url(r)}));
export const auction5115Coverage=[{file:'hainan-agriculture/closed-rubber-understory-auctions-5115.js',family:title,state:['经营专题，公告面积、竞拍年租、租期和一宗所报橡胶株数。与省域生产数据分开。','Separate operating evidence: listed area, auction annual rent and term, plus one reported rubber-tree count. Kept apart from agricultural production.']}];
export function auction5115Facts(){
 return rows.flatMap(r=>metrics.filter(m=>r[m[3]]!==null).map(([metric,labelOverride,ul,k])=>[scope5115,{
   id:'auction-5115-'+r[0]+'-'+metric,crop:['天然橡胶','Natural rubber'],region:r[2],level:'独立挂牌宗地 · Listed property',start:r[4],
   printedPeriod:r[4],published:r[3],frequency:'单宗公告 · Individual auction',metric,labelOverride,raw:r[k],unit:ul[0],unitLabel:ul,
   source,basis,url:url(r,k===14),release:'Hainan rural property auctions 2026',facet:metric,
   note:k===6?'原网页竞拍成功、同起拍价；非签约、到账、农业产值，当宗可能另有调租条款。':basis[0]
 }]));
}
export function mountAuction5115({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const tr=(r)=>E('tr',{'data-h5115-project':r[0]},[
   E('th',{scope:'row'},[E('div',{},bi(r[2])),E('a',{href:url(r),target:'_blank',rel:'noopener noreferrer',class:'hn-sole-value'},r[1])]),
   E('td',{},[E('div',{'data-h5115-date':'notice'},[bi(['公告：','Notice: ']),sole(r[3])]),E('div',{'data-h5115-date':'scheduled'},[bi(['公告竞价日：','Scheduled auction: ']),sole(r[4])])]),
   ...[5,6,7].map((k,j)=>E('td',{'data-h5115-metric':metrics[j][0]},[valLink(url(r),r[k]),' ',bi(us[j])])),
   E('td',{},[E('div',{},[bi(['拟伴作：','Proposed companion: ']),bi(r[8])]),E('div',{'data-h5115-context':' cohorts'},r[9].flatMap(([x,p],i)=>[i?bi(['；','; ']):'',sole(x),bi(p)])),
    E('div',{},[bi(['原株行距：','Original spacing: ']),sole(r[10]),' ',bi(['米','m']),bi(['；郁闭度原等级：','; source canopy-closure class: ']),sole(r[11])]),
    r[14]?E('div',{'data-h5115-metric':metrics[3][0]},[bi(['地块说明载橡胶：','Rubber reported in the listing: ']),valLink(url(r,true),r[14]),' ',bi(us[3])]):'']),
   E('td',{},[E('div',{},r[13]?[bi(['间种矮秆离主栽树至少 ','Short intercrops: at least ']),sole(r[12]),' ',bi(['米；高秆至少 ','m; tall plants: at least ']),sole(r[13]),' ',bi(['米','m'])]:[bi(['间种苗木离橡胶树至少 ','At least ']),sole(r[12]),' ',bi(['米','m from rubber trees'])]),r[15]?E('div',{'data-h5115-step-rent':'published-term'},[bi(['原条款每 ','Original conditions: every ']),sole('3'),' ',bi(['年递增 ','years, rent increases by ']),sole('5%')]):''])
 ]);
 const bi=x=>x[0]===x[1]?sole(x[0]):E('span',{},lang(x[0],x[1]));
 const sole=x=>E('span',{class:'hn-sole-value'},x);
 const card=agTab(title[0],title[1],'h5115-rubber-understory-auctions',
  '平台标为竞拍成功。以下为各宗公告的面积、年租与租期，以及出让方陈述的胶园现状。拟种益智或凤梨不代表已种；年租不是到账、农场收益或农业一产值。',
  'The platform records successful auctions. Listed area, annual bid and term are shown alongside the lessor’s description of each rubber stand. Proposed Yizhi or pineapple is not verified planting. Annual bids are not payments, farm income or agricultural output.');
 const head=[['宗地和原项目号','Property and project code'],['公告时点','Published dates'],['挂牌面积','Listed area'],['竞拍公示年租','Published winning annual rent'],['公告租期','Advertised term'],['胶园现状与拟伴作','Rubber stand and proposed companion'],['本宗经营条款','Conditions for this property']];
 card.append(sourceTable(head,rows.map(tr)),label(
  '这四宗公开年租与挂网底价相同；实际合同、交地、已付款和后续作物均未报告。年份为公告列出的定植或更新批次；不同批次没有面积分配，郁闭度为公告等级，不能换成百分比。原公告另有短矮作物、主作空间与保护胶园设施的条件，不作为全省法规。',
  'For these four properties, winning annual bids equal the listed starting bids. No executed contract, handover, payment or later cropping is evidenced. Dates describe reported planting cohorts, with no area by cohort. Canopy closure is an ordinal listing class. The original conditions on companion crops and protecting rubber facilities are property-specific, not provincial rules.','hn-subnotes'),
  links([['#h5115-rubber-understory-auction-sources','竞拍公告及口径','Auction notices and definitions']]));
 hosts.get('stage').append(card);
 methods.append(E('section',{id:'h5115-rubber-understory-auction-sources',class:'hn-plate'},[
  heading('h3',title[0],title[1]),label(basis[0],basis[1],'hn-subnotes'),
  ...rows.map(r=>E('div',{'data-h5115-source':r[0]},[
    links([[url(r),r[2][0]+' · 竞拍原页',r[2][1]+' · auction notice'],[url(r,true),'本宗原“重要揭示”','Original “Important disclosure”']]),
    r[0]==='17690'?label('平台此原页有时暂不可达。来源仍为该宗公开原页。','This original notice can be intermittently unavailable. The link still points to the official listing.','hn-subnotes'):''
  ])),
  links([['#h5115-rubber-understory-auctions','返回四宗数据','Return to the four properties']])
 ]));
}
