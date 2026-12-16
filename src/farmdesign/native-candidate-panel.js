/** Optional, isolated review inside Land limits. Never commits an edit, queues a search
 * or shares trial declarations with the main accounting page. */
import {download,esc} from '../utils.js';
import {digest,TABLES} from './document.js';
import {fieldPair} from './i18n.js';
import {inspectDecisionSpace,activeIndicators,requireDecision as check} from './native-decision-contract.js';
import {reviewSavedDecisions,decisionMeasurementUnit,countIndicatorRoles} from './native-candidate-review.js';
import {REGULAR_LABOUR_POINTER} from './annual-regular-constraint.js';
import {PROFIT_POINTER} from './annual-profit-constraint.js';
import {herdAnnualPanel,emptyHerdAnnual,refreshHerdAnnualForm,herdAnnualDeclaration,runHerdAnnualTrial} from './annual-herd-panel.js';
import {annualEligibility,annualPanel,emptyAnnual,refreshAnnualForm,annualDraft,annualDeclaration,runAnnualTrial} from './annual-structure-panel.js';
import {FEED_INTAKE_SCHEMA,FEED_INTAKE_UNITS} from './annual-feed-intake.js';
import {energyRequired,energyReady,energyDeclaration,renderEnergyPanel} from '../../farmdesign-feed/energy-panel.js';

const table=(titles,body)=>'<div class="fd-table-scroll bd-annual-result-table"><table><thead><tr>'+
  titles.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const details=(title,body)=>'<details class="bd-study-details"><summary>'+esc(title)+'</summary>'+body+'</details>';
const readings={
  'within':['区间内','Within'],'below':['低于下限','Below minimum'],'above':['高于上限','Above maximum'],
  'unverified':['未核对','Unchecked'],'unsupported-exact-mode':['精确值规则，只读','Exact mode, read-only'],
  'derived-herd-size':['后备畜群头数，只读','Derived herd size, read-only'],
  'objective-only':['仅目标','Objective only'],'unsupported-output':['未接入','Not connected'],
  'annual-labour-not-confirmed':['待核对用工','Confirm labour'],'annual-profit-not-confirmed':['待核对收支','Confirm finances'],
  'intake-not-confirmed':['待核对采食量','Confirm intake'],'energy-not-confirmed':['待核对能量与蛋白','Confirm energy and protein'],
  'ambiguous-boundary':['临界值待核对','Near boundary'],'undefined-measurement':['无法计算','Undefined'],
  'undefined-frequency':['轮作总面积为零','Zero rotation area']
};
const issues={
  'invalid-decision-value':['检查可调区间、单位及畜群头数。','Check bounds, units and integer headcounts.'],
  'replacement-tie':['后备头数恰好处于半头边界，取整规则尚未核定。','Rounding at half a replacement head is not verified.'],
  'replacement-link':['缺少后备畜群关系。','Missing replacement relationship.'],
  'different-price-basis':['数量单位必须与单价分母一致。','Quantity and unit-price bases must match.'],
  'no-cost-input':['请先核对币种和各笔费用的量价单位。','Confirm currency and the cost units before checking profit.'],
  'scope-too-large':['当前项目超过交互试算的规模上限。','The project exceeds this interactive review’s size limits.']
};
const read=(t,key)=>t(...(Object.hasOwn(readings,key)?readings[key]:readings.unverified));
const num=value=>Number.isFinite(value)?String(value):'—';

