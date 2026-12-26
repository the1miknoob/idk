'use strict';
/* The computer snakes. think(w, s) looks at the board and says where the snake goes next: 0 up, 1 right, 2 down, 3 left. */
const Bot = (() => {
  const { DX, DY, T, at, inside, solid, has } = typeof module !== 'undefined' ? require('./rules.js') : Rules;
  /* ✏️ EDIT: how good they are. miss: chance of a careless move, space: how many cells it checks for room, hunt: how much it wants to cut others off, see: how far it sees food, lazy: chance to just go on */
  const SKILL = {
    easy: { miss: .016, space: 9, hunt: 0, see: 7, lazy: .3 }, normal: { miss: .003, space: 70, hunt: 0, see: 18, lazy: .06 }, hard: { miss: 0, space: 500, hunt: 1, see: 50, lazy: 0 },
  };
  /* ✏️ EDIT: their names, looks and hats */
  const CAST = [['Noodle', 'mint', ''], ['Pip', 'orange', 'cap'], ['Mossy', 'moss', ''], ['Dot', 'plum', 'flower'], ['Sandy', 'sand', ''], ['Coil', 'teal', 'phones'], ['Biscuit', 'coral', 'party'], ['Vex', 'red', 'top'], ['Moon', 'ash', 'wizard'], ['Zizi', 'zebra', '']];
  const cast = (level, n, mine) => { const list = CAST.filter(c => c[1] !== mine).sort(() => Math.random() - .5); return list.slice(0, n - 1).map(([name, skin, hat]) => ({ bot: level, name, skin, hat, tag: name })); };

  const wrapX = (w, x) => w.wrap ? (x + w.W) % w.W : x, wrapY = (w, y) => w.wrap ? (y + w.H) % w.H : y;
  // How far is every cell from the places in 'from'? (only over cells that aren't blocked)
  function far(w, from, shut, max = 999) {
    const D = new Int16Array(w.W * w.H).fill(9999), q = []; for (const [i, d] of from) if (d < D[i]) { D[i] = d; q.push(i); }
    for (let n = 0; n < q.length; n++) { const i = q[n], d = D[i]; if (d >= max) continue; const x = i % w.W, y = i / w.W | 0; for (let k = 0; k < 4; k++) { const a = wrapX(w, x + DX[k]), b = wrapY(w, y + DY[k]); if (!inside(w, a, b)) continue; const j = b * w.W + a; if (!shut[j] && D[j] > d + 1) { D[j] = d + 1; q.push(j); } } }
    return D;
  }
  function room(w, i, shut, max) { const seen = new Uint8Array(w.W * w.H), q = [i]; seen[i] = 1; for (let n = 0; n < q.length && q.length < max; n++) { const x = q[n] % w.W, y = q[n] / w.W | 0; for (let k = 0; k < 4; k++) { const a = wrapX(w, x + DX[k]), b = wrapY(w, y + DY[k]); if (!inside(w, a, b)) continue; const j = b * w.W + a; if (!shut[j] && !seen[j]) { seen[j] = 1; q.push(j); } } } return q.length; }

  function think(w, s) {
    if (s.bot === 'boss') return boss(w, s); const K = SKILL[s.bot] || SKILL.normal, h = s.body[0], N = w.W * w.H, shut = new Uint8Array(N), ghost = has(w, s, 'ghost') && s.fx.ghost > w.beat + 8;
    for (let i = 0; i < N; i++) shut[i] = solid(w.tiles[i]) || (w.occ[i] && !ghost) ? 1 : 0;
    for (const o of w.snakes) if (o.alive && !o.grow && o.body.length > 1) { const t = o.body[o.body.length - 1]; if (inside(w, t.x, t.y)) shut[t.y * w.W + t.x] = 0; }   // (tails move away)
    if (w.warn && K.space > 9) { const r = w.ring; for (let i = 0; i < N; i++) { const x = i % w.W, y = i / w.W | 0; if (Math.min(x, y, w.W - 1 - x, w.H - 1 - y) === r) shut[i] = 1; } }
    const ways = []; for (let d = 0; d < 4; d++) { if ((d + 2) % 4 === s.d) continue; const x = wrapX(w, h.x + DX[d]), y = wrapY(w, h.y + DY[d]); if (!inside(w, x, y)) continue; const i = y * w.W + x, t = w.tiles[i]; if (shut[i] || (t >= T.ARROW && t < T.ARROW + 4 && (t - T.ARROW + 2) % 4 === d)) continue; let ok = true; if (t === T.ICE) { let a = x, b = y, g = 0; while (inside(w, a, b) && at(w, a, b) === T.ICE && g++ < 20) { a = wrapX(w, a + DX[d]); b = wrapY(w, b + DY[d]); if (inside(w, a, b) && shut[b * w.W + a]) ok = false; } if (!inside(w, a, b)) ok = false; } if (ok) ways.push({ d, i, x, y }); }
    if (!ways.length) { for (let d = 0; d < 4; d++) if ((d + 2) % 4 !== s.d) { const x = wrapX(w, h.x + DX[d]), y = wrapY(w, h.y + DY[d]); if (inside(w, x, y) && !shut[y * w.W + x]) return d; } return s.d; }
    if (Math.random() < K.miss) return s.d; if (ways.length === 1) return ways[0].d; if (K.lazy && Math.random() < K.lazy && ways.some(v => v.d === s.d)) return s.d;
    const goals = []; for (const f of w.food) { if (Math.abs(f.x - h.x) + Math.abs(f.y - h.y) > K.see && !w.wrap) continue; const i = f.y * w.W + f.x; if (f.k === 'snip' && s.body.length < 14) continue; goals.push([i, f.k === 'apple' || f.k === 'bolt' ? 0 : -2]); }
    const D = goals.length ? far(w, goals, shut) : null, foes = w.snakes.filter(o => o !== s && o.alive && !o.under && o.body.length), need = Math.min(K.space, s.body.length * 2 + 12);
    for (const v of ways) {
      const free = room(w, v.i, shut, need); v.v = free < need ? -400 + free * 3 : 0; v.v -= D ? Math.min(60, D[v.i]) : 0; if (v.d === s.d) v.v += .4;
      if (K.space > 9) for (const o of foes) { const e = o.body[0], near = Math.abs(e.x - v.x) + Math.abs(e.y - v.y); if (near === 1 && (o.boss || o.body.length >= s.body.length)) v.v -= 90; else if (o.boss && near < 5) v.v -= 30 / near; else if (near === 1 && K.hunt) v.v += 6; }
      if (o3(w)) { let walls = 0; for (let k = 0; k < 4; k++) { const a = wrapX(w, v.x + DX[k]), b = wrapY(w, v.y + DY[k]); if (!inside(w, a, b) || shut[b * w.W + a]) walls++; } v.v += walls * .3; }   // (alone on a small board: stay close to your own body)
    }
    if (K.hunt && foes.length) { const others = far(w, foes.map(o => [Math.max(0, o.body[0].y) * w.W + Math.max(0, o.body[0].x), 0]), shut, 26); for (const v of ways) { if (v.v < -200) continue; const mine = far(w, [[v.i, 1]], shut, 26); let n = 0; for (let i = 0; i < N; i++) if (mine[i] < others[i]) n++; else if (others[i] < 9999) n -= .5; v.v += n * .05 * K.hunt; } }   // (which way gives it the most land, and the others the least?)
    ways.sort((a, b) => b.v - a.v); return ways[0].d;
  }
  const o3 = w => w.snakes.length === 1;
  // A boss goes for the place where you'll be in a moment, and gets distracted now and then
  function boss(w, s) {
    const me = w.snakes[0], h = s.body[0], N = w.W * w.H, shut = new Uint8Array(N); for (let i = 0; i < N; i++) shut[i] = solid(w.tiles[i]) ? 1 : 0;
    const t = (w.beat + s.id * 60) % 170, p = me.alive ? me.body[0] : { x: w.W >> 1, y: w.H >> 1 }, ahead = s.id % 2 ? 4 : -2; let x = p.x + DX[me.d] * ahead, y = p.y + DY[me.d] * ahead; if (t > 170 - ((w.B && w.B.rest) || 58)) { x = (h.x * 7 + s.id * 5 + (w.beat >> 6) * 11) % w.W; y = (h.y * 5 + (w.beat >> 6) * 7) % w.H; }
    x = Math.max(0, Math.min(w.W - 1, x)); y = Math.max(0, Math.min(w.H - 1, y)); const D = far(w, [[y * w.W + x, 0]], shut); let best = s.d, low = 1e9;
    for (let d = 0; d < 4; d++) { if ((d + 2) % 4 === s.d) continue; const a = h.x + DX[d], b = h.y + DY[d]; if (!inside(w, a, b) || shut[b * w.W + a]) continue; const v = D[b * w.W + a] + (d === s.d ? -.5 : 0) + (s.body.some(q => q.x === a && q.y === b) ? 2 : 0); if (v < low) { low = v; best = d; } } return best;
  }
  return { think, cast, SKILL, CAST };
})();
if (typeof module !== 'undefined') module.exports = Bot;
