# Polyline 折线

有宽度的线组件，支持虚线、渐变、箭头、流动动画、纹理和贝塞尔曲线。通过 `flat` / `clampToGround` 参数选择渲染模式：普通模式为屏幕空间线，`flat` 模式为 XY 平面拉伸线，`clampToGround` 模式贴合三维实体表面。

## 基础用法

```javascript
// 普通折线（屏幕空间）
const polyline = engine.add(new mapvthree.Polyline({
    flat: false,
    color: 0xff0000,
    lineWidth: 4
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: [[116.404, 39.915], [116.405, 39.920], [116.406, 39.918]]
    }
}]);
polyline.dataSource = data;
```

```javascript
// 贴地折线（XY平面拉伸）
const fatLine = engine.add(new mapvthree.Polyline({
    flat: true,
    color: 0x00ff00,
    lineWidth: 5
}));
fatLine.dataSource = data;
```

```javascript
// 贴合三维表面（地形、3D Tiles、模型等）
const groundLine = engine.add(new mapvthree.Polyline({
    clampToGround: true,
    color: '#00ff00',
    lineWidth: 5
}));
groundLine.dataSource = data;
```

## 渲染模式对比

| 特性 | 普通模式 (flat: false) | 贴地模式 (flat: true) | 表面贴合 (clampToGround: true) |
|------|----------------------|---------------------|------------------------------|
| 渲染方式 | 屏幕空间线条 | XY 平面拉伸宽线 | 投影到三维实体表面 |
| 线宽单位 | 屏幕像素 | 默认像素（`keepSize: true`），可改为地理单位 | 同贴地模式 |
| 适用场景 | 道路、轨迹、边界线 | 地面标线、管线、河流、飞线 | 起伏地形或倾斜摄影上的路线 |

`clampToGround` 优先于 `flat`。运行时修改 `polyline.clampToGround` 会重建内部渲染对象，并保留颜色、线宽、虚线、动画、渐变、箭头等样式。

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `flat` | boolean | `false` | 是否贴地模式（平面拉伸线宽，不控制三维表面贴合） |
| `clampToGround` | boolean | `false` | 是否贴合三维实体表面 |
| `groundTargets` | array | - | 贴合的接收对象；省略时自动发现，空数组表示不贴合任何对象 |
| `color` | string/number | `'#00ffff'` | 线条颜色 |
| `lineWidth` | number | `4` | 线条宽度 |
| `height` | number | - | 线条高度 |
| `opacity` | number | `1` | 透明度（0-1） |
| `transparent` | boolean | - | 是否启用透明 |
| `alphaTest` | number | `0` | 透明度测试阈值，小于该值的像素不渲染 |
| `vertexColors` | boolean | - | 是否使用顶点颜色 |
| `emissive` | string | - | 自发光颜色 |
| `map` | string | - | 纹理贴图路径 |
| `isCurve` | boolean | `false` | 是否自动生成贝塞尔曲线 |
| `gradient` | object/null | `null` | 沿每条线长度方向的渐变色标，见下方「渐变」 |
| `arrow` | object/null | `null` | 沿线重复绘制的方向箭头，见下方「箭头」 |

### 虚线参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `dashed` | boolean | `false` | 是否渲染虚线 |
| `dashArray` | number | `20` | 每段虚线（实心+空心）的长度 |
| `dashOffset` | number | `0` | 虚线起始偏移 |
| `dashRatio` | number | `0.5` | 实心部分占每段长度的比例 |

### 贴地模式参数（flat: true）

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `keepSize` | boolean | `true` | 是否保持像素线宽（缩放时线宽不变） |
| `mapSrc` | string | - | 纹理贴图路径 |
| `mapGap` | number | `50` | 纹理贴图间隔（相对线宽的倍数）。值过大可能看不到纹理，可尝试设为 `0` |
| `antialias` | boolean | - | 是否启用抗锯齿 |
| `raycastBuffer` | number | `0` | 拾取缓冲区，调大后鼠标更容易点中细线 |

### 流动动画参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enableAnimation` | boolean | `false` | 是否启用流动动画 |
| `enableAnimationChaos` | boolean | `false` | 是否开启不规则动画（各条线不同步），贴地模式可用 |
| `animationSpeed` | number | `1` | 动画速度 |
| `animationTailType` | `1 \| 2` | - | 尾迹类型：`1` 按线长度比例，`2` 按固定长度 |
| `animationTailRatio` | number | `0.2` | 尾迹长度占整条线的比例（`animationTailType: 1`） |
| `animationTailLength` | number | `100` | 尾迹固定长度（`animationTailType: 2`） |
| `animationIdle` | number | `1000` | 动画间隔时间（毫秒） |
| `animationInterval` | number | `0` | 重复间隔比例，值越大间隔越大，`0` 表示不重复 |

> 流动动画需要在引擎初始化时设置 `rendering.enableAnimationLoop = true`。

## 样式配置

### 虚线

```javascript
const dashedLine = engine.add(new mapvthree.Polyline({
    lineWidth: 4,
    color: '#ffff00',
    dashed: true,
    dashArray: 20,
    dashRatio: 0.5,
    dashOffset: 0
}));
```

### 贝塞尔曲线

```javascript
const curveLine = engine.add(new mapvthree.Polyline({
    lineWidth: 4,
    color: '#ff00ff',
    isCurve: true
}));
```

开启 `isCurve` 后只取每条线的首尾两点生成 3D 贝塞尔弧线，中间坐标会被忽略。

### 渐变

`gradient` 是按每条线长度归一化的色标对象，键为 0-1 的位置，至少需要两个不同位置的色标。颜色支持十六进制、颜色名、`rgb()` / `rgba()` 字符串：

