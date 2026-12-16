# 在线影像与测绘工具 / Online imagery and map tools

## 站内影像时间

“全域 Sentinel‑2”指区域显示拼图，不是一幅当日影像。海南本岛 114 个原生细块的实际入图日期合计 **2025-01-03 至 2025-12-20，共 20 个成像日**；检索期是 2025 全年，离岸范围日期另列。RGB 原生 10 m，SCL 原生 20 m；原始数据、分级预览、质量空白均照旧保留。案例农场的崖州局部单景则是 **2025-03-22**，不要混用。

依据：[主岛拼图及逐块元数据清单](../data/hainan/regional/imagery-local/manifest.json) · [源产品与数据日期](HAINAN_DATA_MAP.md) · [离岸场景目录](../data/hainan/regional/imagery/scene-catalog.json)。

## 地图操作

海南图谱和案例农场共享定位、滚轮开关、缩放、返回范围、图层对照、全屏、框选放大、手绘范围、测距和 GeoJSON 导出。框选可拖动或点两个角，保存可导出的地理范围；手绘或测距点选后按“完成”。手绘只记录用户点选形状，不改变模型地块或行政边界；测距是地图坐标的地面直线分段长度，不是坡面距离或行车路径。城市选区、专题图层、证据状态和数据来源原样保留。

「我的位置 / My location」仅在点击后向浏览器请求设备位置，浏览器可能显示网站定位权限提示。蓝点和圆圈分别显示该位置及浏览器估计的误差；拒绝、定位失败或超时不会重置地图。若正在使用在线图层，页面先显示说明，按「在在线底图显示」才移动。移动后，提供方仍会收到普通的附近视窗瓦片请求。定位后如需换一个在线图层，先点「全图」，再选择新图层并定位。本站不将位置写入浏览器存储、项目、导出文件或链接。「全图 / Reset view」关闭定位标记：海南图谱回到海南本岛，案例农场回到当前所选案例范围；该范围没有地块时返回数据集范围。定位不扩大已有专题数据覆盖。

My location asks the browser for a position only when you select it. The blue dot and circle indicate the position and the browser's estimated accuracy. Permission denied, timeout or an unavailable location does not move the map. With an online layer active, select Show on online map to allow a move; normal tile requests can reveal the nearby viewport to that provider. To switch to a different online layer while showing your position, first select Reset view, then choose the layer and request your location again. The site does not put the location into browser storage, projects, exported files, or shareable URLs. Reset view removes the marker and restores the main Hainan view or the selected case extent. If that selection has no parcels, it uses the dataset extent. Thematic coverage does not change.

“在线底图”接收授权的公开 HTTPS XYZ（含 `{z}/{x}/{y}`）或 EPSG:3857 的 WMS 1.1.1 地址。选择在线服务后，网站**不把浏览限制在海南**；实际覆盖及最高真实分辨率由提供方决定。显示必填的署名；请求仅限当前视图，不预取、不接入模型，不收入离线包。线上图层可以关闭，原专题与证据恢复可见。暂不接受含密钥或查询参数的地址。可直接切换 [EOxCloudless 2025](https://cloudless.eox.at/) 全球 Sentinel-2 背景，原生仍为约 10 m，覆盖和颜色与本站专题拼图不同，仅在线使用，并遵照 [EOX 非商业许可](https://cloudless.eox.at/license-non-commercial)。高分 Esri 示例打开提供方查看器，而非本站复制或缓存。

在两张地图上点「OSM 底图 / OSM map」即可打开 OpenStreetMap 标准街道底图，不用填写地址、图层参数或密钥；可平移到海南之外。再次点击恢复原专题图层和开启前的视窗。全部瓦片未能加载或断网时恢复原图并显示原因，可手动重试；部分瓦片未加载会提示。原有边界、绘图和测距保留。OSM 是以矢量地图数据渲染的在线街道底图，非卫星影像。

OSM requests use the official HTTPS tile server and normal browser referrer and HTTP-cache behavior. A visible attribution links to [OpenStreetMap contributors and licensing](https://www.openstreetmap.org/copyright). The site fetches only the current viewport, does not prefetch or download OSM tiles for offline use, and does not add these tiles to the service-worker cache or models. Follow the [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/). Use [Fix the map](https://www.openstreetmap.org/fixthemap) to report OpenStreetMap data issues.

## 更高分辨率来源

| 来源 | 核实情况 | 本站选择 |
|---|---|---|
| [海南省测绘地理信息局 2024 年第四季度正射成果](https://www.webmap.cn/tempStore.do?dataId=14849&method=siteDetail&sss=&storeId=81) | 有 **0.5 m** 成果与覆盖图；按测绘成果利用规定提供，公告不是可在公众网站自由调用的无钥匙瓦片。 | 海南研究最值得争取的来源。取得明确的在线展示权限和服务地址后接入；不默认复制。 |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | 全球在线拼图，分辨率和日期随坐标变化；高分产品不代表海南某地块实际取到了同一级。例如崖州 109.16°E、18.35°N 的[官方元数据](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/0/query?geometry=109.16%2C18.35&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=false&outFields=%2A&f=json)标示 2025-10-16 成像、源图 0.34 m、定位精度 5 m。开发接入按 [Esri Leaflet 官方鉴权说明](https://developers.arcgis.com/esri-leaflet/migration/) 与署名条款。 | 不把可匿名返回的旧瓦片地址视为公用授权，也不离线缓存。 |
| [OpenAerialMap](https://openaerialmap.org/legal/) | 图像开放许可 CC BY 4.0。核查时 [海南本岛查询框](https://api.openaerialmap.org/meta?bbox=108.5,17.8,111.5,20.5&limit=2) 未找到可用影像；不是无遗漏全球底图。 | 适合有覆盖的其他案例，不作海南全岛替代。 |
| [Planet Tiles](https://docs.planet.com/develop/apis/tiles/) | 可查看高于 10 m 的授权镶嵌产品，要求有效订阅/凭据，需逐产品核对范围、时间和发布权限。 | 不默认启用或上传授权素材。 |
