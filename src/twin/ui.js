import {esc, download, uid} from '../utils.js';
import {timeline} from '../farmsteps/model.js';
import {addActual, addRecord, demoWorkspace, emptyWorkspace, freeze, METERS, readWorkspace, replay, validateTwinProject} from './model.js';

const STORAGE = 'farmsystem-twin-replay-v1';
const LIMIT = 4 * 1024 * 1024;
const demoDates = ['2027-09-20','2028-03-21'];

export async function mountTwin(host, language) {
  const t = (zh,en) => language === 'en' ? en : language === 'both' ? `${zh} / ${en}` : zh;
  const label = pair => t(pair.zh,pair.en);
  const title = t('案例村观测与规划','Village observation and planning');
  const marks = {baseline:t('原安排','Existing plan'), adjusted:t('调整后候选','Adapted alternative'),
    water:t('灌溉用水','Irrigation water'), labour:t('劳动','Labour')};
  const choices = rows => rows.map(([key,text])=>`<option value="${esc(key)}">${esc(text)}</option>`).join('');
  const metrics = choices(Object.keys(METERS).map(key=>[key,`${marks[key]} (${METERS[key]})`]));
  const num = value => Number.isFinite(value) ? new Intl.NumberFormat(language==='zh'?'zh-CN':'en',{maximumFractionDigits:1}).format(value) : '—';
  const kind = value => ({
    allocation:t('配额','Allocation'), forecast:t('预测','Forecast'),
    example:t('示例','Example'), measured:t('实测','Measured'),
  })[value];
  const errors = {
    horizon:t('规划窗口须为从月初起连续一年。','Use a one-year horizon starting on the first of a month.'),
    units:t('项目须使用 m³、h 和 USD。','The project must use m³, h and USD.'),
    cutoff:t('决策日期须早于规划期结束。','The decision date must be before the horizon ends.'),
    'record-conflict':t('同一资源、月份和可用日期只接受一条记录。','Each resource, month and available date must be unique.'),
    actual:t('请选择有预测值的方案和月份，填写月末之后的记录。','Select a plan and month with a prediction and a recording date after month end.'),
    snapshot:t('快照与当前构建的结果不一致。请保留原文件。','The snapshot differs from this model build. Keep the original file.'),
    size:t('已达到本地工作区上限。请导出备份。','The local workspace limit has been reached. Export a backup.'),
  };
  let state = demoWorkspace(), asOf=demoDates[1], month='2028-07', opened='', notice='', failure=false, corrupt=null, busy=false;
  const isDemo = () => state.project.provenance?.type==='illustrative' && state.project.plots.map(plot=>plot.id).join(',')==='P1,P2' &&
    state.records.some(record=>record.id==='supply-revised' && record.kind==='example');
  const requestedRun = () => state.runs.find(row=>row.id===opened);
  const period = t('适用月份','Applicable month');
  const source = t('来源或记录编号','Source or record ID');

  function selectMonth() {
    return `<label>${period}<select name="period">${timeline(state.project).months.map(row =>
      `<option ${row.label===month?'selected':''}>${row.label}</option>`).join('')}</select></label>`;
  }

  function schedules(run) {
    const plans = events => events?.map(event=>{
      const activity=state.project.activities.find(row=>row.id===event.activityId);
      const locked = event.start < run.asOf ? ` · ${t('已锁定','Locked')}` : '';
      return `<li>${esc(label(activity.name))}<small>${event.start} → ${event.end}${locked}</small></li>`;
    }).join('') || '<li>—</li>';
    return `<details open><summary>${t('逐地块活动与调整窗口','Plot activities and timing')}</summary>
      <div class="table-wrap"><table><thead><tr><th>${t('生产单元','Production unit')}</th><th>${marks.baseline}</th><th>${marks.adjusted}</th></tr></thead>
      <tbody>${state.project.plots.map(plot=>`<tr><th>${esc(label(plot.name))}<small>${esc(plot.id)}</small></th>
      <td><ul>${plans(run.baseline.schedules[plot.id])}</ul></td><td><ul>${plans(run.adjusted?.schedules[plot.id])}</ul></td></tr>`).join('')}</tbody>
      </table></div></details>`;
  }

  function report(run) {
    const selected=run.monthly.find(row=>row.label===month) ?? run.monthly[0];
    const cap=selected.caps.water, scale=Math.max(cap??0, selected.baseline.water, selected.adjusted?.water??0, 1);
    const waterBar=(name,value,style)=>value==null?'':`<div class="twin-bar ${style}"><span>${name}</span>
      <meter min="0" max="${scale}" value="${value}" aria-label="${name}"></meter><strong>${num(value)} m³</strong></div>`;
    return `<section class="card twin-report"><h2>${run.asOf} · ${run.baseline.result.feasible ?
      t('原计划通过约束','Existing plan meets constraints') : t('原计划超出约束','Existing plan exceeds constraints')}</h2>
      <div class="twin-compare"><div><h3>${marks.water}</h3>
        <label>${period} <select data-twin-chart-month>${run.monthly.map(row=>`<option ${row.label===selected.label?'selected':''}>${row.label}</option>`).join('')}</select></label>
        ${waterBar(marks.baseline,selected.baseline.water,shortageStyle(selected))}${waterBar(marks.adjusted,selected.adjusted?.water,'twin-adapted')}${waterBar(t('供水上限','Water limit'),cap,'twin-limit')}
        <p>${cap==null?t('缺少该月供水上限','No water limit supplied for this month'):
          `${t('原计划缺水','Baseline water shortfall')} ${num(Math.max(0,selected.baseline.water-cap))} m³`}</p>
      </div><div><h3>${t('全年毛利','Annual gross margin')}</h3>
        <p>${marks.baseline} <strong>${num(run.baseline.result.totals.grossMargin)} USD</strong></p>
        <p>${marks.adjusted} <strong>${num(run.adjusted?.result.totals.grossMargin)} USD</strong></p>
        <p>${t('已计算','Evaluated')} ${run.evaluated} · ${t('可行','Feasible')} ${run.feasible}
        · ${run.complete?t('生成范围内已遍历','Generated space explored'):t('已达到搜索上限','Search limit reached')}</p></div></div>
      ${selected.withinMonth?`<p>${t('本月按整月用量与上限比较。','This month uses full monthly demand and cap.')}</p>`:''}
      ${!run.adjusted?`<p>${t('在已搜索的范围内没有可行备选。','No feasible alternative was found in the searched space.')}</p>`:''}
      ${schedules(run)}
      <details><summary>${t('逐月用水和劳动账','Monthly water and labour ledger')}</summary>
      <div class="table-wrap"><table><thead><tr><th>${period}</th><th>${t('原用水 m³','Baseline water m³')}</th>
      <th>${t('调整后用水 m³','Adapted water m³')}</th><th>${t('供水上限 m³','Water limit m³')}</th>
      <th>${t('原安排 / 调整后工时 h','Baseline / adapted labour h')}</th><th>${t('工时上限 h','Labour limit h')}</th></tr></thead><tbody>
      ${run.monthly.map(row=>`<tr class="${row.label===selected.label?'twin-current':''}"><th><button type="button" data-twin-month="${row.label}">${row.label}</button>
      ${row.past?`<small>${t('已过期','Past')}</small>`:''}</th><td>${num(row.baseline.water)}</td><td>${num(row.adjusted?.water)}</td><td>${num(row.caps.water)}</td>
      <td>${num(row.baseline.labour)} / ${num(row.adjusted?.labour)}</td><td>${num(row.caps.labour)}</td></tr>`).join('')}</tbody></table></div></details>
      <details><summary>${t('当时已知的资源记录','Resource evidence known at that date')}</summary><ul>
      ${run.evidence.map(row=>`<li>${esc(row.period)} · ${marks[row.metric]} · ${num(row.value)} ${METERS[row.metric]} ·
      ${row.knownOn} · ${kind(row.kind)} · ${esc(row.source)}</li>`).join('') || '<li>—</li>'}</ul></details></section>`;
  }

  function shortageStyle(row) {
    return row.caps.water!=null && row.baseline.water>row.caps.water ? 'twin-excess' : 'twin-baseline';
  }

  function formFields(actual=false) {
    return `<label>${t('资源','Resource')}<select name="metric">${metrics}</select></label>
      ${selectMonth()}<label>${actual?t('记录日期','Recorded on'):t('可用日期','Available on')}<input name="day" type="date" required></label>
      <label>${actual?t('记录值','Reported value'):t('资源上限','Capacity limit')}<input name="value" type="number" step="any" min="0" required></label>
      <label>${t('数据类型','Evidence type')}<select name="kind">${choices((actual?['example','measured']:['allocation','forecast','example']).map(key=>[key,kind(key)]))}</select></label>
      <label>${source}<input name="source" maxlength="400" required></label>`;
  }

  function records(run) {
    const actuals=state.actuals.filter(row=>row.runId===opened);
    const rowText=row=>{
      const value=run.monthly.find(month=>month.label===row.period)[row.option][row.metric], unit=METERS[row.metric];
      return `<li>${row.period} · ${marks[row.option]} · ${marks[row.metric]} · ${kind(row.kind)}
      <p>${t('计划','Planned')} ${num(value)} ${unit} · ${t('记录','Reported')} ${num(row.value)} ${unit} ·
      ${t('记录减计划','Reported minus planned')} <strong>${num(row.value-value)} ${unit}</strong></p>
      <small>${row.measuredOn} · ${esc(row.source)}</small></li>`;
    };
    return `<div class="twin-columns"><section class="card"><h2>${t('追加资源记录','Add resource evidence')}</h2>
      <form data-twin-form="record">${formFields()}<button>${t('追加记录','Add record')}</button></form>
      <details><summary>${t('记录历史','Record history')} (${state.records.length})</summary><ul>
      ${state.records.map(row=>`<li>${row.period} · ${marks[row.metric]} · ${num(row.value)} ${METERS[row.metric]} ·
        ${row.knownOn} · ${kind(row.kind)} · ${esc(row.source)}</li>`).join('') || '<li>—</li>'}</ul></details></section>
      <section class="card"><h2>${t('快照与执行反馈','Snapshots and execution feedback')}</h2>
      <label>${t('查看快照','View snapshot')}<select data-twin-snapshot><option value="">${t('当前计算','Current calculation')}</option>
      ${state.runs.map(row=>`<option value="${row.id}" ${opened===row.id?'selected':''}>${row.input.asOf} · ${row.id.slice(0,8)}</option>`).join('')}
      </select></label>${opened?`<form data-twin-form="actual">
        <label>${t('采用的方案','Implemented plan')}<select name="option">${choices([['baseline',marks.baseline],...(run?.adjusted?[['adjusted',marks.adjusted]]:[])])}</select></label>
        ${formFields(true)}<button>${t('保存反馈','Save feedback')}</button></form>
        ${actuals.length?`<ul>${actuals.map(rowText).join('')}</ul>`:''}`:
        `<p>${t('选择已保存的快照，录入对应月份的执行记录。','Select a saved snapshot to record what happened in a month.')}</p>`}
      </section></div>`;
  }

  function render() {
    if (!host.isConnected) return;
    let run;
    try {run=requestedRun()?.result ?? replay(state,asOf);}
    catch(error) {failure=true; notice=errors[error.message] ?? t('当前输入无法计算。','This input could not be evaluated.');}
    host.innerHTML=`<header><h1>${title}</h1><p>${esc(label(state.project.name))}</p>
      <p>${t('按当时已知的数据比较剩余活动。默认案例使用文献系数和假设配额，采用 FarmSTEPS 兼容模型。','Compare remaining activities using evidence known at the time. The default example uses published coefficients, synthetic limits and the FarmSTEPS-compatible model.')}</p></header>
      <div class="twin-controls"><button type="button" data-twin="export">${t('导出工作区','Export workspace')}</button>
      <label>${t('导入快照工作区或模型项目','Import workspace or model project')}<input type="file" data-twin-import accept=".json,application/json"></label>
      <a href="./docs/research/CASE_VILLAGE_DIGITAL_TWIN.md">${t('研究设计','Research design')}</a></div>
      <div class="twin-controls"><label>${t('决策日期','Decision date')}<input data-twin-date type="date" value="${esc(asOf)}"></label>
      <button type="button" data-twin="replay">${t('重放','Replay')}</button>
      ${isDemo()? `<button type="button" data-twin="before">${t('示例：修订前','Example before revision')}</button>
      <button type="button" data-twin="after">${t('示例：修订后','Example after revision')}</button>`:''}
      <button type="button" data-twin="freeze" class="primary">${t('保存本次决策快照','Save decision snapshot')}</button></div>
      <p class="${failure?'notice error':''}" role="status">${esc(notice)}</p>${run?report(run):''}${records(run)}`;
  }

  async function change(action) {
    if (busy) return;
    busy=true; failure=false; notice='';
    try {await action();}
    catch(error) {failure=true; notice=errors[error.message] ?? t('处理失败，请检查文件、日期或数值。','Check the file, dates and values.');}
    finally {busy=false; render();}
  }

  function save(next) {
    if (corrupt!==null) throw new Error('snapshot');
    const encoded=JSON.stringify(next);
    if (new TextEncoder().encode(encoded).length>LIMIT) throw new Error('size');
    state=next;
    try {localStorage.setItem(STORAGE,encoded);}
    catch {failure=true; notice=t('本地保存失败，请导出工作区。','Local save failed. Export the workspace.');}
  }

  host.onclick=event=>{
    const control=event.target.closest('[data-twin],[data-twin-month]');
    if (!control) return;
    change(async ()=>{
      if (control.dataset.twinMonth) {month=control.dataset.twinMonth;return;}
      const action=control.dataset.twin;
      if (action==='export') {download('FarmSystem-village-replay.json',corrupt??JSON.stringify(state,null,2));return;}
      const decision=action==='before'?demoDates[0]:action==='after'?demoDates[1]:host.querySelector('[data-twin-date]').value;
      const run=action==='freeze'?await freeze(state,decision):null;
      if (!run) replay(state,decision);
      if (!host.isConnected) return;
      if (run && !state.runs.some(row=>row.id===run.id)) {
        if (state.runs.length>=12) throw new Error('size');
        save({...state,runs:[...state.runs,run]});
      }
      asOf=decision; opened=run?.id??'';
      if (run&&!failure) notice=t('决策快照已保存。','Decision snapshot saved.');
    });
  };
  host.onchange=event=>{
    const input=event.target;
    if (input.matches('[data-twin-snapshot]')) change(()=>{
      opened=input.value;
      const saved=requestedRun();
      if (saved) {
        asOf=saved.input.asOf;
        const firstConstrained=saved.result.monthly.find(row=>row.caps.water!=null || row.caps.labour!=null);
        if (firstConstrained) month=firstConstrained.label;
      }
    });
    if (input.matches('[data-twin-chart-month]')) change(()=>{month=input.value;});
    if (input.matches('[data-twin-import]') && input.files[0]) change(async ()=>{
      if (input.files[0].size>LIMIT) throw new Error('size');
      const raw=JSON.parse(await input.files[0].text());
      const next=raw.schema==='FarmSystemDesign.FarmSTEPS.Workspace.v1' ?
        emptyWorkspace(validateTwinProject(raw)) : await readWorkspace(raw);
      if (!host.isConnected) return;
      if ((state.runs.length || state.actuals.length || state.records.some(row=>row.kind!=='example') || corrupt!==null) &&
          !window.confirm(t('导入会替换本地工作区，请先备份。是否导入？','Import will replace the local workspace. Continue after making a backup?'))) return;
      const original=corrupt;
      corrupt=null;
      try {save(next);} catch(error) {corrupt=original;throw error;}
      asOf=state.project.planning.start; month=asOf.slice(0,7); opened='';
      if (!failure) notice=t('工作区已导入。','Workspace imported.');
    });
  };
  host.onsubmit=event=>{
    const form=event.target;
    if (!form.dataset.twinForm) return;
    event.preventDefault();
    change(()=>{
      const values=Object.fromEntries(new FormData(form));
      if (!values.value.trim()) throw new Error('record');
      const row={...values,id:uid(),value:Number(values.value)};
      if (form.dataset.twinForm==='record') {
        if (state.records.length>=250) throw new Error('size');
        save(addRecord(state,{...row,owner:'holding',knownOn:row.day}));
      } else {
        if (state.actuals.length>=250) throw new Error('size');
        save(addActual(state,{...row,runId:opened,measuredOn:row.day}));
      }
      if (!failure) notice=t('已保存。','Saved.');
    });
  };

  host.innerHTML=`<h1>${title}</h1><p>${t('正在读取工作区…','Loading workspace…')}</p>`;
  try {
    const raw=localStorage.getItem(STORAGE);
    if (raw) {
      corrupt=raw;
      state=await readWorkspace(JSON.parse(raw));
      corrupt=null;
      if (!isDemo()) {asOf=state.project.planning.start;month=asOf.slice(0,7);}
    }
  } catch {
    failure=true;
    notice=t('无法读取先前的工作区。请先导出原文件，当前显示示例。','The stored workspace could not be read. Export the original file. The example is displayed.');
  }
  render();
}
