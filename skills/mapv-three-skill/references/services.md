# LBS 服务参考

MapV-Three 提供地理编码、地点搜索、路线规划等 LBS 服务，支持百度地图和天地图数据源。所有服务类都在 `mapvthree.services` 命名空间下（如 `mapvthree.services.Geocoder`），不在顶层导出。

本文件是总览，每个服务的完整参数、返回结构和场景示例见：

| 文档 | 内容 |
|------|------|
| [geocoder.md](./geocoder.md) | Geocoder 地址转坐标 / 坐标转地址 |
| [search-autocomplete.md](./search-autocomplete.md) | LocalSearch 本地搜索、AutoComplete 输入提示 |
| [route-planning.md](./route-planning.md) | DrivingRoute / WalkingRoute / RidingRoute / TransitRoute |
| [boundary-district.md](./boundary-district.md) | Boundary 行政区边界、DistrictLayer 行政区划图层 |

```javascript
import * as mapvthree from '@baidumap/mapv-three';
```

## 前置条件：AK / TK

- 百度数据源（默认）请求前会检查 `mapvthree.BaiduMapConfig.ak`，未设置时抛出 `BaiduMapConfig.ak is not set`。
- 如果项目代码里已经设置了 `mapvthree.BaiduMapConfig.ak`，直接复用；没有设置时**询问用户提供自己的百度 AK**，不要猜测，也不要拿其他服务（如 Mapbox token、天地图 tk）的 key 代替。
- 天地图数据源使用 `mapvthree.TiandituConfig.tk`，同样需要用户提供。

```javascript
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';      // 百度数据源
mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';   // 天地图数据源（按需）
```

## 数据源常量与全局切换

| 常量 / 函数 | 值 / 说明 |
|------|------|
| `mapvthree.services.API_SOURCE_BAIDU` | `'baidu'`，百度 LBS，坐标系 BD09 |
| `mapvthree.services.API_SOURCE_TIANDITU` | `'tdt'`，天地图 LBS，坐标系 CGCS2000（与 WGS84 近似） |
| `mapvthree.services.setApiSource(source)` | 设置全局默认数据源，只影响之后创建的实例 |
| `mapvthree.services.getApiSource()` | 获取当前全局数据源，默认 `'baidu'` |

单个实例可在构造参数里用 `apiSource` 覆盖全局设置。

---

## 1. 地理编码（Geocoder）

```javascript
const geocoder = new mapvthree.services.Geocoder({
    apiSource: mapvthree.services.API_SOURCE_BAIDU
});
```

| 方法 | 参数 | 说明 |
|------|------|------|
| `getPoint(address, callback, city)` | address: string, callback: Function, city?: string | 地址转坐标，返回 Promise |
| `getLocation(point, callback, opts)` | point: [lng, lat] 或 Vector2/Vector3, callback: Function, opts?: `{poiRadius, numPois}` | 坐标转地址，返回 Promise |

回调格式：
- `getPoint` 的回调是 `callback(point, detailInfo)`，`point` 是 `THREE.Vector3`（`point.x` 经度、`point.y` 纬度），失败时为 `null`。
- `getLocation` 的回调是 `callback(result)`，`result.address` 为地址字符串，`result.addressComponents` 为省市区街道，`result.point` 为 `THREE.Vector3`。

详见 [geocoder.md](./geocoder.md)。

---

## 2. 本地搜索（LocalSearch）

```javascript
const localSearch = new mapvthree.services.LocalSearch({
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
    pageCapacity: 10,
    pageNum: 0,
    renderOptions: {
        engine: engine,
        autoViewport: true,
        enableRender: true,
    }
});
```

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `search(keyword, options)` | keyword: string, options?: `{pageCapacity, pageNum}` | Promise\<Object\> | 关键词搜索 POI |
| `searchInBounds(keyword, bounds, options)` | bounds: `{sw: [lng, lat], ne: [lng, lat]}` | Promise\<Object\> | 矩形范围搜索（仅百度） |
| `searchNearby(keyword, center, radius, options)` | center: [lng, lat], radius: 米 | Promise\<Object\> | 周边搜索（仅百度） |
| `gotoPage(pageNum)` | pageNum: number | void | 跳转页码并重新搜索 |
| `setPageCapacity(capacity)` | capacity: number | void | 设置每页结果数（1-100） |
| `setPageNum(pageNum)` | pageNum: number | void | 设置页码 |
| `setPopupByIndex(index)` | index: number | void | 在第 index 个结果处显示弹窗 |
| `getResult()` | - | Object | 获取最后搜索结果 |
| `clearResult()` | - | void | 清除结果数据 |
| `clearMap()` | - | void | 移除地图上的标记和弹窗 |

搜索结果：`result.pois[]` 包含 `title, point, province, city, areaname, address, uid, phoneNumber` 等字段，`point` 为 `THREE.Vector3`。

详见 [search-autocomplete.md](./search-autocomplete.md)。

---

## 3. 自动完成（AutoComplete）

仅支持百度地图 API。

```javascript
const autoComplete = new mapvthree.services.AutoComplete({
    input: 'searchInput',
    types: ['ALL'],
    maxResults: 10,
    debounceTime: 200,
});

// 结果通过事件返回
autoComplete.addEventListener('searchComplete', (e) => { /* e.results.pois */ });
autoComplete.addEventListener('error', (e) => { /* e.message */ });
```

> 类型声明里列出了 `onSearchComplete` / `onError` / `onNeedData` 构造参数，但 v1.8.0 的实现不会调用它们，请改用 `searchComplete` / `error` / `needData` 事件。

