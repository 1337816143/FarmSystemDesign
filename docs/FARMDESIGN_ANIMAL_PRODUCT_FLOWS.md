# 畜产品与饲料流向 / Animal products and feed flows

在 FarmDESIGN 的「养分与土壤」试算载入 4.21.7.0 同一农场、同一年度完整的 24 张表，含空表。核实作物与畜产品的不同单位以及全场面积；每项分列 kg/年和 kg/ha/年。虚构示例使用 **2.5 ha**。网页重新从输入核算，不调用桌面软件，不采用文件自带的原计算值。

Open **Nutrients and soil → Animal products and feed flows**. Confirm all 24 tables (including empty tables), farm area and input units for one 4.21.7.0 farm-year. The fabricated example uses **2.5 ha**. Results are recomputed in the browser from the selected tables, not imported reports.

| 流向 / Transfer | 计算 / Calculation |
| --- | --- |
| 用于饲喂的畜产品 / Animal products used as feed | APR 年饲喂鲜量。不再扣作物饲料的损耗率。 / Annual fresh animal product feed allocation, with no second deduction of crop feed losses. |
| 家庭自用的自产畜产品 / Own output for the household | 先逐种产品比较可用鲜产量与用途。自产充足时取自用鲜量；无饲喂用途的短缺产品最多取可用产量。 / With adequate supply, use assigned home consumption. With a shortage and no feed claim, cap own supply at marketable fresh production. |
| 家庭所需的外购畜产品 / Household requirement from outside | 仅有家庭用途且供给不足的产品，按家庭用量超过自产的部分计。 / For a home-only shortfall, take household allocation less marketable production. |
| 畜产品可外供余量 / Exportable surplus | 逐产品按可用鲜产量扣除饲喂量和家庭自用量，正数为余量。不同产品的余量和短缺不抵消。 / Positive marketable output remaining after feed and home allocation, by product. No netting across products. |
| 进入畜群的饲料 / Feed reaching the herd | [扣饲喂前损耗的作物饲料](FARMDESIGN_NUTRIENT_PILOT.md)与畜产品饲料按同一成分相加。 / Add net crop feed after pre-intake losses and animal products allocated as feed on the same component basis. |
| 畜群排入粪尿的氮、磷、钾 / N, P and K excreted by animals | 逐元素用进入畜群的饲料量减去全部可用自产畜产品的元素量。尚未加垫料，也未计储存和田间施用损失。 / Subtract each element in all marketable animal production from that in feed reaching the herd, before bedding, storage or application losses. |

各项按干物质（DM）、有机质（OM）、碳（C）、氮、磷、钾分别计算。畜产品用[年度鲜量](FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md)乘干物率，再按干重计算各成分；有机质为干物质扣灰分，碳取有机质的 50%。粪尿干物质、有机质和碳另按饲料消化率核算，不沿用氮磷钾差额。年流量除以全场面积得到每公顷值。单独核对的同年全场面积须与作物轮作台账一致。

All six flows distinguish DM, OM, carbon and elemental N, P and K. Multiply the fresh mass by the dry matter fraction. Multiply DM by each dry-basis concentration. OM excludes ash; the historical carbon convention is half the OM. Excreta DM, OM and C require a separate digestion calculation. Divide annual amounts by the whole-farm area checked against the rotation ledger.

## 畜群排泄的干物质、有机质和碳 / Excreta DM, OM and C

有实际作物饲料投入并单独核准能量口径后，作物饲料对粪尿干物质的贡献为该饲料扣除饲喂前损耗后的干物质量 × (1 − 干物质消化率)。按来源逐项扣灰分得到有机质，再乘 50% 得到碳。消化率上限为 0.95。下表中的 E 均取 PRD.VEM；不要将过时的 PRD.TDN 字段与当前的 TDN 单位混用。

With positive crop feed allocations and a separately confirmed farm energy basis, multiply net crop feed DM by (1 − dry matter digestibility). Subtract the ash fraction for each feed to obtain OM and halve OM for carbon. Digestibility is capped at 0.95. In every profile E is PRD.VEM in the selected unit, not the legacy PRD.TDN field.

