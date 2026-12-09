'use strict';
/*
 * signal_finder - "Signal Finder Test": reads the head unit's own list of car signals and shows the ones about windows,
 * sunroof and closing on the screen, a page at a time (Next page), to photograph. It only reads a file; it asks the car
 * for nothing and writes nothing to it, except the Send button the person presses: it sends one window command (a number the person picks) to the driver's window or all windows. A diagnostic for finding out what can be done about closing the windows.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const { search, detail, eventLines, pages, moveCall } = require('./finder');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';
// what the live view subscribes to (read only): the window lifter, its master, the four window positions
const LIVE = [
    { iface: 'de.bmw.body.windowmaster.WindowLifter', label: '', fields: ['windowStatus', 'windowControl', 'windowMovement', 'windowOpeningWidth', 'windowLifterDriveRequest', 'windowAvailable'] },
    { iface: 'de.bmw.body.windowmaster.WindowLifterMaster', label: 'M.', fields: ['windowStatus', 'windowComfortEntry'] },
    { iface: 'de.bmw.infotainment.lsc.LSCDataSink', label: '', fields: ['positionWindowRegulatorDRD', 'positionWindowRegulatorDRDR', 'positionWindowRegulatorPSD', 'positionWindowRegulatorPSDR'] },
];
const MAX_EVENTS = 60;
const ROWS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];

let catalog = null;
const instanceOf = (iface) => {
    const ids = catalog && catalog.instanceIDs && catalog.instanceIDs[iface];
    const names = ids && typeof ids === 'object' ? Object.keys(ids) : [];
    return names.length ? names[0] : '1';
};

function scan(log) {
    let db;
    try { db = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) {
        log.warn('catalog: ' + (e && e.message || e));
        return { total: 0, lines: [], error: String(e && e.message || e) };
    }
    catalog = db;
    const r = search(db);
    r.detail = detail(db);
    r.master = detail(db, /windowmaster\.WindowLifterMaster$/, { typesOnly: true, cap: 600 });   // the second window interface: only its types, nested ones too
    r.lifter = detail(db, /windowmaster\.WindowLifter$/);         // the first one alone: moveWindow and its types
    log.info('catalog: ' + r.total + ' interfaces, ' + r.lines.length + ' lines' + (r.truncated ? ' (cut)' : '') + ', ' + r.detail.length + ' detail lines');
    return r;
}

function background(bg) {
    let result = null;
    const events = [];            // newest first, each a list of screen lines
    const last = {};              // the last value of each field: the car repeats itself, the screen shows a change once
    let listener = null;
    let lifter = null;            // the window lifter's proxy, for the one button
    const handler = (name) => (v) => {
        const key = JSON.stringify(v);
        if (last[name] === key) return;
        last[name] = key;
        events.unshift(eventLines(new Date().toTimeString().slice(0, 8), name, v));
        if (events.length > MAX_EVENTS) events.pop();
        if (listener) { try { listener(); } catch (e) { /* the screen is gone */ } }
    };
    // read only: subscribes to the values and reads them once; asks the car for nothing. One interface at a time
    // (signals.js); the instance is the catalog's own.
    result = scan(bg.log);
    LIVE.reduce((p, it) => p.then(() => {
        const handlers = {};
        it.fields.forEach((f) => { handlers[f] = handler(it.label + f); });
        return bg.signals.watch(it.iface, instanceOf(it.iface), handlers, bg.log)
            .then((sub) => { if (sub && sub.proxy && it.iface.endsWith('.WindowLifter')) lifter = sub.proxy; if (sub && sub.error) events.unshift(['no ' + it.iface.split('.').pop() + ': ' + String(sub.error).slice(0, 60)]); });
    }).catch((e) => events.unshift(['watch: ' + String(e && e.message || e).slice(0, 80)])), Promise.resolve());
    return {
        result: () => result || (result = scan(bg.log)),
        live: () => [].concat(...events),
        // the only write: moveWindow(window, number), once per press of Send, never repeated
        send: async (target, num) => {
            const say = (t) => { events.unshift(eventLines(new Date().toTimeString().slice(0, 8), 'send', t)); if (listener) { try { listener(); } catch (e) { /* gone */ } } };
            const c = moveCall(catalog ? { ...catalog } : null, target, num);
            if (c.error) { say('not sent: ' + c.error); return; }
            if (!lifter) { say('not sent: no window lifter connection'); return; }
            say('sending ' + JSON.stringify(c.params));
            try { const r = await bg.signals.call(lifter, 'moveWindow', c.params, 5000); say('answer ' + JSON.stringify(r === undefined ? null : r)); }
            catch (e) { say('error ' + String(e && e.message || e).slice(0, 120)); }
        },
        setListener: (fn) => { listener = fn; },
    };
}

mgu.run({
    background,
    async start(ctx) {
        const { ui } = ctx;
        const r = ctx.background.result();
        const sets = () => [pages(r.detail || []), pages(r.lines), pages(ctx.background.live().length ? ctx.background.live() : ['(no values yet: press a window switch)']), pages(r.master || []), pages(r.lifter || [])];
        let m = 2, n = 0;
        let num = 0, all = false;                                  // the command number and the window picked for Send                                          // 2: the live values first
        const NAMES = ['window lifter details. Switch', 'search. Switch', 'live values. Switch', 'second lifter types. Switch', 'first lifter. Switch'];
        const show = async () => {
            const pg = sets()[m];
            if (n >= pg.length) n = 0;
            const rows = pg[n];
            for (let i = 0; i < ROWS.length; i++) await ui.text(ROWS[i], rows[i] || '');
            await ui.text('NEXT', r.error ? 'No catalog' : 'Next page ' + (n + 1) + '/' + pg.length);
            await ui.text('MODE', 'Now: ' + NAMES[m]);
            await ui.text('NUM', 'Command ' + num);
            await ui.text('TARGET', 'Target: ' + (all ? 'all windows' : 'driver'));
        };
        ui.onClick('NEXT', async () => { n = (n + 1) % sets()[m].length; await show(); return null; });
        ui.onClick('NUM', async () => { num = (num + 1) % 6; await show(); return null; });
        ui.onClick('TARGET', async () => { all = !all; await show(); return null; });
        ui.onClick('SEND', async () => { m = 2; n = 0; await show(); await ctx.background.send(all ? 'ALL_WINDOWS' : 'DRIVER', num); await show(); return null; });
        ui.onClick('MODE', async () => { m = (m + 1) % 5; n = 0; await show(); return null; });
        ctx.background.setListener(() => { if (m === 2 && n === 0) show().catch(() => {}); });
        await show();
    },
});
