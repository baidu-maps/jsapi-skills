# BMapVisual 可视化工具包

## 何时读取

做地图大屏、数据可视化页面、地图特效、轨迹回放时读取，写代码前必读。`assets/bmap-visual.js` 把 JSAPI 4.0 的可视化能力封装成**一行一个**的函数，挂在全局 `BMapVisual` 上：特效、内置图层、交互、面板都在里面。做法是：定底图 → 定位置 → 准备数据 → 叠图层 → 加面板。**不要自己写着色器**。

只用本页列出的函数和参数，表里没列的参数不存在。参数表里括号内为默认值，"主色"指 `createMap` 的 `accent`。完整场景见 [场景配方](visual-recipes.md)。

## 工作流程

**步骤 1**: 在目标目录新建 `.html`，以 `assets/visual-template.html` 为骨架。

**步骤 2**: 引入工具包，**默认用 CDN**，生成的页面只有一个 html 文件：

```html
<script src="https://jsapi-demo.bj.bcebos.com/bmap-visual/2.0.0/bmap-visual.min.js"></script>
```

只有用户明确要求离线 / 内网可用时，才把 `assets/bmap-visual.js` 复制到 html 同目录，改用 `<script src="./bmap-visual.js">`。

**步骤 3**: AK：用户提供了就替换 `YOUR_BAIDU_MAP_AK`；没提供就保留占位，并提醒用户替换。

**步骤 4**: 定底图样式和主色，写法见「底图与配色」。

**步骤 5**: 需求接近 [场景配方](visual-recipes.md) 里的某个配方时，以配方为基础修改。

**步骤 6**: 需求里有可视化以外的地图功能（例如"搜索框 + 结果打点 + 热力"）时，可视化部分用工具包，其余部分在同一张地图上写 4.0 原生代码：`createMap` 返回的就是 `BMap.Map`。原生部分先读 SKILL.md 路由到的 reference，不要凭类名猜参数。

**步骤 7**: 写完告诉用户：浏览器直接打开该 html 即可（或 `npx serve .`）。

