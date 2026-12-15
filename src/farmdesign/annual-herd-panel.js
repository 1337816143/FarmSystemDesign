import {esc} from '../utils.js';
import {digest,TABLES} from './document.js';
import {annualEligibility} from './annual-structure-panel.js';
import {HERD_DECLARATION,HERD_ENGINE_VERSION,HERD_INDICATORS,HERD_PROFILE,HERD_REFERENCE,HERD_SCOPE,HERD_UNITS} from './annual-herd-contract.js';

const checked=(draft,key)=>Object.hasOwn(draft,key)&&draft[key]==='yes';
const error=code=>Object.assign(Error(code),{code});
const blank=doc=>doc.tables.HMR[0].CasualLaborInput===null;
const gates=(draft,hasBlank)=>checked(draft,'herd-coverage')&&checked(draft,'herd-units')&&
  (!hasBlank||checked(draft,'herd-blank-casual'));
export const emptyHerdAnnual=()=>({draft:Object.create(null),pending:false,run:null,issue:''});

export function herdAnnualDeclaration(doc,draft){
  const issue=annualEligibility(doc);if(issue)throw error(issue);
  if(!checked(draft,'herd-coverage'))throw error('coverage-unconfirmed');
  if(!checked(draft,'herd-units'))throw error('herd-units-unconfirmed');
  if(blank(doc)&&!checked(draft,'herd-blank-casual'))throw error('casual-documentation');
  return {schema:HERD_DECLARATION,scope:HERD_SCOPE,coverage:'complete-annual-document',
    units:{...HERD_UNITS},tableCounts:Object.fromEntries(Object.keys(TABLES).map(k=>[k,doc.tables[k].length])),
    certifiedBlankCasualIds:blank(doc)?[doc.tables.HMR[0].HmrID]:[]};
}
export function refreshHerdAnnualForm(form){
  const draft=Object.fromEntries(new FormData(form));
  form.querySelector('[data-herd-annual-run]').disabled=!gates(draft,!!form.elements.namedItem('herd-blank-casual'));
}
export async function runHerdAnnualTrial(doc,declaration,load=()=>import('./annual-structure.js')){
  const input=structuredClone(doc),claims=structuredClone(declaration);
  const {evaluateAnnualHerdLabour}=await load(),result=evaluateAnnualHerdLabour(input,claims);
  const expected=new Map(input.tables.ANM.map(row=>[row.AnmID,row.AnmNumber]));
  const parents=new Map(input.tables.ARR.map(row=>[row.RepID,row.AnmID]));
  if(result?.profile!==HERD_PROFILE||result?.engineVersion!==HERD_ENGINE_VERSION||result?.native!==false||result?.nativeParity!==false||
      result?.searchEligible!==false||result?.verifiedForEdits!==false||result?.farmId!==input.farmId||
      !Array.isArray(result.warnings)||!Array.isArray(result.metrics)||!Array.isArray(result.cohorts)||
      result.metrics.length!==HERD_INDICATORS.length||result.cohorts.length!==expected.size||
      new Set(result.cohorts.map(r=>r?.animalId)).size!==expected.size||
      HERD_INDICATORS.some(([key,zh,en,unit],i)=>{
        const m=result.metrics[i];
        return m?.key!==key||m.unit!==unit||m.labelZh!==zh||m.labelEn!==en||m.status!=='finite'||
          m.source!==HERD_PROFILE||!Number.isFinite(m.value);
      })||result.cohorts.some(row=>!expected.has(row?.animalId)||row.recordedHeads!==expected.get(row.animalId)||
        row.parentId!==(parents.get(row.animalId)??null)||!Number.isSafeInteger(row.modeledHeads)||row.modeledHeads<0||
        (row.parentId===null&&row.modeledHeads!==row.recordedHeads)))throw error('herd-annual-response');
  // Preserve only approved outputs; the export never carries arbitrary fields
  // from the input, filesystem paths or a pre-existing run.
  return {schema:'FarmSystemDesign.FarmDESIGN.AnnualHerdLabourRun',schemaVersion:1,
    scope:HERD_SCOPE,searchEligible:false,originalReference:HERD_REFERENCE,sourceInputDigest:await digest(input),
    declaration:{schema:HERD_DECLARATION,scope:HERD_SCOPE,coverage:'complete-annual-document',
      units:{...HERD_UNITS},tableCounts:Object.fromEntries(Object.keys(TABLES).map(k=>[k,claims.tableCounts[k]])),
      certifiedBlankCasualIds:[...claims.certifiedBlankCasualIds]},
    result:{engine:'FarmSystemDesign annual herd and labour',engineVersion:HERD_ENGINE_VERSION,
      profile:HERD_PROFILE,native:false,nativeParity:false,verifiedForEdits:false,farmId:input.farmId,
      metrics:result.metrics.map(({key,labelZh,labelEn,unit,value,status,source})=>({key,labelZh,labelEn,unit,value,status,source})),
      cohorts:result.cohorts.map(({animalId,parentId,recordedHeads,modeledHeads})=>({animalId,parentId,recordedHeads,modeledHeads})),
      warnings:result.warnings.filter(code=>Object.hasOwn(NOTICES,code))}};
}
const NOTICES=Object.freeze({
  'modeled-replacement-counts':['后备畜群采用模型头数；原记录头数未改写。','Replacement cohorts use the model counts. Recorded counts are unchanged.'],
  'declared-blank-casual-input-as-zero':['只把本次确认的家庭临时工时空值计为零。','Only the confirmed blank family casual hours were counted as zero.'],
  'signed-accounting-residual':['雇工超过所需工时，或家庭劳力不足时，保留有符号的核算差额。它不表示实际劳动或闲暇时间。','When hiring exceeds demand or family time is insufficient, the signed accounting residual is preserved. It is not observed work or leisure.']
});
const ISSUES=Object.freeze({
  'coverage-unconfirmed':['请确认完整农场年度记录。','Confirm the complete farm-year records.'],
  'herd-units-unconfirmed':['请确认输入单位。','Confirm the input units.'],
  'casual-documentation':['请单独确认家庭临时工时空值的含义。','Confirm the meaning of the blank family casual work field separately.'],
  'replacement-link':['有畜群设置替代率，但缺少后备畜群关系。','A herd with a positive replacement rate has no replacement relation.'],
  'replacement-tie':['计算到半头边界；尚未核定原版取整规则。','The unrounded headcount is at a half-head boundary. Native rounding there is not established.'],
  'complex-replacement':['不支持多级替代、循环替代或同一后备畜群对应多个来源。','Replacement chains, cycles and shared replacement cohorts are outside this scope.'],
  'unsupported-ReplacementRate':['本试算只支持没有另外替代率的后备畜群。','Replacement cohorts must not have a separate replacement rate.'],
  'empty-parent':['后备关系对应的来源畜群须有正头数和替代率。','A linked parent herd needs a positive headcount and replacement rate.'],
  'unsupported-OffFarmLaborInput':['当前只支持未安排农外工时的家庭。','This version only supports zero off-farm labour.'],
  'nonannual-labour':['分时段用工超出此年度核算的范围。','Period-based labour is outside this annual calculation.'],
  'herd-annual-response':['核算未返回完整的指标、单位和头数。','The required metrics, units and counts were not returned.'],
  'herd-annual-load':['畜群与用工计算未加载。','Herd and labour calculation did not load.']
});
const count=(x,lang)=>x.toLocaleString(lang==='zh'?'zh-CN':'en-US',{maximumSignificantDigits:11});
const checkbox=(t,draft,name,zh,en)=>'<label class="bd-annual-check"><input type="checkbox" name="'+name+'" value="yes"'+
  (checked(draft,name)?' checked':'')+'> <span>'+t(zh,en)+'</span></label>';

