# 可视化场景配方

## 何时读取

用 BMapVisual 做大屏或可视化页面、需求接近下面某个场景时读取，以配方为基础修改。函数和参数见 [可视化工具包](visual-toolkit.md)，配方里 `style` 的写法见 [个性化地图](custom-map-style.md)。每个配方都是完整页面的 `<script>` 部分，外层结构与 `assets/visual-template.html` 相同。

## 城市运行大屏

上海城市级，科技蓝。发光点表示在线设备，光柱表示重点场所（点击出详情），涟漪表示告警，流光线加移动光点表示主干道车流；面板含趋势折线、排行榜和事件流，最后镜头环绕。

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: C.上海, zoom: 12.3, tilt: 58, heading: -15, accent: '#00e5ff',
    // 底图：深蓝底，道路只比陆地亮一档，隐藏兴趣点和公共交通，地名用蓝灰色
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0B1B2B', water: '#061320', green: '#0E2334', landuse: '#0E2132'},
        road: {color: '#15304A'}, building: {color: '#12293D'},
        label: {textColor: '#6F9BC4'}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#061320'}
    }
});

var pts = K.randomPoints(C.上海, 4000, 0.3);
K.glowPoints(map, pts, {size: 7, color: ['#00e5ff', '#3dffb5']});
var sites = pts.slice(0, 50).map(function (p, i) {
    return {lnglat: p, name: '重点场所 ' + (i + 1), 人流: Math.round(p[2] * 9000), 负责人: '值班组 ' + (i % 6 + 1)};
});
K.beams(map, sites, {height: [800, 3500], color: ['#00e5ff', '#ffd400'], popup: true,
    tooltip: function (d) { return d.name; }});
K.ripple(map, pts.slice(50, 58), {color: '#ff5a1f', size: 70});

// 两条主干道车流
var roads = [
    [[121.36, 31.20], [121.41, 31.215], [121.45, 31.225], [121.48, 31.232], [121.52, 31.238], [121.56, 31.24]],
    [[121.47, 31.15], [121.472, 31.19], [121.476, 31.23], [121.47, 31.27], [121.465, 31.31]]
];
K.flowLine(map, roads, {color: ['#ff004c', '#ffd400', '#00e5ff'], gradient: true, width: 9, speed: 120});
K.movers(map, roads, {color: '#ffffff', count: 6, speed: 900, size: 6});

K.radar(map, [121.50, 31.24], {radius: 2500});

var p = K.panel({
    title: '上海城市运行一张图', subtitle: 'SHANGHAI CITY OPERATION · 模拟数据',
    left: [
        {label: '在线设备', value: 4000, unit: '台', trend: 2.4},
        {type: 'line', label: '近 12 小时人流', data: [32, 28, 35, 52, 74, 88, 81, 76, 83, 95, 90, 86], labels: ['00', '06', '12', '18'], unit: '万人'},
        {type: 'rank', label: '重点场所人流排行', unit: '人', items: sites.map(function (d) { return {name: d.name, value: d.人流}; })}
    ],
    right: [
        {type: 'ring', label: '道路通畅率', value: 92.4},
        {type: 'list', label: '实时告警', items: [
            {time: '10:21', text: '人民广场客流超阈值', level: 'warn'},
            {time: '10:05', text: '延安高架拥堵', level: 'danger'},
            {time: '09:48', text: '南京东路信号灯恢复'}
        ]}
    ]
});
setInterval(function () {
    var t = new Date();
    p.update('right', 1, {time: t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2), text: '设备巡检完成', level: 'info'});
}, 8000);
K.tour(map, 'orbit', {duration: 40000});
```

## 全国业务网络

全国级，赛博紫。北京、上海双枢纽飞线辐射全国，城市光柱按业务量变高，城市名用文字图层标注。

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: [112, 32.5], zoom: 6, tilt: 50, accent: '#ff3df2',
    // 底图：深紫底；城市名用 K.labels 自己标，所以隐藏底图全部文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#140A2A', water: '#08041A', green: '#1A0D33', landuse: '#1C0E38'},
        road: {color: '#33196B'},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#0E061E'}
    }
});

var names = Object.keys(C);
var pairs = [];
names.forEach(function (n) {
    if (n !== '北京') pairs.push([C.北京, C[n]]);
    if (n !== '上海' && Math.random() < 0.4) pairs.push([C.上海, C[n]]);
});
K.flyLines(map, pairs, {color: 'rgba(255, 196, 70, 0.95)', width: 3});

// 光柱高度 = 业务量（演示用随机数）
K.beams(map, names.map(function (n) {
    return [C[n][0], C[n][1], 150000 + Math.random() * 450000];
}), {color: ['#ff3df2', '#00e5ff'], width: 5});
K.ripple(map, [C.北京, C.上海], {color: '#ffd400', size: 90});
K.labels(map, names.map(function (n) { return {lnglat: C[n], text: n}; }), {fontSize: 13, offset: [0, 14]});

K.panel({
    title: '全国业务网络', subtitle: 'NATIONWIDE NETWORK',
    left: [{label: '覆盖城市', value: names.length, unit: '座'}, {label: '日均线路', value: pairs.length * 128, unit: '条'}],
    right: [{label: '准时率', value: 99.2, unit: '%'}]
});
```

