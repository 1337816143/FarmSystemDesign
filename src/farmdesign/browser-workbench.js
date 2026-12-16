import {showOperatingProfitLimit} from './annual-profit-panel.js';
import {showRegularLabourLimit} from './annual-regular-panel.js';
import {mountLandIntervals} from './land-interval-panel.js';
import {esc,csv,download} from '../utils.js';
import {pair,unitLabel} from './i18n.js';
import {clone,describeFarm,parseDocument} from './document.js';
import {structuredKind,editEncoded,reorderModules} from './input-controls.js';
import {inputPanel,ID_FIELDS,REF} from './input-panel.js';
import {panels,searchIssue,names,readable} from './browser-panels.js';
import {WEB_PREVIEW_RELEASE,ORIGINAL_REFERENCE_RELEASE} from './release-evidence.js';
import {annualProductsDeclaration,annualProductsFeedback,annualProductsPanel,emptyAnnualProducts,productsEligibility,refreshAnnualProductsForm,runAnnualProductsTrial} from './annual-animal-products-panel.js';
import {emptyAnnualFood,foodDeclaration,foodFeedback,foodPanel,refreshFoodForm,runFoodTrial} from './annual-household-food-panel.js';
import {emptyHerdAnnual,herdAnnualDeclaration,herdAnnualFeedback,herdAnnualPanel,refreshHerdAnnualForm,runHerdAnnualTrial} from './annual-herd-panel.js';
import {annualEligibility,annualPanel,annualFeedback,annualDraft,annualDeclaration,emptyAnnual,refreshAnnualForm,runAnnualTrial} from './annual-structure-panel.js';
import {studyPreviewPanel} from './study-preview-panel.js';
import {publishedCases,renderCaseCatalog} from './case-catalog.js';
import {runStudySections,runStudyHypothesis,exportStudyPreview,runOptionalStudy} from './study-preview.js';
import {
  BROWSER_STORAGE,ensureDocument,importedDocument,inspectCandidate,
  planSettings,recalculate,sameAsAuthor,searchMetric,snapshot,toOptions
} from './browser-state.js';

let memory=null;
const dl=(name,value)=>download(name,JSON.stringify(value,null,2));
const ANNUAL_FORMS=[
  {key:'annual',empty:emptyAnnual,form:'[data-annual-form]',feedback:'[data-annual-feedback]',result:'#bd-annual-results',
    refresh:refreshAnnualForm,declare:annualDeclaration,run:runAnnualTrial,render:(trial,_doc,lang,t)=>annualFeedback(trial,lang,t)},
  {key:'annualHerd',empty:emptyHerdAnnual,form:'[data-herd-annual-form]',feedback:'[data-herd-annual-feedback]',result:'#bd-herd-annual-results',
    refresh:refreshHerdAnnualForm,declare:herdAnnualDeclaration,run:runHerdAnnualTrial,render:herdAnnualFeedback,loadError:'herd-annual-load'},
  {key:'annualFood',empty:emptyAnnualFood,form:'[data-annual-food-form]',feedback:'[data-food-feedback]',result:'#bd-food-results',
    refresh:refreshFoodForm,declare:foodDeclaration,run:runFoodTrial,render:foodFeedback,loadError:'food-load'},
  {key:'annualProducts',empty:emptyAnnualProducts,form:'[data-annual-products-form]',feedback:'[data-annual-products-feedback]',result:'#bd-annual-products-results',
    refresh:refreshAnnualProductsForm,declare:annualProductsDeclaration,run:runAnnualProductsTrial,render:annualProductsFeedback,loadError:'annual-products-load'}
];
const annualForm=ANNUAL_FORMS.map(f=>f.form).join(',');
const numeric=el=>el.value.trim()===''?null:el.valueAsNumber;

