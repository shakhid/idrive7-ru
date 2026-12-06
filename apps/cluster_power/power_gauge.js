'use strict';
// Cluster+ Power: system power / torque estimate and chevron gauge geometry.
// The car does not publish total system power or torque over the signals Cluster+ reads, so both are derived:
//   engine  = crankshaft torque (DME) x rpm            -> kW
//   e-drive = HV battery power x 0.90 (inverter/motor) -> kW
//   torque  = total kW / input shaft speed (engine rpm, or wheel speed x gear ratio when the engine is off)
// These are estimates for a gauge, not measurements.

const MODELS = {
    '530e': { maxHp: 300, maxNm: 450 },
    '330e': { maxHp: 292, maxNm: 420 },
    'x5_45e': { maxHp: 394, maxNm: 600 },
};
const KW_TO_HP = 1.35962;
const ZF8 = [4.714, 3.143, 2.106, 1.667, 1.285, 1.000, 0.839, 0.667];
const FINAL_DRIVE = 2.93;
const WHEEL_RADIUS_M = 0.342;
const EV_EFFICIENCY = 0.90;

function modelOf(id) { return MODELS[id] || MODELS['530e']; }
function num(v) { return typeof v === 'number' && isFinite(v); }

// Input shaft speed, rpm: engine speed when running, otherwise derived from road speed and gear.
function inputRpm(rpm, speedKmh, gear) {
    if (num(rpm) && rpm >= 450) return rpm;
    if (!num(speedKmh) || speedKmh < 1) return 0;
    const g = (typeof gear === 'number' && gear >= 1 && gear <= 8) ? Math.round(gear) : 3;
    const wheelRpm = (speedKmh / 3.6) / (2 * Math.PI * WHEEL_RADIUS_M) * 60;
    return wheelRpm * ZF8[g - 1] * FINAL_DRIVE;
}

// One-shot estimate. Returns { hp, nm, ev, regen } (hp/nm >= 0).
function estimate(sample, modelId) {
    const m = modelOf(modelId);
    const s = sample || {};
    const engineRunning = num(s.rpm) && s.rpm >= 450 && s.engineOn !== false;
    let iceKw = 0;
    if (engineRunning && num(s.torqueNm) && s.torqueNm > 0) iceKw = s.torqueNm * s.rpm / 9549;
    const hv = num(s.hvKw) ? s.hvKw : 0;
    const elKw = hv > 0 ? hv * EV_EFFICIENCY : 0;
    const totalKw = iceKw + elKw;
    const hp = Math.min(m.maxHp * 1.05, totalKw * KW_TO_HP);
    const w = inputRpm(s.rpm, s.speedKmh, s.gear);
    let nm = totalKw * 9549 / Math.max(w, 1000);
    nm = Math.min(m.maxNm * 1.05, Math.max(0, nm));
    return { hp: Math.max(0, hp), nm, ev: !engineRunning, regen: hv < -1 };
}

// Smoothing + EV colour hold so the colour does not flicker when the engine starts/stops.
class PowerGauge {
    constructor() { this.hp = 0; this.nm = 0; this.ev = false; this.evSince = 0; this.t = 0; }
    update(sample, modelId, now) {
        const e = estimate(sample, modelId);
        const dt = this.t ? Math.min(500, now - this.t) : 100;
        const a = 1 - Math.exp(-dt / 180);
        this.hp += (e.hp - this.hp) * a;
        this.nm += (e.nm - this.nm) * a;
        if (e.ev !== this.ev) {
            if (!this.evSince) this.evSince = now;
            if (now - this.evSince > 600) { this.ev = e.ev; this.evSince = 0; }
        } else this.evSince = 0;
        this.t = now;
        const m = modelOf(modelId);
        return { hp: this.hp, nm: this.nm, ev: this.ev, maxHp: m.maxHp, maxNm: m.maxNm };
    }
}

// Chevron outline in gauge units (92 x 196). Horizontal span [xl, xr] of the shape on row y.
const CHEV_W = 92;
const CHEV_H = 196;
function chevronSpan(y) {
    if (y < 0 || y > CHEV_H) return null;
    let xl;
    let xr;
    if (y < 42) { xl = 34 * y / 42; xr = 50 + y; }
    else if (y <= 150) { xl = 34; xr = 92; }
    else { xl = 34 * (CHEV_H - y) / 46; xr = 92 - 42 * (y - 150) / 46; }
    return [xl, xr];
}

module.exports = { MODELS, modelOf, inputRpm, estimate, PowerGauge, chevronSpan, CHEV_W, CHEV_H };
