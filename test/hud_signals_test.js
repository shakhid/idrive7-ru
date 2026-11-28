'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hudsig-'));
process.env.HUD_SIGNALS_DIR = tmp;
const { plan, apply, confText } = require('../unreleased/hud_signals/plan');
const base = { left: true, right: true, arrowSize: 36, arrowGap: 488, arrowDx: 0, arrowDy: 0, opacity: 100, color: '2bd96b',
    blindspot: true, bsDx: 0, bsDy: 0, readouts: false, readoutDir: 'v', miles: true, roDx: 0, roDy: 0 };
let n = 0;
const ok = (name, fn) => { fn(); n++; console.log('PASS ' + name); };

ok('defaults match the service defaults (120/120/112, y 332)', () => {
    const p = plan(base);
    assert.deepStrictEqual(p.arrows.left, [120, 332]);
    assert.deepStrictEqual(p.arrows.right, [644, 332]);
    assert.strictEqual(p.conf.margin_x, 120); assert.strictEqual(p.conf.margin_right_x, 120); assert.strictEqual(p.conf.margin_y, 112);
});
ok('bigger arrows grow outwards from the gap', () => {
    const p = plan(Object.assign({}, base, { arrowSize: 60 }));
    assert.strictEqual(p.arrows.left[0], 96); assert.strictEqual(p.arrows.right[0], 644);
    assert.strictEqual(p.conf.arrow_size, 60); assert.strictEqual(p.conf.margin_y, 112);
});
ok('a smaller gap moves the arrows together, symmetrically', () => {
    const p = plan(Object.assign({}, base, { arrowGap: 200 }));
    assert.strictEqual(400 - (p.arrows.left[0] + 36), 100); assert.strictEqual(p.arrows.right[0] - 400, 100);
});
ok('shift moves both arrows; down is more y and less margin_y', () => {
    const p = plan(Object.assign({}, base, { arrowDx: 20, arrowDy: 40 }));
    assert.strictEqual(p.arrows.left[0], 140); assert.strictEqual(p.arrows.left[1], 372); assert.strictEqual(p.conf.margin_y, 72);
});
ok('positions stay on the scene', () => {
    const p = plan(Object.assign({}, base, { arrowSize: 120, arrowGap: 640, arrowDx: 100, arrowDy: 120 }));
    for (const [x, y] of [p.arrows.left, p.arrows.right]) assert.ok(x >= 0 && x + 120 <= 800 && y >= 0 && y + 120 <= 480);
    assert.ok(p.conf.margin_x >= 0 && p.conf.margin_right_x >= 0 && p.conf.margin_y >= 0);
});
ok('blind spot and readout defaults', () => {
    const p = plan(base);
    assert.deepStrictEqual(p.bs.left, [126, 160]); assert.deepStrictEqual(p.bs.right, [654, 160]);
    assert.deepStrictEqual(p.ro, [[130, 104], [130, 158], [130, 212]]);
    assert.strictEqual(p.conf.blindspot_margin_y, 162);
});
ok('readouts in a row', () => {
    const p = plan(Object.assign({}, base, { readoutDir: 'h', roDx: 10 }));
    assert.deepStrictEqual(p.ro, [[140, 104], [224, 104], [308, 104]]);
});
ok('conf text has every key once and numbers/flags only', () => {
    const t = confText(plan(Object.assign({}, base, { left: false, readouts: true })).conf);
    assert.ok(/^left = 0$/m.test(t) && /^readouts = 1$/m.test(t) && /^color = 2bd96b$/m.test(t));
    const keys = t.split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split(' = ')[0]);
    assert.strictEqual(new Set(keys).size, keys.length);
});
ok('apply writes both files; no folder = nodir', () => {
    assert.strictEqual(apply(plan(base)), 'ok');
    assert.ok(fs.readFileSync(path.join(tmp, 'place'), 'utf8').startsWith('left 120 332\nright 644 332\n'));
    assert.ok(fs.existsSync(path.join(tmp, 'mlurker-hud-signals.local.conf')));
    fs.rmSync(tmp, { recursive: true });
    assert.strictEqual(apply(plan(base)), 'nodir');
});
console.log('All ' + n + ' hud_signals tests passed.');
