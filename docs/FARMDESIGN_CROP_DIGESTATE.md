# 作物发酵残余与全场自产粪肥流量 / Crop digestate and the annual OwnManure flow

在饲料页面选择「载入作物发酵示例」，核对饲料、畜群去向、储前和储后粪肥后，再核对作物发酵用途与去向。示例为虚构的 2.25 公顷农场。文件在本页读取，切换文件须重新核对。

Use **Load crop digester example** in the annual feed page. Check the feed, herd locations, manure before and after storage, then the crop destinations. The 2.25 ha example is fabricated. Input stays in the browser. Loading a new file resets the checks.

## 同一年、同一农场 / One farm and year

- 输入必须满足 [储前干物质](FARMDESIGN_MANURE_DRY_MATTER.md) 和 [储后各池](FARMDESIGN_MANURE_STORAGE.md) 的限制。粪肥全部还田，只有作物产品进入发酵，残余全部归农场还田。家庭为一户、成员表一行、人数系数 1，不回收家庭排泄物。不支持另列作物施肥量、粪肥发酵或燃料分配。
- All pre-storage and storage guards apply. Only crop products enter digestion. All manure and crop digestate are assigned to soil on the farm. One household and one member row with multiplier 1; no household recovery, separate manure application rows, manure digestion or fuel destinations.
- 作物产品有两种分配方式。固定量用每年千克干物质；自给模式按七项用途权重分配产量。面积为零时，固定量仍可为正，权重分配量为零。不能只凭产品名称判定由谁生产。
- Fixed assignments are kg dry matter per year. Full self-supply splits annual production by seven destination weights. With no crop area, a positive fixed input can remain but a weight yields zero. Product names do not determine origin.
- 所有发酵输入都明确为零时，残余为零。正投入时需各产品分配可算、灰分大于零且小于 100%、发酵残余腐殖化系数为 0.30。仅在没有面积的固定投入中支持零降解，且本年仍须有其他发酵投入发生降解。
- Explicit zero destination entries for all crops mean no digestate. Active digestion requires resolved allocations, ash strictly between 0 and 100 percent, and digestate humification coefficient 0.30. A zero degradation fraction is supported only for a fixed input with no crop area, alongside positive degradation.

## 计算 / Calculation

For each product, use the unrounded [crop digestion ledger](FARMDESIGN_CROP_DIGESTION.md). Let D be the sum of crop substrate dry matter; C₀ the sum of substrate carbon (45% of organic matter, computed after subtracting ash); L the sum of degraded carbon.

| 4.21.7.0 输出 / Output | 年度量 / Annual amount |
| --- | --- |
| Energy.Digestate.Mass.DM | D − L (kg DM/year) |
| Energy.Digestate.Mass.OM | (C₀ − L)/0.45 (kg OM/year) |
| Energy.Digestate.Mass.C | C₀ − L (kg C/year) |
| Energy.CarbonLossField | (C₀ − L) × (1 − 0.30) (kg C/year) |
| NutrientFlows.OwnManure.DM, OM | 分项加总各池储后量和作物发酵残余量 / Stored pools plus crop digestate for the same constituent |
| NutrientFlows.OwnManure.C | 各池储后碳 + 残余碳 − 残余田间碳损失 / Stored C plus digestate C less the digestate field loss |
| NutrientFlowsPerHa.OwnManure.DM, OM, C | 各流量除以当年轮作面积合计 / Divide each flow by annual rotation area in hectares |

这里的干物质按该版核算方式扣除降解碳，不按降解有机质扣减。作物发酵残余不套用普通粪肥的田间校正因子。普通粪肥储后碳在该流量中不再扣一次其田间损失。

The reference dry-matter calculation deducts degraded carbon, not degraded organic matter. The digestate field term does not use the ordinary manure correction factor. Do not also subtract the ordinary manure field loss from this flow.

## 对照 / Comparison

[版本和输入字段](FARMDESIGN_SOURCE_SPEC.md)；Farm DESIGN Manual §§6.5, 6.9. Formulas above were checked against six 4.21.7.0 course input/output pairs, not inferred from column names alone. Four cases contained positive digestion; two had no crop allocation to digestion. All 60 annual and per-hectare comparisons matched within numerical tolerance, including 52 nonzero values. In the four positive cases, summing the stored manure pools alone missed the digestate contribution. The browser reads no archived output when calculating.

在这六套案例中，OmBalance.Manure 与 NutrientFlows.OwnManure.OM 是同一项；计入收支时只加一次。本项只复核年度流量。它不对应某地块的实际施用量，不估算温室气体排放，也不把同一份有机质再加到整场有机质收支中。未验证的分配组合不参与搜索。

In all six pairs, OmBalance.Manure equals NutrientFlows.OwnManure.OM. These flows are neither measured field doses nor greenhouse gas estimates. Do not add the same organic matter again to a farm balance. The calculation is excluded from optimization.
