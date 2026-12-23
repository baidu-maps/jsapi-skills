# LocalSearch 本地搜索与 AutoComplete 输入提示

`mapvthree.services.LocalSearch` 用于 POI 检索，可自动在地图上渲染结果标记和弹窗；`mapvthree.services.AutoComplete` 监听输入框并返回输入提示。总览见 [services.md](./services.md)。

> **前置条件：** 百度数据源需要 `mapvthree.BaiduMapConfig.ak`，未设置会报 `BaiduMapConfig.ak is not set`。项目里已设置就复用；没有设置时询问用户提供自己的 AK，不要猜测或借用其他服务的 key。LocalSearch 使用天地图数据源时需要 `mapvthree.TiandituConfig.tk`。

```javascript
import * as mapvthree from '@baidumap/mapv-three';
```

---

## 一、LocalSearch 本地搜索

### 构造参数

```javascript
new mapvthree.services.LocalSearch(options)
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `pageCapacity` | number | `10` | 每页结果数，范围 1-100，超出范围重置为 10 |
| `pageNum` | number | `0` | 起始页码，从 0 开始 |
| `apiSource` | string | 全局数据源 | `services.API_SOURCE_BAIDU` 或 `services.API_SOURCE_TIANDITU` |
| `renderOptions.engine` | Engine | - | 引擎实例。传入后可在地图上渲染结果；百度数据源还会用地图中心确定检索城市 |
| `renderOptions.autoViewport` | boolean | - | 渲染后是否调整视野以包含所有结果 |
| `renderOptions.enableRender` | boolean | `true` | 是否自动渲染 Marker + Popup，设为 `false` 只取数据 |

### 静态常量

| 常量 | 值 | 说明 |
|------|----|------|
| `LocalSearch.DEFAULT_PAGE_CAPACITY` | `10` | 默认每页结果数 |
| `LocalSearch.MIN_PAGE_CAPACITY` | `1` | 最小页容量 |
| `LocalSearch.MAX_PAGE_CAPACITY` | `100` | 最大页容量 |
| `LocalSearch.DEFAULT_RADIUS` | `2000` | 默认周边检索半径（米） |
| `LocalSearch.MAX_RADIUS` | `100000` | 最大检索半径（米） |
| `LocalSearch.DEFAULT_PAGE_NUM` | `0` | 默认页码 |

### 方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `search(keyword, opts?)` | Promise\<Object\> | 关键词搜索。`opts.pageCapacity` / `opts.pageNum` 可覆盖实例设置 |
| `searchInBounds(keyword, bounds, opts?)` | Promise\<Object\> | 矩形范围搜索。`keyword` 可为字符串或 1-10 个关键词数组；`bounds = {sw: [lng, lat], ne: [lng, lat]}`。仅百度 |
| `searchNearby(keyword, center, radius, opts?)` | Promise\<Object\> | 周边搜索。`center = [lng, lat]`，`radius` 单位米，默认 2000。仅百度 |
| `gotoPage(pageNum)` | void | 用上次关键词跳到指定页重新搜索，需先执行过一次搜索 |
| `setPageCapacity(cap)` / `getPageCapacity()` | - | 设置 / 获取每页容量 |
| `setPageNum(num)` / `getPageNum()` | - | 设置 / 获取页码，负数重置为 0 |
| `setPopupByIndex(index)` | void | 把弹窗移到第 index 个结果并显示（需开启渲染） |
| `getResult()` | Object \| null | 最近一次搜索结果 |
| `clearResult()` | void | 清除结果数据（不移除地图标记） |
| `clearMap()` | void | 移除地图上的结果标记和弹窗 |

每次搜索前会自动清除上一次的结果，开启渲染时也会重绘标记。

### 搜索结果结构

```javascript
{
    keyword: '餐厅',
    total: 100,             // 总结果数
    currentNumPois: 10,     // 当前页数量
    pageIndex: 0,
    numPages: 10,
    city: '北京市',
    province: '北京市',
    pois: [
        {
            title: 'XX餐厅',          // POI 名称
            uid: '...',
            point: Vector3,           // x=经度, y=纬度
            address: '北京市...',
            city: '北京市',
            province: '北京市',
            areaname: '海淀区',
            phoneNumber: '...',
            type: 0,
            tags: ['美食', ...],      // 百度，可能不存在
        },
    ],
}
```

结果对象还提供 `getCurrentNumPois()`。搜索失败时 resolve `undefined` 或 `null`，使用前先判空。

### 渲染行为

开启渲染（传入 `engine` 且 `enableRender !== false`）后：
- 前 10 个结果使用带编号的红色标记，其余使用默认标记。
- 第一个结果处显示 Popup（标题为 `title`，内容为 `address`）。
- 点击标记会调用 `setPopupByIndex(i)` 切换弹窗。

### 示例

```javascript
// 基本搜索 + 渲染
const localSearch = new mapvthree.services.LocalSearch({
    pageCapacity: 10,
    renderOptions: { engine, autoViewport: true },
});
const result = await localSearch.search('咖啡厅');
if (result) {
    localSearch.setPopupByIndex(2);   // 在第 3 个结果处显示弹窗
}

