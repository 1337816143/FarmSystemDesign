/* Issuer's printed observations, not a current stock or province series. */
const src='https://www.hirub.cn/14913.html#:~:text='+encodeURIComponent('表1-1 历年人工造林面积表');
const id='h5117-fsc-planting', sid=id+'-sources';
const title=['海胶人工造林历史记录','Hainan Rubber historical afforestation'];
const source=['海南橡胶·森林经营方案原表','Hainan Rubber · forest management plan, original table'];
const corporate=['海南橡胶森林经营方案的公司口径','Company scope of Hainan Rubber’s forest management plan'];
const aq='hirub-fsc-afforestation-annual', tq='hirub-fsc-afforestation-reported-totals';
const years=['2018','2019','2020','2021','2022'];
export const fsc5117Original=[
 [['合计','All species total'],['10718.02','1689.88','2128.18','3069.35','1913.77','1916.85']],
 [['橡胶','Natural rubber'],['8839.66','1689.32','1669.89','2147.51','1567.22','1765.72']],
 [['槟榔','Areca nut'],['0.08',null,null,null,null,'0.08']],
 [['菠萝蜜','Jackfruit'],['302.66',null,'44.43','213.71','44.52',null]],
 [['橄榄','Olive (as named in the source)'],['10.00',null,null,'10.00',null,null]],
 [['红心橙','Red-fleshed orange'],['29.27',null,null,'29.27',null,null]],
 [['花梨木','Huali hardwood (as named in the source)'],['343.38',null,'165.95','175.37','2.07',null]],
 [['绿橙','Green orange'],['519.83',null,null,'202.13','169.31','148.40']],
 [['马占相思','Acacia mangium'],['3.66','0.47','1.58','0.10',null,'1.50']],
 [['椰子','Coconut'],['645.59',null,'246.06','291.26','108.26',null]],
 [['沉香','Agarwood'],['22.39',null,null,null,'22.39',null]],
 [['樱花','Flowering cherry'],['0.61',null,null,null,null,'0.61']],
 [['油茶','Oil-tea camellia'],['0.28',null,'0.28',null,null,null]],
 [['母生树','Musheng tree (as named in the source)'],['0.09','0.09',null,null,null,null]],
 [['木薯','Cassava'],['0.37',null,null,null,null,'0.37']],
 [['香蕉','Banana'],['0.17',null,null,null,null,'0.17']],
];
const measure=['人工造林面积','Artificial afforestation area'];
const totals=['人工造林原报累计面积','Reported cumulative afforestation area'];
const aggregate=['人工造林面积（全作原合计）','Afforestation area (published all-species total)'];
const aggregateTotal=['人工造林累计（全作原合计）','Cumulative afforestation, published all-species total'];
const basis=['原表列示自然年的造林面积，非年末现存、成活或开割面积','Afforestation in the stated calendar year; not standing, surviving, or tapped area'];
const basisTotal=['原表累计列单独保存；不是又一个年度点，不用年度值替换','Published accumulated figure, retained separately; not another annual observation or recomputed replacement'];
const scope=['公司发布的历史造林记录；编制基年有认证范围说明，但历年表未逐年列分公司覆盖。不当全省或企业所有胶园。','Historical company-reported planting. Certification coverage is specified for the plan’s base year, not separately for every historical year. Not a provincial or all-company-estate statistic.'];
const note=['原表未列数的格保持空；个别累计与已列年度相加相差0.01公顷，按原列显示。全作合计和各物种是不同筛选项，不能再叠加。','Blank cells stay blank. Some reported totals differ from the sum of listed years by one hundredth of a hectare; both are retained as printed. Do not add the all-species total to individual species.'];
const scopeLink=['森林经营方案：表1-1原表','Forest management plan: original Table 1-1'];
export const fsc5117Coverage=[
 {file:'hainan-agriculture/hirub-fsc-afforestation-5117.js',family:title,state:['全部物种与原合计可筛；累计列独立，原空不进入价格、树龄或产值。','All species and the published total can be filtered; cumulative figures are separate, and blanks are not prices, tree ages, or output values.']}
];
export function fsc5117Facts(){
 return fsc5117Original.flatMap(([crop,vals],i)=>vals.map((raw,j)=>{
  const annual=j>0, start=annual?years[j-1]:'2018', end=annual?'':'2022', metric=(annual?'hirub-fsc-annual':'hirub-fsc-total')+(i===0?'-all-species':'-species');
  return [annual?aq:tq,{
   id:'hirubfsc5117-'+i+'-'+j,crop,region:corporate,level:'企业历史披露 · Historical company disclosure',
   start,end,printedPeriod:annual?start:'2018–2022',frequency:annual?'年':'原累计期 · Published cumulative period',
   metric,labelOverride:annual?(i?measure:aggregate):(i?totals:aggregateTotal),basis:annual?basis:basisTotal,
   unit:'公顷',unitLabel:['公顷','ha'],source,url:src,release:'FSC forest management plan · Table 1-1',
   state:raw===null?'blank':undefined,raw,rawShown:null,facet:i===0?'aggregate':'species',published:'2023-06-27'
  }];
 }));
}
export function mountFsc5117({E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const loc=a=>a[0]===a[1]?E('span',{'class':'hn-sole-value'},a[0]):E('span',{},lang(...a));
 const blank=['原表空白','Blank in original'];
 const card=agTab(...title,id,
  '按该公司原表逐格查看。人工造林面积不等同现存种植面积、开割面积、树龄或一产产值。',
  'View the company table cell by cell. Artificial afforestation is not current planted or tapped area, tree age, or primary-sector output value.');
 const yearHeader=['树种','Species'], cumulative=['原累计','Published cumulative total'];
 const heads=[yearHeader,cumulative,...years.map(y=>[y,y])];
 const rows=fsc5117Original.map(([a,vals],i)=>E('tr',{'data-h5117-row':i},[
  E('th',{scope:'row'},loc(a)),...vals.map((v,j)=>E('td',{'data-h5117-cell':i+':'+j,'data-h5117-state':v===null?'blank':'value'},
   v===null?E('span',{class:'hn-subnotes'},lang(...blank)):valLink(src,v)))
 ]));
 const officialTable=sourceTable(heads,rows);
 officialTable.querySelectorAll('thead th').forEach((c,j)=>{if(j>=2)c.replaceChildren(E('time',{datetime:years[j-2],class:'hn-sole-value'},years[j-2]));});
 card.append(label(...scope,'hn-subnotes'),label(...note,'hn-subnotes'),
     E('p',{},[loc(['原表单位','Source unit']),': ',loc(['公顷','ha'])]),
     officialTable,links([[src,...scopeLink],['#'+sid,'来源与口径','Source and definitions']]));
 hosts.get('stage').append(card);
 methods.append(E('section',{id:sid,class:'hn-plate'},[
  heading('h3',...title),
  label(...scope,'hn-subnotes'),label(...note,'hn-subnotes'),
  links([[src,...scopeLink],['#'+id,'返回原值表','Return to the original values'],['#hn-data-workbench','返回图表工作台','Return to chart workbench']])
 ]));
}
