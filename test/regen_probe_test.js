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
// read only: nothing is written or called, no write permission is asked for
assert(!/\.call\(|\.send\(|\.set\(|signals\.set|\.write\(|writeFile/.test(main.replace(/\/\*[\s\S]*?\*\//, '')), 'main.js does not write to the car');
Object.values(spec.signals).forEach((sig) => Object.keys(sig).filter((k) => k[0] !== '_').forEach((k) => assert(!/w/.test(sig[k]), k + ' must not ask for write access')));
assert.strictEqual(spec.id, 'regen_probe');
console.log('regen probe: ok');
