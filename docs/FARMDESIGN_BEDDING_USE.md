# FarmDESIGN 4.21.7.0 垫料供需 / Annual bedding balance

## 计算口径 / Basis

打开“养分与土壤 → 垫料供需与饲喂前损耗”。确认同一农场、同一年度的作物产品用途和面积。如需比较垫料供需，还须核实后备畜在内的畜群头数，以及每头每日垫料配给量与作物垫料是否采用同一干基。

In **Nutrients and soil → Bedding requirements and pre-intake feed loss**, review the farm-year, land and product allocations. For an annual balance, also confirm herd counts, replacement links and that the daily allowance uses the same dry basis as the supply.

| 量 / Quantity | 算法 / Calculation | 单位 / Unit |
|---|---|---|
| 供给 Supply | 作物产品直接分配作垫料的数量合计。普通模式用年分配量；完全自给模式按七种用途的权重分配自产干物质。 / Sum the crop quantities assigned directly to bedding. Use fixed annual quantities or, in full self-supply, allocate harvested dry matter across all seven destination weights. | kg DM/year |
| 需求 Demand | 按畜群计算，再合计：头数 × 每头每日配给量 × 365。 / Sum head count × daily allowance per head × 365 across herds. | kg/year |
| 偏差 Deviation | （供给 − 需求）÷ 需求 × 100。正值为有余，负值为短缺。 / 100 × (supply − demand) / demand. Positive means a surplus, negative a shortfall. | % |

固定分配量计入供给，即使相应作物没有场内种植面积。供给不等于农场自产量。饲喂前损耗参与粪肥物料核算，但不增加垫料供给。年需求按 365 天换算，不按圈舍停留时长或非放牧日数折减。全年需求为零时，保留供给与零需求，偏差不报百分数。

Fixed allocations count even if the crop occupies no farm land. Supply need not be farm-grown. Feed lost before intake contributes to the manure input, not bedding supply. The annual requirement uses a full year, not just time in housing or outside the grazing season. When annual demand is zero, supply and demand remain visible and no percentage is shown.

## 数据与范围 / Inputs and scope

- Farm DESIGN Manual, version 4.21.7, 25 April 2019：§6.2 第 23 页 Destination 页面；第 69 页 `PRD.ToBedding` 为 kg DM；第 72 页 `ANM.BeddingSupplied` 是每头每天供应的秸秆量，标为 kg/day。按原模型直接年化，不另作鲜干重换算。 / The Destination screen is on p. 23. The crop field on p. 69 uses kg DM. The animal field on p. 72 uses kg/day per animal. The monthly or fresh-mass equivalent is not estimated.
- 仅限全年在场畜群和完整的同一农场年度表。后备关系采用原有的整场校验。配给量为正时，后备畜记录头数和按更新率计算的头数必须一致；出现多重来源、嵌套、正好半头等不明确情况时，不给出需求和偏差。 / Complete annual ledgers and on-farm herds only. For positive allowances, stored and resolved replacement counts must match. Ambiguous linked herds, nested replacements or half-head ties withhold requirement and deviation.
- 不判定供应来源的经济性、最佳配给、环境损失或整场可行性。 / No procurement cost, recommended allowance, environmental loss or whole-farm feasibility is inferred.

## 同例核对 / Same-input checks

对照 6 份 4.21.7.0 原始结果，年供给和年需求各 6 项一致。3 份具有正需求的案例都存在短缺，3 个百分比一致。另 3 份的需求为零，原结果中的偏差占位值不参与比对。若将饲喂损耗也算为供给，会有 5 份不符；若按圈舍时长或非放牧期折算需求，会有 2 份不符。

All six supplies, six demands and three defined deviations match the 4.21.7.0 reference reports. All three defined deviations were shortages. The other three projects had zero demand; their zero placeholders were excluded from percentage comparisons. Counting feed loss as supply disagrees in five projects. Prorating allowances by stable time or non-grazing days disagrees in two.
