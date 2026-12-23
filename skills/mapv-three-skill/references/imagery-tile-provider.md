# 影像瓦片提供者

用于加载卫星影像、航拍图像等栅格底图。通过 MapView 使用：

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.BingImageryTileProvider({
        style: mapvthree.mapViewConstants.BING_MAP_STYLE_AERIAL
    })
}));

// 切换提供者（MapView 没有 imageryProvider 属性，需调用方法）
mapView.setImageryProvider(new mapvthree.OSMImageryTileProvider());
```

## MapView 底图容器

MapView 是承载地图底图数据的容器视图，可同时加载地形、影像、矢量瓦片。

### 架构

```
MapView
├── RasterSurface          // 栅格表面（地形 + 影像）
│   ├── TerrainProvider    // 地形提供者（生成几何网格）
│   └── ImageryProvider[]  // 影像提供者数组（叠加纹理贴图）
└── VectorSurface          // 矢量表面
    └── VectorProvider     // 矢量提供者（矢量瓦片数据）
```

- **RasterSurface**：组合一个 `TerrainProvider` 和多个 `ImageryProvider` 渲染地形网格和影像纹理
- **VectorSurface**：解析和渲染矢量瓦片数据，见 [vector-tile-provider.md](vector-tile-provider.md)
- 一个 MapView 可以同时包含多个 Surface

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `rasterSurface` | RasterSurface | - | 自定义栅格表面实例。提供后 `terrainProvider` 和 `imageryProviders` 无效 |
| `terrainProvider` | TerrainProvider | PlaneTerrainTileProvider | 地形提供者。设为 `null` 则不创建栅格表面 |
| `imageryProvider` | ImageryProvider | - | 单个影像提供者（`imageryProviders` 的简写） |
| `imageryProviders` | ImageryProvider[] | [BingImageryTileProvider] | 影像提供者数组，支持多层叠加，数组越靠后越在上层 |
| `vectorSurface` | VectorSurface | - | 自定义矢量表面实例。提供后 `vectorProvider` 无效 |
| `vectorProvider` | VectorProvider | - | 矢量瓦片提供者 |
| `vectorSurfaceOptions` | Object | - | 传给 VectorSurface 构造函数的选项 |
| `enableGroundPicking` | boolean | false | 是否启用底图地面要素拾取 |

> **注意**：矢量提供者的参数名是 `vectorProvider`，写成 `vectorTileProvider` 会被忽略。

> **默认底图**：未设置 `map.provider` 时，Engine 初始化会自动创建一个百度矢量底图 MapView。显式创建 MapView 作为底图时，需在 Engine 配置中设置 `map: { provider: null }`，否则会与默认底图叠加。本文及其他底图文档中未包含 Engine 创建代码的片段均假定已这样配置。

### 方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `setImageryProvider(provider)` | void | 将默认栅格表面替换为单个影像提供者 |
| `setImageryProviders(providers)` | void | 替换默认栅格表面的影像提供者数组 |
| `getImageryProviders()` | ImageryProvider[] | 获取当前影像提供者列表 |
| `setTerrainProvider(provider)` | void | 替换默认栅格表面的地形提供者 |
| `setVectorProvider(provider, options?)` | void | 设置或替换矢量提供者（无矢量表面时自动创建） |
| `addSurface(surface)` | void | 添加一层 Surface |
| `addRasterSurface(terrainProvider, imageryProviders, options)` | RasterSurface | 添加一层栅格表面。`terrainProvider` 必须是有效实例（如 `new mapvthree.PlaneTerrainTileProvider()`），不能为 `null` |
| `addVectorSurface(vectorProvider, options)` | VectorSurface | 添加一层矢量表面 |
| `removeSurface(surface)` | void | 移除一层 Surface |
| `refresh()` | void | 刷新瓦片数据，用于路况等动态图层 |
| `dispose()` | void | 销毁 MapView，释放资源 |

> `setImageryProvider` / `setImageryProviders` / `setTerrainProvider` 需要默认栅格表面存在。若构造时传了 `terrainProvider: null`，调用它们只会在控制台打印 `No raster surface`。

### 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `freezeUpdate` | boolean | 是否冻结瓦片更新 |
| `lodScaleFactor` | number | 细节层次缩放值，默认 2。值越大加载越精细，降低可减少瓦片加载量 |
| `rasterSurface` | RasterSurface | 默认栅格表面（只读） |
| `vectorSurface` | VectorSurface | 默认矢量表面（只读） |
| `surfaces` | Surface[] | 所有 Surface 列表（只读） |

### RasterSurface

| 成员 | 说明 |
|------|------|
| `new mapvthree.RasterSurface(terrainProvider, imageryProviders, options?)` | 构造栅格表面，通过 `mapView.addSurface()` 添加 |
| `addImageryLayer(provider)` | 运行时追加一层影像，渲染在已有影像之上 |
| `removeImageryLayer(provider)` | 移除一层影像 |
| `terrainProvider` | 读写地形提供者 |
| `imageryProviders` | 读写影像提供者数组 |

## 提供者对比

| 提供者 | 投影 | 缩放级别 | 覆盖范围 | 费用 |
|-------|------|---------|---------|------|
| BingImageryTileProvider | Web墨卡托、地理 | 1-18 | 全球 | 免费 |
| Baidu09ImageryTileProvider | Web墨卡托 | 3-19 | 全球（国内优） | 需AK |
| TiandituImageryTileProvider | Web墨卡托、地理 | 0-18 | 全球（国内优） | 需TK |
| OSMImageryTileProvider | Web墨卡托、地理 | 1-18 | 全球 | 免费 |
| StadiaImageryTileProvider | Web墨卡托、地理 | 1-18 | 全球 | 免费 |

自定义服务（XYZ / WMS / WMTS）见 [third-party-imagery.md](third-party-imagery.md)，其中包含自定义瓦片加载不出来时的排查清单。

## 内置提供者

### BingImageryTileProvider

```javascript
const provider = new mapvthree.BingImageryTileProvider({
    style: mapvthree.mapViewConstants.BING_MAP_STYLE_AERIAL
});

