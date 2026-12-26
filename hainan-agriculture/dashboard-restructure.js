/* Data-first navigation over the existing public v5.32 source of truth. No chart is regenerated from a translated copy. */
import {preferredLanguage,watchLanguage} from '../src/display-language.js';
import {locatedMeasurements,scopeMeasurements} from './located-measurements.js';

const E=(tag,attrs={},children=[])=>{
  const el=document.createElement(tag);
  for(const [key,value] of Object.entries(attrs)) {
    if(key==='class')el.className=value;
    else if (value!==undefined&&value!==null)el.setAttribute(key,String(value));
  }
  el.append(...(Array.isArray(children)?children:[children]).filter(Boolean));
  return el;
};
const lang=(zh,en)=>[
  E('span',{'lang':'zh-CN','data-profile-copy':'zh',class:'hn-i18n'},zh),
  E('span',{'lang':'en','data-profile-copy':'en',class:'hn-i18n',hidden:''},en)
];
const heading=(level,zh,en,id)=>E(level,{id},lang(zh,en));
const label=(zh,en,cls)=>E('p',{class:cls},lang(zh,en));
const original=(id)=>document.getElementById(id);
const replace=(el,children)=>{el.textContent='';el.append(...children);};

const main=original('main'), root=document.documentElement;
const HAINAN_DASHBOARD_UI_VERSION=document.querySelector('meta[name="hainan-data-edition"]')?.content||'v5.35';
const legacyNav=document.querySelector('.nav'), origSources=original('sources'), edition=document.querySelector('.profile-source-notice');


