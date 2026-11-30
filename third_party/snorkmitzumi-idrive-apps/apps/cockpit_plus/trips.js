'use strict';
/**
 * trips.js - Cockpit's trip book (2.9.0, a prototype): each drive kept with its distance, time, top and average speed
 * and the fuel it used, the month's totals, and a Trips tab.
 *
 * A trip is one drive cycle: it starts when the car is ready to drive (its own state, VehicleCondition 8 / 10) or moves
 * (a car that sends no state), and ends once the car has left that state for END_MS (or stood still IDLE_MS without a
 * state). Started again within RESUME_MS of its end (the engine off at a fuel station, a stall), the same trip goes on.
 *
 * Distance: the car's odometer when it sends one (start to end, whole km), else the speed added up each second.
 * Fuel: the tank's level (litres) at the start against the end; a rise of REFUEL_L or more is a refuel, and what was
 * used before it counts too. A trip's fuel and consumption only from MIN_FUEL_KM on (the tank's level moves in whole
 * litres: a short trip read 0, 1 or 2 l by rounding and slosh). The month's fuel: what the tank's lowest level since
 * the last refuel went down by in that month (monthFuel), not the trips' rounded litres added up (3.1.1).
 *
 * Trips kept from before 2.9.1 whose distance no car could drive in their time (two odometers mixed: 34724 km in a
 * 41 min trip) are dropped as they load (plausible()).
 *
 * Since refuelling: a rise of REFUEL_L or more in the tank's level, during a trip or between two (the level at a start
 * against the last one known), starts a new count: the distance since (odometer or speed), the fuel since (the level
 * just after the refuel less the level now) and the consumption, from MIN_FUEL_KM on.
 *
 * Kept in trips.json in the app's data folder (the last KEEP trips, newest first; as in Live Data a total for each of the last DAYS days and one over everything recorded, so the totals outlive the list): saved when a trip ends, every
 * SAVE_MS while one runs, and as the app exits; a trip running when the app stopped is resumed if the car is driven
 * again within RESUME_MS of its last save, else ended there.
 *
 *   const tb = new Trips({ dataDir, log, now, settings, localTime })   localTime: localtime.js, for the times shown and the months
 *   tb.tick({ speed, condition, lph })  once a second: the speed (km/h), the car's state (Car.conditionOf) now and the fuel flow (l/h, null: not known)
 *   tb.odometer(km)  tb.fuel(litres)  the car's values as they come (null: not given)
 *   tb.current  tb.trips  tb.months()  tb.totals(kind)  tb.sinceRefuel()  tb.endNow()  tb.save()  tb.draw(cv, t)
 */
const fs = require('fs');
const path = require('path');
const G = require('./kit/gauges');
const { withAlpha } = require('./kit/canvas');
const { writeWhole } = require('./store');

const END_MS = 60000, RESUME_MS = 3 * 60000, IDLE_MS = 10 * 60000, SAVE_MS = 5 * 60000;
const MAX_GAP_S = 5;                 // a gap in the speed longer than this adds nothing (the head unit was busy, asleep)
const MOVING_KMH = 3, REFUEL_L = 3, MIN_FUEL_KM = 20, KEEP = 5, DAYS = 31;
const BIG = new Set(['PLN', 'CZK', 'SEK', 'NOK', 'DKK', 'RUB', 'UAH', 'TRY']);   // currencies whose litre costs tens of units: their own price setting
const CURRENCY = { EUR: '\u20ac', USD: '$' };      // (the font has no more signs: the others show their code)
/** A trip's cost: the one kept with it, else its fuel at the price now (trips made before the price was set), else null. */
const costOf = (x, price) => (isNum(x.cost) ? x.cost : isNum(x.fuel) && price ? Math.round(x.fuel * price * 100) / 100 : null);
const DRIVE = (n) => n === 8 || n === 10;
const isNum = (x) => typeof x === 'number' && isFinite(x);

