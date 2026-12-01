'use strict';

// Cockpit Plus (apps/cockpit_plus; a copy of test_combo.js with its xDrive checks changed for the oil / coolant and
// traction battery columns) against stubbed kit modules (mgu, the read-only diagnostic link) and, where a check needs it,
// a clock and timers moved by hand. No SDK, vehicle or capture needed:
//   node kit/tools/test_combo.js

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EventEmitter = require('events');
const Module = require('module');

const ROOT = path.join(__dirname, '..', '..'), KIT = path.join(ROOT, 'kit', 'runtime'), APP = path.join(ROOT, 'apps', 'cockpit_plus');
const MAIN = path.join(APP, 'main.js');
const SPEC = JSON.parse(fs.readFileSync(path.join(APP, 'app.json'), 'utf8'));
const { Recorder: Canvas } = require(path.join(KIT, 'record'));
const themes = require(path.join(KIT, 'themes'));

// the app's link: the last ReadOnlyDiag made (tests drive its replies through link.answer)
let app = null, link = null, stubDiag = null;
class FakeLink extends EventEmitter {
    constructor() { super(); this.available = false; this.ready = false; this.asked = []; this.answer = () => null; link = this; }
    async init() { return this; }
    silent() { return false; }
    wake() {}
    cancel() {}
    async physical(ecu, sid, data, timeoutMs, accept, opts) {
        this.asked.push({ ecu, sid, data: data.slice(), opts });
        return this.answer(ecu, sid, data);
    }
}
// Ambient config's tabs (shared/ambient_config/ambient_page.js, taken at build time): a stand-in that records what the
// app asks of it; test_ambient_*.js check the real one
const fakeAmb = {
    calls: [], page: 0,
    tabs: () => ['Ambient', 'Animations', 'Modes'],
    draw(cv, t) { cv.text('AMBIENT TAB ' + this.page, 100, 100, 20, t.text); },
    select(i) { this.page = i; this.calls.push('select ' + i); }, tap(x, y) { this.calls.push('tap ' + x + ',' + y); },
    wants: () => true, leave() { this.calls.push('leave'); }, dirty() {}, original() { this.calls.push('original'); },
};
// the ambient service's parts main.js switches (Settings > Tabs > Ambient): each call kept in fakeAmb.calls
const fakeParts = () => ({
    lights: { hold: (k, on) => { if (k === 'off') fakeAmb.calls.push('hold off ' + on); return Promise.resolve(); }, carColour: () => fakeAmb.calls.push('carColour') },
    control: { apply: () => fakeAmb.calls.push('apply') },
    owner: { since: 0, start() { fakeAmb.calls.push('owner start'); }, stop() { fakeAmb.calls.push('owner stop'); } },
});
const stubs = {
    './kit/mgu': { run(a) { app = a; } },
    './ambient_page': { background: async (bg, o) => { fakeAmb.calls.push('background ' + JSON.stringify(o)); return fakeParts(); },
        mount: (ctx, parts, o) => { fakeAmb.calls.push('mount ' + JSON.stringify({ strobe: o.strobe, names: o.names })); fakeAmb.page = 0; return fakeAmb; } },
    './kit/readonly-diag': { ReadOnlyDiag: FakeLink, MAX_DIDS: 8, seatMotors: (l) => (target, motor, action, pwm) => l.physical(target, 0x2E, [0xD7, 0x08, motor, action, pwm]) },
};
const load = Module._load;
Module._load = function (req, parent, isMain) {
    if (stubs[req]) return stubs[req];
    // the read-only link's private Diag (check '4. timing options reach the link')
    if (req === './diag' && stubDiag && parent && /readonly-diag\.js$/.test(parent.filename)) return Object.assign({}, load.call(this, req, parent, isMain), { Diag: stubDiag });
    if (req.startsWith('./kit/')) return load.call(this, path.join(KIT, req.slice(6)), parent, isMain);
    return load.call(this, req, parent, isMain);
};
// every text drawn (the page's and the cached layers' - panel titles, bar labels) goes to `sink` while it is set;
// the kit's gauges are loaded fresh per boot / module, so their layer cache is empty and titles are drawn again
let sink = null;
const textOf = Canvas.prototype.text;
Canvas.prototype.text = function (str, ...rest) { if (sink) sink.push(String(str)); return textOf.call(this, str, ...rest); };
// the page's buttons (G.button) as the kit's Recorder keeps them, so a check can press one
Canvas.prototype.target = function (x, y, w, h, run, key) { (this.targets || (this.targets = [])).push({ x, y, w, h, run, key: String(key) }); return this; };
const freshKit = () => { delete require.cache[path.join(KIT, 'gauges.js')]; };
const appModule = (name) => { freshKit(); const f = path.join(APP, name + '.js'); delete require.cache[f]; return require(f); };
/** Texts drawn by fn() (sync or async). */
async function textsOf(fn) { const out = []; sink = out; try { await fn(); } finally { sink = null; } return out; }

