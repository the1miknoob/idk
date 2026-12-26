'use strict';
/* game.js: the table: camera, touch and keys, showing what happens, and whose turn it is.
   The rules live in rules.js. Here every action is first done there, and then played as a small film. */
const $ = q => document.querySelector(q), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const btn = (txt, cls, f, name) => { const b = el('button', cls || 'btn', txt); b.type = 'button'; if (name) { b.setAttribute('aria-label', name); b.title = name; } b.onclick = f; return b; };
const cv = $('#c'), cx = cv.getContext('2d'), stage = $('#stage'), U = FL.U, G = window.G = { S: null, meta: {}, busy: false, eye: 0 };
/* ✏️ EDIT: how fast the pictures move (1 = normal) */
const SPEED = { slow: .7, normal: 1.25, fast: 3 };
const opt = G.opt = Object.assign({ speed: 'normal' }, GS.store.get('flaglands-opt', {}));
let W = 0, H = 0, dpr = 1, cam = { x: 0, y: 0, S: 40 }, goal = null, sel = null, R = null, hits = [], plan = null, cur = -1, keysOn = false, danger = null, dangerOn = false, look = null, hint = -1, undo = [], hov = -1, V = new Map(), Q = [], fx = [], skip = false, gver = 0, waiters = [], run = 0, boost = 1;
const calm = () => GS.calm(), at = i => FA.pos(G.S.w, i, 1), scr = i => { const [x, y] = FA.pos(G.S.w, i, cam.S); return [x + cam.x, y + cam.y]; };

/* ---------- camera ---------- */
const PAD = { t: 62, b: 92, l: 14, r: 14 };
function resize() { const r = stage.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(200, r.height); dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gv.S = 0; clamp(); dirty = 9; }
function minS() { const [a, b] = FA.size(G.S.w, G.S.h, 1); return Math.max(13, Math.min(46, (W - 28) / a, (H - PAD.t - PAD.b) / b)); }
function clamp() { if (!G.S) return; const lim = Math.max(80, W / 9); cam.S = Math.max(minS(), Math.min(lim, cam.S)); const [a, b] = FA.size(G.S.w, G.S.h, cam.S), pb = stage.classList.contains('edit') ? (W < 620 ? 270 : 170) : W < 620 ? 150 : PAD.b; cam.x = a < W - 28 ? (W - a) / 2 : Math.min(PAD.l, Math.max(W - a - PAD.r, cam.x)); cam.y = b < H - PAD.t - pb ? (H - pb + PAD.t - b) / 2 : Math.min(PAD.t, Math.max(H - b - pb, cam.y)); }
G.home = () => { cam.S = Math.max(minS(), W < 620 ? 37 : H < 480 ? 33 : 43); const u = G.S.units.find(u => u.team === G.eye), b = G.S.b.find(b => b.o === G.eye); const [x, y] = FA.pos(G.S.w, u ? u.i : b ? b.i : 0, cam.S); cam.x = W / 2 - x; cam.y = H / 2 - y; clamp(); goal = null; };
/* bring a field into the calm middle of the picture, only if it isn't there already */
G.focus = (i, now) => { const [x, y] = scr(i), mx = Math.min(110, W * .2), t = PAD.t + 34, b = H - (W < 620 ? 180 : 130); if (x > mx && x < W - mx && y > t && y < b) return; const o = { x: cam.x, y: cam.y }; cam.x += W / 2 - x; cam.y += (t + b) / 2 - y; clamp(); goal = { x: cam.x, y: cam.y }; if (!now && !calm()) { cam.x = o.x; cam.y = o.y; } dirty = 9; };
function zoom(f, x, y) { const a = cam.S; cam.S *= f; const lim = Math.max(80, W / 9); cam.S = Math.max(minS(), Math.min(lim, cam.S)); const k = cam.S / a; cam.x = x - (x - cam.x) * k; cam.y = y - (y - cam.y) * k; goal = null; clamp(); dirty = 9; }
G.zoom = f => zoom(f, W / 2, H / 2);

