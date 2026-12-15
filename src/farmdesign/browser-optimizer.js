/**
 * Browser-only, reduced search. It neither loads a FarmDESIGN binary nor
 * claims an identical algorithm or whole-farm feasibility. See the method note.
 * Groot, Oomen & Rossing (2012), §2.3, doi:10.1016/j.agsy.2012.03.012;
 * Farm DESIGN Manual 4.21.7 §§4.3, 7.1–7.5, pp. 78–79.
 */
export const SUPPORTED_METRICS = Object.freeze([
  'EconResults.CropProductionValue', 'EconResults.CropOperatingCosts',
  'EconResults.CropValueLessDirectCosts', 'Labour.TotalRequired',
  'Labour.HouseholdLeisureTime', 'Labour.RegularSurplus', 'Labour.CasualSurplus',
  'WaterUse.WaterRequired', 'Areas.Shannon', 'Areas.Margalef',
  'NutrientFlows.FertilizerN', 'NutrientFlows.FertilizerP', 'NutrientFlows.FertilizerK'
]);
export const SEARCH_DEFAULTS = Object.freeze({
  population: 12, generations: 5, F: 0.15, CR: 0.85, seed: 1701, relative: false
});
const ENGINE = 'FarmSystemDesign browser area exploration';
const VERSION = '0.1.0';
const fail = (id, detail = '') => {
  const error = new Error(detail ? id + ': ' + detail : id);
  error.code = id;
  throw error;
};
const finite = Number.isFinite;
const sum = a => a.reduce((s, v) => s + v, 0);
const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const abortIf = signal => {
  if (signal?.aborted) throw new DOMException('Search aborted', 'AbortError');
};
function inRange(name, v, min, max, integer = false) {
  if (!finite(v) || v < min || v > max || (integer && !Number.isInteger(v))) {
    fail('OUT_OF_RANGE', name);
  }
  return v;
}

// Only the source case's declared area decisions are eligible. No table names,
// field references, or row identities from a request are trusted as write targets.
export function areaVariables(document) {
  const rows = document?.tables?.RCR, definitions = document?.optimization?.variables;
  if (!Array.isArray(rows) || !Array.isArray(definitions)) return [];
  const allowed = definitions.filter(d => d && d.EntityType === 'RotationCrop' &&
    d.Variable === 'Area' && (d.CasID === undefined || d.CasID === document.farmId));
  const counts = new Map();
  for (const r of rows) if (r) counts.set(r.RcrID, (counts.get(r.RcrID) || 0) + 1);
  return rows.flatMap((r, row) => {
    if (!r || !Number.isSafeInteger(r.RcrID) || !Number.isSafeInteger(r.RotID) ||
        !finite(r.Area) || r.Area < 0 || counts.get(r.RcrID) !== 1) return [];
    const defs = allowed.filter(d => d.ObjID === r.RcrID);
    if (defs.length !== 1) return [];
    const d = defs[0];
    if (!finite(d.Minimum) || !finite(d.Maximum) || d.Minimum < 0 ||
        d.Minimum > d.Maximum || d.ExactUse) return [];
    return [{table: 'RCR', row, field: 'Area', min: d.Minimum, max: d.Maximum,
      name: String(r.Name ?? r.RcrID), rotId: r.RotID, rcrId: r.RcrID, value: r.Area}];
  });
}

function settings(options) {
  const {population, generations, F, CR, seed, relative} = {...SEARCH_DEFAULTS, ...options};
  inRange('population', population, 4, 40, true);
  inRange('generations', generations, 1, 40, true);
  inRange('F', F, 0, 2);
  inRange('CR', CR, 0, 1);
  inRange('seed', seed, 0, 0xffffffff, true);
  if (typeof relative !== 'boolean') fail('INVALID_RELATIVE');
  return {population, generations, F, CR, seed, relative};
}

