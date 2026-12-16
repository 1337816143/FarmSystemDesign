# FarmDESIGN 年度元素碳收支 / Annual elemental carbon balance

在 FarmDESIGN 网页工作台进入「养分与土壤」，打开「全场元素碳收支」。可以用该页的虚构示例试算，也可以从工作台修改作物产品、畜产品或肥料的输入，导出当前 4.21.7.0 结构的项目 JSON，再在养分页导入。养分页只读取选中的文件，不写回工作台或上传文件。

## 输入与计量 / Inputs and units

- 作物产品：PRD 的产量按鲜重 kg/ha/年，固定用途按 kg 干物质/年；完全自给时，按用途权重分配当年产量，分产品计算购入量与可外供余量。畜产品：APR 的产量按 kg 鲜重/头/天，自用和返饲按 kg 鲜重/年。
- 肥料：FRT 中的实物购入量 × 干物率 × 有机质比例 × 0.5。使用全年购入，不用 CFR 的田块施入量。干物率按鲜重、有机质比例按干重。正购入而干物率为零、缺少有效含量或未提供购入记录时，不给出肥料碳、总输入、差额和比例。明确记录的零购入和零有机质仍可计算。
- 全场按 kg C/年、单位面积按 kg C/ha/年。比例按年输出 ÷ 年输入 × 100，不按面积再次换算，输入为零时留空。

Read the current project's crop and animal products in their recorded fresh- or dry-mass units. Carbon is half of organic matter. Fertilizer comes from annual purchases, not field application. Unknown or invalid purchase composition does not become zero. Annual and per-hectare masses refer to the same confirmed farm area. The ratio is annual output divided by annual input, in percent.

## 模型账本 / Ledger boundary

| 核算项 | 4.21.7.0 计算口径 | Original accounting |
|---|---|---|
| 输入 | 购入作物产品、家庭外购畜产品和购入肥料的碳 | Purchased crop products, purchased household animal products and fertilizer |
| 输出 | 可外供作物产品、可外供畜产品、外运畜粪、家庭消费后外排的碳。所支持项目不外运畜粪 | Available crop and animal product surpluses, manure exports, and household carbon exported after use. Manure exports are zero within the supported scope |
| 家庭 | 自产与外购的食用碳，原模型按 80% 呼吸、20% 消费后外排，不计家庭返田；外购只计一次，呼吸不重记在场界输出中 | The original calculation books 80% of household food carbon as respiration and 20% as post-consumption exports, with no household returns to soil. Purchases enter once and respiration is not added to farm outputs |
| 畜群呼吸项 | 扣除饲喂前损耗后的饲料碳，减粪尿碳和可用畜产品碳。消化口径未核或剩余为负则留空，不影响单独可算的购入和外供 | Net feed carbon less excreted carbon and carbon in marketable animal products. Withheld when digestibility is unconfirmed or the residual is negative. Otherwise independent input and output rows remain available |
| 侵蚀项 | 面积 × 年侵蚀深度（mm）× 13,000 kg 土壤/ha/mm × 土壤有机质比例 × 0.5。另列，不加进场界输出 | Farm area × annual eroded depth × 13,000 kg soil per hectare per mm × soil OM fraction × 0.5. Shown separately; not part of the farm output total |

差额为输入减输出。这里不把作物从空气吸收的碳记进输入，所以差额可为负，输出也可超过录入的输入；不将比例解释为碳利用效率、土壤固碳或温室气体排放量。现只支持经核对的单户种养结合年度项目，畜群在场、所有自产粪肥留场、无分地块指定自产粪肥、无秸秆焚烧或薪材。未移植作物吸收、作物直接还土、土壤碳库存或整个碳流网络。

The signed balance is a bookkeeping difference, not sequestration or CO₂ equivalent. It does not credit crop uptake from the atmosphere. Current support is one mixed farm and one household, with all livestock on site, no manure exports or field-specific own-manure allocation, no crop burning and no fuelwood. Crop uptake, direct returns, soil carbon stock and the full carbon network are not included.

## 核对 / Verification

以六个保存的 4.21.7.0 年度项目原始输入重新核算，和原版两张碳表对照：18 个字段共 208 项可比数值，146 项非零，最大绝对差约 8.73 × 10⁻¹¹；另八项因同一项目的正购肥量配零干物率未核定。两张表中的比例为同一百分比，并非两次试验。公式依据原手册年度边界、原版作物产品、畜产品、肥料及总账的计算行为。网页发布只使用独立编写的代码与虚构例，不含课程项目、原程序或原手册。

Verification used the original stored inputs for six 4.21.7.0 projects: 208 comparable values across the annual and per-hectare tables, of which 146 were nonzero. The same eight unavailable values all involve one positive purchase with zero dry matter. A percentage displayed in both original tables is one measure, not two experiments. No course data, original executable or manual is distributed.

另见[作物、粪肥与土壤碳流向](FARMDESIGN_CARBON_SOIL_TRANSFERS.md)：作物吸收、根茬和直接还田、挥发与土壤残差在单独一项中核算，不加进上述场界输入或输出。

See [crop, manure and soil carbon transfers](FARMDESIGN_CARBON_SOIL_TRANSFERS.md) for crop uptake, residue retention, volatilization and soil residuals. Those are calculated separately and do not change this farm-gate total.
