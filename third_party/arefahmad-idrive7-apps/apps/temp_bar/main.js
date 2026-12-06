'use strict';
/**
 * Temp Bar 1.0.0: engine oil, coolant, gearbox and cabin temperatures (and, if chosen, intake air, high-voltage battery,
 * outside temperature and live fuel flow) on the instrument cluster, in the bottom strip's blank space or as an island
 * at the top. Built on ETA Bar by aref (MIT): the strip, its placement, the island and the stepping aside for BMW's
 * pop-ups and other apps' cluster themes are his; what it shows and where it reads it from are new.
 *
 * Reads only: car signals (oil / coolant, gearbox oil, cabin, outside, high-voltage battery) and two read-only UDS
 * requests to the engine control unit (intake air, fuel flow). Nothing is written to the car.
 * Node 8 only (the car's version). Nothing may throw out of a callback: every callback goes through guard().
 */
const mgu = require('./kit/mgu');
const { Strip } = require('./strip');
const LOOK = require('./look');
const T = require('./temps');
const { setImage } = require('./kit/record');
const Car = require('./kit/car');
const { Diag, replyTo } = require('./kit/diag');
const { getLanguage } = require('./kit/i18n');

const VERSION = (() => { try { return require('./kit/app-spec.json').version; } catch (e) { return 'dev'; } })();
const W = 1600, H = 520;
const FRESH_UDS_MS = 12000;            // a UDS reading older than this is dropped (the engine control unit stopped answering)
const DME = 0x12;
const DID_IAT = [0xF4, 0x0F], DID_FUEL = [0x56, 0x56];

