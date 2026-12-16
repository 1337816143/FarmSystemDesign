# 粪肥储存与还田 / Manure storage and return to soil

在 **FarmDESIGN → 年度饲料核算** 中载入虚构的 2.25 公顷示例，或导入本地 4.21.7.0 NativeTables v1 项目。先核算[畜群场所比例](FARMDESIGN_ANNUAL_MANURE_SITES.md)和[处理前的粪肥干物质](FARMDESIGN_MANURE_DRY_MATTER.md)，再核对粪肥的有氧占比和储存期降解率。田间碳损失另需核对土壤质地因子、湿润期、年均温和腐殖化系数。

## 年度核算

按粪肥类型分别计算。排泄物按畜群活动场所和该场所各类粪肥的占比分配；直接垫料和饲喂前损耗按垫料去向分配。干物质和有机质均从原始投入重新计算，按同一套去向分别入池。碳按原模型口径计为有机质的一半。

设某类粪肥处理前的干物质、有机质、碳分别为 DM₀、OM₀、C₀；有氧占比为 f，有氧、厌氧降解率分别为 a、b，按整个储存期的比例填写。储存损失比例 r = f × a + (1 − f) × b。年均温 T 按摄氏度计，湿润期 W 按每年天数计，质地因子为 U。环境系数 g = U × (W / 365) × 2^((T − 9.5) / 10)。H 为该类粪肥的腐殖化系数。

| 4.21.7.0 的 Applied 记录 | 原模型计算口径 | 单位 |
| --- | --- | --- |
| Mass.DM | DM₀ × (1 − r) | 千克干物质/年 |
| Mass.OM | OM₀ × (1 − r) | 千克有机质/年 |
| Mass.C | 储后有机质 × 0.5 | 千克碳/年 |
| CLossStorage | C₀ × r | 千克碳/年 |
| CLossField | 储后碳 × (1 − H / g) | 千克碳/年 |

五项均为模型估算。储后干物质是这一类粪肥可用于还田的量，并非具体地块的施用量。储存和田间碳损失均按元素碳计量，不是二氧化碳、甲烷或二氧化碳当量。干物质和有机质各自按相同比例扣损；用干物质初值减去有机质损失，所得数字与原版不同。

示例中，第一类圈舍粪肥含 305.6 kg 干物质和 281.152 kg 有机质。有氧占 0.75，两种降解率为 0.20 和 0.04，储存损失比例为 0.16。储后干物质为 256.704 kg，有机质为 236.16768 kg，碳为 118.08384 kg。储存碳损失为 22.49216 kg。g 为 0.8、H 为 0.4，田间碳损失估算为 59.04192 kg。

## 同案例核对与范围

网页算法 0.1.0，从六份 4.21.7.0 项目输入重算，逐粪肥类型对照原程序的结果；部分项目设置相近。每项的允许误差为 10⁻⁸ + 10⁻¹² × 原结果的绝对值，单位同该项。

| 核对范围 | 符合容差 | 非零 |
| --- | ---: | ---: |
| 储后干物质、有机质、碳 | 45/45 | 45 |
| 储存期碳损失 | 15/15 | 15 |
| 田间碳损失 | 15/15 | 15 |

75 项中 41 项与原始数值完全相同，最大绝对误差小于 3 × 10⁻¹¹。15 类中，5 类全有氧、2 类全厌氧、8 类有氧与厌氧并存。各类型的储后干物质另与 ManureUses.AvailableForSoil 相符，不重复计数。若用处理前的碳估算田间碳损失，或省去环境校正，这 15 类的结果均与原版不符。

仅限已支持的单一垫料去向、畜群全年在场、粪肥全部分配给还田等情形。各类型须有正的干物质与有机质，且有机质少于干物质。实际参与计算的降解率须大于 0、小于 1。未确认田间参数或环境数据缺失时，保留可核定的储后结果，不报告田间碳损失。H 与 H/g 均须大于 0、小于 1。全场储后合计、地块施用量、其他去向、温室气体与整场优化未纳入本项。参见[版本及资料说明](FARMDESIGN_SOURCE_SPEC.md)。

《Farm DESIGN Manual》4.21.7（2019 年 4 月 25 日）第 29、32–37 页给出环境校正、分配和降解方法。手册的环境校正因子等于上式的 1/g。第 30 页按有机质的 45% 计碳，第 35 页对粪肥采用 50%。按 50% 计算，六个项目的排泄物碳和 15 类储后粪肥碳均与原程序相符；按 45% 则均不符。六个项目都没有逐作物施用记录，无法从中核定地块施用量或供需偏差。

把各类储后的干物质、有机质和碳分别相加，三项都只在六个项目中的两个与全场流量 NutrientFlows.OwnManure 相符。因此不以分类型合计代替全场自产粪肥流量。

## English

Go to **FarmDESIGN → Annual feed calculation**. Calculate location shares and the pre-treatment dry matter allocation first. Check the oxic fraction and the two loss rates over the entire storage period. Field carbon loss requires a separate review of soil texture, moist days, annual temperature and the humification coefficient.

Each manure type receives its own share of excreta. Direct bedding and crop feed lost before intake follow the specified bedding destination. For each type, multiply initial dry matter and organic matter separately by 1 − r, where r is the oxic fraction times its loss rate plus the anoxic fraction times its loss rate. Carbon is half the organic matter. Storage carbon loss is the initial carbon times r. Field carbon loss is the remaining carbon times 1 − H/g, using the environmental correction above.

All quantities are kilograms per model year. Carbon losses are elemental carbon, not greenhouse gas emissions. Post-storage dry matter is available for return to soil; it is not a field application rate. The 15 types across six 4.21.7.0 projects gave 75 nonzero matches within tolerance: 45 post-storage masses and 15 losses at each stage. The duplicate dry-matter check against AvailableForSoil is not counted again.

The supported branch requires all manure assigned to soil, one bedding destination, an on-farm herd and positive dry and organic matter in each type, with organic matter below dry matter. Active loss rates must be strictly between 0 and 1. Field C loss remains blank without confirmed settings or if H or H/g falls outside this open interval. No whole-farm post-storage total, applied field dose, other use, emissions or optimization result is inferred.

Sources: *Farm DESIGN Manual*, version 4.21.7 (25 April 2019), pp. 29, 32–37. The manual's environmental correction is 1/g here. Page 30 uses 45% carbon in organic matter; page 35 specifies 50% for manure. Only 50% reproduces the animal-to-manure carbon in all six projects and the post-storage carbon in all 15 types. None of the six projects contains crop-specific manure rates, so field doses and supply-demand deviations remain unverified.

For dry matter, organic matter and carbon, the sums of the stored types agree with NutrientFlows.OwnManure in only two of the six projects. This calculation does not report those sums as the whole-farm flow.
