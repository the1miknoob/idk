// Nuke Sim: the time line at the bottom (drag it back and forth, or let it run) and everything after the war:
// dust, smoke, cold, harvests and hunger, drawn on the map in blocks. The numbers come from after.js.
(function (root) {
  'use strict';
  const NS = root.NS = root.NS || {}, A = NS.After, World = NS.World;
  if (!A || !World) return;

  const WAR = .45;            // ✏️ EDIT: how much of the time line belongs to the war itself (the rest is the ten years after)
  const SECONDS = 48;         // ✏️ EDIT: how long the ten years take when they play (real seconds)
  const WAIT = 4.5;           // ✏️ EDIT: how long the end of the war stays on screen before the years after start by themselves
  const N = A.N, YEAR = A.YEAR, $ = id => document.getElementById(id), clamp = A.clamp;

  const big = n => n >= 1e9 ? 'about ' + (n / 1e9).toFixed(1).replace('.0', '') + ' billion' : n >= 1e6 ? 'about ' + Math.round(n / 1e6) + ' million' : n >= 1e4 ? 'about ' + Math.round(n / 1000) + ',000' : 'about ' + Math.round(n);
  const short = n => n >= 1e9 ? (n / 1e9).toFixed(1).replace('.0', '') + ' bn' : n >= 1e6 ? Math.round(n / 1e6) + ' m' : '0';
  const XIA = 'Xia, Robock and others, Nature Food, 2022', TOON = 'Toon and others, Science Advances, 2019';

  // ✏️ EDIT: the texts of the years after. h = until this many hours; `low` is used when there is too little smoke to change the weather of the world
  const STAGES = [
    { h: 14, title: 'The first hours', layer: 'dust', src: 'US Strategic Bombing Survey, 1946',
      text: () => 'Fires grow together. There is no power, no water and hardly any help: in Hiroshima more than 9 out of 10 doctors and nurses were killed or hurt themselves.' },
    { h: 96, title: 'The first days', layer: 'dust', src: 'Glasstone and Dolan, The Effects of Nuclear Weapons, 1977',
      text: c => c.ground ? 'Explosions at the ground threw up radioactive dust. It falls downwind, often on people far away from any target. After 7 hours it is about a tenth as strong as after one hour, after 2 days about a hundredth.'
        : 'These bombs went off high in the air, so little dust falls close by. People still die from burns and from radiation sickness, because nobody can treat so many at once.' },
    { h: 24 * 24, title: 'The first weeks', layer: 'smoke', src: TOON,
      text: c => 'Smoke from burning cities has climbed above the clouds, where no rain can wash it out. The wind carries it around the whole planet, also over countries that had nothing to do with the war.',
      low: c => c.ground ? 'A study for the US Congress in 1979 said: an attack on missile bases alone could kill 2 to 20 million people in the United States, most of them by fallout. And then nobody knows if the war stays "small".' : 'Hospitals all over the country are full of people with bad burns. There is too little smoke to change the weather of the world. Everybody else can still help. After a big war, nobody could.', lowSrc: c => c.ground ? 'Office of Technology Assessment, The Effects of Nuclear War, 1979' : 'Page estimate, after ' + XIA },
    { h: 24 * 130, title: 'The sky stays dark', layer: 'smoke', src: TOON,
      text: c => 'The smoke has spread over the whole world. About ' + Math.round(c.v.sun) + '% less sunlight reaches the ground. It gets colder everywhere, first in the middle of the big continents.',
      low: () => 'In Hiroshima and Nagasaki people kept dying for months, from burns, injuries and radiation sickness: about 150,000 to 250,000 within four months.', lowSrc: () => 'Radiation Effects Research Foundation, Hiroshima' },
    { h: YEAR * .97, title: 'Winter in summer', layer: 'cold', src: 'Robock and others, 2007; ' + TOON + '; IPCC, 2021 (ice age)',
      text: c => 'The whole planet is about ' + deg(c.v.cold) + ' °C colder on average, and much more on land in the north. For comparison: in the last ice age it was about 6 °C colder than before 1900.',
      low: () => 'The weather of the world is the same as before. The people who lived here are not: families are gone, and thousands are in hospital far away from home.', lowSrc: () => '' },
    { h: YEAR * 1.6, title: 'The harvests fail', layer: 'crops', src: XIA,
      text: c => 'Frost comes in the growing season. Fields all over the world give about ' + Math.round(c.v.crops) + '% less food. Countries keep what they have, and trade stops.',
      low: () => 'About two years after the bombs, more people than usual began to get leukemia in Hiroshima and Nagasaki, above all children.', lowSrc: () => 'Radiation Effects Research Foundation, Hiroshima' },
    { h: YEAR * 3.4, title: 'Hunger', layer: 'hunger', src: XIA,
      text: c => cap(big(c.v.hungry)) + ' people have no food left two years after the war. Most of them live in countries where no bomb ever fell. Each light on this map is a place where people live.',
      low: () => 'One bomb is not the end of the world, but for a city it is. And nobody knows if a war could stop after one.', lowSrc: () => '' },
    { h: YEAR * 9.6, look: YEAR * 5, title: 'Still too cold', layer: 'crops', src: XIA + '; Robock and others, 2007',
      text: c => 'Five years later it is still about ' + deg(c.v.cold) + ' °C colder, and fields give about ' + Math.round(c.v.crops) + '% less than before the war.',
      low: () => 'Other kinds of cancer became more common about ten years after the bombs, and stayed so for the rest of the survivors\' lives.', lowSrc: () => 'Radiation Effects Research Foundation, Hiroshima' },
    { h: 1e9, title: 'Ten years later', layer: 'cold', src: 'Robock and others, 2007; ' + XIA,
      text: c => 'Children who were born in the week of the war are now ten. They have never seen a normal summer. ' + cap(big(c.dead)) + ' people were killed in the first hours, and ' + big(c.v.hungry) + ' had no food two years later.',
      low: c => cap(big(c.dead)) + ' people were killed in the first hours. In Japan, survivors are called hibakusha. Many of them spent their lives telling others what happened, so that it never happens again.', lowSrc: () => '' },
  ];
  const deg = v => v < 1 ? v.toFixed(1) : (Math.round(v * 2) / 2).toString(), cap = s => s[0].toUpperCase() + s.slice(1);

  // The five things you can look at: name, value for the key, colors for the map and what they mean
  const LAYERS = {
    dust: { name: 'Fallout', val: v => v.fallout > .5 ? 'worst' : v.fallout > .0099 ? Math.round(v.fallout * 100) + '%' : v.fallout > .0003 ? '< 1%' : 'thin', steps: [['#5b3a86', 'little'], ['#8b4fd0', 'a lot'], ['#d9a6ff', 'deadly outside']], note: 'Compared with one hour after. Drawn with typical winds: from the west in the middle latitudes, from the east near the equator.' },
    smoke: { name: 'Sunlight', val: v => v.sun < .5 ? 'same' : '−' + Math.round(v.sun) + '%', steps: [['#51473f', 'some smoke'], ['#2b2622', 'thick smoke']], note: 'Smoke high above the clouds takes away sunlight for years.' },
    cold: { name: 'Colder by', val: v => v.cold < .05 ? '0 °C' : deg(v.cold) + ' °C', steps: [['#2f6ea8', '2 °C'], ['#5aa3dc', '5 °C'], ['#a5d5f5', '10 °C'], ['#f2fbff', '20 °C']], note: 'The key shows the average of the whole planet. Colors show roughly where it hits hardest.' },
    crops: { name: 'Harvests', val: v => v.crops < .5 ? 'same' : '−' + Math.round(v.crops) + '%', steps: [['#5f9a45', 'normal'], ['#c9ab3a', '−25%'], ['#b0662a', '−50%'], ['#4a2417', 'nothing grows']], note: 'The key shows the whole world. Colors show roughly where it hits hardest.' },
    hunger: { name: 'No food', val: v => short(v.hungry), steps: [['#ffd98a', 'people with food'], ['#39404c', 'people without']], note: 'How many is from the study. Which lights go out is only drawn roughly.' },
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  function Timeline(app) {
    const map = app.map, L = root.L;
    let u = -1;               // -1 = the war itself, 0 … 1 = the years after
    let S = 0, share = 1, src = { dust: [], fire: [] }, ground = false, pick = '', stage = -1, wait = 0, dead = 0, on = false;
    let paths = [], lights = null, overlay = null, cv = null, soft = null, lastPaint = '', lastDraw = '', wide = 0, freq = [], shownFor = -1;
    const range = $('tl-range'), track = $('tl-canvas'), box = $('after'), tctx = track.getContext('2d');
    const reduce = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- the map layers ----------
    function makeLayers() {
      const pane = map.getPane('nsAfter') || map.createPane('nsAfter'); pane.style.zIndex = 455; pane.style.pointerEvents = 'none';
      const Sheet = L.ImageOverlay.extend({ _initImage() { const c = this._image = this.options.canvas; c.classList.add('leaflet-image-layer'); if (this._zoomAnimated) c.classList.add('leaflet-zoom-animated'); c.setAttribute('aria-hidden', 'true'); } });
      const sheet = (w, h, cls) => { const c = document.createElement('canvas'); c.width = w * 3; c.height = h; c.className = cls; new Sheet('', [[-85.0511, -540], [85.0511, 540]], { canvas: c, pane: 'nsAfter', interactive: false }).addTo(map); return { c, ctx: c.getContext('2d'), one: Object.assign(document.createElement('canvas'), { width: w, height: h }), w, h }; };
      cv = sheet(N, N, 'after-blocks'); soft = sheet(64, 64, 'after-smoke'); overlay = pane;
    }
    function put(s, img) { s.one.getContext('2d').putImageData(img, 0, 0); s.ctx.clearRect(0, 0, s.c.width, s.h); for (let k = 0; k < 3; k++) s.ctx.drawImage(s.one, k * s.w, 0); }
    // Which color for a value between 0 and 1 (the steps of the legend)
    const mix = (steps, x) => { const p = clamp(x, 0, 1) * (steps.length - 1), i = Math.min(steps.length - 2, Math.floor(p)), f = p - i; return steps[i].map((a, k) => a + (steps[i + 1][k] - a) * f); };
    const steps = {}, made = {}; for (const k in LAYERS) { steps[k] = LAYERS[k].steps.map(s => rgb(s[0])); made[k] = []; }
    const color = (k, x) => { const i = Math.round(clamp(x, 0, 1) * 96); return made[k][i] || (made[k][i] = mix(steps[k], i / 96)); };   // (96 ready colors: much quicker than mixing one for each block)

    function peopleLights() {      // where people live, from the city list: one light per block
      const pop = new Float32Array(N * N); (NS.CITIES || []).forEach(c => { pop[Math.floor(A.rowOf(c[2])) * N + Math.floor(A.colOf(c[3]))] += c[4]; });
      lights = []; pop.forEach((p, i) => { if (!p) return; const la = A.latOf(Math.floor(i / N)), lo = (i % N) / N * 360 - 180, far = la < -10 && lo > 110 ? .2 : la < -22 && lo < -30 ? .6 : 1.05; lights.push([i, .35 + .65 * clamp(Math.log10(p / 5e4) / 2.2, 0, 1), (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 / far]); });
    }
    function paint(force) {
      const h = A.hoursAt(u), v = A.at(S, h), lay = pick || STAGES[stage].layer, key = lay + Math.round(u * 420) + share; if (!force && key === lastPaint) return; lastPaint = key;
      if (!cv) makeLayers();
      const land = World.mask(), P = A.patterns(land), img = new ImageData(N, N), D = img.data, C = steps[lay], d = h / 24;
      const set = (i, c, a) => { i *= 4; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a * 255; };
      if (lay === 'cold') { for (let i = 0; i < N * N; i++) if (land[i]) { const x = v.cold * P.cold[i]; if (x > .4) set(i, color(lay, x < 5 ? x / 15 : x < 10 ? 1 / 3 + (x - 5) / 15 : 2 / 3 + (x - 10) / 30), .35 + .5 * clamp(x / 12, 0, 1)); } }
      else if (lay === 'crops') { for (let i = 0; i < N * N; i++) if (land[i] && i < 158 * N) { const la = A.latOf(Math.floor(i / N)); if (la > 70) continue; set(i, color(lay, v.crops / 100 * P.crops[i]), .66); } }
      else if (lay === 'hunger') { if (!lights) peopleLights(); const gone = clamp(v.hungry / 7.9e9, 0, 1) * 1.05; for (let i = 0; i < N * N; i++) if (land[i]) set(i, [10, 14, 22], .5); for (const [i, b, r] of lights) set(i, r < gone ? C[1] : C[0], r < gone ? .75 : b); }
      else if (lay === 'dust' && ground) {
        const f = new Float32Array(N * N), step = Math.min(32, h / 3), k0 = Math.floor(step), k1 = Math.min(32, k0 + 1), fr = step - k0, vis = clamp(1 - Math.log10(1 / v.fallout) / 3.3, 0, 1), w = .8 + Math.min(4, d) * 1.05;
        for (const p of paths) for (let back = 0; back < 3; back++) {     // a puff now, and the trail it left behind
          const q = Math.max(0, k0 - back * Math.max(1, k0 >> 2)), a = p.way[q], b = p.way[Math.min(32, back ? q + 1 : k1)], la = a[0] + (b[0] - a[0]) * fr, lo = a[1] + (b[1] - a[1]) * fr, cy = A.rowOf(la), cx = A.colOf(lo), R = Math.ceil(w * 1.9), amp = p.w * (1 - back * .24);
          for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const yy = Math.floor(cy) + y; if (yy < 0 || yy >= N) continue; const dx = Math.floor(cx) + x + .5 - cx, dy = yy + .5 - cy; f[yy * N + ((Math.floor(cx) + x) % N + N) % N] += amp * Math.exp(-(dx * dx * .7 + dy * dy * 1.3) / (w * w)); }
        }
        for (let i = 0; i < N * N; i++) { const x = (1 - Math.exp(-f[i] * 1.7)) * vis; if (x > .06) set(i, color(lay, x * 1.15), clamp(.2 + x * .8, 0, .85)); }
      }
      put(cv, img);
      // smoke, softer and bigger: near the burning cities first, then along the winds, then everywhere
      const M = 64, im = new ImageData(M, M), E = im.data, even = A.smooth(d, 4, 20), g = lay === 'smoke' ? 1 : lay === 'dust' ? .75 : .32;
      if (!v.little || d < 6) for (let y = 0; y < M; y++) {
        const la = A.latOf(y * 3 + 1), drift = A.wind(la) * .5 * Math.min(d, 20), sx = 7 + 9 * Math.min(d, 20), sy = 6 + 2.2 * Math.min(d, 30); let zone = 0;
        for (const c of src.fire) zone += c.w * Math.exp(-(la - c.lat) * (la - c.lat) / (2 * Math.pow(9 + d * .9, 2))); zone = zone / (src.sum || 1); const all = clamp(.55 + .45 * zone, 0, 1) * A.smooth(d, 9, 70) + zone * (1 - A.smooth(d, 9, 70));
        for (let x = 0; x < M; x++) {
          let near = 0; const lo = (x + .5) / M * 360 - 180;
          if (even < 1) for (const c of src.fire) { const dy = la - c.lat; if (dy > 3 * sy || dy < -3 * sy) continue; let dx = lo - c.lon - drift; dx -= Math.round(dx / 360) * 360; near += c.w * Math.exp(-dx * dx / (2 * sx * sx) - dy * dy / (2 * sy * sy)); }
          const thick = v.little ? Math.min(1, near) * clamp(1 - d / 6, 0, 1) * .5 : (1 - even) * (1 - Math.exp(-near * 1.4)) * clamp(.4 + d / 5, 0, 1) + even * all, i = (y * M + x) * 4;
          E[i] = 26; E[i + 1] = 22; E[i + 2] = 20; E[i + 3] = 255 * g * .8 * clamp(thick * (v.little ? 1 : .32 + v.sun / 100) * (d > 60 ? clamp(v.smoke * 1.25, 0, 1) : 1), 0, .88);
        }
      }
      put(soft, im);
    }

    // ---------- the keys under the map: five values, each shows its own map ----------
    box.innerHTML = '<div class="af-tiles" role="group" aria-label="What the map shows"></div><div class="af-foot"><div class="af-legend"></div><button type="button" class="af-less ctl" aria-pressed="false"></button></div>';
    const tiles = box.querySelector('.af-tiles'), legend = box.querySelector('.af-legend'), less = box.querySelector('.af-less');
    for (const k in LAYERS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = '<b></b><span></span>'; b.querySelector('span').textContent = LAYERS[k].name; b.onclick = () => { pick = pick === k ? '' : k; values(); paint(true); }; tiles.append(b); }
    less.onclick = () => { share = share === 1 ? .25 : 1; S = A.soot(dead, share); draw(true); values(); show(true); };
    function values() {
      const v = A.at(S, A.hoursAt(u)), lay = pick || STAGES[Math.max(0, stage)].layer;
      for (const b of tiles.children) { const t = LAYERS[b.dataset.k].val(v), e = b.firstChild; if (e.textContent !== t) e.textContent = t; const is = String(b.dataset.k === lay); if (b.getAttribute('aria-pressed') !== is) b.setAttribute('aria-pressed', is); }
      const key = lay + share; if (legend.dataset.k !== key) { legend.dataset.k = key; legend.innerHTML = ''; LAYERS[lay].steps.forEach(([c, t]) => { const s = document.createElement('span'); s.innerHTML = '<i style="background:' + c + '"></i>'; s.append(t); legend.append(s); }); legend.title = LAYERS[lay].note; const n = document.createElement('small'); n.textContent = LAYERS[lay].note; legend.append(n); }
      less.textContent = share === 1 ? 'If less smoke rises' : 'Back to most studies'; less.setAttribute('aria-pressed', String(share !== 1)); less.title = 'Some scientists expect much less smoke (Reisner and others, 2018). This shows the same war with a quarter of it.'; less.hidden = A.soot(dead) < A.TOO_LITTLE || A.soot(dead) < 1;
    }
    function card(instant) {
      const h = A.hoursAt(u), i = STAGES.findIndex(s => h < s.h), s = STAGES[i], v = A.at(S, s.look || Math.min(s.h, 10 * YEAR)); if (i === stage && shownFor === share) return; const changed = i !== stage || shownFor !== share; stage = i; shownFor = share;
      // (the text has the numbers of the end of its time, the keys follow the clock; hunger: the end of year two, like in the study)
      const c = { v: s.title === 'Hunger' || i === STAGES.length - 1 ? Object.assign({}, v, { hungry: A.at(S, 2 * YEAR).hungry }) : v, dead, ground }, low = v.little && s.low, text = low ? s.low(c) : s.text(c), from = low ? s.lowSrc(c) : s.src;
      app.setCard('Afterwards · ' + A.when(h), s.title, text + (share < 1 && !v.little ? ' (With a quarter of the smoke.)' : ''), '', !changed || instant || reduce, from ? 'Source: ' + from : '', i === STAGES.length - 1);
    }

    // ---------- the strip itself: one block per moment, higher = more explosions, then the cold of the years after ----------
    function counts(cols) { const e = app.end(), f = new Float32Array(cols); app.strikes().forEach(s => { const x = Math.floor((s.launchAt + s.flight) / e * cols); if (x >= 0 && x < cols) f[x]++; }); let m = 1; f.forEach(x => { m = Math.max(m, x); }); return f.map(x => x ? .16 + .84 * Math.log1p(x) / Math.log1p(m) : 0); }
    function draw(force) {
      const W = track.clientWidth, H = track.clientHeight; if (!W || !H) return; const dpr = Math.min(2, root.devicePixelRatio || 1), p = pos(), key = W + '|' + Math.round(p * W * 2) + '|' + S + '|' + on; if (key === lastDraw && !force) return; lastDraw = key;
      if (track.width !== Math.round(W * dpr) || force) { track.width = Math.round(W * dpr); track.height = Math.round(H * dpr); wide = 0; } const c = tctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const step = 5, n = Math.floor(W / step), nw = Math.round(n * WAR), base = H - 17; if (wide !== W) { wide = W; freq = counts(nw); }
      const little = S < 1, top = little ? 1 : A.at(S, 1.6 * YEAR).cold / 8;
      for (let i = 0; i < n; i++) {
        const war = i < nw, uu = war ? 0 : (i - nw + .5) / (n - nw), v = war ? null : A.at(S, A.hoursAt(uu)), y = war ? freq[i] : little ? .1 + .5 * clamp(1 - Math.log10(1 / v.fallout) / 4, 0, 1) : .1 + .9 * v.cold / 8, h = Math.max(3, Math.round(y * (base - 6))), past = (i + .5) / n <= p;
        c.fillStyle = war ? (past ? '#ffb547' : '#6b5228') : little ? (past ? '#b48be8' : '#4a3a63') : (past ? '#7cc0f2' : '#2c4a63'); if (war && !freq[i]) c.fillStyle = past ? '#8a6a34' : '#39332a'; c.fillRect(i * step, base - h, step - 1, h);
      }
      c.fillStyle = '#ecebe7'; c.fillRect(nw * step - 1, 4, 1, base);
      c.font = '500 12px Rubik, sans-serif'; c.textBaseline = 'alphabetic'; c.fillStyle = '#b3b8c1'; const e = app.end() / 60; c.textAlign = 'left'; const first = e >= 90 ? 'First ' + (e / 60).toFixed(1).replace('.0', '') + ' hours' : 'First ' + Math.round(e) + ' min'; c.fillText(c.measureText(first).width < nw * step - 8 ? first : 'War', 0, H - 3);
      let free = W; c.textAlign = 'center'; const names = W > 620 ? A.STOPS : [['day', 24], ['month', 730], ['year', YEAR], ['10 years', 10 * YEAR]];   // (from the right: the last one is always there)
      for (const [t, h] of names.slice().reverse()) { const m = c.measureText(t).width, x = Math.min(nw * step + A.uAt(h) * (W - nw * step), W - m / 2); if (x + m / 2 > free || x - m / 2 < nw * step + 3) continue; c.fillText(t, x, H - 3); free = x - m / 2 - 8; }
      const x = clamp(p * W, 4, W - 4); c.fillStyle = '#0b0d11'; c.fillRect(x - 5, 1, 10, base + 3); c.fillStyle = '#fff'; c.fillRect(x - 3, 3, 6, base - 1);
    }
    const pos = () => u >= 0 ? WAR + (1 - WAR) * u : WAR * clamp(app.t() / app.end(), 0, 1);
    let said = ''; function label() { const v = Math.round(pos() * 1000); if (document.activeElement !== range || !dragging) range.value = v; const t = u >= 0 ? A.when(A.hoursAt(u)) + ' the war' : Math.round(app.t() / 60) + ' minutes after the first launch'; if (t !== said) { said = t; range.setAttribute('aria-valuetext', t); } }

    // ---------- moving through time ----------
    function enter(instant) {
      if (on) return; app.seekEnd(); on = true; dead = app.dead();   // (the years after always belong to the whole war) S = A.soot(dead, share); stage = -1; pick = '';
      const list = app.sorted(); src = A.sources(list, app.deathsOf); src.sum = src.fire.reduce((a, c) => a + c.w, 0); ground = src.dust.length > 0;
      paths = []; src.dust.forEach((c, i) => { for (let k = 0; k < 2; k++) paths.push({ w: .35 + .65 * c.w, way: A.drift(c.lat, c.lon, i * 2 + k + 1) }); });
      document.body.classList.add('after'); box.hidden = false; app.enterAfter(instant); if (cv) overlay.style.display = '';
    }
    function leave() { if (!on) return; on = false; u = -1; stage = -1; lastPaint = ''; wait = 0; document.body.classList.remove('after'); box.hidden = true; if (overlay) overlay.style.display = 'none'; app.leaveAfter(); }
    function show(force, instant) { card(instant); paint(force); values(); app.clock(A.when(A.hoursAt(u))); draw(); label(); }
    function toAfter(x, instant) { const was = on; enter(instant); u = clamp(x, 0, 1); show(true, instant || was); }
    function go(p, quick) { wait = 0; if (p > WAR + .001) { if (!on) app.seekEnd(); toAfter((p - WAR) / (1 - WAR), true); } else { leave(); app.seek(p / WAR * app.end(), quick); } draw(); label(); }
    let dragging = false, want = null, raf = 0;
    const flush = quick => { raf = 0; if (want == null) return; const p = want; want = null; go(p, quick); };
    range.addEventListener('input', () => { dragging = true; app.hold(); want = range.value / 1000; if (!raf) raf = requestAnimationFrame(() => flush(true)); });
    range.addEventListener('change', () => { cancelAnimationFrame(raf); want = range.value / 1000; dragging = false; flush(false); });
    addEventListener('resize', () => draw(true));

    return {
      get on() { return on; }, get u() { return u; }, get done() { return on && u >= 1; }, get soot() { return S; }, go, leave, toAfter, STAGES,
      get waiting() { return wait > 0; },
      reset() { leave(); wait = 0; share = 1; S = A.soot(0); wide = 0; draw(true); label(); },
      ready() { S = A.soot(app.dead(true), share); draw(true); },            // (all deaths are counted now: the strip can show the cold)
      warOver() { wait = WAIT; },
      // The arrow keys: in the war 5 minutes at a time, afterwards from stop to stop
      step(dir) {
        const stops = A.STOPS.map(s => A.uAt(s[1]));
        if (on) { const next = dir > 0 ? stops.find(x => x > u + .002) : stops.slice().reverse().find(x => x < u - .002); if (next == null) { if (dir < 0) go(WAR, false); return; } toAfter(next); }
        else if (dir > 0 && app.t() >= app.end()) toAfter(stops[0]); else app.seek(app.t() + dir * 300, false); draw(); label();
      },
      frame(dt, running) {
        if (wait > 0 && running) { wait -= dt; if (wait <= 0) toAfter(0); }
        else if (on && running) { u = Math.min(1, u + dt / SECONDS); show(); if (u >= 1) app.finished(); }
        draw(); label();
      },
    };
  }
  NS.Timeline = Timeline;
})(typeof window !== 'undefined' ? window : globalThis);
