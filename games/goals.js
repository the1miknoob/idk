// Daily goals and trophies. Three small goals a day (the same for everyone), a streak for finishing them
// (missing one day a week doesn't break it), and trophies to collect.
// Games report every result through GS.best() in shared.js; this file remembers today's results and checks what they're worth.
// Everything stays in this browser: games-today, goals-done, games-days and trophies. Used by shared.js, the home page, Games and Trophies.
(function () {
  'use strict';
  const ROOT = new URL('../', document.currentScript.src).href;   // the site's home folder
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v != null && typeof v === typeof d && Array.isArray(v) === Array.isArray(d) ? v : d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayNo = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const num = k => read(k, 0);
  const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ✏️ EDIT: the goals, in three groups. Every day takes one from each. A new game gets one line in the group that fits, at the end:
  // [game page, emoji, what to do, result it looks at (the id in GS.best() or GS.result()), how much, 'less' if lower is better, how to show it]
  const POOL = [
    [   // quick ones
      ['search/', '🧮', 'Use 3 kinds of instant answers in Seek (try “days until summer”)', 'seek-kinds', 3],
      ['world-watch/', '🌍', 'Fly through the day in World Watch', 'world-watch-day', 1],
      ['games/sky-hop/', '🗺', 'Finish a level in Sky Hop', 'skyhop-level', 1],
      ['spin-wheel/', '🏁', 'Watch a marble race to the end', 'wheel-race', 1],
      ['armor-sim/', '🛡️', 'Make a shell bounce off in Tank Armor Sim', 'armor-bounce', 1],
      ['games/reaction-lab/', '⚡', 'Do the 60-second check in Reaction Lab', 'lab-checked', 1],
      ['dashboard/', '✅', 'Tick off 3 tasks on your Dashboard', 'dash-ticked', 3],
      ['pencil-case/', '🧮', 'Work something out with the calculator in Pencil Case', 'pencil-case-calc', 1],
      ['music-player/', '🌧', 'Listen to rain or calm music for 5 minutes', 'music-sounds', 5],
      ['games/reaction-lab/', '⚡', 'Average under 350 ms in the reaction test', 'reaction', 350, 'less', v => v + ' ms'],
      ['typing-test/', '⌨️', 'Type 30 words a minute', 'typing', 30, 0, v => v + ' wpm'],
      ['games/sky-hop/', '🎈', 'Score 6 in Sky Hop', 'skyhop', 6],
      ['games/reaction-lab/', '🔢', 'Remember a 6-digit number', 'memory', 6, 0, v => v + ' digits'],
      ['games/reaction-lab/', '🎯', 'Hit targets in under 800 ms each', 'aim', 800, 'less', v => v + ' ms'],
      ['games/flaglands/', '⭐', 'Win a Flaglands mission with all 3 stars', 'flaglands-stars', 3],
      ['evolve/', '🏆', 'Win a star in a Wobblings task', 'evolve-task', 1],
      ['beat-bakery/', '🎵', 'Make a beat and save or share it', 'beat-bakery-saved', 1],
      ['games/puzzle-pad/', '🧠', 'Solve 2 of today’s puzzles in Puzzle Pad', 'puzzle-pad-day', 2],
      ['circuits/', '💡', 'Solve a level in Lamp to Laptop', 'circuits-won', 1],
      ['games/songfall/', '🎵', 'Play a song to the end in Songfall', 'songfall-done', 1],
      ['teach-nib/', '🤖', 'Teach Nib two things, and let it guess your drawing right', 'teach-nib-right', 1],
      ['games/blocktrack/', '🎯', 'Do 3 tasks on the range in Blocktrack', 'blocktrack-range', 3],
      ['games/muddy-eleven/', '👟', 'Play the match of the day in Muddy Eleven', 'muddy-daily', 1],
      ['games/tumble-works/', '📅', 'Solve the daily puzzle in Tumble Works', 'tumble-daily', 1],
      ['games/who-took-it/', '🔎', 'Find a thief in Who Took It', 'took-won', 1],
      ['landia/', '🌍', 'Ask about 5 things in a world of Landia', 'landia-ask', 5],
    ], [   // a round of a game
      ['world-watch/', '🎯', 'Get 600 points in a map quiz in World Watch', 'world-watch-quiz', 600],
      ['games/sky-hop/', '📅', 'Fly through 5 gates in today\'s Sky Hop flight', 'skyhop-day', 5],
      ['spin-wheel/', '🎲', 'Use 3 different tools in Spin the Wheel', 'wheel-tools', 3],
      ['armor-sim/', '🧪', 'Do 3 experiments in Tank Armor Sim', 'armor-exp', 3],
      ['games/reaction-lab/', '🧠', 'Try 4 different tests in Reaction Lab', 'lab-tests', 4],
      ['tier-list/', '⚖', 'Finish a tier list with "A or B?"', 'tier-ab', 1],
      ['tier-list/', '🏆', 'Find the winner of a knockout in the Tier List Maker', 'tier-cup', 1],
      ['typing-test/', '🎓', 'Finish a typing lesson', 'typelesson', 1],
      ['games/night-swarm/', '💥', 'Pop 500 enemies in one night in Night Swarm', 'swarm-popped', 500],
      ['dashboard/', '🕒', 'Plan 3 blocks of time in the day plan of your Dashboard', 'dash-planned', 3],
      ['games/2048/', '🗺', 'Win a level in 2048', '2048-level', 1],
      ['games/2048/', '📅', 'Finish the daily board in 2048', '2048-daily', 1],
      ['games/merge-drop/', '🗺', 'Win a level in Merge Drop', 'mergedrop-level', 1],
      ['games/merge-drop/', '📅', 'Play the daily drop in Merge Drop', 'mergedrop-daily', 1],
      ['games/flipway/', '🌀', 'Win a level in Flipway', 'flipway-won', 1],
      ['games/board-bench/', '🎲', 'Win a game in Board Bench', 'bench-won', 1],
      ['games/pocket-brigade/', '🃏', 'Beat an elite in Pocket Brigade', 'pocket-brigade-elite', 1],
      ['music-player/', '🎚', 'Mix two songs in the DJ mode', 'music-mix', 1],
      ['games/snake/', '🐍', 'Score 12 in Snake', 'snake', 12],
      ['games/snake/', '⚔', 'Win an arena in Snake', 'snk-win', 1],
      ['games/snake/', '🧩', 'Solve a puzzle in Snake', 'snk-solve', 1],
      ['games/2048/', '🔢', 'Score 2,500 in 2048', '2048', 2500],
      ['games/merge-drop/', '🪐', 'Score 1,000 in Merge Drop', 'mergedrop', 1000],
      ['games/night-swarm/', '🌙', 'Survive 2 minutes in Night Swarm', 'nightswarm', 120, 0, time],
      ['games/block-pop/', '🧩', 'Score 1,000 in Block Pop', 'blockpop', 1000],
      ['games/block-pop/#adventure', '🗺', 'Win a level in Block Pop', 'blockpop-level', 1],
      ['games/block-pop/#daily', '📅', 'Solve a puzzle of the day in Block Pop', 'blockpop-daily', 1],
      ['games/rattle-rally/', '🚗', 'Finish a track in Rattle Rally', 'rattle-rally-won', 1],
      ['games/rattle-rally/', '♾', 'Drive 400 m on the endless road in Rattle Rally', 'rattle-rally', 400, 0, v => v + ' m'],
      ['games/hold-the-road/', '📅', 'Play a daily battle in Hold the Road', 'hold-daily', 1],
      ['chunkworks/', '🏃', 'Walk around in your own Chunkworks world', 'chunk-walk', 1],
      ['games/crumbs/', '📖', 'Find 10 things in the Crumbs book', 'crumbs-found', 10],
      ['games/plug-dash/', '🏃', 'Finish 5 levels in Plug Dash', 'plug-dash-levels', 5],
      ['code/', '💻', 'Finish 3 levels in Code with Bix', 'code-day', 3],
      ['games/blockford/', '🏙', 'Grow a town to 150 people in Blockford', 'blockford', 150],
      ['games/bot-burst/', '🤖', 'Finish wave 3 in Bot Burst', 'bot-burst-wave', 3],
      ['games/beltyard/', '🏭', 'Solve 3 puzzles in Beltyard', 'beltyard-solved', 3],
      ['games/flaglands/', '🚩', 'Win a battle in Flaglands', 'flaglands-won', 1],
      ['games/blockwing/', '✈', 'Win a mission in Blockwing', 'blockwing-won', 1],
      ['rocket-yard/', '🚀', 'Win a mission in Rocket Yard', 'rocket-yard-won', 1],
      ['games/card-corner/', '🃏', 'Win any card game in Card Corner', 'card-won', 1],
      ['evolve/', '🐾', 'Draw a creature in Wobblings and let it learn', 'evolve-draw', 1],
      ['games/wobble-cup/', '🏆', 'Win a match against a bot in Wobble Cup', 'wobble-win', 1],
      ['games/puzzle-pad/', '🧠', 'Solve 3 puzzles in Puzzle Pad in one day', 'puzzle-pad-solved', 3],
      ['games/flipway/', '🌀', 'Get 300 m far on the Flipway road of the day', 'flipway-day', 300],
      ['games/songfall/', '⭐', 'Get 3 stars for a song in Songfall', 'songfall-three', 1],
      ['pixel-patch/', '🎨', 'Finish a picture by numbers in Pixel Patch', 'pixel-patch-number', 1],
      ['games/quizberry/', '🧠', 'Get 7 of 10 right in Quizberry', 'quizberry-ten', 7],
      ['games/golfloat/', '🚩', 'Get a hole in one in Golfloat', 'golfloat-ace', 1],
      ['games/blocktrack/', '🪖', 'Win a battle in Blocktrack', 'blocktrack-won', 1],
      ['games/muddy-eleven/', '👟', 'Win a match in Muddy Eleven', 'muddy-win', 1],
      ['games/tumble-works/', '⚙', 'Win a level in Tumble Works', 'tumble-won', 1],
      ['games/who-took-it/', '📝', 'Collect 6 notes in a story in Who Took It', 'took-notes', 6],
      ['games/twenty-down/', '🪜', 'Reach floor 3 in Twenty Down', 'twenty-down-floor', 3],
      ['landia/', '⛰', 'Paint 3 strokes of land, water or mountains in Landia', 'landia-paint', 3],
      ['games/blocktide/', '🚢', 'Win a battle in Blocktide', 'blocktide-won', 1],
      ['games/wildglow/', '💡', 'Wake the old lamp in Wildglow', 'wildglow-lamps', 1],
      ['worlds/', '🪐', 'Get 3 of 5 right in the Jar of Worlds quiz', 'worlds-quiz', 3],
    ], [   // something to think about, or a bit longer
      ['typing-test/', '🤖', 'Beat a boss in Falling words', 'typeboss', 1],
      ['games/night-swarm/', '✨', 'Evolve a weapon in Night Swarm', 'swarm-evo', 1],
      ['pencil-case/', '⚖', 'Type an equation in Pencil Case and see the steps', 'pencil-case-solve', 1],
      ['games/board-bench/#daily', '🧩', 'Solve "Win in 3" in Board Bench', 'bench-daily', 1],
      ['circuits/', '🧩', 'Make your own chip in Lamp to Laptop', 'circuits-chip', 1],
      ['games/pocket-brigade/', '👑', 'Beat a boss in Pocket Brigade', 'pocket-brigade-boss', 1],
      ['games/word-hunt/', '🔤', 'Solve a word in Word Hunt', 'word-solved', 1],
      ['games/word-hunt/', '🔤', 'Finish 3 of today\'s word games', 'word-set', 3],
      ['games/word-hunt/', '🎁', 'Make a word for a friend', 'word-friend', 1],
      ['games/chess/', '♟️', 'Win a game of chess against the computer', 'chess-won', 1],
      ['study/', '🧠', 'Finish a round of Learn in Study Buddy', 'study-round', 1],
      ['study/', '📋', 'Hand in a practice test in Study Buddy', 'study-test', 1],
      ['games/chess/#learn', '🎓', 'Finish a chess lesson', 'chess-lesson', 1],
      ['games/chess/#rush', '⏱', 'Solve 5 chess puzzles in one rush', 'chess-rush', 5],
      ['games/chess/', '💥', 'Win a fun kind of chess (More ways to play)', 'chess-kind', 1],
      ['games/chess/#openings', '📖', 'Learn a chess opening by heart', 'chess-opening', 1],
      ['games/modified-chess/', '⚔️', 'Win a battle in Modified Chess', 'battle-won', 1],
      ['games/modified-chess/', '🗺', 'Win a mission in the Modified Chess campaign', 'mc-mission', 1],
      ['games/modified-chess/#day', '📅', 'Win the battle of the day in Modified Chess', 'mc-day', 1],
      ['games/modified-chess/', '🏰', 'Win a ready-made or self-made battle in Modified Chess', 'own-won', 1],
      ['games/modified-chess/', '🔧', 'Build your own battle in Modified Chess and play it', 'own-built', 1],
      ['games/word-hunt/', '🔤', 'Solve a word in 4 guesses or fewer', 'word-guesses', 4, 'less', v => v + ' guesses'],
      ['games/chess/#puzzles', '🧩', 'Solve 3 chess puzzles', 'puzzle', 3],
      ['games/hold-the-road/', '🏰', 'Win a map in Hold the Road', 'hold-won', 1],
      ['games/orefront/', '🪖', 'Win a mission in Orefront', 'orefront-miss', 1],
      ['games/plug-dash/', '🔨', 'Build a level in Plug Dash and finish it', 'plug-dash-built', 1],
      ['code/', '🧰', 'Change an example in the workshop of Code with Bix and run it', 'code-own', 1],
      ['games/blockford/', '⭐', 'Win a star in Blockford', 'blockford-star', 1],
      ['games/beltyard/', '🏭', 'Reach the goal Gears in Beltyard', 'beltyard', 4],
      ['games/blockwing/', '⏱', 'Finish a ring race in Blockwing', 'blockwing-race', 1],
      ['rocket-yard/', '📅', 'Fly the mission of the day in Rocket Yard', 'rocket-yard-daily', 1],
      ['games/card-corner/', '📅', 'Win the deal of the day in Card Corner', 'card-day', 1],
      ['beat-bakery/', '🎛', 'Finish a lesson in Beat Bakery', 'beat-bakery-lesson', 1],
      ['games/wobble-cup/', '🎯', 'Get 400 points in a Wobble Cup solo run', 'wobble-cup', 400],
      ['pixel-patch/', '📅', 'Fill the tiny canvas of the day in Pixel Patch', 'pixel-patch-day', 1],
      ['games/quizberry/', '📅', 'Finish the daily quiz in Quizberry', 'quizberry-daily', 1],
      ['games/golfloat/', '📅', "Finish today's course in Golfloat", 'golfloat-day', 1],
      ['teach-nib/', '🎮', 'Help Nib learn the way through a maze', 'teach-nib-maze', 1],
      ['games/twenty-down/', '🪜', 'Beat a boss in Twenty Down', 'twenty-down-boss', 1],
      ['games/hammock-isle/', '🌴', 'Reach 6 goals in Hammock Isle', 'hammock-isle', 6],
      ['games/blocktide/', '🎯', 'Do 3 lessons of the shooting school in Blocktide', 'blocktide-school', 3],
      ['games/wildglow/', '🌙', 'Get through the first night in Wildglow', 'wildglow-night', 1],
      ['worlds/', '🔮', 'Make 3 guesses in Jar of Worlds', 'worlds-day', 3],
    ],
  ];

  // ---------- today ----------
  function today() { const t = read('games-today', {}); return t.day === dayKey() && t.best && typeof t.best === 'object' ? t : { day: dayKey(), best: {} }; }
  const nameOf = g => `${g[0]}|${g[3]}|${g[4]}`, done = ([, , , id, need, less], best) => Number.isFinite(best[id]) && (less ? best[id] <= need : best[id] >= need);
  const away = page => { const n = navigator.onLine === false && read('site-offline', {}); return !!n && Array.isArray(n.pages) && !n.pages.includes(page); };   // (no internet, and that page isn't saved yet)
  // Today's three. Once you've played, they're written down, so new games on the site don't change them halfway through the day.
  // Never two for the same page, and without internet only pages that work without it.
  function picks(t = today()) {
    const n = dayNo(), used = new Set(), was = Array.isArray(t.goals) ? t.goals : [];
    return POOL.map((list, i) => {
      const len = list.length, saved = list.findIndex(g => nameOf(g) === was[i]), from = saved >= 0 ? saved : (n * (i + 1) + Math.floor(n / len)) % len, page = g => g[0].split('#')[0];
      const go = list.map((_, k) => list[(from + k) % len]).find(g => !used.has(page(g)) && (!away(page(g)) || done(g, t.best))) || list[from];
      used.add(page(go)); return go;
    });
  }
  function goals() {
    const t = today();
    return picks(t).map(g => { const [page, emoji, text, id, need, , show] = g, got = t.best[id]; return { page, emoji, text, done: done(g, t.best), got: Number.isFinite(got) ? (show || (v => v.toLocaleString('en')))(got) : '', simple: need === 1 }; });
  }
  // Days in a row with all three done. Today only counts once it's finished, and one day off a week is fine: life happens.
  function week() {   // the last 7 days, oldest first: 'done', 'off' (a day off that didn't break your streak), 'missed' or 'today'; and the streak
    const done = new Set(read('goals-done', [])), d = new Date(), at = new Map(); let n = 0, since = 7, gap = '';
    if (!done.has(dayKey(d))) { at.set(dayKey(d), 'today'); d.setDate(d.getDate() - 1); }
    for (;;) {
      const k = dayKey(d);
      if (done.has(k)) { if (gap) { at.set(gap, 'off'); gap = ''; since = 1; } else since++; n++; at.set(k, 'done'); }
      else if (gap || since < 7) break; else gap = k;
      d.setDate(d.getDate() - 1);
    }
    const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() - 6 + i); return { name: x.toLocaleDateString(undefined, { weekday: 'short' }), is: at.get(dayKey(x)) || (done.has(dayKey(x)) ? 'done' : 'missed') }; });
    return { n, days };
  }
  const streak = () => week().n;
  let talk = msg => { if (window.GS) GS.toast(msg, 3200); else if (window.SiteJump) SiteJump.toast(msg, 3600); }, queue = [], busy = false;
  function announce(msg) {   // one message after the other
    queue.push(msg); if (busy) return; busy = true;
    (function next() { const m = queue.shift(); if (!m) { busy = false; return; } talk(m); setTimeout(next, 3500); })();
  }
  function playDay() {   // which days you've played on
    const days = read('games-days', []); if (days.includes(dayKey())) return;
    days.push(dayKey()); write('games-days', days.slice(-80));
  }
  // Called with every result. ids: 'snake-normal-walls' counts for 'snake' too (games with "modes: true" in their line in site.js)
  function record(id, score, less) {
    if (!Number.isFinite(score)) return;
    playDay();
    const t = today(), list = picks(t), before = list.map(g => done(g, t.best)), group = all().find(g => g.modes && String(id).startsWith(g.id + '-'));
    for (const k of new Set([id, group ? group.id : /^(snake|typing)-/.test(id) ? id.split('-')[0] : id])) { const old = t.best[k]; if (!Number.isFinite(old) || (less ? score < old : score > old)) t.best[k] = score; }
    t.goals = list.map(nameOf); write('games-today', t);
    const now = list.map(g => done(g, t.best)), n = now.filter(Boolean).length;
    now.forEach((d, i) => { if (d && !before[i]) announce(`✅ Daily goal done! ${n} of 3`); });
    if (n === 3 && before.includes(false)) {
      const days = read('goals-done', []); if (!days.includes(dayKey())) { days.push(dayKey()); write('goals-done', days.slice(-400)); }
      const s = streak(); announce(s > 1 ? `🔥 All three goals: a ${s}-day streak!` : '🎉 All three daily goals done!');
      if (window.GS) GS.confetti(120);
    }
    check();
    document.dispatchEvent(new Event('goalschange'));
  }

  // ---------- your best scores (the Games page, Trophies). How a game writes its score is in its line in GAMES, in site.js ----------
  const all = () => window.SiteJump && SiteJump.games || [], S = () => window.SiteJump;   // (on a game's own page site.js can arrive a moment later)
  const wins = level => { const s = read('chess-stats', {})[level]; return s && Number.isFinite(s.w) ? s.w : 0; };
  const allWins = () => Object.keys(read('chess-stats', {})).reduce((n, l) => n + wins(l), 0);
  function bestOf(g) {   // the number, or 0
    if (!g.modes) return Math.max(0, num('game-best-' + g.id));
    const found = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(`game-best-${g.id}-`) && num(k) > 0) found.push(num(k)); } } catch (e) {}
    return found.length ? Math.max(...(g.less ? found.map(v => -v) : found)) * (g.less ? -1 : 1) : 0;
  }
  function score(g) {   // as text: '1,234', 'Streak: 3', '12 wins'… ('' when there's none yet)
    if (g.id === 'chess') { const n = allWins(); return n ? `${n} win${n === 1 ? '' : 's'}` : ''; }
    const v = bestOf(g); return v ? (g.best ? g.best + ': ' : '') + (g.fmt || (n => n.toLocaleString('en')))(v) : '';
  }
  function best(g) {   // for a game's door
    const game = g.id === 'chess' ? read('chess-game', {}) : {}; if (Array.isArray(game.moves) && game.moves.length && !game.over) return '▶ Your game is waiting';
    const t = score(g); return t && `🏆 ${g.best || g.id === 'chess' ? '' : 'Best: '}${t}`;
  }
  const plays = g => { const n = read('games-played', {})[g.playKey || g.id]; return Number.isFinite(n) ? n : 0; };

  // ---------- trophies ----------
  const snakeBest = () => bestOf({ id: 'snake', modes: true });
  const played = () => Object.keys(read('games-played', {})).length;
  const daysPlayed = () => [...new Set([...read('games-days', []), ...read('goals-done', [])])].filter(d => /^\d{4}-\d\d-\d\d$/.test(d));
  const filled = k => { try { const v = JSON.parse(localStorage.getItem(k)); return !!v && typeof v === 'object' && Object.keys(v).length > 0; } catch (e) { return false; } };
  const made = () => num('games-made') > 0 || ['wheel-lists', 'tierlists', 'armor-vehicles', 'armor-projectiles'].some(filled) || Object.keys(read('tierlist', {}).items || {}).length > 2 || read('study-index', []).some(s => s && s.lang === 'own');
  const known = () => { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('study-prog:')) n += Object.keys(read(k, {}).known || {}).length; } } catch (e) {} return n; };
  // a record where lower is better: how close you are, as a fraction
  const under = (k, goal) => { const v = num(k); return [v ? (v <= goal ? 1 : 0) : 0, 1]; };
  // ✏️ EDIT: [id, emoji, name, how to get it, your progress: [have, need], the page where you can win it, and if it's only for a big site: when it's there]
  // New ones go at the end. Never change an id: that's how a browser remembers who won what.
  const TROPHIES = [
    ['first', '🎮', 'Player one', 'Play your first game', () => [played(), 1], 'games/'],
    ['five', '🕹️', 'All-rounder', 'Play 5 different games', () => [played(), 5], 'games/'],
    ['explore', '🧭', 'Explorer', 'Open 12 different pages of the site', () => [read('site-visited', []).length, 12], ''],
    ['name', '🧱', 'Name eater', 'Eat the whole name on the home page', () => [num('game-best-name') > 0 ? 1 : 0, 1], ''],
    ['goal1', '✅', 'Goal getter', 'Finish all three daily goals', () => [read('goals-done', []).length, 1], 'games/trophies/#today'],
    ['goal3', '🔥', 'On fire', 'Get a 3-day streak on the daily goals', () => [streak(), 3], 'games/trophies/#today'],
    ['goal7', '🌋', 'Unstoppable', 'Get a 7-day streak on the daily goals', () => [streak(), 7], 'games/trophies/#today'],
    ['2048', '🔢', 'The big one', 'Make the 2048 tile', () => [num('game-best-2048-tile'), 2048], 'games/2048/'],
    ['snake25', '🐍', 'Long snake', 'Score 25 in Snake', () => [snakeBest(), 25], 'games/snake/'],
    ['snake50', '🐉', 'Dragon', 'Score 50 in Snake', () => [snakeBest(), 50], 'games/snake/'],
    ['block', '🧩', 'Block star', 'Score 1,500 in Block Pop', () => [num('game-best-blockpop'), 1500], 'games/block-pop/'],
    ['merge', '🪐', 'Planet maker', 'Score 3,000 in Merge Drop', () => [num('game-best-mergedrop'), 3000], 'games/merge-drop/'],
    ['hop', '🎈', 'High flyer', 'Score 25 in Sky Hop', () => [num('game-best-skyhop'), 25], 'games/sky-hop/'],
    ['swarm5', '🌙', 'Night owl', 'Survive 5 minutes in Night Swarm', () => [num('game-best-nightswarm'), 300], 'games/night-swarm/'],
    ['swarm10', '🌅', 'Sunrise', 'Survive the whole night in Night Swarm', () => [num('game-best-nightswarm'), 600], 'games/night-swarm/'],
    ['react', '⚡', 'Lightning', 'Average 250 ms or less in the reaction test', () => under('game-best-reaction', 250), 'games/reaction-lab/'],
    ['memory', '🧠', 'Elephant', 'Remember a 10-digit number', () => [num('game-best-memory'), 10], 'games/reaction-lab/'],
    ['word3', '🔤', 'Wordsmith', 'Solve the daily word 3 days in a row', () => [num('game-best-wordhunt'), 3], 'games/word-hunt/'],
    ['word10', '📖', 'Dictionary', 'Solve the daily word 10 days in a row', () => [num('game-best-wordhunt'), 10], 'games/word-hunt/'],
    ['type50', '⌨️', 'Fast fingers', 'Type 50 words a minute', () => [num('game-best-typing'), 50], 'typing-test/'],
    ['chess1', '♟️', 'Checkmate', 'Beat the computer at chess', () => [['easy', 'medium', 'hard', 'expert'].reduce((s, l) => s + wins(l), 0), 1], 'games/chess/'],
    ['chess3', '👑', 'Grandmaster', 'Beat the hard computer at chess', () => [wins('hard') + wins('expert'), 1], 'games/chess/'],
    ['ladder7', '🏆', 'Up the ladder', 'Beat 7 different chess opponents', () => [Object.values(read('chess-me', {}).rec || {}).filter(r => r && r.w > 0).length, 7], 'games/chess/'],
    ['beltyard9', '🏭', 'Big builder', 'Finish the wagon in Beltyard', () => [num('game-best-beltyard'), 9], 'games/beltyard/'],
    ['beltyard60', '🧩', 'Few parts', 'Collect 60 stars in the Beltyard puzzles', () => [num('game-best-beltyard-stars'), 60], 'games/beltyard/'],
    ['flaglands8', '🚩', 'Flag carrier', 'Win 8 missions in Flaglands', () => [num('game-best-flaglands'), 8], 'games/flaglands/'],
    ['flaglands-kills', '🎖', 'Field marshal', 'Destroy 300 enemies in Flaglands', () => [read('flaglands-stats', {}).kills || 0, 300], 'games/flaglands/'],
    ['blockwing6', '✈', 'Sky captain', 'Win 6 missions in Blockwing', () => [+read('blockwing', {}).won || 0, 6], 'games/blockwing/'],
    ['blockwing40', '🎖', 'Full hangar', 'Collect 40 stars in Blockwing', () => [+read('blockwing', {}).stars || 0, 40], 'games/blockwing/'],
    ['rocket8', '🚀', 'Space school', 'Finish 8 missions in Rocket Yard', () => [num('game-best-rocket-yard'), 8], 'rocket-yard/'],
    ['rocketmoon', '🌙', 'There and back', 'Land a pilot on the moon and come home in Rocket Yard', () => [((read('rocket-yard', {}) || {}).done || {}).return ? 1 : 0, 1], 'rocket-yard/'],
    ['wordset5', '📖', 'Six a day', 'Finish all six word games of a day, on 5 days', () => [Object.values(read('wordhunt-past', {}) || {}).filter(d => d && ['word', 'twins', 'pot', 'ladder', 'cross', 'search'].every(g => d[g])).length, 5], 'games/word-hunt/'],
    ['wordstars', '⭐', 'Star reader', 'Collect 100 stars in the daily word games', () => [Object.values(read('wordhunt-past', {}) || {}).reduce((n, d) => n + ['word', 'twins', 'pot', 'ladder', 'cross', 'search'].reduce((m, g) => m + (d && d[g] && +d[g][0] || 0), 0), 0), 100], 'games/word-hunt/'],
    ['snk-king', '🐉', 'Old king', 'Beat all 5 bosses in Snake', () => [num('game-best-snk-boss'), 5], 'games/snake/'],
    ['snk-way', '🧩', 'Way out', 'Solve 24 puzzles in Snake', () => [Object.keys(read('snake-puzzles', {})).length, 24], 'games/snake/'],
    ['block40', '🧩', 'Block explorer', 'Win 40 levels in the Block Pop adventure', () => [Object.keys((read('blockpop-adv', {}) || {}).s || {}).length, 40], 'games/block-pop/'],
    ['blocktasks', '🎯', 'Busy blocks', 'Do 20 tasks in Block Pop', () => [(read('blockpop-tasks', {}) || {}).done || 0, 20], 'games/block-pop/'],
    ['cards10', '🃏', 'Good hands', 'Win 10 games in Card Corner', () => [num('game-best-card-corner'), 10], 'games/card-corner/'],
    ['cardweek', '📅', 'Daily dealer', 'Win the deal of the day on 7 days in Card Corner', () => [Object.keys(read('card-corner', {}).days || {}).length, 7], 'games/card-corner/'],
    ['evolve12', '🐾', 'Fast learners', 'Win 12 stars in the tasks of Wobblings', () => [Object.values(read('evolve-tasks', {}) || {}).reduce((a, b) => a + (+b || 0), 0), 12], 'evolve/'],
    ['evolve30', '🧬', 'Life finds a way', 'Win 30 stars in the tasks of Wobblings', () => [Object.values(read('evolve-tasks', {}) || {}).reduce((a, b) => a + (+b || 0), 0), 30], 'evolve/'],
    ['beatlearn', '🎓', 'Beat maker', 'Finish all 5 lessons in Beat Bakery', () => [read('beat-bakery-learn', []).length, 5], 'beat-bakery/'],
    ['beatsaved', '🎵', 'My first album', 'Keep 5 beats in Beat Bakery', () => [read('beat-bakery-songs', []).length, 5], 'beat-bakery/'],
    ['wobble20', '🏆', 'King of wobble', 'Beat all 20 career teams in Wobble Cup', () => [read('wobble-cup-career', {}).n || 0, 20], 'games/wobble-cup/'],
    ['wobblerun', '🎯', 'Three lives', 'Get 1500 points in a Wobble Cup solo run', () => [num('game-best-wobble-cup'), 1500], 'games/wobble-cup/'],
    ['puzzlepad30', '🧠', 'Thinking cap', 'Solve 30 puzzles in Puzzle Pad', () => [num('game-best-puzzlepad'), 30], 'games/puzzle-pad/'],
    ['puzzlepadpics', '🖼', 'Picture finder', 'Find 20 hidden pictures in Puzzle Pad', () => [Object.keys(read('puzzle-pad', {}).album || {}).length, 20], 'games/puzzle-pad/'],
    ['flipway24', '🌀', 'Wall runner', 'Win 24 levels in Flipway', () => [Object.keys(read('flipway', {}).stars || {}).length, 24], 'games/flipway/'],
    ['flipway1500', '🌀', 'Far, far away', 'Get 1,500 m far on the endless road in Flipway', () => [num('game-best-flipway'), 1500], 'games/flipway/'],
    ['music600', '🎵', 'Ten hours in', 'Listen for 600 minutes in the Music Player', () => [(read('mp-totals', {}) || {}).minutes || 0, 600], 'music-player/'],
    ['music7', '🔥', 'Music every day', 'Listen 7 days in a row in the Music Player', () => [(read('mp-totals', {}) || {}).days || 0, 7], 'music-player/'],
    ['circuits24', '💡', 'Bright idea', 'Solve 24 levels in Lamp to Laptop', () => [Object.keys((read('circuits', {}) || {}).done || {}).length, 24], 'circuits/'],
    ['circuitscpu', '💻', 'Home made', 'Build your own computer in Lamp to Laptop', () => [((read('circuits', {}) || {}).done || {}).computer ? 1 : 0, 1], 'circuits/'],
    ['party8', '🎉', 'Life of the party', 'Finish 8 different games in Phone Party', () => [Object.keys(read('phone-party', {}).done || {}).length, 8], 'games/phone-party/'],
    ['party30', '📱', 'One more round', 'Finish 30 games in Phone Party', () => [Object.values(read('phone-party', {}).done || {}).reduce((a, b) => a + b, 0), 30], 'games/phone-party/'],
    ['brigade4', '🎖', 'Whole brigade', 'Win Pocket Brigade with all 4 commanders', () => [Object.values(Object(read('pocket-brigade', {}).w)).filter(x => x && x.wins > 0).length, 4], 'games/pocket-brigade/'],
    ['brigadelog', '📖', 'Card collector', 'Find 120 cards in Pocket Brigade', () => [Object.keys(Object(read('pocket-brigade', {}).cards)).length, 120], 'games/pocket-brigade/'],
    ['bench-beat', '🎲', 'Board boss', 'Beat 13 computer players in Board Bench', () => [Object.values(read('board-bench', {}).stats || {}).reduce((a, x) => a + ((x && Array.isArray(x.by) ? x.by : []).filter(n => n > 0).length), 0), 13], 'games/board-bench/'],
    ['bench-daily', '🧩', 'Three moves ahead', 'Solve 20 problems of "Win in 3" in Board Bench', () => [((((read('board-bench', {}).more || {}).daily || {}).done) || []).length, 20], 'games/board-bench/#daily'],
    ['songfall30', '🎵', 'In the rhythm', 'Collect 30 stars in Songfall', () => [num('game-best-songfall'), 30], 'games/songfall/'],
    ['songfallfull', '💯', 'Not one missed', 'Hit every block in 5 songs in Songfall', () => [Object.values((read('songfall', {}) || {}).got || {}).filter(g => g && g.f).length, 5], 'games/songfall/'],
    ['pencil15', '✏', 'Full pencil case', 'Try 15 different tools in Pencil Case', () => [[].concat(read('pencil-case-used', [])).length, 15], 'pencil-case/'],
    ['merge24', '🗺', 'World traveler', 'Win 24 levels in Merge Drop', () => [Object.keys((read('mergedrop-save', {}) || {}).stars || {}).length, 24], 'games/merge-drop/'],
    ['mergeduel', '⚔', 'Rock thrower', 'Beat the hard computer in a Merge Drop duel', () => [(((read('mergedrop-save', {}) || {}).duel || {}).hard || [0])[0], 1], 'games/merge-drop/'],
    ['2048lv24', '🗺', 'Tile traveler', 'Win 24 levels in 2048', () => [Object.keys((read('2048-levels', {}) || {}).stars || {}).length, 24], 'games/2048/'],
    ['2048race', '🏁', 'Faster than the robot', 'Beat the hard computer in a 2048 race', () => [((read('2048-race', {}) || {}).hard || {}).won || 0, 1], 'games/2048/'],
    ['pixels20', '🎨', 'Twenty finished', 'Finish 20 pictures by numbers in Pixel Patch', () => [num('game-best-pixel-patch'), 20], 'pixel-patch/'],
    ['pixellearn', '🎓', 'Pixel pupil', 'Finish all 16 lessons in Pixel Patch', () => [read('pixel-patch-lessons', []).length, 16], 'pixel-patch/'],
    ['quizberry50', '🏗', 'Halfway up', 'Reach floor 50 of the Quizberry tower', () => [num('game-best-quizberry-tower'), 50], 'games/quizberry/'],
    ['quizberry500', '🧠', 'Know it all', 'Give 500 right answers in Quizberry', () => [Object.values(read('quizberry', {}).right || {}).reduce((a, b) => a + (+b || 0), 0), 500], 'games/quizberry/'],
    ['golfloat60', '⭐', 'Island golfer', 'Get 60 stars in Golfloat', () => [num('game-best-golfloat'), 60], 'games/golfloat/'],
    ['golfloatace20', '🎯', 'Straight in', 'Make 20 holes in one in Golfloat', () => [(read('golfloat', {}).n || {}).aces || 0, 20], 'games/golfloat/'],
    ['nib12', '⭐', 'Good teacher', 'Get 12 stars in Teach Nib', () => [Object.keys((read('teach-nib', {}) || {}).stars || {}).length, 12], 'teach-nib/'],
    ['nibrace', '✏', 'Fast hand', 'Get 10 drawings recognized in one race in Teach Nib', () => [num('game-best-teach-nib'), 10], 'teach-nib/'],
    ['blocktrack8', '🪖', 'Tank crew', 'Finish 8 missions in Blocktrack', () => [Object.keys(read('blocktrack', {}).m || {}).length, 8], 'games/blocktrack/'],
    ['blocktrackw', '🧱', 'Rock solid', 'Hold 10 waves in Blocktrack', () => [num('game-best-blocktrack'), 10], 'games/blocktrack/'],
    ['dash100', '✅', 'Getting things done', 'Tick off 100 tasks on your Dashboard', () => [Object.values(read('dash-done-log', {})).reduce((a, b) => a + (+b || 0), 0), 100], 'dashboard/'],
    ['dashhabit', '🔥', 'Good habit', 'Keep one habit on 14 days on your Dashboard', () => [Math.max(0, ...read('dash-habits', []).map(h => Object.keys((h && h.log) || {}).length)), 14], 'dashboard/'],
    ['swarmevo8', '✨', 'All grown up', 'Evolve 8 different weapons in Night Swarm', () => [Object.keys((read('swarm-save', {}).seen || {}).evos || {}).length, 8], 'games/night-swarm/'],
    ['swarmboss12', '👑', 'Boss book', 'Beat all 12 bosses in Night Swarm', () => [Object.keys((read('swarm-save', {}).seen || {}).bosses || {}).length, 12], 'games/night-swarm/'],
    ['muddy25', '👟', 'Mud on the boots', 'Win 25 matches in one career in Muddy Eleven', () => [num('game-best-muddy-eleven'), 25], 'games/muddy-eleven/'],
    ['muddyup', '🏆', 'Up we go', 'Lead your club into a higher league in Muddy Eleven', () => [(read('muddy-eleven', {}) || {}).ups || 0, 1], 'games/muddy-eleven/'],
    ['tumble20', '⚙', 'Machine builder', 'Win 20 levels in Tumble Works', () => [Object.values(read('tumble-works', {}).lv || {}).filter(l => l && l.s).length, 20], 'games/tumble-works/'],
    ['tumblestars', '⭐', 'Few parts, big plans', 'Collect 120 stars in Tumble Works', () => [Object.values(read('tumble-works', {}).lv || {}).reduce((n, l) => n + ((l && l.s) || 0), 0), 120], 'games/tumble-works/'],
    ['typecourse', '🎓', 'Ten fast fingers', 'Finish 30 typing lessons', () => [Math.max(0, ...Object.values(read('typing-course', {}) || {}).map(x => Object.keys(x || {}).length)), 30], 'typing-test/'],
    ['typecups', '🏁', 'Robot racer', 'Win 6 cups in Robot race', () => [num('game-best-typerace'), 6], 'typing-test/'],
    ['took25', '🔎', 'Good nose', 'Solve 25 cases in Who Took It', () => [num('game-best-who-took-it'), 25], 'games/who-took-it/'],
    ['tookstories', '📚', 'Story time', 'Solve all 8 stories in Who Took It', () => [Object.values(read('who-took-it', {}).tales || {}).filter(t => t && t.done).length, 8], 'games/who-took-it/'],
    ['twentydown8', '🪜', 'Halfway down', 'Reach floor 8 in Twenty Down', () => [read('twenty-down-meta', {}).deep || 0, 8], 'games/twenty-down/'],
    ['twentydownwon', '☀', 'Bring back the sun', 'Win a run of Twenty Down', () => [read('twenty-down-meta', {}).wins || 0, 1], 'games/twenty-down/'],
    ['landia100', '🌍', 'World reporter', 'Ask about 100 things in Landia', () => [Number(read('landia-asked', 0)) || 0, 100], 'landia/'],
    ['landiasave', '🗺', 'Shelf of worlds', 'Save 5 worlds in Landia', () => [(read('landia-worlds', []) || []).length || 0, 5], 'landia/'],
    ['isle30', '🌴', 'Island life', 'Reach 30 goals in Hammock Isle', () => [Object.keys(read('hammock-isle', {}).goals || {}).length, 30], 'games/hammock-isle/'],
    ['isle80', '🏛', 'Full museum', 'Give 80 finds to the museum in Hammock Isle', () => [Object.keys(read('hammock-isle', {}).given || {}).length, 80], 'games/hammock-isle/'],
    ['tiercup', '🥇', 'Cup maker', 'Find the winner of 5 knockouts in the Tier List Maker', () => [+(read('tierlist-done', {}).cup) || 0, 5], 'tier-list/'],
    ['tierall', '📋', 'All in place', 'Rank everything in 5 tier lists', () => [+(read('tierlist-done', {}).ranked) || 0, 5], 'tier-list/'],
    ['lab16', '🧪', 'Lab tour', 'Try all 16 tests in Reaction Lab', () => [num('reaction-lab-tried'), 16], 'games/reaction-lab/'],
    ['labweek', '📅', 'Seven check days', 'Do the 60-second check on 7 days in a row (one day off in between is fine)', () => [num('reaction-lab-streak'), 7], 'games/reaction-lab/'],
    ['nukestories', '☢', 'Never again', 'Read all eight history stories in Nuke Sim', () => [Object.keys(read('nuke-stories', {})).length, 8], 'nuke-sim/'],
    ['armor24', '🧪', 'Test engineer', 'Do all 24 experiments in Tank Armor Sim', () => [Object.keys(read('armor-play', {}).course || {}).length, 24], 'armor-sim/'],
    ['armor60', '🏆', 'Armor designer', 'Win 60 stars in the challenges of Tank Armor Sim', () => [Object.values(read('armor-play', {}).tasks || {}).reduce((a, b) => a + (+b || 0), 0), 60], 'armor-sim/'],
    ['wheel10', '🎲', 'Every kind of luck', 'Use 10 different tools in Spin the Wheel', () => [Object.keys(read('wheel', {}).used || {}).length, 10], 'spin-wheel/'],
    ['wheel50', '🎯', 'Round and round', 'Spin the wheel 50 times', () => [(read('wheel', {}).used || {}).wheel || 0, 50], 'spin-wheel/'],
    ['skymap', '🗺', 'Sky traveler', 'Finish 24 levels in Sky Hop', () => [Object.values(read('skyhop-save', {}).stars || {}).filter(v => v & 8).length, 24], 'games/sky-hop/'],
    ['skyfly', '🪂', 'Full hangar', 'Open all 8 flyers in Sky Hop', () => [(read('skyhop-save', {}).own || []).length, 8], 'games/sky-hop/'],
    ['wwdaily', '🌍', 'Map master', 'Get 900 points in the quiz of the day in World Watch', () => [num('game-best-world-watch-daily'), 900], 'world-watch/'],
    ['seekshelf', '⭐', 'Good finds', 'Save 10 pages on your shelf in Seek', () => [read('seek-lists', []).reduce((n, l) => n + (l && Array.isArray(l.items) ? l.items.length : 0), 0), 10], 'search/'],
    ['tabsets', '🗃', 'Tidy tabs', 'Save 3 sets of tabs in the Browser', () => [read('browser-sessions', []).length, 3], 'browser/'],
    ['blocktide8', '🚢', 'Fleet captain', 'Finish 8 missions in Blocktide', () => [Object.keys(read('blocktide', {}).m || {}).length, 8], 'games/blocktide/'],
    ['blocktidew', '🌊', 'Calm in the storm', 'Hold 8 waves in Blocktide', () => [num('game-best-blocktide'), 8], 'games/blocktide/'],
    ['wildglow12', '🌍', 'World waker', 'Wake 12 old lamps in one Wildglow world', () => [read('wildglow', {}).lamps || 0, 12], 'games/wildglow/'],
    ['wildglow5', '⚔', 'Five big ones', 'Beat all five big ones in one Wildglow world', () => [read('wildglow', {}).bosses || 0, 5], 'games/wildglow/'],
    ['worlds30', '🔮', 'World watcher', 'Make 30 guesses in Jar of Worlds', () => [Object.values(read('worlds-done', {})).flat().filter(Boolean).length, 30], 'worlds/'],
    ['worlds31', '🪐', 'Every jar', 'Open all 31 jars in Jar of Worlds', () => [read('worlds-open', []).length, 31], 'worlds/'],
    ['openings8', '📖', 'Knows the book', 'Get three stars in 8 chess openings', () => [Object.values(read('chess-openings', {})).filter(n => n === 3).length, 8], 'games/chess/#openings'],
    ['kinds5', '💥', 'All kinds of kings', 'Win 5 different fun kinds of chess', () => [Object.values(read('chess-kinds', {})).filter(r => r && r.w > 0).length, 5], 'games/chess/'],
    ['school15', '🎓', 'Chess school', 'Finish 15 chess lessons', () => [Object.keys(read('chess-learn', {})).length, 15], 'games/chess/#learn'],
    ['puzzle10', '🧩', 'Puzzler', 'Solve 10 chess puzzles', () => [read('chess-puzzles', []).length, 10], 'games/chess/#puzzles'],
    ['battle1', '⚔️', 'General', 'Win a battle in Modified Chess', () => [num('game-best-chessvstanks'), 1], 'games/modified-chess/'],
    ['battle5', '🎖️', 'War hero', 'Win battles in 5 different Modified Chess modes', () => [read('cvt-modes', []).length, 5], 'games/modified-chess/'],
    ['battle15', '🪖', 'Field marshal', 'Win battles in 15 different Modified Chess modes', () => [read('cvt-modes', []).length, 15], 'games/modified-chess/'],
    ['odd4', '🌀', 'Rule bender', 'Win 4 of the eight Modified Chess battles with strange new rules', () => [read('cvt-modes', []).filter(m => ['train', 'zerog', 'blackhole', 'time', 'laser', 'mechs', 'fortress', 'ambush'].includes(m)).length, 4], 'games/modified-chess/'],
    ['mccamp', '🗺', 'Breakfast saved', 'Win all 30 missions in Modified Chess', () => [Object.values(read('cvt-camp', {}).s || {}).filter(v => v & 1).length, 30], 'games/modified-chess/'],
    ['mcdays', '📅', 'Clank\'s friend', 'Win 7 battles of the day in Modified Chess', () => [Object.values(read('cvt-day', {}).days || {}).filter(d => d && d.s & 1).length, 7], 'games/modified-chess/#day'],
    ['own1', '🔧', 'Battle maker', 'Win a battle you built yourself in Modified Chess', () => [Object.keys(read('cvt-own-won', {}) || {}).filter(k => k[0] === 'm').length, 1], 'games/modified-chess/#build'],
    ['own10', '🏰', 'Out of the box', 'Win 10 of the ready-made battles in Modified Chess', () => [Object.keys(read('cvt-own-won', {}) || {}).filter(k => k[0] === 'r').length, 10], 'games/modified-chess/'],
    ['hold8', '🏰', 'Road holder', 'Win 8 maps in Hold the Road', () => [Object.values(read('hold-the-road', {}).stars || {}).filter(x => x && Object.keys(x).length).length, 8], 'games/hold-the-road/'],
    ['rally8', '🚗', 'Road tripper', 'Finish 8 tracks in Rattle Rally', () => [Object.values(read('rattle-rally', {}).best || {}).filter(x => x && x.m > 0).length, 8], 'games/rattle-rally/'],
    ['rally1000', '♾', 'Going the distance', 'Drive 1,000 m on the endless road in Rattle Rally', () => [num('game-best-rattle-rally'), 1000], 'games/rattle-rally/'],
    ['burst500', '🤖', 'Block rain', 'Burst 500 robots in Bot Burst', () => [+(read('bot-burst', {}).burst) || 0, 500], 'games/bot-burst/'],
    ['burst30', '🚩', 'Star collector', 'Win 30 stars in the missions of Bot Burst', () => [Object.values(read('bot-burst', {}).stars || {}).reduce((a, b) => a + (+b || 0), 0), 30], 'games/bot-burst/'],
    ['blockford5', '🏙', 'Big mayor', 'Reach 5,000 people in Blockford', () => [num('game-best-blockford'), 5000], 'games/blockford/'],
    ['blockford16', '⭐', 'City solver', 'Win 16 stars in Blockford', () => [Object.values(read('blockford-stars', {})).flat().filter(Boolean).length, 16], 'games/blockford/'],
    ['code10', '💻', 'Hello, world', 'Finish 10 levels in Code with Bix', () => [Object.keys(read('code', {}).done || {}).length, 10], 'code/'],
    ['code54', '🧠', 'Real coder', 'Finish all 54 levels in Code with Bix', () => [Object.keys(read('code', {}).done || {}).length, 54], 'code/'],
    ['plugdash12', '🔋', 'Plugged in', 'Finish 12 levels in Plug Dash', () => [Object.values(read('plug-dash', {}).lv || {}).filter(l => l && l.m & 1).length, 12], 'games/plug-dash/'],
    ['plugdashgems', '💎', 'Gem finder', 'Find 10 hidden gems in Plug Dash', () => [Object.values(read('plug-dash', {}).lv || {}).filter(l => l && l.m & 8).length, 10], 'games/plug-dash/'],
    ['ore7', '🪖', 'Commander', 'Win 7 missions in Orefront', () => [Object.keys(read('orefront-done', {})).length, 7], 'games/orefront/'],
    ['ore10', '🌊', 'Last one standing', 'Reach wave 10 in Orefront\'s survival', () => [num('game-best-orefront-wave'), 10], 'games/orefront/'],
    ['crumbs60', '🧪', 'Mad scientist', 'Find 60 things in the Crumbs book', () => [num('game-best-crumbs'), 60], 'games/crumbs/'],
    ['crumbs9', '🌋', 'Handle with care', 'Win 9 stars in the Crumbs challenges', () => [Object.values(read('crumbs.stars', {})).reduce((s, n) => s + (+n || 0), 0), 9], 'games/crumbs/'],
    ['chunk3', '🧱', 'Model builder', 'Build 3 models step by step in Chunkworks', () => [num('game-best-chunk-models'), 3], 'chunkworks/'],
    ['study', '📚', 'Bookworm', 'Learn 50 flashcards in Study Buddy', () => [known(), 50], 'study/'],
    ['plan5', '📅', 'Well planned', 'Do 5 days of a test plan in Study Buddy', () => [+read('study-stats', {}).days || 0, 5], 'study/'],
    ['test90', '💯', 'Bring it on', 'Get 90% in a practice test in Study Buddy', () => [+read('study-stats', {}).test || 0, 90], 'study/'],
    ['armor', '🛡️', 'Tank buster', 'Destroy 5 targets in Armor Sim', () => [num('game-best-armor'), 5], 'armor-sim/'],
    ['try10', '🎲', 'Game hopper', 'Play 10 different games', () => [played(), 10], 'games/'],
    ['try20', '💯', 'Tried it all', 'Play 20 different games', () => [played(), 20], 'games/', () => all().length > 21],
    ['kinds', '🧰', 'A bit of everything', 'Play a game of every kind', () => { const on = Object.keys(S().kinds).filter(k => all().some(g => g.tags.includes(k))); return [on.filter(k => all().some(g => g.tags.includes(k) && plays(g))).length, on.length]; }, 'games/', () => all().length > 0],
    ['best8', '📈', 'Score hunter', 'Set a best score in 8 different games', () => [all().filter(g => score(g)).length, 8], 'games/'],
    ['weekend', '🎉', 'Weekend player', 'Play on a Saturday or a Sunday', () => [daysPlayed().some(d => [0, 6].includes(new Date(d + 'T12:00').getDay())) ? 1 : 0, 1], 'games/'],
    ['days7', '📅', 'Regular', 'Play on 7 different days', () => [daysPlayed().length, 7], 'games/'],
    ['days30', '🌳', 'Part of the place', 'Play on 30 different days', () => [daysPlayed().length, 30], 'games/'],
    ['dare', '🤝', 'Friendly rival', 'Beat the score in a friend\'s challenge', () => [num('games-dares'), 1], 'games/'],
    ['maker', '🎨', 'Maker', 'Make something: a tier list, your own wheel, study cards or a tank', () => [made() ? 1 : 0, 1], 'tier-list/'],
    ['hearts', '❤', 'Collector', 'Give 5 pages a heart', () => [S() ? S().favorites().length : 0, 5], 'games/'],
    ['explore30', '🗺', 'World traveler', 'Open 30 different pages of the site', () => [read('site-visited', []).length, 30], '', () => !!S() && S().pages.length > 34],
  ];
  function trophies() {
    const have = read('trophies', {}), since = id => typeof have[id] === 'string' && /^\d{4}-\d\d-\d\d$/.test(have[id]) ? have[id] : have[id] ? 'some day' : '';
    return TROPHIES.filter(t => !t[6] || have[t[0]] || t[6]()).map(([id, emoji, name, how, at, page]) => { let p = [0, 1]; try { p = at(); } catch (e) {} return { id, emoji, name, how, page, have: Math.min(p[0], p[1]), need: p[1], since: since(id) }; });
  }
  function check(quiet) {   // hands out new trophies (once you have one, you keep it)
    const have = read('trophies', {}), list = trophies(); let fresh = list.filter(t => !t.since && t.have >= t.need);
    if (fresh.length) { for (const t of fresh) have[t.id] = dayKey(); write('trophies', have); }
    // While you play, trophies for something else ("Weekend player") wait until you're back on one of these pages: the message would cover the start of a game
    const waiting = [].concat(read('trophies-later', [])).filter(id => typeof id === 'string'), at = (S() && S().here && S().here() || [])[2], menu = at === undefined || ['', 'games/', 'games/trophies/', 'your-data/'].includes(at);
    if (quiet || menu) { if (waiting.length) write('trophies-later', []); fresh = [...list.filter(t => waiting.includes(t.id) && !fresh.includes(t)), ...fresh]; }
    else { const other = fresh.filter(t => t.page.split('#')[0] !== at); if (other.length) write('trophies-later', [...waiting, ...other.map(t => t.id)]); fresh = fresh.filter(t => !other.includes(t)); }
    if (quiet || !fresh.length) return;
    if (fresh.length > 2) announce(`🏆 ${fresh.length} new trophies! Look at them on the Trophies page.`); else for (const t of fresh) announce(`🏆 New trophy: ${t.emoji} ${t.name}!`);
  }

  // ---------- "Today's goals" (home page, Games and Trophies) ----------
  const css = `.goals { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; list-style: none; margin: 0; padding: 0; }
    .goals a { display: flex; align-items: center; gap: 13px; height: 100%; padding: 13px 15px; border-radius: 14px; background: var(--surface); color: var(--text); text-decoration: none; box-shadow: 0 3px 0 var(--edge); transition: transform .08s, box-shadow .08s, background .12s; }
    .goals a:active { transform: translateY(3px); box-shadow: 0 0 0 var(--edge); }
    .goals img { flex: none; width: 40px; height: 40px; }
    .goals .g-t { min-width: 0; flex: 1; line-height: 1.3; } .goals .g-t b { display: block; font-weight: 600; font-size: 16px; } .goals .g-t small { display: block; margin-top: 2px; font-size: 14.5px; color: var(--muted); }
    .goals .g-c { flex: none; width: 28px; height: 28px; border-radius: 8px; box-shadow: inset 0 0 0 2.5px color-mix(in srgb, var(--text) 30%, var(--surface)); display: grid; place-items: center; font-size: 16px; }
    .goals .done .g-c { background: var(--gold); color: var(--on-gold); box-shadow: inset 0 -3px 0 var(--gold-edge); }
    .goals-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 24px; margin-bottom: 16px; }
    .goals-head h2 { margin: 0; } .goals-head > a { margin-left: auto; font-weight: 600; }
    .week { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 15px; } .week ol { display: flex; gap: 4px; list-style: none; margin: 0; padding: 0; }
    .week li { width: 24px; height: 26px; border-radius: 7px; display: grid; place-items: center; padding-bottom: 2px; font-size: 12.5px; font-weight: 600; background: var(--surface-2); color: var(--muted); }
    .week .done { background: var(--gold); color: var(--on-gold); box-shadow: inset 0 -3px 0 var(--gold-edge); } .week .off { background: none; box-shadow: inset 0 0 0 2px var(--gold-edge); } .week .today { background: none; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--text) 30%, var(--surface)); color: var(--text); }
    .g-small .goals { grid-template-columns: minmax(0, 1fr); gap: 2px; margin: 0 -10px; } .g-small .goals a { padding: 7px 10px; border-radius: 12px; background: none; box-shadow: none; transform: none; } .g-small .goals img { width: 36px; height: 36px; } .g-small .goals .g-t b { font-size: 15.5px; } .g-small .goals .g-t small { font-size: 14px; margin: 0; }
    .g-small .goals-head { gap: 4px 14px; margin-bottom: 8px; } .g-small .goals-head > a { font-size: 15px; } .g-small .week { margin-top: 10px; flex-wrap: wrap; gap: 6px 12px; font-size: 14.5px; }
    @media (hover: hover) { .goals a:hover { background: color-mix(in srgb, var(--surface) 92%, var(--accent)); } .g-small .goals a:hover { background: var(--surface-2); } }
    @media (max-width: 760px) { .goals { grid-template-columns: minmax(0, 1fr); gap: 10px; } .goals a { padding: 11px 13px; } .goals-head .week { order: 3; width: 100%; } }`;
  const picture = page => `${ROOT}icons/${page.split('#')[0].replace(/\/$/, '').split('/').pop()}.svg`;
  function render(el, small) {   // small: a narrow list, without a card around every goal
    if (!document.getElementById('goals-css')) { const s = document.createElement('style'); s.id = 'goals-css'; s.textContent = css; document.head.appendChild(s); }
    el.classList.toggle('g-small', !!small);
    const here = location.pathname.includes('/games/trophies/');   // (no link to the page you're on)
    const NAME = { done: 'done', off: 'day off', missed: 'not done', today: 'not done yet' };
    const draw = () => {
      const list = goals(), n = list.filter(g => g.done).length, w = week(), t = trophies(), have = t.filter(x => x.since).length;
      const text = n === 3 ? (w.n > 1 ? `${w.n}-day streak. New goals tomorrow!` : 'All done. New goals tomorrow!') : w.n ? `${w.n}-day streak${w.days.some(d => d.is === 'off') ? '. One day off a week is fine' : ''}` : 'Do all three to start a streak';
      const days = `<div class="week"><ol aria-label="The last 7 days">${w.days.map(d => `<li class="${d.is}" aria-label="${d.name}: ${NAME[d.is]}">${[...d.name][0].toUpperCase()}</li>`).join('')}</ol><span>${text}</span></div>`;
      el.innerHTML = `<div class="goals-head"><h2>Today's goals</h2>${small ? '' : days}${here ? '' : `<a href="${ROOT}games/trophies/">${have} of ${t.length} trophies</a>`}</div>
        <ul class="goals">${list.map(g => `<li><a class="${g.done ? 'done' : ''}" href="${ROOT}${g.page}"><img src="${picture(g.page)}" alt=""><span class="g-t"><b>${g.text}</b><small>${g.done ? (g.simple ? 'Done!' : `Done with ${g.got}`) : g.got && !g.simple ? `Best today: ${g.got}` : 'Not done yet'}</small></span><span class="g-c" aria-hidden="true">${g.done ? '✓' : ''}</span></a></li>`).join('')}</ul>${small ? days : ''}`;
    };
    draw();
    document.addEventListener('goalschange', draw); addEventListener('storage', e => { if (/^(games-today|goals-done|trophies)$/.test(e.key || '')) draw(); }); addEventListener('pageshow', e => { if (e.persisted) draw(); });
  }
  window.Goals = { goals, streak, week, record, playDay, trophies, check, render, best, score, plays, root: ROOT };
})();
