'use strict';
/*
 * writer.js - the one request Regen Probe 0.4 can send: a single value of the driving-strategy struct
 * (de.bmw.infotainment.drivingexcitement.FES fesDriveStrategy), everything else in the struct left at "no change".
 * Built from the catalog, so a member that has no "no change" value (or a type the catalog does not describe) stops
 * the request: nothing is sent rather than guessed. No car code here: main.js sends what build() returns.
 */
const { findDef, refsOf } = require('./finder');

const IFACE = 'de.bmw.infotainment.drivingexcitement.FES';
const FIELD = 'fesDriveStrategy';
/* the values that can be asked for, one at a time: the member type, the value */
const OPTIONS = [
    { type: 'AdjustSailingVehicle', value: 'SEGELN_ERLAUBT', label: 'Sailing: allowed' },
    { type: 'AdjustSailingVehicle', value: 'SEGELN_NICHT_ERLAUBT', label: 'Sailing: not allowed' },
    { type: 'ECOFunctionSailingDrivingExperience', value: 'SEGELN_AN', label: 'Eco Pro sailing: on' },
    { type: 'ECOFunctionSailingDrivingExperience', value: 'SEGELN_AUS', label: 'Eco Pro sailing: off' },
];
/* what a member says when it means "leave it as it is", in the order tried */
const NEUTRAL = ['SIGNAL_UNGUELTIG', 'SIGNAL_UNBEFUELLT', 'KEINE_AENDERUNG', 'KEIN_RESET', 'KEINE_AKTION', 'NO_ACTION'];
const last = (s) => String(s).split('.').pop();
const itemsOf = (d) => {
    const en = d && (d.items || d.enumerators);
    if (!en || typeof en !== 'object') return null;
    return Array.isArray(en) ? en.map((e) => (e && e.name) || e) : Object.keys(en);
};

/** build(db, option) -> { ok: true, value } | { ok: false, why } */
function build(db, opt) {
    const ifaces = db && typeof db === 'object' && db.interfaces;
    if (!ifaces) return { ok: false, why: 'no catalog' };
    const iface = Object.keys(ifaces).find((k) => k === IFACE) || Object.keys(ifaces).find((k) => last(k) === 'FES');
    const f = iface && ifaces[iface].fields && ifaces[iface].fields[FIELD];
    if (!f || !f.setter) return { ok: false, why: FIELD + ' is not settable' };
    let hit = false, why = null;
    const make = (d, depth) => {
        if (why || depth > 4) { why = why || 'nested too deep'; return null; }
        if (!d || !Array.isArray(d.members)) { why = 'a struct is expected'; return null; }
        const out = {};
        for (const m of d.members) {
            const t = last(m.dataRef || '');
            const def = findDef(db, m.dataRef || '');
            if (t === opt.type) {
                const items = itemsOf(def);
                if (!items || items.indexOf(opt.value) < 0) { why = opt.value + ' is not a value of ' + t; return null; }
                out[m.name] = opt.value; hit = true;
            } else if (def && Array.isArray(def.members)) {
                const sub = make(def, depth + 1);
                if (why) return null;
                out[m.name] = sub;
            } else {
                const items = itemsOf(def);
                const n = items && NEUTRAL.find((x) => items.indexOf(x) >= 0);
                if (!n) { why = m.name + ' has no "no change" value'; return null; }
                out[m.name] = n;
            }
        }
        return out;
    };
    const ref = refsOf(f)[0];
    const top = ref ? findDef(db, ref) : null;
    if (!top) return { ok: false, why: 'the type of ' + FIELD + ' is not in the catalog' };
    const value = make(top, 0);
    if (why) return { ok: false, why };
    if (!hit) return { ok: false, why: opt.type + ' is not in ' + FIELD };
    return { ok: true, value };
}

module.exports = { build, OPTIONS, IFACE, FIELD, NEUTRAL };
