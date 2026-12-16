# 畜群活动与粪肥分配 / Annual manure allocation by location

入口：FarmDESIGN → 年度饲料核算 → 载入畜群场所示例，或选取本地 4.21.7.0 NativeTables v1 文件。先确认资料完整性、单位和放牧期，再在“畜群活动与粪肥分配”核对场所时数及对应的粪肥类型。可独立使用，无需先计算能量或饲料自给率。

**本项计算年度分配比例，不计算粪肥产量。** 各场所的比例以全场为分母；同一场所内不同粪肥类型的比例以该场所为分母。例如圈舍占全场 62.5%，圈舍内两类粪肥各占 60% 和 40%，则两类各占全场 37.5% 和 25%。此例为虚构数据。

## 计算范围

1. 使用年度输入的户属、表数、行标识和引用核验，以及已使用的单层替代畜群算法。使用替代后的核算头数。多级、重复来源和半头舍入未纳入。
2. 畜群 i 的基础权重为头数 × 每头活重（kg）× 采食系数（占活重百分比）/ 100。年度权重为各畜群基础权重乘 8,760 后相加。4.21.7.0 原字段名为 `ManureProd.AnimalDays`。它是分配算法的共同分母，不是日历天数、头日数，也不是粪肥重量。
3. `ANM.Whereabouts` 依次记录圈舍、放牧地、场院、场外的年小时数。各场所的分子为每一畜群的基础权重乘以该场所小时数之和。原 `SiteDays` 按放牧地 P、场院 Y、圈舍 S 排列，各项是 0–1 份额。页面显示百分比。不能按字段顺序直接套用输入。
4. 每类粪肥的全场份额 = 该场所份额 × `MAN.ProportionAtSite`。同一场所的分配比例之和必须是 1（绝对容差 1e−12），不可静默归一化。输出按 ManID 关联，不按名称或行号配对。
5. 年度时数采用已确认的 `Whereabouts`，不依据可能保留默认值的牧场和场院分期字符串重建。要求无场外活动且 24 段场外记录均为零。活跃畜群的年时数总和须为 8,760，放牧地时数不得超过放牧天数 × 24。仅无核算头数的行可使用全零时数。零活重与零系数必须配对，且该畜群无畜产品产出和分配。用户须逐行确认不计权重的零活重畜群，以及饲料体系栏为空的畜群。总权重为零不输出比例。
6. 当前仅覆盖年度饲料分支已核对的四个自动消化率输入组合：SV / NE / VEM / DVE，DMI / ME / MCal / CP，DMI / ME / MJ / CP，SV / TDN / g/kg / CP。位置权重不使用消化率或能量结果。每个有正份额的场所必须有对应的粪肥类型。放牧地和场院各限一种，圈舍可有一至两种。仅支持 CMR 为空、全部分配给还田用途的配置。不能推断沼气、燃料、外销、垫料、储存损失、作物施用量或元素平衡。
7. 页面上的 SHA-256 覆盖规范化后的输入内容及两项声明。切换文件须重新确认，撤销上游确认后原结果失效。文件与结果均在浏览器本地处理，未提交到原版软件或优化器。

## 原始记录与比对

[来源记录 S2 §6.5，手册第 31–34 页](FARMDESIGN_SOURCE_SPEC.md)描述了畜群位置和粪肥类型分配。手册版本为 4.21.5；年权重、顺序及适用范围按 4.21.7.0 六份课程项目原始输入独立重算后，与其对应输出核对，并非从手册推断所有版本行为。六份文件包含相近设置，不代表六个独立样本。未在仓库附带课程项目、程序或原始结果。

| 核对字段 | 在容差内 / 总数 | 非零值 | 最大绝对误差 |
| --- | ---: | ---: | ---: |
| ManureProd.AnimalDays 年权重 | 6 / 6 | 6 | 0 |
| ManureProd.SiteDays 三个场所份额 | 18 / 18 | 11 | 1.12 × 10⁻¹⁶ 以下 |
| ManurePools 中还田分支的 ProportionOfTotal | 15 / 15 | 13 | 1.12 × 10⁻¹⁶ 以下 |

容差为 1e−8 + 1e−12 × 原值绝对值。分场所非零份额分别为放牧地 5 项、场院 1 项、圈舍 5 项；两份文件含圈舍两种粪肥的分配。其余三种去向共 45 个零值不计为已核验的计算功能。用各类粪肥 AmountProduced 占总量的比例另作交叉核对，未将该比值作为计算输入或新增验收项。

## English

Choose **Annual feed calculation → Load herd location example** or use a local 4.21.7.0 NativeTables v1 project. Confirm coverage, input units and periods. The optional location panel uses annual hours and manure fractions. It does not depend on the energy or self-supply results.

The base weight for each herd is its resolved headcount times kg live mass per head times its intake factor divided by 100. Multiply by annual hours at each location and divide by the sum of all base weights times 8,760. The legacy AnimalDays field is this allocation denominator; it is not a duration or mass. Whereabouts stores stable, pasture, yard and off-farm hours. SiteDays stores fractions in pasture, yard, stable order. Within-location fractions multiply location shares to give whole-farm shares.

This check covers on-farm years only, with the four feed profiles above, no crop-specific manure amounts, one type per pasture or yard, at most two stable types, and all manure designated for soil. It withholds unsupported inputs and zero denominators. The comparison above used six paired files, including related projects. It covers allocation only, not physical production, other destinations, storage, emissions, field application, optimizer feasibility or complete model parity. The example is fabricated; original cases and outputs are not distributed.
