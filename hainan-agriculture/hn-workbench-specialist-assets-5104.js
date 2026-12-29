/* Explicit analytic views for previously separate public assets. This module is not on the current live branch. */
const b=(z,e)=>[z,e??z];
const metrics={year_end_area:'plant-end',new_planting_area:'plant-new',harvest_area:'harvest',aggregate_output:'output'};
const n=(v)=>typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&/^[+-]?\d+(?:\.\d+)?$/.test(v.trim());
const actualYear=x=>/^\d{4}$/.test(String(x))?String(x):'';
const enMetric={
 '收购均价':'Mean purchase price','最低价':'Minimum','最高价':'Maximum','原报波幅':'Reported range','原报标准差':'Reported standard deviation',
 '单位面积产值':'Gross output per area','单位面积净利润':'Net profit per area','作者报平均面积鲜果产量':'Reported fresh fruit output per area','发放问卷':'Questionnaires delivered'
};
export function specialtySources(X){
 const out=[];const push=(ds,o)=>{if((o.raw!==null&&!n(o.raw))||!o.source||!o.basis)return;out.push([ds,{...o,frequency:o.frequency??'个案或现场',evidence:o.evidence??'原论文或原公开记录'}]);};
 const per=(x)=>{const s=String(x);if(/^\d{4}$/.test(s))return{start:s};if(s==='2023-11至12')return{start:'2023-11',end:'2023-12'};return{};};
 const many=(ds,common,values)=>values.forEach(([key,z,e,raw,unit,more])=>push(ds,{...common,id:common.id+':'+key,metric:'native:'+z,labelOverride:b(z,e),raw:raw===''?null:String(raw??'')||null,unit,...more}));
 const h=X.areca549;
 for(const [i,r] of h.prices.entries()){
  const common={id:'h549surveyprice:'+i,crop:'槟榔',region:'海南监测样本',level:'省研究样本',published:h.priceMeta.published,printedPeriod:r.observation_year+' 10-01–12-15（均价窗口）',frequency:'年内监测窗口',basis:b('监测中心来数；各年同一均价观察窗','Monitoring-centre series; matched window for annual mean'),source:b(h.priceMeta.title,h.priceMeta.titleEn),url:r.source_url,release:'price-study-2025.0508',note:'非全年交易、非同口径万宁市市场。原最低/最高及波幅是否也限均价窗口未明确。'};
  many('areca-survey-price',common,[
   ['mean','收购均价',enMetric.收购均价,r.original_mean,'元/500克',{start:r.observation_year+'-10-01',end:r.observation_year+'-12-15'}],
   ['min','最低价',enMetric.最低价,r.original_min,'元/500克',{start:r.original_min_date,printedPeriod:r.original_min_date,frequency:'期间极值原日期'}],
   ['max','最高价',enMetric.最高价,r.original_max,'元/500克',{start:r.original_max_date,printedPeriod:r.original_max_date,frequency:'期间极值原日期'}],
   ['range','原报波幅',enMetric.原报波幅,r.original_range,'元/500克',{printedPeriod:r.observation_year+'，极值观察时间范围未确认'}],
   ['sd','原报标准差',enMetric.原报标准差,r.original_sd,'元/500克',{printedPeriod:r.observation_year+'，与原表一致'}]
  ]);
 }
 for(const [i,r] of h.budget.entries()){
  if(r.metric_original==='单位面积产量（表头错印）'||r.metric_original==='物资与服务小计'||(r.anchor==='印61 T3'&&['总成本','人工成本','土地成本','物资与服务费用'].includes(r.metric_original)))continue;
  if(!n(r.observation_original))continue;
  push('areca-farm-budget',{id:'h549budget:'+i,crop:'槟榔',region:r.scope,level:'真实调查样本',...per(r.original_year_or_window),printedPeriod:r.original_year_or_window,frequency:'回顾性调查指标',metric:'native:'+r.metric_original,labelOverride:b(r.metric_original,enMetric[r.metric_original]??r.metric_original),basis:b(r.anchor+' · 槟榔种植成本收益调查','Household cost and return survey · '+r.anchor),source:b(h.budgetMeta.title,h.budgetMeta.titleEn),url:r.source_url,raw:r.observation_original,unit:r.unit_original,published:h.budgetMeta.published,note:r.use_note,release:'areca-cost-2025.01.011'});
 }
 const y=X.data5100;
 for(const [i,r] of y.banana.entries()){
  const common={id:'year5100:'+i,crop:'香蕉',region:b(r.region,r.en),level:r.region==='海南省'?'省':'市县',start:'2022',frequency:'年',url:y.bananaSource,source:b('海南统计年鉴2023 表12-13续2','Hainan 2023 yearbook, original banana table'),released:'2023',release:'2023年鉴',note:'省与县原值分别；表空不作零；原同年全年公报另一来源版，既有不覆盖。'};
  for(const [k,m,v,u] of [['plant','plant-end',r.year_end_planted,'公顷'],['new','plant-new',r.newly_sown_in_year,'公顷'],['harvest','harvest',r.harvest_area,'公顷'],['produce','output',r.total_output,'吨']])
   push('banana-official-2022',{...common,id:common.id+':'+k,metric:m,basis:b('年鉴原列 · '+m,'Original yearbook column · '+m),raw:v,unit:u});
 }
 for(const [i,r] of y.ruan.rows.entries()){
  const className=r.label==='2019_or_earlier'?'2019或以前':r.label;
  const c={id:'model5100:'+i,crop:'香蕉',region:'海南岛模型范围',level:'遥感研究区域',grade:className,printedPeriod:'2023现存蕉园识别面内建植或更新组；'+className,source:b('Ruan等，IEEE JSTARS','Ruan et al., IEEE JSTARS'),basis:b('现存蕉园识别面的建植或更新组','Establishment or replanting cohort within mapped banana extent'),url:y.ruan.pdf,release:'RuanIEEE2026',note:'不是逐年全岛新种、真实采收或树龄。'};
  many('banana-mapped-cohorts',c,[['area','原建植组面积','Original cohort area',r.area,'公顷'],['share','原建植组占比','Original cohort share',r.share,'%']]);
 }
 for(const [i,r] of X.data598.entries()){
  const c={id:'h598:'+i,crop:'槟榔',region:b(r.county,r.en),level:'市县',start:'2016',frequency:'企业历史同年调查',source:b('企业历史槟榔调查报告表1.1','Company historical arecanut survey, Table 1.1'),basis:b('企业历史调查，原指标彼此不互换','Separate quantities defined by the original company survey'),url:r.source,release:'company-areca2016',note:'不是统计部门实际收获面积；原企业收获阶段指已进入收获阶段的种植面积。'};
  many('historic-areca-company',c,[['planted','原调查种植面积','Survey planted area',r.planted,'万亩'],['share','县占全省原调查种植份额','County share of provincial survey planted area',r.share,'%'],['stage','企业定义进入收获阶段面积','Area entering company-defined harvest stage',r.harvesting,'万亩']]);
 }
 for(const [i,r] of X.data585.rows.entries()){
  const c={id:'h585:'+i,crop:'橡胶',region:r[3],level:/avg|mean|average/i.test(r[3])?'研究原平均分组':'研究林分',grade:r[1],printedPeriod:'真实林分横截面，表3原组，龄组与状态及重复不转省统计',source:b('Wang等 正式表3','Wang et al. original Table 3'),basis:b('研究林分横截面原印','Printed cross-sectional stand observations'),url:X.data585.url,release:'RubberStandWang2026',note:'表3原平均不叠个别样地；未从树龄倒推观测年。'};
  many('rubber-study-stand',c,[
   ['age','原报林龄','Reported age',r[2],'年'],['density','定植密度','Planting density',r[4],'株/公顷'],['effective','原有效株比例','Effective stands as printed',r[5],'%'],
   ['canopy1','落叶前冠盖度','Canopy density before leaf fall',r[6],'比例'],['canopy2','落叶后冠盖度','Canopy density after leaf fall',r[7],'比例'],
   ['light1','落叶前光强','Light intensity before leaf fall',r[8],'lux'],['light2','落叶后光强','Light intensity after leaf fall',r[9],'lux']
  ]);
 }
 // Frequencies use the original selected sample and are NOT adjusted to county prevalence.
 for(const [i,r] of X.evidence547.ages.entries())for(const [j,x] of r.frequency.entries())
  push('areca-age-sample',{id:'h547age:'+i+':'+j,crop:'槟榔',region:b(r.zh,r.en),grade:String(x[0])+'龄',level:'已选存量样地',metric:'native:原抽样龄组株数',labelOverride:b('原抽样龄组株数','Plants in original sampled age category'),raw:String(x[1]),unit:'株',printedPeriod:'正式种质资源样点；年份不从树龄倒推',source:b('槟榔种质资源生境原表','Arecanut germplasm original habitat table'),url:r.source,basis:b('已选样株龄频数；不代表县域比例','Observed age frequencies in a selected sample; not county prevalence'),release:'selected-areca-germplasm'});
 const z=X.evidence543;
 if(z){
  for(const [i,row] of z.rubber.entries()){
   push('rubber-mapped-age-model',{id:'model543:'+i,crop:'橡胶',region:'海南原研究图层',level:'省研究模型',grade:row[0],printedPeriod:'2022参考年，研究估算层',metric:'native:原模型树龄组面积',labelOverride:b('原模型树龄组面积','Original modelled age class area'),raw:row[1],unit:'公顷',basis:b('模型龄组面积；非实际开割','Modelled age-group extent, not actual tapping'),source:b('曾等原研究表2','Zeng et al. published Table 2'),url:row[2],release:'rubber-age-model-zeng',note:'公式定义为面积；原表单位印法另示。龄组不判是否开割，不拼统计口径。'});
  }
  for(const [i,row] of z.coconut.entries()){
   const c={id:'cocoplan543:'+i,crop:'椰子',region:row[0],level:row[0].includes('合计')?'省汇总':'市县',printedPeriod:'观测年有原文件冲突，未定；规划正式2021',source:b('海南省林业规划 291号表2（同版公开像）','Hainan forestry plan No. 291 Table 2, public copy'),basis:b('同版规划原表，年度不可定；不纳年份轴','Same planning table, unresolved observation year; no annual axis'),url:z.coconutImage,release:'forestry-coconut-plan291',note:'脚注所称2020年鉴与正文称2020数据未核明；保原合计和各地区，不计算比率或更正。'};
   many('historic-coconut-forestry',c,[['plant','原年末面积','Original area at year-end',row[1],'亩'],['harvest','原收获面积','Original harvested area',row[2],'亩'],['shareA','原报面积占比','Published planted share',String(row[3]??'').replace('%',''),'%'],['out','原产量','Original output',row[4],'万个'],['shareF','原报产量占比','Published output share',String(row[5]??'').replace('%',''),'%']]);
  }
 }
 for(const [i,r] of (X.data599?.awards??[]).entries()){
  const u=['万元','亩','户'].includes(r.qualifierZh)?r.qualifierZh:null;
  if(!u)continue;
  push('rubber-industry-awards',{id:'awards599:'+i,crop:'橡胶',region:'海南省政策公开记录',level:'政策报告范围',start:actualYear(r.year),metric:'native:'+r.titleZh,labelOverride:b(r.titleZh,r.titleEn),raw:r.value,unit:u,source:b('橡胶地方案公示及报道','Published local programme records'),basis:b(r.scopeZh,r.scopeEn),url:r.url,note:r.qualifierZh,release:'official-award-599'});
 }
 const V=X.data560;
 for(const [yr,seq] of Object.entries(V?.value??{}))if(/^\d{4}$/.test(yr))for(const [i,r] of seq.entries()){
  const common={id:'h560sector:'+yr+':'+i,crop:b(r.z,r.e),region:'海南省',level:'省',start:yr,frequency:'年',source:b('海南统计年鉴农业生产总值原表','Hainan statistical yearbook agricultural output table'),basis:b('当年价格，官方分级'+(r.parent?' · 子类':' · 原总类'),'Current prices, official hierarchy'+(r.parent?' · component':' · source total')),release:'h560officialTree:'+yr,note:'父、子分类不能相加；产值载体与公布市场交易价/成交额不同。'};
  // Component equivalents already displayed in the main series are linked rather than promoted to a new point within it.
  many('official-value-hierarchy',common,[['money','年鉴原产值','Original gross output value',r.v,'亿元',{url:r.u}],['share','原份额','Original share',r.per,'%',{url:r.pu}]]);
 }
 return out;
}
