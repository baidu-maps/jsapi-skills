# CSVDataSource 使用指南

## 概述

CSVDataSource 是 Mapv-three 中处理 CSV 表格数据的专用类。继承自 JSONDataSource，自动解析 CSV 字符串为 JSON 对象数组，适用于从表格软件导出的地理数据。

## 核心特性

- 自动解析 CSV 格式数据（首行为表头，逗号分隔，跳过空行）
- 继承 JSONDataSource 的所有解析功能（`coordinatesKey` / `parseCoordinates` / `parseFeature`）
- 支持 WKT 格式：默认读取 `coordinates` 列的 WKT 字符串
- 所有字段解析后都是**字符串**，不做数字类型推断

## 静态方法

### fromCSVString()

从 CSV 字符串创建数据源。

```javascript
const data = mapvthree.CSVDataSource.fromCSVString(csvString, options);
```

**参数：**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `csvString` | string | - | CSV 格式字符串 |
| `options` | object | `{}` | 配置选项 |

**options 配置：**

| 选项 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `coordinatesKey` | string | `'coordinates'` | WKT 坐标列名 |
| `parseCoordinates` | Function | - | 坐标解析函数 `(row) => geometry 或 [lng, lat]` |
| `parseFeature` | Function | - | 特征解析函数 `(row) => DataItem`，必须返回 DataItem 实例 |
| `id` / `attributes` | - | - | 同 DataSource 构造参数 |

> CSV 解析参数是固定的：首行为表头、逗号分隔、跳过空行。不支持 `delimiter`、`header` 等选项，其他格式需要先自行转换，见下方「非逗号分隔 / 无表头 CSV」。

**返回值：** `CSVDataSource` 实例

### fromURL()

从 URL 加载 CSV 数据。

```javascript
const data = await mapvthree.CSVDataSource.fromURL('path/to/data.csv', options);
```

**参数：**

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `url` | string | - | CSV 文件 URL |
| `options` | object | `{}` | 配置选项（同 fromCSVString） |

**返回值：** `Promise<CSVDataSource>`

## 构造参数

继承自 JSONDataSource，选项同上。

```javascript
const customDS = new mapvthree.CSVDataSource({
    coordinatesKey: 'geometry', // WKT 列名为 geometry
});
customDS.setData(csvString);
```

## 基础用法

### 从 CSV 字符串创建

```javascript
const csvString = `lng,lat,name,value
116.39,39.9,北京,100
121.47,31.23,上海,90
113.26,23.13,广州,80`;

const data = mapvthree.CSVDataSource.fromCSVString(csvString, {
    parseCoordinates: (item) => ({
        type: 'Point',
        coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
    })
});
```

### 从 URL 加载

```javascript
const data = await mapvthree.CSVDataSource.fromURL('./data/cities.csv', {
    parseCoordinates: (item) => ({
        type: 'Point',
        coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
    })
});
```

### 使用 WKT 坐标列（默认）

```javascript
// coordinates 列为 WKT 字符串，含逗号时需用双引号包裹
const csvString = `name,value,coordinates
北京,100,"POINT(116.404 39.915)"
上海,90,"POINT(121.47 31.23)"
路线,80,"LINESTRING(116.39 39.9, 116.40 39.91)"`;

const data = mapvthree.CSVDataSource.fromCSVString(csvString);

// 字段都是字符串，映射时自行转换
data.defineAttribute('size', attrs => Number(attrs.value) * 0.2 + 10);
```

### 非逗号分隔 / 无表头 CSV

CSVDataSource 不支持自定义分隔符或无表头格式。可以先自己拆分成对象数组，再交给 JSONDataSource：

```javascript
// 分号分隔
const csvString = `lng;lat;name;value
116.39;39.9;北京;100
121.47;31.23;上海;90`;

const [header, ...lines] = csvString.trim().split('\n');
const keys = header.split(';');
const rows = lines.map(line => {
    const values = line.split(';');
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
});

const data = mapvthree.JSONDataSource.fromJSON(rows, {
    parseCoordinates: (item) => [parseFloat(item.lng), parseFloat(item.lat)]
});

// 无表头：自己指定列名
const noHeader = `116.39,39.9,北京,100
121.47,31.23,上海,90`;
const csvWithHeader = 'lng,lat,name,value\n' + noHeader;
const data2 = mapvthree.CSVDataSource.fromCSVString(csvWithHeader, {
    parseCoordinates: (item) => [parseFloat(item.lng), parseFloat(item.lat)]
});
```

> 上例的简单拆分不处理引号内的分隔符；字段可能包含分隔符时请使用专门的 CSV 解析库。

