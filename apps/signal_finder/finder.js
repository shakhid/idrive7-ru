'use strict';
/*
 * finder.js - what a head unit's SOME/IP interface catalog (/etc/oap/someip/someip-interfaces.json) says about the
 * things a car app could look at or ask for: windows, sunroof, closing. Read only; no car code here.
 *
 *   search(db)  -> { total, lines[] }   the catalog's interfaces, as short text lines for the log (and the QR log)
 *
 * The catalog: { interfaces: { '<interface>': { fields: { name: { getter, notifier, setter } }, methods, events } } };
 * methods and events are a list of { name } or an object keyed by name; both are accepted.
 */
const WORDS = /(window|fenster|fh[_a-z]|sunroof|schiebedach|roof|dach|comfort|komfort|clos|schliess|schlie[sß]|lift|heber|glass|scheibe|pinch|klemm)/i;
const BODY = /^de\.bmw\.body\./;
const FULL = /DoorsWindowsRoofMirrors/;
const MAX_LINES = 90;
const PAGE = 6;

/** The lines in pages of PAGE (the screen shows a page at a time). */
const pages = (lines) => { const out = []; for (let i = 0; i < lines.length; i += PAGE) out.push(lines.slice(i, i + PAGE)); return out.length ? out : [[]]; };

const short = (iface) => iface.replace(/^de\.bmw\./, '');
const names = (x) => (x && typeof x === 'object' ? (Array.isArray(x) ? x.map((e) => e && e.name).filter(Boolean) : Object.keys(x)) : []);
const access = (f) => (f && typeof f === 'object' ? (f.getter ? 'r' : '') + (f.notifier ? 's' : '') + (f.setter ? 'w' : '') : '');

function search(db) {
    const ifaces = db && typeof db === 'object' && db.interfaces && typeof db.interfaces === 'object' ? db.interfaces : {};
    const keys = Object.keys(ifaces).sort();
    const lines = [];
    const add = (s) => { if (lines.length < MAX_LINES) lines.push(s); };
    const body = [];
    for (const iface of keys) {
        const u = ifaces[iface] || {};
        const fields = u.fields && typeof u.fields === 'object' ? Object.keys(u.fields) : [];
        const methods = names(u.methods), events = names(u.events || u.broadcasts);
        if (BODY.test(iface)) body.push(short(iface) + ' (' + fields.length + 'f ' + methods.length + 'm ' + events.length + 'e)');
        const all = FULL.test(iface);
        const hit = (n) => all || WORDS.test(n);
        const out = [];
        fields.forEach((n) => { if (hit(n)) out.push('F ' + n + ' ' + access(u.fields[n])); });
        methods.forEach((n) => { if (hit(n)) out.push('M ' + n); });
        events.forEach((n) => { if (hit(n)) out.push('E ' + n); });
        if (out.length || WORDS.test(iface)) {
            add('# ' + short(iface));
            out.forEach(add);
        }
    }
    if (body.length) { add('# body interfaces'); body.forEach(add); }
    return { total: keys.length, lines, truncated: lines.length >= MAX_LINES };
}

const WIDTH = 44;
const wrap = (prefix, text) => {
    const out = [];
    for (let i = 0; i < text.length; i += WIDTH) out.push((i ? '  ' : prefix) + text.slice(i, i + WIDTH));
    return out.length ? out : [prefix];
};
const REF = /de\.bmw\.[A-Za-z0-9_.]*types[A-Za-z0-9_.]*\.[A-Za-z0-9_.]+/g;
// shorter on a small screen: the types' common prefix as ~, no "reliable":false
const tight = (t) => t.replace(/de\.bmw\.body\.windowmastertypes\.WindowMasterTypes\./g, '~').replace(/,?"reliable":false/g, '').replace(/"eventgroups":\[1\],?/g, '');
const json = (x) => { try { return tight(JSON.stringify(x)); } catch (e) { return String(x); } };

/** where the catalog defines a type: the first object (up to depth 5) that has the type as a key, or is named so. */
function findDef(root, ref) {
    const last = ref.split('.').pop();
    const queue = [{ v: root, path: '' }];
    let seen = 0;
    while (queue.length && seen++ < 200000) {
        const { v, path } = queue.shift();
        if (!v || typeof v !== 'object' || path.split('/').length > 6) continue;
        for (const k of Object.keys(v)) {
            if (k === ref || k === last) return { path: path + '/' + k, def: v[k] };
            const c = v[k];
            if (c && typeof c === 'object') {
                if (!Array.isArray(v) && (c.name === last || c.name === ref)) return { path: path + '/' + k, def: c };
                queue.push({ v: c, path: path + '/' + k });
            }
        }
    }
    return null;
}

/**
 * detail(db) -> lines: the catalog's own description of the window lifter interface (every field and method, as the
 * catalog has it: the types of the parameters and the values), its instances, and the catalog's top-level keys.
 */
