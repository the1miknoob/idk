// The chess brain: a fast thinker for the opponents, the coach, the lessons and the puzzles. The rules for the page are in
// engine.js; this one is built for speed. It runs in a background worker, in the page (when there are no workers) and in Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'), require('./people.js'), require('./book.js'));
  else if (typeof window === 'undefined') {
    importScripts('engine.js', 'people.js', 'book.js');
    const brain = factory(root.ChessEngine, root.ChessPeople, root.ChessBook);
    root.onmessage = e => { const { id, what, line, arg } = e.data; let answer = null; try { answer = brain[what](line, arg); } catch (err) {} root.postMessage({ id, answer }); };
  } else root.ChessBrain = factory(root.ChessEngine, root.ChessPeople, root.ChessBook);
})(typeof self !== 'undefined' ? self : this, function (Rules, People, Book) {
  'use strict';
  // ---------- The board: 128 squares, so "is this still on the board?" is one fast check (s & 0x88) ----------
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, LETTERS = '.PNBRQK..pnbrqk';   // black pieces are 8 higher
  const to88 = i => (i >> 3) << 4 | (i & 7), to64 = s => (s >> 4) << 3 | (s & 7);
  const HOP = [-33, -31, -18, -14, 14, 18, 31, 33], STEP = [-17, -16, -15, -1, 1, 15, 16, 17], SLANT = [-17, -15, 15, 17], STRAIGHT = [-16, -1, 1, 16];
  const VAL = [0, 100, 320, 330, 500, 950, 20000], PH = [0, 0, 1, 1, 2, 4, 0], MATE = 30000, INF = 32000;
  const DOUBLE = 1 << 17, PASSANT = 2 << 17, CASTLE = 3 << 17;   // a move is one number: from | to << 7 | promotion << 14 | kind << 17
  const bd = new Uint8Array(128), king = [0, 0];
  let side = 0, castle = 0, ep = -1, half = 0, lo = 0, hi = 0, mg = 0, eg = 0, phase = 0, pawns = 0, gp = 0;
  const DEEP = 1024, uCap = new Uint8Array(DEEP), uCas = new Uint8Array(DEEP), uEp = new Int16Array(DEEP), uHalf = new Int16Array(DEEP), uLo = new Int32Array(DEEP), uHi = new Int32Array(DEEP), uMg = new Int32Array(DEEP), uEg = new Int32Array(DEEP), uPh = new Int16Array(DEEP), uPw = new Uint8Array(DEEP);

  // Every position gets a number (made of random bits), to recognize it when it comes back
  let r32 = 0x2545f491; const rnd = () => { r32 ^= r32 << 13; r32 ^= r32 >>> 17; r32 ^= r32 << 5; return r32 | 0; };
  const ZL = new Int32Array(2048).map(rnd), ZH = new Int32Array(2048).map(rnd), CL = new Int32Array(16).map(rnd), CH = new Int32Array(16).map(rnd), EL = new Int32Array(8).map(rnd), EH = new Int32Array(8).map(rnd), SL = rnd(), SH = rnd();

  // What a piece is worth on a square, in the middle game (MG) and in the endgame (EG), worked out from simple ideas:
  // pawns want the middle and the far side, knights want the middle, kings hide first and walk out later.
  const MG = new Int16Array(2048), EG = new Int16Array(2048);
  for (let k = P; k <= K; k++) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const up = 7 - r, mid = 3.5 - Math.max(Math.abs(c - 3.5), Math.abs(r - 3.5)), file = 3.5 - Math.abs(c - 3.5); let a = 0, b = 0;
    if (k === P) { a = 86 + [0, file > 2.5 ? -14 : 2, file * 3, file * 9, 8 + file * 8, 24 + file * 6, 50, 0][up]; b = 112 + [0, 0, 3, 12, 28, 55, 95, 0][up]; }
    if (k === N) { a = 298 + mid * 14 - (up ? 0 : 12) + (up > 2 && up < 6 ? 6 : 0); b = 288 + mid * 10; }
    if (k === B) { a = 326 + mid * 6 - (up ? 0 : 12) + (up === 1 && (c === 1 || c === 6) ? 10 : 0); b = 318 + mid * 5; }
    if (k === R) { a = 478 + (up === 6 ? 18 : up ? 0 : file * 3); b = 530 + (up === 6 ? 14 : 0); }
    if (k === Q) { a = 958 + mid * 3 - (up > 2 ? 8 : 0); b = 970 + mid * 8; }
    if (k === K) { a = up ? Math.max(-90, -18 * up - 12) : [18, 30, 14, -10, 0, -14, 34, 22][c]; b = mid * 16 - 24; }
    const w = k << 7 | r << 4 | c, z = (k + 8) << 7 | (7 - r) << 4 | c; MG[w] = a; MG[z] = -a; EG[w] = b; EG[z] = -b;
  }
  function lift(p, s) { const i = p << 7 | s; bd[s] = 0; lo ^= ZL[i]; hi ^= ZH[i]; mg -= MG[i]; eg -= EG[i]; phase -= PH[p & 7]; if ((p & 7) === P) pawns--; }
  function put(p, s) { const i = p << 7 | s; bd[s] = p; lo ^= ZL[i]; hi ^= ZH[i]; mg += MG[i]; eg += EG[i]; phase += PH[p & 7]; if ((p & 7) === P) pawns++; }

  function attacked(s, by) {
    const b = by << 3, pawn = P | b, kn = N | b, bi = B | b, ro = R | b, qu = Q | b, ki = K | b;
    let t = s + (by ? -15 : 15); if (!(t & 0x88) && bd[t] === pawn) return true;
    t = s + (by ? -17 : 17); if (!(t & 0x88) && bd[t] === pawn) return true;
    for (let i = 0; i < 8; i++) { t = s + HOP[i]; if (!(t & 0x88) && bd[t] === kn) return true; }
    for (let i = 0; i < 4; i++) { const d = SLANT[i]; for (t = s + d; !(t & 0x88); t += d) { const p = bd[t]; if (p) { if (p === bi || p === qu || (p === ki && t === s + d)) return true; break; } } }
    for (let i = 0; i < 4; i++) { const d = STRAIGHT[i]; for (t = s + d; !(t & 0x88); t += d) { const p = bd[t]; if (p) { if (p === ro || p === qu || (p === ki && t === s + d)) return true; break; } } }
    return false;
  }

  const MV = new Int32Array(100 * 256), SC = new Int32Array(100 * 256);   // the moves of every step of the search, and how promising they look
  function gen(n, caps) {   // all moves (some may leave the king in check: make() finds that out); returns where the list ends
    const us = side << 3;
    for (let s = 0; s < 120; s++) {
      if (s & 8) { s += 7; continue; }
      const p = bd[s]; if (!p || (p & 8) !== us) continue;
      const k = p & 7;
      if (k === P) {
        const up = us ? 16 : -16, last = (s >> 4) === (us ? 6 : 1); let t = s + up;
        if (!bd[t]) {
          if (last) { MV[n++] = s | t << 7 | Q << 14; if (!caps) { MV[n++] = s | t << 7 | N << 14; MV[n++] = s | t << 7 | R << 14; MV[n++] = s | t << 7 | B << 14; } }
          else if (!caps) { MV[n++] = s | t << 7; if ((s >> 4) === (us ? 1 : 6) && !bd[t + up]) MV[n++] = s | (t + up) << 7 | DOUBLE; }
        }
        for (let d = -1; d < 2; d += 2) {
          t = s + up + d; if (t & 0x88) continue; const q = bd[t];
          if (q ? (q & 8) !== us : false) { if (last) { MV[n++] = s | t << 7 | Q << 14; if (!caps) { MV[n++] = s | t << 7 | N << 14; MV[n++] = s | t << 7 | R << 14; MV[n++] = s | t << 7 | B << 14; } } else MV[n++] = s | t << 7; }
          else if (t === ep) MV[n++] = s | t << 7 | PASSANT;
        }
      } else if (k === N || k === K) {
        const D = k === N ? HOP : STEP;
        for (let i = 0; i < 8; i++) { const t = s + D[i]; if (t & 0x88) continue; const q = bd[t]; if (q ? (q & 8) !== us : !caps) MV[n++] = s | t << 7; }
        if (k === K && !caps && castle && s === (us ? 4 : 116)) {
          const right = us ? castle >> 2 : castle & 3, foe = side ^ 1;
          if (right & 1 && !bd[s + 1] && !bd[s + 2] && !attacked(s, foe) && !attacked(s + 1, foe)) MV[n++] = s | (s + 2) << 7 | CASTLE;
          if (right & 2 && !bd[s - 1] && !bd[s - 2] && !bd[s - 3] && !attacked(s, foe) && !attacked(s - 1, foe)) MV[n++] = s | (s - 2) << 7 | CASTLE;
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const d = STEP[i], slant = d & 1 && d !== 1 && d !== -1; if (k === B ? !slant : k === R ? slant : false) continue;
          for (let t = s + d; !(t & 0x88); t += d) { const q = bd[t]; if (!q) { if (!caps) MV[n++] = s | t << 7; } else { if ((q & 8) !== us) MV[n++] = s | t << 7; break; } }
        }
      }
    }
    return n;
  }
  const KEEP = new Uint8Array(128).fill(15); KEEP[116] = 12; KEEP[119] = 14; KEEP[112] = 13; KEEP[4] = 3; KEEP[7] = 11; KEEP[0] = 7;   // castling rights left after something moves from or to here
  function make(m) {   // false when it leaves your own king in check (then it's taken back already)
    const f = m & 127, t = m >> 7 & 127, pr = m >> 14 & 7, kind = m & CASTLE, us = side, p = bd[f], g = gp++;
    const cs = kind === PASSANT ? t + (us ? -16 : 16) : t, cap = bd[cs];
    uCap[g] = cap; uCas[g] = castle; uEp[g] = ep; uHalf[g] = half; uLo[g] = lo; uHi[g] = hi; uMg[g] = mg; uEg[g] = eg; uPh[g] = phase; uPw[g] = pawns;
    if (cap) lift(cap, cs);
    half = cap || (p & 7) === P ? 0 : half + 1;
    lift(p, f); put(pr ? pr | us << 3 : p, t);
    if (kind === CASTLE) { const rook = R | us << 3; if (t > f) { lift(rook, t + 1); put(rook, t - 1); } else { lift(rook, t - 2); put(rook, t + 1); } }
    if ((p & 7) === K) king[us] = t;
    const c = castle & KEEP[f] & KEEP[t]; if (c !== castle) { lo ^= CL[castle] ^ CL[c]; hi ^= CH[castle] ^ CH[c]; castle = c; }
    if (ep >= 0) { lo ^= EL[ep & 7]; hi ^= EH[ep & 7]; ep = -1; }
    if (kind === DOUBLE) { const foe = P | (us ^ 1) << 3; if ((!(t - 1 & 0x88) && bd[t - 1] === foe) || (!(t + 1 & 0x88) && bd[t + 1] === foe)) { ep = f + t >> 1; lo ^= EL[ep & 7]; hi ^= EH[ep & 7]; } }
    side = us ^ 1; lo ^= SL; hi ^= SH;
    if (attacked(king[us], side)) { unmake(m); return false; }
    return true;
  }
  function restore(g) { castle = uCas[g]; ep = uEp[g]; half = uHalf[g]; lo = uLo[g]; hi = uHi[g]; mg = uMg[g]; eg = uEg[g]; phase = uPh[g]; pawns = uPw[g]; }
  function unmake(m) {
    const g = --gp, f = m & 127, t = m >> 7 & 127, kind = m & CASTLE, us = side ^= 1, cap = uCap[g], p = m >> 14 & 7 ? P | us << 3 : bd[t];
    bd[f] = p; bd[t] = 0;
    if (cap) bd[kind === PASSANT ? t + (us ? -16 : 16) : t] = cap;
    if (kind === CASTLE) { const rook = R | us << 3; if (t > f) { bd[t - 1] = 0; bd[t + 1] = rook; } else { bd[t + 1] = 0; bd[t - 2] = rook; } }
    if ((p & 7) === K) king[us] = f;
    restore(g);
  }

  // ---------- Who wins when everybody takes on one square? ----------
  function smallest(t, by) {   // the cheapest piece that can take on t
    const b = by << 3; let s = t + (by ? -15 : 15), best = -1, val = 9;
    if (!(s & 0x88) && bd[s] === (P | b)) return s; s = t + (by ? -17 : 17); if (!(s & 0x88) && bd[s] === (P | b)) return s;
    for (let i = 0; i < 8; i++) { s = t + HOP[i]; if (!(s & 0x88) && bd[s] === (N | b)) return s; }
    for (let i = 0; i < 8; i++) {
      const d = STEP[i], slant = d & 1 && d !== 1 && d !== -1;
      for (s = t + d; !(s & 0x88); s += d) { const p = bd[s]; if (!p) continue; const k = p & 7; if ((p & 8) === b && k < val && (k === Q || k === (slant ? B : R) || (k === K && s === t + d))) { val = k; best = s; } break; }
    }
    return best;
  }
  const sGain = new Int32Array(34), sSq = new Int32Array(34), sPc = new Int32Array(34);
  function see(m) {
    const t = m >> 7 & 127; let f = m & 127, by = bd[f] >> 3 ^ 1, on = bd[f] & 7, n = 1;
    sGain[0] = (m & CASTLE) === PASSANT ? 100 : VAL[bd[t] & 7]; sSq[0] = f; sPc[0] = bd[f]; bd[f] = 0;
    while (n < 32) {
      f = smallest(t, by); if (f < 0) break;
      const p = bd[f]; bd[f] = 0;
      if ((p & 7) === K && smallest(t, by ^ 1) >= 0) { bd[f] = p; break; }
      sGain[n] = VAL[on] - sGain[n - 1]; sSq[n] = f; sPc[n] = p; on = p & 7; by ^= 1; n++;
    }
    for (let i = n - 1; i >= 0; i--) bd[sSq[i]] = sPc[i];
    for (let i = n - 1; i > 0; i--) sGain[i - 1] = -Math.max(-sGain[i - 1], sGain[i]);
    return sGain[0];
  }

  // ---------- How good is a position? (in hundredths of a pawn, seen by the side to move) ----------
  const NEAR = new Uint8Array(240); [0, ...STEP].forEach(d => { NEAR[119 + d] = 1; });
  const list = new Int32Array(64), cnt = [new Int8Array(10), new Int8Array(10)], back = [new Int8Array(10), new Int8Array(10)];
  const FREE_MG = [0, 0, 4, 10, 22, 45, 75], FREE_EG = [0, 8, 14, 28, 52, 90, 140];
  const far = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));
  function evaluate(alpha = -INF, beta = INF) {
    const ph = phase > 24 ? 24 : phase; let quick = (mg * ph + eg * (24 - ph)) / 24 | 0; if (side) quick = -quick;
    if (pawns && (quick + 420 < alpha || quick - 420 > beta)) return quick;   // (far away from what matters: no need to look closer)
    let m = mg, e = eg, n = 0, heavyW = 0, heavyB = 0, hitW = 0, hitB = 0, menW = 0, menB = 0, bW = 0, bB = 0, qW = 0, qB = 0;
    const cW = cnt[0], cB = cnt[1], maxW = back[0], minB = back[1];
    cW.fill(0); cB.fill(0); maxW.fill(-1); minB.fill(9);   // pawns on every file; the rearmost white and black pawn there
    for (let s = 0; s < 120; s++) {
      if (s & 8) { s += 7; continue; } const p = bd[s]; if (!p) continue; list[n++] = s;
      if (p === P) { const f = (s & 7) + 1; cW[f]++; if (s >> 4 > maxW[f]) maxW[f] = s >> 4; } else if (p === (P | 8)) { const f = (s & 7) + 1; cB[f]++; if (s >> 4 < minB[f]) minB[f] = s >> 4; }
    }
    for (let i = 0; i < n; i++) {
      const s = list[i], p = bd[s], k = p & 7, c = p >> 3, z = c ? -1 : 1, foe = king[c ^ 1], f = (s & 7) + 1, own = cnt[c], other = cnt[c ^ 1];
      if (k === P) {
        const r = s >> 4;
        if (!own[f - 1] && !own[f + 1]) { m -= 12 * z; e -= 14 * z; }
        if (own[f] > 1) { m -= 6 * z; e -= 12 * z; }
        if (c ? maxW[f - 1] <= r && maxW[f] <= r && maxW[f + 1] <= r : minB[f - 1] >= r && minB[f] >= r && minB[f + 1] >= r) {   // nothing can stop it but pieces
          const up = c ? r : 7 - r, stop = s + (c ? 16 : -16), cut = bd[stop] ? .5 : 1;
          m += FREE_MG[up] * cut * z; e += (FREE_EG[up] * cut + (up > 2 ? 5 * (far(stop, foe) - far(stop, king[c])) : 0)) * z;
        }
        continue;
      }
      if (k === K) continue;
      if (c) heavyB += VAL[k]; else heavyW += VAL[k];
      let free = 0, hit = 0;
      if (k === N) { for (let j = 0; j < 8; j++) { const t = s + HOP[j]; if (t & 0x88) continue; const q = bd[t]; if (NEAR[t - foe + 119]) hit += 2; if (!q || q >> 3 !== c) free++; } m += (free - 4) * 4 * z; e += (free - 4) * 4 * z; }
      else {
        for (let j = 0; j < 8; j++) {
          const d = STEP[j], slant = d & 1 && d !== 1 && d !== -1; if (k === B ? !slant : k === R ? slant : false) continue;
          for (let t = s + d; !(t & 0x88); t += d) { if (NEAR[t - foe + 119]) hit += k === B ? 2 : k === R ? 3 : 4; const q = bd[t]; if (q) { if (q >> 3 !== c) free++; break; } free++; }
        }
        if (k === B) { m += (free - 6) * 4 * z; e += (free - 6) * 4 * z; if (c) bB++; else bW++; }
        else if (k === R) { m += (free - 7) * 2 * z; e += (free - 7) * 4 * z; if (!own[f]) { m += (other[f] ? 9 : 20) * z; e += 6 * z; } }
        else { m += (free - 13) * z; e += (free - 13) * 2 * z; if (c) qB = 1; else qW = 1; }
      }
      if (hit) { if (c) { hitB += hit; menB++; } else { hitW += hit; menW++; } }
    }
    if (bW > 1) { m += 28; e += 45; } if (bB > 1) { m -= 28; e -= 45; }
    if (menW > 1) m += Math.min(260, hitW * hitW / (qW ? 3 : 7)) | 0; if (menB > 1) m -= Math.min(260, hitB * hitB / (qB ? 3 : 7)) | 0;
    for (let c = 0; c < 2; c++) {   // the pawns in front of a king that hides at the side
      const k = king[c], f = (k & 7) + 1; if (f === 4 || f === 5 || (c ? k >> 4 > 1 : k >> 4 < 6)) continue; let open = 0;
      for (let g = Math.max(1, f - 1); g <= Math.min(8, f + 1); g++) { const one = (c ? 1 : 6) << 4 | g - 1, two = (c ? 2 : 5) << 4 | g - 1, mine = P | c << 3; open += bd[one] === mine ? 0 : bd[two] === mine ? 7 : 20; if (!cnt[c ^ 1][g]) open += 6; }
      m += c ? open : -open;
    }
    let v = (m * ph + e * (24 - ph)) / 24;
    if (!pawns || !heavyW || !heavyB) {   // a lonely king: push it to the edge and bring your own king closer
      const loser = heavyW > heavyB + 300 && !heavyB ? 1 : heavyB > heavyW + 300 && !heavyW ? 0 : -1;
      if (loser >= 0) { const k = king[loser], edge = Math.max(Math.abs((k >> 4) - 3.5), Math.abs((k & 7) - 3.5)) + Math.min(Math.abs((k >> 4) - 3.5), Math.abs((k & 7) - 3.5)) * .5; v += (loser ? 1 : -1) * (edge * 22 + (14 - far(k, king[loser ^ 1]) * 2) * 5); }
    }
    let wp = 0, bp = 0; for (let g = 1; g < 9; g++) { wp += cW[g]; bp += cB[g]; }
    if (v > 0 ? !wp && heavyW - heavyB < 400 : !bp && heavyB - heavyW < 400) v /= 8;   // ahead, but too little left to win
    if (half > 20) v = v * (140 - half) / 140;
    return (side ? -v : v) + 8 | 0;
  }

  // ---------- The search ----------
  const SIZE = 1 << 18, MASK = SIZE - 1; let tHi = null, tMove, tScore, tDepth, tFlag;   // positions it has seen already (only made when it's needed)
  const kill1 = new Int32Array(128), kill2 = new Int32Array(128), good = new Int32Array(2048);
  let nodes = 0, maxNodes = 0, until = 0, stop = false;
  const clock = () => Date.now();
  function fresh() { if (!tHi) { tHi = new Int32Array(SIZE); tMove = new Int32Array(SIZE); tScore = new Int16Array(SIZE); tDepth = new Int8Array(SIZE); tFlag = new Uint8Array(SIZE); } else tFlag.fill(0); kill1.fill(0); kill2.fill(0); good.fill(0); }
  const again = () => { for (let i = gp - 4, end = gp - half; i >= 0 && i >= end; i -= 2) if (uLo[i] === lo && uHi[i] === hi) return true; return false; };
  function order(m, tm, ply) {
    if (m === tm) return 1 << 30;
    const t = m >> 7 & 127, v = bd[t] & 7, pr = m >> 14 & 7, k = bd[m & 127] & 7;
    if (v || pr) return VAL[v] < VAL[k] && !pr && see(m) < 0 ? -1000 + VAL[v] : (1 << 24) + (VAL[v] + (pr === Q ? 900 : pr ? -90 : 0)) * 16 - k;
    return m === kill1[ply] ? 1 << 23 : m === kill2[ply] ? (1 << 23) - 1 : good[bd[m & 127] << 7 | t];
  }
  function calm(alpha, beta, ply) {   // only captures (and ways out of check), until it's quiet
    if ((++nodes & 1023) === 0 && (nodes > maxNodes || clock() > until)) stop = true;
    if (stop) return 0; if (ply > 95) return evaluate();
    const inC = attacked(king[side], side ^ 1), base = ply << 8; let best, still = 0, n;
    if (inC) { best = -MATE + ply; n = gen(base, false); }
    else { best = still = evaluate(alpha, beta); if (best >= beta) return best; if (best > alpha) alpha = best; n = gen(base, true); }
    for (let j = base; j < n; j++) SC[j] = order(MV[j], 0, ply);
    for (let j = base; j < n; j++) {
      let b = j; for (let q = j + 1; q < n; q++) if (SC[q] > SC[b]) b = q;
      const m = MV[b]; if (b !== j) { MV[b] = MV[j]; const s = SC[b]; SC[b] = SC[j]; SC[j] = s; }
      if (!inC && (SC[j] < 0 || (!(m >> 14 & 7) && still + VAL[bd[m >> 7 & 127] & 7 || P] + 170 <= alpha))) continue;
      if (!make(m)) continue;
      const s = -calm(-beta, -alpha, ply + 1); unmake(m); if (stop) return 0;
      if (s > best) { best = s; if (s > alpha) { alpha = s; if (s >= beta) break; } }
    }
    return best;
  }
  function search(depth, alpha, beta, ply, skip) {
    if ((++nodes & 1023) === 0 && (nodes > maxNodes || clock() > until)) stop = true;
    if (stop) return 0;
    if (half >= 100 || again() || (!pawns && phase < 2)) return 0;
    if (ply > 94) return evaluate();
    const inC = attacked(king[side], side ^ 1); if (inC) depth++;
    if (depth <= 0) return calm(alpha, beta, ply);
    const pv = beta - alpha > 1, i = lo & MASK; let tm = 0;
    if (tFlag[i] && tHi[i] === hi) {
      tm = tMove[i];
      if (!pv && tDepth[i] >= depth) { let s = tScore[i]; if (s > MATE - 200) s -= ply; else if (s < 200 - MATE) s += ply; const f = tFlag[i]; if (f === 1 || (f === 2 ? s >= beta : s <= alpha)) return s; }
    }
    const still = inC ? 0 : evaluate();
    if (!pv && !inC && beta < MATE - 200 && beta > 200 - MATE) {
      if (depth < 4 && still - 100 * depth >= beta) return still;   // so far ahead that it stays that way
      if (!skip && depth > 2 && still >= beta && phase > 2) {       // even doing nothing is good enough
        const g = gp++; uCap[g] = 0; uCas[g] = castle; uEp[g] = ep; uHalf[g] = half; uLo[g] = lo; uHi[g] = hi; uMg[g] = mg; uEg[g] = eg; uPh[g] = phase; uPw[g] = pawns;
        if (ep >= 0) { lo ^= EL[ep & 7]; hi ^= EH[ep & 7]; ep = -1; } half = 0; side ^= 1; lo ^= SL; hi ^= SH;
        const s = -search(depth - 3 - (depth > 6 ? 1 : 0), -beta, 1 - beta, ply + 1, true);
        side ^= 1; restore(--gp); if (stop) return 0; if (s >= beta) return s > MATE - 200 ? beta : s;
      }
    }
    const base = ply << 8, n = gen(base, false); let best = -INF, bm = 0, count = 0, flag = 3;
    for (let j = base; j < n; j++) SC[j] = order(MV[j], tm, ply);
    for (let j = base; j < n; j++) {
      let b = j; for (let q = j + 1; q < n; q++) if (SC[q] > SC[b]) b = q;
      const m = MV[b]; if (b !== j) { MV[b] = MV[j]; const s = SC[b]; SC[b] = SC[j]; SC[j] = s; }
      const plain = !bd[m >> 7 & 127] && !(m >> 14 & 7) && (m & CASTLE) !== PASSANT, pc = bd[m & 127];
      if (!make(m)) continue; count++; let s, less = 0;
      if (count === 1) s = -search(depth - 1, -beta, -alpha, ply + 1, false);
      else {
        if (plain && !inC && (depth < 4 || count > 3) && !attacked(king[side], side ^ 1)) {
          if (depth < 4 && best > 200 - MATE && (still + 80 + 90 * depth <= alpha || (!pv && count > 6 + 3 * depth * depth))) { unmake(m); continue; }   // hopeless or very late: skip it
          if (count > 3 && depth > 2) less = count > 12 && depth > 5 ? 3 : count > 6 ? 2 : 1;   // late moves: look less deep first
        }
        s = -search(depth - 1 - less, -alpha - 1, -alpha, ply + 1, false);
        if (s > alpha && less) s = -search(depth - 1, -alpha - 1, -alpha, ply + 1, false);
        if (s > alpha && s < beta) s = -search(depth - 1, -beta, -alpha, ply + 1, false);
      }
      unmake(m); if (stop) return 0;
      if (s > best) {
        best = s; bm = m;
        if (s > alpha) {
          alpha = s; flag = 1;
          if (s >= beta) { flag = 2; if (plain) { if (kill1[ply] !== m) { kill2[ply] = kill1[ply]; kill1[ply] = m; } const h = pc << 7 | m >> 7 & 127; if ((good[h] += depth * depth) > 1 << 22) for (let x = 0; x < 2048; x++) good[x] >>= 1; } break; }
        }
      }
    }
    if (!count) return inC ? -MATE + ply : 0;
    tHi[i] = hi; tMove[i] = bm; tDepth[i] = depth; tFlag[i] = flag; tScore[i] = best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best;
    return best;
  }

  // All moves with their score, best first. margin: how far behind the best a move may be and still get its exact score.
  function rank({ depth = 60, nodes: limit = 1e9, ms = 1e9, margin = 0 } = {}) {
    fresh(); nodes = 0; maxNodes = limit; until = clock() + ms; stop = false;
    let roots = []; const n = gen(0, false); for (let i = 0; i < n; i++) if (make(MV[i])) { roots.push({ m: MV[i], score: 0, now: -INF, reply: 0 }); unmake(MV[i]); }
    for (let d = 1; d <= depth && roots.length; d++) {
      let best = -INF, top = null;
      for (const x of roots) {
        make(x.m); let s;
        if (margin || best === -INF) s = -search(d - 1, -INF, best === -INF ? INF : margin - best, 1, false);
        else { s = -search(d - 1, -best - 1, -best, 1, false); if (s > best && !stop) s = -search(d - 1, -INF, -best, 1, false); }
        const i = lo & MASK, reply = tFlag[i] && tHi[i] === hi ? tMove[i] : 0; unmake(x.m);
        if (stop) break; x.now = s; x.reply = reply || x.reply; if (s > best) { best = s; top = x; }
      }
      if (stop) { if (top && d > 1) { top.score = top.now; roots = [top, ...roots.filter(x => x !== top)]; } break; }
      roots.forEach(x => { x.score = x.now; }); roots.sort((a, b) => b.score - a.score); roots.depth = d;
      if (Math.abs(best) > MATE - 200 && d > MATE - Math.abs(best) + 1) break;   // (a mate it has seen to the end)
      if (roots.length === 1 && d > 3) break;
    }
    return roots;
  }

  // ---------- In and out: the page's own way to write positions and moves ----------
  function load(line) {   // { from: a position, moves: what was played since then }
    const pos = line.from; bd.fill(0); lo = hi = mg = eg = phase = pawns = gp = 0; ep = -1;
    pos.b.forEach((p, i) => { if (!p) return; const c = LETTERS.indexOf(p); put(c, to88(i)); if ((c & 7) === K) king[c >> 3] = to88(i); });
    side = pos.turn === 'w' ? 0 : 1; if (side) { lo ^= SL; hi ^= SH; }
    castle = 0; 'KQkq'.split('').forEach((f, i) => { if (pos.castle.includes(f)) castle |= 1 << i; }); lo ^= CL[castle]; hi ^= CH[castle];
    if (pos.ep >= 0) { ep = to88(pos.ep); lo ^= EL[ep & 7]; hi ^= EH[ep & 7]; }
    half = pos.half || 0;
    for (const mv of line.moves || []) { const m = find(mv); if (!m || !make(m)) break; }
  }
  const find = mv => { const n = gen(0, false); for (let i = 0; i < n; i++) { const m = MV[i]; if (to64(m & 127) === mv.from && to64(m >> 7 & 127) === mv.to && (LETTERS[(m >> 14 & 7) + 8] === mv.promo || (!(m >> 14 & 7) && !mv.promo))) return m; } return 0; };
  const out = m => m ? { from: to64(m & 127), to: to64(m >> 7 & 127), promo: m >> 14 & 7 ? LETTERS[(m >> 14 & 7) + 8] : null } : null;
  function follow(m, steps) {   // the moves it expects after m
    const done = []; if (m && make(m)) done.push(m); else return [];
    while (done.length < steps) { const i = lo & MASK, t = tFlag[i] && tHi[i] === hi ? tMove[i] : 0; if (!t) break; const n = gen(0, false); let ok = false; for (let j = 0; j < n; j++) if (MV[j] === t) ok = true; if (!ok || again() || !make(t)) break; done.push(t); }
    for (let i = done.length - 1; i >= 0; i--) unmake(done[i]); return done.map(out);
  }
  // look(line, { depth, nodes, ms, margin, top }): the best moves with score and what comes next
  function look(line, opt = {}) { load(line); const r = rank(opt); return r.slice(0, opt.top || 3).map(x => ({ ...out(x.m), score: x.score, mate: Math.abs(x.score) > MATE - 200 ? Math.sign(x.score) * Math.ceil((MATE - Math.abs(x.score)) / 2) : 0, pv: follow(x.m, opt.steps || 7) })); }

  // ---------- Playing like a person ----------
  function fromBook(line, p) {
    if (!p.book || !line.sans || line.sans.length >= p.book) return null;
    const next = Book.next(line.sans, p.open); if (!next) return null;
    const legal = Rules.legalMoves(line.pos), m = legal.find(x => Rules.toSAN(line.pos, x, legal).replace(/[+#]/, '') === next); return m ? { from: m.from, to: m.to, promo: m.promo || null } : null;
  }
  function taste(like, m, line) {   // what this character likes to do
    const f = m & 127, t = m >> 7 & 127, k = bd[f] & 7, us = bd[f] >> 3, cap = bd[t] & 7, foe = king[us ^ 1]; let v = 0;
    if (like.pawns && k === P) v += like.pawns;
    if (like.queen && k === Q) v += like.queen;
    if (like.keep && k === Q && cap === Q) v -= like.keep;
    if (like.attack) v += like.attack * (far(f, foe) - far(t, foe)) * (k === P ? .6 : k === K ? 0 : 1);
    if (like.swap && cap && Math.abs(VAL[cap] - VAL[k]) < 60) v += like.swap;
    if (like.castle && (m & CASTLE) === CASTLE) v += like.castle;
    if (like.home && k !== P && !cap) v -= like.home * Math.max(0, us ? (t >> 4) - 3 : 4 - (t >> 4));
    if (like.knight) v += k === N ? like.knight : 0; if (like.knight && cap === N) v += like.knight;
    if (like.grab && cap) v += like.grab;
    if (like.same && line.mine && f === to88(line.mine.to)) v += like.same;
    if (like.sac && cap && far(t, foe) < 3) v += like.sac;
    return v;
  }
  // The trick for human mistakes: a weak player doesn't move at random, they overlook things. For every move there's how good it LOOKS
  // (just after moving) and how good it IS (after the answers). Whether they notice an answer is decided once for each answer,
  // so if they don't see your bishop, every move that forgets about it looks fine to them.
  function pick(line, who) {
    const p = typeof who === 'string' ? People.byId(who) : who, known = fromBook(line, p); if (known) return known;
    load(line);
    const like = p.like || {}, before = evaluate(), last = line.last ? to88(line.last.to) : -1, salt = Math.random() * 1e9 | 0;
    const all = rank({ depth: p.depth, nodes: p.nodes, ms: p.ms, margin: p.margin }); if (!all.length) return null;
    if (!p.see && !p.like) return out(all[0].m);
    const luck = (a, b) => { let h = Math.imul(salt ^ a * 7919, 0x9E3779B1) ^ Math.imul(b + 1, 0x85EBCA6B); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
    const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
    let best = null, most = -Infinity;
    for (const x of all) {
      const m = x.m, f = m & 127, t = m >> 7 & 127, cap = bd[t] & 7; let v = x.score;
      if (p.see) {
        make(m); const looks = -evaluate(), chk = attacked(king[side], side ^ 1); let notice = p.see;
        const r = x.reply; if (r) {
          const rf = r & 127, rt = r >> 7 & 127, k = bd[rf] & 7, hit = bd[rt] & 7, d = far(rf, rt);
          if (rt === t) notice += .22; if (rf === last) notice += .14; if (d > 3) notice -= .12; if (k === N) notice -= .08; if (hit === Q) notice += .16; if (!hit) notice -= .15;
          if (like.pawnFear && hit === P) { notice = 1; v -= like.pawnFear; }
        }
        unmake(m);
        if (looks - x.score > 50) { if (luck(r & 127, r >> 7 & 127) > notice) v = looks; }                                              // walks into something
        else if (x.score - looks > 50 && luck(f + 200, t) > p.find + (x.score > MATE - 4 ? .2 : 0)) v = looks;                            // misses a chance
        if (cap && luck(f + 400, t) > p.find + .3 + (cap === Q ? .1 : 0)) v = Math.min(v, before - 20);                                   // doesn't see it can take there
        if (chk && like.check) v += like.check;
      }
      v += taste(like, m, line) + bell() * (p.noise || 0);
      if (v > most) { most = v; best = m; }
    }
    return out(best);
  }
  // Is this piece free to take? (for the coach and the puzzle maker) What a capture wins, in hundredths of a pawn
  function wins(line, mv) { load(line); const m = find(mv); return m ? see(m) : 0; }
  const count = (line, d) => { load(line); const go = d => { let c = 0; const base = d << 8, n = gen(base, false); for (let i = base; i < n; i++) if (make(MV[i])) { c += d > 1 ? go(d - 1) : 1; unmake(MV[i]); } return c; }; return go(d); };   // (to check the rules: how many ways to play d moves)
  return { pick, look, wins, count, MATE, speed: () => nodes, score: line => { load(line); return evaluate(); } };
});
