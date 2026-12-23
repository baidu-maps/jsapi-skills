# Label 标签

批量标签组件，支持纯图标、纯文本、图标+文本三种模式。使用 SDF 文字渲染、图标雪碧图合并，支持淡入淡出和碰撞检测，适合大量标签的高性能渲染和整体管理（如整体显隐）。

## 如何选择

- **大部分场景使用 `Label`**：支持文本、图标、图文组合，功能最全，是首选组件，能覆盖 [Text](./text.md) 的全部功能。
- **纯图标且需要跳动动画、贴地旋转时使用 `Icon`**：见 [标记点类型 - Icon](./marker-types.md#icon---图标标记)。
- **纯文字标注也可用 `Text`**：基于 Canvas 绘制，Label 的 SDF 渲染效果更好，推荐优先用 Label。

## 类型

| 类型 | 值 | 说明 |
|------|-----|------|
| 纯图标 | `'icon'` | 仅显示图标 |
| 纯文本 | `'text'` | 仅显示文本 |
| 图标+文本 | `'icontext'` | 同时显示图标和文本 |

## 基础用法

### 纯文本标签

```javascript
const textLabel = engine.add(new mapvthree.Label({
    type: 'text',
    textSize: 16,
    textFillStyle: 'rgb(255, 8, 8)',
    textStrokeStyle: 'rgba(0, 0, 0, 1)',
    textStrokeWidth: 2,
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { text: '北京市' }
}]);
data.defineAttribute('text', 'text');
textLabel.dataSource = data;
```

### 纯图标标签

```javascript
const iconLabel = engine.add(new mapvthree.Label({
    type: 'icon',
    vertexIcons: true,
    iconWidth: 40,
    iconHeight: 40,
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { icon: 'path/icon.png' }
}]);
data.defineAttribute('icon', 'icon');
iconLabel.dataSource = data;
```

所有点使用同一张图标时，不开启 `vertexIcons`，直接传 `mapSrc`：

```javascript
const iconLabel = engine.add(new mapvthree.Label({
    type: 'icon',
    mapSrc: 'assets/icons/marker.png',
    iconWidth: 32,
    iconHeight: 32,
}));
```

### 图标+文本组合

```javascript
const comboLabel = engine.add(new mapvthree.Label({
    type: 'icontext',
    vertexIcons: true,
    textSize: 16,
    iconWidth: 40,
    iconHeight: 40,
    padding: [2, 2],
}));

const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: { icon: 'assets/icons/marker.png', text: '地点名称', textAnchor: 'left' }
}]);
data.defineAttributes({
    icon: 'icon',
    text: 'text',
    textAnchor: 'textAnchor',
});
comboLabel.dataSource = data;
```

## 构造参数

### 基础参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `type` | string | `'icon'` | `'icon'` / `'text'` / `'icontext'` |
| `flat` | boolean | `false` | 平面朝向（贴地平铺）。三维实体表面贴合由 `clampToGround` 控制 |
| `vertexIcons` | boolean | `false` | 数据中携带 icon URL |
| `opacity` | number | `1` | 透明度 |
| `transparent` | boolean | `true` | 是否启用透明混合 |
| `keepSize` | boolean | - | 保持固定屏幕大小 |
| `depthTest` | boolean | - | 深度测试 |
| `depthWrite` | boolean | - | 深度写入 |
| `clampToGround` | boolean | `false` | 锚点贴合三维实体表面（如 3D Tiles、模型），保留自身朝向 |
| `groundTargets` | array | - | 贴合的接收对象；省略时自动发现，空数组表示不贴合任何对象 |
| `affectedByEnvironment` | boolean | `false` | 是否参与场景光照、大气与曝光处理 |
| `jointLine` | boolean | `false` | 是否在标签与锚点之间绘制引线 |

### 文字样式参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `textSize` | number | `16` | 文字大小（像素） |
| `textFamily` | string | `'sans-serif'` | 字体 |
| `textWeight` | string | `'400'` | 字重 |
| `textFillStyle` | string/array | `[255,255,255,1]` | 文字颜色 |
| `textStrokeStyle` | string/array | `[0,0,0,1]` | 描边颜色 |
| `textStrokeWidth` | number | `0` | 描边宽度 |
| `textAnchor` | string | `'center'` | 锚点位置 |
| `textAlign` | string | `'center'` | 对齐方式（`'left'`/`'center'`/`'right'`） |
| `textOffset` | array | `[0, 0]` | 文字偏移（像素） |
| `maxWidth` | number | - | 最大宽度（触发换行） |

**textAnchor 可选值：** `'center'`、`'left'`、`'right'`、`'top'`、`'bottom'`、`'top-left'`、`'top-right'`、`'bottom-left'`、`'bottom-right'`

在 `'icontext'` 模式下，锚点决定图标相对文字的位置：`'left'` 表示图标在左、文字在右；`'right'` 表示图标在右、文字在左；`'top'` 表示图标在上、文字在下；`'bottom'` 表示图标在下、文字在上。

### 图标样式参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `iconWidth` | number | `40` | 图标宽度（`type: 'text'` 时自动为 0） |
| `iconHeight` | number | `40` | 图标高度（`type: 'text'` 时自动为 0） |
| `mapSrc` | string | - | 默认图标 URL（`vertexIcons: false` 时使用） |
| `useIconScale` | boolean | `false` | 使用图标原始宽高比（高度按宽度和图片比例计算） |

### 布局参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `padding` | array | `[2, 2]` | 图标与文字间距 `[x, y]` |
| `textPadding` | array | `[0, 2]` | 文字内边距 |
| `offset` | array | `[0, 0]` | 坐标偏移 |
| `pixelOffset` | array | `[0, 0]` | 整体屏幕偏移（CSS 像素），正 X 向右、正 Y 向上；仅 `flat: false` 时生效，不随 `keepSize` 缩放 |
| `positionOffset` | array | `[0, 0, 0]` | 三维坐标偏移 |
| `rotateZ` | number | `0` | 旋转角度（弧度） |

### 淡入淡出参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enableFade` | boolean | `false` | 启用淡入淡出（数据需包含 id） |
| `fadeDuration` | number | - | 动画时长（毫秒） |

## 数据级样式覆盖

每个数据项可携带独立样式属性，覆盖全局设置：

```javascript
const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: {
        text: '自定义样式',
        textSize: 20,
        textFillStyle: [255, 0, 0, 1],
        icon: 'assets/icon.png',
        iconSize: [50, 50],
        rotateZ: 0.78,
    }
}]);

data.defineAttributes({
    text: 'text',
    textSize: 'textSize',
    textFillStyle: 'textFillStyle',
    icon: 'icon',
    iconSize: 'iconSize',
    rotateZ: 'rotateZ',
});
```

支持的数据级属性：`text`、`textSize`、`textFillStyle`、`textStrokeStyle`、`textStrokeWidth`、`textAnchor`、`textOffset`、`textWeight`、`textFamily`、`icon`、`iconSize`、`iconOpacity`、`offset`、`rotateZ`、`maxWidth`

部分属性的补充说明：

| 数据属性 | 类型 | 说明 |
|----------|------|------|
| `icon` | string | 图标 URL，需 `vertexIcons: true` |
| `iconSize` | array | 图标尺寸 `[width, height]`，覆盖全局 `iconWidth` / `iconHeight` |
| `iconOpacity` | number | 图标透明度 |
| `iconUvs` | array | 自定义图标 UV 坐标（8 个值） |
| `offset` | array | 图标偏移 `[x, y]` |
| `textDrawOnIcon` | boolean | 文字绘制在图标上（地铁线名、道路名牌等场景） |
| `iconFixedWidth` | number | `textDrawOnIcon` 为 `true` 时图标左右预留宽度，默认 `4` |
| `tolerance` | number | 碰撞检测容差 |

### 多段文字

`text` 传入数组时，每个元素渲染为一段独立文字。`textSize`、`textFillStyle`、`textStrokeStyle`、`textStrokeWidth`、`textOffset`、`textWeight`、`textAnchor` 也可以传入等长数组，为每段文字指定样式：

```javascript
const data = mapvthree.GeoJSONDataSource.fromGeoJSON([{
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [116.404, 39.915] },
    properties: {
        text: ['当前车速', '62 km/h'],
        textSize: [12, 18],
        textFillStyle: ['#cccccc', '#ffffff'],
    }
}]);
data.defineAttributes({
    text: 'text',
    textSize: 'textSize',
    textFillStyle: 'textFillStyle',
});
```

### 回调映射

`defineAttribute` 的第二个参数可以是回调函数，参数为该条数据的 `properties`；属性名与字段名相同时可省略第二个参数：

```javascript
data.defineAttribute('icon');   // 等同于 data.defineAttribute('icon', 'icon')
data.defineAttribute('text', p => `速度: ${p.speed} km/h`);
data.defineAttribute('textFillStyle', p => p.speed > 60 ? 'red' : 'green');
```

## 属性修改

以下属性可在实例创建后直接赋值修改：

```javascript
label.mapSrc = 'assets/icons/marker-active.png';
label.opacity = 0.6;
label.flat = true;
label.keepSize = true;
label.pixelOffset = [0, 20];
label.positionOffset = [0, 0, 10];
label.depthTest = false;
label.enableFade = true;
```

可代理修改的属性：`mapSrc`、`transparent`、`depthTest`、`depthWrite`、`opacity`、`flat`、`keepSize`、`vertexColors`、`positionOffset`、`pixelOffset`、`enableFade`。

## 碰撞检测

```javascript
// 添加到碰撞检测系统
engine.rendering.collision.add(label, {
    margin: [5, 5]
}, 'poi-labels');

// 移除
engine.rendering.collision.remove(label);
```

碰撞检测的分组和选项说明见 [Engine - 碰撞检测](./engine.md#碰撞检测)。

## 事件交互

```javascript
label.addEventListener('click', (e) => {
    console.log('数据索引:', e.entity.index);
    console.log('原始数据:', e.entity.value);
});

label.addEventListener('mouseenter', e => {
    console.log('鼠标进入', e.entity.index);
});

label.addEventListener('mouseleave', e => {
    console.log('鼠标离开', e.entity.index);
});
```

## 注意事项

1. **淡入淡出需要 id**：`enableFade: true` 时，数据中必须为每条记录提供稳定的 `id`，否则无法跟踪同一标签的出现和消失。
2. **`flat` 与 `clampToGround` 的区别**：`flat` 只控制朝向（平铺在水平面上）；`clampToGround` 让锚点贴合 3D Tiles、模型等三维实体表面。
3. **`pixelOffset` 方向**：正 Y 向上，与 CSS 的 `top` 方向相反；`flat: true` 时不生效，此时用 `positionOffset` 调整位置。
4. **少量标签**：`Label` 面向批量数据管理。只有零星几个标签且需要逐个增删时，也可以用 [Marker](./marker.md) 等单体覆盖物。
