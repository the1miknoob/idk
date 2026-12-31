'use strict';
// The wheels: drawing, turning, taking out, last one standing, wheels that lead to other wheels.
const TICKS = { click: ['Click', () => GS.tone(1400, .02, 'square', .04)], wood: ['Wood', () => GS.tone(320, .035, 'triangle', .16, 0, 190)], drop: ['Drops', () => GS.tone(620, .06, 'sine', .1, 0, 1150)], bell: ['Bells', () => GS.tone([1047, 1175, 1319, 1568, 1760][Luck.int(5)], .12, 'sine', .05)], off: ['Off', () => {}] };   // ✏️ EDIT: the sounds while it turns
const U = 1120, R0 = U / 2 - 52;   // (everything is drawn in a space of 1120 by 1120, then made to fit)
class Wheel {
  constructor(i) {
    this.i = i; this.angle = 0; this.now = null; this.drawn = ''; this.last = -1; this.lastTick = 0; this.disc = document.createElement('canvas');
    this.box = i ? el('div', { className: 'wheel-box' }, $('pointer').cloneNode(true), el('canvas'), el('button', { className: 'spin-btn', textContent: 'Spin' })) : $('box0'); if (i) this.box.querySelector('.pointer').removeAttribute('id'); this.out = el('output'); this.box.append(this.out);
    this.cv = this.box.querySelector('canvas'); this.cv.setAttribute('role', 'img'); this.pointer = this.box.querySelector('.pointer'); this.key = this.box.querySelector('.spin-btn'); this.key.onclick = () => running ? halt() : spin(wheels.length > 1 ? i : -1);
    // A tap spins. You can also pull it round or give it a swipe (how it ends is always drawn fairly)
    let grab = null, moved = false; const at = e => { const b = this.cv.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
    this.cv.addEventListener('pointerdown', e => { moved = false; if (!spinning && e.button === 0) grab = { a: at(e), v: 0, t: e.timeStamp, way: 0 }; });
    this.cv.addEventListener('pointermove', e => { if (!grab || spinning) return; const a = at(e), d = Math.atan2(Math.sin(a - grab.a), Math.cos(a - grab.a)), dt = Math.max(1, e.timeStamp - grab.t); grab.a = a; grab.t = e.timeStamp; grab.way += Math.abs(d); grab.v = grab.v * .5 + d / dt * 500; if (grab.way > .05) { if (!moved) { moved = true; try { this.cv.setPointerCapture(e.pointerId); } catch (x) {} } this.angle += d; this.draw(); } });
    const end = e => { const g = grab; grab = null; if (g && moved && Math.abs(g.v) > .8 && e.timeStamp - g.t < 120) spin(wheels.length > 1 ? i : -1, Math.sign(g.v), Math.min(1.5, .75 + Math.abs(g.v) / 14)); }; this.cv.addEventListener('pointerup', end); this.cv.addEventListener('pointercancel', () => grab = null);
    this.cv.addEventListener('click', () => { if (!moved) spin(wheels.length > 1 ? i : -1); moved = false; });
  }
  get data() { return wheelData(this.i); }
  parts() { return this.now || live(this.data); }
  drawDisc(ps, S, css) {
    const c = this.disc, x = c.getContext('2d'); if (c.width !== S) c.width = c.height = S; const k = S / U, all = ps.reduce((a, p) => a + p.w, 0) || 1, n = ps.length, grow = Math.max(1, Math.min(2.1, 520 / css));   // (letters get bigger on small wheels)
    x.setTransform(k, 0, 0, k, S / 2, S / 2); x.clearRect(-U / 2, -U / 2, U, U); x.beginPath(); x.arc(0, 0, R0, 0, Luck.TAU); x.fillStyle = '#8791ad'; x.fill(); let a = -Math.PI / 2;
    ps.forEach(p => {
      const s = p.w / all * Luck.TAU; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R0, a, a + s); x.closePath(); x.fillStyle = p.c; x.fill(); if (n > 1) { x.strokeStyle = '#10162b'; x.lineWidth = n > 60 ? 1 : 5; x.stroke(); }
      const room = R0 * Math.min(s, 1.2); let size = Math.min(56 * grow, room * .5), from = R0 - 34, max = R0 * .66; const im = p.pic && pics[p.pic] ? this.image(p.pic) : null; x.save(); x.rotate(a + s / 2);
      if (im && room > 34) { const d = Math.min(150, room * .72); x.save(); x.beginPath(); x.arc(from - d / 2 + 14, 0, d / 2, 0, Luck.TAU); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.clip(); x.translate(from - d / 2 + 14, 0); x.rotate(Math.PI / 2); x.drawImage(im, -d / 2, -d / 2, d, d); x.restore(); from -= d; max -= d; }
      if (size * k > 5.5 && s > .004) {
        x.fillStyle = ink(p.c); x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = `700 ${size}px Rubik, sans-serif`; let label = p.t, w = x.measureText(label).width;
        if (w > max) { size = Math.max(size * .55, size * max / w); x.font = `700 ${size}px Rubik, sans-serif`; if (x.measureText(label).width > max && room > size * 2.3 && / /.test(label)) { const m = label.split(' ').reduce((a, _, i, l) => { const q = [l.slice(0, i).join(' '), l.slice(i).join(' ')], d = Math.max(...q.map(t => x.measureText(t).width)); return i && d < a[0] ? [d, q] : a; }, [1e9, null]); if (m[0] <= max) { m[1].forEach((t, i) => x.fillText(t, from, (i - .5) * size * 1.08)); label = ''; } } if (x.measureText(label).width > max) { const g = [...label]; while (g.length > 2 && x.measureText(g.join('') + '…').width > max) g.pop(); label = g.join('').trim() + '…'; } } x.fillText(label, from, size * .04);
      }
      x.restore(); a += s;
    });
    if (n > 1 && n <= 40) { let b = -Math.PI / 2; x.fillStyle = '#fff'; ps.forEach(p => { x.beginPath(); x.arc(Math.cos(b) * (R0 + 17), Math.sin(b) * (R0 + 17), 7 * Math.sqrt(grow), 0, Luck.TAU); x.fill(); b += p.w / all * Luck.TAU; }); }   // (a peg between every two parts)
  }
  image(id) { this.ims ||= {}; const im = this.ims[id] ||= Object.assign(new Image(), { onload: () => { this.drawn = ''; this.draw(); }, src: pics[id] }); return im.complete && im.width ? im : null; }
  draw(ps = this.parts()) {
    const css = this.cv.clientWidth; if (!css) return; const S = Math.min(U, Math.round(css * Math.min(2, devicePixelRatio || 1))), dark = Look.isDark(), id = S + JSON.stringify(ps); if (this.cv.width !== S) { this.cv.width = this.cv.height = S; this.drawn = ''; }
    if (id !== this.drawn) { this.drawDisc(ps, S, css); this.drawn = id; } const x = this.cv.getContext('2d'), k = S / U, ring = (r, y, c) => { x.beginPath(); x.arc(U / 2, U / 2 + y, r, 0, Luck.TAU); x.fillStyle = c; x.fill(); };
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, U, U); ring(R0 + 36, 14, dark ? '#1a2240' : '#05070f'); ring(R0 + 36, 0, dark ? '#3a487a' : '#10162b');
    x.setTransform(1, 0, 0, 1, S / 2, S / 2); x.rotate(this.angle); x.drawImage(this.disc, -S / 2, -S / 2); x.setTransform(k, 0, 0, k, 0, 0); ring(U * .11 + 14, 0, dark ? '#3a487a' : '#10162b');   // (around the big key)
    this.cv.setAttribute('aria-label', `Wheel with ${plural(ps.length, 'choice')}`);
  }
  // The pointer bends when a peg pushes against it, and every peg makes a sound
  tick(ws, dir, now) {
    const i = Luck.under(ws, this.angle); if (i !== this.last) { this.last = i; if (now - this.lastTick > 34) { this.lastTick = now; (TICKS[state.snd] || TICKS.click)[1](); } } if (GS.calm() || ws.length > 40) return;
    const all = ws.reduce((a, b) => a + b, 0); let r = (-this.angle % Luck.TAU + Luck.TAU) % Luck.TAU, k = 0; for (; k < ws.length - 1 && r >= ws[k] / all * Luck.TAU; k++) r -= ws[k] / all * Luck.TAU; const d = dir > 0 ? r : ws[k] / all * Luck.TAU - r;
    this.pointer.style.setProperty('--tilt', d < .07 ? `${-dir * 17 * (1 - d / .07)}deg` : '0deg');
  }
  turn(secs, dir = 1, power = 1) {
    const ps = this.now = live(this.data), ws = ps.map(p => p.w), plan = Luck.spin(ws), calm = GS.calm(), from = this.angle, to = Luck.stop(ws, plan, from, calm ? 0 : Math.round((4 + secs) * power), dir), dur = calm ? 700 : secs * 1000, me = this.run = {}; this.out.textContent = '';
    return new Promise(done => { let t0 = 0; const frame = now => {
      if (this.run !== me) return done(null); t0 ||= now; const k = Math.min(1, (now - t0) / dur); this.angle = from + (to - from) * (1 - (1 - k) ** 4); this.tick(ws, dir, now); this.draw(ps); if (k < 1) return requestAnimationFrame(frame);
      this.angle %= Luck.TAU; this.pointer.style.setProperty('--tilt', '0deg'); done(ps[Luck.under(ws, this.angle)]);   // (the result is read from the picture; it's always the one that was drawn)
    }; requestAnimationFrame(frame); });
  }
  // A part that's out gets thinner until it's gone
  async shrink(pick, ps) { const at = ps.indexOf(pick); if (GS.calm() || at < 0 || ps.length > 60) return; const t0 = performance.now(), me = this.run = {}; await new Promise(done => { const f = now => { if (this.run !== me) return done(); const k = Math.max(0, 1 - (now - t0) / 320); this.draw(ps.map((p, i) => i === at ? { ...p, w: p.w * k, t: k > .6 ? p.t : '' } : p)); if (k > 0) requestAnimationFrame(f); else done(); }; f(t0); }); }
}
const wheels = []; let running = false, stopSoon = false;
const halt = () => { stopSoon = true; wheels[0].key.textContent = '…'; };
window.renderWheels = () => {
  const n = 1 + state.more.length; while (wheels.length < n) { const w = new Wheel(wheels.length); wheels.push(w); if (w.i) $('wheels').append(w.box); } while (wheels.length > n) wheels.pop().box.remove(); $('wheels').dataset.n = n; $('all-row').hidden = n < 2; wheels.forEach(w => { w.out.hidden = n < 2; w.key.setAttribute('aria-label', n > 1 ? `Spin wheel ${w.i + 1}` : 'Spin'); });
  document.querySelectorAll('#length button').forEach(b => { b.classList.toggle('on', +b.dataset.v === state.secs); b.setAttribute('aria-pressed', +b.dataset.v === state.secs); }); document.querySelectorAll('#after button').forEach(b => { b.classList.toggle('on', b.dataset.v === state.after); b.setAttribute('aria-pressed', b.dataset.v === state.after); });
  $('after-note').textContent = { keep: 'Everybody stays on the wheel, every spin is a new chance.', take: 'Who was picked is taken out, so nobody comes twice.', last: 'One after the other is out. The last one left wins.' }[state.after] + (state.after === 'last' && n > 1 ? ' (Only with one wheel.)' : '');
  document.querySelectorAll('#looks button').forEach(b => { b.classList.toggle('on', b.dataset.k === state.look); b.setAttribute('aria-pressed', b.dataset.k === state.look); }); $('add-wheel').hidden = n > 3; $('less-wheel').hidden = n < 2; crumbs();
};
function crumbs() { const c = $('crumbs'); c.hidden = !visit; if (visit) c.replaceChildren(...trail.map(t => { const s = el('span', { className: 'chip', textContent: t.pick }); return s; }), el('span', { textContent: '→ ' + visit.name }), el('button', { className: 'btn small', textContent: '↺ Back to the start', onclick: () => { if (!spinning) home(); } })); }
function home() { visit = null; trail = []; wheels[0].now = null; renderAll(); }

