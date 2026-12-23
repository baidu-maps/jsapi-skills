---
name: mapv-three-skill
description: 使用 MapV-Three 构建专业的 3D 地图和 GIS 应用 - 基于 Three.js、采用 Z-up 坐标系的 3D 地图渲染引擎（@baidumap/mapv-three），支持多源底图加载、天空与天气、3DTiles、点线面可视化、模型加载、孪生车流、LBS 服务、GIS 分析、编辑测量等能力。适用于创建 3D 数字孪生、城市可视化、地图编辑器、测量工具、空间数据可视化等 Web-GIS 应用。
license: MIT
version: 1.1.0
metadata:
  openclaw:
    requires:
      env: BMAP_JSAPI_KEY
    primaryEnv: BMAP_JSAPI_KEY
---

# MapV-Three 开发指南

使用 MapV-Three（npm 包 `@baidumap/mapv-three`）构建高性能的 3D 地图和 GIS 应用 - 一个基于 Three.js、采用 Z-up 坐标系的跨浏览器 WebGL 库。

## 何时适用

在以下场景中参考这些指南：

- 创建 3D 地图应用、数字孪生、城市可视化
- 加载和配置底图（百度、Bing、OSM、天地图、WMS/WMTS/XYZ 等）和路况
- 使用天空环境和天气系统（动态天空、雨雪雾雷暴等）
- 加载 3DTiles 数据和 3D 模型
- 使用可视化组件（点、标签、线、面、热力图、聚合、飞线等）
- 使用 LBS 服务（地理编码、POI 搜索、路线规划、行政区划）
- 进行 GIS 空间分析（通视、天际线、淹没、坡度、视域等）
- 3D 地图编辑、要素绘制和测量工具开发
- 实时车流展示和路径追踪动画开发

## 代码生成原则（查阅参考文档前先读完本节）

1. **最小改动**：只给用户请求的功能代码，不堆砌额外参数。例如用户说"添加动态天空"，只给 `engine.add(new mapvthree.DynamicSky())` 及必要的天空配置，不要附带 `cloudsCoverage` 等高级参数。
2. **默认天空冲突**：Engine 自带默认天空。添加自定义天空（DynamicSky 等）时，必须在 Engine 配置中设置 `rendering: { sky: null }`，否则两个天空会叠加。详见 `references/sky-weather.md`。
3. **交互确认**：涉及多种方案选择时，如果用户已明确说明，直接执行不再询问；否则先让用户选择。
4. **路况加载**：用户提到"路况"、"百度路况"时，查阅 `references/vector-tile-provider.md` 中的 BaiduTrafficTileProvider。路况通过矢量瓦片提供者加载，不是 3DTiles。
5. **百度底图**：用户提到"百度底图"、"百度地图"时，同时查阅 `references/imagery-tile-provider.md`（百度栅格影像 Baidu09ImageryTileProvider）和 `references/vector-tile-provider.md`（百度矢量 BaiduVectorTileProvider），让用户选择栅格还是矢量。
6. **参数准确**：代码中的 API 名称、参数名、默认值必须与参考文档一致，不要凭记忆猜测。
7. **AK 不要猜测**：使用 LBS 服务（地理编码、搜索、路线规划等）需要 `mapvthree.BaiduMapConfig.ak`。如果代码中已设置，可以直接复用；如果没有，必须提示用户提供，不要编造，也不要复用其他服务的 key。
8. **自定义瓦片排查**：用户反馈自定义 XYZ 瓦片加载不出来时，查阅 `references/third-party-imagery.md` 的「自定义瓦片服务常见问题排查」章节，以清单形式引导用户确认：(1) 瓦片地址是否可访问 (2) startLevel 是否匹配数据最小层级 (3) Y 坐标方向（`{y}` vs `{reverseY}`） (4) CORS 跨域。如果用户不确定最小层级，可让用户提供一个可访问的瓦片地址，逐级访问父瓦片（z-1, x//2, y//2）探测 startLevel。确认原因后再修改代码。

## 快速参考

### 0. 核心引擎

- `references/initialization.md` - 安装、项目搭建、静态资源配置、引擎初始化、百度地图适配器
- `references/engine.md` - Engine 引擎核心：配置项、场景管理、渲染控制、视野控制、时钟、生命周期

### 1. 数据管理

- `references/datasource.md` - DataSource 数据源基类、属性映射、数据过滤
- `references/datasource/geojson-datasource.md` - GeoJSON 数据源
- `references/datasource/json-datasource.md` - JSON 数据源
- `references/datasource/csv-datasource.md` - CSV 数据源
- `references/datasource/dataitem.md` - DataItem 数据项

### 2. 点对象与标签

- `references/simple-point.md` - SimplePoint 简单点（形状、描边、数据驱动）
- `references/effect-point.md` - EffectPoint 特效点（Fan、Bubble、Wave、Breath、Radar 等）
- `references/marker-types.md` - 标记类型（Icon 贴地/跳动/旋转、DOMPoint、EffectModelPoint）
- `references/circle.md` - Circle 圆形（屏幕空间渲染）
- `references/label.md` - Label 文本/图标标签
- `references/text.md` - Text 文本组件
- `references/cluster.md` - ClusterPoint 点聚合