function validateDecisions(document, requests) {
  if (!Array.isArray(requests) || requests.length < 2 || requests.length > 64) {
    fail('SELECT_2_TO_64_AREAS');
  }
  const allowed = new Map(areaVariables(document).map(v => [v.row, v]));
  const seen = new Set();
  const vars = requests.map(v => {
    const a = allowed.get(v?.row);
    if (!a || v.table !== 'RCR' || v.field !== 'Area' || seen.has(a.row) ||
        (v.rcrId !== undefined && v.rcrId !== a.rcrId) ||
        (v.rotId !== undefined && v.rotId !== a.rotId) ||
        (v.value !== undefined && v.value !== a.value) || v.ExactUse || v.exactUse) {
      fail('INVALID_OR_STALE_AREA', String(v?.row));
    }
    seen.add(a.row);
    const min = inRange('minimum', v.min, a.min, a.max);
    const max = inRange('maximum', v.max, min, a.max);
    if (a.value < min || a.value > max) fail('INITIAL_AREA', a.name);
    return {...a, min, max};
  });
  if (vars.some(v => v.rotId !== vars[0].rotId)) fail('MIXED_ROTATIONS');
  const total = sum(vars.map(v => v.value));
  if (!finite(total) || !finite(sum(vars.map(v => v.max))) ||
      vars.filter(v => v.max > v.min).length < 2 ||
      total <= sum(vars.map(v => v.min)) || total >= sum(vars.map(v => v.max))) {
    fail('NO_ROOM_TO_REALLOCATE');
  }
  return vars;
}

function validateMetrics(items, isConstraint = false) {
  if (!Array.isArray(items) || (!isConstraint && !items.length)) fail('INVALID_METRICS');
  const seen = new Set();
  return items.map(item => {
    const key = item?.key;
    if (!SUPPORTED_METRICS.includes(key) || seen.has(key)) fail('INVALID_METRIC', String(key));
    seen.add(key);
    if (isConstraint) {
      const {min, max} = item;
      if ((min == null && max == null) || (min != null && !finite(min)) ||
          (max != null && !finite(max)) || (min != null && max != null && min > max)) {
        fail('INVALID_CONSTRAINT', key);
      }
      return {key, min: min ?? null, max: max ?? null};
    }
    if (!['min', 'max'].includes(item.direction)) fail('INVALID_DIRECTION', key);
    return {key, direction: item.direction};
  });
}

// Explicit 32-bit deterministic PRNG for replay, not the author's RNG.
function randomSource(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

// Manual 4.21.7, p.58. The final clip handles floating-point overshoot only.
// F=0 cannot overshoot when all three donor vectors obey their bounds.
export function backFold(x, lo, hi, F) {
  if (![x, lo, hi, F].every(finite) || lo > hi || F < 0 || F > 2) fail('INVALID_FOLD');
  if (x >= lo && x <= hi) return x;
  if (F === 0) fail('INVALID_ZERO_FOLD');
  const bound = x < lo ? lo : hi;
  return clip(bound - (x - bound) / F, lo, hi);
}

// A browser-specific *stricter* land condition, not an assumption about
// native SumArea tolerances. Project onto the box at the selected fixed sum.
function equalArea(values, vars, total) {
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < vars.length; i++) {
    low = Math.min(low, vars[i].min - values[i]);
    high = Math.max(high, vars[i].max - values[i]);
  }
  if (sum(values) === total) return values;
  const move = delta => values.map((x, i) => clip(x + delta, vars[i].min, vars[i].max));
  for (let iter = 0; iter < 64; iter++) {
    const mid = low / 2 + high / 2;
    if (sum(move(mid)) < total) low = mid;
    else high = mid;
  }
  const answer = move(high);
  for (let i = 0; i < answer.length; i++) {
    const residual = total - sum(answer);
    if (!residual) break;
    answer[i] = clip(answer[i] + residual, vars[i].min, vars[i].max);
  }
  if (answer.some(x => !finite(x)) ||
      Math.abs(sum(answer) - total) > 1e-12 * Math.max(1, total)) fail('AREA_REPAIR');
  return answer;
}

function directionValue(objective, scores) {
  return objective.direction === 'max' ? scores[objective.key] : -scores[objective.key];
}

function dominates(a, b, objectives) {
  let better = false;
  for (const o of objectives) {
    const x = directionValue(o, a.scores), y = directionValue(o, b.scores);
    if (x < y) return false;
    if (x > y) better = true;
  }
  return better;
}

function ranges(vectors) {
  return vectors[0].map((_, k) => {
    let lo = Infinity, hi = -Infinity;
    for (const v of vectors) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); }
    const width = hi - lo;
    if (!finite(width)) fail('NONFINITE_RANGE');
    return width;
  });
}
function distance(x, y, widths) {
  return Math.hypot(...x.map((v, i) => widths[i] ? (v - y[i]) / widths[i] : 0));
}

// Independent tie policy: compare nearest-neighbour distances in objective
// space after within-front range scaling. Constant objectives contribute zero.
function crowd(front, objectives) {
  const vectors = front.map(t => objectives.map(o => t.scores[o.key]));
  const widths = ranges(vectors);
  for (let i = 0; i < front.length; i++) {
    let nearest = Infinity;
    for (let j = 0; j < front.length; j++) if (i !== j) {
      nearest = Math.min(nearest, distance(vectors[i], vectors[j], widths));
    }
    front[i].crowding = front.length === 1 ? 0 : nearest;
  }
}