function detail(db, pattern) {
    const re = pattern || /(windowmaster\.WindowLifter|windowmaster\.WindowLifterMaster|lsc\.LSCDataSink|doorsandwindows\.WindowsRoofMaster)$/;
    const root = db && typeof db === 'object' ? db : {};
    const lines = [], refs = [];
    const add = (arr) => arr.forEach((l) => { if (lines.length < 400) lines.push(l); });
    add(wrap('keys: ', Object.keys(root).join(', ')));
    const ifaces = root.interfaces && typeof root.interfaces === 'object' ? root.interfaces : {};
    for (const iface of Object.keys(ifaces).sort()) {
        if (!re.test(iface)) continue;
        const u = ifaces[iface] || {};
        (JSON.stringify(u).match(REF) || []).forEach((m) => { if (refs.indexOf(m) < 0) refs.push(m); });
        add(['# ' + short(iface)]);
        const inst = root.instanceIDs && root.instanceIDs[iface];
        if (inst !== undefined) add(wrap('instances: ', json(inst)));
        for (const part of Object.keys(u)) {
            const v = u[part];
            if (v && typeof v === 'object' && !Array.isArray(v) && ['fields', 'methods', 'events', 'broadcasts'].indexOf(part) >= 0) {
                for (const n of Object.keys(v)) add(wrap(part[0].toUpperCase() + ' ' + n + ' ', json(v[n])));
            } else if (Array.isArray(v) && ['methods', 'events', 'broadcasts'].indexOf(part) >= 0) {
                v.forEach((e) => add(wrap(part[0].toUpperCase() + ' ' + (e && e.name) + ' ', json(e))));
            } else add(wrap(part + ': ', json(v)));
        }
    }
    // the types the interface uses, as the catalog defines them
    for (const r of refs.slice(0, 20)) {
        const f = findDef(root, r);
        add(wrap('T ' + tight(r) + ' ', f ? json(f.def) + ' @' + f.path : '(not found in the catalog)'));
    }
    return lines;
}

/** one live value as screen lines: 'HH:MM:SS name {json}' wrapped. */
const eventLines = (time, name, value) => wrap(time + ' ' + name + ' ', json(value === undefined ? null : value));


const LIFTER = 'de.bmw.body.windowmaster.WindowLifter';
const enumOf = (db, input) => {
    const f = input && input.dataRef ? findDef(db, input.dataRef) : null;
    const e = f && f.def && (f.def.items || f.def.enumerators);   // the unit's catalog calls the value list "items"
    return e && typeof e === 'object' ? e : null;
};
/** the one name that matches `yes` and not `no`; when it is none or many, the error says which names the catalog has */
function pick(en, yes, no, what) {
    const all = Object.keys(en);
    const hit = all.filter((n) => yes.test(n) && !no.test(n));
    if (hit.length === 1) return { name: hit[0] };
    return { error: what + (hit.length ? ' unclear: ' + hit.join(',') : ' not found') + ' of ' + all.join(',') };
}
/**
 * closeCall(db) -> { params } or { error }: the arguments of WindowLifter.moveWindow that close the driver's window,
 * taken by name from the catalog's own value lists. Nothing is guessed: when a name is not one clear match, no call.
 */
function closeCall(db) {
    const m = db && db.interfaces && db.interfaces[LIFTER] && db.interfaces[LIFTER].methods && db.interfaces[LIFTER].methods.moveWindow;
    const ins = m && Array.isArray(m.inputs) ? m.inputs : null;
    if (!ins) return { error: 'moveWindow: no inputs in the catalog' };
    const id = ins.find((i) => i.name === 'windowId'), ctl = ins.find((i) => i.name === 'windowControl');
    if (!id || !ctl || ins.length !== 2) return { error: 'moveWindow inputs: ' + ins.map((i) => i.name).join(',') };
    const ie = enumOf(db, id), ce = enumOf(db, ctl);
    if (!ie || !ce) {
        // say what the catalog has instead, so the names can be read off the screen
        const what = (i) => { const f = i.dataRef ? findDef(db, i.dataRef) : null; return i.name + ' ' + json(i).slice(0, 90) + ' > ' + (f ? json(f.def).slice(0, 160) : 'no definition'); };
        return { error: 'moveWindow value lists not found: ' + ins.map(what).join(' | ') };
    }
    const w = pick(ie, /DRD|DRIVER|FRONT.?LEFT|LEFT.?FRONT|^FL$/i, /REAR|HINTEN|DRDR|RL$|_R$/i, 'driver window');
    if (w.error) return w;
    const c = pick(ce, /UP|CLOS/i, /DOWN|OPEN|STOP|NO_|INVALID|UNKNOWN/i, 'close command');
    if (c.error) return c;
    return { params: { windowId: w.name, windowControl: c.name } };
}

module.exports = { search, detail, eventLines, pages, closeCall, WORDS, PAGE };
