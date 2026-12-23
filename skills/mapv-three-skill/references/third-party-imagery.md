# 第三方图层接入 - WMS/WMTS/XYZ

支持接入 OGC 标准（WMS、WMTS）和 XYZ 瓦片格式的第三方地图服务。通过 MapView 使用：

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.WMSImageryTileProvider({
        url: 'https://your-geoserver:8080/geoserver/wms',
        params: {
            LAYERS: 'workspace:layername',
            SRS: 'EPSG:3857'
        }
    })
}));
```

三个提供者都继承自 `ImageryTileProvider`，同样接受 `opacity`、`colorTint`、`placeholderColor`、`minLevel`、`maxLevel` 等通用参数，见 [imagery-tile-provider.md](imagery-tile-provider.md)。`url` 缺失时构造函数直接抛错。

## API 参数表

### WMSImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 | 必填 |
|-----|------|------|--------|------|
| `url` | string | WMS 服务 URL | - | 是 |
| `params` | object | WMS 参数对象 | {} | 否 |
| `params.LAYERS` | string | 图层名称，多个用逗号分隔 | - | 是 |
| `params.VERSION` | string | WMS 版本 | 1.3.0 | 否 |
| `params.SRS/CRS` | string | 坐标参考系统 | EPSG:3857 | 否 |
| `params.TRANSPARENT` | boolean | 是否透明 | true | 否 |
| `params.STYLES` | string | 样式参数 | '' | 否 |
| `params.FORMAT` | string | 输出格式 | image/png | 否 |
| `serverType` | string | 服务器类型（geoserver/mapserver/carmentaserver/qgis），仅在 `hidpi: true` 时生效 | - | 否 |
| `hidpi` | boolean | 高 DPI 支持，需同时指定 `serverType` | false | 否 |

**VERSION 1.1.1 与 1.3.0 的区别：**

| 区别项 | VERSION < 1.3.0（如 1.1.1） | VERSION >= 1.3.0 |
|--------|-----|-----|
| 投影参数名 | `SRS` | `CRS` |
| BBOX 坐标顺序（地理坐标系） | `minX,minY,maxX,maxY`（lon,lat） | `minY,minX,maxY,maxX`（lat,lon） |

SDK 会根据 VERSION 自动选择 `SRS` 或 `CRS` 参数名，也可在 params 中显式指定。BBOX 坐标翻转只在 VERSION >= 1.3.0 且使用地理坐标系（如 EPSG:4326）时发生。

**HiDPI 下不同 serverType 的处理：**

| serverType | HiDPI 参数 |
|------------|-----------|
| `geoserver` | 设置 `FORMAT_OPTIONS` 中的 `dpi` |
| `mapserver` | 设置 `MAP_RESOLUTION` |
| `carmentaserver` / `qgis` | 设置 `DPI` |

### WMTSImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 | 必填 |
|-----|------|------|--------|------|
| `url` | string | WMTS 服务 URL（KVP 为服务端点；REST 为含占位符的模板） | - | 是 |
| `params` | object | WMTS 参数对象 | {} | 否 |
| `params.LAYER` | string | 图层标识符 | - | 是 |
| `params.TILEMATRIXSET` | string | 瓦片矩阵集合（同时用于确定投影） | EPSG:3857 | 否 |
| `params.TILEMATRIX` | string | 瓦片矩阵标识模板，`{z}` 替换为层级号或 `matrixIds[z]` | '{z}' | 否 |
| `params.VERSION` | string | WMTS 版本（仅 KVP 发送） | 1.0.0 | 否 |
| `params.STYLE` | string | 样式标识符（多数服务需显式传 `'default'`） | '' | 否 |
| `params.FORMAT` | string | 输出格式（仅 KVP 发送） | image/png | 否 |
| `matrixIds` | array | 自定义矩阵 ID 映射，索引为层级号，如 `['EPSG:3857:0', 'EPSG:3857:1', ...]` | - | 否 |
| `requestEncoding` | string | 请求方式（KVP 或 REST） | KVP | 否 |

- **KVP 模式**：自动在查询串中附加 `SERVICE=WMTS`、`REQUEST=GetTile`、`VERSION`、`FORMAT` 等标准参数。
- **REST 模式**：替换 URL 模板中的 `{layer}`、`{style}`、`{tilematrixset}`、`{tilematrix}`、`{tilerow}`、`{tilecol}` 占位符（大小写不敏感）。
- **matrixIds**：TILEMATRIX 标识不是简单数字时使用，提供后 `{z}` 和 TILEMATRIX 的值替换为 `matrixIds[z]`。

### WMS / WMTS 方法

| 方法 | 说明 |
|------|------|
| `setParams(params)` | 合并更新参数并自动清除瓦片缓存，无需手动 refresh |
| `getParams()` | 获取当前参数的副本 |

### XYZImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 | 必填 |
|-----|------|------|--------|------|
| `url` | string | 瓦片 URL 模板 | - | 是 |
| `projection` | string | 投影方式，支持 `PROJECTION_WEB_MERCATOR` 和 `PROJECTION_GEO` | PROJECTION_WEB_MERCATOR | 否 |
| `maxLevel` | number | 最大缩放级别（未指定或为 Infinity 时取 18） | 18 | 否 |
| `minLevel` | number | 最小展示层级 | 0 | 否 |
| `startLevel` | number | 瓦片网格起始层级，**必须与瓦片数据实际的最小层级一致**，见下方排查清单 | 0 | 否 |

> `minLevel`、`startLevel` 由基类 `TileProvider` 处理，运行时生效，但没有写进 `XYZImageryTileProvider` 的构造参数类型声明。

## XYZ URL 模板占位符

| 占位符 | 说明 |
|-------|------|
| `{z}` | 缩放级别 |
| `{x}` | 瓦片 X 坐标 |
| `{y}` | 瓦片 Y 坐标（谷歌/OSM 规范，左上原点） |
| `{reverseY}` | 瓦片 Y 坐标（TMS 规范，左下原点） |

> 不支持 `{-y}` 写法，TMS 服务请使用 `{reverseY}`。大多数公开 XYZ 服务使用谷歌规范，应使用 `{y}`。

## 自定义瓦片服务常见问题排查

> **给 AI 的要求**：用户反馈自定义瓦片加载不出来时，**不要直接改代码**。先把下面的清单列给用户，逐条确认，定位到具体原因后再修改。

按以下顺序排查：

### 1. 瓦片地址是否可访问

在浏览器中手动拼一个具体瓦片 URL（如 `https://your-tile-server/tiles/4/8/5.png`），确认能返回图片。如果 404 或无法访问，是服务端问题，不是 mapv-three 的问题。

