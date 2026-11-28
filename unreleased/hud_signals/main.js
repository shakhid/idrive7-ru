'use strict';
/**
 * hud_signals - settings app for mlurker-hud-signals (a service on the head unit that draws turn arrows, the blind
 * spot warning and gear / range readouts on the HUD through cluster-render).
 *
 * The service has no screen: it reads /var/opt/mlurker-hud-signals/mlurker-hud-signals.local.conf at its start and
 * watches /var/opt/mlurker-hud-signals/place for live positions. This app turns its settings into those two
 * files and shows a preview of the HUD (800 x 480; the car shows the middle part, x 126-679, y 99-379).
 *
 * The app does not restart the service: positions apply at once (place file); size, colour, brightness and on / off
 * apply when the service starts again (restart it, or the head unit's next start).
 */
const fs = require('fs');
const mgu = require('./kit/mgu');

const { plan, apply, DIR, CONF, HUD_W, HUD_H } = require('./plan');
const W = 1280, H = 480;

// ---- drawing (800 x 480 HUD scene shown at SCALE) ----
const SCALE = 0.9, PX = 40, PY = 36;
const rgb = (hex) => '#' + hex;

function drawArrow(cv, x, y, size, dir, color) {
    const s = size, h = s / 2;
    const head = dir < 0 ? [[x, y + h], [x + s * 0.5, y], [x + s * 0.5, y + s]] : [[x + s, y + h], [x + s * 0.5, y], [x + s * 0.5, y + s]];
    cv.quad([head[0], head[1], head[2], head[2]], color);
    const bar = s * 0.3;
    cv.fillRect(dir < 0 ? x + s * 0.5 : x, y + h - bar / 2, s * 0.5, bar, color);
}

function drawWarning(cv, x, y, w, h, color) {   // a triangle outline with a bar and a dot, like the mirror's lamp
    const t = Math.max(3, w * 0.09);
    const A = [x + w / 2, y], B = [x, y + h], C = [x + w, y + h];
    cv.line(A[0], A[1], B[0], B[1], t, color); cv.line(B[0], B[1], C[0], C[1], t, color); cv.line(C[0], C[1], A[0], A[1], t, color);
    cv.fillRect(x + w / 2 - t / 2, y + h * 0.36, t, h * 0.3, color);
    cv.fillRect(x + w / 2 - t / 2, y + h * 0.74, t, t, color);
}

function render(ctx, status) {
    const t = ctx.theme(), s = ctx.settings;
    const v = {}; s.schema.forEach((it) => { v[it.key] = s.get(it.key); });
    const p = plan(v), cv = ctx.canvas(W, H).clear(t.bg);
    const X = (u) => PX + u * SCALE, Y = (u) => PY + u * SCALE, S = (u) => u * SCALE;
    cv.fillRect(PX, PY, S(HUD_W), S(HUD_H), '#000000');
    cv.strokeRoundRect(X(126), Y(99), S(553), S(280), 2, 2, t.dim);        // the part of the scene the car shows
    const col = rgb(v.color);
    if (v.left) drawArrow(cv, X(p.arrows.left[0]), Y(p.arrows.left[1]), S(p.arrows.size), -1, col);
    if (v.right) drawArrow(cv, X(p.arrows.right[0]), Y(p.arrows.right[1]), S(p.arrows.size), 1, col);
    if (v.blindspot) {
        drawWarning(cv, X(p.bs.left[0]), Y(p.bs.left[1] + 53), S(51), S(51), '#f2c230');
        drawWarning(cv, X(p.bs.right[0]), Y(p.bs.right[1] + 53), S(51), S(51), '#f2c230');
    }
    if (v.readouts) {
        const miles = v.miles;
        [['Gear', 'D3'], ['Fuel range', miles ? '312 mi' : '502 km'], ['Electric range', miles ? '17 mi' : '28 km']].forEach((r, i) => {
            cv.text(r[0], X(p.ro[i][0]), Y(p.ro[i][1]), 16, t.dim);
            cv.text(r[1], X(p.ro[i][0]), Y(p.ro[i][1]) + 20, 26, t.text, { literal: true });
        });
    }
    cv.text('Visible area', X(126), Y(392), 16, t.dim);
    const x0 = PX + S(HUD_W) + 40;
    cv.text('HUD signals', x0, PY, 30, t.text);
    const lines = status === 'ok' ? ['Saved to the service.', 'Positions apply at once;', 'size, colour, brightness and', 'on / off apply after the', 'service restarts.']
        : status === 'nodir' ? ['The HUD signals service is not installed.', 'Install it from the Store', '(mlurker/bmw-idrive7-apps).']
            : status === 'denied' ? ['Could not write the service files.', 'The app has no access to the', 'service folder.'] : ['Change a setting to see it here.'];
    lines.forEach((l, i) => cv.text(l, x0, PY + 56 + i * 28, 18, status === 'ok' ? t.ok : status ? t.warn : t.dim));
    return cv;
}

mgu.run({
    async start(ctx) {
        const { ui, settings, log } = ctx;
        let status = '', timer = null;
        const values = () => { const v = {}; settings.schema.forEach((it) => { v[it.key] = settings.get(it.key); }); return v; };
        const draw = () => ui.image('MAIN_GFX', render(ctx, status));
        const save = () => {
            timer = null;
            const p = plan(values());
            status = apply(p);
            log.info('write: ' + status);
            return draw();
        };
        settings.onChange(() => { if (timer) clearTimeout(timer); timer = setTimeout(save, 400); draw(); });
        ui.onClick('BTN_RESET', () => {
            settings.schema.forEach((it) => { if (settings.get(it.key) !== it.default) settings.values[it.key] = it.default; });
            settings.set('left', true);          // saves them all and starts the write
            return draw();
        });
        ctx.loop('MAIN', 1, draw);
        await draw();
        if (fs.existsSync(CONF) || fs.existsSync(DIR)) status = '';
    },
});
