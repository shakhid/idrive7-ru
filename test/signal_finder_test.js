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

// closeCall: the close arguments are taken by name from the catalog, and never guessed
{
    const { closeCall } = require('../apps/signal_finder/finder');
    const W = 'de.bmw.body.windowmastertypes.WindowMasterTypes.';
    const mk = (ids, ctl, inputs) => ({ interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { methods: { moveWindow: { inputs: inputs || [{ dataRef: W + 'WindowIdType', name: 'windowId' }, { dataRef: W + 'ControlType', name: 'windowControl' }] } } } },
        datatypes: { [W + 'WindowIdType']: { enumerators: ids }, [W + 'ControlType']: { enumerators: ctl } } });
    const ok = closeCall(mk({ DRD: 1, PSD: 2, DRDR: 3, PSDR: 4 }, { STOP: 0, UP: 1, DOWN: 2 }));
    assert(ok.params && ok.params.windowId === 'DRD' && ok.params.windowControl === 'UP', JSON.stringify(ok));
    const none = closeCall(mk({ A: 1, B: 2 }, { UP: 1 }));
    assert(none.error && /driver window not found of A,B/.test(none.error), JSON.stringify(none));
    const many = closeCall(mk({ DRD: 1 }, { AUTO_UP: 1, UP: 2, CLOSE: 3, DOWN: 4 }));
    assert(many.error && /unclear: AUTO_UP,UP,CLOSE/.test(many.error), JSON.stringify(many));
    assert(closeCall(null).error && closeCall(mk({ DRD: 1 }, { UP: 1 }, [{ name: 'windowId' }])).error);
    console.log('signal_finder: close tests passed');
}
{
    const { closeCall } = require('../apps/signal_finder/finder');
    const r = closeCall({ interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { methods: { moveWindow: { inputs: [{ dataRef: 'x.WindowIdType', name: 'windowId' }, { dataRef: 'x.CtlType', name: 'windowControl' }] } } } }, datatypes: { 'x.CtlType': { type: 'u8' } } });
    assert(r.error && /windowId .*> no definition/.test(r.error) && /windowControl .*> \{"type":"u8"\}/.test(r.error), JSON.stringify(r));
    console.log('signal_finder: close diagnostic tests passed');
}
{
    const { closeCall } = require('../apps/signal_finder/finder');
    const W = 'de.bmw.body.windowmastertypes.WindowMasterTypes.';
    const r = closeCall({ interfaces: { 'de.bmw.body.windowmaster.WindowLifter': { methods: { moveWindow: { inputs: [{ dataRef: 'de.bmw.body.windowmastertypes.WindowMasterTypes.WindowIdType', name: 'windowId' }, { dataRef: 'de.bmw.body.windowmastertypes.WindowMasterTypes.ControlType', name: 'windowControl' }] } } } },
        datatypes: { [W + 'WindowIdType']: { enumWidth: 1, items: { ALL_WINDOWS: 6, DRIVER: 0, DRIVER_REAR: 2, FRONT_WINDOW: 4, PASSENGER: 1, PASSENGER_REAR: 3, REAR_WINDOW: 5 } },
            [W + 'ControlType']: { enumWidth: 1, items: { NO_MOVEMENT: 0, UP: 1, DOWN: 2 } } } });
    assert(r.params && r.params.windowId === 'DRIVER' && r.params.windowControl === 'UP', JSON.stringify(r));
    console.log('signal_finder: items tests passed');
}
