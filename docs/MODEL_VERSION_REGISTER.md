# 模型版本、来源与验证 / Model versions, sources and validation

FarmSystemDesign 是农业系统模型试验网站，不是已校准的 F-AMS。版本记录分别标识：作者的软件包、论文和案例所用输入、本站网页实现。三者不能用同一个版本号。

| 对象 | 版本和取得来源 | 已实现和验证 | 未完成 |
|---|---|---|---|
| **FarmDESIGN 原版** | **4.21.5.0**，Ditzler 等 (2019) 的 [Mendeley Data v1](https://data.mendeley.com/datasets/n3sk27ggwf/1)，归档许可 CC BY 4.0；[原版论文](https://doi.org/10.1016/j.agsy.2019.02.008) | [Windows 便携版](https://github.com/1337816143/FarmSystemDesign/releases/tag/v0.3.26)调用作者原 EXE/程序集。越南两个作者案例（79、80）在原界面与本机适配引擎对照，覆盖 20 组输出；也检查原 XML、优化器和输入回写。 | GitHub Pages 不执行 Windows 原版；不是论文每一项结果或海南现实效果都已复现；更新版须分别验收。 |
| **FarmDESIGN 养分与土壤试算** | 独立网页购入、土壤、氮及畜产品流向引擎均为 **0.1.0**；4.21.7.0 为输入结构参考。 | [试算口径](FARMDESIGN_NUTRIENT_PILOT.md)：肥料与农药购入、土壤有机质、作物产品、垫料及饲料损耗。[氮磷钾 13 个分项](FARMDESIGN_DIRECT_NPK_COMPONENTS.md)全场及单位面积共 156 项次符合容差。[畜产品、饲料与粪尿](FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md)六例 432 项次符合容差，粪尿量按添加垫料前核算。 | 上述分项不推算田块施用或全场排放，不加入优化。 |
| **FarmDESIGN 全场氮磷钾收支** | 独立网页 **0.1.0**，原版参照 **4.21.7.0**。 | [年度收支](FARMDESIGN_FARM_GATE_NPK.md)：六份存档 147 项可计算结果符合容差，另 15 项因肥料干物率填零未核定。7 项收支限值另可核对 5 项。 | 仅限有作物及畜产品记录的种养结合农场，不支持粪肥外运、畜群场外活动和家庭氮磷钾回收。未并入试改决策或优化。 |
| **FarmDESIGN 年度饲料核算** | 独立网页采食与饲料结构、能量与蛋白、饲料自给率均为 **0.1.0**；原版参照 **4.21.7.0**。 | 分放牧期、非放牧期核算[采食与结构](FARMDESIGN_ANNUAL_FEED_INTAKE.md)和[能量与蛋白](FARMDESIGN_ANNUAL_FEED_ENERGY.md)。各 72 项次符合预设容差，另核对其中 10 和 20 个启用的偏差限制。[饲料自给率](FARMDESIGN_ANNUAL_FEED_SELF_SUPPLY.md)四个指标在六份输入中有 60 个可比百分比，均逐位一致；12 项分母为零。 | 未支持全部饲养制度及原版整场优化，不能作为实测采食或配方建议。 |
| **FarmDESIGN 畜群活动与粪肥分配** | 独立网页分配算法 **annual-manure-sites-v1**；原版参照 **4.21.7.0**。 | [年度分配](FARMDESIGN_ANNUAL_MANURE_SITES.md)：六份存档的年度分配权重、三个场所占比和各类粪肥占比共 39 项次符合容差。 | 限全年在场、全部还田等已核对条件；不计算粪肥重量、储存损失、田块施用量或优化。 |
| **FarmDESIGN 年度专项** | 独立网页 **0.2.0**；4.21.7.0 为输入结构参考。 | 单农场、单户、单成员年度劳动和限定收支。[输入、单位和方法](FARMDESIGN_ANNUAL_STRUCTURE.md)。[经营利润](FARMDESIGN_OPERATING_PROFIT_LIMIT.md)按原项目的全场年度上下限核对，三份启用该限制的存档中 57 个金额项次均在容差内。 | 只核对有明确币种和一致量价单位的受支持收支，不等于完整经济模块或原版优化。 |
| **FarmDESIGN 项目决策与约束** | 网页试算 **v1**；参照 **4.21.7.0**。 | [按原项目范围试改变量](FARMDESIGN_SAVED_DECISIONS.md)，汇总土地、用工、经营利润和两类饲料限制。六份存档中 63/80 项已启用限制可核对，数值、符号与区间判断一致。 | 本页尚未接入土壤损失和养分平衡 17 项；在养分页可另核对其中 5 项，两页共覆盖 68/80 项。未验证原版种群、迭代或最优解。 |
| **FarmDESIGN 网页** | 独立浏览器 **0.1.2-preview**；本轮原程序对照 **4.21.7.0**。公开示例仍用作者 2019 年案例 79、80。 | 网页可编辑输入、部分核算、同一轮作内面积搜索、比较和导出。六例基础核算共 115 个可比项次，均在容差内。[核验范围与聚合结果](FARMDESIGN_BROWSER_RELEASE.md) | 未实现全部核算及原版优化；不调用原版，不含课程文件。原项目中的面积与轮作内作物组占比、常规用工、经营利润和部分饲料限制仅核对当前输入或试算副本，不作整场可行性判定。 |
| **FarmSTEPS 作者软件** | [WUR GitLab](https://git.wur.nl/jeroen.groot/farmsteps.package)，已核原包标识 `221d777ca84c565613ddb7643f9fd0211e7f2914`，手册和发行说明 **1.0.3（2023-05-24）**；[2026 论文](https://doi.org/10.1007/s13593-026-01097-8) | 已记录原包结构、参数和运行方法；有本地原版启动入口。论文的作物和系数、软件包里的数据库及时间窗口分开核对。 | 2023 原包不是论文最终运行输入。未把本站项目自动转成原 MDB、未独立复现论文的 213,679 个可行计划与 128 个非支配计划。未找到可公开重发原始软件的许可，因此不打包发布其二进制、数据库或手册。 |
| **FarmSTEPS 网页** | `farmsteps-compatible-0.1.1`，按 2026 论文规则独立编写 | 浏览器可运行：编辑地块与活动、设置规则及逐期约束，搜索候选、查看结果、导出 JSON/CSV；教学例采用论文公开系数。果园、禽畜和鱼塘现为固定活动扩展示例。 | 与原版全部算法和完整原案例尚未逐项对齐；不是新增活动的动态生物模型。 |
| **ROTAT / ROTAT+** | [ROTAT 论文](https://doi.org/10.1016/S1161-0301(02)00047-3)；FarmSTEPS 论文说明 ROTAT+ 用于地块作序及输入记录。 | 本站把它列作**地块可行作序生成和对照来源**；可先对照相同日历、前后茬、重复间隔和频率下的候选集合。 | 未作为第三个整场模型接入。先取得特定版软件的授权及案例基准，再决定接原版导出的候选还是实现公开规则；同名工具的不同版本不默认等价。 |

## 取用与校验 / Downloads and checksums

- FarmDESIGN 4.21.5.0：在 [Mendeley Data v1](https://data.mendeley.com/datasets/n3sk27ggwf/1) 下载作者软件与案例。本站接入参考档 ZIP 的 SHA-256 为 `eb1df6b8c72c109c97891d58be811d22f8fd74cba5257e8c1dd57b4adc69c391`。需要本站现成 Windows 入口，使用上述便携版而非下载网页壳。
- FarmSTEPS：原作者入口是上表 WUR GitLab。核验的原 ZIP SHA-256 为 `b96dcd1b6823910259722861f2326ea00627beed5783a5bad3e393d310da7751`；论文和公开事实表可直接阅读，不作为原包下载替代。
- 更多证据：[FarmDESIGN 原版验收](FARMDESIGN_ORIGINAL_INTERFACE.md) · [FarmSTEPS 网页工作台](FARMSTEPS.md) · [FarmSTEPS 论文与原包对照](research/FarmSTEPS-integration-and-activities.md) · [论文事实表](research/farmsteps-published-case-facts.json)。

## 一体化目前做到哪 / What is integrated today

1. 网站已共享导航、语言和部分证据与导出方式。独立情景规划使用本站核算；它并不调用 FarmDESIGN 原版或把两个模型串成统一优化器。
2. 案例村模块可导入符合一年、月初开始等特定条件的 FarmSTEPS JSON，再做合成条件下的适应演示。不支持所有 FarmSTEPS 项目，暂未实现区域地图直接生成统一农场情景，也未接进 FarmDESIGN 的原版预算、资源账和优化结果。
3. 下一步先固定共同输入输出：地块身份与面积、作物与活动、日期和年份、资源及单位、证据标签、引擎与限制版本。具体顺序是区域候选→地块序列→整场配置及核算→季中调整。把 ROTAT/ROTAT+ 放在**地块作序**，让 FarmSTEPS 负责跨地块跨期组合，FarmDESIGN 负责整场年度核账或对照；将选择和评价留给经营者。用作者原例、合成接口测试及适用的田野案例分别验收。