## 园区安防

园区级，极光绿。电子围栏圈出园区，雷达扫描中心区，发光点是摄像头，涟漪是告警。

```js
var K = BMapVisual;
var CENTER = [116.3076, 40.0569];   // 百度科技园附近
var map = K.createMap('map', {
    center: CENTER, zoom: 16, tilt: 62, heading: 20, accent: '#3dffb5',
    // 底图：墨绿底，保留路名方便对照位置，隐藏兴趣点和公共交通
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#06201F', water: '#021314', green: '#08292A', landuse: '#0A2627'},
        road: {color: '#11403F'}, building: {color: '#0E3434'},
        label: {textColor: '#6FD1BF'}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#031214'}
    }
});

var ring = [[116.3020, 40.0535], [116.3135, 40.0535], [116.3140, 40.0600], [116.3075, 40.0612], [116.3018, 40.0598]];
K.wall(map, ring, {height: 160, color: '#3dffb5'});
K.radar(map, CENTER, {radius: 450, color: '#3dffb5', speed: 1.2});

var cams = K.randomPoints(CENTER, 120, 0.011);
K.glowPoints(map, cams, {size: 10, color: '#00e5ff'});
K.ripple(map, [[116.3045, 40.0552], [116.3110, 40.0590]], {color: '#ffb547', size: 80});
K.flowLine(map, ring.concat([ring[0]]), {style: 'arrow', color: '#3dffb5', width: 8, speed: 40});

K.panel({
    title: '智慧园区安防态势', subtitle: 'SMART PARK SECURITY',
    left: [{label: '在线摄像头', value: 120, unit: '路'}, {label: '今日告警', value: 2, unit: '起'}],
    right: [{label: '巡检完成率', value: 96.5, unit: '%'}]
});
K.tour(map, 'orbit', {duration: 36000});
```

## 同城配送路线

城市级，夜景金。仓库光柱、配送路线流动箭头、收货点涟漪，镜头从全城飞入仓库。

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: C.深圳, zoom: 11.5, tilt: 55, accent: '#ffb547',
    // 底图：近黑底，突出金色的仓库和路线，隐藏兴趣点和公共交通
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0A0A10', water: '#030306', green: '#0D0D14', landuse: '#101018'},
        road: {color: '#1C1C28'}, building: {color: '#16161F'},
        label: {textColor: '#8A8AA0'}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#040408'}
    }
});

var hubs = [[114.03, 22.62], [113.93, 22.54], [114.12, 22.56]];
K.beams(map, hubs, {height: 4000, width: 8, color: '#ffb547', base: 0.7});
K.spread(map, hubs, {radius: 3500, color: '#ffb547'});

var routes = [];
var drops = [];
hubs.forEach(function (h) {
    for (var i = 0; i < 4; i++) {
        // 每条路线朝一个方向走，沿途小幅转弯，像沿街道行驶
        var dir = (i / 4 + Math.random() * 0.2) * Math.PI * 2;
        var path = [h];
        var p = h;
        for (var k = 0; k < 5; k++) {
            dir += (Math.random() - 0.5) * 0.9;
            p = [p[0] + Math.cos(dir) * 0.012, p[1] + Math.sin(dir) * 0.01];
            path.push(p);
        }
        routes.push(path);
        drops.push(p);
    }
});
K.flowLine(map, routes, {style: 'arrow', color: ['#ffd98a', '#00e5ff'], width: 7, speed: 60});
K.ripple(map, drops, {color: '#00e5ff', size: 46});