/** Settings as in app.json, with overrides. */
function settingsOf(over) {
    const S = {};
    SPEC.settings.forEach((s) => { S[s.key] = s.default; });
    Object.assign(S, over || {});
    const handlers = [];
    return { S, get: (k) => S[k], set: (k, v) => { S[k] = v; handlers.forEach((fn) => fn(k, v)); }, onChange: (fn) => handlers.push(fn) };
}

// every app started by boot(): hidden after each check, so its diagnostic reader stops (it keeps running otherwise)
const booted = [];
/* Every watch the app makes, checked against app.json "signals" (its SOME/IP manifest), as the SDK does on the car: a
 * field, interface or instance not listed there is refused ("Unknown event"; 3.1.2's AutoTime and the car's units were
 * never listed, so they never came). Recorded here, asserted by a check below. */
const unlisted = [];
function listed(iface, inst, handlers) {
    const e = SPEC.signals[iface];
    if (!e) { unlisted.push(iface); return; }
    if (e === '*') return;
    if (String(inst) !== String(e._instances || '1')) unlisted.push(iface + ' instance ' + inst + ' (listed: ' + (e._instances || '1') + ')');
    Object.keys(handlers || {}).forEach((f) => { if (!Object.prototype.hasOwnProperty.call(e, f)) unlisted.push(iface + '.' + f); });
}
/** One start of the app; draw() renders a frame and returns its texts. */
async function boot(dir, opts) {
    opts = opts || {};
    freshKit();
    delete require.cache[MAIN];
    ['values', 'signals', 'batteries', 'reads', 'draw', 'demo', 'mview'].forEach((n) => { delete require.cache[path.join(APP, n + '.js')]; });
    require(MAIN);
    const settings = settingsOf(Object.assign({ demo: 'on' }, opts.settings));
    const vis = opts.vis || { shown: true, handlers: [] };
    booted.push(vis);
    const clicks = {};
    let frame = null, last = null, tab = null, tap = null, tilt = null;
    const hidden = [], opened = [], rates = [];
    const ctx = {
        ui: { onClick: (k, fn) => { clicks[k] = fn; }, text() {}, image: async () => {}, isVisible: (n) => n === 'MAIN' && vis.shown, onVisible: (fn) => vis.handlers.push(fn), comp: () => ({}) },
        settings, log: opts.log || { info() {}, warn() {}, error() {} }, spec: SPEC, dataDir: dir,
        signals: { watch: (iface, inst, handlers, ...rest) => { listed(iface, inst, handlers); return (opts.watch || (() => Promise.resolve({ available: false })))(iface, inst, handlers, ...rest); } },
        onTab(fn) { tab = fn; }, onTilt(fn) { tilt = fn; }, mapStyle: () => !!opts.map, openSettings() { opened.push('settings'); }, hideButton(id) { hidden.push(id); }, onScroll() {}, onTap(fn) { tap = fn; }, loop(n, fps, fn) { frame = fn; return { fps: (r) => rates.push(r) }; },
        theme: () => themes.theme('m_tricolour'),
        canvas: (w, h) => { const cv = new Canvas(w, h); cv.own = opts.own !== false; last = cv; return cv; },
    };
    await app.start(ctx);
    return {
        ctx, settings, vis, clicks, rates,
        draw: () => textsOf(() => frame()),
        tab: (i) => textsOf(() => tab(i)), tap: (x, y) => tap(x, y), hidden, opened, tilt: (d) => tilt(d),
        /** press the page button with this key (drawn on the last frame) */
        press: (key) => { const b = ((last && last.targets) || []).find((x) => x.key === key); assert(b, 'no button ' + key + ': ' + ((last && last.targets) || []).map((x) => x.key).join(' ')); return textsOf(() => b.run()); },
        canvas: () => last,
    };
}


