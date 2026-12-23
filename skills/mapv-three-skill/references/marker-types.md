# 标记点类型

MapV Three 提供多种标记点类型，适应不同的可视化场景。

## 类型对比

| 类型 | 渲染方式 | 适用场景 |
|------|----------|----------|
| SimplePoint | WebGL 实例化 | 大量简单圆点 |
| Circle | WebGL 屏幕空间 | 范围标注 |
| Icon | WebGL 纹理贴片 | 图标标记、POI |
| DOMPoint | DOM 叠加 | 自定义 HTML 交互 |
| EffectModelPoint | WebGL 3D 模型 | 模型+动画标记 |
| Label | WebGL SDF 文本 | 批量文本/图标标签 |
| ClusterPoint | WebGL 聚合 | 大量同类点聚合 |

图标类组件的能力差异：

| 特性 | Label | Icon | Text |
|------|-------|------|------|
| 文字 | 支持（SDF） | 不支持 | 支持（Canvas） |
| 图标 | 支持 | 支持 | 不支持 |
| 图文组合 | 支持 | 不支持 | 不支持 |
| 贴地（flat） | 支持 | 支持 | 支持 |
| 跳动动画 | 不支持 | 支持 | 不支持 |
| 碰撞检测 | 支持 | 支持 | 支持 |
| 适用场景 | 大批量文本/图标标注 | 需要动画、贴地旋转的图标 | 简单纯文字标注 |

---

## Icon - 图标标记

WebGL 渲染的图标点组件，使用 Mesh 四边形绘制，支持自定义图片、固定像素大小、贴地、旋转、跳动动画等。

### 基础用法

```javascript
const icon = engine.add(new mapvthree.Icon({
    mapSrc: 'assets/icons/marker.png',
    width: 32,
    height: 32,
    keepSize: true,
    vertexIcons: true
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(pointData);
data.defineAttribute('icon', 'icon');
icon.dataSource = data;
```

### Icon 参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `mapSrc` | string | - | 图标图片 URL |
| `vertexIcons` | boolean | `false` | 数据中携带 icon URL |
| `vertexColors` | boolean | `false` | 数据中携带颜色 |
| `width` | number | `12` | 宽度（像素） |
| `height` | number | `12` | 高度（像素） |
| `offset` | array | `[0, 0]` | 偏移 `[x, y]`（像素） |
| `transparent` | boolean | `true` | 是否启用透明 |
| `opacity` | number | `1` | 透明度 |
| `keepSize` | boolean | `true` | 保持固定像素大小 |
| `flat` | boolean | `false` | 贴地显示（平面朝向，不控制三维表面贴合） |
| `color` | string | - | 图标颜色 |
| `rotateZ` | number | `0` | 旋转角度（弧度，0~2π），仅 flat 模式 |
| `vertexRotateZs` | boolean | `false` | 数据中携带旋转角度（`rotateZ` 字段），仅 flat 模式 |
| `animationJump` | boolean | `false` | 跳动动画 |
| `jumpHeight` | number | `20` | 跳动高度 |
| `jumpSpeed` | number | `1` | 跳动速度 |
| `fallback` | string | - | 图标加载失败时使用的备用图片 URL |
| `boxSize` | number | `100` | 多图标模式下雪碧图可容纳的最大图标数量 |
| `clampToGround` | boolean | `false` | 锚点贴合三维实体表面（如 3D Tiles、模型），保留自身朝向 |
| `groundTargets` | array | - | 贴合的接收对象；省略时自动发现，空数组表示不贴合任何对象 |
| `affectedByEnvironment` | boolean | `false` | 是否参与场景光照、大气与曝光处理 |

### 数据属性映射

```javascript
data.defineAttribute('icon', 'icon');       // 需 vertexIcons: true
data.defineAttribute('iconSize', 'size');   // [width, height]
data.defineAttribute('offset', 'offset');
data.defineAttribute('rotateZ', 'rotateZ'); // 需 flat: true 且 vertexRotateZs: true
```

### 示例：贴地图标（支持旋转）