function variables(doc,space,t){
  const names=table=>new Map((doc.tables[table]||[]).map(r=>[r[table==='ROT'?'RotID':'CrpID'],r.Name]));
  const rotations=names('ROT'),crops=names('CRP');
  const body=space.rows.map(v=>{
    const item=doc.tables[v.table][v.position];
    const name=v.table==='RCR'?[rotations.get(item.RotID)||'#'+item.RotID,crops.get(item.CrpID)||'#'+item.CrpID].join(' · '):item.Name;
    const label=[t(...fieldPair(v.table,v.field)),name,v.table+' #'+v.objectId].filter(Boolean).join(' · ');
    const unit=v.unit==='relative-weight'?t('分配权重','Allocation weight'):v.unit==='fraction'?t('比例','Fraction'):decisionMeasurementUnit(v.unit);
    const control=v.blocked?esc(read(t,v.blocked)):'<input type="number" required data-fdr-value="'+v.id+
      '" aria-label="'+esc(label)+'" step="'+(v.unit==='head'?'1':'any')+'" min="'+v.minimum+'" max="'+v.maximum+
      '" value="'+v.original+'">';
    return '<tr><th scope="row"><label>'+esc(label)+'</label><br><small>DVR '+v.id+' · '+esc(unit)+'</small></th>'+
      '<td>'+num(v.original)+(v.original<v.minimum||v.original>v.maximum?'<br><b>'+t('超出范围','Outside')+'</b>':'')+'<br><small>'+num(v.minimum)+' – '+num(v.maximum)+'</small></td><td><div class="bd-annual-fields"><label>'+
      control+'</label></div></td></tr>';
  }).join('');
  return '<form data-fdr-input method="dialog" novalidate>'+table([t('可调变量','Decision'),t('原值及范围','Saved / range'),t('试算值','Trial')],body)+
    '<div class="fd-buttons"><button type="submit" class="primary" data-fdr-check>'+t('核对试算输入','Check trial inputs')+
    '</button><button type="button" data-fdr-reset>'+t('还原原值','Restore saved values')+'</button></div></form>';
}

function outcomeName(v,t){
  if(v.key===PROFIT_POINTER)return t('经营利润','Operating profit');
  if(v.key===REGULAR_LABOUR_POINTER)return t('常规用工余缺','Regular labour balance');
  if(v.entity==='SumArea'&&v.variable==='Area')
    return v.name==='Farm'?t('全场面积','Total area'):v.name+' · '+t('轮作面积','Rotation area');
  if(v.entity==='Area'&&v.variable==='Frequency')return v.name+' · '+t('作物组面积占比','Crop group share');
  if(v.entity==='sFeed'&&['GrazingPeriod.Deviation','NonGrazingPeriod.Deviation'].includes(v.name)){
    const period=v.name==='GrazingPeriod.Deviation'?t('放牧期','Grazing'):t('非放牧期','Non-grazing');
    const kind={EDM:['采食量偏差','Intake deviation'],STR:['结构偏差','Structure deviation'],
      TDN:['能量偏差','Energy deviation'],CP:['蛋白偏差','Protein deviation']};
    if(Object.hasOwn(kind,v.variable))return period+' · '+t(...kind[v.variable]);
  }
  if(v.entity==='sNPK'&&['N','P','K'].includes(v.variable)){
    if(v.name==='NutrientFlow.SoilLosses')return t('土壤养分损失','Soil losses')+' · '+v.variable;
    if(v.name==='NutrientFlow.Balance')return t('养分平衡','Nutrient balance')+' · '+v.variable;
  }
  if(v.key==='OrganicMatter:Organic matter balance:Balance')return t('有机质平衡','Organic matter balance');
  if(v.key==='EnergyFlow:EnergyProduction:TotalEnergyProduced')return t('能源总产量','Total energy produced');
  if(v.key==='GreenHouseGases:GreenHouseGases:TotalEmissionCO2eqPerHa')
    return t('每公顷温室气体排放量','Greenhouse gas emissions per ha');
  return v.name+' · '+v.variable;
}

function measurement(v,t){
  if(v.value===null)return '';
  const used=v.value,short=Number(used.toPrecision(6));
  const sameSide=Math.sign(short-v.minimum)===Math.sign(used-v.minimum)&&Math.sign(short-v.maximum)===Math.sign(used-v.maximum);
  const shown=Number.isFinite(short)&&sameSide&&short!==used?'≈ '+num(short):num(used);
  const unit=v.unit==='fraction'?t('比例','fraction'):v.unit;
  return '<span title="'+esc(num(used)+' '+v.unit)+'">'+shown+' '+esc(unit)+'</span><br>';
}

