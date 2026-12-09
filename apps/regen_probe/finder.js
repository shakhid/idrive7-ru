'use strict';
/*
 * finder.js - what the head unit's SOME/IP interface catalog (/etc/oap/someip/someip-interfaces.json) says about
 * recuperation, coasting ("sailing") and the drive modes: which of those the car lets an app only read, and which it
 * lets an app set or call. Read only; no car code here.
 *
 * The catalog: { interfaces: { '<interface>': { fields: { name: { getter, notifier, setter } }, methods, events } } };
 * methods and events are a list of { name } or an object keyed by name; both are accepted.
 */
const KEY = /(recup|rekup|regen|segel|sail|coast|schub|schlepp|drag|decel|verzoeger|dynamicswitch|drivingexcitement|efficien|hybrid|ecopro|eco_pro|energyflow|brake)/i;
const NOISE = /^(SettingsDriverAssistanceFunctions|KombiIF|ConditionBasedServicesLegacy)$/;   // writable, but about something else
const MAX_LINES = 240;
const PAGE = 12;
const WIDTH = 84;

const pages = (lines) => { const out = []; for (let i = 0; i < lines.length; i += PAGE) out.push(lines.slice(i, i + PAGE)); return out.length ? out : [[]]; };
const last = (iface) => String(iface).split('.').pop();
const names = (x) => (x && typeof x === 'object' ? (Array.isArray(x) ? x.map((e) => e && e.name).filter(Boolean) : Object.keys(x)) : []);
const access = (f) => (f && typeof f === 'object' ? (f.getter ? 'r' : '') + (f.notifier ? 's' : '') + (f.setter ? 'w' : '') : '');
const wrap = (text) => {
    const out = [];
    for (let i = 0; i < text.length; i += WIDTH) out.push((i ? '  ' : '') + text.slice(i, i + WIDTH));
    return out.length ? out : [''];
};

/**
 * scan(db) -> { total, writable[], fields[], ifaces[] } as screen lines
 *   writable: the fields an app may set (w) and the methods it may call, of the interfaces that look like drive/recuperation ones
 *   fields:   every field (any interface) whose name matches KEY, under its interface, with its access: r read, s subscribe, w set
 *   ifaces:   the interfaces that match, with their counts: fields, writable fields, methods
 */
function scan(db) {
    const ifaces = db && typeof db === 'object' && db.interfaces && typeof db.interfaces === 'object' ? db.interfaces : {};
    const writable = [], fields = [], list = [];
    const put = (arr, s) => { if (arr.length < MAX_LINES) wrap(s).forEach((l) => arr.length < MAX_LINES && arr.push(l)); };
    for (const iface of Object.keys(ifaces).sort()) {
        const u = ifaces[iface] || {};
        const fs = u.fields && typeof u.fields === 'object' ? Object.keys(u.fields) : [];
        const ms = names(u.methods);
        const ifaceHit = KEY.test(last(iface));
        const fieldHits = fs.filter((n) => KEY.test(n));
        if (!ifaceHit && !fieldHits.length) continue;
        const w = fs.filter((n) => access(u.fields[n]).indexOf('w') >= 0);
        list.push(last(iface) + ' ' + fs.length + 'f ' + w.length + 'w ' + ms.length + 'm');
        if (fieldHits.length) { put(fields, '# ' + last(iface)); fieldHits.forEach((n) => put(fields, 'F ' + n + ' ' + access(u.fields[n]))); }
        if (ifaceHit || fieldHits.length) {
            const wl = [];
            w.forEach((n) => wl.push('W ' + n + ' ' + access(u.fields[n])));
            ms.forEach((n) => wl.push('M ' + n));
            if (wl.length && !NOISE.test(last(iface))) { put(writable, '# ' + last(iface)); wl.forEach((l) => put(writable, l)); }
        }
    }
    return { total: Object.keys(ifaces).length, writable, fields, ifaces: list.slice(0, MAX_LINES) };
}

