# 作物发酵产能目标 / Gross energy from crop digestion

**状态：独立离线核对。** 仅当 FarmDESIGN 4.21.7.0 的项目启用了最大化目标 `EnergyFlow:EnergyProduction:TotalEnergyProduced`，且该目标全部来自作物厌氧发酵、总值为正时，按 MJ/年核对。这个量是甲烷热值，不是牲畜饲料能量、净发电量或施入土壤的消化物收益。没有接入整场优化器或常规界面。

**Scope: offline, read-only.** Active maximization objective, 4.21.7.0 only. A positive annual methane heating value entirely from crop digestion. This is not animal-feed energy, net electricity, digestate accounting, an optimizer, or a native-equivalence claim for edited inputs.

## 输入与算法 / Inputs and method

- [reviewCropEnergyObjective](../src/farmdesign/annual-crop-energy-objective.js) 从项目副本重算。确认项包括当前输入摘要、24 张表的行数、计量单位、完整年度、无其他能量来源、具有正面积却没有产品记录的作物编号。输入变动后须重新确认，不能沿用旧结果。非当前版本、未启用或同时设为限值、非正结果、混合原料、未知去向、未明确的单位或空记录不进入对照。
- The caller separately confirms the current input digest, annual scope, table counts, units and the exact list of active crops without harvested products. Live model input is not changed. Mixed fuels, undefined product use, empty manure-management tables, nonpositive totals, inactive or constrained objective roles and stale inputs are withheld.
- [作物发酵计算 / Crop digestion calculation](FARMDESIGN_CROP_DIGESTION.md) 依据 Farm DESIGN Manual 4.21.7 (2019-04-25), §§6.2, 6.9, 7.4, 9.1, 9.7。按作物合计所占各轮作面积。同一作物各产品分别计算：完全自给时，产品年干物质量按用途权重分配；否则按固定发酵量 D（kg 干物质/年）计算。碳量 = D × (1 − 灰分百分数 / 100) × 0.45（p.30）；降解碳 = 碳量 × 降解比例；甲烷体积 = 降解碳 × 沼气甲烷比例 × 22.4 / 12；总产能是各产品甲烷体积乘甲烷低位热值的和，按 p.44 用 MJ/m³。原项目中的存量 Original 不参与计算。
- For full self-supply, divide each crop product’s harvested dry mass across the stated destination weights. Otherwise use fixed annual dry matter (D) allocated to digestion. Carbon is D × (1 − ash percent / 100) × 0.45. Apply the degradation fraction, methane fraction and 22.4 / 12 conversion to obtain methane volume at standard conditions. Multiply by the methane lower heating value (MJ/m³) and sum over products. The stored Original value is never an input to the calculation.

## 对照 / Comparison

[compareArchivedCropEnergy](../src/farmdesign/annual-crop-energy-objective.js) 先核对原始输入字节摘要、版本、数据库标识、目标编号与标志，再核对原版结果中粪肥相关投入与产能是否均为零，产品编号、所属作物、模块合计和目标值是否一致。原生成文件的另行保管和原始摘要校验不可用一次内部一致性检查代替。比较同时记录数值完全相同、符号相同和容差命中；判为吻合须符号与容差均通过，容差为 1e−8 + 1e−12 × |原值|。

The paired report must match input bytes, version, project identity and enabled role. Product rows use `PrdID` as the dictionary key and `CropID` as the parent crop. Check zero contributions from manure and agreement of reference sums, module totals and the objective. Check archive provenance separately. A match requires the same sign and absolute difference within 1e−8 + 1e−12 × |reference|.

| 核对范围 / Cross-check | 相符 / Within tolerance, same sign | 完全相同 / Exact |
|---|---:|---:|
| 正值案例目标 / Eligible positive annual totals | 4/4 | 2/4 |
| 产品底物碳 / Substrate carbon | 103/103 | 98/103 |
| 残余碳 / Residual carbon | 103/103 | 103/103 |
| 甲烷体积 / Methane volume | 103/103 | 97/103 |
| 甲烷产能 / Gross energy | 103/103 | 97/103 |

六个课程案例有一个该目标为零，另一个未启用；均未计入。上述 412 个分项值中仅 48 个为正。另一次仅调整一般费用的原版对照不重复计数。14 个产品发酵量变量的 37 次单项试改均拒绝沿用旧确认，重确认后 35 次有正值、27 次产能改变，2 次未核算。这些试改仅对照独立算式，不是原版优化轨迹。

Of six baseline pairs, one zero and one inactive objective were excluded. Only 48 of 412 component values were positive. A separate cost-only control is excluded. All 37 web-only input changes invalidated the old declaration; 35 yielded a positive recalculation, 27 changed energy, and two were withheld. They were checked against independent arithmetic, not a desktop optimizer run.

合成测试 / Synthetic tests: `node --test tests/farmdesign-annual-crop-energy-objective.test.mjs`.
