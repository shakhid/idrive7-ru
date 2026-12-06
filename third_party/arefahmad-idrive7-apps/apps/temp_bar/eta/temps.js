'use strict';
/**
 * temps.js - what Temp Bar shows: the values, their order, colours (Redline's thresholds), units and words.
 * Pure logic, no car access: main.js feeds it readings, look.js draws what parts() returns.
 *
 *   parts(readings, opts) -> [{ k, label, v, u, c }] the values to draw (one per shown value), or null
 *
 * readings: { oil, coolant, gearbox, cabin, intake, hv, outside, fuel } in deg C (fuel in L/h);
 *           a missing / null reading is left out and the others close up (no gap).
 * opts:     { show: {key: bool}, order: [keys], unit: 'c' | 'f', lang: 'en' | 'ru', cold: 'blue' | 'ice' | 'vfd',
 *             cabinTrend: 'cool' | 'heat' | null }
 */
const KEYS = ['oil', 'coolant', 'gearbox', 'cabin', 'intake', 'hv', 'outside', 'fuel'];
const DEFAULT_SHOW = { oil: true, coolant: true, gearbox: true, cabin: true, intake: false, hv: false, outside: false, fuel: false };

const LABELS = {
    en: { oil: 'OIL', coolant: 'COOL', gearbox: 'GBOX', cabin: 'CABIN', intake: 'INTAKE', hv: 'HV BATT', outside: 'OUTSIDE', fuel: 'FUEL' },
    ru: { oil: 'МАСЛО', coolant: 'ОЖ', gearbox: 'АКПП', cabin: 'САЛОН', intake: 'ВПУСК', hv: 'ВВ АКБ', outside: 'УЛИЦА', fuel: 'РАСХОД' },
};
const FUEL_UNIT = { en: { c: 'L/h', f: 'gal/h' }, ru: { c: 'л/ч', f: 'гал/ч' } };

// Redline's thresholds (hud.js TEMPS), deg C: below cold = cold colour, above hot = red; oil is yellow while warming up
const TH = {
    oil: { cold: 60, warm: 75, hot: 130 },
    coolant: { cold: 60, hot: 112 },
    gearbox: { cold: 50, hot: 120 },
};
// colours (RGBA): Redline's standard cold blue, its ice and VFD blues; the warm / hot / heating colours
const COLD = { blue: [61, 139, 255, 255], ice: [90, 168, 255, 255], vfd: [70, 180, 255, 255] };
const TONES = { warm: [255, 194, 26, 255], hot: [255, 42, 42, 255], heat: [255, 159, 10, 255] };

/** The colour name for a reading: 'cold' | 'warm' | 'hot' | 'heat' | null (null = normal, white). */
function tone(key, c, cabinTrend) {
    if (c === null || c === undefined) return null;
    const t = TH[key];
    if (t) {
        if (c >= t.hot) return 'hot';
        if (c < t.cold) return 'cold';
        if (t.warm && c < t.warm) return 'warm';
        return null;
    }
    if (key === 'cabin') return cabinTrend === 'cool' ? 'cold' : cabinTrend === 'heat' ? 'heat' : null;
    return null;
}

/** RGBA for a tone name, with the chosen cold colour. */
function colour(name, cold) {
    if (name === 'cold') return COLD[cold] || COLD.blue;
    return TONES[name] || null;
}

/** The keys to show, in the user's order: `order` first (duplicates dropped), then any it forgot. */
function orderOf(order) {
    const out = [];
    (order || []).concat(KEYS).forEach((k) => { if (KEYS.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    return out;
}

const round = (x) => Math.round(x);

function parts(r, opts) {
    if (!r) return null;
    const o = opts || {};
    const lang = o.lang === 'ru' ? 'ru' : 'en', f = o.unit === 'f';
    const show = Object.assign({}, DEFAULT_SHOW, o.show);
    const out = [];
    orderOf(o.order).forEach((k) => {
        if (!show[k]) return;
        const x = r[k];
        if (x === null || x === undefined || !isFinite(x)) return;
        const c = tone(k, x, o.cabinTrend);
        if (k === 'fuel') {
            out.push({ k: k, label: LABELS[lang][k], v: (f ? x * 0.264172 : x).toFixed(1), u: FUEL_UNIT[lang][f ? 'f' : 'c'], c: null });
        } else {
            const v = f ? round(x * 9 / 5 + 32) : round(x);
            out.push({ k: k, label: LABELS[lang][k], v: String(v), u: f ? '°F' : '°C', c: c });
        }
    });
    return out.length ? out : null;
}

/** A sample for the preview and the app screen. */
const SAMPLE = { oil: 98, coolant: 90, gearbox: 84, cabin: 22, intake: 31, hv: 27, outside: 14, fuel: 6.4 };

/**
 * Cabin trend: cooling / heating, from readings a while apart (the car sends the cabin temperature in 0.1 steps).
 * feed(c, now) -> 'cool' | 'heat' | null
 */
class CabinTrend {
    constructor() { this.h = []; this.state = null; }
    feed(c, now) {
        if (c === null || c === undefined) return this.state;
        this.h.push([now, c]);
        while (this.h.length > 1 && now - this.h[1][0] >= 60000) this.h.shift();      // keep ~one minute
        const old = this.h[0];
        if (now - old[0] < 20000) return this.state;                                   // not enough history yet
        const d = c - old[1];
        if (d <= -0.6) this.state = 'cool';
        else if (d >= 0.6) this.state = 'heat';
        else if (Math.abs(d) < 0.3) this.state = null;
        return this.state;
    }
}

module.exports = { KEYS, DEFAULT_SHOW, LABELS, TH, COLD, TONES, SAMPLE, tone, colour, orderOf, parts, CabinTrend };
