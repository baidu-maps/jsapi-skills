# 天空和天气系统

## 概述

MapV Three 提供完整的天空和天气模拟系统，从基础静态天空到动态大气渲染效果。所有天空类型均继承自 `EmptySky`，共享基础的光照控制能力（太阳光、环境光、时间）。天气效果由 `DynamicWeather` 实现，需要搭配天空实例使用。

```javascript
import * as mapvthree from '@baidumap/mapv-three';
import * as THREE from 'three';
```

## 默认天空与自定义天空（重要）

Engine 创建时会自动添加一个 `DefaultSky`。如果要使用 `DynamicSky`、`PhysicalSky`、`StaticSky` 等其他天空，必须在创建引擎时通过 `rendering.sky: null` 关闭默认天空，否则引擎中已存在天空，再添加新天空会在控制台警告 `you are trying to set sky, but it has already been set`，并出现天空叠加。

```javascript
const engine = new mapvthree.Engine(document.getElementById('map'), {
    rendering: {
        sky: null,                 // 关闭默认 DefaultSky
        enableAnimationLoop: true
    }
});

const sky = engine.add(new mapvthree.DynamicSky());
```

| `rendering.sky` 取值 | 行为 |
|------|------|
| 不设置（`undefined`） | 自动创建并添加 `DefaultSky` |
| `null` | 不创建天空，由开发者手动 `engine.add(...)` |
| 天空实例 | 使用传入的天空实例 |

运行时切换天空，先移除旧天空再添加新天空：

```javascript
engine.remove(engine.rendering.sky);
const newSky = engine.add(new mapvthree.DynamicSky());
```

`engine.rendering.sky` / `engine.rendering.weather` 分别返回场景中当前的天空和天气实例（没有时为 `null`）。

## 天空类型

| 类型 | 性能 | 效果 | 适用场景 |
|------|------|------|----------|
| `EmptySky` | 最佳 | 仅光照 | 不需要天空背景 |
| `DefaultSky` | 高 | 简单渐变 | 移动端/低性能设备（引擎默认天空） |
| `StaticSky` | 中 | 静态贴图 | 预设天气效果 |
| `DynamicSky` | 低 | 动态云层 | 桌面应用 |
| `PhysicalSky` | 低 | 物理大气散射 + 云层 | 追求真实大气效果的桌面应用 |

## 时间系统

所有天空类都支持时间控制（秒，从午夜 00:00 开始）：

```javascript
sky.time = 3600 * 6;      // 早上 6:00
sky.time = 3600 * 14.5;   // 下午 2:30
sky.time = 3600 * 18;     // 晚上 6:00
```

在 v1.8.0 中，`sky.time` 的 setter 会在控制台提示已废弃，内部转为设置 `engine.clock.currentTime`。因此：

- 必须先 `engine.add(sky)` 再设置 `sky.time`（setter 依赖引擎时钟）。
- 新代码推荐直接使用引擎时钟：

```javascript
// 推荐写法：通过引擎时钟控制光照时间
engine.clock.currentTime = new Date('2024-06-21T17:30:00');

// 监听天空时间变化
sky.addTimeChangedListener((time) => {
    console.log('当前时间（秒）:', time);
});
```

