# 矢量瓦片提供者

用于加载矢量地图数据（道路、建筑、水体等），支持样式自定义和交互查询。通过 MapView 的 `vectorProvider` 参数使用：

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: null,  // 不创建默认的 Bing 栅格底图
    vectorProvider: new mapvthree.BaiduVectorTileProvider({ ak: 'YOUR_BAIDU_AK' })
}));
```

> **注意**：
> - 参数名是 `vectorProvider`。写成 `vectorTileProvider` 会被 MapView 忽略，矢量图层不会加载。
> - 只要矢量底图时传 `terrainProvider: null`，否则 MapView 会同时创建默认的 Bing 卫星影像 + 平面地形。
> - MapView 的完整参数和方法见 [imagery-tile-provider.md](imagery-tile-provider.md#mapview-底图容器)。

## 提供者对比

| 提供者 | 特点 | 样式系统 | 适用场景 |
|-------|------|---------|---------|
| BaiduVectorTileProvider | 国内覆盖优，POI 丰富 | 百度自有 | 国内应用、3D 建筑 |
| BaiduLaneVectorTileProvider | 车道级精细道路、室内多楼层、AOI | 百度静态样式文件 | 车道级/室内场景 |
| MapboxVectorTileProvider | 样式丰富，GL 规范 | Mapbox GL v8 | 国际应用、复杂样式 |
| GeoJSONVectorTileProvider | 灵活自定义 | 自定义 | 业务数据展示 |
| BaiduTrafficTileProvider | 实时交通数据 | 内置 | 交通导航 |

## 内置提供者

### BaiduVectorTileProvider

```javascript
// 基础使用
const provider = new mapvthree.BaiduVectorTileProvider({
    ak: 'YOUR_BAIDU_AK'
});

// 离线模式（DuGIS 离线服务，不需要 AK）
const offlineProvider = new mapvthree.BaiduVectorTileProvider({
    isOffline: true,
    url: 'http://local-server:8080',
    staticUrl: 'http://local-server:8080/static',
    projection: mapvthree.PROJECTION_WEB_MERCATOR
});

// 个性化样式
const customProvider = new mapvthree.BaiduVectorTileProvider({
    ak: 'YOUR_BAIDU_AK',
    styleId: 'your_style_id'
});

// 显示选项
const provider = new mapvthree.BaiduVectorTileProvider({
    ak: 'YOUR_BAIDU_AK',
    displayOptions: {
        base: true,      // 基础面
        link: true,      // 道路网络
        building: true,  // 3D 建筑
        poi: true,       // POI 标签
        flat: false      // 平面模式
    }
});
```

**在线 / 离线模式确认**：用户没有明确说明时，先问一次，推荐项放第一个：
- 在线模式：使用百度地图在线矢量服务，需要百度 AK（推荐）
- 离线模式：使用离线 DuGIS 服务器，需要提供服务器地址 `url` 和静态资源地址 `staticUrl`

选择在线后，检查项目里是否已配置 `BaiduMapConfig.ak` 或传入了 `ak`，没有则提醒用户填写自己的 AK。

#### 方法

| 方法 | 说明 |
|------|------|
| `setMapStyle(config)` | 运行时切换个性化样式，返回 Promise。`config` 可含 `styleId`、`styleJson`、`styleUrl`、`featureStyles`、`merge` |

个性化样式在百度地图开放平台配置：https://lbs.baidu.com/index.php?title=open/custom

### BaiduLaneVectorTileProvider

车道级矢量瓦片（PBF），渲染精细道路结构，支持室内建筑多楼层、POI 标签、AOI 区域标注和自定义样式。支持 TileMask 掩膜。

```javascript
// 在线（不传 url 时使用开放平台在线接口，需要 AK）
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';
const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.BaiduLaneVectorTileProvider({
        displayOptions: { poi: true, building: true, flat: false },
        theme: 'day'
    })
}));

// 自建瓦片服务
const laneProvider = new mapvthree.BaiduLaneVectorTileProvider({
    url: 'https://your-tile-server/xyz/{z}/{x}/{y}.pbf',
    styleUrl: 'https://your-server/assets/map/style/fs.json',
    resourceBaseUrl: 'https://your-server/assets/map/style/'
});

// 离线 DuGIS
const offlineLane = new mapvthree.BaiduLaneVectorTileProvider({
    isOffline: true,
    url: 'http://your-dugis-server/xyz/{z}/{x}/{y}.pbf',
    styleUrl: 'http://your-dugis-server/assets/style/fs.json',
    resourceBaseUrl: 'http://your-dugis-server/assets/map/style/'
});

