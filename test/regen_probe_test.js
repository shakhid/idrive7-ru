'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { scan, detail, pages, eventLines, services } = require('../apps/regen_probe/finder');
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'apps', 'regen_probe', 'app.json'), 'utf8'));
const main = fs.readFileSync(path.join(__dirname, '..', 'apps', 'regen_probe', 'main.js'), 'utf8');
assert.strictEqual(spec.screens[0].kind, 'canvas');
assert(/qrlog\.pages\(/.test(main) && /qr\.encode\(/.test(main), 'the report goes into QR codes');

const db = { interfaces: {
    'de.bmw.infotainment.drivingexcitement.Efficiencytainment': { fields: { statusPowerTrainSailing: { getter: 1, notifier: 1 }, statusPowerRelativRecuperation: { notifier: 1 } }, methods: {} },
    'de.bmw.infotainment.drivingexcitement.FES': { fields: { statusFESVehicleDynamicSwitchHMI: { getter: 1, notifier: 1 }, fesVehicleDynamicSwitchHMI: { setter: 1 } }, methods: [{ name: 'resetDynamicSwitch' }] },
    'de.bmw.drivetrain.Recuperation': { fields: { recuperationLevel: { getter: 1, setter: 1 }, other: { getter: 1 } }, methods: [{ name: 'setRecuperation' }] },
    'de.bmw.infotainment.vehicle.Vehicle2': { fields: { statusCarSpeed2: { getter: 1 } } },
    'de.bmw.body.Light': { fields: { statusFunctionsIndicators: { notifier: 1 } } },
} };
const r = scan(db);
assert.strictEqual(r.total, 5);
const w = r.writable.join('\n'), f = r.fields.join('\n'), i = r.ifaces.join('\n');
assert(/# Recuperation/.test(w) && /W recuperationLevel rw/.test(w) && /M setRecuperation/.test(w), 'a writable recuperation field and its method');
assert(/W fesVehicleDynamicSwitchHMI w/.test(w) && /M resetDynamicSwitch/.test(w), 'the drive mode switch');
assert(!/other/.test(w) && !/statusPowerTrainSailing/.test(w), 'read-only fields are not in the writable list');
assert(/# Efficiencytainment\nF statusPowerTrainSailing rs/.test(f) && /# Recuperation\nF recuperationLevel rw/.test(f), 'matching fields with access');
assert(!/Vehicle2|Light/.test(f + w + i), 'no noise');
assert(/Recuperation 2f 1w 1m/.test(i));
// the details of the candidate fields, with the types they use
const db2 = { interfaces: {
    'de.bmw.infotainment.drivingexcitement.Efficiencytainment2': { fields: { efficientModeConfiguration: { getter: 1, setter: 1, dataRef: 'de.bmw.x.types.EffCfg' } } },
    'de.bmw.infotainment.drivingexcitement.FES': { fields: { fesDriveStrategy: { setter: 1, dataRef: 'de.bmw.x.types.Strategy' } } },
}, typeCollections: { 'de.bmw.x.types': { EffCfg: { type: 'struct', members: [{ name: 'mode', dataRef: 'de.bmw.x.types.Mode' }] }, Mode: { type: 'enum', items: { A: 1, B: 2 } }, Strategy: { type: 'enum', items: { COAST: 0, REGEN: 1 } } } } };
const dt = detail(db2).join('\n').replace(/\n  /g, '');   // lines wrapped for the screen
assert(/# Efficiencytainment2.efficientModeConfiguration rw : EffCfg/.test(dt) && /T EffCfg struct mode:Mode/.test(dt) && /T Mode enum A,B/.test(dt) && /T Strategy enum COAST,REGEN/.test(dt) && !/"items"/.test(dt), 'the fields and their types, short');
assert(/fesDriveDynamics: not in the catalog/.test(dt), 'a missing field is said so');
assert.deepStrictEqual(detail(null), ['(none of those fields in the catalog)']);
// noisy writable interfaces are left out of the writable list
const noisy = scan({ interfaces: { 'de.bmw.x.SettingsDriverAssistanceFunctions': { fields: { settingEfficientGap: { setter: 1 } } } } });
assert.deepStrictEqual(noisy.writable, []);
// odd or empty catalogs do not throw
assert.deepStrictEqual(scan(null).writable, []);
assert.deepStrictEqual(scan({ interfaces: { x: null } }).fields, []);
assert.deepStrictEqual(pages([]), [[]]);
assert.strictEqual(pages(Array.from({ length: 13 }, (_, i) => 'l' + i)).length, 2);
assert(eventLines('12:00:00', 'x', { a: 1 }).join('').indexOf('{"a":1}') > 0);
assert(services({ 'de.bmw.a.B': { available: true }, 'de.bmw.a.C': null }).join().includes('B: available'));
// the only write: one value on the Send button (writer.js); write access only for the two settings it tests
assert((main.match(/signals\.set\(/g) || []).length === 1, 'exactly one write call');
assert(/ui\.onClick\('BTN_SEND'/.test(main), 'sent from the Send button only');
const ws = Object.entries(spec.signals).map(([i, sig]) => Object.keys(sig).filter((k) => k[0] !== '_' && /w/.test(sig[k])).map((k) => i.split('.').pop() + '.' + k));
assert.deepStrictEqual([].concat(...ws).sort(), ['FES.fesDriveStrategy'], 'write access only for the tested setting');
// writer.js: the request is built from the catalog, "no change" where there is one, the car's own value otherwise, refused when neither
const { build, pick, OPTIONS } = require('../apps/regen_probe/writer');
const FES = 'de.bmw.infotainment.drivingexcitement.FES', EFF2 = 'de.bmw.infotainment.drivingexcitement.Efficiencytainment2';
const LEVEL2 = { iface: EFF2, field: 'socHoldConfiguration', type: 'SetupRecuperationLevel', value: 'REKUNIVEAU_2' };
const field = (ref) => ({ getter: 1, notifier: 1, setter: 1, dataRef: ref });
const cat = { interfaces: { [FES]: { fields: { fesDriveStrategy: field('X.Wrap') } }, [EFF2]: { fields: { socHoldConfiguration: field('X.Soc') } } },
    types: {
        Wrap: { members: [{ name: 'a', dataRef: 'X.AdjustSailingVehicle' }, { name: 'b', dataRef: 'X.Msa' }, { name: 'c', dataRef: 'X.ECOFunctionSailingDrivingExperience' }] },
        AdjustSailingVehicle: { items: ['SEGELN_ERLAUBT', 'SEGELN_NICHT_ERLAUBT', 'SIGNAL_UNBEFUELLT'] },
        Msa: { items: ['X', 'SIGNAL_UNGUELTIG'] },
        ECOFunctionSailingDrivingExperience: { items: ['SEGELN_AN', 'SEGELN_AUS', 'SIGNAL_UNGUELTIG'] },
        Soc: { members: [{ name: 'soc', dataRef: 'X.UInt8' }, { name: 'level', dataRef: 'X.SetupRecuperationLevel' }] },
        SetupRecuperationLevel: { items: ['AUTOMATISCHE_EINSTELLUNG', 'REKUNIVEAU_1', 'REKUNIVEAU_2', 'REKUNIVEAU_3', 'SIGNAL_UNBEFUELLT'] },
    } };
assert.deepStrictEqual(build(cat, OPTIONS[0]), { ok: true, value: { a: 'SEGELN_ERLAUBT', b: 'SIGNAL_UNGUELTIG', c: 'SIGNAL_UNGUELTIG' }, key: 'a' });
assert.deepStrictEqual(build(cat, OPTIONS[3]).value, { a: 'SIGNAL_UNBEFUELLT', b: 'SIGNAL_UNGUELTIG', c: 'SEGELN_AUS' });
assert(!build(null, OPTIONS[0]).ok && !build({ interfaces: {} }, OPTIONS[0]).ok, 'no catalog, no request');
// a member without a type in the catalog (UInt8): the car's own value, or no request at all
assert(!build(cat, LEVEL2, null).ok && /did not report/.test(build(cat, LEVEL2, null).why), 'no value known, nothing built');
assert.deepStrictEqual(build(cat, LEVEL2, { soc: 80, level: 'REKUNIVEAU_1' }), { ok: true, value: { soc: 80, level: 'REKUNIVEAU_2' }, key: 'level' });
cat.types.Msa = { items: ['X', 'Y'] };
assert(!build(cat, OPTIONS[0]).ok && /did not report/.test(build(cat, OPTIONS[0]).why), 'a member without "no change" or a reported value stops the request');
assert.strictEqual(pick({ a: { level: 'REKUNIVEAU_2' } }, 'level'), 'REKUNIVEAU_2');
assert.strictEqual(pick(null, 'x'), '?');
assert.strictEqual(OPTIONS.length, 4);
assert.strictEqual(spec.id, 'regen_probe');
console.log('regen probe: ok');