## 数据属性映射

```javascript
data.defineAttributes({
    color: (attrs) => {
        const value = attrs.value;
        if (value > 90) return [255, 0, 0];
        if (value > 80) return [255, 128, 0];
        return [0, 255, 0];
    },
    size: (attrs) => attrs.value / 10
});
```

## 实际应用示例

### 城市 POI 数据

```javascript
const csvData = `longitude,latitude,name,type,rating
116.39,39.9,天安门,景点,5
116.40,39.91,故宫,景点,5
116.41,39.92,王府井,商业,4
121.47,31.23,外滩,景点,5
121.48,31.24,南京路,商业,4`;

// parseFeature 优先于 parseCoordinates，二者同时设置时只需保留 parseFeature
const data = mapvthree.CSVDataSource.fromCSVString(csvData, {
    parseFeature: (item) => new mapvthree.DataItem({
        type: 'Feature',
        geometry: {
            type: 'Point',
            coordinates: [parseFloat(item.longitude), parseFloat(item.latitude)]
        },
        properties: {
            name: item.name,
            type: item.type,
            rating: parseFloat(item.rating)
        }
    })
});

data.defineAttributes({
    color: (attrs) => {
        return attrs.type === '景点' ? [255, 0, 0] : [0, 0, 255];
    },
    size: (attrs) => attrs.rating * 3
});

const points = engine.add(new mapvthree.SimplePoint({
    vertexColors: true,
    vertexSizes: true
}));
points.dataSource = data;
```

### 路径轨迹数据

```javascript
const csvData = `id,sequence,lng,lat,speed
vehicle1,1,116.39,39.9,60
vehicle1,2,116.40,39.91,55
vehicle1,3,116.41,39.92,50
vehicle2,1,121.47,31.23,70
vehicle2,2,121.48,31.24,65`;

const data = mapvthree.CSVDataSource.fromCSVString(csvData, {
    parseFeature: (item) => new mapvthree.DataItem({
        type: 'Feature',
        geometry: {
            type: 'Point',
            coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
        },
        properties: {
            id: item.id,
            sequence: parseInt(item.sequence),
            speed: parseFloat(item.speed)
        }
    })
});

data.defineAttributes({
    color: (attrs) => {
        return attrs.speed > 60 ? [255, 0, 0] :
               attrs.speed > 40 ? [255, 255, 0] :
               [0, 255, 0];
    }
});
```

### 区域边界数据

```javascript
const csvData = `areaId,coordinates,fillColor,density
zone1,"116.38,39.88;116.42,39.88;116.42,39.92;116.38,39.92;116.38,39.88","#ff0000",5000
zone2,"121.46,31.22;121.50,31.22;121.50,31.26;121.46,31.26;121.46,31.22","#00ff00",3000`;

const data = mapvthree.CSVDataSource.fromCSVString(csvData, {
    parseFeature: (item) => {
        const coords = item.coordinates.split(';').map(p => {
            const [lng, lat] = p.split(',');
            return [parseFloat(lng), parseFloat(lat)];
        });

        return new mapvthree.DataItem({
            type: 'Feature',
            geometry: {
                type: 'Polygon',
                coordinates: [coords]
            },
            properties: {
                id: item.areaId,
                fillColor: item.fillColor,
                density: parseFloat(item.density)
            }
        });
    }
});
```

### 多属性统计数据

```javascript
const csvData = `city,population,area,gdp,avgIncome
北京,21540000,16410,36102,75023
上海,24870000,6340,43214,79627
广州,18670000,7434,28231,68304
深圳,17560000,1997,32387,70847`;

// 需要另外提供城市坐标映射
const cityCoords = {
    '北京': [116.39, 39.9],
    '上海': [121.47, 31.23],
    '广州': [113.26, 23.13],
    '深圳': [114.05, 22.52]
};

const data = mapvthree.CSVDataSource.fromCSVString(csvData, {
    parseFeature: (item) => {
        return new mapvthree.DataItem({
            type: 'Feature',
            geometry: {
                type: 'Point',
                coordinates: cityCoords[item.city] || [0, 0]
            },
            properties: {
                city: item.city,
                population: parseInt(item.population),
                area: parseInt(item.area),
                gdp: parseInt(item.gdp),
                avgIncome: parseInt(item.avgIncome)
            }
        });
    }
});

data.defineAttributes({
    size: (attrs) => Math.sqrt(attrs.population) / 100,
    color: (attrs) => {
        const income = attrs.avgIncome;
        if (income > 75000) return [255, 0, 0];
        if (income > 70000) return [255, 128, 0];
        return [0, 255, 0];
    }
});
```