K.panel({
    title: '同城即时配送', subtitle: 'SAME-CITY DELIVERY',
    left: [{label: '在途订单', value: 3268, unit: '单'}, {label: '骑手在线', value: 812, unit: '人'}],
    right: [{label: '平均时效', value: 28.6, unit: '分钟'}]
});
K.tour(map, [
    {center: C.深圳, zoom: 10.5, tilt: 30, heading: 0},
    {center: hubs[0], zoom: 13, tilt: 62, heading: 40}
], {duration: 8000, loop: false});
```

## 门店热力分析

城市级，科技蓝。客流热力 + 各区门店销售 3D 柱 + 区名标注，适合选址与经营分析汇报。

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: [116.40, 39.93], zoom: 11.2, tilt: 50, accent: '#00e5ff',
    // 底图：深蓝底；区名用 K.labels 自己标，所以隐藏底图全部文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0B1B2B', water: '#061320', green: '#0E2334', landuse: '#0E2132'},
        road: {color: '#15304A'}, building: {color: '#12293D'},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#061320'}
    }
});

K.heat(map, K.randomPoints(C.北京, 6000, 0.35), {radius: 22});

var districts = [
    {name: '朝阳', lnglat: [116.486, 39.948], value: 286},
    {name: '海淀', lnglat: [116.31, 39.99], value: 245},
    {name: '东城', lnglat: [116.418, 39.917], value: 132},
    {name: '西城', lnglat: [116.366, 39.912], value: 158},
    {name: '丰台', lnglat: [116.287, 39.858], value: 121},
    {name: '石景山', lnglat: [116.223, 39.906], value: 64}
];
K.bars(map, districts, {size: 900, maxHeight: 16000, color: '#00e5ff', edgeCount: 30, popup: true});
K.labels(map, districts.map(function (d) {
    return {lnglat: d.lnglat, text: d.name + ' ' + d.value + '店'};
}), {fontSize: 15, offset: [0, 18]});

K.panel({
    title: '北京门店经营分析', subtitle: 'STORE INSIGHT',
    left: [{label: '门店总数', value: 1006, unit: '家'}, {label: '今日客流', value: 186420, unit: '人次'}],
    right: [{label: '同比增长', value: 12.8, unit: '%', trend: 12.8},
        {type: 'rank', label: '各区门店', unit: '家', items: districts}]
});
```

## 台风气象监测

东南沿海，科技蓝，参考气象台台风网的表达方式。热力图沿对数螺旋画出云带，四层涡旋粒子叠出由暗到亮的旋转感，深色圆面加发光墙做台风眼，7 / 10 / 12 级风圈按四象限不对称半径画出，历史路径按强度等级着色，琥珀色预报锥表示预报误差，沿海城市按所在风圈标色并用 3D 柱表示累计降雨，镜头从全程路径飞到台风眼再到沿海。

要点（自己改写台风场景时也照此做）：

- 只用 `windFlow` 粒子画不出云的质感，看起来是斑点。云带用 `heat` 沿 3 条对数螺旋撒点（`unit: 'm'`，蓝到白的 `gradient`），粒子叠在上面表现旋转。
- 涡旋只用一层会是单色圆盘、外缘有硬边。按半径从大到小叠 3~4 层，外层暗蓝、粒子多，内层亮白、粒子少；`windFlow` 是加法混合，粒子总数控制在 4000 以内，否则中心会糊成一片白。
- 城市集中在台风眼附近时，`labels` 只给重点城市，全部标注会互相压盖。
- 风圈用 `lines` 画贴地轮廓、`wall` 做近景立体感，两者都要；只用 `spread` 表达不出风圈等级。
- 路径按强度着色（`trail` 的 `values` + `colors`），预报部分用虚线 + 预报锥区分实况和预报。
- 不要用全屏 `weather` 降雨，它不随地图移动，会盖住风圈和路径；降雨量用 `bars` 落在城市上。
- 不要把变量命名为 `history`、`location`、`name` 等浏览器全局名，赋值会失败或报错。

