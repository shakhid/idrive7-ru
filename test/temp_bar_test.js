'use strict';
/** Temp Bar: values, order, colours, units, language, shrink / hide extras, drawing. Run: node test/temp_bar_test.js */
const assert = require('assert');
const Module = require('module');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VENDOR = path.join(ROOT, 'third_party', 'arefahmad-idrive7-apps');
const APP = path.join(VENDOR, 'apps', 'temp_bar', 'eta');
const origLoad = Module._load;
Module._load = function (req, parent, isMain) {
    if (req.startsWith('./kit/')) return origLoad.call(this, path.join(VENDOR, 'kit', 'runtime', req.slice(6)), parent, isMain);
    return origLoad.call(this, req, parent, isMain);
};
const T = require(path.join(APP, 'temps'));
const LOOK = require(path.join(APP, 'look'));

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

// defaults: oil, coolant, gearbox, cabin on; the rest off
const R = { oil: 98, coolant: 90, gearbox: 84, cabin: 22, intake: 31, hv: 27, outside: 14, fuel: 6.4 };
eq(T.parts(R, {}).map((p) => p.k), ['oil', 'coolant', 'gearbox', 'cabin'], 'default values and order');
eq(T.parts(R, { lang: 'ru' }).map((p) => p.label), ['МАСЛО', 'ОЖ', 'АКПП', 'САЛОН'], 'Russian names');
eq(T.parts(R, { lang: 'en' }).map((p) => p.label), ['OIL', 'COOL', 'GBOX', 'CABIN'], 'English names');

// the user's order, and values the user forgot are appended after
eq(T.parts(R, { order: ['coolant', 'oil'] }).map((p) => p.k), ['coolant', 'oil', 'gearbox', 'cabin'], 'order');
eq(T.orderOf(['fuel', 'fuel', 'bogus', 'oil']).slice(0, 2), ['fuel', 'oil'], 'duplicates and unknown dropped');
eq(T.orderOf([]).length, T.KEYS.length, 'all keys kept');

// hide any value; optional ones on
eq(T.parts(R, { show: { oil: false, cabin: false } }).map((p) => p.k), ['coolant', 'gearbox'], 'hidden values');
eq(T.parts(R, { show: { intake: true, hv: true, outside: true, fuel: true } }).map((p) => p.k),
    ['oil', 'coolant', 'gearbox', 'cabin', 'intake', 'hv', 'outside', 'fuel'], 'optional values');

// a value that is not available leaves no gap
const part = T.parts({ oil: 98, coolant: null, gearbox: undefined, cabin: 22 }, {});
eq(part.map((p) => p.k), ['oil', 'cabin'], 'unavailable values hidden');
eq(T.parts({}, {}), null, 'nothing to show');
eq(T.parts(null, {}), null, 'no readings');

// units
eq(T.parts({ oil: 100 }, { unit: 'f' })[0].v, '212', 'Fahrenheit');
eq(T.parts({ oil: 100 }, { unit: 'f' })[0].u, '°F');
eq(T.parts({ oil: 100 }, {})[0].u, '°C');
eq(T.parts({ oil: 98.6 }, {})[0].v, '99', 'rounded');
eq(T.parts({ fuel: 6.43 }, { show: { fuel: true }, order: ['fuel'] })[0].u, 'L/h');
eq(T.parts({ fuel: 6.43 }, { show: { fuel: true }, unit: 'f', lang: 'ru' })[0].u, 'гал/ч');
eq(T.parts({ fuel: 6.43 }, { show: { fuel: true }, lang: 'ru' })[0].u, 'л/ч');

// colours as in Redline
eq(T.tone('oil', 50), 'cold'); eq(T.tone('oil', 65), 'warm'); eq(T.tone('oil', 98), null); eq(T.tone('oil', 130), 'hot');
eq(T.tone('coolant', 59), 'cold'); eq(T.tone('coolant', 60), null); eq(T.tone('coolant', 112), 'hot');
eq(T.tone('gearbox', 49), 'cold'); eq(T.tone('gearbox', 90), null); eq(T.tone('gearbox', 120), 'hot');
eq(T.tone('cabin', 22, 'cool'), 'cold'); eq(T.tone('cabin', 22, 'heat'), 'heat'); eq(T.tone('cabin', 22, null), null);
eq(T.tone('outside', -10), null, 'no colour for the rest');
eq(T.colour('cold', 'blue'), [61, 139, 255, 255]); eq(T.colour('hot'), [255, 42, 42, 255]); eq(T.colour('warm'), [255, 194, 26, 255]);
ok(T.colour('cold', 'ice') !== T.colour('cold', 'blue'), 'cold colour is selectable');
eq(T.parts({ oil: 70 }, {})[0].c, 'warm', 'oil warming up is yellow');

// cabin trend: cooling / heating after a while, back to normal when steady
const tr = new T.CabinTrend();
eq(tr.feed(30, 0), null, 'no history yet');
eq(tr.feed(29, 25000), 'cool', 'falling');
eq(tr.feed(29, 50000), 'cool');
eq(tr.feed(29.1, 80000), 'cool', 'still inside the one-minute window');
eq(tr.feed(29.1, 110000), null, 'steady again');
eq(tr.feed(30, 140000), 'heat', 'rising');
eq(tr.feed(null, 150000), 'heat', 'a missing reading keeps the state');

// drawing: a picture of the set size, transparent where nothing is drawn, shrinks with many values
const draw = (r, st) => LOOK.render(LOOK.parts(r, st), st, { bold: 'bold', med: 'label' });
const four = draw(R, { lang: 'en' });
eq([four.w, four.h], [LOOK.IW, LOOK.IH]);
ok(four.data.length === LOOK.IW * LOOK.IH * 4, 'RGBA size');
ok(four.k === 1, 'four values at full size');
const two = draw({ oil: 98, coolant: 90 }, {});
ok(two.cw < four.cw, 'a bar of two values is narrower than four');
const all = { show: { oil: 1, coolant: 1, gearbox: 1, cabin: 1, intake: 1, hv: 1, outside: 1, fuel: 1 } };
const many = draw(R, Object.assign({ lang: 'ru' }, all));
ok(many.k < 1, 'many values: smaller type');
ok(many.cw + 72 <= LOOK.IW - 24, 'many values still fit the strip (extras are left out)');
['black', 'smoked', 'glass', 'outline', 'plain'].forEach((l) => ok(draw(R, { look: l }).data.some((b) => b), 'look ' + l));
['row', 'stacked', 'stacked_top'].forEach((l) => ok(draw(R, { layout: l }).data.some((b) => b), 'layout ' + l));
ok(!LOOK.render(null, {}).data.some((b) => b), 'no values: empty picture');

console.log('temp_bar tests: ' + n + ' checks passed');