function outcomes(r,t){
  const c=r.counts;
  const body=r.rows.map(v=>{
    const role=[v.constraint?t('约束','Limit'):'',v.objective?(v.direction==='max'?t('最大化','Maximize'):t('最小化','Minimize')):''].filter(Boolean).join(' · ');
    const label=outcomeName(v,t);
    const range=v.constraint?num(v.minimum)+' – '+num(v.maximum):'—';
    const value=measurement(v,t);
    return '<tr data-fdr-output="'+v.id+'"><th scope="row" title="'+esc(v.key)+'">'+esc(label)+'<br><small>OUV '+v.id+' · '+esc(role)+'</small></th>'+
      '<td>'+range+'</td><td>'+value+'<strong>'+esc(read(t,v.reason||v.status))+'</strong></td></tr>';
  }).join('');
  return '<p data-fdr-report><b>'+t('本次调整 '+r.changedCount+' 项；已核对 '+c.checked+' / '+c.constraints+' 项约束。',
    r.changedCount+' edits. Checked '+c.checked+' / '+c.constraints+' limits.')+'</b> '+
    t('区间内 '+c.within+'，低于下限 '+c.below+'，高于上限 '+c.above+'，未核对 '+c.unverified+'。',
      c.within+' within, '+c.below+' below, '+c.above+' above, '+c.unverified+' unchecked.')+' '+
    (c.objectives?t(c.objectives+' 项目标中，'+c.dual+' 项同时设有约束。',c.dual+' of '+c.objectives+' objectives also have limits.'):'')+'</p>'+
    table([t('指标及用途','Indicator and role'),t('原定区间','Saved range'),t('核对结果','Result')],body)+
    '<div class="fd-buttons"><button data-fdr-report-download type="button">'+t('导出本次核对记录','Download review')+
    '</button>'+(r.changedCount?'<button data-fdr-copy type="button">'+t('导出试算输入副本','Download trial input copy')+'</button>':'')+'</div>';
}

function intakeForm(doc,t){
  const active=new Set(doc.tables.RCR.filter(r=>r.Area>0).map(r=>r.CrpID)),products=new Set(doc.tables.PRD.map(r=>r.CrpID));
  const missing=doc.tables.CRP.filter(r=>active.has(r.CrpID)&&!products.has(r.CrpID));
  if(missing.length>250)return {html:'<p>'+t(...issues['scope-too-large'])+'</p>'};
  const checkbox=(key,label)=>'<label class="bd-annual-check"><input required type="checkbox" name="'+key+'"><span>'+esc(label)+'</span></label>';
  const counts=Object.fromEntries(Object.keys(TABLES).map(k=>[k,doc.tables[k].length]));
  const html='<form method="dialog" data-fdr-intake><fieldset><legend>'+t('采食量与结构','Intake and structure')+'</legend>'+
    '<p>'+Object.entries(counts).map(([k,n])=>k+' '+n).join(' · ')+'</p>'+
    checkbox('coverage',t('已核对 24 张表（含空表），属于同一农场和同一模拟年。','All 24 tables, including empty ones, cover this farm and year.'))+
    checkbox('units',t('面积按公顷、活重按千克/头、作物年产量按鲜重千克/公顷。作物饲喂量按年干重千克或自给分配权重，畜产品按年鲜重千克。已核对干物率、损耗百分数、非放牧期比例及采食和结构系数。',
      'I checked ha, kg live weight/head, annual crop yield in fresh kg/ha, crop feed in dry kg/year or self-supply weights, animal feed in fresh kg/year, dry-matter and loss percentages, non-grazing fractions, intake and structure factors.'))+
    checkbox('periods',t('已核对 365 天模拟年的放牧天数，没有场外时段。','I checked the grazing days in the 365-day year and no off-farm periods apply.'))+
    missing.map(r=>checkbox('no-product-'+r.CrpID,t('确认无产品记录的作物：','Confirmed crop without a product entry: ')+(r.Name||r.CrpID))).join('')+
    '</fieldset><div class="fd-buttons"><button type="submit" data-fdr-intake-check>'+t('核对采食量与结构','Check intake and structure')+'</button></div></form><div data-fdr-energy></div>';
  return {html,declare:form=>{
    check(form.checkValidity()&&[...form.querySelectorAll('input')].every(el=>el.checked),'feed-coverage-unconfirmed');
    return {schema:FEED_INTAKE_SCHEMA,sourceComplete:true,periodsReviewed:true,units:FEED_INTAKE_UNITS,
      tableCounts:counts,certifiedNoProductCropIds:missing.map(c=>c.CrpID)};
  }};
}

