# Twin 孪生车流

## 概述

Twin 是 MapV-Three 的实时孪生车流可视化系统，支持大规模车辆的实时位置更新、模型渲染、动画播放和交互操作。适用于智慧交通、数字孪生城市、自动驾驶仿真等场景。

主要特性：
- 支持多种车型模型（写实风格/极简风格）
- 实时数据推送与插值动画
- 车辆追踪（外部视角/车内视角）
- 车辆颜色自定义
- 附加物体（标签、特效点、DOM 元素等）
- 可选远近景（LOD）展示

> 模拟车流请参考 `mock-twin.md`。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

// 引擎需开启 rendering.enableAnimationLoop: true，否则车辆不会动

// 创建 Twin 实例
const twin = engine.add(new mapvthree.Twin({
    delay: 1000,
    keepSize: true,
    modelConfig: {
        2: mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.CAR,
        3: mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.TRUCK,
    },
}));

// 配置数据处理器
twin.dataProvider
    .process('time', 'timestamp')
    .process('point', item => [item.lon, item.lat, item.altitude])
    .process('dir', item => (90 - item.heading) / 180 * Math.PI)
    .process('modelType', item => item.vehicleType)
    .process('color', item => mapvthree.Twin.REALISTIC_TEMPLATE_COLOR[item.colorName]);

// 推送实时数据（至少要推送两帧，车辆才会出现）
twin.push([
    { id: 'car_001', timestamp: Date.now(), lon: 116.404, lat: 39.915, altitude: 0, heading: 90, vehicleType: 2, colorName: 'white' },
    { id: 'car_002', timestamp: Date.now(), lon: 116.405, lat: 39.916, altitude: 0, heading: 45, vehicleType: 3, colorName: 'blue' },
]);
```

**关键步骤：**
1. 引擎必须设置 `rendering.enableAnimationLoop: true`。
2. 通过 `modelConfig` 配置 modelType 编号与模型地址的映射。
3. 通过 `dataProvider` 把原始字段映射为 Twin 的标准字段。
4. 定时调用 `push()` 推送整帧数据，Twin 内部在相邻两帧之间插值，车辆平滑移动。

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `modelConfig` | object | - | 模型配置，key 为模型类型编号，value 为模型地址（GLB/GLTF） |
| `delay` | number | `2000` | 插值缓冲时间（毫秒）。渲染时刻 = 当前时间 - delay，推荐设为推送间隔的 3-5 倍，见「推送频率与 delay」 |
| `objects` | Array | `[]` | 车辆附加物体数组（如 Label、EffectPoint、DOMPoint 等），每种 modelType 会克隆一份 |
| `objectAttributes` | object | `{}` | 附加物体所需数据属性映射，key 为附加物体的属性名，value 为推送数据中的字段名，如 `{ text: 'speed' }` |
| `extraDir` | number | `0` | 模型额外旋转角度（度），用于修正模型朝向 |
| `keepSize` | boolean | `false` | 模型是否保持像素大小不变（不随缩放变化） |
| `maxScale` | number | `20` | keepSize 开启后模型的最大缩放倍数 |
| `enableColorList` | Array | `['body']` | 支持颜色设置的模型子网格名称列表 |
| `autoClearTrack` | boolean | `true` | 被追踪的车辆不再出现在数据中时，是否自动清除追踪 |
| `lod` | false/object | `false` | 远近景展示配置，见「远近景 LOD」 |

## DataProvider 数据处理器

DataProvider 用于将原始数据转换为 Twin 所需的标准格式，支持链式调用。

```javascript
twin.dataProvider
    .process('time', 'timestamp')                              // 直接映射字段
    .process('point', item => [item.lon, item.lat, item.alt])  // 自定义转换函数
    .process('dir', item => (90 - item.heading) / 180 * Math.PI)
    .process('modelType', item => item.vehicleType)
    .process('color', item => mapvthree.Twin.REALISTIC_TEMPLATE_COLOR[item.colorName])
    .process('scale', item => [1, 1, 1])
    .process('speed', 'speed');