// 支持的样式常量（mapvthree.mapViewConstants）：
// BING_MAP_STYLE_AERIAL - 卫星图（无标签），值 'Aerial'
// BING_MAP_STYLE_AERIAL_WITH_LABELS - 卫星图（含标签），值 'AerialWithLabels'
// BING_MAP_STYLE_ROAD - 道路图，值 'Road'

// 动态切换（修改后会自动清除缓存，调用 requestRender 触发重绘）
provider.style = mapvthree.mapViewConstants.BING_MAP_STYLE_ROAD;
engine.requestRender();
```

### Baidu09ImageryTileProvider

```javascript
// 可通过全局配置设置 AK，也可在构造参数中传 ak
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

const provider = new mapvthree.Baidu09ImageryTileProvider({
    ak: 'YOUR_BAIDU_AK',
    type: 'satellite'  // 'normal'（普通）、'satellite'（卫星）、'street'（路网）
});
```

> `type: 'street'` 在运行时可用，但未写入类型声明，TypeScript 项目可能需要类型断言。层级小于 3 时不请求瓦片。

### TiandituImageryTileProvider

```javascript
mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';
const provider = new mapvthree.TiandituImageryTileProvider();

// 也可单独传入 tk，并通过 style 选择图层
const img = new mapvthree.TiandituImageryTileProvider({
    tk: 'YOUR_TIANDITU_TK',
    style: mapvthree.mapViewConstants.TIANDITU_MAP_STYLE_IMAGERY
});
```

`style` 支持的常量（`mapvthree.mapViewConstants`）。底图和注记是两个独立图层，需用两个 Provider 叠加：

| 常量 | 值 | 说明 |
|------|-----|------|
| `TIANDITU_MAP_STYLE_VECTOR` | `'vec'` | 矢量底图（默认） |
| `TIANDITU_MAP_STYLE_VECTOR_ANNOTATION` | `'cva'` | 矢量注记 |
| `TIANDITU_MAP_STYLE_IMAGERY` | `'img'` | 影像底图 |
| `TIANDITU_MAP_STYLE_IMAGERY_ANNOTATION` | `'cia'` | 影像注记 |
| `TIANDITU_MAP_STYLE_TERRAIN` | `'ter'` | 地形晕渲 |
| `TIANDITU_MAP_STYLE_TERRAIN_ANNOTATION` | `'cta'` | 地形注记 |

`style` 支持运行时修改：`img.style = mapvthree.mapViewConstants.TIANDITU_MAP_STYLE_VECTOR;`

### OSMImageryTileProvider

```javascript
const provider = new mapvthree.OSMImageryTileProvider();
```

### StadiaImageryTileProvider

```javascript
const provider = new mapvthree.StadiaImageryTileProvider({
    style: mapvthree.mapViewConstants.STADIA_MAP_STYLE_STAMEN_WATERCOLOR
});

