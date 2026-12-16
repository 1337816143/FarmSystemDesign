import {displayText,preferredLanguage,selectLanguage} from '../src/display-language.js';
import {esc} from '../src/utils.js';
import {parseDocument} from '../src/farmdesign/document.js';
import {calculateComponent,specification,componentLabels} from './bridge.js';

import {input as demoInput,soilDemo,carbonSoilDemo} from './demo.mjs';

const root=document.querySelector('#nutrient-pilot');
const live=location.protocol==='https:'&&location.hostname==='1337816143.github.io'&&
 location.pathname.startsWith('/FarmSystemDesign/farmdesign-nutrients/');
const local=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]','::1'].includes(location.hostname);
if(!live&&!local){
 root.textContent='请从 FarmSystem Design 站点打开。 Open from the FarmSystem Design site.';
}else{
 const names=Object.keys(componentLabels),langs=['zh','en','both'];
 const separate=()=>Object.fromEntries(names.map(k=>[k,null]));
 let lang=preferredLanguage(),doc=null,seq=0,inputError='',origin='',
   claims=separate(),reports=separate();
 const t=(zh,en)=>esc(displayText(lang,zh,en));
 const tx=tuple=>t(...tuple);
 const messages={
  'loss-bedding':['需明确一个接收垫料和饲喂前损耗的粪肥池。可选择土壤收支示例。','One manure pool must receive bedding and feed losses. Try the soil budget example.'],
  'loss-count':['本项一次最多核对 250 条记录。','This section accepts up to 250 individual confirmations.'],
  'loss-profile':['请核对自动消化率和畜产品返饲方式。','Check the automatic digestibility basis and re-fed animal products.'],
  'loss-input':['请核对全年畜群、站点、肥料及限值的完整记录。','Check the annual herd, site, fertilizer and limit records.'],
  'carbon-input':['请核对同一农场的年度产品、养分购入、畜群与家庭记录。','Check the annual product, purchase, livestock and household records for the same farm.'],
  'gate-input':['核对单一家庭的全年记录、粪肥去向及限值；暂不支持分田块指定自产粪肥。','Check the annual ledger for one household, manure destinations and limits. Field-specific own-manure allocations are not supported.'],
  'gate-animals':['畜群场外活动、粪肥外运或产地分配方式超出范围。','Check off-farm activity, manure exports and manure site allocations.'],
  'gate-paths':['有额外台账、秸秆焚烧或薪材用途，无法核对全部外部流向。','Extra ledgers, residue burning or fuelwood prevent a complete boundary check.'],
  'transfer-area':['全场面积与作物轮作台账不一致。','Farm area does not match the rotation ledger.'],
  'transfer-DM':['有鲜重记录的畜产品缺少有效干物率。','An animal product with positive fresh mass lacks a valid dry matter percentage.'],
  'transfer-input':['需要完整的 24 张年表和有效的畜群、作物及产品分配记录。','A complete 24-table farm year and supported herd, crop and product allocations are required.'],
  'transfer-feed-shortage':['畜产品饲喂量超过可用自产量，未核定外购饲喂的分配方式。','Animal-product feed exceeds own production. Allocation of outside feed purchases is unresolved.'],
  'npk-input':['缺少有效的农场、环境或作物台账，或项目不符合本项要求。','The farm, environment or crop records are incomplete, invalid or outside scope.'],
  'npk-area':['全场面积与轮作台账不符，未计算各项流量。','No flows calculated: farm area differs from the rotation ledger.'],
  'pesticide-input':['同一年度的农药台账不完整或口径不符。','The pesticide ledger is incomplete or outside the annual scope.'],
  'pesticide-crop-links':['项目已关联逐作物农药记录，不能按全场 PST 台账核算这类数据。','Crop-level pesticide allocations are present; this whole-farm PST calculation does not apply.'],
  'bedding-row-limit':['此项最多逐条确认 250 个无产品或无分配记录。','This component supports at most 250 confirmations of non-product or unallocated records.'],
  'bedding-area':['填报面积与轮作台账不一致，未出数。','No result: confirmed farm area differs from the rotation ledger.'],
  'bedding-input':['作物产品台账不完整、口径不符或含无效记录，未出数。','No result: the crop-product ledger is incomplete, outside scope or has invalid records.'],
  version:['此页只接受声明为 4.21.7.0 结构的项目。','This draft accepts the declared 4.21.7.0 input structure only.'],
  'row-limit':['此试算最多逐条核对 250 项购入记录。','This pilot supports at most 250 purchase rows.'],
  confirmation:['请核对相应输入口径。','Confirm the input basis before running.'],
  area:['请填独立核准且大于零的全场面积。','Enter a separately verified positive farm area.'],
  scope:['不能核算此分项。','This component could not be evaluated.'],
  read:['未能读取这个 JSON 项目。','The selected JSON cannot be read as this project schema.'],
  size:['文件大于 8 MiB。','The file is larger than 8 MiB.']
 };
 const notice=(key)=>'<p role="alert" class="fd-alert warning" data-issue="'+esc(key)+'">'+tx(messages[key]||messages.scope)+'</p>';
 const title=mode=>mode==='soilLosses'?t('仅限种养结合、粪肥全部还田且无分田块施肥的农场。按全年和每公顷核对收支，残差不是实测流失量。','Mixed farms only. All own manure returns to soil and there are no field-specific allocations. Annual and per-hectare residuals are not measured losses.'):
  mode==='carbonSoil'?t('核算根茬和直接还田留存的碳、粪肥流向、挥发碳和土壤残差。按全场每年、每公顷每年列示元素碳。',
   'Review retained root and crop carbon, manure transfers, volatilized carbon and the soil residual in kilograms of C per farm and hectare each year.'):
  mode==='carbonGate'?t('按全年和每公顷列出碳元素的输入、输出和收支差额。适用于所有自产粪肥留场、无秸秆焚烧或薪材用途的种养结合农场。','Annual and per-hectare elemental carbon inputs, outputs and balance. Mixed farms with no manure exports, crop burning or fuelwood.'):
  mode==='farmGate'?t('按全场和每公顷核算年度收支。仅限有作物产品、畜群和畜产品记录的种养结合农场，不适用于纯种植农场。家庭消费的氮、磷、钾按全量离场计算，不核算碳。','Annual balances per farm and per hectare require crop, livestock and animal-product records. Crop-only farms are outside scope. All household food N, P and K leave after use. Carbon is not included.'):
  mode==='animalFlows'?t('按产品区分饲喂、家庭自用、外购与可外供量，核算畜群摄入及排出的氮、磷、钾。','Separate feed, home use, purchases and surpluses by product. Track N, P and K intake and excretion.'):
  mode==='directNpk'?t('分别核算沉降、固氮、侵蚀、作物吸收与直接还土。','Separate deposition, fixation, erosion, crop uptake and direct returns to soil.'):
  mode==='pesticides'?t('按已声明的单位列出购入量和有效成分；不计算施药剂量。','Reports product and active-ingredient purchases using declared units; does not calculate field doses.'):
  mode==='products'?t('调入、调出、饲喂和家庭分配分开。','Shows input, output, feeding and household allocations separately.'):
  mode==='bedding'?t('作物分配的垫料与畜群全年需求比较；饲喂损耗另列。','Compare crop bedding supply with annual herd requirements. Feed losses are shown separately.'):
  mode==='imports'?t('购入不是逐田块施用。','Purchases are not field application.'):
  t('只列独立路径，不合计排放。','Individual paths only, without a combined emissions value.');
 function form(kind){
  const spec=doc?specification(kind,doc):null,status=reports[kind];
  function control(f){
   const current=claims[kind]?.[f.key]||'';
   if(f.options)return '<label class="np-number">'+tx(f.label)+'<select name="'+esc(f.key)+'">'+
     '<option value="">'+t('未核定','Unconfirmed')+'</option>'+f.options.map(([v,zh,en])=>'<option value="'+
       esc(v)+'"'+(current===v?' selected':'')+'>'+t(zh,en)+'</option>').join('')+'</select></label>';
   if(f.text)return '<label class="np-number">'+tx(f.label)+'<input type="text" autocomplete="off" maxlength="100" name="'+
     esc(f.key)+'" value="'+esc(current)+'"></label>';
   if(f.number)return '<label class="np-number">'+tx(f.label)+(f.required?'':' '+t('（可选）','(optional)'))+
     '<input type="number" step="any" min="0" name="'+esc(f.key)+'" value="'+esc(current)+'"'+(f.required?' required':'')+'></label>';
   return '<label><input type="checkbox" name="'+esc(f.key)+'" value="confirmed"'+(current==='confirmed'?' checked':'')+
     (f.required?' required':'')+'><span>'+tx(f.label)+'</span></label>';
  }
  return '<section class="fd-panel" tabindex="-1" id="np-'+kind+'" data-section="'+kind+'"><h2>'+tx(componentLabels[kind])+'</h2><p>'+title(kind)+'</p>'+
   (!spec?'<p>'+t('请选择项目或虚构示例。','Choose a project or the fabricated example.')+'</p>':spec.blocked?notice(spec.blocked):
    '<form class="np-form" method="dialog" data-component="'+kind+'"><fieldset><legend>'+t('核对输入口径','Confirm the input basis')+
    '</legend>'+spec.fields.map(control).join('')+'</fieldset><button type="submit" class="np-action">'+
    t('核算这一部分','Calculate this section')+'</button></form>')+
   (kind==='bedding'?'<a class="np-method-link" href="../docs/FARMDESIGN_BEDDING_USE.md">'+t('垫料供需公式与单位','Bedding calculation and units')+'</a>':'')+
   (kind==='soilLosses'?'<a class="np-method-link" href="../docs/FARMDESIGN_SOIL_LOSSES.md">'+t('土壤收支公式、边界与核对结果','Soil formulas, scope and checks')+'</a>':'')+
   (kind==='carbonGate'?'<a class="np-method-link" href="../docs/FARMDESIGN_CARBON_GATE.md">'+t('年度碳收支公式与适用范围','Annual carbon formulas and scope')+'</a>':'')+
   (kind==='carbonSoil'?'<a class="np-method-link" href="../docs/FARMDESIGN_CARBON_SOIL_TRANSFERS.md">'+t('作物、粪肥与土壤碳流向的公式和范围','Crop, manure and soil carbon formulas and scope')+'</a>':'')+
   (kind==='farmGate'?'<a class="np-method-link" href="../docs/FARMDESIGN_FARM_GATE_NPK.md">'+t('收支边界、公式与适用条件','Accounting boundary, formulas and scope')+'</a>':'')+
   (kind==='animalFlows'?'<a class="np-method-link" href="../docs/FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md">'+t('查看畜产品分配与养分换算','Animal product allocations and nutrient conversion')+'</a>':'')+
   (kind==='directNpk'?'<a href="../docs/FARMDESIGN_DIRECT_NPK_COMPONENTS.md">'+t('查看分项公式、单位和对照结果','Formulas, units and reference checks')+'</a>':'')+
   (kind==='pesticides'?'<a href="../docs/FARMDESIGN_PESTICIDE_LEDGER.md">'+t('查看原版核对范围与价格限制','Original comparison and price bounds')+'</a>':'')+
   '<div class="np-results" data-results="'+kind+'" aria-live="polite">'+
    (status?.report?result(status.report,kind):status?.error?notice(status.error):'')+'</div></section>';
 }
 function render(focus){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  document.body.dataset.language=lang;
  document.title=displayText(lang,'FarmDESIGN 养分与土壤','FarmDESIGN nutrients and soil');
  const href='../?fd=browser&amp;lang='+encodeURIComponent(lang)+'#farmdesign';
  root.innerHTML='<div class="np-top"><a id="np-return" href="'+href+'">'+t('← 返回 FarmDESIGN','← Back to FarmDESIGN')+'</a>'+
   '<nav class="np-languages" aria-label="'+t('语言','Language')+'">'+langs.map((v,i)=>'<button type="button" data-lang="'+v+'" aria-pressed="'+
    (v===lang)+'">'+['中文','English','中英 / Both'][i]+'</button>').join('')+'</nav></div>'+
   '<header class="np-header"><div><span class="np-kicker">'+t('独立试算 · 4.21.7.0 输入结构','INDEPENDENT PILOT · 4.21.7.0 INPUT STRUCTURE')+
   '</span><h1>'+t('FarmDESIGN 养分与土壤','FarmDESIGN nutrients and soil')+'</h1><p>'+
   t('按年度核算肥料及农药购入、土壤有机质、作物和畜产品流向，并在限定条件下核对全场氮磷钾收支。不运行原程序，不接入面积优化。',
    'Review annual fertilizer and pesticide purchases, soil organic matter, crop and animal products, and scoped farm N/P/K balances. No original program or area search.')+
   '</p><a class="np-method-link" href="../docs/FARMDESIGN_NUTRIENT_PILOT.md">'+t('方法、单位与适用范围','Methods, units and supported scope')+'</a></div></header>'+
   '<section class="fd-panel" aria-labelledby="np-import-heading"><h2 id="np-import-heading" tabindex="-1">'+t('选择项目','Select a project')+'</h2><p>'+
   t('只读取你选择的 NativeTables v1 JSON，不读取已保存的项目，也不上传。','Reads only the selected NativeTables v1 JSON. No access to saved projects or uploads.')+
   '</p><div class="np-actions"><label class="fd-file">'+t('选择 JSON','Choose JSON')+'<input id="np-project" type="file" accept=".json,application/json"></label>'+
   '<button type="button" id="np-demo" class="np-secondary">'+t('打开虚构示例','Load fabricated example')+'</button>'+
   '<button type="button" id="np-loss-demo" class="np-secondary">'+t('土壤收支示例（虚构，2.5 ha）','Soil budget example (fabricated, 2.5 ha)')+'</button>'+
   '<button type="button" id="np-carbon-soil-demo" class="np-secondary">'+t('土壤碳流向示例（虚构，2.25 ha）','Soil carbon example (fabricated, 2.25 ha)')+'</button></div>'+
   (doc?'<p class="np-note" data-imported data-origin="'+origin+'">'+(origin==='loss-demo'?t('土壤收支虚构示例，2.5 ha。','Fabricated soil budget example, 2.5 ha.'):origin==='carbon-soil-demo'?
     t('土壤碳流向虚构示例，2.25 ha。','Fabricated soil carbon example, 2.25 ha.'):origin==='demo'?t('虚构示例。','Fabricated example.'):
     t('本地导入：','Local import: ')+' '+esc(doc.tables.FRM[0].Name||doc.farmId))+'</p>':'')+(inputError?notice(inputError):'')+
   (doc?'<nav class="np-mininav" aria-label="'+t('核算项目','Calculation sections')+'">'+
    names.map(k=>'<a href="#np-'+k+'">'+tx(componentLabels[k])+'</a>').join('')+'</nav>':'')+
   '</section><div class="np-cards">'+names.map(form).join('')+'</div>';
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 }
 function gateView(r,kind){
  const soil=kind==='soilLosses',carbon=kind==='carbonGate',carbonSoil=kind==='carbonSoil';
  const prefix=soil?'loss':carbon?'carbon':carbonSoil?'carbonsoil':'gate';
  const number=v=>esc(v.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:10}));
  const metric=c=>c.state==='finite'?'<span class="np-numeric">'+number(c.value)+'</span><small>'+esc(c.unit)+'</small>':
   '<span class="np-missing">'+tx(c.reason)+'</span>';
  const flag={below:['低于下限','Below minimum'],above:['超过上限','Above maximum'],within:['区间内','Within range'],
   unavailable:['未核定','Unavailable']};
  function componentView(list){
   const display=(side,c)=>'<div><span>'+tx(side)+(lang==='en'?': ':'：')+tx(c.label)+'</span><span class="np-eff-mass">'+number(c.value)+' '+esc(c.unit)+'</span></div>';
   return '<details class="np-eff"><summary>'+t('各环节养分利用率','Nutrient use efficiency')+'</summary>'+
    '<p>'+t('年输出 ÷ 年输入 × 100%','Annual output / annual input × 100%')+'</p>'+
    list.map(({key,label,ratio,input,output})=>{
     const available=ratio.state==='finite';
     const result=available?'<output>'+number(ratio.value)+'%</output>':'';
     const amounts=input.state==='finite'&&output.state==='finite'?
      display(['输出','Output'],output)+display(['输入','Input'],input):'';
     return '<section data-efficiency="'+esc(key)+'" data-result="'+ratio.state+'"><h5>'+tx(label)+result+'</h5>'+
      amounts+(available?'':'<p>'+tx(ratio.reason)+'</p>')+'</section>';
    }).join('')+'</details>';
  }
  const groups=r.groups.map(({element:e,name,traces,ratio,bounds:b,efficiencies,totalLosses})=>{
   const rows=r.rows.filter(x=>x.group===e);
   const item=(x,i)=>'<tr data-row="'+esc(x.id)+'"'+(i===0?' class="np-gate-total"':'')+'><th scope="row">'+tx(x.label)+'</th>'+
    x.cells.map(c=>'<td data-state="'+c.state+'">'+metric(c)+'</td>').join('')+'</tr>';
   const bound=b?'<div class="np-gate-bound" data-'+prefix+'-bound="'+esc(e)+'" data-status="'+b.status+'"><strong>'+
    t('设定范围','Saved range')+'</strong> '+number(b.minimum)+' – '+number(b.maximum)+' '+esc(b.unit)+
    '<span>'+tx(flag[b.status])+'</span></div>':'';
   const sources='<details class="np-gate-sources"><summary>'+t('查看收支构成','View components')+'</summary>'+
    traces.map(g=>'<h5>'+tx(g.label)+'</h5><dl>'+g.items.map(c=>'<div><dt>'+tx(c.label)+'</dt><dd>'+metric(c)+'</dd></div>').join('')+'</dl>').join('')+'</details>';
   return '<section class="np-gate-card np-transfer" data-'+prefix+'-element="'+esc(e)+'"><h4>'+tx(name)+'</h4>'+
    '<table><thead><tr><th scope="col">'+t('项目','Item')+'</th>'+rows[0].cells.map(c=>'<th scope="col">'+tx(c.label)+'</th>').join('')+
    '</tr></thead><tbody>'+((soil||carbon||carbonSoil)?rows:[rows[3],rows[1],rows[2],rows[0]]).map(item).join('')+'</tbody></table>'+
    ((soil||carbonSoil)?'':'<div class="np-gate-ratio" data-row="'+prefix+'-efficiency-'+esc(e)+'">'+tx(ratio.label)+'<span data-state="'+ratio.state+'">'+metric(ratio)+'</span></div>')+
    (!totalLosses?'':'<div class="np-gate-ratio np-loss-total" data-row="loss-total-'+esc(e)+'"><strong>'+t('残差与挥发净项合计','Residual plus net volatilization')+'</strong>'+
     totalLosses.map(c=>'<div data-state="'+c.state+'">'+tx(c.label)+' '+metric(c)+'</div>').join('')+'</div>')+
    bound+(soil?componentView(efficiencies):'')+sources+'</section>';
  });
  const cycleMetric=c=>'<span class="np-cycle-value" data-state="'+c.state+'"'+
   (c.state==='finite'?' data-value="'+esc(c.value)+'"':'')+'>'+metric(c)+'</span>';
  const cycling=carbonSoil?'<section class="np-carbon-cycle" aria-labelledby="np-cycling-title">'+
   '<h4 id="np-cycling-title">'+t('生产环节碳比例与土壤固持','Production carbon ratios and soil immobilization')+'</h4>'+
   '<div class="np-cycle-grid">'+r.cycling.ratios.map(({id,label,result,parts})=>
    '<section class="np-cycle-card" data-carbon-cycle="'+esc(id)+'"><h5>'+tx(label)+'</h5>'+cycleMetric(result)+
    (result.state==='finite'?'<ul>'+parts.map(x=>'<li>'+tx(x.label)+cycleMetric(x)+'</li>').join('')+'</ul>':'')+'</section>').join('')+
   '</div><section class="np-cycle-card np-cycle-soil" data-carbon-cycle="Immobilization"><h5>'+
   t('土壤碳固持核算项','Soil carbon immobilization term')+'</h5><div class="np-cycle-bases">'+
   r.cycling.immobilization.map(c=>'<div><span>'+tx(c.label)+'</span>'+cycleMetric(c)+'</div>').join('')+'</div><p>'+
   t('原版模型的有正负号核算值。','Signed value from the original model accounting convention.')+'</p></section></section>':'';
  return '<h3 tabindex="-1" id="nutrient-result-'+kind+'">'+tx(r.method)+'</h3><div class="np-gate-cards">'+groups.join('')+
   '</div>'+cycling+'<ul class="np-callout">'+r.notes.map(n=>'<li>'+tx(n)+'</li>').join('')+'</ul>';
 }
 function result(r,kind){
  if(kind==='farmGate'||kind==='soilLosses'||kind==='carbonGate'||kind==='carbonSoil')return gateView(r,kind);
  if(kind==='animalFlows'){
   const groups=[...new Set(r.rows.map(row=>row.group))];
   return '<h3 tabindex="-1" id="nutrient-result-animalFlows">'+tx(r.method)+'</h3><div class="np-transfer-grid">'+groups.map(group=>{
    const items=r.rows.filter(row=>row.group===group);
    const labels=items[0].groupLabel;
    const note=items.some(row=>row.cells.some(cell=>cell.state!=='finite'));
    return '<details class="np-transfer"'+(note||group==='AnimalsToManure'||group==='FeedToAnimals'?' open':'')+'><summary>'+tx(labels)+
     (note?' · '+t('部分待核','Partial'):'')+'</summary><table><thead><tr><th scope="col">'+t('成分','Component')+'</th>'+
     items[0].cells.map(x=>'<th scope="col">'+tx(x.label)+'</th>').join('')+'</tr></thead><tbody>'+
     items.map(row=>'<tr data-row="'+esc(row.id)+'"><th scope="row">'+tx(row.elementLabel)+'</th>'+
     row.cells.map(c=>'<td data-state="'+c.state+'">'+(c.state==='finite'?'<span class="np-numeric">'+
      esc(c.value.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:10}))+'</span><small>'+esc(c.unit)+'</small>':
      '<span class="np-missing">'+tx(c.reason)+'</span>')+'</td>').join('')+'</tr>').join('')+
      '</tbody></table></details>';
   }).join('')+'</div><ul class="np-callout">'+r.notes.map(n=>'<li>'+tx(n)+'</li>').join('')+'</ul>';
  }
  return '<h3 tabindex="-1" id="nutrient-result-'+kind+'">'+tx(r.method)+'</h3><ul class="np-rows">'+r.rows.map(row=>'<li class="np-row" data-row="'+esc(row.id)+'">'+
   '<h4>'+tx(row.label)+'</h4><div class="np-values">'+row.cells.map(c=>'<div data-state="'+c.state+'"><small>'+tx(c.label)+'</small>'+
    (c.state==='finite'?'<span class="np-numeric">'+esc(c.value.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:10}))+' '+esc(c.unit)+'</span>':
    '<span class="np-missing">'+t('未核定','Unavailable')+'</span><small>'+tx(c.reason)+'</small>')+'</div>').join('')+'</div></li>').join('')+
   '</ul><ul class="np-callout">'+r.notes.map(n=>'<li>'+tx(n)+'</li>').join('')+'</ul>';
 }
 function reset(){
  doc=null;origin='';inputError='';claims=separate();reports=separate();
 }
 root.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const l=button.dataset.lang;
  if(langs.includes(l)){lang=l;selectLanguage(lang,{link:true});render('[data-lang="'+l+'"]');return;}
  if(button.id==='np-loss-demo'){++seq;reset();doc=soilDemo();origin='loss-demo';render('#np-import-heading');}
  if(button.id==='np-carbon-soil-demo'){++seq;reset();doc=carbonSoilDemo();origin='carbon-soil-demo';render('#np-import-heading');}
  if(button.id==='np-demo'){++seq;reset();doc=demoInput();origin='demo';render('#np-import-heading');}
 });
 function edit(el){
  const kind=el.closest('[data-component]')?.dataset.component;
  if(!names.includes(kind)||!el.name)return;
  claims[kind]||=Object.create(null);
  claims[kind][el.name]=el.type==='checkbox'?(el.checked?'confirmed':''):el.value;
  reports[kind]=null;root.querySelector('[data-results="'+kind+'"]').replaceChildren();
 }
 root.addEventListener('input',e=>edit(e.target));
 root.addEventListener('change',async e=>{
  const el=e.target;
  if(el.id!=='np-project'){edit(el);return;}
  if(!el.files?.length)return;
  const ticket=++seq,file=el.files[0];reset();render();
  try{
   if(file.size>8*1024**2)throw Error('size');
   const parsed=parseDocument(await file.text());
   if(ticket===seq){doc=parsed;origin='import';}
  }catch(error){if(ticket===seq)inputError=error.message==='size'?'size':'read';}
  if(ticket===seq)render('#np-import-heading');
 });
 root.addEventListener('submit',e=>{
  const kind=e.target.dataset.component;
  if(!names.includes(kind))return;
  e.preventDefault();
  const output=root.querySelector('[data-results="'+kind+'"]');
  claims[kind]=Object.fromEntries(new FormData(e.target));
  try{
   const report=calculateComponent(kind,doc,claims[kind]);reports[kind]={report};
   output.innerHTML=result(report,kind);output.querySelector('h3')?.focus();
  }catch(error){reports[kind]={error:error.code||'scope'};output.innerHTML=notice(reports[kind].error);}
 });
 render();
}
