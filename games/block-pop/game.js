'use strict';
// Block Pop, the game on the page: drawing, moving pieces, effects, the normal game. (The rules are in rules.js, other ways to play in modes.js)
const $ = id => document.getElementById(id), N = BP.N, SH = BP.SH;
const COLORS = BPArt.LOOKS.candy.col;   // (saved games remember blocks by these colors)
const set = { look: 'candy', signs: false, ...GS.store.get('blockpop-set', {}) }; if (!Object.hasOwn(BPArt.LOOKS, set.look)) set.look = 'candy';
const cv = $('cv'), cx = cv.getContext('2d'), now = () => performance.now(), ease = p => 1 - (1 - p) ** 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let G = null, drag = null, cur = null, tool = null, past = [], was = 0, lastDeal = null;
let geo = null, dpr = 1, bg = null, ink = {};

// ---------- Sizes ----------
function layout() {
  if (!G) return;
  const gm = $('game'), land = innerWidth >= 640 && innerWidth > innerHeight * 1.05; gm.classList.toggle('land', land);
  dpr = clamp(devicePixelRatio || 1, 1, 2);
  const top = $('stage').getBoundingClientRect().top + scrollY, wide = gm.clientWidth, pad = 7, n = G.tray.length + (G.canKeep ? 1 : 0), per = land ? (n > 4 ? 2 : 1) : (n > 4 ? 3 : n), lanes = Math.ceil(n / per);
  let cell;
  if (land) cell = Math.min((innerHeight - top - 14 - pad * 2) / 8, (wide - 322 - 12 - pad * 2) / (8 + 2.1 * per), 78);
  else cell = Math.min((Math.min(wide, 560) - pad * 2) / 8, (innerHeight - top - $('helpers').offsetHeight - ($('bar').hidden ? 0 : $('bar').offsetHeight + 6) - 24 - pad * 2 - (lanes - 1) * 6) / (8 + (lanes > 1 ? 1.7 : 2.15) * lanes));
  cell = Math.floor(Math.max(25, cell) * dpr) / dpr;
  const bw = cell * 8 + pad * 2, gap = Math.max(2, Math.round(cell * .055 * dpr)) / dpr, slots = [];
  const sw = land ? cell * 2.1 : (bw - (per - 1) * 7) / per, sh = land ? (bw - (lanes - 1) * 8) / lanes : cell * (lanes > 1 ? 1.7 : 2.15);
  for (let i = 0; i < n; i++) { const a = land ? Math.floor(i / lanes) : i % per, b = land ? i % lanes : Math.floor(i / per); slots.push({ x: land ? bw + 12 + a * (sw + 8) : a * (sw + 7), y: land ? b * (sh + 8) : bw + 10 + b * (sh + 6), w: sw, h: sh, from: i < G.tray.length ? i : 'keep' }); }
  const W = land ? bw + 12 + per * sw + (per - 1) * 8 : bw, H = land ? bw : bw + 10 + lanes * sh + (lanes - 1) * 6, bleed = land ? 20 : Math.min(20, Math.max(0, (innerWidth - bw) / 2 - 1));
  geo = { cell, gap, pad, bw, slots, W, H, bleed, land, s: Math.round((cell - gap) * dpr) };
  gm.style.setProperty('--bw', bw + 'px'); $('stage').style.width = W + 'px'; $('stage').style.height = H + 'px'; $('overlay').style.right = land ? W - bw + 'px' : 0;
  cv.width = Math.round((W + bleed * 2) * dpr); cv.height = Math.round((H + bleed * 2) * dpr); cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px'; cv.style.left = cv.style.top = -bleed + 'px';
  const st = getComputedStyle(document.documentElement); for (const k of ['surface', 'surface-2', 'muted', 'text', 'accent', 'border', 'gold']) ink[k] = st.getPropertyValue('--' + k).trim();
  ground(); draw(now()); wake();
}
function ground() {   // the board without blocks: drawn once and kept
  const L = BPArt.LOOKS[set.look]; bg = document.createElement('canvas'); bg.width = bg.height = Math.round(geo.bw * dpr); const g = bg.getContext('2d');
  BPArt.box(g, 0, 0, bg.width, bg.height, 17 * dpr, L.frame);
  for (let i = 0; i < 64; i++) { g.save(); g.translate(Math.round((geo.pad + (i % N) * geo.cell + geo.gap / 2) * dpr), Math.round((geo.pad + (i >> 3) * geo.cell + geo.gap / 2) * dpr)); BPArt.floor(g, geo.s, fx.floor[i] ? (G.goal && 'fill' in G.goal ? 1 + fx.floor[i] : fx.floor[i] > 1 ? 4 : 1) : 0, L); g.restore(); }
}
const X = i => geo.pad + (i % N) * geo.cell + geo.gap / 2, Y = i => geo.pad + (i >> 3) * geo.cell + geo.gap / 2;

