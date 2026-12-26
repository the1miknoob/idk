// Study Buddy's 🏗 Tower duel: every right answer builds your tower, a wrong one knocks the top floor off. The highest tower wins.
// Two friends on one screen (the same question for both, the first right answer gets more), or by link: you build first, and your
// friend gets the same questions and sees your tower grow next to theirs, just as fast as you built it. The link carries it all, nothing is stored anywhere.
(function () {
  'use strict';
  const C = window.StudyCoach, K = window.Study.kit, GS = window.GS, { esc } = K, X = window.StudyModes = window.StudyModes || {};
  const $ = (s, el) => el.querySelector(s), fit = (x, a, b) => Math.max(a, Math.min(b, x));
  // ✏️ EDIT: how many questions, the most seconds for one, and how many floors you get
  const ROUNDS = 10, LIMIT = 20, FIRST = 2, SECOND = 1;
  const PAL = [['#3f7dff', '#2a5ad0', '#6d9cff', '#e4edff'], ['#ff7d47', '#cc5722', '#ff9d72', '#ffe9df']];   // ✏️ EDIT: the towers' colors (wall, edge, lighter floor, windows)
  // alone or by link: the faster, the more floors. A long question gives you more time
  const par = q => 3 + (q.q.split(' ').length + q.o.join(' ').split(' ').length * .5) * .3;
  const gain = (q, secs, ok) => (ok !== 1 ? (ok === 0 ? -1 : 0) : secs <= par(q) ? 3 : secs <= par(q) * 2 ? 2 : 1);
  const total = (qs, run) => run.reduce((n, [t, ok], k) => Math.max(0, n + gain(qs[k], t / 10, ok)), 0);
  const cut = (s, n) => String(s).trim().slice(0, n);

  // ---------- links ----------
  const link = d => location.origin + location.pathname + '#duel=' + GS.pack(d);
  function readLink(code) {   // only what fits: short texts and numbers
    let d; try { d = GS.unpack(code); } catch (e) {} if (!d || !Array.isArray(d.q)) return null;
    const qs = d.q.slice(0, 12).filter(q => Array.isArray(q) && typeof q[0] === 'string' && Array.isArray(q[1]) && q[1].length > 1 && q[1].length < 5 && q[1].every(x => typeof x === 'string') && Number.isInteger(q[2]) && q[2] >= 0 && q[2] < q[1].length).map(q => ({ q: cut(q[0], 300), o: q[1].map(x => cut(x, 80)), a: q[2] }));
    const run = r => (Array.isArray(r) && r.length === qs.length && r.every(x => Array.isArray(x) && isFinite(x[0])) ? r.map(x => [fit(+x[0], 0, LIMIT * 10), x[1] === 1 ? 1 : x[1] === 0 ? 0 : -1]) : null), r = run(d.r);
    return qs.length > 2 && qs.length === d.q.length && r ? { qs, run: r, name: cut(typeof d.n === 'string' ? d.n : '', 14) || 'Your friend', title: cut(typeof d.t === 'string' ? d.t : '', 60) || 'a topic', web: d.w === 1, first: run(d.o), firstName: cut(typeof d.m === 'string' ? d.m : '', 14) || 'You' } : null;
  }

  // ---------- the drawing: a sky, a town, and two towers of blocks ----------
  function scene(cv) {
    const c = cv.getContext('2d'), dark = document.documentElement.dataset.theme === 'dark' || getComputedStyle(document.documentElement).colorScheme.includes('dark') && !getComputedStyle(document.documentElement).colorScheme.includes('light'), calm = GS.calm();
    const T = [0, 1].map(() => ({ floors: [], on: true, hop: 0, sad: 0 })), bits = []; let W = 0, H = 0, D = 1, h = 24, time = 0;
    const size = () => { const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); };
    const box = (x, y, w, hh, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
    const ground = () => Math.max(16, H * .09);
    function floor(x, y, w, hh, p, i) {   // one floor of the house, a different one each time
      const [wall, edge, light, win] = PAL[p], kind = i === 0 ? 9 : (i * 7 + p * 3) % 5, col = i % 3 === 2 ? light : wall, wh = hh * .46, wy = y + hh * .2;
      box(x, y, w, hh - 1, 4, edge); box(x, y, w, hh - 1 - Math.max(2, hh * .13), 4, col); const lit = k => ((i * 5 + k * 3 + p) % 4 ? win : dark ? '#ffd65a' : '#fff');
      if (kind === 9) { box(x + w * .4, y + hh * .22, w * .2, hh * .78, 3, edge); box(x + w * .43, y + hh * .3, w * .14, hh * .7, 2, '#ffc21f'); box(x + w * .12, wy, w * .18, wh, 2, win); box(x + w * .7, wy, w * .18, wh, 2, win); }
      else if (kind === 0) for (let k = 0; k < 3; k++) box(x + w * (.12 + k * .29), wy, w * .18, wh, 2, lit(k));
      else if (kind === 1) for (let k = 0; k < 2; k++) { box(x + w * (.1 + k * .43), wy, w * .37, wh, 2, lit(k)); box(x + w * (.27 + k * .43), wy, w * .03, wh, 0, col); }
      else if (kind === 2) { box(x + w * .2, wy, w * .6, wh, 2, lit(1)); box(x + w * .12, y + hh * .56, w * .76, hh * .13, 2, edge); for (let k = 0; k < 4; k++) box(x + w * (.17 + k * .18), y + hh * .4, w * .11, hh * .18, 3, '#3fae5a'); }
      else if (kind === 3) { c.fillStyle = lit(2); for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + w * (.22 + k * .28), y + hh * .43, Math.min(w * .085, hh * .27), 0, 7); c.fill(); } }
      else { box(x + w * .1, y + hh * .34, w * .8, wh * .8, 2, lit(0)); for (let k = 0; k < 8; k++) box(x + w * (.08 + k * .105), y + hh * .16, w * .105, hh * .22, 1, k % 2 ? '#fff' : edge); }
    }
    function person(x, y, s, p, t) {   // the builder on top: hops when it's right, hides when it's wrong
      const up = calm ? 0 : Math.abs(Math.sin(t.hop * 9)) * Math.min(1, t.hop) * s * .8, yy = y - up; const [wall, edge] = PAL[p];
      box(x - s * .26, yy - s * .5, s * .2, s * .5, 2, '#26304d'); box(x + s * .06, yy - s * .5, s * .2, s * .5, 2, '#26304d'); box(x - s * .36, yy - s * 1.1, s * .72, s * .68, 3, edge); box(x - s * .36, yy - s * 1.1, s * .72, s * .58, 3, wall);
      box(x - s * .3, yy - s * 1.72, s * .6, s * .6, 4, '#f3c39a'); box(x - s * .38, yy - s * 1.86, s * .76, s * .26, 3, '#ffc21f'); if (t.sad > 0) box(x - s * .3, yy - s * 1.55, s * .6, s * .22, 3, wall); else { box(x - s * .16, yy - s * 1.5, s * .09, s * .13, 1, '#26304d'); box(x + s * .08, yy - s * 1.5, s * .09, s * .13, 1, '#26304d'); }
      if (t.hop > 0) { box(x - s * .56, yy - s * 1.6, s * .18, s * .6, 2, wall); box(x + s * .38, yy - s * 1.6, s * .18, s * .6, 2, wall); }
    }
    function draw(dt) {
      if (!W) size(); time += dt; c.setTransform(D, 0, 0, D, 0, 0); const g = ground(), y0 = H - g, most = Math.max(...T.map(t => t.floors.length)), hh = Math.min(34, (H - g - 46) / Math.max(5, most + 1.6)); h += (hh - h) * (calm ? 1 : Math.min(1, dt * 5)); const w = fit(W * .3, 50, Math.min(150, h * 4.4));
      box(0, 0, W, H, 0, dark ? '#101a38' : '#cfe6ff');
      if (dark) for (let k = 0; k < 26; k++) box((k * k * 31.7 + k * 97.3) % W, (k * 53.7 + k * k * 7.1) % (H * .7), 2, 2, 0, k % 3 ? '#6f80b8' : '#ffd65a'); else box(W * .8, H * .1, 30, 30, 9, '#ffd23f');
      for (let k = 0; k < 3; k++) { const x = ((k * W * .42 + (calm ? 0 : time * (5 + k * 2))) % (W + 120)) - 90, y = H * (.12 + k * .13); box(x, y, 74, 17, 8, dark ? '#1d2a52' : '#fff'); box(x + 17, y - 11, 36, 20, 8, dark ? '#1d2a52' : '#fff'); }
      for (let k = 0; k * 34 < W + 34; k++) { const bh = 20 + ((k * 37) % 5) * H * .045; box(k * 34 - 8, y0 - bh, 30, bh + 4, 4, dark ? '#18234a' : '#b4d3f6'); }
      box(0, y0, W, g, 0, dark ? '#1f5135' : '#57b86c'); box(0, y0, W, 5, 0, dark ? '#2f7a4e' : '#7fd492');
      T.forEach((t, p) => {
        if (!t.on) return; const cx = W * (T[1 - p].on ? (p ? .74 : .26) : .5); box(cx - w * .62, y0 - 3, w * 1.24, 7, 3, dark ? '#3a4568' : '#8d99b5');
        let top = y0 - 3; t.floors.forEach((f, i) => { f.age += dt; const a = calm ? 1 : fit(f.age / .32, 0, 1); if (f.age < 0) return; const y = y0 - 3 - (i + 1) * h - (1 - a * a) * H * .6, sq = a === 1 && f.age < .48 && !calm ? Math.sin((f.age - .32) / .16 * Math.PI) * h * .13 : 0; floor(cx - w / 2 + f.dx * w - sq / 2, y + sq, w + sq, h - sq, p, i); if (a === 1) top = y; });
        t.hop = Math.max(0, t.hop - dt); t.sad = Math.max(0, t.sad - dt); person(cx, top, fit(h * .95, 13, 24), p, t);
      });
      for (let k = bits.length - 1; k >= 0; k--) { const b = bits[k]; b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H + 60) { bits.splice(k, 1); continue; } c.save(); c.translate(b.x, b.y); c.rotate(b.t * b.vr); floor(-w / 2, -h / 2, w, h, b.p, b.i); c.restore(); }
    }
    return { T, size, draw, add(p, n) { const t = T[p]; for (let k = 0; k < n; k++) t.floors.push({ age: -k * .16, dx: ((t.floors.length * 37 + p * 11) % 7 - 3) * .012 }); if (n) t.hop = .9; }, drop(p) { const t = T[p]; t.sad = 1.1; t.hop = 0; if (!t.floors.length) return; t.floors.pop(); if (!calm) bits.push({ x: W * (p ? .74 : .26), y: H - ground() - (t.floors.length + .5) * h, vx: p ? 90 : -90, vy: -160, vr: p ? 3 : -3, t: 0, p, i: t.floors.length }); } };
  }

  // ---------- the game ----------
  // g: { mode: 'two' | 'solo' | 'ghost' | 'reply', qs, names, title, ghost: the other one's run, turn: turn the upper half round }
  function play(g, end) {
    if (GS.played && g.mode !== 'reply') GS.played('study-tower');
    const two = g.mode === 'two', show = g.mode === 'reply', el = document.createElement('div'), back = document.activeElement; el.className = `td ${two ? 'two' : 'one'}${g.turn ? ' turn' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Tower duel');
    const panel = p => `<section class="td-p p${p}" style="--c:${PAL[p][0]};--e:${PAL[p][1]}"><div class="td-who"><b>${esc(g.names[p])}</b><span class="td-say" aria-live="polite"></span></div><div class="td-q"></div><div class="td-a"></div></section>`;
    el.innerHTML = `<div class="td-c"><canvas aria-hidden="true"></canvas><div class="td-top"><span class="td-n"></span><span class="td-time"><i></i></span><button class="icon-btn" data-p aria-label="Pause">⏸</button></div><b class="td-s s0"></b><b class="td-s s1"></b><b class="td-big" aria-hidden="true"></b></div>${two ? panel(0) : ''}${show ? '' : panel(1)}<div class="td-over" hidden></div>`;
    document.body.append(el); document.documentElement.style.overflow = 'hidden';
    const S = scene($('canvas', el)), F = S.T, floors = p => F[p].floors.length, run = []; let k = -1, t = 0, phase = 'count', wait = 3, paused = false, dead = false, ans = [null, null], raf = 0, was = 0;
    if (g.mode === 'solo') F[0].on = false;
    const big = $('.td-big', el), bar = $('.td-time i', el), over = $('.td-over', el), P = p => $('.td-p.p' + p, el);
    const score = () => [0, 1].forEach(p => { $('.s' + p, el).textContent = F[p].on ? floors(p) : ''; });
    const change = (p, n) => { if (n > 0) { S.add(p, n); for (let i = 0; i < n; i++) GS.tone(300 + floors(p) * 26 + i * 60, .13, 'triangle', .1, i * .15); } else if (n < 0) { S.drop(p); GS.tone(220, .28, 'square', .05, 0, 70); } score(); };
    const ghost = () => { if (g.ghost && !ans[0]) { const [gt, ok] = g.ghost[k]; ans[0] = { ok }; change(0, gain(g.qs[k], gt / 10, ok)); } };
    function ask() {
      k++; const q = g.qs[k]; if (!q) return finish(); t = 0; phase = show ? 'show' : 'ask'; wait = show ? .75 : 0; ans = [null, null]; $('.td-n', el).textContent = `${k + 1} / ${g.qs.length}`;
      if (show) { [g.first, g.ghost].forEach((r, p) => change(p, gain(q, r[k][0] / 10, r[k][1]))); return; }
      for (const p of two ? [0, 1] : [1]) { const x = P(p), long = q.q.length + q.o.join('').length; $('.td-q', x).textContent = q.q.replace(/_{3,}/g, '____'); $('.td-q', x).className = `td-q${long > 230 ? ' long' : long < 110 ? ' short' : ''}`; $('.td-say', x).textContent = ''; $('.td-a', x).innerHTML = q.o.map((o, i) => `<button data-w="${p}" data-i="${i}"><kbd>${two && !p ? i + 1 : two ? '7890'[i] : i + 1}</kbd><span>${esc(o)}</span></button>`).join(''); }
      if (!two) GS.say(q.q);
    }
    function answer(p, i) {
      const q = g.qs[k]; if (phase !== 'ask' || paused || ans[p] || i >= q.o.length) return; const ok = i === q.a ? 1 : 0, other = ans[1 - p]; ans[p] = { ok, i };
      const n = two ? (ok ? (other && other.ok ? SECOND : FIRST) : -1) : gain(q, t, ok); change(p, n); GS.buzz(ok ? 15 : 60);
      const x = P(p); x.querySelectorAll('button').forEach((b, j) => { b.disabled = true; if (j === i) b.classList.add(ok ? 'right' : 'wrong'); }); $('.td-say', x).textContent = ok ? `Right! +${n}` : two ? 'Oops, one floor off' : `Oops! It's ${q.o[q.a]}`;
      if (!two) { run.push([Math.round(t * 10), ok]); close(ok ? 1 : 2.6); } else if (ans[1 - p]) close(ok && ans[1 - p].ok ? 1 : 2.2);
    }
    function close(secs) {   // everybody has answered, or the time is up
      phase = 'told'; wait = secs; const q = g.qs[k]; el.querySelectorAll(`.td-a [data-i="${q.a}"]`).forEach(b => b.classList.add('right')); el.querySelectorAll('.td-a button').forEach(b => { b.disabled = true; }); if (!two && !show) ghost();
    }
    function step(now) {
      if (dead) return; raf = requestAnimationFrame(step); const dt = Math.min(.05, (now - was) / 1000 || 0); was = now; if (document.hidden) return; if (paused) return;
      if (phase === 'count') { const n = Math.ceil(wait); wait -= dt; big.textContent = wait > 0 ? Math.ceil(wait) : ''; if (n !== Math.ceil(wait) && wait > 0) GS.tone(440, .08, 'square', .04); if (wait <= 0) { GS.tone(700, .16, 'square', .05); ask(); } }
      else if (phase === 'ask') {
        t += dt; bar.style.width = 100 * (1 - t / LIMIT) + '%'; bar.classList.toggle('low', t > LIMIT - 5); if (g.ghost && !ans[0] && t >= g.ghost[k][0] / 10) ghost();
        if (t >= LIMIT) { if (!two) { run.push([LIMIT * 10, -1]); $('.td-say', P(1)).textContent = 'Time\'s up'; } close(2.4); }
      } else if (phase === 'told' || phase === 'show') { wait -= dt; if (wait <= 0) ask(); }
      S.draw(dt);
    }
    function finish() {
      phase = 'end'; $('.td-time', el).style.visibility = 'hidden'; const a = floors(0), b = floors(1), win = !F[0].on || b > a ? 1 : a > b ? 0 : -1, mine = show ? 0 : 1; setTimeout(() => { if (dead) return; if (two || win === mine) { GS.sfx('win'); GS.confetti(); } else GS.sfx(win < 0 ? 'level' : 'lose'); F[Math.max(0, win)].hop = 2; }, 250);
      K.result('study-tower', 1); if (!two && !show) GS.best('study-tower', b);
      const head = g.mode === 'solo' ? `You built ${b} floor${b === 1 ? '' : 's'}!` : win < 0 ? 'A draw!' : `${esc(g.names[win])} win${g.names[win] === 'You' ? '' : 's'}! 🏆`, sub = g.mode === 'solo' ? 'Send your tower to a friend. They get the same questions and try to build a higher one.' : `${esc(g.names[0])} ${a} · ${esc(g.names[1])} ${b}`;
      const send = g.mode === 'solo' || g.mode === 'ghost';
      setTimeout(() => { if (dead) return; card(`<h2>${head}</h2><p class="${g.mode === 'solo' ? '' : 'res'}">${sub}</p>${send ? `<label class="fld">Your name<input data-name maxlength="14" autocomplete="off" value="${esc(K.prefs.name || '')}" placeholder="So they know it's you"></label>` : ''}<div class="row">${send ? `<button class="btn gold" data-a="send">🔗 ${g.mode === 'solo' ? 'Copy the link' : 'Send mine back'}</button>` : ''}<button class="btn${send ? '' : ' primary'}" data-a="again">${show ? 'New duel' : 'Play again'}</button><button class="btn" data-a="out">Stop</button></div>
        <details><summary>See the answers</summary><ul>${g.qs.map(q => `<li>${esc(q.q)} <b>${esc(q.o[q.a])}</b></li>`).join('')}</ul></details>`); GS.say(`${head} ${sub}`); }, show ? 500 : 1100);
    }
    function card(h) { over.innerHTML = `<div class="card">${h}</div>`; over.hidden = false; ($('.gold, .primary', over) || $('button', over)).focus({ preventScroll: true }); }
    const pause = () => { if (paused || phase === 'end') return; paused = true; card(`<h2>Paused</h2><p>${two ? 'The first right answer gets 2 floors, the second 1. A wrong answer costs one.' : 'The faster you answer, the more floors you get.'}</p><div class="row"><button class="btn primary" data-a="on">Go on</button><button class="btn" data-a="out">Stop</button></div>`); };
    const on = () => { paused = false; over.hidden = true; };
    function out(what) { dead = true; cancelAnimationFrame(raf); el.remove(); document.documentElement.style.overflow = ''; removeEventListener('resize', S.size); document.removeEventListener('keydown', keys, true); document.removeEventListener('visibilitychange', away); if (back && back.isConnected) back.focus({ preventScroll: true }); end(what); }
    const away = () => { if (document.hidden) pause(); };
    function keys(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const inp = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (e.key === 'Escape' || !inp && e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopPropagation(); if (phase === 'end') { if (!over.hidden) out('out'); } else if (paused) on(); else pause(); return; }
      if (e.key === 'Tab') { const L = [...(over.hidden ? el : over).querySelectorAll('button:not(:disabled), input, summary')].filter(b => b.offsetParent), i = L.indexOf(document.activeElement); if (L.length) { e.preventDefault(); L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus(); } return; }
      const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code); if (!m || inp || !over.hidden || e.repeat) return; const n = +m[1]; e.preventDefault(); if (n >= 1 && n <= 4) answer(two ? 0 : 1, n - 1); else if (two && (n >= 7 || n === 0)) answer(1, n ? n - 7 : 3);
    }
    el.addEventListener('pointerdown', e => { const b = e.target.closest('[data-w]'); if (b && !b.disabled) { e.preventDefault(); answer(+b.dataset.w, +b.dataset.i); } });   // (pointerdown, so two thumbs at the same time both count)
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.w && !b.disabled) return answer(+b.dataset.w, +b.dataset.i); if ('p' in b.dataset) return pause(); const a = b.dataset.a;
      if (a === 'on') on(); else if (a === 'out' || a === 'again') out(a);
      else if (a === 'send') { const nm = cut($('[data-name]', over).value, 14); K.prefs.name = nm; K.savePrefs(); GS.copyLink(link({ v: 1, t: g.title, w: g.web ? 1 : 0, n: nm, q: g.qs.map(q => [q.q, q.o, q.a]), r: run, ...(g.mode === 'ghost' ? { o: g.ghost, m: g.names[0] } : {}) }), g.mode === 'solo' ? '🔗 Link copied. Send it to a friend!' : '🔗 Link copied. Send it back!'); }
    });
    addEventListener('resize', S.size); document.addEventListener('keydown', keys, true); document.addEventListener('visibilitychange', away); score(); S.size(); raf = requestAnimationFrame(x => { was = x; step(x); });
    X.duel = { g, get k() { return k; }, get phase() { return phase; }, floors, answer, run, scene: S };   // (for tests)
  }

  // ---------- the start, in its tab, or from a link ----------
  function tower(box, o) {
    const L = o.link && readLink(o.link);
    if (o.link) { document.title = 'Tower duel · Study Buddy'; history.replaceState({}, '', location.pathname); }
    if (o.link && !L) { box.innerHTML = '<div class="note"><h3>🏗 Tower duel</h3><p>This link is broken or not complete. Ask your friend to copy it again.</p><div class="row"><button class="btn primary">Go to Study Buddy</button></div></div>'; $('button', box).onclick = () => K.goHome(false); return; }
    const art = '<canvas class="td-art" aria-hidden="true"></canvas>', paint = (a, b) => { const cv = $('.td-art', box), S = scene(cv); S.add(0, a); S.add(1, b); S.T.forEach(t => { t.hop = 0; t.floors.forEach(f => { f.age = 9; }); }); S.size(); for (let i = 0; i < 40; i++) S.draw(.05); };
    if (L) {
      const back = !!L.first, a = back ? total(L.qs, L.first) : 0, n = total(L.qs, L.run);
      box.innerHTML = `<h2 class="sr-only">Tower duel</h2><div class="mode tdset"><div class="note">${art}<h3>🏗 ${esc(L.name)} ${back ? 'played your duel!' : 'wants to duel you!'}</h3><p>${back ? `It was about <b>${esc(L.title)}</b>. See whose tower is higher.` : `${esc(L.name)} answered ${L.qs.length} questions about <b>${esc(L.title)}</b> and built <b>${n} floors</b>. You get the same questions. Answer fast: that gives you more floors. A wrong answer costs one.`}</p><div class="row"><button class="btn gold" data-go>${back ? 'See the towers →' : 'Build my tower →'}</button><button class="btn" data-home>Study Buddy</button></div></div></div>`;
      paint(back ? 4 : Math.max(3, n), back ? 4 : 2); $('[data-home]', box).onclick = () => K.goHome(false); const topic = () => { if (L.web) location.href = `?topic=${encodeURIComponent(L.title)}#${back ? 'tower' : 'learn'}`; else K.goHome(false); };
      const go = () => play({ mode: back ? 'reply' : 'ghost', qs: L.qs, names: back ? [L.firstName, L.name] : [L.name, 'You'], ghost: L.run, first: L.first, title: L.title, web: L.web }, w => { if (w === 'again') { if (back) topic(); else go(); } else tower2(); });
      const tower2 = () => { $('h3', box).textContent = 'Good game!'; $('p', box).textContent = L.web ? `Want to know more about ${L.title}? Study Buddy has notes, cards and tests about it.` : 'You can make a duel like this about any topic.'; const b = $('[data-go]', box); b.textContent = L.web ? `Learn about ${L.title} →` : 'Find a topic →'; b.onclick = topic; };
      $('[data-go]', box).onclick = go; $('[data-go]', box).focus({ preventScroll: true }); return;
    }
    const nm = Array.isArray(K.prefs.duo) ? K.prefs.duo : ['', ''], wide = innerWidth > innerHeight, key = o.items[0] && o.items[0].key, web = !!key && !key.startsWith('own:');
    const deal = short => { const L = C.quick(o.items, short ? ROUNDS * 2 : ROUNDS); return (short ? L.sort((a, b) => a.q.length + a.o.join('').length - b.q.length - b.o.join('').length) : L).slice(0, ROUNDS); }, enough = deal().length >= 4;
    box.innerHTML = `<h2 class="sr-only">${K.part()}</h2><div class="mode tdset"><div class="note">${art}<h3>🏗 Tower duel</h3><p>${enough ? 'A right answer builds your tower, a wrong one knocks the top floor off. Who gets highest?' : 'There are too few cards here for a duel. Add a few more first.'}</p>${enough ? `
      <div class="two-in duo"><label class="fld" style="--c:${PAL[0][0]}">Player 1<input data-p1 maxlength="14" value="${esc(nm[0] || '')}" placeholder="Name or team" autocomplete="off"></label><label class="fld" style="--c:${PAL[1][0]}">Player 2<input data-p2 maxlength="14" value="${esc(nm[1] || '')}" placeholder="Name or team" autocomplete="off"></label></div>
      <label class="toggle"${wide ? ' hidden' : ''}><input type="checkbox" data-turn${wide || K.prefs.sideBySide ? '' : ' checked'}> We sit opposite each other (turns one half round)</label>
      <div class="row"><button class="btn gold" data-two>👥 Two players, one screen</button><button class="btn" data-solo>🔗 Play a friend by link</button></div><p class="muted small keys">On a keyboard: <kbd>1</kbd> to <kbd>4</kbd> for player 1, <kbd>7</kbd> to <kbd>0</kbd> for player 2.</p>` : ''}</div></div>`;
    paint(5, 7); if (!enough) return;
    const again = m => play(m === 'two' ? { mode: 'two', qs: deal(), names: [cut($('[data-p1]', box).value, 14) || 'Player 1', cut($('[data-p2]', box).value, 14) || 'Player 2'], turn: !wide && $('[data-turn]', box).checked, title: o.items[0].name } : { mode: 'solo', qs: deal(true), names: ['', 'You'], title: o.items[0].name, web }, w => { if (w === 'again') again(m); });
    $('[data-two]', box).onclick = () => { K.prefs.duo = [cut($('[data-p1]', box).value, 14), cut($('[data-p2]', box).value, 14)]; K.prefs.sideBySide = !$('[data-turn]', box).checked; K.savePrefs(); again('two'); }; $('[data-solo]', box).onclick = () => again('solo');
  }
  Object.assign(X, { tower, readLink });
})();
