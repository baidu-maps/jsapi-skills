# MapV Three 初始化指南

## 安装

```bash
npm install @baidumap/mapv-three three
```

- `three` 是 peerDependency，版本需 `>= 0.179.1`
- Node.js 版本需 `>= 16`

### 引入路径

| 导入路径 | 说明 |
|---------|------|
| `@baidumap/mapv-three` | 核心库 |
| `@baidumap/mapv-three/adapters` | 百度地图 JSAPI GL 兼容适配器 |

```javascript
import * as mapvthree from '@baidumap/mapv-three';
import * as THREE from 'three';
```

## 快速开始（最小示例）

```html
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>MapV Three 快速开始</title>
    <style>
        html, body { margin: 0; padding: 0; width: 100%; height: 100%; }
        #map { width: 100%; height: 100%; position: relative; }
    </style>
    <script>
        window.MAPV_BASE_URL = 'mapvthree/';
    </script>
</head>
<body>
    <div id="map"></div>
    <script type="module" src="/src/main.js"></script>
</body>
</html>
```

```javascript
// src/main.js
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

const engine = new mapvthree.Engine(document.getElementById('map'), {
    map: { center: [116.404, 39.915], range: 5000, pitch: 45 },
    rendering: {
        sky: null,                 // 关闭默认天空，下面手动添加 DynamicSky
        enableAnimationLoop: true
    }
});

engine.add(new mapvthree.DynamicSky());
```

## 项目结构

```
my-project/
├── public/
│   └── mapvthree/        # MapV Three 静态资源（构建工具自动拷贝）
│       └── assets/
├── src/
│   ├── main.js           # 入口文件
│   └── map.js            # 地图初始化逻辑
├── index.html            # 声明 window.MAPV_BASE_URL
├── package.json
└── vite.config.js        # 或 webpack.config.js
```

使用 Vite 创建项目：

```bash
npm create vite@latest my-map-app -- --template vanilla
cd my-map-app
npm install
npm install @baidumap/mapv-three three
npm install -D rollup-plugin-copy
```

## 静态资源配置

MapV Three 运行时需要加载着色器、纹理（天空贴图、云层、天气粒子等）等静态资源，位于 `node_modules/@baidumap/mapv-three/dist/assets`。需要两步配置：

1. 用构建工具把 `dist/assets` 拷贝到输出目录
2. 在页面中声明 `window.MAPV_BASE_URL`，指向 `assets` 的上级目录

未配置时会报错：

> Unable to determine base URL automatically, try defining a global variable called MAPV_BASE_URL.

### Webpack

```javascript
const CopyWebpackPlugin = require('copy-webpack-plugin');

module.exports = {
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {from: 'node_modules/@baidumap/mapv-three/dist/assets', to: 'mapvthree/assets'},
            ],
        }),
    ]
};
```

### Vite

```javascript
import copy from 'rollup-plugin-copy';

export default {
    plugins: [
        copy({
            targets: [
                {src: 'node_modules/@baidumap/mapv-three/dist/assets', dest: 'public/mapvthree'},
            ],
            hook: 'buildStart',
        }),
    ]
};
```

### 全局变量

```html
<script>
    window.MAPV_BASE_URL = 'mapvthree/';
</script>
```

该脚本需在引入 MapV Three 的代码之前执行。资源实际地址为 `MAPV_BASE_URL + 'assets/...'`。

### 离线 / 自托管部署

私有网络或离线环境不依赖外部 CDN 时，把 `dist/assets` 整个目录部署到自己的静态服务器，再把 `MAPV_BASE_URL` 指向该目录的上级路径：

```html
<script>
    // 资源部署在 https://static.example.com/libs/mapvthree/assets/
    window.MAPV_BASE_URL = 'https://static.example.com/libs/mapvthree/';
</script>
```

注意：

- 升级 `@baidumap/mapv-three` 版本后需同步更新部署的 `assets` 目录
- 跨域部署时静态服务器需返回正确的 CORS 头，否则纹理加载失败
- 静态资源只覆盖引擎内置资源；百度底图瓦片、路网服务等在线数据仍需网络访问和有效 AK

## 基础初始化

