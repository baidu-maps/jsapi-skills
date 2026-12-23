# GIS 空间分析

MapV-Three 提供以下空间分析对象，都在顶层导出，需要先 `engine.add()` 才能工作：

| 类 | 用途 |
|----|------|
| `SightAnalysis`（别名 `SightLine`） | 通视分析：观察点到目标点是否被遮挡 |
| `SkylineAnalysis` | 天际线分析：当前视角下建筑/地形与天空的分界线 |
| `FloodAnalysis` | 淹没分析：多边形区域内水面上涨动画 |
| `SlopeAnalysis` | 坡度分析：按坡度角着色 |
| `ViewShedAnalysis` | 可视域分析：视锥范围内可见 / 被遮挡区域 |
| `Tiles3DVolumeAnalysis` | 3DTiles 填挖方分析：面积与体积计算 + 开挖可视化 |

瓦片掩膜 `TileMask` 见 [tile-mask.md](./tile-mask.md)。

```javascript
import * as mapvthree from '@baidumap/mapv-three';
```

通视、可视域、坡度、填挖方分析依赖场景里已有的几何体（地形、3DTiles、拉伸面等），请等数据加载完成再调用 `build()`。

---

## 1. 通视分析 SightAnalysis

判断观察点到一组目标点的视线是否被遮挡，可见段画绿色，被遮挡段画红色。坐标为 `[经度, 纬度, 高度]`，高度单位米。无构造参数。

```javascript
const sightline = engine.add(new mapvthree.SightAnalysis());
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `viewPoint` | number[] | - | 观察点 `[lng, lat, height]` |
| `distanceBias` | number | `0.1` | 起点附近忽略的距离（米），避免射线打到观察点所在物体 |
| `visibleColor` | string | `'green'` | 可见段颜色 |
| `invisibleColor` | string | `'red'` | 遮挡段颜色 |
| `occlusionPoints` | any[] | 只读 | 遮挡点列表 |
| `targetPoints` | `{name, position}[]` | 只读 | 目标点列表 |

### 方法

| 方法 | 参数 | 说明 |
|------|------|------|
| `addTargetPoint(target)` | `number[]` 或 `{position: number[], name?: string}` | 添加目标点 |
| `removeTargetPoint(nameOrIndex)` | string \| number | 按名称或索引移除 |
| `removeAllTargetPoints()` | - | 清空目标点 |
| `build()` | - | 执行分析，每次全量重新检测 |
| `close()` | - | 关闭分析并清理结果 |

### 示例

```javascript
// 场景中的建筑
const polygon = engine.add(new mapvthree.Polygon({
    extrude: true,
    vertexHeights: true,
    vertexColors: true,
}));
const dataSource = await mapvthree.GeoJSONDataSource.fromURL('data/geojson/polygon.geojson');
dataSource.defineAttribute('color', () => Math.random() * 0xffffff);
dataSource.defineAttribute('height', () => 10 + Math.random() * 40);
polygon.dataSource = dataSource;

// 通视分析
const sightline = engine.add(new mapvthree.SightAnalysis());
sightline.viewPoint = [103.756, 29.604, 50];
sightline.addTargetPoint({ position: [103.757, 29.607, 0], name: '目标1' });
sightline.addTargetPoint({ position: [103.758, 29.605, 0], name: '目标2' });
sightline.addTargetPoint([103.755, 29.606, 10]);

// 等几何体生成后再分析
setTimeout(() => {
    sightline.build();
    console.log('遮挡点:', sightline.occlusionPoints);
}, 1000);

// 修改参数后需重新 build
sightline.distanceBias = 5;
sightline.visibleColor = '#00ff00';
sightline.build();

// 关闭
sightline.close();
```

---

## 2. 天际线分析 SkylineAnalysis

从当前相机视角实时检测天际线并描边，相机移动时自动更新。无构造参数。

```javascript
const skyline = engine.add(new mapvthree.SkylineAnalysis());
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | boolean | `false` | 是否启用 |
| `color` | string | `'#ff0000'` | 天际线颜色 |
| `lineWidth` | number | `5` | 线宽（像素） |
| `showGroundLine` | boolean | `true` | 是否显示地平线（0 高度线） |
| `skyThreshold` | number | `0.9999` | 天空深度阈值 |
| `skyOcclusionRatio` | number | 只读 | 天空遮挡率 [0, 1]，0 为全天空，1 为全遮挡 |
| `skylineProfile` | `{x, y}[]` | 只读 | 天际线轮廓，x 为归一化屏幕横坐标 |

### 方法

| 方法 | 说明 |
|------|------|
| `close()` | 关闭分析（等同 `enabled = false`） |
| `readSkylineData()` | 从 GPU 回读每列天际线 y 坐标（归一化 [0, 1]，0 表示该列无天际线），返回 `Float32Array`，无数据返回 `null` |

### 示例

```javascript
const skyline = engine.add(new mapvthree.SkylineAnalysis());
skyline.color = '#ff0000';
skyline.lineWidth = 5;
skyline.enabled = true;

console.log('天空遮挡率:', skyline.skyOcclusionRatio);
const profile = skyline.skylineProfile;      // [{x: 0.1, y: 0.45}, ...]
const raw = skyline.readSkylineData();       // Float32Array | null

skyline.close();
```

