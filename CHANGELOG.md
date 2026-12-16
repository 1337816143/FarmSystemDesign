## v0.4.36 · 2026-12-17

- 海南图谱、案例农场共用「OSM 底图」开关，无需填写参数。关闭或加载失败时恢复原图层。
- OSM 是在线街道底图，不进离线地图包。设备定位、数据和模型计算不变。
- Both maps share a direct OpenStreetMap switch. Turning it off or a tile failure returns to the previous layer.
- OSM remains online-only. Device-location safeguards, datasets and model calculations are unchanged.

## v0.4.35 · 2026-12-17

- 海南图谱和案例农场分开显示「我的位置」和「全图」。允许定位后显示位置和估计误差；拒绝或超时不会移动地图。
- 在线图层收到附近的瓦片请求前先询问用户。定位只在当前地图临时使用，不进入项目、导出文件或浏览器存储。
- My location uses the browser's location; Reset view returns to the usual map extent. Neither permission denial nor timeout moves the map.
- Existing online layers stay in place and ask before moving near the location. Imagery providers, map datasets and FarmDESIGN calculations are unchanged.

## v0.4.34 · 2026-12-16

- 项目决策与约束可核对启用的临时用工余缺和家庭闲暇限值；家庭闲暇可按原设定作为最大化目标。
- 按同一年度用工台账核算，工时余缺保留负值。六份 4.21.7.0 存档中两项年度核算值共 12 项相符；原档未以这两项作为启用限值或目标，原约束与目标核对总数不变。
- Saved annual casual labour and household leisure limits are checked against the confirmed ledger. Household leisure also supports a saved maximization goal.
- Twelve annual component values match six 4.21.7.0 input pairs. This check does not add native saved bounds or goals and does not change the optimizer.

## v0.4.33 · 2026-12-16

- FarmDESIGN 概览的四项读数统一使用等宽数字，不改数值、精度或单位。
- 工作台的导入、保存等消息跟随当前语言；从年度饲料或养分页返回时保留语言选择。海南图谱的图层、边界和覆盖清单补齐双语标签。
- The four FarmDESIGN dashboard values use regular, aligned digits without changing values, precision or units.
- Workbench messages follow the active language across imports and saves. The feed and nutrient pages preserve the language on return, and the Hainan atlas shows both labels for layer, boundary and coverage controls. Accounting and optimization are unchanged.

## v0.4.32 · 2026-12-16

- 养分与土壤：在碳流向下列饲料至畜产品、粪肥与购肥计入土壤、作物净产出的三个碳比例，标明各自的分子和分母。每个比例只列一次。
- 单列全场和单位面积的年度土壤碳固持核算项，保留正负号，单位为元素碳。六个 4.21.7.0 原版案例的 26 项可核数值相符；一个案例的购肥组成不足，四项留空。

- Show the three annual animal, manure and crop carbon ratios with their quantities, plus the signed soil carbon immobilization term per farm and hectare each year.
- Match 26 comparable values from six 4.21.7.0 cases. Unsupported fertilizer records leave four dependent values blank. This does not change the household food calculations or optimization.

## v0.4.31 · 2026-12-16

- 家庭食物年供给：按食物组、蛋白质、脂肪、磷、钾分列自产量和估算外购补足量。补足量为年供给减自产量，不用于统计实际购买额。供给为零时自给率留空。
- 同输入核对六个 4.21.7.0 案例的食物供给和自给率。新增来源分解仅适用于已核实的单人家庭，不改动原年供给、已分类食品产出或优化计算。

- Annual household food supply shows farm-sourced quantities and estimated purchase complements by food group and for protein, fat, phosphorus and potassium. Supply minus farm-sourced quantity gives the complement, not actual spending. Zero supply leaves the percentage blank.
- The same inputs from six 4.21.7.0 cases were compared using archived supply and farm shares. The split is limited to the checked single-member household scope; it does not change annual supply, classified production or optimization.

## v0.4.30 · 2026-12-16

- 养分与土壤新增作物、粪肥与土壤碳流向。保留原版作物吸收、根茬和直接还田、粪肥与购肥、挥发碳、土壤残差及合计。结果按全场和每公顷每年列示元素碳。
- 与六份 4.21.7.0 项目原始输入核对，66 项非零数值相符。一个正购肥而干物率为零的项目中，相关六项留空。逐田块购肥或缺少相应确认时，不给出受影响的合计。
- 原版约束和目标的核对总数不变；新碳项不参与优化搜索。

- Added source-based crop, manure and soil carbon accounting, from residues and transfers to volatilized C and the combined soil residual. Values are elemental C, not CO₂ equivalent.
- The six original 4.21.7.0 projects match all 66 comparable nonzero values. Six related values are withheld for one positive fertilizer purchase recorded with zero dry matter.
- The new carbon terms do not participate in optimization. Counts of checked constraints and objectives are unchanged.

## v0.4.29 · 2026-12-16

- 养分与土壤新增全场元素碳收支。按全年和每公顷区分作物及肥料购入、畜产品、家庭外购和消费后外排；呼吸及侵蚀另列。单位为 kg C，不是 CO₂ 当量。
- 原版氮、磷、钾合计显示土壤收支残差加挥发净项。侵蚀已在残差中扣除，不重复加总。
- 正购入而肥料干物率为零时，不给出依赖该项的碳结果。原版约束和目标核对总数不变。

- The nutrient workbench adds annual and per-hectare elemental carbon inputs, outputs and signed balances. Household purchases and post-consumption exports are distinguished; respiration and erosion appear separately.
- The N/P/K aggregate adds the signed soil residual and net volatilization, without adding erosion again.
- A positive fertilizer purchase with zero dry matter withholds dependent carbon results. Counts of verified constraints and objectives are unchanged.

