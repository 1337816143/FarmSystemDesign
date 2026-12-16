# FarmDESIGN 4.21.7.0 土壤收支残差 / Soil budget residuals

**SoilLosses 是年度土壤收支残差，不是监测到的淋失量、侵蚀量或污染量。** 网页从同一年度的原始输入独立计算。正值为账面盈余，负值为账面缺口；不截断负数。全场为 kg 元素/年，每公顷为 kg 元素/ha/年。N、P、K 分列，不用氧化物口径。

**SoilLosses is a signed budget residual, not a measurement of leaching, erosion or pollution.** A positive value is a surplus and a negative value is a deficit. Whole-farm totals are kg of element/year. Rates are kg of element/ha/year. P and K are elemental, not oxides.

## 计算范围 / Scope

同一农场、同一年、24 张完整年表，包括空表。限有作物、畜群及畜产品的种养结合农场，沿用[全场收支](FARMDESIGN_FARM_GATE_NPK.md)、[粪肥站点](FARMDESIGN_ANNUAL_MANURE_SITES.md)和[处理前粪肥干物质](FARMDESIGN_MANURE_DRY_MATTER.md)的输入核对。畜群无场外活动，家庭消费的氮磷钾全量离场。自产粪肥全量还田，无外运、燃料或粪肥发酵，不能按田块另行指定自产粪肥。粪池自给方式一致，垫料及饲喂前损耗进入同一确认的粪池。接收池须是有排泄分配的舍内池；无排泄分配的舍内或院内池只支持接收饲喂损耗。未支持只有直接垫料而无饲喂损耗的路径。

One 24-table year, one mixed farm and one household; crop-only projects are outside scope. The same farm gate and manure-site checks apply. All own manure returns to soil, with no off-farm animals, manure exports, manure digestion, fuel use or field-specific own manure. All manure pools use one supply mode. One reviewed pool receives bedding plus pre-intake losses. A stable with a positive share can receive both; a zero-share stable or yard can receive feed losses alone. Bedding without feed losses is outside the checked routes.

购肥台账缺失、购入量或干物率无效、正购入但干物率为零、存在分田块购肥分配时，暂不判定受影响的残差。储存或发酵损失资料不足时，氮的相关路径暂停；仍有依据的磷、钾分项保留。作物净吸收为负、场内流向不明或两条核算路径不符时，不给该元素残差。结构、所有权、面积、消化率、站点或去向不符则拒绝该次核算。

Missing purchases, unverified product or dry weights, a zero dry matter percentage on a positive purchase, or field-specific fertilizer allocations withhold dependent totals. Unresolved N conversion does not erase supported P/K components. Negative net uptake, missing flow terms or reconciliation failure withhold the affected residual. Unsupported tables, ownership, area, dry-matter digestibility or routing stop the calculation.

## 公式 / Calculation

1. **直接还土 / Direct returns.** 普通用途按 kg 干物质/年；完全自给按生产干重乘各用途占七项用途合计的比例。直接还土的 P、K 按元素量；N 乘 (1 − Deposition_N2O_EF)。这里重现核算表口径，不能用温室气体报告的 Residue_N2O_EF 替代。Fixed uses are dry weights; full self-supply uses proportional weights. Only N has this deduction. The residue emissions factor does not reproduce the annual return ledger.
2. **畜群和垫料 / Herd and bedding.** 进入畜群的净饲料含返饲畜产品。粗蛋白百分数 CP = 625 × 摄入 N / 摄入干重。粪氮 = 摄入 N × [1 − (0.929 − 3.48/CP)]；尿氮 = 畜群排出 N − 粪氮。各池按年排泄权重分配；垫料及饲前损耗按实际接收池分配，不再乘排泄权重。Pool organic N = 0.97 × allocated faecal N + bedding N. Mineral N = allocated urinary N + 0.03 × allocated faecal N. The [animal flow](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md) and bedding ledgers are recomputed, not imported.
3. **逐池损失 / Pool stages.** 排泄损失 = 初始矿质氮 × 排泄损失率。储存损失按排泄后矿质氮乘好氧、厌氧加权损失率。两条并行储存路径分别计算：净释放 = 占比 × 降解率 × (初始有机氮 − 初始碳 × 微生物效率 / 微生物碳氮比) / (1 − 微生物效率)。施用损失 = (排泄后矿质氮 − 储存损失 + 储存净释放) × 施用损失率。Net release transfers N from organic to mineral pools; it can be negative and is not an additional loss. Applied P and K contain excretion plus bedding in this scope.
4. **发酵与购肥 / Digestion and fertilizer.** 作物发酵的氮磷钾按进料元素量返回。发酵前作物碳按有机质的 45%（垫料、粪尿按 50%）。本项仅核对作物发酵、微生物效率 0.35、微生物 C:N 为 12、消化和施用损失系数为 0.015、0.05 的设置。消化液矿质氮核算项 M = (进料 N − 进料 C × 0.35 / 12) / (1 − 0.35)。施用修正项为 0.05 M；无粪肥发酵时，不能再按消化损失率扣一次进料总氮。M 的负值只保留原版核算符号，不代表物理存量为负。The signed crop digestate calculation is limited to the checked settings; this is not a general digester model. Purchased fertilizer N loss = gross N × mineral fraction × application loss fraction, calculated per product.
5. **粪肥净项 / Net manure.** 挥发净项 V = 逐池的排泄、储存、施用氮损失之和 + 购肥施用氮损失 + 消化液施用修正项。场内粪肥净项 = 畜群排出 + 垫料和饲前损耗 + 作物发酵返回 − V。含购肥的净项 = 场内净项 + 购入肥料总量。V applies to N only. The original OwnManure term already subtracts purchased fertilizer volatilization; it is not an independent measurement of home-produced manure.
6. **土壤残差 / Residual.** 净沉降 + 非共生固氮（仅 N）+ 直接还土净量 + 含购肥的粪肥净项 − 作物净吸收 − 侵蚀。作物净吸收已经扣除净共生固氮。侵蚀依据 mm/年 × 13,000 kg 土壤/ha/mm × 元素质量分数 × 全场面积。As independent checks, applied pools plus crop digestate and purchased fertilizer net of their adjustments must reproduce total manure, and farm balance minus erosion, V and the direct-return N deduction must reproduce the residual. Neither check substitutes for missing inputs.

