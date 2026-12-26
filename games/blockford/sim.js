'use strict';
/* Blockford, part 1: how the city works. Nothing is drawn in here, so this file also runs in Node (for tests). */

// ✏️ EDIT: everything you can build. price: once, keep: every month, size: tiles per side, from: people needed first,
// reach: how far it helps, serves: for how many people it's enough, dirt / noise: what it does to the neighbors.
const THINGS = {
  road: { name: 'Road', price: 10, keep: .5 },
  avenue: { name: 'Wide road', price: 35, keep: 1.4, from: 150 },
  rail: { name: 'Rails', price: 25, keep: .5, from: 800 },
  wire: { name: 'Power line', price: 6, keep: .1 },
  cross: { name: 'Rail crossing', price: 35, keep: .8 },
  home: { name: 'Homes', price: 20, caps: [0, 4, 10, 22, 46, 90] },
  shop: { name: 'Shops', price: 25, caps: [0, 4, 9, 18, 36, 66], noise: 2 },
  factory: { name: 'Factories', price: 30, caps: [0, 8, 18, 34, 60], dirt: 9, noise: 5 },
  office: { name: 'Offices', price: 60, caps: [0, 12, 26, 54, 100], from: 600 },
  field: { name: 'Fields', price: 12, caps: [0, 3, 5], from: 60 },
  wind: { name: 'Wind turbine', price: 600, keep: 9, size: 1, power: 40, noise: 4 },
  coal: { name: 'Coal power plant', price: 2800, keep: 90, size: 2, power: 420, dirt: 30, noise: 8, jobs: 16, from: 150 },
  solar: { name: 'Solar field', price: 3200, keep: 16, size: 2, power: 190, from: 350 },
  reactor: { name: 'Star reactor', price: 42000, keep: 420, size: 3, power: 3200, jobs: 60, from: 4000 },
  tower: { name: 'Water tower', price: 450, keep: 6, size: 1, water: 60 },
  pump: { name: 'Water pump', price: 1100, keep: 18, size: 1, water: 320, coast: 1, from: 60 },
  school: { name: 'School', price: 1500, keep: 60, size: 2, reach: 13, serves: 1300, gives: 'school', jobs: 14, noise: 2, from: 150 },
  college: { name: 'College', price: 6500, keep: 190, size: 2, reach: 20, serves: 4500, gives: 'college', jobs: 36, from: 800 },
  clinic: { name: 'Clinic', price: 1200, keep: 55, size: 1, reach: 12, serves: 1200, gives: 'clinic', jobs: 10, from: 350 },
  hospital: { name: 'Hospital', price: 8000, keep: 260, size: 2, reach: 22, serves: 6500, gives: 'clinic', jobs: 60, from: 2000 },
  fire: { name: 'Fire station', price: 1100, keep: 50, size: 1, reach: 12, serves: 1500, gives: 'fire', jobs: 10, from: 350 },
  police: { name: 'Police station', price: 1300, keep: 55, size: 1, reach: 13, serves: 1500, gives: 'police', jobs: 12, from: 800 },
  park: { name: 'Small park', price: 220, keep: 4, size: 1, reach: 6, gives: 'park' },
  play: { name: 'Playground', price: 350, keep: 7, size: 1, reach: 7, gives: 'park', best: 1.2, from: 60 },
  plaza: { name: 'Fountain square', price: 900, keep: 14, size: 1, reach: 8, gives: 'fun', best: .5, from: 150 },
  bigpark: { name: 'Lake park', price: 1600, keep: 24, size: 2, reach: 11, gives: 'park', best: 1.6, clean: 8, from: 350 },
  sport: { name: 'Sports field', price: 1800, keep: 30, size: 2, reach: 12, gives: 'fun', best: .7, noise: 2, from: 350 },
  wheel: { name: 'Big wheel', price: 5200, keep: 80, size: 2, reach: 16, gives: 'fun', jobs: 12, noise: 3, tour: 60, from: 800 },
  museum: { name: 'Museum', price: 7000, keep: 110, size: 2, reach: 20, gives: 'fun', jobs: 16, tour: 90, from: 2000 },
  stadium: { name: 'Stadium', price: 19000, keep: 320, size: 3, reach: 28, gives: 'fun', best: 1.4, jobs: 40, noise: 7, tour: 220, from: 2000 },
  light: { name: 'Lighthouse', price: 2400, keep: 14, size: 1, reach: 12, gives: 'fun', best: .6, coast: 1, tour: 30, from: 350 },
  bus: { name: 'Bus station', price: 1400, keep: 70, size: 1, reach: 11, gives: 'bus', jobs: 14, from: 350 },
  station: { name: 'Train station', price: 4200, keep: 95, size: 2, reach: 11, gives: 'train', jobs: 16, noise: 3, from: 800 },
  harbor: { name: 'Harbor', price: 9000, keep: 160, size: 2, jobs: 60, noise: 6, coast: 1, tour: 80, trade: 90, from: 800 },
  airport: { name: 'Airport', price: 38000, keep: 700, size: 4, jobs: 140, noise: 22, dirt: 6, tour: 700, trade: 160, from: 4000 },
  space: { name: 'Space center', price: 90000, keep: 1500, size: 4, jobs: 200, noise: 12, tour: 600, reach: 40, gives: 'fun', from: 5000 },
  recycle: { name: 'Recycling center', price: 3600, keep: 85, size: 2, reach: 15, clean: 16, jobs: 24, noise: 3, from: 800 },
  statue: { name: 'Mayor statue', price: 500, keep: 2, size: 1, reach: 7, gives: 'fun', best: .35, from: 60 },
};
const LIST = [''].concat(Object.keys(THINGS)), K = {}, T = [{}];   // a tile stores the number; new things go to the END, or old saves break
LIST.forEach((name, n) => { if (n) { K[name] = n; T.push(Object.assign(THINGS[name], { id: name, k: n, zone: !!THINGS[name].caps })); } });

