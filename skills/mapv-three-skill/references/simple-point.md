# SimplePoint 简单点

基础点渲染组件，用于高效渲染大量点数据。支持颜色、大小、透明度、形状、描边等属性配置。基于 WebGL Points 原语实现，适合万级以上的大规模散点渲染。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const point = engine.add(new mapvthree.SimplePoint({
    color: 'rgba(250, 90, 50, 1)',
    size: 50,
    vertexColors: true,
    vertexSizes: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { color: '#ff0000', size: 30 }
}]);
data.defineAttribute('color', 'color');
data.defineAttribute('size', 'size');
point.dataSource = data;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `color` | string/number | `0xffff00` | 点颜色 |
| `size` | number | `30` | 点大小（像素） |
| `opacity` | number | `1` | 透明度（0-1），需配合 `transparent: true` |
| `transparent` | boolean | `false` | 是否启用透明 |
| `vertexColors` | boolean | `false` | 是否通过数据携带颜色 |
| `vertexSizes` | boolean | `false` | 是否通过数据携带大小 |
| `shapeType` | number | `PointShapeType.CIRCLE`（`2`） | 点形状，取值见下方 `PointShapeType` |
| `strokeColor` | string/array | `'#000000'` | 描边颜色，仅圆形生效 |
| `strokeWidth` | number | `0` | 描边宽度（像素），`0` 表示不描边，仅圆形生效 |
| `offset` | array | `[0, 0]` | 屏幕偏移 `[x, y]`（像素） |
| `emissive` | string | - | 自发光颜色 |
| `mapSrc` | string | - | 纹理贴图路径，设置后贴图会叠加在点形状上 |
| `clampToGround` | boolean | `false` | 锚点贴合三维实体表面（如 3D Tiles、模型） |
| `groundTargets` | array | - | 贴合的接收对象；省略时自动发现，空数组表示不贴合任何对象 |

### PointShapeType 形状枚举

通过 `mapvthree.PointShapeType` 获取：

| 值 | 常量 | 说明 |
|----|------|------|
| `0` | `PointShapeType.DEFAULT` | 矩形（gl.POINTS 原始方块） |
| `2` | `PointShapeType.CIRCLE` | 圆形（默认，唯一支持 `strokeColor` / `strokeWidth` 描边的形状） |
| `3` | `PointShapeType.SQUARE` | 圆角方块 |
| `4` | `PointShapeType.DIAMOND` | 菱形 |
| `5` | `PointShapeType.STAR` | 五角星 |
| `6` | `PointShapeType.WATERDROP` | 水滴 |

```javascript
const star = engine.add(new mapvthree.SimplePoint({
    shapeType: mapvthree.PointShapeType.STAR,
    size: 16,
    color: '#d340c3',
}));
```

> 旧写法 `uShapeType` 仍可用，与 `shapeType` 等价。数值含义以 `PointShapeType` 为准：圆角方块是 `3`；`1` 没有对应的形状分支，会按 `DEFAULT` 矩形渲染。

## 数据属性映射

通过 `defineAttribute` 映射数据字段：

```javascript
const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);
data.defineAttribute('color', 'color');  // 需 vertexColors: true
data.defineAttribute('size', 'size');    // 需 vertexSizes: true
point.dataSource = data;
```

也可以传入回调函数，参数为该条数据的 `properties`：

```javascript
data.defineAttribute('color', p => Math.random() * 0xffffffff);
data.defineAttribute('size', p => Math.random() * 20);
```

## 属性修改

SimplePoint 使用属性代理模式，直接赋值即可：

```javascript
point.color = 'rgba(0, 255, 0, 1)';
point.size = 20;
point.opacity = 0.5;
point.vertexColors = true;
point.shapeType = mapvthree.PointShapeType.DIAMOND;
point.strokeColor = '#1a73e8';
point.strokeWidth = 2;
point.mapSrc = 'assets/icons/marker.png';
point.transparent = true;   // 修改后自动触发材质更新
```

## 方法

| 方法 | 说明 |
|------|------|
| `dispose()` | 释放 geometry、material 和贴图。`engine.remove(point)` 时自动调用，通常无需手动执行 |
| `addAttributeRename(key, value)` | 添加属性重命名映射。`key` 为组件期望的属性名，`value` 为数据源中的实际属性名 |
| `removeAttributeRename(key)` | 移除指定的属性重命名映射 |
| `clearAttributeRename()` | 清空所有属性重命名映射 |

## 示例：按数据分色

```javascript
const points = engine.add(new mapvthree.SimplePoint({
    size: 12,
    vertexColors: true,
    vertexSizes: true
}));

const features = data.map(item => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: item.coords },
    properties: {
        color: item.value > 80 ? [255, 0, 0] : [0, 255, 0],
        size: 5 + item.value / 10
    }
}));

const ds = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features
});
ds.defineAttribute('color', 'color');
ds.defineAttribute('size', 'size');
points.dataSource = ds;
```

## 示例：带描边的圆点

```javascript
const point = engine.add(new mapvthree.SimplePoint({
    shapeType: mapvthree.PointShapeType.CIRCLE,
    color: '#ffffff',
    size: 20,
    strokeColor: '#1a73e8',
    strokeWidth: 3,
}));
point.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(geojsonData);
```

## 示例：动态添加数据点

运行时可通过 `DataItem` 逐条添加数据：

```javascript
const point = engine.add(new mapvthree.SimplePoint({
    size: 40,
    shapeType: mapvthree.PointShapeType.SQUARE,
}));
point.color = '#00ff0066';

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([]);
point.dataSource = data;

// 点击地图时添加新的点
engine.map.addEventListener('click', e => {
    data.add(new mapvthree.DataItem(e.point));
});
```

## 示例：半透明与自定义贴图

```javascript
// 半透明
const translucent = engine.add(new mapvthree.SimplePoint({
    color: 'blue',
    size: 30,
    opacity: 0.5,
    transparent: true,
}));

// 自定义贴图
const textured = engine.add(new mapvthree.SimplePoint({
    size: 60,
    mapSrc: 'https://example.com/marker.png',
}));
```

## 注意事项

1. **透明度生效条件**：`opacity` 小于 1 时，必须同时设置 `transparent: true`，否则半透明不生效。
2. **数据驱动模式**：开启 `vertexColors` / `vertexSizes` 后，需要在数据源上用 `defineAttribute` 定义 `color` / `size`，否则不生效。
3. **颜色格式**：支持十六进制字符串（`'#ff0000'`）、带透明度的十六进制（`'#00ff0066'`）、RGBA 字符串、`[r, g, b]` 数组，数据驱动时也可以用 `0xffffffff` 形式的整数。
4. **描边以圆形为准**：类型声明中 `strokeColor` / `strokeWidth` 标注为仅 `CIRCLE` 生效，需要描边时优先使用圆形。
5. **资源释放**：`engine.remove(point)` 会自动释放资源，设置过的 `mapSrc` 贴图也会一并释放。