// 支持的样式（mapvthree.mapViewConstants）：
// STADIA_MAP_STYLE_STAMEN_WATERCOLOR - 水彩风格
// STADIA_MAP_STYLE_STAMEN_TONER - 简笔风格
// STADIA_MAP_STYLE_ALIDE_SMOOTH - 光滑风格
// STADIA_MAP_STYLE_ALIDE_SMOOTH_DARK - 暗色风格
// STADIA_MAP_STYLE_OUTDOORS - 户外风格
```

> 常量名是 `ALIDE_SMOOTH`（SDK 中的拼写），不是 `ALIDADE_SMOOTH`。

## API 参数表

### 通用参数

所有影像提供者都接受以下参数：

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `projection` | string | 投影方式（仅部分提供者支持，如 XYZ） | PROJECTION_WEB_MERCATOR |
| `opacity` | number | 不透明度，0-1，可运行时修改 | 1 |
| `colorTint` | number[] | 色彩调整值，RGB 分量 | [1, 1, 1] |
| `placeholderColor` | Color | 瓦片加载中的占位底色 | - |
| `minLevel` | number | 最小展示层级 | 0 |
| `maxLevel` | number | 最大展示层级 | 因提供者而异 |

### BingImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `style` | string | 地图样式 | BING_MAP_STYLE_AERIAL |

### Baidu09ImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `ak` | string | 百度地图 API Key | BaiduMapConfig.ak |
| `type` | string | 'normal'、'satellite' 或 'street' | 'normal' |

### TiandituImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `tk` | string | 天地图访问令牌 | TiandituConfig.tk |
| `style` | string | 图层样式，见上方常量表 | TIANDITU_MAP_STYLE_VECTOR |

### StadiaImageryTileProvider

| 参数 | 类型 | 说明 | 默认值 |
|-----|------|------|--------|
| `style` | string | 地图样式 | STADIA_MAP_STYLE_STAMEN_WATERCOLOR |

## 全局配置

使用百度、天地图、Cesium、Mapbox 服务前需设置对应密钥。构造参数中传入的值优先于全局配置：

```javascript
mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';                // 百度：Baidu09Imagery / BaiduVector / BaiduTraffic 等
mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';             // 天地图
mapvthree.CesiumConfig.accessToken = 'YOUR_CESIUM_TOKEN';     // Cesium ion 地形
mapvthree.MapboxConfig.accessToken = 'YOUR_MAPBOX_TOKEN';     // Mapbox 矢量瓦片
```

| 配置对象 | 属性 | 获取方式 |
|---------|------|---------|
| `BaiduMapConfig` | `ak` | https://lbs.baidu.com/apiconsole/key |
| `TiandituConfig` | `tk` | https://console.tianditu.gov.cn/api/key |
| `CesiumConfig` | `accessToken` | https://ion.cesium.com/tokens |
| `MapboxConfig` | `accessToken` | https://console.mapbox.com/account/access-tokens/ |

## 示例：动态切换影像提供者

```javascript
// ... engine initialized (see initialization.md)

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.BingImageryTileProvider()
}));

