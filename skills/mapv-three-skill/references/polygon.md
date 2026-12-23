# Polygon 多边形

填充多边形组件，支持 2D 平面、3D 拉伸和贴地渲染。

## 基础用法

```javascript
const polygon = engine.add(new mapvthree.Polygon({
    color: '#ff0000',
    opacity: 0.8
}));

polygon.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [[
            [116.404, 39.915], [116.405, 39.915],
            [116.405, 39.916], [116.404, 39.916],
            [116.404, 39.915]  // 必须闭合
        ]]
    }
}]);
```

## 3D 拉伸

```javascript
const building = engine.add(new mapvthree.Polygon({
    extrude: true,
    extrudeValue: 100,
    color: '#4488ff'
}));

// 带起始高度：从50米开始向上拉伸100米（顶部150米）
const floatingBuilding = engine.add(new mapvthree.Polygon({
    extrude: true,
    extrudeValue: 100,
    zOffset: 50,
    color: '#4488ff'
}));
```

## 贴地渲染

```javascript
const groundPolygon = engine.add(new mapvthree.Polygon({
    isGroundPrimitive: true,
    color: 'rgba(255, 0, 0, 0.5)'
}));
```

贴合 3D Tiles、模型等三维实体表面时使用 `clampToGround`：

```javascript
const surfacePolygon = engine.add(new mapvthree.Polygon({
    clampToGround: true,
    color: 'rgba(0, 160, 255, 0.5)'
}));
```

## 边框

```javascript
const polygon = engine.add(new mapvthree.Polygon({
    vertexColors: true,
    opacity: 0.6,
    transparent: true,
    border: true,
    borderColor: '#333333',
    borderWidth: 2,
}));
const data = await mapvthree.GeoJSONDataSource.fromURL('data/geojson/polygon.geojson');
data.defineAttribute('color', () => Math.random() * 0xffffff);
polygon.dataSource = data;

// 运行时修改
polygon.borderColor = '#ff0000';
polygon.borderWidth = 4;
polygon.border = false;   // 关闭边框
```

边框同样适用于拉伸体和带洞多边形，会自动闭合坐标环。

## 构造参数

### 基础参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `color` | string | `'#ffffff'` | 填充颜色 |
| `opacity` | number | `1` | 透明度 |
| `emissive` | string | `'#000000'` | 自发光颜色 |
| `vertexColors` | boolean | `false` | 使用顶点颜色 |
| `transparent` | boolean | `false` | 启用透明效果 |
| `depthWrite` | boolean | `true` | 深度写入 |
| `renderOrder` | number | `0` | 渲染顺序，值越大越晚渲染 |

### 边框参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `border` | boolean | `false` | 是否显示边框 |
| `borderColor` | string | `'#000000'` | 边框颜色 |
| `borderWidth` | number | `2` | 边框线宽（像素） |
| `borderOpacity` | number | `1` | 边框透明度 |

### 拉伸参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `extrude` | boolean | `false` | 是否拉伸 |
| `extrudeValue` | number | `100` | 拉伸高度（米） |
| `enableBottomFace` | boolean | `true` | 是否封闭底面 |
| `vertexHeights` | boolean | `false` | 从数据中读取高度 |

### 高度与纹理

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `zOffset` | number | `0` | 高度抬升（米），叠加到所有顶点的高度上 |
| `normalOffset` | number | `0` | 沿法线方向抬升 |
| `perPositionHeight` | boolean | `true` | 使用坐标中的高度值；为 `false` 时坐标高度按 0 处理 |
| `mapSrc` | string | `''` | 纹理贴图路径 |
| `mapScale` | number | `1` | 纹理缩放 |

### 贴地与 AO

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `isGroundPrimitive` | boolean | `false` | 贴地渲染 |
| `isDynamic` | boolean | `false` | 支持动态更新（贴地时） |
| `clampToGround` | boolean | `false` | 贴合三维实体表面（如 3D Tiles、模型） |
| `groundTargets` | array | - | 贴合的接收对象；省略时自动发现，空数组表示不贴合任何对象 |
| `nearScale` | number | `5` | 贴地深度图 near 值缩放系数，对深度精度要求高时可调大 |
| `useAO` | boolean | `false` | 环境光遮蔽 |
| `concaveIntensity` | number | `0.2` | 凹面强度 |
| `heightIntensity` | number | `0.4` | 高度强度 |
| `excludeElements` | array | `[]` | 贴地时排除的 3D 元素 |

## 数据属性映射

```javascript
const data = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);
data.defineAttribute('color', 'fillColor');          // 需 vertexColors: true
data.defineAttribute('height', 'building_height');   // 需 vertexHeights: true
polygon.dataSource = data;
```

## 属性修改

Polygon 使用属性代理模式：

