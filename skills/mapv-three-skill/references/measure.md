# Measure 测量工具

## 概述

Measure 继承自 Editor，提供距离测量、面积测量、点坐标测量功能。默认显示测量标签，支持连续测量和自定义标签样式。

Measure 继承 Editor 的全部方法（`start`、`stop`、`setStyle`、`exportData`、`importData` 等），见 [editor.md](./editor.md)。

## 测量类型

通过 `mapvthree.Measure.MeasureType` 或顶层导出的 `mapvthree.MeasureType` 访问：

| 类型 | 枚举值 | 值 | 对应绘制类型 | 说明 |
|------|--------|----|--------------|------|
| 距离测量 | `Measure.MeasureType.DISTANCE` | `'distance'` | `line` | 测量线条长度 |
| 面积测量 | `Measure.MeasureType.AREA` | `'area'` | `polygon` | 测量多边形面积 |
| 点测量 | `Measure.MeasureType.POINT` | `'point'` | `point` | 测量点坐标 |

## 基本用法

```javascript
const measure = engine.add(new mapvthree.Measure({
    type: mapvthree.Measure.MeasureType.DISTANCE
}));

measure.start();
measure.stop();
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `type` | MeasureType | `DISTANCE` | 测量类型 |
| `enableMidpointHandles` | boolean | `true` | 显示中点控制点 |
| `continuousDrawing` | boolean | `false` | 连续测量 |
| `clampToGround` | boolean | `false` | 预览、结果和标签锚点贴合三维表面 |
| `groundTargets` | Object3D[] | 自动发现 | 贴合目标，空数组表示不贴合 |
| `measurementMode` | `'horizontal'` \| `'space'` | 见说明 | 计算方式。`horizontal` 忽略高程；`space` 叠加端点高差，不沿地表积分。构造时开启 `clampToGround` 默认 `horizontal`，否则默认 `space`，之后不随贴地开关变化 |
| `renderOptions` | object | 见下方 | 渲染选项 |

**renderOptions 默认值：**
```javascript
{ depthTest: false, transparent: true, renderOrder: 100 }
```

> Measure 内部自动设置 `showLabel: true` 和 `singleMode: true`。

## 距离测量

```javascript
const measure = engine.add(new mapvthree.Measure({
    type: mapvthree.Measure.MeasureType.DISTANCE
}));

measure.setStyle({ strokeColor: '#ffff00', strokeWidth: 3 });

measure.setDistanceFormatter((distance) => {
    return distance < 1000
        ? `${distance.toFixed(1)} 米`
        : `${(distance / 1000).toFixed(2)} 公里`;
});

measure.start();
```

## 面积测量

```javascript
const areaMeasure = engine.add(new mapvthree.Measure({
    type: mapvthree.Measure.MeasureType.AREA
}));

areaMeasure.setStyle({
    fillColor: '#52c41a',
    fillOpacity: 0.3,
    strokeColor: '#52c41a',
    strokeWidth: 2
});

areaMeasure.setAreaFormatter((area) => {
    if (area < 10000) return `${area.toFixed(1)} 平方米`;
    if (area < 1000000) return `${(area / 10000).toFixed(2)} 公顷`;
    return `${(area / 1000000).toFixed(2)} 平方公里`;
});

areaMeasure.start();
```

## 点坐标测量

```javascript
const pointMeasure = engine.add(new mapvthree.Measure({
    type: mapvthree.Measure.MeasureType.POINT
}));

pointMeasure.setPointFormatter((point) => {
    return `经度: ${point[0].toFixed(6)}\n纬度: ${point[1].toFixed(6)}`;
});

pointMeasure.start();
```

## 建议样式

```javascript
// 点测量
measure.setStyle({ fillColor: '#ff4d4f', pointRadius: 10, fillOpacity: 1 });

// 距离测量
measure.setStyle({ strokeColor: '#1890ff', strokeWidth: 2, strokeOpacity: 1 });

// 面积测量
measure.setStyle({ fillColor: '#52c41a', fillOpacity: 0.3, strokeColor: '#52c41a', strokeWidth: 2, strokeOpacity: 1 });
```

## 切换测量类型

```javascript
measure.setType(mapvthree.Measure.MeasureType.AREA);
measure.start();

// 切换计算方式
measure.measurementMode = 'horizontal';
```

## 获取与清除结果

```javascript
// 获取所有测量结果
const all = measure.getMeasurements();

// 获取特定类型结果
const distances = measure.getMeasurementsByType(mapvthree.Measure.MeasureType.DISTANCE);

// 清除所有
measure.clear();

