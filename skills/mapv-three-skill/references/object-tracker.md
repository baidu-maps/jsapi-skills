# ObjectTracker 对象追踪器

## 概述

ObjectTracker 实时跟踪 3D 对象、向量或坐标点的位置变化。适用于跟随移动目标、锁定视角、实时监控等场景。

## 基础用法

```javascript
const vehicle = engine.add(new mapvthree.SimpleModel({
    url: 'models/car.glb',
    point: [116.404, 39.915, 0]
}));

const tracker = engine.add(new mapvthree.ObjectTracker());

tracker.track(vehicle, {
    range: 100,
    pitch: 60,
    lock: true
});
```

## 生命周期控制

```javascript
tracker.track(target, options);  // 开始追踪
tracker.pause();                 // 暂停
tracker.stop();                  // 停止，触发 onFinish
```

> **注意**：不存在 `resume()` 方法。暂停后再次调用 `start()` 即可恢复播放。暂停状态下调用 `track()` 也只会恢复播放，新参数不生效；要切换参数请先 `stop()`。
>
> ObjectTracker 默认持续运行，直到调用 `stop()`。

### 状态属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `isRunning` | boolean | 是否运行中 |
| `isPaused` | boolean | 是否暂停 |
| `currentState` | object | 当前状态 `{point, hpr, direction}` |

## track() 参数

### target

| 类型 | 说明 |
|------|------|
| Object3D | Three.js 3D 对象，追踪其包围球中心，朝向取对象的世界旋转 |
| Vector3 | 三维向量（投影后的世界坐标） |
| array | 坐标数组 `[x, y, z]`（投影后的世界坐标，地理坐标需先用 `engine.map.projectArrayCoordinate()` 转换） |
| `{ instance, instanceIndex }` | 实例化对象中的单个实例，如 `{ instance: geoInstancedMesh, instanceIndex: 5 }` |

### options

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `lock` | boolean | `true` | 是否锁定视角 |
| `range` | number | - | 观察距离（米） |
| `radius` | number | - | 观察距离（米），与 `range` 同义 |
| `pitch` | number | `0` | 俯仰角（度） |
| `heading` | number | `0` | 方位角（度） |
| `height` | number | - | 高度偏移（米） |
| `extraDir` | number | - | 额外方向修正角度（度） |
| `duration` | number | `0` | 过渡持续时间（毫秒），0 表示持续追踪 |
| `easing` | string\|function | `'linear'` | 缓动函数 |
| `inside` | boolean | `false` | 车内视角：相机放到目标中心，`range`/`radius`/`pitch`/`heading` 被忽略，只有 `height` 生效（驾驶位高度）；目标对象在追踪期间被隐藏 |
| `insideMask` | string | 内置图片 | 车内视角遮罩 PNG 的 URL |

> `range` 与 `radius` 同时传入时以 `radius` 为准。未传时距离为 0。

## 车内视角

```javascript
tracker.track(vehicle, {
    inside: true,
    height: 1.5,                        // 驾驶位高度（米）
    insideMask: 'images/car-inside.png' // 可选，自定义遮罩
});

// 停止后移除遮罩，并恢复目标对象的可见性
tracker.stop();
```

> 默认遮罩路径由静态属性 `mapvthree.ObjectTracker.DEFAULT_INSIDE_MASK` 提供，可整体覆盖。如果需要完全自定义遮罩 DOM，可在 tracker 上定义 `createInsideMask()` 方法并返回一个元素，它会被插入引擎容器。

## 追踪实例化对象中的单个实例

```javascript
tracker.track({ instance: instancedMesh, instanceIndex: 5 }, {
    range: 50,
    pitch: 45,
});
```

## 回调函数

```javascript
tracker.onStart = () => console.log('开始追踪');
tracker.onFinish = () => console.log('追踪完成');
tracker.onUpdate = (state) => {
    console.log('目标位置:', state.point);
};

// 帧追踪回调（ObjectTracker 特有）
tracker.onTrackFrame = (lastState, currentState) => {
    // lastState: 上一帧状态（首帧为 null）
    // currentState: {point: [lng,lat,alt], hpr: {heading,pitch,roll}}
};
```

## 多目标切换

```javascript
const targets = [car1, car2, car3];
let currentIndex = 0;

function switchTarget(index) {
    // 运行中直接调用 track() 只会切换目标，range/pitch 等新参数不生效，因此先 stop()
    tracker.stop();
    tracker.track(targets[index], {
        range: 80,
        pitch: 50,
        lock: true,
        duration: 1500,
        easing: 'ease-in-out'
    });
    currentIndex = index;
}

switchTarget(0);
```

## 资源清理

```javascript
tracker.stop();
engine.remove(tracker);
```
