# GroundOverlay 地面覆盖物

## 概述

GroundOverlay 在地图表面的指定经纬度矩形范围内贴一张图片、Canvas 或视频。它是三维网格（继承自 THREE.Mesh），和 DOM 类覆盖物（[DOMOverlay](./dom-overlay.md) / [Marker](./marker.md) / [Popup](./popup.md)）不同，会随地图一起透视变形。球面（ECEF）模式下会自动细分三角形以贴合椭球面。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const groundOverlay = engine.add(new mapvthree.GroundOverlay({
    bounds: [[117.19635, 36.24093], [117.20350, 36.24764]],
    url: '/path/to/image.png',
    type: 'image',
    opacity: 0.8,
}));
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `bounds` | `[[minLng, minLat], [maxLng, maxLat]]` | `null` | 地理范围，两个角点顺序不限 |
| `url` | string \| HTMLCanvasElement | `''` | 图片 URL、Canvas 元素或视频 URL |
| `type` | string | `'image'` | `'image'`、`'canvas'`、`'video'` |
| `opacity` | number | `1` | 透明度 0-1 |

## 属性（getter/setter）

| 属性 | 说明 |
|------|------|
| `bounds` | 修改后重建几何体 |
| `url` | 修改后重新加载资源（视频会先停止旧的播放） |
| `opacity` | 修改透明度 |

```javascript
groundOverlay.opacity = 0.5;
groundOverlay.bounds = [[117.200, 36.245], [117.210, 36.255]];
groundOverlay.url = '/path/to/another.png';
```

## Canvas 覆盖物

```javascript
const canvas = document.createElement('canvas');
canvas.width = 256;
canvas.height = 256;
const ctx = canvas.getContext('2d');
ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
ctx.fillRect(0, 0, 256, 256);

const canvasOverlay = engine.add(new mapvthree.GroundOverlay({
    bounds: [[117.19, 36.24], [117.20, 36.25]],
    url: canvas,
    type: 'canvas',
}));
```

## 视频覆盖物

```javascript
const videoOverlay = engine.add(new mapvthree.GroundOverlay({
    bounds: [[117.19, 36.24], [117.20, 36.25]],
    url: '/path/to/video.mp4',
    type: 'video',
}));
```

视频自动静音、循环播放，加载到可播放状态后才显示。

## 资源清理

```javascript
engine.remove(groundOverlay);  // 停止视频，释放几何体、材质和纹理
```

## 注意事项

1. **加载前不可见**：图片和视频加载完成前覆盖物处于隐藏状态。
2. **跨域**：图片和视频以 `crossOrigin = 'anonymous'` 加载，资源服务器需允许跨域。
3. **渲染设置**：材质关闭了深度测试和深度写入，覆盖物会画在同位置的其他物体之上；需要和三维物体正确遮挡时改用带纹理的 Polygon（见 [polygon.md](./polygon.md)）。
4. **大范围球面**：ECEF 模式下范围越大细分出的三角形越多。
5. **坐标系**：`bounds` 的经纬度需与当前地图坐标系一致，参见 [common/coordinate-system.md](./common/coordinate-system.md)。
