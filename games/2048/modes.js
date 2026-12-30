/* 2048: three more ways to play. The daily board, powers you earn, and watching the computer play. */
'use strict';
// ---- Every day: the same board and the same tiles for everybody, 100 moves ----
{
  const MOVES = 100, WEEK = ['cross', '4', 'hex', 'stones', '5', 'crates', '3'];   // ✏️ EDIT: how many moves, and which board on which day (Sunday first)
  const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, MEDALS = ['', '🥉', '🥈', '🥇'], NAMES = ['no medal', 'bronze', 'silver', 'gold'];
  let day = '', S = null, done = false; const clean = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const setup = () => ({ ...R.BOARDS[WEEK[new Date(day + 'T12:00').getDay()]], seed: R.seedOf('mishmash 2048 ' + day) }), medal = n => S.marks ? S.marks.filter(m => n >= m).length : 0;
  const keep = () => { S.log = done ? '' : g.log; store.set('2048-daily', S); };
  function open() {
    day = keyOf(new Date()); const s = clean(store.get('2048-daily', {})); S = { day, log: '', best: 0, tries: 0, marks: null, days: clean(s.days) };
    if (s.day === day) { if (typeof s.log === 'string') S.log = s.log; S.best = +s.best || 0; S.tries = +s.tries || 0; if (Array.isArray(s.marks) && s.marks.length === 3) S.marks = s.marks.map(Number); }
    start(S.log); if (!S.marks) { const d = day; Brain.ask({ ask: 'marks', o: setup(), moves: MOVES }).then(a => { if (a.marks && S.day === d) { S.marks = a.marks.sort((x, y) => x - y); store.set('2048-daily', { ...S, log: done ? '' : g && mode === 'daily' ? g.log : S.log }); if (mode === 'daily') hud(); } }); }
  }
  function start(log) { done = false; hideCard(); g = R.start(setup()); if (log) g = R.rerun(g, R.tokens(log)); view.set(g, !log); say(); hud(); GS.played('2048'); if (over100()) finish(); }
  const over100 = () => g.moves >= MOVES || R.stuck(g.G, g.cells), say = () => tip(`Today: <b>${setup().name}</b>. The same tiles for everybody. Get as many points as you can in ${MOVES} moves!`);
  function hud() {
    chips('Points', num(g.score), 'Moves left', MOVES - g.moves); const m = S.marks, top = m ? Math.max(m[2] * 1.15, g.score) : 1, pos = x => Math.min(100, x / top * 100) + '%';
    $('goalbar').innerHTML = `<p><span>${m ? 'Beat the computer' : 'The computer is playing today’s board …'}</span><b>${S.best ? 'Best today: ' + num(S.best) : ''}</b></p>` + (m ? `<div class="par" role="img" aria-label="Bronze ${m[0]}, silver ${m[1]}, gold ${m[2]} points"><i style="width:${pos(g.score)}"></i>${m.map(x => `<u style="left:${pos(x)}"></u>`).join('')}</div><div class="medals" aria-hidden="true">${m.map((x, i) => `<span class="${g.score >= x ? 'on' : ''}">${MEDALS[i + 1]} ${num(x)}</span>`).join('')}</div>` : '');
    const box = $('week'); box.textContent = ''; for (let i = 6; i >= 0; i--) { const d = new Date(day + 'T12:00'); d.setDate(d.getDate() - i); const r = clean(S.days[keyOf(d)]), c = el('span', i ? '' : 'today'); c.append(el('small', '', d.toLocaleDateString('en', { weekday: 'short' })), el('b', '', r.s ? MEDALS[r.m] || '✓' : '·')); c.title = r.s ? num(r.s) + ' points' : 'Not played'; box.append(c); }
  }
  function finish() {
    done = true; const h = g, m = medal(g.score), isNew = S.tries > 0 && g.score > S.best; S.tries++; if (g.score > S.best) S.best = g.score; S.days[day] = { s: S.best, m: medal(S.best) }; for (const k of Object.keys(S.days).sort().slice(0, -60)) delete S.days[k]; keep(); GS.result('2048-daily', 1); hud();
    setTimeout(() => { if (g !== h || mode !== 'daily') return; GS.sfx(m ? 'win' : 'level'); if (m === 3) GS.confetti(120); showCard(m ? `${MEDALS[m]} ${NAMES[m][0].toUpperCase() + NAMES[m].slice(1)}!` : 'Done for this try', S.marks && m < 3 ? `${num(S.marks[m])} points for ${NAMES[m + 1]}. The tiles stay the same, so you can plan.` : 'You beat the strongest computer player!', [['Try again', () => { S.log = ''; start(''); }, true], ['📤 Share', shareDay], ['Look at the board', hideCard]], { big: num(h.score), best: isNew }); }, 450);
  }
  const SQUARES = ['⬛', '⬜', '⬜', '🟦', '🟦', '🟦', '🟩', '🟩', '🟨', '🟨', '🟧', '🟥'];
  function shareDay() {
    const rows = []; g.cells.forEach((v, i) => (rows[g.G.row[i]] = rows[g.G.row[i]] || []).push(v === R.STONE || v === R.CRATE || v === R.CRATE2 ? '🟫' : v >= R.STAR ? '⭐' : SQUARES[Math.min(v, 11)] || '🟪')); const wide = Math.max(...rows.map(r => r.length));
    const text = `🔢 2048 daily, ${new Date(day + 'T12:00').toLocaleDateString('en', { day: 'numeric', month: 'short' })}: ${num(S.best)} points ${MEDALS[medal(S.best)]}\n${rows.map(r => (g.G.hex ? '  '.repeat((wide - r.length) / 2) + (r.length % 2 === wide % 2 ? '' : ' ') : r.length < wide ? '⬛'.repeat((wide - r.length) / 2) : '') + r.join('')).join('\n')}\n${location.href.split(/[?#]/)[0]}#daily`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text }).catch(() => {}); else GS.copyLink(text, 'Copied! Paste it anywhere 📋');
  }
  MODES.daily = { open, close() { keep(); }, leave() { keep(); }, can: () => !done, tip: () => `<b>${setup().name}</b>, ${MOVES} moves.`, after() { hud(); if (over100()) finish(); else keep(); }, fresh() { S.log = ''; start(''); } };
}

