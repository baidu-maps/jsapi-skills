# Tracker 追踪器使用指南

## 概述

MapV Three 提供四种追踪器用于实现路径动画、轨道运动和对象跟踪效果。

## 追踪器类型

| 类型 | 说明 | 适用场景 |
|------|------|----------|
| `PathTracker` | 沿路径追踪 | 车辆行驶、轨迹回放 |
| `OrbitTracker` | 轨道追踪 | 环绕动画、建筑展示 |
| `HorizontalOrbitTracker` | 水平旋转追踪 | 水平面仰角环绕 |
| `ObjectTracker` | 对象追踪 | 跟随目标、视角锁定 |

## 通用特性

### 生命周期控制

```javascript
tracker.start(options);  // 开始动画（暂停状态下调用则恢复播放）
tracker.pause();         // 暂停，返回当前状态 {point, hpr, direction}
tracker.stop();          // 停止，重置状态，触发 onFinish
```

| 方法 | 说明 | 触发回调 |
|------|------|----------|
| `start()` | 开始或恢复动画播放 | `onStart` |
| `pause()` | 暂停动画，保留当前状态 | 无 |
| `stop()` | 停止动画，清空状态 | `onFinish` |

> **注意**：不存在 `resume()` 方法。暂停后再次调用 `start()` 即可恢复播放。

### 状态查询

| 属性 | 类型 | 说明 |
|------|------|------|
| `isRunning` | boolean | 是否运行中 |
| `isPaused` | boolean | 是否暂停 |
| `currentState` | object | 当前状态 `{point, hpr, direction}` |

### 回调函数

```javascript
tracker.onStart = () => console.log('动画开始');
tracker.onFinish = () => console.log('动画结束');
tracker.onUpdate = (state) => {
    // state: {point: [lng,lat,alt], hpr: {heading,pitch,roll}, direction}
    console.log('位置:', state.point);
};
```

## PathTracker - 路径追踪

```javascript
const tracker = engine.add(new mapvthree.PathTracker());

tracker.track = [
    [116.368264, 39.176959, 38],
    [116.370264, 39.178959, 40],
    [116.372264, 39.180959, 42],
];

tracker.start({
    duration: 10000,
    pitch: 60,
    range: 100
});
```

### 路径数据格式

```javascript
// 坐标数组
tracker.track = [[lng1, lat1, alt1], [lng2, lat2, alt2]];

// GeoJSON（可在 properties.frameInfo 中附带逐点帧信息）
tracker.track = {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: [...] },
    properties: { frameInfo: [/* 与坐标一一对应的帧信息 */] }
};

// 帧信息（支持关键帧模式）
tracker.track = [
    { x: 116.368, y: 39.177, z: 38, pitch: 0, yaw: 0, speed: 50, time: 0 }
];
```

### 让模型沿路径移动

```javascript
const vehicle = engine.add(new mapvthree.SimpleModel({ url: 'car.glb' }));

const tracker = engine.add(new mapvthree.PathTracker());
tracker.track = routeCoordinates;
tracker.object = vehicle;

tracker.start({ duration: 30000, range: 200, pitch: 45 });
```

### 视图模式

通过 `tracker.viewMode = '...'` 属性设置（不是 `start()` 的参数）：

| 值 | lockView | viewFollow | 说明 |
|------|------|------|------|
| `'follow'` | `false` | `true` | 跟随不锁定方向 |
| `'lock'` | `true` | `true` | 锁定路径切线方向 |
| `'unlock'` | `false` | `false` | 相机不跟随，仅对象移动 |
| `'keyFrame'` | `true` | `true` | 关键帧模式，使用帧数据中的 yaw/pitch |
| `'activeFrame'` | `true` | `true` | 活跃帧模式（支持 speed） |

> 未设置 `viewMode` 时，PathTracker 的行为等同 `'follow'`。也可以直接设置 `lockView` / `viewFollow` 两个布尔属性。

### 轨迹插值