```

### 标准属性列表

| 属性名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| `id` | string/number | 是 | 车辆唯一标识，直接取推送数据中的 `id` 字段 |
| `point` | Array | 是 | 地理坐标 `[经度, 纬度, 高度]`（WGS84） |
| `time` | number | 否 | 毫秒时间戳。未通过 `process('time', ...)` 配置时，每次 push 自动使用当前时间 |
| `dir` | number | 否 | 方向角（弧度），0 = 东，PI/2 = 北。不传时根据前后两帧位置自动计算 |
| `modelType` | number | 是 | 模型类型编号（对应 modelConfig 的 key） |
| `color` | string | 否 | 车辆颜色值 |
| `scale` | Array | 否 | 缩放比例 `[x, y, z]`，默认 `[1, 1, 1]` |
| `speed` | number | 否 | 速度（可用于附加物体显示） |

> **注意**：`process` 的第二个参数可以是字符串（直接复制源数据中的同名属性），也可以是函数（自定义转换逻辑）。

### 映射规则与陷阱

- **按顺序执行**：`process` 按注册顺序依次执行，结果直接写回原始数据对象，后面的函数可以读取前面映射出的字段。
- **字符串映射遇到假值会变成 undefined**：字符串映射只在源字段为真值时复制，源值为 `0`、`''`、`false` 时目标字段会被设为 `undefined`。可能为 0 的字段（如 `modelType: 0`、`heading: 0`）请用函数映射：`.process('modelType', item => item.type)`。
- **point 必须提供**：插值只读取 `point` 字段。原始数据是 `lng` / `lat` 时，需要显式映射：`.process('point', item => [item.lng, item.lat, 0])`。
- **朝向换算**：不同数据源的角度含义不同，常见换算：
  - 北偏角（度，顺时针）：`(90 - item.heading) / 180 * Math.PI`
  - 以北为 0 的弧度偏移：`item.global_heading + Math.PI / 2`

## 推送频率与 delay

Twin 内部按 `当前时间 - delay` 的时刻，在前后两帧之间线性插值。`delay` 越大越能吸收网络抖动，但画面延迟也越大。

| 推送间隔 | 推荐 delay | 说明 |
|----------|-----------|------|
| 200ms | 600-1000ms | 高频实时数据 |
| 1s | 3000-5000ms | 普通实时数据 |
| 2s | 6000-10000ms | 低频数据 |

| 现象 | 原因 |
|------|------|
| 推送了数据但看不到车 | 只推送了 1 帧，插值至少需要 2 帧 |
| 车辆卡顿、跳变 | `delay` 小于推送间隔，缓冲不足 |
| 车辆明显滞后 | `delay` 远大于推送间隔 |
| 时快时慢、忽停忽走 | 推送间隔不均匀 |

### 时间同步

- 每帧的时间取 `data[0].time`，同一次 `push()` 的数据应使用同一个时间戳。
- 首次 `push()` 时，Twin 记录"客户端时间 - 数据时间"作为偏移量，因此数据时间戳可以与本机时钟不一致。
- 之后如果数据到达的滞后量比原偏移多出 `clamp(delay / 5, 200, 1000)` 毫秒，Twin 会重新校准偏移，避免长时间运行后延迟越积越大。
- 时间戳必须是毫秒（13 位），且每帧递增。秒级时间戳或倒序会导致车辆卡住、倒退。

## 方法

### 数据管理

| 方法 | 参数 | 说明 |
|------|------|------|
| `push(data)` | Array | 推送一帧车辆数据（每个元素需包含 `id`），触发实时更新 |
| `reset()` | - | 重置所有状态和数据 |

### 播放控制

| 方法 | 说明 |
|------|------|
| `pause()` | 暂停车流动画，车辆停在当前位置 |
| `start()` | 恢复被 `pause()` 暂停的播放，并修正暂停期间的时间偏移 |

### 车辆追踪

```javascript
// 追踪指定车辆（外部视角），返回当前帧是否存在该车辆
const found = twin.trackById(carId, {
    radius: 100,     // 视角距离（米）
    pitch: 60,       // 俯仰角（度）
    height: 50,      // 高度（米）
});

