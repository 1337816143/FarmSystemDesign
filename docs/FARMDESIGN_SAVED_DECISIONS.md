# 项目决策与约束 / Saved decisions and limits

FarmDESIGN → 土地约束试算 → **项目决策与约束（可选）**。按原项目的变量和范围试改输入。选择“核对试算输入”后，在下方按需确认本次副本的用工、收支或分期饲料条件。未确认的指标不填零。可把上方选中的面积组合复制到本表，保留其他试算值。切换组合不自动覆盖已复制的面积。原项目和已保存方案不变。输入副本与核对记录可分别下载。

FarmDESIGN → Land limits → **Saved decisions and limits (optional)**. Edit a trial copy of the saved decisions, then check the trial inputs. Confirm any applicable annual labour, operating profit and feed declarations for this copy. Copying a selected land combination transfers only the areas, once. Other trial inputs are retained. No automatic search or ranking takes place. The report and changed inputs are separate local downloads.

## 决策与指标 / Decisions and outcomes

- 项目按保存的 DVR（可调变量）和 OUV（指标）顺序显示。变量按案例、DvrID、原实体及对象 ID、字段与单位对应。指标保留 OuvID、目标方向、权重及约束上下限；一个指标可同时是目标和约束。手工设置的面积搜索目标不影响本表。保存顺序不代表原程序的种群或变量顺序。
- 仅支持已登记的轮作作物面积、畜群头数和替代率、垫料用量、肥料用量、家庭农外工时、常规雇工工时、作物产品非放牧期比例，以及作物产品分配给畜群、垫料、自用、土壤和能源生产的数量或权重。垫料供应量按千克干物质/头/日；作物产品固定分配量按千克干物质/年，自给模式按相对权重填写。导出中的 unit 保留原输入标识，measurementUnit 写明计量口径。下游核算的适用条件更严格，例如有农外工时的记录无法核对年度常规用工。原版精确值规则和自动推算的后备畜群头数只读。
- A decision is projected only by its declared identity and unit, never by a user-selected table path. The annual checks have narrower coverage than the input editor. For instance, entering off-farm hours does not establish a supported annual labour calculation. Bedding supply is in kg DM/head/day; fixed crop product uses are in kg DM/year. Self-supply uses relative weights. The export retains the input key as unit; measurementUnit spells out the basis.
- The interactive copy supports up to 256 declared variables, 512 active outcome rows and 2,000 crop-area records. The underlying annual modules retain their own coverage and unit limits. Each edit invalidates previously checked trial declarations and results, even when another saved activity has the same name. Changing tabs discards the local trial. Withdrawing an optional declaration or a failed resubmission removes only that check and its dependants. Withdrawing intake also removes energy and protein; confirmed labour, profit and land results on the same input are retained.
- The review stores the canonical source and edited input digests, ordered trial vector digest and complete saved settings digest. Selected settings are retained as recorded; MultiFactor is not interpreted as an observed population size. Nothing is inferred about seed support or the order of original optimizer dimensions.
- 量值与上下限按未舍入的数值比较。约数带 ≈，导出文件保留原精度。记录中的下限余量＝试算值－下限，上限余量＝上限－试算值。负数表示超出对应一侧。原土地与饲料显示在边界有微小浮点容差；若该规则和严格闭区间判断不一致，合并记录标为“临界值待核对”。仅作为目标的行只保留原定方向与权重，不计算目标值。仅对启用约束的行核对范围，不排序；未接入、零分母或缺失单位不作为通过。
- The calculation never takes Original or a saved objective value as a measurement. Unsupported output rows remain visible. Objective-only rows retain direction and weight, without a numerical result. Only enabled limits are tested. An upper or lower bound check is not a native optimizer verdict. The review does not infer whole-farm feasibility, reproduce adjustments by the original solver or estimate a Pareto front.

## 方法与核对 / Methods and checks

[土地约束 / Land](FARMDESIGN_NATIVE_DECISION_REPLAY.md) · [用工 / Labour](FARMDESIGN_REGULAR_LABOUR_LIMIT.md) · [经营利润 / Profit](FARMDESIGN_OPERATING_PROFIT_LIMIT.md) · [采食量与结构 / Intake](FARMDESIGN_ANNUAL_FEED_INTAKE.md) · [能量与蛋白 / Energy and protein](FARMDESIGN_ANNUAL_FEED_ENERGY.md)

The independent offline check matches the original bytes of each 4.21.7.0 input/output pair by SHA‑256 before comparing measurements. It checks units and distinguishes objective direction, numerical agreement (absolute difference ≤ 1e-8 + 1e-12 × absolute reference), sign, and interval classification. Pairing hashes are not signatures. Across six saved baseline inputs, 63 of 80 enabled limits had a matching value, sign and interval classification: 24 land, 6 labour, 10 intake/structure, 20 feed energy/protein and 3 operating profit. These are the same component checks consolidated, not 63 new independent results. Ten soil-loss and seven nutrient-balance limits were not checked. No original population, trial vector or optimized solution was available for comparison.

- Node: `node --test tests/farmdesign-native-candidate-review.test.mjs`
- Browser: `python tests/farmdesign_native_candidate_browser.py --output /tmp/farmdesign-candidate-review` (optionally add `--built`).
