/* Explicit mappings from separately published, existing topic records. No values are read from chart pixels or paragraph prose. */
const R='橡胶',A='槟榔',C='椰子';
const pair=(z,e)=>[z,e||z], str=v=>Array.isArray(v)?v[0]:v;
const M=x=>String(x||'').startsWith('native:')||['plant-end','plant-new','harvest','sown','output','gross','price','yoy'].includes(x)?x:'native:'+x;
const y=x=>/^\d{4}$/.test(String(x))?String(x):'';
const dr=x=>{let a=String(x||'').match(/\d{4}-\d{2}-\d{2}/g);return a?[a[0],a[1]||'']:[]};
export function buildTopicFacts(I){
 const q=[];
 const add=(dataset,o)=>{if(!o.unit||!o.url||!o.metric||!o.region||!o.crop)return;q.push([dataset,{...o,metric:M(o.metric),basis:o.basis||o.metric,frequency:o.frequency??'个案或现场',printedPeriod:o.printedPeriod||o.start||'原观测期未明',evidence:o.evidence||'源报告（见原口径）'}]);};
 const fields=(dataset,common,seq)=>seq.forEach(([suffix,metric,value,unit,more])=>add(dataset,{...common,id:common.id+':'+suffix,metric,raw:value,unit,...more}));
 for(const s of I.counties554)for(const r of s.rows){
  const [start,end]=dr(s.span);
  const base={id:'county554:'+r.id,region:s.loc,crop:r.crop,level:'市县',url:r.url,start,end,frequency:'年',published:s.pub,printedPeriod:str(s.period),source:pair(str(s.loc)+'统计公报',s.loc[1]+' official statistics bulletin'),note:r.missing,release:s.id};
  // The first slot is the primary measure; stay with the original year and unit.
  const label=str(r.metric);
  add('local',{...base,metric:label.includes('产量')?'output':label==='收获面积'?'harvest':label.includes('产值')?'gross':label.includes('播种')?'sown':label,raw:r.raw[0]||null,unit:str(r.unit),basis:r.metric});
 }
 for(const [i,r] of I.regional542.stand.entries()){
  const b={id:'stand542:'+i,crop:R,region:[r[2]+' · '+r[3],r[3]],level:'研究林分',source:pair('原林分调查表','Original stand survey table'),url:r[10],basis:pair('实际林分调查；非省树龄阶段','Observed stand; not provincial age stages'),grade:r[4],note:'定植年与树龄为独立原字段；不由二者补观察年份。',release:'regional542-stand'};
  fields('research',b,[['plantyear','原定植年',r[5],'年'],['reported-age','原报林龄',r[6],'年'],['spacing-in','原株距',r[7],'米'],['spacing-row','原行距',r[8],'米']]);
 }
 for(const [j,g] of I.observations544?.field?.entries?.()??[])if(g?.u&&g?.v&&g?.unit)add('local',{id:'observations544:'+j,crop:g.crop,region:g.site,metric:g.metric,raw:g.v,unit:g.unit,url:g.u,source:'实地报告'});
 for(const g of I.stage548?.observations??[])add('local',{id:'stage548:'+g.i,crop: /芒果/.test(g.z)?'芒果':/椰/.test(g.z)?C:/槟榔/.test(g.z)?A:/胶/.test(g.z)?R:'场地专题',region:pair(g.z,g.e),start:y(g.year),printedPeriod:g.year,metric:g.mz,raw:g.value,unit:g.uz,url:g.u,source:pair('地块与生产阶段原报道','Original site and stage report'),basis:pair(g.mz,g.me),note:g.nz,release:g.i});
 for(const [i,g] of I.stage551.stock.entries()){
  const b={id:'stock551:'+i,crop:R,region:g.scope,level:'企业',source:pair('招股书胶园阶段原表','IPO prospectus: original stand-stage table'),start:'2009',published:g.published_date,printedPeriod:g.observed_period,grade:g.category,url:g.source_url,basis:g.category+'／'+g.age_basis,release:'ipo2009'};
  fields('company',b,[['area','原报各割龄组面积',g.area,g.area_unit],['share','原报各割龄组占比',g.original_share_pct,'%']]);
 }
 for(const [i,g] of I.stage551.flow.entries())fields('company',{id:'flow551:'+i,crop:R,region:g.scope,level:'企业',start:g.observed_calendar_year,frequency:'年',published:g.published_date,url:g.source_url,basis:g.original_category,source:pair('招股书中小苗原表','IPO original small/medium stand table'),release:'ipo-stand-flow'},[['area',g.original_category+'面积',g.area_mu,'亩'],['plants',g.original_category+'株数',g.tree_count_10k,'万株']]);
 for(const [i,g] of I.stage551.ledong.entries())add('local',{id:'ledong551:'+i,crop:g.crop,region:'乐东黎族自治县',level:'市县',start:g.observation_year,frequency:'年',metric:'output',raw:g.production,unit:g.unit,url:g.source_url,source:g.source_type,basis:g.classification,published:g.publication_datetime,release:'ledong551'});
 for(const [i,g] of I.stage551.xinying.entries())add('local',{id:'xinying551:'+i,crop:g.crop,region:'西联农场新盈',level:'项目',start:g.observation_or_reporting_day,metric:g.metric,raw:g.value,unit:g.native_unit,url:g.source_url,source:g.source_class,basis:g.date_basis,published:g.published_beijing,note:g.boundary,release:'xinying551'});
 for(const [i,g] of I.stage551.baishaGovernment.entries())add('local',{id:'baisha551:'+i,crop:g.crop,region:g.scope,level:'地方',start:y(g.observed_period),printedPeriod:g.observed_period,metric:g.variable,raw:g.value_num,unit:g.unit,url:g.source_url,source:g.source_type,basis:g.value_qualifier,published:g.published_at,note:g.usage_boundary,release:'baisha551'});
 for(const [i,g] of I.historical552.baishaQuant.entries())add('local',{id:'baisha552:'+i,crop:g.crop_source_label,region:g.region,level:'市县',start:y(g.observation_calendar_year),printedPeriod:g.observation_calendar_year,frequency:'年',metric:g.native_metric??g.metric??'原报地方农业统计',raw:g.native_value,unit:g.native_unit,url:g.source_url??g.exact_source_url,source:g.source_type??'白沙历年地方原表',basis:g.scope??'原表分项；按产品和单位',release:'baisha552'});
 for(const [i,g] of I.estate553.operations.entries())add('company',{id:'operations553:'+i,crop:g.species,region:g.management_scope,level:'企业',published:g.publication_or_document_date,printedPeriod:g.observed_or_reported_time,metric:g.original_metric,raw:g.original_value,unit:g.original_unit,url:g.exact_source_url,source:pair('公司森林经营方案','Company forest management plan'),basis:g.measurement_type,note:g.limitation,release:g.family});
 for(const [i,g] of I.estate553.newCompany.entries())fields('company',{id:'newcompany553:'+i,crop:g.crop,region:g.scope,level:'企业',published:g.published_at,start:g.period_start,end:g.period_end,frequency:g.period_type,metric:g.area_label_source,url:g.source_table_url,source:g.source_report,basis:g.source_data_provider,release:'rating2025'},[['area',g.area_label_source,g.area_value_original,g.area_unit_source],['output','output',g.output_value_original,g.output_unit_source]]);
 for(const [key,dataset,pack] of [['co561','company',I.data561],['re562','research',I.data562],['re563','research',I.data563],['co564','company',I.data564]]){
  const gs=new Map(pack.groups.map(g=>[g.id,g]));
  for(const r of pack.records){
   const g=gs.get(r.g);if(!g)continue;
   const p=g.panels?.find(p=>p.id===r.p);
   const label=p?.z||r.z;
   const crop=/橡胶|胶园|天然胶|割胶|胶林/.test(g.z)?R:/槟榔/.test(g.z)?A:/椰/.test(g.z)?C:/芒果/.test(g.z)?'芒果':'原报告对象';
   const year=y(r.z),yearcode=g.id.match(/(?:^|[^0-9])(20\d\d)(?:[^0-9]|$)/)?.[1];
   add(dataset,{id:key+':'+r.id,region:p?pair(r.z,r.e):pair(g.z,g.e),crop,level:dataset==='company'?'企业原范围':'研究或示范原范围',start:year,frequency:year?'年':'个案或现场',printedPeriod:yearcode||g.cz,source:pair(g.z,g.e),metric:year||p?label===r.z?g.z:label:r.z,raw:r.v,unit:r.unit,url:r.u,basis:pair(p?.z||g.z,p?.e||g.e),note:r.notice||g.cz,release:g.id});
  }
 }
 for(const [i,g] of I.data597.entries()){
  const r=String(g.raw??''), ran=r.match(/^(\d+(?:\.\d+)?)\s*[–—-]\s*(\d+(?:\.\d+)?)$/);
  add('research',{id:'local597:'+i,crop:/槟榔/.test(g.name[0])?A:/椰/.test(g.name[0])?C:/芒果/.test(g.name[0])?'芒果':/胶/.test(g.name[0])?R:'地块原对象',region:g.name,level:'地方研究',printedPeriod:g.obs,metric:g.name[0],raw:ran?null:g.raw,low:ran?.[1],high:ran?.[2],unit:str(g.unit),url:g.url,published:g.pub,basis:g.name,source:pair('局地研究或事件记录','Local study or event source'),note:str(g.note),release:g.case});
 }
 for(const [i,g] of I.data595.monitor.entries()){
  const r=String(g.raw??''), range=r.match(/^(\d+(?:\.\d+)?)%\s*[–—-]\s*(\d+(?:\.\d+)?)%$/);
  if(!range&&!/^\d+(?:\.\d+)?%$/.test(r))continue;
  add('company',{id:'oper595:'+i,crop:R,region:'海南省监测橡胶园',level:'行业监测',start:g.period,frequency:'月',metric:g.label[0],raw:range?null:r.replace('%',''),low:range?.[1],high:range?.[2],unit:'%',url:g.url,published:g.published,basis:g.label,source:pair('农业农村部农垦局原监测','MARA state farms monitoring'),release:'monthly-oper595'});
 }
 return q;
}
