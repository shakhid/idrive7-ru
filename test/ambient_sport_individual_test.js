'use strict';
/* Ambient config: PHEV Sport Individual shares Adaptive's colour; every other mode keeps its own group. */
const assert = require('assert');
const path = require('path');
const { modeOf } = require(path.join(__dirname, '..', 'third_party', 'cauliflowermossgrape-apps', 'apps', 'ambient_config', 'ambient.js'));

const cases = [
    [16, 'adaptive', true], ['PHEV_SPORT_INDIVIDUAL', 'adaptive', true], ['PHEV_FUTURE_SPORT_INDIVIDUAL_X', 'adaptive', true],
    [10, 'adaptive', false], ['ADAPTIVE', 'adaptive', false],
    [15, 'sport', true], ['PHEV_SPORT_STANDARD', 'sport', true], [23, 'sport', true], [28, 'sport', false],
    [1, 'sport', false], [2, 'sport', false], [3, 'sport', false], ['SPORT_INDIVIDUAL', 'sport', false],
    [4, 'comfort', false], [7, 'eco', false],
    [17, 'hybrid', true], [18, 'hybrid', true], [19, 'hybrid', true], [20, 'electric', true], [21, 'electric', true],
];
for (const [raw, mode, phev] of cases) {
    const got = modeOf(raw);
    assert.ok(got, String(raw));
    assert.strictEqual(got.mode, mode, 'mode of ' + raw);
    assert.strictEqual(got.phev, phev, 'phev of ' + raw);
}
assert.strictEqual(modeOf(''), null);
console.log('ambient sport individual: ok (' + cases.length + ' checks)');
