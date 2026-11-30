'use strict';
/**
 * draw.js - the Combo screen: four columns of the same size, in M Vitals' look (kit/runtime/gauges.js).
 *
 *   1  Engine speed over Boost      2  Speed / Power / Torque      3  Trip (Cockpit +; was xDrive)      4  48 V battery over 12 V battery
 *
 *   columns() -> [{ x, y, w, h }] x 4
 *   render(cv, t, d, opts)   d: the frame's values (main.js data()); opts: { settings, peak(k), why(k), redline,
 *                            scaleMax, has48, note (a line in the header, e.g. the Reset peaks confirm), tabs, sel (the
 *                            tab bar's names and the one shown) }. A missing value shows "--" and, on the battery panels, why.
 * Units as M Vitals (P, T, PW, TQ, V there): the car's bar, deg C, kW, Nm and km/h converted for the settings.
 */
const G = require('./kit/gauges');
const { withAlpha } = require('./kit/canvas');

const LEFT = 24, RIGHT = 1576, GAP = 24, HALF_GAP = 16;
const COL_W = (RIGHT - LEFT - 3 * GAP) / 4;           // 370
const GO = '#2fd27a';
/** boostMax setting -> the boost bar's top in bar, in psi and in kPa (M Vitals' BOOST_MAX) */
const BOOST_MAX = { '2.0': [2, 30, 200], '2.5': [2.5, 36, 250], '3.0': [3, 44, 300], '3.5': [3.5, 50, 350] };
/** Pressure units (values arrive in bar): [factor from bar, label, boost decimals] (M Vitals' PRESS; kPa reads whole) */
const PRESS = { bar: [1, 'bar', 2], psi: [14.5038, 'psi', 1], kpa: [100, 'kPa', 0] };
const AWD = { _4WD_STANDARD: '4WD', _4WD_ALTERNATIV: '4WD Sport', _2WD: '2WD', AWDSAND: 'Sand' };

/**
 * The four columns, left to right: same width and height. ex: the room the screen has below the page (cv.extra, where
 * the kit runs the screen with no bar: 2.5.1) - the columns go down into it, each panel taking its share, and what is
 * at a panel's bottom (the gauges, the bars) moves down with it, so no panel ends in an empty strip.
 */
function columns(ex) {
    const out = [];
    for (let i = 0; i < 4; i++) out.push({ x: LEFT + i * (COL_W + GAP), y: G.TOP, w: COL_W, h: G.BOTTOM - G.TOP + (ex || 0), ex: ex || 0 });
    return out;
}
/** A column cut into a top and a bottom panel (16 px apart), as M Vitals' Engine speed over Boost. */
function halves(c) {
    const h = (c.h - HALF_GAP) / 2, ex = c.ex || 0;
    return [{ x: c.x, y: c.y, w: c.w, h, ex: 0, e: ex / 2 }, { x: c.x, y: c.y + h + HALF_GAP, w: c.w, h, ex, e: ex / 2 }];
}
/** A panel in a column (b.ex: it reaches the page's bottom, where G.panel itself adds the room below: not twice). */
function panelIn(cv, t, b, title) { return G.panel(cv, t, b.x, b.y, b.w, b.h - (b.ex || 0), title);
}

