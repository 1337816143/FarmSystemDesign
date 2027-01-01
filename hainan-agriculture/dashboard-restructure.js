import {facts5150,coverage5150,mount5150} from './harvest-status-5150.js?v=5.150';
import {facts5149,coverage5149,mount5149} from './provincial-quarterly-originals-5149.js?v=5.149';
import {facts5148,coverage5148,mount5148} from './parity-price-sensitivity-5148.js?v=5.148';
import {facts5146,coverage5146,mount5146} from './mango-market-5146.js?v=5.146';
import {facts5145,coverage5145,mount5145} from './planning-evidence-5145.js?v=5.145';
import {facts5144,coverage5144,mount5144} from './orchard-output-5144.js?v=5.144';
import {facts5143,coverage5143,mount5143} from './sanya-yearbook-5143.js?v=5.143';
import {facts5142,coverage5142,mount5142} from './stand-decision-5142.js?v=5.142';
import {retailDays5141,coverage5141,mountMango5141} from './sanya-december-2026-5141.js?v=5.141';
import {coverage5140,mountRetail5140} from './sanya-retail-archive-5140.js?v=5.141';
import {facts5137,coverage5137,mount5137} from './yearbook-comparison-5137.js?v=5.139';
import {facts5136,coverage5136,mount5136} from './areca-case-5136.js?v=5.136';
/* Data-first navigation over the existing public v5.32 source of truth. No chart is regenerated from a translated copy. */
import {preferredLanguage,watchLanguage} from '../src/display-language.js';
import {locatedMeasurements,scopeMeasurements} from './located-measurements.js';
import regional542 from './regional-observations-542.js';
import {mountRegional542} from './regional-observations-ui-542.js';
import evidence543 from './crop-scope-observations-543.js';
import {mountScope543} from './crop-scope-observations-ui-543.js?v=5.93';
import observations544 from './source-observations-544.js';
import {mountObservations544} from './source-observations-ui-544.js';
import observations545 from './town-stage-observations-545.js';
import {mountTownStage545} from './town-stage-observations-ui-545.js';
import rubberEvidence546 from './rubber-stage-evidence-546.js?v=5.53';
import {mountRubberStage546} from './rubber-stage-evidence-ui-546.js?v=5.53';
import evidence547 from './qionghai-areca-evidence-547.js';
import {mountQionghaiAreca547} from './qionghai-areca-evidence-ui-547.js';
import stage548 from './hainan-source-boundaries-548.js';
import {mountSourceBoundaries548} from './hainan-source-boundaries-ui-548.js';
import areca549 from './areca-price-budget-549.js';
import {mountArecaPriceBudget549} from './areca-price-budget-ui-549.js';
import stage551 from './crop-stage-source-records-551.js';
import {mountCropStage551} from './crop-stage-source-records-ui-551.js';
import historical552 from './historical-local-stand-552.js';
import {mountHistorical552} from './historical-local-stand-ui-552.js';
import estate553 from './historical-estate-stage-553.js?v=5.53';
import {mountEstate553} from './historical-estate-stage-ui-553.js?v=5.53';
import counties554 from './county-official-crop-554.js?v=5.54';
import {mountCounties554} from './county-official-crop-ui-554.js?v=5.54';
import local555 from './local-crop-and-stage-555.js?v=5.55';
import {mountLocal555} from './local-crop-and-stage-ui-558.js?v=5.58';
import local556 from './local-crop-and-stage-556.js?v=5.56';
import local557 from './local-crop-and-stage-557.js?v=5.57';
import local558 from './local-crop-and-stage-558.js?v=5.58';
import local559 from './local-crop-and-stage-559.js?v=5.59';
import local568 from './local-historical-supplement-568.js?v=5.68';
import local569 from './local-historical-supplement-569.js?v=5.69';
import local570 from './local-historical-supplement-570.js?v=5.70';
import local571 from './local-historical-supplement-571.js?v=5.71';
import local572 from './local-historical-supplement-572.js?v=5.72';
import local574 from './local-historical-supplement-574.js?v=5.74';
import local575 from './local-historical-supplement-575.js?v=5.75';
import local576 from './local-historical-supplement-576.js?v=5.76';
import local577 from './local-historical-supplement-577.js?v=5.77';
import local578 from './local-historical-supplement-578.js?v=5.78';
import local579 from './local-historical-supplement-579.js?v=5.79';
import local580 from './local-historical-supplement-580.js?v=5.80';
import local581 from './local-historical-supplement-581.js?v=5.81';
import local582 from './local-historical-supplement-582.js?v=5.82';
import local583 from './local-historical-supplement-583.js?v=5.83';
import local584 from './local-historical-supplement-584.js?v=5.84';
import local586 from './local-historical-supplement-586.js?v=5.86';
import local587 from './local-historical-supplement-587.js?v=5.87';
import local589 from './local-historical-supplement-589.js?v=5.89';
import local590 from './local-historical-supplement-590.js?v=5.90';
import local591 from './local-historical-supplement-591.js?v=5.91';
import local592 from './local-historical-supplement-592.js?v=5.92';
import {data593,mountPeriodic593} from './official-periodic-statistics-593.js?v=5.147';
import data585 from './rubber-plantation-research-585.js?v=5.85';
import {mount585} from './rubber-plantation-research-ui-585.js?v=5.85';
import data560 from './yearbook-and-areca-sources-560.js?v=5.74';
import {mount560} from './yearbook-and-areca-ui-560.js?v=5.74';
import data561 from './company-and-field-evidence-561.js?v=5.61';
import {mount561} from './company-and-field-evidence-ui-561.js?v=5.61';
import data562 from './field-and-research-evidence-562.js?v=5.62';
import {mount562} from './field-and-research-evidence-ui-562.js?v=5.62';
import data563 from './field-and-research-evidence-563.js?v=5.63';
import {mount563} from './field-and-research-evidence-ui-563.js?v=5.63';
import data564 from './historical-operating-evidence-564.js?v=5.64';
import {mount564} from './historical-operating-evidence-ui-564.js?v=5.64';
import {mountPriceAudit557} from './price-audit-ui-557.js?v=5.136';
import {data595,mount595} from './rubber-contract-monitoring-595.js?v=5.95';
import {data596,mount596} from './perennial-yearbook-evidence-596.js?v=5.96';
import {data597,mount597} from './local-stage-sources-597.js?v=5.97';
import {data598,mount598} from './historical-areca-company-598.js?v=5.98';
import {data599,mount599} from './rubber-company-awards-599.js?v=5.99';
import {data5100,mount5100} from './banana-cohorts-yearbook-rubber-5100.js?v=5.100';
import {buildWorkbenchSources} from './hn-workbench-source-adapters.js?v=5.150';
import {cars5121Facts,cars5121Coverage,mountCars5121} from './cars31-annual-facts-5121.js?v=5.121';
import {mountRehabRules5122} from './rubber-rehab-standards-5122.js?v=5.122';
import {mountTd5123} from './tiandiren-company-filing-5123.js?v=5.123';
import {mountAreca5124} from './areca-association-bearing-5124.js?v=5.124';
import {mountHirub5125} from './hirub-replanting-filings-5125.js?v=5.125';
import {mountLocalOperating5126} from './local-operating-cases-5126.js?v=5.126';
import {field5127Facts,field5127Coverage,mountField5127} from './field-observations-coconut-context-5127.js?v=5.127';
import {mountQuarter5129,quarter5129Facts,quarter5129Coverage} from './official-quarterly-six-crop-5129.js?v=5.129';
import {mountReports5128} from './areca-pepper-sources-and-shenquan-links-5128.js?v=5.128';
import {scrwf5119Facts,scrwf5119Coverage,mountSCRWF5119} from './farmchina-scrwf-exchange-5119.js?v=5.119';
import {origin5118Facts,origin5118Coverage,mountOrigin5118} from './official-origin-banana-mango-5118.js?v=5.118';
import {fsc5117Facts,fsc5117Coverage,mountFsc5117} from './hirub-fsc-afforestation-5117.js?v=5.117';
import {mount5135,facts5135,coverage5135} from './crop-evidence-5135.js?v=5.135';
import {mountRubber5134,rubber5134Facts,rubber5134Coverage} from "./rubber-estimate-2025-5134.js?v=5.134";
import {mountBanana5134,banana5134Facts,banana5134Coverage} from './banana-estimates-5134.js?v=5.134';
import {mountDuoyuan5133,duoyuan5133Facts,duoyuan5133Coverage} from './duoyuan-areca-2016-ui-5133.js?v=5.133';
import {rubber5130Facts,rubber5130Coverage,mountRubber5130} from './rubber-historic-area-sources-5130.js?v=5.130';
import {history5116Facts,history5116Coverage,mountHistory5116} from './rubber-historic-tapping-scopes-5116.js?v=5.116';
import {auction5115Facts,auction5115Coverage,mountAuction5115} from './closed-rubber-understory-auctions-5115.js?v=5.115';
import {originHistory5113Facts,originHistory5113Coverage,mountOriginHistory5113} from './official-origin-monthly-history-5113.js?v=5.114';
import {mountWorkbench} from './hn-data-workbench-ui.js?v=5.140';
import {stage5106,stage5106Coverage,stage5106WorkbenchFacts} from './cultivar-mango-verified-source-5106.js?v=5.106';
import {mountStage5106} from './cultivar-mango-verified-ui-5106.js?v=5.106';
import {companyHistory5107Facts,companyHistory5107Coverage,mountCompanyHistory5107} from './company-historic-tapping-sources-5107.js?v=5.107';
import {hq2025Facts,hq2025Coverage,mountHq2025} from './company-hq-rubber-disclosure-5108.js?v=5.108';
import {official2022Facts,official2022Coverage,mountOfficial2022} from './official-2022-perennial-county-yearbook-5109.js?v=5.109';
import workbench5103 from './workbench-verified-extension-5103.js?v=5.128';
import {buildTopicFacts} from './hn-workbench-topic-adapters.js?v=5.103';
import {specialtySources} from './hn-workbench-specialist-assets-5104.js?v=5.104';
import {scopedExistingFacts,refreshedCoverage} from './hn-workbench-exact-scopes-5104.js?v=5.105';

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