## 最小示例

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: C.上海, zoom: 12, tilt: 55, accent: '#00e5ff',
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0B1B2B', water: '#061320', green: '#0E2334', landuse: '#0E2132'},
        road: {color: '#15304A'}, building: {color: '#12293D'},
        label: {textColor: '#6F9BC4'}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#061320'}
    }
});
var stores = K.randomPoints(C.上海, 300, 0.3).map(function (p, i) {
    return {lnglat: p, name: '门店' + i, 销售额: Math.round(p[2] * 5000)};
});
K.glowPoints(map, stores, {size: 10, popup: true});
K.panel({title: '上海门店分布（模拟数据）', left: [{label: '门店数', value: stores.length, unit: '家'}]});
```

## 能力一览

| 想表达 | 用这个 |
| --- | --- |
| 海量位置分布 | `glowPoints` 发光呼吸点、`twinkle` 星点闪烁、`points` 形状点、`heat` 热力、`cluster` 点聚合、`gridBars` 网格热力柱 |
| 重点位置、告警 | `beams` 光柱、`ripple` 涟漪、`particles` 上升粒子、`icons` 图标或文字气泡、`labels` 文字 |
| 数值对比 | `bars` 3D 柱（可分段堆叠）、`beams`（第三个值当高度）、`choropleth` 分级设色面 |
| 轨迹 | `trail` 发光轨迹（跑步骑行、单车回放，可按配速 / 速度着色）、`trails` 多条轨迹（车流、骑手群）、`track` 带车辆图标的回放、`routePath` 取真实道路 |
| 路线、流向 | `flowLine` 流光线、`movers` 移动光点（车流、骑手、无人机）、`lines` 普通线 / 虚线 |
| 两地关系 | `flyLines` 飞线（弧线；`mode:'path'` 沿路径流动） |
| 区域、范围 | `wall` 电子围栏、`pulseArea` 呼吸面、`extrude` 立体体块（楼宇、地块）、`spread` 扩散圈、`radar` 雷达 |
| 气象、流场 | `windFlow` 风场 / 涡旋（台风）、`weather` 雨雪 |
| 镜头 | `tour` 环绕或关键帧飞行、`fitView` 视野适配 |
| 信息展示 | `panel` 标题 + 指标卡 / 排行榜 / 折线 / 柱状 / 环形 / 事件流 / 图例，`showPopup` 弹窗 |

## 通用约定

- 坐标写 `[lng, lat]`（BD09）。**数据可以是对象**：点写 `{lnglat: [lng, lat], name: '朝阳门店', 销售额: 3200}`，线写 `{path: [...]}`，面写 `{ring: [...]}`；对象字段会原样出现在点击回调和弹窗里。
- 每个函数返回图层：`layer.setVisible(false)` 隐藏，`map.removeLayer(layer)` 移除，换数据见「更新数据」。
- `popup` / `onClick` / `tooltip` 三个交互参数除 `heat`、`windFlow`、`weather` 外所有图层通用，见「交互」。
- 独立的大屏 html 随页面关闭释放，不要求写销毁代码；嵌进单页应用的组件时，卸载前停掉 `tour`、定时器，`map.removeLayer` 各图层，再 `map.destroy()`。

## 设计口诀

- **深色底图 + 发光**：大屏默认深色底图，正式汇报可用浅色底图，写法见「底图与配色」。
- **一主多辅**：1 个主角（光柱、飞线、体块、热力选一），2~3 个配角，别把 10 种效果堆一起。
- **3D 效果必须倾斜**：用了 `beams` / `wall` / `extrude` / `bars` / `gridBars` / `particles` / `flyLines` 时 `tilt` 设 50~65。
- **有自己的标注时关底图文字**：用了 `labels` / `icons` 时，底图样式里写 `label: {visible: false}`。
- **热力不要盖住主角**：撒点 1000~3000；与 `beams` 同用时热力 `opacity` 设 0.5~0.6。
- 想让画面动起来：最后加 `K.tour(map, 'orbit')`。
- **轨迹要贴路**：没有真实 GPS 数据时，先用 `routePath` / `routePaths` 按起终点取真实道路，不要随手编折线（会穿楼过河，看起来粗糙）。轨迹类场景对照「轨迹」一节选函数。

## 尺度对照

zoom 和各种米、度的取值最容易错，按场景查表。

| 场景 | zoom | 撒点范围（度） | beams 高度（米） | spread / radar 半径（米） | wall 高度（米） | extrude 高度（米） | movers 速度（米/秒） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 全国 | 5~6 | 10~20 | 200000~600000 | 100000~300000 | 不建议 | 不建议 | 50000 |
| 省 | 7~8 | 2~5 | 30000~100000 | 20000~60000 | 5000~20000 | 不建议 | 8000 |
| 城市 | 11~12 | 0.2~0.4 | 800~3000 | 2000~5000 | 500~1500 | 300~1500 | 600 |
| 区县 | 13 | 0.05~0.1 | 300~1000 | 800~2000 | 200~600 | 150~600 | 250 |
| 景区 / 商圈 / 园区 | 15~16 | 0.01~0.03 | 300~800 | 200~600 | 60~200 | 30~200 | 60 |
| 街区 / 单栋楼 | 17~18 | 0.002~0.008 | 30~120 | 50~200 | 20~60 | 10~80 | 15 |

## 底图与配色

底图用新版个性化地图，工具包不内置底图模板。`createMap` 的 `style` 传样式 ID 或配置 JSON，配置规则见 [个性化地图](custom-map-style.md)：

- 用户给了样式 ID：`style: '样式 ID'`。样式 ID 看不出明暗，按深色处理；浅色样式要加 `dark: false`。
- 用户没给：按场景写一份简易配置。不传 `style` 时用的是没调过色的深色基础模板。
- 深浅自动判断：配置里写了陆地色就看陆地色的明暗，没写看 `template`（`dark` 为深色，其余为浅色）；`dark` 参数可以强制指定。深色底图上发光效果用叠加混合、面板和文字用深色系；浅色底图上自动改成普通混合和浅色面板。
- 底图没有变成配置的样子时，按 [个性化地图](custom-map-style.md) 的「事件或回调」和「常见错误」排查。

大屏底图的写法：

- `template: 'dark'`；陆地取和主色协调的极暗色（青蓝主色配深蓝底，金色主色配近黑底），水系与陆地色差要小。
- 道路只比陆地亮一档。底图道路太亮会和流光线、轨迹抢。
- 隐藏兴趣点和公共交通：`poi: {visible: false}, transit: {visible: false}`。
- 用了 `labels` / `icons` 自己标注时，隐藏底图全部文字和图标：`label: {visible: false}`；保留底图文字时，用 `label.textColor` 换成和底色同色系、亮度适中的颜色，别让地名比数据还亮。
- 大屏都带倾斜，要写 `sky.color`（取水系色或比陆地更暗的颜色）；不写就是基础模板预设的天空色。
- 只留行政区名、去掉路名和其他文字，简易配置做不到，要用完整配置：规则里写 `{id: 'all', label: {visible: false}, icon: {visible: false}}` 和 `{id: 'administrative', label: {visible: true}}`，规则见 [完整配置规范](custom-map-style-advanced.md)。
- 正式汇报的浅色风格：`style: {mode: 'simple', template: 'light', poi: {visible: false}}`。

`accent` 是主色，特效和面板没指定颜色时用它。常用搭配：

| 色调 | 适合 | 主色 accent | 辅色 | 告警色 | 底图配置见配方 |
| --- | --- | --- | --- | --- | --- |
| 科技蓝 | 通用，默认选它 | `#00e5ff` | `#3dffb5`、`#ffd400` | `#ff5a1f` | 城市运行大屏 |
| 赛博紫 | 更炫 | `#ff3df2` | `#00e5ff`、`#ffd400` | `#ff004c` | 全国业务网络 |
| 夜景金 | 夜景 | `#ffb547` | `#ffd98a`、`#00e5ff` | `#ff4d4f` | 同城配送路线 |
| 极光绿 | 环保、能源 | `#3dffb5` | `#00e5ff`、`#b5ff3d` | `#ffb547` | 园区安防 |
| 浅色 | 正式汇报 | `#2a6cf6` | `#13998a`、`#e39a1f` | `#e2453a` | 上文浅色风格 |