```javascript
const line = engine.add(new mapvthree.Polyline({
    lineWidth: 6,
    gradient: {
        0: '#00ff00',
        0.5: 'yellow',
        1: 'rgba(255, 0, 0, 1)',
    },
}));

// 运行时整体替换，设为 null 恢复原颜色
line.gradient = { 0: '#0000ff', 1: '#00ffff' };
line.gradient = null;
```

### 箭头

`arrow` 沿输入点顺序重复绘制方向箭头：

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `color` | string | `'#ffffff'` | 箭头颜色 |
| `length` | number | `12` | 箭头长度（米），必须大于 0 |
| `spacing` | number | `40` | 箭头周期（米），不能小于 `length` |
| `speed` | number | `0` | 移动速度（米/秒），`0` 表示静止 |
| `reverse` | boolean | `false` | 同时反转箭头朝向和移动方向 |

```javascript
const road = engine.add(new mapvthree.Polyline({
    flat: true,
    lineWidth: 10,
    color: '#2b6cff',
    arrow: {
        color: '#ffffff',
        length: 12,
        spacing: 40,
        speed: 20,
    },
}));

// 运行时整体替换（返回的对象只读），设为 null 关闭
road.arrow = { color: '#ffd400', length: 8, spacing: 30, speed: 0 };
road.arrow = null;
```

参数不合法（如 `spacing < length`、颜色格式不支持）时会抛出异常。

## 虚线流动动画

通过持续修改 `dashOffset` 实现流动效果：

```javascript
const line = engine.add(new mapvthree.Polyline({
    lineWidth: 4,
    dashed: true,
    dashArray: 20,
    dashRatio: 0.5
}));

let offset = 0;
function animate() {
    offset += 0.5;
    line.dashOffset = offset;
    requestAnimationFrame(animate);
}
animate();
```

## 示例：拖尾流光

```javascript
const flowLine = engine.add(new mapvthree.Polyline({
    flat: true,
    color: '#00ffff',
    lineWidth: 6,
    keepSize: true,
    enableAnimation: true,
    animationTailType: 1,
    animationTailRatio: 0.3,
    animationSpeed: 1,
}));
flowLine.dataSource = data;
```

## 飞线效果

飞线是贴地模式的典型用法：`isCurve: true` 把首尾两点生成 3D 弧线，`enableAnimation: true` 让高亮拖尾沿弧线流动。通常叠加两层：半透明的静态底线 + 高亮的动画飞线。

```javascript
import * as mapvthree from '@baidumap/mapv-three';
import {DoubleSide, Color} from 'three';

// 引擎初始化（略，需 rendering.enableAnimationLoop: true，并开启 bloom）
engine.rendering.bloom.enabled = true;

const center = [106.472739, 29.561524];
const targets = [
    [106.476, 29.565],
    [106.469, 29.558],
    [106.480, 29.560],
];

// 起点 -> 终点
const dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(targets.map(target => ({
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: [[center[0], center[1], 0], target],
    },
    properties: {},
})));

// 飞线层：高亮、带拖尾动画
const flyline = engine.add(new mapvthree.Polyline({
    flat: true,
    isCurve: true,
    color: new Color(10.2, 10.4, 0.2),   // 分量大于 1 的 HDR 颜色，配合 bloom 发光
    lineWidth: 6,
    keepSize: true,
    enableAnimation: true,
    enableAnimationChaos: true,          // 各条线动画不同步
    animationTailType: 2,                // 固定长度拖尾
    animationTailLength: 20,
    animationSpeed: 0.1,
    animationIdle: 100,
    animationInterval: 10,
}));
flyline.material.side = DoubleSide;     // 弧线竖起后两面可见
flyline.dataSource = dataSource;

// 底线层：半透明静态弧线
const baseLine = engine.add(new mapvthree.Polyline({
    flat: true,
    isCurve: true,
    color: 0x00ff00,
    opacity: 0.2,
    transparent: true,
    keepSize: true,
    lineWidth: 5,
}));
baseLine.material.side = DoubleSide;
baseLine.dataSource = dataSource;
```

## 属性修改

Polyline 继承自 `THREE.Group`，内部通过 Proxy 把属性读写转发到当前模式的渲染对象，直接赋值即可：

```javascript
polyline.color = '#ff0000';
polyline.lineWidth = 6;
polyline.opacity = 0.8;
polyline.dashOffset = 10;
polyline.enableAnimation = true;
polyline.animationSpeed = 2;
polyline.clampToGround = true;   // 切换为表面贴合模式
```

## 数据属性映射

```javascript
data.defineAttribute('color', 'strokeColor');  // 需 vertexColors: true

// 也可以用回调为每条线生成颜色
data.defineAttribute('color', p => Math.random() * 0xffffff);
```

## 事件交互

```javascript
polyline.addEventListener('click', e => {
    console.log('线被点击', e.entity);
});
```

贴地模式下线较细时，可以调大 `raycastBuffer` 扩大拾取范围：

```javascript
const line = engine.add(new mapvthree.Polyline({
    flat: true,
    lineWidth: 4,
    raycastBuffer: 5,
}));
```

## 注意事项

1. **动画循环**：`enableAnimation` 需要 `rendering.enableAnimationLoop = true`，否则动画不播放。
2. **虚线透明**：贴地模式的虚线建议同时设置 `transparent: true`，空白部分才会正确透出。
3. **发光效果**：飞线发光需要 `engine.rendering.bloom.enabled = true`，并使用分量大于 1 的 HDR 颜色（如 `new Color(10, 10, 0)`）。
4. **数据格式**：使用 `LineString` / `MultiLineString` 类型的 GeoJSON。
5. **细线场景**：只需要 1px 线条且数据量很大时，用 [SimpleLine](./simple-line.md) 性能更好。
