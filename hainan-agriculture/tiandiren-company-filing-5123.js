/* Selected company facts, separately attributed. No reproduction of filing tables. */
export const td5123={id:'h5123-tiandiren-company',sources:'h5123-tiandiren-sources',classification:'company-operating-case-not-regional-value'};
const half='https://pdf.dfcfw.com/pdf/H2_AN202108231511880819_1.pdf';
const annual='https://www.neeq.com.cn/disclosure/2022/2022-04-26/1650966802_666079.pdf';
const issuance='https://www.neeq.com.cn/disclosure/2021/2021-12-29/1640763079_007315.pdf';
const p=(u,n)=>u+'#page='+n;
export const td5123Facts=[
 ['half-pineapple-revenue','117,536,825.45',p(half,18),'cny'],
 ['full-pineapple-revenue','115,142,370.12',p(annual,20),'cny'],
 ['half-pineapple-harvest-area','5,748',p(issuance,7),'mu'],
 ['half-pineapple-selling-price','3.64',p(issuance,7),'cny-jin'],
 ['full-company-pineapple-planting-area','12,729.29',p(annual,57),'mu'],
 ['subsidiary-2017-banana-area','1,775.3',p(issuance,63),'mu'],
 ['subsidiary-2017-pineapple-area','277',p(issuance,63),'mu'],
 ['subsidiary-2020-banana-area','0',p(issuance,63),'mu'],
 ['subsidiary-2020-pineapple-area','7,349.76',p(issuance,63),'mu']
];
export function mountTd5123({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
 const {id,sources,classification}=td5123;
 const B=(z,e)=>E('span',{},lang(z,e));
 const X=(u,z,e)=>[u,z,e,{target:'_blank',rel:'noopener noreferrer'}];
 const date=(v)=>E('time',{datetime:v,class:'hn-sole-value'},v);
 const unit={cny:['元','CNY'],mu:['亩','mu'],'cny-jin':['元/斤','CNY/jin']};
 const figure=(i,withUnit)=>{const [key,value,url,u]=td5123Facts[i];return E('span',{
  'data-h5123-fact':key,class:'hn-td5123-value'
 },[valLink(url,value),...(withUnit?[' ',B(...unit[u])]:[])]);};
 const scope=['这是公司经营记录，不计入海南种植业产值或农户收益。','Company operating records, excluded from Hainan output and farm-income comparisons.'];
 const card=agTab('天地人凤梨：财报与种植记录','Tiandiren pineapple: filings and planted area',id,...scope);
 card.dataset.h5123Type=classification;
 const title=(z,e)=>heading('h3',z,e);
 const h=(z,e)=>E('th',{scope:'col'},lang(z,e));
 const r=(v)=>E('th',{scope:'row'},v);
 const v=(i,withUnit=false,extra={})=>E('td',extra,figure(i,withUnit));
 const table=(code,hs,rs,aria)=>E('table',{'data-h5123-table':code,class:'hn-td5123-table','aria-label':aria},[
  E('thead',{},E('tr',{},hs)),E('tbody',{},rs.map(([attrs,cells])=>E('tr',attrs,cells)))
 ]);
 const notice=label('全年原报数低于半年。两期重叠，不相加或推算下半年。','The full-year figure is lower. The periods overlap; do not add them or infer the second half.','hn-subnotes');
 notice.setAttribute('data-h5123-conflict','annual-below-h1-no-subtraction');
 const style=E('style',{},`
 #h5123-tiandiren-company .hn-td5123-heading{margin:.8rem 0 .25rem;font-size:1.04rem;line-height:1.32}
 #h5123-tiandiren-company .hn-td5123-table{width:100%;min-width:0;table-layout:fixed;margin:.28rem 0 .44rem;border-collapse:separate;border-spacing:0;line-height:1.28}
 #h5123-tiandiren-company .hn-td5123-table th,#h5123-tiandiren-company .hn-td5123-table td{padding:.42rem .52rem;vertical-align:middle;white-space:normal}
 #h5123-tiandiren-company .hn-td5123-table thead th{background:#edf4ee;color:#1d4734}
 #h5123-tiandiren-company .hn-td5123-table td{text-align:right}
 #h5123-tiandiren-company .hn-td5123-table th:first-child{text-align:left}
 #h5123-tiandiren-company .hn-td5123-table thead th:not(:first-child){text-align:right}
 #h5123-tiandiren-company .hn-td5123-value{display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums}
 #h5123-tiandiren-company .hn-td5123-table[data-h5123-table=subsidiary] thead th:nth-child(1){width:31%}
 #h5123-tiandiren-company .hn-td5123-table[data-h5123-table=operations] thead th:nth-child(1){width:56%}
 #h5123-tiandiren-company [data-h5123-conflict]{margin:.28rem 0;color:#77501e}
 @media(max-width:600px){
  #h5123-tiandiren-company .hn-td5123-table{font-size:.88rem}
  #h5123-tiandiren-company .hn-td5123-table th,#h5123-tiandiren-company .hn-td5123-table td{padding:.32rem .35rem}
 }
 `);
 const section=(z,e,child)=>{const x=heading('h4',z,e);x.classList.add('hn-td5123-heading');return [x,child];};
 const dates=['期别','Period'], m=['项目','Measure'];
 card.append(style,
  ...section('挂牌母公司凤梨营业收入','Consolidated pineapple revenue',
   table('revenue',[h('披露期','Reporting period'),h('收入（元）','Revenue (CNY)')],[
    [{},[r([date('2021'),' ',B('上半年（未审计）','first half (unaudited)')]),v(0)]],
    [{},[r(B('同年全年','Full year')),v(1)]]
   ],'母公司合并收入 / Consolidated revenue')),
  notice,
  ...section('挂牌公司披露的生产指标','Operating figures in listed-company filings',
   table('operations',[h(...m),h('原值','As reported')],[
    [{},[r(B('上半年凤梨采收面积','First-half pineapple harvested area')),v(2,true)]],
    [{},[r(B('上半年凤梨平均售价','First-half mean pineapple selling price')),v(3,true)]],
    [{},[r(B('年报凤梨种植面积','Annual reported pineapple planted area')),v(4,true)]],
   ],'挂牌公司披露的生产指标 / Operating figures in listed-company filings')),
  ...section('子公司天地海胶种植面积（亩）','Tiandi Haijiao subsidiary planted area (mu)',
   table('subsidiary',[h(...dates),h('香蕉','Banana'),h('凤梨','Pineapple')],[
    [{'data-h5123-entity-period':'subsidiary-2017'},[r(date('2017')),v(5),v(6)]],
    [{'data-h5123-entity-period':'subsidiary-2020'},[r(date('2020-12-31')),v(7,false,{'data-h5123-original-zero':'yes','title':'原明确为零 / Explicitly reported zero'}),v(8)]]
   ],'子公司种植面积 / Subsidiary planted area')),
  links([['#'+sources,'查看披露原页和比较限制','Original filings and comparison limits'],['#hn-data-workbench','返回图表工作台','Back to the chart workbench']])
 );
 hosts.get('economy').append(card);
 const ref=E('section',{class:'hn-plate',id:sources,'data-h5123-type':classification},[
  title('天地人公司个案：原披露、日期和版本','Tiandiren company case: original filings, dates and versions'),
  label(...scope,'hn-subnotes'),
  label('公司披露的营业收入不等于实际到账。全年凤梨收入低于半年，两份披露未解释差异，不倒算下半年。','Disclosed operating revenue is not cash received. The full-year pineapple figure is lower than the first-half figure; the two reports do not explain why. Do not infer second-half revenue.','hn-subnotes'),
  label('采收、种植与期末账面面积分别列报。此处引用的公司种植口径不替换资产附注另表。','Harvested area, planted area and the year-end book area are distinct. The reported operating area does not replace the separate biological-assets note.','hn-subnotes'),
  label('两个报告期的天地海胶面积只属子公司，不叠入挂牌母公司合并数据。发行说明书记录保显基地由香蕉改凤梨，不推算同一地块实际改种面积；表内香蕉的零为原明确值。','The two planted-area counts cover the subsidiary alone and are not added to the parent filings. The issuance statement notes a change from banana to pineapple at Baoxian; it does not give an area of the same plots converted. The banana zero is explicit in the filing.','hn-subnotes'),
  E('p',{},[date('2021-08-23'),' ',B('发行人半年度报告，经东方财富公开承载；报告标未审计。','Issuer’s interim report on the public Eastmoney archive. The report is unaudited.')]),
  links([X(p(half,18),'半年度按产品原页','Interim product-level source')]),
  E('p',{},[date('2022-04-26'),' ',B('全国股转系统公开年度报告（公告号见原）。','Annual filing on the National Equities Exchange and Quotations (see the filing for the announcement number).')]),
  links([X(p(annual,20),'全年按产品原页','Annual product-level source'),X(p(annual,57),'全年经营面积原页','Annual operating-area source'),X(p(annual,129),'期末生物资产另表','Separate year-end biological-assets note')]),
  E('p',{},[date('2021-12-29'),' ',B('全国股转系统定向发行说明书第三次修订。','Third revision of the directed-issuance filing on the National Equities Exchange and Quotations.')]),
  links([X(p(issuance,7),'上半年经营说明原页','Half-year operating discussion'),X(p(issuance,63),'子公司种植结构原页','Subsidiary planted-area source'),X(p(issuance,64),'保显基地报道原页','Baoxian crop-switch source')]),
  label('披露平台有时可能超时。此处保留原地址，仅列出可核的少量公司字段。','Disclosure platforms may occasionally time out. This page retains the original links and presents only a small set of verifiable company facts.','hn-subnotes'),
  links([['#'+id,'回到公司个案','Back to the company case']])
 ]);
 methods.append(ref);
}