---

## 3. 淹没分析 FloodAnalysis

在多边形区域内播放水面从 `minHeight` 涨到 `maxHeight` 的动画，水面贴合地形，仅在区域内显示。无构造参数。

```javascript
const flood = engine.add(new mapvthree.FloodAnalysis());
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `dataSource` | DataSource | `null` | 淹没范围（面类型 DataSource） |
| `minHeight` | number | `0` | 起始高度（米） |
| `maxHeight` | number | `0` | 最大高度（米） |
| `floodSpeed` | number | `50` | 上涨速度（米/秒） |
| `color` | string | `'#007be6'` | 水面颜色（启用 `colorRamp` 时忽略） |
| `opacity` | number | `0.5` | 透明度 |
| `colorRamp` | Object \| null | `null` | 分层设色，key 为进度 0~1，value 为颜色；设 `null` 退回单色 |
| `currentHeight` | number | 只读 | 当前水面高度 |
| `progress` | number | 只读 | 进度 [0, 1] |
| `floodState` | number | 只读 | 0 未开始 / 1 淹没中 / 2 结束 / 3 暂停 |
| `isRunning` / `isPaused` / `isFinished` | boolean | 只读 | 状态判断 |

`minVisibleValue` / `maxVisibleValue` / `enabled` 仍可用但已废弃，分别改用 `minHeight` / `maxHeight` / `start()`、`stop()`。

### 方法

| 方法 | 说明 |
|------|------|
| `setHeightRange(min, max)` | 一次设置最小、最大高度 |
| `start()` | 开始；从暂停状态调用等同 `resume()` |
| `pause()` / `resume()` | 暂停 / 恢复 |
| `stop()` | 停止并重置，销毁可视对象 |
| `reset()` | 进度回到起点，保留可视对象，可直接再次 `start()` |
| `close()` | 同 `stop()` |
| `destroy()` | 销毁，等价于 `engine.remove(flood)` |

### 事件

| 事件 | 说明 |
|------|------|
| `start` | 开始淹没 |
| `tick` | 每帧更新，携带 `currentHeight`、`progress` |
| `finish` | 到达 `maxHeight` |
| `pause` / `resume` | 暂停 / 恢复 |
| `stop` | 停止并重置 |

### 示例

```javascript
const flood = engine.add(new mapvthree.FloodAnalysis());

flood.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    geometry: {
        type: 'Polygon',
        coordinates: [[
            [105.478, 29.384],
            [105.732, 29.349],
            [105.832, 29.449],
            [105.478, 29.384],
        ]],
    },
}]);

flood.setHeightRange(250, 450);
flood.floodSpeed = 50;
flood.colorRamp = { 0: '#00cfff', 0.5: '#007be6', 1: '#002a6b' };

flood.addEventListener('tick', (e) => console.log('水位:', e.currentHeight));
flood.addEventListener('finish', () => console.log('淹没结束'));

engine.map.addEventListener('click', () => flood.start());
```

注意：`maxHeight` 要大于 `minHeight`；切换 `dataSource` 会重置进度（暂停状态除外）。

---

## 4. 坡度分析 SlopeAnalysis

在指定区域内对地形 / 3DTiles 计算坡度，按坡度角（0~90 度）映射到颜色并叠加显示。

```javascript
const slope = engine.add(new mapvthree.SlopeAnalysis(options?));
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `options.colorStop` | Object | 坡度颜色分段，key 为坡度角，value 为颜色；不传使用内置 7 档 |

内置 colorStop：

```javascript
{
    0.5: 'rgb(85,182,43)',   // 平坦
    2: 'rgb(135,211,43)',
    5: 'rgb(204,244,44)',
    15: 'rgb(245,233,44)',
    35: 'rgb(255,138,43)',
    55: 'rgb(255,84,43)',
    90: 'rgb(255,32,43)',    // 陡峭
}
```

| 属性 / 方法 | 说明 |
|------|------|
| `coverageArea` | 分析区域 `[[lng, lat], ...]`，至少 3 个点 |
| `colorStop` | 颜色分段（getter/setter） |
| `enabled` | 是否启用 |
| `build()` | 执行分析 |
| `close()` | 关闭分析 |

```javascript
const slope = engine.add(new mapvthree.SlopeAnalysis({
    colorStop: {
        0.5: 'rgb(85,182,43)',
        15: 'rgb(245,233,44)',
        55: 'rgb(255,84,43)',
        90: 'rgb(255,32,43)',
    },
}));

slope.coverageArea = [
    [113.073, 25.221],
    [113.095, 25.230],
    [113.103, 25.212],
    [113.072, 25.203],
];
slope.enabled = true;
slope.build();
```

需要地形时可参考 [terrain-tile-provider.md](./terrain-tile-provider.md) 添加地形服务。

---

## 5. 可视域分析 ViewShedAnalysis

从观察点向目标点方向投出视锥，可见区域显示绿色，被遮挡区域显示红色。基于深度贴图（Shadow Map）实现，场景中会显示视锥线框。无构造参数。