## 地图与镜头

| 函数 | 参数（默认值） | 说明 |
| --- | --- | --- |
| `createMap(id, opt)` | center（`[116.404, 39.915]`）, zoom（`12`）, tilt（`0`）, heading（`0`）, style（深色基础模板）, accent（`'#00e5ff'`）, dark（按 style 判断） | 返回 `BMap.Map`，可继续使用 JSAPI 原生能力；style、accent、dark 见「底图与配色」 |
| `setStyle(map, style, opt)` | accent（保持原主色）, dark（按 style 判断） | 运行时换底图样式，style 写法同 `createMap`；已创建的发光图层不会跟着切换混合方式，深浅互换后要重建图层 |
| `tour(map, frames, opt)` | duration（关键帧数 × `4000`，orbit 为 `30000`）毫秒, delay（`0`）, loop（`true`） | frames 传 `'orbit'` 环绕当前中心，或 `[{center, zoom, tilt, heading}, ...]`；返回 `{stop()}`；用户拖动地图即停 |
| `fitView(map, data, opt)` | margins（`[90, 240, 40, 240]`）px | 视野调整到能看全这些点 / 线 / 面，默认给左右面板留出空间 |

## 特效

均基于 `WebGLCustomLayer`，着色器已调好。

| 函数 | 参数（默认值） | 说明 |
| --- | --- | --- |
| `glowPoints(map, points, opt)` | color（`'#00e5ff'`）, size（`14`）px, breath（`true`）, zIndex（`15`） | 发光呼吸点，10 万级；color 可为数组（按点轮流取）；点的权重（第三个值或 `weight` 字段，0~1）决定大小 |
| `twinkle(map, points, opt)` | color（`'#ffd400'`）, size（`3`）px, duration（`6`）秒, zIndex（`14`） | 星点闪烁，十几万点此起彼伏地闪；适合全国网点、夜景灯光 |
| `ripple(map, points, opt)` | color（`'#ff5a1f'`）, size（`60`）px, duration（`2.5`）秒, zIndex（`20`） | 涟漪波纹，适合告警点，建议 ≤ 50 个 |
| `beams(map, points, opt)` | color（`'#00e5ff'`）, height（`[800, 3000]`）米, width（`4`）px, duration（`2`）秒, base（`0.5`）, trail（`0.35`）, zIndex（`30`） | 光柱，亮光上窜，建议 ≤ 200 个。高度规则：点的第三个值（或 `height` 字段）> 1 当高度（米）；0~1（或 `weight`）当权重在 height 区间插值；都没有则随机 |
| `particles(map, centers, opt)` | radius（`500`）米, height（radius × 2）米, count（`300`）, color（主色）, size（`4`）px, swirl（`0.6`）圈, zIndex（`28`） | 从地面盘旋升起的光粒，表达热度升腾、能量汇聚；swirl 为 0 时直上 |
| `flowLine(map, paths, opt)` | color（`'#00e5ff'`）, gradient（`false`）, width（`8`）px, style（`'flow'`）, gap（flow `120`，arrow `60`）px, speed（`80`）px/秒, zIndex（`10`） | 流光线；`style:'arrow'` 流动箭头；color 数组 + `gradient:true` 沿线渐变，否则多条线轮流取色；speed 为 0 静止 |
| `movers(map, paths, opt)` | color（`'#00e5ff'`）, count（`3`）每条线, speed（`300`）米/秒, size（`7`）px, trail（speed × 1.2）米, altitude（`0`）米, loop（`true`）, zIndex（`22`） | 带拖尾的光点沿路线跑，表达车流、骑手、地铁；altitude > 0 变成离地飞行（无人机、航线） |
| `wall(map, rings, opt)` | color（主色）, height（`300`）米, flow（`true`）, closed（`true`）, zIndex（`25`） | 电子围栏（发光墙），自动闭合；flow 为墙上上升的扫描纹 |
| `extrude(map, items, opt)` | color（主色，可为数组）, height（`100`）米, opacity（`0.85`）, grow（`1.5`）秒, zIndex（`24`） | 立体体块：多边形按高度拉伸，侧面渐变、顶边亮线、扫描光带；每项可写 `{ring, height, color, name}`；grow 为生长入场动画，0 关闭；不支持带洞多边形 |
| `pulseArea(map, items, opt)` | color（主色，可为数组）, duration（`3`）秒, alpha（`[0.12, 0.45]`）, strokeWidth（`2`）px, zIndex（`6`） | 呼吸面：区域填充明暗呼吸 + 描边，高亮管控区、商圈 |
| `spread(map, centers, opt)` | radius（`3000`）米, color（主色）, duration（`3`）秒, zIndex（`5`） | 贴地扩散圈，表达影响范围；centers 为一个 `[lng, lat]` 或多个 |
| `radar(map, centers, opt)` | radius（`3000`）米, color（主色）, speed（`1.5`）弧度/秒, zIndex（`5`） | 雷达扫描 + 距离环 |
| `windFlow(map, center, opt)` | radius（`20000`）米, mode（`'wind'`）, direction（`30`）度, speed（radius / 6）米/秒, trail（`1.2`）秒, count（`1500`）, color（主色）, size（`2.5`）px, zIndex（`16`） | 风场流线；`mode:'vortex'` 为向中心卷入的涡旋（台风）；direction 0 向东、90 向北；无交互、无 updateData。单层是均匀圆盘，做台风要按半径从大到小叠 3~4 层、外暗内亮，云带另用 `heat` 沿螺旋撒点，写法见 [场景配方](visual-recipes.md)「台风气象监测」 |
| `weather(map, type, opt)` | type：`'rain'` / `'snow'`；intensity（`0.6`）, color（雨浅蓝白、雪白）, wind（`0.2`，-1~1） | 屏幕上方叠一层雨雪，不随地图移动；返回 `{stop(), setType(type), setIntensity(v)}` |

