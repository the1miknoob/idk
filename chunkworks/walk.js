'use strict';
/* Chunkworks, part 8: life in your world. Walking around in it, little people, and the weather */
{
const Y = globalThis.Y, A = Y.app, { SHAPES, MAT, K } = Y, { el } = A, $ = id => document.getElementById(id), canvas = $('c'), ui = $('ui'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, calm = () => GS.calm();
/* ✏️ EDIT: how fast you walk, run and fly, how high you jump, how tall you are, how far your arms reach (all in blocks) */
const ME = { walk: 4.4, run: 7.4, fly: 11, jump: 8.5, gravity: 25, r: .3, tall: 1.7, eye: 1.52, reach: 7 };

/* What's solid in a cell: for 4 x 4 little columns, from where to where. Worked out once for every shape by sending rays from above and below */
const cols = [], colOf = s => {
  if (cols[s] !== undefined) return cols[s]; if (!s || s > 63) return cols[s] = null; const S = SHAPES[s], c = new Float32Array(32), hit = Y.World.prototype.pieceHit;
  for (let i = 0; i < 16; i++) { const x = (i & 3) / 4 + .125, z = (i >> 2) / 4 + .125, a = hit(S, [0, 0, 0], [x, 2, z], [0, -1, 0]), b = hit(S, [0, 0, 0], [x, -1, z], [0, 1, 0]); c[i * 2] = a && b ? b.t - 1 : 9; c[i * 2 + 1] = a && b ? 2 - a.t : 0; } return cols[s] = c;
};
const liquid = (x, y, z) => { const v = A.world.get(Math.floor(x), Math.floor(y), Math.floor(z)); return !!v && !!MAT[v & 255].liq; };
/* is there something where a body with its feet at y would be? Gives the height of its top, or -9 */
const bump = (x, y, z, r = ME.r, tall = ME.tall) => {
  const w = A.world; let t = -9; if (w.floor && y < -.001 && y > -2 && x > -.7 && z > -.7 && x < w.W + .7 && z < w.D + .7) t = 0;
  for (let Z = Math.floor((z - r) * 4), Z1 = Math.floor((z + r) * 4); Z <= Z1; Z++) for (let X = Math.floor((x - r) * 4), X1 = Math.floor((x + r) * 4); X <= X1; X++) for (let c = Math.floor(y), c1 = Math.floor(y + tall); c <= c1; c++) {
    const v = w.get(X >> 2, c, Z >> 2); if (!v || MAT[v & 255].liq) continue; const q = colOf(v >> 8), i = ((X & 3) + (Z & 3) * 4) * 2, a = q ? c + q[i] : c, b = q ? c + q[i + 1] : c + 1; if (b > a && b > y + .001 && a < y + tall && b > t) t = b;
  } return t;
};

const face = (yaw, pitch) => [-Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw)];
/* where to look first: not into a wall, and rather at something than at nothing */
const nice = (x, y, z, yaw) => { let best = yaw, top = -1e9; for (let i = 0; i < 24; i++) { const a = yaw + i * Math.PI / 12; let s = -Math.abs(Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw))) * 6; for (let j = -4; j < 5; j++) for (const p of [.03, -.1]) { const h = A.world.ray(x, y + ME.eye, z, ...face(a + j * .15, p), 40); s += !h ? 8 : h.t < 4 ? -9 : Math.min(h.t, 16); } if (s > top) { top = s; best = a; } } return best; };

