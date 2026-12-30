// Quizberry: the tower with 100 floors. Three hearts, four kinds of jokers, and after every fifth floor you are safe.
'use strict';
(() => {
  const { D, save, one } = QB, cv = QB.$('#tower'), g = cv.getContext('2d');
  // ✏️ EDIT: the jokers: sign, name, what they do
  const JOKERS = { wipe: ['🧽', 'Wipe', 'Wipes away two wrong answers'], swap: ['🔀', 'Swap', 'Gives you another question'], shield: ['🛡', 'Shield', 'A wrong answer costs no heart'], key: ['🔑', 'Key', 'Opens the next floor without an answer'] };
  const T = D.tower, whole = (v, lo, hi, or) => Number.isInteger(v) && v >= lo && v <= hi ? v : or; T.f = whole(T.f, 1, 100, 1); T.base = Math.min(T.f, whole(T.base, 1, 96, 1)); T.hearts = whole(T.hearts, 1, 3, 3); T.top = whole(T.top, 1, 101, T.f); T.wins = whole(T.wins, 0, 999, 0); if (!T.j || typeof T.j !== 'object') T.j = {}; for (const k in JOKERS) T.j[k] = whole(T.j[k], 0, 9, 1);

  QB.start.tower = function (s) {
    s.i = 0; at = T.f; mood = 'idle'; let landing = 0;
    s.next = () => { const p = Quiz.floorPlan(T.f, Math.random); if (D.words && p.topic === 'flags') p.topic = 'world'; return QB.fresh(s, { topic: p.topic, lo: p.lo, hi: p.hi, kinds: p.kinds && p.kinds.filter(k => !(D.words && k === 'map')) }); };
    s.top = () => `<span class="tag big">Floor ${Math.min(100, T.f)}</span><span class="tag" style="flex:1;font-weight:500">${Quiz.zone(T.f).name}</span><span class="hearts" role="img" aria-label="${T.hearts} hearts left">${[0, 1, 2].map(i => `<span class="${i < T.hearts ? '' : 'off'}">❤</span>`).join('')}</span>`;
    s.tools = box => {
      const q = QB.q(), row = document.createElement('div'); row.className = 'jok'; row.innerHTML = Object.entries(JOKERS).map(([k, j]) => `<button data-j="${k}" title="${j[2]} (${j[1][0]})" aria-label="${j[1]}: ${j[2]}. You have ${T.j[k]}." ${!T.j[k] || (k === 'wipe' && q.k !== 'pick' && q.k !== 'type') || (k === 'key' && T.f === 100) || (k === 'shield' && s.shield) ? 'disabled' : ''} class="${k === 'shield' && s.shield ? 'on' : ''}">${j[0]} <b>${T.j[k]}</b><br>${j[1]}</button>`).join(''); box.append(row);
      row.querySelectorAll('button').forEach(b => { b.onclick = () => use(s, b.dataset.j, b); });
    };
    s.onKey = k => { const id = { w: 'wipe', s: 'swap', h: 'shield', k: 'key' }[k], b = id && QB.ans.querySelector(`[data-j=${id}]`); if (b && !b.disabled && !QB.q().done) b.click(); };
    s.after = ok => { s.shielded = false; if (ok) up(); else if (s.shield) { s.shielded = true; } else { T.hearts--; mood = 'sad'; } s.shield = false; save(); kick(); return T.hearts > 0 && !s.won; };
    function up() { mood = 'happy'; if (T.f === 100) { s.won = true; T.wins++; T.top = 101; return; } if (T.f % 5 === 0) { landing = T.f; T.base = T.f + 1; T.hearts = 3; } T.f++; T.top = Math.max(T.top, T.f); GS.best('quizberry-tower', T.top); GS.result('quizberry-floor', T.f); }
    s.up = up; s.between = () => { mood = 'idle'; kick(); if (!landing) return false; const f = landing; landing = 0; gift(f); return true; };
    s.end = () => {
      if (s.won) { T.f = T.base = 1; T.hearts = 3; save(); GS.best('quizberry-tower', 101); GS.sfx('win'); GS.confetti(); GS.shareText = () => 'I climbed all 100 floors of the Quizberry tower'; QB.endCard('You are at the top!', 100, 'floors. You can see everything from here.', [['again', '🏗 Climb again', () => QB.begin('tower')]]); return; }
      const from = T.f; T.f = T.base; T.hearts = 3; save(); GS.sfx('lose'); GS.shareText = () => `I got to floor ${T.top} of the Quizberry tower`; QB.endCard('No hearts left', from, `was your floor. You are safe on floor ${T.base}.`, [['again', `▶ Go on from floor ${T.base}`, () => QB.begin('tower')]]);
    };
    if (T.f === 1 && !D.towerSeen) s.note = 'One right answer is one floor. After every fifth floor you are safe.';
    fit(); kick();
  };
  function use(s, k, b) {
    const q = QB.q(); if (!q || q.done || !T.j[k]) return; T.j[k]--; save(); GS.sfx('pop');
    if (k === 'wipe') { if (q.k === 'pick') { const wrong = [0, 1, 2, 3].filter(i => i !== q.right).sort(() => Math.random() - .5).slice(0, 2); QB.ans.querySelectorAll('.a').forEach((x, i) => { if (wrong.includes(i)) { x.classList.add('gone'); x.disabled = true; } }); } else { const n = Math.ceil(q.right.length / 2); QB.ans.querySelector('input').value = q.right.slice(0, n); } b.disabled = true; }
    else if (k === 'swap') { GS.toast('Here is another one.'); QB.nextQ(); return; }
    else if (k === 'shield') { s.shield = true; b.classList.add('on'); b.disabled = true; }
    else { q.done = true; q.at = performance.now() - 999; s.up(); save(); kick(); GS.toast('The door is open: one floor up!'); s.i++; if (!s.between()) QB.nextQ(); return; }
    b.querySelector('b').textContent = T.j[k];
  }
  function gift(f) {   // a landing: safe from here on, and one more joker
    GS.sfx('level'); const three = Object.keys(JOKERS).sort(() => Math.random() - .5).slice(0, 3), z = Quiz.zone(f + 1);
    QB.pop(`<h2>Floor ${f}: safe!</h2><p>${f % 10 === 0 ? `Next: the ${z.name.toLowerCase()}. ` : ''}Your hearts are full again. Pick one more joker.</p><div style="display:grid;gap:10px">${three.map(k => `<button class="big-key" data-do="${k}"><span class="ic">${JOKERS[k][0]}</span><span><b>${JOKERS[k][1]}</b><small>${JOKERS[k][2]}</small></span></button>`).join('')}</div>`, Object.fromEntries(three.map(k => [k, () => { T.j[k] = Math.min(9, T.j[k] + 1); save(); QB.nextQ(); }])));
    const first = QB.card.querySelector('.big-key'); if (first) first.focus();
  }

  // ---------- the picture of the tower ----------
  let W = 0, H = 0, at = 1, mood = 'idle', raf = 0, hop = 0; const faces = {}; for (const m of ['idle', 'happy', 'sad']) { const i = faces[m] = new Image(); i.onload = () => kick(); i.src = 'data:image/svg+xml,' + encodeURIComponent(QArt.berry(m).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" ').replace(/<ellipse class="lid"[^>]*>/g, '')); }
  function fit() { const R = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!R.width) return; W = R.width; H = R.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); }
  new ResizeObserver(fit).observe(cv);
  function kick() { cancelAnimationFrame(raf); let last = performance.now(); const go = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; const goal = Math.min(100, T.f), d = goal - at; if (GS.calm() || Math.abs(d) > 3) at = goal; else at += Math.sign(d) * Math.min(Math.abs(d), dt * 2.2); hop = Math.abs(d) > .01 ? Math.abs(Math.sin((at % 1) * Math.PI)) : 0; draw(); if (Math.abs(goal - at) > .001) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); }
  const mix = (a, b, t) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; }, SKY = ['#a8dcf5', '#9ad4f5', '#8cc9f2', '#f9d9a8', '#f7b98c', '#c98bb0', '#7d6bb8', '#4a4f9c', '#2c3577', '#151b45'];
  const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  function draw() {
    if (!W || cv.hidden) return; const wide = H < 200, fh = wide ? 44 : 58, tw = wide ? Math.min(190, W * .46) : 128, x = wide ? W * .5 - tw * .42 : 22, base = H * (wide ? .8 : .68), z = Math.min(8.99, Math.max(0, (at - 1) / 11)), i = Math.floor(z);
    g.fillStyle = mix(SKY[i], SKY[i + 1], z - i); g.fillRect(0, 0, W, H); const r = Quiz.rng(4);
    for (let k = 0; k < 26; k++) { const a = r(), b = r(), c = r(); if (at > 58) { g.globalAlpha = Math.min(1, (at - 58) / 25) * (.4 + c * .6); g.fillStyle = '#fff'; g.fillRect(a * W, (b * H * 1.6 + at * 3) % H, 1.6 + c * 1.6, 1.6 + c * 1.6); } else if (k < 5) { g.globalAlpha = .75; const cy = (b * H * 2 + at * 14) % (H + 60) - 30, cx = a * W; box(cx, cy, 46, 14, 7, '#fff'); box(cx + 10, cy - 8, 24, 16, 8, '#fff'); } } g.globalAlpha = 1;
    const y0 = f => base - (f - at) * fh;   // where the ground of a floor is
    if (y0(1) < H + 40) { g.fillStyle = '#5fae45'; g.fillRect(0, y0(1), W, H); g.fillStyle = '#4a9134'; g.fillRect(0, y0(1), W, 5); for (const tx of wide ? [.08, .2, .82, .93] : [.86, .97]) { box(W * tx - 3, y0(1) - 16, 6, 18, 2, '#8a5a34'); box(W * tx - 13, y0(1) - 40, 26, 28, 10, '#3f8f3a'); } }
    for (let f = Math.max(1, Math.floor(at) - 6); f <= Math.min(100, Math.ceil(at) + 8); f++) {
      const y = y0(f); if (y < -10 || y - fh > H + 10) continue; const c = Quiz.zone(f), past = f < Math.round(at) || f === Math.round(at); box(x, y - fh, tw, fh + 1, 0, c.wall); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y - 6, tw, 6); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y - fh, 7, fh - 6);
      const n = 3, ww = 18, gap = (tw - 34 - n * ww) / (n - 1 || 1); for (let k = 0; k < n; k++) box(x + 40 + k * (ww + gap * .62), y - fh + 12, ww, fh - 28, 5, past ? c.glass : 'rgba(0,0,0,.28)');
      g.fillStyle = '#fff'; g.font = '700 14px Rubik, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(f, x + 11, y - fh / 2 - 2);
      if (f % 5 === 0) { box(x - 9, y - fh - 5, tw + 18, 9, 4, '#ffc21a'); box(x - 9, y - fh + 1, tw + 18, 3, 1, '#c08a00'); }
      if (f === 100) { const cx = x + tw / 2, cy = y - fh - 34; g.fillStyle = '#ffc21a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, q = k % 2 ? 11 : 25; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); }
    }
    const s = wide ? 50 : 56, bx = x + tw + (wide ? 8 : 2), by = y0(at) - hop * 16; box(bx - 4, y0(at) - 2, s + 8, 7, 3, '#8a5a34'); const im = faces[mood]; if (im.complete) g.drawImage(im, bx, by - s, s, s);
    if (wide) { g.textAlign = 'left'; g.font = '600 14px Rubik, sans-serif'; const next = Math.ceil(Math.min(100, T.f) / 5) * 5, t = `Safe after ${next}`, w = g.measureText(t).width + 18; box(8, 8, w, 26, 9, 'rgba(20,24,60,.72)'); g.fillStyle = '#fff'; g.fillText(t, 17, 22); }
  }
  window.__tower = { T, draw, kick, fit, JOKERS };
  QB.goHome();
})();