// ---- Powers: points fill the bar, a full bar gives the next power ----
{
  // ✏️ EDIT: the powers. first = how many you have at the start, pick = how many tiles you choose
  const POWERS = [{ k: 'h', ic: '🔨', name: 'Smash', say: 'Tap a tile to smash it.', pick: 1, first: 1 }, { k: 'f', ic: '❄', name: 'Freeze', say: '', pick: 0, first: 1 }, { k: 's', ic: '⇄', name: 'Swap', say: 'Tap two tiles. They change places.', pick: 2, first: 0 }, { k: 'm', ic: '🔀', name: 'Mix', say: '', pick: 0, first: 0 }, { k: 'd', ic: '⬆', name: 'Double', say: 'Tap a tile to double it.', pick: 1, first: 0 }];
  const need = k => 150 * k + 50 * k * (k - 1); let end = false, aim = null;   // points for power number k: 150, 400, 750 …
  const earned = () => { let k = 0; while (g.score >= need(k + 1)) k++; return k; };
  function have() { const e = earned(), list = R.tokens(g.log); return POWERS.map((p, i) => p.first + Math.floor((e + 4 - i) / 5) - list.filter(t => t[0] === p.k).length); }
  const keep = () => store.set('2048-power', { seed: g.seed, log: g.log, over: end });
  function open() { const s = store.get('2048-power', {}); aim = null; view.pick = null; if (s && !s.over && typeof s.log === 'string' && s.log && Number.isFinite(s.seed)) { end = false; g = R.start({ ...R.BOARDS[4], seed: s.seed }); g = R.rerun(g, R.tokens(s.log)); view.set(g); hud(); say(); GS.played('2048'); } else fresh(); }
  function fresh() { end = false; stop(); hideCard(); g = R.start({ ...R.BOARDS[4], seed: freshSeed() }); view.set(g, true); hud(); say(); keep(); GS.played('2048'); }
  const say = () => tip(g.frost ? `❄ No new tile for <b>${g.frost} more ${g.frost > 1 ? 'moves' : 'move'}</b>.` : 'Merge to fill the bar. A full bar gives you a <b>power</b>.');
  function hud() {
    const n = have(), e = earned(), from = need(e), to = need(e + 1); chips('Score', num(g.score), 'Best', num(Math.max(g.score, GS.best('2048-power') || 0))); $('undo').disabled = !g.log;
    $('goalbar').innerHTML = `<p><span>Next power: ${POWERS[e % 5].ic} ${POWERS[e % 5].name}</span><b>${num(to - g.score)} points</b></p><div class="par"><i style="width:${(g.score - from) / (to - from) * 100}%"></i></div>`;
    const box = $('powers'); if (box.children.length !== 5) { box.textContent = ''; POWERS.forEach((p, i) => { const b = el('button', 'pow'); b.append(el('span', 'ic', p.ic), el('b', '', p.name), el('i', '')); b.onclick = () => use(i); box.append(b); }); }
    [...box.children].forEach((b, i) => { b.disabled = end || n[i] < 1; b.lastChild.textContent = Math.max(0, n[i]); b.classList.toggle('on', !!aim && aim.p === POWERS[i]); b.setAttribute('aria-label', `${POWERS[i].name}, ${Math.max(0, n[i])} left`); });
  }
  function stop() { aim = null; view.pick = null; view.cursor = -1; view.busy(0); }
  function use(i) {
    const p = POWERS[i]; if (end || cardOpen() || have()[i] < 1) return; if (aim && aim.p === p) { stop(); hud(); return say(); }
    if (!p.pick) { stop(); return run(p.k); }
    aim = { p, at: [] }; view.pick = c => R.isTile(g.cells[c]) && !aim.at.includes(c); view.cursor = g.cells.findIndex(v => v > 0); view.busy(0); hud(); tip(`<b>${p.name}.</b> ${p.say}`); GS.say(`${p.name}. Choose a tile with the arrow keys and press Enter. Escape stops.`);
  }
  function choose(c) { if (!aim || c < 0 || !R.isTile(g.cells[c]) || aim.at.includes(c)) return; aim.at.push(c); GS.sfx('click'); if (aim.at.length < aim.p.pick) return view.busy(0); const t = aim.p.k + aim.at.map(R.cellChar).join(''); stop(); run(t); }
  function run(t) {
    const r = R.act(g, t); if (!r) return; view.move(r, g, 1.6); GS.sfx({ h: 'hit', f: 'pop', s: 'place', m: 'clear', d: 'level' }[t[0]]); GS.say(POWERS.find(p => p.k === t[0]).name + ' used.'); MODES.power.after(r);
  }
  $('stage').addEventListener('click', e => { if (mode !== 'power' || !aim || e.target.closest('.overlay')) return; const b = $('board').getBoundingClientRect(); choose(view.cellAt(e.clientX - b.left, e.clientY - b.top)); });
  MODES.power = {
    open, close() { stop(); keep(); }, leave() { keep(); }, can: () => !end && !aim, tip: () => '', fresh() { if (end || !g.moves) return fresh(); showCard('Start again?', `This one ends with ${num(g.score)} points.`, [['Start again', fresh, true], ['Keep playing', hideCard]]); },
    after() {
      const before = this.n || 0, e = earned(); this.n = e; hud(); say(); GS.best('2048-power', g.score); if (e > before && before) { GS.tone(660, .12, 'sine', .1, .15); GS.tone(990, .16, 'sine', .1, .24); }
      if (R.stuck(g.G, g.cells)) { if (have().some((n, i) => n > 0 && POWERS[i].k !== 'f')) tip('No way left. <b>Use a power!</b>'); else { end = true; const h = g; setTimeout(() => { if (g !== h || mode !== 'power') return; GS.sfx('lose'); hud(); showCard('Game over', `Biggest tile: ${num(2 ** R.biggest(g.cells))}. You earned ${earned()} powers.`, [['Try again', fresh, true], ['Undo', undo]], { big: num(g.score), best: g.score >= GS.best('2048-power') }); }, 500); } }
      keep();
    },
    undo() { end = false; stop(); hud(); say(); keep(); },
    key(e) {
      const n = +e.key; if (n >= 1 && n <= 5 && !cardOpen()) { use(n - 1); return true; } if (!aim || cardOpen()) return false; if (e.code === 'Escape') { stop(); hud(); say(); return true; }
      const d = g.G.dirs.indexOf(KEYS[e.code]); if (d >= 0) { const [x, y] = view.way(d), c = view.cursor; for (let i = 0; i < g.G.N; i++) if (g.G.x[i] === g.G.x[c] + x && g.G.y[i] === g.G.y[c] + y) { view.cursor = i; view.busy(0); GS.say(tileName(g.cells[i])); return true; } return true; }
      if (e.code === 'Enter' || e.code === 'Space') { if (e.target.closest('.pow')) return false; choose(view.cursor); return true; } return false;
    },
  };
}

