/**
 * BMapVisual —— 百度地图 JSAPI 4.0（BMapGL）可视化工具包
 *
 * 把地图可视化能力封装成一行一个的函数，分三类：
 * - 特效：发光点、星点闪烁、涟漪、光柱、上升粒子、流光线、移动光点、发光轨迹、多条轨迹、电子围栏、立体体块、呼吸面、
 *   扩散圈、雷达、风场流线、雨雪天气。基于 BMap.WebGLCustomLayer，着色器已经调好。
 * - 内置图层：形状点、图标点、线、分级设色面、飞线、热力、3D 柱、网格热力柱、文字、点聚合、轨迹回放。
 *   直接用 JSAPI 内置的 PointLayer / PolylineLayer / PolygonLayer / FlyLineLayer / Heatmap / BarLayer /
 *   TextLayer / ClusterLayer / TrackLine。
 * - 交互与面板：点击弹窗、悬停提示、镜头漫游、标题 + 指标卡 / 排行榜 / 折线 / 环形 / 事件流 / 图例。
 * - 底图：用个性化地图（样式 ID 或配置 JSON），createMap 的 style 参数传入，工具包不内置底图模板。
 *
 * 约定：
 * - 坐标写 [lng, lat]（BD09 经纬度）；数据也可以是对象 {lnglat: [lng, lat], name, value, ...}，
 *   对象字段会原样带进点击回调和弹窗
 * - 颜色写 css 颜色字符串：'#00e5ff' / '#0ff' / 'rgb(0,229,255)'
 * - 每个函数返回图层对象：layer.setVisible(false) 隐藏、map.removeLayer(layer) 移除、
 *   layer.updateData(新数据) 换数据
 * - 交互参数（所有图层通用）：onClick(item, index)、popup（true 或 function）、tooltip(item, index)
 * - 依赖：页面先引入 JSAPI 4.0，再引入本文件
 */
