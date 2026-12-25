// The holiday theme: snow falls behind the page, and settles on top of the boxes a little at a time.
// site.js loads this only in December (or when it's set to "Always on") and calls Xmas.update() when the setting changes.
// The colors are in xmas.css. Games only get settled snow, so nothing moves while you play.
(function () {
  'use strict';
  const root = document.documentElement, S = window.SiteJump;
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const moving = () => root.dataset.xmas === 'snow' && !document.getElementById('site-calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ✏️ EDIT: which boxes snow settles on: [page address, boxes]. The last line is for every other page (the games).
  const BOXES = [
    ['', '.door, #you, .goals a, .a-search, .a-dock, .a-cont .cont'],   // (the big sign draws its own snow: sign.js)
    ['games/', '.door'],
    ['dashboard/', '.box'],
    ['music-player/', '.panel'],
    ['study/', '#q, .set'],
    ['tier-list/', '.board'],
    [null, '.panel, .chip'],
  ];
  const path = location.href.split(/[?#]/)[0].replace(/index\.html$/, '').replace(S.root, '');
  const boxes = (BOXES.find(b => b[0] === path) || BOXES[BOXES.length - 1])[1];

  // ---------- settled snow ----------
  const STEP = 5;                 // the snow's height is kept for every 5 pixels along the box
  const caps = new Map();         // box -> its snow
  let started = false;
  function addCap(box) {
    // a box that can't hold anything inside (a text field), or that cuts off what sticks out, gets its snow from its parent
    const host = /^(INPUT|TEXTAREA)$/.test(box.tagName) || getComputedStyle(box).overflowY !== 'visible' ? box.parentElement : box;
    if (getComputedStyle(host).position === 'static') host.classList.add('xm-host');
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('class', 'xm-cap'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<path class="s"/><path class="t"/>';
    host.appendChild(el);
    const c = { box, host, el, w: 0, grow: [], wave: [rand(0, 6), rand(0, 6), rand(0, 6)], first: started ? 0 : .5, drawn: 0 };
    caps.set(box, c);
    // some boxes redraw everything inside them: put the snow straight back, so it never blinks
    c.watch = new MutationObserver(() => { if (el.parentNode !== host && caps.get(box) === c) host.appendChild(el); });
    c.watch.observe(host, { childList: true });
    place(c);
  }
  function removeCap(c) { c.watch.disconnect(); c.el.classList.add('gone'); setTimeout(() => c.el.remove(), 750); caps.delete(c.box); }
  function place(c) {   // put it on its box (again), in case the box moved or changed size
    const { box, host, el } = c, w = box.offsetWidth, cs = getComputedStyle(box);
    el.style.display = w ? '' : 'none';
    if (!w) return;
    let x = -box.clientLeft, y = -box.clientTop;
    if (host !== box) {
      const a = box.getBoundingClientRect(), b = host.getBoundingClientRect();
      x = a.left - b.left - host.clientLeft; y = a.top - b.top - host.clientTop;
    }
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, box.offsetHeight / 2);
    if (w === c.w && r === c.r) return;
    c.w = w; c.r = r; c.thick = box.offsetHeight < 60 ? 3.6 : 5.4;   // ✏️ EDIT: how deep the snow gets, on small and on big boxes
    el.setAttribute('width', w); el.setAttribute('height', 10);
    const n = Math.ceil(w / STEP) + 1, old = c.grow;
    c.grow = Array.from({ length: n }, (_, i) => moving() ? (old.length ? old[Math.min(i, old.length - 1)] : c.first) : 1);
    draw(c);
  }
  function draw(c) {
    const { w, r, wave, grow, thick } = c;
    const edge = x => { const d = Math.max(r - x, r - (w - x), 0); return r - Math.sqrt(Math.max(0, r * r - d * d)); };   // the box's own rounded outline
    const from = Math.max(1.5, r * .16), soft = Math.max(8, r * 1.1);   // the snow thins out around the corners
    const deep = x => {
      const i = clamp(x / STEP, 0, grow.length - 1), k = Math.floor(i), g = grow[k] + ((grow[k + 1] ?? grow[k]) - grow[k]) * (i - k);
      const hills = 1 + .16 * Math.sin(x / 41 + wave[0]) + .12 * Math.sin(x / 19 + wave[1]) + .07 * Math.sin(x / 8.5 + wave[2]);
      return thick * g * hills * smooth((x - from) / soft) ** .6 * smooth((w - x - from) / soft) ** .6;
    };
    const xs = [];
    for (let x = from; x < w - from; x += x < r || x > w - r - 1 ? 1 : 4) xs.push(x);
    xs.push(w - from);
    const line = (list, f) => list.map(x => x.toFixed(1) + ' ' + f(x).toFixed(2)).join('L'), back = xs.slice().reverse();
    const top = 'M' + line(xs, x => edge(x) - deep(x) + .5) + 'L';
    c.el.firstChild.setAttribute('d', top + line(back, x => edge(x) + .5) + 'Z');
    c.el.lastChild.setAttribute('d', top + line(back, x => edge(x) + .5 - Math.min(1.3, deep(x) * .3)) + 'Z');   // (what's left showing underneath is the shadow)
  }
  function scan() {   // boxes come and go: find new ones, forget old ones
    if (document.hidden) return;
    const on = root.dataset.xmas === 'snow' || root.dataset.xmas === 'still';
    const now = new Set(on ? document.querySelectorAll(boxes) : []);
    for (const c of [...caps.values()]) if (!now.has(c.box) || !c.el.isConnected) removeCap(c); else place(c);
    for (const b of now) if (!caps.has(b) && b.offsetWidth) addCap(b);
    buttons();
  }
  function pile(dt, slow) {   // the snow gets deeper: quickly at first, then slowly over a minute or so
    for (const c of caps.values()) {
      if (!c.on) continue;
      const g = c.grow, young = g[0] < .5;
      if (!young && !slow && !c.hit) continue;
      const add = young ? dt * .4 : slow ? slow / 80 : 0;
      for (let i = 0; i < g.length; i++) if (g[i] < 1) g[i] = Math.min(1, g[i] + add);
      if (slow) for (let i = 1; i < g.length - 1; i++) g[i] += (g[i - 1] + g[i + 1] - 2 * g[i]) * .12;   // little heaps settle
      c.hit = false; draw(c);
    }
  }
  function land(c, x) {   // a flake lands: a tiny heap
    const m = x / STEP;
    for (let i = Math.max(0, Math.floor(m - 5)); i < Math.min(c.grow.length, m + 6); i++) c.grow[i] = Math.min(1.35, c.grow[i] + .16 * Math.exp(-((i - m) ** 2) / 5));
    c.hit = true;
  }

  // ---------- falling snow ----------
  let sky = null;
  function letItSnow() {
    const el = document.createElement('canvas'), g = el.getContext('2d');
    el.className = 'xm-sky'; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    let w = 0, h = 0, flakes = [], last = 0, raf = 0, color = '', big = 1, looked = -1e9, tick = 0, slow = 0, onScreen = [], sy = scrollY;
    // A flake is two or three specks stuck together, turning as it falls. near: 0 far away (small, slow, faint) … 1 close
    const flake = y => {
      const near = Math.random() ** 1.7, r = .55 + near * .95;
      return { x: rand(-20, w + 20), y, near, r, v: 14 + near * 26 + rand(0, 6), a: .4 + near * .55, turn: rand(0, 6.3), spin: rand(-.8, .8), sway: rand(0, 6.3), swing: rand(4, 11), lands: Math.random() < .35 + near * .6,
        bits: Array.from({ length: Math.random() < .35 ? 3 : 2 }, (_, i) => [i ? rand(.7, 1.5) * r : 0, i ? rand(-.8, .8) * r : 0, r * (i ? rand(.55, .9) : 1)]) };
    };
    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight; el.width = w * d; el.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
      const n = clamp(Math.round(w * h / 12500), 26, 110);   // ✏️ EDIT: how many flakes (a smaller number to divide by means more snow)
      flakes = flakes.slice(0, n); while (flakes.length < n) flakes.push(flake(rand(0, h)));
    }
    function look() {   // which boxes are on the screen, and where their tops are
      onScreen = [];
      for (const c of caps.values()) {
        const b = c.w ? c.box.getBoundingClientRect() : null;
        c.on = !!b && b.width > 0 && b.bottom > 0 && b.top < h;
        if (c.on && b.top > 0) onScreen.push([c, b.left, b.right, b.top]);
      }
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 15) return;
      const dt = Math.min(.06, (t - last) / 1000); last = t; tick += dt; slow += dt;
      if (t - looked > 200 || scrollY !== sy) { looked = t; sy = scrollY; look(); const cs = getComputedStyle(el); color = cs.color; big = parseFloat(cs.getPropertyValue('--xm-size')) || 1; }   // (they follow light and dark mode)
      const wind = Math.sin(t / 9000) * 7 + Math.sin(t / 3700) * 3;   // a light breeze that changes its mind
      g.clearRect(0, 0, w, h); g.fillStyle = color;
      for (let i = 0; i < flakes.length; i++) {
        let f = flakes[i];
        const was = f.y;
        f.sway += dt * .8; f.turn += f.spin * dt; f.y += f.v * dt; f.x += (wind * (.4 + f.near) + Math.cos(f.sway) * f.swing * .8) * dt;
        if (f.x < -24) f.x = w + 20; else if (f.x > w + 24) f.x = -20;
        const hit = f.lands && onScreen.find(([, l, r, top]) => was < top - 3 && f.y >= top - 3 && f.x > l + 6 && f.x < r - 6);
        if (hit) land(hit[0], f.x - hit[1]);
        if (hit || f.y > h + 6) { flakes[i] = flake(-6); continue; }
        g.globalAlpha = f.a * smooth(f.y / 40 + .2) * (1 - .75 * smooth((f.y - h * .78) / (h * .22)));   // (they fade away near the bottom)
        const c = Math.cos(f.turn), s = Math.sin(f.turn);
        g.beginPath();
        for (const [x, y, r] of f.bits) { const px = f.x + (x * c - y * s) * big, py = f.y + (x * s + y * c) * big; g.moveTo(px + r * big, py); g.arc(px, py, r * big, 0, 6.29); }
        g.fill();
      }
      if (tick > .07) { const s = slow > 1.5 ? slow : 0; pile(tick, s); tick = 0; if (s) slow = 0; }
    }
    addEventListener('resize', size); size(); raf = requestAnimationFrame(frame);
    sky = { stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); el.classList.add('gone'); setTimeout(() => el.remove(), 750); } };
  }

  // ---------- the ❄ button: snow on or off ----------
  const arm = '<path d="M12 12V2.5M12 6.2 9.3 3.9M12 6.2l2.7-2.3"/>';
  const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true">${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 12 12)">${arm}</g>`).join('')}</svg>`;
  function buttons() {
    const mode = root.dataset.xmas, want = mode === 'snow' || mode === 'off', on = mode === 'snow';
    const spots = path === '' ? [[document.querySelector('.hero nav'), 'icon-btn', '[data-theme-toggle]'], [document.querySelector('.a-btns'), 'icon-btn a-ibtn', '#a-edit']]
      : [[document.querySelector('.nav-btns'), 'square-btn', ':scope > *'], [document.querySelector('.g-nav .right'), 'icon-btn', '[data-theme-toggle]']];
    for (const [spot, look, before] of spots) {
      if (!spot) continue;
      let b = spot.querySelector(':scope > .xm-btn');
      if (!want) { if (b) b.remove(); continue; }
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'xm-btn ' + look; b.innerHTML = ICON;
        b.addEventListener('click', flip);
        spot.insertBefore(b, before ? spot.querySelector(before) : null);
      }
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', 'Snow'); b.title = on ? 'Turn the snow off' : 'Turn the snow on';
    }
  }
  function flip() {
    const s = S.settings();
    s.xmas = root.dataset.xmas === 'snow' ? 'off' : new Date().getMonth() === 11 ? 'auto' : 'on';
    S.saveSettings(s); S.christmas(s);
    dispatchEvent(new Event('site-settings'));   // (home.js has its own copy of the settings)
  }

  // ---------- on and off ----------
  function update() {
    if (moving() && !sky) letItSnow();
    else if (!moving() && sky) { sky.stop(); sky = null; }
    if (!moving()) for (const c of caps.values()) { c.grow = c.grow.map(() => 1); if (c.w) draw(c); }   // calm mode: the snow has settled
    scan(); started = true;
  }
  window.Xmas = { update };
  addEventListener('resize', () => requestAnimationFrame(scan));
  document.addEventListener('visibilitychange', scan);
  setInterval(scan, 1000);
  update();
})();
