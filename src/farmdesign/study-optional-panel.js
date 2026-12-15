import {esc} from '../utils.js';
import {acceptedMetric} from './browser-state.js';
import {names,readable} from './browser-panels.js';

export function optionalStudyPanels({soil,feed,farmId,t,lang,buttons,details,reasons,badge,source,featured}) {
  const proof=(mode,result)=>`<p class="bd-study-origin" data-study-origin="${mode}" data-kind="${result.inputEvidence.inputKind}">
    ${result.inputEvidence.matchesBundledDocument
      ?t('本站内置公开案例，完整输入摘要一致。以下为独立复算。','Published case opened from this site; the full input digest matches. Results are independently recalculated.')
      :t('当前输入按研究情景计算，未标为原样对照。','Current inputs are a study scenario, not a verified original-input comparison.')}</p>`;
  const maybeNumber=value=>Number.isFinite(value)?readable(value):'—';
  const pc=value=>Number.isFinite(value)?(value>0?'+':'')+value.toFixed(2)+'%':'—';
  const gt=value=>value==null?'—':esc(maybeNumber(value));
  const soilMetrics=['OmBalancePerHa','ResidualNPerHa','ResidualPPerHa','ResidualKPerHa','ManureN2OSubtotal'];
  const dmUnit=t('kg 饱和当量','kg saturation-equivalent');
  return `<section class="fd-panel bd-study-card" id="bd-study-soil">
    ${badge('2019 越南研究情景','2019 Vietnam study scenario')}
    <h3>${t('土壤有机质、养分余项与粪肥氧化亚氮','Soil organic matter, nutrient residuals and manure N₂O')}</h3>
    <p>${t('采用全场统一的粪肥处理参数，按记录中的饲料计粪肥，假定田间焚烧及薪柴所含磷和钾全部返田。养分余项由收支推算，不代表实测淋失。','Pools manure from recorded feed under one treatment profile and assumes full P/K return from field burning and fuelwood. Nutrient residuals are accounting estimates, not measured leaching.')}</p>
    ${soil?`${proof('soil',soil)}
      ${featured(soil.report,soilMetrics,'')}
      ${reasons(soil.report)}${soil.report.metrics.some(acceptedMetric)?details(soil.report,'',true):''}
      ${farmId===80&&soil.inputEvidence.matchesBundledDocument&&soil.report.metrics.some(acceptedMetric)?`<p class="fd-alert warning">
        ${t('案例 80 的氮余项为 336.86 kg N/ha/年，与论文附表 A3 一致；论文表 1 列为 333 kg N/ha/年。两处数值不同。','Case 80 gives 336.86 kg N/ha/year, consistent with Table A3. The paper lists 333 kg N/ha/year in Table 1.')}</p>`:''}`:
      `<p class="bd-study-origin">${t('默认不计算此研究口径。','This method is off by default.')}</p>${buttons('study-soil',t('采用研究假设并核算土壤','Run with the soil study assumptions'))}`}
    <footer>${source('SOIL_STUDY','土壤公式、单位与对照','Soil formulas, units and benchmarks')}</footer>
  </section>
  <section class="fd-panel bd-study-card" id="bd-study-feed">
    ${badge('放牧期与非放牧期','Grazing and non-grazing periods')}
    <h3>${t('饲料摄入负荷与净能供需','Feed intake load and net energy balance')}</h3>
    <p>${t('一个模拟年内，分别累计放牧期与非放牧期的干物质投喂量、扣损后的净量、饱和负荷和采食容量。净能使用 kVEM（千 VEM）；采食负荷百分比为负表示容量有余，净能百分比为负才表示净能不足。','Dry matter offered and net of feeding losses, saturation load and intake capacity are totals for the two periods within one model year. Feed energy uses kVEM (thousands of VEM). A negative intake deviation shows unused capacity; a negative energy deviation shows an energy shortfall.')}</p>
    ${feed?`${proof('feed',feed)}
      <div class="fd-table-scroll bd-scroll bd-feed-table"><table>
       <thead><tr>${[t('时期','Period'),t('指标','Measure'),t('干物质：投喂 / 净量','Dry matter: offered / net'),
        t('负荷或供应','Load or supply'),t('容量或需求','Capacity or demand'),t('相对偏差','Deviation'),t('单位','Unit')]
        .map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
       <tbody>${feed.report.rows.map(row=>{
         const dm=row.kind==='DM';
         return `<tr data-study-feed-row="${row.period}.${row.kind}"><th scope="row">${esc(t(row.periodZh,row.periodEn))}</th>
          <td>${dm?t('采食饱和负荷','Saturation load'):t('饲料净能','Feed net energy')}</td>
          <td>${dm&&row.offeredKgDM!==null?gt(row.offeredKgDM)+' / '+gt(row.netKgDM)+' '+t('kg 干物质','kg DM'):'—'}</td>
          <td>${gt(row.comparison.supplied)}</td><td>${gt(row.comparison.required)}</td>
          <td class="bd-value">${pc(row.deviationPct)}</td><td>${dm?dmUnit:'kVEM'}</td></tr>`;
       }).join('')}</tbody>
      </table></div>
      ${feed.inputEvidence.matchesBundledDocument&&farmId===79&&feed.report.metrics.some(acceptedMetric)?`<p class="fd-alert warning" data-study-feed-conflict>
        ${t('DK 79 放牧期净能：研究口径按每年 1,170 小时在牧场，算得 +3.87%；论文附表 A2 为 +4.04%，相差 0.17 个百分点。未用论文值改动输入或结果。','DK 79 grazing energy: +3.87% using the recorded 1,170 pasture hours; Table A2 reports +4.04% (0.17 percentage points higher). The study inputs and result were not adjusted to match.')}</p>`:''}
      ${reasons(feed.report)}${feed.report.metrics.some(acceptedMetric)?details(feed.report,'',true):''}`:
      `<p class="bd-study-origin">${t('默认不计算此研究口径。','This method is off by default.')}</p>${buttons('study-feed',t('按两期研究口径核算饲料','Run the two-period feed study'))}`}
    <footer>${source('FEED_STUDY','饲料公式、单位与论文对照','Feed formulas, units and paper comparison')}</footer>
  </section>`;
}
