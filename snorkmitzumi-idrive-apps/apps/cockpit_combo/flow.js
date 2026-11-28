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
 *   f.toJSON()            { k, ratios } to keep across starts
 */
const MAX_GAP = 5000, RATIOS = 10, SURE = 3, FUEL_MIN_L = 5, FUEL_MIN_KM = 50;
const isNum = (x) => typeof x === 'number' && isFinite(x);

class Flow {
    constructor(saved) {
        const s = saved && typeof saved === 'object' ? saved : {};
        this.ratios = Array.isArray(s.ratios) ? s.ratios.filter((x) => isNum(x) && x > 0).slice(-RATIOS) : [];
        this.k = isNum(s.k) && s.k > 0 ? s.k : null;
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
    lph(now) { const r = this.rateAt(now); return r === null || !this.k ? null : r * this.k; }
    /** the scaling is from fewer than SURE trips: its figure is "about" */
    get approx() { return this.ratios.length < SURE; }
    /** A finished trip: litres by the tank, counts by the counter, km: kept as a ratio when long enough. */
    learnTrip(litres, counts, km) {
        if (!isNum(litres) || !isNum(counts) || !isNum(km) || litres < FUEL_MIN_L || km < FUEL_MIN_KM || counts <= 0) return false;
        this.ratios.push(litres / counts);
        if (this.ratios.length > RATIOS) this.ratios.shift();
        const s = this.ratios.slice().sort((a, b) => a - b), k = s[Math.floor(s.length / 2)], old = this.k;
        this.k = k;
        return !old || Math.abs(k - old) / old > 0.02;
    }
    toJSON() { return { v: 1, k: this.k, ratios: this.ratios }; }
}

module.exports = { Flow, FUEL_MIN_L, FUEL_MIN_KM, SURE };
