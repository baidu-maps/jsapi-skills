# DataSource 数据源

## 概述

DataSource 是管理地理数据的核心抽象类。负责数据格式转换、属性映射和数据操作。几乎所有可视化组件都通过 `layer.dataSource = dataSource` 绑定数据。

## 数据源类型

| 类型 | 说明 | 适用场景 |
|------|------|----------|
| **DataSource** | 基础抽象类 | 动态生成、实时更新 |
| **GeoJSONDataSource** | GeoJSON 格式（推荐） | 大多数地理可视化 |
| **JSONDataSource** | 通用 JSON 格式 | 非标准格式数据 |
| **CSVDataSource** | CSV 表格数据（支持WKT格式） | 点数据、表格导入 |

详细用法见 [GeoJSONDataSource](./datasource/geojson-datasource.md)、[JSONDataSource](./datasource/json-datasource.md)、[CSVDataSource](./datasource/csv-datasource.md)、[DataItem](./datasource/dataitem.md)。

## 快速开始

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [{
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [116.404, 39.915] },
        properties: { id: 'bj', name: '北京', value: 100 },
    }],
});

// 定义属性映射
dataSource.defineAttribute('color', p => (p.value > 50 ? 0xff0000 : 0x00ff00));

const pointLayer = engine.add(new mapvthree.SimplePoint({
    size: 20,
    vertexColors: true,
}));
pointLayer.dataSource = dataSource;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `id` | string | 自动生成时间戳 | 数据源唯一标识 |
| `attributes` | object | `{}` | 属性映射配置，规则同 `defineAttributes` |
| `coordType` | string | - | 坐标类型（用于坐标转换） |

## 公共属性

| 属性 | 类型 | 只读 | 说明 |
|------|------|------|------|
| `data` | object | 是 | 解析后的 buffer 格式数据 |
| `userData` | object[] | 是 | 解析后的 array 格式数据 |
| `size` | number | 是 | 数据项数量 |
| `dataItems` | DataItem[] | 是 | 所有数据项数组 |
| `objects` | Array | 否 | 连接的可视化对象 |
| `needsUpdate` | boolean | 否 | 是否需要更新 |

## 坐标系统

- 默认坐标为 WGS84 经纬度：点 `[lng, lat]` 或 `[lng, lat, alt]`，高度单位为米。
- 线、面坐标遵循 GeoJSON 嵌套规则：LineString `[[lng, lat], ...]`，Polygon `[[[lng, lat], ...]]`（外环在前，内环为孔洞），Multi* 再多一层。
- 已投影的坐标可以通过 DataItem 的 `crs` 属性声明源投影（如 `{ crs: 'EPSG:3857' }`），数据源会自动转换。
- 直接用坐标数组构造 `DataItem` 时只会生成**点**。线和面请使用 GeoJSON Feature（或 GeoJSONDataSource）。

## 公共方法

### 数据加载

```javascript
await data.load('https://example.com/data.geojson');
```

> `load(url)` 直接用 `fetch(url)` 请求，不支持传入请求头等 fetch 选项。需要鉴权时先自己 `fetch`，再用 `setData()` 或 `fromGeoJSON()` 等方法传入数据。

### 属性映射

```javascript
// 设置单个 attribute
data.defineAttribute('color', 'fillColor');

// 字段名与目标属性同名时可省略第二个参数
data.defineAttribute('size');

// 链式调用
data.defineAttribute('color', 'fillColor').defineAttribute('size', 'height');

// 批量设置（推荐）
data.defineAttributes({
    color: 'fillColor',
    size: (attrs) => attrs.value / 10
});

// 移除
data.undefineAttribute('color');
data.undefineAllAttributes();
```

**映射规则：**

