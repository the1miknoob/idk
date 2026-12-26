/* Blockwing: the page itself. Starts flights, reads keys, mouse, thumbs and gamepad, and runs the clock. */
(function () {
'use strict';
const BW = globalThis.BW, GS = window.GS, V = BW.V, cl = BW.clamp, $ = id => document.getElementById(id), stage = $('stage'), cv = $('c'), hc = $('h'), ctx = hc.getContext('2d'), pad = $('pad'), overlay = $('overlay'), card = $('card');
const G = BW.G = { mode: 'menu', view: null, sim: null, keys: {}, mouse: { on: false, x: 0, y: 0 }, touch: { x: 0, y: 0 }, cam: 'chase', look: null, w: 1, h: 1, hud: null, set: { help: 0, flip: 0, ...GS.store.get('blockwing-set', {}) } };
if (![0, 1, 2].includes(G.set.help)) G.set.help = 0;
const touchy = G.touchy = matchMedia('(pointer: coarse)').matches;
let last = 0, acc = 0, raf = 0;

function size() { const r = stage.getBoundingClientRect(); G.w = r.width; G.h = r.height; const d = Math.min(2, window.devicePixelRatio || 1); hc.width = Math.round(G.w * d); hc.height = Math.round(G.h * d); ctx.setTransform(d, 0, 0, d, 0, 0); if (G.view) G.view.d.size(G.w, G.h); }
G.start = function (sim) { G.sim = sim; G.view.calm = GS.calm(); G.view.open(sim); G.mode = 'fly'; G.over = 0; acc = 0; hide(); if (BW.hudOpen) BW.hudOpen(G); cv.focus({ preventScroll: true }); };
const pbar = $('pbar'); function hide() { overlay.classList.remove('show'); pad.hidden = !touchy; pbar.hidden = false; } function show() { overlay.classList.add('show'); pad.hidden = pbar.hidden = true; } pbar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p === 'cam') G.press('cam'); else if (b.dataset.p === 'mate') G.order(); else if (G.pause) G.pause(); cv.focus({ preventScroll: true }); }); G.showCard = show; G.hideCard = hide;

// ---- controls
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyE: 'more', KeyQ: 'less', ShiftLeft: 'boost', ShiftRight: 'boost', KeyB: 'brake', Space: 'fire', KeyF: 'second', Enter: 'second', KeyR: 'flare', KeyX: 'flare', KeyG: 'drop', KeyZ: 'yl', Comma: 'yl', Period: 'yr' }; G.KEY = KEY;
addEventListener('keydown', e => { if (G.mode !== 'fly' || e.ctrlKey || e.metaKey || e.altKey) return; const k = (G.sim.men.length > 1 && G.KEY2 ? G.KEY2 : KEY)[e.code]; if (k) { e.preventDefault(); if (!G.keys[k]) { G.keys[k] = 1; G.press(k); } if ('lrud'.includes(k)) G.mouse.on = false; } else if (!e.repeat) { if (e.code === 'KeyC') G.press('cam'); else if (e.code === 'KeyV') G.press('look'); else if (e.code === 'Tab') return; else if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); if (G.pause) G.pause(); } else if (G.other) G.other(e); } });
addEventListener('keyup', e => { for (const m of [KEY, G.KEY2 || {}]) if (m[e.code]) G.keys[m[e.code]] = 0; }); addEventListener('blur', () => { G.keys = {}; });
G.press = k => { if (k === 'cam') { const a = ['chase', 'cockpit', 'tower']; G.cam = a[(a.indexOf(G.cam) + 1) % 3]; } if (k === 'look') G.look = !G.look; if (G.act) G.act(k); };
// the mouse: the plane flies to where you point
const at = e => { const r = cv.getBoundingClientRect(), s = Math.min(r.width, r.height) * .44; let x = (e.clientX - r.left - r.width / 2) / s, y = (r.top + r.height * .5 - e.clientY) / s; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y]; };
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const [x, y] = at(e); G.mouse.on = true; G.mouse.x = x; G.mouse.y = y; });
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || G.mode !== 'fly') return; e.preventDefault(); cv.focus({ preventScroll: true }); const k = e.button === 2 ? 'second' : 'fire'; G.keys[k] = 1; G.press(k); }); addEventListener('pointerup', e => { if (e.pointerType !== 'touch') G.keys.fire = G.keys.second = 0; }); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (G.mode !== 'fly' || !G.sim.men[0]) return; e.preventDefault(); const p = G.sim.men[0]; p.thr = cl(p.thr - Math.sign(e.deltaY) * .06, 0, 1); }, { passive: false });
// thumbs: put one down anywhere on the left to steer
let st = null; stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || G.mode !== 'fly' || st || e.target.closest('button, .thr') || e.clientX - stage.getBoundingClientRect().left > G.w * .62) return; const r = stage.getBoundingClientRect(); st = { id: e.pointerId, x: e.clientX, y: e.clientY }; G.touch = { on: true, x: 0, y: 0, cx: e.clientX - r.left, cy: e.clientY - r.top }; });
stage.addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; const s = 52; let x = (e.clientX - st.x) / s, y = (st.y - e.clientY) / s; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } G.touch.x = x; G.touch.y = y; }); const off = e => { if (st && e.pointerId === st.id) { st = null; G.touch = { x: 0, y: 0 }; } }; addEventListener('pointerup', off); addEventListener('pointercancel', off);
const soft = (v, dead = .07) => Math.abs(v) < dead ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - dead) / (1 - dead), 1.35);
function read(dt) { if (G.sim.men.length > 1) return G.read2(dt); const p = G.sim.men[0]; if (!p || p.dead) return; const k = G.keys, i = p.in; let x = (k.r ? 1 : 0) - (k.l ? 1 : 0), y = (k.u ? 1 : 0) - (k.d ? 1 : 0), hard = x || y; const f = G.set.flip ? -1 : 1;
  if (G.touch.on) { x = soft(G.touch.x); y = soft(G.touch.y) * f; hard = 0; i.x = x; i.y = y; } else if (G.mouse.on && !hard) { i.x = soft(G.mouse.x); i.y = soft(G.mouse.y) * (i.help ? f : 1); } else { y *= f; const s = dt * (hard ? 3.6 : 5); i.x += cl(x - i.x, -s, s); i.y += cl(y - i.y, -s, s); }
  if (k.more) p.thr = Math.min(1, p.thr + dt * .7); if (k.less) p.thr = Math.max(0, p.thr - dt * .7); i.boost = k.boost ? 1 : 0; i.brake = k.brake ? 1 : 0; i.yaw = (k.yr ? 1 : 0) - (k.yl ? 1 : 0); i.fire = k.fire ? 1 : 0; i.second = k.second ? 1 : 0; i.drop = k.drop ? 1 : 0; i.auto = G.set.auto === undefined ? touchy && G.sim.level < 2 : G.set.auto; i.help = Math.max(G.sim.help || 0, G.set.help); if (G.gamepad) G.gamepad(p, dt); }