/* ---------- walking ---------- */
const keys = {}, stick = { x: 0, y: 0, id: null }, look = { id: null }; let jump = false, down = false;
A.startWalk = () => {
  if (A.walk) return; A.closePop(); if (A.stamp) A.useStamp(null); const w = A.world, c = A.cur, h = w.ray(...c.eye, ...c.f), b = w.bounds() || [0, 0, 0, w.W - 1, 0, w.D - 1]; let x, y, z; if (h) [x, y, z] = [h.nx + .5, h.ny, h.nz + .5]; else [x, y, z] = [(b[0] + b[3] + 1) / 2, b[4] + 1, (b[2] + b[5] + 1) / 2];
  for (let r = 0; r < 14; r++) { let ok = false; for (let i = 0; i < Math.max(1, r * 8) && !ok; i++) { const a = i / Math.max(1, r * 8) * Math.PI * 2, X = Math.floor(x + Math.cos(a) * r), Z = Math.floor(z + Math.sin(a) * r), s = stand(X, Math.floor(y), Z); if (s !== null) { x = X + .5; z = Z + .5; y = s; ok = true; } } if (ok) break; }   // (the nearest dry place)
  const free = () => { for (let i = 0; i < 160; i++) { const t = bump(x, y, z); if (t < -1) return; y = Math.max(t, y + .05); } }; free(); const home = [x, y + .1, z], from = { eye: c.eye.slice(), yaw: A.cam.yaw, pitch: A.cam.pitch }, touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  let yaw = nice(x, y, z, A.cam.yaw), pitch = .04, vx = 0, vy = 0, vz = 0, ground = false, fly = false, sink = 0, t = 0, walked = 0, bob = 0, active = performance.now(), lastJump = -1e9; for (const k in keys) delete keys[k]; stick.x = stick.y = 0; jump = down = false;
  const go = (dx, dz) => {   // one little step sideways: up low steps by itself, and on phones it also hops up one block
    const X = x + dx, Z = z + dz, p = bump(X, y, Z), wet = liquid(x, y + .5, z); if (p < -1) { x = X; z = Z; return; } if ((ground && p - y < .66 || wet && p - y < 1.3) && bump(X, p, Z) < -1) { sink += p - y; y = p; x = X; z = Z; return; }
    if (touch && ground && p - y < 1.06 && bump(X, y + 1.05, Z) < -1 && bump(x, y + 1.05, z) < -1) { vy = ME.jump * .93; ground = false; }
  };
  const W = A.walk = {
    eye: c.eye.slice(), yaw, pitch, fov: 36, get at() { return [x, y, z]; },
    turn(dx, dy) { yaw -= dx; pitch = clamp(pitch + dy, -1.5, 1.5); active = performance.now(); A.touch(); },
    toggleFly() { fly = !fly; vy = fly ? 2 : 0; $('wfly').classList.toggle('on', fly); $('wdown').hidden = !fly; GS.sfx('click'); A.touch(); },
    jump(on) { if (on) { const n = performance.now(); if (n - lastJump < 260) W.toggleFly(); lastJump = n; } jump = on; active = performance.now(); A.touch(); }, down(on) { down = on; active = performance.now(); A.touch(); },
    step(dt) {
      t += dt; const f0 = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s0 = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, n = Math.max(1, Math.hypot(f0, s0)), f = f0 / n, s = s0 / n, wet = !fly && liquid(x, y + .55, z), run = keys.ShiftLeft || keys.ShiftRight || stick.id !== null && Math.hypot(stick.x, stick.y) > .93, sp = fly ? ME.fly : wet ? ME.walk * .62 : run ? ME.run : ME.walk;
      const e = 1 - Math.exp(-dt * (ground || fly || wet ? 13 : 4)); vx += ((-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp - vx) * e; vz += ((-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp - vz) * e; const low = down || fly && (keys.ShiftLeft || keys.KeyQ);
      if (fly) vy += (((jump ? 1 : 0) - (low ? 1 : 0)) * ME.fly * .75 - vy) * (1 - Math.exp(-dt * 11)); else if (wet) vy += ((jump ? 3.6 : -1) - vy) * (1 - Math.exp(-dt * 6)); else { if (jump && ground) { vy = ME.jump; ground = false; GS.tone(180, .09, 'sine', .04, 0, 260); } vy = Math.max(-38, vy - ME.gravity * dt); }
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz)) * dt / .18)), q = dt / steps, x0 = x, z0 = z;
      for (let i = 0; i < steps; i++) { if (vx) go(vx * q, 0); if (vz) go(0, vz * q); const ny = y + vy * q, p = bump(x, ny, z); if (p < -1) { const d = ground && !fly && vy <= 0 ? bump(x, y - .56, z) : -9; if (d >= 0 && d <= y) { sink += d - y; y = d; vy = 0; } else { y = ny; ground = false; } } else if (vy <= 0) { if (p - y < .7) y = p; vy = 0; ground = true; } else vy = 0; }
      if (y < -14) { [x, y, z] = home; vx = vy = vz = 0; free(); A.tell('Oops! Back up you go.'); GS.sfx('lose'); }
      const v = Math.hypot(x - x0, z - z0); if (ground && v > .001) { walked += v; if (walked > 2) { walked = 0; GS.tone(95 + Math.random() * 30, .05, 'triangle', .035); } } bob = calm() ? 0 : mix(bob, ground && !fly ? Math.min(1, v / dt / ME.run) : 0, 1 - Math.exp(-dt * 8)); sink *= Math.exp(-dt * 11);
      const k = clamp(t / .75, 0, 1), m = calm() ? 1 : k * k * (3 - 2 * k), d = Math.round((yaw - from.yaw) / Math.PI / 2) * Math.PI * 2; W.eye = [mix(from.eye[0], x, m), mix(from.eye[1], y + ME.eye - sink + Math.sin(performance.now() * .011) * .045 * bob, m), mix(from.eye[2], z, m)]; W.yaw = mix(from.yaw + d, yaw, m); W.pitch = mix(from.pitch, pitch, m); W.fov = mix(36, 66, m);
      const inWater = m > .9 && liquid(...W.eye); if (inWater !== W.under) { W.under = inWater; $('under').hidden = !inWater; } if (!touch && m > .95) A.setHover(A.world.ray(...W.eye, ...face(yaw, pitch), ME.reach)); if (v > 1e-4 || !ground && !fly || Math.abs(vy) > .05 || jump || t < 1) active = performance.now(); return performance.now() - active < 500;
    },
    key(e, on) {
      if (document.querySelector('dialog[open]') || e.target.closest && e.target.closest('input, textarea')) return; if (e.ctrlKey || e.metaKey) { if (on && e.key.toLowerCase() === 'z') { e.preventDefault(); A.undo(); } return; } const c = e.code; keys[c] = on; A.touch(); active = performance.now();
      if (/^(Key[WASDQ]|Arrow|Space|Shift)/.test(c)) { if (!(c === 'Space' && e.target.closest('button'))) e.preventDefault(); } if (c === 'Space' && !e.repeat) W.jump(on); if (!on || e.repeat) return;
      if (e.key === 'Escape') A.stopWalk(); else if (c === 'KeyF') W.toggleFly(); else if (c === 'KeyX') A.setVerb(A.S.verb === 'remove' ? 'add' : 'remove'); else if (c === 'KeyC') A.setVerb(A.S.verb === 'paint' ? 'add' : 'paint'); else if (c === 'Enter' && !e.target.closest('button')) use(); else if (/^Digit[1-9]$/.test(c)) { const i = +c[5] - 1; if (i < $('bar').querySelectorAll('.slot i').length) { A.S.slot = i; A.bar(); A.keep(); } }
    },
  };
  ui.classList.add('walking'); $('walkui').hidden = false; $('cross').hidden = touch; $('wdown').hidden = true; $('wfly').classList.remove('on'); A.idle = false; A.tip(''); A.tell(touch ? 'Left thumb: walk. Right thumb: look around.' : 'W A S D to walk, Space to jump, F to fly. Click to put a block, Esc to stop.'); if (!touch) lock(); GS.result('chunk-walk', 1); A.touch(); canvas.focus({ preventScroll: true });
};
A.stopWalk = () => {
  const W = A.walk; if (!W) return; A.walk = null; if (document.pointerLockElement) document.exitPointerLock(); ui.classList.remove('walking'); $('walkui').hidden = $('cross').hidden = $('under').hidden = true; $('stick').hidden = true; stick.id = look.id = null; A.setHover(null);
  const f = face(W.yaw, W.pitch), p = W.at; Object.assign(A.cam, { yaw: W.yaw, pitch: W.pitch, dist: 3, t: W.eye.map((v, i) => v + f[i] * 3) }); Object.assign(A.goal, { yaw: W.yaw, pitch: .5, dist: 32, t: [p[0], p[1] + 1, p[2]] }); A.touch();
};
document.addEventListener('pointerlockchange', () => { if (A.walk && !document.pointerLockElement && !document.querySelector('dialog[open]')) A.tell('Click to go on walking. Esc stops.'); });
const lock = () => { try { const r = canvas.requestPointerLock && canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
/* put, take away or paint what's in front of you */
const use = (verb, x, y) => {
  const W = A.walk, h = x === undefined ? A.world.ray(...W.eye, ...face(W.yaw, W.pitch), ME.reach) : A.rayAt(x, y); if (!h || h.t > ME.reach + 1) return; const p = W.at;
  if ((verb || A.S.verb) === 'add' && !(p[0] + ME.r <= h.nx || p[0] - ME.r >= h.nx + 1 || p[2] + ME.r <= h.nz || p[2] - ME.r >= h.nz + 1 || p[1] + ME.tall <= h.ny || p[1] >= h.ny + .9)) { A.tell('You’re standing there.'); return; } A.act(h, verb); A.touch();
};
canvas.addEventListener('pointerdown', e => {
  const W = A.walk; if (!W) return; e.preventDefault(); A.closePop(); A.touch(); const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (e.pointerType === 'mouse') { if (document.pointerLockElement === canvas) use(e.button === 2 ? 'remove' : undefined); else { look.id = e.pointerId; look.x = look.x0 = e.clientX; look.y = look.y0 = e.clientY; look.b = e.button; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} lock(); } return; }
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {} if (stick.id === null && x < r.width * .42 && y > r.height * .25) { stick.id = e.pointerId; stick.cx = e.clientX; stick.cy = e.clientY; const s = $('stick'); s.hidden = false; s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstElementChild.style.transform = ''; } else if (look.id === null) { look.id = e.pointerId; look.x = look.x0 = e.clientX; look.y = look.y0 = e.clientY; look.t = performance.now(); }
});
canvas.addEventListener('pointermove', e => {
  const W = A.walk; if (!W) return; if (document.pointerLockElement === canvas) { W.turn(clamp(e.movementX, -120, 120) * .0023, clamp(e.movementY, -120, 120) * .0023); return; }
  if (e.pointerId === stick.id) { let dx = (e.clientX - stick.cx) / 46, dy = (e.clientY - stick.cy) / 46; const l = Math.max(1, Math.hypot(dx, dy)); dx /= l; dy /= l; const dead = Math.hypot(dx, dy) < .14; stick.x = dead ? 0 : dx; stick.y = dead ? 0 : dy; $('stick').firstElementChild.style.transform = `translate(${dx * 34}px, ${dy * 34}px)`; A.touch(); }
  else if (e.pointerId === look.id) { const k = e.pointerType === 'mouse' ? .004 : .0062; W.turn(-(e.clientX - look.x) * -k, (e.clientY - look.y) * k); look.x = e.clientX; look.y = e.clientY; }
});
const lift = (e, ok) => { const W = A.walk; if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } else if (e.pointerId === look.id) { look.id = null; if (W && ok && Math.hypot(e.clientX - look.x0, e.clientY - look.y0) < 9 && (e.pointerType !== 'mouse' ? performance.now() - look.t < 500 : document.pointerLockElement !== canvas && !canvas.requestPointerLock)) use(look.b === 2 ? 'remove' : undefined, e.clientX, e.clientY); } };
canvas.addEventListener('pointerup', e => lift(e, true)); canvas.addEventListener('pointercancel', e => lift(e, false)); canvas.addEventListener('wheel', e => { if (!A.walk) return; e.preventDefault(); const n = $('bar').querySelectorAll('.slot i').length; if (Math.abs(e.deltaY) > 2) { A.S.slot = (A.S.slot + (e.deltaY > 0 ? 1 : n - 1)) % n; A.bar(); A.touch(); } }, { passive: false }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; jump = false; });
{ const hold = (id, f) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); if (A.walk) A.walk[f](true); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { if (A.walk) A.walk[f](false); }); }; hold('wjump', 'jump'); hold('wdown', 'down'); $('wfly').onclick = () => A.walk && A.walk.toggleFly(); $('wstop').onclick = () => { GS.sfx('click'); A.stopWalk(); }; }

