/* Wobble Cup · the figures, their hats, the balls and all the flying bits. Everything is drawn here, block by block. */
'use strict';
(() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };   // very old browsers get corners
  const memo = {};
  function mix(a, b, k) { const id = a + b + k; if (memo[id]) return memo[id]; const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return memo[id] = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
  const dark = (c, k = .25) => mix(c, '#0b1030', k), lite = (c, k = .3) => mix(c, '#ffffff', k);
  const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const block = (g, x, y, w, h, r, c, e = 4) => { box(g, x, y, w, h, r, dark(c, .3)); box(g, x, y, w, h - e, r, c); };       // the look of the whole site: a darker edge below
  const line = (g, w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };

  // ✏️ EDIT: colors people can choose from
  const COLORS = [['Blue', '#2f6bff'], ['Orange', '#ff7a1a'], ['Red', '#e5383b'], ['Green', '#1c9e50'], ['Purple', '#8b4dff'], ['Pink', '#ff5fa2'], ['Teal', '#0f9d9d'], ['Yellow', '#f2b705']];
  const SKINS = ['#ffd9b0', '#d99a63', '#8d5a34', '#9fe3c0', '#c9b3ff', '#a8d8ff', '#c3cbe0', '#ffe27a'];
  const FACES = ['Awake', 'Sleepy', 'Grumpy', 'Big eyes', 'Glasses', 'Cool', 'One eye', 'Mustache'], SHIRTS = ['Plain', 'Stripes', 'Half', 'Dots', 'Sash', 'Star', 'Number'];

  // Hats: (0,0) is the middle of the top of the head, 40 wide, up is minus. f = which way it looks, t = time.
  const HATS = {
    none: ['No hat', () => {}],
    cap: ['Cap', (g, f) => { box(g, -20, -13, 40, 17, [14, 14, 3, 3], '#e5383b'); box(g, f > 0 ? 8 : -32, -1, 24, 6, 3, '#a82226'); dot(g, 0, -13, 3, '#fff'); }],
    cone: ['Road cone', g => { poly(g, '#ff7a1a', -14, 0, -4, -34, 4, -34, 14, 0); poly(g, '#fff', -10.6, -11, -7.6, -21, 7.6, -21, 10.6, -11); box(g, -22, -3, 44, 7, 3, '#d95d06'); }],
    party: ['Party hat', (g, f, t) => { poly(g, '#ff5fa2', -14, 2, 0, -36, 14, 2); line(g, 4, '#ffd53d', -10, -7, 7, -14); line(g, 4, '#ffd53d', -5, -20, 3, -24); dot(g, 0, -37, 6 + Math.sin(t * 7) * .6, '#7ce0ff'); }],
    beanie: ['Woolly hat', g => { box(g, -20, -19, 40, 20, [16, 16, 0, 0], '#8b4dff'); box(g, -22, -5, 44, 10, 5, '#c9b3ff'); dot(g, 0, -22, 7, '#fff'); }],
    prop: ['Propeller', (g, f, t) => { box(g, -19, -14, 38, 17, [16, 16, 2, 2], '#1c9e50'); box(g, -7, -14, 14, 17, [7, 7, 0, 0], '#ffd53d'); line(g, 3, '#0b1030', 0, -14, 0, -22); const k = Math.cos(t * 22) * 20; line(g, 5, '#e5383b', -k, -23, k, -23); }],
    pot: ['Cooking pot', g => { block(g, -23, -22, 46, 25, 5, '#9aa6c0', 5); box(g, -32, -16, 10, 6, 3, '#5d6884'); box(g, 22, -16, 10, 6, 3, '#5d6884'); }],
    cat: ['Cat ears', g => { for (const s of [-1, 1]) { poly(g, '#3a3f5c', s * 20, 3, s * 18, -19, s * 4, 1); poly(g, '#ff9ec4', s * 17, 0, s * 16, -11, s * 9, 0); } }],
    flower: ['Flower', (g, f, t) => { const s = Math.sin(t * 3) * 3; line(g, 4, '#1c9e50', 0, 2, s, -20); for (let i = 0; i < 6; i++) dot(g, s + Math.cos(i * 1.047 + .5) * 9, -25 + Math.sin(i * 1.047 + .5) * 9, 5.5, '#fff'); dot(g, s, -25, 6, '#ffc21a'); }],
    chef: ['Cook', g => { for (const x of [-13, 0, 13]) dot(g, x, -21, 11, '#fff'); box(g, -18, -20, 36, 22, 3, '#fff'); box(g, -18, -5, 36, 7, 2, '#d8deee'); }],
    banana: ['Banana', g => { g.strokeStyle = '#d9a406'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(0, -34, 28, .75, 2.4); g.stroke(); g.strokeStyle = '#ffd83d'; g.lineWidth = 11; g.stroke(); dot(g, 21, -15, 4, '#6b4a12'); }],
    bunny: ['Bunny ears', (g, f, t) => { for (const s of [-1, 1]) { g.save(); g.translate(s * 9, 2); g.rotate(s * .16 + Math.sin(t * 5 + s) * .07); box(g, -6, -38, 12, 40, 6, '#fff'); box(g, -3, -32, 6, 28, 3, '#ff9ec4'); g.restore(); } }],
    egg: ['Eggshell', g => { box(g, -20, -20, 40, 22, [20, 20, 0, 0], '#fff6df'); for (let i = 0; i < 5; i++) poly(g, '#fff6df', -20 + i * 8, 1, -16 + i * 8, 8, -12 + i * 8, 1); dot(g, 7, -10, 3, '#e8d3a2'); dot(g, -8, -6, 2.4, '#e8d3a2'); }],
    fish: ['Fish', (g, f, t) => { const k = Math.sin(t * 9) * 5; g.fillStyle = '#4fb3ff'; g.beginPath(); g.ellipse(f * 2, -9, 24, 11, 0, 0, TAU); g.fill(); poly(g, '#2f86d6', -f * 20, -9, -f * 35, -19 + k, -f * 35, 1 + k); dot(g, f * 15, -12, 4, '#fff'); dot(g, f * 16, -12, 2, '#0b1030'); line(g, 3, '#2f86d6', f * 4, -15, f * 1, -9, f * 4, -4); }],
    shroom: ['Mushroom', g => { box(g, -8, -10, 16, 12, 4, '#fff1d6'); g.fillStyle = '#e5383b'; g.beginPath(); g.ellipse(0, -10, 27, 18, 0, Math.PI, TAU); g.fill(); dot(g, -13, -15, 4, '#fff'); dot(g, 3, -21, 5, '#fff'); dot(g, 16, -14, 3, '#fff'); }],
    phones: ['Headphones', g => { g.strokeStyle = '#2a2f4a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 12, 24, Math.PI, TAU); g.stroke(); box(g, -29, 8, 11, 22, 5, '#ff5fa2'); box(g, 18, 8, 11, 22, 5, '#ff5fa2'); }],
    top: ['Top hat', g => { box(g, -15, -33, 30, 34, 3, '#22263f'); box(g, -15, -11, 30, 7, 0, '#e5383b'); box(g, -25, -3, 50, 7, 3, '#22263f'); }],
    cactus: ['Cactus', g => { box(g, -7, -34, 14, 32, 7, '#1c9e50'); line(g, 7, '#1c9e50', -6, -14, -15, -14, -15, -22); line(g, 7, '#1c9e50', 6, -19, 14, -19, 14, -27); poly(g, '#c4622d', -14, -8, 14, -8, 10, 4, -10, 4); }],
    duck: ['Rubber duck', (g, f) => { g.fillStyle = '#ffd53d'; g.beginPath(); g.ellipse(0, -9, 20, 11, 0, 0, TAU); g.fill(); poly(g, '#ffd53d', -f * 14, -12, -f * 25, -22, -f * 10, -17); dot(g, f * 10, -25, 10, '#ffd53d'); poly(g, '#ff7a1a', f * 18, -28, f * 28, -23, f * 18, -20); dot(g, f * 12, -27, 2.2, '#0b1030'); }],
    antenna: ['Feelers', (g, f, t) => { for (const s of [-1, 1]) { const k = Math.sin(t * 8 + s) * 4; line(g, 3, '#22263f', s * 8, 2, s * 12, -12, s * 14 + k, -26); dot(g, s * 14 + k, -27, 6, '#5ce04c'); } }],
    fin: ['Shark fin', (g, f) => { g.fillStyle = '#7d8bab'; g.beginPath(); g.moveTo(f * 18, 3); g.quadraticCurveTo(f * 6, -20, -f * 14, -34); g.quadraticCurveTo(-f * 6, -14, -f * 16, 3); g.fill(); }],
    cake: ['Cake', (g, f, t) => { block(g, -21, -18, 42, 20, 5, '#ffc7dc', 5); box(g, -21, -20, 42, 9, 4, '#fff'); for (const x of [-10, 0, 10]) { line(g, 3, '#2f6bff', x, -20, x, -29); dot(g, x + Math.sin(t * 13 + x) * .8, -33, 3.4, '#ffb01a'); } }],
    ufo: ['Visitor', (g, f, t) => { const y = -22 + Math.sin(t * 4) * 3; dot(g, 0, y - 4, 11, '#a8e8ff'); g.fillStyle = '#9aa6c0'; g.beginPath(); g.ellipse(0, y + 3, 28, 8, 0, 0, TAU); g.fill(); for (let i = -1; i < 2; i++) dot(g, i * 15, y + 4, 2.6, (t * 5 + i | 0) & 1 ? '#ffd53d' : '#5ce04c'); }],
    burger: ['Burger', g => { box(g, -23, -5, 46, 8, 4, '#d99242'); box(g, -25, -10, 50, 6, 3, '#6b3516'); poly(g, '#ffd53d', -22, -10, 22, -10, 12, -4); box(g, -25, -13, 50, 5, 2, '#5cc04c'); box(g, -23, -29, 46, 17, [18, 18, 3, 3], '#e8a552'); for (const x of [-10, 0, 10]) dot(g, x, -22 - (x ? 0 : 3), 1.8, '#fff1d6'); }],
    bulb: ['Idea', (g, f, t, on) => { if (on) dot(g, 0, -22, 21, 'rgba(255,226,92,.35)'); dot(g, 0, -22, 12, on ? '#ffe25c' : '#dfe6f7'); box(g, -6, -12, 12, 12, 2, '#7d8bab'); line(g, 2, '#ff7a1a', -4, -20, 0, -25, 4, -20); }],
    halo: ['Halo', (g, f, t) => { g.strokeStyle = '#ffd53d'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -14 + Math.sin(t * 3) * 2, 20, 6, 0, 0, TAU); g.stroke(); }],
    crown: ['Crown', g => { poly(g, '#c98f00', -21, 4, -23, -18, -11, -8, 0, -24, 11, -8, 23, -18, 21, 4); poly(g, '#ffce2e', -20, 0, -22, -18, -11, -8, 0, -24, 11, -8, 22, -18, 20, 0); dot(g, 0, -25, 3.4, '#e5383b'); dot(g, -22, -19, 3, '#2f6bff'); dot(g, 22, -19, 3, '#2f6bff'); }],
  };

  // ---------- the loose parts: arms, head and hat lag behind, that makes the wobble ----------
  const loose = () => ({ arm: .3, av: 0, hx: 0, hy: 0, hvx: 0, hvy: 0, hat: 0, hv: 0, up: 0, sq: 0, sv: 0, vx: 0, vy: 0, run: Math.random() * 6, blink: 1 + Math.random() * 3, mood: '', cheer: 0 });
  function loosen(v, m, dt) {
    dt = Math.min(dt, .033); const ax = clamp(m.vx - v.vx, -500, 500), ay = clamp(m.vy - v.vy, -900, 900); v.vx = m.vx; v.vy = m.vy;
    const T = v.mood === 'happy' ? 2.5 : clamp(m.vy / 330, -.3, 2.1) + .3; v.av += ((T - v.arm) * 95 - v.av * 7) * dt; v.arm += v.av * dt;
    v.hvx += (-v.hx * 260 - v.hvx * 11) * dt - ax * .1; v.hvy += (-v.hy * 300 - v.hvy * 11) * dt - ay * .06; v.hx = clamp(v.hx + v.hvx * dt, -9, 9); v.hy = clamp(v.hy + v.hvy * dt, -8, 7);
    v.hv += (-v.hat * 160 - v.hv * 7) * dt - ax * .012 + m.w * .05; v.hat = clamp(v.hat + v.hv * dt, -.6, .6); v.up += (clamp(m.vy * .035, 0, 13) - v.up) * Math.min(1, dt * 14);
    v.sv += (-v.sq * 420 - v.sv * 15) * dt; v.sq = clamp(v.sq + v.sv * dt, -.2, .3); v.run += dt * (3 + Math.abs(m.vx) * .05); v.blink -= dt; if (v.blink < -.13) v.blink = 1.5 + Math.random() * 3.5;
  }

  function shirt(g, L, W) {            // the pattern, drawn inside of the belly block
    const c = lite(L.c, .72); g.save(); g.beginPath(); g.roundRect(-19 * W, -25, 38 * W, 40, 9); g.clip();
    if (L.pat === 1) for (const y of [-20, -6, 8]) box(g, -40, y, 80, 6, 0, c); else if (L.pat === 2) box(g, 0, -30, 40, 60, 0, c); else if (L.pat === 3) for (let i = 0; i < 9; i++) dot(g, -14 + i % 3 * 14, -18 + (i / 3 | 0) * 13, 3, c);
    else if (L.pat === 4) line(g, 9, c, -24, -26, 24, 16); else if (L.pat === 5) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 5 : 11, a = i * .6283 - 1.571; g.lineTo(Math.cos(a) * r, -5 + Math.sin(a) * r); } g.fill(); }
    else if (L.pat === 6) { g.fillStyle = c; g.font = '800 24px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.n === undefined ? '1' : L.n, 0, -3); } g.restore();
  }
  function shoe(g, x, y, a, f, c) { g.save(); g.translate(x, y); g.rotate(a); box(g, f > 0 ? -8 : -15, -7, 23, 13, [7, 7, 4, 4], dark(c, .55)); box(g, f > 0 ? -8 : -15, 3, 23, 3, 1, '#fff'); g.restore(); }
  function face(g, L, m, v, ex, ey) {
    const f = m.f, mood = m.ko > 0 ? 'ko' : v.mood, sk = L.skin, ink = '#1b1f38', sh = v.blink < 0; g.translate(f * 3, 0);
    const eye = (x, w, h) => {
      if (mood === 'ko') { line(g, 3.4, ink, x - 4, -5, x + 4, 4); line(g, 3.4, ink, x + 4, -5, x - 4, 4); return; }
      if (sh || mood === 'happy' && L.face !== 3) { line(g, 3.4, ink, x - 5, 0, x, -4, x + 5, 0); return; }
      box(g, x - w / 2, -h / 2 - 1, w, h, w * .4, '#fff'); const p = L.face === 3 ? 6 : 5; box(g, x - p / 2 + ex * (w - p) * .42, -1 - p * .6 + ey * (h - p) * .35, p, p * 1.25, 2, ink);
      if (L.face === 1) box(g, x - w / 2 - .5, -h / 2 - 2, w + 1, h * .55, [4, 4, 0, 0], dark(sk, .12));
    };
    if (L.face === 5 && mood !== 'ko') { box(g, -17, -7, 34, 5, 2, ink); box(g, -16, -7, 14, 11, 4, ink); box(g, 2, -7, 14, 11, 4, ink); line(g, 2, 'rgba(255,255,255,.6)', -12, -4, -8, 1); }
    else if (L.face === 6) eye(0, 19, 18); else { const w = L.face === 3 ? 15 : 11, h = L.face === 3 ? 17 : 13; eye(-8.5, w, h); eye(8.5, w, h); }
    if (L.face === 2 && mood !== 'happy') { line(g, 4, ink, -15, -11, -4, -6); line(g, 4, ink, 15, -11, 4, -6); } if (L.face === 4) { g.strokeStyle = ink; g.lineWidth = 2.6; for (const x of [-8.5, 8.5]) { g.beginPath(); g.roundRect(x - 8, -9, 16, 16, 5); g.stroke(); } line(g, 2.6, ink, -1, -2, 1, -2); }
    if (L.face === 7) { line(g, 6, '#5b3a1e', -11, 9, -4, 7, 0, 9, 4, 7, 11, 9); g.translate(0, 3); }
    if (mood === 'happy') { g.fillStyle = '#7a1730'; g.beginPath(); g.arc(0, 7, 8, 0, Math.PI); g.fill(); box(g, -6, 7, 12, 3, 0, '#fff'); } else if (mood === 'sad') { g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.arc(0, 15, 6, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (mood === 'ko') line(g, 3, ink, -6, 11, -2, 9, 2, 12, 6, 10); else if (m.key) { box(g, -7, 7, 14, 7, 2.5, '#fff'); line(g, 1.4, ink, -2.4, 7, -2.4, 14); line(g, 1.4, ink, 2.4, 7, 2.4, 14); } else if (m.air > .12) { box(g, -4, 6, 8, 8, 4, '#7a1730'); } else line(g, 3, ink, -5, 10, 5, 10);
  }

  // one whole figure. L = { c color, skin, hat, face, pat }, at = where it looks (world), t = time
  function figure(g, m, v, L, at, t, front) {
    const s = m.size, f = m.f, W = m.wide, dk = dark(L.c, .32), on = m.air < .07, P = m.limb, c3 = m.c[3], lx = c3 ? c3.x / s : 0, ly = c3 ? c3.y / s : 0, sk = L.skin, run = Math.sin(v.run) * (on ? .15 : .7);
    g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.translate(0, 50 * s); g.scale(s * (1 + v.sq * .6), s * (1 - v.sq)); g.translate(0, -50);
    const leg = (x, a, k) => { const fx = x + Math.sin(a) * 26 * f, fy = 18 + Math.cos(a) * 26; line(g, 12, k ? dk : dark(L.c, .45), x, 14, fx, fy); line(g, 8, dark(sk, k ? 0 : .18), (x + fx * 2) / 3, (14 + fy * 2) / 3, fx, fy); shoe(g, fx, fy + 1, on ? -m.a : -a * f * .6, f, L.c); };
    const arm = (sx, a, k) => { const x = sx * 17 * W, dx = Math.sin(a) * sx, dy = Math.cos(a); line(g, 10, k ? L.c : dk, x, -17, x + dx * 13, -17 + dy * 13); line(g, 8, dark(sk, k ? 0 : .15), x + dx * 14, -17 + dy * 14, x + dx * 25, -17 + dy * 25); dot(g, x + dx * 27, -17 + dy * 27, 6, dark(sk, k ? 0 : .15)); };
    const reach = (x, y, k, tx, ty) => { const mx = (x + tx) / 2 + f * 3, my = (y + ty) / 2 + 5; line(g, 10, k ? L.c : dk, x, y, mx, my); line(g, 8, dark(sk, k ? 0 : .15), mx, my, tx, ty); dot(g, tx, ty, 6.5, dark(sk, k ? 0 : .15)); };
    // far side first
    leg(-f * 7 * W, P === 'leg' ? -.08 : -run, 0);
    if (P === 'arms') reach(-f * 12 * W, -16, 0, lx - f * 9, ly + 2); else if (P !== 'stick') arm(-f, v.arm, 0);
    if (P !== 'leg') leg(f * 7 * W, run, 1);
    block(g, -19 * W, -25, 38 * W, 47, 10, L.c, 9); if (L.pat) shirt(g, L, W); box(g, -19 * W, 9, 38 * W, 13, [2, 2, 9, 9], dk);
    // head
    const H = m.head; g.save(); g.translate(v.hx, -24 + v.hy); g.scale(H, H); g.rotate(v.hx * .02); box(g, -6, -4, 12, 9, 2, dark(sk, .2)); block(g, -21, -38, 42, 39, 11, sk, 5);
    const dx = at.x - m.x, dy = at.y - m.y + 40 * s, d = Math.hypot(dx, dy) || 1, ca = Math.cos(-m.a), sa = Math.sin(-m.a); g.save(); g.translate(0, -20); face(g, L, m, v, (dx * ca - dy * sa) / d, (dx * sa + dy * ca) / d); g.restore();
    const hat = HATS[m.crown ? 'crown' : L.hat]; if (hat && (m.crown || L.hat !== 'none')) { g.save(); g.translate(0, -38 - v.up); g.rotate(v.hat * .55); hat[1](g, f, t, m.key); g.restore(); }
    g.restore();
    if (P === 'leg') { const kx = f * 5 + (lx - f * 5) * .5 + f * 3, ky = 14 + (ly - 14) * .5; line(g, 13, dk, f * 5, 13, kx, ky); line(g, 9, sk, kx, ky, lx, ly); shoe(g, lx, ly, -m.q * f * .75, f, L.c); arm(f, v.arm, 1); }
    else if (P === 'arms') reach(f * 13 * W, -16, 1, lx, ly); else if (P === 'hand') reach(f * 13, -16, 1, lx, ly);
    else if (P === 'stick') { const gx = f * 6, a = m.q * f, sx = Math.sin(a), cy = Math.cos(a), bx = gx + sx * 48, by = cy * 48; line(g, 5, '#c98a4b', gx - sx * 14, -cy * 14, bx, by); line(g, 8, '#2a2f4a', bx, by, bx + f * cy * 15, by - sx * f * 15 * f); reach(-f * 13, -15, 0, gx - sx * 8, -cy * 8); reach(f * 13, -15, 1, gx + sx * 12, cy * 12); }
    else if (P === 'racket') { const a = m.q * f, sx = Math.sin(a), cy = Math.cos(a), px = f * 3, hx = px + sx * 24, hy = -12 + cy * 24; reach(f * 13, -16, 1, hx, hy); line(g, 5, '#2a2f4a', hx, hy, px + sx * 42, -12 + cy * 42); g.save(); g.translate(lx, ly); g.rotate(-a); g.lineWidth = 4.5; g.strokeStyle = '#e5383b'; g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(0, 0, 14, 18, 0, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(30,34,60,.55)'; g.beginPath(); for (let i = -8; i < 9; i += 5.3) { g.moveTo(i, -15); g.lineTo(i, 15); g.moveTo(-12, i * 1.3); g.lineTo(12, i * 1.3); } g.stroke(); g.restore(); }
    g.restore();
    if (m.ko > 0) for (let i = 0; i < 3; i++) star(g, m.x + Math.cos(t * 6 + i * 2.1) * 26 * s, m.y - 74 * s + Math.sin(t * 6 + i * 2.1) * 7, 6, '#ffd53d');
  }
  function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i & 1 ? r * .45 : r, a = i * .6283 - 1.571; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

  // ---------- balls ----------
  const SKIN = {
    soccer: ['#fff', (g, r) => { for (let i = 0; i < 6; i++) { const a = i * 1.257, q = i ? r * .78 : 0; g.save(); g.translate(i ? Math.cos(a) * q : 0, i ? Math.sin(a) * q : 0); g.rotate(a); box(g, -r * .24, -r * .24, r * .48, r * .48, r * .1, '#262b48'); g.restore(); } }],
    basket: ['#f0842c', (g, r) => { line(g, r * .13, '#5a2a10', -r, 0, r, 0); line(g, r * .13, '#5a2a10', 0, -r, 0, r); g.beginPath(); g.arc(-r * 1.25, 0, r * .95, -.9, .9); g.stroke(); g.beginPath(); g.arc(r * 1.25, 0, r * .95, 2.24, 4.04); g.stroke(); }],
    volley: ['#fff', (g, r) => { box(g, -r, -r * .33, r * 2, r * .3, 0, '#2f6bff'); box(g, -r, r * .08, r * 2, r * .3, 0, '#ffc21a'); box(g, -r * .1, -r, r * .2, r * .68, 0, '#b9c3dc'); }],
    tennis: ['#d8f03c', (g, r) => { g.strokeStyle = '#fff'; g.lineWidth = r * .2; g.beginPath(); g.arc(-r * 1.1, 0, r, -.9, .9); g.stroke(); g.beginPath(); g.arc(r * 1.1, 0, r, 2.24, 4.04); g.stroke(); }],
    iron: ['#7d879e', (g, r) => { for (let i = 0; i < 6; i++) dot(g, Math.cos(i * 1.047) * r * .68, Math.sin(i * 1.047) * r * .68, r * .11, '#454d63'); line(g, r * .12, '#5a6379', -r * .8, 0, r * .8, 0); }],
    beach: ['#fff', (g, r) => { ['#e5383b', '#ffc21a', '#2f6bff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * 2.094, i * 2.094 + 1.047); g.fill(); }); dot(g, 0, 0, r * .2, '#fff'); }],
    dodge: ['#e5383b', (g, r) => { line(g, r * .22, '#ffb3a8', -r, 0, r, 0); }],
    golf: ['#fff', (g, r) => { for (let i = 0; i < 5; i++) dot(g, Math.cos(i * 1.257) * r * .55, Math.sin(i * 1.257) * r * .55, r * .14, '#c3cbe0'); }],
    fuse: ['#2b3050', (g, r, b, t) => { g.rotate(-b.a * .7); box(g, -r * .3, -r * 1.25, r * .6, r * .4, 3, '#5d6884'); const q = b.fuse === undefined ? 9 : b.fuse; line(g, 3.4, '#d9b382', 0, -r * 1.2, r * .3, -r * (1.35 + .05 * q)); const k = 5 + Math.sin(t * 40) * 2.5; star(g, r * .3, -r * (1.38 + .05 * q), k + 3, '#ff7a1a'); star(g, r * .3, -r * (1.38 + .05 * q), k, '#ffe25c'); for (const x of [-.32, .32]) box(g, r * x - 3, -r * .25, 6, 9, 3, '#fff'); line(g, 3, '#fff', -r * .25, r * .42, 0, r * .3, r * .25, r * .42); }],
  };
  function ball(g, b, t) {
    const S = SKIN[b.look] || SKIN.soccer, r = b.r; g.save(); g.translate(b.x, b.y);
    if (b.look === 'crown') { g.scale(1.1, 1.1); g.rotate(b.a * .3); g.translate(0, 10); HATS.crown[1](g); g.restore(); return; } if (b.look === 'puck') { block(g, -r * 1.25, -r * .2, r * 2.5, r * 1.2, 5, '#262b48', 5); g.restore(); return; }
    if (b.look === 'fuse' && b.fuse < 3) { const k = 1 + Math.max(0, Math.sin(t * (22 - b.fuse * 4))) * .14; g.scale(k, k); }
    g.rotate(b.a); g.beginPath(); if (b.egg) g.ellipse(0, 0, r * 1.23, r * .8, 0, 0, TAU); else g.arc(0, 0, r, 0, TAU); g.save(); g.fillStyle = b.look === 'fuse' && b.fuse < 3 && Math.sin(t * (22 - b.fuse * 4)) > 0 ? '#e5383b' : S[0]; g.fill(); if (b.look !== 'fuse') g.clip(); S[1](g, r, b, t); g.restore();
    g.rotate(-b.a); g.beginPath(); g.arc(0, 0, r - 1.5, .5, 2.6); g.strokeStyle = 'rgba(11,16,48,.28)'; g.lineWidth = Math.max(2, r * .16); if (!b.egg) g.stroke(); g.restore();
  }

  // ---------- flying bits ----------
  const bits = []; let few = false;
  function spray(x, y, n, o = {}) { if (few) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 220; i++) { const a = o.a === undefined ? Math.random() * TAU : o.a + (Math.random() - .5) * (o.wide || 1), v = (o.v || 200) * (.35 + Math.random() * .8); bits.push({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v, s: (o.s || 6) * (.6 + Math.random() * .8), c: Array.isArray(o.c) ? o.c[Math.random() * o.c.length | 0] : o.c || '#fff', t: (o.t || .7) * (.6 + Math.random() * .7), a: Math.random() * 6, w: (Math.random() - .5) * 14, g: o.g === undefined ? 700 : o.g, k: o.k || 0 }); } }
  function moveBits(dt) { for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t -= dt; if (b.t <= 0) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; } b.vy += b.g * dt; b.vx -= b.vx * 1.2 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; } }
  function drawBits(g) { for (const b of bits) { g.globalAlpha = Math.min(1, b.t * 3.5); if (b.k === 'star') star(g, b.x, b.y, b.s, b.c); else if (b.k === 'puff') dot(g, b.x, b.y, b.s * (1.6 - b.t), b.c); else { const c = Math.cos(b.a) * b.s, s = Math.sin(b.a) * b.s; g.fillStyle = b.c; g.beginPath(); g.moveTo(b.x + c, b.y + s); g.lineTo(b.x - s * .7, b.y + c * .7); g.lineTo(b.x - c, b.y - s); g.lineTo(b.x + s * .7, b.y - c * .7); g.fill(); } } g.globalAlpha = 1; }

  window.ART = { mix, dark, lite, box, block, line, dot, poly, star, COLORS, SKINS, FACES, SHIRTS, HATS, SKIN, loose, loosen, figure, ball, spray, moveBits, drawBits, bits, set few(v) { few = v; }, clamp };
})();
