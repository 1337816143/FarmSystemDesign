import {day, timeline, validateProject, searchPlans, baselinePlan} from '../farmsteps/model.js';
import {literatureExample} from '../farmsteps/fixtures.js';
import {FARMSTEPS_IDENTITY} from '../farmsteps/identity.generated.js';
import {canonicalJSON, sha256JSON} from '../frozen-run.js';

export const SCHEMA = 'FarmSystemDesign.VillageReplay.v1';
export const METERS = {water: 'm³', labour: 'h'};
const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const label = (value, limit) => typeof value === 'string' && value.trim() && value.length <= limit;
const amount = value => Number.isFinite(value) && value >= 0;

export function emptyWorkspace(project = literatureExample()) {
  if (project.planning.years !== 1) project = {...project, planning: {...project.planning, years: 1}};
  return {schema: SCHEMA, project, records: [], runs: [], actuals: []};
}

export function demoWorkspace() {
  const state = emptyWorkspace();
  state.project.name = {zh:'示例经营主体 · 两块田', en:'Example holding · two plots'};
  const records = [
    {id:'supply-before', period:'2028-07', knownOn:'2027-09-15', value:1100},
    {id:'supply-revised', period:'2028-07', knownOn:'2028-03-20', value:650},
  ];
  state.records = records.map(record => ({...record, metric:'water', kind:'example',
    source:'Synthetic allocation scenario', owner:'holding'}));
  return state;
}

export function validateTwinProject(project) {
  const valid = validateProject(project);
  if (valid.planning.years !== 1 || !valid.planning.start.endsWith('-01')) throw new Error('horizon');
  for (const [id, unit] of Object.entries({...METERS, grossMargin:'USD'})) {
    if (!valid.metrics.some(metric => metric.id === id && metric.unit === unit)) throw new Error('units');
  }
  return valid;
}

export function addRecord(state, record) {
  const {id, period, knownOn, metric, kind, source, value, owner} = record ?? {};
  if (!identifier(id) || !Object.hasOwn(METERS, metric) || !['example','allocation','forecast'].includes(kind) ||
      !label(source, 400) || !amount(value) || owner !== 'holding') throw new Error('record');
  day(knownOn);
  if (!timeline(state.project).months.some(month => month.label === period) ||
      state.records.some(row => row.id === id || (row.metric === metric && row.period === period && row.knownOn === knownOn))) {
    throw new Error('record-conflict');
  }
  return {...state, records:[...state.records, {id, period, knownOn, metric, kind, source, value, owner}]};
}

export function replay(state, asOf) {
  const cutoff = day(asOf);
  const project = validateTwinProject(state.project);
  const calendar = timeline(project);
  if (cutoff >= calendar.end) throw new Error('cutoff');
  const effective = new Map();
  for (const record of state.records) {
    if (record.knownOn > asOf) continue;
    const key = record.metric + '/' + record.period;
    if (!effective.has(key) || effective.get(key).knownOn < record.knownOn) effective.set(key, record);
  }
  for (const record of effective.values()) {
    const month = calendar.months.find(month => month.label === record.period);
    // A later notice may describe a past month. Retain it in evidence, and
    // only use capacities for months still open at the decision date.
    if (month.end > cutoff) project.capacities[record.metric][month.month] = record.value;
  }
  // Separate replay from resource entries in the past. Whole-month usage is
  // modelled, without prorating a cap when the decision is mid-month.
  for (const month of calendar.months) if (month.end <= cutoff) {
    for (const metric of Object.keys(METERS)) project.capacities[metric][month.month] = null;
  }
  const past = events => events.filter(event => day(event.start) < cutoff)
    .map(({activityId,start,end}) => [activityId,start,end]).sort();
  const baseline = baselinePlan(project);
  const lock = new Map(project.plots.map(plot => [plot.id, canonicalJSON(past(baseline.schedules[plot.id]))]));
  const search = searchPlans(project, {allowSequence:(plot, events) => canonicalJSON(past(events)) === lock.get(plot.id)});
  const adjusted = search.frontier[0] ?? null;
  return {
    asOf, engine: FARMSTEPS_IDENTITY, evidence:[...effective.values()],
    complete:search.complete, evaluated:search.evaluated, feasible:search.feasible,
    baseline:search.baseline, adjusted,
    monthly:search.baseline.result.monthly.map(({label,month,start,end,water,labour}, index) => ({
      label, past:end <= cutoff, withinMonth:start < cutoff && cutoff < end,
      caps:Object.fromEntries(Object.keys(METERS).map(metric => [metric,project.capacities[metric][month]])),
      baseline:{water,labour},
      adjusted:adjusted ? {water:adjusted.result.monthly[index].water,labour:adjusted.result.monthly[index].labour} : null,
    })),
  };
}

