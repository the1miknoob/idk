'use strict';
// Draws the world of Bix: tiles, water, walls, gems and the robot itself. It only looks at the world, it never changes it.
const Art = (() => {
  // ✏️ EDIT: how every chapter looks: sea (what's around), wave, tiles a and b, side (the front of the ground), wall, colors of the wall
  const THEMES = {
    meadow: { sea: '#3b9fe6', wave: '#6fc0f4', a: '#93d766', b: '#84cb57', side: '#a8743f', low: '#7f5429', wall: 'bush', w: ['#2f9a4a', '#247a3a', '#ff6b81'] },
    beach: { sea: '#1fb6c9', wave: '#6fdbe4', a: '#ffe3a1', b: '#fbd789', side: '#d9a24e', low: '#b07a30', wall: 'rock', w: ['#a9a3b8', '#7d768f', '#c9c4d6'] },
    works: { sea: '#2a3557', wave: '#3b4a75', a: '#c9d3e6', b: '#bac6dd', side: '#8391b3', low: '#5e6b8e', wall: 'crate', w: ['#e79a3c', '#b56d1b', '#ffc274'] },
    cave: { sea: '#17193d', wave: '#2b2f66', a: '#6d6bb0', b: '#6260a4', side: '#45438a', low: '#302e68', wall: 'crystal', w: ['#5fe0e6', '#2a9fb8', '#c9fbff'] },
    snow: { sea: '#5aa8dc', wave: '#a3d6f5', a: '#f5fbff', b: '#e3f0fa', side: '#a9c6de', low: '#7fa3c2', wall: 'pine', w: ['#2f8f6b', '#1f6b50', '#ffffff'] },
    desert: { sea: '#b4532a', wave: '#cf6d3e', a: '#ffc777', b: '#f8ba64', side: '#d98a3a', low: '#a9601f', wall: 'cactus', w: ['#3c9e57', '#2b7a41', '#ff7ab8'] },
    space: { sea: '#0d1130', wave: '#ffffff', a: '#d5d9ee', b: '#c5cae5', side: '#7b7fb5', low: '#54588c', wall: 'crate', w: ['#7a86ff', '#4c56c9', '#b9c0ff'] },
  };
  const PAINTS = { red: ['#ff5a5f', '#d13b40'], blue: ['#3d8bff', '#2467d1'], yellow: ['#ffd23d', '#dba91a'], green: ['#23c47e', '#12965c'] };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, box = (c, col, x, y, w, h, r) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
  const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const ball = (c, col, x, y, r, r2 = r) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r2, 0, 0, 7); c.fill(); };

  /** Bix. (0, 0) is where the feet are, 1 is as wide as a tile. a: where Bix looks (0 = at you, going round). */
  function bix(c, a, o = {}) {
    const s = Math.sin(a), f = Math.cos(a), sq = o.squash || 0, side = Math.abs(s);
    c.save(); c.scale(1 + sq * .5, 1 - sq);
    box(c, '#2a3150', -.25, -.13, .5, .16, .07); for (const k of [-1, 0, 1]) ball(c, '#8d97bd', k * .15 + (o.roll || 0) % .15 * s, -.05, .038);
    const ant = -.66 - (o.bob || 0) * .5; c.strokeStyle = '#5b6488'; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -.52); c.quadraticCurveTo(0, ant + .06, -(o.sway || 0), ant); c.stroke();
    ball(c, o.mood === 'sad' ? '#8d97bd' : '#ffd23d', -(o.sway || 0), ant - .01, .06); ball(c, '#fff6cf', -(o.sway || 0) - .016, ant - .028, .02);
    for (const k of [-1, 1]) if (k * s < .85) box(c, '#c9551b', k * .315 * (1 - side * .55) - .045, -.38, .09, .17, .04);
    box(c, '#d95f1e', -.31, -.56, .62, .48, .13); box(c, '#ff8b3e', -.31, -.56, .62, .41, .13); box(c, '#ffb27a', -.24, -.535, .3, .045, .03);
    if (f > -.3) {
      const w = .44 * (.45 + .55 * Math.max(0, f)), x = s * .19; box(c, '#182040', x - w / 2, -.48, w, .27, .08);
      const e = Math.max(.25, f) * .1 + .005, look = s * .035, y = -.35, col = o.mood === 'sad' ? '#ff8f9c' : '#7ff5e4', lid = o.blink ? .012 : .055;
      for (const k of side > .8 ? [Math.sign(s) * .4] : [-1, 1]) {
        if (o.mood === 'happy') { c.strokeStyle = col; c.lineWidth = .032; c.beginPath(); c.arc(x + k * e + look, y + .025, .045, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
        else if (o.mood === 'sad') { c.strokeStyle = col; c.lineWidth = .03; const q = x + k * e + look; c.beginPath(); c.moveTo(q - .035, y - .035); c.lineTo(q + .035, y + .035); c.moveTo(q + .035, y - .035); c.lineTo(q - .035, y + .035); c.stroke(); }
        else ball(c, col, x + k * e + look, y, .036, lid);
      }
      if (o.mood === 'happy' && f > .6) { c.strokeStyle = '#7ff5e4'; c.lineWidth = .024; c.beginPath(); c.arc(x, y + .03, .06, .5, Math.PI - .5); c.stroke(); }
    } else { box(c, '#d95f1e', -.15 + s * .1, -.45, .3, .2, .05); for (let i = 0; i < 3; i++) box(c, '#ffb27a', -.1 + s * .1, -.42 + i * .055, .2, .022, .01); }
    c.restore();
  }
  const WALLS = {
    bush(c, w, v) { ball(c, w[1], 0, -.12, .43, .3); ball(c, w[0], 0, -.24, .42, .3); ball(c, w[0], -.2, -.34, .22); ball(c, w[0], .2, -.36, .24); ball(c, w[0], 0, -.48, .22); ball(c, '#ffffff22', -.12, -.46, .16, .1); if (v > .4) for (const [x, y] of [[-.22, -.22], [.12, -.3], [.02, -.52]]) ball(c, w[2], x, y, .045); },
    rock(c, w, v) { const k = v > .5 ? 1 : -1; c.scale(k, 1); poly(c, w[1], -.44, .06, -.42, -.3, -.15, -.56, .2, -.5, .44, -.18, .42, .06); poly(c, w[0], -.42, -.3, -.15, -.56, .2, -.5, .1, -.2, -.2, -.14); poly(c, w[2], -.15, -.56, .2, -.5, .1, -.36, -.12, -.38); },
    crate(c, w) { box(c, w[1], -.44, -.5, .88, .56, .07); box(c, w[0], -.44, -.62, .88, .5, .08); c.strokeStyle = w[2]; c.lineWidth = .05; rr(c, -.36, -.55, .72, .36, .05); c.stroke(); c.beginPath(); c.moveTo(-.34, -.22); c.lineTo(.34, -.52); c.stroke(); box(c, w[0], -.38, -.09, .2, .09, .02); box(c, w[0], .18, -.09, .2, .09, .02); },
    crystal(c, w, v) { ball(c, '#2b2a5c', 0, 0, .4, .13); const k = v > .5 ? 1 : -1; for (const [x, h, r] of [[-.22 * k, .4, .13], [.24 * k, .32, .11], [0, .72, .17]]) { poly(c, w[1], x - r, .02, x - r, -h * .7, x, -h, x, .06); poly(c, w[0], x, .06, x, -h, x + r, -h * .7, x + r, .02); poly(c, w[2], x - r * .5, -h * .6, x - r * .5, -h * .78, x, -h, x, -h * .7); } },
    pine(c, w) { box(c, '#7a5230', -.07, -.14, .14, .18, .03); for (const [y, r] of [[-.08, .4], [-.32, .32], [-.54, .23]]) { poly(c, w[1], -r, y, 0, y - .4, r, y); poly(c, w[0], -r, y - .03, 0, y - .4, r * .55, y - .03); poly(c, w[2], -r * .42, y - .24, 0, y - .41, r * .42, y - .24, r * .1, y - .2); } },
    cactus(c, w, v) { ball(c, '#00000022', 0, .02, .3, .09); const k = v > .5 ? 1 : -1; box(c, w[1], -.13, -.72, .26, .76, .13); box(c, w[0], -.13, -.72, .18, .74, .1); box(c, w[1], k > 0 ? .1 : -.36, -.36, .26, .13, .06); box(c, w[0], k > 0 ? .24 : -.36, -.56, .12, .32, .06); ball(c, w[2], 0, -.72, .08); },
  };

  function make(canvas) {
    const c = canvas.getContext('2d'); let W = null, T = THEMES.meadow, S = 40, ox = 0, oy = 0, w = 0, h = 0, dpr = 1, ground = null, sprites = [], run = null, parts = [], say = null, mood = '', last = 0, on = false, hint = true;
    const at = { x: 0, y: 0, a: 0, hop: 0, sink: 0, sq: 0 }, angle = d => [Math.PI / 2, 0, -Math.PI / 2, Math.PI][d];
    function size() {
      const r = canvas.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (W) layout();
    }
    function layout() {
      S = Math.min((w - 20) / (W.w + .3), (h - 16) / (W.h + 1.15), 92); ox = (w - S * W.w) / 2; oy = (h - S * (W.h + .35)) / 2 + S * .32;
      sprites = [0, 1].map(v => { const e = document.createElement('canvas'), z = Math.ceil(S * 1.1 * dpr); e.width = z; e.height = z; const g = e.getContext('2d'); g.scale(S * dpr, S * dpr); g.translate(.55, .92); WALLS[T.wall](g, T.w, v); return e; }); floor();
    }
    function floor() {      // everything that stands still, drawn once
      ground = document.createElement('canvas'); ground.width = canvas.width; ground.height = canvas.height; const g = ground.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = T.sea; g.fillRect(0, 0, w, h);
      if (T.wave === '#ffffff') for (let i = 0; i < 70; i++) ball(g, `rgba(255,255,255,${.25 + hash(i, 3) * .6})`, hash(i, 1) * w, hash(i, 2) * h, .6 + hash(i, 4) * 1.1);
      g.translate(ox, oy); g.scale(S, S);
      for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) if (W.at(x, y) !== '~' && W.at(x, y + 1) === '~') { box(g, T.low, x, y + .5, 1, .84, .08); box(g, T.side, x, y + .5, 1, .7, .08); }
      for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
        const i = y * W.w + x; if (W.tile[i] === '~') continue; const p = PAINTS[W.paint[i]], want = PAINTS[W.want[i]], d = .025;
        if (W.planks.has(i)) { box(g, '#8a5a2b', x + d, y + d, 1 - 2 * d, 1 - 2 * d, .06); for (let k = 0; k < 4; k++) box(g, k % 2 ? '#d79a55' : '#e2a862', x + .05, y + .045 + k * .232, .9, .2, .04); continue; }
        box(g, (x + y) % 2 ? T.b : T.a, x, y, 1, 1, .06);
        if (p) { box(g, p[1], x + .05, y + .05, .9, .9, .12); box(g, p[0], x + .05, y + .05, .9, .83, .12); }
        if (want && W.paint[i] !== W.want[i]) { g.globalAlpha = .3; box(g, want[0], x + .1, y + .1, .8, .8, .12); g.globalAlpha = 1; g.strokeStyle = want[1]; g.lineWidth = .06; g.setLineDash([.16, .11]); rr(g, x + .13, y + .13, .74, .74, .1); g.stroke(); g.setLineDash([]); }
        if (!p && !want && W.tile[i] === '.' && hash(x, y) > .78 && !W.gem[i]) for (let k = 0; k < 3; k++) box(g, 'rgba(255,255,255,.35)', x + .2 + hash(x + k, y) * .6, y + .2 + hash(x, y + k) * .6, .06, .06, .02);
        if (W.num[i]) { box(g, '#00000026', x + .16, y + .2, .68, .68, .14); box(g, '#ffffff', x + .16, y + .14, .68, .68, .14); g.fillStyle = '#1b2447'; g.font = '700 .5px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(W.num[i], x + .5, y + .5); }
      }
    }
    const spark = (x, y, col, n = 9, up = 1) => { if (GS.calm()) n = Math.min(n, 3); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = .8 + Math.random() * 1.8; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - up * 1.4, t: 0, l: .45 + Math.random() * .4, col, r: .03 + Math.random() * .05 }); } };
    /** Bix has just done something: show how it gets there. */
    function step(name, why, ms) {
      const f = { x: at.x, y: at.y, a: at.a }; let ta = angle(W.d); while (ta - f.a > Math.PI) ta -= 2 * Math.PI; while (f.a - ta > Math.PI) ta += 2 * Math.PI;
      const dx = World.DX[W.d], dy = World.DY[W.d]; at.sink = 0; run = { name, why, f, tx: W.x, ty: W.y, ta, t: 0, ms: Math.max(1, ms), dx, dy, hit: false };
      if (['paint', 'place', 'take'].includes(name)) floor(); if (ms < 2) frame(0);
    }
    function tween(dt) {
      if (!run) return; run.t = Math.min(1, run.t + dt / run.ms); const k = run.t, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = run, arc = Math.sin(k * Math.PI);
      if (q.why === 'wall') { const b = arc * .32; at.x = q.f.x + q.dx * b; at.y = q.f.y + q.dy * b; at.sq = k > .4 && k < .7 ? .18 : 0; if (k > .45 && !q.hit) { q.hit = true; spark(q.f.x + .5 + q.dx * .5, q.f.y + .3 + q.dy * .5, '#ffffff', 8); } }
      else if (q.why === 'water') { at.x = q.f.x + q.dx * e; at.y = q.f.y + q.dy * e; at.hop = arc * .3; if (k > .6) at.sink = (k - .6) / .4; if (k > .65 && !q.hit) { q.hit = true; spark(q.f.x + .5 + q.dx, q.f.y + .6 + q.dy, T.wave, 16, 1.6); } }
      else { at.x = q.f.x + (q.tx - q.f.x) * e; at.y = q.f.y + (q.ty - q.f.y) * e; at.a = q.f.a + (q.ta - q.f.a) * e; at.hop = q.name === 'move' ? arc * .16 : q.name === 'say' ? 0 : arc * .07; at.sq = q.name === 'move' ? (k < .12 || k > .9 ? .08 : -.04 * arc) : q.name === 'take' || q.name === 'paint' ? arc * .16 : 0;
        if (!q.hit && k > .4 && !q.why && (q.name === 'take' || q.name === 'paint' || q.name === 'place')) { q.hit = true; spark(W.x + .5 + (q.name === 'place' ? q.dx : 0), W.y + .4 + (q.name === 'place' ? q.dy : 0), q.name === 'take' ? '#ff6fb5' : q.name === 'paint' ? PAINTS[W.paint[W.here()]][0] : '#e2a862', 11); } }
      if (k >= 1) { run = null; at.hop = 0; at.sq = 0; }
    }
    function frame(dt) {
      if (!W || !ground) return; tween(dt); const calm = GS.calm(), t = calm ? 0 : last / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ground, 0, 0); c.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr);
      if (T.wave !== '#ffffff') { c.strokeStyle = T.wave; c.lineWidth = .045; c.lineCap = 'round'; const n = Math.ceil(w / S / 2.2), m = Math.ceil(h / S / 1.3); for (let j = -1; j < m; j++) for (let i = -1; i < n; i++) { const x = i * 2.2 - ox / S + hash(i, j) * 1.5 + Math.sin(t * .7 + j) * .12, y = j * 1.3 - oy / S + .7 + hash(j, i) * .5; if ([0, .4].some(d => [-.15, .35].some(z => W.at(Math.floor(x + d), Math.floor(y + z)) !== '~' || W.at(Math.floor(x + d), Math.floor(y + z - .5)) !== '~'))) continue; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .1, y - .08, x + .2, y); c.quadraticCurveTo(x + .3, y + .08, x + .4, y); c.stroke(); } }
      const by = Math.round(at.y + (run && run.dy > 0 && run.name === 'move' && run.t > .5 ? .2 : 0));
      if (hint && !at.sink && mood !== 'happy') { c.save(); c.translate(W.x + .5, W.y + .5); c.rotate(W.d * Math.PI / 2); c.globalAlpha = .5; poly(c, '#ffffff', .6 + Math.sin(t * 4) * .03, 0, .46, -.13, .46, .13); c.restore(); }
      for (let y = 0; y < W.h; y++) {
        for (let x = 0; x < W.w; x++) {
          const i = y * W.w + x;
          if (W.gem[i]) { const b = Math.sin(t * 2.6 + x) * .04; ball(c, 'rgba(0,0,0,.18)', x + .5, y + .74, .17, .06); c.save(); c.translate(x + .5, y + .42 + b); poly(c, '#d92c86', -.23, -.06, -.13, -.2, .13, -.2, .23, -.06, 0, .25); poly(c, '#ff6fb5', -.23, -.06, -.1, -.06, 0, .25); poly(c, '#ffa9d4', -.13, -.2, .13, -.2, .1, -.06, -.1, -.06); poly(c, '#ff8cc6', -.1, -.06, .1, -.06, 0, .25); c.restore(); }
          if (i === W.flag) { const v = Math.sin(t * 3) * .04; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .05; c.beginPath(); c.ellipse(x + .5, y + .62, .34, .2, 0, 0, 7); c.stroke(); box(c, '#f4f6ff', x + .29, y - .32, .06, .96, .03); c.fillStyle = '#ffc21a'; c.beginPath(); c.moveTo(x + .35, y - .3); c.quadraticCurveTo(x + .55, y - .38 + v, x + .84, y - .27 + v); c.lineTo(x + .84, y + .05 + v); c.quadraticCurveTo(x + .55, y - .04 + v, x + .35, y + .06); c.fill(); poly(c, '#c98d00', x + .5, y - .16 + v, x + .57, y - .08 + v, x + .72, y - .22 + v, x + .72, y - .14 + v, x + .57, y + .01 + v, x + .5, y - .08 + v); }
        }
        if (y === Math.max(0, Math.min(W.h - 1, by))) robot(t);
        for (let x = 0; x < W.w; x++) if (W.tile[y * W.w + x] === '#') c.drawImage(sprites[hash(x, y) > .5 ? 1 : 0], x - .05, y - .17 + .05, 1.1, 1.1);
      }
      if (at.y > W.h - .5) robot(t);
      for (const p of parts) { p.t += dt / 1000; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 5 * dt / 1000; c.globalAlpha = Math.max(0, 1 - p.t / p.l); box(c, p.col, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, p.r * .5); } c.globalAlpha = 1; parts = parts.filter(p => p.t < p.l);
      if (say) bubble();
    }
    function robot(t) {
      c.save(); c.translate(at.x + .5, at.y + .74); if (!at.sink) ball(c, 'rgba(0,0,0,.2)', 0, .02, .29 - at.hop * .3, .1); if (at.sink) { c.beginPath(); c.rect(-1, -2, 2, 2.06); c.clip(); c.translate(0, at.sink * .75); }
      const cheer = mood === 'happy' && !GS.calm() ? Math.abs(Math.sin(t * 6)) * .16 : 0; c.translate(0, -at.hop - cheer); const k = 1.12; c.scale(k, k);
      bix(c, mood === 'happy' && !run ? Math.sin(t * 3) * .5 : at.a, { squash: at.sq, mood, blink: t % 3.7 > 3.55, sway: Math.sin(t * 2) * .02 + (run && run.name === 'move' ? run.dx * .05 : 0), roll: at.x + at.y }); c.restore();
    }
    function bubble() {
      c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); const f = Math.max(13, Math.min(19, S * .28)); c.font = `600 ${f}px Rubik, sans-serif`; let s = say; while (c.measureText(s).width > w - 60 && s.length > 4) s = s.slice(0, -2).trimEnd() + (s.endsWith('…') ? '' : '…'); const tw = c.measureText(s).width + 22, th = f + 15;
      const px = ox + (at.x + .5) * S; let y = oy + (at.y - .2) * S - th; const x = Math.max(8, Math.min(w - tw - 8, px - tw / 2)); if (y < 5) y = 5; box(c, 'rgba(16,22,43,.25)', x, y + 3, tw, th, 11); box(c, '#ffffff', x, y, tw, th, 11); poly(c, '#ffffff', px - 7, y + th - 1, px + 7, y + th - 1, px, y + th + 7); c.fillStyle = '#10162b'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(s, x + 11, y + th / 2 + 1); c.restore();
    }
    function place() { at.x = W.x; at.y = W.y; at.a = angle(W.d); at.hop = at.sink = at.sq = 0; run = null; }
    function loop(now) { if (!on) return; requestAnimationFrame(loop); const dt = Math.min(50, now - last); last = now; if (document.hidden || !canvas.offsetParent) return; frame(dt); }
    new ResizeObserver(() => { size(); if (W) frame(0); }).observe(canvas);
    return {
      load(world, theme) { W = world; T = THEMES[theme] || THEMES.meadow; mood = ''; say = null; parts = []; if (!w) size(); if (w) layout(); place(); frame(0); }, set(world) { const same = W && W.tile.join() === world.tile.join() && W.paint.join() === world.paint.join(); W = world; place(); say = null; if (!same) floor(); frame(0); },
      step, say(t) { say = t || null; }, mood(m) { mood = m; }, hint(v) { hint = v; }, get busy() { return !!run; }, start() { if (!on) { on = true; last = performance.now(); requestAnimationFrame(loop); } }, stop() { on = false; }, frame, spark, get world() { return W; }, sizes: () => ({ S, w, h }),
    };
  }
  return { make, bix, THEMES, PAINTS };
})();
