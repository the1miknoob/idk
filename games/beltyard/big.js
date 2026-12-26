/* big.js: the four big projects on the building site. They grow from below while parts arrive, then they leave (the dino stays). */
'use strict';
const BIG = (() => {
  const { box, key, dot, line, poly, ring } = ART, steel = ['#dfe5ee', '#8f9bb0'];
  const wheel = (x, y, r) => { dot(x, y, r, '#2c313d'); dot(x, y - .03, r * .82, '#545d70'); dot(x, y - .03, r * .42, '#dfe5ee'); dot(x, y - .03, r * .14, '#2c313d'); };
  const PIC = {                                           // every picture is 6 blocks wide, y = 0 is the ground
    wagon() {
      line([[.1, -.75], [.9, -.75]], '#8f9bb0', .14); for (const x of [1.3, 2, 2.7, 3.4, 4.1, 4.8]) key(x - .3, -2.75 + (x * 3 % .3), .62, .6, .1, x * 10 % 3 > 1 ? '#d8674f' : '#e58b4c', '#983e2d', .1);
      key(.8, -2.3, 4.5, 1.5, .16, '#5b8df5', '#345cba', .2); for (const x of [1.5, 2.6, 3.7, 4.8]) box(x - .08, -2.2, .16, 1.15, .04, '#345cba'); box(.95, -2.2, 4.2, .13, .06, 'rgba(255,255,255,.35)');
      box(.7, -.95, 4.7, .24, .08, '#434b61'); wheel(1.6, -.52, .52); wheel(4.5, -.52, .52);
    },
    tank() {
      key(3.7, -2.42, 2.3, .34, .1, '#6f8a49', '#4a5f2f', .08); key(5.65, -2.5, .35, .5, .08, '#4a5f2f', '#33431f', .08);
      key(1.5, -3, 2.6, 1.25, .35, '#8fae5f', '#5b7639', .18); key(2.1, -3.3, .9, .4, .14, '#6f8a49', '#4a5f2f', .1); dot(3.3, -2.45, .22, '#ffce4a');
      key(.5, -1.9, 5, .95, .25, '#7f9c52', '#55703a', .16); box(.75, -1.8, 4.5, .12, .06, 'rgba(255,255,255,.28)');
      box(.2, -1.22, 5.6, 1.22, .6, '#2c313d'); box(.34, -1.1, 5.32, .98, .5, '#454c5d'); for (let i = 0; i < 5; i++) wheel(.95 + i * 1.02, -.6, .43);
    },
    rocket() {
      poly([[1.9, -1.9], [.9, -.5], [.9, -.1], [2, -.7]], '#e65f5f'); poly([[4.1, -1.9], [5.1, -.5], [5.1, -.1], [4, -.7]], '#c04545'); key(2.35, -.75, 1.3, .6, .12, '#434b61', '#2b3142', .12);
      const c = ART.ctx(); c.fillStyle = '#eef2f7'; c.beginPath(); c.moveTo(1.95, -.6); c.lineTo(1.95, -3.6); c.quadraticCurveTo(2.05, -5.2, 3, -5.9); c.quadraticCurveTo(3.95, -5.2, 4.05, -3.6); c.lineTo(4.05, -.6); c.fill();
      c.fillStyle = 'rgba(60,80,120,.16)'; c.fillRect(3.5, -4.1, .55, 3.5); c.fillStyle = '#e65f5f'; c.beginPath(); c.moveTo(2.18, -4.7); c.quadraticCurveTo(2.45, -5.5, 3, -5.9); c.quadraticCurveTo(3.55, -5.5, 3.82, -4.7); c.fill();
      box(1.95, -1.5, 2.1, .22, 0, '#e65f5f'); dot(3, -3.4, .56, '#8f9bb0'); dot(3, -3.43, .42, '#55b9f3'); dot(2.86, -3.57, .12, '#fff'); box(2.85, -2.5, .3, .7, .1, '#5b8df5'); box(2.65, -2.3, .7, .3, .1, '#5b8df5');
    },
    dino(t = 0) {
      const G = ['#3fc07c', '#1e7c4b'], D = ['#2f9d63', '#176039'], sw = Math.sin(t) * .28, leg = (x, s, col) => { key(x + s * .5, -1.5, .75, 1.2, .2, ...col, .14); key(x - .1 + s, -.42, 1.1, .42, .14, ...steel, .1); };
      key(-.3, -2.3 + sw * .3, .9, .4, .14, ...D, .1); key(.3, -2.5 + sw * .15, 1.1, .62, .18, ...G, .12); leg(2.6, -sw, D);
      key(1.1, -3, 2.7, 1.75, .4, ...G, .22); for (const x of [1.4, 2, 2.6]) poly([[x, -2.98], [x + .25, -3.4], [x + .5, -2.98]], '#ffce4a'); box(1.5, -1.9, 1.7, .4, .12, '#bdf0d3'); dot(2, -2.4, .24, '#7550c4'); dot(2, -2.42, .15, '#d9c6ff');
      leg(1.7, sw, G); key(3.1, -4.1, 1, 1.6, .3, ...G, .16); key(3.9, -2.5 + sw * .2, .65, .26, .08, ...steel, .06);
      key(3.2, -5.3, 2.5, 1.25, .3, ...G, .16); key(3.7, -4.12 + Math.abs(sw) * .25, 1.8, .42, .14, ...D, .1); for (const x of [4.4, 4.8, 5.2]) poly([[x, -4.2], [x + .15, -3.92], [x + .3, -4.2]], '#fff'); key(3.3, -5.62, .8, .5, .14, ...steel, .1); dot(4.2, -4.85, .27, '#fff'); dot(4.28, -4.85, .14, '#26304a'); dot(5.35, -4.95, .07, '#176039');
    },
    order() { for (const [x, y] of [[.8, 0], [2.3, 0], [3.8, 0], [1.55, 1.4], [3.05, 1.4], [2.3, 2.8]]) { key(x, -1.42 - y, 1.42, 1.38, .14, '#d79a55', '#96642c', .16); box(x + .58, -1.36 - y, .26, 1.1, .04, '#fff3e0'); } },
  };
  let site = [84, 71], gone = null;                       // the building site: 7 x 5 blocks
  const high = { wagon: 3, tank: 3.5, rocket: 6, dino: 5.8, order: 4.3 };
  function ground(sim, w) { for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) sim.ground[(site[1] + y) * w + site[0] + x] = 10; }
  function floor(c) {                                     // drawn with the land
    ART.use(c); c.save(); c.translate(site[0], site[1]); box(.05, .05, 6.9, 4.9, .4, '#ffce4a');
    c.save(); c.beginPath(); c.roundRect(.05, .05, 6.9, 4.9, .4); c.clip(); for (let i = -3; i < 16; i++) poly([[i * .8, 5], [i * .8 + .4, 5], [i * .8 + 5.4, 0], [i * .8 + 5, 0]], '#434b61'); c.restore(); box(.4, .4, 6.2, 4.2, .24, '#aeb7c8'); box(.4, .4, 6.2, .14, .07, 'rgba(255,255,255,.4)'); c.restore();
  }
  // name = the project now, f = how much of it is there (0 to 1), pet = the dino is finished and walks around
  function draw(g, X, Y, Z, now, name, f, pet, calm) {
    ART.use(g); const put = (n, x, y, s, t, a = 1) => { g.save(); g.globalAlpha = a; g.translate(X + x * Z, Y + y * Z); g.scale(Z * s, Z * s); PIC[n](t); g.restore(); };
    const bx = site[0] + .5, by = site[1] + 4.35;
    if (gone) {
      const u = (now - gone.t0) / (gone.name === 'rocket' ? 5200 : 4200);
      if (u >= 1 || calm) gone = null;
      else {
        const r = gone.name === 'rocket', v = u * u * (r ? 1 : u), x = bx + (r ? 0 : v * 26), y = by - (r ? v * 40 : 0);
        for (let i = 0; i < 7; i++) { const q = (now / 500 + i / 7) % 1; dot(X + (x + (r ? 3 + Math.sin(i * 4) * .6 : -.3 - q)) * Z, Y + (y + (r ? q * 2.6 - .2 : -.3 - q * .6)) * Z, (.2 + q * (r ? .7 : .3)) * Z, r && q < .35 ? '#ffd25e' : `rgba(200,208,224,${.8 * (1 - q)})`); }
        if (gone.name !== 'dino') put(gone.name, x, y - (r ? 0 : Math.abs(Math.sin(now / 90)) * .04), 1);
        return;
      }
    }
    if (name && f < 1) {
      put(name, bx, by, 1, 0, .16);
      const h = high[name] * f; if (f > 0) { g.save(); g.beginPath(); g.rect(X + (bx - 1) * Z, Y + (by - h) * Z, 8 * Z, (h + .3) * Z); g.clip(); put(name, bx, by, 1, 0); g.restore(); line([[X + (bx + .2) * Z, Y + (by - h) * Z], [X + (bx + 5.8) * Z, Y + (by - h) * Z]], '#ffce4a', .07 * Z); }
    }
    if (pet) {                                            // round and round the yard
      const L = 44, d = calm ? 6 : now / 900 % L, [x, y, m] = d < 13 ? [73.5 + d, 86.2, 1] : d < 22 ? [86.5, 86.2 - (d - 13), 1] : d < 35 ? [86.5 - (d - 22), 77.2, -1] : [73.5, 77.2 + (d - 35), -1];
      g.save(); g.translate(X + x * Z, Y + y * Z); g.scale(Z * .62 * m, Z * .62); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 0, 2, .3, 0, 0, 7); g.fill(); g.translate(-2.4, 0); PIC.dino(calm ? 0 : now / 170); g.restore();
    }
  }
  return { draw, floor, ground, site, PIC, high, leave(name, now) { gone = { name, t0: now }; } };
})();
