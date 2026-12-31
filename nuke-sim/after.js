// Nuke Sim: what comes after the bombs. Only numbers, no page, so it also runs in Node for the tests.
//
// Where the numbers come from (all rounded, all estimates):
//   smoke and hunger   Xia, Robock and others, Nature Food, 2022 (their table of six wars)
//   sunlight, cold     Toon and others, Science Advances, 2019 (16 to 36 million tons of soot: 20 to 35% less light, 2 to 5 °C colder)
//                      Robock and others, 2007 (5 million tons: about 1.25 °C colder; 150 million tons: 7 to 8 °C, still 4 °C after ten years)
//   fallout            the 7-10 rule in Glasstone and Dolan, The Effects of Nuclear Weapons, 1977
// How the effects are spread over the map is only drawn roughly, to show where they would be felt most.
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {};
  const N = 192, YEAR = 8766, D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Reads a value between the points of a table [[x, y], …]
  const read = (tab, x) => { if (!(x > tab[0][0])) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, b] = tab[i - 1], [c, d] = tab[i]; return b + (d - b) * (x - a) / (c - a); } return tab[tab.length - 1][1]; };

  // [million people killed directly, million tons of soot in the upper air, million people without enough food after two years]
  const STUDY = [[0, 0, 0], [27, 5, 255], [52, 16, 926], [97, 27, 1426], [127, 37, 2081], [164, 47, 2512], [360, 150, 5341]];
  const SOOT = STUDY.map(r => [r[0], r[1]]), HUNGRY = [[0, 0], [1, 0]].concat(STUDY.slice(1).map(r => [r[1], r[2]]));
  const COLD = [[0, 0], [1, .15], [5, 1.25], [16, 2.2], [36, 4.8], [150, 8]];        // °C, the whole planet, at its worst
  const SUN = [[0, 0], [1, 1], [5, 8], [16, 20], [36, 35], [150, 55]];               // % less sunlight at its worst
  const CROPS = [[0, 0], [1, 1], [5, 7], [47, 50], [150, 90]];                       // % less food from fields at its worst
  const TOO_LITTLE = 1;   // less soot than this (million tons): the weather of the world wouldn't change in a way you could measure

  // How much soot: the page looks up how many people died in burning cities in the study's table. `share` = 1, or less if you think less smoke rises.
  const soot = (deaths, share) => read(SOOT, Math.max(0, +deaths || 0) / 1e6) * (share == null ? 1 : share);

  // How strong everything is, `h` hours after the last explosion, for `S` million tons of soot
  function at(S, h) {
    const y = h / YEAR, d = h / 24, little = S < TOO_LITTLE;
    const up = (1 - Math.exp(-d / 9)) * Math.exp(-y / 5);                                              // smoke climbs for weeks, then thins out over years (about 5)
    const cold = (1 - Math.exp(-y / .35)) * Math.exp(-Math.max(0, y - 1.5) / 10);
    const crops = (1 - Math.exp(-Math.pow(y / 1.1, 1.6))) * Math.exp(-Math.max(0, y - 4) / 8);
    return {
      h, little,
      fallout: Math.pow(Math.max(1, h), -1.2),                 // 1 = one hour after; 7 hours: about 1/10; two days: about 1/100
      smoke: little ? 0 : clamp(up * 1.05, 0, 1),
      sun: little ? 0 : read(SUN, S) * clamp(up * 1.05, 0, 1),
      cold: little ? 0 : read(COLD, S) * cold,
      crops: little ? 0 : read(CROPS, S) * crops,
      hungry: little ? 0 : read(HUNGRY, S) * 1e6 * smooth(y, .08, 2),
    };
  }
  // The worst value of each (for comparing two wars)
  const peak = S => ({ soot: S, sun: S < TOO_LITTLE ? 0 : read(SUN, S), cold: S < TOO_LITTLE ? 0 : read(COLD, S), crops: S < TOO_LITTLE ? 0 : read(CROPS, S), hungry: S < TOO_LITTLE ? 0 : read(HUNGRY, S) * 1e6 });

  // ---------- the time line: from two hours after to ten years after, each step longer than the last ----------
  const H0 = 2, H1 = 10 * YEAR, SPAN = Math.log(H1 / H0);
  const hoursAt = u => H0 * Math.exp(SPAN * clamp(u, 0, 1)), uAt = h => clamp(Math.log(Math.max(H0, h) / H0) / SPAN, 0, 1);
  const STOPS = [['1 day', 24], ['1 week', 168], ['1 month', 730], ['6 months', YEAR / 2], ['1 year', YEAR], ['2 years', 2 * YEAR], ['5 years', 5 * YEAR], ['10 years', 10 * YEAR]];
  function when(h) {
    const n = (v, w) => v + ' ' + w + (v === 1 ? '' : 's');
    if (h < 24) return n(Math.max(1, Math.round(h)), 'hour') + ' after';
    if (h < 24 * 14) return n(Math.round(h / 24), 'day') + ' after';
    if (h < 24 * 60) return n(Math.round(h / 168), 'week') + ' after';
    if (h < YEAR * .97) return n(Math.round(h / 730.5), 'month') + ' after';
    const y = Math.round(h / YEAR * 2) / 2; return (y === 1 ? '1 year' : y + ' years') + ' after';
  }

  // ---------- typical winds, and where dust would drift ----------
  // Meters per second, + = toward the east: from the east near the equator, from the west in the middle latitudes, weak near the poles
  const WIND = [[0, -5], [15, -6], [25, -1], [30, 2], [45, 10], [55, 9], [65, 3], [75, -2], [90, -2]];
  const wind = lat => read(WIND, Math.abs(lat));
  // The way of one puff of dust: [[lat, lon], …], one point every 3 hours for four days. `k` makes every puff a little different.
  function drift(lat, lon, k) {
    const path = [[lat, lon]], ph = k * 2.39996, slow = .7 + .3 * ((k * .618) % 1) * 2;
    for (let h = 3; h <= 96; h += 3) {
      const u = wind(lat) * slow, v = 3.2 * Math.sin(h / 60 * Math.PI + ph);
      lat = clamp(lat + v * 10.8 / 111.2, -80, 80); lon += u * 10.8 / (111.2 * Math.max(.2, Math.cos(lat * D2R)));
      path.push([lat, lon]);
    }
    return path;
  }

  // ---------- the map as 192 × 192 blocks (web map squares), for drawing ----------
  const latOf = row => Math.atan(Math.sinh(Math.PI * (1 - 2 * (row + .5) / N))) / D2R;
  const rowOf = lat => { const s = Math.sin(clamp(lat, -85, 85) * D2R); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N; };
  const colOf = lon => (((lon + 180) / 360 * N) % N + N) % N;
  const bump = (x, mid, w) => Math.exp(-(x - mid) * (x - mid) / (2 * w * w));
  let pat = null;
  // How much colder and how much worse for harvests each block is, compared with the whole planet (which is 1)
  function patterns(land) {
    if (pat) return pat;
    const inland = new Float32Array(N * N), cold = new Float32Array(N * N), crops = new Float32Array(N * N), R = 9;
    for (let y = 0; y < N; y++) {            // how far inland: the share of land around a block (sums along the row, then up and down)
      let s = 0; for (let x = -R; x <= R; x++) s += land[y * N + (x + N) % N];
      for (let x = 0; x < N; x++) { inland[y * N + x] = s / (2 * R + 1); s += land[y * N + (x + R + 1) % N] - land[y * N + (x - R + N) % N]; }
    }
    let sum = 0, area = 0, cs = 0, ca = 0;
    for (let y = 0; y < N; y++) {
      const la = latOf(y), w = Math.pow(Math.cos(la * D2R), 2), north = .55 + 1.9 * bump(la, 52, 17) + .35 * bump(la, 10, 18) + .3 * bump(la, -28, 14);
      for (let x = 0; x < N; x++) {
        let deep = 0; for (let k = -6; k <= 6; k += 3) deep += inland[clamp(y + k, 0, N - 1) * N + x]; deep /= 5;
        const i = y * N + x, v = land[i] ? .5 + north * (.35 + .9 * deep) : .5 + .35 * north * deep;
        cold[i] = v; sum += v * w; area += w;
        if (land[i]) { const c = .55 + .75 * bump(la, 52, 16) + .3 * bump(la, 28, 12); crops[i] = c; cs += c * w; ca += w; }
      }
    }
    for (let i = 0; i < N * N; i++) { cold[i] /= sum / area; crops[i] /= cs / ca; }
    return pat = { cold, crops, inland };
  }

  // The strikes of a scenario, put together per area: where dust comes from (explosions at the ground) and where cities burn
  function sources(list, deathsOf) {
    const dust = new Map(), fire = new Map(), add = (m, la, lo, w, deg) => { const k = Math.round(la / deg) + '|' + Math.round(lo / deg), c = m.get(k) || { la: 0, lo: 0, w: 0 }; c.la += la * w; c.lo += lo * w; c.w += w; m.set(k, c); };
    list.forEach((s, i) => {
      if (s.burst === 'ground' || s.burst === 'surface') add(dust, s.to.lat, s.to.lon, Math.pow(Math.max(.02, s.yieldKt), .6), 4);
      const d = deathsOf ? deathsOf(i, s) : 0; if (d > 0) add(fire, s.to.lat, s.to.lon, d, 8);
    });
    const done = (m, n) => { const a = [...m.values()].map(c => ({ lat: c.la / c.w, lon: c.lo / c.w, w: c.w })).sort((p, q) => q.w - p.w).slice(0, n), t = a.reduce((x, c) => Math.max(x, c.w), 0) || 1; a.forEach(c => { c.w /= t; }); return a; };
    return { dust: done(dust, 160), fire: done(fire, 40) };
  }

  // ---------- your own scenario: small enough for a link, and every number is checked when it comes back ----------
  const KINDS = ['silo', 'mobile', 'sub', 'tactical', 'bomber', 'custom', ''], MAX_OWN = 150;
  const b36 = (v, n) => clamp(Math.round(v), 0, Math.pow(36, n) - 1).toString(36).padStart(n, '0');
  const place = p => b36((clamp(+p.lat || 0, -90, 90) + 90) * 100, 3) + b36((((+p.lon || 0) + 540) % 360) * 100, 3);
  const packOwn = o => 'a' + encodeURIComponent(String(o.name || '').slice(0, 40)).replace(/[.!~*'()]/g, c => '%' + c.charCodeAt(0).toString(16)) + '.' + o.strikes.slice(0, MAX_OWN).map(s =>
    place(s.from || s.to) + place(s.to) + b36(s.launchAt || 0, 3) + b36(s.flight || 0, 3) + ((s.side === 'blue' ? 18 : 0) + (s.burst === 'ground' || s.burst === 'surface' ? 9 : 0) + Math.max(0, KINDS.indexOf(s.kind || ''))).toString(36) + b36(clamp(+s.yieldKt || 0, .01, 1e5) * 100, 5)).join('');
  function unpackOwn(text) {
    try {
      const m = /^a([^.]{0,400})\.([0-9a-z]*)$/.exec(String(text)); if (!m || !m[2].length || m[2].length % 24 || m[2].length > 24 * MAX_OWN) return null;
      const strikes = [], pt = s => ({ lat: Math.round(parseInt(s.slice(0, 3), 36) - 9000) / 100, lon: Math.round(parseInt(s.slice(3), 36) - 18000) / 100 });
      for (let i = 0; i < m[2].length; i += 24) {
        const c = m[2].slice(i, i + 24), f = parseInt(c[18], 36), from = pt(c.slice(0, 6)), to = pt(c.slice(6, 12)), y = parseInt(c.slice(19), 36) / 100;
        if ([from, to].some(p => Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) || !(y > 0 && y <= 1e5) || f > 35) return null;
        strikes.push({ id: 'o' + strikes.length, from, to, launchAt: parseInt(c.slice(12, 15), 36), flight: parseInt(c.slice(15, 18), 36), side: f >= 18 ? 'blue' : 'red', burst: f % 18 >= 9 ? 'ground' : 'air', kind: KINDS[Math.min(KINDS.length - 1, f % 9)] || undefined, yieldKt: y });
      }
      return { name: decodeURIComponent(m[1]).replace(/[\u0000-\u001f<>]/g, '').slice(0, 40), strikes };
    } catch (e) { return null; }
  }
  // Makes it something the page can play: phases, end and a view around all of it
  function ownScenario(o, id) {
    const det = s => s.launchAt + s.flight, S = o.strikes, zero = Math.min(...S.map(s => s.launchAt)), list = S.map(s => Object.assign({}, s, { launchAt: s.launchAt - zero }));
    const first = Math.min(...list.map(det)), last = Math.max(...list.map(det)), n = list.length, W = n === 1 ? 'warhead' : 'warheads';
    const phases = [{ at: 0, title: n === 1 ? 'The launch' : 'The first launch', text: 'A made-up scenario with ' + n + ' ' + W + '. Until the first one lands, somebody could still have said no.' }];
    if (first > 0) phases.push({ at: first, title: 'The first explosion', text: 'From here on nobody can take it back. Every city on this map has families, schools and hospitals in it.' });
    if (last > first + 120) phases.push({ at: last, title: 'The last explosion', text: 'All ' + n + ' warheads have gone off. For the people on the ground, it has only begun.' });
    const lat = list.reduce((a, s) => a + s.to.lat, 0) / n, lon = list.reduce((a, s) => a + s.to.lon, 0) / n;
    return { id, name: o.name || 'Your own', blurb: 'A made-up scenario from this page: ' + n + ' ' + W + '.', sides: null, strikes: list, phases, labels: [], sites: [], view: { lat, lon, zoom: 3 }, end: Math.ceil((last + 300) / 60) * 60 };
  }

  // The first hours of the six scenarios of this page (counted by the page's own model; a test checks that they still fit)
  const KNOWN = {
    'nato-russia': { warheads: 2563, kt: 606155, deaths: 193297687, injuries: 94310266 }, 'strike-us': { warheads: 1200, kt: 313800, deaths: 69878487, injuries: 28624957 },
    counterforce: { warheads: 1498, kt: 465475, deaths: 2252294, injuries: 3317005 }, europe: { warheads: 298, kt: 32420, deaths: 41176045, injuries: 23175025 },
    'us-china': { warheads: 1077, kt: 610870, deaths: 193041732, injuries: 99167006 }, single: { warheads: 1, kt: 800, deaths: 1771039, injuries: 2446879 },
  };

  NS.After = { N, YEAR, STUDY, STOPS, KNOWN, MAX_OWN, soot, at, peak, hoursAt, uAt, when, wind, drift, latOf, rowOf, colOf, patterns, sources, packOwn, unpackOwn, ownScenario, smooth, clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = NS;
})(typeof window !== 'undefined' ? window : globalThis);
