'use strict';
// Programs that draw: shapes, a pen that Bix carries around, and games that run live. The screen is 320 wide and 200 high.
const Paint = (() => {
  const node = typeof Lang === 'undefined', L = node ? require('./lang.js') : Lang, X = node ? require('./exec.js') : Exec, { Oops } = L, W = 320, H = 200;
  // every command: what goes into the brackets, and an example for the message when something's missing
  const SIG = {
    background: [['color'], "background('navy')"], circle: [['x', 'y', 'size', 'color'], "circle(160, 100, 30, 'gold')"], rect: [['x', 'y', 'width', 'height', 'color'], "rect(100, 80, 60, 40, 'red')"], line: [['x1', 'y1', 'x2', 'y2', 'color', 'thick?'], "line(0, 0, 320, 200, 'white')"],
    text: [['words', 'x', 'y', 'size?', 'color'], "text('Hi', 100, 50, 24, 'white')"], sprite: [['picture', 'x', 'y', 'size?'], "sprite('⚽', 160, 100, 40)"], forward: [['steps'], 'forward(50)'], back: [['steps'], 'back(50)'], left: [['degrees'], 'left(90)'], right: [['degrees'], 'right(90)'],
    goTo: [['x', 'y'], 'goTo(160, 100)'], pen: [['color', 'thick?'], "pen('red', 4)"], beep: [['note', 'seconds?'], 'beep(440)'], random: [['from', 'to'], 'random(1, 6)'], distance: [['x1', 'y1', 'x2', 'y2'], 'distance(x, y, 50, 50)'],
  };
  const WORDY = new Set(['color', 'words', 'picture']), NAMES = [...Object.keys(SIG), 'clear', 'penUp', 'penDown', 'key', 'mouse', 'width', 'height', 'print', 'stop', 'sound', 'tick'], fresh = () => ({ x: 160, y: 100, dir: 0, color: 'white', thick: 4, down: true, used: false, keys: new Set(), ticks: 0, last: 'white' });
  function setup(put, st, mouse) {
    const take = (name, a) => {
      const [ps] = SIG[name], out = []; let k = 0;
      ps.forEach((p, i) => {
        const v = a[i], opt = p.endsWith('?') || p === 'color' && name !== 'pen' && name !== 'background', q = p.replace('?', '');
        if (v === undefined && opt) { out.push(undefined); return; } k++;
        if (v === undefined && i >= a.length) throw new Oops('needs', X.line(), { name, list: ps.filter(z => !z.endsWith('?')).join(', '), like: SIG[name][1] });
        if (WORDY.has(q)) { out.push(q === 'color' ? st.last = String(X.show(v)).slice(0, 40) : X.show(v).slice(0, 200)); return; }
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Oops('nan', X.line(), { name, what: q, got: X.show(v, 1) }); out.push(v);
      }); return out;
    };
    const go = n => { const x = st.x + Math.cos(st.dir * Math.PI / 180) * n, y = st.y + Math.sin(st.dir * Math.PI / 180) * n; if (st.down) put(['l', st.x, st.y, x, y, st.color, st.thick]); st.x = x; st.y = y; st.used = true; put(['t', x, y, st.dir]); }, turn = d => { st.dir = (st.dir + d) % 360; st.used = true; put(['t', st.x, st.y, st.dir]); };
    const host = Object.assign(X.basics(s => put(['p', s.slice(0, 200)])), {
      background: (...a) => put(['b', take('background', a)[0]]), clear: () => put(['x']), circle: (...a) => { const [x, y, r, c = st.last] = take('circle', a); put(['c', x, y, Math.abs(r), c]); }, rect: (...a) => { const [x, y, w, h, c = st.last] = take('rect', a); put(['r', x, y, w, h, c]); },
      line: (...a) => { const [x, y, u, v, c = st.last, t = 3] = take('line', a); put(['l', x, y, u, v, c, t]); }, text: (...a) => { const [s, x, y, z = 20, c = st.last] = take('text', a); put(['w', s, x, y, z, c]); }, sprite: (...a) => { const [s, x, y, z = 30] = take('sprite', a); put(['s', s.slice(0, 12), x, y, Math.min(400, Math.abs(z))]); },
      forward: (...a) => go(take('forward', a)[0]), back: (...a) => go(-take('back', a)[0]), right: (...a) => turn(take('right', a)[0]), left: (...a) => turn(-take('left', a)[0]), penUp: () => { st.down = false; }, penDown: () => { st.down = true; }, pen: (...a) => { const [c, t = st.thick] = take('pen', a); st.color = c; st.thick = Math.max(.5, Math.min(100, t)); st.used = true; put(['t', st.x, st.y, st.dir]); },
      goTo: (...a) => { [st.x, st.y] = take('goTo', a); st.used = true; put(['t', st.x, st.y, st.dir]); }, key: k => st.keys.has(String(k).toLowerCase()), mouse, width: W, height: H, random: (...a) => { const [p, q] = take('random', a); return Math.floor(Math.min(p, q) + Math.random() * (Math.abs(q - p) + 1)); }, distance: (...a) => { const [p, q, r, s] = take('distance', a); return Math.hypot(p - r, q - s); },
      beep: (...a) => { const [f, s = .1] = take('beep', a); put(['n', Math.max(40, Math.min(4000, f)), Math.max(.02, Math.min(1, s))]); }, sound: s => put(['m', String(s).slice(0, 12)]), print: (...a) => put(['p', a.map(v => X.show(v)).join(' ').slice(0, 200)]), stop: () => { throw new Oops('stop', X.line()); },
    }); host.say = host.print; return host;
  }
  const mouseThing = () => Object.assign(Object.create(null), { x: 160, y: 100, down: false });

  // ---- a picture, written down step by step so it can be played back ----
  function draw(ast, max = 60000) {
    const ev = [], st = fresh(), watch = new Map(); let depth = 0, talky = 0;
    const add = e => { ev.push(e); if (ev.length > max) throw new Oops('toomuch', X.line()); };
    const hook = { max: 40000, line: l => { if (++talky > 9000) return; for (const [n, q] of watch) { const t = X.show(q.v, 1); if (t !== q.t) { q.t = t; add(['v', n, t, 0]); } } add(['l', l]); }, enter: (n, e) => { depth++; if (talky < 9000) add(['in', n.name, n.params.map((q, i) => [q.name, X.show(e[i + 1], 1)]), depth]); }, leave: () => { depth--; if (talky < 9000) add(['out', null, depth]); },
      set: (n, v, l, kind) => { if (talky > 9000) return; const t = X.show(v, 1); add(['v', n, t, depth, l, kind || '']); if (typeof v === 'object' && v !== null && watch.size < 6) watch.set(n, { v, t }); else watch.delete(n); } };
    let err = null, p = null; const host = setup(c => add(['d', c]), st, mouseThing());
    try { p = X.load(ast, host, hook); p.rt.end = performance.now() + 900; p.start(); } catch (e) { err = X.problem(e); if (err.kind === 'stop') err = null; }
    return { ev, err, cmds: ev.filter(e => e[0] === 'd').map(e => e[1]), said: ev.filter(e => e[0] === 'd' && e[1][0] === 'p').map(e => e[1][1]), tick: !!(p && typeof p.get('tick') === 'function') };
  }
  // ---- how much does a picture look like the goal? Both are looked at in a grid of points ----
  const NX = 80, NY = 50;
  function grid(cmds) {
    const g = new Array(NX * NY).fill('none');
    for (const c of cmds) {
      const k = c[0]; if (k === 'x') { g.fill('none'); continue; } if (k === 'b') { g.fill(c[1]); continue; } if (!'crlws'.includes(k)) continue; const col = k === 'w' ? 'text' + c[5] : k === 's' ? c[1] : c[k === 'c' ? 4 : 5];
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const x = (i + .5) * W / NX, y = (j + .5) * H / NY; let on = false;
        if (k === 'c') on = Math.hypot(x - c[1], y - c[2]) <= Math.max(2.6, c[3]); else if (k === 'r') on = x >= Math.min(c[1], c[1] + c[3]) && x <= Math.max(c[1], c[1] + c[3]) && y >= Math.min(c[2], c[2] + c[4]) && y <= Math.max(c[2], c[2] + c[4]);
        else if (k === 'l') { const dx = c[3] - c[1], dy = c[4] - c[2], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - c[1]) * dx + (y - c[2]) * dy) / q)) : 0; on = Math.hypot(x - c[1] - t * dx, y - c[2] - t * dy) <= Math.max(2.6, c[6] / 2); }
        else if (k === 'w') on = x >= c[2] && x <= c[2] + c[1].length * c[4] * .55 && y <= c[3] && y >= c[3] - c[4] * .75; else on = Math.abs(x - c[2]) < c[4] / 2 && Math.abs(y - c[3]) < c[4] / 2;
        if (on) g[j * NX + i] = String(col).toLowerCase().replace('grey', 'gray');
      }
    }
    return g;
  }
  function likeness(a, b) { const p = grid(a), q = grid(b), n = {}; for (const c of q) n[c] = (n[c] || 0) + 1; const bg = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; let all = 0, same = 0; p.forEach((c, i) => { if (c === bg && q[i] === bg) return; all++; if (c === q[i]) same++; }); return all ? Math.floor(same / all * 100) : 100; }

  // ---- live programs: the page asks for one tick after the other ----
  function begin(src) {
    let out = []; const st = fresh(), mouse = mouseThing(); let noise = 0;
    const put = c => { if (c[0] === 'n' || c[0] === 'm') { if (++noise > 6) return; } out.push(c); if (out.length > 6000) throw new Oops('toomuch', X.line()); };
    const s = { err: null, over: false, st, mouse, prog: null, size: 0, tickFn: null }, guard = f => { X.rest(); noise = 0; try { s.prog.rt.steps = 0; s.prog.rt.depth = 0; s.prog.rt.end = performance.now() + 400; f(); } catch (e) { const q = X.problem(e); s.over = true; if (q.kind !== 'stop') s.err = q; } const o = out; out = []; return o; };
    s.start = () => { try { const ast = L.parse(src); s.size = L.size(ast); s.prog = X.load(ast, setup(put, st, mouse), { max: 60000 }); } catch (e) { s.err = X.problem(e); s.over = true; return []; } const o = guard(() => s.prog.start()); s.tickFn = s.over ? null : s.prog.get('tick'); if (typeof s.tickFn !== 'function') { s.tickFn = null; } return o; };
    s.tick = (keys = [], m) => { if (s.over || !s.tickFn) return []; st.keys = new Set(keys); if (m) { mouse.x = m.x; mouse.y = m.y; mouse.down = !!m.down; } st.ticks++; return guard(() => { s.tickFn(); }); };
    s.vars = () => s.prog ? s.prog.globals().slice(0, 12).map(([k, v]) => [k, X.show(v, 1).slice(0, 60)]) : [];
    return s;
  }
  let run = null;
  const live = src => { run = begin(src); const cmds = run.start(); return { cmds, err: run.err, over: run.over, live: !!run.tickFn, vars: run.vars(), size: run.size }; };
  const tick = i => { if (!run) return { cmds: [], over: true }; const cmds = run.tick(i.keys, i.mouse); return { cmds, err: run.err, over: run.over, vars: i.vars ? run.vars() : null, pen: run.st.used ? [run.st.x, run.st.y, run.st.dir] : null }; };
  /** For the game levels: plays the program by itself and looks at what happens. */
  function player(src) {
    const s = begin(src), o = { s, all: [], pics: [], said: [], frame: [] }; const eat = cs => { for (const c of cs) { if (c[0] === 'x' || c[0] === 'b') o.frame = []; else if ('scrlw'.includes(c[0])) o.frame.push(c); if (c[0] === 'b') o.back = c; if (c[0] === 'x') o.back = null; if (c[0] === 'p') o.said.push(c[1]); } if (o.frame.length > 3000) o.frame.splice(0, 1000); }; eat(s.start());
    o.go = (n, keys) => { for (let i = 0; i < n && !s.over; i++) eat(s.tick(typeof keys === 'function' ? keys(o) : keys || [])); return o; }; o.find = pic => o.frame.find(c => c[0] === 's' && c[1] === pic); o.get = name => s.prog && s.prog.get(name); Object.defineProperty(o, 'shot', { get: () => [...(o.back ? [o.back] : []), ...o.frame] }); o.words = () => o.frame.filter(c => c[0] === 'w').map(c => c[1]).join(' '); return o;
  }
  function runAll(src, level) {
    let ast; try { ast = L.parse(src); } catch (e) { return { err: X.problem(e), runs: [] }; } const size = L.size(ast);
    if (level.live) { const p = player(src); if (p.s.err) return { runs: [{ ev: [], err: p.s.err, miss: null }], size, ok: false }; let m = p.s.tickFn ? level.live(p) : { text: 'There’s no `tick` in your program.', tip: 'Everything that moves happens in `function tick() { … }`' }; if (p.s.err) return { runs: [{ ev: [], err: p.s.err, miss: null }], size, ok: false }; if (m) m = { why: 'live', ...m }; return { runs: [{ ev: [], err: null, miss: m }], size, ok: !m }; }
    const r = draw(ast); let miss = null; if (!r.err && level.sol) { const like = likeness(r.cmds, draw(L.parse(level.sol)).cmds); if (like < 92) miss = { why: 'picture', like }; } return { runs: [{ ev: r.ev, err: r.err, miss }], size, ok: !r.err && !miss };
  }
  return { runAll, live, tick, draw, likeness, player, NAMES, W, H };
})();
if (typeof module !== 'undefined') module.exports = Paint;
