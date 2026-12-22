// The Christmas theme: a string of lights on top of the page, and light snow on the home page and the Games page.
// site.js loads this only while the theme is on, and calls Xmas.update() when the setting changes. The look is in xmas.css.
(function () {
  'use strict';
  const root = document.documentElement;
  let lights = null, snow = null;

  // ---------- lights: one picture that repeats along the top. The bulbs are on two layers that take turns glowing ----------
  const COLORS = ['#d8574f', '#e9b949', '#4a9f74'];   // ✏️ EDIT: red, gold and green
  const W = 324, HANG = 108, PER = 4;                 // three loops of wire with four bulbs each
  function picture(layer) {
    let s = '';
    if (layer < 0) for (let x = 0; x < W; x += HANG) s += `<path d="M${x} 0Q${x + HANG / 2} 9 ${x + HANG} 0" fill="none" stroke="#7f8f86" stroke-opacity=".7"/>`;
    for (let k = 0; k < W / HANG * PER; k++) {
      const t = (k % PER + .5) / PER, x = Math.floor(k / PER) * HANG + t * HANG, y = 18 * t * (1 - t), c = COLORS[k % 3];
      if (layer < 0) s += `<ellipse cx="${x}" cy="${y + 3.6}" rx="1.9" ry="2.7" fill="${c}" fill-opacity=".55"/><path d="M${x} ${y}v1.5" stroke="#5d6b63" stroke-width="2"/>`;
      else if (k % 2 === layer) s += `<circle cx="${x}" cy="${y + 3.6}" r="6" fill="${c}" fill-opacity=".22"/><ellipse cx="${x}" cy="${y + 3.6}" rx="2" ry="2.8" fill="${c}"/>`;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="16">${s}</svg>`)}")`;
  }
  function hang() {
    lights = document.createElement('div');
    lights.className = 'xm-lights'; lights.setAttribute('aria-hidden', 'true');
    for (const layer of [-1, 0, 1]) { const i = document.createElement('i'); i.style.backgroundImage = picture(layer); lights.appendChild(i); }
    document.body.appendChild(lights);
  }

  // ---------- snow: a few slow flakes ----------
  function letItSnow() {
    const el = document.createElement('canvas'), g = el.getContext('2d');
    el.className = 'xm-snow'; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    let w = 0, h = 0, flakes = [], last = 0, raf = 0, color = '', checked = -1e9;
    const flake = y => ({ x: Math.random() * w, y, r: 1.2 + Math.random() * 2, v: 11 + Math.random() * 17, sway: Math.random() * 6.3, a: .3 + Math.random() * .4 });
    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight; el.width = w * d; el.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.min(44, Math.round(w * h / 24000));   // ✏️ EDIT: how many flakes
      flakes = flakes.slice(0, n); while (flakes.length < n) flakes.push(flake(Math.random() * h));
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 30) return;   // (about 30 pictures a second is plenty for snow)
      const dt = Math.min(.1, (t - last) / 1000); last = t;
      if (t - checked > 500) { checked = t; color = getComputedStyle(el).color; }   // (the flakes' color changes with light or dark mode)
      g.clearRect(0, 0, w, h); g.fillStyle = color;
      flakes.forEach((f, i) => {
        f.y += f.v * dt; f.sway += dt * .7;
        if (f.y > h + 4) f = flakes[i] = flake(-4);
        g.globalAlpha = f.a; g.beginPath(); g.arc(f.x + Math.sin(f.sway) * 9, f.y, f.r, 0, 6.29); g.fill();
      });
    }
    addEventListener('resize', size); size(); raf = requestAnimationFrame(frame);
    snow = { remove() { cancelAnimationFrame(raf); removeEventListener('resize', size); el.remove(); } };
  }

  // ---------- on and off ----------
  const still = () => !!document.getElementById('site-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;   // calm mode: no snow
  function update() {
    const mode = root.dataset.xmas, wantSnow = mode === 'full' && !still();
    if (mode && !lights) hang();
    if (!mode && lights) { lights.remove(); lights = null; }
    if (wantSnow && !snow) letItSnow();
    if (!wantSnow && snow) { snow.remove(); snow = null; }
  }
  window.Xmas = { update };
  update();
})();
