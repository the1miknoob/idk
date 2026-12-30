'use strict';
/* sim.js: the rules of the lab: parts, wires, time, saving, checking a level. Nothing about the page in here, so it runs in Node too. */
const Sim = (() => {
  /* ---------- The parts ----------
     A pin with a star carries a whole number from 0 to 255 (a thick wire), all others are only on or off. */
  const P = {}, BIG = 60000;   // (BIG: the most parts that may run at once, chips inside chips counted too)
  const pins = s => s.split(' ').filter(Boolean).map(n => ({ n: n.replace('*', '').replace(/_/g, ' '), b: n.endsWith('*') ? 8 : 1 }));
  const part = (t, name, group, w, ins, outs, about, more) => { P[t] = { t, name, group, w, ins: pins(ins), outs: pins(outs), about, set: {}, wait: 1, ...more }; };
  const N8 = '1 2 4 8 16 32 64 128', gate = { set: { n: [2, 8, 2] } };
  // the seven simple gates come first: the machine works them out by counting (see one())
  part('not', 'NOT', 'Gates', 4, 'in', 'out', 'Turns it around: on becomes off, off becomes on.');
  part('and', 'AND', 'Gates', 5, 'A B', 'out', 'On when all its inputs are on.', gate);
  part('or', 'OR', 'Gates', 5, 'A B', 'out', 'On when at least one input is on.', gate);
  part('xor', 'XOR', 'Gates', 5, 'A B', 'out', 'On when the two inputs are different.', gate);
  part('nand', 'NAND', 'Gates', 5, 'A B', 'out', 'Off only when all inputs are on. You can build everything from it.', gate);
  part('nor', 'NOR', 'Gates', 5, 'A B', 'out', 'On only when all inputs are off.', gate);
  part('same', 'SAME', 'Gates', 5, 'A B', 'out', 'On when all inputs are the same.', gate);
  part('wait', 'Wait', 'Gates', 5, 'in', 'out', 'Lets everything through, but a little later.', { set: { k: [2, 480, 30] } });

  part('sw', 'Switch', 'Press', 4, '', 'out', 'Stays on or off until you press it again.', { h: 4, set: { v: [0, 1, 0] } });
  part('btn', 'Button', 'Press', 4, '', 'out', 'Only on while you hold it down.', { h: 4 });
  part('num', 'Dial', 'Press', 7, '', 'number*', 'Gives a number from 0 to 255.', { h: 4, set: { v: [0, 255, 0] } });
  part('pad', 'Arrow keys', 'Press', 7, '', 'up down left right', 'Four buttons. Your arrow keys work too.', { h: 8 });
  part('clk', 'Clock', 'Press', 4, '', 'tick', 'Turns on and off by itself, again and again.', { h: 4, set: { h: [2, 480, 30] } });
  part('on', 'Always on', 'Press', 3, '', 'on', 'Always on.', { h: 2 });
  part('con', 'Fixed number', 'Press', 4, '', 'number*', 'Always gives the same number.', { h: 2, set: { v: [0, 255, 1] } });
  part('rnd', 'Lucky number', 'Press', 5, 'go', 'number*', 'Picks a new random number each time it is turned on.', { h: 4, wait: 3, set: { k: [2, 255, 6] } });

  part('lamp', 'Lamp', 'Show', 4, 'in', '', 'Lights up when it gets current.', { h: 4, set: { c: [0, 5, 0] } });
  part('disp', 'Number screen', 'Show', 7, 'number*', '', 'Shows the number that comes in.', { h: 4, set: { m: [0, 1, 0] } });
  part('seg', 'Seven bars', 'Show', 8, 'a b c d e f g', '', 'One digit made of seven lamps.');
  part('dice', 'Dice face', 'Show', 9, 'middle slash backslash sides', '', 'The dots of a dice in four groups.');
  part('tl', 'Traffic light', 'Show', 4, 'red yellow green', '', 'Three lamps in one box.', { h: 10 });
  part('beep', 'Speaker', 'Show', 4, 'on', '', 'Plays a tone while it gets current.', { h: 4, set: { k: [0, 24, 12] } });
  part('note', 'Music note', 'Show', 5, 'note* play', '', 'Plays the note with this number: 1 is low, 25 is high.');
  part('fan', 'Motor', 'Show', 4, 'on', '', 'Turns while it gets current.', { h: 4 });
  part('dots', 'Dot screen', 'Show', 14, 'x* y* on draw clear', '', 'A screen of 16 by 16 dots. It draws one dot each time draw turns on.', { h: 12 });
  part('type', 'Letter screen', 'Show', 14, 'letter* type clear', '', 'Writes one letter each time type turns on. 65 is A, 66 is B…', { h: 6 });
  part('probe', 'Probe', 'Show', 3, 'in', '', 'Shows a wire in the timing chart.', { h: 2 });

  part('pick1', 'Chooser', 'Choose', 5, 'A B pick', 'out', 'Lets A through. When pick is on, it lets B through.', { wait: 2 });
  part('dec2', 'One of four', 'Choose', 6, '1 2', '0 1 2 3', 'Turns on exactly one of four outputs.', { wait: 2 });
  part('half', 'Half adder', 'Choose', 6, 'A B', 'ones twos', 'Adds two wires.', { wait: 2 });
  part('full', 'Full adder', 'Choose', 6, 'A B C', 'ones twos', 'Adds three wires.', { wait: 2 });
  part('dec', 'One of eight', 'Choose', 6, 'number*', '0 1 2 3 4 5 6 7', 'Turns on the output with this number.', { wait: 2 });

  part('join', 'Join', 'Numbers', 5, N8, 'number*', 'Makes one number out of eight thin wires.');
  part('split', 'Split', 'Numbers', 5, 'number*', N8, 'Takes a number apart into eight thin wires.');
  part('add', 'Plus', 'Numbers', 6, 'A* B* one_more', 'sum* over', 'Adds two numbers. After 255 it starts again at 0 and over turns on.', { wait: 2 });
  part('calc', 'Plus or minus', 'Numbers', 6, 'A* B* minus', 'result*', 'A + B. When minus is on: A − B.', { wait: 2 });
  part('mul', 'Times', 'Numbers', 5, 'A* B*', 'result*', 'Multiplies two numbers.', { wait: 2 });
  part('cmp', 'Compare', 'Numbers', 6, 'A* B*', 'less same more', 'Is A less than B, the same, or more?', { wait: 2 });
  part('zero', 'Is it 0?', 'Numbers', 5, 'number*', 'yes', 'On when the number is 0.', { wait: 2 });
  part('pick', 'Number chooser', 'Numbers', 5, 'A* B* pick', 'out*', 'Lets number A through. When pick is on: number B.', { wait: 2 });
  part('pick4', 'Choose of four', 'Numbers', 6, '0* 1* 2* 3* which*', 'out*', 'Lets the number through that which asks for.', { wait: 2 });
  part('nnot', 'NOT all', 'Numbers', 5, 'in*', 'out*', 'Turns all eight wires of a number around.');
  part('band', 'AND all', 'Numbers', 5, 'A* B*', 'out*', 'AND for each of the eight wires.');
  part('bor', 'OR all', 'Numbers', 5, 'A* B*', 'out*', 'OR for each of the eight wires.');
  part('bxor', 'XOR all', 'Numbers', 5, 'A* B*', 'out*', 'XOR for each of the eight wires.');
  part('dbl', 'Double', 'Numbers', 5, 'in*', 'out*', 'Times two.');
  part('hlf', 'Half', 'Numbers', 5, 'in*', 'out*', 'Divided by two, without the rest.');

  const slow = { wait: 3 };   // (memory answers a bit later, so a chain of memories on one clock never mixes up old and new)
  part('latch', 'Set and reset', 'Memory', 6, 'set reset', 'out', 'Set turns it on, reset turns it off. In between it remembers.', slow);
  part('hold', 'Holder', 'Memory', 6, 'in save', 'out', 'Follows in while save is on. Then it holds what it had.', slow);
  part('dff', 'Memory bit', 'Memory', 6, 'in clock', 'out', 'Takes over in at the moment the clock turns on.', slow);
  part('flip', 'Flip', 'Memory', 5, 'press', 'out', 'Changes over each time it is turned on.', slow);
  part('reg', 'Number memory', 'Memory', 7, 'in* save clock', 'out*', 'When save is on, it takes over the number at the next clock.', slow);
  part('cnt', 'Counter', 'Memory', 8, 'up down zero', 'number*', 'Counts up or down each time. Zero sets it back to 0.', slow);
  part('pc', 'Line counter', 'Memory', 7, 'to* jump clock', 'line*', 'One more at each clock. When jump is on, it jumps to a number.', slow);
  part('ram', 'Boxes', 'Memory', 8, 'where* in* save clock', 'out*', '256 numbered boxes, each holds one number.', slow);
  part('rom', 'List', 'Memory', 8, 'where*', 'out*', 'A list of numbers that you write yourself.', { h: 6, wait: 2, set: { d: 'list' } });
  part('prog', 'Program', 'Memory', 12, 'line*', 'do* number* box', 'A list of commands that you write yourself.', { h: 10, wait: 2, set: { d: 'code' } });

  part('chip', 'Your chip', 'Chips', 6, '', '', 'A circuit of your own, packed into one part.', { set: { k: 'key' } });
  part('tin', 'Sender', 'Extras', 4, 'in*', '', 'Sends a wire through the air to every receiver with the same number.', { h: 2, set: { k: [1, 20, 1], b: [1, 8, 1] } });
  part('tout', 'Receiver', 'Extras', 4, '', 'out*', 'Gets what the sender with the same number sends.', { h: 2, set: { k: [1, 20, 1], b: [1, 8, 1] } });
  part('text', 'Note', 'Extras', 10, '', '', 'Words on the board, only to read.', { h: 2, set: { t: 'text' } });
  const TYPES = Object.keys(P), OP = {}; TYPES.forEach((t, i) => { OP[t] = i; });
  const isIn = t => t === 'sw' || t === 'btn' || t === 'num', isOut = t => t === 'lamp' || t === 'disp';   // these become the pins of a chip

  /* what the commands of the little computer are called (the number is what comes out of "do") */
  const CMD = ['SET', 'ADD', 'TAKE', 'SHOW', 'JUMP', 'JUMP0', 'SAVE', 'REST'];
  const code = (cmd, num = 0, box = 0) => (cmd & 7) | (box ? 8 : 0) | (num & 255) << 8;   // one line of a program as one number

  /* ---------- Circuits: { parts: [{ id, t, x, y, s, n, f }], wires: [{ a, ap, b, bp }] }; a wire goes from pin ap of part a to pin bp of part b ---------- */
  const blank = () => ({ parts: [], wires: [], id: 1 });
  const cache = new WeakMap();   // what has been worked out about a circuit; call fresh(c) after changing it
  const info = c => { let k = cache.get(c); if (!k) { k = { by: new Map(c.parts.map(p => [p.id, p])), into: new Map(c.wires.map(w => [w.b * 64 + w.bp, w])) }; cache.set(c, k); } return k; };
  const fresh = c => { cache.delete(c); return c; };
  function chipPins(c) {
    const k = info(c); if (k.pins) return k.pins;
    const sort = (a, b) => a.y - b.y || a.x - b.x || a.id - b.id;
    return k.pins = { ins: c.parts.filter(p => isIn(p.t)).sort(sort), outs: c.parts.filter(p => isOut(p.t)).sort(sort) };
  }
  const shapes = {};
  function lay(w, h, ins, outs) {   // the pins sit two squares apart, in the middle of their side
    h = Math.max(h || 2, ins.length * 2, outs.length * 2); if (h % 2) h++;
    const put = l => { const o = (h - l.length * 2) / 2 + 1, up = o % 1 ? .5 : 0; return l.map((p, i) => ({ ...p, y: o - up + i * 2 })); };
    return { w, h, ins: put(ins), outs: put(outs) };
  }
  function shape(p, lib) {
    if (p.t === 'chip') {
      const d = lib && lib[p.s.k]; if (!d) return shapes.none = shapes.none || lay(6, 4, [], []);
      const k = info(d.c); if (k.shape && k.name === d.n) return k.shape;
      const q = chipPins(d.c), io = l => l.map((r, i) => ({ n: r.n || String.fromCharCode(65 + i % 26), b: r.t === 'num' || r.t === 'disp' ? 8 : 1 })); k.name = d.n;
      return k.shape = lay(Math.max(6, Math.min(12, Math.ceil(d.n.length * .62) + 4)), 4, io(q.ins), io(q.outs));
    }
    const d = P[p.t], n = p.s.n || 0, air = p.t === 'tin' || p.t === 'tout', key = p.t + n + (air ? 'b' + (p.s.b || 1) : ''); if (shapes[key]) return shapes[key];
    const ins = n > 2 ? Array.from({ length: n }, (_, i) => ({ n: 'ABCDEFGH'[i], b: 1 })) : d.ins, wide = l => air ? l.map(q => ({ n: q.n, b: p.s.b || 1 })) : l;
    return shapes[key] = lay(d.w, d.h, wide(ins), wide(d.outs));
  }
  const val = (p, k) => p.s[k] !== undefined ? p.s[k] : P[p.t].set[k][2];   // a setting, or what it is by itself

  /* ---------- The machine: everything flat in long lists, so thousands of gates run quickly ----------
     Time goes in small steps (ticks). A gate answers one tick later. Only parts whose inputs changed are worked out again. */
  const v = (m, n, k) => m.val[m.from[m.at[n] + k]];
  const rise = (m, n, bit, now) => { const b = 1 << bit, was = m.prev[n] & b; if (now) m.prev[n] |= b; else m.prev[n] &= ~b; return now && !was && !m.boot; };
  const keep = (m, n, x) => { m.mem[n] = x; m.put(n, 0, x); };
  const F = {
    wait: (m, n) => m.put(n, 0, v(m, n, 0), m.cfg[n]),
    pick1: (m, n) => m.put(n, 0, v(m, n, 2) ? v(m, n, 1) : v(m, n, 0)),
    dec2: (m, n) => { const k = v(m, n, 0) + 2 * v(m, n, 1); for (let i = 0; i < 4; i++) m.put(n, i, i === k ? 1 : 0); },
    half: (m, n) => { const s = v(m, n, 0) + v(m, n, 1); m.put(n, 0, s & 1); m.put(n, 1, s >> 1); },
    full: (m, n) => { const s = v(m, n, 0) + v(m, n, 1) + v(m, n, 2); m.put(n, 0, s & 1); m.put(n, 1, s >> 1); },
    dec: (m, n) => { const k = v(m, n, 0); for (let i = 0; i < 8; i++) m.put(n, i, i === k ? 1 : 0); },
    join: (m, n) => { let s = 0; for (let i = 0; i < 8; i++) s |= v(m, n, i) << i; m.put(n, 0, s); },
    split: (m, n) => { const s = v(m, n, 0); for (let i = 0; i < 8; i++) m.put(n, i, s >> i & 1); },
    add: (m, n) => { const s = v(m, n, 0) + v(m, n, 1) + v(m, n, 2); m.put(n, 0, s & 255); m.put(n, 1, s >> 8); },
    calc: (m, n) => m.put(n, 0, (v(m, n, 2) ? v(m, n, 0) - v(m, n, 1) : v(m, n, 0) + v(m, n, 1)) & 255),
    mul: (m, n) => m.put(n, 0, v(m, n, 0) * v(m, n, 1) & 255),
    cmp: (m, n) => { const a = v(m, n, 0), b = v(m, n, 1); m.put(n, 0, a < b ? 1 : 0); m.put(n, 1, a === b ? 1 : 0); m.put(n, 2, a > b ? 1 : 0); },
    zero: (m, n) => m.put(n, 0, v(m, n, 0) ? 0 : 1),
    pick: (m, n) => m.put(n, 0, v(m, n, 2) ? v(m, n, 1) : v(m, n, 0)),
    pick4: (m, n) => m.put(n, 0, v(m, n, v(m, n, 4) & 3)),
    nnot: (m, n) => m.put(n, 0, v(m, n, 0) ^ 255), band: (m, n) => m.put(n, 0, v(m, n, 0) & v(m, n, 1)),
    bor: (m, n) => m.put(n, 0, v(m, n, 0) | v(m, n, 1)), bxor: (m, n) => m.put(n, 0, v(m, n, 0) ^ v(m, n, 1)),
    dbl: (m, n) => m.put(n, 0, v(m, n, 0) << 1 & 255), hlf: (m, n) => m.put(n, 0, v(m, n, 0) >> 1),
    latch: (m, n) => keep(m, n, v(m, n, 1) ? 0 : v(m, n, 0) ? 1 : m.mem[n]),
    hold: (m, n) => keep(m, n, v(m, n, 1) ? v(m, n, 0) : m.mem[n]),
    dff: (m, n) => keep(m, n, rise(m, n, 0, v(m, n, 1)) ? v(m, n, 0) : m.mem[n]),
    flip: (m, n) => keep(m, n, rise(m, n, 0, v(m, n, 0)) ? m.mem[n] ^ 1 : m.mem[n]),
    reg: (m, n) => keep(m, n, rise(m, n, 0, v(m, n, 2)) && v(m, n, 1) ? v(m, n, 0) : m.mem[n]),
    cnt: (m, n) => { const u = rise(m, n, 0, v(m, n, 0)), d = rise(m, n, 1, v(m, n, 1)); keep(m, n, v(m, n, 2) ? 0 : m.mem[n] + (u ? 1 : 0) - (d ? 1 : 0) & 255); },
    pc: (m, n) => keep(m, n, rise(m, n, 0, v(m, n, 2)) ? (v(m, n, 1) ? v(m, n, 0) : m.mem[n] + 1 & 255) : m.mem[n]),
    ram: (m, n) => { const w = v(m, n, 0); if (rise(m, n, 0, v(m, n, 3)) && v(m, n, 2)) m.big[n][w] = v(m, n, 1); m.put(n, 0, m.big[n][w]); },
    rom: (m, n) => m.put(n, 0, m.big[n][v(m, n, 0)]),
    prog: (m, n) => { const c = m.big[n][v(m, n, 0)]; m.put(n, 0, c & 7); m.put(n, 1, c >> 8); m.put(n, 2, c >> 3 & 1); },
    rnd: (m, n) => keep(m, n, rise(m, n, 0, v(m, n, 0)) ? 1 + Math.floor(m.rand() * m.cfg[n]) : m.mem[n]),
    dots: (m, n) => { if (v(m, n, 4)) m.big[n].fill(0); if (rise(m, n, 0, v(m, n, 3))) m.big[n][(v(m, n, 1) & 15) * 16 + (v(m, n, 0) & 15)] = v(m, n, 2); },
    type: (m, n) => { if (v(m, n, 2)) { m.big[n].fill(0); m.mem[n] = 0; } if (rise(m, n, 0, v(m, n, 1))) { const b = m.big[n]; if (m.mem[n] >= 60) { b.copyWithin(0, 20); b.fill(0, 40); m.mem[n] = 40; } b[m.mem[n]++] = v(m, n, 0); } },
    clk: (m, n) => m.put(n, 0, m.mem[n]),
  };
  const WORK = TYPES.map(t => F[t] || null), SLOW = TYPES.map(t => P[t].wait), QUIET = new Set(['sw', 'btn', 'num', 'pad', 'on', 'con']);
  const listOf = (p, len) => { const l = Array.isArray(p.s.d) ? p.s.d : [], big = new Uint16Array(len); if (p.t === 'prog') big.fill(7); for (let i = 0; i < l.length && i < len; i++) big[i] = l[i]; return big; };

  class Machine {
    constructor(circ, lib, old) {   // old: the machine from before a change, so that memories keep what they know
      this.c = circ; this.lib = lib = lib || {}; this.rand = old ? old.rand : Math.random; this.t = old ? old.t : 0; this.busy = 0;
      let nets = 1; const nodes = [];
      const open = (c, key, up, upId, deep) => {
        const I = { c, key, up, upId, out: new Map(), kids: new Map(), node: new Map() };
        for (const p of c.parts) {
          if (p.t === 'chip') { const d = lib[p.s.k]; if (d && deep < 40) I.kids.set(p.id, open(d.c, key + p.id + '/', I, p.id, deep + 1)); continue; }
          if (p.t === 'tin' || p.t === 'tout' || p.t === 'text' || (up && isIn(p.t))) continue;
          const outs = P[p.t].outs.length; if (!outs && !F[p.t]) continue;
          I.out.set(p.id, nets); I.node.set(p.id, nodes.length); nodes.push({ p, I, o: nets }); nets += outs;
          if (nodes.length > BIG) throw new Error('big');
        }
        return I;
      };
      const R = this.root = open(circ, '', null, 0, 0), n = nodes.length; this.count = n;
      this.op = new Uint8Array(n); this.at = new Int32Array(n + 1); this.o = new Int32Array(n); this.prev = new Int32Array(n).fill(-1); this.mem = new Int32Array(n); this.cfg = new Int32Array(n); this.big = new Array(n).fill(null);
      this.val = new Int32Array(nets); this.plan = new Int32Array(nets); this.keys = new Array(n); const from = [], was = old && old.byKey();
      nodes.forEach((q, i) => {
        const p = q.p, t = p.t, ins = shape(p, lib).ins.length; this.op[i] = OP[t]; this.o[i] = q.o; this.at[i] = from.length; this.keys[i] = q.I.key + p.id + t;
        for (let k = 0; k < ins; k++) from.push(this.feed(q.I, p.id, k, 0));
        if (t === 'wait' || t === 'rnd') this.cfg[i] = val(p, 'k'); if (t === 'clk') this.cfg[i] = val(p, 'h');
        if (t === 'ram' || t === 'dots') this.big[i] = new Uint16Array(256); if (t === 'type') this.big[i] = new Uint16Array(60); if (t === 'rom' || t === 'prog') this.big[i] = listOf(p, 256);
        const j = was && was.get(this.keys[i]);
        if (j !== undefined && j !== null && was) { this.prev[i] = old.prev[j]; this.mem[i] = old.mem[j]; if (t === 'ram' || t === 'dots' || t === 'type') this.big[i] = old.big[j]; for (let k = 0; k < P[t].outs.length; k++) this.val[q.o + k] = old.val[old.o[j] + k]; }
        if (t === 'on') this.val[q.o] = 1; if (t === 'sw' || t === 'num' || t === 'con') this.val[q.o] = val(p, 'v');
      });
      this.at[n] = from.length; this.from = Int32Array.from(from); this.plan.set(this.val);
      const cnt = this.fan = new Int32Array(nets + 1); for (const f of from) cnt[f]++; let s = 0; for (let i = 0; i <= nets; i++) { const c = cnt[i]; cnt[i] = s; s += c; }
      const fill = cnt.slice(); this.to = new Int32Array(from.length); for (let i = 0; i < n; i++) for (let k = this.at[i]; k < this.at[i + 1]; k++) this.to[fill[this.from[k]]++] = i;
      this.now = []; this.ring = new Array(1024).fill(null); this.soon = 0; this.todo = new Int32Array(n); this.next = new Int32Array(n); this.len = 0; this.mark = new Uint8Array(n);
      for (let i = 0; i < n; i++) if (WORK[this.op[i]] || this.op[i] < 7) this.wake(i);
      this.clocks = []; nodes.forEach((q, i) => { if (q.p.t === 'clk') { this.clocks.push(i); if (this.prev[i] <= this.t || this.prev[i] > this.t + this.cfg[i]) this.prev[i] = this.t + this.cfg[i]; } });
      if (!old) this.start();
    }
    byKey() { const m = new Map(); this.keys.forEach((k, i) => m.set(k, i)); return m; }
    /* where does the current for this pin come from? (through the walls of chips and through the air) */
    feed(I, id, pin, deep) { const w = info(I.c).into.get(id * 64 + pin); return w && deep < 500 ? this.src(I, w.a, w.ap, deep + 1) : 0; }
    src(I, id, pin, deep = 0) {
      const p = info(I.c).by.get(id); if (!p) return 0;
      if (p.t === 'chip') { const K = I.kids.get(id), o = K && chipPins(K.c).outs[pin]; return o ? this.feed(K, o.id, 0, deep) : 0; }
      if (I.up && isIn(p.t)) return this.feed(I.up, I.upId, chipPins(I.c).ins.indexOf(p), deep);
      if (p.t === 'tout') { const q = I.c.parts.find(r => r.t === 'tin' && val(r, 'k') === val(p, 'k')); return q ? this.feed(I, q.id, 0, deep) : 0; }
      return I.out.has(id) ? I.out.get(id) + pin : 0;
    }
    wake(n) { if (!this.mark[n]) { this.mark[n] = 1; this.todo[this.len++] = n; } }
    put(n, k, x, wait) {
      const net = this.o[n] + k; if (this.plan[net] === x) return; this.plan[net] = x;
      const d = this.boot ? 1 : wait || SLOW[this.op[n]]; if (d < 2) { this.now.push(net, x); return; }
      const slot = this.t + d - 1 & 1023; (this.ring[slot] = this.ring[slot] || []).push(net, x); this.soon++;
    }
    change(net, x) { if (this.val[net] === x) return; this.val[net] = x; for (let i = this.fan[net], e = this.fan[net + 1]; i < e; i++) { const n = this.to[i]; if (!this.mark[n]) { this.mark[n] = 1; this.todo[this.len++] = n; } } }
    commit() { const q = this.now; for (let i = 0; i < q.length; i += 2) this.change(q[i], q[i + 1]); q.length = 0; }
    one(n) {   // work out one part
      const op = this.op[n]; if (op > 6) { WORK[op](this, n); return; }
      let on = 0; const a = this.at[n], e = this.at[n + 1]; for (let i = a; i < e; i++) if (this.val[this.from[i]]) on++;
      const all = on === e - a, x = op === 0 ? !on : op === 1 ? all : op === 2 ? on : op === 3 ? on & 1 : op === 4 ? !all : op === 5 ? !on : all || !on;
      const net = this.o[n], y = x ? 1 : 0; if (this.plan[net] !== y) { this.plan[net] = y; this.now.push(net, y); }
    }
    all(inOrder) {   // work out everything that is waiting; inOrder: one after the other, that calms two gates that only push each other
      const l = this.todo, len = this.len; this.todo = this.next; this.next = l; this.len = 0;
      for (let i = 0; i < len; i++) { this.mark[l[i]] = 0; this.one(l[i]); if (inOrder) this.commit(); }
      return len;
    }
    start() { this.boot = true; for (let k = 0; k < 80 && this.len; k++) this.all(true); this.boot = false; }
    tick() {
      this.t++;
      for (const n of this.clocks) if (this.prev[n] <= this.t) { this.prev[n] = this.t + this.cfg[n]; this.mem[n] ^= 1; this.wake(n); this.busy = 0; }
      const did = this.len ? this.all(this.busy > 400 && (this.busy & 7) === 0) : 0; this.commit();
      const slot = this.t & 1023, due = this.ring[slot]; if (due) { this.ring[slot] = null; this.soon -= due.length / 2; for (let i = 0; i < due.length; i += 2) this.change(due[i], due[i + 1]); }
      if (did) this.busy++; else if (!this.soon) this.busy = 0; return did;
    }
    get quiet() { return !this.len && !this.soon; }
    settle(limit = 3000) { for (let k = 0; !this.quiet; k++) { if (k > limit) return false; this.tick(); } return true; }
    poke(id, x, pin = 0) { const net = this.root.out.get(id); if (net === undefined) return; this.plan[net + pin] = x; this.busy = 0; this.change(net + pin, x); }
    out(id, pin = 0, I = this.root) { return this.val[this.src(I, id, pin)]; }
    in(id, pin = 0, I = this.root) { return this.val[this.feed(I, id, pin, 0)]; }
    node(id, I = this.root) { return I.node.get(id); }
  }

  /* ---------- Saving: small lists; everything that comes back in is checked ---------- */
  const save = c => ({ p: c.parts.map(p => { const l = [p.id, p.t, p.x, p.y], s = Object.keys(p.s).length ? p.s : 0; if (s || p.n || p.f) l.push(s); if (p.n || p.f) l.push(p.n || ''); if (p.f) l.push(1); return l; }), w: c.wires.map(w => [w.a, w.ap, w.b, w.bp]) });
  const int = (x, a, b, d) => Number.isInteger(x) && x >= a && x <= b ? x : d, clip = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').slice(0, n) : '';
  function settings(t, s) {
    const o = {}; if (!s || typeof s !== 'object') return o;
    for (const k in P[t].set) { const r = P[t].set[k], x = s[k]; if (x === undefined) continue;
      if (r === 'text') { if (x) o[k] = clip(x, 60); } else if (r === 'key') o[k] = /^[a-z0-9]{1,12}$/.test(x) ? x : ''; else if (r === 'list' || r === 'code') { if (Array.isArray(x)) o[k] = x.slice(0, 256).map(y => int(y, 0, r === 'code' ? 65535 : 255, 0)); }
      else { const y = int(x, r[0], r[1], r[2]); if (y !== r[2]) o[k] = y; } }
    if (t === 'tin' || t === 'tout') { if (o.b && o.b !== 8) delete o.b; } return o;
  }
  function load(raw, lib) {
    const c = blank(); if (!raw || !Array.isArray(raw.p)) return c; const seen = new Map(), used = new Set();
    for (const l of raw.p.slice(0, 6000)) { if (!Array.isArray(l) || !Object.prototype.hasOwnProperty.call(P, l[1])) continue; const id = int(l[0], 1, 1e6, 0); if (!id || seen.has(id)) continue;
      const p = { id, t: l[1], x: int(l[2], -4000, 4000, 0), y: int(l[3], -4000, 4000, 0), s: settings(l[1], l[4]), n: clip(l[5], 20) }; if (l[6]) p.f = 1; if (p.t === 'chip' && !(lib && Object.prototype.hasOwnProperty.call(lib, p.s.k))) continue; seen.set(id, p); c.parts.push(p); c.id = Math.max(c.id, id + 1); }
    for (const l of Array.isArray(raw.w) ? raw.w.slice(0, 20000) : []) { if (Array.isArray(l) && fits(c, seen, lib, l[0], l[1], l[2], l[3]) && !used.has(l[2] * 64 + l[3])) { used.add(l[2] * 64 + l[3]); c.wires.push({ a: l[0], ap: l[1], b: l[2], bp: l[3] }); } }
    return c;
  }
  const fits = (c, by, lib, a, ap, b, bp) => { const p = by.get(a), q = by.get(b), o = p && shape(p, lib).outs[ap], i = q && shape(q, lib).ins[bp]; return !!(o && i && o.b === i.b); };
  /* the chips that come with a link: { key: { n: name, k: color, b: circuit } }. Chips that contain themselves are thrown out. */
  function loadLib(raw) {
    const lib = {}, busy = new Set(), get = k => {
      if (Object.prototype.hasOwnProperty.call(lib, k)) return true; const d = raw[k]; if (!d || typeof d !== 'object' || busy.has(k) || busy.size > 30 || !/^[a-z0-9]{1,12}$/.test(k)) return false; busy.add(k);
      for (const l of d.b && Array.isArray(d.b.p) ? d.b.p : []) if (Array.isArray(l) && l[1] === 'chip' && l[4]) get(String(l[4].k));
      lib[k] = { n: clip(d.n, 20) || 'Chip', k: int(d.k, 0, 7, 0), c: load(d.b, lib) }; busy.delete(k); return true; };
    if (raw && typeof raw === 'object') for (const k of Object.keys(raw).slice(0, 200)) get(k); return lib;
  }
  const saveLib = (lib, keys) => { const o = {}, go = k => { if (o[k] || !lib[k]) return; o[k] = { n: lib[k].n, k: lib[k].k, b: save(lib[k].c) }; lib[k].c.parts.forEach(p => p.t === 'chip' && go(p.s.k)); }; (keys || Object.keys(lib)).forEach(go); return o; };
  const uses = (c, lib, key, deep = 0) => deep < 40 && c.parts.some(p => p.t === 'chip' && (p.s.k === key || (lib[p.s.k] && uses(lib[p.s.k].c, lib, key, deep + 1))));
  /* how many parts did you use? What was there from the start doesn't count, a chip counts as what is inside */
  const cost = (c, lib, inside) => c.parts.reduce((s, p) => s + (p.f || p.t === 'text' || p.t === 'tin' || p.t === 'tout' || p.t === 'probe' || (inside && (isIn(p.t) || isOut(p.t))) ? 0 : p.t === 'chip' ? (lib && lib[p.s.k] ? cost(lib[p.s.k].c, lib, true) : 0) : 1), 0);

  /* ---------- Circuits written as words: "q = nor(R, x); x = nor(S, q); Lamp:lamp[c=2](q)" ---------- */
  function make(src, base, lib) {
    const c = base || blank(), names = {}, late = [], T = src.match(/[A-Za-z_]\w*|\d+|\S/g) || []; let i = 0;
    c.parts.forEach(p => { if (p.n) names[p.n.replace(/ /g, '_')] = { id: p.id, pin: 0 }; });
    const pinOf = (id, name, side) => { const p = c.parts.find(q => q.id === id), l = shape(p, lib)[side], k = l.findIndex(q => q.n.replace(/ /g, '_') === name); if (k < 0) throw new Error(`no pin ${name} on ${p.t}`); return k; };
    const expr = () => {
      const w = T[i++]; if (w === '_') return null; if (/^\d/.test(w)) return { id: add('con', { v: +w }), pin: 0 };
      let type = w, n = ''; if (T[i] === ':') { n = w.replace(/_/g, ' '); type = T[i + 1]; i += 2; }
      const made = (n || T[i] === '(' || T[i] === '[' || (w === 'on' && !names.on)) && Object.prototype.hasOwnProperty.call(P, type); let r;
      if (made) {
        const s = {}; if (T[i] === '[') { i++; while (T[i] !== ']') { const k = T[i]; i += 2; const l = []; while (T[i] !== ',' && T[i] !== ']') l.push(T[i++]); s[k] = k === 'd' ? l.map(Number) : k === 't' ? l.join(' ') : k === 'k' && type === 'chip' ? l[0] : +l[0]; if (T[i] === ',') i++; } i++; }
        const id = add(type, s, n); if (T[i] === '(') { i++; let k = 0; while (T[i] !== ')') { const e = expr(); if (e) late.push([e, id, k]); k++; if (T[i] === ',') i++; } i++; }
        r = { id, pin: 0 }; if (n) names[n.replace(/ /g, '_')] = r;
      } else r = { name: w, pin: 0 };
      if (T[i] === '.') { r = { ...r, at: T[i + 1] }; i += 2; } return r;
    };
    const add = (t, s, n) => { const id = c.id++; c.parts.push({ id, t, x: 0, y: 0, s: settings(t, s), n: n || '' }); return id; };
    while (i < T.length) {
      if (T[i] === ';') { i++; continue; } const from = i, left = []; let k = i;   // is there something to the left of an = ?
      while (/^[\w.,]+$/.test(T[k] || '') && T[k] !== '=') k++;
      if (T[k] === '=') { while (T[i] !== '=') { const n = T[i++]; let pin = null; if (T[i] === '.') { pin = T[i + 1]; i += 2; } if (T[i] === ',') i++; left.push([n, pin]); } i++; } else i = from;
      const e = expr(); left.forEach(([n, pin], j) => { const p = names[n] && c.parts.find(q => q.id === names[n].id);
        if (p && (pin || !shape(p, lib).outs.length)) late.push([e, p.id, pin ? pinOf(p.id, pin, 'ins') : 0]); else names[n] = j ? { ...e, pin: j } : e; });
    }
    const find = (r, deep = 0) => { if (r.name) { const q = names[r.name]; if (!q || deep > 50) throw new Error('unknown name ' + r.name); const f = find(q, deep + 1); return r.at ? { id: f.id, pin: pinOf(f.id, r.at, 'outs') } : f; } return r.at ? { id: r.id, pin: pinOf(r.id, r.at, 'outs') } : r; };
    fresh(c); const by = info(c).by; for (const [e, id, k] of late) { const f = find(e); if (!fits(c, by, lib, f.id, f.pin, id, k)) throw new Error(`that wire doesn't fit: ${by.get(f.id).t} to ${by.get(id).t} pin ${k}`); c.wires.push({ a: f.id, ap: f.pin, b: id, bp: k }); }
    return fresh(c);
  }

  /* ---------- Tidy up: parts in columns, from what you press on the left to what lights up on the right ---------- */
  function tidy(c, lib, only) {
    const parts = c.parts.filter(p => p.t !== 'text' && (!only || only.has(p.id))), by = new Map(parts.map(p => [p.id, p])), S = p => shape(p, lib); if (!parts.length) return c;
    const wires = c.wires.filter(w => by.has(w.a) && by.has(w.b)), out = new Map(parts.map(p => [p.id, []])), into = new Map(parts.map(p => [p.id, []]));
    wires.forEach(w => { out.get(w.a).push(w); into.get(w.b).push(w); });
    const state = new Map(), rank = new Map(parts.map(p => [p.id, 0])), order = [], back = new Set();
    const walk = root => { const st = [[root, 0]]; state.set(root, 1); while (st.length) { const top = st[st.length - 1], l = out.get(top[0]); if (top[1] < l.length) { const w = l[top[1]++], s = state.get(w.b); if (s === 1) back.add(w); else if (!s) { state.set(w.b, 1); st.push([w.b, 0]); } } else { state.set(top[0], 2); order.push(top[0]); st.pop(); } } };
    [...parts].sort((a, b) => (into.get(a.id).length ? 1 : 0) - (into.get(b.id).length ? 1 : 0) || a.y - b.y || a.x - b.x || a.id - b.id).forEach(p => state.get(p.id) || walk(p.id));
    order.reverse().forEach(id => out.get(id).forEach(w => { if (!back.has(w)) rank.set(w.b, Math.max(rank.get(w.b), rank.get(id) + 1)); }));
    const last = Math.max(...rank.values());
    parts.forEach(p => { const o = out.get(p.id).filter(w => !back.has(w)); if (!S(p).outs.length) { if (p.f || rank.get(p.id)) rank.set(p.id, p.f ? last : rank.get(p.id)); } else if (!into.get(p.id).length && o.length && !p.f && !isIn(p.t)) rank.set(p.id, Math.max(0, Math.min(...o.map(w => rank.get(w.b))) - 1)); });
    const cols = Array.from({ length: last + 1 }, () => []); parts.forEach(p => cols[rank.get(p.id)].push(p)); const Y = new Map(), x0 = Math.min(...parts.map(p => p.x)), y0 = Math.min(...parts.map(p => p.y));
    cols[0].sort((a, b) => a.y - b.y || a.id - b.id);
    const place = (col, want) => { const l = col.map(p => [p, want(p)]).sort((a, b) => a[1] - b[1]); let y = -1e9, off = 0; const at = l.map(([p, w]) => { const q = Math.max(Math.round(w), y); y = q + S(p).h + 2; off += w - q; return q; }); off = Math.round(off / (l.length || 1)); l.forEach(([p], i) => Y.set(p.id, at[i] + off)); };
    const mean = l => l.reduce((a, b) => a + b, 0) / l.length; let y = 0; cols[0].forEach(p => { Y.set(p.id, y); y += S(p).h + 2; });
    const fromLeft = p => { const l = into.get(p.id).filter(w => Y.has(w.a) && rank.get(w.a) < rank.get(p.id)); return l.length ? mean(l.map(w => Y.get(w.a) + S(by.get(w.a)).outs[w.ap].y - S(p).ins[w.bp].y)) : Y.get(p.id) || 0; };
    const fromRight = p => { const l = out.get(p.id).filter(w => rank.get(w.b) > rank.get(p.id)); return l.length ? mean(l.map(w => Y.get(w.b) + S(by.get(w.b)).ins[w.bp].y - S(p).outs[w.ap].y)) : Y.get(p.id) || 0; };
    for (let i = 1; i <= last; i++) place(cols[i], fromLeft);
    for (let k = 0; k < 3; k++) { for (let i = last - 1; i >= 0; i--) place(cols[i], fromRight); for (let i = 1; i <= last; i++) place(cols[i], fromLeft); }
    let x = 0; const top = Math.min(...Y.values()), starts = [];
    cols.forEach((col, i) => { starts.push(x); const w = Math.max(...col.map(p => S(p).w), 2); col.forEach(p => { p.x = x0 + x; p.y = y0 + Y.get(p.id) - top; }); const turn = new Set(wires.filter(q => (rank.get(q.b) === i + 1 || back.has(q) && (rank.get(q.a) === i || rank.get(q.b) === i + 1)) && Y.get(q.a) + S(by.get(q.a)).outs[q.ap].y !== Y.get(q.b) + S(by.get(q.b)).ins[q.bp].y).map(q => q.a * 64 + q.ap)).size; x += w + 3 + Math.min(8, turn); });
    const bottom = Math.max(...parts.map(p => p.y + S(p).h)) - y0; if (x > bottom * 3.1 && cols.length > 7) { const half = starts.findIndex(q => q > x * .5), dx = starts[half]; if (half > 2) { const low = cols.slice(half).flat(), high = Math.max(...cols.slice(0, half).flat().map(p => p.y + S(p).h)), up = Math.min(...low.map(p => p.y)); low.forEach(p => { p.x -= dx; p.y += high - up + 7; }); } }
    return fresh(c);
  }

  /* ---------- Levels: the board they start with, and the check ---------- */
  const pinList = (s, d, thick) => s.split(' ').filter(Boolean).map(w => { const [n, t] = w.split('@'); return { n: n.replace('*', '').replace(/_/g, ' '), t: t || (n.endsWith('*') ? thick : d) }; });
  const levelIO = L => L.io || (L.io = { ins: pinList(L.in, 'sw', 'num'), outs: pinList(L.out, 'lamp', 'disp') });
  function levelBoard(L) {   // the fixed parts of a level: inputs left, outputs right
    const c = blank(), io = levelIO(L), col = (l, x) => { let y = 0; const made = l.map(q => { const p = { id: c.id++, t: q.t, x, y, s: {}, n: q.n, f: 1 }; y += shape(p).h + 2; c.parts.push(p); return p; }); return [made, y - 2]; };
    const [a, ha] = col(io.ins, 0), [b, hb] = col(io.outs, L.wide || 22), h = Math.max(ha, hb); if (L.prog || L.goal) c.parts.push({ id: c.id++, t: 'prog', x: 8, y: Math.round(h / 2) - 5, s: L.prog ? { d: L.prog[0].d.slice() } : {}, n: 'program', f: 1 });
    a.forEach(p => { p.y += Math.floor((h - ha) / 2); }); b.forEach(p => { p.y += Math.floor((h - hb) / 2); if (p.t === 'lamp' && L.color) p.s = settings('lamp', { c: L.color[b.indexOf(p)] }); if (p.t === 'disp' && L.signed) p.s = { m: 1 }; }); return c;
  }
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* all questions of a level: [{ i: inputs, w: what should come out (null: doesn't matter) }] */
  function questions(L) {
    const io = levelIO(L), n = io.ins.length, r = seeded(7), arr = x => Array.isArray(x) ? x : [x];
    if (L.run) { const f = L.run(), clocked = io.ins[n - 1].n === 'clock', list = typeof L.seq === 'function' ? L.seq(r) : L.seq.split(' ').map(s => [...s].map(Number)); const all = [];
      for (const i of list) { if (clocked && !L.raw) { all.push([...i, 0]); all.push([...i, 1]); } else all.push(i); }
      let was = 0; return all.map(i => { const c = clocked ? i[n - 1] : 0, up = c && !was; was = c; return { i, w: arr(f(i, up)).map(x => x === null ? null : +x) }; }); }
    let rows = L.rows; if (!rows) { rows = []; const thick = io.ins.map(q => q.t === 'num'), pickN = [0, 1, 2, 3, 5, 7, 8, 15, 16, 31, 64, 100, 127, 128, 200, 254, 255];
      if (!thick.includes(true)) for (let k = 0; k < 1 << n; k++) rows.push(io.ins.map((_, j) => k >> (L.low ? j : n - 1 - j) & 1));
      else for (let k = 0; k < (L.tries || 60); k++) rows.push(io.ins.map((q, j) => thick[j] ? (k > 11 && k < 17 && n > 1 ? pickN[k * 3 % 17] : n === 1 || k < 12 ? pickN[(k * (j ? 5 : 1) + j * 3) % 17] : Math.floor(r() * 256)) : k < 12 ? (k >> j) & 1 : r() < .5 ? 1 : 0)); }
    if (L.only) rows = rows.filter(q => L.only(...q)); return rows.map(i => ({ i, w: arr(L.f(...i)).map(x => x === null ? null : +x) }));
  }
  function check(L, c, lib) {
    const io = levelIO(L), ids = io.ins.map(q => c.parts.find(p => p.f && p.n === q.n && p.t === q.t)), outs = io.outs.map(q => c.parts.find(p => p.f && p.n === q.n && p.t === q.t)); if (ids.includes(undefined) || outs.includes(undefined)) return { ok: false, rows: [], broken: true };
    const read = m => outs.flatMap(p => shape(p, lib).ins.map((_, k) => m.in(p.id, k))), res = { ok: true, rows: [], loop: false, bad: -1 };
    const go = (m, list, more) => { for (const q of list) { q.i.forEach((x, k) => m.poke(ids[k].id, x)); const calm = m.settle(), got = read(m), ok = calm && got.every((g, k) => q.w[k] === null || q.w[k] === undefined || g === q.w[k]); res.rows.push({ i: q.i, w: q.w, got, ok, loop: !calm, ...more }); if (!ok) { if (res.ok) res.bad = res.rows.length - 1; res.ok = false; if (!calm) { res.loop = true; return; } } } };
    if (L.goal) return runCode(L, c, lib, ids, outs, res);
    if (L.prog) { L.prog.forEach((g, k) => { if (!res.ok) return; const p = c.parts.find(q => q.t === 'prog' && q.f); if (!p) { res.ok = false; res.broken = true; return; } const keepD = p.s.d; p.s.d = g.d; const m = new Machine(c, lib); p.s.d = keepD; go(m, codeRows(g, io.outs.map(q => q.n)), { prog: k }); }); return res; }
    const list = questions(L); go(new Machine(c, lib), list, {});
    if (res.ok && !L.run) { const n = res.rows.length; go(new Machine(c, lib), list.slice().reverse(), {}); if (res.ok) res.rows.length = n; }   // backwards too: the answer mustn't depend on what came before
    return res;
  }
  /* how the little computer should behave: one state per clock */
  function computer(d, boxes) {
    const s = { a: 0, get A() { return s.a; }, get do() { return (d[s.line] === undefined ? 7 : d[s.line]) & 7; }, get number() { return (d[s.line] || 0) >> 8; }, line: 0, screen: 0, box: new Uint8Array(256), shown: [] }; if (boxes) for (const k in boxes) s.box[k] = boxes[k];
    s.step = () => { const c = d[s.line] === undefined ? 7 : d[s.line], op = c & 7, n = c >> 8, x = c & 8 ? s.box[n] : n; let to = s.line + 1 & 255;
      if (op === 0) s.a = x; else if (op === 1) s.a = s.a + x & 255; else if (op === 2) s.a = s.a - x & 255; else if (op === 3) { s.screen = s.a; s.shown.push(s.a); } else if (op === 4) to = x; else if (op === 5) { if (!s.a) to = x; } else if (op === 6) s.box[n] = s.a; s.line = to; };
    return s;
  }
  function codeRows(g, shows) { const s = computer(g.d), rows = [], now = () => shows.map(k => s[k]); for (let i = 0; i < g.n; i++) { rows.push({ i: [0], w: now() }); s.step(); rows.push({ i: [1], w: now() }); } rows.push({ i: [0], w: now() }); return rows; }
  /* a level where you write the program: your own machine runs it, only what the screen shows counts */
  function runCode(L, c, lib, ids, outs, res) {
    const p = c.parts.find(q => q.t === 'prog' && q.f), scr = outs.find(q => q.n === 'screen'), ln = outs.find(q => q.n === 'line'), box = c.parts.filter(q => q.t === 'ram'); if (!p || !scr || !ln) return { ...res, ok: false, broken: true }; const len = (p.s.d || []).length;
    for (const g of L.goal) {
      const m = new Machine(c, lib), want = g.w.filter((x, k) => k ? x !== g.w[k - 1] : x !== 0), got = []; let was = 0; box.forEach(b => { const n = m.node(b.id); for (const k in g.box || {}) m.big[n][k] = g.box[k]; m.wake(n); }); m.settle();
      for (let k = 0; k < 3000 && got.length < want.length + (g.stop ? 1 : 0); k++) { m.poke(ids[0].id, 1); if (!m.settle()) { res.loop = true; break; } m.poke(ids[0].id, 0); m.settle(); const x = m.in(scr.id); if (x !== was) { got.push(x); was = x; } if (m.in(ln.id) >= len) break; }
      const ok = got.length === want.length && got.every((x, k) => x === want[k]); res.rows.push({ i: [], box: g.box || {}, w: want, got, ok, code: true }); if (!ok) { if (res.ok) res.bad = res.rows.length - 1; res.ok = false; }
    } return res;
  }
  /* programs as words: "SET 5", "ADD box 1", "SHOW", one on each line */
  const readCode = t => t.split(/[|\n]/).map(l => { const q = l.trim().toUpperCase().match(/^([A-Z]+0?)\s*(BOX)?\s*(\d+)?$/), k = q ? CMD.indexOf(q[1]) : -1; return k < 0 ? 7 : code(k, Math.min(255, +(q[3] || 0)), q[2] && k !== 6 && k !== 3 && k !== 7); });
  const codeText = c => CMD[c & 7] + ((c & 7) === 3 || (c & 7) === 7 ? '' : (c & 8 ? ' box ' : ' ') + (c >> 8));
  /* the truth table of any circuit: all switches and buttons, everything that shows something */
  function table(c, lib) {
    const ins = chipPins(c).ins.filter(p => p.t !== 'num'), outs = c.parts.filter(p => !P[p.t].outs.length && ['Show'].includes(P[p.t].group) && !['dots', 'type'].includes(p.t)).sort((a, b) => a.y - b.y), heads = outs.flatMap(p => shape(p, lib).ins.map((q, k) => ({ p, k, n: (p.n || P[p.t].name) + (shape(p, lib).ins.length > 1 ? ' ' + q.n : ''), b: q.b })));
    if (!ins.length || !heads.length || ins.length > 8) return { ins, heads, rows: null }; const m = new Machine(c, lib), rows = []; let loop = false, memory = false; const ask = k => { ins.forEach((p, j) => m.poke(p.id, k >> (ins.length - 1 - j) & 1)); if (!m.settle(1200)) loop = true; return heads.map(h => m.in(h.p.id, h.k)); };
    for (let k = 0; k < 1 << ins.length; k++) rows.push({ i: ins.map((_, j) => k >> (ins.length - 1 - j) & 1), o: ask(k) }); for (let k = rows.length - 1; k >= 0; k--) if (ask(k).join() !== rows[k].o.join()) memory = true;
    return { ins, heads, rows, loop, memory };
  }
  return { P, TYPES, CMD, code, blank, fresh, info, shape, val, Machine, save, load, loadLib, saveLib, settings, uses, cost, make, tidy, levelIO, levelBoard, questions, check, computer, readCode, codeText, table, chipPins, isIn, isOut, fits, clip, seeded, BIG };
})();
if (typeof module !== 'undefined') module.exports = Sim;
