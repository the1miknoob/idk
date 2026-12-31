// World Watch: the math of the globe. No page needed, so it's tested in Node: sun and moon, distances, sizes, times, dice.
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, EARTH = 6371, G = {};   // the earth's middle radius in km
  G.wrap = lon => ((lon + 180) % 360 + 360) % 360 - 180;
  G.vec = (lat, lon) => { const c = Math.cos(lat * RAD); return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)]; };   // a place as an arrow from the middle of the earth
  G.ll = v => [Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD, Math.atan2(v[1], v[0]) / RAD];
  const dot = G.dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  G.frame = (lat, lon) => { const a = lat * RAD, o = lon * RAD; return { e: [-Math.sin(o), Math.cos(o), 0], n: [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)], c: G.vec(lat, lon) }; };   // east, north and up at a place

  // Distances along the ground
  G.angle = (a, b) => { const p = G.vec(a[0], a[1]), q = G.vec(b[0], b[1]), x = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; return Math.atan2(Math.hypot(...x), dot(p, q)); };
  G.dist = (a, b) => EARTH * G.angle(a, b);
  G.along = (a, b, t) => {   // the place after the part t (0 to 1) of the shortest way from a to b
    const w = G.angle(a, b); if (w < 1e-9) return [a[0], a[1]];
    const p = G.vec(a[0], a[1]), q = G.vec(b[0], b[1]), s = Math.sin(w), k = s < 1e-6 ? 1 - t : Math.sin((1 - t) * w) / s, m = s < 1e-6 ? t : Math.sin(t * w) / s;
    return G.ll([p[0] * k + q[0] * m, p[1] * k + q[1] * m, p[2] * k + q[2] * m]);
  };
  G.bearing = (a, b) => { const o = (b[1] - a[1]) * RAD, p = a[0] * RAD, q = b[0] * RAD; return (Math.atan2(Math.sin(o) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(o)) / RAD + 360) % 360; };
  G.wind = deg => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(deg / 45) % 8];

  // How big is a shape? ring = [[lon, lat], …]; the answer is in km²
  G.area = ring => { let s = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; s += G.wrap(q[0] - p[0]) * RAD * (2 + Math.sin(p[1] * RAD) + Math.sin(q[1] * RAD)); } return Math.abs(s / 2) * EARTH * EARTH; };
  G.inside = (ring, lat, lon) => {   // is the place inside of the ring? (works across the 180° line too)
    let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const x1 = G.wrap(ring[j][0] - lon), x2 = x1 + G.wrap(ring[i][0] - ring[j][0]), y1 = ring[j][1], y2 = ring[i][1]; if ((y1 > lat) !== (y2 > lat) && x1 + (lat - y1) / (y2 - y1) * (x2 - x1) > 0) c = !c; }
    return c;
  };
  G.move = (v, from, to) => { const a = dot(v, from.e), b = dot(v, from.n), c = dot(v, from.c); return [0, 1, 2].map(i => a * to.e[i] + b * to.n[i] + c * to.c[i]); };   // carry a point of a country to another place without changing sizes

  // The sun: where does it stand straight overhead?
  G.sun = date => {
    const d = +date / 864e5 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360, L = (q + 1.915 * Math.sin(g * RAD) + 0.020 * Math.sin(2 * g * RAD)) % 360, e = 23.439 - 0.00000036 * d;
    const ra = Math.atan2(Math.cos(e * RAD) * Math.sin(L * RAD), Math.cos(L * RAD)) / RAD, dec = Math.asin(Math.sin(e * RAD) * Math.sin(L * RAD)) / RAD, gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24;
    return [dec, G.wrap(ra - gmst * 15)];
  };
  G.sunHeight = (ll, date) => 90 - G.angle(ll, G.sun(date)) / RAD;   // degrees above the horizon
  const UP = -0.833;   // the sun counts as risen when its upper edge shows
  G.daylight = (lat, date) => {   // hours of daylight on that day
    const dec = G.sun(date)[0], c = (Math.sin(UP * RAD) - Math.sin(lat * RAD) * Math.sin(dec * RAD)) / (Math.cos(lat * RAD) * Math.cos(dec * RAD));
    return c >= 1 ? 0 : c <= -1 ? 24 : 2 * Math.acos(c) / RAD / 15;
  };
  G.sunTimes = (ll, date) => {   // { rise, set } in ms for the day around `date`, or { always: 'day' | 'night' }
    const len = G.daylight(ll[0], date); if (len === 0 || len === 24) return { always: len ? 'day' : 'night', len };
    let noon = +date; for (let i = 0; i < 3; i++) noon += G.wrap(G.sun(noon)[1] - ll[1]) / 15 * 36e5;
    const edge = s => { let t = noon + s * len * 18e5; for (let i = 0; i < 4; i++) t = noon + s * G.daylight(ll[0], t) * 18e5; return t; };
    return { rise: edge(-1), set: edge(1), noon, len };
  };
  // The moon: how far through its month is it? (0 new, 0.5 full). From a new moon we know, good to about half a day.
  const MONTH = 29.530588853;
  G.moon = date => (((+date - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 % MONTH) + MONTH) % MONTH / MONTH;
  G.moonName = p => ['New moon', 'Thin crescent, growing', 'Half moon, growing', 'Almost full', 'Full moon', 'Just past full', 'Half moon, shrinking', 'Thin crescent, shrinking'][Math.round(p * 8) % 8];

  // Clocks: how many minutes is a time zone ahead of UTC?
  const fmts = {};
  G.offset = (tz, date) => {
    const f = fmts[tz] = fmts[tz] || new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const p = {}; f.formatToParts(new Date(date)).forEach(x => p[x.type] = +x.value);
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(+date / 1000) * 1000) / 6e4);
  };
  G.zoneAt = lon => 'Etc/GMT' + (h => h > 0 ? '-' + h : h < 0 ? '+' + -h : '')(Math.round(lon / 15));   // on the open sea: the nautical zone

  // Dice that fall the same way for the same number, so a day or a link gives everybody the same questions
  G.dice = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  G.day = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);   // the number of the visitor's own day
  G.pick = (list, r) => list[Math.floor(r() * list.length)];
  G.mix = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Oceans and seas, roughly: enough to say "over the South Atlantic"
  G.ocean = (lat, lon) => lat < -60 ? 'the Southern Ocean' : lat > 70 ? 'the Arctic Ocean' : lat > 30 && lat < 46 && lon > -5 && lon < 36.5 ? 'the Mediterranean Sea' : lat > 9 && lat < 22 && lon > -88 && lon < -61 ? 'the Caribbean Sea' : lat >= 18 && lat < 31 && lon > -98 && lon < -81 ? 'the Gulf of Mexico'
    : lon > -70 && lon < 20 || lat > 0 && lon >= -98 && lon <= -70 && lat > 18 ? (lat >= 0 ? 'the North Atlantic' : 'the South Atlantic') : lon >= 20 && lon < (lat < -10 ? 147 : lat < 0 ? 110 : 100) && lat < 30 ? 'the Indian Ocean' : lat >= 0 ? 'the North Pacific' : 'the South Pacific';
  root.Geo = G; if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof self !== 'undefined' ? self : globalThis);
