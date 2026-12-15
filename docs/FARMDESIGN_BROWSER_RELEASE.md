# FarmDESIGN 独立网页试算 / Browser preview

网页入口：[FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/#farmdesign)。公开网站运行独立的浏览器实现 **0.1.2-preview**，不调用原作者的 EXE、DLL 或后台 API。**4.21.7.0** 是本轮原程序核验目标，不是网站引擎版本，也不是现有 Windows 便携包（后者仍为作者原版 4.21.5.0）。这里不是完成了同等功能的 FarmDESIGN，也不是 F-AMS。0.4.5 另加[独立年度核算 0.2.0](FARMDESIGN_ANNUAL_STRUCTURE.md)，只对明确符合结构与单位的自备年度输入开放，现有面积搜索不变。

## 能做什么

1. 使用公开的 2019 年越南案例 79、80，或导入相同结构的 JSON；可编辑 24 张参数表、核算已支持项目、比较和保存方案。本网页计算、导入及当前存档均在浏览器内。
2. 基础核算提供土地与面积、多样性、水、部分养分施入、劳动、作物产出与直接成本等指标。产值不作利润。面积优化仅在同一轮作内重新分配选择的面积，检查页面声明的约束；候选是本次样本内的非支配方案，不是原版优化器或全场可行性、最优性结论。
3. 专项核算按独立口径显示 2019 年越南研究的家庭收支、作物底物发酵、排放分项，以及明确启用后的土壤和饲料研究情景。这些结果不作为普通核算、原版约束或优化目标。缺值不按零。见 [家庭收支](FARMDESIGN_HOUSEHOLD_STUDY.md)、[作物发酵](FARMDESIGN_CROP_DIGESTION.md)、[排放分项](FARMDESIGN_EMISSIONS_COMPONENTS.md)、[土壤](FARMDESIGN_SOIL_STUDY.md)、[饲料](FARMDESIGN_FEED_STUDY.md)。
4. 未上线完整原版经济、养分、排放和原版优化模块；没有接起 FarmSTEPS 或 ROTAT。保持既有 [Windows 本地原版入口](FARMDESIGN_WORKBENCH.md)。

## 案例与来源

工作台的「案例与来源」列出已内置的两个公开作者案例，支持载入试算以及下载未编辑的网页输入 JSON；这是从原作者数据库转换的浏览器输入，不是 Windows 数据库或计算结果。现有项目单独保存与导出。案例数据来自 4.21.5.0 的公开归档，和网站独立计算版本、4.21.7.0 对照版本分开。

0.4.7 案例目录也列出 4.21.7.0 的六个课程核验案例编号和名称（编号 0 是模板）；网页不内置课程原输入或原版输出。自备、获准使用的兼容 JSON 可以选取后先预览、再确认载入。网页不直接读 MDB、XML 或 ZIP，且导入成功不意味着全部指标和原版优化均兼容。养分与土壤页面自带的虚构示例不计入作者案例。

The `Cases and sources` tab gives eight case entries: two bundled published studies and six course index entries without files. It distinguishes these from private local imports, the Windows portable program, and synthetic examples. Choose a supported JSON file to preview before loading; imported metadata does not establish native provenance or full compatibility.

## 六例核验：按检查项次统计

本节保留 0.4.4 基础核算验收，不包括 0.4.5 的新增试验。

同一输入分别用 FarmDESIGN **4.21.7.0** 原程序运行一次及用独立核算程序计算。下表只公开聚合结果，不附课件、受限数据库、六例的原输入、逐行输出或程序二进制。

|范围|检查项次|有可比数值|双精度逐位相同|浮点舍入差异|暂无网页结果|
|---|---:|---:|---:|---:|---:|
|本次发布的年度基础核算（6 × 34）|204|115|97|18|89|
|独立面积及频次核验（面积 14、频次 10；v0.4.8 起在核算页显示）|24|24|19|5|0|
|合并|228|139|116|23|89|

绝对允许差为 1e−8 加参照值绝对值乘 1e−12；可比的数值均符合。18 个上线核算差异分别为 16 个差 1 个最低有效位间隔（ULP）、2 个差 2 ULP；另外 5 个均差 1 ULP。更改求和次序或分组能复现这些差异。原版指标通过同一键、经单位检查的聚合或名称映射进行比较；少数测试仅证明这次输入下得到的零值能对照，不证明非零算法。检查项次不等同功能数或覆盖百分比，未进行原版完整优化等价验证。

## 原项目土地约束检查（v0.4.8）

「核算」页另列原项目启用的目标与约束，只计算能明确绑定的两类土地约束：全场或指定轮作的面积之和（ha），以及指定作物组在指定轮作内所占面积比例（0–1）。不把全场面积代替轮作面积，不把组内频次当作逐年出现次数。名称歧义、缺失或分母为零时不出数。按当前输入比较原上下限，其余指标仍标为未核定；不改变面积搜索，也不据此判定整场可行。

六个已归档的 4.21.7.0 案例中启用且可比的 14 项面积、10 项作物组占地比例全部符合容差，其中 19 项逐位相同，5 项仅有浮点舍入差异。它是上表独立列示的 24 个检查项，而不是新做的优化器输出对照。

The accounting tab separately checks unambiguous source limits for farm or rotation area and crop-group shares within rotations. This is a current-input diagnostic, not an optimizer constraint or an assessment of the whole farm.

## 来源与操作

公开示例及原版 4.21.5.0 的来源为 [Ditzler 等，2019 年作者资料，Mendeley Data v1](https://data.mendeley.com/datasets/n3sk27ggwf/1)，许可 CC BY 4.0。4.21.7 手册用于解释公式口径，不因此把网页做成原版。原版运行方式、模型版本对照及其余工具见 [版本登记](MODEL_VERSION_REGISTER.md)。应用更新保留浏览器存档；站点没有跨设备同步，也不自动迁移 Windows 原版项目存档。

## English summary

The public page runs the independent JavaScript preview, not the original Windows program. It supports editable inputs, partial annual accounting, selected research calculations, and a search limited to area reallocations within one rotation. The current comparison target is the original **4.21.7.0**. The v0.4.4 base accounting was checked on six cases against the original program: 115 of 204 checks had comparable values (97 bit-identical and 18 differing by 1–2 floating-point steps); 89 had no browser result. A separate source land diagnostic contributes 24 more checks and is visible in accounting from v0.4.8. Together: 139 comparable, 116 bit-identical, 23 rounding-only, 89 unavailable. These are check instances, not a count of implemented functions. Original optimizer parity was not verified. No restricted inputs or outputs are included.

The separate v0.4.5 annual profile is tested against fabricated inputs and hand calculations. It is not part of those six original-program checks and does not extend optimization coverage.

The separately navigable [v0.4.6 nutrient and soil pilot](FARMDESIGN_NUTRIENT_PILOT.md) is an additional scoped calculation. It does not change the v0.4.5 annual model or historical component outputs.
