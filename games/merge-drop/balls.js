'use strict';
/* All the balls, drawn in code. Every ball is painted into a circle with radius 1 around the middle; the page keeps a picture of each
   in the right size and turns it when the ball rolls. The shadow at the bottom is laid over it later, so the light always comes from above. */
const Balls = (() => {
  let c;   // the canvas we're painting on
  const TAU = Math.PI * 2, INK = '#2b2b35';
  const disc = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const oval = (x, y, a, b, turn, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); };
  const line = (w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const bend = (w, col, x, y, a, b, x2, y2) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(a, b, x2, y2); c.stroke(); };
  const arc = (x, y, r, w, col, from = 0, to = TAU) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, from, to); c.stroke(); };
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const slab = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const round = (n, r, f, off = 0) => { for (let i = 0; i < n; i++) { const a = off + i / n * TAU; f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
  const leaf = (x, y, s, turn, col) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.5, -0.45, 1, 0); c.quadraticCurveTo(0.5, 0.45, 0, 0); c.fill(); c.restore(); };
  const crown = (n, r1, r2, col, off = 0) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = off + i / n * Math.PI, r = i % 2 ? r1 : r2; p.push(Math.cos(a) * r, Math.sin(a) * r); } poly(col, ...p); };

  /* a face. mood: 0 happy, 1 blinking, 2 worried, 3 cheering */
  function face(mood, { y = 0, s = 1, col = INK, cheeks = true, eyes = 2, wide = 0.3, mouth = 1 } = {}) {
    c.save(); c.translate(0, y); c.scale(s, s); c.lineCap = 'round';
    const ex = eyes === 1 ? [0] : eyes === 3 ? [-wide * 1.25, 0, wide * 1.25] : [-wide, wide];
    for (const [i, x] of ex.entries()) { const up = eyes === 3 && i === 1 ? -0.16 : 0;
      if (mood === 1) line(0.06, col, x - 0.09, -0.08 + up, x + 0.09, -0.08 + up);
      else if (mood === 3) bend(0.07, col, x - 0.1, -0.05 + up, x, -0.2 + up, x + 0.1, -0.05 + up);
      else { disc(x, -0.08 + up, mood === 2 ? 0.125 : 0.105, col); disc(x - 0.035, -0.12 + up, 0.036, '#fff'); if (mood === 2) line(0.05, col, x - (x < 0 ? -0.06 : 0.12), -0.31 + (x < 0 ? -0.04 : 0.03) + up, x + (x < 0 ? -0.12 : 0.06), -0.31 + (x < 0 ? 0.03 : -0.04) + up); } }
    if (mouth) { if (mood === 2) oval(0, 0.2, 0.07, 0.09, 0, col); else if (mood === 3) { c.fillStyle = col; c.beginPath(); c.arc(0, 0.1, 0.17, 0, Math.PI); c.closePath(); c.fill(); oval(0, 0.21, 0.09, 0.045, 0, '#ff7a8a'); } else arc(0, 0.06, 0.15, 0.065, col, 0.16 * Math.PI, 0.84 * Math.PI); }
    if (cheeks) { oval(-wide - 0.2, 0.12, 0.11, 0.075, 0, 'rgba(255,90,120,.42)'); oval(wide + 0.2, 0.12, 0.11, 0.075, 0, 'rgba(255,90,120,.42)'); }
    c.restore();
  }

  /* ---------- planets (the ones you know, with more on them) ---------- */
  const PLANET = [['#b8c0cc', '#7b8594'], ['#ffd166', '#e6a117'], ['#ff8fa3', '#e05473'], ['#8ce99a', '#3fae5a'], ['#74c0fc', '#2f84d6'], ['#b197fc', '#7048e8'], ['#ffa94d', '#e8590c'], ['#63e6be', '#12b886'], ['#f783ac', '#c2255c'], ['#ffe066', '#f08c00'], ['#ff6b6b', '#c92a2a']];
  const band = (y, h, col, wave = 0.06) => { c.fillStyle = col; c.beginPath(); c.moveTo(-1.1, y); c.bezierCurveTo(-0.4, y - wave * 2, 0.3, y + wave * 2, 1.1, y - wave); c.lineTo(1.1, y + h - wave); c.bezierCurveTo(0.3, y + h + wave * 2, -0.4, y + h - wave * 2, -1.1, y + h); c.fill(); };
  const beltRing = (col, col2) => { c.save(); c.rotate(-0.22); c.strokeStyle = col; c.lineWidth = 0.13; c.beginPath(); c.ellipse(0, 0.32, 1.06, 0.26, 0, 0, Math.PI); c.stroke(); c.strokeStyle = col2; c.lineWidth = 0.05; c.beginPath(); c.ellipse(0, 0.4, 1.06, 0.26, 0, 0, Math.PI); c.stroke(); c.restore(); };
  const planets = [
    k => { for (const [x, y, r] of [[-0.55, -0.5, 0.2], [0.5, -0.62, 0.14], [0.66, 0.42, 0.2], [-0.2, 0.72, 0.16], [-0.76, 0.2, 0.11]]) { disc(x, y, r, k[1]); disc(x + 0.03, y + 0.04, r * 0.72, '#959fae'); } },
    k => { round(9, 0.8, (x, y, a, i) => disc(x, y, i % 2 ? 0.1 : 0.15, '#f7bb3a')); disc(0.1, -0.5, 0.12, '#f7bb3a'); },
    k => { arc(0, -0.05, 0.86, 0.13, '#f56c88', -2.6, 0.5); arc(0, -0.05, 0.6, 0.11, '#f56c88', 3.6, 5.6); disc(0.55, 0.6, 0.15, '#f56c88'); },
    k => { oval(-0.62, -0.42, 0.34, 0.26, -0.5, k[1]); oval(0.68, -0.3, 0.24, 0.36, 0.3, k[1]); oval(0.25, 0.8, 0.45, 0.2, 0, k[1]); oval(-0.7, 0.5, 0.18, 0.12, 0.4, '#e9fbe9'); },
    k => { band(-0.72, 0.2, '#a9dafd'); band(0.42, 0.24, k[1]); oval(0.5, -0.55, 0.36, 0.09, 0, '#fff'); oval(-0.6, 0.5, 0.32, 0.09, 0, '#fff'); },
    k => { band(-0.78, 0.16, '#c9b6ff'); band(-0.46, 0.13, '#9170f0'); band(0.36, 0.2, k[1]); band(0.7, 0.13, '#9170f0'); },
    k => { band(-0.66, 0.17, '#ffc078'); band(0.56, 0.16, '#f07a1f'); beltRing('#ffe8cc', '#f7b267'); },
    k => { disc(-0.56, -0.52, 0.22, k[1]); arc(-0.56, -0.52, 0.12, 0.05, '#c3fae8'); disc(0.62, 0.52, 0.27, k[1]); arc(0.62, 0.52, 0.15, 0.06, '#c3fae8'); disc(0.6, -0.55, 0.1, k[1]); band(0.72, 0.1, '#38d9a9'); },
    k => { band(-0.8, 0.15, '#ffc2d9'); band(-0.5, 0.12, '#e64980'); band(0.34, 0.13, '#e64980'); band(0.58, 0.18, k[1]); oval(-0.52, 0.64, 0.24, 0.13, -0.1, '#ffd3e3'); },
    k => { band(-0.74, 0.16, '#fff3bf'); band(-0.45, 0.1, '#fab005'); band(0.66, 0.15, '#fab005'); beltRing('#fff9db', '#ffc94d'); },
    k => { band(-0.82, 0.14, '#ffa8a8'); band(-0.54, 0.16, '#e03131'); band(0.36, 0.12, '#ff8787'); band(0.52, 0.22, k[1]); oval(0.52, 0.55, 0.26, 0.15, 0, '#ffc9c9'); oval(0.52, 0.55, 0.14, 0.07, 0, '#e03131'); band(0.84, 0.1, '#ffa8a8'); },
  ];

  /* ---------- fruit ---------- */
  const seeds = (list, col, s = 0.05) => { for (const [x, y] of list) oval(x, y, s, s * 1.6, x * 0.5, col); };
  const fruit = [
    ['#5b7bd5', () => { c.save(); c.translate(0, -0.62); c.scale(0.75, 0.55); crown(6, 0.22, 0.46, '#3a57ab', 0.3); disc(0, 0, 0.17, '#2b438c'); c.restore(); }, { y: 0.16 }],
    ['#e5364b', () => { bend(0.09, '#5d8c3b', 0.02, -0.55, 0.1, -0.85, 0.36, -1); disc(0, -0.58, 0.13, '#b81f35'); oval(-0.5, -0.42, 0.16, 0.24, 0.6, '#ff8593'); }, { y: 0.12 }],
    ['#f0435a', () => { seeds([[-0.62, -0.1], [0.62, -0.1], [-0.42, 0.55], [0.42, 0.55], [0, 0.74], [-0.78, 0.3], [0.78, 0.3], [0, -0.3]], '#ffd98a'); for (const a of [-2.6, -2.1, -1.57, -1.04, -0.54]) leaf(0, -0.62, 0.62, a + 1.57 + 1.57 * (a < -1.57 ? 1 : -1) * 0.55 - 0.02, '#4fae4b'); oval(0, -0.68, 0.5, 0.17, 0, '#4fae4b'); }, { y: 0.14 }],
    ['#ffd93b', () => { oval(0.86, 0, 0.22, 0.3, 0, '#f3bd1d'); oval(-0.88, 0, 0.18, 0.24, 0, '#f3bd1d'); for (const [x, y] of [[-0.4, -0.6], [0.3, -0.7], [0.1, 0.7], [-0.5, 0.6], [0.6, 0.55]]) disc(x, y, 0.045, '#f0b90f'); leaf(-0.05, -0.8, 0.5, -0.2, '#6cbf4b'); }, {}],
    ['#ff9f2e', () => { for (const [x, y] of [[-0.6, -0.3], [-0.3, 0.7], [0.4, 0.65], [0.7, 0.2], [0.55, -0.5], [-0.75, 0.25], [0.1, -0.45], [0, 0.84]]) disc(x, y, 0.045, '#ec7f0c'); disc(0, -0.74, 0.1, '#8a5a2b'); leaf(0.04, -0.76, 0.62, -0.25, '#4fae4b'); }, {}],
    ['#e23b3b', () => { oval(0.45, 0.35, 0.45, 0.5, 0.4, '#cc2a2f'); oval(0, -0.86, 0.4, 0.2, 0, '#a51f27'); bend(0.1, '#7a4a21', 0, -0.72, 0.02, -0.9, 0.12, -1); leaf(0.06, -0.8, 0.6, -0.12, '#5cb84f'); oval(-0.52, -0.35, 0.13, 0.26, 0.5, '#ff8a80'); }, { y: 0.08 }],
    ['#ffb38a', () => { oval(0.5, 0.1, 0.55, 0.8, 0.2, '#ff8f7a'); bend(0.07, '#ee7566', 0.05, -1, 0.42, -0.5, 0.2, -0.32); leaf(-0.05, -0.8, 0.66, 3.35, '#63b04e'); leaf(0, -0.8, 0.5, -0.3, '#4c9c41'); }, { y: 0.1 }],
    ['#8a5a3c', () => { for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.28 + (i % 6) * 0.12; line(0.035, i % 2 ? '#a87551' : '#6f452c', Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * r + 0.13, Math.sin(a) * r + 0.05); } disc(-0.24, -0.6, 0.115, '#4a2c1a'); disc(0.24, -0.6, 0.115, '#4a2c1a'); disc(0, -0.38, 0.1, '#4a2c1a'); }, { y: 0.2, col: '#2d1a0e' }],
    ['#f6b93b', () => { for (let i = -5; i <= 5; i++) { line(0.045, '#d98e1c', i * 0.27 - 1, -1, i * 0.27 + 1, 1); line(0.045, '#d98e1c', i * 0.27 + 1, -1, i * 0.27 - 1, 1); } for (const a of [-2.7, -2.2, -1.85, -1.3, -0.95, -0.45]) leaf(0, -0.5, 0.75, a, a * 10 % 2 < -1 ? '#3f9447' : '#58b85c'); }, { y: 0.18 }],
    ['#a8d977', () => { for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.3 + (i % 5) * 0.15; bend(0.035, '#d3efae', Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * r + 0.12, Math.sin(a) * r - 0.13, Math.cos(a) * r + 0.26, Math.sin(a) * r + 0.03); } for (const x of [-0.62, 0, 0.62]) bend(0.05, '#86bd55', x * 0.35, -1, x * 1.5, 0, x * 0.35, 1); disc(0, -0.86, 0.12, '#6e9b41'); }, {}],
    ['#3fae5a', () => { for (const x of [-1.05, -0.62, -0.2, 0.2, 0.62, 1.05]) { bend(0.17, '#23803e', x * 0.3, -1, x * 1.45, 0, x * 0.3, 1); } disc(0, -0.9, 0.12, '#1d6a34'); bend(0.07, '#7a5a2b', 0, -0.9, 0.08, -1, 0.2, -0.96); }, { col: '#0f3a1d' }],
  ];

  /* ---------- animals: heads, seen from the front ---------- */
  const ears = (x, y, r, col, inner) => { for (const s of [-1, 1]) { disc(x * s, y, r, col); disc(x * s, y, r * 0.58, inner); } };
  const points = (col, inner) => { for (const s of [-1, 1]) { poly(col, 0.86 * s, -0.98, 0.94 * s, -0.2, 0.2 * s, -0.7); poly(inner, 0.76 * s, -0.8, 0.8 * s, -0.4, 0.42 * s, -0.66); } };
  const nose = (y, col = INK, s = 0.1) => oval(0, y, s * 1.25, s, 0, col), hairs = col => { for (const s of [-1, 1]) for (const y of [0.2, 0.32]) line(0.035, col, 0.5 * s, y, 0.86 * s, y + (y - 0.26) * 0.8); };
  const animals = [
    ['#b9bfca', () => { ears(0.62, -0.62, 0.38, '#a2a9b7', '#f7b8c4'); disc(0, 0.12, 0.86, '#c6ccd6'); nose(0.16, '#e8788e', 0.09); hairs('#7e8695'); }, { y: 0.1, mouth: 0 }],
    ['#f2c48d', () => { ears(0.66, -0.68, 0.27, '#d99b5a', '#f9d9c0'); oval(0, 0.45, 0.62, 0.48, 0, '#fff3e2'); oval(-0.5, 0.35, 0.3, 0.26, 0, '#fff3e2'); oval(0.5, 0.35, 0.3, 0.26, 0, '#fff3e2'); nose(0.14, '#c86a55', 0.08); }, { y: 0.02, mouth: 0 }],
    ['#f7f3f0', () => { for (const s of [-1, 1]) { oval(0.32 * s, -0.62, 0.19, 0.42, 0.14 * s, '#e4dcd6'); oval(0.32 * s, -0.6, 0.09, 0.3, 0.14 * s, '#f9b9c6'); } disc(0, 0.24, 0.72, '#fffdfb'); nose(0.28, '#ef8199', 0.085); slab(-0.1, 0.45, 0.095, 0.16, 0.02, '#fff'); slab(0.005, 0.45, 0.095, 0.16, 0.02, '#fff'); }, { y: 0.2, mouth: 0 }],
    ['#f5a04a', () => { points('#d97f2a', '#ffc9b0'); for (const x of [-0.2, 0, 0.2]) line(0.09, '#d97f2a', x, -0.95, x * 0.8, -0.55); oval(0, 0.4, 0.42, 0.3, 0, '#fff0dc'); nose(0.2, '#e0667a', 0.075); hairs('#8d531c'); }, { y: 0.02 }],
    ['#c98f5a', () => { for (const s of [-1, 1]) oval(0.8 * s, -0.2, 0.26, 0.58, -0.2 * s, '#8a5630'); oval(0, 0.35, 0.42, 0.42, 0, '#f6e3cb'); poly('#f6e3cb', -0.12, -0.95, 0.12, -0.95, 0.16, 0.2, -0.16, 0.2); nose(0.16, INK, 0.13); }, { y: 0.02, wide: 0.36, cheeks: false }],
    ['#ef7b34', () => { points('#c9571a', '#3b2b2b'); for (const s of [-1, 1]) { c.fillStyle = '#fff4e8'; c.beginPath(); c.moveTo(0, 0.98); c.quadraticCurveTo(0.05 * s, 0.1, 1 * s, 0.02); c.lineTo(1 * s, 1); c.fill(); } nose(0.32, INK, 0.1); }, { y: 0.02, mouth: 0 }],
    ['#fafafa', () => { ears(0.66, -0.68, 0.33, '#33333d', '#33333d'); for (const s of [-1, 1]) oval(0.34 * s, -0.04, 0.23, 0.29, 0.5 * s, '#33333d'); nose(0.24, '#33333d', 0.1); }, { y: 0.02, wide: 0.33, col: '#17171d', mouth: 0 }],
    ['#f7a83e', () => { ears(0.7, -0.68, 0.27, '#d98219', '#fff1d8'); for (const [x, y, x2, y2] of [[0, -1, 0, -0.55], [-0.26, -0.95, -0.2, -0.6], [0.26, -0.95, 0.2, -0.6], [-1, 0, -0.68, 0.06], [1, 0, 0.68, 0.06], [-0.96, 0.32, -0.66, 0.3], [0.96, 0.32, 0.66, 0.3]]) line(0.12, '#4b3320', x, y, x2, y2); oval(0, 0.44, 0.44, 0.34, 0, '#fff6e6'); nose(0.24, '#d9576c', 0.1); }, { y: 0.02 }],
    ['#a9632a', () => { round(14, 0.86, (x, y, a, i) => disc(x, y, 0.2, i % 2 ? '#8f4f1d' : '#c27a38')); disc(0, 0.05, 0.72, '#f6bf62'); oval(0, 0.36, 0.33, 0.25, 0, '#fff0d2'); nose(0.2, '#6b3b1c', 0.105); }, { y: 0.04, s: 0.92 }],
    ['#96643c', () => { ears(0.68, -0.68, 0.29, '#7a4d2b', '#d9a878'); oval(0, 0.38, 0.42, 0.34, 0, '#e3bf98'); nose(0.22, INK, 0.13); }, { y: 0 }],
    ['#8fa6bd', () => { for (const s of [-1, 1]) { oval(0.78 * s, -0.1, 0.36, 0.56, 0.1 * s, '#7890a9'); oval(0.8 * s, -0.06, 0.22, 0.4, 0.1 * s, '#e9b7c2'); } disc(0, -0.05, 0.72, '#9db3c8'); c.lineCap = 'round'; bend(0.3, '#8aa1b8', 0, 0.12, 0.02, 0.62, 0.3, 0.72); for (const y of [0.32, 0.46, 0.6]) line(0.03, '#6f879f', -0.12 + y * 0.12, y, 0.14 + y * 0.1, y - 0.03); }, { y: -0.12, mouth: 0 }],
  ];
  return { c: () => c, set: x => { c = x; }, disc, oval, line, bend, arc, poly, slab, round, leaf, crown, face, INK, TAU, PLANET, planets, fruit, animals };
})();