### 2. startLevel 是否与数据一致

确认瓦片数据实际的最小层级。如果数据不是从第 0 级开始（例如从第 4 级开始），**必须设置 `startLevel`** 与之一致。

**原因**：mapv-three 的瓦片四叉树从 `startLevel` 开始构建。如果 `startLevel=0` 而数据从第 4 级才有，第 0~3 级的请求全部失败。同一瓦片失败 3 次后 15 分钟内不再重试，下层瓦片也就无法加载，整个图层显示为空。

- **用户知道最小层级**：直接设置 `startLevel`。
- **用户不确定最小层级**：请用户提供一个能正常访问的瓦片地址（可从浏览器 Network 面板复制），然后逐级探测父瓦片：
  1. 从已知可用瓦片的 z/x/y 出发，按四叉树父节点关系向上推算：**z 减 1，x 和 y 各除以 2 向下取整**（即 `z-1, floor(x/2), floor(y/2)`）。这个规则与投影无关，适用于所有瓦片金字塔。
  2. 逐级请求推算出的父瓦片 URL，检查返回状态（AI 可用 WebFetch 等工具访问）。
  3. 最后一个能正常返回图片的层级就是 `startLevel`。

  示例（用户提供 `https://your-tile-server/tiles/7/103/54.png` 可访问）：

  ```
  z=7: /7/103/54.png   → 200 ✓
  z=6: /6/51/27.png    → 200 ✓
  z=5: /5/25/13.png    → 200 ✓
  z=4: /4/12/6.png     → 200 ✓
  z=3: /3/6/3.png      → 404 ✗
  → startLevel = 4
  ```

  **不要直接访问 `/{z}/0/0.png` 来探测**。区域性数据（如只覆盖某个城市）在 `0/0` 位置对应全球左上角，不在数据范围内，所有层级都会 404。

修复示例（用户确认最小层级后使用）：

```javascript
new mapvthree.XYZImageryTileProvider({
    url: 'https://your-tile-server/tiles/{z}/{x}/{y}.png',
    startLevel: 4  // 用户确认的实际最小层级
});
```

### 3. Y 坐标方向

- 谷歌/OSM 规范（左上原点，Y 向下增大）→ URL 用 `{y}`
- TMS 规范（左下原点，Y 向上增大）→ URL 用 `{reverseY}`

**确认方法**：用 `{y}` 加载后影像上下颠倒、位置错乱或只有部分区域有图时，换成 `{reverseY}` 试试，反之亦然。