function rankPool(pool, objectives, baseline, relative) {
  let remaining = pool.filter(a => a.feasible);
  let rank = 1;
  while (remaining.length) {
    const front = remaining.filter(a => !remaining.some(b => dominates(b, a, objectives)));
    for (const a of front) a.rank = relative && rank === 1 &&
      objectives.every(o => directionValue(o, a.scores) > directionValue(o, baseline.scores))
      ? 0 : rank;
    // Relative rank 0 and the remainder of rank 1 are separate tie groups.
    if (relative && rank === 1) {
      for (const r of [0, 1]) {
        const group = front.filter(p => p.rank === r);
        if (group.length) crowd(group, objectives);
      }
    } else crowd(front, objectives);
    const done = new Set(front);
    remaining = remaining.filter(x => !done.has(x));
    rank++;
  }
}

function preferred(trial, parent) {
  if (trial.feasible !== parent.feasible) return trial.feasible;
  if (!trial.feasible) return trial.failed.length < parent.failed.length;
  if (trial.rank !== parent.rank) return trial.rank < parent.rank;
  return trial.crowding > parent.crowding;
}

function archivePoint(archive, point, objectives) {
  if (!point.feasible || archive.some(other => dominates(other, point, objectives) ||
      other.values.every((x, i) => x === point.values[i]))) return archive;
  const keep = archive.filter(other => !dominates(point, other, objectives));
  keep.push(point);
  return keep;
}

function propose(population, targetIndex, variables, config, rand, total) {
  const donors = [];
  while (donors.length < 3) {
    const j = Math.floor(rand() * population.length);
    if (j !== targetIndex && !donors.includes(j)) donors.push(j);
  }
  const [a, b, c] = donors.map(i => population[i].values);
  const target = population[targetIndex].values;
  const raw = target.map((x, k) => {
    if (rand() >= config.CR) return x;
    const mutant = c[k] + config.F * (a[k] - b[k]);
    return backFold(mutant, variables[k].min, variables[k].max, config.F);
  });
  return equalArea(raw, variables, total);
}

function asDocument(base, variables, values) {
  const RCR = base.tables.RCR.slice();
  variables.forEach((v, i) => { RCR[v.row] = {...RCR[v.row], Area: values[i]}; });
  return {...base, tables: {...base.tables, RCR}};
}

function collectMetrics(result, keys, units) {
  if (!Array.isArray(result?.metrics)) fail('ACCOUNTING_RESULT_MISSING');
  const scores = {};
  for (const k of keys) {
    const found = result.metrics.filter(m => m.key === k);
    const m = found[0];
    if (found.length !== 1 || m.status !== 'finite' || !finite(m.value)) fail('METRIC_UNAVAILABLE', k);
    if (typeof m.unit !== 'string' || !m.unit.trim()) fail('MISSING_UNIT', k);
    if (Object.hasOwn(units, k) && units[k] !== m.unit) fail('UNIT_CHANGED', k);
    units[k] = m.unit;
    scores[k] = m.value;
  }
  return scores;
}

// Audit the source's *baseline* area rules without treating all similarly
// named OUV fields as equivalent. A field, a rotation and the farm differ.
export function checkBaselineAreas(document) {
  const rows = document.tables?.RCR || [];
  const rotations = document.tables?.ROT;
  return (document.optimization?.indicators || []).filter(d =>
    d?.Constrain && d.EntityType === 'SumArea' && d.Variable === 'Area' &&
    (d.CasID === undefined || d.CasID === document.farmId)
  ).map(d => {
    const scope = d.ObjName;
    const matches = rotations?.filter(r => r.Name === scope) ?? [];
    // If a rotation is named "Farm" the pointer could be ambiguous.
    const selected = scope === 'Farm' && !matches.length ? rows :
      typeof scope === 'string' && scope.trim() && scope !== 'Farm' && matches.length === 1 ? rows.filter(r => r.RotID === matches[0].RotID) : [];
    const area = selected.length && selected.every(r => finite(r.Area) && r.Area >= 0)
      ? sum(selected.map(r => r.Area)) : null;
    const {Minimum: min, Maximum: max} = d;
    const known = finite(area) && finite(min) && finite(max) && min <= max;
    // Area sums are real-valued; tolerate only machine round-off at the ends.
    const tol = known ? 1e-12 * Math.max(1, area) : 0;
    return {scope, min, max, unit: 'ha', value: finite(area) ? area : null,
      withinRange: known ? area >= min - tol && area <= max + tol : null};
  });
}

