'use strict';
/*
 * signal_finder - "Signal Finder Test": reads the head unit's own list of car signals and shows the ones about windows,
 * sunroof and closing on the screen, a page at a time (Next page), to photograph. It only reads a file; it asks the car
 * for nothing and writes nothing to it. A diagnostic for finding out what can be done about closing the windows.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const { search, detail, eventLines, pages } = require('./finder');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';
const WL = 'de.bmw.body.windowmaster.WindowLifter';
const LIVE_FIELDS = ['windowStatus', 'windowControl', 'windowMovement', 'windowOpeningWidth', 'windowLifterDriveRequest', 'windowAvailable'];
const MAX_EVENTS = 40;
const ROWS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'];

function scan(log) {
    let db;
    try { db = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) {
        log.warn('catalog: ' + (e && e.message || e));
        return { total: 0, lines: [], error: String(e && e.message || e) };
    }
    const r = search(db);
    r.detail = detail(db);
    log.info('catalog: ' + r.total + ' interfaces, ' + r.lines.length + ' lines' + (r.truncated ? ' (cut)' : '') + ', ' + r.detail.length + ' detail lines');
    return r;
}

function background(bg) {
    let result = null;
    const events = [];            // newest first, each a list of screen lines
    let listener = null;
    const handlers = {};
    LIVE_FIELDS.forEach((f) => {
        handlers[f] = (v) => {
            events.unshift(eventLines(new Date().toTimeString().slice(0, 8), f, v));
            if (events.length > MAX_EVENTS) events.pop();
            if (listener) { try { listener(); } catch (e) { /* the screen is gone */ } }
        };
    });
    // read only: subscribes to the window lifter's values and reads them once; asks the car for nothing
    Promise.resolve()
        .then(() => bg.signals.watch(WL, '1', handlers, bg.log))
        .then((sub) => { if (sub && sub.error) events.unshift(['no window lifter: ' + String(sub.error).slice(0, 80)]); })
        .catch((e) => events.unshift(['watch: ' + String(e && e.message || e).slice(0, 80)]));
    return {
        result: () => result || (result = scan(bg.log)),
        live: () => [].concat(...events),
        setListener: (fn) => { listener = fn; },
    };
}

mgu.run({
    background,
    async start(ctx) {
        const { ui } = ctx;
        const r = ctx.background.result();
        const sets = () => [pages(r.detail || []), pages(r.lines), pages(ctx.background.live().length ? ctx.background.live() : ['(no values yet: press a window switch)'])];
        let m = 2, n = 0;                                          // 2: the live values first
        const NAMES = ['window lifter details. Switch', 'search. Switch', 'live values. Switch'];
        const show = async () => {
            const pg = sets()[m];
            if (n >= pg.length) n = 0;
            const rows = pg[n];
            for (let i = 0; i < ROWS.length; i++) await ui.text(ROWS[i], rows[i] || '');
            await ui.text('NEXT', r.error ? 'No catalog' : 'Next page ' + (n + 1) + '/' + pg.length);
            await ui.text('MODE', 'Now: ' + NAMES[m]);
        };
        ui.onClick('NEXT', async () => { n = (n + 1) % sets()[m].length; await show(); return null; });
        ui.onClick('MODE', async () => { m = (m + 1) % 3; n = 0; await show(); return null; });
        ctx.background.setListener(() => { if (m === 2 && n === 0) show().catch(() => {}); });
        await show();
    },
});
