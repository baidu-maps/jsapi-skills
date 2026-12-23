# 路线规划服务

`mapvthree.services` 下提供四种路线规划：`DrivingRoute`（驾车）、`WalkingRoute`（步行）、`RidingRoute`（骑行）、`TransitRoute`（公交）。它们共享同一套搜索、渲染和面板接口。总览见 [services.md](./services.md)。

> **前置条件：** 百度数据源需要 `mapvthree.BaiduMapConfig.ak`，未设置会报 `BaiduMapConfig.ak is not set`。项目里已设置就复用；没有设置时询问用户提供自己的 AK，不要猜测或借用其他服务的 key。天地图数据源需要 `mapvthree.TiandituConfig.tk`。

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const route = new mapvthree.services.DrivingRoute(options);
```

## 数据源支持

| 服务 | 百度 | 天地图 | 途经点 |
|------|:----:|:------:|:------:|
| DrivingRoute | Yes | Yes | Yes |
| TransitRoute | Yes | Yes | - |
| WalkingRoute | Yes | - | - |
| RidingRoute | Yes | - | - |

DrivingRoute 和 TransitRoute 可用 `apiSource` 指定数据源，或通过 `mapvthree.services.setApiSource()` 全局切换。

## 公共构造参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `apiSource` | string | 仅 DrivingRoute / TransitRoute，`'baidu'` 或 `'tdt'` |
| `renderOptions.engine` | Engine | 传入后自动把路线折线和起终点标记画到地图上 |
| `renderOptions.autoViewport` | boolean | 搜索完成后调整视野以包含整条路线 |
| `renderOptions.panel` | string \| HTMLElement | 路线详情面板容器（元素或 ID），会渲染距离、耗时和分段说明 |
| `onSearchComplete` | Function | 搜索完成回调，参数为结果对象；失败时为 `null` |
| `onPolylinesSet` | Function | 折线渲染完成回调 |
| `onMarkersSet` | Function | 标记渲染完成回调 |
| `onResultsHtmlSet` | Function | 面板 HTML 渲染完成回调 |

## 公共方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `search(start, end, opts?)` | Promise\<Object\> | 搜索路线。每次调用会先清除上一次结果 |
| `getResult()` | Object \| null | 最近一次搜索结果 |
| `clearResults()` | void | 清除结果、地图上的折线和标记、面板内容 |
| `renderPanel(result)` | void | 手动把结果渲染到 panel |

### search 参数

| 参数 | 类型 | 说明 |
|------|------|------|
| `start` | `[lng, lat]` / `Vector2` / `Vector3` / string | 起点 |
| `end` | `[lng, lat]` / `Vector2` / `Vector3` / string | 终点 |
| `opts.waypoints` | Array | 途经点坐标数组，仅 DrivingRoute 支持 |

起终点传地名字符串时，需要已传入 `renderOptions.engine`：服务会先用 LocalSearch 搜索候选点，在地图上展示供用户选择，选定后再规划路线；用户取消时 `search` 返回 `null`。

## 搜索结果结构

```javascript
{
    distance: 12345,        // 总距离（米）
    duration: 1800,         // 总耗时（秒）
    start: { title, point },  // point 为 Vector3
    end: { title, point },
    waypoints: [ { point, ... } ],
    steps: [ ... ],         // 分段信息
    paths: [ [[lng, lat], ...] ],         // 主路线折线坐标
    walkingPaths: [ [[lng, lat], ...] ],  // 步行段折线坐标（公交方案中的步行，步行路线也放在这里）
    type: ...,
}
```

TransitRoute 的 `steps` 元素分两类：
- 步行段：`{ distance, points }`
- 公交段：`{ title, distance, points, stops: [上车站, 下车站], numViaStops, type }`，站点为 `{ title, point }`

## 策略参数 policy

`policy` 未出现在类型声明里，但实现会把它透传给百度路线规划服务（数值参数，没有导出常量）。

DrivingRoute（百度数据源）：

| 值 | 说明 |
|----|------|
| `0` | 默认推荐 |
| `2` | 距离最短 |
| `3` | 不走高速 |
| `4` | 高速优先 |
| `5` | 躲避拥堵 |
| `6` | 少收费 |
| `7` | 躲避拥堵且高速优先 |
| `8` | 躲避拥堵且不走高速 |
| `9` | 躲避拥堵且少收费 |
| `10` | 躲避拥堵、不走高速且少收费 |
| `11` | 不走高速且少收费 |

TransitRoute（百度数据源，市内）：

| 值 | 说明 |
|----|------|
| `0` | 推荐 |
| `1` | 少换乘 |
| `2` | 少步行 |
| `3` | 不坐地铁 |
| `4` | 时间短 |
| `5` | 地铁优先 |

TransitRoute 另有 `intercityPolicy`、`transitTypePolicy` 用于跨城方案，同样透传给服务端。

```javascript
const route = new mapvthree.services.DrivingRoute({
    renderOptions: { engine, autoViewport: true },
    policy: 5,  // 躲避拥堵
});
```

## 渲染行为

传入 `renderOptions.engine` 后：
- `paths` 用浅蓝色 Polyline（`flat: true`）绘制，`walkingPaths` 用绿色 Polyline 绘制，线宽 6 像素，关闭深度测试。
- 起点、终点、途经点使用内置标记图标；TransitRoute 还会在上下车站添加站点标记。
- `autoViewport: true` 时调用 `engine.map.setViewport()` 适配路线范围。

## 示例

### 驾车（带途经点）

```javascript
const route = new mapvthree.services.DrivingRoute({
    renderOptions: {
        engine,
        autoViewport: true,
        panel: 'route-panel',
    },
    onSearchComplete(result) {
        if (result) {
            console.log('距离(米):', result.distance, '耗时(秒):', result.duration);
        }
    },
});

