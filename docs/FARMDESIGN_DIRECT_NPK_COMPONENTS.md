# FarmDESIGN 4.21.7.0 的 N、P、K 直接分项

在「FarmDESIGN → 打开养分与土壤试算 → 氮、磷、钾分项」载入项目，核对地块面积和单位。本分项从同一农场的一年记录，独立核算大气沉降、固氮、侵蚀、作物吸收和直接还土。不调用原版，不提供完整的农场养分平衡、土壤残差或约束判定。P 和 K 使用元素质量，不用 P₂O₅、K₂O 的质量。农场总量与每公顷量分别报告。

| 分项 | 输入与口径 |
|---|---|
| 大气沉降 | 全场面积 × 年沉降量。氮按 4.21.7.0 的口径扣除这一路径的 N₂O–N；磷、钾不套用氮排放因子。 |
| 固氮 | 净共生固氮为各作物面积乘年共生固氮量后求和，扣除这一路径的 N₂O–N；非共生固氮采用全场面积 × 环境表年固氮量。 |
| 侵蚀 | 年侵蚀厚度（mm）× 每毫米 13,000 kg 土/ha × 侵蚀土的元素质量百分数 × 全场面积。13,000 是此版本采用的历史约定，不能换成现场测得容重或当作当前地块侵蚀预测。 |
| 作物吸收 | 根据鲜产量、干物率及元素含量核算收获物。原版的作物氮吸收字段减去净共生固氮，保留有符号差额；不是收获物氮含量。磷、钾直接用收获物的元素量。 |
| 作物产品直接还土 | 本次只核算磷、钾。普通分配为干物质 kg/年；完全自给使用所有去向的相对权重按产量分配。必须逐项确认无产品的作物与无分配的完全自给产品。 |

从发布说明对应版本的 Farm DESIGN Manual（4.21.7，2019-04-25）第 30–31 页、第 37–39 页及第 42 页复核，结合六份已留存的原程序同输入结果，比较 13 个分项的全场值与每公顷值。156 项都在预定的 `1e-8 + |原版值| × 1e-12` 容差内，111 项精确相等，最大绝对差小于 9.10 × 10⁻¹³；128 项原版值非零。本次没有重跑原软件，课程文件与逐案结果未发布。

**尚未核准的约束依赖。** 17 个存档的启用项含 10 个 `sNPK:NutrientFlow.SoilLosses:<元素>` 和 7 个 `sNPK:NutrientFlow.Balance:<元素>`，数值与原报告的每公顷字段一致；原报告给 10 个 SoilLosses 项写有单位，7 个 Balance 项的单位标签为空。两类指标仍缺其他独立计算的依赖项，包括部分粪肥供给、产品或粪肥进出、还土氮等。不把已完成的直接分项填进完整指标，也不使用原报告数值或已保存的 OUV.Original 替代计算。完整模型、约束及优化均未验收。

## Reuse

`evaluateDirectNpk(document, declaration)` accepts NativeTables v1 with original structure declared as 4.21.7.0, network metrics off, independently confirmed whole-farm area and explicit same-farm/year coverage for FRM, ENV, ROT, RCR, CRP and PRD. Required units, no-product activity IDs and explicitly unallocated self-supply product IDs are part of the `FarmSystemDesign.DirectNpkComponents.v1` declaration. Missing input stays unavailable, not zero. The output's `unresolvedPointers` describes dependencies only; its values cannot be used to score or pass native constraints. Verify the synthetic fixtures with `node --test tests/farmdesign-native-npk-direct.test.mjs`.

Open the **Nutrient and soil pilot** and choose **Nitrogen, phosphorus and potassium components**. The farm-year totals and per-hectare rates for 13 components were compared with stored 4.21.7.0 results in six cases. All 156 comparisons met the tolerance; 111 were exactly equal. The 13 components include net symbiotic fixation and net nitrogen deposition already reported in the soil section. Direct returns exclude N. Erosion uses the historical conversion of 13,000 kg soil/ha/mm, not site-specific bulk density.