/** Unit conversions for the settings (M Vitals'). */
function units(s) {
    const pk = s.get('pressUnit'), pr = PRESS[pk] || PRESS.bar, psi = pk === 'psi', kpa = pk === 'kpa', f = s.get('tempUnit') === 'f', pu = s.get('powerUnit'), tu = s.get('torqueUnit');
    return {
        psi, kpa, P: (b) => (G.isNum(b) ? b * pr[0] : null), pU: pr[1], pDec: pr[2],
        T: (c) => (G.isNum(c) ? (f ? c * 9 / 5 + 32 : c) : null), tU: f ? '°F' : '°C',
        PW: (kw) => (G.isNum(kw) ? kw * ({ kw: 1, hp: 1.34102, ps: 1.35962 }[pu] || 1) : null), pwU: { kw: 'kW', hp: 'hp', ps: 'PS' }[pu] || 'kW',
        TQ: (nm) => (G.isNum(nm) ? nm * ({ nm: 1, lbft: 0.737562, kgm: 1 / 9.80665 }[tu] || 1) : null), tqU: { nm: 'Nm', lbft: 'lb-ft', kgm: 'kgm' }[tu] || 'Nm',
        V: (k) => (G.isNum(k) ? (s.get('speedUnit') === 'mph' ? k * 0.621371 : k) : null), vU: s.get('speedUnit') === 'mph' ? 'mph' : 'km/h',
    };
}
const withUnit = (v, dec, unit) => (G.isNum(v) ? G.fmt(v, dec) + ' ' + unit : '--');
/** A label on the left, its value on the right (one line of a panel). */
function kv(cv, t, x, y, w, label, value, color) {
    cv.text(label, x, y, 18, t.dim, { font: 'bold', spacing: 1.2 });
    cv.text(value, x + w, y, 22, color || (value === '--' ? t.dim : t.text), { align: 'right', font: 'bold' });
}
/** The big number top right of a panel, with its unit (as G.segBar draws it). */
function bigValue(cv, t, x, y, w, text, unit, color) {
    const uw = unit ? cv.textWidth(' ' + unit, 24) : 0;
    cv.text(text, x + w - 22 - uw, y + 58, 52, color || (text === '--' ? t.dim : t.text), { align: 'right', font: 'num' });
    if (unit) cv.text(' ' + unit, x + w - 22, y + 58, 24, t.dim, { align: 'right' });
}

function render(cv, t, d, opts) {
    const s = opts.settings, u = units(s), pk = (k) => (s.get('peaks') ? opts.peak(k) : undefined);
    // the tabs (Driving, Performance, the ambient light's): the note a badge beside them, else centred in the bar
    const tabs = opts.tabs || [];
    G.frame(cv, t, tabs, opts.sel || 0, [d.demo && { text: 'DEMO' }, tabs.length && opts.note && { text: opts.note, color: 'warn' }]);
    if (opts.note && !tabs.length) cv.text(opts.note, 800, 25, 20, t.warn, { align: 'center', font: 'bold', spacing: 1 });
    const [c1, c2, c3, c4] = columns(cv.extra || 0);
    engineColumn(cv, t, d, u, pk, s, opts, c1);
    speedColumn(cv, t, d, u, pk, s, c2);
    tripColumn(cv, t, d, u, pk, s, c3, opts.trip);
    batteryColumn(cv, t, d, u, s, opts, c4);
}

/* ---------- 1: engine speed over boost ---------- */
function engineColumn(cv, t, d, u, pk, s, opts, c) {
    const [a, b] = halves(c), red = opts.redline, max = opts.scaleMax;
    panelIn(cv, t, a, 'Engine speed');
    bigValue(cv, t, a.x, a.y, a.w, G.fmt(d.rpm, 0), 'rpm', G.isNum(d.rpm) && d.rpm >= red ? '#ff4a4a' : null);
    kv(cv, t, a.x + 22, a.y + 88 + a.e / 2, a.w - 44, 'PEAK', withUnit(pk('rpm'), 0, 'rpm'));
    kv(cv, t, a.x + 22, a.y + 112 + a.e / 2, a.w - 44, 'GEAR · SHIFT AT', (gearText(d) || '--') + ' · ' + withUnit(red, 0, 'rpm'));
    G.segBar(cv, t, a.x + 22, a.y + 126 + a.e, a.w - 44, 46, {
        panel: false, value: d.rpm, min: 0, max, step: 500, scale: { every: 2000, div: 1000, size: 20, labelY: 30 }, ramp: 'hot', limit: red,
        marks: [{ value: red, color: 'crit' }], peak: pk('rpm'),
    });
    const bmax = BOOST_MAX[s.get('boostMax')] || BOOST_MAX['2.5'], top = u.psi ? bmax[1] : u.kpa ? bmax[2] : bmax[0], dec = u.pDec;
    panelIn(cv, t, b, 'Boost');
    bigValue(cv, t, b.x, b.y, b.w, G.fmt(u.P(d.boost), dec), u.pU);
    kv(cv, t, b.x + 22, b.y + 88 + b.e / 2, b.w - 44, 'TARGET', withUnit(u.P(d.boostTarget), dec, u.pU));
    kv(cv, t, b.x + 22, b.y + 112 + b.e / 2, b.w - 44, 'PEAK', withUnit(u.P(pk('boost')), dec, u.pU));
    G.segBar(cv, t, b.x + 22, b.y + 126 + b.e, b.w - 44, 46, {
        panel: false, value: u.P(d.boost), min: 0, max: top, step: u.psi ? 2 : u.kpa ? 12.5 : 0.125, scale: { every: u.psi ? 10 : u.kpa ? 50 : 0.5, decimals: u.psi || u.kpa ? 0 : 1, size: 20, labelY: 30 },
        ramp: 'hot', limit: top * 0.85, marks: [{ value: top * 0.85, color: 'warn' }], peak: u.P(pk('boost')),
    });
}
/** D / S / M + gear (R, N, P alone), as M Vitals' gearText(). */
function gearText(d) {
    const st = d.stage, m = d.gearMode;
    if (st === 'P' || st === 'R' || st === 'N') return st;
    const g = d.gear, letter = m === 'S' || m === 'M' ? m : 'D';
    if (!G.isNum(g)) return st === 'D' ? letter : null;
    if (g < 0) return 'R';
    if (g === 0) return st === 'D' ? letter : 'N';
    return letter + g;
}

