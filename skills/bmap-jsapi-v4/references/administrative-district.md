# 行政区边界、填色与区域掩膜

## 何时读取

查询省市区县边界坐标、勾勒或填色行政区、做行政区点击交互、只显示目标区域并隐藏区外底图和标注时读取。POI 检索与地址解析在 [检索与地理编码](search-and-geocoding.md)，IP 城市定位在 [定位与坐标转换](geolocation-and-convertor.md)，给瓦片图层加行政区掩膜在 [瓦片与地图服务图层](tile-and-service-layers.md)。

## 快速选择

| 需求 | 选择 | 说明 |
|---|---|---|
| 只是在地图上画/填色行政区 | `BMap.DistrictLayer` | 4.0 推荐入口，自带边界数据与交互事件 |
| 只显示区域内的地图，隐藏区外道路、楼块和底图标注 | `BMap.MapMask` | 传边界点数组，按下文区分单环和多环 |
| 需要拿到原始边界坐标串自行处理 | `BMap.Boundary` + Polygon | 唯一能取回坐标串的入口，4.0 下构造会打印弃用告警 |
| 短生命周期路由组件里的行政区展示 | `BMap.Boundary` + Polygon + active token | DistrictLayer 有迟到挂载边界，见本页说明 |
| 给瓦片图层做行政区掩膜 | `BMap.Boundary` 取串 → `addBoundary` | 掩膜要的就是坐标字符串 |

4.0 下构造 `BMap.Boundary` 会打印弃用告警并推荐 `BMap.DistrictLayer`。这条告警是预期行为，不代表 Boundary 已经不可用：只是在地图上画行政区时优先 DistrictLayer，需要坐标串或需要可控卸载时仍然用 Boundary。

## 最小可运行示例

```javascript
const map = new BMap.Map('map');
map.centerAndZoom(new BMap.Point(116.404, 39.915), 10);

const districtLayer = new BMap.DistrictLayer({
  name: '北京市',
  kind: 0,
  autoViewport: true,
  strokeColor: '#1677ff',
  fillColor: '#1677ff',
  fillOpacity: 0.15,
  onComplete(geojson) {
    console.log('行政区要素数', geojson.features.length);
  },
});

const onDistrictClick = (event) => console.log('点击行政区', event);
districtLayer.addEventListener('click', onDistrictClick);
map.addLayer(districtLayer);

function dispose() {
  districtLayer.removeEventListener('click', onDistrictClick);
  map.removeLayer(districtLayer);
  map.destroy();
}
```

行政区名称能否解析、要素数量与坐标精度都由在线服务决定。`DistrictLayer` 存在异步数据请求，短生命周期限制见下文。

## 只显示目标行政区（区域掩膜）

