'use strict';
// Cluster+ Power: power/torque estimate, right-widget page cycle, settings and gauge rendering.
const assert = require('assert');
const fs = require('fs');
const Module = require('module');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'apps', 'cluster_power');
const VENDOR = path.join(ROOT, 'third_party', 'cauliflowermossgrape-idrive7-apps');
const VENDOR_FILES = {
    './cluster_render_client': path.join(VENDOR, 'apps', 'redline', 'cluster_render_client.js'),
    './redline_hud_nav': path.join(VENDOR, 'apps', 'redline', 'hud-nav.js'),
    './redline_nav': path.join(VENDOR, 'apps', 'redline', 'nav.js'),
    './jpeg_decoder': path.join(ROOT, 'node_modules', 'jpeg-js', 'lib', 'decoder.js'),
};
const origLoad = Module._load;
Module._load = function (req, parent, isMain) {
    if (req.startsWith('./kit/')) return origLoad.call(this, path.join(VENDOR, 'kit', 'runtime', req.slice(6)), parent, isMain);
    if (VENDOR_FILES[req]) return origLoad.call(this, VENDOR_FILES[req], parent, isMain);
    return origLoad.call(this, req, parent, isMain);
};

let pass = 0;
function test(name, fn) { fn(); pass++; console.log('PASS ' + name); }

const pg = require(path.join(APP, 'power_gauge.js'));
const mt = require(path.join(APP, 'media_tracker.js'));

test('models: 530e is 300 hp / 450 Nm', () => {
    assert.deepStrictEqual(pg.modelOf('530e'), { maxHp: 300, maxNm: 450 });
    assert.strictEqual(pg.modelOf('nope').maxHp, 300);
});
test('engine + e-drive power adds up', () => {
    const e = pg.estimate({ rpm: 3000, torqueNm: 300, hvKw: 60, speedKmh: 100, gear: 4 }, '530e');
    assert.ok(e.hp > 190 && e.hp < 215, 'hp ' + e.hp);
    assert.strictEqual(e.ev, false);
});
test('electric driving: engine off -> ev colour, torque from wheel speed', () => {
    const e = pg.estimate({ rpm: 0, hvKw: 40, speedKmh: 60, gear: 3 }, '530e');
    assert.strictEqual(e.ev, true);
    assert.ok(e.hp > 45 && e.hp < 52, 'hp ' + e.hp);
    assert.ok(e.nm > 80 && e.nm < 160, 'nm ' + e.nm);
});
test('regeneration and standstill give zero', () => {
    const r = pg.estimate({ rpm: 0, hvKw: -20, speedKmh: 60, gear: 3 }, '530e');
    assert.strictEqual(r.hp, 0); assert.strictEqual(r.nm, 0); assert.strictEqual(r.regen, true);
    assert.strictEqual(pg.estimate({}, '530e').hp, 0);
});
test('values are clamped to 105% of the model maximum', () => {
    const e = pg.estimate({ rpm: 6000, torqueNm: 600, hvKw: 200, speedKmh: 200, gear: 6 }, '530e');
    assert.ok(e.hp <= 315.01 && e.nm <= 472.51);
});
test('smoothing converges and EV colour is debounced', () => {
    const g = new pg.PowerGauge();
    let out;
    for (let i = 0; i < 40; i++) out = g.update({ rpm: 0, hvKw: 40, speedKmh: 60, gear: 3 }, '530e', 1000 + i * 100);
    assert.ok(Math.abs(out.hp - 48.9) < 1.5);
    assert.strictEqual(out.ev, true);
    out = g.update({ rpm: 2000, torqueNm: 100, hvKw: 5, speedKmh: 60, gear: 3 }, '530e', 5100);
    assert.strictEqual(out.ev, true, 'engine start must not flip colour instantly');
    for (let i = 0; i < 10; i++) out = g.update({ rpm: 2000, torqueNm: 100, hvKw: 5, speedKmh: 60, gear: 3 }, '530e', 5200 + i * 100);
    assert.strictEqual(out.ev, false);
});
test('chevron geometry matches the stock shape', () => {
    assert.deepStrictEqual(pg.chevronSpan(0), [0, 50]);
    assert.deepStrictEqual(pg.chevronSpan(100), [34, 92]);
    assert.deepStrictEqual(pg.chevronSpan(196), [0, 50]);
    assert.strictEqual(pg.chevronSpan(-1), null);
});
test('right widget: power is the first page, BC cycles power > media > trip > off', () => {
    const s = { widgetPower: true, widgetMedia: true, widgetTrip: true, widgetTpms: false };
    const page = (n) => mt.resolveRightWidgetPage(s, { bcStep: n, active: true }, false, 0);
    assert.deepStrictEqual([0, 1, 2, 3, 4].map(page), ['power', 'media', 'trip', 'off', 'power']);
    assert.strictEqual(mt.resolveRightWidgetPage({ widgetPower: false, widgetMedia: true, widgetTrip: true }, { bcStep: 0, active: true }, false, 0), 'media');
});
test('app.json: own id/version, settings and menu entries', () => {
    const a = JSON.parse(fs.readFileSync(path.join(APP, 'app.json'), 'utf8'));
    assert.strictEqual(a.id, 'cluster_power');
    assert.strictEqual(a.title, 'Cluster+ Power');
    assert.ok(/^\d+\.\d+\.\d+$/.test(a.version));
    const keys = a.settings.map((x) => x.key);
    assert.ok(keys.includes('widgetPower') && keys.includes('powerModel'));
    const menu = a.screens.find((x) => x.name === 'CLUSTER');
    assert.ok(menu.settings.includes('widgetPower') && menu.settings.includes('powerModel'));
    const model = a.settings.find((x) => x.key === 'powerModel');
    assert.strictEqual(model.default, '530e');
    assert.ok(Object.keys(pg.MODELS).every((k) => model.options.some((o) => o[0] === k)));
});
test('gauge render: red vs blue fill, readouts drawn', () => {
    const { OverlayRenderer } = require(path.join(APP, 'overlay_renderer.js'));
    const { Canvas } = require(path.join(VENDOR, 'kit', 'runtime', 'canvas'));
    const draw = (ev) => {
        const cv = new Canvas(536, 520);
        OverlayRenderer.prototype._paintRightPower.call({}, cv, { nm: 225, hp: 150, ev, maxNm: 450, maxHp: 300 });
        return cv;
    };
    const px = (cv, x, y) => { const o = (y * cv.w + x) * 4; return [cv.d[o], cv.d[o + 1], cv.d[o + 2], cv.d[o + 3]]; };
    const red = draw(false);
    const blue = draw(true);
    const p = px(red, 100, 350); // inside the lower part of the torque bar
    assert.ok(p[0] > 150 && p[1] < 60 && p[3] > 200, 'red fill ' + p);
    const q = px(blue, 100, 350);
    assert.ok(q[2] > 180 && q[0] < 80 && q[3] > 200, 'blue fill ' + q);
    const g = px(red, 100, 150); // above the marker: grey body
    assert.ok(Math.abs(g[0] - g[1]) < 10 && g[3] > 200, 'grey body ' + g);
    let lit = 0;
    for (let y = 170; y < 260; y++) for (let x = 186; x < 260; x++) if (red.d[(y * red.w + x) * 4 + 3] > 0) lit++;
    assert.ok(lit > 100, 'readout text next to the bar');
});

console.log(pass + ' PASS');
