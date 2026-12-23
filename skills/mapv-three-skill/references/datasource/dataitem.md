# DataItem 数据项使用指南

## 概述

DataItem 是 Mapv-three 中表示单个地理数据元素的核心类。每个数据项包含几何信息（坐标）和属性信息，是数据源（DataSource）的基本组成单元。

## 核心特性

- 封装坐标和属性数据
- 加入数据源时自动生成唯一标识（未手动指定时）
- 支持动态属性修改
- 与 DataSource 无缝集成

## 构造函数

```javascript
const item = new mapvthree.DataItem(
    feature,          // 点坐标数组 / Vector3 / GeoJSON Feature
    extraAttributes,  // 附加属性对象（可选）
    forceProjected    // 是否强制视为已投影坐标（可选）
);
```

**参数：**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `feature` | Array/Vector3/Object | - | 几何信息：点坐标数组 `[lng, lat]` 或 `[lng, lat, alt]`；three.js `Vector3`；GeoJSON Feature（线、面、多要素必须用这种形式） |
| `extraAttributes` | object | `{}` | 附加属性，与 Feature 的 `properties` 合并。特殊字段：`id` 为数据项 ID，`crs` 为源投影（如 `'EPSG:3857'`） |
| `forceProjected` | boolean | `false` | 是否强制把坐标视为已投影坐标 |

> 坐标数组形式**只会生成点**。传入 `[[lng, lat], [lng, lat]]` 这样的嵌套数组不会变成线，请使用 GeoJSON Feature。

## 公共属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `id` | string/number | 数据项唯一标识。取自属性中的 `id`；只能设置一次；未设置时在加入数据源后自动生成 `_gid_N` |
| `coordinates` | Array | 经纬度坐标（已投影坐标会反算为经纬度） |
| `attributes` | object | 属性对象（Feature 的 `properties` 与 `extraAttributes` 合并后的结果） |
| `type` | number | 几何类型：`mapvthree.GEOMETRY_TYPE_POINT` / `GEOMETRY_TYPE_LINE` / `GEOMETRY_TYPE_POLYGON` |
| `isMulti` | boolean | 是否为 MultiPoint / MultiLineString / MultiPolygon |
| `size` | number | 多要素时的子要素数量，单要素为 1 |
| `isValid` | boolean | 数据项是否有效（缺少几何或几何类型无法识别时为 `false`，不会被渲染） |
| `sourceProjectionName` | string | 源投影名称 |

## 公共方法

| 方法 | 说明 |
|------|------|
| `setAttribute(key, value)` | 设置单个属性 |
| `setAttributes(obj)` | 合并设置多个属性 |
| `setCoordinates(coordinates, projection?)` | 设置坐标，可指定坐标所属投影 |
| `toGeoJSON()` | 导出为 GeoJSON Feature（属性放在 `properties`） |
| `getProjectedCoordinates(projection, index?)` | 获取指定投影下的坐标，多要素时 `index` 为子要素索引 |

> DataItem 没有 `geometry`、`properties` 属性，读取坐标用 `coordinates`，读取属性用 `attributes`。

## 基础用法

### 创建点数据项

```javascript
// 二维坐标
const point = new mapvthree.DataItem(
    [116.39, 39.9],
    { name: '北京', value: 100 }
);

// 三维坐标（带高度）
const point3D = new mapvthree.DataItem(
    [116.39, 39.9, 50],
    { name: '北京', altitude: 50 }
);

// three.js Vector3
const point3 = new mapvthree.DataItem(new THREE.Vector3(116.39, 39.9, 0));

// 已投影坐标（如 EPSG:3857 墨卡托）
const projected = new mapvthree.DataItem(
    [12958056.27, 4853597.99, 0],
    { id: 1, crs: 'EPSG:3857' }
);
```

### 创建线数据项

```javascript
const line = new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: [[116.39, 39.9], [116.40, 39.91], [116.41, 39.92]],
    },
    properties: { name: '路线', type: 'highway' },
});
```

### 创建面数据项

```javascript
const polygon = new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [[[116.38, 39.88], [116.42, 39.88], [116.42, 39.92], [116.38, 39.92], [116.38, 39.88]]],
    },
    properties: { name: '区域', area: 1000 },
});
```

### 添加到数据源