```javascript
const icon = engine.add(new mapvthree.Icon({
    width: 100,
    height: 100,
    flat: true,
    mapSrc: 'assets/icons/arrow.png',
    rotateZ: Math.PI,        // 全局旋转角度
    vertexRotateZs: true,    // 每个点使用数据中的 rotateZ
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.4256, 39.9166, 0] },
    properties: { rotateZ: Math.PI / 2 },
}]);
data.defineAttribute('rotateZ');
icon.dataSource = data;
```

### 示例：多图标模式

每个数据点指定不同图标，组件内部自动合并为雪碧图：

```javascript
const icon = engine.add(new mapvthree.Icon({
    width: 40,
    height: 40,
    vertexIcons: true,
    vertexColors: true,
    offset: [0, -20],
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.4252, 39.9162, 21] },
    properties: {
        icon: 'assets/icons/marker.png',
        color: 'red',
    },
}]);
data.defineAttribute('icon').defineAttribute('color');
icon.dataSource = data;
```

### 示例：跳动动画

```javascript
const icon = engine.add(new mapvthree.Icon({
    width: 100,
    height: 100,
    mapSrc: 'assets/icons/marker.png',
    animationJump: true,
    jumpHeight: 30,
    jumpSpeed: 1,
}));
```

> 跳动动画需要在引擎初始化时设置 `rendering.enableAnimationLoop = true`。

### 属性修改

以下属性可在创建后直接赋值：`width`、`height`、`offset`、`mapSrc`、`transparent`、`opacity`、`flat`、`keepSize`、`color`、`vertexColors`、`animationJump`、`jumpHeight`、`jumpSpeed`、`fallback`、`padding`。

```javascript
icon.width = 48;
icon.height = 48;
icon.animationJump = false;
icon.mapSrc = 'assets/icons/marker-active.png';
```

### 事件交互

```javascript
icon.addEventListener('click', e => {
    console.log('点击了图标', e.entity.index, e.entity.value);
});
```

