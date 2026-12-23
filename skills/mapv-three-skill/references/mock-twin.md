# MockTwin 模拟车流

## 概述

MockTwin 是基于 Twin 的模拟车流生成器，通过线路数据自动生成沿路径行驶的车辆，支持车型/颜色概率配置、速度和间距动态调整。适用于快速搭建车流演示、压力测试和场景预览。

## 基础用法

```javascript
// 准备路线数据（地理坐标数组）
const routeCoordinates = [[116.404, 39.915], [116.405, 39.916], ...];

// 创建模拟车流
const mockTwin = engine.add(new mapvthree.MockTwin(
    {
        delay: 1000,
        modelConfig: mapvthree.Twin.SERVICE_TEMPLATE_MODEL,
    },
    routeCoordinates,
    {
        color: {
            'red': 0.1,
            'blue': 0.3,
            'yellow': 0.3,
            'pink': 0.2,
            '#333': 0.1,
        },
        modelType: {
            3: 0.4,   // 小汽车（SERVICE_TEMPLATE_MODEL 的 key 从 3 开始）
            4: 0.1,   // 小巴
            5: 0.2,   // 货车
            6: 0.2,   // 公交车
            18: 0.1,  // SUV
        },
    }
));

// 启动模拟
mockTwin.start({
    gap: 10,           // 车辆间距（米）
    speed: 80,         // 行驶速度（km/h）
    initialCount: 500, // 初始车辆数
});
```

## 构造参数

```javascript
new mapvthree.MockTwin(twinConfig, routeData, probabilityConfig)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `twinConfig` | object | Twin 的配置选项（参考 `twin.md` 构造参数），默认 `{}` |
| `routeData` | Array/GeoJSON.LineString | **必需**。路线坐标数组 `[[lng, lat], ...]`，或 GeoJSON LineString |
| `probabilityConfig` | object | 概率配置，包含 `color` 和 `modelType` 子对象，默认 `{}`（随机选择） |

**probabilityConfig 格式：**

```javascript
{
    color: {
        'red': 0.3,      // 颜色名称: 出现概率
        'blue': 0.5,
        '#333': 0.2,
    },
    modelType: {
        3: 0.2,          // 模型类型编号（须是 modelConfig 中的 key）: 出现概率
        5: 0.5,
        6: 0.3,
    },
}
```

> **说明**：颜色名称会通过 `Twin.REALISTIC_TEMPLATE_COLOR` 映射为实际颜色值；也可直接使用十六进制颜色值（如 `'#333'`）。概率值之和建议为 1。

## 方法

| 方法 | 说明 |
|------|------|
| `start(options)` | 启动模拟车流 |
| `clear()` | 清除所有模拟车辆并停止定时器 |
| `dispose()` | 释放所有资源（调用 clear + 释放内部 Twin） |

### start(options)

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `gap` | number | `10` | 路径上相邻车辆间距（米） |
| `speed` | number | `80` | 行驶速度（km/h） |
| `initialCount` | number | `0` | 启动时沿路径预先放置的车辆数，从起点开始按 `gap` 排开；为 0 时车辆从起点按 `gap / speed` 的时间间隔逐辆生成 |

> 不传 `gap` / `speed` 时沿用当前值（初始为 10 米、80 km/h），也就是上一次 `start()` 或属性赋值留下的值。

## 属性

```javascript
mockTwin.speed = 60;                           // 动态修改速度（km/h）
mockTwin.gap = 5;                              // 动态修改间距（米）
mockTwin.probabilityConfig.color.red = 0.5;    // 修改颜色概率
mockTwin.probabilityConfig.modelType[3] = 0.6; // 修改车型概率

// 读取当前值
console.log(mockTwin.speed);                   // 60
console.log(mockTwin.gap);                     // 5
console.log(mockTwin.data);                    // 当前路线数据
```

> **注意**：`data` 属性的 setter 当前仅存储值，**不会重新初始化路线**。如需更换路线，应销毁当前实例并创建新的 MockTwin。

### visibleCallback

通过覆写 `visibleCallback` 方法控制模拟车流的显隐：

```javascript
mockTwin.visibleCallback = () => {
    return engine.map.getZoom() > 18;
};
```

> `visibleCallback` 每帧渲染前调用一次，返回值赋给内部 Twin 的 `visible`。默认实现返回内部 Twin 当前的 `visible`（即保持不变）。也可以直接设置 `mockTwin.visible = false` 隐藏整个模拟车流。

## 完整示例

```javascript
const engine = new mapvthree.Engine(document.getElementById('map_container'), {
    rendering: { enableAnimationLoop: true },
});
engine.map.setCenter([116.404, 39.915]);
engine.map.setZoom(19.5);

// 加载路线数据
const response = await fetch('data/json/routes.json');
const routeData = await response.json();
const coordinates = routeData.map(v => engine.map.unprojectArrayCoordinate(v));

// 可视化路线（可选）
const line = engine.add(new mapvthree.Polyline({ color: '#00ffff', lineWidth: 4 }));
line.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON([
    { geometry: { type: 'LineString', coordinates } },
]);

// 创建模拟车流
const mockTwin = engine.add(new mapvthree.MockTwin(
    {
        delay: 1000,
        modelConfig: mapvthree.Twin.SERVICE_TEMPLATE_MODEL,
    },
    coordinates,
    {
        color: { 'red': 0.1, 'blue': 0.3, 'yellow': 0.3, 'pink': 0.2, '#333': 0.1 },
        modelType: { 3: 0.4, 4: 0.1, 5: 0.2, 6: 0.2, 18: 0.1 },
    }
));

// 根据缩放级别自动显隐
mockTwin.visibleCallback = () => engine.map.getZoom() > 18;

// 启动
mockTwin.start({ gap: 10, speed: 80, initialCount: 500 });

// 动态调整
mockTwin.speed = 120;
mockTwin.gap = 5;

// 清除后重新生成
mockTwin.clear();
mockTwin.start({ gap: 5, speed: 60, initialCount: 1000 });
```

## 注意事项

- MockTwin 必须通过 `engine.add()` 添加到场景，内部依赖 `afterAddToEngine` 进行初始化。
- 未提供 `probabilityConfig` 时，颜色从 `Twin.REALISTIC_TEMPLATE_COLOR` 中随机选取，车型从 `modelConfig` 的 key 中随机选取。
- 概率值之和建议为 1；若不等于 1，部分随机值可能无法命中任何选项。
- `probabilityConfig.modelType` 中的类型编号必须是 `modelConfig` 里存在的 key，否则这部分车辆不会渲染。例如 `Twin.SERVICE_TEMPLATE_MODEL` 的 key 为 3-15、17-27，写 1、2 的车辆不会显示。
- MockTwin 内部使用 Twin 渲染，引擎同样需要开启 `rendering.enableAnimationLoop: true`。
- `color` 的 key 可以是 `REALISTIC_TEMPLATE_COLOR` 中的颜色名（如 `red`、`blue`），也可以直接写 CSS 色值（如 `'#333'`）。
- `clear()` 后可再次调用 `start()` 重启模拟；`dispose()` 后不应再使用该实例。

## 资源清理

```javascript
mockTwin.clear();   // 清除车辆、停止定时器（可再次 start）
mockTwin.dispose(); // 释放所有资源（不可再使用）
engine.remove(mockTwin);
```

> 务必调用 `clear()` 或 `dispose()` 以停止内部定时器，避免内存泄漏。