| 方法 | 参数 | 说明 |
|------|------|------|
| `search(keyword)` | keyword: string | 执行搜索 |
| `setTypes(types)` | types: string[] \| string | 设置搜索类型（`'ALL'` / `'CITY'`） |
| `setPickValue(value)` | value: string | 设置选中值，不触发新搜索 |
| `getResults()` | - | 获取建议结果 |
| `dispose()` | - | 销毁，解除输入框监听 |

详见 [search-autocomplete.md](./search-autocomplete.md)。

---

## 4. 行政区划边界（Boundary）

```javascript
const boundary = new mapvthree.services.Boundary({
    apiSource: mapvthree.services.API_SOURCE_BAIDU
});

boundary.get('北京市', (result) => {
    result.boundaries; // [[[lng, lat], ...], ...]
});
```

详见 [boundary-district.md](./boundary-district.md)。

---

## 5. 行政区划图层（DistrictLayer）

```javascript
const district = new mapvthree.services.DistrictLayer({
    name: '(山东省)',
    kind: 0,  // 0=省级, 1=市级, 2=区县级
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
    renderOptions: {
        engine: engine,
        fillColor: '#618bf8',
        fillOpacity: 0.6,
        autoViewport: true,
    }
});

// 构造后自动加载并渲染，完成时派发 renderComplete
district.addEventListener('renderComplete', (e) => console.log(e.results));

district.setOptions({ name: '(广东省)', kind: 1 });  // 切换区域并重新渲染
district.reset();                                     // 移除图层
```

> DistrictLayer 没有 `clearMap()` 方法，移除图层请用 `reset()`。

详见 [boundary-district.md](./boundary-district.md)。

---

## 6. 驾车路线规划（DrivingRoute）

```javascript
const drivingRoute = new mapvthree.services.DrivingRoute({
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
    renderOptions: { engine: engine, autoViewport: true }
});

const result = await drivingRoute.search(
    new THREE.Vector3(116.404, 39.915, 0),
    new THREE.Vector3(116.414, 39.925, 0),
    { waypoints: [new THREE.Vector3(116.409, 39.920, 0)] }
);
// result.distance (米), result.duration (秒), result.paths (折线坐标)
```

起终点也可以直接传 `[lng, lat]` 数组。只有 DrivingRoute 支持 `waypoints`。

---

## 7. 骑行路线规划（RidingRoute）

仅支持百度地图。

```javascript
const ridingRoute = new mapvthree.services.RidingRoute({
    renderOptions: { engine: engine, autoViewport: true }
});
await ridingRoute.search(start, end);
```

---

## 8. 步行路线规划（WalkingRoute）

仅支持百度地图。

```javascript
const walkingRoute = new mapvthree.services.WalkingRoute({
    renderOptions: { engine: engine, autoViewport: true }
});
await walkingRoute.search(start, end);
```

---

## 9. 公交路线规划（TransitRoute）

```javascript
const transitRoute = new mapvthree.services.TransitRoute({
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
    renderOptions: { engine: engine, autoViewport: true }
});

const result = await transitRoute.search(start, end);
// result.steps[]：步行段 { distance, points }，公交段 { title, distance, points, stops: [上车站, 下车站], numViaStops }
```

所有路线服务的公共方法：`search()`、`getResult()`、`clearResults()`。返回结构、`panel` 面板、回调参数见 [route-planning.md](./route-planning.md)。

---

## 10. 坐标转换（Convertor）

调用百度坐标转换服务，把 WGS84 / GCJ02 等坐标转为 BD09。需要 `BaiduMapConfig.ak`。

```javascript
const convertor = new mapvthree.services.Convertor();
const res = await convertor.translate([{ lng: 116.397, lat: 39.908 }], 1, 5);
if (res.status === 0) {
    console.log(res.points); // [{x, y}]
}
```

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `points` | - | `{lng, lat}` 或 `{x, y}` 数组，超长时自动分批 |
| `from` | `1` | 源坐标类型：1=WGS84 经纬度，2=WGS84 米制，3=GCJ02 经纬度，4=GCJ02 米制，5=BD09 经纬度，6=BD09 米制，7=mapbar，8=51 地图 |
| `to` | `5` | 目标类型：5=BD09 经纬度，6=BD09 米制 |

返回 `Promise<{status, points?, message?}>`，`status === 0` 表示成功。

---

## 代码示例

### 地址转坐标并跳转

```javascript
const geocoder = new mapvthree.services.Geocoder({
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
});

geocoder.getPoint('北京市朝阳区建国路1号', (point, detailInfo) => {
    if (point) {
        engine.map.setCenter([point.x, point.y]);
        engine.map.setRange(500);
    }
}, '北京市');
```

### 搜索周边 POI

```javascript
const localSearch = new mapvthree.services.LocalSearch({
    apiSource: mapvthree.services.API_SOURCE_BAIDU,
    pageCapacity: 20,
    renderOptions: { engine: engine, autoViewport: true, enableRender: true }
});

const result = await localSearch.search('餐厅');
result.pois.forEach(poi => console.log(poi.title, poi.point));
```

### 多数据源切换

```javascript
// 配置全局默认数据源
mapvthree.services.setApiSource(mapvthree.services.API_SOURCE_BAIDU);

// 之后创建的服务使用全局配置
const geocoder = new mapvthree.services.Geocoder();
```

## 数据源支持情况

| 服务 | 百度地图 | 天地图 |
|------|:------:|:------:|
| Geocoder | Yes | Yes |
| LocalSearch | Yes | Yes（仅 `search`） |
| Boundary | Yes | Yes |
| DistrictLayer | Yes | Yes |
| DrivingRoute | Yes | Yes |
| TransitRoute | Yes | Yes |
| AutoComplete | Yes | - |
| RidingRoute | Yes | - |
| WalkingRoute | Yes | - |
| Convertor | Yes | - |
