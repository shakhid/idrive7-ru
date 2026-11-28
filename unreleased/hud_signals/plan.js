'use strict';
/** hud_signals: settings -> the HUD signals service's files (pure functions, tested without a car). */
const fs = require('fs');
const path = require('path');

const DIR = process.env.HUD_SIGNALS_DIR || '/var/opt/mlurker-hud-signals';
const CONF = path.join(DIR, 'mlurker-hud-signals.local.conf');
const PLACE = path.join(DIR, 'place');
const HUD_W = 800, HUD_H = 480;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Every position and conf value for the current settings (pure: tested without a car). */
function plan(s) {
    const size = s.arrowSize, gap = s.arrowGap;
    const leftX = clamp(Math.round(HUD_W / 2 + s.arrowDx - gap / 2 - size), 0, HUD_W - size);
    const rightX = clamp(Math.round(HUD_W / 2 + s.arrowDx + gap / 2), 0, HUD_W - size);
    const topY = clamp(HUD_H - 112 - size + s.arrowDy, 0, HUD_H - size);
    const bsY = clamp(160 + s.bsDy, 0, HUD_H - 158);
    const bsLeftX = clamp(126 - s.bsDx, 0, HUD_W - 51), bsRightX = clamp(654 + s.bsDx, 0, HUD_W - 51);
    const roX = clamp(130 + s.roDx, 0, HUD_W - 80), roY = clamp(104 + s.roDy, 0, HUD_H - 50);
    const row = s.readoutDir === 'h', step = row ? 84 : 54;
    const ro = [0, 1, 2].map((i) => [roX + (row ? i * step : 0), roY + (row ? 0 : i * step)]);
    return {
        arrows: { left: [leftX, topY], right: [rightX, topY], size },
        bs: { left: [bsLeftX, bsY], right: [bsRightX, bsY] },
        ro,
        conf: {
            left: s.left ? 1 : 0, right: s.right ? 1 : 0, arrow_size: size,
            margin_x: leftX, margin_right_x: HUD_W - rightX - size, margin_y: HUD_H - topY - size,
            color: s.color, opacity: s.opacity,
            blindspot: s.blindspot ? 1 : 0,
            blindspot_margin_x: bsLeftX, blindspot_margin_right_x: HUD_W - bsRightX - 51, blindspot_margin_y: HUD_H - bsY - 158,
            readouts: s.readouts ? 1 : 0, readout_dir: s.readoutDir, readout_x: roX, readout_y: roY, miles: s.miles ? 1 : 0,
        },
        place: ['left ' + leftX + ' ' + topY, 'right ' + rightX + ' ' + topY,
            'bsleft ' + bsLeftX + ' ' + bsY, 'bsright ' + bsRightX + ' ' + bsY,
            'gear ' + ro[0].join(' '), 'gas ' + ro[1].join(' '), 'ev ' + ro[2].join(' ')],
    };
}

function write(file, text) {
    try {
        fs.writeFileSync(file, text);
        return null;
    } catch (e) {
        return e;
    }
}

function confText(conf) {
    return '# written by the HUD signals settings app; delete this file to go back to the defaults\n'
        + Object.keys(conf).map((k) => k + ' = ' + conf[k]).join('\n') + '\n';
}

/** Write both files; returns 'ok', 'nodir' (service not installed) or 'denied'. */
function apply(p) {
    if (!fs.existsSync(DIR)) return 'nodir';
    const a = write(CONF, confText(p.conf)), b = write(PLACE, p.place.join('\n') + '\n');
    return a || b ? 'denied' : 'ok';
}


module.exports = { plan, confText, apply, DIR, CONF, PLACE, HUD_W, HUD_H };
