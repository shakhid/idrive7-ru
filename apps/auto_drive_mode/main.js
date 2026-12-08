'use strict';
/*
 * auto_drive_mode - "Auto Drive Mode" for a BMW plug-in hybrid with an MGU (iDrive 7): the driving mode by speed, for
 * example Hybrid at low speed and Sport Individual above 30 km/h. The settings are the app's screen; the work is
 * done in the background, started with the car (app.json autostart), with or without the screen opened.
 *
 * It reads the speed, the driving mode and the car's state, and asks for a mode the way the car's own switch does
 * (de.bmw.infotainment.drivingexcitement.FES fesVehicleDynamicSwitchHMI, as eDrive's Battery Control does). Nothing
 * runs while the car is not drive-ready: only the passive subscriptions, no timers, no reading of its own, so it
 * does not keep the car awake. What it decides is in logic.js. The app writes no log of its own: the screen's two lines
 * (the mode and the last switch) are all it shows; the kit's own log stays as it is (a line at exit, errors).
 */
const mgu = require('./kit/mgu');
const { createController } = require('./logic');
const { watchState } = require('./vehiclestate');
const { statusLines, request } = require('./view');

const FES = 'de.bmw.infotainment.drivingexcitement.FES';
const V2 = 'de.bmw.infotainment.vehicle.Vehicle2';

function background(bg) {
    const { settings, signals } = bg;
    /* no log: nothing of the app's own is written, neither to the file nor to the system log (the kit's log is not used) */
    const log = { error() {}, warn() {}, info() {}, debug() {} };
    let fes = null, listener = null;
    const ctrl = createController({
        get: (k) => settings.get(k),
        now: () => Date.now(), setTimeout, clearTimeout,
        send: (mode) => {
            if (!fes || !fes.proxy || typeof signals.set !== 'function') return Promise.reject(new Error('no FES proxy'));
            return signals.set(fes.proxy, 'fesVehicleDynamicSwitchHMI', request(mode), 4000);
        },
        log: (line) => log.info(line),
        changed: () => { if (listener) { try { listener(); } catch (e) { /* the screen is gone */ } } },
    });
    const safe = (name, fn) => (v) => { try { fn(v); } catch (e) { log.warn(name + ': ' + (e && e.message || e)); } };
    log.info('auto drive mode ' + bg.spec.version + ': ' + JSON.stringify({ low: settings.get('low'), high: settings.get('high'),
        up: settings.get('up'), down: settings.get('down'), delay: settings.get('delay'), manual: settings.get('manual'), atStart: settings.get('atStart') }));
    settings.onChange(safe('settings', () => ctrl.reload()));
    // one at a time: the binding takes its set-ups in turn (signals.js)
    Promise.resolve()
        .then(() => signals.watch(V2, '1', { statusCarSpeed2: safe('speed', ctrl.onSpeed) }, log))
        .then(() => signals.watch(FES, '1', { statusFESVehicleDynamicSwitchHMI: safe('mode', ctrl.onMode) }, log))
        .then((s) => { fes = s; if (s && s.error) log.warn('driving mode: ' + s.error); })
        .then(() => watchState(signals, log, safe('state', ctrl.onState)))
        .catch((e) => log.warn('start: ' + (e && e.message || e)));
    return { ctrl, setListener: (fn) => { listener = fn; } };
}

mgu.run({
    background,
    async start(ctx) {
        const ui = ctx.ui;
        const bgx = ctx.background;
        const show = () => {
            if (!bgx) return Promise.resolve();
            const lines = statusLines(bgx.ctrl.status());
            return Promise.all([ui.text('STATUS', lines[0]), ui.text('LAST', lines[1])]);
        };
        show();
        if (bgx) bgx.setListener(show);
    },
});

