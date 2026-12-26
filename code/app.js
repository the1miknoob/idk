'use strict';
// The page: levels, running and playing back, stars, saving. (See lang.js for how a program is read and world.js for the rules.)
const App = (() => {
  const $ = id => document.getElementById(id), { store } = GS, h = Editor.h, SPEEDS = [.5, 1, 2, 5], LEVELS = CHAPTERS.flatMap((c, i) => c.levels.map(l => Object.assign(l, { ch: i })));
  LEVELS.forEach((l, i) => { l.no = i + 1; });
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const save = (s => ({ done: Object.fromEntries(Object.entries(obj(s.done)).filter(([, v]) => v >= 1 && v <= 3)), prog: obj(s.prog), last: LEVELS.some(l => l.id === s.last) ? s.last : 'a1', kind: s.kind === 'js' ? 'js' : 'blocks', speed: SPEEDS.includes(s.speed) ? s.speed : 1, day: obj(s.day), hints: obj(s.hints) }))(obj(store.get('code', {})));
  const keep = () => store.set('code', save);

  // ---- programs run in a worker, away from the page ----
  let worker = null, jid = 0; const jobs = new Map();
  function boot() {
    try { worker = new Worker('run.js'); } catch (e) { worker = null; return; }
    worker.onmessage = ({ data: m }) => { const f = jobs.get(m.id); jobs.delete(m.id); if (f) f(m.r); };
    worker.onerror = e => { e.preventDefault(); crash(); };
  }
  function crash() { if (worker) worker.terminate(); worker = null; const all = [...jobs.values()]; jobs.clear(); for (const f of all) f({ err: { kind: 'endless', line: 0, data: { slow: true } }, runs: [] }); }
  function ask(job, ms = 3500) {
    if (!worker) boot(); const lv = LEVELS.find(l => l.id === job.level) || {}; if (!worker) return Promise.resolve(job.job === 'robot' ? World.runAll(job.src, lv) : job.job === 'paint' ? Paint.runAll(job.src, lv) : job.job === 'live' ? Paint.live(job.src) : Paint.tick(job.input));
    return new Promise(res => { const id = ++jid, t = setTimeout(() => { if (jobs.has(id)) crash(); }, ms); jobs.set(id, r => { clearTimeout(t); res(r); }); worker.postMessage({ id, ...job }); });
  }

  // ---- the parts of the page ----
  const art = Art.make($('c')), pic = Pic.make($('p')), face = $('face').getContext('2d');
  function drawFace(mood) { face.setTransform(1, 0, 0, 1, 0, 0); face.clearRect(0, 0, 88, 96); face.translate(44, 88); face.scale(112, 112); Art.bix(face, .25, { mood }); }
  function talk(text, tip, kind = '') { const t = $('talk'); t.className = 'talk ' + kind; const p = h('p'); Words.fill(p, text); const kids = [p]; if (tip) { const q = h('p', 'more'); Words.fill(q, tip); kids.push(q); } $('say').replaceChildren(...kids); drawFace(kind === 'bad' ? 'sad' : kind === 'good' ? 'happy' : ''); }
  let level = LEVELS[0], kind = 'blocks', hintNo = 0, fails = 0, cur = null, timer = 0, stopAt = -1;
  const thaw = () => { if (cur) { show(); $('overlay').classList.remove('show'); } };      // whoever wants to change the program while it runs just does it
  const editor = Editor.make({ tools: $('tools'), prog: $('prog'), changed, thaw }), code = CodeBox.make($('codebox'), { changed, thaw });
  const program = () => kind === 'blocks' ? Blocks.toJS(editor.list) : { src: code.get(), at: null };
  function changed() { if (cur) show(); const src = program().src; if (level.shop) { shop.saved(src); return info(src); } save.prog[level.id] = kind === 'blocks' ? { b: editor.list } : { s: src }; keep(); info(src); }
  function info(src) {
    let n = 0; try { n = Lang.size(Lang.parse(src)); } catch (e) { n = -1; }
    $('par').textContent = n < 0 ? '' : `${n} ${kind === 'blocks' ? 'block' : 'command'}${n === 1 ? '' : 's'}`; $('undo').disabled = kind === 'blocks' && !editor.canUndo; $('run').classList.toggle('pulse', level.no === 1 && !save.done.a1 && n >= 3); if (n > 0) $('tools').classList.remove('first');
  }

  // ---- playing back what the program did ----
  const world = k => World.make(level.maps[k], level.under);
  function show(k = 0) { stopPlay(); $('log').replaceChildren(); pads(''); if (level.pic || level.live) { pic.reset(); return vars([]); } art.load(world(k), CHAPTERS[level.ch].theme); worlds(k); vars([]); }
  function worlds(k, done = 0) { const w = $('worlds'); w.replaceChildren(...(level.maps.length < 2 ? [] : level.maps.map((_, i) => { const b = h('button', (i === k ? 'on' : '') + (i < done ? ' ok' : ''), String(i + 1)); b.setAttribute('aria-label', `World ${i + 1}`); b.onclick = () => { show(i); }; return b; }))); }
  function vars(frames) { const el = $('vars'), old = new Map([...el.children].map(e => [e.dataset.n, e.dataset.v])); el.replaceChildren(...frames.flatMap(f => [...f.v].map(([n, v]) => { const e = h('span', old.has(n) && old.get(n) !== v ? 'new' : '', n + ' = ', h('b', '', v)); e.dataset.n = n; e.dataset.v = v; return e; }))); }
  function stopPlay() { clearTimeout(timer); if (!cur) return; cur = null; art.say(null); editor.freeze(false); code.freeze(false); editor.mark(null); for (const b of $('prog').querySelectorAll('.badge')) b.remove(); code.mark(0); $('time').disabled = true; $('time').value = 0; buttons(); }
  function buttons() { const end = !!cur && !cur.live && cur.done && cur.pos >= cur.end, on = !!cur && cur.go && !end; $('stage').classList.toggle('running', on && !!cur.live); $('run').textContent = on ? '⏸ Pause' : cur && !end ? '▶ Go on' : '▶ Run'; $('run').classList.toggle('gold', !on); }
  function line(l) { cur.line = l; if (cur.at) editor.mark(cur.at.get(l) || null); else code.mark(l); }
  function apply(e, ms) {      // one thing that happened
    const c = cur, top = c.frames[c.frames.length - 1];
    if (e[0] === 'l') { if (ms) line(e[1]); else c.line = e[1]; if (ms) art.say(null); }
    else if (e[0] === 'a') { if (!e[3]) c.W.act(e[1], e[2]); if (ms) { art.step(e[1], e[3], ms); if (e[1] === 'say') art.say(e[2]); sound(e); } }
    else if (e[0] === 'q') { if (ms) art.say(e[1] === 'read' ? 'Number ' + e[2] : `${Blocks.SENSE[e[1]] || 'this color'}? ${e[2] ? 'yes' : 'no'}`); }
    else if (e[0] === 'd') paint(e[1], ms);
    else if (e[0] === 'v') { if (ms && c.hide && c.at) round(c, e); const f = c.frames[Math.min(e[3], c.frames.length - 1)]; if (!(c.hide && /^[ijkmpq]$/.test(e[1]) && !c.shown.has(e[1]))) f.v.set(e[1], e[2]); if (ms) vars(c.frames); }
    else if (e[0] === 'in') { c.frames.push({ n: e[1], v: new Map(e[2]) }); if (ms) vars(c.frames); } else if (e[0] === 'out') { if (c.frames.length > 1) c.frames.pop(); if (ms) vars(c.frames); }
    void top;
  }
  /** Shows on a repeat block which round it's in. */
  function round(c, e) { const b = c.at.get(e[4]); if (!b || b.t !== 'repeat' || !/^\d+$/.test(e[2]) || (b.v && b.v !== e[1])) return; const f = c.frames[c.frames.length - 1].v, g = c.frames[0].v, n = Number(b.n) || Number(f.get(b.n) ?? g.get(b.n)) || 0, i = +e[2]; editor.badge(b, n && i < n ? `${i + 1} of ${n}` : ''); }
  const TONES = { move: [330, .05], turnLeft: [262, .05], turnRight: [294, .05], take: [880, .12], place: [196, .09], paint: [520, .08], say: [600, .07] };
  function sound(e) { if (e[3]) return GS.sfx('error'); const t = TONES[e[1]]; if (t) GS.tone(t[0], t[1], e[1] === 'take' ? 'square' : 'triangle', .05, 0, e[1] === 'take' ? 1320 : 0); }
  const wait = (e, n) => { if (cur.per) return e[0] === 'd' && e[1][0] !== 't' || e[0] === 'l' ? cur.per / cur.speed : 0; const v = cur.speed * Math.min(6, 1 + cur.acts / 40) * (cur.k ? 2.2 : 1);      // it gets faster by and by, and the second and third world go faster still
     return e[0] === 'a' ? (e[1] === 'say' ? 800 : e[1].startsWith('turn') ? 330 : 420) / v : e[0] === 'q' ? 320 / v : e[0] === 'l' && !(n && (n[0] === 'a' || n[0] === 'q')) ? 190 / v : 0; };
  function tick() {
    const c = cur; if (!c) return; clearTimeout(timer);
    for (;;) {
      if (c.pos >= c.end) return over(); const e = c.ev[c.pos++]; const ms = wait(e, c.ev[c.pos]); if (e[0] === 'a') c.acts++; else if (e[0] === 'q') c.acts += .5; apply(e, Math.max(1, ms)); if (e[0] === 'l') $('time').value = ++c.passed;
      const next = c.ev[c.pos]; if (!c.go && (!next || next[0] === 'l' || c.pos >= c.end)) { if (ms) timer = setTimeout(() => { if (cur === c && c.pos >= c.end) over(); }, ms + 60); return; }
      c.owed += ms; if (c.owed >= 14 || (ms && c.per && c.owed >= 14)) { timer = setTimeout(tick, c.owed); c.owed = 0; if (c.per) pic.show(); return; }
    }
  }
  function seek(n) { const c = cur; if (!c) return; clearTimeout(timer); c.go = false; buttons(); const to = n >= c.stops.length ? c.end : c.stops[n]; c.passed = n; c.owed = 0; if (c.per) pic.reset(); else c.W = world(c.k); $('log').replaceChildren(); c.frames = [{ v: new Map() }]; c.line = 0; for (c.pos = 0; c.pos < to; c.pos++) apply(c.ev[c.pos], 0); if (c.per) pic.show(); else { art.mood(''); art.set(c.W); } vars(c.frames); const nx = c.ev[c.pos]; line(nx && nx[0] === 'l' ? nx[1] : c.line); }
  function begin(k, go) { const c = cur, r = c.res.runs[k]; const pc = !!level.pic; Object.assign(c, { k, ev: r.ev, pos: 0, acts: 0, passed: 0, owed: 0, per: pc ? Math.max(.4, Math.min(150, 5500 / Math.max(1, r.ev.filter(e => e[0] === 'l' || e[0] === 'd' && e[1][0] !== 't').length))) : 0, W: pc ? null : world(k), frames: [{ v: new Map() }], go, end: r.err && r.err.kind === 'endless' ? Math.min(140, r.ev.length) : r.ev.length }); c.stops = r.ev.slice(0, c.end).map((e, i) => e[0] === 'l' ? i : -1).filter(i => i >= 0); if (pc) { pic.reset(); $('log').replaceChildren(); } else { art.load(c.W, CHAPTERS[level.ch].theme); worlds(k, k); } vars([]); const t = $('time'); t.max = c.stops.length; t.value = 0; t.disabled = false; buttons(); }
  async function run(go = true) {
    if (cur) { cur.go = go; if (cur.pos >= cur.end && go) { stopPlay(); return run(); } buttons(); if (cur.live) return go ? requestAnimationFrame(t => beat(cur, t)) : beat(cur, 1e12, true); return tick(); }
    const p = program(); if (!p.src.trim()) return talk('The program is still empty.', kind === 'blocks' ? 'Tap a block to put it in.' : 'Write a command, for example `move();`');
    editor.wrong(null); code.wrong(0); $('overlay').classList.remove('show'); GS.sfx('click'); const at = $('stage').getBoundingClientRect(); if (at.top < 0 || at.bottom > innerHeight) $('talk').scrollIntoView({ block: 'start', behavior: GS.calm() ? 'auto' : 'smooth' });
    const lv = level; if (lv.shop && shop.mine()) GS.result('code-own', 1); if (isLive(p.src)) return liveRun(p); const res = await ask({ job: level.pic ? 'paint' : 'robot', src: p.src, level: level.id }); if (lv !== level || cur) return;
    if (res.err) return oops(res.err, p);
    cur = { res, at: p.at, src: p.src, speed: save.speed, hide: kind === 'blocks', shown: new Set(Blocks.names(editor.list, 'repeat')) }; editor.freeze(true); code.freeze(true); if (level.shop) shop.head(); else task(); begin(0, go); timer = setTimeout(tick, 120);
  }
  // ---- games: the worker plays one tick, the page draws it ----
  const held = new Set(), mouse = { x: 160, y: 100, down: false }, KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'space', Enter: 'enter' };
  const ORDER = ['space', 'down', 'up', 'right', 'left'];
  const isLive = src => (level.live || level.shop) && /\bfunction\s+tick\b|\b(?:let|const)\s+tick\b/.test(src);
  function paint(m, ms) { if (m[0] === 'p') { const l = $('log'); l.append(h('span', '', m[1])); while (l.children.length > 5) l.firstChild.remove(); } else if (m[0] === 'n') { if (ms) GS.tone(m[1], m[2], 'square', .05); } else if (m[0] === 'm') { if (ms && 'click place pop clear point hit lose win error level'.split(' ').includes(m[1])) GS.sfx(m[1]); } else pic.put(m); }
  function pads(src) { const want = [...new Set([...src.matchAll(/\bkey\(\s*['"](\w+)['"]/g)].map(m => m[1].toLowerCase()))].slice(0, 6), sign = { left: '←', right: '→', up: '↑', down: '↓', space: '●' }; held.clear(); $('stage').classList.toggle('haspads', want.length > 0); $('pads').replaceChildren(...want.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).reverse().map(k => { const b = h('button', '', sign[k] || k.toUpperCase()); b.setAttribute('aria-label', k); b.onpointerdown = e => { e.preventDefault(); held.add(k); try { b.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => held.delete(k); b.oncontextmenu = e => e.preventDefault(); return b; })); }
  async function liveRun(p) {
    const lv = level, check = lv.live ? await ask({ job: 'paint', src: p.src, level: lv.id }) : null; if (check && check.err) return oops(check.err, p); if (lv !== level || cur) return;
    const res = await ask({ job: 'live', src: p.src }); if (lv !== level || cur) return; const c = cur = { live: true, go: true, at: p.at, src: p.src, k: 0, res: { size: res.size || 0, runs: [] }, n: 0, busy: false, last: 0, pos: 0, end: 1, speed: 1 };
    pic.reset(); $('log').replaceChildren(); pads(p.src); editor.freeze(true); code.freeze(true); buttons(); if (document.activeElement && document.activeElement.tagName === 'TEXTAREA') document.activeElement.blur(); (res.cmds || []).forEach(m => paint(m, 1)); pic.show(); vars([{ v: new Map(res.vars || []) }]);
    if (res.err) { stopPlay(); return oops(res.err, p); } if (lv.shop) shop.head(); else { const q = check.runs[0]; if (q && q.err) { stopPlay(); return oops(q.err, p); } if (check.ok) win(Object.assign(c, { res: check })); else { const m = Words.missing(q.miss); talk(m.text, m.tip, 'bad'); fail(); } } requestAnimationFrame(t => beat(c, t));
  }
  function beat(c, t, one) {
    if (cur !== c || !c.go && !one) return; if (!one) requestAnimationFrame(u => beat(c, u)); if (c.busy || !one && t - c.last < 14.5 || document.hidden) return; if (!one) c.last = t; c.busy = true;
    ask({ job: 'tick', input: { keys: [...held], mouse: { ...mouse }, vars: one || c.n++ % 8 === 0 } }).then(r => { c.busy = false; if (cur !== c) return; for (const m of r.cmds || []) if (m[0] !== 't') paint(m, 1); pic.bix(r.pen || null); pic.show(); if (r.vars) vars([{ v: new Map(r.vars) }]); if (r.err) { stopPlay(); return oops(r.err, c); } if (r.over) { c.go = false; c.end = 0; buttons(); } });
  }
  for (const [ev, on] of [['keydown', 1], ['keyup', 0]]) addEventListener(ev, e => { if (!cur || !cur.live || !cur.go || /INPUT|TEXTAREA/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const k = KEYS[e.key] || e.key.toLowerCase(); if (k === 'escape') return; if (on) held.add(k); else held.delete(k); if (KEYS[e.key]) { e.preventDefault(); e.stopImmediatePropagation(); } else if (on && k.length === 1) e.stopImmediatePropagation(); }, true);
  { const p = $('p'), mv = e => { const w = pic.where(e); mouse.x = w.x; mouse.y = w.y; }; p.addEventListener('pointermove', mv); p.addEventListener('pointerdown', e => { mv(e); mouse.down = true; try { p.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } }); for (const z of ['pointerup', 'pointercancel']) p.addEventListener(z, () => { mouse.down = false; }); addEventListener('blur', () => held.clear()); }
  function oops(err, p) { const e = Words.explain(err, p.src); talk((e.line && kind === 'js' ? `Line ${e.line}: ` : '') + e.text, e.tip, 'bad'); if (p.at) editor.wrong(p.at.get(e.line)); else code.wrong(e.line); GS.sfx('error'); fail(); }
  function fail() { fails++; if (fails >= 2 && hintNo < level.hints.length) $('hint').classList.add('pulse'); }
  function over() {
    const c = cur, r = c.res.runs[c.k]; if (c.done) return; editor.freeze(false); code.freeze(false);
    if (r.err || r.miss) { c.done = true; c.go = false; if (!c.per) art.mood('sad'); buttons(); if (r.err) return oops(r.err, c); const m = Words.missing(r.miss); talk((level.maps.length > 1 && c.k ? `World ${c.k + 1}: ` : '') + m.text, m.tip, 'bad'); GS.sfx('error'); return fail(); }
    if (c.k + 1 < c.res.runs.length) { const go = c.go; timer = setTimeout(() => { if (cur === c) { begin(c.k + 1, go); timer = setTimeout(tick, 200); } }, 450 / c.speed); return; }
    c.done = true; if (c.per) { pic.bix(null); pic.show(); } if (level.shop) { c.go = false; return buttons(); } buttons(); win(c);
  }
  function win(c) {
    const stars = World.starsFor(c.res.size, level.par), before = save.done[level.id] || 0, first = !before; save.done[level.id] = Math.max(before, stars); if (!c.per && !c.live) { art.mood('happy'); worlds(c.k, level.maps.length); }
    { const d = new Date().toDateString(), ids = save.day.d === d && Array.isArray(save.day.ids) ? save.day.ids : []; if (!ids.includes(level.id)) ids.push(level.id); save.day = { d, ids }; GS.result('code-day', ids.length); } keep();
    GS.sfx('win'); if (c.live) { talk('That works! Play as long as you like.', level.fact || '', 'good'); if (first || stars > before) GS.confetti(); const nx = LEVELS[level.no], g = h('button', 'btn gold', nx ? 'Next level ▶' : 'Make it your own ▶'); g.onclick = () => { if (nx) open(nx); else { const s = program().src; shop.fresh('My first game', s); } }; $('say').append(g); return; } talk('Done!', '', 'good'); if (first || stars > before) GS.confetti(); const next = LEVELS[level.no], card = $('card'), num = c.res.size;
    timer = setTimeout(() => {
      if (cur !== c) return; const st = h('p', 'stars'); for (let i = 0; i < 3; i++) st.append(h('span', i < stars ? 'got' : '', '⭐')); st.setAttribute('aria-label', `${stars} of 3 stars`); st.setAttribute('role', 'img');
      const a = h('button', 'btn gold', next ? 'Next level ▶' : 'To the workshop ▶'), b = h('button', 'btn', stars < 3 ? 'Make it shorter' : 'Look again'); a.onclick = () => next ? open(next) : view('shop'); b.onclick = () => { $('overlay').classList.remove('show'); stopPlay(); show(); task(); };
      const t = h('p', 'fact'); Words.fill(t, level.fact || (stars === 3 ? 'Shorter hardly works. Great!' : `Your program has ${num} commands. For three stars it needs ${level.par} or less.`)); card.replaceChildren(h('h2', '', first ? 'Level done!' : 'Done again!'), st, t, h('div', 'row', b, a)); $('overlay').classList.add('show'); a.focus({ preventScroll: true });
    }, GS.calm() ? 300 : 900);
  }

  // ---- levels ----
  function task() { talk(level.text, '', ''); $('talk').querySelector('div').prepend(h('b', '', `${level.no}. ${level.name}`, h('span', 'goalpar', `⭐⭐⭐ up to ${level.par} ${kind === 'blocks' ? 'block' : 'command'}${level.par === 1 ? '' : 's'}`))); }
  function enter(l) { stopPlay(); level = l; const p = !!(l.pic || l.live); $('c').hidden = p; $('p').hidden = !p; $('stage').classList.toggle('pic', p); $('play').classList.toggle('shop', !!l.shop); $('goal').hidden = !(l.pic && l.sol); if (l.pic && l.sol) Pic.still($('goalc'), Paint.draw(Lang.parse(l.sol)).cmds); $('goal').classList.remove('big'); $('hint').hidden = !!l.shop; $('tools').classList.remove('first'); $('step').hidden = $('time').hidden = false; $('worlds').replaceChildren(); $('overlay').classList.remove('show'); code.tools(p ? [...Paint.NAMES, 'Math'] : ['move', 'turnLeft', 'turnRight', 'take', 'place', 'paint', 'say', 'wallAhead', 'waterAhead', 'gemHere', 'atFlag', 'onColor', 'read', 'Math'], l.shop ? ['circle', 'rect', 'text', 'sprite', 'for', 'if', 'function', 'tick', 'key', 'random', 'forward', 'right', 'pen'] : [...(l.tools || []), ...(l.js ? [] : l.sense || []).map(s => s.includes('(') ? s : s + '()')]); }
  function openShop(l, src) { view('play'); enter(l); kind = save.kind; editor.allow(l.tools, l.sense); let ls = []; try { ls = Blocks.fromJS(src); } catch (e) { kind = 'js'; } editor.set(ls); code.set(src); view2(); show(); info(src); viewOn('shop'); keep(); }
  function open(l) {
    view('play'); enter(l); save.last = l.id; hintNo = 0; fails = 0; $('hint').classList.remove('pulse'); $('overlay').classList.remove('show'); keep();
    const p = obj(save.prog[l.id]); kind = l.js ? 'js' : save.kind; editor.allow(l.tools || [], l.sense); let ls = []; try { ls = Array.isArray(p.b) ? clean(p.b) : Blocks.fromJS(typeof p.s === 'string' ? p.s : l.start || ''); } catch (e) { ls = null; }
    if (!ls && kind === 'blocks') kind = 'js'; editor.set(ls || []); code.set(typeof p.s === 'string' ? p.s : Array.isArray(p.b) ? Blocks.toJS(ls).src : l.start || ''); view2(); show(); task(); info(program().src); if (l.no === 1 && !save.done.a1) $('tools').classList.add('first');
  }
  /** Blocks that come from saved data: only what we know, everything else is left out. */
  function clean(ls, d = 0) { if (!Array.isArray(ls) || d > 12) return []; const T = 'call use repeat while each if def return let set add note raw'.split(' '), s = v => String(v ?? '').slice(0, 2000); return ls.slice(0, 400).filter(b => b && T.includes(b.t) && (b.t !== 'call' || Blocks.CALLS[b.name])).map(b => { const o = { t: b.t }; for (const k of ['name', 'n', 'v', 'c', 'e', 'p', 'k', 'text', 'code']) if (b[k] !== undefined) o[k] = s(b[k]); if (b.t === 'call' || b.t === 'use') o.args = (Array.isArray(b.args) ? b.args : []).slice(0, 8).map(s); if (['repeat', 'while', 'each', 'if', 'def'].includes(b.t)) o.body = clean(b.body, d + 1); if (b.t === 'if') { o.alt = b.alt ? clean(b.alt, d + 1) : null; if (b.chain) o.chain = true; } return o; }); }
  function view2() { const js = kind === 'js'; $('prog').hidden = $('tools').hidden = js; $('codebox').hidden = !js; $('kind').hidden = !!level.js; for (const b of $('kind').children) { b.classList.toggle('on', b.dataset.k === kind); b.setAttribute('aria-pressed', b.dataset.k === kind); } }
  function swap(k) {
    if (k === kind) return; stopPlay(); if (k === 'js') { code.set(Blocks.toJS(editor.list).src); kind = 'js'; } else { try { editor.set(Blocks.fromJS(code.get()), true); kind = 'blocks'; } catch (e) { if (!e.kind) throw e; const x = Words.explain(e, code.get()); code.wrong(x.line); return talk(`Line ${x.line}: ${x.text}`, `${x.tip} Then I can turn it into blocks.`, 'bad'); } }
    save.kind = kind; view2(); stopPlay(); if (level.shop) { keep(); shop.head(); info(program().src); } else { changed(); task(); }
  }
  /** Puts the spaces where people put them (the answers in levels.js are written without). */
  function tidy(src) {
    return src.split('\n').map(l => { let out = /^ */.exec(l)[0], b = null, un = false; const ts = Lang.tokens(l); for (const t of ts) { if (t.k === 'end') break; const x = l.slice(t.s, t.e), sign = t.k === 'sign', after = b && (b.k !== 'sign' || ')]}'.includes(b.v)); const tight = !b || un || sign && [';', ',', ')', ']', '.', '++', '--'].includes(x) || b.k === 'sign' && ['(', '[', '.', '!'].includes(b.v) || (x === '(' || x === '[') && after && b.k !== 'word'; out += (tight ? '' : ' ') + x; un = sign && x === '-' && !(b && (b.k !== 'sign' || ')]'.includes(b.v))); b = t; } return out; }).join('\n');
  }
  function hint() { $('hint').classList.remove('pulse'); const hs = level.hints; if (hintNo < hs.length) { talk(hs[hintNo], hintNo + 1 < hs.length ? `Hint ${hintNo + 1} of ${hs.length}. Tap 💡 again for more.` : 'Tap 💡 once more to see an answer.', 'hint'); hintNo++; } else { const p = h('p', '', 'One way to do it: '), c = h('code', '', tidy(Blocks.toJS(Blocks.fromJS(level.sol)).src)); talk('One way to do it. Try to build it yourself:', '', 'hint'); p.append(c); $('say').append(c); hintNo = 0; } }
  function map() {
    const done = Object.keys(save.done).filter(k => LEVELS.some(l => l.id === k)).length, stars = LEVELS.reduce((a, l) => a + (save.done[l.id] || 0), 0), next = LEVELS.find(l => !save.done[l.id]);
    const go = h('button', 'btn gold', next ? `▶ ${done ? 'Go on' : 'Start'}: ${next.no}. ${next.name}` : '▶ To the workshop'); go.onclick = () => next ? open(next) : view('shop');
    $('map').replaceChildren(h('div', 'top', go, h('p', 'muted', done ? `${done} of ${LEVELS.length} levels done, ${stars} stars. You can jump to any level.` : 'Start at the top, or jump to where it gets interesting for you.')), ...CHAPTERS.map((c, i) => { const g = h('div', 'lvls'); for (const l of c.levels) { const s = save.done[l.id] || 0, b = h('button', 'lvl' + (s ? ' done' : '') + (l === next ? ' next' : ''), h('b', '', String(l.no)), h('small', '', s ? '⭐'.repeat(s) : '')); b.setAttribute('aria-label', `Level ${l.no}: ${l.name}${s ? `, ${s} stars` : ''}`); b.title = l.name; b.onclick = () => open(l); g.append(b); } const box = h('div', 'panel chap', h('h2', '', `${i + 1}. ${c.name}`), h('p', 'muted', c.line), g); box.style.setProperty('--t', Art.THEMES[c.theme].a); return box; }));
  }
  const viewOn = v => { for (const b of $('views').children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); } };
  function view(v) { if (v === 'shop') return shop.enter(); const p = v === 'play'; $('play').hidden = !p; $('map').hidden = v !== 'map'; $('next').hidden = v !== 'next'; document.body.classList.toggle('playing', p); if (!p) stopPlay(); if (v === 'map') map(); if (v === 'next') next(); viewOn(v); if (p) art.start(); else art.stop(); scrollTo(0, 0); }

  // ---- buttons and keys ----
  $('run').onclick = () => { if (cur && cur.go) { cur.go = false; clearTimeout(timer); buttons(); } else run(); }; $('step').onclick = () => { if (cur && cur.go) { cur.go = false; buttons(); clearTimeout(timer); } else run(false); };
  $('reset').onclick = () => { show(); if (level.shop) shop.head(); else task(); $('overlay').classList.remove('show'); GS.sfx('click'); }; $('time').oninput = () => seek(+$('time').value); $('hint').onclick = hint; $('undo').onclick = () => kind === 'blocks' ? editor.undo() : code.undo && code.undo(); $('clear').onclick = () => { if (kind === 'js') code.set(level.start || '', true); else if (level.start) editor.set(Blocks.fromJS(level.start), true); else editor.clear(); changed(); };
  const spd = () => { $('speed').textContent = (save.speed === .5 ? '½' : save.speed) + '×'; }; $('speed').onclick = () => { save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % 4]; if (cur) cur.speed = save.speed; keep(); spd(); }; spd();
  for (const b of $('kind').children) b.onclick = () => swap(b.dataset.k); for (const b of $('views').children) b.onclick = () => view(b.dataset.v);
  addEventListener('keydown', e => {
    if ($('play').hidden || document.querySelector('dialog[open]')) return; const typing = /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range', k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'enter') { e.preventDefault(); $('run').click(); return; } if (typing || e.altKey) return; if (e.ctrlKey || e.metaKey) { if (k === 'z' && kind === 'blocks') { e.preventDefault(); if (e.shiftKey) editor.redo(); else editor.undo(); } if (k === 'y' && kind === 'blocks') { e.preventDefault(); editor.redo(); } return; }
    if ((k === ' ' && !/BUTTON|A/.test(e.target.tagName)) || k === 'p') { e.preventDefault(); $('run').click(); } else if (k === 's') $('step').click(); else if (k === 'r') $('reset').click(); else if (/^[1-9]$/.test(k) && kind === 'blocks' && !cur) editor.add(+k - 1); else if (k === 'escape' && cur) $('reset').click();
  });
  GS.onAway(() => { if (cur && cur.go) { cur.go = false; clearTimeout(timer); buttons(); } });
  $('goal').onclick = () => { $('goal').classList.toggle('big'); };
  // ✏️ EDIT: good free places to go on learning
  const PLACES = [['Make websites and games', [['MDN: Learn web development', 'https://developer.mozilla.org/en-US/docs/Learn_web_development', 'The best place to look things up, made by the people behind Firefox.'], ['freeCodeCamp', 'https://www.freecodecamp.org/', 'Long free courses with small exercises, all in the browser.'], ['The Odin Project', 'https://www.theodinproject.com/', 'From zero to your own websites, with real tools.'], ['javascript.info', 'https://javascript.info/', 'All of JavaScript, explained step by step.']]], ['Draw and play', [['p5.js', 'https://p5js.org/', 'Pictures, music and games with code. Very close to the workshop here.'], ['Scratch', 'https://scratch.mit.edu/', 'Big projects with blocks, and millions to look at.'], ['Khan Academy: Computing', 'https://www.khanacademy.org/computing', 'Short videos and exercises about drawing with code.']]], ['Dig deeper', [['CS50', 'https://cs50.harvard.edu/x/', 'The famous first course of Harvard University, free for everybody.'], ['Exercism', 'https://exercism.org/tracks/javascript', 'Small puzzles, and people who look at your answer.']]]];
  function next() {
    const n = LEVELS.filter(l => save.done[l.id]).length, a = (t, u, d) => { const l = h('a', 'item', h('b', '', t), h('small', '', d)); l.href = u; l.target = '_blank'; l.rel = 'noopener noreferrer'; return l; };
    $('next').replaceChildren(h('div', 'panel', h('h2', '', n >= LEVELS.length ? 'You’ve done every level!' : 'After Bix'), h('p', '', 'Everything you’ve typed here is real JavaScript, the language of every website. These places are free, and they go much further.')), ...PLACES.map(([t, ls]) => h('div', 'panel', h('h2', '', t), h('div', 'list grid', ...ls.map(x => a(...x))))),
      h('div', 'panel', h('h2', '', 'How people really learn it'), h('ul', '', ...['Build small things that you want to have yourself. A quiz about your class beats ten courses.', 'Take programs apart: change one number, run it, look what happened.', 'Being stuck is normal, even after twenty years. Read the message, go step by step, take a break.', 'Twenty minutes a day are better than one long Sunday.', 'Press F12 (or right click, Inspect) on any website. You can see how it’s made, this one too.'].map(t => h('li', '', t)))));
  }
  document.fonts.ready.then(() => { art.frame(0); drawFace(''); }); const api = { editor, code, save, keep, openShop, source: () => program().src }, shop = Shop(api); shop.fresh = (n, s) => { shop.make(n, s); }; if (!shop.link()) open(LEVELS.find(l => l.id === save.last));
  return { art, editor, code, art, open, view, run, LEVELS, save, get cur() { return cur; }, get level() { return level; }, ask, shop, held };
})();
window.__t = App;