// ---- the clock. When a device is too slow the picture gets less sharp by itself, and the fine land ends earlier
const speed = { n: 0, sum: 0, q: G.set.q || 0 }; const LEVELS = [[1, 1.35, 6200], [.8, 1.25, 6200], [.66, 1.1, 5600], [.5, .95, 5000], [.36, .8, 4600]];
function quality(ms) { if (ms > 200) return; speed.sum += ms; if (++speed.n < 45) return; const a = speed.sum / speed.n; speed.n = speed.sum = 0; if (a > 23 && speed.q < 4) setQ(speed.q + (a > 45 ? 2 : 1)); else if (a < 14 && speed.q > 0 && !speed.wait) { speed.wait = 14; setQ(speed.q - 1); } else if (speed.wait) speed.wait--; }
function setQ(q) { speed.q = q = Math.min(4, Math.max(0, q)); const d = G.view.d; [d.scale, d.detail, d.far] = LEVELS[q]; d.size(G.w, G.h); } G.setQ = setQ;
function frame(t) { raf = requestAnimationFrame(frame); const ms = t - last; last = t; if (!G.view) return; const dt = Math.min(.06, ms / 1000); if (G.mode === 'hangar') { ctx.clearRect(0, 0, G.w, G.h); G.drawHangar(dt); return; } if (!G.sim) return; if (!G.fixQ) quality(ms); const t0 = performance.now(); let ran = 0;
  if (G.mode === 'fly' || G.mode === 'demo') { if (G.mode === 'fly') read(dt); acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 4) { acc -= 1 / 60; G.sim.step(1 / 60); } if (n >= 4) acc = 0; ran = dt; G.view.move(dt); for (const e of G.sim.ev) if (G.event) G.event(e); G.sim.ev.length = 0; }
  const men = G.sim.men, two = men.length > 1, port = G.h > G.w; const parts = two ? [[0, 0, .5, 1], [.5, 0, .5, 1]] : [[0, 0, 1, 1]]; men.forEach((p, i) => { if (!p.gone || !G.view.cams[i].eye) G.view.aim(i, p, G.cam, ran || .0001, G.look && G.target ? G.target(p) : null, port && !two); else if (G.view.cams[i].f) { const c = G.view.cams[i]; c.eye = V.add(c.eye, c.f, -ran * 9); c.eye[1] += ran * 5; } });
  if (G.tick) G.tick(ran, t / 1000); if (G.pads) G.pads();
  G.view.draw(ran, parts, G.mode !== 'fly'); ctx.clearRect(0, 0, G.w, G.h); if (BW.hud && G.mode !== 'demo') BW.hud(ctx, G, dt); G.cost = (G.cost || 3) * .95 + (performance.now() - t0) * .05; }

function boot() { try { G.view = new BW.View(cv); } catch (e) { card.innerHTML = '<h2>No 3D here</h2><p>This game needs WebGL 2, and this browser can\'t show it. Try another browser, or a newer phone or laptop.</p><div class="row"><a class="btn primary" href="../">Other games</a></div>'; return; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); }); size(); new ResizeObserver(size).observe(stage); setQ(speed.q); addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(frame); });
  if (G.menu) G.menu(); else { const s = new BW.Sim({ land: 'isles', hour: 9.5 }); s.add('spit', [16, 90, 420], 0, { man: 0 }); G.start(s); } raf = requestAnimationFrame(frame); }
window.__t = { G, BW }; addEventListener('DOMContentLoaded', boot);
})();
