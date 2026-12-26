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
    if (!worker) boot(); if (!worker) return Promise.resolve(job.job === 'robot' ? World.runAll(job.src, job.level) : job.job === 'paint' ? Paint.runAll(job.src, job.level) : job.job === 'live' ? Paint.live(job.src) : Paint.tick(job.keys));
    return new Promise(res => { const id = ++jid, t = setTimeout(() => { if (jobs.has(id)) crash(); }, ms); jobs.set(id, r => { clearTimeout(t); res(r); }); worker.postMessage({ id, ...job }); });
  }

  // ---- the parts of the page ----
  const art = Art.make($('c')), face = $('face').getContext('2d');
  function drawFace(mood) { face.setTransform(1, 0, 0, 1, 0, 0); face.clearRect(0, 0, 88, 96); face.translate(44, 88); face.scale(112, 112); Art.bix(face, .25, { mood }); }
  function talk(text, tip, kind = '') { const t = $('talk'); t.className = 'talk ' + kind; const p = h('p'); Words.fill(p, text); const kids = [p]; if (tip) { const q = h('p', 'more'); Words.fill(q, tip); kids.push(q); } $('say').replaceChildren(...kids); drawFace(kind === 'bad' ? 'sad' : kind === 'good' ? 'happy' : ''); }
  let level = LEVELS[0], kind = 'blocks', hintNo = 0, fails = 0, cur = null, timer = 0, stopAt = -1;
  const editor = Editor.make({ tools: $('tools'), prog: $('prog'), changed }), code = CodeBox.make($('codebox'), { changed });
  const program = () => kind === 'blocks' ? Blocks.toJS(editor.list) : { src: code.get(), at: null };
  function changed() { stopPlay(); const src = program().src; save.prog[level.id] = kind === 'blocks' ? { b: editor.list } : { s: src }; keep(); info(src); }
  function info(src) {
    let n = 0; try { n = Lang.size(Lang.parse(src)); } catch (e) { n = -1; }
    $('par').textContent = n < 0 ? '' : `${n} ${kind === 'blocks' ? 'block' : 'command'}${n === 1 ? '' : 's'} · ⭐⭐⭐ up to ${level.par}`; $('undo').disabled = kind === 'blocks' && !editor.canUndo; $('run').classList.toggle('pulse', false);
  }

  // ---- playing back what the program did ----
  const world = k => World.make(level.maps[k], level.under);
  function show(k = 0) { stopPlay(); art.load(world(k), CHAPTERS[level.ch].theme); worlds(k); vars([]); }
  function worlds(k, done = 0) { const w = $('worlds'); w.replaceChildren(...(level.maps.length < 2 ? [] : level.maps.map((_, i) => { const b = h('button', (i === k ? 'on' : '') + (i < done ? ' ok' : ''), String(i + 1)); b.setAttribute('aria-label', `World ${i + 1}`); b.onclick = () => { show(i); }; return b; }))); }
  function vars(frames) { const el = $('vars'), old = new Map([...el.children].map(e => [e.dataset.n, e.dataset.v])); el.replaceChildren(...frames.flatMap(f => [...f.v].map(([n, v]) => { const e = h('span', old.has(n) && old.get(n) !== v ? 'new' : '', n + ' = ', h('b', '', v)); e.dataset.n = n; e.dataset.v = v; return e; }))); }
  function stopPlay() { clearTimeout(timer); if (!cur) return; cur = null; art.say(null); editor.freeze(false); code.freeze(false); editor.mark(null); code.mark(0); $('time').disabled = true; $('time').value = 0; buttons(); }
  function buttons() { const on = !!cur && cur.go; $('run').textContent = on ? '⏸ Pause' : cur ? '▶ Go on' : '▶ Run'; $('run').classList.toggle('gold', !on); }
  function line(l) { cur.line = l; if (cur.at) editor.mark(cur.at.get(l) || null); else code.mark(l); }
  function apply(e, ms) {      // one thing that happened
    const c = cur, top = c.frames[c.frames.length - 1];
    if (e[0] === 'l') { if (ms) line(e[1]); else c.line = e[1]; if (ms) art.say(null); }
    else if (e[0] === 'a') { if (!e[3]) c.W.act(e[1], e[2]); if (ms) { art.step(e[1], e[3], ms); if (e[1] === 'say') art.say(e[2]); sound(e); } }
    else if (e[0] === 'q') { if (ms) art.say(e[1] === 'read' ? 'Number ' + e[2] : `${Blocks.SENSE[e[1]] || 'this color'}? ${e[2] ? 'yes' : 'no'}`); }
    else if (e[0] === 'v') { const f = c.frames[Math.min(e[3], c.frames.length - 1)]; if (!(c.hide && /^[ijkmpq]$/.test(e[1]) && !c.shown.has(e[1]))) f.v.set(e[1], e[2]); if (ms) vars(c.frames); }
    else if (e[0] === 'in') { c.frames.push({ n: e[1], v: new Map(e[2]) }); if (ms) vars(c.frames); } else if (e[0] === 'out') { if (c.frames.length > 1) c.frames.pop(); if (ms) vars(c.frames); }
    void top;
  }
  const TONES = { move: [330, .05], turnLeft: [262, .05], turnRight: [294, .05], take: [880, .12], place: [196, .09], paint: [520, .08], say: [600, .07] };
  function sound(e) { if (e[3]) return GS.sfx('error'); const t = TONES[e[1]]; if (t) GS.tone(t[0], t[1], e[1] === 'take' ? 'square' : 'triangle', .05, 0, e[1] === 'take' ? 1320 : 0); }
  const wait = (e, n) => { const v = cur.speed * Math.min(6, 1 + cur.acts / 45); return e[0] === 'a' ? (e[1] === 'say' ? 800 : e[1].startsWith('turn') ? 330 : 420) / v : e[0] === 'q' ? 380 / v : e[0] === 'l' && !(n && n[0] === 'a') ? 190 / v : 0; };
  function tick() {
    const c = cur; if (!c) return; clearTimeout(timer);
    for (;;) {
      if (c.pos >= c.end) return over(); const e = c.ev[c.pos++]; const ms = Math.round(wait(e, c.ev[c.pos])); if (e[0] === 'a') c.acts++; apply(e, Math.max(1, ms)); $('time').value = c.stops.filter(s => s < c.pos).length;
      const next = c.ev[c.pos]; if (!c.go && (!next || next[0] === 'l' || c.pos >= c.end)) { if (ms) timer = setTimeout(() => { if (cur === c && c.pos >= c.end) over(); }, ms + 60); return; }
      if (ms) { timer = setTimeout(tick, ms); return; }
    }
  }
  function seek(n) { const c = cur; if (!c) return; clearTimeout(timer); c.go = false; buttons(); const to = n >= c.stops.length ? c.end : c.stops[n]; c.W = world(c.k); c.frames = [{ v: new Map() }]; c.line = 0; for (c.pos = 0; c.pos < to; c.pos++) apply(c.ev[c.pos], 0); art.mood(''); art.set(c.W); vars(c.frames); const nx = c.ev[c.pos]; line(nx && nx[0] === 'l' ? nx[1] : c.line); }
  function begin(k, go) { const c = cur, r = c.res.runs[k]; Object.assign(c, { k, ev: r.ev, pos: 0, acts: 0, W: world(k), frames: [{ v: new Map() }], go, end: r.err && r.err.kind === 'endless' ? Math.min(140, r.ev.length) : r.ev.length }); c.stops = r.ev.slice(0, c.end).map((e, i) => e[0] === 'l' ? i : -1).filter(i => i >= 0); art.load(c.W, CHAPTERS[level.ch].theme); worlds(k, k); vars([]); const t = $('time'); t.max = c.stops.length; t.value = 0; t.disabled = false; buttons(); }
  async function run(go = true) {
    if (cur) { cur.go = go; if (cur.pos >= cur.end && go) { stopPlay(); return run(); } buttons(); return tick(); }
    const p = program(); if (!p.src.trim()) return talk('The program is still empty.', kind === 'blocks' ? 'Tap a block to put it in.' : 'Write a command, for example `move();`');
    editor.wrong(null); code.wrong(0); $('overlay').classList.remove('show'); GS.sfx('click'); const at = $('stage').getBoundingClientRect(); if (at.top < 0 || at.bottom > innerHeight) $('talk').scrollIntoView({ block: 'start', behavior: GS.calm() ? 'auto' : 'smooth' });
    const lv = level, res = await ask({ job: 'robot', src: p.src, level: { maps: level.maps, under: level.under, says: level.says } }); if (lv !== level || cur) return;
    if (res.err) return oops(res.err, p);
    cur = { res, at: p.at, src: p.src, speed: save.speed, hide: kind === 'blocks', shown: new Set(Blocks.names(editor.list, 'repeat')) }; editor.freeze(true); code.freeze(true); task(); begin(0, go); GS.played('code'); timer = setTimeout(tick, 120);
  }
  function oops(err, p) { const e = Words.explain(err, p.src); talk((e.line && kind === 'js' ? `Line ${e.line}: ` : '') + e.text, e.tip, 'bad'); if (p.at) editor.wrong(p.at.get(e.line)); else code.wrong(e.line); GS.sfx('error'); fail(); }
  function fail() { fails++; if (fails >= 2 && hintNo < level.hints.length) $('hint').classList.add('pulse'); }
  function over() {
    const c = cur, r = c.res.runs[c.k]; if (c.done) return;
    if (r.err || r.miss) { c.done = true; c.go = false; art.mood('sad'); buttons(); if (r.err) return oops(r.err, c); const m = Words.missing(r.miss); talk((level.maps.length > 1 && c.k ? `World ${c.k + 1}: ` : '') + m.text, m.tip, 'bad'); GS.sfx('error'); return fail(); }
    if (c.k + 1 < c.res.runs.length) { const go = c.go; timer = setTimeout(() => { if (cur === c) { begin(c.k + 1, go); timer = setTimeout(tick, 200); } }, 450 / c.speed); return; }
    c.done = true; win(c);
  }
  function win(c) {
    const stars = World.starsFor(c.res.size, level.par), before = save.done[level.id] || 0, first = !before; save.done[level.id] = Math.max(before, stars); art.mood('happy'); worlds(c.k, level.maps.length);
    if (first) { const d = new Date().toDateString(); save.day = { d, n: (save.day.d === d ? save.day.n || 0 : 0) + 1 }; GS.result('code-day', save.day.n); GS.result('code-levels', Object.keys(save.done).length); } keep();
    talk('Done!', '', 'good'); GS.sfx('win'); if (first || stars > before) GS.confetti(); const next = LEVELS[level.no], card = $('card'), num = c.res.size;
    timer = setTimeout(() => {
      if (cur !== c) return; const st = h('p', 'stars'); for (let i = 0; i < 3; i++) st.append(h('span', i < stars ? 'got' : '', '⭐')); st.setAttribute('aria-label', `${stars} of 3 stars`); st.setAttribute('role', 'img');
      const a = h('button', 'btn gold', next ? 'Next level ▶' : 'To the workshop ▶'), b = h('button', 'btn', stars < 3 ? 'Make it shorter' : 'Look again'); a.onclick = () => next ? open(next) : view('shop'); b.onclick = () => { $('overlay').classList.remove('show'); stopPlay(); show(); task(); };
      const t = h('p', 'fact'); Words.fill(t, level.fact || (stars === 3 ? 'Shorter hardly works. Great!' : `Your program has ${num} commands. For three stars it needs ${level.par} or less.`)); card.replaceChildren(h('h2', '', first ? 'Level done!' : 'Done again!'), st, t, h('div', 'row', b, a)); $('overlay').classList.add('show'); a.focus({ preventScroll: true });
    }, GS.calm() ? 300 : 900);
  }

  // ---- levels ----
  function task() { talk(level.text, '', ''); $('talk').querySelector('div').prepend(h('b', '', `${level.no}. ${level.name}`)); }
  function open(l) {
    view('play'); stopPlay(); level = l; save.last = l.id; hintNo = 0; fails = 0; $('hint').classList.remove('pulse'); $('overlay').classList.remove('show'); keep();
    const p = obj(save.prog[l.id]); kind = l.js ? 'js' : save.kind; editor.allow(l.tools || [], l.sense); code.tools(l); let ls = []; try { ls = Array.isArray(p.b) ? clean(p.b) : Blocks.fromJS(typeof p.s === 'string' ? p.s : l.start || ''); } catch (e) { ls = null; }
    if (!ls && kind === 'blocks') kind = 'js'; editor.set(ls || []); code.set(typeof p.s === 'string' ? p.s : Array.isArray(p.b) ? Blocks.toJS(ls).src : l.start || ''); view2(); show(); task(); info(program().src); if (l.no === 1 && !save.done.a1) $('tools').classList.add('first');
  }
  /** Blocks that come from saved data: only what we know, everything else is left out. */
  function clean(ls, d = 0) { if (!Array.isArray(ls) || d > 12) return []; const T = 'call use repeat while each if def return let set add note raw'.split(' '), s = v => String(v ?? '').slice(0, 2000); return ls.slice(0, 400).filter(b => b && T.includes(b.t) && (b.t !== 'call' || Blocks.CALLS[b.name])).map(b => { const o = { t: b.t }; for (const k of ['name', 'n', 'v', 'c', 'e', 'p', 'k', 'text', 'code']) if (b[k] !== undefined) o[k] = s(b[k]); if (b.t === 'call' || b.t === 'use') o.args = (Array.isArray(b.args) ? b.args : []).slice(0, 8).map(s); if (['repeat', 'while', 'each', 'if', 'def'].includes(b.t)) o.body = clean(b.body, d + 1); if (b.t === 'if') { o.alt = b.alt ? clean(b.alt, d + 1) : null; if (b.chain) o.chain = true; } return o; }); }
  function view2() { const js = kind === 'js'; $('prog').hidden = $('tools').hidden = js; $('codebox').hidden = !js; $('kind').hidden = !!level.js; for (const b of $('kind').children) { b.classList.toggle('on', b.dataset.k === kind); b.setAttribute('aria-pressed', b.dataset.k === kind); } }
  function swap(k) {
    if (k === kind) return; stopPlay(); if (k === 'js') { code.set(Blocks.toJS(editor.list).src); kind = 'js'; } else { try { editor.set(Blocks.fromJS(code.get()), true); kind = 'blocks'; } catch (e) { if (!e.kind) throw e; const x = Words.explain(e, code.get()); code.wrong(x.line); return talk(`Line ${x.line}: ${x.text}`, `${x.tip} Then I can turn it into blocks.`, 'bad'); } }
    save.kind = kind; view2(); changed(); task();
  }
  function hint() { $('hint').classList.remove('pulse'); const hs = level.hints; if (hintNo < hs.length) { talk(hs[hintNo], hintNo + 1 < hs.length ? `Hint ${hintNo + 1} of ${hs.length}. Tap 💡 again for more.` : 'Tap 💡 once more to see an answer.', 'hint'); hintNo++; } else { const p = h('p', '', 'One way to do it: '), c = h('code', '', Blocks.toJS(Blocks.fromJS(level.sol)).src); talk('One way to do it. Try to build it yourself:', '', 'hint'); p.append(c); $('say').append(c); hintNo = 0; } }
  function map() {
    const done = Object.keys(save.done).filter(k => LEVELS.some(l => l.id === k)).length, stars = LEVELS.reduce((a, l) => a + (save.done[l.id] || 0), 0), next = LEVELS.find(l => !save.done[l.id]);
    $('map').replaceChildren(h('p', 'muted', done ? `${done} of ${LEVELS.length} levels done, ${stars} stars. You can jump to any level.` : 'Start at the top, or jump to where it gets interesting for you.'), ...CHAPTERS.map((c, i) => { const g = h('div', 'lvls'); for (const l of c.levels) { const s = save.done[l.id] || 0, b = h('button', 'lvl' + (s ? ' done' : '') + (l === next ? ' next' : ''), h('b', '', String(l.no)), h('small', '', s ? '⭐'.repeat(s) : '')); b.setAttribute('aria-label', `Level ${l.no}: ${l.name}${s ? `, ${s} stars` : ''}`); b.title = l.name; b.onclick = () => open(l); g.append(b); } const box = h('div', 'panel chap', h('h2', '', `${i + 1}. ${c.name}`), h('p', 'muted', c.line), g); box.style.setProperty('--t', Art.THEMES[c.theme].a); return box; }));
  }
  function view(v) { const p = v === 'play'; $('play').hidden = !p; $('map').hidden = v !== 'map'; $('next').hidden = v !== 'next'; document.body.classList.toggle('playing', p); if (!p) stopPlay(); if (v === 'map') map(); for (const b of $('views').children) b.classList.toggle('on', b.dataset.v === v); if (p) art.start(); else art.stop(); scrollTo(0, 0); }

  // ---- buttons and keys ----
  $('run').onclick = () => { if (cur && cur.go) { cur.go = false; clearTimeout(timer); buttons(); } else run(); }; $('step').onclick = () => { if (cur && cur.go) { cur.go = false; buttons(); clearTimeout(timer); } else run(false); };
  $('reset').onclick = () => { show(); task(); $('overlay').classList.remove('show'); GS.sfx('click'); }; $('time').oninput = () => seek(+$('time').value); $('hint').onclick = hint; $('undo').onclick = () => kind === 'blocks' ? editor.undo() : code.undo && code.undo(); $('clear').onclick = () => { if (kind === 'blocks') editor.clear(); else code.set(level.start || '', true); changed(); };
  const spd = () => { $('speed').textContent = (save.speed === .5 ? '½' : save.speed) + '×'; }; $('speed').onclick = () => { save.speed = SPEEDS[(SPEEDS.indexOf(save.speed) + 1) % 4]; if (cur) cur.speed = save.speed; keep(); spd(); }; spd();
  for (const b of $('kind').children) b.onclick = () => swap(b.dataset.k); for (const b of $('views').children) b.onclick = () => view(b.dataset.v);
  addEventListener('keydown', e => {
    if ($('play').hidden || document.querySelector('dialog[open]')) return; const typing = /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range', k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'enter') { e.preventDefault(); $('run').click(); return; } if (typing || e.altKey) return; if (e.ctrlKey || e.metaKey) { if (k === 'z' && kind === 'blocks') { e.preventDefault(); if (e.shiftKey) editor.redo(); else editor.undo(); } if (k === 'y' && kind === 'blocks') { e.preventDefault(); editor.redo(); } return; }
    if ((k === ' ' && !/BUTTON|A/.test(e.target.tagName)) || k === 'p') { e.preventDefault(); $('run').click(); } else if (k === 's') $('step').click(); else if (k === 'r') $('reset').click(); else if (/^[1-9]$/.test(k) && kind === 'blocks' && !cur) editor.add(+k - 1); else if (k === 'escape' && cur) $('reset').click();
  });
  GS.onAway(() => { if (cur && cur.go) { cur.go = false; clearTimeout(timer); buttons(); } });
  document.fonts.ready.then(() => { art.frame(0); drawFace(''); }); open(LEVELS.find(l => l.id === save.last));
  return { editor, code, art, open, view, run, LEVELS, save, get cur() { return cur; }, get level() { return level; }, ask };
})();
window.__t = App;