- 第二个参数是字符串时，取数据项 `attributes` 中的同名字段。
- 第二个参数是函数时，签名为 `(attributes, dataItem, subIndex, dataIndex) => value`：`attributes` 为属性对象，`dataItem` 为 DataItem 实例，`subIndex` 为多要素（MultiPoint 等）内的子索引，`dataIndex` 为数据项在数据源中的索引。
- 字符串映射的字段不存在或为 `null` 时，该元素的值为 `undefined`，图层会按自身默认值处理。
- `setAttributeValues(id, {...})` 修改的是数据项的 `attributes`，只有映射读取了这些字段时才会反映到渲染上。例如映射为 `defineAttribute('color', 'color')` 或函数中读取 `attrs.color`。
- 映射在数据源下一次更新时重新计算，修改映射后无需手动刷新。

### 共享数据源与属性重命名

一个数据源可以被多个图层共享，通过图层的 `addAttributeRename(图层属性名, 数据源属性名)` 区分：

```javascript
const sharedDS = mapvthree.GeoJSONDataSource.fromGeoJSON(features);
sharedDS.defineAttribute('color1', (p, item, j, i) => new THREE.Color(i / total, 0, 0));
sharedDS.defineAttribute('color2', (p, item, j, i) => new THREE.Color(0, i / total, 0));

const layer1 = engine.add(new mapvthree.SimplePoint({ vertexColors: true }));
layer1.addAttributeRename('color', 'color1'); // 图层的 color 读取数据源的 color1
layer1.dataSource = sharedDS;

const layer2 = engine.add(new mapvthree.SimplePoint({ vertexColors: true }));
layer2.addAttributeRename('color', 'color2');
layer2.dataSource = sharedDS;

// layer1.removeAttributeRename('color');
// layer1.clearAttributeRename();
```

### 数据操作

```javascript
// 添加
data.add(new mapvthree.DataItem([116.39, 39.9], { name: '北京' }));
data.add([item1, item2, item3]);  // 批量添加

// 移除（支持 DataItem、ID 或数组）
data.remove('featureId');
data.remove(['id1', 'id2']);

// 设置属性值
data.setAttributeValue('featureId', 'color', [255, 0, 0]);
data.setAttributeValues('featureId', { color: [255, 0, 0], size: 20 });
data.setAttributeValues(['id1', 'id2'], { size: 20 }); // 多个 ID

// 设置坐标
data.setCoordinates('featureId', [116.40, 39.91]);

// 获取
const item = data.get(0);              // 第 0 个渲染元素的解析结果
const dataItem = data.getDataItem(0);  // 第 0 个渲染元素对应的原始 DataItem
const dataIndex = data.getDataItemIndex(0); // 渲染元素索引 → 数据项索引
```

> `get` / `getDataItem` 的参数是**渲染元素索引**。MultiPoint 等多要素会拆成多个渲染元素，此时渲染索引和数据项索引不同，可用 `getDataItemIndex` 换算。
>
> `setAttributeValue(s)` / `setCoordinates` 通过 ID 定位数据项，ID 不存在时静默忽略。

### 数据管理

```javascript
data.exportToGeoJSON();
data.clear();
data.setFilter((dataItem, index) => dataItem.attributes.visible === true);
data.setData(newData);
data.dispose();
```

## 事件

| 事件 | 参数 | 说明 |
|------|------|------|
| `afterRemove` | `[{ id, item }, ...]` | 数据移除后触发，参数为被移除项的数组 |
| `afterAdd` | - | 可以注册，但 v1.8.0 源码中不会派发，不要依赖它 |

```javascript
data.addEventListener('afterRemove', (removed) => {
    removed.forEach(({ id }) => console.log('已移除:', id));
});
```

## DataItem 数据项

```javascript
const item = new mapvthree.DataItem(
    [116.39, 39.9],               // 点坐标，或 GeoJSON Feature
    { id: 'bj', name: '北京', value: 100 }  // 附加属性
);
```

