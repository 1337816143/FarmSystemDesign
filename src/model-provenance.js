/** Stable public provenance; author software, published cases and site implementations are separate. */
export const PROVENANCE = Object.freeze({
 farmdesign:Object.freeze({
  version:'4.21.5.0',archive:'Ditzler et al. 2019 · Mendeley Data v1 · CC BY 4.0',
  href:'https://data.mendeley.com/datasets/n3sk27ggwf/1',
  check:'eb1df6b8c72c109c97891d58be811d22f8fd74cba5257e8c1dd57b4adc69c391'
 }),
 farmsteps:Object.freeze({
  version:'1.0.3',archive:'WUR GitLab · FarmSTEPS package · 2023-05-24 manual/release notes',
  href:'https://git.wur.nl/jeroen.groot/farmsteps.package',
  commit:'221d777ca84c565613ddb7643f9fd0211e7f2914',
  check:'b96dcd1b6823910259722861f2326ea00627beed5783a5bad3e393d310da7751',
  browser:'farmsteps-compatible-0.1.1'
 })
});
export function modelProvenance(key,language){
 const m=PROVENANCE[key],t=(zh,en)=>language==='en'?en:language==='both'?zh+' / '+en:zh;
 const fd=key==='farmdesign';
 const web=fd?t('网页可浏览作者案例、编辑输入、部分核算和搜索面积方案。原版核算和优化仍需 Windows 便携版。','The site has author cases, editable inputs, partial accounting and area search. Original calculation and optimization still need the Windows portable app.'):
 t('网页独立兼容实现，不是原版运行。论文复现、原包案例与网页示例分开。','Independent browser implementation, not the original runtime. Published-case reproduction, original package cases and browser examples are distinct.');
 const tests=fd?t('越南作者案例 79、80：4.21.5.0 本机原版窗体与本机适配引擎比对公开验收。','Vietnam author cases 79 and 80: acceptance comparison of the 4.21.5.0 native GUI and local adapter.'):
 t('论文八作物系数用于教学配置；未复现论文完整计划集合。','The eight published crop coefficients support a teaching fixture; the published plan set has not been reproduced.');
 return `<aside class="model-version-card" data-model-provenance="${key}">
 <h3>${t('版本、来源与验证','Versions, sources and validation')}</h3>
 <p><strong>${t(fd?'本地原版版本':'原包手册与发行说明版本',fd?'Local original version':'Package manual and release-note version')}：</strong> <code>${m.version}</code>${fd?'':` · <strong>${t('网页引擎','Browser engine')}：</strong> <code>${m.browser}</code>`}</p>
 <p><a href="${m.href}" target="_blank" rel="noopener noreferrer">${m.archive} ↗</a>${m.commit?` · <code>${m.commit}</code>`:''}</p>
 <p>${web} ${tests}</p>
 <p><a href="./docs/MODEL_VERSION_REGISTER.md" target="_blank" rel="noopener noreferrer">${t('完整来源、校验值与一体化进度','Complete sources, hashes and integration status')} ↗</a></p>
 </aside>`;
}
