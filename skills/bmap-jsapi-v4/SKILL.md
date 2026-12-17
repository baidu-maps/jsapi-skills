---
name: bmap-jsapi-v4
description: 用于开发、审查或排查使用百度地图 JavaScript API 4.0（v=4.0 加载器、全局 BMap 命名空间）的浏览器应用，覆盖地图初始化、覆盖物、事件与生命周期、控件、可视化图层、检索与地理编码、路线规划、定位、全景、视图动画和 TypeScript 类型；并包含两项专门能力：一是用内置的 BMapVisual 工具包快速生成地图可视化页面和数据大屏（发光点、光柱、涟漪、流光线、飞线、热力、3D 柱、分级设色、点聚合、电子围栏、立体体块、风场、发光轨迹与轨迹回放、镜头漫游、指标卡 / 排行榜 / 折线等面板）；二是个性化地图（底图样式），按新版个性化地图平台的配置规则生成样式配置 JSON，或使用样式 ID。当用户提到 JSAPI 4.0、BMap、百度地图 Web 开发、地图页面开发或排查地图报错，想做“地图大屏”“数据可视化地图”“地图特效”“一张图”“驾驶舱”“城市运行 / 物流 / 门店 / 园区 / 交通 / 气象 / 能源可视化”“运动轨迹 / 跑步骑行记录 / 车辆回放 / 车流”，或要只显示某个行政区、隐藏区外地图和标注、使用 MapMask、自定义底图配色、深色底图、隐藏兴趣点、个性化地图、setMapStyle、样式 ID 时使用。
---

# 百度地图 JavaScript API 4.0

## 核心原则

聚焦通过 `v=4.0` 加载器和全局 `BMap` 命名空间开发浏览器地图应用，不系统介绍其他版本。

任务分两类，产出都是标准的 4.0 页面，可以在同一张地图上混用：

- **原生开发**：在工程里接入地图、覆盖物、图层、服务，按「Reference 路由」读取对应专页。
- **可视化页面**：数据大屏、可视化 demo、炫酷特效（光柱、飞线、发光轨迹、电子围栏等）或“一句话生成可视化页面”，用 `assets/bmap-visual.js`（全局 `BMapVisual`），它把 4.0 的可视化图层和调好的特效封装成一行调用。

## 固定约束

- 加载地址使用 `https://api.map.baidu.com/api?v=4.0&ak=YOUR_BAIDU_MAP_AK`。
- 新代码使用全局 `BMap`，不要混用其他版本的命名空间和加载参数。
- 示例中的 `YOUR_BAIDU_MAP_AK` 需要替换为开发者自己的 AK；共享代码和日志中不要暴露真实密钥。
- 依赖 AK、在线服务、CORS、WebGL 或真实数据的结果需要在浏览器中验证。
- 创建监听器、覆盖物、控件、图层、服务渲染结果、动画、全景或 Map 时，同时给出对应的解绑、移除、取消或销毁路径；用 BMapVisual 生成的独立大屏页面例外，见 [visual-toolkit.md](references/visual-toolkit.md)。
- 底图样式不凭印象写：样式配置 JSON 的字段、取值和要素分类只用 [custom-map-style.md](references/custom-map-style.md) 及其完整配置专页里列出的。

## 工作流

1. 确认任务确实使用 `v=4.0` 和 `BMap`。
2. 判断任务类型：可视化页面先读 [visual-toolkit.md](references/visual-toolkit.md)，按其中的工作流程做；其余按下面的步骤做原生开发。
3. 只读取与需求直接相关的 reference；跨模块任务按“接入 → Map/几何 → 业务模块 → 生命周期 → 排障”加载。
4. 从 reference 选择满足需求的最小 API 组合。
5. TypeScript 安装、配置、类型报错或 `.d.ts` 补充任务同时读取 TypeScript 专页。
6. 检查版本参数、容器尺寸、异步状态、事件引用和资源清理。
7. 对网络和渲染相关结果进行真实浏览器验证。

## Reference 路由

### 接入与基础

| 任务 | 读取 |
|---|---|
| 页面加载、AK、同步/异步入口、空白地图 | [project-setup.md](references/project-setup.md) |
| Map 初始化、视野、交互、样式、旋转与倾斜 | [map-core.md](references/map-core.md) |
| 个性化地图（底图样式）：换配色、深色底图、隐藏兴趣点或文字、样式 ID、按描述生成样式配置 JSON | [custom-map-style.md](references/custom-map-style.md) |
| 个性化地图完整配置：按道路等级、要素类别、缩放级别分别设置，要素分类表，现成配色 | [custom-map-style-advanced.md](references/custom-map-style-advanced.md) |
| 控件主题、深色模式、主题变量 | [ui-version-and-theme.md](references/ui-version-and-theme.md) |
| Point、Pixel、Size、Bounds、坐标换算 | [coordinates-and-geometry.md](references/coordinates-and-geometry.md) |
| 事件监听、解绑、组件销毁 | [events-and-lifecycle.md](references/events-and-lifecycle.md) |
| 内置/自定义控件与右键菜单 | [controls-and-context-menu.md](references/controls-and-context-menu.md) |

