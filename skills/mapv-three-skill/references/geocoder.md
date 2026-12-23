# Geocoder 地理编码

`mapvthree.services.Geocoder` 提供**地址转坐标**（地理编码）和**坐标转地址**（逆地理编码）。支持百度地图和天地图两种数据源，不依赖 engine 实例。总览见 [services.md](./services.md)。

> **前置条件：** 百度数据源需要 `mapvthree.BaiduMapConfig.ak`，未设置会报 `BaiduMapConfig.ak is not set`。项目里已设置就复用；没有设置时询问用户提供自己的 AK，不要猜测或借用其他服务的 key。天地图数据源需要 `mapvthree.TiandituConfig.tk`。

## 快速开始

```javascript
import * as mapvthree from '@baidumap/mapv-three';

mapvthree.BaiduMapConfig.ak = 'YOUR_BAIDU_AK';

const geocoder = new mapvthree.services.Geocoder();

// 地址转坐标
geocoder.getPoint('北京市海淀区上地十街10号', (point, detailInfo) => {
    console.log('坐标:', point.x, point.y);   // point 是 THREE.Vector3
    console.log('详情:', detailInfo);
});

// 坐标转地址
geocoder.getLocation([116.404, 39.915], (result) => {
    console.log('地址:', result.address);
    console.log('地址组成:', result.addressComponents);
});
```

## 构造参数

```javascript
new mapvthree.services.Geocoder(options?)
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `apiSource` | string | 全局数据源（默认 `'baidu'`） | `services.API_SOURCE_BAIDU` 或 `services.API_SOURCE_TIANDITU` |

## getPoint(address, callback, city?)

地址转坐标。

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `address` | string | 是 | 地址，不能为空或纯空白 |
| `callback` | Function | 是 | `callback(point, detailInfo)` |
| `city` | string | 否 | 限定城市，仅百度数据源生效；不传则全国检索 |

返回 `Promise`，resolve 值与回调的 `point` 相同。

**回调参数**

| 参数 | 类型 | 说明 |
|------|------|------|
| `point` | `THREE.Vector3 \| null` | `x` 为经度，`y` 为纬度；解析失败为 `null` |
| `detailInfo` | `Object \| null` | 详细信息；解析失败为 `null` |

**detailInfo 字段**

| 字段 | 百度 | 天地图 | 说明 |
|------|:----:|:------:|------|
| `address` | Yes | Yes | 地址 |
| `confidence` | Yes | Yes | 置信度 |
| `level` | Yes | Yes | 地址类型级别 |
| `city` | Yes | - | 所在城市 |
| `citycode` | Yes | - | 城市编码 |
| `precise` | Yes | - | 是否精确匹配 |

> 类型声明的注释把回调写成 `result.point` / `result.address`，实际实现传入的是两个参数 `(point, detailInfo)`，以实现为准。

```javascript
geocoder.getPoint('北京市朝阳区', (point, detailInfo) => {
    if (point) {
        console.log('经度:', point.x, '纬度:', point.y, '置信度:', detailInfo.confidence);
    } else {
        console.log('地址解析失败');
    }
}, '北京市');
```

## getLocation(point, callback, opts?)

坐标转地址。

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `point` | `[lng, lat]` / `[lng, lat, alt]` / `Vector2` / `Vector3` | 是 | 坐标点 |
| `callback` | Function | 是 | `callback(result)` |
| `opts.poiRadius` | number | 否 | 周边 POI 检索半径（米），默认 `100`，仅百度 |
| `opts.numPois` | number | 否 | 周边 POI 数量上限，默认 `10`，仅百度 |

返回 `Promise`，resolve 值与回调的 `result` 相同。坐标无效时回调收到 `null`。

**result 字段**

| 字段 | 类型 | 说明 |
|------|------|------|
| `address` | string | 完整地址 |
| `point` | `THREE.Vector3` | 坐标 |
| `addressComponents` | Object | 地址组成（百度：`province` / `city` / `district` / `street` / `streetNumber`；天地图为其原始 `addressComponent` 结构） |
| `surroundingPois` | Array | 周边 POI，仅百度 |
| `business` | string | 所在商圈，仅百度 |

**surroundingPois 元素（百度）**

| 字段 | 说明 |
|------|------|
| `title` | POI 名称 |
| `uid` | POI 唯一标识 |
| `point` | 坐标（Vector3） |
| `city` | 所在城市 |
| `address` | 地址 |
| `postcode` | 邮编，可能为 `null` |
| `phoneNumber` | 电话，可能为 `null` |
| `tags` | POI 类型标签数组 |

```javascript
geocoder.getLocation([116.404, 39.915], (result) => {
    if (result) {
        const c = result.addressComponents;
        console.log(result.address, c.province, c.city, c.district, c.street);
        console.log('商圈:', result.business, '周边:', result.surroundingPois);
    }
}, {
    poiRadius: 500,
    numPois: 20,
});
```

## 常见场景

### 地址转坐标并移动视角

```javascript
const geocoder = new mapvthree.services.Geocoder();

geocoder.getPoint('北京市海淀区上地十街10号', (point) => {
    if (point) {
        engine.map.lookAt([point.x, point.y], { range: 2000 });
    }
}, '北京市');
```

### 先编码再逆编码

```javascript
geocoder.getPoint('北京市海淀区上地十街10号', (point) => {
    if (!point) return;
    geocoder.getLocation(point, (result) => {
        console.log('逆地理编码结果:', result && result.address);
    });
});
```

### 使用天地图数据源

```javascript
mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';

const geocoder = new mapvthree.services.Geocoder({
    apiSource: mapvthree.services.API_SOURCE_TIANDITU,
});

geocoder.getPoint('北京市朝阳区', (point) => {
    if (point) {
        console.log('CGCS2000 坐标:', point.x, point.y);
    }
});
```

### Promise 风格

```javascript
async function geocodeAddress() {
    const point = await geocoder.getPoint('北京市海淀区', () => {});
    if (point) {
        const result = await geocoder.getLocation(point, () => {});
        console.log('地址:', result?.address);
    }
}
```

## 注意事项

1. **空地址**：`getPoint` 传入空字符串或纯空白时不发请求，也不触发回调，返回 `undefined`。
2. **坐标系**：百度数据源为 BD09，天地图为 CGCS2000（与 WGS84 误差很小），混用时需要转换（可用 [services.md](./services.md) 中的 `Convertor`）。
3. **回调与 Promise**：两种方式都可用，回调先于 Promise resolve 执行。用 Promise 时仍需传入回调参数（可传空函数）。
4. **周边 POI**：`opts.poiRadius` / `opts.numPois`、`surroundingPois`、`business` 都只在百度数据源下有效。
5. **全局切换**：`mapvthree.services.setApiSource()` 只影响之后创建的实例，单个实例用 `apiSource` 指定。