### 3. 线与面

- `references/polyline.md` - Polyline 折线（屏幕/贴地、渐变、箭头、飞线）
- `references/simple-line.md` - SimpleLine 简单线
- `references/wall.md` - Wall 墙体/围栏（含动画）
- `references/polygon.md` - Polygon 多边形（填充/拉伸/边框/贴地/纹理）
- `references/pillar.md` - Pillar 柱体

### 4. 覆盖物

- `references/marker.md` - Marker 标记
- `references/popup.md` - Popup 弹出窗口
- `references/dom-overlay.md` - DOMOverlay DOM 覆盖物
- `references/ground-overlay.md` - GroundOverlay 贴地覆盖物（图片/Canvas/视频）

### 5. 追踪器

- `references/tracker.md` - 追踪器总览与生命周期
- `references/path-tracker.md` - PathTracker 路径追踪
- `references/object-tracker.md` - ObjectTracker 对象追踪
- `references/orbit-tracker.md` - OrbitTracker 轨道追踪

### 6. 编辑与测量

- `references/editor.md` - Editor 编辑器
- `references/measure.md` - Measure 测量工具

### 7. 3D 模型

- `references/model.md` - 3D 模型加载（SimpleModel/AnimationModel/LODModel/GeoInstancedMesh）
- `references/twin.md` - Twin 孪生车流（实时车流可视化、DataProvider 数据处理、车辆追踪）
- `references/mock-twin.md` - MockTwin 模拟车流（基于路线数据的车流模拟生成）

### 8. 材质与特效

- `references/materials.md` - 材质系统（WaterMaterial、ExtendMeshStandardMaterial 等）
- `references/easing-function.md` - 缓动函数（LINEAR、QUINTIC_IN_OUT、CUBIC_OUT）

### 9. 天空与天气

- `references/sky-weather.md` - 天空系统（DefaultSky/EmptySky/StaticSky/DynamicSky/PhysicalSky）和 DynamicWeather 天气

### 10. 热力图

- `references/heatmap.md` - Heatmap / Heatmap3D 热力图

### 11. 地图图层加载

- `references/imagery-tile-provider.md` - MapView 与影像瓦片加载（Baidu、Tianditu、Bing、OSM、Stadia）、全局 Key 配置
- `references/vector-tile-provider.md` - 矢量瓦片加载（Baidu、百度车道级、Mapbox、GeoJSON）和百度路况
- `references/third-party-imagery.md` - 第三方图层接入（WMS、WMTS、XYZ）和自定义瓦片排查
- `references/terrain-tile-provider.md` - 地形瓦片加载（Cesium、平面地形）
- `references/tile-mask.md` - TileMask 瓦片掩膜（按区域裁剪瓦片图层显示）

### 12. LBS 位置服务

- `references/services.md` - 位置服务总览、AK 配置、数据源切换、坐标转换
- `references/geocoder.md` - Geocoder 地理编码与逆地理编码
- `references/search-autocomplete.md` - LocalSearch POI 搜索与 AutoComplete 输入提示
- `references/route-planning.md` - 驾车/步行/骑行/公交路线规划
- `references/boundary-district.md` - Boundary 行政区边界与 DistrictLayer 行政区图层

### 13. 3DTiles 加载

- `references/3dtiles-loading.md` - 3D Tiles 加载（Default3DTiles、开挖与压平）

### 14. GIS 分析

- `references/gis-analysis.md` - 通视、天际线、淹没、坡度、视域、3DTiles 体积分析

### 15. 基础概念

- `references/common/coordinate-system.md` - 坐标系：Z-up、投影方式
- `references/common/event-binding.md` - 事件绑定模式
- `references/common/best-practices.md` - 最佳实践
- `references/common/faq.md` - 常见问题

## 关键注意事项

- **引擎初始化**：`new mapvthree.Engine(container, { map: { center: [lng, lat], range: meters } })`
- **坐标系**：Z-up（X-东、Y-北、Z-上），与 Three.js 默认 Y-up 不同
- **视野控制**：使用 `range`（相机距离，米）而非 zoom
- **属性赋值**：使用属性代理 `obj.color = value`，而非 `obj.setColor(value)`
- **MeasureType**：使用 `mapvthree.Measure.MeasureType`
- **图层设置**：通过 `MapView` 设置影像/矢量/地形提供者，而非 `engine.map`；矢量参数名是 `vectorProvider`，切换影像用 `mapView.setImageryProvider()`
- **默认底图**：Engine 未设置 `map.provider` 时会自动创建百度矢量底图；自行创建 MapView 作为底图时设置 `map: { provider: null }`，避免两层底图叠加
- **LBS 服务**：位于 `mapvthree.services` 命名空间，如 `new mapvthree.services.Geocoder()`
