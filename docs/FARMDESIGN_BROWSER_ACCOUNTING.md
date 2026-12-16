# FarmDESIGN：网页独立核算与原版对照

网页核算模块：FarmSystemDesign accounting **0.1.0**。代码 [accounting.js](../src/farmdesign/accounting.js)，输入为 NativeTables v1，输出是本项目的指标键、数值、单位、来源和不可用原因。浏览器只读传入数据，不加载作者的 EXE、DLL 或 MDB，不请求远程计算服务。原程序仅作独立对照。

## 版本与依据

|资料|用途|不能据此推断|
|---|---|---|
|Farm DESIGN Manual 4.21.7，2019-04-25；FarmDESIGN Release Notes 同日版|公式、年度边界、输入单位及版本差异。手册 SHA-256：4919e1bd98c7c3be1bc5911cb3f23ec7e8d11a122821134d865bdcba91515755|不是本模块版本号，不代表已逐项通过 4.21.7.0 原程序对照，也不代表全球最新版本|
|[Groot 等，2012](https://research.wur.nl/en/publications/multi-objective-optimization-and-design-of-farming-systems/)；[Ditzler 等，2019](https://research.wur.nl/en/publications/a-model-to-examine-farm-household-trade-offs-and-synergies-with-a/)|年度混合农业模型、多目标设计与家庭劳动、预算、营养扩展|论文公式不能替代后续发布版本的实现验证|
|[作者案例归档 v1](https://data.mendeley.com/datasets/n3sk27ggwf/1)，2019-02-15，CC BY 4.0；[本项目的表格转换](../data/farmdesign/author-cases-2019.json)|案例 79、80 来自归档 4.21.5.0；本项目的数据格式转换，不是作者发行的新软件|不能把两个公开案例标作 4.21.7.0 课程案例|
|[原版核查记录](FARMDESIGN_SOURCE_SPEC.md) §3.5、§7；[原生测试](../tests/farmdesign_native.py)|历史 4.21.5.0 基准值、水量与零需水约定|本模块的自动测试核对既存数值；不在浏览器重跑原程序|

4.21.6 新增 FarmDESIGNQuery 和作物面积图输出及配置；4.21.7 新增 Explain 的欧氏距离组合目标、Profit 的固定及变动费用拆分、Reporter 的固氮输出。本核算模块未实现这三个新增输出。以上版本说明与本项目的网页版本、优化器版本分开记录。

## 当前可核算的量

以下均按一年计。面积以 ha 计；DM 指干物质；一般币种为 ECN.Currenc，不换汇。所有量均是输入情景的核算结果，不代表实测。指标有数值只表示本项目能计算，不表示与对应原版数值一致。

|模块与依据|输入、计算与单位|适用边界|
|---|---|---|
|Areas，§6.1，pp.22–23；§§9.8–9.11|全场面积 A = Σ RCR.Area；按 RotID 得轮作面积，按 CrpID 跨轮作汇总得活动面积 a。作物组频率 = 本组面积 / 当前全场或轮作面积（比例 0–1）。|同一活动一年内多次种植、多个产品不重复计地；组内同一成员只计一次。无面积记录拒算，明填 0 时不算频率。|
|Areas.Shannon、Areas.Margalef，§6.1|p = a/A；Shannon = −Σ p ln(p)，Margalef = (S−1)/ln(A×10000)，S 取正面积活动数。|手册原定义按物种，网页按活动编号。混作、鱼塘等在案例中都可能是一项活动，不能据此报告真实物种数。面积为 0 时指数均不可用，面积为 1 m² 时 Margalef 不可用。|
|WaterUse，§9.2、§9.6；4.21.5.0 核查记录 §3.5|需求 D = Σ a × CRP.WaterDemand（m³/ha）；供给 W = ENV.IrrigationWater，二者均为 m³/年。余缺率 = 100×(W−D)/D；需水及供水分别除 A 得 m³/ha/年。|目标产量的静态需水量，不模拟干旱减产。D=0 时沿用旧版返回 0 的约定并标记 zero-demand-convention；不表示供需相等。D 缺失时不按 0 处理。|
|Labour，§6.7，pp.40–42；§7.5；§§9.3、9.5、9.6、9.12|常规及临时用工分别计算：L = Σ a × CRP 对应用工（h/ha）+ Σ ANM.AnmNumber × ANM 对应用工（h/头）。仅常规劳动加 ECN.LabourFarmConstant 与 LabourHerdConstant。家庭农内用工 F=L−ECN 对应雇工时数；可用 T=Σ HMR 对应工时；余缺 S=T−F。两类合并后，闲暇=ΣT−ΣF−ΣHMR.OffFarmLaborInput，均为 h/年。|分工种，年度余缺或闲暇可为负。雇工大于该类总需求时不制造多余闲暇。仅支持每人一条 HMR；ARR 替代关系未实现时保留可算的家庭供给，不推定畜群用工。未校验 24 个时段。|
|ProductAmounts，§6.2，p.23；§7.4，p.60；§9.7|作物产品鲜量 = a × PRD.FreshYield（kg/ha）；干量 = 鲜量 × DMContent/100。场内用途包括还田、饲用、垫料、家用、焚烧、薪柴、生物能，单位 kg DM/年。各产品净调入 = 用量−自产量；正数计调入，负数反向计调出。|普通产品各用途固定；FullSelfSupply 用各用途作权重，按产量同比例分配。正产量且权重和为 0 则用途未知；不同产品的进口和出口不相互抵消。未核算畜产品。|
|EconResults，§6.12，pp.51–54；§§9.3、9.6–9.7|已列作物产值 V=Σ 产品鲜量 × FreshPrice（币种/kg）；直接投入及外包 C=Σ a × (Costs + ContractWorkCosts)（币种/ha）；同时报告 V−C，土地费=A×LandCostsPerHa、一般费用=GeneralCosts，均为原币/年。|产值包含自用，不是现金销售。V−C 未计补贴、另列的施肥施药、雇工、资产等，不是经营利润或家庭自由预算。未列产品的活动不生成虚拟产物。没有币种的金额不显示。|
|NutrientFlows，§§9.17–9.18，p.75|每种肥料实物量 Q=Σ a×CFR.Amount（kg/ha）。某元素施入量=Σ Q×FRT.DMContent/100×FRT 对应元素含量/100，单位 kg N、P 或 K/年。|仅施用损失前的元素量；不等于养分收支。FRT.Amount 不是另一次施用。没有 CFR 记录不推算用量；提供明确的 0 施用记录时才按该输入核算。|

## 20 个原版计算对象的对照范围

此清单按项目历史原生核查对象分组，不把 GUI 页签数、优化指标指针数或 JSON 字段数当作功能完成率。表中“未实现”指未在此网页核算模块计算，未将数值留空的对象冒充零值。

|计算对象|网页 0.1.0|原版核对范围与单位|
|---|---|---|
|Areas|部分|全场、轮作、分组、活动面积 ha；4.21.7.0 年度单物种活动的 Shannon 与 Margalef 指数已按作物编号合并，混播及零/一个活动未纳入，§6.1|
|ProductAmounts|部分|上述作物产品 kg DM/年；另需畜产品 kg 鲜重/年、产品自供比例，§6.2|
|WaterUse|上表五项|m³/年、m³/ha/年和 %；4.21.7.0 的零需水与分母规则待验，§6.10|
|Labour|部分|h/年；还需分时段、成员分组、替代畜群，§6.7|
|EconResults|部分|上表五项；还需畜牧、饲料、垫料、补贴、固定/变动费用、折旧与利息、利润/ha 和劳动回报/小时，§6.12|
|NutrientFlows|仅施入量|还需场内各环节及全场 C/N/P/K，kg 元素/年，效率 %，§6.6|
|NutrientFlowsPerHa|未实现|kg 元素/ha/年；效率不再除以面积，§6.6|
|FeedBalances|未实现|两期 DM、饱和、能量、蛋白、结构供需和偏差；按饲料评价体系区分 kg DM、能量单位和 %，§6.3|
|FeedSelfSupply|未实现|分期及全年饲料自供率 %，§6.3|
|BeddingUse|未实现|垫料供求、分配和余缺，kg DM/年，§§6.2、6.5|
|ManureProd|未实现|饲料摄入、消化、畜产品和所在地点决定的排泄量，kg DM 或元素/年，§6.5|
|Manures|未实现|储存、矿化与固持、挥发、各用途分配和校验，kg DM/年及 %，§6.5|
|OmBalance|未实现|根茬、绿肥、粪肥、土壤降解、侵蚀，kg OM/年，§6.4|
|OmBalancePerHa|未实现|kg OM/ha/年，§6.4|
|Pesticides|未实现|逐作物用量 kg 或 L、有效成分 kg/年及每 ha；需确认单位基准，§§9.19–9.20|
|GHGs|未实现|CH₄、N₂O 各项 kg/年；总量 Mg CO₂eq/年及每 ha，§6.8|
|Energy|未实现|底物与消化物守恒、沼气甲烷 m³（标准状态）/年、能量 MJ/年，§6.9|
|Nutrition|未实现|按食物组、日需量与保留因子区分产出和消费；食物鲜重 kg，各营养素 g/mg/µg，膳食多样性与营养供给人数当量，§6.11|
|Budget|未实现|家庭农业、农外及其他收入减食物与其他开支，自由预算为原币/年，§6.13|
|NutrientFlowMatrix|未实现|C/N/P/K 物理流矩阵、通量 kg/年、网络信息 bits、循环比例，§6.14|

独立优化属于另一层，不等于上述核算对象。原版还包含 Describe、Explain、Evaluate、Explore、Reporter、目标及约束编辑、候选复算、导出与重载。对照时应保留变量的实体、范围和精确值、各目标方向及约束对象。仅在已实现的指标上找到非支配候选，不足以声称通过原版全部限制。

## 可复核的样例

运行：`node --test tests/farmdesign-accounting.test.mjs`。

|对照|结果|证据性质|
|---|---|---|
|案例 79，全场与轮作|全场 1.165 ha；Field 1.07 ha。原面积约束是 Field 1.00–1.07 ha|原版历史记录及本地输入复算；不能用全场 1.165 ha 判为越界|
|案例 79，家庭可用、农内、农外、闲暇|5,773.5932；5,377.17629；320；76.41691 h/年|4.21.5.0 历史基准与网页输出一致|
|案例 79，合成供水改动|作物 1192 的需水量设为 200 m³/ha，面积 0.7 ha；供水设为 2,000 m³/年。网页得需求 140、供给 2,000 m³/年|与历史综合扰动中的两项水量一致；没有验证同一扰动中的能量和排放|
|案例 80，全场与轮作|全场 0.636 ha；Field 0.61 ha。原面积约束是 Farm 0.600–0.636 ha|输入加总，并非再次运行原版|
|案例 79、80，已列产品产值减直接费用|分别为 49,822,856.19155、51,137,650.038912 VND/年|网页按上述定义独立计算，不能当作两案例的原版利润|

两个公开样例各返回 30 个数值指标，另显式标出经营利润、家庭自由预算、温室气体总排放和有机质收支四个未实现项。这四项只用于防止误读，不代表其余所有原版功能已经完成。验证新版本需同一原始输入、同一版本实际运行结果，逐项核对对象、单位、数值、缺失和边界行为；课程材料不随网页分发。

### 种植作物多样性 / Crop-area diversity

Farm DESIGN Manual 4.21.7, §6.1, pp.22–23. Aggregate positive RCR areas by crop ID across rotations. Shannon uses each area's share of the sum; Margalef divides the number of active crop activities minus one by the natural log of total farm area in square metres. Only explicit single-species activities with proportions set to `1` are evaluated; unknown or mixed composition is not reported as zero. Six course projects reproduce 12 nonzero native results (including projects with the same baseline plan); largest absolute difference 2.23 × 10⁻¹⁶. This is a description of planted-area allocations in the model, not independent ecological survey evidence.