/* ---------- 2: speed, power, torque ---------- */
function speedColumn(cv, t, d, u, pk, s, c) {
    const e = (c.ex || 0) / 2, ph = 190 + e;
    G.panel(cv, t, c.x, c.y, c.w, ph, 'Speed');
    const sp = u.V(G.hold('combo.speed', d.speed, 1000 / (s.get('speedRate') || 10)));
    const sw = cv.text(G.fmt(sp, 0), c.x + 22, c.y + 160 + e / 2, 84, G.isNum(sp) ? t.text : t.dim, { font: 'num' });
    cv.text(u.vU, c.x + 30 + sw, c.y + 160 + e / 2, 24, t.dim);
    const gr = gearText(d);
    if (gr) cv.text(gr, c.x + c.w - 22, c.y + 160 + e / 2, 96, gr[0] === 'M' ? t.crit : gr[0] === 'S' ? t.accent : t.text, { align: 'right', font: 'gear' });
    const pw = d.power || {}, tq = s.get('torqueUnit') === 'kgm' ? (s.get('maxTorqueKgm') || 100) : u.TQ(s.get('torqueMax') || 900);
    const py = c.y + ph + 24, gap = 132 + e;
    G.bar(cv, t, c.x, py, c.w, 92, { label: pw.calc ? 'Power (calc)' : 'Power', value: u.PW(pw.kw), unit: u.pwU, max: u.PW(s.get('maxPower')), niceMax: true, ramp: 'hot', peak: u.PW(pk('power')), peakText: true });
    G.bar(cv, t, c.x, py + gap, c.w, 92, { label: 'Torque', value: u.TQ(d.torque), unit: u.tqU, decimals: s.get('torqueUnit') === 'kgm' ? 1 : 0, max: tq, niceMax: false, ramp: 'hot', peak: u.TQ(pk('torque')), peakText: true });   // ends at the setting
}

/* ---------- 3: Trip (was xDrive; Cockpit +) ---------- */
/**
 * The trip card: the fuel consumption now, this trip's distance, time and fuel, its cost, and today's and this month's.
 * o = opts.trip: { lph (l/h now or null), approx, trip: the trip's summary (trips.shown()) or null, price, cur, today, month }.
 * The tyres stay top right, as beside the xDrive card they replace.
 */
