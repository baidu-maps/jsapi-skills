# ClusterPoint 点聚合

基于 Supercluster 算法的点聚合组件，根据缩放级别自动合并临近点。适用于大量 POI 点的展示。

## 基础用法

```javascript
const cluster = engine.add(new mapvthree.ClusterPoint({
    cluster: {
        radius: 80,
        maxZoom: 18,
        minZoom: 5,
    },
    icon: {
        width: 40,
        height: 40,
        mapSrc: 'assets/icons/cluster.png',
    },
    label: {
        fontSize: 14,
        fillStyle: '#ffffff',
    }
}));

cluster.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON({
    type: 'FeatureCollection',
    features: [
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [116.404, 39.915] },
            properties: { name: '点位1' }
        }
    ]
});
```

## 构造参数

### 聚合配置（cluster）

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `radius` | number | `50` | 聚合半径（像素） |
| `maxZoom` | number | `18` | 最大聚合级别 |
| `minZoom` | number | `5` | 最小聚合级别 |

### 图标配置（icon）

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `width` | number | `30` | 宽度（像素） |
| `height` | number | `30` | 高度（像素） |
| `mapSrc` | string | - | 图标 URL |

> icon 配置会创建内置 Icon 子组件，更多参数见 Icon 组件。

### 标签配置（label）

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `fillStyle` | string | `'#ccc'` | 文字颜色 |
| `fontSize` | number | `16` | 字号 |
| `flat` | boolean | `false` | 贴地显示 |
| `width` | number | - | 标签宽度 |
| `height` | number | - | 标签高度 |
| `background` | string | - | 标签背景图片路径 |

> label 配置会创建内置 TwinLabel 子组件。

不传 `icon` 或 `label` 时不会创建对应的内置子组件，可以完全通过 `addComponent` 自定义。

```javascript
// 带背景图的数量标签
const cluster = engine.add(new mapvthree.ClusterPoint({
    cluster: { radius: 100, maxZoom: 18, minZoom: 5 },
    icon: { width: 30, height: 30, mapSrc: 'assets/icons/cluster.png' },
    label: {
        fontSize: 14,
        width: 90,
        height: 40,
        fillStyle: '#ffffff',
        background: 'assets/images/speed-panel.png',
    },
}));
```

## 主要属性

| 属性 | 类型 | 说明 |
|------|------|------|
| `dataSource` | GeoJSONDataSource | 设置源数据 |
| `clusterDataSource` | GeoJSONDataSource | 聚合后数据源（只读） |
| `clusterData` | Array | 当前聚合结果（只读） |
| `minUpdateInterval` | number | 更新间隔（默认 300ms，最小 16ms） |

## 方法

| 方法 | 说明 |
|------|------|
| `addComponent(object)` | 添加子组件（如 Icon、Label、Text、SimplePoint、EffectModelPoint），子组件自动使用 `clusterDataSource`，返回添加的对象 |
| `removeComponent(object)` | 移除已添加的子组件 |

`clusterDataSource` 内置了三个属性映射：`size`、`icon`，以及 `text`（聚合点为 `point_count`，单个点为 `'0'`）。需要其他显示内容时用 `defineAttribute` 覆盖。

地图缩放或平移后，聚合结果按 `minUpdateInterval` 节流重新计算。

## 聚合数据结构

聚合后的数据自动包含 `cluster`、`cluster_id`、`point_count` 属性：

```javascript
// 聚合点
{
    properties: {
        cluster: true,
        cluster_id: 1,
        point_count: 10,
        point_count_abbreviated: '10'
    }
}

// 非聚合点（保留原始 properties）
{
    properties: { name: '点位名称' }
}
```

## 自定义聚合组件

可通过 `addComponent` 添加自定义子组件替代内置 icon/label：

```javascript
const cluster = engine.add(new mapvthree.ClusterPoint({
    cluster: { radius: 100 }
}));

// 添加自定义 Icon 子组件
const icon = new mapvthree.Icon({ vertexIcons: true, width: 40, height: 40 });
cluster.addComponent(icon);

// 通过 clusterDataSource 设置属性映射
// 回调参数是该条聚合结果的 properties
cluster.clusterDataSource.defineAttribute('icon', (properties) => {
    if (properties.cluster) {
        return 'assets/icons/cluster.png';
    }
    return properties.icon || 'assets/icons/marker.png';
});

cluster.clusterDataSource.defineAttribute('text', (properties) => {
    return properties.cluster
        ? properties.point_count.toString()
        : properties.name || '';
});
```

### 使用 Label 显示数量

```javascript
const cluster = engine.add(new mapvthree.ClusterPoint({
    cluster: { radius: 80 }
}));

cluster.addComponent(new mapvthree.Label({
    type: 'icontext',
    vertexIcons: true,
    iconWidth: 36,
    iconHeight: 36,
    textSize: 14,
    textFillStyle: '#ffffff',
}));

cluster.clusterDataSource.defineAttribute('icon', p => p.cluster ? 'assets/icons/cluster.png' : 'assets/icons/marker.png');
cluster.clusterDataSource.defineAttribute('text', p => p.cluster ? String(p.point_count) : '');

cluster.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(geojsonData);
```

### 使用 3D 模型作为聚合点

```javascript
mapvthree.gltfLoader.load('assets/models/diamond.glb', gltf => {
    const modelPoint = cluster.addComponent(new mapvthree.EffectModelPoint({
        normalize: true,
        rotateToZUp: true,
        keepSize: false,
    }));
    modelPoint.model = gltf.scene;
    modelPoint.size = 50;
});
```

## 点击展开

事件参数中的 `e.entity.value` 是聚合结果对应的 `DataItem`，通过 `attributes` 读取属性、`coordinates` 读取坐标：

```javascript
cluster.addEventListener('click', (e) => {
    const item = e.entity.value;
    if (item.attributes.cluster) {
        engine.map.flyTo(item.coordinates, {
            range: 5000,
        });
    }
});
```

## 示例：设备状态聚合

```javascript
const deviceCluster = engine.add(new mapvthree.ClusterPoint({
    cluster: { radius: 100 }
}));

const icon = new mapvthree.Icon({ vertexIcons: true, width: 32, height: 32 });
deviceCluster.addComponent(icon);

deviceCluster.clusterDataSource.defineAttribute('icon', (properties) => {
    if (properties.cluster) return 'assets/icons/device_cluster.png';
    const icons = {
        online: 'device_online.png',
        offline: 'device_offline.png',
        alarm: 'device_alarm.png'
    };
    return `assets/icons/${icons[properties.status] || 'device_unknown.png'}`;
});

deviceCluster.dataSource = mapvthree.GeoJSONDataSource.fromGeoJSON(deviceGeoJSON);
```

## 注意事项

1. **`defineAttribute` 回调参数**：回调收到的是该条数据的 `properties` 对象（聚合点包含 `cluster`、`cluster_id`、`point_count`），不是完整的 GeoJSON Feature。
2. **子组件的数据源**：通过 `addComponent` 添加的子组件不要再单独设置 `dataSource`，它们会自动使用聚合后的数据。
3. **聚合范围**：缩放级别低于 `cluster.minZoom` 或高于 `cluster.maxZoom` 时不再生成新的聚合层级，高于 `maxZoom` 时显示原始点。