| 自动口径 / Automatic profile | 取上限前的干物质消化率 / Digestibility before cap |
| --- | --- |
| SV · NE (VEM) · DVE | (E + 210) ÷ 1,563 |
| DMI · ME (MCal) · CP | E × 4.184 ÷ 15 |
| DMI · ME (MJ) · CP | E ÷ 15 |
| SV · TDN (g/kg) · CP | E ÷ 1,000 |

原版对照中，返饲的自产奶按鲜量乘干物率，全部计入这一流向，不能用畜产品饲料表中的消化率占位值 1 扣除。该处理仅有 VEM 和 MCal 两种口径下的返饲奶记录支持，只复现这一核算口径，不是实测消化量。没有作物饲料投入（包括只返饲自产奶）、在用饲料缺能量、口径混用、手工消化率或返饲产品超出支持范围时，这三个分项不出数。能量标签为空或能量值为零须逐行另核。

Archived references include all re-fed farm milk DM in this flow, although a different feed table shows an animal-product digestibility placeholder of one. Observations of re-fed milk cover only VEM and MCal. This reproduces a ledger convention, not measured digestibility. No crop feed allocation (including milk-only feed), missing energy, mixed systems, manual digestibility and unsupported animal feed products withhold these three components. Blank feed labels and explicit energy zeros require separate row confirmations.

## 哪些值暂不计算 / Unsupported branches

- 畜产品饲喂量本身已超过自产时，不推定外购饲喂路径。如果饲喂量可满足，但同一产品的饲喂与家庭自用合计超过自产，家庭的自产、外购份额暂不分摊。 / No allocation of purchased feed is inferred if feeding alone exceeds own output. If feeding fits but joint feed and home claims exceed supply, withhold the split between own and outside household supply.
- 正鲜量缺少有效干物率时暂停本项。缺少单个元素或灰分，只暂缺依赖相应成分的值。畜产品中的元素超过饲料摄入时，不把负差额截为零或当作排泄量。 / A missing or zero dry matter percentage for a positive fresh mass blocks this calculation. Missing elemental or ash content only affects dependent values. A negative apparent excretion residual is withheld, not clipped to zero.
- 畜群后备关系、肉与奶的可用比例、畜产品按用途分配均沿用年度鲜量的适用范围。结果不代表实际成交、家庭实际摄入、完整粪肥产量、全场养分收支或优化可行性。 / Herd replacement, marketable meat and milk and fixed product uses retain the annual product ledger's limits. No observed sale, household intake, complete manure production, whole-farm nutrient balance or optimization feasibility is asserted.

## 对照 / Reference checks

依据 [4.21.7 手册中的单位、畜产品分配及养分流说明](FARMDESIGN_SOURCE_SPEC.md)（第 23–25、30–40、60–62、69–75 页）与六份已归档的原程序同输入结果。每例 36 项，分别核对全场年量和每公顷年量，共 432 项，均在 `1e-8 + 1e-12 × |原版值|` 容差内。其中 312 项原值非零，277 项完全一致，最大绝对差小于 5.83 × 10⁻¹¹。不使用原始案例作网页示例。

All 432 supported comparisons against six archived 4.21.7.0 outputs met the tolerance, including 312 non-zero values. Of these 432 values, 277 were bit-identical. These are 36 component/flow pairs at two scales per case, not 432 independent experiments. No original inputs or report values are distributed.

原有「肥料购入」与原模型 ImportManure 的氮、磷、钾含义一致，均基于 FRT 外购量而非 CFR 的田间用量；不再另设重复一项。六例中五例可比较的 30 项均符合容差。另一例有正购入量而干物率为零，氮、磷、钾的全场年量和每公顷年量（共 6 项）未核定。

The existing fertilizer-purchase card uses the FRT import ledger, not field application. Thirty N/P/K checks of ImportManure across five eligible cases met the tolerance. Annual N, P and K for the farm and per hectare (six values) in one case remain unavailable because a positive purchase had zero recorded DM.

另核对 340 条作物饲料分期消化率，均符合容差。六例有 89 条饲喂用途的作物产品，其中 32 条按完全自给分配；返饲奶 3 条。0.95 上限在实际有饲喂量的记录中没有触发，另用构造输入测试该分支。

All 340 crop-feed period digestibility entries matched. There were 89 crop products used for feed, 32 of them full self-supply, and three re-fed milk entries. The cap did not bind in any positive feed allocation; its effect there is covered by synthetic inputs.
