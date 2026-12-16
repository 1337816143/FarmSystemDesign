# 粪肥干物质的产生与还田分配 / Manure dry matter before treatment

进入 **FarmDESIGN → 年度饲料核算**，选择“载入粪肥干物质示例（2.25 公顷）”或本地 4.21.7.0 NativeTables v1 文件。核对输入与畜群活动，先计算场所分配比例，再核对干物质口径、饲料能量体系、垫料去向及同年全场面积。示例使用虚构数据，文件仅在本页本地处理。

## 计算对象

三项均按每个模拟年、全场及每种粪肥的**千克干物质**计量。分配到还田用途的量按处理前核算，不能作为实际田间施用量。

| 原模型 Manures.ManureUses 字段 | 计算 | 口径 |
| --- | --- | --- |
| AmountProduced | [畜群排泄干物质](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md) × [该类粪肥占全场的比例](FARMDESIGN_ANNUAL_MANURE_SITES.md) | 不含垫料。场所权重只用于计算比例，不是重量。 |
| AmountBedding | （直接用作垫料的作物产品干物质 + 作物饲喂前的干物质损耗）× 对应的 MAN.FractionBeddingMaterial | 按垫料的独立去向分配，即使该粪肥类型的排泄物占比为零也可接收饲喂前损耗。 |
| ToSoil | 上述两项相加 | 仅在全部分配给还田用途的情形成立。尚未扣除储存、处理损失。 |

以虚构示例为例：2 公顷作物产出 1,000 kg 干物质，按以下权重分配为饲料 1、垫料 0.5、直接还田 1，即分别为 400、200 和 400 kg。饲喂前损耗 20%（80 kg），余下 320 kg 进入畜群；消化率 80%，排泄物干物质为 64 kg。200 kg 直接垫料和 80 kg 损耗全部归入第一类圈舍粪肥，因此分给还田的粪肥干物质全场共 344 kg。作物直接还田的 400 kg 不进入粪肥量。

## 支持范围

1. 同一份原始输入分别重算畜群与饲料、场所分配、作物垫料及饲喂前损耗。沿用各分项的表数、引用、畜群替代、来源覆盖和自动消化率核对。只接受 4.21.7.0 对应结构和已验证的饲料组合；不接受网页上一次保存的结果作为数据源。能量原值为零、标识为空、未指定用途的完全自给作物产品均须逐条核对。
2. 畜群全部在场内，无逐作物分配记录（CMR 为空），粪肥全部分给还田。每类粪肥采用相同的自给设置，放牧地和场院各至多一种，圈舍至多两种。指定一种圈舍或场院粪肥承接全部垫料；场院或无排泄物占比的接收类型，当前仅支持无直接垫料、只有饲喂前损耗且排泄占比为零的情形。分拆垫料、仅有直接垫料而无损耗、场外活动或其他去向均不输出该项。
3. 不估计储后可用量、施用量、处理损失、外销、燃料、沼气或优化可行性。各项来源声明和输入内容共同生成 SHA-256。更换输入或撤销上游确认会使原结果失效。

## 核对

[来源索引 S2 §6.5](FARMDESIGN_SOURCE_SPEC.md)记录了粪肥处理和去向；旧版手册的概念用于区分场所、垫料和处理阶段。计算口径以 **4.21.7.0** 的六组课程输入、对应原程序输出为准，六组内含相近项目。先从输入独立计算，再按粪肥编号与输出比对。每个数值的绝对误差限为 1e−8 + 1e−12 × 原值绝对值。下表不计入此前的畜群权重、场所占比和饲料分项。

| 字段 | 全场相符数（非零） | 各类粪肥相符数（非零） |
| --- | ---: | ---: |
| AmountProduced | 6/6（6） | 15/15（13） |
| AmountBedding | 6/6（5） | 15/15（5） |
| ToSoil | 6/6（6） | 15/15（15） |

共 63 项，50 项非零，44 项逐值完全一致，其余项目的最大绝对误差小于 3 × 10⁻¹¹ kg 干物质/年。三组同时有垫料和饲喂前损耗，两组仅有损耗，一组两者均为零。若按排泄物占比分配垫料，15 个类型中有 13 个与原结果不符；若漏计饲喂前损耗，有 5 个不符。15 个类型的 ToSoil 均不同于处理后可用干物质量 AvailableForSoil。原始输入、原程序和私人结果不随网站分发。

## English

Go to **FarmDESIGN → Annual feed calculation**. Load the fabricated 2.25 ha example or a compatible local project. Calculate location shares first, then confirm the feed profile, unique bedding destination, units and independently checked whole-farm area.

All three figures are kg dry matter per model year. Excreta follow the annual location and manure-type shares. Direct bedding and crop feed lost before intake follow a separate destination. Only in the all-to-soil branch does the pre-treatment allocation equal the sum of these two amounts. In the fabricated example, 400 kg of crop feed minus 80 kg lost gives 320 kg ingested. At 80% digestibility, 64 kg is excreted. Adding direct bedding (200 kg) and pre-intake losses (80 kg) gives 344 kg allocated to soil before treatment. Crop residues returned directly to soil are separate.

This calculation covers on-farm herds, a single manure self-supply setting, one bedding recipient, no crop-specific manure records and the verified automatic digestion profiles. It excludes split bedding, direct bedding without feed losses, pasture bedding, active yard bedding with excreta, off-farm time, other destinations and post-treatment amounts. It does not establish field applications, optimizer feasibility or full model equivalence.

Six paired 4.21.7.0 projects, some with related settings, yielded 63 matching comparisons within the stated tolerance: three fields for six farm totals and fifteen manure types. Fifty were nonzero. Distributing bedding by excretion share fails for thirteen types; treating the pre-treatment allocation as post-treatment availability fails for all fifteen.