```js
var K = BMapVisual;

// ---------- 数据（模拟） ----------
// 强度等级（GB/T 19201）：[最低风速 m/s, 名称, 颜色]
var GRADES = [
    [10.8, '热带低压', '#4ade80'], [17.2, '热带风暴', '#38bdf8'], [24.5, '强热带风暴', '#facc15'],
    [32.7, '台风', '#fb923c'], [41.5, '强台风', '#f472b6'], [51.0, '超强台风', '#ff3d6e']
];
function gradeOf(wind) {
    var g = GRADES[0];
    GRADES.forEach(function (item) { if (wind >= item[0]) { g = item; } });
    return g;
}
// 历史路径：每 12 小时一个点，最后一个点是当前台风中心
var past = [
    [134.2, 14.6, '11-06 08时', 15, 1000], [132.6, 16.0, '11-06 20时', 18, 995],
    [131.0, 17.6, '11-07 08时', 23, 985], [129.4, 19.3, '11-07 20时', 30, 970],
    [127.9, 21.0, '11-08 08时', 38, 955], [126.5, 22.7, '11-08 20时', 47, 940],
    [125.2, 24.3, '11-09 08时', 55, 925], [123.9, 25.8, '11-09 20时', 58, 918],
    [122.7, 27.1, '11-10 08时', 55, 922], [122.0, 27.85, '11-10 14时', 52, 928]
].map(function (d) {
    return {lnglat: [d[0], d[1]], name: d[2], 风速: d[3] + ' m/s', 气压: d[4] + ' hPa', 等级: gradeOf(d[3])[1], wind: d[3]};
});
var EYE = past[past.length - 1].lnglat;
var forecast = [EYE, [121.58, 28.27], [120.6, 29.4], [119.7, 30.6], [118.9, 31.9]];
// 风圈四象限半径 km：[东北, 西北, 西南, 东南]
var RADII = {7: [420, 340, 300, 380], 10: [200, 160, 140, 180], 12: [90, 70, 60, 80]};
var LEVEL_COLOR = {7: '#ffd140', 10: '#ff8533', 12: '#ff3d6b'};

// ---------- 几何工具：风圈、预报锥都按 km 算，再换回经纬度 ----------
var KM_LAT = 111;
var KM_LNG = 111 * Math.cos(EYE[1] * Math.PI / 180);
function quadRadius(r, th) {
    var a = ((th - Math.PI / 4) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 2);
    var i = Math.floor(a);
    var f = a - i;
    f = f * f * (3 - 2 * f);
    return r[i % 4] + (r[(i + 1) % 4] - r[i % 4]) * f;
}
function windRing(center, r) {
    var ring = [];
    for (var i = 0; i < 96; i++) {
        var th = i / 96 * Math.PI * 2;
        var km = quadRadius(r, th);
        ring.push([center[0] + Math.cos(th) * km / KM_LNG, center[1] + Math.sin(th) * km / KM_LAT]);
    }
    return ring;
}
function levelAt(lnglat) {
    var x = (lnglat[0] - EYE[0]) * KM_LNG;
    var y = (lnglat[1] - EYE[1]) * KM_LAT;
    var d = Math.sqrt(x * x + y * y);
    var th = Math.atan2(y, x);
    return d < quadRadius(RADII[12], th) ? 12 : d < quadRadius(RADII[10], th) ? 10 : d < quadRadius(RADII[7], th) ? 7 : 0;
}
// 预报锥：沿预报路径越往后越宽（预报误差扩大），末端收成半圆
function forecastCone(path, startKm, growth) {
    var xy = path.map(function (p) { return [(p[0] - EYE[0]) * KM_LNG, (p[1] - EYE[1]) * KM_LAT]; });
    var left = [];
    var right = [];
    var dist = 0;
    var w = startKm;
    for (var i = 0; i < xy.length; i++) {
        if (i > 0) { dist += Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]); }
        var a = xy[Math.max(0, i - 1)];
        var b = xy[Math.min(xy.length - 1, i + 1)];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        var nx = -(b[1] - a[1]) / len;
        var ny = (b[0] - a[0]) / len;
        w = startKm + dist * growth;
        left.push([xy[i][0] + nx * w, xy[i][1] + ny * w]);
        right.push([xy[i][0] - nx * w, xy[i][1] - ny * w]);
    }
    var end = xy[xy.length - 1];
    var base = Math.atan2(left[left.length - 1][1] - end[1], left[left.length - 1][0] - end[0]);
    var cap = [];
    for (var k = 1; k < 12; k++) {
        var t = base - k / 12 * Math.PI;
        cap.push([end[0] + Math.cos(t) * w, end[1] + Math.sin(t) * w]);
    }
    return left.concat(cap, right.reverse()).map(function (p) {
        return [EYE[0] + p[0] / KM_LNG, EYE[1] + p[1] / KM_LAT];
    });
}

// ---------- 地图 ----------
var map = K.createMap('map', {
    center: [125.0, 24.6], zoom: 6, tilt: 38, accent: '#00e5ff',
    // 底图：深蓝底，海面比陆地更暗；城市名用 K.labels 自己标，所以隐藏底图全部文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0B1B2B', water: '#061320', green: '#0E2334', landuse: '#0E2132'},
        road: {color: '#15304A'},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#061320'}
    }
});

// 1. 台风云系：沿 3 条对数螺旋撒点画热力，得到连续、柔和的螺旋云带（粒子只负责"在转"的动感）
// 螺旋点越往外越稀、权重越低；热力用米作单位，缩放时云团大小跟着地图走
var cloud = [];
for (var arm = 0; arm < 3; arm++) {
    for (var j = 0; j < 140; j++) {
        var rk = 35 + Math.pow(j / 140, 1.4) * 560;
        var th = arm * Math.PI * 2 / 3 + Math.log(rk / 35) * 1.9;
        var jitter = (Math.random() - 0.5) * rk * 0.18;
        cloud.push([EYE[0] + Math.cos(th) * (rk + jitter) / KM_LNG, EYE[1] + Math.sin(th) * (rk + jitter) / KM_LAT, 1 - rk / 700]);
    }
}
for (var q = 0; q < 60; q++) {
    var a0 = Math.random() * Math.PI * 2;
    var r0 = 40 + Math.random() * 120;
    cloud.push([EYE[0] + Math.cos(a0) * r0 / KM_LNG, EYE[1] + Math.sin(a0) * r0 / KM_LAT, 1]);
}
K.heat(map, cloud, {
    unit: 'm', radius: 70000, max: 6, opacity: 0.7,
    gradient: {0.1: 'rgba(20, 60, 110, 1)', 0.35: 'rgba(50, 130, 200, 1)', 0.65: 'rgba(150, 215, 255, 1)', 1.0: 'rgba(255, 255, 255, 1)'}
});

// 2. 台风本体：四层涡旋由外到内、由暗到亮叠加，越靠近眼墙越亮
// windFlow 是加法混合，层数和粒子越多中心越容易糊成白斑：外层暗、内层亮、粒子数逐层减少
// 每层粒子在圆盘内均匀分布，单层外缘是一道硬边；四层半径错开叠加，密度和亮度才会由内向外渐变
K.windFlow(map, EYE, {mode: 'vortex', radius: 650000, count: 900, color: '#123a66', size: 1.5});
K.windFlow(map, EYE, {mode: 'vortex', radius: 420000, count: 1300, color: '#1d6aa8', size: 1.6});
K.windFlow(map, EYE, {mode: 'vortex', radius: 220000, count: 900, color: '#3cc8ef', size: 1.8});
K.windFlow(map, EYE, {mode: 'vortex', radius: 90000, count: 350, color: '#d6f6ff', size: 2});
// 台风眼：盖在涡旋上方的深色圆面（normal 混合能压住发光粒子），外面一圈眼墙
K.pulseArea(map, [windRing(EYE, [30, 30, 30, 30])], {
    color: '#04101c', alpha: [0.92, 0.98], strokeWidth: 0, zIndex: 17
});
K.wall(map, windRing(EYE, [34, 34, 34, 34]), {color: '#8be9ff', height: 60000});
K.particles(map, EYE, {radius: 50000, height: 70000, count: 260, color: '#7fdcff', size: 2.2, swirl: 1.2});

// 3. 风圈：7 / 10 / 12 级，四象限半径不对称。
// 全国、省级视角下几公里高的墙几乎看不见，所以贴地再画一圈实线轮廓，墙只负责近景的立体感
[7, 10, 12].forEach(function (lv) {
    var ring = windRing(EYE, RADII[lv]);
    K.lines(map, [ring.concat([ring[0]])], {color: LEVEL_COLOR[lv], width: 2, opacity: 0.9});
    K.wall(map, ring, {color: LEVEL_COLOR[lv], height: lv * 2500});
});

// 4. 历史路径：按强度等级着色，节点可点击
K.trail(map, past, {
    values: past.map(function (d) { return d.wind; }),
    colors: GRADES.map(function (g) { return g[2]; }), min: 10.8, max: 51,
    width: 5, duration: 6, loop: false, ahead: 0, markers: false, zIndex: 13
});
K.points(map, past, {
    size: 9, color: function (d) { return gradeOf(d.wind)[2]; }, strokeColor: '#ffffff', strokeWidth: 1.5,
    popup: function (d) { return {title: d.name + ' · ' + d.等级, rows: [['最大风速', d.风速], ['中心气压', d.气压]]}; }
});

// 5. 预报：琥珀色预报锥 + 白色虚线 + 预计登陆点
K.pulseArea(map, [forecastCone(forecast, 25, 0.13)], {
    color: '#ffb547', alpha: [0.1, 0.22], strokeWidth: 1.5, duration: 4
});
K.lines(map, forecast, {color: 'rgba(230, 240, 255, 0.85)', width: 2, style: 'dashed', dashArray: [8, 6]});
K.points(map, forecast.slice(1), {size: 7, color: '#0b1a2e', strokeColor: '#ffffff', strokeWidth: 1.5});
K.ripple(map, [forecast[1]], {color: '#ffb547', size: 70});

// 6. 沿海城市：按所在风圈标色，12 级风圈内加涟漪；降雨用六棱柱表示
var RAIN = [[0, '#22d3ee'], [50, '#34d399'], [100, '#facc15'], [250, '#fb923c'], [400, '#ff3d9a']];
function rainColor(mm) {
    var c = RAIN[0][1];
    RAIN.forEach(function (s) { if (mm >= s[0]) { c = s[1]; } });
    return c;
}
var cities = [
    ['温岭', 121.39, 28.37, 486], ['台州', 121.44, 28.66, 412], ['温州', 120.70, 28.00, 335],
    ['乐清', 120.98, 28.11, 368], ['宁波', 121.55, 29.87, 236], ['舟山', 122.21, 29.99, 198],
    ['丽水', 119.92, 28.45, 152], ['绍兴', 120.58, 30.03, 128], ['杭州', 120.16, 30.28, 96],
    ['宁德', 119.55, 26.67, 88], ['上海', 121.47, 31.23, 62], ['福州', 119.30, 26.08, 41]
].map(function (c) {
    var lv = levelAt([c[1], c[2]]);
    return {lnglat: [c[1], c[2]], name: c[0], 风圈: lv ? lv + ' 级' : '风圈外', 累计降雨: c[3] + ' mm', mm: c[3], level: lv};
});
K.bars(map, cities.map(function (d) {
    return {lnglat: d.lnglat, name: d.name, value: d.mm};
}), {color: function (d) { return rainColor(d.value); }, size: 4500, maxHeight: 45000, edgeCount: 6});
K.points(map, cities, {
    size: 10, color: function (d) { return d.level ? LEVEL_COLOR[d.level] : '#7f9bb8'; },
    strokeColor: '#ffffff', strokeWidth: 1, popup: true
});
K.ripple(map, cities.filter(function (d) { return d.level === 12; }), {color: '#ff3d6b', size: 80});
// 城市都挤在台风眼附近，只给重点城市写名字，其余靠点击弹窗
var KEY_CITY = ['温岭', '台州', '温州', '宁波', '杭州', '上海', '福州'];
K.labels(map, cities.filter(function (d) { return KEY_CITY.indexOf(d.name) >= 0; }), {fontSize: 12, offset: [0, 16]});

// ---------- 面板 ----------
var now = past[past.length - 1];
K.panel({
    title: '超强台风「玄霆」实时监测', subtitle: 'TYPHOON WATCH · 模拟数据',
    left: [
        {label: '最大风速 · ' + now.等级, value: now.wind, unit: 'm/s'},
        {label: '中心气压', value: 928, unit: 'hPa'},
        {type: 'line', label: '中心气压走势', data: [1000, 995, 985, 970, 955, 940, 925, 918, 922, 928], unit: 'hPa'},
        {type: 'legend', label: '强度等级', items: GRADES.map(function (g) { return {color: g[2], text: g[1]}; })}
    ],
    right: [
        {type: 'legend', label: '风圈', items: [7, 10, 12].map(function (lv) {
            return {color: LEVEL_COLOR[lv], text: lv + ' 级风圈'};
        }).concat([{color: '#ffb547', text: '预报锥'}])},
        {type: 'list', label: '预警发布', items: [
            {time: '14:00', text: '温岭进入 12 级风圈', level: 'danger'},
            {time: '11:30', text: '台州、温州进入 10 级风圈', level: 'warn'},
            {time: '08:00', text: '预计今晚在温岭沿海登陆'}
        ]},
        {type: 'rank', label: '累计降雨', unit: 'mm', max: 5, items: cities.map(function (d) {
            return {name: d.name, value: d.mm};
        })}
    ]
});

// ---------- 镜头：全程路径 → 贴近台风眼 → 沿海城市 ----------
K.tour(map, [
    {center: [125.0, 24.6], zoom: 6, tilt: 38, heading: 0},
    {center: EYE, zoom: 7.6, tilt: 62, heading: 25},
    {center: [121.0, 28.6], zoom: 7.4, tilt: 58, heading: -15},
    {center: [125.0, 24.6], zoom: 6, tilt: 38, heading: 0}
], {duration: 30000, delay: 2000});
```