export function herdAnnualFeedback(state,doc,lang,t){
  if(state.pending)return '<p class="fd-alert" role="status">'+t('正在本地核算…','Calculating locally…')+'</p>';
  if(state.issue){
    const message=Object.hasOwn(ISSUES,state.issue)?ISSUES[state.issue]:
      ['有输入超出此核算范围，未生成结果。','No result: an input is outside the supported scope.'];
    return '<p class="fd-alert error" role="alert" data-herd-annual-issue="'+esc(state.issue)+'">'+t(...message)+'</p>';
  }
  if(!state.run)return '';
  const {metrics,cohorts,warnings}=state.run.result;
  const names=new Map(doc.tables.ANM.map(r=>[r.AnmID,r.Name]));
  const label=id=>esc(names.get(id)||'#'+id);
  return '<section class="fd-panel bd-study-card" data-herd-annual-results aria-labelledby="bd-herd-annual-results">'+
    '<div class="fd-section-heading"><div><span class="fd-kicker">'+t('年尺度 · 独立核算','ANNUAL · INDEPENDENT CALCULATION')+
    '</span><h2 id="bd-herd-annual-results" tabindex="-1">'+t('畜群与用工结果','Herd and labour results')+'</h2></div>'+
    '<button type="button" data-fd-action="herd-annual-export">'+t('导出声明与结果','Export declarations and results')+'</button></div>'+
    (warnings.length?'<ul class="bd-warnings">'+warnings.map(code=>'<li>'+t(...NOTICES[code])+'</li>').join('')+'</ul>':'')+
    '<div data-regular-constraint-slot aria-live="polite"></div>'+
    (cohorts.length?'<details class="bd-study-details" open><summary>'+t('畜群头数：原记录和模型值','Headcounts: recorded and modeled')+
      '</summary><ul data-herd-annual-cohorts>'+cohorts.map(row=>'<li>'+label(row.animalId)+'：'+
      count(row.recordedHeads,lang)+' → '+count(row.modeledHeads,lang)+(row.parentId===null?'':' · '+t('来源畜群：','Parent herd: ')+label(row.parentId))+
      '</li>').join('')+'</ul></details>':'')+
    '<div class="fd-table-scroll bd-annual-result-table"><table><colgroup><col><col><col></colgroup><thead><tr>'+
    [t('指标','Indicator'),t('数值','Value'),t('单位','Unit')].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
    metrics.map(m=>'<tr data-herd-annual-metric="'+m.key+'"><th scope="row">'+t(m.labelZh,m.labelEn)+'</th>'+
      '<td class="bd-value">'+esc(count(m.value,lang))+'</td><td>'+m.unit+'</td></tr>').join('')+'</tbody></table></div></section>';
}
export function herdAnnualPanel(doc,state,lang,t){
  const hasBlank=blank(doc),draft=state.draft;
  return '<section class="fd-panel bd-study-card bd-annual-panel" aria-labelledby="annual-herd-title">'+
    '<div class="fd-section-heading"><div><h2 id="annual-herd-title">'+t('年度畜群与用工','Annual herds and labour')+
    '</h2><p>'+t('按 4.21.7.0 的年度口径核算畜群与家庭用工。仅支持单户单成员、单层后备关系，不含农外用工、分时工时或优化。',
                 'Calculate herds and household labour using the 4.21.7.0 annual structure. One household member, single-level replacements, no off-farm hours, period labour or optimization.')+
    '</p></div></div><form method="dialog" data-herd-annual-form><fieldset'+(state.pending?' disabled':'')+
    '><legend>'+t('核对年度与单位','Confirm model year and units')+'</legend>'+
    checkbox(t,draft,'herd-coverage',
      '我已核对完整的 24 张表与空表，记录对应一个农场和同一模拟年。',
      'I checked all 24 tables including empty tables. They cover one farm and one model year.')+
    checkbox(t,draft,'herd-units',
      '单位已核对：面积为公顷，作物年用工按公顷、畜群年用工按头，雇工、固定及家庭用工均按年度总工时；每头记录千克活重及牲畜单位，替代率用 0 至 1 的比例。',
      'I checked units: hectares, annual crop hours per hectare and herd hours per head; hired, fixed and household labour as annual totals; kg live weight and livestock units per head; replacement rate as a fraction from 0 to 1.')+
    (hasBlank?checkbox(t,draft,'herd-blank-casual','我确认该家庭临时工时空值表示零小时。',
      'I confirm that the blank family casual work field means zero hours.'):'')+
    '</fieldset><div class="fd-buttons"><button type="submit" data-herd-annual-run class="primary"'+
    (state.pending||!gates(draft,hasBlank)?' disabled':'')+'>'+t('核算畜群与用工','Calculate herds and labour')+
    '</button></div></form><footer><a href="./docs/FARMDESIGN_ANNUAL_HERD_LABOUR.md" target="_blank" rel="noopener noreferrer">'+
    t('查看 4.21.7.0 对照范围','Read the 4.21.7.0 comparison scope')+'</a></footer></section>'+
    '<div data-herd-annual-feedback aria-live="polite">'+herdAnnualFeedback(state,doc,lang,t)+'</div>';
}