引擎时钟的完整配置见 [engine.md](engine.md#engineclock-时钟对象)。

## 天气预设

`clear` | `partlyCloudy` | `cloudy` | `overcast` | `foggy` | `rainy` | `snowy` | `stormy` | `thunderstorm`

## EmptySky

仅提供光照系统（太阳光 `DirectionalLight` + 环境光 `AmbientLight`），不包含天空背景。

```javascript
const sky = engine.add(new mapvthree.EmptySky({ time: 3600 * 10 }));
```

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `sunLightIntensity` | 2.2 | 太阳光强度 |
| `skyLightIntensity` | 1.2 | 环境光强度 |
| `skyLightAttenuationRatio` | 0.2 | 环境光衰减比 |
| `envLightIntensity` | 0.2 | 环境贴图强度 |

其他属性和方法（所有天空类都继承）：

| 属性/方法 | 类型 | 说明 |
|------|------|------|
| `time` | number | 当前时间（秒），见上方时间系统 |
| `sunIntensityBias` | number | 太阳光强度偏移，默认 `0` |
| `sunIntensityScale` | number | 太阳光强度缩放，默认 `0.8` |
| `sunLight` | DirectionalLight | 太阳光源对象 |
| `skyLight` | AmbientLight | 环境光对象 |
| `sunDirection` | Vector3 | 太阳方向（只读） |
| `localSunDirection` | Vector3 | 局部坐标系下的太阳方向（只读） |
| `affectWorld` | boolean | 天空是否影响场景环境反射（`EmptySky` 上只读，默认 `false`） |
| `addTimeChangedListener(fn)` | - | 添加时间变化监听，回调参数为当前时间（秒） |
| `removeTimeChangedListener(fn)` | - | 移除时间变化监听 |
| `dispose()` | - | 释放资源 |

```javascript
const sky = engine.add(new mapvthree.EmptySky());
sky.sunLightIntensity = 3.0;
sky.skyLightIntensity = 0.8;
```

## DefaultSky

简单渐变效果，是引擎的默认天空：

```javascript
const sky = engine.add(new mapvthree.DefaultSky());
sky.color = new THREE.Color(0x87ceeb);
sky.highColor = new THREE.Color(0x67ceeb);
```

| 属性 | 类型 | 说明 |
|------|------|------|
| `color` | Color | 天空基础颜色（地平线附近） |
| `highColor` | Color | 天空高处颜色（天顶方向） |
| `enablePostPass` | boolean | 是否启用天空后处理通道，默认 `true` |

修改引擎默认天空的颜色，不需要重新创建：

```javascript
const engine = new mapvthree.Engine(container);
engine.rendering.sky.color = new THREE.Color(0x0a0a2e);
engine.rendering.sky.highColor = new THREE.Color(0x000011);
```

## StaticSky

预设天气和时间效果，自动切换预烘焙纹理：

```javascript
const sky = engine.add(new mapvthree.StaticSky());
sky.time = 3600 * 17;
sky.weather = 'cloudy';
```

时间自动分段：night (18:00-06:00)、dusk (17:00-18:00)、afternoon (15:30-17:00)、default (06:00-15:30)。

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `weather` | string | `'clear'` | 天气类型，决定加载哪一组贴图 |
| `affectWorld` | boolean | `true` | 天空贴图是否影响场景环境反射 |

贴图从静态资源目录 `assets/textures/sky/` 加载，需正确配置 `MAPV_BASE_URL`（见 [initialization.md](initialization.md#静态资源配置)）。

## DynamicSky

动态大气效果和云层：

```javascript
const sky = engine.add(new mapvthree.DynamicSky());
sky.affectWorld = true;
sky.enableAtmospherePass = true;
sky.enableCloudsPass = true;
sky.cloudsCoverage = 0.6;
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `affectWorld` | boolean | `true` | 影响场景环境反射 |
| `enableAtmospherePass` | boolean | `true` | 大气层后处理 |
| `enableCloudsPass` | boolean | `true` | 体积云渲染 |
| `cloudsCoverage` | number | `0.55` | 云层覆盖率 (0-1) |
| `cloudsSpeed` | number | `1.0` | 云层移动速度 |
| `cloudDensity` | number | `1.0` | 云层密度 (0-1) |
| `cloudShapeBaseScale` | number | `1.0` | 云层形状基础缩放 |
| `cloudShapeDetailScale` | number | `1.0` | 云层形状细节缩放 |
| `cloudMarchSteps` | number | `16` | 云层渲染步进数 |
| `cloudSelfShadowSteps` | number | `5` | 云层自阴影步进数 |

其他属性：

| 属性 | 类型 | 说明 |
|------|------|------|
| `useVolumetricClouds` | boolean | 是否使用体积云，关闭可降低 GPU 开销 |
| `mixGrayFactor` | number | 天空灰度混合因子，`0` 为正常色彩，`1` 为完全灰色，用于模拟阴雨天 |
| `realtimeCapture` | boolean | 是否实时捕获环境反射贴图 |
| `clipUnderground` | boolean | 是否裁剪地平线以下的天空 |
| `cloudsBaseHeight` | number | 云层底部高度 |
| `upDirection` | Vector3 | 当前天空向上方向（只读） |

`cloudMarchSteps` / `cloudSelfShadowSteps` 越大画质越高、性能越低。

### DynamicSky 天气预设

`DynamicWeather` 切换天气时读取天空的预设参数并插值过渡。`DynamicSky` 的预设值：

| 天气类型 | 太阳光强度 | 天光强度 | 云层覆盖 | 灰度因子 |
|---------|-----------|---------|---------|---------|
| `clear` | 2.5 | 0.1 | 0 | 0 |
| `partlyCloudy` | 2.2 | 0.2 | 0.55 | 0.2 |
| `cloudy` | 0.5 | 0.5 | 0.6 | 0.5 |
| `overcast` | 0 | 0.5 | 0.8 | 0.75 |
| `foggy` | 0 | 0.5 | 0 | 1 |
| `rainy` | 0 | 0.5 | 0 | 1 |
| `snowy` | 0 | 0.5 | 0 | 1 |
| `stormy` | 0 | 0.5 | 0.8 | 1 |
| `thunderstorm` | 0 | 0.3 | 0.3 | 0.5 |

可通过 `sky.getPresetWeatherProperties('rainy')` 读取某个天气的预设。

## PhysicalSky

基于预计算大气散射的物理天空，带云层、云阴影和镜头光晕。太阳方向由 `engine.clock.currentTime` 计算。添加后会把渲染器的 tone mapping 切换为 AgX，移除时自动恢复。

```javascript
const engine = new mapvthree.Engine(container, {
    rendering: { sky: null, enableAnimationLoop: true }
});

const sky = engine.add(new mapvthree.PhysicalSky());
sky.cloudsCoverage = 0.3;
engine.clock.currentTime = new Date('2024-06-21T16:00:00');
```

| 属性 | 类型 | 说明 |
|------|------|------|
| `enableAtmospherePass` | boolean | 是否启用大气后处理 |
| `enableCloudsPass` | boolean | 是否启用云层（同时控制云阴影和云层叠加） |
| `enableCloudsShadow` | boolean | 是否启用云阴影 |
| `affectWorld` | boolean | 是否影响场景环境反射，默认 `true` |
| `cloudsCoverage` | number | 云层覆盖率 (0-1) |
| `cloudsSpeed` | number | 云层移动速度，默认 `1` |
| `windDirection` | Vector3 | 风向（影响云层移动方向） |
| `cloudsBaseHeight` | number | 云层底部高度 |
| `upDirection` | Vector3 | 当前天空向上方向（只读） |

`PhysicalSky` 的天气预设只包含 `clear` ~ `stormy` 八种，不含 `thunderstorm`；需要雷暴效果时使用 `DynamicSky`。

## DynamicWeather

配合 DynamicSky 使用，默认天气为 `partlyCloudy`，默认过渡时间 1000ms：

```javascript
const sky = engine.add(new mapvthree.DynamicSky());
const weather = engine.add(new mapvthree.DynamicWeather(sky));

weather.transitionDuration = 3000;
weather.weather = 'rainy';

weather.addWeatherChangedListener((type) => {
    console.log('天气变为:', type);
});
```

### 构造参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `sky` | DynamicSky | 是 | 关联的天空实例，天气系统通过修改它的光照、云层、灰度参数实现天气效果 |

### 天气类型

| 天气类型 | 标识 | 粒子效果 | 说明 |
|---------|------|---------|------|
| 晴天 | `clear` | 无 | 强太阳光，几乎无云 |
| 局部多云 | `partlyCloudy` | 无 | 正常光照，少量云层（默认） |
| 多云 | `cloudy` | 无 | 减弱太阳光，增加云层覆盖 |
| 阴天 | `overcast` | 无 | 无太阳光，厚云层 |
| 雾天 | `foggy` | 无 | 无太阳光，天空灰白 |
| 雨天 | `rainy` | 雨滴 | 雨滴密度 1.0，天空变灰 |
| 雪天 | `snowy` | 雪花 | 飘雪效果，天空变灰 |
| 暴雨 | `stormy` | 大雨 | 雨滴密度 4.0，厚云层 |
| 雷暴 | `thunderstorm` | 雨滴 + 闪电 | 雨滴密度 2.0，随机闪电 |

### 属性与方法

| 属性/方法 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `weather` | string | `'partlyCloudy'` | 当前天气类型，赋值即触发切换 |
| `transitionDuration` | number | `1000` | 过渡时长（毫秒），`<= 0` 时立即切换 |
| `addWeatherChangedListener(fn)` | - | - | 添加天气变化监听，回调参数为新的天气类型 |
| `removeWeatherChangedListener(fn)` | - | - | 移除天气变化监听 |

### 过渡机制

1. 读取旧天气和新天气在天空上的预设参数（`sunLightIntensity`、`skyLightIntensity`、`cloudsCoverage`、`mixGrayFactor` 等）。
2. 数值参数在 `transitionDuration` 内每帧线性插值，非数值参数直接赋值。
3. 雨、雪、闪电粒子在切换时立即创建或销毁，并跟随相机位置。

### 示例：雷暴场景

闪电效果配合泛光更明显：

```javascript
const engine = new mapvthree.Engine(container, {
    rendering: {
        sky: null,
        enableAnimationLoop: true,
        features: {
            bloom: { enabled: true, strength: 2.0, radius: 0.8 }
        }
    }
});
engine.map.lookAt([116.404, 39.915], { pitch: 80, range: 1000 });

const sky = engine.add(new mapvthree.DynamicSky());
const weather = engine.add(new mapvthree.DynamicWeather(sky));
weather.weather = 'thunderstorm';
```

### 示例：天气循环

```javascript
const weatherList = ['clear', 'partlyCloudy', 'cloudy', 'rainy', 'snowy', 'thunderstorm'];
let index = 0;
weather.transitionDuration = 3000;

setInterval(() => {
    index = (index + 1) % weatherList.length;
    weather.weather = weatherList[index];
}, 8000);
```

### 移除天气

```javascript
engine.remove(weather);   // 天空光照恢复默认值，雾效清除
engine.remove(sky);
```

## 完整示例

```javascript
const engine = new mapvthree.Engine(container, {
    rendering: { enableAnimationLoop: true, sky: null },
    map: { projection: 'ecef' }
});

const sky = engine.add(new mapvthree.DynamicSky());
sky.enableAtmospherePass = true;
sky.enableCloudsPass = true;
sky.cloudsCoverage = 0.3;

const weather = engine.add(new mapvthree.DynamicWeather(sky));
weather.weather = 'partlyCloudy';
```

## 注意事项

1. 使用 `DefaultSky` 以外的天空时，创建引擎必须设置 `rendering: { sky: null }`，或先 `engine.remove(engine.rendering.sky)`。
2. 天气粒子、闪电、云层动画依赖渲染循环，需开启 `enableAnimationLoop: true`。
3. 设置与当前相同的天气类型会被忽略，不触发过渡和监听器。
4. 天气通过修改天空参数实现。天气生效期间手动设置 `sky.sunLightIntensity`、`sky.cloudsCoverage` 等，会在下一次切换天气时被覆盖。
5. 性能：`EmptySky` / `DefaultSky` 开销最低；`StaticSky` 加载贴图后开销低；`DynamicSky` / `PhysicalSky` 开销高，`DynamicSky` 可通过 `useVolumetricClouds = false` 降低开销。暴雨（`stormy`）粒子密度最高。
6. 雷暴闪电在平面模式下效果最佳；雨雪粒子在地球（ECEF）模式下会自动按相机位置调整方向。