/* ---------- drawing ---------- */
const gc = document.createElement('canvas'), gx = gc.getContext('2d'), gv = { S: 0, ox: 0, oy: 0, ver: -1 }, M = 130; let dirty = 9, pinch = false, last = 0, amb = 0;
function ground() {
  const ratio = cam.S / (gv.S || 1), far = Math.abs(cam.x - gv.ox) > M || Math.abs(cam.y - gv.oy) > M;
  if (gv.ver !== gver || (ratio !== 1 && !(pinch && ratio > .7 && ratio < 1.4)) || (ratio === 1 && far) || !gv.S) {
    const w = Math.round((W + 2 * M) * dpr), h = Math.round((H + 2 * M) * dpr); if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; }
    gv.S = cam.S; gv.ox = cam.x; gv.oy = cam.y; gv.ver = gver; FA.ground(gx, G.S, { S: cam.S, ox: cam.x + M, oy: cam.y + M, W: W + 2 * M, H: H + 2 * M, dpr }, G.S.fog && G.eye >= 0 ? FL.vision(G.S, G.eye) : null);
  }
  const k = cam.S / gv.S; cx.drawImage(gc, cam.x - (gv.ox + M) * k, cam.y - (gv.oy + M) * k, gc.width / dpr * k, gc.height / dpr * k);
}
const tile = (i, f) => { const [x, y] = scr(i); if (x < -cam.S || y < -cam.S || x > W + cam.S || y > H + cam.S) return; cx.save(); cx.translate(x, y); cx.scale(cam.S / 50, cam.S / 50); f(); cx.restore(); };
function draw(t) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); if (!G.S) return; const s = G.S, S = cam.S, puls = calm() ? .5 : .5 + .5 * Math.sin(t * 5); ground();
  const Z = danger || (look && look.z); if (Z) for (let i = 0; i < Z.length; i++) if (Z[i]) tile(i, () => { FA.hex(cx, .96); cx.fillStyle = 'rgba(226,42,58,.24)'; cx.fill(); cx.save(); cx.clip(); cx.strokeStyle = 'rgba(200,20,40,.4)'; cx.lineWidth = 4; cx.beginPath(); for (let a = -80; a < 80; a += 20) { cx.moveTo(a - 30, 40); cx.lineTo(a + 30, -40); } cx.stroke(); cx.restore(); });
  if (R && !plan) { const set = R.set; for (const i of R.list) if (i !== sel.i) tile(i, () => { FA.hex(cx, .985); cx.fillStyle = 'rgba(255,255,255,.42)'; cx.fill(); cx.fillStyle = 'rgba(21,87,255,.9)'; cx.beginPath(); cx.ellipse(0, 0, 6, 5, 0, 0, 7); cx.fill(); for (let d = 0; d < 6; d++) { const j = s.g.nb[i * 6 + d]; if (set.has(j)) continue; const [a, b] = FA.EDGE[d]; FA.line(cx, '#fff', 5, FA.CO[a][0] * .96, FA.CO[a][1] * .96, FA.CO[b][0] * .96, FA.CO[b][1] * .96); } }); }
  const way = plan ? plan.path : R && hov >= 0 && hov !== sel.i && R.set.has(hov) && !sel.mv ? FL.path(R, hov) : null; if (way) { const P = way; for (let k = 1; k < P.length; k++) { const [a, b] = scr(P[k - 1]), [c, d] = scr(P[k]); FA.line(cx, 'rgba(255,255,255,.95)', S * .2, a, b, c, d); FA.line(cx, '#1557ff', S * .11, a, b, c, d); } if (P.length > 1) tile(P[P.length - 1], () => { FA.hex(cx, .9); cx.strokeStyle = '#1557ff'; cx.lineWidth = 6; cx.stroke(); }); }
  if (sel) tile(sel.i, () => { FA.hex(cx, .9); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 7; cx.stroke(); });
  if (hint >= 0) tile(hint, () => { for (const q of [0, .5]) { const p = calm() ? .4 : (t * .8 + q) % 1; cx.globalAlpha = 1 - p; FA.hex(cx, .75 + p * .6); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 7; cx.stroke(); } cx.globalAlpha = 1; });
  for (const b of s.b) { const [x, y] = scr(b.i); if (x < -S || y < -S || x > W + S || y > H + S * 2) continue; const k = S / 50; cx.save(); cx.translate(x, y - S * .1); cx.scale(k, k);
    if (b.o >= 0 && b.k !== 'mine') { const f = { hq: [0, -60], city: [23, -42], factory: [-30, -30], airport: [-25, -56], harbor: [-22, -30], lab: [-8, -38], radar: [-16, -4], bunker: [0, -28] }[b.k]; FA.flag(cx, f[0], f[1], FA.TEAM[b.o], calm() ? 0 : t + b.i, b.k === 'hq' ? 32 : 24, S < 24); }
    if (b.s >= 0) { cx.globalAlpha = .55 + puls * .45; FA.hex(cx, .92, 5); cx.strokeStyle = FA.TEAM[b.s].c; cx.lineWidth = 9; cx.stroke(); cx.globalAlpha = 1; } cx.restore();
    if (b.k === 'factory' && !calm() && S > 24) { for (let a = 0; a < 3; a++) { const p = (t * .35 + a / 3 + b.i * .13) % 1; cx.globalAlpha = .5 * (1 - p); FA.dot(cx, '#fff', x + S * (.5 + p * .3), y - S * (1.15 + p * .7), S * (.07 + p * .12)); } cx.globalAlpha = 1; }
    if (b.o === G.eye && s.turn === G.eye && !G.busy && !b.used && FL.B[b.k].make && !s.g.at[b.i] && G.can && G.can.has(b.i)) { const q = y - S * 1.35 - puls * S * .1; FA.dot(cx, '#c98d00', x, q + 2, S * .25); FA.dot(cx, '#ffc21a', x, q, S * .25); cx.fillStyle = '#10162b'; cx.font = `800 ${S * .4}px Rubik, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('+', x, q + 1); } }
  const L = [...V.values()].filter(v => v.show > 0).sort((a, b) => a.y - b.y || a.x - b.x);
  for (const v of L) drawUnit(v, t, S, puls);
  for (const u of hits) { const v = V.get(u.id); if (!v || !v.show) continue; const x = v.x * S + cam.x, y = v.y * S + cam.y, on = plan && plan.v === u, r = S * (on ? .62 : .5 + puls * .05); cx.strokeStyle = '#fff'; cx.lineWidth = S * .16; const ring = () => { cx.beginPath(); cx.ellipse(x, y - S * .1, r, r * .85, 0, 0, 7); cx.stroke(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.beginPath(); cx.moveTo(x + a * r * .72, y - S * .1 + b * r * .6); cx.lineTo(x + a * r * 1.25, y - S * .1 + b * r * 1.05); cx.stroke(); } }; ring(); cx.strokeStyle = '#e2203a'; cx.lineWidth = S * .085; ring(); }
  if (plan && plan.f) { const v = V.get(plan.v.id), a = plan.path[plan.path.length - 1], [x, y] = scr(a); if (v) big('-' + plan.f.n, v.x * S + cam.x, v.y * S + cam.y - S * 1.25, S * .56, plan.f.kill ? '#ff2d47' : '#e2203a', plan.f.kill); big(plan.f.back ? '-' + plan.f.back : '0', x, y - S * 1.25, S * .46, plan.f.back ? '#b4530a' : '#0b7f4d'); }
  if (keysOn && cur >= 0) tile(cur, () => { FA.hex(cx, 1); cx.strokeStyle = '#10162b'; cx.lineWidth = 8; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = 4; cx.stroke(); });
  for (const f of fx) { const p = (t - f.t) / f.d; if (p >= 0 && p <= 1) f.f(p, S); } if (s.wx.now !== 'sun') weather(t, s.wx.now); if (G.paint) G.paint(cx, t, S);
}
function big(txt, x, y, z, col, dead) { cx.font = `800 ${z}px Rubik, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const w = cx.measureText(txt).width + z * .7; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x - w / 2 - 2, y - z * .7 - 2, w + 4, z * 1.4 + 4, z * .45); cx.fill(); cx.fillStyle = col; cx.beginPath(); cx.roundRect(x - w / 2, y - z * .7, w, z * 1.4, z * .4); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(txt, x, y + z * .06); if (dead) { cx.lineWidth = z * .12; cx.strokeStyle = '#fff'; } }
function drawUnit(v, t, S, puls) {
  const u = v.u, air = U[v.t].mc === 5, x = v.x * S + cam.x + (v.sx || 0) * S, y0 = v.y * S + cam.y; if (x < -S * 2 || x > W + S * 2 || y0 < -S * 2 || y0 > H + S * 3) return;
  const mine = v.team === G.eye && G.S.turn === G.eye && !G.busy, mode = mine ? (canAct(u) ? 1 : 2) : 0, bob = air && !calm() ? Math.sin(t * 2.4 + v.id) * S * .05 : 0, lift = air ? S * .36 : v.t === 'hover' ? S * .06 : 0, hop = mine && sel === u && !calm() ? Math.abs(Math.sin(t * 5)) * S * .1 : 0, y = y0 - lift + bob - hop + (G.S.g.bi[v.u.i] >= 0 && !air ? S * .16 : S * .04);
  cx.globalAlpha = v.show * .28; FA.dot(cx, '#10162b', x, y0 + S * .3, S * (air ? .42 : .6), S * (air ? .13 : .2)); cx.globalAlpha = v.show; FA.unit(cx, v.t, v.team, v.boat, x, y, S, dpr, v.flip, mode); 
  if (v.t === 'heli' || v.t === 'drone') { cx.strokeStyle = 'rgba(30,38,70,.75)'; cx.lineWidth = Math.max(1.5, S * .06); const w = S * .85 * (calm() ? 1 : Math.abs(Math.cos(t * 22 + v.id))); if (v.t === 'heli') { cx.beginPath(); cx.moveTo(x - w, y - S * .78); cx.lineTo(x + w, y - S * .78); cx.stroke(); } }
  if (v.flash) { cx.globalAlpha = v.flash * .8; FA.dot(cx, '#fff', x, y - S * .3, S * .55); cx.globalAlpha = 1; }
  if (v.hp < 10) { const z = S * .36, w = z * 1.35; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x + S * .16 - 1.5, y0 + S * .12 - 1.5, w + 3, z * 1.15 + 3, z * .4); cx.fill(); cx.fillStyle = v.hp <= 3 ? '#c4122e' : v.hp <= 6 ? '#a84a00' : '#242c48'; cx.beginPath(); cx.roundRect(x + S * .16, y0 + S * .12, w, z * 1.15, z * .35); cx.fill(); cx.fillStyle = '#fff'; cx.font = `800 ${z}px Rubik, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(Math.max(0, v.hp), x + S * .16 + w / 2, y0 + S * .12 + z * .62); }
  const l = FL.level(u); for (let a = 0; a < l; a++) { FA.sign(cx, 'star', x - S * .52 + a * S * .23, y0 + S * .33, S * .15, '#7a4c00'); FA.sign(cx, 'star', x - S * .52 + a * S * .23, y0 + S * .315, S * .115, l === 3 ? '#ffd23f' : l === 2 ? '#eef2fb' : '#f0a266'); }
  if (u.cut) { cx.globalAlpha = .6 + puls * .4; FA.dot(cx, '#e2203a', x - S * .5, y - S * .7, S * .19); cx.fillStyle = '#fff'; cx.font = `800 ${S * .3}px Rubik, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('!', x - S * .5, y - S * .69); } cx.globalAlpha = 1;
}
function weather(t, w) {
  if (w === 'mist') { cx.fillStyle = 'rgba(240,245,255,.22)'; cx.fillRect(0, 0, W, H); for (let a = 0; a < 5; a++) { const x = ((a * 337 + (calm() ? 0 : t * 14)) % (W + 500)) - 250; cx.fillStyle = 'rgba(255,255,255,.16)'; cx.beginPath(); cx.ellipse(x, H * (.15 + a * .18), 240, 34, 0, 0, 7); cx.fill(); } return; }
  cx.fillStyle = w === 'storm' ? 'rgba(20,28,70,.24)' : 'rgba(30,50,100,.12)'; cx.fillRect(0, 0, W, H); cx.strokeStyle = 'rgba(225,240,255,.55)'; cx.lineWidth = 1.6; cx.beginPath(); const n = Math.min(90, W * H / 9000), sp = calm() ? 0 : w === 'storm' ? 900 : 620; for (let a = 0; a < n; a++) { const x = (a * 97.3 + t * 60) % (W + 40) - 20, y = (a * 173.7 + t * sp + (a % 7) * 60) % (H + 40) - 20; cx.moveTo(x, y); cx.lineTo(x - 4, y + 15); } cx.stroke();
}
function frame(ms) {
  requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last); last = t; if (!G.S || document.hidden) return;
  if (goal) { const k = 1 - Math.exp(-dt * 11); cam.x += (goal.x - cam.x) * k; cam.y += (goal.y - cam.y) * k; dirty = 3; if (Math.abs(goal.x - cam.x) + Math.abs(goal.y - cam.y) < 1) { cam.x = goal.x; cam.y = goal.y; goal = null; } }
  G.t = t; steps(t); if (fx.length) { dirty = 3; fx = fx.filter(f => t - f.t <= f.d); }
  if (!dirty && t - amb < (sel || hint >= 0 ? .03 : .065)) return; amb = t; if (dirty) dirty--; draw(t);
}

