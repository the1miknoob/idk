'use strict';
// The world of Bix: what stands where, what Bix can do, and when a level is done. (Drawing is in art.js.)
// A map is one line of text, / starts a new row:  . floor  # wall  ~ water  * gem  F flag  > v < ^ Bix  1-9 a number
// r b y g a colored tile  R B Y G a place that wants that color  (level.under = the sign Bix starts on)
const World = (() => {
  const node = typeof Lang === 'undefined', L = node ? require('./lang.js') : Lang, X = node ? require('./exec.js') : Exec, { Oops } = L;
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], COLORS = { r: 'red', b: 'blue', y: 'yellow', g: 'green' }, DIRS = '>v<^';
  const BLOCKED = { wall: 1, water: 1 };
  function make(map, under = '.') {
    const rows = map.split('/'), w = Math.max(...rows.map(r => r.length)), h = rows.length, n = w * h;
    const W = { w, h, tile: new Array(n).fill('~'), gem: new Array(n).fill(false), num: new Array(n).fill(0), paint: new Array(n).fill(''), want: new Array(n).fill(''), flag: -1, x: 0, y: 0, d: 0, bag: 0, said: [], planks: new Set() };
    rows.forEach((r, y) => [...r.padEnd(w, '~')].forEach((c, x) => {
      const i = y * w + x; if (DIRS.includes(c)) { W.x = x; W.y = y; W.d = DIRS.indexOf(c); c = under; }
      W.tile[i] = c === '#' ? '#' : c === '~' || c === ' ' ? '~' : '.';
      if (c === '*') W.gem[i] = true; if (c === 'F') W.flag = i; if (/[1-9]/.test(c)) W.num[i] = +c;
      if (COLORS[c]) W.paint[i] = COLORS[c]; if (/[RBYG]/.test(c)) W.want[i] = COLORS[c.toLowerCase()];
    }));
    W.first = [...W.paint]; W.gems = W.gem.filter(Boolean).length;
    const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? '~' : W.tile[y * w + x];
    W.ahead = () => at(W.x + DX[W.d], W.y + DY[W.d]); W.here = () => W.y * w + W.x; W.at = at;
    /** Does one thing. The answer is '' when it worked, otherwise what went wrong. */
    W.act = (a, arg) => {
      const i = W.here(), t = W.ahead();
      if (a === 'move') { if (t === '#') return 'wall'; if (t === '~') return 'water'; W.x += DX[W.d]; W.y += DY[W.d]; }
      else if (a === 'turnLeft') W.d = (W.d + 3) % 4; else if (a === 'turnRight') W.d = (W.d + 1) % 4;
      else if (a === 'take') { if (!W.gem[i]) return 'nogem'; W.gem[i] = false; W.bag++; }
      else if (a === 'place') { const x = W.x + DX[W.d], y = W.y + DY[W.d]; if (t !== '~' || x < 0 || y < 0 || x >= w || y >= h) return 'noplace'; W.tile[y * w + x] = '.'; W.planks.add(y * w + x); }
      else if (a === 'paint') W.paint[i] = arg; else if (a === 'say') W.said.push(arg);
      return '';
    };
    return W;
  }
  /** What's still missing when the program is over (null: the level is done). */
  function missing(W, says) {
    const gems = W.gem.filter(Boolean).length; if (gems) return { why: 'gems', n: gems };
    let open = 0, wrong = 0; W.want.forEach((c, i) => { if (c) { if (W.paint[i] !== c) open++; } else if (W.want.some(Boolean) && W.paint[i] !== W.first[i]) wrong++; });
    if (open) return { why: 'paint', n: open }; if (wrong) return { why: 'paintwrong', n: wrong };
    if (says && W.said.join('|') !== says.join('|')) return { why: 'say', said: W.said, want: says };
    if (W.flag >= 0 && W.here() !== W.flag) return { why: 'flag' };
    return null;
  }
  /** Runs a whole program at once and writes down everything that happens, so it can be played back slowly, forwards and backwards. */
  function run(ast, level, k = 0) {
    const W = make(level.maps[k], level.under), ev = [], watch = new Map(); let depth = 0, acts = 0;
    const add = e => { ev.push(e); if (ev.length > 9000) throw new Oops('endless', X.line()); };
    const look = () => { for (const [n, q] of watch) { const t = X.show(q.v, 1); if (t !== q.t) { q.t = t; add(['v', n, t, q.d]); } } };
    const hook = {
      max: 2500, line: l => { look(); add(['l', l]); }, enter: (n, e) => { depth++; add(['in', n.name, n.params.map((q, i) => [q.name, X.show(e[i + 1], 1)]), depth]); }, leave: (n, v) => { depth--; add(['out', v === undefined ? null : X.show(v, 1), depth]); },
      set: (n, v, l, kind) => { const t = X.show(v, 1); add(['v', n, t, depth, l, kind || '']); if (typeof v === 'object' && v !== null && watch.size < 8) watch.set(n, { v, t, d: depth }); else watch.delete(n); },
    };
    const act = (name, arg) => { const why = W.act(name, arg); add(['a', name, arg === undefined ? null : arg, why]); if (why) throw new Oops('world', X.line(), { why }); if (++acts > 1200) throw new Oops('endless', X.line()); };
    const ask = (name, v) => { add(['q', name, v]); return v; }, plain = name => (...a) => { if (a.length) throw new Oops('noargs', X.line(), { name }); act(name); };
    const color = v => { const c = String(v).toLowerCase(); if (!Object.values(COLORS).includes(c)) throw new Oops('badcolor', X.line(), { got: X.show(v, 1) }); return c; };
    const host = Object.assign(X.basics(s => act('say', s)), {
      move: plain('move'), turnLeft: plain('turnLeft'), turnRight: plain('turnRight'), take: plain('take'), place: plain('place'),
      paint: v => act('paint', color(v)), say: (...a) => { if (!a.length) throw new Oops('sayempty', X.line()); act('say', a.map(v => X.show(v)).join(' ').slice(0, 200)); },
      wallAhead: () => ask('wallAhead', W.ahead() === '#'), waterAhead: () => ask('waterAhead', W.ahead() === '~'), gemHere: () => ask('gemHere', W.gem[W.here()]), atFlag: () => ask('atFlag', W.here() === W.flag),
      onColor: v => ask('onColor', W.paint[W.here()] === color(v)), read: () => ask('read', W.num[W.here()]),
    });
    let err = null;
    try { const p = X.load(ast, host, hook); p.rt.end = performance.now() + 700; p.start(); look(); } catch (e) { err = X.problem(e); }
    return { ev, err, miss: err ? null : missing(W, level.says && level.says[k]) };
  }
  /** Runs a program in every world of a level, up to the first one where it doesn't work. */
  function runAll(src, level) {
    let ast; try { ast = L.parse(src); } catch (e) { return { err: X.problem(e), runs: [] }; }
    const runs = []; for (let k = 0; k < level.maps.length; k++) { const r = run(ast, level, k); runs.push(r); if (r.err || r.miss) break; }
    const last = runs[runs.length - 1]; return { runs, size: L.size(ast), ok: !last.err && !last.miss };
  }
  const starsFor = (size, par) => size <= par ? 3 : size <= Math.ceil(par * 1.4) + 1 ? 2 : 1;
  return { make, run, runAll, starsFor, DX, DY, COLORS, BLOCKED };
})();
if (typeof module !== 'undefined') module.exports = World;