```javascript
const data = new mapvthree.DataSource();

// 添加单个
data.add(new mapvthree.DataItem([116.39, 39.9], { name: '北京' }));

// 批量添加
data.add([
    new mapvthree.DataItem([116.39, 39.9], { name: '北京', value: 100 }),
    new mapvthree.DataItem([121.47, 31.23], { name: '上海', value: 90 }),
    new mapvthree.DataItem([113.26, 23.13], { name: '广州', value: 80 })
]);
```

## 数据属性

### 基础属性

```javascript
const item = new mapvthree.DataItem(
    [116.39, 39.9],
    {
        name: '北京',
        value: 100,
        category: 'city',
        visible: true
    }
);

console.log(item.id);              // undefined：未指定 id 时，加入数据源后才会生成
console.log(item.attributes.name); // '北京'
```

### 嵌套属性

```javascript
const item = new mapvthree.DataItem(
    [116.39, 39.9],
    {
        name: '北京',
        stats: {
            population: 21540000,
            gdp: 36102
        },
        location: {
            district: '东城区',
            address: '长安街1号'
        }
    }
);

// 在属性映射中访问
data.defineAttribute('size', (attrs) => {
    return attrs.stats.population / 1000000;
});
```

### 动态属性

```javascript
const item = new mapvthree.DataItem([116.39, 39.9], {});

// 添加/修改属性
item.setAttribute('customField', 'value');
item.setAttributes({ value: 200, status: 'active' });

// 删除属性
delete item.attributes.tempField;
```

> 直接修改 DataItem 不会通知数据源刷新。数据项已加入数据源时，推荐用 `data.setAttributeValues(id, {...})`，它会同时标记数据源需要更新。

## 坐标格式

### Point 坐标

```javascript
// 二维点
new mapvthree.DataItem([116.39, 39.9], {});

// 三维点
new mapvthree.DataItem([116.39, 39.9, 100], {});
```

### MultiPoint 坐标

```javascript
new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'MultiPoint',
        coordinates: [[116.39, 39.9], [116.40, 39.91], [116.41, 39.92]],
    },
    properties: {},
});
```

### LineString 坐标

```javascript
new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: [[116.39, 39.9], [116.40, 39.91], [116.41, 39.92]],
    },
    properties: {},
});
```

### Polygon 坐标

```javascript
new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [[
            [116.38, 39.88],
            [116.42, 39.88],
            [116.42, 39.92],
            [116.38, 39.92],
            [116.38, 39.88]  // 必须闭合
        ]],
    },
    properties: {},
});
```

## 实际应用示例

### 创建城市数据集

```javascript
const cities = [
    { name: '北京', lng: 116.39, lat: 39.9, pop: 21540000 },
    { name: '上海', lng: 121.47, lat: 31.23, pop: 24870000 },
    { name: '广州', lng: 113.26, lat: 23.13, pop: 18670000 },
    { name: '深圳', lng: 114.05, lat: 22.52, pop: 17560000 }
];

const data = new mapvthree.DataSource();

cities.forEach(city => {
    data.add(new mapvthree.DataItem(
        [city.lng, city.lat],
        {
            name: city.name,
            population: city.pop
        }
    ));
});
```

### 创建轨迹数据

```javascript
const trajectory = [
    { lng: 116.39, lat: 39.9, speed: 60, time: '10:00' },
    { lng: 116.40, lat: 39.91, speed: 55, time: '10:05' },
    { lng: 116.41, lat: 39.92, speed: 50, time: '10:10' }
];

const data = new mapvthree.DataSource();

// 创建整条轨迹（线需要使用 GeoJSON Feature）
data.add(new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: trajectory.map(p => [p.lng, p.lat]),
    },
    properties: {
        vehicleId: 'vehicle-1',
        startTime: trajectory[0].time,
        endTime: trajectory[trajectory.length - 1].time
    },
}));
```

### 创建带孔多边形

```javascript
const outerRing = [
    [116.38, 39.88],
    [116.42, 39.88],
    [116.42, 39.92],
    [116.38, 39.92],
    [116.38, 39.88]
];

const innerRing = [
    [116.39, 39.89],
    [116.41, 39.89],
    [116.41, 39.91],
    [116.39, 39.91],
    [116.39, 39.89]
];

const data = new mapvthree.DataSource();

data.add(new mapvthree.DataItem({
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [outerRing, innerRing],  // 外环和内环
    },
    properties: {
        name: '带孔区域',
        area: 1000
    },
}));
```

### 实时更新数据项

