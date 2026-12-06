'use strict';
/**
 * look.js - Temp Bar's picture (the look of ETA Bar by aref, MIT): Inter or Barlow type, Redline's temperature colours,
 * and the strip's materials for the background.
 *
 *   parts(readings, style)  -> [{ k, label, v, u, c }] the values to show, or null   (temps.js)
 *   render(parts, style, fonts) -> { w, h, data } RGBA (straight alpha), w x h = IW x IH
 *
 * style: { look, layout, unit, lang, cold, show, order, cabinTrend }
 *   look    plain    text straight on the strip, with a soft shadow
 *           black    the cluster's own black, rounded, with a hairline rim and a drop shadow
 *           smoked   the same black at 45%: whatever the cluster draws there shows through
 *           glass    a dark glass material over black: a faint lift, a hairline highlight on top
 *           outline  no fill, a thin rim only
 *           bare     text only, no shadow (the island draws its own black pill: island.js)
 *   layout  row      OIL 98 °C   COOL 90 °C ...
 *           stacked  the values in a row, their names small underneath
 *           stacked_top  the names small on top, the values underneath
 * The bar is as wide as its values: few values, a small centred bar; many, smaller type (down to 60 %).
 * Drawn only when the numbers or the style change, never per frame. Node 8.
 */
const { Canvas } = require('./kit/canvas');

const IW = 800, IH = 112;
const LOOKS = ['plain', 'black', 'smoked', 'glass', 'outline'];
// looks an older version saved, and what they are now
const OLD_LOOK = { card: 'black', light: 'outline' };
const lookOf = (l) => OLD_LOOK[l] || (LOOKS.indexOf(l) >= 0 || l === 'bare' ? l : 'black');
const LAYOUTS = ['row', 'stacked', 'stacked_top'];
const T = require('./temps');
const DEFAULT_STYLE = { look: 'black', layout: 'row', unit: 'c', lang: 'en', cold: 'blue', show: T.DEFAULT_SHOW, order: T.KEYS, cabinTrend: null };

const DARK = { v: [255, 255, 255, 255], u: [152, 152, 159, 255] };
const SAMPLE_ROUTE = T.SAMPLE;

/** The values to show. r: readings by key (deg C); style: see above. */
function parts(r, style) {
    return T.parts(r, Object.assign({}, DEFAULT_STYLE, style, { cabinTrend: r && r.cabinTrend }));
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Signed distance from (px, py) to a rounded rect (negative inside). */
function rrDist(px, py, x, y, w, h, r) {
    const qx = Math.abs(px - (x + w / 2)) - (w / 2 - r), qy = Math.abs(py - (y + h / 2)) - (h / 2 - r);
    return Math.min(Math.max(qx, qy), 0) + Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qy, 0) * Math.max(qy, 0)) - r;
}
/** A soft drop shadow under a rounded rect: alpha falls off over blur px, offset dy down. One pass. */
function shadow(cv, x, y, w, h, r, blur, dy, alpha) {
    const x0 = Math.max(0, Math.floor(x - blur)), x1 = Math.min(cv.w, Math.ceil(x + w + blur));
    const y0 = Math.max(0, Math.floor(y + dy - blur)), y1 = Math.min(cv.h, Math.ceil(y + h + dy + blur));
    for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
            const d = rrDist(px + 0.5, py + 0.5, x, y + dy, w, h, r);
            if (d >= blur) continue;
            const t = clamp01(1 - (d + blur * 0.35) / (blur * 1.35));
            const a = alpha * t * t * (3 - 2 * t);
            if (a > 0.004) cv._blend(px, py, [0, 0, 0, 255], a);
        }
    }
}

/** The unit's font: Cyrillic units (л/ч) need the Cyrillic atlas, the rest (°C) use the value's family. */
const ufont = (F, p) => (/[^\x20-\x7e°]/.test(p.u || '') ? F.lab : F.med);

/** Measure each part: label, value and unit widths at a scale k. */
function measure(cv, ps, F) {
    return ps.map((p) => ({
        p: p,
        lw: cv.textWidth(p.label, F.ls, { font: F.lab, literal: true }),
        vw: cv.textWidth(p.v, F.vs, { font: F.bold, literal: true }),
        uw: p.u ? cv.textWidth(p.u, F.us, { font: ufont(F, p), literal: true }) : 0,
    }));
}

