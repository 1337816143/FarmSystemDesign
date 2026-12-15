# 全场农药购入台账 / Whole-farm pesticide ledger

在 [养分与土壤](https://1337816143.github.io/FarmSystemDesign/farmdesign-nutrients/) 打开「全场农药购入台账」。本页只处理声明为 FarmDESIGN 4.21.7.0 的 NativeTables v1 文件。用户确认一个农场、同一模型年，PST 完整、CPR 明确为空；若已登记逐作物施药记录，不使用本项。空 PST 须另行确认确无购入。文件留在浏览器，不运行原版。

1. 质量（千克/年）和体积（升/年）分别统计，不推算密度。逐项确认浓度是克/千克或克/升，再折算有效成分总量（千克/年）。不核定的项目保留缺项。
2. 只有独立核查的全场面积与台账吻合，才显示每公顷有效成分。购入有效成分不表示田间实际施用或作物剂量。
3. 费用仅在原币标签与输入相同、单价分母与购入单位相同、量价有效时计算。4.21.7 手册第 9.19 节把价格标为每公吨，但留存执行结果是数量直接乘原单价；因此不推定每公吨条目，也不自动换算或折汇。

六个已留存的原版同输入年度案例中，两例有正购入记录。比较 16 条逐项数量、16 条逐项有效成分及两组全场有效成分、每公顷有效成分和费用，共 38 项数值逐位一致。另有 11 个可比零值一致；一项费用缺原币，不比。该比较是在量价单位匹配的声明下复核算式；原案例并未提供每条质量或体积、计价单位的独立证明。此项不接入逐作物施用、全场成本汇总或优化。

The annual PST-only ledger separates kg from L, calculates active ingredient from a confirmed concentration, and withholds per-hectare intensity unless the independently checked area matches. CPR must be empty by explicit confirmation. Inputs stay local. Cost requires a confirmed source currency and matching amount/price units; tonne-based prices are withheld rather than guessed. Two of six retained native cases had nonempty PST records: 38 numeric comparisons for those cases and 11 observed zero comparisons elsewhere were bit-identical. One cost with unidentified currency was not compared. That confirms the covered arithmetic, not each archived product's original unit, crop-level pesticide use, or optimizer parity.
