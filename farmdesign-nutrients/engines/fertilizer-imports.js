/**
 * Annual gross fertilizer imports (FRT only). No field application, losses,
 * farm-produced manure, feed, residues, nutrient balance or GHG estimate.
 * See docs/FARMDESIGN_FERTILIZER_IMPORTS.md for provenance and null policy.
 */
export const FERTILIZER_IMPORTS_VERSION = '0.1.0';
const elements = ['N', 'P', 'K', 'OM'];
const units = {ImportedKg:'kg product/year', ImportedDM:'kg DM/year'};
for (const key of elements) units[key] = 'kg ' + key + '/year';
const quantity = x => Number.isFinite(x) && x >= 0 ? x : null;
const percent = (kg, value) => kg !== null && quantity(value) !== null && value <= 100
  ? quantity(kg * (value / 100)) : null;

function sum(rows, key) {
  if (!rows?.length) return null;
  let total = 0;
  for (const row of rows) {
    if (row[key] === null || !Number.isFinite(total += row[key])) return null;
  }
  return total;
}

function readImports(document) {
  const rows = document?.tables?.FRT;
  if (!Array.isArray(rows)) return {reason:'missing-or-invalid-FRT', rows:null};
  if (!rows.length) return {reason:'no-records', rows:[]};
  if (rows.length > 5000 || !Number.isSafeInteger(document.farmId) || document.farmId <= 0)
    return {reason:'invalid-farm-or-table-size', rows:null};
  const ids = new Set(), quantities = [], zeroDryMatterIds = [];
  for (const r of rows) {
    if (!r || Array.isArray(r) || !Number.isSafeInteger(r.FrtID) || ids.has(r.FrtID) ||
        (Object.hasOwn(r,'FrmID') && r.FrmID !== document.farmId))
      return {reason:'invalid-FRT-identity', rows:null};
    ids.add(r.FrtID);
    const ImportedKg = quantity(r.Amount);
    const ImportedDM = ImportedKg === 0 ? 0 : percent(ImportedKg, r.DMContent);
    if (ImportedKg > 0 && r.DMContent === 0) zeroDryMatterIds.push(r.FrtID);
    const item = {FrtID:r.FrtID, ImportedKg, ImportedDM};
    for (const key of elements)
      item[key] = ImportedKg === 0 ? 0 : percent(ImportedDM, r[key + 'Content']);
    quantities.push(item);
  }
  return {rows:quantities, zeroDryMatterIds};
}

// areaHa is the whole farm area for this year, supplied by the caller.
// This module does not infer area or import volume from any crop schedule.
export function evaluateFertilizerImports(document, areaHa) {
  const input = readImports(document);
  const area = Number.isFinite(areaHa) && areaHa > 0 ? areaHa : null;
  const result = {ByFertilizer:input.rows}, metrics = [];
  function add(key, unit, value, reason) {
    result[key] = value;
    metrics.push({key:'FertilizerImports.' + key, unit, value,
      status:value === null ? 'unavailable' : 'finite', reason:value === null ? reason : null});
  }
  for (const [key,unit] of Object.entries(units)) {
    const total = sum(input.rows, key);
    const issue = input.reason ?? 'missing-or-invalid-input-or-overflow';
    add(key, unit, total, issue);
    const rate = total === null || area === null ? null : quantity(total / area);
    add(key + 'PerHa', unit.replace('/year','/ha/year'), rate,
      total === null ? issue : area === null ? 'invalid-or-unknown-area' : 'rate-overflow');
  }
  return {engineVersion:FERTILIZER_IMPORTS_VERSION, native:false,
    scope:'annual-gross-FRT-imports-only', reference:'FarmDESIGN 4.21.5.0 field metadata',
    areaHa:area, inputStatus:input.rows === null ? 'unavailable' : !input.rows.length ? 'no-records' :
      Object.keys(units).every(k=>result[k] !== null) ? 'reported' : 'incomplete',
    zeroDryMatterIds:input.zeroDryMatterIds ?? [], modules:{FertilizerImports:result}, metrics};
}
