// The battle of the day: the same battle for everybody, made from the date. Three goals, a result to share, the last
// seven days to catch up on, and a streak that forgives one missed day. (It plays through campaign.js, like a mission.)
(function (root) {
  'use strict';
  const O = root.CVTOwn || (typeof require === 'function' && require('./own.js')), R = root.CVT, DAY = 864e5, T0 = Date.UTC(2026, 11, 20);
  // Which made-up battle belongs to which day: 3 signs for every day (which try, a good number of turns, how many pieces you may lose).
  // Every one of them was played by the computer against itself, so none of them is unfair. After the last one they start again, mirrored.
  const PICK = '1z91ua3zb4ze1r51u80z50n71z62z72z40zb3z71z77zb3y91x60tbbz32k55zc6z94z60r30z83z90z91m94r72u60y90s52sb1mb1u63z60q80k93d90o90u90z92s52z40p90x93z96t54za2z42u70z61a50z43ta0x91l6az31z16z72u52q90e04za0q90r81z50k62z67u30za2z82za0z76z84ya1x60wa4k44z90900r51x84p21w52zb4y54z93z97a40z50ya4z43j82xa0zf0z70za5o96k72z41w83za3j90z94zb7i62t82z62p60z90zb3z55i90m81z51n22ze1zb3w70z92z65z60o30b00za1zd5h60kc0z63t80j41k40q81p7';
  // ✏️ EDIT: what General Clank says about his battles
  const LINES = ['I made this one in the bath.', 'Fresh from the workshop. Careful, still hot!', 'My best one yet. I say that every day.', 'I tested it on my cat. The cat won.', 'This one looks easy. It\'s a trap.', 'I drew the map on a napkin.', 'Same time as always? Good.', 'I didn\'t sleep. I made this.', 'Today I will win. Probably.', 'Please say something nice about it.', 'No pancakes were harmed.', 'I put my whole heart in it. And some screws.', 'If you win, you may pick tomorrow\'s snack.'];
  const GIFTS = [{}, { air: 1 }, { med: 1 }, { ice: 1 }, { vest: 1 }, { helm: 1 }, { air: 1 }, { pawn: 2 }, { med: 1 }];
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const today = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - T0) / DAY), keyOf = n => new Date(T0 + n * DAY).toISOString().slice(0, 10);
  const say = (n, o) => new Date(T0 + n * DAY).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  function flip(D) { const c = D.c.map(() => ''), g = c.slice(), to = (i, b) => (7 - Math.floor(i / 8) - b) * 8 + i % 8; D.c.forEach((v, i) => { if (v) c[to(i, O.bigOf(v))] = v; }); D.g.forEach((v, i) => { g[to(i, 0)] = v; }); return { ...D, c, g, vip: D.vip < 0 ? -1 : to(D.vip, O.bigOf(D.c[D.vip])) }; }
  const made = new Map();
  function battle(n) {   // day n as a mission
    if (!Number.isInteger(n) || n < 0) return null;
    if (made.has(n)) return made.get(n);
    const L = PICK.length / 3, i = n % L, [k, quick, keep] = [...PICK.slice(i * 3, i * 3 + 3)].map(c => parseInt(c, 36)), r = rng(n * 77 + 5), pick = a => a[Math.floor(r() * a.length)];
    let D = O.dream(rng(i * 131 + k * 9973 + 7)); if (Math.floor(n / L) % 2) D = O.check(flip(D));
    const gift = pick(GIFTS), goals = [['win'], r() < .25 && D.c.includes('Q') ? ['queen'] : ['keep', keep], D.w === 'hold' || r() < .25 ? ['undo'] : ['quick', quick]];
    const m = { id: 'd' + n, day: n, nr: 0, n: D.n, i: D.i, D, w: D.w, lim: D.lim, side: 'c', gift, goals, keep, quick, talk: [['clank', LINES[n % LINES.length]]] };
    made.set(n, m); return m;
  }
  const goalText = ([k, n]) => k === 'win' ? 'Win the battle' : k === 'queen' ? 'Keep your queen safe' : k === 'undo' ? 'Take back no move' : k === 'keep' ? (n ? `Lose at most ${n} ${n === 1 ? 'piece' : 'pieces'}` : 'Lose no piece') : `Win in ${n} turns or less`;
  // the days that were won, counted back from today: one missed day is fine, two in a row are not
  function streak(days, n) { const won = d => days[keyOf(d)] && days[keyOf(d)].s & 1; let c = 0, miss = 0; for (let d = n; d >= 0; d--) { if (won(d)) { c++; miss = 0; } else if (d < n && ++miss > 1) break; } return c; }
  // one sign for every turn: 1 nothing, 2 you hit something, 3 you lost a piece, 4 both
  function story(states) {
    const hp = s => R.unitsOf(s.cells, 't').reduce((a, [, u]) => a + u.hp, 0), men = s => s.cells.filter(u => u && u.s === 'c').length; let out = '';
    for (let k = 0; k < states.length - 1; k += 2) { const a = states[k], b = states[Math.min(k + 2, states.length - 1)]; out += 1 + (hp(b) < hp(a) ? 1 : 0) + (men(b) < men(a) ? 2 : 0); }
    return out;
  }
  const API = { battle, today, keyOf, streak, story, goalText, PICK };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  window.CVT_DAY = function (G) {
    const { $, store } = G, C = G.modes().camp, A = window.CVT_ART, M = window.CVTMissions; if (!C || PICK.length < 30) return null;
    const make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const button = (text, fn, cls) => { const b = make('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; };
    let P = store.get('cvt-day', {}); if (!P || typeof P !== 'object' || !P.days || typeof P.days !== 'object') P = { days: {}, best: 0 };
    let undos = 0, pick = 0;
    const save = () => store.set('cvt-day', P), bits = v => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1), of = n => P.days[keyOf(n)] || { s: 0 }, days = n => n + (n === 1 ? ' day' : ' days');
    const D = make('dialog', 'camp day'); D.setAttribute('aria-label', 'Battle of the day'); document.body.append(D);
    const top = make('div', 'camp-top'), body = make('div', 'camp-body'), left = make('div', 'day-left'), side = make('div', 'camp-side'), fire = make('b', 'camp-stars'), quit = button('✕', () => D.close(), 'icon-btn');
    quit.setAttribute('aria-label', 'Close'); top.append(make('h2', '', '📅 Battle of the day'), fire, quit); body.append(left, side); D.append(top, body);
    D.addEventListener('close', () => { if (D.keep) { D.keep = false; return; } if (!G.waiting()) G.leave(); G.resume(); }); D.addEventListener('click', e => { if (e.target === D) D.close(); });
    const hide = () => { D.keep = true; D.close(); };
    // a small picture of the battle
    function picture(B) {
      const b = make('div', 'mini-board'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', `The battlefield: ${O.counts(B).c} chess pieces against ${O.counts(B).t} enemies`);
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) { const i = col * 8 + 7 - row, q = make('div', ((row + col) % 2 ? 'dk ' : '') + (B.g[i] ? 'l-' + B.g[i] : '')); b.append(q); }
      B.c.forEach((c, i) => { if (!c) return; const big = O.bigOf(c), e = make('i', B.vip === i ? 'vip' : ''), w = big ? 2 : 1; e.style.cssText = `left:${Math.floor(i / 8) * 12.5}%;top:${(7 - i % 8 - (w - 1)) * 12.5}%;width:${12.5 * w}%;height:${12.5 * w}%`; e.innerHTML = O.isChess(c) ? G.pieceSVG(O.CHESS[c]) : O.isAgent(c) ? G.tankSVG('agent', O.AGENTS[c]) : G.tankSVG(c); b.append(e); });
      return b;
    }
    const squares = t => { const d = make('div', 'turns'), n = { 2: 0, 3: 0, 4: 0 }; [...String(t || '')].forEach(c => { d.append(make('i', 't' + c)); n[c] = (n[c] || 0) + 1; }); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${String(t).length} turns: you hit something in ${n[2] + n[4]} of them and lost a piece in ${n[3] + n[4]}`); return d; };
    function shareIt(n) {
      const q = of(n), m = battle(n), row = [...String(q.q || '')].map(c => ['', '⬜', '🟩', '🟥', '🟨'][c]).join('').replace(/((?:⬜|🟩|🟥|🟨){10})/gu, '$1\n').trim();
      const text = `Modified Chess, ${say(n, { day: 'numeric', month: 'long' })}\n${m.i} ${m.n}\n${'⭐'.repeat(bits(q.s))}${'☆'.repeat(3 - bits(q.s))} won in ${O.turns(q.t)} (${q.lv})\n${row}\n${location.origin + location.pathname}#day`;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ text }).catch(() => {}); return text; }
      Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => GS.toast('📋 Copied! Paste it anywhere.'), () => prompt('Copy this:', text.replace(/\n/g, ' '))); return text;
    }
    const goalList = (m, got) => { const ul = make('ul', 'aims'); m.goals.forEach((g, i) => { const on = got >> i & 1, li = make('li', on ? 'got' : ''); li.append(make('span', 'st', '★'), goalText(g)); if (on) li.setAttribute('aria-label', goalText(g) + ', done'); ul.append(li); }); return ul; };
    function open(n) { G.stop(); const w = G.waiting(); pick = Number.isInteger(n) ? n : w && w.mode && w.mode[0] === 'day' ? w.mode[1].n : today(); if (!D.open) D.showModal(); draw(); (side.querySelector('.gold') || quit).focus({ preventScroll: true }); }
    function draw() {
      const n = today(), m = battle(pick), q = of(pick), s = streak(P.days, n); fire.textContent = s ? `🔥 ${days(s)}` : ''; fire.title = 'Days in a row. One missed day is fine.';
      left.textContent = ''; const week = make('div', 'week'); week.setAttribute('role', 'group'); week.setAttribute('aria-label', 'The last seven days');
      for (let d = Math.max(0, n - 6); d <= n; d++) { const o = of(d), b = make('button', (d === pick ? 'on ' : '') + (o.s & 1 ? 'won' : '')); b.type = 'button'; b.append(make('small', '', d === n ? 'Today' : say(d, { weekday: 'short' })), make('b', '', o.s & 1 ? '★'.repeat(bits(o.s)) : say(d, { day: 'numeric' }))); b.setAttribute('aria-label', `${d === n ? 'Today' : say(d, { weekday: 'long', day: 'numeric', month: 'long' })}${o.s & 1 ? `, won with ${bits(o.s)} of 3 stars` : ', not won yet'}`); b.setAttribute('aria-pressed', d === pick); b.onclick = () => { pick = d; GS.sfx('click'); draw(); left.querySelector('.week .on').focus(); }; week.append(b); }
      left.append(week, picture(m.D)); side.textContent = ''; side.scrollTop = 0;
      const say1 = make('div', 'say them'), t = make('p'); say1.innerHTML = A.face('clank'); t.append(make('b', '', 'General Clank'), m.talk[0][1]); say1.append(t);
      side.append(make('p', 'muted small', say(pick, { weekday: 'long', day: 'numeric', month: 'long' })), make('h3', '', `${m.i} ${m.n}`), make('p', 'camp-goal', '🎯 ' + O.goal(m.D, 'c')), say1);
      const g = Object.keys(m.gift)[0], u = g && M.UPS.find(v => v.k === g); if (u) { const p = make('p', 'gift'); p.append(make('span', 'ic', u.ic), make('b', '', `Today's present: ${u.n.toLowerCase()}. `), u.k === 'pawn' ? 'Two more pawns join you.' : u.s); side.append(p); }
      if (m.D.night) side.append(make('p', 'small', '🌙 It\'s dark: you only see what\'s near your pieces.'));
      side.append(goalList(m, q.s | 0)); if (q.q) side.append(squares(q.q));
      const go = make('div', 'camp-go'), w = G.waiting(), mine = w && w.mode && w.mode[0] === 'day' && w.mode[1].n === pick; go.append(C.levels());
      go.append(mine ? button('▶ Carry on', () => { hide(); G.resume(); }, 'gold') : button(q.s & 1 ? '▶ Play again' : '▶ Play', () => play(m), 'gold')); if (q.s & 1) go.append(button('📤 Share', () => shareIt(pick))); side.append(go);
    }
    function play(m) { undos = 0; if (C.start(m, {}, API2)) { if (D.open) hide(); GS.result('mc-day-played', 1); } }
    function over(o, won) {
      const m = C.now(), st = G.st, f = M.facts(m, st), c = $('card'), n = today(), sq = story(G.hist.map(h => h.st).concat(st)), queen = st.cells.some(u => u && u.s === 'c' && u.t === 'q');
      const got = won ? m.goals.reduce((a, [k, x], i) => a | ((k === 'win' || (k === 'queen' ? queen : k === 'undo' ? !undos : k === 'keep' ? f.lost <= x : f.turns <= x)) ? 1 << i : 0), 0) : 0, had = of(m.day);
      if (won) { P.days[keyOf(m.day)] = { s: had.s | got, ...(bits(got) >= bits(had.s) || !had.q ? { t: f.turns, q: sq.slice(0, 80), lv: G.S.level } : { t: had.t, q: had.q, lv: had.lv }) }; P.best = Math.max(P.best | 0, streak(P.days, n)); for (const k of Object.keys(P.days).sort().slice(0, -400)) delete P.days[k]; save(); GS.result('mc-day', 1); GS.result('mc-day-stars', bits(P.days[keyOf(m.day)].s)); }
      const s = streak(P.days, n), row = make('div', 'row'); c.textContent = ''; c.append(make('h2', '', won ? '🎉 You won the day!' : o.winner === 'draw' ? '🤝 Nobody won' : '💥 Not this time'));
      if (won) c.append(C.starRow(got)); else c.append(make('p', '', o.why + '.')); c.append(goalList(m, got), squares(sq), make('p', 'muted small', `${O.turns(f.turns)}, ${f.lost} ${f.lost === 1 ? 'piece' : 'pieces'} lost. Green: you hit something. Red: you lost a piece.`));
      if (won && s > 1) c.append(make('p', '', `🔥 ${days(s)} in a row!`));
      const again = button(won ? '↻ Play again' : '↻ Try again', () => play(m), won ? '' : 'gold'); if (won) row.append(button('📤 Share', () => shareIt(m.day), 'gold')); row.append(again);
      if (!won && G.S.level !== 'easy') row.append(button('🙂 Try it on easy', () => { G.S.level = 'easy'; G.saveS(); play(m); })); row.append(button('📅 Other days', () => open(m.day))); if (G.look) G.look(row); c.append(row); c.scrollTop = 0; $('overlay').classList.add('show'); row.firstChild.focus({ preventScroll: true });
      if (won) { G.sound('win'); GS.confetti(got === 7 ? 160 : 90); } else G.sound('lose');
    }
    const API2 = {
      key: 'day', label: '📅 All days', tag: () => ({ n: C.now().day, undos, back: C.back() }), dress: C.dress, status: C.status, moved: C.moved, tap: C.tap, leave: C.leave, over, open: () => open(), undo() { undos++; },
      refresh(t) { const m = t && battle(t.n); if (!m || t.n > today() + 1) return false; undos = t.undos | 0; C.restore(m, {}, t.back); return true; },
      invite() { const n = today(), q = of(n), s = streak(P.days, n), b = make('button', 'big-key day-key'), t = make('span'); b.type = 'button'; b.innerHTML = '<span class="ic">📅</span>'; t.append(make('b', '', 'Battle of the day'), make('small', '', q.s & 1 ? `Won with ${bits(q.s)} of 3 stars.${s > 1 ? ` 🔥 ${days(s)}` : ''}` : battle(n).n + (s > 1 ? `. 🔥 ${days(s)}` : ''))); b.append(t); b.onclick = () => open(); return b; },
      get test() { return { P, open, play, share: shareIt, battle, today, D }; }, streak: () => streak(P.days, today()), won: () => Object.values(P.days).filter(d => d && d.s & 1).length, best: () => P.best | 0,
    };
    return API2;
  };
})(typeof window !== 'undefined' ? window : globalThis);