```javascript
tracker.pointHandle = 'curve';                         // 平滑曲线插值（CatmullRom）
tracker.interpolateDirectThreshold = 10;               // 拐角过渡阈值（默认 10），值越大拐角越平滑，也越偏离原路线
```

> 拐角过渡比例 `interpolateDirectThresholdPercent`（0.4）是内部固定值，没有公开的 setter，给它赋值不会生效。

## OrbitTracker - 环绕追踪

```javascript
const tracker = engine.add(new mapvthree.OrbitTracker());

tracker.start({
    center: [116.404, 39.915, 0],
    radius: 200,
    duration: 15000,
    startAngle: 0,
    endAngle: 360,
    keepRunning: true
});
```

### 围绕对象旋转

```javascript
const model = engine.add(new mapvthree.SimpleModel({ url: 'building.glb' }));

tracker.start({
    object: model,
    radius: 100,
    duration: 10000,
    pitch: 30,
    keepRunning: true
});
```

### OrbitTracker 配置选项

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `center` | Array | - | 地理坐标 [lng, lat, alt] |
| `projectedCenter` | Array | - | 投影坐标 [x, y, z] |
| `object` | Object3D | - | 围绕的对象（与 center 二选一） |
| `radius` | number | `100` | 旋转半径（米） |
| `height` | number | `0` | 高度偏移（米） |
| `startAngle` | number | `0` | 起始角度（度） |
| `endAngle` | number | `360` | 结束角度（度） |
| `duration` | number | `10000` | 持续时间（毫秒） |
| `heading` | number | `0` | 轨道平面方位角（度） |
| `pitch` | number | `0` | 轨道平面俯仰角（度） |
| `range` | number | `0` | 相机距离 |
| `keepRunning` | boolean | `true` | 持续运行（OrbitTracker 默认 `true`） |
| `repeatCount` | number | - | 重复次数，传入时优先于 keepRunning |
| `loopMode` | string | `'repeat'` | 循环模式：`'repeat'`/`'alternate'`/`'reverse'`。v1.8.0 源码中未参与动画计算，往返/反向请用 `direction` |
| `direction` | string | `'normal'` | 动画方向 |
| `useWorldAxis` | boolean | `false` | 使用世界轴（球面模式下生效） |
| `easing` | string/function | `'linear'` | 缓动函数 |

> OrbitTracker 必须传入 `object`、`center`、`projectedCenter` 之一，否则 `start()` 只打印警告不执行。`keepRunning` 默认为 `true`，不传 `repeatCount` 时动画无限循环，`onFinish` 只会在调用 `stop()` 时触发。OrbitTracker 的 `viewMode` 固定为 `'lock'`。

## HorizontalOrbitTracker - 水平旋转追踪

```javascript
const tracker = engine.add(new mapvthree.HorizontalOrbitTracker());

tracker.start({
    center: [116.404, 39.915, 0],
    range: 200,
    angle: 30,
    duration: 10000
});
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `object` / `center` / `projectedCenter` | - | - | 环绕目标，三选一 |
| `range` | number | `100` | 目标点到观察点的空间距离（米） |
| `angle` | number | `0` | 观察方向相对水平面的仰角（度），正值向上 |
| `startAngle` / `endAngle` | number | `0` / `360` | 水平起止角度（度） |
| `duration` | number | `10000` | 持续时间（毫秒） |
| 其他 | - | - | `loopMode`、`keepRunning`、`repeatCount`、`easing`、`delay`、`direction` 同 OrbitTracker |

> HorizontalOrbitTracker 由 `range` 和 `angle` 换算出水平半径和高度，会忽略传入的 `heading`、`pitch`、`height`。

## ObjectTracker - 对象追踪

```javascript
const vehicle = engine.add(new mapvthree.SimpleModel({ url: 'car.glb' }));
const tracker = engine.add(new mapvthree.ObjectTracker());