```javascript
import * as mapvthree from '@baidumap/mapv-three';

// 配置百度地图 AK（可选，使用百度底图时需要）
mapvthree.BaiduMapConfig.ak = '您的AK密钥';

// 创建引擎
const engine = new mapvthree.Engine(document.getElementById('map'), {
    map: {
        center: [116.404, 39.915],
        range: 5000,
        provider: null // 不创建默认百度矢量底图，避免与下方 MapView 叠加
    },
    rendering: {
        enableAnimationLoop: true
    }
});

// 添加底图
engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.BingImageryTileProvider()
}));
```

## 构造函数完整配置

```javascript
new mapvthree.Engine(container, {
    map: {
        center: [116.404, 39.915],   // 初始中心点 [经度, 纬度]
        heading: 0,                   // 旋转角度（0-360）
        pitch: 45,                    // 俯仰角（0-90）
        range: 5000,                  // 视野距离（米）
        projection: 'EPSG:3857',      // 投影：'EPSG:3857' 或 'ecef'
        is3DControl: true,            // 3D 控制器（默认 true，设 false 禁用）
        // provider: null             // 不创建默认百度矢量底图，改用 MapView 自行配置
    },
    rendering: {
        enableAnimationLoop: true,    // 启用动画循环（默认 false）
        animationLoopFrameTime: 16,   // 循环帧间隔（毫秒）
        pixelRatio: window.devicePixelRatio,
        // sky: null,                 // 关闭默认 DefaultSky（使用 DynamicSky 等时必须）
        contextParameters: {
            preserveDrawingBuffer: false  // 截图时设为 true
        },
        features: {
            antialias: { enabled: true, method: 'smaa' },   // 'smaa'|'fxaa'|'taa'|'msaa'
            ao: { enabled: false, strength: 1.0 },          // 环境光遮蔽
            reflection: { enabled: false, strength: 0.5 },  // 反射
            depthPicking: { enabled: true },                 // 深度拾取（默认 false）
            colorAdjustment: { enabled: false, brightness: 1.0, contrast: 1.0, saturation: 1.0 },
            hdr: { enabled: false },                         // HDR 渲染
            bloom: { enabled: false, strength: 0.1, threshold: 0.5, radius: 0.5 },
            shadow: { enabled: false }
        }
    },
    controller: {
        enabled: true,
        enableRotate: true,
        enableZoom: true,
        enablePan: true,
        enableTilt: true,
        minimumZoomDistance: 1,
        maximumZoomDistance: Infinity,
        enableFixCenter: false,
        enableTerrainCollision: true, // 默认 false
        inertiaTranslate: 0.9,        // 惯性拖拽系数 0-1
        inertiaZoom: 0.8,             // 惯性缩放系数 0-1
        maximumMovementRatio: 0.1,
        bounceAnimationTime: 3
    },
    clock: {
        currentTime: new Date('2024-06-21T10:00:00'),  // 影响天空光照
        timeZoneOffset: 8
    },
    widgets: {
        zoom: { enabled: true },
        compass: { enabled: true }
    }
});
```

