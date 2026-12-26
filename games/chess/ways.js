// More ways to play: who, which color, a clock, and the fun kinds of chess. Also the clocks themselves, giving up and offering a draw.
'use strict';
window.Ways = (() => {
  // ✏️ EDIT: the clocks: minutes + extra seconds after every move
  const CLOCKS = [['', 'No clock'], ['1+0', '1 min'], ['3+2', '3 min + 2 s'], ['5+0', '5 min'], ['10+0', '10 min'], ['15+10', '15 min + 10 s']];
  const parse = t => { const m = /^(\d{1,3}(?:\.5)?)\+(\d{1,2})$/.exec(t || ''); return m && +m[1] > 0 && +m[1] <= 180 ? { base: +m[1] * 60000, inc: +m[2] * 1000 } : null; };
  const label = t => { const c = parse(t); return c ? (CLOCKS.find(x => x[0] === t) || [0, `${c.base / 60000} min${c.inc ? ` + ${c.inc / 1000} s` : ''}`])[1] : 'No clock'; };

  // ---------- The clocks: game.clock = { base, inc, w, b (milliseconds left), run: whose clock is running, at: since when } ----------
  let timer = 0, warned = false;
  const left = col => { const c = game.clock; return Math.max(0, c[col] - (c.run === col && !c.paused ? performance.now() - c.at : 0)); };
  const make = (t, old) => { const c = parse(t); if (!c) return null; const n = k => old && Number.isFinite(old[k]) && old[k] > 0 ? Math.min(old[k], 36e6) : c.base; return { t, base: c.base, inc: c.inc, w: n('w'), b: n('b'), run: '', at: 0, paused: false }; };
  const text = ms => { const s = ms < 10000 ? Math.ceil(ms / 100) / 10 : Math.ceil(ms / 1000), m = Math.floor(s / 60); return ms < 10000 ? `0:0${s.toFixed(1)}`.replace('0:010.0', '0:10') : m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
  function begin() {   // a new game, or one that was saved
    clearInterval(timer); warned = false; const c = game.clock; if (c && game.moves.length && !game.over) { c.run = cur().turn; pause(true); } draw(); if (c) timer = setInterval(tick, 100);
  }
  function moved(col) {   // somebody made a move: their clock stops, the other one runs
    const c = game.clock; if (!c || game.over) return stop(); const now = performance.now();
    if (c.run === col && !c.paused) c[col] = Math.max(1, c[col] - (now - c.at)) + c.inc; c.run = other(col); c.at = now; draw();
  }
  function turned() { const c = game.clock; if (c && c.run && !game.over && c.run !== cur().turn) { c[c.run] = left(c.run); c.run = cur().turn; c.at = performance.now(); } draw(); }   // (after taking a move back)
  function stop() { const c = game.clock; if (c && c.run) { c[c.run] = left(c.run); c.run = ''; } draw(); }
  function tick() {
    const c = game.clock; if (!c || puzzle) return draw(); if (game.over) { if (c.run) stop(); return; } if (!c.run || c.paused) return; const ms = left(c.run); draw();
    if (ms < 10000 && !warned && (game.mode === 'friend' || c.run === game.human)) { warned = true; GS.tone(880, .09, 'square', .05); GS.tone(880, .09, 'square', .05, .16); GS.say('Ten seconds left'); }
    if (ms <= 0) {   // time is up: a loss, but a draw when the other side has only a king
      const loser = c.run, alone = !game.kind && cur().b.every(p => !p || colorOf(p) === loser || p.toLowerCase() === 'k'); c[loser] = 0; c.run = ''; thinking = false; selected = -1; targets = [];
      finish({ winner: alone ? 'draw' : other(loser), why: alone ? 'Time is up, but a king alone can\'t win' : `Time is up for ${loser === 'w' ? 'White' : 'Black'}` });
    }
  }
  function pause(quiet) {
    const c = game.clock; if (!c || !c.run || c.paused || game.over || puzzle) return; c[c.run] = left(c.run); c.paused = true; draw(); save();
    $('overlay-box').innerHTML = `<h2>⏸ Paused</h2><p>${quiet ? 'Your clocks are waiting for you.' : 'Both clocks stand still.'}</p><div class="row"><button class="btn gold" id="go-on">▶ Go on</button></div>`; $('overlay').classList.add('show');
    $('go-on').onclick = () => { $('overlay').classList.remove('show'); c.paused = false; c.at = performance.now(); draw(); if (game.clock === c && game.mode === 'ai' && cur().turn !== game.human && !thinking) maybeComputer(); }; $('go-on').focus();
  }
  function draw() {
    const c = !puzzle && game.clock; 
    for (const [id, col] of [['top-clk', flipped ? 'w' : 'b'], ['bottom-clk', flipped ? 'b' : 'w']]) {
      const el = $(id); el.hidden = !c; if (!c) continue; const ms = left(col), t = text(ms); if (el.textContent !== t) el.textContent = t;
      const cls = `clk${c.run === col ? ' run' : ''}${ms < 20000 ? ' low' : ''}${c.paused ? ' paused' : ''}`; if (el.className !== cls) el.className = cls; el.setAttribute('aria-label', `${col === 'w' ? 'White' : 'Black'}: ${t} left. Pause`);
    }
  }
  const snap = () => ({ t: game.clock.t, w: left('w'), b: left('b') });
  const spare = col => game.clock ? Math.min(left(col) / 28 + game.clock.inc * .7, left(col) / 4) : Infinity;   // how long the computer may think about one move

  // ---------- Planning ahead: while the computer thinks, tap your piece and a square. The move is made right after the answer, if it's possible then ----------
  function pre(i) {
    if (game.over || game.mode !== 'ai' || cur().turn === game.human || i > 63) return; const own = cur().b[i] && colorOf(cur().b[i]) === game.human, p = game.pre;
    if (p && p.to === undefined && i !== p.from) { game.pre = { from: p.from, to: i }; sound('select'); GS.say(`Planned: ${sqName(p.from)} to ${sqName(i)}`); } else game.pre = own && !(p && (p.from === i || p.to !== undefined)) ? { from: i } : null; render();
  }
  function fire() { const p = game.pre, g = game; if (!p || cur().turn !== game.human || game.over) return; game.pre = null; if (p.to === undefined) { if (cur().b[p.from] && colorOf(cur().b[p.from]) === game.human) pickUp(p.from); return render(); } const l = legalMoves(cur()).filter(m => m.from === p.from && (m.to === p.to || m.land === p.to)), m = l.find(x => x.promo === 'q') || l[0]; if (!m) return render(); setTimeout(() => { if (game === g && humanTurn()) play(m); }, 90); }

  // ---------- Giving up, and a draw ----------
  function finish(end) { game.end = end; $('overlay').classList.remove('show'); checkEnd(false); save(); render(); draw(); }
  function giveUp() {
    if (game.over || puzzle || !game.moves.length) return GS.toast(game.over ? 'This game is over already' : 'Nothing to give up yet', 2200); const col = game.mode === 'friend' ? cur().turn : game.human, word = col === 'w' ? 'White' : 'Black';
    if (!confirm(game.mode === 'friend' ? `${word} gives up?` : 'Give up this game?')) return; thinking = false;
    if (game.mode === 'far') return Far.giveUp(); finish({ winner: other(col), why: game.mode === 'friend' ? `${word} gave up` : 'You gave up' });
  }
  let asked = -99;
  async function offer() {
    if (game.over || puzzle || !game.moves.length) return GS.toast('A draw is something for later in the game', 2400);
    if (game.mode === 'far') return GS.toast('Make your move, then tick “Offer a draw” when you send it', 3400);
    if (game.mode === 'friend') { if (confirm('Do you both want a draw?')) finish({ winner: 'draw', why: 'You both agreed' }); return; }
    const p = Play.foe(), n = game.moves.length, g = game; if (!humanTurn()) return GS.toast('Ask when it\'s your turn', 2000); if (n - asked < 10 && n >= asked) return game.clock ? GS.toast('You asked just now', 2000) : Play.say('You asked just now. Let\'s play a bit more.', 'think');
    asked = n; const r = game.kind ? null : await Play.ask('look', Play.lineOf(), { nodes: 90000, ms: 600, top: 1 }); if (game !== g || game.moves.length !== n || game.over) return;
    const mine = r && r[0] ? r[0].score : 0;   // (seen from your side)
    const answer = (t, mood) => game.clock ? GS.toast(`${p.name}: ${t}`, 3200) : Play.say(t, mood);
    if (r && n > 16 && (mine > 90 || (Math.abs(mine) <= 40 && n >= 50))) { answer('Good idea. A draw it is!', 'happy'); finish({ winner: 'draw', why: `${p.name} agreed to a draw` }); } else answer(mine < -40 ? 'No thanks, I like my pieces here.' : 'Not yet, there\'s still a lot to play for.', 'think');
  }

  // ---------- The card with everything to choose from ----------
  const pick = {};
  const seg = (id, list) => `<div class="seg" data-way="${id}">${list.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(pick[id]) === v}"${String(pick[id]) === v ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`;
  const step = (id, v, unit) => `<div class="step"><button class="btn" data-step="${id}" data-by="-1" aria-label="Less">➖</button><b>${v} <small>${unit}</small></b><button class="btn" data-step="${id}" data-by="1" aria-label="More">➕</button></div>`;
  function open() { Object.assign(pick, { mode: S.mode, side: S.side, clock: S.clock || '', kind: S.kind || '', table: !!S.table, own: S.clock && !CLOCKS.some(c => c[0] === S.clock) }); body(); $('ways').showModal(); need('kinds.js').then(body, () => {}); }
  function body() {
    const c = parse(pick.clock) || { base: 6e5, inc: 5000 }, kinds = [['', 'Normal chess', 'The one everybody knows', '♟'], ...(window.Kinds ? Object.entries(Kinds.LIST).filter(([k, x]) => !(x.modes && !x.modes.includes(pick.mode))).map(([k, x]) => [k, x.name, x.line, x.ic]) : [])];
    if (!kinds.some(k => k[0] === pick.kind)) pick.kind = ''; const won = store.get('chess-kinds', {});   // (a star for the kinds you've won already)
    $('ways-body').innerHTML = `<div class="label">Who plays?</div>${seg('mode', [['ai', '🤖 Computer'], ['friend', '👥 Two here'], ['far', '🔗 By link']])}
      ${pick.mode === 'friend' ? '<label class="toggle">The phone lies between us (turns the far side around) <input type="checkbox" id="way-table"' + (pick.table ? ' checked' : '') + '></label>' : `<div class="label">I play as</div>${seg('side', [['w', '<i class="side"></i>White'], ['b', '<i class="side b"></i>Black'], ['random', '🎲 Random']])}`}
      ${pick.mode === 'far' ? '' : `<div class="label">⏱ Clock</div><div class="picks ways-clk">${CLOCKS.map(([v, t]) => `<button data-clock="${v}" aria-pressed="${!pick.own && pick.clock === v}"${!pick.own && pick.clock === v ? ' class="on"' : ''}>${t}</button>`).join('')}<button data-clock="own" aria-pressed="${!!pick.own}"${pick.own ? ' class="on"' : ''}>My own</button></div>
      ${pick.own ? `<div class="steps">${step('min', c.base / 60000, 'min each')}${step('inc', c.inc / 1000, 's extra')}</div>` : ''}`}
      ${kinds.length > 1 ? `<div class="label">Kind of chess</div><div class="kinds">${kinds.map(([k, n, l, ic]) => `<button class="big-key${pick.kind === k ? ' on' : ''}" data-kind="${k}" aria-pressed="${pick.kind === k}"><span class="ic">${ic}</span><span><b>${n}${won[k] && won[k].w > 0 ? ' ⭐' : ''}</b><small>${l}</small></span></button>`).join('')}</div>` : ''}`;
  }
  const ways = $('ways');
  ways.addEventListener('click', e => {
    const s = e.target.closest('[data-way] button'), c = e.target.closest('[data-clock]'), k = e.target.closest('[data-kind]'), t = e.target.closest('[data-step]'); if (!s && !c && !k && !t) return;
    if (s) pick[s.parentNode.dataset.way] = s.dataset.v; if (k) pick.kind = k.dataset.kind;
    if (c) { pick.own = c.dataset.clock === 'own'; pick.clock = pick.own ? (parse(pick.clock) ? pick.clock : '10+5') : c.dataset.clock; }
    if (t) { const q = parse(pick.clock), by = +t.dataset.by; let m = q.base / 60000, x = q.inc / 1000; if (t.dataset.step === 'min') m = Math.max(1, Math.min(180, m + by * (m + (by < 0 ? -1 : 0) >= 60 ? 10 : m + (by < 0 ? -1 : 0) >= 20 ? 5 : 1))); else x = Math.max(0, Math.min(60, x + by * (x + (by < 0 ? -1 : 0) >= 10 ? 5 : 1))); pick.clock = `${m}+${x}`; }
    const sel = c ? `[data-clock="${c.dataset.clock}"]` : k ? `[data-kind="${k.dataset.kind}"]` : t ? `[data-step="${t.dataset.step}"][data-by="${t.dataset.by}"]` : `[data-way="${s.parentNode.dataset.way}"] [data-v="${s.dataset.v}"]`, top = $('ways-body').scrollTop; body(); $('ways-body').scrollTop = top; const f = ways.querySelector(sel); if (f) f.focus({ preventScroll: true });
  });
  ways.addEventListener('change', e => { if (e.target.id === 'way-table') pick.table = e.target.checked; });
  $('ways-go').addEventListener('click', () => {
    if (pick.mode !== 'far' && otherWaits() && !confirm(WAITS)) return; if (S.mode !== 'far' && pick.mode !== 'far' && !puzzle && game.moves.length > 1 && !game.over && !game.practice && !confirm(Play.leaveText())) return; if (S.mode !== 'far' && pick.mode !== 'far' && !puzzle) Play.gaveUp(); ways.close();
    Object.assign(S, { mode: pick.mode, side: pick.side, kind: pick.kind, table: pick.table }); if (pick.mode !== 'far') S.clock = pick.clock; if (S.table && S.mode === 'friend') S.autoFlip = false; saveS(); const col = S.side === 'random' ? (Math.random() < .5 ? 'w' : 'b') : S.side;
    if (S.mode === 'far') need('far.js').then(() => Far.create(col, S.kind), () => GS.toast('This needs the internet the first time')); else newGame(); seeBoard();
  });
  for (const id of ['top-clk', 'bottom-clk']) $(id).addEventListener('click', () => { if (game.clock && !game.clock.run) GS.toast('The clock starts with the first move', 2000); else pause(); });
  GS.onAway(() => pause(true)); document.addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && !e.target.closest('input, textarea, dialog') && !e.ctrlKey && !e.metaKey) pause(); });
  return { turned, pre, fire, snap, open, make, begin, moved, stop, draw, giveUp, offer, spare, label, pause, parse };
})();