## 城市数字孪生

陆家嘴片区，科技蓝。立体体块生长出楼群（点击看楼宇信息），移动光点模拟车流，上升粒子表示热点，呼吸面高亮管控区，镜头环绕。

```js
var K = BMapVisual;
var CENTER = [121.505, 31.238];
var map = K.createMap('map', {
    center: CENTER, zoom: 16.3, tilt: 62, heading: 25, accent: '#00e5ff',
    // 底图：深蓝底；楼群用 K.extrude 自己画，所以隐藏底图建筑、文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0B1B2B', water: '#061320', green: '#0E2334', landuse: '#0E2132'},
        road: {color: '#15304A'}, building: {visible: false},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#061320'}
    }
});

// 模拟楼群：在片区内随机摆放矩形楼块，越靠近中心越高
var buildings = [];
for (var i = 0; i < 90; i++) {
    var c = [CENTER[0] + (Math.random() - 0.5) * 0.022, CENTER[1] + (Math.random() - 0.5) * 0.016];
    var w = 0.0003 + Math.random() * 0.0006, h = 0.0003 + Math.random() * 0.0005;
    var dist = Math.sqrt(Math.pow(c[0] - CENTER[0], 2) + Math.pow(c[1] - CENTER[1], 2));
    buildings.push({
        ring: [[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]],
        height: Math.round(40 + Math.random() * 120 + Math.max(0, 0.008 - dist) * 40000),
        name: '楼宇 ' + (i + 1),
        入驻率: Math.round(70 + Math.random() * 30) + '%'
    });
}
K.extrude(map, buildings, {color: ['#00b8ff', '#3d7dff', '#00e5ff'], popup: true});

// 道路车流
var roads = [];
for (var r = 0; r < 14; r++) {
    roads.push(K.randomPath([CENTER[0] + (Math.random() - 0.5) * 0.01, CENTER[1] + (Math.random() - 0.5) * 0.008], 6, 0.004));
}
K.lines(map, roads, {color: 'rgba(0, 229, 255, 0.18)', width: 3});
K.movers(map, roads, {color: ['#ffd400', '#ffffff'], count: 3, speed: 60, size: 6});

K.particles(map, [[121.506, 31.240], [121.498, 31.234]], {radius: 120, height: 450, count: 260, color: ['#ffd400', '#ff8c1a']});
K.pulseArea(map, [[121.511, 31.231], [121.517, 31.233], [121.516, 31.228], [121.510, 31.226]], {color: '#ff3df2'});

K.panel({
    title: '陆家嘴数字孪生', subtitle: 'DIGITAL TWIN · 模拟数据',
    left: [
        {label: '楼宇', value: buildings.length, unit: '栋'},
        {type: 'ring', label: '平均入驻率', value: 86.5},
        {type: 'bars', label: '分时车流', items: [6, 8, 10, 12, 14, 16, 18, 20].map(function (h) {
            return {name: h + '', value: Math.round(300 + Math.random() * 900)};
        })}
    ],
    right: [
        {type: 'legend', label: '图例', items: [{color: '#00e5ff', text: '楼宇'}, {color: '#ffd400', text: '车流 / 热点'}, {color: '#ff3df2', text: '管控区'}]}
    ]
});
K.tour(map, 'orbit', {duration: 50000});
```

