# Engine 使用指南

Engine 是 MapV Three 的核心入口，提供场景管理、渲染控制、事件监听和视频导出功能。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const engine = new mapvthree.Engine(document.getElementById('map'), {
    map: {
        center: [116.404, 39.915],
        range: 5000
    },
    rendering: {
        enableAnimationLoop: true
    }
});

// 添加/移除 3D 对象
engine.add(mesh);
engine.remove(mesh);

// 释放资源
engine.dispose();
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `container` | HTMLElement \| string | - | 容器对象或容器ID。容器需要有明确的 CSS 宽高；若其 `position` 为 `static`，引擎会自动改为 `relative` |
| `options` | object | `{}` | 配置选项 |

### options 配置项

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `rendering` | object | - | 渲染选项 |
| `map` | object | - | 地图选项 |
| `event` | object | - | 事件选项 |
| `selection` | object | - | 选择器选项 |
| `widgets` | object | - | 控件选项 |
| `controller` | object | - | 键鼠交互控制器选项 |
| `clock` | object | - | 时钟选项 |

### options.map

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `center` | number[] | - | 初始中心点 `[经度, 纬度]` |
| `heading` | number | `0` | 初始旋转角度（度），正北为 0，逆时针递增 |
| `pitch` | number | `0` | 初始俯仰角（度），俯视为 0，平视地平线为 90 |
| `range` | number | - | 初始相机到屏幕中心地面点的距离（米） |
| `projection` | string | `'EPSG:3857'` | 目标投影：`'EPSG:4326'`、`'EPSG:3857'`、`'EPSG:4978'`（别名 `'ecef'` / `'GLOBE'`，地球模式） |
| `is3DControl` | boolean | `true` | 是否启用 3D 交互（旋转、倾斜）；`false` 为 2D 平面交互 |
| `provider` | TileProvider \| null | 百度矢量底图 | 初始底图 Provider。需要自行通过 `MapView` 配置底图、地形或多层底图时设为 `null` |

