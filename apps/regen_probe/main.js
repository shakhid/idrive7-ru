'use strict';
/*
 * regen_probe - "Regen Probe": reads the head unit's own list of car signals and shows, a page at a time, which ones
 * are about recuperation, coasting (sailing) and the drive modes, and which of them an app may only read and which it
 * may set or call; what the catalog says about the settable ones; and the few values of that kind the car reports, live.
 * The QR page puts the whole report into QR codes (the kit's QR log: kit/runtime/qrlog.js) for phone photos;
 * kit/tools/qrlog_decode.py turns the photos back into the text.
 * It reads a file and subscribes to values. Since 0.4 the "Test write" page can also send ONE value of the car's
 * driving-strategy setting (sailing) or recuperation level when the button is pressed, and reads it back;
 * nothing is sent otherwise (writer.js). A diagnostic for finding out whether "no recuperation when the foot is off
 * the pedal" can be asked of the car at all.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const qr = require('./kit/qr');
const qrlog = require('./kit/qrlog');
const { scan, detail, pages, eventLines, services } = require('./finder');
const { build, pick, OPTIONS } = require('./writer');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';
const VERSION = '0.5.0';
const AUTO_MS = 3000;     // the QR page's slide show: a page every 3 seconds, round and round
// what the live view subscribes to (read only): the sailing state, the recuperation display, the driving mode
const LIVE = [
    { iface: 'de.bmw.infotainment.drivingexcitement.Efficiencytainment', fields: ['statusPowerTrainSailing', 'statusPowerRelativRecuperation'] },
    { iface: 'de.bmw.infotainment.drivingexcitement.FES', fields: ['statusFESVehicleDynamicSwitchHMI'] },
    { iface: 'de.bmw.infotainment.drivingexcitement.Efficiencytainment2', fields: [] },   // only for the test write
];
const MAX_EVENTS = 40;
const SHOWN = ['statusPowerTrainSailing', 'statusPowerRelativRecuperation', 'statusFESVehicleDynamicSwitchHMI'];
const SECTIONS = ['Writable', 'Fields', 'Interfaces', 'Details', 'Live values', 'Services', 'QR codes', 'Test write'];
const LIVE_VIEW = 4, QR_VIEW = 6, WRITE_VIEW = 7;
const W = 1600, H = 520, PITCH = 33, TOP = 112, LINES = 12;
const SIZES = ['large', 'medium', 'small'];

let catalog = null;
const instanceOf = (iface) => {
    const ids = catalog && catalog.instanceIDs && catalog.instanceIDs[iface];
    const names = ids && typeof ids === 'object' ? Object.keys(ids) : [];
    return names.length ? names[0] : '1';
};

function load(log) {
    let db;
    try { db = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) {
        log.warn('catalog: ' + (e && e.message || e));
        return { total: 0, writable: [], fields: [], ifaces: [], details: ['(no catalog)'], error: String(e && e.message || e) };
    }
    catalog = db;
    const r = scan(db);
    r.details = detail(db);
    log.info('catalog: ' + r.total + ' interfaces, ' + r.writable.length + ' writable lines, ' + r.fields.length + ' field lines');
    return r;
}

function background(bg) {
    const result = load(bg.log);
    const events = [];            // newest first, each a list of screen lines
    const lastValue = {};         // the car repeats itself, the screen shows a change once
    let listener = null;
    const subs = {};
    const latest = {};            // the latest value of each field
    const handler = (name) => (v) => {
        const key = JSON.stringify(v);
        if (lastValue[name] === key) return;
        lastValue[name] = key;
        if (name !== 'statusFESVehicleDynamicSwitchHMI') {   // the mode is shown on top; its long status would push the rest out
            events.unshift(eventLines(new Date().toTimeString().slice(0, 8), name, v));
            if (events.length > MAX_EVENTS) events.pop();
        }
        if (listener) { try { listener(); } catch (e) { /* the screen is gone */ } }
    };
    // read only: subscribes to the values; asks the car for nothing. One interface at a time.
    LIVE.reduce((p, it) => p.then(() => {
        const handlers = {};
        it.fields.forEach((f) => { handlers[f] = (v) => { latest[f] = v; handler(f)(v); }; });
        return bg.signals.watch(it.iface, instanceOf(it.iface), handlers, bg.log)
            .then((sub) => { subs[it.iface] = sub || null; if (sub && sub.error) events.unshift(['no ' + it.iface.split('.').pop() + ': ' + String(sub.error).slice(0, 60)]); });
    }).catch((e) => events.unshift(['watch: ' + String(e && e.message || e).slice(0, 80)])), Promise.resolve());
    return {
        result: () => result,
        // the latest value of each field on top (the mode as a short line, not the whole status), then what changed, newest first
        live: () => {
            const out = [];
            SHOWN.forEach((n) => {
                const v = latest[n];
                if (n === 'statusFESVehicleDynamicSwitchHMI' && v && typeof v === 'object') out.push(...eventLines('now', 'mode', { actual: v.actualValueModeDrivingExperience, display: v.displayModeDrivingExperience }));
                else out.push(...eventLines('now', n, v === undefined ? '-' : v));
            });
            return out.concat(['-- changes, newest first:'], [].concat(...events));
        },
        // one request, on the button only: read what the car reports, build the value from the catalog, send it, read it back
        send: (i) => {
            const opt = OPTIONS[i];
            const sub = subs[opt.iface];
            if (!sub || !sub.proxy || typeof bg.signals.set !== 'function') return Promise.reject(new Error('not sent: no proxy for ' + opt.iface.split('.').pop()));
            const read = () => Promise.resolve().then(() => sub.proxy.getValue(opt.field, 3000)).catch(() => null);
            return read().then((cur) => {
                const b = build(catalog, opt, cur);
                if (!b.ok) throw new Error('not sent: ' + b.why);
                return bg.signals.set(sub.proxy, opt.field, b.value, 4000)
                    .then(() => new Promise((r) => setTimeout(r, 800)))
                    .then(read)
                    .then((now) => 'Sent ' + opt.value + '; the car now reports ' + (now ? pick(now, b.key) : '(no answer)'));
            });
        },
        services: () => services(LIVE.reduce((o, it) => { o[it.iface] = subs[it.iface]; return o; }, {})),
        setListener: (fn) => { listener = fn; },
    };
}