function confirmationForms(doc,r,t){
  const keys=new Set(r.rows.filter(v=>v.constraint).map(v=>v.key));
  const eligible=!annualEligibility(doc),sections=[];
  const feed=r.rows.some(v=>v.constraint&&v.entity==='sFeed')&&doc.provenance?.version==='4.21.7.0'&&
    doc.runtimeOptions?.networkMetrics==='None'&&Object.keys(TABLES).every(k=>Array.isArray(doc.tables[k]));
  if(eligible&&keys.has(REGULAR_LABOUR_POINTER))sections.push(details(t('核对常规用工','Check regular labour'),
    herdAnnualPanel(doc,emptyHerdAnnual(),'en',t)));
  if(eligible&&keys.has(PROFIT_POINTER))sections.push(details(t('核对经营利润（须确认收支）','Check profit (financial confirmation required)'),
    annualPanel(doc,emptyAnnual(),'en',t)));
  const intake=feed?intakeForm(doc,t):null;
  if(intake)sections.push(details(t('核对饲料偏差','Check feed deviations'),intake.html));
  return {intake,html:sections.length?'<p>'+t('按本次试算输入逐项确认，修改试算值后须重新核对。','Confirm the trial data below. Edits clear these confirmations.')+'</p>'+sections.join(''):''};
}

