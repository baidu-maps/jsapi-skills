# Heatmap 热力图使用指南

## 概述

Heatmap 将大量点数据以热力形式可视化，通过颜色渐变展示数据密度分布。支持 2D（`Heatmap`）和 3D（`Heatmap3D`）两种组件，两者是独立的类，参数不同。

## 基础用法

```javascript
const heatmap = engine.add(new mapvthree.Heatmap({
    radius: 100,
    opacity: 0.8,
    gradient: {
        0: 'rgba(0,0,255,1)',
        0.3: 'rgba(0,255,0,1)',
        0.6: 'rgba(255,255,0,1)',
        1: 'rgba(255,0,0,1)'
    }
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.404, 39.915] },
            properties: { value: 100 }
        }
    ]
});
// 热力权重读取 count 属性；字段名不同时用 defineAttribute 映射
data.defineAttribute('count', 'value');
heatmap.dataSource = data;
```

## Heatmap 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `gradient` | object | `{0:'rgba(0,0,255,1)', 0.3:'rgba(0,255,0,1)', 0.6:'rgba(255,255,0,1)', 1:'rgba(255,0,0,1)'}` | 颜色梯度映射，格式 `{stop: 'color'}`，stop 取值 0~1 |
| `opacity` | number | `1` | 透明度 (0-1) |
| `minValue` | number | `0` | 最小值映射 |
| `maxValue` | number | `1` | 最大值映射 |
| `radius` | number | `100` | 影响半径 |
| `keepSize` | boolean | `false` | 是否保持像素大小（true 为像素单位，false 为米单位） |
| `attenuateMValueFactor` | number | `0` | 径向渐变衰减速度因子，值越大衰减越快 |

> `radius` / `maxValue` 的默认值以运行时为准（`100` / `1`）；类型声明注释中写的 `30` / `100` 与实际行为不一致。建议显式传入这两个参数。

## Heatmap3D 构造参数

Heatmap3D 是独立的类（不继承 Heatmap），以立体起伏的形式展示热力：

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `gradient` | object | `{0.4:'rgba(0,0,255,1)', 0.6:'rgba(0,255,0,1)', 0.8:'rgba(255,255,0,1)', 1:'rgba(255,0,0,1)'}` | 颜色梯度映射 |
| `opacity` | number | `1` | 透明度整体系数 |
| `heightRatio` | number | `100` | 高度系数，热力值最大处的抬升高度 |
| `maxValue` | number | `1` | 最大热力值 |
| `radius` | number | `100` | 热力绘制半径 |

> **注意：3D 热力图只适用于小面积范围（区、乡镇级别以下），大面积覆盖（省、市级别以上）会有明显性能问题。** Heatmap3D 会先在 Canvas 上绘制整片范围的热力灰度图再映射为纹理，画布边长上限为 2048px，覆盖范围越大，精度越低、开销越高。大范围数据请使用 2D `Heatmap`。

## 数据格式

热力权重来自数据源的 `count` 属性，未定义时每个点权重为 1：

```javascript
// 标准 GeoJSON
{
    type: 'FeatureCollection',
    features: [{
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [116.404, 39.915] },
        properties: { value: 100 }
    }]
}
```

```javascript
data.defineAttribute('count', 'value');        // 字段映射
data.defineAttribute('count', p => p.value / 10); // 或回调计算
```

## 属性修改

### Heatmap

以下属性可直接赋值，立即生效：

```javascript
heatmap.gradient = { 0: 'red', 0.5: 'white', 1: 'yellow' };
heatmap.radius = 50;
heatmap.minValue = 0;
heatmap.maxValue = 10;
heatmap.opacity = 0.6;
heatmap.keepSize = true;
heatmap.attenuateMValueFactor = 0.9;
```

根据缩放级别动态调整半径：

```javascript
engine.addPrepareRenderListener(() => {
    const zoom = engine.map.getZoom();
    heatmap.radius = 10 * Math.min(Math.max((zoom - 1) * 0.2, 0.3), 1);
});
```

### Heatmap3D

`opacity`、`heightRatio` 修改后立即生效。`gradient`、`radius`、`maxValue` 只在生成热力纹理时读取，修改后需要触发一次数据更新：

```javascript
heatmap3d.heightRatio = 1200;
heatmap3d.radius = 80;
heatmap3d.needsUpdate = true;   // 重新生成热力纹理
```

## 示例：人口密度热力图

```javascript
const heatmap = engine.add(new mapvthree.Heatmap({
    radius: 80,
    opacity: 0.8,
    maxValue: 100,
    gradient: {
        0: '#2c3e50',
        0.3: '#3498db',
        0.5: '#2ecc71',
        0.7: '#f1c40f',
        1: '#e74c3c'
    }
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: generatePopulationData()
});
data.defineAttribute('count', 'population');
heatmap.dataSource = data;
```

## 示例：像素半径热力图

`keepSize: true` 时半径按屏幕像素计算，缩放地图时热力斑点大小不变：

```javascript
const heatmap = engine.add(new mapvthree.Heatmap({
    radius: 30,
    keepSize: true,
    maxValue: 10,
    attenuateMValueFactor: 0.9,
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojsonData);
data.defineAttribute('count');
heatmap.dataSource = data;
```

## 示例：3D 热力图

```javascript
const heatmap3d = engine.add(new mapvthree.Heatmap3D({
    radius: 100,
    maxValue: 2,
    heightRatio: 1200,
    opacity: 0.8,
    gradient: {
        0: '#0088fe',
        0.5: '#00c6fb',
        1: '#ff0080'
    }
}));

const data = await mapvthree.GeoJSONDataSource.fromURL('points.geojson');
data.defineAttribute('count');
heatmap3d.dataSource = data;
```

Heatmap3D 同时支持平面地图和地球模式；地球模式下会把数据投影到切平面上计算，并自动旋转贴合球面。

## 资源释放

`engine.remove(heatmap)` 会释放热力图的材质、几何体和离屏渲染目标。
