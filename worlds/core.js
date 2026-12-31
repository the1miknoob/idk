'use strict';
/* Jar of Worlds, the shared part: the list of worlds, luck that can be repeated, and small helpers.
   Runs in the page and in Node (for the tests). Every world is one object in a w-….js file:
   ctl    what you can change: {k, n, v, min, max, st, lo, hi} a slider · {k, n, v, of: {a: 'Name'}} a choice · {k, n, v: true} a switch · {k, n, v, own, ok} an editor of its own; re: 1 = starts the world again
   sets   ready-made rules [['Name', {k: v}]] · tools  what your finger does [['key', icon, 'Name']] · rate  steps in a second
   make(s, o) builds it · step(s, o) one small step · draw(g, s, o, k) · touch(s, o, hand) · say(s, o) in words · measure(s, o) for the chart
   tries  "Try this": {q, a: [answers], ok, set, go, sec, t} · why, real, honest: a few plain sentences */
const Worlds = (() => {
  // ✏️ EDIT: [id, name, icon, file, kind, lid color, one line, words for the search]. The order here is the order on the page.
  const LIST = [
    ['dots', 'Dots with feelings', '❤', 'swarm', 'Life', '#ff4d6a', 'Colors that like or hate each other. You make the rules.', 'particle life attraction color rules chase'],
    ['smoke', 'Stir the smoke', '💨', 'water', 'Nature', '#9a6bff', 'Colored smoke that swirls around your finger.', 'fluid liquid air wind tunnel swirl ink paint'],
    ['birds', 'Flock and hawk', '🐦', 'swarm', 'Life', '#39a5f3', 'Three small rules make a flock. No bird is the boss.', 'boids starlings fish school swarm'],
    ['fractal', 'Endless zoom', '🌀', 'mind', 'Patterns', '#ffb01f', 'Dive in for as long as you like. It never ends.', 'fractal mandelbrot julia infinite deep math'],
    ['planets', 'Throw a planet', '🪐', 'motion', 'Motion', '#3d7bff', 'Fling planets around a sun, or around three.', 'gravity orbit moon sun solar system space kepler'],
    ['cells', 'Cells that live and die', '▦', 'grid', 'Patterns', '#22b573', 'The game of life: draw a few cells and see what grows.', 'conway game of life glider gun automaton'],
    ['ants', 'Ant trails', '🐜', 'life', 'Life', '#c9752d', 'Lay out food. The ants find the way by smell.', 'colony pheromone scent path'],
    ['cloth', 'Cloth to tear', '🏁', 'mind', 'Motion', '#e5484d', 'Pull it, let the wind in, cut it.', 'fabric flag curtain rope tear physics'],
    ['galaxies', 'When galaxies meet', '✨', 'motion', 'Motion', '#5b5bd6', 'Two star islands swing past and pull out long tails.', 'space stars collision milky way'],
    ['waves', 'Water waves', '🌊', 'water', 'Nature', '#16a7c9', 'Drop, reflect, and squeeze waves through two gaps.', 'ripple tank interference two slits double slit light sound'],
    ['skins', 'Animal skins', '🐆', 'water', 'Patterns', '#f0a020', 'Two liquids that mix make spots, stripes and mazes.', 'turing pattern reaction diffusion leopard zebra coral'],
    ['pendulums', 'Almost the same', '🦋', 'motion', 'Motion', '#ff7ac8', 'Two swings start nearly alike. Not for long.', 'double pendulum chaos butterfly effect'],
    ['foxes', 'Foxes and rabbits', '🦊', 'life', 'Life', '#ff8a2a', 'More rabbits, more foxes, fewer rabbits, fewer foxes…', 'predator prey population ecosystem lotka volterra'],
    ['slime', 'Clever slime', '🧬', 'swarm', 'Life', '#d9b400', 'A slime without a brain builds good roads.', 'physarum slime mold network shortest path'],
    ['traffic', 'Jam out of nothing', '🚗', 'life', 'People', '#64748b', 'No accident, no red light, and still a traffic jam.', 'cars road traffic jam driving'],
    ['frost', 'Frost and lightning', '⚡', 'water', 'Nature', '#4cc3ff', 'One rule grows both. Turn one knob.', 'crystal lightning electricity dla branching'],
    ['gas', 'Bouncing gas', '🌡', 'motion', 'Motion', '#ff5d3d', 'Heat is just tiny balls in a hurry.', 'heat temperature pressure atoms molecules thermodynamics'],
    ['plants', 'Plants from letters', '🌿', 'life', 'Patterns', '#3fa34d', 'A few letters, written again and again, grow a tree.', 'l-system lindenmayer tree fern grammar'],
    ['rivers', 'Rivers in the sand', '⛰', 'water', 'Nature', '#b8854a', 'Rain falls, digs valleys and builds deltas.', 'erosion landscape mountain water valley'],
    ['sick', 'A cold goes around', '😷', 'life', 'People', '#2fb39a', 'How a cold spreads, and what slows it down.', 'epidemic illness virus sir vaccine spread'],
    ['maze', 'Maze race', '🧭', 'mind', 'Patterns', '#7a5cff', 'Three finders, one maze. Who gets out first?', 'labyrinth path search solver'],
    ['sort', 'Sorting race', '📊', 'mind', 'Patterns', '#e0568f', 'Different ways to put things in order. You can hear them.', 'algorithm bubble quick merge sort computer'],
    ['share', 'Share or cheat', '🤝', 'grid', 'People', '#17a37a', 'Neighbors meet again and again. Who does best?', 'game theory prisoner dilemma tit for tat cooperation'],
    ['glow', 'Fireflies', '💡', 'swarm', 'Life', '#c8d400', 'Everyone blinks alone. Then all together.', 'sync synchronization blink night'],
    ['string', 'A string that sings', '🎵', 'mind', 'Motion', '#d1495b', 'Pluck it, shorten it, and see the sound.', 'guitar sound vibration overtone harmonic music'],
    ['snow', 'Grow a snowflake', '❄', 'water', 'Nature', '#7cc7ff', 'Six arms, and never the same twice.', 'crystal ice winter hexagon'],
    ['fire', 'Forest fire', '🔥', 'grid', 'Nature', '#f2542d', 'A few more trees, and suddenly everything burns.', 'percolation tipping point trees'],
    ['magnets', 'Magnet lines', '🧲', 'motion', 'Motion', '#e03131', 'Make the hidden lines around magnets visible.', 'magnetic field compass poles'],
    ['sand', 'Sand pile', '⏳', 'grid', 'Patterns', '#d6a43c', 'One grain more: nothing happens, or everything slides.', 'avalanche self organized criticality mandala'],
    ['town', 'The town that sorts itself', '🏘', 'grid', 'People', '#4c6ef5', 'Nobody wants to live apart, and it happens anyway.', 'schelling segregation neighbors'],
    ['shells', 'Shell patterns', '🐚', 'grid', 'Patterns', '#a0603a', 'Eight switches draw a sea shell.', 'elementary automaton rule 30 110 own rules'],
  ].map(([id, name, ic, file, kind, color, line, words]) => ({ id, name, ic, file, kind, color, line, words }));
  const KINDS = ['Life', 'Nature', 'Motion', 'Patterns', 'People'];
  const all = {}, meta = id => LIST.find(m => m.id === id);
  // Luck from a number: the same number always gives the same luck, so a link shows everybody the same world.
  function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // Only rules that make sense get into a world, whatever a link or an old save says.
  function good(c, v) {
    if (c.own) { const w = c.ok(v); return w == null ? c.v : w; }
    if (c.of) return typeof v === 'string' && has(c.of, v) ? v : c.v;
    if (typeof c.v === 'boolean') return typeof v === 'boolean' ? v : c.v;
    return typeof v === 'number' && isFinite(v) ? Math.min(c.max, Math.max(c.min, v)) : c.v;
  }
  function clean(d, opt) { const o = {}; opt = opt && typeof opt === 'object' ? opt : {}; for (const c of d.ctl) { const v = good(c, has(opt, c.k) ? opt[c.k] : undefined); o[c.k] = Array.isArray(v) ? v.slice() : v; } return o; }
  // A world that runs: d its description, o its rules, s everything that moves. w and h: its size (about one unit is one pixel on a phone).
  function make(id, opt, seed, w, h, { q = 1, data, calm } = {}) {
    const d = all[id], o = clean(d, opt), s = { w, h, q, a: w * h / 4e5 * q, t: 0, seed, R: rng(seed), calm: !!calm, snd: [] };
    d.make(s, o); if (data && d.unpack) try { d.unpack(s, o, data); } catch (e) { s.R = rng(seed); d.make(s, o); }
    return { d, o, s };
  }
  function step(p) { p.s.t++; p.d.step(p.s, p.o); if (p.s.snd.length > 8) p.s.snd.length = 8; }

  // ---------- Drawing helpers (only used in the page) ----------
  const C = { night: '#0d1330', night2: '#1a2352', blue: '#3d7bff', sky: '#39c5f3', mint: '#2fd39a', gold: '#ffcb3d', orange: '#ff9142', red: '#ff4d6a', pink: '#ff7ac8', violet: '#9a6bff', white: '#f4f7ff', ink: '#20294a' };
  const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], abgr = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
  function ramp(list, n = 256) { const c = list.map(rgb), out = new Uint32Array(n); for (let i = 0; i < n; i++) { const f = i / (n - 1) * (c.length - 1), a = Math.min(c.length - 2, f | 0), t = f - a, m = j => c[a][j] + (c[a + 1][j] - c[a][j]) * t; out[i] = abgr(m(0), m(1), m(2)); } return out; }
  // a small picture made of single points (for grids); p.px takes the colors from ramp()
  function pic(s, key, w, h) { let p = s['_' + key]; if (!p || p.w !== w || p.h !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); p = s['_' + key] = { w, h, c, x, d, px: new Uint32Array(d.data.buffer) }; } return p; }
  function show(g, p, x, y, w, h, smooth) { p.x.putImageData(p.d, 0, 0); g.imageSmoothingEnabled = !!smooth; g.drawImage(p.c, x, y, w, h); g.imageSmoothingEnabled = true; }
  function gaps(g, gw, gh, c, color, size = 1) { g.fillStyle = color; for (let x = 0; x <= gw; x++) g.fillRect(x * c - size / 2, 0, size, gh * c); for (let y = 0; y <= gh; y++) g.fillRect(0, y * c - size / 2, gw * c, size); }
  // a picture that never changes (a background): drawn once, then copied
  function still(g, s, key, k, w, h, f, x = 0, y = 0) { let p = s['_' + key]; if (!p || p.k !== k) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k)); const q = c.getContext('2d'); q.scale(k, k); f(q); p = s['_' + key] = { c, k }; } g.drawImage(p.c, x, y, p.c.width / k, p.c.height / k); }
  const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s.w, s.h); };
  const rr = (g, x, y, w, h, r) => { if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
  function block(g, x, y, w, h, r, c, c2) { g.fillStyle = c2; g.beginPath(); rr(g, x, y + h * .14, w, h, r); g.fill(); g.fillStyle = c; g.beginPath(); rr(g, x, y, w, h, r); g.fill(); }
  return { LIST, KINDS, all, meta, rng, clean, good, make, step, C, rgb, abgr, ramp, pic, show, gaps, still, fill, rr, block, add(d) { all[d.id] = d; } };
})();
if (typeof module !== 'undefined') module.exports = Worlds;
