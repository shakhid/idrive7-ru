'use strict';
/*
 * regen_probe - "Regen Probe": reads the head unit's own list of car signals and shows, a page at a time (Next page),
 * which ones are about recuperation, coasting (sailing) and the drive modes, and which of them an app may only read and
 * which it may set or call. It also shows the few values of that kind the car reports, live. It reads a file and
 * subscribes to values; it asks the car for nothing and writes nothing to it. A diagnostic for finding out whether
 * "no recuperation when the foot is off the pedal" can be asked of the car at all.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const { scan, detail, pages, eventLines, services } = require('./finder');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';
// what the live view subscribes to (read only): the sailing state, the recuperation display, the driving mode
const LIVE = [
    { iface: 'de.bmw.infotainment.drivingexcitement.Efficiencytainment', fields: ['statusPowerTrainSailing', 'statusPowerRelativRecuperation'] },
    { iface: 'de.bmw.infotainment.drivingexcitement.FES', fields: ['statusFESVehicleDynamicSwitchHMI'] },
];
const MAX_EVENTS = 40;
const SHOWN = ['statusPowerTrainSailing', 'statusPowerRelativRecuperation', 'statusFESVehicleDynamicSwitchHMI'];
const ROWS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];
const NAMES = ['writable. Switch', 'fields. Switch', 'interfaces. Switch', 'details. Switch', 'live values. Switch', 'services. Switch'];
const LIVE_VIEW = 4;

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
    // the latest value of each field on top (the mode as a short line, not the whole status), then what changed, newest first
    return {
        result: () => result,
        live: () => {
            const out = [];
            SHOWN.forEach((n) => {
                const v = latest[n];
                if (n === 'statusFESVehicleDynamicSwitchHMI' && v && typeof v === 'object') out.push(...eventLines('now', 'mode', { actual: v.actualValueModeDrivingExperience, display: v.displayModeDrivingExperience }));
                else out.push(...eventLines('now', n, v === undefined ? '-' : v));
            });
            return out.concat(['-- changes, newest first:'], [].concat(...events));
        },
        services: () => services(LIVE.reduce((o, it) => { o[it.iface] = subs[it.iface]; return o; }, {})),
        setListener: (fn) => { listener = fn; },
    };
}

mgu.run({
    background,
    async start(ctx) {
        const { ui } = ctx;
        const r = ctx.background.result();
        const none = (t) => [t];
        const sets = () => [pages(r.writable.length ? r.writable : none('(nothing writable found)')), pages(r.fields.length ? r.fields : none('(no matching fields)')),
            pages(r.ifaces.length ? r.ifaces : none('(no matching interfaces)')), pages(r.details), pages(ctx.background.live().length ? ctx.background.live() : none('(no values yet)')), pages(ctx.background.services())];
        let m = 0, n = 0;
        const show = async () => {
            const pg = sets()[m];
            if (n >= pg.length) n = 0;
            const rows = pg[n];
            for (let i = 0; i < ROWS.length; i++) await ui.text(ROWS[i], rows[i] || '');
            await ui.text('NEXT', r.error ? 'No catalog' : 'Next page ' + (n + 1) + '/' + pg.length);
            await ui.text('MODE', 'Now: ' + NAMES[m]);
        };
        ui.onClick('NEXT', async () => { n = (n + 1) % sets()[m].length; await show(); return null; });
        ui.onClick('MODE', async () => { m = (m + 1) % NAMES.length; n = 0; await show(); return null; });
        ctx.background.setListener(() => { if (m === LIVE_VIEW && n === 0) show().catch(() => {}); });
        await show();
    },
});
