# 候选方案的目标值 / Candidate objective values

在「土地约束试算 → 项目决策与约束（可选）」中核对输入，按需确认相应模块的条件。点击「导出本次目标值」，查看当前试算结果、单位及未核算原因。修改输入须重新确认。目标值不用于方案排序。每行按原项目保存的顺序保留输出编号、变量名、方向、权重和是否兼作限值。权重为 0 时原样保留，既不删行，也不作等权或归一化处理。表内原值、已保存的种群和外部对照均不进入计算。

Open Land limits → Saved decisions and limits. Check the trial inputs, confirm the relevant modules, then use Download objective values to review one candidate. Edits clear previous confirmations. Rows follow stored declaration order, not an assumed optimizer order. Preserve each output identifier, pointer, direction, weight and enabled role. Keep zero weights literal; do not discard goals or assume equal weights. No archived value, population or saved Original is a calculation input.

| 原目标 / Goal | 方向 / Direction | 口径和条件 / Basis |
|---|---|---|
| 经营利润 / Operating profit | 最大 / Max | 项目原币/年，核对 19 项台账；可以只作目标或兼作限值。Project currency/year, 19 ledger terms; objective alone or shared with an active limit. |
| 固定劳力结余 / Regular labour balance | 最大 / Max | 小时/年；用已确认的畜群和家庭劳动年度核算。Hours/year; confirmed annual herd and household labour run; shared limit. |
| 全场氮收支 / Farm nitrogen balance | 最小 / Min | kg N/ha/year；须单独核实限值口径、面积与全场年量。Independently check annual, area and per-hectare basis; shared limit. |
| 作物底物甲烷产能 / Methane energy from crop products | 最大 / Max | MJ/year。只计作物发酵；全部投料为零须单独确认。Crop digestion only; an all-zero allocation needs separate confirmation. No feed energy. Objective only. |
| 土壤有机质收支 / Soil organic matter balance | 最大 / Max | kg OM/ha/year，按已核对的农场面积换算；保留负值。Divide annual balance by confirmed area. A deficit is negative. |
| 温室气体排放 / Greenhouse gas emissions | 最小 / Min | t CO₂eq/ha/year，沿用 4.21.7.0 的折算系数，甲烷 21、氧化亚氮 310。Use the archived model's factors: CH₄ 21, N₂O 310. |

## 六个项目的原始输入 / Six baseline projects

六份 4.21.7.0 存档启用 26 个目标。相同输入下，网页端与原版的 24 个目标数值同号且在容差内：经营利润 5/6，固定劳力结余 6/6，全场氮收支 1/1，作物底物甲烷产能 5/5，土壤有机质收支 5/6，温室气体排放 2/2。10 个目标也有启用的上下限，这些值与约束共用，不另计为新的约束。

5 个作物发酵目标中，4 个为正，另 1 个确认各产品投料量或权重均为零，原版年值也为零。部分自给产品未分配用途，逐项核实后按产量与单价计算产值，不当作销售额。

未核算的 2 个目标来自同一个项目：缺少币种，无法确认经营利润的单位；外购肥料的干物率填为零，无法确认土壤有机质投入。另有 1 个氮收支目标的原始单位栏为空，须单独核对年量、面积与每公顷口径。

The six original projects have 26 active goals. The web trial matched 24 signed baseline values within tolerance: 5/6 operating profits, 6/6 regular labour balances, 1/1 farm N balance, 5/5 crop digestion energy totals, 5/6 soil OM balances and 2/2 GHG totals. Ten goals also have enabled limits. Four crop energy totals were positive. The other was exactly zero: each product had zero allocation to digestion, confirmed separately. For unallocated self-supplied products, verified production value is included in the crop margin, not assumed cash sales.

One project lacks a currency label and records purchased fertilizer with a zero dry matter fraction. These prevent an operating profit and a soil OM balance from being reported. The original N balance carries no unit; verify the annual ledger, area and per-hectare basis separately.

