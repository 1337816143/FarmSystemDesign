import {cropDiversity} from './crop-diversity.js';
import {esc,download} from '../utils.js';
import {exploreLandIntervals,applyLandProbe} from './land-interval-probe.js';

const explanations={
  'no-declared-area-variables':['此项目没有声明可调的作物面积。','No adjustable crop areas are declared in this case.'],
  'no-declared-area-limits':['此项目没有启用土地约束。','No active land limits are declared.'],
  'unsupported-exact-mode':['暂不支持指定精确值的面积规则。','Exact-value area rules are not supported.'],
  'unknown-land-limit':['土地约束不能唯一对应到地块或作物组，请核对原始设置。','Check land pointers, crop groups and denominators.'],
  'area-resolution':['以所选精度不能准确表示面积，请提高精度或检查输入。','Check the input areas or choose a finer resolution.'],
  'scope-too-large':['项目超出本次试算的规模限制。','This case exceeds the size limits for this probe.'],
  'stale-input':['输入已经变化，请重新试算。','Inputs changed. Rerun the probe.']
};
const kinds={
  baseline:['原始面积','Initial areas'],axis:['单项增减','Single change'],together:['等量增减','Equal changes'],
  proportional:['同比增减','Proportional changes'],rotation:['轮作内等量增减','Equal within rotation'],
  'rotation-ratio':['轮作内同比增减','Proportional within rotation'],
  transfer:['两项调剂','Area transfer'],pair:['两项同增同减','Paired change']
};
const table=(labels,body)=>'<div class="fd-table-scroll bd-annual-result-table"><table><colgroup><col><col><col></colgroup><thead><tr>'+
  labels.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+body.map(([name,before,after])=>
  '<tr><th scope="row">'+esc(name)+'</th><td>'+esc(before)+'</td><td class="bd-value">'+esc(after)+'</td></tr>').join('')+'</tbody></table></div>';