## v0.4.28 · 2026-12-16

- 土壤有机质收支读取作物产品和消化残余的腐殖化系数。两项按录入的 0 到 1 计算；有关系数缺失或超出范围时，不给出有机质收支。
- 温室气体排放试算纳入按作物面积核算的甲烷和按肥料购入量核算的直接氧化亚氮；田间焚烧和购肥干物率为零的情形不在整场试算范围内。
- 新输入即使沿用同一个项目编号，也必须重新确认条件。六个原项目已核目标值仍为 24/26。

- Soil organic-matter objectives use the recorded crop-product and digestate humification coefficients (0–1). The organic-matter result is withheld if a required coefficient is missing or invalid.
- Supported greenhouse-gas objectives use crop area for methane and fertilizer purchases for direct nitrous oxide. Positive field burning and zero dry matter in purchased fertilizer remain outside the whole-farm scope.
- Replacing an input requires fresh confirmation even when its project ID is unchanged. The verified original objective count remains 24/26.

## v0.4.27 · 2026-12-16

- 新增种植作物面积多样性：同一作物跨轮作合并，显示 Shannon 和 Margalef 指数。六个 4.21.7.0 课程案例的 12 个非零结果与原版一致。只覆盖明确的单物种活动；混播或缺少物种信息不输出数字。
- 年度及分期饲料自给率可下载 CSV。缺分母时保留空格，不归零，不附农场名称或详细投入。
- 构建后的网页必须通过种植多样性、经营成本、产品台账和已保存决策的合成案例检查后才能部署。

- Crop-area diversity: Shannon and Margalef indices follow area grouped by crop activity across rotations. All 12 nonzero outputs in six 4.21.7.0 course projects match within numerical tolerance; unknown or mixed composition is withheld.
- Annual and period feed self-supply percentages are downloadable as CSV, with undefined ratios left empty and no farm identifiers.
- The built site must pass crop-area, economics, product-ledger and saved-decision browser checks before deployment.

## v0.4.26 · 2026-12-16

### 全场成本与家庭劳动回报

- 新增每公顷畜牧毛利、折旧、单列利息、变动成本、含用工的变动成本、全场总成本、家庭劳动折价和每小时回报。每公顷经营利润、家庭自用产品价值沿用年度核算结果。
- 原版按需求减雇工核算家庭净工时。临时雇工少于需求时，缺口按临时工价计入成本；超过需求时，超出部分冲减家庭净工时及劳动折价。家庭劳动回报按经营利润除以家庭净工时折算。
- FarmDESIGN 4.21.7.0 六个年度案例中，五个注明币种，40 个新增金额全部与原版相符。另核对一份只变更一般费用的原版结果，八项金额均相符。缺币种的案例不报金额。仅覆盖已核实的单成员种养结合农场和用工情形。

### Annual farm costs and return to family labour

- Eight measures: livestock margin per hectare, depreciation, separate interest, variable costs before and after labour, total farm costs, imputed family labour cost and hourly return. Operating profit per hectare and home consumption reuse the existing account.
- Net family hours are required hours less hired hours. A shortfall in casual hiring increases costs; hiring above demand reduces net family hours and the imputed family charge. Return per hour is operating profit divided by net family hours.
- Five of six FarmDESIGN 4.21.7.0 cases specified a currency. All 40 additional amounts and all eight measures in a separate general-cost change matched within tolerance. The case without a currency is withheld. The checks cover a limited set of mixed farms with a single household member.

## v0.4.25 · 2026-12-16

### 逐作物毛利和产品明细

- 按作物汇总各轮作中的种植面积。产值加补贴、减种植和外包费用得到毛利，每公顷毛利按该作物的面积折算。
- 作物产品列出干物质年产量、场内用量、发酵投料和自给比；畜产品列出可利用鲜重、场内用量及鲜品单价。两类产品的产值都包含家庭自用和场内使用部分。差额为用量减产量，不能用来推断实际交易。
- 对照 FarmDESIGN 4.21.7.0 的六个年度案例。五个案例可核对 77 行作物毛利、142 行作物产品、23 行畜产品，共 1,291 个重算值，另核对 23 个原始价格。一个案例缺币种，不报金额。61 个面积为零的每公顷金额和 54 个无用量的自给比不计算。

### Crop margins and annual product accounts

- Crop hectares come from all rotations growing that crop. Gross margin is production value plus subsidies less cultivation and contract costs. Per-hectare values use the area of that crop.
- Crop amounts use dry matter; animal amounts use marketable fresh mass. Digester input contributes to the crop self-supply denominator but is separate from farm use. Production value includes on-farm uses. Sales require transaction records.
- Five of six FarmDESIGN 4.21.7.0 cases supported the breakdown: 77 crops, 142 crop products and 23 animal products. All 1,291 derived values matched within tolerance; 23 prices were checked separately. One case lacked a usable currency. The view leaves 61 per-hectare amounts and 54 self-supply ratios undefined for zero denominators.

## v0.4.24 · 2026-12-16

### 垫料供需与氮磷钾利用率

- 畜群年垫料需求按头数和每日配给量计算。作物分配的垫料与需求比较，饲喂前损耗只计入粪肥物料，不计入垫料供给。年需求为零时，保留供需量，不计算差额百分比。
- 畜群、粪肥、土壤与作物三个环节分别列出氮、磷、钾的年输出与年输入。土壤与作物环节扣除外购作物产品。各环节的比例不相加，也不替代整场养分利用率。
- 六个 4.21.7.0 案例中，复核原有六项垫料供给，核对六项年需求和三项短缺比例。三个环节分别核对 18、15、15 项养分利用率；一例同时存在正购肥量、零干物率和逐田块分配记录，粪肥和土壤与作物环节的六项比例留空。

