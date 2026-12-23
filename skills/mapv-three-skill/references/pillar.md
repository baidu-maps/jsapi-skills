# Pillar 柱体

柱状体组件，支持柱形（pillar）和锥形（cone）两种形状。常用于数据柱状图、建筑物标记等场景。基于实例化渲染，可高效绘制大量柱体。

## 基础用法

```javascript
// 创建柱形
const pillar = engine.add(new mapvthree.Pillar({
    shape: 'pillar',
    height: 100,
    radius: 10
}));

// 创建锥形：底部半径用 size 指定
const cone = engine.add(new mapvthree.Pillar({
    shape: 'cone',
    height: 80,
    size: 15
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: {}
}]);
pillar.dataSource = data;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `shape` | string | `'pillar'` | 形状类型：`'pillar'`（柱形）或 `'cone'`（锥形） |
| `color` | string/array | `[80, 20, 170, 0.8]` | 颜色。实际显示颜色由 `gradient` / 分带颜色决定，见下方「着色方式」 |
| `opacity` | number | `1` | 透明度（0-1） |
| `height` | number | `1` | 柱体高度（米） |
| `radius` | number | `6` | 柱形半径（米），同时作为 `radiusTop` 和 `radiusBottom` 的默认值。锥形不使用该参数 |
| `radiusTop` | number | `radius` | 柱形顶部半径 |
| `radiusBottom` | number | `radius` | 柱形底部半径 |
| `size` | number | - | 锥形底部半径；`shape: 'cone'` 且未开启 `vertexSizes` 时必须提供 |
| `radialSegments` | number | `4` | 径向分段数（4 为方柱，32 近似圆柱） |
| `heightSegments` | number | `1` | 高度分段数 |
| `openEnded` | boolean | `true` | 是否省略底盖（顶盖始终保留） |
| `vertexHeights` | boolean | `false` | 是否通过数据携带高度 |
| `vertexSizes` | boolean | `false` | 是否通过数据携带大小（横向缩放） |
| `gradient` | object | 蓝→绿→黄→红 | 颜色渐变配置，键为 0-1 的位置，值为颜色 |
| `colorMode` | string | `'gradient'` | 颜色模式：`'gradient'`（渐变）或 `'band'`（分带） |
| `heatmap` | boolean | `true` | 是否开启热力模式 |

## 着色方式

柱体沿高度方向按 `gradient`（或分带颜色）着色。未传 `gradient` 时使用内置渐变 `{0: 'rgba(0,0,255,1)', 0.3: 'rgba(0,255,0,1)', 0.6: 'rgba(255,255,0,1)', 1: 'rgba(255,0,0,1)'}`。需要单色柱体时，可以把渐变的首尾设为同一颜色：

```javascript
const pillar = engine.add(new mapvthree.Pillar({
    height: 300,
    radius: 20,
    radialSegments: 32,
    gradient: { 0: '#4a90e2', 1: '#4a90e2' },
}));
```

### 热力模式（heatmap）

`heatmap: true`（默认）且开启 `vertexHeights` 时，渐变会按「当前柱高 / 所有柱子的最大高度」截取：矮柱只显示渐变的低段颜色，最高的柱子才显示完整渐变，适合用颜色同时表达数值大小。设为 `false` 时每根柱子都显示完整渐变。

### 分带模式（band）

`colorMode: 'band'` 时颜色按等分色带显示，默认四段为蓝、绿、黄、红。

## 数据驱动高度

```javascript
const pillars = engine.add(new mapvthree.Pillar({
    shape: 'pillar',
    radius: 10,
    height: 1,
    color: '#4a90e2',
    vertexHeights: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.404, 39.915] },
            properties: { height: 150 }
        },
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.405, 39.916] },
            properties: { height: 200 }
        }
    ]
});
data.defineAttribute('height', 'height');
pillars.dataSource = data;
```

## 示例：渐变柱状图

```javascript
const pillar = engine.add(new mapvthree.Pillar({
    height: 300,
    radialSegments: 32,
    openEnded: false,
    radius: 20,
    vertexHeights: true,
    gradient: {
        0.0: '#73d19a',  // 底部
        0.5: '#eac654',  // 中部
        1.0: '#d15d3b',  // 顶部
    },
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);
data.defineAttribute('height', p => 100 + 200 * Math.random());
pillar.dataSource = data;
```

## 属性修改

Pillar 的样式属性没有代理到实例上，运行时需要通过材质修改，且要在 `engine.add()` 之后（材质创建后）访问：

```javascript
pillar.material.opacity = 0.8;
pillar.material.heatmap = false;
pillar.material.gradient = { 0.0: '#0000ff', 0.5: '#00ff00', 1.0: '#ff0000' };
pillar.material.bandColors = ['#2c7bb6', '#abd9e9', '#fdae61', '#d7191c']; // colorMode 为 'band' 时生效
```

`height`、`radius`、`radialSegments`、`openEnded` 等几何参数只在构造时生效。需要逐个调整高度时，开启 `vertexHeights` 并更新数据源中的 `height` 字段。

## 注意事项

1. **锥形用 `size`**：`shape: 'cone'` 时底部半径取 `size`，`radius` 对锥形无效；不设 `size` 又没有开启 `vertexSizes` 时锥体无法正确生成。
2. **`openEnded` 只影响底盖**：默认 `true` 时省略底面，柱形顶盖始终保留，锥形顶部自动收口。
3. **单位**：`height`、`radius`、`size` 单位均为米。
