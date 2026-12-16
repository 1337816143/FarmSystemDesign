import {reviewNativeLand} from './native-land-review.js';
import {esc} from '../utils.js';
import {pair,unitLabel} from './i18n.js';
import {describeFarm} from './document.js';
import {acceptedMetric,measured,sameAsAuthor,searchMetric,toOptions} from './browser-state.js';
import {PROVENANCE} from '../model-provenance.js';
import {PORTABLE_RELEASE} from './api.js';
import {benchmarkSummary} from './release-evidence.js';

export const readable=value=>{
  if(!Number.isFinite(value)) return '—';
  if(value!==0 && Math.abs(value)<.00001) return value.toExponential(4);
  return value.toLocaleString('en-US',{maximumFractionDigits:Math.abs(value)>=1000?2:6});
};

const shade=['#266650','#a7472a','#5889ad','#c49a4d','#669c84','#695b92','#795948'];
export const names=(m,lang)=>pair(m.labelZh||m.label||m.key,m.labelEn||m.label||m.key,lang);
const delta=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)?(y>x?'+':'')+readable(y-x):'—';
const selected=(a,b)=>a===b?'selected':'';
export function searchIssue(error,t) {
 const raw=String(error?.message||error), [type,...detail]=raw.split(':');
 const entries={
   INVALID_JSON:['文件不是有效的 JSON。','This file is not valid JSON.'],
   ONE_ROW:['该表只允许一条记录。','This table allows only one record.'],
   SAVE_BASELINE:['无法保存原方案，本次未应用。请先导出记录。','Baseline storage failed. No design applied. Export the record first.'],
   WORKER_START:['浏览器无法启动计算线程。','The browser worker could not start.'],
   CASE_LOAD:['未读取到公开案例。','Published inputs unavailable.'],
   CASE_SOURCE:['没有通过来源校验的内置案例。','No bundled case passed the source check.'],
   RESTORE_INPUTS:['未能读取上次的输入。当前显示公开案例。','Saved inputs could not be reopened. Showing a published case.'],
   AREA_GROUP:['请在同一轮作中至少选择两项面积。','Choose at least two areas in the same rotation.'],
   AREA_BOUNDS:['活动面积须在所设上下限内','The current activity area must lie within its bounds'],
   OBJECTIVES:['目标不能为空或重复。','Select one or more distinct objectives.'],
   CONSTRAINTS:['同一指标请合并为一条约束。','Use a single range for each constrained metric.'],
   INITIAL_AREA_CONSTRAINT:['当前面积超出原项目规定范围。请先调整输入','Area outside original limits. Edit the inputs first'],
   AREA_SCOPE_UNKNOWN:['无法确认原项目的面积约束范围，搜索已停止','Original area scope is unresolved. Search blocked'],
   INITIAL_CONSTRAINT:['当前值不符合约束，不能开始搜索','Current value outside the constraint. Search is blocked'],
   BOUNDS:['请检查约束上下限','Check constraint bounds'],
   METRIC:['指标尚不能用于优化','Metric unavailable for optimization'],
   DIGEST:['运行记录已改变，未导入。','Run digest mismatch. Nothing was imported.'],
   SIZE:['项目文件不能超过 8 MB。','The project file exceeds 8 MB.'],
   JSON_ONLY:['网页版只读取 JSON 文件。','The browser workbench reads JSON files only.'],
   NUMERIC:['请填写有效数值。','Enter a valid number.'],
   LIMIT:['一次最多可比较十个方案。','Compare up to ten alternatives at once.'],
   PARAMETER:['搜索参数超出允许范围。','Search settings are outside the allowed range.'],
   OLD:['请对当前输入重新核算。','Recalculate the current inputs first.'],
   STUDY_ASSUMPTIONS:['仅可对原样案例 80 明确选择两个假设后试算。','Choose both assumptions for the unchanged case 80.'],
   STUDY_OUTPUT:['专项结果未通过检查。','Component results did not pass validation.']
 };
 return Object.hasOwn(entries,type)
  ? {text:t(...entries[type]),detail:detail.join(':').trim()}
  : {text:t('未能完成操作。','Could not complete the operation.'),detail:raw};
}
export function issueMarkup(issue,t){
 return esc(issue.text)+(issue.detail?`<details class="bd-error-details"><summary>${esc(t('原始错误详情','Original error details'))}</summary><code>${esc(issue.detail)}</code></details>`:'');
}
export function progressMessage(progress,t){
 if(!progress)return '';
 if(progress.starting)return t('正在启动…','Starting…');
 const {generation,generations,evaluations}=progress;
 return `${generation} / ${generations} · ${evaluations} ${t('次评估','evaluations')}`;
}