export function mountBrowserDesign(root,lang='zh'){
  const controller=new AbortController(), signal=controller.signal;
  const t=(zh,en)=>pair(zh,en,lang);
  const state=memory||{
    tab:'overview',table:'RCR',row:0,showCodes:false,document:null,
    plans:[],catalog:null,expanded:false,rawDraft:null
  };
  let closed=false,worker=null;
  for(const {key,empty} of ANNUAL_FORMS)state[key]||=empty();
  const clearAnnual=()=>{for(const {key,empty} of ANNUAL_FORMS)state[key]=empty();};
  const mutable=()=>!state.busy;
  const action=(key,text,style='',disabled=false)=>
    `<button type="button" data-fd-action="${key}" class="${style}" ${disabled?'disabled':''}>${text}</button>`;
  const tabs=[
    ['overview','概览','Overview'],['cases','案例与来源','Cases and sources'],['input','输入','Inputs'],['results','核算','Results'],
    ['study','专项核算','Components'],['annual','年度核算','Annual accounting'],['land','土地约束试算','Land limits'],['setup','面积优化','Area search'],['plans','保存的方案','Saved plans'],['sources','版本与验证','Versions']
  ];
  function saveLocal(){
    try{
      localStorage.setItem(BROWSER_STORAGE,JSON.stringify({document:state.document,plans:state.plans}));
      state.storageError=false;
    }catch{state.storageError=true;}
  }
  function clearSearch(){
    state.search=null;state.compared=[];state.inspected=[];state.x='';state.y='';state.progress='';
  }
  function clearStudy(){
    Object.assign(state,{study:null,studyError:'',studyChoices:{eggs:'',firewood:''},studyHypothesis:null,
      studyOptional:{soil:null,feed:null},studyRevision:(state.studyRevision||0)+1});
  }
  function dirty(){
    clearSearch();clearStudy();clearAnnual();state.documentOrigin='edited';
    state.error='';state.message='';state.result=null;state.rawDraft=null;state.settings=null;
    saveLocal();
  }
  function cancel(){
    worker?.terminate();worker=null;
    state.busy=false;state.progress='';
  }
  function fail(e){
    if(closed||e.name==='AbortError')return;
    cancel();
    state.error=searchIssue(e,t);
    render();
  }
  function calculate(){
    const output=recalculate(state.document);
    const settings=planSettings(state.document,output);
    clearSearch();clearStudy();
    Object.assign(state,{result:output,settings,error:'',message:''});
    saveLocal();
  }
  function useDocument(doc,tab='overview',documentOrigin='unknown'){
    const next=clone(ensureDocument(doc)),result=recalculate(next);
    const settings=planSettings(next,result);
    clearSearch();clearStudy();clearAnnual();
    Object.assign(state,{document:next,documentOrigin,result,settings,table:'RCR',row:0,tab,rawDraft:null,caseImport:null,error:'',message:''});
    saveLocal();
  }
  let disposeLand;
  signal.addEventListener('abort',()=>disposeLand?.(),{once:true});
  function render(){
    if(closed)return;
    disposeLand?.();disposeLand=null;
    const {document:doc,catalog,tab,busy,error,message,result}=state;
    if(!doc||!catalog){
      root.innerHTML=`<div role="status" class="fd-alert ${error?'error':''}">${esc(error||t('正在读取作者案例…','Loading published case inputs…'))}</div>`;
      return;
    }
    const sources=publishedCases(catalog),selected=state.documentOrigin==='bundled'&&sameAsAuthor(doc,catalog),info=describeFarm(doc);
    if(tab==='study'&&result&&!state.study&&!state.studyError) {
      try{state.study=runStudySections(doc,catalog);}
      catch{state.studyError=t('无法对当前输入生成专项结果。基础核算仍可查看。','Component methods could not read the current inputs. Basic results remain available.');}
    }
    const panel=tab==='input'?inputPanel({state,t,action,lang,mutable,browser:true})
      :tab==='land'?'<div data-land-panel></div>'
      :tab==='study'?studyPreviewPanel(state,lang,t,action)
      :tab==='annual'?(annualPanel(doc,state.annual,lang,t)+
        (annualEligibility(doc)?'':herdAnnualPanel(doc,state.annualHerd,lang,t))+
        (productsEligibility(doc)?annualProductsPanel(doc,state.annualProducts,lang,t):'')+
        foodPanel(doc,state.annualFood,lang,t))
      :tab==='cases'?renderCaseCatalog(state,t,action):panels(state,lang,t,action)[tab]();
    const blocked=busy?'disabled':'';
    const scroll=[...root.querySelectorAll('.bd-scroll,.fd-table-nav')].map(el=>[el.scrollLeft,el.scrollTop]);
    root.innerHTML=`<div class="fd-workbench bd-workbench" data-browser-design>
    <div class="fd-title"><div><span class="fd-kicker">${t('农场设计','FARM DESIGN')} / ${t('独立网页试算','INDEPENDENT BROWSER PREVIEW')} ${WEB_PREVIEW_RELEASE}</span>
    <h1>FarmDESIGN</h1><p>${t('直接在浏览器进行部分核算和面积搜索；不运行原版。整体验收目标为','Partial accounting and area search in your browser, without the original program. Original reference:')} <b>${ORIGINAL_REFERENCE_RELEASE}</b>${t('。未验证完整等价。','. Full parity has not been verified.')}</p>
    <div class="fd-buttons"><a class="fd-file" href="./farmdesign-nutrients/index.html?lang=${encodeURIComponent(lang)}">${t('打开养分与土壤试算（4.21.7.0 结构）','Open nutrient and soil pilot (4.21.7.0 inputs)')} ↗</a><a class="fd-file" data-fd-feed-pilot href="./farmdesign-feed/index.html?lang=${encodeURIComponent(lang)}">${t('年度饲料核算','Annual feed calculation')} ↗</a></div></div>
    <div class="fd-engine"><i></i>${result?t('独立核算','Independent engine')+' v'+esc(result.engineVersion):t('输入已变更，需重新核算','Recalculation required')}</div></div>
    <div class="fd-toolbar"><label>${t('内置作者案例','Bundled author case')}<select id="fd-case" ${blocked}>
      ${selected?'':`<option value="" selected disabled>${esc(info.name)} · ${t('当前项目','Current project')}</option>`}
      ${sources.map(c=>`<option value="${c.farmId}" ${selected&&c.farmId===doc.farmId?'selected':''}>${c.farmId} · ${esc(c.tables.FRM[0].Name)}</option>`).join('')}</select></label>
      <span class="fd-case-meta">${readable(info.area)} ha · ${esc(info.currency||'—')}</span>
      <div class="fd-toolbar-actions">${action('calculate',t('核算','Calculate'),'primary',busy)}
       ${action('save',t('保存方案','Save plan'),'',!result||busy)}
       <label class="fd-file">${t('导入 JSON','Import JSON')}<input type="file" id="fd-import" accept=".json,application/json" ${blocked}></label>
       ${action('export-project',t('导出输入','Export inputs'),'',busy)}</div>
    </div>
    <nav class="fd-tabs" aria-label="FarmDESIGN">${tabs.map(([id,zh,en])=>`<button data-fd-tab="${id}" class="${id===tab?'active':''}" ${id===tab?'aria-current="page"':''} ${blocked}>${t(zh,en)}</button>`).join('')}</nav>
    ${state.storageError?`<p role="alert" class="fd-alert warning">${t('浏览器存储失败，请导出 JSON 后再离开。','Browser storage failed. Export your JSON before leaving.')}</p>`:''}
    ${error?`<p role="alert" class="fd-alert error">${esc(error)}</p>`:''}
    ${message?`<p role="status" class="fd-alert">${esc(message)}</p>`:''}
    ${panel}</div>`;
    if(tab==='annual'&&state.annual.run)showOperatingProfitLimit(root,doc,state.annual.run,t);
    if(tab==='annual'&&state.annualHerd.run)showRegularLabourLimit(root,doc,state.annualHerd.run,t);
    if(tab==='land')disposeLand=mountLandIntervals(root.querySelector('[data-land-panel]'),doc,t);
    root.querySelectorAll('.bd-scroll,.fd-table-nav').forEach((el,i)=>{
      const p=scroll[i];if(p){el.scrollLeft=p[0];el.scrollTop=p[1];}
    });
  }
  function exportProject(){
    if(state.document)dl(`farmdesign-${state.document.farmId}-inputs.json`,state.document);
  }
  function loadPublished(id){
    const next=publishedCases(state.catalog).find(c=>c.farmId===id);
    if(!next)return false;
    if((state.rawDraft!=null||!sameAsAuthor(state.document,state.catalog))&&!confirm(t(
      '载入作者案例将替换当前输入。确定继续吗？可先取消并导出当前项目。',
      'Loading the case replaces the active inputs. Continue? Cancel to export the current project first.'))) return false;
    useDocument(next,'overview','bundled');return true;
  }
  function compare(ids){
    if(ids.length>10)throw Error('LIMIT');
    const {options,report}=state.search;
    const checked=ids.map(i=>inspectCandidate(state.document,options,report.candidates[i]));
    state.compared=ids;state.inspected=checked;
  }
  function optimize(){
    if(!state.result)throw Error('OLD');
    const options=toOptions(state.settings,state.result);
    clearSearch();state.busy=true;
    state.progress=t('正在启动…','Starting…');
    const job=worker=new Worker(new URL('./browser-search.worker.js',import.meta.url),{type:'module'});
    job.onerror=e=>{if(worker===job)fail(Error(e.message||t('浏览器无法启动计算线程。','The browser worker could not start.')));};
    job.onmessage=({data})=>{
      if(closed||job!==worker)return;
      try{
        if(data.type==='progress'){
          state.progress=`${data.generation} / ${options.generations} · ${data.evaluations} ${t('次评估','evaluations')}`;
          const target=root.querySelector('#bd-progress');if(target)target.textContent=state.progress;
          return;
        }
        if(data.type!=='result')throw Error(data.message||'Unexpected search response');
        cancel();
        const {report}=data;
        if(!Array.isArray(report.candidates))throw Error('INVALID_RESULTS');
        state.search={options,report};
        const index=report.candidates.findIndex(c=>!c.isBaseline);
        compare(index>=0?[index]:[]);
        render();
        root.querySelector('#bd-frontier')?.scrollIntoView({block:'start'});
      }catch(e){clearSearch();fail(e);}
    };
    job.postMessage({document:state.document,options});
  }
  async function save(){
    if(!state.result)throw Error('OLD');
    state.busy=true;render();
    const record=await snapshot(state.document,state.result,state.search);
    if(closed)return;
    state.plans.unshift(record);state.busy=false;
    saveLocal();
    state.message=t('方案已加入列表。','Plan added to the list.');
  }
  function addRow(){
    const table=state.table,rows=state.document.tables[table]||[],columns=state.catalog.columns[table]||[];
    if(['FRM','ENV','ECN'].includes(table))throw Error(t('该表只允许一条记录。','This table allows only one record.'));
    const source=rows[state.row]||rows[0],pk=ID_FIELDS[table];
    const row=source?clone(source):Object.fromEntries(columns.map(c=>[c.name,c.type==='System.String'?'':c.type==='System.Boolean'?false:0]));
    row[pk]=Math.max(0,...rows.map(r=>r[pk]))+1;
    if('FrmID'in row)row.FrmID=state.document.farmId;
    if('Name'in row)row.Name=(source?.Name||table)+' (copy)';
    for(const [key,[other,id]]of Object.entries(REF)){
      if(key in row&&key!==pk&&!state.document.tables[other]?.some(r=>r[id]===row[key]))row[key]=state.document.tables[other]?.[0]?.[id]??0;
    }
    rows.push(row);state.document.tables[table]=rows;state.row=rows.length-1;dirty();
  }
  async function click(e){
    const el=e.target.closest('button,[data-bd-point]');
    if(!el||el.disabled)return;
    const d=el.dataset,key=d.fdAction;
    if(state.busy&&key!=='stop')return;
    state.error='';state.message='';
    if(d.studyJump){
      root.querySelector('#bd-study-'+CSS.escape(d.studyJump))?.scrollIntoView({block:'start'});return;
    }
    if(d.fdTab){
      state.tab=d.fdTab;
      if(d.fdTab==='cases'){render();root.querySelector('#fd-case-catalog-title')?.focus({preventScroll:true});return;}
    }
    else if(d.fdPublishedLoad){loadPublished(Number(d.fdPublishedLoad));}
    else if(d.fdPublishedExport){
      const original=publishedCases(state.catalog).find(c=>c.farmId===Number(d.fdPublishedExport));
      if(original)dl(`farmdesign-${original.farmId}-published-inputs.json`,original);
      return;
    }
    else if(d.fdTable){state.table=d.fdTable;state.row=0;}
    else if(d.fdReorder){
      const row=state.document.tables[state.table][state.row];
      row[d.fdReorder]=reorderModules(row[d.fdReorder],Number(d.index),Number(d.offset));dirty();
    }
    else if('bdRow'in d){state.table='RCR';state.row=Number(d.bdRow);state.tab='input';}
    else if('bdPoint'in d){
      const i=Number(d.bdPoint),ids=state.compared;
      compare(ids.includes(i)?ids.filter(k=>k!==i):[...ids,i]);
    }
    else if('bdApply'in d){
      const {options,report}=state.search;
      const checked=inspectCandidate(state.document,options,report.candidates[Number(d.bdApply)]);
      // Never discard an edited baseline just to inspect a sampled alternative.
      await save();
      if(closed)return;
      if(state.storageError)throw Error(t('无法保存原方案，本次未应用。请先导出记录。','Baseline storage failed. No design applied. Export the record first.'));
      useDocument(checked.document,'results','applied');
      state.message=t('已保存原方案并重新核算选中方案。','Baseline saved. Selected design recalculated.');
    }
    else if(d.bdRemove){state.settings[d.bdRemove].splice(Number(d.index),1);clearSearch();}
    else if('bdRestore'in d){
      state.busy=true;
      const doc=await importedDocument(state.plans[Number(d.bdRestore)]);
      if(closed)return;
      state.busy=false;useDocument(doc,'overview','restored');
    }
    else if('bdExport'in d){dl('farmdesign-record.json',state.plans[Number(d.bdExport)]);return;}
    else if('bdDelete'in d){
      if(!confirm(t('删除这个保存的方案？','Delete this saved plan?')))return;
      state.plans.splice(Number(d.bdDelete),1);saveLocal();
    }
    else if(key==='case-import-cancel'){state.caseImport=null;}
    else if(key==='case-import-apply'){
      if(state.caseImport){
        useDocument(state.caseImport.document,'overview','imported');
        state.message=t('已从本机 JSON 导入。','Imported from your local JSON file.');
      }
    }
    else if(key==='export-project'){exportProject();return;}
    else if(key==='show-codes'){state.showCodes=!state.showCodes;}
    else if(key==='apply-json'){
      useDocument(parseDocument(root.querySelector('#fd-json').value),'input','imported');
    }
    else if(key==='add-row'){addRow();}
    else if(key==='delete-row'){
      const next=clone(state.document);next.tables[state.table].splice(state.row,1);
      state.document=ensureDocument(next);state.row=0;dirty();
    }
    else if(key==='calculate'){calculate();state.tab='results';}
    else if(key==='results'||key==='setup'||key==='sources'){state.tab=key;}
    else if(key==='study-what-if'){
      if(!state.result||state.tab!=='study')return;
      state.studyHypothesis=runStudyHypothesis(state.document,state.catalog,state.studyChoices);
    }
    else if(key==='study-soil'||key==='study-feed'){
      if(!state.result||state.tab!=='study')return;
      const method=key.slice('study-'.length),revision=state.studyRevision;
      const output=await runOptionalStudy(state.document,method,state.documentOrigin);
      if(closed||state.studyRevision!==revision)return;
      state.studyOptional[method]=output;
    }
    else if(key==='study-export'){
      if(!state.result||state.tab!=='study')return;
      state.busy=true;render();
      const report=await exportStudyPreview(state.document,state.catalog,state.studyHypothesis?.assumptions||null,{
        soil:!!state.studyOptional?.soil,feed:!!state.studyOptional?.feed,origin:state.documentOrigin
      });
      if(closed)return;
      state.busy=false;render();
      dl('farmdesign-'+report.farmId+'-component-results.json',report);return;
    }
    else if(key==='annual-food-export'){
      const report=state.annualFood.run;
      if(state.tab==='annual'&&report)dl(report.inputSource==='synthetic-example'?'farmdesign-food-example.json':
        'farmdesign-'+report.result.farmId+'-household-food.json',report);
      return;
    }
    else if(key==='annual-products-export'){
      if(state.tab==='annual'&&state.annualProducts.run)dl('farmdesign-'+state.document.farmId+'-animal-products.json',state.annualProducts.run);
      return;
    }
    else if(key==='herd-annual-export'){
      if(state.tab==='annual'&&state.annualHerd.run)dl('farmdesign-'+state.document.farmId+'-herd-labour.json',state.annualHerd.run);
      return;
    }
    else if(key==='annual-export'){
      if(state.tab==='annual'&&state.annual.run)dl('farmdesign-'+state.document.farmId+'-annual-results.json',state.annual.run);
      return;
    }
    else if(key==='save'){await save();}
    else if(key==='export-csv'){
      const rows=[[t('指标代码','Key'),t('指标','Indicator'),t('数值','Value'),t('单位','Unit'),t('状态','Status'),t('核算依据','Basis'),t('引擎','Engine')]];
      for(const m of state.result.metrics)rows.push([m.key,names(m,lang),m.value,unitLabel(m.unit,lang),m.status,m.reason||m.source,state.result.engine+' v'+state.result.engineVersion]);
      download('farmdesign-browser-metrics.csv',csv(rows),'text/csv;charset=utf-8');return;
    }
    else if(key==='add-objective'||key==='add-constraint'){
      const isObj=key==='add-objective',list=state.settings[isObj?'objectives':'constraints'];
      const m=state.result.metrics.find(m=>searchMetric(m)&&!list.some(rule=>rule.key===m.key));
      if(!m)return;list.push(isObj?{key:m.key,direction:'max'}:{key:m.key,min:null,max:null});clearSearch();
    }
    else if(key==='quick'||key==='deep'){
      state.settings.population=key==='deep'?40:12;
      state.settings.generations=key==='deep'?40:5;
      state.expanded=true;clearSearch();
    }
    else if(key==='optimize'){optimize();}
    else if(key==='stop'){cancel();state.message=t('已停止搜索。','Search stopped.');}
    else return;
    render();
  }
  async function change(e){
    const el=e.target,d=el.dataset;
    if(state.busy||el.closest(annualForm))return;
    state.error='';state.message='';
    if(el.id==='fd-case'){
      const input=publishedCases(state.catalog).find(c=>c.farmId===Number(el.value));
      if(input)useDocument(input,'overview','bundled');
    }
    else if(el.id==='fd-row')state.row=Number(el.value);
    else if(el.id==='fd-import'||el.id==='fd-catalog-import'){
      const stageOnly=el.id==='fd-catalog-import';if(stageOnly)state.caseImport=null;
      const file=el.files[0];if(!file)return;
      if(!file.name.toLowerCase().endsWith('.json'))throw Error('JSON_ONLY');
      if(file.size>8*1024*1024)throw Error('SIZE');
      state.busy=true;
      let raw;
      try{raw=JSON.parse(await file.text());}catch{throw Error(t('文件不是有效的 JSON。','This file is not valid JSON.'));}
      const doc=await importedDocument(raw);if(closed)return;
      state.busy=false;
      if(stageOnly){
        state.caseImport={document:doc,fileName:file.name};state.tab='cases';
        render();root.querySelector('#fd-case-preview-title')?.focus();return;
      }
      useDocument(doc,'overview','imported');
    }
    else if(d.fdField||d.fdEncoded){
      const row=state.document.tables[state.table][state.row], key=d.fdField||d.fdEncoded;
      if(d.fdEncoded){
        row[key]=editEncoded(row[key],structuredKind(state.table,key,row[key]),Number(d.index),el.type==='checkbox'?el.checked:el.value===''?NaN:Number(el.value));
      }else{
        const meta=state.catalog.columns[state.table]?.find(c=>c.name===key);
        const value=el.type==='checkbox'?el.checked:el.type==='number'?numeric(el):Object.hasOwn(REF,key)?Number(el.value):el.value;
        if(el.validity?.badInput||(meta?.type==='System.Int32'&&value!==null&&!Number.isInteger(value)))throw Error('NUMERIC');
        row[key]=el.hasAttribute('data-fd-percent')&&value!==null?value/100:value;
      }
      dirty();
    }
    else if(d.studyChoice&&['eggs','firewood'].includes(d.studyChoice)){
      state.studyChoices||={eggs:'',firewood:''};
      state.studyChoices[d.studyChoice]=el.value;state.studyHypothesis=null;
      render();root.querySelector('#'+CSS.escape(el.id))?.focus({preventScroll:true});return;
    }
    else if(el.id==='bd-rotation'){
      state.settings.rotation=Number(el.value);
      for(const v of state.settings.variables)v.active=v.rotId===state.settings.rotation;
      clearSearch();
    }
    else if(d.bdList){
      const item=state.settings[d.bdList][Number(d.bdIndex)];
      item[d.bdField]=el.type==='checkbox'?el.checked:el.type==='number'?numeric(el):el.value;
      if(d.bdList==='constraints'&&d.bdField==='key'){item.min=null;item.max=null;}
      clearSearch();
    }
    else if(d.bdParam){
      state.settings[d.bdParam]=numeric(el);
      state.expanded=true;clearSearch();
    }
    else if(d.axis) {
      const other=d.axis==='x'?'y':'x', objectives=state.search.options.objectives;
      state.x ||= objectives[0].key;state.y ||= objectives[1].key;
      if(state[other]===el.value)state[other]=state[d.axis];
      state[d.axis]=el.value;
    }
    else if('bdCompare'in d){
      const i=Number(d.bdCompare),ids=state.compared;compare(el.checked?[...ids,i]:ids.filter(k=>k!==i));
    }
    else return;
    render();
  }
  async function annualSubmit(e){
    const form=e.target,view=ANNUAL_FORMS.find(v=>form.matches(v.form));
    if(!view)return;
    e.preventDefault();
    const {key}=view,trial=state[key];
    if(closed||state.busy||trial.pending||state.tab!=='annual')return;
    const doc=state.document;
    trial.draft=annualDraft(form);trial.run=null;trial.issue='';trial.pending=true;
    render();
    try{
      const report=await view.run(doc,view.declare(doc,trial.draft));
      if(!closed&&state[key]===trial&&state.document===doc)trial.run=report;
    }catch(error){
      if(!closed&&state[key]===trial)trial.issue=error.code||view.loadError||'annual-load';
    }finally{
      if(!closed&&state[key]===trial){
        trial.pending=false;
        if(state.tab==='annual'){
          render();root.querySelector(view.result)?.focus({preventScroll:true});
        }
      }
    }
  }
  function annualChange(e){
    const form=e.target.closest(annualForm);
    if(!form||state.busy)return;
    const view=ANNUAL_FORMS.find(v=>form.matches(v.form)),trial=state[view.key];
    if(trial.pending)return;
    view.refresh(form);
    trial.draft=annualDraft(form);
    const hadFeedback=trial.run||trial.issue;
    trial.issue='';trial.run=null;
    if(hadFeedback)root.querySelector(view.feedback).innerHTML=view.render(trial,state.document,lang,t);
  }
  root.addEventListener('click',e=>click(e).catch(fail),{signal});
  root.addEventListener('change',e=>{annualChange(e);change(e).catch(fail);},{signal});
  root.addEventListener('submit',e=>annualSubmit(e).catch(fail),{signal});
  root.addEventListener('input',e=>{if(e.target.id==='fd-json')state.rawDraft=e.target.value;annualChange(e);},{signal});
  root.addEventListener('toggle',e=>{if(e.target.matches('.bd-params')&&root.contains(e.target))state.expanded=e.target.open;},{signal,capture:true});
  async function startup(){
    if(!state.catalog){
      const response=await fetch('./data/farmdesign/author-cases-2019.json',{signal});
      if(!response.ok)throw Error(t('未读取到公开案例。','Published inputs unavailable.'));
      const catalog=await response.json();if(closed)return;
      const allowed=publishedCases(catalog);
      if(!allowed.length)throw Error(t('没有通过来源校验的内置案例。','No bundled case passed the source check.'));
      allowed.forEach(ensureDocument);
      state.catalog=catalog;
      let saved=null;
      try{saved=JSON.parse(localStorage.getItem(BROWSER_STORAGE)||'null');}catch{}
      if(Array.isArray(saved?.plans))state.plans=saved.plans.filter(p=>p&&typeof p.savedAt==='string');
      if(saved?.document){
        try{useDocument(saved.document,'overview','restored');}
        catch{
          clearStudy();state.document=clone(allowed[0]);state.documentOrigin='bundled';state.result=recalculate(state.document);
          state.settings=planSettings(state.document,state.result);
          state.error=t('未能读取上次的输入。当前显示公开案例。','Saved inputs could not be reopened. Showing a published case.');
        }
      }else useDocument(allowed[0],'overview','bundled');
    }
    render();
  }
  function close(){
    closed=true;cancel();controller.abort();
    for(const {key} of ANNUAL_FORMS)state[key].pending=false;
    if(state.document&&state.catalog)memory=state;
  }
  render();startup().catch(fail);
  return {root,close,exportProject};
}
