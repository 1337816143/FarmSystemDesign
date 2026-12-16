# 作物发酵产能目标 / Gross energy from crop digestion

**范围：单次试算。** FarmDESIGN 4.21.7.0 中启用最大化目标 `EnergyFlow:EnergyProduction:TotalEnergyProduced` 时，按 MJ/年计算作物发酵所得甲烷的低位热值总量。适用于仅用作物发酵且产能为正的项目，或单独确认作物发酵投料全为零的可调方案。该指标不含饲料能量、净发电量或消化物收益。

**Scope: one trial at a time.** This active maximization objective is gross heating energy of methane from crop digestion (MJ/year). It covers positive crop-only production and a separately confirmed case with adjustable but zero allocations. It excludes feed energy, net electricity and digestate returns. An input change is a web trial, not a desktop optimizer run.

## 输入与算法 / Inputs and method

- [reviewCropEnergyObjective](../src/farmdesign/annual-crop-energy-objective.js) 从项目副本重算。确认项包括当前输入摘要、24 张表的行数、计量单位、完整年度、无其他能量来源、具有正面积却没有产品记录的作物编号。输入变动后须重新确认，不能沿用旧结果。非当前版本、未启用或同时设为限值、投料后未产气、混合原料、未知去向、未明确的单位或空记录不进入对照。
- The caller separately confirms the current input digest, annual scope, table counts, units and the exact list of active crops without harvested products. Live model input is not changed. Mixed fuels, undefined product use, empty manure-management tables, positive allocations yielding no energy, inactive or constrained objective roles and stale inputs are withheld.
- [作物发酵计算 / Crop digestion calculation](FARMDESIGN_CROP_DIGESTION.md) 依据 Farm DESIGN Manual 4.21.7 (2019-04-25), §§6.2, 6.9, 7.4, 9.1, 9.7。按作物合计所占各轮作面积。同一作物各产品分别计算：完全自给时，产品年干物质量按用途权重分配；否则按固定发酵量 D（kg 干物质/年）计算。碳量 = D × (1 − 灰分百分数 / 100) × 0.45（p.30）；降解碳 = 碳量 × 降解比例；甲烷体积 = 降解碳 × 沼气甲烷比例 × 22.4 / 12；总产能是各产品甲烷体积乘甲烷低位热值的和，按 p.44 用 MJ/m³。原项目中的存量 Original 不参与计算。
- For full self-supply, divide each crop product’s harvested dry mass across the stated destination weights. Otherwise use fixed annual dry matter (D) allocated to digestion. Carbon is D × (1 − ash percent / 100) × 0.45. Apply the degradation fraction, methane fraction and 22.4 / 12 conversion to obtain methane volume at standard conditions. Multiply by the methane lower heating value (MJ/m³) and sum over products. The stored Original value is never an input to the calculation.

### 零投料 / Zero allocation

- 年度试算中，只有所有作物产品的发酵量或分配权重明确填为 0，才显示额外的零投料确认项。所有轮作记录面积须为正且作物有产品记录；完全自给产品的用途权重之和须为正。粪肥全部还田，不烧作物、不用薪柴。投料变量必须允许从 0 调高，至少一个活动的产量、干物率、可降解成分、甲烷比例和热值能产生正能量。
- 缺项、空值、正投料却无产气、热值无效或分母为零均不能作为零投料。只要投入量为正，即便小于数值比较容差，也不能使用此确认。切换投入量或其他输入后须重新确认。
- The extra checkbox requires explicit zero amounts or weights for every crop product. Each rotation row needs positive area and recorded products. Full self-supply weights must sum to a positive total. All manure goes to soil; no crop burning or fuelwood. The saved controls must permit increasing allocations from zero, with at least one productive source and positive conversion factors.
- Missing data, an unresolved divisor and a positive allocation yielding no gas do not establish a zero allocation. A tiny positive assignment is still positive. Changing any input requires fresh confirmation.

## 对照 / Comparison

[compareArchivedCropEnergy](../src/farmdesign/annual-crop-energy-objective.js) 先核对原始输入字节摘要、版本、数据库标识、目标编号与标志，再核对原版结果中粪肥相关投入与产能是否均为零，产品编号、所属作物、模块合计和目标值是否一致。原生成文件的另行保管和原始摘要校验不可用一次内部一致性检查代替。比较同时记录数值完全相同、符号相同和容差命中；判为吻合须符号与容差均通过，容差为 1e−8 + 1e−12 × |原值|。

The paired report must match input bytes, version, project identity and enabled role. Product rows use `PrdID` as the dictionary key and `CropID` as the parent crop. Check zero contributions from manure and agreement of reference sums, module totals and the objective. Check archive provenance separately. A match requires the same sign and absolute difference within 1e−8 + 1e−12 × |reference|.

| 核对范围 / Cross-check | 相符 / Within tolerance, same sign | 完全相同 / Exact |
|---|---:|---:|
| 年度目标 / Annual totals (4 positive, 1 explicitly zero) | 5/5 | 3/5 |
| 产品底物碳 / Substrate carbon | 131/131 | 126/131 |
| 残余碳 / Residual carbon | 131/131 | 131/131 |
| 甲烷体积 / Methane volume | 131/131 | 125/131 |
| 甲烷产能 / Gross energy | 131/131 | 125/131 |

六个基准案例中五个启用了此目标，另一个未启用。524 个产品分项值中 48 个为正。零投料案例的 28 个作物产品、2 个粪池和 31 种产品的发酵、焚烧及薪柴去向均逐项核对，年度目标、模块总量及对应的原版记录必须精确为 0。

Five of six baseline projects enabled the goal. Only 48 of 524 product components were positive. For the unallocated case, 28 crop products, 2 manure pools and the three energy routes across 31 products were checked. The annual goal, module total and corresponding source measurements must be exactly zero.

该项目的 10 个投料变量分别做一次范围内的增量试算，10 次均不接受旧确认。7 个固定量、2 个相对权重重算出正能量，与独立算式一致；另一个产品的降解率为 0，投入后仍不产气，未计入。以上 10 次为浏览器算法自检，不是与原软件调整后结果的对照。

Each of ten in-range allocation edits invalidated the original declaration. Seven annual quantities and two weights gave positive energy consistent with independent arithmetic. One positive assignment with zero degradation was withheld. These ten edits test the web calculation only; the native comparisons above use unchanged projects.

合成测试 / Synthetic tests: `node --test tests/farmdesign-annual-crop-energy-objective.test.mjs tests/farmdesign-zero-allocation-energy.test.mjs`.