/* ---------- 3-year simulation: Cockpit Plus on a 530e (no 48 V, high-voltage battery, 12 V) ---------- */
const DAYS = Number(process.env.DAYS || 1095), DRIVES = Number(process.env.DRIVES || 2), DRIVE_S = Number(process.env.DRIVE_S || 600);
const LONG_S = Number(process.env.LONG_S || 0);
let clock = Date.UTC(2026, 11, 1, 7, 0, 0);
const realNow = Date.now;
Date.now = () => clock;
let timers = [], seq = 0;
const add = (fn, ms, every) => { const tm = { fn, ms: Math.max(1, ms || 0), at: clock + Math.max(1, ms || 0), every, id: ++seq, unref() { return tm; }, ref() { return tm; }, hasRef: () => true }; timers.push(tm); return tm; };
global.setTimeout = (fn, ms, ...a) => add(() => fn(...a), ms, false);
global.setInterval = (fn, ms, ...a) => add(() => fn(...a), ms, true);
global.clearTimeout = global.clearInterval = (tm) => { const i = timers.indexOf(tm); if (i >= 0) timers.splice(i, 1); };
global.setImmediate = global.setImmediate;      // real: flushes promises
const flush = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
async function advance(ms) {
    const end = clock + ms;
    for (;;) {
        let next = null;
        for (const t of timers) if (!next || t.at < next.at) next = t;
        if (!next || next.at > end) break;
        clock = Math.max(clock, next.at);
        if (next.every) next.at = clock + next.ms; else timers.splice(timers.indexOf(next), 1);
        try { const r = next.fn(); if (r && r.then) r.catch(() => {}); } catch (e) { /* app's own */ }
        await flush();
    }
    clock = end;
}

// the car's diagnostic replies: a G30 530e - no 48 V unit, the SME (7) with the high-voltage battery, the DME's 12 V values
function answer530e(ecu, sid, data) {
    const did = sid === 0x22 ? (data[0] << 8) | data[1] : null;
    const soc = 30 + 40 * Math.abs(Math.sin(clock / 3.6e6));
    if (ecu === 7 && did === 0xDDBC) { const x = Math.round(soc * 10); return [0x62, 0xDD, 0xBC, x >> 8, x & 0xFF]; }
    if (ecu === 7 && did === 0xDDB4) return [0x62, 0xDD, 0xB4, 35500 >> 8, 35500 & 0xFF];
    if (ecu === 7 && did === 0xDD69) { const x = (-2200) >>> 0; return [0x62, 0xDD, 0x69, (x >>> 24) & 0xFF, (x >>> 16) & 0xFF, (x >>> 8) & 0xFF, x & 0xFF]; }
    if (ecu === 7 && did === 0xDD7B) return [0x62, 0xDD, 0x7B, 94];
    if (ecu === 18 && did === 0xF442) return [0x62, 0xF4, 0x42, 12600 >> 8, 12600 & 0xFF];
    if (ecu === 18 && did === 0x5852) { const raw = Math.round((1.6 + 200) / 0.02); return [0x62, 0x58, 0x52, raw >> 8, raw & 0xFF]; }
    if (ecu === 18 && did === 0x40AD) return [0x62, 0x40, 0xAD, 84, 0, 80, 0, 79, 0, 78, 0, 77, 0, 76].concat(new Array(12).fill(0));
    if (ecu === 18 && did === 0x5854) return [0x62, 0x58, 0x54, Math.round((19 + 48) / 0.75)];
    if (ecu === 18 && did === 0x59AA) return [0x62, 0x59, 0xAA, 92];
    if (sid === 0x22) return [0x7F, 0x22, 0x31];
    return null;
}