### options.rendering

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enableAnimationLoop` | boolean | `false` | 是否开启循环渲染。有动画（天气、飞线、粒子等）时设为 `true` |
| `animationLoopFrameTime` | number | `16` | 循环渲染帧间隔（毫秒） |
| `pixelRatio` | number | `window.devicePixelRatio` | 像素比 |
| `sky` | EmptySky \| null | `DefaultSky` 实例 | 初始天空。设为 `null` 不创建默认天空，见下方[默认天空](#默认天空) |
| `contextParameters.preserveDrawingBuffer` | boolean | `false` | 保留绘图缓冲区，截图时需设为 `true` |
| `label.enableFade` | boolean | `true` | 碰撞标签是否淡入淡出 |
| `features` | object | - | 渲染特性，见下表 |

`features` 渲染特性：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `antialias.enabled` | `true` | 抗锯齿 |
| `antialias.method` | `'smaa'` | 抗锯齿方法：`'smaa'` / `'fxaa'` / `'taa'` / `'msaa'` |
| `bloom.enabled` | `false` | 泛光 |
| `bloom.strength` | `0.1` | 泛光强度 |
| `bloom.threshold` | `1` | 泛光阈值 |
| `bloom.radius` | `0` | 泛光半径 |
| `bloom.softKnee` | `0.5` | 软膝宽度（占阈值比例，0 为硬阈值） |
| `bloom.maxBrightness` | `16` | 参与泛光的单像素亮度上限 |
| `bloom.mode` | `'luminance'` | `'luminance'` 按亮度泛光；`'selective'` 只让自发光材质泛光 |
| `ao.enabled` | `false` | 环境光遮蔽 |
| `reflection.enabled` | `false` | 屏幕空间反射 |
| `shadow.enabled` | `false` | 阴影 |
| `depthPicking.enabled` | `false` | 深度拾取 |
| `colorAdjustment.enabled` | `false` | 颜色调整 |
| `hdr.enabled` | `false` | HDR 渲染 |

### options.controller

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | boolean | `true` | 是否启用控制器，`false` 时地图不响应任何交互 |
| `enableRotate` | boolean | `true` | 允许旋转 |
| `enableZoom` | boolean | `true` | 允许缩放 |
| `enablePan` | boolean | `true` | 允许平移 |
| `enableTilt` | boolean | `true` | 允许倾斜 |
| `enableFixCenter` | boolean | `false` | 固定缩放中心 |
| `enableTerrainCollision` | boolean | `false` | 地形碰撞检测 |
| `inertiaTranslate` | number | `0.9` | 惯性拖拽系数（0-1） |
| `inertiaZoom` | number | `0.8` | 惯性缩放系数（0-1） |
| `maximumMovementRatio` | number | `0.1` | 单次最大移动比例 |
| `bounceAnimationTime` | number | `3` | 回弹动画时间 |
| `minimumZoomDistance` | number | `1` | 最小缩放距离（米） |
| `maximumZoomDistance` | number | `Infinity` | 最大缩放距离（米） |

### options.clock

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `currentTime` | Date | 当天 10:00:00 | 初始时间（影响天空光照） |
| `startTime` | Date | 当前时间 | 开始时间 |
| `stopTime` | Date | 当前时间 | 停止时间 |
| `speed` | number | `1` | 时间流速倍率 |
| `tickMode` | number | `0` | `0` 不流逝 / `1` 正常 / `2` 循环 / `3` 限制在起止时间内 |
| `timeZoneOffset` | number | `8` | 时区偏移（小时） |

### options.widgets

每个控件通过 `{ enabled: true }` 开启，默认均关闭：`logo`、`zoom`、`scale`、`fullscreen`、`compass`、`geoLocate`、`exportImage`、`mapInfo`、`drawer`。

| 参数 | 说明 |
|------|------|
| `mapInfo.template` | 信息模板，默认 `'CR'`。`C` 中心点、`R` 视野距离、`H` 旋转角度、`P` 倾斜角度 |
| `mapInfo.separator` | 分隔符，默认 `' \| '` |

```javascript
const engine = new mapvthree.Engine(container, {
    widgets: {
        zoom: { enabled: true },
        compass: { enabled: true },
        mapInfo: { enabled: true, template: 'CRHP' }
    }
});
```

## 默认天空

Engine 创建时自动添加 `DefaultSky`。要使用 `DynamicSky`、`PhysicalSky`、`StaticSky` 等其他天空，必须设置 `rendering: { sky: null }` 关闭默认天空，否则会出现两个天空叠加，控制台也会警告天空已存在。

```javascript
const engine = new mapvthree.Engine(container, {
    rendering: { sky: null }
});
const sky = engine.add(new mapvthree.DynamicSky());
```

详见 [sky-weather.md](sky-weather.md)。

## 公共属性

| 属性 | 类型 | 只读 | 说明 |
|------|------|:----:|------|
| `container` | HTMLElement | Yes | 容器对象 |
| `map` | EngineMap | Yes | 地图视野控制 |
| `rendering` | EngineRendering | Yes | 渲染配置管理 |
| `widgets` | EngineWidgets | Yes | UI控件 |
| `renderer` | WebGLRenderer | Yes | Three.js渲染器 |
| `scene` | Scene | Yes | Three.js场景 |
| `camera` | Camera | Yes | Three.js相机 |
| `event` | EngineEvent | Yes | 事件对象 |
| `selection` | EngineSelection | Yes | 物体选择器 |
| `clock` | EngineClock | Yes | 时钟对象 |
| `controller` | EngineController | Yes | 键鼠交互控制器 |
| `id` | number | Yes | 引擎实例唯一ID |

`EngineMap`、`EngineRendering`、`EngineEvent` 等子系统类不是包的顶层导出，只能通过 `engine.xxx` 访问，不能 `new mapvthree.EngineEvent()`。

## 公共方法

### add / remove

```javascript
const layer = engine.add(new mapvthree.Polygon({ color: 'red' }));
engine.remove(layer);
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `object` | Object3D | Three.js 3D对象 |

