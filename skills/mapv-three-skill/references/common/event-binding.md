# 事件绑定通用模式

MapV Three 在 three.js `EventDispatcher` 的基础上提供统一的事件系统：引擎每帧进行鼠标拾取，把指针事件派发到 `engine.map`、可视化图层、模型、3DTiles 等 `Object3D` 上，回调参数中附带经纬度、投影坐标、命中的数据项等信息。所有事件都用 `addEventListener` / `removeEventListener` 绑定和解绑。

## 图层事件

```javascript
layer.addEventListener('click', (e) => {
    console.log('点击了要素', e.entity);
});

layer.addEventListener('mouseenter', (e) => {});
layer.addEventListener('mouseleave', (e) => {});
```

## 地图事件

```javascript
engine.map.addEventListener('click', (e) => {});
engine.map.addEventListener('dblclick', (e) => {});
```

`engine.map` 上的事件总会触发，无论是否命中物体；点在空白处时 `e.target` 为 `null`。

## 组件事件

部分组件使用 `addEventListener`：

```javascript
editor.addEventListener('created', () => {});
editor.addEventListener('update', () => {});
label.addEventListener('click', (e) => {});
```

## 事件源

除 `engine.map` 外，其他对象需要先 `engine.add(obj)` 加入场景才会收到拾取事件。

| 对象 | 支持的事件 | 说明 |
|------|-----------|------|
| `engine.map` | 地图事件（`mouseenter` / `mouseleave` 除外） | 总是触发 |
| 场景中的 `Object3D` / `Mesh` / `Group` | 全部地图事件 | 命中该物体或其子物体时触发，支持冒泡 |
| 可视化图层（`SimplePoint`、`Polyline`、`Polygon`、`Wall`、`Label` 等） | 全部地图事件 | `e.entity` 携带命中的数据项 |
| 3DTiles | 全部地图事件 | `e.entity` 携带要素信息（取决于 tileset 是否带 batchTable / metadata） |
| `Twin` | 全部地图事件 | `e.entity` 为命中的孪生对象 |
| `DOMOverlay` / `Marker` / `Popup` | `dragstart`、`dragmove`、`dragend`、`close` | 见下方覆盖物事件 |
| `DataSource` | 数据变更事件 | 与拾取无关，见 [datasource.md](../datasource.md) |
| `Editor` / `Measure` | 工具状态事件 | 见 [editor.md](../editor.md)、[measure.md](../measure.md) |

## 支持的事件类型

| 事件 | 说明 |
|------|------|
| click | 点击 |
| dblclick | 双击 |
| rightclick | 右键点击 |
| rightdblclick | 右键双击 |
| mouseenter | 鼠标进入（仅物体级） |
| mouseleave | 鼠标离开（仅物体级） |
| mousemove | 鼠标移动 |
| pointerdown | 指针按下 |
| pointerup | 指针抬起 |

触屏环境下，引擎会把 touch / pointer / mouse 事件归一化为上述事件名，业务代码不需要区分设备。

事件名直接使用字符串。`engine.event` 的类型 `EngineEvent` 不是包的顶层导出，不要写 `mapvthree.EngineEvent.EVENT_NAME_CLICK`。

## 回调参数

| 属性 | 类型 | 说明 |
|------|------|------|
| e.point | number[] \| null | 经纬度坐标 `[lng, lat, alt]`，由 `position` 反投影得到；未拾取到点时为 `null` |
| e.position | number[] \| null | 三维场景（投影）坐标 `[x, y, z]`，来自射线交点；未拾取到点时为 `null` |
| e.pixel | Array | 像素坐标 `[x, y]`，相对容器左上角 |
| e.event | Event | 原始浏览器事件 |
| e.originalEvent | object | 引擎内部封装的事件对象（含 `pixel`、`event`） |
| e.object | Object3D | 已废弃，等价于 `e.currentTarget`，访问时控制台会警告 |
| e.entity | Object \| null | 触发事件的具体实例。可视化图层上为 `{ index, value, ... }`；普通 Mesh 上为 `null` |
| e.target | Object3D \| null | 射线命中的最深层物体 |
| e.currentTarget | Object3D | 当前事件处理的物体（监听器所在对象） |
| e.intersection | Object \| null | 光线与物体的相交信息：`{ point, distance, face, object, uv, ... }` |
| e.stopPropagation() | Function | 阻止事件继续向父对象冒泡 |
| e.isPropagationStopped | boolean | 事件是否已被阻止冒泡（只读） |

`e.directObject` 同样已废弃，等价于 `e.target`。