// Pearson r on this run's unique non-dominated archive, not a causal estimate.
// Return null rather than zero when either column is constant or n < 2.
function pearson(x, y) {
  if (x.length < 2) return null;
  const center = v => {
    const min = Math.min(...v), range = Math.max(...v) - min;
    if (!finite(range) || !range) return null;
    const scaled = v.map(n => (n - min) / range);
    const mean = sum(scaled) / v.length;
    return scaled.map(n => n - mean);
  };
  const a = center(x), b = center(y);
  if (!a || !b) return null;
  const norm = Math.hypot(...a) * Math.hypot(...b);
  return norm ? clip(sum(a.map((v, i) => v * b[i])) / norm, -1, 1) : null;
}

function diagnosticReport(population, archive, objectives, variables, constraints, failures,
  evaluations, baseline, relative, rangesTested, generations) {
  rankPool(population, objectives, baseline, relative);
  return {
    constraints: constraints.map(c => ({...c, tested: evaluations, failed: failures[c.key]})),
    // Final population includes repeated and rejected-by-constraints members.
    // It is not the archive across generations returned in candidates.
    finalPopulation: population.map(p => ({values: p.values, scores: p.scores, feasible: p.feasible,
      failed: p.failed, rank: p.rank ?? null, nearestWithinRank: p.crowding ?? null})),
    generations,
    objectiveRanges: objectives.map(({key}) => {
      const {min,max} = rangesTested[key];
      return {key, min, max, constant: max - min <= 1e-12 * Math.max(1, Math.abs(min), Math.abs(max))};
    }),
    correlations: objectives.flatMap(o => {
      const scores = archive.map(p => p.scores[o.key]);
      return variables.map((v, i) => ({objective:o.key, rcrId:v.rcrId, n:archive.length,
        pearson:pearson(scores, archive.map(p => p.values[i]))}));
    })
  };
}

function coverageFor(document, variables) {
  const native = document.optimization;
  return {
    scope: 'fixed-rotation-area-subset', baselineAreaChecks: checkBaselineAreas(document),
    originalRuntime: false, originalParity: false, wholeFarmFeasibility: false,
    totalNativeDecisions: native.variables.length, selectedAreaDecisions: variables.length,
    untestedNativeConstraints: (native.indicators || []).filter(v => v.Constrain)
      .map(v => [v.EntityType, v.ObjName, v.Variable].join(':')),
    nativeObjectiveKeys: (native.indicators || []).filter(v => v.Objective)
      .map(v => [v.EntityType, v.ObjName, v.Variable].join(':'))
  };
}

/**
 * Only the source area totals and explicitly requested constraints are checked, never silently
 * interpreting a native pointer as a matching accounting output.
 * Documents share immutable unchanged tables from one detached project snapshot.
 * Clone the selected document before editing it in a new workbench.
 */
