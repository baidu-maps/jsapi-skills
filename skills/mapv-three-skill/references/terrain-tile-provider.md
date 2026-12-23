# 地形瓦片提供者

用于加载高程数据，将平面地图转换为 3D 地形。通过 MapView 使用：

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: new mapvthree.CesiumTerrainTileProvider({
        accessToken: 'your_cesium_access_token'
    })
}));
```

地形提供者生成 RasterSurface 的几何网格，影像提供者贴在网格上，见 [imagery-tile-provider.md](imagery-tile-provider.md#mapview-底图容器)。

## 提供者对比

| 提供者 | 数据源 | 分辨率 | 覆盖范围 | 成本 |
|-------|-------|--------|---------|------|
| CesiumTerrainTileProvider | Cesium ion | ~30m | 全球 | 付费（有免费额度） |
| PlaneTerrainTileProvider | 生成平面 | N/A | 全球 | 免费 |

## CesiumTerrainTileProvider

```javascript
// 使用 Cesium ion 默认地形
const provider = new mapvthree.CesiumTerrainTileProvider({
    accessToken: 'your_cesium_access_token'
});

// 全局配置 token
mapvthree.CesiumConfig.accessToken = 'your_cesium_access_token';
const provider = new mapvthree.CesiumTerrainTileProvider();

// 自定义地形服务器（quantized-mesh 格式，不需要 token）
const provider = new mapvthree.CesiumTerrainTileProvider({
    url: 'https://your-terrain-server/terrain-data'
});

// 高级配置（请求顶点法线以获更好光照）
const provider = new mapvthree.CesiumTerrainTileProvider({
    accessToken: 'your_token',
    requestVertexNormals: true
});
```

支持的投影：`ECEF`、`EPSG:3857`、`EPSG:4326`。

## PlaneTerrainTileProvider

```javascript
const provider = new mapvthree.PlaneTerrainTileProvider();
// 适用于不需要真实地形的场景，或作为初始化占位
```

- MapView 不传 `terrainProvider` 时默认使用 PlaneTerrainTileProvider，通常无需手动创建。
- 支持的投影：`EPSG:3857`、`EPSG:4326`、`ECEF`。
- 传 `terrainProvider: null` 表示不创建栅格表面（也就没有影像），用于纯矢量底图。

## API 参数表

### CesiumTerrainTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `accessToken` | string | Cesium ion 访问令牌 | CesiumConfig.accessToken |
| `url` | string | 自定义地形服务 URL | Cesium 官方 URL |
| `requestVertexNormals` | boolean | 是否请求顶点法线 | true |

> `requestVertexNormals` 未写入类型声明。当前版本中传 `false` 也会被当作 `true` 处理（实现为 `options.requestVertexNormals || true`），实际是否使用法线取决于地形服务是否提供 `vertexnormals` 扩展。

### PlaneTerrainTileProvider

无特殊参数。

## 示例：地形与影像叠加

```javascript
// ... engine initialized (see initialization.md)

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.Baidu09ImageryTileProvider({
        ak: 'your_ak', type: 'satellite'
    }),
    terrainProvider: new mapvthree.CesiumTerrainTileProvider({
        accessToken: 'your_cesium_access_token'
    })
}));
```

## 示例：Cesium 三维地形 + OSM 影像

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.CesiumConfig.accessToken = 'YOUR_CESIUM_TOKEN';

const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    map: { is3DControl: true, provider: null },  // provider: null 不创建默认百度矢量底图
    rendering: { enableAnimationLoop: false, sky: null }  // sky: null 不创建默认天空，改用下方 DynamicSky
});
engine.map.setCenter([113.301, 23.558]);
engine.map.setZoom(12);
engine.map.setPitch(80);  // 大俯仰角更容易看出起伏

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: new mapvthree.CesiumTerrainTileProvider(),
    imageryProvider: new mapvthree.OSMImageryTileProvider()
}));

const sky = engine.add(new mapvthree.DynamicSky());
sky.time = 17 * 3600;
```

## 示例：先用平面地形快速初始化，再异步加载真实地形

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: new mapvthree.PlaneTerrainTileProvider()
}));

// 异步切换到真实地形（MapView 没有 terrainProvider 属性 setter，需调用方法）
mapView.setTerrainProvider(new mapvthree.CesiumTerrainTileProvider({
    accessToken: 'your_access_token'
}));
```

## 示例：自定义地形服务

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    terrainProvider: new mapvthree.CesiumTerrainTileProvider({
        url: 'https://terrain-server.example.com/assets/123/v1.0'
    })
}));
```

## 注意事项

1. **Token**：使用 Cesium ion 默认地形需要有效的 `accessToken`（构造参数或 `CesiumConfig.accessToken`）。使用自定义 `url` 时不走 ion。
2. **切换地形**：用 `mapView.setTerrainProvider()`，或 `mapView.rasterSurface.terrainProvider = provider`。直接给 `mapView.terrainProvider` 赋值不会生效。
3. **null 的含义**：`terrainProvider: null` 会跳过整个栅格表面，之后 `setTerrainProvider()` 会因没有栅格表面而只打印警告。需要后续加地形时，构造时用 `PlaneTerrainTileProvider` 占位，或用 `mapView.addRasterSurface(terrainProvider, imageryProviders)` 新增一层。