`e.target` 与 `e.currentTarget` 的区别和 DOM 事件一致：加载组合模型（Group 下含多个子 Mesh）时，`target` 是被点中的子网格，`currentTarget` 是监听器所在的 Group。

指针指向天空（地球模式）或视口内没有可拾取物体时，`e.point` 和 `e.position` 都为 `null`，使用前必须判空。

## 事件冒泡

场景物体上的事件从最深层命中物体沿 `parent` 链向上冒泡，最后到达 `engine.map`。任意一层调用 `e.stopPropagation()` 可阻止继续冒泡。

```javascript
mesh.addEventListener('click', (e) => {
    engine.remove(mesh);
    e.stopPropagation();   // engine.map 上的 click 不会再触发
});

engine.map.addEventListener('click', (e) => {
    console.log('只有点空白才会进来');
});
```

## 数据项拾取

```javascript
const point = engine.add(new mapvthree.SimplePoint({ size: 30, vertexColors: true }));
point.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(geojson);

point.addEventListener('click', (e) => {
    if (!e.entity) return;
    console.log('数据索引:', e.entity.index);
    console.log('原始数据:', e.entity.value);
});

point.addEventListener('mouseenter', () => {
    document.body.style.cursor = 'pointer';
});
point.addEventListener('mouseleave', () => {
    document.body.style.cursor = '';
});
```

## 覆盖物事件（DOMOverlay / Marker / Popup）

覆盖物是 DOM 元素，事件由覆盖物自己派发，回调参数是简单对象 `{ type, target, point }`，不是上面的拾取回调参数。

| 对象 | 事件 | 触发时机 |
|------|------|---------|
| `DOMOverlay`（含 `Marker` / `Popup`） | `dragstart` / `dragmove` / `dragend` | 开启 `enableDragging` 后拖拽 |
| `Popup` | `close` | 点击关闭按钮 |

点击、悬停等交互直接在 `overlay.dom` 上用原生事件监听。设置 `overlay.stopPropagation = true` 可阻止覆盖物上的鼠标事件穿透到地图。

```javascript
const marker = engine.add(new mapvthree.Marker({
    point: [116.404, 39.915],
    enableDragging: true
}));

marker.addEventListener('dragend', (e) => {
    console.log('新坐标:', e.point);
});

marker.dom.addEventListener('click', (e) => {
    console.log('原生 click', e);
});
```

详见 [dom-overlay.md](../dom-overlay.md)、[marker.md](../marker.md)、[popup.md](../popup.md)。

## 常见场景

### 点击地图获取经纬度

```javascript
engine.map.addEventListener('click', (e) => {
    if (e.point) {
        console.log(`经度 ${e.point[0]}，纬度 ${e.point[1]}`);
    }
});
```

### 鼠标跟随 3D 物体

```javascript
const cursor = new THREE.Mesh(
    new THREE.BoxGeometry(10, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x00ff00 })
);
engine.add(cursor);

engine.map.addEventListener('mousemove', (e) => {
    if (e.position) {
        cursor.position.fromArray(e.position);
        engine.requestRender();
    }
});
```

### 悬停高亮

```javascript
mesh.addEventListener('mouseenter', () => {
    mesh.material.color.set(0xffaa00);
    engine.requestRender();
});
mesh.addEventListener('mouseleave', () => {
    mesh.material.color.set(0x00ff00);
    engine.requestRender();
});
```

### 右键菜单

```javascript
engine.map.addEventListener('rightclick', (e) => {
    showContextMenu(e.pixel[0], e.pixel[1], e.point);
});
```

### 多次点击轮流执行

`engine.event.createMultipleToggleEvent` 生成一个每次触发依次执行下一个回调的监听器：

```javascript
object.addEventListener('click', engine.event.createMultipleToggleEvent([
    () => console.log('第 1 次'),
    () => console.log('第 2 次'),
    () => console.log('第 3 次')
]));
```

## 注意事项

1. 引擎在每帧末尾统一拾取并派发事件，同一帧内多次 `mousemove` 只派发一次
2. `mouseenter` / `mouseleave` 只对场景物体生效，绑在 `engine.map` 上不会触发
3. `engine.event.bind()` / `unbind()` 已废弃，统一使用 `object.addEventListener` / `removeEventListener`
4. 未开启循环渲染（`enableAnimationLoop: false`）时，回调中修改物体属性后调用 `engine.requestRender()`
5. 如果原始浏览器事件已被 `preventDefault()`，引擎会跳过同一物体上尚未执行的监听器
6. 移动端长按、tap 等手势没有内置抽象，需要自己用 `pointerdown` / `pointerup` 计算
