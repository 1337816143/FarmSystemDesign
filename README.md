# FarmSystem Design · v0.4.35 研究预览

新版从互动地图进入，顶部切换图谱、案例农场、方案、模型及研究路线，完整目录按需打开。沿用原有数据、模型和各工作区存档格式。

在线入口：https://1337816143.github.io/FarmSystemDesign/

v0.4.35：海南图谱和案例农场分开显示「我的位置」和「全图」。浏览器允许后才获得位置；使用在线底图时，确认后再移到附近。见[地图操作](docs/ONLINE_IMAGERY.md#地图操作)。

v0.4.34：在「FarmDESIGN → 土地约束试算 → 项目决策与约束」核对原项目启用的临时用工余缺与家庭闲暇限值；家庭闲暇也可作为最大化目标。按年度工时核算，保留负值。[用工口径与原版对照](docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md#年度临时用工与家庭闲暇--annual-casual-labour-and-household-leisure)。

v0.4.33：FarmDESIGN 概览的四项读数统一使用等宽数字，数值、精度及单位不变。工作台、饲料和养分页面来回切换时保留语言选择；海南图谱图层、边界及覆盖清单补齐所列双语标签。

v0.4.32：在「养分与土壤 → 作物、粪肥与土壤碳流向」查看[生产环节碳比例与土壤固持](docs/FARMDESIGN_CARBON_SOIL_TRANSFERS.md)。三个年度碳比例单列，土壤固持保留正负号。

v0.4.31：在「年度核算 → 家庭食物供给与自给率」展开[按来源查看年供给量](docs/FARMDESIGN_HOUSEHOLD_FOOD.md)，分列自产量和估算外购补足量。

v0.4.30：在「养分与土壤」查看[作物、粪肥与土壤碳流向](docs/FARMDESIGN_CARBON_SOIL_TRANSFERS.md)。按全场或单位面积对照根茬和作物还田、粪肥、挥发碳及土壤残差。

v0.4.29：在「养分与土壤」查看[元素碳收支](docs/FARMDESIGN_CARBON_GATE.md)：以 kg C 分开列入场、可外供、家庭消费后外排、呼吸及侵蚀；土壤氮磷钾页另列残差和挥发净项合计。

v0.4.28：在 FarmDESIGN 土地约束试算中，土壤有机质收支按输入的腐殖化系数核算；温室气体排放试算纳入适用的作物甲烷和外购肥料直接氧化亚氮。见[核算口径与适用条件](docs/FARMDESIGN_ENVIRONMENTAL_OBJECTIVES.md)。

v0.4.27：在 FarmDESIGN 土地工作台查看按作物活动面积计算的多样性指数；年度饲料自给率可以导出 CSV。

v0.4.26：打开 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 年度核算 → 年度劳动与家庭收支 → 作物毛利、作物产品与畜产品产值。核对年度数据和计量单位后，展开[全场成本与家庭劳动回报](docs/FARMDESIGN_ENTERPRISE_COSTS.md)。

- 查看折旧、利息、变动成本、含用工的变动成本、全场总成本和每公顷畜牧毛利。
- 核对家庭劳动折价和每小时回报。常规和临时用工分别减去雇工后得到家庭净工时。超出需求的临时雇工会冲减净工时，工时或计价条件不符时相关金额留空。

v0.4.25：打开 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 年度核算 → 年度劳动与家庭收支。导入完整的受支持年度数据并确认币种和计量单位后，展开[作物毛利、作物产品与畜产品产值](docs/FARMDESIGN_PRODUCT_LEDGERS.md)。

- 逐作物查看产值、补贴、种植和外包费用、毛利及每公顷毛利。
- 作物产品按干重、畜产品按鲜重查看产量和场内用量。发酵投料单列。产品产值含自用，销售收入以实际成交为准。

v0.4.24：打开 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 养分与土壤。

- [垫料供需与饲喂前损耗](docs/FARMDESIGN_BEDDING_USE.md)：核对各畜群的头数和每头每日垫料量，查看作物垫料年供给、畜群年需求和供需差额占需求的比例。负值表示短缺。
- [土壤氮磷钾收支残差](docs/FARMDESIGN_SOIL_LOSSES.md)：展开「各环节养分利用率」，查看畜群、粪肥、土壤与作物三个环节的年输入量、年输出量和百分比。

v0.4.23：在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) 的「项目决策与约束」核对自给产品去向和作物发酵投料。未分配用途的产品按产值核算，不推定为现金销售。发酵投料明确为零时单独确认，空白项不当零处理。六个课程案例的 26 个目标中，24 个目标值与原版同号且在容差内，10 个同时设有限值。这里只核算单个方案。

在「土壤收支残差与分项 → 查看收支构成」中查看施用前消化液总氮、总磷、总钾和矿质氮、有机氮分项。计算示例和核对方法见[试算目标值](docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md)和[土壤收支](docs/FARMDESIGN_SOIL_LOSSES.md)。

v0.4.22：在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 土地约束试算 →「项目决策与约束（可选）」中，试改允许调整的变量，核对相关条件，查看并导出本次[目标值](docs/FARMDESIGN_OBJECTIVE_EVIDENCE.md)。每次只核算一个方案，不搜索或排名。

在饲料页面选择「载入作物发酵示例」，核对作物发酵残余和储后粪肥对全场自产粪肥干物质、有机质与碳的贡献。[示例与计算方法](docs/FARMDESIGN_CROP_DIGESTATE.md)。

v0.4.21：在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 年度核算 →「家庭食物供给与自给率」运行独立水果和牛奶示例，或载入支持的 4.21.7.0 年度项目。按食物组查看家庭分配鲜重和自产占比，对照蛋白质、脂肪、磷和钾的年供给量与已分类食品产出。[计算方法与范围](docs/FARMDESIGN_HOUSEHOLD_FOOD.md)。

在 FarmDESIGN 的[年度饲料核算](farmdesign-feed/index.html)中载入 2.25 公顷示例。核算场所比例和处理前的干物质后，查看各类粪肥储存后还剩多少干物质、有机质和碳，以及储存和还田后的碳损失。田间碳损失另需核对土壤、气候与腐殖化参数。[计算方法与六例对照](docs/FARMDESIGN_MANURE_STORAGE.md)。

v0.4.20：在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 土地约束试算 →「项目决策与约束（可选）」中，试改作物面积或肥料用量。分别确认全场养分收支和土壤残差的核算条件后，查看哪些元素超出项目设定的上下限。[试算方法与六例核对](docs/FARMDESIGN_SAVED_DECISIONS.md)。

v0.4.19：在 FarmDESIGN 的[养分与土壤试算](farmdesign-nutrients/index.html)中载入 2.5 公顷示例。分别查看氮、磷、钾的投入、作物吸收、侵蚀及年度收支残差，按每公顷残差核对单项限值。[计算方法与六例对照](docs/FARMDESIGN_SOIL_LOSSES.md)。

v0.4.18：在 FarmDESIGN 的[年度饲料核算](farmdesign-feed/index.html)中载入 2.25 公顷示例。先算场所分配比例，再查看全场和各类粪肥中的排泄物、垫料及分配给还田的干物质量。按处理前计量，尚未扣除储存损失。[计算方法与六例对照](docs/FARMDESIGN_MANURE_DRY_MATTER.md)。

v0.4.17：在 [FarmDESIGN 养分与土壤试算](farmdesign-nutrients/index.html)打开「全场氮磷钾收支」，逐项查看输入、输出、差额及构成。确认单位后可核对项目中的每公顷养分差额限值。限有作物及畜产品记录的种养结合农场，畜群全年在场、畜粪留场，家庭消费的氮、磷、钾不回收。[计算方法与六例核对](docs/FARMDESIGN_FARM_GATE_NPK.md)。

v0.4.16：在 [FarmDESIGN](https://1337816143.github.io/FarmSystemDesign/?fd=browser#farmdesign) → 土地约束试算 →「项目决策与约束（可选）」中，试改原项目允许调整的面积、畜群头数、肥料用量等。查看哪些数值超过上下限，分别下载试算输入和核对记录。原项目不变，不做整场优化。[操作与六例核对](docs/FARMDESIGN_SAVED_DECISIONS.md)。

v0.4.15：在 FarmDESIGN 的[年度饲料核算](farmdesign-feed/index.html)中选择「载入畜群场所示例」，查看放牧地、场院、圈舍和各类粪肥的年度分配比例。[计算方法与六例对照](docs/FARMDESIGN_ANNUAL_MANURE_SITES.md)。

v0.4.14：在 FarmDESIGN 的[养分与土壤试算](farmdesign-nutrients/index.html)查看畜产品的饲喂、家庭自用、外购需求和外供余量，以及进入畜群和粪尿的干物质与养分。[计算方法与六例对照](docs/FARMDESIGN_ANIMAL_PRODUCT_FLOWS.md)。

v0.4.13：[饲料自给率](docs/FARMDESIGN_ANNUAL_FEED_SELF_SUPPLY.md)分放牧期、非放牧期和全年列出自产与总供给量。在[年度核算](docs/FARMDESIGN_OPERATING_PROFIT_LIMIT.md)中，可查看两项毛利、九项费用和原项目的经营利润上下限。两项都只核算当前输入，不参与整场优化。

v0.4.12：[年度饲料核算](docs/FARMDESIGN_ANNUAL_FEED_ENERGY.md)新增能量与蛋白的分期供需；[养分与土壤](docs/FARMDESIGN_DIRECT_NPK_COMPONENTS.md)可核算氮、磷、钾 13 个分项。两项都在浏览器本地计算，不改变整场优化器。

[模型版本、作者来源与验证范围](docs/MODEL_VERSION_REGISTER.md) · [影像时间、在线底图与地图操作](docs/ONLINE_IMAGERY.md)

Windows 完整便携版：[下载 ZIP](https://github.com/1337816143/FarmSystemDesign/releases/download/v0.3.26/FarmSystemDesign-Windows-v0.3.26.zip) · [发行说明及 SHA-256](https://github.com/1337816143/FarmSystemDesign/releases/tag/v0.3.26)

在线版包含 A/B 工作台、公开地图、FarmSTEPS 轮作与多活动规划、FarmDESIGN 独立网页试算，以及案例村数字孪生的供水变化演示。FarmSTEPS 网页使用独立实现的兼容模型。数字孪生默认使用示例数据。

[FarmDESIGN 网页试算](https://1337816143.github.io/FarmSystemDesign/#farmdesign)支持部分年度核算、同一轮作内的面积搜索、方案比较和导出。网页引擎不运行作者程序；比较目标为 4.21.7.0，未验证原版模型和优化器整体验收。见[功能范围和聚合对照](docs/FARMDESIGN_BROWSER_RELEASE.md)。另有[年度劳动与收支](docs/FARMDESIGN_ANNUAL_STRUCTURE.md)及[养分与土壤试算](docs/FARMDESIGN_NUTRIENT_PILOT.md)，按各自明确的输入范围计算，不加入优化。FarmDESIGN 4.21.5.0 原版核算、优化、XML 交换和原版界面仍由 Windows 便携版提供。解压后双击 `启动Farm.cmd`。

项目在浏览器或本地便携文件夹保存，没有云端自动同步。旧版浏览器存档保留；已下载旧版完整离线包的用户需下载当前版才使用新版全量离线内容。旧批次仍可查看和导出；若引擎声明变化，续算请新建批次。发布包不含个人 UserData。原计算程序集及作者案例来源、系统条件和验收边界见 [原版界面说明](docs/FARMDESIGN_ORIGINAL_INTERFACE.md)。软件验收不是海南实测校准；原案例缺失照片和另一台实体电脑复验仍为明确边界。


<details><summary>历史开发与版本说明</summary>

# Local review candidate 0.3.22 · reviewed A + dated B

This unpublished candidate combines reviewed A R1 and B 0.1.6-dated-ui-r2. It is not a completed release, calibrated provincial model, or verified full-offline deployment. The locally available map/vendor bytes are unchanged; 619 original assets are not materialized here.

Review CI may validate a complete remote checkout, but its artifacts contain reports and actual UI screenshots only. Native downloads, bytes/SHA-256/ZIP CRC checks, and full pressure recovery remain runner-local; no downloaded archive, source raster/tile, `_site/data` or large B archive is uploaded or used to recover those 619 assets. See [the bounded CI plan](docs/CI_PLAN_MINIMAL_AB.md).

The existing platform description below is historical context; it does not override this candidate's verification limits.

最新覆盖清单：见 [SPATIAL_COVERAGE_REGISTER.md](docs/SPATIAL_COVERAGE_REGISTER.md)。现为530景、172源图幅，另完成9处定向检查中的8处代表点读值补缺；南岛仍未通过质量规则。源图幅、具名OSM对象和整岛覆盖是不同概念，保留所有未核、质量和无值状态。

# FarmSystem Design · v0.3.16

**研究路线 → 数据审计 → 空间证据 → 约束核算 → 情景比较**

在线使用：https://1337816143.github.io/FarmSystemDesign/

一个可解释的农业系统研究工作台。当前同时展示 proposal 的农场系统主线和待导师组确认的海南全域备选路线。不是经过农户实测校准的数字孪生，也不是FarmDESIGN/FarmSTEPS的官方实现。

顶栏可选择**中文 / EN / 中英双语**。双语模式在同一页面显示中英文；选择仅保存在当前浏览器，不改变导出的项目数据。已打包英文文案，断网后仍可切换。用户自行导入的名称、备注在项目数据和导出文件中保留原文。

## 完整候选搜索结果

本次搜索的全部非支配候选保留在当前会话内存，图表和表格按36条分页；可直接输入页码，选择任何候选保存快照或在地图预览。切换偏好仅重排完整集合。刷新或再次搜索会替换结果，请用“导出本次计算”保存全部候选。方案库和项目包只保存已选快照，最多30个，不会将完整搜索写入浏览器存储。详见[搜索与快照方法](docs/METHODS.md#5-搜索与多目标)。

## 当前海南数据地图

首页直接进入海南数据地图。本岛连续近10m卫星显示块、2025分类、约30mDSM、逐月雨温及原土壤图层均按来源尺度显示。卫星14级起显示最细块，透明质量缺口不补造；三沙和其他离岸区域有单独范围限制。入口和下载见[当前数据地图说明](docs/HAINAN_DATA_MAP.md)。

## v0.3.9 全域地图扩展（历史记录）

2025 Sentinel-2按视窗影像、Esri2025来源作物类、Copernicus DSM、CHIRPS2025降水、SoilGrids和今日下载的OSM本岛18单元社区参考界已分别接入。原始分辨率与网页概览分辨率严格区分，地图缺口不填假数据；边界仍不是权威现势行政界，v0.3.10已另加三沙OSM部分范围父面；官方完整界和穷尽岛礁清单仍缺。详见[本次覆盖与限制](docs/SPATIAL_COVERAGE_PHASE2.md)。

原FTW110个预测田块、假设经营参数、模型与浏览器项目数据不变。以下v0.3.8记录保留为旧基线说明。

## v0.3 双路线研究台

- 首页分别说明农场／地块与海南市县／分区的决策单元、研究问题、产出和边界。
- 接入海南省统计局 2025 年省级农业总量作为描述性背景；它不进入农场模型，也不被拆成县级或地块估计。
- 逐项列出数据来源状态、时空粒度、用途及缺口，支持导出 CSV 审计清单。
- 就绪关口只接受“已接入并核验”的资料；当前海南全域分析与优化均未标为就绪。
- 加入 Dong 等（2026）全岛氮磷边界文献证据；其阈值未进入演示农场模型，也未下推到市县。
- 海南图谱加入 ESA WorldCover 2021 土地覆被预览、ISRIC SoilGrids 0–5 cm pH 与 SOC 预测栅格，以及可选的历史县级参考边界。点击土壤图层显示对应预测像元值；来源、版本和处理记录见[海南空间数据审计](docs/Hainan_DATA_SOURCE_AUDIT.md)。
- 图谱支持海南岛及离岛地理查询范围浏览；具名核验样窗和OSM对象清单不是全省逐岛完整验收。2023 年鉴有 19 个行政行（含三沙），农业表有 18 行；历史边界也有 18 面，但包含琼山市、缺少五指山市，不能与农业表逐项连接。详情见[统计单元核对](docs/HAINAN_ADMIN_STAT_UNITS_AUDIT.md)。
- 图谱新增 ESA WorldCover 2021 **海南主岛探索性覆被面积**：按两幅原始 10 m 分类瓦片汇总，主岛掩膜由产品本身约 100 m 概览推得。总分类面积约 33,856.7 km²，其中树木覆盖约 78.5%、耕地覆被约 9.6%；这是产品类别面积，不是官方土地利用或耕地统计。方法、哈希与范围见[空间数据审计](docs/Hainan_DATA_SOURCE_AUDIT.md)。
- 农场案例、模型和本地项目仍沿用 v0.2 数据版本。区域来源审计有独立版本号。

研究路线、实施顺序和验收边界见 [docs/RESEARCH_ROUTES.md](docs/RESEARCH_ROUTES.md)。
路线二的可检验研究设计见[研究协议](docs/ROUTE2_PROTOCOL.md)，四级通用系统的对象与迁移顺序见[平台架构](docs/PLATFORM_ARCHITECTURE.md)，方法与年鉴目录核对见[证据笔记](docs/REGIONAL_METHOD_EVIDENCE.md)，核心术语见[术语表](GLOSSARY.md)。

## 本版重点

- 用**公开预测边界**替代随意生成的虚拟几何；所有源坐标不改动。
- Sentinel-2 L2A 10m真彩色历史影像、Leaflet本地地图、对象检查器、影像对照、源图层和质控证据。
- 110个预测单元、70.7836409ha，是明确规则筛选的演示集合，不是研究区完整农田或代表性抽样。
- 真实经营者、作物、土壤值为未知；13个主体、3个协作组及生产参数是显式假设。
- 独立、同组协作、集中配置情景；逐月水/劳动约束；简化氮收支；可复现候选搜索；方案及反馈版本快照。
- 应用、模型、数据、构建源提交四类版本信息；旧本地工作区不覆盖。

## 使用与存储

无需账号。浏览器直接计算，数据仅在当前浏览器本地保存；没有云数据库或自动GitHub写回。
第一次载入需联网；已缓存同源资源可离线使用。外部OSM/Esri分类服务、原始Sentinel-2 COG和重新获取气象仍需网络。按视野请求会向数据提供方发送瓦片或COG字节范围及常规浏览请求信息，不发送项目中的农户资料。
私密农户资料不要提交公共仓库；定期导出项目备份。浏览器容量不足时应保留导出文件。

## 开发

```bash
npm test
npm run check
python3 -m http.server 4173
# 首次需要 Python shapely / pyproj
python3 tools/prepare_evidence.py
# 通过已安装 Playwright Chromium 在真实HTTP上测试
python3 tests/browser.py --url http://127.0.0.1:4173 --output test-results
node tools/build.mjs
```

`tools/prepare_evidence.py`只从库内公开快照确定性生成数据与结构质控，不修改源几何。
`tools/acquire_spatial.py`和`tools/acquire_fields.py`保留原始获取方法。公开服务更新可能改变返回数据，当前研究版本以SHA-256所标识的冻结快照为准。

## 结构

- `src/version.js`, `version.json`, `CHANGELOG.md`：版本
- `src/research.js`, `research.css`, `docs/RESEARCH_ROUTES.md`：双路线、区域数据审计与呈现
- `src/evidence.generated.js`：由源数据确定性生成的默认对象
- `src/model.js`：可审计核算与探索；`src/optimizer.worker.js`：计算线程
- `src/map.js`, `src/app.js`, `studio.css`：地图与界面
- `data/evidence/`：FTW、OSM、Sentinel及质控
- `data/public/`：NASA POWER和历史v0.1背景快照
- `docs/SOURCES.md`, `docs/METHODS.md`, `docs/DATA_DICTIONARY.md`：来源、方法、字段

## 数据使用边界

FTW / PRUE为10m遥感模型的连通田块预测单元，**不是地籍**。重叠筛选不能确认边界准确率，无法从RGB判定真实作物或权属；没有计算NDVI。
NASA POWER为2025历史网格数据，非逐地块实测或实时气象。
生产系数、价格、资源配额及关联全部是示例假设。模型结果不构成经营建议。

FTW CC-BY-4.0；OSM ODbL-1.0；Contains modified Copernicus Sentinel data (2025)。详见来源文档。Leaflet许可证随vendor保留。

### Metric evidence and run records (0.3.14)

The scenario lab and system analysis expose the existing five metric definitions through **指标定义与论文证据 / Metric definitions and paper evidence**. These are synthetic, uncalibrated screening indicators. Paper links document background and differences; they do not supply executable coefficients. See [the metric contracts](docs/METRIC_CONTRACTS.md).

New full-search downloads contain the original inputs (including geometry and local notes), the complete frontier exactly once, the actual CROPS/ANNUALS snapshot, declared engine-source SHA256 hashes and separate computational/explanatory digests. Downloads remain local. Review private information before sharing them. Saved plans retain only their selected candidate, baseline and compact provenance; the parent-run digest is a reference, not proof of a retained full frontier.

A **complete record** means captured content and consistent declared published build identity, not authenticated execution or scientific validation. Missing or mismatched release metadata produces an incomplete record while calculation remains available. Old snapshots are preserved without retroactive parameter claims. Baseline accounting exports retain their existing simpler format; use a new scenario search to capture a FrozenRun.

### Optional spatial rainfall input (0.3.15)

Scenario lab now compares the original NASA rainfall series with an opt-in CHIRPS 2025 representative-point grid input. All 110 unchanged demo plots fall in one 0.05° climate cell, so no between-plot rainfall differentiation is claimed. The public source contract binds 1,320 monthly assignments and preserves land-cover, OSM and temperature as context only. Missing/stale spatial inputs block the optional mode. See [input contract, reproduction and limitations](docs/SPATIAL_INPUT_CONTRACT.md).

## Complete offline presentation bundle (0.3.17)

Use the navigation link **完整离线包 / Complete offline bundle** before disconnecting. It verifies the whole published file set, supports resume/retry and warns about insufficient space or incomplete files. External live map APIs and linked websites remain online-only. See [offline boundaries and verification](docs/FULL_OFFLINE.md).

</details>