// 车内视角追踪
twin.trackById(carId, {
    inside: true,
    extraDir: 0,     // 额外角度偏移（度）
});

// 清除追踪
twin.clearTrack();
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `id` | string/number | - | 车辆 ID |
| `option.radius` | number | `100` | 视角距离（米），显式传入时优先于 `range` |
| `option.range` | number | - | 视角距离（米），未传 `radius` 时生效 |
| `option.pitch` | number | `1.2` | 俯仰角（度）。默认值接近垂直俯视，斜视角度可传 `60` 左右 |
| `option.heading` | number | `0` | 方位角（度） |
| `option.height` | number | - | 高度（米） |
| `option.inside` | boolean | `false` | 是否车内视角；车内视角下 radius / pitch / heading 被忽略，只有 height 生效 |
| `option.extraDir` | number | 构造参数 `extraDir` | 额外角度偏移（度） |
| `option.lock` | boolean | `true` | 是否锁定相机朝向跟随车头 |
| `option.duration` | number | `0` | 持续时间（毫秒），0 表示持续追踪 |
| `option.easing` | string/Function | `'linear'` | 缓动函数 |

> 追踪由内部的 ObjectTracker 完成，参数含义与 `object-tracker.md` 一致。`autoClearTrack` 为 `true` 时，被追踪车辆从数据中消失后追踪会自动清除。

### 视觉控制

```javascript
// 按 ID 设置车辆颜色
twin.setColorById('car_001', '#ff0000');
twin.setColorById('car_001', 0xff0000);

// 按模型类型控制可见性
twin.setVisibleByType(2, false);         // 隐藏所有类型为 2 的车辆
twin.setObjectVisibleByType(3, false);   // 隐藏类型为 3 的车辆的附加物体
twin.setObjectVisible(false);            // 隐藏所有附加物体

// 控制整体可见性
twin.visible = false;
```

> `setColorById` 只作用于模型中名称在 `enableColorList` 里的子网格（默认 `body`）。自定义模型的车身网格名称不同时，需要修改 `enableColorList`。

### 查询方法

| 方法/属性 | 返回值 | 说明 |
|------|--------|------|
| `getModelInstance(modelType)` | Object3D | 获取指定模型类型的实例化网格对象（内部类型，未单独导出） |
| `models` | object | 所有模型实例，`{ [modelType]: 实例化网格对象 }`（只读） |
| `dataProvider` | DataProvider | 数据处理器（只读） |
| `getEntityByIntersection(intersection)` | object | 通过射线交集获取实体数据 |
| `getCurrentBuffers()` | object | 获取当前缓冲区数据 |

### 资源管理

| 方法 | 说明 |
|------|------|
| `modelClear()` | 清除模型资源 |
| `objectsClear()` | 清除附加物体 |
| `dispose()` | 完全释放 Twin 对象 |

## 事件

```javascript
// 点击事件
twin.receiveRaycast = true;  // 开启射线检测
twin.addEventListener('click', (e) => {
    console.log('点击的车辆:', e.clickInfo);
});

// 每帧更新事件
twin.addEventListener('ticking', (e) => {
    console.log('当前车辆数:', e.buffers.id.length);
});

// 模型加载完成事件
twin.addEventListener('modelLoaded', (e) => {
    console.log('模型映射:', e.modelMap);
});
```

| 事件 | 触发时机 | 回调参数 |
|------|----------|----------|
| `click` | 点击车辆 | `e.clickInfo` - 车辆数据 |
| `ticking` | 每帧更新 | `e.buffers` - 缓冲区数据，含 `id`、`position`、`modelType`、`color`、`payload`（插值后的完整数据）等数组 |
| `modelLoaded` | 模型加载完成 | `e.modelMap` - 模型映射 |

> **注意**：使用点击事件前需设置 `twin.receiveRaycast = true`。

## 内置模型模板

内置常量既可以通过 `mapvthree.Twin.XXX` 访问，也可以通过 `mapvthree.twinConstants.XXX` 访问，两者内容相同。

