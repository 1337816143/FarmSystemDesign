# 土地约束试算 / Land constraint exploration

FarmDESIGN → 土地约束试算。选面积步长和方向上限后开始试算，查看轮作、作物、变更前后面积及各项土地约束。只导出一份新的输入副本，当前项目和已保存的方案保持不变。改选参数或切换项目时清空结果。原有“面积优化”保留原固定面积的试算方式。

FarmDESIGN → Land limits checks saved area bounds and rotation crop-group shares. The original area search is unchanged. All other inputs are held fixed. A point inside the checked land intervals has **not** passed the remaining whole-farm constraints. No objectives are ranked. A capped scan or a scan returning no alternatives cannot establish infeasibility.

## 约束与范围 / Scope

- 只读取项目的 optimization.variables 与 optimization.indicators，不拿网页另设的目标替代原文件目标。按 CasID、DvrID、对象 ID 及实体属性核对输入。仅改 RotationCrop.Area；头数、饲料、肥料和人力等不进入此次搜索。未支持的精确值规则、无法定位或有歧义的土地约束均停止试算。
- SumArea.Area 使用项目给出的全场或指定轮作的面积上下限。Area.Frequency 只支持能唯一确定轮作和作物组的指针。面积为公顷，占比为 0 至 1。按界面所选十进制网格，将可表示的面积精确转为整数；以 JSON 数字在 JavaScript 中的十进制表示为准。输入不落在网格上时不静默取整。
- For crop-group area G and total rotation area D on that grid, enforce D > 0 and, for bounds p/q and r/s with positive denominators, qG − pD ≥ 0 and rD − sG ≥ 0. Each restriction on a line reduces to A + Bk ≥ 0. For B > 0 use k ≥ ceil(−A/B); for B < 0 use k ≤ floor(A/(−B)); for B = 0 reject only if A < 0. Arithmetic uses BigInt. The positive denominator is enforced even for a 0–1 interval.
- 试算单项、同向和同比增减、轮作内增减、两项互调或同向变动。只保留每一方向的可取端点和满足所核土地条件的起点，去除重复组合。最多 2,048 个方向，128 项面积决策、512 项启用指标、2,000 行作物面积。仅对启用的土地条件作判断。试算采用基本方向，不是穷举或原程序的差分进化。导出前根据原输入摘要和声明重新核算所选组合。
- The decision adapter separately maps 13 observed input properties against the public native field map. Dependent replacement heads are protected. For FullSelfSupply crop destinations, allocation numbers are relative weights, not kg DM. A successfully projected input is not an independently validated model result.
- 来源：Farm DESIGN Manual 4.21.7, 25 April 2019, §§7.1, 7.4–7.5, 9; [2019 public author inputs](https://doi.org/10.17632/n3sk27ggwf.1), version 4.21.5.0; [public field map](../data/farmdesign/native-field-map.json). Manual examples of approximate deviations do not override the case-specific intervals.

## 验证 / Validation

- Two public cases and fabricated fixtures exercise variable and fixed totals, cross-rotation transfers, exact share thresholds, invalid denominators, stale inputs, cancellation and search limits. Offline use is tested via the service worker.
- 六个 4.21.7.0 课程案例的存档输入共有 146 个决策声明，含 59 个面积声明。4 案可变更面积，2 案未声明面积决策。以 0.000001 ha 步长、每案上限 2,048 个方向试算，合计 993 个方向、1,101 组互不重复的案内组合（含满足所核条件的起点）；其中 620 组改变全场总面积，384 组跨轮作变更，两者可重合。按十进制独立核对 17,793 次面积决策区间、3,064 次面积约束、3,100 次作物组占比。这里核验的是土地算术，不是原程序优化结果。
- The archived six inputs and reports were paired by SHA-256 of the original bytes, not by the canonical web document digest. Among 96 active output rows (26 objective roles, 80 constraint roles, 10 dual-role), 24 land values were recomputed and 72 other values were checked only between two fields of the original report. Eight applicable units were missing. Neither OUV.Original nor a saved objective was used as a computed value. The comparison is private; no course source documents or original reports are included. Uploaded identities and internal consistency are not signatures.
- Reproduce public checks: node --test tests/farmdesign-land-interval-probe.test.mjs tests/farmdesign-native-decision-contract.test.mjs
- Browser: python tests/farmdesign_land_interval_browser.py --output /tmp/farmdesign-land-check (add --built to test the generated site).

## 原版优化器后续对照 / Future optimizer benchmark

1. Record the 4.21.7.0 archive, FarmDESIGN.exe, DAL.dll, DE.dll, ParetoDE.dll, both original databases and per-case input SHA-256. Freeze case ID, module flags, year, units, raw table order, initial values, adjustable variables, exact-value modes, bounds, objective directions and constraint switches.
2. Use at least two different cases, ideally the full six. Include a multi-rotation and a non-area decision case. Preserve population size, generation count, F, CR and all other saved settings. Record a seed only if the native tool demonstrably supports it. If available, archive the exact starting population in order.
3. Capture baseline, one generation and a short multi-generation run under matched settings. Retain every available candidate vector, objective, constraint value, rejection/repair indicator and nondominated set, with hashes. A baseline report or a single modified input does not establish any generation result.
4. First replay the same exported candidates through both evaluators, retaining native units and full precision. Compare every objective and each constraint residual against prespecified per-unit tolerances; preserve boundary and sign errors separately. A missing metric is unverified, not zero or a pass.
5. Compare feasible sets and nondominated fronts under identical objectives, ranges and normalizations. Require identical stochastic trajectories only when both implementations share verified initial states, random streams and ordering. Otherwise compare repeated-run coverage, feasibility rate and front distances with uncertainty; do not infer identical optimizers from a similar chart.