Icon 支持碰撞检测：`engine.rendering.collision.add(icon)`，见 [Engine - 碰撞检测](./engine.md#碰撞检测)。

---

## DOMPoint - DOM 元素点

在地图上叠加自定义 DOM 元素，通过 `renderItem` 回调函数自定义每个点的 HTML 内容。可结合事件绑定实现弹窗等功能。

### 基础用法

```javascript
const domPoint = engine.add(new mapvthree.DOMPoint({
    offset: [-50, -50]
}));

// 自定义渲染函数
domPoint.renderItem = (value) => {
    const node = document.createElement('div');
    node.className = 'custom-point';
    node.innerHTML = `
        <div class="title">${value.attributes.name}</div>
        <div class="content">${value.attributes.description}</div>
    `;
    return node;
};

domPoint.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { name: '位置1', description: '描述信息' }
}]);
```

### DOMPoint 参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `offset` | array | `[0, 0]` | 偏移 `[x, y]`（像素） |

### renderItem 回调

通过覆盖 `renderItem` 方法自定义 DOM 内容。参数为数据源中的数据项（`DataItem`），通过 `value.attributes` 读取 GeoJSON 的 `properties`，返回 HTMLElement。

> 应先设置 `renderItem`，再设置 `dataSource`，保证首次渲染就使用自定义节点。

### 属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `offset` | array | 节点偏移 `[x, y]`（像素） |
| `nodes` | array | 当前生成的 DOM 节点列表 |
| `container` | HTMLElement | 承载所有节点的容器元素 |

### 注意事项

1. DOMPoint 使用 DOM 渲染，每个数据点对应一个 DOM 节点。点数较多（上百个以上）时会有明显性能开销，大批量场景建议使用 Label 或 Icon。
2. `renderItem` 中把数据写入 `innerHTML` 时，如果数据来自用户输入，需要先转义，避免 XSS。

---

## EffectModelPoint - 模型特效点

加载 3D 模型作为点标记，支持旋转和跳跃动画。默认加载内置钻石模型。

> 动画效果需要设置 `rendering.enableAnimationLoop = true`。

### 基础用法

```javascript
const modelPoint = engine.add(new mapvthree.EffectModelPoint({
    normalize: true,
    rotateToZUp: true,
    keepSize: true,
    animationRotate: true,
    animationJump: true,
    animationJumpHeight: 100
}));

// 设置自定义模型（可选，默认使用内置钻石模型）
// modelPoint.model = gltfScene;
modelPoint.size = 30;

modelPoint.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(pointData);
```

### EffectModelPoint 参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `normalize` | boolean | `true` | 归一化模型大小 |
| `rotateToZUp` | boolean | `true` | 将模型调整至 Z 轴朝上 |
| `keepSize` | boolean | `true` | 保持固定大小 |
| `size` | number | `1` | 模型大小 |
| `size3` | array | `[1, 1, 1]` | 三维大小 `[x, y, z]` |
| `height` | number | `0` | 高度偏移 |
| `animationRotate` | boolean | `false` | 旋转动画 |
| `animationRotatePeriod` | number | `3000` | 旋转周期（毫秒） |
| `animationJump` | boolean | `false` | 跳跃动画 |
| `animationJumpPeriod` | number | `3000` | 跳跃周期（毫秒） |
| `animationJumpHeight` | number | `30` | 跳跃高度 |
| `vertexColors` | boolean | `false` | 数据中携带颜色 |
| `vertexSizes` | boolean | `false` | 数据中携带大小 |

### 属性

以下属性可在创建后直接赋值，修改会同步到所有模型实例：

| 属性 | 类型 | 说明 |
|------|------|------|
| `model` | Object3D | 绑定的 3D 模型（如 `gltf.scene`），不设置时使用内置钻石模型 |
| `size` | number | 统一缩放大小 |
| `size3` | array | 三轴独立缩放 `[x, y, z]`，需同时设置 `useSize3 = true` |
| `useSize3` | boolean | 是否用 `size3` 替代 `size` |
| `height` | number | 距地面的高度偏移 |
| `keepSize` | boolean | 是否保持固定屏幕大小 |
| `animationRotate` / `animationRotatePeriod` | boolean / number | 旋转动画开关 / 周期 |
| `animationJump` / `animationJumpPeriod` / `animationJumpHeight` | boolean / number / number | 跳跃动画开关 / 周期 / 高度 |

### 设置自定义模型

使用包内导出的 `gltfLoader` 实例加载（已预配置 DRACO、KTX2、Meshopt 等扩展）：

```javascript
mapvthree.gltfLoader.load('assets/models/marker.glb', gltf => {
    modelPoint.model = gltf.scene;
});

// 或使用 Promise 形式
const gltf = await mapvthree.gltfLoader.loadAsync('assets/models/marker.glb');
modelPoint.model = gltf.scene;
```

### 示例：数据驱动大小 + 事件交互

```javascript
const modelPoint = engine.add(new mapvthree.EffectModelPoint({
    keepSize: true,
    vertexSizes: true,
    animationRotate: true,
    animationRotatePeriod: 2000,
}));
modelPoint.size = 30;

const data = mapvthree.GeoJSONDataSource.fromGeoJSON(pointData);
data.defineAttribute('size', p => Math.random() * 10 + 10);
modelPoint.dataSource = data;

modelPoint.addEventListener('click', e => {
    console.log('点击了模型点', e.entity.index);
});
```

### 示例：作为聚合点的子组件

EffectModelPoint 可以通过 `ClusterPoint.addComponent` 作为聚合点的可视化组件，见 [ClusterPoint - 自定义聚合组件](./cluster.md#自定义聚合组件)。

### 注意事项

1. **模型异步加载**：自定义模型和内置钻石模型都是异步加载的，需要在加载回调中设置 `model`。内置模型从引擎静态资源目录加载，需保证资源可访问。
2. **添加顺序**：先 `engine.add()` 再设置 `model` 和 `dataSource`。
3. **`size` 与 `size3`**：默认用 `size` 统一缩放；三轴独立缩放需同时设置 `useSize3 = true` 和 `size3`。
4. **辉光效果**：配合 `engine.rendering.bloom.enabled = true` 可以让模型发光。
5. **资源释放**：`engine.remove(modelPoint)` 会自动释放几何体和材质。
