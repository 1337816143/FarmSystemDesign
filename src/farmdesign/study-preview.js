// Separate research calculations, never included in native metrics or area-search settings.
import {canonical,clone,digest} from './document.js';
import {ensureDocument} from './browser-state.js';
import {evaluateHouseholdStudy} from './household-study.js';
import {evaluateCropDigestion} from './crop-digestion.js';
import {evaluateEmissionsComponents} from './emissions-components.js';
import {evaluateFeedStudy} from './feed-study.js';
import {evaluateSoilStudy,verifySoilStudyInput,SOIL_PROFILE} from './soil-balances.js';

export const STUDY_PREVIEW_VERSION='0.1.2-preview';
export const ORIGINAL_REFERENCE_TARGET='4.21.7.0';
export const STUDY_EXPORT_SCHEMA='FarmSystemDesign.FarmDESIGN.StudyPreview';
const rules={household:'StudyBudget.',digestion:'CropDigestion.',emissions:'EmissionsComponents.',soil:'SoilStudy.',feed:'StudyFeed.'};
const eggChoices=['none-at-home','all-at-home'];
const woodChoices=['retain','deduct'];
export const canRunHypothesis=choices=>eggChoices.includes(choices?.eggs)&&woodChoices.includes(choices?.firewood);

export function exactStudyCase(doc,catalog) {
  const reference=catalog?.cases.find(c=>c.farmId===doc.farmId);
  return [79,80].includes(doc.farmId)&&!!reference&&canonical(reference)===canonical(doc);
}
function guardedReport(section,report) {
  if(report.native!==false||!report.scope||!report.engineVersion||
     !Array.isArray(report.metrics)||report.metrics.some(m=>typeof m.key!=='string'||!m.key.startsWith(rules[section])||
       (m.status==='finite'?!Number.isFinite(m.value):m.status!=='unavailable'||m.value!==null))||
     new Set(report.metrics.map(m=>m.key)).size!==report.metrics.length) throw Error('STUDY_OUTPUT');
  return report;
}

export function runStudySections(doc,catalog) {
  ensureDocument(doc);
  return {
    farmId:doc.farmId,
    unchangedPublishedInput:exactStudyCase(doc,catalog),
    household:guardedReport('household',evaluateHouseholdStudy(doc)),
    digestion:guardedReport('digestion',evaluateCropDigestion(doc)),
    emissions:guardedReport('emissions',evaluateEmissionsComponents(doc))
  };
}

function hypothesisDocument(doc,catalog,choices) {
  // This particular sensitivity exercise has a stable, published comparator.
  if(doc.farmId!==80||!exactStudyCase(doc,catalog)||!canRunHypothesis(choices)) throw Error('STUDY_ASSUMPTIONS');
  const scenario=clone(doc);
  const egg=scenario.tables.APR.find(row=>row.AprID===479);
  if(!egg||egg.FullSelfSupply!==true||egg.ToHomeUse!==0||egg.ToAnimals!==0||
     egg.ProductType!=='Egg') throw Error('STUDY_ASSUMPTIONS');
  egg.FullSelfSupply=choices.eggs==='all-at-home';
  // APR.ToHomeUse 1 is a relative weight only when FullSelfSupply is true.
  egg.ToHomeUse=choices.eggs==='all-at-home'?1:0;
  return scenario;
}

export function runStudyHypothesis(doc,catalog,choices) {
  const scenario=hypothesisDocument(doc,catalog,choices);
  const report=guardedReport('household',evaluateHouseholdStudy(scenario,{firewood:choices.firewood}));
  if(!report.metrics.some(metric=>metric.status==='finite')) throw Error('STUDY_ASSUMPTIONS');
  // Fixed keys only. A caller cannot mislabel the hypothetical record or send extra data.
  return {assumptions:{eggs:choices.eggs,firewood:choices.firewood},report};
}

export async function runOptionalStudy(doc,method,origin='unknown') {
  // The UI supplies origin from its own input-loading event, never from a file.
  const input=clone(ensureDocument(doc));
  if(!['soil','feed'].includes(method))throw Error('STUDY_OUTPUT');
  const report=guardedReport(method,method==='soil'
    ?evaluateSoilStudy(input,{profile:SOIL_PROFILE}):evaluateFeedStudy(input));
  const inputEvidence=await verifySoilStudyInput(input,{origin});
  return {report,inputEvidence};
}

export async function exportStudyPreview(doc,catalog,choices=null,optional={}) {
  const input=clone(doc);
  const sections=runStudySections(input,catalog);
  const selected=choices?runStudyHypothesis(input,catalog,choices):null;
  const scenario=selected?hypothesisDocument(input,catalog,selected.assumptions):null;
  const metrics=report=>({engine:report.engine,engineVersion:report.engineVersion,
    nativeExecuted:false,scope:report.scope,metrics:report.metrics,warnings:report.warnings});
  const origin=['bundled','edited','applied','restored','imported'].includes(optional?.origin)?optional.origin:'unknown';
  const [soil,feed]=await Promise.all(['soil','feed'].map(method=>optional?.[method]===true
     ?runOptionalStudy(input,method,origin):null));
  const soilMethod=soil?{...metrics(soil.report),inputEvidence:soil.inputEvidence,profile:soil.report.profile,
    calculationMode:'scenario',referenceManual:soil.report.referenceManual,referenceDataset:soil.report.referenceDataset}:null;
  const feedMethod=feed?{...metrics(feed.report),inputEvidence:feed.inputEvidence,calculationMode:'scenario',
    referenceDataset:feed.report.referenceDataset,rows:feed.report.rows}:null;
  const record={
    schema:STUDY_EXPORT_SCHEMA,schemaVersion:1,version:STUDY_PREVIEW_VERSION,
    farmId:input.farmId,unchangedPublishedInput:sections.unchangedPublishedInput,
    inputDigest:await digest(input),latestOriginalParity:'not-verified',
    originalReferenceTarget:ORIGINAL_REFERENCE_TARGET,referenceTargetParity:'not-verified',
    nativeExecuted:false,searchEligible:false,containsInputTables:false,
    methods:{
      household:{...metrics(sections.household),referenceDataset:sections.household.referenceDataset},
      cropDigestion:{...metrics(sections.digestion),referenceManual:sections.digestion.referenceManual},
      emissions:{...metrics(sections.emissions),referenceManual:sections.emissions.referenceManual,
        historicalGWP:sections.emissions.historicalGWP,excluded:sections.emissions.excluded},
      soil:soilMethod,feed:feedMethod
    },
    hypotheticalHousehold:selected?{
      assumptions:selected.assumptions,sourceAPR:479,scenarioInputDigest:await digest(scenario),
      observation:false,doesNotModifyInput:true,currency:'VND',...metrics(selected.report)
    }:null
  };
  return {...record,contentDigest:await digest(record)};
}
