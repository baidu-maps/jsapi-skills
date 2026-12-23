# Wall 墙体

沿线路创建垂直墙面的组件，支持颜色、纹理和多种动画效果。适用于围栏、边界线、区域分隔等场景。

## 基础用法

```javascript
const wall = engine.add(new mapvthree.Wall({
    height: 200,
    color: '#00ffff',
    opacity: 0.8
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: {
        type: 'LineString',
        coordinates: [[116.404, 39.915], [116.405, 39.920], [116.406, 39.918]]
    }
}]);
wall.dataSource = data;
```

## 构造参数

### 基础参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `height` | number | `100` | 墙体高度（米） |
| `color` | string | `'#00ffff'` | 墙体颜色 |
| `emissive` | string/array | `[0,0,0]` | 自发光颜色 |
| `opacity` | number | `1` | 整体透明度 |
| `minOpacity` | number | `0` | 最低透明度（渐变效果） |
| `maxOpacity` | number | `1` | 最高透明度 |
| `transparent` | boolean | - | 启用透明度 |
| `depthWrite` | boolean | - | 深度写入 |
| `vertexColors` | boolean | `false` | 使用顶点颜色 |
| `vertexHeights` | boolean | `false` | 使用顶点高度 |

### 纹理参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `map` | string | - | 纹理贴图路径 |
| `mapScale` | number/array | `1` | 纹理缩放系数 |
| `sideUVUseHeight` | boolean | `false` | 墙面纵向 UV 是否按真实高度（米）计算，见下方说明 |

`sideUVUseHeight` 说明：

- `false`（默认）：纵向 UV 归一化到 0-1，墙高变化时贴图会被拉伸或压缩。
- `true`：纵向 UV 使用垂直距离（米），墙高变化时贴图比例不变。此时 `mapScale` 的 Y 分量表示「纹理每重复一次对应多少米」，例如 `mapScale: [1, 20]` 表示每 20 米重复一次。值过小（如 `0.05`）会让纹理重复次数过多，mipmap 后退化成一片均色。

### 动画参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enableAnimation` | boolean | `false` | 启用动画 |
| `animationSpeed` | number | `1` | 动画速度倍数 |
| `animationTailType` | number | `3` | 动画类型（见下表） |
| `animationTailRatio` | number | `0.2` | 比例拖尾长度比（type=1） |
| `animationTailLength` | number | `100` | 固定拖尾长度（type=2） |
| `animationIdle` | number | `1000` | 动画间隔（毫秒） |
| `animationRatio` | number | `0.5` | 条纹实线占比（type=4） |
| `animationBales` | number | `5` | 条纹组数（type=4） |

**animationTailType 可选值：**

| 值 | 说明 | 搭配参数 |
|---|------|----------|
| `1` | 按比例拖尾，沿墙长度方向流动 | `animationTailRatio` |
| `2` | 固定长度拖尾，沿墙长度方向流动 | `animationTailLength` |
| `3` | 垂直方向动画（从底部向顶部流动） | - |
| `4` | 条纹上升动画 | `animationRatio`、`animationBales` |

> 动画需要在引擎初始化时设置 `rendering.enableAnimationLoop = true`。

## 示例：动画围栏

```javascript
const fence = engine.add(new mapvthree.Wall({
    height: 150,
    color: '#00ffff',
    opacity: 0.8,
    transparent: true,
    depthWrite: false,
    enableAnimation: true,
    animationTailType: 3,
    animationSpeed: 1
}));
```

## 示例：垂直流光墙

```javascript
const wall = engine.add(new mapvthree.Wall({
    height: 50,
    color: '#ff0',
    transparent: true,
    enableAnimation: true,
    animationSpeed: 2.3,
    animationTailType: 3,    // 垂直方向动画
    minOpacity: 0.1,
}));
wall.dataSource = dataSource;
```

## 示例：条纹上升动画墙

```javascript
const wall = engine.add(new mapvthree.Wall({
    height: 100,
    color: '#ff0',
    transparent: true,
    enableAnimation: true,
    animationSpeed: 2,
    animationTailType: 4,    // 条纹上升
    animationRatio: 0.5,     // 每组中实线占比
    animationBales: 5,       // 条纹组数
}));
wall.dataSource = dataSource;
```

## 示例：沿墙流动的拖尾

```javascript
const wall = engine.add(new mapvthree.Wall({
    height: 80,
    color: '#00ffff',
    transparent: true,
    enableAnimation: true,
    animationTailType: 2,       // 固定长度拖尾
    animationTailLength: 200,
    animationIdle: 1000,
}));
wall.dataSource = dataSource;
```

## 示例：带纹理的围栏墙

```javascript
const wall = engine.add(new mapvthree.Wall({
    height: 50,
    color: '#ff0',
    transparent: true,
    map: 'assets/textures/fence.png',
    mapScale: [1, 10],
    sideUVUseHeight: true,   // 每 10 米重复一次纹理，墙高变化不拉伸
}));
wall.dataSource = dataSource;
```

## 数据属性映射

```javascript
data.defineAttribute('color', 'wallColor');   // 需 vertexColors: true
data.defineAttribute('height', 'wallHeight'); // 需 vertexHeights: true
```

## 属性修改

Wall 使用属性代理模式：

```javascript
wall.height = 300;
wall.color = '#ff0000';
wall.opacity = 0.6;
wall.enableAnimation = true;
wall.animationTailType = 4;
wall.map = 'assets/textures/fence.png';
```

可代理修改的属性：`height`、`color`、`vertexColors`、`emissive`、`map`、`mapScale`、`transparent`、`opacity`、`minOpacity`、`maxOpacity`、`enableAnimation`、`animationSpeed`、`animationTailType`、`animationTailRatio`、`animationTailLength`、`animationIdle`、`animationRatio`、`animationBales`。

## 事件交互

```javascript
wall.addEventListener('click', e => {
    console.log('点击了墙体', e);
});
```

## 注意事项

1. **修改 `height` 会重建几何体**：`height` 通过几何体代理实现，赋值后整面墙重新生成，频繁修改有性能开销；其他样式属性只更新材质。
2. **数据格式**：使用 `LineString` 类型的 GeoJSON，沿路径向上拉伸出墙面；需要闭合围栏时让首尾坐标相同。
3. **半透明墙**：`opacity` 小于 1 或使用 `minOpacity` 渐变时建议设置 `transparent: true`，与其他半透明物体叠加时可配合 `depthWrite: false`。