/* where the catalog defines a type: the first object (up to depth 6) that has the type as a key, or is named so */
function findDef(root, ref) {
    const lastName = ref.split('.').pop();
    const queue = [{ v: root, depth: 0 }];
    let seen = 0;
    while (queue.length && seen++ < 200000) {
        const { v, depth } = queue.shift();
        if (!v || typeof v !== 'object' || depth > 6) continue;
        for (const k of Object.keys(v)) {
            if (k === ref || k === lastName) return v[k];
            const c = v[k];
            if (c && typeof c === 'object') {
                if (!Array.isArray(v) && (c.name === lastName || c.name === ref)) return c;
                queue.push({ v: c, depth: depth + 1 });
            }
        }
    }
    return null;
}
const refsOf = (x, out) => {
    out = out || [];
    if (x && typeof x === 'object') for (const k of Object.keys(x)) {
        if (k === 'dataRef' && typeof x[k] === 'string' && out.indexOf(x[k]) < 0) out.push(x[k]);
        else refsOf(x[k], out);
    }
    return out;
};
// the fields that may be the ones to ask the car for less recuperation / coasting: interface -> field names
const TARGETS = [
    ['Efficiencytainment2', ['efficientModeConfiguration', 'socHoldConfiguration']],
    ['Efficiencytainment', ['drivingBehavior']],
    ['FES', ['fesDriveStrategy', 'fesDriveDynamics', 'fesDisplay', 'fesInterior']],
];
/** a catalog type in one short line: the value names of an enum, the member names of a struct (nested types by name) */
function brief(d) {
    if (!d || typeof d !== 'object') return String(d);
    const en = d.items || d.enumerators;
    let s;
    if (en && typeof en === 'object') s = 'enum ' + (Array.isArray(en) ? en.map((e) => (e && e.name) || e) : Object.keys(en)).join(',');
    else if (Array.isArray(d.members)) s = 'struct ' + d.members.map((m) => (m && m.name) + (m && m.dataRef ? ':' + last(m.dataRef) : '')).join(', ');
    else s = json(d);
    return s.length > 360 ? s.slice(0, 360) + '...' : s;
}
/**
 * detail(db) -> lines: what the catalog says about those fields, short: the field and the types it uses (the value
 * names of an enum, the members of a struct), one type per entry. Read only.
 */
function detail(db, targets) {
    const root = db && typeof db === 'object' ? db : {};
    const ifaces = root.interfaces && typeof root.interfaces === 'object' ? root.interfaces : {};
    const lines = [];
    const add = (s) => { wrap(s).forEach((l) => { if (lines.length < 250) lines.push(l); }); };
    const seen = {};
    for (const [name, fieldNames] of targets || TARGETS) {
        for (const iface of Object.keys(ifaces).sort()) {
            if (last(iface) !== name) continue;
            const u = ifaces[iface] || {};
            for (const fn of fieldNames) {
                const f = u.fields && u.fields[fn];
                if (!f) { add('# ' + name + '.' + fn + ': not in the catalog'); continue; }
                const queue = refsOf(f);
                add('# ' + name + '.' + fn + ' ' + access(f) + (queue.length ? ' : ' + queue.map(last).join(',') : ' ' + json(f)));
                for (let i = 0; i < queue.length && i < 12; i++) {
                    const ref = queue[i];
                    if (seen[ref]) continue;
                    seen[ref] = true;
                    const d = findDef(root, ref);
                    add('T ' + last(ref) + ' ' + (d ? brief(d) : '(not found)'));
                    if (d) refsOf(d).forEach((r) => { if (queue.indexOf(r) < 0) queue.push(r); });
                }
            }
        }
    }
    return lines.length ? lines : ['(none of those fields in the catalog)'];
}

const json = (x) => { try { return JSON.stringify(x); } catch (e) { return String(x); } };
/** one live value as screen lines: 'HH:MM:SS name {json}' wrapped. */
const eventLines = (time, name, value) => wrap(time + ' ' + name + ' ' + json(value === undefined ? null : value));

/** one line per interface: does the car offer it right now (read only: what the watch reported) */
function services(subs) {
    const out = [];
    for (const k of Object.keys(subs || {})) {
        const s = subs[k];
        const name = last(k);
        if (!s) out.push(name + ': not connected');
        else if (s.error) out.push(name + ': error ' + String(s.error).slice(0, 50));
        else out.push(name + ': ' + (s.available ? 'available' : 'NOT available'));
    }
    return out.length ? out : ['(no services yet)'];
}

module.exports = { scan, detail, findDef, refsOf, TARGETS, pages, eventLines, services, KEY, PAGE };