async function spin(only = -1, dir = 1, power = 1) {
  if (spinning) return; const ws = only < 0 ? [...wheels] : [wheels[only]], last = state.after === 'last' && wheels.length === 1 && !visit;
  for (const w of ws) { if (live(w.data).length < 2 && w.data.out && w.data.out.length && state.after !== 'keep') { w.data.out = []; save(); renderAll(); GS.toast('Everybody is back in'); } if (live(w.data).length < (w.i || wheels.length > 1 || visit ? 1 : 2)) return GS.toast('Add at least 2 choices first'); }
  spinning = true; onWheel = options(); ws.forEach(w => w.key.disabled = true); $('spin-all').disabled = true; $('flash').replaceChildren(); let got;
  try { got = last ? await lastOne(ws[0], dir) : await Promise.all(ws.map((w, k) => w.turn(state.secs + k * .8, dir, power).then(p => { if (p && wheels.length > 1) { w.out.textContent = p.t; GS.sfx('pop'); } return p; }))); }
  finally { spinning = running = false; onWheel = null; const all = ws.map(w => w.now || []); wheels.forEach(w => { w.key.disabled = false; w.key.textContent = 'Spin'; }); $('spin-all').disabled = false; if (got && got.every(Boolean)) finish(ws, got, all, last); else { ws.forEach(w => w.now = null); renderAll(); } }
}
// Last one standing: it spins and spins, and every time somebody is out
async function lastOne(w, dir) {
  running = true; stopSoon = false; w.key.disabled = false; w.key.textContent = 'Stop'; let secs = Math.max(1.5, state.secs * .6);
  while (live(state).length > 1) {
    const p = await w.turn(secs, dir); if (!p) return null; const ps = w.now; state.out.push(p.t); save(); GS.tone(330, .16, 'triangle', .14, 0, 165); const n = live(state).length, s = el('small', { textContent: `${n} left` }); $('flash').replaceChildren(`${p.t} is out`, s); GS.say(`${p.t} is out, ${n} left`); await w.shrink(p, ps); w.now = null; renderList(); w.draw(); onWheel = options();
    if (n > 1 && stopSoon) return null; if (n > 1) await wait(GS.calm() ? 700 : 450); if (!running) return null; secs = Math.max(1.1, secs * .93);
  }
  return [live(state)[0]];
}
let waiting = null;
function finish(ws, got, all, last) {
  const one = got[0], many = got.length > 1, win = $('win'); got.forEach((p, k) => record((visit ? trail.map(t => t.pick + ' → ').join('') : '') + p.t + (last ? ' (last one standing)' : ''), p.c, 'wheel')); ws.forEach(w => { w.now = null; }); GS.sfx('win'); GS.confetti(100);
  $('win-top').textContent = last ? 'The last one standing is' : many ? 'The wheels picked' : trail.length ? trail.map(t => t.pick).join(' → ') + ' →' : 'The wheel picked';
  const box = $('winner'); box.className = 'winner' + (many ? ' many' : ''); box.style.cssText = many ? '' : `background:${one.c};color:${ink(one.c)}`; box.replaceChildren(...(many ? got.map(p => { const s = el('span', { textContent: p.t }); s.style.cssText = `background:${p.c};color:${ink(p.c)}`; return s; }) : one.pic && pics[one.pic] ? [el('img', { src: pics[one.pic], alt: '' }), one.t] : [one.t]));
  $('win-more').replaceChildren(...(last ? [el('ol', { className: 'ranks' }, ...[one.t, ...[...state.out].reverse()].slice(0, 30).map((t, i) => el('li', { textContent: `${i + 1}. ${t}` })))] : []));
  const to = !many && !last && one.to && findWheel(one.to), again = $('again'); $('next').hidden = !to; $('next').textContent = `▶ Spin “${one.to}”`; again.classList.toggle('primary', !to); again.textContent = last ? 'Play again' : trail.length ? 'From the start' : 'Spin again'; $('remove').hidden = state.after !== 'keep' || many || !!visit || !!to;
  waiting = { ws, got, all, only: many || wheels.length < 2 ? -1 : ws[0].i, to: to ? { ...to, name: one.to } : null }; if (state.after === 'take' && !visit) ws.forEach((w, k) => w.data.out.push(got[k].t)); save();
  const open = document.querySelector('dialog[open]'), show = () => { if (tool === 'wheel') { win.showModal(); renderList(); } };   // (something else open, like Save? The winner waits its turn)
  if (open) open.addEventListener('close', show, { once: true }); else show(); ws.forEach((w, k) => w.draw(all[k]));
}
async function after(then) {   // (the pop-up is closed: now the picked part may leave)
  const w = waiting; waiting = null; if (w && state.after === 'take' && !visit) await Promise.all(w.ws.map((x, k) => x.shrink(w.got[k], w.all[k]))); if (visit && then !== 'next') home(); renderAll(); return w;
}
TOOLS.wheel = {
  list: true, go: () => running ? halt() : spin(), draw() { wheels.forEach(w => { if (!w.now) w.draw(); }); },
  hide() { wheels.forEach(w => w.run = null); running = false; },
  init() {
    const pic = c => { const i = el('i'); i.append(...c.slice(0, 5).map(k => { const s = el('span'); s.style.background = k; return s; })); return i; }; $('looks').replaceChildren(...Object.entries(LOOKS).map(([k, [name, c]]) => { const b = el('button', { onclick: () => { state.look = k; save(); renderAll(); } }, pic(c), name); b.dataset.k = k; return b; }));
    tray($('snds'), Object.entries(TICKS).map(([k, v]) => [k, v[0]]), () => state.snd, v => { state.snd = v; save(); (TICKS[v] || TICKS.off)[1](); });
    $('length').onclick = e => { const b = e.target.closest('button'); if (b) { state.secs = +b.dataset.v; save(); renderAll(); } }; $('after').onclick = e => { const b = e.target.closest('button'); if (b && !spinning) { state.after = b.dataset.v; save(); renderAll(); } };
    $('spin-all').onclick = () => spin(); $('add-wheel').onclick = () => { if (spinning) return; state.more.push({ text: ['finds a secret door\nloses a shoe\nlearns to fly\nwins a race', 'in a snowy city\non the moon\non a night train\nin the kitchen', 'today\ntomorrow\nnext week\nnever'][state.more.length], parts: {}, out: [] }); sel = state.more.length; save(); renderAll(); };
    $('less-wheel').onclick = () => { if (spinning) return; const k = sel || state.more.length, was = state.more[k - 1]; state.more.splice(k - 1, 1); sel = 0; save(); renderAll(); SiteJump.undo('Wheel removed', () => { if (state.more.length < 3) state.more.splice(k - 1, 0, was); save(); renderAll(); }); };
    const win = $('win'); let go = ''; win.addEventListener('close', async () => { const g = go; go = ''; const w = await after(g); if (!w) return; if (g === 'again') spin(w.only); else if (g === 'next') { trail.push({ pick: w.got[0].t }); visit = { ...cleanWheel(w.to), name: w.to.name, out: [] }; renderAll(); await wait(250); spin(); } else if (g === 'remove') { state.out.push(w.got[0].t); save(); renderAll(); if (live(state).length > 1) { await wait(200); spin(); } else GS.toast('Only one choice left!'); } else if (!spinning) $('spin').focus({ preventScroll: true }); });
    for (const k of ['again', 'next', 'remove', 'close']) $(k).onclick = () => { go = k; win.close(); };
  },
  fair() { const ps = live(wheelData(sel)); return ps.length < 2 ? 'Add at least 2 choices first' : { what: ps.some(p => p.w !== ps[0].w) ? 'Your wheel has parts with more chance than others. Try it with your list:' : `Every part has the same chance, 1 in ${ps.length}. Try it with your list:`, labels: ps.map(p => p.t), colors: ps.map(p => p.c), shares: ps.map(p => p.w), one() { const plan = Luck.spin(this.shares); return Luck.under(this.shares, Luck.stop(this.shares, plan, 0, 5)); } }; },
};
