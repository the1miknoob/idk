// World Watch: the globe. A round block, drawn on a canvas from the shapes of the countries: nothing but math, so it also works without internet.
const Globe = (() => {
  'use strict';
  const RAD = Math.PI / 180, { dot } = Geo, TAU = Math.PI * 2;
  const G = { lat: 24, lon: 12, z: 1, w: 0, h: 0, cx: 0, cy: 0, R: 0, pins: [], lines: [], marks: {}, stripes: {}, ghost: null, labels: true, night: true, borders: true, plain: false, when: null, spin: false, aim: false, onTap: null, onView: null, sel: null, ready: false };
  // ✏️ EDIT: the colors of the continents (three shades each, so neighbors look different), of the sea and of the sky
  const LIGHT = { sea: '#4aa9ee', edge: '#2b78bd', ring: 'rgba(120,190,245,.35)', grid: 'rgba(255,255,255,.28)', line: 'rgba(255,255,255,.85)', side: 'rgba(22,70,125,.45)', night: 'rgba(9,16,58,.135)', text: '#10213f', halo: 'rgba(255,255,255,.85)', mark: '#ffc93c', dot: '#ffffff',
    af: ['#f7c652', '#f2b83a', '#fad375'], eu: ['#a692f4', '#9680ec', '#b6a5f8'], as: ['#f7907f', '#f07d6b', '#fba595'], na: ['#74d184', '#5fc572', '#8bdc98'], sa: ['#45c9b0', '#2fbca1', '#64d6c0'], oc: ['#f59ac6', '#ef86b8', '#f9afd3'], an: ['#f2f7fd', '#f2f7fd', '#f2f7fd'] };
  const DARK = { ...LIGHT, sea: '#22579c', edge: '#143a6e', ring: 'rgba(80,140,235,.2)', grid: 'rgba(255,255,255,.13)', line: 'rgba(9,18,48,.6)', side: 'rgba(5,14,42,.55)', night: 'rgba(3,6,28,.18)', text: '#ffffff', halo: 'rgba(8,16,44,.75)',
    af: ['#dcab42', '#cf9c30', '#e4b85a'], eu: ['#8d79e2', '#7e69d6', '#9d8bea'], as: ['#df7a6a', '#d26a59', '#e78d7e'], na: ['#58b56a', '#49a65b', '#6bc17b'], sa: ['#33ad96', '#259d86', '#4abaa5'], oc: ['#da7fab', '#cd6f9c', '#e492b9'], an: ['#cfdbea', '#cfdbea', '#cfdbea'] };
  let C = LIGHT, dark = false, cv, ov, g, o, dpr = 1, coarse = null, fine = null, dirty = true, inset = { t: 0, r: 0, b: 0, l: 0 }, F = Geo.frame(24, 12);
  const calm = () => window.GS && GS.calm();

  // ---- the shapes: arcs (lines between two countries are only there once) and pieces of land made of them ----
  function build(arcs, shapes) {
    let n = 0; const start = new Int32Array(arcs.length + 1); arcs.forEach((a, i) => { start[i] = n; n += a.length; }); start[arcs.length] = n;
    const P = new Float32Array(n * 3); let k = 0; arcs.forEach(a => a.forEach(p => { const v = Geo.vec(p[1], p[0]); P[k++] = v[0]; P[k++] = v[1]; P[k++] = v[2]; }));
    const L = { arcs, start, P, X: new Float32Array(n), Y: new Float32Array(n), Z: new Float32Array(n), seen: new Int32Array(arcs.length), stamp: 0, polys: [], line: new Uint8Array(arcs.length) }, owner = {};
    shapes.forEach((s, si) => s.polys.forEach(rings => {
      const m = [0, 0, 0]; let c = 0; rings[0].forEach(a => { const q = a < 0 ? ~a : a; for (let i = start[q]; i < start[q + 1]; i++, c++) { m[0] += P[i * 3]; m[1] += P[i * 3 + 1]; m[2] += P[i * 3 + 2]; } });
      const len = Math.hypot(...m) || 1, mid = m.map(v => v / len); let r = 1; rings[0].forEach(a => { const q = a < 0 ? ~a : a; for (let i = start[q]; i < start[q + 1]; i++) r = Math.min(r, mid[0] * P[i * 3] + mid[1] * P[i * 3 + 1] + mid[2] * P[i * 3 + 2]); });
      rings.flat().forEach(a => { const q = a < 0 ? ~a : a, old = owner[q]; owner[q] = s.cc; if (old && old !== s.cc) L.line[q] = [old, s.cc].some(x => Lands.by[x] && Lands.by[x].other) ? 2 : 1; });
      const land = Lands.by[s.cc]; L.polys.push({ cc: s.cc, rings, mid, r: Math.acos(Math.max(-1, r)), n: c, tint: (land ? land.cont : 'an') + si % 3 });
    }));
    const groups = {}; L.polys.forEach(p => (groups[p.tint] = groups[p.tint] || []).push(p)); L.groups = Object.entries(groups);
    return L;
  }
  function setLand(topo) {   // the small map of the site
    const { scale: s, translate: t } = topo.transform, arcs = topo.arcs.map(a => { let x = 0, y = 0; return a.map(d => { x += d[0]; y += d[1]; return [x * s[0] + t[0], y * s[1] + t[1]]; }); });
    coarse = build(arcs, topo.objects.countries.geometries.map(q => ({ cc: (Lands.byMap[q.properties.name] || {}).cc || q.properties.name, polys: q.type === 'Polygon' ? [q.arcs] : q.arcs })));
    middles(); G.ready = true; draw();
  }
  function setFine(j) {   // the finer shapes that Quizberry uses; for looking closer
    const arcs = j.arcs.map(a => { let x = 0, y = 0, i = 0; const out = [], num = () => { let r = 0, sh = 0, c; do { c = a.charCodeAt(i++) - 63; r |= (c & 31) << sh; sh += 5; } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < a.length) { x += num(); y += num(); out.push([x / 100, y / 100]); } return out; });
    const shapes = Object.entries(j.c).map(([cc, polys]) => ({ cc, polys }));
    j.o.forEach(poly => { const a = poly[0][0], p = arcs[a < 0 ? ~a : a][0]; shapes.push({ cc: guess(p[1], p[0]), polys: [poly] }); });
    const old = coarse; fine = build(arcs, shapes); const tint = {}; old.polys.forEach(p => tint[p.cc] = p.tint); fine.polys.forEach(p => { if (tint[p.cc]) p.tint = tint[p.cc]; });
    const groups = {}; fine.polys.forEach(p => (groups[p.tint] = groups[p.tint] || []).push(p)); fine.groups = Object.entries(groups); fine.polys.forEach(p => { if (!Lands.by[p.cc]) p.cc = ''; }); draw();
  }
  const guess = (lat, lon) => { for (const cc of ['TW', 'XK', 'EH', 'XC', 'XS', 'FK', 'GL', 'NC', 'PR', 'TF', 'AQ']) for (const p of coarse.polys) if (p.cc === cc && Math.acos(Math.min(1, dot(p.mid, Geo.vec(lat, lon)))) < p.r + .02) return cc; return ''; };
  const levels = () => fine || coarse;
  const ringLL = (L, ring) => { const out = []; ring.forEach(a => { const pts = L.arcs[a < 0 ? ~a : a], q = a < 0 ? pts.slice().reverse() : pts; for (let i = out.length ? 1 : 0; i < q.length; i++) out.push(q[i]); }); return out; };
  function polysOf(cc, best = true) { const L = best ? levels() : coarse; let l = L.polys.filter(p => p.cc === cc); if (!l.length && L !== coarse) l = coarse.polys.filter(p => p.cc === cc); const M = l.length && L.polys.includes(l[0]) ? L : coarse; return l.map(p => ({ ...p, ll: p.rings.map(r => ringLL(M, r)) })); }
  const mids = {};   // the middle of every country's biggest piece: for labels and flights
  function middles() {
    coarse.polys.forEach(p => { if (!mids[p.cc] || p.r > mids[p.cc].r) mids[p.cc] = { r: p.r, p }; });
    Object.entries(mids).forEach(([cc, m]) => {
      const ring = ringLL(coarse, m.p.rings[0]), c = Geo.ll(m.p.mid), lat = c[0], xs = [];   // the widest stretch of land across the middle
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const x1 = Geo.wrap(ring[j][0] - c[1]), x2 = x1 + Geo.wrap(ring[i][0] - ring[j][0]), y1 = ring[j][1], y2 = ring[i][1]; if ((y1 > lat) !== (y2 > lat)) xs.push(x1 + (lat - y1) / (y2 - y1) * (x2 - x1)); }
      xs.sort((a, b) => a - b); let w = -1, x = 0; for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > w) { w = xs[i + 1] - xs[i]; x = (xs[i] + xs[i + 1]) / 2; }
      m.at = cc === 'AQ' ? [-82, 40] : [lat, Geo.wrap(c[1] + x)]; m.v = Geo.vec(...m.at); m.w = Math.max(w, 1) * Math.cos(lat * RAD) * RAD;
    });
    Lands.all.forEach(l => { if (!mids[l.cc]) mids[l.cc] = { r: .004, w: .004, at: l.at, v: Geo.vec(...l.at), tiny: true }; });
  }
  const middle = cc => mids[cc] ? mids[cc].at : Lands.by[cc] ? Lands.by[cc].at : [0, 0];
  const zoomFor = cc => Math.max(1.15, Math.min(9, .4 / Math.max(.045, mids[cc] ? mids[cc].r : .1)));   // so that a country fills the picture nicely

  function pick(lat, lon) {   // which country is there?
    const v = Geo.vec(lat, lon); for (const L of fine ? [fine, coarse] : [coarse]) for (const p of L.polys) if (p.cc && dot(p.mid, v) >= Math.cos(p.r + .002) && Geo.inside(p.box = p.box || ringLL(L, p.rings[0]), lat, lon) && !p.rings.slice(1).some(r => Geo.inside(ringLL(L, r), lat, lon))) return p.cc;
    return null;
  }

  function nearLand(lat, lon) { let cc = pick(lat, lon); for (const d of [.5, 1.2]) for (let i = 0; i < 8 && !cc; i++) cc = pick(Math.max(-89, Math.min(89, lat + Math.sin(i * .785) * d)), Geo.wrap(lon + Math.cos(i * .785) * d / Math.max(.2, Math.cos(lat * RAD)))); return cc; }   // on the beach still counts as land

  // ---- looking ----
  const free = () => ({ w: Math.max(120, G.w - inset.l - inset.r), h: Math.max(120, G.h - inset.t - inset.b) });
  const want = () => { const f = free(); return { x: inset.l + f.w / 2, y: inset.t + f.h / 2, r: Math.min(f.w, f.h) / 2 * .88 }; };
  let R0 = 100, flight = null, vel = null, last = 0;
  function size() {
    const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); G.w = r.width; G.h = r.height;
    [cv, ov].forEach(c => { c.width = Math.round(G.w * dpr); c.height = Math.round(G.h * dpr); }); const w = want(); G.cx = w.x; G.cy = w.y; R0 = w.r; draw();
  }
  function room(i) { inset = { t: 0, r: 0, b: 0, l: 0, ...i }; if (!G.w) return; if (calm()) { const w = want(); G.cx = w.x; G.cy = w.y; R0 = w.r; } draw(); }
  const xy = (lat, lon) => { const v = Geo.vec(lat, lon); return [G.cx + dot(v, F.e) * G.R, G.cy - dot(v, F.n) * G.R, dot(v, F.c)]; };
  function at(x, y) { const a = (x - G.cx) / G.R, b = (G.cy - y) / G.R, q = a * a + b * b; if (q > 1) return null; const c = Math.sqrt(1 - q); return Geo.ll([0, 1, 2].map(i => F.e[i] * a + F.n[i] * b + F.c[i] * c)); }
  const draw = () => { dirty = true; wake(); };
  const setView = (lat, lon, z = G.z) => { G.lat = Math.max(-86, Math.min(86, lat)); G.lon = Geo.wrap(lon); G.z = Math.max(.75, Math.min(16, z)); draw(); };
  function stop() { vel = null; G.spin = false; if (flight) { const f = flight; flight = null; f.done(false); } }
  function fly(lat, lon, z = G.z, ms = 0) {   // turn to a place; the promise says if it got there
    stop(); lat = Math.max(-84, Math.min(84, lat)); if (calm() || document.hidden) { setView(lat, lon, z); return Promise.resolve(true); }
    const a = [G.lat, G.lon], d = Geo.angle(a, [lat, lon]);
    return new Promise(done => { flight = { a, b: [lat, lon], z0: G.z, z1: z, hump: Math.min(.55, d * .32) * (Math.max(G.z, z) > 1.3 ? 1 : .25), t0: performance.now(), T: ms || 520 + 950 * Math.min(1, d / 1.8), done }; wake(); });
  }

  // ---- drawing ----
  function arcXY(L, k) {
    if (L.seen[k] === L.stamp) return; L.seen[k] = L.stamp; const { P, X, Y, Z } = L, { e, n, c } = F, R = G.R;
    for (let i = L.start[k], j = i * 3, z = L.start[k + 1]; i < z; i++, j += 3) { const a = P[j], b = P[j + 1], d = P[j + 2]; Z[i] = a * c[0] + b * c[1] + d * c[2]; X[i] = G.cx + (a * e[0] + b * e[1]) * R; Y[i] = G.cy - (a * n[0] + b * n[1] + d * n[2]) * R; }
  }
  const step = (x, a, b) => { let d = b - a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const n = Math.ceil(Math.abs(d) / .12); for (let i = 1; i <= n; i++) x.lineTo(G.cx + Math.cos(a + d * i / n) * G.R, G.cy + Math.sin(a + d * i / n) * G.R); };
  function ringPath(x, L, ring) {   // what's behind the globe slides along its edge
    let on = false, px = 0, py = 0, hid = false, ha = 0; const { X, Y, Z } = L;
    for (const q of ring) {
      const back = q < 0, k = back ? ~q : q, s = L.start[k], t = L.start[k + 1]; arcXY(L, k);
      for (let i = back ? t - 1 : s, end = back ? s - 1 : t, d = back ? -1 : 1; i !== end; i += d) {
        if (Z[i] >= 0) { const u = X[i], v = Y[i]; if (hid) { step(x, ha, Math.atan2(v - G.cy, u - G.cx)); hid = false; } else if (on && Math.abs(u - px) + Math.abs(v - py) < .8) continue; on ? x.lineTo(u, v) : x.moveTo(u, v); on = true; px = u; py = v; }
        else { const a = Math.atan2(Y[i] - G.cy, X[i] - G.cx); if (!on) x.moveTo(G.cx + Math.cos(a) * G.R, G.cy + Math.sin(a) * G.R); else if (hid) step(x, ha, a); else x.lineTo(G.cx + Math.cos(a) * G.R, G.cy + Math.sin(a) * G.R); on = hid = true; ha = a; }
      }
    }
    if (on) x.closePath();
  }
  function cap(x, v, r) {   // the path around everything closer than r to a place. (The night is such a cap around the point opposite of the sun.)
    const u0 = Math.abs(v[2]) < .9 ? [0, 0, 1] : [1, 0, 0], q = dot(u0, v), u1 = u0.map((a, i) => a - v[i] * q), l = Math.hypot(...u1), u = u1.map(a => a / l), w = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    const cr = Math.cos(r), sr = Math.sin(r), A = dot(v, F.c) * cr, a = dot(u, F.c) * sr, b = dot(w, F.c) * sr, H = Math.hypot(a, b), pt = t => { const p = [0, 1, 2].map(i => v[i] * cr + (u[i] * Math.cos(t) + w[i] * Math.sin(t)) * sr); return [G.cx + dot(p, F.e) * G.R, G.cy - dot(p, F.n) * G.R]; };
    if (H <= Math.abs(A)) { if (A > 0) { for (let i = 0; i < 72; i++) x[i ? 'lineTo' : 'moveTo'](...pt(i / 72 * TAU)); x.closePath(); return true; } if (dot(v, F.c) > cr) { x.moveTo(G.cx + G.R, G.cy); x.arc(G.cx, G.cy, G.R, 0, TAU); return true; } return false; }
    const m = Math.atan2(b, a), h = Math.acos(-A / H); let p, first; for (let i = 0; i <= 60; i++) { p = pt(m - h + 2 * h * i / 60); if (!i) first = p; x[i ? 'lineTo' : 'moveTo'](...p); }
    const a1 = Math.atan2(p[1] - G.cy, p[0] - G.cx), a0 = Math.atan2(first[1] - G.cy, first[0] - G.cx), way = ((a0 - a1) % TAU + TAU) % TAU, mid = a1 + way / 2, edge = [0, 1, 2].map(i => F.e[i] * Math.cos(mid) - F.n[i] * Math.sin(mid));
    x.arc(G.cx, G.cy, G.R, a1, a0, dot(edge, v) <= cr); x.closePath(); return true;
  }
  let hatch = {};
  function stripes(color) { if (hatch[color]) return hatch[color]; const c = document.createElement('canvas'), s = c.width = c.height = Math.round(9 * dpr), x = c.getContext('2d'); x.strokeStyle = color; x.lineWidth = 2.6 * dpr; for (const d of [-s, 0, s]) { x.beginPath(); x.moveTo(d - 2, s + 2); x.lineTo(d + s + 2, -2); x.stroke(); } return hatch[color] = g.createPattern(c, 'repeat'); }
  const stars = Array.from({ length: 90 }, (_, i) => { const r = Geo.dice(i * 77 + 5); return [r(), r(), r() < .2 ? 2.4 : 1.4, .35 + r() * .5]; });

  function base() {
    let glow = null;
    const L = fine && G.z > 1.9 ? fine : coarse, far = Math.hypot(Math.max(G.cx, G.w - G.cx), Math.max(G.cy, G.h - G.cy)), reach = far >= G.R ? Math.PI / 2 : Math.asin(far / G.R);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, G.w, G.h);
    if (dark) { g.fillStyle = '#fff'; stars.forEach(s => { g.globalAlpha = s[3]; g.fillRect((((s[0] - G.lon / 900) % 1 + 1) % 1) * G.w, ((s[1] + G.lat / 900) % 1 + 1) % 1 * G.h, s[2], s[2]); }); g.globalAlpha = 1; }
    const disc = (r, dy, color) => { g.fillStyle = color; g.beginPath(); g.arc(G.cx, G.cy + dy, r, 0, TAU); g.fill(); };
    if (far > G.R) { disc(G.R * 1.09, 0, C.ring); disc(G.R * 1.045, 0, C.ring); disc(G.R, Math.min(12, G.R * .045), C.edge); }
    disc(G.R, 0, C.sea); g.save(); g.beginPath(); g.arc(G.cx, G.cy, G.R, 0, TAU); g.clip();
    // lines of latitude and longitude
    g.strokeStyle = C.grid; g.lineWidth = 1; g.beginPath(); const line = f => { let on = false; for (let i = 0; i <= 72; i++) { const p = f(i / 72), q = xy(p[0], p[1]); if (q[2] < 0) { on = false; continue; } on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); on = true; } };
    for (let a = -60; a <= 60; a += 30) line(t => [a, t * 360]); for (let b = 0; b < 360; b += 30) line(t => [t * 160 - 80, b]); g.stroke();
    if (L) {
      L.stamp++; const cr = p => dot(p.mid, F.c) >= Math.cos(Math.min(Math.PI, reach + p.r)), tiny = p => p.r * G.R < .7, seen = L.groups.map(([t, l]) => [t, l.filter(p => cr(p) && !tiny(p))]);
      const all = list => { g.beginPath(); list.forEach(p => p.rings.forEach(r => ringPath(g, L, r))); };
      const deep = Math.min(5, 2 + G.R / 260); g.save(); g.translate(0, deep); g.fillStyle = C.side; all(seen.flatMap(s => s[1])); g.fill('evenodd'); g.restore();   // land is a block: it has a side
      seen.forEach(([t, l]) => { g.fillStyle = G.plain ? C.na[+t[2]] : C[t.slice(0, 2)][+t[2]]; all(l.filter(p => !G.marks[p.cc])); g.fill('evenodd'); });
      glow = () => { L.stamp += 0; const special = Object.keys(G.marks); if (special.length) seen.forEach(s => s[1].forEach(p => { if (G.marks[p.cc]) { g.fillStyle = G.marks[p.cc]; all([p]); g.fill('evenodd'); } }));
      const s = G.sel && G.marks[G.sel] && seen.flatMap(q => q[1].filter(p => p.cc === G.sel)); if (s && s.length) { all(s); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke(); } };
      if (Object.keys(G.stripes).length) seen.forEach(s => s[1].forEach(p => { const c = G.stripes[p.cc]; if (c) { g.fillStyle = stripes(c); all([p]); g.fill('evenodd'); } }));
      if (G.borders) {
        for (const kind of [1, 2]) { g.beginPath(); g.setLineDash(kind === 2 ? [4, 3] : []); let any = false;
          for (let k = 0; k < L.line.length; k++) { if (L.line[k] !== kind || L.seen[k] !== L.stamp) continue; let on = false, px = 0, py = 0; for (let i = L.start[k]; i < L.start[k + 1]; i++) { if (L.Z[i] < 0) { on = false; continue; } const x = L.X[i], y = L.Y[i]; if (on && i < L.start[k + 1] - 1 && Math.abs(x - px) + Math.abs(y - py) < 1) continue; on ? g.lineTo(x, y) : g.moveTo(x, y); on = any = true; px = x; py = y; } }
          if (any) { g.strokeStyle = C.line; g.lineWidth = Math.min(1.6, .7 + G.z * .12); g.stroke(); } }
        g.setLineDash([]);
        if (G.z > 2.4 && dot(Geo.vec(45.3, 34.4), F.c) > 0) { g.beginPath(); Lands.CRIMEA.ring.forEach((p, i) => { const q = xy(p[1], p[0]); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); g.setLineDash([4, 3]); g.strokeStyle = C.line; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
      }
    }
    if (G.night) {
      const sun = Geo.sun(G.when || Date.now()), anti = Geo.vec(-sun[0], sun[1] + 180); g.fillStyle = C.night; [89.2, 84, 78].forEach(r => { g.beginPath(); if (cap(g, anti, r * RAD)) g.fill(); });
      g.fillStyle = '#ffe9a0'; const sv = Geo.vec(sun[0], sun[1]); lights.forEach(l => { if (dot(l.v, sv) > -.09 || dot(l.v, F.c) < .05) return; const x = G.cx + dot(l.v, F.e) * G.R, y = G.cy - dot(l.v, F.n) * G.R, s = (l.big ? 2.4 : 1.7) * Math.min(1.7, .8 + G.z * .14); if (x < 0 || y < 0 || x > G.w || y > G.h) return; g.globalAlpha = .28; g.fillRect(x - s * 1.4, y - s * 1.4, s * 2.8, s * 2.8); g.globalAlpha = 1; g.fillRect(x - s / 2, y - s / 2, s, s); });
    }
    if (glow) glow(); if (G.ghost) ghost();
    if (G.labels && L) names();
    g.restore();
  }
  let lights = [];
  function names() {
    const taken = []; let n = 0; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.fillStyle = C.text; g.strokeStyle = C.halo; g.lineWidth = 3;
    if (G.z > 1.9) for (const l of Lands.all) { const m = mids[l.cc]; if (!m || !m.tiny || dot(m.v, F.c) < .05) continue; const x = G.cx + dot(m.v, F.e) * G.R, y = G.cy - dot(m.v, F.n) * G.R; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fillStyle = C[l.cont][1]; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
    g.fillStyle = C.text; g.strokeStyle = C.halo; g.lineWidth = 3;
    for (const l of byArea) {
      const m = mids[l.cc]; if (!m || dot(m.v, F.c) < .25 || n > 46) continue; const px = m.w * G.R, name = l.name.replace(/^The /, ''), s = Math.max(10.5, Math.min(17, px / name.length * 1.5)); if (px < (m.tiny ? .1 : name.length * 5.2) || (m.tiny && G.z < 6)) continue;
      let x = G.cx + dot(m.v, F.e) * G.R; const y = G.cy - dot(m.v, F.n) * G.R + (m.tiny ? 13 : 0); if (x < -30 || y < 0 || x > G.w + 30 || y > G.h) continue; const w = name.length * s * .56;
      const half = Math.sqrt(Math.max(0, G.R * G.R - (y - G.cy) ** 2)), low = Math.max(G.cx - half, 0) + w / 2 + 5, high = Math.min(G.cx + half, G.w) - w / 2 - 5, was = x; x = Math.max(low, Math.min(high, x)); if (low > high || Math.abs(x - was) > w * .4) continue;   // (at the edge a name slides inward, so that it isn't cut)
      if (taken.some(t => Math.abs(t[0] - x) < (t[2] + w) / 2 && Math.abs(t[1] - y) < s + 2)) continue;
      taken.push([x, y, w]); n++; g.font = `600 ${s.toFixed(1)}px Rubik, sans-serif`; g.strokeText(name, x, y); g.fillText(name, x, y);
    }
  }
  let byArea = [];
  function ghost() {   // a country carried somewhere else, at its true size
    const h = G.ghost, from = Geo.frame(...middle(h.cc)), to = Geo.frame(h.lat, h.lon); h.polys = h.polys || polysOf(h.cc); g.beginPath();
    h.polys.forEach(p => p.ll.forEach(r => { let on = false; r.forEach((q, i) => { if (i && i < r.length - 1 && r.length > 400 && i % 2) return; let v = Geo.move(Geo.vec(q[1], q[0]), from, to), x = dot(v, F.e), y = dot(v, F.n); if (dot(v, F.c) < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } g[on ? 'lineTo' : 'moveTo'](G.cx + x * G.R, G.cy - y * G.R); on = true; }); g.closePath(); }));
    g.fillStyle = h.color || 'rgba(21,87,255,.62)'; g.fill('evenodd'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
  }
  function box(x, y, s, color) { const r = s * .3; o.fillStyle = 'rgba(10,18,48,.55)'; o.beginPath(); o.roundRect(x - s / 2, y - s / 2 + 3, s, s, r); o.fill(); o.fillStyle = color; o.beginPath(); o.roundRect(x - s / 2, y - s / 2, s, s, r); o.fill(); o.lineWidth = 1.6; o.strokeStyle = '#fff'; o.stroke(); }
  function over(now) {
    o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, G.w, G.h); let moving = false;
    G.lines.forEach(l => { o.beginPath(); let on = false; l.pts.forEach((p, i) => { const go = q => { const s = xy(q[0], q[1]); if (s[2] < 0) { on = false; return; } on ? o.lineTo(s[0], s[1]) : o.moveTo(s[0], s[1]); on = true; }; if (i && l.arc !== false) { const a = l.pts[i - 1], n = Math.ceil(Geo.angle(a, p) / .05); for (let k = 1; k < n; k++) go(Geo.along(a, p, k / n)); } go(p); }); o.setLineDash(l.dash || []); o.lineCap = o.lineJoin = 'round'; o.strokeStyle = 'rgba(10,18,48,.4)'; o.lineWidth = (l.width || 3) + 2; o.stroke(); o.strokeStyle = l.color || '#fff'; o.lineWidth = l.width || 3; o.stroke(); }); o.setLineDash([]);
    const shown = []; G.pins.slice().sort((a, b) => (b.top || 0) - (a.top || 0)).forEach(p => { const s = xy(p.lat, p.lon); p.sx = -99; if (s[2] < .04 || s[0] < -20 || s[1] < -20 || s[0] > G.w + 20 || s[1] > G.h + 20) return; p.sx = s[0]; p.sy = s[1]; p.small = p.kind === 'block' && p !== G.pin && shown.some(q => q.kind === 'block' && !q.small && Math.hypot(q.sx - p.sx, q.sy - p.sy) < 21); shown.push(p); });
    shown.reverse().forEach(p => {
      const x = p.sx, y = p.sy, big = p === G.pin;
      if (p.pulse && !calm()) { moving = true; const t = (now / 1700 + (p.lat % 1)) % 1; o.globalAlpha = 1 - t; o.strokeStyle = p.color; o.lineWidth = 2.5; o.beginPath(); o.arc(x, y, (p.r || 8) + t * 20, 0, TAU); o.stroke(); o.globalAlpha = 1; }
      if (p.kind === 'ring') { o.beginPath(); o.arc(x, y, p.r, 0, TAU); o.globalAlpha = .5; o.fillStyle = p.color; o.fill(); o.globalAlpha = 1; o.lineWidth = 1.8; o.strokeStyle = '#fff'; o.stroke(); }
      else if (p.kind === 'dot' || p.small) { o.beginPath(); o.arc(x, y, p.r && !p.small ? p.r : 4.5, 0, TAU); o.fillStyle = p.color; o.fill(); o.lineWidth = 1.5; o.strokeStyle = '#fff'; o.stroke(); }
      else { const s = big ? 32 : p.size || 24; box(x, y, s, p.color); o.fillStyle = p.ink || '#fff'; o.font = `600 ${s * .6}px "Site Icons", Rubik, sans-serif`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(p.icon, x, y + 1); }
      if (big) { o.lineWidth = 3; o.strokeStyle = '#ffc93c'; o.beginPath(); o.arc(x, y, (p.kind === 'block' ? 21 : (p.r || 5) + 6), 0, TAU); o.stroke(); }
      if (p.label) { o.font = '600 13px Rubik, sans-serif'; const w = o.measureText(p.label).width + 14, tx = Math.max(w / 2 + 4, Math.min(G.w - w / 2 - 4, x)); o.fillStyle = 'rgba(16,24,58,.88)'; o.beginPath(); o.roundRect(tx - w / 2, y + 17, w, 22, 8); o.fill(); o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(p.label, tx, y + 28.5); }
    });
    if (G.aim) { o.strokeStyle = '#ffc93c'; o.lineWidth = 3; o.beginPath(); o.arc(G.cx, G.cy, 13, 0, TAU); o.moveTo(G.cx - 20, G.cy); o.lineTo(G.cx - 7, G.cy); o.moveTo(G.cx + 7, G.cy); o.lineTo(G.cx + 20, G.cy); o.moveTo(G.cx, G.cy - 20); o.lineTo(G.cx, G.cy - 7); o.moveTo(G.cx, G.cy + 7); o.lineTo(G.cx, G.cy + 20); o.stroke(); }
    return moving;
  }

  // ---- the clockwork: it only runs while something changes ----
  let raf = 0; const wake = () => { if (!raf && cv) raf = requestAnimationFrame(tick); };
  function tick(now) {
    raf = 0; if (G.off) return; const dt = Math.min(60, now - (last || now)); last = now; let more = false;
    if (flight) { const f = flight, t = Math.min(1, (now - f.t0) / f.T), s = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, p = Geo.along(f.a, f.b, s); G.lat = Math.max(-86, Math.min(86, p[0])); G.lon = p[1]; G.z = Math.exp(Math.log(f.z0) * (1 - s) + Math.log(f.z1) * s) * (1 - f.hump * Math.sin(Math.PI * s)); dirty = more = true; if (t >= 1) { G.lat = f.b[0]; G.lon = Geo.wrap(f.b[1]); G.z = f.z1; flight = null; f.done(true); } }
    if (vel) { turn(vel[0] * dt, vel[1] * dt); const k = Math.exp(-dt / 240); vel = [vel[0] * k, vel[1] * k]; if (Math.hypot(...vel) < .012) vel = null; else more = true; }
    if (G.spin && !flight && !calm()) { G.lon = Geo.wrap(G.lon - dt * .0045); dirty = more = true; }
    const w = want(); for (const [k, v] of [['cx', w.x], ['cy', w.y]]) if (Math.abs(G[k] - v) > .4) { G[k] += (v - G[k]) * Math.min(1, dt / 110); dirty = more = true; } else G[k] = v; if (Math.abs(R0 - w.r) > .4) { R0 += (w.r - R0) * Math.min(1, dt / 110); dirty = more = true; } else R0 = w.r;
    let pulse = false; if (dirty) { G.R = R0 * G.z; F = Geo.frame(G.lat, G.lon); base(); if (G.onView) G.onView(); }
    pulse = over(now); dirty = false; if (more || pulse) wake(); else last = 0;
  }
  function turn(dx, dy) { G.lon = Geo.wrap(G.lon - dx / (G.R * Math.max(.3, Math.cos(G.lat * RAD))) / RAD); G.lat = Math.max(-86, Math.min(86, G.lat + dy / G.R / RAD)); dirty = true; wake(); }
  function zoom(k, x = G.cx, y = G.cy) { const a = at(x, y); G.z = Math.max(.75, Math.min(16, G.z * k)); G.R = R0 * G.z; const b = a && at(x, y); if (b) { G.lat = Math.max(-86, Math.min(86, G.lat + a[0] - b[0])); G.lon = Geo.wrap(G.lon + Geo.wrap(a[1] - b[1])); } draw(); }

  function hands() {
    const f = new Map(); let moved = 0, t0 = 0, trail = [], pinch = 0, carry = false, mx = 0, my = 0, lastTap = 0; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} const p = pos(e); f.set(e.pointerId, p); stop(); G.aim = false; if (f.size === 1) { moved = 0; t0 = e.timeStamp; trail = [[e.timeStamp, ...p]]; carry = false; if (G.ghost) { const a = at(...p); if (a) { const h = G.ghost, m = xy(h.lat, h.lon); carry = Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.max(34, G.R * mids[h.cc].r * .8) ? [m[0] - p[0], m[1] - p[1]] : false; } } } else moved = 99; if (f.size === 2) { const [a, b] = [...f.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); mx = (a[0] + b[0]) / 2; my = (a[1] + b[1]) / 2; } });
    cv.addEventListener('pointermove', e => {
      const q = f.get(e.pointerId), p = pos(e); if (!q) { if (e.pointerType === 'mouse' && G.onHover) G.onHover(p); return; } f.set(e.pointerId, p);
      if (f.size === 1) { const dx = p[0] - q[0], dy = p[1] - q[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return; if (carry) { const a = at(p[0] + carry[0], p[1] + carry[1]); if (a) { G.ghost.lat = a[0]; G.ghost.lon = a[1]; draw(); if (G.onCarry) G.onCarry(a); } return; } turn(dx, dy); trail.push([e.timeStamp, ...p]); if (trail.length > 6) trail.shift(); }
      else if (f.size === 2) { const [a, b] = [...f.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (pinch > 10) { turn(x - mx, y - my); zoom(d / pinch, x, y); } pinch = d; mx = x; my = y; }
    });
    const up = e => { if (!f.has(e.pointerId)) return; const p = f.get(e.pointerId); f.delete(e.pointerId); if (f.size) { trail = []; return; } if (e.type === 'pointercancel') return;
      if (moved < 9 && e.timeStamp - t0 < 700) { if (e.timeStamp - lastTap < 300 && !G.busy) { lastTap = 0; const a = at(...p); if (a) fly(a[0], a[1], Math.min(16, G.z * 2), 420); return; } lastTap = e.timeStamp; tap(...p); return; }
      const a = trail[0], b = trail[trail.length - 1]; if (!carry && trail.length > 2 && e.timeStamp - b[0] < 60 && b[0] > a[0] && !calm()) { const k = 1 / (b[0] - a[0]); vel = [(b[1] - a[1]) * k, (b[2] - a[2]) * k]; wake(); } if (carry && G.onDrop) G.onDrop(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); stop(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * (e.ctrlKey ? .009 : .0022)), ...pos(e)); }, { passive: false });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.preventDefault(); stop(); G.aim = true; if (G.ghost && e.shiftKey) { const m = xy(G.ghost.lat, G.ghost.lon), a = at(m[0] - k[0] / 2, m[1] - k[1] / 2); if (a) { G.ghost.lat = a[0]; G.ghost.lon = a[1]; draw(); if (G.onCarry) G.onCarry(a); } } else turn(...k); } else if (e.key === '+' || e.key === '=') { stop(); zoom(1.35); } else if (e.key === '-') { stop(); zoom(1 / 1.35); } else if (e.key === 'Enter' && G.aim) { e.preventDefault(); tap(G.cx, G.cy); } });
    cv.addEventListener('blur', () => { G.aim = false; draw(); });
  }
  function tap(x, y) {   // what's under the finger? pins first, then small countries, then the land
    let pin = null, best = 24; G.pins.forEach(p => { if (p.sx > -50 && !p.quiet) { const d = Math.hypot(p.sx - x, p.sy - y) - (p.top || 0) * .2; if (d < best) { best = d; pin = p; } } });
    const a = at(x, y); let cc = null; if (a) { let b = 15; if (G.z > 1.9) Lands.all.forEach(l => { const m = mids[l.cc]; if (m && m.tiny && dot(m.v, F.c) > 0) { const d = Math.hypot(G.cx + dot(m.v, F.e) * G.R - x, G.cy - dot(m.v, F.n) * G.R - y); if (d < b) { b = d; cc = l.cc; } } }); cc = cc || pick(...a); for (let i = 0; i < 8 && !cc; i++) { const q = at(x + Math.cos(i * .785) * 9, y + Math.sin(i * .785) * 9); if (q) cc = pick(...q); } }
    if (G.onTap) G.onTap({ x, y, ll: a, cc, pin });
  }
  function colors() { const m = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), n = parseInt(m.slice(1, 3), 16); dark = n < 120; C = dark ? DARK : LIGHT; draw(); }
  function init(a, b) {
    cv = a; ov = b; g = cv.getContext('2d'); o = ov.getContext('2d'); byArea = Lands.all.slice().sort((p, q) => q.area - p.area); lights = [...Lands.cities.map(c => ({ v: Geo.vec(...c.at), big: true })), ...Lands.capitals.map(c => ({ v: Geo.vec(...c.at), big: Lands.by[c.cc].pop > 20 }))];
    colors(); new MutationObserver(colors).observe(document.documentElement, { attributes: true }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colors); new ResizeObserver(size).observe(cv.parentElement); size(); hands(); if (document.fonts) document.fonts.ready.then(draw);
  }
  return Object.assign(G, { init, setLand, setFine, room, fly, stop, setView, draw, zoom, pick, nearLand, polysOf, middle, zoomFor, at, xy, sizeOf: cc => mids[cc] ? mids[cc].r : 0, get flying() { return !!flight; }, get hasFine() { return !!fine; }, _time: () => { const t = performance.now(); base(); over(t); return performance.now() - t; } });
})();
