/* One historical bearing estimate; comparison links keep independent definitions and do not add records. */
const id='h5124-areca-bearing', sourceId='h5124-areca-bearing-sources';
const association='https://www.nbd.com.cn/articles/2022-09-29/2484570.html';
const textAt=p=>association+'#:~:text='+encodeURIComponent(p);
const yearbook='https://www.hainan.gov.cn/hainan/tjnj/202501/4667602b116443f29a33e45fdb862ecf/files/e80ebabe66e64fe996c5cc2aeaea963d.pdf#page=250';
const monthly='https://www.hainan.gov.cn/hainan/tjgb/202102/4e1e6520d4424463bb82807089a884e3/files/d0ed8f34884e404db3703c564e3a04ec.pdf#page=9';
const officialPlanted='187.029', officialHarvested='131.37', surveyPlanted=187, bearing=132;
const roundedShare=((bearing/surveyPlanted)*100).toFixed(1);
const classification='historical-association-fruit-bearing-not-actual-harvest-or-age';
export function mountAreca5124({E,lang,label,heading,links,agTab,valLink,hosts,methods}){
  const B=(z,e)=>E('span',{},lang(z,e));
  const Y=(v)=>E('time',{datetime:v,class:'hn-sole-value'},v);
  const Card=(z,e,payload)=>[heading('h4',z,e),payload];
  const X=(u,z,e)=>[u,z,e,{target:'_blank',rel:'noopener noreferrer'}];
  const fields={
    'bearing':['挂果面积','Fruit-bearing area','≈ '+bearing,textAt('挂果面积约132万亩'),'new-native-estimate'],
    'denominator':['同源种植面积','Planted area in the same report',String(surveyPlanted),textAt('种植面积187万亩'),'same-source-denominator-not-new-official'],
    'yearend':['年鉴年末种植面积','Yearbook planted area at year end',officialPlanted,yearbook,'existing-official-year-end'],
    'harvested':['月报收获面积','Monthly bulletin harvested area',officialHarvested,monthly,'existing-official-harvested'],
  };
  const table=(name,ks)=>E('table',{class:'hn-areca5124-table','data-h5124-table':name},[
    E('thead',{},E('tr',{},[
      E('th',{scope:'col'},B('指标','Measure')),
      E('th',{scope:'col'},B('万亩','10,000 mu'))
    ])),
    E('tbody',{},ks.map(k=>{
      const [zh,en,num,url,scope]=fields[k];
      return E('tr',{'data-h5124-scope':scope},[E('th',{scope:'row'},B(zh,en)),E('td',{'data-h5124-value':k},valLink(url,num))]);
    }))
  ]);
  const card=agTab('槟榔挂果面积：海南历史记录','Areca bearing area: historical Hainan report',id,
    '行业协会的挂果面积和统计部门的收获面积是两项不同指标。',
    'Association-reported fruit-bearing area and officially reported harvested area are different measures.');
  card.dataset.h5124Type=classification;
  const derivation=E('figure',{'data-h5124-chart':'same-source-bearing-share','data-h5124-no-other-stage':'true'},[
    E('figcaption',{},[B('挂果面积占同源种植面积','Bearing share within the same report'),' ',valLink(textAt('挂果面积约132万亩'),'≈ '+roundedShare+'%')]),
    E('a',{href:textAt('挂果面积约132万亩'),target:'_blank',rel:'noopener noreferrer','aria-label':'查看计算所用的协会原报两项面积 / Open both source figures used for this share',class:'hn-areca5124-chart-link'},
      E('div',{class:'hn-areca5124-bar','aria-hidden':'true'},E('span',{'data-h5124-share-fill':'true',style:'inline-size:'+roundedShare+'%'}))),
    label('估算：用上表两项协会面积相除。只反映挂果，不是实际采收率。','Approximate ratio of the two association figures above. It shows bearing, not a harvest rate.','hn-subnotes')
  ]);
  const style=E('style',{},`
 #h5124-areca-bearing h4{margin:.9rem 0 .3rem;line-height:1.35}
 #h5124-areca-bearing .hn-areca5124-table{width:100%;min-width:0;table-layout:fixed;margin:.34rem 0 .55rem;border-collapse:separate;border-spacing:0;line-height:1.32}
 #h5124-areca-bearing .hn-areca5124-table th,#h5124-areca-bearing .hn-areca5124-table td{padding:.4rem .49rem;vertical-align:middle}
 #h5124-areca-bearing .hn-areca5124-table thead th{background:#edf4ee;color:#1d4734}
 #h5124-areca-bearing .hn-areca5124-table th:first-child{width:68%;text-align:start;white-space:normal}
 #h5124-areca-bearing .hn-areca5124-table td,#h5124-areca-bearing .hn-areca5124-table th:last-child{text-align:end}
 #h5124-areca-bearing td .hn-sole-value{display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums}
 #h5124-areca-bearing [data-h5124-chart]{margin:.66rem 0 .85rem;max-width:41rem}
 #h5124-areca-bearing [data-h5124-chart] figcaption{font-weight:650;line-height:1.42}
 #h5124-areca-bearing [data-h5124-chart] figcaption a{display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums}
 #h5124-areca-bearing [data-h5124-chart] .hn-subnotes{margin:.25rem 0}
 #h5124-areca-bearing .hn-areca5124-chart-link{display:block;min-height:32px;padding:.4rem 0;border-radius:.3rem}
 #h5124-areca-bearing .hn-areca5124-chart-link:focus-visible{outline:2px solid #17684c;outline-offset:2px}
 #h5124-areca-bearing .hn-areca5124-bar{display:block;height:.8rem;background:#e6ebe7;border-radius:.35rem;overflow:hidden}
 #h5124-areca-bearing .hn-areca5124-bar span{display:block;background:#327763;height:100%}
 @media(max-width:600px){#h5124-areca-bearing .hn-areca5124-table{font-size:.86rem}#h5124-areca-bearing .hn-areca5124-table th,#h5124-areca-bearing .hn-areca5124-table td{padding:.3rem .35rem}#h5124-areca-bearing .hn-areca5124-table th:first-child{width:65%}}
 `);
  card.append(style,E('p',{class:'hn-subnotes'},[
    Y('2020'),' ',B('年，海南省。','observation year, Hainan Province.')
  ]),
  ...Card('海南省槟榔协会数据（媒体报道）','Hainan Areca Association figures reported in the press',table('association',['bearing','denominator'])),
  derivation,
  ...Card('同期官方统计：口径对照','Official statistics for the same year, by definition',table('existing',['yearend','harvested'])),
  links([['#'+sourceId,'来源和口径','Sources and definitions'],['#hn-data-workbench','返回图表工作台','Back to the chart workbench']]));
  hosts.get('stage').append(card);
  methods.append(E('section',{class:'hn-plate',id:sourceId,'data-h5124-type':classification},[
    heading('h3','海南槟榔历史挂果记录：来源与适用范围','Historical Hainan areca bearing: sources and scope'),
    E('p',{},[Y('2022-09-29'),' ',B('《每日经济新闻》报道引述海南省槟榔协会数据。未见协会统计底表、年内时点或判定说明。','National Business Daily cited the Hainan Areca Association. The association table, exact timing within the year and its bearing criteria are unavailable.')]),
    label('挂果、年末种植、收获分别保留。挂果占比只用协会同一出处的两项面积计算；不减出其他阶段，不估树龄或当前全省情况。','Bearing, year-end planted area and harvested area remain separate. The estimate uses only the two figures from the association report. It does not estimate other stages, tree ages or current conditions.','hn-subnotes'),
    links([X(textAt('挂果面积约132万亩'),'报导原段：协会的种植与挂果面积','Original report: association planted and bearing areas'),
           X(yearbook,'海南统计年鉴：年末种植面积原表','Hainan statistical yearbook: original planted-area table'),
           X(monthly,'海南统计月报：收获面积原表','Hainan monthly bulletin: original harvested-area table'),
           ['#'+id,'返回挂果面积与口径对照','Back to bearing area and comparisons']])
  ]));
}
