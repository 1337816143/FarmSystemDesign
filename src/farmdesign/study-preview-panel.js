import {esc} from '../utils.js';
import {unitLabel} from './i18n.js';
import {acceptedMetric} from './browser-state.js';
import {names,readable} from './browser-panels.js';
import {canRunHypothesis,STUDY_PREVIEW_VERSION,ORIGINAL_REFERENCE_TARGET} from './study-preview.js';
import {optionalStudyPanels} from './study-optional-panel.js';

export function studyPreviewPanel(state,lang,t,action) {
  if(!state.result) return `<section class="fd-panel bd-empty"><h2>${t('输入已修改','Inputs changed')}</h2>
    <p>${t('重新核算后再查看专项结果。','Recalculate to see the component results.')}</p>
    ${action('calculate',t('重新核算','Recalculate'),'primary')}</section>`;
  if(state.studyError) return `<section class="fd-panel"><h2>${t('专项核算不可用','Component accounting unavailable')}</h2>
    <p>${t('无法对当前输入生成专项结果。基础核算仍可查看。','Component methods could not read the current inputs. Basic results remain available.')}</p></section>`;
  const {household,digestion,emissions,unchangedPublishedInput,farmId}=state.study;
  const buttons=(key,caption,style='',disabled=false)=>action(key,caption,style,disabled||!!state.busy);
  const display=value=>Math.abs(value)>=1e12?value.toExponential(4):readable(value);
  const measure=(m,id)=>`<div data-study-highlight="${esc(id)}"><span>${esc(names(m,lang))}</span>
    <strong>${acceptedMetric(m)?display(m.value):t('未核定','Unresolved')}</strong>
    <small>${esc(unitLabel(m.unit,lang))}</small></div>`;
  const featured=(report,ids,prefix)=>`<div class="bd-study-metrics">${ids.map(id=>measure(report.metrics.find(m=>m.key.endsWith('.'+id)),prefix+id)).join('')}</div>`;
  const badge=(zh,en)=>`<span class="bd-method-tag">${t(zh,en)}</span>`;
  const localNotice=text=>lang==='both'?String(text):String(text).split('; ').map(item=>{
    const index=item.lastIndexOf(' / ');
    if(index<0)return item;
    const zh=item.slice(0,index),en=item.slice(index+3);
    const prefix=zh.match(/^([A-Z][A-Za-z0-9_. /-]*): /)?.[0]||'';
    return lang==='en'?prefix+en:zh;
  }).join('; ');
  const reasons=(report)=>report.warnings?.length?`<ul class="bd-warnings">${report.warnings.map(w=>`<li>${esc(localNotice(w))}</li>`).join('')}</ul>`:'';
  const details=(report,identifier,reasonPerRow)=>{
    return `<details class="bd-study-details"><summary>${t('查看各分项及单位','All component values and units')}</summary>
      <div class="fd-table-scroll bd-scroll"><table><thead><tr>
        <th scope="col">${t('指标','Indicator')}</th><th scope="col">${t('数值','Value')}</th>
        <th scope="col">${t('单位','Unit')}</th>${reasonPerRow?`<th scope="col">${t('不可用原因','Why unavailable')}</th>`:''}</tr></thead>
      <tbody>${report.metrics.map(m=>`<tr data-study-metric="${esc(identifier+m.key)}"><th scope="row">${esc(names(m,lang))}</th>
        <td class="bd-value">${acceptedMetric(m)?display(m.value):t('不可用','Unavailable')}</td><td>${esc(unitLabel(m.unit,lang))}</td>
        ${reasonPerRow?`<td>${esc(localNotice(m.reason||''))}</td>`:''}</tr>`).join('')}</tbody></table></div></details>`;
  };
  const source=(id,zh,en)=>`<a href="./docs/FARMDESIGN_${id}.md" target="_blank" rel="noopener noreferrer">${t(zh,en)} ↗</a>`;
  const reportKey=['FarmIncome','FreeBudget'];
  const inputs=state.studyChoices||{eggs:'',firewood:''};
  const selected=value=>value?' selected':'';
  const hypothesis=state.studyHypothesis;
  const isNP=farmId===80&&unchangedPublishedInput;
  const soil=state.studyOptional?.soil,feed=state.studyOptional?.feed;
  const supplemental=optionalStudyPanels({soil,feed,farmId,t,lang,buttons,details,reasons,badge,source,featured});
  const originSummary=unchangedPublishedInput?state.documentOrigin==='bundled'
    ?t('本站内置公开案例','Published case opened from this site')
    :t('当前输入与公开案例内容相同','Current inputs match the published case contents')
    :t('当前输入（编辑或导入）','Current inputs (edited or imported)');
  return `<div class="bd-study" data-study-preview>
    <header class="fd-panel bd-study-intro"><div class="fd-section-heading"><div>
      <span class="fd-kicker">${t('独立研究方法','INDEPENDENT RESEARCH METHODS')} · v${STUDY_PREVIEW_VERSION}</span>
      <h2>${t('专项核算','Component accounting')}</h2></div>
      ${buttons('study-export',t('导出专项结果 JSON','Export component results JSON'))}</div>
      <p>${t('专项结果使用下列限定口径，独立于基础核算、保存的方案和面积优化。未核定项不作为 0。','The methods below are scoped separately from basic results, saved plans and area search. Unresolved values are not zeros.')}</p>
      <p class="bd-study-origin">${originSummary} · #${esc(farmId)}</p>
      <p class="bd-study-origin">${t('本轮原版验收目标','Reference release for this round')} ${ORIGINAL_REFERENCE_TARGET} · ${t('未完成同输入原版核验','Original-model parity not verified')}</p>
      <nav class="bd-study-jumps" aria-label="${t('专项核算章节','Component accounting sections')}">
        <button class="bd-study-jump" data-study-jump="household">${t('家庭收支','Household budget')}</button>
        <button class="bd-study-jump" data-study-jump="digestion">${t('作物发酵','Crop digestion')}</button>
        <button class="bd-study-jump" data-study-jump="emissions">${t('排放分项','Emissions')}</button>
        <button class="bd-study-jump" data-study-jump="soil">${t('土壤与粪肥','Soil and manure')}</button>
        <button class="bd-study-jump" data-study-jump="feed">${t('饲料供需','Feed balance')}</button>
      </nav>
    </header>
    <section class="fd-panel bd-study-card" id="bd-study-household">
      ${badge('2019 年越南研究口径','2019 Vietnam study profile')}
      <h3>${t('家庭农业收入与自由预算','Household farm income and free budget')}</h3>
      <p>${t('按 Ditzler 等（2019）式（2）及研究数据口径核算，仅适用越南案例 79／80 的相同数据结构；不替代通用经营利润或原版预算。','Uses Ditzler et al. (2019), Eq. 2, and its Vietnam study inputs. Limited to the matching data profile for 79/80; not a generic profit or original-model budget.')}</p>
      ${featured(household,reportKey,'base.')}
      ${isNP?`<p class="fd-alert warning" id="bd-study-np-unresolved">${t('案例 80 的原记录未明确 479 号鸡蛋的自食用途，也未明确薪柴价值是否扣除，原样输入不报家庭预算。','Case 80 does not specify household consumption of egg product 479 or how to treat firewood value. No budget is given for the original inputs.')}</p>`:reasons(household)}
      ${household.metrics.some(acceptedMetric)?details(household,'base.',false):''}
      ${unchangedPublishedInput&&farmId===79?`<p class="bd-study-reference">${t('农业收入与自由预算与历史 4.21.5.0 归档对照；未核实最新版完整输出。','Farm income and free budget agree with the archived 4.21.5.0 comparison. Latest-release coverage is unverified.')}</p>`:''}
      ${isNP?`<div class="bd-study-scenario">
        <h4>${t('案例 80：按明确假设试算','Case 80: test explicit assumptions')}</h4>
        <p>${t('在原数据的临时副本上重算。不会修改项目输入，也不代表原作者采用了这些假设。','Recalculates a temporary copy. These assumptions are not attributed to the authors and do not change the project inputs.')}</p>
        <fieldset><legend>${t('请分别选择两个情景设定','Select both scenario assumptions')}</legend>
         <label for="bd-study-eggs">${t('鸡蛋用途（记录 479）','Egg product use (record 479)')}
          <select id="bd-study-eggs" data-study-choice="eggs" ${state.busy?'disabled':''}>
            <option value=""${selected(!inputs.eggs)}>${t('请选择','Choose')}</option>
            <option value="none-at-home"${selected(inputs.eggs==='none-at-home')}>${t('不计为家庭自食','No household consumption')}</option>
            <option value="all-at-home"${selected(inputs.eggs==='all-at-home')}>${t('产出的鸡蛋全部家庭自食','All produced eggs consumed at home')}</option>
          </select></label>
         <label for="bd-study-firewood">${t('薪柴价值','Firewood value')}
          <select id="bd-study-firewood" data-study-choice="firewood" ${state.busy?'disabled':''}>
            <option value=""${selected(!inputs.firewood)}>${t('请选择','Choose')}</option>
            <option value="retain"${selected(inputs.firewood==='retain')}>${t('保留在农业收入中','Retain in farm income')}</option>
            <option value="deduct"${selected(inputs.firewood==='deduct')}>${t('从农业收入中扣除','Deduct from farm income')}</option>
          </select></label>
        </fieldset>
        <div class="fd-buttons">${buttons('study-what-if',t('按这两个假设试算','Calculate this scenario'),'primary',!canRunHypothesis(inputs))}</div>
        ${hypothesis?`<section class="bd-study-what-if" aria-live="polite">
          ${badge('假设情景 · 非原版或观测结果','Hypothetical, not original or observed')}
          ${featured(hypothesis.report,reportKey,'hypothesis.')}
          <p>${t('论文未明确鸡蛋去向或薪柴估值，家庭食物估值仍有不一致；不能凭收入与预算的四舍五入吻合认定复刻原版。','Egg use and firewood treatment are unresolved; household food valuation still differs from the paper. Rounded agreement for income and budget does not establish original-model parity.')}</p>
          ${details(hypothesis.report,'hypothesis.',false)}
        </section>`:''}
      </div>`:''}
      <footer>${source('HOUSEHOLD_STUDY','研究口径与对照','Method and benchmark')} · <a href="https://doi.org/10.1016/j.agsy.2019.02.008" target="_blank" rel="noopener noreferrer">Ditzler et al. (2019) ↗</a></footer>
    </section>
    <section class="fd-panel bd-study-card" id="bd-study-digestion">
      ${badge('作物底物 · 不含粪肥','Crop substrates · excludes manure')}
      <h3>${t('作物残体的发酵产气与能量','Methane and energy from crop digestion')}</h3>
      <p>${t('计算分配给发酵的作物干物质、碳、甲烷和低位热值能量；不计粪肥发酵、消化液氮或净发电。','Accounts for crop dry matter allocated to digestion, carbon, methane and lower-heating-value energy. Excludes manure, digestate nitrogen and net electricity.')}</p>
      ${featured(digestion,['SubstrateDM','CH4Produced','EnergyProduced'],'')}
      ${reasons(digestion)}${details(digestion,'',true)}
      <footer>${source('CROP_DIGESTION','公式与历史扰动对照','Formulas and historical perturbation')}</footer>
    </section>
    <section class="fd-panel bd-study-card" id="bd-study-emissions">
      ${badge('六项排放小计 · 非全场总量','Six sources · not a whole-farm total')}
      <h3>${t('温室气体排放分项','Greenhouse gas emission components')}</h3>
      <p>${t('分列种植、肠道和粪肥甲烷，氮沉降和施肥直接氧化亚氮，以及田间焚烧。小计沿用历史换算系数：甲烷 21，氧化亚氮 310。','Shows methane from cropping, animals and manure, N₂O from deposition and direct fertilizer application, and field burning. The subtotal uses the historical factors 21 for CH₄ and 310 for N₂O.')}</p>
      ${featured(emissions,['CoveredSubtotal'],'')}
      <p>${t('未含粪肥生产或施用、挥发、固氮、残体还田产生的氧化亚氮；缺少任一覆盖项时不出小计。','Excludes N₂O from manure production or application, volatilization, fixation and residue incorporation. No subtotal if a covered source is missing.')}</p>
      ${reasons(emissions)}${details(emissions,'',true)}
      <footer>${source('EMISSIONS_COMPONENTS','系数、覆盖边界与历史对照','Factors, coverage and historical comparison')}</footer>
    </section>
    ${supplemental}
  </div>`;
}
