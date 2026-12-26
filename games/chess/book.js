// Openings: the name and the moves. A game gets the name when it has played the moves before the |; what comes after is what the opponents like to play.
(function (root, factory) { const api = factory(); if (typeof module === 'object' && module.exports) module.exports = api; else root.ChessBook = api; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LINES = `Italian Game: e4 e5 Nf3 Nc6 Bc4 | Bc5 c3 Nf6 d3 d6 O-O O-O
Two Knights Defense: e4 e5 Nf3 Nc6 Bc4 Nf6 | d3 Be7 O-O O-O
Knight Attack: e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 | d5 exd5 Na5 Bb5+ c6 dxc6 bxc6
Evans Gambit: e4 e5 Nf3 Nc6 Bc4 Bc5 b4 | Bxb4 c3 Ba5 d4 exd4 O-O
Spanish Game: e4 e5 Nf3 Nc6 Bb5 | a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O
Spanish Game, Berlin wall: e4 e5 Nf3 Nc6 Bb5 Nf6 | O-O Nxe4 d4 Nd6
Scotch Game: e4 e5 Nf3 Nc6 d4 | exd4 Nxd4 Nf6 Nc3 Bb4
Four Knights Game: e4 e5 Nf3 Nc6 Nc3 | Nf6 Bb5 Bb4 O-O O-O
Russian Game: e4 e5 Nf3 Nf6 | Nxe5 d6 Nf3 Nxe4 d4 d5
Philidor Defense: e4 e5 Nf3 d6 | d4 Nf6 Nc3 Nbd7 Bc4 Be7
King's Gambit: e4 e5 f4 | exf4 Nf3 d5 exd5 Nf6
King's Gambit refused: e4 e5 f4 Bc5 | Nf3 d6 Nc3 Nf6
Vienna Game: e4 e5 Nc3 | Nf6 f4 d5 fxe5 Nxe4
Danish Gambit: e4 e5 d4 exd4 c3 | dxc3 Bc4 cxb2 Bxb2 d5
Center Game: e4 e5 d4 | exd4 Qxd4 Nc6 Qe3 Nf6
Bishop's Opening: e4 e5 Bc4 | Nf6 d3 Nc6 Nf3
Early Queen Attack: e4 e5 Qh5 | Nc6 Bc4 g6 Qf3 Nf6
Sicilian Defense: e4 c5 | Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5
Sicilian Defense: e4 c5 | Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6
Sicilian Defense, Dragon: e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 | Be2 Bg7 O-O O-O
Sicilian Defense, closed: e4 c5 Nc3 | Nc6 g3 g6 Bg2 Bg7 d3 d6
Morra Gambit: e4 c5 d4 cxd4 c3 | dxc3 Nxc3 Nc6 Nf3 d6 Bc4
French Defense: e4 e6 | d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7
French Defense, advance: e4 e6 d4 d5 e5 | c5 c3 Nc6 Nf3 Qb6
French Defense, exchange: e4 e6 d4 d5 exd5 | exd5 Nf3 Nf6 Bd3 Bd6
Caro-Kann Defense: e4 c6 | d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6
Caro-Kann Defense, advance: e4 c6 d4 d5 e5 | Bf5 Nf3 e6 Be2 c5
Scandinavian Defense: e4 d5 | exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5
Pirc Defense: e4 d6 | d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O
Modern Defense: e4 g6 | d4 Bg7 Nc3 d6 Be3 a6
Alekhine Defense: e4 Nf6 | e5 Nd5 d4 d6 Nf3 g6
Queen's Gambit: d4 d5 c4 | e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3
Queen's Gambit accepted: d4 d5 c4 dxc4 | Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6
Slav Defense: d4 d5 c4 c6 | Nf3 Nf6 Nc3 dxc4 a4 Bf5
London System: d4 d5 Bf4 | Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6
London System: d4 Nf6 Bf4 | e6 e3 d5 Nf3 Bd6 Bg3 O-O
Queen's Pawn Game: d4 d5 Nf3 | Nf6 e3 e6 Bd3 c5 c3 Nc6
King's Indian Defense: d4 Nf6 c4 g6 | Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5
Nimzo-Indian Defense: d4 Nf6 c4 e6 Nc3 Bb4 | e3 O-O Bd3 d5 Nf3 c5
Queen's Indian Defense: d4 Nf6 c4 e6 Nf3 b6 | g3 Bb7 Bg2 Be7 O-O O-O
Catalan Opening: d4 Nf6 c4 e6 g3 | d5 Bg2 Be7 Nf3 O-O
Benoni Defense: d4 Nf6 c4 c5 | d5 e6 Nc3 exd5 cxd5 d6
Dutch Defense: d4 f5 | g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O
English Opening: c4 | e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5
Knight Opening: Nf3 | d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O
Knight Opening: Nf3 | d5 g3 Nf6 Bg2 c6 O-O Bg4 d3
Bird Opening: f4 | d5 Nf3 Nf6 e3 g6 Be2 Bg7`.split('\n').map(l => { const i = l.indexOf(':'), [key, more = ''] = l.slice(i + 1).split('|').map(x => x.trim().split(/\s+/).filter(Boolean)); return { name: l.slice(0, i), key: key.length, moves: [...key, ...more] }; });
  const bare = s => s.replace(/[+#]/, ''), starts = (l, sans, n) => { for (let i = 0; i < n; i++) if (bare(l.moves[i]) !== bare(sans[i])) return false; return true; };
  // The name of the opening on the board (the longest one that fits)
  function nameOf(sans) { let best = null; for (const l of LINES) if (sans.length >= l.key && (!best || l.key > best.key) && starts(l, sans, l.key)) best = l; return best ? best.name : ''; }
  // The next move a book player makes; open: names it likes best (as text to look for)
  function next(sans, open) {
    const fit = LINES.filter(l => l.moves.length > sans.length && starts(l, sans, sans.length)); if (!fit.length) return null;
    const own = open ? fit.filter(l => open.some(o => l.name.includes(o))) : [], from = own.length && Math.random() < .85 ? own : fit; return bare(from[Math.floor(Math.random() * from.length)].moves[sans.length]);
  }
  return { LINES, nameOf, next };
});