## 区域指标分析

北京各区，赛博紫。分级设色面按 GDP 给行政区上色（点击看指标），区名用文字图层标注，网点用点聚合，面板放排行榜和色带图例。

```js
var K = BMapVisual;
var C = K.CITIES;
var map = K.createMap('map', {
    center: [116.42, 40.12], zoom: 9.4, tilt: 35, accent: '#ff3df2',
    // 底图：深紫底；区名用 K.labels 自己标，所以隐藏底图全部文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#140A2A', water: '#08041A', green: '#1A0D33', landuse: '#1C0E38'},
        road: {color: '#33196B'},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#0E061E'}
    }
});

// 演示数值（模拟数据）
var districts = [
    {name: '海淀区', value: 11500, center: [116.24, 40.03]}, {name: '朝阳区', value: 8200, center: [116.52, 39.95]},
    {name: '西城区', value: 6000, center: [116.36, 39.91]}, {name: '东城区', value: 3300, center: [116.42, 39.93]},
    {name: '丰台区', value: 2200, center: [116.25, 39.83]}, {name: '大兴区', value: 2600, center: [116.40, 39.70]},
    {name: '顺义区', value: 2300, center: [116.66, 40.15]}, {name: '通州区', value: 1300, center: [116.73, 39.83]},
    {name: '昌平区', value: 1500, center: [116.22, 40.22]}, {name: '石景山区', value: 1100, center: [116.17, 39.93]},
    {name: '房山区', value: 900, center: [115.90, 39.70]}, {name: '门头沟区', value: 300, center: [115.85, 40.00]},
    {name: '怀柔区', value: 500, center: [116.55, 40.60]}, {name: '平谷区', value: 450, center: [117.12, 40.18]},
    {name: '密云区', value: 400, center: [116.95, 40.48]}, {name: '延庆区', value: 230, center: [116.10, 40.48]}
];
K.choropleth(map, districts, {colors: 'cyber', opacity: 0.7, popup: function (d) {
    return {title: d.name, rows: [['GDP', d.value + ' 亿元']]};
}});
K.labels(map, districts.map(function (d) { return {lnglat: d.center, text: d.name}; }), {fontSize: 12, offset: [0, 0]});

var outlets = K.randomPoints(C.北京, 2500, 0.8).map(function (p, i) { return {lnglat: p, name: '网点 ' + (i + 1)}; });
K.cluster(map, outlets, {color: '#00e5ff', popup: true});

K.panel({
    title: '北京各区经济指标', subtitle: 'DISTRICT INSIGHT · 模拟数据',
    left: [
        {label: '全市 GDP', value: 42800, unit: '亿元', trend: 5.2},
        {type: 'rank', label: '各区 GDP 排行', unit: '亿', items: districts, max: 8}
    ],
    right: [
        {type: 'legend', label: 'GDP（亿元）', ramp: ['#3a1670', '#8a2be2', '#ff3df2', '#ffc1f9'], min: 230, max: 11500},
        {label: '服务网点', value: outlets.length, unit: '个'}
    ]
});
```

