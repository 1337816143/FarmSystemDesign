# 作物、粪肥与土壤碳流向 / Crop, manure and soil carbon transfers

在「FarmDESIGN 养分与土壤」选择「土壤碳流向示例」，或导入网页保存的 NativeTables v1 年度项目。输入保留在浏览器；重新导入后须重新核对。表格同时列全场每年和每公顷每年，单位是元素碳，未换算为二氧化碳当量。

Open the soil carbon example or import the annual NativeTables v1 project. The browser recalculates from current inputs. Reimporting clears the previous results and reviews. Values are kg of elemental C per farm or hectare per year, not CO₂ equivalent.

| 项目 | 4.21.7.0 的计算口径 | Original accounting |
|---|---|---|
| 作物吸收核算量 `UptakeCrops.C` | 收获产品碳＋根茬碳－还田中未留存的作物碳。 | Harvested product C plus root/stubble C minus the fraction of directly returned crop C not retained. |
| 根茬和直接还田 `GreenManure.C` | 根茬碳＋直接还田作物碳的留存项。 | Root/stubble C plus the retained fraction of crop product C directly returned to soil. |
| 计入土壤的粪肥和购肥碳 `TotalManure.C` | 已核算的自产粪肥碳＋购入肥料碳，不采用逐田块施入量。 | Verified own manure C plus purchased fertilizer C, not field application doses. |
| 挥发项 `Volatilization.C` | 普通粪肥储存碳损失＋作物发酵降解碳＋消化残余的田间碳损失。不添加普通粪肥施用碳损失或呼吸碳。 | Storage C lost from ordinary manure plus degraded crop-digester C and the digestate field term. Ordinary manure field losses and respiration are excluded. |
| 土壤残差 `SoilLosses.C` | 根茬与直接还田留存碳＋计入的粪肥和购肥碳－侵蚀碳；不从这个碳残差再扣作物吸收量。 | Retained roots and direct returns plus credited manure and fertilizer C, less erosion C. Crop uptake is not subtracted again from this particular C residual. |
| 合计 `TotalLosses.C` | 土壤残差＋挥发项，保留原版正负号。 | Soil residual plus volatilized C, preserving the sign. |

根茬碳＝面积×有效根茬有机质÷土壤修正因子×0.5。土壤修正因子取质地因子×湿润期天数/365×2^((湿润期均温−9.5)/10)。产品碳按干重扣灰分后的 50% 核算。直接还田的留存比例是作物产品腐殖化系数除以土壤修正因子。固定用途按 kg 干物质/年，完全自给按产品全部用途的相对权重。正还田量须有有效系数，计算的留存比例要在 0–1。显式填零的腐殖化系数按原版公式为零留存，未填写不是零。

Root/stubble C is annual crop area × effective organic matter ÷ the soil correction × 0.5. The correction is texture × moist days/365 × 2^((mean moist-period °C−9.5)/10). Carbon in crop products is 50% of dry organic matter. The retained share of directly returned product C is its humification coefficient divided by the same correction. Ordinary allocations use kg DM/year; full self-supply uses all destination weights. For a positive direct return the coefficient must be supplied, and the calculated share must be 0–1. An explicit zero is not a blank.

种养结合、同一农场和年度；所有自产粪肥及作物发酵残余在场内还田，不分田块指定自产粪肥，不焚烧或外运，不把粪肥送去发酵。服从已有[粪肥储存](FARMDESIGN_MANURE_STORAGE.md)和[作物发酵残余](FARMDESIGN_CROP_DIGESTATE.md)核算的限定；正发酵投入只支持本版核对过的 0.30 消化残余腐殖化系数。购入为正而干物率填零，或购肥成分不全，依赖购肥的合计留空；有逐田块购肥分配也不计算这些合计。年侵蚀深度按毫米，以 13,000 kg 土壤/公顷/毫米换算。未核对侵蚀时不补零。该残差、挥发项和合计不是实测排放、土壤碳库存变化或碳汇。

This is a mixed-farm year with on-farm manure and crop digestate returned to soil, no field-specific own manure, burning, export or manure digestion, and the existing [storage](FARMDESIGN_MANURE_STORAGE.md) and [crop digestate](FARMDESIGN_CROP_DIGESTATE.md) checks. Positive digestion is limited to the verified 0.30 digestate humification setting. A positive purchase with zero dry matter, incomplete composition or field-specific purchased fertilizer withholds the related totals. Erosion uses 13,000 kg soil/ha/mm; unconfirmed erosion does not become zero. These terms are not measured emissions, stock changes or sequestration.

依据 4.21.7.0 手册年度养分边界和原版相关计算口径，用原始输入独立重算六套年度项目。利用已核算的自产粪肥流量作依赖后，二类作物碳项、粪肥合计、挥发、土壤残差及合计的年度或每公顷口径共有 66 项可比，均非零且相符。最大绝对差约 2.91 × 10⁻¹¹。一个正购肥量配零干物率的项目相关六项留空。网页不加载原程序或课程案例，不使用原报告作为输入。

Six original 4.21.7.0 projects independently replayed from recorded inputs matched all 66 comparable annual or per-hectare values for these six terms; every compared value was nonzero. Maximum absolute difference was 2.91 × 10⁻¹¹. Six dependent values are withheld for one positive purchase recorded with zero dry matter. Older own-manure comparisons are not counted again. No archived results supply browser inputs.

## Production carbon ratios and soil immobilization

The ratios compare annual carbon quantities on the same farm. They are percentages shown once, not separate farm and per-hectare percentages.

| Original identifier | Calculation |
| --- | --- |
| `AnimalEfficiency` | Own animal-product carbon allocated to refeeding, household use and export, divided by feed carbon. Purchased household food is not own animal-product output. |
| `ManureEfficiency` | Manure and purchased-fertilizer carbon credited to soil, divided by livestock excreta, crop transfers to manure and purchased-fertilizer carbon. |
| `SoilCropEfficiency` | Crop carbon sent to export, household use, feed and manure, minus purchased crop carbon, divided by manure and purchased-fertilizer carbon credited to soil. This may exceed 100%; harvested crops also contain carbon acquired from the air. |
| `Immobilization` | Retained root, stubble and crop-return carbon plus manure and fertilizer carbon credited to soil, minus the model's combined soil and manure decomposition terms on its carbon basis. Units: kg C/year and kg C/ha/year. |

Crop carbon transferred to manure includes bedding, feed losses and crop substrate entering the digester. The digester term uses 45% of substrate organic matter, not the 50% used for ordinary crop products. Internal transfers are not extra whole-farm inputs or outputs.

For immobilization, the original model takes half of its combined soil and manure organic matter breakdown. It converts ordinary manure field C losses to OM and adds purchased-fertilizer field OM loss. It adds the numerical digestate field C term as-is. Erosion is excluded from the immobilization term. A negative value is a signed result of the original model, not a measured soil carbon stock change. Fertilizer field OM loss uses purchase OM × (1 − humification coefficient / site correction). No result is given for a zero denominator, unsupported net crop deficit, missing active-soil inputs or unverified fertilizer/field coefficients. Positive fertilizer purchased with zero dry matter, assigned field doses and burning are not accepted for dependent calculations.

The six original 4.21.7.0 case comparisons matched all 16 eligible ratios and 10 signed immobilization quantities (five annual and five per hectare). Two cases had negative immobilization. Largest absolute difference: 2.91 × 10⁻¹¹ kg C/year. One case with a positive fertilizer purchase and zero dry matter lacks four dependent values; the livestock ratio is independent of those data. These comparisons do not activate optimizer objectives, add matrix edges or change the migration score.
