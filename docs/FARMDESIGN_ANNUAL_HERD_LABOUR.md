# FarmDESIGN 年度畜群与用工 / Annual herds and labour

打开 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/#farmdesign) 的「年度核算」，在现有年度试算下方选择「年度畜群与用工」。导入有权使用的 4.21.7.0 结构项目：NativeTables v1、完整 24 张表（含空表）、网络指标设为 None。此项和基础核算、年度收支试算、面积搜索相互独立。网页计算不调用原版。

核算前确认同一农场和整年记录，并核对面积、工时、畜群活重、牲畜单位及替代率的计量单位。只支持一个农场、一个家庭、一个成员、一个模型年、无农外工时，且不使用分时用工。家庭临时工时为 null 时，需单独确认空值代表零；缺字段或其他空值不按零处理。导入文件中的声明不会替用户确认。修改输入、重新导入或切换农场后，原声明和结果失效。

| 项目 | 计算 |
|---|---|
| 后备畜群头数 | 来源畜群头数乘以替代率，取最近整数；保留原记录供对照，不回写。只支持单层关系和非半头边界；一个来源可以对应多个独立后备畜群，不允许一个后备畜群有多个来源。 |
| 活重和牲畜单位 | 用模型头数乘以每头活重或牲畜单位后加总，分别以 kg 和 LU 展示。 |
| 常规、临时用工 | 按作物面积和模型畜群头数加权，并列出固定、雇工、家庭可用工时和家庭工时余缺。农场及畜群固定工时计入常规用工。 |
| 家庭年度工时 | 家庭农场用工为常规及临时的「需求 − 雇工」之和；剩余工时为可用工时减去该差额及农外工时。保留正负值。例如雇工超过需求后出现的负差额不代表实际劳动时长为负，也不代表家庭闲暇增加。 |

结果与确认内容不上传、不自动保存；可手动下载，下载含指标、各畜群编号及头数、声明和输入摘要，不含源表。课程输入与原版逐案例结果不随网站提供。

计算口径参照 FarmDESIGN 4.21.7 手册（2019-04-25）第 40–42 页（用工）、第 60–61 及 72–73 页（畜群与后备关系）。

## 同输入对照 / Same-input comparison

对已留存的六份 FarmDESIGN 4.21.7.0 年度原版运行，用相同输入比较网页的 18 项指标：常规及临时各六项、家庭总工时四项、畜群活重及牲畜单位各一项。108 项双精度值逐位一致；不是重新运行原程序，也不与先前基础核算或用工试算重叠相加。对照包含雇用临时工时超过需求的案例，不验证多成员、多时段、多级替代、半头取整、饲料供需、全年动物日数、利润或优化器。畜群头数不直接乘 365 作为全年动物日数。

Open **Annual accounting → Annual herds and labour** with a complete 24-table NativeTables v1 project declared as 4.21.7.0, network metrics off. Confirm one farm, one model year, all input units, and any blank household casual hours separately. One household member, no off-farm labour and no period-coded labour are supported. Replacement counts use a single-level, non-tie calculation without rewriting input numbers. A signed residual is not observed work, leisure or welfare. The export contains no input tables. Six previously captured native runs gave 108 bit-identical comparisons for 18 indicated measures. This does not establish broader native, economic or optimizer parity.
