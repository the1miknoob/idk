/* Reaction Lab, the stage: taps and keys with their exact times, signals, rounds, and everything a test needs to run. */
'use strict';
const C = LabCore, A = LabArt, $ = id => document.getElementById(id), arena = $('arena');
const STOP = { stopped: true };   // thrown inside a test when somebody leaves it
let run = null;                   // the test that's running now
let onIdle = null, onLeave = () => {};   // what a tap on the waiting card does, and what happens when a test is left

// When did the tap really happen? The event knows it, this code may be a little late. (A browser with another clock: then it's now)
const when = e => { const now = performance.now(), t = e.timeStamp; return t > 0 && t <= now + 1 && now - t < 1500 ? t : now; };

class Run {
  constructor(o) { Object.assign(this, { mode: 'test', r: Math.random, n: 0, level: 0 }, o); this.nos = new Set(); this.offs = new Set(); this.dead = false; this.kinds = { t: 0, m: 0, k: 0 }; this.onpress = null; this.keys = { ' ': 'tap', Enter: 'tap' }; this.free = false; this.marks = []; }
  get drill() { return this.mode === 'drill'; }
  get kind() { return ['t', 'm', 'k'].reduce((a, b) => this.kinds[b] > this.kinds[a] ? b : a); }
  stop() { if (this.dead) return; this.dead = true; this.onpress = null; [...this.offs].forEach(off => off()); const a = [...this.nos]; this.nos.clear(); a.forEach(no => no(STOP)); }
  // a promise that ends when the test is left
  hold(start) { return new Promise((ok, no) => { if (this.dead) return no(STOP); this.nos.add(no); start(v => { this.nos.delete(no); ok(v); }); }); }
  off(fn) { const f = () => { this.offs.delete(f); fn(); }; this.offs.add(f); return f; }
  later(fn, ms) { const id = setTimeout(() => { this.offs.delete(off); if (!this.dead) fn(); }, ms), off = this.off(() => clearTimeout(id)); return off; }
  each(fn) { let id, last = 0; const f = t => { id = requestAnimationFrame(f); fn(t, last ? Math.min(50, t - last) : 0); last = t; }; id = requestAnimationFrame(f); return this.off(() => cancelAnimationFrame(id)); }   // for every picture
  wait(ms) { return this.hold(ok => this.later(ok, ms)); }
  rest(ms) { return this.hold(ok => { const t0 = performance.now(), done = () => { off(); this.onpress = null; ok(); }, off = this.later(done, ms); this.onpress = (k, t) => { if (t - t0 > 320) done(); }; }); }   // a pause that a tap makes shorter
  tap() { return this.hold(ok => { this.onpress = (key, t, kind, e) => { this.onpress = null; ok({ key, t, kind, e }); }; }); }
  // Makes a change and finds out when it was on the screen: it's made while one picture is prepared, and the next picture's time is when it can be seen
  seen(change) { return this.hold(ok => requestAnimationFrame(() => { if (this.dead) return; change(); requestAnimationFrame(t => { if (!this.dead) ok(t); }); })); }
  // One round: wait, show the signal, take the answer. Says what came out: right, wrong, early, late (the device was busy), gone (nobody there)
  round(m, before, change, limit = 3000, must = false) {
    return this.hold(ok => {
      let a, b, off = null; const end = v => { cancelAnimationFrame(a); cancelAnimationFrame(b); off && off(); drop(); this.onpress = null; ok(v); }, drop = this.off(() => { cancelAnimationFrame(a); cancelAnimationFrame(b); }); m.arm();
      this.onpress = (key, t, kind) => { const v = m.press(key, t, kind); if (v !== 'deaf') end(v); };
      off = this.later(() => { a = requestAnimationFrame(t1 => { change(); b = requestAnimationFrame(t2 => { if (!m.show(t2, t2 - t1)) return end('late'); off = this.later(() => { if (must) { m.away(); end('gone'); } else end(m.timeout()); }, limit + 20); }); }); }, before);
    });
  }
  // ---- what's on the arena ----
  paint(cls, html) { arena.className = 'arena ' + cls; arena.innerHTML = html; }
  dots(n, marks = this.marks) { return `<div class="progress-dots${n > 12 ? ' many' : ''}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < marks.length ? marks[i] ? 'on' : 'no' : ''}"></i>`).join('')}</div>`; }
  mark(good, sound = true) { this.marks.push(good); const i = arena.querySelectorAll('.progress-dots i')[this.marks.length - 1]; if (i) i.className = good ? 'on' : 'no'; if (sound) good ? GS.tone(620 + Math.min(20, this.marks.length) * 16, .06, 'sine', .09) : GS.sfx('error'); }
  pads(list, cls = '') { this.only = true; for (const p of list) for (const k of p.keys) this.keys[k] = p.key; delete this.keys[' ']; delete this.keys.Enter; return `<div class="pads ${cls}">${list.map(p => `<button type="button" class="pad" data-key="${p.key}"${p.style ? ` style="${p.style}"` : ''}>${p.label}<kbd class="keys">${p.keys[0].replace('ArrowLeft', '←').replace('ArrowRight', '→').toUpperCase()}</kbd></button>`).join('')}</div>`; }
  foot(text) { const f = arena.querySelector('.foot'); if (f) f.textContent = text; }
  // A cross that the arrow keys move, for tests that need a pointer. Space taps where it is
  cross() {
    const b = arena.getBoundingClientRect(), p = this.at = { x: b.width / 2, y: b.height / 2 }, down = {}; let el = null, v = 0;
    const move = e => { if (!/^Arrow/.test(e.key) || e.ctrlKey || e.metaKey) return; e.preventDefault(); down[e.key] = e.type === 'keydown'; if (!el) { el = document.createElement('i'); el.className = 'cross'; arena.append(el); this.kinds.k++; } };
    addEventListener('keydown', move); addEventListener('keyup', move); this.off(() => { removeEventListener('keydown', move); removeEventListener('keyup', move); });
    this.each((t, dt) => { if (!el) return; if (!el.isConnected) arena.append(el); const dx = !!down.ArrowRight - !!down.ArrowLeft, dy = !!down.ArrowDown - !!down.ArrowUp; v = dx || dy ? Math.min(620, v + dt * 1.7 + 6) : 60; p.x = Math.max(0, Math.min(arena.clientWidth, p.x + dx * v * dt / 1000)); p.y = Math.max(0, Math.min(arena.clientHeight, p.y + dy * v * dt / 1000)); el.style.transform = `translate(${p.x}px,${p.y}px)`; });
    this.spot = () => el ? p : null;
  }
}

// ---- taps, clicks and keys ----
let lastDown = -1e9;
const press = (key, t, kind, e) => { if (!run || (run.only && key === 'tap')) return; run.kinds[kind]++; if (run.onpress) run.onpress(key, t, kind, e); };
const keyOf = e => { const b = e.target.closest && e.target.closest('[data-key]'); return b ? b.dataset.key : 'tap'; };
arena.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return; const real = e.target.closest('input, .real');
  if (run) { if (real) return; e.preventDefault(); lastDown = performance.now(); return press(keyOf(e), when(e), e.pointerType === 'mouse' ? 'm' : 't', e); }
  if (onIdle && !real) { e.preventDefault(); lastDown = performance.now(); onIdle(); }
});
arena.addEventListener('click', e => { // Enter on a focused block, or a screen reader's click: there was no finger or mouse before it
  if (performance.now() - lastDown < 700) return; const b = e.target.closest('[data-key]'); if (run && b) press(b.dataset.key, when(e), 'k', e); else if (!run && onIdle && !e.target.closest('.real')) onIdle();
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !e.target.closest || document.querySelector('dialog[open], .sj-back')) return; const field = e.target.closest('input, textarea, select'), key = e.target.closest('button, a');
  if (!run) { if ((e.key === ' ' || e.key === 'Enter') && onIdle && !field && !key) { e.preventDefault(); if (!e.repeat) onIdle(); } return; }
  if (e.key === 'Escape') { e.preventDefault(); return onLeave('stop'); }
  if (field || (key && !arena.contains(key))) return; const k = run.keys[e.key] !== undefined ? run.keys[e.key] : run.keys[e.key.toLowerCase()]; if (k === undefined || (key && e.key === 'Enter' && run.only)) return;
  e.preventDefault(); if (!e.repeat) press(k, when(e), 'k', e);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && run && !run.free) onLeave('away'); });   // you left the page: that run doesn't count

// Arrow keys go to the next block in that direction, wherever the blocks are
function arrows(x, box) {
  const go = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const all = [...box.querySelectorAll('button:not(:disabled)')], mid = b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, me = all.find(b => b === document.activeElement); if (!me) return all[0] && all[0].focus();
    const [mx, my] = mid(me); let best = null, far = 1e9; for (const b of all) { if (b === me) continue; const [bx, by] = mid(b), along = (bx - mx) * d[0] + (by - my) * d[1], side = Math.abs((bx - mx) * d[1]) + Math.abs((by - my) * d[0]); if (along > 4 && along + side * 2.5 < far) { far = along + side * 2.5; best = b; } } if (best) best.focus(); };
  addEventListener('keydown', go); return x.off(() => removeEventListener('keydown', go));
}

// ---- the beep ---- its own sound, because its time has to be exact
let ears = null;
async function hear(x) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; if (!ears) ears = new AC({ latencyHint: 'interactive' }); if (ears.state !== 'running') ears.resume().catch(() => {}); for (let i = 0; i < 20 && ears.state !== 'running'; i++) await x.wait(50); return ears.state === 'running'; }
function beep(after) { // plays it `after` seconds from now, and says when it comes out of the speaker
  const c = ears, at = c.currentTime + after, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 880; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.4, at + .004); g.gain.setValueAtTime(.4, at + .15); g.gain.linearRampToValueAtTime(0, at + .2); o.connect(g); g.connect(c.destination); o.start(at); o.stop(at + .22);
  let t = performance.now() + after * 1000 + (c.outputLatency || c.baseLatency || 0) * 1000; try { const s = c.getOutputTimestamp(), q = s.performanceTime + (at - s.contextTime) * 1000; if (s.performanceTime > 0 && Math.abs(q - t) < 250) t = q; } catch (e) {}
  return { t, stop() { try { g.disconnect(); } catch (e) {} } };
}
// One round by ear. The time counts from the moment the beep leaves the speaker, as far as the browser knows it
Run.prototype.listen = function (m, before) {
  return this.hold(ok => { const b = beep(before / 1000); let off = null; const end = v => { off && off(); drop(); this.onpress = null; ok(v); }, drop = this.off(() => b.stop()); m.arm();
    this.onpress = (key, t, kind) => { const v = m.press(key, t, kind); if (v !== 'deaf') { if (v === 'early') b.stop(); end(v); } };
    off = this.later(() => { m.show(b.t); off = this.later(() => { m.away(); end('gone'); }, 3000); }, Math.max(0, b.t - performance.now())); });
};