// 运行时切换样式 / 日夜主题
await laneProvider.setMapStyle({ styleUrl: 'https://your-server/assets/map/style/night.json', theme: 'night' });
```

### MapboxVectorTileProvider

```javascript
// 官方样式
const provider = new mapvthree.MapboxVectorTileProvider({
    style: 'mapbox://styles/mapbox/streets-v11',
    accessToken: 'your_mapbox_access_token'
});

// 支持的官方样式：
// mapbox://styles/mapbox/streets-v11
// mapbox://styles/mapbox/outdoors-v12
// mapbox://styles/mapbox/light-v11
// mapbox://styles/mapbox/dark-v11
// mapbox://styles/mapbox/satellite-v9

// 自定义样式对象（Mapbox GL Style Specification v8）
const provider = new mapvthree.MapboxVectorTileProvider({
    style: {
        version: 8,
        sources: { /* ... */ },
        layers: [ /* ... */ ]
    },
    accessToken: 'your_token'
});

// 本地样式文件
const localProvider = new mapvthree.MapboxVectorTileProvider({
    style: 'path/to/custom-style.json'
});
```

### GeoJSONVectorTileProvider

在 Web Worker 中把 GeoJSON 切成矢量瓦片，适合中小规模数据集。当前渲染流程按面数据处理。

```javascript
const provider = new mapvthree.GeoJSONVectorTileProvider({
    data: geoJsonData,   // GeoJSON 对象（不是请求地址），坐标为经纬度
    projection: mapvthree.PROJECTION_WEB_MERCATOR,
    minZoom: 0,
    maxZoom: 16,
    tolerance: 3,
    styleOptions: {      // 传给 PolygonMaterial 的材质参数
        color: '#ff0000',
        opacity: 0.8
    }
});

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: provider
}));
```

### BaiduTrafficTileProvider

百度路况瓦片，使用百度地图内置路况数据，只需百度 AK。默认每 60 秒自动刷新。

```javascript
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

// 在线路况
const provider = new mapvthree.BaiduTrafficTileProvider({
    autoRefresh: true,
    refreshInterval: 60000  // 毫秒，最小 60000
});

// 离线路况
const offlineTraffic = new mapvthree.BaiduTrafficTileProvider({
    isOffline: true,
    url: 'http://your-offline-traffic-server',
    projection: mapvthree.PROJECTION_WEB_MERCATOR
});

