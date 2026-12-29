/* Existing assets only. Each field inherits an explicit source, unit and sampling/reporting frame. */
const pair=(a,b)=>[a,b];
const YEAR=/^\d{4}$/;
const entry=(num)=>String(num??'').trim();
export function scopedExistingFacts(I){
 const z=[],seen=new Set();
 const scalar=s=>/^[+\-]?\d[\d,]*(?:\.\d+)?$/.test(entry(s));
 const rng=s=>entry(s).match(/^([+\-]?\d+(?:\.\d+)?)\s*[–—]\s*([+\-]?\d+(?:\.\d+)?)$/);
 const add=(dataset,b,fieldID,label,raw,unit,{allowBlank=false,...extras}={})=>{
  const id=b.id+':'+fieldID;if(seen.has(id))throw Error('duplicate precise old source key: '+id);
  const v=entry(raw),r=rng(v);
  if(!scalar(v)&&!r&&!(allowBlank&&raw===null))return;
  if(!b.url||!b.crop||!b.region||!unit||!label[0])throw Error('missing source-scope key '+id);
  seen.add(id);z.push([dataset,{...b,...extras,id,metric:'native:'+label[0],labelOverride:label,unit,raw:scalar(v)?v:null,low:r?.[1],high:r?.[2],state:raw===null?'blank':undefined,evidence:'原报',frequency:b.frequency??'原研究横截面',printedPeriod:b.printedPeriod||'原观察时间未载',basis:b.basis||label}]);
 };
 const b544=I.o544;
 for(const [i,[stage,eg,age,elevation]] of b544.age.entries()){
  const b={id:'o544-shi'+i,crop:'槟榔',region:pair('屯昌枫木林场 · '+stage,'Fengmu Forest Farm, Tunchang · '+eg),level:'研究样地',source:pair('史茂源等 海南大学学报2023 · 表1','Shi et al. Hainan University Journal 2023 · Table 1'),url:b544.link.fgm,grade:stage,printedPeriod:'现场观察年未载；2023仅发表',basis:pair('同一林场三龄级的样地记录，非全省阶段或已采','Three stand classes at one forest farm; not provincial stages or harvest status'),release:'10.15886/j.cnki.hdxbzkb.2023.0005'};
  add('areca-fengmu-stand',b,'age',pair('原样地树龄','Original stand age'),age,'年');
  add('areca-fengmu-stand',b,'elevation',pair('原样地海拔','Original elevation'),elevation,'米');
 }
 const b545=I.o545;
 for(const [i,[crop,area,val,urlA,urlV]] of b545.townDifferentReport.entries()){
  const b={id:'o545-shiyuetian-town'+i,crop,region:pair('昌江十月田镇','Shiyuetian Township, Changjiang'),level:'乡镇报告',source:pair('海南日报经沪农业农村委转载','Hainan Daily as republished by Shanghai agriculture authority'),url:urlA,published:b545.thirdPartyDate,frequency:'非完整年度统计',printedPeriod:'2025当地报道；原面积口径',basis:pair('乡镇种植范围，非本年收获；与现有镇数不拼','Township planted area; not harvested area or merged with another source')};
  add('shiyuetian-reported',b,'area',pair('原报镇种植面积','Reported town planted area'),area,'万亩');
 }
 for(const [i,[v,m,e,u]] of b545.singleGrower.entries()){
  if(i!==0&&i!==2)continue; // near and approximately remain in the exact original card, not as point estimates.
  const b={id:'o545-grower'+i,crop:'菠萝',region:pair('昌江十月田镇 · 单经营者','One grower, Shiyuetian Township, Changjiang'),level:'经营户自述',source:pair('海南日报经沪农业农村委转载','Hainan Daily as republished by Shanghai agriculture authority'),url:u,published:b545.thirdPartyDate,printedPeriod:'2025-09-23受访；非年度交易序列',basis:pair('一个经营者的记者报道；非镇均值、实收交易票据或普查','Interview report from one grower; not town mean, sale invoice or census')};
  add('shiyuetian-reported',b,i===0?'area':'price',i===0?pair('单经营者所种面积','Area planted by one grower'):pair('单经营者自报平均售价','Average selling price reported by one grower'),v,i===0?'亩':'元/斤');
 }
 const w=I.o546;
 for(const [i,[day,total,qual,percent,url,pub]] of w.corporate.entries()){
  const b={id:'o546-hk'+i,crop:'橡胶',region:pair('海垦控股境内胶园（含海南以外）','PRC rubber holdings of the State Farms group, including estates outside Hainan'),level:'集团披露',source:pair('港交所海垦控股通函原表','HKEX State Farms group circular, original table'),url,published:pub,start:day==='2020-06-30'?day:day.slice(0,4),frequency:day==='2020-06-30'?'半年末':'年末',printedPeriod:day,release:pub,basis:pair('境内全部胶园；原开割栏是可割资格，非实割','Domestic holdings; eligibility is not actual tapping')};
  add('rubber-domestic-estates-hkex',b,'total',pair('原胶园种植面积','Published planted estate area'),total,'千亩');
  add('rubber-domestic-estates-hkex',b,'eligible',pair('原可割资格面积','Published area eligible for tapping'),qual,'千亩');
  add('rubber-domestic-estates-hkex',b,'eligiblePct',pair('原资格面积比例（原名开割率）','Published eligible-area percentage'),percent,'%');
 }
 for(const [i,[period,area,output,release,url]] of w.island.entries()){
  const dated=YEAR.test(period);
  const b={id:'o546-islandHQ'+i,crop:'橡胶',region:pair('海南橡胶本部（海南省）','Hainan Rubber’s island headquarters'),level:'上市公司本部',source:pair('东方金诚评级报告图表7（公司数据）','Golden Credit Rating report, table 7 (company inputs)'),url:url||w.urls.island,start:dated?period:period==='2024H1'?'2024-01-01':period==='2025-01–03'?'2025-01-01':'',end:period==='2024H1'?'2024-06-30':period==='2025-01–03'?'2025-03-31':'',frequency:dated?'年':period.endsWith('H1')?'半年':'季度',printedPeriod:period,release:url||w.urls.island,basis:pair('上市公司本部资料，非省总或海垦控股境内总','Listed island-headquarters company, not all Hainan or PRC group')};
  add('rubber-island-headquarters',b,'estate',pair('原胶园管理面积','Published area of managed rubber estates'),area,'万亩');
  add('rubber-island-headquarters',b,'output',pair('原报干胶生产量','Published dry-rubber production'),output,'万吨');
 }
 for(const [i,[q,code,z,e,age,spacing,canopy,vegetation,tapped,interval]] of w.plots.entries()){
  const b={id:'o546-panPlot'+i,crop:'橡胶',region:pair('儋州热科院同一试验场 · '+code,'One CATAS experimental farm in Danzhou · '+code),level:'试验地块',source:pair('Pan等正式表1 · 地块原调查','Pan et al. original Table 1 · field plots'),url:w.urls.pan,grade:z,printedPeriod:'2024-04至2025-03原研究期间',basis:pair('同一试验农场的现地地块，非不同农户或省样；已割/未割来自真实原表','Plots of one experimental farm; not different farms or a provincial sample; tapping status from the original table'),release:'10.3390/insects17020195'};
  add('danzhou-pan-observed-plots',b,'age',pair('真实地块原树龄','Stand age recorded in the field plot'),age,'年');
  add('danzhou-pan-observed-plots',b,'canopy',pair('原树冠覆盖区间','Original canopy-cover range'),canopy,'%');
  add('danzhou-pan-observed-plots',b,'tapped',pair('地块已割年数','Reported years tapped in the plot'),tapped,'年',{allowBlank:true});
  add('danzhou-pan-observed-plots',b,'interval',pair('原割胶间隔','Original tapping interval'),interval,'天',{allowBlank:true});
 }
 const [past]=I.l580.context;const src=past.rows[2];
 add('areca-historical-reported-range',{id:'l580-areca-context',crop:'槟榔',region:'海南省',level:'省域历史报道',source:past.title,url:src.url,start:past.span,published:past.pub[0],frequency:'年',printedPeriod:'原文所引2017历史省域',basis:src.loc,release:'CATAS 2019-10-12'},'fresh',pair('历史报道的槟榔鲜果年产量区间','Historical reported annual fresh areca output range'),src.value,'万吨');
 const chosen=new Map([
  ['lihe-research-station-area',['大路镇礼合村科研基地','Lihe Village research site','咖啡']],
  ['rubber-farm-survey-forms-2023',['海南七市县调查样本','Sample from seven Hainan counties','橡胶']],
  ['rubber-farm-survey-plots-2023',['海南七市县调查样本','Sample from seven Hainan counties','橡胶']],
  ['rubber-farm-survey-planted-area-2023',['海南七市县调查样本','Sample from seven Hainan counties','橡胶']],
  ['rubber-remote-unaged',['海南原遥感研究域','Hainan study region from remote sensing','橡胶']],
  ['rubber-understory-young-Qi',['海南原专项调查域','Hainan survey study domain','橡胶']],
  ['rubber-understory-mature-Qi',['海南原专项调查域','Hainan survey study domain','橡胶']],
  ['sanya-mango-harvested-official',['三亚市','Sanya','芒果']],
  ['sanya-mango-output-official',['三亚市','Sanya','芒果']],
  ['baoan-passionfruit-income',['三亚抱安村单基地','One base in Bao’an Village, Sanya','百香果']],
  ['qz-areca-bearing',['琼中县','Qiongzhong','槟榔']],
  ['understory-2024-area',['海南省','Hainan Province','林下经济（全部）']],
  ['understory-2024-reported-value',['海南省','Hainan Province','林下经济（全部）']]
 ]);
 for(const x of I.located){
  const q=chosen.get(x.id);if(!q)continue;
  const b={id:x.id,crop:q[2],region:pair(q[0],q[1]),level:'来源标注范围',source:pair('出处原链接及原口径卡','Original report and existing scope card'),url:x.url,printedPeriod:x.time,frequency:'按原单项范围',basis:pair(x.geoZh,x.geoEn),release:x.url};
  add('explicit-located-measurements',b,'raw',pair(x.zh,x.en),x.number,x.unit);
 }
 return z;
}

