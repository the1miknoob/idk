// The big sign made of blocks: "MISHMASH" on the home page, "404" on the page-not-found page.
// The blocks go down under your mouse or finger like keys. "Eat the name" turns the sign into a small snake game, and in December it snows on it.
(function () {
  'use strict';
  // ✏️ EDIT: the letters. Every one is 7 rows from top to bottom, with a / between the rows; a 1 is a block and a dot is empty.
  const LETTERS = {
    A: '.1111./11..11/11..11/111111/11..11/11..11/11..11', B: '11111./11..11/11..11/11111./11..11/11..11/11111.', C: '.1111./11..11/11..../11..../11..../11..11/.1111.',
    D: '11111./11..11/11..11/11..11/11..11/11..11/11111.', E: '11111/11.../11.../1111./11.../11.../11111', F: '11111/11.../11.../1111./11.../11.../11...',
    G: '.1111./11..11/11..../11.111/11..11/11..11/.1111.', H: '11..11/11..11/11..11/111111/11..11/11..11/11..11', I: '11/11/11/11/11/11/11', J: '...11/...11/...11/...11/...11/1..11/.111.',
    K: '11..11/11.11./1111../111.../1111../11.11./11..11', L: '11.../11.../11.../11.../11.../11.../11111', M: '11...11/111.111/1111111/11.1.11/11...11/11...11/11...11',
    N: '11...11/111..11/1111.11/11.1111/11..111/11...11/11...11', O: '.1111./11..11/11..11/11..11/11..11/11..11/.1111.', P: '11111./11..11/11..11/11111./11..../11..../11....',
    Q: '.1111./11..11/11..11/11..11/11.111/11..11/.111.1', R: '11111./11..11/11..11/11111./1111../11.11./11..11', S: '.1111./11..11/11..../.1111./....11/11..11/.1111.',
    T: '111111/..11../..11../..11../..11../..11../..11..', U: '11..11/11..11/11..11/11..11/11..11/11..11/.1111.', V: '11..11/11..11/11..11/11..11/11..11/.1111./..11..',
    W: '11...11/11...11/11...11/11.1.11/1111111/111.111/11...11', X: '11..11/11..11/.1111./..11../.1111./11..11/11..11', Y: '11..11/11..11/11..11/.1111./..11../..11../..11..', Z: '111111/....11/...11./..11../.11.../11..../111111',
    0: '.1111./11..11/11..11/11..11/11..11/11..11/.1111.', 1: '.11./111./.11./.11./.11./.11./1111', 2: '.1111./11..11/....11/...11./..11../.11.../111111', 3: '.1111./11..11/....11/..111./....11/11..11/.1111.',
    4: '11..11/11..11/11..11/111111/....11/....11/....11', 5: '111111/11..../11111./....11/....11/11..11/.1111.', 6: '.1111./11..../11..../11111./11..11/11..11/.1111.', 7: '111111/....11/...11./..11../..11../..11../..11..',
    8: '.1111./11..11/11..11/.1111./11..11/11..11/.1111.', 9: '.1111./11..11/11..11/.11111/....11/....11/.1111.', ' ': '../../../../../../..', '!': '11/11/11/11/11/../11', '?': '.1111./11..11/....11/...11./..11../....../..11..',
  };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.getElementById('site-calm');
  const root = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rand = (a, b) => a + Math.random() * (b - a);
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  // spot: the empty box in the page the letters go in (its height, from the CSS, decides how big the blocks are)
  // hud: where the game writes your score · text: one word · two: the same word on two lines, for phones
  window.Sign = function ({ canvas, spot, hud, text, two, best: bestKey = 'game-best-name', done = 'You ate the whole name' }) {
    const g = canvas.getContext('2d'), hero = canvas.parentNode, back = document.createElement('canvas');
    let W = 0, H = 0, dpr = 1, s = 20, ox = 0, oy = 0, C = {}, cells = [], cols = 0, rows = 7, raf = 0, last = 0, seen = true, mouse = null, game = null, flakes = [], drift = 0;

    // ---------- where everything goes ----------
    function letters(lines) {   // turns words into blocks
      const old = new Map(cells.map(c => [c.id, c])), wide = lines.map(l => [...l].reduce((n, ch) => n + LETTERS[ch].split('/')[0].length + 1, -1));
      shown = lines.length; cols = Math.max(...wide); rows = lines.length * 9 - 2; cells = []; let id = 0;
      lines.forEach((line, row) => { let x = 0; for (const ch of line) { const l = LETTERS[ch].split('/'); l.forEach((r, y) => [...r].forEach((v, k) => { if (v === '1') cells.push({ id, i: x + k, j: row * 9 + y, d: 0, v: 0, y: 0, gone: false, ...(old.get(id) ? { gone: old.get(id).gone } : {}) }), id++; })); x += l[0].length + 1; } });
      const at = new Map(cells.map(c => [c.i + ',' + c.j, c])), open = (i, j) => { const c = at.get(i + ',' + j); return c && !at.has(i + ',' + (j - 1)) ? c : null; };
      for (const c of cells) { c.top = !!open(c.i, c.j); if (c.top) { c.l = open(c.i - 1, c.j); c.r = open(c.i + 1, c.j); } }   // (for the snow: which blocks have nothing on top of them)
    }
    function measure() {
      const a = hero.getBoundingClientRect(), b = spot.getBoundingClientRect();
      if (!game && lines().length !== shown) letters(lines());   // (you turned your phone, or made the window smaller)
      W = Math.round(a.width); H = Math.round(a.height); if (!W || !b.height) return;   // (hidden right now: the app home screen is showing)
      dpr = Math.min(devicePixelRatio || 1, 2);
      s = b.height / (rows + .6); ox = b.left - a.left + (game && two && narrow() ? (b.width - cols * s) / 2 : 0); oy = b.top - a.top + s * .2;
      for (const c of [canvas, back]) if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      paint();
    }
    function paint() {   // the board behind the letters: two shades, like a chessboard
      const css = getComputedStyle(root), v = k => css.getPropertyValue(k).trim(), b = back.getContext('2d');
      C = { board: v('--board'), two: v('--board-2'), block: v('--block'), edge: v('--block-edge'), gold: v('--gold'), goldEdge: v('--gold-edge'), ink: v('--on-gold') };
      b.setTransform(dpr, 0, 0, dpr, 0, 0); b.fillStyle = C.board; b.fillRect(0, 0, W, H); b.fillStyle = C.two;
      const px = n => Math.round(n * dpr) / dpr;   // (on whole pixels, so no thin lines show between the squares)
      for (let j = -Math.ceil(oy / s); j * s + oy < H; j++) for (let i = -Math.ceil(ox / s); i * s + ox < W; i++) if ((i + j) & 1) { const x = px(ox + i * s), y = px(oy + j * s); b.fillRect(x, y, px(ox + (i + 1) * s) - x, px(oy + (j + 1) * s) - y); }
      draw();
    }
    const narrow = () => matchMedia('(max-width: 700px)').matches, lines = () => two && narrow() ? two : [text]; let shown = 0;   // (on a phone the word stands on two lines, so the blocks stay big)

    // ---------- drawing ----------
    function block(i, j, face, edge, down = 0, size = 1) {   // one key: the edge, and the face on top of it. down: 0 is up, 1 is pressed
      const p = s * .07 + s * (1 - size) / 2, x = ox + i * s + p, y = oy + j * s + p, z = s - 2 * p, lip = z * .16, r = s * .2 * size; if (z <= 0) return;
      g.fillStyle = edge; g.beginPath(); g.roundRect(x, y + lip * down * .7, z, z - lip * down * .7, r); g.fill();
      g.fillStyle = face; g.beginPath(); g.roundRect(x, y + lip * down * .85, z, z - lip, r); g.fill();
    }
    const heap = c => s * (.17 + .07 * Math.sin(c.id * 2.4 + 1));
    function snowcap(c) {   // snow on every block with nothing above it; it runs on over the blocks next to it
      const l = c.l && !c.l.gone ? c.l : 0, r = c.r && !c.r.gone ? c.r : 0, h = heap(c), k = s * .28, low = s * .08, drip = s * (.2 + .13 * Math.sin(c.id * 1.7));
      const x0 = ox + c.i * s + (l ? -.4 : s * .03), x1 = ox + (c.i + 1) * s + (r ? .4 : -s * .03), m = (x0 + x1) / 2, y = oy + (c.j + c.y) * s + s * .07 + s * .12 * c.d, yl = l ? y - (h + heap(l)) / 2 : y, yr = r ? y - (h + heap(r)) / 2 : y;
      for (const [color, d] of [[C.edge, s * .06], ['#fff', 0]]) {
        g.fillStyle = color; g.beginPath(); g.moveTo(x0, y + low + d); g.lineTo(x0, yl);
        g.bezierCurveTo(l ? x0 + k : x0, l ? yl : y - h * .8, m - k, y - h, m, y - h); g.bezierCurveTo(m + k, y - h, r ? x1 - k : x1, r ? yr : y - h * .8, x1, yr);
        g.lineTo(x1, y + low + d); g.quadraticCurveTo(m + k, y + low + drip + d, m, y + low + d); g.quadraticCurveTo(m - k, y + low + (s * .4 - drip) * .6 + d, x0, y + low + d); g.fill();
      }
    }
    const snowing = () => root.dataset.xmas === 'snow';
    function draw() {
      if (!back.width || !W) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (game) { g.fillStyle = 'rgba(0, 0, 0, .13)'; g.fillRect(0, oy + game.y0 * s, W, (game.y1 - game.y0 + 1) * s); }
      if (snowing()) { g.fillStyle = '#fff'; for (const f of flakes) { g.globalAlpha = f.a; const z = f.z * s; g.fillRect(Math.round(f.x / z) * z, Math.round(f.y / z) * z, z, z); } g.globalAlpha = 1; }   // (square flakes that move a pixel at a time)
      for (const c of cells) if (!c.gone) { block(c.i, c.j + c.y, C.block, C.edge, c.d); if (c.top && snowing()) snowcap(c); }
      if (game) drawSnake();
    }

    // ---------- the blocks move ----------
    function wave(i, j, force = 1) { for (const c of cells) { const far = Math.hypot(c.i - i, c.j - j); c.hit = far / 26; c.force = force * Math.max(.25, 1 - far / 34); } wake(); }
    function dropIn() {   // the letters fall into place, from left to right
      if (still()) { for (const c of cells) { c.gone = false; c.y = 0; } draw(); return; }
      for (const c of cells) { c.gone = false; c.y = -oy / s - c.j - 2; c.v = 0; c.wait = c.i * .011 + (rows - c.j) * .018; } wake();
    }
    function step(dt) {   // true while anything still moves
      let moving = false;
      for (const c of cells) {
        if (c.wait > 0) { c.wait -= dt; moving = true; continue; }
        if (c.y < 0) { c.v += 95 * dt; c.y += c.v * dt; moving = true; if (c.y >= 0) { c.y = 0; c.v = 0; c.d = 1; } }
        if (c.hit > 0) { c.hit -= dt; moving = true; if (c.hit <= 0) c.d = Math.max(c.d, c.force); }
        const to = mouse && !game ? clamp((mouse.held ? 1.9 : 1.25) - Math.hypot(c.i + .5 - mouse.i, c.j + .5 - mouse.j), 0, 1) : 0;
        if (Math.abs(to - c.d) > .004) { c.d += (to - c.d) * Math.min(1, dt * (to > c.d ? 26 : 9)); moving = true; } else c.d = to;
      }
      if (snowing() && flakes.length) {
        moving = true; drift += dt;
        for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(drift * .6 + f.w) * 9 * dt; if (f.y > H) { f.y = -8; f.x = rand(0, W); } }
      }
      return moving;
    }
    function frame(t) {
      const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; raf = 0;
      const on = step(dt) | (game && !game.paused ? play(dt) : 0); draw();
      if (on && seen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function weather() { flakes = snowing() && !still() ? Array.from({ length: Math.round(clamp(W * H / 9000, 24, 90)) }, () => { const near = Math.random(); return { x: rand(0, W), y: rand(0, H), z: .1 + near * .1, v: 16 + near * 26, a: .3 + near * .5, w: rand(0, 6) }; }) : []; draw(); wake(); }

    // ---------- your mouse or finger ----------
    const at = e => { const r = canvas.getBoundingClientRect(); return { i: (e.clientX - r.left - ox) / s, j: (e.clientY - r.top - oy) / s }; };
    hero.addEventListener('pointermove', e => { if (game || still() || e.pointerType === 'touch') return; mouse = { ...at(e), held: e.buttons > 0 }; wake(); });
    hero.addEventListener('pointerleave', () => { mouse = null; wake(); });
    hero.addEventListener('pointerdown', e => { if (game || still() || e.target.closest('a, button')) return; const p = at(e); if (cells.some(c => Math.abs(c.i + .5 - p.i) < 1 && Math.abs(c.j + .5 - p.j) < 1)) wave(p.i, p.j); });

    // ---------- the game: steer the snake over the letters ----------
    const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
    let ac = null;
    function beep(f, long = .07, vol = .07) {   // (the 🔊 button on the games turns these off too)
      if (store.get('games-muted') === true) return;
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + long); } catch (e) {}
    }
    const secs = n => n < 60 ? n.toFixed(1) + ' s' : `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
    function start() {
      const small = two && narrow(); mouse = null;
      game = { small, body: [], dir: 'right', turns: [], grow: 0, t: 0, move: 0, eaten: 0, paused: false, begun: false };
      hero.classList.add('playing'); hero.classList.toggle('stacked', !!small); letters(small ? two : [text]); for (const c of cells) { c.gone = false; c.y = 0; c.wait = 0; }
      measure();
      const x0 = -Math.floor(ox / s + .001), x1 = Math.ceil((W - ox) / s - .001) - 1; Object.assign(game, { x0, x1, y0: -1, y1: rows });
      const hx = Math.max(x0 + 3, small ? 1 : -3), hy = small ? 7 : 3; if (small) game.y1 = rows; game.body = [0, 1, 2, 3].map(k => [hx - k, small ? hy : hy + 0]);
      while (cells.some(c => game.body.some(b => b[0] === c.i && b[1] === c.j))) game.body.forEach(b => { b[1]++; if (b[1] > game.y1) b[1] = game.y0; });
      spot.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
      say(''); showHud(); wake();
    }
    function stop() {
      if (!game) return; game = null; hero.classList.remove('playing', 'stacked'); hud.innerHTML = ''; letters(lines()); measure(); dropIn();
    }
    function turn(d) {
      if (!game || game.over) return; const from = game.turns.length ? game.turns[game.turns.length - 1] : game.dir, a = DIRS[from], b = DIRS[d];
      if (game.paused) { game.paused = false; } if (game.begun && (a[0] === -b[0] && a[1] === -b[1] || a === b)) { wake(); return; }
      if (!game.begun) { if (d === 'left') return; game.begun = true; } if (game.turns.length < 3) game.turns.push(d); wake();
    }
    function play(dt) {
      if (game.over) return false; if (!game.begun) return true;
      game.t += dt; game.move += dt; const every = Math.max(.078, .12 - game.eaten * .0004);
      while (game.move >= every && !game.over) {
        game.move -= every; if (game.turns.length) game.dir = game.turns.shift();
        const [dx, dy] = DIRS[game.dir], h = game.body[0], wide = game.x1 - game.x0 + 1, tall = game.y1 - game.y0 + 1;
        const n = [game.x0 + (h[0] + dx - game.x0 + wide) % wide, game.y0 + (h[1] + dy - game.y0 + tall) % tall];   // (no walls: you come out on the other side)
        if (game.body.slice(0, -1).some(b => b[0] === n[0] && b[1] === n[1])) { end(false); break; }
        game.body.unshift(n); const c = cells.find(c => !c.gone && c.i === n[0] && c.j === n[1]);
        if (c) { c.gone = true; game.eaten++; if (game.eaten % 4 === 0) game.grow++; beep(300 + game.eaten * 7); for (const o of cells) if (Math.hypot(o.i - c.i, o.j - c.j) < 1.6) o.d = .8; if (game.eaten === cells.length) { end(true); break; } }
        if (game.grow) game.grow--; else game.body.pop();
      }
      showHud(); return true;
    }
    function drawSnake() {
      const b = game.body; if (!b.length) return; b.forEach((p, k) => { if (k) block(p[0], p[1], C.gold, C.goldEdge, 0, 1 - .28 * (k / b.length)); });
      const [x, y] = b[0], [dx, dy] = DIRS[game.dir]; block(x, y, C.gold, C.goldEdge, 0, 1.12);
      g.fillStyle = C.ink; for (const side of [-1, 1]) { const ex = ox + (x + .5 + dx * .16 + dy * side * .2) * s, ey = oy + (y + .44 + dy * .16 + dx * side * .2) * s; g.beginPath(); g.arc(ex, ey, s * .085, 0, 7); g.fill(); }
    }
    let said = '';
    function say(t) { said = t; }
    function showHud() {
      if (!game) return; const best = store.get(bestKey);
      if (!hud.firstChild) hud.innerHTML = '<p class="s-score"></p><p class="s-tip"></p><div class="s-btns"><button type="button" class="btn gold s-again" hidden>Play again</button><button type="button" class="btn s-stop">Stop</button></div>';
      const put = (q, t) => { const el = hud.querySelector(q); if (el.textContent !== t) el.textContent = t; };
      put('.s-score', `${game.eaten} of ${cells.length} blocks · ${secs(game.t)}`);
      put('.s-tip', said || (!game.begun ? (matchMedia('(pointer: coarse)').matches ? 'Swipe to steer. Eat every block!' : 'Steer with the arrow keys. Eat every block!') : game.paused ? 'Paused. Press an arrow to go on.' : Number.isFinite(best) && best ? `Your best: ${secs(best)}` : 'Watch out for your own tail.'));
      hud.querySelector('.s-again').hidden = !game.over;
    }
    function end(won) {
      game.over = true;
      if (won) { const old = store.get(bestKey), t = Math.round(game.t * 10) / 10, first = !Number.isFinite(old) || !old; if (first || t < old) store.set(bestKey, t); say(`${done} in ${secs(t)}!${first ? '' : t < old ? ' A new best!' : ` Your best: ${secs(old)}.`}`); [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => beep(f, .16, .09), k * 90)); if (window.Goals) Goals.check(); }
      else { say(`Ouch, your own tail! You ate ${game.eaten} of ${cells.length}.`); beep(140, .3, .1); }
      showHud(); const again = hud.querySelector('.s-again'); again.focus({ preventScroll: true });
    }
    addEventListener('keydown', e => {
      if (!game || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.sj-back.open, .a-sheet-back')) return;
      if (e.key === 'Escape') { e.preventDefault(); stop(); focusBack(); return; }
      if (KEYS[e.key]) { e.preventDefault(); turn(KEYS[e.key]); }
    });
    let from = null; const focusBack = () => { if (opener) opener.focus({ preventScroll: true }); };
    hero.addEventListener('touchstart', e => { if (game && !e.target.closest('button, a')) from = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    hero.addEventListener('touchmove', e => {
      if (!game || !from) return; e.preventDefault(); const t = e.touches[0], dx = t.clientX - from[0], dy = t.clientY - from[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); from = [t.clientX, t.clientY];
    }, { passive: false });
    hero.addEventListener('touchend', () => { from = null; });
    hud.addEventListener('click', e => { if (e.target.closest('.s-stop')) { stop(); focusBack(); } else if (e.target.closest('.s-again')) { hud.innerHTML = ''; start(); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game && game.begun && !game.over) { game.paused = true; showHud(); } } else wake(); });
    let opener = null;

    // ---------- start ----------
    letters(lines()); measure();
    new ResizeObserver(() => { if (game && game.begun && !game.over && Math.abs(hero.clientWidth - W) > 2) stop(); else { const w = W; measure(); if (w !== W) weather(); } }).observe(hero);
    new IntersectionObserver(l => { seen = l[0].isIntersecting; if (seen) wake(); else if (game && game.begun && !game.over) { game.paused = true; showHud(); } }).observe(hero);
    document.addEventListener('themechange', () => { paint(); weather(); }); addEventListener('site-settings', weather);
    new MutationObserver(weather).observe(root, { attributes: true, attributeFilter: ['data-xmas'] });
    weather();
    return { play(button) { opener = button || null; start(); }, stop, dropIn, wave, get playing() { return !!game; } };
  };
})();
