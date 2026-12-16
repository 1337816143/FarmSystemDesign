# FarmDESIGN 养分与土壤试算 / Nutrient and soil pilot

从 FarmDESIGN 入口打开独立试算页，选择虚构示例或自己的 NativeTables v1 JSON。输入须声明为 4.21.7.0 结构；这个声明不是对原程序或数据质量的证明。网页不调用原程序，也不读取已存项目或上传文件。上一版的核算、历史专项和面积搜索保持独立。

Open the pilot from FarmDESIGN. Load the fabricated example or select your own NativeTables v1 JSON. The declared 4.21.7.0 input structure does not establish native execution or validation of the data. No uploads or lookup of saved projects occur. Existing basic, annual and historical component methods and area search are separate.

| 内容 / Scope | 单位或口径 / Units or treatment |
| --- | --- |
| 肥料购入 / Gross fertilizer purchases | FRT 实物质量 kg/年 × 干物率，再按干基成分计算元素 N、P、K 和有机质。确认 P/K 是元素，不是氧化物。全场年量与 kg/ha/年分开。 / Product kg/year × dry matter fraction, then dry-basis elemental composition. Farm totals and rates are separate. |
| 土壤有机质 / Soil organic matter | 根茬有效有机质输入和原土有机质降解分别列出，不相减为净变化。温度为湿润期均温 °C，湿润期以天计，土层厚度 m、容重 kg/m³。 / Root and stubble effective OM input and existing soil OM decay are separate; this is not net change. Uses moist-period temperature, days, depth and bulk density. |
| 氮 / Nitrogen | 共生固氮与大气沉降各自报告总氮、扣这一途径后的氮、N₂O、历史 CO₂ 当量（N₂O 系数 310）。排放因子是 N₂O–N 占总氮比例 0–1，不是百分数或 kg N₂O/kg N。 / Two separate pathways; gross and remaining N, N₂O and historical CO₂e factor 310. Factors are gross-N fractions emitted as N₂O–N. |

购入不等于实际施肥，FRT 不补填 CFR。氮沉降已计入旧六源小计，所以本页不再加总。上面三项不报全场养分平衡、施肥排放、净土壤有机质变化或全场排放。未确认的值不补零；面积未核准时不报每公顷结果。正购入、干物率填零时，保留实物量，成分待核。

Gross purchase is not field application. This pilot does not impute CFR from FRT. Atmospheric deposition is already in the earlier six-source subtotal, and is never added here. These three components alone do not give a whole-farm nutrient balance, fertilizer emission, net soil OM change or total GHG. Unconfirmed values are not zeros. Without verified area, no rates are reported. A positive product purchase with zero entered DM retains product mass but withholds composition.