// 分页
localSearch.gotoPage(1);

// 仅取数据不渲染
const dataOnly = new mapvthree.services.LocalSearch({
    renderOptions: { engine, enableRender: false },
});
const banks = await dataOnly.search('银行');
banks?.pois.forEach(poi => console.log(poi.title, poi.address, poi.point.x, poi.point.y));

// 范围搜索
await localSearch.searchInBounds('餐厅', {
    sw: [116.274625, 39.961627],
    ne: [116.367474, 39.988609],
});

// 周边搜索，5 公里
await localSearch.searchNearby('加油站', [116.404, 39.915], 5000);

// 天地图数据源（只支持 search）
mapvthree.TiandituConfig.tk = 'YOUR_TIANDITU_TK';
const tdtSearch = new mapvthree.services.LocalSearch({
    apiSource: mapvthree.services.API_SOURCE_TIANDITU,
    renderOptions: { engine, autoViewport: false },
});
await tdtSearch.search('酒店');
```

---

## 二、AutoComplete 输入提示

仅支持百度数据源。AutoComplete 会轮询绑定输入框的值，值变化后经过防抖发起请求，结果通过事件返回。它不渲染下拉列表，建议列表需要业务自己绘制。

### 构造参数

```javascript
new mapvthree.services.AutoComplete(options)
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `input` | string \| HTMLElement | `null` | 输入框元素或其 ID |
| `types` | string[] \| string | `[]` | 类型过滤，支持 `'ALL'`、`'CITY'` |
| `location` | [lng, lat] | `null` | 用该坐标所在城市限定搜索 |
| `maxResults` | number | `10` | 最大结果数量 |
| `debounceTime` | number | `100` | 输入防抖时间（毫秒） |
| `apiSource` | string | `'baidu'` | 目前仅支持百度 |

> `onSearchComplete` / `onError` / `onNeedData` 出现在类型声明中，但 v1.8.0 实现不会调用，请使用下方事件。

### 方法

| 方法 | 返回值 | 说明 |
|------|--------|------|
| `search(keyword)` | AutoComplete | 手动触发搜索，可链式调用 |
| `setTypes(types)` | AutoComplete | 动态设置类型过滤 |
| `setPickValue(value)` | void | 设置选中值，避免该值再次触发搜索（如上下键选择时回填输入框） |
| `getResults()` | Object \| null | 当前结果 |
| `dispose()` | void | 停止轮询并释放资源 |
| `addEventListener` / `removeEventListener` | - | 事件监听 |

### 事件

| 事件 | 触发时机 | 事件对象 |
|------|----------|----------|
| `searchComplete` | 返回结果时 | `{ results, keyword, target }` |
| `error` | 请求出错时 | `{ message, target }` |
| `needData` | 需要加载数据时 | `{ keyword, target }` |

`results` 结构：

```javascript
{
    keyword: '北京',
    total: 5,
    pois: [
        {
            province: '北京市',
            city: '北京市',
            district: '海淀区',
            street: 'XX地点',        // 名称
            streetNumber: '',
            business: '',
            address: '北京市海淀区...',
            tag: '',
            location: Vector3,       // 可能为 null
        },
    ],
}
```

### 示例

```javascript
const autoComplete = new mapvthree.services.AutoComplete({
    input: document.getElementById('searchInput'),
    types: ['ALL'],
    debounceTime: 300,
});

autoComplete.addEventListener('searchComplete', (e) => {
    renderSuggestions(e.results?.pois || []);   // 自行渲染建议列表
});

autoComplete.addEventListener('error', (e) => {
    console.error('输入提示失败:', e.message);
});

// 用户选中某条建议后，用 LocalSearch 做详细搜索
function onSelect(poi) {
    autoComplete.setPickValue(poi.street);
    localSearch.search(poi.street);
}

// 组件卸载时
autoComplete.dispose();
```

React 中可在 `componentDidMount` / `useEffect` 里创建实例并把 `input` 设为 ref 对应的 DOM，卸载时调用 `dispose()`。

---

## 注意事项

1. **数据源**：LocalSearch 支持百度和天地图，天地图只实现了 `search`；`searchInBounds` / `searchNearby` 仅百度可用。AutoComplete 仅百度。
2. **异步**：LocalSearch 的三个搜索方法都返回 Promise，结果可能为空，先判空再用。
3. **城市范围**：百度 LocalSearch 用当前地图中心确定检索城市，没传 `engine` 时默认全国。
4. **字段名**：POI 名称字段是 `title`，区县字段是 `areaname`。
5. **防抖**：AutoComplete 默认防抖 100ms，实际使用建议 200-300ms；关键词过短时可在业务层跳过搜索。
6. **释放**：AutoComplete 用完调用 `dispose()`；LocalSearch 渲染的标记用 `clearMap()` 移除。