// ---------- Effects ----------
const fx = { old: Array(64).fill(null), slide: null, bits: [], words: [], shake: 0, power: 0, deal: 0, fly: null, floor: Array(64).fill(0), ring: 0, movie: null, last: 0 };
function calmFx() { fx.old.fill(null); fx.slide = fx.fly = fx.movie = null; fx.bits = []; fx.words = []; fx.shake = 0; fx.floor = G.f.slice(); }
function word(text, x, y, size, color, at = 0, dur = 950) { fx.words.push({ text, x: clamp(x, 60, geo.bw - 60), y: clamp(y, 34, geo.bw - 20), size: size * clamp(geo.cell / 42, .8, 1.5), color, t: now() + at, dur }); }
function burst(x, y, color, n) { if (GS.calm()) return; for (let i = 0; i < n && fx.bits.length < 240; i++) { const a = Math.random() * 6.3, v = 60 + Math.random() * 190; fx.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, s: geo.cell * (.1 + Math.random() * .14), c: color, l: .45 + Math.random() * .35, a: 1 }); } }
const scale = n => 294 * 2 ** ((Math.floor(n / 5) * 12 + [0, 2, 4, 7, 9][n % 5]) / 12);
const PRAISE = ['', '', 'Double!', 'Triple!', 'Four lines!', 'Five lines!', 'Six lines!'];

