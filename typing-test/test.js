// ⌨ The test: one key press starts it. Results, your past tests, the race of the day, and links that let a friend race your run
(function () {
  'use strict';
  const E = TypeEngine, T = TypeTexts, { $, esc } = TT, S = GS.store, o = TT.opts;
  const dared = GS.dare && T.fromId(GS.dare.id.replace(/^typing-/, '')); if (dared) Object.assign(o, dared);   // (a friend's challenge opens as the same test)
  // What's special about this test: { daily: '2026-12-30' } or { drill: [words] } or { friend: name, marks, wpm }
  let special = {}, src = null, seed = '', last = null, made = null, keysOn = null;
  const box = new TypeBox.Box($('typebox'), { first, second, key, done, esc: () => restart(), line: t => { if (box.run && box.run.on) GS.say(t); } });
  box.words.id = 'words'; box.input.id = 'input'; box.caret.id = 'caret';
  const timed = () => o.mode === 'time' && !special.daily;
  const testId = () => special.daily ? 'daily' : T.testId(o);
  const total = () => timed() ? 0 : src.words.length;

  function restart({ same = false, ghost = null } = {}) {   // new words, or the same ones again (then your last run comes along as a ghost)
    if (!same) { special = {}; seed = TT.seed(); }
    const rnd = E.dice(seed), drill = special.drill;
    if (special.daily) src = { words: T.daily(special.daily, E.dice) };
    else if (drill) { const W = T.WORDS[o.lang]; src = { words: [], more(n) { for (let i = 0; i < n; i++) { let w = rnd() < .65 ? rnd.of(drill) : rnd.of(W); if (w === this.words[this.words.length - 1]) w = rnd.of(W); this.words.push(w); } return this; } }; src.more(o.mode === 'time' ? 120 : o.words); }
    else src = T.Source.of(o, seed, { own: S.get('typing-own', '') }, rnd);
    $('results').classList.remove('show'); $('test').hidden = false; document.body.classList.remove('typing'); made = null;
    const g = ghost || special.marks || null;
    box.load(src, { limit: timed() ? o.time : 0, more: timed() ? () => src.more(60) : null, ghost: g, focus: TT.view === 'test' });
    $('ghost-tip').hidden = !g; $('ghost-tip').lastChild.textContent = special.friend ? `The gold cursor is ${special.friend === true ? 'your friend' : special.friend} (${special.wpm} words a minute). Same words, go when you like!` : 'The gold cursor is your own run from before. Beat it!';
    $('counter').textContent = timed() ? o.time : `0/${total()}`; $('livewpm').textContent = special.daily ? '📅 Race of the day' : drill ? '🎯 Words to practice' : '';
    $('redo').textContent = special.daily || special.friend ? '✕ Back to normal tests' : '↻ New words';
    drawOpts(); drawKeys();
  }
  function first() { document.body.classList.add('typing'); GS.played('typing'); }
  function second(ms) { if (ms > 900) $('livewpm').textContent = `${Math.round(box.run.speed(ms).wpm)} wpm`; if (timed()) $('counter').textContent = Math.max(0, Math.ceil(o.time - ms / 1000)); }
  function key(res, ch) {
    if (!document.body.classList.contains('typing')) document.body.classList.add('typing');
    if (!timed()) $('counter').textContent = `${Math.min(box.run.wi, total())}/${total()}`;
    if (o.sound !== 'off' && res !== 'back') TT.sound(res === 'bad' ? 'bad' : ch === ' ' ? 'space' : 'key');
    if (keysOn) { const w = ch && TT.board.where[ch]; if (w) keysOn.press(w.code, res !== 'bad'); if (!box.run.over) keysOn.next(box.run.next); }
  }

  function done(run) {
    document.body.classList.remove('typing');
    const r = run.result(), w = Math.round(r.wpm), acc = r.acc, own = o.kind === 'own' && !special.daily, drill = special.drill;
    const counts = acc >= 75 && w > 0 && !drill && !own, id = testId(), key = 'typing-' + id;   // (mashing the keys, practice rounds and own texts don't count as a best)
    last = { r, w, acc, id, seed, marks: run.marks.slice(), words: src.words, special };
    $('r-wpm').textContent = w; $('r-acc').textContent = Math.round(acc) + '%'; $('r-raw').textContent = Math.round(r.raw);
    $('r-chars').textContent = `${r.right} right`; $('r-chars2').textContent = `${r.wrong} wrong · ${r.extra} extra · ${r.left} left out`;
    $('r-fix').textContent = r.deleted ? `${r.deleted} deleted` : 'None'; $('r-fix2').textContent = r.deleted ? `${r.fixed} of them wrong` : ''; $('r-cons').textContent = r.steady === null ? '–' : r.steady + '%';
    $('r-whole-box').hidden = !r.whole; $('r-whole').textContent = r.whole;
    $('r-type').textContent = special.daily ? 'Race of the day' : timed() ? `${o.time} seconds` : `${src.words.length} words`;
    const res = counts ? GS.best(key, w) : { isNew: false, best: GS.best(key) }; made = counts ? { id: key, score: w } : null;
    if (counts && id === 'time-30') GS.best('typing', w);
    const friend = special.friend, won = friend && w > special.wpm;
    $('r-msg').textContent = drill ? '🎯 Good practice. These rounds don\'t change your best score.' : acc < 75 ? 'Under 75% right doesn\'t count for a best score. Slow down a bit!' : friend ? won ? `🏆 You won! ${w} against ${special.wpm} words a minute.` : w === special.wpm ? '🤝 The same speed. One more round?' : `Your friend was ${special.wpm - w} words a minute faster. Try again!` :
      res.isNew ? '🏆 Your best ever on this test!' : w >= 80 ? '🔥 Blazing fast!' : w >= 60 ? '⚡ Great speed!' : w >= 40 ? '👍 Nice typing!' : '🙂 Keep practicing, you\'ll get faster!';
    if (res.isNew || won) GS.confetti(); GS.sfx(res.isNew || won ? 'win' : 'pop');
    $('test').hidden = true; $('results').classList.add('show'); $('results').classList.toggle('record', !!res.isNew); $('same').textContent = '👻 Race yourself';
    $('brag').hidden = !counts; drawChart(); showMissed(run);
    TT.learn(run.hits); TT.count(r.secs, r.presses, counts || (own && acc >= 75 && w > 0) ? w : null, Math.round(acc));
    if (counts || (own && acc >= 75 && w > 0)) S.set('typing-log', [...TT.log(), { at: Date.now(), wpm: w, acc: Math.round(acc), test: id }].slice(-1000));
    if (counts && special.daily) { const d = TT.obj('typing-daily'), was = d[special.daily]; if (!was || !(was.w >= w)) d[special.daily] = { w, a: Math.round(acc), t: E.packMarks(run.marks) }; for (const k of Object.keys(d).sort().slice(0, -60)) delete d[k]; S.set('typing-daily', d); GS.result('typing-race', w); }
    if (counts) drawPast(true); drawOpts(); if (document.activeElement === box.input) box.input.blur(); stopKeys = performance.now() + 700; if (TT.touch) scrollTo(0, 0);
    GS.say(`${w} words a minute, ${Math.round(acc)} percent right. ${$('r-msg').textContent}`);
  }
  let stopKeys = 0;
  addEventListener('keydown', e => {   // after a test: Enter (or Escape) starts the next one
    if (TT.view !== 'test' || !$('results').classList.contains('show') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey) return;
    if (performance.now() < stopKeys) { if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') e.preventDefault(); return; }   // (you were still typing)
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.target.closest('button, a, summary'))) { e.preventDefault(); next(); }
  });
  const next = () => special.daily && !special.friend ? TT.daily() : special.daily || special.friend ? restart({ same: true }) : restart();   // (a race goes on with the same words)

  // ---------- Your past tests. Only tests of the same kind are compared: 15 seconds and 100 words aren't the same thing ----------
  function drawPast(justDone = false) {
    const id = testId(), all = TT.log().filter(x => x.test === id), l = all.slice(-30);
    $('past').hidden = l.length < 2; if (l.length < 2) return;
    const top = Math.max(1, ...l.map(x => x.wpm)), avg = l => Math.round(l.reduce((s, x) => s + x.wpm, 0) / l.length), now = avg(all.slice(-5)), before = all.length >= 10 ? avg(all.slice(-10, -5)) : null;
    $('bars').innerHTML = l.map((x, i) => `<i class="${justDone && i === l.length - 1 ? 'now' : ''}" style="height:${Math.round(100 * x.wpm / top)}%" title="${Math.round(x.wpm)} wpm · ${Math.round(x.acc)}% right · ${new Date(x.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}"></i>`).join('');
    $('bars').setAttribute('aria-label', `Your last ${l.length} tests of this kind, from ${Math.round(l[0].wpm)} to ${Math.round(l[l.length - 1].wpm)} words a minute`);
    $('past-text').textContent = `${all.length} tests of this kind · average of the last ${Math.min(5, all.length)}: ${now} wpm` + (before === null ? '' : now > before ? ` · ${now - before} faster than the 5 before 🎉` : now < before ? ` · ${before - now} slower than the 5 before` : ' · the same as the 5 before');
  }
  $('forget').addEventListener('click', () => { const was = TT.log(), id = testId(); S.set('typing-log', was.filter(x => x.test !== id)); drawPast(); SiteJump.undo('Cleared these tests', () => { S.set('typing-log', was); drawPast(); }); });

  function drawChart() {
    if (!last) return; const pts = last.r.points, W = Math.max(240, $('chart').clientWidth), H = 180, L = 34, B = 24;   // (drawn at its real size, so the numbers never get squashed)
    const t0 = pts[0].t, t1 = Math.max(t0 + .5, pts[pts.length - 1].t), top = Math.max(20, ...pts.map(p => Math.max(p.wpm, p.raw))) * 1.12;
    const X = t => L + 6 + (t - t0) / (t1 - t0) * (W - L - 14), Y = w => H - B - w / top * (H - B - 10), path = k => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[k]).toFixed(1)}`).join('');
    const nice = [10, 20, 25, 50, 100, 200].find(n => top / n <= 5) || 500, every = [1, 2, 5, 10, 15, 30].find(n => (t1 - t0) / n <= W / 60) || 60; let grid = '';
    for (let w = 0; w < top; w += nice) grid += `<line x1="${L}" x2="${W}" y1="${Y(w)}" y2="${Y(w)}" stroke="var(--border)"/><text x="${L - 8}" y="${Y(w) + 5}" text-anchor="end">${w}</text>`;
    for (let t = Math.ceil(t0 / every) * every; t <= t1; t += every) grid += `<text x="${X(t)}" y="${H - 3}" text-anchor="middle">${t}s</text>`;
    const dots = pts.length <= 60 ? pts.map(p => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.wpm).toFixed(1)}" r="${pts.length > 30 ? 2.5 : 4}" fill="var(--accent)"><title>After ${Math.round(p.t)} seconds: ${Math.round(p.wpm)} words a minute</title></circle>`).join('') : '';
    const miss = pts.filter(p => p.miss).map(p => { const r = Math.min(7, 3.5 + p.miss); return `<rect x="${(X(p.t) - r).toFixed(1)}" y="${(Y(0) - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" rx="2.5" fill="var(--bad)"><title>${p.miss} mistake${p.miss > 1 ? 's' : ''} here</title></rect>`; }).join('');
    $('chart').setAttribute('viewBox', `0 0 ${W} ${H}`);
    $('chart').innerHTML = `<g font-size="13" fill="var(--muted)">${grid}</g><path d="${path('raw')}" fill="none" stroke="var(--muted)" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/><path d="${path('wpm')}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${dots}${miss}`;
    document.querySelector('.legend .miss').hidden = !miss;
  }
  function showMissed(run) {   // the words you got wrong, to practice on their own
    const bad = o.kind === 'code' || o.kind === 'numbers' ? [] : [...new Set(run.missedWords.map(w => w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '')).map(w => o.lang === 'de' ? w : w.toLowerCase()).filter(Boolean))].slice(0, 12);
    $('missed').hidden = !bad.length; $('miss-list').innerHTML = bad.map(w => `<b>${esc(w)}</b>`).join(', '); $('drill').onclick = () => { seed = TT.seed(); special = { drill: bad }; restart({ same: true }); };
  }

  // ---------- Options ----------
  function drawOpts() {
    document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', b.dataset.v === o.mode));
    const list = o.mode === 'time' ? T.TIMES : T.COUNTS, cur = o.mode === 'time' ? o.time : o.words, plain = o.kind === 'words' || o.kind === 'more', K = T.KINDS[o.kind];
    $('amount').innerHTML = list.map(a => `<button data-v="${a}" class="${a === cur ? 'on' : ''}">${a}${o.mode === 'time' ? 's' : ''}</button>`).join(''); $('amount').hidden = o.kind === 'own' && o.mode === 'words';
    $('extras').hidden = !plain; document.querySelectorAll('#extras button').forEach(b => b.classList.toggle('on', !!o[b.dataset.v]));
    $('what').textContent = `${K[0]} ${K[1]}${T.speaks(o.kind) && o.lang !== 'en' ? ' · ' + T.LANGS[o.lang] : ''} ▼`;
    const pb = GS.best('typing-' + testId()); $('pb').textContent = pb ? pb + ' wpm' : '–';
    if (!$('results').classList.contains('show')) drawPast();
    const d = TT.obj('typing-daily')[TT.day()]; $('d-daily').textContent = d && Number.isFinite(d.w) ? `Today: ${d.w} words a minute` : 'The same text for everybody';
    if (TT.nextLesson) $('d-learn').textContent = TT.nextLesson();
    const k = E.weak(TT.model).keys.map(x => x.k.toUpperCase()); $('d-weak').textContent = k.length ? 'Yours right now: ' + k.join(', ') : 'Practice the ones you miss';
  }
  const change = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); TT.saveOpts(); restart(); } });
  change('mode', v => o.mode = v); change('amount', v => o[o.mode] = +v); change('extras', v => o[v] = !o[v]);
  $('again').addEventListener('click', next); $('redo').addEventListener('click', () => restart());
  $('same').addEventListener('click', () => { special = last.special; seed = last.seed; restart({ same: true, ghost: last.marks }); });
  // A link with your run in it: the friend gets the same words, and your run as a gold cursor
  $('brag').addEventListener('click', () => { const x = { v: 1, id: last.id, s: last.seed, w: last.w, t: E.packMarks(last.marks) }; if (last.special.daily) x.d = last.special.daily; TT.share(`⌨️ I typed ${last.w} words a minute with ${Math.round(last.acc)}% right (${$('r-type').textContent}). Can you beat that?`, `${TT.home()}?beat=${made.id}.${made.score}#r/${GS.pack(x)}`); });
  function friend(code) {   // (comes from outside: check everything)
    const x = GS.unpack(code), marks = x && E.openMarks(x.t), t = x && x.id === 'daily' ? {} : x && typeof x.id === 'string' && T.fromId(x.id); if (!marks || !t || !Number.isFinite(x.w) || x.w < 1 || x.w > 999 || typeof x.s !== 'string' || x.s.length > 24) return false;
    if (x.id === 'daily' && !/^\d{4}-\d\d-\d\d$/.test(x.d)) return false;
    Object.assign(o, t); seed = x.s; special = { friend: true, marks, wpm: Math.round(x.w), ...(x.d ? { daily: x.d } : {}) }; restart({ same: true }); return true;
  }
  TT.daily = () => { const day = TT.day(), d = TT.obj('typing-daily')[day]; special = { daily: day, ...(d && E.openMarks(d.t) ? { marks: E.openMarks(d.t) } : {}) }; seed = day; restart({ same: true }); };
  $('doors').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; scrollTo(0, 0); if (b.dataset.go === 'daily') TT.daily(); else TT.go(b.dataset.go === 'weak' ? 'learn/weak' : b.dataset.go); });

  // ---------- What do you want to type? ----------
  const dlg = $('choose');
  function drawChoose() {
    $('ch-kind').innerHTML = Object.entries(T.KINDS).map(([k, [i, n, t]]) => `<button class="big-key ${k === o.kind ? 'on' : ''}" data-v="${k}" aria-pressed="${k === o.kind}"><span class="ic">${i}</span><span><b>${n}</b><small>${t}</small></span></button>`).join('');
    const on = (id, v) => document.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('ch-own').hidden = o.kind !== 'own'; $('ch-code').hidden = o.kind !== 'code'; $('ch-lang').hidden = !T.speaks(o.kind); on('ch-code', o.code); on('ch-lang', o.lang); on('ch-sound', o.sound); $('ch-keys').checked = !!o.keys;
  }
  $('ch-lang').querySelector('.seg').innerHTML = Object.entries(T.LANGS).map(([k, n]) => `<button data-v="${k}" lang="${k}">${n}</button>`).join('');
  $('what').addEventListener('click', () => { $('ch-own').value = S.get('typing-own', '') || ''; drawChoose(); dlg.showModal(); });
  $('ch-kind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'weak') { dlg.close(); return TT.go('learn/weak'); } o.kind = b.dataset.v; drawChoose(); if (o.kind === 'own') $('ch-own').focus(); else $('ch-kind').querySelector('.on').focus(); });
  for (const [id, f] of [['ch-code', v => o.code = v], ['ch-lang', v => o.lang = v], ['ch-sound', v => { o.sound = v; TT.sound(); }]]) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); drawChoose(); } });
  $('ch-keys').addEventListener('change', e => { o.keys = e.target.checked; });
  $('ch-done').addEventListener('click', () => dlg.close()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (!$('ch-own').hidden) S.set('typing-own', $('ch-own').value.slice(0, 6000)); TT.saveOpts(); if (TT.view === 'test') restart(); });

  function drawKeys() { const on = o.keys && !TT.touch; $('test-keys').hidden = !on; if (!on) { keysOn = null; return; } if (!keysOn) keysOn = new TypeBox.Keys($('test-keys'), { hands: false }); if (keysOn.board !== TT.board) keysOn.set(TT.board); keysOn.next(box.run.next); }
  TT.onBoard.push(() => { if (keysOn) { keysOn.set(TT.board); keysOn.next(box.run.next); } });
  addEventListener('resize', () => { if ($('results').classList.contains('show')) drawChart(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && TT.view === 'test' && box.run && box.run.on && !box.run.over) { restart({ same: true }); $('livewpm').textContent = 'You were away, so it starts again'; } });

  let asked = false;
  TT.parts.test = { show(rest) { if (!asked && /^#r\//.test(location.hash)) { asked = true; if (friend(location.hash.slice(3))) return; GS.toast('This link is broken, sorry. Here is a normal test.', 3000); } if (location.hash === '#daily') return TT.daily(); if ($('results').classList.contains('show')) { drawOpts(); return; } restart(); }, hide() { box.stop(); } };
  window.__t = { box, restart, get src() { return src; }, get last() { return last; }, get special() { return special; } };
  TT.start();
})();
