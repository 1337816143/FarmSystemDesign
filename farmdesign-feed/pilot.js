import {displayText,preferredLanguage,selectLanguage} from '../src/display-language.js';
import {TABLES,parseDocument,digest} from '../src/farmdesign/document.js';
import {describeAnnualFeedEnergy,evaluateAnnualFeedEnergy,evaluateAnnualFeedIntake} from '../src/farmdesign/annual-structure.js';
import {energyDeclaration,energyReady,energyRequired,renderEnergyPanel} from './energy-panel.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from '../src/farmdesign/annual-feed-intake.js';
import {feedDemo,mixedFeedDemo,manureSitesDemo} from './demo.mjs';
import {download} from '../src/utils.js';
import {calculateSelfSupply,renderSelfPanel,selfSupplyCsv} from './self-supply-panel.js';
import {siteConfirmationKeys,siteReady,calculateSites,renderSitesPanel} from './manure-sites-panel.js';

import {manureDryMatterDemo} from './manure-dry-matter-demo.mjs';
import {calculateDryMatter,dryMatterReady,renderDryMatterPanel} from './manure-dry-matter-panel.js';

import {storageReady,calculateStorage,renderStoragePanel} from './manure-storage-panel.js';

import {cropDigestateDemo} from './crop-digestate-demo.mjs';
import {digestateReady,calculateDigestate,renderDigestatePanel} from './crop-digestate-panel.js';