// 运行时控制
provider.autoRefresh = false;
provider.refreshInterval = 120000;
```

## 路况加载选择

用户要求加载路况时：

- **加载百度路况**（或只说"加载路况"）→ 使用 `BaiduTrafficTileProvider`。用户没说在线还是离线时，先问一次，推荐项放第一个：
  - 在线模式：使用百度地图在线路况服务，需要百度 AK（推荐）
  - 离线模式：使用离线路况服务器，需要提供服务器地址 `url`

  选择在线后检查是否已配置 `BaiduMapConfig.ak`，未配置则提示用户提供；选择离线后让用户提供离线路况服务地址。
- **需要车道级道路底图配合路况** → 底图用 `BaiduLaneVectorTileProvider`，路况仍用 `BaiduTrafficTileProvider`，两者分别放在独立的 MapView 中叠加（见下方示例）。

## API 参数表

### BaiduVectorTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `ak` | string | 百度地图 API Key（在线模式必填） | BaiduMapConfig.ak |
| `isOffline` | boolean | 离线 DuGIS 模式 | false |
| `url` | string | 离线服务器地址 | - |
| `staticUrl` | string | 离线静态资源地址 | - |
| `projection` | string | 离线模式下的投影方式 | PROJECTION_WEB_MERCATOR |
| `styleId` | string | 个性化样式 ID | - |
| `styleJson` | string | 个性化样式 JSON | - |
| `styleMerge` | boolean | 个性化样式走增量下发（接口只返回修改过的样式，前端与基础样式合并） | false |
| `styleUrl` | string | 个性化样式文件地址（样式接口的 response）。设置后不再请求样式接口，优先级高于 styleId/styleJson；存的是增量样式时必须同时开启 `styleMerge` | - |
| `placeholderColor` | Color | 瓦片加载中的底板色，不传时取样式中陆地面颜色 | - |
| `displayOptions.base` | boolean | 显示基础面 | true |
| `displayOptions.link` | boolean | 显示道路网络 | true |
| `displayOptions.building` | boolean | 显示 3D 建筑 | true |
| `displayOptions.poi` | boolean | 显示 POI 标签 | true |
| `displayOptions.flat` | boolean | 压平模式 | true |

### BaiduLaneVectorTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `ak` | string | 百度地图 AK，使用默认在线 url 时必填 | BaiduMapConfig.ak |
| `url` | string | 瓦片地址，支持 `{z}`/`{x}`/`{y}`/`{reverseY}`/`{blockid}` 占位符 | 开放平台在线接口 |
| `tileFormat` | 'raw' \| 'pbTile' | 瓦片数据格式，默认按 url 中是否有 `{blockid}` 自动判断 | 自动 |
| `styleUrl` | string | 样式文件地址（.json） | resourceBaseUrl + 'fs.json' |
| `indoorStyleUrl` | string | 室内样式文件地址 | resourceBaseUrl + 'indoor.json' |
| `resourceBaseUrl` | string | 样式、图标等静态资源地址，以 `/` 结尾 | 个性化地图平台浅色模板资源目录 |
| `isOffline` | boolean | 离线 DuGIS 模式 | false |
| `staticUrl` | string | 离线模式静态资源地址 | - |
| `projection` | string | 离线模式投影方式 | PROJECTION_WEB_MERCATOR |
| `theme` | 'day' \| 'night' | 日夜主题 | 'day' |
| `placeholderColor` | Color | 瓦片加载中的底板色 | 样式中陆地面颜色 |
| `displayOptions.base` | boolean | 显示基础面 | true |
| `displayOptions.link` | boolean | 显示道路 | true |
| `displayOptions.building` | boolean | 显示 3D 建筑 | true |
| `displayOptions.poi` | boolean | 显示 POI | true |
| `displayOptions.flat` | boolean | 压平显示 | true |
| `displayOptions.lineCap` | 'butt' \| 'round' | 道路线端点样式 | - |
| `displayOptions.roadArrow` | boolean | 显示沿路箭头 | true |
| `displayOptions.language` | 'zh' \| 'en' | 文字语言，目前只作用于 POI，缺英文名时回退中文 | 'zh' |

| 方法 | 说明 |
|------|------|
| `setMapStyle({ styleUrl?, featureStyles?, indoorFeatureStyles?, theme? })` | 切换样式，返回 `Promise<boolean>`，失败或被后续切换覆盖时为 false。车道级底图没有在线样式服务，样式来自静态文件或直接传入的数据 |
| `addAllSymbols()` / `removeAllSymbols()` | 显示 / 隐藏全部 POI 标注 |

默认展示层级 3-21。

### MapboxVectorTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `style` | string\|object | 样式 URL、本地样式文件路径或样式对象 | mapbox://styles/mapbox/streets-v11 |
| `accessToken` | string | Mapbox 访问令牌 | MapboxConfig.accessToken |
| `defaultStyle` | object | 默认样式配置 | - |
| `placeholderColor` | Color | 瓦片加载中的底板色 | 浅灰色 |
| `displayOptions.background` | boolean | 显示背景 | true |
| `displayOptions.base` | boolean | 显示基础面 | true |
| `displayOptions.link` | boolean | 显示道路 | true |
| `displayOptions.building` | boolean | 显示 3D 建筑 | true |
| `displayOptions.poi` | boolean | 显示 POI | true |

### GeoJSONVectorTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `data` | object | GeoJSON 数据对象（不是 URL） | - (必填) |
| `styleOptions` | object | 传给 PolygonMaterial 的材质参数 | {} |
| `projection` | string | 投影方式。当前实现固定使用 Web 墨卡托网格，此项不会转换输入坐标 | PROJECTION_WEB_MERCATOR |
| `minZoom` | number | 最小缩放级别。当前切片器不用它限制最低显示级别 | 0 |
| `maxZoom` | number | 切片索引最大缩放级别（传 0 时按 25 处理） | 16 |
| `tolerance` | number | 化简容差（传 0 时按 6 处理） | 3 |

### BaiduTrafficTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `url` | string | 离线模式路况服务地址 | - |
| `params` | object | 附加请求参数 | - |
| `isOffline` | boolean | 离线模式 | false |
| `projection` | string | 离线模式投影方式 | PROJECTION_WEB_MERCATOR |
| `autoRefresh` | boolean | 自动刷新，可运行时修改 | true |
| `refreshInterval` | number | 刷新间隔（毫秒），最小 60000，更小值会被校正；可运行时修改 | 60000 |
| `colors` | object | 路况颜色配置 | - |
| `lineWidth` | number | 路况线宽 | - |
| `transparent` | boolean | 材质是否透明 | false |
| `height` | number | 路况线高度偏移 | 0 |

## 示例：百度矢量地图 + 个性化风格

```javascript
// ... engine initialized (see initialization.md)