const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'plus3y-'));
let odo = 42000, fuel = 40;
const exitHandlers = [];
const realOn = process.on.bind(process);
process.on = (ev, fn) => { if (ev === 'exit') { exitHandlers.push(fn); return process; } return realOn(ev, fn); };

function dirSize() {
    let total = 0; const files = {};
    const walk = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f), st = fs.statSync(p); if (st.isDirectory()) walk(p); else { total += st.size; files[path.relative(dir, p)] = st.size; } });
    walk(dir); return { total, files };
}
const heapMB = () => { if (global.gc) global.gc(); return process.memoryUsage().heapUsed / 1048576; };

/** One start of the head unit: the app boots, the car is driven for driveS seconds, the head unit goes to sleep. */
async function oneDrive(driveS, tabs) {
    timers = [];
    exitHandlers.length = 0;
    const st = {};
    const b = await boot(dir, { settings: Object.assign({ demo: 'off' }, process.env.TRIPS_OFF ? { tabTrips: false } : {}), watch: (iface, inst, h) => { st[iface.split('.').pop()] = h; return Promise.resolve({ iface, available: true }); } });
    const lk = getLinkNow();
    if (lk) { lk.available = true; lk.ready = true; lk.answer = answer530e; lk.emit && lk.emit('ready'); }
    await flush();
    const send = (iface, f, v) => { const h = st[iface]; if (h && h[f]) { try { h[f](v); } catch (e) { /* app's */ } } };
    let frames = 0;
    for (let s = 0; s < driveS; s++) {
        const moving = s > 20 && s < driveS - 30, speed = moving ? 50 + 40 * Math.sin(s / 60) : 0;
        if (moving) odo += speed / 3600;
        if (s % 120 === 0 && fuel > 8) fuel -= 0.4;
        if (s === Math.floor(driveS / 2) && fuel < 15) fuel = 55;      // refuelled at a station with the car on
        if (s === 0) { const L = new Date(clock + 3600000); send('AutoTime', 'current', { date: { year: L.getUTCFullYear(), month: L.getUTCMonth() + 1, day: L.getUTCDate() }, time: { hour: L.getUTCHours(), minute: L.getUTCMinutes(), second: 0 } }); }
        send('VehicleCondition', 'VehicleCondition', { statusConditionVehicle: s < driveS - 10 ? 'FAHREN' : 'PARKEN_BN_IO' });
        send('Vehicle2', 'statusCarSpeed2', { speedVehicleCentreOfGravity: Math.round(speed / 0.015625) });
        send('CDS', 'statusEngineSpeed2', { actualValueRPMEngineCrankshaft: Math.round((moving ? 1500 + 20 * speed : 0) * 4) });
        if (s % 5 === 0) send('CDS', 'statusEngineTemperature', { temperatureEngineDrive: Math.min(95, 20 + s / 6) + 48, temperatureEngineOilDrive: Math.min(110, 20 + s / 5) + 48 });
        if (s % 30 === 0) send('KombiIF', 'statusRangeTankStatus', { fluidLevelFuelTank: Math.round(fuel), mileageKilometre: Math.floor(odo) });
        if (s % 30 === 0) send('Efficiencytainment2', 'statusBatteryTemperature', [{ actualValueTemperatureHighVoltageStorage: 74, actualValueTemperatureHighVoltageStorageMinimum: 73, actualValueTemperatureHighVoltageStorageMaximum: 76 }]);
        await advance(1000);
        if (link && link.asked) link.asked.length = 0;      // (the test rig's record of every request, not the app's)
        // the screen: a frame every 2 s on the tab the driver has open
        if (s % 2 === 0) { await b.draw(); frames++; }
        if (tabs && s % 60 === 0) { try { await b.tab((s / 60) % 6); } catch (e) { /* none */ } }
    }
    if (fuel < 10) fuel = 55;       // refuelled
    b.vis.shown = false;
    exitHandlers.forEach((fn) => { try { fn(); } catch (e) { /* app's */ } });
    timers = [];
    // each start is a new process on the head unit: the test rig's own references to this start let go
    booted.length = 0; unlisted.length = 0; module.children.length = 0;
    return frames;
}
function getLinkNow() { return link; }

