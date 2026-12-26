'use strict';
/* Crumbs, part 5: the page. The picture, your finger, the keys and the sounds. The menus are in menus.js. */
const Crumbs = (() => {
  const E = Engine, { MATS, ID, BOOK, TOOLS, KIND } = Stuff, tabOf = m => m.tab === 'gas' ? 'liquid' : m.tab, inTab = t => t === 'things' ? Stamps.LIST : t === 'liquid' ? [...Stuff.inTab('liquid'), ...Stuff.inTab('gas')] : Stuff.inTab(t),
    TABS = Stuff.TABS.filter(t => t[0] !== 'gas').map(t => t[0] === 'liquid' ? [t[0], t[1], 'Liquids and gases'] : t), $ = q => document.querySelector(q), store = GS.store;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const btn = (cls, text, name, fn) => { const b = el('button', cls, text); b.type = 'button'; if (name) { b.setAttribute('aria-label', name); b.title = name; } b.onclick = e => { if (e.detail) b.blur(); fn(b); }; return b; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rand = (a, b) => a + Math.random() * (b - a);
  const cv = $('#c'), g = cv.getContext('2d'), stage = $('#stage'), rough = matchMedia('(pointer: coarse)').matches;
  // ✏️ EDIT: brush sizes and speeds
  const SIZES = [1, 2, 3, 4, 5, 7, 9, 12, 16, 22, 30, 42], SPEEDS = [.25, .5, 1, 2, 4], SPEEDNAMES = ['¼×', '½×', '1×', '2×', '4×'];
  // ✏️ EDIT: little ideas for beginners: [what it finds in the book, the words, what a tap on it picks]
  const IDEAS = [['water+lava', 'Pour water on lava', 'water'], ['burn:wood', 'Hold fire to some wood', 'fire'], ['tree', 'Plant a seed in dirt and water it', 'seed'], ['melt:sand', 'Pour lava on sand. What does it melt into?', 'lava'], ['burn:tnt', 'Light some TNT', 'fire'], ['salt+ice', 'Put salt on ice', 'salt'], ['fulgurite', 'Let lightning strike the sand', 'bolt'], ['light', 'Put a lamp next to a battery', 'lamp'], ['water+cement', 'Mix cement with water and wait', 'water'], ['oil+ash', 'Make soap from oil and ash', 'oil'], ['bake', 'Bake mud very hot', 'heat'], ['acid+sugar', 'Pour acid on sugar', 'acid'], ['antfood', 'Give sugar to an ant', 'sugar'], ['shroom', 'Drop spores on mud', 'spores'], ['freeze', 'Freeze some water', 'cold'], ['split', 'Put a battery into salt water', 'battery'], ['honey', 'Bring a bee to a flower', 'bee'], ['diamond', 'Blow up coal. Again and again.', 'coal'], ['water+sodium', 'Throw sodium into water', 'sodium'], ['fishkids', 'Feed a fish with leaves', 'fish'], ['turn', 'Let a fan blow on a turbine', 'fan'], ['tocloud', 'Make steam high up in the sky', 'heat'], ['cactus', 'Plant a seed in sand', 'seed'], ['mercury+uranium', 'Find out how to make gold', 'mercury'], ['plasma', 'Heat up a gas to 4000 °C', 'heat'], ['meltdown', 'Make a really big pile of uranium', 'uranium']];
  const SIGNS = { heat: '🌡', cold: '❄', power: '⚡', boom: '💥', bolt: '⚡', wind: '💨' }, WORDS = { heat: 'heat', cold: 'cold', power: 'electricity', boom: 'a bang' };

  /* ---- what the visitor chose, kept for next time ---- */
  const S = { mat: 'sand', tab: 'best', tool: 'pen', size: rough ? 9 : 7, square: false, over: false, mirror: false, sky: 'day', drawn: false, speed: 1, glow: true, all: false, blocks: 1, ideas: true, dir: 1, col: 0 };
  { const old = store.get('crumbs.set', null); if (old && typeof old === 'object') for (const k in S) if (typeof old[k] === typeof S[k]) S[k] = old[k]; }
  TABS.splice(1, 0, ['things', '🏘', 'Things to place']); const matOf = k => TOOLS[k] || Stamps.BY[k] || MATS[ID[k]];
  if (!matOf(S.mat)) S.mat = 'sand'; if (!TABS.some(t => t[0] === S.tab)) S.tab = 'best'; if (!SIZES.includes(S.size)) S.size = 7; if (!SPEEDS.includes(S.speed)) S.speed = 1; S.dir &= 3; S.col &= 7; S.blocks = clamp(S.blocks | 0, 0, 2);
  let keepT = 0; const keep = () => { clearTimeout(keepT); keepT = setTimeout(() => store.set('crumbs.set', S), 300); };
  const list = store.get('crumbs.found', []), found = new Set(Array.isArray(list) ? list.filter(k => typeof k === 'string') : []), known = new Set();
  const unlock = p => { let fresh = ''; for (const k of [p.a, p.b, ...p.out]) { const m = MATS[ID[k.replace('melt:', '')]]; if (m && m.lock && !known.has(m.key)) { known.add(m.key); fresh = m.key; } } return fresh; };
  for (const p of BOOK) if (found.has(p.key)) { E.seen[p.id] = 1; unlock(p); }
  const can = m => S.all || !m.lock || known.has(m.key);

  /* ---- the world on the screen ---- */
  let o, W, H, sc, wc, wx, img, px, lc, lx, limg, L, dpr = 1, fitK = 1, K = 1, X = 0, Y = 0, anim = 0, frameNo = 0, paused = false, erase = false, view = '', name = '', dirty = false, flash = 0, shake = 0, party = null, rules = null;
  let thrifty = false, slowT = 0, slowN = 0;
  const eye = { z: 1, x: .5, y: .5 }, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function setup() {                                    // a different world: new pictures
    o = E.cur; W = E.W; H = E.H; wc = canvas(W, H); wx = wc.getContext('2d'); img = wx.createImageData(W, H); px = new Uint32Array(img.data.buffer);
    L = Art.lights(W, H); lc = canvas(L.gw, L.gh); lx = lc.getContext('2d'); limg = lx.createImageData(L.gw, L.gh); sc = canvas(W, H); eye.z = 1; eye.x = eye.y = .5; paintSky(); fit();
  }
  function paintSky() { const x = sc.getContext('2d'), i = x.createImageData(W, H); Art.sky(W, H, o.sky, new Uint32Array(i.data.buffer)); x.putImageData(i, 0, 0); o.redraw.fill(2); }
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || !o) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); let k = Math.min(w * dpr / W, h * dpr / H); const n = Math.floor(k + .001); if (n >= 1 && k - n < k * .05) k = n;      // whole pixels look sharper
    if (thrifty && k > 2) { dpr *= 2 / k; k = 2; }       // slow phone: fewer pixels, same size
    fitK = k; const big = eye.z > 1.001, cw = big ? w : Math.min(w, W * k / dpr), ch = big ? h : Math.min(h, H * k / dpr);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; place();
  }
  function place() {
    K = fitK * eye.z; const axis = (size, all, c) => all <= size + 1 ? (size - all) / 2 : clamp(size / 2 - c * all, size - all, 0);
    X = axis(cv.width, W * K, eye.x); Y = axis(cv.height, H * K, eye.y); eye.x = (cv.width / 2 - X) / (W * K); eye.y = (cv.height / 2 - Y) / (H * K); $('#zoomed').hidden = eye.z < 1.01;
  }
  function zoom(z, cx = cv.width / 2, cy = cv.height / 2) {      // cx, cy: the point that stays where it is
    const u = (cx - X) / K / W, v = (cy - Y) / K / H, was = eye.z > 1.001, fx = cx / cv.width, fy = cy / cv.height; eye.z = clamp(z, 1, 10); if (eye.z < 1.02) eye.z = 1;
    if (was !== eye.z > 1.001) { fit(); cx = fx * cv.width; cy = fy * cv.height; } K = fitK * eye.z; eye.x = u - (cx - cv.width / 2) / (W * K); eye.y = v - (cy - cv.height / 2) / (H * K); place();
  }
  function roomFor(blocks = S.blocks) {                 // how many blocks a new world gets on this screen
    const d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(200, stage.clientWidth) * d, h = Math.max(180, stage.clientHeight) * d; let k = Math.max(1, Math.round(Math.sqrt(w * h / [30000, 64000, 130000][blocks])));
    while (k > 1 && (w / k < 170 || h / k < 142)) k--; const cut = v => clamp(Math.floor(v / k / 4) * 4, 64, 640); return [Math.max(172, cut(w)), Math.max(144, cut(h))];
  }
  function blocksToPixels(all) {
    const t = anim; if (view) { Art.layer(o, px, view); wx.putImageData(img, 0, 0); return; }
    for (let c = 0; c < o.redraw.length; c++) if (all || o.redraw[c]) { if (o.redraw[c]) o.redraw[c]--; Art.chunk(o, px, L, c, t); } else if ((c + frameNo & 7) === 0 && !paused) Art.chunk(o, px, L, c, t);      // sleeping water still glitters
    Art.animals(o, px, L, t); Art.flying(o, px, L, E.F, E.bolts, t); wx.putImageData(img, 0, 0); if (S.glow) { Art.shine(L, limg.data); lx.putImageData(limg, 0, 0); }
  }
  function draw() {
    blocksToPixels(false); const c = cv; let x = X, y = Y; if (shake > .3) { x += rand(-shake, shake) * dpr; y += rand(-shake, shake) * dpr; shake *= .86; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; if (X > 0 || Y > 0 || shake > .3) { g.fillStyle = '#141a2c'; g.fillRect(0, 0, c.width, c.height); }
    if (!view) g.drawImage(sc, x, y, W * K, H * K); g.drawImage(wc, x, y, W * K, H * K);
    if (!view && S.glow) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.drawImage(lc, x, y, L.gw * 4 * K, L.gh * 4 * K); g.globalCompositeOperation = 'source-over'; }
    if (flash > .02) { g.fillStyle = `rgba(225,235,255,${flash})`; g.fillRect(0, 0, c.width, c.height); flash *= .78; }
    if (api.over) api.over(g, X, Y, K, dpr); brushRing();
  }
  function picture(k) {                                 // the whole world as a picture, k pixels per block
    blocksToPixels(true); const c = canvas(W * k, H * k), q = c.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(sc, 0, 0, c.width, c.height); q.drawImage(wc, 0, 0, c.width, c.height);
    q.globalCompositeOperation = 'lighter'; q.imageSmoothingEnabled = true; Art.shine(L, limg.data); lx.putImageData(limg, 0, 0); q.drawImage(lc, 0, 0, L.gw * 4 * k, L.gh * 4 * k); return c;
  }

  /* ---- drawing ---- */
  const mouse = { x: 0, y: 0, on: false, keys: false }, past = [], future = []; let hand = null;
  const DENS = { [KIND.POWDER]: .42, [KIND.LIQUID]: .55, [KIND.GAS]: .22, [KIND.FLAME]: .35, [KIND.SOLID]: 1 };
  const cell = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * dpr - X) / K, ((e.clientY - r.top) * dpr - Y) / K]; };
  const hideTip = () => { clearTimeout(tipT); delete $('#look').dataset.tip; $('#look').hidden = true; };
  const auxOf = m => m.turn === 'dir' ? S.dir : m.turn === 'side' ? S.dir === 3 ? 0 : 1 : m.turn === 'color' ? S.col : undefined;
  const shot = () => Object.assign(E.snapshot(), rules && { rules: { left: { ...rules.left }, used: rules.used, mine: rules.mine.slice() } });
  function remember() { past.push(shot()); if (past.length > 15) past.shift(); future.length = 0; bar(); }
  function jump(from, to) { const s = from.pop(); if (!s) return; to.push(shot()); if (rules && s.rules) { Object.assign(rules, { left: { ...s.rules.left }, used: s.rules.used, mine: s.rules.mine.slice() }); counts(); } if (!E.restore(s)) { const n = E.make(s.w, s.h, s.room); E.use(n); E.restore(s); setup(); } else paintSky(); o.counting = true; dirty = true; bar(); }
  function begin(x, y, wipe) {
    const m = matOf(S.mat); remember(); o.counting = true; dirty = true; party = null; stage.classList.add('drawing');
    hand = { x, y, lx: x, ly: y, x0: x, y0: y, t: 0, moved: true, erase: erase || wipe, m, id: m.tool ? 0 : m.id, aux: auxOf(m), shape: S.tool !== 'pen' && !wipe && !(m.stamp && !erase), since: performance.now() };
    if (api.begun) api.begun(); if (!begin.once) { begin.once = 1; GS.played('crumbs'); if (!S.drawn) { S.drawn = true; keep(); idea(); } } if ((S.tool === 'fill' && !m.stamp) || S.tool === 'pick') { hand.shape = false; if (S.tool === 'pick') choose(x, y); else bucket(x, y); hand = null; stage.classList.remove('drawing'); }
  }
    const stamping = () => hand && hand.m.stamp && !hand.erase;
  const land = (m, x, y) => { const c = clamp(x | 0, 1, W - 2), free = b => E.open[o.type[b * W + c]]; let b = clamp(y | 0, 1, H - 2); if (!free(b)) { for (let k = 0; k < 50 && b > 1 && !free(b); k++) b--; } else while (b < H - 2 && free(b + 1)) b++; return [Math.round(x - m.w / 2), b]; };      // things land on the ground below your finger
  function finish() { if (!hand) return; if (stamping()) { Stamps.place(hand.m, ...land(hand.m, hand.x, hand.y)); o.redraw.fill(2); GS.sfx('place'); GS.buzz(12); } else if (hand.shape) shape(); hand = null; stage.classList.remove('drawing'); if (!paused) return; o.redraw.fill(2); }
  function choose(x, y) { const i = (y | 0) * W + (x | 0), t = o.type[i]; past.pop(); bar(); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; if (!t) { setErase(true); return; } let k = MATS[t] ? MATS[t].key : ''; if (k === 'melt') k = MATS[o.aux[i]].key; if (k === 'sprout') k = 'seed'; if (k) pick(k, true); }
  function bucket(x, y) { const m = matOf(S.mat); if (m.tool || m.kind === KIND.BUG) return; const a = auxOf(m); E.flood(x | 0, y | 0, i => { if (rules) { if (erase || !here(i % W, i / W | 0) || !E.open[o.type[i]] || !spend(m.key)) return; rules.mine[i] = m.id; } E.put(i % W, i / W | 0, erase ? 0 : m.id, a); }); }
  const here = (x, y) => { const z = rules && rules.area; return !z || (x >= z[0] && y >= z[1] && x <= z[2] && y <= z[3]); };
  const spend = k => { if (!rules) return true; if (!(rules.left[k] > 0)) return false; rules.left[k]--; rules.used++; return true; };
  function dab(x, y, full) {                            // one block under the brush
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; const i = y * W + x, t = o.type[i];
    if (hand.erase) { if (rules) { if (rules.mine[i] !== t || !t) return; rules.left[MATS[t].key]++; rules.used--; rules.mine[i] = 0; } if (t || o.gate[i]) E.put(x, y, 0); return; }
    const m = hand.id, k = hand.m.kind; if (t === m && (k !== KIND.SOLID || hand.aux === undefined || o.aux[i] === hand.aux)) return;
    if (m === ID.fire && !E.open[t]) { if (!o.burn[i] && Math.random() < .3) E.ignite(i, t); return; }
    if (!(S.over || E.open[t] || t === m || (k === KIND.SOLID && E.kind[t] === KIND.LIQUID))) return; if (!full && Math.random() > DENS[k]) return;
    if (rules) { if (!here(x, y) || !spend(hand.m.key)) return; rules.mine[i] = m; } E.put(x, y, m, hand.aux);
  }
  function thin(x, y, u, v, fn) {                       // a line one block wide without gaps at the corners, so that electricity gets through and water does not
    x = Math.floor(x); y = Math.floor(y); u = Math.floor(u); v = Math.floor(v); const dx = Math.abs(u - x), dy = Math.abs(v - y), a = u > x ? 1 : -1, b = v > y ? 1 : -1; let e = dx - dy; const put = () => { fn(x, y); if (S.mirror) fn(W - 1 - x, y); }; put();
    while (x !== u || y !== v) { if (y === v || (x !== u && e >= 0)) { x += a; e -= 2 * dy; } else { y += b; e += 2 * dx; } put(); }
  }
  const snap = v => S.size & 1 ? Math.floor(v) + .5 : Math.round(v);
  function sweep(x0, y0, x1, y1, fn, r = S.size / 2, square = S.square) {      // every block the brush touches on its way
    if (r <= .5) return thin(x0, y0, x1, y1, fn);
    x0 = snap(x0); y0 = snap(y0); x1 = snap(x1); y1 = snap(y1); const vx = x1 - x0, vy = y1 - y0, q = vx * vx + vy * vy, rr = r * r + .01;
    for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++) for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
      const a = x + .5 - x0, b = y + .5 - y0, u = q ? clamp((a * vx + b * vy) / q, 0, 1) : 0, d = a - u * vx, e = b - u * vy;
      if (square ? Math.max(Math.abs(d), Math.abs(e)) < r + .01 : d * d + e * e <= rr) { fn(x, y); if (S.mirror) fn(W - 1 - x, y); }
    }
  }
  function input() {                                    // before every step, while the finger is down
    if (!hand || hand.shape || stamping()) return; const { x, y, lx: a, ly: b, m, t } = hand, still = !hand.moved; hand.moved = false; hand.lx = x; hand.ly = y; hand.t++;
    if (m.tool && !hand.erase) {
      if (m.key === 'bolt') { if (t % 14 === 0) for (const q of S.mirror ? [x, W - x] : [x]) E.bolt(clamp(q + rand(-26, 26), 2, W - 3) | 0, E.D < 0 && E.D !== -1 ? H - 2 : 1, clamp(q, 1, W - 2) | 0, clamp(y, 1, H - 2) | 0); }
      else if (m.key === 'wind') { if (!still) { E.wind(x | 0, y | 0, clamp((x - a) * .5, -4, 4), clamp((y - b) * .5, -4, 4), Math.max(6, S.size)); E.toss(x + rand(-4, 4), y + rand(-4, 4), (x - a) * .3, (y - b) * .3, E.SPARK, 8, 9); } }
      else E.warmth(x | 0, y | 0, Math.max(1, S.size >> 1), m.key === 'heat' ? 22 : -8); return;
    }
    if (m.kind === KIND.BUG && !hand.erase) { if (t % 9 === 0) for (let k = 0; k < Math.max(1, S.size >> 3); k++) dab(x + rand(-1, 1) * S.size / 2 | 0, y + rand(-1, 1) * S.size / 2 | 0, true); return; }
    if (still && (paused || m.kind === KIND.SOLID || hand.erase) && t) return; sweep(a, b, x, y, (u, v) => dab(u, v, paused || S.size < 3));
  }
  function shape() {
    const { x0, y0, x, y } = hand, T = S.tool, put = (a, b) => { dab(a, b, true); if (S.mirror) dab(W - 1 - a, b, true); };
    if (T === 'line') sweep(x0, y0, x, y, (a, b) => dab(a, b, true));
    if (T === 'box') for (const [a, b, c, d] of [[x0, y0, x, y0], [x, y0, x, y], [x, y, x0, y], [x0, y, x0, y0]]) sweep(a, b, c, d, (u, v) => dab(u, v, true), S.size / 2, true);
    if (T === 'block') for (let b = Math.floor(Math.min(y0, y)); b <= Math.max(y0, y); b++) for (let a = Math.floor(Math.min(x0, x)); a <= Math.max(x0, x); a++) put(a, b);
    if (T === 'ring' || T === 'disc') { const r = Math.hypot(x - x0, y - y0), t = S.size / 2; for (let b = Math.floor(y0 - r - t); b <= y0 + r + t; b++) for (let a = Math.floor(x0 - r - t); a <= x0 + r + t; a++) { const d = Math.hypot(a + .5 - x0, b + .5 - y0); if (T === 'disc' ? d <= r : Math.abs(d - r) <= t) put(a, b); } }
  }
  function tapOn(x, y) {                                // switches, and turning fans or changing lamps
    const n = rough ? 4 : 1; let hit = -1, best = 99; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const u = x + a | 0, v = y + b | 0; if (E.inside(u, v) && o.type[v * W + u] === ID.switch && a * a + b * b < best) { best = a * a + b * b; hit = v * W + u; } }
    if (hit >= 0 && !erase) { const on = o.aux[hit] ? 0 : 1; o.counting = true; dirty = true; E.flood(hit % W, hit / W | 0, i => { o.aux[i] = on; E.wake(i); }); GS.sfx('click'); GS.say(on ? 'Switch on' : 'Switch off'); return true; }
    const m = matOf(S.mat), i = (y | 0) * W + (x | 0); if (!m.turn || erase || S.tool !== 'pen' || !E.inside(x | 0, y | 0) || o.type[i] !== m.id) return false;
    const v = m.turn === 'color' ? o.aux[i] + 1 & 7 : m.turn === 'side' ? o.aux[i] ^ 1 : o.aux[i] + 1 & 3; remember(); E.flood(x | 0, y | 0, q => { o.aux[q] = v; E.wake(q); }); if (m.turn === 'color') S.col = v; else S.dir = m.turn === 'side' ? v ? 1 : 3 : v; turner(); GS.sfx('click'); return true;
  }
  function brushRing() {
    const h = hand && hand.shape ? hand : null; if (!h && !(mouse.on || mouse.keys || stamping())) return; const { x, y } = h || mouse, r = S.size / 2, m = matOf(S.mat); if (m.stamp && !erase && !h) { const q = hand || mouse, [a, b] = land(m, q.x, q.y); g.save(); g.globalAlpha = .8; g.imageSmoothingEnabled = false; g.drawImage(Stamps.picture(m), X + a * K, Y + (b - m.h + 1) * K, m.w * K, m.h * K); g.restore(); return; } const to = (u, v) => [X + u * K, Y + v * K]; g.save();
    g.beginPath(); if (h) {
      const [a, b] = to(h.x0, h.y0), [c, d] = to(x, y), T = S.tool; g.globalAlpha = .55; g.strokeStyle = g.fillStyle = erase ? '#ffffff' : (h.m.color || '#fff').split(' ')[0]; g.lineWidth = Math.max(2, S.size * K); g.lineCap = S.square ? 'square' : 'round';
      if (T === 'line') { g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } if (T === 'box') { g.lineCap = 'square'; g.lineJoin = 'miter'; g.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); g.stroke(); } if (T === 'block') { g.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); g.fill(); } if (T === 'ring' || T === 'disc') { g.arc(a, b, Math.hypot(c - a, d - b), 0, 7); T === 'ring' ? g.stroke() : g.fill(); }
    } else {
      const [a, b] = to(snap(x), snap(y)), R = Math.max(r * K, 3 * dpr); for (const [w, c] of [[4, 'rgba(10,14,30,.55)'], [2, '#fff']]) { g.beginPath(); S.square ? g.rect(a - R, b - R, R * 2, R * 2) : g.arc(a, b, R, 0, 7); g.lineWidth = w * dpr; g.strokeStyle = c; g.stroke(); }
      if (mouse.keys) { g.beginPath(); g.fillStyle = '#fff'; g.fillRect(a - dpr, b - dpr, dpr * 2, dpr * 2); }
    } g.restore();
  }

  /* ---- fingers and mouse ---- */
  const ptr = new Map(); let pinch = null, pan = null;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Snd.start(); shut(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } ptr.set(e.pointerId, e); mouse.keys = false; const [x, y] = cell(e);
    if (ptr.size === 2) { if (hand) { if ((stamping() || performance.now() - hand.since < 350) && past.length) { hand = null; E.restore(past.pop()); } else finish(); stage.classList.remove('drawing'); bar(); } const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, z: eye.z, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; return; }
    if (ptr.size > 2) return; if (e.button === 1) { pan = { x: e.clientX, y: e.clientY, far: 0 }; return; }
    if (api.block && api.block(x, y)) return; if (e.button === 0 && tapOn(x, y)) return; begin(x, y, e.button === 2 || e.buttons & 32);
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = cell(e); mouse.x = x; mouse.y = y; mouse.on = e.pointerType === 'mouse'; if (mouse.on) mouse.keys = false; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, e);
    if (pan) { eye.x -= (e.clientX - pan.x) * dpr / (W * K); eye.y -= (e.clientY - pan.y) * dpr / (H * K); pan.far += Math.abs(e.clientX - pan.x) + Math.abs(e.clientY - pan.y); pan.x = e.clientX; pan.y = e.clientY; place(); return; }
    if (pinch && ptr.size > 1) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), u = (a.clientX + b.clientX) / 2, v = (a.clientY + b.clientY) / 2, r = cv.getBoundingClientRect(); zoom(pinch.z * d / pinch.d, (u - r.left) * dpr, (v - r.top) * dpr);
      if (eye.z > 1) { eye.x -= (u - pinch.x) * dpr / (W * K); eye.y -= (v - pinch.y) * dpr / (H * K); place(); } pinch.x = u; pinch.y = v; return;
    }
    if (hand && !pinch) { if (Math.abs(hand.x - x) + Math.abs(hand.y - y) > .4) hand.moved = true; hand.x = x; hand.y = y; }
  });
  const up = e => { ptr.delete(e.pointerId); if (pan) { if (pan.far < 5) { past.push(null); choose(...cell(e)); } pan = null; } if (!ptr.size) { pinch = null; } if (hand) { if (hand.t === 0 && !hand.shape) input(); finish(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { mouse.on = false; $('#look').hidden = true; }); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(eye.z * Math.exp(-clamp(e.deltaY, -160, 160) * .003), e.offsetX * dpr, e.offsetY * dpr); }, { passive: false });

  /* ---- sounds: noise and simple tones ---- */
  const Snd = (() => {
    let ac = null, noise = null, beds = null, last = 0;
    function start() {
      if (GS.muted) return; if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
      const n = ac.sampleRate * 2, d = (noise = ac.createBuffer(1, n, ac.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const bed = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; v.gain.value = 0; s.connect(fl).connect(v).connect(ac.destination); s.start(0, Math.random()); return v.gain; };
      beds = { fire: bed('bandpass', 380, .6), water: bed('bandpass', 1100, .5), wind: bed('lowpass', 240, .9) };
    }
    function burst(f, to, dur, vol, type = 'lowpass', at = 0) {
      if (!ac || GS.muted) return; const t = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.playbackRate.value = rand(.7, 1.2); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + dur);
      v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(fl).connect(v).connect(ac.destination); s.start(t, Math.random()); s.stop(t + dur + .02);
    }
    const SCALE = [0, 2, 4, 7, 9];                       // ✏️ EDIT: with these five notes everything sounds good together
    function listen() {                                 // what happened since last time?
      const v = E.ev, now = performance.now(), quiet = !ac || GS.muted;
      if (v.boom) { const p = Math.min(1, v.boom / 26); if (!quiet) { burst(500 + 700 * p, 40, .35 + p * 1.1, .16 + p * .3); GS.tone(110 - 50 * p, .3 + p * .5, 'sine', .08 + p * .1, 0, 28); } if (!GS.calm()) { shake = Math.max(shake, p * 9); if (p > .5) flash = Math.max(flash, .3 * p); } }
      if (v.light && v.zap && !GS.calm()) flash = Math.max(flash, .3);
      if (!quiet && now - last > 55) {
        last = now; if (v.zap > 4) { burst(5000, 700, .18, .12, 'highpass'); burst(160, 50, 1.1, .2, 'lowpass', .12); }
        if (v.hiss > 2) burst(3200, 1800, .16, Math.min(.05, v.hiss * .004), 'highpass'); if (v.splash > 3) burst(1500, 500, .13, Math.min(.05, v.splash * .003), 'bandpass'); if (v.pop) burst(1800, 300, .22, .07); if (v.crack > 3) burst(4200, 2500, .1, .05, 'bandpass'); if (v.whoosh > 2) burst(500, 1400, .3, Math.min(.09, v.whoosh * .006), 'bandpass');
        for (let k = 0; k < v.notes.length && k < 10; k += 2) { const n = Math.round(clamp(v.notes[k], 0, 1) * 16), f = 174.6 * Math.pow(2, (SCALE[n % 5] + 12 * (n / 5 | 0)) / 12); GS.tone(f, .7, v.notes[k + 1] ? 'triangle' : 'sine', .07); GS.tone(f * 2, .3, 'sine', .02); }
        v.hiss = v.splash = v.crack = v.whoosh = v.pop = v.zap = 0; v.notes.length = 0;
      } else if (quiet) v.notes.length = v.zap = 0; v.boom = v.light = 0;
      if (beds && frameNo % 10 === 0) {                 // the sound of fire, water and wind: a few blocks tell how much there is
        let f = 0, w = 0; for (let k = 0; k < 1400; k++) { const i = Math.random() * W * H | 0, t = o.type[i]; if (t === ID.fire || t === ID.lava || o.burn[i]) f++; else if (t === ID.water && o.speed[i] > 2) w++; }
        const on = quiet || paused ? 0 : 1, set = (b, v) => b.setTargetAtTime(v * on, ac.currentTime, .25); set(beds.fire, Math.min(.07, f * .0022)); set(beds.water, Math.min(.05, w * .006)); set(beds.wind, E.airOn ? .05 : 0);
      }
    }
    return { start, listen, burst, stop() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }, resume() { if (ac && !GS.muted) ac.resume().catch(() => {}); } };
  })();

  /* ---- keys around the world ---- */
  { const c = canvas(256, 128), x = c.getContext('2d'); for (const m of MATS) { const i = x.createImageData(16, 16); Art.sample(m.id, 16, new Uint32Array(i.data.buffer)); x.putImageData(i, (m.id & 15) * 16, (m.id >> 4) * 16); } document.documentElement.style.setProperty('--sheet', `url(${c.toDataURL()})`); }
  function icon(k) { if (Stamps.BY[k]) { const p = Stamps.picture(Stamps.BY[k]), c = canvas(p.width, p.height); c.getContext('2d').drawImage(p, 0, 0); c.className = 'bit pict'; c.setAttribute('aria-hidden', 'true'); return c; } const hot = k.startsWith('melt:'), key = hot ? k.slice(5) : k, n = el('i', 'bit'), id = ID[key]; if (SIGNS[key]) { n.classList.add('word'); n.textContent = SIGNS[key]; } else { n.style.backgroundPosition = `${-(id & 15) * 32}px ${-(id >> 4) * 32}px`; n.style.backgroundSize = '512px 256px'; } if (hot) n.classList.add('melted'); n.setAttribute('aria-hidden', 'true'); return n; }
  const word = k => WORDS[k] || (TOOLS[k] ? TOOLS[k].name.toLowerCase() : Stuff.name(k)), big = t => t[0].toUpperCase() + t.slice(1), press = (b, v) => b.setAttribute('aria-pressed', !!v);
  function tabs() { const t = $('#tabs'); t.textContent = ''; for (const [id, ico, title] of TABS) { const b = btn('', ico, title, () => { S.tab = id; keep(); tabs(); mats(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', S.tab === id); t.append(b); } }
  function mats() {
    const box = $('#mats'), mine = api.pad ? [] : rules ? Object.keys(rules.left).map(matOf) : inTab(S.tab); box.textContent = ''; $('#tabs').style.display = api.level ? 'none' : ''; $('#game').classList.toggle('level', !!api.level); if (api.pad) { box.append(api.pad()); return; }
    for (const m of mine) { const ok = rules || can(m), b = btn('mat' + (ok ? '' : ' shut'), '', ok ? m.name : 'Not found yet', () => ok ? pick(m.key) : lockedNote(m)); b.dataset.k = m.key; const i = ok ? icon(m.key) : el('i', 'bit', '?'); b.append(i, el('span', '', ok ? m.name : '?')); if (rules) b.append(el('span', 'left')); press(b, !erase && S.mat === m.key); box.append(b); } counts();
  }
  const counts = () => { if (rules) for (const b of $('#mats').children) { const n = b.querySelector('.left'); if (n) n.textContent = rules.left[b.dataset.k]; } };
  const lockedNote = m => { const p = BOOK.find(q => q.out.includes(m.key) && q.a !== m.key && q.b !== m.key); GS.toast(p ? `Not found yet. Try: ${word(p.a)} and ${word(p.b)}` : 'Not found yet. Keep mixing!'); };
  function about() { const m = matOf(S.mat), a = $('#about'); a.textContent = ''; a.append(el('b', '', erase ? 'Eraser' : m.name), erase ? 'Takes blocks away.' : m.say || ''); }
  let tipT = 0; function tip(a, b, ms = 2600) { const l = $('#look'); l.textContent = ''; l.append(el('b', '', a), b ? ': ' + b : ''); l.hidden = false; clearTimeout(tipT); l.dataset.tip = 1; tipT = setTimeout(() => { delete l.dataset.tip; l.hidden = true; }, ms); }
  function pick(k, jumpTab) { const m = matOf(k); if (!m || !(rules ? k in rules.left : can(m))) { if (m && !rules) lockedNote(m); return; } S.mat = k; erase = false; if (jumpTab && !rules && !inTab(S.tab).includes(m)) { S.tab = tabOf(m) || S.tab; tabs(); mats(); } keep(); about(); if (small.matches) tip(m.name, m.say); for (const b of $('#mats').children) press(b, b.dataset.k === k); turner(); bar(); }
  function setErase(v) { erase = v; about(); for (const b of $('#mats').children) press(b, !v && b.dataset.k === S.mat); turner(); bar(); if (v) GS.say('Eraser'); }
  function turner() {                                   // which way does it blow, which color does it have?
    const t = $('#turner'), m = matOf(S.mat); t.hidden = erase || !m.turn; if (t.hidden) return; t.textContent = ''; t.classList.toggle('many', m.turn === 'color');
    if (m.turn === 'color') Art.LAMPS.forEach((c, k) => { const b = btn('', '', ['Warm white', 'Red', 'Orange', 'Green', 'Light blue', 'Blue', 'Purple', 'Pink'][k], () => { S.col = k; keep(); turner(); }); b.style.background = `rgb(${c})`; press(b, S.col === k); t.append(b); });
    else for (const [k, s, n] of m.turn === 'side' ? [[3, '←', 'To the left'], [1, '→', 'To the right']] : [[3, '←', 'To the left'], [0, '↑', 'Up'], [2, '↓', 'Down'], [1, '→', 'To the right']]) { const b = btn('', s, n, () => { S.dir = k; keep(); turner(); }); press(b, S.dir === k || (m.turn === 'side' && k === 1 && S.dir !== 3)); t.append(b); }
  }
  const svg = d => { const n = el('span'); n.innerHTML = `<svg viewBox="0 0 24 24">${d}</svg>`; return n.firstChild; };
  const TOOL = [['pen', '✏', 'Draw'], ['line', '<path d="M5 19 19 5"/>', 'Line'], ['box', '<path d="M5 6h14v12H5z"/>', 'Box'], ['block', '<path class="f" d="M5 6h14v12H5z"/>', 'Full box'], ['ring', '<circle cx="12" cy="12" r="7.5"/>', 'Circle'], ['disc', '<circle class="f" cx="12" cy="12" r="7.5"/>', 'Full circle'], ['fill', '🪣', 'Fill'], ['pick', '🎯', 'Pick a material from the world']];
  function brush() {
    const n = $('#brush'); n.textContent = ''; const r = el('div', 'r'), i = el('input'), out = el('output', '', S.size), at = () => SIZES.indexOf(S.size), set = k => { S.size = SIZES[clamp(k, 0, SIZES.length - 1)]; i.value = at(); out.textContent = S.size; keep(); };
    i.type = 'range'; i.min = 0; i.max = SIZES.length - 1; i.value = at(); i.setAttribute('aria-label', 'Brush size'); i.oninput = () => set(+i.value); r.append(btn('icon-btn', '➖', 'Smaller brush', () => set(at() - 1)), i, btn('icon-btn', '➕', 'Bigger brush', () => set(at() + 1)), out); api.size = d => set(at() + d);
    const t = el('div', 'r'); for (const [k, s, title] of TOOL) { const b = btn('tool', s[0] === '<' ? '' : s, title, () => { S.tool = k; keep(); brush(); }); if (s[0] === '<') b.append(svg(s)); press(b, S.tool === k); t.append(b); }
    const c = el('div', 'r'); for (const [k, a, title] of [['over', 'Paint over', 'Paint over other things'], ['mirror', 'Mirror', 'Draw on both sides at once'], ['square', 'Square', 'Square brush']]) { const b = btn('tog', a, title, () => { S[k] = !S[k]; keep(); press(b, S[k]); }); press(b, S[k]); c.append(b); } n.append(r, t, c);
  }
  const keys = {};
  const VIEWS = [['', 'Normal'], ['heat', 'Heat'], ['air', 'Air and pressure'], ['power', 'Electricity']];
  const setView = v => { view = v; o.redraw.fill(2); bar(); tip(v === 'heat' ? 'Heat' : v === 'air' ? 'Air' : v === 'power' ? 'Electricity' : 'Normal view', v === 'heat' ? 'blue is cold, yellow is hot' : v === 'air' ? 'red is high pressure, green is wind' : v === 'power' ? 'white sparks run through the wires' : ''); };
  const setSpeed = v => { S.speed = v; keep(); bar(); }, pause = v => { paused = v === undefined ? !paused : v; bar(); GS.say(paused ? 'Paused' : 'Running'); }, step = () => { if (!paused) pause(true); input(); E.step(); after(); anim++; };
  const wipe = () => { remember(); E.clear(); o.counting = dirty = true; party = null; GS.sfx('clear'); idea(); };
  const redoGlyph = () => { const n = el('span', 'flip', '↶'); return n; };
  function makeBar() {
    const b = $('#bar'); b.textContent = '';
    for (const q of [['play', '⏸', 'Pause', () => pause()], ['step', '⏭', 'One step', step, 'big'], ['speed', '1×', 'Speed', () => setSpeed(SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]), 'big'], 0, ['undo', '↶', 'Undo', () => jump(past, future)], ['redo', '', 'Redo', () => jump(future, past), 'big'], 0, ['erase', '🧽', 'Eraser', () => setErase(!erase)], ['brush', '✏', 'Brush and shapes', () => { const n = $('#brush').classList.toggle('open'); press(keys.brush, n); }, 'only-small'], ['clear', '🗑', 'Empty the world', () => wipe(), 'big'], 0,
      ['view', '👁', 'See heat, air or electricity', () => setView(VIEWS[(VIEWS.findIndex(v => v[0] === view) + 1) % 4][0])], ['grav', '↓', 'Gravity', b2 => popup(b2, gravityBox())], ['zoom', '🔎', 'Zoom', () => zoom(eye.z > 3.9 ? 1 : eye.z * 2), 'big'], 0, ['photo', '📷', 'Take a picture', () => api.photo && api.photo(), 'big'], ['more', '☰', 'More', () => api.more && api.more()]]) {
      if (!q) { b.append(el('span', 'gap big')); continue; } const [id, s, title, fn, cls = ''] = q; keys[id] = btn('icon-btn ' + cls, s, title, fn); if (id === 'redo') keys[id].append(redoGlyph()); b.append(keys[id]);
    } bar();
  }
  function bar() {
    if (!keys.play) return; keys.play.textContent = paused ? '▶' : '⏸'; keys.play.setAttribute('aria-label', paused ? 'Play' : 'Pause'); keys.play.title = paused ? 'Play' : 'Pause'; press(keys.play, paused); keys.play.classList.toggle('gold', !!(paused && api.level && api.level.d.hold)); keys.speed.textContent = SPEEDNAMES[SPEEDS.indexOf(S.speed)]; press(keys.speed, S.speed !== 1); keys.undo.disabled = !past.length; keys.redo.disabled = !future.length; press(keys.erase, erase); press(keys.view, !!view); press(keys.zoom, eye.z > 1.01); keys.clear.disabled = keys.grav.disabled = !!api.level;
    const a = Math.round(Math.atan2(o ? o.gy : 1, o ? o.gx : 0) / .7854); keys.grav.textContent = tilt ? '📱' : o && !o.gx && !o.gy ? '✕' : ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][a + 8 & 7]; press(keys.grav, o && (tilt || o.gx !== 0 || o.gy !== 1));
  }
  /* ---- gravity in any direction, or by tilting the phone ---- */
  let tilt = false; const setG = (x, y) => { E.setGravity(x, y); dirty = true; bar(); };
  const onTilt = e => { if (e.gamma == null) return; const r = Math.PI / 180, a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * r, x = Math.sin(e.gamma * r) * Math.cos(e.beta * r), y = Math.sin(e.beta * r); let u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); const n = Math.hypot(u, v); if (n > .25) { u /= n; v /= n; } E.setGravity(Math.abs(u) < .12 ? 0 : u, Math.abs(v) < .12 ? 0 : v); };
  async function setTilt(v) {
    if (v && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') v = false; } catch { v = false; } if (!v) GS.toast('Your phone did not allow it.'); }
    removeEventListener('deviceorientation', onTilt); tilt = v; if (v) { addEventListener('deviceorientation', onTilt); GS.toast('Now tilt your phone. Lay it flat to float.'); } else setG(0, 1); bar();
  }
  function gravityBox() {
    const n = el('div'), r = el('div', 'rose'); for (const [s, x, y, t] of [['↖', -.7, -.7, 'Up left'], ['↑', 0, -1, 'Up'], ['↗', .7, -.7, 'Up right'], ['←', -1, 0, 'Left'], ['✕', 0, 0, 'No gravity'], ['→', 1, 0, 'Right'], ['↙', -.7, .7, 'Down left'], ['↓', 0, 1, 'Down'], ['↘', .7, .7, 'Down right']]) { const b = btn('icon-btn', s, t, () => { if (tilt) setTilt(false); setG(x, y); shut(); tip('Gravity', t.toLowerCase()); }); press(b, !tilt && o.gx === x && o.gy === y); r.append(b); }
    n.append(r); if (rough && 'DeviceOrientationEvent' in window) { const b = btn('btn', tilt ? 'Stop tilting' : '📱 Tilt the phone', '', () => { shut(); setTilt(!tilt); }); b.style.cssText = 'width:100%;margin-top:11px'; n.append(b); } return n;
  }
  let popFor = null; function shut() { $('#pop').hidden = true; popFor = null; if (small.matches) { $('#brush').classList.remove('open'); keys.brush && press(keys.brush, false); } }
  function popup(at, node) { const p = $('#pop'); if (popFor === at) return shut(); shut(); popFor = at; p.textContent = ''; p.append(node); p.hidden = false; const r = at.getBoundingClientRect(), q = p.getBoundingClientRect(); p.style.left = clamp(r.left + r.width / 2 - q.width / 2, 8, innerWidth - q.width - 8) + 'px'; p.style.top = Math.max(8, r.top - q.height - 10) + 'px'; const f = p.querySelector('[aria-pressed=true]') || p.querySelector('button'); f && f.focus({ preventScroll: true }); }
  addEventListener('pointerdown', e => { if (popFor && !$('#pop').contains(e.target) && !popFor.contains(e.target)) shut(); });

  /* ---- with a keyboard ---- */
  const held = new Set();
  addEventListener('keydown', e => {
    if (e.altKey || (e.target.closest && e.target.closest('input, textarea, select, dialog'))) return; const k = e.key.toLowerCase(); if ($('#overlay').classList.contains('show')) return; if (api.keys && api.keys(k)) { e.preventDefault(); return; } const onKey = e.target.closest && e.target.closest('button, a'); let did = true;
    if (e.ctrlKey || e.metaKey) { if (k === 'z') jump(...e.shiftKey ? [future, past] : [past, future]); else if (k === 'y') jump(future, past); else return; e.preventDefault(); return; }
    if ((k === ' ' && !onKey) || k === 'p') { if (!e.repeat) pause(); } else if (k === '.' || k === 'n') step(); else if (k === 'z') jump(past, future); else if (k === 'y') jump(future, past); else if (k === 'e') setErase(!erase);
    else if (k === '[' || k === ',') api.size(-1); else if (k === ']') api.size(1); else if (k === '+' || k === '=') zoom(eye.z * 1.4); else if (k === '-') zoom(eye.z / 1.4); else if (k === '0') zoom(1); else if (k === 'v') keys.view.click(); else if (k === 'g') keys.grav.click(); else if (k === 'q' && (mouse.on || mouse.keys)) { past.push(null); choose(mouse.x, mouse.y); }
    else if (k === 'r' && matOf(S.mat).turn) { if (matOf(S.mat).turn === 'color') S.col = S.col + 1 & 7; else S.dir = S.dir + 1 & 3; turner(); } else if (/^[1-9]$/.test(k)) { const m = rules ? Object.keys(rules.left)[k - 1] : inTab(S.tab)[k - 1] && inTab(S.tab)[k - 1].key; if (m) pick(m); } else if (k === 'escape') { shut(); setErase(false); }
    else if (document.activeElement === cv && (k.startsWith('arrow') || k === 'enter' || k === 'x')) { if (!mouse.keys && !hand) { if (!mouse.on) { mouse.x = W / 2; mouse.y = H / 2; } mouse.keys = true; } held.add(k); if ((k === 'enter' || k === 'x') && !hand && !e.repeat) { Snd.start(); if (!tapOn(mouse.x, mouse.y)) begin(mouse.x, mouse.y); } } else did = false;
    if (did) e.preventDefault();
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); held.delete(k); if ((k === 'enter' || k === 'x') && hand && mouse.keys) finish(); }); addEventListener('blur', () => held.clear());
  function byKeys() { if (!mouse.keys || !held.size) return; const v = held.has('shift') ? 3 : 1.1, a = (held.has('arrowright') ? v : 0) - (held.has('arrowleft') ? v : 0), b = (held.has('arrowdown') ? v : 0) - (held.has('arrowup') ? v : 0); if (!a && !b) return; mouse.x = clamp(mouse.x + a, 1, W - 1); mouse.y = clamp(mouse.y + b, 1, H - 1); if (hand) { hand.x = mouse.x; hand.y = mouse.y; hand.moved = true; } if (eye.z > 1) { eye.x += (mouse.x / W - eye.x) * .08; eye.y += (mouse.y / H - eye.y) * .08; place(); } }

  /* ---- discoveries ---- */
  const cardsLeft = []; let cardT = 0, more = 0;
  function learn(id) {
    const p = BOOK[id]; if (found.has(p.key)) return; found.add(p.key); store.set('crumbs.found', [...found]); const fresh = unlock(p); $('#found').textContent = found.size; GS.best('crumbs', found.size); GS.result('crumbs-found', found.size);
    if (cardsLeft.length < 3) cardsLeft.push([p, fresh]); else more++; if (fresh && !rules) mats(); if (!cardT) nextCard(); idea();
  }
  const quiet = () => { cardsLeft.length = more = 0; clearTimeout(cardT); cardT = 0; $('#news').classList.remove('show'); };   // a new challenge starts with a clean picture
  function nextCard() {
    const n = $('#news'), c = cardsLeft.shift(); if (!c) { n.classList.remove('show'); cardT = 0; more = 0; return; } const [p, fresh] = c, f = el('div', 'f'), outs = p.out.slice(0, 2); f.append(icon(p.a), '+', icon(p.b)); if (outs.length) f.append('=', ...outs.map(icon));
    n.textContent = ''; n.append(f, el('small', '', (outs.length ? big(outs.map(word).join(' and ')) + '. ' : '') + (p.text || '') + (fresh ? ' You can use it now!' : '') + (more && !cardsLeft.length ? ` (${more} more in your book)` : ''))); n.classList.add('show'); GS.sfx('point'); GS.say(`New in your book: ${word(p.a)} and ${word(p.b)}${outs.length ? ' make ' + outs.map(word).join(' and ') : ''}`); cardT = setTimeout(nextCard, 2700);
  }
  let ideaNow = null; const ideaText = $('#idea').children[0], skip = [];
  function idea() { const n = $('#idea'), i = IDEAS.find(q => !found.has(q[0]) && !skip.includes(q[0])); ideaNow = i; n.hidden = !i || !S.ideas || !!api.level; if (i) ideaText.textContent = S.drawn ? '💡 ' + i[1] : '👆 Draw in the world'; }
  ideaText.onclick = () => { if (!S.drawn) { S.drawn = true; idea(); return; } pick(ideaNow[2], true); };
  $('#idea').children[1].onclick = () => { S.drawn = true; skip.push(ideaNow[0]); if (!IDEAS.some(q => !found.has(q[0]) && !skip.includes(q[0]))) skip.length = 0; idea(); };
  $('#zoomed').onclick = () => { zoom(1); bar(); };

  /* ---- the heart: 60 steps a second (or what the phone can do) ---- */
  let before = 0, owed = 0, tired = 0;
  function after() { anim++; while (E.news.length) learn(E.news.shift()); if (o.flip && E.tick % o.flip === 0) { E.setGravity(0, -o.gy || 1); bar(); } if (api.tick) api.tick(); }
  function frame(now) {
    requestAnimationFrame(frame); if (!o) return; const t0 = performance.now(), dt = Math.min(50, now - before); before = now; frameNo++; byKeys();
    if (!paused && !api.frozen) { owed += dt * .06 * S.speed; let n = 0; while (owed >= .97 && n < 10) { input(); E.step(); after(); owed = Math.max(0, owed - 1); if (++n && performance.now() - t0 > 13) { owed = 0; break; } } } else input();
    if (party && now > party.at && !document.hidden) { party.at = now + (party.n++ < 3 ? 900 : rand(3500, 8000)); const v = 2.1 * Math.sqrt(H / 176); E.toss(W * rand(.32, .8), H * .73, rand(-.5, .5), -v - rand(0, 1), ID.firework, Math.random() * 256 | 0, 30 + rand(0, 14) | 0); }
    draw(); Snd.listen(); if (rules && frameNo % 6 === 0) counts();
    if (mouse.on && frameNo % 8 === 0 && !$('#look').dataset.tip) { const l = $('#look'), x = mouse.x | 0, y = mouse.y | 0, i = y * W + x, t = E.inside(x, y) ? o.type[i] : 0; l.hidden = !t && view !== 'heat'; if (!l.hidden) l.textContent = `${t === ID.melt ? 'Melted ' + MATS[o.aux[i]].name.toLowerCase() : t ? MATS[t].name : 'Air'} · ${Math.round(o.temp[i])} °C`; }
    tired = tired * .98 + (performance.now() - t0) * .02;
    slowN++; if (now - slowT > 2500) { if (!thrifty && frameNo > 240 && now - slowT < 3500 && slowN * 1000 / (now - slowT) < 38) { thrifty = true; fit(); } slowT = now; slowN = 0; }
  }
  function load(make, title, opts = {}) {               // make() has to bring a new world to life
    if (!opts.keep) { past.length = future.length = 0; } make(); name = title || ''; setup(); hand = null; view = ''; dirty = false; party = null; if (tilt) setTilt(false); paused = !!opts.paused; o.counting = !!opts.counting; E.news.length = 0; stage.classList.remove('drawing'); bar(); idea(); owed = 0;
  }
  const small = matchMedia('(max-width: 820px) and (orientation: portrait), (max-width: 620px), (orientation: landscape) and (max-height: 520px)'), home = () => { (small.matches ? stage : $('#side')).append($('#brush')); $('#brush').classList.remove('open'); };
  const api = { E, S, el, btn, icon, word, big, press, keep, found, known, unlock, can, pick, load, picture, remember, pause, step, setSpeed, setView, setG, setTilt, zoom, roomFor, tip, bar, mats, tabs, about, idea, shut, paintSky, fit, turner, SPEEDS, SPEEDNAMES, VIEWS, canvas, clamp, rand, Snd, small, rough, setErase, tapOn, hideTip, wipe, brush, redo: () => jump(future, past), pad: null, begun: null, keys: null,
    over: null, block: null, tick: null, level: null, frozen: false, get o() { return o; }, get name() { return name; }, set name(v) { name = v; }, get dirty() { return dirty; }, set dirty(v) { dirty = v; }, get paused() { return paused; }, get cell() { return [X, Y, K, dpr]; }, get rules() { return rules; }, set rules(v) { rules = v; }, get view() { return view; }, get tired() { return tired; }, get thrifty() { return thrifty; }, get eye() { return eye; }, get cv() { return cv; }, map: (x, y) => [(X + x * K) / dpr, (Y + y * K) / dpr],
    party() { if (!GS.calm()) party = { at: performance.now() + 700, n: 0 }; }, start() { requestAnimationFrame(frame); } };
  home(); small.addEventListener('change', () => { home(); }); makeBar(); tabs(); brush(); mats(); about(); turner(); $('#found').textContent = found.size;
  new ResizeObserver(() => fit()).observe(stage); document.addEventListener('visibilitychange', () => { if (document.hidden) Snd.stop(); else Snd.resume(); });
  api.quiet = quiet; return api;
})();
