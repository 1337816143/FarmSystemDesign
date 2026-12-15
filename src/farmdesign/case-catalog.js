import {esc} from '../utils.js';
import {describeFarm,TABLES} from './document.js';
import {ORIGINAL_REFERENCE_RELEASE,PUBLIC_FARMDESIGN_BENCHMARK} from './release-evidence.js';
import {PORTABLE_RELEASE} from './api.js';

export const CASE_DATASET=Object.freeze({
  doi:'10.17632/n3sk27ggwf.1', url:'https://data.mendeley.com/datasets/n3sk27ggwf/1',
  license:'CC BY 4.0', licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
  nativeVersion:'4.21.5.0', year:2019, ids:Object.freeze([79,80]),
});
// Publication-approved metadata only; course inputs and native outputs are never bundled.
export const COURSE_CASE_INDEX=Object.freeze([
  [6,'NL farm','荷兰','Netherlands'],[17,'Mexico farm','墨西哥','Mexico'],
  [32,'France farm','法国','France'],[33,'Nepal farm','尼泊尔','Nepal'],
  [34,'India farm (south)','印度南部','Southern India'],[35,'_Exercise','课程练习','Course exercise'],
].map(Object.freeze));
const COURSE_CASE_COUNT=PUBLIC_FARMDESIGN_BENCHMARK.originalCases;
const REPORTED_VERSIONS=/^\d{1,2}(?:\.\d{1,3}){3}$/;
const ha = new Intl.NumberFormat('en-US',{maximumFractionDigits:6});