const remainingAssetDecisions={
 'areca-price-budget-549.js':['已接收季收购价及独立农户预算；错印值和无币单位不设点','Selectable: seasonal purchase observations and survey budgets as separate datasets. Badly labelled cells stay in the source table.'],
 'banana-cohorts-yearbook-rubber-5100.js':['已接原2022香蕉省县表和遥感队列；胶园旧公司范围原专题留存','Selectable: 2022 yearbook and mapped cohort classes; existing estate scope remains in its original topic.'],
 'crop-scope-observations-543.js':['已接原七龄组和原史椰表，年代不明不接年度','Selectable: seven age classes and historical coconut table; unknown observation year is never a yearly point.'],
 'historical-areca-company-598.js':['已接公司原市县表；企业收获阶段与政府收获各自列','Selectable: original company county survey; source-specific company stage is not official harvested area.'],
 'local-historical-supplement-579.js':['原2007定植及2014实际开割年份保留于旧现场专栏与现有地方筛选；年份只是事件坐标，不当产量','Planting and actual first-tap years remain as local events in the original field view and existing local filter, never as production quantities.'],
 'local-historical-supplement-580.js':['已接55–60万吨原区间；约数、下限、季节管理规范仍见原表','Selectable: original 55–60 range. Approximation, lower limits and seasonal guidance remain visible only as such in the original table.'],
 'local-historical-supplement-581.js':['原村地量为约、多于和近似条目，保原现场表和出处，不能当精确等值观测','Village rows use approximately, more than or near; the original field table and sources remain, without invented exact points.'],
 'located-measurements.js':['已接明确来源与单位的选定实测、统计和自报；派生比、推测和无法定时者原留','Selectable: explicitly scoped original field, statistics and interview measurements. Derived ratios, projections and undated narrative context stay separate.'],
 'qionghai-areca-evidence-547.js':['已接实调查树龄，样本频数及比例不同分母，原报告继续单列','Selectable: reported sample ages; counts and percentages retain their original denominators.'],
 'rubber-company-awards-599.js':['已接原企业奖项金额；荣誉、评级、资质分别保原表','Selectable: one documented amount. Honours and ratings remain in the original disclosures.'],
 'rubber-plantation-research-585.js':['已接实地林分原数及光环境分类，独研究样点','Selectable: original measured stand variables and their source classes. Separate research-site scope.'],
 'rubber-stage-evidence-546.js':['已接境内公司资格面积、海南本部及同试验场实割。两部委价格另已有价格库，推荐标准不作实测','Selectable: PRC estates, island company, and observed plots. Published ministry prices remain in the price dataset and guidance is not observation.'],
 'source-observations-544.js':['已接槟榔三龄实地年龄和海拔；芒果物候与两版产业估数保旧方法/专题','Selectable: three local age/elevation records; mango phenology and vintage industry figures remain in their distinct original topics.'],
 'town-stage-observations-545.js':['已接单来源镇面积及真实户主回述选择。预计产量和近似金额保原材料；规范及实际点不叠','Selectable: original town area and separately reported grower values. Approximate amounts, proposals and their sources remain separate.'],
 'yearbook-and-areca-sources-560.js':['已接各年鉴产值父子原字段；子级和合计不叠加','Selectable: original yearbook value totals and components; no addition of parent and child.']
};
export function refreshedCoverage(old){
 return (old??[]).map(a=>{
  const current=remainingAssetDecisions[String(a.file).split('/').at(-1)];
  return current?{...a,state:current}:a;
 });
}
