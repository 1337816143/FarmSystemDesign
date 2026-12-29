/* Historical statements from distinct original scopes. Values/limits are never inferred or carried across scopes. */
const Q='https://rdswxb.hainanu.edu.cn/fileRDSWXB/journal/article/rdswxb/2012/1/PDF/20120110.pdf#page=3';
const F=Q;
const C='https://price.mofcom.gov.cn/article/yjzx/hyzx/nyls/202506/63177.html';
const O='https://news.fzu.edu.cn/__local/E/80/F6/EBD30870537C322CBE3C55C0B3C_99F4285C_DF305.pdf?e=.pdf#page=1';
const H='https://www.shfe.com.cn/upload/ifd/20211011/1633918677395.pdf#page=71';
const title=['橡胶历史割胶记录与个案','Historical rubber tapping records and cases'];
export const history5116Scope='rubber-historic-tapping-original-scopes';
const src=['祁栋灵等：《胶园单位面积有效割株变化及其原因分析》','Qi et al. · Changes in effectively tapped trees per unit area and their causes'];
const locations={
 reclamation:['海南垦区（历史农垦）','Hainan reclamation sector (historical)'],
 farm:['海南二类型区一地方农场（未具名）','One unnamed farm in Hainan’s type-II rubber-growing zone'],
 bayi:['八一农场·同一高产胶园','Bayi Farm · one high-yielding rubber stand'],
 zhubi:['珠碧江农场·历史高产园','Zhubijiang Farm · historical high-yielding stand']
};
const units={stem:['株/公顷','trees/ha'],rate:['%','%'],yield:['千克/公顷','kg/ha'],year:['年','year']};
const measure={
 tap:{label:['有效割胶株数','Trees under effective tapping'],unit:'stem',graph:true},
 eff:{label:['有效割胶株率（原报）','Effective tapping rate (as reported)'],unit:'rate',graph:true},
 plant:{label:['原定植密度','Original planting density'],unit:'stem',graph:true},
 assumed:{label:['估算采用的假定定植密度','Assumed planting density for the estimate'],unit:'stem'},
 est:{label:['作者估计的有效割胶株率','Author-estimated effective tapping rate'],unit:'rate'},
 start:{label:['定植年份','Planting year'],unit:'year'},
 first:{label:['首次开割年份','First tapping year'],unit:'year'},
 yield:{label:['年干胶产量','Annual dry rubber yield'],unit:'yield',graph:true},
 meanyield:{label:['年平均干胶产量','Mean annual dry rubber yield'],unit:'yield',graph:true},
 meantap:{label:['期内平均有效割胶株数','Mean effectively tapped trees over the period'],unit:'stem',graph:true},
 lowtext:{label:['有效割胶株率（正文说法）','Effective tapping rate (stated in text)'],unit:'rate'}
};
const tab=[
 ...['327','324','323','314','279','308'].map((v,i)=>['reclamation',String(2002+i),'tap',v,'reported']),
 ...['62','61','60','53','57','59'].map((v,i)=>['reclamation',String(2003+i),'est',v,'context']),
 ['reclamation','2003–2008','assumed','525','context'],
 ...[['185','37.3'],['236','47.6'],['206','41.5'],['200','40.3'],['197','39.7']].flatMap(([n,r],i)=>[['farm',String(1994+i),'tap',n,'reported'],['farm',String(1994+i),'eff',r,'reported']]),
 ['farm','1994–1998','plant','495','reported'],
 ['bayi','1987','start','1987','event'],['bayi','1987','plant','600','reported'],['bayi','1995','first','1995','event'],
 ['bayi','1995','yield','1275','reported'],['bayi','1997','yield','1688','reported'],['bayi','2002','yield','>3000','bound'],
 ['bayi','1995–2004','meantap','465','unresolved'],['bayi','1995–2004','lowtext','>80','unresolved'],
 ['zhubi','1992–2006','meanyield','>1500','bound'],['zhubi','1992–2006','meantap','375','reported'],['zhubi','1992–2006','eff','>75','bound']
];
const evidence={
 reclamation:['农垦历史资料；株数为原刊汇集，不是正在割胶的面积。','Historical reclamation-sector material; the article compiled tree counts, not area under tapping.'],
 farm:['同一地方农场。原文注明定植密度；原报株率与简单除算略有出入，保留原报。','One local farm. Original rates differ slightly from simple division using the reported planting density; the published values are retained.'],
 bayi:['同一高产胶园的历史个案，不是八一农场整体或地区平均。','One historical high-yielding stand, not the whole of Bayi Farm or a regional average.'],
 zhubi:['作者转引珠碧江高产个案；未获得所引用原始底表。','High-yielding case cited by the authors; underlying records were not available.'],
 estimates:['作者按假定密度估算，株率原报年份与株数不同，逐项对应的简单复算也不吻合。两组保持分开，不进入可比图。','The author estimated these rates using an assumed density. Reported rate years do not match tree-count years, and item-by-item division does not reproduce the rates. Kept separate and not charted.'],
 unresolved:['原正文与图示不完全吻合；原刊未给逐点标值。只保原说法与两处来源，不进图、不重算。','Text and figure do not fully agree. The original figures do not label each point. Kept as source context, not charted or recomputed.']
};
const historicalReports=[
 ['baisha-2015','2015',['白沙县·后续报道回述','Baisha County · later recollection'],['报告中的弃割率','Reported abandonment of tapping'],'30%–40%',C,['原文称“曾高达”；分母与统计时点未明。由后续报道回述。','Reported as having reached this range. Denominator and precise timing are unknown; retrospective reporting.']],
 ['baisha-2018','2018',['白沙县·当年报道','Baisha County · contemporaneous report'],['报告中的开割率','Reported tapping rate'],'<65%',O,['原为上限；分母未明，不能用其补算弃割率。','An upper bound as reported. Denominator unknown; do not compute the complement as an abandonment rate.']],
 ['company-2019','2019',['海胶集团·论坛发言','Hainan Rubber Group · forum statement'],['被弃割的胶园比例（发言原述）','Share of plantations with tapping abandoned (forum statement)'],'20%',H,['只指发言中海胶集团胶园，原未列底表。','Limited to company plantations as reported by the speaker; no underlying table was provided.']],
 ['local-2019','2019',['发言所称当地民营胶园','Local private plantations as described in the forum'],['报告中的弃割率','Reported abandonment of tapping'],'60%',H,['原称“多达”；“当地”范围与分母未明，非全省民营值。','As high as this figure in the original. Local coverage and denominator unspecified; not a provincial private-sector rate.']]
];
const plotted=tab.filter(([g,p,k,v,s])=>s==='reported'&&measure[k].graph);
export const history5116ProofView={exact:tab,reports:historicalReports,plot:plotted};
export const history5116Coverage=[{file:'hainan-agriculture/rubber-historic-tapping-scopes-5116.js',family:title,state:['历史论文的可绘原值，以及另列的估算、界值和异口径旧报道。','Comparable original measures where available, with estimates, bounds and differently scoped reports kept separate.']}];
export function history5116Facts(){
 return plotted.map(([g,p,k,v],i)=>{
  const m=measure[k], [start,end]=p.split('–');
  return [history5116Scope,{id:'rubberhist5116-'+g+'-'+p+'-'+k,crop:['天然橡胶','Natural rubber'],region:locations[g],
   level:g==='reclamation'?'历史农垦 · Historical reclamation sector':'个案胶园 · Case stand',start,end,printedPeriod:p,frequency:end?'原报告期 · Original reporting period':'年 · Annual',
   metric:'rubberhist-'+k,labelOverride:m.label,raw:v,unit:units[m.unit][1],unitLabel:units[m.unit],source:src,basis:evidence[g],url:Q,
   release:'Qi et al. · historical compilation',facet:g,note:evidence[g][0]
  }];
 });
}
export function mountHistory5116({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const id='h5116-rubber-tapping-history', sourceId=id+'-sources';
 const localized=x=>x[0]===x[1]?E('span',{class:'hn-sole-value'},x[0]):E('span',{},lang(...x));
 const note=(x,cls='hn-subnotes')=>label(...x,cls);
 const tableHead=[['口径','Scope'],['原观察期','Period in the source'],['原指标','Reported measure'],['原值／界限','Reported value/bound']];
 const tableRow=(a)=>{
  const [g,p,k,v,state]=a,m=measure[k], same=p===v&&m.unit==='year';
  return E('tr',{'data-h5116-row':g+':'+p+':'+k,'data-h5116-state':state},[
   E('th',{scope:'row'},localized(locations[g])),
   E('td',{class:'hn-sole-value'},same?'—':p),
   E('td',{},localized(m.label)),
   E('td',{'data-h5116-literal':v},[valLink(Q,v),' ',localized(units[m.unit])])
  ]);
 };
 const card=agTab(...title,id,'不同历史资料分别列示。株数、株率、产量、开割与弃割各有口径；这些个案均不是现今全省橡胶园的比例或面积。','The historical sources are shown separately. Tree counts, rates, yields, opening and abandonment measure different things. None describes current province-wide shares or areas.');
 const distinct=(g)=>[
  heading('h4',...locations[g]),note(evidence[g]),
  sourceTable(tableHead,tab.filter(a=>a[0]===g&&!['context','unresolved'].includes(a[4])).map(tableRow))
 ];
 const reportsRows=historicalReports.map(([k,yr,who,metric,val,url,why])=>E('tr',{'data-h5116-report':k},[
  E('th',{scope:'row'},localized(who)),E('td',{class:'hn-sole-value'},yr),
  E('td',{},localized(metric)),E('td',{'data-h5116-literal':val},valLink(url,val)),E('td',{},localized(why))
 ]));
 card.append(...Object.keys(locations).flatMap(distinct),E('details',{'data-h5116-side':'source-estimates-and-disagreement'},[
  E('summary',{},localized(['原估算与原文冲突（不进图）','Estimates and source disagreements (not charted)'])),
  note(evidence.estimates),sourceTable(tableHead,tab.filter(a=>a[4]==='context').map(tableRow)),
  note(evidence.unresolved),sourceTable(tableHead,tab.filter(a=>a[4]==='unresolved').map(tableRow)),
  links([[F,'原论文图3、图4','Original article figures 3 and 4']])
 ]),
 heading('h4','另源历史报道：开割与弃割','Separate historical reports: tapping and abandonment'),
 note(['下列为不同年份、对象与来源的原报道，分母不统一，不连接成趋势或互算。','These reports cover different dates, populations and sources. Denominators differ or are unknown; the values cannot be joined into a series or converted into one another.']),
 sourceTable([...tableHead,['说明','Source note']],reportsRows),
 links([['#'+sourceId,'查看论文和报道原页','Original article and reporting sources']]));
 hosts.get('stage').append(card);
 methods.append(E('section',{id:sourceId,class:'hn-plate'},[
  heading('h3',...title),
  links([[Q,'祁栋灵等原论文·印53／物3','Qi et al., article p. 53 (PDF p. 3)'],
   [F,'同原论文图3、图4·物3','Article figures 3 and 4 (PDF p. 3)'],
   [C,'商务部转载：白沙历史弃割报道','Ministry of Commerce: republished Baisha retrospective'],
   [O,'期货日报原版·印2','Futures Daily original, print page 2'],
   [H,'上期所正式刊物·印61／物71','SHFE periodical, print p. 61 (PDF p. 71)'],
   ['#'+id,'返回历史记录','Return to historical records']]),
  note(['可比原值进入工作台。假定、原冲、缺分母及有上／下界但无精确量的表述留在专题原表中。','Comparable original values can be selected in the workbench. Assumptions, conflicts, unknown denominators and bounds remain in the source-backed table.'])
 ]));
}
