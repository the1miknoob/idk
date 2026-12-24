// Daily goals and trophies. Three small goals a day (the same for everyone), a streak for finishing them, and trophies to collect.
// Games report every result through GS.best() in shared.js; this file remembers today's results and checks what they're worth.
// Everything stays in this browser: games-today, goals-done and trophies. Used by shared.js, the home page, Games and Trophies.
(function () {
  'use strict';
  const ROOT = new URL('../', document.currentScript.src).href;   // the site's home folder
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v != null && typeof v === typeof d && Array.isArray(v) === Array.isArray(d) ? v : d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayNo = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const num = k => read(k, 0);
  const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ✏️ EDIT: the goals, in three groups. Every day takes one from each: [game page, emoji, what to do, result it looks at, how much, 'less' if lower is better, how to show it]
  const POOL = [
    [
      ['games/reaction-lab/', '⚡', 'Average under 350 ms in the reaction test', 'reaction', 350, 'less', v => v + ' ms'],
      ['typing-test/', '⌨️', 'Type 30 words a minute', 'typing', 30, 0, v => v + ' wpm'],
      ['games/sky-hop/', '🎈', 'Score 6 in Sky Hop', 'skyhop', 6],
      ['games/reaction-lab/', '🔢', 'Remember a 6-digit number', 'memory', 6, 0, v => v + ' digits'],
      ['games/reaction-lab/', '🎯', 'Hit targets in under 800 ms each', 'aim', 800, 'less', v => v + ' ms'],
    ], [
      ['games/snake/', '🐍', 'Score 12 in Snake', 'snake', 12],
      ['games/2048/', '🔢', 'Score 2,500 in 2048', '2048', 2500],
      ['games/merge-drop/', '🪐', 'Score 1,000 in Merge Drop', 'mergedrop', 1000],
      ['games/night-swarm/', '🌙', 'Survive 2 minutes in Night Swarm', 'nightswarm', 120, 0, time],
      ['games/block-pop/', '🧩', 'Score 300 in Block Pop', 'blockpop', 300],
    ], [
      ['games/word-hunt/', '🔤', 'Solve a word in Word Hunt', 'word-solved', 1],
      ['games/chess/', '♟️', 'Win a game of chess against the computer', 'chess-won', 1],
      ['games/modified-chess/', '⚔️', 'Win a battle in Modified Chess', 'battle-won', 1],
      ['games/word-hunt/', '🔤', 'Solve a word in 4 guesses or fewer', 'word-guesses', 4, 'less', v => v + ' guesses'],
      ['games/chess/#puzzles', '🧩', 'Solve 3 chess puzzles', 'puzzle', 3],
    ],
  ];

  // ---------- today ----------
  function today() { const t = read('games-today', {}); return t.day === dayKey() && t.best && typeof t.best === 'object' ? t : { day: dayKey(), best: {} }; }
  function goals() {
    const n = dayNo(), t = today().best;
    const from = (group, step) => { const list = POOL[group], len = list.length; return list[(n * step + Math.floor(n / len)) % len]; };
    return [from(0, 1), from(1, 2), from(2, 3)].map(([page, emoji, text, id, need, less, show]) => {
      const got = t[id], done = Number.isFinite(got) && (less ? got <= need : got >= need);
      return { page, emoji, text, done, got: Number.isFinite(got) ? (show || (v => v.toLocaleString('en')))(got) : '', simple: need === 1 };
    });
  }
  function streak() {   // days in a row with all three done (today only counts once it's finished)
    const days = new Set(read('goals-done', [])), d = new Date(); let n = 0;
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
    while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  let talk = msg => { if (window.GS) GS.toast(msg, 3200); else if (window.SiteJump) SiteJump.toast(msg, 3600); }, queue = [], busy = false;
  function announce(msg) {   // one message after the other
    queue.push(msg); if (busy) return; busy = true;
    (function next() { const m = queue.shift(); if (!m) { busy = false; return; } talk(m); setTimeout(next, 3500); })();
  }
  // Called with every result. ids: 'snake-normal-walls' counts for 'snake' too
  function record(id, score, less) {
    if (!Number.isFinite(score)) return;
    const t = today(), before = goals().map(g => g.done);
    for (const k of new Set([id, /^(snake|typing)-/.test(id) ? id.split('-')[0] : id])) { const old = t.best[k]; if (!Number.isFinite(old) || (less ? score < old : score > old)) t.best[k] = score; }
    write('games-today', t);
    const now = goals(), n = now.filter(g => g.done).length;
    now.forEach((g, i) => { if (g.done && !before[i]) announce(`✅ Daily goal done! ${n} of 3`); });
    if (n === 3 && before.includes(false)) {
      const days = read('goals-done', []); if (!days.includes(dayKey())) { days.push(dayKey()); write('goals-done', days.slice(-400)); }
      const s = streak(); announce(s > 1 ? `🔥 All three goals: ${s} days in a row!` : '🎉 All three daily goals done!');
      if (window.GS) GS.confetti(120);
    }
    check();
    document.dispatchEvent(new Event('goalschange'));
  }

  // ---------- trophies ----------
  const wins = level => { const s = read('chess-stats', {})[level]; return s && Number.isFinite(s.w) ? s.w : 0; };
  const snakeBest = () => Math.max(0, ...['chill', 'normal', 'fast'].flatMap(a => ['walls', 'wrap'].map(b => num(`game-best-snake-${a}-${b}`))));
  const played = () => Object.keys(read('games-played', {})).length;
  const known = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('study-prog:')) n += Object.keys(read(k, {}).known || {}).length; } } catch (e) {} return n; };
  // a record where lower is better: how close you are, as a fraction
  const under = (k, goal) => { const v = num(k); return [v ? (v <= goal ? 1 : 0) : 0, 1]; };
  // ✏️ EDIT: [id, emoji, name, how to get it, your progress: [have, need]]
  const TROPHIES = [
    ['first', '🎮', 'Player one', 'Play your first game', () => [played(), 1]],
    ['five', '🕹️', 'All-rounder', 'Play 5 different games', () => [played(), 5]],
    ['explore', '🧭', 'Explorer', 'Open 12 different pages of the site', () => [read('site-visited', []).length, 12]],
    ['goal1', '✅', 'Goal getter', 'Finish all three daily goals', () => [read('goals-done', []).length, 1]],
    ['goal3', '🔥', 'On fire', 'Finish the daily goals 3 days in a row', () => [streak(), 3]],
    ['goal7', '🌋', 'Unstoppable', 'Finish the daily goals 7 days in a row', () => [streak(), 7]],
    ['2048', '🔢', 'The big one', 'Make the 2048 tile', () => [num('game-best-2048-tile'), 2048]],
    ['snake25', '🐍', 'Long snake', 'Score 25 in Snake', () => [snakeBest(), 25]],
    ['snake50', '🐉', 'Dragon', 'Score 50 in Snake', () => [snakeBest(), 50]],
    ['block', '🧩', 'Block star', 'Score 1,500 in Block Pop', () => [num('game-best-blockpop'), 1500]],
    ['merge', '🪐', 'Planet maker', 'Score 3,000 in Merge Drop', () => [num('game-best-mergedrop'), 3000]],
    ['hop', '🎈', 'High flyer', 'Score 25 in Sky Hop', () => [num('game-best-skyhop'), 25]],
    ['swarm5', '🌙', 'Night owl', 'Survive 5 minutes in Night Swarm', () => [num('game-best-nightswarm'), 300]],
    ['swarm10', '🌅', 'Sunrise', 'Survive the whole night in Night Swarm', () => [num('game-best-nightswarm'), 600]],
    ['react', '⚡', 'Lightning', 'Average 250 ms or less in the reaction test', () => under('game-best-reaction', 250)],
    ['memory', '🧠', 'Elephant', 'Remember a 10-digit number', () => [num('game-best-memory'), 10]],
    ['word3', '🔤', 'Wordsmith', 'Solve the daily word 3 days in a row', () => [num('game-best-wordhunt'), 3]],
    ['word10', '📖', 'Dictionary', 'Solve the daily word 10 days in a row', () => [num('game-best-wordhunt'), 10]],
    ['type50', '⌨️', 'Fast fingers', 'Type 50 words a minute', () => [num('game-best-typing'), 50]],
    ['chess1', '♟️', 'Checkmate', 'Beat the computer at chess', () => [['easy', 'medium', 'hard', 'expert'].reduce((s, l) => s + wins(l), 0), 1]],
    ['chess3', '👑', 'Grandmaster', 'Beat the hard computer at chess', () => [wins('hard') + wins('expert'), 1]],
    ['puzzle10', '🧩', 'Puzzler', 'Solve 10 chess puzzles', () => [read('chess-puzzles', []).length, 10]],
    ['battle1', '⚔️', 'General', 'Win a battle in Modified Chess', () => [num('game-best-chessvstanks'), 1]],
    ['battle5', '🎖️', 'War hero', 'Win battles in 5 different Modified Chess modes', () => [read('cvt-modes', []).length, 5]],
    ['study', '📚', 'Bookworm', 'Learn 50 flashcards in Study Buddy', () => [known(), 50]],
    ['armor', '🛡️', 'Tank buster', 'Destroy 5 targets in Armor Sim', () => [num('game-best-armor'), 5]],
  ];
  function trophies() {
    const have = read('trophies', {});
    return TROPHIES.map(([id, emoji, name, how, at]) => { let p = [0, 1]; try { p = at(); } catch (e) {} return { id, emoji, name, how, have: Math.min(p[0], p[1]), need: p[1], since: have[id] || '' }; });
  }
  function check(quiet) {   // hands out new trophies (once you have one, you keep it)
    const have = read('trophies', {}), fresh = trophies().filter(t => !t.since && t.have >= t.need);
    if (!fresh.length) return;
    for (const t of fresh) have[t.id] = dayKey();
    write('trophies', have);
    if (!quiet) for (const t of fresh.slice(0, 3)) announce(`🏆 New trophy: ${t.emoji} ${t.name}!`);
  }

  // ---------- the "Today" strip (home page and Games) ----------
  const css = `.goals { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; list-style: none; margin: 0; padding: 0; }
    .goals a { display: flex; align-items: center; gap: 12px; height: 100%; padding: 14px 16px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); color: var(--text); text-decoration: none; transition: border-color .15s, transform .15s; }
    .goals a:hover { border-color: var(--accent); transform: translateY(-2px); text-decoration: none; }
    .goals .g-e { font-size: 26px; line-height: 1; flex: none; }
    .goals .g-t { min-width: 0; flex: 1; font-weight: 600; font-size: 15px; line-height: 1.35; }
    .goals .g-t small { display: block; margin-top: 2px; font-weight: 400; font-size: 13px; color: var(--muted); }
    .goals .g-c { flex: none; width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--border); display: grid; place-items: center; font-size: 14px; font-weight: 700; color: #fff; }
    .goals .done .g-c { background: #1f8f56; border-color: #1f8f56; }
    .goals .done .g-t b { font-weight: 600; opacity: .75; }
    .goals-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 16px; margin-bottom: 14px; }
    .goals-head h2 { margin: 0; } .goals-head p { color: var(--muted); font-size: 15px; margin: 0; } .goals-head a { font-weight: 600; }
    @media (max-width: 760px) { .goals { grid-template-columns: minmax(0, 1fr); gap: 8px; } .goals a { padding: 11px 14px; } }`;
  function render(el) {
    if (!document.getElementById('goals-css')) { const s = document.createElement('style'); s.id = 'goals-css'; s.textContent = css; document.head.appendChild(s); }
    const draw = () => {
      const list = goals(), n = list.filter(g => g.done).length, s = streak(), t = trophies(), have = t.filter(x => x.since).length;
      el.innerHTML = `<div class="goals-head"><h2>🎯 Today's goals</h2><p>${n === 3 ? 'All done. New ones tomorrow!' : `${n} of 3 done`}${s ? ` · 🔥 ${s} day${s === 1 ? '' : 's'} in a row` : ''} · <a href="${ROOT}games/trophies/">🏆 ${have} of ${t.length} trophies</a></p></div>
        <ul class="goals">${list.map(g => `<li><a class="${g.done ? 'done' : ''}" href="${ROOT}${g.page}"><span class="g-e" aria-hidden="true">${g.emoji}</span><span class="g-t"><b>${g.text}</b><small>${g.done ? (g.simple ? 'Done!' : `Done with ${g.got}`) : g.got && !g.simple ? `Best today: ${g.got}` : 'Tap to play'}</small></span><span class="g-c" aria-hidden="true">${g.done ? '✓' : ''}</span></a></li>`).join('')}</ul>`;
    };
    draw();
    document.addEventListener('goalschange', draw); addEventListener('storage', e => { if (/^(games-today|goals-done|trophies)$/.test(e.key || '')) draw(); }); addEventListener('pageshow', e => { if (e.persisted) draw(); });
  }
  window.Goals = { goals, streak, record, trophies, check, render, root: ROOT };
})();
