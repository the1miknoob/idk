// The fun kinds of chess: their rules, and a computer player for them. In the page it gives the rules; as a worker it also thinks.
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./engine.js')); return; }
  const inWorker = typeof document === 'undefined'; if (inWorker) importScripts('engine.js');
  root.Kinds = factory(root.ChessEngine);
  if (inWorker) root.onmessage = e => { const { id, pos, opt } = e.data; let m = null; try { m = root.Kinds.best(pos, opt); } catch (err) {} root.postMessage({ id, m }); };
})(typeof self !== 'undefined' ? self : this, function (E) {
  const { colorOf, other, on, attacked, kingSq } = E, HAND = 'pnbrq', HILL = [27, 28, 35, 36];
  // ✏️ EDIT: names and texts. line: what's different in one line; rules: the short story (shown with the Rules button)
  const LIST = {
    x: { name: 'Shuffled start', ic: '🎲', line: 'Chess960: the back row is mixed up', goal: 'The back row is shuffled. To castle, tap your king and then your rook.', rules: ['The pieces behind the pawns start in a mixed order, the same for both sides. There are 960 ways.', 'Everything else is normal chess.', 'Castling: tap the king, then the rook. They land on the same squares as always, if nothing is in between and no square on the king\'s way is attacked.'] },
    h: { name: 'King of the hill', ic: '⛰', line: 'Bring your king to the middle and win', goal: 'Bring your king to one of the four squares in the middle, and you win.', rules: ['You also win when your king gets to one of the four marked squares in the middle (d4, e4, d5, e5).', 'Your king still can\'t step into check. Checkmate wins too.'] },
    c: { name: 'Three checks', ic: '⚡', line: 'Give check three times and win', goal: 'Every check counts. The third one wins!', rules: ['Whoever gives check for the third time wins.', 'Checkmate wins too, as always. Watch your king from the first move!'] },
    z: { name: 'Drop chess', ic: '📦', line: 'Crazyhouse: what you take comes back as yours', goal: 'Pieces you take become yours. Tap one next to your name, then an empty square.', rules: ['Every piece you take goes into your pocket and changes to your color.', 'Instead of a move you can put a piece from your pocket on any empty square, even with check or checkmate.', 'Pawns can\'t go on the first or last row. A pawn that became a queen turns back into a pawn when it\'s taken.'] },
    a: { name: 'Atomic', ic: '💥', line: 'Every capture explodes. Blow up the king!', goal: 'Every capture explodes. Blow up the other king, and keep yours away from trouble!', rules: ['When a piece is taken, everything on the squares around it explodes too, also the piece that took. Only pawns next to it survive.', 'Blow up the other king and you win. You can\'t blow up your own.', 'Kings can\'t take anything. When the two kings stand side by side, no check counts.'] },
    g: { name: 'Lose to win', ic: '🎁', line: 'Get rid of all your pieces first', goal: 'Everything is the other way around: whoever loses all pieces first wins. You must take when you can.', rules: ['Whoever has no pieces left wins. So give them away!', 'When you can take something, you have to. With more than one choice, you pick.', 'The king is a normal piece here: no check, no checkmate, no castling. A pawn can even become a king. No move left also wins.'] },
    r: { name: 'King race', ic: '🏁', line: 'First king on the last row wins', goal: 'Race your king to the last row. Nobody may give check!', rules: ['Both kings run to the last row (row 8). Who gets there first wins.', 'Giving check isn\'t allowed, for nobody.', 'If White gets there and Black can get there with the very next move, it\'s a draw.'] },
    o: { name: 'Pawn army', ic: '👥', line: 'Horde: 36 pawns against a normal army', goal: 'White has 36 pawns and no king. Black has to take every one of them.', rules: ['White has 36 pawns and no king. White wins with checkmate.', 'Black has the normal pieces and wins by taking all of the pawns (and what they turn into).', 'White\'s pawns on the first row may also go two steps.'] },
    f: { name: 'Fog', ic: '🌫', line: 'You only see where your pieces can go', modes: ['ai', 'far'], goal: 'You only see squares your pieces can go to. Take the king to win. Nobody warns you of a check!', rules: ['The board is full of fog. You see your own pieces and every square they can go to right now.', 'There\'s no check and no checkmate: you win by taking the king. Keep yours safe, because nobody warns you.', 'The computer plays fair: it only knows what its own pieces see and what it remembers.'] },
  };

  // ---------- Tables ----------
  const near = (i, list) => list.map(([r, c]) => [(i >> 3) + r, (i & 7) + c]).filter(([r, c]) => on(r, c)).map(([r, c]) => r * 8 + c), sq = [...Array(64).keys()];
  const KN = sq.map(i => near(i, [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]])), DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], KG = sq.map(i => near(i, DIRS));
  const RAY = sq.map(i => DIRS.map(([r, c]) => { const l = []; let y = (i >> 3) + r, x = (i & 7) + c; while (on(y, x)) { l.push(y * 8 + x); y += r; x += c; } return l; }));

  // The 960 back rows, in the usual numbering (518 is the normal one)
  function row960(n) {
    const row = Array(8).fill(null), free = k => { let j = -1; for (let i = 0; i < 8; i++) if (!row[i] && ++j === k) return i; }; row[1 + 2 * (n % 4)] = 'b'; n = Math.floor(n / 4); row[2 * (n % 4)] = 'b'; n = Math.floor(n / 4); row[free(n % 6)] = 'q'; n = Math.floor(n / 6);
    const [a, b] = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]][n], x = free(a), y = free(b); row[x] = row[y] = 'n'; for (const p of 'rkr') row[free(0)] = p; return row;
  }
  function start(kind, n = 0) {
    const p = E.startPosition(); p.kind = kind;
    if (kind === 'x') { const row = row960(n); row.forEach((t, c) => { p.b[c] = t; p.b[56 + c] = t.toUpperCase(); }); p.home = [row.indexOf('r'), row.lastIndexOf('r'), row.indexOf('k')]; }
    if (kind === 'c') p.checks = { w: 0, b: 0 }; if (kind === 'z') { p.hand = { w: [0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] }; p.made = []; } if (kind === 'g' || kind === 'r') p.castle = '';
    if (kind === 'r') { p.b.fill(null); [...'krbnNBRKqrbnNBRQ'].forEach((c, i) => { p.b[48 + i] = c; }); }
    if (kind === 'o') { for (let i = 32; i < 64; i++) p.b[i] = 'P'; for (const i of [25, 26, 29, 30]) p.b[i] = 'P'; p.castle = 'kq'; }
    return p;
  }

  // ---------- Rules ----------
  const hit = (pos, s, by) => { if (pos.kind === 'a') { const k = kingSq(pos.b, by); if (k >= 0 && KG[s].includes(k)) return false; } return attacked(pos.b, s, by); };   // (atomic: next to the other king nobody dares to shoot)
  const check = (pos, color = pos.turn) => { if (pos.kind === 'g' || pos.kind === 'f') return false; const k = kingSq(pos.b, color); return k >= 0 && hit(pos, k, other(color)); };
  const homes = pos => pos.home || [0, 7, 4];
  function pseudo(pos, capsOnly) {
    const { b, turn, kind } = pos, W = turn === 'w', out = [], add = (from, to, piece, captured, flag, promo) => { out.push({ from, to, piece, captured, flag, promo }); };
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || colorOf(p) !== turn) continue; const t = p.toLowerCase();
      if (t === 'p') {
        const dir = W ? -8 : 8, r = i >> 3, c = i & 7, one = i + dir, put = (to, cap, flag) => { if (to >> 3 === (W ? 0 : 7)) for (const q of kind === 'g' ? 'qrbnk' : 'qrbn') add(i, to, p, cap, flag, q); else add(i, to, p, cap, flag, ''); };
        if (!capsOnly && !b[one]) { put(one, null, ''); if ((r === (W ? 6 : 1) || (kind === 'o' && W && r === 7)) && !b[one + dir]) add(i, one + dir, p, null, 'double', ''); }
        for (const d of [-1, 1]) { if (c + d < 0 || c + d > 7) continue; const to = one + d; if (b[to]) { if (colorOf(b[to]) !== turn) put(to, b[to], ''); } else if (to === pos.ep) add(i, to, p, W ? 'p' : 'P', 'ep', ''); }
      } else if (t === 'n' || t === 'k') {
        for (const to of (t === 'n' ? KN : KG)[i]) if (!b[to]) { if (!capsOnly) add(i, to, p, null, '', ''); } else if (colorOf(b[to]) !== turn && !(t === 'k' && kind === 'a')) add(i, to, p, b[to], '', '');
        if (t === 'k' && !capsOnly && pos.castle) castles(pos, i, add);
      } else for (let d = t === 'b' ? 4 : 0; d < (t === 'r' ? 4 : 8); d++) for (const to of RAY[i][d]) { if (!b[to]) { if (!capsOnly) add(i, to, p, null, '', ''); continue; } if (colorOf(b[to]) !== turn) add(i, to, p, b[to], '', ''); break; }
    }
    if (kind === 'z' && !capsOnly) pos.hand[turn].forEach((n, k) => { if (!n) return; const p = W ? HAND[k].toUpperCase() : HAND[k]; for (let to = k ? 0 : 8; to < (k ? 64 : 56); to++) if (!b[to]) add(64 + k, to, p, null, 'drop', ''); });
    if (kind === 'g' && !capsOnly && out.some(m => m.captured)) return out.filter(m => m.captured);   // (you have to take)
    return out;
  }
  function castles(pos, i, add) {
    const { b, turn } = pos, W = turn === 'w', row = W ? 56 : 0, h = homes(pos), foe = other(turn); const calm = s => pos.kind === 'f' || !hit(pos, s, foe); if (i !== row + h[2] || !calm(i)) return;
    for (const [c, side] of [['K', 1], ['Q', 0]]) {
      const r = row + h[side], kt = row + (side ? 6 : 2), rt = row + (side ? 5 : 3); if (!pos.castle.includes(W ? c : c.toLowerCase()) || b[r] !== (W ? 'R' : 'r')) continue; let ok = true;
      for (let s = Math.min(i, r, kt, rt); s <= Math.max(i, r, kt, rt); s++) if (s !== i && s !== r && b[s]) ok = false;
      for (let s = Math.min(i, kt); ok && s <= Math.max(i, kt); s++) if (!calm(s)) ok = false;
      if (ok) { const x = pos.kind === 'x'; add(i, x ? r : kt, b[i], null, side ? 'castleK' : 'castleQ', ''); }
    }
  }
  function make(pos, m) {
    const b = pos.b.slice(), { turn, kind } = pos, W = turn === 'w', them = other(turn), row = W ? 56 : 0, np = { b, turn: them, castle: pos.castle, ep: -1, half: pos.half + 1, full: pos.full + (W ? 0 : 1), kind }, h = homes(pos); if (pos.home) np.home = pos.home;
    if (kind === 'z') { np.made = pos.made; np.hand = pos.hand; }
    if (m.flag === 'drop') { b[m.to] = m.piece; np.hand = { ...pos.hand, [turn]: pos.hand[turn].map((n, k) => k === m.from - 64 ? n - 1 : n) }; np.half = 0; }
    else if (m.flag === 'castleK' || m.flag === 'castleQ') { const s = m.flag === 'castleK' ? 1 : 0, r = b[row + h[s]]; b[m.from] = b[row + h[s]] = null; b[row + (s ? 6 : 2)] = m.piece; b[row + (s ? 5 : 3)] = r; }
    else {
      const cap = m.flag === 'ep' ? m.to + (W ? 8 : -8) : m.to; b[m.from] = null; if (m.captured) b[cap] = null; b[m.to] = m.promo ? (W ? m.promo.toUpperCase() : m.promo) : m.piece;
      if (m.captured || m.piece === 'p' || m.piece === 'P') np.half = 0; if (m.flag === 'double' && !(kind === 'o' && W && m.from > 55)) np.ep = (m.from + m.to) / 2;
      if (kind === 'z') { let made = pos.made; if (m.captured) { const k = made.includes(cap) ? 0 : HAND.indexOf(m.captured.toLowerCase()); np.hand = { ...pos.hand, [turn]: pos.hand[turn].map((n, j) => j === k ? n + 1 : n) }; made = made.filter(s => s !== cap); } if (made.includes(m.from)) made = made.map(s => s === m.from ? m.to : s); if (m.promo) made = [...made, m.to]; np.made = made; }
      if (kind === 'a' && m.captured) { b[m.to] = null; for (const s of KG[m.to]) if (b[s] && b[s] !== 'p' && b[s] !== 'P') b[s] = null; }
    }
    if (np.castle) { const gone = m.piece === (W ? 'K' : 'k'); let c = ''; for (const f of np.castle) { const w = f === 'K' || f === 'Q', base = w ? 56 : 0; if (w === W && gone) continue; if (b[base + h[2]] === (w ? 'K' : 'k') && b[base + h[f === 'K' || f === 'k' ? 1 : 0]] === (w ? 'R' : 'r')) c += f; } np.castle = c; }
    if (kind === 'c') np.checks = check(np) ? { ...pos.checks, [turn]: pos.checks[turn] + 1 } : pos.checks;
    return np;
  }
  // Is this move allowed? (np: the position after it)
  function fine(np, us) {
    const k = np.kind; if (k === 'g' || k === 'f') return true; const them = np.turn;
    if (k === 'a') { if (kingSq(np.b, us) < 0) return false; if (kingSq(np.b, them) < 0) return true; }
    if (check(np, us)) return false; return k !== 'r' || !check(np, them);
  }
  const lastRow = (b, k) => { const i = b.indexOf(k); return i >= 0 && i < 8; };
  function winner(pos) {   // 'w', 'b', 'draw' or '' (checkmate and stalemate are not in here, except where they mean something else)
    const { b, kind, turn } = pos;
    if (kind === 'h') { const k = b.indexOf(turn === 'w' ? 'k' : 'K'); return HILL.includes(k) ? other(turn) : ''; }
    if (kind === 'c') return pos.checks.w > 2 ? 'w' : pos.checks.b > 2 ? 'b' : '';
    if (kind === 'a' || kind === 'f') return !b.includes('K') ? 'b' : !b.includes('k') ? 'w' : '';
    if (kind === 'o') return b.some(p => p && colorOf(p) === 'w') ? '' : 'b';
    if (kind === 'g') return b.some(p => p && colorOf(p) === turn) ? '' : turn;
    if (kind === 'r') { const w = lastRow(b, 'K'), k = lastRow(b, 'k'); if (w && k) return 'draw'; if (k) return 'b'; if (w) return turn === 'b' && KG[b.indexOf('k')].some(s => s < 8 && (!b[s] || colorOf(b[s]) === 'w') && fine(make(pos, { from: b.indexOf('k'), to: s, piece: 'k', captured: b[s], flag: '', promo: '' }), 'b')) ? '' : 'w'; }
    return '';
  }
  const legal = pos => winner(pos) ? [] : pseudo(pos).filter(m => fine(make(pos, m), pos.turn)).map(m => pos.kind === 'x' && /^castle/.test(m.flag) ? { ...m, land: (m.from & 56) + (m.flag === 'castleK' ? 6 : 2) } : m);
  function ended(pos) {   // { winner, why } when the game is over by a special rule
    const w = winner(pos), { kind } = pos, name = w === 'w' ? 'White' : 'Black';
    if (w) return { winner: w, why: { h: `${name}'s king is on the hill`, c: 'The third check', a: 'The king blew up', f: 'The king was taken', o: 'All the pawns are gone', g: `${name} has no pieces left`, r: w === 'draw' ? 'Both kings made it' : 'First king on the last row' }[kind] };
    if (kind === 'g' && !legal(pos).length) return { winner: pos.turn, why: `${pos.turn === 'w' ? 'White' : 'Black'} has no move left, and that wins here` };
    if ((kind === 'x' && E.insufficientMaterial(pos.b)) || ('ca'.includes(kind) && pos.b.filter(Boolean).length === 2)) return { winner: 'draw', why: 'Not enough pieces left' };
    return null;
  }
  // Fog: which squares does this side see? Its own pieces and everywhere they can go
  function sight(pos, col) { const s = new Set(); pos.b.forEach((p, i) => { if (p && colorOf(p) === col) s.add(i); }); for (const m of pseudo({ ...pos, turn: col, ep: pos.turn === col ? pos.ep : -1 })) s.add(m.to); return s; }
  // Fog for the computer: the board as this side has to imagine it, made only from what it saw during the game
  function imagine(list, col) {
    const foe = other(col), K = foe === 'w' ? 'K' : 'k', is = p => p && colorOf(p) === foe, far = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7))), mem = list[0].b.map(p => is(p) ? p : null); let king = mem.indexOf(K), was = null;
    const come = (s, p) => { let at = -1; for (let t = 0; t < 64; t++) if (mem[t] === p && t !== s && !see.has(t) && (at < 0 || far(t, s) < far(at, s))) at = t; if (at >= 0) mem[at] = null; mem[s] = p; }; let see;
    for (const pos of list) {
      see = sight(pos, col); if (was) for (let s = 0; s < 64; s++) if (was.b[s] && colorOf(was.b[s]) === col && was.turn === foe && is(pos.b[s]) && !see.has(s)) { let by = -1; for (let t = 0; t < 64; t++) if (mem[t] && attacked(mem.map((p, i) => i === t ? p : i === s ? null : p ? '#' : null), s, foe)) by = t; const p = by >= 0 ? mem[by] : foe === 'w' ? 'N' : 'n'; if (by >= 0) mem[by] = null; mem[s] = p; }   // (something took a piece there)
      for (const s of see) { const p = is(pos.b[s]) ? pos.b[s] : null; if (p && mem[s] !== p) come(s, p); mem[s] = p; } if (mem.includes(K)) king = mem.indexOf(K); was = pos;
    }
    const now = list[list.length - 1], b = now.b.map((p, i) => p && colorOf(p) === col ? p : mem[i]);
    if (!b.includes(K)) { let at = -1; for (let t = 0; t < 64; t++) if (!see.has(t) && !b[t] && (at < 0 || far(t, king) < far(at, king))) at = t; if (at >= 0) b[at] = K; }
    return { ...now, b };
  }
  const extraKey = pos => (pos.checks ? pos.checks.w + '' + pos.checks.b : '') + (pos.hand ? pos.hand.w.join('') + '/' + pos.hand.b.join('') : '');

  // ======================================================================
  //  The computer player for these: looks a few moves ahead, with its own idea of what's good in every kind
  // ======================================================================
  const WIN = 100000, INF = 1e7, WORTH = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }, VAL = { x: WORTH, f: WORTH, h: WORTH, r: WORTH, c: { ...WORTH, q: 950 }, o: { ...WORTH, p: 75 }, a: { p: 100, n: 180, b: 210, r: 340, q: 720, k: 0 }, z: { p: 110, n: 300, b: 310, r: 390, q: 620, k: 0 }, g: { p: 110, n: 170, b: 170, r: 230, q: 190, k: 260 } };
  const MID = sq.map(i => 3.5 - Math.max(Math.abs((i >> 3) - 3.5), Math.abs((i & 7) - 3.5)));   // 0 at the edge, 3 in the middle
  function value(pos) {   // how good it looks for the side to move
    const { b, kind } = pos, val = VAL[kind]; let s = 0, all = 0, kw = -1, kb = -1;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue; const w = p < 'a', t = w ? p.toLowerCase() : p, r = w ? 7 - (i >> 3) : i >> 3; let v = val[t]; all++;
      if (t === 'p') v += kind === 'o' && w ? r * r * 1.6 : kind === 'g' ? 0 : r * 5 + (r > 4 ? (r - 4) * 18 : 0) + MID[i] * 7; else if (t === 'n') v += MID[i] * 11; else if (t === 'b') v += MID[i] * 6; else if (t === 'q') v += MID[i] * 2; else if (t === 'k') { if (w) kw = i; else kb = i; }
      s += w ? v : -v;
    }
    if (kind === 'g') return (pos.turn === 'w' ? -s : s) + 10;
    if (pos.hand) for (let k = 0; k < 5; k++) s += (pos.hand.w[k] - pos.hand.b[k]) * val[HAND[k]] * 1.12; if (pos.checks) s += [0, 110, 330, 9999][pos.checks.w] - [0, 110, 330, 9999][pos.checks.b];
    if (kind === 'r') { if (kw >= 0) s += (7 - (kw >> 3)) * 95; if (kb >= 0) s -= (7 - (kb >> 3)) * 95; }
    else if (kind === 'h') { const near = i => Math.min(...HILL.map(h => Math.max(Math.abs((h >> 3) - (i >> 3)), Math.abs((h & 7) - (i & 7))))); s += ((kb >= 0 ? near(kb) : 0) - (kw >= 0 ? near(kw) : 0)) * (all > 20 ? 14 : all > 12 ? 34 : 60); }
    else { const roof = (k, w) => { if (k < 0) return 0; let n = 0; for (const x of KG[k]) if (b[x] === (w ? 'P' : 'p')) n++; return n * 13 - MID[k] * (all > 12 ? 22 : -8); }; s += roof(kw, true) - roof(kb, false); }
    return (pos.turn === 'w' ? s : -s) + 10;
  }
  let nodes = 0, until = 0, past = null; const killers = [], now = () => Date.now();
  function sorted(pos, l, ply) { const val = VAL[pos.kind], k = killers[ply]; for (const m of l) m.o = m.captured ? 5000 + val[m.captured.toLowerCase()] * 8 - val[m.piece.toLowerCase()] : m.promo ? 4000 : k && k.from === m.from && k.to === m.to ? 3000 : (past[(m.from & 63) << 6 | m.to] || 0) + (m.flag === 'drop' ? 3 : MID[m.to]); return l.sort((x, y) => y.o - x.o); }
  function look(pos, depth, alpha, beta, ply) {
    if (!(++nodes & 255) && now() > until) throw 'time'; const w = winner(pos); if (w) return w === 'draw' ? 0 : w === pos.turn ? WIN - ply : ply - WIN; const chk = check(pos), calm = depth <= 0 && !chk; let best = -INF;
    if (depth <= -5 || ply > 30) return value(pos); if (calm) { if (pos.kind !== 'g') { best = value(pos); if (best >= beta) return best; if (best > alpha) alpha = best; } }
    let l = pseudo(pos, calm && pos.kind !== 'g'), any = false; if (calm && pos.kind === 'g' && !(l.length && l[0].captured)) return l.length ? value(pos) : WIN - ply;
    for (const m of sorted(pos, l, ply)) {
      const np = make(pos, m); if (!fine(np, pos.turn)) continue; any = true; const s = -look(np, depth - 1, -beta, -alpha, ply + 1);
      if (s > best) { best = s; if (s > alpha) { alpha = s; if (s >= beta) { if (!m.captured) { killers[ply] = m; const h = (m.from & 63) << 6 | m.to; past[h] = Math.min(2000, (past[h] || 0) + depth * depth); } break; } } }
    }
    return any || calm ? best : pos.kind === 'g' ? WIN - ply : chk ? ply - WIN : 0;
  }
  // opt: { depth, ms, noise: how much the scores wobble, slip: how often it just plays something }
  function best(pos, { depth = 3, ms = 700, noise = 0, slip = 0, seen = [], only = null } = {}) {
    const l = only || legal(pos); if (l.length < 2) return l[0] || null; for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; }
    past = Object.create(null); killers.length = 0; until = now() + ms; nodes = 0; const list = l.map(m => { const np = make(pos, m); return { m, np, s: 0, t: 0, old: seen.includes(E.posKey(np)) }; });
    if (slip && Math.random() < slip) { const x = list.find(x => winner(x.np) === pos.turn); return x ? x.m : l[0]; }
    for (let d = 1; d <= depth; d++) {
      let top = -INF; try { for (const x of list) { x.t = x.old ? -40 : -look(x.np, d - 1, -INF, noise ? INF : -top + 1, 1); if (x.t > top) top = x.t; } } catch (e) { if (e !== 'time') throw e; const done = list.filter(x => x.t !== x.s && x.t > list[0].s); if (list[0].t !== list[0].s && done.length) return done.sort((a, b) => b.t - a.t)[0].m; break; }
      for (const x of list) x.s = x.t; list.sort((a, b) => b.s - a.s); if (Math.abs(list[0].s) > WIN - 60) break;
    }
    if (noise) for (const x of list) x.s += (Math.random() + Math.random() - 1) * noise; return list.sort((a, b) => b.s - a.s)[0].m;
  }
  // ✏️ EDIT: how well an opponent with this rating plays the fun kinds
  const skill = elo => elo < 350 ? { depth: 1, noise: 260, slip: .3 } : elo < 600 ? { depth: 1, noise: 170, slip: .14 } : elo < 900 ? { depth: 2, noise: 130, slip: .05 } : elo < 1200 ? { depth: 2, noise: 55, slip: 0 } : elo < 1500 ? { depth: 3, noise: 35, ms: 1500 } : elo < 1800 ? { depth: 3, noise: 0, ms: 900 } : elo < 2000 ? { depth: 5, ms: 900 } : { depth: 9, ms: elo > 2100 ? 2200 : 1400 };
  const api = { LIST, HILL, start, legal, make, check, ended, winner, extraKey, best, skill, value, row960, sight, imagine, count: () => nodes };
  E.kinds = api; return api;
});

