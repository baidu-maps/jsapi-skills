# 3D 模型加载指南

## 概述

Mapv-three 提供三种模型加载方式：
- **SimpleModel**：单体模型，支持地理坐标定位
- **AnimationModel**：动画模型，支持骨骼动画控制
- **LODModel**：LOD 模型，根据相机距离自动切换精度

大量同几何、同材质的物体（如树木、路灯）请使用 **GeoInstancedMesh** 实例化渲染，见下方「GeoInstancedMesh 实例化网格」。

支持格式：`.glb`（推荐）、`.gltf`

## 基础用法

### SimpleModel

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const model = engine.add(new mapvthree.SimpleModel({
    url: 'assets/models/building.glb',
    point: [116.404, 39.915, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
}));

model.addEventListener('loaded', (e) => {
    console.log('模型加载完成:', e.value);
});
```

#### 传入 Object3D 实例

`object` 参数也可以直接传入 three.js 的 `Object3D`，SimpleModel 负责把它放到地理坐标上：

```javascript
import { Mesh, BoxGeometry, MeshBasicMaterial } from 'three';

const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 'red' }));
const boxModel = engine.add(new mapvthree.SimpleModel({
    object: box,
    point: [116.405, 39.915, 0],
    scale: 10,
}));
```

> `autoYUpToZUp` 只对通过 URL 加载的模型生效。直接传入的 Object3D 不会自动旋转，如果它是 Y-up 的，需要自己处理朝向。

### AnimationModel

```javascript
const animModel = engine.add(new mapvthree.AnimationModel({
    url: 'assets/models/character.glb',
    point: [116.404, 39.915, 0],
    autoPlay: true,
}));

animModel.play(0);       // 播放第1个动画
animModel.stop(0);       // 停止第1个动画
animModel.playAll();     // 播放所有
animModel.stopAll();     // 停止所有
animModel.setSpeed(2);   // 2倍速
animModel.setLoop(true); // 循环播放

// 只针对某一个动画设置
animModel.setSpeed(0.5, 0);  // 第1个动画 0.5 倍速
animModel.setLoop(false, 0); // 第1个动画只播放一次
```

> 动画需要逐帧更新，引擎初始化时需开启 `rendering.enableAnimationLoop: true`，否则动画不会播放。

### LODModel

```javascript
const lodModel = engine.add(new mapvthree.LODModel({
    hysteresis: 0.1,
    levels: [
        { distance: 100, file: 'models/high.glb' },
        { distance: 500, file: 'models/medium.glb' },
        { distance: 1000, file: 'models/low.glb' },
    ]
}));
```

> LODModel 使用 Three.js 世界坐标，不支持直接设置地理坐标。如需地理定位，请使用 SimpleModel，或按下面的方式手动投影。

#### LODModel 地理定位与链式添加层级

```javascript
const position = engine.map.projectArrayCoordinate([113.306, 23.487]);

const lod = engine.add(new mapvthree.LODModel({ hysteresis: 0.2, levels: [] }));
lod.position.set(...position);
lod.scale.setScalar(10);
lod.rotateX(Math.PI / 2); // glb 默认 Y-up，LODModel 不会自动转换

lod.addLevel('assets/models/car_high.glb', 500)
    .addLevel('assets/models/car_low.glb', 1000);

