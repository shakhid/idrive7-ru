'use strict';
/*
 * signal_finder - "Signal Finder": reads the head unit's own list of car signals and writes the ones about windows,
 * sunroof, mirrors, closing and rain to the app's log (Settings > QR log shows it as codes to photograph). It only
 * reads a file; it asks the car for nothing and writes nothing to it. A diagnostic for finding out what can be done
 * about closing the windows, not a feature.
 */
const fs = require('fs');
const mgu = require('./kit/mgu');
const { search } = require('./finder');

const CATALOG = process.env.MGU_SOMEIP_CATALOG || '/etc/oap/someip/someip-interfaces.json';

function scan(log) {
    let db;
    try { db = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) {
        log.warn('catalog: ' + (e && e.message || e));
        return { total: 0, lines: [], error: String(e && e.message || e) };
    }
    const r = search(db);
    log.info('catalog: ' + r.total + ' interfaces, ' + r.lines.length + ' lines' + (r.truncated ? ' (cut)' : ''));
    r.lines.forEach((l) => log.info(l));
    return r;
}

function background(bg) {
    const { settings, log } = bg;
    let result = null;
    if (settings.get('enabled')) result = scan(log);
    return { result: () => result };
}

mgu.run({
    background,
    async start(ctx) {
        const r = ctx.background && ctx.background.result();
        const ui = ctx.ui;
        const text = !r ? 'Off (Settings > Enabled)'
            : r.error ? 'No catalog: ' + r.error
                : r.total + ' interfaces, ' + r.lines.length + ' lines written to the log';
        await ui.text('STATUS', text);
        await ui.text('HINT', 'Settings > QR log: photograph the codes and send them');
    },
});