```javascript
const viewshed = engine.add(new mapvthree.ViewShedAnalysis());
```

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `viewPoint` | number[] | - | 观察点 `[lng, lat, height]` |
| `targetPoint` | number[] | - | 目标点，决定视锥方向 |
| `distance` | number | 自动 | 视锥远裁面距离（米），不设置时按观察点到目标点距离计算 |
| `fov` | number | `45` | 视场角（度） |
| `visibleColor` | number | `0x00ff00` | 可见区颜色 |
| `invisibleColor` | number | `0xff0000` | 遮挡区颜色 |

| 方法 | 说明 |
|------|------|
| `build(options?)` | 开始分析，`options.opacity` 为叠加透明度（默认 1） |
| `close()` | 关闭分析 |

```javascript
const viewshed = engine.add(new mapvthree.ViewShedAnalysis());
viewshed.viewPoint = [103.756, 29.604, 50];
viewshed.targetPoint = [103.759, 29.615, 0];
viewshed.fov = 60;
viewshed.build({ opacity: 0.8 });

// viewshed.close();
```

修改 `viewPoint` / `targetPoint` 后重新调用 `build()` 刷新结果。地球（ECEF）模式和平面模式都支持。

---

## 6. 3DTiles 填挖方分析 Tiles3DVolumeAnalysis

给定多边形区域和目标平整高度 `surfaceHeight`，计算区域内 3DTiles 高于该高度需要挖掉的部分（cut）和低于该高度需要填补的部分（fill），并做开挖可视化。

前提：被分析的 3DTiles 对象需设置 `enableClip = true`，加载方式见 [3dtiles-loading.md](./3dtiles-loading.md)。

```javascript
const analysis = engine.add(new mapvthree.Tiles3DVolumeAnalysis(options?));
```

### 构造参数 / 属性

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `area` | `[lng, lat][]` | - | 分析区域多边形 |
| `surfaceHeight` | number | - | 目标平整高度（米） |
| `interpolateNum` | number | `30` | 采样网格 N×N，越大越精确也越慢，最小 2 |
| `bottomImg` | string | 内置纹理 | 坑底贴图 URL |
| `wallImg` | string | 内置纹理 | 侧壁贴图 URL |
| `showWall` | boolean | `true` | 是否显示侧壁 |
| `showBottom` | boolean | `true` | 是否显示坑底 |
| `enabled` | boolean | `false` | 开挖可视化开关，不影响计算结果；首次设为 `true` 且未 build 过时会自动 build |
| `showSamplePoint` | boolean | - | 是否显示采样点（属性） |

### 结果（只读）

| 属性 | 说明 |
|------|------|
| `cutArea` / `cutVolume` | 挖方面积（平方米）/ 体积（立方米） |
| `fillArea` / `fillVolume` | 填方面积 / 体积 |
| `missRatio` | 取不到地表高度的比例（0~1），大于 0.1 时结果可信度低，建议 3DTiles 加载更精细后重新 build |

### 方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `build()` | Promise\<boolean\> | 异步计算并重建可视化，**必须 await 后再读结果**；修改 `area` / `surfaceHeight` / `interpolateNum` 后需重新调用 |
| `whenBuilt()` | Promise\<boolean \| null\> | 最近一次 build 的结果，从未 build 为 `null` |
| `recompute()` | boolean \| Promise\<boolean\> | 只改 `surfaceHeight` 时的轻量重算，需至少成功 build 一次；返回 `false` 时改用 `build()` |
| `clear()` | void | 清理结果和缓存 |

### 示例

```javascript
const tiles = engine.add(new mapvthree.Default3DTiles({
    url: 'path/to/tileset.json',
    enableClip: true,
}));

const analysis = engine.add(new mapvthree.Tiles3DVolumeAnalysis({
    area: [
        [113.046, 25.241],
        [113.049, 25.245],
        [113.053, 25.241],
        [113.052, 25.235],
        [113.044, 25.235],
    ],
    surfaceHeight: 300,
    interpolateNum: 50,
}));

const ok = await analysis.build();
if (ok) {
    console.log('挖方:', analysis.cutArea, '平方米', analysis.cutVolume, '立方米');
    console.log('填方:', analysis.fillArea, '平方米', analysis.fillVolume, '立方米');
    if (analysis.missRatio > 0.1) {
        console.warn('部分区域取不到高度，结果仅供参考');
    }
}
analysis.enabled = true;   // 显示开挖效果

// 只改平整高度
analysis.surfaceHeight = 320;
await analysis.recompute();
```

---

## 注意事项

1. 所有分析对象都要先 `engine.add()`；用完调用 `close()`（或 `engine.remove()`）释放资源。
2. 通视、可视域、坡度、填挖方结果依赖当前已加载的几何体，数据未加载完时结果不准确。
3. `Tiles3DVolumeAnalysis` 只针对 3DTiles，目标 tileset 需要 `enableClip = true`。
4. 瓦片区域裁剪（只显示某区域内的底图）使用 `TileMask`，见 [tile-mask.md](./tile-mask.md)。
