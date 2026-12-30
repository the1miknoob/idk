'use strict';
/* Landia: you painted something, and the world adapts. New rivers, weather and forests, but cities, countries and names stay as far as they can.
   It always starts from the untouched world, so the same strokes give the same world again. */
(G => {
const L = G.Landia, { W, H, N, NB } = L; let base = null, key = '';
L.world = (seed, o, strokes, tell = () => {}) => {
  const k = JSON.stringify([seed, o]); if (key !== k) { tell('plates'); const raw = L.rawLand(seed, o); tell('rain'); const w = L.finishLand(copy(raw), o); if (!strokes.length) tell('land', w); tell('people'); L.people(w, o); base = { raw, w }; key = k; }
  return strokes.length ? L.refit(base, o, strokes) : base.w;
};
const copy = r => ({ ...r, h: r.h.slice(), cause: r.cause.slice(), water: new Uint8Array(N), lev: new Float32Array(N), down: new Int32Array(N).fill(-1), order: new Int32Array(N) });
L.refit = ({ raw, w }, o, strokes) => {
  const n = copy(raw); L.paint(n, strokes); L.finishLand(n, o); const old = w.cities; for (const k of ['years', 'magic', 'peoples', 'firsts', 'wars', 'rulers', 'countries', 'builds', 'events', 'log', 'now', 'snaps', 'pop']) n[k] = w[k];
  L.sites(n, L.rng(1)); const full = new Set(), dry = c => { if (n.water[c]) return false; let k = 0; for (const d of NB) if (!n.water[c + d]) k++; return k > 4; };
  n.cities = old.map(c0 => { const c = { ...c0, gone: false }; let best = -1, bd = 99; if (dry(c.c) && !full.has(c.c)) best = c.c; else for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = c.c + y * W + x, q = x * x + y * y; if (q < bd && d > W * 3 && d < N - W * 3 && !full.has(d) && dry(d)) { bd = q; best = d; } } if (best < 0) c.gone = true; else { full.add(best); c.c = best; L.siteInfo(n, c); } return c; }); L.provinces(n, n.cities); for (const c of n.cities) if (c.gone) { c.n = c.hab = 0; c.river = c.lake = -1; }
  // names stay with the thing that covers most of the old one; new things get new names
  const used = new Set(); for (const l of [w.cities, w.countries, w.rivers, w.lakes, w.seas, w.ranges, w.fires, w.sands, w.woods, w.lands, w.sights, w.peoples]) for (const q of l) if (q.name) used.add(L.plain(q.name));
  const lang = c => { const x = c % W, y = Math.floor(c / W); let b = old[0], bd = 1e9; for (const s of old) { const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y); if (d < bd) { bd = d; b = s; } } return w.peoples[b.people].lang; };
  const keep = (list, id, was, wid, nouns, mods, ok) => { const cnt = list.map(() => new Map()), took = new Set(); for (let c = 0; c < N; c++) if (id[c] >= 0 && wid[c] >= 0) { const m = cnt[id[c]]; m.set(wid[c], (m.get(wid[c]) || 0) + 1); } list.forEach((q, i) => { let b = -1, bv = 0; for (const [k, v] of cnt[i]) if (v > bv && !took.has(k)) { bv = v; b = k; } if (b >= 0 && was[b].name && bv * 4 > Math.min(was[b].n || 9, 40)) { took.add(b); q.uid = b; q.name = was[b].name; q.mean = was[b].mean; } else { const c = q.c >= 0 ? q.c : q.cells ? q.cells[0] : Math.floor(q.y) * W + Math.floor(q.x); q.uid = 1000 + c; if (ok(q)) Object.assign(q, L.place(lang(c), L.rng(L.hash(w.S, 'new', c, nouns[0])), used, nouns, mods)); } }); };
  const M = 'new young bright big small lucky blue green white happy brave lost golden silver singing'.split(' ').filter(m => L.MODS.includes(m)); keep(n.lands, n.landId, w.lands, w.landId, ['island', 'land'], M, q => q.n > 25); keep(n.seas, n.seaId, w.seas, w.seaId, ['sea'], M, () => true); keep(n.ranges, n.rangeId, w.ranges, w.rangeId, ['mountain'], M, () => true); keep(n.lakes, n.lake, w.lakes, w.lake, ['lake'], M, () => true); keep(n.woods, n.woodId, w.woods, w.woodId, ['forest'], M, q => q.n > 110); keep(n.sands, n.sandId, w.sands, w.sandId, ['desert'], M, () => true); keep(n.rivers, n.river, w.rivers, w.river, ['river'], M, q => q.cells.length > 6);
  n.lands0 = w.lands; n.fires = w.fires.map(f => ({ ...f, gone: !!n.water[f.c] || n.h[f.c] < 200, h: Math.floor(n.h[f.c]) })); n.sights = w.sights.map(s => ({ ...s, gone: n.water[s.c] === 1 || (n.water[s.c] === 2) !== (s.k === 'monster') })); L.roads(n); return n;
};
// the fastest way from one place to another, by land and sea (in days)
const heap = new L.Heap(N * 4);
L.way = (w, a, b, y) => {
  const cost = new Float32Array(N).fill(1e9), back = new Int32Array(N).fill(-1), done = new Uint8Array(N), road = new Uint8Array(N); for (const r of w.roads) if (r.y <= y) for (const c of r.cells) road[c] = 1; heap.n = 0; cost[a] = 0; heap.push(0, a);
  while (heap.n) { const c = heap.pop(); if (done[c]) continue; done[c] = 1; if (c === b) break; const x = c % W, yy = (c - x) / W; for (let k = 0; k < 8; k++) { let X = x + (NB[k] === 1 || NB[k] === W + 1 || NB[k] === -W + 1 ? 1 : NB[k] === -1 || NB[k] === W - 1 || NB[k] === -W - 1 ? -1 : 0), Y = yy + (NB[k] > 1 ? 1 : NB[k] < -1 ? -1 : 0); if (Y < 0 || Y >= H) continue; X = (X + W) % W; const d = Y * W + X; if (done[d]) continue; const l = k > 3 ? 1.4142 : 1, wet = w.water[d] > 0, was = w.water[c] > 0; const q = cost[c] + (wet ? .34 * l : 1.55 * L.step(w, c, d, k) * (road[d] ? .55 : 1)) + (wet !== was ? 1.5 : 0); if (q < cost[d]) { cost[d] = q; back[d] = c; heap.push(q, d); } } }
  const path = []; let sea = 0, land = 0, foot = 0; for (let c = b; c >= 0; c = back[c]) { path.push(c); const p = back[c]; if (p >= 0) { const d = Math.abs(c - p), l = (d === 1 || d === W || d === W - 1 && c % W + p % W === W - 1 ? 1 : 1.4142) * L.KM; if (w.water[c]) sea += l; else { land += l; foot += cost[c] - cost[p]; } } if (path.length > N) break; } return { path: path.reverse(), days: cost[b], sea, land, foot };
};
if (typeof module !== 'undefined') module.exports = L;
})(typeof globalThis !== 'undefined' ? globalThis : self);
