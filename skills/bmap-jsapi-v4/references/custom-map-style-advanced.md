# 个性化地图：完整配置规范

## 何时读取

底图样式要按道路等级、要素类别或缩放级别分别设置，或者只隐藏某类要素的文字或图标时读取。先读 [个性化地图](custom-map-style.md)：`setMapStyle` 用法、生成流程、取值约定（颜色只写 6 位 `#RRGGBB`、数值和布尔值不加引号）和三个基础模板与简易配置相同，本页不再重复。完整配置里透明度不写进颜色，用单独的 `fillOpacity` / `strokeOpacity`。

完整配置选一个基础模板，再用 `featureStyles` 写规则，按要素分类（如 `road.highway` 高速公路）改写模板里想改的要素。**没写到的内容保持模板默认值**，只写需要改的规则。

规则取自官方文档[《个性化地图编辑器》](https://lbs.baidu.com/docs/devtools?title=custommap/index)（高级模式配置规范 2026/12/01 版；配色、示例与 AI 生成 2026/11/23 版），两者不一致时以官方文档为准。

## 最小可运行示例

```javascript
const map = new BMap.Map('map');
map.centerAndZoom(new BMap.Point(116.404, 39.915), 12);

map.setMapStyle({
  styleJson: {
    "name": "午夜蓝",
    "template": "dark",
    "featureStyles": [
      { "id": "background.landform.water", "geometry": { "fillColor": "#0B2644", "strokeColor": "#0B2644" } },
      { "id": "road.highway", "geometry": { "fillColor": "#3B7FDB", "strokeColor": "#0E2442", "strokeWidth": 1 } },
      { "id": "poi", "label": { "fillColor": "#6F86A6", "strokeColor": "#101C2E" } }
    ],
    "config": {
      "sky": { "topColor": "#101C2E", "bottomColor": "#132236" }
    }
  },
});
```

这份配置以深色模板为底，把水系改成深蓝，高速公路改成亮蓝，并统一调整了兴趣点的文字颜色。

## 配置结构

### 顶层字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `featureStyles` | array | 是 | 规则数组。可以是空数组 `[]`，即完全使用模板默认样式 |
| `template` | string | 建议写 | 基础模板，见 [个性化地图](custom-map-style.md) |
| `name` | string | 否 | 样式名 |
| `version` | string | 否 | 可省略，编辑器导出时为 `"2.0.0"` |
| `config` | object | 否 | 天空色和默认视野，见下文 |

不要写 `mode` 字段：`"mode": "simple"` 表示简易配置，写了以后 `featureStyles` 会被忽略。其他未列出的顶层字段会被忽略。

### 规则

`featureStyles` 的每一项是一条规则，改写一类要素的样式：

```json
{
  "id": "road.highway",
  "geometry": { "fillColor": "#3B7FDB", "strokeColor": "#0E2442", "width": 10, "strokeWidth": 1 },
  "label":    { "fillColor": "#9CC2F5", "strokeColor": "#101C2E", "fontSize": 24 },
  "icon":     { "scale": 0.8 }
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 要素分类，如 `road.highway`，取值见「要素分类」；`all` 表示全部要素。区分大小写，同一份配置里不要重复 |
| `geometry` | 否 | 形状：面、线、3D 面、箭头的颜色、宽度与显隐 |
| `label` | 否 | 文字：颜色、描边、字号、字重与显隐 |
| `icon` | 否 | 图标：缩放、染色与显隐 |

- `geometry`、`label`、`icon` 至少写一个，都必须是对象；规则里不要有其他字段。
- 规则只改写它明确写出的属性，其余属性保持模板默认值。
- 每个属性都可以写固定值，也可以按缩放级别分别取值，见「按缩放级别取值」。

### 天空色与默认视野

`config` 与 `featureStyles` 平级，只决定天空外观和地图打开时的初始视角，不影响要素样式。每个字段都可以省略。

```json
"config": {
  "sky": { "topColor": "#5285E0", "bottomColor": "#E6F2FF" },
  "defaultView": { "center": [116.404, 39.915], "zoom": 12, "pitch": 0, "heading": 0 }
}
```

| 字段 | 取值 | 说明 |
|---|---|---|
| `sky.topColor` | `#RRGGBB` | 天空顶部颜色 |
| `sky.bottomColor` | `#RRGGBB` | 天空底部（靠近地平线）颜色，远处的地面也会融入这个颜色 |
| `defaultView.center` | `[经度, 纬度]`，经度 -180 ~ 180，纬度 -85 ~ 85 | 初始中心点，默认 `[116.404, 39.915]`（北京） |
| `defaultView.zoom` | 1 ~ 25 | 初始缩放级别，默认 12 |
| `defaultView.pitch` | 0 ~ 89 | 倾斜角（度），0 为正俯视，默认 0 |
| `defaultView.heading` | 0 ~ 360 | 旋转角（度），0 为正北朝上，默认 0 |

- 新建样式时，基础模板预设的天空色会带进样式；模板没有预设时默认为 `#5285E0` / `#E6F2FF`。
- 天空只在地图倾斜时可见。深色风格建议把两个天空色都调暗。
- 取值超出范围或格式不对的字段不生效。

## 样式属性

只有下表中的属性会生效。`lineWidth`、`color`、`fontColor`、`fontFamily`、`opacity`、`iconColor` 等写法不会报错，但不生效。

### geometry（形状）

| 属性 | 取值 | 线 | 面 | 3D 面 | 箭头 | 说明 |
|---|---|---|---|---|---|---|
| `fillColor` | 颜色 | ✓ | ✓ | ✓ | ✓ | 面的填充色、线体颜色、3D 面颜色（顶面和侧面同色）、箭头颜色 |
| `fillOpacity` | 0 ~ 1 | ✓ | ✓ | — | — | 填充透明度 |
| `strokeColor` | 颜色 | ✓ | ✓ | — | — | 线的描边色、面的边框色 |
| `strokeOpacity` | 0 ~ 1 | ✓ | ✓ | — | — | 描边透明度 |
| `width` | ≥ 0 | ✓ | — | — | — | 线体宽度 |
| `strokeWidth` | ≥ 0 | ✓ | ✓ | — | — | 线：单侧描边宽度，`0` 不画描边；面：边框宽度 |
| `widthRatio` | > 0 | ✓ | — | — | — | 线宽倍率，乘在模板线宽上，保留模板在各级别的宽度变化 |
| `lightness` | -100 ~ 100 | ✓ | ✓ | ✓ | — | 亮度，正数变亮、负数变暗 |
| `saturation` | -100 ~ 100 | ✓ | ✓ | ✓ | — | 饱和度，-100 完全去色，100 饱和度加倍 |
| `visible` | 布尔 | ✓ | ✓ | ✓ | — | 写 `false` 隐藏 |

- **线的总宽** = `width` + 2 × `strokeWidth`。模板中道路线宽在 14 级约为 6 ~ 14，描边宽度常用 0 ~ 2。
- **线只写 `fillColor` 时，描边色会跟着变成填充色**，描边就看不出来了；面只写 `fillColor` 时，边框保持模板颜色。所以 `fillColor` 和 `strokeColor` 建议成对写。
- 3D 面能改颜色、亮度、饱和度和显隐，高度不能修改；箭头只能改颜色。
- 模型（树、路灯、服务区、加油站、地铁出入口等三维模型，以及 3D 标牌、收费站）只能用 `visible` 控制显隐，`geometry` 的其他字段和 `icon`、`label` 的规则都不作用到模型上。同一分类里的线、面照常按 `geometry` 的字段修改。
- 面、线的 `lightness` / `saturation` 同时调填充色和描边色（三维路面的侧面是描边色），3D 面的顶面和侧面分别调整（保留两者的明暗差）。
- 纹理线（铁路、球场、停车位、楼梯台阶、车道线等画贴图的线）：`fillColor` 给贴图染色，贴图的主色正好变成这个颜色，明暗层次保留；`lightness` / `saturation` 调贴图的亮度、饱和度。纹理的图案、`strokeColor`、`fillOpacity` 改不了。染色只在地图 JS API 和 3D 地图 JSAPI 上生效，移动端 SDK 显示原图。

### label（文字）

| 属性 | 取值 | 说明 |
|---|---|---|
| `fillColor` | 颜色 | 文字颜色 |
| `fillOpacity` | 0 ~ 1 | 文字透明度 |
| `strokeColor` | 颜色 | 文字描边（光晕）颜色 |
| `strokeOpacity` | 0 ~ 1 | 描边透明度 |
| `fontSize` | 数字 | 字号，模板中为 16 ~ 40，常用 22 ~ 28 |
| `fontSizeRatio` | > 0 | 字号倍率，乘在模板字号上，结果取整 |
| `fontWeight` | `0` 或 `1` | 0 常规，1 加粗 |
| `lightness` / `saturation` | -100 ~ 100 | 字色和描边色一起调整 |
| `visible` | 布尔 | 写 `false` 只隐藏文字 |

文字描边色一般取与陆地相近的颜色（浅色地图用白色，深色地图用近黑色）。改字色时一起检查描边色，保证文字清楚。

### icon（图标）

| 属性 | 取值 | 说明 |
|---|---|---|
| `scale` | > 0 | 缩放，1 为原始大小，模板中为 0.4 ~ 1 |
| `scaleRatio` | > 0 | 缩放倍率，乘在模板缩放上，保留各图标原有的大小差异 |
| `tintColor` | 颜色 | 染色：保留图标原有的明暗，色相换成这个颜色，白色部分保持白色。多色图标染色后变成同一色相的深浅 |
| `lightness` / `saturation` | -100 ~ 100 | 图标整体亮度 / 饱和度，在染色之后应用 |
| `visible` | 布尔 | 写 `false` 只隐藏图标 |

### 显隐规则
- 只有 `false` 会隐藏；`true` 用来恢复上级规则隐藏的内容。
- `label.visible: false` 只隐藏文字，`icon.visible: false` 只隐藏图标。
- `geometry`、`label`、`icon` 的 `visible` 互不牵连：`geometry.visible: false` 只隐藏形状（线、面、3D 面、箭头、模型），文字和图标照常显示。例如对 `background.landuse.scenic` 写 `geometry.visible: false`，公园的面不见了，「日坛公园」这类名字还在；要隐藏名字用 `label.visible: false`。三者都隐藏时要素整体消失。
- **国界线和省界线**：`administrative.country`、`administrative.province` 的形状只能控制显隐，颜色、宽度等写了也不生效；隐藏时只隐藏线，国名、省名保留。**中国国界线（含未定国界、南海范围线）始终显示**，不能隐藏。

## 按缩放级别取值

任何属性（颜色、数值、`visible`）都可以写成以 `z<整数>` 为键的对象，让取值随缩放级别变化。级别越大，地图越近（街道细节）。

```json
[
  {
    "id": "road.highway",
    "geometry": {
      "fillColor": { "z6": "#2F6BC4", "z12": "#3B7FDB", "z16": "#4B90EA" },
      "width": { "z6": 1, "z10": 4, "z14": 10, "z17": 16 },
      "strokeColor": "#0E2442",
      "strokeWidth": 1
    }
  },
  { "id": "poi", "label": { "visible": { "z3": false, "z15": true } }, "icon": { "visible": { "z3": false, "z15": true } } }
]
```

- 取「不超过当前级别的最大键」的值：上例 `width` 在 12 级取 4，在 15 级取 10。当前级别小于所有键时，取最小键的值。
- 按阶梯取值，不做平滑过渡；想变化得平缓就多写几个键。
- 所有键都必须是 `z` 加整数（如 `z7`），否则整个对象不生效；不支持数组写法。
- 第二条规则让兴趣点在 15 级之前隐藏，15 级起显示。
- 要素只在「要素分类」表「级别」一列的范围内出现，范围外的取值看不到效果。

## 规则合并

多条规则作用于同一个要素时：
1. **你的规则总是优先于基础模板。**
2. **越具体的规则优先级越高**：按 `id` 的段数比较，`all` < `road` < `road.highway` < `road.overlay.lane_line`，与规则在数组里的顺序无关。
3. 具体程度相同时，数组中靠后的规则覆盖靠前的。
4. **按属性合并**：具体规则只覆盖它写出的属性，没写的属性使用上级规则的值。
5. 按级别取值的对象**整体替换**，不会按级别键逐个合并。
6. `visible` 也会继承：上级写了 `false`，下级要写 `true` 才能恢复。例如对 `road` 写 `label.visible: false`，再对 `road.highway` 写 `label.visible: true`，就只保留高速公路的路名。
7. 室内图只受 `all` 和 `indoor` 下的规则影响。

示例：

```json
[
  { "id": "all", "geometry": { "saturation": -40 } },
  { "id": "road", "label": { "fillColor": "#333333", "strokeColor": "#FFFFFF" } },
  { "id": "road.highway", "geometry": { "fillColor": "#E8590C" }, "label": { "fillColor": "#000000" } }
]
```

高速公路最终：文字颜色 `#000000`（自身规则），文字描边 `#FFFFFF`（继承 `road`），形状颜色是 `#E8590C` 再降低 40 饱和度（继承 `all`）。所以 `all` 上的 `lightness` / `saturation` 适合在没写具体颜色时整体调色。

## 写规则的建议

- **形状、文字、图标是分开的三部分**：`geometry` 只管面、线、3D 面和箭头，`label` 管文字，`icon` 管图标。例如兴趣点本身是图标和文字，只写 `poi` 的 `geometry` 改不到它们；在 `all` 上整体降饱和时，要把 `geometry`、`label`、`icon` 三处的 `saturation` 都写上。
- **改颜色、宽度写到具体分类上，不要写在大的上级上。** `road` 还包含车道线、人行横道、护栏等路面细节，改道路颜色请分别写 `road.highway`、`road.expressway`、`road.national`、`road.provincial`、`road.county`、`road.local` 六类；`background` 还包含停车场、球场、树木等装饰。
- **上级适合统一改文字、图标和显隐**，例如对 `poi` 统一改字色、对 `transit` 整体隐藏。
- **常用入口**：陆地底色写 `background.landform.land`；水系写 `background.landform.water`（覆盖海洋、湖泊、河流）；绿地写 `background.landform.green`；人工用地写 `background.landuse`；建筑直接写 `building`。
- **只写要素实际具有的部分**：例如 `poi.food` 只有图标和文字，给它写 `geometry` 不生效。每个分类有哪些部分见「要素分类」表「包含」一列。
- **想保留模板在各级别的变化**：规则里写固定值，会把所有级别统一成这个值；用倍率属性（`widthRatio`、`fontSizeRatio`、`scaleRatio`）或按级别取值，可以保留模板原有的变化。

## 现成配色与规则骨架

写完整配置时从这里出发，不要从零开始：选一套配色填进规则骨架，再按需求调整。配色设计要点见 [个性化地图](custom-map-style.md)。

下表每一列是一套配色，所有颜色都可以直接填进下面的规则骨架。文字色与陆地色的对比度均在 4.8 以上。

| 配色 | 名称 | 基础模板 | 风格 |
|---|---|---|---|
| `fresh` | 清新浅色 | `light` | 浅灰底，白色道路，高速和快速路用暖色强调，干净克制 |
| `night` | 深色夜景 | `dark` | 深蓝灰底，道路按亮度分级，整体蓝灰色调 |
| `neon` | 霓虹 | `dark` | 近黑底，品红、青、紫等高对比道路 |
| `vintage` | 复古 | `classic` | 米黄底色，棕黄色道路，像一张旧地图 |
| `nature` | 自然 | `light` | 淡绿白底，突出绿地和水系，道路以淡黄和白色为主 |
| `blueprint` | 蓝图 | `dark` | 深蓝底，浅青色线条，像工程图纸 |

| 变量 | fresh 清新浅色 | night 深色夜景 | neon 霓虹 | vintage 复古 | nature 自然 | blueprint 蓝图 |
|---|---|---|---|---|---|---|
| `template` | `light` | `dark` | `dark` | `classic` | `light` | `dark` |
| `land` | `#F5F6F8` | `#121826` | `#0B1020` | `#F1E7D0` | `#F4F7EC` | `#0D2B4E` |
| `water` | `#C9E4F4` | `#0B2742` | `#0A2A4A` | `#A9C7C9` | `#A8D8EA` | `#123F73` |
| `waterEdge` | `#B6D8EE` | `#0E3157` | `#0F3A63` | `#93B5B8` | `#92CBE0` | `#1A5190` |
| `green` | `#DCEBD6` | `#12302B` | `#0F2B2A` | `#C9D3A5` | `#BFE3B0` | `#0F3A5C` |
| `landuse` | `#EEF0F3` | `#182034` | `#141B33` | `#E9DDC0` | `#EBF1DC` | `#12365F` |
| `building` | `#E3E6EB` | `#1D2740` | `#1E2A52` | `#E2D3AE` | `#E5E8D6` | `#153F6B` |
| `highway` | `#F2B879` | `#6C8AE4` | `#FF2E93` | `#D9A441` | `#F4D06F` | `#7FD6FF` |
| `highwayEdge` | `#E39E53` | `#2C3E78` | `#7A0F4B` | `#8C6A24` | `#D6A93B` | `#2E7DB0` |
| `expressway` | `#F7CE8E` | `#5A74C2` | `#00E5FF` | `#E3B866` | `#F8E08E` | `#63BDEB` |
| `expresswayEdge` | `#E8B56E` | `#263562` | `#04586B` | `#A98339` | `#DDB955` | `#256B98` |
| `national` | `#FFFFFF` | `#46598F` | `#7C4DFF` | `#EED9A4` | `#FFFFFF` | `#4AA3D1` |
| `nationalEdge` | `#D5D9DF` | `#1E2A4F` | `#2E1A6B` | `#BFA566` | `#D9D9C8` | `#1E587E` |
| `provincial` | `#FFFFFF` | `#3B4D80` | `#3D5AFE` | `#F1E0B3` | `#FFFFFF` | `#3C8DB8` |
| `provincialEdge` | `#DADEE3` | `#1B2647` | `#1A2670` | `#C9B27A` | `#DEDECF` | `#194A6B` |
| `county` | `#FFFFFF` | `#2C3A5E` | `#2A3560` | `#FBF4E2` | `#FFFFFF` | `#2F7FAA` |
| `countyEdge` | `#E1E4E8` | `#1A2440` | `#1B2347` | `#CDBE95` | `#E4E4D4` | `#184766` |
| `local` | `#FFFFFF` | `#263250` | `#27325A` | `#FBF4E2` | `#FFFFFF` | `#28699A` |
| `localEdge` | `#E6E8EC` | `#161E36` | `#1B2347` | `#D6C9A4` | `#E8E8DA` | `#143A57` |
| `label` | `#3C4350` | `#C5D0E8` | `#B8C7FF` | `#5B4630` | `#3F5A36` | `#BFE6FF` |
| `labelStrong` | `#1F2630` | `#E6ECFA` | `#E0E6FF` | `#3E2E1C` | `#26391F` | `#E6F6FF` |
| `labelSoft` | `#5F6E83` | `#7F8FB0` | `#8392D0` | `#735D40` | `#5C7352` | `#7FB4D6` |
| `halo` | `#FFFFFF` | `#0E1320` | `#0B1020` | `#F1E7D0` | `#F4F7EC` | `#0D2B4E` |
| `metro` | `#5B7DB1` | `#4FD1C5` | `#00FFA3` | `#8C4A3B` | `#4C8C5A` | `#FFD166` |
| `metroEdge` | `#FFFFFF` | `#0B3B37` | `#003D2A` | `#F1E7D0` | `#FFFFFF` | `#4A3A10` |

| 变量 | 用在 | 说明 |
|---|---|---|
| `land` | 陆地 | 陆地底色，已包含国外区域的底面 |
| `water` / `waterEdge` | 水系 | 水面填充 / 水岸描边 |
| `green` / `landuse` | 绿地 / 人工用地 | 与陆地拉开一点明度层次，但不要反差太大 |
| `building` | 建筑 | 17 级起可见 |
| `highway` … `local` 及各自的 `Edge` | 道路六级的填充 / 路沿 | 路沿比填充更深 |
| `label` | 道路名、兴趣点名 | 常规文字 |
| `labelStrong` | 行政区名 | 最醒目 |
| `labelSoft` | 水系、绿地、用地名 | 次要文字 |
| `halo` | 全部文字描边 | 与陆地同色或接近 |
| `metro` / `metroEdge` | 地铁线 | 填充 / 描边 |

### 规则骨架

所有配色共用同一份骨架：16 条规则，覆盖背景面、六级道路、建筑、地铁线和各类文字。把骨架里每个 `{{变量}}` 换成上表某一列的颜色，`{{template}}` 换成该列的基础模板，就得到一份完整配置。

```json
{
  "name": "{{风格名}}",
  "version": "2.0.0",
  "template": "{{template}}",
  "featureStyles": [
    { "id": "background.landform.land", "geometry": { "fillColor": "{{land}}", "strokeColor": "{{land}}" } },
    { "id": "background.landform.water", "geometry": { "fillColor": "{{water}}", "strokeColor": "{{waterEdge}}" } },
    { "id": "background.landform.green", "geometry": { "fillColor": "{{green}}", "strokeColor": "{{green}}" } },
    { "id": "background.landuse", "geometry": { "fillColor": "{{landuse}}", "strokeColor": "{{landuse}}" } },
    { "id": "road.highway", "geometry": { "fillColor": "{{highway}}", "strokeColor": "{{highwayEdge}}", "strokeWidth": 1 } },
    { "id": "road.expressway", "geometry": { "fillColor": "{{expressway}}", "strokeColor": "{{expresswayEdge}}", "strokeWidth": 1 } },
    { "id": "road.national", "geometry": { "fillColor": "{{national}}", "strokeColor": "{{nationalEdge}}", "strokeWidth": 1 } },
    { "id": "road.provincial", "geometry": { "fillColor": "{{provincial}}", "strokeColor": "{{provincialEdge}}", "strokeWidth": 1 } },
    { "id": "road.county", "geometry": { "fillColor": "{{county}}", "strokeColor": "{{countyEdge}}", "strokeWidth": 1 } },
    { "id": "road.local", "geometry": { "fillColor": "{{local}}", "strokeColor": "{{localEdge}}", "strokeWidth": 1 } },
    { "id": "building", "geometry": { "fillColor": "{{building}}" } },
    { "id": "transit.metro.line", "geometry": { "fillColor": "{{metro}}", "strokeColor": "{{metroEdge}}" } },
    { "id": "background", "label": { "fillColor": "{{labelSoft}}", "strokeColor": "{{halo}}" } },
    { "id": "road", "label": { "fillColor": "{{label}}", "strokeColor": "{{halo}}" } },
    { "id": "poi", "label": { "fillColor": "{{label}}", "strokeColor": "{{halo}}" } },
    { "id": "administrative", "label": { "fillColor": "{{labelStrong}}", "strokeColor": "{{halo}}" } }
  ]
}
```

骨架的设计依据：
- 道路按六个等级分别设色，不在 `road` 上级写颜色，避免改到车道线、斑马线等路面细节。
- 陆地底色只写 `background.landform.land` 一条，它已包含国外区域的底面和裸地、冰川；水系、绿地两条同样覆盖小比例尺下的水体与植被。
- 文字颜色写在 `background`、`road`、`poi`、`administrative` 四个上级上，分成「次要 / 常规 / 醒目」三档。
- 线要素的填充色和描边色成对给出，避免路沿跟着填充色消失。
- 骨架没有涉及兴趣点图标、公交站、室内图等，它们保持基础模板的外观，需要时单独补充规则。

### 示例：在骨架上精简兴趣点

用 `fresh` 配色填规则骨架后，去掉 `transit.metro.line` 一条（地铁线使用基础模板），把骨架里的 `poi` 规则换成下面第一条，再追加后两条：兴趣点图标 16 级前不显示、文字 15 级前不显示，景区文字提前到 13 级，并隐藏背景装饰要素（停车场线、球场线、树木等）。

```json
[
  { "id": "poi", "label": { "fillColor": "#3C4350", "strokeColor": "#FFFFFF", "visible": { "z3": false, "z15": true } }, "icon": { "scale": 0.8, "visible": { "z3": false, "z16": true } } },
  { "id": "poi.attraction", "label": { "visible": { "z3": false, "z13": true } } },
  { "id": "background.decoration", "geometry": { "visible": false }, "label": { "visible": false }, "icon": { "visible": false } }
]
```

`poi.attraction` 只写了 `visible`：它的字色和描边色继承自 `poi`，而按级别取值的 `visible` 会整体替换上级的值。

## 常用局部改法

下面每个片段都是一条或几条规则，追加到任何一份完整配置的 `featureStyles` 里即可。

**整体降饱和、提亮，不动配色**：形状、文字、图标是分开的，要整体变灰需要三处都写（只写 `geometry` 时兴趣点图标和文字不会变）。

```json
{ "id": "all", "geometry": { "saturation": -40, "lightness": 5 }, "label": { "saturation": -40 }, "icon": { "saturation": -40 } }
```

`saturation` / `lightness` 会作用在同一份配置里写出的颜色之上，更适合没有写具体颜色的场景。

**隐藏全部兴趣点的文字和图标**（景区等的区域面保留）：

```json
{ "id": "poi", "label": { "visible": false }, "icon": { "visible": false } }
```

**只保留高速和快速路的路名**：

```json
[
  { "id": "road", "label": { "visible": false } },
  { "id": "road.highway", "label": { "visible": true } },
  { "id": "road.expressway", "label": { "visible": true } }
]
```

**隐藏全部公共交通**（地铁、铁路、公交、轮渡）：

```json
{ "id": "transit", "geometry": { "visible": false }, "label": { "visible": false }, "icon": { "visible": false } }
```

**只加宽高速，颜色使用基础模板**：

```json
{ "id": "road.highway", "geometry": { "width": { "z6": 2, "z10": 6, "z14": 14, "z17": 20 } } }
```

**其他道路去掉路沿**（扁平风格）：

```json
{ "id": "road.local", "geometry": { "strokeWidth": 0 } }
```

**按级别显示建筑**（18 级起才显示建筑）：

```json
{ "id": "building", "geometry": { "visible": { "z3": false, "z18": true } } }
```

**加大全部文字**（保留各类文字原有的大小差异）：

```json
{ "id": "all", "label": { "fontSizeRatio": 1.2 } }
```

**图标统一染成品牌色**：

```json
{ "id": "poi", "icon": { "tintColor": "#3366FF" } }
```

## 限制

图标图片、图标位置与避让、字体、斜体、文字背景色、3D 建筑的高度、线的端点、纹理的图案。配置只能调整地图已有要素的外观和显隐，不能新增要素。

## 校验

把配置 POST 到 `https://api.map.baidu.com/custom/v4/mapstyle?ak=你的AK`，返回的 `data.warnings` 里会列出不存在的要素分类。写错的**属性名**不会出现在 `warnings` 里，需要对照「常见错误」检查，重点看三点：要素 `id` 在「要素分类」表里、属性名是本页列出的、改道路颜色分别写了六个道路等级。

## 要素分类

要素分类是规则的 `id`，用英文点分路径表示，例如 `road.highway`（高速公路）。

### 层级与匹配

共 7 个大类：`background`（背景）、`road`（道路）、`poi`（兴趣点）、`building`（建筑物）、`transit`（公共交通）、`administrative`（行政区划）、`indoor`（室内）。另有 `all` 表示全部要素。
- **上级包含它下面的全部下级**：写 `poi` 等于同时改全部兴趣点；写 `all` 等于改全部要素。
- 表里没有的 `id`，这条规则不生效，其他规则照常生效。
- 文字和图标没有单独的大类，它们是各要素自己的 `label` 和 `icon`。
- **只能配置要素实际具有的部分**，见表中「包含」一列：图标对应 `icon`，文字对应 `label`，线、面、3D 面、箭头、模型对应 `geometry`。例如 `poi.food` 只有图标和文字，给它写 `geometry` 不生效。
- 要素只在「级别」一列的范围内出现，范围外的规则看不到效果。各基础模板的级别范围略有差异，表中是并集。

### background 背景

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `background` | 背景（上级） | 图标/文字/线/面/模型 | 3-23 |
| `background.landform` | 地貌（上级：陆地、水系、绿地） | 文字/线/面 | 3-23 |
| `background.landform.land` | 陆地（上级） | 面 | 3-23 |
| `background.landform.land.base` | 陆地底面（含国外区域底面） | 面 | 3-23 |
| `background.landform.land.bare` | 裸地 | 面 | 3-10 |
| `background.landform.land.glacier` | 冰川 | 面 | 3-10 |
| `background.landform.water` | 水系（上级） | 文字/线/面 | 3-23 |
| `background.landform.water.ocean` | 海洋 | 文字/面 | 3-23 |
| `background.landform.water.lake` | 湖泊 | 文字/面 | 6-23 |
| `background.landform.water.river` | 河流 | 文字/线/面 | 3-23 |
| `background.landform.water.other` | 其他水系 | 面 | 10-23 |
| `background.landform.water.waterbody` | 水体 | 面 | 3-10 |
| `background.landform.green` | 绿地（上级） | 文字/面 | 3-23 |
| `background.landform.green.general` | 通用绿地（含景区、校园、广场等处的绿地） | 文字/面 | 5-23 |
| `background.landform.green.forest` | 森林 | 面 | 3-10 |
| `background.landform.green.shrubland` | 灌木地 | 面 | 3-10 |
| `background.landform.green.grassland` | 草地 | 面 | 3-10 |
| `background.landform.green.tundra` | 苔原 | 面 | 3-10 |
| `background.landform.green.farmland` | 耕地 | 面 | 3-10 |
| `background.landuse` | 人工用地（上级） | 文字/面 | 10-23 |
| `background.landuse.residential` | 住宅区 | 文字/面 | 10-23 |
| `background.landuse.industrial` | 工业区 | 文字/面 | 10-23 |
| `background.landuse.education` | 学校 | 文字/面 | 10-23 |
| `background.landuse.medical` | 医院 | 文字/面 | 10-23 |
| `background.landuse.shopping` | 购物 | 文字/面 | 10-23 |
| `background.landuse.scenic` | 景区 | 文字/面 | 12-23 |
| `background.landuse.entertainment` | 休闲娱乐 | 文字/面 | 10-23 |
| `background.landuse.transport` | 交通设施 | 文字/面 | 10-23 |
| `background.landuse.other` | 其他用地 | 文字/面 | 10-23 |
| `background.decoration` | 装饰要素（上级） | 图标/文字/线/面/模型 | 13-23 |
| `background.decoration.parking` | 停车场 | 线/面 | 17-23 |
| `background.decoration.scenic` | 景区装饰 | 图标/文字/线 | 13-23 |
| `background.decoration.sports` | 球场装饰 | 线/面 | 16-23 |
| `background.decoration.tree` | 树木 | 模型 | 14-23 |

### road 道路

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `road` | 道路（上级，含道路叠加要素） | 图标/文字/线/面/3D面/模型 | 6-25 |
| `road.highway` | 高速公路 | 文字/线/面 | 6-23 |
| `road.expressway` | 城市快速路 | 文字/线/面 | 6-23 |
| `road.national` | 国道 | 文字/线 | 6-23 |
| `road.provincial` | 省道（含国省道 3D 路面） | 图标/文字/线/面 | 8-23 |
| `road.county` | 县乡道 | 图标/文字/线/面 | 8-23 |
| `road.local` | 其他道路 | 图标/文字/线/面 | 8-23 |
| `road.overlay` | 道路叠加要素（上级） | 图标/文字/线/面/3D面/模型 | 10-25 |
| `road.overlay.lane_line` | 车道线 | 线 | 18-25 |
| `road.overlay.arrow` | 路面箭头 | 图标 | 18-23 |
| `road.overlay.crosswalk` | 人行横道 | 线/面 | 18-23 |
| `road.overlay.tunnel` | 隧道 | 图标 | 19-23 |
| `road.overlay.bridge` | 桥梁 | 图标/文字/线/面 | 13-23 |
| `road.overlay.guardrail` | 隔离设施 | 线/3D面 | 18-23 |
| `road.overlay.sign` | 道路标牌 | 图标/文字/模型 | 10-23 |
| `road.overlay.toll` | 收费站 | 图标/模型 | 13-23 |
| `road.overlay.lane_text` | 车道注记 | 图标/线 | 20-23 |
| `road.overlay.curb` | 路缘石 | 3D面 | 19-23 |
| `road.overlay.underpass` | 地下通道 | 线 | 18-23 |
| `road.overlay.street_lamp` | 路灯 | 模型 | 18-23 |
| `road.overlay.pier` | 桥墩 | 3D面 | 17-23 |
| `road.overlay.diversion` | 导流区 | 面 | 18-23 |
| `road.overlay.other` | 其他叠加要素 | 图标/线/3D面/模型 | 18-23 |

道路的「箭头」（行车方向箭头）只在 `classic` 模板中出现。

### poi 兴趣点

兴趣点本身是**图标和文字**，给 `poi` 写 `geometry` 只会影响少数带区域的兴趣点（景区、游乐园、教育机构的面，政府机构的线），不会改到图标。想让兴趣点图标变色、变灰，写 `icon` 的 `tintColor` / `saturation`；改文字写 `label`。

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `poi` | 兴趣点（上级） | 图标/文字/线/面 | 6-23 |
| `poi.attraction` | 景区（含博物馆、展览馆、美术馆、科技馆、图书馆、动物园等） | 图标/文字/面 | 6-23 |
| `poi.theme_park` | 游乐园 | 图标/文字/面 | 14-23 |
| `poi.business` | 写字楼 | 图标/文字 | 10-23 |
| `poi.food` | 餐饮 | 图标/文字 | 10-23 |
| `poi.hotel` | 酒店 | 图标/文字 | 13-23 |
| `poi.medical` | 医疗机构 | 图标/文字 | 13-23 |
| `poi.education` | 教育机构 | 图标/文字/线/面 | 10-23 |
| `poi.government` | 政府机构（含省级、地市级政府驻地） | 图标/文字 | 12-23 |
| `poi.sports` | 体育场馆 | 图标/文字 | 12-23 |
| `poi.entertainment` | 休闲娱乐 | 图标/文字 | 12-23 |
| `poi.services` | 生活服务 | 图标/文字 | 10-23 |
| `poi.parking` | 停车场 | 图标 | 13-23 |
| `poi.finance` | 金融机构 | 图标/文字 | 13-23 |
| `poi.auto_service` | 汽车服务 | 图标/文字 | 10-23 |
| `poi.transport` | 交通设施 | 图标/文字 | 10-23 |
| `poi.emergency` | 应急资源 | 图标/文字 | 11-23 |
| `poi.other` | 其他 | 图标/文字 | 10-23 |

### building 建筑物

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `building` | 建筑物（上级） | 图标/文字/3D面 | 17-23 |
| `building.block` | 楼块（上级） | 3D面 | 18-23 |
| `building.block.residential` | 住宅 | 3D面 | 18-23 |
| `building.block.shopping` | 购物 | 3D面 | 18-23 |
| `building.block.education` | 教育 | 3D面 | 18-23 |
| `building.block.medical` | 医院 | 3D面 | 18-23 |
| `building.block.transport` | 交通枢纽 | 3D面 | 18-23 |
| `building.block.cultural` | 人文 | 3D面 | 18-23 |
| `building.block.other` | 其他 | 3D面 | 18-23 |
| `building.annotation` | 建筑注记 | 图标/文字 | 18-23 |
| `building.attachment` | 附属要素 | 3D面 | 17-23 |

建筑只有 3D 面，改颜色直接对 `building` 写 `fillColor` 即可；描边、宽度不生效。

### transit 公共交通

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `transit` | 公共交通（上级） | 图标/文字/线/面/模型 | 10-23 |
| `transit.bus` | 公交（上级） | 图标/文字 | 12-23 |
| `transit.bus.station` | 公交站 | 图标/文字 | 12-23 |
| `transit.metro` | 地铁（上级） | 图标/文字/线/面/模型 | 12-23 |
| `transit.metro.line` | 地铁线 | 图标/文字/线 | 12-23 |
| `transit.metro.station` | 地铁站 | 图标/文字/面 | 12-23 |
| `transit.metro.entrance` | 地铁出入口 | 图标/文字/模型 | 18-23 |
| `transit.railway` | 铁路（上级） | 图标/文字/线 | 10-23 |
| `transit.railway.line` | 铁路线 | 文字/线 | 10-23 |
| `transit.railway.station` | 火车站 | 图标/文字 | 12-23 |
| `transit.aviation` | 航空（上级） | 图标/文字 | 11-23 |
| `transit.aviation.station` | 机场 | 图标/文字 | 11-23 |
| `transit.ferry` | 轮渡（上级） | 图标/文字/线 | 12-23 |
| `transit.ferry.line` | 轮渡线 | 线 | 17-23 |
| `transit.ferry.port` | 港口 | 图标/文字 | 12-23 |

### administrative 行政区划

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `administrative` | 行政区划（上级） | 图标/文字/线 | 3-23 |
| `administrative.continent` | 大洲 | 文字 | 3-5 |
| `administrative.country` | 国家（含国界线） | 图标/文字/线 | 3-23 |
| `administrative.province` | 省份（含省名、省界线） | 图标/文字/线 | 3-12 |
| `administrative.city` | 城市 | 图标/文字 | 4-13 |
| `administrative.district` | 区县 | 图标/文字 | 9-14 |
| `administrative.town` | 乡镇 | 文字 | 11-23 |
| `administrative.village` | 村庄 | 文字 | 12-23 |
| `administrative.island` | 海岛 | 图标/文字/线 | 4-23 |

国界线、省界线的样式由平台统一设定，配置里只能控制显隐；中国国界线（含未定国界、南海范围线）始终显示。

### indoor 室内

| id | 名称 | 包含 | 级别 |
|---|---|---|---|
| `indoor` | 室内（上级） | 图标/文字/线/面/3D面/模型 | 3-23 |
| `indoor.structure` | 楼层结构（上级） | 图标/线/面/3D面 | 3-23 |
| `indoor.structure.floor` | 楼层底面（含商场轮廓） | 面/3D面 | 17-23 |
| `indoor.structure.restricted` | 非开放区域 | 面 | 17-23 |
| `indoor.structure.atrium` | 中空区域（含中空护栏） | 线/面/3D面 | 17-23 |
| `indoor.structure.wall` | 墙体与柱子 | 3D面 | 17-23 |
| `indoor.structure.model` | 室内模型 | 图标/3D面 | 3-23 |
| `indoor.structure.decoration` | 装饰（跑道、喷泉等） | 面 | 17-23 |
| `indoor.shop` | 商铺（上级） | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.food` | 餐饮 | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.shopping` | 购物（含品牌门店） | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.entertainment` | 休闲娱乐 | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.services` | 生活服务（含银行） | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.medical` | 医疗服务 | 图标/文字/面/3D面 | 17-23 |
| `indoor.shop.culture` | 科教文化 | 面/3D面 | 17-23 |
| `indoor.facility` | 公共设施（上级） | 图标/文字/线/面/3D面/模型 | 17-23 |
| `indoor.facility.restroom` | 洗手间 | 图标/文字/面/3D面 | 17-23 |
| `indoor.facility.entrance` | 出入口 | 图标/文字 | 17-23 |
| `indoor.facility.vertical` | 楼梯、电梯、扶梯 | 图标/文字/线/面/3D面/模型 | 17-23 |
| `indoor.facility.medical_aid` | 医疗救助 | 面/3D面 | 17-23 |
| `indoor.facility.service` | 服务设施（服务台、ATM、母婴室等） | 图标/文字/面 | 17-23 |
| `indoor.transport` | 交通设施（候车厅、售票、安检、值机等） | 图标/文字/面/3D面 | 17-23 |
| `indoor.parking` | 停车场（上级） | 图标/文字/线/面/模型 | 15-23 |
| `indoor.parking.space` | 停车位 | 图标/文字/面/模型 | 17-23 |
| `indoor.parking.zone` | 停车分区（含充电区） | 图标/文字/面 | 17-23 |
| `indoor.parking.lane` | 场内道路（路面、车道线、导向箭头、减速带） | 图标/线/面/模型 | 15-23 |
| `indoor.label` | 室内注记 | 文字/线 | 17-23 |

室内楼层只受 `all` 和 `indoor` 下的规则影响，`road`、`poi` 等其他大类的规则不会改到室内楼层。

## 基础模板默认颜色

下表是三个模板主要要素在 14 级的默认取值，写配色时可以对照。

| 要素 | 属性 | light | dark | classic |
|---|---|---|---|---|
| `background.landform.land` | 填充 | `#FAFCFF` | `#233347` | `#FAFCFF` |
| `background.landform.water` | 填充 / 描边 | `#90DDF6` / `#9BE2FA` | `#06508E` / `#134A79` | `#90DDF6` / `#9BE2FA` |
| `background.landform.green` | 填充 / 描边 | `#C2F0C3` / `#C3F1D7` | `#176050` / `#153F47` | `#C2F0C3` / `#C3F1D7` |
| `background.landuse.residential` | 填充 | `#EEF2F5` | `#3C506D` | `#EEF2F5` |
| `road.highway` | 填充 / 描边 / 线宽 | `#8DA0BD` / `#F0F6FF` / 10 | `#6F8CB4` / `#415571` / 12 | `#FFB676` / `#F7A156` / 12 |
| `road.expressway` | 填充 / 描边 / 线宽 | `#A6BBD1` / `#F0F6FF` / 12 | `#7B8EA9` / `#415571` / 14 | `#FFD86B` / `#F6C53E` / 12 |
| `road.national` | 填充 / 描边 / 线宽 | `#8DA0BD` / `#F0F6FF` / 10 | `#6F8CB4` / `#415571` / 10 | `#FFECBA` / `#FFC982` / 8 |
| `road.provincial` | 填充 / 描边 / 线宽 | `#CAD2DE` / `#F8F9FB` / 6 | `#566B87` / `#45566D` / 8 | `#FFECBA` / `#FFC982` / 6 |
| `road.county` | 填充 / 描边 / 线宽 | `#CAD2DE` / `#F8F9FB` / 6 | `#566B87` / `#45566D` / 12 | `#FFFFFF` / `#CCCDD4` / 6 |
| `road.local` | 填充 / 描边 / 线宽 | `#DEE3EB` / `#FCFCFC` / 6 | `#566B87` / `#45566D` / 10 | `#DEE3EB` / `#FCFCFC` / 6 |
| `road.highway` 路名 | 字色 / 描边 / 字号 | `#121721` / `#FFFFFF` / 26 | `#A2B2CC` / `#11141A` / 26 | `#13161A` / `#FFFFFF` / 28 |
| `administrative.city` 文字（12 级，城市名只显示到 13 级） | 字色 / 描边 / 字号 | `#0B111D` / `#FFFFFF` / 38 | `#C8CCD7` / `#0C0D16` / 38 | `#0B111D` / `#FFFFFF` / 38 |
| `administrative.district` 文字 | 字色 / 描边 / 字号 | `#0B111D` / `#FFFFFF` / 32 | `#C8CCD7` / `#0C0D16` / 32 | `#0B111D` / `#FFFFFF` / 32 |
| `poi.food` 文字 | 字色 / 描边 / 字号 | `#D3711B` / `#FFFFFF` / 24 | `#4E5666` / `#FFFFFF` / 24 | `#D3711B` / `#FFFFFF` / 24 |
| `building`（18 级起） | 填充 | `#FAFCFF` | `#39475D` | `#FAFCFF` |
| `transit.metro.line` | 填充 / 描边 / 线宽 | `#425492` / `#FFFFFF` / 4 | `#314159` / `#181818` / 4 | `#425492` / `#FFFFFF` / 4 |

模板在不同级别上的颜色和宽度会变化。规则里写固定值，会把所有级别统一成这个值；想保留模板的级别变化，用倍率属性（`widthRatio`、`fontSizeRatio`、`scaleRatio`）或按级别取值。同一级别里一类要素可能有多种取值（例如道路编号牌和路名的文字颜色不同），表中列的是最常见的那一种。

## 常见错误

| 错误写法 | 结果 | 正确写法 |
|---|---|---|
| `"#F00"`、`"#FF000080"`、`"red"`、`"rgba(255,0,0,.5)"` | 颜色不生效 | `"#FF0000"`，透明度另写 `"fillOpacity": 0.5` |
| `"lineWidth": 4`、`"color": "#FFFFFF"`、`"fontColor": "#FFFFFF"` | 不生效 | `"width": 4`、`"fillColor"`、`label.fillColor` |
| `"width": "10"`、`"visible": "false"`、`"visible": 0` | 不生效 | `"width": 10`、`"visible": false` |
| `"fontWeight": 700` | 效果无保证 | `0` 或 `1` |
| `"id": "Road.Highway"`、`"id": "highway"` | 规则不生效 | `"id": "road.highway"` |
| 在 `road` 上写 `fillColor` | 车道线、人行横道等也被改色 | 分别写六个道路等级 |
| 线只写 `fillColor` | 描边看不出来 | 同时写 `strokeColor` |
| 给要素不具有的部分写样式，如 `poi.food` 的 `geometry` | 不生效 | 先查「要素分类」表「包含」一列 |
| 只写 `geometry.visible: false` 想把整个要素藏掉 | 只藏形状，文字、图标还在 | `geometry`、`label`、`icon` 的 `visible` 都写 `false` |
| 给国界线、省界线改颜色 | 不生效 | 只能控制显隐 |
| `{ "z7": "#FFFFFF", "color": "#000000" }`、`[{ "zoom": 7, "value": "#FFFFFF" }]` | 分级不生效 | `{ "z7": "#FFFFFF" }` |
| `sky`、`defaultView` 写在顶层 | 不生效 | 写在 `config` 下 |
| 缺少 `featureStyles` 或写成对象 | 配置无效 | 写成数组，可以为空 |
| 顶层写了 `"mode": "simple"` | 按简易配置处理，`featureStyles` 被忽略 | 删掉 `mode` |
| 混用简易配置的字段，如 `"road": { "color": ... }` | 被忽略 | 改写成 `featureStyles` 规则 |