/* ---------- little people: they stroll around, climb steps, hop up blocks and stop to look ---------- */
const folk = A.folk = [], DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], pickOf = l => l[Math.random() * l.length | 0], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/* ✏️ EDIT: their colors */
const SHIRT = ['#ff3d5e', '#1557ff', '#ffc21a', '#2fbf71', '#8a4dff', '#ff8a1f', '#17b3c4', '#ff6fae'].map(rgb), PANTS = ['#2c3e66', '#5a4636', '#33415c', '#6b7a99', '#7a2e3a'].map(rgb), SKIN = ['#ffd9b8', '#f0b98a', '#c98a5b', '#8d5a3a', '#5d3a26'].map(rgb), HAIR = ['#2b1d14', '#5a3a1f', '#c98a2e', '#e8c56a', '#111522', '#a33b1f', '#7b8194'].map(rgb), DARK = [.06, .08, .16], CREAM = [.97, .95, .9], PINK = [1, .55, .55];
/* how high the floor is that one of them can step on from height y, or null */
const stand = (x, y, z) => {
  const w = A.world; if (x < 0 || z < 0 || x >= w.W || z >= w.D) return null; for (let c = Math.min(w.H - 1, Math.floor(y + .01) + 1), end = Math.floor(y) - 3; c >= end && c >= -1; c--) {
    const v = c < 0 ? w.floor : w.get(x, c, z); if (!v) continue; if (MAT[v & 255].liq) return null; const q = c < 0 ? null : colOf(v >> 8), t = c + (q ? (q[21] > q[20] ? q[21] : 0) : 1); if (q && t === c) return null; if (t - y > 1.05 || y - t > 2.05) return null; for (const k of [1, 2]) { const a = w.get(x, c + k, z); if (a) return null; } return t;
  } return null;
};
A.setFolk = n => { const w = A.world; w.meta.folk = n = clamp(n, 0, 20); while (folk.length > n) folk.pop(); const b = w.bounds(); for (let i = 0; i < 400 && folk.length < n; i++) { const x = b ? Math.floor(mix(b[0], b[3] + 1, Math.random())) : Math.random() * w.W | 0, z = b ? Math.floor(mix(b[2], b[5] + 1, Math.random())) : Math.random() * w.D | 0; let c = w.H - 1; while (c >= 0 && !w.get(x, c, z)) c--; const m = c < 0 ? w.floor : w.get(x, c, z) & 255; if (!m || [K.leaves, K.pine, K.blossom, K.autumn].includes(m) || i < 250 && b && c > b[1] + (b[4] - b[1]) * .72) continue; const y = stand(x, c + 1, z), a = Math.random() * 8 | 0; if (y === null) continue; folk.push({ x, y, z, dir: Math.random() * 4 | 0, k: 0, y1: null, wait: Math.random() * 2, ph: Math.random() * 9, sp: 1.3 + Math.random() * .7, shirt: SHIRT[a], hat: SHIRT[(a + 2 + (Math.random() * 5 | 0)) % 8], pants: pickOf(PANTS), skin: pickOf(SKIN), hair: pickOf(HAIR) }); } A.need(); };
const think = q => { const d = [q.dir, (q.dir + 1) % 4, (q.dir + 3) % 4, (q.dir + 2) % 4]; if (Math.random() < .28) [d[0], d[1]] = [d[1], d[0]]; else if (Math.random() < .28) [d[0], d[2]] = [d[2], d[0]]; for (const i of d) { const y = stand(q.x + DIR[i][0], q.y, q.z + DIR[i][1]); if (y !== null && !folk.some(o => o !== q && o.x === q.x + DIR[i][0] && o.z === q.z + DIR[i][1] && Math.abs(o.y - y) < 1.5)) { q.dir = i; q.y1 = y; q.k = 0; return; } } q.wait = 1; q.dir = Math.random() * 4 | 0; };
A.more.push((l, solid, dt) => {
  if (!folk.length) return; const still = calm(); for (const q of folk) {
    if (!still) { if (q.wait > 0) q.wait -= dt; else if (q.y1 === null) { if (Math.random() < .09) q.wait = 1 + Math.random() * 2.5; else think(q); } else { q.k += dt * q.sp; q.ph += dt * q.sp * 6; if (q.k >= 1) { q.x += DIR[q.dir][0]; q.z += DIR[q.dir][1]; q.y = q.y1; q.y1 = null; q.k = 0; const s = stand(q.x, q.y, q.z); if (s === null) { let c = Math.floor(q.y); while (c < A.world.H && A.world.get(q.x, c, q.z)) c++; q.y = c; } else q.y = s; } } }
    const k = q.y1 === null ? 0 : q.k, up = q.y1 === null ? 0 : q.y1 - q.y, x = q.x + .5 + DIR[q.dir][0] * k, z = q.z + .5 + DIR[q.dir][1] * k, y = q.y + (Math.abs(up) > .55 ? (up > 0 ? Math.min(1, k * 2.2) : Math.max(0, k * 2.2 - 1.2)) * up + Math.sin(Math.PI * k) * .22 : up * k), sw = q.y1 === null ? 0 : Math.sin(q.ph) * .15, g = q.dir < 2 ? 1 : -1, side = q.dir & 1;
    const box = (a, h, b, la, lh, lb, c) => side ? solid.push(x + b - lb / 2, y + h, z + a * g - la / 2, lb, lh, la, c[0], c[1], c[2], 1, 1) : solid.push(x + a * g - la / 2, y + h, z + b - lb / 2, la, lh, lb, c[0], c[1], c[2], 1, 1);
    /* short legs, a big head, and a woolly hat with a pompom */
    box(sw * .8, 0, -.1, .19, .24, .17, q.pants); box(-sw * .8, 0, .1, .19, .24, .17, q.pants); box(0, .22, 0, .3, .36, .4, q.shirt); box(-sw, .3, -.255, .14, .27, .12, q.shirt); box(sw, .3, .255, .14, .27, .12, q.shirt); box(-sw, .22, -.255, .13, .09, .11, q.skin); box(sw, .22, .255, .13, .09, .11, q.skin); box(0, .52, 0, .34, .08, .44, q.hat);
    box(0, .59, 0, .46, .4, .5, q.skin); box(-.2, .62, 0, .1, .37, .53, q.hair); box(0, .95, 0, .52, .12, .56, CREAM); box(-.01, 1.06, 0, .45, .14, .48, q.hat); box(-.03, 1.19, 0, .27, .08, .28, q.hat); box(-.03, 1.26, 0, .16, .15, .16, CREAM); for (const e of [-.11, .11]) { box(.232, .75, e, .02, .11, .07, DARK); box(.23, .66, e * 1.6, .015, .06, .07, PINK); }
    l.push(x - .3, y + .012, z - .3, .6, .012, .6, 0, .02, .08, .2, 0);
  }
});

