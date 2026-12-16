# 农场年度生产与毛利明细 · Annual enterprise accounts

## 在哪里查看 / Where to find it

**FarmDESIGN → 年度核算 → 年度劳动与家庭收支 → 作物毛利、作物产品与畜产品产值**。
原档须含启用的年度经营利润指标。先核实原币种、完整年度收支和投入品计价单位，核算后再确认产品的计量单位。切换农场、修改声明、重新核算或关闭本次确认后，需要再次确认单位。明细只在本页显示，不会修改原档、核心试算结果或搜索条件。

**FarmDESIGN → Annual accounting → Annual labour and household finances → Crop margins and product values**.
Use a supported complete annual account with operating profit active. Confirm the original currency, input purchase units and product units. Confirmation is local to the current view. The breakdown does not edit the annual source document or output, change any objective, assess feasibility, or search for a solution.

## 三种账目 / Three ledgers

| 表 / Table | 分母与单位 / Basis | 计量方法 / Calculation |
| --- | --- | --- |
| 作物毛利 / Crop margins | 各作物的种植面积（公顷）；原币种/年及原币种/公顷/年。Crop hectares across rotations; source currency per year and per crop hectare per year. | 该作物所有产品的产值，加补贴，减种植成本和外包费用。三项费用或补贴均为每公顷金额乘该作物面积。Total value of its products plus subsidies less cultivation and contract work. Each input rate is multiplied by that crop's area. |
| 作物产品 / Crop products | 产量、用量和发酵投料：千克干物质/年。价值按鲜重计。Dry kg/year for production, farm use and digester input; valuation uses fresh kg. | 鲜产量＝作物面积 × 鲜品单产。干产量＝鲜产量 × 干物质含量（%）÷ 100。产值＝鲜产量 × 鲜品单价。Fresh mass = crop hectares × fresh yield. Dry mass = fresh mass × dry matter percentage / 100. Value = fresh mass × fresh price. |
| 畜产品 / Animal products | 千克鲜重/年；鲜品单价为原币种/千克。Fresh kg/year; source currency per fresh kg. | 可利用鲜重＝该畜群核算头数 × 每头日产量 × 365 × 可利用比例。供饲与家庭自用计入场内用量。产值＝可利用鲜重 × 鲜品单价。Marketable mass = modelled heads × daily production per head × 365 × marketable fraction. Feed and home use make up farm use. Value = marketable mass × fresh price. |

**产值含自用，不能当作销售收入。** 账面差额为场内用量减产量。正值表示该项用量超出自产量；负值也不能证明已经出售。作物和畜产品分别按干重和鲜重记量，不能合计成一种重量。同一畜群的不同产品可能重复显示头数。

**Production value includes output retained on the farm.** It does not measure cash sales. The balance is farm use minus production. A positive balance means farm use exceeds production; a negative balance is not a sales transaction. Crop and animal amounts are on different bases; neither these masses nor repeated head counts should be added together.

### 场内用量和自给比 / Farm use and self-supply ratio

- 作物场内用量合计还田、供饲（损耗前）、垫料和家庭自用；发酵投料单列。自给比＝干产量 ÷（场内用量＋发酵投料），可以超过 1，与饲料养分自给率不同。普通分配按年度干重；启用完全自给时用各用途的权重分配干产量，分母包括发酵。有产量而权重全为零的产品，只有在允许的无区间目标下逐项确认未分配后才可查看。
- Crop use sums soil return, feed before losses, bedding and home consumption. Digester input is separate. Self-supply is dry production divided by farm use **plus** digester input; it may exceed one. This is not nutrient self-sufficiency in a ration. Absolute uses are annual dry kg. For full self-supply the model allocates production by relative weights including the digester. A zero-weight product is unallocated only after an explicit, eligible objective-only declaration.
- 作物面积为零时不计算单位面积值；总用量为零时不计算自给比。The web view displays N/A for per-hectare amounts on unplanted crops and ratios without a positive denominator. Native placeholders of zero and one respectively are not interpreted as measurements.

## 版本与依据 / Scope and evidence

FarmDESIGN 4.21.7.0. See [annual profit accounting](FARMDESIGN_OPERATING_PROFIT_LIMIT.md) and [source inventory](FARMDESIGN_SOURCE_SPEC.md). The manual's economic-results section (§6.12, pp. 51–53) and unit tables describe the fields. The formula printed on p. 52 subtracts the subsidy; the 4.21.7.0 calculations **add** it in all 15 applicable nonzero rows. The per-hectare margin uses the crop's own area, not total farm area. Including the digester in the use column would change 13 rows; excluding it from the ratio would change 11.

Six archived original runs were checked without importing any answer into the evaluator. Five had the required declared currency and supported operating-profit accounts (three with limits, two objective-only). One account lacked a usable currency and has no monetary breakdown. Original currency labels are retained; values across currencies are not converted or combined.

| Source fields | Rows | Recalculated amounts or ratios compared | Excluded denominators |
| --- | ---: | ---: | ---: |
| EconResults.CropMarginDict | 77 | 450 | 12 per-hectare |
| EconResults.CropReturnsDict | 142 | 749 | 49 per-hectare and 54 self-supply |
| EconResults.AnimalReturn | 23 | 92 | 0 |

The 23 animal prices are transcribed source inputs, not 23 new calculations. All 1,291 matched at the same sign and within `1e-8 + 1e-12 × abs(reference)`. This is evidence for named fields at the original input points only. It does not verify every edit, new price basis, external manure or heat-use pathway, a sale ledger, or the optimizer. Only validated annual herd configurations are used. Milk requires a marketable fraction of 1, meat the recorded carcass fraction and no feeding, and eggs only the confirmed inactive case. The view accepts up to 250 enterprise rows in total. Missing or incompatible fields suppress the affected view rather than becoming zeros.

明细仅支持上述年度核算条件。六个原始案例中，五个可复算，另一个缺少可用币种。原版对照不等于任意修改后均与桌面版一致，也不表示已完成优化。