## 运动轨迹回放

奥森公园跑步记录，夜景金。先用步行路线规划取真实道路，再用发光轨迹按配速着色、每公里标注，面板实时显示里程和配速，最后把视野调整到整条路线。

```js
var K = BMapVisual;
var map = K.createMap('map', {
    center: [116.393, 40.020], zoom: 15.2, tilt: 55, heading: 15, accent: '#ffb547',
    // 底图：近黑底，只留路网衬托轨迹，隐藏底图全部文字和图标
    style: {
        mode: 'simple', template: 'dark',
        background: {land: '#0A0A10', water: '#030306', green: '#0D0D14', landuse: '#101018'},
        road: {color: '#1C1C28'}, building: {color: '#16161F'},
        label: {visible: false}, poi: {visible: false}, transit: {visible: false},
        sky: {color: '#040408'}
    }
});

var p = K.panel({
    title: '奥森晨跑 · 运动记录', subtitle: 'RUNNING REPLAY · 模拟数据',
    left: [
        {label: '已跑距离', value: 0, unit: 'km'},
        {label: '当前配速', value: 0, unit: 'min/km'},
        {type: 'line', label: '配速变化', data: [0], unit: 'min/km'}
    ],
    right: [{type: 'legend', label: '配速', ramp: ['#3dffb5', '#ffd400', '#ff5a1f'], min: '快', max: '慢'}]
});

// 途经点绕公园一圈，真实数据直接换成 GPS 记录 [{lnglat, value}, ...]
var stops = [[116.3855, 40.0125], [116.3870, 40.0255], [116.3985, 40.0285], [116.4020, 40.0175], [116.3940, 40.0110], [116.3855, 40.0125]];
K.routePath(map, stops, {mode: 'walking'}).then(function (path) {
    var pace = path.map(function (pt, i) {
        return Math.round((5.1 + 0.6 * Math.sin(i / 25) + Math.random() * 0.15) * 100) / 100;
    });
    var history = [];
    K.trail(map, path, {
        values: pace, kmMarks: 1, duration: 25, width: 6,
        onProgress: function (info) {
            p.update('left', 0, info.km);
            if (info.value) {
                p.update('left', 1, info.value);
                history.push(info.value);
                p.update('left', 2, history.slice(-40));
            }
        }
    });
    K.fitView(map, path);
});
```
