'use strict';
const assert = require('assert');
const { search, pages } = require('../apps/signal_finder/finder');

const db = { interfaces: {
    'de.bmw.body.DoorsWindowsRoofMirrors': {
        fields: { CentralLockingSystemAndPanelStatus: { getter: 1, notifier: 1 }, statusWindowFL: { getter: 1, notifier: 1, setter: 1 } },
        methods: [{ name: 'controlWindow' }], events: { windowMoved: {} } },
    'de.bmw.infotainment.vehicle.Vehicle2': { fields: { statusCarSpeed2: { getter: 1 }, statusSunroofPosition: { notifier: 1 } }, methods: {}, events: [] },
    'de.bmw.chassis.Steering': { fields: { angle: { getter: 1 } } },
    'de.bmw.body.Light': { fields: { statusFunctionsIndicators: { notifier: 1 } } },
} };

const r = search(db);
assert.strictEqual(r.total, 4);
const t = r.lines.join('\n');
assert(/# body\.DoorsWindowsRoofMirrors/.test(t), 'the doors interface is listed');
assert(/F CentralLockingSystemAndPanelStatus rs/.test(t), 'all of its fields, keyword or not');
assert(/F statusWindowFL rsw/.test(t) && /M controlWindow/.test(t) && /E windowMoved/.test(t));
assert(/F statusSunroofPosition s/.test(t), 'a keyword field of another interface');
assert(!/statusCarSpeed2/.test(t) && !/Steering/.test(t), 'no noise');
assert(!/mirror|wiper|rain/i.test(search({ interfaces: { 'de.bmw.body.Mirror': { fields: { mirrorFold: { getter: 1 } } } } }).lines.join('\n').split('# body interfaces')[0]), 'mirrors are not looked for');
assert(/# body interfaces/.test(t) && /body\.Light \(1f 0m 0e\)/.test(t), 'the body interfaces by name');
// odd or empty catalogs do not throw
assert.deepStrictEqual(search(null).lines, []);
assert.deepStrictEqual(search({ interfaces: { x: null } }).lines, []);
// a big one is cut
const big = { interfaces: { 'de.bmw.body.Big': { fields: Object.fromEntries(Array.from({ length: 900 }, (_, i) => ['window' + i, { getter: 1 }])) } } };
const b = search(big);
assert(b.lines.length === 90 && b.truncated);
const pg = pages(b.lines);
assert(pg.length === 15 && pg.every((x) => x.length === 6));
assert.deepStrictEqual(pages([]), [[]]);
console.log('signal_finder: tests passed');

// detail: the window lifter described, its instances, the catalog keys
{
    const { detail } = require('../apps/signal_finder/finder');
    const d = detail({ keys: 1, instanceIDs: { 'de.bmw.body.windowmaster.WindowLifter': { A: 1 } }, interfaces: {
        'de.bmw.body.windowmaster.WindowLifter': { fields: { windowStatus: { getter: true, type: 'Status' } }, methods: [{ name: 'moveWindow', params: [{ name: 'w', type: 'u8' }] }] },
        'de.bmw.body.Light': { fields: { x: {} } } } });
    const t = d.join('\n');
    assert(/^keys: /.test(t) && /# body\.windowmaster\.WindowLifter/.test(t) && /instances: \{"A":1\}/.test(t));
    assert(/F windowStatus \{"getter":true/.test(t) && /M moveWindow \{"name":"moveWindow"/.test(t));
    assert(!/Light/.test(t));
    assert(Array.isArray(detail(null)) && detail(null).length === 1);
    console.log('signal_finder: detail tests passed');
}

// detail: the types the interface uses are looked up in the catalog
{
    const { detail } = require('../apps/signal_finder/finder');
    const W = 'de.bmw.body.windowmastertypes.WindowMasterTypes.';
    const db = { instanceIDs: {}, interfaces: { 'de.bmw.body.windowmaster.WindowLifter': {
        methods: { moveWindow: { inputs: [{ dataRef: W + 'WindowIdType', name: 'windowId' }] } },
        fields: { windowStatus: { dataRef: W + 'StatusType', notifier: { eventgroups: [1], id: 1, reliable: false } } } } },
    types: { deep: { WindowIdType: { enumerators: { FL: 1, FR: 2 } } } } };
    const t = detail(db).join('\n').replace(/\n  /g, '');   // a wrapped line joined again
    assert(/T ~WindowIdType \{"enumerators":\{"FL":1,"FR":2\}\} @\/types\/deep\/WindowIdType/.test(t), t);
    assert(/T ~StatusType \(not found/.test(t));
    assert(!/reliable|eventgroups/.test(t), 'noise is cut');
    assert(/F windowStatus \{"dataRef":"~StatusType"/.test(t));
    console.log('signal_finder: type tests passed');
}

// live values as screen lines
{
    const { eventLines } = require('../apps/signal_finder/finder');
    const l = eventLines('08:15:01', 'windowControl', 2).join('');
    assert(l === '08:15:01 windowControl 2', l);
    assert(eventLines('08:15:02', 'windowStatus', { windowId: 6, windowPosition: 0 }).join('\n').indexOf('windowPosition') > 0);
    assert(eventLines('t', 'x', undefined).join('') === 't x null');
    console.log('signal_finder: live tests passed');
}

// detail now also describes the positions and the master interface, with any ...types... reference looked up
{
    const { detail } = require('../apps/signal_finder/finder');
    const db = { instanceIDs: { 'de.bmw.infotainment.lsc.LSCDataSink': { Inst1: 1 } }, interfaces: {
        'de.bmw.infotainment.lsc.LSCDataSink': { fields: { positionWindowRegulatorDRD: { dataRef: 'de.bmw.infotainment.lsctypes.LscTypes.PositionType', notifier: { id: 5 } } } },
        'de.bmw.body.windowmaster.WindowLifterMaster': { fields: { windowComfortEntry: { dataRef: 'de.bmw.body.windowmastertypes.WindowMasterTypes.ComfortType', getter: { id: 1 } } } },
        'de.bmw.body.Light': { fields: { x: {} } } },
    datatypes: { 'de.bmw.infotainment.lsctypes.LscTypes.PositionType': { type: 'typedef', dataRef: 'Int16' } } };
    const t = detail(db).join('\n').replace(/\n  /g, '');
    assert(/# infotainment\.lsc\.LSCDataSink/.test(t) && /instances: \{"Inst1":1\}/.test(t));
    assert(/# body\.windowmaster\.WindowLifterMaster/.test(t) && /F windowComfortEntry/.test(t));
    assert(/T de\.bmw\.infotainment\.lsctypes\.LscTypes\.PositionType \{"type":"typedef","dataRef":"Int16"\}/.test(t), t);
    assert(!/Light/.test(t));
    console.log('signal_finder: position tests passed');
}

// moveCall: the window id comes by name from the catalog, the command is the picked number, nothing else is allowed
{
    const { moveCall } = require('../apps/signal_finder/finder');
    const W = 'de.bmw.body.windowmastertypes.WindowMasterTypes.';
    const db = { interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { methods: { moveWindow: { inputs: [{ dataRef: W + 'WindowIdType', name: 'windowId' }, { dataRef: W + 'ControlType', name: 'windowControl' }] } } } },
        datatypes: { [W + 'WindowIdType']: { enumWidth: 1, items: { ALL_WINDOWS: 6, DRIVER: 0, DRIVER_REAR: 2, FRONT_WINDOW: 4, PASSENGER: 1, PASSENGER_REAR: 3, REAR_WINDOW: 5 } },
            [W + 'ControlType']: { dataRef: 'UInt8', name: 'ControlType', type: 'typedef' } } };
    const ok = moveCall(db, 'DRIVER', 1);
    assert(ok.params && ok.params.windowId === 'DRIVER' && ok.params.windowControl === 1, JSON.stringify(ok));
    assert(moveCall(db, 'ALL_WINDOWS', 5).params.windowId === 'ALL_WINDOWS');
    assert(moveCall(db, 'PASSENGER', 1).error, 'only the driver or all windows');
    assert(moveCall(db, 'DRIVER', 6).error && moveCall(db, 'DRIVER', -1).error && moveCall(db, 'DRIVER', 1.5).error && moveCall(db, 'DRIVER', '1').error);
    assert(moveCall(null, 'DRIVER', 1).error);
    assert(moveCall({ interfaces: db.interfaces, datatypes: {} }, 'DRIVER', 1).error, 'no window list');
    assert(moveCall({ interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { methods: { moveWindow: { inputs: [{ name: 'windowId' }] } } } } }, 'DRIVER', 1).error);
    console.log('signal_finder: move tests passed');
}
{
    const { detail } = require('../apps/signal_finder/finder');
    const db = { interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { fields: { a: {} } }, 'de.bmw.body.windowmaster.WindowLifterMaster': { fields: { windowComfortEntry: { setter: { id: 1 } } } } } };
    const m = detail(db, /windowmaster\.WindowLifterMaster$/).join('\n'), l = detail(db, /windowmaster\.WindowLifter$/).join('\n');
    assert(/windowComfortEntry/.test(m) && !/# body.windowmaster.WindowLifter\n/.test(m), m);
    assert(/# body.windowmaster.WindowLifter/.test(l) && !/windowComfortEntry/.test(l), l);
    console.log('signal_finder: master/lifter detail tests passed');
}
{
    const { detail } = require('../apps/signal_finder/finder');
    const W = 'de.bmw.body.windowmastertypes.WindowMasterTypes.';
    const db = { interfaces: { 'de.bmw.body.windowmaster.WindowLifterMaster': { methods: { moveWindow: { inputs: [{ dataRef: W + 'ControlStruct', name: 'windowControl' }] } } } },
        datatypes: { [W + 'ControlStruct']: { members: [{ dataRef: W + 'IdEnum', name: 'windowId' }], type: 'struct' }, [W + 'IdEnum']: { items: { DRIVER: 0 }, type: 'enum' } } };
    const t = detail(db, /WindowLifterMaster$/, { typesOnly: true, cap: 600 }).join('\n').replace(/\n  /g, '');
    assert(/T ~ControlStruct /.test(t) && /T ~IdEnum \{"items":\{"DRIVER":0\}/.test(t), t);
    assert(!/keys:|# body|moveWindow/.test(t), 'types only');
    console.log('signal_finder: nested types tests passed');
}