### requestRender

请求一次渲染。在 `enableAnimationLoop: false` 时使用。

```javascript
engine.requestRender();
```

### 渲染监听器

```javascript
// 渲染更新前（适合更新数据、计算位置）
engine.addPrepareRenderListener(callback);
engine.removePrepareRenderListener(callback);

// 渲染前（适合最后调整）
engine.addBeforeRenderListener(callback);
engine.removeBeforeRenderListener(callback);
```

### renderVideo

```javascript
await engine.renderVideo({
    duration: 5000,
    fps: 60,
    resolution: [1920, 1080]
});
```

### dispose

释放全部资源。调用后引擎实例不可再使用。

### 生命周期管理

SPA 路由切换、组件卸载时必须调用 `dispose()`，否则 GPU 资源不会释放。

```javascript
let engine = null;

function init() {
    if (engine) return;
    engine = new mapvthree.Engine('map', {
        rendering: { sky: null, enableAnimationLoop: true }
    });
    engine.map.lookAt([116.404, 39.915], { pitch: 60, range: 2000 });
    engine.add(new mapvthree.DynamicSky());
}

function destroy() {
    if (!engine) return;
    engine.dispose();
    engine = null;
}
```

### 多实例

每个 Engine 实例拥有独立的 scene、camera、renderer，需绑定不同容器，销毁时逐个 `dispose()`。

```javascript
const engine1 = new mapvthree.Engine(document.getElementById('map1'));
const engine2 = new mapvthree.Engine(document.getElementById('map2'));
```

## EngineRendering 渲染对象

`engine.rendering` 管理渲染循环、后处理和场景辅助功能。

```javascript
engine.rendering.enableAnimationLoop = true;   // 开启循环渲染
engine.rendering.animationLoopFrameTime = 40;  // 帧间隔（毫秒）
engine.rendering.pixelRatio = 1;

// 泛光运行时调整
engine.rendering.bloom.enabled = true;
engine.rendering.bloom.strength = 0.5;

// 当前天空 / 天气实例（没有时为 null）
const sky = engine.rendering.sky;
const weather = engine.rendering.weather;
```

| 属性 | 类型 | 说明 |
|------|------|------|
| `enableAnimationLoop` | boolean | 是否循环渲染 |
| `animationLoopFrameTime` | number | 循环渲染帧间隔，默认 16ms |
| `pixelRatio` | number | 设备像素比 |
| `resolution` | Vector2 | 渲染分辨率 |
| `sky` | EmptySky | 当前天空实例 |
| `weather` | DynamicWeather | 当前天气实例 |
| `bloom` | object | 泛光特性（`enabled`、`strength`、`radius`、`threshold`、`mode` 等） |
| `shadow` | object | 阴影特性 |
| `colorAdjustment` | object | 颜色调整特性 |
| `collision` | object | 碰撞检测管理器，见下方 |
| `picking` | object | 拾取器，`pickWorldPosition(pixel)` 返回 Promise\<Vector3\> |
| `useHighPrecisionBuffer` | boolean | 是否使用高精度渲染缓冲区，默认 `false` |
| `freezeUpdate` | boolean | 是否暂停更新 |
| `canvas` | HTMLCanvasElement | 渲染画布 |

### toImage 导出图片

```javascript
const blob = await engine.rendering.toImage({
    pixelRatio: 2,        // 默认 1
    type: 'jpeg',         // 'png'（默认）| 'jpeg'
    quality: 0.9          // 仅 jpeg 生效，默认 0.92
});
const url = URL.createObjectURL(blob);
```

### 碰撞检测

`engine.rendering.collision` 用于标注、图标等可视化元素重叠时自动隐藏。

