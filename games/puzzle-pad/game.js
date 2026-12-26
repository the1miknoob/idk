'use strict';
// The page: the book with every kind of puzzle, playing one, hints, saving, the daily puzzles.
const PAGE = (() => {
  const $ = id => document.getElementById(id), { store, sfx, say, toast } = GS, { range } = PP;
  const KINDS = ['sudoku', 'picture', 'mines', 'lamps', 'binary', 'bridges', 'cages', 'pipes', 'pour', 'slide'].filter(k => VIEWS[k]);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const time = s => { s = Math.max(0, Math.floor(s)); const h = s / 3600 | 0, m = (s / 60 | 0) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};

  // ---- what's saved ---- (anything broken is left out, the rest stays)
  const saved = obj(store.get('puzzle-pad', {}));
  const D = { seen: obj(saved.seen), level: obj(saved.level), stats: obj(saved.stats), days: obj(saved.days), album: obj(saved.album), day: obj(saved.day) };
  const opts = { same: true, clean: true, show: false, clock: true, cross: true, ...obj(saved.opts) };
  const keep = () => store.set('puzzle-pad', { ...D, opts });
  const slots = { free: obj(store.get('puzzle-pad-now', {})), day: obj(store.get('puzzle-pad-day', {})) };
  const slotKey = m => m === 'day' ? 'puzzle-pad-day' : 'puzzle-pad-now';

  // ---- days ----
  const two = n => String(n).padStart(2, '0'), dayOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const today = () => dayOf(new Date()), shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n)); };
  const weekday = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
  // ✏️ EDIT: how hard the daily puzzles are, from Sunday to Saturday (1 = easy, 5 = master)
  const DAY_LEVEL = [3, 1, 1, 2, 1, 2, 2];
  const daySeed = (k, day) => PP.hash('puzzle-pad ' + k + ' ' + day), dayLevel = (day, k) => DAY_LEVEL[weekday(day)] + (k && VIEWS[k].dayUp || 0);
  const didDay = (k, day = today()) => { const t = obj(D.days[day])[k]; return typeof t === 'number' ? t : null; };
  // days in a row with at least one daily puzzle. One day off never breaks it
  function streak() {
    let n = 0, off = 0; const any = d => Object.values(obj(D.days[d])).some(t => typeof t === 'number');
    for (let i = 0; off < 2 && i < 4000; i++) if (any(shift(today(), -i))) { n++; off = 0; } else if (i) off++;
    return n;
  }

  // ---- making puzzles in the background ----
  let worker = null, jobs = {}, jobId = 0; const ready = {};
  try { worker = new Worker('maker.js'); worker.onmessage = e => { const j = jobs[e.data.id]; delete jobs[e.data.id]; if (j) e.data.P ? j.ok(e.data.P) : j.fail(e.data.error); }; worker.onerror = () => { worker = null; Object.values(jobs).forEach(j => j.local()); jobs = {}; }; } catch (_) { worker = null; }
  const make = (k, l, s) => new Promise((ok, fail) => {
    const local = () => setTimeout(() => { try { ok(PP.make(k, l, s)); } catch (e) { fail(e); } }, 30);
    if (!worker) return local(); const id = ++jobId; jobs[id] = { ok, fail, local }; worker.postMessage({ id, k, l, s });
  });
  const newSeed = (k, l) => VIEWS[k].seed ? VIEWS[k].seed(l) : 1 + Math.floor(Math.random() * 2e9);
  const ahead = (k, l) => { const key = k + l; if (!ready[key]) { const s = newSeed(k, l); ready[key] = make(k, l, s).catch(() => { delete ready[key]; return null; }); } };   // the next one is made while you play this one

  // ---- playing ----
  let G = null, V = null, last = 0, wantOpen = 0;
  const kindOf = () => PP.kinds[G.P.k], levelName = (k, l) => l ? VIEWS[k].levels[l - 1] : 'First steps';
  async function open(k, o = {}) {   // o: level, mode ('free', 'day', 'learn', 'link'), day, seed, beat, from (a saved game)
    const mode = o.mode || 'free', l = mode === 'learn' ? 0 : o.level || D.level[k] || 1, me = ++wantOpen;
    if (G) stop(); close(); V = VIEWS[k]; $('book').hidden = $('title').hidden = true; $('play').hidden = false; document.body.classList.add('playing'); scrollTo(0, 0);
    if (!history.state || !history.state.pp) history.pushState({ pp: 1 }, '', '#' + k);
    $('p-name').textContent = V.name; $('p-level').textContent = mode === 'day' ? 'Loading…' : levelName(k, l); $('fin').hidden = $('tip').hidden = true; $('overlay').classList.remove('show'); $('tools').textContent = $('pad').textContent = '';
    let P = o.from && o.from.P; const slow = setTimeout(() => { $('wait').hidden = false; $('board').textContent = ''; }, P ? 9e9 : 120);
    try {
      if (!P && mode === 'free' && !o.seed && ready[k + l]) { P = await ready[k + l]; delete ready[k + l]; }
      if (!P) P = await make(k, l, mode === 'learn' ? V.tiny || 1 : mode === 'day' ? daySeed(k, o.day) : o.seed || newSeed(k, l));
    } catch (e) { clearTimeout(slow); if (me === wantOpen) { toast('That puzzle could not be made. Try another one.'); leave(); } return; }
    clearTimeout(slow); if (me !== wantOpen) return; $('wait').hidden = true;
    const S = PP.fresh(P), f = o.from; if (f) ['v', 'n', 'x'].forEach(a => { if (Array.isArray(f[a]) && f[a].length === S[a].length) S[a] = f[a].slice(); });
    G = { k, l: P.l, P, S, mode, day: o.day, beat: o.beat || (f && f.beat) || 0, t: f && f.t || 0, hints: f && f.hints || 0, slips: f && f.slips || 0, undo: f && Array.isArray(f.undo) ? f.undo : [], redo: [], sel: -1, held: 0, notes: false, hint: null, bad: null, done: false };
    if (V.begin) V.begin(G);
    if (mode === 'trick') for (let st; (st = PP.step(P, S)) && st.t !== o.trick;) PP.put(S, st);   // straight to the spot where the trick is the next thing to find
    $('p-level').textContent = mode === 'trick' ? 'Trick: ' + o.trick : mode === 'day' ? (o.day === today() ? 'Today' : nice(o.day)) + ' · ' + levelName(k, P.l) : levelName(k, P.l); $('board').setAttribute('aria-label', V.name + '. Move with the arrow keys. ' + (V.keysHelp || '')); $('b-pause').hidden = mode === 'learn';
    side(); B.open(V, G); fit(); side(); last = performance.now();   // (twice: only now it's clear if a zoom button is needed)
    tick(); GS.played('puzzlepad');
    if (mode === 'learn') { tip({ title: 'How it works', text: V.lesson, keys: [['coach', 'Let’s try', 1], ['skip', 'I know this one']] }); if (B.keys) $('tip').querySelector('.primary').focus(); return; }
    if (mode === 'trick') { G.trick = o.trick; tip({ title: o.trick, text: 'This trick is hiding somewhere on the board. Can you find it? When you’ve had enough of looking, let me show you.', keys: [['showtrick', 'Show me', 1], ['moretrick', 'Another one']] }); } else {
      B.wave(range(B.geo.X.length * B.geo.Y.length), 0, 22); store.set('puzzle-pad-last', k); if (mode === 'free') { D.level[k] = P.l; keep(); setTimeout(() => ahead(k, P.l), 1500); }
      if (G.beat) toast(`Your friend needed ${time(G.beat)}. Can you beat that?`);
    }
    if (B.keys) $('board').focus({ preventScroll: true });
    if (B.cell < 20 && !told.zoom) { told.zoom = 1; toast('Small cells? Tap Zoom, or use two fingers.'); }
  }
  const told = {};
  const nice = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' }); };

  function side() {   // the keys under (or beside) the board
    const t = (a, icon, name, on, off) => `<button class="tool${on ? ' on' : ''}" data-a="${a}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}${off ? ' disabled' : ''}>${icon}<small>${name}</small></button>`;
    const learn = G.mode === 'learn'; $('tools').hidden = learn || G.done; $('pad').hidden = G.done;
    $('tools').innerHTML = learn ? '' : t('undo', '↶', 'Undo', undefined, !G.undo.length) + (V.noRedo ? '' : t('redo', '<span class="flip">↶</span>', 'Redo', undefined, !G.redo.length)) + (V.notes ? t('notes', '✏', 'Notes', G.notes) : '') + (V.tools ? V.tools(G, t) : '') + (V.noCheck ? '' : t('check', '✓', 'Check')) + (B.canZoom ? t('zoom', '🔎', 'Zoom', B.zoom > 1.02) : '') + t('hint', '💡', 'Hint');
    $('pad').innerHTML = V.pad ? V.pad(G) : '';
  }
  function fit() {
    if (!G) return; const play = $('play'), wide = getComputedStyle(play).gridTemplateColumns.split(' ').length > 1, y = play.getBoundingClientRect().top + scrollY, w = play.clientWidth;
    const sideH = $('fin').hidden ? $('side').offsetHeight : Math.max($('side').offsetHeight, 170);
    if (wide) B.fit(w - 366, innerHeight - y - 14); else B.fit(w, Math.max(innerHeight - y - $('phead').offsetHeight - sideH - 32, Math.min(w * .7, 300)));
  }
  addEventListener('resize', () => { fit(); if (G) side(); });
  const redraw = () => { if (!G) return; B.draw(); side(); };

  // every change goes through here: list of [cell, new value or null, new notes or null]
  function change(list, sound, at = -1) {
    if (!G || G.done || G.frozen) return false; const S = G.S, step = [];
    for (const [i, v, n] of list) { const a = S.v[i], b = S.n[i], nv = v == null ? a : v, nn = n == null ? b : n; if (a !== nv || b !== nn) { S.v[i] = nv; S.n[i] = nn; step.push([i, a, b, nv, nn]); } }
    if (!step.length) return false;
    if (G.join && G.undo.length) G.undo[G.undo.length - 1].push(...step); else { G.undo.push(step); if (G.undo.length > 400) G.undo.shift(); }
    G.redo = []; after(step.map(s => s[0]), sound, at); return true;
  }
  function after(cells, sound, at) {
    const kind = kindOf(), wrong = kind.wrong(G.P, G.S), learn = G.mode === 'learn', fresh = wrong.filter(i => cells.includes(i));
    if (sound !== 'undo' && fresh.length && !V.cycle) G.slips++;
    G.hint = null; if (!learn) closeTip(); clearTimeout(G.late); if (V.cycle && (opts.show || learn) && fresh.length) G.late = setTimeout(late, 1100, G);   // (one more tap may still make it right)
    G.bad = (opts.show || learn) && !(V.cycle && fresh.length) ? wrong : (G.bad || []).filter(i => wrong.includes(i) && !cells.includes(i)); if (!G.bad.length) G.bad = null;
    if (sound === 'place') { GS.tone(392 + 40 * (G.undo.length % 5), .07, 'triangle', .08); GS.buzz(6); } else if (sound === 'off' || sound === 'undo') GS.tone(260, .06, 'triangle', .06); else if (sound === 'note') GS.tone(700, .03, 'triangle', .04); else if (sound === 'turn') GS.tone(300 + 30 * (G.undo.length % 4), .05, 'square', .035); else if (sound) sfx(sound);
    if (kind.done(G.P, G.S)) { redraw(); finish(at >= 0 ? at : cells[0]); return; }
    const waves = at >= 0 && V.waves ? V.waves(at, G) : []; redraw();
    if (waves.length) { waves.forEach(w => B.wave(w, at)); GS.tone(660, .1, 'triangle', .07, .05); GS.tone(880, .14, 'triangle', .07, .13); }
    if (learn) { if (fresh.length) { if (V.cycle) return; notThere(); } else coach(); return; }
    if (wrong.length && V.full && V.full(G)) toast('Everything is filled in, but something isn’t right yet. Check shows you where.');
    save();
  }
  function late(me) { if (G !== me || G.done) return; const wrong = kindOf().wrong(G.P, G.S); if (!wrong.length) return; G.bad = wrong; redraw(); if (G.mode === 'learn') notThere(); }
  function notThere() { sfx('error'); G.frozen = true; tip({ title: 'Not there', text: 'That one doesn’t fit. Have another look at the yellow cell.', keys: [] }); setTimeout(() => { if (!G || G.mode !== 'learn') return; G.frozen = false; undo(); }, 1100); }
  function undo() { if (!G || G.done || G.frozen || !G.undo.length) return; const step = G.undo.pop(); for (const [i, v, n] of step.slice().reverse()) { G.S.v[i] = v; G.S.n[i] = n; } const redo = G.redo.concat([step]); after(step.map(s => s[0]), 'undo'); if (G) { G.redo = redo; side(); } }
  function redo() { if (!G || G.done || G.frozen || !G.redo.length) return; const step = G.redo.pop(), rest = G.redo; for (const [i, , , v, n] of step) { G.S.v[i] = v; G.S.n[i] = n; } G.undo.push(step); after(step.map(s => s[0]), 'place'); if (G) { G.redo = rest; side(); } }
  function toggleNotes() { if (!G || !V.notes) return; G.notes = !G.notes; sfx('click'); say(G.notes ? 'Notes on' : 'Notes off'); redraw(); }

  // ---- hints: the next step a person could find, in words, with the cells in color ----
  function tip(o) {
    const el = $('tip'); el.innerHTML = `<b>${o.icon || '💡'} ${esc(o.title)}</b><p>${esc(o.text)}</p>` + (o.keys.length ? '<div class="row">' + o.keys.map(([a, name, main]) => `<button class="btn${main ? ' primary' : ''}" data-a="${a}">${name}</button>`).join('') + '</div>' : ''); el.hidden = false;
    $('side').classList.toggle('over', G.mode !== 'learn'); if (G.mode === 'learn') fit();
  }
  function closeTip() { if (G && G.mode === 'learn') return; $('tip').hidden = true; $('side').classList.remove('over'); }
  const dress = st => { if (V.dress) V.dress(st, G); return st; };
  function hint() {
    if (!G || G.done || G.frozen) return; const wrong = kindOf().wrong(G.P, G.S); G.many = null;
    if (wrong.length) { tip({ icon: '✋', title: 'Wait a moment', text: wrong.length > 1 ? 'A few things on the board aren’t right. Fix those first, then I can help.' : 'One thing on the board isn’t right. Fix that first, then I can help.', keys: [['showbad', 'Show me where', 1], ['closetip', 'I’ll find it']] }); return; }
    const st = PP.step(G.P, G.S); if (!st) { const n = V.stuck ? V.stuck(G) : 0; if (n) tip({ title: 'A dead end', text: `From here there’s no way to the end. Take back ${n} step${n > 1 ? 's' : ''}, then it works again.`, keys: [['back' + 'steps', 'Take them back', 1], ['closetip', 'Not yet']] }); else toast('No hint for this one.'); G.backSteps = n; return; }
    G.hints++; sfx('click'); G.hint = dress(st); G.sel = -1; G.held = 0; redraw(); B.show(V.zoomAt ? V.zoomAt(st) : st.at[0]);
    tip({ title: st.t, text: st.why(), keys: [['doit', st.put ? 'Do it for me' : 'Next step', 1], ['closetip', 'Got it']] });
  }
  function doHint() {
    const st = G && G.hint; if (!st) return; closeTip(); G.hint = null;
    if (st.put) { change(V.doPut ? V.doPut(st, G) : st.put.map(([i, v]) => [i, v, 0]), 'place', st.put[0][0]); return; }
    PP.put(G.S, st); const l = (V.notesFor ? V.notesFor(st, G) : []).filter(([i, m]) => G.S.n[i] & m).map(([i, m]) => [i, null, G.S.n[i] & ~m]); if (l.length) change(l, 'note'); hint();
  }
  function coach() {   // the first tiny puzzle explains itself: the next step is always on the screen
    const st = PP.step(G.P, G.S); if (!st) return; G.hint = dress(st); G.sel = V.ring && st.put ? st.put[0][0] : -1; redraw();
    tip({ title: st.t, text: st.why() + (V.tell ? ' ' + V.tell(st, G) : ''), keys: [['doit', 'Show me']] }); say(st.why());
  }
  function check() { if (!G || G.done) return; const wrong = kindOf().wrong(G.P, G.S); G.bad = wrong.length ? wrong : null; redraw(); if (wrong.length) { G.slips++; sfx('error'); toast(wrong.length > 1 ? wrong.length + ' cells aren’t right. They’re marked red.' : 'One cell isn’t right. It’s marked red.'); } else { sfx('point'); toast('All good so far.'); } }

  // ---- the end ----
  function finish(at) {
    G.done = true; G.hint = G.bad = null; G.sel = -1; const { k, l, mode, hints, slips } = G, t = Math.max(1, Math.round(G.t)), me = G; stopClock(); sfx('win'); GS.buzz(40);
    closeTip(); B.draw(); B.wave(range(V.count ? V.count(G.P) : B.geo.X.length * B.geo.Y.length), V.from ? V.from(at, G) : at, 60); if (V.finish) V.finish(G);
    let big = time(t), lines = [], keys;
    if (mode === 'learn') { D.seen[k] = 1; keep(); big = ''; lines.push(V.after1 || 'Now you know how it works.'); keys = afterLearn ? [['after', afterName, 'primary'], ['easy', 'An easy one', '']] : [['easy', 'Play an easy one', 'primary']]; keys.push(['back', 'All puzzles', '']); } else if (mode === 'trick') { big = ''; lines.push('And you know one more trick now.'); keys = [['moretrick', 'Another one', 'primary'], ['back', 'All puzzles', '']]; } else {
      D.seen[k] = 1; const st = D.stats[k] = obj(D.stats[k]), s = st[l] = { n: 0, best: 0, sum: 0, clean: 0, ...obj(st[l]) }; s.n++; s.sum += t; const best = !hints && (!s.best || t < s.best), first = !s.best; if (best) s.best = t; if (!hints && !slips) s.clean++;
      if (G.beat) lines.push(hints ? `Your friend’s time: ${time(G.beat)}.` : t < G.beat ? `You beat your friend’s ${time(G.beat)}!` : `Your friend’s ${time(G.beat)} is still faster.`);
      if (best && !first) lines.push('New best time!'); else if (hints) lines.push(`With ${hints} hint${hints > 1 ? 's' : ''}. Best times count without hints.`); else if (!slips) lines.push('No hints, no mistakes.'); else if (s.best && !best) lines.push(`Your best: ${time(s.best)}.`);
      if (mode === 'day') { const day = D.days[G.day] = obj(D.days[G.day]); if (typeof day[k] !== 'number') day[k] = t; const n = Object.keys(day).length; if (G.day === today()) { lines.push(`${n} of ${KINDS.length} done today.`); GS.result('puzzle-pad-day', n); } const row = streak(); if (row > 1) lines.push(`${row} days in a row.`); }
      const [m, key] = slotOf(); if (obj(obj(slots[m][key]).P).s === G.P.s) delete slots[m][key]; store.set(slotKey(m), slots[m]); if (D.day.d !== today()) D.day = { d: today(), n: 0 }; D.day.n = (+D.day.n || 0) + 1; keep(); GS.best('puzzlepad', total()); GS.result('puzzle-pad-solved', D.day.n);
      const more = mode === 'day' && KINDS.find(j => didDay(j, G.day) == null); keys = [mode === 'day' ? more ? ['nextday', `Next: ${VIEWS[more].name}`, 'primary'] : ['back', 'All done for this day', 'primary'] : ['next', 'Next puzzle', 'primary'], ['dare', '👥 Challenge a friend', ''], ['back', 'All puzzles', '']]; if (mode === 'day' && !more) keys.pop();
    }
    const title = G.title || ['Solved!', 'Nicely done!', 'You did it!'][G.undo.length % 3];
    setTimeout(() => { if (G !== me) return; side(); $('tip').hidden = true; const f = $('fin'); f.innerHTML = `<h2>${esc(title)}</h2>` + (big ? `<div class="big">${big}</div>` : '') + `<p>${esc(lines.join(' '))}</p><div class="row">` + keys.map(([a, n, c]) => `<button class="btn ${c}" data-a="${a}">${n}</button>`).join('') + '</div>'; f.hidden = false; fit(); say(`${title} ${big}. ${lines.join(' ')}`); if (mode !== 'learn' && mode !== 'trick' && (l > 2 || G.beat > t)) GS.confetti(); if (B.keys) f.querySelector('.primary').focus(); }, GS.calm() ? 100 : 900);
  }
  const total = () => KINDS.reduce((a, k) => a + Object.values(obj(D.stats[k])).reduce((b, s) => b + (+obj(s).n || 0), 0), 0);

  // ---- clock, pause, saving, leaving ----
  let timer = 0;
  function tick() { clearInterval(timer); timer = setInterval(run, 250); run(); }
  function run() { const now = performance.now(); if (G && !G.done && !G.paused && !document.hidden && G.mode !== 'learn') { G.t += Math.min(1, (now - last) / 1000); $('clock').textContent = opts.clock ? time(G.t) : 'Pause'; } last = now; }
  const stopClock = () => clearInterval(timer);
  function pause(on = !G.paused) {
    if (!G || G.done || G.mode === 'learn' || on === !!G.paused) return; G.paused = on; $('stage').classList.toggle('hid', on); $('overlay').classList.toggle('show', on); last = performance.now();
    if (on) { $('card').innerHTML = '<h2>Paused</h2><p>Your puzzle waits for you.</p><div class="row"><button class="btn primary" data-a="pause">▶ Go on</button></div>'; save(); if (B.keys) $('card').querySelector('button').focus(); } else if (B.keys) $('board').focus();
  }
  const slotOf = () => G.mode === 'day' ? ['day', G.k] : ['free', G.k + G.P.l];   // (one half-done puzzle for every kind and level)
  function save() {
    if (!G || G.done || G.mode === 'learn' || G.mode === 'trick') return; const [m, key] = slotOf(), old = obj(slots[m][key]); if (!G.undo.length && !old.P || G.mode === 'link' && old.P && old.P.s !== G.P.s) return;   // (a friend's puzzle never pushes out your own)
    slots[m][key] = { at: Date.now(), P: G.P, v: G.S.v, n: G.S.n, x: G.S.x, t: Math.round(G.t), hints: G.hints, slips: G.slips, day: G.day, beat: G.beat, undo: G.undo.slice(-60) }; store.set(slotKey(m), slots[m]);
  }
  const stop = () => { save(); stopClock(); G = null; };
  function leave() { stop(); wantOpen++; document.body.classList.remove('playing'); $('play').hidden = true; $('book').hidden = $('title').hidden = false; $('stage').classList.remove('hid'); $('overlay').classList.remove('show'); shelf(); scrollTo(0, 0); }
  const back = () => { if (history.state && history.state.pp) history.back(); else { leave(); history.replaceState(null, '', location.pathname); } };
  addEventListener('popstate', () => { close(); if (!$('play').hidden) leave(); });
  GS.onAway(() => pause(true)); GS.leaving(save);

  // a saved game, if it's still whole
  function game(k, mode, day, l) {
    if (mode === 'free' && !l) return VIEWS[k].levels.map((_, i) => game(k, 'free', null, i + 1)).filter(g => g).sort((a, b) => (b.at || 0) - (a.at || 0))[0] || null;   // the one you played last
    const g = obj(slots[mode][mode === 'free' ? k + l : k]); if (!g.P || g.P.k !== k || (mode === 'day' && g.day !== day)) return null;
    try { const S = PP.fresh(g.P); return g.v.length === S.v.length && g.n.length === S.n.length && g.v.every(Number.isInteger) && !PP.kinds[k].done(g.P, { v: g.v, n: g.n, x: g.x }) ? { ...g, t: +g.t || 0 } : null; } catch (_) { return null; }
  }
  const startDay = (k, day = today()) => { if (day === today() && !D.seen[k]) toast('First a tiny one that shows how it works.'); if (!D.seen[k]) { afterLearn = () => startDay(k, day); afterName = 'Now today’s puzzle'; return open(k, { mode: 'learn' }); } const from = game(k, 'day', day); open(k, { mode: 'day', day, level: dayLevel(day, k), from }); };
  let afterLearn = null, afterName = '';   // (what comes after the little lesson)

  // ---- the book ----
  function shelf() {
    const done = KINDS.filter(k => didDay(k) != null).length; $('c-day').textContent = `${done} of ${KINDS.length}`; $('c-row').textContent = streak();
    $('shelf').innerHTML = KINDS.map(k => { const v = VIEWS[k], t = didDay(k), half = game(k, 'day', today()); return `<div class="kind" style="--k:${v.color};--ke:${v.edge}"><button class="go" data-k="${k}"><span class="art">${v.art || '<svg viewBox="0 0 160 84"></svg>'}</span><b>${v.name}</b><small>${v.line}</small></button><button class="btn day${t == null ? ' gold' : ' did'}" data-today="${k}" aria-label="Today’s ${v.name}${t == null ? '' : ', done in ' + time(t)}">${t == null ? half ? '▶ Go on' : '▶ Today' : '✓ ' + time(t)}</button></div>`; }).join('');
  }
  const dlg = $('dlg'); let dk = '';
  const close = () => { if (dlg.open) dlg.close(); };
  function show(html) { dlg.innerHTML = '<button class="icon-btn x" data-a="close" aria-label="Close">✕</button>' + html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  // tricks: every way of thinking the hints know, with boards where you can look for it
  function tricks(k) { dk = k; show(`<h2>Tricks</h2><p>Pick one and look for it on a real board.</p><div class="levels">${Object.keys(TRICKS[k]).map((t, i) => `<button class="btn" data-trick="${i}">${t} <small>${['', '★', '★★', '★★★', '★★★★', '★★★★★'][TRICKS[k][t][0]]}</small></button>`).join('')}</div>`); }
  const trick = (k, t) => { const l = TRICKS[k][t].slice(1), [level, seed] = l[Math.random() * l.length | 0]; open(k, { mode: 'trick', level, seed, trick: t }); };
  function sheet(k) {   // one kind: go on, today's puzzle, the levels
    dk = k; setTimeout(() => ahead(k, D.level[k] || 1), 200); const v = VIEWS[k], g = game(k, 'free'), t = didDay(k), st = obj(D.stats[k]);
    show(`<h2>${v.name}</h2><p>${v.line}.</p><div class="levels">` + (g ? `<button class="btn primary" data-a="resume">▶ Go on <small>${levelName(k, g.P.l)} · ${time(g.t)}</small></button>` : '') +
      `<button class="btn${t == null ? ' gold' : ''}" data-a="today">${t == null ? '📅 Today’s puzzle' : '✓ Today’s puzzle'} <small>${t == null ? levelName(k, dayLevel(today(), k)) : time(t)}</small></button>` +
      v.levels.map((n, i) => { const s = obj(st[i + 1]), h = game(k, 'free', null, i + 1); return `<button class="btn" data-l="${i + 1}">${n} <small>${h ? '▶ ' + time(h.t) + ' so far' : s.best ? 'Best ' + time(s.best) : s.n ? s.n + ' solved' : v.sizes ? v.sizes[i] : ''}</small></button>`; }).join('') +
      `</div><div class="two"><button class="btn" data-a="learn">❓ How it works</button>${typeof TRICKS === 'object' && TRICKS[k] ? '<button class="btn" data-a="tricks">🧠 Tricks</button>' : ''}${v.print ? '<button class="btn" data-a="print4">📄 Print some</button>' : ''}</div>`);
  }
  function options() {
    const o = (id, name, line) => `<label class="opt toggle"><span>${name}<small>${line}</small></span><input type="checkbox" data-o="${id}"${opts[id] ? ' checked' : ''}></label>`; pause(true); const b = (a, n) => `<button class="btn" data-a="${a}">${n}</button>`;
    show(`<h2>Options</h2><p></p>${V.noCheck ? '' : o('show', 'Show mistakes', 'Wrong cells turn red at once')}${V.notes ? o('same', 'Light up same numbers', 'See where a number already is') + o('clean', 'Tidy up notes', 'A number takes its notes away around it') : ''}${G.k === 'picture' ? o('cross', 'Cross out finished lines', 'The empty cells get their crosses by themselves') : ''}${o('clock', 'Show the clock', 'It still counts when it’s hidden')}<div class="two">${V.fillNotes ? b('fill', '✏ Fill in notes') : ''}${b('restart', '↺ Start again')}${G.mode === 'day' ? '' : b('next', '⏭ New puzzle')}${b('learn', '❓ How it works')}${b('link', '🔗 Copy the link')}${V.print ? b('print', '📄 Print') : ''}</div><p class="keys kh">${V.keysHelp} H hint, U undo, C check, P pause, Esc back.</p>`);
  }
  dlg.addEventListener('close', () => { if (G && G.paused && !document.hidden) pause(false); });
  const link = beat => location.origin + location.pathname + `#${G.k}.${G.P.l}.${G.P.s}${beat ? '.' + Math.round(G.t) : ''}`;

  async function shareLink(text, url) { const all = text + '\n' + url; if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: all }); } catch (_) { /* changed their mind */ } return; } try { await navigator.clipboard.writeText(all); toast('Copied! Paste it to your friend.'); } catch (_) { prompt('Copy this for your friend:', all); } }
  addEventListener('keydown', () => { B.keys = true; }, true); addEventListener('pointerdown', () => { B.keys = false; }, true);   // (somebody with a keyboard sees where they are)

  const act = {
    undo, redo, hint, check, notes: toggleNotes, zoom: () => { B.zoomTo(B.zoom > 1.02 ? 1 : Math.min(B.maxZoom, 2.2)); side(); if (B.zoom > 1.02 && !told.move) { told.move = 1; toast(V.clue ? 'Move around with two fingers, or drag the numbers at the edge.' : V.drag ? 'Move around with two fingers.' : 'Drag to move around.'); } }, doit: doHint, coach: () => { coach(); if (B.keys) $('board').focus(); }, close, pause: () => pause(!G.paused), back,
    tricks: () => tricks(dk), showtrick: () => { G.hints--; hint(); }, moretrick: () => trick(G.k, G.trick), surprise: () => { const k = KINDS[Math.random() * KINDS.length | 0]; open(k, D.seen[k] ? { level: D.level[k] || 1, from: game(k, 'free', null, D.level[k] || 1) } : { mode: 'learn' }); },
    backsteps: () => { closeTip(); for (let n = G.backSteps; n > 0; n--) undo(); }, closetip: () => { closeTip(); if (B.keys) $('board').focus(); }, showbad: () => { closeTip(); check(); }, skip: () => { const k = G.k; D.seen[k] = 1; keep(); if (afterLearn) { const f = afterLearn; afterLearn = null; f(); } else sheet(k); },
    easy: () => { afterLearn = null; open(G.k, { level: 1, from: game(G.k, 'free', null, 1) }); }, after: () => { const f = afterLearn; afterLearn = null; f(); }, next: () => { const { k, P } = G; if (!G.done && G.mode !== 'link') { G.undo = []; delete slots.free[k + P.l]; } open(k, { level: P.l }); }, nextday: () => { const k = KINDS.find(j => didDay(j, G.day) == null); if (k) startDay(k, G.day); },
    resume: () => open(dk, { from: game(dk, 'free'), level: game(dk, 'free').P.l }), today: () => startDay(dk), learn: () => { afterLearn = null; if (G && G.mode !== 'learn' && G.mode !== 'trick' && !G.done) { const { k, mode, day, l, P, beat } = G; save(); afterName = 'Back to my puzzle'; afterLearn = () => open(k, { mode, day, level: l, seed: P.s, beat, from: game(k, mode === 'day' ? 'day' : 'free', day, l) }); } open(G ? G.k : dk, { mode: 'learn' }); }, fill: () => { close(); V.fillNotes(G); },
    restart: () => { close(); const { P, mode, day, beat, t } = G; const [m, key] = slotOf(); if (obj(obj(slots[m][key]).P).s === P.s) delete slots[m][key]; G.done = true; open(P.k, { mode, day, beat, from: { P, t } }); },
    link: () => GS.copyLink(link()), dare: () => { const url = link(true), text = `I solved this ${V.name} puzzle in ${time(G.t)}. Can you beat that?`; shareLink(text, url); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.a && act[d.a]) act[d.a](); else if (d.d !== undefined && G) V.digit(+d.d, G); else if (d.k) { if (D.seen[d.k]) sheet(d.k); else { afterLearn = null; open(d.k, { mode: 'learn' }); } } else if (d.today) { if (didDay(d.today) == null) startDay(d.today); else sheet(d.today); } else if (d.trick) trick(dk, Object.keys(TRICKS[dk])[+d.trick]); else if (d.l) open(dk, { level: +d.l, from: game(dk, 'free', null, +d.l) });
  });
  dlg.addEventListener('change', e => { const o = e.target.dataset.o; if (o) { opts[o] = e.target.checked; keep(); if (G) { G.bad = opts.show ? kindOf().wrong(G.P, G.S) : null; run(); redraw(); } } });
  $('b-back').onclick = back; $('b-pause').onclick = () => pause(); $('b-opts').onclick = options;
  document.addEventListener('keydown', e => {
    if (!G || dlg.open || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, onKey = e.target.closest && e.target.closest('button, a, input');
    if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } return; }
    if (onKey && (k === 'Enter' || k === ' ')) return;
    if (k === 'Escape') { if (!$('tip').hidden && G.mode !== 'learn') { G.hint = null; closeTip(); redraw(); } else if (G.paused) pause(false); else if (!document.fullscreenElement) back(); return; }
    if (k === 'p') return pause(); if (G.paused || G.done) return;
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (dir) { e.preventDefault(); if (document.activeElement !== $('board')) $('board').focus({ preventScroll: true }); B.arrow(dir[0], dir[1], e.shiftKey); if (G) side(); return; }
    B.keys = true; if (V.key && V.key(k, G, e)) { e.preventDefault(); return; }
    if (k === 'h') hint(); else if (k === 'u') undo(); else if (k === 'c') check();
  });

  function fromLink() {   // #sudoku.3.12345.252 = this puzzle, and the time to beat. Only numbers we know are let in
    const m = /^#([a-z]+)(?:\.(\d)\.(\d{1,10})(?:\.(\d{1,6}))?)?$/.exec(location.hash); if (!m || !VIEWS[m[1]] || !KINDS.includes(m[1])) return; const k = m[1]; history.replaceState(null, '', location.pathname);
    if (m[2] === undefined) return D.seen[k] ? sheet(k) : open(k, { mode: 'learn' });
    const l = +m[2], s = +m[3]; if (l < 1 || l > VIEWS[k].levels.length || s > 4294967295) return; const o = { mode: 'link', level: l, seed: s, beat: +m[4] || 0 }, day = today();
    const go = () => s === daySeed(k, day) && l === dayLevel(day, k) && didDay(k) == null ? open(k, { mode: 'day', day, level: l, beat: o.beat }) : open(k, o); if (D.seen[k]) go(); else { afterLearn = go; afterName = 'Now your friend’s puzzle'; open(k, { mode: 'learn' }); }
  }
  document.querySelector('.g-title').id = 'title';
  window.__t = { get G() { return G; }, open, act, D, opts, startDay, streak, make, change, shelf };
  setTimeout(() => { shelf(); fromLink(); });
  return { opts, change, redraw, toggleNotes, tell: t => t && toast(t), KINDS, time, D, obj, today, shift, nice, didDay, dayLevel, startDay, streak, show, close, make, newSeed, esc, levelName, total, act, get kind() { return dk; }, get G() { return G; } };
})();