[作物底物甲烷产能 / Crop energy](FARMDESIGN_CROP_ENERGY_OBJECTIVE.md) · [有机质与温室气体 / Environment](FARMDESIGN_ENVIRONMENTAL_OBJECTIVES.md) · [试算与限值 / Saved limits](FARMDESIGN_SAVED_DECISIONS.md)

## 数据核对 / Validation

1. `reviewObjectiveEvidence(document, request, evidence)` uses `projectSavedDecisions` through the same trial path as saved limits. Start with an unchanged or edited copy. Supply only applicable declarations (`profitRun`, `herdRun`, `balance`, `cropEnergy`, `environment`) bound to its exact digest. A new input invalidates prior confirmations. Unsupported rows and omitted branches stay unverified with a null value, never zero.
2. `compareArchivedObjectives(inputBytes, outputBytes, evidence)` compares the unchanged candidate only. Independently verify source hashes and provenance. Each active metric must align with the saved role, pointer, enabled flag, direction and module. Shared limits must agree on interval classification as well as value. A numerical match requires the same sign and absolute difference at most `1e-8 + 1e-12 × abs(reference)`. Profit terms, methane components, annual/per-hectare OM values and GHG components are checked separately. A missing original unit remains marked missing, even where annual and area data corroborate a per-hectare basis.
3. 不启用未开启的限制。未确认、缺币种、来源不完整或不符合估算条件的项不以零值替代。不确认权重如何参与选择，也不将保存的连续头数四舍五入后声称重现桌面搜索。
4. Dormant bounds stay dormant. No inference about weighting, rounding fractional headcounts, initialization, repair, feasibility, selection, convergence or equivalence to a native optimization run.

合成测试 / Synthetic checks:
`node --test tests/farmdesign-environmental-objectives.test.mjs tests/farmdesign-objective-evidence.test.mjs tests/farmdesign-annual-crop-energy-objective.test.mjs tests/farmdesign-annual-profit-constraint.test.mjs tests/farmdesign-native-candidate-review.test.mjs tests/farmdesign-zero-eggs-profit.test.mjs tests/farmdesign-zero-allocation-energy.test.mjs`

### 年度临时用工与家庭闲暇 / Annual casual labour and household leisure

临时用工只核对保存的 `sLabour:LabourBalance.Balance:Casual` 限值。家庭闲暇使用 `LabourBalance:Labour balance:HouseholdLeisureTime`，可核对启用限值，或作为最大化目标；兼作两项时使用同一个核算值。保留负值、闭区间及原项目的方向和权重。目标权重缺失时该目标不核算，仍可核对同一声明涵盖的有效限值。适用已确认的 4.21.7.0 单户单成员年度用工台账；目前不涵盖非零农外用工、分时段劳动或复杂畜群替代。

Casual labour uses only the saved constraint `sLabour:LabourBalance.Balance:Casual`. The `LabourBalance:Labour balance:HouseholdLeisureTime` pointer supports an active constraint, a maximization objective, or both. A missing objective weight does not invalidate a separately active limit or supply an implicit weight. Units are h/year. Negative accounting residuals are not observed leisure or hours actually worked. A changed candidate requires a new, matching annual declaration.

Source: Farm DESIGN Manual 4.21.7 (25 April 2019), §6.7, pp. 40–42, and §7.5(d), p. 61; the public [author inputs](https://doi.org/10.17632/n3sk27ggwf.1) contain the leisure pointer and roles in their 4.21.5.0 settings. Six matched 4.21.7.0 annual archive pairs reproduce both component values exactly (12/12). The archived casual field omits its unit label; independent checks of its five annual components and the manual confirm the hours basis without filling the original label. The six course inputs did not enable these two saved roles. Enabled-role/negative-value and changed-input checks use explicitly synthetic tests, not additional native objective or optimizer results.

`node --test tests/farmdesign-native-annual-labour-roles.test.mjs`