function tripColumn(cv, t, d, u, pk, s, c, o) {
    panelIn(cv, t, c, 'Trip');
    const e = (c.ex || 0) / 2, l = c.x + 22, w = c.w - 44, r = o || {}, tr = r.trip, mi = s.get('speedUnit') === 'mph', cur = r.cur || '\u20ac';
    tyreGrid(cv, t, d.tyres, u, c);
    // the consumption now: l/100 km above 5 km/h, else l/h (standing); "~" until the scaling is from a few trips
    cv.text('CONSUMPTION NOW', l, c.y + 76, 18, t.dim, { font: 'bold', spacing: 1.2 });
    const speed = G.isNum(d.speed) ? d.speed : null;
    let big = '--', unit = '';
    if (G.isNum(r.lph) && speed !== null && speed > 5) {
        const l100 = r.lph / speed * 100;
        big = mi ? G.fmt(235.215 / l100, 1) : G.fmt(l100, 1); unit = mi ? 'mpg' : 'l/100 km';
    } else if (G.isNum(r.lph)) { big = G.fmt(r.lph, 1); unit = 'l/h'; }
    const approx = big !== '--' && r.approx ? '~' : '';
    const bw = cv.text(approx + big, l, c.y + 134 + e / 2, 56, big === '--' ? t.dim : t.text, { font: 'num' });
    if (unit) cv.text(unit, l + 8 + bw, c.y + 134 + e / 2, 22, t.dim, { font: 'bold' });
    const D = (km) => (mi ? km * 0.621371 : km), dU = mi ? 'mi' : 'km';
    const mins = tr ? Math.max(0, (tr.end - tr.start) / 60000) : null, hm = mins === null ? '--' : Math.floor(Math.round(mins) / 60) + ':' + String(Math.round(mins) % 60).padStart(2, '0');
    kv(cv, t, l, c.y + 176 + e, w, 'DISTANCE', tr ? G.fmt(D(tr.km), 1) + ' ' + dU : '--');
    kv(cv, t, l, c.y + 204 + e, w, 'TIME', hm);
    kv(cv, t, l, c.y + 232 + e, w, 'FUEL USED', tr && G.isNum(tr.fuel) ? G.fmt(tr.fuel, 1) + ' l' : '--');
    // the cost of this trip, big; today's and this month's under it
    const money = (x) => (G.isNum(x) ? G.fmt(x, 2) + ' ' + cur : '--');
    cv.text('FUEL COST', l, c.y + 276 + 1.5 * e, 18, t.dim, { font: 'bold', spacing: 1.2 });
    const cost = tr && G.isNum(tr.cost) ? tr.cost : null;
    const cw = cv.text(cost === null ? '--' : G.fmt(cost, 2), l, c.y + 330 + 1.5 * e, 56, cost === null ? t.dim : t.text, { font: 'num' });
    if (cost !== null) cv.text(cur, l + 8 + cw, c.y + 330 + 1.5 * e, 24, t.dim, { font: 'bold' });
    kv(cv, t, l, c.y + 356 + 2 * e, w, 'TODAY', money(r.today));
    kv(cv, t, l, c.y + 382 + 2 * e, w, 'MONTH', money(r.month));
}

/**
 * The tyres, top right of the xDrive panel beside its title, as the car stands (front on top): pressure / temperature
 * per tyre in the units chosen, "2.4/20". Under the car's target pressure by over 0.2 bar: in the warning colour.
 */
function tyreGrid(cv, t, ty, u, c) {
    if (!ty) return;
    const dec = u.psi || u.kpa ? 0 : 1, colW = 74, xr = c.x + c.w - 22;
    [['FL', 'FR'], ['RL', 'RR']].forEach((row, r) => row.forEach((w, k) => {
        const x = ty[w] || {}, p = u.P(x.p), tt = u.T(x.t);
        const text = (G.isNum(p) ? G.fmt(p, dec) : '--') + (G.isNum(tt) ? '/' + G.fmt(tt, 0) : '');
        const low = G.isNum(x.p) && G.isNum(x.pt) && x.p < x.pt - 0.2;
        cv.text(text, xr - (1 - k) * colW, c.y + 40 + r * 24, 18, low ? t.warn : G.isNum(p) ? t.text : t.dim, { align: 'right', font: 'bold' });
    }));
}