### 写实风格

```javascript
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.CAR        // 轿车
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.BUS        // 公交车
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.TRUCK      // 卡车
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.TAXI       // 出租车
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.SUV        // SUV
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.MPV        // MPV
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.MAN        // 行人（男）
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.WOMAN      // 行人（女）
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.BICYCLE    // 自行车
mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.MOTORCYCLE // 摩托车
// ... 20+ 种车型
```

完整常量列表：

| 常量名 | 说明 | 常量名 | 说明 |
|--------|------|--------|------|
| `CAR` | 小汽车 | `MINIBUS` | 小巴 |
| `BUS` | 公交车 | `SMALLBUS` | 中巴 |
| `SUV` | SUV | `AMBULANCE` | 救护车 |
| `MPV` | MPV | `FIRETRUCK` | 消防车 |
| `TAXI` | 出租车 | `POLICECAR` | 警车 |
| `TOUR` | 旅游大巴 | `WATERCAR` | 洒水车 |
| `TRUCK` | 货车 | `DANGEROUS` | 危险品车 |
| `BIGTRUCK` | 大货车 | `MAN` / `WOMAN` | 行人（男/女） |
| `LARGETRUCK` | 重型货车 | `BICYCLE` / `TRICYCLE` | 自行车/三轮车 |
| `SMALLTRUCK` | 小货车 | `MOTORCYCLE` / `ELECTRICBICYCLE` | 摩托车/电动自行车 |
| `TRAFFICCONE` | 交通锥 | | |

### 极简风格

```javascript
mapvthree.Twin.MINIMALIST_TEMPLATE_MODEL.CAR              // 极简轿车
mapvthree.Twin.MINIMALIST_TEMPLATE_MODEL.MAN_ANIMATE      // 带动画行人（男）
mapvthree.Twin.MINIMALIST_TEMPLATE_MODEL.WOMAN_ANIMATE    // 带动画行人（女）
mapvthree.Twin.MINIMALIST_TEMPLATE_MODEL.BICYCLE_ANIMATE  // 带动画自行车
// ... 包含所有写实模型 + 动画版本
```

> 带动画的模型（`*_ANIMATE`）不使用实例化渲染，每辆车是独立的 AnimationModel，有独立的动画混合器，性能开销较高，适合数量较少的场景。无动画模型使用内部的实例化网格渲染，适合大量车辆。

### 后端服务类型映射

```javascript
// 自动映射后端 type 值（3-27）到对应模型
const modelConfig = mapvthree.Twin.SERVICE_TEMPLATE_MODEL;
```

| type | 模型 | type | 模型 |
|------|------|------|------|
| 3 | 小汽车 | 15 | 救护车 |
| 4 | 小巴 | 17 | 洒水车 |
| 5 | 货车 | 18 | SUV |
| 6 | 公交车 | 19 | MPV |
| 7 | 自行车 | 20 | 出租车 |
| 8 | 摩托车 | 21 | 中巴 |
| 9 | 三轮车 | 22 | 旅游大巴 |
| 10 | 行人 | 23 | 公交车 |
| 11 | 交通锥 | 24 | 小货车 |
| 12 | 危险品车 | 25 | 大货车 |
| 13 | 警车 | 26 | 重型货车 |
| 14 | 消防车 | 27 | 货车 |

### 内置颜色

```javascript
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.white    // 白色 #F4F8FC
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.black    // 黑色 #25272F
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.gray     // 灰色 #6F7580
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.blue     // 蓝色 #284CC7
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.red      // 红色 #D11800
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.green    // 绿色 #3FA765
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.brown    // 棕色 #CC7C42
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.yellow   // 黄色 #DBA100
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.orange   // 橙色 #D14D00
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.purple   // 紫色 #8100D1
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.cyanl    // 青色 #00BEA5（注意拼写为 cyanl）
mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.pink     // 粉色 #D37AD0
```

> 也可直接使用任意 CSS 颜色值，如 `'#ff0000'`、`'rgb(255, 0, 0)'`。

### 自定义模型

