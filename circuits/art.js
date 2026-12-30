'use strict';
/* art.js: how every part looks. Everything is drawn by hand on the canvas, in blocks with a darker lower edge. */
const Art = (() => {
  const G = 16;   // one square of the board in pixels (when the zoom is 1)
  /* ✏️ EDIT: the colors of the board, the wires and the parts */
  const light = { bg: '#e6ecf8', dot: '#c3cee6', text: '#1b2440', soft: '#56607d', off: '#8793b1', on: '#f59a00', flow: '#fff3b8', num: '#6a4df0', numFlow: '#e3dcff', pin: '#ffffff', house: '#ffffff', houseEdge: '#b9c4dd', line: '#c9d3e8', halo: 'rgba(230,236,248,.86)', pick: '#1557ff', bad: '#cf1f3c' };
  const dark = { bg: '#0e1428', dot: '#26304f', text: '#eef1fa', soft: '#a3adc6', off: '#5c698f', on: '#ffb81f', flow: '#fff6cf', num: '#9a84ff', numFlow: '#f0ecff', pin: '#0e1428', house: '#26304e', houseEdge: '#141b33', line: '#3a4770', halo: 'rgba(14,20,40,.82)', pick: '#7ea6ff', bad: '#ff7584' };
  const FACE = { not: ['#d1343f', '#8d1b26'], and: ['#2461ea', '#153f9f'], or: ['#0f8455', '#075636'], xor: ['#7c4be0', '#4f2a9e'], nand: ['#1d4fb0', '#112f6d'], nor: ['#0a7768', '#054b41'], same: ['#b5318b', '#771c5a'], wait: ['#56618a', '#363f5f'], Choose: ['#0b7a8a', '#064e59'], Numbers: ['#5650dd', '#35309a'], Memory: ['#b0530a', '#743403'], Extras: ['#56618a', '#363f5f'], Press: ['#56618a', '#363f5f'], Show: ['#56618a', '#363f5f'] };
  const CHIP = [['#2b3557', '#151b30'], ['#2461ea', '#153f9f'], ['#0f8455', '#075636'], ['#d1343f', '#8d1b26'], ['#7c4be0', '#4f2a9e'], ['#b0530a', '#743403'], ['#b5318b', '#771c5a'], ['#0b7a8a', '#064e59']];
  const LAMP = ['#ffc21a', '#ff4d5a', '#2fd67f', '#4d9bff', '#c07bff', '#ffffff'];
  const SIGN = { add: '+', calc: '±', mul: '×', zero: '0?', nnot: 'NOT', band: 'AND', bor: 'OR', bxor: 'XOR', dbl: '×2', hlf: '÷2', half: '+', full: '+', pick: '', pick1: '', wait: '' };
  const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], noteName = k => NOTES[k % 12] + (3 + Math.floor(k / 12)), noteFreq = k => 130.81 * Math.pow(2, k / 12);
  let x, T = light;
  const box = (a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); } };
  const fill = c => { x.fillStyle = c; x.fill(); }, line = (c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(); };
  const disc = (a, b, r, c) => { x.beginPath(); x.arc(a, b, r, 0, 7); fill(c); };
  const word = (s, a, b, size, c, align = 'center', weight = 600) => { x.font = `${weight} ${size}px Rubik, sans-serif`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, a, b); };
  /* a word that gets smaller until it fits */
  const wordIn = (s, a, b, size, c, room) => { x.font = `600 ${size}px Rubik, sans-serif`; const w = x.measureText(s).width; word(s, a, b, w > room ? Math.max(6, size * room / w) : size, c); };
  const house = (W, H, c = T.house, e = T.houseEdge) => { box(3, 6, W - 6, H - 4, 11); fill(e); box(3, 2, W - 6, H - 5, 11); fill(c); };
  /* digits out of seven bars */
  const BARS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f], bar = (a, b, w, h, k, t) => { x.beginPath(); const m = h / 2, q = [[a, b, a + w, b], [a + w, b, a + w, b + m], [a + w, b + m, a + w, b + h], [a, b + h, a + w, b + h], [a, b + m, a, b + h], [a, b, a, b + m], [a, b + m, a + w, b + m]][k], g = t * .62, v = q[0] === q[2]; x.moveTo(q[0] + (v ? 0 : g), q[1] + (v ? g : 0)); x.lineTo(q[2] - (v ? 0 : g), q[3] - (v ? g : 0)); };
  function digits(s, right, y, h, c, dim) { const w = h * .5, t = h * .13; x.lineCap = 'round'; for (let i = s.length - 1, a = right - w; i >= 0; i--, a -= w + h * .3) { const b = s[i] === '-' ? 0x40 : s[i] === ' ' ? 0 : BARS[+s[i]]; for (let k = 0; k < 7; k++) { const on = b >> k & 1; if (!on && !dim) continue; bar(a, y, w, h, k, t); line(on ? c : dim, t); } } x.lineCap = 'butt'; }
  const screen = (a, b, w, h, r = 7) => { box(a, b, w, h, r); fill('#10162b'); };
  function glow(a, b, r, c, k) { if (k < .03) return; const g = x.createRadialGradient(a, b, r * .3, a, b, r); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.globalAlpha = .75 * k; x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.globalAlpha = 1; }
  function bulb(a, b, r, c, k) {   // k: how bright (0 to 1)
    glow(a, b, r * 2.4, c, k); disc(a, b + 3, r, T === dark ? '#0a0f20' : '#94a0bd'); disc(a, b, r, T === dark ? '#3a4568' : '#c7d0e4'); x.globalAlpha = .22 + .78 * k; disc(a, b, r - 3, c); x.globalAlpha = 1;
    x.globalAlpha = .3 + .45 * k; x.beginPath(); x.ellipse(a - r * .32, b - r * .38, r * .28, r * .18, -.7, 0, 7); fill('#fff'); x.globalAlpha = 1;
  }
  function gate(p, W, H) {
    const t = p.t, [c, e] = FACE[t], round = t === 'nand' || t === 'nor' || t === 'same' || t === 'not', R = W - (round ? 15 : 6), L = t === 'xor' || t === 'same' ? 13 : 6, top = 2, low = H - 3;
    const shapeOf = d => {
      x.beginPath();
      if (t === 'not') { x.moveTo(L + 5, top + d); x.lineTo(R - 15, top + d); x.lineTo(R, H / 2 - .5 + d); x.lineTo(R - 15, low + d); x.lineTo(L + 5, low + d); x.arcTo(L, low + d, L, H / 2, 5); x.arcTo(L, top + d, L + 6, top + d, 5); }
      else if (t === 'and' || t === 'nand') { const rx = Math.min((low - top) / 2, (R - L) * .55); x.moveTo(L + 6, top + d); x.lineTo(R - rx, top + d); x.ellipse(R - rx, (top + low) / 2 + d, rx, (low - top) / 2, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(L + 6, low + d); x.arcTo(L, low + d, L, H / 2, 6); x.arcTo(L, top + d, L + 6, top + d, 6); }
      else { x.moveTo(L, top + d); x.quadraticCurveTo(L + (R - L) * .72, top + d, R, H / 2 - .5 + d); x.quadraticCurveTo(L + (R - L) * .72, low + d, L, low + d); x.quadraticCurveTo(L + 13, H / 2 + d, L, top + d); }
      x.closePath(); };
    x.lineJoin = 'round'; shapeOf(4); fill(e); line(e, 2); shapeOf(0); fill(c); line(c, 2);
    if (L > 6) { x.beginPath(); x.moveTo(5, top); x.quadraticCurveTo(18, H / 2, 5, low); line(c, 3.5); }
    if (round) { disc(R + 6, H / 2 + 2.5, 5, e); disc(R + 6, H / 2, 5, c); }
    const s = Sim.P[t].name; word(s, t === 'not' ? L + 19 : (L + R) / 2 + (t === 'and' || t === 'nand' ? -3 : 3), H / 2 + .5, t === 'not' ? 11.5 : s.length > 3 ? 13 : 15, '#fff', 'center', 700);
  }
  const key = (a, b, w, h, down, c, e) => { box(a, b + 3, w, h, 6); fill(e); box(a, b + (down ? 2.5 : 0), w, h, 6); fill(c); };
  const arrow = (a, b, d, r, c) => { x.save(); x.translate(a, b); x.rotate(d * Math.PI / 2); x.beginPath(); x.moveTo(0, -r); x.lineTo(r, r * .7); x.lineTo(-r, r * .7); x.closePath(); fill(c); x.restore(); };

  /* what is special for each part: (W, H: size in pixels, s: { in: [], out: [], k: 0 to 1 how much it is on (soft), t: time, mem, big, set(name) }) */
  const D = {
    sw(W, H, s) { house(W, H); const k = s.k; box(12, 22, 40, 23, 11.5); fill(k > .5 ? T.on : T.line); disc(23.5 + 17 * k, 35, 10, T === dark ? '#0a0f20' : '#a3afcb'); disc(23.5 + 17 * k, 33, 10, '#fff'); if (k > .5) glow(32, 33, 34, '#ffc21a', (k - .5) * .7); },
    btn(W, H, s) { house(W, H); disc(32, 35, 20, '#8d1b26'); disc(32, 30 + 4 * s.k, 20, s.k > .5 ? '#ff6d77' : '#dd3b47'); x.globalAlpha = .35; x.beginPath(); x.ellipse(26, 22 + 4 * s.k, 7, 4, -.6, 0, 7); fill('#fff'); x.globalAlpha = 1; },
    num(W, H, s) { house(W, H); key(9, 16, 24, 32, 0, T === dark ? '#3b4870' : '#eef2fb', T === dark ? '#1a2340' : '#b9c4dd'); key(W - 33, 16, 24, 32, 0, T === dark ? '#3b4870' : '#eef2fb', T === dark ? '#1a2340' : '#b9c4dd'); word('−', 21, 32, 20, T.text); word('+', W - 21, 32, 20, T.text); screen(38, 14, W - 76, 36, 6); wordIn('' + s.out[0], W / 2, 32.5, 17, '#ffd467', W - 82); },
    pad(W, H, s) { house(W, H); [[0, 48, 28], [1, 48, 92], [2, 18, 60], [3, 78, 60]].forEach(([i, a, b]) => { key(a - 14, b - 14, 28, 27, s.out[i], s.out[i] ? T.on : T === dark ? '#3b4870' : '#eef2fb', T === dark ? '#1a2340' : '#b9c4dd'); arrow(a, b + (s.out[i] ? 2 : 0), [0, 2, 3, 1][i], 7, s.out[i] ? '#10162b' : T.text); }); },
    clk(W, H, s) { house(W, H); disc(30, 31, 19, s.out[0] ? T.on : T.line); disc(30, 31, 15, T === dark ? '#10162b' : '#fff'); const a = s.turn * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.moveTo(30, 31); x.lineTo(30 + 11 * Math.cos(a), 31 + 11 * Math.sin(a)); x.lineCap = 'round'; line(T.text, 3); x.lineCap = 'butt'; disc(30, 31, 2.5, T.text); },
    on(W, H) { box(3, 5, W - 8, H - 5, 8); fill('#a86a00'); box(3, 2, W - 8, H - 6, 8); fill('#ffc21a'); word('ON', W / 2 - 1, H / 2 - .5, 13, '#10162b', 'center', 700); },
    con(W, H, s) { box(3, 5, W - 8, H - 5, 8); fill('#35309a'); box(3, 2, W - 8, H - 6, 8); fill('#5650dd'); word('' + s.out[0], W / 2 - 1, H / 2, 15, '#fff', 'center', 700); },
    rnd(W, H, s) { house(W, H); x.save(); x.translate(40, 31); x.rotate(-.12 + .5 * s.k); box(-17, -17, 34, 34, 8); fill('#d1343f'); wordIn(s.mem ? '' + s.mem : '?', 0, 1, 18, '#fff', 28); x.restore(); },
    lamp(W, H, s) { box(20, 44, 24, 13, 4); fill(T === dark ? '#56618a' : '#7a86a6'); bulb(32, 27, 21, LAMP[s.set('c')], s.k); },
    disp(W, H, s) { house(W, H); screen(9, 9, W - 18, H - 22); let n = s.in[0]; if (s.set('m') && n > 127) n -= 256; digits('' + n, W - 19, 17, 28, '#ffd467', '#232c4b'); },
    seg(W, H, s) { house(W, H, '#10162b', '#05080f'); for (let k = 0; k < 7; k++) { bar(44, 34, 58, 150, k, 15); x.lineCap = 'round'; if (s.in[k]) { x.globalAlpha = .3; line('#ff5964', 22); x.globalAlpha = 1; } bar(44, 34, 58, 150, k, 15); line(s.in[k] ? '#ff5964' : '#262f4f', 13); x.lineCap = 'butt'; } },
    dice(W, H, s) { house(W, H); const a = W / 2 + 26, b = H / 2 - 1, d = 28; const q = [[0, 0, 0], [1, 1, -1], [1, -1, 1], [2, -1, -1], [2, 1, 1], [3, -1, 0], [3, 1, 0]]; box(a - 44, b - 42, 88, 92, 16); fill(T === dark ? '#11182e' : '#c3cde2'); box(a - 44, b - 46, 88, 90, 16); fill('#f7f9ff'); q.forEach(([k, i, j]) => { if (s.in[k]) glow(a + i * d, b + j * d - 1, 17, '#ff4d5a', .8); disc(a + i * d, b + j * d - 1, 8.5, s.in[k] ? '#d1343f' : '#dbe1ee'); }); },
    tl(W, H, s) { house(W, H, '#1c2440', '#0a0f20'); ['#ff4d5a', '#ffc21a', '#2fd67f'].forEach((c, i) => bulb(33, 30 + i * 49, 19, c, s.in[i] ? 1 : 0)); },
    beep(W, H, s) { house(W, H); disc(32, 31, 20, T === dark ? '#10162b' : '#3a4463'); disc(32, 31, 13 + 2 * s.k * Math.sin(s.t * 40), '#7a86a6'); disc(32, 31, 6, T === dark ? '#10162b' : '#3a4463'); if (s.k > .3) for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(32, 31, 20 + i * 6 + (s.t * 14) % 6, -.7, .7); x.globalAlpha = 1 - i * .25; line(T.on, 3); x.globalAlpha = 1; } },
    note(W, H, s) { house(W, H); word('♪', 43, 25, 26 + 6 * s.k, s.k > .4 ? T.on : T.soft); word(s.in[0] ? noteName((s.in[0] - 1) % 37) : '…', 44, 47, 11, T.text); },
    fan(W, H, s) { house(W, H); disc(32, 31, 22, T.line); x.save(); x.translate(32, 31); x.rotate(s.spin); for (let i = 0; i < 3; i++) { x.rotate(Math.PI * 2 / 3); x.beginPath(); x.ellipse(0, -11, 6, 10, .35, 0, 7); fill('#2461ea'); } x.restore(); disc(32, 31, 5, '#153f9f'); },
    dots(W, H, s) { house(W, H, '#10162b', '#05080f'); const b = s.big, d = 10.5, a0 = 50, b0 = 11; x.fillStyle = '#1b2442'; for (let i = 0; i < 256; i++) if (!b || !b[i]) x.fillRect(a0 + (i & 15) * d, b0 + (i >> 4) * d, d - 1.6, d - 1.6); if (b) { x.fillStyle = '#ffd467'; for (let i = 0; i < 256; i++) if (b[i]) x.fillRect(a0 + (i & 15) * d - .4, b0 + (i >> 4) * d - .4, d - .8, d - .8); } },
    type(W, H, s) { house(W, H, '#10162b', '#05080f'); const b = s.big || []; for (let r = 0; r < 3; r++) { let q = ''; for (let i = 0; i < 20; i++) { const k = b[r * 20 + i]; q += k > 31 && k < 127 ? String.fromCharCode(k) : ' '; } x.font = '600 14px ui-monospace, monospace'; x.textAlign = 'left'; x.fillStyle = '#7dffb0'; x.textBaseline = 'middle'; x.fillText(q, 48, 24 + r * 22); } },
    probe(W, H, s) { box(3, 3, W - 6, H - 6, 9); fill(s.in[0] ? T.on : T.off); word('📈', W / 2, H / 2, 14, s.in[0] ? '#10162b' : '#fff'); },
    text(W, H, s) { x.font = '600 14px Rubik, sans-serif'; const w = Math.max(W, x.measureText(s.text).width + 22); box(0, 5, w, H - 3, 8); fill('#c98d00'); box(0, 1, w, H - 3, 8); fill('#ffe08a'); word(s.text, 11, H / 2 - .5, 14, '#10162b', 'left'); },
    tin(W, H, s) { air(W, H, s.set('k'), 1); }, tout(W, H, s) { air(W, H, s.set('k'), 0); },
    chip(W, H, s) { const [c, e] = CHIP[s.color] || CHIP[0]; box(4, 6, W - 8, H - 5, 8); fill(e); box(4, 2, W - 8, H - 5, 8); fill(c); x.globalAlpha = .2; box(4, 2, W - 8, 7, [8, 8, 0, 0]); fill('#fff'); x.globalAlpha = 1; },
    prog(W, H, s) { block(W, H, FACE.Memory); screen(42, 8, 100, H - 20, 7); const l = s.in[0], d = s.big, from = Math.max(0, Math.min(l - 3, 247)); for (let i = 0; i < 8; i++) { const n = from + i, c = d ? d[n] : 7, b = 18.5 + i * 17; if (n === l) { box(45, b - 8, 94, 16, 4); fill('#ffc21a'); } const col = n === l ? '#10162b' : c === 7 ? '#56618a' : '#dfe6fb'; word('' + n, 64, b + .5, 10, n === l ? '#10162b' : '#8d9ac4', 'right'); const o = c & 7; word(Sim.CMD[o] + (o === 3 || o === 7 ? '' : (c & 8 ? ' 📦' : ' ') + (c >> 8)), 70, b + .5, 11, col, 'left'); } },
    rom(W, H, s) { block(W, H, FACE.Memory); screen(46, 10, 46, H - 26, 6); const l = s.in[0], d = s.big; for (let i = -1; i < 2; i++) { const n = l + i; if (n >= 0 && n < 256) word(d ? '' + d[n] : '', 69, 42 + i * 21, i ? 12 : 17, i ? '#7f8bb3' : '#ffd467'); } },
    ram(W, H, s) { block(W, H, FACE.Memory); screen(38, 18, 54, 54, 5); const d = s.big; if (d) for (let i = 0; i < 256; i++) if (d[i] || i === s.in[0]) { x.fillStyle = i === s.in[0] ? '#ffc21a' : '#8ea4ff'; x.fillRect(41 + (i & 15) * 3, 21 + (i >> 4) * 3, 2.6, 2.6); } word('📦 ' + s.in[0], 65, 84, 12, '#fff'); },
    wait(W, H, s) { block(W, H, FACE.wait); word('⏳', W / 2, H / 2, 16, '#fff'); },
  };
  const air = (W, H, k, send) => { box(3, 5, W - 6, H - 4, 13); fill('#363f5f'); box(3, 2, W - 6, H - 5, 13); fill('#56618a'); word('📡' + k, W / 2 + (send ? 2 : -2), H / 2, 14, '#fff'); };
  const block = (W, H, [c, e]) => { box(4, 6, W - 8, H - 4, 9); fill(e); box(4, 2, W - 8, H - 5, 9); fill(c); };
  const plain = (p, W, H, s) => {   // all other parts: a colored block with a sign, and a little window when it remembers something
    const d = Sim.P[p.t]; block(W, H, FACE[d.group]); const w = W / 2;
    if (d.group === 'Memory') { const thick = ['reg', 'cnt', 'pc'].includes(p.t); if (thick) { const q = w + (p.t === 'cnt' ? -5 : 1); screen(q - 18, H / 2 - 12, 36, 24, 5); wordIn('' + s.mem, q, H / 2 + 1, 15, '#ffd467', 32); } else { disc(w + 3, H / 2, 10, '#743403'); disc(w + 3, H / 2, 7, s.mem ? '#ffd467' : '#4b2200'); if (s.mem) glow(w + 3, H / 2, 20, '#ffd467', .8); } return; }
    if (p.t === 'pick' || p.t === 'pick1') { const b = s.in[2], a = H / 2; x.beginPath(); x.moveTo(W - 26, a); x.lineTo(30, b ? a : a - 32); x.lineCap = 'round'; line('#fff', 4); x.lineCap = 'butt'; return; }
    const g = SIGN[p.t]; if (g) word(g, w + (p.t === 'add' || p.t === 'half' || p.t === 'full' ? -2 : 0), H / 2 + 1, g.length > 2 ? 12 : 22, '#fff', 'center', 700);
  };
  const BARE = new Set(['not', 'and', 'or', 'xor', 'nand', 'nor', 'same', 'sw', 'btn', 'num', 'clk', 'on', 'con', 'rnd', 'lamp', 'disp', 'beep', 'fan', 'probe', 'tin', 'tout', 'wait', 'text', 'pad', 'tl', 'zero', 'dbl', 'hlf', 'nnot', 'band', 'bor', 'bxor', 'mul']);   // these need no words at their pins
  function part(ctx, p, S, s) { x = ctx; const W = S.w * G, H = S.h * G; if (p.t in { not: 1, and: 1, or: 1, xor: 1, nand: 1, nor: 1, same: 1 }) gate(p, W, H); else if (D[p.t]) D[p.t](W, H, s); else plain(p, W, H, s);
    if (s.names && !BARE.has(p.t)) { const c = p.t === 'dice' || p.t === 'note' || p.t === 'rnd' ? T.text : p.t === 'dots' || p.t === 'type' || p.t === 'seg' ? '#c9d3f0' : '#fff'; S.ins.forEach(q => wordSide(q.n, 10, q.y * G, c, 'left')); S.outs.forEach(q => wordSide(q.n, W - 10, q.y * G, c, 'right')); }
    if (p.t === 'chip') wordIn(s.title, W / 2, S.ins.length + S.outs.length > 0 && S.h <= 4 ? 10 : H / 2, 12, '#fff', W - (S.h <= 4 ? 20 : 60)); }
  const wordSide = (s, a, b, c, side) => word(s, a, b + .5, 10, c, side, 500);
  /* a box with plain color: far away nobody sees more */
  function tiny(ctx, p, S, s) { x = ctx; const W = S.w * G, H = S.h * G, on = s.k > .5; x.fillStyle = p.t === 'lamp' ? (on ? LAMP[s.set('c')] : T.off) : p.t === 'sw' || p.t === 'btn' || p.t === 'clk' ? (on ? T.on : T.houseEdge) : (FACE[p.t] || (p.t === 'chip' ? CHIP[s.color] || CHIP[0] : FACE[Sim.P[p.t].group]))[0]; x.fillRect(4, 3, W - 8, H - 6); }
  return { G, part, tiny, LAMP, CHIP, noteName, noteFreq, use: d => { T = d ? dark : light; return T; }, get T() { return T; } };
})();