/* ---------- 4: 48 V battery over 12 V battery ---------- */
function batteryColumn(cv, t, d, u, s, opts, c) {
    const show48 = s.get('battery48') === 'on' || (s.get('battery48') !== 'off' && opts.has48 !== false);
    // a hybrid (no 48 V battery, the high-voltage one answers): its battery over the 12 V one
    if (!show48 && opts.hasHv) { const [a, b] = halves(c); battery(cv, t, a, 'Traction battery', d.hv, 'hv', u, opts); battery(cv, t, b, '12 V battery', d.b12, 'b12', u, opts); return; }
    if (!show48) { battery(cv, t, c, '12 V battery', d.b12, 'b12', u, opts); return; }
    const [a, b] = halves(c);
    battery(cv, t, a, '48 V battery', d.b48, 'b48', u, opts);
    battery(cv, t, b, '12 V battery', d.b12, 'b12', u, opts);
}
const STATE_COLOR = (t, st) => (st === 'CHARGING' ? GO : st === 'SUPPLYING' ? t.warn : t.dim);
function battery(cv, t, box, title, x, key, u, opts) {
    const B = require('./batteries');
    panelIn(cv, t, box, title);
    const e = box.e != null ? box.e : (box.ex || 0) / 2;
    const is48 = key === 'b48' || key === 'hv', v = x || {}, any = G.isNum(v.soc) || G.isNum(v.v);
    const st = key === 'hv' ? (!G.isNum(v.kw) ? null : v.kw > 0.3 ? 'SUPPLYING' : v.kw < -0.3 ? 'CHARGING' : 'IDLE') : B.state(v.a, is48 ? null : v.v);
    const r = box.x + box.w - 22, l = box.x + 22;
    if (st) cv.text(st, r, box.y + 42, 20, STATE_COLOR(t, st), { align: 'right', font: 'bold', spacing: 1.5 });
    cv.text('CHARGE', l, box.y + 76, 18, t.dim, { font: 'bold', spacing: 1.2 });
    const pw = cv.text(G.fmt(v.soc, 0), l, box.y + 130 + e / 2, 56, G.isNum(v.soc) ? t.text : t.dim, { font: 'num' });
    cv.text('%', l + 6 + pw, box.y + 130 + e / 2, 24, t.dim, { font: 'bold' });
    const sign = (n, dec, unit) => (G.isNum(n) ? (n > 0 ? '+' : '') + G.fmt(n, dec) + ' ' + unit : '--');
    // the power into the battery, as the 48 V panel's kW: the 12 V one in W (voltage x current), + = charging
    const w12 = !is48 && G.isNum(v.v) && G.isNum(v.a) ? v.v * v.a : null;
    // (a car with no unit that gives the 12 V current, opts.no12A: the voltage alone, the state from it above)
    const second = is48 ? '  ·  ' + sign(v.kw, 2, 'kW') : opts.no12A ? '' : '  ·  ' + sign(w12, 0, 'W');
    cv.text(withUnit(v.v, key === 'hv' ? 0 : is48 ? 1 : 2, 'V') + second, r, box.y + 100 + e / 2, 22, any ? t.text : t.dim, { align: 'right', font: 'bold' });
    // the charge as 10 segments, as eDrive's battery icon
    const sy = box.y + 150 + e, sw = (box.w - 44) / 10, f = G.isNum(v.soc) ? G.clamp(v.soc / 100, 0, 1) : 0;
    const col = !G.isNum(v.soc) ? t.tick : v.soc < 25 ? t.crit : v.soc < 45 ? t.warn : GO;
    for (let k = 0; k < 10; k++) cv.roundRect(l + k * sw, sy, sw - 5, 24, 3, f * 10 > k + 0.05 ? col : withAlpha(t.track || '#333', 0.9));
    // under the charge: health and temperature, or why there is nothing to show
    const ht = (G.isNum(v.soh) ? G.fmt(v.soh, 0) + ' %' : '--') + ' · ' + withUnit(u.T(key === 'hv' ? (v.temp && v.temp.avg) : v.temp), 0, u.tU);
    if (any) kv(cv, t, l, box.y + 204 + e, box.w - 44, 'HEALTH · TEMP', ht);
    else cv.text(opts.why(key), l, box.y + 204 + e, 18, t.dim);
}

/* ---------- the Batteries tab: the high-voltage battery and the 12 V battery ---------- */
/**
 * The high-voltage battery, a wide panel: the charge as the big number and the ten segments (as battery()), under it
 * two columns - energy in the battery now, power, pack voltage / health, temperature (average, lowest and highest cell).
 * x: reads.hvFresh() + energy + temp; a missing value shows "--" and, with none at all, why.
 */