`modelConfig` 的 value 也可以是自己的 glb/gltf 地址：

```javascript
const twin = engine.add(new mapvthree.Twin({
    modelConfig: {
        2: 'https://your-domain.com/models/custom-car.glb',
        3: mapvthree.twinConstants.REALISTIC_TEMPLATE_MODEL.BUS,
    },
}));
```

## 远近景 LOD

车辆很多时，可以只对相机附近的车辆渲染模型，远处车辆用轻量图元代替：

```javascript
const twin = engine.add(new mapvthree.Twin({
    modelConfig: mapvthree.Twin.SERVICE_TEMPLATE_MODEL,
    lod: {
        distance: 2000,      // 近景距离（米）
        maxModels: 1000,     // 所有类型合计的近景模型上限，可为 0
        hysteresis: 0.15,    // 退出近景距离的附加比例（0-1）
        updateInterval: 200, // 近景集合刷新间隔（毫秒）
        // farObjects: [],   // 远景模板，仅支持 SimplePoint / Icon / Label；传 [] 不绘制远景
    },
}));

twin.lod = false; // 恢复全量模型
```

| 字段 | 默认值 | 说明 |
|------|--------|------|
| `distance` | `2000` | 近景距离（米） |
| `maxModels` | `1000` | 近景模型总数上限 |
| `hysteresis` | `0.15` | 退出距离附加比例，防止临界处来回切换 |
| `updateInterval` | `200` | 刷新间隔（毫秒） |
| `farObjects` | 6 像素圆点 | 远景模板数组 |

> `lod` 赋值会完整替换配置，读取返回快照。被追踪的车辆优先保留为近景模型。`objects` 附加物体仍对全部车辆生效，不受 LOD 筛选。

## 附加物体

Twin 支持为每辆车添加附加物体，如标签（Label）、特效点（EffectPoint）、DOM 元素（DOMPoint）等。

```javascript
// 创建车辆标签（使用 Label）
const label = engine.add(new mapvthree.Label({
    type: 'icontext',
    mapSrc: 'website_assets/images/speed-panel.png',
    iconWidth: 141,
    iconHeight: 54,
    textSize: 14,
    textFillStyle: '#fff',
    textStrokeStyle: 'rgba(0, 0, 0, 0.8)',
    textStrokeWidth: 2,
    pixelOffset: [0, 40],
    keepSize: true,
    depthTest: false,
    transparent: true,
}));

// 创建特效点
const effectPoint = engine.add(new mapvthree.EffectPoint({
    color: 'rgba(210, 160, 57, 1.0)',
    size: 30,
    type: 'Wave',
    duration: 1000,
}));

// 创建 DOM 覆盖物
const domPoint = engine.add(new mapvthree.DOMPoint({
    offset: [-270, -200],
}));
domPoint.renderItem = (feature) => {
    const node = document.createElement('div');
    node.innerText = feature.speed + ' km/h';
    return node;
};

// 将附加物体绑定到 Twin
const twin = engine.add(new mapvthree.Twin({
    modelConfig: { ... },
    objects: [label, effectPoint, domPoint],
    objectAttributes: {
        'text': 'speed',        // 标签文本绑定到 speed 属性
    },
}));

// 数据处理中提供速度数据
twin.dataProvider
    .process('speed', item => item.speed);
```

> 附加物体需要先 `engine.add()` 再传给 Twin。附加物体的详细参数请参考 `label.md`、`effect-point.md` 等对应文档。

## 完整示例

