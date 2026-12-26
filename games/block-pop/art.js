'use strict';
// Block Pop, the pictures: blocks in every look, gems, ice, stones, locks, keys and bombs. All drawn here, nothing is loaded.
const BPArt = (() => {
  // ✏️ EDIT the looks: need = tasks you have to do first, style = how a block is drawn, col = the 8 block colors
  const LOOKS = {
    candy: { name: 'Candy', need: 0, style: 'key', col: ['#ff5c5c', '#ff9f43', '#feca57', '#2ecc71', '#1dd1a1', '#48a3ff', '#8e6cff', '#ff6bcb'], frame: '#1f2340', empty: '#2b3057' },
    buddies: { name: 'Buddies', need: 2, style: 'eyes', col: ['#ff7b6b', '#ffa95c', '#ffd35c', '#6fd672', '#3fd0b6', '#5cb1ff', '#a38bff', '#ff86cf'], frame: '#1f4258', empty: '#2c5872' },
    wood: { name: 'Wood', need: 5, style: 'wood', col: ['#cf6f4a', '#dd9a50', '#e8c070', '#9db35c', '#66a48c', '#6b94bd', '#957fc0', '#cc7ba0'], frame: '#3f2a1e', empty: '#573a2a' },
    glow: { name: 'Glow', need: 9, style: 'glow', col: ['#ff4d6d', '#ff9e00', '#ffe600', '#3dff8b', '#00f0d0', '#2fb5ff', '#a07bff', '#ff5ce1'], frame: '#0a0a16', empty: '#17172e' },
    paper: { name: 'Paper', need: 14, style: 'paper', col: ['#e5776f', '#eda45f', '#e6c45c', '#83c07a', '#69bdb1', '#75a8e0', '#a08fdd', '#e08bbb'], frame: '#8d7f68', empty: '#a89a80' },
    pixel: { name: 'Pixel', need: 20, style: 'pixel', col: ['#e8413c', '#f28a24', '#f5cd2e', '#43b047', '#1fa89a', '#3a7bea', '#7e54d9', '#e352a8'], frame: '#1b222b', empty: '#2b3541' },
    jelly: { name: 'Jelly', need: 27, style: 'jelly', col: ['#ff5f7e', '#ff9d5c', '#ffd84d', '#7be05a', '#3fdcc0', '#53b9ff', '#a184ff', '#ff7bd5'], frame: '#3a2350', empty: '#4d3168' },
    crystal: { name: 'Crystal', need: 35, style: 'cut', col: ['#f0536a', '#f59a3e', '#f3cf4a', '#4ccf7c', '#2fc9bd', '#4d9cf5', '#8d70f0', '#ec69c1'], frame: '#10243a', empty: '#1b3854' },
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, k) => mix(c, '#000000', k), light = (c, k) => mix(c, '#ffffff', k);
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const box = (g, x, y, w, h, r, fill) => { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const line = (g, pts, w, color) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = w; g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const shape = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); };
  const dot = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };

  const STYLE = {
    key(g, s, c) { box(g, 0, 0, s, s, s * .2, dark(c, .26)); box(g, 0, 0, s, s * .89, s * .2, c); box(g, s * .13, s * .1, s * .74, s * .13, s * .07, light(c, .42)); },
    eyes(g, s, c) {
      STYLE.key(g, s, c); const y = s * .5;
      for (const x of [.32, .68]) { dot(g, s * x, y, s * .135, '#fff'); dot(g, s * x + s * .02, y + s * .025, s * .07, '#1c2233'); dot(g, s * x + s * .045, y - s * .005, s * .024, '#fff'); }
      g.beginPath(); g.arc(s * .5, s * .61, s * .1, .35, Math.PI - .35); g.lineWidth = s * .045; g.strokeStyle = dark(c, .55); g.lineCap = 'round'; g.stroke();
    },
    wood(g, s, c) {
      box(g, 0, 0, s, s, s * .13, dark(c, .34)); box(g, 0, 0, s, s * .91, s * .13, c);
      g.save(); rr(g, 0, 0, s, s * .91, s * .13); g.clip();
      for (const [y, k] of [[.2, .06], [.42, -.05], [.64, .05]]) { g.beginPath(); g.moveTo(0, s * y); g.bezierCurveTo(s * .3, s * (y + k * 2), s * .6, s * (y - k * 2), s, s * (y + k)); g.lineWidth = s * .035; g.strokeStyle = dark(c, .16); g.stroke(); }
      g.restore(); box(g, s * .08, s * .05, s * .84, s * .06, s * .03, light(c, .28));
    },
    glow(g, s, c) { box(g, s * .02, s * .02, s * .96, s * .96, s * .22, dark(c, .74)); rr(g, s * .09, s * .09, s * .82, s * .82, s * .17); g.save(); g.shadowColor = c; g.shadowBlur = s * .22; g.lineWidth = s * .095; g.strokeStyle = c; g.stroke(); g.restore(); box(g, s * .31, s * .31, s * .38, s * .38, s * .09, mix(c, '#101020', .35)); },
    paper(g, s, c) { box(g, 0, s * .03, s, s * .97, s * .07, dark(c, .3)); box(g, 0, 0, s, s * .94, s * .07, c); shape(g, [[s * .62, 0], [s, 0], [s, s * .38]], light(c, .5)); shape(g, [[s * .62, 0], [s * .62, s * .38], [s, s * .38]], dark(c, .13)); },
    pixel(g, s, c) {
      const u = s / 8; g.fillStyle = dark(c, .38); g.fillRect(u * .5, u * .5, s - u, s - u); g.fillStyle = c; g.fillRect(u, u, s - u * 2, s - u * 2.4);
      g.fillStyle = light(c, .45); g.fillRect(u, u, s - u * 2, u); g.fillRect(u, u, u, s - u * 2.6); g.fillStyle = light(c, .8); g.fillRect(u * 2.2, u * 2.2, u * 1.2, u * 1.2); g.fillStyle = dark(c, .16); g.fillRect(s - u * 2.2, u * 2, u * 1.2, s - u * 3.4);
    },
    jelly(g, s, c) { box(g, 0, 0, s, s, s * .4, dark(c, .2)); box(g, 0, 0, s, s * .93, s * .4, c); box(g, s * .16, s * .5, s * .68, s * .32, s * .2, light(c, .2)); dot(g, s * .32, s * .28, s * .12, light(c, .75)); dot(g, s * .52, s * .2, s * .05, light(c, .75)); },
    cut(g, s, c) { box(g, 0, 0, s, s, s * .1, c); const a = s * .24, b = s * .76; shape(g, [[0, 0], [s, 0], [b, a], [a, a]], light(c, .5)); shape(g, [[0, 0], [a, a], [a, b], [0, s]], light(c, .22)); shape(g, [[s, 0], [s, s], [b, b], [b, a]], dark(c, .14)); shape(g, [[0, s], [a, b], [b, b], [s, s]], dark(c, .32)); shape(g, [[a, a], [s * .5, a], [a, s * .5]], light(c, .35)); },
  };
  // Little signs, so that nobody needs the colors to tell blocks apart
  const SIGN = [
    (g, s) => dot(g, s / 2, s / 2, s * .16, '#fff'), (g, s) => shape(g, [[s * .5, s * .32], [s * .68, s * .64], [s * .32, s * .64]], '#fff'), (g, s) => box(g, s * .35, s * .35, s * .3, s * .3, 1, '#fff'),
    (g, s) => shape(g, [[s * .5, s * .3], [s * .7, s * .5], [s * .5, s * .7], [s * .3, s * .5]], '#fff'), (g, s) => { box(g, s * .44, s * .3, s * .12, s * .4, 1, '#fff'); box(g, s * .3, s * .44, s * .4, s * .12, 1, '#fff'); },
    (g, s) => { line(g, [[s * .36, s * .36], [s * .64, s * .64]], s * .1, '#fff'); line(g, [[s * .64, s * .36], [s * .36, s * .64]], s * .1, '#fff'); }, (g, s) => { g.beginPath(); g.arc(s / 2, s / 2, s * .15, 0, 7); g.lineWidth = s * .08; g.strokeStyle = '#fff'; g.stroke(); }, (g, s) => box(g, s * .28, s * .43, s * .44, s * .14, 1, '#fff'),
  ];
  // The four gems have four shapes: diamond, heart, emerald, star
  const GEM = [null, '#1f9bf0', '#f0355a', '#14a860', '#8b55e8'], GEMNAME = ['', 'blue diamonds', 'red hearts', 'green emeralds', 'purple stars'];
  function gem(g, n, x, y, r) {
    const c = GEM[n]; g.save(); g.translate(x, y); g.beginPath();
    if (n === 1) { g.moveTo(-r * .6, -r * .8); g.lineTo(r * .6, -r * .8); g.lineTo(r, -r * .25); g.lineTo(0, r); g.lineTo(-r, -r * .25); }
    else if (n === 2) { g.moveTo(0, r * .95); g.bezierCurveTo(-r * 1.7, -r * .2, -r * .75, -r * 1.35, 0, -r * .42); g.bezierCurveTo(r * .75, -r * 1.35, r * 1.7, -r * .2, 0, r * .95); }
    else if (n === 3) for (let i = 0; i < 6; i++) g.lineTo(Math.sin(i * Math.PI / 3) * r, -Math.cos(i * Math.PI / 3) * r);
    else for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .5 : r * 1.08; g.lineTo(Math.sin(i * Math.PI / 5) * q, -Math.cos(i * Math.PI / 5) * q); }
    g.closePath(); g.fillStyle = c; g.fill();
    if (n === 1) { shape(g, [[-r * .6, -r * .8], [r * .6, -r * .8], [r * .3, -r * .25], [-r * .3, -r * .25]], light(c, .55)); shape(g, [[-r * .3, -r * .25], [r * .3, -r * .25], [0, r]], light(c, .28)); }
    else if (n === 2) dot(g, -r * .42, -r * .35, r * .2, light(c, .65)); else if (n === 3) shape(g, [[0, -r * .55], [r * .48, -r * .28], [r * .48, r * .28], [0, r * .55], [-r * .48, r * .28], [-r * .48, -r * .28]], light(c, .42)); else dot(g, 0, r * .02, r * .24, light(c, .6));
    g.restore();
  }
  function key(g, x, y, r) { g.beginPath(); g.arc(x - r * .4, y, r * .42, 0, 7); g.lineWidth = r * .3; g.strokeStyle = '#d98a00'; g.stroke(); line(g, [[x, y], [x + r * .95, y], [x + r * .95, y + r * .42]], r * .3, '#d98a00'); line(g, [[x + r * .52, y], [x + r * .52, y + r * .36]], r * .28, '#d98a00'); }
  function plate(g, s) { box(g, s * .14, s * .12, s * .72, s * .7, s * .17, '#fffdf6'); }
  // One place on the board: c color (1 to 8, 9 stone), k what's in it, ice, lock, t the bomb's number
  function cell(g, s, look, c, k, ice, lock, t, signs) {
    if (c === 9 || k === 8) {
      box(g, 0, 0, s, s, s * .18, '#4d5563'); box(g, 0, 0, s, s * .9, s * .18, '#8b95a5'); shape(g, [[s * .1, s * .2], [s * .42, s * .08], [s * .55, s * .34], [s * .2, s * .48]], '#a9b2bf'); shape(g, [[s * .6, s * .42], [s * .9, s * .3], [s * .92, s * .7], [s * .66, s * .8]], '#747e8e'); line(g, [[s * .3, s * .86], [s * .42, s * .62], [s * .56, s * .58]], s * .04, '#5b6473');
    } else {
      STYLE[look.style](g, s, look.col[c - 1] || look.col[0]);
      if (k >= 1 && k <= 4) { plate(g, s); gem(g, k, s * .5, s * .47, s * .25); }
      else if (k === 5) { plate(g, s); key(g, s * .47, s * .44, s * .26); }
      else if (k === 6) {
        dot(g, s * .5, s * .52, s * .35, '#fff'); dot(g, s * .5, s * .52, s * .31, t <= 3 ? '#d3122f' : '#222a3a'); line(g, [[s * .68, s * .26], [s * .78, s * .15]], s * .07, '#fff'); dot(g, s * .8, s * .13, s * .07, '#ffc531');
        g.fillStyle = '#fff'; g.font = `800 ${s * (t > 9 ? .32 : .4)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, s * .5, s * .545);
      } else if (signs && c >= 1 && c <= 8) { g.globalAlpha = .82; SIGN[c - 1](g, s); g.globalAlpha = 1; }
    }
    if (ice) {
      g.globalAlpha = ice > 1 ? .9 : .66; box(g, -s * .02, -s * .02, s * 1.04, s * 1.04, s * .16, ice > 1 ? '#a5d8fb' : '#c4e8ff'); g.globalAlpha = 1; rr(g, s * .04, s * .04, s * .92, s * .92, s * .13); g.lineWidth = s * .07; g.strokeStyle = '#f2fbff'; g.stroke();
      line(g, [[s * .2, s * .42], [s * .42, s * .2]], s * .07, '#ffffff'); if (ice > 1) line(g, [[s * .22, s * .62], [s * .62, s * .22]], s * .05, '#ffffff'); else line(g, [[s * .86, s * .3], [s * .6, s * .46], [s * .7, s * .62], [s * .46, s * .88]], s * .045, '#5aa7d8');
    }
    if (lock) {
      for (const [a, b] of [[[.08, .08], [.92, .92]], [[.92, .08], [.08, .92]]]) { line(g, [[s * a[0], s * a[1]], [s * b[0], s * b[1]]], s * .15, '#2f3644'); g.setLineDash([s * .1, s * .11]); line(g, [[s * a[0], s * a[1]], [s * b[0], s * b[1]]], s * .07, '#cfd6e2'); g.setLineDash([]); }
      g.beginPath(); g.arc(s * .5, s * .45, s * .13, Math.PI, 0); g.lineWidth = s * .07; g.strokeStyle = '#eef1f6'; g.stroke(); box(g, s * .31, s * .43, s * .38, s * .3, s * .06, '#ffc531'); dot(g, s * .5, s * .56, s * .05, '#5b4100');
    }
  }
  // Finished pictures are kept, so that drawing the board costs next to nothing
  const kept = new Map();
  function sprite(size, lookId, c, k = 0, ice = 0, lock = 0, t = 0, signs = false) {
    const id = `${size}|${lookId}|${c}|${k}|${ice}|${lock}|${k === 6 ? t : 0}|${signs ? 1 : 0}`; let v = kept.get(id); if (v) return v;
    if (kept.size > 700) kept.clear();
    v = document.createElement('canvas'); const m = Math.ceil(size * .12); v.width = v.height = size + m * 2; const g = v.getContext('2d'); g.translate(m, m); cell(g, size, LOOKS[lookId], c, k, ice, lock, t, signs); v.m = m; kept.set(id, v); return v;
  }
  function floor(g, s, kind, look) {   // empty places: 0 plain, 1 lamp, 2 part of the shape to fill
    box(g, 0, 0, s, s, s * .17, look.empty);
    if (kind === 1) { dot(g, s / 2, s / 2, s * .27, mix(look.empty, '#ffd34d', .3)); g.beginPath(); g.arc(s / 2, s / 2, s * .27, 0, 7); g.lineWidth = s * .055; g.strokeStyle = '#ffd34d'; g.stroke(); box(g, s * .41, s * .42, s * .18, s * .2, s * .05, '#ffd34d'); dot(g, s / 2, s * .42, s * .12, '#ffd34d'); }
    if (kind === 3) { box(g, 0, 0, s, s, s * .17, mix(look.empty, '#ffd34d', .62)); }
    if (kind === 4) { box(g, 0, 0, s, s, s * .17, mix(look.empty, '#ffd34d', .42)); dot(g, s / 2, s * .45, s * .25, '#ffe27a'); box(g, s * .4, s * .62, s * .2, s * .16, s * .05, '#fff6d0'); }
    if (kind === 2) { box(g, 0, 0, s, s, s * .17, mix(look.empty, '#ffffff', .34)); rr(g, s * .1, s * .1, s * .8, s * .8, s * .12); g.lineWidth = s * .07; g.strokeStyle = '#ffd34d'; g.setLineDash([s * .14, s * .1]); g.stroke(); g.setLineDash([]); }
  }
  // A small picture for a button or a goal → address for an <img>
  function icon(what, size = 64, lookId = 'candy') {
    const v = document.createElement('canvas'); v.width = v.height = size; const g = v.getContext('2d'), n = { a: 1, b: 2, c: 3, d: 4 }[what];
    if (n) gem(g, n, size / 2, size / 2, size * .42); else if (what === 'key') key(g, size * .44, size * .42, size * .46); else if (what === 'lamps') floor(g, size, 1, LOOKS[lookId]); else if (what === 'fill') floor(g, size, 2, LOOKS[lookId]);
    else if (what === 'ice') cell(g, size, LOOKS[lookId], 6, 0, 1, 0, 0); else if (what === 'bombs') cell(g, size, LOOKS[lookId], 2, 6, 0, 0, 9); else if (what === 'stone') cell(g, size, LOOKS[lookId], 9, 8, 0, 0, 0); else if (what === 'lock') cell(g, size, LOOKS[lookId], 6, 0, 0, 1, 0); else cell(g, size, LOOKS[lookId], +what || 4, 0, 0, 0, 0);
    return v.toDataURL();
  }
  return { LOOKS, sprite, floor, icon, rr, box, mix, dark, light, GEM, GEMNAME, gem, kept };
})();
