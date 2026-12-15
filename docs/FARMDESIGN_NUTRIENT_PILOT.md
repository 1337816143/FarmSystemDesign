# FarmDESIGN 养分与土壤试算 / Nutrient and soil pilot · 0.4.6

从 FarmDESIGN 入口打开独立试算页，选择虚构示例或自己的 NativeTables v1 JSON。输入须声明为 4.21.7.0 结构；这个声明不是对原程序或数据质量的证明。网页不调用原程序，也不读取已存项目或上传文件。上一版的核算、历史专项和面积搜索保持独立。

Open the pilot from FarmDESIGN. Load the fabricated example or select your own NativeTables v1 JSON. The declared 4.21.7.0 input structure does not establish native execution or validation of the data. No uploads or lookup of saved projects occur. Existing basic, annual and historical component methods and area search are separate.

| 内容 / Scope | 单位或口径 / Units or treatment |
| --- | --- |
| 肥料购入 / Gross fertilizer purchases | FRT 实物质量 kg/年 × 干物率，再按干基成分计算元素 N、P、K 和有机质。确认 P/K 是元素，不是氧化物。全场年量与 kg/ha/年分开。 / Product kg/year × dry matter fraction, then dry-basis elemental composition. Farm totals and rates are separate. |
| 土壤有机质 / Soil organic matter | 根茬有效有机质输入和原土有机质降解分别列出，不相减为净变化。温度为湿润期均温 °C，湿润期以天计，土层厚度 m、容重 kg/m³。 / Root and stubble effective OM input and existing soil OM decay are separate; this is not net change. Uses moist-period temperature, days, depth and bulk density. |
| 氮 / Nitrogen | 共生固氮与大气沉降各自报告总氮、扣这一途径后的氮、N₂O、历史 CO₂ 当量（N₂O 系数 310）。排放因子是 N₂O–N 占总氮比例 0–1，不是百分数或 kg N₂O/kg N。 / Two separate pathways; gross and remaining N, N₂O and historical CO₂e factor 310. Factors are gross-N fractions emitted as N₂O–N. |

购入不等于实际施肥，FRT 不补填 CFR。氮沉降已计入旧六源小计，所以本页不再加总。不报全场养分平衡、施肥排放、净土壤有机质变化或全场排放。未确认的值不补零；面积未核准时不报每公顷结果。正购入、干物率填零时，保留实物量，成分待核。

Gross purchase is not field application. This pilot does not impute CFR from FRT. Atmospheric deposition is already in the earlier six-source subtotal, and is never added here. No whole-farm nutrient balance, fertilizer emission, net soil OM change or total GHG is calculated. Unconfirmed values are not zeros. Without verified area, no rates are reported. A positive product purchase with zero entered DM retains product mass but withholds composition.

合成示例只验证在这组单位和限定条件下的算法与页面。原版计算及优化器整体等价尚未验证。方法依据包括 [Groot、Oomen 和 Rossing (2012)](https://doi.org/10.1016/j.agsy.2012.03.012)、既有 FarmDESIGN 手册单位说明与历史方法。不应把这里的旧排放换算系数当作当前清单规范。

The fabricated example checks the displayed calculations within their declared units and scope. Full original-model and optimizer parity remain unverified. See [Groot, Oomen and Rossing (2012)](https://doi.org/10.1016/j.agsy.2012.03.012) for whole-farm flow context; the historical emissions factors are not current inventory guidance.
