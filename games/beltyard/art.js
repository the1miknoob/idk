/* art.js: every picture in the game, drawn with code. Pictures are kept as small canvases, so drawing thousands is quick. */
'use strict';
const ART = (() => {
  const { ITEMS, K, KIND } = DATA, TAU = Math.PI * 2;
  let c;                                                  // the drawing we're working on (1 = one block)
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const key = (x, y, w, h, r, top, edge, dep = .1) => { box(x, y + dep, w, h - dep, r, edge); box(x, y, w, h - dep, r, top); };   // a block with a darker lower edge
  const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const poly = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fill(); };
  const line = (p, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke(); };
  const ring = (x, y, r, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  const gear = (x, y, r, n, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i - .5) / (n * 4) * TAU, q = i % 4 < 2 ? r : r * .76; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  const down = (f, y) => { c.save(); c.translate(0, y); f(); c.restore(); };

  /* ---- things (in a box from -.5 to .5) ---- */
  const rock = (a, b) => {
    const p = [[-.4, .06], [-.24, -.28], [.1, -.36], [.38, -.12], [.34, .2], [-.08, .3]];
    down(() => poly(p, b), .09); poly(p, a); poly([[-.24, -.28], [.1, -.36], [.02, -.08], [-.4, .06]], 'rgba(255,255,255,.32)'); poly([[.02, -.08], [.38, -.12], [.34, .2], [-.08, .3]], 'rgba(0,0,0,.1)');
  };
  const drop = (a, b) => { const f = q => { c.fillStyle = q; c.beginPath(); c.moveTo(0, -.42); c.bezierCurveTo(.12, -.18, .32, -.04, .32, .14); c.arc(0, .12, .32, 0, Math.PI); c.bezierCurveTo(-.32, -.04, -.12, -.18, 0, -.42); c.fill(); }; down(() => f(b), .06); f(a); dot(-.12, .14, .07, 'rgba(255,255,255,.65)'); };
  const plate = (a, b) => { key(-.4, -.14, .72, .46, .08, b, b, .02); key(-.32, -.32, .74, .5, .08, a, b, .1); line([[-.2, -.2], [.06, -.2]], 'rgba(255,255,255,.75)', .06); };
  const THING = [null,
    (a, b) => { rock(a, b); dot(.1, .1, .05, '#fff'); dot(-.14, .02, .04, '#fff'); }, (a, b) => { rock(a, b); dot(.12, .06, .06, '#ffd2a8'); dot(-.12, .1, .04, '#ffd2a8'); }, rock, rock,
    (a, b) => { const p = [[-.44, .24], [-.2, -.06], [0, -.28], [.2, -.06], [.44, .24]]; down(() => poly(p, b), .09); poly(p, a); dot(-.1, .06, .04, b); dot(.12, .12, .04, b); dot(.02, -.08, .035, b); },
    (a, b) => { rock(a, b); poly([[-.02, -.2], [.1, -.02], [0, .16], [-.12, -.02]], '#eaffd6'); }, drop, drop, plate, plate,
    (a, b) => { key(-.42, -.28, .84, .56, .06, a, b, .12); line([[-.42, -.06], [.42, -.06]], b, .05); line([[0, -.28], [0, -.06]], b, .05); line([[-.2, -.06], [-.2, .15]], b, .05); line([[.22, -.06], [.22, .15]], b, .05); },
    (a, b) => { key(-.36, -.38, .72, .74, .1, b, b, .06); box(-.29, -.31, .58, .56, .06, a); line([[-.16, .08], [.12, -.2]], '#fff', .08); line([[.02, .12], [.18, -.04]], '#fff', .05); },
    (a, b) => { for (const [y, q] of [[.09, b], [0, a]]) { box(-.4, -.34 + y, .8, .2, .04, q); box(-.13, -.2 + y, .26, .34, 0, q); box(-.4, .06 + y, .8, .2, .04, q); } line([[-.28, -.25], [.02, -.25]], 'rgba(255,255,255,.6)', .05); },
    (a, b) => { down(() => gear(0, 0, .42, 8, b), .07); gear(0, 0, .42, 8, a); dot(0, 0, .15, b); dot(0, .02, .11, '#fff6d8'); },
    (a, b) => { key(-.36, -.34, .16, .7, .05, '#f4e3c8', '#c7ab7f', .06); key(.2, -.34, .16, .7, .05, '#f4e3c8', '#c7ab7f', .06); box(-.22, -.25, .44, .48, .04, b); for (const y of [-.2, -.06, .08]) box(-.22, y, .44, .09, .04, a); },
    (a, b) => { dot(0, .05, .42, b); dot(0, 0, .42, a); dot(0, 0, .24, '#dfe5ee'); for (let i = 0; i < 3; i++) line([[Math.cos(i * 1.05) * .2, Math.sin(i * 1.05) * .2], [-Math.cos(i * 1.05) * .2, -Math.sin(i * 1.05) * .2]], '#8f9bb0', .05); dot(0, 0, .07, b); },
    (a, b) => { for (const q of [-.22, 0, .22]) { line([[-.42, q], [.42, q]], '#cfd6e2', .07); line([[q, -.42], [q, .42]], '#cfd6e2', .07); } key(-.32, -.32, .64, .66, .08, a, b, .07); box(-.15, -.17, .3, .28, .04, '#14402b'); dot(-.22, -.22, .035, '#d8ffe9'); },
    (a, b) => { key(-.38, -.26, .76, .6, .08, a, b, .12); for (const x of [-.18, .18]) { dot(x, -.18, .13, b); dot(x, -.23, .13, '#ffcfe8'); } },
    (a, b) => { key(-.38, -.12, .76, .5, .08, a, b, .12); for (const x of [-.24, 0, .24]) key(x - .08, -.4, .16, .32, .04, '#dfe5ee', '#8f9bb0', .05); dot(.2, .08, .1, '#fff'); dot(.2, .08, .05, b); },
    (a, b) => { box(-.12, -.42, .24, .14, .04, '#dfe5ee'); key(-.27, -.32, .54, .74, .1, a, b, .1); poly([[.05, -.2], [-.14, .06], [0, .06], [-.05, .24], [.14, -.02], [0, -.02]], '#fff'); },
    (a, b) => { c.fillStyle = b; c.beginPath(); c.moveTo(-.2, -.02); c.quadraticCurveTo(-.18, -.38, 0, -.46); c.quadraticCurveTo(.18, -.38, .2, -.02); c.fill(); key(-.2, -.06, .4, .5, .05, a, b, .08); line([[-.1, .02], [-.1, .28]], 'rgba(255,255,255,.65)', .06); },
    (a, b) => { const f = q => { c.fillStyle = q; c.beginPath(); c.moveTo(0, -.4); c.lineTo(.36, -.27); c.quadraticCurveTo(.38, .2, 0, .36); c.quadraticCurveTo(-.38, .2, -.36, -.27); c.fill(); }; down(() => f(b), .08); f(a); poly([[0, -.4], [.36, -.27], [.28, .08], [0, .36]], 'rgba(0,0,0,.12)'); dot(0, -.05, .1, '#f4f7e6'); },
    (a, b) => { box(-.1, -.44, .3, .12, .04, b); key(-.34, -.34, .68, .76, .1, a, b, .1); line([[-.17, -.14], [.17, .14]], '#fff', .07); line([[.17, -.14], [-.17, .14]], '#fff', .07); },
    (a, b) => { c.fillStyle = b; c.beginPath(); c.moveTo(-.32, .4); c.quadraticCurveTo(-.32, -.2, 0, -.44); c.quadraticCurveTo(.32, -.2, .32, .4); c.fill(); c.fillStyle = a; c.beginPath(); c.moveTo(-.32, .3); c.quadraticCurveTo(-.32, -.24, 0, -.46); c.quadraticCurveTo(.32, -.24, .32, .3); c.fill(); poly([[-.14, -.28], [0, -.46], [.14, -.28]], '#e65f5f'); dot(0, .02, .12, '#6293f3'); },
    (a, b) => { box(-.12, .22, .24, .14, 0, '#8f9bb0'); box(-.26, .33, .52, .09, .04, '#8f9bb0'); key(-.42, -.38, .84, .64, .08, '#dfe5ee', '#8f9bb0', .08); box(-.33, -.3, .66, .4, .04, b); line([[-.22, -.18], [.06, -.18]], a, .07); line([[-.22, -.02], [.18, -.02]], '#fff', .07); },
    (a, b) => { c.save(); c.rotate(.6); key(-.13, -.44, .26, .88, .1, a, b, .06); box(-.16, -.46, .32, .13, .04, '#8f9bb0'); box(-.16, .32, .32, .13, .04, '#8f9bb0'); c.restore(); line([[-.02, -.12], [-.1, .02]], '#fff', .06); },
    (a, b) => { line([[-.3, .28], [.02, -.02]], '#8f9bb0', .15); key(-.44, .1, .32, .3, .08, b, b, .04); c.save(); c.translate(.12, -.12); c.rotate(-.78); key(-.3, -.16, .56, .34, .12, a, b, .08); c.restore(); dot(.3, -.3, .1, '#dfe5ee'); },
    (a, b) => { ring(0, .04, .36, b, .12); ring(0, 0, .36, '#dfe5ee', .11); dot(0, 0, .24, b); dot(0, -.02, .21, a); dot(-.06, -.08, .08, '#fff'); },
  ];
  function item(ctx, id, x, y, s) { if (!THING[id]) return; c = ctx; c.save(); c.translate(x, y); c.scale(s, s); THING[id](ITEMS[id].c, ITEMS[id].d); c.restore(); }

  /* ---- machines (top left corner is 0, 0) ---- */
  const bolts = (s, col, i = .22) => { for (const x of [i, s - i]) for (const y of [i, s - i - .1]) dot(x, y, .07, col); };
  const base = (s, top, edge, r = .22) => { box(.03, .16, s - .06, s - .1, r, 'rgba(0,0,0,.2)'); key(.05, .03, s - .1, s - .07, r, top, edge, .17); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(.13, .08, s - .26, .07, .035); c.fill(); };
  // ✏️ EDIT: colors of the machines [top, edge]
  const COLOR = { [K.DRILL]: ['#f9bd3c', '#bf7f14'], [K.SMELT]: ['#cf6248', '#8c3825'], [K.MAKER]: ['#5b8df5', '#345cba'], [K.BOX]: ['#d79a55', '#96642c'], [K.BIN]: ['#98a3b8', '#66718a'], [K.PUMP]: ['#37bfae', '#1f8378'],
    [K.MIXER]: ['#a678f5', '#6f45bd'], [K.BUILDER]: ['#4a5b85', '#2b3858'], [K.BIGDRILL]: ['#f58a3a', '#b1561a'], [K.BURNER]: ['#69738d', '#434b61'], [K.WHEEL]: ['#c48a4e', '#875a29'], [K.SOLAR]: ['#dfe6f2', '#9aa6bc'],
    [K.STEAM]: ['#8f9db8', '#5d6a86'], [K.REACTOR]: ['#eef2f8', '#a8b3c7'], [K.DRONE]: ['#525c79', '#333b54'], [K.TURRET]: ['#7f9a5a', '#55693a'], [K.HUB]: ['#7c6cf2', '#4d3fb8'], [K.SOURCE]: ['#46b872', '#2a7f4b'], [K.SINK]: ['#f28f4b', '#b05d22'] };
  const BODY = {
    [K.DRILL]() { bolts(2, '#8a5a0c'); dot(1, .97, .66, '#8a5a0c'); dot(1, .95, .62, '#2c303c'); },
    [K.BIGDRILL]() { bolts(3, '#7c3a0e', .3); dot(1.5, 1.46, 1.08, '#7c3a0e'); dot(1.5, 1.43, 1.03, '#2c303c'); box(1.3, .12, .4, .3, .08, '#ffd25e'); },
    [K.SMELT]() { for (const [x, y, w] of [[.2, .26, .4], [1.35, .26, .42], [.2, 1.5, .5], [1.2, 1.5, .55]]) box(x, y, w, .1, .03, 'rgba(0,0,0,.13)'); key(.32, .42, 1.36, 1.02, .24, '#7a2f1e', '#5c2114', .06); box(.42, .54, 1.16, .78, .18, '#1f1512'); key(1.42, .1, .34, .4, .1, '#4d5466', '#2b303d', .1); },
    [K.MAKER]() { bolts(2, '#24428c'); key(.34, .34, 1.32, 1.24, .2, '#2b4b9c', '#24428c', .05); box(.42, .42, 1.16, 1.08, .15, '#e9f0ff'); },
    [K.BOX]() { box(.16, .22, 1.68, 1.42, .1, '#c08442'); for (const y of [.56, .92, 1.28]) line([[.2, y], [1.8, y]], '#96642c', .05); line([[.24, .28], [.24, 1.58]], '#eebb7d', .1); line([[1.76, .28], [1.76, 1.58]], '#eebb7d', .1); box(.52, .42, .96, .96, .16, '#fff3e0'); },
    [K.BIN]() { box(.17, .15, .66, .56, .16, '#2c303c'); line([[.32, .3], [.68, .58]], '#e65f5f', .09); line([[.68, .3], [.32, .58]], '#e65f5f', .09); },
    [K.PUMP]() { bolts(2, '#14605a'); dot(1, .97, .64, '#14605a'); dot(1, .94, .58, '#0f3f4a'); },
    [K.MIXER]() { bolts(2, '#55329a'); dot(1, .98, .74, '#55329a'); dot(1, .94, .69, '#e9defc'); dot(1, .94, .58, '#c9adf8'); },
    [K.BUILDER]() { bolts(3, '#1e2942', .28); key(.42, .42, 2.16, 2.06, .2, '#2b3858', '#1e2942', .06); box(.55, .55, 1.9, 1.76, .12, '#dfe7f7'); for (let i = 0; i < 5; i++) poly([[.6 + i * .4, .14], [.8 + i * .4, .14], [.7 + i * .4, .34], [.5 + i * .4, .34]], '#ffce4a'); },
    [K.BURNER]() { bolts(2, '#343b4e'); key(.36, .4, 1.28, 1.08, .2, '#343b4e', '#262c3b', .05); box(.46, .52, 1.08, .82, .14, '#15171f'); key(.2, .1, .36, .4, .1, '#434b61', '#262c3b', .1); },
    [K.WHEEL]() { key(.12, .8, 1.76, .34, .1, '#8b5d2d', '#5f3d19', .08); },
    [K.SOLAR]() { for (const x of [.16, 1.04]) for (const y of [.14, .92]) { box(x, y, .8, .7, .06, '#2b4f9e'); box(x + .05, y + .05, .32, .27, .03, '#4c78d6'); box(x + .43, y + .05, .32, .27, .03, '#3c66c0'); box(x + .05, y + .37, .32, .27, .03, '#3c66c0'); box(x + .43, y + .37, .32, .27, .03, '#345bb0'); } },
    [K.STEAM]() { bolts(3, '#4b5670', .26); key(.32, .36, 1.1, 2.1, .3, '#d8685a', '#97392d', .12); for (const y of [.8, 1.35, 1.9]) line([[.4, y], [1.34, y]], '#97392d', .06); dot(2.08, 1.72, .62, '#4b5670'); key(1.7, .3, .7, .56, .12, '#434b61', '#2b3142', .12); },
    [K.REACTOR]() { bolts(3, '#8f9bb0', .26); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(1.5 + Math.cos(a) * 1.16, 1.42 + Math.sin(a) * 1.16, .13, '#ffce4a'); } dot(1.5, 1.46, 1.02, '#8f9bb0'); dot(1.5, 1.42, 1, '#cdd6e4'); dot(1.5, 1.42, .72, '#20342a'); },
    [K.DRONE]() { bolts(2, '#ffce4a', .24); ring(1, .96, .62, '#ffce4a', .09); line([[.8, .7], [.8, 1.22]], '#fff', .11); line([[1.2, .7], [1.2, 1.22]], '#fff', .11); line([[.8, .96], [1.2, .96]], '#fff', .11); },
    [K.TURRET]() { bolts(2, '#3f4f2a'); dot(1, .99, .62, '#3f4f2a'); dot(1, .94, .6, '#9cb873'); },
    [K.HUB]() {
      for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) { const v = i + .5, [x, y] = [[3.74, v], [v, 3.66], [.26, v], [v, .24]][s]; box(x - .28, y - .28, .56, .56, .1, '#3b3190'); c.save(); c.translate(x, y); c.rotate(s * Math.PI / 2 + Math.PI); poly([[-.1, -.13], [.12, 0], [-.1, .13]], '#ffd25e'); c.restore(); }
      key(.58, .56, 2.84, 2.84, .34, '#f4f2ff', '#bdb3f7', .16); dot(2, 1.94, 1.2, '#dcd6ff'); dot(2, 1.94, 1.04, '#fff');
    },
    [K.SOURCE]() { box(.18, .18, 1.64, 1.46, .14, '#2a7f4b'); box(.26, .26, 1.48, 1.3, .1, '#dff6e7'); },
    [K.SINK]() { box(.18, .18, 1.64, 1.46, .14, '#b05d22'); box(.26, .26, 1.48, 1.3, .1, '#fff1e4'); },
  };
  const pics = new Map();
  let size = 0;
  function pic(name, w, h, draw) {                        // draw once, keep it
    let p = pics.get(name);
    if (!p) {
      const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h)), off = typeof OffscreenCanvas !== 'undefined', old = c;
      if (off) p = new OffscreenCanvas(W, H); else { p = document.createElement('canvas'); p.width = W; p.height = H; }
      c = p.getContext('2d'); draw(c, p); c = old; if (off) p = p.transferToImageBitmap();   // bitmaps draw a lot faster
      pics.set(name, p);
    }
    return p;
  }
  function scale(S) { if (S !== size) { size = S; for (const p of pics.values()) if (p.close) p.close(); pics.clear(); } }
  const machine = k => pic('m' + k, KIND[k].s * size, (KIND[k].s + .12) * size, () => { c.scale(size, size); if (k === K.WHEEL) BODY[k](); else { base(KIND[k].s, ...COLOR[k], KIND[k].s === 1 ? .2 : .26); BODY[k](); } });

  // moving parts, drawn around their middle
  const PART = {
    bit: [1.2, () => { dot(0, 0, .5, '#5b6478'); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); poly([[0, -.08], [.2, -.5], [.44, -.3], [.12, .1]], '#dfe5ee'); poly([[.2, -.5], [.44, -.3], [.36, -.22]], '#aab5c7'); c.restore(); } dot(0, 0, .15, '#ffce4a'); }],
    cog: [.6, () => { gear(0, .02, .27, 8, '#b4831b'); gear(0, 0, .27, 8, '#ffd25e'); dot(0, 0, .09, '#b4831b'); }],
    paddle: [1.2, () => { for (let i = 0; i < 2; i++) { c.save(); c.rotate(i * Math.PI / 2); box(-.5, -.07, 1, .14, .07, '#fff'); c.restore(); } dot(0, 0, .13, '#6f45bd'); }],
    rotor: [2, () => { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); key(.3, -.11, .58, .22, .05, '#e0a868', '#8b5d2d', .05); c.restore(); } ring(0, 0, .52, '#a87338', .1); dot(0, 0, .2, '#5f3d19'); dot(0, 0, .11, '#ffd25e'); }],
    fly: [1.2, () => { ring(0, 0, .46, '#dfe5ee', .13); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); box(-.44, -.05, .88, .1, .02, '#b9c3d4'); c.restore(); } dot(0, 0, .13, '#ffce4a'); }],
    gun: [2, () => { key(-.1, -.2, .98, .15, .05, '#4b5670', '#2b3142', .04); key(-.1, .05, .98, .15, .05, '#4b5670', '#2b3142', .04); key(-.4, -.32, .7, .66, .2, '#b7cf8e', '#6b8347', .1); dot(-.05, -.02, .13, '#e65f5f'); }],
    drone: [1, () => { line([[-.28, -.28], [.28, .28]], '#434b61', .08); line([[.28, -.28], [-.28, .28]], '#434b61', .08); key(-.18, -.18, .36, .36, .1, '#fff', '#a8b3c7', .06); dot(0, -.02, .07, '#e65f5f'); }],
  };
  const part = n => pic('p' + n, PART[n][0] * size, PART[n][0] * size, (_, p) => { c.translate(p.width / 2, p.height / 2); c.scale(size, size); PART[n][1](); });

  /* ---- belts: all shapes and 12 moments of moving in one picture. Row = side it comes from * 4 + way it goes ---- */
  const PH = 12, V = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function at(from, to, u) {                              // where a thing is, u = 0 to 1 (from the middle of the block)
    const f = V[from], d = V[to];
    if (u < 0) return [f[0] * (.5 - u), f[1] * (.5 - u), 0];
    if ((from ^ to) & 1) { const a = u * Math.PI / 2, co = Math.cos(a) / 2, si = Math.sin(a) / 2; return [(f[0] + d[0]) / 2 - d[0] * co - f[0] * si, (f[1] + d[1]) / 2 - d[1] * co - f[1] * si, Math.atan2(d[1] * si - f[1] * co, d[0] * si - f[0] * co)]; }
    return [f[0] * (.5 - u) , f[1] * (.5 - u), Math.atan2(-f[1], -f[0])];
  }
  const belts = dark => pic('belts' + dark, PH * size, 16 * size, () => {
    const [bed, rail, mark] = dark ? ['#3a4258', '#5d6882', '#6d7a99'] : ['#545d75', '#8792ab', '#8e9ab8'];
    for (let f = 0; f < 4; f++) for (let d = 0; d < 4; d++) if (f !== d) for (let q = 0; q < PH; q++) {
      c.save(); c.beginPath(); c.rect(q * size, (f * 4 + d) * size, size, size); c.clip();
      c.translate((q + .5) * size, (f * 4 + d + .5) * size); c.scale(size, size);
      const way = (col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); if ((f ^ d) & 1) { const x = (V[f][0] + V[d][0]) / 2, y = (V[f][1] + V[d][1]) / 2; c.arc(x, y, .5, 0, TAU); } else { c.moveTo(V[f][0] * .51, V[f][1] * .51); c.lineTo(V[d][0] * .51, V[d][1] * .51); } c.stroke(); };
      way('rgba(0,0,0,.16)', .98); way(rail, .88); way(bed, .7);
      for (let i = -1; i < 3; i++) { const u = (i + q / PH) / 2, [x, y, a] = at(f, d, Math.max(0, u)); if (u < -.4) continue; c.save(); c.translate(x + (u < 0 ? V[f][0] * -u : 0), y + (u < 0 ? V[f][1] * -u : 0)); c.rotate(a || Math.atan2(-V[f][1], -V[f][0])); line([[-.07, -.17], [.07, 0], [-.07, .17]], mark, .075); c.restore(); }
      c.restore();
    }
  });
  // 4 straight belt blocks in one picture
  const four = (dark, d, q) => pic('four' + dark + d + '.' + q, d & 1 ? size : size * 4, d & 1 ? size * 4 : size, () => { const b = belts(dark); for (let i = 0; i < 4; i++) c.drawImage(b, q * size, ((d + 2 & 3) * 4 + d) * size, size, size, d & 1 ? 0 : i * size, d & 1 ? i * size : 0, size, size); });
  const BOXES = {                                         // the small ones that stand on belts
    [K.SPLIT]: d => { key(.04, .02, .92, .94, .2, '#ffd25e', '#c08c1c', .12); for (let i = 0; i < 4; i++) { c.save(); c.translate(.5, .43); c.rotate(i * Math.PI / 2); poly([[.2, -.12], [.36, 0], [.2, .12]], '#8a5a0c'); c.restore(); } dot(.5, .43, .1, '#8a5a0c'); },
    [K.FILTER]: d => { key(.04, .02, .92, .94, .2, '#f2f5fb', '#8f9bb0', .12); box(.14, .1, .72, .66, .12, '#3fc07c'); box(.2, .16, .6, .54, .1, '#fff'); },
    [K.CROSS]: d => { box(.02, .02, .96, .96, .16, '#7a86a0'); for (const v of [0, 1]) { c.save(); c.translate(.5, .5); c.rotate(v * Math.PI / 2); box(-.5, -.34, 1, .68, 0, '#545d75'); c.restore(); } box(.16, .16, .68, .68, .1, '#6a758f'); for (let i = 0; i < 4; i++) { c.save(); c.translate(.5, .5); c.rotate(i * Math.PI / 2); poly([[.2, -.1], [.32, 0], [.2, .1]], '#c3cde0'); c.restore(); } },
    [K.TIN]: d => { c.translate(.5, .5); c.rotate(d * Math.PI / 2); c.translate(-.5, -.5); box(.3, .02, .68, .96, .16, '#4b5670'); box(.36, .08, .62, .84, .12, '#8f9db8'); box(.3, .18, .3, .64, .1, '#15171f'); line([[.72, .32], [.84, .5], [.72, .68]], '#ffd25e', .09); },
    [K.TOUT]: d => { c.translate(.5, .5); c.rotate(d * Math.PI / 2); c.translate(-.5, -.5); box(.02, .02, .68, .96, .16, '#4b5670'); box(.02, .08, .62, .84, .12, '#8f9db8'); box(.4, .18, .3, .64, .1, '#15171f'); line([[.14, .32], [.26, .5], [.14, .68]], '#ffd25e', .09); },
  };
  const small = (k, d) => pic('s' + k + (k === K.TIN || k === K.TOUT ? d : ''), size, size, () => { c.scale(size, size); BOXES[k](d); });
  const things = () => pic('things', ITEMS.length * Math.ceil(size * .56), Math.ceil(size * .56), (_, p) => { const s = p.height; for (let i = 1; i < ITEMS.length; i++) { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse((i + .5) * s, s * .84, s * .34, s * .12, 0, 0, TAU); c.fill(); const q = c; item(q, i, (i + .5) * s, s * .48, s * .86); c = q; } });
  // two equal things behind each other, for full belts
  const pair = (id, v) => { const t = things(), s = t.height, h = size >> 1; return pic('pair' + id + v, v ? s : s + h, v ? s + h : s, () => { c.drawImage(t, id * s, 0, s, s, 0, 0, s, s); c.drawImage(t, id * s, 0, s, s, v ? 0 : h, v ? h : 0, s, s); }); };
  // a picture for a button or a card
  function icon(el, what, px) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), s = Math.round(px * dpr), old = c;
    el.width = el.height = s; el.style.width = el.style.height = px + 'px'; c = el.getContext('2d');
    if (what > 0) item(c, what, s / 2, s / 2, s * .9);
    else {
      const k = -what, n = KIND[k].s;
      c.scale(s / (n + .1), s / (n + .1)); c.translate(.05, 0);
      if (k === K.BELT) { key(.02, .06, .96, .9, .2, '#8792ab', '#545d75', .1); box(.02, .2, .96, .5, 0, '#545d75'); for (const x of [.2, .5, .8]) line([[x - .06, .33], [x + .06, .45], [x - .06, .57]], '#c3cde0', .08); }
      else if (n === 1 && BOXES[k]) BOXES[k](0);
      else {
        if (k === K.WHEEL) BODY[k](); else { base(n, ...COLOR[k], .26); BODY[k](); }
        const P = { [K.DRILL]: ['bit', 1, .95, 1], [K.BIGDRILL]: ['bit', 1.5, 1.43, 1.7], [K.MAKER]: ['cog', 1, .96, 1.7], [K.MIXER]: ['paddle', 1, .94, 1], [K.WHEEL]: ['rotor', 1, .95, 1], [K.STEAM]: ['fly', 2.08, 1.68, 1], [K.TURRET]: ['gun', .9, .95, .9], [K.BUILDER]: ['cog', 1.5, 1.43, 2.6], [K.PUMP]: ['cog', 1, .94, 1.4] }[k];
        if (P) { c.translate(P[1], P[2]); c.scale(P[3], P[3]); PART[P[0]][1](); }
        if (k === K.SMELT || k === K.BURNER) { box(.5, .66, 1, .6, .14, '#ff8a2e'); box(.68, .82, .64, .44, .12, '#ffd25e'); }
        if (k === K.REACTOR) dot(1.5, 1.42, .5, '#86f05a');
      }
    }
    c = old;
  }
  const big = id => pic('big' + id, size * 2.2, size * 2.2, (_, p) => { const q = c; item(q, id, p.width / 2, p.height / 2, p.width * .92); c = q; });
  // the little doors on machines: way 0 to 3, out or in
  const door = (d, out) => pic('door' + d + out, size, size, () => { c.translate(size / 2, size / 2); c.scale(size, size); c.rotate(d * Math.PI / 2); box(-.13, -.33, .26, .66, .08, '#2b3142'); poly([[-.07, -.17], [.09, 0], [-.07, .17]], out ? '#ffd25e' : '#9fb0d0'); });
  return { door, four, pair, ctx: () => c, big, item, machine, part, belts, small, things, icon, scale, at, pic, PH, COLOR, TAU, use: x => { c = x; }, box, dot, key, line, poly, ring, get size() { return size; } };
})();