(function (global) {
    'use strict';

    var BMap = global.BMap || global.BMapGL;
    if (!BMap) {
        throw new Error('[BMapVisual] 请先引入百度地图 JSAPI 4.0，再引入 bmap-visual.js');
    }

    // ============================== 工具函数 ==============================

    function toPoint(p) {
        return p instanceof BMap.Point ? p : new BMap.Point(p[0], p[1]);
    }

    /** 坐标统一成 [lng, lat]：支持 [lng, lat, ...]、BMap.Point、{lnglat: [lng, lat]}、{lng, lat} */
    function toLngLat(p) {
        if (p instanceof BMap.Point) {
            return [p.lng, p.lat];
        }
        if (Array.isArray(p)) {
            return [p[0], p[1]];
        }
        return p.lnglat ? [p.lnglat[0], p.lnglat[1]] : [p.lng, p.lat];
    }

    /** 点的第三个值：数组取 p[2]；对象取 height（光柱高度）或 weight（权重），都没有返回 null */
    function thirdOf(p) {
        if (Array.isArray(p)) {
            return p.length > 2 ? p[2] : null;
        }
        return p.height != null ? p.height : p.weight != null ? p.weight : null;
    }

    /** 线 / 圈统一成 [[lng, lat], ...]：支持坐标数组或 {path} / {ring} 对象 */
    function pathOf(p) {
        return Array.isArray(p) ? p : (p.path || p.ring || p.rings[0]);
    }

    /** css 颜色 → [r, g, b, a]（0~1） */
    var colorCanvas = null;
    function rgba(css) {
        if (Array.isArray(css)) {
            return css.length === 3 ? css.concat([1]) : css;
        }
        if (!colorCanvas) {
            colorCanvas = document.createElement('canvas').getContext('2d');
        }
        colorCanvas.fillStyle = '#000';
        colorCanvas.fillStyle = css;
        var v = colorCanvas.fillStyle;
        if (v[0] === '#') {
            var n = parseInt(v.slice(1), 16);
            return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1];
        }
        var m = v.match(/[\d.]+/g).map(Number);
        return [m[0] / 255, m[1] / 255, m[2] / 255, m.length > 3 ? m[3] : 1];
    }

    function rgb(css) {
        return rgba(css).slice(0, 3);
    }

    /** 取一组点的中心，作为图层 referCenter，避免 float32 精度丢失 */
    function centerOf(points) {
        if (!points.length) {
            return new BMap.Point(116.404, 39.915);
        }
        var sx = 0;
        var sy = 0;
        for (var i = 0; i < points.length; i++) {
            var ll = toLngLat(points[i]);
            sx += ll[0];
            sy += ll[1];
        }
        return new BMap.Point(sx / points.length, sy / points.length);
    }

    function pick(value, i) {
        return Array.isArray(value) ? value[i % value.length] : value;
    }

    function isPathList(p) {
        return !!p.length && ((Array.isArray(p[0]) && Array.isArray(p[0][0])) || !Array.isArray(p[0]));
    }

    function customLayer(name, center, options) {
        options.referCenter = center;
        options.onError = function (err) {
            console.error('[BMapVisual.' + name + ']', err && err.message, err);
        };
        return new BMap.WebGLCustomLayer(options);
    }

    // ============================== 交互：点击、弹窗、悬停提示 ==============================
    //
    // 所有效果统一支持三个交互参数：
    //   onClick(item, index)  点击回调；item 是传入的那条数据（数组或对象原样返回）
    //   popup                 true 自动生成弹窗；或 function(item, index) 返回 html 字符串 / {title, rows}
    //   tooltip               function(item, index) 返回悬停时显示的文字
    // 自定义着色器图层靠 CPU 拾取（屏幕像素距离），内置图层走引擎自带的离屏拾取。

    function pickState(map) {
        if (!map.__bmvPick) {
            map.__bmvPick = {targets: [], lastHit: 0};
            installPick(map, map.__bmvPick);
        }
        return map.__bmvPick;
    }

    function isInteractive(opt) {
        return !!(opt && (opt.onClick || opt.popup || opt.tooltip));
    }

    function listOf(data, kind) {
        if (kind === 'point') {
            return data;
        }
        return isPathList(data) ? data : [data];
    }

    function distToSegment(p, a, b) {
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var t = dx || dy ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy) : 0;
        t = Math.max(0, Math.min(1, t));
        var x = a.x + t * dx - p.x;
        var y = a.y + t * dy - p.y;
        return Math.sqrt(x * x + y * y);
    }

    function inRing(ll, ring) {
        var inside = false;
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            var a = toLngLat(ring[i]);
            var b = toLngLat(ring[j]);
            if ((a[1] > ll[1]) !== (b[1] > ll[1])
                && ll[0] < (b[0] - a[0]) * (ll[1] - a[1]) / (b[1] - a[1] || 1e-12) + a[0]) {
                inside = !inside;
            }
        }
        return inside;
    }

    function hitTarget(map, t, pixel, latlng) {
        var list = listOf(t.data, t.kind);
        var best = null;
        var bestD = t.tolerance;
        for (var i = 0; i < list.length; i++) {
            if (t.kind === 'polygon') {
                var rings = list[i].rings || [pathOf(list[i])];
                for (var r = 0; r < rings.length; r++) {
                    if (inRing([latlng.lng, latlng.lat], rings[r])) {
                        return {item: list[i], index: i, lnglat: [latlng.lng, latlng.lat]};
                    }
                }
                continue;
            }
            if (t.kind === 'line') {
                var path = pathOf(list[i]);
                for (var k = 1; k < path.length; k++) {
                    var d = distToSegment(pixel, map.pointToPixel(toPoint(toLngLat(path[k - 1]))),
                        map.pointToPixel(toPoint(toLngLat(path[k]))));
                    if (d <= bestD) {
                        bestD = d;
                        best = {item: list[i], index: i, lnglat: [latlng.lng, latlng.lat]};
                    }
                }
                continue;
            }
            var ll = toLngLat(list[i]);
            var px = map.pointToPixel(toPoint(ll));
            var dp = Math.sqrt(Math.pow(px.x - pixel.x, 2) + Math.pow(px.y - pixel.y, 2));
            if (dp <= bestD) {
                bestD = dp;
                best = {item: list[i], index: i, lnglat: ll};
            }
        }
        return best;
    }

    function hitAll(map, state, e, needTooltip) {
        var targets = state.targets.slice().sort(function (a, b) {
            return (b.layer.getZIndex ? b.layer.getZIndex() : 0) - (a.layer.getZIndex ? a.layer.getZIndex() : 0);
        });
        for (var i = 0; i < targets.length; i++) {
            var t = targets[i];
            if ((needTooltip && !t.opt.tooltip) || (t.layer.getVisible && !t.layer.getVisible())) {
                continue;
            }
            var hit = hitTarget(map, t, e.pixel, e.latlng || e.point);
            if (hit) {
                hit.target = t;
                return hit;
            }
        }
        return null;
    }

    function fireClick(map, opt, hit) {
        if (opt.onClick) {
            opt.onClick(hit.item, hit.index);
        }
        if (opt.popup) {
            showPopup(map, hit.lnglat, popupContent(hit.item, hit.index, opt.popup));
        }
    }

    function installPick(map, state) {
        map.addEventListener('click', function (e) {
            // 内置图层的 click 与地图 click 先后不定，推迟一拍再判断，避免刚弹出的窗口被关掉
            setTimeout(function () {
                if (Date.now() - state.lastHit < 80) {
                    return;
                }
                var hit = hitAll(map, state, e, false);
                if (hit) {
                    fireClick(map, hit.target.opt, hit);
                }
                else {
                    hidePopup(map);
                }
            }, 0);
        });
        var pending = null;
        map.addEventListener('mousemove', function (e) {
            if (pending) {
                pending = e;
                return;
            }
            pending = e;
            requestAnimationFrame(function () {
                var ev = pending;
                pending = null;
                if (Date.now() - state.lastHover < 80) {
                    return;
                }
                var hit = hitAll(map, state, ev, true);
                showTooltip(map, hit ? ev.pixel : null, hit ? hit.target.opt.tooltip(hit.item, hit.index) : '');
            });
        });
    }

    /** 自定义图层：登记 CPU 拾取目标 */
    function bindPick(map, layer, kind, data, opt, tolerance) {
        if (!isInteractive(opt)) {
            return null;
        }
        var target = {layer: layer, kind: kind, data: data, opt: opt, tolerance: opt.pickTolerance || tolerance};
        pickState(map).targets.push(target);
        return target;
    }

    /** 内置图层：开拾取并把引擎事件翻译成同一套回调；items 与要素一一对应（properties.__i 为下标） */
    function bindNative(map, layer, items, opt, lnglatOf) {
        if (!isInteractive(opt)) {
            return;
        }
        var state = pickState(map);
        var itemOf = function (e) {
            var props = e.value && (e.value.properties || (e.value.feature && e.value.feature.properties));
            var i = props && props.__i;
            return i == null ? null : {item: layer.__bmvItems[i], index: i};
        };
        layer.__bmvItems = items;
        layer.addEventListener('click', function (e) {
            var hit = itemOf(e);
            if (!hit) {
                return;
            }
            state.lastHit = Date.now();
            hit.lnglat = lnglatOf ? lnglatOf(hit.item) : [e.point.lng, e.point.lat];
            fireClick(map, opt, hit);
        });
        if (opt.tooltip) {
            layer.addEventListener('mousemove', function (e) {
                var hit = itemOf(e);
                if (hit) {
                    state.lastHover = Date.now();
                    showTooltip(map, e.pixel, opt.tooltip(hit.item, hit.index));
                }
            });
            layer.addEventListener('mouseout', function () {
                showTooltip(map, null, '');
            });
        }
    }

    var SKIP_FIELDS = {lnglat: 1, lng: 1, lat: 1, path: 1, ring: 1, rings: 1, weight: 1, __i: 1};

    function escapeHtml(v) {
        return String(v).replace(/[&<>"']/g, function (c) {
            return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'}[c];
        });
    }

    /** 弹窗内容：popup:true 时按数据字段自动生成；函数可返回 html 字符串或 {title, rows} */
    function popupContent(item, index, popup) {
        var res = typeof popup === 'function' ? popup(item, index) : null;
        if (typeof res === 'string') {
            return res;
        }
        if (!res) {
            res = {title: '', rows: []};
            if (Array.isArray(item)) {
                res.rows.push(['坐标', item[0].toFixed(4) + ', ' + item[1].toFixed(4)]);
                if (item.length > 2) {
                    res.rows.push(['数值', item[2]]);
                }
            }
            else {
                res.title = item.name || item.text || item.title || '';
                Object.keys(item).forEach(function (k) {
                    var v = item[k];
                    if (!SKIP_FIELDS[k] && k !== 'name' && k !== 'text' && k !== 'title'
                        && (typeof v === 'number' || typeof v === 'string')) {
                        res.rows.push([k, v]);
                    }
                });
            }
        }
        var rows = Array.isArray(res.rows) ? res.rows : Object.keys(res.rows || {}).map(function (k) {
            return [k, res.rows[k]];
        });
        return (res.title ? '<h4>' + escapeHtml(res.title) + '</h4>' : '')
            + rows.map(function (r) {
                return '<p><span>' + escapeHtml(r[0]) + '</span><b>'
                    + escapeHtml(typeof r[1] === 'number' ? r[1].toLocaleString('zh-CN') : r[1]) + '</b></p>';
            }).join('');
    }

    function overlayRoot(map) {
        var box = map.getContainer();
        if (getComputedStyle(box).position === 'static') {
            box.style.position = 'relative';
        }
        ensureStyle();
        return box;
    }

    /**
     * 在地图上指定位置弹出信息卡（跟随地图移动），同一时间只显示一个。
     *
     * @param {BMap.Map} map
     * @param {Array} lnglat [lng, lat]
     * @param {string} html 内容
     */
    function showPopup(map, lnglat, html) {
        hidePopup(map);
        var el = document.createElement('div');
        el.className = 'bmv-popup';
        el.innerHTML = '<i class="bmv-popup-x">×</i>' + html;
        overlayRoot(map).appendChild(el);
        el.querySelector('.bmv-popup-x').onclick = function () {
            hidePopup(map);
        };
        var pt = toPoint(lnglat);
        var state = {el: el, raf: 0};
        (function follow() {
            var px = map.pointToPixel(pt);
            el.style.transform = 'translate(' + Math.round(px.x) + 'px,' + Math.round(px.y) + 'px)'
                + ' translate(-50%, -100%)';
            state.raf = requestAnimationFrame(follow);
        })();
        map.__bmvPopup = state;
    }

    function hidePopup(map) {
        var state = map.__bmvPopup;
        if (state) {
            cancelAnimationFrame(state.raf);
            state.el.remove();
            map.__bmvPopup = null;
        }
    }

    function showTooltip(map, pixel, text) {
        var el = map.__bmvTip;
        if (!pixel || !text) {
            if (el) {
                el.style.display = 'none';
            }
            return;
        }
        if (!el) {
            el = map.__bmvTip = document.createElement('div');
            el.className = 'bmv-tip';
            overlayRoot(map).appendChild(el);
        }
        el.textContent = text;
        el.style.display = 'block';
        el.style.transform = 'translate(' + (pixel.x + 14) + 'px,' + (pixel.y + 14) + 'px)';
    }

    /** 自定义效果的收尾：填数据、加到地图、登记交互、挂 updateData */
    function finish(map, layer, fill, data, opt, kind, tolerance) {
        fill(data);
        map.addLayer(layer);
        var target = bindPick(map, layer, kind, data, opt, tolerance);
        layer.updateData = function (d) {
            fill(d);
            if (target) {
                target.data = d;
            }
            return layer;
        };
        return layer;
    }

    // ============================== 底图样式与主色 ==============================
    //
    // 底图用个性化地图（https://lbs.baidu.com/customv4/list），工具包不内置底图模板：
    // style 传编辑器里发布的样式 ID，或一份配置 JSON（简易配置 {mode: 'simple', ...} / 完整配置 {template, featureStyles}）。
    // accent 是主色，特效和面板没指定颜色时用它。

    var DEFAULT_ACCENT = '#00e5ff';

    /** 不传 style 时的底图：个性化地图的深色基础模板 */
    var DEFAULT_STYLE = {mode: 'simple', template: 'dark'};

    /** 基础模板的陆地色。样式里没写陆地色时，用它铺页面背景 */
    var TEMPLATE_LAND = {dark: '#233347', light: '#fafcff', classic: '#fafcff'};

    /** 发光效果的混合方式：深色底图 additive，浅色底图 normal（浅底上 additive 发光不明显） */
    var BLEND_GLOW = 'additive';

    function accentOf(map) {
        return map.__bmvAccent || DEFAULT_ACCENT;
    }

    /** '#rrggbb' → [r, g, b]（0~255） */
    function hexToRgb(hex) {
        var n = parseInt(hex.slice(1), 16);
        return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }

    /** style 参数统一成样式 ID 字符串或配置 JSON；也接受 setMapStyle 的写法 {styleId} / {styleJson} */
    function normalizeStyle(style) {
        if (style && typeof style === 'object' && !Array.isArray(style)) {
            if (typeof style.styleId === 'string') {
                return style.styleId;
            }
            if (style.styleJson) {
                return style.styleJson;
            }
        }
        return style || DEFAULT_STYLE;
    }

    /** 从配置 JSON 里找陆地色：简易配置取 background.land，完整配置取陆地规则的填充色；找不到返回 null */
    function landColorOf(json) {
        var color = null;
        if (json.mode === 'simple') {
            color = json.background && json.background.land;
        }
        else if (Array.isArray(json.featureStyles)) {
            // 规则越具体优先级越高，所以后查更具体的 id
            ['background.landform.land', 'background.landform.land.base'].forEach(function (id) {
                json.featureStyles.forEach(function (rule) {
                    if (rule && rule.id === id && rule.geometry && typeof rule.geometry.fillColor === 'string') {
                        color = rule.geometry.fillColor;
                    }
                });
            });
        }
        return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : null;
    }

    /**
     * 由底图样式算出配套外观：是否深色（决定发光混合方式、面板和文字配色）、页面背景色。
     * 深浅判断顺序：显式传入的 dark → 配置 JSON 里的陆地色 → 配置 JSON 的基础模板（不写即浅色）；
     * 样式 ID 看不出明暗，按深色处理。
     */
    function resolveLook(style, dark) {
        style = normalizeStyle(style);
        var json = typeof style === 'object' && !Array.isArray(style) ? style : null;
        var land = json ? landColorOf(json) : null;
        if (typeof dark !== 'boolean') {
            if (land) {
                var c = hexToRgb(land);
                dark = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 < 128;
            }
            else {
                dark = json ? json.template === 'dark' : true;
            }
        }
        return {
            style: style,
            dark: dark,
            background: land || (dark ? TEMPLATE_LAND.dark : TEMPLATE_LAND.light)
        };
    }

    /**
     * 设置底图样式，运行时换底图也用它。
     *
     * @param {BMap.Map} map
     * @param {string|Object} style 样式 ID，或个性化地图配置 JSON；不传用深色基础模板
     * @param {Object} opt
     *   accent  主色；不传保持原主色
     *   dark    底图是否深色；默认按配置 JSON 判断，样式 ID 按深色处理，浅色样式 ID 要写 false
     * @return {BMap.Map}
     */
    function setStyle(map, style, opt) {
        opt = opt || {};
        var look = resolveLook(style, opt.dark);
        BLEND_GLOW = look.dark ? 'additive' : 'normal';
        map.setMapStyle(typeof look.style === 'string' ? {styleId: look.style} : {styleJson: look.style});
        if (opt.accent) {
            map.__bmvAccent = opt.accent;
        }
        document.documentElement.style.setProperty('--bmv-accent', accentOf(map));
        document.body.style.background = look.background;
        document.body.classList.toggle('bmv-light', !look.dark);
        return map;
    }

    /**
     * 创建地图并设置底图样式。
     *
     * @param {string} id 容器元素 id
     * @param {Object} opt
     *   center   [lng, lat]，默认北京
     *   zoom     缩放级别，默认 12（全国 5，省 7，市 11，区 13，街道 16）
     *   tilt     俯仰角 0~75，默认 0；做 3D 效果（光柱、围栏）建议 50~65
     *   heading  旋转角，默认 0
     *   style    底图样式：样式 ID，或个性化地图配置 JSON；默认深色基础模板
     *   accent   主色，默认 '#00e5ff'
     *   dark     底图是否深色，见 setStyle
     * @return {BMap.Map}
     */
    function createMap(id, opt) {
        opt = opt || {};
        var look = resolveLook(opt.style, opt.dark);
        var map = new BMap.Map(id, {
            enableAdaptiveMinZoom: false,
            backgroundColor: hexToRgb(look.background).concat([255])
        });
        map.centerAndZoom(toPoint(opt.center || [116.404, 39.915]), opt.zoom == null ? 12 : opt.zoom);
        if (opt.tilt) {
            map.setTilt(opt.tilt);
        }
        if (opt.heading) {
            map.setHeading(opt.heading);
        }
        map.enableScrollWheelZoom(true);
        setStyle(map, opt.style, {accent: opt.accent || DEFAULT_ACCENT, dark: opt.dark});
        return map;
    }

    // ============================== 效果：涟漪 ==============================

    var RIPPLE_VS = [
        'attribute vec2 a_pos;',
        'attribute float a_phase;',
        'attribute vec3 a_color;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_pixelRatio;',
        'uniform float u_size;',
        'varying float v_phase;',
        'varying vec3 v_color;',
        'void main() {',
        '    v_phase = a_phase;',
        '    v_color = a_color;',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, 0.0, 1.0);',
        '    gl_PointSize = u_size * u_pixelRatio;',
        '}'
    ].join('\n');

    var RIPPLE_FS = [
        'precision mediump float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_duration;',
        'varying float v_phase;',
        'varying vec3 v_color;',
        'const int WAVES = 3;',
        'void main() {',
        '    float r = length(gl_PointCoord - 0.5) * 2.0;',
        '    if (r > 1.0) { discard; }',
        '    float p = fract(u_time / u_duration + v_phase);',
        '    float a = 0.0;',
        '    for (int i = 0; i < WAVES; i++) {',
        '        float ri = fract(p + float(i) / float(WAVES));',
        '        float fade = 1.0 - ri;',
        '        float edge = 1.0 - smoothstep(0.0, 0.07, abs(r - ri));',
        '        a += (step(r, ri) * 0.15 + edge) * fade;',
        '    }',
        '    float core = 1.0 - smoothstep(0.06, 0.1, r);',
        '    gl_FragColor = vec4(v_color, min(a + core, 1.0) * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 涟漪：点位上一圈圈往外扩散的波纹，适合标注告警点、热点、门店。
     *
     * @param {BMap.Map} map
     * @param {Array} points [[lng, lat], ...]
     * @param {Object} opt color（单色或颜色数组，按点轮流取）、size 最大直径 px（默认 60）、duration 秒（默认 2.5）
     */
    function ripple(map, points, opt) {
        opt = opt || {};
        var layer = customLayer('ripple', centerOf(points), {
            zIndex: opt.zIndex || 20,
            vertexShader: RIPPLE_VS,
            fragmentShader: RIPPLE_FS,
            uniforms: {u_size: opt.size || 60, u_duration: opt.duration || 2.5},
            renderState: {blend: 'normal'},
            animation: true,
            draw: {mode: 'POINTS'}
        });
        function fill(points) {
            var phase = [];
            var color = [];
            for (var i = 0; i < points.length; i++) {
                phase.push(Math.random());
                color.push.apply(color, rgb(pick(opt.color || '#ff5a1f', i)));
            }
            layer.setAttributes({
                a_pos: {data: points.map(toLngLat), type: 'lnglat'},
                a_phase: {data: new Float32Array(phase), size: 1},
                a_color: {data: new Float32Array(color), size: 3}
            });
        }
        return finish(map, layer, fill, points, opt, 'point', (opt.size || 60) / 3);
    }

    // ============================== 效果：呼吸发光点 ==============================

    var GLOW_VS = [
        'attribute vec2 a_pos;',
        'attribute vec4 a_color;',
        'attribute vec2 a_info;', // x：尺寸倍数，y：相位
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_pixelRatio;',
        'uniform float u_size;',
        'uniform float u_time;',
        'uniform float u_breath;',
        'varying vec4 v_color;',
        'void main() {',
        '    float b = 0.5 + 0.5 * sin(u_time * 2.2 + a_info.y * 6.2832);',
        '    v_color = vec4(a_color.rgb, a_color.a * mix(1.0, mix(0.35, 1.0, b), u_breath));',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, 0.0, 1.0);',
        '    gl_PointSize = u_size * a_info.x * mix(1.0, mix(0.8, 1.15, b), u_breath) * u_pixelRatio;',
        '}'
    ].join('\n');

    var GLOW_FS = [
        'precision mediump float;',
        'uniform float u_opacity;',
        'varying vec4 v_color;',
        'void main() {',
        '    float d = length(gl_PointCoord - 0.5) * 2.0;',
        '    if (d > 1.0) { discard; }',
        '    float core = 1.0 - smoothstep(0.0, 0.35, d);',
        '    float halo = pow(1.0 - d, 2.0) * 0.6;',
        '    vec3 c = mix(v_color.rgb, vec3(1.0), core * 0.6);',
        '    gl_FragColor = vec4(c, v_color.a * max(core, halo) * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 呼吸发光点：海量点一次画完（10 万级不卡），每个点带光晕并错峰明暗呼吸。
     *
     * @param {BMap.Map} map
     * @param {Array} points [[lng, lat], ...] 或 [[lng, lat, 权重], ...]，权重 0~1 决定大小
     * @param {Object} opt color（单色或数组）、size 直径 px（默认 14）、breath 是否呼吸（默认 true）
     */
    function glowPoints(map, points, opt) {
        opt = opt || {};
        var layer = customLayer('glowPoints', centerOf(points), {
            zIndex: opt.zIndex || 15,
            vertexShader: GLOW_VS,
            fragmentShader: GLOW_FS,
            uniforms: {u_size: opt.size || 14, u_breath: opt.breath === false ? 0 : 1},
            renderState: {blend: BLEND_GLOW},
            animation: opt.breath !== false,
            draw: {mode: 'POINTS'}
        });
        function fill(points) {
            var color = [];
            var info = [];
            for (var i = 0; i < points.length; i++) {
                var c = rgba(pick(opt.color || '#00e5ff', i));
                color.push(c[0], c[1], c[2], c[3]);
                var w3 = thirdOf(points[i]);
                var w = w3 != null ? Math.max(0.2, Math.min(1, w3)) : 1;
                info.push(0.5 + w * 0.8, Math.random());
            }
            layer.setAttributes({
                a_pos: {data: points.map(toLngLat), type: 'lnglat'},
                a_color: {data: new Float32Array(color), size: 4},
                a_info: {data: new Float32Array(info), size: 2}
            });
        }
        return finish(map, layer, fill, points, opt, 'point', (opt.size || 14) / 2 + 3);
    }

    // ============================== 效果：光柱 ==============================

    var BEAM_VS = [
        'attribute vec3 a_pos;', // xy：柱脚局部坐标，z：柱高（米）
        'attribute vec2 a_side;', // 面片横向单位方向，已乘左右符号
        'attribute vec2 a_info;', // x：0 柱脚 / 1 柱顶，y：相位
        'attribute vec3 a_color;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_unitsPerPixel;',
        'uniform float u_halfWidth;',
        'varying vec2 v_info;',
        'varying vec3 v_color;',
        'varying float v_edge;',
        'void main() {',
        '    v_info = a_info;',
        '    v_color = a_color;',
        '    v_edge = length(a_side);',
        '    vec2 p = a_pos.xy + a_side * u_halfWidth * u_unitsPerPixel;',
        '    gl_Position = u_mvpMatrix * vec4(p, a_info.x * a_pos.z, 1.0);',
        '}'
    ].join('\n');

    var BEAM_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_duration;',
        'uniform float u_trail;',
        'uniform float u_base;',
        'varying vec2 v_info;',
        'varying vec3 v_color;',
        'void main() {',
        '    float head = mod(u_time / u_duration + v_info.y, 1.0 + u_trail);',
        '    float t = head - v_info.x;',
        '    float streak = (t >= 0.0 && t <= u_trail) ? 1.0 - t / u_trail : 0.0;',
        '    float base = u_base * pow(1.0 - v_info.x, 1.5);',
        '    float a = max(streak, base);',
        '    if (a <= 0.001) { discard; }',
        '    vec3 c = mix(v_color, vec3(1.0), streak * streak * 0.5);',
        '    gl_FragColor = vec4(c, a * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 光柱：从地面竖起的发光柱，柱身渐隐，一段亮光不断往上窜。适合标注城市、站点、事件。
     *
     * @param {BMap.Map} map
     * @param {Array} points [[lng, lat], ...]；或 [[lng, lat, 高度米], ...]（第三个值 > 1）；
     *        或 [[lng, lat, 权重0~1], ...]（按权重在 height 区间内取高度）
     * @param {Object} opt
     *   color     单色或颜色数组（默认 '#00e5ff'）
     *   height    柱高（米），数字或 [最小, 最大] 随机；点里写了第三个值则以点为准。
     *             参考：街道级（zoom 15）100~400；城市级（zoom 12）800~3000；全国级（zoom 6）200000~600000
     *   width     柱宽 px（默认 4）
     *   duration  亮光一次上窜的秒数（默认 2）
     *   base      柱身常亮强度 0~1（默认 0.5），0 则只看到窜动的亮光
     *   需要地图有俯仰角（tilt 40 以上）才看得出立体感；zoom 6 以下地图强制俯视，光柱会缩成点
     */
    function beams(map, points, opt) {
        opt = opt || {};
        var trail = opt.trail || 0.35;
        var layer = customLayer('beams', centerOf(points), {
            zIndex: opt.zIndex || 30,
            vertexShader: BEAM_VS,
            fragmentShader: BEAM_FS,
            uniforms: {
                u_halfWidth: (opt.width || 4) / 2,
                u_duration: opt.duration || 2,
                u_trail: trail,
                u_base: opt.base == null ? 0.5 : opt.base
            },
            renderState: {blend: BLEND_GLOW},
            animation: true,
            draw: {mode: 'TRIANGLES'}
        });
        var QUAD = [[0, -1], [0, 1], [1, -1], [0, 1], [1, 1], [1, -1]];
        var DIRS = [[1, 0], [0, 1], [0.7071, 0.7071], [0.7071, -0.7071]];
        var h = opt.height || [800, 3000];
        function fill(points) {
            var pos = [];
            var side = [];
            var info = [];
            var color = [];
            for (var i = 0; i < points.length; i++) {
                var xy = layer.projectToLayer(toLngLat(points[i]));
                // 第三个值 > 1 当作高度（米）；0~1 当作权重，在 height 区间里插值（randomPoints 的输出即带权重）
                var w = thirdOf(points[i]);
                var lo = Array.isArray(h) ? h[0] : h * 0.4;
                var hi = Array.isArray(h) ? h[1] : h;
                var height = w > 1 ? w : w != null ? lo + w * (hi - lo)
                    : Array.isArray(h) ? lo + Math.random() * (hi - lo) : h;
                var phase = Math.random() * (1 + trail);
                var c = rgb(pick(opt.color || '#00e5ff', i));
                for (var d = 0; d < DIRS.length; d++) {
                    for (var v = 0; v < QUAD.length; v++) {
                        pos.push(xy[0], xy[1], height);
                        side.push(DIRS[d][0] * QUAD[v][1], DIRS[d][1] * QUAD[v][1]);
                        info.push(QUAD[v][0], phase);
                        color.push(c[0], c[1], c[2]);
                    }
                }
            }
            layer.setAttributes({
                a_pos: {data: new Float32Array(pos), size: 3},
                a_side: {data: new Float32Array(side), size: 2},
                a_info: {data: new Float32Array(info), size: 2},
                a_color: {data: new Float32Array(color), size: 3}
            });
        }
        return finish(map, layer, fill, points, opt, 'point', 10);
    }

    // ============================== 效果：流光线 ==============================

    var FLOW_VS = [
        'attribute vec2 a_pos;',
        'attribute vec2 a_offset;', // 斜接方向，长度 = 斜接长度 / 半宽
        'attribute vec3 a_color;',
        'attribute vec2 a_info;', // x：沿线累计长度（米），y：-1 左 / 1 右
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_unitsPerPixel;',
        'uniform float u_halfWidth;',
        'varying vec3 v_color;',
        'varying vec2 v_info;',
        'void main() {',
        '    v_color = a_color;',
        '    v_info = a_info;',
        '    vec2 p = a_pos + a_offset * u_halfWidth * u_unitsPerPixel;',
        '    gl_Position = u_mvpMatrix * vec4(p, 0.0, 1.0);',
        '}'
    ].join('\n');

    var FLOW_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_unitsPerPixel;',
        'uniform float u_halfWidth;',
        'uniform float u_gap;', // 光点 / 箭头间距 px
        'uniform float u_speed;', // 流动速度 px/s
        'uniform float u_time;',
        'uniform float u_arrow;', // 1 画箭头，0 画流动光段
        'varying vec3 v_color;',
        'varying vec2 v_info;',
        'void main() {',
        '    float px = v_info.x / u_unitsPerPixel - u_time * u_speed;',
        '    float x = mod(px, u_gap) - u_gap * 0.5;',
        '    float s = abs(v_info.y) * u_halfWidth;',
        '    float edge = 1.0 - smoothstep(u_halfWidth - 1.5, u_halfWidth, s);',
        '    float hi;',
        '    if (u_arrow > 0.5) {',
        '        float d = x + s;',
        '        hi = step(0.0, d) * step(d, 3.5) * step(s, u_halfWidth * 0.7);',
        '    } else {',
        '        float t = (x + u_gap * 0.5) / u_gap;',
        '        hi = pow(t, 3.0) * (1.0 - smoothstep(0.96, 1.0, t));',
        '    }',
        '    vec3 c = mix(v_color * 0.75, vec3(1.0), hi * 0.85);',
        '    gl_FragColor = vec4(c, (0.55 + 0.45 * hi) * edge * u_opacity);',
        '}'
    ].join('\n');

    function buildRibbon(layer, paths, colorOf, maxMiter) {
        var pos = [];
        var offset = [];
        var color = [];
        var info = [];
        var indices = [];
        var base = 0;
        paths.forEach(function (path, pi) {
            var xy = layer.projectToLayer(path.map(toLngLat));
            var n = xy.length;
            if (n < 2) {
                return;
            }
            var normals = [];
            for (var i = 0; i < n - 1; i++) {
                var dx = xy[i + 1][0] - xy[i][0];
                var dy = xy[i + 1][1] - xy[i][1];
                var len = Math.sqrt(dx * dx + dy * dy) || 1;
                normals.push([-dy / len, dx / len]);
            }
            var dist = 0;
            for (i = 0; i < n; i++) {
                if (i > 0) {
                    dist += Math.sqrt(Math.pow(xy[i][0] - xy[i - 1][0], 2) + Math.pow(xy[i][1] - xy[i - 1][1], 2));
                }
                var a = normals[Math.max(0, i - 1)];
                var b = normals[Math.min(n - 2, i)];
                var mx = a[0] + b[0];
                var my = a[1] + b[1];
                var ml = Math.sqrt(mx * mx + my * my) || 1;
                mx /= ml;
                my /= ml;
                var scale = Math.min(maxMiter || 3, 1 / Math.max(1e-3, mx * b[0] + my * b[1]));
                var c = colorOf(pi, i, n);
                for (var side = -1; side <= 1; side += 2) {
                    pos.push(xy[i][0], xy[i][1]);
                    offset.push(mx * scale * side, my * scale * side);
                    color.push(c[0], c[1], c[2]);
                    info.push(dist, side);
                }
                if (i < n - 1) {
                    var k = base + i * 2;
                    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
                }
            }
            base += n * 2;
        });
        return {
            attributes: {
                a_pos: {data: new Float32Array(pos), size: 2},
                a_offset: {data: new Float32Array(offset), size: 2},
                a_color: {data: new Float32Array(color), size: 3},
                a_info: {data: new Float32Array(info), size: 2}
            },
            indices: base > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
        };
    }

    /**
     * 流光线：沿路线不断流动的光带或箭头，适合路线、管网、交通流向。
     *
     * @param {BMap.Map} map
     * @param {Array} paths 一条线 [[lng, lat], ...] 或多条线 [[[lng, lat], ...], ...]
     * @param {Object} opt
     *   color   单色、或颜色数组（gradient: true 时沿线渐变，否则每条线轮流取一种）
     *   gradient 颜色数组沿折点渐变（默认 false）
     *   width   线宽 px（默认 8）
     *   style   'flow' 流动光段（默认）| 'arrow' 流动箭头
     *   gap     光段 / 箭头间距 px（默认 flow 120、arrow 60）
     *   speed   流速 px/s（默认 80），0 则静止
     */
    function flowLine(map, paths, opt) {
        opt = opt || {};
        var list = isPathList(paths) ? paths : [paths];
        var colors = Array.isArray(opt.color) ? opt.color : [opt.color || '#00e5ff'];
        var all = [].concat.apply([], list.map(pathOf));
        var arrow = opt.style === 'arrow';
        var layer = customLayer('flowLine', centerOf(all), {
            zIndex: opt.zIndex || 10,
            vertexShader: FLOW_VS,
            fragmentShader: FLOW_FS,
            uniforms: {
                u_halfWidth: (opt.width || 8) / 2,
                u_gap: opt.gap || (arrow ? 60 : 120),
                u_speed: opt.speed == null ? 80 : opt.speed,
                u_arrow: arrow ? 1 : 0
            },
            renderState: {blend: 'normal'},
            animation: opt.speed !== 0,
            draw: {mode: 'TRIANGLES'}
        });
        function fill(paths) {
            var list = isPathList(paths) ? paths : [paths];
            var ribbon = buildRibbon(layer, list.map(pathOf), function (pi, i, n) {
                if (opt.gradient && colors.length > 1) {
                    var t = n > 1 ? i / (n - 1) * (colors.length - 1) : 0;
                    var k = Math.min(colors.length - 2, Math.floor(t));
                    var c0 = rgb(colors[k]);
                    var c1 = rgb(colors[k + 1]);
                    var f = t - k;
                    return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f];
                }
                return rgb(colors[pi % colors.length]);
            });
            layer.setAttributes(ribbon.attributes);
            layer.setIndices(ribbon.indices);
        }
        return finish(map, layer, fill, paths, opt, 'line', (opt.width || 8) / 2 + 4);
    }

    // ============================== 效果：电子围栏 ==============================

    var WALL_VS = [
        'attribute vec2 a_pos;',
        'attribute float a_side;', // 0 墙脚 / 1 墙顶
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_height;',
        'varying float v_side;',
        'void main() {',
        '    v_side = a_side;',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, a_side * u_height, 1.0);',
        '}'
    ].join('\n');

    var WALL_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform vec3 u_color;',
        'uniform float u_flow;',
        'varying float v_side;',
        'void main() {',
        '    float body = pow(1.0 - v_side, 1.6) * 0.75;',
        '    float stripe = u_flow * smoothstep(0.75, 1.0, fract(v_side * 4.0 - u_time * 0.6)) * (1.0 - v_side) * 0.6;',
        '    float top = smoothstep(0.97, 1.0, v_side) * 0.9;',
        '    float bottom = 1.0 - smoothstep(0.0, 0.04, v_side);',
        '    float a = clamp(body + stripe + top + bottom * 0.4, 0.0, 1.0);',
        '    vec3 c = mix(u_color, vec3(1.0), (stripe + top + bottom * 0.3) * 0.5);',
        '    gl_FragColor = vec4(c, a * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 电子围栏：沿一圈边界竖起的半透明发光墙，墙上有往上流动的扫描纹。适合园区、行政区、管控区。
     *
     * @param {BMap.Map} map
     * @param {Array} rings 一圈 [[lng, lat], ...] 或多圈 [[[lng, lat], ...], ...]（会自动闭合）
     * @param {Object} opt color（默认主色）、height 墙高米（默认 300；区县级 1000~3000）、flow 扫描纹（默认 true）
     */
    function wall(map, rings, opt) {
        opt = opt || {};
        var list = isPathList(rings) ? rings : [rings];
        var all = [].concat.apply([], list.map(pathOf));
        var layer = customLayer('wall', centerOf(all), {
            zIndex: opt.zIndex || 25,
            vertexShader: WALL_VS,
            fragmentShader: WALL_FS,
            uniforms: {
                u_height: opt.height || 300,
                u_color: rgb(opt.color || accentOf(map)),
                u_flow: opt.flow === false ? 0 : 1
            },
            renderState: {blend: 'normal'},
            animation: opt.flow !== false,
            draw: {mode: 'TRIANGLES'}
        });
        function fill(rings) {
            var list = isPathList(rings) ? rings : [rings];
            var pos = [];
            var side = [];
            var indices = [];
            var base = 0;
            list.forEach(function (ring) {
                var r = pathOf(ring).map(toLngLat);
                var f = r[0];
                var l = r[r.length - 1];
                if (opt.closed !== false && (f[0] !== l[0] || f[1] !== l[1])) {
                    r.push(f);
                }
                var xy = layer.projectToLayer(r);
                for (var i = 0; i < xy.length; i++) {
                    pos.push(xy[i][0], xy[i][1], xy[i][0], xy[i][1]);
                    side.push(0, 1);
                    if (i < xy.length - 1) {
                        var b = base + i * 2;
                        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
                    }
                }
                base += xy.length * 2;
            });
            layer.setAttributes({
                a_pos: {data: new Float32Array(pos), size: 2},
                a_side: {data: new Float32Array(side), size: 1}
            });
            layer.setIndices(base > 65535 ? new Uint32Array(indices) : new Uint16Array(indices));
        }
        return finish(map, layer, fill, rings, opt, 'polygon', 0);
    }

    // ============================== 效果：扩散圈 / 雷达 ==============================

    // 每个中心画一个贴地正方形，片元里按到中心的距离、角度着色；尺寸单位是米，随地图缩放
    var DISC_VS = [
        'attribute vec2 a_center;',
        'attribute vec2 a_corner;', // [-1, 1]
        'attribute vec4 a_color;',
        'attribute float a_phase;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_radius;',
        'varying vec2 v_uv;',
        'varying vec4 v_color;',
        'varying float v_phase;',
        'void main() {',
        '    v_uv = a_corner;',
        '    v_color = a_color;',
        '    v_phase = a_phase;',
        '    gl_Position = u_mvpMatrix * vec4(a_center + a_corner * u_radius, 0.0, 1.0);',
        '}'
    ].join('\n');

    var SPREAD_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_duration;',
        'varying vec2 v_uv;',
        'varying vec4 v_color;',
        'varying float v_phase;',
        'void main() {',
        '    float r = length(v_uv);',
        '    if (r > 1.0) { discard; }',
        '    float p = fract(u_time / u_duration + v_phase);',
        '    float ring = 1.0 - smoothstep(0.0, 0.025, abs(r - p));',
        '    float fill = step(r, p) * pow(r / max(p, 0.001), 3.0) * 0.45;',
        '    float fade = 1.0 - p;',
        '    float a = (ring + fill) * fade + (1.0 - smoothstep(0.02, 0.035, r));',
        '    gl_FragColor = vec4(v_color.rgb, clamp(a, 0.0, 1.0) * v_color.a * u_opacity);',
        '}'
    ].join('\n');

    var RADAR_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_speed;',
        'varying vec2 v_uv;',
        'varying vec4 v_color;',
        'varying float v_phase;',
        'void main() {',
        '    float r = length(v_uv);',
        '    if (r > 1.0) { discard; }',
        '    float ang = atan(v_uv.y, v_uv.x);',
        '    float sweep = mod(u_time * u_speed + v_phase * 6.2832, 6.2832);',
        '    float diff = mod(sweep - ang + 6.2832, 6.2832);',
        '    float tail = pow(1.0 - clamp(diff / 1.6, 0.0, 1.0), 2.0) * 0.75;',
        '    float line = 1.0 - smoothstep(0.0, 0.03, diff);',
        '    float fr = fract(r * 4.0);',
        '    float rings = (1.0 - smoothstep(0.0, 0.04, min(fr, 1.0 - fr))) * 0.3;',
        '    float outer = 1.0 - smoothstep(0.0, 0.015, abs(r - 0.99));',
        '    float a = max(max(tail, line), max(rings, outer));',
        '    vec3 c = mix(v_color.rgb, vec3(1.0), line * 0.5);',
        '    gl_FragColor = vec4(c, a * v_color.a * u_opacity);',
        '}'
    ].join('\n');

    function discLayer(name, map, centers, opt, fs, uniforms) {
        var single = function (c) {
            return typeof c[0] === 'number' || c instanceof BMap.Point || (!Array.isArray(c) && !c.length);
        };
        var list = single(centers) ? [centers] : centers;
        var layer = customLayer(name, centerOf(list), {
            zIndex: opt.zIndex || 5,
            vertexShader: DISC_VS,
            fragmentShader: fs,
            uniforms: Object.assign({u_radius: opt.radius || 3000}, uniforms),
            renderState: {blend: 'normal'},
            animation: true,
            draw: {mode: 'TRIANGLES'}
        });
        var CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        function fill(centers) {
            var list = single(centers) ? [centers] : centers;
            var center = [];
            var corner = [];
            var color = [];
            var phase = [];
            var indices = [];
            list.forEach(function (p, i) {
                var xy = layer.projectToLayer(toLngLat(p));
                var c = rgba(pick(opt.color || accentOf(map), i));
                var ph = list.length > 1 ? Math.random() : 0;
                for (var k = 0; k < 4; k++) {
                    center.push(xy[0], xy[1]);
                    corner.push(CORNERS[k][0], CORNERS[k][1]);
                    color.push(c[0], c[1], c[2], c[3]);
                    phase.push(ph);
                }
                indices.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
            });
            layer.setAttributes({
                a_center: {data: new Float32Array(center), size: 2},
                a_corner: {data: new Float32Array(corner), size: 2},
                a_color: {data: new Float32Array(color), size: 4},
                a_phase: {data: new Float32Array(phase), size: 1}
            });
            layer.setIndices(new Uint16Array(indices));
        }
        return finish(map, layer, fill, list, opt, 'point', 16);
    }

    /**
     * 扩散圈：贴地向外扩散的大圆波，半径以米计，适合表达影响范围、辐射半径、配送圈。
     *
     * @param {BMap.Map} map
     * @param {Array} centers 一个中心 [lng, lat] 或多个 [[lng, lat], ...]
     * @param {Object} opt radius 米（默认 3000）、color、duration 秒（默认 3）
     */
    function spread(map, centers, opt) {
        opt = opt || {};
        return discLayer('spread', map, centers, opt, SPREAD_FS, {u_duration: opt.duration || 3});
    }

    /**
     * 雷达扫描：贴地旋转的扇形扫描 + 距离环，半径以米计，适合安防、监测、搜索范围。
     *
     * @param {BMap.Map} map
     * @param {Array} centers 一个中心 [lng, lat] 或多个
     * @param {Object} opt radius 米（默认 3000）、color、speed 弧度/秒（默认 1.5）
     */
    function radar(map, centers, opt) {
        opt = opt || {};
        return discLayer('radar', map, centers, opt, RADAR_FS, {u_speed: opt.speed || 1.5});
    }

    // ============================== 效果：星点闪烁 ==============================

    // 海量点一次画完：底点常亮，每个点在一轮里随机时刻闪一下（参考示例「全国点位闪烁」）
    var TWINKLE_VS = [
        'attribute vec2 a_pos;',
        'attribute vec2 a_info;', // x：尺寸倍数，y：本轮闪亮时刻 0~1
        'attribute vec3 a_color;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_pixelRatio;',
        'uniform float u_size;',
        'uniform float u_time;',
        'uniform float u_duration;',
        'varying vec4 v_color;',
        'void main() {',
        '    float age = fract(u_time / u_duration - a_info.y);',
        '    float flash = age < 0.08 ? 1.0 - age / 0.08 : 0.0;',
        '    v_color = vec4(mix(a_color, vec3(1.0), flash * 0.7), 0.55 + 0.45 * flash);',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, 0.0, 1.0);',
        '    gl_PointSize = u_size * a_info.x * (1.0 + flash * 2.5) * u_pixelRatio;',
        '}'
    ].join('\n');

    var TWINKLE_FS = [
        'precision mediump float;',
        'uniform float u_opacity;',
        'varying vec4 v_color;',
        'void main() {',
        '    float d = length(gl_PointCoord - 0.5) * 2.0;',
        '    float a = 1.0 - smoothstep(0.3, 1.0, d);',
        '    gl_FragColor = vec4(v_color.rgb, v_color.a * a * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 星点闪烁：几万到十几万个小光点，随机此起彼伏地闪亮，适合全国网点、用户分布、夜景灯光。
     *
     * @param {BMap.Map} map
     * @param {Array} points 点列表，点第三个值 0~1 为权重（越大越亮越大）
     * @param {Object} opt color（单色或数组）、size px（默认 3）、duration 一轮秒数（默认 6）
     */
    function twinkle(map, points, opt) {
        opt = opt || {};
        var layer = customLayer('twinkle', centerOf(points.slice(0, 500)), {
            zIndex: opt.zIndex || 14,
            vertexShader: TWINKLE_VS,
            fragmentShader: TWINKLE_FS,
            uniforms: {u_size: opt.size || 3, u_duration: opt.duration || 6},
            renderState: {blend: BLEND_GLOW},
            animation: true,
            draw: {mode: 'POINTS'}
        });
        function fill(points) {
            var info = new Float32Array(points.length * 2);
            var color = new Float32Array(points.length * 3);
            for (var i = 0; i < points.length; i++) {
                var w = thirdOf(points[i]);
                info[i * 2] = w != null ? 0.6 + Math.min(1, w) * 0.9 : 1;
                info[i * 2 + 1] = Math.random();
                color.set(rgb(pick(opt.color || '#ffd400', i)), i * 3);
            }
            layer.setAttributes({
                a_pos: {data: points.map(toLngLat), type: 'lnglat'},
                a_info: {data: info, size: 2},
                a_color: {data: color, size: 3}
            });
        }
        return finish(map, layer, fill, points, opt, 'point', 6);
    }

    // ============================== 效果：移动光点（车流 / 骑手 / 无人机） ==============================

    var MOVER_VS = [
        'attribute vec3 a_pos;',
        'attribute vec4 a_color;',
        'attribute float a_size;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_pixelRatio;',
        'varying vec4 v_color;',
        'void main() {',
        '    v_color = a_color;',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, 1.0);',
        '    gl_PointSize = a_size * u_pixelRatio;',
        '}'
    ].join('\n');

    var MOVER_FS = [
        'precision mediump float;',
        'uniform float u_opacity;',
        'varying vec4 v_color;',
        'void main() {',
        '    float d = length(gl_PointCoord - 0.5) * 2.0;',
        '    if (d > 1.0) { discard; }',
        '    float core = 1.0 - smoothstep(0.0, 0.45, d);',
        '    vec3 c = mix(v_color.rgb, vec3(1.0), core * 0.6);',
        '    gl_FragColor = vec4(c, v_color.a * (1.0 - smoothstep(0.5, 1.0, d) * 0.7) * u_opacity);',
        '}'
    ].join('\n');

    /** 把路径投影成局部坐标并算累计长度，供按距离取点 */
    function measurePath(layer, path) {
        var xy = layer.projectToLayer(path.map(toLngLat));
        var acc = [0];
        for (var i = 1; i < xy.length; i++) {
            acc.push(acc[i - 1] + Math.sqrt(Math.pow(xy[i][0] - xy[i - 1][0], 2)
                + Math.pow(xy[i][1] - xy[i - 1][1], 2)));
        }
        return {xy: xy, acc: acc, length: acc[acc.length - 1] || 1};
    }

    function pointAt(m, d) {
        var acc = m.acc;
        var lo = 0;
        var hi = acc.length - 1;
        while (hi - lo > 1) {
            var mid = (lo + hi) >> 1;
            if (acc[mid] <= d) {
                lo = mid;
            }
            else {
                hi = mid;
            }
        }
        var seg = acc[hi] - acc[lo] || 1;
        var f = (d - acc[lo]) / seg;
        return [m.xy[lo][0] + (m.xy[hi][0] - m.xy[lo][0]) * f, m.xy[lo][1] + (m.xy[hi][1] - m.xy[lo][1]) * f];
    }

    /**
     * 移动光点：光点带拖尾沿路线循环跑动，适合车流、骑手、地铁、无人机（设 altitude 可离地飞行）。
     *
     * @param {BMap.Map} map
     * @param {Array} paths 一条或多条路线
     * @param {Object} opt color（单色或数组，按路线轮流取）、count 每条路线光点数（默认 3）、
     *   speed 米/秒（默认 城市级合适的 300）、size px（默认 7）、trail 拖尾长度米（默认 speed 的 1.2 倍）、
     *   altitude 离地高度米（默认 0），loop 是否循环（默认 true）
     */
    function movers(map, paths, opt) {
        opt = opt || {};
        var list = isPathList(paths) ? paths : [paths];
        var TAIL = 10;
        var measured = [];
        var layer = customLayer('movers', centerOf([].concat.apply([], list.map(pathOf))), {
            zIndex: opt.zIndex || 22,
            vertexShader: MOVER_VS,
            fragmentShader: MOVER_FS,
            renderState: {blend: BLEND_GLOW},
            animation: true,
            onRender: function (ctx) {
                var speed = opt.speed || 300;
                var trail = opt.trail || speed * 1.2;
                var t = ctx.getTime();
                var count = opt.count || 3;
                var n = measured.length * count * TAIL;
                var pos = new Float32Array(n * 3);
                var color = new Float32Array(n * 4);
                var size = new Float32Array(n);
                var k = 0;
                for (var p = 0; p < measured.length; p++) {
                    var m = measured[p];
                    var c = rgb(pick(opt.color || '#00e5ff', p));
                    for (var j = 0; j < count; j++) {
                        var head = (t * speed + (j / count + m.phase) * m.length) % m.length;
                        if (opt.loop === false && t * speed > m.length) {
                            head = m.length;
                        }
                        for (var s = 0; s < TAIL; s++) {
                            var f = s / TAIL;
                            var xy = pointAt(m, Math.max(0, head - f * trail));
                            pos.set([xy[0], xy[1], opt.altitude || 0], k * 3);
                            color.set([c[0], c[1], c[2], (1 - f) * (1 - f)], k * 4);
                            size[k] = (opt.size || 7) * (1 - f * 0.6);
                            k++;
                        }
                    }
                }
                ctx.setAttribute('a_pos', {data: pos, size: 3});
                ctx.setAttribute('a_color', {data: color, size: 4});
                ctx.setAttribute('a_size', {data: size, size: 1});
                ctx.draw({mode: 'POINTS', count: n});
            }
        });
        function fill(paths) {
            var list = isPathList(paths) ? paths : [paths];
            measured = list.map(function (p) {
                var m = measurePath(layer, pathOf(p));
                m.phase = Math.random();
                return m;
            });
        }
        return finish(map, layer, fill, paths, opt, 'line', 8);
    }

    // ============================== 轨迹：发光轨迹 / 多条轨迹 / 真实道路 ==============================
    //
    // trail：一条轨迹逐步画出，带发光线头、按数值（配速 / 速度 / 心率）着色、起终点和里程标注、播放控制。
    // trails：很多条轨迹同时跑，可以“光绘”累积整条线，也可以只留彗星尾巴。
    // routePath：用 JSAPI 路线规划取真实道路坐标，让轨迹贴着路走。
    // 两个轨迹函数共用一套着色器：线头位置由时间推算，未走过的部分淡显或隐藏。

    var TRAIL_VS = [
        'attribute vec2 a_pos;',
        'attribute vec2 a_offset;',
        'attribute vec3 a_color;',
        // a_info.x：沿线累计长度，y：-1 左 / 1 右；a_path.x：本条线总长，y：起跑时间偏移（秒）
        'attribute vec2 a_info;',
        'attribute vec2 a_path;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_unitsPerPixel;',
        'uniform float u_halfWidth;',
        'uniform float u_altitude;',
        'varying vec3 v_color;',
        'varying vec2 v_info;',
        'varying vec2 v_path;',
        'void main() {',
        '    v_color = a_color;',
        '    v_info = a_info;',
        '    v_path = a_path;',
        '    vec2 p = a_pos + a_offset * u_halfWidth * u_unitsPerPixel;',
        '    gl_Position = u_mvpMatrix * vec4(p, u_altitude, 1.0);',
        '}'
    ].join('\n');

    var TRAIL_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_unitsPerPixel;',
        'uniform float u_time;',
        // u_speed：局部坐标单位 / 秒；u_rest：跑完后停留秒数
        'uniform float u_speed;',
        'uniform float u_rest;',
        'uniform float u_loop;',
        // u_core：实线占整条带宽的比例；u_tail：彗星尾长（局部单位），0 表示整条保留
        // u_ahead：未走过部分的透明度；u_glowPx：线头高亮长度（像素）
        'uniform float u_core;',
        'uniform float u_tail;',
        'uniform float u_ahead;',
        'uniform float u_glowPx;',
        'varying vec3 v_color;',
        'varying vec2 v_info;',
        'varying vec2 v_path;',
        'void main() {',
        '    float total = v_path.x;',
        '    float cyc = total / u_speed + u_rest;',
        '    float t = u_time + v_path.y;',
        '    t = u_loop > 0.5 ? mod(t, cyc) : clamp(t, 0.0, cyc);',
        '    float head = min(t * u_speed, total);',
        '    float d = v_info.x;',
        '    float s = abs(v_info.y);',
        '    float core = 1.0 - smoothstep(u_core * 0.75, u_core, s);',
        '    float halo = pow(max(0.0, 1.0 - s), 2.2) * 0.5;',
        '    float passed = step(d, head);',
        '    float behind = head - d;',
        '    float tail = u_tail > 0.0 ? clamp(1.0 - behind / u_tail, 0.0, 1.0) : 1.0;',
        '    float near = passed * exp(-behind / (u_glowPx * u_unitsPerPixel));',
        '    vec3 c = mix(v_color, vec3(1.0), near * 0.55 * core);',
        '    float a = (core * 0.92 + halo * (0.6 + near)) * passed * tail + core * u_ahead * (1.0 - passed);',
        '    if (a < 0.003) { discard; }',
        '    gl_FragColor = vec4(c, min(a, 1.0) * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 清理轨迹：去掉相距不到 minGap 米的重复点，以及原地折返的尖角点。
     * 路线规划和 GPS 数据里常有这类点，不清理的话宽线在拐角处会出现尖刺。
     */
    function cleanPath(path, minGap) {
        minGap = minGap == null ? 3 : minGap;
        var out = [];
        path.forEach(function (p) {
            if (!out.length || meters(toLngLat(out[out.length - 1]), toLngLat(p)) >= minGap) {
                out.push(p);
            }
        });
        for (var k = 0; k < 2; k++) {
            var res = out.length ? [out[0]] : [];
            for (var i = 1; i < out.length - 1; i++) {
                var a = toLngLat(res[res.length - 1]);
                var b = toLngLat(out[i]);
                var c = toLngLat(out[i + 1]);
                var v1 = [b[0] - a[0], b[1] - a[1]];
                var v2 = [c[0] - b[0], c[1] - b[1]];
                var dot = v1[0] * v2[0] + v1[1] * v2[1];
                var l = Math.sqrt((v1[0] * v1[0] + v1[1] * v1[1]) * (v2[0] * v2[0] + v2[1] * v2[1])) || 1;
                // 夹角超过约 150° 视为折返，丢掉这个点
                if (dot / l > -0.87) {
                    res.push(out[i]);
                }
            }
            if (out.length > 1) {
                res.push(out[out.length - 1]);
            }
            out = res;
        }
        return out;
    }

    /** 两点间地面距离（米），等距圆柱近似，城市尺度足够准 */
    function meters(a, b) {
        var dy = (b[1] - a[1]) * 110540;
        var dx = (b[0] - a[0]) * 111320 * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180);
        return Math.sqrt(dx * dx + dy * dy);
    }

    /** 路线上每个点的取值：opt.values，或点对象的 value 字段 */
    function valuesOf(path, opt) {
        if (opt.values) {
            return opt.values;
        }
        var v = path.map(function (p) {
            return Array.isArray(p) ? (p.length > 2 ? p[2] : null) : (p.value != null ? p.value : null);
        });
        return v.some(function (x) {
            return x != null;
        }) ? v : null;
    }

    function trailColors(map, list, opt) {
        var fixed = Array.isArray(opt.color) ? opt.color : [opt.color || accentOf(map)];
        var ramp = opt.colors ? rampOf(map, opt) : null;
        var all = [];
        var vals = list.map(function (p) {
            var v = valuesOf(pathOf(p), opt);
            if (v) {
                all = all.concat(v.filter(function (x) {
                    return x != null;
                }));
            }
            return v;
        });
        var lo = opt.min != null ? opt.min : Math.min.apply(null, all);
        var hi = opt.max != null ? opt.max : Math.max.apply(null, all);
        var useValues = all.length && (ramp || opt.colorBy !== false);
        ramp = ramp || ['#3dffb5', '#ffd400', '#ff5a1f'];
        return function (pi, i, n) {
            var v = vals[pi];
            if (useValues && v && v[i] != null) {
                return rgb(rampColor(ramp, hi > lo ? (v[i] - lo) / (hi - lo) : 0.5));
            }
            if (opt.gradient && fixed.length > 1) {
                return rgb(rampColor(fixed, n > 1 ? i / (n - 1) : 0));
            }
            return rgb(fixed[pi % fixed.length]);
        };
    }

    /** trail / trails 的公共实现：发光带 + 线头光点，共享一个可控时钟 */
    function trailCore(map, data, opt, single) {
        var list = isPathList(data) && !single ? data : [data];
        var widthPx = opt.width || (single ? 6 : 3);
        var glow = opt.glow === false ? 1 : 2.6;
        var all = [].concat.apply([], list.map(pathOf));
        var state = {
            clock: 0, last: null, rate: 1, playing: opt.autoPlay !== false,
            measured: [], speed: 1, lastCb: 0, lastFollow: 0
        };
        var ribbon = customLayer(single ? 'trail' : 'trails', centerOf(all), {
            zIndex: opt.zIndex || 21,
            vertexShader: TRAIL_VS,
            fragmentShader: TRAIL_FS,
            uniforms: {
                u_halfWidth: widthPx / 2 * glow,
                u_core: 1 / glow,
                u_rest: opt.loop === false ? 0 : (opt.rest == null ? 1.5 : opt.rest),
                u_loop: opt.loop === false ? 0 : 1,
                u_ahead: opt.ahead == null ? (single ? 0.18 : 0.06) : opt.ahead,
                u_glowPx: opt.glowLength || 80,
                u_tail: opt.__tail || 0,
                u_altitude: opt.altitude || 0
            },
            renderState: {blend: BLEND_GLOW},
            animation: true,
            onRender: function (ctx) {
                var now = ctx.getTime();
                if (state.last != null && state.playing) {
                    state.clock += Math.min(0.1, now - state.last) * state.rate;
                }
                state.last = now;
                ctx.setUniform('u_time', state.clock);
                ctx.setUniform('u_speed', state.speed);
                ctx.draw({mode: 'TRIANGLES'});
            }
        });
        var cycOf = function (m) {
            return m.length / state.speed + (opt.loop === false ? 0 : (opt.rest == null ? 1.5 : opt.rest));
        };
        var headOf = function (m) {
            var t = state.clock + m.offset;
            var cyc = cycOf(m);
            t = opt.loop === false ? Math.min(Math.max(t, 0), cyc) : ((t % cyc) + cyc) % cyc;
            return Math.min(t * state.speed, m.length);
        };
        var heads = customLayer('trailHead', centerOf(all), {
            zIndex: (opt.zIndex || 21) + 1,
            vertexShader: MOVER_VS,
            fragmentShader: MOVER_FS,
            renderState: {blend: BLEND_GLOW},
            animation: true,
            onRender: function (ctx) {
                var ms = state.measured;
                if (!ms.length || opt.head === false) {
                    return;
                }
                var size = opt.headSize || widthPx * 2.6 + 6;
                var pulse = 0.75 + 0.25 * Math.sin(ctx.getTime() * 5);
                var pos = new Float32Array(ms.length * 6);
                var color = new Float32Array(ms.length * 8);
                var sz = new Float32Array(ms.length * 2);
                ms.forEach(function (m, i) {
                    var d = headOf(m);
                    var xy = pointAt(m, d);
                    var c = m.headColor;
                    pos.set([xy[0], xy[1], opt.altitude || 0, xy[0], xy[1], opt.altitude || 0], i * 6);
                    color.set([c[0], c[1], c[2], 0.35 * pulse, c[0], c[1], c[2], 1], i * 8);
                    sz.set([size * 2.4 * pulse, size], i * 2);
                    m.headDist = d;
                    m.headXY = xy;
                });
                ctx.setAttribute('a_pos', {data: pos, size: 3});
                ctx.setAttribute('a_color', {data: color, size: 4});
                ctx.setAttribute('a_size', {data: sz, size: 1});
                ctx.draw({mode: 'POINTS', count: ms.length * 2});
                tick(ms[0]);
            }
        });
        function tick(m) {
            var now = performance.now();
            if (!single || !m.headXY) {
                return;
            }
            var ll = heads.unprojectFromLayer([m.headXY[0], m.headXY[1]]);
            if (opt.follow && now - state.lastFollow > 120) {
                state.lastFollow = now;
                map.setCenter(toPoint(ll), {noAnimation: true});
            }
            if (opt.onProgress && now - state.lastCb > 200) {
                state.lastCb = now;
                var p = m.length ? m.headDist / m.length : 0;
                var k = Math.min(m.acc.length - 1, Math.max(0, indexAt(m, m.headDist)));
                opt.onProgress({progress: p, km: Math.round(p * m.km * 100) / 100, totalKm: m.km,
                    index: k, value: m.values ? m.values[k] : null, lnglat: ll});
            }
        }
        function indexAt(m, d) {
            for (var i = 1; i < m.acc.length; i++) {
                if (m.acc[i] >= d) {
                    return i - 1;
                }
            }
            return m.acc.length - 1;
        }
        var extra = [];
        function fill(data) {
            var list = isPathList(data) && !single ? data : [data];
            list = list.map(function (p) {
                var c = cleanPath(pathOf(p));
                return Array.isArray(p) ? c : Object.assign({}, p, {path: c});
            });
            var colorOf = trailColors(map, list, opt);
            var paths = list.map(pathOf);
            state.measured = paths.map(function (p, pi) {
                var m = measurePath(ribbon, p);
                var km = 0;
                for (var i = 1; i < p.length; i++) {
                    km += meters(toLngLat(p[i - 1]), toLngLat(p[i]));
                }
                m.km = Math.round(km / 10) / 100;
                m.values = valuesOf(p, opt);
                var last = colorOf(pi, p.length - 1, p.length);
                m.headColor = opt.headColor ? rgb(opt.headColor) : last;
                return m;
            });
            var maxLen = Math.max.apply(null, state.measured.map(function (m) {
                return m.length;
            }).concat([1]));
            // 单条轨迹按 duration 跑完；多条轨迹按最长那条跑完的时间定速，短的先到
            state.speed = maxLen / (opt.duration || (single ? 20 : 8));
            state.measured.forEach(function (m) {
                m.offset = single || opt.stagger === false ? 0 : -Math.random() * cycOf(m);
            });
            var rib = buildRibbon(ribbon, paths, colorOf, 1.6);
            extra = [];
            paths.forEach(function (p, pi) {
                var m = state.measured[pi];
                for (var i = 0; i < p.length * 2; i++) {
                    extra.push(m.length, m.offset);
                }
            });
            rib.attributes.a_path = {data: new Float32Array(extra), size: 2};
            ribbon.setAttributes(rib.attributes);
            ribbon.setIndices(rib.indices);
        }
        fill(data);
        map.addLayer(ribbon);
        map.addLayer(heads);
        var target = bindPick(map, ribbon, 'line', single ? [data] : data, opt, widthPx / 2 + 4);
        var subs = [heads];
        var setVisible = ribbon.setVisible;
        ribbon.setVisible = function (v) {
            setVisible.call(ribbon, v);
            subs.forEach(function (l) {
                l.setVisible(v);
            });
            return ribbon;
        };
        ribbon.updateData = function (d) {
            fill(d);
            if (target) {
                target.data = single ? [d] : d;
            }
            return ribbon;
        };
        ribbon.play = function () {
            state.playing = true;
            return ribbon;
        };
        ribbon.pause = function () {
            state.playing = false;
            return ribbon;
        };
        ribbon.seek = function (p) {
            var m = state.measured[0];
            state.clock = m ? Math.max(0, Math.min(1, p)) * m.length / state.speed : 0;
            ribbon.triggerRepaint && ribbon.triggerRepaint();
            return ribbon;
        };
        ribbon.setRate = function (r) {
            state.rate = r;
            return ribbon;
        };
        ribbon.getTotalKm = function () {
            return state.measured.length ? state.measured[0].km : 0;
        };
        ribbon.__bmvSubs = subs;
        return ribbon;
    }

    /**
     * 发光轨迹：一条轨迹从起点逐步画出，线头发光，可按数值（配速 / 速度 / 心率）着色，
     * 自动标起点、终点和每公里里程。适合跑步骑行记录、车辆回放、配送路线、出行复盘。
     *
     * @param {BMap.Map} map
     * @param {Array} path [[lng, lat], ...]，或 [{lnglat, value}, ...]（value 用于着色）
     * @param {Object} opt
     *   color 单色或颜色数组（默认主色）；gradient 颜色数组沿线渐变
     *   values 与 path 等长的数值数组（也可写在点的 value 里），有数值时按 colors 色带着色
     *   colors 色带（默认绿 → 黄 → 红）；min / max 色带对应的数值范围（默认取数据范围）
     *   width 线宽 px（默认 6）、glow 发光（默认 true）、ahead 未走过部分透明度（默认 0.18）
     *   duration 画完一遍的秒数（默认 20）、loop 循环（默认 true）、rest 每轮结束停留秒（默认 1.5）、autoPlay（默认 true）
     *   markers 起终点标注（默认 true）、startText / endText（默认“起点”“终点”）、kmMarks 每隔几公里标一次（默认 0 不标）
     *   follow 镜头跟随线头（默认 false）、onProgress(info) 播放进度回调：{progress, km, totalKm, value, index, lnglat}
     * @return 图层，另有 play() / pause() / seek(0~1) / setRate(倍速) / getTotalKm()
     */
    function trail(map, path, opt) {
        opt = opt || {};
        var layer = trailCore(map, path, opt, true);
        var p = cleanPath(pathOf(path));
        if (opt.markers !== false && p.length > 1) {
            var s0 = toLngLat(p[0]);
            var s1 = toLngLat(p[p.length - 1]);
            var textOf = function (d) {
                return d.name;
            };
            var mark = function (lnglat, name, color) {
                var item = {lnglat: lnglat, name: name};
                layer.__bmvSubs.push(icons(map, [item], {text: textOf, color: color, zIndex: 36}));
            };
            var startText = opt.startText || '起点';
            var endText = opt.endText || '终点';
            if (meters(s0, s1) < 50) {
                // 环线起终点重合，合成一个标注，避免两个气泡互相遮挡
                mark(s0, startText + ' / ' + endText, '#3dffb5');
            }
            else {
                mark(s0, startText, '#3dffb5');
                mark(s1, endText, '#ff5a1f');
            }
        }
        if (opt.kmMarks) {
            var marks = [];
            var acc = 0;
            var next = opt.kmMarks * 1000;
            for (var i = 1; i < p.length; i++) {
                var a = toLngLat(p[i - 1]);
                var b = toLngLat(p[i]);
                var seg = meters(a, b);
                while (seg > 0 && acc + seg >= next) {
                    var f = (next - acc) / seg;
                    var at = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
                    marks.push({lnglat: at, text: (next / 1000) + ' km'});
                    next += opt.kmMarks * 1000;
                }
                acc += seg;
            }
            if (marks.length) {
                layer.__bmvSubs.push(points(map, marks, {size: 7, color: '#ffffff', zIndex: 34}));
                var labelOpt = {fontSize: 12, fontWeight: 'normal', offset: [0, -14], zIndex: 37};
                layer.__bmvSubs.push(labels(map, marks, labelOpt));
            }
        }
        return layer;
    }

    /**
     * 多条轨迹：很多条轨迹同时跑，错开起跑时间。默认“光绘”：走过的线留下来，越积越多；
     * 设 tail 只保留一段彗星尾巴。适合出租车 / 网约车车流、骑手配送、航班、迁徙、跑团热力。
     *
     * @param {BMap.Map} map
     * @param {Array} paths 多条线（坐标数组或 {path, value / values, ...}）
     * @param {Object} opt color（单色或数组，按线轮流取）、gradient、values / colors（按数值着色，同 trail）
     *   width px（默认 3）、duration 最长一条跑完的秒数（默认 8）、tail 彗星尾长（米，默认 0 整条保留）、
     *   ahead 未走过部分透明度（默认 0.06）、stagger 错开起跑（默认 true）、loop（默认 true）、head 线头光点（默认 true）、
     *   altitude 离地高度米（默认 0，航线可设几千米）
     */
    function trails(map, paths, opt) {
        opt = Object.assign({}, opt || {});
        if (opt.tail) {
            // 米 → 局部坐标单位：百度墨卡托在中纬度约为 1 / cos(纬度)
            var c = centerOf([].concat.apply([], (isPathList(paths) ? paths : [paths]).map(pathOf)));
            opt.__tail = opt.tail / Math.cos(c.lat * Math.PI / 180);
        }
        return trailCore(map, paths, opt, false);
    }

    function routeClass(mode) {
        return mode === 'driving' ? BMap.DrivingRoute : mode === 'walking' ? BMap.WalkingRoute : BMap.RidingRoute;
    }

    function searchOnce(map, Cls, a, b) {
        return new Promise(function (resolve) {
            var done = false;
            var end = function (path) {
                if (!done) {
                    done = true;
                    resolve(path);
                }
            };
            var route = new Cls(map, {
                onSearchComplete: function (res) {
                    if (route.getStatus() === global.BMAP_STATUS_SUCCESS && res && res.getNumPlans() > 0) {
                        var plan = res.getPlan(0);
                        var out = [];
                        for (var i = 0; i < plan.getNumRoutes(); i++) {
                            plan.getRoute(i).getPath().forEach(function (p) {
                                out.push([+p.lng.toFixed(6), +p.lat.toFixed(6)]);
                            });
                        }
                        end(out.length > 1 ? out : null);
                    }
                    else {
                        end(null);
                    }
                }
            });
            route.search(toPoint(a), toPoint(b));
            setTimeout(function () {
                end(null);
            }, 6000);
        });
    }

    /**
     * 真实道路坐标：用 JSAPI 路线规划把几个途经点连成一条贴着道路的路线。
     * 让轨迹、车流不再“穿楼过河”。失败的路段退回直线，不会卡住页面。
     *
     * @param {BMap.Map} map
     * @param {Array} stops 途经点 [[lng, lat], ...]，至少 2 个
     * @param {Object} opt mode 'riding' 骑行（默认）| 'walking' 步行 | 'driving' 驾车
     * @return {Promise} resolve 路线坐标 [[lng, lat], ...]
     */
    function routePath(map, stops, opt) {
        opt = opt || {};
        var Cls = routeClass(opt.mode);
        var pts = stops.map(toLngLat);
        var out = [];
        var i = 0;
        return new Promise(function (resolve) {
            (function next() {
                if (i >= pts.length - 1) {
                    resolve(cleanPath(out));
                    return;
                }
                var a = pts[i];
                var b = pts[i + 1];
                searchOnce(map, Cls, a, b).then(function (seg) {
                    seg = seg || [a, b];
                    out = out.concat(out.length ? seg.slice(1) : seg);
                    i++;
                    // 路线规划服务按 AK 限频，串行并留间隔
                    setTimeout(next, 350);
                });
            })();
        });
    }

    /**
     * 批量取真实道路：pairs 为 [[起点, 终点], ...] 或多组途经点，串行请求（服务限频），
     * 每取完一条回调 onEach(path, index)，全部完成后 resolve 路线数组。
     */
    function routePaths(map, pairs, opt) {
        opt = opt || {};
        var out = [];
        var i = 0;
        return new Promise(function (resolve) {
            (function next() {
                if (i >= pairs.length) {
                    resolve(out);
                    return;
                }
                routePath(map, pairs[i], opt).then(function (p) {
                    out.push(p);
                    if (opt.onEach) {
                        opt.onEach(p, i);
                    }
                    i++;
                    next();
                });
            })();
        });
    }

    /** 简单多边形三角剖分（耳切法，不支持洞），返回顶点下标三元组 */
    function triangulate(xy) {
        var n = xy.length;
        if (n > 3 && xy[0][0] === xy[n - 1][0] && xy[0][1] === xy[n - 1][1]) {
            n--;
        }
        var idx = [];
        var area = 0;
        for (var i = 0; i < n; i++) {
            var j = (i + 1) % n;
            area += xy[i][0] * xy[j][1] - xy[j][0] * xy[i][1];
            idx.push(i);
        }
        if (area < 0) {
            idx.reverse();
        }
        var cross = function (a, b, c) {
            return (xy[b][0] - xy[a][0]) * (xy[c][1] - xy[a][1]) - (xy[b][1] - xy[a][1]) * (xy[c][0] - xy[a][0]);
        };
        var inside = function (p, a, b, c) {
            return cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
        };
        var out = [];
        var guard = 0;
        while (idx.length > 3 && guard++ < 10000) {
            var found = false;
            for (var k = 0; k < idx.length; k++) {
                var a = idx[(k + idx.length - 1) % idx.length];
                var b = idx[k];
                var c = idx[(k + 1) % idx.length];
                if (cross(a, b, c) <= 0) {
                    continue;
                }
                var ear = true;
                for (var m = 0; m < idx.length && ear; m++) {
                    var q = idx[m];
                    if (q !== a && q !== b && q !== c && inside(q, a, b, c)) {
                        ear = false;
                    }
                }
                if (ear) {
                    out.push(a, b, c);
                    idx.splice(k, 1);
                    found = true;
                    break;
                }
            }
            if (!found) {
                break;
            }
        }
        if (idx.length === 3) {
            out.push(idx[0], idx[1], idx[2]);
        }
        return out;
    }

    // ============================== 效果：立体体块（建筑 / 地块） ==============================

    var EXTRUDE_VS = [
        'attribute vec3 a_pos;', // xy：局部坐标，z：0 底 / 1 顶
        'attribute vec4 a_info;', // x：高度米，y：0 侧面 / 1 顶面，z：入场延迟 0~1，w：亮度
        'attribute vec3 a_color;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_time;',
        'uniform float u_grow;',
        'varying vec3 v_color;',
        'varying vec3 v_info;',
        'void main() {',
        '    float g = u_grow > 0.0 ? clamp((u_time - a_info.z * 1.2) / u_grow, 0.0, 1.0) : 1.0;',
        '    g = 1.0 - pow(1.0 - g, 3.0);',
        '    v_color = a_color * a_info.w;',
        '    v_info = vec3(a_pos.z, a_info.y, a_info.x);',
        '    gl_Position = u_mvpMatrix * vec4(a_pos.xy, a_pos.z * a_info.x * g, 1.0);',
        '}'
    ].join('\n');

    var EXTRUDE_FS = [
        'precision highp float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_alpha;',
        'varying vec3 v_color;',
        'varying vec3 v_info;',
        'void main() {',
        '    if (v_info.y > 0.5) {',
        '        gl_FragColor = vec4(v_color * 1.15, u_alpha * u_opacity);',
        '        return;',
        '    }',
        '    float h = v_info.x;',
        '    float edge = smoothstep(0.94, 1.0, h);',
        '    float scan = smoothstep(0.03, 0.0, abs(fract(u_time * 0.25) - h)) * 0.6;',
        '    vec3 c = mix(v_color * (0.35 + 0.65 * h), vec3(1.0), edge * 0.6 + scan);',
        '    gl_FragColor = vec4(c, (u_alpha * (0.55 + 0.45 * h) + edge * 0.4) * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 立体体块：把多边形按高度拉伸成发光体块（侧面渐变、顶边亮线、扫描光带），可带生长入场动画。
     * 适合楼宇、地块、园区建筑、行政区立体化。
     *
     * @param {BMap.Map} map
     * @param {Array} items 一个或多个多边形：坐标圈 [[lng, lat], ...]，或 {ring, height, color, name}
     * @param {Object} opt color（默认主色，可为数组）、height 米（默认 100，可被 item.height 覆盖）、
     *   opacity 0~1（默认 0.85）、grow 生长动画秒数（默认 1.5，0 关闭）
     */
    function extrude(map, items, opt) {
        opt = opt || {};
        var list = isPathList(items) ? items : [items];
        var layer = customLayer('extrude', centerOf([].concat.apply([], list.map(pathOf))), {
            zIndex: opt.zIndex || 24,
            vertexShader: EXTRUDE_VS,
            fragmentShader: EXTRUDE_FS,
            uniforms: {u_alpha: opt.opacity || 0.85, u_grow: opt.grow == null ? 1.5 : opt.grow},
            renderState: {blend: 'normal', depthTest: true, depthWrite: true},
            animation: true,
            draw: {mode: 'TRIANGLES'}
        });
        function fill(items) {
            var list = isPathList(items) ? items : [items];
            var pos = [];
            var info = [];
            var color = [];
            var indices = [];
            var base = 0;
            list.forEach(function (it, n) {
                var xy = layer.projectToLayer(pathOf(it).map(toLngLat));
                if (xy.length > 1 && xy[0][0] === xy[xy.length - 1][0] && xy[0][1] === xy[xy.length - 1][1]) {
                    xy.pop();
                }
                var h = (!Array.isArray(it) && it.height) || opt.height || 100;
                var c = rgb((!Array.isArray(it) && it.color) || pick(opt.color || accentOf(map), n));
                var delay = Math.random();
                var lum = 0.8 + Math.random() * 0.4;
                var push = function (x, y, z, top) {
                    pos.push(x, y, z);
                    info.push(h, top, delay, lum);
                    color.push(c[0], c[1], c[2]);
                };
                for (var i = 0; i < xy.length; i++) {
                    var a = xy[i];
                    var b = xy[(i + 1) % xy.length];
                    push(a[0], a[1], 0, 0);
                    push(b[0], b[1], 0, 0);
                    push(a[0], a[1], 1, 0);
                    push(b[0], b[1], 1, 0);
                    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
                    base += 4;
                }
                triangulate(xy).forEach(function (k) {
                    push(xy[k][0], xy[k][1], 1, 1);
                    indices.push(base++);
                });
            });
            layer.setAttributes({
                a_pos: {data: new Float32Array(pos), size: 3},
                a_info: {data: new Float32Array(info), size: 4},
                a_color: {data: new Float32Array(color), size: 3}
            });
            layer.setIndices(base > 65535 ? new Uint32Array(indices) : new Uint16Array(indices));
        }
        return finish(map, layer, fill, items, opt, 'polygon', 0);
    }

    // ============================== 效果：呼吸面 ==============================

    var AREA_VS = [
        'attribute vec2 a_pos;',
        'attribute vec4 a_color;', // rgb + 相位
        'uniform mat4 u_mvpMatrix;',
        'varying vec4 v_color;',
        'void main() {',
        '    v_color = a_color;',
        '    gl_Position = u_mvpMatrix * vec4(a_pos, 0.0, 1.0);',
        '}'
    ].join('\n');

    var AREA_FS = [
        'precision mediump float;',
        'uniform float u_opacity;',
        'uniform float u_time;',
        'uniform float u_duration;',
        'uniform vec2 u_alpha;', // 最暗 / 最亮透明度
        'varying vec4 v_color;',
        'void main() {',
        '    float b = 0.5 + 0.5 * sin((u_time / u_duration + v_color.a) * 6.2832);',
        '    gl_FragColor = vec4(v_color.rgb, mix(u_alpha.x, u_alpha.y, b) * u_opacity);',
        '}'
    ].join('\n');

    /**
     * 呼吸面：区域填充按节奏明暗呼吸，并配一圈描边，适合高亮管控区、商圈、选中的行政区。
     *
     * @param {BMap.Map} map
     * @param {Array} items 一个或多个多边形（坐标圈或 {ring, color, name}）
     * @param {Object} opt color（默认主色，可为数组）、duration 呼吸周期秒（默认 3）、
     *   alpha [最暗, 最亮]（默认 [0.12, 0.45]）、strokeWidth 描边 px（默认 2，0 不描边）
     */
    function pulseArea(map, items, opt) {
        opt = opt || {};
        var list = isPathList(items) ? items : [items];
        var stroke = null;
        var layer = customLayer('pulseArea', centerOf([].concat.apply([], list.map(pathOf))), {
            zIndex: opt.zIndex || 6,
            vertexShader: AREA_VS,
            fragmentShader: AREA_FS,
            uniforms: {u_duration: opt.duration || 3, u_alpha: opt.alpha || [0.12, 0.45]},
            renderState: {blend: 'normal'},
            animation: true,
            draw: {mode: 'TRIANGLES'}
        });
        function fill(items) {
            var list = isPathList(items) ? items : [items];
            var pos = [];
            var color = [];
            var indices = [];
            var base = 0;
            list.forEach(function (it, n) {
                var xy = layer.projectToLayer(pathOf(it).map(toLngLat));
                var c = rgb((!Array.isArray(it) && it.color) || pick(opt.color || accentOf(map), n));
                var ph = list.length > 1 ? Math.random() : 0;
                xy.forEach(function (p) {
                    pos.push(p[0], p[1]);
                    color.push(c[0], c[1], c[2], ph);
                });
                triangulate(xy).forEach(function (k) {
                    indices.push(base + k);
                });
                base += xy.length;
            });
            layer.setAttributes({
                a_pos: {data: new Float32Array(pos), size: 2},
                a_color: {data: new Float32Array(color), size: 4}
            });
            layer.setIndices(base > 65535 ? new Uint32Array(indices) : new Uint16Array(indices));
            if (opt.strokeWidth !== 0) {
                var paths = list.map(function (it) {
                    var r = pathOf(it).map(toLngLat);
                    return r.concat([r[0]]);
                });
                if (stroke) {
                    stroke.updateData(paths);
                }
                else {
                    stroke = lines(map, paths, {color: opt.color || accentOf(map), width: opt.strokeWidth || 2,
                        zIndex: (opt.zIndex || 6) + 1});
                }
            }
        }
        var res = finish(map, layer, fill, items, opt, 'polygon', 0);
        layer.getStroke = function () {
            return stroke;
        };
        return res;
    }

    // ============================== 效果：上升粒子 ==============================

    var RISE_VS = [
        'attribute vec2 a_pos;', // 区域中心局部坐标
        'attribute vec4 a_seed;', // 角度、半径比、相位、速度系数
        'attribute vec3 a_color;',
        'uniform mat4 u_mvpMatrix;',
        'uniform float u_pixelRatio;',
        'uniform float u_time;',
        'uniform float u_radius;',
        'uniform float u_height;',
        'uniform float u_size;',
        'uniform float u_swirl;',
        'varying vec4 v_color;',
        'void main() {',
        '    float t = fract(u_time * 0.18 * a_seed.w + a_seed.z);',
        '    float ang = a_seed.x + t * u_swirl * 6.2832;',
        '    float r = u_radius * a_seed.y * (1.0 - t * 0.35);',
        '    vec3 p = vec3(a_pos + vec2(cos(ang), sin(ang)) * r, t * u_height);',
        '    v_color = vec4(a_color, sin(t * 3.14159));',
        '    gl_Position = u_mvpMatrix * vec4(p, 1.0);',
        '    gl_PointSize = u_size * (1.2 - t * 0.6) * u_pixelRatio;',
        '}'
    ].join('\n');

    /**
     * 上升粒子：从地面区域盘旋升起的光粒，适合表达热度升腾、能量汇聚、人流聚集。
     *
     * @param {BMap.Map} map
     * @param {Array} centers 一个中心或多个
     * @param {Object} opt radius 米（默认 500）、height 米（默认 radius×2）、count 每个中心粒子数（默认 300）、
     *   color（单色或数组）、size px（默认 4）、swirl 盘旋圈数（默认 0.6，0 为直上）
     */
    function particles(map, centers, opt) {
        opt = opt || {};
        var single = function (c) {
            return typeof c[0] === 'number' || (!Array.isArray(c) && !c.length);
        };
        var list = single(centers) ? [centers] : centers;
        var radius = opt.radius || 500;
        var layer = customLayer('particles', centerOf(list), {
            zIndex: opt.zIndex || 28,
            vertexShader: RISE_VS,
            fragmentShader: MOVER_FS,
            uniforms: {u_radius: radius, u_height: opt.height || radius * 2, u_size: opt.size || 4,
                u_swirl: opt.swirl == null ? 0.6 : opt.swirl},
            renderState: {blend: BLEND_GLOW},
            animation: true,
            draw: {mode: 'POINTS'}
        });
        function fill(centers) {
            var list = single(centers) ? [centers] : centers;
            var count = opt.count || 300;
            var pos = [];
            var seed = [];
            var color = [];
            list.forEach(function (c, n) {
                var xy = layer.projectToLayer(toLngLat(c));
                for (var i = 0; i < count; i++) {
                    var cc = rgb(pick(opt.color || accentOf(map), n * count + i));
                    pos.push(xy[0], xy[1]);
                    seed.push(Math.random() * 6.2832, Math.sqrt(Math.random()), Math.random(),
                        0.6 + Math.random() * 0.8);
                    color.push(cc[0], cc[1], cc[2]);
                }
            });
            layer.setAttributes({
                a_pos: {data: new Float32Array(pos), size: 2},
                a_seed: {data: new Float32Array(seed), size: 4},
                a_color: {data: new Float32Array(color), size: 3}
            });
        }
        return finish(map, layer, fill, list, opt, 'point', 20);
    }

    // ============================== 效果：风场流线 ==============================

    /**
     * 风场流线：大量粒子按流场漂移并留下拖尾，表达风场、洋流、人口流动趋势；
     * mode:'vortex' 为绕中心旋转的涡旋（台风、旋涡），默认 'wind' 为整体朝一个方向流动并带扰动。
     *
     * @param {BMap.Map} map
     * @param {Array} center 流场中心 [lng, lat]
     * @param {Object} opt radius 范围米（默认 20000）、mode 'wind' | 'vortex'、direction 风向度（0 向东，90 向北，默认 30）、
     *   speed 米/秒（默认 radius/6）、trail 拖尾秒数（默认 1.2）、count 粒子数（默认 1500）、color（默认主色）、size px（默认 2.5）
     */
    function windFlow(map, center, opt) {
        opt = opt || {};
        var R = opt.radius || 20000;
        var count = opt.count || 1500;
        var TAIL = 10;
        var parts = [];
        var last = 0;
        var c = rgb(opt.color || accentOf(map));
        var dir = (opt.direction == null ? 30 : opt.direction) * Math.PI / 180;
        var spawn = function (p) {
            var a = Math.random() * Math.PI * 2;
            var r = Math.sqrt(Math.random()) * R;
            p.x = Math.cos(a) * r;
            p.y = Math.sin(a) * r;
            p.life = 2 + Math.random() * 4;
            return p;
        };
        for (var i = 0; i < count; i++) {
            parts.push(spawn({}));
        }
        var field = function (x, y, t) {
            if (opt.mode === 'vortex') {
                var d = Math.sqrt(x * x + y * y) || 1;
                var inflow = 0.25;
                return [(-y / d) - inflow * x / d, (x / d) - inflow * y / d];
            }
            var n = Math.sin(x / R * 4 + t * 0.3) * Math.cos(y / R * 3 - t * 0.2);
            return [Math.cos(dir + n * 0.9), Math.sin(dir + n * 0.9)];
        };
        var layer = customLayer('windFlow', toPoint(toLngLat(center)), {
            zIndex: opt.zIndex || 16,
            vertexShader: MOVER_VS,
            fragmentShader: MOVER_FS,
            renderState: {blend: BLEND_GLOW},
            animation: true,
            onRender: function (ctx) {
                var t = ctx.getTime();
                var dt = Math.min(0.05, t - last);
                last = t;
                var speed = opt.speed || R / 6;
                var step = speed * (opt.trail || 1.2) / TAIL;
                var n = count * TAIL;
                var pos = new Float32Array(n * 3);
                var color = new Float32Array(n * 4);
                var size = new Float32Array(n);
                var k = 0;
                for (var i = 0; i < count; i++) {
                    var p = parts[i];
                    var v = field(p.x, p.y, t);
                    var s = opt.mode === 'vortex'
                        ? speed * Math.min(1, R / 3 / (Math.sqrt(p.x * p.x + p.y * p.y) + 1)) : speed;
                    p.x += v[0] * s * dt;
                    p.y += v[1] * s * dt;
                    p.life -= dt;
                    if (p.life <= 0 || p.x * p.x + p.y * p.y > R * R * 1.1
                        || (p.x * p.x + p.y * p.y < R * R * 0.0004)) {
                        spawn(p);
                    }
                    var fade = Math.min(1, p.life);
                    // 拖尾沿流场往回积分，长度与帧率无关
                    var qx = p.x;
                    var qy = p.y;
                    for (var h = 0; h < TAIL; h++) {
                        var f = h / TAIL;
                        pos.set([qx, qy, 0], k * 3);
                        var back = field(qx, qy, t);
                        var sb = s / speed;
                        qx -= back[0] * step * sb;
                        qy -= back[1] * step * sb;
                        color.set([c[0], c[1], c[2], (1 - f) * 0.8 * fade], k * 4);
                        size[k] = (opt.size || 2.5) * (1 - f * 0.5);
                        k++;
                    }
                }
                ctx.setAttribute('a_pos', {data: pos, size: 3});
                ctx.setAttribute('a_color', {data: color, size: 4});
                ctx.setAttribute('a_size', {data: size, size: 1});
                ctx.draw({mode: 'POINTS', count: n});
            }
        });
        map.addLayer(layer);
        return layer;
    }

    // ============================== 效果：天气（雨 / 雪） ==============================

    /**
     * 天气：在地图上方叠一层屏幕空间的雨或雪（不随地图移动），适合天气、灾害、氛围渲染。
     *
     * @param {BMap.Map} map
     * @param {string} type 'rain' | 'snow'
     * @param {Object} opt intensity 0~1（默认 0.6）、color（默认雨为浅蓝白、雪为白）、wind 倾斜 -1~1（默认 0.2）
     * @return {Object} {stop(), setType(type), setIntensity(v)}
     */
    function weather(map, type, opt) {
        opt = opt || {};
        var box = overlayRoot(map);
        var canvas = document.createElement('canvas');
        canvas.className = 'bmv-weather';
        box.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var drops = [];
        var intensity = opt.intensity == null ? 0.6 : opt.intensity;
        var raf = 0;
        var resize = function () {
            var dpr = window.devicePixelRatio || 1;
            canvas.width = box.clientWidth * dpr;
            canvas.height = box.clientHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        var drop = function (top) {
            return {x: Math.random() * box.clientWidth * 1.2 - box.clientWidth * 0.1,
                y: top ? -20 : Math.random() * box.clientHeight,
                z: 0.4 + Math.random() * 0.6, w: Math.random() * Math.PI * 2};
        };
        resize();
        window.addEventListener('resize', resize);
        (function frame() {
            var w = box.clientWidth;
            var h = box.clientHeight;
            var target = Math.round((type === 'snow' ? 450 : 900) * intensity * w * h / 1.5e6);
            while (drops.length < target) {
                drops.push(drop(false));
            }
            drops.length = Math.min(drops.length, target);
            ctx.clearRect(0, 0, w, h);
            var wind = opt.wind == null ? 0.2 : opt.wind;
            ctx.strokeStyle = ctx.fillStyle = opt.color || (type === 'snow' ? '#ffffff' : 'rgba(190, 220, 255, 0.7)');
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (var i = 0; i < drops.length; i++) {
                var d = drops[i];
                if (type === 'snow') {
                    d.w += 0.02;
                    d.x += Math.sin(d.w) * 0.6 + wind * 1.5 * d.z;
                    d.y += 1.2 * d.z;
                    ctx.moveTo(d.x + 2 * d.z, d.y);
                    ctx.arc(d.x, d.y, 2 * d.z, 0, Math.PI * 2);
                }
                else {
                    var len = 14 * d.z;
                    d.x += wind * 6 * d.z;
                    d.y += 16 * d.z;
                    ctx.moveTo(d.x, d.y);
                    ctx.lineTo(d.x - wind * len * 0.4, d.y - len);
                }
                if (d.y > h + 20 || d.x > w + 40 || d.x < -40) {
                    drops[i] = drop(true);
                }
            }
            if (type === 'snow') {
                ctx.globalAlpha = 0.85;
                ctx.fill();
            }
            else {
                ctx.globalAlpha = 1;
                ctx.stroke();
            }
            raf = requestAnimationFrame(frame);
        })();
        return {
            stop: function () {
                cancelAnimationFrame(raf);
                window.removeEventListener('resize', resize);
                canvas.remove();
            },
            setType: function (t) {
                type = t;
                drops = [];
            },
            setIntensity: function (v) {
                intensity = v;
            }
        };
    }

    // ============================== 内置图层的快捷封装 ==============================
    //
    // 下面这些直接用 JSAPI 4.0 内置的可视化图层（PointLayer / PolylineLayer / PolygonLayer / TextLayer /
    // FlyLineLayer / Heatmap / BarLayer / ClusterLayer / TrackLine），统一成「数据 + 少量参数」的调用方式，
    // 同样支持 onClick / popup / tooltip 与 layer.updateData(新数据)。

    /** 点列表 → GeoJSON；对象数据的字段原样带进 properties，并记下标 __i 供拾取回查 */
    function pointsToGeoJSON(points, extra) {
        return {
            type: 'FeatureCollection',
            features: points.map(function (p, i) {
                var props = Array.isArray(p) ? {} : Object.assign({}, p);
                delete props.lnglat;
                Object.assign(props, extra ? extra(p, i) : {});
                props.__i = i;
                return {type: 'Feature', properties: props, geometry: {type: 'Point', coordinates: toLngLat(p)}};
            })
        };
    }

    function linesToGeoJSON(paths) {
        var list = isPathList(paths) ? paths : [paths];
        return {
            type: 'FeatureCollection',
            features: list.map(function (p, i) {
                var props = Array.isArray(p) ? {} : Object.assign({}, p);
                delete props.path;
                props.__i = i;
                return {type: 'Feature', properties: props,
                    geometry: {type: 'LineString', coordinates: pathOf(p).map(toLngLat)}};
            })
        };
    }

    /**
     * 值或回调：参数写成 function(item, index) 时按数据逐条求值，交给内置图层的逐要素样式。
     * 数据从 holder.__bmvItems 现取，换数据后回调不会读到旧数组；fallback 用于数据还没对上的那一帧。
     */
    function perItem(value, holder, fallback) {
        if (typeof value !== 'function') {
            return value;
        }
        return function (props) {
            var it = holder.__bmvItems && holder.__bmvItems[props.__i];
            return it === undefined ? fallback : value(it, props.__i);
        };
    }

    function nativeFinish(map, layer, toData, data, opt, lnglatOf) {
        var items = data;
        layer.setData(toData(data));
        map.addLayer(layer);
        bindNative(map, layer, items, opt, lnglatOf);
        layer.updateData = function (d) {
            layer.__bmvItems = d;
            layer.setData(toData(d));
            return layer;
        };
        return layer;
    }

    /**
     * 形状点（内置 PointLayer）：圆、方、三角、菱形，大小和颜色可按数据变化，十万级点流畅。
     *
     * @param {BMap.Map} map
     * @param {Array} points 点列表（[lng, lat] 或 {lnglat, ...}）
     * @param {Object} opt shape 'circle' | 'square' | 'triangle' | 'diamond'（默认 'circle'）、size px（默认 8）、
     *   color（默认主色）、strokeColor（默认无）、strokeWidth px（默认 0）、opacity（默认 0.9）；
     *   size / color 可写成 function(item, index)
     */
    function points(map, data, opt) {
        opt = opt || {};
        var holder = {__bmvItems: data};
        var layer = new BMap.PointLayer({
            shape: opt.shape || 'circle',
            size: opt.size ? perItem(opt.size, holder, 8) : 8,
            fillColor: perItem(opt.color || accentOf(map), holder, accentOf(map)),
            fillOpacity: opt.opacity == null ? 0.9 : opt.opacity,
            strokeColor: opt.strokeColor || 'rgba(255, 255, 255, 0.8)',
            strokeWeight: opt.strokeWidth || 0,
            enablePicked: isInteractive(opt),
            renderStage: 'poi',
            zIndex: opt.zIndex || 17
        });
        var res = nativeFinish(map, layer, pointsToGeoJSON, data, opt, toLngLat);
        var upd = layer.updateData;
        layer.updateData = function (d) {
            holder.__bmvItems = d;
            return upd(d);
        };
        return res;
    }

    /** 画一个圆角文字气泡，给图标点用 */
    function bubbleCanvas(text, color, dark) {
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var font = 'bold 13px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        var probe = document.createElement('canvas').getContext('2d');
        probe.font = font;
        var w = Math.ceil(probe.measureText(text).width) + 18;
        var h = 30;
        var canvas = document.createElement('canvas');
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        var ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.fillStyle = dark ? 'rgba(8, 20, 36, 0.88)' : 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(6, 1);
        ctx.arcTo(w - 1, 1, w - 1, h - 7, 5);
        ctx.arcTo(w - 1, h - 7, 1, h - 7, 5);
        ctx.lineTo(w / 2 + 5, h - 7);
        ctx.lineTo(w / 2, h - 1);
        ctx.lineTo(w / 2 - 5, h - 7);
        ctx.arcTo(1, h - 7, 1, 1, 5);
        ctx.arcTo(1, 1, w - 1, 1, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = dark ? '#ffffff' : '#1f2a3a';
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, (h - 6) / 2);
        return {canvas: canvas, width: w, height: h};
    }

    /**
     * 图标点（内置 PointLayer 图标模式）：图片图标，或自动生成的文字气泡（标注门店名、数值）。
     *
     * @param {BMap.Map} map
     * @param {Array} data 点列表
     * @param {Object} opt icon 图片 url（与 text 二选一）、size [宽, 高] px（默认 [24, 24]）、
     *   text function(item, index) 返回气泡文字、color 气泡描边色（默认主色）
     */
    function icons(map, data, opt) {
        opt = opt || {};
        var dark = BLEND_GLOW === 'additive';
        var color = opt.color || accentOf(map);
        var cache = {};
        var holder = {__bmvItems: data};
        var textOf = function (props) {
            var it = holder.__bmvItems[props.__i];
            return it === undefined ? '' : String(opt.text(it, props.__i));
        };
        var bubble = function (props) {
            var t = textOf(props);
            return cache[t] || (cache[t] = bubbleCanvas(t, color, dark));
        };
        var layer = new BMap.PointLayer(opt.text ? {
            icon: function (props) {
                return {canvas: bubble(props).canvas, id: 'bmv_' + textOf(props)};
            },
            iconSize: function (props) {
                var b = bubble(props);
                return [b.width, b.height];
            },
            anchor: 'bottomCenter',
            enablePicked: isInteractive(opt),
            renderStage: 'poi',
            zIndex: opt.zIndex || 35
        } : {
            icon: opt.icon,
            iconSize: opt.size || [24, 24],
            anchor: opt.anchor || 'bottomCenter',
            enablePicked: isInteractive(opt),
            renderStage: 'poi',
            zIndex: opt.zIndex || 35
        });
        var res = nativeFinish(map, layer, pointsToGeoJSON, data, opt, toLngLat);
        var upd = layer.updateData;
        layer.updateData = function (d) {
            holder.__bmvItems = d;
            return upd(d);
        };
        return res;
    }

    /**
     * 线（内置 PolylineLayer）：实线、虚线、点线，颜色宽度可按数据变化，适合路网、管线、行政边界。
     *
     * @param {BMap.Map} map
     * @param {Array} paths 一条或多条线（坐标数组或 {path, ...}）
     * @param {Object} opt color（默认主色，可为 function(item, index)）、width px（默认 3，可为函数）、
     *   style 'solid' | 'dashed' | 'dotted'（默认 'solid'）、opacity（默认 1）
     */
    function lines(map, paths, opt) {
        opt = opt || {};
        var list = isPathList(paths) ? paths : [paths];
        var holder = {__bmvItems: list};
        var layer = new BMap.PolylineLayer({
            strokeColor: perItem(opt.color || accentOf(map), holder, accentOf(map)),
            strokeWeight: perItem(opt.width || 3, holder, 3),
            strokeOpacity: opt.opacity == null ? 1 : opt.opacity,
            strokeStyle: opt.style || 'solid',
            dashArray: opt.dashArray || [10, 6],
            enablePicked: isInteractive(opt),
            zIndex: opt.zIndex || 9
        });
        layer.setData(linesToGeoJSON(list));
        map.addLayer(layer);
        bindNative(map, layer, list, opt);
        layer.updateData = function (d) {
            var l = isPathList(d) ? d : [d];
            layer.__bmvItems = holder.__bmvItems = l;
            layer.setData(linesToGeoJSON(l));
            return layer;
        };
        return layer;
    }

    /** 数值 → 渐变色（colors 为 2 个以上的色标） */
    function rampColor(colors, t) {
        t = Math.max(0, Math.min(1, t));
        var x = t * (colors.length - 1);
        var k = Math.min(colors.length - 2, Math.floor(x));
        var a = rgba(colors[k]);
        var b = rgba(colors[k + 1]);
        var f = x - k;
        return 'rgba(' + [0, 1, 2].map(function (i) {
            return Math.round((a[i] + (b[i] - a[i]) * f) * 255);
        }).join(',') + ',1)';
    }

    var RAMPS = {
        tech: ['#0b3a6e', '#0f7fbf', '#00e5ff', '#9dfcff'],
        heat: ['#2b5bd7', '#3dffb5', '#ffd400', '#ff5a1f', '#ff004c'],
        cyber: ['#3a1670', '#8a2be2', '#ff3df2', '#ffc1f9'],
        green: ['#0b3d2e', '#139a6b', '#3dffb5', '#d4ffef']
    };

    function rampOf(map, opt) {
        if (Array.isArray(opt.colors)) {
            return opt.colors;
        }
        return RAMPS[opt.colors] || RAMPS.tech;
    }

    function valueRange(items) {
        var vals = items.map(function (d) {
            return +d.value || 0;
        });
        var min = Math.min.apply(null, vals);
        var max = Math.max.apply(null, vals);
        return [min, max > min ? max : min + 1];
    }

    /**
     * 分级设色面（内置 PolygonLayer）：按数值给区域上色，适合行政区指标、网格统计、地块分类。
     * 区域可以直接写行政区名（自动取边界），也可以给坐标圈。
     *
     * @param {BMap.Map} map
     * @param {Array} items [{name: '海淀区', value: 120}, ...] 或 [{ring: [[lng, lat], ...], value, name}, ...]
     * @param {Object} opt colors 色带（数组，或 'tech' | 'heat' | 'cyber' | 'green'，默认 'tech'）、
     *   color 固定色或 function(item, index)（给了就不按数值上色）、opacity（默认 0.6）、
     *   strokeColor（默认 'rgba(255,255,255,0.6)'）、strokeWidth px（默认 1）、onReady(layer) 边界取完后回调、
     *   scale 'quantile' 按排名分色（默认）| 'linear' 按数值线性分色
     */
    function choropleth(map, items, opt) {
        opt = opt || {};
        var layer = new BMap.PolygonLayer({
            fillColor: function (props) {
                return props.__color || accentOf(map);
            },
            fillOpacity: opt.opacity == null ? 0.6 : opt.opacity,
            strokeColor: opt.strokeColor || 'rgba(255, 255, 255, 0.6)',
            strokeWeight: opt.strokeWidth == null ? 1 : opt.strokeWidth,
            enablePicked: isInteractive(opt),
            zIndex: opt.zIndex || 3
        });
        map.addLayer(layer);
        bindNative(map, layer, items, opt);
        function render(items) {
            var range = valueRange(items);
            var ramp = rampOf(map, opt);
            // quantile：按排名均匀分配色带，数值差距悬殊时各区也分得开；linear：按数值线性映射
            var sorted = items.map(function (d) {
                return +d.value || 0;
            }).sort(function (a, b) {
                return a - b;
            });
            var tOf = function (v) {
                if (opt.scale === 'linear') {
                    return (v - range[0]) / (range[1] - range[0]);
                }
                return sorted.length > 1 ? sorted.indexOf(v) / (sorted.length - 1) : 1;
            };
            layer.__bmvItems = items;
            // 颜色在这里算好写进 properties，图层样式回调只读它，换数据时不会读到旧数组
            layer.setData({type: 'FeatureCollection', features: items.map(function (it, i) {
                var color = opt.color ? (typeof opt.color === 'function' ? opt.color(it, i) : opt.color)
                    : rampColor(ramp, tOf(+it.value || 0));
                var props = Object.assign({}, it, {__i: i, __color: color});
                delete props.ring;
                delete props.rings;
                delete props.__rings;
                return {type: 'Feature', properties: props, geometry: {type: 'MultiPolygon',
                    coordinates: it.__rings.map(function (r) {
                        return [r.map(toLngLat)];
                    })}};
            })});
            layer.__bmvRings = items.map(function (it) {
                return it.__rings;
            });
            if (opt.onReady) {
                opt.onReady(layer);
            }
        }
        function load(items) {
            var left = 0;
            items.forEach(function (it) {
                if (it.ring || it.rings) {
                    it.__rings = it.rings || [it.ring];
                    return;
                }
                left++;
                boundary(it.name, function (rings) {
                    it.__rings = rings;
                    if (--left === 0) {
                        render(items);
                    }
                });
            });
            if (!left) {
                render(items);
            }
        }
        load(items);
        layer.updateData = function (d) {
            load(d);
            return layer;
        };
        return layer;
    }

    /**
     * 飞线（内置 FlyLineLayer）：起终点抬升弧线 + 流动光点；mode:'path' 时光点沿给定的多点路径流动。
     *
     * @param {BMap.Map} map
     * @param {Array} pairs arc 模式：[[起点, 终点], ...]；path 模式：多条路径
     * @param {Object} opt color（单色）、width（默认 3）、duration 秒（默认 3）、arcHeight（默认 0.3）、curvature（默认 0.15）、
     *   mode 'arc' | 'path'（默认 'arc'）、interval、trailLength、baseOpacity
     */
    function flyLines(map, pairs, opt) {
        opt = opt || {};
        var dark = BLEND_GLOW === 'additive';
        var layer = new BMap.FlyLineLayer({
            mode: opt.mode || 'arc',
            strokeColor: opt.color || (dark ? 'rgba(255, 196, 70, 0.95)' : 'rgba(42, 108, 246, 0.9)'),
            strokeWeight: opt.width || 3,
            duration: opt.duration || 3,
            interval: opt.interval || 0.5,
            trailLength: opt.trailLength || 0.6,
            baseOpacity: opt.baseOpacity == null ? 0.25 : opt.baseOpacity,
            arcHeight: opt.arcHeight == null ? (opt.mode === 'path' ? 0 : 0.3) : opt.arcHeight,
            curvature: opt.curvature == null ? 0.15 : opt.curvature,
            blend: dark ? 'lighter' : 'default',
            zIndex: opt.zIndex || 12
        });
        var toData = function (pairs) {
            return {type: 'FeatureCollection', features: pairs.map(function (p) {
                return {
                    type: 'Feature',
                    properties: {},
                    geometry: {type: 'LineString', coordinates: pathOf(p).map(toLngLat)}
                };
            })};
        };
        map.addLayer(layer);
        layer.setData(toData(pairs));
        // 飞线图层本身不接拾取，交互按线做 CPU 拾取
        bindPick(map, layer, 'line', pairs, opt, 8);
        layer.updateData = function (d) {
            layer.setData(toData(d));
            return layer;
        };
        return layer;
    }

    /**
     * 热力图（内置 Heatmap）。
     *
     * @param {BMap.Map} map
     * @param {Array} points [[lng, lat, 权重], ...] 或 {lnglat, weight}，权重缺省为 1
     * @param {Object} opt radius px（默认 25）、max 权重上限（默认按点数估算）、opacity（默认 0.75）、gradient、unit 'px' | 'm'
     */
    function heat(map, points, opt) {
        opt = opt || {};
        var maxOf = function (points) {
            // 热力是叠加强度，max 取单点最大权重会让密集区整片饱和成红色，按点数开方放大
            return opt.max || points.reduce(function (m, p) {
                var w = thirdOf(p);
                return Math.max(m, w == null ? 1 : w);
            }, 0) * Math.max(4, Math.sqrt(points.length) * 1.5);
        };
        var layer = new BMap.Heatmap({
            size: opt.radius || 25,
            unit: opt.unit || 'px',
            max: maxOf(points),
            min: 0,
            weightField: 'count',
            opacity: opt.opacity || 0.75,
            gradient: opt.gradient || {0.2: 'rgba(0,80,255,1)', 0.45: 'rgba(0,229,255,1)', 0.65: 'rgba(80,255,120,1)',
                0.85: 'rgba(255,220,0,1)', 1.0: 'rgba(255,60,30,1)'},
            zIndex: opt.zIndex || 4
        });
        var toData = function (points) {
            return pointsToGeoJSON(points, function (p) {
                var w = thirdOf(p);
                return {count: w == null ? 1 : w};
            });
        };
        map.addLayer(layer);
        layer.setData(toData(points));
        layer.updateData = function (d) {
            layer.setOptions({max: maxOf(d)});
            layer.setData(toData(d));
            return layer;
        };
        return layer;
    }

    /**
     * 3D 柱状图（内置 BarLayer），柱高按数值自动换算；value 写成数组即为分段堆叠柱。
     *
     * @param {BMap.Map} map
     * @param {Array} items [{lnglat: [lng, lat], value: 数值或数组, name: '名称'}, ...]
     * @param {Object} opt color（单色；堆叠时为颜色数组；也可为 function(item, index)）、size 柱宽米（默认 1500）、
     *   maxHeight 最高柱米（默认 20000）、edgeCount 棱数（默认 4）
     */
    function bars(map, items, opt) {
        opt = opt || {};
        var total = function (d) {
            return Array.isArray(d.value) ? d.value.reduce(function (s, v) {
                return s + v;
            }, 0) : d.value;
        };
        var layer = new BMap.BarLayer({
            renderStage: 'poi',
            color: typeof opt.color === 'function' ? undefined : (opt.color || accentOf(map)),
            size: opt.size || 1500,
            edgeCount: opt.edgeCount || 4,
            zIndex: opt.zIndex || 18
        });
        var toData = function (items) {
            var maxV = items.reduce(function (m, d) {
                return Math.max(m, total(d));
            }, 0) || 1;
            var maxH = opt.maxHeight || 20000;
            return {
                type: 'FeatureCollection',
                features: items.map(function (d, i) {
                    var props = {name: d.name, value: d.value, height: total(d) / maxV * maxH};
                    if (typeof opt.color === 'function') {
                        props.color = opt.color(d, i);
                    }
                    else if (d.color) {
                        props.color = d.color;
                    }
                    return {type: 'Feature', properties: props, geometry: {type: 'Point', coordinates: toLngLat(d)}};
                })
            };
        };
        layer.setData(toData(items));
        map.addLayer(layer);
        // BarLayer 不接拾取，交互按柱脚做 CPU 拾取
        var target = bindPick(map, layer, 'point', items, opt, 18);
        layer.updateData = function (d) {
            layer.setData(toData(d));
            if (target) {
                target.data = d;
            }
            return layer;
        };
        return layer;
    }

    /**
     * 网格热力柱：把大量点按方格聚合，每格一根柱子，高度和颜色都表示密度（参考示例「热力柱和热力点」）。
     *
     * @param {BMap.Map} map
     * @param {Array} points 点列表，第三个值为权重（默认 1）
     * @param {Object} opt cellSize 格子边长米（默认 500）、maxHeight 米（默认 cellSize×12）、colors 色带（默认 'heat'）
     */
    function gridBars(map, points, opt) {
        opt = opt || {};
        var cell = opt.cellSize || 500;
        var aggregate = function (points) {
            var c = toLngLat(points[0] || [116.404, 39.915]);
            // 1 度经度 ≈ 111km × cos(纬度)
            var dx = cell / (111320 * Math.cos(c[1] * Math.PI / 180));
            var dy = cell / 110540;
            var grid = {};
            points.forEach(function (p) {
                var ll = toLngLat(p);
                var key = Math.floor(ll[0] / dx) + '_' + Math.floor(ll[1] / dy);
                var w = thirdOf(p);
                var g = grid[key] || (grid[key] = {
                    lnglat: [(Math.floor(ll[0] / dx) + 0.5) * dx, (Math.floor(ll[1] / dy) + 0.5) * dy],
                    value: 0, count: 0
                });
                g.value += w == null ? 1 : w;
                g.count++;
            });
            return Object.keys(grid).map(function (k) {
                grid[k].value = Math.round(grid[k].value * 100) / 100;
                return grid[k];
            });
        };
        var ramp = rampOf(map, {colors: opt.colors || 'heat'});
        var cells = aggregate(points);
        var maxV = function (cells) {
            return cells.reduce(function (m, d) {
                return Math.max(m, d.value);
            }, 0) || 1;
        };
        var top = maxV(cells);
        var layer = bars(map, cells, Object.assign({}, opt, {
            size: cell * 0.42,
            maxHeight: opt.maxHeight || cell * 12,
            color: function (d) {
                return rampColor(ramp, Math.pow(d.value / top, 0.6));
            }
        }));
        var upd = layer.updateData;
        layer.updateData = function (d) {
            cells = aggregate(d);
            top = maxV(cells);
            return upd(cells);
        };
        return layer;
    }

    /**
     * 批量文字标注（内置 TextLayer，自动避让）。
     *
     * @param {BMap.Map} map
     * @param {Array} items [{lnglat: [lng, lat], text: '文字'}, ...]
     * @param {Object} opt color、fontSize（默认 14）、fontWeight（默认 'bold'）、offset [x, y] px（默认 [0, -18]）、collides（默认 true）
     */
    function labels(map, items, opt) {
        opt = opt || {};
        var dark = BLEND_GLOW === 'additive';
        var holder = {__bmvItems: items};
        var layer = new BMap.TextLayer({
            fontSize: opt.fontSize || 14,
            fontWeight: opt.fontWeight || 'bold',
            color: perItem(opt.color || (dark ? '#ffffff' : '#1f2a3a'), holder, dark ? '#ffffff' : '#1f2a3a'),
            strokeColor: dark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(255, 255, 255, 1)',
            strokeWeight: 3,
            offset: opt.offset || [0, -18],
            collides: opt.collides !== false,
            enablePicked: isInteractive(opt),
            renderStage: 'poi',
            zIndex: opt.zIndex || 40
        });
        var toData = function (items) {
            return pointsToGeoJSON(items, function (d) {
                return {text: d.text != null ? String(d.text) : String(d.name || '')};
            });
        };
        var res = nativeFinish(map, layer, toData, items, opt, toLngLat);
        var upd = layer.updateData;
        layer.updateData = function (d) {
            holder.__bmvItems = d;
            return upd(d);
        };
        return res;
    }

    function clusterIcon(count, color, dark) {
        var size = 30 + Math.min(26, Math.round(Math.log(count + 1) * 5));
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var canvas = document.createElement('canvas');
        canvas.width = canvas.height = size * dpr;
        var ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        var r = size / 2;
        var g = ctx.createRadialGradient(r, r, r * 0.2, r, r, r);
        var c = rgba(color);
        var cs = 'rgba(' + [c[0], c[1], c[2]].map(function (v) {
            return Math.round(v * 255);
        }).join(',');
        g.addColorStop(0, cs + ',0.95)');
        g.addColorStop(0.6, cs + ',0.55)');
        g.addColorStop(1, cs + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r, r, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark ? '#ffffff' : '#10202f';
        ctx.font = 'bold 12px -apple-system, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(count >= 10000 ? Math.round(count / 1000) + 'k' : String(count), r, r);
        return {canvas: canvas, size: size};
    }

    /**
     * 点聚合（内置 ClusterLayer）：点多时自动合并成发光气泡并显示数量，点击气泡放大；放大后显示单点。
     *
     * @param {BMap.Map} map
     * @param {Array} data 点列表
     * @param {Object} opt color 气泡颜色（默认主色）、radius 聚合半径 px（默认 60）、maxZoom 停止聚合的层级（默认 16）、
     *   pointColor 单点颜色（默认同 color）、pointSize 单点大小 px（默认 8）
     */
    function cluster(map, data, opt) {
        opt = opt || {};
        var dark = BLEND_GLOW === 'additive';
        var color = opt.color || accentOf(map);
        var cache = {};
        var iconOf = function (props) {
            var n = props.pointCount || 0;
            return cache[n] || (cache[n] = clusterIcon(n, color, dark));
        };
        var layer = new BMap.ClusterLayer({
            renderStage: 'poi',
            clusterRadius: opt.radius || 60,
            clusterMaxZoom: opt.maxZoom || 16,
            clusterIcon: function (props) {
                return {canvas: iconOf(props).canvas, id: 'bmv_cluster_' + props.pointCount};
            },
            clusterIconSize: function (props) {
                return iconOf(props).size;
            },
            singleStyle: {shape: 'circle', size: opt.pointSize || 8, fillColor: opt.pointColor || color,
                strokeColor: 'rgba(255,255,255,0.9)', strokeWeight: 1},
            zIndex: opt.zIndex || 19
        });
        layer.setData(pointsToGeoJSON(data));
        map.addLayer(layer);
        if (isInteractive(opt)) {
            layer.addEventListener('click', function (e) {
                var v = e.value;
                var props = v && !v.isCluster && (v.properties || (v.feature && v.feature.properties));
                if (props && props.__i != null) {
                    pickState(map).lastHit = Date.now();
                    fireClick(map, opt, {item: layer.__bmvItems[props.__i], index: props.__i,
                        lnglat: toLngLat(layer.__bmvItems[props.__i])});
                }
            });
        }
        layer.__bmvItems = data;
        layer.updateData = function (d) {
            layer.__bmvItems = d;
            layer.setData(pointsToGeoJSON(d));
            return layer;
        };
        return layer;
    }

    function arrowIcon(color) {
        var canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 64;
        var ctx = canvas.getContext('2d');
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(24, 4);
        ctx.lineTo(42, 58);
        ctx.lineTo(24, 46);
        ctx.lineTo(6, 58);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(24, 34, 5, 0, Math.PI * 2);
        ctx.fill();
        return canvas.toDataURL();
    }

    /**
     * 轨迹回放（内置 TrackLine）：车辆图标沿路线行驶，走过的路段变色，可让镜头跟随。
     *
     * @param {BMap.Map} map
     * @param {Array} path [[lng, lat], ...]
     * @param {Object} opt color 线色（默认主色）、passedColor 走过的颜色（默认 'rgba(150,150,150,0.6)'）、
     *   width px（默认 6）、duration 一次播放秒数（默认 20）、loop 循环（默认 true）、follow 镜头跟随（默认 false）、
     *   icon 车辆图片 url（默认自动生成发光箭头）、iconSize [w, h]（默认 [24, 32]）、gradient 线色渐变色数组
     * @return {BMap.TrackLine} 可调用 start() / pause() / resume() / stop()
     */
    function track(map, path, opt) {
        opt = opt || {};
        var color = opt.color || accentOf(map);
        var layer = new BMap.TrackLine({
            renderStage: 'poi',
            strokeColor: color,
            strokeWeight: opt.width || 6,
            passedColor: opt.passedColor || 'rgba(150, 150, 150, 0.6)',
            isLinear: !!opt.gradient,
            linearTexture: opt.gradient ? opt.gradient.map(function (c, i) {
                return [i / (opt.gradient.length - 1), c];
            }) : undefined,
            duration: opt.duration || 20,
            speedMode: 0,
            autoFollow: !!opt.follow,
            movePoint: {
                type: 'ground',
                url: opt.icon || arrowIcon(color),
                size: opt.iconSize || [24, 32],
                adjustSize: true
            },
            zIndex: opt.zIndex || 26
        });
        var toData = function (p) {
            return {
                type: 'Feature',
                properties: {},
                geometry: {type: 'LineString', coordinates: pathOf(p).map(toLngLat)}
            };
        };
        layer.setData(toData(path));
        map.addLayer(layer);
        if (opt.loop !== false) {
            layer.addEventListener('statuschange', function (e) {
                if (e.value && e.value.statusName === 'finish') {
                    setTimeout(function () {
                        layer.start();
                    }, 600);
                }
            });
        }
        if (opt.autoStart !== false) {
            layer.start();
        }
        bindPick(map, layer, 'line', [path], opt, 8);
        layer.updateData = function (d) {
            layer.setData(toData(d));
            layer.start();
            return layer;
        };
        return layer;
    }

    /**
     * 行政区边界：按名称取边界（如 '北京市'、'海淀区'），回调拿到边界环 [[[lng, lat], ...], ...]，
     * 可直接传给 wall()、extrude()、pulseArea()、flowLine()。
     */
    function boundary(name, callback) {
        new BMap.Boundary().get(name, function (rs) {
            var rings = ((rs && rs.boundaries) || []).map(function (str) {
                return str.split(';').map(function (pair) {
                    var v = pair.split(',');
                    return [+v[0], +v[1]];
                });
            });
            callback(rings);
        });
    }

    /**
     * 把视野调整到能看全这些点 / 线。
     *
     * @param {BMap.Map} map
     * @param {Array} data 点列表，或线 / 圈列表
     * @param {Object} opt margins [上, 右, 下, 左] px（默认给面板留出空间 [90, 240, 40, 240]）
     */
    function fitView(map, data, opt) {
        opt = opt || {};
        var flat = [];
        (Array.isArray(data) && typeof data[0] === 'number' ? [data] : data).forEach(function (d) {
            if (Array.isArray(d) && Array.isArray(d[0])) {
                flat = flat.concat(d);
            }
            else if (!Array.isArray(d) && (d.path || d.ring || d.rings)) {
                flat = flat.concat(pathOf(d));
            }
            else {
                flat.push(d);
            }
        });
        map.setViewport(flat.map(function (p) {
            return toPoint(toLngLat(p));
        }), {margins: opt.margins || [90, 240, 40, 240]});
    }

    // ============================== 镜头漫游 ==============================

    /**
     * 镜头漫游：按关键帧自动飞行（内置 BMap.ViewAnimation），用户一拖动地图就停。
     *
     * @param {BMap.Map} map
     * @param {Array|string} frames 关键帧 [{center: [lng, lat], zoom, tilt, heading}, ...]；
     *        也可传 'orbit'：以当前中心为轴环绕旋转一圈
     * @param {Object} opt duration 毫秒（默认 frames 数 × 4000；orbit 默认 30000）、loop 是否循环（默认 true）
     */
    function tour(map, frames, opt) {
        opt = opt || {};
        if (frames === 'orbit') {
            var c = map.getCenter();
            var z = map.getZoom();
            var t = Math.max(map.getTilt(), 55);
            var h0 = map.getHeading();
            frames = [0, 90, 180, 270, 360].map(function (d) {
                return {center: [c.lng, c.lat], zoom: z, tilt: t, heading: h0 + d};
            });
            opt.duration = opt.duration || 30000;
        }
        var n = frames.length;
        var keys = frames.map(function (f, i) {
            return {
                center: toPoint(f.center),
                zoom: f.zoom,
                tilt: f.tilt || 0,
                heading: f.heading || 0,
                percentage: n > 1 ? i / (n - 1) : 1
            };
        });
        var anim = new BMap.ViewAnimation(keys, {
            duration: opt.duration || n * 4000,
            delay: opt.delay || 0,
            interation: opt.loop === false ? 1 : 'INFINITE'
        });
        map.startViewAnimation(anim);
        var stop = function () {
            map.cancelViewAnimation(anim);
            map.removeEventListener('dragstart', stop);
        };
        map.addEventListener('dragstart', stop);
        return {stop: stop, animation: anim};
    }

    // ============================== 大屏面板 ==============================

    var PANEL_CSS = [
        '.bmv-title{position:absolute;left:0;right:0;top:0;height:72px;z-index:100;pointer-events:none;',
        'display:flex;align-items:center;justify-content:center;flex-direction:column;',
        'background:linear-gradient(180deg,rgba(0,0,0,.65),rgba(0,0,0,0));color:#fff;',
        'font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;}',
        '.bmv-title h1{margin:0;font-size:26px;letter-spacing:6px;font-weight:600;',
        'text-shadow:0 0 12px var(--bmv-accent,#00e5ff);}',
        '.bmv-title p{margin:4px 0 0;font-size:12px;letter-spacing:3px;opacity:.7;}',
        '.bmv-clock{position:absolute;right:24px;top:18px;z-index:101;color:#fff;opacity:.85;',
        'font:500 14px/1.4 -apple-system,sans-serif;',
        'font-variant-numeric:tabular-nums;text-align:right;pointer-events:none}',
        '.bmv-clock b{display:block;font-size:22px;font-weight:600}',
        '.bmv-cards{position:absolute;z-index:100;top:88px;bottom:20px;display:flex;flex-direction:column;gap:12px;',
        'overflow:hidden;pointer-events:none}',
        '.bmv-cards.left{left:20px}.bmv-cards.right{right:20px}',
        '.bmv-card{width:240px;box-sizing:border-box;padding:12px 16px;border-radius:8px;',
        'color:#fff;pointer-events:auto;flex:none;',
        'font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
        'background:rgba(8,20,36,.62);border:1px solid rgba(255,255,255,.12);',
        'box-shadow:inset 0 0 18px rgba(0,229,255,.08);backdrop-filter:blur(8px);',
        'border-left:3px solid var(--bmv-accent,#00e5ff);}',
        '.bmv-card>span{display:block;font-size:12px;opacity:.7;margin-bottom:4px}',
        '.bmv-card>b{display:block;font-size:26px;font-variant-numeric:tabular-nums;color:var(--bmv-accent,#00e5ff);}',
        '.bmv-card i{font-style:normal;font-size:12px;margin-left:4px;opacity:.7;}',
        '.bmv-card em{font-style:normal;font-size:12px;margin-left:8px}.bmv-up{color:#3dffb5}.bmv-down{color:#ff5a5f}',
        '.bmv-rank p{display:flex;align-items:center;margin:6px 0 0;font-size:12px;gap:6px}',
        '.bmv-rank s{text-decoration:none;width:16px;height:16px;line-height:16px;text-align:center;border-radius:3px;',
        'background:rgba(255,255,255,.12);font-size:11px;flex:none}',
        '.bmv-rank p:nth-child(-n+3) s{background:var(--bmv-accent,#00e5ff);color:#04111d}',
        '.bmv-rank u{text-decoration:none;flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
        '.bmv-rank q{quotes:none;flex:none;font-variant-numeric:tabular-nums}',
        '.bmv-rank .bmv-bar{position:relative;height:3px;margin:3px 0 0 22px;border-radius:2px;',
        'background:rgba(255,255,255,.08)}',
        '.bmv-rank .bmv-bar i{position:absolute;left:0;top:0;bottom:0;margin:0;border-radius:2px;opacity:1;',
        'background:linear-gradient(90deg,transparent,var(--bmv-accent,#00e5ff));transition:width .8s}',
        '.bmv-card svg{display:block;width:100%;overflow:visible}',
        '.bmv-axis{display:flex;justify-content:space-between;font-size:10px;opacity:.55;margin-top:2px}',
        '.bmv-list p{margin:7px 0 0;font-size:12px;display:flex;gap:8px;animation:bmv-in .5s}',
        '.bmv-list time{opacity:.55;flex:none;font-variant-numeric:tabular-nums}',
        '.bmv-list .lv-warn{color:#ffb547}.bmv-list .lv-danger{color:#ff5a5f}',
        '.bmv-legend p{display:flex;align-items:center;gap:8px;margin:6px 0 0;font-size:12px}',
        '.bmv-legend p i{width:10px;height:10px;border-radius:50%;margin:0;opacity:1}',
        '.bmv-ramp{height:8px;border-radius:4px;margin-top:6px}',
        '@keyframes bmv-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}',
        '.bmv-popup{position:absolute;left:0;top:0;z-index:120;min-width:160px;max-width:280px;',
        'margin-top:-14px;padding:10px 14px;',
        'border-radius:8px;color:#fff;font:12px/1.6 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;',
        'background:rgba(8,20,36,.9);border:1px solid var(--bmv-accent,#00e5ff);',
        'box-shadow:0 0 16px rgba(0,229,255,.25);',
        'backdrop-filter:blur(8px);will-change:transform}',
        '.bmv-popup:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-6px;',
        'border:6px solid transparent;',
        'border-bottom:0;border-top-color:var(--bmv-accent,#00e5ff)}',
        '.bmv-popup h4{margin:0 18px 4px 0;font-size:14px;color:var(--bmv-accent,#00e5ff)}',
        '.bmv-popup p{display:flex;justify-content:space-between;gap:16px;margin:0}.bmv-popup p span{opacity:.65}',
        '.bmv-popup-x{position:absolute;right:8px;top:4px;cursor:pointer;font-style:normal;opacity:.6;font-size:16px}',
        '.bmv-tip{position:absolute;left:0;top:0;z-index:121;pointer-events:none;padding:4px 8px;border-radius:4px;',
        'font:12px/1.5 -apple-system,"PingFang SC",sans-serif;color:#fff;',
        'background:rgba(0,0,0,.75);white-space:nowrap}',
        '.bmv-weather{position:absolute;left:0;top:0;width:100%;height:100%;z-index:90;pointer-events:none}',
        '.bmv-light .bmv-title{background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,0));',
        'color:#1f2a3a}',
        '.bmv-light .bmv-card,.bmv-light .bmv-popup{background:rgba(255,255,255,.9);',
        'color:#1f2a3a;border-color:rgba(0,0,0,.08)}',
        '.bmv-light .bmv-clock{color:#1f2a3a}'
    ].join('');

    function ensureStyle() {
        if (!document.getElementById('bmv-style')) {
            var style = document.createElement('style');
            style.id = 'bmv-style';
            style.textContent = PANEL_CSS;
            document.head.appendChild(style);
        }
    }

    function fmt(v, dec) {
        return (+v).toLocaleString('zh-CN', {minimumFractionDigits: dec, maximumFractionDigits: dec});
    }

    function animateNumber(el, to, unit) {
        var from = el.__bmvValue || 0;
        el.__bmvValue = to;
        var start = performance.now();
        var dec = String(to).indexOf('.') >= 0 ? String(to).split('.')[1].length : 0;
        (function step(now) {
            var t = Math.min(1, (now - start) / 1200);
            var v = from + (to - from) * (1 - Math.pow(1 - t, 3));
            el.innerHTML = fmt(v, Math.min(dec, 2)) + (unit ? '<i>' + escapeHtml(unit) + '</i>' : '');
            if (t < 1) {
                requestAnimationFrame(step);
            }
        })(start);
    }

    // —— 卡片渲染器：每种 type 一个，返回 update(新数据) ——

    var CARD_TYPES = {
        stat: function (el, c) {
            el.innerHTML = '<span></span><b></b>';
            el.firstChild.textContent = c.label || '';
            var b = el.querySelector('b');
            var set = function (v) {
                if (typeof v === 'number') {
                    animateNumber(b, v, c.unit);
                }
                else {
                    b.textContent = v == null ? '' : v;
                }
                if (c.trend != null) {
                    var em = document.createElement('em');
                    em.className = c.trend >= 0 ? 'bmv-up' : 'bmv-down';
                    em.textContent = (c.trend >= 0 ? '▲ ' : '▼ ') + Math.abs(c.trend) + '%';
                    setTimeout(function () {
                        b.appendChild(em);
                    }, 1250);
                }
            };
            set(c.value);
            return set;
        },
        rank: function (el, c) {
            el.className += ' bmv-rank';
            var set = function (items) {
                var list = items.slice().sort(function (a, b) {
                    return b.value - a.value;
                }).slice(0, c.max || 5);
                var top = list.length ? list[0].value || 1 : 1;
                el.innerHTML = '<span></span>' + list.map(function (d, i) {
                    return '<p><s>' + (i + 1) + '</s><u>' + escapeHtml(d.name) + '</u><q>' + fmt(d.value, 0)
                        + (c.unit ? '<i>' + escapeHtml(c.unit) + '</i>' : '') + '</q></p>'
                        + '<div class="bmv-bar"><i style="width:0"></i></div>';
                }).join('');
                el.firstChild.textContent = c.label || '';
                requestAnimationFrame(function () {
                    [].forEach.call(el.querySelectorAll('.bmv-bar i'), function (bar, i) {
                        bar.style.width = (list[i].value / top * 100) + '%';
                    });
                });
            };
            set(c.items || []);
            return set;
        },
        line: function (el, c) {
            var W = 208;
            var H = 64;
            var accent = getComputedStyle(document.documentElement).getPropertyValue('--bmv-accent') || '#00e5ff';
            var id = 'bmvg' + Math.random().toString(36).slice(2, 8);
            var set = function (data) {
                var series = typeof data[0] === 'number' ? [data] : data;
                var all = [].concat.apply([], series);
                var min = Math.min.apply(null, all);
                var max = Math.max.apply(null, all);
                min = Math.min(min, max - 1);
                var colors = c.colors || [accent, '#ffd400', '#ff3df2'];
                var paths = series.map(function (s, k) {
                    var pts = s.map(function (v, i) {
                        return [
                            (i / Math.max(1, s.length - 1) * W).toFixed(1),
                            (H - 4 - (v - min) / (max - min) * (H - 8)).toFixed(1)
                        ];
                    });
                    var line = 'M' + pts.join('L');
                    var last = pts[pts.length - 1];
                    return (k === 0
                        ? '<path d="' + line + 'L' + W + ',' + H + 'L0,' + H + 'Z" fill="url(#' + id + ')"/>'
                        : '')
                        + '<path d="' + line + '" fill="none" stroke="'
                        + colors[k % colors.length] + '" stroke-width="1.6"/>'
                        + '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="2.6" fill="'
                        + colors[k % colors.length] + '"/>';
                }).join('');
                var latest = series[0][series[0].length - 1];
                el.innerHTML = '<span></span><b style="font-size:20px"></b>'
                    + '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '">'
                    + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'
                    + colors[0] + '" stop-opacity=".35"/>'
                    + '<stop offset="1" stop-color="' + colors[0] + '" stop-opacity="0"/>'
                    + '</linearGradient></defs>' + paths + '</svg>'
                    + (c.labels ? '<div class="bmv-axis">' + c.labels.map(function (l) {
                        return '<span>' + escapeHtml(l) + '</span>';
                    }).join('') + '</div>' : '');
                el.firstChild.textContent = c.label || '';
                el.querySelector('b').innerHTML = fmt(latest, String(latest).indexOf('.') >= 0 ? 1 : 0)
                    + (c.unit ? '<i>' + escapeHtml(c.unit) + '</i>' : '');
            };
            set(c.data || [0]);
            return set;
        },
        bars: function (el, c) {
            var W = 208;
            var H = 70;
            var set = function (items) {
                var top = Math.max.apply(null, items.map(function (d) {
                    return d.value;
                })) || 1;
                var bw = W / items.length;
                el.innerHTML = '<span></span><svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '">'
                    + items.map(function (d, i) {
                        var h = d.value / top * (H - 6);
                        return '<rect x="' + (i * bw + bw * 0.2).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="'
                            + (bw * 0.6).toFixed(1) + '" height="' + h.toFixed(1)
                            + '" rx="1.5" fill="var(--bmv-accent,#00e5ff)"'
                            + ' opacity="' + (0.45 + 0.55 * d.value / top).toFixed(2)
                            + '"><title>' + escapeHtml(d.name + ' ' + d.value)
                            + '</title></rect>';
                    }).join('') + '</svg><div class="bmv-axis">' + items.map(function (d) {
                        return '<span>' + escapeHtml(d.name) + '</span>';
                    }).join('') + '</div>';
                el.firstChild.textContent = c.label || '';
            };
            set(c.items || []);
            return set;
        },
        ring: function (el, c) {
            var set = function (v) {
                var pct = Math.max(0, Math.min(100, v));
                var r = 30;
                var len = 2 * Math.PI * r;
                el.innerHTML = '<span></span><div style="display:flex;align-items:center;gap:14px">'
                    + '<svg viewBox="0 0 76 76" width="76" height="76" style="width:76px;transform:rotate(-90deg)">'
                    + '<circle cx="38" cy="38" r="' + r + '" fill="none"'
                    + ' stroke="rgba(255,255,255,.1)" stroke-width="7"/>'
                    + '<circle cx="38" cy="38" r="' + r + '" fill="none"'
                    + ' stroke="var(--bmv-accent,#00e5ff)" stroke-width="7"'
                    + ' stroke-linecap="round" stroke-dasharray="' + len.toFixed(1)
                    + '" stroke-dashoffset="' + len.toFixed(1)
                    + '" style="transition:stroke-dashoffset 1.2s"/></svg>'
                    + '<b style="font-size:24px;color:var(--bmv-accent,#00e5ff)"></b></div>';
                el.firstChild.textContent = c.label || '';
                animateNumber(el.querySelector('b'), v, c.unit == null ? '%' : c.unit);
                var arc = el.querySelectorAll('circle')[1];
                requestAnimationFrame(function () {
                    arc.style.strokeDashoffset = (len * (1 - pct / 100)).toFixed(1);
                });
            };
            set(c.value || 0);
            return set;
        },
        list: function (el, c) {
            el.className += ' bmv-list';
            var items = (c.items || []).slice();
            var render = function () {
                el.innerHTML = '<span></span>' + items.slice(0, c.max || 5).map(function (d) {
                    return '<p class="lv-' + escapeHtml(d.level || 'info') + '">'
                        + (d.time ? '<time>' + escapeHtml(d.time) + '</time>' : '')
                        + '<span>' + escapeHtml(d.text) + '</span></p>';
                }).join('');
                el.firstChild.textContent = c.label || '';
            };
            render();
            var set = function (v) {
                if (Array.isArray(v)) {
                    items = v.slice();
                }
                else {
                    items.unshift(v);
                }
                render();
            };
            return set;
        },
        legend: function (el, c) {
            el.className += ' bmv-legend';
            var set = function (items) {
                el.innerHTML = '<span></span>'
                    + (c.ramp ? '<div class="bmv-ramp" style="background:linear-gradient(90deg,'
                    + c.ramp.join(',') + ')"></div>'
                    + '<div class="bmv-axis"><span>' + escapeHtml(c.min == null ? '低' : c.min)
                    + '</span><span>' + escapeHtml(c.max == null ? '高' : c.max) + '</span></div>' : '')
                    + (items || []).map(function (d) {
                        return '<p><i style="background:' + escapeHtml(d.color) + ';box-shadow:0 0 6px '
                            + escapeHtml(d.color)
                            + '"></i>' + escapeHtml(d.text) + '</p>';
                    }).join('');
                el.firstChild.textContent = c.label || '';
            };
            set(c.items);
            return set;
        }
    };

    /**
     * 大屏面板：顶部标题 + 时钟 + 左右两列卡片。卡片 type 决定样式：
     *   stat（默认）{label, value, unit, trend}             数字指标，滚动入场，trend 为涨跌百分比
     *   rank   {label, items: [{name, value}], unit, max}  排行榜，带进度条，默认前 5
     *   line   {label, data: [数值...] 或 [[...], [...]], labels, unit}  迷你折线（可多条），显示最新值
     *   bars   {label, items: [{name, value}]}             迷你柱状图
     *   ring   {label, value: 0~100, unit}                 环形进度
     *   list   {label, items: [{time, text, level}], max}  事件流，level: info | warn | danger
     *   legend {label, items: [{color, text}], ramp: [颜色...], min, max}  图例 / 色带
     *
     * @param {Object} opt title、subtitle、clock（默认 true）、left、right（卡片数组）
     * @return {Object} update(side, index, value) 按卡片类型更新：stat/ring 传数值，rank/bars 传 items，
     *   line 传 data，list 传单条事件（插到最前）或整组；legend 传 items
     */
    function panel(opt) {
        opt = opt || {};
        ensureStyle();
        document.body.classList.toggle('bmv-light', BLEND_GLOW !== 'additive');
        if (opt.title) {
            var title = document.createElement('div');
            title.className = 'bmv-title';
            title.innerHTML = '<h1></h1>' + (opt.subtitle ? '<p></p>' : '');
            title.querySelector('h1').textContent = opt.title;
            if (opt.subtitle) {
                title.querySelector('p').textContent = opt.subtitle;
            }
            document.body.appendChild(title);
        }
        if (opt.clock !== false && opt.title) {
            var clock = document.createElement('div');
            clock.className = 'bmv-clock';
            document.body.appendChild(clock);
            var tick = function () {
                var d = new Date();
                var p2 = function (n) {
                    return (n < 10 ? '0' : '') + n;
                };
                clock.innerHTML = '<b>' + p2(d.getHours()) + ':' + p2(d.getMinutes())
                    + ':' + p2(d.getSeconds()) + '</b>'
                    + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
            };
            tick();
            setInterval(tick, 1000);
        }
        var cells = {left: [], right: []};
        ['left', 'right'].forEach(function (side) {
            if (!opt[side] || !opt[side].length) {
                return;
            }
            var box = document.createElement('div');
            box.className = 'bmv-cards ' + side;
            opt[side].forEach(function (c) {
                var card = document.createElement('div');
                card.className = 'bmv-card';
                var render = CARD_TYPES[c.type || 'stat'] || CARD_TYPES.stat;
                cells[side].push(render(card, c));
                box.appendChild(card);
            });
            document.body.appendChild(box);
        });
        return {
            update: function (side, index, value) {
                var set = cells[side] && cells[side][index];
                if (set) {
                    set(value);
                }
            }
        };
    }

    // ============================== 演示数据 ==============================

    /**
     * 在中心点附近随机撒点，没有真实数据时用来演示。
     *
     * @param {Array} center [lng, lat]
     * @param {number} count 点数
     * @param {number} spread 撒点范围（度），城市级 0.1~0.3，全国级 10~20
     * @return {Array} [[lng, lat, 权重0~1], ...]，越靠近中心权重越高
     */
    function randomPoints(center, count, spread) {
        var out = [];
        spread = spread || 0.2;
        for (var i = 0; i < count; i++) {
            var r = Math.pow(Math.random(), 1.6) * spread / 2;
            var a = Math.random() * Math.PI * 2;
            out.push([center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r * 0.8,
                Math.round((1 - r / (spread / 2)) * 100) / 100]);
        }
        return out;
    }

    /**
     * 从起点出发随机生成一条像沿街道行驶的折线，没有真实路线时演示用。
     *
     * @param {Array} start [lng, lat]
     * @param {number} steps 折点数（默认 8）
     * @param {number} stepLen 每段长度（度，默认 0.01，约 1 公里）
     * @return {Array} [[lng, lat], ...]
     */
    function randomPath(start, steps, stepLen) {
        steps = steps || 8;
        stepLen = stepLen || 0.01;
        var dir = Math.random() * Math.PI * 2;
        var p = toLngLat(start);
        var out = [p];
        for (var i = 0; i < steps; i++) {
            // 大多数时候直行，偶尔近似直角转弯
            dir += Math.random() < 0.35 ? (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2 : (Math.random() - 0.5) * 0.3;
            p = [
                p[0] + Math.cos(dir) * stepLen * (0.6 + Math.random() * 0.8),
                p[1] + Math.sin(dir) * stepLen * 0.85 * (0.6 + Math.random() * 0.8)
            ];
            out.push(p);
        }
        return out;
    }

    /** 常用城市坐标（BD09），省得模型去猜 */
    var CITIES = {
        北京: [116.404, 39.915], 上海: [121.480, 31.236], 广州: [113.271, 23.135], 深圳: [114.064, 22.549],
        杭州: [120.161, 30.280], 成都: [104.072, 30.578], 重庆: [106.558, 29.569], 武汉: [114.311, 30.598],
        西安: [108.946, 34.347], 南京: [118.803, 32.065], 天津: [117.207, 39.091], 苏州: [120.592, 31.304],
        郑州: [113.632, 34.753], 长沙: [112.945, 28.234], 沈阳: [123.438, 41.811], 青岛: [120.389, 36.072],
        哈尔滨: [126.541, 45.808], 昆明: [102.839, 24.886], 乌鲁木齐: [87.623, 43.832], 拉萨: [91.118, 29.654],
        兰州: [103.840, 36.067], 厦门: [118.096, 24.486], 海口: [110.206, 20.050], 福州: [119.303, 26.080],
        南宁: [108.373, 22.823], 贵阳: [106.637, 26.653], 合肥: [117.233, 31.827], 济南: [117.127, 36.657],
        石家庄: [114.522, 38.048], 太原: [112.556, 37.877], 长春: [125.330, 43.822], 呼和浩特: [111.756, 40.848]
    };

    global.BMapVisual = {
        version: '2.0.0',
        CITIES: CITIES,
        // 地图与镜头
        createMap: createMap,
        setStyle: setStyle,
        tour: tour,
        fitView: fitView,
        // 特效（WebGLCustomLayer）
        glowPoints: glowPoints,
        twinkle: twinkle,
        ripple: ripple,
        beams: beams,
        particles: particles,
        flowLine: flowLine,
        movers: movers,
        trail: trail,
        trails: trails,
        routePath: routePath,
        routePaths: routePaths,
        wall: wall,
        extrude: extrude,
        pulseArea: pulseArea,
        spread: spread,
        radar: radar,
        windFlow: windFlow,
        weather: weather,
        // 内置可视化图层
        points: points,
        icons: icons,
        lines: lines,
        choropleth: choropleth,
        flyLines: flyLines,
        heat: heat,
        bars: bars,
        gridBars: gridBars,
        labels: labels,
        cluster: cluster,
        track: track,
        boundary: boundary,
        // 交互与面板
        showPopup: showPopup,
        hidePopup: hidePopup,
        panel: panel,
        // 演示数据
        randomPoints: randomPoints,
        randomPath: randomPath
    };
})(window);
