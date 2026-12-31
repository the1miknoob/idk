'use strict';
/* Jar of Worlds, the page: the shelf with its moving jars, the open jar, time, fingers and keys. What stands beside the open jar is in panels.js. */
const Jar = (() => {
  const $ = id => document.getElementById(id), W = Worlds, store = GS.store, stage = $('stage'), cv = $('c'), g = cv.getContext('2d');
  // ✏️ EDIT: how many points a world may have before it's shown bigger instead · how often a jar on the shelf moves (times a second)
  const ROOM = 420000, SHELF = 10;
  const J = { P: [], id: '', d: null, o: {}, run: true, speed: 1, vs: null, tool: '', hist: [], every: 12, exp: null, touched: false, big: false, el, $, ready, open, build, home, setRule, rules, toggle, one, again, fresh, big, link, seen, done, mark, shelf: fillShelf };
  function el(tag, props, ...kids) { const e = document.createElement(tag); for (const k in props || {}) if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); e.append(...kids.flat().filter(x => x != null)); return e; }
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};

  // ---------- Worlds come in files, fetched when somebody needs them ----------
  const files = {};
  async function ready(id) {
    const f = W.meta(id).file;
    if (!W.all[id]) await (files[f] || (files[f] = new Promise((ok, no) => document.head.append(el('script', { src: `w-${f}.js`, onload: ok, onerror() { files[f] = null; this.remove(); no(new Error(f)); } })))));
    return W.all[id];
  }

  // ---------- Opening a jar ----------
  let ticket = 0;
  async function open(id, how = {}) {
    const mine = ++ticket;
    try { await ready(id); } catch (e) { GS.toast('This jar would not open. Are you offline?', 2600); return false; }
    if (mine !== ticket) return false;
    const d = W.all[id], m = W.meta(id);
    Object.assign(J, { id, d, m, run: true, speed: 1, vs: how.vs || null, exp: null, tool: d.tools[0][0], data: how.data || null, size: how.size || null, seed: how.seed || d.seed || 7, o: W.clean(d, how.o || obj(store.get('worlds-rules', {}))[id]) });
    $('home').hidden = true; $('open').hidden = false; $('name').textContent = m.name; document.title = m.name + ' · Jar of Worlds';
    cv.setAttribute('aria-label', `${m.name}: ${m.line} ${d.hint} Arrow keys move your finger, Enter touches, Space pauses.`);
    seen(id); scrollTo(0, 0); GS.played('worlds'); build(); hint(d.hint); J.ui(how.tab || 'rules'); GS.say(`${m.name}. ${d.hint}`); return true;
  }
  const Q = obj(store.get('worlds-size', {}));   // how much this device can take, for every world
  // builds the world (or the two worlds side by side) from the rules and the start number
  function build() {
    fit(); const d = J.d, n = J.vs ? 2 : 1, cw = J.cw, ch = J.ch, wide = cw > ch * 1.1, G = 4; J.wide = wide; J.P = []; J.touched = false; J.frames = 0; J.ms = 0; J.acc = 0; J.every = d.every || 12; J.hist = []; hands.clear();
    for (let i = 0; i < n; i++) {
      const r = n < 2 ? { x: 0, y: 0, W: cw, H: ch } : wide ? { x: i * (cw / 2 + G), y: 0, W: cw / 2 - G, H: ch } : { x: 0, y: i * (ch / 2 + G), W: cw, H: ch / 2 - G }, f = Math.min(1, Math.sqrt(ROOM / (r.W * r.H)));
      const o = { ...J.o }; if (J.vs) o[J.vs.k] = J.vs.v[i];
      const p = W.make(J.id, o, J.seed, J.size && n < 2 ? J.size[0] : Math.max(200, Math.round(r.W * f)), J.size && n < 2 ? J.size[1] : Math.max(140, Math.round(r.H * f)), { q: +Q[J.id] || 1, data: J.data, calm: GS.calm() });
      for (let j = 0; j < (d.warm || 0); j++) W.step(p); p.s.snd.length = 0;
      J.P.push(Object.assign(p, r)); J.hist.push([]);
    }
    place(); J.dirty = true; J.names && J.names();
  }
  function fit() { J.cw = Math.max(200, stage.clientWidth); J.ch = Math.max(140, stage.clientHeight); J.dpr = Math.min(2, devicePixelRatio || 1) * ((Q[J.id] || 1) < .6 ? .75 : 1); const w = Math.round(J.cw * J.dpr), h = Math.round(J.ch * J.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } J.dirty = true; }
  function place() { for (const p of J.P) { p.k = Math.min(p.W / p.s.w, p.H / p.s.h); p.ox = p.x + (p.W - p.s.w * p.k) / 2; p.oy = p.y + (p.H - p.s.h * p.k) / 2; } }
  new ResizeObserver(() => { if (!J.id || $('open').hidden) return; const a = J.cw / J.ch; fit(); const b = J.cw / J.ch; if (J.P.length > 1 || (Math.abs(a / b - 1) > .1 && !J.touched && !J.size && !J.exp)) build(); else { const p = J.P[0]; if (p) { p.W = J.cw; p.H = J.ch; place(); } } }).observe(stage);

  // ---------- Changing rules ----------
  function remember() { const all = obj(store.get('worlds-rules', {})), n = W.clean(J.d, {}); const diff = {}; for (const k in J.o) if (JSON.stringify(J.o[k]) !== JSON.stringify(n[k])) diff[k] = J.o[k]; if (Object.keys(diff).length) all[J.id] = diff; else delete all[J.id]; store.set('worlds-rules', all); return diff; }
  function setRule(c, v) { J.o[c.k] = v; J.exp = null; remember(); if (c.re) return build(); for (const p of J.P) { p.o[c.k] = Array.isArray(v) ? v.slice() : v; if (J.d.set) J.d.set(p.s, p.o, c.k); } J.dirty = true; }
  function rules(o, seed) { J.exp = null; J.vs = null; J.data = null; J.size = null; J.o = W.clean(J.d, o); if (seed) J.seed = seed; remember(); J.run = true; build(); J.ui(); }
  function toggle(on = !J.run) { J.run = on; J.bar(); if (!on) GS.say('Paused. ' + J.words()); }
  function one() { if (J.run) toggle(false); steps(1); J.dirty = true; J.line(true); }
  function again() { J.exp = null; build(); J.run = true; J.bar(); J.line(true); }
  function fresh() { J.seed = 1 + Math.random() * 1e9 | 0; J.data = null; J.size = null; again(); }

  // ---------- Time ----------
  let last = 0, frameNo = 0;
  function steps(n) {
    const a = performance.now(), d = J.d;
    while (n-- > 0) {
      for (const p of J.P) W.step(p);
      if (d.measure && J.P[0].s.t % J.every === 0) { J.P.forEach((p, i) => J.hist[i].push(d.measure(p.s, p.o))); if (J.hist[0].length > 420) { J.hist = J.hist.map(h => h.filter((x, i) => i % 2)); J.every *= 2; } }   // (a long chart keeps every second point)
      if (performance.now() - a > 14) { J.acc = 0; break; }
    }
    const s = J.P[0].s; if (J.loud && !document.hidden) for (const t of s.snd.slice(0, 3)) GS.tone(...t); for (const p of J.P) p.s.snd.length = 0;
  }
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; frameNo++;
    if (!J.id) return moveShelf(t);
    if (!J.P.length || $('overlay').classList.contains('show')) return;
    const a = performance.now(), rate = J.d.rate || 60; moveKey(dt); const busy = feel();
    if (J.run) {
      let n = 0; if (rate === 60 && J.speed === 1 && dt > .012 && dt < .022) { n = 1; J.acc = 0; } else { J.acc += dt * rate * J.speed; n = Math.min(8, Math.floor(J.acc)); J.acc = Math.min(2, J.acc - n); }
      if (n) steps(n); if (J.exp && J.exp.left > 0) { J.exp.left -= dt * J.speed; if (J.exp.left <= 0) J.verdict(); }
    }
    if (J.run || busy || J.dirty) { paint(); J.dirty = false; }
    const ms = performance.now() - a; J.ms += (ms - J.ms) * .06; J.frames++;
    // too slow for this device? A smaller world does it, too (only at the start, before anybody touched it)
    if (J.frames > 50 && J.frames < 260 && J.ms > 9.5 && J.run && !J.touched && !J.size && (Q[J.id] || 1) > .35) { Q[J.id] = Math.max(.3, (Q[J.id] || 1) * .65); store.set('worlds-size', Q); const e = J.exp; build(); J.exp = e; if (e && e.go) J.P.forEach(p => e.go(p.s, p.o)); }
    if (frameNo % 30 === 0) J.line(); if (frameNo % 12 === 0) J.graph();
  }
  function paint(G = g, dpr = J.dpr, plain) {
    G.setTransform(1, 0, 0, 1, 0, 0); if (J.P.length > 1) G.clearRect(0, 0, cv.width, cv.height); else { G.fillStyle = J.d.bg || '#0d1330'; G.fillRect(0, 0, J.cw * dpr, J.ch * dpr); }
    for (const p of J.P) { G.save(); G.setTransform(dpr * p.k, 0, 0, dpr * p.k, dpr * p.ox, dpr * p.oy); G.beginPath(); W.rr(G, 0, 0, p.s.w, p.s.h, J.P.length > 1 ? 14 : 0); G.clip(); J.d.draw(G, p.s, p.o, dpr * p.k); if (key.on && !plain) ring(G); G.restore(); }
  }
  J.paint = paint;

  // ---------- Fingers, mouse and keys ----------
  const hands = new Map(), key = { x: 0, y: 0, on: false, down: {} };
  const spot = e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, p = J.P.find(p => x >= p.x && x <= p.x + p.W && y >= p.y && y <= p.y + p.H) || J.P[0]; return [(x - p.ox) / p.k, (y - p.oy) / p.k]; };
  const inside = ([x, y]) => { const s = J.P[0].s; return [Math.min(s.w, Math.max(0, x)), Math.min(s.h, Math.max(0, y))]; };
  const down = (id, x, y) => { hands.set(id, { x, y, x0: x, y0: y, px: x, py: y, fresh: true, t: 0 }); $('hint').hidden = true; J.touched = true; J.dirty = true; if (J.onTouch) J.onTouch(); };
  cv.addEventListener('pointerdown', e => { if (!J.P.length || e.button > 0) return; key.on = false; try { cv.setPointerCapture(e.pointerId); } catch (x) {} down(e.pointerId, ...inside(spot(e))); });
  cv.addEventListener('pointermove', e => { const h = hands.get(e.pointerId); if (h && !h.up) [h.x, h.y] = inside(spot(e)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, e => { const h = hands.get(e.pointerId); if (h) h.up = true; }));
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { if (J.d && J.d.wheel) { e.preventDefault(); const at = spot(e); J.P.forEach(p => J.d.wheel(p.s, p.o, at[0], at[1], e.deltaY)); J.dirty = true; } }, { passive: false });
  function feel() {   // tells the world(s) about every finger, once per picture
    if (!hands.size) return false;
    for (const [id, h] of hands) {
      const a = { tool: J.tool, x: h.x, y: h.y, dx: h.x - h.px, dy: h.y - h.py, x0: h.x0, y0: h.y0, ph: h.fresh ? 0 : h.up ? 2 : 1, t: h.t++, id }; h.px = h.x; h.py = h.y; h.fresh = false;
      for (const p of J.P) J.d.touch(p.s, p.o, a); if (h.up) { if (a.ph === 0) for (const p of J.P) J.d.touch(p.s, p.o, { ...a, ph: 2, dx: 0, dy: 0 }); hands.delete(id); }
    }
    return true;
  }
  function ring(G) { G.lineWidth = 3; G.strokeStyle = '#0d1330'; G.beginPath(); G.arc(key.x, key.y, 15, 0, 7); G.stroke(); G.strokeStyle = '#ffcb3d'; G.beginPath(); G.arc(key.x, key.y, 12, 0, 7); G.moveTo(key.x + 3, key.y); G.arc(key.x, key.y, 3, 0, 7); G.stroke(); }
  function moveKey(dt) { const k = key.down, x = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), y = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); if (!x && !y) return; const v = (k.Shift ? 60 : 260) * dt; [key.x, key.y] = inside([key.x + x * v, key.y + y * v]); const h = hands.get('key'); if (h) { h.x = key.x; h.y = key.y; } J.dirty = true; }
  addEventListener('keydown', e => {
    if (!J.id || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || $('overlay').classList.contains('show')) return; const t = e.target, typing = t.matches('input:not([type=range]):not([type=checkbox]), textarea, select');
    if (e.key === 'Escape') { if (J.big) big(false); else if (!typing) home(); return; } if (typing) return; const free = t === cv || t === document.body || t.id === 'panel';
    key.down.Shift = e.shiftKey;
    if (free && e.key.startsWith('Arrow')) { e.preventDefault(); if (!key.on) { key.on = true; const s = J.P[0].s; if (!key.x) { key.x = s.w / 2; key.y = s.h / 2; } [key.x, key.y] = inside([key.x, key.y]); } key.down[e.key] = true; }
    else if (free && e.key === 'Enter') { e.preventDefault(); if (!key.on) { key.on = true; const s = J.P[0].s; key.x = key.x || s.w / 2; key.y = key.y || s.h / 2; } if (!hands.has('key')) down('key', key.x, key.y); }
    else if ((free && e.key === ' ') || e.key === 'p' || e.key === 'P') { e.preventDefault(); if (!e.repeat) toggle(); }
    else if (e.key === '.') one(); else if (e.key === 'r') again(); else if (e.key === 'n') fresh(); else if (e.key === 'f') big(); else if (e.key === 'i') GS.say(J.words());
    else if (/^[1-9]$/.test(e.key) && J.d.tools[e.key - 1]) J.pick(J.d.tools[e.key - 1][0]);
  });
  addEventListener('keyup', e => { delete key.down[e.key]; if (e.key === 'Enter') { const h = hands.get('key'); if (h) h.up = true; } }); addEventListener('blur', () => { key.down = {}; });
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, () => { J.loud = true; }, { capture: true, once: true }));
  let hintT; function hint(text) { const h = $('hint'); h.textContent = text; h.hidden = !text; clearTimeout(hintT); hintT = setTimeout(() => { h.hidden = true; }, 9000); }
  J.hint = hint;

  // ---------- Big view (for a classroom) ----------
  function big(on = !J.big) {
    J.big = on; document.body.classList.toggle('big', on); const r = document.documentElement;
    try { if (on && r.requestFullscreen) { const p = r.requestFullscreen(); if (p) p.catch(() => {}); } else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    J.bar(); const under = document.querySelector('.under'), set = () => { stage.style.bottom = J.big ? under.offsetHeight + 'px' : ''; }; set(); requestAnimationFrame(set); if (on) GS.toast('Esc brings you back', 1800);
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && J.big) big(false); });

  // ---------- The shelf ----------
  let minis = [], kind = 'All', io = null;
  function done() { const v = obj(store.get('worlds-done', {})), out = {}; for (const m of W.LIST) out[m.id] = [0, 1, 2].map(i => Array.isArray(v[m.id]) && !!v[m.id][i]); return out; }
  const count = () => Object.values(done()).flat().filter(Boolean).length;
  function mark(id, i) { const v = done(), t = new Date().toDateString(), day = obj(store.get('worlds-today', {})); v[id][i] = true; store.set('worlds-done', v); const n = day.d === t ? (+day.n || 0) + 1 : 1; store.set('worlds-today', { d: t, n }); GS.result('worlds-day', n); GS.result('worlds-guesses', count()); }
  function seen(id) { const v = store.get('worlds-open', []), l = (Array.isArray(v) ? v : []).filter(x => W.meta(x)); if (!l.includes(id)) { l.push(id); store.set('worlds-open', l); GS.result('worlds-open', l.length); } }
  function jarOf(m, { o, seed, name, line, wide, go } = {}, b = el('button', { className: 'jar' })) {
    const c = el('canvas', { 'aria-hidden': 'true' }), won = done()[m.id]; b.style.setProperty('--c', m.color); b.onclick = go || (() => { location.hash = m.id; });
    const text = [el('b', { textContent: name || m.name }), el('small', { textContent: line || m.line })];
    b.append(el('span', { className: 'lid' }), el('span', { className: 'glass' }, c, wide ? null : el('span', { className: 'won' }, won.map(x => el('i', { className: x ? 'on' : '' })))), ...(wide ? [el('span', { className: 'tag' }, text)] : text));
    const j = { m, c, b, o, seed, due: 0, on: false }; b._j = j; minis.push(j); io.observe(b); return b;
  }
  async function wake(j) {
    j.busy = true; try { const d = await ready(j.m.id), r = j.c.getBoundingClientRect(); if (r.width < 20) return; const z = d.zoom || (r.width > 300 ? 1.1 : 1.35), dpr = Math.min(2, devicePixelRatio || 1); j.c.width = r.width * dpr; j.c.height = r.height * dpr; j.g = j.c.getContext('2d'); j.z = dpr / z; j.p = W.make(j.m.id, { ...d.mini, ...j.o }, j.seed || d.seed || 7, Math.round(r.width * z), Math.round(r.height * z), { calm: true }); j.warm = d.mwarm || d.warm || 0; } catch (e) {} finally { j.busy = false; }
  }
  function moveShelf(t) {   // only jars on the screen move, a few times a second, and never longer than 5 thousandths of a second at once
    const a = performance.now(), calm = GS.calm();
    for (const j of minis.filter(j => j.on).sort((a, b) => a.due - b.due)) {
      if (performance.now() - a > 5) break; if (t < j.due) continue; if (!j.p) { if (!j.busy) wake(j); continue; }
      const p = j.p, d = p.d, b = performance.now(); if (calm && j.once && !j.b.matches(':hover, :focus-visible')) { j.due = t + 400; continue; }
      let n = Math.max(1, Math.round((d.rate || 60) / SHELF * (d.slowmo || 1))); if (j.warm > 0) { n += Math.min(60, j.warm); j.warm -= 60; } while (n-- > 0 && performance.now() - b < 4) W.step(p); p.s.snd.length = 0;
      const G = j.g; G.setTransform(1, 0, 0, 1, 0, 0); G.fillStyle = d.bg || '#0d1330'; G.fillRect(0, 0, j.c.width, j.c.height); G.setTransform(j.z, 0, 0, j.z, 0, 0); d.draw(G, p.s, p.o, j.z); if (j.warm <= 0) j.once = true; j.due = t + 1000 / SHELF;
    }
  }
  const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  function fillShelf() {
    if (io) io.disconnect(); minis = []; io = new IntersectionObserver(list => list.forEach(e => { e.target._j.on = e.isIntersecting; }), { rootMargin: '30px' });
    // the world of the day: one of the worlds, with other rules every time it comes
    const n = dayNo(), m = W.LIST[n * 11 % W.LIST.length], t = $('today'); t.textContent = ''; const today = { seed: n, o: null }; jarOf(m, { wide: true, name: 'World of the day: ' + m.name, line: m.line, seed: n, go: () => { J.next = { o: today.o || {}, seed: n }; location.hash = m.id; } }, t);
    ready(m.id).then(d => { const l = d.sets || []; if (l.length) { const x = l[Math.floor(n / W.LIST.length) % l.length]; today.o = x[1]; t._j.o = x[1]; t._j.p = null; t.querySelector('small').textContent = 'Today with: ' + x[0].toLowerCase(); } }).catch(() => {});
    const q = $('q').value.trim().toLowerCase(), list = W.LIST.filter(m => (kind === 'All' || m.kind === kind) && (!q || `${m.name} ${m.line} ${m.words} ${m.kind}`.toLowerCase().includes(q)));
    $('jars').textContent = ''; $('jars').append(...list.map(m => jarOf(m))); $('none').hidden = !!list.length;
    const mine = saved(), box = $('mine'); box.textContent = ''; box.className = 'mine';
    if (mine.length) box.append(el('h2', { textContent: 'Your jars' }), el('div', { className: 'jars' }, mine.map((v, i) => el('div', {}, jarOf(W.meta(v.i), { o: v.o, seed: v.s, name: v.n || W.meta(v.i).name, line: 'Your rules in: ' + W.meta(v.i).name, go: () => { J.next = v2how(v); if (location.hash === '#' + v.i) route(); else location.hash = v.i; } }), el('button', { className: 'btn', textContent: '🗑 Throw away', onclick() { if (this.sure) { const l = saved(); l.splice(i, 1); store.set('worlds-saved', l); fillShelf(); } else { this.sure = true; this.textContent = 'Really? Tap again'; } } })))));
    $('n-open').textContent = `${(store.get('worlds-open', []) || []).length || 0}/${W.LIST.length}`; $('n-try').textContent = `${count()}/${W.LIST.length * 3}`;
  }
  // what a link or a saved jar carries: i world, o rules, s start number, z size, d drawn things, n name, v two worlds
  const num = (x, a, b) => typeof x === 'number' && isFinite(x) && x >= a && x <= b;
  function okJar(v) { v = obj(v); if (typeof v.i !== 'string' || !W.meta(v.i)) return null; return { i: v.i, o: obj(v.o), s: num(v.s, 1, 4e9) ? Math.floor(v.s) : 7, z: Array.isArray(v.z) && num(v.z[0], 150, 2000) && num(v.z[1], 120, 2000) ? [Math.round(v.z[0]), Math.round(v.z[1])] : null, d: v.d && typeof v.d === 'object' ? v.d : null, n: typeof v.n === 'string' ? v.n.slice(0, 40) : '', v: obj(v.v).k && Array.isArray(v.v.v) ? v.v : null }; }
  const saved = () => { const v = store.get('worlds-saved', []); return (Array.isArray(v) ? v : []).map(okJar).filter(Boolean); };
  const v2how = v => ({ o: v.o, seed: v.s, size: v.d ? v.z : null, data: v.d });
  function link(name) { const p = J.P[0], v = { i: J.id, o: remember(), s: J.seed }; if (J.d.pack && (J.touched || J.data)) { v.d = J.d.pack(p.s, p.o); v.z = [p.s.w, p.s.h]; } if (name) v.n = name; if (J.vs) v.v = J.vs; return v; }

  // ---------- Which page: #birds opens a jar, #j=… a jar from a friend ----------
  function home() { if (J.big) big(false); if (location.hash) history.pushState(null, '', location.pathname + location.search); route(); }
  async function route() {
    const h = location.hash.slice(1), how = J.next || {}; J.next = null; if (J.big) big(false);
    if (h.startsWith('j=')) {
      const v = okJar(GS.unpack(h.slice(2))); if (!v) { GS.toast('This link is broken, but here are all the jars.', 3000); return home(); }
      if (await open(v.i, v2how(v))) { const c = v.v && J.d.ctl.find(c => c.k === v.v.k && !c.own); if (c) { J.vs = { k: c.k, v: [W.good(c, v.v.v[0]), W.good(c, v.v.v[1])] }; build(); J.ui(); } if (v.n) $('name').textContent = v.n; } return;
    }
    if (W.meta(h)) return open(h, how);
    ticket++; J.id = ''; J.P = []; J.exp = null; J.quiz = null; $('overlay').classList.remove('show'); document.title = 'Jar of Worlds · Mishmash'; $('open').hidden = true; $('home').hidden = false; fillShelf(); if (J.from) { const j = minis.find(j => j.m.id === J.from && j.b !== $('today')); if (j) j.b.scrollIntoView({ block: 'center' }); J.from = ''; } else scrollTo(0, 0);
  }
  J.route = route; J.hop = n => { const i = W.LIST.findIndex(m => m.id === J.id); history.replaceState(null, '', '#' + W.LIST[(i + n + W.LIST.length) % W.LIST.length].id); J.quiz = null; $('overlay').classList.remove('show'); route(); };
  addEventListener('hashchange', route); addEventListener('popstate', () => { if (!location.hash && J.id) route(); });
  $('back').onclick = () => { J.from = J.id; home(); }; $('prev').onclick = () => J.hop(-1); $('next').onclick = () => J.hop(1);
  $('any').onclick = () => { const old = store.get('worlds-open', []), fresh = W.LIST.filter(m => !old.includes(m.id)), l = fresh.length ? fresh : W.LIST; location.hash = l[Math.random() * l.length | 0].id; };
  $('q').oninput = () => { kind = 'All'; kinds(); fillShelf(); };
  function kinds() { $('kinds').textContent = ''; $('kinds').append(...['All', ...W.KINDS].map(k => el('button', { textContent: k, className: k === kind ? 'on' : '', 'aria-pressed': String(k === kind), onclick() { kind = k; $('q').value = ''; kinds(); fillShelf(); } }))); } kinds();
  J.begin = () => { route(); requestAnimationFrame(frame); };
  window.__t = J; return J;
})();