// ---------- In the page: thinking in the background, pockets, small signs at the players, the rules ----------
if (typeof document !== 'undefined') Object.assign(Kinds, (() => {
  const { LIST, best, skill } = Kinds; let worker = null, broken = false, n = 0; const FOG = 3;   // (in the fog it's all guessed: thinking further ahead made the strong ones lose)
   const waiting = new Map();
  const here = (pos, opt) => { try { return best(pos, { ...opt, ms: Math.min(opt.ms || 400, 400) }); } catch (e) { return null; } };
  function ask(pos, opt) {
    if (!worker && !broken) try { worker = new Worker('kinds.js'); worker.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) w.done(e.data.m); }; worker.onerror = () => { worker = null; broken = true; const l = [...waiting.values()]; waiting.clear(); l.forEach(w => w.done(here(w.pos, w.opt))); }; } catch (e) { broken = true; }
    return new Promise(done => { if (!worker) return setTimeout(() => done(here(pos, opt)), 0); waiting.set(++n, { pos, opt, done }); worker.postMessage({ id: n, pos, opt }); });
  }
  const seen = () => { const c = {}; for (const p of game.positions) { const k = posKey(p); c[k] = (c[k] || 0) + 1; } return Object.keys(c).filter(k => c[k] > 1); };   // (a third time would be a draw)
  const think = (elo, room) => { const o = skill(elo); if (game.kind === 'f') { o.only = legalMoves(cur()); if (o.depth > FOG) { o.depth = FOG; o.noise = 0; } o.slip = Math.min(o.slip || 0, .1); } return ask(game.kind === 'f' ? Kinds.imagine(game.positions, cur().turn) : cur(), { ...o, ms: Math.max(40, Math.min(o.ms || 700, room)), seen: elo > 900 ? seen() : [] }); };
  async function hint() {
    const pos = cur(); $('thinking').classList.add('on'); const r = await ask(game.kind === 'f' ? Kinds.imagine(game.positions, pos.turn) : pos, { depth: game.kind === 'f' ? FOG : 9, ms: 1300, only: game.kind === 'f' ? legalMoves(pos) : null }); $('thinking').classList.remove('on'); if (cur() !== pos || !r) return; const m = legalMoves(pos).find(x => x.from === r.from && x.to === r.to && (x.promo || '') === (r.promo || '')); if (!m) return;
    if (game.mode === 'ai') game.helped = true; selected = -1; targets = []; hintMove = m.from > 63 ? { from: m.to, to: m.to } : m; Play.setNote({ lb: true, ply: game.moves.length, text: m.from > 63 ? `Put a ${NAME[m.piece.toLowerCase()]} on ${sqName(m.to)}.` : `Try the ${NAME[m.piece.toLowerCase()]} on ${sqName(m.from)}: ${/^castle/.test(m.flag) ? 'castle!' : `go to ${sqName(m.to)}.`}`, mood: 'happy', btns: [] }); render();
  }
  function caps(col, pos) {   // what stands next to a name: the pocket, or the pieces taken so far
    if (pos.hand) {
      const mine = col === pos.turn && humanTurn() && !reviewing(), l = pos.hand[col]; return l.some(Boolean) ? `<span class="pocket">${[4, 3, 2, 1, 0].filter(k => l[k]).map(k => { const p = 'pnbrq'[k], t = NAME[p]; return `<button class="pk${mine && selected === 64 + k ? ' on' : ''}" data-drop="${64 + k}"${mine ? '' : ' disabled'} aria-label="${t[0].toUpperCase() + t.slice(1)} in the pocket: ${l[k]}">${pieceHTML(col === 'w' ? p.toUpperCase() : p)}<i>${l[k]}</i></button>`; }).join('')}</span>` : '';
    }
    const foe = other(col), count = (b, t) => b.filter(p => p && colorOf(p) === foe && p.toLowerCase() === t).length; let out = ''; for (const t of 'qrbnp') { const gone = Math.min(10, count(game.positions[0].b, t) - count(pos.b, t)); for (let k = 0; k < gone; k++) out += drawnPieces() ? `<svg class="pc ${foe}" viewBox="0 0 100 100"><use href="#p-${t}"/></svg>` : GLYPH[t] + '\uFE0E'; }
    return `<span>${out}</span>`;
  }
  const sign = (col, pos) => pos.checks ? `<small class="sign">⚡ ${Math.min(3, pos.checks[col])} of 3</small>` : game.kind === 'o' && col === 'w' ? `<small class="sign">${pos.b.filter(p => p && colorOf(p) === 'w').length} left</small>` : '';
  const secret = k => game.kind === 'f' && !game.over && game.positions[k].turn !== game.human;   // (a move you can't see in the fog)
  const goal = i => (game.kind === 'h' && Kinds.HILL.includes(i)) || (game.kind === 'r' && i < 8);
  function rules() { const k = LIST[game.kind]; if (!k) return; $('overlay-box').innerHTML = `<h2>${k.name}</h2><ul class="rules">${k.rules.map(r => `<li>${r}</li>`).join('')}</ul><div class="row"><button class="btn gold" id="rules-ok">OK</button></div>`; $('overlay').classList.add('show'); $('rules-ok').onclick = () => { $('overlay').classList.remove('show'); if (game.over) showGameOver(); else if (game.clock && game.clock.paused) { game.clock.paused = false; game.clock.at = performance.now(); } }; $('rules-ok').focus({ preventScroll: true }); }
  const hello = () => Play.setNote({ lb: true, ply: 0, text: LIST[game.kind].goal, mood: 'happy', btns: [['❓ Rules', 'kd-rules']] });
  function count(result) { const s = store.get('chess-kinds', {}), r = s[game.kind] && typeof s[game.kind] === 'object' ? s[game.kind] : { w: 0, d: 0, l: 0 }, k = result === 'draw' ? 'd' : result === game.human ? 'w' : 'l'; r[k] = (r[k] | 0) + 1; s[game.kind] = r; store.set('chess-kinds', s); if (k === 'w') { GS.result('chess-kind', 1); GS.result('chess-kinds', Object.keys(LIST).filter(x => s[x] && s[x].w > 0).length); } }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-rules]')) return rules(); const d = e.target.closest('[data-drop]'); if (!d || !humanTurn() || reviewing()) return; const from = +d.dataset.drop;
    if (selected === from) { selected = -1; targets = []; } else { selected = from; targets = legalMoves(cur()).filter(m => m.from === from); sound('select'); if (!targets.length) GS.toast('That can\'t go anywhere right now', 1800); } render(); const b = document.querySelector(`.bottom [data-drop="${from}"]`) || document.querySelector(`[data-drop="${from}"]`); if (b) b.focus({ preventScroll: true });
  });
  return { secret, think, hint, caps, sign, goal, rules, hello, count };
})());