lod.addEventListener('loaded', e => console.log('层级模型加载完成:', e.value));
lod.addEventListener('complete', () => console.log('所有层级加载完成'));
```

## 构造参数

### SimpleModel / AnimationModel

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | string | - | 模型 URL（与 object 二选一） |
| `object` | string/Object3D | - | 模型 URL 或 Object3D 实例 |
| `point` | array/Vector3 | `[0,0,0]` | 地理坐标 `[经度, 纬度, 高度]` |
| `scale` | array/Vector3/number | `[1,1,1]` | 缩放比例 |
| `rotation` | array/Vector3 | `[0,0,0]` | 旋转弧度 `[roll, pitch, heading]` |
| `autoYUpToZUp` | boolean | `true` | 自动转换 Y-up 为 Z-up（仅 URL 加载的模型） |
| `name` | string | `''` | 模型名称 |

**AnimationModel 额外参数：**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `autoPlay` | boolean | `false` | 自动播放第一个动画 |

### LODModel

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `hysteresis` | number | `0.1` | 切换缓冲（0-1），防止在临界距离处来回切换 |
| `levels` | array | `[]` | 层级配置 `[{distance, file, hysteresis?}]` |
| `levels[].distance` | number | - | 切换距离（世界坐标单位） |
| `levels[].file` | string | - | 该层级的模型文件路径 |
| `levels[].hysteresis` | number | - | 该层级的缓冲系数，覆盖全局 `hysteresis` |

## 方法

### SimpleModel

```javascript
model.setTransform({ point: [116.41, 39.92, 100], rotation: [0, 0, Math.PI / 4], scale: 2 });
model.setTransform({ point: [116.41, 39.92, 100] }); // 只改位置
model.point = [lng, lat, z];
```

| 方法/属性 | 说明 |
|------|------|
| `setTransform({ point?, rotation?, scale? })` | 设置位置、旋转、缩放，未传的字段保持不变 |
| `point`（setter） | 设置地理位置 `[经度, 纬度, 高度]` |
| `autoYUpToZUp`（只读） | 是否自动将 Y-up 转为 Z-up |
| `dispose()` | 释放模型资源 |

### AnimationModel

| 方法 | 参数 | 说明 |
|------|------|------|
| `play(index)` | 动画索引（默认 0） | 播放动画 |
| `stop(index)` | 动画索引（默认 0） | 停止动画 |
| `playAll()` | - | 播放所有 |
| `stopAll()` | - | 停止所有 |
| `setSpeed(speed, index?)` | 速度，索引（可选） | 设置播放速度，1 为正常速度；不传索引则作用于所有动画 |
| `setLoop(loop, index?)` | 是否循环，索引（可选） | 设置循环模式；不传索引则作用于所有动画 |

| 属性 | 类型 | 说明 |
|------|------|------|
| `mixer` | AnimationMixer | three.js 动画混合器 |
| `animationActions` | Array | 模型内所有动画对应的 AnimationAction |

### LODModel

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `addLevel(file, distance, hysteresis)` | this | 添加层级，可链式调用 |
| `removeLevel(file)` | this | 移除层级 |
| `getCurrentLevel()` | number | 当前层级索引 |
| `getCurrentModel()` | Promise&lt;Object3D&gt; | 当前显示的模型（异步） |
| `getModel(level)` | Promise&lt;Object3D&gt; | 指定层级的模型（异步） |
| `destroyModel()` | - | 释放所有层级的几何体、材质和纹理 |
| `dispose()` | - | 释放资源 |

| 属性 | 类型 | 说明 |
|------|------|------|
| `levels` | Array | 读写层级配置 |
| `hysteresis` | number | 读写缓冲系数 |
| `transform` | Object | 读写 `{ translate, rotation, scale }` |
| `isInit` | boolean | 模型是否已初始化（只读） |

```javascript
const model = await lodModel.getCurrentModel();
lodModel.hysteresis = 0.2;
lodModel.transform = { translate: [100, 0, 100], rotation: [0, Math.PI / 2, 0], scale: 2 };
```

## 事件

| 事件 | 触发时机 | e.value |
|------|----------|---------|
| `loaded` | 模型加载完成（LODModel 为单个层级加载完成） | 模型实例 |
| `complete` | LODModel 所有层级加载完成 | LODModel 实例 |

## GeoInstancedMesh 实例化网格

把大量几何体和材质相同的物体合并成一次绘制，减少 draw call。每个实例的位置来自数据源（DataSource）中的点坐标，详见 [DataSource 数据源](./datasource.md)。

### 构造函数

```javascript
new mapvthree.GeoInstancedMesh(geometry, material)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `geometry` | BufferGeometry | 几何体实例 |
| `material` | Material | 材质实例 |