// ✏️ EDIT: laws. price is per 100 people and month
const LAWS = {
  bus: { name: 'Free buses', price: 14, line: 'A quarter fewer cars' },
  roofs: { name: 'Solar roofs', price: 12, line: 'Homes use a third less power' },
  quiet: { name: 'Quiet nights', price: 5, line: 'Half the noise, shops earn a bit less' },
  filter: { name: 'Clean chimneys', price: 13, line: 'Factories make half the dirty air' },
  alarm: { name: 'Smoke alarms', price: 6, line: 'Far fewer fires' },
  party: { name: 'Street parties', price: 10, line: 'Everybody is a bit happier' },
};
const RANKS = [[0, 'First houses'], [60, 'Village'], [150, 'Small town'], [350, 'Town'], [800, 'Big town'], [2000, 'City'], [4000, 'Big city'], [5000, 'Space city'], [8000, 'Giant city']];
const MONTH = 60, OUT = 30, NEED = [0, 0, 50, 58, 67, 77];        // ticks in a month, jobs out of town, happiness a home needs for each level
const RICH = { home: [0, 9, 9, 9.5, 11, 13], shop: 9, factory: 8, office: 14, field: 6 };  // what taxes are taken from
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// numbers in a row become short text and back (for saving)
const squeeze = a => { let s = '', i = 0; while (i < a.length) { let j = i; while (j < a.length && a[j] === a[i]) j++; s += a[i].toString(36) + (j - i > 1 ? '*' + (j - i).toString(36) : '') + ','; i = j; } return s; };
const unsqueeze = (s, a) => { let i = 0; for (const r of String(s || '').split(',')) { if (!r) continue; const [v, c] = r.split('*'); let n = c ? parseInt(c, 36) : 1; const x = parseInt(v, 36); while (n-- > 0 && i < a.length) a[i++] = x || 0; } return a; };