```javascript
const data = new mapvthree.DataSource();

const vehicle = new mapvthree.DataItem(
    [116.39, 39.9],
    { id: 'vehicle-1', status: 'moving' }
);

data.add(vehicle);

// 更新位置
data.setCoordinates(vehicle.id, [116.40, 39.91]);

// 更新属性
data.setAttributeValues(vehicle.id, { status: 'stopped' });
```

### 自定义 ID

```javascript
const item = new mapvthree.DataItem([116.39, 39.9], {});

// 设置自定义 ID（只能设置一次，再次赋值会被忽略并打印警告）
item.id = 'custom-id-123';

data.add(item);

// 使用自定义 ID 进行操作
data.setAttributeValues('custom-id-123', { value: 200 });
```

## 高级功能

### 属性计算

```javascript
class ComputedDataItem extends mapvthree.DataItem {
    constructor(feature, attributes) {
        super(feature, attributes);
        this._computed = null;
    }

    get computedValue() {
        if (!this._computed) {
            this._computed = this.attributes.baseValue * 2;
        }
        return this._computed;
    }
}

const item = new ComputedDataItem([116.39, 39.9], { baseValue: 100 });
console.log(item.computedValue);  // 200
```

### 数据验证

```javascript
function validateDataItem(item) {
    if (!item.isValid) {
        console.error('无效的数据项');
        return false;
    }

    const coords = item.coordinates;
    if (item.type === mapvthree.GEOMETRY_TYPE_POINT && !item.isMulti) {
        const [lng, lat] = coords;
        if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
            console.error('坐标超出范围:', item.id);
            return false;
        }
    }

    return true;
}

const item = new mapvthree.DataItem([116.39, 39.9], {});
if (validateDataItem(item)) {
    data.add(item);
}
```

### 数据序列化

```javascript
const item = new mapvthree.DataItem([116.39, 39.9], {
    name: '北京',
    value: 100
});

// 转换为 GeoJSON Feature
const feature = item.toGeoJSON();
// { type: 'Feature', geometry: { type: 'Point', coordinates: [...] }, properties: {...} }

console.log(JSON.stringify(feature));
```

## 注意事项

1. **坐标格式**
   - 坐标数组形式只能表示点：`[lng, lat]` 或 `[lng, lat, alt]`
   - LineString / Polygon / Multi* 必须使用 GeoJSON Feature：`{ type: 'Feature', geometry, properties }`
   - 坐标规范见 [DataSource 坐标系统](../datasource.md#坐标系统)

2. **唯一性**
   - `id` 取自属性中的 `id`（GeoJSON Feature 顶层的 `id` 不会被读取，请放在 `properties.id`）
   - 未设置时，加入数据源后自动生成 `_gid_N`
   - `id` 只能设置一次
   - 同一数据源中 ID 重复的数据项只保留第一个
   - 更新和删除操作依赖 ID

3. **属性访问**
   - 所有属性（含 GeoJSON `properties`）都在 `attributes` 中
   - 渲染用的颜色、大小等由 DataSource 的 `defineAttribute` 映射从 `attributes` 计算得到

4. **内存管理**
   - 大量数据项时注意内存使用
   - 不再需要时从 DataSource 移除
   - 使用 `clear()` 清空整个数据源

5. **坐标闭合**
   - Polygon 坐标必须闭合（首尾相同）
   - 外环通常逆时针，内环顺时针

## 常见问题

**Q: 如何获取数据项的坐标？**
```javascript
const item = data.getDataItem(0);
const coords = item.coordinates;
```

**Q: 如何修改数据项的属性？**
```javascript
// 直接修改（不会触发数据源刷新）
item.setAttribute('value', 200);

// 通过 DataSource 修改（推荐）
data.setAttributeValues(item.id, { value: 200 });
```

**Q: 如何复制数据项？**
```javascript
const item = data.getDataItem(0);
const feature = item.toGeoJSON();
const copy = new mapvthree.DataItem(
    JSON.parse(JSON.stringify(feature))  // 深拷贝坐标和属性
);
// 注意：如果原数据项属性中有 id，副本会带同样的 id，加入同一数据源前请改掉
```

**Q: 数据项 ID 是如何生成的？**
- 构造时不会生成 ID，`item.id` 为属性中的 `id` 或 `undefined`
- 加入数据源时，没有 ID 的数据项会被分配 `_gid_N`（N 为递增序号）
- 可以手动设置一次：`item.id = 'custom-id'`
- ID 在数据源内必须唯一
