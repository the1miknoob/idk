/* Blockwing: what happens around a flight: sounds and words for every event, the keys for thumbs, gamepad, pause. */
(function () {
'use strict';
const BW = globalThis.BW, G = BW.G, GS = window.GS, V = BW.V, snd = BW.sound, cl = BW.clamp, $ = id => document.getElementById(id), pad = $('pad'), stage = $('stage');
G.say = (text, who = '', secs) => { G.msg = { text, who, t: secs || Math.max(3.2, text.length * .062) }; snd.talk(); GS.say((who ? who + ': ' : '') + text); };
G.shout = (text, col) => { G.big = { text, col, t: 1.7 }; };
const HOW = { water: 'You flew into the sea', wheels: 'The wheels were still up', hard: 'That was too fast down', ground: 'You hit the ground' };
G.event = function (e) {
  const S = G.sim, me = S.men[0], man = p => S.men.includes(p), v = G.view, near = p => cl(1.25 - V.dist(p, v.cams[0].eye || me.pos) / 900, .08, 1); v.show(e);
  if (e.k === 'hit') { if (man(e.q)) { snd.hit(); GS.buzz(20); } else if (man(e.by)) snd.tone(1500, .03, .05, 'triangle'); }
  else if (e.k === 'kill') { snd.boom(near(e.q.pos) * .7); if (e.mine && !S.duel) { G.shout('+' + (e.q.t.pts || 0)); GS.sfx('point'); GS.say(e.q.t.name + ' down'); } if (man(e.q)) { snd.boom(1); GS.buzz(200); G.shout('Hit!', '#ff6b5e'); } }
  else if (e.k === 'apart' || e.k === 'crash') { snd.boom(near(e.p.pos)); if (man(e.p) && e.k === 'crash') { e.p.why = e.how && !e.p.dead ? HOW[e.how] : 'Your plane is gone'; GS.buzz(200); } }
  else if (e.k === 'boom') snd.boom(near(e.pos) * (e.size > 1 ? 1 : .6)); else if (e.k === 'launch') { if (near(e.p.pos) > .3) snd.launch(); if (e.m.target && man(e.m.target)) GS.say('Missile!'); } else if (e.k === 'flare') { if (near(e.p.pos) > .5) snd.flare(); } else if (man(e.p)) { if (e.k === 'touch') snd.touch(); else if (e.k === 'gear') snd.gear(); else if (e.k === 'locked') snd.lock(); else if (e.k === 'no') { G.say(e.why + '.'); GS.sfx('error'); } else if (e.k === 'hover') G.say('Hovering. Up and down with the stick, more power to fly on.'); }
  if (G.on) G.on(e);
};
G.target = p => { const l = p.lock && BW.live(p.lock.q) ? p.lock.q : null; if (l) return l; let b = null, d = 1e9; for (const q of G.sim.foes(p)) { const x = V.dist(q.pos, p.pos); if (x < d) { d = x; b = q; } } return b || (G.sim.point ? { pos: G.sim.point.pos } : null); };
G.act = k => { const p = G.sim.men[0]; G.touched = 1; if (!p || p.dead) return; if (k === 'flare') p.in.flare = 1; };
G.tick = function (dt, t) { const p = G.sim && G.sim.men[0]; if (!p) return; const play = G.mode === 'fly'; snd.run(p, play); if (play) snd.beeps(p, G.sim, t); };

// ---- keys for thumbs
const B = (id, ic, name, cls = '') => `<button type="button" class="pk ${cls}" data-k="${id}" aria-label="${name}"><i>${ic}</i><span>${name}</span><b></b></button>`;
let thr = null, last = ''; function build() {
  pad.innerHTML = `<div class="thr" role="slider" tabindex="0" aria-label="Power" aria-valuemin="0" aria-valuemax="100"><div class="fill"></div><span>Power</span></div><div class="acts">${B('flare', '✨', 'Flares')}${B('drop', '⬇', 'Bomb')}${B('second', '🚀', 'Missile')}${B('boost', '⏩', 'Boost')}${B('fire', '🎯', 'Gun', 'main')}</div>`; thr = pad.querySelector('.thr');
  const slide = e => { const r = thr.getBoundingClientRect(), p = G.sim.men[0]; if (p) p.thr = cl((r.bottom - 8 - e.clientY) / (r.height - 16), 0, 1); }; thr.addEventListener('pointerdown', e => { thr.setPointerCapture(e.pointerId); slide(e); }); thr.addEventListener('pointermove', e => { if (thr.hasPointerCapture(e.pointerId)) slide(e); });
  for (const b of pad.querySelectorAll('.pk')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); G.keys[k] = 1; G.press(k); }); const up = () => { b.classList.remove('on'); G.keys[k] = 0; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); } }
G.pads = function () { if (!G.touchy || G.mode !== 'fly') return; if (!thr) build(); const p = G.sim.men[0], t = p.t, fill = thr.firstChild, h = Math.round(p.thr * 100); const key = [h, p.mis, p.flare, p.bomb, p.boost, Math.round(p.boostLeft * 10), t.id, p.lock && p.lock.t >= 1, G.sim.units.length > 0].join(); if (key === last) return; last = key; fill.style.height = h + '%'; thr.setAttribute('aria-valuenow', h); const S = G.sim, see = (k, on, n, dim) => { const b = pad.querySelector(`[data-k="${k}"]`); b.hidden = !on; b.querySelector('b').textContent = n === undefined ? '' : n; b.classList.toggle('dim', !!dim); };
  see('fire', !t.unarmed && !S.calmFlight); see('second', !!t.mis && !S.calmFlight, p.mis, !(p.lock && p.lock.t >= 1)); see('drop', !!t.bomb && !S.calmFlight && S.units.length > 0, p.bomb); see('flare', !!t.flare && !S.calmFlight, p.flare); see('boost', !t.heli, undefined, p.boostLeft < .1); };
// ---- gamepad: left stick steers, triggers are power, A or right shoulder shoots, X missile, B flares, Y view
let gp = []; G.gamepad = function (p, dt) { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return; const ax = g.axes, b = i => g.buttons[i] ? g.buttons[i].value : 0, s = v => Math.abs(v) < .14 ? 0 : v, x = s(ax[0] || 0), y = s(ax[1] || 0), i = p.in; if (x || y || g.live) { g.live = 1; if (x || y) G.mouse.on = false; if (!G.mouse.on && (x || y)) { i.x = x; i.y = (G.set.flip ? 1 : -1) * y; } } if (b(7) > .1) p.thr = Math.min(1, p.thr + b(7) * dt); if (b(6) > .1) p.thr = Math.max(0, p.thr - b(6) * dt); if (b(0) || b(5)) i.fire = 1; if (b(2)) i.second = 1; if (b(4)) i.boost = 1; const e = (n, f) => { if (b(n) && !gp[n]) f(); gp[n] = b(n); }; e(1, () => { i.flare = 1; }); e(3, () => G.press('cam')); e(11, () => G.press('look')); e(9, () => G.pause()); };
})();