const baiduProvider = new mapvthree.BaiduVectorTileProvider({
    ak: 'YOUR_BAIDU_AK',
    styleId: 'your_style_id',
    displayOptions: {
        base: true,
        link: true,
        building: true,
        poi: true
    }
});

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: baiduProvider
}));

// 动态切换样式（也可通过 mapView.vectorSurface.tileProvider 拿到提供者）
await baiduProvider.setMapStyle({ styleId: 'another_style_id' });
```

## 示例：卫星图 + 矢量叠加

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.Baidu09ImageryTileProvider({
        ak: 'YOUR_BAIDU_AK', type: 'satellite'
    }),
    vectorProvider: new mapvthree.BaiduVectorTileProvider({
        ak: 'YOUR_BAIDU_AK',
        displayOptions: { base: false, link: true, building: false, poi: true }
    })
}));
```

## 示例：百度路况叠加

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    map: { provider: null },  // 不创建默认百度矢量底图，底图由下方 MapView 提供
    rendering: { enableAnimationLoop: false }
});
engine.map.setCenter([116.404, 39.915]);
engine.map.setZoom(14);

// 底图
const baseMap = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.BaiduVectorTileProvider()
}));

// 路况图层（独立 MapView）
const trafficMap = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.BaiduTrafficTileProvider({
        autoRefresh: true,
        refreshInterval: 60000
    })
}));

// 需要立即刷新时
// trafficMap.refresh();
```

## 示例：车道级底图 + 路况

```javascript
// ... engine initialized
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

const laneMap = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.BaiduLaneVectorTileProvider()
}));

const trafficMap = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.BaiduTrafficTileProvider()
}));
```

## 示例：Mapbox 矢量底图

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.MapboxConfig.accessToken = 'YOUR_MAPBOX_TOKEN';

const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    map: { provider: null },  // 不创建默认百度矢量底图
    rendering: { enableAnimationLoop: false }
});
engine.map.lookAt([116.404, 39.915], { range: 3000 });

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: null,
    vectorProvider: new mapvthree.MapboxVectorTileProvider({
        style: 'mapbox://styles/mapbox/streets-v11'
    })
}));
mapView.lodScaleFactor = 1.9;
```

## 示例：地形 + 影像 + 矢量组合

```javascript
// ... engine initialized
mapvthree.CesiumConfig.accessToken = 'YOUR_CESIUM_TOKEN';
mapvthree.MapboxConfig.accessToken = 'YOUR_MAPBOX_TOKEN';

// 方式一：构造时一次性配置
const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: new mapvthree.CesiumTerrainTileProvider(),
    imageryProviders: [new mapvthree.BingImageryTileProvider()],
    vectorProvider: new mapvthree.MapboxVectorTileProvider({
        style: 'mapbox://styles/mapbox/streets-v11'
    })
}));

// 方式二：先建空 MapView，再逐层添加 Surface
const mapView2 = engine.add(new mapvthree.MapView({ terrainProvider: null }));
mapView2.addRasterSurface(
    new mapvthree.CesiumTerrainTileProvider(),
    [new mapvthree.BingImageryTileProvider()]
);
mapView2.addVectorSurface(
    new mapvthree.MapboxVectorTileProvider({ style: 'mapbox://styles/mapbox/streets-v11' })
);

// 也可直接构造 VectorSurface
// mapView2.addSurface(new mapvthree.VectorSurface(vectorTileProvider));
```

## 注意事项

1. **Token**：使用百度 / Mapbox 服务前先设置 `BaiduMapConfig.ak` / `MapboxConfig.accessToken`，或在构造参数中传入。百度离线模式（`isOffline: true`）不需要 AK。
2. **矢量底图不要默认栅格**：仅用矢量提供者时传 `terrainProvider: null`。
3. **切换矢量提供者**：使用 `mapView.setVectorProvider(provider)`；当前提供者可通过 `mapView.vectorSurface.tileProvider` 获取。
4. **路况刷新**：`refreshInterval` 最小 60000ms。需要立即刷新时调用 `mapView.refresh()`。
5. **掩膜**：`BaiduVectorTileProvider` 和 `BaiduLaneVectorTileProvider` 支持 TileMask 区域裁剪，见 [tile-mask.md](tile-mask.md)。
