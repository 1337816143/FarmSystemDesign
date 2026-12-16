# 饲料自给率 / Feed self-supply

进入 FarmDESIGN → 年度饲料核算，载入「自产与外购混合示例」或自己的 4.21.7.0 NativeTables v1 文件。核对同一模拟年的 24 张表、放牧期及空缺产品，完成能量和蛋白核算，再确认全部产品用途。网页在本地重新计算，不上传项目、不读取旧结果，也不向求解器提供约束。

In **Annual feed calculation**, use the fabricated mixed-source example or a 4.21.7.0 NativeTables v1 file. Confirm the intake and energy inputs, run energy and protein, then check product allocations. This independent calculation works locally; it neither reads native outputs nor runs an optimizer.

## 分子和分母 / Numerator and denominator

- 先看每种产品一年的总产量能覆盖多少用途。作物产量按各轮作中该作物的面积合计 × 单位面积鲜产量 × 干物率计算。用途包括饲喂、还田、垫料、家庭自用、焚烧、薪柴和能源生产。一般模式输入年干重；全部自给模式按用途权重分配。空权重不产生一笔虚构的饲喂量。
- 畜产品按已校核的畜群头数 × 365 天 × 每头日产量 × 可用比例计算年鲜产量。饲喂及家用均为鲜重。本项仅支持已核对的畜产品饲喂方式。
- 全部分配量大于零时，产品的自产比例为年产量 ÷ 全部分配量，最高为 100%。原表 ProductAmounts.SelfSupply 可超过 1；无分配时原表存 1，网页不把未使用的产品显示成自给 100%。无产量但有分配的产品按外购处理，不根据名称判断。
- 饲喂量先按放牧期和非放牧期拆分，作物再扣饲喂损耗。每项指标的总供给量是各产品对该指标的贡献之和；自产供给量按产品逐一乘以自产比例后加总。自给率 = 100 × 自产供给量 ÷ 总供给量，分母不是畜群需求。全年先合计两期自产供给和总供给，再计算比率，不能直接平均两个百分数。

For each product, cap its annual production-to-allocation ratio at one before applying it to each period’s available feed. Use all destinations, not just feeding; losses affect offered crop feed once, not the allocation weights. Sum the attributed contributions separately for each indicator. Annual percentages divide the two-period sum of farm-sourced supply by the two-period sum of all available supply.

## 数量单位 / Display units

EDM 为采食量指标（饱和当量），STR 为饲料结构指标（结构当量），两者均按每模拟年千克当量计，不能当作实测采食量。见[原版结果单位说明](FARMDESIGN_SOURCE_SPEC.md)。作物以扣损后的干重乘相应饱腹值、结构系数；畜产品以鲜重乘干物率计入 EDM，不计入 STR。能量与蛋白分别用作物干重或畜产品鲜重乘相应系数，再除以 1,000。TDN 和 CP 是原结果的字段名，列示单位按农场的饲料体系确定。

| 文件体系 / Source system | 能量 / Energy | 蛋白 / Protein |
| --- | --- | --- |
| SV / NE (VEM) / DVE | kVEM/year | kg DVE/year |
| DMI / ME (MCal) / CP | 1,000 Mcal/year | kg CP/year |
| DMI / ME (MJ) / CP | GJ/year | kg CP/year |
| SV / TDN (g/kg) / CP | kg TDN/year | kg CP/year |

Period amounts are contributions within one model year, not extrapolations of a season to 365 days. EDM and STR are kilograms of intake and structure equivalents, not observed intake. Each indicator’s farm-sourced and total supplies have the same unit; the resulting share is a percentage.

## 虚构算例 / Fabricated check

示例中一种饲料年产 1,000 千克干物质，饲喂 500 千克，另有 1,500 千克还田，自产比例为 50%。另有一种外购补充料和自产奶。放牧期、非放牧期的 EDM 自产供给分别为 140、40，总供给分别为 260、180。全年自给率为 (140 + 40) ÷ (260 + 180) = 40.91%。

In this fabricated example the first product is 50% farm-sourced. With purchased supplements and farm milk included, the annual EDM share is 180 / 440 = 40.91%.

## 范围与原版对照 / Scope and same-input replay

- 仅限上述四种已核对组合、开启自动消化率、两个时期、365 天、无场外活动、支持的单层替代畜群，且有饲喂分配的时期必须对应畜群采食需求。保留[采食与结构](FARMDESIGN_ANNUAL_FEED_INTAKE.md)、[能量与蛋白](FARMDESIGN_ANNUAL_FEED_ENERGY.md)和[畜产品](FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md)的输入限制与单位确认。
- 焚烧和薪柴用途只有零值对照，非零不算。作为饲料的畜产品仅核对到自产量充足的奶，且同一奶产品未同时留作家用。未支持有产出或分配的畜产品全部自给模式。原表 DM 合计混用了作物干重和畜产品鲜重，不作统一的干物质量；原例 DMD 合计分母均为零，不发布该项比率。
- 同版本六份存档中，196 条产品的产量及八项分配共 1,764 项、两期各产品的四项供给共 1,568 项均在容差内，最大绝对差小于 2.28 × 10⁻¹³。196 个产品原始产用比均相同；75 个产品没有分配，另 121 个有分配。四项指标的分期自产量及总供给 96 项均一致。36 个分期及 24 个全年有效百分比逐值相等。另 12 个分期值的供给为零，原版存零，网页以「—」表示无可计算比例。负值或抵消使结构指标比例无法解释时也不报百分比。
- 这些分解项并非不同样本；课程案例间存在重复配置。核对限于保存的 4.21.7.0 同输入输出，不含私有项目、原版程序、整体优化或对修改后任意参数的等价性保证。

All 60 defined shares (36 period and 24 annual) exactly matched the six stored original runs. The 12 other period denominators were zero, so no percentage is reported. Product-level comparisons used a tolerance of 1e−8 + 1e−12 × |reference|. The counts overlap by design and are not independent samples. The DM slot mixes dry and fresh mass; aggregate DMD had no nonzero denominator. Neither is supported. Only zero burning and firewood allocations were observed. Animal feed from animal products covers wholly farm-sourced milk without concurrent household use. A signed or cancelling structure balance without a meaningful percentage is withheld. These checks do not establish full parity.

## 导出 / Export

「下载自给率 CSV」保存全年、放牧期和非放牧期的 12 行结果（中英表头），包括指标单位、自产与总供给、百分比和状态。不能计算的百分比留空，原有供给量保留。导出不含姓名、文件名、项目编号、输入或产品明细。更改文件或取消核对后，需重新计算才能下载。

**Download self-supply CSV** exports twelve annual and period indicator rows with bilingual headers, units, source/total supply, percentage and status. Undefined percentages remain blank. No input, names, identifiers or product records are included. The file is created offline from the current report.
