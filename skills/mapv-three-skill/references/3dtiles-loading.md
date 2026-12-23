# 3D Tiles 加载指南

## 概述

3D Tiles 是用于流式传输大规模 3D 地理空间数据的开放规范。`@baidumap/mapv-three` 公开包提供的 3D Tiles 相关类：

- `Default3DTiles` — 通用 3D Tiles 加载器，支持 URL 和 Cesium Ion 加载
- `Tiles3DClipPlan` — 3D Tiles 开挖（见下方示例）
- `Tiles3DFlatten` — 3D Tiles 区域压平（见下方示例）
- `Tiles3DVolumeAnalysis` — 3D Tiles 体积分析（见 [GIS 分析](./gis-analysis.md)）

> 公开包不导出 `Default3DTilesGroup`、`HDMap3DTiles`、`TrafficMap3DTiles` 以及各类 `*3DTilesMaterialManager`，不要生成使用这些类的代码。需要加载多个 tileset 时，分别创建多个 `Default3DTiles` 实例。

## Default3DTiles

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | string | - | 3D Tiles URL（tileset.json） |
| `assetId` | number | - | Cesium Ion asset ID（与 url 二选一） |
| `errorTarget` | number | `64` | 屏幕空间误差目标值，越小越精细 |
| `forceUnlit` | boolean | `false` | 强制无光照模式 |
| `cullWithChildrenBounds` | boolean | `true` | 使用子节点边界剔除 |
| `cullRequestsWhileMoving` | boolean | `true` | 移动时剔除请求 |
| `cullRequestsWhileMovingMultiplier` | number | `60` | 移动时剔除请求乘数 |
| `dynamicScreenSpaceError` | boolean | `true` | 动态屏幕空间误差 |
| `dynamicScreenSpaceErrorHeightFalloff` | number | `0.25` | 动态误差高度衰减 |
| `dynamicScreenSpaceErrorDensity` | number | `0.00278` | 动态误差密度 |
| `foveatedScreenSpaceError` | boolean | `false` | 注视点屏幕空间误差 |
| `foveatedConeSize` | number | `0.3` | 注视点锥体大小 (0-1) |
| `foveatedMinimumScreenSpaceErrorRelaxation` | number | `0.8` | 注视点最小误差松弛值 |
| `progressiveResolutionHeightFraction` | number | `0.5` | 渐进式分辨率高度分数 |
| `cacheBytes` | number | - | 缓存字节数 |
| `loaders` | Array | - | 自定义子资源加载器，格式 `[[正则, loader], ...]`，如 `[[/\.gltf$/, mapvthree.gltfLoader]]` |

### 可读写属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `errorTarget` | number | 屏幕空间误差目标值 |
| `showDebug` | boolean | 显示调试信息（包括 BoundingBox / Sphere / Region） |
| `cullWithChildrenBounds` | boolean | 子节点边界剔除 |
| `cullRequestsWhileMoving` | boolean | 移动时剔除请求 |
| `foveatedConeSize` | number | 注视点锥体大小 |
| `loadSiblings` | boolean | 加载兄弟节点 |
| `materialManager` | object | 材质管理器。公开包未导出可用的材质管理器类，一般不需要设置 |
| `castShadow` | boolean | 投射阴影 |
| `receiveShadow` | boolean | 接收阴影 |
| `forceUnlit` | boolean | 强制无光照模式 |
| `freezeUpdate` | boolean | 冻结瓦片更新（暂停遍历和加载） |
| `raycastMethod` | number | 射线检测方式，默认 `1`（`RAYCAST_DEFAULT`），见下方「射线检测常量」 |
| `dynamicScreenSpaceError` | boolean | 动态屏幕空间误差 |
| `dynamicScreenSpaceErrorFactor` | number | 动态屏幕空间误差系数 |
| `cacheBytes` | number | 瓦片缓存上限（字节） |
| `enableClip` | boolean | 是否参与开挖裁切（配合 `Tiles3DClipPlan`） |
| `enableFlatten` | boolean | 是否启用区域压平（配合 `tiles3DFlatten`） |
| `tiles3DFlatten` | Tiles3DFlatten | 压平配置对象 |

### 只读属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `instancedElementManager` | TileInstancedElementManager | 实例化元素管理器 |
| `editableElementManager` | EditableElementManager | 可编辑元素管理器 |
| `elementsManager` | ElementsManager | 元素管理器 |

### 方法

| 方法 | 说明 |
|------|------|
| `lockCameraViewport()` | 锁定 3D Tiles 内部虚拟相机视角 |
| `releaseCameraViewport()` | 释放相机视角锁定 |
| `getBounds()` | 获取 3D Tiles 包围盒（返回 `Box3` 或 `null`） |
| `forEachLoadedModel(callback)` | 遍历所有已加载的瓦片，回调参数为 `(scene, tile)` |
| `Default3DTiles.fromAssetId(assetId, options)` | 静态方法，从 Cesium Ion 创建实例（返回 Promise） |

### 射线检测常量

| 常量 | 值 | 说明 |
|------|---|------|
| `Default3DTiles.RAYCAST_NONE` | `0` | 关闭射线检测，不响应点击，性能最好 |
| `Default3DTiles.RAYCAST_DEFAULT` | `1` | 默认射线检测（默认值） |
| `Default3DTiles.RAYCAST_BVH` | `2` | BVH 加速射线检测，精度高但构建开销大 |

