# Circle 圆形

用于高效绘制大量圆形标记。Circle 是屏幕空间渲染的实例化组件，支持自定义颜色、大小、边框等属性。

## 基础用法

```javascript
const circle = engine.add(new mapvthree.Circle({
    color: '#f4f27a',
    borderWidth: 20,
    borderColor: '#b73145',
    opacity: 0.8,
    vertexSizes: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { size: 80 }
}]);
data.defineAttribute('size', 'size');
circle.dataSource = data;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `color` | string | `'#ff8000'` | 填充颜色 |
| `size` | number | `100` | 圆形大小（`keepSize` 为 true 时单位为像素，否则为米） |
| `opacity` | number | `1` | 整体透明度（0-1） |
| `type` | string | `'Default'` | 渲染类型：`'Default'` 或 `'Gradient'` |
| `borderWidth` | number | `1` | 边框宽度（keepSize 为 true 时单位为像素，否则为米） |
| `borderColor` | string | `'#00ff00'` | 边框颜色 |
| `borderOpacity` | number | `1` | 边框透明度（0-1） |
| `fillOpacity` | number | `1` | 填充区域透明度（0-1），设为 `0` 可得到空心圆环 |
| `vertexColors` | boolean | `false` | 是否通过数据携带颜色 |
| `vertexSizes` | boolean | `false` | 是否通过数据携带大小 |
| `keepSize` | boolean | - | 是否保持屏幕大小 |
| `radius` | number | - | 半径 |
| `transparent` | boolean | - | 是否启用透明 |

## 数据属性映射

```javascript
const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);
data.defineAttribute('color', 'color');  // 需 vertexColors: true
data.defineAttribute('size', 'size');    // 需 vertexSizes: true
circle.dataSource = data;
```

## 属性修改

Circle 使用属性代理模式，直接赋值即可：

```javascript
circle.color = '#ff0000';
circle.size = 200;
circle.opacity = 0.5;
circle.borderWidth = 5;
circle.borderColor = '#0000ff';
circle.borderOpacity = 0.8;
circle.fillOpacity = 0;   // 空心环
circle.keepSize = true;
```

可代理修改的属性：`color`、`size`、`size3`、`opacity`、`borderWidth`、`borderColor`、`borderOpacity`、`fillOpacity`、`radius`、`keepSize`、`transparent`。

> `type` 只在构造时生效，切换 `'Default'` / `'Gradient'` 需要重新创建实例。

## 渲染类型

### Default（默认）

标准实心圆形，带可选边框：

```javascript
const circle = engine.add(new mapvthree.Circle({
    color: '#0000ff',
    borderWidth: 20,
    borderColor: '#000000',
    keepSize: true,
    transparent: true,
    opacity: 0.5,
}));
```

### Gradient（渐变）

从中心向边缘渐变透明的圆形：

```javascript
const circleGradient = engine.add(new mapvthree.Circle({
    color: '#f00',
    size: 200,
    borderWidth: 20,
    type: 'Gradient',
    transparent: true,
    opacity: 0.1,
}));
```

## 逐实例颜色和大小（回调映射）

```javascript
const circle = engine.add(new mapvthree.Circle({
    vertexColors: true,
    vertexSizes: true,
    keepSize: true,
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);
data.defineAttribute('color', p => Math.random() * 0xffffff);
data.defineAttribute('size', p => 100 + Math.random() * 100);
circle.dataSource = data;
```

## 发光效果

Circle 的材质支持自发光，配合 bloom 后处理可以得到光晕效果。这些是材质层属性，需要通过 `circle.material` 设置，且要在 `engine.add()` 之后（材质创建后）访问：

```javascript
engine.rendering.bloom.enabled = true;

circle.material.emissiveEnabled = true;
circle.material.emissiveIntensity = 1;
circle.material.emissive = [0.01, 0.01, 0.1];
```

## 碰撞检测

在 `keepSize: true` 时，Circle 会把每个实例的屏幕尺寸提供给碰撞检测，可通过 `engine.rendering.collision.add(circle)` 加入避让，见 [Engine - 碰撞检测](./engine.md#碰撞检测)。`keepSize: false` 时碰撞尺寸为 0，不参与避让。

## 示例：多级预警区域

```javascript
const circles = engine.add(new mapvthree.Circle({
    color: '#ff0000',
    opacity: 0.3,
    borderWidth: 2,
    borderColor: '#ff0000',
    vertexColors: true,
    vertexSizes: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.404, 39.915] },
            properties: { color: '#00ff00', size: 200, level: 'safe' }
        },
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.410, 39.920] },
            properties: { color: '#ff0000', size: 400, level: 'danger' }
        }
    ]
});
data.defineAttribute('color', 'color');
data.defineAttribute('size', 'size');
circles.dataSource = data;
```