```javascript
polygon.color = '#ff0000';
polygon.opacity = 0.5;
polygon.extrude = true;
polygon.extrudeValue = 200;
polygon.zOffset = 50;
polygon.mapSrc = 'assets/textures/ground.jpg';
polygon.border = true;
```

可代理修改的属性：

| 分类 | 属性 |
|------|------|
| 几何（修改后重建几何体） | `extrude`、`extrudeValue`、`vertexHeights`、`enableBottomFace`、`zOffset`、`perPositionHeight` |
| 材质 | `color`、`vertexColors`、`opacity`、`transparent`、`alphaTest`、`emissive`、`mapSrc`、`mapScale`、`side`、`depthWrite`、`normalOffset` |
| 边框 | `border`、`borderColor`、`borderWidth`、`borderOpacity` |
| 其他 | `nearScale`、`visible`（同步到边框线）、`renderOrder` |

## 示例：纹理贴图

```javascript
const polygon = engine.add(new mapvthree.Polygon({
    color: 'red',
    extrude: true,
    extrudeValue: 10,
    mapScale: 0.05,
}));
polygon.mapSrc = 'assets/textures/traffic.png';   // 设置 mapSrc 会自动开启 UV

const data = await mapvthree.GeoJSONDataSource.fromURL('data/geojson/polygon.geojson');
polygon.dataSource = data;
```

## 示例：城市建筑

```javascript
const buildings = engine.add(new mapvthree.Polygon({
    extrude: true,
    vertexColors: true,
    vertexHeights: true,
    enableBottomFace: false
}));

const data = await mapvthree.GeoJSONDataSource.fromURL('buildings.geojson');
data.defineAttribute('color', (attrs) => {
    switch (attrs.type) {
        case 'residential': return [200, 200, 200];
        case 'commercial': return [100, 150, 255];
        default: return [180, 180, 180];
    }
});
data.defineAttribute('height', 'building_height');
buildings.dataSource = data;
```

## 带洞多边形

GeoJSON 标准格式：第一个环为外环，后续环为洞。

```javascript
const polygonWithHole = {
    type: 'Feature',
    geometry: {
        type: 'Polygon',
        coordinates: [
            [[116.404, 39.915], [116.405, 39.915], [116.405, 39.916], [116.404, 39.916], [116.404, 39.915]],
            [[116.4042, 39.9152], [116.4048, 39.9152], [116.4048, 39.9158], [116.4042, 39.9158], [116.4042, 39.9152]]
        ]
    }
};
```

## 示例：拉伸行政区划

为每个要素设置不同高度：

```javascript
const polygon = engine.add(new mapvthree.Polygon({
    vertexHeights: true,
    vertexColors: true,
    opacity: 0.8,
    transparent: true,
    extrude: true,
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(districtGeoJSON);
data.defineAttribute('height', () => Math.random() * 4000 + 4000);
data.defineAttribute('color', () => Math.random() * 0xffffff);
polygon.dataSource = data;
```

## 进阶：侧面和顶面使用不同材质

拉伸体可以用材质数组 `[侧面材质, 顶面材质]` 分别控制。直接替换材质时需要手动开启几何体 UV：

```javascript
import * as THREE from 'three';

const polygon = engine.add(new mapvthree.Polygon({
    vertexHeights: true,
    extrude: true,
}));
polygon.geometry.useUV = true;

polygon.material = [
    new mapvthree.ExtendMeshStandardMaterial({
        transparent: true,
        map: new THREE.TextureLoader().load('assets/textures/building/facade.png'),
    }),
    new THREE.MeshBasicMaterial({ color: 0x008800 }),
];

const data = await mapvthree.GeoJSONDataSource.fromURL('data/geojson/polygon.geojson');
data.defineAttribute('height', () => Math.random() * 40 + 10);
polygon.dataSource = data;
```

## 事件交互

```javascript
polygon.addEventListener('click', e => {
    console.log('点击了多边形', e.entity);
});
```

## 资源清理

```javascript
engine.remove(polygon);
polygon.dispose();
```

## 注意事项

1. **顶点高度**：开启 `vertexHeights` 后需要用 `defineAttribute('height', ...)` 定义高度；未开启时数据中的 `height` 字段不生效，统一使用 `extrudeValue`。
2. **顶点颜色**：开启 `vertexColors` 后需要用 `defineAttribute('color', ...)` 定义颜色。
3. **纹理 UV**：设置 `mapSrc` 会自动开启 UV；直接替换 `polygon.material` 时需手动设置 `polygon.geometry.useUV = true`。
4. **边框开销**：每个开启边框的 Polygon 会额外创建一个线对象，大量多边形都开边框时注意性能。
5. **地球模式与平面模式**：`extrudeValue`、`zOffset`、顶点高度单位都是米。地球（ECEF）模式下沿椭球面法线方向拉伸，平面（EPSG:3857）模式下沿 Z 轴拉伸。