/** A total: trips, km, hours, litres and cost of the trips that had them, and (for the consumption) the litres and km of those with a fuel figure over MIN_FUEL_KM. */
const blank = () => ({ n: 0, km: 0, h: 0, fuel: 0, cost: 0, fuel100: 0, kmF: 0 });
/** Adds a trip (or, with whole=true, another total) to a total; sign -1 takes a trip off again. */
function add(a, x, sign, price, whole) {
    if (whole) { ['n', 'km', 'h', 'fuel', 'cost', 'fuel100', 'kmF'].forEach((k) => { a[k] += x[k] || 0; }); return; }
    const h = (x.end - x.start) / 3600000, c = costOf(x, price);
    a.n += sign; a.km += sign * x.km; a.h += sign * h;
    if (isNum(x.fuel)) { a.fuel += sign * x.fuel; if (x.km >= (x.fuelFrom === 'flow' ? 1 : MIN_FUEL_KM)) { a.fuel100 += sign * x.fuel; a.kmF += sign * x.km; } }
    if (isNum(c)) a.cost += sign * c;
    ['n', 'km', 'h', 'fuel', 'cost', 'fuel100', 'kmF'].forEach((k) => { if (Math.abs(a[k]) < 1e-9) a[k] = 0; });
}

class Trips {
    constructor(o) {
        this.log = o.log || { info() {}, warn() {} };
        this.now = o.now || Date.now;
        this.settings = o.settings || { get: () => null };
        // the local time of a moment (a Date read with getUTC*): the car's (localtime.js), else the head unit's own zone
        this.at = o.localTime ? (ms) => o.localTime.at(ms) : (ms) => new Date(ms - new Date(ms).getTimezoneOffset() * 60000);
        this.file = o.dataDir ? path.join(o.dataDir, 'trips.json') : null;
        this.trips = []; this.current = null; this.days = {}; this.all = blank();
        this.odo = null; this.litres = null; this.sawState = false; this.monthFuel = {};
        this.offAt = null; this.idleAt = null; this.lastT = null; this.savedAt = 0;
        this.load();
        if (this.dirty) { this.dirty = false; this.save(); }
    }

