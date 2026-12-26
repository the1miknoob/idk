// Chess: the rules and the computer player. No page needed, so it runs in the page, in a background worker (so the
// page never freezes while the computer thinks) and in Node (for tests and for making the puzzles).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.ChessEngine = api;   // (brain.js, the strong thinker, loads this file in its worker too)
    if (typeof window === 'undefined') root.onmessage = e => { const { id, pos, level } = e.data; root.postMessage({ id, move: api.bestMove(pos, level) }); };
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // ======================================================================
  //  Chess rules
  //  Board: array of 64 squares, index 0 = a8 (top-left), 63 = h1.
  //  White pieces are uppercase (PNBRQK), black are lowercase.
  // ======================================================================
  const colorOf = p => p ? (p === p.toUpperCase() ? 'w' : 'b') : null;
  const other = c => c === 'w' ? 'b' : 'w';
  const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const sqName = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));

  function startPosition() {
    const back = 'rnbqkbnr', b = Array(64).fill(null);
    for (let c = 0; c < 8; c++) { b[c] = back[c]; b[8 + c] = 'p'; b[48 + c] = 'P'; b[56 + c] = back[c].toUpperCase(); }
    return { b, turn: 'w', castle: 'KQkq', ep: -1, half: 0, full: 1 };
  }

  // Is square `sq` attacked by side `by`?
  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7, W = by === 'w';
    const pr = W ? r + 1 : r - 1;
    for (const dc of [-1, 1]) if (on(pr, c + dc) && b[pr * 8 + c + dc] === (W ? 'P' : 'p')) return true;
    for (const [dr, dc] of KNIGHT) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (W ? 'N' : 'n')) return true;
    for (const [dr, dc] of KING) if (on(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === (W ? 'K' : 'k')) return true;
    const B = W ? 'B' : 'b', R = W ? 'R' : 'r', Q = W ? 'Q' : 'q';
    for (const [dr, dc] of DIAG) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === B || p === Q) return true; break; } rr += dr; cc += dc; }
    }
    for (const [dr, dc] of ORTH) {
      let rr = r + dr, cc = c + dc;
      while (on(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === R || p === Q) return true; break; } rr += dr; cc += dc; }
    }
    return false;
  }
  const kingSq = (b, color) => b.indexOf(color === 'w' ? 'K' : 'k');
  const inCheck = (pos, color = pos.turn) => { if (pos.kind) return api.kinds.check(pos, color); const k = kingSq(pos.b, color); return k >= 0 && attacked(pos.b, k, other(color)); };   // (some lessons have no kings)

  function pseudoMoves(pos) {
    const { b, turn } = pos, moves = [];
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p || colorOf(p) !== turn) continue;
      const t = p.toLowerCase(), r = i >> 3, c = i & 7;
      const add = (to, extra) => moves.push({ from: i, to, piece: p, captured: b[to], ...extra });
      if (t === 'p') {
        const dir = turn === 'w' ? -1 : 1, start = turn === 'w' ? 6 : 1, last = turn === 'w' ? 0 : 7;
        const pawnAdd = (to, extra) => { if ((to >> 3) === last) for (const pr of 'qrbn') add(to, { ...extra, promo: pr }); else add(to, extra); };
        if (on(r + dir, c) && !b[(r + dir) * 8 + c]) {
          pawnAdd((r + dir) * 8 + c);
          if (r === start && !b[(r + 2 * dir) * 8 + c]) add((r + 2 * dir) * 8 + c, { flag: 'double' });
        }
        for (const dc of [-1, 1]) {
          if (!on(r + dir, c + dc)) continue;
          const to = (r + dir) * 8 + c + dc;
          if (b[to] && colorOf(b[to]) !== turn) pawnAdd(to);
          else if (to === pos.ep) add(to, { flag: 'ep', captured: turn === 'w' ? 'p' : 'P' });
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, dc] of (t === 'n' ? KNIGHT : KING)) {
          if (!on(r + dr, c + dc)) continue;
          const to = (r + dr) * 8 + c + dc;
          if (!b[to] || colorOf(b[to]) !== turn) add(to);
        }
        if (t === 'k') {
          const opp = other(turn);
          if (turn === 'w' && i === 60 && !attacked(b, 60, opp)) {
            if (pos.castle.includes('K') && b[63] === 'R' && !b[61] && !b[62] && !attacked(b, 61, opp) && !attacked(b, 62, opp)) add(62, { flag: 'castleK' });
            if (pos.castle.includes('Q') && b[56] === 'R' && !b[59] && !b[58] && !b[57] && !attacked(b, 59, opp) && !attacked(b, 58, opp)) add(58, { flag: 'castleQ' });
          }
          if (turn === 'b' && i === 4 && !attacked(b, 4, opp)) {
            if (pos.castle.includes('k') && b[7] === 'r' && !b[5] && !b[6] && !attacked(b, 5, opp) && !attacked(b, 6, opp)) add(6, { flag: 'castleK' });
            if (pos.castle.includes('q') && b[0] === 'r' && !b[3] && !b[2] && !b[1] && !attacked(b, 3, opp) && !attacked(b, 2, opp)) add(2, { flag: 'castleQ' });
          }
        }
      } else {
        const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : [...DIAG, ...ORTH];
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (on(rr, cc)) {
            const to = rr * 8 + cc;
            if (b[to] && colorOf(b[to]) === turn) break;
            add(to);
            if (b[to]) break;
            rr += dr; cc += dc;
          }
        }
      }
    }
    return moves;
  }

  const CASTLE_LOSS = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  function makeMove(pos, m) {
    if (pos.kind) return api.kinds.make(pos, m);   // (the fun kinds of chess have their own rules: kinds.js)
    const b = pos.b.slice();
    const white = pos.turn === 'w';
    b[m.from] = null;
    if (m.flag === 'ep') b[m.to + (white ? 8 : -8)] = null;
    b[m.to] = m.promo ? (white ? m.promo.toUpperCase() : m.promo) : m.piece;
    if (m.flag === 'castleK') { const rf = white ? 63 : 7; b[rf - 2] = b[rf]; b[rf] = null; }
    if (m.flag === 'castleQ') { const rf = white ? 56 : 0; b[rf + 3] = b[rf]; b[rf] = null; }
    let castle = pos.castle;
    for (const s of [m.from, m.to]) if (CASTLE_LOSS[s]) for (const ch of CASTLE_LOSS[s]) castle = castle.replace(ch, '');
    const reset = m.piece.toLowerCase() === 'p' || m.captured;
    return {
      b, turn: other(pos.turn), castle,
      ep: m.flag === 'double' ? (m.from + m.to) / 2 : -1,
      half: reset ? 0 : pos.half + 1,
      full: pos.full + (white ? 0 : 1),
    };
  }

  function legalMoves(pos) {
    if (pos.kind) return api.kinds.legal(pos);
    return pseudoMoves(pos).filter(m => {
      const np = makeMove(pos, m);
      return !attacked(np.b, kingSq(np.b, pos.turn), np.turn);
    });
  }

  const posKey = pos => pos.b.map(p => p || '.').join('') + pos.turn + pos.castle + pos.ep + (pos.kind ? api.kinds.extraKey(pos) : '');

  function insufficientMaterial(b) {
    const pcs = b.filter(Boolean).map(p => p.toLowerCase()).filter(p => p !== 'k');
    if (!pcs.length) return true;
    if (pcs.length === 1 && (pcs[0] === 'n' || pcs[0] === 'b')) return true;
    return false;
  }

  function toSAN(pos, m, legal) {
    if (m.flag === 'castleK') return suffix('O-O');
    if (m.flag === 'castleQ') return suffix('O-O-O');
    const t = m.piece.toLowerCase();
    let s;
    if (m.flag === 'drop') s = (t === 'p' ? '' : t.toUpperCase()) + '@' + sqName(m.to);
    else if (t === 'p') {
      s = (m.captured ? 'abcdefgh'[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    } else {
      const others = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      let dis = '';
      if (others.length) {
        const sameFile = others.some(o => (o.from & 7) === (m.from & 7));
        const sameRank = others.some(o => (o.from >> 3) === (m.from >> 3));
        dis = !sameFile ? 'abcdefgh'[m.from & 7] : !sameRank ? String(8 - (m.from >> 3)) : sqName(m.from);
      }
      s = t.toUpperCase() + dis + (m.captured ? 'x' : '') + sqName(m.to);
    }
    return suffix(s);
    function suffix(x) {
      const np = makeMove(pos, m);
      if (!inCheck(np)) return x;
      return x + (legalMoves(np).length ? '+' : '#');
    }
  }

  // ======================================================================
  //  Computer player: alpha-beta search with a simple evaluation
  // ======================================================================
  const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function evaluate(pos) {
    const b = pos.b;
    let npm = 0;
    for (const p of b) if (p) { const t = p.toLowerCase(); if (t !== 'p' && t !== 'k') npm += VALUE[t]; }
    const endgame = npm <= 1400;
    let score = 0, wb = 0, bb = 0;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p) continue;
      const white = p === p.toUpperCase(), t = p.toLowerCase();
      const r = i >> 3, c = i & 7;
      const adv = white ? 7 - r : r;                                  // 0 = own back rank
      const center = 3.5 - Math.max(Math.abs(c - 3.5), Math.abs(r - 3.5));   // 0.5 edge … 3.5 middle
      let v = VALUE[t];
      if (t === 'p') v += adv * adv * (endgame ? 4 : 2) + (c >= 2 && c <= 5 ? center * 5 : 0);
      else if (t === 'n') v += center * 12 - 18;
      else if (t === 'b') { v += center * 6; white ? wb++ : bb++; }
      else if (t === 'r') v += adv === 6 ? 20 : 0;
      else if (t === 'q') v += center * 3;
      else if (t === 'k') v += endgame ? center * 12 : (adv === 0 ? 12 : -adv * 18) + (adv === 0 && (c <= 2 || c >= 6) ? 18 : 0);
      score += white ? v : -v;
    }
    if (wb >= 2) score += 30;
    if (bb >= 2) score -= 30;
    return score;
  }
  const moveOrder = m => (m.captured ? 10 * VALUE[m.captured.toLowerCase()] - VALUE[m.piece.toLowerCase()] + 1000 : 0) + (m.promo === 'q' ? 900 : 0);
  const MATE = 100000;

  function quiesce(pos, alpha, beta, depth) {
    const stand = (pos.turn === 'w' ? 1 : -1) * evaluate(pos);
    if (depth <= 0) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    const caps = legalMoves(pos).filter(m => m.captured || m.promo).sort((a, b) => moveOrder(b) - moveOrder(a));
    for (const m of caps) {
      const sc = -quiesce(makeMove(pos, m), -beta, -alpha, depth - 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function search(pos, depth, alpha, beta, ply, q) {
    const moves = legalMoves(pos);
    if (!moves.length) return inCheck(pos) ? -MATE + ply : 0;
    if (pos.half >= 100) return 0;
    if (depth === 0) return quiesce(pos, alpha, beta, q);
    moves.sort((a, b) => moveOrder(b) - moveOrder(a));
    for (const m of moves) {
      const sc = -search(makeMove(pos, m), depth - 1, -beta, -alpha, ply + 1, q);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  const LEVELS = {
    easy:   { depth: 1, q: 0, noise: 150, random: 0.25 },
    medium: { depth: 2, q: 3, noise: 30, random: 0 },
    hard:   { depth: 3, q: 4, noise: 0, random: 0 },
    expert: { depth: 4, q: 5, noise: 0, random: 0 },
  };
  function bestMove(pos, level) {
    const L = LEVELS[level];
    const moves = legalMoves(pos);
    if (Math.random() < L.random) return moves[Math.floor(Math.random() * moves.length)];
    // Shuffle first so equally good moves are picked at random, then try the most promising first
    for (let k = moves.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [moves[k], moves[j]] = [moves[j], moves[k]]; }
    moves.sort((a, b) => moveOrder(b) - moveOrder(a));
    let best = moves[0], bestScore = -Infinity;
    const drawn = m => pos.draws && pos.draws.includes(posKey(makeMove(pos, m)));   // (this position was on the board twice already: a draw)
    for (const m of moves) {
      let sc;
      if (drawn(m)) sc = 0;
      else if (L.noise) {
        // Weaker levels: score every move exactly, then add some randomness so it makes human-like mistakes
        sc = -search(makeMove(pos, m), L.depth - 1, -Infinity, Infinity, 1, L.q) + (Math.random() - 0.5) * L.noise;
      } else {
        // Strongest level: only look for moves that beat the best found so far
        sc = -search(makeMove(pos, m), L.depth - 1, -Infinity, -bestScore, 1, L.q);
      }
      if (sc > bestScore) { bestScore = sc; best = m; }
    }
    return best;
  }

  // ---------- Reading and writing positions (FEN) and games (PGN) ----------
  function toFEN(pos) {
    let rows = [];
    for (let r = 0; r < 8; r++) { let row = '', gap = 0; for (let c = 0; c < 8; c++) { const p = pos.b[r * 8 + c]; if (!p) gap++; else { if (gap) row += gap; gap = 0; row += p; } } rows.push(row + (gap || '')); }
    return `${rows.join('/')} ${pos.turn} ${pos.castle || '-'} ${pos.ep >= 0 ? sqName(pos.ep) : '-'} ${pos.half} ${pos.full}`;
  }
  function fromFEN(text) {   // a position, or null when it isn't one a game could reach
    const [place, turn = 'w', castle = '-', ep = '-', half = '0', full = '1'] = String(text).trim().split(/\s+/), rows = (place || '').split('/');
    if (rows.length !== 8 || !/^[wb]$/.test(turn)) return null;
    const b = [];
    for (const row of rows) { const n = b.length; for (const ch of row) { if (/[1-8]/.test(ch)) for (let k = 0; k < +ch; k++) b.push(null); else if (/[prnbqkPRNBQK]/.test(ch)) b.push(ch); else return null; } if (b.length !== n + 8) return null; }
    if (b.filter(p => p === 'K').length !== 1 || b.filter(p => p === 'k').length !== 1 || b.slice(0, 8).concat(b.slice(56)).some(p => p && /p/i.test(p))) return null;
    const rights = [['K', 60, 63, 'K', 'R'], ['Q', 60, 56, 'K', 'R'], ['k', 4, 7, 'k', 'r'], ['q', 4, 0, 'k', 'r']].filter(([f, k, r, kp, rp]) => castle.includes(f) && b[k] === kp && b[r] === rp).map(x => x[0]).join('');
    const pos = { b, turn, castle: rights, ep: /^[a-h][36]$/.test(ep) ? 'abcdefgh'.indexOf(ep[0]) + (8 - +ep[1]) * 8 : -1, half: Math.max(0, parseInt(half, 10) || 0), full: Math.max(1, parseInt(full, 10) || 1) };
    return attacked(b, kingSq(b, other(turn)), turn) ? null : pos;   // (the side that just moved can't still be in check)
  }
  // Reads a game: headers, comments, side lines and move marks are skipped. Gives { start, moves } or { error }
  function readPGN(text) {
    const head = {}; let body = String(text).replace(/^\s*\[(\w+)\s+"([^"]*)"\]\s*$/gm, (_, k, v) => { head[k] = v; return ''; });
    body = body.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ').replace(/\$\d+/g, ' ');
    for (let k = 0; k < 40 && /\([^()]*\)/.test(body); k++) body = body.replace(/\([^()]*\)/g, ' ');
    const start = head.FEN ? fromFEN(head.FEN) : startPosition(); if (!start) return { error: 'The starting position in that game can\'t be read.' };
    const words = body.replace(/\d+\s*\.(\.\.)?/g, ' ').split(/\s+/).filter(w => w && !/^(1-0|0-1|1\/2-1\/2|\*|\.+)$/.test(w));
    const bare = t => t.replace(/[+#!?=]/g, '').replace(/0/g, 'O').replace(/e\.?p\.?$/, ''), moves = []; let pos = start;
    for (const w of words) {
      const legal = legalMoves(pos), plain = bare(w);
      const m = legal.find(x => bare(toSAN(pos, x, legal)) === plain) || legal.find(x => sqName(x.from) + sqName(x.to) + (x.promo || '') === w.toLowerCase());
      if (!m) return { error: `Move ${Math.floor(moves.length / 2) + 1}${moves.length % 2 ? ' for Black' : ''} (“${w.slice(0, 12)}”) isn't possible there.` };
      moves.push(m); pos = makeMove(pos, m);
    }
    return moves.length || head.FEN ? { start, moves, fen: head.FEN || '' } : { error: 'There are no moves in that text.' };
  }
  // Can the side to move force checkmate in n moves? (used by the puzzles)
  function mateIn(pos, n) {
    for (const m of legalMoves(pos)) if (forcesMate(pos, m, n)) return m;
    return null;
  }
  function forcesMate(pos, m, n) {
    const p = makeMove(pos, m);
    if (n === 1 && !inCheck(p)) return false;
    const replies = legalMoves(p);
    if (!replies.length) return inCheck(p);
    return n > 1 && replies.every(r => mateIn(makeMove(p, r), n - 1));
  }

  const api = { colorOf, other, on, sqName, startPosition, attacked, kingSq, inCheck, legalMoves, makeMove, posKey, insufficientMaterial, toSAN, VALUE, evaluate, moveOrder, MATE, search, LEVELS, bestMove, toFEN, fromFEN, readPGN, mateIn, forcesMate };
  return api;
});
