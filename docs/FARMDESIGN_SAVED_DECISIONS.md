# 项目决策与约束 / Saved decisions and limits

FarmDESIGN → 土地约束试算 → **项目决策与约束（可选）**。按原项目的变量和范围试改输入。选择“核对试算输入”后，在下方按需确认本次副本的用工、经营利润、分期饲料、全场养分收支或土壤收支条件。未确认的指标不填零。可把上方选中的面积组合复制到本表，保留其他试算值。切换组合不自动覆盖已复制的面积。原项目和已保存方案不变。可分别下载输入副本、约束核对记录和[目标值](FARMDESIGN_OBJECTIVE_EVIDENCE.md)。

FarmDESIGN → Land limits → **Saved decisions and limits (optional)**. Edit a trial copy of the saved decisions, then check the trial inputs. Confirm any applicable annual labour, operating profit, feed, farm nutrient balance and soil budget declarations for this copy. Copying a selected land combination transfers only the areas, once. Other trial inputs are retained. No automatic search or ranking takes place. Download the changed inputs, limit report and [objective values](FARMDESIGN_OBJECTIVE_EVIDENCE.md) separately.

## 决策与指标 / Decisions and outcomes

- 项目按保存的 DVR（可调变量）和 OUV（指标）顺序显示。变量按案例、DvrID、原实体及对象 ID、字段与单位对应。指标保留 OuvID、目标方向、权重及约束上下限；一个指标可同时是目标和约束。手工设置的面积搜索目标不影响本表。保存顺序不代表原程序的种群或变量顺序。
- 仅支持已登记的轮作作物面积、畜群头数和替代率、垫料用量、肥料用量、家庭农外工时、常规雇工工时、作物产品非放牧期比例，以及作物产品分配给畜群、垫料、自用、土壤和能源生产的数量或权重。垫料供应量按千克干物质/头/日；作物产品固定分配量按千克干物质/年，自给模式按相对权重填写。导出中的 unit 保留原输入标识，measurementUnit 写明计量口径。下游核算的适用条件更严格，例如有农外工时的记录无法核对年度常规用工。原版精确值规则和自动推算的后备畜群头数只读。
- A decision is projected only by its declared identity and unit, never by a user-selected table path. The annual checks have narrower coverage than the input editor. For instance, entering off-farm hours does not establish a supported annual labour calculation. Bedding supply is in kg DM/head/day; fixed crop product uses are in kg DM/year. Self-supply uses relative weights. The export retains the input key as unit; measurementUnit spells out the basis.
- The interactive copy supports up to 256 declared variables, 512 active outcome rows and 2,000 crop-area records. The underlying annual modules retain their own coverage and unit limits. Each edit invalidates previously checked trial declarations and results, even when another saved activity has the same name. Changing tabs discards the local trial. Withdrawing an optional declaration or a failed resubmission removes only that check and its dependants. Withdrawing intake also removes energy and protein; confirmed labour, profit and land results on the same input are retained.
- The review stores the canonical source and edited input digests, ordered trial vector digest and complete saved settings digest. Selected settings are retained as recorded; MultiFactor is not interpreted as an observed population size. Nothing is inferred about seed support or the order of original optimizer dimensions.
- 量值与上下限按未舍入的数值比较。约数带 ≈，导出文件保留原精度。记录中的下限余量＝试算值－下限，上限余量＝上限－试算值。负数表示超出对应一侧。原土地与饲料显示在边界有微小浮点容差；若该规则和严格闭区间判断不一致，合并记录标为“临界值待核对”。约束核对记录只保存目标的原定方向与权重；单独导出目标值时还会列出已确认的试算结果。仅对启用约束的行核对范围，不排序；未接入、零分母或缺失单位不作为通过。
- The calculation never takes Original or a saved objective value as a measurement. Unsupported output rows remain visible. The limit report retains the saved direction and weight for objective-only rows. The separate objective report includes their trial values where confirmed. Only enabled limits are tested. An upper or lower bound check is not a native optimizer verdict. The review does not infer whole-farm feasibility, reproduce adjustments by the original solver or estimate a Pareto front.

## 全场养分收支限值 / Farm nutrient balance limits

同一年的作物、畜群、畜产品和家庭台账齐全，且项目设有氮、磷或钾收支约束时，可在“核对养分收支限值”中逐项确认本次试算的台账、用量口径、外供与家庭消费。另填全场面积、勾选上下限按每公顷每年元素质量设定。本表按（全场输入 − 全场输出）/ 全场面积计算 kg N、P 或 K/ha/年，不把田间施肥量当作购入量，也不把收支差额当作土壤损失。修改面积、肥料量等试算输入后须重新确认。撤回一项声明后，用工、经营利润、饲料和土地的独立核对结果不变。