mgu.run({
    background,
    async start(ctx) {
        const { ui, log } = ctx;
        const r = ctx.background.result();
        const none = (t) => [t];
        let sel = 0, sentLine = 'Pick a value, then press Send. Nothing is sent before that.';
        const writeLines = () => ['Next picks the value, Send sends it (the rest: "no change").'].concat(
            OPTIONS.map((o, i) => (i === sel ? '>> ' : '   ') + o.label + '   (' + o.value + ')'), [sentLine, '-- live:'], ctx.background.live().slice(0, 1));
        const lines = (m) => m === WRITE_VIEW ? writeLines() : [r.writable.length ? r.writable : none('(nothing writable found)'), r.fields.length ? r.fields : none('(no matching fields)'),
            r.ifaces.length ? r.ifaces : none('(no matching interfaces)'), r.details, ctx.background.live(), ctx.background.services()][m];
        /* the whole report as text, for the QR codes: every section, the lines as on the screen */
        const report = () => [].concat(...SECTIONS.slice(0, QR_VIEW).map((n, m) => ['== ' + n].concat(lines(m)))).join('\n');
        let m = 0, n = 0, size = 1, qrList = null, qrCodes = {}, dirty = true, auto = false, flipAt = 0;
        const qrLoad = () => { qrList = qrlog.pages(report(), SIZES[size], 'regen_probe ' + VERSION); qrCodes = {}; n = Math.min(n, qrList.length - 1); };
        const pageCount = () => (m === WRITE_VIEW ? 1 : m === QR_VIEW ? (qrList ? qrList.length : 1) : Math.max(1, Math.ceil(lines(m).length / LINES)));

        function drawQr(cv, t) {
            if (!qrList) qrLoad();
            const ver = qrlog.SIZES[SIZES[size]].version;
            const q = qrCodes[n] || (qrCodes[n] = qr.encode(qrList[n], { version: ver, ecl: 'L' }));
            // as big as the page allows, black on white with its quiet zone (4 modules), each module a whole number of screen pixels
            const box = H - 100, sc = cv.textScale || 1, cnt = q.size + 8;
            const dev = Math.max(1, Math.floor(box * sc / cnt)), side = dev * cnt / sc;
            const x0 = 40, y0 = 88;
            const ox = Math.round((x0 + (box - side) / 2) * sc), oy = Math.round((y0 + (box - side) / 2) * sc);
            const at = (o, k) => (o + k * dev) / sc;
            cv.fillRect(at(ox, 0), at(oy, 0), side, side, '#ffffff');
            for (let y = 0; y < q.size; y++) {
                for (let x = 0; x < q.size;) {
                    if (!q.get(x, y)) { x++; continue; }
                    let e = x;
                    while (e < q.size && q.get(e, y)) e++;
                    cv.fillRect(at(ox, x + 4), at(oy, y + 4), (e - x) * dev / sc, dev / sc, '#000000');
                    x = e;
                }
            }
            const tx = x0 + box + 60;
            cv.text('Page ' + (n + 1) + ' / ' + qrList.length, tx, 150, 34, t.text, { font: 'bold' });
            ['Easiest: press Auto and film the screen', 'for one round (every page, 3 s each).', 'Or photograph every page.', '', 'Size: large is the easiest to scan,', 'small holds the most text per code.'].forEach((h, i) => cv.text(h, tx, 206 + i * 34, 24, t.dim));
            cv.text('Size: ' + SIZES[size] + (auto ? '     Auto: on' : '     Auto: off'), tx, 440, 28, t.accent, { font: 'bold' });
        }

        async function render() {
            const t = ctx.theme();
            const cv = ctx.canvas(W, H).clear(t.bg);
            cv.text('Regen Probe', 40, 52, 34, t.text, { font: 'bold' });
            cv.text(SECTIONS[m] + '   ' + (n + 1) + '/' + pageCount(), W - 40, 52, 30, t.accent, { align: 'right', font: 'bold' });
            cv.fillRect(24, 68, W - 48, 2, t.tick);
            if (m === QR_VIEW) drawQr(cv, t);
            else lines(m).slice(n * LINES, (n + 1) * LINES).forEach((l, i) => cv.text(l, 40, TOP + i * PITCH, 25, t.text));
            await ui.image('MAIN_GFX', cv);
            dirty = false;
        }
        const go = () => { dirty = true; return render(); };
        ui.onClick('BTN_NEXT', () => { if (m === WRITE_VIEW) sel = (sel + 1) % OPTIONS.length; else n = (n + 1) % pageCount(); return go(); });
        ui.onClick('BTN_PREV', () => { if (m === WRITE_VIEW) sel = (sel + OPTIONS.length - 1) % OPTIONS.length; else n = (n + pageCount() - 1) % pageCount(); return go(); });
        ui.onClick('BTN_SEND', () => {
            if (m !== WRITE_VIEW) { m = WRITE_VIEW; n = 0; auto = false; return go(); }
            const o = OPTIONS[sel];
            sentLine = 'Sending ' + o.value + ' ...';
            go();
            return ctx.background.send(sel).then((t) => { sentLine = String(t).slice(0, 84); }, (e) => { sentLine = String(e && e.message || e).slice(0, 84); }).then(go);
        });
        ui.onClick('BTN_MODE', () => { m = (m + 1) % SECTIONS.length; n = 0; auto = false; if (m === QR_VIEW) qrLoad(); return go(); });
        ui.onClick('BTN_SIZE', () => { size = (size + 1) % SIZES.length; if (m === QR_VIEW) { n = 0; qrLoad(); } return go(); });
        ui.onClick('BTN_AUTO', () => { auto = !auto; flipAt = Date.now(); if (auto && m !== QR_VIEW) { m = QR_VIEW; n = 0; qrLoad(); } return go(); });
        ctx.background.setListener(() => { if (m === LIVE_VIEW || m === WRITE_VIEW) dirty = true; });
        // redraws only when something changed (a button, or a new live value on the live page)
        ctx.loop('MAIN', 4, () => {
            if (auto && m === QR_VIEW && Date.now() - flipAt >= AUTO_MS) { flipAt = Date.now(); n = (n + 1) % pageCount(); dirty = true; }
            return dirty ? render() : null;
        });
        render().then(() => log.info('first frame done')).catch((e) => log.warn('first render: ' + e));
    },
});
