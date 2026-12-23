# Editor 编辑器

## 概述

Editor 是地图编辑器组件，提供要素绘制、编辑功能。支持多边形、线、点、圆、矩形等几何类型。

测量功能由子类 Measure 提供，见 [measure.md](./measure.md)。

## 绘制类型

通过 `mapvthree.Editor.DrawerType` 或顶层导出的 `mapvthree.DrawerType` 访问：

```javascript
mapvthree.Editor.DrawerType = {
    POLYGON: 'polygon',
    LINE: 'line',
    POINT: 'point',
    CIRCLE: 'circle',
    RECTANGLE: 'rectangle'
}
```

## 基本用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const editor = engine.add(new mapvthree.Editor({
    type: mapvthree.Editor.DrawerType.POLYGON,
    enableMidpointHandles: true,
    singleMode: false
}));

editor.setStyle({
    fillColor: '#ff0000',
    fillOpacity: 0.5,
    strokeColor: '#ffffff',
    strokeWidth: 2
});

editor.start({ continuous: false });
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `type` | string | `'polygon'` | 默认绘制类型 |
| `enableMidpointHandles` | boolean | `false` | 启用中点标记 |
| `singleMode` | boolean | `false` | 单要素模式 |
| `showLabel` | boolean | `false` | 显示测量标签 |
| `continuousDrawing` | boolean | `false` | 连续绘制模式 |
| `renderOptions` | object | - | 渲染选项 |
| `renderOptions.depthTest` | boolean | `true` | 是否启用深度测试 |
| `renderOptions.transparent` | boolean | `true` | 是否启用透明 |
| `renderOptions.renderOrder` | number | `0` | 渲染顺序 |
| `controlPoints.vertex.color` / `.size` | string / number | - | 顶点控制点颜色 / 尺寸 |
| `controlPoints.midpoint.color` / `.size` | string / number | - | 中点控制点颜色 / 尺寸 |
| `clampToGround` | boolean | `false` | 绘制结果、预览和控制点贴合三维实体表面（地形、3DTiles 等） |
| `groundTargets` | Object3D[] | 自动发现 | 贴合的目标对象根节点；空数组表示不贴合任何对象 |
| `editAxes` | `{x, y, z}` | 全部 `true` | 编辑控制点时允许移动的轴，显式设为 `false` 才禁用 |

## 属性

| 属性 | 类型 | 读写 | 说明 |
|------|------|------|------|
| `type` | string | 读写 | 当前绘制类型，修改后下一次 `start()` 生效 |
| `showLabel` | boolean | 读写 | 是否显示测量标签 |
| `singleMode` | boolean | 建议构造时设置 | 单要素模式，绘制新要素时清除旧要素 |
| `clampToGround` | boolean | 读写 | 是否贴合三维表面 |
| `groundTargets` | Object3D[] | 读写 | 贴合目标 |
| `renderOptions` | Object | 读写 | 渲染选项 |

## 绘制控制

```javascript
// 切换类型后开始绘制
editor.type = mapvthree.Editor.DrawerType.LINE;
editor.start();

// 连续绘制：完成一个要素后自动开始下一个
editor.start({ continuous: true });

// 停止当前绘制
editor.stop();
```

## 样式配置

| 属性 | 类型 | 说明 | 适用类型 |
|------|------|------|----------|
| `fillColor` | string | 填充颜色 | polygon, circle, rectangle, point |
| `fillOpacity` | number | 填充透明度 (0-1) | polygon, circle, rectangle, point |
| `strokeColor` | string | 边框颜色 | 全部 |
| `strokeWidth` | number | 边框宽度（像素） | 全部 |
| `strokeOpacity` | number | 边框透明度 (0-1) | 全部 |
| `pointRadius` | number | 点半径 | point |
圆的半径不属于样式，保存在要素的 `properties.radius`（米），见下方「Feature 数据结构」。

正在绘制时调用 `setStyle()` 会实时更新当前要素。

