// Tanks cut open: a map of where the armor is weak, and what a hit does inside (no blood, just parts and people out of action).
'use strict';
window.TankArt = (() => {
  const V = window.Vehicles, seen = new Map();
  const get = v => { if (!seen.has(v)) { const d = V.decoOf(v) || {}; seen.set(v, { d, o: V.outlines(v), loop: d.wheels ? V.trackLoop(d) : null }); } return seen.get(v); };
  const path = (c, pts, sx, sy) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); };
  // ✏️ EDIT: colors of the outside and the parts inside
  const COL = { track: '#3b4255', wheel: '#6f7b95', hub: '#a9b4c9', body: '#7c88a2', crew: '#3f86ff', skin: '#f3c592', helmet: '#26345c', shell: '#f0b93a', tip: '#e2573a', fuel: '#f29a38', engine: '#8995ae', out: '#8b93a6', dark: '#363c4c' };
  const box = (c, x, y, w, h, r = 4) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); };
  function turned(c, r, sx, sy, fn) { const t = r.cur && r.cur.tur; if (!t) { fn(); return; } c.save(); c.translate(sx(t[2]), sy(t[3])); c.rotate(-t[4]); c.translate(-sx(t[0]), -sy(t[1])); fn(); c.restore(); }
  function shape(c, q, sx, sy, s) { c.fillStyle = c.strokeStyle = q.col || COL.body; if (q.c) { c.beginPath(); c.arc(sx(q.c[0]), sy(q.c[1]), q.c[2] * s, 0, 7); c.fill(); } else if (q.l) { c.lineWidth = Math.max(1, (q.w || 40) * s); c.beginPath(); q.l.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); } else if (q.p) { path(c, q.p, sx, sy); c.fill(); } }
  function part(c, m, st, x, y, w, h, p) {
    if (m.type === 'crew') {
      const out = st === 2, u = Math.min(w, h * 0.42), cx = x + w / 2, top = out ? y + h * 0.3 : y, bh = y + h - top; c.fillStyle = out ? COL.out : st ? '#f0a92e' : COL.crew; box(c, cx - u * 0.44, top + u * 0.72, u * 0.88, bh - u * 0.72, u * 0.24);
      c.fillStyle = out ? '#b9bfcc' : COL.skin; box(c, cx - u * 0.3, top + u * 0.12, u * 0.6, u * 0.6, u * 0.17); c.fillStyle = out ? '#5d6579' : COL.helmet; box(c, cx - u * 0.36, top, u * 0.72, u * 0.32, u * 0.14);
      if (u > 15) { c.fillStyle = COL.dark; const e = u * 0.07; for (const k of [-0.13, 0.13]) c.fillRect(cx + k * u - e, top + u * 0.44, e * 2, out ? e * 0.8 : e * 2); }
    } else if (m.type === 'ammo') {
      const n = Math.max(2, Math.min(9, Math.round(w / Math.max(7, h * 0.22)))), g = w / n; for (let k = 0; k < n; k++) { c.fillStyle = st === 2 ? COL.dark : COL.shell; box(c, x + k * g + g * 0.12, y + h * 0.3, g * 0.76, h * 0.7, g * 0.15); c.fillStyle = st === 2 ? '#565d70' : COL.tip; box(c, x + k * g + g * 0.2, y, g * 0.6, h * 0.36, g * 0.3); }
    } else if (m.type === 'fuel') {
      c.fillStyle = st === 2 ? COL.dark : COL.fuel; box(c, x, y, w, h, 7); c.fillStyle = 'rgba(255,255,255,.4)'; box(c, x + w * 0.12, y + h * 0.1, w * 0.76, Math.max(2, h * 0.09), 3);
      if (st) for (let k = 0; k < (st === 2 ? 9 : 3); k++) { const u = (p * (st === 2 ? 1.3 : 0.7) + k * 0.37) % 1, z = Math.max(3, w * 0.2) * (st === 2 ? 1 - u : 0.5); c.fillStyle = st === 2 ? ['#ff6a1f', '#ffc53a', '#ffe9a0'][k % 3] : COL.fuel; c.fillRect(x + w * ((k * 0.29 + 0.1) % 0.9), st === 2 ? y - u * h * 0.9 - z / 2 : y + h + u * h * 0.25, z, z); }
    } else {
      c.fillStyle = st === 2 ? COL.dark : st ? '#6d6a78' : m.type === 'gun' ? COL.hub : COL.engine; box(c, x, y, w, h, 6); c.fillStyle = st === 2 ? '#525a6e' : 'rgba(255,255,255,.28)'; const n = m.type === 'gun' ? 2 : 4; for (let k = 0; k < n; k++) box(c, x + w * (0.1 + k * 0.82 / n), y + h * 0.18, w * 0.5 / n, h * 0.64, 3);
    }
  }
  function behind(c, r, sx, sy, s, C, p) {
    const v = r.veh, D = get(v), st = (r.cur && r.cur.st) || r.f.st || [];
    if (D.loop) { c.fillStyle = COL.track; path(c, D.loop, sx, sy); c.fill(); for (const w of D.d.wheels.concat(D.d.rollers || [])) for (const [k, col] of [[1, COL.wheel], [0.72, '#59647d'], [0.3, COL.hub]]) { c.fillStyle = col; c.beginPath(); c.arc(sx(w[0]), sy(w[1]), w[2] * s * k, 0, 7); c.fill(); } }
    c.fillStyle = C.surface; for (const h of D.o.hull) { path(c, h, sx, sy); c.fill(); } if (D.o.ring) { path(c, D.o.ring, sx, sy); c.fill(); }
    turned(c, r, sx, sy, () => {
      c.fillStyle = C.surface; for (const h of D.o.turret) { path(c, h, sx, sy); c.fill(); } const b = D.d.barrel;
      if (b) { c.fillStyle = COL.body; const h = b.d * s, x = sx(Math.min(b.x0, b.x1)), w = Math.abs(b.x1 - b.x0) * s; box(c, x, sy(b.y) - h / 2, w, h, 3); if (b.brake) { c.fillStyle = COL.track; box(c, sx(b.x1), sy(b.y) - h * 0.75, h * 2.2, h * 1.5, 3); } }
    });
    for (const q of D.d.shapes || []) if (q.t) turned(c, r, sx, sy, () => shape(c, q, sx, sy, s)); else shape(c, q, sx, sy, s);
    const tur = m => m.type === 'gun' || D.o.turret.length && m.y > Math.min(...D.o.turret.flat().map(a => a[1])) + 50;
    v.modules.forEach((m, k) => { const go = () => part(c, m, st[k] || 0, sx(m.x), sy(m.y + m.h), m.w * s, m.h * s, p); if (tur(m)) turned(c, r, sx, sy, go); else go(); });
  }
  const heat = v => (v < 0.6 ? '#e5484d' : v < 1 ? '#f58a2c' : v < 1.4 ? '#e3c22f' : '#30a46c');
  function front(c, r, sx, sy, s, C, p, o) {
    const J = r.job, T = window.Tanks;
    if (p < 0 && T && T.map && T.map.veh === J.veh) {   // the weak-spot map: a bar for every row, as long as the armor in the way is thick
      const f = r.flip, n = T.map.rows.length, w = Math.max(2, (T.map.hi - T.map.lo) / n * s * 0.86);
      for (const q of T.map.rows) if (q && q.hit) { const L = Math.min(900, q.parts[0].los * 1.4 + 90) * s, x = sx(q.hit[0]) - f[0] * 6, y = sy(q.hit[1]) + f[1] * 6; c.fillStyle = heat(q.s); if (Math.abs(f[0]) > 0.5) box(c, f[0] > 0 ? x - L : x, y - w / 2, L, w, 2); else box(c, x - w / 2, y - L, w, L, 2); }
    }
    if (p < 0.02 && J.at) { const a = V.entryPoint(r.veh, { from: J.from, tilt: J.tilt || 0, at: J.at }), q = a || J.at, X = sx(q[0]), Y = sy(q[1]), f = r.flip; c.strokeStyle = C.accent; c.lineWidth = 3; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(X - f[0] * 2000, Y + f[1] * 2000); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); for (const [z, col] of [[13, C.surface], [10, C.accent], [4, C.surface]]) { c.fillStyle = col; c.beginPath(); c.arc(X, Y, z, 0, 7); c.fill(); } }
    const st = (r.cur && r.cur.st) || [], was = r.f.st || []; let shown = 0;
    if (r.cue && p >= r.cue - 0.2) r.veh.modules.forEach((m, k) => { if (!st[k] || st[k] === was[k] || shown > 7 || m.w * s < 16) return; shown++; const big = m.w * s > 58, bad = st[k] === 2; Film.tag(c, sx(m.x + m.w / 2), sy(m.y + m.h) - (big ? 9 : 4), big ? V.MODULES[m.type].words[st[k]] : { crew: '💫', ammo: '💥', fuel: bad ? '🔥' : '💧' }[m.type] || '🔧', bad ? '#c4323a' : '#8a5a00', '#fff', big ? 11 : 10); });
  }
  return { behind, front, heat };
})();

