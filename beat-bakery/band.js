'use strict';
// The band: every track is a little block that jumps when it plays. Tap one and it falls asleep (off), tap again and it's back.
{
const BB = globalThis.BB, ui = BB.ui, P = BB.player, cv = ui.$('band'), c = cv.getContext('2d'); let W = 0, H = 0, run = false, before = 0, pickI = -1, face = {}, cols = {}, dark = false;
const B = Array.from({ length: BB.LIM.tracks }, (_, i) => ({ y: 0, vy: 0, sq: 0, vs: 0, open: 0, till: 0, blink: 1 + i * .37, glow: 0, sway: i }));
const theme = () => { const st = getComputedStyle(document.documentElement), g = n => st.getPropertyValue(n).trim(); cols = { surface: g('--surface'), two: g('--surface-2'), muted: g('--muted'), link: g('--accent'), gold: g('--gold') }; for (const n of BB.GROUPS) face[n] = g('--c-' + n); dark = document.documentElement.dataset.theme === 'dark'; };
const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); paint(); };
const box = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); c.fill(); };
const shade = 'rgba(16,22,43,.28)', ink = '#10162b';

function critter(t, b, x, floor, u, asleep, now) {   // u = the size of the whole figure
  const g = t.i >= 240 ? 'Own' : BB.INST[t.i].group, col = asleep ? cols.muted : face[g] || face.Funny, calm = GS.calm();
  const shape = { Kick: [1, .86], Snare: [.92, .72], Hat: [.7, .62], Drums: [.86, .7], Bass: [.78, 1.08], Keys: [.98, .8], Pads: [1.02, .74], Plucks: [.66, .9], Lead: [.74, .84], Funny: [.76, .8], Own: [.8, .82] }[g];
  const s = calm ? 0 : b.sq, w = u * .8 * shape[0] * (1 + s * .5), h = u * .8 * shape[1] * (1 - s) * (asleep ? .84 : 1), up = calm ? 0 : b.y * u * .4, sway = g === 'Pads' && !asleep && P.on && !calm ? Math.sin(now * 1.6 + b.sway) * u * .035 : 0, y = floor - h - up, X = x - w / 2 + sway;
  c.globalAlpha = .16; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, floor + 1, w * .52 * (1 - b.y * .3), 3.4, 0, 0, 7); c.fill(); c.globalAlpha = asleep ? .55 : 1;
  const foot = u * .13; box(X + w * .16, y + h - 2, foot, u * .09 + 1, 2, shade); box(X + w * .84 - foot, y + h - 2, foot, u * .09 + 1, 2, shade);   // feet
  if (g === 'Hat') { const lift = b.open * u * .13; box(X - u * .1, y - u * .1 - lift, w + u * .2, u * .09, 3, col); box(x - u * .04 + sway, y - u * .17 - lift, u * .08, u * .08, 2, col); }   // its cymbal opens
  if (g === 'Drums') { box(X + w * .06, y - u * .14, w * .38, u * .2, 4, col); box(X + w * .56, y - u * .1, w * .38, u * .16, 4, col); }
  if (g === 'Plucks') { const k = calm ? 0 : Math.sin(now * 34) * b.glow * u * .06; c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y + 2); c.quadraticCurveTo(x + k * 2, y - u * .1, x + k, y - u * .2); c.stroke(); box(x + k - 4, y - u * .24, 8, 8, 3, col); }
  if (g === 'Pads') { box(X + w * .1, y - u * .09, w * .36, u * .2, 9, col); box(X + w * .46, y - u * .13, w * .42, u * .24, 9, col); }
  box(X, y, w, h, u * .15, col); c.save(); c.beginPath(); if (c.roundRect) c.roundRect(X, y, w, h, u * .15); else c.rect(X, y, w, h); c.clip(); c.fillStyle = shade; c.fillRect(X, y + h - u * .085, w, u * .085);
  if (g === 'Snare') { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(X, y + h * .7, w, u * .05); } if (g === 'Kick') { c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(X, y, w, u * .07); }
  if (g === 'Keys') { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? ink : '#fff'; c.fillRect(X + w * (.14 + i * .12), y + h * .68, w * .115, h * .19); } } c.restore();
  if (b.glow > .02 && !asleep) { c.globalAlpha = b.glow * .38; box(X, y, w, h, u * .15, '#fff'); c.globalAlpha = 1; }
  // face
  const ey = y + h * (g === 'Bass' ? .27 : .34), e = u * .135, one = g === 'Funny', shut = asleep || now % (3.1 + b.blink) < .11 && !calm && P.on; c.fillStyle = ink;
  for (const k of one ? [0] : [-1, 1]) { const ex = x + sway + k * w * .2, E = one ? e * 1.6 : e; if (shut) c.fillRect(ex - E / 2, ey, E, 2.4); else { box(ex - E / 2, ey - E / 2, E, E, E * .32, '#fff'); box(ex - E * .24, ey - E * .24 - b.open * 1.4, E * .5, E * .54, E * .2, ink); } }
  if (g === 'Bass' && !shut) { box(x + sway - w * .36, ey - e * .55, w * .32, e * 1.05, 3, ink); box(x + sway + w * .04, ey - e * .55, w * .32, e * 1.05, 3, ink); c.fillStyle = ink; c.fillRect(x + sway - w * .3, ey - e * .3, w * .6, 2.4); }   // sunglasses, of course
  const m = asleep ? 0 : b.open, mw = u * (.15 + m * .07), mh = 2.6 + m * u * .15; if (g !== 'Keys') box(x + sway - mw / 2, y + h * (g === 'Bass' ? .52 : .56), mw, mh, 4, ink);
  if (g === 'Lead') box(x + sway + w * .28, y + h * .42, u * (.2 + m * .08), u * .14, 4, col); if (g === 'Own') { box(x + sway + w * .3, y + h * .5, u * .1, u * .26, 3, ink); box(x + sway + w * .24, y + h * .36, u * .22, u * .2, 7, cols.muted); }
  c.globalAlpha = 1; if (asleep) { c.fillStyle = cols.muted; c.font = `700 ${Math.max(11, u * .2)}px Rubik, sans-serif`; c.fillText('z', x + w * .42, y - 2); }
}
function paint() {
  const S = ui.S; if (!S || !W) return; if (!cols.surface) theme(); const n = S.tr.length, now = performance.now() / 1000, cell = W / n, u = Math.min(cell * .98, (H - 18) / 1.34), floor = H - 15, solo = S.tr.some(t => t.s); c.clearRect(0, 0, W, H);
  const len = 16, w = W / len, at = P.on && ui.at ? ui.at.step & 15 : -1; for (let i = 0; i < len; i++) box(i * w + 2, H - 9, w - 4, 5, 2.5, i === at ? cols.gold : i % 4 ? cols.two : cols.muted + (dark ? '88' : '55'));
  S.tr.forEach((t, i) => { const x = cell * (i + .5); if (i === pickI && document.activeElement === cv) { c.strokeStyle = cols.link; c.lineWidth = 2.5; c.strokeRect(x - cell / 2 + 2, 2, cell - 4, H - 14); } critter(t, B[i], x, floor, u, t.m || solo && !t.s, now); });
}
function loop() {
  const now = performance.now() / 1000, dt = Math.min(.05, now - before); before = now; let busy = P.on, sound = P.ctx ? P.now() : 0;
  for (const b of B) { if (b.y > 0 || b.vy) { b.vy -= 26 * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; b.vs += 2.6; } busy = true; } b.vs += (-b.sq * 420 - b.vs * 17) * dt; b.sq = Math.max(-.3, Math.min(.35, b.sq + b.vs * dt)); if (Math.abs(b.sq) > .004 || Math.abs(b.vs) > .05) busy = true; else b.sq = b.vs = 0; const o = b.till > sound ? 1 : 0; b.open += (o - b.open) * Math.min(1, dt * (o ? 30 : 11)); b.glow *= Math.pow(.004, dt); if (b.open > .01 || b.glow > .01) busy = true; }
  paint(); if (busy && !document.hidden) requestAnimationFrame(loop); else run = false;
}
const go = () => { if (!run && !document.hidden) { run = true; before = performance.now() / 1000; requestAnimationFrame(loop); } };
ui.onHit.push(e => { const b = B[e.hit]; if (!b) return; const f = [0, .6, 1, 1.35][e.v]; if (b.y <= .02) b.vy = 3.4 * f; b.vs -= 2 * f; b.glow = Math.min(1, .75 * f); b.till = P.now() + Math.max(.09, Math.min(4, (e.len || 1) * 15 / ui.S.bpm * .9)); go(); });
ui.onStep.push(go); ui.onDraw.push(() => { if (!run) paint(); });
const flip = i => { const t = ui.S.tr[i]; if (!t) return; if (ui.S.tr.some(x => x.s)) { t.s = t.s ? 0 : 1; } else t.m = t.m ? 0 : 1; ui.commit(); GS.say(ui.nameOf(t) + (t.m ? ' is asleep' : ' plays')); if (!P.on) GS.sfx('click'); };
cv.onclick = e => { const r = cv.getBoundingClientRect(); pickI = Math.floor((e.clientX - r.left) / r.width * ui.S.tr.length); flip(pickI); };
cv.onkeydown = e => { const n = ui.S.tr.length; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { pickI = (pickI + (e.key === 'ArrowRight' ? 1 : -1) + n) % n; GS.say(ui.nameOf(ui.S.tr[pickI])); paint(); e.preventDefault(); } else if (e.key === 'Enter' && pickI >= 0) flip(pickI); };
cv.onfocus = cv.onblur = () => { if (pickI < 0) pickI = 0; paint(); };
new ResizeObserver(size).observe(cv); new MutationObserver(() => { theme(); paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { theme(); paint(); }); ui.paintBand = paint;
}