    load() {
        if (!this.file) return;
        let d = null;
        try { d = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (e) { d = null; }
        if (!d) return;
        this.trips = Array.isArray(d.trips) ? d.trips.filter((x) => x && isNum(x.start)) : [];
        const bad = this.trips.filter((x) => !plausible(x));
        if (bad.length) {
            this.trips = this.trips.filter(plausible);
            this.log.warn('trips: ' + bad.length + ' trip(s) dropped, a distance no car drives in its time: ' + bad.map((x) => x.km + ' km in ' + Math.round((x.end - x.start) / 60000) + ' min').join(', '));
            this.dirty = true;
        }
        // the totals: kept as such (2.0 of the trip book); a book from before them (up to 1000 trips) is added up once
        if (d.days && typeof d.days === 'object' && d.all && typeof d.all === 'object') {
            Object.keys(d.days).forEach((k) => { if (/^\d+$/.test(k)) this.days[k] = Object.assign(blank(), d.days[k]); });
            this.all = Object.assign(blank(), { since: null }, d.all);
        } else if (this.trips.length) { this.trips.forEach((x) => this.tally(x, 1)); this.dirty = true; }
        if (this.trips.length > KEEP) { this.trips = this.trips.slice(0, KEEP); this.dirty = true; }
        if (d.monthFuel && typeof d.monthFuel === 'object') Object.keys(d.monthFuel).forEach((k) => { if (isNum(d.monthFuel[k])) this.monthFuel[k] = d.monthFuel[k]; });
        if (d.since && isNum(d.since.at)) this.since = d.since;
        if (isNum(d.level)) this.lastLevel = d.level;
        // a trip running when the app last stopped: resumed below if the car is driven again soon, else ended there
        if (d.current && isNum(d.current.start)) this.paused = d.current;
    }
    save() {
        if (!this.file) return;
        try { writeWhole(this.file, JSON.stringify({ v: 1, current: this.current, since: this.since || null, level: isNum(this.lastLevel) ? this.lastLevel : null, monthFuel: this.monthFuel, trips: this.trips.slice(0, KEEP), days: this.days, all: this.all })); this.savedAt = this.now(); } catch (e) { this.log.warn('trips: ' + e.message); }
    }

    /**
     * The car's odometer in km (whole km), as it comes (src: which signal, for the log). Its count is used only where it
     * agrees with the speed's (odoKm()): on a G26 the first reading was 1024 km against a real 35748 (2.9.1).
     */
    odometer(km, src) {
        if (!isNum(km) || km <= 0 || km >= 16777214) return;
        const seen = this.odoSeen || (this.odoSeen = {}), k = src || 'odometer', n = seen[k] || { n: 0, last: null };
        if (n.last !== km && n.n < 8) { n.n++; this.log.info('trips: odometer ' + k + ' ' + km + ' km'); }
        n.last = km; seen[k] = n;
        // one source at a time, SecureMileage first: two signals' readings mixed in one count gave 1024 > 35748 (2.9.1)
        if (this.odoSrc && k !== this.odoSrc) {
            if (k !== ODO_FIRST) return;
            this.log.info('trips: odometer from ' + k + ' (not ' + this.odoSrc + ')');
            const c0 = this.current;
            if (c0) { c0.odo0 = km; c0.kmAtOdo0 = c0.kmSum; }
            if (this.since) { this.since.odo0 = km; this.since.kmAtOdo0 = this.since.kmSum || 0; }
        }
        this.odoSrc = k;
        this.odo = km; this.odoAt = this.now();
        if (this.since && !isNum(this.since.odo0)) { this.since.odo0 = km; this.since.kmAtOdo0 = this.since.kmSum || 0; }
        const c = this.current;
        if (c) { if (!isNum(c.odo0)) { c.odo0 = km; c.kmAtOdo0 = c.kmSum; } c.odo1 = km; }
    }
    /**
     * The fuel in the tank, litres, as it comes. A refuel: the level REFUEL_L or more over the lowest one since the last
     * refuel (also when it climbs a litre at a time, the app running at the pump); the level is then followed up while
     * it rises, so the count starts from the full tank.
     */
    fuel(l) {
        if (!isNum(l) || l < 0 || l > 250) return;
        if (this.litres === null) this.log.info('trips: fuel in the tank ' + l + ' l');
        this.litres = l;
        // since refuelling (the last level known kept across restarts: a refuel while the app wasn't running counts too)
        // (the last level known: what the tank lost while the app wasn't running counts for the month too)
        if (!isNum(this.floor)) this.floor = isNum(this.lastLevel) ? this.lastLevel : l;
        if (this.filling && this.since && l > this.floor) {
            this.since.level = Math.max(this.since.level, l); this.floor = l;            // still filling up: the count from the top
        } else if (l >= this.floor + REFUEL_L) {
            this.log.info('trips: refuelled ' + this.floor + ' > ' + l + ' l: counting since refuelling');
            this.since = { at: this.now(), level: l, kmSum: 0, odo0: isNum(this.odo) ? this.odo : null };
            this.filling = true; this.floor = l;
            this.save();
        } else if (l < this.floor) {
            // the month's fuel: only a new lowest level counts, so the level going down and up again (slosh, a slope) adds nothing
            const k = monthKey(this.at(this.now()));
            this.monthFuel[k] = (this.monthFuel[k] || 0) + (this.floor - l);
            this.floor = l; this.filling = false;
        }
        this.lastLevel = l;
        // this trip's fuel: what the tank lost, before and after a refuel on the way
        const c = this.current;
        if (!c) return;
        if (!isNum(c.fuel0)) { c.fuel0 = l; c.fuelBase = l; c.fuelUsed = 0; c.fuelLow = l; c.fuelLast = l; return; }
        if (c.filling && l > c.fuelLow) { c.fuelBase = Math.max(c.fuelBase, l); c.fuelLow = l; }
        else if (l >= c.fuelLow + REFUEL_L) {
            c.fuelUsed += Math.max(0, c.fuelBase - c.fuelLow); c.refuelled = true; c.filling = true; c.fuelBase = l; c.fuelLow = l;
        } else if (l < c.fuelLow) { c.fuelLow = l; c.filling = false; }
        c.fuelLast = l;
    }

    /** Once a second: the speed (km/h, null: none) and the car's state (1-12, undefined: none). */
    tick(o) {
        const now = this.now(), speed = isNum(o.speed) ? o.speed : null, cond = o.condition;
        if (isNum(cond)) this.sawState = true;
        const ready = this.sawState ? DRIVE(cond) : speed !== null && speed > MOVING_KMH;
        if (ready) {
            this.offAt = null;
            if (!this.current) this.begin(now);
        } else if (this.current && this.sawState && this.offAt === null) this.offAt = now;
        const c = this.current;
        if (!c) return;
        // distance and times from the speed
        if (speed !== null) {
            const dt = this.lastT === null ? 0 : (now - this.lastT) / 1000;
            if (dt > 0 && dt <= MAX_GAP_S) {
                c.kmSum += speed * dt / 3600;
                // the fuel flow added up (as Live Data does): a short trip has its litres too, the tank's level is too coarse for it
                c.tS = (c.tS || 0) + dt;
                if (isNum(o.lph) && o.lph >= 0) { c.lSum = (c.lSum || 0) + o.lph * dt / 3600; c.lS = (c.lS || 0) + dt; }
                if (this.since) this.since.kmSum = (this.since.kmSum || 0) + speed * dt / 3600;
                if (speed > MOVING_KMH) c.movingS += dt;
            }
            if (speed > c.top) c.top = speed;
            this.lastT = now;
            if (!this.sawState) { if (speed > MOVING_KMH) this.idleAt = null; else if (this.idleAt === null) this.idleAt = now; }
        }
        c.end = now;
        if ((this.offAt !== null && now - this.offAt >= END_MS) || (!this.sawState && this.idleAt !== null && now - this.idleAt >= IDLE_MS)) this.finish(this.offAt || this.idleAt);
        else if (now - this.savedAt >= SAVE_MS) this.save();
    }

    begin(now) {
        const last = this.trips[0], p = this.paused;
        this.paused = null;
        // the same trip again: one paused as the app stopped, or the last one, ended a short while ago
        const r = this.lastRaw, back = p && now - p.end <= RESUME_MS ? p : !p && r && now - r.end <= RESUME_MS ? r : null;
        if (p && !back) this.keep(this.closed(p));
        if (back && back === r && this.lastKept && last && last.start === r.start) { this.tally(this.trips.shift(), -1); }   // (its summary: made again at its end)
        this.lastRaw = null;
        this.current = back || { start: now, end: now, kmSum: 0, movingS: 0, top: 0 };
        // the injection counter at the start (flow.js): a trip's counts, for the scaling learned from the tank
        if (!back && this.counter) { const n = this.counter(); if (n) { this.current.cnt0 = n.total; this.current.gap0 = n.gaps; } }
        this.lastT = null; this.idleAt = null;
        // the odometer count from the reading the car gave as it woke (ODO_FRESH_MS), else from the first one in this trip
        // (odometer()): last night's reading, before a km counted after that trip ended, gave a parked start 1.0 km (3.1.1)
        if (isNum(this.odo) && !isNum(this.current.odo0) && now - this.odoAt <= ODO_FRESH_MS) this.current.odo0 = this.odo;
        if (isNum(this.litres) && !isNum(this.current.fuel0)) this.fuel(this.litres);
        this.log.info('trips: ' + (back ? 'the trip goes on' : 'a trip began'));
    }
    /** The trip ended (at `at`): kept with its summary. */
    finish(at) {
        const c = this.current;
        if (!c) return;
        c.end = at || this.now();
        this.current = null; this.offAt = null; this.idleAt = null; this.lastT = null;
        const s = this.closed(c);
        this.lastRaw = c; this.lastKept = s.km >= 0.2;
        if (this.onClosed) { try { this.onClosed(s); } catch (e) { this.log.warn('trips: ' + e.message); } }
        // a few metres in the drive (the car woken and parked again): not kept
        if (this.lastKept) {
            this.keep(s);
            this.log.info('trips: ended, ' + s.km.toFixed(1) + ' km (' + s.kmFrom + ') in ' + Math.round((s.end - s.start) / 60000) + ' min' + (isNum(s.fuel) ? ', ' + s.fuel + ' l' : '')
                + '; speed ' + c.kmSum.toFixed(1) + ' km, odometer ' + (isNum(c.odo0) ? c.odo0 + ' > ' + c.odo1 + ' from ' + (c.kmAtOdo0 || 0).toFixed(1) + ' km in' : 'none'));
        }
        this.save();
    }
    endNow() { if (this.current) this.finish(this.now()); }

    /** The currency sign for costs (setting "currency": EUR, USD, GBP, CHF, PLN...). */
    currency() { const c = this.settings.get('currency'); return CURRENCY[c] || c || '\u20ac'; }
    /** The fuel price a litre now (setting "fuelPrice", currency units), 0 when none is set. */
    price() {
        // the price set in the Fuel price sheet (price.js; 0: none shown), else the older stepped settings
        const x = this.settings.get('fuelPriceExact');
        if (isNum(x) && x >= 0) return x;
        const p = this.settings.get(BIG.has(this.settings.get('currency')) ? 'fuelPriceBig' : 'fuelPrice');
        return isNum(p) && p > 0 ? p : 0;
    }

    /** A trip's summary: km (the odometer's where it agrees with the speed's, else the speed's), fuel used, consumption. */
    closed(c) {
        const odo = odoKm(c.odo0, c.odo1, c.kmAtOdo0, c.kmSum);
        const km = odo !== null ? odo : Math.round(c.kmSum * 10) / 10;
        // the litres: the fuel flow added up where it was known for most of the trip, else the tank's level (from MIN_FUEL_KM on)
        const byFlow = isNum(c.lSum) && c.tS >= 10 && c.lS >= 0.8 * c.tS;
        const tank = isNum(c.fuel0) ? c.fuelUsed + Math.max(0, c.fuelBase - c.fuelLast) : null;
        const fuel = byFlow ? Math.round(c.lSum * 100) / 100 : tank;
        const price = this.price();
        let cnt = null;
        if (isNum(c.cnt0) && this.counter) { const n = this.counter(); if (n && n.gaps === c.gap0 && n.total >= c.cnt0) cnt = n.total - c.cnt0; }
        return { start: c.start, end: c.end, km, kmFrom: odo !== null ? 'odometer' : 'speed', movingS: Math.round(c.movingS), top: Math.round(c.top),
            fuel, fuelTank: tank, fuelFrom: byFlow ? 'flow' : null, per100: isNum(fuel) && km >= (byFlow ? 1 : MIN_FUEL_KM) ? Math.round(fuel / km * 1000) / 10 : null, refuelled: !!c.refuelled,
            price: price || null, cost: isNum(fuel) && price ? Math.round(fuel * price * 100) / 100 : null, cnt };
    }
    /** A finished trip into the list (newest first, KEEP of them) and into the totals. */
    keep(s) {
        this.trips.unshift(s);
        if (this.trips.length > KEEP) this.trips.length = KEEP;
        this.tally(s, 1);
    }
    /** The local day number of a moment (days since 1970 by the car's clock). */
    dayOf(ms) { return Math.floor(this.at(ms).getTime() / 86400000); }
    /** A trip added to (sign 1) or taken from (-1) the totals; the days older than DAYS are dropped. */
    tally(x, sign) {
        if (!x) return;
        const k = this.dayOf(x.start);
        add(this.days[k] || (this.days[k] = blank()), x, sign, this.price());
        add(this.all, x, sign, this.price());
        if (sign > 0 && (!this.all.since || x.start < this.all.since)) this.all.since = x.start;
        const old = this.dayOf(this.now()) - (DAYS - 1);
        Object.keys(this.days).forEach((d) => { if (Number(d) < old) delete this.days[d]; });
    }
    /**
     * A total { n, km, fuel, per100, cost, since }: kind 'today', 'week' (7 days), 'month' (30 days) or 'all', the trip going on
     * included. fuel and cost only count the trips that had them; per100 is from the trips with a fuel figure (km at least MIN_FUEL_KM).
     */
    totals(kind) {
        const out = blank(), n = { today: 1, week: 7, month: 30 }[kind], from = n ? this.dayOf(this.now()) - (n - 1) : null;
        const price = this.price();
        if (kind === 'all') add(out, this.all, 1, price, true);
        else Object.keys(this.days).forEach((d) => { if (Number(d) >= from) add(out, this.days[d], 1, price, true); });
        const c = this.current;
        if (c && (kind === 'all' || this.dayOf(c.start) >= from)) { const x = this.closed(c); if (x.km >= 0.2) add(out, x, 1, price); }
        return { n: out.n, km: out.km, fuel: out.fuel, cost: out.cost || null, since: kind === 'all' ? this.all.since || null : null,
            per100: out.kmF >= 1 ? Math.round(out.fuel100 / out.kmF * 1000) / 10 : null };
    }
    /** Since the last refuel seen: { at, km, kmFrom, fuel, per100 }, or null (none seen yet). */
    sinceRefuel() {
        const r = this.since;
        if (!r) return null;
        const odo = odoKm(r.odo0, this.odo, r.kmAtOdo0, r.kmSum || 0);
        const km = odo !== null ? odo : Math.round((r.kmSum || 0) * 10) / 10;
        const fuel = isNum(this.lastLevel) ? Math.max(0, r.level - this.lastLevel) : null;
        const price = this.price();
        return { at: r.at, km, kmFrom: odo !== null ? 'odometer' : 'speed', fuel, per100: isNum(fuel) && km >= MIN_FUEL_KM ? Math.round(fuel / km * 1000) / 10 : null,
            cost: isNum(fuel) && price ? Math.round(fuel * price * 100) / 100 : null };
    }
    /** Today's trips: { km, fuel, cost } (cost null: no fuel figure or no price). */
    today() { const a = this.totals('today'); return { km: a.km, fuel: a.fuel, cost: a.cost }; }
    /** The running trip's summary, or the last one's. */
    shown() { return this.current ? Object.assign(this.closed(this.current), { live: true }) : this.trips[0] || null; }

    /** This month and the one before (as far as the last DAYS days go): { key 'YYYY-MM', trips, km, hours, fuel (litres: monthFuel, else the trips'), cost }, newest first. */
    months() {
        const m = {}, price = this.price();
        const put = (date, a) => {
            const k = monthKey(date), r = m[k] || (m[k] = { key: k, trips: 0, km: 0, hours: 0, fuel: 0 });
            r.trips += a.n; r.km += a.km; r.hours += a.h || 0; r.fuel += a.fuel || 0;
        };
        Object.keys(this.days).forEach((d) => put(new Date(Number(d) * 86400000 + 43200000), this.days[d]));
        if (this.current) { const x = this.closed(this.current); if (x.km >= 0.2) put(this.at(x.start), { n: 1, km: x.km, h: (x.end - x.start) / 3600000, fuel: isNum(x.fuel) ? x.fuel : 0 }); }
        Object.keys(m).forEach((k) => { if (isNum(this.monthFuel[k])) m[k].fuel = this.monthFuel[k]; });
        return Object.keys(m).sort().reverse().map((k) => Object.assign(m[k], { cost: m[k].fuel && price ? Math.round(m[k].fuel * price * 100) / 100 : null }));
    }

    /* ---------- the tab ---------- */
    draw(cv, t) {
        const mi = this.settings.get('speedUnit') === 'mph', D = (km) => (mi ? km * 0.621371 : km), dU = mi ? 'mi' : 'km', vU = mi ? 'mph' : 'km/h';
        const s = this.shown(), ex = cv.extra || 0, cur = this.currency();
        // left: the trip running (or the last one), big
        G.panel(cv, t, 24, 44, 620, 468 + ex, s && s.live ? 'This trip' : 'Last trip');
        if (!s) {
            cv.text('No trip yet', 334, 230, 30, t.dim, { align: 'center', font: 'bold' });
            cv.text('A trip begins when the car is ready to drive.', 334, 270, 18, t.dim, { align: 'center' });
        } else {
            const mins = Math.max(0, (s.end - s.start) / 60000), avg = mins > 0 ? s.km / (mins / 60) : null;
            cv.text(when(this.at(s.start)) + (s.live ? '' : '  -  ' + clock(this.at(s.end))), 624, 82, 20, t.dim, { align: 'right', font: 'bold' });      // (the title's row)
            big(cv, t, 44, 190, G.fmt(D(s.km), 1), dU, 96);
            cv.text(s.kmFrom === 'odometer' ? 'from the odometer' : 'from the speed', 44, 222, 16, t.dim);
            const rows = [['Time', dur(mins)], ['Average speed', isNum(avg) ? G.fmt(D(avg), 0) + ' ' + vU : '--'], ['Top speed', s.top ? G.fmt(D(s.top), 0) + ' ' + vU : '--'],
                ['Fuel used', !isNum(s.fuel) ? 'not given by the car' : s.km >= MIN_FUEL_KM || s.fuelFrom === 'flow' ? litres(s.fuel) + (s.refuelled ? ' (refuelled)' : '') : 'from ' + MIN_FUEL_KM + ' km'],
                ['Consumption', isNum(s.per100) ? (mi ? G.fmt(235.215 / s.per100, 1) + ' mpg' : G.fmt(s.per100, 1) + ' l/100 km') : isNum(s.fuel) && s.fuelFrom !== 'flow' ? 'from ' + MIN_FUEL_KM + ' km' : '--'],
                ['Cost', money(costOf(s, this.price()), cur)]];
            rows.forEach(([k, v], i) => {
                const y = 276 + i * 38 + i * ex / 7;
                cv.fillRect(44, y - 30, 580, 1, withAlpha(t.tick, 0.5));
                cv.text(k, 44, y, 22, t.dim, { font: 'bold' });
                cv.text(v, 624, y, 26, v === '--' || /^not |^from /.test(v) ? t.dim : t.text, { align: 'right', font: 'bold' });
            });
        }
        // right top: the last KEEP trips
        const listH = 62 + KEEP * 30 + 18 + ex / 2;
        G.panel(cv, t, 656, 44, 920, listH, 'Trips');
        const list = this.trips.slice(0, Math.floor((listH - 62) / 30));
        if (!list.length) cv.text('Ended trips show here', 676, 130, 20, t.dim);
        list.forEach((x, i) => {
            const y = 112 + i * 30, mins = (x.end - x.start) / 60000;
            cv.text(when(this.at(x.start)), 676, y, 20, t.text);
            cv.text(G.fmt(D(x.km), 1) + ' ' + dU, 1040, y, 22, t.text, { align: 'right', font: 'bold' });
            cv.text(dur(mins), 1200, y, 20, t.dim, { align: 'right' });
            cv.text(isNum(x.per100) ? (mi ? G.fmt(235.215 / x.per100, 1) + ' mpg' : G.fmt(x.per100, 1) + ' l/100') : '', 1340, y, 20, t.dim, { align: 'right' });
            cv.text(money(costOf(x, this.price()), cur), 1450, y, 20, t.text, { align: 'right', font: 'bold' });
            cv.text('top ' + G.fmt(D(x.top), 0), 1556, y, 20, t.dim, { align: 'right' });
        });
        // right bottom: the totals (today, 7 and 30 days, all recorded) and since refuelling
        const my = 44 + listH + 12, mh = 468 + ex - listH - 12;
        G.panel(cv, t, 656, my, 920, mh, 'Totals');
        const cols = [1010, 1170, 1300, 1430, 1556];
        ['Trips', 'Distance', 'Fuel', mi ? 'mpg' : 'l/100 km', 'Cost'].forEach((h, i) => cv.text(h, cols[i], my + 36, 16, t.dim, { align: 'right', font: 'bold' }));
        const per = (v) => (isNum(v) ? (mi ? G.fmt(235.215 / v, 1) : G.fmt(v, 1)) : '--');
        const r = this.sinceRefuel();
        const rows = [['Today', this.totals('today')], ['Last 7 days', this.totals('week')], ['Last 30 days', this.totals('month')], ['All recorded', this.totals('all')],
            ['Since refuelling', r ? { n: null, km: r.km, fuel: r.fuel, per100: r.per100, cost: r.cost } : null]];
        const rh = Math.min(34, Math.floor((mh - 56) / rows.length));
        rows.forEach(([name, a], i) => {
            const y = my + 68 + i * rh, on = a && (a.n === null || a.n > 0);
            cv.text(name, 676, y, 20, t.dim, { font: 'bold' });
            if (!a) { cv.text('Counts from the next refuel', cols[4], y, 18, t.dim, { align: 'right' }); return; }
            const v = on ? [a.n === null ? '' : String(a.n), G.fmt(D(a.km), a.km < 100 ? 1 : 0) + ' ' + dU, a.fuel ? G.fmt(a.fuel, a.fuel < 100 ? 1 : 0) + ' l' : '--', per(a.per100), money(a.cost, cur)]
                : ['0', '--', '--', '--', '--'];
            v.forEach((x, k) => cv.text(x, cols[k], y, 20, on && x !== '--' ? t.text : t.dim, { align: 'right', font: k === 4 ? 'bold' : undefined }));
        });
    }
}

/** A panel's row of labelled values, 145 px apart. */
function cells(cv, t, x, y, items, on) {
    // (four cells with the cost: a narrower step and smaller type; three as before)
    const step = items.length > 3 ? 104 : 145, small = items.length > 3;
    items.forEach(([k, v], i) => {
        cv.text(k, x + i * step, y + 76, small ? 15 : 18, t.dim, { font: 'bold' });
        cv.text(v, x + i * step, y + 112, small || v.length > 10 ? 24 : 30, on && !/^--$|^from /.test(v) ? t.text : t.dim, { font: 'num' });
    });
}
/** A cost as "5.52 €" (the currency as the setting says), "--" without one. */
function money(x, cur) { return isNum(x) ? G.fmt(x, 2) + ' ' + (cur || '€') : '--'; }
/**
 * The distance by the odometer (odo0 first read when the speed had counted kmAt0 of it), or null where it doesn't agree
 * with the speed's within ODO_AGREE (at least 2 km) - a reading the car got wrong - or has counted no whole km yet, or
 * where the speed has counted less than ODO_MIN_KM (a whole km of the odometer against a car that hardly moved).
 */
const ODO_AGREE = 0.2, ODO_FIRST = 'SecureMileage', ODO_MIN_KM = 0.5, ODO_FRESH_MS = 2 * 60000;
function odoKm(odo0, odo1, kmAt0, kmSum) {
    if (!isNum(odo0) || !isNum(odo1) || odo1 - odo0 < 1 || !(kmSum >= ODO_MIN_KM)) return null;
    const part = odo1 - odo0, speedPart = kmSum - (kmAt0 || 0);
    if (Math.abs(part - speedPart) > Math.max(2, speedPart * ODO_AGREE)) return null;
    return Math.round((part + (kmAt0 || 0)) * 10) / 10;
}
function big(cv, t, x, y, text, unit, size) {
    const w = cv.text(text, x, y, size, t.text, { font: 'num' });
    cv.text(' ' + unit, x + w, y, 30, t.dim);
}
const two = (n) => String(n).padStart(2, '0');
/** A kept trip a car could have driven: at most its top speed (and PLAUSIBLE_KMH on average) over its time, plus 2 km. */
const PLAUSIBLE_KMH = 300;
function plausible(x) {
    if (!isNum(x.km) || !isNum(x.end)) return false;
    const h = Math.max(0, x.end - x.start) / 3600000;
    return x.km <= Math.min(PLAUSIBLE_KMH, Math.max(isNum(x.top) ? x.top : 0, 30)) * h + 2;
}
// (d: a Date whose getUTC* parts are the local time: Trips#at())
function monthKey(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }
function clock(d) { return two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()); }
function when(d) { return d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + '  ' + clock(d); }
// (the tank's level comes in whole litres: under one is "<1 l", not 0)
function litres(l) { return l < 1 ? '<1 l' : G.fmt(l, 0) + ' l'; }
function dur(mins) { const m = Math.round(mins); return m >= 60 ? Math.floor(m / 60) + ' h ' + two(m % 60) + ' min' : m + ' min'; }

module.exports = { Trips, costOf, money, END_MS, RESUME_MS, IDLE_MS, MIN_FUEL_KM, REFUEL_L };