async function start(){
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
    const filter=E('details',{class:'hn-chart-filter',id:'hn-series-choices',open:''});
    filter.append(E('summary',{},lang('选择、清空或重置作物','Choose, clear or reset crops')),originalChoices);
    chart.after(original('v55-level'),filter);
    original('tenyear')?.querySelector('.v4-table-block')?.before(kpi);
    const figHead=chart.querySelector('header');
    const figTitle=chart.querySelector('#v4-chart-title');
    const action=link('#hn-series-choices','选作物','Choose crops',{class:'hn-crop-inline'});
    figTitle?.after(action);
    figHead?.classList.add('hn-crop-plot-heading');
    const options=E('div',{class:'hn-legend','aria-label':'切换作物曲线 / Toggle crop series'});
    original('v4-chart')?.after(options);
    const cropNames={'橡胶':'Natural rubber','槟榔':'Areca nut','芒果':'Mango','香蕉':'Banana','椰子':'Coconut','菠萝':'Pineapple','胡椒':'Pepper','荔枝':'Lychee','龙眼':'Longan','火龙果':'Dragon fruit','莲雾':'Wax apple','榴莲':'Durian','稻谷':'Paddy rice'};
    const redrawLegend=()=>{
      const choices=[...originalChoices.querySelectorAll('label')].filter(l=>l.querySelector('input'));
      const signature=choices.map(l=>{const a=l.querySelector('input');return a.value+':'+a.checked;}).join(';');
      if(options.dataset.choices===signature)return; options.dataset.choices=signature;
      replace(options,choices.map(box=>{
        const input=box.querySelector('input'), source=input.value;
        const swatch=box.querySelector('i')?.style.getPropertyValue('--v4color');
        const marker=E('i',{style:'--hn-series:'+swatch,'aria-hidden':'true'});
        const label=E('span',{class:'hn-chart-series-label'},lang(source,cropNames[source]||source));
        const b=E('button',{type:'button',class:'hn-legend-entry hn-legend-toggle','data-hn-native-series':source,'aria-pressed':input.checked},[marker,label]);
        if(document.documentElement.classList.contains('hn-copy-shared')) label.querySelectorAll('[data-profile-copy]').forEach(e=>{e.hidden=false;});
        if(preferredLanguage()==='en')label.querySelectorAll('[data-profile-copy]').forEach(e=>{e.hidden=e.dataset.profileCopy!=='en';});
        b.addEventListener('click',()=>{const oldInput=[...originalChoices.querySelectorAll('input')].find(c=>c.value===source);if(oldInput){oldInput.click();requestAnimationFrame(()=>[...options.querySelectorAll('button')].find(x=>x.dataset.hnNativeSeries===source)?.focus({preventScroll:true}));}});
        return b;
      }));
    };
    originalChoices.addEventListener('change',redrawLegend);
    new MutationObserver(redrawLegend).observe(originalChoices,{childList:true,subtree:true});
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
  // Keep the existing interactive comparison before crop data cards, not hidden behind another mode.
  hosts.get('crop').prepend(original('tenyear'));
  const additionalWorkbenchFacts=buildTopicFacts({regional542,evidence543,observations544,observations545,rubberEvidence546,evidence547,stage548,areca549,stage551,historical552,estate553,counties554,data585,data560,data561,data562,data563,data564,data595,data597,data598,data599,data5100,locatedMeasurements,scopeMeasurements});
  const chartSources=buildWorkbenchSources({periodic:data593,regional:regional542,perennial:data596,local:[local555,local556,local557,local558,local559,local568,local569,local570,local571,local572,local574,local575,local576,local577,local578,local579,local580,local581,local582,local583,local584,local586,local587,local589,local590,local591,local592],extension:workbench5103,inventory:[...refreshedCoverage(workbench5103.inventory),...stage5106Coverage,...companyHistory5107Coverage,...hq2025Coverage,...official2022Coverage,...originHistory5113Coverage,...auction5115Coverage,...history5116Coverage,...fsc5117Coverage,...origin5118Coverage,...scrwf5119Coverage,...cars5121Coverage,...field5127Coverage,...quarter5129Coverage,...rubber5130Coverage,...duoyuan5133Coverage,...banana5134Coverage,...rubber5134Coverage,...coverage5135,...coverage5136,...coverage5137,...coverage5140,...coverage5141,...coverage5142,...coverage5143,...coverage5144,...coverage5145,...coverage5146,...coverage5148,...coverage5149,...coverage5150],additional:[...facts5150(),...facts5149(),...facts5148(),...facts5146(),...facts5145(),...facts5144(),...facts5143(),...facts5142(),...facts5137(),...facts5136(),...rubber5134Facts(),...facts5135(),...banana5134Facts(),...duoyuan5133Facts(),...quarter5129Facts(local582,data593),...rubber5130Facts(),...cars5121Facts(),...field5127Facts(),...scrwf5119Facts(),...origin5118Facts(),...fsc5117Facts(),...history5116Facts(),...auction5115Facts(),...originHistory5113Facts(),...official2022Facts(),...additionalWorkbenchFacts,...stage5106WorkbenchFacts(),...companyHistory5107Facts(),...hq2025Facts(),...specialtySources({areca549,data5100,data598,data585,evidence547,evidence543,data599,data560}),...scopedExistingFacts({o544:observations544,o545:observations545,o546:rubberEvidence546,located:locatedMeasurements,l580:local580})]});
  performance.mark("hn-source-model-ready");
  const frontWorkbench=mountWorkbench(chartSources,{E,lang,agTab,links,dashboard,methods,preferredLanguage,watchLanguage,nativeChart:original('tenyear'),nativeHost:hosts.get('crop')});
  performance.mark('hn-workbench-first-interaction-ready');
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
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
  ]),label('各龄组原分项与原合计存在末位舍入差，均按原报告保留。','Original group areas and the published total differ by rounding; neither was adjusted.','hn-subnotes'),label('同一认证范围的森林监测报告亦列相同龄组；其认证森林总面积与本表乔木林面积口径不同，不混作龄组分母。','The companion forest monitoring report repeats these age classes; its certified forest total and this table’s tree-stand area are different definitions, not interchangeable denominators.','hn-subnotes'),links([['#h534-age-source','看来源与口径','Sources and definitions'],['https://www.hirub.cn/14914.html?lang=en#:~:text=%E4%B9%94%E6%9C%A8%E6%9E%97%E6%8C%89%E9%BE%84%E7%BB%84%E7%BB%93%E6%9E%84%E5%88%92%E5%88%86','同龄组监测原报告','Companion age-class monitoring report']]));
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
    [wen+'#page=2','文昌论文原对象与方法','Wenchang paper, original subjects and methods'],
    [local584.yinggeling.pmc,'鹦哥岭同研究正式PMC正文 §2.2','Yinggeling same-study formal PMC text, section 2.2'],
    [local584.yinggeling.epmc,'同研究正式归档全文 XML §2.2','Same study’s formal archive full-text XML, section 2.2']
  ]));

  stageSources.append(E('p',{class:'hn-subnotes',id:'h584-yinggeling-scope'},[
    ...lang('鹦哥岭同一篇论文补充样地口径：持续经营且采收组与弃管组分别为','Same Yinggeling study, sample-scope clarification: managed, harvesting plots and abandoned plots, respectively, were'),' ',
    valLink(local584.yinggeling.pmc,'3 + 3'),' ',...lang('个样地，每个','sampling plots, each'),' ',
    valLink(local584.yinggeling.pmc,'20 × 20'),' ',...lang('米；另有次生林参照。实际弃管并随后停止采收的原年份为','m; secondary forests were separate references. The actual year of abandonment, after which harvesting ceased, was'),' ',
    valLink(local584.yinggeling.pmc,'2020'),'。 ',...lang('原树没有报告发生自然死亡；停止采收不等于生理不挂果。这里仅补充既有同研究的调查单位和停采年份，不重复树龄、不增加独立经营农场或省比例。','No natural mortality of the original palms was reported. Cessation of harvesting is not biological non-fruiting. This note clarifies the existing study’s sample units and cessation year only; it adds no repeated ages, independent operating farms or provincial shares.')
  ]));
  stageSources.append(E('p',{class:'hn-subnotes'},[
    ...lang('同域橡胶面积原稿互异：经营方案写','Rubber area differs between the original records: the management plan prints'),' ',
    valLink(deep(fscPrimary,'橡胶面积98803.5'),'98,803.5'),' ',...lang('公顷；监测摘要写','hectares; the monitoring summary prints'),' ',
    valLink(deep(fscMonitor,'橡胶树9880.35'),'9,880.35'),' ',...lang('公顷。后者仅作来源冲突保留，不混龄组或产量。','hectares. The second value is preserved as a source conflict and is not used for age or output.')
  ]));
  methods.append(stageSources);
  const def587=local587.statisticalDefinitions;
  const norm587=agTab('全国统计规则与历史热作制度：单独说明','National definitions and historical tropical-crop rules','h587-statistical-definitions',
    '规则和历史制度说明，不是已观测数据；不能以定义补齐缺失的海南树龄、投产、开割或产值。','These are rules, not observations. Definitions cannot fill gaps in the published Hainan age, bearing, tapping or output-value series.');
  norm587.append(E('p',{class:'hn-subnotes'},[
    ...lang('现行出处：国家统计局制定、上海市统计局补充印制《农村统计报表制度》，','Current source: National Bureau of Statistics, with supplementary publication by the Shanghai Municipal Statistics Bureau, Rural Statistical Reporting System,'),' ',
    valLink(def587.shOrchard,'2025 / 2026'),' ',...lang('分别为统计年报和定期统计报表。印41的成片茶园、果园面积含可恢复的荒芜园，不以树龄或本年收益为前提；苗圃、零星植株不折入。果树进入结果期后产量达到盛果期的','annual and periodic reporting systems, respectively. Printed p.41 includes recoverable abandoned contiguous orchards; age or current receipts are not prerequisites, while nurseries and scattered stems are not converted. Fruit-tree area enters the bearing-area measure upon fruiting and reaching at least'),' ',
    valLink(def587.shOrchard,'10%'),' ',...lang('才计入水果投产面积，衰果阶段低于同一阈值退出。规则针对水果投产面积，绝不自动套用海南热作报表“收获面积”、首次开割或生理年龄。','of peak-bearing production; declining orchards below that same threshold leave the measure. This is the fruit-bearing-area definition; it does not automatically apply to Hainan tropical crops’ harvested area, first tapping or biological age.')
  ]));
  norm587.append(E('p',{class:'hn-subnotes'},[
    ...lang('现行制度印42另以产品法核算现行价产值：全部产量（含生产中自身消耗的部分）乘生产者第一手销售价格。少数未调查价产品用集贸市场价、无市场价才用生产成本；当前价格不含利润分成、补贴或扶持费。不是企业利润、销售额、初加工产值或全产业链，也没有提供海南各作物全年单价。','Printed p.42 applies the product method: all output, including output used in production, times the producer’s first-sale price. For some products lacking surveyed prices, specified market prices may substitute; production cost is used where no market price exists. Current prices exclude profit shares, subsidies and production support. This is not profit, sales, initial processing or whole-chain value, and the rule does not supply Hainan crop-specific annual prices.'),' ',link(def587.shValue,'原核算页','Original valuation definitions',launch)
  ]));
  norm587.append(E('p',{class:'hn-subnotes'},[
    ...lang('另有历史国家统计局五省区热带、亚热带作物 A305 表，国统字2014年59号，原有效至','Historical NBS A305 for five southern provinces and regions, Guotongzi 2014 No.59, was valid until'),' ',valLink(def587.legacyA305,'2015-06'),'。 ',...lang('该历史定义的新种或实植面积为当年保苗率达到','Its historical newly planted area threshold is a seedling survival rate of at least'),' ',valLink(def587.legacyTerms,'25%'),'； ',...lang('以林段计，本年实际收获株数超过','for actual current-year harvest within a plantation segment, exceeding'),' ',valLink(def587.legacyTerms,'50%'),' ',...lang('计全部面积，未达该阈则按株数折算；正好等于时原文未另规定。本年多次采收面积只计一次；一般不减少收获面积的历史规则亦有例外。本制度仅供历史口径理解，不能当作现行海南制度或实测开割株比。','counts the full segment, while below the threshold is counted from harvested stems. Exact equality is not separately specified. Repeated harvests within the year count area once and the historical rule against reducing harvested area has exceptions. It is historical context, not the current Hainan definition or actual tapping-stem share.')
  ]));
  norm587.append(links([[def587.shOrchard,'现行水果投产和果园面积定义原页','Current bearing-area and orchard-area source'],[def587.shValue,'现行产值核算原页','Current output-value method source'],[def587.legacyA305,'旧热作原表与有效期','Historical tropical-crop table and validity'],[def587.legacyTerms,'旧热作指标说明','Historical tropical-crop indicator definitions'],[def587.nbsOrchardReply,'国家统计局：统计果园面积和地类区别的公开答复','NBS public reply: statistical orchard area versus land-use class (direct endpoint may be unavailable)']]));
  methods.append(norm587);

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

  // Keep native charts, anchor IDs, and original datasets; surface the audited values once.
  const huangAbstract=deep('https://www.sciencedirect.com/science/article/abs/pii/S0959652620315407','Although the double-row system produced significantly lower total rubber yield');
  const rubberCostOriginal='https://www.catasrri.cn/upload/files/2025/6/1689c42958177165.pdf#page=4';
  const pepperScope=deep('https://www.rdzwxb.com/CN/Y2015/V36/I7/1191','4个试验点');
  const qiArticle=deep('https://www.sciencedirect.com/science/article/pii/S0926669024012056','17 counties in Hainan Province');
  const coffeeCase='https://www.rdzwxb.com/CN/10.3969/j.issn.1000-2561.2022.09.010';
  const forestry24=deep('https://www.forestry.gov.cn/c/www/dfdt/607056.jhtml','130万亩');
  const forestry25=deep('https://hnxwfbt.hinews.cn/xinwen/show-2643.html','全省林下经济发展总面积达202万亩');
  const forestry23='https://hnxwfbt.hinews.cn/xinwen/show-1630.html';
  const qiInstitute=deep('https://www.cnraw.org.cn/index.php/article/xinjishujieshao/20026.html','海南省17个市县');
  const qiAuthorT4=deep('https://www.researchgate.net/publication/385130695_Integrative_cultivation_pattern_distribution_yield_and_potential_benefit_of_rubber_based_agroforestry_system_in_China','Rubber agroforestry patterns in Hainan 320.3');
  const qaCell=(href,number,zh,en)=>E('td',{'data-hn-migrated-value':''},[valLink(href,number),zh?' ':'',...(zh?lang(zh,en):[])]);
  const zhEnCell=(zh,en,tag='td')=>E(tag,tag==='th'?{scope:'row'}:{},lang(zh,en));
  const localMeasures=agTab('胶园案例数据：行距、销售价格与成本','Rubber field records: row layouts, sale price and costs','h537-rubber-records',
    '长期试验与民营固定点调查不是一批胶园，分别列示。','The long-term trial and private-farm survey cover different holdings and are shown separately.');
  function caseRow(key,method,item,value,unit,scope,url){
    return E('tr',{'data-hn-priority-value':key},[
      E('td',{class:'hn-sole-value'},method),zhEnCell(...item,'th'),qaCell(url,value,...unit),zhEnCell(...scope)
    ]);
  }
  localMeasures.append(sourceTable([['时间','Period'],['记录','Measure'],['数值','Value'],['口径','Definition']],[
    caseRow('double-row','2010–2018',['宽窄双行：每公顷累计橡胶产量','Double rows: cumulative rubber yield per hectare'],'12,964',['千克/公顷','kg/ha'],['期刊摘要原数；摘要未注明产品状态','Publisher abstract; product form unspecified'],huangAbstract),
    caseRow('single-row','2010–2018',['常规单行：每公顷累计橡胶产量','Single rows: cumulative rubber yield per hectare'],'14,455',['千克/公顷','kg/ha'],['同一试验地点；不是单株产量','Same trial site; not output per tree'],huangAbstract),
    caseRow('relative-rows','2010–2018',['双行与单行的单位面积累计量差','Difference in cumulative yield per hectare'],'−10.3%',['',''],['按摘要两原数计算，以单行量为分母','Calculated from the paired abstract values using single rows as denominator'],huangAbstract),
    caseRow('converted-price','2020–2022',['民营固定点：鲜胶乳平均折干售价','Private holdings: average fresh-latex sale price, dry-weight basis'],'12.65',['元/千克','CNY/kg'],['售价按干重换算；不是干胶交易报价','Fresh-latex price converted to dry weight; not a dry-rubber quote'],rubberCostOriginal),
    caseRow('current-period-cost','2020–2022',['民营固定点：当期生产核算成本','Private holdings: estimated current-period production cost'],'10.3',['元/千克','CNY/kg'],['未含树体折旧，不能据此计算利润','Excludes depreciation of the trees; does not establish profit'],rubberCostOriginal)
  ]),links([['#h537-priority-analysis','比较方法和全部原始出处','Comparison methods and original sources']]));

  const ranges=agTab('专项研究覆盖：地点和市县','Coverage of field studies','h537-study-coverage',
    '范围信息不代表独立效果样本数，也不等于海南全省覆盖。','Study coverage is not an independent effect-sample size or a province-wide census.');
  ranges.append(sourceTable([['研究','Study'],['原报覆盖范围','Reported scope']],[
    E('tr',{'data-hn-priority-value':'pepper-coverage'},[zhEnCell('海南槟榔与胡椒的比较','Areca–pepper comparison in Hainan','th'),qaCell(pepperScope,'4','个试验点','field sites')]),
    E('tr',{'data-hn-priority-value':'qi-coverage'},[zhEnCell('海南橡胶复合的专项调查','Hainan rubber agroforestry survey','th'),qaCell(qiArticle,'17','个市县','cities and counties')])
  ]));
  const v3=original('v3-rec');
  const priority=original('priority');
  const ag=original('agro');
  function readableOriginalTable(table,labelZh,labelEn,minWidth) {
    if(!table)return;
    const wrapper=table.parentElement;
    wrapper.style.maxWidth='100%';wrapper.style.overflowX='auto';
    wrapper.setAttribute('tabindex','0');
    wrapper.setAttribute('role','region');
    wrapper.setAttribute('aria-label',labelZh+' / '+labelEn);
    table.style.minWidth=minWidth;
    table.querySelectorAll('tr> :first-child').forEach(c=>{c.style.minWidth='9rem';c.style.wordBreak='normal';});
  }
  const cropNames=[['橡胶','Rubber'],['槟榔','Areca'],['椰子','Coconut'],['芒果','Mango'],['香蕉','Banana']];
  const priorityFigure=priority?.querySelector('.v3compare');
  const priTitle=priority?.querySelector('h2');
  if(priTitle)replace(priTitle,lang('主要作物的收获面积','Harvested area of major crops'));
  const priorLead=priority?.querySelector(':scope>.v3head>p:last-child');
  if(priorLead)replace(priorLead,lang('同年、同统计口径。研究对象筛选另见口径与出处。','Same year and reporting basis. See Methods for how research crops were chosen.'));
  if(priorityFigure){
    const chartTitle=priorityFigure.querySelector('figcaption>strong');
    if(chartTitle)replace(chartTitle,lang('同口径比较','Same-definition comparison'));
    const unit=priorityFigure.querySelector('figcaption>span');
    if(unit)replace(unit,[E('span',{class:'hn-sole-value'},'2025'),' · ',...lang('万亩','ten thousand mu')]);
    const barNames=new Map(cropNames.map(x=>[x[0],x[1]]));
    for(const bar of priorityFigure.querySelectorAll('.v3bar')){
      const name=bar.querySelector('b'), value=bar.querySelector(':scope>span');
      if(name&&barNames.has(name.textContent)){const zh=name.textContent;replace(name,lang(zh,barNames.get(zh)));}
      if(value)replace(value,[valLink(arecaProv,value.textContent.trim())]);
    }
    const caps=[...priorityFigure.querySelectorAll(':scope>p')];
    if(caps[0])replace(caps[0],[link(arecaProv,'统计月报农业原表','Original statistical bulletin',launch),' · ',link('#hn-located-measurements','查同年产量与同口径比值','See same-year output and derived ratios')]);
    if(caps[1])replace(caps[1],[link('#h56-sector-brief','另看种植端产值','See crop production values separately'),' · ',link('#v4-tropical-money','同一场发布会的热作产值','Tropical-crop values from the same official briefing')]);
  }
  const planned=cropNames.map((name,i)=>({
    name,
    group:i<2?['核心','Core']:i<4?['地区重点','Regional focus']:['重要伴作','Important companion crop']
  }));
  const priorityAnalysis=agTab('作物筛选：比较方法与原始出处','Crop selection: comparison methods and sources','h537-priority-analysis',
    '同时看海南现有规模、当地可比较的研究、有无足够现场样本，以及保住主要作物产出的条件。不只按产值排名。','Selection considers Hainan production scale, comparable local evidence, available field samples, and protection of the main crop’s output—not output value alone.');
  const comparisons=[
    ['先看存量胶园，更新园另列。成龄园可关注益智、砂仁等低位伴作；更新园比较宽窄行和常规单行，要求同树龄与管理。累计试验按单位土地读取，不能与单株量混用。研究新配置时分开记录整个割胶期的主作、伴作收益和劳动投入；短期现金流用经营记录验证，不能由不含折旧的成本推出利润。',
     'Start with existing stands and assess replanted stands separately. Consider low-growing companions such as Alpinia oxyphylla and Amomum villosum in mature stands. Match age and management when comparing layouts. Read cumulative results per unit land, not per tree. Track main-crop output, companion returns and labour through the tapping period; use holdings’ records to test short-term cash flow, not costs that omit depreciation.'],
    ['比较同龄、同黄化病等级的存量槟榔园，不建议据此扩种。胡椒结果只针对胡椒；琼海咖啡各密度相对结果不含单作，不能据此说槟榔增产。分别记录槟榔鲜果、伴作、劳动投入和黄化病，重病园的替代方案另比较。病害防治和重病园替代作物也是海南工作要点列明的事项。',
     'Compare existing areca gardens of similar age and yellow-leaf-disease severity; this is not an expansion recommendation. Pepper results apply to pepper, and Qionghai coffee-density comparisons did not have a monoculture control. Record fresh areca fruit, companion crops, labour and yellow leaf disease separately; evaluate alternatives for severely affected gardens separately. State work priorities also cover disease control and replacement crops.'],
    ['沿海椰园不只看全省规模。海南椰子与可可试验各设单作比较；文昌椰子—花生案例同时更改滴灌、石灰和磷肥，土壤磷差不能单独归因于花生，也没有连续椰果产量。建议用同龄椰园、匹配投入，再以椰果数量和商品规格记录。',
     'Look at coastal stands as well as province totals. The coconut–cacao trial included separate monocultures. The Wenchang peanut case also changed drip irrigation, lime and phosphorus inputs, so it neither isolates a peanut effect nor supplies a coconut-yield series. Compare similar-age gardens with matched inputs and record coconut counts and market grades.'],
    ['南部、西部为果园现场候选，三亚全市数据和全省种植端／全链报道分别列。东方幼龄芒果园历史试验的伴作为扁豆、柱花草、甘薯、花生，另有芒果单作。成年园光、水和采收条件不同，不能沿用幼龄园试验。按相同树龄比较商品果、水肥成本和坡地覆盖。',
     'Southern and western orchards are field-site candidates. Keep Sanya municipal figures separate from province reports on primary and full-chain value. The Dongfang trial compared young mango with hyacinth bean, stylo, sweet potato or peanut against mango monoculture. Mature orchards differ in light, water and harvest operations; compare marketable fruit, water and fertiliser costs, and slope cover at the same tree age.'],
    ['香蕉是多年生大型草本，不当上层树种。幼龄胶园已有香蕉间作技术。在胶树为主要作物的配置中，早期香蕉现金流、胶树生长和开割后产量分别记；若香蕉是主要商品作物，需另设比较。',
     'Banana is a large perennial herb, not an upper-canopy tree. Intercropping methods already exist for young rubber stands. Track early banana cash flow, rubber growth and post-tapping yield separately when rubber is the main crop. Use a separate comparison where banana is the principal commodity.']
  ];
  const oldCards=v3?[...v3.querySelectorAll(':scope>.v3crop')]:[];
  for(let i=0;i<oldCards.length;i++){
    const originalSources=[...oldCards[i].querySelectorAll('a[href]')];
    const group=E('article',{class:'hn-plate',id:'h537-crop-method-'+i},[
      heading('h4',...planned[i].name),label(...comparisons[i],'hn-subnotes')
    ]);
    const refs=E('div',{class:'hn-chart-nav'});
    const sourceTitles=[
      ['Huang: trial','Qi: rubber agroforestry survey','Academy cost study','Provincial statistical bulletin'],
      ['Areca–pepper trial','Hainan understory programme','Hainan agricultural work priorities','Qionghai coffee densities','Provincial statistical bulletin'],
      ['Coconut–cacao trial','Wenchang coconut–peanut trial','Wenchang coconut understory programme','Provincial statistical bulletin'],
      ['Dongfang mango treatments','Sanya Statistics Bureau','Hainan mango industry report','Provincial statistical bulletin'],
      ['Academy: banana under rubber','Provincial communiqué, Table 2','Provincial statistical bulletin']
    ][i];
    originalSources.forEach((a,k)=>{const z=a.textContent;replace(a,lang(z,sourceTitles[k]??z));refs.append(a);});
    const byCrop=[
      [['#h537-rubber-records','胶园案例原数','Rubber trial and accounting figures']],
      [['#h537-study-coverage','试验覆盖','Field-study coverage'],['#h57-case-HN-QH-ARECA-COFFEE-RC','琼海咖啡原数','Qionghai coffee figures']],
      [['#hn-located-measurements','椰园实测与限定','Coconut plot measurements and scope']],
      [['#hn-located-measurements','芒果官方分项与来源','Mango figures and sources']],
      [['#v4-table','查看作物产量表','Crop output table']]
    ][i];
    group.append(links(byCrop),refs);priorityAnalysis.append(group);
  }
  priorityAnalysis.append(label('现场调查建议：保留现有胶树的林下经营、存量槟榔园伴作、沿海椰园或南部芒果园。分别用同龄单作作参照，独立记录主要作物、伴作、成本与劳动投入。','Field leads: understory management in existing rubber, companions in established areca, and coastal coconut or southern mango orchards. Use comparable same-age monocultures and record crops, companions, costs and labour separately.','hn-subnotes'),
    links([['#v3-rec','回到作物专题','Return to crop topics']]));
  methods.append(priorityAnalysis);
  if(v3){
    replace(v3,[E('div',{class:'hn-chart-nav'},planned.map(({name,group},i)=>
      link('#h537-crop-method-'+i,name[0]+' · '+group[0],name[1]+' · '+group[1]))),
      localMeasures,ranges]);
  }

  const coffee=original('h57-case-HN-QH-ARECA-COFFEE-RC');
  if(coffee){
    const vals=[...coffee.querySelectorAll('tbody tr a.h57-srcnum')];
    [['19.41','18.69'],['50.62','41.67']].forEach((t,i)=>{
      const a=vals[i];if(!a)return;
      a.setAttribute('href',deep(coffeeCase,t[0]+'%'));
      replace(a,[E('span',{class:'hn-sole-value','data-hn-verified-case-number':''},t[0]+' / '+t[1]+' %')]);
    });
  }

  const agroMethods=agTab('农林复合与林下经济：统计口径','Definitions: forestry understories and agroforestry','h537-agro-definitions',
    '省林下经济覆盖种植、养殖、林下采集和森林景观利用。橡胶专项研究是另一种地块与产值口径。同一胶园可能重复出现，不相加或据此计算省域农林复合占比。','Province-wide understory industries include cultivation, animal production, collection and forest landscape uses. A rubber study uses different units and denominators. The same plantation may appear in both, so do not add them or infer Hainan’s overall agroforestry share.');
  agroMethods.append(label('专项研究估计的潜在产值包含幼龄、成龄胶园伴作和成龄胶园干胶，并非实际销售，也未扣成本；按年估计不当期实绩。种植年份组不能直接等同开割阶段。','The study estimates potential gross output from companions in young and mature stands and dry rubber in mature stands. This is not sales, does not deduct costs, and is not annual observed performance. Stand age is not tapping status.','hn-subnotes'),
    links([[forestry24,'国家林草局原公布','National forestry agency release'],[forestry25,'海南省发布会原段','Original Hainan government briefing'],[forestry23,'海南林下经济构成原发布','Hainan’s original understory-sector release'],['#src-S26','省林下经济规划','Provincial understory plan'],[qiArticle,'Qi 等正式/调查范围','Qi et al., formal study and coverage'],['#src-S8','原有 Qi 等书目记录','Existing catalogue record for Qi et al.'],[qiInstitute,'热科院原面积分项','Institute area breakdown'],[qiAuthorT4,'作者表的潜在产值','Author table on potential output'],['#hn-located-measurements','幼龄和成龄面积分项表','Young and mature plot areas'],['#h537-study-coverage','调查覆盖范围','Study coverage'],['#agro','回到图表','Return to figures']]));
  methods.append(agroMethods);
  if(ag){
    const header=ag.querySelector('.section-header h2');
    if(header)replace(header,lang('农林复合与林下经济','Agroforestry and forest understories'));
    const lead=ag.querySelector('.section-header p');
    if(lead)replace(lead,lang('林下经济统计与橡胶专项调查分别列示。','Understory statistics and the rubber-specific survey are shown separately.'));
    const figure=ag.querySelector(':scope>figure');
    if(figure){
      ag.querySelector(':scope>.section-header')?.after(figure);
      const title=figure.querySelector('h3');
      if(title)replace(title,lang('各类林下经营：面积和产值占比','Understory activities: shares of area and output value'));
      const year=figure.querySelector('.figtop>.label');
      if(year)replace(year,[E('span',{class:'hn-sole-value'},'2023')]);
      const totals=[...figure.querySelectorAll('.two-col h4')];
      [['面积占比','Share of area','65','万亩','ten thousand mu'],['产值占比','Share of output value','48','亿元','hundred million CNY']].forEach(([z,e,n,uz,ue],i)=>{
        if(totals[i])replace(totals[i],[...lang(z,e),' · ',valLink(forestry23,n),' ',...lang(uz,ue)]);
      });
      readableOriginalTable(figure.querySelector('table'),'横向滚动查看完整构成表','Scroll across for the complete composition table','42rem');
      const fhead=figure.querySelectorAll('thead th');
      [['活动','Activity'],['面积（万亩）','Area (ten thousand mu)'],['面积占比','Area share'],['产值（亿元）','Output (hundred million CNY)'],['产值占比','Output share']].forEach(([z,e],i)=>{if(fhead[i])replace(fhead[i],lang(z,e));});
      const activities=[['林下种植','Cultivation'],['林下养殖','Animal production'],['林下采集','Collection'],['森林景观利用','Forest landscape uses']];
      for(const [i,r] of [...figure.querySelectorAll('tbody tr')].entries()){
        if(activities[i]&&r.cells[0])replace(r.cells[0],lang(...activities[i]));
        for(const [k,td] of [...r.cells].entries())if(k>0){
          const s=td.textContent.trim(),n=s.replace(/^约\s*/u,'');
          const rounded=s===n?[]:[...lang('约','About'),' '];
          replace(td,[...rounded,valLink(forestry23,n)]);
        }
      }
      const fcap=figure.querySelector('figcaption');
      if(fcap){
        const ref=fcap.querySelector('a');if(ref)replace(ref,lang('省林业局原发布','Original forestry bureau briefing'));
        replace(fcap,[...lang('占比由公布的取整数计算，不跨年使用。','Shares are calculated from reported rounded totals and are not carried across years.'),' ',ref]);
      }
    }
    const agTable=ag.querySelector(':scope>.table-block table');
    if(agTable){
      readableOriginalTable(agTable,'横向滚动查看完整口径表','Scroll across for all original measures','49rem');
      const cap=agTable.querySelector('caption');
      if(cap)replace(cap,lang('按原发布口径分别列示','Original figures by reporting scope'));
      const heads=[...agTable.querySelectorAll('thead th')];
      [['范围与时间','Scope and period'],['面积（万亩）','Area (ten thousand mu)'],['产量','Production'],['产值','Output value'],['出处','Source']].forEach(([z,e],i)=>{if(heads[i])replace(heads[i],lang(z,e));});
      const labels=[['海南林下经济','Hainan forest understory industries','2024'],['海南林下经济','Hainan forest understory industries','2025'],['海南橡胶农林复合','Hainan rubber agroforestry','2024'],['海南＋云南橡胶农林复合（同一研究）','Hainan and Yunnan rubber agroforestry (same study)','']];
      const areas=[['130',forestry24,'',''],['202',forestry25,'',''],['76.75',qiInstitute,'超过','Over'],['119.28',qiInstitute,'','']];
      const values=[['60',forestry24,'亿元','hundred million CNY','',''],['101',forestry25,'亿元','hundred million CNY','约','About'],['3.203',qiAuthorT4,'亿美元/年（潜在）','hundred million USD/year (potential)','',''],['61',qiInstitute,'亿元/年（潜在）','hundred million CNY/year (potential)','约','About']];
      const agRows=[...agTable.querySelectorAll('tbody tr')];
      const linkNames=[[['国家林草局','National forestry agency']],[['省林业局','Hainan forestry bureau']],[['面积','Area'],['作者稿表','Author table']],[['中国热科院','Chinese Academy of Tropical Agricultural Sciences']]];
      for(const [i,tr] of agRows.entries()){
        const [z,en,yr]=labels[i], [n,href,pz,pe]=areas[i], [out,ol,uz,ue,az,ae]=values[i];
        replace(tr.cells[0],[...lang(z,en),...(yr?[' · ',E('span',{class:'hn-sole-value'},yr),...(i===2?[' ',...lang('发表','publication')]:[])]:[])]);
        replace(tr.cells[1],[...(pz?[...lang(pz,pe),' ']:[]),valLink(href,n)]);
        replace(tr.cells[3],[...(az?[...lang(az,ae),' ']:[]),valLink(ol,out),' ',...lang(uz,ue)]);
        [...tr.cells[4].querySelectorAll('a')].forEach((a,k)=>replace(a,lang(...linkNames[i][k])));
        if(i===2)replace(tr.cells[2],[...lang('成龄复合胶园潜在干胶约','Potential dry rubber from mature intercropped stands: about'),' ',valLink(qiAuthorT4,'2.80'),' ',...lang('万吨/年','ten thousand tonnes/year'),' (',valLink(qiAuthorT4,'23,316'),' ',...lang('公顷','ha'),' × ',valLink(qiAuthorT4,'1,200'),' kg/ha/',...lang('年','year'),')']);
      }
    }
    ag.querySelector(':scope>.agro')?.remove();
    const scope=ag.querySelector(':scope>.lens');
    if(scope)replace(scope,[link('#h537-agro-definitions','查看定义、估算范围和原始出处','Definitions, estimate coverage and original sources')]);
  }


  // Preserve the earlier statistical views. These seven releases form one independent local series.
  const h538Sanya=[
    [2025,1,'2025lsgcrdzwjsgsc/202504/62a4ea5bdb374d9c9a857adf61848509',['202567','49.53','510.39','229.78']],
    [2025,2,'2025lsgcrdzwjsgsc/202507/97cb24d538dd453a9eea0af16dacb5bb',['487783','1222.70','1467.07','490.18']],
    [2025,3,'2025lsgcrdzwjsgsc/202511/01182145760e42a5bae2e6d316ecec91',['487783','4720.54','12587.90','680.72']],
    [2025,4,'2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3',['492610','7521.62','21925.60','946.81']],
    [2026,1,'2026lsgcrdzwjsgsc/202604/bbd936ef035044d9bc30072f93bb42df',['196002','111.02','542.09','287.81']],
    [2026,2,'2026lsgcrdzwjsgsc/202607/9960390403274d30817358c602e54af8',['465740','1728.95','1666.43','631.57']],
    [2026,3,'2026lsgcrdzwjsgsc/202611/41de26a29a1e4c42980101b3c4cb8652',['465897','3829','13776','826.96']],
    [2026,4,null,null]
  ];
  const h538Public=(entry)=>'https://tjj.sanya.gov.cn/tjjsite/'+entry[2]+'.shtml';
  const h538Periods=[['一季度','Q1'],['上半年','H1'],['前三季度','January–September'],['全年','Full year']];
  const h538CropGroups=[
    ['芒果（吨）','Mango (t)'],
    ['天然橡胶，干胶（吨）','Natural rubber, dry (t)'],
    ['槟榔，干果（吨）','Arecanut, dry fruit (t)'],
    ['椰子果实（万个）','Coconut fruit (10,000 fruit)']
  ];
  const seasonPanel=agTab('三亚：四种作物的季度产量','Sanya: quarterly output for four crops','h538-sanya-crop-season',
    '全市产量，切换原报累计值与同年累计表相减后的季度差额。椰子用果数，不能与其他作物的产量相加。',
    'Citywide output. Switch between reported year-to-date totals and differences between successive totals for the same year. Coconut is counted in fruit and cannot be added to the weight series.');
  const cumulativeOptions = ['原报累计','Reported cumulative'];
  const deltaOptions=['季度差额','Calculated quarter difference'];
  const seasonChoice=E('div',{class:'hn-quick-filter',style:'flex-wrap:wrap;overflow:visible',role:'group','aria-label':'三亚产量显示 / Sanya output view'},[
    E('button',{type:'button','data-h538-mode':'cumulative','aria-pressed':'true'},lang(...cumulativeOptions)),
    E('button',{type:'button','data-h538-mode':'difference','aria-pressed':'false'},lang(...deltaOptions))
  ]);
  const makeH538Table=(mode)=>{
    const isDiff=mode==='difference';
    const section=sourceTable([['年份与时段','Year and period'],...h538CropGroups],h538Sanya.map((entry,i)=>{
      const [yy,qq,path,fig]=entry;
      const prev=(qq===1)?null:h538Sanya[i-1];
      const header=E('th',{scope:'row'},[E('span',{class:'hn-sole-value'},String(yy)),' · ',...lang(...(isDiff?[
        ['一季度','Q1'],['二季度','Q2'],['三季度','Q3'],['四季度','Q4']
      ][qq-1]:h538Periods[qq-1]))]);
      const cells=h538CropGroups.map((_,k)=>{
        if(!fig)return E('td',{'data-h538-missing':'true'},lang('未发布','Not published'));
        const val=fig[k];
        const old=prev&&prev[3]&&prev[3][k];
        const formatted=(v,dec)=>v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});
        const dec=s=>s.includes('.')?s.split('.')[1].length:0;
        const dp=isDiff&&old?Math.max(dec(val),dec(old)):dec(val);
        const numeric=isDiff&&old?(Math.round(Number(val)*100)-Math.round(Number(old)*100))/100:Number(val);
        const uri=deep(h538Public(entry),val);
        const num=valLink(uri,formatted(numeric,dp));
        num.dataset.h538Output='true';
        const labelMode=isDiff&&old?['本期累计原表','Current cumulative source']:['原表','Original source'];
        const present=E('td',{'data-h538-crop':String(k)},[num]);
        num.setAttribute('title',labelMode.join(' / '));
        if(isDiff&&old){
          const prior=valLink(deep(h538Public(prev),old),'↶');
          prior.setAttribute('aria-label','前期累计原表 / Previous cumulative source');
          prior.setAttribute('title','前期累计原表 / Previous cumulative source');
          prior.classList.add('hn-h538-prior');
          present.append(' ',prior);
        }
        return present;
      });
      return E('tr',{'data-h538-period':String(yy)+'-'+String(qq)},[header,...cells]);
    }));
    section.id='h538-sanya-'+mode;
    section.setAttribute('role','region');
    section.setAttribute('tabindex','0');
    section.setAttribute('aria-label',isDiff?'季度差额表 / Calculated quarter differences':'原报累计表 / Reported cumulative totals');
    section.setAttribute('data-h538-series-table',mode);
    section.querySelector('table').style.minWidth='47rem';
    section.hidden=isDiff;
    return section;
  };
  const h538Raw=makeH538Table('cumulative'), h538Diff=makeH538Table('difference');
  seasonChoice.addEventListener('click',e=>{
    const pressed=e.target.closest('button[data-h538-mode]');
    if(!pressed)return;
    const d=pressed.dataset.h538Mode==='difference';
    h538Diff.hidden=!d;h538Raw.hidden=d;
    seasonChoice.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===pressed)));
  });
  seasonPanel.append(seasonChoice,h538Raw,h538Diff,label('手机可左右滑动查看其余作物。','Swipe sideways on a phone to see the remaining crops.','hn-subnotes'),links([
    ['#h538-sanya-origins','原表与差额口径','Source releases and how differences are calculated'],
    ['#h538-understory-new','林下经营：补充实地记录','Understory operations: additional field records']
  ]));
  hosts.get('stage').append(seasonPanel);

  const h541Data={"sanya":[{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"菠萝","area":"2281","output":"2409","area_pct":"447.1","output_pct":"131.1","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"芒果","area":"359427","output":"474838","area_pct":"-2.9","output_pct":"1.2","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"香蕉","area":"7382","output":"22556","area_pct":"-9.7","output_pct":"-15.2","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"火龙果","area":"5677","output":"16221","area_pct":"-2.8","output_pct":"-7.3","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"天然橡胶（干胶）","area":"127098","output":"6846.93","area_pct":"16.8","output_pct":"-4.5","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"椰子（果实）","area":"12257","output":"829.22","area_pct":"-4.0","output_pct":"-0.7","output_linked_existing":false},{"year":2024,"published":"2025-01-27T17:25+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2024lsgcrdzwjsgsc/202501/3ce5b17d39ff423b834e1c9b2e4ec995.shtml","crop":"槟榔（干果）","area":"87762","output":"24793","area_pct":"0.9","output_pct":"3.6","output_linked_existing":false},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"菠萝","area":"1212","output":"2028","area_pct":"-46.9","output_pct":"-15.8","output_linked_existing":false},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"芒果","area":"361419","output":"492610","area_pct":"0.6","output_pct":"3.7","output_linked_existing":true},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"香蕉","area":"6012","output":"15579","area_pct":"-18.6","output_pct":"-30.9","output_linked_existing":false},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"火龙果","area":"5349","output":"11640","area_pct":"-5.8","output_pct":"-28.2","output_linked_existing":false},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"天然橡胶（干胶）","area":"149489","output":"7521.62","area_pct":"17.6","output_pct":"9.9","output_linked_existing":true},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"椰子（果实）","area":"13048","output":"946.81","area_pct":"6.5","output_pct":"14.2","output_linked_existing":true},{"year":2025,"published":"2026-01-30T17:28+08:00","link":"https://tjj.sanya.gov.cn/tjjsite/2025lsgcrdzwjsgsc/202601/040e209416134ee78596577519cf6af3.shtml","crop":"槟榔（干果）","area":"95280","output":"21925.60","area_pct":"8.6","output_pct":"-11.6","output_linked_existing":true}],"orchards":[{"公告":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7471&m=content","定位深链":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7471&m=content#:~:text=158%20%E6%A0%AA","挂牌期":["2026-09-15","2026-09-28"],"地块":"海口三江镇丁荣水库南侧007165，独立槟榔园","实际数据":{"挂牌园地面积亩":"26.71","槟榔株数原口径约":158,"树龄年":25,"原列阶段":"盛产期"},"限制":"套种香蕉只是公告描述的将来选择，未见现有香蕉或真实间作，未见首次结果年和产量。"},{"公告":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7676&m=content","定位深链":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7676&m=content#:~:text=1638%E6%A0%AA","挂牌期":["2026-11-03","2026-11-16"],"地块":"海口红旗镇/三江镇项目组，0331526的槟榔种植分宗ZZ-09","实际数据":{"槟榔区面积亩":"131.74","1至4年组原株数":1638,"25年组原株数":2511},"限制":"没有两个组各自的面积或产量，也不对25年组擅加盛产期；同宗其他作物分区不能视作间作；官方数量树龄以林业调查、现场为准，评估仅抽盘。"},{"公告":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7483&m=content","定位深链":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7483&m=content#:~:text=1638%E6%A0%AA","挂牌期":["2026-09-17","2026-09-30"],"地块":"0331526同宗在九月的较大整体挂牌（非又一园）","实际数据":{"整个挂牌租区面积亩":"217.17","槟榔1至4年约株数":1638,"槟榔25年约株数":2511,"香蕉1.5年约株数":720},"限制":"两个槟榔批次和十一月ZZ-09相同，只保整体/子区口径差别、不叠加。全宗内还有其他作物，不能从项目册推成既有共栽。"},{"公告":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7665&m=content","定位深链":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7665&m=content#:~:text=145%20%E6%A0%AA","挂牌期":["2026-10-30","2026-11-12"],"地块":"三江镇丁荣水库南侧0123889的幼龄槟榔种植分宗ZZ-07","实际数据":{"面积亩":"7.47","原列幼龄株数":145,"同宗先公告7471年龄年":"1–2"},"限制":"同样来自一档林业摸查，不另计作独立生育记录；未计挂牌底价是估价口径，不等同绝无产量。"},{"公告":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7676&m=content","定位深链":"https://www.hncq.cn/index.php?a=show&c=index&catid=79&id=7676&m=content#:~:text=2265","挂牌期":["2026-11-03","2026-11-16"],"地块":"红旗镇、三江镇项目的另一宗ZZ-03白心番石榴园008096","实际数据":{"树龄年":7,"原列挂果株数":2265,"面积亩":"50.18"},"限制":"挂牌所见挂果不等于确知首次结果/采摘，也不是槟榔冠层配套的现场证据。"}]};
  const h541CropEN={'菠萝':'Pineapple','芒果':'Mango','香蕉':'Banana','火龙果':'Dragon fruit','天然橡胶（干胶）':'Natural rubber (dry)','椰子（果实）':'Coconut fruit','槟榔（干果）':'Arecanut (dry)'};
  const h541OutUnit=[['吨','t'],['万个','10,000 fruit']];
  const n541=(v)=>{const d=v.includes('.')?v.split('.')[1].length:0; return Number(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});};
  const annual541=agTab('三亚：七种作物面积与产量','Sanya: area and output for seven crops','h541-sanya-annual',
   '市统计局原表。面积采用原表“播种（累计）/期末收获面积”合列，不是种植总面积；椰子计果数，其他作物按重量。年度为原统计年，不是次年发布年。',
   'Original Sanya Statistics Bureau releases. The area column is the source’s combined cumulative-sown / end-period-harvested field, not total planted area. Coconut is counted as fruit; other products are measured by weight. Years are observation years, not publication years.');
  const numeric541=(q,k,suffix='')=>{
   const v=q[k];
   return E('td',{'data-h541-number':k},[valLink(deep(q.link,v),n541(v)+suffix)]);
  };
  const annualYears=[2024,2025];const outputExisting={'芒果':0,'天然橡胶（干胶）':1,'槟榔（干果）':2,'椰子（果实）':3};
  const t541=sourceTable([['统计年','Year'],['作物','Crop'],['原表面积（亩）','Reported area (mu)'],['产量','Output'],['产量单位','Output unit'],['面积同比','Area YoY'],['产量同比','Output YoY']],h541Data.sanya.map(q=>{
    const initial=(q.crop==='椰子（果实）')?1:0;
    let yd;
    if(q.output_linked_existing) {
      yd=E('td',{'data-h541-existing-output':String(outputExisting[q.crop])},[
        link('#h538-sanya-cumulative','查看已列的全年累计','See existing full-year total')]);
      yd.querySelector('a').addEventListener('click',()=>seasonChoice.querySelector('[data-h538-mode="cumulative"]').click());
    }else yd=numeric541(q,'output');
    return E('tr',{'data-h541-sanya-year':String(q.year),'data-h541-crop':q.crop},[
      E('th',{scope:'row'},[E('span',{class:'hn-sole-value'},String(q.year))]),
      E('td',{},lang(q.crop,h541CropEN[q.crop])),numeric541(q,'area'),yd,E('td',{},lang(...h541OutUnit[initial])),
      numeric541(q,'area_pct','%'),numeric541(q,'output_pct','%')]);
  }));
  t541.querySelector('table').style.minWidth='43rem';
  annual541.append(t541,label('同比为原表值，食物重量和果数不可相加。为免重复，早前已展示的全年累计产量从表内跳回原季度累计行；未换算同年面积变动或收入。','Growth rates come from the source. Do not add fruit counts to weights. Where a full-year total is already shown above, follow its cross-link. These are not production revenues or calculated land-area changes.','hn-subnotes'),
    links([['#h541-official-source-scope','年表及时间口径','Annual sources and timestamps']]));
  hosts.get('stage').append(annual541);
  const orchard541=agTab('海口：挂牌资料中的真实园地记录','Haikou: orchard records in public listings','h541-haikou-orchard',
    '公开资产资料引用现场清查或抽盘；仅同一地块的已列树龄和阶段，不是海南占比、首结果年龄、实际采收或套种。',
    'Public asset listings cite inventories or spot checks. These are reported ages or stages for individual parcels, not provincial shares, first-bearing ages, harvested output, or intercropping.');
  const orchard=h541Data.orchards;
  const O=(old,k,display,search=null)=>valLink(deep(old['公告'],search||old['实际数据'][k]+'') ,display);
  const span541=(t)=>E('span',{class:'hn-sole-value'},t);
  const oRow=(zh,en,a,b,c,d)=>E('tr',{},[E('th',{scope:'row'},lang(zh,en)),E('td',{},a),E('td',{},b),E('td',{},c),E('td',{},d)]);
  const ageRangeLink=valLink(orchard[0]['公告']+'#:~:text='+encodeURIComponent('槟榔约145株为1-2年树龄'),'1–2');
  const list=[
    oRow('三江镇丁荣水库南侧独立槟榔园','Standalone areca orchard, south of Dingrong Reservoir',O(orchard[0],'挂牌园地面积亩','26.71'),
      O(orchard[0],'树龄年','25'),[...lang('约','Approx.'),' ',O(orchard[0],'槟榔株数原口径约','158')],
      lang('原列盛产期；未给实际产量','Listed at full bearing; actual harvest not reported')),
    oRow('红旗镇、三江镇槟榔分宗','Areca subparcel, Hongqi and Sanjiang',O(orchard[1],'槟榔区面积亩','131.74'),
      [valLink(orchard[1]['定位深链'],'1–4'),' ／ ',valLink(orchard[1]['定位深链'],'25')],[O(orchard[1],'1至4年组原株数','1,638'),' ／ ',O(orchard[1],'25年组原株数','2,511')],
      lang('两组株数对应两年龄段，未报各自面积或生产阶段','Counts align with the two age bands; their individual areas and bearing stages are not reported')),
    oRow('三江镇槟榔幼龄分宗','Young areca subparcel, Sanjiang',O(orchard[3],'面积亩','7.47'),
      ageRangeLink,O(orchard[3],'原列幼龄株数','145'),
      lang('本公告列幼龄；树龄来自同宗此前清查。非独立二例','Listed as young; the age comes from a prior check of the same parcel, not another example')),
    oRow('红旗镇、三江镇白心番石榴分宗','White guava subparcel, Hongqi and Sanjiang',O(orchard[4],'面积亩','50.18'),O(orchard[4],'树龄年','7'),O(orchard[4],'原列挂果株数','2,265'),
      lang('原列挂果株数；不等于首结果或同期实采','Reported fruit-bearing trees; first bearing or harvest are not established'))
  ];
  const ot=sourceTable([['挂牌地块','Listed parcel'],['总面积（亩）','Area (mu)'],['公告树龄（年）','Reported age (years)'],['原株数','Reported tree counts'],['可证状态','Reported stage and scope']],list);ot.querySelector('table').style.minWidth='41rem';
  orchard541.append(ot,links([['#h541-official-source-scope','地块原公告与相同分宗','Original parcel listings and overlap']])); hosts.get('stage').append(orchard541);
  const h541Sources=E('section',{id:'h541-official-source-scope',class:'hn-plate'},[
    heading('h3','历史报价时间、三亚年表与地块原件','Historic price timestamps, Sanya reports, and original parcel listings'),
    label('价格的观察日/月、原页显示的发布时间、页面元数据时间分开保存。若历史回放需要确定先后，保守纳入时点取所见精度区间的较晚终点，不是证实的首次公开时间。原报只有日期的不补时刻；不提前使用后来发布的月均。','Each quote retains an observation period, the displayed release time, and the publisher metadata time separately. For historical replay, use the later precision-interval endpoint as a conservative cut-in, not a claim to know first availability. Date-only sources receive no invented time. A monthly mean is unavailable before its publication.','hn-subnotes'),
    label('早期两张天然橡胶日报未注明折干或制度，与其他官方胶价保持独立。县均不作省价；日、月不互填。县名保原。','Two early rubber bulletins did not state a dry-content basis or monitoring protocol; they stay separate. County means are not provincial prices. Daily and monthly series do not fill one another. County names follow source labels.','hn-subnotes'),
    sourceTable([['统计年度','Observation year'],['原页公布（北京时间）','Published on the source page (Beijing time)'],['三亚统计局原表','Sanya Statistics Bureau release']],annualYears.map(y=>{
      const r=h541Data.sanya.find(q=>q.year===y);
      return E('tr',{},[E('th',{scope:'row'},span541(String(y))),E('td',{},valLink(deep(r.link,r.published.slice(11,16)),r.published)),E('td',{},link(r.link,'原全年累计表','Original full-year release',launch))]);
    })),
    links([['#h540-drc-price-sources','看原日报月报的异值','See original daily/monthly discrepancies'],['#h541-sanya-annual','回三亚年表','Return to the Sanya annual table'],['#h541-haikou-orchard','回海口地块记录','Return to the Haikou orchard records']]),
    label('同一海口租区九月整体与十一月槟榔分宗不再计为两个园，其他作物的另分区或公告拟套种不能当实地已间作。挂牌期间并非树龄测量日。','A September parent lease and a November areca listing are not two orchards. Other crop parcels and proposed intercropping do not establish actual intercropping. Listing dates are not tree-age observation dates.','hn-subnotes'),
    links(orchard.map((q,i)=>[q['公告'],['独立槟榔园原告','槟榔分宗原告','同宗九月整体公告','幼龄分宗原告','白心番石榴分宗公告'][i],['Standalone areca listing','Areca subparcel listing','September parent listing for same subparcel','Young areca listing','White guava subparcel listing'][i]]))
  ]);
  methods.append(h541Sources);
  // Department-specific tables are independent. Update their locale when their mounted section is near the viewport,
  // without rebuilding unrelated table DOM inside the language-button event.
  const pendingSpecialLocale=new Map();
  let specialLocaleTask=0;
  const inRange=(node)=>{
    if(!node.isConnected||!node.getClientRects().length)return false;
    const r=node.getBoundingClientRect();
    return r.bottom>=-260 && r.top<=innerHeight+260;
  };
  const scheduleSpecialLocale=()=>{
    if(specialLocaleTask||!pendingSpecialLocale.size)return;
    specialLocaleTask=requestAnimationFrame(()=>setTimeout(()=>{
      specialLocaleTask=0;
      let nextJob;
      for(const [job,mode] of pendingSpecialLocale){
        if(!job.sections.length||job.sections.some(inRange)){nextJob=[job,mode];break;}
      }
      if(!nextJob)return;  // below-fold/closed topics remain queued until revealed
      const [job,mode]=nextJob;
      pendingSpecialLocale.delete(job);
      if(job.applied!==mode){job.applied=mode;job.callback(mode);}
      scheduleSpecialLocale();
    },0));
  };
  const specialLocaleVisibility='IntersectionObserver' in window?
    new IntersectionObserver(()=>scheduleSpecialLocale(),{rootMargin:'260px 0px'}):null;
  const forSpecialSection=(mount,data,deps)=>{
    const sections=[];
    const sectionFactory=(...args)=>{const section=agTab(...args);sections.push(section);return section;};
    const subscribe=(callback)=>{
      const job={callback,sections,applied:preferredLanguage()};
      return watchLanguage(next=>{
        if(job.applied===next){pendingSpecialLocale.delete(job);return;}
        pendingSpecialLocale.set(job,next);
        scheduleSpecialLocale();
      });
    };
    mount(data,{...deps,agTab:sectionFactory,watchLanguage:subscribe});
    sections.forEach(section=>specialLocaleVisibility?.observe(section));
  };
  window.addEventListener('hashchange',scheduleSpecialLocale);
  window.addEventListener('resize',scheduleSpecialLocale,{passive:true});
  // Scroll also covers browsers without IntersectionObserver; requestAnimationFrame already coalesces callbacks.
  window.addEventListener('scroll',scheduleSpecialLocale,{passive:true});
  forSpecialSection(mountRegional542,regional542,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountScope543,evidence543,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountPeriodic593,data593,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountObservations544,observations544,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountTownStage545,observations545,{E,lang,label,heading,link,links,agTab,valLink,hosts,methods,preferredLanguage});
  forSpecialSection(mountRubberStage546,rubberEvidence546,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountQionghaiAreca547,evidence547,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountSourceBoundaries548,stage548,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountArecaPriceBudget549,areca549,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountCropStage551,stage551,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  mountStage5106(stage5106,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountCompanyHistory5107({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountAuction5115({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountHistory5116({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountRubber5130({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountDuoyuan5133({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mount5137({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mountRetail5140({E,lang,agTab,hosts,valLink,sourceTable,preferredLanguage,watchLanguage,extraDays:retailDays5141(workbench5103.retail)});
  mountMango5141({E,lang,agTab,hosts,valLink,sourceTable,preferredLanguage,watchLanguage,oldPrice:()=>window.hnEnsurePriceSource()});
  mount5143({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mount5142({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mount5145({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mount5146({E,lang,valLink,sourceTable,preferredLanguage,watchLanguage,methods});
  mount5148({E,lang,valLink,sourceTable,preferredLanguage,watchLanguage,methods});
  mount5149({E,lang,valLink,sourceTable,preferredLanguage,watchLanguage,methods});
  mount5150({E,lang,valLink,preferredLanguage,watchLanguage,methods});
  mount5144({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mount5136({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mount5135({E,lang,agTab,hosts,methods,valLink,sourceTable,preferredLanguage,watchLanguage});
  mountRubber5134({E,lang,agTab,hosts,valLink,sourceTable});
  mountBanana5134({E,lang,agTab,hosts,valLink,sourceTable});
  mountFsc5117({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountOriginHistory5113({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountOrigin5118({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountSCRWF5119({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountCars5121({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountRehabRules5122({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountTd5123({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountAreca5124({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountHirub5125({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountLocalOperating5126({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountField5127({E,lang,label,heading,links,agTab,valLink,hosts,methods});
  mountQuarter5129(local582,data593,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountReports5128({E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods});
  mountHq2025({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  mountOfficial2022({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods});
  forSpecialSection(mountHistorical552,historical552,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountEstate553,estate553,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountCounties554,counties554,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mountLocal555,{...local555,county:[...local555.county,...local556.county,...local559.county],stage:[...local555.stage,...local556.stage,...local557.stage,...local558.stage,...local559.stage,...local569.stage,...local570.stage,...local571.stage,...local576.stage,...local579.stage,...local583.stage,...local586.stage,...local587.stage,...local589.stage,...local590.stage],context:[...local556.context.map(g=>g.id!==local583.qiongzhongClarification.id?g:{...g,rule:g.rule.map((t,i)=>t+" "+local583.qiongzhongClarification.rule[i]),extraSources:[...(g.extraSources||[]),local583.qiongzhongClarification.url],rows:g.rows.map(r=>r.id!==local583.qiongzhongClarification.row?r:{...r,name:local583.qiongzhongClarification.name,loc:local583.qiongzhongClarification.loc})}),...local557.context,...local559.context,...local568.context,...local569.context,...local570.context,...local571.context,...local572.context,...local574.context,...local575.context,...local576.context,...local577.context,...local578.context,...local580.context,...local581.context,...local582.context,...local584.context,...local586.context,...local587.context,...local589.context,...local591.context,...local592.context],reference:[...local556.reference,...local557.reference.map(r=>r.id==='cnipa632-three-gis'?{...r,rows:[...r.rows,...local568.giFertilizerAgeRows]}:r),...local580.reference]},{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});


  {
    const w=local591.crosscheck;
    const section=document.querySelector('#h554-source-wn24');
    if(section) section.append(E('div',{class:'hn-subnotes',id:'h591-wanning-yearbook-crosscheck'},[
      label(w.explanation[0],w.explanation[1]),
      links([[w.pdf,...w.sourceLoc],['#h555-row-wanning-yearbook24-rubber-harvested','万宁橡胶面积原数','Wanning rubber area figures'],['#h555-row-wanning-yearbook24-coconut-year-end','万宁椰子面积原数','Wanning coconut area figures']])
    ]));
  }

  {
    const w=local592.crosscheck;
    const oldReport=document.querySelector('#h59-regional-values');
    if (oldReport) oldReport.append(E('div',{class:'hn-subnotes',id:'h592-ledong-areca-source-conflict'},[
      label(w.explanation[0],w.explanation[1]),
      links([[w.yearbook,...w.yearbookLoc],[w.media,...w.mediaLoc],['#h555-row-le2024-yearbook-areca-harvested','乐东年鉴收获面积原数','Ledong yearbook harvested-area figure'],['#h555-row-wn2024-yearbook-areca-output','万宁年鉴总产量原数','Wanning yearbook total output figure']])
    ]));
  }

  forSpecialSection(mount585,data585,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount560,data560,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount561,data561,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount562,data562,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount563,data563,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount564,data564,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount595,data595,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount596,data596,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount597,data597,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount598,data598,{E,lang,label,heading,link,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount599,data599,{E,lang,agTab,valLink,links,sourceTable,hosts,methods,preferredLanguage});
  forSpecialSection(mount5100,data5100,{E,lang,agTab,valLink,links,sourceTable,hosts,methods,preferredLanguage});
  mountPriceAudit557({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods,preferredLanguage,watchLanguage});
  const seasonSources=E('section',{id:'h538-sanya-origins',class:'hn-plate'},[
    heading('h3','三亚产量：官方原表与口径','Sanya output: original tables and definitions'),
    label('同一年度内用本期累计减去上期累计。差额不是另报的独立季度值，历史修订也可能影响差额。同期相等只是原报差额为零，不能证明所有果园停收；不同作物不共用单位。未发布年末值留空。','Subtract the preceding published total within the same calendar year. Differences are not independently reported quarterly observations and can reflect revisions. Equal totals do not establish that every orchard stopped harvesting. Do not combine product units. Unpublished year-end figures stay blank.','hn-subnotes'),
    label('只使用原表产量列，不对面积求差，不作为全省、树龄、挂果率、销售量或成交价。干槟榔产量不能乘鲜果价格。','Use only the original output column. These figures do not measure area changes, province totals, tree age, fruit-set rates, sales quantities or prices. Do not multiply dry arecanut output by fresh-fruit prices.','hn-subnotes'),
    sourceTable([['年份与时段','Year and period'],['官方原表','Official table']],h538Sanya.filter(a=>a[2]).map(a=>
      E('tr',{},[
        E('th',{scope:'row'},[E('span',{class:'hn-sole-value'},String(a[0])),' · ',...lang(...h538Periods[a[1]-1])]),
        E('td',{},link(h538Public(a),'三亚市统计局季度原表','Sanya Statistics Bureau: original release',launch))
      ]))),
    links([['#h538-sanya-crop-season','返回三亚四作物产量表','Return to the four-crop output table']])
  ]);
  const h538Forestry='https://paper.people.com.cn/rmrbhwb/pc/content/202612/17/content_30197264.html';
  const h538CATAS='https://www.catas.cn/contents/8/254868.html';
  const h538Post='https://www.hainanfp.com/xinwen/2026/show-16925.html';
  const newUnder=agTab('林下经营：补充实地记录','Understory operations: additional field records','h538-understory-new',
    '全省林下经济统计与单个橡胶复合经营点不同，不汇总。','A province-wide understory statistic and a local rubber intercropping site use different denominators and are not combined.');
  const h538Case=(scopeZ,scopeE,value,unitZ,unitE,url,limZ,limE,stamp)=>E('tr',{},[
    E('th',{scope:'row'},[...lang(scopeZ,scopeE),' · ',valLink(url,stamp)]),
    E('td',{},[valLink(url,value),' ',...lang(unitZ,unitE)]),
    E('td',{},lang(limZ,limE))
  ]);
  newUnder.append(sourceTable([['范围','Scope'],['原报值','Reported figure'],['口径','Definition']],[
    h538Case('海南林下经济发展利用总面积','Hainan: total land used for understory economic activity','246','万亩（约）','ten thousand mu, approximate',deep(h538Forestry,'约246万亩'),'截至前三季度的初步统计，不是农林复合系统总面积，不等年底预计。','Preliminary through Q3; not the area of all agroforestry, and not a year-end projection.','2026'),
    h538Case('屯昌坡心镇：橡胶林下草豆蔻试种','Poxin, Tunchang: trial of cao dou kou (Chinese cardamom) under rubber','200','亩','mu',deep(h538CATAS,'200亩当作草豆蔻'),'原文记当月种植、另划出试验面积；不是经营者的全部橡胶林，也不是已采收面积。','The report records planting in that month and specifies the trial allocation. This is neither the entire rubber holding nor the area harvested.','2023-08')
  ]),links([['#h538-new-understory-sources','查看林下实地和统计出处','Open the underlying field and statistical sources']]));
  hosts.get('systems').append(newUnder);
  const underSources=E('section',{class:'hn-plate',id:'h538-new-understory-sources'},[
    heading('h3','林下经营：统计和地块来源','Understory operations: sources'),
    label('林业局数据见报纸原版。草豆蔻试种由热科院记录，后续现场只证明有采后晾晒，不足以核对首次实际采收日期、全部试验地块或实收产量。','The forestry bureau figure is cited in the original newspaper. CATAS records trial planting. A later field report documents drying, not the date of the first realized harvest, total area harvested or output.','hn-subnotes'),
    links([[deep(h538Forestry,'约246万亩'),'林业局初步统计的原刊段落','Forestry bureau figure in the original report'],[deep(h538CATAS,'200亩当作草豆蔻'),'热科院原文试种面积','CATAS field report and trial area'],[deep(h538Post,'晾晒草豆蔻'),'后来现场采后照片','Later post-harvest field photos'],['#h538-understory-new','返回补充数据表','Return to the field records table']])
  ]);
  methods.append(seasonSources,underSources);

  // Operational stages checked against original sources. No one site is a province denominator.
  const h539Rubber='https://www.cfachina.org/aboutassociation/associationannouncement/202210/P020221027641372502822.pdf#page=29';
  const h539Coco='https://www.hainanfp.com/xinwen/2024/show-10441.html';
  const h539CocoPlot=deep(h539Coco,'占地2500亩');
  const h539CocoYear=deep(h539Coco,'2017年，公司引进新品种椰子');
  const h539CocoPick=deep(h539Coco,'农户正在采摘金椰子');
  const h539Pandan=deep('https://www.hainanfp.com/xinwen/2024/show-10901.html','椰子树下套种斑斓');
  const h539Areca='https://dbba.sacinfo.org.cn/portal/download/71cb60e07073553134820bd344e822ecb02ccd86ed3e330c37b87513a9921637#page=7';
  const h539Draft='https://amr.hainan.gov.cn/hd/zjdc/202612/t20261223_4200909.html';
  const h539DraftDoc='https://amr.hainan.gov.cn/hd/zjdc/202612/P020261223426124130392.docx';
  const h539Stages=agTab('橡胶、椰子、槟榔：生产阶段原始记录','Rubber, coconut and areca: documented production stages','h539-stage-field-observations',
    '区分已开割、现场采摘和首次结果。地方案例不代表海南全省。','Distinguishes trees in tapping, on-site harvest and first fruiting. Local cases do not represent Hainan as a whole.');
  h539Stages.append(sourceTable([['对象','Crop and site'],['日期或观察','Date or observation'],['数据口径','Reported measure']],[
    E('tr',{'data-h539-stage':'rubber'},[
      E('th',{scope:'row'},lang('白沙 · 天然橡胶','Baisha · natural rubber')),
      E('td',{},[valLink(h539Rubber,'2022-08-19'),' · ',...lang('已开割胶林','Rubber stands already in tapping')]),
      E('td',{},[valLink(h539Rubber,'6.67'),' ',...lang('万亩，保险试点覆盖面积','× 10,000 mu covered by the insurance pilot')])
    ]),
    E('tr',{'data-h539-stage':'coconut-area'},[
      E('th',{scope:'row'},lang('屯昌嘉乐潭 · 椰子','Jialetan, Tunchang · coconut')),
      E('td',{},[valLink(h539CocoPick,'2024-10-14'),' · ',...lang('现场实际采摘','Harvest observed on site')]),
      E('td',{},[valLink(h539CocoPlot,'2,500'),' ',...lang('亩园区总面积，不是椰下斑斓面积','mu for the whole estate, not pandan area')])
    ]),
    E('tr',{'data-h539-stage':'coconut-variety'},[
      E('th',{scope:'row'},lang('同一屯昌椰园','Same coconut estate')),
      E('td',{},[valLink(h539CocoYear,'2017'),' · ',...lang('引进并栽种新品种','New cultivars introduced and planted')]),
      E('td',{},link(h539Pandan,'后来影像见椰下斑斓，未报告斑斓面积','Later photographs document pandan under coconut; its area was not reported',launch))
    ]),
    E('tr',{'data-h539-stage':'areca'},[
      E('th',{scope:'row'},lang('槟榔 · 海南地方标准','Areca · Hainan provincial standard')),
      E('td',{},link(h539Areca,'幼龄：定植成活至首次结果前','Young: established in the field, before first fruiting',launch)),
      E('td',{},link(h539Areca,'结果树：首次结果后；不是固定树龄或首次采收','Bearing: after first fruiting; not a fixed age or a first harvest',launch))
    ])
  ]),links([['#h539-stage-source-boundaries','生产阶段口径与原文','Production-stage definitions and sources']]));
  hosts.get('stage').append(h539Stages);
  const h539StageSources=E('section',{class:'hn-plate',id:'h539-stage-source-boundaries'},[
    heading('h3','生产阶段：原始观察及适用范围','Production stages: original observations and boundaries'),
    label('白沙记录的是保险项目覆盖的既有开割胶林，不能作为全县开割面积或实产。屯昌记录的是现场已经采果，不知道第一次采果的日期；椰园照片没有给出斑斓面积。','Baisha reports existing tapped stands covered by an insurance pilot, not total county area or realized output. Coconuts were harvested at the Tunchang visit, but the first harvest date and pandan area are not reported.'),
    label('海南市场监管部门的橡胶林下生姜征求意见稿不是现行标准。编制说明列出儋州那大镇茶山村和大成镇红灯村的实地调研，以及试验基地长势和光合观测；不采用建议密度、未公布的产量或收益。','Hainan’s rubber–ginger draft is not in force. Its background document records site visits to Chashan and Hongdeng in Danzhou and experimental observations of growth and photosynthesis. It supplies neither a verified density standard nor measured yield or income for these sites.'),
    links([[h539Rubber,'中国期货业协会原报告','Original China Futures Association report'],
           [h539CocoPick,'屯昌现场采摘原报道','Original Tunchang harvest visit'],
           [h539Pandan,'同园椰下斑斓原图文','Pandan at the same estate'],
           [h539Areca,'国家标准平台：槟榔术语原页','National standards platform: original areca definitions'],
           [h539Draft,'市场监管部门征求意见通知','Hainan regulator’s consultation notice'],
           [h539DraftDoc,'编制说明原件 · 实地调研见第五节','Original background document · field visits in section five'],
           ['#h539-stage-field-observations','返回生产阶段数据表','Return to production-stage table']])
  ]);
  const h539Prices=E('section',{class:'hn-plate',id:'h539-price-source-boundaries'},[
    heading('h3','新增收购价格原表与频率','Additional original procurement price series'),
    label('新华指数的海南普通香蕉逐日原价独立于同期周均、皇帝蕉和其他市场。只有原表刊出的日期显示；无价格不是零。历史芒果保留品种区间和原表的“同上月”。','Daily Xinhua ordinary banana quotations are separate from weekly averages, imperial bananas and other markets. Only dates in the original tables appear; a missing price is not zero. Historical mango quotations retain their original cultivar ranges and carry-forward notation.'),
    label('天然橡胶旧档报价和原刊回核不一致时保留旧值及原出处，不用单月环比反推缺月，不拼标准胶销区价。','The existing natural rubber data are preserved when a new source check does not resolve a discrepancy. Do not fill missing months from stated month-on-month changes or combine farmgate latex with destination-market standard rubber.'),
    links([['https://indices.cnfin.com/5051/index.html','新华指数资料总档','Xinhua Index archive'],
           ['https://aoc.caas.cn/2017/baogao/shuiguo2.pdf#page=14','中国农科院农业展望会议芒果原表','CAAS outlook conference: original mango table'],
           ['#hnprice','返回价格图表与逐条出处','Return to price chart and individual citations']])
  ]);
  const d540Day='https://plan.hainan.gov.cn/sfgw/110201/202607/f8f76048013a443389e1d193de436ab1.shtml#:~:text=14.09',
        d540Month='https://plan.hainan.gov.cn/sfgw/110201/202608/a982d19eacd7470083c3ee89c4d81e0b.shtml#:~:text=14.29',
        d540Avg='https://plan.hainan.gov.cn/sfgw/110201/202608/a982d19eacd7470083c3ee89c4d81e0b.shtml#:~:text=13.88',
        d540LingD='https://plan.hainan.gov.cn/sfgw/110201/202109/dd47b4448e4f4760b9fb48957bde0fac.shtml#:~:text=%E9%99%B5%E6%B0%B4',
        d540LingM='https://plan.hainan.gov.cn/sfgw/110201/202110/a8a5ff6a6aa343cf801e0630d532459f.shtml#:~:text=%E9%99%B5%E6%B0%B4';
  const d540Value=(href,v)=>E('a',{href,rel:'noopener noreferrer',target:'_blank',class:'hn-sole-value'},[v]);
  const drc540=E('section',{class:'hn-plate',id:'h540-drc-price-sources'},[
    E('h3',{},lang('省价格监测中心：日报、月报及异值','Hainan Price Monitoring Center: daily and monthly tables')),
    E('p',{},lang('收购日按原表日期，网页发表时间另记。天然橡胶按原监测点干含量折算；槟榔为符合加工品质的鲜果。县域、原监测市县汇总及原省级汇总不同，不从市县均值推全省。','Observation dates come from the source tables; publication dates are separate. Rubber quotes use dry-content equivalents, and areca quotes cover fresh fruit for processing. A county price or a monitoring-county mean is not a province-wide price.')),
    E('p',{},lang('日图只采日报，月图只采当月原报月平均。不同监测制度不连线；未收购、未收胶与未报数均不补成零价。月份的采价子列仍在原件，不作为额外日报数据。','Daily charts use daily bulletins; monthly charts use the reported monthly means. Different monitoring protocols remain separate. No purchases or missing quotes are not zero prices. Dated columns in monthly originals are not added as daily bulletins.')),
    sourceTable([['例','Example'],['日报','Daily bulletin'],['月报同日期原列','Same-date column in monthly original'],['原报月均入图','Published monthly mean used in chart']],[
        E('tr',{},[E('td',{},[...lang('胶，省汇总；元/千克','Rubber, province aggregate; yuan/kg'),' · ',d540Value(d540Day,'2026-07-09')]),E('td',{},[d540Value(d540Day,'14.09')]),E('td',{},[d540Value(d540Month,'14.29')]),E('td',{},[d540Value(d540Avg,'13.88')])]),
        E('tr',{},[E('td',{},[...lang('胶，陵水','Rubber, Lingshui'),' · ',d540Value(d540LingD,'2021-09-02')]),E('td',{},[d540Value(d540LingD,'——')]),E('td',{},[d540Value(d540LingM,'0.00'), ' · ',...lang('未收胶','No purchase')]),E('td',{},lang('两份均非该日价格','Neither gives a price for that day'))])
    ]),
    links([['https://plan.hainan.gov.cn/sfgw/110201/list3.shtml','官方公示原档','Official archive'],['#hnprice','返回价格图表','Return to price charts']])
  ]);
  methods.append(h539StageSources,h539Prices,drc540);
  original('hnprice')?.append(links([['#h540-drc-price-sources','省价格监测的日、月口径与异值','Official daily and monthly price definitions and discrepancies']]));
  original('hnprice')?.append(links([['#h539-price-source-boundaries','原报日价与历史区间口径','Original daily quotes and historical ranges']]));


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
    E('summary',{},lang('胶园行距原文核对状态','Rubber row trial source status')),
    label('期刊正式摘要已核到累计原数，未核到全文方法与正式对照表。因此显示“橡胶产量”，不声称为干胶；不推断保产。','The exact cumulative numbers are verified in the publisher abstract. Full methods and the original comparison table were not verified, so the records are labelled rubber yield, not dry rubber or yield protection.','hn-subnotes'),
    links([[huangAbstract,'正式摘要的累计数','Publisher abstract with cumulative figures'],['https://www.catasrri.cn/contents/3612/210759.html','作者机构成果页','Author institute study page'],['#h537-rubber-records','回到原数表','Return to case figures']])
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
    scheduleSpecialLocale();
    topicBar.querySelectorAll('[data-hn-topic-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.hnTopicChoice===key)));
  }
  topicBar.addEventListener('click',e=>{
    const key=e.target.closest('button[data-hn-topic-choice]')?.dataset.hnTopicChoice;
    if(!key)return;
    chooseTopic(key);
    if(key==='crop'){frontWorkbench.chooseFront('native');if(location.hash!=='#tenyear')location.hash='tenyear';else requestAnimationFrame(()=>original('tenyear')?.scrollIntoView({block:'start'}));}
  });
  frontWorkbench.syncLegacy();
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
  window.addEventListener('beforeprint',()=>{
    // A print has no viewport expansion: complete pending labels so offscreen preserved charts do not print in a stale locale.
    const pending=[...pendingSpecialLocale];pendingSpecialLocale.clear();
    for(const [job,next] of pending){
      if(job.applied!==next){job.applied=next;job.callback(next);}
    }
    root.classList.add('hn-is-printing');
  });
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
  try{rows=window.hnReadOriginalJSON('v3-data').rows;}catch{}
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
