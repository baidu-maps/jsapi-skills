# EffectPoint 特效点

用于创建带动画效果的点标记，支持扇形雷达、气泡、波纹、呼吸、雷达扫描等特效类型。基于实例化渲染，可高效绘制大量特效点。

> 注意：动画效果需要在引擎初始化时设置 `rendering.enableAnimationLoop = true`。

## 基础用法

```javascript
// 创建扇形雷达特效
const effectPoint = engine.add(new mapvthree.EffectPoint({
    type: 'Fan',
    color: 0xff0000,
    size: 50
}));

// 设置数据源
const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: {}
}]);
effectPoint.dataSource = data;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `type` | string | `'Bubble'` | 特效类型，见下表；未指定或无法识别时使用 `Bubble` |
| `color` | string/number | `'rgb(255, 0, 0)'` | 颜色，支持十六进制数值或颜色字符串 |
| `size` | number | `100` | 尺寸 |
| `duration` | number | `5000` | 动画间隔时长（毫秒） |
| `keepSize` | boolean | `true` | 是否保持屏幕像素大小，不随缩放变化 |
| `vertexColors` | boolean | `false` | 是否通过数据携带颜色 |
| `vertexSizes` | boolean | `false` | 是否通过数据携带尺寸 |
| `segmentAngle` | number | `0.25 * Math.PI` | 雷达扇形弧度值，仅 `type: 'Radar'` 时有效 |
| `sideColor` | string/array | `[0.87, 0.98, 1.0]` | 最外圈底色，仅 `type: 'RadarLayered'` 时有效；数组形式取值 0-1 |
| `opacity` | number | `1` | 透明度 |

### 特效类型 (type)

| 类型 | 说明 |
|------|------|
| `'Bubble'` | 气泡脉冲向外扩散（默认） |
| `'Fan'` | 扇形雷达 |
| `'Wave'` | 水波纹扩散 |
| `'Breath'` | 呼吸缩放 |
| `'Radar'` | 旋转雷达扫描（可配合 `segmentAngle`） |
| `'RadarLayered'` | 分层环纹雷达（可配合 `sideColor`） |
| `'RadarSpread'` | 雷达扩散 |

## 各类型示例

### Bubble / Breath / Wave

三者参数相同，只需切换 `type`：

```javascript
const bubble = engine.add(new mapvthree.EffectPoint({
    // type 省略即为 'Bubble'；可改为 'Breath' 或 'Wave'
    color: 'rgba(90, 160, 117, 1.0)',
    size: 100,
    duration: 5000,
    keepSize: true,
}));
bubble.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(geojsonData);
```

### RadarLayered 分层雷达

```javascript
const radarLayered = engine.add(new mapvthree.EffectPoint({
    type: 'RadarLayered',
    color: '#22ee55',
    size: 50,
    sideColor: [1.0, 0.78, 0.0],   // 最外圈底色
}));
```

### RadarSpread 扩散雷达

```javascript
const radarSpread = engine.add(new mapvthree.EffectPoint({
    type: 'RadarSpread',
    color: '#c53de1',
    size: 50,
}));
```

## 示例：批量特效点

```javascript
const effectLayer = engine.add(new mapvthree.EffectPoint({
    type: 'Wave',
    color: 0x00ffff,
    size: 40,
    vertexColors: true,
    vertexSizes: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([
    {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [116.404, 39.915] },
        properties: { color: '#ff0000', size: 60 }
    },
    {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [116.410, 39.920] },
        properties: { color: '#00ff00', size: 40 }
    }
]);
data.defineAttribute('color', 'color');
data.defineAttribute('size', 'size');
effectLayer.dataSource = data;
```

颜色也可以用回调生成：

```javascript
data.defineAttribute('color', p => Math.random() * 0xffffff);
```

## 示例：雷达扫描

```javascript
const radar = engine.add(new mapvthree.EffectPoint({
    type: 'Radar',
    color: 0x00ff00,
    size: 80,
    segmentAngle: Math.PI / 3  // 60度扇形
}));

radar.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: {}
}]);
```

## 属性修改

EffectPoint 使用属性代理模式，直接赋值即可修改：

```javascript
effectPoint.color = 0xff00ff;
effectPoint.size = 100;
effectPoint.opacity = 0.5;
effectPoint.duration = 3000;
effectPoint.segmentAngle = Math.PI;   // 仅 Radar
effectPoint.sideColor = '#ffc800';    // 仅 RadarLayered
```

可代理修改的属性：`color`、`size`、`size3`、`height`、`duration`、`opacity`、`vertexColors`、`vertexSizes`、`segmentAngle`、`sideColor`。

> `type` 只在构造时生效，需要切换特效类型时请重新创建实例。

## 自定义实例变换

可覆盖 `getInstanceLocalMatrix` 为每个实例提供独立的变换矩阵，例如按数据缩放：

```javascript
import * as THREE from 'three';

effectPoint.getInstanceLocalMatrix = (coordinates, dataItem, index) => {
    const matrix = new THREE.Matrix4();
    const scale = dataItem.attributes.count;
    matrix.makeScale(scale, scale, scale);
    return matrix;
};
```

`clone()` 会一并复制自定义的 `getInstanceLocalMatrix`。

## 注意事项

1. **动画循环**：带动画的类型（如 `Bubble`、`Breath`、`Wave`、`Radar`）依赖 `rendering.enableAnimationLoop = true`，否则画面静止。
2. **尺寸单位**：默认 `keepSize: true`，`size` 为屏幕像素；设为 `false` 后 `size` 按地理尺寸（米）计算，会随缩放变化。
3. **发光效果**：配合 `engine.rendering.bloom.enabled = true` 可以得到更明显的光晕。