mgu.run({
    async start(ctx) {
        const { ui, log } = ctx;
        const guard = (name, fn) => function () {
            try { return fn.apply(this, arguments); } catch (e) { log.error('error in ' + name + ': ' + (e && e.stack || e)); return undefined; }
        };
        try {
            const note = (line) => { try { log.info(line); } catch (e) { /* no log */ } };
            note('start ' + VERSION);
            const g = (k, d) => { const v = ctx.settings.get(k); return v === undefined || v === null ? d : v; };

            // ---- the readings -------------------------------------------------------------------------------
            const live = {};                                      // key -> { v, at }
            const put = (k, v, ok) => { if (v === null || v === undefined || !isFinite(v) || ok === false) delete live[k]; else live[k] = { v: v, at: Date.now() }; };
            const car = new Car(ctx, ['temps', 'drivemode'], { demo: false });
            const watch = (iface, handlers) => ctx.signals.watch(iface, '1', handlers, log, { pollMs: 15000 })
                .then((sub) => note('subscribed ' + iface.split('.').pop() + ': ' + (sub.available ? 'available' : 'not available')), (e) => note('subscribe ' + iface + ' failed: ' + e.message));
            const num = (x) => (typeof x === 'number' && isFinite(x) ? x : null);
            watch('de.bmw.infrastructure.analytics.BasicDataSet', {
                basicDataSet: guard('gearbox', (v) => { const x = num(v && v.valueTemperatureTransmissionOil); put('gearbox', x, x !== null && x > -40 && x < 180); }),
            });
            watch('de.bmw.infotainment.climate.Climate2', {
                // IHKA: raw 0..250 = raw * 0.1 + 6 deg C; 251 and up = invalid
                statusTemperatureInside: guard('cabin', (v) => { const r = num(v && typeof v === 'object' ? v.temperatureInside : v); put('cabin', r === null ? null : Math.round((r * 0.1 + 6) * 10) / 10, r !== null && r >= 0 && r < 251); }),
            });
            watch('de.bmw.infrastructure.EnvironmentalInformation', {
                ExteriorTemperature: guard('outside', (v) => { const r = num(v && v.temperatureExterior); put('outside', r === null ? null : r * 0.5 - 40, r !== null && r !== 255); }),
            });
            watch('de.bmw.infotainment.drivingexcitement.Efficiencytainment2', {
                statusBatteryTemperature: guard('hv', (v) => {
                    let r = v && v.actualValueTemperatureHighVoltageStorage;
                    if (r === undefined && v && Array.isArray(v.list) && v.list[0]) r = v.list[0].actualValueTemperatureHighVoltageStorage;
                    else if (Array.isArray(r) && r[0]) r = r[0].actualValueTemperatureHighVoltageStorage;
                    r = num(r);
                    const c = r === null ? null : r - 50;
                    put('hv', c, c !== null && c > -40 && c < 85);
                }),
            });

            // intake air (DID F40F: 1 byte, raw - 40 deg C) and fuel flow (DID 5656: 2 bytes x 0.00119209 ml/s = x 0.004291 L/h),
            // read from the engine control unit one request at a time; only while the value is chosen. The answer comes about a
            // second after the request, so fuel flow follows the pedal with that delay.
            const diag = new Diag(ctx.signals, log); diag.quiet = true; diag.busyLog = false;
            diag.init().then(() => note('diagnostic link ' + (diag.available ? 'ready' : 'not ready' + (diag.error ? ' (' + diag.error + ')' : ''))), () => { /* shown as no value */ });
            const read = async (did) => {
                try {
                    const r = await diag.physical(DME, 0x22, did, 1500, replyTo(0x22, did), { retryBaseMs: 20, maxRetries: 3 });
                    return r && r[0] === 0x62 && r.length >= 4 ? r.slice(3) : null;
                } catch (e) { return null; }
            };
            const misses = { intake: 0, fuel: 0 }, next = { intake: 0, fuel: 0 };
            const poll = async (key, did, every, decode) => {
                const now = Date.now();
                if (!g('show_' + key, false) || !strip.cfg.on || now < next[key]) return;
                next[key] = now + every;
                const b = await read(did);
                const v = b ? decode(b) : null;
                if (v === null) {
                    if (++misses[key] >= 3) { delete live[key]; next[key] = Date.now() + 30000; }       // not answering: ask again in 30 s
                } else { misses[key] = 0; put(key, v); }
            };
            let polling = false;
            setInterval(guard('uds', () => {
                if (polling) return;
                polling = true;
                (async () => {
                    await poll('fuel', DID_FUEL, 1000, (b) => (b.length >= 2 ? ((b[0] << 8) | b[1]) * 0.004291 : null));
                    await poll('intake', DID_IAT, 5000, (b) => (b.length >= 1 ? b[0] - 40 : null));
                })().then(() => { polling = false; }, () => { polling = false; });
            }), 500);

            const trend = new T.CabinTrend();
            const readings = () => {
                const now = Date.now(), c = car.data(), r = {};
                put('oil', num(c.oil)); put('coolant', num(c.coolant));
                Object.keys(live).forEach((k) => {
                    if ((k === 'intake' || k === 'fuel') && now - live[k].at > FRESH_UDS_MS) { delete live[k]; return; }
                    r[k] = live[k].v;
                });
                r.cabinTrend = trend.feed(r.cabin === undefined ? null : r.cabin, now);
                return T.KEYS.some((k) => r[k] !== undefined) ? r : null;
            };

            // ---- the strip ----------------------------------------------------------------------------------
            const strip = new Strip(ctx, note);
            strip.start();
            const lang = () => (getLanguage() === 'ru' ? 'ru' : 'en');
            const style = () => {
                const show = {}, order = [];
                T.KEYS.forEach((k) => { show[k] = !!g('show_' + k, T.DEFAULT_SHOW[k]); });
                for (let i = 1; i <= T.KEYS.length; i++) order.push(g('pos' + i, T.KEYS[i - 1]));
                return { preset: g('preset', 'bottom'), every: String(g('island_every', 'stay')), look: LOOK.lookOf(g('look', LOOK.DEFAULT_STYLE.look)),
                    layout: g('layout', 'row'), unit: g('unit', 'c') === 'f' ? 'f' : 'c', cold: g('cold', 'blue'), lang: lang(), show: show, order: T.orderOf(order) };
            };
            strip.setStyle(style());
            const font = () => strip.setFont(g('font', 'apple') === 'bmw' ? 'bmw' : 'apple');
            font();
            ctx.settings.onChange(guard('settings', () => { font(); strip.setStyle(style()); }));
            // a BMW Check Control message: the bar steps aside for 8 s
            let ccSeen = false;
            ctx.signals.watch('de.bmw.infotainment.KombiInterface_2', '1', {
                newCCMessage: guard('cc', () => { if (!ccSeen) { ccSeen = true; return; } strip.hideFor(8000); note('BMW message: Temp Bar hidden 8 s'); }),
            }, log).then(() => {}, () => {});
            const tick = guard('strip', () => {
                if (lang() !== strip.style.lang) strip.setStyle(style());          // the car's language changed
                const r = readings();
                if (!r && strip.idle && strip.idle()) return;
                strip.update(r);
            });
            setInterval(tick, 1000);
            strip.onYield = () => tick();
            setInterval(guard('mode', () => { const m = car.data().driveMode; if (m !== strip.mode) strip.modeChanged(m); }), 200);

            let msg = null;
            const say = (text) => { msg = { text: text, until: Date.now() + 6000 }; };
            const placed = () => say('Moved. Showing a preview on the cluster for 30 seconds.');
            const toggleLabel = () => { try { ui.text('BTN_TOGGLE', strip.cfg.on ? 'Turn Temp Bar off' : 'Turn Temp Bar on'); } catch (e) { /* */ } };
            toggleLabel();
            ui.onClick('BTN_TOGGLE', guard('toggle', () => { strip.toggle(); toggleLabel(); say(strip.cfg.on ? 'The temperatures show on the cluster.' : 'Temp Bar is off. Press Turn Temp Bar on to bring it back.'); }));
            ui.onClick('BTN_PREVIEW', guard('preview', () => { strip.preview(); say('Showing a preview on the cluster for 30 seconds.'); }));
            ui.onClick('BTN_UP', guard('up', () => { strip.move(0, -1); placed(); }));
            ui.onClick('BTN_DOWN', guard('down', () => { strip.move(0, 1); placed(); }));
            ui.onClick('BTN_LEFT', guard('left', () => { strip.move(-1, 0); placed(); }));
            ui.onClick('BTN_RIGHT', guard('right', () => { strip.move(1, 0); placed(); }));
            ui.onClick('BTN_BIGGER', guard('bigger', () => { strip.size(1); placed(); }));
            ui.onClick('BTN_SMALLER', guard('smaller', () => { strip.size(-1); placed(); }));
            ui.onClick('BTN_RESET', guard('reset place', () => { strip.reset(); placed(); }));

            // ---- the screen: Apple-dark look on pure black, so it meets the HMI's own black with no seam ------
            const fit = (cv, s, size, w, opt) => {
                s = String(s || '');
                if (cv.textWidth(s, size, opt) <= w) return s;
                while (s.length > 1 && cv.textWidth(s + '...', size, opt) > w) s = s.slice(0, -1);
                return s + '...';
            };
            const C = { bg: '#000000', card: '#1c1c1e', card2: '#2c2c2e', edge: '#38383a', text: '#ffffff', dim: '#98989f', dim2: '#636366',
                green: '#30d158', orange: '#ff9f0a', blue: '#0a84ff' };
            const IMG = 7101;
            let imgShown = null, sampleImg = null, sampleKey = null;
            const sample = () => { if (sampleKey !== strip.styleKey) { sampleKey = strip.styleKey; sampleImg = strip.sampleImage(); } return sampleImg; };
            // Inter has no Cyrillic: with the Russian language every text of the screen uses the 'cyrillic' atlas (Latin, digits and ° too)
            const ru = () => lang() === 'ru';
            const B = { font: strip.fonts.bold, literal: false }, M = { font: strip.fonts.med, literal: false };
            const fontSet = () => { B.font = ru() ? 'cyrillic' : strip.fonts.bold; M.font = ru() ? 'cyrillic' : strip.fonts.med; };
            const stateLine = () => {
                const s = strip.state;
                if (!strip.cr) return { c: C.orange, t: 'Install the Cluster renderer tool from the Store', d: s.client };
                if (!strip.ready) return { c: C.orange, t: 'Connecting to the cluster', d: s.client };
                if (!strip.cfg.on) return { c: C.dim2, t: 'Off', d: 'Turn it on with On / Off' };
                if (strip.showing()) return { c: C.green, t: Date.now() < strip.previewUntil && !readings() ? 'Preview on the cluster' : 'On the cluster now', d: strip.style.preset === 'island' ? 'Island at the top' : 'Bottom strip' };
                if (strip.style.preset === 'island' && strip.map.state !== 'shown') return { c: C.orange, t: 'The island waits for the cluster map', d: 'It sits on Waze on cluster\'s map: turn that on (or switch to Bottom strip)' };
                return { c: C.blue, t: 'Ready', d: 'Choose the values and their order in Settings.' };
            };
            const NAMES = T.LABELS;
            const drawMain = (cv, now) => {
                fontSet();
                const st = stateLine();
                cv.circle(52, 68, 8, st.c);
                cv.text(fit(cv, st.t, 30, W - 140, B), 72, 79, 30, C.text, B);
                if (st.d) cv.text(fit(cv, st.d, 20, W - 140, M), 72, 108, 20, C.dim, M);
                // what the strip shows, on a strip of black glass
                const px = 40, py = 128, pw = W - 80, ph = 176;
                cv.card(px, py, pw, ph, 22, [[0, '#0b0b0d'], [1, '#050506']]);
                cv.strokeRoundRect(px, py, pw, ph, 22, 1.5, C.edge);
                const top = strip.style.preset === 'island';
                if (top) cv.roundRect(W / 2 - 70, py - 10, 140, 28, 14, '#1c1c1e');
                else {
                    cv.text('8:54', px + 120, py + ph / 2 + 11, 30, C.dim2, { font: M.font, literal: true });
                    cv.text('COMFORT', px + pw - 120, py + ph / 2 + 11, 26, C.dim2, { font: M.font, literal: true, align: 'right' });
                }
                const r = readings(), liveNow = !!r || now < strip.previewUntil;
                const im = liveNow && strip.image ? strip.image : sample();
                if (im && im !== imgShown) { setImage(IMG, im.w, im.h, im.data); imgShown = im; }
                if (im) cv.image(IMG, (W - im.w) / 2, top ? py + 22 - (im.h - 76) / 2 : py + (ph - im.h) / 2, im.w, im.h);
                cv.text(r ? 'Live' : liveNow ? 'Preview' : 'Sample', px + 22, py + 34, 18, C.dim, M);
                // every value, with its reading now (shown ones in white)
                const L = lang(), tw = (W - 80 - 3 * 16) / 4, th = 70, shown = strip.style.show || {};
                T.KEYS.forEach((k, i) => {
                    const x = 40 + (i % 4) * (tw + 16), y = 322 + Math.floor(i / 4) * (th + 14);
                    cv.roundRect(x, y, tw, th, 18, C.card);
                    const on = !!shown[k], x0 = r && r[k] !== undefined ? r[k] : null;
                    const txt = x0 === null ? '--' : (k === 'fuel' ? x0.toFixed(1) + ' ' + (L === 'ru' ? 'л/ч' : 'L/h') : Math.round(strip.style.unit === 'f' ? x0 * 9 / 5 + 32 : x0) + (strip.style.unit === 'f' ? ' °F' : ' °C'));
                    cv.text(NAMES[L][k], x + 22, y + 30, 18, on ? C.dim : C.dim2, { font: M.font, literal: true });
                    cv.text(txt, x + 22, y + 60, 30, on ? C.text : C.dim2, { font: B.font, literal: true });
                });
                cv.text(fit(cv, 'Change the values, their order and the look in Settings. Move it with Up, Down, Left and Right.', 18, W - 80, M), 40, 496, 18, C.dim2, M);
                if (msg && now < msg.until) {
                    const w = Math.min(W - 80, cv.textWidth(msg.text, 20, M) + 48);
                    cv.roundRect((W - w) / 2, 452, w, 44, 22, C.card2);
                    cv.text(msg.text, W / 2, 481, 20, C.text, Object.assign({ align: 'center' }, M));
                }
            };
            ctx.loop('MAIN', 2, guard('draw', async () => {
                const cv = ctx.canvas(W, H).clear(C.bg);
                drawMain(cv, Date.now());
                await ui.image('MAIN_GFX', cv);
            }));
            log.info('started ' + VERSION);
        } catch (e) {
            log.error('start: ' + (e && e.stack || e));
        }
    },
});