```javascript
// 为特定类型设置样式
editor.setStyle({ strokeColor: '#00ff00', strokeWidth: 3 }, mapvthree.Editor.DrawerType.LINE);

// 获取样式
const style = editor.getStyle(mapvthree.Editor.DrawerType.POLYGON);

// 更新要素样式（合并）
editor.updateFeatureStyle('feature-id', { fillColor: '#00ff00' });

// 替换要素样式
editor.updateFeatureStyle('feature-id', { fillColor: '#0000ff' }, true);

// 批量更新
editor.updateFeatureStyle(['feature-1', 'feature-2'], { strokeWidth: 3 });
```

### 主题与分层样式

类型声明中 `setStyle()` 已标记为 deprecated（仍可使用），推荐的新接口按「主题 → 类型 → 状态 → 单要素」分层覆盖：

| 方法 | 说明 |
|------|------|
| `setTheme(partialTheme)` / `getTheme()` | 全局主题，浅合并。字段：`fillColor`、`strokeColor`、`opacity`、`strokeWidth`、`vertexFill`、`vertexSize`、`midpointFill`、`midpointSize`、`pointSize`、`handleEdge` |
| `setTypeStyle(type, style)` / `getTypeStyle(type)` | 按形状类型覆盖，`style` 支持 `fillColor`、`strokeColor`、`strokeWidth`、`pointSize` |
| `setStateStyle(state, type, style)` / `getStateStyle(state, type)` | 按状态覆盖，`state` 用 `mapvthree.Editor.EditorState` |
| `setFeatureStyle(id, style)` / `getFeatureStyle(id)` / `clearFeatureStyle(id)` | 单要素覆盖，`id` 可为数组 |
| `bringToFront(featureId)` | 把要素提到最上层 |

`mapvthree.Editor.EditorState`：

| 常量 | 值 | 说明 |
|------|----|------|
| `DRAWING` | `'drawing'` | 绘制中（落点预览） |
| `CREATED` | `'created'` | 已创建的要素 |
| `EDITING` | `'editing'` | 编辑中（拖拽顶点） |

```javascript
editor.setTheme({ fillColor: '#3388ff', strokeColor: '#ffffff', vertexSize: 10 });
editor.setTypeStyle(mapvthree.Editor.DrawerType.LINE, { strokeWidth: 4 });
editor.setStateStyle(
    mapvthree.Editor.EditorState.EDITING,
    mapvthree.Editor.DrawerType.POLYGON,
    { fillColor: '#ffcc00' }
);
editor.setFeatureStyle('feature-id', { fillColor: '#00ff00' });
```

## 编辑功能

```javascript
// 编辑所有要素
editor.enableEdit();

// 编辑指定 ID 的要素
editor.enableEdit('feature-id');

// 使用过滤函数
editor.enableEdit((feature) => feature.geometry.type === 'Polygon');

// 编辑并为要素创建测量标签（第二个参数 createMeasureLabels，默认 false）
editor.enableEdit(null, true);

// 关闭编辑
editor.disableEdit();
```

## 键盘快捷键

| 快捷键 | 功能 | 适用场景 |
|--------|------|----------|
| **Delete** | 删除选中顶点 | 编辑模式 |
| **Escape** | 取消当前绘制或编辑 | 绘制/编辑中 |
| **右键点击** | 撤销上一步操作 | 绘制模式 |

## 数据管理

```javascript
// 导出所有数据（GeoJSON）
const allData = editor.exportData();

// 导出特定类型
const polygonData = editor.exportData(mapvthree.Editor.DrawerType.POLYGON);

// 导入数据
editor.importData(geojson, { clear: true, fitBounds: true });

// 删除
editor.delete();                              // 删除所有
editor.delete(mapvthree.Editor.DrawerType.POLYGON);  // 删除特定类型
editor.deleteById('feature-id');              // 根据 ID 删除
editor.deleteById(['feature-1', 'feature-2']);

// 显示/隐藏
editor.show();
editor.hide(mapvthree.Editor.DrawerType.LINE);
```

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `exportData(type?)` | Object | GeoJSON FeatureCollection |
| `importData(data, options?)` | boolean | 导入 FeatureCollection 或 Feature。`options.clear` 默认 `true`，`options.fitBounds` 默认 `true` |
| `delete(type?)` | number | 删除的要素数量 |
| `deleteById(idOrIds)` | number | 删除的要素数量 |
| `show(type?)` / `hide(type?)` | number | 受影响的要素数量 |
| `circleToPolygon(feature, { vertices })` | Object | 把圆要素（Point + radius）转成 Polygon，`vertices` 默认 20；非圆要素原样返回 |