/* ---------- small films: one step after the other ---------- */
const film = (d, f, a, z) => Q.push({ d: d / 1000, f, a, z, t: -1 }), done = () => Q.length ? new Promise(r => waiters.push(r)) : Promise.resolve();
function steps(t) {
  let guard = 0; const sp = SPEED[opt.speed] || 1.25; while (Q.length && guard++ < 500) { const q = Q[0]; dirty = 3; if (q.t < 0) { q.t = t; if (q.a) q.a(); } const p = skip || !q.d ? 1 : Math.min(1, (t - q.t) * sp * boost / q.d); if (q.f) q.f(p); if (p < 1) return; Q.shift(); if (q.z) q.z(); }
  if (!Q.length && waiters.length) { const w = waiters; waiters = []; w.forEach(f => f()); }
}
const pop = (d, f) => { if (!skip) fx.push({ t: G.t || 0, d, f }); };
const say = (i, txt, col) => { const [a, b] = at(i); pop(1.1, (p, S) => { cx.globalAlpha = Math.min(1, (1 - p) * 2.5); big(txt, a * S + cam.x, b * S + cam.y - S * (1 + p * .55), S * .48, col); cx.globalAlpha = 1; }); };
const boom = (i, k = 1) => { const [a, b] = at(i), P = Array.from({ length: calm() ? 5 : 15 }, (_, n) => [Math.cos(n * 2.4), Math.sin(n * 2.4), .4 + (n * 37 % 10) / 14, ['#ffd23f', '#ff8a2e', '#e2473f', '#5b6685'][n % 4]]); pop(.6, (p, S) => { const x = a * S + cam.x, y = b * S + cam.y - S * .3; cx.globalAlpha = 1 - p; FA.dot(cx, '#fff', x, y, S * .5 * k * Math.min(1, p * 5) * (1 - p)); for (const [u, v, r, c] of P) { const z = S * .24 * k * (1 - p * .8); cx.fillStyle = c; cx.fillRect(x + u * r * S * k * p * 1.3 - z / 2, y + v * r * S * k * p - S * p * (1 - p) * .9 - z / 2, z, z); } cx.globalAlpha = 1; }); };
const snd = { inf: () => { for (let a = 0; a < 3; a++) GS.tone(520 - a * 30, .04, 'square', .05, a * .07, 200); }, tank: () => { GS.tone(150, .16, 'square', .1, 0, 45); GS.tone(70, .22, 'sawtooth', .07, .02, 35); }, rocket: () => { GS.tone(240, .3, 'sawtooth', .06, 0, 900); GS.tone(90, .25, 'square', .08, .26, 35); }, laser: () => GS.tone(1700, .3, 'sine', .1, 0, 240), boom: () => { GS.tone(110, .34, 'sawtooth', .1, 0, 30); GS.tone(60, .4, 'square', .06, .03, 25); } };
const shotKind = t => ['inf', 'eng', 'scout', 'drone', 'jet'].includes(t) ? 'inf' : t === 'laser' || t === 'hover' ? 'laser' : ['rpg', 'rocket', 'heli', 'sub'].includes(t) ? 'rocket' : 'tank';
/* turn what the rules say happened into film steps */
G.show = ev => {
  const s = G.S, eye = G.eye, seen = i => !s.fog || eye < 0 || FL.vision(s, eye)[i];
  for (const e of ev) {
    if (e.e === 'move') {
      const u = FL.unit(s, e.u) || null, v = V.get(e.u); if (!v) continue; const pts = e.path.map(at), was = v.show > 0, ok = !u || eye < 0 || FL.sees(s, eye, u), n = e.path.length - 1, own = FL.friends(s, v.team, eye < 0 ? v.team : eye); if (!own && !was && !ok && !e.path.some(seen)) { film(0, () => { [v.x, v.y] = pts[n]; v.boat = e.b1; }); continue; }
      const T = U[v.t], per = T.mc === 5 ? 62 : T.mc === 0 ? 105 : 78; let k0 = -1; film(per * n, p => { const q = p * n, k = Math.min(n - 1, Math.floor(q)), r = q - k; v.x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * r; v.y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * r; if (pts[k + 1][0] !== pts[k][0]) v.flip = pts[k + 1][0] < pts[k][0]; v.show = own || seen(e.path[r > .5 ? k + 1 : k]) && (ok || was) ? 1 : 0; if (k !== k0) { k0 = k; v.boat = FL.isSea(s, e.path[k + 1]) && T.mc < 5 && T.mc !== 3 ? 1 : 0; if (!skip && v.show) T.mc === 0 ? GS.tone(170 + (k % 2) * 40, .03, 'triangle', .05) : GS.tone(T.mc === 5 ? 210 : 80 + (k % 2) * 10, .07, 'triangle', .05); } }, () => { if (!own && ok) G.focus(e.path[n]); }, () => { v.boat = e.b1; v.show = own || ok ? 1 : 0; });
    } else if (e.e === 'hit') {
      const a = V.get(e.a), b = V.get(e.b), vis = eye < 0 || seen(e.bi) || seen(e.ai); if (!b) continue; const [ax, ay] = at(e.ai), [bx, by] = at(e.bi), d = Math.hypot(bx - ax, by - ay) || 1, kind = shotKind(e.t), far = d > 2;
      if (!vis) { film(0, () => { b.hp -= e.n; }); continue; }
      film(far ? 400 : 240, p => { if (a) a.sx = -Math.sin(Math.min(1, p * 3) * Math.PI) * .12 * Math.sign(bx - ax || 1); }, () => { G.focus(e.bi); if (a) { a.flip = bx < ax - .01 ? true : bx > ax + .01 ? false : a.flip; if (a.show) snd[kind] && !skip && snd[kind](); }
        pop(far ? .34 : .2, (p, S) => { const h = far && kind !== 'laser' ? Math.sin(p * Math.PI) * 1.5 : 0, X = q => (ax + (bx - ax) * q) * S + cam.x, Y = q => (ay + (by - ay) * q - .35) * S + cam.y; if (kind === 'laser') { FA.line(cx, '#ff4fc0', S * .16 * (1 - p), X(0), Y(0), X(1), Y(1)); FA.line(cx, '#fff', S * .06, X(0), Y(0), X(1), Y(1)); } else if (kind === 'inf') { for (let k = 0; k < 3; k++) { const q = p * 1.3 - k * .15; if (q > 0 && q < 1) FA.line(cx, '#fff3b0', S * .07, X(q), Y(q), X(Math.min(1, q + .12)), Y(Math.min(1, q + .12))); } } else { FA.dot(cx, '#10162b', X(p), Y(p) - h * S, S * .13); FA.dot(cx, '#ffb52e', X(p), Y(p) - h * S, S * .08); if (p < .4) FA.dot(cx, '#ffe27a', X(.18), Y(.18), S * .3 * (1 - p * 2.5)); } }); }, () => { if (a) a.sx = 0; b.hp -= e.n; b.show = b.show || (seen(e.bi) ? 1 : 0); if (!skip) { boom(e.bi, .55); say(e.bi, '-' + e.n, '#e2203a'); GS.tone(130, .1, 'square', .06, 0, 60); } });
      film(170, p => { b.flash = calm() ? 0 : 1 - p; b.sx = calm() ? 0 : Math.sin(p * 18) * .06 * (1 - p); }, null, () => { b.flash = b.sx = 0; });
    } else if (e.e === 'die') { const v = V.get(e.u); if (!v) continue; film(v.show || seen(e.i) ? 260 : 0, p => { v.show = Math.max(0, 1 - p); }, () => { if (v.show && !skip) { boom(e.i, 1.25); snd.boom(); } }, () => V.delete(e.u)); }
    else if (e.e === 'hurt' || e.e === 'heal') { const v = V.get(e.u); if (!v) continue; film(v.show ? 60 : 0, null, () => { v.hp += e.e === 'heal' ? e.n : -e.n; if (v.show) { say(e.i, (e.e === 'heal' ? '+' : '-') + e.n, e.e === 'heal' ? '#0b7f4d' : '#e2203a'); if (e.e === 'hurt' && !skip) boom(e.i, .5); } }); }
    else if (e.e === 'take' || e.e === 'siege') film(e.e === 'take' ? 300 : 200, null, () => { gver++; const [a, b] = at(e.i), c = FA.TEAM[e.team].c; if (!skip) { pop(.7, (p, S) => { cx.globalAlpha = 1 - p; cx.strokeStyle = c; cx.lineWidth = S * .2 * (1 - p); cx.beginPath(); cx.ellipse(a * S + cam.x, b * S + cam.y, S * (.5 + p * 2.2), S * (.4 + p * 1.8), 0, 0, 7); cx.stroke(); cx.globalAlpha = 1; }); if (e.team === eye) { [523, 659, 784].forEach((f, k) => GS.tone(f, .12, 'triangle', .12, k * .08)); if (e.e === 'take' && FL.B[e.k] && FL.B[e.k].pay) say(e.i, '+' + FL.B[e.k].pay, '#a86f00'); } else if (e.was === eye || e.of === eye) { GS.tone(300, .25, 'triangle', .12, 0, 140); G.focus(e.i); } } if (e.e === 'siege') { say(e.i, e.team === eye ? 'Hold it for 1 round!' : 'Push them out!', c); } });
    else if (e.e === 'buy') film(220, p => { const v = V.get(e.u); if (v) v.sy = p; }, () => { const u = FL.unit(s, e.u); if (u) addV(u); if (e.team === eye) GS.sfx('place'); });
    else if (e.e === 'medal') film(150, null, () => { const v = V.get(e.u); if (v && v.show) { say(e.i, 'Medal!', '#a86f00'); if (v.team === eye) GS.sfx('point'); } });
    else if (e.e === 'trap') film(300, null, () => { say(e.i, 'Trap!', '#e2203a'); GS.sfx('error'); sync(); });
    else if (e.e === 'bridge' || e.e === 'dig') film(200, null, () => { gver++; GS.sfx('place'); });
    else if (e.e === 'power') film(500, null, () => { banner(FL.GEN[e.gen].pw + '!', FA.TEAM[e.team].c); GS.sfx('level'); });
    else if (e.e === 'out') film(300, null, () => { sync(); gver++; GS.toast(s.teams[e.team].name + (e.how === 'quit' ? ' gives up. Its cities are free now.' : ' is out. Its cities are free now.')); });
    else if (e.e === 'wx') film(0, null, () => { gver++; if (!s.over) GS.toast(FL.WX[e.now].n + ': ' + FL.WX[e.now].d); });
    if (G.onEvent) G.onEvent(e);
  }
  film(0, null, null, () => { sync(); }); return done();
};
const addV = u => { const [x, y] = at(u.i), o = V.get(u.id); const v = { id: u.id, u, t: u.t, team: u.team, x, y, hp: u.hp, boat: u.boat, flip: o ? o.flip : x > at(0)[0] + G.S.w * .75, show: G.eye < 0 || FL.sees(G.S, G.eye, u) ? 1 : 0 }; V.set(u.id, v); return v; };
function sync() { const old = V; V = new Map(); for (const u of G.S.units) { const o = old.get(u.id); if (o) V.set(u.id, o); addV(u); } gver++; dirty = 9; money(); }
function money() { const s = G.S, te = s.teams[s.turn]; G.can = new Set(); if (s.turn === G.eye) for (const b of s.b) if (b.o === G.eye && FL.B[b.k].make && FL.shop(s, G.eye, b).some(k => FL.price(s, G.eye, k) <= te.money)) G.can.add(b.i); hud(); }
function banner(txt, col) { const b = $('#banner'); b.textContent = txt; b.style.background = col; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); stage.classList.toggle('calm', calm()); }
G.banner = banner; G.sync = sync; G.resize = resize;

