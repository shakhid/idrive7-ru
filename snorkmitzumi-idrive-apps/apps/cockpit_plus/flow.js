'use strict';
/**
 * flow.js - the fuel flow now (l/h), from the car's injection counter (CDS2 statusInjectionVolume).
 *
 * The counter's counting idea is Live Data's (cauliflowermossgrape/idrive7-apps, MIT: Flow in apps/live_data/signals.js):
 * a 16-bit count that rises with the fuel injected. What is added here: its scaling (l per count) is not learned from
 * the engine unit but from the tank: a finished trip long enough to read the tank by (FUEL_MIN_L litres, FUEL_MIN_KM
 * km, no refuel on the way) gives litres / counts, and the middle of the last RATIOS of them is the scaling. Until the
 * first such trip there is no figure (lph() null); with fewer than SURE ratios the figure is marked approximate.
 *
 *   f.feed(raw, now)      the counter as it comes
 *   f.lph(now)            l/h now, null: not known (no scaling yet, no counter)
 *   f.total, f.gaps       counts added since the start and the number of gaps (a trip's counts are the difference)
 *   f.learnTrip(litres, counts, km) -> true when the scaling changed
 *   f.feedDme(lph, now)   the engine unit's own l/h (OBD 5E): the scaling is learned from it as Live Data does (the middle
 *                         of the last 30 ratios, once 10 agree within 30 %), and it is shown until then; it beats the tank's
 *   f.wantsDme(now)       true while the engine unit is to be asked (scaling not learned yet, or not checked for 10 min)
 *   f.toJSON()            { k, ratios, dmeK } to keep across starts
 */
const MAX_GAP = 5000, RATIOS = 10, SURE = 3, FUEL_MIN_L = 5, FUEL_MIN_KM = 50;
const DME_RATIOS = 30, DME_NEED = 10, DME_AGREE = 1.3, DME_RECHECK = 10 * 60000, DME_FRESH = 3000;
const isNum = (x) => typeof x === 'number' && isFinite(x);

class Flow {
    constructor(saved) {
        const s = saved && typeof saved === 'object' ? saved : {};
        this.ratios = Array.isArray(s.ratios) ? s.ratios.filter((x) => isNum(x) && x > 0).slice(-RATIOS) : [];
        this.k = isNum(s.k) && s.k > 0 ? s.k : null;
        this.dmeK = isNum(s.dmeK) && s.dmeK > 0 ? s.dmeK : null;     // litres per count learned from the engine unit
        if (this.dmeK) this.k = this.dmeK;
        this.dmeRatios = []; this.dme = null; this.dmeCheckT = 0;
        this.last = null; this.acc = 0; this.accT = 0; this.rate = null; this.rateT = 0;
        this.total = 0; this.gaps = 0;
    }
    feed(raw, t) {
        if (!isNum(raw)) return;
        if (this.last && t > this.last.t) {
            const d = (raw - this.last.raw + 65536) % 65536, dt = t - this.last.t;
            if (dt > MAX_GAP || d > 40000) { this.acc = 0; this.accT = 0; this.gaps++; }            // a gap or a reset: start again
            else {
                this.total += d;
                this.acc += d; this.accT += dt;
                if (this.accT >= 1000) { this.rate = this.acc / this.accT * 1000; this.rateT = t; this.acc = 0; this.accT = 0; }
            }
        }
        this.last = { raw, t };
    }
    /** counts a second now (0 once the counter stopped changing for 3 s: engine off) */
    rateAt(now) {
        if (!this.last) return null;
        if (now - this.last.t > 3000) return 0;
        return this.rate;
    }
    lph(now) {
        const r = this.rateAt(now);
        if (r !== null && this.k) return r * this.k;
        return this.dme && now - this.dme.t <= DME_FRESH ? this.dme.lph : null;       // until the scaling is known: the unit's own figure
    }
    /** the scaling is from fewer than SURE trips: its figure is "about" */
    get approx() { return !this.dmeK && this.ratios.length < SURE && !!this.k; }
    /** A finished trip: litres by the tank, counts by the counter, km: kept as a ratio when long enough. */
    learnTrip(litres, counts, km) {
        if (this.dmeK) return false;                          // the engine unit's scaling is better than the tank's
        if (!isNum(litres) || !isNum(counts) || !isNum(km) || litres < FUEL_MIN_L || km < FUEL_MIN_KM || counts <= 0) return false;
        this.ratios.push(litres / counts);
        if (this.ratios.length > RATIOS) this.ratios.shift();
        const s = this.ratios.slice().sort((a, b) => a - b), k = s[Math.floor(s.length / 2)], old = this.k;
        this.k = k;
        return !old || Math.abs(k - old) / old > 0.02;
    }
    /** The engine unit's l/h (OBD 5E), read about when the counter's rate was: remembered, and the scaling learned from it. */
    feedDme(lph, now) {
        if (!isNum(lph) || lph < 0) return false;
        this.dme = { lph, t: now };
        const r = this.rateAt(now);
        if (!(r > 0) || !(lph > 0.5) || now - (this.rateT || 0) > 1500) return false;
        this.dmeRatios.push(lph / r / 3600);
        if (this.dmeRatios.length > DME_RATIOS) this.dmeRatios.shift();
        this.dmeCheckT = now;
        if (this.dmeRatios.length < DME_NEED) return false;
        const s = this.dmeRatios.slice().sort((a, b) => a - b);
        if (s[Math.floor(s.length * 3 / 4)] / s[Math.floor(s.length / 4)] > DME_AGREE) return false;     // they don't agree: not a counter?
        const k = s[Math.floor(s.length / 2)], old = this.dmeK;
        this.dmeK = k; this.k = k;
        return !old || Math.abs(k - old) / old > 0.02;
    }
    wantsDme(now) { return !this.dmeK || now - this.dmeCheckT > DME_RECHECK; }
    toJSON() { return { v: 1, k: this.k, ratios: this.ratios, dmeK: this.dmeK }; }
}

module.exports = { Flow, FUEL_MIN_L, FUEL_MIN_KM, SURE };