const providers = {
    bing: new mapvthree.BingImageryTileProvider(),
    osm: new mapvthree.OSMImageryTileProvider(),
    baidu: new mapvthree.Baidu09ImageryTileProvider({ ak: 'YOUR_BAIDU_AK', type: 'satellite' })
};

function switchProvider(name) {
    if (providers[name]) {
        mapView.setImageryProvider(providers[name]);
    }
}
```

## 示例：卫星图 + 矢量地图叠加

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.OSMImageryTileProvider(),
    vectorProvider: new mapvthree.BaiduVectorTileProvider({ ak: 'YOUR_BAIDU_AK' })
}));
```

## 示例：多层影像叠加

多个栅格图层放在同一个 MapView 的 `imageryProviders` 数组中，可避免多个独立 MapView 叠加时的 z 冲突。数组越靠后越在上层：

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView({
    imageryProviders: [
        new mapvthree.BingImageryTileProvider(),
        new mapvthree.WMSImageryTileProvider({
            url: 'https://your-geoserver/geoserver/wms',
            params: { LAYERS: 'workspace:overlay_layer' }
        })
    ]
}));
```

## 示例：天地图影像 + 注记（EPSG:4326）

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';

const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    map: {
        projection: mapvthree.PROJECTION_GEO,  // 天地图推荐 EPSG:4326
        provider: null                         // 不创建默认百度矢量底图
    }
});
engine.map.lookAt([116.404, 39.915], { range: 1000000 });

const mapView = engine.add(new mapvthree.MapView({
    imageryProviders: [
        new mapvthree.TiandituImageryTileProvider({
            style: mapvthree.mapViewConstants.TIANDITU_MAP_STYLE_IMAGERY
        }),
        new mapvthree.TiandituImageryTileProvider({
            style: mapvthree.mapViewConstants.TIANDITU_MAP_STYLE_IMAGERY_ANNOTATION
        })
    ]
}));
```

## 示例：运行时追加影像图层

```javascript
// ... engine initialized

const mapView = engine.add(new mapvthree.MapView());  // 默认 Bing 卫星图

// 叠加 OSM，opacity < 1 才能看到下层
const osmProvider = new mapvthree.OSMImageryTileProvider({ opacity: 0.5 });
mapView.rasterSurface.addImageryLayer(osmProvider);

// 移除
mapView.rasterSurface.removeImageryLayer(osmProvider);
```

> 叠加图层的 `opacity` 默认为 1，会完全遮挡下层，需设置小于 1 才能混合显示。

## 注意事项

1. **默认底图**：不传参数创建 `MapView` 时，默认使用 `BingImageryTileProvider`（Aerial）+ `PlaneTerrainTileProvider`。只想要纯矢量底图时必须传 `terrainProvider: null`，否则会同时出现 Bing 卫星图。
2. **切换提供者用方法**：MapView 没有 `imageryProvider` / `terrainProvider` 属性 setter，赋值 `mapView.imageryProvider = ...` 不会生效。请使用 `setImageryProvider()`、`setImageryProviders()`、`setTerrainProvider()`。
3. **投影**：天地图推荐 `EPSG:4326`（`mapvthree.PROJECTION_GEO`），其余多数提供者使用 `EPSG:3857`。在 Engine 配置的 `map.projection` 中设置。
4. **样式切换**：Bing / Stadia / 天地图的 `style` 修改后自动清除缓存，调用 `engine.requestRender()` 触发重绘（未开启动画循环时）。
5. **性能**：降低 `mapView.lodScaleFactor`（默认 2）可减少瓦片加载量。