/* ---------- choosing and doing ---------- */
const canAct = u => !u.dn && (!u.mv || FL.targets(G.S, u).length > 0 || (U[u.t].fix && acts(u).length > 0));
function acts(u) { const s = G.S, L = []; if (u.dn || !U[u.t].fix || u.boat) return L; if (FL.fixable(s, u).length) L.push({ k: 'fix', u: u.id, n: '🔧 Repair friends' }); for (let d = 0; d < 6; d++) { const j = s.g.nb[u.i * 6 + d]; if (j >= 0 && s.t[j] === 'r') { L.push({ k: 'bridge', u: u.id, at: j, n: '🌉 Bridge ' + ['↘', '↗', '↑', '↖', '↙', '↓'][d] }); } } if (!s.f[u.i] && !FL.bAt(s, u.i) && !'r='.includes(s.t[u.i])) L.push({ k: 'dig', u: u.id, n: '⛏ Dig a trench' }); return L; }
/* everything this unit could hit, also after moving, with the best place to shoot from */
function reachTargets(u) {
  const s = G.S, m = new Map(); if (u.dn || !U[u.t].r[1]) return m; const from = u.mv || U[u.t].still ? [u.i] : R.list;
  for (const v of s.units) { if (!FL.war(s, v.team, u.team) || !FL.sees(s, u.team, v)) continue; let b = null, bv = -1e9; for (const i of from) { if (!FL.canHit(s, u, v, i) || (U[u.t].mc < 3 && FL.isSea(s, i))) continue; const f = FL.fight(s, u, v, i), q = f.n * 10 - f.back * 8 + (i === u.i ? 3 : 0) + (FL.T[s.t[i]].d || 0) * .06 - R.D[i] * .05 + (FL.bAt(s, i) && U[u.t].take ? 2 : 0); if (q > bv) { bv = q; b = { v, i, f }; } } if (b) m.set(v.id, b); } return m;
}
function select(u) { sel = u; plan = null; look = null; hits = []; R = null; if (u) { R = u.mv ? { list: [u.i], D: { [u.i]: 0 }, P: [] } : FL.reach(G.S, u); R.set = new Set(R.list); R.hit = reachTargets(u); hits = [...R.hit.values()].map(h => h.v); GS.tone(620, .05, 'triangle', .1); if (u.mv && !hits.length && !acts(u).length) { sel = R = null; } } info(); dirty = 9; }
const mine = u => u && u.team === G.eye && G.S.turn === G.eye && !G.busy;
G.tap = i => {
  const s = G.S; if (!s || G.busy) { if (G.busy) hurry(); return; } if (G.onTap && G.onTap(i)) return; if (i < 0) return select(null); const o = FL.at(s, i), seen = o && FL.sees(s, G.eye, o) ? o : null;
  if (sel) { if (seen && R.hit.has(seen.id)) { if (plan && plan.v === seen && !(plan.soft && G.meta.k === 0 && G.S.round === 1)) return G.strike(); aim(seen); return; } if (seen !== sel && !(mine(seen)) && R.set.has(i) && i !== sel.i && !sel.mv) return G.go({ k: 'move', u: sel.id, to: i }); if (seen === sel) return select(null); if (plan) { plan = null; info(); dirty = 9; if (!mine(seen)) return; } if (seen && FL.war(s, seen.team, G.eye)) { const r = FL.range(s, sel), n = FL.dist(s, sel.i, seen.i); GS.toast(U[sel.t].a[FL.cls(seen)] ? U[sel.t].still && sel.mv ? 'It has moved. It can shoot next turn.' : n < r[0] ? 'Too close for these guns.' : 'Too far away this turn.' : U[sel.t].n + ' can not hit ' + FL.CLASS[FL.cls(seen)] + '.'); select(null); return peek(seen); } }
  if (mine(seen)) { if (seen.dn || (seen.mv && !canAct(seen))) { select(null); return peek(seen); } return select(seen); } select(null); if (seen) return peek(seen); const b = FL.bAt(s, i); if (b && b.o === G.eye && FL.B[b.k].make && s.turn === G.eye) return G.shop(b); field(i);
};
function aim(v) { const h = R.hit.get(v.id); plan = { v, i: h.i, f: FL.fight(G.S, sel, v, h.i, h.L = [], h.M = []), path: FL.path(R, h.i), L: h.L }; GS.tone(440, .06, 'square', .05); info(); dirty = 9; }
G.strike = async () => { if (!plan || !sel) return; const p = plan, u = sel; if (p.i !== u.i) { if (!await G.go({ k: 'move', u: u.id, to: p.i }, true)) return; if (u.i !== p.i || !FL.unit(G.S, u.id)) return select(null); } await G.go({ k: 'hit', u: u.id, v: p.v.id }); };
/* do one action of the player who sits here */
G.go = async (a, more) => {
  const s = G.S, before = a.k === 'move' ? JSON.stringify(s) : null, known = s.units.filter(v => FL.war(s, v.team, G.eye) && FL.sees(s, G.eye, v)).length; const ev = FL.act(s, a); if (!ev) { GS.sfx('error'); return false; }
  sel = plan = R = look = null; hits = []; hint = -1; G.busy = true; quiet(true); info(); await G.show(ev); if (G.S !== s) return false; G.busy = false; quiet(false); if (dangerOn) zones();
  if (a.k === 'move' && !ev.some(e => e.e === 'trap') && s.units.filter(v => FL.war(s, v.team, G.eye) && FL.sees(s, G.eye, v)).length <= known) undo.push(before); else undo = []; save(); hud(); if (s.over) { G.finish(); return true; } if (G.after) G.after(a, ev);
  if (a.k === 'move' && !more) { const u = FL.unit(s, a.u); if (u && canAct(u)) select(u); } return true;
};
G.undo = () => { if (G.busy || !undo.length) return; G.S = FL.wake(JSON.parse(undo.pop())); select(null); sync(); GS.sfx('click'); if (dangerOn) zones(); save(); };
G.next = () => { if (G.busy) return; const L = G.S.units.filter(u => u.team === G.eye && canAct(u)); if (!L.length) return; const k = L.indexOf(sel), u = L[(k + 1) % L.length]; G.focus(u.i); cur = u.i; select(u); };
G.end = async () => { if (G.busy || !G.S || G.S.over || G.S.turn !== G.eye) return; select(null); undo = []; G.sheet(null); GS.sfx('click'); await pass(); };
async function pass() { const s = G.S, id = run; G.busy = true; quiet(true); hint = -1; await G.show(FL.act(s, { k: 'end' })); if (id === run) turn(); }
/* whose turn is it now? */
async function turn() {
  const s = G.S, id = run, te = s.teams[s.turn]; if (s.over) return G.finish(); hud();
  boost = 1; if (!te.ai) { skip = false; const people = s.teams.filter(t => !t.ai && !t.out); if (people.length > 1) { G.eye = -1; V.forEach(v => v.show = 0); G.eye = te.id; await G.handOver(te); if (id !== run) return; } G.eye = te.id; G.busy = false; quiet(false); sync(); if (dangerOn) zones(); banner(people.length > 1 ? te.name + ': your turn' : 'Your turn', FA.TEAM[te.id].c); GS.say('Your turn. Round ' + s.round + '. ' + te.money + ' coins.'); if (people.length > 1) G.home(); save(); if (G.onTurn) G.onTurn(); return; }
  G.busy = true; quiet(true); if (G.onAi) { await G.onAi(te); if (id !== run) return; } let tries = 0; boost = 1 + Math.max(0, s.units.filter(u => u.team === te.id).length - 6) * .07 + (s.teams.filter(t => t.ai && !t.out).length - 1) * .45; // big armies play faster, so nobody has to wait
  for (;;) { const p = await think(s, te); if (id !== run) return; let bad = false; for (const a of p) { const ev = FL.act(s, a); if (!ev) { bad = true; break; } await G.show(ev); if (id !== run) return; if (s.over) return G.finish(); if (ev.some(e => e.e === 'trap')) { bad = true; break; } } if (!bad || ++tries > 3) break; }
  await G.show(FL.act(s, { k: 'end' })); if (id === run) turn();
}
let worker = null, asked = 0; const wait = new Map();
function think(s, te) {
  if (worker === null) { try { worker = new Worker('worker.js'); worker.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (f) f(e.data.p); }; worker.onerror = () => { worker = false; wait.forEach(f => f(null)); wait.clear(); }; } catch (e) { worker = false; } }
  const own = () => { try { return AI.plan(s, te.id, te.ai, 400); } catch (e) { return []; } }; if (!worker) return Promise.resolve(own()); const id = ++asked; return new Promise(r => { wait.set(id, p => r(p || own())); worker.postMessage({ id, s: JSON.parse(JSON.stringify(s)), me: te.id, lvl: te.ai, ms: 1500 }); });
}
const hurry = () => { if (G.S && G.S.turn !== G.eye) skip = true; };
const quiet = on => stage.classList.toggle('busy', on && G.S.turn !== G.eye);
function zones() { const s = G.S; danger = null; if (dangerOn) { danger = new Uint8Array(s.w * s.h); for (const v of s.units) if (FL.war(s, v.team, G.eye) && FL.sees(s, G.eye, v)) FL.danger(s, v, null, danger); } dirty = 9; }
G.danger = b => { dangerOn = !dangerOn; b.classList.toggle('on', dangerOn); b.setAttribute('aria-pressed', dangerOn); zones(); GS.sfx('click'); if (dangerOn) GS.toast('Red: the enemies you see can hit you there next turn.'); };