合成示例只验证在这组单位和限定条件下的算法与页面。原版计算及优化器整体等价尚未验证。方法依据包括 [Groot、Oomen 和 Rossing (2012)](https://doi.org/10.1016/j.agsy.2012.03.012)、既有 FarmDESIGN 手册单位说明与历史方法。不应把这里的旧排放换算系数当作当前清单规范。

The fabricated example checks the displayed calculations within their declared units and scope. Full original-model and optimizer parity remain unverified. See [Groot, Oomen and Rossing (2012)](https://doi.org/10.1016/j.agsy.2012.03.012) for whole-farm flow context; the historical emissions factors are not current inventory guidance.


## 垫料供需与饲喂前损耗 / Bedding requirements and pre-intake feed loss

畜群年需求另按头数和每日垫料配给量核算。供需偏差以需求为分母，饲喂损耗不作为垫料供给。计算式和零需求处理见 [垫料供需 / Bedding balance](FARMDESIGN_BEDDING_USE.md)。

For a herd with a confirmed daily allowance, compare annual requirements with crop bedding only. The percentage is relative to demand. Feed loss is not a source of bedding.

使用同年度、同农场的 ROT、RCR、CRP、PRD。提交前独立核对全场面积、台账完整性、单位，以及无产品或未分配去向的记录。普通产品使用填报的干物质分配量；完全自给产品按七个用途所占权重分配。垫料与饲喂前损耗分别报告，二者合计折算为干物质、有机质、碳、氮、磷、钾，并分列全场每年与每公顷每年。输入不齐或面积和台账不符不报数。不预测牲畜排泄、粪肥储存或实际施用，不作为全场收支或优化输入。

The four crop and rotation ledgers must cover the same farm-year. Check farm area and units independently, and confirm any non-product or unallocated rows. Ordinary product allocations use their entered dry-matter amounts; full self-supply uses the relative weights across seven uses. The calculation separates crop bedding and feed lost before intake, then reports combined DM, OM, C, N, P and K at both farm and hectare scales. It does not calculate animal excretion or manure application, and does not feed optimization.

用六个既有 4.21.7.0 原版案例对照 NutrientFlows.BeddingToManure 与 NutrientFlowsPerHa.BeddingToManure 的 DM、OM、C、N、P、K：全场 36 项和每公顷 36 项全部符合 1e−8 + 参照值绝对值 × 1e−12 的容差，最大绝对差约 1.82e−12。这个专项的 72 项与此前基础核算的 204 项分开列示，原始课包、逐案例数值及程序不公开。

All 36 farm totals and 36 area rates were within the declared numerical tolerance against archived original 4.21.7.0 outputs for six course cases. This check is for one flow only, separate from the earlier 204 base-accounting checks.


## 作物产品的四条流向 / Four crop product flows (v0.4.8)

逐项对照年度产出和七种用途分配：缺口列为调入，未分配余量列为调出，不按农场总量净抵。饲喂量扣除饲喂前损耗，家庭分配单列，不作为家庭实际摄入。按六种成分分别显示全场年量和公顷年量。调入和调出是台账推算，不是已成交的购销量，这四项只列流向，不单独计算收益或全场养分平衡。

在六个已归档 4.21.7.0 原版案例中，将 ImportCrops、ExportCropProducts、CropProductsToAnimals、CropProductsToHousehold 的 288 项次（其中 264 项非零）与原版输出对照，均在预设容差内。与基础核算、土地检查和垫料分项分开列示。

Product-level shortages and surpluses form the inferred inflows and outflows; they are not netted across products. Feed reflects pre-intake loss and household allocation is not measured food intake. All 288 comparisons against the six archived original cases were within tolerance for these four flows only.

## 氮、磷、钾分项 / Direct N, P and K components (v0.4.12)

核对农场面积、环境、作物与产品台账后，分列沉降、固氮、侵蚀、作物吸收及作物产品直接还土的 13 个分项。净沉降氮和净共生固氮与上面的氮途径重合，不重复加总。作物产品直接还土只含磷和钾。详见[分项、单位和核对结果](FARMDESIGN_DIRECT_NPK_COMPONENTS.md)。

After confirming area and ledgers, inspect 13 components of deposition, fixation, erosion, uptake and direct return. Net N deposition and fixation repeat the soil panel; do not add them twice. Direct returns cover P and K. The results do not establish a complete nutrient balance.

## [畜产品与饲料流向 / Animal products and feed flows](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md)

按畜产品鲜量折算饲喂、家庭自用、外购需求和外供余量，再结合扣除损耗的作物饲料，核算进入畜群的饲料量及粪尿中的氮、磷、钾。另经确认后按饲料消化率计算粪尿干物质、有机质和碳。不含垫料和储存损失。虚构示例的全场面积为 2.5 ha。

Convert fresh animal production into feed, own household use, household purchases and exportable surplus. Add crop feed after losses and estimate excreted N/P/K before bedding or storage. Dry matter, organic matter and carbon require a separate feed digestibility check. The demo uses 2.5 ha.

## [全场氮磷钾收支 / Whole-farm N, P and K balances](FARMDESIGN_FARM_GATE_NPK.md)

限有作物及畜产品记录的种养结合农场。核对全场购入、外供、家庭消费、粪肥和畜群活动范围后，按氮、磷、钾分别计算输入、输出和差额，列出各项构成及输出占输入的比例。另经确认，可对照每公顷差额的上下限。示例面积为 2.5 ha。

For mixed farms with crop and animal-product records, verify transfers, household use, manure destinations and livestock activity. Inspect inputs, outputs, their difference and the output-to-input ratio for each element, with an optional check against saved per-hectare bounds. The example uses 2.5 ha.

## 土壤收支残差 / Soil budget residuals

[逐池核算与适用条件 / Pool calculations, formulas and limits](FARMDESIGN_SOIL_LOSSES.md)

在种养结合、自产粪肥全部还田的范围内，从原始台账推算粪肥、直接还土、作物吸收和侵蚀，重算氮磷钾残差。限值单独选择，不作整场可行性判断。

For eligible mixed farms, the soil calculation independently tracks manure, direct returns, crop uptake and erosion. It can check selected per-hectare limits, not the feasibility of a whole farm plan.

## 元素碳 / Elemental carbon

[全场元素碳收支](FARMDESIGN_CARBON_GATE.md)在同一年度项目上核算作物、家庭外购畜产品和购肥的碳输入，以及产品余量与家庭消费后外排的碳输出。畜群呼吸、家庭呼吸与侵蚀单列，不并入场界输出，不换算成 CO₂ 当量。按原版口径分别查看年度与每公顷数值。

[Whole-farm elemental carbon balance](FARMDESIGN_CARBON_GATE.md) adds an independently confirmed annual ledger of crop, animal-product and fertilizer purchases, available product exports and household outflows. Respiration and erosion are shown separately. Values are kg of C, not CO₂ equivalent.

[作物、粪肥与土壤碳流向](FARMDESIGN_CARBON_SOIL_TRANSFERS.md)分别列作物吸收、根茬和直接还田留存的碳、粪肥及购肥计入碳、挥发项和土壤残差。表格保留全场每年与每公顷每年的元素碳量；未核定的购肥成分不填零。

同一页面列畜产品、粪肥和作物三个碳比例及其分子、分母。土壤碳固持按全场、每公顷列年度元素碳，保留原版正负号。

The same section shows three carbon ratios with their numerator and denominator, and separate signed soil immobilization values in kg of C per year and per hectare per year.