## 高级功能

### 动态 CSV 加载

```javascript
let data = await mapvthree.CSVDataSource.fromURL('./data/realtime.csv', {
    parseCoordinates: (item) => ({
        type: 'Point',
        coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
    })
});

const points = engine.add(new mapvthree.SimplePoint());
points.dataSource = data;

// 定时刷新：setData 传入 CSV 字符串，解析选项沿用当前实例
setInterval(async () => {
    const csvText = await fetch('./data/realtime.csv').then(r => r.text());
    data.setData(csvText);
}, 10000);
```

### 数据验证与过滤

```javascript
const csvData = `lng,lat,name,value
116.39,39.9,北京,100
invalid,39.91,无效位置,50
116.41,,无效纬度,30`;

const data = mapvthree.CSVDataSource.fromCSVString(csvData, {
    parseCoordinates: (item) => {
        const lng = parseFloat(item.lng);
        const lat = parseFloat(item.lat);

        // 验证坐标有效性
        if (isNaN(lng) || isNaN(lat)) {
            console.warn('无效坐标:', item);
            return null; // 生成无效数据项（isValid 为 false），不会被渲染
        }

        return {
            type: 'Point',
            coordinates: [lng, lat]
        };
    }
});

// 把无效数据项从数据源中剔除（需在数据源首次更新前设置，创建后同步调用即可）
data.setFilter((dataItem) => dataItem.isValid);
```

### 编码处理

```javascript
// 处理中文 CSV 文件
const data = await mapvthree.CSVDataSource.fromURL('./data/cities.csv', {
    // 从 URL 加载时会自动处理常见编码
    // 如果遇到乱码，可先使用 fetch 手动处理
    parseCoordinates: (item) => ({
        type: 'Point',
        coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
    })
});

// 或者手动处理编码
const response = await fetch('./data/cities.csv');
const csvText = await response.text();
const data = mapvthree.CSVDataSource.fromCSVString(csvText, {
    parseCoordinates: (item) => ({
        type: 'Point',
        coordinates: [parseFloat(item.lng), parseFloat(item.lat)]
    })
});
```

## 注意事项

1. **坐标格式**
   - 参考 [DataSource 坐标系统](../datasource.md#坐标系统) 了解坐标格式规范
   - 坐标必须转换为数字类型：`[parseFloat(lng), parseFloat(lat)]`

2. **坐标类型转换**
   - CSV 解析后所有字段都是字符串
   - 数字字段需要使用 `parseFloat()` 或 `parseInt()` 转换

3. **表头处理**
   - 第一行固定作为表头，用作字段名
   - 无表头数据需要先手动拼接表头行，见「非逗号分隔 / 无表头 CSV」

4. **分隔符**
   - 固定为逗号，不支持 `delimiter` 选项
   - 其他分隔符需先自行转换

5. **特殊字符**
   - 字段包含逗号时应使用引号包裹
   - 字段包含引号时应使用双引号转义

6. **性能优化**
   - 大 CSV 文件建议分批加载
   - 考虑在服务端预处理为 JSON

7. **编码问题**
   - 确保 CSV 文件使用 UTF-8 编码
   - GBK 编码可能导致中文乱码

8. **parseFeature 返回值**
   - 必须返回 `new mapvthree.DataItem(...)`，返回普通 Feature 对象会被当作无效数据

## 常见问题

**Q: 所有坐标都是 0？**
- 确保使用 `parseFloat()` 转换坐标
- 检查 CSV 中的分隔符是否正确

**Q: 中文显示乱码？**
- 确保 CSV 文件保存为 UTF-8 编码
- 使用文本编辑器转换编码后再加载

**Q: 如何处理 Excel 导出的 CSV？**

Excel 在部分地区设置下会导出分号分隔的 CSV。CSVDataSource 只支持逗号，请在 Excel 中另存为逗号分隔的 UTF-8 CSV，或按「非逗号分隔 / 无表头 CSV」先转换为对象数组再用 JSONDataSource。

**Q: 如何跳过无效数据行？**
```javascript
parseCoordinates: (item) => {
    const lng = parseFloat(item.lng);
    const lat = parseFloat(item.lat);
    if (isNaN(lng) || isNaN(lat)) {
        return null;  // 该行成为无效数据项，不渲染；配合 setFilter(item => item.isValid) 可从数据源中剔除
    }
    return { type: 'Point', coordinates: [lng, lat] };
}
```

**Q: 如何处理带引号的字段？**
- 标准 CSV 格式：字段含逗号时用双引号包裹
- 字段含双引号时用两个双引号转义：`"他说""你好"""`