/* ---------- words and buttons around the map ---------- */
function hud() {
  const s = G.S, f = $('#facts'); if (!s) return; const te = s.teams[Math.max(0, G.eye)]; f.textContent = ''; const a = el('span', '', '🪙 '); a.append(el('b', '', te.money)); const pay = FL.income(s, te.id); if (pay) a.append(el('small', '', ' +' + pay)); a.title = 'Coins, and what you get every round'; f.append(a, el('span', '', '⏳ ' + s.round + (G.meta.limit ? '/' + G.meta.limit : ''))); if (s.wx.on) { const w = el('span', '', { sun: '☀', rain: '🌧', mist: '🌫', storm: '⛈' }[s.wx.now]); w.title = FL.WX[s.wx.now].n + '. Next: ' + FL.WX[s.wx.next].n; f.append(w); }
  const sh = el('div', 'share'), tot = s.b.filter(b => b.k !== 'bunker').length; s.teams.forEach(t => { const n = FL.cities(s, t.id); if (n) { const i = el('i'); i.style.cssText = `flex:${n} 0 0;background:${FA.TEAM[t.id].c}`; sh.append(i); } }); const n0 = s.b.filter(b => b.o < 0 && b.k !== 'bunker').length; if (n0) { const i = el('i'); i.style.cssText = `flex:${n0} 0 0`; sh.append(i); } sh.title = 'Who owns the ' + tot + ' buildings'; f.append(sh);
  const left = s.units.filter(u => u.team === G.eye && canAct(u)).length; $('#nextU').textContent = '▶ Next (' + left + ')'; $('#nextU').disabled = !left; $('#undo').disabled = !undo.length; const e = $('#endT'); e.classList.toggle('gold', !left); const tk = $('#who'); if (tk) { tk.textContent = s.teams[s.turn].name + ' is moving'; tk.style.borderColor = FA.TEAM[s.turn].c; } if (G.moreHud) G.moreHud();
}
const box = $('#info'); function info() { if (!sel) { box.hidden = true; return; } plan ? forecast() : card(sel, true); }
function card(u, own) {
  const s = G.S, K = U[u.t], te = s.teams[u.team]; box.hidden = false; box.textContent = ''; box.append(FA.icon('unit', u.t, u.team, 54)); const t = el('div', 'txt'), h = el('div'); h.append(el('b', '', (own ? '' : te.name + ' ') + K.n + ' ' + '★'.repeat(FL.level(u))), el('span', 'why', '  ' + u.hp + '/10')); t.append(h); let line = K.d; if (u.cut) line = 'Cut off! No way home: it is weaker and loses health.'; else if (u.boat) line = 'In a landing boat. It can not fight on the water.'; else if (own && u.mv && !hits.length) line = K.still ? 'It moved, so it can shoot next turn.' : 'Nobody to hit from here.'; t.append(el('div', 'why', line)); if (own) { const L = acts(u); if (L.length) { const r = el('div', 'acts'); L.slice(0, 4).forEach(a => r.append(btn(a.n, 'btn', () => G.go({ k: a.k, u: a.u, at: a.at })))); t.append(r); } } box.append(t);
}
function peek(u) { look = { z: FL.war(G.S, u.team, G.eye) ? FL.danger(G.S, u) : null }; card(u, false); dirty = 9; }
function forecast() {
  const p = plan, f = p.f; box.hidden = false; box.textContent = ''; const t = el('div', 'txt'), r = el('div', 'vs'); r.append(FA.icon('unit', sel.t, sel.team, 46)); const a = el('b', f.back ? 'num-bad' : 'num-good', sel.hp + ' → ' + Math.max(0, sel.hp - f.back)); r.append(a, el('span', '', ' ⚔ ')); const v = FA.icon('unit', p.v.t, p.v.team, 46); v.style.transform = 'scaleX(-1)'; r.append(el('b', 'num-good', p.v.hp + ' → ' + (p.v.hp - f.n)), v); t.append(r);
  t.append(el('div', 'why', f.kill ? 'It will be destroyed.' : f.back ? 'They lose ' + f.n + ', you lose ' + f.back + '.' : 'They lose ' + f.n + '. They can not hit back.')); if (p.L.length) t.append(el('div', 'why', p.L.map(([w, n]) => w + ' ' + (n > 0 ? '+' : '') + n + '%').join(' · '))); const q = el('div', 'acts'); q.append(btn('⚔ Attack', 'btn gold', G.strike), btn('✕', 'btn', () => { plan = null; info(); dirty = 9; }, 'Not this one')); t.append(q); box.append(t); GS.say('They lose ' + f.n + ', you lose ' + f.back);
}
function field(i) { const s = G.S, b = FL.bAt(s, i), T = FL.T[s.t[i]]; look = null; box.hidden = false; box.textContent = ''; const t = el('div', 'txt'), d = b ? FL.B[b.k].d : T.d; if (b) box.append(FA.icon('build', b.k, b.o, 54)); t.append(el('b', '', b ? FL.B[b.k].n + (b.o >= 0 ? ' (' + s.teams[b.o].name + ')' : ' (free)') : T.n)); const L = []; if (b && FL.B[b.k].pay) L.push('Pays ' + FL.B[b.k].pay + ' coins a round.'); if (b && b.o !== G.eye) L.push('Walk a soldier in to take it.'); if (d) L.push((d > 0 ? '+' : '') + d + '% cover.'); if (T.hide && s.fog) L.push('Units can hide here.'); if (T.sea) L.push('Land units go by boat.'); if (!b && s.t[i] === 'm') L.push('Only soldiers and walkers can climb it.'); if (s.t[i] === 'r') L.push('Vehicles need a bridge.'); t.append(el('div', 'why', L.join(' ') || 'Nothing special.')); box.append(t); clearTimeout(field.t); field.t = setTimeout(() => { if (!sel && !look) box.hidden = true; }, 5000); }
G.sheet = (title, fill) => { const p = $('#sheet'); if (!title) { if (!p.hidden) { p.hidden = true; cv.focus({ preventScroll: true }); } return; } p.textContent = ''; const h = el('header'); h.append(el('h2', '', title), btn('✕', 'icon-btn', () => G.sheet(null), 'Close')); const i = el('div', 'in'); p.append(h, i); p.hidden = false; fill(i); const f = i.querySelector('button:not(.no)') || h.lastChild; f.focus({ preventScroll: true }); };
G.shop = b => { const s = G.S, me = G.eye, te = s.teams[me]; if (b.used) return GS.toast('This one is busy. It can build again next round.'); G.sheet(FL.B[b.k].n + ' · 🪙 ' + te.money, box => { for (const k of FL.shop(s, me, b)) { const c = FL.price(s, me, k), no = c > te.money, q = btn('', 'buy' + (no ? ' no' : ''), async () => { if (c > te.money) return GS.toast('You need ' + (c - te.money) + ' more coins. Take more cities!'); G.sheet(null); await G.go({ k: 'buy', at: b.i, t: k }); }); const x = el('span'); x.append(el('b', '', U[k].n), el('small', '', U[k].d)); q.append(FA.icon('unit', k, me, 58), x, el('span', 'pr', c)); box.append(q); } }); };
$('#turnkeys').append(el('span', 'who theirs'), btn('⏭ Skip', 'btn theirs', hurry), btn('▶ Next', 'btn mine', G.next), btn('End turn', 'btn primary mine', G.end)); { const [w, , n, e] = $('#turnkeys').children; w.id = 'who'; n.id = 'nextU'; e.id = 'endT'; }
$('#tools').append(btn('↶', 'icon-btn', G.undo, 'Take back the last move'), btn('👁', 'icon-btn', e => G.danger(e.currentTarget), 'Show where enemies can hit'), btn('☰', 'icon-btn', () => G.menu(), 'Menu')); $('#tools').firstChild.id = 'undo';