/* ---------- the weather: rain, snow or fireflies. It only falls where nothing is above ---------- */
const SKY = A.SKIES = [['', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow'], ['fire', 'Fireflies']], hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, mod = (a, n) => (a % n + n) % n; let wt = 0;
A.more.push((l, solid, dt) => {
  const kind = A.world.meta.sky; if (!kind) return; if (!calm()) wt += dt; const w = A.world, c = A.walk ? A.walk.eye : A.cam.t, L = A.walk ? 24 : clamp(A.cam.dist * 1.15, 26, 130), s = L / 26, n = kind === 'fire' ? 90 : 420, dark = kind !== 'fire' || A.light().night > .25;
  for (let i = 0; i < n; i++) {
    const a = hash(i), b = hash(i + 500), e = hash(i + 1000), sway = kind === 'snow' ? Math.sin(wt * 1.1 + i) * .6 : kind === 'fire' ? Math.sin(wt * .5 + i * 3) * 1.6 : 0, x = mod(a * L - c[0] + sway, L) - L / 2 + c[0], z = mod(b * L - c[2] + (kind === 'fire' ? Math.cos(wt * .4 + i) * 1.6 : 0), L) - L / 2 + c[2], fall = kind === 'rain' ? 19 * s : kind === 'snow' ? 2.6 : 0, y = mod(e * L - wt * fall - c[1] + (kind === 'fire' ? Math.sin(wt * .7 + i * 2) : 0), L) - L / 2 + c[1];
    const X = Math.floor(x), Yy = Math.floor(y), Z = Math.floor(z); if (w.has(X, Yy, Z)) { if (w.get(X, Yy, Z) || w.light[w.at(X, Yy, Z)] >> 12 < (kind === 'fire' ? 1 : 15)) continue; } else if (Yy < 0 && w.floor) continue;
    if (kind === 'rain') l.push(x, y, z, .035 * s, .85 * s, .035 * s, .72, .86, 1, .5, 0); else if (kind === 'snow') { const q = (.07 + a * .06) * Math.sqrt(s); l.push(x, y, z, q, q, q, 1, 1, 1, .95, 0); } else { const f = Math.max(0, Math.sin(wt * 1.6 + i * 1.7)); if (f > .08 && dark) { const q = .09 * Math.sqrt(s); l.push(x, y, z, q, q, q, 1, .92, .45, f, 0); } }
  }
});
A.mood = L => { const k = A.world.meta.sky; if (k !== 'rain' && k !== 'snow') return L; const gray = (v, b) => { const m = (v[0] + v[1] + v[2]) / 3; return v.map(c => (c * .4 + m * .6) * b); }; return { ...L, sun: gray(L.sun, k === 'snow' ? .55 : .34), amb: gray(L.amb, 1.12), top: gray(L.top, .62), hor: gray(L.hor, .5), low: gray(L.low, .5) }; };
A.alive = () => !!(folk.length || A.world.meta.sky || A.hook && A.hook.alive);
A.on.lightPop = p => {
  const m = A.world.meta, seg = el('div', { cls: 'quick' }, ...SKY.map(([k, n]) => el('button', { cls: 'btn' + ((m.sky || '') === k ? ' primary' : ''), text: n, onclick: e => { m.sky = k; GS.sfx('click'); [...seg.children].forEach(b => b.classList.toggle('primary', b === e.currentTarget)); if (k === 'fire' && A.light().night < .3) A.setHour(21); A.touch(); A.on.change(); } })));
  const n = el('span', { cls: 'n', text: folk.length }), go = d => () => { GS.sfx('click'); A.setFolk(folk.length + d); n.textContent = folk.length; A.touch(); A.on.change(); }; p.append(el('h2', { text: 'Weather' }), seg, el('h2', { text: 'Little people' }), el('div', { cls: 'step' }, el('button', { cls: 'btn', 'aria-label': 'Fewer little people', text: '−', onclick: go(-1) }), n, el('button', { cls: 'btn', 'aria-label': 'More little people', text: '+', onclick: go(1) })));
};
}