const root=document.querySelector('#feed-pilot');
const languages=['zh','en','both'];
let lang=preferredLanguage();
let current=null,loadedLabel='',confirmed=new Set(),emptyCrops=[],report=null,error='',epoch=0,busy=false;
let energyEpoch=0,energy=emptyEnergy();
let selfEpoch=0,selfSupply=emptySelf();
let sitesEpoch=0,sites=emptySites();
let dmEpoch=0,dm=emptyDM();
function emptyDM(){return {checked:new Set(),area:'',report:null,error:'',busy:false};}
let storageEpoch=0,storage=emptyStorage();
function emptyStorage(){return {checked:new Set(),report:null,error:'',busy:false};}
let digestateEpoch=0,digestate=emptyStorage();
function resetDigestate(){digestateEpoch++;digestate=emptyStorage();}
function resetStorage(){storageEpoch++;storage=emptyStorage();resetDigestate();}
function resetDM(){dmEpoch++;dm=emptyDM();resetStorage();}
function emptySites(){return {checked:new Set(),report:null,error:'',busy:false};}
function resetSites(){sitesEpoch++;sites=emptySites();resetDM();}
function sitesMarkup(){
 const panel=renderSitesPanel(sites,current,enabled(),{t,esc,n});
 const own=storage.report?renderDigestatePanel(digestate,current,{t,esc,n}):'';
 const next=dm.report?'<div id="fd-storage-section">'+renderStoragePanel(storage,current,{t,esc,n})+own+'</div>':'';
 return panel+(sites.report?'<div id="fd-dm-section">'+renderDryMatterPanel(dm,current,{t,esc,n})+next+'</div>':'');
}
function emptySelf(){return {checked:false,report:null,error:'',busy:false};}
function resetSelf(){selfEpoch++;selfSupply=emptySelf();}
function selfMarkup(){return renderSelfPanel(selfSupply,current,energy.report,{t,esc,n,periodLabel});}
function emptyEnergy(){return {scope:null,confirmed:new Set(),report:null,error:'',busy:false};}
const keys=Object.keys(TABLES),required=()=>['complete','units','periods',...emptyCrops.map(x=>'no-product-'+x.CrpID)];
const MAX_FILE=8*1024*1024;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(zh,en)=>esc(displayText(lang,zh,en));
const enabled=()=>!!current&&required().every(k=>confirmed.has(k));
const n=x=>Number.isFinite(x)?esc(new Intl.NumberFormat('en-US',{maximumFractionDigits:6}).format(x)):'—';
const tabs=()=>languages.map((mode,i)=>'<button class="feed-tab" type="button" data-lang="'+mode+'" aria-pressed="'+(mode===lang)+'">'+['中文','English','中英 / Both'][i]+'</button>').join('');
function invalidate(){epoch++;busy=false;report=null;error='';energyEpoch++;energy=emptyEnergy();resetSelf();resetSites();}
function reset(){invalidate();current=null;loadedLabel='';confirmed=new Set();emptyCrops=[];}
function intakeDeclaration(snapshot){
 return {schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
  tableCounts:Object.fromEntries(keys.map(k=>[k,snapshot.tables[k].length])),
  certifiedNoProductCropIds:emptyCrops.map(c=>c.CrpID)};
}
function refreshEnergyScope(){
 if(!enabled())return;
 try{
  const scope=describeAnnualFeedEnergy(current,intakeDeclaration(current));
  const blankCount=Object.values(scope.blankFeedSystems).reduce((sum,ids)=>sum+ids.length,0);
  if(blankCount>250)throw Object.assign(new Error(),{code:'energy-row-limit'});
  energy.scope=scope;
 }catch(e){energy.error=e.code||'invalid';}
}
function energyMarkup(){return renderEnergyPanel(energy,current,enabled(),{t,esc,n,periodLabel});}
function begin(doc,name) {
 if(doc.schema!=='FarmSystemDesign.FarmDESIGN.NativeTables'||doc.schemaVersion!==1||
   doc.provenance?.version!=='4.21.7.0'||doc.runtimeOptions?.networkMetrics!=='None'||
   Object.keys(doc.tables||{}).length!==keys.length||keys.some(k=>!Array.isArray(doc.tables[k])))
   throw Object.assign(new Error('unsupported'),{code:'version'});
 const positive=new Set(doc.tables.RCR.filter(r=>r.Area>0).map(r=>r.CrpID));
 const products=new Set(doc.tables.PRD.map(r=>r.CrpID));
 emptyCrops=doc.tables.CRP.filter(r=>positive.has(r.CrpID)&&!products.has(r.CrpID));
 if(emptyCrops.length>250)throw Object.assign(new Error('coverage'),{code:'row-limit'});
 current=doc;loadedLabel=name;
}
const err={
 size:['文件大于 8 MiB。','The file exceeds 8 MiB.'],
 file:['无法读取兼容 JSON 或输入结构有误。','Could not read a compatible JSON project.'],
 version:['需要含 24 张表的 4.21.7.0 结构，网络指标设置为 None。','Use a 4.21.7.0 structure with all 24 tables and Network Metrics set to None.'],
 'row-limit':['需逐条确认的无产品作物超过 250 条。','More than 250 no-product crop declarations are required.'],
 'unverified-intake-system':['本项仅支持已核对的 DMI 或 SV 输入。','This calculation only covers the supported DMI or SV input structures.'],
 'off-farm-or-unverified-location':['畜群存在场外活动或年度场内时数无法确认。','Off-farm activity or annual animal locations are unverified.'],
 'off-farm-or-unverified-periods':['畜群的 24 个时段不能确认均无场外活动。','Off-farm status could not be verified for all 24 entries.'],
 'unverified-location-hours':['年度场内记录与支持的时数口径不符。','Annual on-farm hours do not match the supported convention.'],
 'unverified-animal-full-self-supply':['尚不支持有分配或产出的畜产品自给方式。','Active animal-product full self-supply is outside scope.'],
 'complex-replacement':['多级或多来源替代畜群尚未核准。','Multi-level or multi-source herd replacement is outside scope.'],
 'replacement-tie':['替代畜群预测数恰为半头，原版舍入规则未核准。','A half-head replacement count uses an unverified rounding rule.'],
 invalid:['记录不完整、单位无效或超出已核对的年度范围；没有结果。','Inputs are missing, invalid or outside the checked annual scope; no result.']
};
const checkbox=(k,label)=>'<label><input type="checkbox" name="'+esc(k)+'"'+(confirmed.has(k)?' checked':'')+'> '+label+'</label>';
const periodLabel=p=>p==='GrazingPeriod'?t('放牧期','Grazing period'):t('非放牧期','Non-grazing period');
function results(value){
 if(!value)return '';
 const labels={EDM:t('采食量指标（EDM）','Intake indicator (EDM)'),STR:t('饲料结构指标（STR）','Feed structure indicator (STR)')};
 const fields=[
  ['available',t('供给（模型原单位）','Available (model units)')],
  ['required',t('需求（模型原单位）','Required (model units)')],
  ['deviationPercent',t('相对需求偏差（%）','Deviation from requirement (%)')]
 ];
 const cards=value.periods.flatMap(p=>['EDM','STR'].map(k=>{
  const row=p.indicators[k];
  return '<article data-feed-card="'+esc(p.period+'-'+k)+'"><h3>'+periodLabel(p.period)+' · '+labels[k]+'</h3><dl>'+
   fields.map(([field,label])=>'<div><dt>'+label+'</dt><dd data-feed-field="'+field+'">'+n(row[field])+'</dd></div>').join('')+'</dl></article>';
 })).join('');
 const statuses={within:t('符合所列上下限','Within stated bounds'),outside:t('超出所列上下限','Outside stated bounds'),unverified:t('未核对','Unverified')};
 const bounds=value.bounds.length?'<div class="feed-scroll"><table><thead><tr>'+
  [t('时期和指标','Period and indicator'),t('偏差（%）','Deviation (%)'),t('下限','Min'),t('上限','Max'),t('核对','Check')].map(x=>'<th scope="col">'+x+'</th>').join('')+
  '</tr></thead><tbody>'+value.bounds.map(b=>'<tr data-feed-bound="'+esc(b.indicator)+'"><th scope="row">'+periodLabel(b.object.split('.')[0])+' · '+labels[b.indicator]+'</th><td>'+n(b.value)+
    '</td><td>'+n(b.min)+'</td><td>'+n(b.max)+'</td><td>'+statuses[b.status]+'</td></tr>').join('')+
  '</tbody></table></div>':'<p>'+t('该项目未启用本项支持的原版偏差约束。','No source deviation bounds covered by this pilot are enabled.')+'</p>';
 return '<section data-feed-results><h2 id="fd-feed-results" tabindex="-1">'+t('放牧期与非放牧期：供给、需求和偏差','Supply, demand and deviation by period')+'</h2><div class="feed-grid">'+cards+
  '</div><h3>'+t('原项目中可核对的 EDM／STR 约束','Supported EDM / STR bounds from the source project')+'</h3>'+bounds+
  '<p class="feed-note">'+t('负偏差表示供给低于需求；结构指数可为负。未把供给列写成实际摄入的干物质。','A negative deviation means supply is below demand; the structure index can be negative. Available values are not measured dry matter intake.')+'</p>'+
  '<p class="feed-digest">'+t('输入与本次声明的 SHA‑256','SHA‑256 of input and these declarations')+': <code>'+esc(value.inputDigest)+'</code></p></section>';
}
function render() {
 document.documentElement.lang=lang==='en'?'en':'zh-CN';
 document.body.dataset.language=lang;
 document.title=displayText(lang,'FarmDESIGN 年度饲料核算','FarmDESIGN annual feed calculation');
 const source=loadedLabel?'<p class="feed-status" role="status">'+(Array.isArray(loadedLabel)?t(...loadedLabel):t('本地文件：','Local file: ')+' '+esc(loadedLabel))+'</p>':'';
 const count=current?'<details><summary>'+t('查看各表行数与输入单位','Review table counts and input units')+'</summary><p>'+
  keys.map(k=>esc(k)+' '+current.tables[k].length).join(' · ')+'</p><ul>'+
  [t('面积：公顷；活重：千克/头；放牧：365 天模拟年中的天数。','Area: ha; weight: kg/head; grazing: days per 365-day model year.'),
   t('作物产量：千克鲜重/公顷/年；作物用途量为干物质。自给模式用各用途权重；饲喂损耗为百分数。','Crop yield: kg fresh/ha/year; crop allocations are dry mass, or allocation weights in full self-supply. Feed loss is a percentage.'),
   t('畜产品饲喂量：千克鲜重/年；按干物率折算。非放牧期分配为 0–1 的比例。','Feed from animal products: kg fresh/year, adjusted for dry matter. Non-grazing allocation is a 0–1 fraction.'),
   t('采食系数沿用原项目字段；结构用原模型指标。','Intake factors and structure use the original input definitions.')].map(x=>'<li>'+x+'</li>').join('')+'</ul></details>':'';
 const form=current?'<form id="fd-feed-confirm" method="dialog"><fieldset><legend>'+t('核对当前文件','Confirm this file')+'</legend>'+
  checkbox('complete',t('24 张表覆盖同一农场和模拟年，空表已查过。','All 24 tables cover one farm and one model year, including checked empty tables.'))+
  checkbox('units',t('上列数字单位与文件一致。','I checked the units above against this file.'))+
  checkbox('periods',t('已核对放牧期天数，资料没有超出范围的场外活动。','I checked the grazing durations and confirmed that no off-farm periods apply.'))+
  emptyCrops.map(c=>checkbox('no-product-'+c.CrpID,t('已确认下列有面积的作物没有产品记录：','No product entry is expected for this crop with positive area:')+' '+esc(c.Name||c.CrpID))).join('')+
  '</fieldset><button id="fd-feed-calculate" type="submit"'+(!enabled()||busy?' disabled':'')+'>'+t('核算供给与需求','Calculate supply and demand')+'</button></form>':'';
 root.innerHTML='<nav aria-label="'+t('语言与返回','Language and return')+'">'+
  '<a id="fd-feed-return" href="../?fd=browser&amp;lang='+encodeURIComponent(lang)+'#farmdesign">'+t('返回 FarmDESIGN','Back to FarmDESIGN')+'</a>'+tabs()+'</nav><header><small>'+
  t('4.21.7.0 输入结构 · 浏览器独立核算','4.21.7.0 INPUT STRUCTURE · INDEPENDENT BROWSER CALCULATION')+
  '</small><h1>'+t('FarmDESIGN 年度饲料核算','FarmDESIGN annual feed calculation')+'</h1><p>'+
  t('核对放牧期和非放牧期的采食量与结构。确认饲料体系和各产品用途后，可核算能量、蛋白及饲料自给率。另可按畜群活动时数分配排泄物，核算处理前分给还田的干物质量。','Check intake and structure in both periods. Confirm the feed system and product uses to calculate energy, protein and feed self-supply. Use herd hours to allocate excreta and calculate dry matter assigned to soil before treatment.')+
  '</p><a href="../docs/FARMDESIGN_ANNUAL_FEED_INTAKE.md">'+t('方法、单位与原版对照','Methods, units and original comparison')+'</a></header>'+
  '<section><h2 id="fd-feed-file-heading" tabindex="-1">'+t('选择输入','Choose input')+'</h2>'+
  '<p>'+t('所选文件只在此页内处理，不上传，也不读取其他已保存项目。','The selected file stays in this page; no upload or other saved projects are accessed.')+'</p><div class="feed-actions">'+
  '<button type="button" class="feed-tab" data-feed-demo>'+t('载入虚构示例','Load fabricated example')+'</button>'+
  '<button type="button" class="feed-tab" data-self-demo>'+t('载入自产与外购混合示例','Load mixed-source example')+'</button>'+
  '<button type="button" class="feed-tab" data-site-demo>'+t('载入畜群场所示例','Load herd location example')+'</button>'+
  '<button type="button" class="feed-tab" data-dm-demo>'+t('载入粪肥干物质示例（2.25 公顷）','Load manure dry matter example (2.25 ha)')+'</button>'+
  '<button type="button" class="feed-tab" data-digestate-demo>'+t('载入作物发酵示例（2.25 公顷）','Load crop digester example (2.25 ha)')+'</button><label class="feed-file">'+
  t('选择 NativeTables v1 JSON','Choose NativeTables v1 JSON')+' <input id="fd-feed-import" type="file" accept=".json,application/json"></label></div>'+source+
  '<div id="fd-feed-errors" aria-live="polite">'+(error?'<p role="alert" data-feed-error>'+t(...(err[error]||err.invalid))+'</p>':'')+
  '</div>'+count+form+'</section><div id="fd-feed-output">'+results(report)+'</div><div id="fd-feed-energy-section">'+energyMarkup()+'</div><div id="fd-self-section">'+selfMarkup()+'</div>'+
  '<div id="fd-site-section">'+sitesMarkup()+'</div>';
}
function notifyError(code){error=Object.hasOwn(err,code)?code:'invalid';render();root.querySelector('#fd-feed-file-heading')?.focus();}
root.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 if(languages.includes(button.dataset.lang)){lang=button.dataset.lang;selectLanguage(lang,{link:true});render();root.querySelector('[data-lang="'+lang+'"]')?.focus({preventScroll:true});return;}
 if(button.hasAttribute('data-self-export')){
  const currentReport=selfSupply.report;
  if(currentReport&&currentReport.farmId===current?.farmId&&selfSupply.checked&&energy.report&&!selfSupply.busy)
   download('farmdesign-feed-self-supply.csv',selfSupplyCsv(currentReport),'text/csv;charset=utf-8');
  return;
 }
 if(button.hasAttribute('data-digestate-demo')){
  reset();try{
   begin(cropDigestateDemo(),['虚构作物发酵示例（2.25 公顷）','Fabricated crop digester example (2.25 ha)']);
   render();root.querySelector('#fd-feed-file-heading')?.focus();
  }catch(e){notifyError(e.code);}
  return;
 }
 if(button.hasAttribute('data-dm-demo')){
  reset();try{
   begin(manureDryMatterDemo(),['虚构粪肥示例（2.25 公顷）','Fabricated manure example (2.25 ha)']);
   render();root.querySelector('#fd-feed-file-heading')?.focus();
  }catch(e){notifyError(e.code);}
  return;
 }
 if(button.hasAttribute('data-site-demo')){
  reset();try{
   begin(manureSitesDemo(),['虚构畜群场所示例','Fabricated herd location example']);
   render();root.querySelector('#fd-feed-file-heading')?.focus();
  }catch(e){notifyError(e.code);}
  return;
 }
 if(button.hasAttribute('data-feed-demo')||button.hasAttribute('data-self-demo')){
  const mixed=button.hasAttribute('data-self-demo');
  reset();try{
   begin(mixed?mixedFeedDemo():feedDemo(),mixed?['虚构混合示例','Fabricated mixed-source example']:
    ['虚构示例','Fabricated example']);
   render();root.querySelector('#fd-feed-file-heading')?.focus();
  }
  catch(e){notifyError(e.code);}
 }
});
function clearDryMatter(){
 resetStorage();root.querySelector('#fd-storage-section')?.remove();
 dmEpoch++;dm.busy=false;dm.report=null;dm.error='';
 root.querySelector('#fd-dm-output').textContent='';
 root.querySelector('#fd-dm-calculate').disabled=!dryMatterReady(current,dm);
}
root.addEventListener('input',event=>{
 if(event.target.id==='fd-dm-area'&&sites.report){
  dm.area=event.target.value;
  clearDryMatter();
 }
});
root.addEventListener('change',async event=>{
 const input=event.target;
 if(input.id==='fd-feed-import'){
  const file=input.files?.[0];if(!file)return;
  reset();const token=epoch;render();
  try{
   if(file.size>MAX_FILE)throw Object.assign(new Error(),{code:'size'});
   if(!file.name.toLowerCase().endsWith('.json'))throw Object.assign(new Error(),{code:'file'});
   const text=await file.text();if(token!==epoch)return;
   let doc;try{doc=parseDocument(text);}catch{throw Object.assign(new Error(),{code:'file'});}
   begin(doc,file.name);render();root.querySelector('#fd-feed-file-heading')?.focus();
  }catch(e){if(token===epoch)notifyError(e.code);}
 }else if(input.type==='checkbox'&&input.form?.id==='fd-feed-confirm'&&required().includes(input.name)){
  if(input.checked)confirmed.add(input.name);else confirmed.delete(input.name);
  invalidate();root.querySelector('#fd-feed-output').textContent='';
  root.querySelector('#fd-feed-errors').textContent='';
  root.querySelector('#fd-feed-calculate').disabled=!enabled();
  refreshEnergyScope();
  root.querySelector('#fd-site-section').innerHTML=sitesMarkup();
  root.querySelector('#fd-feed-energy-section').innerHTML=energyMarkup();
  root.querySelector('#fd-self-section').innerHTML=selfMarkup();
 }else if(input.type==='checkbox'&&input.form?.id==='fd-feed-energy-confirm'&&energyRequired(energy.scope).includes(input.name)){
  if(input.checked)energy.confirmed.add(input.name);else energy.confirmed.delete(input.name);
  energyEpoch++;energy.busy=false;energy.report=null;energy.error='';resetSelf();
  root.querySelector('#fd-self-section').innerHTML=selfMarkup();
  root.querySelector('#fd-feed-energy-output').textContent='';
  root.querySelector('#fd-feed-energy-error').textContent='';
  root.querySelector('#fd-feed-energy-calculate').disabled=!energyReady(energy.scope,energy.confirmed);
 }else if(input.type==='checkbox'&&input.form?.id==='fd-site-confirm'&&enabled()&&siteConfirmationKeys(current).includes(input.name)){
  if(input.checked)sites.checked.add(input.name);else sites.checked.delete(input.name);
  sitesEpoch++;sites.busy=false;sites.report=null;sites.error='';resetDM();
  root.querySelector('#fd-dm-section')?.remove();
  root.querySelector('#fd-site-output').textContent='';
  root.querySelector('#fd-site-calculate').disabled=!siteReady(current,sites.checked);
 }else if(input.type==='checkbox'&&input.form?.id==='fd-digestate-confirm'&&storage.report){
  if(input.checked)digestate.checked.add(input.name);else digestate.checked.delete(input.name);
  digestateEpoch++;digestate.busy=false;digestate.report=null;digestate.error='';
  root.querySelector('#fd-digestate-output').textContent='';
  root.querySelector('#fd-digestate-calculate').disabled=!digestateReady(digestate);
 }else if(input.type==='checkbox'&&input.form?.id==='fd-storage-confirm'&&dm.report){
  resetDigestate();root.querySelector('#fd-digestate-section')?.remove();
  if(input.checked)storage.checked.add(input.name);else storage.checked.delete(input.name);
  storageEpoch++;storage.busy=false;storage.report=null;storage.error='';
  root.querySelector('#fd-storage-output').textContent='';
  root.querySelector('#fd-storage-calculate').disabled=!storageReady(storage);
 }else if(input.type==='checkbox'&&input.form?.id==='fd-dm-confirm'&&sites.report){
  if(input.checked)dm.checked.add(input.name);else dm.checked.delete(input.name);
  clearDryMatter();
 }else if(input.type==='checkbox'&&input.form?.id==='fd-self-confirm'&&input.name==='self-uses'&&energy.report){
  resetSelf();selfSupply.checked=input.checked;
  root.querySelector('#fd-self-output').textContent='';
  root.querySelector('#fd-self-calculate').disabled=!selfSupply.checked;
 }
});
root.addEventListener('submit',async event=>{
 if(event.target.id==='fd-digestate-confirm'){
  event.preventDefault();
  if(!enabled()||!sites.report||!dm.report||!storage.report||digestate.busy||!digestateReady(digestate))return;
  const token=++digestateEpoch,snapshot=current,intake=intakeDeclaration(snapshot),checked=new Set(sites.checked);
  digestate.busy=true;digestate.report=null;digestate.error='';render();
  try{
   const result=await calculateDigestate(snapshot,intake,checked,dm,storage,digestate);
   if(digestateEpoch!==token)return;
   digestate.busy=false;digestate.report=result;render();root.querySelector('#fd-digestate-results')?.focus();
  }catch(e){
   if(digestateEpoch===token){digestate.busy=false;digestate.error=e.code||'invalid';render();root.querySelector('#fd-digestate-heading')?.focus();}
  }
  return;
 }
 if(event.target.id==='fd-storage-confirm'){
  event.preventDefault();
  if(!enabled()||!sites.report||!dm.report||storage.busy||!storageReady(storage))return;
  const token=++storageEpoch,snapshot=current,intake=intakeDeclaration(snapshot),checked=new Set(sites.checked);
  resetDigestate();storage.busy=true;storage.report=null;storage.error='';render();
  try{
   const result=await calculateStorage(snapshot,intake,checked,dm,storage);
   if(storageEpoch!==token)return;
   storage.busy=false;storage.report=result;render();root.querySelector('#fd-storage-results')?.focus();
  }catch(e){
   if(storageEpoch===token){storage.busy=false;storage.error=e.code||'invalid';render();root.querySelector('#fd-storage-heading')?.focus();}
  }
  return;
 }
 if(event.target.id==='fd-dm-confirm'){
  event.preventDefault();
  if(!enabled()||!sites.report||dm.busy||!dryMatterReady(current,dm))return;
  const token=++dmEpoch,snapshot=current,intake=intakeDeclaration(snapshot),checked=new Set(sites.checked);
  resetStorage();dm.busy=true;dm.report=null;dm.error='';render();
  try{
   const result=await calculateDryMatter(snapshot,intake,checked,dm);
   if(dmEpoch!==token)return;
   dm.busy=false;dm.report=result;render();root.querySelector('#fd-dm-results')?.focus();
  }catch(e){
   if(dmEpoch===token){dm.busy=false;dm.error=e.code||'invalid';render();root.querySelector('#fd-dm-heading')?.focus();}
  }
  return;
 }
 if(event.target.id==='fd-site-confirm'){
  event.preventDefault();
  if(!enabled()||sites.busy||!siteReady(current,sites.checked))return;
  const token=++sitesEpoch,snapshot=current,intake=intakeDeclaration(snapshot),checked=new Set(sites.checked);
  resetDM();sites.busy=true;sites.report=null;sites.error='';render();
  try{
   const result=await calculateSites(snapshot,intake,checked);
   if(sitesEpoch!==token)return;
   sites.busy=false;sites.report=result;render();root.querySelector('#fd-site-results')?.focus();
  }catch(e){
   if(sitesEpoch===token){sites.busy=false;sites.error=e.code||'invalid';render();root.querySelector('#fd-site-heading')?.focus();}
  }
  return;
 }
 if(event.target.id==='fd-self-confirm'){
  event.preventDefault();
  if(!enabled()||selfSupply.busy||!selfSupply.checked||!energy.report||!energyReady(energy.scope,energy.confirmed))return;
  const token=++selfEpoch,snapshot=current,intake=intakeDeclaration(snapshot),contract=energyDeclaration(energy.scope,energy.confirmed);
  selfSupply.busy=true;selfSupply.report=null;selfSupply.error='';render();
  try{
   const result=await calculateSelfSupply(snapshot,intake,contract,selfSupply.checked);
   if(selfEpoch!==token)return;
   selfSupply.busy=false;selfSupply.report=result;render();root.querySelector('#fd-self-results')?.focus();
  }catch(e){
   if(selfEpoch===token){selfSupply.busy=false;selfSupply.error=e.code||'invalid';render();root.querySelector('#fd-self-heading')?.focus();}
  }
  return;
 }
 if(event.target.id==='fd-feed-energy-confirm'){
  event.preventDefault();if(!enabled()||energy.busy||!energyReady(energy.scope,energy.confirmed))return;
  const token=++energyEpoch,snapshot=current,intake=intakeDeclaration(snapshot),contract=energyDeclaration(energy.scope,energy.confirmed);
  energy.busy=true;energy.report=null;energy.error='';resetSelf();render();
  try{
   const out=evaluateAnnualFeedEnergy(snapshot,intake,contract);
   const inputDigest=await digest({document:snapshot,intake,energy:contract});
   if(energyEpoch!==token)return;
   energy.busy=false;energy.report={...out,inputDigest};render();root.querySelector('#fd-feed-energy-results')?.focus();
  }catch(e){
   if(energyEpoch===token){energy.busy=false;energy.error=e.code||'invalid';render();root.querySelector('#fd-feed-energy-heading')?.focus();}
  }
  return;
 }
 if(event.target.id!=='fd-feed-confirm')return;
 event.preventDefault();if(!enabled()||busy)return;
 const token=++epoch,snapshot=current;
 const contract=intakeDeclaration(snapshot);
 busy=true;report=null;error='';render();
 try{
  const out=evaluateAnnualFeedIntake(snapshot,contract);
  const inputDigest=await digest({document:snapshot,contract});
  if(epoch!==token)return;
  busy=false;report={...out,inputDigest};render();root.querySelector('#fd-feed-results')?.focus();
 }catch(e){if(epoch===token){busy=false;notifyError(e.code);}}
});
render();