// 清除特定类型
measure.clearByType(mapvthree.Measure.MeasureType.DISTANCE);
```

## 测量结果结构

`getMeasurements()` / `getMeasurementsByType()` 返回数组，每个元素为：

```javascript
{
    featureId: 'string',
    type: 'distance',     // 'distance' | 'area' | 'point'
    feature: { ... },     // 对应的 GeoJSON Feature
    result: { ... },      // 按类型不同，见下方
}
```

距离测量 `result`：

```javascript
{
    totalDistance: 1234.56,              // 总距离（米）
    formattedTotalDistance: '1.23 km',   // 经 setDistanceFormatter 格式化
    segments: [
        { distance: 500.12, formattedDistance: '500.1 m' },
        { distance: 734.44, formattedDistance: '734.4 m' },
    ],
    coordinates: [[lng, lat], ...],
}
```

面积测量 `result`：

```javascript
{
    area: 50000.0,                // 面积（平方米）
    formattedArea: '5.00 公顷',
    perimeter: 1000.0,            // 周长（米）
    formattedPerimeter: '1.00 km',
    coordinates: [[lng, lat], ...],
}
```

点测量 `result`：

```javascript
{
    longitude: 116.516303,
    latitude: 39.799170,
    altitude: 0,
    formattedPoint: '116.516303, 39.799170',
    coordinates: [116.516303, 39.799170],
}
```

```javascript
measure.addEventListener('created', () => {
    measure.getMeasurements().forEach(({ type, result }) => {
        if (type === 'distance') console.log('总长(米):', result.totalDistance);
        if (type === 'area') console.log('面积(平方米):', result.area);
    });
});
```

## 自定义标签渲染

```javascript
measure.setLabelRenderer((value) => {
    const div = document.createElement('div');
    div.innerText = value.attributes.text;
    div.style.cssText = `
        background: rgba(0,0,0,0.8);
        color: #fff;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
    `;

    if (value.attributes.isMain) {
        div.style.fontWeight = 'bold';
        div.style.fontSize = '14px';
    }

    return div;
});
```

**value.attributes 属性：**

| 属性 | 类型 | 说明 |
|------|------|------|
| `text` | string | 标签显示文本 |
| `type` | string | 测量类型 |
| `isMain` | boolean | 是否为主标签（总计值） |
| `isSegment` | boolean | 是否为分段标签 |
| `value` | number | 原始数值 |
| `index` | number | 标签序号 |
| `position` | number[] | 标签位置坐标 |

## 编辑测量结果

```javascript
measure.enableEdit();
measure.enableEdit('feature-id');
measure.enableEdit((feature) => feature.properties.measureType === 'distance');
measure.disableEdit();
```

与 Editor 不同，Measure 的 `enableEdit` 只接受一个参数，编辑时不会额外创建新的测量标签。

## 事件

```javascript
measure.addEventListener('created', (e) => console.log('测量完成'));
measure.addEventListener('start', () => console.log('开始测量'));
measure.addEventListener('update', (e) => console.log('当前值:', e));
```

## 状态属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `isDrawing` | boolean | 是否正在绘制（只读） |
| `isEditing` | boolean | 是否正在编辑（只读） |
| `measureType` | string | 当前测量类型，切换类型推荐用 `setType()` |
| `measurementMode` | `'horizontal'` \| `'space'` | 计算方式，可读写 |

## 静态计算方法

`@baidumap/mapv-three` 导出的 `Measure` 没有静态计算方法（`getLength`、`getSegementLength`、`getArea`、`getSpaceArea` 在类型声明和构建产物中都不存在），不要调用。需要数值时：

- 交互测量：用实例的 `getMeasurements()` 读取 `result.totalDistance` / `result.area` 等字段（见上方「测量结果结构」）。
- 纯计算 GeoJSON 面积：可用 `mapvthree.geojsonUtils.computeGeoJSONArea`。

## 完整示例

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const measure = engine.add(new mapvthree.Measure({
    type: mapvthree.MeasureType.DISTANCE,
}));

measure.setStyle({ strokeColor: '#1890ff', strokeWidth: 2, strokeOpacity: 1 });
measure.setDistanceFormatter((m) => (m > 1000 ? `${(m / 1000).toFixed(2)} km` : `${m.toFixed(0)} m`));

measure.addEventListener('created', () => {
    console.log('测量结果:', measure.getMeasurements());
});

measure.start({ continuous: false });

// 切到面积测量
// measure.setType(mapvthree.MeasureType.AREA);
// measure.start();
```

## 资源清理

```javascript
measure.clear();
engine.remove(measure);
```