### Annual bedding and nutrient use

- Annual bedding needs use herd size and daily bedding rates. Compare crop bedding with annual needs; feed lost before intake stays separate. No percentage is shown for zero demand.
- Annual N, P and K outputs and inputs are shown separately for livestock, manure, and the soil–crop system. Crop output is net of purchases. Whole-farm efficiency is unchanged.
- Six FarmDESIGN 4.21.7.0 cases: six existing bedding supplies rechecked, six requirements and three deficit percentages compared. The three stages contributed 18, 15 and 15 comparable ratios. One case with fertilizer purchases, zero fertilizer dry matter and field allocations has six unresolved ratios.

## v0.4.23 · 2026-12-16

### 经营利润与作物发酵能量

- 只设最大化目标、未设利润限值时，逐项确认没有指定用途的自给产品。按产量和单价计入作物毛利，不推定为现金销售。蛋类记录仅支持零生产、零分配等已核条件。
- 作物发酵投料量或比例全部明确为零，且其他来源及转换条件符合要求时，可另行确认零值。改动投料后重新核算，缺项不按零处理。
- 六个 FarmDESIGN 4.21.7.0 课程案例，经营利润 5/6、发酵能量 5/5，合计 24/26 个目标值与原版同号且在容差内。10 个目标兼作限值。缺少币种及购入肥料干物率为零的项目，经营利润和土壤有机质收支仍保留为空。未启用排序或整场搜索。
- Confirm crop production value independently of sales and verify an all-zero crop digestion allocation separately. On the six unchanged inputs, 24 of 26 active objectives match the desktop within tolerance. Ten share limits. No changes to the optimizer.

### 施用前消化液中的氮、磷、钾

- 纯作物发酵时，作物投入对应施用前消化液中的氮、磷、钾。新增有机氮分项为总氮减带符号的矿质氮核算项。当前 30 项对照中，6 个有机氮数值为新增核算，其余 24 个沿用已有计算，不向土壤收支重复加总。
- Organic N is total N minus signed mineral N. Only for the verified crop-only process, the pre-application nutrient totals use existing crop input flows. All 30 same-input values agreed, including one negative mineral N term.

## v0.4.22 · 2026-12-16

### 试算方案的目标值

- FarmDESIGN「项目决策与约束」可查看经营利润、固定劳力结余、全场氮收支、作物底物甲烷产能、土壤有机质收支和温室气体排放。按原项目的方向、权重和单位导出结果。修改输入后须重新核对；撤回一组条件不清除其他已确认的结果。
- 六个 4.21.7.0 项目共启用 26 个目标。用相同输入核算，22 项与原版符号一致、数值在容差内，含 10 项与约束共用的值。未核定的 4 项为两个经营利润、一个甲烷产能和一个有机质收支。原有约束仍核对 77/80 项。未复现整场搜索和排序。

### 作物发酵残余与自产粪肥

- 饲料页新增作物发酵示例。每年按作物去向和降解量核算发酵残余，再和储后粪肥合计。显示全场和每公顷的干物质、有机质与碳。
- 六个原项目共 60 项对照，52 项非零，均在数值容差内。4 个项目有作物用于发酵。全场自产粪肥的有机质只计入一次，不代表田块实际施入量。

## v0.4.21 · 2026-12-16

### 家庭食物供给

- FarmDESIGN 年度核算新增家庭食物供给与自给率。按自用鲜重和来源比例核算食物组，再折算蛋白质、脂肪、磷、钾的年供给量与自产占比。已分类食品产出单列。
- 六个 4.21.7.0 案例有 181 项同输入对照，42 项非零。仅一案有明确分类的食品产出。119 个分母为零的比例留空，原始需求占位值不参与计算。
- 可在浏览器离线运行和导出。计算只反映录入的分配量和成分，不推断实际摄入、膳食达标率或多样性，不进入优化。

### 粪肥储存与还田

- FarmDESIGN「年度饲料核算」新增粪肥储存与还田核算。各类粪肥分别列出储后的干物质、有机质和碳，以及储存与田间两个阶段的碳损失。未核对土壤质地、湿润期、年均温和腐殖化系数时，田间碳损失留空。
- 六份 4.21.7.0 存档共 15 类粪肥，逐类核对五项，75 项数据均非零且在容差内。碳损失以千克碳/年计，不折算为二氧化碳排放。
- 只含已核对的粪肥全部分配给还田的情形。储后可还田量不同于地块实际施用量，分类型合计不代替全场自产粪肥流量。

## v0.4.20 · 2026-12-16

- FarmDESIGN「项目决策与约束」可在同一次试算中核对全场氮磷钾收支和土壤收支残差的上下限，同时保留土地、用工、经营利润和饲料结果。两组养分指标分别按本次试算的投入、产出和面积计算。
- 撤回其中一组核算条件时，其他结果保留。修改面积、施肥量等试算输入后，所有结果和确认记录一并清除。未核对的指标不按零处理，不参与整场排序。
- 六份 4.21.7.0 存档共启用 80 项约束，决策页可在同一表内核对 77 项，数值在容差内，正负号和区间判断均一致。这 77 项包含养分页已能核对的 5 项全场收支和 9 项土壤残差，未重复计数。一份存档中购入肥料的干物率为零，磷、钾全场收支及氮土壤残差共 3 项不作判断。

## v0.4.19 · 2026-12-16