### 覆盖物

| 任务 | 读取 |
|---|---|
| Marker、Icon、Symbol、拖拽与事件 | [marker.md](references/marker.md) |
| Label、InfoWindow、内容更新与关闭 | [label-and-info-window.md](references/label-and-info-window.md) |
| Polyline、Polygon、Rectangle、Circle 与编辑 | [vector-overlays.md](references/vector-overlays.md) |
| CustomOverlay、GroundOverlay、Prism、BezierCurve、PlaceDetail | [advanced-overlays.md](references/advanced-overlays.md) |

### 图层与可视化

| 任务 | 读取 |
|---|---|
| GeoJSON、GeoJSONParse、DOMLayer、地图文字 | [data-layers.md](references/data-layers.md) |
| MVT 矢量瓦片、样式与要素状态 | [mvt-layer.md](references/mvt-layer.md) |
| PointIcon、PointShape、Line、Fill 批量图层 | [visualization-layers.md](references/visualization-layers.md) |
| Heatmap、PointLayer、ClusterLayer、TrackLine、Icons 等扩展 API | [runtime-extended-apis.md](references/runtime-extended-apis.md) |
| Tile、XYZ、Raster、WMS、WMTS、Traffic、全景覆盖层 | [tile-and-service-layers.md](references/tile-and-service-layers.md) |
| 行政区边界与填色（Boundary、DistrictLayer）、只显示某个区县、隐藏区外底图和标注（MapMask） | [administrative-district.md](references/administrative-district.md) |

### 可视化页面与大屏

| 任务 | 读取 |
|---|---|
| 数据大屏、可视化页面、地图特效、轨迹回放、数据面板：BMapVisual 的工作流程、函数与参数、底图与配色 | [visual-toolkit.md](references/visual-toolkit.md) |
| 城市运行、全国业务网络、园区安防、同城配送、门店热力、台风监测、数字孪生、区域指标、运动轨迹的完整页面配方 | [visual-recipes.md](references/visual-recipes.md) |

产出是独立的可视化页面、大屏、demo，或要的是调好的特效时用 BMapVisual；在已有工程里接入单个原生图层、需要逐项控制图层参数，或用户明确不引入额外脚本时，读「图层与可视化」里的原生图层专页。

### 服务与视图

| 任务 | 读取 |
|---|---|
| LocalSearch、Autocomplete、Geocoder | [search-and-geocoding.md](references/search-and-geocoding.md) |
| 驾车、步行、骑行、公交与公交线检索 | [route-search.md](references/route-search.md) |
| Geolocation、LocalCity、Convertor | [geolocation-and-convertor.md](references/geolocation-and-convertor.md) |
| Panorama、PanoramaService、PanoramaLabel | [panorama.md](references/panorama.md) |
| ViewAnimation、关键帧与取消 | [view-animation.md](references/view-animation.md) |

### 工程集成

| 任务 | 读取 |
|---|---|
| `@baidumap/jsapi-v4-types`、全局类型、tsconfig、声明补充 | [typescript-integration.md](references/typescript-integration.md) |
| 性能、容器、坐标、瓦片、CORS、事件和内存排障 | [performance-and-troubleshooting.md](references/performance-and-troubleshooting.md) |

## 输出契约

- 先给结论，再给最小完整代码和必要说明。
- 在线服务先判断状态码与空结果；异步回调考虑组件已经卸载或请求已经过期。
- 清理顺序遵循”停止业务异步 → 解绑事件 → 移除子资源 → 销毁 Map”。
- 语法或类型检查通过不等于 AK、网络、CORS、WebGL 和在线数据已经运行成功。

## Assets 资源

`assets/` 目录包含可视化工具包和模板：

| 文件 | 用途 |
|---|---|
| `bmap-visual.js` | BMapVisual 工具包源码，供离线或内网使用 |
| `visual-template.html` | 可视化页面骨架模板 |

**引用方式**：

- **CDN（推荐）**：`https://jsapi-demo.bj.bcebos.com/bmap-visual/2.0.0/bmap-visual.min.js`
- **本地**：将 `assets/bmap-visual.js` 复制到项目目录，用相对路径引用

生成独立大屏页面时默认用 CDN，单个 html 文件即可运行；用户明确要求离线或内网可用时，再改用本地引用。

## 常见错误

- 混用其他版本的加载参数、命名空间或示例。
- 根据类名猜测构造参数、事件或清理方法。
- 把类型检查通过当成浏览器运行成功。
- 用匿名函数分别注册和移除同一个事件。
- 只添加覆盖物或图层，不保存引用并移除。
- 忽略异步服务的失败状态、空结果或迟到回调。
- 把 `setTheme()`（控件与面板配色）和 `setMapStyle()`（底图样式）混为一谈。
- 做大屏时自己写 WebGL 着色器或用 Marker 堆大量点，而不是用 BMapVisual。