## 轨迹

轨迹类需求先按场景选函数，再决定数据从哪来。

| 场景 | 推荐写法 | 要点 |
| --- | --- | --- |
| 跑步 / 骑行 / 徒步记录 | `trail` + `values`（配速、心率、海拔） | 按数值着色、`kmMarks: 1` 标每公里、起终点自动标注；面板放配速折线 |
| 车辆 / 外卖骑手单条回放 | `track`（带车辆图标）或 `trail` + `follow: true` | 需要车辆图标用 `track`；要发光线头、按数值着色或倍速播放用 `trail` |
| 出租车 / 网约车车流、骑手群 | `trails` | 几十到几百条同时跑，默认“光绘”累积；`tail` 只留彗星尾巴 |
| 物流干线、航班航线 | `trails` + `altitude` 或 `flyLines` | 两点之间用 `flyLines`；有途经点的长路线用 `trails` |
| 道路车流氛围 | `movers` | 只要“路上有光点在跑”，不关心单条轨迹时用 |
| 赛事（马拉松、环城骑行） | `trail`（赛道）+ `trails`（选手）+ `ripple`（补给点） | 赛道用宽线 + `ahead: 0.35` 常显，选手用细线错开起跑 |
| 历史轨迹对比 | 多次 `trail`，每条一种颜色，`loop: false` | 用 `seek` 拖到同一进度对比 |