function City(N, seed) {
  const A = N * N, u8 = () => new Uint8Array(A), f32 = () => new Float32Array(A);
  const S = {
    N, A, seed, r: seed || 1, t: 0, money: 20000, free: false, open: false, events: true,
    h: u8().fill(1), g: u8(), k: u8(), lv: u8(), c: u8(), n: u8(),             // height (0 = water), ground (1 trees, 2 rocks, 3 rubble), thing, level, cell inside of a big thing, people
    pw: u8(), wt: u8(), mood: u8().fill(50), idle: u8(), way: f32(), late: f32(), load: f32(), fill: new Uint16Array(A), door: new Int16Array(A).fill(-1),
    air: f32(), noise: f32(), view: f32(), crowd: f32(), cov: {}, train: u8(),
    tax: { home: 9, shop: 9, factory: 9, office: 9 }, laws: {}, ban: [], loans: [], gate: [], burn: new Map(), hist: [], film: [], out: [], rank: 0, best: 0,
    people: 0, happy: 50, jam: 0, idleAll: 0, outWork: 0, want: { home: 1, shop: 0, factory: 0, office: 0, field: 0 }, power: { made: 0, need: 0 }, water: { made: 0, need: 0 }, eff: {}, why: {}, books: {}, now: null, boost: 0, tour: 0, count: {},
  };
  const COV = ['school', 'college', 'clinic', 'fire', 'police', 'park', 'fun', 'bus', 'train', 'shop']; for (const c of COV) S.cov[c] = f32();
  let mapsDue = false, all = [], lots = [], empty = [], jobs = [], plants = [], wells = [], givers = [], at = new Map(), trips = new Map(), dirty = true, turn = 0;
  const rnd = S.rnd = () => { let t = S.r = (S.r + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const X = i => i % N, Y = i => (i / N) | 0, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const road = S.road = i => { const k = S.k[i]; return k === 1 || k === 2 || k === 5; };
  const high = S.high = i => S.h[i] || 1;                                     // bridges are as high as low land
  const org = S.org = i => { const k = S.k[i]; if (!k || !(T[k].size > 1)) return i; const c = S.c[i]; return i - (c & 3) - (c >> 2) * N; };
  const cells = (i, size) => { const L = []; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) L.push(i + x + y * N); return L; };
  const side = (i, d) => { const x = X(i) + DX[d], y = Y(i) + DY[d]; return inside(x, y) ? x + y * N : -1; };
  S.link = (a, b) => b >= 0 && road(b) && Math.abs(high(a) - high(b)) < 2;     // can a car go from one road tile to the next?
  const slow = S.slow = i => { const c = S.load[i] / (S.k[i] === 2 ? 800 : 270); return 1 + Math.min(7, c * c * c * .9); };
  const jobsOf = S.jobsOf = i => { const d = T[S.k[i]]; return d.zone ? (d.id === 'home' ? 0 : d.caps[S.lv[i]]) : d.jobs || 0; };
  S.news = (e, i, more) => { if (S.out.length < 80) S.out.push(Object.assign({ e, i }, more)); };

  // ---- lists, networks and maps: made again after something was built ----
  function lists() {
    dirty = false; all = []; lots = []; empty = []; jobs = []; plants = []; wells = []; givers = []; at = new Map(); S.count = {};
    for (let i = 0; i < A; i++) {
      const k = S.k[i]; S.door[i] = -1; if (!k) continue; const d = T[k]; if (d.size > 1 && S.c[i]) continue; S.count[d.id] = (S.count[d.id] || 0) + 1; if (k < 6) continue;
      // the door: a road tile next to it, or one lot further
      let door = -1; const s = d.size || 1, x0 = X(i), y0 = Y(i);
      for (let far = 1; far < 3 && door < 0; far++) for (let q = 0; q < s && door < 0; q++) for (const [x, y] of [[x0 + s - 1 + far, y0 + q], [x0 + q, y0 + s - 1 + far], [x0 - far, y0 + q], [x0 + q, y0 - far]]) if (inside(x, y) && road(x + y * N)) { door = x + y * N; break; }
      S.door[i] = door; all.push(i);
      if (d.zone) (S.lv[i] ? lots : empty).push(i); if (d.power) plants.push(i); if (d.water) wells.push(i); if (d.gives || d.clean) givers.push(i);
      if (jobsOf(i)) { jobs.push(i); if (door >= 0) { if (!at.has(door)) at.set(door, []); at.get(door).push(i); } }
    }
    for (const i of trips.keys()) if (!S.lv[i] || S.k[i] < 6) drop(i);
    for (let i = 0; i < A; i++) if (S.fill[i] && !jobsOf(i)) S.fill[i] = 0;
    mapsDue = true;
  }
  S.uses = i => { const d = T[S.k[i]]; if (d.id === 'home') return S.n[i] / 4 * (S.laws.roofs ? .67 : 1); if (d.id === 'field') return .3; if (d.zone) return jobsOf(i) / (d.id === 'factory' ? 2 : 3); return d.power || d.water ? 0 : d.gives === 'park' ? 0 : (d.size || 1) ** 2 * 3; };
  S.drinks = i => { const d = T[S.k[i]]; if (d.id === 'home') return S.n[i] / 5 * (S.now && S.now.id === 'heat' ? 1.6 : 1); if (d.zone) return jobsOf(i) / 6; return d.power || d.water ? 0 : (d.size || 1) ** 2 * 1.5; };
  S.makes = i => { const d = T[S.k[i]]; return d.id === 'wind' ? d.power * (.85 + .15 * S.h[i]) : d.power || 0; };
  // Power and water run along roads, buildings (and power lines). The closest get it first.
  function flow(src, makes, uses, on, wires, sum) {
    on.fill(0); sum.made = 0; sum.need = 0; sum.short = 0; const mark = u8();
    for (const a of src) {
      if (mark[a]) continue; const q = [a], eat = []; let left = 0; mark[a] = 1;
      for (let p = 0; p < q.length; p++) {
        const i = q[p], k = S.k[i]; if (k > 5 && org(i) === i) { const m = makes(i); if (m) left += m; else eat.push(i); }
        if (k === 1 || k === 2 || k === 5 || k === 4) on[i] = 1;
        for (let d = 0; d < 4; d++) { const b = side(i, d); if (b < 0 || mark[b]) continue; const kb = S.k[b]; if (!kb || kb === 3 || (kb === 4 && !wires)) continue; mark[b] = 1; q.push(b); }
      }
      sum.made += left; for (const i of eat) { const u = uses(i); if (u <= left) { left -= u; const s = T[S.k[i]].size || 1; for (const c of cells(i, s)) on[c] = 1; } else sum.short++; }
    }
    for (const i of all) sum.need += uses(i);
    sum.made = Math.round(sum.made); sum.need = Math.round(sum.need);
  }
  const spread = (map, i, r, v, flat) => { const s = (T[S.k[i]].size || 1) - 1, cx = X(i) + s / 2, cy = Y(i) + s / 2, x1 = Math.min(N - 1, cx + r) | 0, y1 = Math.min(N - 1, cy + r) | 0; for (let y = Math.max(0, Math.ceil(cy - r)); y <= y1; y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= x1; x++) { const q = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (q < 1) map[x + y * N] += v * (flat ? 1 - q * q : 1 - Math.sqrt(q)); } };
  function maps() {
    mapsDue = false;
    flow(plants, S.makes, S.uses, S.pw, true, S.power); flow(wells, i => T[S.k[i]].water || 0, S.drinks, S.wt, false, S.water);
    for (const c of COV) S.cov[c].fill(0); S.air.fill(0); S.noise.fill(0); S.crowd.fill(0); S.tour = 0; const seats = {};
    for (const i of givers) { const d = T[S.k[i]]; if (d.serves) seats[d.gives] = (seats[d.gives] || 0) + d.serves; }
    for (const g of ['school', 'college', 'clinic', 'fire', 'police']) S.eff[g] = seats[g] ? Math.min(1, seats[g] / Math.max(1, S.people)) : 0;
    for (const i of givers) { const d = T[S.k[i]], ok = d.gives === 'park' || S.pw[i] ? 1 : .25; if (d.gives) spread(S.cov[d.gives], i, d.reach, (d.best || 1) * ok * 1.25, true); if (d.clean) spread(S.air, i, d.reach || 6, -d.clean); if (d.tour && ok === 1) S.tour += d.tour; }
    for (const i of all) if ((S.k[i] === K.harbor || S.k[i] === K.airport) && S.pw[i]) S.tour += T[S.k[i]].tour;
    const dirt = [0, 1, 1.5, 1, .15];
    for (const i of lots) {
      const k = S.k[i], L = S.lv[i]; if (k === K.shop) { spread(S.cov.shop, i, 9, .3 + L * .25, true); spread(S.noise, i, 2.5, 1 + L); }
      else if (k === K.home) spread(S.crowd, i, 8, S.n[i]); else if (k === K.factory) { spread(S.air, i, 7, T[k].dirt * dirt[L] * (S.laws.filter ? .5 : 1)); spread(S.noise, i, 4, T[k].noise); }
    }
    for (let i = 0; i < A; i++) { const k = S.k[i]; if (k > 10 && !S.c[i]) { const d = T[k]; if (d.dirt) spread(S.air, i, 11, d.dirt * (S.laws.filter ? .6 : 1)); if (d.noise) spread(S.noise, i, d.size * 2 + 2, d.noise); } else if (S.load[i] > 60) spread(S.noise, i, 2.6, Math.min(9, S.load[i] / 90)); if (S.g[i] === 1) spread(S.air, i, 2.5, -1.3); }
    for (let i = 0; i < A; i++) { if (S.air[i] < 0) S.air[i] = 0; if (S.laws.quiet) S.noise[i] *= .5; for (const c of COV) if (S.cov[c][i] > 1) S.cov[c][i] = 1; }
    for (const g in S.eff) if (S.eff[g] < 1) for (let i = 0; i < A; i++) S.cov[g][i] *= S.eff[g];
    rails();
  }
  // a nice view: water, trees and hills around
  S.look = () => { S.view.fill(0); for (let i = 0; i < A; i++) if (!S.h[i] || S.g[i] === 1) { const v = S.h[i] ? .1 : .13; const x0 = X(i), y0 = Y(i); for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) if (inside(x0 + x, y0 + y)) S.view[x0 + x + (y0 + y) * N] += v / (1 + Math.abs(x) + Math.abs(y)); } for (let i = 0; i < A; i++) S.view[i] = Math.min(1, S.view[i] + (S.h[i] > 1 ? (S.h[i] - 1) * .12 : 0)); };
  // stations that share rails: tiles near them get the number of their line
  function rails() {
    S.train.fill(0); S.lines = []; if (!S.count.station) return; const mark = u8(); let id = 0;
    for (const a of givers) if (S.k[a] === K.station && !mark[a]) {
      const q = [a], st = []; mark[a] = 1; let edge = false;
      for (let p = 0; p < q.length; p++) { const i = q[p]; if (S.k[i] === K.station && org(i) === i) st.push(i); else if (S.k[i] === 3) { const x = X(i), y = Y(i); if (!x || !y || x === N - 1 || y === N - 1) edge = true; } for (let d = 0; d < 4; d++) { const b = side(i, d); if (b >= 0 && !mark[b] && (S.k[b] === 3 || S.k[b] === 5 || S.k[b] === K.station)) { mark[b] = 1; q.push(b); } } }
      if (st.length < 2 && !edge) continue; id++; S.lines.push({ stops: st, edge }); if (edge) S.tour += 60;
      for (const s of st) if (S.pw[s]) { const r = T[K.station].reach, x0 = X(s), y0 = Y(s); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r && inside(x0 + x, y0 + y)) S.train[x0 + x + (y0 + y) * N] = id; }
    }
  }

  // ---- trips: who works where, and which way they drive ----
  const dist = f32(), prev = new Int16Array(A), seen = new Uint32Array(A), over = new Uint32Array(A), hk = [], hv = []; let stamp = 0;
  const push = (v, k) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const top = hv[0], k = hk.pop(), v = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = v; } return top; };
  // Walks over the roads from tile a, nearest first. Full roads count longer, so people drive around jams.
  function walk(a, see, max) {
    stamp++; hk.length = hv.length = 0; dist[a] = 0; prev[a] = -1; seen[a] = stamp; push(a, 0);
    while (hk.length) {
      const u = pop(); if (over[u] === stamp) continue; over[u] = stamp; if (see(u, dist[u])) return;
      for (let d = 0; d < 4; d++) { const v = side(u, d); if (over[v] === stamp || !S.link(u, v)) continue; const nd = dist[u] + slow(v) * (S.k[v] === 2 ? .7 : 1); if (nd < max && (seen[v] !== stamp || nd < dist[v])) { seen[v] = stamp; dist[v] = nd; prev[v] = u; push(v, nd); } }
    }
  }
  const track = b => { const p = []; while (b >= 0) { p.push(b); b = prev[b]; } return p.reverse(); };
  function drop(i) { const L = trips.get(i); if (!L) return; trips.delete(i); for (const t of L) { for (const u of t.path) S.load[u] = Math.max(0, S.load[u] - t.f); if (t.work) { if (t.b < 0) S.outWork -= t.work; else S.fill[t.b] = Math.max(0, S.fill[t.b] - t.work); } } }
  const add = (L, i, b, work, f, kind, path) => { if (S.now && S.now.id === 'snow') f *= 1.3; for (const u of path) S.load[u] += f; L.push({ a: i, b, work, f, kind, path }); };
  function route(i) {
    drop(i); const a = S.door[i], L = []; if (a < 0 || !S.lv[i]) { S.idle[i] = 0; return; }
    if (S.k[i] === K.factory || S.k[i] === K.field) { let to = -1; walk(a, u => { if (S.gate.includes(u) || (at.get(u) || []).some(b => S.k[b] === K.shop || S.k[b] === K.station || S.k[b] === K.harbor) && rnd() < .4) { to = u; return true; } }, 160); if (to >= 0) add(L, i, -1, 0, 2 + S.fill[i] * .35, 'truck', track(to)); trips.set(i, L); return; }
    if (S.k[i] !== K.home) return;
    let w = Math.round(S.n[i] * .5), shop = 0, time = 0, free = 0, got = 0; const bus = (S.laws.bus ? .75 : 1) * (1 - .38 * S.cov.bus[i]), line = S.train[i];
    walk(a, (u, d) => {
      const at2 = at.get(u); if (at2) for (const b of at2) {
        if (w > 0 && S.fill[b] < jobsOf(b) && L.length < 5 && rnd() < .72) { const m = Math.min(w, jobsOf(b) - S.fill[b]); S.fill[b] += m; w -= m; const p = track(u); add(L, i, b, m, m * bus * (line && S.train[b] === line && d > 7 ? .2 : 1), 'work', p); time += d * m; free += p.length * m; got += m; }
        if (!shop && S.k[b] === K.shop && S.lv[b] && d > 0 && rnd() < .5) { shop = 1; if (d > 1.5) add(L, i, b, 0, S.n[i] * .22 * bus, 'shop', track(u)); }
      }
      if (w > 0 && S.outWork < OUT + S.tour * .05 && S.gate.includes(u)) { const m = Math.min(w, OUT - S.outWork); if (m > 0) { S.outWork += m; w -= m; add(L, i, -1, m, m * bus, 'work', track(u)); time += d * m; free += d * m; got += m; } }
      return w <= 0 && shop;
    }, 130);
    S.idle[i] = Math.max(0, w); S.way[i] = got ? time / got : 0; S.late[i] = got ? clamp(1 - free / Math.max(free, time), 0, 1) : 0; trips.set(i, L);
  }
  S.trips = trips;

  // ---- how a lot feels (0 to 100) and why: the same numbers are shown to the player ----
  function feel(i, out) {
    const id = T[S.k[i]].id, P = S.people, L = S.lv[i]; let s = 50;
    const add = (why, v) => { v = Math.round(v); if (v) { s += v; if (out) out.push([why, v]); } };
    const near = (g, good, bad, from) => { const c = S.cov[g][i]; add(g, c * good - (P >= from ? bad * (1 - c) : 0)); };
    if (id === 'home') {
      if (!S.pw[i]) add('power', P < 40 ? -6 : -18); if (!S.wt[i]) add('water', P < 80 ? -3 : -15);
      add('work', S.idle[i] ? -32 * Math.min(1, S.idle[i] / Math.max(1, S.n[i] / 2)) : 4);
      add('way', S.way[i] > 30 ? -Math.min(12, (S.way[i] - 30) * .3) : S.way[i] && S.way[i] < 14 ? 4 : 0); add('late', -16 * S.late[i]);
      near('shop', 7, 5, 30); near('park', 12, 4, 100); near('school', 8, 5, 200); near('clinic', 7, 5, 450);
      const c = (S.cov.fire[i] + S.cov.police[i]) / 2; add('safe', c * 6 - (P > 900 ? 5 * (1 - c) : 0)); near('fun', 8, 3, 1500);
      add('air', -Math.min(30, S.air[i] * .95)); add('noise', -Math.min(12, S.noise[i] * .7)); add('view', S.view[i] * 5); add('tax', (9 - S.tax.home) * 1.8);
      if (S.laws.party) add('party', 4); if (S.now && S.now.id === 'party') add('fest', 8); if (S.now && S.now.id === 'flu') add('flu', -12 * (1 - S.cov.clinic[i]));
    } else {
      const full = S.fill[i] / Math.max(1, jobsOf(i)); if (!S.pw[i]) add('power', P < 60 ? -5 : -22); add('staff', (full - .5) * 26);
      if (id === 'shop') { add('buyers', clamp(S.crowd[i] / (jobsOf(i) * 3 + 8) * 22 - 9, -9, 16)); add('safe', S.cov.police[i] * 5); add('view', S.cov.fun[i] * 6); if (S.laws.quiet) add('quiet', -4); }
      else if (id === 'office') { add('college', S.cov.college[i] * 12 + S.cov.school[i] * 5 - 3); add('bus', Math.max(S.cov.bus[i], S.train[i] ? 1 : 0) * 9); add('air', -Math.min(18, S.air[i] * .6)); add('park', S.cov.park[i] * 6); }
      else if (id === 'factory') { add('school', S.cov.school[i] * 7); add('bus', S.train[i] ? 8 : 0); if (S.laws.filter) add('filter', -4); }
      else add('air', 8 - Math.min(20, S.air[i]));
      if (!S.wt[i] && P > 80) add('water', -10); add('tax', (9 - (S.tax[id] || 9)) * 1.8);
    }
    return clamp(s, 0, 100);
  }
  // what a lot still needs before it can get taller (first missing thing), or ''
  function lack(i) {
    const id = T[S.k[i]].id, L = S.lv[i] + 1, c = g => S.cov[g][i] > .12, P = S.people; if (L >= T[S.k[i]].caps.length) return 'top';
    if (id === 'field') return L > 1 && !S.wt[i] ? 'water' : '';
    if (L > 1 || id === 'office') { if (!S.pw[i]) return 'power'; if (!S.wt[i] && id !== 'factory') return 'water'; }
    if (id === 'home') { if (L > 2 && !c('school')) return 'school'; if (L > 3 && !c('clinic')) return 'clinic'; if (L > 3 && !c('park')) return 'park'; if (L > 4 && !c('fun')) return 'fun'; if (L > 4 && !c('bus') && !S.train[i]) return 'bus'; }
    if (id === 'shop') { if (L > 3 && P < 700) return 'people'; if (L > 4 && P < 2500) return 'people'; }
    if (id === 'factory') { if (L > 2 && !c('school')) return 'school'; if (L > 3 && !c('college')) return 'college'; }
    if (id === 'office') { if (!c('school')) return 'school'; if (L > 2 && !c('college')) return 'college'; if (L > 3 && !c('bus') && !S.train[i]) return 'bus'; }
    return '';
  }
  S.about = i => { i = org(i); const d = T[S.k[i]], why = []; const o = { i, d, level: S.lv[i], cap: d.zone ? d.caps[S.lv[i]] : 0, people: d.id === 'home' ? S.n[i] : S.fill[i], jobs: jobsOf(i), door: S.door[i] >= 0, power: !!S.pw[i], water: !!S.wt[i], why }; if (d.zone && o.level) { o.mood = feel(i, why); o.lack = lack(i); o.next = NEED[o.level + 1] || 0; why.sort((a, b) => a[1] - b[1]); } return o; };

  // ---- one lot thinks: move in, grow taller or leave ----
  const change = (i, lv) => { S.lv[i] = lv; S.film.push(S.t, i, S.k[i] * 16 + lv); dirty = true; };
  function lot(i) {
    const d = T[S.k[i]], id = d.id, want = S.want[id], L = S.lv[i], home = id === 'home'; if (!L) { if (S.door[i] < 0 || S.burn.has(i) || want <= 0 || rnd() > .2 + want * .6 || lack(i)) return; change(i, 1); S.mood[i] = 50; if (home) S.n[i] = 2; S.news('grow', i, { lv: 1 }); return; }
    const s = S.mood[i] = feel(i), cap = d.caps[L];
    if (home) {
      let n = S.n[i]; if (s < 30) n -= Math.ceil(cap * .12); else if (want > -.25) n += Math.min(cap - n, Math.ceil(cap * (want > 0 ? .3 : .08))); if (S.idle[i] > n * .25 && want < -.2) n--; if (S.door[i] < 0) n = 0;
      if (n <= 0) { S.n[i] = 0; change(i, L - 1); S.news('leave', i); return; } S.n[i] = n;
    } else if (S.door[i] < 0 || (S.fill[i] < cap * .25 && want < -.35 && rnd() < .12)) { change(i, L - 1); S.news('leave', i); return; }
    if (want > .04 && L + 1 < d.caps.length && s >= NEED[L + 1] && rnd() < .24 && (home ? S.n[i] >= cap * .85 : S.fill[i] >= cap * .7) && !lack(i)) { change(i, L + 1); S.news('grow', i, { lv: L + 1 }); }
    else if (L > 1 && s < NEED[L] - 18 && rnd() < .05) { change(i, L - 1); if (home) S.n[i] = Math.min(S.n[i], d.caps[L - 1]); S.news('leave', i); }
  }
  function count() {
    let P = 0, mood = 0, idle = 0, late = 0, by = { shop: 0, factory: 0, office: 0, field: 0 }, filled = 0, J = 0, smart = 0, rich = 0;
    for (const i of lots) { if (S.k[i] === K.home) { const n = S.n[i]; P += n; mood += S.mood[i] * n; idle += S.idle[i]; smart += n * Math.max(S.cov.school[i] * .5, S.cov.college[i]); } else by[T[S.k[i]].id] += jobsOf(i); }
    for (const i of jobs) { J += jobsOf(i); filled += S.fill[i]; }
    let a = 0, b = 0; for (let i = 0; i < A; i++) if (S.load[i] > 1) { const s = slow(i); a += S.load[i] * (s - 1); b += S.load[i] * s; }
    S.people = P; S.best = Math.max(S.best, P); S.happy = P ? mood / P : 50; S.idleAll = idle; S.jobsAll = J; S.filled = filled; S.jam = b > 60 ? a / b : 0; S.smart = P ? smart / P : 0; S.by = by; S.empty = empty.length;
    const linked = S.gate.some(road), V = Math.max(0, J - filled) + (linked ? Math.max(0, OUT - S.outWork) * .6 : 0), W = S.want, tax = id => (S.tax[id] - 9) * .06, more = idle / (10 + P * .04), c = v => clamp(v, -1, 1);
    W.home = c((V * 1.2 - idle * 1.6 + 9 + P * .012) / (14 + P * .05) + (P > 30 ? (S.happy - 52) / 55 : 0) - tax('home') + S.boost);
    W.shop = c((P * .17 + 3 + S.tour * .12 - by.shop) / (6 + P * .035) + more * .5 - tax('shop'));
    W.factory = c((P * .17 + 8 - by.factory - by.field * .5) / (8 + P * .04) + more - tax('factory'));
    W.office = c(P < 500 ? -1 : (P * .24 * Math.min(1, S.smart * 1.4) - by.office) / (10 + P * .03) + more * .4 - tax('office'));
    W.field = c((P * .05 + 12 - by.field) / 10 + more * .5);
    const r = RANKS.filter(q => P >= q[0]).length - 1; if (r > S.rank) { S.rank = r; S.news('rank', -1, { r }); }
  }
  const GROUP = { road: 'roads', avenue: 'roads', cross: 'roads', wire: 'power', wind: 'power', coal: 'power', solar: 'power', reactor: 'power', tower: 'water', pump: 'water', recycle: 'help', school: 'help', college: 'help', clinic: 'help', hospital: 'help', fire: 'help', police: 'help', rail: 'travel', bus: 'travel', station: 'travel', harbor: 'travel', airport: 'travel', space: 'travel' };
  S.budget = () => { // what comes in and goes out in a month
    const b = { in: { home: 0, shop: 0, factory: 0, office: 0, tour: S.tour * 1.3 }, out: { roads: 0, power: 0, water: 0, help: 0, fun: 0, travel: 0, laws: 0, loans: 0 } };
    for (const i of lots) { const id = T[S.k[i]].id; if (id === 'home') b.in.home += S.n[i] * RICH.home[S.lv[i]] * S.tax.home / 100; else b.in[id === 'field' ? 'factory' : id] += S.fill[i] * RICH[id] * (id === 'shop' && S.laws.quiet ? .9 : 1) * S.tax[id === 'field' ? 'factory' : id] / 100; }
    for (const id in S.count) if (THINGS[id].keep) b.out[GROUP[id] || 'fun'] += THINGS[id].keep * S.count[id]; for (const id in S.laws) if (S.laws[id]) b.out.laws += LAWS[id].price * S.people / 100; for (const l of S.loans) b.out.loans += l.pay;
    let sum = 0; for (const s of ['in', 'out']) for (const id in b[s]) { b[s][id] = Math.round(b[s][id]); sum += b[s][id] * (s === 'in' ? 1 : -1); } b.sum = sum; return b;
  };
  S.loan = () => { if (S.loans.length > 2) return false; S.loans.push({ left: 40, pay: 300 }); S.money += 10000; return true; };

  // ---- things that happen ----
  // ✏️ EDIT: events. m: how many months, w: how often, from: people needed
  const EVENTS = S.EVENTS = { storm: { m: 2, w: 3, from: 120 }, heat: { m: 3, w: 2, from: 250, when: 1 }, snow: { m: 3, w: 2, from: 250, when: 3 }, flu: { m: 3, w: 2, from: 500 }, party: { m: 2, w: 3, from: 80 }, tourists: { m: 3, w: 2, from: 300 }, ufo: { m: 1, w: 1, from: 200 } };
  S.season = () => ((S.t / MONTH + 2) % 12 / 3) | 0;                         // 0 spring, 1 summer, 2 fall, 3 winter (starts in March)
  S.start = id => { S.now = { id, left: EVENTS[id].m }; S.boost = id === 'tourists' ? .15 : 0; if (id === 'tourists') S.money += S.people * 2; S.news('event', -1, { id }); };
  S.ignite = i => { if (S.burn.has(i)) return; S.burn.set(i, 0); S.news('fire', i); };
  function flames() {
    for (const [i, t] of S.burn) {
      const d = T[S.k[i]]; if (!d || (d.zone && !S.lv[i])) { S.burn.delete(i); continue; } S.burn.set(i, t + 1); const c = S.cov.fire[i];
      if (t > 25 && rnd() < c * .05 + (d.zone ? 0 : .01)) { S.burn.delete(i); S.news('saved', i); }
      else if (t > 170) { S.burn.delete(i); if (d.zone) { S.n[i] = 0; change(i, 0); S.news('ruin', i); } else { S.money -= d.price * .15; S.news('saved', i); } }
      else if (t % 60 === 59 && rnd() < .4 - c * .4) { const b = side(i, (rnd() * 4) | 0); if (b >= 0 && S.lv[b]) S.ignite(b); }
    }
  }
  function month() {
    count(); const b = S.books = S.budget(); if (!S.free) S.money += b.sum;
    for (const l of S.loans) l.left--; S.loans = S.loans.filter(l => l.left > 0);
    S.why = {}; for (const i of lots) if (S.k[i] === K.home) { const o = []; feel(i, o); for (const [id, v] of o) { const w = S.why[id] || (S.why[id] = { sum: 0, bad: 0 }); w.sum += v * S.n[i]; if (v < 0) w.bad += S.n[i]; } } for (const id in S.why) S.why[id].sum /= Math.max(1, S.people);
    S.hist.push([S.people, Math.round(S.money), Math.round(S.happy), Math.round(S.jam * 100), S.filled]); if (S.hist.length > 600) S.hist.shift();
    if (S.now && --S.now.left <= 0) { S.news('over', -1, { id: S.now.id }); S.now = null; S.boost = 0; }
    if (S.events && !S.now && S.people > 80) {
      const m = S.t / MONTH; if (rnd() < .09) { const can = Object.keys(EVENTS).filter(id => S.people >= EVENTS[id].from && (EVENTS[id].when === undefined || EVENTS[id].when === S.season()) && id !== S.last); let w = rnd() * can.reduce((a, id) => a + EVENTS[id].w, 0); for (const id of can) if ((w -= EVENTS[id].w) <= 0) { S.last = id; S.start(id); break; } }
    }
    if (S.events && S.people > 250 && lots.length && rnd() < Math.min(.3, S.people / 9000) * (S.laws.alarm ? .3 : 1)) S.ignite(lots[(rnd() * lots.length) | 0]);
    S.news('month');
  }
  S.tick = () => {
    S.t++; if (dirty && S.t % 6 === 0) lists(); if (S.t % 24 === 0 || (mapsDue && S.t % 6 === 0)) maps();
    for (let c = Math.max(2, Math.ceil(lots.length / 28)); c > 0 && lots.length; c--) lot(lots[(rnd() * lots.length) | 0]);
    for (let c = Math.min(empty.length, 1 + (empty.length / 25 | 0)); c > 0; c--) lot(empty[(rnd() * empty.length) | 0]);
    for (let c = 1 + (lots.length / 120 | 0); c > 0 && lots.length; c--) { turn = (turn + 1) % lots.length; if (S.lv[lots[turn]]) route(lots[turn]); }
    if (S.burn.size) flames(); if (S.now && S.now.id === 'storm' && lots.length && rnd() < .006) S.ignite(lots[(rnd() * lots.length) | 0]);
    if (S.t % 10 === 0) count(); if (S.t % MONTH === 0) month();
  };
  S.settle = () => { S.fresh(); for (let q = 0; q < 3; q++) { for (const i of lots) route(i); maps(); for (const i of lots) S.mood[i] = feel(i); count(); } };   // everybody finds work at once (for ready-made towns)
  S.fresh = () => { lists(); maps(); S.look(); count(); };

  // ---- building: first a plan (what would happen, what it costs), then do it ----
  const past = S.past = [];
  const fits = (i, k, d) => { const old = S.k[i], o = T[old]; if (S.g[i] === 2 && !S.h[i]) return false; if (!old) return true; if (d.zone) return o.zone && !S.lv[i] && old !== k; return old === K.wire || (o.zone && !S.lv[i]); };
  S.plan = (tool, x0, y0, x1 = x0, y1 = y0) => {
    const P = { tool, list: [], cost: 0, ok: false, why: '', n: 0 }, d = THINGS[tool]; const bad = w => { P.why = P.why || w; return false; };
    const put = (i, ok, cost) => { P.list.push([i, ok]); if (ok) { P.cost += cost; P.n++; } };
    if (d && (d.from || 0) > S.best && !S.open) bad('from'); if (S.ban.includes(tool)) bad('ban');
    if (tool === 'road' || tool === 'avenue' || tool === 'rail' || tool === 'wire') {
      const k = K[tool], xs = Math.abs(x1 - x0) >= Math.abs(y1 - y0), L = []; let x = x0, y = y0; const go = (tx, ty) => { while (x !== tx || y !== ty) { if (inside(x, y)) L.push(x + y * N); x += Math.sign(tx - x); y += Math.sign(ty - y); } };
      if (xs) { go(x1, y0); go(x1, y1); } else { go(x0, y1); go(x1, y1); } if (inside(x1, y1)) L.push(x1 + y1 * N);
      for (const i of L) { const o = S.k[i]; let ok = fits(i, k, d) || (k < 3 && o === 3) || (k === 3 && road(i)) || (k === 2 && o === 1) || (k === 1 && o === 2 && L.length > 1 && false); if (o === k || o === 5 || (k === 1 && o === 2) || (k === 4 && road(i))) { put(i, true, 0); P.n--; continue; } if (!ok) bad('way'); put(i, ok, d.price * (S.h[i] ? 1 : k === 4 ? 3 : 5)); }
    } else if (d && d.zone) { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (inside(x, y)) { const i = x + y * N, ok = S.h[i] > 0 && fits(i, K[tool], d); if (S.k[i] === K[tool]) continue; put(i, ok, d.price); } if (!P.n) bad(P.list.length ? 'way' : 'same'); }
    else if (d) {
      const s = d.size, ox = x1 - ((s - 1) >> 1), oy = y1 - ((s - 1) >> 1), H = {}; let ok = true, wet = false;
      if (ox < 0 || oy < 0 || ox + s > N || oy + s > N) { bad('edge'); if (inside(x1, y1)) put(x1 + y1 * N, false, 0); return P; }
      const L = cells(ox + oy * N, s); for (const i of L) { if (!S.h[i]) { ok = bad('water'); } else if (!fits(i, K[tool], d)) ok = bad('way'); H[S.h[i]] = (H[S.h[i]] || 0) + 1; for (let q = 0; q < 4; q++) { const b = side(i, q); if (b >= 0 && !S.h[b]) wet = true; } }
      const hs = Object.keys(H).map(Number); if (Math.max(...hs) - Math.min(...hs) > 1) ok = bad('steep'); P.level = +hs.sort((a, b) => H[b] - H[a])[0]; if (d.coast && !wet) ok = bad('coast'); if (tool === 'space' && S.count.space) ok = bad('one');
      for (const i of L) put(i, ok, S.h[i] !== P.level ? 40 : 0); if (ok) P.cost += d.price; P.at = ox + oy * N;
    } else for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (inside(x, y)) {
      const i = x + y * N, k = S.k[i]; if (tool === 'doze') { const o = org(i), t = T[k]; if (S.gate.includes(i)) { put(i, false, 0); continue; } if (k) { for (const c of cells(o, t.size || 1)) if (!P.list.some(q => q[0] === c)) put(c, true, 2); } else if (S.g[i]) put(i, true, 2); }
      else if (tool === 'tree') put(i, !k && S.h[i] > 0 && !S.g[i], 6); else put(i, !k && (tool === 'up' ? S.h[i] < 7 : S.h[i] > 0), 45);
    }
    if (S.free) P.cost = 0; P.cost = Math.round(P.cost); if (P.n < 1 && !P.why) bad(P.list.length && tool !== 'doze' && !THINGS[tool] ? 'way' : 'same'); if (P.cost > S.money && !S.free) bad('money'); P.ok = P.n > 0 && !(d && P.why && !d.zone && !(P.why === 'way' && !d.size)) && !['money', 'from', 'ban'].includes(P.why); return P;
  };
  S.apply = P => {
    if (!P.ok) return false; const log = [], tool = P.tool, k = K[tool], d = THINGS[tool];
    for (const [i, ok] of P.list) {
      if (!ok) continue; const old = [i, S.h[i], S.g[i], S.k[i], S.lv[i], S.c[i], S.n[i]]; if (S.lv[i] || S.k[i] > 5) drop(i);
      if (tool === 'doze') { S.k[i] = S.lv[i] = S.c[i] = S.n[i] = S.g[i] = 0; S.burn.delete(i); }
      else if (tool === 'tree') S.g[i] = 1; else if (tool === 'up' || tool === 'down') { S.h[i] += tool === 'up' ? 1 : -1; if (!S.h[i]) S.g[i] = 0; }
      else { const o = S.k[i]; if ((k < 3 && o === 5) || (k === 1 && o === 2) || (k === 4 && road(i)) || o === k && !d.size) continue; S.k[i] = (k < 3 && o === 3) || (k === 3 && (o === 1 || o === 2)) || (k === 3 && o === 5) ? 5 : k; S.g[i] = S.lv[i] = S.n[i] = S.c[i] = 0; if (d.size) { S.h[i] = P.level; const o0 = P.at; S.c[i] = (X(i) - X(o0)) | ((Y(i) - Y(o0)) << 2); } }
      log.push(old); S.film.push(S.t, i, S.k[i] * 16 + (T[S.k[i]].size > 1 ? S.c[i] : S.lv[i]));
    }
    if (!S.free) S.money -= P.cost; past.push({ cost: P.cost, log }); if (past.length > 60) past.shift(); dirty = true; if (S.hold) return true; lists(); if (['tree', 'up', 'down', 'doze'].includes(tool)) S.look(); S.news('built', P.list[P.list.length - 1][0], { tool }); return true;
  };
  S.undo = () => { const u = past.pop(); if (!u) return null; for (const [i, h, g, k, lv, c, n] of u.log.reverse()) { drop(i); S.h[i] = h; S.g[i] = g; S.k[i] = k; S.lv[i] = lv; S.c[i] = c; S.n[i] = n; S.film.push(S.t, i, k * 16 + (T[k].size > 1 ? c : lv)); } if (!S.free) S.money += u.cost; lists(); maps(); S.look(); return u.log.map(q => q[0]); };
  S.do = (tool, x0, y0, x1 = x0, y1 = y0) => S.apply(S.plan(tool, x0, y0, x1, y1));   // plan and build in one go (for tests and scenarios)

  // ---- the next useful step, for the hint line: [what, tool] ----
  S.next = () => {
    const P = S.people, W = S.want, c = S.count, short = o => o.need > o.made; if (!c.home) return ['home', 'home']; if (!P) return [S.empty && !lots.length && S.door[empty[0]] < 0 ? 'touch' : 'wait', 'road'];
    if (S.burn.size && !c.fire && P > 350) return ['fire', 'fire']; if (!plants.length && P > 6) return ['power', 'wind']; if ([plants, wells].some(l => l.length && l.every(i => S.door[i] < 0))) return ['far', 'road']; if (!c.shop && P > 14) return ['shop', 'shop']; if (!c.factory && !c.office && !c.field && P > 26) return ['work', 'factory'];
    if (plants.length && short(S.power)) return ['power2', P > 200 && !S.ban.includes('coal') ? 'coal' : 'wind']; if (!wells.length && P > 45) return ['water', 'tower']; if (wells.length && short(S.water)) return ['water2', S.best >= 60 ? 'pump' : 'tower'];
    if (!S.free && S.books.sum < 0 && S.money < 4000 && P > 60) return ['money', '']; if (S.jam > .3 && P > 150) return ['jam', 'avenue']; if (S.idleAll > P * .06 + 4) return ['work2', W.factory > W.shop ? 'factory' : 'shop'];
    let lost = 0; const free = {}; for (const i of empty) if (S.door[i] < 0) lost++; if (lost > 2) return ['touch', 'road']; if (P > 14 || !S.empty) for (const i of empty) if (S.door[i] >= 0) { const id = T[S.k[i]].id; free[id] = (free[id] || 0) + 1; } for (const id of P > 14 ? ['home', 'shop', 'factory', 'office'] : ['home']) if (W[id] > .3 && !(free[id] > 1) && (id !== 'office' || S.best >= 600 || S.open)) return ['more-' + id, id];
    let worst = '', v = -1.6; for (const id in S.why) if (S.why[id].sum < v) { v = S.why[id].sum; worst = id; } const fix = { park: 'park', school: 'school', clinic: 'clinic', shop: 'shop', safe: c.fire ? 'police' : 'fire', fun: 'plaza', power: 'wind', water: 'tower', work: 'factory' }; const f = THINGS[fix[worst]], poor = f && f.keep > 20 && !S.free && S.books.sum < f.keep * 1.3 && S.money < 12000;   // no advice that makes you broke
    if (worst && !poor && S.why[worst].bad > 5) return ['sad-' + worst, fix[worst] || '', S.why[worst].bad];
    if (P > 100 && !c.park && !c.play) return ['sad-park', 'park', P]; return ['rank', ''];
  };

  // ---- saving ----
  // the film may not get too long: for the older half only the last change of every tile stays
  S.trim = () => { if (S.film.length < 24000) return; const F = S.film, half = (F.length / 6 | 0) * 3, seen = new Set(), stay = []; for (let q = half - 3; q >= 0; q -= 3) if (!seen.has(F[q + 1])) { seen.add(F[q + 1]); stay.push([F[q], F[q + 1], F[q + 2]]); } S.film = stay.reverse().flat().concat(F.slice(half)); };
  S.save = () => S.trim() || ({ v: 1, N, seed, r: S.r, t: S.t, m: Math.round(S.money), f: [S.free, S.open, S.events], h: squeeze(S.h), g: squeeze(S.g), k: squeeze(S.k), lv: squeeze(S.lv), c: squeeze(S.c), n: squeeze(S.n), tax: S.tax, laws: S.laws, loans: S.loans, gate: S.gate, ban: S.ban, hist: S.hist.slice(-240), rank: S.rank, best: S.best, now: S.now, film: S.film.map(v => v.toString(36)).join() });
  return S;
}
// Makes a city out of a saved one. Everything that comes in is checked, because saves can be broken or come from a link.
function load(o) {
  const num = (v, a, b, or) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : or; if (!o || typeof o !== 'object') return null; const N = num(o.N, 16, 96, 0) | 0; if (!N || typeof o.h !== 'string' || typeof o.k !== 'string') return null; const S = City(N, num(o.seed, 0, 4e9, 1));
  for (const q of ['h', 'g', 'k', 'lv', 'c', 'n']) unsqueeze(o[q], S[q]); S.r = num(o.r, -4e9, 4e9, 1) | 0; S.t = num(o.t, 0, 1e9, 0) | 0; S.money = num(o.m, -1e7, 1e9, 5000);
  [S.free, S.open, S.events] = Array.isArray(o.f) ? o.f.map(Boolean) : [false, false, true]; for (const id in S.tax) S.tax[id] = num(o.tax && o.tax[id], 0, 20, 9); for (const id in LAWS) if (o.laws && o.laws[id] === true) S.laws[id] = true;
  for (let i = 0; i < S.A; i++) { const d = T[S.k[i]]; if (!d) { S.k[i] = 0; continue; } if (S.h[i] > 7) S.h[i] = 7; if (S.lv[i] && (!d.zone || S.lv[i] >= d.caps.length)) S.lv[i] = 0; if (d.size > 1) { const p = S.org(i), s = d.size; if (p < 0 || S.k[p] !== S.k[i] || S.c[p] || (p % N) + s > N) S.k[i] = 0; } if (S.k[i] === K.home) S.n[i] = Math.min(S.n[i], d.caps[S.lv[i]]); else S.n[i] = 0; }
  S.gate = (Array.isArray(o.gate) ? o.gate : []).filter(i => Number.isInteger(i) && i >= 0 && i < S.A).slice(0, 8); S.ban = (Array.isArray(o.ban) ? o.ban : []).filter(id => THINGS[id]); S.loans = (Array.isArray(o.loans) ? o.loans : []).slice(0, 3).map(l => ({ left: num(l && l.left, 0, 60, 0), pay: 300 }));
  S.hist = (Array.isArray(o.hist) ? o.hist : []).filter(a => Array.isArray(a) && a.length === 5 && a.every(v => typeof v === 'number')); S.rank = num(o.rank, 0, RANKS.length - 1, 0) | 0; S.best = num(o.best, 0, 1e6, 0); if (o.now && S.EVENTS[o.now.id]) S.now = { id: o.now.id, left: num(o.now.left, 1, 6, 1) }; if (typeof o.film === 'string' && o.film) S.film = o.film.split(',').map(v => parseInt(v, 36) || 0);
  S.fresh(); S.out.length = 0; return S;
}
if (typeof module !== 'undefined') module.exports = { City, load, THINGS, LIST, K, T, LAWS, RANKS, MONTH, NEED, squeeze, unsqueeze, clamp };