/* ---------- fingers, mouse, keys ---------- */
const P = new Map(); let drag = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }; P.set(e.pointerId, p); keysOn = false; if (P.size === 1) drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y, far: false }; else if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; if (drag) drag.far = true; } });
cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') hover(e); return; } const r = cv.getBoundingClientRect(); p.x = e.clientX - r.left; p.y = e.clientY - r.top; if (P.size === 2 && pinch) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoom(d / (pinch.d || d), (a.x + b.x) / 2, (a.y + b.y) / 2); pinch.d = d; } else if (drag) { if (!drag.far && Math.hypot(p.x - drag.x, p.y - drag.y) > 9) drag.far = true; if (drag.far) { if (G.onDrag && G.onDrag(p)) return; goal = null; cam.x = drag.cx + p.x - drag.x; cam.y = drag.cy + p.y - drag.y; clamp(); dirty = 9; } } });
/* a mouse can look before it clicks: the way to a field, or how a fight would end */
function hover(e) { if (!sel || G.busy || !R) return; const r = cv.getBoundingClientRect(), i = G.fieldAt({ x: e.clientX - r.left, y: e.clientY - r.top }); if (i === hov) return; hov = i; dirty = 9; const v = i < 0 ? null : FL.at(G.S, i), h = v && R.hit && R.hit.get(v.id); if (h) { if (!plan || plan.v !== v) { aim(v); plan.soft = true; } } else if (plan && plan.soft) { plan = null; info(); } }
const up = e => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (P.size < 2 && pinch) { pinch = false; dirty = 9; } if (!p || !drag) return; if (P.size) { const q = [...P.values()][0]; drag = { x: q.x, y: q.y, cx: cam.x, cy: cam.y, far: true }; return; } const d = drag; drag = null; if (!d.far && e.type === 'pointerup' && G.S) { cur = FA.field(G.S.w, G.S.h, cam.S, p.x - cam.x, p.y - cam.y); G.tap(cur); } if (G.onLift) G.onLift(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (G.S) zoom(e.deltaY < 0 ? 1.12 : .89, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
G.fieldAt = p => FA.field(G.S.w, G.S.h, cam.S, p.x - cam.x, p.y - cam.y);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !G.S) return; const over = $('#overlay').classList.contains('show'), k = e.key, inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); if (inField) return;
  if (k === 'Escape' && !$('#sheet').hidden) { G.sheet(null); return; } if (over || document.querySelector('dialog[open]')) return; if ((k === 'Enter' || k === ' ') && document.activeElement !== cv && document.activeElement !== document.body) return;
  const s = G.S, mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]; if (mv) { e.preventDefault(); keysOn = true; if (cur < 0) { const u = s.units.find(u => u.team === G.eye); cur = u ? u.i : 0; } else { const x = cur % s.w + mv[0], y = (cur / s.w | 0) + mv[1]; if (x >= 0 && y >= 0 && x < s.w && y < s.h) cur = y * s.w + x; } G.focus(cur); const o = s.g.at[cur], b = FL.bAt(s, cur); GS.say((o && FL.sees(s, G.eye, o) ? s.teams[o.team].name + ' ' + U[o.t].n + ' ' + o.hp + ', ' : '') + (b ? FL.B[b.k].n : FL.T[s.t[cur]].n)); dirty = 9; return; }
  if (k === 'Enter' || k === ' ') { e.preventDefault(); keysOn = true; if (G.busy) return hurry(); G.tap(cur); } else if (k === 'Escape') { if (sel) select(null); else G.menu(); } else if (/^[pP]$/.test(k)) G.menu(); else if (/^[nN]$/.test(k)) G.next(); else if (/^[eE]$/.test(k)) G.end(); else if (/^[uU]$/.test(k)) G.undo(); else if (/^[dD]$/.test(k)) G.danger($('#tools').children[1]); else if (k === '+' || k === '=') G.zoom(1.2); else if (k === '-') G.zoom(.83);
});