**数据要贴路**：随手编的坐标会“穿楼过河”，看起来粗糙。有起终点但没有真实轨迹时，先用 `routePath` / `routePaths` 取真实道路，再交给 `trail` / `trails`。真实 GPS 数据直接用。

| 函数 | 参数（默认值） | 说明 |
| --- | --- | --- |
| `trail(map, path, opt)` | color（主色）, gradient, values, colors（绿 → 黄 → 红）, min, max, width（`6`）px, glow（`true`）, ahead（`0.18`）, duration（`20`）秒, loop（`true`）, rest（`1.5`）秒, autoPlay（`true`）, markers（`true`）, startText（`'起点'`）, endText（`'终点'`）, kmMarks（`0`）, follow（`false`）, onProgress, headColor, headSize, altitude（`0`）, zIndex（`21`） | 单条发光轨迹，从起点逐步画出、线头发光。path 的点可写 `{lnglat, value}`，或另传等长的 `values`，有数值就按色带着色。`kmMarks: 1` 每公里标一次。`onProgress(info)` 约每 200ms 回调 `{progress, km, totalKm, value, index, lnglat}`，可接面板实时显示里程和配速。返回的图层另有 `play()` / `pause()` / `seek(0~1)` / `setRate(倍速)` / `getTotalKm()` |
| `trails(map, paths, opt)` | color（主色，可为数组）, gradient, values, colors, width（`3`）px, duration（`8`）秒, tail（`0`）米, ahead（`0.06`）, stagger（`true`）, loop（`true`）, head（`true`）, altitude（`0`）米, zIndex（`21`） | 多条轨迹同时跑，错开起跑。tail 为 0 时走过的线保留（光绘效果），设 300~1000 只留彗星尾巴。航线可设 altitude 几千米 |
| `routePath(map, stops, opt)` | mode（`'riding'`，可选 `'walking'` / `'driving'`） | 用 JSAPI 路线规划把途经点连成贴路的路线，返回 Promise，resolve `[[lng, lat], ...]`；失败路段退回直线 |
| `routePaths(map, groups, opt)` | mode, onEach(path, index) | 批量取路，groups 为 `[[起点, 终点], ...]` 或多组途经点；服务按 AK 限频，串行请求，每条约 0.4 秒，几十条以内为宜 |