await route.search(
    [116.33297, 39.99932],
    [116.36181, 39.86875],
    { waypoints: [[116.37, 39.91]] }
);
```

### 步行 / 骑行

```javascript
const walking = new mapvthree.services.WalkingRoute({
    renderOptions: { engine, autoViewport: true },
});
const walkResult = await walking.search([116.404, 39.915], [116.414, 39.925]);

const riding = new mapvthree.services.RidingRoute({
    renderOptions: { engine, autoViewport: true },
});
await riding.search([116.404, 39.915], [116.414, 39.925]);
```

### 公交 + 面板

```javascript
const transit = new mapvthree.services.TransitRoute({
    renderOptions: {
        engine,
        autoViewport: true,
        panel: document.getElementById('route-detail'),
    },
    policy: 1,  // 少换乘
});

const result = await transit.search([116.33297, 39.99932], [116.36181, 39.86875]);
result?.steps.forEach(step => {
    if (step.stops) {
        console.log('乘坐', step.title, '从', step.stops[0].title, '到', step.stops[1].title);
    } else {
        console.log('步行', step.distance, '米');
    }
});
```

### 使用地名

```javascript
const route = new mapvthree.services.WalkingRoute({
    renderOptions: { engine, autoViewport: true },
});
// 弹出候选点让用户选择后再规划
route.search('北京大学', '清华大学');
```

### 只取数据不渲染

```javascript
const route = new mapvthree.services.DrivingRoute();   // 不传 engine
const result = await route.search([116.33, 39.99], [116.36, 39.86]);
// 用 result.paths 自行绘制，参见 polyline.md
```

## 注意事项

1. **坐标系**：百度数据源使用 BD09，天地图使用 CGCS2000，传入坐标需与数据源一致。
2. **途经点**：只有 DrivingRoute 支持 `waypoints`。
3. **方案数量**：结果对象只包含一个方案，没有多方案列表。
4. **面板滚动**：设置 `panel` 后，面板会阻止滚轮事件冒泡到地图，滚动面板不会缩放地图。
5. **清理**：`clearResults()` 会同时移除折线、标记和面板内容；再次 `search()` 也会自动清理旧结果。