// ---- Watch the computer play, and what it thinks about ----
{
  const PACE = [1600, 1000, 650, 420, 260, 150, 80, 34, 12, 0], BOARDS = [['4', '4×4'], ['5', '5×5'], ['stones', 'Stones'], ['hex', '⬡ Hive']];   // ✏️ EDIT: the speeds, from slow to fast
  let on = false, play = false, kind = '4', run = 0, marks = [], shown = 0, drawn = 0, top = 0, T = null, futures = []; const speed = () => Math.min(10, Math.max(1, +$('speed').value || 4));
  function fresh(cells) {
    run++; hideCard(); const b = R.BOARDS[kind]; g = cells ? R.start({ ...b, seed: freshSeed(), cells: cells.cells, first: 0, score: cells.score }) : R.start({ ...b, seed: freshSeed() }); marks = []; top = R.biggest(g.cells); view.set(g, true); boxes(); chips('Score', num(g.score), 'Moves', 0); $('marks').textContent = ''; setPlay(true);
  }
  function boxes() {   // one small future for every way
    const box = $('futures'); box.textContent = ''; box.classList.toggle('six', g.G.hex); futures = g.G.dirs.map(d => { const f = el('div', 'fut'), c = el('canvas'), w = el('span', 'w', ARROW[d]), v = el('i'), l = el('small'); const bar = el('div', 'par'); bar.append(v); f.append(c, w, bar, l); box.append(f); return { f, c, v, l }; });
    $('kinds').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
  }
  function show(a) {   // what it thinks: every way, what the board would look like, and how much it likes that
    T = a; const best = a.values[a.best];
    futures.forEach((x, d) => { const v = a.values[d], t = g.cells.slice(), ok = v !== null; if (ok) R.slide(g.G, t, d); Art.mini(x.c, g.G, t, true); const diff = ok ? best - v : 0; x.f.className = 'fut' + (d === a.best ? ' best' : ok ? '' : ' no'); x.v.style.width = ok ? Math.max(3, 100 * Math.exp(-diff / 40000)) + '%' : '0'; x.l.textContent = d === a.best ? 'Best' : !ok ? 'Blocked' : v < best * .8 ? 'Risky' : diff < 4000 ? 'Also good' : diff < 30000 ? 'Okay' : 'Weak'; });
    tip(`<b>${ARROW[g.G.dirs[a.best]]} ${SAYS[g.G.dirs[a.best]]}.</b> ${a.why ? a.why.join(' ') : ''}`); $('looked').textContent = `It looked at ${num(a.looked)} boards for this move.`;
  }
  const rest = ms => new Promise(ok => setTimeout(ok, ms)), awake = () => new Promise(ok => { if (!document.hidden) return ok(); const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); ok(); } }; document.addEventListener('visibilitychange', f); });
  async function loop() {
    const me = ++run; while (play && on && me === run) {
      const p = PACE[speed() - 1], slow = p >= 150, a = await Brain.ask(question(g, p > 300 ? 2 : 1, true)); if (me !== run || !on) return; if (document.hidden) await awake(); if (!(a.best >= 0)) return finish();
      const now = performance.now(); if (slow || now - shown > 260) { shown = now; show(a); } if (slow) await rest(p * .55); if (me !== run || !on || (!play && slow)) return; step(a, p); await rest(slow ? p * .45 : p); }
  }
  function step(a, p) {
    const r = R.act(g, String(a.best)), now = performance.now(); if (!r) return; if (p >= 80) view.move(r, g, p < 150 ? .6 : 1); else if (now - drawn > 30) { drawn = now; view.set(g); } if (p >= 260) sound(r); $('score').textContent = num(g.score); $('best').textContent = num(g.moves);
    const b = R.biggest(g.cells); if (b > top) { top = b; if (b >= 7) { const c = el('span', '', `${num(2 ** b)} at move ${num(g.moves)}`); $('marks').prepend(c); if (b >= 11) { GS.confetti(60); GS.sfx('level'); } } }
  }
  function finish() { setPlay(false); view.set(g); const h = g; showCard('No way left', `The computer made ${num(2 ** R.biggest(g.cells))} in ${num(g.moves)} moves.`, [['Watch again', () => fresh(), true], ['Look at the board', hideCard]], { html: `<div class="big">${num(h.score)}</div>` }); }
  function setPlay(v) { play = v; $('pause').textContent = v ? '⏸ Pause' : '▶ Go on'; $('step').disabled = v; if (v) loop(); }
  async function single() { if (play) return; const a = await Brain.ask(question(g, 2, true)); if (play || !(a.best >= 0) || a.values.length !== g.G.dirs.length) return; if (T && T.key === g.log) { step(a, 400); T = null; const b = await Brain.ask(question(g, 2, true)); if (b.best >= 0 && !play) { show(b); T.key = g.log; } } else { show(a); T.key = g.log; } }
  BOARDS.forEach(([k, n]) => { const b = el('button', '', n); b.dataset.k = k; b.onclick = () => { kind = k; fresh(); }; $('kinds').append(b); });
  $('pause').onclick = () => setPlay(!play); $('step').onclick = single; $('again').onclick = () => fresh(); $('speed').oninput = () => { store.set('2048-speed', speed()); $('speed').setAttribute('aria-valuetext', speed() === 10 ? 'As fast as it can' : 'Speed ' + speed()); };
  $('mine').onclick = () => { const s = store.get('2048-state', null), h = s && Array.isArray(s.tiles) && s.tiles.length ? revive(s, R.BOARDS[4]) : null; if (!h) return GS.toast('Play a normal game first.'); kind = '4'; fresh(h); GS.toast('It plays on from your board. Your own game stays as it is.', 2800); };
  MODES.watch = {
    open() { on = true; $('speed').value = Math.min(10, Math.max(1, store.get('2048-speed', 4))); fresh(); }, close() { on = play = false; run++; }, leave() {},
    key(e) { if (cardOpen() || e.target.closest('button')) return false; if (e.code === 'Space' || e.code === 'KeyP') { setPlay(!play); return true; } if (e.code === 'ArrowRight' && !play) { single(); return true; } return false; },
  };
}
