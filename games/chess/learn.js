// Tasks on the board (one thing to do, with the robot coach), and the lessons made of them. The lessons themselves are in lessons.js.
'use strict';
const SQ = s => 'abcdefgh'.indexOf(s[0]) + (8 - +s[1]) * 8, plainSAN = s => s.replace(/[+#!?]/g, '');
const Task = (() => {
  let T = null;   // { kind, goal, side, at, moves, slips, helped, onDone, … }
  const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7L12 17.700 5.700 21.100l1.300-7L1.800 9.200l7.100-.9z" fill="#ffc933" stroke="#8a5a00" stroke-width="1.400" stroke-linejoin="round"/></svg>';
  function talk(text, mood = 'ok', cls = '', small = '') { $('task-face').innerHTML = ChessPeople.face('bit', mood); const t = $('task-text'); t.className = 'txt ' + cls; t.textContent = text; if (small) { const s = document.createElement('small'); s.textContent = small; t.prepend(s); } }
  function read(fen) {   // like fromFEN, but also for boards without kings
    const [place, turn = 'w', castle = '-', ep = '-'] = fen.trim().split(/\s+/), b = []; for (const c of place.replace(/\//g, '')) if (c > '0' && c < '9') for (let i = 0; i < +c; i++) b.push(null); else b.push(c);
    return { b, turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : SQ(ep), half: 0, full: 1 };
  }
  function open(step, onDone, info) {
    const pos = read(step.fen); Play.hush(); Play.setNote(null);
    game = { positions: [pos], fen: step.fen, moves: [], mode: 'friend', level: S.level, human: pos.turn, over: false, result: null, counted: true };
    selected = -1; targets = []; hintMove = null; viewIndex = null; review = null; analysisRun++; thinking = false; flipped = pos.turn === 'b'; cursor = flipped ? 12 : 52; $('overlay').classList.remove('show');
    T = { ...step, side: pos.turn, at: 0, moves: 0, slips: step.slips || 0, onDone, info: info || {}, task: true, done: false, left: step.kind === 'go' || step.kind === 'tap' ? step.goal.split(' ').map(SQ) : null, line: step.kind === 'do' ? step.goal.split(' ') : null, got: [] };
    T.move = tryMove; if (step.kind === 'tap') T.tap = tap; delete document.body.dataset.puzzle; document.body.dataset.task = step.kind; puzzle = T;
    talk(step.text, 'ok', '', T.info.small); buttons(); render(); GS.say(step.text);
  }
  const extra = i => T && puzzle === T && T.kind === 'go' && T.left.includes(i) ? STAR : '', tapped = i => T && puzzle === T && T.got.includes(i);
  function buttons() {
    const I = T.info; $('task-row').innerHTML = (T.done ? `<button class="btn gold" data-task="next">${I.next || 'Next'} →</button>` : `<button class="btn" data-task="hint">💡 Hint</button>${T.kind === 'go' || T.kind === 'mate' || T.kind === 'queen' ? '<button class="btn" data-task="again">↺ Again</button>' : ''}`) + (I.extra || '') + (I.dots || '');
    if (T.done) { const n = $('task-row').querySelector('.gold'); if (n && document.activeElement !== n) n.focus({ preventScroll: true }); }
  }
  function shake() { GS.sfx('error'); $('board').animate(calm() ? [] : [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 }); }
  function wrong(text) { T.slips++; selected = -1; targets = []; render(); shake(); talk(text, 'sad', 'bad'); if (T.info.onSlip) T.info.onSlip(T); }
  function finish() { T.done = true; thinking = false; GS.sfx('level'); talk(T.good || 'Well done!', 'happy', 'ok', T.info.small); buttons(); render(); T.onDone(T); }
  const san = m => plainSAN(toSAN(cur(), m, legalMoves(cur())));
  function tryMove(chosen) {
    const t = T, m = chosen.find(x => x.promo === 'q') || chosen[0]; hintMove = null;
    if (t.kind === 'go') {
      playNow(m, false); const p = cur(); p.turn = t.side; p.ep = -1; t.moves++; t.left = t.left.filter(s => s !== m.to); render(); if (!t.left.length) finish(); else GS.sfx('point'); return;
    }
    if (t.kind === 'do') {
      const want = t.line[t.at].split('/').map(plainSAN), ok = chosen.find(x => want.includes(san(x))), mate = x => /#$/.test(toSAN(cur(), x, legalMoves(cur()))), good = ok || chosen.find(mate); if (!good) return wrong(slipText(m));
      playNow(good, false); t.at++; if (t.at >= t.line.length || (!ok && mate)) return finish();
      thinking = true; render(); setTimeout(() => { if (T !== t || puzzle !== t) return; thinking = false; const all = legalMoves(cur()), r = all.find(x => san(x) === plainSAN(t.line[t.at])); if (!r) return finish(); playNow(r, false); t.at++; talk('Good! And now?', 'happy', 'ok', t.info.small); }, 480); return;
    }
    if (t.kind === 'force') {   // checkmate in t.n moves: every move that forces it is right
      const good = chosen.find(x => forcesMate(cur(), x, t.n)); if (!good) return wrong(slipText(m)); playNow(good, false); t.n--; const all = legalMoves(cur()); if (!all.length) return finish();
      thinking = true; render(); setTimeout(() => { if (T !== t || puzzle !== t) return; thinking = false; playNow(all.find(x => x.captured) || all[Math.floor(Math.random() * all.length)], false); talk('Good! Now finish it.', 'happy', 'ok', t.info.small); }, 480); return;
    }
    playNow(chosen.length > 1 ? m : chosen[0], false); t.moves++; if (t.kind === 'queen' && m.promo) return finish(); const all = legalMoves(cur());
    if (!all.length) return inCheck(cur()) ? finish() : over('He has no move left, and that is a draw. Leave him a square next time.');
    if (t.moves >= +t.goal) return over(`${t.goal} moves are over. Try again, you will be quicker!`); talk(`${+t.goal - t.moves} moves left.`, 'ok', '', t.info.small); thinking = true; render();
    Play.ask('look', { from: cur() }, { nodes: 30000, ms: 500, top: 1 }).then(r => setTimeout(() => {
      if (T !== t || puzzle !== t) return; thinking = false; const k = r && r[0] && legalMoves(cur()).find(x => x.from === r[0].from && x.to === r[0].to && (x.promo || null) === r[0].promo) || all[0]; playNow(k, false); if (k.captured && k.captured.toLowerCase() !== 'p') over('Oh no, he took it! Keep your pieces safe.'); else if (k.captured) over('He got your pawn. Try again!');
    }, 260));
  }
  function slipText(m) { const np = makeMove(cur(), m); return ChessCoach.loose(np.b, m.to) ? `There the ${NAME[m.piece.toLowerCase()]} can be taken. Look again!` : ['Not that one. Look again!', 'Hmm, there is something better.', 'Good try. Another idea?'][T.slips % 3]; }
  function over(text) { T.slips++; talk(text, 'sad', 'bad'); T.failed = true; thinking = false; T.done = true; $('task-row').innerHTML = '<button class="btn gold" data-task="again">↺ Try again</button>'; render(); shake(); }
  function tap(i) { const t = T; if (t.done) return; if (t.left.includes(i)) { t.got.push(i); t.left = t.left.filter(x => x !== i); GS.sfx('point'); render(); if (!t.left.length) finish(); } else if (cur().b[i]) wrong('No, that one is fine. Look again!'); }
  async function help() {   // first the piece, then the whole move
    const t = T; if (t.done || thinking) return; t.slips++; t.helped = true; let m = null; const all = legalMoves(cur());
    if (t.kind === 'tap') { hintMove = { from: t.left[0], to: t.left[0] }; return render(); }
    if (t.info.onSlip) t.info.onSlip(t); if (t.kind === 'force') m = all.find(x => forcesMate(cur(), x, t.n)); else if (t.kind === 'do') m = all.find(x => t.line[t.at].split('/').map(plainSAN).includes(san(x)));
    else if (t.kind === 'go') m = path(cur(), t.left, t.side); else { const r = await Play.ask('look', { from: cur() }, { nodes: 200000, ms: 900, top: 1 }); m = r && r[0] && all.find(x => x.from === r[0].from && x.to === r[0].to); if (T !== t) return; }
    if (!m) return; const again = t.hinted === game.moves.length; t.hinted = game.moves.length; selected = -1; targets = []; hintMove = again ? m : { from: m.from, to: m.from }; render(); talk(again ? `${NAME[m.piece.toLowerCase()].replace(/^./, c => c.toUpperCase())} to ${sqName(m.to)}.` : `Look at the ${NAME[m.piece.toLowerCase()]} on ${sqName(m.from)}.`, 'think');
  }
  function path(pos, stars, side) {   // the shortest way to all the stars (first move of it)
    let ring = [{ pos, left: stars, first: null }]; const seen = new Set();
    for (let d = 0; d < 7 && ring.length; d++) { const next = []; for (const s of ring) for (const m of legalMoves(s.pos)) { const np = { ...makeMove(s.pos, m), turn: side, ep: -1 }, left = s.left.filter(x => x !== m.to), first = s.first || m; if (!left.length) return { ...first, steps: d + 1 }; const k = np.b.map(p => p || '.').join('') + left; if (!seen.has(k)) { seen.add(k); next.push({ pos: np, left, first }); } } ring = next; }
    return null;
  }
  function again() { const s = T; open({ ...s, slips: s.slips }, s.onDone, s.info); }
  function close() { T = null; delete document.body.dataset.task; }
  return { open, extra, tapped, talk, help, again, close, read, path, get now() { return T; } };
})();

const Learn = (() => {
  const all = [], saved = () => { const s = store.get('chess-learn', {}); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }; let at = null;
  const STEP = l => { const [kind, fen, goal, text, good] = l.split('|').map(x => x.trim()); return { kind, fen, goal, text, good }; };
  function load() { if (!all.length) LESSONS.forEach(([chapter, list]) => list.forEach(([name, steps]) => all.push({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, chapter, steps: steps.split('\n').map(STEP) }))); }
  const tabs = on => `<div class="seg learn-tabs"><button data-lt="lessons" class="${on === 'lessons' ? 'on' : ''}" aria-pressed="${on === 'lessons'}">Lessons</button><button data-lt="openings" class="${on === 'openings' ? 'on' : ''}" aria-pressed="${on === 'openings'}">Openings</button></div>`;
  const starsOf = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  function drawSide() {
    load(); const s = saved(), done = all.filter(l => s[l.id]).length, next = all.find(l => !s[l.id]); let h = '', chapter = '';
    for (const l of all) { if (l.chapter !== chapter) { chapter = l.chapter; h += `<div class="label">${chapter}</div>`; } h += `<button class="lesson ${at && at.l === l ? 'on' : ''}" data-lesson="${l.id}"><b>${l.name}</b><span class="stars ${s[l.id] ? 'got' : ''}" aria-label="${s[l.id] || 0} of 3 stars">${starsOf(Math.min(3, s[l.id] | 0))}</span></button>`; }
    $('learn-side').innerHTML = `${tabs('lessons')}<p class="moves-empty">${done} of ${all.length} done${next ? '' : '. You know it all!'}</p>${h}`;
  }
  function start() { load(); const s = saved(), l = all.find(x => !s[x.id]) || all[0]; open(l, 0, 0); }
  function open(l, i, slips) {
    at = { l, i, slips }; drawSide(); const s = l.steps[i], dots = `<span class="dots" aria-label="Step ${i + 1} of ${l.steps.length}">${l.steps.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join('')}</span>`, last = i === l.steps.length - 1;
    Task.open(s, t => { at.slips += t.slips; if (last) end(l, at.slips); }, { small: l.name, dots, next: last ? 'Next lesson' : 'Next' });
  }
  function end(l, slips) {
    const n = slips < 1 ? 3 : slips < 3 ? 2 : 1, s = saved(), first = !s[l.id]; if (n > (s[l.id] | 0)) { s[l.id] = n; store.set('chess-learn', s); }
    GS.result('chess-lesson', 1); if (first) GS.result('chess-lessons', Object.keys(s).length); GS.confetti(70); const t = $('task-text'), e = document.createElement('small'); e.textContent = `Lesson done: ${n} of 3 stars ${starsOf(n)}`; t.append(e); drawSide();
  }
  function next() { const { l, i, slips } = at; if (i < l.steps.length - 1) return open(l, i + 1, slips); const s = saved(), k = all.indexOf(l), n = all.slice(k + 1).find(x => !s[x.id]) || all.find(x => !s[x.id]) || all[(k + 1) % all.length]; open(n, 0, 0); }
  return { tabs, start, next, drawSide, pick: id => { load(); const l = all.find(x => x.id === id); if (l) { open(l, 0, 0); seeBoard(); } }, all: () => { load(); return all; } };
})();

// ---------- The three tabs: Play, Learn, Puzzles ----------
const Tabs = (() => {
  const asked = {}, need = f => asked[f] || (asked[f] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = no; document.body.append(s); }));
  async function go(tab, how) {
    const was = document.body.dataset.tab; document.body.dataset.tab = tab; $('tabs').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-pressed', b.dataset.tab === tab); });
    Train.quit(); $('overlay').classList.remove('show'); if (tab === 'play') { if (was !== 'play' || puzzle) { Task.close(); leavePuzzles(false); } return; }
    if (was === 'play' && !puzzle) save(); thinking = false;
    try { await need(tab === 'learn' ? 'lessons.js' : 'tactics.js'); } catch (e) { GS.toast('That did not load. Are you offline?'); return go('play'); }
    if (document.body.dataset.tab !== tab) return; if (tab === 'learn') { if (how === undefined || how === null) return Learn.start(); openings(how); } else Train.start(how);
  }
  function openings(sans) { need('openings.js').then(() => { if (document.body.dataset.tab === 'learn') Array.isArray(sans) ? Openings.explore(sans) : Openings.start(); }, () => GS.toast('That did not load. Are you offline?')); }
  const mark = tab => $('tabs').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-pressed', b.dataset.tab === tab); });
  function start() {
    $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); });
    $('task-row').addEventListener('click', e => { const b = e.target.closest('[data-task]'); if (!b) return; const k = b.dataset.task; if (k === 'hint') Task.help(); else if (k === 'again') Task.again(); else if (k === 'next') document.body.dataset.tab === 'learn' ? Learn.next() : Train.next(); });
    $('learn-side').addEventListener('click', e => { const t = e.target.closest('[data-lt]'); if (t) return t.dataset.lt === 'lessons' ? Learn.start() : openings(true); const b = e.target.closest('[data-lesson]'); if (b) Learn.pick(b.dataset.lesson); });
  }
  return { go, start, mark, now: () => document.body.dataset.tab };
})();