### 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `dataSource` | DataSource | 数据源，每个点生成一个实例，设置后自动更新 |
| `enableInstanceColor` | boolean | 是否启用实例颜色，开启后读取数据源的 `color` 属性 |
| `getInstanceLocalMatrix` | Function | 可选回调 `(coordinates, dataItem, index) => Matrix4`，返回单个实例的本地变换（缩放、旋转），默认返回 null（不额外变换）。该回调未在类型声明中公开，属于可覆盖的钩子 |

### 示例

```javascript
import * as THREE from 'three';
import * as mapvthree from '@baidumap/mapv-three';

const loader = new mapvthree.GLTFLoader();
loader.load('assets/models/palm_tree.glb', gltf => {
    const tree = gltf.scene.children[0];

    const instancedMesh = engine.add(
        new mapvthree.GeoInstancedMesh(tree.geometry, tree.material)
    );

    // 每个点生成一棵树
    const dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(pointFeatures);
    dataSource.defineAttribute('color', () => Math.random() * 0xffffff);

    instancedMesh.enableInstanceColor = true;
    instancedMesh.dataSource = dataSource;

    // 可选：每个实例单独缩放/旋转
    instancedMesh.getInstanceLocalMatrix = (coordinates, dataItem, index) => {
        const s = dataItem.attributes.scale || 1;
        return new THREE.Matrix4()
            .makeRotationZ(Math.PI * Math.random())
            .scale(new THREE.Vector3(s, s, s));
    };

    // 事件中 e.entity.index 为实例索引
    instancedMesh.addEventListener('click', e => console.log('点击实例:', e.entity.index));
    instancedMesh.addEventListener('mouseenter', e => console.log('进入实例:', e.entity.index));
    instancedMesh.addEventListener('mouseleave', e => console.log('离开实例:', e.entity.index));
});
```

> 上例使用包内导出的 `mapvthree.GLTFLoader`；也可以用 three.js 自带的 `GLTFLoader`。只取 `children[0]` 时，模型应是单个 Mesh；多 Mesh 模型需要为每个 Mesh 各建一个 GeoInstancedMesh。

## 配合路径追踪

```javascript
const vehicle = engine.add(new mapvthree.SimpleModel({
    url: 'assets/models/car.glb',
    point: [116.404, 39.915, 0]
}));

const tracker = engine.add(new mapvthree.PathTracker());
tracker.track = routeCoordinates;
tracker.object = vehicle;
tracker.start({ duration: 30000, range: 200, pitch: 45 });
```

## 注意事项

1. **动画循环**：AnimationModel 等需要逐帧更新的对象，引擎初始化时需开启 `rendering.enableAnimationLoop: true`。
2. **坐标系统**：
   - SimpleModel / AnimationModel 的 `point` 接受地理坐标 `[经度, 纬度, 高度]`，内部自动投影。
   - LODModel 和直接 `engine.add()` 的 Object3D 需要先调用 `engine.map.projectArrayCoordinate([lng, lat])` 得到投影坐标，再设置 `position`。
   - GeoInstancedMesh 的位置来自数据源中的地理坐标，内部自动投影。
3. **Y-up 到 Z-up**：glb/gltf 默认 Y-up，mapv-three 使用 Z-up。SimpleModel 和 AnimationModel 在 URL 加载时自动转换（`autoYUpToZUp` 默认 `true`）；LODModel 或手动加载的模型需要自己调用 `model.rotateX(Math.PI / 2)`。
4. **模型缓存**：SimpleModel / AnimationModel 对相同 URL 只请求一次，之后克隆已加载的模型，多次创建同一模型不会重复下载。
5. **LOD 防抖**：`hysteresis` 用于防止相机在切换距离附近时层级来回跳变，可以全局设置，也可以在单个层级上覆盖。
6. **资源清理**：通过 `engine.remove(model)` 移除模型时会释放资源。LODModel 可调用 `destroyModel()` 释放所有层级的几何体、材质和纹理。