```javascript
const label = engine.add(new mapvthree.Label({ /* ... */ }));
label.dataSource = dataSource;

// 加入默认分组
engine.rendering.collision.add(label);

// 指定选项和分组；不同分组之间不互相碰撞
engine.rendering.collision.add(label, {
    margin: [10, 10],        // 碰撞盒外边距（像素）
    repeatDistance: 0,       // 同名锚点最小距离（CSS 像素），0 禁用
    repeatHysteresis: 0      // 去重隐藏后恢复需要的额外距离
}, 'poi-labels');

// 移除
engine.rendering.collision.remove(label, 'poi-labels');

// 全局外边距
engine.rendering.collision.margin = [5, 5];
```

## EngineController 控制器

`engine.controller` 的属性与 [options.controller](#optionscontroller) 同名，可在运行时修改：

```javascript
engine.controller.enableRotate = false;
engine.controller.enableTilt = false;
engine.controller.minimumZoomDistance = 100;
engine.controller.enabled = false;   // 完全禁用交互
```

## EngineWidgets 控件

`engine.widgets` 提供各控件实例：`logo`、`zoom`、`scale`、`fullscreen`、`compass`、`geoLocate`、`exportImage`、`mapInfo`、`drawer`、`floorSwitcher`、`cityList`、`copyright`。初始化时通过 [options.widgets](#optionswidgets) 开启。

## EngineMap 地图对象

`engine.map` 提供地图视野控制。

```javascript
// 中心点
engine.map.setCenter([116.404, 39.915]);
engine.map.getCenter();  // [lng, lat]

// 旋转角度
engine.map.setHeading(45);
engine.map.getHeading();

// 俯仰角
engine.map.setPitch(60);
engine.map.getPitch();

// 视野距离（米）
engine.map.setRange(5000);
engine.map.getRange();

// 缩放级别
engine.map.setZoom(14);
engine.map.zoomIn();
engine.map.zoomOut();

// 视距限制
engine.map.setMinRange(100);
engine.map.setMaxRange(50000);
```

heading 以正北为 0、逆时针递增；pitch 俯视为 0、平视地平线为 90。

### lookAt

```javascript
engine.map.lookAt([116.404, 39.915], {
    heading: 30,
    pitch: 60,
    range: 3000
});
```

### flyTo

```javascript
engine.map.flyTo([116.404, 39.915], {
    heading: 0,
    pitch: 45,
    range: 2000,
    duration: 2000,
    complete: () => console.log('飞行完成'),
    cancel: () => console.log('飞行被取消')   // 用户拖拽地图等操作会取消飞行
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `target` | number[] \| Vector3 | 目标中心点 `[经度, 纬度]` 或 `[经度, 纬度, 高度]` |
| `options.heading` | number | 目标旋转角度（度） |
| `options.pitch` | number | 目标俯仰角（度） |
| `options.range` | number | 目标距离（米） |
| `options.duration` | number | 动画时长（毫秒） |
| `options.complete` | Function | 飞行完成回调 |
| `options.cancel` | Function | 飞行被取消回调 |

`lookAt` 立即跳转，无动画；`flyTo` 带动画过渡。

### setViewport

根据点集自动调整视野。

```javascript
engine.map.setViewport([
    [116.38, 39.90],
    [116.42, 39.92]
]);
```

### setBounds

限制可拖动范围。

```javascript
engine.map.setBounds([
    [116.30, 39.85],  // 西南角
    [116.50, 39.95]   // 东北角
]);
```

### zoomTo

将视野缩放到某个物体的范围：

```javascript
engine.map.zoomTo(polygon, { range: 1000 });
```

### 坐标转换

```javascript
// 地理坐标 -> 投影坐标
const projected = engine.map.projectArrayCoordinate([116.404, 39.915, 0]);
// 投影坐标 -> 地理坐标
const geographic = engine.map.unprojectArrayCoordinate(projected);
```

Vector3 版本为 `projectCoordinate(input, output)` / `unprojectCoordinate(input, output)`。

添加 three.js 原生对象时，`position` 必须使用投影坐标，不能直接使用经纬度。

### 视野查询

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `getCenter()` | number[] | 当前中心点 |
| `getProjectionCenter()` | number[] | 当前中心点的投影坐标 |
| `getBounds()` | Box3 | 当前可视范围（投影坐标） |
| `getGeoBoundingBox()` | `{ box: Box3 } \| null` | 当前视口经纬度包围盒，`box.min = (minLng, minLat, 0)`、`box.max = (maxLng, maxLat, 0)` |
| `getCameraLocation()` | Vector3 | 相机位置（经纬度 + 高度） |
| `getResolution()` | Vector2 | 容器宽高 |
| `getViewHeight()` | number | 当前视图高度 |
| `isGlobe` | boolean | 是否为地球（ECEF）模式 |

### setProjection

运行时切换投影，会保留当前相机地理位置：

```javascript
engine.map.setProjection('EPSG:4978');   // 切换到地球模式
```

## EngineClock 时钟对象

时钟驱动天空的太阳位置和光照。

```javascript
const now = engine.clock.currentTime;  // Date 对象
engine.clock.currentTime = new Date('2024-06-21T16:00:00');
```

| 属性/方法 | 类型 | 说明 |
|------|------|------|
| `currentTime` | Date | 当前本地时间（返回的是缓存对象，不要直接修改） |
| `currentTimeUTC` | Date | 当前 UTC 时间 |
| `startTime` / `stopTime` | Date | 起止时间 |
| `speed` | number | 时间流速倍率 |
| `tickMode` | number | `0` 不流逝 / `1` 正常 / `2` 循环 / `3` 限制 |
| `timeZoneOffset` | number | 时区偏移（小时），默认 8 |
| `reset()` | - | 重置到开始时间 |

```javascript
// 模拟一天中光照变化：从 6:00 到 20:00 循环，60 倍速
const engine = new mapvthree.Engine(container, {
    rendering: { enableAnimationLoop: true },
    clock: {
        startTime: new Date('2024-06-21T06:00:00'),
        stopTime: new Date('2024-06-21T20:00:00'),
        currentTime: new Date('2024-06-21T06:00:00'),
        speed: 60,
        tickMode: 2
    }
});
```

## 完整示例

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.BaiduMapConfig.ak = '您的AK密钥';

const engine = new mapvthree.Engine(document.getElementById('map'), {
    map: {
        center: [116.404, 39.915],
        range: 5000,
        pitch: 45,
        heading: 0,
        projection: 'EPSG:3857',
        provider: null // 不创建默认百度矢量底图，避免与下方 MapView 叠加
    },
    rendering: {
        enableAnimationLoop: true,
        pixelRatio: window.devicePixelRatio,
        features: {
            antialias: { enabled: true, method: 'smaa' },
            bloom: { enabled: false }
        }
    }
});

// 添加底图
engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.BingImageryTileProvider()
}));

// 添加多边形图层
const polygon = engine.add(new mapvthree.Polygon({
    color: 'red',
    opacity: 0.8,
    extrude: true,
    extrudeValue: 100
}));

polygon.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [{
        type: 'Feature',
        geometry: {
            type: 'Polygon',
            coordinates: [[
                [116.404, 39.915],
                [116.405, 39.915],
                [116.405, 39.916],
                [116.404, 39.916],
                [116.404, 39.915]
            ]]
        }
    }]
});

engine.map.flyTo([116.404, 39.915], {
    pitch: 60,
    range: 1000,
    duration: 2000
});

window.addEventListener('beforeunload', () => {
    engine.dispose();
});
```

## 注意事项

1. 添加到引擎的对象由引擎管理，不需要手动添加到 scene
2. 设置 `enableAnimationLoop: false` 时，需调用 `requestRender()` 触发渲染
3. 页面卸载时务必调用 `dispose()` 释放资源
4. 添加的渲染监听器不再需要时应手动移除
5. 地理坐标使用 `[经度, 纬度]` 格式
6. 使用 `DynamicSky` 等自定义天空时，需设置 `rendering: { sky: null }` 关闭默认天空
7. 容器必须有明确的 CSS 宽高，否则渲染区域为 0
8. 不设置 `map.provider` 时引擎会自动创建百度矢量底图；需要完全自定义底图时设 `provider: null`，再通过 `MapView` 添加