各配置项的完整说明和默认值见 [engine.md](engine.md#options-配置项)。

## 默认天空

Engine 创建时自动添加 `DefaultSky`。使用 `DynamicSky`、`PhysicalSky`、`StaticSky` 等其他天空时，必须设置 `rendering: { sky: null }`，否则会出现天空叠加：

```javascript
const engine = new mapvthree.Engine(container, {
    rendering: { sky: null, enableAnimationLoop: true }
});
const sky = engine.add(new mapvthree.DynamicSky());
```

详见 [sky-weather.md](sky-weather.md)。

## 坐标系常量

```javascript
mapvthree.PROJECTION_GEO;            // 'EPSG:4326' WGS84 经纬度
mapvthree.PROJECTION_WEB_MERCATOR;   // 'EPSG:3857' Web 墨卡托
mapvthree.PROJECTION_ECEF;           // 'EPSG:4978' 地心地固（地球模式）
mapvthree.PROJECTION_BD_MERCATOR;    // 'BD:MERCATOR' 百度墨卡托
mapvthree.PROJECTION_UTM;            // 'UTM'
mapvthree.PROJECTION_EQUAL_EARTH;    // 'EPSG:8857'
mapvthree.PROJECTION_SCREEN_PIXEL;   // 'SCREEN_PIXEL' 屏幕像素坐标
```

```javascript
new mapvthree.Engine(container, {
    map: { projection: mapvthree.PROJECTION_ECEF }
});
```

## 视野控制

```javascript
// 中心点
engine.map.setCenter([116.404, 39.915]);
engine.map.getCenter();

// 旋转/俯仰/距离
engine.map.setHeading(45);
engine.map.setPitch(60);
engine.map.setRange(5000);

// 综合设置
engine.map.lookAt([116.404, 39.915], { heading: 30, pitch: 60, range: 3000 });

// 动画飞行
engine.map.flyTo([116.404, 39.915], {
    heading: 0, pitch: 45, range: 2000,
    duration: 2000,
    complete: () => console.log('飞行完成')
});

// 根据点集自动调整视野
engine.map.setViewport([[116.38, 39.90], [116.42, 39.92]]);

// 边界限制
engine.map.setBounds([[116.30, 39.85], [116.50, 39.95]]);
engine.map.setMinRange(100);
engine.map.setMaxRange(50000);
```

## 添加图层

```javascript
// 可视化图层
const polygon = engine.add(new mapvthree.Polygon({
    color: 'red',
    extrude: true,
    extrudeValue: 100
}));
polygon.dataSource = await mapvthree.GeoJSONDataSource.fromURL('data.geojson');

// Three.js 对象
const position = engine.map.projectArrayCoordinate([116.404, 39.915, 0]);
const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(10, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xff0000 })
);
mesh.position.set(...position);
engine.add(mesh);

engine.remove(polygon);
```

## 事件绑定

```javascript
polygon.addEventListener('click', (e) => {
    console.log('点击了多边形', e.entity);
});

engine.map.addEventListener('click', (e) => {
    console.log('点击了地图', e.point);
});
```

## 坐标转换

```javascript
const projected = engine.map.projectArrayCoordinate([116.404, 39.915, 0]);
const geographic = engine.map.unprojectArrayCoordinate(projected);
```

## 底图提供者

```javascript
new mapvthree.BingImageryTileProvider()                            // Bing 卫星图
new mapvthree.OSMImageryTileProvider()                             // OpenStreetMap
new mapvthree.TiandituImageryTileProvider()                        // 天地图（需 TiandituConfig.tk）
new mapvthree.XYZImageryTileProvider({ url: '.../{z}/{x}/{y}.png' })
new mapvthree.WMSImageryTileProvider({ url: '...', layers: '...' })
new mapvthree.WMTSImageryTileProvider({ url: '...', layer: '...', style: 'default', tileMatrixSetID: 'EPSG:3857' })
```

通过 MapView 使用（Engine 需配置 `map: { provider: null }`，否则会与默认百度矢量底图叠加）：
```javascript
const mapView = engine.add(new mapvthree.MapView({
    imageryProvider: new mapvthree.BingImageryTileProvider()
}));
// 切换底图：mapView.setImageryProvider(newProvider);（直接给 mapView.imageryProvider 赋值不会生效）
```

## 百度地图适配器

兼容百度地图 JSAPI GL 的 API：

```javascript
import { BMap as BMapGL } from '@baidumap/mapv-three/adapters';

const map = new BMapGL.Map('map');
map.centerAndZoom(new BMapGL.Point(116.404, 39.915), 15);

const marker = new BMapGL.Marker(new BMapGL.Point(116.404, 39.915));
map.addOverlay(marker);
```

npm 包只导出 `@baidumap/mapv-three/adapters` 子路径，适配器以命名导出 `BMap` 提供。

## 销毁

```javascript
engine.dispose();
// 销毁后引擎不可再使用
```

## 注意事项

1. 必须配置 `MAPV_BASE_URL` 并拷贝 `dist/assets`，否则报 "Unable to determine base URL" 错误，天空、天气等资源也无法加载
2. 容器必须有明确的 CSS 宽高
3. 默认不开启循环渲染。有动画（天气、粒子、飞线等）时设置 `rendering.enableAnimationLoop = true`；静态场景修改属性后调用 `engine.requestRender()`
4. 使用 `DefaultSky` 以外的天空需设置 `rendering: { sky: null }`
5. SPA 中组件卸载时调用 `engine.dispose()`，避免 GPU 内存泄漏
6. 添加 three.js 原生对象时，position 使用 `engine.map.projectArrayCoordinate()` 转换后的投影坐标
7. AK 只写占位符或从环境变量读取，不要把真实 AK 提交到公开仓库