export async function freeze(state, asOf) {
  const run = replay(state, asOf);
  const input = structuredClone({project:state.project, records:state.records.filter(record => record.knownOn <= asOf), asOf});
  const id = await sha256JSON('FarmSystem.VillageReplay.Input.v1', {input, engine:run.engine});
  return {id, input, result:run};
}

export function addActual(state, row) {
  const {id, runId, period, metric, value, measuredOn, source, option, kind} = row ?? {};
  const run = state.runs.find(run => run.id === runId);
  const month = run?.result.monthly.find(month => month.label === period);
  day(measuredOn);
  if (!identifier(id) || !month || measuredOn.slice(0,7) <= period || measuredOn < run.input.asOf ||
      !Object.hasOwn(METERS,metric) || !amount(value) || !label(source,400) ||
      !['baseline','adjusted'].includes(option) || !month[option] ||
      !['measured','example'].includes(kind) || state.actuals.some(actual => actual.id === id ||
        actual.runId === runId && actual.period === period && actual.metric === metric && actual.option === option && actual.measuredOn === measuredOn)) {
    throw new Error('actual');
  }
  return {...state, actuals:[...state.actuals, {id,runId,period,metric,value,measuredOn,source,option,kind}]};
}

export async function readWorkspace(raw) {
  if (raw?.schema !== SCHEMA || !Array.isArray(raw.records) || raw.records.length > 250 ||
      !Array.isArray(raw.runs) || raw.runs.length > 12 || !Array.isArray(raw.actuals) || raw.actuals.length > 250) throw new Error('schema');
  let state = emptyWorkspace(validateTwinProject(raw.project));
  for (const record of raw.records) state = addRecord(state, record);
  for (const saved of raw.runs) {
    if (canonicalJSON(saved.input.project) !== canonicalJSON(state.project)) throw new Error('snapshot');
    if (!Array.isArray(saved.input.records) || saved.input.records.length>250) throw new Error('snapshot');
    let input = emptyWorkspace(state.project);
    for (const record of saved.input.records) {
      const original = state.records.find(row=>row.id===record.id);
      if (!original || canonicalJSON(original)!==canonicalJSON(record) || record.knownOn>saved.input.asOf) throw new Error('snapshot');
      input = addRecord(input, record);
    }
    const rebuilt = await freeze(input, saved.input.asOf);
    // v0.1.0 snapshots bind the old source identity into their IDs. Allow only
    // that exact manifest and only when the entire result still reproduces.
    if (rebuilt.id !== saved.id && saved.result?.engine &&
        await sha256JSON('FarmSystem.VillageReplay.LegacyEngine.v1', saved.result.engine) ===
          'aec54d8294ffb3df1f030ec8e754aaea45702032034f4baed325636f3b36ed62') {
      const engine = structuredClone(saved.result.engine);
      rebuilt.id = await sha256JSON('FarmSystem.VillageReplay.Input.v1', {input:rebuilt.input, engine});
      rebuilt.result.engine = engine;
    }
    if (rebuilt.id !== saved.id || canonicalJSON(rebuilt.result) !== canonicalJSON(saved.result) ||
        state.runs.some(run => run.id === saved.id)) throw new Error('snapshot');
    state.runs.push(rebuilt);
  }
  for (const row of raw.actuals) state = addActual(state, row);
  return state;
}