/* ---------- start, save, stop ---------- */
function save() { if (G.S && !G.S.over && G.meta.kind !== 'test') GS.store.set('flaglands-save', { S: JSON.stringify(G.S), meta: G.meta }); }
G.begin = (s, meta) => { run++; Q = []; fx = []; waiters.forEach(f => f()); waiters = []; G.S = s; G.meta = meta || {}; V = new Map(); undo = []; sel = plan = R = look = danger = null; hits = []; hint = -1; dangerOn = false; $('#tools').children[1].classList.remove('on'); skip = false; G.eye = (s.teams.find(t => !t.ai && !t.out) || { id: 0 }).id; $('#overlay').classList.remove('show'); G.sheet(null); info(); resize(); sync(); G.home(); cv.focus({ preventScroll: true }); G.busy = true; quiet(false); turn(); };
G.stop = () => { run++; Q = []; waiters.forEach(f => f()); waiters = []; G.busy = true; hint = -1; };
G.hint = i => { hint = i; dirty = 9; }; G.peekState = () => ({ sel, plan, R, hits, cam, V, Q });
G.menu = G.menu || (() => {}); G.finish = G.finish || (() => {}); G.handOver = G.handOver || (async () => {});
addEventListener('resize', () => { resize(); }); if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(stage); requestAnimationFrame(frame);
window.__t = { G, FL, AI, ms: () => { const a = performance.now(); draw(G.t); return performance.now() - a; }, board: () => { gv.S = 0; const a = performance.now(); draw(G.t); return performance.now() - a; } };
