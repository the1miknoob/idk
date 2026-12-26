// The coach's eyes: finds out WHAT a move does (a fork, a pin, a free piece…) and says it in simple words.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js')); else root.ChessCoach = factory(root.ChessEngine); })(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';
  const { colorOf, on, sqName, makeMove, legalMoves, inCheck } = E, VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 }, NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  const HOP = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const kind = p => p.toLowerCase(), name = p => NAME[kind(p)], val = p => VAL[kind(p)];
  // Every line a piece looks along: lists of squares, up to and including the first piece in the way
  function rays(b, i) {
    const p = b[i], t = kind(p), r = i >> 3, c = i & 7, out = [];
    if (t === 'p') { const d = colorOf(p) === 'w' ? -1 : 1; for (const s of [-1, 1]) if (on(r + d, c + s)) out.push([(r + d) * 8 + c + s]); return out; }
    for (const [a, e] of t === 'n' ? HOP : t === 'b' ? DIAG : t === 'r' ? ORTH : [...DIAG, ...ORTH]) { const l = []; let x = r + a, y = c + e; while (on(x, y)) { l.push(x * 8 + y); if (b[x * 8 + y] || t === 'n' || t === 'k') break; x += a; y += e; } if (l.length) out.push(l); }
    return out;
  }
  const hits = (b, i) => [].concat(...rays(b, i)), who = (b, sq, col) => { const l = []; for (let i = 0; i < 64; i++) if (b[i] && colorOf(b[i]) === col && i !== sq && hits(b, i).includes(sq)) l.push(i); return l; };
  const foe = c => c === 'w' ? 'b' : 'w';
  // Could the other side win this piece? (nobody guards it, or something cheaper takes it)
  function loose(b, sq) { const p = b[sq]; if (!p || kind(p) === 'k') return false; const a = who(b, sq, foe(colorOf(p))); if (!a.length) return false; return !who(b, sq, colorOf(p)).length || Math.min(...a.map(i => val(b[i]))) < val(p); }
  // What does this move do? Gives [{ t: 'fork', … }], the most important first
  function themes(pos, m) {
    const us = pos.turn, them = foe(us), b = pos.b, np = makeMove(pos, m), a = np.b, me = a[m.to], found = [], add = (t, more) => found.push({ t, ...more }), chk = inCheck(np);
    if (chk && !legalMoves(np).length) { const k = a.indexOf(us === 'w' ? 'k' : 'K'), row = k >> 3; add('mate', { back: row === (us === 'w' ? 0 : 7) && 'rq'.includes(kind(me)) && m.to >> 3 === row }); }
    if (m.promo) add('promote', { p: m.promo });
    const taken = m.flag === 'ep' ? 'p' : b[m.to];
    if (taken) { const guards = who(a, m.to, them).length; add(!guards ? 'free' : val(taken) > val(b[m.from]) ? 'up' : 'take', { p: taken }); }
    const safe = !who(a, m.to, them).length || (who(a, m.to, us).length && Math.min(...who(a, m.to, them).map(i => val(a[i]))) >= val(me));
    const aims = hits(a, m.to).filter(i => a[i] && colorOf(a[i]) === them && (kind(a[i]) === 'k' || val(a[i]) > val(me) || (!who(a, i, them).length && kind(a[i]) !== 'p')));
    if (safe && aims.length > 1) add('fork', { on: aims.sort((x, y) => val(a[y]) - val(a[x])) });
    for (let i = 0; i < 64; i++) {   // a line piece behind the one that moved
      if (i === m.to || !a[i] || colorOf(a[i]) !== us || !'brq'.includes(kind(a[i]))) continue; const old = b[i] === a[i] ? hits(b, i) : [];
      const now = hits(a, i).filter(x => a[x] && colorOf(a[x]) === them && !old.includes(x) && (kind(a[x]) === 'k' || val(a[x]) > val(a[i]) || !who(a, x, them).length)); if (now.length && b[i]) add('open', { by: i, on: now.sort((x, y) => val(a[y]) - val(a[x])) });
    }
    if ('brq'.includes(kind(me))) for (const ray of rays(a, m.to)) {
      const x = ray[ray.length - 1]; if (!a[x] || colorOf(a[x]) !== them) continue; const rest = a.slice(); rest[x] = null; const far = rays(rest, m.to).find(l => l.includes(x)), y = far && far[far.length - 1];
      if (y === undefined || y === x || !a[y] || colorOf(a[y]) !== them) continue;
      if ((kind(a[y]) === 'k' || val(a[y]) > val(a[x])) && kind(a[x]) !== 'p' && val(a[y]) > val(me)) add('pin', { on: [x, y] }); else if ((kind(a[x]) === 'k' || val(a[x]) > val(me)) && val(a[x]) > val(a[y]) && kind(a[y]) !== 'p') add('skewer', { on: [x, y] });
    }
    if (loose(b, m.from) && safe) add('save', { p: me });
    if (chk && !found.some(f => f.t === 'mate')) add('check');
    if (m.flag && /^castle/.test(m.flag)) add('castle');
    const threat = hits(a, m.to).filter(i => a[i] && kind(a[i]) !== 'p' && colorOf(a[i]) === them && loose(a, i) && !loose(b, i)); if (safe && threat.length && aims.length < 2) add('attack', { on: threat });
    for (let i = 0; i < 64; i++) if (i !== m.from && b[i] && a[i] === b[i] && colorOf(b[i]) === us && kind(b[i]) !== 'p' && loose(b, i) && !loose(a, i)) { add('guard', { p: a[i] }); break; }
    return found;
  }
  const pick = (fs, order) => { for (const t of order) { const f = fs.find(x => x.t === t); if (f) return f; } return null; };
  const list = (b, sq) => sq.slice(0, 2).map(i => 'the ' + name(b[i])).join(' and ');
  // A hint in two steps: a small push first, then the move with its reason
  function hint(pos, m, mate) {
    const fs = themes(pos, m), a = makeMove(pos, m).b, me = name(pos.b[m.from]), to = sqName(m.to), f = pick(fs, ['mate', 'promote', 'up', 'free', 'fork', 'open', 'skewer', 'pin', 'castle', 'save', 'guard', 'attack', 'take', 'check']), home = pos.turn === 'w' ? 7 : 0;
    let say, push;
    if (f && f.t === 'mate') { push = 'You can checkmate right now!'; say = 'This is checkmate. The king has nowhere to go.'; }
    else if (mate > 0) { push = `You can force checkmate in ${mate} moves.`; say = `The ${me} goes to ${to}. After that the king can't get away: checkmate in ${mate}.`; }
    else if (inCheck(pos)) { push = 'Your king is in check. Get him out of it first.'; say = f && (f.t === 'free' || f.t === 'up' || f.t === 'take') ? `Best way out: take the ${name(f.p)}.` : me === 'king' ? `Best way out: the king steps to ${to}.` : `Best way out: put the ${me} in between on ${to}.`; }
    else if (!f) { const dev = 'nb'.includes(kind(pos.b[m.from])) && m.from >> 3 === home, mid = [27, 28, 35, 36].includes(m.to); push = dev ? 'One of your pieces is still asleep at home.' : 'Nothing special to win here. Make a piece better.'; say = dev ? `Bring the ${me} out to ${to}. There it can do more.` : me === 'pawn' ? (mid ? 'This pawn takes space in the middle.' : `Push the pawn to ${to}. It makes room and keeps things solid.`) : `The ${me} does more on ${to} than where it is now.`; }
    else [push, say] = ({
      promote: ['A pawn is one step from something big.', `Push it: the pawn becomes a ${NAME[f.p]}!`],
      free: ['Something is standing there without a guard.', `Take the ${f.p && name(f.p)} on ${to}. Nobody guards it, so it's free.`], up: ['You can win a more valuable piece.', `Your ${me} takes the ${f.p && name(f.p)}. Even if it's taken back, you win.`],
      fork: [`Your ${me} can attack two things at once.`, `A fork! From ${to} the ${me} attacks ${f.on && list(a, f.on)}. Only one can get away.`], open: ['One of your pieces hides a strong line.', `When the ${me} moves away, your ${f.by !== undefined && name(a[f.by])} suddenly attacks ${f.on && list(a, f.on.slice(0, 1))}.`],
      skewer: ['Two pieces stand in one line.', `A skewer! The ${f.on && f.on[0] !== undefined && a[f.on[0]] && name(a[f.on[0]])} has to move, and then you take the ${f.on && f.on[1] !== undefined && a[f.on[1]] && name(a[f.on[1]])} behind it.`],
      pin: ['Two pieces stand in one line.', `A pin! The ${f.on && a[f.on[0]] && name(a[f.on[0]])} can't move away, because the ${f.on && f.on[1] !== undefined && a[f.on[1]] && name(a[f.on[1]])} is behind it.`],
      castle: ['Your king would like a safer place.', 'Castle. The king hides at the side and the rook comes into play.'], save: [`Your ${me} is in danger.`, `Your ${me} is attacked. On ${to} it's safe.`], guard: [`Your ${f.p && name(f.p)} is in danger.`, `This protects your ${f.p && name(f.p)}, which was in danger.`],
      attack: ['You can attack something.', `From ${to} the ${me} attacks ${f.on && list(a, f.on)}.`], take: ['There is something to take.', `Swap: take the ${f.p && name(f.p)} on ${to}. It's good for you.`], check: ['A check could help here.', `Give check on ${to}. That keeps the other side busy.`],
    })[f.t];
    return { push, say, t: f ? f.t : '' };
  }
  // Why was that bad? pos: after the mistake, r: the best answer to it, best: what would have been better
  function why(pos, r, mate, before, best) {
    const fs = themes(pos, r), a = makeMove(pos, r).b, me = name(pos.b[r.from]), f = pick(fs, ['mate', 'up', 'free', 'fork', 'skewer', 'open', 'promote', 'pin', 'take', 'attack', 'check']);
    if (f && f.t === 'mate') return `Now the ${me} goes to ${sqName(r.to)} and it's checkmate.`; if (mate > 0) return `Now your king is in big trouble: checkmate in ${mate}.`;
    if (f && (f.t === 'free' || f.t === 'up' || f.t === 'take')) return `Now the ${me} can take your ${name(f.p)}${f.t === 'free' ? ', and nobody guards it' : ''}.`;
    if (f && f.t === 'fork') return `Now the ${me} attacks two things at once: ${list(a, f.on)}.`; if (f && f.t === 'skewer') return `Now your ${name(a[f.on[0]])} has to move, and the ${name(a[f.on[1]])} behind it is lost.`;
    if (f && f.t === 'open') return `When the ${me} moves away, the ${name(a[f.by])} attacks ${list(a, f.on.slice(0, 1))}.`; if (f && f.t === 'pin') return `Now your ${name(a[f.on[0]])} is pinned: it can't move away.`; if (f && f.t === 'promote') return 'Now the pawn becomes a queen.';
    if (best) { const g = pick(themes(before, best), ['mate', 'up', 'free', 'fork', 'skewer', 'open', 'promote', 'take']); if (g) return g.t === 'mate' ? 'You missed a checkmate.' : g.p && g.t !== 'promote' ? `You could have taken the ${name(g.p)} on ${sqName(best.to)}.` : `You missed something big with the ${name(before.b[best.from])}.`; }
    return `The best answer is ${me} to ${sqName(r.to)}, and that hurts.`;
  }
  return { themes, hint, why, loose, who, hits, rays, name, val, pick };
});