function hvPanel(cv, t, box, x, u, opts) {
    panelIn(cv, t, box, 'High-voltage battery');
    const e = box.e != null ? box.e : (box.ex || 0) / 2, v = x || {}, any = G.isNum(v.soc) || G.isNum(v.v) || G.isNum(v.soh);
    const r = box.x + box.w - 22, l = box.x + 22;
    const st = !G.isNum(v.kw) ? null : v.kw > 0.3 ? 'SUPPLYING' : v.kw < -0.3 ? 'CHARGING' : 'IDLE';
    if (st) cv.text(st, r, box.y + 42, 20, STATE_COLOR(t, st), { align: 'right', font: 'bold', spacing: 1.5 });
    cv.text('CHARGE', l, box.y + 76, 18, t.dim, { font: 'bold', spacing: 1.2 });
    const pw = cv.text(G.fmt(v.soc, 0), l, box.y + 130 + e / 2, 56, G.isNum(v.soc) ? t.text : t.dim, { font: 'num' });
    cv.text('%', l + 6 + pw, box.y + 130 + e / 2, 24, t.dim, { font: 'bold' });
    if (G.isNum(v.energy)) {         // (the unit apart: a whole-string word for the Russian one)
        const uw = cv.textWidth(' kWh', 22);
        cv.text(G.fmt(v.energy, 1), r - uw, box.y + 100 + e / 2, 22, t.text, { align: 'right', font: 'bold' });
        cv.text(' kWh', r, box.y + 100 + e / 2, 22, t.dim, { align: 'right' });
    }
    // the charge as 10 segments, as eDrive's battery icon
    const sy = box.y + 150 + e, sw = (box.w - 44) / 10, f = G.isNum(v.soc) ? G.clamp(v.soc / 100, 0, 1) : 0;
    const col = !G.isNum(v.soc) ? t.tick : v.soc < 15 ? t.crit : v.soc < 30 ? t.warn : GO;
    for (let k = 0; k < 10; k++) cv.roundRect(l + k * sw, sy, sw - 5, 24, 3, f * 10 > k + 0.05 ? col : withAlpha(t.track || '#333', 0.9));
    if (!any) { cv.text(opts.why('hv'), l, box.y + 204 + e, 18, t.dim); return; }
    const gap = 40, cw = (box.w - 44 - gap) / 2, tp = v.temp || {};
    const sign = (n, dec, unit) => (G.isNum(n) ? (n > 0 ? '+' : '') + G.fmt(n, dec) + ' ' + unit : '--');
    const range = G.isNum(tp.min) && G.isNum(tp.max) && Math.round(tp.min) !== Math.round(tp.max) ? '  (' + G.fmt(u.T(tp.min), 0) + '-' + G.fmt(u.T(tp.max), 0) + ')' : '';
    kv(cv, t, l, box.y + 204 + e, cw, 'POWER', G.isNum(v.kw) ? sign(u.PW(v.kw), 1, u.pwU) : '--');
    kv(cv, t, l + cw + gap, box.y + 204 + e, cw, 'HEALTH', withUnit(v.soh, 0, '%'));
    kv(cv, t, l, box.y + 244 + e, cw, 'VOLTAGE', withUnit(v.v, 0, 'V'));
    kv(cv, t, l + cw + gap, box.y + 244 + e, cw, 'TEMPERATURE', G.isNum(tp.avg) ? G.fmt(u.T(tp.avg), 0) + ' ' + u.tU + range : '--');
}
/** The Batteries tab: the high-voltage battery (two columns wide) and the 12 V battery beside it. d: { hv, b12 }. */
function renderBatteries(cv, t, d, opts) {
    const u = units(opts.settings), tabs = opts.tabs || [], ex = cv.extra || 0;
    G.frame(cv, t, tabs, opts.sel || 0, [d.demo && { text: 'DEMO' }, opts.note && { text: opts.note, color: 'warn' }]);
    const w = 2 * COL_W + GAP, h = G.BOTTOM - G.TOP + ex;
    hvPanel(cv, t, { x: LEFT, y: G.TOP, w, h, ex, e: ex / 2 }, d.hv, u, opts);
    battery(cv, t, { x: LEFT + w + GAP, y: G.TOP, w, h, ex, e: ex / 2 }, '12 V battery', d.b12, 'b12', u, { no12A: opts.no12A, why: opts.why });
}

module.exports = { columns, halves, render, renderBatteries, units, gearText, COL_W };