export function mountLandIntervals(root,doc,t){
  const life=new AbortController();
  let task=null,report=null,copy=null,revision=0;
  const find=s=>root.querySelector('[data-land-'+s+']');
  const on=(key,event,cb)=>find(key).addEventListener(event,cb,{signal:life.signal});
  root.innerHTML='<section class="fd-panel bd-annual-panel" aria-labelledby="land-probe-title">'+
    '<h2 id="land-probe-title">'+t('土地约束试算','Land constraint exploration')+'</h2><p>'+
    t('按项目中启用的全场面积、各轮作面积及作物组占比上下限，试算可调整到的边界。仅改变已声明的作物面积，其他投入不变。',
      'Probe the active bounds on farm area, rotation areas and crop-group shares. Only declared crop areas change; other inputs stay fixed.')+
    '</p><p class="fd-alert warning">'+t('只检查土地约束，不判断全农场可行性，不对方案排序。',
      'Checks only land limits. Whole-farm feasibility and ranking are not assessed.')+'</p>'+
    '<div class="bd-annual-fields"><label>'+t('面积步长（公顷）','Area step (ha)')+
    '<select data-land-grid><option value="3">0.001</option><option value="6" selected>0.000001</option><option value="8">0.00000001</option></select></label>'+
    '<label>'+t('最多试算方向','Direction limit')+
    '<select data-land-cap><option>8</option><option selected>256</option><option>2048</option></select></label></div>'+
    '<div class="fd-buttons"><button type="button" data-land-run class="primary">'+t('开始试算','Explore')+
    '</button><button type="button" data-land-stop disabled>'+t('停止','Stop')+'</button></div>'+
    '<p data-land-status role="status"></p><div data-land-result></div>'+
    '<footer><a href="./docs/FARMDESIGN_NATIVE_DECISION_REPLAY.md" target="_blank" rel="noopener noreferrer">'+
    t('计算说明与对照范围','Calculation and comparison limits')+'</a></footer></section>';
  const notice=s=>{find('status').textContent=s;};
  const fail=e=>notice(Object.hasOwn(explanations,e?.code)?t(...explanations[e.code]):
    t('输入或约束不受支持，请检查案例设置。','Unsupported input or constraint. Check case settings.'));
  function setBusy(busy){
    for(const name of ['run','grid','cap'])find(name).disabled=busy;
    find('stop').disabled=!busy;
  }
  function reset(){
    revision++;task?.abort();task=null;report=null;copy=null;
    find('result').replaceChildren();setBusy(false);notice('');
  }
  async function select(){
    const id=++revision,index=Number(find('choice').value),point=report.candidates[index];
    const detail=find('detail');
    copy=null;detail.replaceChildren();find('download').disabled=true;
    try{
      const projected=await applyLandProbe(doc,report,point);
      if(id!==revision||life.signal.aborted)return;
      const names=new Map(doc.tables.CRP.map(r=>[r.CrpID,r.Name]));
      const rotations=new Map(doc.tables.ROT.map(r=>[r.RotID,r.Name]));
      const rows=new Map(doc.tables.RCR.map(r=>[r.RcrID,r]));
      const differences=point.changes.map(edit=>{
        const row=rows.get(edit.objectId);
        return [(rotations.get(row.RotID)||row.RotID)+' · '+(names.get(row.CrpID)||row.CrpID)+' (#'+edit.objectId+')',
          edit.before,edit.value];
      });
      const observed=projected.metrics.map(m=>[m.key.split(':').slice(1,-1).join(':')+' · '+
        (m.unit==='ha'?'ha':t('占比','fraction')),m.minimum+' – '+m.maximum,
          m.unit==='fraction'&&String(m.value).length>8?'≈ '+Number(m.value.toPrecision(5)):m.value]);
      detail.innerHTML='<p><b>'+t('全场面积','Total area')+': '+report.baseline.total+' → '+projected.total+' ha</b></p>'+
        (differences.length?table([t('轮作与作物','Rotation and crop'),t('原面积','Before')+' (ha)',t('试算','After')+' (ha)'],differences):
          '<p>'+t('当前为原始输入。','Original input selected.')+'</p>')+
        '<h3>'+t('已核对的土地约束','Land limits checked')+'</h3>'+
        table([t('范围与单位','Scope and units'),t('原定区间','Declared range'),t('试算值','Value')],observed);
      copy=projected.document;find('download').disabled=!differences.length;
    }catch(e){if(id===revision&&!life.signal.aborted)fail(e);}
  }
  function display(){
    const {lines,capped,candidates,coverage:c}=report;
    const alt=candidates.filter(p=>p.kind!=='baseline').length;
    notice(t('试算 '+lines+' 个方向，得到 '+alt+' 种不同于原输入的面积组合。','Probed '+lines+' directions: '+alt+' alternatives to the initial areas.')+
      ' '+(capped?t('已达方向上限，未遍历全部方向。','Direction limit reached; partial results.'):
        t('仅取所选方向的边界点。','Only endpoints along the chosen directions were sampled.')));
    find('result').innerHTML='<p data-land-coverage>'+t('核对土地约束 '+c.landLimits+' 项；未核对其他约束 '+c.otherLimits+' 项，未评价目标 '+c.pendingObjectives+' 项。',
      'Land limits checked: '+c.landLimits+'. Other constraints not checked: '+c.otherLimits+'. Objectives not evaluated: '+c.pendingObjectives+'.')+
      '</p>'+(candidates.length?'<div class="bd-annual-fields"><label>'+t('查看组合','Inspect a combination')+
      '<select data-land-choice>'+candidates.map((point,i)=>'<option value="'+i+'">'+(i+1)+' · '+t(...kinds[point.kind])+' · '+point.total+' ha</option>').join('')+
      '</select></label></div><div data-land-detail></div><div class="fd-buttons"><button type="button" data-land-download disabled>'+
      t('导出试算输入副本','Download separate input copy')+'</button></div>':
      '<p>'+t('所选方向未找到满足土地约束的点。','No sampled point met the land limits.')+'</p>');
    if(!candidates.length)return;
    const changed=candidates.findIndex(p=>p.changedTotal),first=candidates.findIndex(p=>p.changes.length);
    find('choice').selectedIndex=changed>=0?changed:Math.max(0,first);
    on('choice','change',select);
    on('download','click',()=>{if(copy)download('farmdesign-'+doc.farmId+'-land-input.json',JSON.stringify(copy,null,2));});
    select();
  }
  on('grid','change',reset);on('cap','change',reset);
  on('stop','click',()=>{reset();notice(t('试算已停止。','Exploration stopped.'));});
  on('run','click',async()=>{
    reset();setBusy(true);
    const job=new AbortController();task=job;
    try{
      const next=await exploreLandIntervals(doc,{decimals:Number(find('grid').value),maxLines:Number(find('cap').value),
        signal:job.signal,onProgress:({lines})=>notice(t('已试算方向：','Directions checked: ')+lines)});
      if(job.signal.aborted||life.signal.aborted)return;
      report=next;display();
    }catch(e){if(!job.signal.aborted&&!life.signal.aborted)fail(e);}
    finally{if(task===job){task=null;setBusy(false);}}
  });
  // The saved-decision trial is read-only and optional. It cannot affect the
  // fixed-area search, the interval scan, or the main accounting declarations.
  const additional=document.createElement('details');
  additional.className='fd-panel bd-study-details bd-annual-panel';
  additional.setAttribute('data-fdr-panel','');
  additional.innerHTML='<summary>'+t('项目决策与约束（可选）','Saved decisions and limits (optional)')+'</summary><div></div>';
  root.append(additional);
  const target=additional.querySelector('div');
  let started=false;
  additional.addEventListener('toggle',async()=>{
    if(!additional.open||started||life.signal.aborted)return;
    started=true;target.textContent=t('正在读取项目声明…','Reading saved declarations…');
    try{
      const {mountDecisionReview}=await import('./native-candidate-panel.js');
      if(!life.signal.aborted)await mountDecisionReview(target,doc,t,life.signal,()=>copy);
    }catch{
      if(!life.signal.aborted)target.textContent=t('无法读取该项目的决策与约束，请核对声明及支持范围。',
        'Could not review this project. Check saved declarations and supported scope.');
    }
  },{signal:life.signal});
  const diversity=document.createElement('details');
  diversity.className='fd-panel bd-study-details bd-annual-panel';
  diversity.setAttribute('data-fd-crop-diversity','');
  const d=cropDiversity(doc), n=v=>esc(new Intl.NumberFormat('en',{maximumFractionDigits:8}).format(v));
  diversity.innerHTML='<summary>'+t('种植作物多样性','Crop-area diversity')+'</summary>'+
    '<p>'+t('按原版作物编号合并各轮作的面积。仅核算已明确为单物种的活动；指标描述农场配置，不是田间生态调查。',
      'Areas of the same crop ID are combined across rotations. Verified for single-species activities only; indices describe the farm plan, not field biodiversity.')+'</p>'+
    (d.status==='computed'?
      '<dl><dt>'+t('有面积的作物活动数','Crop activities with area')+'</dt><dd>'+n(d.activeCropActivities)+'</dd>'+
      '<dt>'+t('全场活动面积（公顷）','Total activity area (ha)')+'</dt><dd>'+n(d.areaHa)+'</dd>'+
      '<dt>'+t('香农指数','Shannon index')+'</dt><dd data-fd-shannon>'+n(d.shannon)+'</dd>'+
      '<dt>'+t('马加莱夫指数','Margalef index')+'</dt><dd data-fd-margalef>'+n(d.margalef)+'</dd></dl>':
      '<p data-fd-diversity-unavailable>'+t('暂不计算。请核对版本、活动面积和物种字段；混播及少于两项作物活动的方案尚未核验。',
        'Not calculated. Check version, activity areas and species fields; mixtures or fewer than two active crop activities have not been verified.')+'</p>');
  root.append(diversity);
  return ()=>{life.abort();task?.abort();revision++;copy=null;report=null;};
}
