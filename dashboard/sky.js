// The living sky: a landscape drawn in code. The sun and moon stand where they stand now, clouds, rain and snow come from your weather (when you picked a place).
// It's drawn once every two minutes. Only the clouds, rain and snow move, and the browser does that by itself (CSS), so it costs next to nothing.
'use strict';
(function () {
  const D = Dash, W = When, rad = Math.PI / 180;
  // ✏️ EDIT: the colors of the sky from top to bottom, then the hills from far to near, for how high the sun stands (in degrees). The top stays dark enough for white words.
  const LOOK = [[-14, ['#0a1230', '#121f47', '#1c2f63', '#2b4278'], ['#1b2a55', '#142045', '#0d1733']], [-4, ['#1a2558', '#3a3677', '#8a4f86', '#e07d62'], ['#43356f', '#2f2858', '#1e1b41']], [4, ['#23417f', '#4a5aa0', '#d98a78', '#ffd08c'], ['#6d6aa0', '#4a5c86', '#2c4668']], [16, ['#2358ae', '#2f6bc2', '#7fb2ea', '#d3e8fb'], ['#7db4c4', '#4f9f86', '#2f7f5c']], [90, ['#1f55ad', '#2d69c1', '#84b9f0', '#dcedfc'], ['#83bccb', '#54a88a', '#31865f']]];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = c => `rgb(${c.map(Math.round).join(',')})`;
  let box = null, canvas = null, timer = 0, moves = null, kind = '';
  function sun(d, place) {   // → how high it stands (degrees) and how far it has gone on its way (0 rise, 1 set)
    const lat = place ? place.lat : 45, n = (d - new Date(d.getFullYear(), 0, 0)) / 864e5, dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * rad, b = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const h = place ? (d.getUTCHours() * 60 + d.getUTCMinutes() + eq + place.lon * 4) / 60 : d.getHours() + d.getMinutes() / 60 - .3, ha = (((h % 24 + 24) % 24) - 12) * 15 * rad, l = lat * rad;
    const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(l) * Math.tan(dec)))); return { alt: Math.asin(Math.sin(l) * Math.sin(dec) + Math.cos(l) * Math.cos(dec) * Math.cos(ha)) / rad, way: half > .01 ? (ha + half) / (2 * half) : -1 };
  }
  const moon = d => ((d / 864e5 - 10962.76) / 29.530588 % 1 + 1) % 1;   // 0 new, .5 full
  function weather() {   // → { cloud: 0 to 1, wet: '' 'rain' 'snow', storm }
    const w = D.get('weather'), p = D.get('place'); if (!w || !p || w.lat !== p.lat || w.lon !== p.lon || Date.now() - w.at > 4 * 3600000) return { cloud: .3, wet: '' };
    const c = w.data.current.weather_code; return { cloud: c === 0 ? .1 : c === 1 ? .25 : c === 2 ? .5 : 1, wet: c >= 51 && c <= 67 || c >= 80 && c <= 82 || c >= 95 ? 'rain' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'snow' : '', storm: c >= 95 };
  }
  const rand = s => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const round = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); x.fill(); };
  function draw() {
    if (!box) return; const now = new Date(), place = D.get('place'), s = sun(now, place), w = weather(), dark = document.documentElement.dataset.theme === 'dark' || getComputedStyle(document.documentElement).colorScheme === 'dark', X = innerWidth, Y = innerHeight, k = Math.min(2, devicePixelRatio || 1);
    let i = 1; while (i < LOOK.length - 1 && s.alt > LOOK[i][0]) i++; const [a0, s0, h0] = LOOK[i - 1], [a1, s1, h1] = LOOK[i], t = Math.max(0, Math.min(1, (s.alt - a0) / (a1 - a0))), night = Math.max(0, Math.min(1, (2 - s.alt) / 10));
    const grey = c => { const g = c[0] * .3 + c[1] * .59 + c[2] * .11; return mix(c, [g * .92, g * .97, g * 1.06], w.cloud > .8 ? .6 : 0).map(v => v * (w.storm ? .7 : w.wet === 'rain' ? .86 : 1)); }, dim = c => mix(c, [8, 12, 30], dark && s.alt > -4 ? .5 : 0), sky = s0.map((c, j) => dim(grey(mix(rgb(c), rgb(s1[j]), t)))), hills = h0.map((c, j) => dim(grey(mix(rgb(c), rgb(h1[j]), t))));
    Sky.behind = mix(sky[0], sky[1], .6);
    canvas.width = X * k; canvas.height = Y * k; const x = canvas.getContext('2d'); x.scale(k, k); const g = x.createLinearGradient(0, 0, 0, Y); [0, .5, .8, 1].forEach((p, j) => g.addColorStop(p, css(sky[j]))); x.fillStyle = g; x.fillRect(0, 0, X, Y);
    if (night > 0) for (let j = 0; j < 90; j++) { const z = rand(j) > .85 ? 3 : 2; x.globalAlpha = night * (.35 + rand(j + 200) * .6) * (1 - w.cloud * .8); x.fillStyle = '#fff'; x.fillRect(rand(j + 50) * X, rand(j + 120) * Y * .7, z, z); } x.globalAlpha = 1;
    const at = p => X < 760 ? [X * (.74 + p * .16), Y * (.2 - Math.sin(p * Math.PI) * .07)] : [X * (.48 + p * .12), Y * (.66 - Math.sin(p * Math.PI) * .5)], R = Math.max(22, Math.min(40, X * .03));
    if (s.way > -.03 && s.way < 1.03 && s.alt > -3 && w.cloud < .9) { const [a, b] = at(s.way); x.fillStyle = s.alt < 12 ? '#ffb35c' : '#ffd65e'; x.globalAlpha = dark ? .12 : .2; round(x, a - R * 1.7, b - R * 1.7, R * 3.4, R * 3.4, R); x.globalAlpha = dark ? .75 : 1; round(x, a - R, b - R, R * 2, R * 2, R * .62); x.globalAlpha = 1; }
    if (s.alt < 0 && w.cloud < .9) { const p = moon(now), h = now.getHours() + now.getMinutes() / 60, way = ((h - (6 + p * 24)) % 24 + 24) % 24 / 12; if (way < 1) { const [a, b] = at(way), r = R * .8; x.save(); x.beginPath(); if (x.roundRect) x.roundRect(a - r, b - r, r * 2, r * 2, r * .62); else x.rect(a - r, b - r, r * 2, r * 2); x.clip(); x.fillStyle = '#33426f'; x.fillRect(a - r, b - r, r * 2, r * 2); x.fillStyle = '#f4f0dc'; const q = p < .5 ? r * 2 * (1 - p * 2) : -r * 2 * (p * 2 - 1); x.fillRect(a - r + q, b - r, r * 2, r * 2); x.restore(); } }
    hills.forEach((c, j) => {   // three rows of hills made of blocks
      const st = [16, 22, 30][j], base = Y * [.7, .79, .89][j], amp = Y * [.09, .07, .045][j], top = v => Math.round((base - amp * (Math.sin(v / [170, 230, 310][j] + j * 2.1) * .6 + Math.sin(v / [67, 91, 130][j] + j) * .4)) / 8) * 8; x.fillStyle = css(c); for (let v = 0; v < X; v += st) x.fillRect(v, top(v), st + 1, Y); x.fillStyle = css(mix(c, [255, 255, 255], w.wet === 'snow' ? .75 : .13)); for (let v = 0; v < X; v += st) x.fillRect(v, top(v), st + 1, 5);
      if (j === 1) for (let v = 70; v < X; v += 260 + rand(v) * 240) { const y = top(v + 14); x.fillStyle = css(mix(c, [225, 215, 200], .55)); x.fillRect(v, y - 26, 38, 28); x.fillStyle = css(mix(c, [190, 80, 60], .6)); round(x, v - 5, y - 36, 48, 12, 4); x.fillStyle = night > .3 || w.storm ? '#ffd873' : css(mix(c, [30, 50, 80], .5)); x.fillRect(v + 7, y - 18, 9, 9); x.fillRect(v + 23, y - 18, 9, 9); }
      if (j === 2) for (let v = 20; v < X; v += 90 + rand(v + 3) * 150) { const y = top(v + 10), z = 16 + rand(v) * 14; x.fillStyle = css(mix(c, [70, 45, 35], .7)); x.fillRect(v + z / 2 - 3, y - 12, 7, 14); x.fillStyle = css(mix(c, [10, 40, 40], .28)); round(x, v - z * .2, y - 12 - z, z * 1.4, z, 6); round(x, v, y - 12 - z * 1.7, z, z, 6); }
    });
    live(w, s.alt > -5, dark);
  }
  function live(w, light, dark) {   // clouds, rain and snow: pictures that the browser moves
    const calm = D.calm(), n = Math.round(2 + w.cloud * 5), id = [n, w.wet, light, dark, calm, innerWidth > 700].join(); if (id === kind) return; kind = id; moves.textContent = ''; moves.className = 'sky-moves' + (calm ? ' calm' : '');
    for (let i = 0; i < n; i++) { const c = document.createElement('canvas'), z = .55 + rand(i + 5) * .7, x = c.getContext('2d'), sec = 150 + rand(i + 9) * 160; c.width = 260; c.height = 96; x.fillStyle = light ? (w.cloud > .8 ? '#dfe6f0' : '#ffffff') : '#4a5a8c'; for (let b = 0; b < 5; b++) { const h = 26 + Math.sin((b + 1) / 6 * Math.PI) * 42 * (.7 + rand(i * 7 + b) * .4); round(x, 10 + b * 44, 88 - h, 62, h, 13); } c.style.cssText = `top:${4 + rand(i + 31) * 42}%;width:${260 * z}px;opacity:${dark ? .16 : light ? .3 : .4};animation-duration:${sec}s;animation-delay:${-rand(i + 77) * sec}s;--at:${rand(i + 77) * 100}vw`; moves.append(c); }
    if (w.wet) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 240; x.fillStyle = '#fff'; for (let i = 0; i < (w.wet === 'snow' ? 16 : 22); i++) { const a = rand(i + 300) * 230, b = rand(i + 400) * 220; if (w.wet === 'snow') { const z = 3 + rand(i) * 4; round(x, a, b, z, z, 1.5); } else { x.globalAlpha = .55; round(x, a, b, 2, 17, 1); } } const d = document.createElement('i'); d.className = w.wet; d.style.backgroundImage = `url(${c.toDataURL()})`; moves.append(d); }
  }
  let later = 0; const again = () => { clearTimeout(later); later = setTimeout(draw, 120); };
  const Sky = window.Sky = {
    behind: null, draw, sun, moon,
    start(el) { if (box) return draw(); box = el; canvas = document.createElement('canvas'); moves = document.createElement('div'); kind = ''; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; box.append(canvas, moves); draw(); timer = setInterval(() => { if (!document.hidden) draw(); }, 120000); addEventListener('resize', again); document.addEventListener('visibilitychange', seen); },
    stop() { if (!box) return; clearInterval(timer); removeEventListener('resize', again); document.removeEventListener('visibilitychange', seen); box.textContent = ''; box = null; },
  };
  const seen = () => { if (!document.hidden) draw(); }; D.on('weather place', () => { if (box) draw(); });
})();