function render(ps, style, fontNames) {
    const s = Object.assign({}, DEFAULT_STYLE, style);
    const fn = fontNames || { bold: 'bold', med: 'label' };
    const cv = new Canvas(IW, IH);
    cv.clear([0, 0, 0, 0]);
    if (!ps || !ps.length) return { w: IW, h: IH, data: Buffer.from(cv.d.buffer, cv.d.byteOffset, cv.d.length) };
    const top = s.layout === 'stacked_top', stacked = s.layout === 'stacked' || top;
    s.look = lookOf(s.look);
    const col = DARK;
    // Inter / Barlow have no Cyrillic: the Russian names use the 'cyrillic' atlas the Russian build adds to the kit
    const lab = s.lang === 'ru' ? 'cyrillic' : fn.med;
    const GAP = 8, LGAP = 10, SEP = stacked ? 40 : 30;
    const padX = stacked ? 40 : 36, padY = stacked ? 18 : 20, maxW = IW - 24;
    let k = 1, F, m, cw;
    // the bar is as wide as its values; with many, the type shrinks until it fits (60 % at the smallest)
    ps = ps.slice();
    for (; ; k = Math.round((k - 0.05) * 100) / 100) {
        F = { bold: fn.bold, med: fn.med, lab: lab, vs: Math.round(40 * k), us: Math.round(26 * k), ls: Math.round(21 * k) };
        m = measure(cv, ps, F);
        const colW = (q) => (stacked ? Math.max(q.vw + (q.uw ? GAP + q.uw : 0), q.lw) : q.lw + LGAP + q.vw + (q.uw ? GAP + q.uw : 0));
        m.forEach((q) => { q.w = colW(q); });
        cw = m.reduce((a, q) => a + q.w, 0) + Math.round(SEP * k) * Math.max(0, m.length - 1);
        if (cw + padX * 2 <= maxW) break;
        if (k <= 0.6) {                      // still too wide at 60 %: the last values (the user's order) are left out
            if (ps.length <= 1) break;
            ps.pop(); k = 0.65;
        }
    }
    const sep = Math.round(SEP * k);
    const ch = Math.round((stacked ? 56 : 40) * k);                   // values (+ the name line)

    // the platter: generous padding, a continuous-looking corner
    const pw = Math.min(maxW, Math.round(cw + padX * 2)), ph = Math.round(ch + padY * 2);
    const px = Math.round((IW - pw) / 2), py = Math.round((IH - ph) / 2) - 2;
    const rad = Math.min(ph / 2, 26);
    // the platters use only what the cluster itself shows: its black, and a hairline like its own dividers
    if (s.look === 'black') {
        shadow(cv, px, py, pw, ph, rad, 12, 3, 0.5);
        cv.roundRect(px, py, pw, ph, rad, [0, 0, 0, 255]);
        cv.strokeRoundRect(px + 0.5, py + 0.5, pw - 1, ph - 1, rad, 1, [255, 255, 255, 30]);
    } else if (s.look === 'smoked') {
        cv.roundRect(px, py, pw, ph, rad, [0, 0, 0, 115]);
        cv.strokeRoundRect(px + 0.5, py + 0.5, pw - 1, ph - 1, rad, 1, [255, 255, 255, 26]);
    } else if (s.look === 'glass') {
        cv.roundRect(px, py, pw, ph, rad, [255, 255, 255, 16]);
        cv.strokeRoundRect(px + 0.5, py + 0.5, pw - 1, ph - 1, rad, 1, [255, 255, 255, 34]);
        cv.card(px + rad * 0.6, py + 1, pw - rad * 1.2, 1.2, 0.6, [[0, [255, 255, 255, 60]], [1, [255, 255, 255, 60]]]);
    } else if (s.look === 'outline') {
        cv.strokeRoundRect(px + 0.75, py + 0.75, pw - 1.5, ph - 1.5, rad, 1.5, [255, 255, 255, 64]);
    }

    // the text, centred in the platter
    let x = Math.round((IW - cw) / 2);
    const plain = s.look === 'plain';
    const V = { font: F.bold, literal: true }, L = { font: F.lab, literal: true };
    const UF = (p) => ({ font: ufont(F, p), literal: true });
    const colourOf = (p) => (p.c && T.colour(p.c, s.cold)) || col.v;
    if (stacked) {
        const vb = top ? py + padY + Math.round(54 * k) : py + padY + Math.round(30 * k), lb = top ? py + padY + Math.round(15 * k) : vb + Math.round(26 * k);
        m.forEach((q) => {
            const vuw = q.vw + (q.uw ? GAP + q.uw : 0), vx = x + (q.w - vuw) / 2, c = colourOf(q.p);
            if (plain) cv.text(q.p.v, vx, vb + 2, F.vs, [0, 0, 0, 120], V);
            cv.text(q.p.v, vx, vb, F.vs, c, V);
            if (q.uw) cv.text(q.p.u, vx + q.vw + GAP, vb, F.us, col.u, UF(q.p));
            cv.text(q.p.label, x + (q.w - q.lw) / 2, lb, F.ls, col.u, L);
            x += q.w + sep;
        });
    } else {
        const base = py + padY + Math.round(40 * k) - 5;
        m.forEach((q) => {
            if (plain) cv.text(q.p.label, x, base + 2, F.ls, [0, 0, 0, 120], L);
            cv.text(q.p.label, x, base, F.ls, col.u, L);
            x += q.lw + LGAP;
            const c = colourOf(q.p);
            if (plain) cv.text(q.p.v, x, base + 2, F.vs, [0, 0, 0, 120], V);
            cv.text(q.p.v, x, base, F.vs, c, V);
            x += q.vw;
            if (q.uw) {
                x += GAP;
                if (plain) cv.text(q.p.u, x, base + 2, F.us, [0, 0, 0, 120], UF(q.p));
                cv.text(q.p.u, x, base, F.us, col.u, UF(q.p));
                x += q.uw;
            }
            x += sep;
        });
    }
    return { w: IW, h: IH, data: Buffer.from(cv.d.buffer, cv.d.byteOffset, cv.d.length), cw: Math.round(cw), ch: ch, k: k };
}

module.exports = { IW, IH, LOOKS, LAYOUTS, DEFAULT_STYLE, SAMPLE_ROUTE, parts, render, lookOf, shadow };