### 事件

| 事件 | 触发时机 | 事件参数 |
|------|----------|----------|
| `rootloaded` | 根 tileset.json 解析完成 | `e.tileset`（JSON）、`e.url` |
| `jsonloaded` | 任一（含子级）tileset.json 加载完成 | `e.tileset`、`e.url` |
| `loaded` | 单个瓦片内容加载完成 | `e.tile` |
| `dispose` | 单个瓦片内容被卸载 | `e.tile` |
| `visibilitychange` | 瓦片显隐变化 | `e.tile`、`e.visible` |
| `click` | 点击瓦片（需 `raycastMethod` 非 0） | `e.entity` 为拾取到的构件信息，包含 batchTable 中的属性以及 `_batchId`、`_tile`、`_tileset` |

> 包内没有 `loadComplete` 之类的"全部加载完成"事件。瓦片是按视野流式加载的，需要判断首帧可用时监听 `rootloaded`，需要统计进度时监听 `loaded` / `dispose`。

### 示例：从 URL 加载

```javascript
const tileset = engine.add(new mapvthree.Default3DTiles({
    url: 'https://example.com/tileset.json',
    errorTarget: 16,
}));

tileset.addEventListener('rootloaded', () => {
    console.log('3D Tiles 根节点加载完成');
    engine.map.zoomTo(tileset); // 定位到数据范围
});

tileset.addEventListener('loaded', (e) => {
    console.log('瓦片加载完成:', e.tile);
});
```

### 示例：完整场景（阴影 + 点击拾取）

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    map: { is3DControl: true },
    rendering: {
        sky: null,
        features: {
            antialias: { enabled: true },
            shadow: { enabled: true },
        },
    },
});
engine.map.setCenter([105.920169, 29.356349]);
engine.map.setZoom(17);
engine.map.setPitch(80);

const sky = engine.add(new mapvthree.DynamicSky());
sky.time = 3600 * 16.5;

const tiles = engine.add(new mapvthree.Default3DTiles({
    url: 'path/to/tileset.json',
    errorTarget: 16,
    // tileset 内引用 .gltf 时可指定加载器
    loaders: [[/\.gltf$/, mapvthree.gltfLoader]],
}));

tiles.castShadow = true;
tiles.receiveShadow = true;
tiles.raycastMethod = mapvthree.Default3DTiles.RAYCAST_DEFAULT;

tiles.addEventListener('click', (e) => {
    if (e.entity) {
        console.log('构件属性:', e.entity);
        console.log('batchId:', e.entity._batchId);
    }
});

tiles.addEventListener('rootloaded', () => engine.map.zoomTo(tiles));
```

### 示例：从 Cesium Ion 加载

```javascript
mapvthree.Default3DTiles.fromAssetId(8564, {
    errorTarget: 32,
    dynamicScreenSpaceError: true,
}).then(tileset => engine.add(tileset));
```

### 示例：动态调整精度

```javascript
const tileset = engine.add(new mapvthree.Default3DTiles({
    url: 'path/to/tileset.json',
    errorTarget: 32,
}));

// 低质量浏览
tileset.errorTarget = 64;

// 高质量检查
tileset.errorTarget = 8;
```

### 示例：开挖与区域压平

`Tiles3DClipPlan`（开挖）和 `Tiles3DFlatten`（压平）只作用于显式开启对应开关的 tileset：

```javascript
// 开挖：tileset 需开启 enableClip
const tileset = engine.add(new mapvthree.Default3DTiles({
    url: 'path/to/tileset.json',
    enableClip: true,
}));

const plan = engine.add(new mapvthree.Tiles3DClipPlan({
    area: [[lng1, lat1], [lng2, lat2], [lng3, lat3]], // 无需闭合
    depth: 30,          // 开挖深度（米）
    showWall: true,
    showBottom: true,
}));
await plan.build();
plan.enabled = true;

// 压平：把配置赋给 tiles3DFlatten，并开启 enableFlatten
tileset.tiles3DFlatten = new mapvthree.Tiles3DFlatten({
    height: 0,
    regions: [
        { type: 'polygon', area: [[lng1, lat1], [lng2, lat2], [lng3, lat3]] },
        { type: 'circle', center: [lng, lat], radius: 50, height: 5 },
    ],
});
tileset.enableFlatten = true;
```

> 同一引擎同一时刻只支持一个 `Tiles3DClipPlan` 生效；一个 `Tiles3DFlatten` 实例不能同时绑定多个 tileset。

## 注意事项

1. **errorTarget 调优**：值越小加载的瓦片精度越高，请求量和内存占用也越大。远景浏览可用 64，近景检查可用 16 或更小。
2. **射线检测**：`raycastMethod` 默认为 `1`。不需要点击交互时设为 `0`（`RAYCAST_NONE`）可以减少开销；`2`（BVH）精度最高但构建开销最大。
3. **加载完成判断**：3D Tiles 按视野流式加载，没有"全部加载完成"事件。用 `rootloaded` 判断数据可用（如 `engine.map.zoomTo(tiles)`），用 `loaded` / `dispose` 跟踪单个瓦片。
4. **内存管理**：用 `cacheBytes` 控制瓦片缓存上限；不再需要时调用 `engine.remove(tiles)` 释放资源。
5. **阴影**：`castShadow` / `receiveShadow` 需要引擎同时开启 `rendering.features.shadow.enabled`。