```js
// 跑步记录：贴路 + 按配速着色 + 每公里标注 + 面板实时里程
var p = K.panel({title: '晨跑记录', left: [{label: '已跑距离', value: 0, unit: 'km'}]});
K.routePath(map, [[116.385, 40.012], [116.396, 40.028], [116.402, 40.015], [116.385, 40.012]], {mode: 'walking'})
    .then(function (path) {
        var pace = path.map(function (p, i) { return 5 + Math.sin(i / 20) * 0.6; });   // 真实数据换成实测配速
        K.trail(map, path, {values: pace, kmMarks: 1, duration: 15, onProgress: function (info) {
            p.update('left', 0, info.km);
        }});
    });
```

## 内置图层

直接使用 JSAPI 4.0 内置的可视化图层。

| 函数 | 参数（默认值） | 说明 |
| --- | --- | --- |
| `points(map, points, opt)` | shape（`'circle'`）, size（`8`）px, color（主色）, opacity（`0.9`）, strokeColor（`'rgba(255, 255, 255, 0.8)'`）, strokeWidth（`0`）px, zIndex（`17`） | 形状点（PointLayer），shape 可选 `'circle'` / `'square'` / `'triangle'` / `'diamond'`；size、color 可写 `function(item, index)` 按数据变化 |
| `icons(map, points, opt)` | icon 图片 url, size（`[24, 24]`）px, anchor（`'bottomCenter'`）, text `function(item, index)`, color（主色）, zIndex（`35`） | 图标点（PointLayer 图标模式）；给 text 时自动生成带描边的文字气泡（门店名、数值），此时 icon / size 无效 |
| `lines(map, paths, opt)` | color（主色）, width（`3`）px, style（`'solid'`）, dashArray（`[10, 6]`）px, opacity（`1`）, zIndex（`9`） | 线（PolylineLayer），style 可选 `'dashed'` / `'dotted'`；color、width 可写函数 |
| `choropleth(map, items, opt)` | colors（`'tech'`）, color, scale（`'quantile'`）, opacity（`0.6`）, strokeColor（`'rgba(255, 255, 255, 0.6)'`）, strokeWidth（`1`）px, onReady, zIndex（`3`） | 分级设色面（PolygonLayer）。scale 为 `'quantile'` 时按排名均匀分色（数值悬殊时也分得开），`'linear'` 按数值线性分色；items 为 `[{name: '海淀区', value: 120}]`（按名称自动取行政区边界）或 `[{ring, value, name}]`；colors 为色带数组或 `'tech'` / `'heat'` / `'cyber'` / `'green'`；给 color（固定色或函数）则不按数值上色；onReady(layer) 在边界取完后调用 |
| `flyLines(map, pairs, opt)` | mode（`'arc'`）, color（深色底图 `'rgba(255, 196, 70, 0.95)'`，浅色底图 `'rgba(42, 108, 246, 0.9)'`）, width（`3`）px, duration（`3`）秒, interval（`0.5`）, trailLength（`0.6`）, baseOpacity（`0.25`）, arcHeight（`0.3`，path 模式 `0`）, curvature（`0.15`）, zIndex（`12`） | 飞线（FlyLineLayer）。arc 模式 pairs 为 `[[起点, 终点], ...]`；`mode:'path'` 时 pairs 为多点路径，光点沿路径流动。**color 只能单色**，多种颜色就调用多次 |
| `heat(map, points, opt)` | radius（`25`）, unit（`'px'`）, max（按点数估算）, opacity（`0.75`）, gradient（蓝→青→绿→黄→红）, zIndex（`4`） | 热力（Heatmap）；权重取第三个值或 `weight` 字段；unit 为 `'m'` 时 radius 单位是米；无交互 |
| `bars(map, items, opt)` | color（主色）, size（`1500`）米, maxHeight（`20000`）米, edgeCount（`4`）, zIndex（`18`） | 3D 柱（BarLayer），items 为 `[{lnglat, value, name}]`；value 写数组即分段堆叠，此时 color 写同长度颜色数组；color 也可写 `function(item, index)`；edgeCount 30 以上接近圆柱 |
| `gridBars(map, points, opt)` | cellSize（`500`）米, maxHeight（cellSize × 12）米, colors（`'heat'`）, edgeCount（`4`）, zIndex（`18`） | 网格热力柱：把点按方格聚合，每格一根柱子，高度和颜色表示密度；点击弹窗显示该格的 value（权重和）与 count（点数） |
| `labels(map, items, opt)` | color（深色底图 `'#ffffff'`，浅色底图 `'#1f2a3a'`）, fontSize（`14`）, fontWeight（`'bold'`）, offset（`[0, -18]`）px, collides（`true`）, zIndex（`40`） | 文字（TextLayer），自动避让；items 为 `[{lnglat, text}]`，没有 text 时取 name；offset 正 y 向下 |
| `cluster(map, points, opt)` | color（主色）, radius（`60`）px, maxZoom（`16`）, pointColor（同 color）, pointSize（`8`）px, zIndex（`19`） | 点聚合（ClusterLayer），发光气泡显示数量，点击气泡自动放大；popup / onClick 只对单点生效 |
| `track(map, path, opt)` | color（主色）, passedColor（`'rgba(150, 150, 150, 0.6)'`）, width（`6`）px, duration（`20`）秒, loop（`true`）, follow（`false`）, autoStart（`true`）, icon（自动生成发光箭头）, iconSize（`[24, 32]`）, gradient, zIndex（`26`） | 轨迹回放（TrackLine），车辆沿线行驶，走过的路段变色；follow 镜头跟随；gradient 为颜色数组时线色沿轨迹渐变；返回的图层可调 `start()` / `pause()` / `resume()` / `stop()` |
| `boundary(name, callback)` | — | 取行政区边界，callback 收到 `[[[lng, lat], ...], ...]`，可直接传给 `wall` / `extrude` / `pulseArea` / `flowLine` |