| 属性 | 类型 | 说明 |
|------|------|------|
| `id` | string/number | 唯一标识，取自属性中的 `id`；只能设置一次；未设置时加入数据源后自动生成 `_gid_N` |
| `coordinates` | Array | 经纬度坐标 |
| `attributes` | object | 属性对象（GeoJSON 的 `properties` 与附加属性合并后的结果） |
| `type` | number | 几何类型，对应 `GEOMETRY_TYPE_POINT` / `GEOMETRY_TYPE_LINE` / `GEOMETRY_TYPE_POLYGON` |
| `isMulti` | boolean | 是否为多要素 |
| `isValid` | boolean | 数据项是否有效 |

> DataItem 没有 `geometry` 和 `properties` 属性，请使用 `coordinates`、`type`、`attributes`，或用 `toGeoJSON()` 导出。详见 [DataItem](./datasource/dataitem.md)。

## 基础示例

```javascript
const data = new mapvthree.DataSource();

data.add([
    new mapvthree.DataItem([116.39, 39.9], { name: '北京', value: 100 }),
    new mapvthree.DataItem([121.47, 31.23], { name: '上海', value: 90 }),
]);

const points = engine.add(new mapvthree.SimplePoint({ vertexColors: true }));
points.dataSource = data;

data.defineAttributes({
    color: (attrs) => attrs.value > 90 ? [255, 0, 0] : [0, 255, 0],
    size: (attrs) => attrs.value / 10
});
```

## 实时数据更新

```javascript
const data = new mapvthree.DataSource();

// 定时更新位置
setInterval(async () => {
    const positions = await fetch('/api/positions').then(r => r.json());
    positions.forEach(pos => {
        data.setCoordinates(pos.id, [pos.lng, pos.lat]);
    });
}, 1000);
```

> `add`、`remove`、`setAttributeValues`、`setCoordinates`、`setData` 都只是把操作排队并标记 `needsUpdate`，数据源会在下一次渲染时统一处理，无需手动调用 `update`。

## 数据过滤

```javascript
data.setFilter((dataItem, index) => dataItem.attributes.value > 50);
data.setFilter(null);  // 移除过滤器（已被过滤掉的数据不会自动恢复）
```

**过滤器的生效时机：**

- 过滤器在数据**加入数据源时**执行，返回 `false` 的数据项不会被加入。它不会重新筛选已经在数据源中的数据。
- `setData()` / `add()` / `fromGeoJSON()` 等只把数据排队，真正加入发生在数据源下一次更新（通常是下一帧渲染）。所以在创建数据源后同步调用 `setFilter` 仍然有效；一旦数据已经处理过，再设置过滤器就不会影响它们。
- 对已有数据更换条件时，设置新过滤器后重新 `setData(原始数据)`。
- 回调的第二个参数 `index` 是该数据在本次添加批次中的索引。
- 过滤器属于数据源本身。多个图层共享同一数据源时，过滤结果对所有图层生效；按几何类型拆分图层时，请为每个图层创建各自的数据源。

```javascript
// 只保留点要素
const pointDS = new mapvthree.GeoJSONDataSource();
pointDS.setFilter(item => item.type === mapvthree.GEOMETRY_TYPE_POINT);
pointDS.setData(geojson);
```

## 资源清理

```javascript
data.clear();
data.dispose();
```

## 注意事项

1. **ID 管理**：DataItem 的 `id` 只能设置一次，取自属性中的 `id`（GeoJSON 为 `properties.id`）。未设置时加入数据源后自动生成 `_gid_N`。点击修改、删除等操作依赖 ID 定位，需要交互的数据建议自带 ID。重复 ID 的数据项只会保留第一个。
2. **颜色格式**：映射返回值的格式取决于图层，常见的有十六进制数值（`0xff0000`）、`THREE.Color`、`[r, g, b]` 数组等，以对应图层文档为准。
3. **大数据量**：映射函数在每次数据源更新时对每个渲染元素调用一次，避免在其中做重计算。