### 施用前消化液 / Digestate before field application

在“土壤收支残差与分项 → 查看收支构成”中，现有的作物发酵投入行同时给出消化液总氮、总磷或总钾，按全场 kg 元素/年计。这里采用 4.21.7.0 所核对的纯作物原料路径：粪肥不发酵，作物发酵投入的各元素量等于施用前消化液的相应总量。不是田块实测施用量，不与粪肥净项重复相加。

The soil budget’s **View components** detail reports digestate N, P and K before application, in kg of the element per farm per year. Only for this checked crop-only pathway, each amount equals the crop input to digestion. It occupies that same row. It is neither a measured field application nor an additional term in the budget.

消化液有机氮 = 总氮 − 带符号的矿质氮核算项。矿质氮项为负时，有机氮核算项可高于总氮。施用修正项另列，不能从施用前总氮再扣一次。肥料购入环节资料缺失只影响依赖该环节的项，不据此填补场内粪肥净项或土壤收支残差。

Digestate organic N is total N minus the signed mineral N term. A negative mineral term makes the organic term larger than total N under this convention. The application adjustment is separate. Missing fertilizer data still withhold downstream net manure or residuals that require them.

同一输入核对：六份 4.21.7.0 原始报告的 `Energy.Digestate.Mass.N/P/K`、`MineralN` 和 `OrganicN` 共 30 项，20 项非零，含 1 项负矿质氮。土壤收支明细复用同一次计算中的 `CropProductsToFermentation`、`digestateMineralN`。除已核准的发酵参数外，仍按“作物进入发酵”列示输入，不据此推断消化液组成。

Same-input checks covered 30 values from six original 4.21.7.0 reports, including 20 nonzero values and one negative mineral N term. No second digestion model is used. Unsupported process settings retain the crop-input label and do not imply a digestate composition.

### 各环节养分利用率 / Component efficiencies

在“土壤收支残差与分项”里，分别展开氮、磷、钾下的“各环节养分利用率”。每个百分比均为本环节年输出占年输入的比例。两端均用 kg 元素/年。全场输出与输入的比例仍在“全场养分收支”内。百分比不再除以面积。

Expand **Nutrient use efficiency** for N, P or K in the soil budget. Each percentage is annual output divided by annual input, with both measured in kg of the element per year. The farm-gate percentage stays in the farm account. None of the ratios is divided by land area.

