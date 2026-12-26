'use strict';
/* The puzzle page: choosing a level, playing it step by step, undo, hints and stars. The rules are in puzzle.js, the levels in levels.js. */
const Puzzles = (() => {
  /* ✏️ EDIT: the chapters: name and the one line you see when it starts */
  const CH = [['First bites', 'Eat every apple, then go to the flag.'], ['Buttons', 'A gate is open while something lies on every button. Your tail counts!'], ['Ice', 'On ice you slide on until something stops you.'], ['Portals', 'Go in at one ring and come out at the other one.'], ['Keys', 'One key opens one door. Cracked floor breaks behind you.'], ['Crates', 'Push the crates out of your way, or onto a button.']];
  const done = (() => { const s = obj(GS.store.get('snake-puzzles', {})); return Object.fromEntries(Object.entries(s).filter(([k, v]) => /^\d-\d$/.test(k) && Number.isFinite(v) && v > 0)); })();
  let L = null, st = null, past = '', undo = [], queue = [], V = null, k = 1, at = [0, 0], own = null, worker = null, asked = 0, crates = new Map(), chap = 0, busy = false;
  const id = (c, i) => `${c}-${i}`, stars = (n, par) => n <= par ? 3 : n <= Math.ceil(par * 1.35) ? 2 : 1, solved = () => Object.keys(done).length, openLevel = (c, i) => i < 2 || done[id(c, i - 1)] || done[id(c, i - 2)] || done[id(c, i)];
  const next = () => { for (let c = 0; c < 6; c++) for (let i = 0; i < 8; i++) if (!done[id(c, i)]) return [c, i]; return [0, 0]; };

  function menu() {   // chapters and levels, next to the board
    $('opts').hidden = false; $('opts').innerHTML = `<div class="seg pzch" role="group" aria-label="Chapters">${CH.map((c, i) => `<button type="button" data-c="${i}"${i === chap ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${c[0]}</button>`).join('')}</div><div class="pzl">${LEVELS[chap].map((l, i) => { const n = done[id(chap, i)], o = openLevel(chap, i); return `<button type="button" class="mode${at[0] === chap && at[1] === i ? ' on' : ''}" data-i="${i}" aria-label="${CH[chap][0]} ${i + 1}${n ? ', solved with ' + stars(n, l[1]) + ' stars' : o ? '' : ', locked'}">${o ? i + 1 : '🔒'}<small>${n ? '⭐'.repeat(stars(n, l[1])) : ''}</small></button>`; }).join('')}</div>`;
  }
  $('opts').addEventListener('click', e => { if (mode !== 'puzzles') return; const c = e.target.closest('[data-c]'), i = e.target.closest('[data-i]'); if (c) { chap = +c.dataset.c; menu(); } else if (i) { if (openLevel(chap, +i.dataset.i)) { at = [chap, +i.dataset.i]; start(); } else GS.toast('Solve one of the levels before it first'); } });
  function open() { own = null; at = next(); chap = at[0]; menu(); load(LEVELS[at[0]][at[1]][0]); state = 'ready'; bar(false); card(`<h2>🧩 Puzzles</h2><p></p><div class="row"><button class="btn primary" id="go">▶ Play</button></div>`, '🧩 Puzzles', `Eat everything, then go to the flag. Nothing moves by itself, so take your time. ${solved()} of 48 solved.`); $('go').onclick = start; }

  // ---- One level ----
  function load(text) {
    L = Puzzle.parse(text); if (!L) return false; st = L.start; past = ''; undo = []; queue = []; k = 1; crates.clear(); Draw.clear();
    const T = Rules.T, map = { '#': T.WALL, '~': T.ICE, x: T.CRACK, '^': 5, '>': 6, v: 7, '<': 8, a: 10, b: 11, c: 12 }, xy = i => ({ x: i % L.w, y: i / L.w | 0 }), b = L.start.b;
    V = { id: 'p' + (++worldId), ver: 1, W: L.w, H: L.h, wrap: false, beat: 0, tiles: Uint8Array.from(L.t, c => map[c] || 0), food: [], R: {}, snakes: [{ id: 0, skin: opts.skin, hat: opts.hat, alive: true, fx: {}, bulge: [], moves: 1, moved: 0, dur: 1, old: null, eaten: 0, body: b.map((i, n) => { const p = xy(i), q = b[n + 1] === undefined ? null : xy(b[n + 1]), f = q || xy(b[n - 1] || i); const dx = q ? p.x - f.x : f.x - p.x, dy = q ? p.y - f.y : f.y - p.y; return { ...p, d: dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0, j: 0 }; }) }] };
    apples(); W = V; special = tick; return true;
  }
  const apples = () => { V.food = L.apples.filter((_, i) => !(st.e >> i & 1)).map(i => ({ k: 'apple', x: i % L.w, y: i / L.w | 0, born: -9 })); };
  function start() { const [c, i] = at; if (own ? !load(own.text) : !load(LEVELS[c][i][0])) return GS.toast('This level is broken, sorry'); state = 'playing'; $('overlay').classList.remove('show'); if (!own) { chap = c; menu(); } look(); $('pause').hidden = true; bar(true); chips(); GS.played('snake'); const line = own ? own.name : i ? `${CH[c][0]} ${i + 1}` : CH[c][1]; GS.toast(line, i || own ? 1300 : 4200); GS.say(line); if (cv.getBoundingClientRect().top < 0) scrollTo(0, 0); }
  const bar = on => { $('pz').hidden = !on; };
  function chips() { $('score').previousElementSibling.textContent = 'Steps'; $('score').textContent = past.length; const b = own ? own.best : done[id(...at)]; $('bestbox').hidden = !b; $('best').textContent = b || ''; $('extrabox').hidden = false; $('exlabel').textContent = 'Apples'; $('extra').textContent = Puzzle.left(L, st); }
  function turn(d) {
    if (state === 'ready') return start(); if (state !== 'playing') return; const trace = [], n = Puzzle.move(L, st, d, trace);
    if (!n) { note(140, .05, 'square', .04); GS.buzz(10); if (!calm()) Draw.shake(.07); if (![0, 1, 2, 3].some(q => Puzzle.move(L, st, q))) GS.toast('Stuck! Undo a few steps.', 1800); return; }
    undo.push({ st, food: V.food, body: V.snakes[0].body, q: queue.length }); if (queue.length) flush(); undo[undo.length - 1].body = V.snakes[0].body.slice(); undo[undo.length - 1].tiles = V.tiles.slice(); queue.push(...trace); st = n; past += Puzzle.WAYS[d]; chips(); if (st.done) win();
  }
  const flush = () => { while (queue.length) step(queue.shift()); k = 1; };
  function step(q) {   // one cell of the animation
    const s = V.snakes[0], b = s.body.slice(), to = q.b[0], last = b[b.length - 1]; crates.clear(); const before = step.c || L.start.c; if (q.pushed) { const gone = before.filter(i => !q.c.includes(i)), came = q.c.filter(i => !before.includes(i)); if (gone.length) crates.set(came[0], gone[0]); } step.c = q.c;
    b.unshift({ x: to % L.w, y: to / L.w | 0, d: q.d, j: q.jump ? 2 : 0 }); s.old = b.length > q.b.length ? last : null; b.length = q.b.length; s.body = b; s.moves++; k = 0; busy = true;
    if (q.ate) { const x = to % L.w, y = to / L.w | 0; Draw.burst(x, y, q.ate === 'o' ? '#ef3e4a' : q.ate === 'k' ? '#ffc31f' : '#3ccf6e', 10); if (q.ate === 'o') { s.bulge.push(s.moves - 1); s.eaten++; const f = 520 * 2 ** (s.eaten * 2 / 12); note(f, .06); note(f * 1.5, .07, 'triangle', .07, .05); } else [660, 990].forEach((f, i) => note(f, .08, 'triangle', .08, i * .06)); V.food = V.food.filter(f => f.x !== x || f.y !== y); GS.buzz(8); }
    if (q.jump) note(330, .16, 'sine', .09, 0, 990); if (q.pushed) note(120, .06, 'square', .05); L.cracks.forEach((i, n) => { const t = q.x >> n & 1 ? Rules.T.HOLE : Rules.T.CRACK; if (V.tiles[i] !== t) { V.tiles[i] = t; V.ver++; note(100, .08, 'sawtooth', .04); } });
  }
  function back() { if (state !== 'playing' || !undo.length) return; queue = []; const u = undo.pop(), s = V.snakes[0]; st = u.st; step.c = st.c; past = past.slice(0, -1); s.body = u.body; s.old = null; s.bulge = []; k = 1; crates.clear(); V.tiles = u.tiles; V.ver++; apples(); chips(); note(260, .05, 'sine', .06); }
  function again() { if (state === 'playing') start(); }
  function hint() {
    if (state !== 'playing') return; worker = worker || new Worker('puzzle.js'); const n = ++asked; $('hint').disabled = true;
    worker.onmessage = e => { $('hint').disabled = false; if (e.data.id !== n || state !== 'playing') return; const h = V.snakes[0].body[0]; if (e.data.way) { const d = Puzzle.WAYS.indexOf(e.data.way[0]); Draw.word('↑→↓←'[d], h.x + Puzzle.DX[d], h.y + Puzzle.DY[d], '#ffe14d', 1.7); GS.toast(`Go ${['up', 'right', 'down', 'left'][d]}. ${e.data.way.length} steps left.`, 2200); } else GS.toast(e.data.full ? 'This one is too big for a hint.' : 'No way out from here. Undo a few steps.', 2600); };
    worker.onerror = () => { $('hint').disabled = false; GS.toast('No hint right now, sorry'); }; worker.postMessage({ text: L.text, past, id: n });
  }
  function win() {
    const n = past.length, par = own ? own.par || n : LEVELS[at[0]][at[1]][1], z = stars(n, par), my = at.slice(), fresh = !own && !done[id(...at)]; state = 'over'; overAt = performance.now() + 700; bar(false);
    if (own) { own.best = Math.min(own.best || 999, n); if (own.won) own.won(n); } else { done[id(...at)] = Math.min(done[id(...at)] || 999, n); GS.store.set('snake-puzzles', done); stats.wins.puzzles = solved(); GS.store.set('snake-stats', stats); if (fresh) GS.result('snk-puzzle', solved()); }
    setTimeout(() => {
      if (state !== 'over') return; flush(); if (z === 3) GS.confetti(); GS.sfx('win'); const last = own || (my[0] === 5 && my[1] === 7);
      card(`<h2>Solved!</h2><p style="font-size:26px;margin:4px 0 6px" aria-label="${z} of 3 stars">${'⭐'.repeat(z)}</p><p>${n} steps${z < 3 ? `. It's possible in ${par}!` : '. Nobody can do it faster!'}</p><div class="news" id="news"></div><div class="row" style="margin-top:12px">${last ? '' : '<button class="btn primary" id="go">Next level</button>'}<button class="btn${last ? ' primary' : ''}" id="re">${z < 3 ? 'Try again' : 'Play again'}</button></div>`);
      if ($('go')) $('go').onclick = () => { at = my[1] < 7 ? [my[0], my[1] + 1] : [my[0] + 1, 0]; start(); }; $('re').onclick = start; if (!own) menu(); need('extras.js').then(() => Extras.after({ mode: 'puzzles', score: 0, fresh: fresh ? 1 : 0 })).catch(() => {});
    }, 650);
  }
  // ---- Drawing: the board and the snake come from draw.js, the special things from here ----
  function tick(t, dt) {
    const fast = queue.length > 2 ? 55 : 92; if (k < 1) k = Math.min(1, k + dt / fast); if (k >= 1 && queue.length) { step(queue.shift()); }
    if (frames++ % 30 === 0) { calmV = calm(); darkV = Look.isDark(); } Draw.frame(V, k, t, { dark: darkV, calm: calmV, board: opts.board, under: things });
  }
  function things(c, cs, now, box) {
    const cell = (i, f) => f(i % L.w * cs, (i / L.w | 0) * cs), shown = queue.length ? queue[0] : st, hold = Puzzle.open(L, st), tile = (x, y, m, col, r = .22) => { c.fillStyle = col; box(c, x + cs * m, y + cs * m, cs * (1 - 2 * m), cs * (1 - 2 * m), cs * r); c.fill(); }, icon = (t, x, y, col, z = .7) => { c.fillStyle = col; c.font = `${cs * z}px "Site Icons", Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + cs / 2, y + cs * .53); };
    for (let i = 0; i < L.t.length; i++) { const t = L.t[i]; if (!'u=DkF-'.includes(t)) continue; cell(i, (x, y) => {
      if (t === 'u') { const down = st.b.includes(i) || st.c.includes(i); tile(x, y, .1, '#5b3a12', .5); tile(x, y - (down ? 0 : cs * .07), .16, down ? '#ffd43b' : '#ff8a1f', .5); }
      else if (t === '=') { if (hold || st.b.includes(i)) { c.fillStyle = 'rgba(255,138,31,.4)'; c.fillRect(x, y, cs * .12, cs); c.fillRect(x + cs * .88, y, cs * .12, cs); } else { c.fillStyle = '#a34e05'; for (let q = 0; q < 3; q++) { box(c, x + cs * (.08 + q * .31), y + cs * .08, cs * .22, cs * .9, cs * .08); c.fill(); } c.fillStyle = '#ff8a1f'; for (let q = 0; q < 3; q++) { box(c, x + cs * (.08 + q * .31), y + cs * .02, cs * .22, cs * .86, cs * .08); c.fill(); } } }
      else if (t === 'D') { if (st.o >> L.doors.indexOf(i) & 1) return; tile(x, y + cs * .06, .03, '#6b4300', .16); tile(x, y - cs * .02, .04, '#d99a00', .16); icon('🔒', x, y - cs * .03, '#fff', .56); }
      else if (t === 'k') { if (st.k >> L.keys.indexOf(i) & 1) return; c.fillStyle = 'rgba(8,12,30,.35)'; c.beginPath(); c.arc(x + cs / 2, y + cs / 2, cs * .44, 0, 7); c.fill(); icon('🔑', x, y + Math.sin(now / 240) * cs * .04, '#ffd43b', .66); }
      else if (t === '-') { if (st.m >> L.leaves.indexOf(i) & 1) return; c.fillStyle = 'rgba(8,12,30,.3)'; c.beginPath(); c.arc(x + cs / 2, y + cs / 2, cs * .42, 0, 7); c.fill(); icon('🌿', x, y, '#9dfcc0', .62); }
      else { const ok = !Puzzle.left(L, shown); tile(x, y + cs * .05, .05, ok ? '#7a5200' : '#3b4256'); tile(x, y, .06, ok ? '#ffc21a' : '#6b7285'); icon(ok ? '🚩' : '🔒', x, y, ok ? '#10162b' : '#e9edf7', .6); if (ok && !calmV) { c.strokeStyle = `rgba(255,214,60,${.5 + .4 * Math.sin(now / 160)})`; c.lineWidth = cs * .09; box(c, x - cs * .03, y - cs * .03, cs * 1.06, cs * 1.06, cs * .26); c.stroke(); } }
    }); }
    for (const i of st.c) { let X = i % L.w, Y = i / L.w | 0; const f = crates.get(i); if (f !== undefined && k < 1) { X = f % L.w + (X - f % L.w) * k; Y = (f / L.w | 0) + (Y - (f / L.w | 0)) * k; } const x = X * cs, y = Y * cs; tile(x, y + cs * .07, .05, '#6e4218', .14); tile(x, y - cs * .02, .05, '#c98544', .14); c.strokeStyle = '#8d5826'; c.lineWidth = cs * .07; box(c, x + cs * .16, y + cs * .09, cs * .68, cs * .68, cs * .06); c.stroke(); c.beginPath(); c.moveTo(x + cs * .2, y + cs * .72); c.lineTo(x + cs * .8, y + cs * .14); c.stroke(); }
  }
  const key = e => { const c = e.key.toLowerCase(); if (c === 'z' || c === 'u' || e.key === 'Backspace') { e.preventDefault(); back(); } else if (c === 'r') again(); else if (c === 'h') hint(); else if (e.key === 'Escape' && state === 'playing') leave(); else if (e.code === 'Space' && state === 'ready' && !e.target.closest('button, a')) { e.preventDefault(); start(); } };
  function leave() { if (own) return own.back(); state = 'ready'; look(); open(); }
  $('pz').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ({ undo: back, redo: again, hint, list: leave })[b.id](); });
  return { open, start, turn, key, menu, solved, play(o) { own = o; start(); }, stop() { special = null; own = null; bar(false); $('score').previousElementSibling.textContent = 'Score'; shown = ''; } };
})();
