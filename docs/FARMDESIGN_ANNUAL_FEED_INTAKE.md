# FarmDESIGN：年度采食量与饲料结构试算 / Annual feed intake and structure

网页：在 FarmDESIGN 选择「年度饲料核算」，或打开 `farmdesign-feed/`。这是按 **4.21.7.0** 输入结构独立计算的分项。页面不运行原程序、上传文件、读取工作台存档或改变优化器。

Open **Annual feed calculation** from FarmDESIGN or use `farmdesign-feed/`. This independent component uses the 4.21.7.0 input contract. It does not run the original program, upload input files, read saved workbench projects or change the optimizer.

## 输入与公式 / Inputs and calculation

- 所选 NativeTables v1 JSON 必须包含同一农场、同一模拟年的 24 张表。先核对各表行数、单位、无产品作物和放牧期。按 365 天分别核算放牧期与非放牧期；场外活动、混合畜群替代、半头舍入及本分项不支持的活动方式不给出结果。
- For one farm and one model year, confirm all 24 tables, units, any crop areas without products and grazing durations. The two periods make up a 365-day model year. Off-farm activity and unverified herd replacement are withheld.
- 作物饲喂量按两个时期分配，扣饲喂前损耗，用原输入的饱腹值和结构系数；作物自给时按明确用途权重分配。畜产品饲喂量由鲜重和干物率折入 EDM 的贡献。需求使用已核对的畜群头数、活重、系数和时期天数。
- Crop feed is split between the two periods, reduced for feed loss and multiplied by the stored intake and structure factors; full self-supply follows declared weights. Animal-product feed contributes to EDM after applying the dry matter share. Requirements use the validated headcount, live weight, factors and days in each period.
- 供给与需求为模型原单位，不能当作实测采食量。偏差 = 100 ×（供给 − 需求）/ 需求。需求和供给均为零时，按已核原例显示零；需求为零但存在供给时，不计算偏差。负结构值可保留。只核对原项目中可识别的 EDM／STR 偏差约束；不是整场可行性结论。
- Available and required values are reported in model units, not measured dry matter intake. Deviation is 100 × (available − required) / required. If both are zero the checked original convention returns 0; a nonzero supply with zero demand is unverified. Signed structure values are retained. Only recognized EDM/STR deviation bounds are checked, not whole-farm feasibility.

## 同输入对照 / Same-input checks

六份 4.21.7.0 案例的已存原版结果中，72 个供给、需求和偏差项均在预设容差内（56 个数值完全一致，16 个有浮点舍入差异）。另核对其中对应的 10 个已启用约束；这 10 个引用同一批偏差值，不另算独立样本。站点不包含课程输入、逐项原版输出或对应作者程序。内置教学案例是虚构输入。本表只列采食与结构，能量和蛋白另表核算；不推断实测摄入量或全场最优解。

Across six stored reference cases, all 72 available, required and deviation values were within the tolerance of 1e−8 + 1e−12 × |reference| (56 exactly equal; 16 floating-point differences). The 10 enabled bounds refer to those same deviations and are not independent observations. No course inputs, per-case results or original binaries are distributed. The built-in teaching example is fabricated. This intake and structure calculation excludes energy and protein, which have their own panel. Neither measures physical intake nor establishes a whole-farm optimum.

参考 / Reference: [Groot, Oomen & Rossing (2012), §2.2.2](https://doi.org/10.1016/j.agsy.2012.03.012)；Farm DESIGN Manual §§6.3、7.5b。此处不采用新版或不同饲料制式的未验证参数。

[能量与蛋白的独立试算 / Optional energy and protein calculation](FARMDESIGN_ANNUAL_FEED_ENERGY.md) uses separate confirmations and retains a separate evidence count.