For eligible mixed farms, open **Check nutrient balance limits**. Confirm the annual ledgers and transfer assumptions, independently enter the farm area, and explicitly confirm that the limits refer to kg of elemental N, P or K per hectare per year. The annual farm balance is inputs minus outputs. The checked value is that balance divided by farm area. Purchases are distinct from field applications; the balance does not measure soil losses. No consent, computed values or declarations carry over from the nutrient page. Changing inputs requires a new declaration. Withdrawing a nutrient declaration keeps independent checks on the same trial.

原版输出的 7 项养分收支限值没有标明单位。核对记录保留 `unitKnown: false`。单独确认每公顷口径后，还要将原版指标值与原版每公顷收支差额、全场年度收支差额及面积交叉核对。未能核对的行不补零。同一个案例因肥料购入量为正而干物率填零，磷、钾两项约束不作判断。

For the seven saved balance limits the original metric has a null unit. The offline check preserves `unitKnown: false` and records the separately confirmed annual/per-ha basis. It requires agreement between the original metric, the per-ha balance, the full annual balance and the area. One project has positive fertilizer purchases with zero stated dry matter. Both of that project's enabled P and K limits remain unchecked.

## 土壤收支残差限值 / Soil budget residual limits

**土壤收支残差**按同一年度的净沉降、非共生固氮（仅氮）、作物直接还土净量和粪肥净项之和，减去作物净吸收和侵蚀，再除以全场面积。正值表示盈余，负值表示缺口。这里的 SoilLosses 是收支残差，不是田间测得的淋失量。

在“核对土壤残差限值”中单独确认试算台账、消化率、粪池和还田去向、发酵与储存项的符号，填入同年全场面积并确认限值单位（kg 元素/ha/年）。收支与残差两组确认不互用。撤回一组只清除这一组的核对；改动试算输入后，两组均需重新核对。原版残差指标的单位写作 `kg element/ha/year`，按指标中的元素分别核对全场量、每公顷量和上下限。

The **soil budget residual** is net deposition, non-symbiotic fixation (N only), direct crop returns and the net manure term, less net crop uptake and erosion, divided by farm area. A surplus is positive and a deficit is negative. This is a signed accounting residual, not a leaching measurement.

In **Check soil residual limits**, confirm the annual ledgers, feed digestibility, manure routing, signed storage and digestion terms, farm area and limit basis (kg of element/ha/year) independently. The farm and soil checks use separate declarations. Withdrawing one keeps the other. Editing trial inputs clears both. The reference unit `kg element/ha/year` is matched to the named element, both original ledgers and the saved limits.

## 方法与核对 / Methods and checks

[土地约束 / Land](FARMDESIGN_NATIVE_DECISION_REPLAY.md) · [用工 / Labour](FARMDESIGN_REGULAR_LABOUR_LIMIT.md) · [经营利润 / Profit](FARMDESIGN_OPERATING_PROFIT_LIMIT.md) · [采食量与结构 / Intake](FARMDESIGN_ANNUAL_FEED_INTAKE.md) · [能量与蛋白 / Energy and protein](FARMDESIGN_ANNUAL_FEED_ENERGY.md) · [养分收支 / Farm nutrient balances](FARMDESIGN_FARM_GATE_NPK.md) · [土壤收支残差 / Soil budget residuals](FARMDESIGN_SOIL_LOSSES.md)

六份原输入共启用 80 条约束。其中 77 条的数值、正负号及区间判断与原版存档一致：土地 24、用工 6、采食量与结构 10、饲料能量与蛋白 20、经营利润 3、全场养分收支 5、土壤收支残差 9。后两组与养分页面核对的是同一批约束。同一个案例的磷、钾全场收支和氮土壤残差三条未判定。原版种群、候选解和排序不在此次核对范围内。

The independent offline check matches the original bytes of each 4.21.7.0 input/output pair by SHA‑256 before comparing measurements. It checks units and distinguishes objective direction, numerical agreement (absolute difference ≤ 1e-8 + 1e-12 × absolute reference), sign, and interval classification. Pairing hashes are not signatures. Across six saved baseline inputs, 77 of 80 enabled limits had a matching value, sign and interval classification: 24 land, 6 labour, 10 intake/structure, 20 feed energy/protein, 3 operating profit, 5 farm nutrient balances and 9 soil budget residuals. The last two groups reuse the same limits as the nutrient component. The three unchecked limits are the P and K farm balances and the N soil residual for one project. No original population, trial vector or optimized solution was available for comparison.

- Node: `node --test tests/farmdesign-native-candidate-review.test.mjs`
- Browser: `python tests/farmdesign_native_candidate_browser.py --output /tmp/farmdesign-candidate-review` (optionally add `--built`).
