'use strict';
/*
 * signal_finder - "Signal Finder Test": reads the head unit's own list of car signals and shows the ones about windows,
 * sunroof and closing on the screen, a page at a time (Next page), to photograph. It only reads a file; it asks the car
 * for nothing and writes nothing to it. A diagnostic for finding out what can be done about closing the windows.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const { search, detail, pages } = require('./finder');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';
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
    return { result: () => result || (result = scan(bg.log)) };
}

mgu.run({
    background,
    async start(ctx) {
        const { ui } = ctx;
        const r = ctx.background.result();
        const sets = [pages(r.detail || []), pages(r.lines)];     // 0: the window lifter in detail, 1: the search
        let m = 0, n = 0;
        const show = async () => {
            const pg = sets[m];
            const rows = pg[n];
            for (let i = 0; i < ROWS.length; i++) await ui.text(ROWS[i], rows[i] || '');
            await ui.text('NEXT', r.error ? 'No catalog' : 'Next page ' + (n + 1) + '/' + pg.length);
            await ui.text('MODE', m === 0 ? 'Now: window lifter details. Switch to search' : 'Now: search. Switch to window lifter details');
        };
        ui.onClick('NEXT', async () => { n = (n + 1) % sets[m].length; await show(); return null; });
        ui.onClick('MODE', async () => { m = 1 - m; n = 0; await show(); return null; });
        await show();
    },
});
