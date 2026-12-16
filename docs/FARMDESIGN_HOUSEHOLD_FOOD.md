# 家庭食物供给与自给率 / Household food supply and self-supply

**网页工作台 → 年度核算 → 家庭食物供给与自给率。** 仅核算 4.21.7.0、网络模式 None、同一农场同一年度的完整 24 表。打开其他版本时，可单独运行水果和牛奶的虚构示例，不代入或改写当前农场。计算在浏览器内完成，不传送表格或导出文件。

**Browser workbench → Annual accounting → Household food supply and self-supply.** The current-farm calculation uses a complete, one-year 4.21.7.0 input with network mode None. Other versions can run a separate, fabricated fruit-and-milk example. All processing is local; neither the tables nor the report is uploaded.

## 供给、产出与份额 / Supply, production and share

| 量 / Quantity | 计算 / Calculation |
| --- | --- |
| 作物鲜产量 / Fresh crop production | 按作物编号汇总各轮作表面积（ha），乘产品鲜产量（kg/ha）。 / Sum areas by crop ID over rotations and multiply by fresh yield. |
| 作物家庭分配 / Crop home use | 普通分配：家庭自用干重除以干物质比例。完全自给：鲜产量乘家庭自用权重占全部七项权重的比例。全为零时不分配。 / Fixed uses are dry kg divided by the dry matter fraction. Full self-supply splits annual fresh output by the household weight over all seven uses; zero weights assign nothing. |
| 畜产品 / Animal products | 可用鲜量＝有效头数 × 日产鲜重 × 365 × 可用比例。自用按记录的年鲜重。 / Marketable fresh output = resolved heads × kg fresh per head per day × 365 × marketable fraction. Home use is entered as fresh kg per year. |
| 单项自产份额 / Farm share per product | 普通分配用同一质量基准计算 min(1, 产出/全部用途)，完全自给按 1。 / For a positive assigned amount, use min(1, production / all uses) on the same mass basis, or 1 for full self-supply. |
| 自给率 / Self-supply (%) | 各产品的家庭供给量乘其自产份额，逐项相加后除以同组总供给量，再乘 100。按营养素时用该营养素供给量作权重。分母为零时导出 null，不报百分比。 / Sum the farm-sourced quantities and divide by total household supply in the same food group or nutrient. A zero denominator yields null. |
| 家庭供应与已分类产出 / Home supply vs classified output | 家庭分配含外购补足，未分类产品不归入其他食品。只用已分类食品产量折算年产出；不要求其分配给家庭。 / Home allocations may include purchased amounts. Unclassified products are tracked separately and excluded from food production. Classified output does not require home consumption. |

七种作物用途为还田、喂养、垫料、家庭自用、焚烧、薪材与能源生产。相同名称不同编号的产品分别计算。
The seven crop uses are soil return, feed, bedding, household use, burning, firewood and energy production. Products with different IDs are not merged by name.

每千克鲜重折算：蛋白质和脂肪为鲜基百分数 × 10 g；磷为干基百分数 × 干物质比例 × 10,000 mg；钾为干基百分数 × 干物质比例 × 10 g。磷、钾是元素量。
Per kg fresh: protein and fat = fresh-weight percentage × 10 g; elemental P = dry-weight percentage × dry matter fraction × 10,000 mg; elemental K = dry-weight percentage × dry matter fraction × 10 g.

同一单人家庭另列食物组和四种营养素的自产量、估算外购补足量：自产量按各产品的家庭供给量乘其自产份额后加总；外购补足量为年供给量减自产量。食物组用鲜重千克/年，蛋白质、脂肪、钾用克/年，磷用毫克/年。外购补足不记录交易或购买费用。供给为零时两项量均为零，自给率留空；多成员家庭不显示这项分解。
For a single-member household, the additional annual table shows farm-sourced quantity and estimated purchase complement for each food group and four nutrients. Farm-sourced quantity sums the supplied amounts times each product's farm share. The complement is annual supply minus farm-sourced quantity. Food groups use kg fresh/year, protein, fat and potassium use g/year, and phosphorus uses mg/year. The complement does not record purchases or costs. Zero supply gives two zero quantities and a blank percentage; the split is withheld for households with other member records.

## 适用输入 / Supported inputs

- 需要作物和畜产品两份台账及一个家庭。19 个保留因子分组（含未分类）各一条，四项因子全部为 1。食品范围：谷物、其他水果、富含维生素 A 的水果、奶及奶制品、肉类及未分类项。其他 13 组不能据此推断产出或消费。 / Both crop and animal product ledgers and one household are required. The 19 unique retention rows, including unclassified, must each have a factor of 1 for all four nutrients. Scope: cereals, other fruits, vitamin A rich fruits, milk and milk products, flesh meats, and unclassified products. No inference is made about consumption or output of other groups.
- 继承[年度畜产品](FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md)的头数、后备畜群和用途检查。仅外购供家庭食用、畜产品返饲和自用同时有缺口、正值作物脂肪或肉类蛋白质和脂肪等分支缺乏同输入正值对照，不外推。 / Annual headcount, replacement and product allocation checks follow the [animal product ledger](FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md). Unsupported branches include purchases-only household supply, competing feed and home uses of an animal product in shortage, positive crop fat, and positive meat protein or fat contributing to the report.
- 不把未录入的成分当成实际食物成分。零是记录的分配量或按所填成分计算的结果，不代表真实摄入为零。导出保留 19 项分组台账和已分类食品的营养素产出小计。未录入正产出的已分类食品时，页面不展示产出数值。 / Zeros are bookkeeping amounts or arithmetic results from entered composition, not evidence of zero dietary intake. The export includes all 19 group rows and the classified production subtotals. The screen withholds the latter when no classified product has positive output.
- 不计算膳食能量、需求、达标率、膳食多样性、营养供给人数当量或约束，不参加优化。 / No dietary energy, requirements, adequacy, diversity, nutrient-yield person equivalents, constraints or optimization.

## 同输入核查 / Matched checks

六份 4.21.7.0 基础案例逐项比较：食物组年供给 114 项和有分母的自给率 6 项；四种营养素的年供给 24 项、已分类产出 24 项和自给率 13 项，共 181 项，其中 42 项非零。只有一份含明确食物组的正产量。原版在这些案例中的需求值为缺省占位，不作为膳食需求。仅此范围有对照，不代表完整营养模块与桌面版等价。

Six 4.21.7.0 base cases: 114 food-group supplies, 6 defined food-group shares, 24 nutrient supplies, 24 classified production amounts and 13 defined nutrient shares. Of the 181 comparisons, 42 have nonzero reference values. Only one case has positive production assigned to named food groups. The source cases have placeholder requirements, not real dietary needs. This is scoped coverage, not full Nutrition parity.

六份案例中，有正供给的六条食物组和十三条营养素记录可用原版供给量和自给率独立折算自产与补足量。原版导出未直接列外购交易或逐产品自产、外购量。产品分配按记录编号处理，不把同名当作同一产品。
The six positive food-group rows and thirteen positive nutrient rows can be reproduced independently from archived supply amounts and farm shares. The original export does not show purchase transactions or a separate source split per product. Product allocations are joined by record ID, not name.

依据 / Sources: [FarmDESIGN 源资料与单位 / sources and units](FARMDESIGN_SOURCE_SPEC.md) §§3.4, 6; FarmDESIGN manual §6.11 pp. 46–51; [Ditzler et al. (2019)](https://doi.org/10.1016/j.agsy.2019.02.008) for the farm-household framework. Numerical checks use same-input archived model results; they are not independent on-farm observations.
