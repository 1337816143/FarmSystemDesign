# 年度经营利润约束 / Annual operating profit limit

在 FarmDESIGN 网页版的「年度核算」内，导入 4.21.7.0 格式的完整年度数据并核对收支、原币与各笔量价单位。只有原项目启用了全场经营利润的上下限，才显示区间判断。展开「查看毛利与费用」可核对各项金额。

Import the complete 4.21.7.0 annual project in FarmDESIGN → Annual accounting. Confirm the income and expense coverage, source currency and quantity/price units. An enabled whole-farm profit limit opens a range check. Expand **Review margins and costs** for the calculation.

## 核算依据 / Accounting basis

- 全场经营利润（原币/年）＝作物毛利＋畜牧毛利－一般费用、土地、机械、建筑、农药、购入肥料、绿肥、常规雇工和临时雇工九项费用。畜产品产值扣除饲料、垫料、畜群直接成本、利息和其他畜牧成本后得到畜牧毛利。家庭劳动回报计入经营利润。家庭自用食物另在预算中扣除，不重复扣减利润。
- Whole-farm operating profit = crop and animal gross margins less general, land, equipment, building, pesticide, purchased fertilizer, green manure, regular hired labour and casual hired labour costs. Animal gross margin deducts feed, bedding, direct animal, interest and other livestock costs from animal product returns. Profit includes return to family labour. Household food use is deducted separately in the free budget.
- 核对的是 EconomicResults:EconomicResults:OperatingProfit 对应的 EconResults.OperatingProfit，不用每公顷利润、家庭自由预算或存档的 Original 数值。按未舍入金额检查闭区间；项目未启用此约束、只设为目标时，不判断上下限。
- The browser recomputes annual operating profit, not profit per hectare, free budget or a stored Original value. It applies inclusive bounds to the unrounded amount. A profit objective alone does not activate this check.

## 限制 / Limits

除[年度核算的输入条件](FARMDESIGN_ANNUAL_STRUCTURE.md)外，肥料和农药须逐项确认数量单位与单价分母一致。千克与每吨单价可用于收支表，但不据此核对原区间。不折汇，也不从名称猜单位。未分配用途的自给产品、未定价的粪肥、需核算外部购销的有价粪肥、缺少畜产品记录或含未支持畜产品的畜群，不报告区间判断。逐作物施用台账、非零畜群直接成本、额外收支等仍不在核算范围内。

In addition to the annual input requirements, every fertilizer and pesticide must have a confirmed direct quantity/price basis. A kg-to-tonne conversion is supported by the independent budget but not by this bound check. No currency or physical unit is guessed. Unsupported cases include unallocated self-supply, missing manure prices, priced manure requiring external transactions, incomplete herd products and products other than supported meat and milk. Crop-level application ledgers, nonzero direct animal costs and extra income or expenses remain outside this scope.

本项不判断全场可行性、不排序、不接入优化器。修改输入或声明后须重新核算。

This single-limit check cannot establish whole-farm feasibility or rank plans and is not an optimizer input. Editing the input or declarations clears the result.

## 同输入核对 / Same-input verification

六份原版基线中，三份启用该约束，三份只将利润设为目标。量价按相同单位直接相乘时，前三份的上下限判断全部一致；每份核对两项毛利、九项费用、七项畜牧明细和经营利润。57 个字段中 50 个逐位一致，全部满足绝对差不超过 1e-8 + 1e-12 × 原值绝对值。各字段有重复反映同一笔金额的合计项，不能视作 57 个独立输出。另有一份只改一般费用的留存试验：经营利润反向等额变化。原币沿用项目标签；这些核对未独立证明原账每条物料的物理单位。

Three of six saved 4.21.7.0 baseline runs enabled the profit limit. The other three were objective-only. Under the matching quantity/price assumption, all three bound statuses agreed. Each ledger covered two gross margins, nine costs, seven animal-margin fields and profit. Of 57 overlapping checks, 50 were bit-identical and all met the stated tolerance. A separate recorded change to general costs gave the opposite, equal change in profit. The stored arithmetic does not independently establish each product's physical unit or the equivalence of the full economic module.

- Node: `node --test tests/farmdesign-annual-profit-constraint.test.mjs`
- Browser: `python tests/farmdesign_annual_profit_limit_browser.py` (or `--built` after building the site)

## 只作目标的经营利润 / Profit without an enabled bound

此处只适用于「项目决策与约束」中列为最大化目标、未启用利润上下限的项目。逐项确认自给产品的七种用途均为零后，其产值仍按产量与单价计入作物毛利，不计为现金销售额。蛋类记录限产量、自用、饲用和非放牧期比例均为零，商品比例为 1，且未启用自给分配。蛋类实际产量非零时不套用这一条件。

This extension is limited to a profit objective with no enabled bound. For a self-supplied product, confirm all seven uses are zero. The annual crop margin includes production value, not inferred cash sales. The egg record is supported only with no production, feeding or home use, a zero non-grazing fraction, a unit marketable fraction and self-supply disabled. It does not establish the calculation of a productive egg flock.

币种、数量单位、单价分母、附加收支的核对要求不变；启用上下限的经营利润仍按上面的条件核对。A source currency label and direct price units remain mandatory. The existing checks on active profit limits are unchanged.