(async () => {
    const out = { days: DAYS, drivesPerDay: DRIVES, driveS: DRIVE_S, samples: [] };
    const t0 = realNow();
    if (LONG_S) {
        // one start that never sleeps (ignition on for days): the process's own memory, sampled every simulated hour
        timers = [];
        const st = {};
        const b = await boot(dir, { settings: Object.assign({ demo: 'off' }, process.env.TRIPS_OFF ? { tabTrips: false } : {}), watch: (iface, inst, h) => { st[iface.split('.').pop()] = h; return Promise.resolve({ iface, available: true }); } });
        link.available = true; link.ready = true; link.answer = answer530e;
        const send = (iface, f, v) => { const h = st[iface]; if (h && h[f]) { try { h[f](v); } catch (e) { /* */ } } };
        for (let s = 0; s < LONG_S; s++) {
            const speed = 60 + 40 * Math.sin(s / 300);
            odo += speed / 3600;
            send('VehicleCondition', 'VehicleCondition', { statusConditionVehicle: 'FAHREN' });
            send('Vehicle2', 'statusCarSpeed2', { speedVehicleCentreOfGravity: Math.round(speed / 0.015625) });
            send('CDS', 'statusEngineSpeed2', { actualValueRPMEngineCrankshaft: Math.round((1500 + 20 * speed) * 4) });
            if (s % 5 === 0) send('CDS', 'statusEngineTemperature', { temperatureEngineDrive: 90 + 48 + (s % 7), temperatureEngineOilDrive: 105 + 48 + (s % 11) });
            if (s % 30 === 0) send('KombiIF', 'statusRangeTankStatus', { fluidLevelFuelTank: 30, mileageKilometre: Math.floor(odo) });
            await advance(1000);
            if (link && link.asked) link.asked.length = 0;
            if (s % 2 === 0) await b.draw();
            if (s % 600 === 0) { try { await b.tab((s / 600) % 6); } catch (e) { /* */ } }
            if (s % 3600 === 0) out.samples.push({ hour: s / 3600, heapMB: +heapMB().toFixed(2), timers: timers.length });
        }
        out.disk = dirSize();
    } else {
        let frames = 0;
        for (let d = 0; d < DAYS; d++) {
            for (let k = 0; k < DRIVES; k++) { frames += await oneDrive(DRIVE_S, d % 7 === 0); clock += 6 * 3600 * 1000; }
            clock = Date.UTC(2026, 11, 1, 7, 0, 0) + (d + 1) * 86400000;
            if (d % 30 === 0 || d === DAYS - 1) {
                const ds = dirSize();
                out.samples.push({ day: d + 1, heapMB: +heapMB().toFixed(2), diskKB: +(ds.total / 1024).toFixed(1), files: Object.keys(ds.files).length });
                process.stderr.write('listeners ' + JSON.stringify(process.eventNames().map((e) => [String(e), process.listenerCount(e)])) + ' ');
                process.stderr.write('day ' + (d + 1) + ' disk ' + (ds.total / 1024).toFixed(1) + ' KB heap ' + out.samples[out.samples.length - 1].heapMB + ' MB (' + ((realNow() - t0) / 1000).toFixed(0) + ' s)\n');
            }
        }
        out.frames = frames; out.disk = dirSize();
        try { const tj = JSON.parse(fs.readFileSync(path.join(dir, 'trips.json'), 'utf8')); out.trips = { kept: tj.trips.length, months: Object.keys(tj.monthFuel || {}).length }; } catch (e) { out.trips = String(e); }
        try { out.battery = JSON.parse(fs.readFileSync(path.join(dir, 'battery.json'), 'utf8')); } catch (e) { out.battery = String(e); }
        out.odoKm = Math.round(odo - 42000);
    }
    out.realSeconds = Math.round((realNow() - t0) / 1000);
    console.log(JSON.stringify(out, null, 1));
    process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