// A piece was put down: slide it into place, then pop line after line, starting at the piece
function show(e, b4, pos, slow) {
  const t = now(), q = GS.calm(); fx.slide = { cells: e.cells, dx: pos ? pos.x - (geo.pad + e.c * geo.cell) : 0, dy: pos ? pos.y - (geo.pad + e.r * geo.cell) : 0, t, d: slow || (G.fall && !q ? 70 + 28 * e.r : 85) };
  e.cells.forEach(i => { fx.old[i] = null; });
  GS.tone(210 - e.cells.length * 7, .09, 'triangle', .2, 0, 110); GS.buzz(9);
  if (G.goal && G.goal.fill && e.cells.some(i => fx.floor[i] === 1)) { e.cells.forEach(i => { if (fx.floor[i] === 1) { fx.floor[i] = 2; burst(X(i) + geo.cell / 2, Y(i) + geo.cell / 2, '#ffd34d', 2); } }); ground(); GS.tone(880, .1, 'sine', .07, .08, 1180); }
  let base = t + fx.slide.d - 10;
  if (G.fall && e.steps.length) { fx.movie = { steps: e.steps, t: base }; e.steps.forEach((st, j) => noise(st, e, j * .46, st.combo + j)); }
  for (const [j, st] of e.steps.entries()) {
    if (G.fall) base = t + fx.slide.d + j * 460;
    const lines = [...st.rows.map(r => ({ r })), ...st.cols.map(c => ({ c }))], mark = new Map(); st.gone.forEach(x => mark.set(x.i, x)); st.hurt.forEach(x => mark.set(x.i, x));
    let sx = 0, sy = 0, sn = 0;
    lines.forEach((l, a) => {
      const cells = BP.lineCells(l.r != null ? [l.r] : [], l.c != null ? [l.c] : []);
      for (const i of cells) {
        const x = mark.get(i); sx += X(i); sy += Y(i); sn++; if (!x) continue;
        const near = Math.min(...e.cells.map(k => l.r != null ? Math.abs(k % N - i % N) + (k >> 3 === l.r ? 0 : 9) : Math.abs((k >> 3) - (i >> 3)) + (k % N === l.c ? 0 : 9)));
        const at = base + (q ? 0 : a * 105 + Math.min(near, 9) * 24);
        if (!G.fall && (!fx.old[i] || fx.old[i].at > at)) { const mine = e.cells.includes(i); fx.old[i] = { c: mine ? e.color : b4.c[i], k: mine ? (x.k || 0) : b4.k[i], ice: b4.ice[i], lock: b4.lock[i], n: b4.t[i], at, d: x.left != null ? 260 : 230, gone: x.left == null, done: false }; }
      }
    });
    if (!G.fall) noise(st, e, (fx.slide.d - 10) / 1000, st.combo);
    const n = lines.length, mx = sx / sn + geo.cell / 2, my = sy / sn + geo.cell / 2, wait = base - t + 90;
    word('+' + st.pts, mx, my, 26 + Math.min(12, n * 3), '#ffffff', wait);
    if (n > 1) word(PRAISE[Math.min(6, n)], mx, my - geo.cell * 1.15, 27 + n * 3, '#ffd23f', wait + 60, 1100);
    if (st.combo > 1) word(`Combo ×${st.combo}`, mx, my + geo.cell * (.95 + Math.min(.25, st.combo * .03)), 20 + Math.min(st.combo, 11) * 1.9, st.combo > 7 ? '#ff7ad1' : st.combo > 3 ? '#ffb02e' : '#9fd0ff', wait + 90, 1050);
    if (st.chain > 1) word(`Chain ${st.chain}!`, mx, my - geo.cell * 1.7, 30, '#7dffb0', wait);
    fx.power = Math.min(1, .16 * n + .05 * st.combo); fx.ring = t + wait; if (!q && (n > 1 || st.combo > 3)) setTimeout(() => { fx.shake = Math.min(11, 2 + n * 1.7 + st.combo * .35); wake(); }, wait);
    for (const i of st.lit) setTimeout(() => { fx.floor[i] = 2; ground(); burst(X(i) + geo.cell / 2, Y(i) + geo.cell / 2, '#ffd34d', 5); wake(); }, wait + 80);
  }
  for (const i of e.open) fx.old[i] = { ...fx.old[i], c: b4.c[i], k: b4.k[i], ice: b4.ice[i], lock: 1, n: 0, at: base + 420, d: 260, gone: false };
  if (e.open.length) { word('Unlocked!', geo.bw / 2, geo.bw * .3, 32, '#ffd23f', 420, 1200); GS.tone(660, .12, 'square', .06, .42); GS.tone(990, .16, 'square', .06, .52); }
  if (e.mono && e.steps.length) word('One color! +40', geo.bw / 2, geo.bw * .16, 23, '#8dffb8', 260, 1300);
  if (e.clean) { word('Clean board! +100', geo.bw / 2, geo.bw * .5, 34, '#ffd23f', 520, 1500); if (!q) setTimeout(() => { for (let i = 0; i < 14; i++) burst(Math.random() * geo.bw, Math.random() * geo.bw, COLORS[i % 8], 6); wake(); }, 520); [0, 4, 7, 12, 16].forEach((n, i) => GS.tone(523 * 2 ** (n / 12), .2, 'triangle', .1, .55 + i * .07)); }
  if (e.dealt) fx.deal = t + 120;
  wake();
}
function noise(st, e, wait, combo) {
  const n = st.rows.length + st.cols.length;
  for (let a = 0; a < Math.min(4, n); a++) for (let k = 0; k < 8; k++) GS.tone(scale(Math.min(combo, 12) + a * 2 + k), .08, 'triangle', .075, wait + a * .105 + k * .024);
  if (n > 1) GS.tone(98, .35, 'sine', .2, wait + .1, 50); if (st.hurt.length) for (let k = 0; k < 3; k++) GS.tone(1900 + k * 420, .05, 'square', .03, wait + k * .03); GS.buzz(n > 1 ? [14, 40, 22] : 14);
}