## 交互

除 `heat`、`windFlow`、`weather` 外，所有函数的 opt 都支持：

| 参数 | 说明 |
| --- | --- |
| `popup` | `true`：点击后弹出信息卡，标题取 name / text / title 字段，其余数字和文字字段逐行列出；函数：`function(item, index)` 返回 html 字符串或 `{title, rows: [['标签', 值], ...]}` |
| `onClick` | `function(item, index)`，item 是传入的那条数据原样返回 |
| `tooltip` | `function(item, index)` 返回悬停时显示的文字 |
| `pickTolerance` | 特效图层的点击容差 px，默认按效果大小估算（点类约 10~20，线类为线宽一半 + 4） |

```js
K.beams(map, sites, {
    popup: function (d) { return {title: d.name, rows: [['告警', d.告警 + ' 起'], ['负责人', d.负责人]]}; },
    tooltip: function (d) { return d.name; },
    onClick: function (d) { p.update('right', 0, d.告警); }
});
```

手动弹窗：`K.showPopup(map, [lng, lat], html)`，关闭：`K.hidePopup(map)`。点击地图空白处会自动关闭弹窗。

## 更新数据

```js
var layer = K.glowPoints(map, data);
setInterval(function () {
    fetch('/api/devices').then(function (r) { return r.json(); }).then(function (list) {
        layer.updateData(list);
    });
}, 5000);
```

面板同步用 `p.update(...)`。`windFlow` 没有 `updateData`；`weather` 用返回对象的 `setType` / `setIntensity`。

## 面板

`K.panel(opt)` 生成顶部标题、右上角时钟和左右两列卡片，返回 `{update(side, index, value)}`。

| 参数（默认值） | 说明 |
| --- | --- |
| title, subtitle | 标题、副标题 |
| clock（`true`） | 右上角时钟，有 title 时才显示 |
| left, right | 卡片数组，按顺序从上往下排，每列最多放 4~5 张 |

卡片按 `type` 区分：

