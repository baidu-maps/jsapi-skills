# 行政区划服务

`mapvthree.services.Boundary` 返回行政区边界坐标，不负责渲染；`mapvthree.services.DistrictLayer` 获取数据并自动渲染为填充多边形，支持省、市、区县三级。两者都支持百度和天地图数据源。总览见 [services.md](./services.md)。

> **前置条件：** 百度数据源需要 `mapvthree.BaiduMapConfig.ak`。项目里已设置就复用；没有设置时询问用户提供自己的 AK，不要猜测或借用其他服务的 key。天地图数据源需要 `mapvthree.TiandituConfig.tk`。

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';
```

如果只是想让底图只显示某个行政区内的内容（掩膜效果），用 Boundary 取边界后交给 TileMask，见 [tile-mask.md](./tile-mask.md)。

---

## Boundary 行政区边界查询

### 构造参数

```javascript
new mapvthree.services.Boundary(options?)
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `apiSource` | string | 全局数据源 | `services.API_SOURCE_BAIDU` 或 `services.API_SOURCE_TIANDITU` |

### get(name, callback)

| 参数 | 类型 | 说明 |
|------|------|------|
| `name` | string | 行政区名称，如 `'山东省'`、`'北京市'`、`'台湾省'`（天地图也可传 adcode） |
| `callback` | Function | `callback(result)` |

回调参数：

```javascript
{
    boundaries: [            // 每个元素是一个坐标环
        [[lng, lat], [lng, lat], ...],
        ...
    ]
}
```

百度数据源的特殊处理：
- 内置台湾省、钓鱼岛、赤尾屿的边界坐标，不发网络请求。
- 查询 `'中国'`、`'全国'`、`'中华人民共和国'` 返回空数组。
- 海南省边界会做岛屿拆分。

### 示例：边界转 Polygon 渲染

```javascript
const boundary = new mapvthree.services.Boundary();

boundary.get('山东省', (result) => {
    const features = result.boundaries.map(ring => ({
        type: 'Feature',
        geometry: {
            type: 'Polygon',
            coordinates: [ring],
        },
    }));

    const dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(features);
    dataSource.defineAttribute('color', () => '#ff6600');

    const polygon = engine.add(new mapvthree.Polygon({
        vertexColors: true,
        opacity: 0.5,
        transparent: true,
    }));
    polygon.dataSource = dataSource;
});
```

### 示例：拉伸成 3D 区块

```javascript
boundary.get('山东', (result) => {
    const features = result.boundaries.map(ring => ({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [ring] },
    }));
    const dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(features);
    dataSource.defineAttribute('color', () => Math.random() * 0xffffff);

    const polygon = engine.add(new mapvthree.Polygon({
        vertexColors: true,
        extrude: true,
        extrudeValue: 1000,
        opacity: 0.5,
    }));
    polygon.dataSource = dataSource;
    engine.map.flyTo([...result.boundaries[0][0], 10000], { range: 1000000 });
});
```

Polygon 的完整参数见 [polygon.md](./polygon.md)。

---

## DistrictLayer 行政区划图层

DistrictLayer 构造后立即异步加载数据；传入 `renderOptions.engine` 时会自动渲染，并派发 `renderComplete` 事件。继承自 THREE.EventDispatcher。

### 构造参数

```javascript
new mapvthree.services.DistrictLayer(options)
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `name` | string | - | 行政区名称，**需要用括号包裹**，如 `'(山东省)'` |
| `kind` | number | `0` | 层级：0=该区域整体边界，1=下一级（如省的各市），2=区县级 |
| `apiSource` | string | 全局数据源 | 数据源 |
| `renderOptions.engine` | Engine | - | 引擎实例，不传则不渲染 |
| `renderOptions.autoViewport` | boolean | `false` | 加载完成后调用 `engine.map.setViewport()` 跳转到区域范围 |
| `renderOptions.fillColor` | string \| string[] | `'#ff0'` | 填充色；传数组时每个区域随机取一个颜色 |
| `renderOptions.fillOpacity` | number | `0.6` | 填充透明度 |
| `renderOptions.*` | - | - | 其余属性透传给内部的 Polygon，如 `extrude`、`extrudeValue` |

### 方法

| 方法 | 说明 |
|------|------|
| `setName(name)` | 切换行政区名称，重新加载并渲染 |
| `setKind(kind)` | 切换层级，重新加载并渲染 |
| `setOptions({ name, kind })` | 同时切换名称和层级 |
| `searchBoundary({ name, kind }, callback)` | 只查询边界，回调参数为 `{ boundaries }`，不触发渲染 |
| `reset()` | 从引擎移除当前图层 |

### 事件

| 事件 | 触发时机 | 事件对象 |
|------|----------|----------|
| `renderComplete` | 数据加载并渲染完成 | `{ results, target }`，`results` 为 GeoJSON FeatureCollection |

### 示例

```javascript
const district = new mapvthree.services.DistrictLayer({
    name: '(山东省)',
    kind: 1,  // 显示山东省各市
    renderOptions: {
        engine,
        fillColor: ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2'],
        fillOpacity: 0.6,
        autoViewport: true,
    },
});

district.addEventListener('renderComplete', (e) => {
    console.log('区域数量:', e.results.features.length);
});

// 下钻到某个市的区县
function drillDown(cityName) {
    district.setOptions({ name: `(${cityName})`, kind: 2 });
}

// 移除
district.reset();
```

仅获取数据：

```javascript
const district = new mapvthree.services.DistrictLayer({ name: '(北京市)', kind: 1 });

district.searchBoundary({ name: '(北京市)', kind: 1 }, (result) => {
    console.log(result.boundaries);
});
```

---

## 注意事项

1. **name 格式**：`Boundary.get()` 用裸名称（`'山东省'`），`DistrictLayer` 的 `name` 要加括号（`'(山东省)'`）。
2. **kind 含义**：`kind=1` 时百度数据源会去掉上级区域的外轮廓，只保留子区域边界。
3. **坐标系**：百度数据源返回 BD09，天地图返回 CGCS2000，需与地图投影匹配，参见 [common/coordinate-system.md](./common/coordinate-system.md)。
4. **重新加载**：`reset()` 之后再调用 `setName` / `setKind` / `setOptions` 会重新创建图层。
5. **清除方法**：DistrictLayer 用 `reset()` 移除图层，它没有 `clearMap()`。
