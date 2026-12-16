# 全场氮磷钾收支 / Whole-farm N, P and K balances

[打开养分试算 / Open the nutrient pilot](../farmdesign-nutrients/index.html)

## 计算范围 / Accounting scope

按一个农场、一个完整年度计算氮、磷、钾进出量。单位为 kg 元素/年和 kg 元素/ha/年，磷、钾不按氧化物折算。仅适用于有作物产品、畜群和畜产品记录的种养结合农场，不适用于纯种植农场。畜群全年在场，畜粪留场。家庭消费的氮、磷、钾全部离场，碳不在本项核算范围内。家庭回收、粪肥外运、场外放牧、燃料输出或库存增减不适用。试算要求使用 4.21.7.0 格式的 24 张年表、单一家庭和一条成员记录，并按页面逐项核对台账、去向、面积与单位。

Account for one complete farm-year, using kg of element/year and kg of element/ha/year, not oxide equivalents. Only mixed farms with crop, livestock and animal-product records are eligible; crop-only farms are outside scope. Livestock and their manure stay on the farm. Household food N, P and K leave after use. This check does not account for carbon. Household recycling, manure exports, off-site grazing, fuel exports and inventory changes are outside scope. The pilot requires the 24 annual tables in 4.21.7.0 format, one household and one household-member record. Confirm ledgers, transfers, area and units for this calculation.

## 进出量和差额 / Transfers and balance

| 项目 / Item | 算法 / Calculation |
| --- | --- |
| 输入 / Inputs | 作物产品调入 + 家庭外购畜产品 + 肥料购入 + 沉降；氮另加共生和非共生固氮。 / Crop product imports + household animal-product purchases + fertilizer purchases + deposition. Nitrogen also includes symbiotic and non-symbiotic fixation. |
| 家庭消费后外排 / Outflow after household use | 家庭食用的作物产品 + 自产畜产品 + 外购畜产品。 / Crop products, own animal products and purchased animal products used by the household. |
| 输出 / Outputs | 可外供作物产品 + 可外供畜产品 + 家庭消费后外排。 / Crop and animal product surpluses plus outflow after household use. |
| 养分收支差额 / Balance | 输入 − 输出。差额可为负；公顷值除以核准的全场面积。 / Inputs minus outputs. The balance can be negative; rates use the confirmed farm area. |
| 输出占输入比例 / Output as a share of input | 输出 ÷ 输入 × 100%；可超过 100%。输入为零时不计算比例。 / Outputs divided by inputs, as a percentage; it may exceed 100%. No ratio when inputs are zero. |

肥料按年度购入量、干物率和干基含量计算，不用田块施入量替代。氮沉降和共生固氮采用扣除对应 N₂O–N 后的值。产品逐项计算调入与外供余量；场内饲喂、自用、返饲、粪肥还田不另作外供。家庭外购畜产品先进入农场，再随家庭外排离场。收支差额不表示土壤侵蚀、淋失或排放。养分总量不用于优化排序。

Annual fertilizer purchases use product mass, dry matter content and elemental concentrations on a dry basis, not field application rates. Deposition and symbiotic fixation use N remaining after their respective N₂O–N losses. Product deficits and surpluses are computed individually. Feed, home allocations and manure returned within the farm are not additional exports. Food purchased from outside is an input, and its nutrients also leave after household use. The balance does not measure erosion, leaching or emissions. The pilot does not rank farm plans.

## 限值与数据缺口 / Saved limits and missing data

仅当使用者确认单位为 kg 元素/ha/年时，核对项目启用的 `sNPK:NutrientFlow.Balance` 上下限。上下限均包含边界值。原版六个案例中，这些限值对应的 7 个基准值均与每公顷差额逐项相等；单独的限值字段不带单位。未核定的差额不判定是否越限。这里不判断整个方案是否可行。

The optional check compares the per-hectare balance against enabled lower and upper bounds, endpoints included. Confirm the basis before use: the saved bound field carries no unit, although all seven related reference values across six archived cases match the per-hectare balances. Unresolved balances receive no verdict. A range check is not a test of whole-plan feasibility.

购入肥料为正而干物率填零，或缺少购入台账时，不核定输入、差额及比例。畜产品不足且返饲和家用同时争用时，不替两种用途指定分配顺序。饲喂台账推得的排泄养分为负时，不核定相应元素的差额和比例。本次未验证家庭对氮、磷、钾的留存、呼吸或还田，也未验证粪肥外运和作物焚烧。

A missing purchase ledger or a positive fertilizer purchase recorded with zero dry matter withholds inputs, balances and ratios. No priority is assumed when animal products are insufficient for simultaneous feed and household claims. Negative implied excretion withholds the affected balance and ratio. Nonzero household retention, respiration or return of N, P or K, manure exports and crop burning are not validated.

## 原版案例核对 / Archived-case comparison

六组 4.21.7.0 原版输入与结果中，分别核对 4 项流量 × 3 种元素 × 2 个尺度和 3 个比例。一个案例因正购入肥料的干物率为零，保留 12 个输出相关数值，另 15 项不报数。合计 147 项可计算值中，135 项非零，全部符合绝对容差 1e−8 + 参照值绝对值 × 1e−12，最大绝对差 3.64e−12。7 项限值有 5 项可比，其余 2 项对应未核定的差额，未作判断。

Six original 4.21.7.0 cases were checked for four flows, three elements and two area bases, plus three percentages per case. One case retained 12 output-side figures and withheld 15 due to positive purchases with zero dry matter. All 147 available figures (135 nonzero) agreed within 1e−8 + 1e−12 × |reference|, with a maximum absolute difference of 3.64e−12. Five of seven saved limits could be compared; two had no supported balance. Repeated percentages in the original per-hectare table are counted only once.

[作物产品流向 / Crop flows](FARMDESIGN_NUTRIENT_PILOT.md) · [畜产品与饲料 / Animal products and feed](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md) · [沉降与固氮 / Deposition and fixation](FARMDESIGN_DIRECT_NPK_COMPONENTS.md) · [FarmDESIGN whole-farm framework, Groot et al. (2012)](https://doi.org/10.1016/j.agsy.2012.03.012)