“只显示这个县，其他地方都不显示”用 [BMap.MapMask](https://lbs.baidu.com/jsapi/refdoc/v4/classes/BMap.MapMask.html)。`setViewport` 调整视野，`restrictBounds` 限制浏览范围，`DistrictLayer` 和 `Polygon` 负责填色或描边，都不会沿边界裁剪底图。只需高亮时保留区外地图。

- 一个实例接收一条 `BMap.Point[]`（默认 BD09 经纬度，自动闭合）。已有边界直接用。只有地名时可用 4.0 已弃用但仍可用的 `Boundary.get` 取坐标串。不要把 BD09MC 坐标当经纬度。
- `showRegion` 默认 `'inside'`，保留内部。`'outside'` 保留外部。`isMapMask` 控制底图，`isBuildingMask` 控制 3D 楼块，`isPoiMask` 控制底图标注。[三个开关默认都关闭](https://lbs.baidu.com/jsapi/refdoc/v4/interfaces/BMap.MapMaskOptions.html)，要隐藏区外全部三类内容就全部开启。遮住的部分露出地图背景色。深蓝底图另按[个性化地图](custom-map-style.md)设置，避免全局关闭区内也需要的标注。
- 如果还要隐藏区外地址点、`Marker`、`Label` 或轨迹，需自行按边界筛选或裁剪。掩膜不限制缩放和平移。

以下独立示例只接受单环，需要已加载 4.0 的页面和有尺寸的 `#map` 容器。组件卸载时调用 `dispose()`。

```javascript
const container = document.getElementById('map');
let active = true;
let map, mask, outline;

function parseRing(line) {
  if (typeof line !== 'string') return [];
  const points = [];
  for (const pair of line.trim().replace(/;$/, '').split(';')) {
    const parts = pair.split(',');
    if (parts.length !== 2 || parts.some(s => !s.trim())) return [];
    const [lng, lat] = parts.map(Number);
    if (!Number.isFinite(lng) || !Number.isFinite(lat) ||
        Math.abs(lng) > 180 || Math.abs(lat) > 90) return [];
    points.push(new BMap.Point(lng, lat));
  }
  return new Set(points.map(p => [p.lng, p.lat].join(','))).size >= 3 ? points : [];
}

new BMap.Boundary().get('鸡泽县', result => {
  if (!active || map) return;
  const lines = result?.boundaries;
  if (!Array.isArray(lines) || !lines.length) {
    container.textContent = '未查询到行政区边界';
    return;
  }
  if (lines.length > 1) {
    container.textContent = '边界有多个环，请确认各环是独立区域还是内洞';
    return;
  }
  const path = parseRing(lines[0]);
  if (!path.length) {
    container.textContent = '边界坐标无效';
    return;
  }

  map = new BMap.Map(container);
  map.centerAndZoom(path[0], 11);
  mask = new BMap.MapMask(path, {
    showRegion: 'inside', isMapMask: true, isBuildingMask: true, isPoiMask: true,
  });
  map.addOverlay(mask);
  outline = new BMap.Polygon(path, {
    strokeColor: '#36a9ff', strokeWeight: 2, fillOpacity: 0, enableClicking: false,
  });
  map.addOverlay(outline);
  map.setViewport(path, { margins: [24, 24, 24, 24], enableAnimation: false });
});

function dispose() {
  active = false;
  if (!map) return;
  map.removeOverlay(outline);
  map.removeOverlay(mask);
  map.destroy();
  map = null;
}
```

### 多个环

1. 先确认几何关系。不要把 `Point[][]` 传给一个掩膜，也不要默认丢掉飞地、小岛或把内洞填上。只有用户明确接受近似展示时才可只画主体，并说明遗漏范围。
2. 已确认是分离的外环且 `map.getRenderType?.() === 'webgl'` 时，可为每个外环各建一个同配置的 `MapMask`，保存全部引用，用所有点一起适配视野。多个掩膜共享最后添加的配置，移除任意一个会关闭整组裁剪。统一管理，切换时检查新区域首帧是否残留旧标注，再检查缩放平移后的底图和标注。
3. DOM 模式下多个 `inside` 遮罩会互相遮挡。内洞也不能靠叠加 `inside` 和 `outside` 相减。需要精确裁剪时先说明限制，确认可行方案或降级为完整轮廓展示。

## 核心 API

### Boundary

`BMap.Boundary.get(name, callback)` 异步返回一个含 `boundaries` 数组的对象，数组元素是分号分隔的 `lng,lat` 坐标串。先显式解析成 Point 数组再构造 Polygon，不要把坐标串直接交给 Polygon。行政区是否有在线数据以实际回调为准，不作静态覆盖范围承诺；只画行政区时优先使用 DistrictLayer。

返回的环可能多于一个（飞地、多段边界），先检查整个 `boundaries`。绘制完整轮廓时遍历所有有效环，少于 3 个不同点的环不构成多边形。做掩膜时按上面的多环规则处理。回调之外没有可用结果，也没有公开的请求取消入口，卸载后用 active 标记忽略迟到回调。

### DistrictLayer

`BMap.DistrictLayer` 通过 `map.addLayer` / `map.removeLayer` 挂载，发布 `click`、`mouseover`、`mouseout` 事件，边界数据由图层自己请求。构造 options 可传 `onComplete(geojson)`，在数据解析并绘制后收到 BD09MC GeoJSON。

它的异步请求可能在 `removeLayer` 之后迟到并重新挂载内部图层。短生命周期的路由组件因此改用 Boundary + Polygon + active token；DistrictLayer 适合与 Map 同生命周期的行政区底图。

## 事件或回调

- Boundary：只有 `get` 的回调，先判 `result` 与 `result.boundaries` 非空再遍历。
- DistrictLayer：`click`、`mouseover`、`mouseout`；使用具名 handler 成对 `addEventListener`/`removeEventListener`。

## 资源清理

1. Boundary：让 active token 失效 → 逐个 `map.removeOverlay(polygon)` → 清空业务数组。Boundary 实例本身没有公开销毁方法。
2. DistrictLayer：解绑事件 → `map.removeLayer(districtLayer)`；因迟到挂载边界，把它与 Map 同生命周期。
3. 只有组件拥有 Map 时才调用 `map.destroy()`。

## 常见错误

- 把 `boundaries[0]` 当作唯一边界，漏掉多环行政区。
- 把分号坐标串直接传给 `BMap.Polygon` 构造。
- 把 Boundary 的弃用告警当成功能失效，或反过来在只需要画图时不用 DistrictLayer。
- 在短生命周期组件里使用 DistrictLayer，卸载后被迟到请求重新挂载。
- 丢弃 Boundary 生成的 Polygon 引用，之后无法精确移除。
- 把行政区名称直接交给瓦片图层的 `addBoundary()`，它不会自行查询边界。
