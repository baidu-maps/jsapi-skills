# Popup 弹出窗口

## 概述

Popup 是弹出窗口组件，继承自 [DOMOverlay](./dom-overlay.md)，自带标题、内容和关闭按钮。默认尺寸 250x130px，通过 CSS 自定义样式。锚点在弹窗**底部中心**（DOMOverlay / Marker 在中心）。

## 基础用法

```javascript
import * as mapvthree from '@baidumap/mapv-three';

const popup = engine.add(new mapvthree.Popup({
    point: [116.404, 39.915, 0],
    title: '信息标题',
    content: '<div>弹窗内容</div>',
    offset: [0, -20],  // 向上偏移 20 像素
}));

// 也可以添加后再设置
popup.title = '新标题';
popup.content = '<div>新内容</div>';
popup.visible = true;
```

## 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `point` | array | `[0, 0, 0]` | 位置坐标 `[经度, 纬度, 高度]` |
| `title` | string\|HTMLElement | `'title'` | 标题，字符串按 HTML 解析 |
| `content` | string\|HTMLElement | `'content'` | 内容，字符串按 HTML 解析 |
| `offset` | array | `[0, 0]` | 屏幕偏移 `[x, y]` |
| `visible` | boolean | `true` | 是否可见 |
| `className` | string | - | 自定义 CSS 类名 |
| `enableDragging` | boolean | `false` | 是否可拖拽 |
| `stopPropagation` | boolean | `false` | 阻止事件传播（属性，构造后设置） |

> 不传 `title` / `content` 时会显示占位文字 `title` / `content`，请在构造参数中传入或添加后立即设置。
>
> v1.8.0 中构造参数 `visible: false` 不生效，需要初始隐藏时在 `engine.add()` 之后设置 `popup.visible = false`。

## 属性（getter/setter）

### title

标题内容（支持 string 或 HTMLElement）。

```javascript
popup.title = '新标题';
popup.title = '<div style="color: red;">自定义标题</div>';
```

### content

弹窗内容（支持 string 或 HTMLElement）。

```javascript
popup.content = '<p>详细信息</p>';

// 带交互元素
const el = document.createElement('div');
el.innerHTML = '<button id="btn">确认</button>';
el.querySelector('#btn').addEventListener('click', () => popup.visible = false);
popup.content = el;
```

### 其他属性

```javascript
popup.point = [116.41, 39.92, 100];
popup.visible = true;
popup.offset = [0, -20];
popup.stopPropagation = true;
```

## 事件

| 事件 | 参数 | 说明 |
|------|------|------|
| `close` | `{type: 'close', target}` | 用户点击关闭按钮时触发，弹窗同时隐藏 |

开启 `enableDragging` 后同样派发 `dragstart` / `dragmove` / `dragend`，见 [dom-overlay.md](./dom-overlay.md)。

```javascript
popup.addEventListener('close', (e) => {
    console.log('弹窗已关闭');
});
```

> `popup.visible = false` 不会触发 `close` 事件。

## 点击标记显示弹窗

```javascript
const marker = engine.add(new mapvthree.Marker({
    point: [116.404, 39.915, 0],
    width: 32,
    height: 32
}));

const popup = engine.add(new mapvthree.Popup({
    point: [116.404, 39.915, 50],
    title: '地点信息',
    content: '<p>详细内容</p>',
}));
popup.visible = false;  // 构造参数 visible: false 不生效，添加后再隐藏

marker.dom.addEventListener('click', () => popup.visible = true);
```

## 阻止点击穿透

```javascript
popup.stopPropagation = true;  // 避免点击弹窗触发地图事件
```

> v1.8.0 实现中 `stopPropagation` 只在覆盖物的按下（pointerdown）处理里生效，而该处理只在 `enableDragging = true` 时绑定。如果没开拖拽又发现点击穿透到地图，可在 DOM 上自行拦截：
>
> ```javascript
> ['pointerdown', 'click'].forEach(type => popup.dom.addEventListener(type, e => e.stopPropagation()));
> ```

## CSS 自定义

```css
.custom-popup .frame {
    width: 300px !important;
    height: 200px !important;
    background: #f5f5f5 !important;
}

.custom-popup .title {
    background: #4a90e2;
    color: white;
    padding: 10px;
}

.custom-popup .content {
    padding: 12px;
    max-height: 150px;
    overflow-y: auto;
}
```

## 资源清理

```javascript
engine.remove(popup);
popup.dispose();
```
