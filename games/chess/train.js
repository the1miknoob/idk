// Puzzles that fit you: a puzzle rating, themes, a rush against the clock, and the ones you missed come back later.
// The puzzles: PUZZLES (puzzles.js: checkmates) and TACTICS (tactics.js: one move wins), all checked by the chess brain.
'use strict';
const Train = (() => {
  const THEMES = [['fork', 'Fork'], ['pin', 'Pin'], ['skewer', 'Skewer'], ['open', 'Hidden attack'], ['m1', 'Mate in 1'], ['m2', 'Mate in 2'], ['mate', 'Mate in 3'], ['back', 'Last row'], ['free', 'Take it'], ['promote', 'New queen']];
  const NAMES = { ...Object.fromEntries(THEMES), up: 'Take it', take: 'Take it', check: 'Strong check', attack: 'Attack', guard: 'Attack and defend', save: 'Attack and defend', quiet: 'Quiet move' };
  // ✏️ EDIT: the rush: seconds, mistakes you may make, first rating and how much harder every next puzzle is
  const RUSH = { seconds: 180, lives: 3, from: 380, step: 45 };
  let all = null, mode = 'fit', theme = '', cur = null, last = [], rush = null, clock = 0;
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, num = (n, d) => Number.isFinite(n) ? n : d;
  const me = () => { const m = obj(store.get('chess-train', {})); return { r: num(m.r, 600), n: num(m.n, 0), ok: num(m.ok, 0), seen: obj(m.seen), th: obj(m.th), late: (Array.isArray(m.late) ? m.late : []).filter(x => Array.isArray(x) && x.length > 2) }; }, put = m => store.set('chess-train', m);
  const any = l => l[Math.floor(Math.random() * l.length)];
  function load() {
    if (all) return; all = [];
    PUZZLES.forEach(([n, fen], k) => { const men = fen.split(' ')[0].replace(/[^a-z]/gi, '').length; all.push({ id: k, r: n === 1 ? 380 + men * 13 : 820 + men * 17, t: 'm' + n, kind: 'force', n, fen }); });
    (typeof TACTICS === 'undefined' ? [] : TACTICS).forEach(([r, t, fen, line]) => all.push({ id: fen.split(' ')[0], r, t, kind: 'do', goal: line, fen }));
  }
  const byId = id => all.find(p => p.id === id), is = (p, t) => p.t === t || (t === 'free' && (p.t === 'up' || p.t === 'take'));
  const due = m => m.late.filter(x => x[1] <= today() && byId(x[0]));
  function near(list, r, m) {   // one close to this rating that you haven't had (or not for long)
    const fresh = list.filter(p => !m.seen[p.id] && !last.includes(p.id)), from = (fresh.length ? fresh : list.filter(p => !last.includes(p.id))).sort((a, b) => Math.abs(a.r - r) - Math.abs(b.r - r)); return any(from.slice(0, 10)) || list[0];
  }
  function choose() {
    const m = me(), late = due(m).filter(x => !last.includes(x[0]));
    if (mode === 'daily') { mode = 'fit'; const k = today() % PUZZLES.length; if (!solved().includes(k)) return { ...byId(k), daily: true }; }
    if (mode === 'late') { if (late.length) return byId(late[0][0]); mode = 'fit'; GS.toast('All caught up!'); }
    if (mode === 'theme') return near(all.filter(p => is(p, theme)), m.r, m);
    if (mode === 'fit' && late.length && m.n % 5 === 4) return byId(late[0][0]);
    return near(all, mode === 'rush' ? RUSH.from + rush.n * RUSH.step + Math.random() * 60 : m.r + 10, mode === 'rush' ? { seen: {} } : m);
  }
  function next() {
    load(); cur = choose(); if (!cur) return; last.unshift(cur.id); last.length = Math.min(last.length, 12); const white = cur.fen.split(' ')[1] === 'w' ? 'White' : 'Black', p = cur;
    const text = p.kind === 'force' ? `${white} to move. Checkmate in ${p.n}!` : p.t === 'mate' ? `${white} to move. Checkmate in 3!` : `${white} to move. Find the best move.`;
    Task.open({ kind: p.kind, fen: p.fen, goal: p.goal || '', n: p.n, text, good: NAMES[p.t] + '! ' + any(['Well seen.', 'Great move.', 'Exactly.', 'You found it.']) }, done, { small: rush ? '' : `${p.daily ? 'Puzzle of the day' : mode === 'late' ? 'One you missed' : mode === 'theme' ? NAMES[theme] : 'Puzzle'}, level ${p.r}`, extra: rush ? '<span class="rushbar" id="rushbar"></span>' : '', next: 'Next puzzle', onSlip: slip });
    if (rush) { const h = $('task-row').querySelector('[data-task=hint]'); if (h) h.remove(); drawClock(); } else drawSide();
  }
  function score(good) {   // your puzzle rating: only the first try counts
    if (cur.scored) return; cur = { ...cur, scored: true }; const m = me(), late = m.late.find(x => x[0] === cur.id), was = m.r, k = m.n < 10 ? 60 : m.n < 30 ? 36 : 20;
    m.r = Math.max(200, Math.round(m.r + k * ((good ? 1 : 0) - ChessPeople.chance(m.r, cur.r)))); m.n++; if (good) m.ok++; m.seen[cur.id] = 1; const keys = Object.keys(m.seen); if (keys.length > 900) keys.slice(0, 200).forEach(x => delete m.seen[x]);
    const t = m.th[cur.t] = m.th[cur.t] || [0, 0]; t[1]++; if (good) t[0]++;
    if (!good) { if (late) { late[1] = today(); late[2] = 0; } else m.late.push([cur.id, today(), 0]); m.late = m.late.slice(-60); }   // missed: it comes back today, then after 1, 3 and 7 days
    else if (late) { late[2]++; if (late[2] > 3) m.late = m.late.filter(x => x !== late); else late[1] = today() + [0, 1, 3, 7][late[2]]; }
    put(m); cur.change = m.r - was; if (good) GS.best('chess-puzzle-rating', m.r);
  }
  function slip(t) { if (!rush) return score(false); rush.miss++; if (rush.miss >= RUSH.lives) return stop(); t.done = true; setTimeout(() => { if (rush && puzzle === t) next(); }, 450); }
  function done(t) {
    if (t.helped && !rush) score(false); const list = solved(); if (!list.includes(cur.id)) { list.push(cur.id); store.set('chess-puzzles', list); }
    GS.result('puzzle', (store.get('games-today', {}).best || {}).puzzle + 1 || 1);
    if (rush) { rush.n++; drawClock(); setTimeout(() => { if (rush && puzzle === t) next(); }, 380); return; }
    score(!t.slips); const d = cur.change; if (d) { const s = document.createElement('small'); s.textContent = `Your puzzle rating: ${me().r} (${d > 0 ? '+' : ''}${d})`; $('task-text').append(s); } drawSide();
  }
  // ---------- The rush ----------
  function startRush() { load(); mode = 'rush'; rush = { n: 0, miss: 0, left: RUSH.seconds }; $('overlay').classList.remove('show'); GS.played('chess-rush'); let t = performance.now(); clearInterval(clock); clock = setInterval(() => { const now = performance.now(); if (!document.hidden && rush) { rush.left -= Math.min(1, (now - t) / 1000); if (rush.left <= 0) stop(); else drawClock(); } t = now; }, 200); next(); drawSide(); }
  function drawClock() { const b = $('rushbar'); if (!b || !rush) return; const s = Math.ceil(rush.left), h = `<span class="${s < 21 ? 'hot' : ''}">⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span><span>✓ ${rush.n}</span><span class="${rush.miss ? 'hot' : ''}">✕ ${rush.miss} of ${RUSH.lives}</span>`; if (b.shows !== h) { b.innerHTML = h; b.shows = h; } }
  function stop() {
    const n = rush.n, why = rush.left <= 0 ? 'Time is up.' : 'Three mistakes.'; rush = null; clearInterval(clock); mode = 'fit'; if (puzzle) puzzle.done = true; render(); const b = GS.best('chess-rush', n); GS.shareText = () => `I solved ${n} chess puzzles in 3 minutes`; if (b.isNew && n) GS.confetti(80); GS.sfx(n ? 'win' : 'lose');
    $('overlay-box').innerHTML = `<div class="over-face">${ChessPeople.face('bit', n > 7 ? 'happy' : 'ok')}</div><h2>${n} solved</h2><p>${why} ${b.isNew && n ? 'That is your new best!' : `Your best: ${b.best}.`}</p><div class="row two"><button class="btn gold" id="rush-again">Again</button><button class="btn" id="look">Normal puzzles</button></div>`;
    $('overlay').classList.add('show'); $('rush-again').onclick = startRush; $('look').onclick = () => { $('overlay').classList.remove('show'); next(); }; $('rush-again').focus({ preventScroll: true }); $('task-row').innerHTML = ''; drawSide(); GS.say(`${n} solved. ${why}`);
  }
  const quit = () => { if (rush) { rush = null; clearInterval(clock); mode = 'fit'; } };
  function drawSide() {
    load(); const m = me(), l = due(m).length, best = GS.best('chess-rush') || 0;
    $('train-side').innerHTML = `<div class="status">Puzzles</div><div class="pz-top"><span class="chip"><small>Your rating</small><b>${m.r}</b></span><span class="chip"><small>Solved</small><b>${solved().length}</b></span></div>
      <button class="big-key ${mode === 'fit' && !rush ? 'on' : ''}" data-pz="fit"><span class="ic">🎯</span><span><b>Just right for you</b><small>They get harder when you get better</small></span></button>
      <button class="big-key ${rush ? 'on' : ''}" data-pz="rush"><span class="ic">⏱</span><span><b>Rush</b><small>3 minutes, 3 mistakes. Best: ${best}</small></span></button>
      ${l ? `<button class="big-key ${mode === 'late' ? 'on' : ''}" data-pz="late"><span class="ic">↺</span><span><b>Try again: ${l}</b><small>Puzzles you missed come back here</small></span></button>` : ''}
      <div class="label">Practice one trick</div><div class="pz-themes">${THEMES.filter(([t]) => all.filter(p => is(p, t)).length > 5).map(([t, n]) => `<button class="lesson ${mode === 'theme' && theme === t ? 'on' : ''}" data-pz="${t}"><b>${n}</b></button>`).join('')}</div>`;
  }
  $('train-side').addEventListener('click', e => { const b = e.target.closest('[data-pz]'); if (!b) return; const k = b.dataset.pz; quit(); if (k === 'rush') startRush(); else { mode = k === 'fit' || k === 'late' ? k : 'theme'; theme = k; next(); } seeBoard(); });
  return { start: how => { quit(); mode = how === 'daily' ? 'daily' : 'fit'; if (how === 'rush') startRush(); else next(); }, next, quit, get rush() { return rush; } };
})();