- FarmDESIGN「养分与土壤试算」新增土壤氮、磷、钾收支残差（SoilLosses）。按全场和每公顷分别列出大气沉降、直接还土、粪肥与购肥、作物吸收和侵蚀等分项，单列排泄、储存和施用等环节的氮损失。
- 六份 4.21.7.0 存档中，五份的 30 项年度及每公顷残差均符合容差；10 项启用的土壤限值中，9 项可核对，数值与区间判定均一致。另一份有购入量为正、干物率为零的肥料，保留可核算的分项，不给出残差或相应限值判断。
- 仅覆盖粪肥全部还田等已核条件下的种养结合农场。残差是模型账面盈亏，不是实测流失量；单项限值不代表整场优化可行。

## v0.4.18 · 2026-12-16

- FarmDESIGN「年度饲料核算」新增粪肥干物质核算。按粪肥类型和全场分别列出排泄物、垫料和处理前分配给还田的干物质量。饲喂前损耗与直接垫料按同一去向分配，不按畜群排泄物占比分摊。
- 六份 4.21.7.0 存档中，15 个粪肥类型及 6 个全场合计各核对 3 项，63 项均符合数值容差，其中 50 项非零。
- 仅适用于畜群全年在场、垫料归入一种粪肥且粪肥全部用于还田等已核情形。处理前分配量未扣除储存损失，不能用作田间实际施用量。

## v0.4.17 · 2026-12-16

- FarmDESIGN「养分与土壤试算」新增全场氮、磷、钾年度收支。每种元素分列全场年量、每公顷年量、输出占输入比例，可展开查看各自的来源和去向。限有作物及畜产品记录的种养结合农场，畜群全年在场、畜粪留场，家庭消费的氮、磷、钾不回收。
- 六份 4.21.7.0 存档中 147 项可计算值均符合容差。一个案例的购入肥料质量为正、干物率为零，15 项无法核定，保留其余 12 项输出侧结果。
- 单独核对项目的养分差额限值，7 项中 5 项的数值和区间判断与原版一致，另 2 项不作判断。六份存档共启用 80 项限制，项目决策页仍可核对 63 项，本页另核对 5 项，合计 68 项。余下 10 项土壤损失和 2 项差额未核定。不用于整场优化或可行性判断。

## v0.4.16 · 2026-12-16

- FarmDESIGN 的「土地约束试算」新增「项目决策与约束（可选）」。可同时试改多项变量，或复制选中组合的面积。修改仅用于本次试算，输入副本与核对记录可分别下载。
- 土地限制直接核对。按需确认年度用工、收支、分期采食与饲料结构、能量与蛋白的条件后，同一张表显示各项数值、上下限和余量。修改变量会清空旧结果；撤回某一项的条件，只撤销相关结果。
- 六份 4.21.7.0 存档共启用 80 项限制，网页端可核对其中 63 项，数值、正负号和区间判断一致。另 10 项土壤损失和 7 项养分平衡未接入。仅作目标的指标保留原方向和权重。未接入整场优化、方案排名或可行性判定。

## v0.4.15 · 2026-12-16

- 「年度饲料核算」新增畜群活动与粪肥分配。按畜群头数、活重、采食系数和全年活动时数，计算放牧地、场院和圈舍各占全场的比例；逐类列出粪肥在所在场所和全场的占比。
- 六份 4.21.7.0 原程序同输入存档中，6 个年度分配权重、18 个场所占比和 15 个粪肥类型占比均在容差内，共 39 项次，其中 30 项原值非零。
- 仅核算全年留在场内、粪肥全部用于还田且符合已核对分配方式的项目。年度分配权重不是天数或重量。未计算粪肥产量、储存损失或田块施用量，未改动整场优化器。

## v0.4.14 · 2026-12-16

- 「养分与土壤」新增畜产品、饲料与粪尿分项。饲喂、家庭自用、外购需求、外供余量分开核算；进入畜群的饲料与粪尿中的干物质、有机质、碳、氮、磷、钾按全场和每公顷并排列示。
- 六份 4.21.7.0 原程序同输入存档，六类流向各六个成分、两种面积口径，共 432 项次均符合容差，312 项原值非零。另核对 340 条作物饲料分期消化率。返饲奶只支持已核对的两种能量体系。
- 粪尿按添加垫料、储存和施用前计算。饲喂与自用共同争用短缺的同种畜产品时，不推断家庭供给份额。未改动全场养分平衡或优化器，原项目限制的核对范围仍为 63/80。

## v0.4.13 · 2026-12-16

- 「年度饲料核算」新增采食、饲料结构、能量、蛋白四项自给率。分别核算放牧期、非放牧期和全年，列出各项的自产供给与总供给。六份 4.21.7.0 存档中，60 个可计算的百分比与原版逐位一致；另 12 项总供给为零，不显示百分比。
- 「年度核算」新增全场经营利润的上下限核对。三份启用此项限制的存档，按原币和相同计价单位核对两项毛利、九项费用、畜牧明细与经营利润，57 项次均在容差内，三次区间判定均与原版一致。另三份只把利润设为优化目标，不判断区间。
- 六份存档原有的 80 个启用限制中，当前可核对 63 个：土地 24 个、常规用工 6 个、采食与结构 10 个、能量与蛋白 20 个、经营利润 3 个。核对范围不代表约束满足率。饲料自给率不计入约束数，整场优化器未改动。

## v0.4.12 · 2026-12-16

- 「年度饲料核算」新增放牧期和非放牧期的能量、蛋白供给、需要量及偏差。按项目确认饲料体系、单位和空白记录。六个 4.21.7.0 存档案例的 72 项次均在容差内；相应的 20 个已启用偏差限制逐一核对上下限和判定。
- 「养分与土壤」新增 13 个氮磷钾分项，按全场和每公顷列示沉降、固氮、侵蚀、作物吸收以及直接还土。六例共 156 项次符合容差。净沉降氮、净共生固氮与土壤页重合，不重复相加；还土仅列磷、钾。
- 已支持的原项目限制包括土地 24 项、常规用工 6 项、采食与结构 10 项、能量与蛋白 20 项，合计覆盖六例 80 个启用项中的 60 个。这是对当前输入的核对范围，不是说 60 项都满足约束。未补齐的土壤损失、养分余额和经济限制不报为通过。整场优化器未改动。