```javascript
editor.addEventListener('created', (e) => {
    const polygon = editor.circleToPolygon(e.feature, { vertices: 64 });
    console.log(polygon.geometry.type); // 圆形要素转换后为 'Polygon'
});
```

## Feature 数据结构

导出数据遵循 GeoJSON，不同绘制类型对应如下：

| 绘制类型 | geometry.type | properties 特有字段 |
|----------|---------------|---------------------|
| `polygon` | `Polygon` | `shape: 'polygon'` |
| `line` | `LineString` | `shape: 'line'` |
| `point` | `Point` | `shape: 'point'` |
| `circle` | `Point` | `shape: 'circle'`，`radius`（米） |
| `rectangle` | `Polygon` | `shape: 'rectangle'` |

导入时用 `properties.shape` 标记类型；圆形要素必须在 `properties.radius` 中提供半径。

```javascript
editor.importData({
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            id: 'polygon-1',
            geometry: {
                type: 'Polygon',
                coordinates: [[[116.51, 39.79], [116.52, 39.79], [116.52, 39.80], [116.51, 39.80], [116.51, 39.79]]],
            },
            properties: { name: '多边形' },
        },
        {
            type: 'Feature',
            id: 'circle-1',
            geometry: { type: 'Point', coordinates: [116.515, 39.795] },
            properties: { shape: 'circle', radius: 100 },
        },
    ],
}, { clear: true });

editor.enableEdit();
console.log(JSON.stringify(editor.exportData(), null, 2));
```

## 状态查询

| 属性 | 类型 | 说明 |
|------|------|------|
| `isDrawing` | boolean | 是否正在绘制 |
| `isEditing` | boolean | 是否正在编辑 |

## 事件

| 事件 | 参数 | 说明 |
|------|------|------|
| `start` | `{drawerType, options}` | 调用 `start()` 时 |
| `drawStart` | `{drawerType, options}` | 每开始绘制一个新要素时（连续绘制会多次触发） |
| `created` | `{feature}` | 要素创建完成 |
| `update` | `{feature}` | 要素更新（绘制中、编辑中） |
| `delete` | `{feature}` | 要素删除 |
| `featureClick` | `{featureId, feature}` | 点击要素 |

```javascript
editor.addEventListener('created', (e) => console.log('要素创建:', e.feature));
editor.addEventListener('featureClick', (e) => editor.enableEdit(e.featureId));
```

## 完整示例

```javascript
const engine = new mapvthree.Engine(document.getElementById('map'), {
    map: { center: [116.516, 39.799], range: 500 }
});

const editor = engine.add(new mapvthree.Editor({
    type: mapvthree.Editor.DrawerType.POLYGON,
    enableMidpointHandles: true
}));

editor.setStyle({
    fillColor: '#ff0000',
    fillOpacity: 0.5,
    strokeColor: '#ffffff',
    strokeWidth: 2
});

editor.addEventListener('created', () => {
    console.log('当前数据:', JSON.stringify(editor.exportData(), null, 2));
});

editor.addEventListener('featureClick', (e) => editor.enableEdit(e.featureId));

editor.start({ continuous: false });
```

### 单要素模式

每次只保留最新绘制的要素：

```javascript
const editor = engine.add(new mapvthree.Editor({
    type: mapvthree.Editor.DrawerType.POLYGON,
    enableMidpointHandles: true,
    singleMode: true,
}));

editor.addEventListener('created', () => console.log('当前要素:', editor.exportData()));
editor.start();
```

### 贴合三维表面绘制

在地形或 3DTiles 上绘制时，让结果和控制点贴合表面：

```javascript
const editor = engine.add(new mapvthree.Editor({
    type: mapvthree.Editor.DrawerType.LINE,
    clampToGround: true,
    // groundTargets: [tileset],  // 可选，只贴合指定对象
}));
editor.start();
```

## 资源清理

```javascript
editor.delete();
engine.remove(editor);   // 移除时会自动释放内部资源
```