export async function optimizeBrowser(document, options, {onProgress, signal, evaluate} = {}) {
  abortIf(signal);
  if (!options || typeof options !== 'object') fail('MISSING_OPTIONS');
  const config = settings(options);
  const variables = validateDecisions(document, options.variables);
  const objectives = validateMetrics(options.objectives);
  const constraints = validateMetrics(options.constraints ?? [], true);
  const keys = new Set([...objectives, ...constraints].map(v => v.key));
  const original = variables.map(v => v.value);
  const total = sum(original);
  const base = structuredClone(document);
  const coverage = coverageFor(base, variables);
  // Fixed area within one rotation preserves each verified rotation and farm
  // sum. An unresolvable pointer must not silently pass the starting gate.
  for (const {scope, value, min, max, withinRange} of coverage.baselineAreaChecks) {
    if (withinRange == null) fail('AREA_SCOPE_UNKNOWN', String(scope ?? '?'));
    if (!withinRange) fail('INITIAL_AREA_CONSTRAINT',
      String(scope) + ' ' + Number(value.toPrecision(12)) + ' ha [' + min + ', ' + max + ']');
  }
  const rand = randomSource(config.seed);
  const accountant = evaluate ?? (await import('./accounting.js')).evaluateAccounting;
  if (typeof accountant !== 'function') fail('ACCOUNTING_UNAVAILABLE');
  const warnings = new Set([
    'Independent browser search: source area totals, declared area decisions and selected metric bounds were checked.',
    'The source farm’s other objectives, feed, nutrient, budget and other native constraints were not reproduced.'
  ]);
  const units = {};
  const failures = Object.fromEntries(constraints.map(c => [c.key, 0]));
  const rangesTested = Object.fromEntries(objectives.map(o => [o.key, {min: Infinity, max: -Infinity}]));
  const generations = [];
  let evaluations = 0, feasible = 0, archive = [], baseline;
  let accountingEngine, accountingVersion;
  async function assess(values) {
    abortIf(signal);
    const result = await accountant(asDocument(base, variables, values));
    abortIf(signal);
    if (evaluations === 0) {
      accountingEngine = result?.engine;
      accountingVersion = result?.engineVersion;
    } else if (result?.engine !== accountingEngine || result?.engineVersion !== accountingVersion) {
      fail('ACCOUNTING_ENGINE_CHANGED');
    }
    const scores = collectMetrics(result, keys, units);
    for (const {key} of objectives) {
      const range = rangesTested[key];
      range.min = Math.min(range.min, scores[key]);
      range.max = Math.max(range.max, scores[key]);
    }
    for (const warning of (result.warnings || [])) if (typeof warning === 'string') warnings.add(warning);
    const failed = constraints.filter(c => (c.min != null && scores[c.key] < c.min) ||
      (c.max != null && scores[c.key] > c.max)).map(c => c.key);
    for (const k of failed) failures[k]++;
    const point = {scores, values, failed, feasible: !failed.length};
    evaluations++;
    if (point.feasible) feasible++;
    if (!baseline) baseline = point;
    if (!config.relative || objectives.every(o =>
      directionValue(o, point.scores) > directionValue(o, baseline.scores))) {
      archive = archivePoint(archive, point, objectives);
    }
    return point;
  }
  function progress(generation, replacements = 0) {
    const update = {generation, evaluations, feasible, frontier: archive.length, replacements};
    generations.push(update);
    onProgress?.({...update});
    abortIf(signal);
  }
  const first = await assess(original);
  if (first.failed.length) fail('INITIAL_CONSTRAINT', first.failed.join(', '));
  // Seed approximately one fifth of the population with the starting farm,
  // following the *2012 study's* treatment, not a version-wide default.
  const originalCount = Math.max(1, Math.round(config.population * 0.20));
  let population = [first];
  for (let i = 1; i < config.population; i++) {
    const draw = () => variables.map(v => v.min + rand() * (v.max - v.min));
    const values = i < originalCount ? original.slice() : equalArea(draw(), variables, total);
    population.push(await assess(values));
  }
  progress(0);
  for (let generation = 1; generation <= config.generations; generation++) {
    if (generation % 4 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    const trials = [];
    for (let i = 0; i < population.length; i++) {
      trials.push(await assess(propose(population, i, variables, config, rand, total)));
    }
    rankPool([...population, ...trials], objectives, baseline, config.relative);
    population = population.map((p, i) => preferred(trials[i], p) ? trials[i] : p);
    progress(generation, population.filter((p, i) => p === trials[i]).length);
  }
  // Distances use the non-dominated archive plus the input farm as reference.
  const objVector = p => objectives.map(o => p.scores[o.key]);
  const all = [baseline, ...archive];
  const dvrBounds = variables.map(v => v.max - v.min);
  const dvrObserved = ranges(all.map(p => p.values));
  const objObserved = ranges(all.map(objVector));
  const objectives0 = objVector(baseline);
  const candidates = archive.map((p, i) => ({
    id: 'WEB-' + (i + 1),
    document: asDocument(base, variables, p.values),
    scores: p.scores, values: p.values,
    isBaseline: p.values.every((v, k) => v === original[k]),
    distances: {
      DVR_low_upp: distance(p.values, original, dvrBounds),
      DVR_min_max: distance(p.values, original, dvrObserved),
      OBJ: distance(objVector(p), objectives0, objObserved)
    }
  }));
  return {
    engine: ENGINE, engineVersion: VERSION, native: false,
    accountingEngine, accountingVersion,
    algorithm: 'DE/rand/1, binomial crossover, back-folding, fixed area, Pareto ranking',
    generation: config.generations, evaluations, feasible, candidates,
    settings: {...config, originalCount}, units, failures,
    diagnostics: diagnosticReport(population, archive, objectives, variables, constraints,
      failures, evaluations, baseline, config.relative, rangesTested, generations),
    variables, objectives, constraints, coverage, totalArea: total,
    baseline: {scores: baseline.scores, values: original}, warnings: [...warnings]
  };
}