export async function mountDecisionReview(root,doc,t,signal,selectedLand){
  const space=inspectDecisionSpace(doc);
  check(space.rows.length<=256&&activeIndicators(doc).length<=512&&(doc.tables.RCR?.length??0)<=2000,'scope-too-large');
  const inputDigest=await digest(doc);
  if(signal.aborted)return;
  root.innerHTML='<p>'+t('按项目声明的上下限试改面积、畜群或其他投入，仅生成独立副本。结果不改写原项目，不判断全场可行性，也不排序。',
    'Try declared changes to areas, herds or other inputs in a separate copy. The original is unchanged. No whole-farm feasibility verdict or ranking.')+'</p>'+
    (selectedLand&&space.rows.some(v=>!v.blocked&&v.pointer==='RotationCrop.Area')?
      '<div class="fd-buttons"><button type="button" data-fdr-use-land>'+t('复制上方所选面积组合','Copy the selected areas from above')+
        '</button></div><p>'+t('仅替换下表面积，保留其他试算值。更换上方组合后需重新复制。',
          'Only trial areas are replaced. Other edits are kept. Copy again to use a different combination.')+'</p>':'')+
    variables(doc,space,t)+'<p role="status" data-fdr-note></p><div data-fdr-forms></div><div data-fdr-results></div>'+
    '<footer><a href="./docs/FARMDESIGN_SAVED_DECISIONS.md" target="_blank" rel="noopener noreferrer">'+
    t('试算范围与核对方法','Scope and checks')+'</a></footer>';
  const find=s=>root.querySelector(s),note=find('[data-fdr-note]'),input=find('[data-fdr-input]'),
    forms=find('[data-fdr-forms]'),results=find('[data-fdr-results]');
  const live=id=>!signal.aborted&&id===revision;
  let revision=0,current=null,request=null,evidence={},inputs=null,scope=null;
  function clear(){
    revision++;note.textContent='';current=null;results.replaceChildren();setBusy(false);
  }
  function invalidate(){
    clear();request=null;inputs=null;scope=null;evidence={};forms.replaceChildren();
  }
  function values(){
    const changes=[];
    for(const v of space.rows){
      if(v.blocked)continue;
      const el=input.querySelector('[data-fdr-value="'+v.id+'"]');
      check(Number.isFinite(el.valueAsNumber)&&(el.valueAsNumber===v.original||el.checkValidity()),'invalid-decision-value');
      if(el.valueAsNumber!==v.original)changes.push({id:v.id,value:el.valueAsNumber,unit:v.unit});
    }
    return {inputDigest,farmId:doc.farmId,changes};
  }
  function fail(e){
    note.textContent=Object.hasOwn(issues,e?.code)?t(...issues[e.code]):
      t('本项未完成，请检查输入、声明及支持范围。','Check inputs, confirmations and the supported scope.');
  }
  async function run(form){
    if(form===input)invalidate();else withdraw(form);
    const id=revision;
    setBusy(true);
    note.textContent=t('核对中…','Checking…');
    try{
      if(form===input)request=values();
      check(request,'missing-trial');
      const next={...evidence};
      if(form!==input){
        const trial=inputs.doc;
        if(form.matches('[data-herd-annual-form]')){
          next.herdRun=await runHerdAnnualTrial(trial,herdAnnualDeclaration(trial,annualDraft(form)));
        }else if(form.matches('[data-annual-form]')){
          const declaration=annualDeclaration(trial,annualDraft(form));
          check(declaration.finance,'no-cost-input');
          next.profitRun=await runAnnualTrial(trial,declaration);
        }else if(form.matches('[data-fdr-intake]')){
          next.feed={sourceInputDigest:inputs.hash,intake:inputs.intake.declare(form)};
        }else if(form.id==='fd-feed-energy-confirm'){
          check(scope&&next.feed,'feed-coverage-unconfirmed');
          next.feed={...next.feed,energy:energyDeclaration(scope,new Set(new FormData(form).keys()))};
        }else return;
      }
      if(!live(id))return;
      const checked=await reviewSavedDecisions(doc,request,next);
      if(!live(id))return;
      const {document:trial,review:r}=checked;
      if(form===input){
        inputs={...confirmationForms(trial,r,t),doc:trial,hash:r.editedInputDigest,baseline:r.rows};
        forms.innerHTML=inputs.html;
        // These independent forms use the annual contracts for this copy only.
        const btn=find('[data-annual-run]');
        if(btn)btn.textContent=t('核对经营利润','Check operating profit');
      }else if(form.matches('[data-fdr-intake]')){
        const box=find('[data-fdr-energy]');
        box.replaceChildren();scope=null;
        if(r.rows.some(v=>v.reason==='energy-not-confirmed')){
          try{
            const {describeAnnualFeedEnergy}=await import('./annual-structure.js');
            if(!live(id))return;
            const mode=describeAnnualFeedEnergy(trial,next.feed.intake);
            check(energyRequired(mode).length<=252,'scope-too-large');
            box.innerHTML=renderEnergyPanel({scope:mode,confirmed:new Set(),report:null,busy:false,error:''},
              trial,true,{t,esc});
            const link=box.querySelector('a');
            if(link)link.setAttribute('href','./docs/FARMDESIGN_ANNUAL_FEED_ENERGY.md');
            for(const el of box.querySelectorAll('label'))el.classList.add('bd-annual-check');
            scope=mode;
          }catch{
            box.textContent=t('能量及蛋白未核对。','Energy and protein remain unchecked.');
          }
        }
      }
      evidence=next;current=checked;
      results.innerHTML=outcomes(r,t);
      note.textContent=t('已核对 '+r.counts.checked+' / '+r.counts.constraints+' 项约束。详见下表。',
        'Checked '+r.counts.checked+' / '+r.counts.constraints+' limits. See the table below.');
    }catch(e){if(live(id))fail(e);}
    finally{if(live(id))setBusy(false);}
  }
  function setBusy(busy){
    results.setAttribute('aria-busy',String(busy));
    for(const btn of results.querySelectorAll('button'))btn.disabled=busy;
  }
  // Keep only independent, previously checked branches for this same trial.
  // A failed new check or a withdrawn declaration must not hide land results
  // or restore the previous value of the failed branch.
  function withdraw(form){
    revision++;note.textContent='';
    let stale;
    if(form.matches('[data-herd-annual-form]')){
      delete evidence.herdRun;stale=['labour'];
    }else if(form.matches('[data-annual-form]')){
      delete evidence.profitRun;stale=['profit'];
    }else if(form.matches('[data-fdr-intake]')){
      delete evidence.feed;stale=['intake','energy'];scope=null;
      find('[data-fdr-energy]').replaceChildren();
    }else if(form.id==='fd-feed-energy-confirm'){
      if(evidence.feed)delete evidence.feed.energy;
      stale=['energy'];
    }
    const active=current?.review;
    if(active&&stale&&active.sources.some(s=>stale.includes(s.group))){
      const affected={'annual-labour-not-confirmed':'labour','annual-profit-not-confirmed':'profit',
        'intake-not-confirmed':'intake','energy-not-confirmed':'energy'};
      const rows=active.rows.map((r,i)=>{
        const saved=inputs.baseline[i];
        return stale.includes(r.group||affected[saved.reason])?saved:r;
      });
      const sources=active.sources.filter(s=>!stale.includes(s.group));
      const view={...active,sources,rows,counts:countIndicatorRoles(rows)};
      current={...current,review:view};
      results.innerHTML=outcomes(view,t);
    }
    setBusy(false);
  }
  function changed(event){
    event.stopPropagation();
    const form=event.target.form;
    if(!form)return;
    if(form===input){invalidate();return;}
    withdraw(form);
    if(form.matches('[data-herd-annual-form]'))refreshHerdAnnualForm(form);
    else if(form.matches('[data-annual-form]'))refreshAnnualForm(form);
    else if(form.id==='fd-feed-energy-confirm')
      form.querySelector('button').disabled=!energyReady(scope,new Set(new FormData(form).keys()));
  }
  for(const type of ['input','change'])root.addEventListener(type,changed,{signal});
  root.addEventListener('submit',event=>{
    event.stopPropagation();event.preventDefault();run(event.target);
  },{signal});
  root.addEventListener('click',event=>{
    event.stopPropagation();
    const btn=event.target.closest('button');if(!btn)return;
    if(btn.matches('[data-fdr-reset]')){input.reset();run(input);return;}
    if(btn.matches('[data-fdr-use-land]')){
      const trial=selectedLand();
      if(!trial){
        note.textContent=t('请先在上方完成试算并选择面积组合。','Run the land probe and select a combination first.');
        return;
      }
      // This is a one-time copy of an already checked point from the same mounted
      // project. Retain non-land edits, then revalidate the entire sparse request.
      for(const v of space.rows){
        if(v.blocked||v.pointer!=='RotationCrop.Area')continue;
        input.querySelector('[data-fdr-value="'+v.id+'"]').value=trial.tables.RCR[v.position].Area;
      }
      run(input);return;
    }
    if(!current)return;
    const name='farmdesign-'+doc.farmId;
    if(btn.matches('[data-fdr-copy]')&&current.review.changedCount)
      download(name+'-trial-input.json',JSON.stringify(current.document,null,2));
    if(btn.matches('[data-fdr-report-download]'))
      download(name+'-decision-review.json',JSON.stringify(current.review,null,2));
  },{signal});
  await run(input);
}
