# 年度饲料能量与蛋白 / Annual feed energy and protein

在「FarmDESIGN → 年度饲料核算」选取含 24 张表的 FarmDESIGN 4.21.7.0 NativeTables JSON。先核对当前农场和模拟年，再在独立的「能量与蛋白」区核对体系和单位；原表体系留空的在用记录须逐条确认，冲突的记录先回到原文件核查。文件及确认都不上传，也不用读取其他项目。计算不影响上方的采食量和结构结果。

## 体系与单位 / Profiles and units

| 导入的体系 | 能量供给、需求 | 蛋白供给、需求 |
| --- | --- | --- |
| SV / NE (VEM) / DVE | kVEM/年 | kg DVE/年 |
| DMI / ME (MCal) / CP | 千 Mcal/年 | kg 粗蛋白/年 |
| DMI / ME (MJ) / CP | GJ/年 | kg 粗蛋白/年 |
| SV / TDN (g/kg) / CP | kg TDN/年 | kg 粗蛋白/年 |

Raw FarmDESIGN columns and output pointers retain their original identifiers. The original result key TDN is the energy slot; the UI displays the selected profile’s unit rather than labelling every output TDN. DVE is digestible protein in the small intestine under the Dutch evaluation system; CP is crude protein. VEM is the Dutch milk feed unit. Compare percentages against the bounds in the same project, not quantities across energy systems.

## 计算 / Calculation

- 作物按当前面积和原用途核算送饲干重；全部自产供给（FullSelfSupply）使用用途权重，并扣除饲喂损耗。畜产品按记录的鲜重计算，不能把两类原始供给相加后统一转换为干物质。其中有有效产出或分配的畜产品全部自给分配仍不支持。
- 放牧和非放牧期按原记录天数与年度 365 天核算。维持需要使用代谢体重，放牧期能量按牧场小时修正；生产需要用原始日生产量，不用商品比例折扣。仅支持已核对的零场外记录和单层畜群替代模式。
- 荷兰 VEM／DVE 分支采用 [Farm DESIGN 手册](https://www.scribd.com/document/379689984/Farm-DESIGN-Manual) pp.24–26 所述方法；这一版本可获得的泌乳原版结果符合 442 和 0.000195，而较早手册印为 443 和 0.000196。范围仅限 DVE 体系和每畜群一项泌乳、一项体增，且已确认乳脂与乳蛋白。两套相关原始数据共有同一泌乳配置，不能作为两份独立乳牛验证。体验版不用于制定饲养处方。
- 偏差为 100 ×（供给－需求）÷需求。供给和需求同时为零的原版对照返回零；需求为零但供给大于零时，不提交为通过。仅比较当前输入的原版 sFeed 对应两期 CP/TDN 百分比限制。没有核算所有条件或排名、没有参与优化。

## 核对 / Verification

六个 4.21.7.0 课程案例的两期能量与蛋白供给、需要和偏差共 72 项，均在容差内（54 项精确相等，最大绝对差 2.92 × 10⁻¹¹ 以内，容差为 10⁻⁸ + 10⁻¹² × 原值绝对值）。20 个已启用的能量与蛋白限制按同案原始上下限核对，阈值和判定一致。限制所用偏差来自上述结果，不是额外独立指标。与采食量和结构一起核算时，两组合计 144 项次。原版输入和结果不随网站公开。

The cited methods are separate from the exact-version evidence. See [Groot et al. (2012), §2.2.2](https://research.wur.nl/en/publications/multi-objective-optimization-and-design-of-farming-systems/) and the [public author archive for the 2019 4.21.5 software](https://data.mendeley.com/datasets/n3sk27ggwf/1).

The six archived 4.21.7.0 runs yielded 72 comparisons across two periods, two measures and three fields (supply, requirement and deviation). All met the specified tolerance; 54 were exactly equal. The 20 source bounds reuse the same deviations. They do not validate the original whole-farm optimizer or act as independent measurements.
