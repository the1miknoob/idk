// "Win in 3": every day a new problem with exactly one right first move. The thinking part has proven every one of them (they are in problems.js).
'use strict';
const Daily = (() => {
  const DAYS = ['hex', 'four', 'checkers', 'tumble', 'ultimate', 'five', 'snails'];   // ✏️ EDIT: which game on which day (Sunday first)
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), days = () => DAYS.map(id => PROBLEMS[id] && PROBLEMS[id].length ? id : 'four');
  const of = day => { const id = days()[(day + 4) % 7], l = PROBLEMS[id]; return { id, k: Math.floor(day / 7) % l.length, day }; }, tag = p => `${p.id}:${p.k}`;
  const mem = () => { const m = obj(S.more.daily), n = k => Number.isInteger(m[k]) && m[k] > 0 ? m[k] : 0; return S.more.daily = { last: n('last'), run: n('run'), best: n('best'), done: (Array.isArray(m.done) ? m.done : []).filter(x => typeof x === 'string' && x.length < 20).slice(0, 999) }; };
  const solvedToday = () => mem().last === today(), run = () => { const m = mem(); return m.last >= today() - 1 ? m.run : 0; };
  function open(p, tries = 0) {
    const [text, n] = PROBLEMS[p.id][p.k], r = gameRead(Games[p.id], 0, text), t = r.states[r.states.length - 1].t; if (location.hash !== '#daily') history.pushState(null, '', '#daily');
    begin(p.id, { foe: 'daily', me: t, swap: t, text, opt: 0, counted: true, extra: { ...p, n, left: n, tries: tries + 1, base: r.moves.length } });
  }
  const again = () => open(g.extra, g.extra.tries), mine = () => g && g.foe === 'daily';
  function next() { const m = mem(), all = Object.keys(PROBLEMS).flatMap(id => PROBLEMS[id].map((_, k) => ({ id, k }))), left = all.filter(p => !m.done.includes(tag(p))); const l = left.length ? left : all; open(l[Math.random() * l.length | 0]); }
  function solved() {
    const x = g.extra, m = mem(), first = !m.done.includes(tag(x)); if (first) m.done.push(tag(x)); if (x.day === today() && m.last !== x.day) { m.run = m.last === x.day - 1 ? m.run + 1 : 1; m.last = x.day; if (m.run > m.best) m.best = m.run; } save(); GS.result('bench-daily', 1); GS.sfx('win'); GS.confetti(); board.ui.win = g.G.line ? g.G.line(cur()) : null; board.wake(); say('Solved!');
    const at = g; begin.t = setTimeout(() => { if (g !== at) return; const row = el('div', { className: 'row' }), add = (label, cls, f) => { const b = el('button', { className: 'btn ' + cls, textContent: label }); b.onclick = f; row.append(b); };
      $('card').replaceChildren(el('h2', { textContent: 'Solved!' }), el('p', { textContent: `${x.tries === 1 ? 'At the first try' : `After ${x.tries} tries`}${x.helped ? ', with a hint' : ''}. ${m.run > 1 && x.day ? `That's ${m.run} days in a row!` : `You have solved ${m.done.length} so far.`}` }), row); add('▶ Another one', 'gold primary', next); add('👀 See the board', '', () => $('overlay').classList.remove('show')); add('All games', '', shelf); $('overlay').classList.add('show'); }, GS.calm() ? 500 : 1300);
  }
  on('begin', () => { if (mine()) $('title').textContent = `Win in ${g.extra.n}`; });
  on('words', () => { if (!mine()) return; const x = g.extra, l = x.left; return g.moves.length === x.base ? `You are red. Win in ${x.n} moves, whatever Blue does!` : `Right! ${l === 1 ? 'Now finish it.' : `${l} moves to go.`}`; });
  on('after', (s0, m, s1) => {
    if (!mine()) return; const at = g, x = g.extra, n = g.moves.length; if (s0.t !== g.me) { if (!x.miss) return; g.wait = true; say('Now Blue can stop you. Look for another way!'); GS.sfx('error'); const b = el('button', { className: 'btn gold', textContent: '↺ Try again' }); b.onclick = again; $('extra').hidden = false; $('extra').replaceChildren(b); marksOnly(); b.focus({ preventScroll: true }); return true; }
    if (s1.w === g.me) { solved(); return true; } if (s1.t !== s0.t) x.left--; g.wait = true; chips(); const t0 = performance.now();
    ask({ game: g.id, pos: posText(s1), kind: 'judge', me: g.me, n: x.left }, r => { if (g !== at || g.moves.length !== n) return; x.miss = !r.ok && !r.error || x.left < 1; const M = g.G.moves(s1), a = M[r.i >= 0 ? r.i : 0]; begin.t = setTimeout(() => { if (g !== at || g.moves.length !== n) return; g.wait = false; GS.say(`Blue: ${g.G.tell(s1, a)}.`); play(a); }, Math.max(0, 550 - (performance.now() - t0))); }); return true;
  });
  const marksOnly = () => { chips(); board.draw(); };
  on('undo', () => { if (!mine()) return; if (g.moves.length > g.extra.base) again(); else say('This is the start of the problem.'); return true; }); on('again', () => { if (mine()) { again(); return true; } });
  on('hint', () => { if (!mine()) return; const at = g, n = g.moves.length, s = cur(); g.extra.helped = true; ask({ game: g.id, pos: posText(s), kind: 'forced', n: g.extra.left }, r => { if (g !== at || g.moves.length !== n || !r.all) return; const m = g.G.moves(s)[r.all[0]], p = m === undefined ? [] : g.G.path(s, m); sel = []; marks(); if (typeof p[0] === 'number') { board.ui.hint = p.slice(0, 1); board.wake(); say(p.length > 1 ? 'Start with this one.' : 'Look here.'); } else say(p[0] ? 'Turn the wheel ' + p[0] + '.' : 'No idea this time.'); }); return true; });
  on('route', h => { if (h !== 'daily') return; if (!mine()) open(of(today())); return true; });
  return { key() { const p = of(today()), done = solvedToday(); special('k-daily', '🧩', 'Win in 3', done ? run() > 1 ? `Solved! ${run()} days in a row` : 'Solved for today!' : `Today: ${INFO[p.id].name}`, () => done ? next() : open(p)).classList.toggle('done', done); }, open, of, today, next };
})();
window.Daily = Daily;
