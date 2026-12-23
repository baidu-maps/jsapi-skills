# DOMOverlay DOM 覆盖物

## 概述

DOMOverlay 将 HTML 元素与地理坐标绑定，支持拖拽和交互事件。是 [Marker](./marker.md) 和 [Popup](./popup.md) 的基类。需要把图片、Canvas 或视频贴在地面上时用 [GroundOverlay](./ground-overlay.md)。

锚点：DOMOverlay 和 Marker 以元素**中心**对齐坐标点，Popup 以元素**底部中心**对齐。设置 `offset` 时注意这一区别。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const overlay = engine.add(new mapvthree.DOMOverlay({
    dom: document.getElementById('popup'),
    point: [116.404, 39.915, 100],
    offset: [0, -50]
}));
```

### 动态创建

```javascript
const div = document.createElement('div');
div.innerHTML = '<div class="content">自定义内容</div>';

const overlay = engine.add(new mapvthree.DOMOverlay({
    dom: div,
    point: [116.404, 39.915, 0]
}));
```

### 使用 HTML 字符串

`dom` 传字符串时按 **HTML** 解析（不是元素 ID），内部用 `DOMParser` 生成节点并包一层 `mapv-dom-overlay-custom` 容器：

```javascript
const htmlOverlay = engine.add(new mapvthree.DOMOverlay({
    point: [116.404, 39.915],
    dom: `
        <div class="overlay-body">
            <div class="overlay-title">Hello World</div>
        </div>
    `,
}));
```

> HTML 字符串会直接插入页面，只传可信内容；包含用户输入时先转义。

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `dom` | HTMLElement\|string | - | 必填，DOM 元素或 HTML 字符串 |
| `point` | array | `[]` | 位置坐标 `[经度, 纬度, 高度]` |
| `offset` | array | `[0, 0]` | 屏幕偏移 `[x, y]`（像素） |
| `visible` | boolean | `true` | 是否可见（见下方注意） |
| `enableDragging` | boolean | `false` | 是否可拖拽 |
| `className` | string | - | 自定义 CSS 类名 |
| `stopPropagation` | boolean | `false` | 阻止事件传播到地图（属性，构造后设置；v1.8.0 中只在开启拖拽时的按下事件里生效） |

> v1.8.0 中构造参数 `visible: false` 不生效（添加到引擎时会被设为 `true`）。需要初始隐藏时，在 `engine.add()` 之后再设置 `overlay.visible = false`。

## 属性（getter/setter）

```javascript
overlay.dom = '<div>新内容</div>';   // 替换 DOM，支持元素或 HTML 字符串
overlay.point = [116.41, 39.92, 100];
overlay.point = new THREE.Vector3(116.41, 39.92, 100);  // 也支持 Vector2 / Vector3
overlay.offset = [10, -20];  // x正值向右, y正值向下
overlay.visible = true;
overlay.enableDragging = true;
overlay.stopPropagation = true;
overlay.className = 'my-overlay';
```

## 方法

### dispose()

释放资源，移除 DOM 元素和事件监听。`engine.remove(overlay)` 会自动调用 `dispose()`。

```javascript
engine.remove(overlay);
overlay.dispose();
```

> DOMOverlay 没有 `getBounds()` 方法。需要屏幕范围时直接读取 DOM：`overlay.dom.getBoundingClientRect()`。

## 事件

| 事件 | 参数 | 说明 |
|------|------|------|
| `dragstart` | `{type, target, point}` | 开始拖拽 |
| `dragmove` | `{type, target, point}` | 拖拽移动时触发 |
| `dragend` | `{type, target, point}` | 拖拽结束 |

拖拽事件只在 `enableDragging = true` 时派发。

> DOMOverlay 本身不提供 click 等事件，应直接在 DOM 元素上监听。

```javascript
// DOM 元素事件
overlay.dom.addEventListener('click', () => console.log('点击了覆盖物'));

// 拖拽事件
overlay.addEventListener('dragstart', (e) => console.log('开始:', e.point));
overlay.addEventListener('dragmove', (e) => console.log('拖拽到:', e.point));
overlay.addEventListener('dragend', (e) => console.log('结束:', e.point));
```

## 可拖拽覆盖物

```javascript
const draggableDiv = document.createElement('div');
draggableDiv.style.cssText = 'background: rgba(0,150,255,0.9); color: white; padding: 8px; cursor: move;';
draggableDiv.textContent = '拖拽我';

const overlay = engine.add(new mapvthree.DOMOverlay({
    dom: draggableDiv,
    point: [116.404, 39.915, 0],
    enableDragging: true
}));

overlay.addEventListener('dragmove', (e) => console.log('位置:', e.point));
```

拖拽时覆盖物保持原有高度，只更新经纬度。

## 自定义样式卡片

```javascript
const node = document.createElement('div');
node.style.cssText = `
    width: 200px; height: 100px; padding: 10px;
    background: rgba(100, 48, 44, 0.8);
    border-top: 4px solid rgba(162, 52, 50, 0.8);
    color: #fff; font-size: 12px;
`;
node.innerText = '您好，我是自定义DOM！';

const card = engine.add(new mapvthree.DOMOverlay({
    point: [116.44, 39.915],
    dom: node,
}));
```

## 跟随移动对象

```javascript
const label = document.createElement('div');
label.textContent = '车辆 A001';

const overlay = engine.add(new mapvthree.DOMOverlay({
    dom: label,
    point: [116.404, 39.915, 0]
}));

// 定时更新位置
setInterval(() => {
    overlay.point = [newLng, newLat, 0];
}, 1000);
```

## 注意事项

1. **滚轮转发**：覆盖物上的滚轮事件会转发给地图，鼠标在覆盖物上时仍可缩放地图。
2. **视野外隐藏**：覆盖物移出屏幕或位于相机背面时自动隐藏。
3. **数量**：每个覆盖物都是真实 DOM 节点，大量（>100）点位建议改用 Label、SimplePoint 或 ClusterPoint。
4. **事件绑定**：地图和三维对象的 `click`、`mousemove` 等事件见 [common/event-binding.md](./common/event-binding.md)。