## v0.4.11 · 2026-12-15

- 新增「分期饲料试算」：放牧期和非放牧期分别列采食与饲料结构的供给、需要量及偏差。六例 72 项对照均在容差内；其中 10 项启用原约束的数值和判定另作复核。
- 年度畜群与用工结果新增原项目常规工时上下限核对，六个课程案例均与原版一致。土地、用工和部分饲料约束仍只在各自界面核对，不改变整场优化。
- 「养分与土壤」新增全场农药购入台账。分开核算千克产品、升产品、有效成分和明确单位的费用，不按购入倒推田块施用。六例对照中 38 项非零和 11 项确认零值逐位一致；一项未确认币种的费用不出数。

## v0.4.10 · 2026-12-15

- 「年度核算」新增畜产品流向。按确认后的年度畜群头数核算可上市鲜重、两期饲喂分配、家庭分配与调入调出。
- 六例 26 条畜产品记录的 130 项次与原版 4.21.7.0 逐位一致。奶和肉的正产量只在已支持条件下核算；不把家庭分配当作实际摄入或销售额。
- 「土地约束试算」新增变动总面积或跨轮作的试探，不限定为同一轮作内固定面积。只核原项目土地约束，不对目标排序，不视为整场可行。
- 不改原版全场优化或既有年度专题。详见[畜产品核算范围](docs/FARMDESIGN_ANNUAL_ANIMAL_PRODUCTS.md)。

## v0.4.9 · 2026-12-15

- 年度核算新增「畜群与用工」，按原版单层后备畜关系重算头数，列总活重、牲畜单位、常规与临时用工及家庭工时余缺。
- 六个已有 4.21.7.0 案例对照 108 项次，均逐位相同（含用工 96、活重和牲畜单位 12），与已有核算统计分开列示。负差额按原版保留，不能解释为负实际劳动。
- 此分项不接入原版整场优化，不估算营养、饲料摄入或利润。详见[单位和适用范围](docs/FARMDESIGN_ANNUAL_HERD_LABOUR.md)。

## v0.4.8 · 2026-12-15

- FarmDESIGN「养分与土壤」新增作物垫料与饲喂前损耗。列干物质的两条来源，以及合计干物质、有机质、碳、氮、磷、钾的全场年量和公顷年量。
- 此分项与 4.21.7.0 六个已归档课程案例核对 72 项次，均在预设容差内。网站不发布课程输入或逐案例输出。
- 四条作物产品流向（调入、调出、饲喂、家庭分配）另行核算，六例的 288 项次均通过原版数值对照。不推算成交或营养摄入。
- 核算页新增原项目土地约束检查，核对全场或轮作组面积，以及作物组在轮作内的占地比例。六个已归档课程案例的 24 项原版约束输入值对照通过。未核定的目标和约束继续列明，不改变优化器。
- 此分项不等于牲畜排泄、粪肥还田或全场养分收支，不接入面积搜索或原版整场优化。

## v0.4.7 · 2026-12-15

