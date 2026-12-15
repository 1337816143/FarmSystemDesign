/** Aggregate comparison only. No original case inputs or per-case outputs. */
export const WEB_PREVIEW_RELEASE='0.1.2-preview';
export const ORIGINAL_REFERENCE_RELEASE='4.21.7.0';
export const PUBLIC_FARMDESIGN_BENCHMARK=Object.freeze({
  originalCases:6,
  checksPerAccountingCase:34,
  browserAccounting:Object.freeze({checks:204,comparable:115,exact:97,oneUlp:16,twoUlps:2,unavailable:89}),
  sourceLandCheck:Object.freeze({checks:24,area:14,frequency:10,exact:19,oneUlp:5,publishedFeature:true,optimizerFeature:false}),
  combined:Object.freeze({checks:228,comparable:139,exact:116,roundingOnly:23,unavailable:89}),
  absoluteTolerance:1e-8,
  relativeTolerance:1e-12,
  originalOptimizerVerified:false
});

export function benchmarkSummary(t) {
  const {originalCases:n,browserAccounting:a,sourceLandCheck:g,combined:c}=PUBLIC_FARMDESIGN_BENCHMARK;
  return `<div class="bd-release-evidence" data-fd-benchmark>
    <h3>${t('4.21.7.0 同输入核算对照','Same-input accounting check against 4.21.7.0')}</h3>
    <p>${t(
      `本次网页基础核算和原程序用相同输入对照了 ${n} 个案例。${a.checks} 个检查项次中，${a.comparable} 个有可比数值，均在预设容差内；${a.exact} 个逐位相同，${a.oneUlp+a.twoUlps} 个仅差 1–2 个浮点间隔。另 ${a.unavailable} 个暂无网页结果。`,
      `For ${n} cases using the same inputs in the original program and this browser accounting module, ${a.comparable} of ${a.checks} checks had comparable values, all within tolerance. Of these, ${a.exact} were bit-identical and ${a.oneUlp+a.twoUlps} differed by 1–2 floating-point steps. ${a.unavailable} checks had no browser result.`
    )}</p>
    <details><summary>${t('独立面积与频次核验也计入时','Including separate area and frequency checks')}</summary>
      <p>${t(
        `另做的 ${g.area} 个面积与 ${g.frequency} 个频次检查现可在核算页查看，不进入优化器。与基础核算合列时，${c.checks} 个检查项次中 ${c.comparable} 个可比，其中 ${c.exact} 个逐位相同，${c.roundingOnly} 个差异均为浮点舍入；${c.unavailable} 个暂无网页结果。没有验证原版优化器等价。`,
        `The separate ${g.area} area and ${g.frequency} frequency checks are shown as accounting diagnostics, not used by the optimizer. Combined with the base checks, ${c.comparable} of ${c.checks} checks were comparable: ${c.exact} were bit-identical and ${c.roundingOnly} differed only by rounding. ${c.unavailable} had no browser result. Original optimizer parity was not verified.`
      )}</p>
    </details>
    <p><a href="./docs/FARMDESIGN_BROWSER_RELEASE.md" target="_blank" rel="noopener noreferrer">${t('查看计算范围与对照口径','Read scope and comparison method')} ↗</a></p>
  </div>`;
}