tracker.track(vehicle, {
    range: 100,
    pitch: 60,
    heading: 0,
    lock: true
});
```

### ObjectTracker 特有回调

```javascript
tracker.onTrackFrame = (lastState, currentState) => {
    // lastState: 上一帧状态（首帧为 null）
    // currentState: {point: [lng,lat,alt], hpr: {heading,pitch,roll}}
};
```

### 追踪实例化网格中的单个实例 / 车内视角

```javascript
// 追踪 GeoInstancedMesh 等实例化对象中的第 5 个实例
tracker.track({ instance: instancedMesh, instanceIndex: 5 }, { range: 50, pitch: 45 });

// 车内视角：相机放到目标中心，range/pitch/heading 被忽略，height 为驾驶位高度
tracker.track(vehicle, { inside: true, height: 1.5 });
tracker.stop(); // 停止时移除车内遮罩并恢复目标可见性
```

详细参数见 `object-tracker.md`。

## 通用 start() 选项

| 选项 | 类型 | 默认值 | 说明 |
|-----|------|-------|------|
| `duration` | number | `1000` | 持续时间（毫秒）|
| `heading` | number | `0` | 方位角（度）|
| `pitch` | number | `60` | 俯仰角（度）|
| `range` | number | `100` | 距离范围（米）|
| `easing` | string/function | `'linear'` | 缓动函数 |
| `repeatCount` | number | - | 重复次数（优先于 keepRunning） |
| `delay` | number | `0` | 延迟启动（毫秒）|
| `keepRunning` | boolean | `false` | 持续运行（OrbitTracker 默认 `true`） |
| `direction` | string | `'normal'` | 动画方向：`'normal'`/`'reverse'`/`'alternate'`/`'alternate-reverse'` |

> 上表是 PathTracker 使用的默认值。OrbitTracker 的默认值不同（`duration: 10000`、`pitch: 0`、`range: 0`、`keepRunning: true`），见上方 OrbitTracker 配置表。

### start() 调用规则

- 动画运行中再次调用 `start()` 会被忽略。要换参数重新开始，先 `stop()` 再 `start()`。
- 暂停状态下调用 `start()` 只会恢复播放，传入的新参数不生效。
- PathTracker 未设置 `track` 时调用 `start()` 不会执行。
- 帧信息数组中每帧都带 `time` 时，总时长取各帧 `time` 之和，`duration` 被忽略。

## 缓动函数

**内置缓动字符串：**
- `'linear'` - 线性
- `'ease-in'` - 缓入（t^2）
- `'ease-out'` - 缓出
- `'ease-in-out'` - 缓入缓出

**自定义函数：**
```javascript
tracker.start({
    easing: (t) => t * t * t,  // 自定义三次方缓动
    duration: 5000
});
```

## 组合使用

```javascript
// 先环绕展示，再沿路径漫游
const orbitTracker = engine.add(new mapvthree.OrbitTracker());
const pathTracker = engine.add(new mapvthree.PathTracker());

orbitTracker.onFinish = () => {
    pathTracker.track = routeData;
    pathTracker.start({ duration: 30000, pitch: 60 });
};

orbitTracker.start({
    center: [116.404, 39.915, 0],
    radius: 200,
    duration: 10000,
    repeatCount: 2
});
```

## 资源清理

```javascript
tracker.stop();
engine.remove(tracker);
```

## 注意事项

1. **生命周期**：追踪器需要先 `engine.add()` 才能工作，它在每帧渲染前更新相机和对象。
2. **角度单位**：`heading`、`pitch`、`startAngle`、`endAngle`、`angle` 都是度。
3. **onFinish 触发条件**：只有动画处于运行状态时调用 `stop()`，或有限次播放自然结束时才会触发。
4. **球面模式**：OrbitTracker 在地球（ECEF）模式下按目标点的局部东-北-天坐标系计算轨道，`useWorldAxis: true` 改为使用世界坐标轴。
5. **飞行动画**：视角飞行请使用 `engine.map.flyTo()`，与追踪器是不同的功能。