### 4. 跨域（CORS）

打开浏览器开发者工具的 Console / Network 面板，查看是否有 CORS 报错。自建瓦片服务需要在响应头中添加 `Access-Control-Allow-Origin`。

## 示例：GeoServer WMS

```javascript
// ... engine initialized (see initialization.md)

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.WMSImageryTileProvider({
        url: 'http://localhost:8080/geoserver/wms',
        params: {
            LAYERS: 'test:roads,test:buildings',
            SRS: 'EPSG:3857',
            FORMAT: 'image/png',
            TRANSPARENT: true
        },
        serverType: 'geoserver'
    })
}));
```

## 示例：WMS 1.1.1 + HiDPI 叠加在 Bing 之上

```javascript
// ... engine initialized

const wmsProvider = new mapvthree.WMSImageryTileProvider({
    url: 'https://your-geoserver/geoserver/wms',
    params: {
        LAYERS: 'workspace:overlay_layer',
        VERSION: '1.1.1'
    },
    hidpi: true,
    serverType: 'geoserver'
});

const mapView = engine.add(new mapvthree.MapView({
    imageryProviders: [
        new mapvthree.BingImageryTileProvider(),
        wmsProvider
    ]
}));

// 运行时更新参数（自动刷新瓦片）
wmsProvider.setParams({ LAYERS: 'workspace:another_layer' });
```

## 示例：WMTS 服务

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.WMTSImageryTileProvider({
        url: 'http://localhost:8080/geoserver/gwc/service/wmts',
        params: {
            LAYER: 'test:roads',
            TILEMATRIXSET: 'EPSG:3857',
            FORMAT: 'image/png'
        }
    })
}));

// GeoServer GWC：TILEMATRIX 带前缀
const gwcProvider = new mapvthree.WMTSImageryTileProvider({
    url: 'https://your-geoserver/geoserver/gwc/service/wmts',
    params: {
        LAYER: 'workspace:layer',
        TILEMATRIXSET: 'EPSG:900913',
        TILEMATRIX: 'EPSG:900913:{z}',
        VERSION: '1.0.0'
    }
});

// 自定义 matrixIds
const matrixProvider = new mapvthree.WMTSImageryTileProvider({
    url: 'https://your-geoserver/geoserver/gwc/service/wmts',
    params: { LAYER: 'workspace:layer', TILEMATRIXSET: 'EPSG:3857' },
    matrixIds: ['EPSG:3857:0', 'EPSG:3857:1', 'EPSG:3857:2' /* ... */]
});

// WMTS REST 风格
const wmtsRest = new mapvthree.WMTSImageryTileProvider({
    url: 'https://server/wmts/{layer}/{style}/{tilematrixset}/{tilematrix}/{tilerow}/{tilecol}.png',
    params: {
        LAYER: 'your-layer',
        STYLE: 'default',
        TILEMATRIXSET: 'EPSG:3857'
    },
    requestEncoding: 'REST'
});
```

## 示例：XYZ 瓦片

```javascript
// ... engine initialized

// 通用 XYZ
const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.XYZImageryTileProvider({
        url: 'https://tile-server.example.com/data/{z}/{x}/{y}.png'
    })
}));

// TMS 规范服务
new mapvthree.XYZImageryTileProvider({
    url: 'https://your-tile-server/tms/{z}/{x}/{reverseY}.png'
});

// 区域数据，从第 4 级开始
new mapvthree.XYZImageryTileProvider({
    url: 'https://your-tile-server/tiles/{z}/{x}/{y}.png',
    startLevel: 4,
    maxLevel: 18
});

// 地理坐标（EPSG:4326）切片
new mapvthree.XYZImageryTileProvider({
    url: 'https://your-tile-server/geo/{z}/{x}/{y}.png',
    projection: mapvthree.PROJECTION_GEO
});

// ArcGIS Online
new mapvthree.XYZImageryTileProvider({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
});

// CartoDB
new mapvthree.XYZImageryTileProvider({
    url: 'https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'
});
```

## 示例：动态切换图层

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.WMSImageryTileProvider({
        url: 'http://localhost:8080/geoserver/wms',
        params: { LAYERS: 'test:satellite' }
    })
}));

// 方式一：替换提供者
mapView.setImageryProvider(new mapvthree.WMSImageryTileProvider({
    url: 'http://localhost:8080/geoserver/wms',
    params: { LAYERS: 'test:roads' }
}));

// 方式二：同一服务只换图层，直接改参数
mapView.getImageryProviders()[0].setParams({ LAYERS: 'test:buildings' });
```