| 环节 / Component | 年输出 / Annual output | 年输入 / Annual input |
|---|---|---|
| 畜群 / Livestock | 自产畜产品中返饲、家庭自用和可外供的部分 / Farm animal products fed back, consumed at home or available to export | 扣除饲喂损耗的作物饲料和返饲畜产品 / Crop feed after loss plus animal products fed back |
| 粪肥 / Manure | 本范围无粪肥外销，输出为含购肥的肥料净入土项 / Net fertilizer credited to soil, including purchases, with no manure export in this scope | 畜群排泄物、外购肥料及进入粪肥的作物产品（垫料、饲喂损耗、作物发酵产生的消化液） / Excreta, fertilizer purchases and crop transfers to manure (bedding, feed losses and crop digestate) |
| 土壤与作物 / Soil and crops | 作物用于外供、自用、饲喂和粪肥的养分总量，扣除外购作物产品养分 / Transfers to exports, home use, feed and manure less imported crop products | 肥料净项、沉降，以及氮的共生与非共生固定 / Net fertilizer, deposition and, for N, symbiotic and non-symbiotic fixation |

全年的作物净输出可能超过当年记录的输入，按实际比值列出，不截为 100%。这些比率不表示作物回收了当季施入肥料的百分之多少。输入为零时无百分比；农场外放牧、粪肥外销及发酵、逐田分配自产粪肥等不在此处的核算范围。外购肥料口径不全时，粪肥和土壤与作物的比率留空，畜群仍可单独核算。

Net crop output can exceed recorded inputs for the year. Ratios are not capped at 100% and do not measure recovery of the current fertilizer application. A zero input has no percentage. Off-farm grazing, manure sales, manure digestion and explicit field allocations of own manure remain outside this calculation. Unresolved fertilizer purchases block dependent ratios but not a verified livestock result.

依据 / Source: *Farm DESIGN Manual*, version 4.21.7, 25 April 2019, §6.6, pp. 38–39. 对照 6 份 4.21.7.0 原始输入与结果，畜群 18 项、粪肥 15 项、土壤与作物 15 项相符。另 1 份项目的外购肥干物率为零且有逐田购肥分配，6 项不计算。每公顷表中的相同比率不重复计数。 / Six original reports: 18 livestock, 15 manure and 15 soil–crop percentages matched. Six dependent percentages for one report with a zero dry-matter purchase and field-specific fertilizer records were withheld. The same percentages in the per-hectare reports are not separate comparisons.

## 核对 / Checks

六份同版本年度输入，先计算再对照原始报告，不把原报告或保存的 Original 列作为输入。五份可完整计算，另一份购肥量为正而干物率为零，保留可独立核对的分项，不判定该案土壤残差。五份 × 三元素 × 两种尺度共 30 个残差均与原始值相符。15 个施用粪池的九项中间量共 135 项相符，包括五个负储存净释放项。六个消化液矿质氮项中有一个为负。比对容差为 10⁻⁸ + 10⁻¹² × |原始值|。

In six archived inputs, all 30 supported soil residuals and all 135 tested pool terms matched within tolerance. The six files are not six independent field validations. One positive-purchase/zero-dry-matter case is withheld. No private files or saved answers are embedded.

只有在另行确认后才比较 sNPK:NutrientFlow.SoilLosses:N、:P、:K 的启用约束。原报告注明单位为 kg element/ha/year，按每公顷值与上下限比较，含端点。10 条启用记录中 9 条可核算（N、P、K 各 3 条），另 1 条 N 不判定。只检查所选限值，**不评估整场方案是否可行，不参与搜索或排序**。

Only explicitly confirmed, enabled soil residual limits are checked in kg element/ha/year, with inclusive bounds. Nine of ten active entries had an eligible value; one N limit was withheld. These are checks of individual limits, not optimizer or whole-farm feasibility claims.

背景及公式依据 / Background: [Groot, Oomen & Rossing (2012)](https://doi.org/10.1016/j.agsy.2012.03.012), [source notes](FARMDESIGN_SOURCE_SPEC.md) and [soil study](FARMDESIGN_SOIL_STUDY.md). 版本特定的还土、发酵及挥发口径来自同输入核对，不把早期论文当作 4.21.7.0 算法证明。

## 残差和挥发净项合计 / Residual plus net volatilization

按原版 TotalLosses：土壤收支残差 + 挥发净项。在当前范围内，挥发的元素氮按分项核算，磷、钾没有挥发项；侵蚀已在残差中扣除，不另加。保留原版的正负号；合计并非实测流失。六个年度项目中，五个可比项目的氮、磷、钾共 30 项年度及单位面积结果吻合，最大绝对差约 4.55 × 10⁻¹² kg 元素/年；另六项因同一项目的购肥干物率记录留空。

Native TotalLosses adds the signed soil budget residual and the net volatilization term. Within this scope P and K have no volatilization term. Erosion has already been deducted in the residual and is not added back. Do not interpret the aggregate as measured loss. Thirty comparable annual and per-hectare values in five archived 4.21.7.0 projects matched; six values in the remaining project were withheld.