(() => {
  const { AR, el, btn, seg, side, save, keep, S, show, fire, say, slider, art, info } = App, V = window.Vehicles;
  const SH = ['ap37', 'ap75', 'ap76', 'ap88', 'ap122', 'cr76', 'ds105', 'fs2', 'fs3', 'heat75', 'heat105', 'heat120', 'pzf', 'hesh120', 'he152'];
  const T = window.Tanks = { map: null }; let at = null, from = 'front', tk = 'tiger', sh = 'ap76', d = 500, want = 0, last = null, head, list;
  const good = x => { x = x && typeof x === 'object' ? x : {}; if (V.VEHICLES.some(v => v.id === x.v)) tk = x.v; if (SH.includes(x.s)) sh = x.s; if (['front', 'rear', 'top'].includes(x.f)) from = x.f; if (x.d >= 0 && x.d <= 3000) d = Math.round(+x.d); at = Array.isArray(x.a) && x.a.length === 2 && x.a.every(Number.isFinite) ? x.a.map(Math.round) : null; };
  const veh = () => AR.vehOf(tk), speed = () => Math.round(AR.speedAt(AR.projOf(sh), d));
  const spot = () => at || (from === 'front' ? AR.aimOf(veh()) : (b => (from === 'top' ? [(b[0] + b[1]) / 2, b[3]] : [b[1], b[2] + (b[3] - b[2]) * 0.55]))(V.bbox(veh(), false)));
  const size = () => ((save.pace || 5000) > 1200 ? AR.TANK[1] : AR.TANK[0]);
  const job = () => ({ proj: sh, v: speed(), veh: tk, from, tilt: 0, at: spot(), budget: size() });
  const put = () => { T.map = null; show([{ ...job(), idle: 1 }]); const my = ++want; App.Lab.calc('map', { veh: tk, proj: sh, v: speed(), from }).then(m => { if (my !== want || App.mode !== App.modes.tanks) return; T.map = { ...m, veh: tk }; weak(); App.loop(); }); };
  const row = () => { const u = from === 'top' ? spot()[0] : spot()[1]; return T.map && T.map.rows.filter(Boolean).reduce((a, b) => (!a || Math.abs(b.u - u) < Math.abs(a.u - u) ? b : a), null); };
  const how = s => (s < 0.6 ? 'far too weak' : s < 1 ? 'too weak' : s < 1.4 ? 'just strong enough' : 'strong enough');
  function weak() {   // the plate you aim at, in words, and the three weakest places
    if (!head || last) return; const q = row(); head.textContent = ''; const p = q && q.parts[0];
    head.append(say(q ? `${p.n}: ${how(q.s)}` : 'Tap where you want to hit', q ? `${Math.round(p.t)} mm${p.a > 8 ? `, tilted ${p.a}°, so ${p.los} mm are in the way` : ', almost upright'}${q.parts.length > 1 ? `, then the ${q.parts[1].n.toLowerCase()}` : ''}. Tap the tank to aim somewhere else.` : ''));
    list.textContent = ''; const best = new Map(); for (const r of T.map ? T.map.rows : []) if (r && (!best.has(r.parts[0].n) || best.get(r.parts[0].n).s > r.s)) best.set(r.parts[0].n, r);
    if (best.size) list.append(el('div', { cls: 'lab', text: 'Weakest places from here' })); const g = el('div', { cls: 'opts' }); [...best.values()].sort((a, b) => a.s - b.s).slice(0, 3).forEach(r => g.append(btn(`${r.parts[0].n} (${Math.round(r.parts[0].los)} mm)`, () => aim(...r.at)))); list.append(g);
    list.append(el('div', { cls: 'key-map' }, ...[[0.3, 'far too weak'], [0.8, 'too weak'], [1.2, 'just holds'], [2, 'holds']].map(([v, t]) => el('span', {}, el('i', { style: 'background:' + TankArt.heat(v) }), t))));
  }
  function aim(x, y) { if (S.on) return; const p = [Math.round(x), Math.round(y)]; if (!V.entryPoint(veh(), { from, tilt: 0, at: p })) { GS.toast('That line misses the armor. Tap on the tank.'); return; } at = p; last = null; if (S.fired) put(); else { S.reels[0].job = { ...job(), idle: 1 }; App.loop(); } weak(); }
  function told(r) {
    const hits = veh().modules.map((m, k) => [m, r.states ? r.states[k] : 0]).filter(x => x[1]), names = [...new Set(hits.map(([m, s]) => `${m.n || V.MODULES[m.type].name}: ${V.MODULES[m.type].words[s].toLowerCase()}`))];
    const h = r.v === 'miss' ? 'Missed' : r.fate === 'destroyed' ? 'Destroyed' : r.fate === 'knocked' ? 'Out of action' : r.v === 'rico' ? 'It bounced off!' : r.v === 'pen' ? 'Through, but it keeps going' : 'The armor held!';
    return [h, r.text || 'Nothing inside was hurt.', names.length ? names.slice(0, 6).join(', ') + '.' : ''];
  }
  function ui() {
    side.textContent = ''; head = el('div'); list = el('div', { style: 'display:grid;gap:9px' });
    const f = btn('🔥 Fire!', () => { f.disabled = true; list.textContent = ''; S.reels[0].job = job(); last = 1; fire(([r]) => { f.disabled = false; f.textContent = '🔥 Fire again'; last = r; head.textContent = ''; head.append(say(...told(r))); GS.say(told(r).join('. ')); if (r.fate === 'destroyed' || r.fate === 'knocked') { GS.store.set('game-best-armor', (+GS.store.get('game-best-armor', 0) || 0) + 1); save.wrecks = (save.wrecks || 0) + 1; keep(); GS.result('armor-wreck', save.wrecks); } list.append(btn('Aim again', () => { last = null; put(); ui(); }, 'wide')); }); }, 'gold fire'); side.append(head, f, list);
    const vs = el('select', { 'aria-label': 'Tank', on: { change: () => { tk = vs.value; at = null; last = null; put(); ui(); } } }), gs = {}; for (const v of V.VEHICLES) { const g = v.group.replace(' (approx.)', ''); (gs[g] = gs[g] || el('optgroup', { label: g })).append(el('option', { value: v.id, text: `${v.name} (${v.year})` })); } vs.append(...Object.values(gs)); vs.value = tk;
    const ss = el('select', { 'aria-label': 'Shell', on: { change: () => { sh = ss.value; last = null; put(); ui(); } } }, ...SH.map(i => el('option', { value: i, text: App.named(i) }))); ss.value = sh;
    side.append(el('div', {}, el('div', { cls: 'lab', text: 'Tank' }), vs), el('div', {}, el('div', { cls: 'lab', text: 'Shell' }), ss), seg([['front', 'Front'], ['rear', 'Back'], ['top', 'Top']], from, k => { from = k; at = null; last = null; put(); ui(); }, 'Where the shot comes from'),
      slider('Distance', 0, 3000, 100, d, v => (v ? v + ' m' : 'very close'), v => { d = v; last = null; clearTimeout(ui.t); ui.t = setTimeout(put, 120); }), el('p', { cls: 'fact', text: `${veh().name}: ${veh().about || ''} Thicknesses of old tanks are close to the real ones, modern ones are guesses.` }), App.deeper());
    weak();
  }
  App.modes.tanks = { open(x) { last = null; if (x) good(x); put(); ui(); }, tap: aim, close() { want++; T.map = null; head = null; }, link: () => ({ v: tk, s: sh, f: from, d, a: at }),
    key(e) { const k = { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k || S.fired) return false; const p = spot(), top = from === 'top'; if (top ? /Up|Down/.test(e.key) : /Left|Right/.test(e.key)) return false; aim(top ? p[0] + k * 90 : p[0], top ? p[1] : p[1] + k * 60); return true; },
    stamp: r => (r.fate === 'destroyed' ? ['Destroyed', 1] : r.fate === 'knocked' ? ['Out of action', 1] : null) };
})();
