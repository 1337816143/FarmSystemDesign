// Selected factual fields with exact source-page links; no bulletin pages, images, tables or prose are reproduced.
export const quarterlyID='provincial-six-crop-matched-quarters';
export const quarterlyBasis={
 Q1:['一季度（1–3月）','January–March'],
 H1:['上半年（1–6月）','January–June'],
 Q3:['前三季度（1–9月）','January–September']
};
const region=['海南省','Hainan Province'], source=['海南统计月报','Hainan statistical monthly report'];
const cropNames={
 banana:['香蕉','Banana'],pineapple:['菠萝','Pineapple'],mango:['芒果','Mango'],
 rubber:['橡胶','Natural rubber'],coconut:['椰子','Coconut'],areca:['槟榔','Areca nut']
};
const metrics=[
 ['harvest',['收获面积','Harvested area']],
 ['output',['总产量','Total production']],
 ['quarter-harvest-yoy',['收获面积原同比','Published harvested-area YoY']],
 ['quarter-output-yoy',['总产量原同比','Published production YoY']]
];
const keys=['area','output','areaYoY','outputYoY'];
const oldH1K=['harvest-area','output','harvest-yoy','output-yoy'];
const unitPair={'万吨':['万吨','10,000 t'],'吨':['吨','t'],'万个':['万个','10,000 fruits'],'万亩':['万亩','10,000 mu'],'%':['%','%']};
const endBy={'Q1':'03-31','H1':'06-30','Q3':'09-30'};
const warnings=[{"period":"2022-H1","crop":"banana","metric":"quarter-output-yoy","reported":"-5.6","recalculated":"-5.80"},{"period":"2025-Q1","crop":"banana","metric":"quarter-harvest-yoy","reported":"-21.2","recalculated":"-21.73"},{"period":"2025-Q1","crop":"mango","metric":"quarter-harvest-yoy","reported":"-2.1","recalculated":"-2.24"},{"period":"2025-Q1","crop":"coconut","metric":"quarter-harvest-yoy","reported":"2.7","recalculated":"2.61"}];
const newPeriods=[
 ["2019-Q1","https://www.hainan.gov.cn/hainan/tjgb/201906/e60296be796146ec8d32b3bba1bac364/files/f0c59d0666d64b0d991ee2b302032cb8.pdf#page=9",[["banana","9.51","18.26","-2.9","-2.9","万吨"],["pineapple","10.79","25.93","8.0","8.9","万吨"],["mango","28.19","18.51","7.9","15.0","万吨"],["rubber","9.63","221","3.6","4.0","吨"],["coconut","30.72","5075","6.6","10.8","万个"],["areca","13.27","0.80","-7.0","-4.5","万吨"]]],
 ["2019-H1","https://www.hainan.gov.cn/hainan/tjgb/201908/779c0d0af6584759a3c57e520492d666/files/a75e1c9c096f4f12bd296dcec7043717.pdf#page=9",[["banana","31.16","72.67","-5.9","-2.3","万吨"],["pineapple","17.84","39.38","-4.5","-2.8","万吨"],["mango","75.78","63.13","-0.5","-3.7","万吨"],["rubber","527.84","11.34","0.8","4.0","万吨"],["coconut","38.66","11324","5.8","8.6","万个"],["areca","24.80","2.92","-7.3","-1.2","万吨"]]],
 ["2019-Q3","https://www.hainan.gov.cn/hainan/tjgb/201911/6f1abe0d4e3b41178036138fd048bccf/files/8d16077a152e4d3697e663c242a1ab57.pdf#page=9",[["banana","45.03","106.30","-1.3","2.1","万吨"],["pineapple","18.55","43.19","-4.4","0.9","万吨"],["mango","76.98","64.85","-0.4","-4.0","万吨"],["rubber","555.56","23.00","0.6","1.1","万吨"],["coconut","40.82","17246","0.4","-4.4","万个"],["areca","104.35","17.20","9.2","7.5","万吨"]]],
 ["2020-Q1","https://www.hainan.gov.cn/hainan/tjgb/202007/ef49765bcfa545be96baa2aaec5888cd/files/c395a6fc3af3430c840ea423b35100cc.pdf#page=9",[["banana","8.55","16.28","-10.0","-10.8","万吨"],["pineapple","11.00","27.06","1.9","4.3","万吨"],["mango","26.46","20.88","-6.1","12.8","万吨"],["rubber","10.22","0.14","6.2","528.3","万吨"],["coconut","30.92","5348.25","0.7","5.4","万个"],["areca","13.84","0.89","4.3","11.1","万吨"]]],
 ["2020-H1","https://www.hainan.gov.cn/hainan/tjgb/202009/e4c2c2265472445685e95e3941423cc2/files/9bd8bd77b9e84dc49576ab8491c784fe.pdf#page=9",[["banana","30.29","70.41","-2.8","-3.1","万吨"],["pineapple","17.89","41.37","0.3","5.0","万吨"],["mango","81.22","74.58","7.2","18.1","万吨"],["rubber","406.85","8.57","-22.9","-24.4","万吨"],["coconut","39.82","11636.71","3.0","2.8","万个"],["areca","26.46","2.95","6.7","1.1","万吨"]]],
 ["2020-Q3","https://www.hainan.gov.cn/hainan/tjgb/202011/589510deea454f09be6007c25a8220cb/files/8e743f0c57ae4781aed365ba59b36d04.pdf#page=9",[["banana","41.70","98.88","-7.4","-7.0","万吨"],["pineapple","20.14","44.84","8.6","3.8","万吨"],["mango","82.14","75.49","6.7","16.4","万吨"],["rubber","562.73","23.60","1.3","2.6","万吨"],["coconut","43.45","16937.44","6.4","-1.8","万个"],["areca","109.42","17.99","4.9","4.6","万吨"]]],
 ["2021-Q1","https://www.hainan.gov.cn/hainan/tjgb/202105/2b4641604a1b40d2b6077bfb406888d8/files/b6be9c336226466da3fa2390e4d676cb.pdf#page=9",[["banana","9.06","16.83","5.9","3.4","万吨"],["pineapple","8.49","21.45","-22.8","-20.7","万吨"],["mango","29.68","25.00","12.2","19.8","万吨"],["rubber",null,null,null,null,"万吨"],["coconut","31.14","5599.96","0.7","4.7","万个"],["areca","17.15","1.76","23.9","98.1","万吨"]]],
 ["2021-H1","https://www.hainan.gov.cn/hainan/tjgb/202107/a6c3ea1ddf1249cf9389987ae49a6962/files/042979c98850434db55acb208f6c6a27.pdf#page=9",[["banana","30.66","72.47","1.2","2.9","万吨"],["pineapple","16.69","39.70","-6.7","-4.1","万吨"],["mango","85.14","80.22","4.8","7.6","万吨"],["rubber","476.33","11.25","17.1","31.3","万吨"],["coconut","39.02","11922.21","-2.0","2.5","万个"],["areca","28.81","3.29","8.9","11.6","万吨"]]],
 ["2021-Q3","https://www.hainan.gov.cn/hainan/tjgb/202111/e054e139ca8d46a194f9545ba5ec50c6/files/80a1d368538a4f64afff1dfe9b09980b.pdf#page=9",[["banana","41.87","102.06","0.4","3.2","万吨"],["pineapple","17.97","42.91","-10.8","-4.3","万吨"],["mango","87.08","82.15","6.0","8.8","万吨"],["rubber","590.17","24.24","4.9","2.7","万吨"],["coconut","41.46","16707.75","-4.6","-1.4","万个"],["areca","106.70","16.57","-2.5","-7.9","万吨"]]],
 ["2022-Q1","https://www.hainan.gov.cn/hainan/tjgb/202205/53d15a8397ec4bf5b5ae80a077dd2bee/files/388494dae7f442e0b1d96c1f4793580f.pdf#page=9",[["banana","8.48","16.43","-6.4","-2.4","万吨"],["pineapple","10.00","25.62","17.8","19.4","万吨"],["mango","30.83","25.72","3.9","2.9","万吨"],["rubber","12.62","0.07","-15.7","-84.4","万吨"],["coconut","29.97","5853.56","-3.8","4.5","万个"],["areca","22.62","1.66","31.9","-5.4","万吨"]]],
 ["2022-H1","https://www.hainan.gov.cn/hainan/tjgb/202208/4dcadac4990540e89aebdc7ecbf1322d/files/bbe9ff02fa3847df909caeec25894f71.pdf#page=9",[["banana","29.17","68.27","-4.8","-5.6","万吨"],["pineapple","17.93","44.22","7.4","11.4","万吨"],["mango","88.10","82.35","3.5","2.7","万吨"],["rubber","374.96","6.41","-21.3","-43.0","万吨"],["coconut","37.29","12598.53","-4.4","5.7","万个"],["areca","31.71","2.93","10.1","-11.0","万吨"]]],
 ["2022-Q3","https://www.hainan.gov.cn/hainan/tjgb/202211/7c5ef71823944738bd578039ad104624/files/944a7bafc6a34ed8939a28b575d8945d.pdf#page=9",[["banana","40.51","97.18","-3.2","-4.8","万吨"],["pineapple","19.17","47.19","6.7","10.0","万吨"],["mango","88.82","83.62","2.0","1.8","万吨"],["rubber","550.58","19.28","-6.7","-20.5","万吨"],["coconut","39.75","18013.33","-4.1","7.8","万个"],["areca","118.31","17.85","10.9","7.7","万吨"]]],
 ["2023-Q1","https://www.hainan.gov.cn/hainan/tjgb/202305/13b6542e4764482ca4e4f85599fa4f5d/files/e56a6a54c36042fda84bd8a9b5ce1105.pdf#page=9",[["banana","9.26","17.95","9.2","9.3","万吨"],["pineapple","10.77","28.26","7.6","10.3","万吨"],["mango","33.87","27.80","9.9","8.1","万吨"],["rubber","17.61","0.16","39.5","128.8","万吨"],["coconut","31.79","7709.96","6.1","31.7","万个"],["areca","27.74","2.37","22.6","42.7","万吨"]]],
 ["2023-H1","https://www.hainan.gov.cn/hainan/tjgb/202308/1d0b004437f344dbbea464263e7d6f49/files/334b00bedf514bc5b519a69e38284880.pdf#page=9",[["banana","30.88","71.78","5.9","5.1","万吨"],["pineapple","18.08","46.25","0.8","4.6","万吨"],["mango","90.86","89.62","3.1","8.8","万吨"],["rubber","470.39","9.06","25.5","41.3","万吨"],["coconut","39.31","16086.15","5.4","27.7","万个"],["areca","43.28","3.57","36.4","21.9","万吨"]]],
 ["2023-Q3","https://www.hainan.gov.cn/hainan/tjgb/202311/cb06edc26a254f5b8880026bb803d6bd/files/6745b03eb14847d9b3ec3392eeeb676e.pdf#page=9",[["banana","43.26","103.41","6.8","6.4","万吨"],["pineapple","19.83","50.20","3.4","6.4","万吨"],["mango","91.42","90.28","2.9","8.0","万吨"],["rubber","571.57","21.75","3.8","12.8","万吨"],["coconut","42.16","22571.08","6.1","25.3","万个"],["areca","125.72","18.74","6.3","5.0","万吨"]]],
 ["2024-Q1","https://www.hainan.gov.cn/hainan/tjgb/202405/009eff4ae8bb432084a6b9f462340083/files/78a3ec986c3344cdbd73dd4781a18cb0.pdf#page=9",[["banana","9.02","17.47","-2.6","-2.7","万吨"],["pineapple","12.14","30.25","12.8","7.0","万吨"],["mango","34.83","29.11","2.8","4.7","万吨"],["rubber","29.86","0.22","69.6","36.2","万吨"],["coconut","32.18","8600.79","1.2","11.6","万个"],["areca","29.33","2.61","5.8","9.8","万吨"]]],
 ["2024-Q3","https://www.hainan.gov.cn/hainan/tjgb/202411/1ed4d30a1b644f739a22db9e1972f539/files/5ca3557f08924c9791895b44fd2ee7db.pdf#page=9",[["banana","42.80","102.89","-1.1","-0.5","万吨"],["pineapple","25.24","62.69","27.3","24.9","万吨"],["mango","90.94","93.05","-0.5","3.1","万吨"],["rubber","582.99","22.77","2.0","4.7","万吨"],["coconut","43.59","23845.33","3.4","5.6","万个"],["areca","137.00","19.87","9.0","6.0","万吨"]]],
 ["2025-Q1","https://www.hainan.gov.cn/hainan/tjgb/202508/436610a9be10453aaf4c8a4860dcf40d/files/3b257b3a2625450eb532c75e216f331b.pdf#page=9",[["banana","7.06","13.24","-21.2","-24.2","万吨"],["pineapple","14.17","36.23","16.8","19.8","万吨"],["mango","34.05","30.02","-2.1","3.1","万吨"],["rubber","30.88","0.23","3.4","7.7","万吨"],["coconut","33.02","9045.57","2.7","5.2","万个"],["areca","34.01","2.79","15.9","7.1","万吨"]]],
 ["2026-Q1","https://www.hainan.gov.cn/hainan/tjgb/202605/b1ec7ddbc27c48a6b90e3b67d03d8c47/files/495880e622c341a7ba39cb01d33ccadb.pdf#page=7",[["banana","7.91","15.92","12.0","20.3","万吨"],["pineapple","16.03","41.09","13.1","13.4","万吨"],["mango","34.06","30.34","0.0","1.0","万吨"],["rubber","39.08","0.29","26.6","24.4","万吨"],["coconut","33.26","9324.88","0.7","3.1","万个"],["areca","40.07","2.82","17.8","1.2","万吨"]]],
 ["2026-H1","https://www.hainan.gov.cn/hainan/tjgb/202609/24a30f3bb0144c509625fbdbb3c3366e/files/130a573b148b4502a994c7e434f687e4.pdf#page=7",[["banana","33.61","82.72","12.7","16.7","万吨"],["pineapple","31.56","80.31","17.0","15.4","万吨"],["mango","88.17","94.51","-1.3","-1.7","万吨"],["rubber","471.50","9.89","4.4","7.6","万吨"],["coconut","41.60","18238.35","-0.3","2.9","万个"],["areca","55.09","4.60","8.1","7.9","万吨"]]]
];
export const quarter5129Coverage=[{
 file:'official-quarterly-six-crop-5129.js',family:['海南省同期六作统计','Six Hainan crops in matching periods'],
 state:['只增二十期资料；四个旧期逐项沿用。该视图不复印公报。','Twenty newly covered periods; four earlier periods are resolved from the original site records. No bulletin facsimile.']
}];
function checkedPeriodViews(existing582,existing593){
 const oldH1Rows=new Map(existing582.context.flatMap(gr=>gr.rows??[]).map(r=>[r.id,r]));
 const p=new Map(newPeriods.map(([pid,url,rows])=>[pid,{pid,url,rows,isNew:true}]));
 for(const q of existing593.periods){
  const pid=q.id.replace('Jan–Sep','Q3');
  p.set(pid,{pid,url:q.url,rows:Object.keys(cropNames).map(k=>{
   const r=q.rows.find(x=>x.id===k);
   if(!r)throw new Error('Missing existing official crop '+pid+' '+k);
   return [k,...keys.map(name=>r[name]),r.outputUnit];
  }),isNew:false});
 }
 const oldH1URL=oldH1Rows.get('hn2024-h1-banana-harvest-area')?.url;
 if(!oldH1URL)throw new Error('Existing 2024-H1 report must remain available.');
 p.set('2024-H1',{pid:'2024-H1',url:oldH1URL,isNew:false,rows:Object.keys(cropNames).map(k=>[
  k,...oldH1K.map(name=>{
   const r=oldH1Rows.get('hn2024-h1-'+k+'-'+name);
   if(!r||r.url!==oldH1URL)throw new Error('Missing original H1 field '+k+' '+name);
   return r.value;
  }),k==='coconut'?'万个':'万吨'
 ])});
 if(p.size!==24)throw new Error('Unexpected period coverage.');
 return [...p.values()].sort((a,b)=>a.pid.slice(0,4).localeCompare(b.pid.slice(0,4))||Object.keys(endBy).indexOf(a.pid.slice(5))-Object.keys(endBy).indexOf(b.pid.slice(5)));
}
export function quarter5129Facts(existing582,existing593){
 return checkedPeriodViews(existing582,existing593).flatMap(({pid,url,rows,isNew})=>rows.flatMap(([crop,...values])=>{
  const [year,grain]=pid.split('-');
  return metrics.map(([metric,labelOverride],i)=>{
   const raw=values[i], originalUnit=i===0?'万亩':i>1?'%':values[4];
   const convert=pid==='2019-Q1'&&crop==='rubber'&&metric==='output';
   const unit=convert?'万吨':originalUnit;
   const conflict=warnings.find(w=>w.period===pid&&w.crop===crop&&w.metric===metric);
   const sourceStatus=isNew?'new-selected-fact':'existing-record-reference';
   const notePair=conflict?['原报同比保留，与两份公报的显示值复算不合。','Published change retained; it does not match recalculation from the displayed totals.']:convert?['原报单位为吨；仅为同一纵轴换算为万吨。','Original report uses tonnes; converted to 10,000 tonnes for the chart only.']:raw===null?['原表留空，不作零。','Blank in the source; no zero was imputed.']:null;
   return [quarterlyID,{
    id:'q5129:'+pid+':'+crop+':'+metric, crop:cropNames[crop],region,level:'省',
    start:year+'-01-01',end:year+'-'+endBy[grain],printedPeriod:pid,frequency:'年内累计',
    metric,labelOverride,raw,unit,unitLabel:unitPair[unit],originalUnit,originalUnitLabel:unitPair[originalUnit],
    plotRaw:convert?'0.0221':raw,state:raw===null?'blank':undefined,
    basis:quarterlyBasis[grain],source,url,release:'six-crops-provincial-official-statistical-monthly-report',
    notePair, precisionWarning:!!conflict, sourceStatus
   }];
  });
 }));
}
export function mountQuarter5129(existing582,existing593,{E,lang,label,heading,links,agTab,valLink,sourceTable,hosts,methods}){
 const views=checkedPeriodViews(existing582,existing593);
 const panel=agTab('海南六种作物：按相同累计期比较','Six Hainan crops: compare matching periods','h5129-six-crop-quarterly',
  '可选作物、收获面积、产量或原报同比。只比较相同的年内累计窗口。','Choose crops, harvested area, production or published year-on-year change. Compare only the same year-to-date window.');
 panel.dataset.h5129Scope='official-six-facts-only';
 panel.append(E('div',{class:'hn-wb-preset','data-h5129-period-actions':''},Object.keys(quarterlyBasis).map(key=>E('a',{
  href:'#hn-data-workbench','data-h5129-open-workbench':key
 },lang(...quarterlyBasis[key])))),links([
  ['#h5129-quarterly-source','逐期原页、原空与同比核对','Source pages, blanks and YoY checks'],
  ['#h593-official-periods','保留原省表与更多分类','Earlier official tables and more categories']
 ]));
 hosts.get('crop').querySelector('#h593-official-periods')?.before(panel);
 const src=E('section',{class:'hn-plate',id:'h5129-quarterly-source'},[
  heading('h3','六作同期统计：原页与口径','Matching-period crop statistics: sources and definitions'),
  label('同年内三个窗口各自都是从一月起累计，不能相加。收获面积不是年末种植面积或树龄段；椰子产量按果数，和按重量的作物分轴。槟榔及橡胶产品状态按公报原口径，不用作农户成交价格、该作物一产值或各阶段面积。','The three windows each accumulate from January; do not add them. Harvested area is not year-end planted area or an age class. Coconut fruit counts have a separate scale from crops measured by weight. The report does not establish farm-gate price, individual primary output value or area by stage.'),
  E('p',{class:'hn-subnotes'},[...lang('原空保持为空。橡胶有一期原报用吨，图按万吨换算，仅绘图；悬浮、原数表与下载保留原单位。','Source blanks remain blank. One rubber report uses tonnes. Only the chart converts it to 10,000 tonnes; the tooltip, data table and download preserve original units.')]),
  E('p',{class:'hn-subnotes'},[...lang('所有链接直达官方公报对应页。本页只列选定事实；旧资料仍可独立查看。','Each link goes to the exact page in the official report. Only selected facts are listed in the workbench; earlier tables remain accessible on their own.')]),
  heading('h4','原报告页','Official report pages')
 ]);
 document.head.append(E('style',{},`
 #h5129-quarterly-source .h5129-compact-source{width:100%;min-width:0;table-layout:fixed}
 #h5129-quarterly-source .h5129-compact-source th,#h5129-quarterly-source .h5129-compact-source td{overflow-wrap:normal;word-break:normal}
 #h5129-quarterly-source .h5129-doc-index th:first-child{width:18%}
 #h5129-quarterly-source .h5129-change-audit th:first-child{width:46%}
 #h5129-quarterly-source .h5129-change-audit thead th,#h5129-quarterly-source .h5129-doc-index thead th{white-space:normal}
 #h5129-quarterly-source .h5129-compact-source td a{display:inline-block;white-space:nowrap}
 `));
 const rows=Array.from({length:8},(_,i)=>{
  const y=String(2019+i);
  return E('tr',{'data-h5129-sources-year':y},[E('th',{scope:'row',class:'hn-sole-value'},y),...Object.keys(quarterlyBasis).map(period=>{
   const v=views.find(p=>p.pid===y+'-'+period);
   return E('td',{},E('a',{href:v.url,target:'_blank',rel:'noopener noreferrer','data-h5129-period-source':v.pid,'aria-label':v.pid+' PDF 原页 / Official report page'},lang('原页','PDF')));
  })]);
 });
 const columns=[['年份','Year'],['一季度','Q1'],['上半年','H1'],['前三季','Q3']];
 const index=sourceTable(columns,rows);index.dataset.h5129Sources='24';
 index.querySelector('table').classList.add('h5129-compact-source','h5129-doc-index');
 src.append(index,heading('h4','原同比与可见基数不符的项目','Published rates that differ from the visible bases'),
  label('保留原同比。复算只用两期可见绝对数，超出显示精度能解释的范围；底表是否曾修订，原页不能确定。','Published rates are retained. Recalculations use only the printed totals and fall outside the range implied by rounding. The pages do not establish whether a baseline was revised.'));
 const warns=warnings.map(w=>{
  const p=views.find(v=>v.pid===w.period);
  const crop=cropNames[w.crop], measure=w.metric==='quarter-harvest-yoy'?['面积','Area']:['产量','Output'];
  return E('tr',{'data-h5129-warning':w.period+':'+w.crop+':'+w.metric},[
   E('th',{scope:'row'},[E('span',{class:'hn-sole-value'},w.period),' · ',...lang(...crop),' · ',...lang(...measure)]),
   E('td',{},valLink(p.url,w.reported+'%')),
   E('td',{class:'hn-sole-value'},w.recalculated+'%')
  ]);
 });
 const audit=sourceTable([['期次／指标','Period / measure'],['原同比','Published'],['复算','Check']],warns);
 audit.querySelector('table').classList.add('h5129-compact-source','h5129-change-audit');
 src.append(audit,links([
  ['#h5129-six-crop-quarterly','回同期统计入口','Back to crop statistics'],
  ['#h594-q3-audit','原两年前三季度详细核对','Earlier January–September detailed checks']
 ]));
 methods.append(src);
}