/** The public list is an allowlist backed by the published study, never file metadata alone. */
export function publishedCases(catalog) {
  if(catalog?.source?.version!==CASE_DATASET.nativeVersion||catalog?.source?.datasetDOI!==CASE_DATASET.doi||
      catalog?.source?.license!=='CC BY 4.0 (author dataset)'||!Array.isArray(catalog.cases)) return [];
  return CASE_DATASET.ids.flatMap(id=>{
    const matches=catalog.cases.filter(doc=>doc.farmId===id&&doc.provenance?.kind==='author-example'&&
        doc.provenance?.doi===CASE_DATASET.doi&&typeof doc.tables?.FRM?.[0]?.Name==='string');
    return matches.length===1?matches:[];
  });
}
export function declaredCaseVersion(doc) {
  const raw=doc?.provenance?.version;
  return typeof raw==='string'&&raw.trim()===raw&&REPORTED_VERSIONS.test(raw)?raw:null;
}
export function caseSummary(doc){
  const input=describeFarm(doc);
  return {...input,activities:doc.tables.RCR.length,tableCount:Object.keys(TABLES).filter(key=>Array.isArray(doc.tables[key])).length};
}
const external = (url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
export function renderCaseCatalog(state,t,action) {
  const available=publishedCases(state.catalog), pending=state.caseImport;
  const enabled=!state.busy, info=pending?caseSummary(pending.document):null;
  const each=(doc)=>{
    const a=caseSummary(doc);
    return `<article class="bd-case-card" data-fd-public-case="${doc.farmId}">
      <div class="bd-case-card-head"><span>${t('公开作者原例','Published author case')} · ${doc.farmId}</span><strong>FarmDESIGN ${CASE_DATASET.nativeVersion}</strong></div>
      <h3>${esc(a.name)}</h3><p>${t('越南 · Ditzler 等，2019','Vietnam · Ditzler et al., 2019')}</p>
      <dl>
        <div><dt>${t('整场面积','Farm area')}</dt><dd>${ha.format(a.area)} ha</dd></div>
        <div><dt>${t('种植活动','Cropping activities')}</dt><dd>${a.activities}</dd></div>
        <div><dt>${t('原币','Source currency')}</dt><dd>${esc(a.currency||'—')}</dd></div>
        <div><dt>${t('主参数表','Main input tables')}</dt><dd>${a.tableCount}</dd></div>
      </dl>
      <div class="fd-buttons">
        <button type="button" data-fd-published-load="${doc.farmId}" class="primary" ${!enabled?'disabled':''}>${t('载入试算','Load into workbench')}</button>
        <button type="button" data-fd-published-export="${doc.farmId}" ${!enabled?'disabled':''}>${t('下载原例 JSON','Download case JSON')}</button>
      </div>
    </article>`;
  };
  return `<section class="fd-panel bd-case-catalog" aria-labelledby="fd-case-catalog-title">
    <div class="fd-section-heading"><div><h2 id="fd-case-catalog-title" tabindex="-1">${t('FarmDESIGN 案例与来源','FarmDESIGN cases and sources')}</h2>
    <p>${t(`${available.length} 个公开原例可直接使用，${COURSE_CASE_COUNT} 个课程案例需自行导入。`,`${available.length} published cases are ready to load; ${COURSE_CASE_COUNT} course cases need your own input JSON.`)}</p></div></div>
    <h3>${t('已内置的公开作者案例','Bundled published author cases')} · ${available.length}</h3>
    <p>${t('本站将作者数据库中的越南研究参数转成 JSON。下载的是网页用原例副本，不是 MDB 或运行输出。','The Vietnam study parameters were converted to JSON. Download the browser-ready source case, not an MDB or model output.')}</p>
    <div class="bd-case-grid">${available.map(each).join('')}</div>
    ${available.length?'':`<p role="status" class="fd-alert">${t('没有通过来源校验的内置案例。','No bundled case passed the source check.')}</p>`}
    <p class="bd-case-citation">${external(CASE_DATASET.url,'Ditzler et al. (2019) · 10.17632/n3sk27ggwf.1')} · ${external(CASE_DATASET.licenseUrl,CASE_DATASET.license)}
     </p>
  </section>
  <section class="fd-panel bd-case-catalog" aria-labelledby="fd-case-import-title">
    <h2 id="fd-case-import-title">${t('导入自备项目','Import your own project')}</h2>
    <p>${t('网页读取 FarmDESIGN 输入 JSON 或本站完整运行记录 JSON，最多 8 MB。不直接读取 MDB、ZIP 或 XML。文件留在此浏览器，不上传。','The browser accepts FarmDESIGN input JSON or a complete workbench run JSON, up to 8 MB. It does not directly open MDB, ZIP or XML. The file stays in this browser; nothing is uploaded.')}</p>
    <h3>${t('课程案例目录','Course case index')} · FarmDESIGN ${ORIGINAL_REFERENCE_RELEASE} · ${COURSE_CASE_COUNT}</h3>
    <p id="fd-course-usage">${t('这些案例用于原版核算对照。网页不附它们的输入或输出，编号 0 是模板，不计入。只导入你有权使用的输入 JSON；能读取输入不表示原版全功能已核对。','These cases were used for original-program accounting checks. Inputs and outputs are not included. ID 0 is a template and does not count. Import a compatible JSON you may use; reading it does not verify all native functions.')}</p>
    <ul class="bd-course-list" aria-describedby="fd-course-usage">${COURSE_CASE_INDEX.map(([id,title,zh,en])=>`<li data-fd-course-case="${id}"><span class="bd-course-id">${id}</span><strong>${esc(title)}</strong><span>${t(zh,en)}</span><small>${t('自备 JSON','Bring your own JSON')}</small></li>`).join('')}</ul>
    <div class="fd-buttons bd-case-import-controls"><label class="fd-file">${t('选取 JSON 并预览','Choose JSON to preview')}<input id="fd-catalog-import" type="file" accept=".json,application/json" ${enabled?'':'disabled'}></label></div>
    ${!pending?'':`<section class="bd-case-import-preview" aria-labelledby="fd-case-preview-title">
      <h3 id="fd-case-preview-title" tabindex="-1">${t('尚未替换当前项目','Import preview · active project unchanged')}</h3>
      <p data-fd-import-name>${esc(info.name)} · ${esc(pending.fileName)}</p>
      <p>${t('文件声明版本','Version declared by the file')}：${esc(declaredCaseVersion(pending.document)||t('未声明','Not declared'))} · ${t('来源未核实','Source not verified')} · ${info.tableCount} ${t('张主参数表','main input tables')}</p>
      <p>${t('导入后将成为当前项目。需要留存已有输入时，请先下载当前项目。','Import replaces the active project. Download the current input first if you need to keep it.')}</p>
      <div class="fd-buttons">${action('case-import-cancel',t('取消导入','Cancel import'),'',!enabled)}${action('export-project',t('下载当前输入','Download current inputs'),'',!enabled)}${action('case-import-apply',t('确认导入并载入','Confirm and load'),'primary',!enabled)}</div>
    </section>`}
  </section>
  <section class="fd-panel bd-case-catalog bd-model-paths" aria-labelledby="fd-case-model-title">
    <h2 id="fd-case-model-title">${t('这些入口分别做什么','What each entry point runs')}</h2>
    <dl>
      <div><dt>${t('Windows 便携版','Windows portable app')} · ${CASE_DATASET.nativeVersion}</dt><dd>${t('调用原作者程序，独立于网页试算。','Runs the original author program; separate from browser calculations.')} ${external(PORTABLE_RELEASE,t('便携版和说明','Portable release and notes'))}</dd></div>
      <div><dt>${t('网页版年度专项','Browser annual accounting')} · ${ORIGINAL_REFERENCE_RELEASE} ${t('输入结构','input structure')}</dt><dd>${t('用可用的自备 JSON 试算部分劳动、收支指标，不内置课程案例。','Calculates selected labour and budget measures from eligible user JSON; no course case is bundled.')}</dd></div>
      <div><dt>${t('养分与土壤专项','Nutrient and soil pilot')} · ${ORIGINAL_REFERENCE_RELEASE} ${t('输入结构','input structure')}</dt><dd>${t('带一个虚构示例，也可自行导入。虚构示例不是作者农场。','Offers one fabricated example or a local import. The fabricated example is not an author farm.')}</dd></div>
    </dl>
    <p>${t('海南案例农场及 FarmSTEPS、路线 B 属于独立模块，不计入以上 FarmDESIGN 案例。','Hainan Case Farm, FarmSTEPS and Route B are separate modules and are not counted as FarmDESIGN cases.')}</p>
  </section>`;
}
