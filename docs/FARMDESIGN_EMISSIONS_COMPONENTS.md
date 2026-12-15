# 温室气体排放：六项分项核算

独立候选 0.1.0。[evaluateEmissionsComponents(document)](../src/farmdesign/emissions-components.js) 读取 [年度核算](FARMDESIGN_BROWSER_ACCOUNTING.md) 的面积、作物产品去向和施肥输入。六项小计不写入 GHGs.TotalEmissionCO2eq。存在缺项时保留其他可计算的分项，小计不显示数值。

依据 Farm DESIGN Manual 4.21.7（2019-04-25）§6.8，pp.42–43、§§9.1–9.2、9.6–9.7、9.12、9.17–9.18；与 [历史 4.21.5.0 测试记录](FARMDESIGN_SOURCE_SPEC.md) §7 比较。

|排放来源|公式与输入|
|---|---|
|种植活动 CH₄|Σ 作物面积 ha × CRP.Crop_CH4_EF（kg CH₄/ha/年）|
|畜群肠道 CH₄|Σ ANM.AnmNumber × Enteric_CH4_EF（kg CH₄/头/年）|
|畜群粪肥 CH₄|Σ ANM.AnmNumber × Manure_CH4_EF（kg CH₄/头/年）|
|氮沉降 N₂O|全场面积 ha × ENV.NDeposition（kg N/ha/年）× FRM.Deposition_N2O_EF × 44/28|
|肥料施用直接 N₂O|Σ 对应肥料施氮量（kg N/年）× FRT.AppliedNitrogen_N2O_EF × 44/28。仅当有逐作物施用记录且含氮肥料的施用损失率明确为 0 时使用。|
|田间残体焚烧|实际分配给焚烧的 kg DM/年 × 0.8 × 各气体排放因子 ÷ 1,000。因子单位 g/kg 燃烧干物质，CO₂、CO、CH₄、N₂O、NOₓ 依次为 1,515、92、2.7、0.07、2.5。|

小计 = 上述 CO₂ + 21 × CH₄ + 310 × N₂O，单位 kg CO₂eq/年，使用旧版手册的历史系数。CO 和 NOₓ 单列，不加入 CO₂eq。缺少的来源至少包括粪肥生产与施用、挥发引起的间接排放、共生固氮和残体还田 N₂O。未支持畜群替代时不强行按静态头数核算。零排放系数是输入值，不是观测结论。

## 参考情景与验收

[作者案例](https://data.mendeley.com/datasets/n3sk27ggwf/1) 79 的[原综合扰动](../tests/farmdesign_native.py)将部分原本焚烧的残体改分给发酵。甲烷相关系数和氮沉降排放系数同时改变。以下只说明这个情景的变化量。

|变化来源|kg CO₂eq/年|
|---|---:|
|种植活动、畜群肠道与粪肥 CH₄|+851.55000000|
|残体减少焚烧 517.11267327 kg DM/年|−659.17386687|
|氮沉降 N₂O|+113.50428571|
|施肥直接 N₂O|0|
|六项小计的净变化|+305.88041885|

历史全场变化 = (7.861201548306375 − 7.55532112945941) Mg CO₂eq/年 × 1,000 = +305.88041885 kg CO₂eq/年，与上表相符。**基线绝对量不同**：网页六项小计为 5,797.9161 kg CO₂eq/年，历史全场为 7,555.3211 kg CO₂eq/年。对照只验证这一组合扰动的差值，未验证所有单项及未覆盖来源，不可据此加常数补齐。

测试：`node --test tests/farmdesign-emissions-components.test.mjs`。
