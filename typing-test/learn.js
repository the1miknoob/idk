// ⌨ Learn: the map of the course, a lesson with keyboard and hands, and practice for weak keys
(function () {
  'use strict';
  const E = TypeEngine, T = TypeTexts, L = TypeLayouts, C = TypeCourse, { $, esc } = TT, S = GS.store, host = $('v-learn'), WAY = () => S.get('typing-way', TT.touch ? 'thumbs' : 'fingers');
  const track = () => WAY() === 'thumbs' ? 'thumbs' : TT.board.id, lessons = () => WAY() === 'thumbs' ? C.thumbs : C.list;
  const done = () => { const x = TT.obj('typing-course')[track()]; return x && typeof x === 'object' ? x : {}; }, stars = n => { const a = done()[n]; return Array.isArray(a) ? Math.max(0, Math.min(3, a[0] | 0)) : 0; };
  const nextOne = () => lessons().find(l => !stars(l.n)) || lessons()[lessons().length - 1], star = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  TT.nextLesson = () => { const l = nextOne(), n = lessons().filter(l => stars(l.n)).length; return n ? `Next: lesson ${l.n} of ${lessons().length}` : 'Short lessons, from the first two keys'; };
  TT.lessonsDone = () => lessons().filter(l => stars(l.n)).length;
  host.innerHTML = `<div id="l-map"></div><div id="l-go" hidden><div class="l-top"><button class="btn" id="l-back">← Lessons</button><h2 id="l-name"></h2><span class="muted" id="l-info"></span></div><div id="l-play"><p class="l-tip" id="l-tip"></p><div id="l-box"></div><div class="l-bar"><i id="l-bar"></i></div><div id="l-keys"></div></div><div class="panel l-end" id="l-end" hidden><div class="l-stars" id="l-stars" role="img"></div><h3 id="l-msg"></h3><p id="l-text"></p><div class="row"><button class="btn primary" id="l-next">▶ Next lesson</button><button class="btn" id="l-again">↻ Once more</button><button class="btn" id="l-list">▦ All lessons</button></div></div></div>`;
  let lastTrack = '', cur = null, box = null, keys = null, prac = null, tipAt = 0, shake = 0;

  function map() {
    box && box.stop(); document.body.classList.remove('in-lesson'); cur = prac = null; $('l-map').hidden = false; $('l-go').hidden = true;
    const thumb = WAY() === 'thumbs', ls = lessons(), l = nextOne(), n = ls.filter(l => stars(l.n)).length, sum = ls.reduce((a, l) => a + stars(l.n), 0), weak = E.weak(TT.model).keys, name = thumb ? l.name : C.title(l, TT.board);
    let h = `<div class="panel l-hero"><div><small class="muted">${n ? `${n} of ${ls.length} lessons · ${sum} ★` : thumb ? '12 short lessons for two thumbs' : `${ls.length} short lessons, from two keys to full speed`}</small><h2>${n ? '' : 'Start here: '}${esc(name)}</h2><div class="l-bar"><i style="width:${Math.round(100 * n / ls.length)}%"></i></div></div><button class="btn gold" id="m-go">▶ ${n ? `Lesson ${l.n}` : 'First lesson'}</button></div>
      <div class="l-two"><button class="big-key" id="m-weak"><span class="ic">🎯</span><span><b>Practice weak keys</b><small>${weak.length ? 'Yours right now: ' + esc(weak.map(x => x.k.toUpperCase()).join(', ')) : 'It finds the ones you miss'}</small></span></button>
      <div class="l-way"><div class="seg" id="m-way"><button data-v="fingers" class="${thumb ? '' : 'on'}">⌨ Ten fingers</button><button data-v="thumbs" class="${thumb ? 'on' : ''}">📱 Two thumbs</button></div>${thumb ? '' : `<label>Keyboard <select class="field" id="m-board">${Object.entries(L.LAYOUTS).map(([k, x]) => `<option value="${k}" ${k === TT.board.id ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>${TT.auto ? '<small class="muted">Found out by itself from your keys</small>' : ''}`}</div></div>`;
    if (!thumb) h += `<label class="l-lang muted">Words in <select class="field" id="m-lang">${Object.entries(T.LANGS).map(([k, x]) => `<option value="${k}" ${k === TT.opts.lang ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
    let step = -1; for (const x of ls) { if (x.step !== step) { if (step >= 0) h += '</div></section>'; step = x.step; h += `<section class="l-step"><h3>${x.icon} ${x.stepName}</h3><div class="l-grid">`; } const s = stars(x.n), t = thumb ? x.name : C.title(x, TT.board); h += `<button class="l-les ${s ? 'did' : ''} ${x === l ? 'on' : ''}" data-n="${x.n}" aria-label="Lesson ${x.n}: ${esc(t)}. ${s ? s + ' of 3 stars' : 'Not done yet'}"><small>${x.n}</small><b class="${x.keys ? 'mono' : ''}">${x.keys ? x.keys.map(c => esc(TT.board.char(c).toUpperCase())).join(' ') : esc(t)}</b><span>${star(s)}</span></button>`; }
    $('l-map').innerHTML = h + '</div></section>'; $('m-go').onclick = () => TT.go('learn/' + l.n); $('m-weak').onclick = () => TT.go('learn/weak');
    $('m-way').onclick = e => { const b = e.target.closest('button'); if (b) { S.set('typing-way', b.dataset.v); map(); } };
    if ($('m-board')) $('m-board').onchange = e => { TT.setBoard(e.target.value, false); map(); $('m-board').focus(); };
    if ($('m-lang')) $('m-lang').onchange = e => { TT.opts.lang = e.target.value; TT.saveOpts(); };
    $('l-map').querySelectorAll('.l-les').forEach(b => b.onclick = () => TT.go('learn/' + b.dataset.n));
  }

  function open() {
    document.body.classList.add('in-lesson'); $('l-map').hidden = true; $('l-go').hidden = false; $('l-play').hidden = false; $('l-end').hidden = true;
    if (!box) { box = new TypeBox.Box($('l-box'), { key, done: finish, esc: () => TT.go('learn') }, { lines: 2 }); $('l-box').classList.add('two'); }
    const draw = WAY() !== 'thumbs'; $('l-keys').hidden = !draw; if (draw && !keys) keys = new TypeBox.Keys($('l-keys')); if (draw && keys.board !== TT.board) keys.set(TT.board);
    scrollTo(0, 0); shake = tipAt = 0;
  }
  function lesson(n) {
    const l = lessons().find(x => x.n === n); if (!l) return TT.go('learn'); prac = null; open(); lastTrack = track();
    cur = new C.Lesson(l, { board: TT.board, lang: TT.opts.lang, rnd: E.dice(TT.seed()) });
    $('l-name').textContent = l.thumb ? l.name : C.title(l, TT.board); $('l-info').textContent = `Lesson ${l.n} of ${lessons().length}`;
    box.load(cur, { strict: !(l.thumb || /run|final/.test(l.kind)) }); tip(first(l)); show();
  }
  function first(l) {   // one short line: what this lesson is about
    if (l.keys) return l.keys.map(c => `${TT.board.char(c).toUpperCase()}: ${L.FINGERS[L.FINGER[c]]}`).join(' · ') + (l.n === 1 ? '. Feel the small bumps on them.' : '. Then back to the home row.');
    return { mix: 'Don\'t look down. The picture shows every finger.', words: 'Real words now. Slow and right beats quick and wrong.', speed: 'Same keys, a bit quicker.', 't-right': 'All with the right thumb. Hold the phone in both hands.', 't-left': 'All with the left thumb.', 't-turns': 'Left, right, left: that\'s the fastest way.', short: 'Tap the space key with the thumb that\'s free.', 'shift-r': 'Hold the right Shift with your little finger, press the letter with the left hand.', 'shift-l': 'Now the left Shift, and the letter with the right hand.', run: `Mistakes are allowed here: Backspace works. Goal: ${l.goal} words a minute.`, final: 'Six sentences. After this you can print a certificate.', code: 'Press Enter at the end of a line.', left: 'Only the left hand works.', right: 'Only the right hand works.' }[l.kind] || 'Take your time. Right first, fast later.';
  }
  const tip = t => { $('l-tip').textContent = t; tipAt = performance.now(); };
  function show() { const r = box.run; if (!$('l-keys').hidden && keys) keys.next(r.next); $('l-bar').style.width = Math.round(100 * r.wi / r.words.length) + '%'; }
  function key(res, ch) {
    const r = box.run, w = TT.board.where[ch]; if (TT.opts.sound !== 'off' && res !== 'back') TT.sound(res === 'bad' ? 'bad' : ch === ' ' ? 'space' : 'key');
    if (!$('l-keys').hidden && w) keys.press(w.code, res !== 'bad');
    if (res === 'bad' && r.strict) { shake++; const n = r.next, x = TT.board.where[n]; $('l-box').classList.remove('oops'); void $('l-box').offsetWidth; $('l-box').classList.add('oops'); if (x && !$('l-keys').hidden) tip(`${n === ' ' ? 'Space' : n.toUpperCase()}: ${L.FINGERS[x.finger]}${x.shift ? ' and Shift' : ''}${x.alt ? ' and AltGr' : ''}`); }
    if (cur && !prac && !r.over) { const w = cur.extend(r); if (w) tip(`A few more with ${w.map(c => c.toUpperCase()).join(' and ')}`); }
    if (!r.over) show();
  }

  // ---------- The end of a lesson ----------
  function finish(run) {
    if (prac) return round(run);
    const l = cur.l, r = cur.result(run), all = TT.obj('typing-course'), t = track(), mine = all[t] && typeof all[t] === 'object' ? all[t] : (all[t] = {}), was = Array.isArray(mine[l.n]) ? mine[l.n] : [0, 0, 0], better = r.stars > was[0];
    mine[l.n] = [Math.max(was[0], r.stars), Math.max(was[1] || 0, r.wpm), Math.max(was[2] || 0, r.acc)]; S.set('typing-course', all); TT.learn(run.hits); TT.count(r.secs, r.presses); GS.played('typing'); GS.result('typelesson', r.stars); GS.result('typelessons', TT.lessonsDone());
    end(star(r.stars), l.kind === 'final' ? '🎓 You finished the course!' : r.stars === 3 ? 'Perfect!' : r.stars === 2 ? 'Well done!' : 'Lesson done!', `${r.acc}% right, ${r.wpm} words a minute. ${r.stars === 3 ? '' : r.acc < 90 ? 'For the next star: 90% right.' : r.acc < 95 && !/run|final/.test(l.kind) ? `For three stars: 95% right and ${l.goal} words a minute.` : !r.fast ? `For the next star: ${l.goal} words a minute.` : 'For three stars: 95% right.'}`);
    if (better || r.stars === 3) GS.sfx('level'); else GS.sfx('point'); if (l.kind === 'final' || r.stars === 3) GS.confetti(l.kind === 'final' ? 140 : 50);
    const nx = lessons().find(x => x.n === l.n + 1); $('l-next').textContent = l.kind === 'final' ? '🎓 My certificate' : nx ? '▶ Next lesson' : '▦ All lessons'; $('l-next').onclick = () => TT.go(l.kind === 'final' ? 'you/certificate' : nx ? 'learn/' + nx.n : 'learn'); $('l-again').onclick = () => lesson(l.n);
  }
  function end(top, msg, text) {
    $('l-play').hidden = true; $('l-end').hidden = false; $('l-stars').textContent = top; $('l-stars').setAttribute('aria-label', top.split('★').length - 1 + ' of 3 stars'); $('l-stars').hidden = !top; $('l-msg').textContent = msg; $('l-text').textContent = text; if (TT.touch && document.activeElement) document.activeElement.blur();
    GS.say(`${msg} ${text}`); const b = $('l-next'); b.disabled = $('l-again').disabled = true; setTimeout(() => { b.disabled = $('l-again').disabled = false; if (!$('l-end').hidden && !TT.touch) b.focus({ preventScroll: true }); }, 450);   // (you may still be typing)
  }
  $('l-back').onclick = $('l-list').onclick = () => TT.go('learn');

  // ---------- Weak keys: rounds of real words with exactly those keys ----------
  function practice() {
    open(); cur = null; const W = T.allWords(TT.opts.lang).filter(w => TT.touch || [...w].every(c => TT.board.where[c])), rnd = E.dice(TT.seed()), sum = Object.values(TT.model.keys).reduce((s, a) => s + a[0] + a[1], 0);
    let w = E.weak(TT.model, { over: 1.1 }), t = [...w.keys.map(x => x.k), ...w.pairs.map(x => x.k)];
    prac = { W, rnd, check: sum < 100 && !t.length };
    if (prac.check) { const need = new Set('abcdefghijklmnopqrstuvwxyz'), words = []; for (let i = 0; i < 24; i++) { const best = Array.from({ length: 30 }, () => rnd.of(W)).filter(x => !words.includes(x)).sort((a, b) => new Set([...b].filter(c => need.has(c))).size - new Set([...a].filter(c => need.has(c))).size)[0] || rnd.of(W); words.push(best); [...best].forEach(c => need.delete(c)); } $('l-name').textContent = 'A quick check'; $('l-info').textContent = '24 words'; box.load({ words }, { strict: !TT.touch }); tip('Type these words. Then I know which keys need practice.'); return show(); }
    if (!t.length) t = E.weak(TT.model, { over: 0 }).keys.map(x => x.k); if (!t.length) t = ['e', 'a', 't'];
    prac.p = new E.Practice(t, W, rnd, { words: 18 }); go();
  }
  const names = l => l.map(k => k.toUpperCase()).join(', ');
  function go() { const p = prac.p; $('l-play').hidden = false; $('l-end').hidden = true; box.load({ words: p.next() }, { strict: !TT.touch }); $('l-name').textContent = '🎯 ' + names(p.all); $('l-info').textContent = `Round ${p.round}`; tip(p.round === 1 ? `Your weak keys: ${names(p.all)}. Go slowly, press them right.` : p.left.length < p.all.length ? `Fine now: ${names(p.all.filter(k => !p.left.includes(k)))}. Still to do: ${names(p.left)}` : `Once more with ${names(p.left)}`); show(); }
  function round(run) {
    const r = run.result(); TT.learn(run.hits); TT.count(r.secs, r.presses); GS.played('typing'); if (prac.check) { GS.sfx('point'); return practice(); }
    const p = prac.p; p.after(run.hits); if (!p.done) { GS.sfx('point'); return go(); }
    const lines = p.all.map(k => { const x = p.report(k); return `${k.toUpperCase()}: ${x.first}% → ${x.now}%${x.fine ? ' ✓' : ''}`; }); GS.result('typeweak', 1); GS.sfx('level');
    end('', p.left.length ? 'Good work. That\'s enough for today' : 'Your weak keys are fine now!', `Right at the start and now: ${lines.join(' · ')}`); $('l-next').textContent = '🎯 The next weak keys'; $('l-next').onclick = practice; $('l-again').onclick = () => { p.round = 0; p.left = p.all.slice(); go(); };
  }
  TT.onBoard.push(() => { if (TT.view !== 'learn') return; if (!$('l-map').hidden) map(); else if (cur && !prac && track() !== lastTrack && !cur.l.thumb) { GS.toast(`This looks like a ${TT.board.name} keyboard. The lessons fit it now.`, 3200); lesson(cur.l.n); } else if (keys && !$('l-keys').hidden) { keys.set(TT.board); show(); } });
  TT.parts.learn = { show(rest) { if (rest[0] === 'weak') practice(); else if (/^\d+$/.test(rest[0] || '')) lesson(+rest[0]); else map(); }, hide() { document.body.classList.remove('in-lesson'); if (box) box.stop(); } };
  window.__l = { get box() { return box; }, get cur() { return cur; }, get prac() { return prac; } };
})();