// ---------- Drawing ----------
let busy = false;
function wake() { if (!busy && !document.hidden) { busy = true; requestAnimationFrame(tick); } }
function tick(t) { busy = false; if (draw(t)) wake(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
function blit(g, sp, x, y, k = 1, a = 1, turn = 0) {   // one block with its top left corner at x, y
  const w = sp.width / dpr, m = sp.m / dpr, mid = w / 2;
  if (a !== 1) g.globalAlpha = a;
  if (k === 1 && !turn) g.drawImage(sp, x - m, y - m, w, w); else { g.save(); g.translate(x - m + mid, y - m + mid); if (turn) g.rotate(turn); g.scale(k, k); g.drawImage(sp, -mid, -mid, w, w); g.restore(); }
  if (a !== 1) g.globalAlpha = 1;
}
const sprite = (c, k, ice, lock, t) => BPArt.sprite(geo.s, set.look, c, k, ice, lock, t, set.signs);
function pieceAt(g, p, x, y, pitch, a = 1, k0 = 1) {   // a whole piece, x and y are its top left corner
  const s = Math.max(6, Math.round((pitch - geo.gap * pitch / geo.cell) * dpr)), off = geo.gap * pitch / geo.cell / 2;
  SH[p.id].cells.forEach(([r, c], n) => blit(g, BPArt.sprite(s, set.look, p.c, p.g && p.g[0] === n ? p.g[1] : 0, 0, 0, 0, set.signs), x + c * pitch + off, y + r * pitch + off, k0, a));
}
const trayPitch = (p, b) => Math.min(geo.cell * .56, (b.w - 12) / Math.max(SH[p.id].w, 3.3), (b.h - 14) / Math.max(SH[p.id].h, 3.3));
function draw(t) {
  if (!geo || !G) return false;
  const g = cx, q = GS.calm(), dt = Math.min(.04, (t - (fx.last || t)) / 1000); fx.last = t; let more = false;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  let jx = 0, jy = 0; if (fx.shake > .3 && !q) { jx = Math.sin(t * .09) * fx.shake * .6; jy = Math.cos(t * .11) * fx.shake * .5; fx.shake *= Math.exp(-dt * 11); more = true; } else fx.shake = 0;
  g.translate(geo.bleed, geo.bleed);
  // the places for the pieces
  const mid = document.activeElement === $('stage') && cur;
  for (const b of geo.slots) {
    const kp = b.from === 'keep', p = kp ? G.keep : G.tray[b.from], from = kp ? 9 : b.from, hot = (drag && kp && drag.keep) || (mid && cur.from === from);
    BPArt.box(g, b.x, b.y, b.w, b.h, 13, kp ? ink['surface-2'] : ink.surface);
    if (kp || hot) { BPArt.rr(g, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 12); g.lineWidth = hot ? 3 : 1.6; g.strokeStyle = hot ? ink.accent : ink.muted; if (!hot) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    if (kp && !p) { g.fillStyle = ink.muted; g.font = `600 ${clamp(geo.cell * .32, 12, 17)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Keep', b.x + b.w / 2, b.y + b.h / 2 - 7); g.font = `500 ${clamp(geo.cell * .27, 11, 14)}px Rubik, sans-serif`; g.fillText('for later', b.x + b.w / 2, b.y + b.h / 2 + 10); }
    if (!p || (drag && drag.from === from) || (fx.fly && fx.fly.from === from)) continue;
    const pitch = trayPitch(p, b), s = SH[p.id]; let k = 1, dy = 0; if (!kp && fx.deal) { const z = clamp((t - fx.deal - b.from * 70) / 230, 0, 1); if (z < 1) more = true; k = z; dy = (1 - ease(z)) * 26; if (!z) continue; }
    const chosen = cur && cur.from === from; pieceAt(g, p, b.x + (b.w - s.w * pitch) / 2, b.y + (b.h - s.h * pitch) / 2 + dy, pitch, (G.over || somewhere(p, from) ? 1 : .32) * k * (chosen ? .45 : 1) * (G.mode === 'duel' && from > 2 ? .4 : 1));
  }
  if (fx.deal && t > fx.deal + 480) fx.deal = 0;
  g.translate(jx, jy); g.drawImage(bg, 0, 0, geo.bw, geo.bw);
  if (fx.ring) { const p = (t - fx.ring) / 620; if (p >= 1) fx.ring = 0; else { more = true; if (p > 0) { BPArt.rr(g, 2, 2, geo.bw - 4, geo.bw - 4, 15); g.lineWidth = 3 + 5 * fx.power; g.globalAlpha = 1 - p; g.strokeStyle = G.combo > 7 ? '#ff7ad1' : G.combo > 3 ? '#ffb02e' : '#8fc7ff'; g.stroke(); g.globalAlpha = 1; } } }
  if (fx.movie) more = movie(g, t) || more; else more = blocks(g, t, q) || more;
  // where the piece would land
  const sp = drag ? drag.spot : cur; if (sp && !fx.movie) landingMark(g, t, sp, drag ? drag.p : BP.at(G, cur.from), !drag); if (cur && !q && !drag) more = true;
  if (tool === 'hammer' || tool === 'turn') { BPArt.rr(g, 2, 2, geo.bw - 4, geo.bw - 4, 15); g.lineWidth = 4; g.strokeStyle = '#ffd23f'; g.stroke(); }
  // little pieces that fly around
  if (fx.bits.length) { more = true; fx.bits = fx.bits.filter(b => (b.l -= dt) > 0); for (const b of fx.bits) { b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.min(1, b.l * 4); g.fillStyle = b.c; g.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); } g.globalAlpha = 1; }
  if (extraDraw && extraDraw(g, t)) more = true;
  // the piece in your hand
  if (drag) { more = true; follow(t, dt); const d = drag, z = q ? 1 : ease(clamp((t - d.t) / 110, 0, 1)), pitch = d.pitch + (geo.cell - d.pitch) * z; g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 7 * dpr; pieceAt(g, d.p, d.x - SH[d.p.id].w * pitch / 2, d.y - SH[d.p.id].h * pitch / 2, pitch, 1); g.restore(); }
  if (fx.fly) { const f = fx.fly, z = clamp((t - f.t) / 190, 0, 1), b = geo.slots.find(b => (b.from === 'keep' ? 9 : b.from) === f.from); if (z >= 1 || !b) fx.fly = null; else { more = true; const e = ease(z), to = trayPitch(f.p, b), pitch = geo.cell + (to - geo.cell) * e, s = SH[f.p.id]; pieceAt(g, f.p, f.x + (b.x + b.w / 2 - f.x) * e - s.w * pitch / 2, f.y + (b.y + b.h / 2 - f.y) * e - s.h * pitch / 2, pitch, 1); } if (!fx.fly) more = true; }
  // words
  if (fx.words.length) { more = true; fx.words = fx.words.filter(w => t < w.t + w.dur); for (const w of fx.words) { const p = (t - w.t) / w.dur; if (p < 0) continue; const k = q ? 1 : p < .16 ? .5 + 3.9 * p : 1.12 - Math.min(.12, (p - .16) * .8); g.save(); g.translate(w.x, w.y - (q ? 0 : ease(p) * geo.cell * .75)); g.scale(k, k); g.globalAlpha = p > .72 ? (1 - p) / .28 : 1; g.font = `800 ${w.size}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w.size * .26; g.strokeStyle = 'rgba(18,20,44,.88)'; g.strokeText(w.text, 0, 0); g.fillStyle = w.color; g.fillText(w.text, 0, 0); g.restore(); } }
  return more;
}
let extraDraw = null;
const fitMemo = new Map();   // (does it fit anywhere? asked for every picture, so remembered until the board changes)
function somewhere(p, from) { const k = p.id + '|' + G.n + '|' + G.uses + '|' + from; if (!fitMemo.has(k)) { if (fitMemo.size > 60) fitMemo.clear(); fitMemo.set(k, BP.somewhere(G, p.id)); } return fitMemo.get(k); }
function blocks(g, t, q) {
  let more = false; const sl = fx.slide; let dx = 0, dy = 0, land = 1; if (sl) { const z = clamp((t - sl.t) / sl.d, 0, 1), e = G.fall ? z * z : ease(z); dx = sl.dx * (1 - e); dy = sl.dy * (1 - e); land = z; more = true; if (t > sl.t + sl.d + 170) fx.slide = null; }
  const pv = drag && drag.spot ? drag.spot : cur && cur.ok ? cur : null, glow = pv && pv.lines, tint = pv ? (drag ? drag.p : BP.at(G, cur.from)).c : 0;
  for (let i = 0; i < 64; i++) {
    const o = fx.old[i]; let c = G.c[i], x = X(i), y = Y(i);
    const mine = sl && sl.cells.includes(i); if (mine && land < 1) { x += dx; y += dy; }
    if (o) {
      more = true;
      if (t < o.at) { blit(g, sprite(o.c, o.k, o.ice, o.lock, o.n), x, y); continue; }
      if (!o.done) { o.done = true; burst(x + geo.cell / 2, y + geo.cell / 2, o.ice ? '#d8f1ff' : BPArt.LOOKS[set.look].col[(o.c || 1) - 1] || '#8b95a5', o.gone ? 4 : 5); if (o.gone && o.k >= 1 && o.k <= 4) got(i, o.k); }
      const p = (t - o.at) / o.d; if (p >= 1) fx.old[i] = null;
      else if (o.gone) { if (q) blit(g, sprite(o.c, o.k, 0, 0, o.n), x, y, 1, 1 - p); else { const k = p < .3 ? 1 + p * .75 : 1.225 * (1 - (p - .3) / .7); blit(g, sprite(o.c, o.k, 0, 0, o.n), x, y, Math.max(.01, k), 1, (p < .3 ? 0 : (p - .3) * 1.4) * (i % 2 ? 1 : -1)); if (p < .3) { g.globalAlpha = .75 * (1 - p / .3); BPArt.box(g, x, y, geo.cell - geo.gap, geo.cell - geo.gap, geo.cell * .2, '#ffffff'); g.globalAlpha = 1; } } if (!c) continue; }
      else if (!q) x += Math.sin(p * 25) * (1 - p) * 3;
    }
    if (!c) continue;
    let k = 1; if (mine && land >= 1 && !q) { const z = (t - sl.t - sl.d) / 160; if (z < 1) k = 1 + Math.sin(z * Math.PI) * .09; }
    if (glow && glow.has(i) && G.k[i] !== 8 && !G.lock[i]) { blit(g, sprite(tint, G.k[i], G.ice[i], 0, G.t[i]), x, y, q ? 1 : 1.03 + Math.sin(t * .012) * .03); g.globalAlpha = .3; BPArt.box(g, x, y, geo.cell - geo.gap, geo.cell - geo.gap, geo.cell * .2, '#ffffff'); g.globalAlpha = 1; }
    else { const nerv = G.k[i] === 6 && G.t[i] <= 3 && !q && drag ? Math.sin(t * .03) * 1.2 : 0; blit(g, sprite(c, G.k[i], G.ice[i], G.lock[i], G.t[i]), x + nerv, y, k); }
  }
  return more;
}
function landingMark(g, t, sp, p, pointer) {
  if (!p) return; const s = SH[p.id], ok = sp.ok !== false, w = geo.cell - geo.gap;
  s.cells.forEach(([y, x], n) => {
    const i = (sp.r + y) * N + sp.c + x, a = X(i), b = Y(i);
    if (ok) blit(g, sprite(p.c, p.g && p.g[0] === n ? p.g[1] : 0, 0, 0, 0), a, b, 1, pointer ? .85 : .48);
    BPArt.rr(g, a + 1.2, b + 1.2, w - 2.4, w - 2.4, geo.cell * .18); g.lineWidth = pointer ? 3 : 2; g.strokeStyle = ok ? 'rgba(255,255,255,.85)' : '#ff6b6b'; g.stroke();
  });
}
// Falling pieces: first the full rows pop, then everything above drops, then maybe again
function movie(g, t) {
  const m = fx.movie, j = Math.floor((t - m.t) / 460), z = ((t - m.t) % 460) / 460; if (t < m.t) return blocksOf(g, m.steps[0].before, null, 1, t);
  if (j >= m.steps.length) { fx.movie = null; return blocks(g, t, GS.calm()) || true; }
  const st = m.steps[j]; if (z < .52) return blocksOf(g, st.before, new Set(st.gone.map(x => x.i)), 1 - z / .52, t);
  if (!st.done) { st.done = true; st.gone.forEach(x => burst(X(x.i) + geo.cell / 2, Y(x.i) + geo.cell / 2, COLORS[(x.c || 1) - 1], 3)); }
  const from = new Map(st.fell.map(x => [x.to, x.from])), e = Math.min(1, ((z - .52) / .42) ** 2);
  for (let i = 0; i < 64; i++) if (st.after[i]) { const a = from.has(i) ? from.get(i) : i; blit(g, sprite(st.after[i], 0, 0, 0, 0), X(i), Y(a) + (Y(i) - Y(a)) * e); }
  return true;
}
function blocksOf(g, c, gone, k, t) { const sl = fx.slide; for (let i = 0; i < 64; i++) if (c[i]) { let y = Y(i), x = X(i); if (sl && sl.cells.includes(i)) { const z = clamp((t - sl.t) / sl.d, 0, 1); y += sl.dy * (1 - z * z); x += sl.dx * (1 - z); } blit(g, sprite(c[i], 0, 0, 0, 0), x, y, gone && gone.has(i) ? Math.max(.01, k > .7 ? 1 + (1 - k) * .5 : k * 1.6) : 1); } return true; }
function got(i, k) { fx.words.push({ text: '+1', x: X(i) + geo.cell / 2, y: Y(i), size: 19, color: BPArt.light(BPArt.GEM[k], .5), t: now(), dur: 700 }); }