| type | 写法 | `update` 传什么 |
| --- | --- | --- |
| `stat`（默认） | `{label: '在线车辆', value: 12860, unit: '辆', trend: 3.2}`，trend 为涨跌百分比（可省略） | 新数值 |
| `rank` | `{type: 'rank', label: '区域排行', items: [{name, value}], unit: '单', max: 5}`，自动按 value 降序 | 新 items |
| `line` | `{type: 'line', label: '近 12 小时客流', data: [3, 5, 8], labels: ['08', '14', '20'], unit: '万人'}`；data 写 `[[...], [...]]` 为多条线 | 新 data |
| `bars` | `{type: 'bars', label: '分时告警', items: [{name: '8时', value: 6}]}` | 新 items |
| `ring` | `{type: 'ring', label: '完成率', value: 86, unit: '%'}`，value 为 0~100 | 新数值 |
| `list` | `{type: 'list', label: '实时事件', items: [{time: '10:21', text: '…', level: 'warn'}], max: 5}`，level 为 `'info'` / `'warn'` / `'danger'` | 单条事件（插到最前）或整组数组 |
| `legend` | `{type: 'legend', label: '图例', items: [{color: '#3dffb5', text: '在线'}]}`；色带写 `ramp: ['#2b5bd7', '#ff004c'], min: 0, max: 100` | 新 items |

```js
var p = K.panel({
    title: '城市运行一张图', subtitle: 'CITY OPERATION（模拟数据）',
    left: [
        {label: '在线设备', value: 4000, unit: '台', trend: 2.1},
        {type: 'line', label: '近 12 小时客流', data: [3, 5, 4, 6, 8, 12, 15, 13], unit: '万人'},
        {type: 'rank', label: '区域排行', items: [{name: '黄浦', value: 860}, {name: '静安', value: 710}]}
    ],
    right: [
        {type: 'ring', label: '道路通畅率', value: 86},
        {type: 'list', label: '实时事件', items: [{time: '10:21', text: '人民广场客流超阈值', level: 'warn'}]},
        {type: 'legend', label: '图例', items: [{color: '#00e5ff', text: '在线设备'}, {color: '#ff5a1f', text: '告警'}]}
    ]
});
p.update('right', 1, {time: '10:30', text: '新事件', level: 'danger'});
```

## 演示数据

| 函数 | 说明 |
| --- | --- |
| `randomPoints(center, count, spread（0.2）)` | 中心附近随机点 `[[lng, lat, 权重], ...]`，越靠近中心权重越高；spread 单位为度，取值见「尺度对照」 |
| `randomPath(start, steps（8）, stepLen（0.01）)` | 从起点出发、像沿街道行驶的随机折线；stepLen 单位为度，0.01 约 1 公里 |
| `CITIES` | 32 个城市的 BD09 坐标，用法 `K.CITIES.上海` |

`CITIES` 内置：北京 上海 广州 深圳 杭州 成都 重庆 武汉 西安 南京 天津 苏州 郑州 长沙 沈阳 青岛 哈尔滨 昆明 乌鲁木齐 拉萨 兰州 厦门 海口 福州 南宁 贵阳 合肥 济南 石家庄 太原 长春 呼和浩特。

其他地点自己写 BD09 坐标，并提醒用户坐标是估计值。行政区用 `choropleth` 直接写区名，或 `K.boundary('海淀区', cb)` 取边界，不要手写边界坐标。

## 禁止事项

- 不要用 `BMap.Marker` 堆大量点（慢），点多时用 `glowPoints` / `points` / `cluster` / `heat`。
- 不要直接写 `BMap.WebGLCustomLayer` 着色器，除非用户明确要求本工具包没有的定制特效。
- 不要在浅色底图上大量用 `beams` / `twinkle` / `particles`（浅底图上发光不明显）。
- 不要把 `bmap-visual.js` 内容粘贴进 html，保持外链引用（CDN 或同目录文件）。
- 页面里的模拟数据要在标题或面板里注明"模拟数据"。
- 底图样式使用样式 ID 或配置 JSON，不要写 `featureType` / `elementType` / `stylers` 数组。