export function panels(state,lang,t,action){
  const doc=state.document, result=state.result, settings=state.settings;
  const metricName=m=>esc(names(m,lang));
  const unit=m=>esc(unitLabel(m.unit,lang));
  const btn=(key,caption,style='',disabled=false)=>action(key,caption,style,disabled||state.busy);
  const wrap=(head,body,css='')=>`<div class="fd-table-scroll bd-scroll ${css}"><table><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
  const empty=()=>`<section class="fd-panel bd-empty"><h2>${t('输入已修改','Inputs changed')}</h2><p>${t('重新核算后才能查看结果或调整面积。','Recalculate before inspecting results or reallocating land.')}</p>${btn('calculate',t('重新核算','Recalculate'),'primary')}</section>`;
  function overview() {
    const info=describeFarm(doc), rows=doc.tables.RCR||[];
    const metrics=result?.metrics.filter(acceptedMetric)||[];
    const featured=['Areas.FarmSize.Area','EconResults.CropProductionValue','Labour.TotalRequired','Labour.HouseholdLeisureTime'];
    const highlights=featured.map(key=>metrics.find(m=>m.key===key)).filter(Boolean);
    return `<div class="bd-metrics">${highlights.map(m=>`<div data-bd-key="${esc(m.key)}"><span>${metricName(m)}</span><strong>${readable(m.value)}</strong><small>${unit(m)}</small></div>`).join('')}</div>
    <div class="bd-overview"><section class="fd-panel">
       <div class="fd-section-heading"><h2>${t('各项活动占地','Land by activity')}</h2><strong>${readable(info.area)} ha</strong></div>
       <div class="bd-bar" aria-hidden="true">${rows.map((row,i)=>`<span style="width:${info.area>0?100*row.Area/info.area:0}%;background:${shade[i%shade.length]}"></span>`).join('')}</div>
       ${rows.map((row,i)=>`<button type="button" data-bd-row="${i}" class="bd-activity"><i style="background:${shade[i%shade.length]}"></i><span>${esc(row.Name||row.RcrID)}</span><b>${readable(row.Area)} ha</b></button>`).join('')}
      </section><section class="fd-panel">
        <h2>${t('核算与方案比较','Accounting and design')}</h2>
        <p>${t('使用当前作物、面积和投入数据，查看核算结果；在同一轮作总面积不变的条件下，比较不同面积分配方案。','Review results for the current crops, areas and inputs, then compare allocations within a fixed rotation area.')}</p>
        <div class="fd-buttons">${btn('results',t('查看核算','Inspect results'),'primary',!result)}${btn('setup',t('设置优化目标','Set objectives'),'',!result)}</div>
        <hr><p>${t('输入来源','Input provenance')} · ${sameAsAuthor(doc,state.catalog)?t('越南公开作者案例','Published Vietnam case')+' '+esc(doc.farmId):t('编辑或导入的项目','Edited or imported project')}</p>
        <p>${t('独立网页算法仅覆盖部分计算。原版全部约束、收益和环境核算尚未逐项验证。','The independent browser implementation covers part of the model. Full native constraints, financial and environmental calculations are not yet verified.')}</p>
        ${btn('sources',t('查看版本与核验范围','Version and validation scope'))}
      </section></div>${result?'':empty()}`;
  }
  function nativeLand(){
    const report=reviewNativeLand(doc);
    const summary=t('已计算的原项目土地约束','Evaluated land limits from the source project');
    if(!report.rows.length)return '';
    const u=x=>x.unit==='ha'?' ha':x.unit==='ratio'?' ('+t('比例','ratio')+')':'';
    return `<details data-bd-native-land><summary>${summary} · ${report.counts.evaluated}/${report.counts.constraints}</summary>
    <p>${t('只检查当前输入中的面积与组内频次。未核定的约束和目标保留在表中，不用于判定全场可行或运行原版优化。','Checks land area and crop-group frequency for the current input. Pending limits and objectives remain visible; this does not determine whole-farm feasibility or run the original optimizer.')}</p>
    ${wrap([t('原指标','Source indicator'),t('用途','Role'),t('约束范围','Limits'),t('当前值','Value'),t('检查结果','Check')],report.rows.map(x=>{
      const roles=[x.constraint?t('约束','Limit'):null,x.objective?t('目标','Objective'):null].filter(Boolean).join(' / ');
      return `<tr data-land-check="${esc(x.status)}"><th scope="row">${[x.source.entity,x.source.object,x.source.variable].map(v=>esc(v??'—')).join(' / ')}</th>
      <td>${roles}</td><td>${x.constraint?readable(x.min)+' – '+readable(x.max)+u(x):'—'}</td><td>${readable(x.value)+u(x)}</td>
      <td>${x.status==='within'?t('在范围内','Within bounds'):x.status==='outside'?t('超出范围','Outside bounds'):t('未核定','Not evaluated')}</td></tr>`;
    }).join(''))}</details>`;
  }
  function explain(){
    if(!result) return empty();
    const finite=result.metrics.filter(acceptedMetric);
    return `<section class="fd-panel"><div class="fd-section-heading"><div><h2>${t('当前项目核算','Current project results')}</h2>
    <p>${finite.length} / ${result.metrics.length} ${t('个已列指标有数值','listed indicators with values')} · ${t('仅统计下表，不代表整个原版的完成比例。','This count refers only to the table below, not total model coverage.')}</p></div>
    <div class="fd-buttons">${btn('export-csv',t('导出指标 CSV','Export metrics CSV'))}${btn('save',t('保存方案','Save plan'))}</div></div>
    ${wrap([t('指标','Indicator'),t('数值','Value'),t('单位','Unit'),t('计算依据或缺失原因','Basis or reason unavailable')],result.metrics.map(m=>`<tr data-bd-metric="${esc(m.key)}"><th scope="row">${metricName(m)}<small>${esc(m.key)}</small></th><td class="bd-value">${acceptedMetric(m)?readable(m.value):t('不可用','Unavailable')}</td><td>${unit(m)}</td><td>${esc(m.reason||m.source||'')}</td></tr>`).join(''))}
    ${result.warnings?.length?`<ul class="bd-warnings">${result.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
    ${nativeLand()}
    <details><summary>${t('分项核算明细','Component calculations')}</summary><pre>${esc(JSON.stringify(result.modules,null,2))}</pre></details>
    </section>`;
  }
  function metricSelect(key,attr,metrics) {
    return `<select ${attr}>${metrics.map(m=>`<option value="${esc(m.key)}" ${selected(m.key,key)}>${metricName(m)} · ${unit(m)}</option>`).join('')}</select>`;
  }
  function setup(){
    if(!result)return empty();
    if(!settings?.variables.length||settings.objectives.length===0&&result.metrics.filter(searchMetric).length===0)
      return `<section class="fd-panel"><h2>${t('暂无可用的面积变量或指标','No eligible area variables or indicators')}</h2><p>${esc(state.searchError||t('请检查输入表及项目中的面积上下限。','Check the input tables and area bounds in the project.'))}</p></section>`;
    const available=result.metrics.filter(searchMetric), param=(list,i,key)=>`data-bd-list="${list}" data-bd-index="${i}" data-bd-field="${key}"`;
    const num=(list,i,key,v,caption)=>`<input type="number" step="any" aria-label="${esc(caption)}" ${param(list,i,key)} value="${esc(v??'')}">`;
    const bound=(name,index,key,rule)=>num(name,index,key,rule[key],(key==='min'?t('下限','Minimum'):t('上限','Maximum'))+' '+(rule.name||rule.key));
    function rules(list) {
      const obj=list==='objectives';
      return wrap([t('目标指标','Indicator'),t('当前值','Current'),...(obj?[t('方向','Direction')]:[t('下限','Minimum'),t('上限','Maximum')]),''],
        settings[list].map((rule,i)=>{
         const m=measured(result,rule.key);
         return `<tr><td>${metricSelect(rule.key,param(list,i,'key')+' aria-label="'+(obj?t('目标','Objective'):t('约束','Constraint'))+' '+(i+1)+'"',available)}</td>
          <td>${readable(m?.value)}</td>${obj?`<td><select aria-label="${t('方向','Direction')} ${i+1}" ${param(list,i,'direction')}><option value="max" ${selected('max',rule.direction)}>${t('最大化','Maximize')}</option><option value="min" ${selected('min',rule.direction)}>${t('最小化','Minimize')}</option></select></td>`:`<td>${bound(list,i,'min',rule)}</td><td>${bound(list,i,'max',rule)}</td>`}
          <td><button data-bd-remove="${list}" data-index="${i}">${t('移除','Remove')}</button></td></tr>`;
        }).join(''));
    }
    let issue='';try{toOptions(settings,result);}catch(error){issue=searchIssue(error,t);}
    const active=settings.variables.filter(v=>v.active);
    const rotations=[...new Set(settings.variables.map(v=>v.rotId))];
    const rotationName=id=>esc(doc.tables.ROT.find(r=>r.RotID===id)?.Name||id);
    return `<section class="fd-panel">
        <h2>${t('选择可调整的面积','Choose adjustable areas')}</h2>
        <p>${t('同一轮作内所选活动总面积固定；未选择的活动不变。当前选中','Selected activities share a fixed area within one rotation; others stay unchanged. Selected area:')} <b>${readable(active.reduce((sum,v)=>sum+v.value,0))} ha</b></p>
        ${settings.areaRules?.length?`<p class="bd-areas">${t('原项目面积约束','Area limits in the source project')} · ${settings.areaRules.map(r=>esc(r.scope)+' '+readable(r.value)+' ha ['+readable(r.min)+', '+readable(r.max)+']').join(' · ')}</p>`:''}
        <fieldset ${state.busy?'disabled':''}>${rotations.length>1?`<label>${t('轮作','Rotation')}<select id="bd-rotation">${rotations.map(id=>`<option value="${id}" ${selected(id,settings.rotation)}>${rotationName(id)} (#${id})</option>`).join('')}</select></label>`:''}${wrap([t('活动','Activity'),t('当前面积','Current area')+' (ha)',t('下限','Minimum')+' (ha)',t('上限','Maximum')+' (ha)'],
        settings.variables.map((v,i)=>v.rotId!==settings.rotation?'':`<tr><td><label><input type="checkbox" ${param('variables',i,'active')} ${v.active?'checked':''}> ${esc(v.name)}</label></td><td>${readable(v.value)}</td><td>${bound('variables',i,'min',v)}</td><td>${bound('variables',i,'max',v)}</td></tr>`).join(''))}
        <h3>${t('优化目标','Objectives')}</h3>
        <p>${t('以下为可编辑的网页试算设置，不是原项目的全部优化条件。','These editable browser settings do not reproduce all source-project conditions.')}</p>
        ${rules('objectives')}${btn('add-objective',t('增加目标','Add objective'),'',settings.objectives.length>=available.length)}
        <h3>${t('指标约束','Indicator constraints')}</h3>
        ${settings.constraints.length?rules('constraints'):`<p>${t('未设置指标约束。','No indicator bounds set.')}</p>`}${btn('add-constraint',t('增加约束','Add constraint'),'',settings.constraints.length>=available.length)}
        <div class="fd-buttons">${btn('quick',t('快速试算设置 · 12 × 5','Quick settings · 12 × 5'))}${btn('deep',t('深入搜索设置 · 40 × 40','Deep settings · 40 × 40'))}</div>
        <details class="bd-params" ${state.expanded?'open':''}><summary>${t('搜索参数','Search settings')} · ${esc(settings.population)} × ${esc(settings.generations)}</summary><div class="bd-params-grid">
          ${[['population','种群规模','Population',4,40,1],['generations','迭代代数','Generations',1,40,1],['F','变异幅度','Mutation scale',0,2,'any'],['CR','交叉概率','Crossover',0,1,'any'],['seed','随机种子','Seed',0,4294967295,1]].map(([k,zh,en,min,max,step])=>`<label>${t(zh,en)}<input type="number" data-bd-param="${k}" min="${min}" max="${max}" step="${step}" value="${esc(settings[k]??'')}"></label>`).join('')}
        </div></details></fieldset>
        <p class="fd-alert warning">${t('只检查可识别的原项目面积约束与上述自设条件。作者项目中的其他目标、固定值及饲料、养分、预算等约束未自动纳入，所得方案不能直接认定为全场可行。','Only recognized area limits and the settings above are checked. Other native objectives, exact values and feed, nutrient or budget constraints are not imported automatically. These alternatives are not verified whole-farm solutions.')}</p>
        ${issue?`<div class="fd-alert error" data-bd-issue>${issueMarkup(issue,t)}</div>`:''}
        <div class="fd-buttons">${btn('optimize',t('开始多目标优化','Start multi-objective search'),'primary',!!issue)}${state.busy?action('stop',t('停止搜索','Stop search')):''}<output id="bd-progress" aria-live="polite">${esc(progressMessage(state.progress,t))}</output></div>
       </section>${state.search?frontier():''}`;
  }
  function graph(candidates, available) {
    if(available.length<2)return '';
    const keys=available.map(m=>m.key),x=keys.includes(state.x)?state.x:keys[0],y=keys.includes(state.y)?state.y:keys[1];
    const mx=measured(result,x),my=measured(result,y);
    const data=[{scores:{[x]:mx.value,[y]:my.value}},...candidates];
    function axis(key,size,start,sign) {
      const values=data.map(p=>p.scores[key]), low=Math.min(...values), high=Math.max(...values);
      const pad=(high-low)*.08||Math.max(1,Math.abs(high)*.01);
      const left=low-pad,right=high+pad;
      return {coord:n=>start+sign*size*(n-left)/(right-left),ticks:Array.from({length:5},(_,i)=>left+(right-left)*i/4)};
    }
    const a=axis(x,450,124,1),b=axis(y,196,228,-1);
    return `<div class="bd-axis">
      <label>X ${metricSelect(x,'data-axis="x"',available)}</label><label>Y ${metricSelect(y,'data-axis="y"',available)}</label></div>
      <div class="bd-scroll bd-plot"><svg viewBox="0 0 640 272" role="img" aria-label="${metricName(mx)} / ${metricName(my)}">
      ${b.ticks.map(n=>`<path d="M124 ${b.coord(n)}h450" stroke="#d9e6dc" /><text x="115" y="${b.coord(n)+4}" text-anchor="end">${readable(n)}</text>`).join('')}
      ${a.ticks.map(n=>`<path d="M${a.coord(n)} 32v196" stroke="#d9e6dc" /><text x="${a.coord(n)}" y="252" text-anchor="middle">${readable(n)}</text>`).join('')}
      ${candidates.map((p,i)=>`<circle cx="${a.coord(p.scores[x])}" cy="${b.coord(p.scores[y])}" r="${state.compared.includes(i)?6:4.5}" fill="${state.compared.includes(i)?'#245037':'#76b292'}" stroke="white" stroke-width="1" data-bd-point="${i}"><title>#${i+1} · ${readable(p.scores[x])} / ${readable(p.scores[y])}</title></circle>`).join('')}
      <rect x="${a.coord(mx.value)-5}" y="${b.coord(my.value)-5}" width="10" height="10" fill="#a7472a" stroke="#fff"><title>${t('原方案','Baseline')}</title></rect>
      </svg></div>
      <p class="bd-legend">${t('棕方块为原方案，绿点为抽样得到的非支配方案。点击绿点加入或退出对比。','Brown square: baseline. Green dots: sampled non-dominated alternatives. Select a dot to compare.')}</p>`;
  }
  function frontier(){
    const {report,options}=state.search, candidates=report.candidates;
    const objectives=options.objectives.map(o=>measured(result,o.key));
    const base=t('原方案','Baseline');
    const ids=state.compared;
    const compared=state.inspected.map(x=>x.result);
    function compareRow(label,original,values) {
      return `<tr><th scope="row">${label}</th><td>${readable(original)}</td>${values.map(n=>`<td>${readable(n)}<small>${delta(original,n)}</small></td>`).join('')}</tr>`;
    }
    return `<section class="fd-panel" id="bd-frontier">
       <div class="fd-section-heading"><div><h2>${t('方案比较','Compare designs')}</h2>
       <p>${esc(report.engine)} v${esc(report.engineVersion)} · ${report.generation} ${t('代','generations')} · ${report.feasible} / ${report.evaluations} ${t('次评估满足已设约束（含重复）','evaluations passed selected bounds, including repeats')}</p></div>
       ${btn('save',t('保存本次搜索','Save this search'))}</div>
       <p>${t('抽样得到的非支配方案','Distinct non-dominated samples')}：<b>${candidates.length}</b> · ${t('仅在本次样本内非支配，不保证全局最优。可与原方案对比最多 10 项。','Non-dominated only within this sample, not a global optimum. Compare up to ten with the baseline.')}</p>
       ${(report.diagnostics?.objectiveRanges||[]).filter(item=>item.constant).map(item=>`<p class="fd-alert warning">${metricName(measured(result,item.key))} · ${t('在这批候选中数值不变。','The value is constant across these candidates.')}</p>`).join('')}
       ${graph(candidates,objectives)}
       <details><summary>${t('约束与搜索诊断','Constraint and search diagnostics')}</summary>
       <pre>${esc(JSON.stringify({coverage:report.coverage,diagnostics:report.diagnostics},null,2))}</pre></details>
       ${wrap([t('对比','Compare'),...objectives.map(m=>metricName(m)+'<small>'+unit(m)+'</small>'),t('操作','Action')],
        `<tr><th scope="row">${base}</th>${objectives.map(m=>`<td>${readable(m.value)}</td>`).join('')}<td></td></tr>`+
        candidates.map((p,i)=>`<tr><td><label><input type="checkbox" data-bd-compare="${i}" ${ids.includes(i)?'checked':''}> #${i+1} ${p.isBaseline?base:''}</label></td>
         ${objectives.map(m=>`<td>${readable(p.scores[m.key])}</td>`).join('')}
         <td><button data-bd-apply="${i}" ${p.isBaseline?'disabled':''}>${t('应用方案','Apply')}</button></td></tr>`).join(''),'bd-front')}
       ${ids.length?`<h3>${t('面积与产出指标','Areas and outcomes')}</h3>
       <p>${t('小字为相对原方案的差值；应用方案时自动保存原方案。','Smaller figures are differences from the baseline. Applying a design saves the baseline first.')}</p>
       ${wrap([t('指标','Indicator'),base,...ids.map(i=>'#'+(i+1))],
         options.variables.map(({row},j)=>compareRow(esc(doc.tables.RCR[row].Name)+' (ha)',doc.tables.RCR[row].Area,ids.map(i=>candidates[i].values[j]))).join('')+
         result.metrics.filter(acceptedMetric).map(m=>compareRow(metricName(m)+'<small>'+unit(m)+'</small>',m.value,compared.map(v=>measured(v,m.key)?.value))).join(''),'bd-comparison')}`:''}
     </section>`;
  }
  function plans(){
    return `<section class="fd-panel"><div class="fd-section-heading"><h2>${t('保存在此浏览器中的方案','Plans saved in this browser')}</h2>
       ${btn('save',t('保存当前方案','Save current plan'),'primary',!result)}</div>
       <p>${t('仅保存在此浏览器；恢复时重新计算。导出的 JSON 包含全部输入和本次结果，请自行保管。','Stored only in this browser. Restoring recalculates the inputs. Exported JSON includes all inputs and results; keep it private.')}</p>
       ${state.plans.length?wrap([t('项目','Project'),t('保存时间','Saved'),t('搜索','Search'),t('操作','Action')],state.plans.map((p,i)=>`<tr>
        <th scope="row">${esc(p.document?.tables?.FRM?.[0]?.Name||'—')}</th><td>${esc(new Date(p.savedAt).toLocaleString(lang==='en'?'en-GB':'zh-CN'))}</td>
        <td>${p.search?.report?.candidates?.length||'—'}</td><td><div class="fd-buttons">
        <button data-bd-restore="${i}">${t('恢复输入','Restore inputs')}</button>
        <button data-bd-export="${i}">${t('导出记录','Export record')}</button>
        <button data-bd-delete="${i}">${t('删除','Delete')}</button></div></td></tr>`).join('')):`<p>${t('尚未保存方案。','No saved plans.')}</p>`}
      </section>`;
  }
  function sources(){
    const ref=PROVENANCE.farmdesign;
    return `<section class="fd-panel bd-sources" data-model-provenance="farmdesign">
      <h2>${t('版本与验证范围','Versions and validation scope')}</h2>
      <h3>${t('公开输入','Published inputs')}</h3>
      <p>${t('越南案例 79 和 80，历史参考版本','Vietnam cases 79 and 80, historical reference version')} <b>${esc(ref.version)}</b> · <a href="${esc(ref.href)}" rel="noopener noreferrer" target="_blank">${esc(ref.archive)} ↗</a></p>
      <p>${t('原包校验值','Reference package digest')} · SHA-256 <code>${esc(ref.check)}</code></p>
      <h3>${t('本次计算','Current calculation')}</h3>
      <p>${result?esc(result.engine)+' v'+esc(result.engineVersion):t('未核算','Not calculated')} · ${state.search?esc(state.search.report.engine)+' v'+esc(state.search.report.engineVersion):t('未运行搜索','No current search')}</p>
      <p>${t('网页独立实现，不运行原版程序。基础核算和专项核算分别列明口径；优化只调整同一轮作内的活动面积。本轮以 4.21.7.0 为验收目标，尚未完成同输入的全面验证。','Independent browser implementation; no original binaries are run. Base and component indicators have separate scopes. Search varies areas inside one rotation. This round targets reference release 4.21.7.0; complete output, constraints and optimization under the same inputs are not yet verified.')}</p>
      ${benchmarkSummary(t)}
      <p><a href="https://doi.org/10.1016/j.agsy.2012.03.012" target="_blank" rel="noopener noreferrer">Groot, Oomen &amp; Rossing (2012) ↗</a> · <a href="${PORTABLE_RELEASE}" target="_blank" rel="noopener noreferrer">${t('历史桌面版','Historical desktop build')} ↗</a></p>
      <details><summary>${t('原项目内的优化设置（不自动套用）','Original project search definitions (not automatically used)')}</summary><pre>${esc(JSON.stringify(doc.optimization||{},null,2))}</pre></details>
     </section>`;
  }
  return {overview,results:explain,setup,plans,sources};
}