```javascript
const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    rendering: { enableAnimationLoop: true },
});
engine.map.lookAt([113.314, 23.516], { range: 500 });

// 添加天空
engine.add(new mapvthree.DynamicSky());

// 创建标签（使用 Label）
const label = engine.add(new mapvthree.Label({
    type: 'icontext',
    mapSrc: 'website_assets/images/speed-panel.png',
    iconWidth: 141,
    iconHeight: 54,
    textSize: 14,
    textFillStyle: '#fff',
    textStrokeStyle: 'rgba(0, 0, 0, 0.8)',
    textStrokeWidth: 2,
    pixelOffset: [0, 40],
    keepSize: true,
    depthTest: false,
    transparent: true,
}));

// 创建 Twin
const twin = engine.add(new mapvthree.Twin({
    delay: 1000,
    keepSize: true,
    modelConfig: {
        2: mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.CAR,
        3: mapvthree.Twin.REALISTIC_TEMPLATE_MODEL.TRUCK,
    },
    objects: [label],
    objectAttributes: { 'text': 'speed' },
}));

twin.receiveRaycast = true;
twin.addEventListener('click', e => {
    console.log('点击车辆:', e.clickInfo);
});

// 配置数据处理
twin.dataProvider
    .process('time', 'timestamp')
    .process('point', item => [item.x, item.y, item.z])
    .process('dir', item => (90 - item.heading) / 180 * Math.PI)
    .process('modelType', item => item.type < 5 ? 2 : 3)
    .process('color', item => mapvthree.Twin.REALISTIC_TEMPLATE_COLOR.white)
    .process('speed', item => Math.round(item.speed));

// WebSocket 实时数据推送
const socket = io('ws://your-server:8899/');
socket.on('vehicle_data', e => {
    const data = JSON.parse(e.tracks);
    data.forEach(item => { item.timestamp = e.timestamp; });
    twin.push(data);
});
```

## 场景：本地数据回放并追踪车辆

```javascript
const twin = engine.add(new mapvthree.Twin({
    delay: 3000,
    modelConfig: {
        2: mapvthree.Twin.MINIMALIST_TEMPLATE_MODEL.CAR,
    },
}));

twin.dataProvider
    .process('time', 'timestamp')
    .process('point', item => [item.position_lon, item.position_lat, 0])
    .process('dir', item => item.global_heading + Math.PI / 2)
    .process('modelType', () => 2);

// frames: [[{ id, timestamp, position_lon, position_lat, global_heading }, ...], ...]
fetch('data/frames.json').then(rs => rs.json()).then(frames => {
    const trackId = frames[0][0].id;
    const trackOption = { radius: 30, pitch: 70, height: 0 };
    let index = 0;
    function playNextFrame() {
        if (index + 1 >= frames.length) {
            index = 0; // 循环播放
            twin.reset(); // 时间戳回到起点，必须重置，否则时间倒序
            twin.trackById(trackId, trackOption); // autoClearTrack 为 true 时 reset 会清除追踪，需重新设置
        }
        twin.push(frames[index]);
        const interval = index + 1 < frames.length
            ? frames[index + 1][0].timestamp - frames[index][0].timestamp
            : 1000;
        index++;
        setTimeout(playNextFrame, interval);
    }
    playNextFrame();

    // 追踪第一辆车（车辆尚未渲染时 trackById 返回 false，追踪会在车辆出现后生效）
    twin.trackById(trackId, trackOption);
});
```

## 数据排查清单

车辆不显示或行为异常时，按以下顺序检查：

| 检查项 | 说明 |
|--------|------|
| `enableAnimationLoop` | 引擎必须开启 |
| 帧数 | 至少推送 2 帧 |
| `id` | 每辆车唯一且跨帧稳定；ID 复用会导致瞬移 |
| `point` | 映射后为 `[lng, lat, alt]` 有效数字，WGS84 经纬度 |
| `modelType` | 与 `modelConfig` 的 key 对应，否则该车辆静默不渲染 |
| `time` | 毫秒级、逐帧递增、同帧一致 |
| `dir` | 弧度制；角度制会导致朝向错乱 |
| 模型 | `modelLoaded` 事件是否触发，模型 URL 是否可访问 |

```javascript
twin.addEventListener('modelLoaded', e => console.log('已加载模型类型:', Object.keys(e.modelMap)));
twin.addEventListener('ticking', e => console.log('当前渲染车辆数:', e.buffers.id.length));
```

## 资源清理

```javascript
twin.reset();       // 重置数据状态
twin.modelClear();  // 清除模型
twin.objectsClear();// 清除附加物体
twin.dispose();     // 完全释放
engine.remove(twin);
```
