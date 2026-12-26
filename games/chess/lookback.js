// Looking back at a game so you learn from it: every move gets a mark, the turning points get one plain sentence, and you can try again from there.
'use strict';
window.LookBack = (() => {
  // ✏️ EDIT: how long the computer thinks about every position, and about the ones that look like a mistake; and how many turning points it shows
  const QUICK = { nodes: 26000, ms: 450 }, DEEP = { nodes: 170000, ms: 1100 }, MOST = 6;
  const RED = '#e5484d', GREEN = '#1f9d63';
  let run = 0, at = 0, kept = null;   // kept: the game you looked at while you try something from the middle of it
  const find = (pos, x) => x && legalMoves(pos).find(y => sameMove(x, y));
  const num = k => `${Math.floor(k / 2) + 1}${k % 2 ? '…' : '.'}`;
  const person = col => game.mode === 'friend' ? (col === 'w' ? 'White' : 'Black') : col === game.human ? 'You' : game.mode === 'far' ? 'Your friend' : Play.foe().name;
  const theirs = t => t.replace(/\byour\b/g, 'their').replace(/\bYour\b/g, 'Their').replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they');
  // What else gets lost in the next few moves after the first answer? (so "it takes a pawn" doesn't hide that a rook falls next)
  function later(pos, line) {
    let p = pos, sum = 0, worst = '', first = ''; for (let i = 0; i < Math.min(5, line.length); i++) { const m = find(p, line[i]); if (!m) break; const v = m.captured ? VALUE[m.captured.toLowerCase()] : 0; if (i % 2) sum -= v; else { sum += v; if (!i) first = v; else if (v > 250 && (!worst || v > VALUE[worst])) worst = m.captured.toLowerCase(); } p = makeMove(p, m); }
    return worst && first < 250 && sum > 220 ? ` Soon after that your ${NAME[worst]} is lost too.` : '';
  }
  const say = n => Play.setNote(n && { lb: true, show: true, arrows: [], ...n });

  // Best move and score of a position in the game; the score is seen from White, like everywhere on this page
  async function look(k, opt) {
    const pos = game.positions[k], moves = legalMoves(pos); if (!moves.length) return { score: inCheck(pos) ? (pos.turn === 'w' ? -MATE : MATE) : 0, best: null, mate: 0 };
    const r = (await Play.ask('look', Play.lineOf(k), { ...opt, top: 1, steps: 5 }) || [])[0], best = find(pos, r); if (!best) return analyzePos(pos);
    const s = r.mate ? Math.sign(r.mate) * (MATE - 2 * Math.abs(r.mate) + 1) : Math.max(-3000, Math.min(3000, r.score)); return { score: pos.turn === 'w' ? s : -s, best, san: toSAN(pos, best, moves), mate: r.mate, pv: r.pv || [] };
  }
  function mark(k, a, b) {   // how good was move k? a: the position before it, b: after it
    const pos = game.positions[k], sign = pos.turn === 'w' ? 1 : -1, had = a.score * sign, got = b.score * sign, isBest = sameMove(game.moves[k].m, a.best), one = legalMoves(pos).length === 1;
    const loss = isBest ? 0 : Math.max(0, winPct(had) - winPct(got)), cls = one ? 'forced' : isBest ? 'best' : loss <= 2 ? 'excellent' : loss <= 5 ? 'good' : loss <= 10 ? 'inaccuracy' : loss <= 20 ? 'mistake' : 'blunder';
    return { cls, loss, had, mover: pos.turn, acc: one ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669)), best: a.best, bestSan: a.san, bestScore: a.score, after: b.score, missedMate: isMate(had) && had > 0 && !(isMate(got) && got > 0) };
  }
  async function start(tour) {
    if (!game.moves.length || game.kind) return; const id = ++run, g = game, n = g.moves.length, E = [], sig = gameSig(), stopped = () => id !== run || game !== g || !!puzzle || gameSig() !== sig, t0 = analysisRun;
    $('an-start').hidden = $('an-result').hidden = true; $('an-progress').hidden = false; if (tour) say({ ply: -1, text: 'Let me look at your game…', mood: 'think' });
    const part = (k, all, more) => { $('an-bar').style.width = k / all * 100 + '%'; $('an-progress-text').textContent = more || `Looking at move ${Math.min(n, Math.ceil(k / 2) || 1)} of ${Math.ceil(n / 2)}…`; };
    for (let k = 0; k <= n; k++) { E.push(await look(k, QUICK)); if (stopped() || t0 !== analysisRun) return; part(k, n * 1.25); }
    const again = E.slice(0, n).map((e, k) => ({ k, r: mark(k, e, E[k + 1]) })).filter(x => x.r.loss > 7).sort((a, b) => b.r.loss - a.r.loss).slice(0, 9); let c = 0;   // (a closer look where it matters)
    for (const { k } of again) { for (const j of [k, k + 1]) { E[j] = await look(j, DEEP); if (stopped() || t0 !== analysisRun) return; } part(n + n * .25 * ++c / again.length, n * 1.25, 'Looking closer at the turning points…'); }
    g.positions.forEach((p, k) => evalCache.set(posKey(p), E[k])); const moves = g.moves.map((x, k) => mark(k, E[k], E[k + 1])), acc = c => { const l = moves.filter(r => r.mover === c); return l.length ? l.reduce((s, r) => s + r.acc, 0) / l.length : null; };
    review = { sig, moves, first: E[0].score, acc: { w: acc('w'), b: acc('b') }, turns: turns(moves, E) }; $('an-progress').hidden = true; render(); GS.result('chess-lookback', 1);
    if (tour) { const l = review.turns.length; say({ ply: shownPly(), text: l ? `I found ${l} turning point${l > 1 ? 's' : ''} in this game. Shall we look?` : 'No big mistakes in this game. Well played!', mood: 'happy', btns: l ? [['▶ Show me', 'lb-0']] : [] }); }
  }
  // The moments that decided the game, each with a plain sentence
  function turns(moves, E) {
    const l = moves.map((r, k) => ({ r, k })).filter(({ r, k }) => r.best && E[k + 1].best && (r.loss >= 10 || r.missedMate));
    const weight = x => x.r.loss + (game.mode !== 'friend' && x.r.mover === game.human ? 25 : 0);   // (your own mistakes teach you the most)
    return l.sort((a, b) => weight(b) - weight(a)).slice(0, MOST).sort((a, b) => a.k - b.k).map(({ r, k }) => {
      const before = game.positions[k], after = game.positions[k + 1], reply = E[k + 1].best, own = game.mode === 'friend' || r.mover === game.human, next = moves[k + 1], seen = !own && next && ['best', 'excellent', 'forced'].includes(next.cls);
      let text = ChessCoach.why(after, reply, E[k + 1].mate, before, r.best) + (E[k + 1].mate > 0 ? '' : later(after, E[k + 1].pv || [])), better = ChessCoach.hint(before, r.best, E[k].mate).say; if (!own) { text = theirs(text).replace(/^Now their king/, 'Now the king').replace(/can take their/, 'could take their'); better = theirs(better); }
      if (r.missedMate && !/mate/.test(text)) text = `${own ? 'You' : 'They'} could have forced checkmate here.`;
      return { k, own, seen, text: seen ? `${text} And you saw it!` : text, better, reply, best: r.best, bestSan: r.bestSan, had: r.had, cls: r.cls };
    });
  }

  // ---------- The panel ----------
  function list() {
    const t = review.turns || []; if (!t.length) return '<p class="moves-empty">No big mistakes. Well played! 🎉</p>';
    return t.map((x, i) => `<button class="moment" data-turn="${i}"><span class="cls" style="background:${x.seen ? GREEN : CLASSES[x.cls].color}">${x.seen ? '✓' : CLASSES[x.cls].icon}</span> <b>${num(x.k)} ${game.moves[x.k].san}</b> · ${person(game.positions[x.k].turn)}<small>${x.text}</small></button>`).join('');
  }
  function sum() {   // one line about the whole game
    const mine = review.moves.filter(r => game.mode === 'friend' || r.mover === game.human), top = mine.filter(r => r.cls === 'best' || r.cls === 'excellent').length; let row = 0, long = 0; for (const r of mine) { row = r.loss <= 5 ? row + 1 : 0; long = Math.max(long, row); }
    const you = game.mode === 'friend' ? 'You two' : 'You'; return `${you} found ${top} very good move${top === 1 ? '' : 's'}${long > 3 ? `, and ${long} good ones in a row` : ''}.`;
  }

  // ---------- The tour: one turning point after the other, right at the board ----------
  function show(i, better) {
    const t = review && review.turns[i]; if (!t) return; at = i; const ply = better ? t.k : t.k + 1, who = person(game.positions[t.k].turn), last = i === review.turns.length - 1, next = last ? ['Done', 'lb-done'] : ['Next ▶', `lb-${i + 1}`];
    goTo(ply); say(better ? { ply, text: `Better: ${t.bestSan}. ${t.better}`, mood: 'happy', arrows: [[t.best, GREEN]], btns: [['↻ Try again from here', 'lb-try'], next] }
      : { ply, text: `Move ${Math.floor(t.k / 2) + 1}: ${who} played ${game.moves[t.k].san}. ${t.text}`, mood: t.seen ? 'happy' : 'wow', arrows: [[t.reply, t.own ? RED : GREEN]], btns: [['What was better?', 'lb-better'], next] });
    render(); GS.say(t.text);
  }

  // ---------- Try again from the middle of the game ----------
  function retry() {
    if (!kept) kept = { game, review, i: at }; const { game: g, review: r, i } = kept, t = r.turns[i], other = t.own ? '' : person(g.positions[t.k].turn); kept.tried = false;
    newGame({ mode: 'ai', level: g.level, human: g.positions[t.k].turn, fen: g.fen, moves: g.moves.slice(0, t.k).map(x => Play.slim(x.m)), counted: true, practice: true });
    say({ ply: t.k, text: other ? `Now you play for ${other}. What would you do here?` : 'Your turn again! What would you play now?', mood: 'think', btns: [['Show me', 'lb-tell'], ['Back', 'lb-back']] }); seeBoard();
  }
  function tried(m) {   // your new move, looked at right away
    const t = kept && kept.review.turns[kept.i], g = game; if (!t || kept.tried || g.moves.length !== t.k + 1) return false; kept.tried = true;
    const back = ['Back', 'lb-back'], good = text => { say({ ply: -1, text, mood: 'happy', btns: [back] }); GS.sfx('point'); GS.result('chess-again', 1); };
    if (sameMove(m, t.best)) { good('Yes! That\'s the best move here. Now play on.'); return true; }
    Play.ask('look', Play.lineOf(t.k + 1), { nodes: 90000, ms: 700, top: 1 }).then(r => {
      if (game !== g || !r || !r[0]) return; if (winPct(t.had) - winPct(-r[0].score) <= 7) return good('That works well too. Now play on.');
      const pos = g.positions[t.k + 1], rm = find(pos, r[0]); say({ ply: t.k + 1, text: rm ? ChessCoach.why(pos, rm, r[0].mate, g.positions[t.k], t.best) : 'There\'s something better.', mood: 'think', arrows: rm ? [[rm, RED]] : [], btns: [['↻ Once more', 'lb-try'], ['Show me', 'lb-tell'], back] }); render();
    }); return true;
  }
  function tell() { const t = kept && kept.review.turns[kept.i]; if (!t) return; if (game.moves.length !== t.k) retry(); say({ ply: t.k, text: `${t.bestSan}: ${t.better}`, mood: 'happy', arrows: [[t.best, GREEN]], btns: [['Back', 'lb-back']] }); render(); }
  function back() { if (!kept) return say(null); const k = kept; kept = null; game = k.game; thinking = false; analysisRun++; review = k.review; viewIndex = null; selected = -1; targets = []; hintMove = null; $('overlay').classList.remove('show'); flipped = game.mode !== 'friend' && game.human === 'b'; show(k.i, true); }
  function over(r) { say({ ply: -1, text: r.winner === 'draw' ? `This time it's a draw. ${r.why}.` : r.winner === game.human ? 'You won it this time!' : 'Not this time. Want another try?', mood: r.winner === game.human ? 'happy' : 'think', btns: [['↻ Once more', 'lb-try'], ['Back', 'lb-back']] }); }
  function click(k) { const w = k.slice(3); if (/^\d+$/.test(w)) show(+w); else ({ better: () => show(at, true), try: retry, tell, back, done: () => { say(null); goTo(null); } })[w](); }
  document.addEventListener('click', e => { const t = e.target.closest('[data-turn]'); if (t) show(+t.dataset.turn); });
  return { start, list, sum, click, tried, over, stop: () => { run++; }, forget: () => { kept = null; }, person };
})();
