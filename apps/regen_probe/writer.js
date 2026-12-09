'use strict';
/*
 * writer.js - the test requests Regen Probe 0.5 can send, one value at a time: a single member of a car setting that
 * is a struct (fesDriveStrategy, socHoldConfiguration). Built from the catalog: the member asked for gets the value,
 * every other member gets its "no change" value when it has one, otherwise the value the car reports now (read first),
 * and when it has neither the request is not built: nothing is sent rather than guessed. No car code here: main.js
 * sends what build() returns.
 */
const { findDef, refsOf } = require('./finder');

const FES = 'de.bmw.infotainment.drivingexcitement.FES';
const EFF2 = 'de.bmw.infotainment.drivingexcitement.Efficiencytainment2';
/* the values that can be asked for: the setting, the member's type, the value */
const OPTIONS = [
    { iface: FES, field: 'fesDriveStrategy', type: 'AdjustSailingVehicle', value: 'SEGELN_ERLAUBT', label: 'Sailing: allowed' },
    { iface: FES, field: 'fesDriveStrategy', type: 'AdjustSailingVehicle', value: 'SEGELN_NICHT_ERLAUBT', label: 'Sailing: not allowed' },
    { iface: FES, field: 'fesDriveStrategy', type: 'ECOFunctionSailingDrivingExperience', value: 'SEGELN_AN', label: 'Eco Pro sailing: on' },
    { iface: FES, field: 'fesDriveStrategy', type: 'ECOFunctionSailingDrivingExperience', value: 'SEGELN_AUS', label: 'Eco Pro sailing: off' },
    { iface: EFF2, field: 'socHoldConfiguration', type: 'SetupRecuperationLevel', value: 'REKUNIVEAU_1', label: 'Recuperation: level 1' },
    { iface: EFF2, field: 'socHoldConfiguration', type: 'SetupRecuperationLevel', value: 'REKUNIVEAU_2', label: 'Recuperation: level 2' },
    { iface: EFF2, field: 'socHoldConfiguration', type: 'SetupRecuperationLevel', value: 'REKUNIVEAU_3', label: 'Recuperation: level 3' },
    { iface: EFF2, field: 'socHoldConfiguration', type: 'SetupRecuperationLevel', value: 'AUTOMATISCHE_EINSTELLUNG', label: 'Recuperation: automatic' },
];
/* what a member says when it means "leave it as it is", in the order tried */
const NEUTRAL = ['SIGNAL_UNGUELTIG', 'SIGNAL_UNBEFUELLT', 'KEINE_AENDERUNG', 'KEIN_RESET', 'KEINE_AKTION', 'NO_ACTION'];
const last = (s) => String(s).split('.').pop();
const itemsOf = (d) => {
    const en = d && (d.items || d.enumerators);
    if (!en || typeof en !== 'object') return null;
    return Array.isArray(en) ? en.map((e) => (e && e.name) || e) : Object.keys(en);
};

/** build(db, option, current) -> { ok: true, value, key } | { ok: false, why }; current: what the car reports now (or null) */
function build(db, opt, current) {
    const ifaces = db && typeof db === 'object' && db.interfaces;
    if (!ifaces) return { ok: false, why: 'no catalog' };
    const iface = Object.keys(ifaces).find((k) => k === opt.iface) || Object.keys(ifaces).find((k) => last(k) === last(opt.iface));
    const f = iface && ifaces[iface].fields && ifaces[iface].fields[opt.field];
    if (!f || !f.setter) return { ok: false, why: opt.field + ' is not settable' };
    let hit = null, why = null;
    const make = (d, cur, depth) => {
        if (why || depth > 4) { why = why || 'nested too deep'; return null; }
        if (!d || !Array.isArray(d.members)) { why = 'a struct is expected'; return null; }
        const out = {};
        for (const m of d.members) {
            const def = findDef(db, m.dataRef || '');
            const items = itemsOf(def);
            if (last(m.dataRef || '') === opt.type) {
                if (!items || items.indexOf(opt.value) < 0) { why = opt.value + ' is not a value of ' + opt.type; return null; }
                out[m.name] = opt.value; hit = m.name;
                continue;
            }
            const have = cur && typeof cur === 'object' ? cur[m.name] : undefined;
            if (def && Array.isArray(def.members)) {
                const sub = make(def, have, depth + 1);
                if (why) return null;
                out[m.name] = sub;
                continue;
            }
            const n = items && NEUTRAL.find((x) => items.indexOf(x) >= 0);
            if (n) out[m.name] = n;
            else if (have !== undefined && have !== null) out[m.name] = have;
            else { why = m.name + ': no "no change" value and the car did not report one'; return null; }
        }
        return out;
    };
    const ref = refsOf(f)[0];
    const top = ref ? findDef(db, ref) : null;
    if (!top) return { ok: false, why: 'the type of ' + opt.field + ' is not in the catalog' };
    const value = make(top, current, 0);
    if (why) return { ok: false, why };
    if (!hit) return { ok: false, why: opt.type + ' is not in ' + opt.field };
    return { ok: true, value, key: hit };
}

/** the member's value in what the car reports (a struct, maybe nested), or '?' */
function pick(v, key) {
    if (!v || typeof v !== 'object') return '?';
    if (key in v) return String(v[key]);
    for (const k of Object.keys(v)) { const r = pick(v[k], key); if (r !== '?') return r; }
    return '?';
}

module.exports = { build, pick, OPTIONS, NEUTRAL };