- FarmDESIGN 新增[案例与来源](docs/FARMDESIGN_BROWSER_RELEASE.md#案例与来源)：两个 4.21.5.0 公开作者案例可载入和下载 JSON；六个 4.21.7.0 课程案例列目录，不随网站提供输入或输出。
- 用户可在浏览器里先预览自备 JSON，再确认载入。查看、下载原例或取消预览不会覆盖当前项目。
- 现有核算、面积搜索、Windows 便携版、FarmSTEPS、Route B 和站内数据保持不变。

## v0.4.6 · 2026-12-15

- FarmDESIGN 新增独立的[养分与土壤试算](docs/FARMDESIGN_NUTRIENT_PILOT.md)：按购入记录核算养分输入，分别显示土壤有机质、共生固氮和氮沉降。输入须符合 4.21.7.0 结构并核对单位。
- 可载入虚构示例或本地 JSON。购入不作田间施用，氮沉降不重复加总，不报全场总排放；缺项不补零。
- 原浏览器基础核算、年度劳动与收支、专项、面积搜索、Windows 本地入口、FarmSTEPS 与 Route B 保持原有口径。

## v0.4.5 · 2026-12-15

- FarmDESIGN 网页新增「年度核算」：对明确核对的单农场、单户、单成员年度输入，计算九项工时、经营利润和家庭自由预算。
- 金额须确认原币、账目覆盖和每条肥料／农药的量价单位。缺项保留为不可用。结果可在浏览器内导出，不进入现有面积搜索，不代表原版全模型或优化器。
- 用虚构输入及手算值检查网页、离线运行和导出；不随站点发布受限课程输入或逐项原程序输出。见 [年度核算试验](docs/FARMDESIGN_ANNUAL_STRUCTURE.md)。

## v0.4.4 · 2026-12-15

- FarmDESIGN 网页新增独立基础核算、同一轮作内的面积搜索、方案比较、浏览器保存和导出，不执行原版 Windows 程序。
- 加入家庭收支、作物发酵、温室气体分项、土壤和饲料的研究口径；不替代原版全场指标或优化。
- 公开 4.21.7.0 六例的聚合对照说明，区分本站基础核算和未发布的额外面积、频次核验。案例文件、原版输入及逐项输出不随本次发布。
- 原 Windows 本地入口、FarmSTEPS、地图、既有资料和浏览器存档保留。见 [网页试算说明](docs/FARMDESIGN_BROWSER_RELEASE.md)。

## v0.4.3 · 2026-12-15

- 模型页增加原版/网页版本、来源及验证范围，计算和案例不替换。
- 补注 Sentinel-2 实际成像时间，案例单景与区域拼图分开。
- 海南图谱与案例农场共用地图工具和用户主动载入的在线底图入口。绘图只由用户导出，未更改原地块。

## v0.4.2 · 2026-12-14

- 重建主站页头、工作区导航和首页互动图谱；长期占屏的侧栏改为按需打开的完整目录。
- 重排地图与证据、情景参数和结果的阅读顺序，保留原数据、算法及项目存档。
- 重新设计在线 B 路线实验室与完整离线包管理页面；保留独立 B 运行文件原字节。

## v0.4.1 · 2026-12-14

- 保留地图首页、地图图层和链接，按工作用途重排导航。
- 分开案例区、FarmSTEPS、FarmDESIGN 和案例村存档入口；案例资料推迟到使用时请求，不再重启独立模块。
- FarmSTEPS 兼容引擎升至 0.1.1：独立评价器检查固定活动的完整日程，产出和收获面积约束拒绝未支持的单位口径；旧版案例村快照复算一致时保留原编号。
- 案例区导入若本地保存失败则恢复原工作区；多户成员选择保存后刷新不丢失。
- 仍是研究预览；未迁移试验中的本机引擎、存档或调研资料。

## 0.4.0 · 2026-11-30 · 线上研究预览

- 新增 FarmSTEPS 浏览器规划工作台，比较作物轮作与固定果园、畜禽和水产活动在共享水量、劳动力约束下的安排。
- 新增案例村观测与规划页面，用示例项目演示供水配额变化、方案比较、决策快照与执行反馈。
- FarmDESIGN 线上支持案例输入编辑和 JSON 项目导出，原版核算和优化通过 Windows 本地引擎运行。

## 0.3.26 · 2026-10-29 · Original directory portability and consistent saves

- Follow the original program's selected input and output folders when pulling inputs, listing/downloading files and exporting a session.
- Preserve versioned portable copies of selected external directories. Reopen with the same paths in place; use the copied data after relocation.
- Compare the author's writer connection with the independent Jet reader before returning a snapshot, preventing stale inputs immediately after an edit.
- Add browser path assistance for the original folder chooser and readable global-language directory/export messages.
- Handle Enter/Escape in native dialogs and stop browser polling after the original window closes; recognize saved sessions after a service restart, retain recoverable files and release closed-session resources.
- Verify original Save as and XML export/import through the real forms. Local release only; author equations and A/B scientific modules are unchanged.

## 0.3.25 · 2026-10-28 · Reliable original session startup

- Native session creation survives calculation redraws and navigation between sections. Save the completed session and reconnect the current view; prevent repeated launches while starting.
- Render saved-project inputs safely before metadata finishes loading, and keep generic captions distinct from context-specific labels.

## 0.3.24 · 2026-10-28 · Original FarmDESIGN interfaces

- Reuse the author's actual 4.21.5 forms in the browser and in a separate desktop window, sharing isolated original databases.
- Preserve native optimization parameters, original identifiers, chart references, notes and photo references. Add recoverable sessions and automatic backup before pulling inputs.
- Replace encoded module and food-group strings with labelled controls; expose time-period values and verified fractional units.
- Follow the global display-language preference in the original forms without translating input values or changing scientific assemblies.
- Add original reports, databases and manual downloads. Local release only; original photo files absent from the author archive are not recreated.

## 0.3.23 · 2026-10-27 · Local scenario studies

- Batch independent-quarter scenarios with frozen inputs, serial original search workers, pause/resume checkpoints, integrity-checked JSON import/export and unit-labelled CSV.
- Saved-plan context checks suppress invalid subtraction; scenario/search differences are visible. Plan labels and notes remain separate from historical snapshots.
- Six feedback metrics, strict scope/date/source validation, revision history and reversible archival; failed feedback saves roll back.
- Working scope, scenario settings and selected plot survive reopening and project exports. N/P remains off on restore.
- All new controls follow the global Chinese / English / bilingual setting and join the offline shell. A/B and original FarmDESIGN accounting engines are unchanged.
- Local release only. No field calibration, cross-quarter state transfer or approved regional-model claim.

# 0.3.22 · local minimal reviewed A + dated B candidate

- Integrates A R1 input-race and finite-number guards without changing the reviewed model/NP scientific bytes
- Integrates B 0.1.6-dated-ui-r2 with explicit date confirmation, retained JSON drafts and BUILD17 source identity
- Keeps historical records, the original regional-map strategy and every c70 data/vendor blob; no new imagery/background feature
- Declared engine identity changes with the new application version; this is not runtime attestation, calibration, browser acceptance or a complete offline release

## 0.3.17 · 2026-10-06

- Added a complete published-site offline manifest with SHA-256 and byte counts, verified resumable downloads, retry and quota reporting.
- Offline fallback includes local raster byte ranges. External live sources remain explicitly online-only.
- Only the current site scope app-shell caches are replaced; full bundles, saved plans, notes and other websites are preserved.

# 0.3.16 — Constraint diagnostics and safe shell refresh (2026-10-06)

- Show every retained candidate-level constraint reason, with monthly boundary IDs, demand, capacity, shortfall and resource units
- Distinguish fewest failed constraints from smallest shortfall, and sampled-search failure from proof that the real decision problem is infeasible
- Give this UI repair its own release identity and cache; revalidate application shell assets while retaining existing map/raster request behavior
- Preserve model/data versions, NASA default, geometry and historical saved plans; all production assumptions remain uncalibrated
- Verify warm-cache upgrades, ordinary reload, saved-plan retention and offline use in the existing browser regression workflow

# 0.3.15 — Spatial rainfall input contract (2026-10-04)

- Added an opt-in CHIRPS 2025 native-grid rainfall sensitivity input with a frozen public source contract and explicit admission checks
- Preserved all maps, original FTW geometry, NASA default, candidate frontier and saved snapshots; land-cover/admin/temperature remain context only
- Reported 110 plot assignments to one independent rainfall cell without claiming plot-scale climate or calibrated coefficients
- Added independent raster-source, model, FrozenRun and desktop/mobile browser regressions

## 0.3.14 · 2026-10-03 — Metric evidence and frozen run records

- Explain the five existing screening metrics with units, selected-actor boundaries, independent three-month periods, exclusions and stable Paper evidence links. All remain synthetic, uncalibrated grade-D implementations; literature definitions and parameters are not adopted into calculation.
- Capture actual crop coefficients, original run inputs, declared engine-source hashes and complete output accounting once per search. Separate computational and explanatory SHA256 digests; keep legacy input markers and ranking views unchanged.
- Selected snapshots retain only their selected output and baseline with compact provenance. Historical snapshots receive no current-parameter backfill. Content digests are not signatures, runtime attestations or scientific validation.
- Load release metadata independently, distinguish pending/consistent/unavailable states, and update only an already-open version dialog. Missing build identity leaves an explicitly incomplete record without suppressing numerical results.

## v0.3.13 — Complete Pareto Results (2026-10-03)

- 完整保留已检验候选中的非支配集，36条限制仅用于图表和表格分页；完整计算导出包含全部候选。
- 排序偏好使用原可行集归一化范围即时重排，保留候选身份、原搜索输入及指纹；已保存快照不变。
- 完整搜索仅留在当前会话内存，项目包和本地方案库仍只保存已选方案；新增分页、跨页选择、快照、地图预览、导出及偏好回归测试。
- 科学核算、支配规则、候选生成、数据版本与地图不变，模型版本保持 screening-0.2.0。

## v0.3.12 — Continuous Hainan Imagery (2026-10-03)

- 本岛连续卫星图按五档缩放加载，14级起使用约9.5×10m显示格，保留质量透明区和跨日期接缝
- 114个细块、56个分级图经过完整产物与原源控制核验；来源日期、覆盖与限制可下载
- 本岛显示优先同源预处理图块，离岸继续使用原COG来源；农场模型参数和FTW几何不变

## v0.3.11 — Hainan Data Map (2026-10-03)

- Opens the provincial data map directly, with full-island/detail controls and explicit source versus display resolution.
- Displays continuous mainland classification and surface-elevation tiles locally; preserves cloud, source-zero and prediction-gap semantics.
- Retains accepted satellite pixels during slow or failed reads and retries missing work in place.
- Preserves the research routes, FTW geometries and farm model.

## v0.3.10 — Hainan Coverage Register (2026-10-03)

- Adds a browsable register of selected source grids, verified preview windows and named OSM objects, with sparse sample evidence kept distinct from whole-island coverage.
- Explains current raster blank areas and source read failures with a retry action.
- Adds the source Sansha OSM relation as a separately labeled partial community reference, including sea and preserving unresolved official-boundary status.
- Preserves the farm model, 110 original FTW geometries and scenario inputs.

# 0.3.9 · 2026-10-03

- Regional2025 imagery, source-class crops, terrain, rainfall and soil display with explicit resolution and coverage records
- Main-island18-unit OSM community reference, including Wuzhishan; Sansha geometry and official-current status remain unresolved
- Cancellable viewport COG renderer with correct UTM/WGS84/WebMercator sampling, clear no-data handling and source-only model boundary

# 更新日志

## v0.3.8 — 海南主岛覆被面积探索性汇总 · 2026-10-01

- 下载第二幅 ESA WorldCover 2021 v200 原始瓦片，使用两幅 10 m 分类 COG 计算海南主岛的探索性类别面积；处理脚本和源文件哈希可追溯。
- 主岛掩膜由产品的 100 m 概览推得，100 m 与 200 m 采样的掩膜面积相差约 0.16%；地图侧栏用双语条形图展示类别比例与面积。
- 图表明确区分分类覆被、官方耕地统计与现势市县面积；本地精度验证和区域模型就绪状态不变。

## v0.3.7 — 海南统计单元审计与研究页易读性 · 2026-10-01

- 核读 2023 年海南行政及农业统计表，指出 18 个历史边界面含琼山市却缺五指山市，不能与 18 个农业统计行直接连接。
- 图谱旁加入统计单元核对卡片及来源文档，研究数据审计同步修正县域资料状态。
- 放大研究页文字、图谱及交互控件，优化桌面与手机布局；保留中英及双语显示。

## v0.3.6 — 图层切换状态修复 · 2026-10-01

- 切换海南土地覆被、pH 和 SOC 图层时先隐藏旧图，明确显示加载状态；只有新图像完成加载才显示对应图层，避免图例与地图短暂错配。加载失败时显示错误并允许重试。
- 浏览器回归增加图像加载完成检查。

## v0.3.5 — 海南空间证据图谱 · 2026-10-01

- 路线二加入可切换的真实空间图层：ESA WorldCover 2021 土地覆被预览及 ISRIC SoilGrids 0–5 cm pH、SOC 模型预测；地图点击可读取所选土壤图层的预测像元。
- 新增 11 类土地覆被图例、pH 色标、比例尺、透明度、来源与年份说明，以及中英双语布局。
- 2017 年 geoBoundaries 县级几何仅作默认关闭的历史定位参考；与现势市县统计单元保持隔离。
- 处理脚本、衍生文件元数据与来源审计入库。农场模型参数和区域研究就绪状态均未因地图接入而变更。
- 修复点击地图空白区域被语言状态误判、导致整页重渲染的问题。

## v0.3.4 — 路线二可检验研究协议 · 2026-09-30

- 路线二新增三个可证伪的问题：区域分型是否有用、分区措施是否改变选择、适应性调整是否值得成本。
- 形成独立的研究协议、平台架构、方法证据笔记与术语表，明确主体权限、两层模型、样本上推条件、旱季水情景与资料不足时的降级规则。
- 核对海南年鉴的市县农业表目录，未把目录当作已提取的县域数据。
- 研究页提供协议与证据入口；保留 Dong 等（2026）全岛氮磷研究的独立证据身份。模型版本及区域数据就绪状态不变。

## v0.3.3 — 海南氮磷边界文献证据 · 2026-09-30

- 研究路线页加入 Dong 等（2026）全岛氮磷边界、2030 情景结果与原文位置，区分论文模型输出和本平台资料。
- 数据审计记录该论文已核读，但补充材料、参数、县域与农场资料未接入；模型和阶段就绪状态保持不变。
- 记录原文情景标注、磷输出合计及氮投入系统边界的待复核问题；新增双语文案。

## v0.3.2 — 海南路线二讨论方案 · 2026-09-30

- 路线二明确研究问题，并把 Topic 6 的识别差异、建模和多目标适应性设计目标迁移至海南尺度。
- 研究页加入旱季水约束示例和农户、农场、村落、海南四级平台设计；全部标为待讨论、未实施。
- 数据关口补充典型经营系统与区域分型连接的选样、权重和权限缺口；农场模型及区域数值结果不变。
- 更新中英文与双语文案，保留两个路线、数据审计和来源状态。

## v0.3.1 — 中英文显示 · 2026-09-30

- 顶栏新增中文、English、中英双语三种显示模式，切换后立即生效，刷新后保留选择。
- 九个页面及地图、图表、弹窗、动态提示均使用随网站打包的英文文案；不依赖在线翻译服务。
- 语言偏好使用独立的浏览器存储键，不写入项目备份；模型、默认数据和区域审计版本不变。
- 中英双语在内容区并列展示，移动端使用紧凑切换按钮；离线缓存包含翻译文件。

## v0.3.0 — Research Routes · 2026-09-30

- 新增“研究路线”首页，并列保留 proposal 农场系统主线与海南全域备选方案；后者标明待导师组确认。
- 加入海南省统计局公布的 2025 年省级粮食播种面积、粮食、蔬菜和水果产量，仅作全省背景展示。
- 建立农场与全域两套数据审计清单，写明来源状态、时空粒度、用途和缺口，并可导出 CSV。
- 三阶段数据就绪关口只接受已接入并核验的证据；禁止把确认有数据源误说成完成区域模型。
- 应用升至 0.3.0；农场模型 `screening-0.2.0` 和默认数据 `evidence-2025-r1+assumptions-r2` 未变。区域审计独立标为 `hainan-audit-2026-09-30-r1`；浏览器本地工作区沿用 v2，不覆盖已有方案。

## v0.2.0 — Spatial Evidence · 2026-09-30

研究预览版本；不是生产系统或经验证的数字孪生。

### 空间与可视化
- 移除默认数据中任意生成的36个几何图斑。以FTW/PRUE 2025公开预测几何建立证据底座。
- 在已下载1170个单元中，统一保留有效Polygon、WGS84椭球面积≥0.1ha、完全位于本地影像中、与OSM农业斑块的UTM投影面积重叠≥90%的全部单元。结果110个、70.7836409ha；保留源顶点、孔洞，不平滑、挪动、切分或追求规则外观。
- 默认地图使用2025-03-22 Sentinel-2 L2A 10m历史RGB快照。本地Leaflet 1.9.4支持平滑缩放、移动、源图对照、透明度、定位、全屏和辅助源图层。
- 重构研究工作台的导航、地图、对象检查器、证据页和移动端；真实缺失字段与建模假设分开。
- 保留原有核算、规划、反馈、资源编辑、导入导出功能。

### 科学边界与核算
- FTW单元为公开遥感预测，不是实测田界、确权地籍或土地经营权。筛选是演示规则，不是独立精度验证或代表性抽样。
- 全部110个单元的源质量字段为缺失，不填造置信度；真实作物、经营主体、土壤氮和坡度保留未知。
- 13个“假设主体”、3个“假设协作组”仅用于模拟资源边界；不是13个真实农户或3个真实村落。
- 修复跨主体粪肥转移：逐户氮输入/输出计入其跨界转入/转出，整体边界不重复计算内部转移。
- 禁止未计投资就将年生地块转为新建鱼塘/果园。拒绝不存在/重复的主体ID、非有限计算值。
- 数据来源、SHA-256、面积、完整性、相互重叠及影像覆盖形成可导出的质控报告。

### 版本与兼容
- 应用0.2.0、模型screening-0.2.0、数据evidence-2025-r1+assumptions-r2分开显示并在方案/项目导出中记录。
- 新本地工作区键为`farmsystem-workspace-v2`。旧v1数据不覆盖，可从版本面板导出。
- 导入旧项目仍保留旧图斑“虚拟”身份，不能将其自动认作FTW几何。
- 更新同源离线缓存版本，不缓存或批量预取OSM在线瓦片。

## v0.1.0 — 初始研究原型 · 2026-09-29

公开OSM背景、NASA POWER 2025月度气象、MODIS浏览影像及虚拟经营系统；提供多尺度资源核算、离散候选搜索、方案快照、反馈和本地数据工具。
该版本的36个虚拟地块不代表真实农业地块，已由v0.2.0默认数据替换，但Git历史保留。
