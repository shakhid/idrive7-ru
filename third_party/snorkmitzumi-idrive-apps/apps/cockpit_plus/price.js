'use strict';
/**
 * price.js - Cockpit +: the fuel price as a sheet (kit/sheet.js), set to the hundredth with buttons and the knob.
 * The idea and the layout are Live Data's (cauliflowermossgrape, MIT, apps/live_data/picker.js priceSheet);
 * rewritten here for Cockpit +.
 *
 *   priceSheet(o)  buttons -10 / -1.00 / -0.10 / -0.01 / +0.01 / +0.10 / +1.00 / +10, the knob a step that fits the
 *                  price (0.10 under 20, 1 under 200, else 10), Keep (press, push left) closes. o:
 *                    price(), nudge(by), keep(), currency()
 */
const { withAlpha } = require('./kit/canvas');

const STEPS = [[-10, '-10'], [-1, '-1.00'], [-0.1, '-0.10'], [-0.01, '-0.01'], [0.01, '+0.01'], [0.1, '+0.10'], [1, '+1.00'], [10, '+10']];
const HINT = { 0.1: 'Knob: +/-0.10  -  press: keep  -  0: no cost shown', 1: 'Knob: +/-1  -  press: keep  -  0: no cost shown', 10: 'Knob: +/-10  -  press: keep  -  0: no cost shown' };
const knobStep = (p) => (p < 20 ? 0.1 : p < 200 ? 1 : 10);

function priceSheet(o) {
    const keep = () => { o.keep(); return 'close'; };
    return {
        title: 'Fuel price',
        draw(r, t) {
            r.clear(t.bg);
            r.text('FUEL PRICE', 800, 104, 24, t.dim, { align: 'center', font: 'bold', spacing: 2 });
            r.text(o.price().toFixed(2), 800, 232, 120, t.text, { align: 'center', font: 'num' });
            r.text(o.currency() + ' a litre', 800, 278, 26, t.dim, { align: 'center' });
            const targets = [], bw = 168, gap = 12, x0 = 800 - (STEPS.length * bw + (STEPS.length - 1) * gap) / 2, by = 318;
            STEPS.forEach(([d, label], i) => {
                const bx = x0 + i * (bw + gap);
                r.roundRect(bx, by, bw, 64, 32, withAlpha('#ffffff', 0.08));
                r.strokeRoundRect(bx, by, bw, 64, 32, 1.5, withAlpha('#ffffff', 0.25));
                r.text(label, bx + bw / 2, by + 43, 28, t.text, { align: 'center', font: 'bold' });
                targets.push({ x: bx, y: by, w: bw, h: 64, act: () => { o.nudge(d); return null; } });
            });
            const kw = 260, kx = 800 - kw / 2, ky = 404;
            r.roundRect(kx, ky, kw, 64, 32, withAlpha(t.sel || t.accent, 0.9));
            r.text('KEEP', 800, ky + 43, 28, '#ffffff', { align: 'center', font: 'bold', spacing: 1.5 });
            targets.push({ x: kx, y: ky, w: kw, h: 64, act: keep });
            r.text(HINT[knobStep(o.price())], 800, 500, 20, t.dim, { align: 'center' });
            return targets;
        },
        move(d) { o.nudge(d * knobStep(o.price())); },
        press: keep,
        back: keep,
        top() { return true; },
    };
}

module.exports = { priceSheet, knobStep };