function start(){
  const oldChildren=[...main.children];
  const dashboard=E('div',{class:'hn-panel',id:'dashboard','data-hn-view':'dashboard'});
  const records=E('div',{class:'hn-panel',id:'records','data-hn-view':'records'});
  const methods=E('div',{class:'hn-panel',id:'methods','data-hn-view':'methods'});
  const viewTabs=[
    ['dashboard','数据仪表盘','Data dashboard'],['records','完整数据表','Data tables'],['methods','口径与出处','Methods & sources']
  ];
  const rail=E('nav',{class:'hn-rail','aria-label':'数据仪表盘导航 / Dashboard navigation'});
  const viewSet=E('div',{class:'hn-mode-set'});
  viewTabs.forEach(([id,zh,en])=>viewSet.append(E('a',{href:'#'+id,'data-hn-open-view':id},lang(zh,en))));
  const print=legacyNav.querySelector('.print-btn');
  if(print)print.setAttribute('aria-label','打印或保存 PDF / Print or save PDF');
  rail.append(E('div',{class:'wrap'},[viewSet,print]));
  legacyNav.after(rail);
  main.prepend(dashboard,records,methods);

  const hero=document.querySelector('.hero');
  const previousBrand=hero?.querySelector('.masthead');
  const heroMain=hero?.querySelector('.hero-core>div');
  const previousTag=heroMain?.querySelector('.eyebrow');
  const previousDeck=heroMain?.querySelector('p');
  const primarySiteTitle=heroMain?.querySelector('h1');
  const version=HAINAN_DASHBOARD_UI_VERSION;
  if(primarySiteTitle){
    replace(primarySiteTitle,lang('海南农业数据库','Hainan agricultural database'));
    primarySiteTitle.after(E('span',{class:'hn-edition-tag','aria-label':'数据版本 / Data edition'},version));
  }
  const stats=document.querySelector('.hero .hero-stats');
  const kpi=E('aside',{class:'hn-kpi-grid',id:'hn-profile-highlights'},[
    heading('h3','两个比例：土地结构与种植业产值','Two shares: land use and crop-sector output'),stats
  ]);
  const topics=[
    ['all','全部图表','All charts'],
    ['crop','作物与年份','Crops & years'],
    ['economy','经济贡献','Economic output'],
    ['market','收购价格','Procurement prices'],
    ['territory','土地与区域','Land & places'],
    ['stage','树龄与生产阶段','Stand age & stages'],
    ['systems','农林复合','Agroforestry']
  ];
  const topicBar=E('div',{class:'hn-quick-filter',role:'group','aria-label':'图表专题 / Chart topics'});
  topics.forEach(([key,zh,en])=>topicBar.append(E('button',{type:'button','data-hn-topic-choice':key,'aria-pressed':key==='all'},lang(zh,en))));
  dashboard.append(topicBar);
  const topicConfig={
    crop:['tenyear'],
    economy:['economic-role','value'],
    market:['hnprice'],
    territory:['land'],
    stage:[],
    systems:['agro','priority'],
  };
  const hosts=new Map();
  for(const [key,ids] of Object.entries(topicConfig)){
    const host=E('div',{'data-hn-topic':key});
    hosts.set(key,host);
    dashboard.append(host);
    ids.forEach(id=>{const section=original(id); if(section)host.append(section);});
  }

  // Keep all original time-series filters and native listeners on their exact DOM nodes.
  function link(href,zh,en,extra={}){ return E('a',{href,...extra},lang(zh,en)); }
  function links(items){ return E('div',{class:'hn-chart-nav'},items.map(x=>link(...x))); }
  function navTo(zone,last,...xs) { zone?.append(links([[last,'打开完整数据表','Open the complete table'],...xs])); }
  const chartPanel=original('tenyear')?.querySelector('.v4-panel');
  const chart=chartPanel?.querySelector('.v4-figure'), originalChoices=chartPanel?.querySelector('.v4-choose');
  if(chart&&originalChoices){
    const filter=E('details',{class:'hn-chart-filter',id:'hn-series-choices'});
    filter.append(E('summary',{},lang('选择、清空或重置作物','Choose, clear or reset crops')),originalChoices);
    chartPanel.insertBefore(filter,chart.nextSibling);
    original('tenyear')?.querySelector('.v4-table-block')?.before(kpi);
    const figHead=chart.querySelector('header');
    const figTitle=chart.querySelector('#v4-chart-title');
    const action=link('#hn-series-choices','选作物','Choose crops',{class:'hn-crop-inline'});
    figTitle?.after(action);
    figHead?.classList.add('hn-crop-plot-heading');
    const options=E('div',{class:'hn-legend','aria-label':'已选择作物 / Selected crops'});
    original('v4-chart')?.after(options);
    const redrawLegend=()=>{
      const sel=[...originalChoices.querySelectorAll('label')].filter(label=>label.querySelector('input:checked'));
      const items=sel.map(box=>{
        const source=box.querySelector('input')?.value;
        if(!source)return null;
        const swatch=box.querySelector('i')?.style.getPropertyValue('--v4color');
        // Keep the live legend derived from the native UI (no new data or independent filtering).
        const marker=E('i',{style:'--hn-series:'+swatch,'aria-hidden':'true'});
        return E('span',{class:'hn-legend-entry'},[marker,source]);
      }).filter(Boolean);
      if(options.dataset.choices===items.map(x=>x.textContent).join(';'))return;
      options.dataset.choices=items.map(x=>x.textContent).join(';');
      replace(options,items);
    };
    originalChoices.addEventListener('change',redrawLegend);
    new MutationObserver(redrawLegend).observe(originalChoices,{childList:true,subtree:false});
    redrawLegend();
    mountLocalizedSnapshot();
  }
  navTo(hosts.get('crop'),'#v4-table',['#crops','官方分项原表','Official crop breakdown'],['#hn-located-measurements','本专题补充分项','Additional measurements']);
  hosts.get('crop').append(links([['#hn-accounting','计算与估计，不混入实测','Calculations and estimates, separate from observed data']]));
  navTo(hosts.get('economy'),'#h59-regional-values',['#h56-sector-brief','口径不同的作物产值','Crop values by definition'],['#hn-accounting','量价核算、估算及异口径','Calculations, projections, and scope differences']);
  navTo(hosts.get('market'),'#h57-sanya-mango-fgw',['#h525-farmchina-origin-monitoring','香蕉监测','Banana monitoring'],['#h526-rubber-moa-monitoring','天然橡胶月度原表','Monthly raw-rubber tables']);
  navTo(hosts.get('territory'),'#h58-statistics',['#crops','分作物官方面积与产量','Official area and production']);
  navTo(hosts.get('systems'),'#h57-selection',['#h515-field-sources','现场生产和经营记录','Field production and farm records'],['#hn-scope-ledger','试种、计划、报价和不同经营点','Trials, plans, quotes and other holdings']);
  const eco=original('h56-sector-brief');
  // Economics' heavy source table is still exactly that source table, now under data records.
  const ecoRecord=E('section',{id:'hn-economy-full',class:'v4 v4-economy'});
  if(eco){ecoRecord.append(eco);records.append(ecoRecord);}
  const age=original('h517-perennial-stage');
  const stage=E('section',{class:'hn-plate',id:'hn-stage-overview'});
  stage.append(heading('h3','橡胶定植年份：全省分组与同口径面积','Rubber planting cohorts: comparable province-wide areas'));
  stage.append(label('这张图展示的是定植年份组，不是割龄、开割率或预测生产阶段。其他作物、时期和类型分别保留在数据表。','This chart shows planting cohorts, not tapping age, tapping rates, or predicted stages. The original tables keep other crops and scopes separate.','hn-subnotes'));
  const ageRows=age?[...age.querySelector('table')?.tBodies?.[0]?.rows??[]]:[];
  const stageGrid=E('div',{class:'hn-swatches'});
  const series=ageRows.map(row=>{
    const cells=[...row.cells], name=cells[0], val=cells[1], pct=cells[2];
    const z=name?.querySelector('[data-profile-copy="zh"]')?.textContent??name?.textContent.trim()??'';
    const en=name?.querySelector('[data-profile-copy="en"]')?.textContent??z;
    const amount=val?.textContent.trim(), percent=pct?.textContent.trim(), href=val?.querySelector('a[href]')?.href;
    return {z,en,amount,percent,href};
  });
  for(const {z,en,amount,percent,href} of series){
    if(!/^\d+\.\d+$/.test(amount??'')||!/^\d+\.\d+$/.test(percent??'')||!href?.startsWith('https://'))continue;
    const yr=z.match(/^(\d{4}[–—-]\d{4})年定植$/u), prior=z.match(/^(\d{4})年及以前（原括注(\d+)年及以上）$/u);
    const text=E('span',{class:'metric'});
    if(yr&&en.includes(yr[1])){
      text.append(E('b',{class:'hn-sole-value'},yr[1]),' ',...lang('定植','planting'));
    }else if(prior&&en.includes(prior[1])&&en.includes(prior[2])){
      text.append(E('b',{class:'hn-sole-value'},'≤'+prior[1]),' ',...lang('定植；原标','planting; original label'),' ',E('span',{class:'hn-sole-value'},'≥'+prior[2]),' ',...lang('年','years'));
    }else text.append(...lang(z,en));
    const bar=E('span',{class:'bar',role:'presentation'},E('i',{style:'--fill:#577b5e;--w:'+Number(percent)+'%;'}));
    const val=E('a',{href,target:'_blank',rel:'noopener noreferrer',class:'end hn-sole-value',title:'原数与占比见同一原图 / Values and shares in the original figure'},[amount,E('small',{},percent+'%')]);
    stageGrid.append(E('div',{class:'chart-row'},[text,bar,val]));
  }
  const unit=E('p',{class:'hn-subnotes'},lang('面积单位：万亩；百分比为原表占同一全省总量。','Areas in units of 10,000 mu; percentages share one provincial denominator.'));
  stage.append(stageGrid,unit,links([['#h517-perennial-stage','打开所有树龄与阶段原表','Open all stand-age and stage tables']]));
  hosts.get('stage').append(stage);

  // Corporate certification boundary and specific plots are separate from the existing province cohorts.
  const fscPrimary='https://www.hirub.cn/14913.html';
  const fscMonitor='https://www.hirub.cn/14914.html';
  const fscLocal='https://www.hirub.cn/14621.html';
  const ying='https://onlinelibrary.wiley.com/doi/10.1002/ece3.74539';
  const wen='https://files.sciengine.com/pdfs/2095-1108/B409B06FBAE94A90B54D5A80B1E1D605.pdf';
  const deep=(url,phrase)=>url+'#:~:text='+encodeURIComponent(phrase);
  const launch={target:'_blank',rel:'noopener noreferrer'};
  const valLink=(url,txt)=>E('a',{href:url,...launch,class:'hn-sole-value'},txt);
  const agTab=(titleZ,titleE,id,descZ,descE)=>E('section',{class:'hn-plate',id},[
    heading('h3',titleZ,titleE),label(descZ,descE,'hn-subnotes')
  ]);
  const fscAge=agTab('海南橡胶集团认证经营域：乔木林龄组','Certified company holdings: age of all tree stands','h534-fsc-tree-age',
    '企业认证经营域内全部乔木林，含橡胶及其他树种。不是橡胶专属年龄、割龄或全省分布；组别沿用企业原报告。','All tree stands in the company’s certified holdings, including rubber and other species. These are not rubber-specific ages, tapping ages or province-wide estimates. Original age classes are retained.');
  fscAge.append(E('p',{class:'hn-subnotes'},[
    E('span',{class:'hn-sole-value'},'2022'), ' ',...lang('基年；经营口径','base year; reported scope'),' · ',
    valLink(deep(fscPrimary,'14家分公司所经营林地面积'),'14'),' ',...lang('家认证分公司','certified branches')
  ]));
  const cohortData=[
    ['幼龄林','Young','23005.1','22.4'],['中龄林','Middle-aged','10946.2','10.7'],
    ['近熟林','Near mature','10065.7','9.8'],['成熟林','Mature','23428.2','22.8'],
    ['过熟林','Overmature','35161.4','34.3']
  ];
  const ageGrid=E('div',{class:'hn-swatches','aria-label':'乔木林分龄组，占同一报告分母 / Share of all tree stands by age class'});
  for(const [z,e,ha,pct] of cohortData) {
    ageGrid.append(E('div',{class:'chart-row'},[
      E('span',{class:'metric'},lang(z,e)),
      E('span',{class:'bar','aria-hidden':'true'},E('i',{style:'--fill:#8f7144;--w:'+Number(pct)+'%;'})),
      E('a',{href:deep(fscPrimary,ha),...launch,class:'end hn-sole-value','data-hn-company-row':ha},[
        Number(ha).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}),E('small',{},pct+'%')
      ])
    ]));
  }
  fscAge.append(ageGrid,E('p',{class:'hn-subnotes'},[
    ...lang('单位公顷。乔木林面积','Hectares. Total tree stands'),' ',
    valLink(deep(fscPrimary,'乔木林共102606.5'),'102,606.5'),' · ',
    ...lang('其中橡胶面积（无分龄）','Rubber area (no age breakdown)'),' ',
    valLink(deep(fscPrimary,'橡胶面积98803.5'),'98,803.5')
  ]),label('各龄组原分项与原合计存在末位舍入差，均按原报告保留。','Original group areas and the published total differ by rounding; neither was adjusted.','hn-subnotes'),links([['#h534-age-source','看来源与口径','Sources and definitions']]));
  hosts.get('stage').append(fscAge);

  const observed=agTab('经营现场与样地：不要并入全省数据','Reported operations and plot observations, kept outside province totals','h534-real-production-sites',
    '企业年度干胶、林下实际经营例和试验样地为不同口径。各数值可打开原资料，不把地块面积与企业干胶相除。','Annual company dry rubber, observed understory operations and research plots use distinct scopes. Each value links to the source; plot area is not a denominator for company production.');
  const cases=[
    ['2022','认证范围实际干胶产量','Dry rubber reported in the certification scope','68,765','t',deep(fscMonitor,'68765')],
    ['2022–2023.05','八一分公司走访例：香蕉','Bayi field example: banana','1,288','mu',deep(fscMonitor,'种植香蕉1288亩')],
    ['2022–2023.05','西培分公司走访例：香蕉','Xipei field example: banana','208','mu',deep(fscMonitor,'种植香蕉208亩')],
    ['2022–2023.05','红林分公司走访例：香蕉','Honglin field example: banana','302.6','mu',deep(fscMonitor,'302.6亩')],
    ['2022–2023.05','中坤分公司走访例：益智','Zhongkun field example: Alpinia oxyphylla','150','mu',deep(fscMonitor,'种植益智150亩')],
    ['2022–2023.05','西达分公司走访例：食用菌','Xida field example: edible mushrooms','384','mu',deep(fscMonitor,'种植食用菌384亩')],
    ['2022–2023.05','西达分公司走访例：凤梨（南大、向阳）','Xida field example: pineapple (Nanda and Xiangyang)','539.8','mu',deep(fscMonitor,'种植凤梨539.8亩')],
    ['2021','八一橡胶林间作：甘蔗','Bayi rubber understory: sugarcane','466','mu',deep(fscLocal,'间种甘蔗466亩')],
    ['2021','八一橡胶林间作：南瓜','Bayi rubber understory: pumpkin','238','mu',deep(fscLocal,'南瓜238亩')],
    ['2023','鹦哥岭经营槟榔林的样地林龄','Age in managed areca plots at Yinggeling','19–20','years',deep(ying,'are commercial forests that have been managed')],
    ['2023','鹦哥岭已弃管槟榔林的样地林龄','Age in abandoned areca plots at Yinggeling','≈19','years',deep(ying,'were formerly commercial forests managed by local villagers')],
    ['2022','文昌花后观察中的槟榔树龄','Age of areca palms used for post-flowering observation in Wenchang','8','years',wen+'#page=2']
  ];
  const cap=E('thead');const trh=E('tr');
  [['时间','Period'],['现场及口径','Site and scope'],['原数','Published value']].forEach(([z,e])=>trh.append(E('th',{scope:'col'},lang(z,e))));
  cap.append(trh);
  const caseBody=E('tbody');
  const unitNames={mu:['亩','mu'],years:['年','years'],t:['吨','t']};
  for(const [time,z,e,n,u,url] of cases) {
    caseBody.append(E('tr',{},[
      E('td',{class:'hn-sole-value'},time),
      E('th',{scope:'row'},lang(z,e)),
      E('td',{},[valLink(url,n),' ',...lang(...unitNames[u])])
    ]));
  }
  observed.append(E('div',{class:'h57-scroll'},E('table',{class:'hn-located-table'},[cap,caseBody])),
    label('经营例的时间为报告调查窗，不代表每块地的调查日；不相加。鹦哥岭为样地对照、文昌为观测用植株；都不是槟榔起果年龄或省域比例。','The survey window is not a verified plot date, and the examples must not be added. The areca figures describe research plots and plants, not the first fruiting age or a provincial distribution.','hn-subnotes'),
    links([['#h534-age-source','看原始记录口径','Open source details']]));
  hosts.get('systems').append(observed);

  // Public policy quotas and a reported local planting are independent data collections.
  const planNotice25='https://agri.hainan.gov.cn/hnsnyt/xxgk/tzgg/xztz/202506/t20250625_3885823.html';
  const planNotice26='https://agri.hainan.gov.cn/hnsnyt/xxgk/tzgg/xztz/202607/t20260701_4102420.html';
  const baishaNotice='https://www.hainanfp.com/xinwen/2026/show-15315.html';
  const plan25=[
    ['72,800',deep(planNotice25,'72800')],
    ['210,600',deep(planNotice25,'210600.00')],
    ['11,000',deep(planNotice25,'11000.00')]
  ];
  const plan26=[
    ['30,000',deep(planNotice26,'30000')],
    ['179,900',deep(planNotice26,'179900.00')],
    ['7,497',deep(planNotice26,'7497.00')]
  ];
  const baishaArea=deep(baishaNotice,'267亩南椰薯标准化种植基地');
  const sourceTable=(columns,rows)=>{
    const th=E('tr',{},columns.map(([z,e])=>E('th',{scope:'col'},lang(z,e))));
    return E('div',{class:'h57-scroll'},E('table',{class:'hn-located-table'},[E('thead',{},th),E('tbody',{},rows)]));
  };
  const plans=agTab('橡胶更新与抚育：省级计划任务','Rubber replanting and upkeep: provincial plan targets','h535-rubber-plan',
    '海南省农业农村厅、财政厅附件原表。任务面积不是完成面积；资金是中央分配额，不是实际支出。','Original annexes from Hainan’s agriculture and finance departments. Areas are targets, not completed areas; funding is a central allocation, not expenditure.');
  const planRows=[
    ['2025',plan25,planNotice25,'2025-06-19'],
    ['2026',plan26,planNotice26,'2026-07-01']
  ].map(([year,metrics,notice,date])=>E('tr',{'data-hn-plan-year':year},[
    E('th',{scope:'row'},E('time',{datetime:String(year),class:'hn-sole-value'},year)),
    ...metrics.map(([val,href])=>E('td',{'data-hn-release-figure':'rubber-plan'},valLink(href,val))),
    E('td',{},[valLink(notice,date)])
  ]));
  plans.append(sourceTable([
    ['任务年度','Plan year'],['更新种植（亩）','Replanting / planting (mu)'],['抚育管理（亩）','Upkeep (mu)'],
    ['中央分配（万元）','Central allocation (CNY 10,000)'],['发布日','Publication date']
  ],planRows),label('后一年度的更新任务含新种植；抚育可重复覆盖先前定植地，不跨年加总。这里没有树龄、开割或产量数据。','Replanting in the later notice includes new planting. Upkeep can cover previously planted parcels, so do not sum across years. These figures do not measure tree age, tapping, or production.','hn-subnotes'),
    links([['#h535-sources','查看任务表和个案原出处','Open these original sources']]));
  hosts.get('territory').append(plans);
  stage.append(links([['#h535-rubber-plan','另看橡胶更新与抚育计划','View the separate rubber replanting plans']]));

  const baisha=agTab('胶园间作现场：白沙照明村','Rubber intercropping on the ground: Zhaoming, Baisha','h535-baisha-case',
    '白沙融媒体中心实地报道：七坊镇照明村在宽窄行橡胶下种植南椰薯，报道时已到收获期。','Baisha’s local media centre reported an established Nanyeshu tuber planting under rubber in alternating wide and narrow rows. Harvest season had begun when it was reported.');
  baisha.append(sourceTable([['报道日期','Reported date'],['地点与种植结构','Place and configuration'],['已建面积','Established area']],[
    E('tr',{'data-hn-site-case':'baisha-zhaoming'},[
      E('td',{},E('time',{datetime:'2026-02-24',class:'hn-sole-value'},'2026-02-24')),
      E('th',{scope:'row'},lang('白沙七坊镇照明村：宽窄行橡胶 × 南椰薯','Zhaoming village, Qifang, Baisha: rubber in wide and narrow rows × Nanyeshu tuber')),
      E('td',{'data-hn-release-figure':'baisha-case'},[valLink(baishaArea,'267'),' ',...lang('亩','mu')])
    ])
  ]),label('面积只指这一处已建南椰薯种植基地，不是白沙胶园间作总面积。报道的预期产值和务工机会不作实绩。','Area refers to this established tuber-growing site, not all rubber intercropping in Baisha. Expected output value and job opportunities are not observed results.','hn-subnotes'),
    links([['#h535-sources','查看来源与口径','Sources and definitions']]));
  hosts.get('systems').append(baisha);

  // v5.36: original table additions only. Keep observed events and model estimates apart.
  const localRubberSix='https://rdswxb.hainanu.edu.cn/fileRDSWXB/journal/article/rdswxb/2026/2/PDF/20240185-pan.pdf#page=2';
  const localRubberSeven=deep('https://castjournals.cast.org.cn/joweb/rdzwxb/CN/1276204434132701448','2004年种植，2011年开割');
  const lixinFirst=deep('https://ty.sanya.gov.cn/tyqsite/jrty/202609/2d3cf3a4854c45b2bc7ecdeeb782e338.shtml','204亩示范片区首批鲜果开收');
  const yucaiFirst=deep('https://agri.hainan.gov.cn/hnsnyt/ywdt/zwdt/202508/t20250801_3906178.html','约有25万株槟榔首次不同程度挂果');
  const arecaProv='https://www.hainan.gov.cn/hainan/tjgb/202602/c0b4affd6aaf4abda22466486cf4de43/files/faa1328e022c4a89924117280baa3321.pdf#page=7';
  const arecaBulletin='https://news.hndaily.cn/resfile/2026-02-25/005/hnrb20260225005.pdf#page=1';
  const nitrogenOrigin='https://www.plantnutrifert.org/cn/article/pdf/preview/10.11674/zwyf.2024202.pdf#page=7';
  const nitrogenMethod='https://www.plantnutrifert.org/cn/article/pdf/preview/10.11674/zwyf.2024202.pdf#page=4';
  const releaseVal=(href,value,key)=>E('td',{'data-hn-v536-value':key},valLink(href,value));

  const arecaChange=agTab('海南槟榔产量：公报同比','Hainan areca production: official year-on-year change','h536-areca-output-source',
    '面积、产量仍使用全省统计月报原行。这里仅增加公报同一产量指标的同比，不把收获面积、投产面积或种植面积混用。','The existing provincial bulletin remains the source for area and output. This adds only the year-on-year change in that output, without mixing harvested, bearing or planted areas.');
  arecaChange.append(sourceTable([['统计年','Year'],['指标','Measure'],['同比','Year-on-year']],[
    E('tr',{},[
      E('td',{},[valLink(arecaBulletin,'2025')]),
      E('th',{scope:'row'},lang('全省槟榔产量','Province-wide areca output')),
      releaseVal(arecaBulletin,'+7.2%','areca-yoy')
    ])
  ]),links([[arecaProv,'海南统计月报：收获面积与产量原表','Hainan statistical bulletin: harvested area and output'],['#h536-sources','查看来源与口径','Sources and definitions']]));
  hosts.get('crop').append(arecaChange);

  const nitrogen=agTab('海南作物每公顷施氮量：调查与模型','Nitrogen applied per hectare: survey and model estimates','h536-n-input',
    '李伟芳等原表选列。按纯氮计，单位为 kg N/ha。调查现状来自研究，模型定额是测算结果，不是实测投入、地块施肥处方或行政限额。','Selected rows from Li and colleagues’ original table. Units are kg N/ha. Survey estimates describe reported inputs; model quotas are neither observed applications nor field prescriptions or regulatory limits.');
  const nRows=[
    ['areca','槟榔','Areca',403,286],
    ['mango','芒果','Mango',254,240],
    ['banana','香蕉','Banana',805,689],
    ['pineapple','菠萝','Pineapple',921,515],
    ['lychee','荔枝','Lychee',344,415],
    ['longan','龙眼','Longan',791,309],
    ['pepper','胡椒','Black pepper',471,236]
  ];
  nitrogen.append(sourceTable([['作物','Crop'],['调查投入现状','Surveyed application'],['研究模型定额','Modelled quota']],
    nRows.map(([key,z,e,observed,quota])=>E('tr',{'data-hn-v536-crop':key},[
      E('th',{scope:'row'},lang(z,e)),
      releaseVal(nitrogenOrigin,observed,'observed-n'),
      releaseVal(nitrogenOrigin,quota,'modelled-n')
    ]))
  ),links([['#h536-sources','查看出处与定额计算说明','Sources and quota definitions']]));
  hosts.get('crop').append(nitrogen);

  const localRubber=agTab('儋州胶园：定植与首次开割记录','Danzhou rubber plots: planting and first tapping','h536-rubber-first-tapping',
    '两项研究记录的是两处实际样地，不能推作儋州或全省开割年龄或面积。','Two studies report two distinct field sites. These dates do not establish a tapping age or area for Danzhou or the province.');
  localRubber.append(sourceTable([['试验场地块','Research plot'],['定植年','Planting year'],['开始开割年','First tapping year']],[
    E('tr',{'data-hn-v536-plot':'six'},[
      E('th',{scope:'row'},[...lang('热科院儋州试验场六队，树位','CATAS Danzhou station, Team Six, tree location'),' ',valLink(localRubberSix,'6903')]),
      releaseVal(localRubberSix,'2002','planted'),releaseVal(localRubberSix,'2009','tapped')
    ]),
    E('tr',{'data-hn-v536-plot':'seven'},[
      E('th',{scope:'row'},lang('热科院儋州试验场七队，高、中产组样地','CATAS Danzhou station, Team Seven, high- and medium-yield study plots')),
      releaseVal(localRubberSeven,'2004','planted'),releaseVal(localRubberSeven,'2011','tapped')
    ])
  ]),links([['#h536-sources','查看两处样地的独立原出处','Separate original sources for both plots']]));
  hosts.get('stage').append(localRubber);

  const fieldStages=agTab('三亚林下经营：当期现场记录','Sanya understory sites: reported production milestones','h536-sanya-actual-stages',
    '两处地点的现场进度单列；不把初次挂果、首批采收或示范面积换算成年产量和利润。','These are reported milestones for two specific sites. First fruiting, first harvest and demonstration area are not converted into annual output or profit.');
  fieldStages.append(sourceTable([['现场组合','Field configuration'],['报道日期','Report date'],['实际报道的进度','Reported milestone']],[
    E('tr',{'data-hn-v536-site':'lixin'},[
      E('th',{scope:'row'},lang('天涯立新村：橡胶下种虎乳灵芝','Lixin, Tianya: tiger-milk mushroom under rubber')),
      releaseVal(lixinFirst,'2026-09-11','field-report-date'),
      E('td',{},[link(lixinFirst,'首批已开始采收','First batch harvest began',launch),' · ',...lang('同一示范片区，不重复计面积','Same demonstration site; no additional area counted')])
    ]),
    E('tr',{'data-hn-v536-site':'yucai'},[
      E('th',{scope:'row'},lang('三亚育才：榴莲、槟榔和低层凤梨','Yucai, Sanya: durian, areca and lower-layer pineapple')),
      releaseVal(yucaiFirst,'2025-08-01','field-report-date'),
      E('td',{'data-hn-v536-value':'first-fruiting'},[valLink(yucaiFirst,'≈250,000'),' ',...lang('株槟榔首次不同程度挂果（经营方报告）','areca palms fruited for the first time to varying degrees, according to the operator')])
    ])
  ]),links([['#h536-sources','查看现场报道原段','Original field reports']]));
  hosts.get('systems').append(fieldStages);



  const recordHead=E('div',{class:'hn-section-heading'},[
    heading('h2','完整数据表与原始记录','Complete data tables and records'),
    label('以下按主题收纳原表、调查与经营记录。各条保留统计范围、日期、产品状态和链接；原有交互不变。','Browse official tables, surveys and farm records by topic. Coverage, period, product form, source links and existing controls are retained.')
  ]);
  records.append(recordHead);
  records.append(links([['#h535-rubber-plan','橡胶更新与抚育原数表','Rubber replanting and upkeep figures'],['#h535-baisha-case','白沙照明村个案原数','Zhaoming field-case figure']]));

  records.append(links([
    ['#h536-areca-output-source','槟榔产量官方同比','Official areca output change'],
    ['#h536-n-input','作物施氮调查及模型值','Surveyed and modelled nitrogen data'],
    ['#h536-rubber-first-tapping','儋州两处胶园定植及开割','Planting and first tapping in two Danzhou plots'],
    ['#h536-sanya-actual-stages','三亚林下经营现场','Sanya understory milestones']
  ]));
  const cards=[
    ['crops','作物完整统计','Complete crop statistics','面积、产量、量纲与单位分列','Area, production and units kept separate'],
    ['hn-economy-full','经济数据与核算','Economic data and calculations','现价、公报、推算和报道分别列','Official values, calculations and reports remain separate'],
    ['h57-sanya-mango-fgw','三亚芒果日报','Sanya mango bulletins','当日和昨日对照、分品种、逐值来源','Same-day and previous-day comparison, cultivar and per-quote sources'],
    ['h517-perennial-stage','树龄与生产阶段','Stand age and production stages','定植、初次结果、开割、收获口径分开','Planting, first fruiting, tapping and harvest are distinct'],
    ['h57-selection','原有生产模式数据库','Production configurations','实种、示范、试验和地方资料','Plantings, demonstration, trials and local records'],
    ['h58-statistics','空间范围与地方样点','Local figures & site records','省、市县、经营点不合并','Province, locality and farm scopes are distinct']
  ];
  records.append(E('div',{class:'hn-summary-matrix'},cards.map(([id,z,en,nz,ne])=>E('a',{href:'#'+id},[E('strong',{},lang(z,en)),E('small',{},lang(nz,ne))]))));
  records.append(links([['#v4-table','在原图表筛选十年数据','Filter the ten-year data in the original chart'],['#hnprice','筛选、下载价格数据','Filter and export prices in their chart'],['#sources','到来源总登记','Open the source register'],['#hn-located-measurements','说明中的数值','Verified figures from notes'],['#hn-accounting','计算及其他口径','Calculations and other scopes']]));
  const migrated=E('section',{class:'hn-plate',id:'hn-located-measurements'});
  migrated.append(heading('h3','原说明中的分项数字','Located measurements from source notes'),
    label('已完成原位置校对的分项单独列数；栏目注明实际统计范围、时间和口径。点击数值查原资料。','Checked source-note measurements are separated into one value per record. Coverage, period and source scope remain explicit. Open any value to inspect its source.','hn-subnotes'));
  const t=E('table',{class:'hn-located-table'}), hdr=E('thead'), rowHeader=E('tr');
  [['指标','Measure'],['时间','Period'],['数值','Value'],['统计范围与口径','Coverage and definition'],['原记录','Source context']].forEach(([z,e])=>rowHeader.append(E('th',{scope:'col'},lang(z,e))));
  hdr.append(rowHeader);t.append(hdr);
  const tb=E('tbody'); t.append(tb);
  const measureControls=E('div',{class:'hn-record-actions'});
  const filterMeasure=E('select',{id:'hn-measure-topic','aria-label':'选择数值专题 / Filter measurements by topic'});
  for(const [key,z,e] of topics){
    const option=E('option',{value:key,'data-name-zh':z,'data-name-en':e},z);filterMeasure.append(option);
  }
  const measureCsv=E('button',{type:'button',id:'hn-measure-csv'},lang('下载筛选数据 CSV','Download filtered records (CSV)'));
  const measureCount=E('output',{'aria-live':'polite'});
  const getMeasureData=()=>locatedMeasurements.filter(x=>filterMeasure.value==='all'||x.topic===filterMeasure.value);
  function describeMeasureCount(){
    const mode=document.querySelector('.profile-bar')?.dataset.mode??preferredLanguage(), n=getMeasureData().length;
    measureCount.textContent=mode==='en'?n+' records':mode==='both'?n+' 条 / records':n+' 条数据';
    filterMeasure.querySelectorAll('option').forEach(o=>{o.textContent=mode==='en'?o.dataset.nameEn:mode==='both'?o.dataset.nameZh+' / '+o.dataset.nameEn:o.dataset.nameZh;});
  }
  filterMeasure.addEventListener('change',()=>{
    for(const tr of tb.rows)tr.hidden=filterMeasure.value!=='all'&&tr.dataset.hnLocatedTopic!==filterMeasure.value;
    describeMeasureCount();
  });
  measureCsv.addEventListener('click',()=>{
    const esc=x=>'"'+String(x).replace(/"/g,'""')+'"';
    const head=['id','topic','period','indicator_zh','indicator_en','display_value','unit_original','unit_en','definition_zh','definition_en','source_url','secondary_source_url','original_anchor'];
    const rows=getMeasureData().map(m=>[m.id,m.topic,m.time,m.zh,m.en,m.number,m.unit,m.enUnit,m.geoZh,m.geoEn,m.url,m.secondaryURL??'',m.ancestor]);
    const link=document.createElement('a');const url=URL.createObjectURL(new Blob(['\uFEFF',[head,...rows].map(row=>row.map(esc).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    link.href=url;link.download='hainan-located-source-measurements.csv';link.hidden=true;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  });
  measureControls.append(E('label',{for:'hn-measure-topic'},lang('筛选此表','Filter this table')),filterMeasure,measureCsv,measureCount);
  migrated.append(measureControls);
  for(const m of locatedMeasurements) {
    const figure=E('a',{href:m.url,target:'_blank',rel:'noopener noreferrer','data-hn-confirmed-value':m.id},[m.number,' ',E('span',{class:'hn-primary-unit','data-profile-copy':'zh',lang:'zh-CN'},m.unit),
      E('span',{class:'hn-alternate-unit','data-profile-copy':'en',lang:'en',hidden:''},m.enUnit)]);
    tb.append(E('tr',{'data-hn-located-id':m.id,'data-hn-located-topic':m.topic},[
      E('th',{scope:'row'},lang(m.zh,m.en)),E('td',{},m.time),E('td',{class:'hn-sole-value'},figure),
      E('td',{},lang(m.geoZh,m.geoEn)),E('td',{},[link('#'+m.ancestor,'原记录','Original record'),m.secondaryURL?link(m.secondaryURL,'另一个分母原表','Provincial denominator table',{target:'_blank',rel:'noopener noreferrer',class:'hn-secondary-source'}):null])
    ]));
  }
  const measureMenu=E('details',{class:'hn-data-fold',open:''});
  measureMenu.append(E('summary',{},lang('查看已核原数与来源','View verified figures and sources')),E('div',{class:'h57-scroll'},t));
  migrated.append(measureMenu);records.append(migrated);

  const accounting=E('section',{class:'hn-plate',id:'hn-accounting'});
  accounting.append(heading('h3','计算表、估计与其他口径','Calculations, estimates and other scopes'),
    label('量价乘积、监测估值、预测和原刊差异不与正式实测合并。展开原计算卡可以看到入参、公式和各自的原表。','Outputs calculated from prices and volumes, projections and differences between source figures are not combined with observed estimates. Open each original calculation for its inputs, formula and source rows.','hn-subnotes'));
  const calculations=[
    ['#h57-calc-rub-2024','天然橡胶折干价×产量','Rubber: dry-basis price × volume','全省统计产量与可用月值平均；不是统计一产','Provincial volume and reported-month prices; not official primary output'],
    ['#h57-calc-rub-2025','天然橡胶次年估算','Rubber: the next year’s calculation','缺月份不补齐、按原有效月份核价','Uses valid months only; missing prices remain missing'],
    ['#h57-calc-bb-2024','#','Bananas: annual output × benchmark price','与逐月直接监测量分开','Separate from using monthly monitored volumes'],
    ['#h57-calc-bb-2025','香蕉：后一年产量×价格','Bananas: later annual output × price','分母仍是年度统计产量；价格监测另列','Annual total remains the volume basis; monitored prices stand separately'],
    ['#h57-calc-bb-2024-mon','香蕉：逐月监测估值','Bananas: estimated value of monitored months','各已报月量乘对应收购价，加总而不补零','Multiply each reported month’s volume and price; never fill gaps with zero'],
    ['#h57-calc-bb-2025-mon','香蕉：后一年逐月核算','Bananas: subsequent monthly estimate','每月原始量价、口径和来源','Original volume, price, definitions and sources by month'],
    ['#h57-calc-bb-2026-mon','香蕉：待年度完整的监测估值','Bananas: monitored estimate for an incomplete year','仅已有可匹配记录，不能归为全年统计','Matched records only; not a complete annual statistic'],
    ['#h510-banana-aggregation','香蕉：全年监测加权和汇总方法','Bananas: weights and annual monitoring aggregation','Σ（月量×月价）、以总监测量加权；不等同全省产值','Sum of monthly volume × price, weighted by monitored volume only'],
    ['#h510-banana-sensitivity','香蕉：来源差异与敏感性','Bananas: source differences and sensitivity','并列月价矛盾及不变的原系列','Keeps differing monthly quotes and the unchanged original series'],
    ['#h510-all-banana-inputs','香蕉：逐月计算入参','Bananas: monthly inputs table and formulas','含产量、价格、逐月估值和直接出处','Volume, price, monthly estimates and source links'],
    ['#h515-ban-budget','海南巴西蕉：亩均示例','Hainan Cavendish: illustrative per-mu budget','来源原设株数、株产及价格；不是直接收支调查','Published assumptions on plants, yield and price; not a ledger survey'],
    ['#h511-calc-hn-dz-hongxing-rubber-cassava-peanut-2022','胶下木薯／花生实际物量与单位换算','Under-rubber cassava and groundnuts: quantities and conversions','原物量和换算公式可分读；无利润推断','Original quantities and unit conversions, not estimates of profit'],
    ['#h511-calc-hn-dz-hongxing-rubber-cassava-maize-2022','胶下木薯／玉米实际物量与单位换算','Under-rubber cassava and maize: quantities and conversions','另一组合原样，勿与上条合并','A distinct configuration; do not combine with the other one'],
    ['#h57-selection','样区筛选中的面积、产量、经济值与适用性','Field-site screening: area, output, economics and applicability','基本量及口径逐行，筛选规则不是农户实测','Basic quantities and definitions by record; selection criteria are not farm observations']
  ];
  calculations[2][1]='香蕉：全年产量×参照价格';
  // Exact summaries from the pinned original index; this is a lookup, not a new estimate.
  const calcOriginalDisplay={'#h57-calc-rub-2024':'56.69','#h57-calc-rub-2025':'50.43','#h57-calc-bb-2024':'34.25','#h57-calc-bb-2025':'38.50','#h57-calc-bb-2024-mon':'42.535','#h57-calc-bb-2025-mon':'41.402','#h57-calc-bb-2026-mon':'36.329','#h510-banana-sensitivity':'38.05'};
  const calcPeriods={'#h57-calc-rub-2024':'2024','#h57-calc-rub-2025':'2025','#h57-calc-bb-2024':'2024','#h57-calc-bb-2025':'2025','#h57-calc-bb-2024-mon':'2024','#h57-calc-bb-2025-mon':'2025','#h57-calc-bb-2026-mon':'2026-01 – 2026-10','#h510-banana-sensitivity':'2025'};
  const calcTable=E('table',{class:'hn-located-table hn-compact-table'}), calcHead=E('thead'), calcTr=E('tr');
  [['原计算','Original calculation'],['时间','Period'],['计算值','Calculated value'],['边界','Interpretation'],['源和入参','Sources and inputs']].forEach(([z,en])=>calcTr.append(E('th',{scope:'col'},lang(z,en))));
  calcHead.append(calcTr);calcTable.append(calcHead);const calcBody=E('tbody');calcTable.append(calcBody);
  for(const [url,z,en,sz,se] of calculations){
    const block=original(url.slice(1));if(!block)continue;
    const originalSummary=block.querySelector(':scope > summary');
    const texts=originalSummary?[...originalSummary.querySelectorAll('[data-profile-copy],[data-h511-shared-value]')].map(el=>el.textContent.trim()):[];
    if(originalSummary)texts.push(originalSummary.textContent.trim());
    const token=text=>text.match(/^([\d.]+)(?:亿元：.*)?$/u)?.[1];
    // Seven source card summaries already consolidate both languages into a shared value.
    const individual=texts.slice(0,-1).map(token).filter(v=>v&&/^\d+(?:\.\d+)?$/.test(v)&&v.length<9);
    const whole=token(texts[texts.length-1]??'');
    const distinct=new Set(individual.length?individual:whole?[whole]:[]);
    const summary=calcPeriods[url]?calcOriginalDisplay[url]??'': '';
    if(summary&&distinct.size===1&&Number([...distinct][0])!==Number(summary))console.warn('Original calculated-value summary label changed:',url);

    const value=summary?E('a',{href:url,class:'hn-sole-value','data-hn-calc-value':url.slice(1)},[summary,' ',E('span',{class:'hn-primary-unit','data-profile-copy':'zh',lang:'zh-CN'},'亿元'),E('span',{class:'hn-alternate-unit','data-profile-copy':'en',lang:'en',hidden:''},'×100 million CNY')]):E('span',{},lang('见原计算表','See original table'));
    calcBody.append(E('tr',{},[E('th',{scope:'row'},lang(z,en)),E('td',{class:'hn-sole-value'},calcPeriods[url]??'—'),E('td',{},value),E('td',{},lang(sz,se)),E('td',{},link(url,'打开原计算表','Open original calculation'))]));
  }
  accounting.append(E('div',{class:'h57-scroll'},calcTable));
  const scoped=E('section',{class:'hn-plate',id:'hn-scope-ledger'},[
    heading('h3','预测、不同样区、报价与原数差异','Projections, other sites, quotes and differing figures'),
    label('这些记录没有合入主图或观察值。保留时间与范围不同的数字，点击数值跳原文，点击最后一列看原记录。','These records do not enter the primary chart series. Different times and scopes stay separate: open a value for its source or use the last column to inspect the original record.','hn-subnotes')
  ]);
  const scopeLabels={
    all:['全部副口径','All non-comparable records'],estimate:['规划或估计','Plans or estimates'],
    reference:['参考规格或报价','Reference values or quotes'],separate:['另一经营或样本','Other holding or sample'],
    conflict:['原报与复算不闭合','Inconsistent printing and recalculation'],derived:['派生计算','Derived figures']
  };
  const scopeSelector=E('select',{id:'hn-scope-filter','aria-label':'选择保留口径 / Filter by scope'});
  const scopeCount=E('output',{id:'hn-scope-count','aria-live':'polite'});
  const chooseScope=E('div',{class:'hn-record-actions'},[E('label',{for:'hn-scope-filter'},lang('筛选保留口径','Filter scope')),scopeSelector,scopeCount]);
  for(const [k,[z,en]] of Object.entries(scopeLabels))scopeSelector.append(E('option',{value:k,'data-label-zh':z,'data-label-en':en},z));
  const scopeTable=E('table',{class:'hn-located-table'}), scopeHead=E('thead'), scopeTr=E('tr');
  [['指标','Measure'],['时间','Period'],['状态','Status'],['原数／分录','Value or paired values'],['适用边界','Scope'],['原记录','Original record']].forEach(([z,en])=>scopeTr.append(E('th',{scope:'col'},lang(z,en))));
  scopeHead.append(scopeTr);scopeTable.append(scopeHead);const scopeBody=E('tbody');scopeTable.append(scopeBody);
  for(const r of scopeMeasurements){
    const n=E('a',{href:r.url,target:'_blank',rel:'noopener noreferrer',class:'hn-sole-value','data-hn-scope-num':r.id},[r.number,' ',E('span',{class:'hn-primary-unit','data-profile-copy':'zh',lang:'zh-CN'},r.unit),E('span',{class:'hn-alternate-unit','data-profile-copy':'en',lang:'en',hidden:''},r.enUnit)]);
    scopeBody.append(E('tr',{'data-hn-scope-entry':r.id,'data-hn-scope-kind':r.basis},[E('th',{scope:'row'},lang(r.zh,r.en)),E('td',{class:'hn-sole-value'},r.period??'—'),E('td',{},lang(...scopeLabels[r.basis])),E('td',{},n),E('td',{},lang(r.geoZh,r.geoEn)),E('td',{},link('#'+r.ancestor,'原记录','Original record'))]));
  }
  function refreshScope(mode){
    let count=0;for(const tr of scopeBody.rows){
      tr.hidden=scopeSelector.value!=='all'&&scopeSelector.value!==tr.dataset.hnScopeKind;
      if(!tr.hidden)count++;
    }
    scopeCount.textContent=count+(mode==='en'?' records':mode==='both'?' 条 / records':' 条原范围记录');
    for(const o of scopeSelector.options)o.textContent=mode==='en'?o.dataset.labelEn:mode==='both'?o.dataset.labelZh+' / '+o.dataset.labelEn:o.dataset.labelZh;
  }
  scopeSelector.addEventListener('change',()=>refreshScope(preferredLanguage()));
  scoped.append(chooseScope,E('div',{class:'h57-scroll'},scopeTable));
  accounting.append(scoped);records.append(accounting);
  const recordHolder=E('div',{class:'hn-original-records'});
  records.insertBefore(recordHolder,migrated);
  const cfg=[
    [ecoRecord,'分作物经济贡献与口径','Crop output and accounting definitions'],
    ['crops','作物原表：分项统计','Official crop categories'],
    ['h517-perennial-stage','多年生作物：树龄与生产阶段','Perennial crops: age and production stages'],
    ['h57-selection','作物与现场经营组合','Crops and observed farm configurations'],
    ['h58-statistics','同期统计与地方原表','Comparable periods and local statistics'],
    ['h59-data-access','农场、区域实况与资料渠道','Farm observations and data access'],
    ['h59-regional-values','地方及报道原口径产值','Local values and reporting scopes'],
    ['h511-economics','现场交易、案例与价值','Transactions, cases and economic data'],
    ['h512-economics','经济资料与地区补充','Additional economic and regional records'],
    ['h516-local-and-data','地方现场与现行阶段','Local production status'],
    ['h515-field-sources','作物实种与林下经营','Observed crops and understory production'],
    ['h514-field-source','现场证据与初期大小','Field evidence and original extent'],
    ['h513-field-economics','作物、报价和经营记录','Crops, prices and farm data'],
    ['h510-banana','香蕉同口径监测与独立估算','Banana monitoring and separate estimates']
  ];
  function recordSection(sec,z,en) {
    if(!sec)return;
    const box=E('details',{'data-hn-record':sec.id});
    box.append(E('summary',{},lang(z,en)),sec);recordHolder.append(box);
  }
  cfg.forEach(([id,z,en])=>recordSection(typeof id==='string'?original(id):id,z,en));

  const mh=E('div',{class:'hn-section-heading'},[
    heading('h2','统计口径、方法与原始出处','Definitions, methods & original sources'),
    label('按原发布的地域、时间、单位和产品状态使用数据；估算、收购报价、实际成交和全产业链产值不能互换。','Keep every measure with its published geography, period, unit and product form. Estimates, quotes, transactions and whole-chain values are not interchangeable.')
  ]);
  methods.append(mh,edition);
  const stageSources=agTab('企业林龄、干胶与槟榔样地的出处','Sources for company age, dry rubber and areca plots','h534-age-source',
    '企业监测摘要重复列出同龄组，年龄图只记方案摘要一次。生产总量与地块不混，生产目标另不作实绩。','The monitoring summary repeats the same cohorts; the chart credits them once. Production totals and local sites are not merged, and targets are excluded from observations.');
  stageSources.append(links([
    [deep(fscPrimary,'乔木林按龄组结构划分'),'经营方案摘要 §2.2.3','Management-plan summary, section 2.2.3'],
    [deep(fscMonitor,'68765'),'森林监测：干胶实际产量','Forest monitoring: actual dry rubber production'],
    [deep(fscMonitor,'森林认证工作小组通过走访了解到'),'森林监测：真实林下经营走访','Forest monitoring: observed understory operations'],
    [deep(fscLocal,'间种甘蔗466亩'),'八一基地原项','Bayi branch original record'],
    [deep(ying,'Plot Set-Up and Survey'),'鹦哥岭论文原方法 §2.2','Yinggeling paper, methods section 2.2'],
    [wen+'#page=2','文昌论文原对象与方法','Wenchang paper, original subjects and methods']
  ]));

  stageSources.append(E('p',{class:'hn-subnotes'},[
    ...lang('同域橡胶面积原稿互异：经营方案写','Rubber area differs between the original records: the management plan prints'),' ',
    valLink(deep(fscPrimary,'橡胶面积98803.5'),'98,803.5'),' ',...lang('公顷；监测摘要写','hectares; the monitoring summary prints'),' ',
    valLink(deep(fscMonitor,'橡胶树9880.35'),'9,880.35'),' ',...lang('公顷。后者仅作来源冲突保留，不混龄组或产量。','hectares. The second value is preserved as a source conflict and is not used for age or output.')
  ]));
  methods.append(stageSources);
  const localPlanSources=agTab('省级橡胶任务与白沙间作：来源','Sources: provincial rubber plans and Baisha intercropping','h535-sources',
    '两份政府原表为中央资金及任务分配表；白沙为县融媒体署名的现场报道。两者不相加，也不修改已有龄组、收获和投产记录。','The two government annexes report central allocations and assigned tasks. The separate Baisha report documents one field site. None is combined with age, harvest, or bearing-area records.');
  localPlanSources.append(links([
    [deep(planNotice25,'210600.00'),'较早一年度：两厅通知与原表合计行','Earlier plan: joint notice and annex totals'],
    [deep(planNotice26,'179900.00'),'后一年度：两厅通知与原表合计行','Later plan: joint notice and annex totals'],
    [baishaArea,'白沙融媒体：照明村实建基地原段','Baisha media centre: original paragraph on the established base'],
    ['#h535-rubber-plan','回到任务原数表','Return to the plan figures'],
    ['#h535-baisha-case','回到现场面积表','Return to the field-case figure']
  ]));
  methods.append(localPlanSources);

  const v536Sources=agTab('本批新增原始资料：作物与现场','Original sources for crop and site records','h536-sources',
    '省级槟榔月报和公报此表未注明产量鲜干，不能乘鲜果价格。胶园时点和三亚现场不代表全省；研究氮肥定额与调查投入是不同口径。','The provincial areca tables do not specify fresh or dry product, so the output is not multiplied by fresh fruit prices. Local rubber and Sanya records are not province-wide. Study-modelled nitrogen quotas are separate from surveyed applications.');
  v536Sources.append(links([
    [arecaProv,'省统计月报：槟榔收获面积及产量','Provincial statistical bulletin: areca harvested area and output'],
    [arecaBulletin,'省统计公报：槟榔产量及同比原表','Provincial communiqué: original areca output and change'],
    [localRubberSix,'儋州试验场六队：王梦月等原方法','Danzhou Team Six: Wang et al., original methods'],
    [localRubberSeven,'儋州试验场七队：詹杉等原方法','Danzhou Team Seven: Zhan et al., original methods'],
    [lixinFirst,'天涯区政府转载：立新村首批采收原段','Tianya district government: original Lixin harvest report'],
    [yucaiFirst,'海南省农业农村厅：育才槟榔首次挂果原段','Hainan agriculture department: original Yucai fruiting report'],
    [nitrogenOrigin,'李伟芳等：施氮调查与模型定额原表','Li et al.: original survey and modelled quota table'],
    [nitrogenMethod,'李伟芳等：定额估算与统计方法','Li et al.: quota estimation and statistical methods']
  ]),links([
    ['#h536-areca-output-source','回到槟榔数据','Return to areca data'],
    ['#h536-n-input','回到施氮数据','Return to nitrogen figures'],
    ['#h536-rubber-first-tapping','回到开割记录','Return to tapping records'],
    ['#h536-sanya-actual-stages','回到三亚现场','Return to Sanya milestones']
  ]));
  methods.append(v536Sources);

  const formerProfile=E('details',{class:'hn-plate',id:'hn-former-profile-header'},[
    E('summary',{},lang('原页面标题与专题目录','Original page headings and topic index')),
    previousBrand,previousTag,previousDeck,legacyNav
  ]);
  legacyNav.classList.add('hn-original-shortcuts');
  methods.append(formerProfile);
  const existingRead=original('tenyear')?.querySelector('.v4-read'), existingMethod=original('tenyear')?.querySelector('.v4-lede');
  if(existingRead||existingMethod){
    const sourceRead=E('article',{class:'hn-plate',id:'hn-method-crop-reading'});
    sourceRead.append(heading('h3','十年作物图如何阅读','How to read the ten-year crop series'));
    if(existingMethod)sourceRead.append(existingMethod);
    if(existingRead)sourceRead.append(existingRead);
    sourceRead.append(links([['#tenyear','返回作物图表','Return to crop charts']]));
    methods.append(sourceRead);
  }
  const cropHeader=original('tenyear')?.querySelector(':scope > .v4-header');
  if(cropHeader){
    const h=cropHeader.querySelector('h2');
    if(h)replace(h,lang('近十年主要作物','Major crops over ten years'));
    cropHeader.append(link('#hn-method-crop-reading','口径说明','Definitions',{class:'hn-crop-method'}));
  }

  const scopes=[
    ['#tenyear','面积、物量与经济序列','Area, volume and price-basis series','用同作物、同统计期和同收获口径比较。缺年不插值。','Compare the same crop, period and harvested-area definition. Gaps are not interpolated.'],
    ['#economic-role','不同产值的分母','Output denominators','全省农业总产值、种植业、热作和地方报道分别使用，不与增加值混称。','Keep province-wide agricultural output, crop output, tropical-crop output and local reports distinct from value added.'],
    ['#h57-sanya-mango-fgw','官方报价与采购成交','Official quotes and completed purchases','来源原列当日、昨日对照和实际发布时点。不能把监测值写作农户售价、收入或毛利。','The bulletin labels same-day and previous-day observations and its publication time. Quotes do not prove a sale, receipts or margin.'],
    ['#h517-perennial-stage','树龄、阶段与状态','Age, stage and production status','实际树龄、组龄、割龄与本季是否采收是不同变量；统计、估计与历史数据分别保留。','Tree age, cohort age, tapping age and harvest status are different. Statistics, estimates and historical figures remain separate.'],
    ['#h57-selection','农林复合现场与调查线索','Field evidence and sampling leads','实际已种、拟种、合作协议、估收及原地记录逐项分开，不能加总为省域面积。','Separate observed planting, plans, agreements, forecasts and records; do not add them up as provincial totals.']
  ];
  for(const [href,z,en,nz,ne] of scopes){
    methods.append(E('article',{class:'hn-plate'},[heading('h3',z,en),label(nz,ne,'hn-subnotes'),links([[href,'查看对应图表和直接原文','Open the associated figures and exact sources']])]));
  }
  const hold=E('details',{class:'hn-plate',id:'hn-original-source-on-hold'},[
    E('summary',{},lang('待原表复核：胶园宽窄行与常规行','Source check pending: double versus single rubber rows')),
    label('现有说明保留原报所引数值与出处。作者机构确认研究身份和实际配置，但公开入口本次未核到正式产量对照表；不将数字列入本次可靠的新测值，也不作为保产结论。','The existing note retains its figures and attribution. The authors’ institute identifies the study and treatments, but the primary yield comparison table was not available for verification. The values are not promoted into the verified dataset or a yield-protection claim.','hn-subnotes'),
    links([['https://doi.org/10.1016/j.jclepro.2020.121493','论文正式入口','Publisher record'],['https://www.catasrri.cn/contents/3612/210759.html','作者机构官方成果页','Official author-institute page'],['#v3-rec','原说明','Existing note']])
  ]);
  methods.append(hold,origSources);
  // Keep any future original content that does not yet have an explicit dashboard slot.
  for(const el of oldChildren){
    if(el?.parentElement!==main||el===dashboard||el===records||el===methods)continue;
    recordSection(el,'其他原始资料','Additional original data');
  }

  const search=E('input',{type:'search',id:'hn-record-query',autocomplete:'off','aria-label':'搜索表格与记录 / Search data tables and records'});
  const clear=E('button',{type:'button'},lang('清除','Clear'));
  const status=E('output',{id:'hn-record-search-status','aria-live':'polite'});
  const row=E('div',{class:'hn-record-actions'},[E('label',{for:'hn-record-query'},lang('查找数据专题','Find a data topic')),search,clear,status]);
  recordHolder.before(row);
  let language=preferredLanguage();
  const recordIndex=[...recordHolder.children].map(el=>[el,el.textContent.toLocaleLowerCase()]);
  function filterRecords() {
    const q=search.value.trim().toLocaleLowerCase();
    let found=0;
    for(const [el,data] of recordIndex){
      const foundText=!q||data.includes(q);
      el.hidden=!foundText;found+=Number(foundText);
    }
    status.textContent=!q?'':language==='en'?found+' groups':language==='both'?found+' 个专题 / groups':found+' 个专题';
  }
  search.addEventListener('input',filterRecords);
  clear.addEventListener('click',()=>{search.value='';filterRecords();search.focus();});

  const topicState={current:'all'};
  function chooseTopic(key){
    topicState.current=key;
    for(const [k,node] of hosts)node.hidden=key!=='all'&&k!==key;
    topicBar.querySelectorAll('[data-hn-topic-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.hnTopicChoice===key)));
  }
  topicBar.addEventListener('click',e=>{
    const key=e.target.closest('button[data-hn-topic-choice]')?.dataset.hnTopicChoice;
    if(!key)return;
    chooseTopic(key);
  });
  const panels={dashboard,records,methods};
  function navigate(shouldScroll=true) {
    let id=''; try{id=decodeURIComponent(window.location.hash.slice(1));}catch{}
    const target=id?original(id):null;
    const isPanel=Object.prototype.hasOwnProperty.call(panels,id);
    const section=target?.closest('[data-hn-view]')?.dataset.hnView??'dashboard';
    const view=isPanel?id:section;
    for(const [name,node] of Object.entries(panels))node.hidden=name!==view;
    rail.querySelectorAll('[data-hn-open-view]').forEach(x=>x.setAttribute('aria-current',x.dataset.hnOpenView===view?'page':'false'));
    if(target){
      if(target.closest('[data-hn-record]')?.hidden){search.value='';filterRecords();}
      if(target.closest('[data-hn-topic]')?.hidden)chooseTopic(target.closest('[data-hn-topic]').dataset.hnTopic);
      if(!isPanel)for(let el=target;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
      if(shouldScroll&&id!=='top')requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(isPanel)window.scrollTo(0,0);else target.scrollIntoView({block:'start',behavior:'auto'});
      }));
    }
  }
  window.addEventListener('hashchange',()=>navigate(true));
  root.dataset.hnUi='dashboard';
  navigate(Boolean(location.hash));

  buildBilingualNumbers();
  function changed(next){
    language=next;root.classList.toggle('hn-copy-shared',language==='both');
    for(const el of document.querySelectorAll('.hn-i18n,.hn-primary-unit,.hn-alternate-unit')){
      el.hidden=next!=='both'&&el.dataset.profileCopy!==next;
    }
    filterRecords();describeMeasureCount();refreshScope(next);
  }
  changed(language);watchLanguage(changed);
  const profileBar=document.querySelector('.profile-bar');
  if(profileBar) new MutationObserver(()=>{
    const mode=profileBar.dataset.mode;
    if(mode&&mode!==language)changed(mode);
  }).observe(profileBar,{attributes:true,attributeFilter:['data-mode']});
  // Preserve explicitly authored print behavior while including all chosen visible original panels.
  window.addEventListener('beforeprint',()=>root.classList.add('hn-is-printing'));
  window.addEventListener('afterprint',()=>root.classList.remove('hn-is-printing'));
}

// Read the *native* ranking state. Never calculate a second comparison or select a different source.
function mountLocalizedSnapshot(){
  const snapshot=original('v4-summary');
  if(!snapshot)return;
  const names={
   '橡胶':'Rubber','槟榔':'Areca nut','芒果':'Mango','香蕉':'Banana','椰子':'Coconut',
   '菠萝':'Pineapple','胡椒':'Black pepper','荔枝':'Lychee','龙眼':'Longan','火龙果':'Dragon fruit',
   '莲雾':'Wax apple','榴莲':'Durian','葡萄':'Grapes','柑橘橙柚':'Citrus (combined)',
   '其他园林水果':'Other orchard fruit','稻谷':'Paddy rice','玉米':'Maize','大豆':'Soybean',
   '花生':'Peanut','冬季瓜菜':'Winter vegetables and melons','甘蔗':'Sugarcane','茶叶':'Tea',
   '瓜果类':'Fruit melons','荔枝及龙眼':'Lychee and longan','咖啡':'Coffee','种植业':'Crop sector',
   '林业':'Forestry','牧业':'Livestock','渔业':'Fisheries','农林牧渔专业及辅助性活动':'Agricultural support services',
   '林下经济':'Understory industries','农林牧渔业':'Agriculture, forestry, livestock and fisheries',
   '园林水果':'Orchard fruit','粮食':'Grain','水果（含果用瓜）':'Fruit including melons'
  };
  const units={'万亩':'10,000 mu','万吨':'10,000 tonnes','亿个':'100 million nuts','亿元':'100 million CNY'};
  let rows=[];
  try{rows=JSON.parse(original('v3-data').textContent).rows;}catch{}
  function sourceOf(name,number,unit){
    const exactNumber=Number(number.replace(/,/g,''));
    const actualPoint=[...original('v4-chart').querySelectorAll('[data-v4point] > title')].map(e=>e.textContent)
      .find(x=>x.indexOf('2025年 '+name+' ')===0);
    const actualLabel=(actualPoint??'').split(' / ')[0].split(' '+unit+' ')[1];
    const compatible=rows.filter(r=>r[0]===name&&r[2]===2025&&r[4]===unit&&+Number(r[3]).toFixed(2)===exactNumber);
    const evidenced=actualLabel?compatible.filter(r=>r[5]===actualLabel):[];
    const filtered=evidenced.length?evidenced:compatible;
    const unique=new Set(filtered.map(r=>r[6]).filter(x=>/^https:\/\//.test(x)));
    return unique.size===1?[...unique][0]:null;
  }
  function numberMarkup(value,url){
    return url?E('a',{href:url,target:'_blank',rel:'noopener noreferrer',class:'hn-sole-value'},value):E('span',{class:'hn-sole-value'},value);
  }
  function summary(){
    if(snapshot.firstElementChild?.hasAttribute('data-hn-live-summary'))return;
    const p=snapshot.querySelector('p');
    const lead=p?.querySelector('strong');if(!p)return;
    const raw=lead?.textContent??'';const native=p.textContent;
    const body=E('div',{'data-hn-live-summary':''});
    const pointYear=E('span',{class:'hn-sole-value'},'2025');
    const unitSpan=unit=>E('span',{class:'hn-summary-unit hn-bilingual-ranking-unit'},[
      E('span',{class:'hn-primary-unit','data-profile-copy':'zh',lang:'zh-CN'},unit),
      E('span',{class:'hn-alternate-unit','data-profile-copy':'en',lang:'en',hidden:''},units[unit]??unit)]);
    const desc=(zh,en)=>E('span',{},lang(zh,en));
    function plain(z,en){body.append(E('p',{},lang(z,en)));}
    if(native==='未选择椰子。'){
      plain('未选择椰子。','Coconut is not selected.');
    }else if(raw.includes('统计分类')){
      plain('只比较统计分类，不排单品名次。同看上级与子项时，不能把两者相加。','This view compares statistical categories, not ranked crops. Do not add a parent category to its subcategories.');
      body.append(E('p',{},E('a',{href:'#h55-crop-tree'},lang('查看原分类和分项','Open official categories and subcategories'))));
    } else if(raw.includes('只列已核实点')){
      plain('分作物产值只显示已核实出处的记录，不生成名次。历次资料的年份和统计口径不同。','Crop values show only verified observations. No crop ranking is calculated, because years and coverage differ.');
      body.append(E('p',{},[E('b',{class:'hn-sole-value'},'2019 / 2021'),' · ',desc('槟榔采用两次公开报告的种植端数据；','Areca uses the primary-production values from the two public reports. '),E('a',{href:'#economic-role'},lang('查看同场发布口径','Open the equivalent reporting basis'))]));
      plain('空心点为产业环节未拆分的凤梨产值，不计入种植端占比。其他经济口径另列。','The hollow pineapple marker does not distinguish production stages and is excluded from primary-output shares.');
    } else if(raw.includes('椰果')){
      const a=p.querySelector('a');const m=native.match(/[：:]\s*([\d,.]+)\s*亿个/u);
      if(!m)return;
      body.append(E('p',{},[pointYear,' · ',desc('椰果数量：','Coconuts: '),numberMarkup(m[1],a?.href),' ',unitSpan('亿个')]));
      plain('不与重量产量并列排序。','Counts are not ranked against weight-based production.');
    } else if(raw==='2025年：'){
      body.append(E('p',{},[pointYear,' · ',desc('所选单项没有可比较数值；统计总量不参与单品排名。','No comparable measurements for the selected items; aggregates are not ranked as crops.')]));
    } else {
      const part=native.slice(raw.length).split('。')[0];
      const suffix=part.match(/(万亩|万吨|亿元)$/u);
      if(!suffix)return;
      const [,unit]=suffix;
      const pairs=part.slice(0,part.length-unit.length).trim().split('；').map(x=>x.match(/^(.+?)\s+([\d,.]+)$/u));
      if(pairs.some(x=>!x))return;
      body.append(E('p',{},[pointYear,' · ',desc(raw.includes('分行业')?'已选且有可比记录的行业':'已选且有可比记录的单品',raw.includes('分行业')?'Selected sectors with comparable data':'Selected crops with comparable data')]));
      const list=E('ul',{class:'hn-snapshot-numbers'});
      for(const [,name,value] of pairs)list.append(E('li',{},[desc(name,names[name]??name),' ',numberMarkup(value,sourceOf(name,value,unit))]));
      body.append(list,unitSpan(unit));
      for(const small of snapshot.querySelectorAll('small')){
        const missing=small.textContent.match(/^同年未找到该口径数据：(.+?)。/u);
        if(missing){
          const z=missing[1].split('、');const en=z.map(n=>names[n]??n);
          plain('同年缺少可比数据：'+z.join('、')+'。','Comparable data are unavailable for '+en.join(', ')+'.');
        } else if(small.textContent.includes('合计项')){
          plain('统计总量包含子项，仅作趋势参照，不参与单品名次。'+(small.textContent.includes('椰子')?'若要查看椰果个数，请使用上方单位选项。':''),'Aggregates include their subcategories and are not ranked as crops.'+(small.textContent.includes('椰子')?' Use the unit control above to view coconut counts.':''));
        }
      }
    }
    replace(snapshot,[body]);
    const mode=document.querySelector('.profile-bar')?.dataset.mode??preferredLanguage();
    for(const el of body.querySelectorAll('[data-profile-copy]'))el.hidden=mode!=='both'&&el.dataset.profileCopy!==mode;
  }
  new MutationObserver(summary).observe(snapshot,{childList:true,subtree:false});
  summary();
}

const equivalents=new Map(Object.entries({
  '':'1|number','%':'1|percent','％':'1|percent',
  '亩':'1|mu','mu':'1|mu','万亩':'10000|mu','10,000 mu':'10000|mu','10,000 mou':'10000|mu',
  '公顷':'1|ha','ha':'1|ha','万公顷':'10000|ha','10,000 ha':'10000|ha',
  '吨':'1|t','t':'1|t','tonnes':'1|t','万吨':'10000|t','10,000 t':'10000|t','10,000 tonnes':'10000|t',
  '千克':'1|kg','kg':'1|kg','万个':'10000|fruit','10,000 nuts':'10000|fruit','10,000 fruit':'10000|fruit',
  '亿个':'100000000|fruit','100 million fruit':'100000000|fruit','100 million nuts':'100000000|fruit',
  'million fruits':'1000000|fruit','million nuts':'1000000|fruit',
  '元':'1|cny','rmb':'1|cny','万元':'10000|cny','10,000 yuan':'10000|cny','亿元':'100000000|cny','100 million yuan':'100000000|cny','100 million rmb':'100000000|cny','million yuan':'1000000|cny','billion yuan':'1000000000|cny',
  '元/斤':'1|cnyper500g','rmb/500 g':'1|cnyper500g','yuan/500 g':'1|cnyper500g','yuan/jin':'1|cnyper500g','yuan / jin':'1|cnyper500g','cny per jin (0.5 kg)':'1|cnyper500g','cny per jin':'1|cnyper500g','元/亩':'1|cnypermou','yuan/mu':'1|cnypermou','cny/mu':'1|cnypermou',
  '元/公斤':'1|cnyperkg','元/千克':'1|cnyperkg','yuan/kg':'1|cnyperkg','rmb/kg':'1|cnyperkg',
  '斤/亩':'1|jinpermou','jin per mu':'1|jinpermou','jin/mu':'1|jinpermou',
  '株':'1|plants','plants':'1|plants','亩/户':'1|mouperhousehold','mu per household':'1|mouperhousehold',
  '（%）':'1|percent','(%)':'1|percent','万个':'10000|fruit','10,000 fruits':'10000|fruit',

  '年':'1|years','year':'1|years','years':'1|years','月':'1|months','months':'1|months','人':'1|people','people':'1|people','户':'1|households','households':'1|households','days':'1|days','天':'1|days'
}));
function scalar(t) {
  t=t.trim().replace(/\u00a0/g,' ').replace(/\s+/g,' ').replace(/[，]/g,',').toLowerCase();
  const after=[
    [/^(.*)（(?:约|近)）$/u,'about $1'],[/^(.*), (?:approx\.|nearly|approximately)$/u,'about $1'],
    [/^(.*) more than the stated number of (mu|ha)$/u,'> $1 $2'],
    [/^(.*) over this many (mu|ha)$/u,'> $1 $2']
  ];
  for(const [a,b] of after)if(a.test(t)){t=t.replace(a,b);break;}

  const m=t.match(/^(约|约为|大约|about|approx\.?|超过|高于|大于|over|more than|>|≥|at least|不少于|不低于|<|小于|less than|≤|up to|不超过)?\s*(rmb\s+|人民币\s*)?([-+−]?\d+(?:,\d{3})*(?:\.\d+)?)\s*(.*)$/u);
  if(!m)return null;
  const qual=({'约':'approx','约为':'approx','大约':'approx','about':'approx','approx.':'approx','超过':'>','高于':'>','大于':'>','over':'>','more than':'>','at least':'≥','不少于':'≥','不低于':'≥','小于':'<','less than':'<','up to':'≤','不超过':'≤'})[m[1]]??m[1]??'';
  let unit=m[4].trim().replace(/^(?:×|x)\s*/u,''); if(!unit&&m[2])unit='元';
  if(m[2]&&/^million|^billion/.test(unit))unit+=' yuan';
  const scale=equivalents.get(unit);if(!scale)return null;
  const [factor,symbol]=scale.split('|'); const v=Number(m[3].replace(/,/g,'').replace('−','-'))*Number(factor);
  return [v,symbol,qual];
}
// Only whole-cell number tuples with the same units, ordering, relation sign and scope qualify.
const tupleUnits=new Map([
  ['亩','mu'],['mu','mu'],['公顷','ha'],['ha','ha'],['株','plants'],['plants','plants'],
  ['只','animals'],['birds','animals'],['项','items'],['items','items'],
  ['株/亩','plants/mu'],['plants/mu','plants/mu'],['次/年','events/year'],['times/year','events/year'],
  ['只阉鸡;只母鸡;元净利润以上','capons;hens;lower bound for CNY net profit'],
  ['capons;hens;yuan net profit, more than','capons;hens;lower bound for CNY net profit'],
  ['kg;kg/亩','kg;kg/mu'],['kg;kg/mu','kg;kg/mu'],
  ['米×米','m × m'],['m × m','m × m'],['%','%'],['元/亩','cny/mu'],['yuan/mu','cny/mu'],
  ['斤/亩','jin/mu'],['jin/mu','jin/mu'],['jin per mu','jin/mu'],

  ['万元;万元/年','10000cny;10000cny/year'],['×10,000 cny;×10,000 cny/year','10000cny;10000cny/year']
]);
function tuple(t){
  t=t.trim().toLowerCase().replace(/[／]/g,'/').replace(/[；]/g,';').replace(/\s*;\s*/g,';');
  const m=t.match(/^([\d,.]+(?:\s*\/\s*[\d,.]+)+)\s*(.+)$/u);
  if(!m||!tupleUnits.has(m[2]))return null;
  return [m[1].split('/').map(x=>Number(x.trim().replace(/,/g,''))),tupleUnits.get(m[2])];
}
function meaningfulEqual(a,b){
  a=a.trim().replace(/\s+/g,' ');b=b.trim().replace(/\s+/g,' ');
  if(!/\d/.test(a)||!/\d/.test(b))return false;
  if(a===b)return true;
  const x=scalar(a),y=scalar(b);
  if(x&&y&&x[1]===y[1]&&x[2]===y[2]&&Math.abs(x[0]-y[0])<1e-9*Math.max(1,Math.abs(x[0]),Math.abs(y[0])))return true;
  const u=tuple(a),v=tuple(b);
  return !!u&&!!v&&JSON.stringify(u)===JSON.stringify(v);
}
function sameStructuredPeriod(a,b){
  a=a.trim();b=b.trim();
  const formats=[
    [/^(20\d\d)\s*全年$/u,/^(20\d\d) full year$/iu,'全年','full year'],
    [/^(20\d\d)\s*前三季度累计$/u,/^(20\d\d) January[–—-]September$/iu,'前三季度累计','January–September'],
    [/^(20\d\d)年[，,]全省$/u,/^(20\d\d) · Hainan$/iu,'全省','Hainan'],
    [/^(\d+[–—-]\d+)年$/u,/^(\d+[–—-]\d+) years$/iu,'年','years']
  ];
  for(const [z,e,zt,et] of formats){
    const az=a.match(z),be=b.match(e);
    if(az&&be&&az[1].replace(/[—-]/g,'–')===be[1].replace(/[—-]/g,'–'))return [az[1],zt,et];
  }
  return null;
}
function buildBilingualNumbers(){
  let equal=0,ambiguous=0;
  for(const zh of document.querySelectorAll('[data-profile-copy="zh"]')){
    const en=zh.nextElementSibling;
    if(en?.dataset.profileCopy!=='en')continue;
    const a=zh.textContent,b=en.textContent;
    if(!/\d/.test(a)||!/\d/.test(b))continue;
    const equalValue=meaningfulEqual(a,b);
    const equalPeriod=equalValue?null:sameStructuredPeriod(a,b);
    if(!equalValue&&!equalPeriod){ambiguous++;continue;}
    // Never suppress original links if the corresponding two language nodes contain unequal URLs.
    const az=[...zh.querySelectorAll('a[href]')].map(x=>x.getAttribute('href'));
    const bz=[...en.querySelectorAll('a[href]')].map(x=>x.getAttribute('href'));
    if(JSON.stringify(az)!==JSON.stringify(bz)){ambiguous++;continue;}
    if(equalPeriod&&!az.length&&!bz.length){
      const [period,z,enr]=equalPeriod;
      zh.setAttribute('data-hn-dup-authority','structured-period-or-range');
      en.setAttribute('data-hn-dup-authority','structured-period-or-range');
      const shared=E('span',{class:'hn-both-only-period',lang:'zxx'},[period,' · ',E('span',{lang:'zh-CN'},z),' / ',E('span',{lang:'en'},enr)]);
      en.after(shared);
    }else if(equalValue)en.setAttribute('data-hn-dup-authority','exact-value-or-equivalent-unit');
    else{ambiguous++;continue;}
    equal++;
  }
  document.documentElement.dataset.hnVerifiedNumericPairs=String(equal);
  document.documentElement.dataset.hnUnmergedNumericPairs=String(ambiguous);
}
if(main&&legacyNav&&origSources)start();
