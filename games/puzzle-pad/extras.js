'use strict';
// Around the puzzles: the calendar, your numbers, the album of found pictures, and printing
(() => {
  const { D, obj, time, KINDS, show, esc, act, didDay, dayLevel, levelName } = PAGE, { range } = PP, $ = id => document.getElementById(id);
  const FIRST = '2026-12-01';   // ✏️ EDIT: the first day of the calendar
  const ico = k => `<i class="kic" style="--k:${VIEWS[k].color}">${VIEWS[k].art}</i>`;

  // ---- calendar: every day has its own ten puzzles. A missed one can be played later ----
  function calendar(day = PAGE.today()) {
    const [y, m] = day.split('-').map(Number), now = PAGE.today(), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), skip = (first.getDay() + 6) % 7, id = d => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const move = (dir) => { const t = new Date(y, m - 1 + dir, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), a = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-`; return dir < 0 ? a + last : a + '01'; }, prev = move(-1), next = move(1);
    const count = d => Object.keys(obj(D.days[d])).length, row = PAGE.streak();
    show(`<h2>Calendar</h2><p>${row > 1 ? `<b class="gold">🔥 ${row} days in a row.</b> ` : ''}Missing one day never breaks your row.</p>
      <div class="calhead"><button class="icon-btn" data-cal="${prev}" aria-label="Month before"${prev < FIRST ? ' disabled' : ''}>←</button><b>${first.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</b><button class="icon-btn" data-cal="${next}" aria-label="Next month"${next > now ? ' disabled' : ''}>→</button></div>
      <div class="cal"><small>Mo</small><small>Tu</small><small>We</small><small>Th</small><small>Fr</small><small>Sa</small><small>Su</small>${range(skip).map(() => '<span></span>').join('')}${range(n).map(k => { const d = id(k + 1), c = count(d), off = d > now || d < FIRST; return `<button data-cal="${d}" class="${d === day ? 'on' : ''}${c ? ' some' : ''}${c >= KINDS.length ? ' all' : ''}"${off ? ' disabled' : ''} aria-label="${PAGE.nice(d)}, ${c} done">${k + 1}<i style="--p:${c / KINDS.length}"></i></button>`; }).join('')}</div>
      <h3>${day === now ? 'Today' : PAGE.nice(day)} <small>${levelName('sudoku', dayLevel(day, 'sudoku'))}</small></h3>
      <div class="daylist">${KINDS.map(k => { const t = didDay(k, day); return `<button class="btn${t == null ? '' : ' did'}" data-playday="${k}|${day}"${t == null ? '' : ' disabled'}>${ico(k)}<span>${VIEWS[k].name}</span><small>${t == null ? '▶' : '✓ ' + time(t)}</small></button>`; }).join('')}</div>`);
  }

  // ---- your numbers ----
  function numbers() {
    let sum = 0, clean = 0; const rows = KINDS.map(k => { const st = obj(D.stats[k]); let n = 0; const best = VIEWS[k].levels.map((name, i) => { const s = obj(st[i + 1]); n += +s.n || 0; sum += +s.sum || 0; clean += +s.clean || 0; return s.n ? `${name} ${s.best ? time(s.best) : '✓'}` : ''; }).filter(x => x); return `<div class="nrow">${ico(k)}<span><b>${VIEWS[k].name}</b><small>${best.length ? 'Best: ' + best.join(' · ') : 'Not solved yet'}</small></span><b>${n}</b></div>`; }).join('');
    const h = sum / 3600 | 0, album = Object.keys(D.album).length;
    show(`<h2>My numbers</h2><p>Saved in this browser only.</p><div class="nums"><div class="chip"><small>Solved</small><b>${PAGE.total()}</b></div><div class="chip"><small>No help, no slip</small><b>${clean}</b></div><div class="chip"><small>Thinking time</small><b>${h ? h + ' h' : (sum / 60 | 0) + ' min'}</b></div></div><button class="btn" data-a="album">🖼 My pictures <small>${album} found</small></button>${rows}`);
  }

  // ---- the album ----
  function draw(P) { const c = document.createElement('canvas'), x = c.getContext('2d'), s = Math.max(4, Math.floor(80 / P.w)); c.width = P.w * s; c.height = P.h * s; x.fillStyle = '#cfe0f5'; x.fillRect(0, 0, c.width, c.height); P.art.forEach((r, y) => [...r].forEach((k, i) => { if (k !== '.') { x.fillStyle = VIEWS.COLORS[k]; x.fillRect(i * s, y * s, s, s); } })); return c; }
  function album() {
    show('<h2>My pictures</h2><p>Every hidden picture you find ends up here.</p><div class="album"></div><p>And after these there are endless little creatures.</p>'); const box = document.querySelector('.album');
    const add = (P, name) => { const f = document.createElement('figure'), t = document.createElement('figcaption'); if (P) f.append(draw(P)); else { const q = document.createElement('i'); q.textContent = '?'; f.append(q); } t.textContent = name; f.append(t); box.append(f); };
    const all = [5, 10, 15, 20].flatMap(n => PP.PICTURES[n].map(p => [n, p, D.album[n + ':' + p[0]]])); all.sort((a, b) => !!b[2] - !!a[2]).forEach(([n, p, got]) => add(got && PP.picture(p.slice(1)), got ? p[0] : `${n} × ${n}`));
    const more = Object.keys(D.album).filter(k => /^[1-4]~\d{10}$/.test(k)).slice(-30); (function next() { const k = more.pop(); if (!k || !box.isConnected) return; const [l, s] = k.split('~').map(Number); if (s < 4294967296) { const P = PP.make('picture', l, s); add(P, P.name.split(',')[0]); } setTimeout(next, 20); })();
  }

  // ---- on paper ----
  function sheetOf(P, solved) {
    const V = VIEWS[P.k], S = PP.fresh(P), g = V.size(P), L = g.left || 0, T = g.top || 0, G = { P, S, sel: -1, k: P.k, undo: [], paper: true }; if (solved) S.v = P.sol.slice(); const n = V.count ? V.count(P) : g.X.length * g.Y.length;
    let s = `<svg viewBox="${-L - 5} ${-T - 5} ${g.W + L + 10} ${g.H + T + 12}">` + (V.under ? V.under(P, g) : ''); for (let i = 0; i < n; i++) { const [x, y] = g.at ? g.at(i) : [g.X[i % g.X.length], g.Y[i / g.X.length | 0]]; s += `<g transform="translate(${x} ${y})">${V.cell(i, G)}</g>`; }
    s += V.over ? V.over(G, g) : ''; if (V.clue) range(P.w + P.h).forEach(i => { const row = i < P.h; s += `<g transform="translate(${row ? 0 : g.X[i - P.h] + 20} ${row ? g.Y[i] + 20 : 0})">${V.clue(i, G, g)}</g>`; }); return s + '</svg>';
  }
  function paper(list, title, rule, answers) {
    B.plain = true; $('paper').innerHTML = `<h1>${esc(title)}</h1><p>${esc(rule)}</p><div class="${list.length > 1 ? 'four' : 'one'}">${list.map((P, i) => `<div>${list.length > 1 ? `<b>${i + 1}</b>` : ''}${sheetOf(P)}</div>`).join('')}</div>` + (answers ? `<div class="answers"><h2>Answers</h2><div class="six">${list.map((P, i) => `<div><b>${i + 1}</b>${sheetOf(P, true)}</div>`).join('')}</div></div>` : ''); B.plain = false;
    PAGE.close(); setTimeout(() => print(), 60);
  }
  act.album = album;
  act.print = () => { const { P, k, l } = PAGE.G; paper([P], `${VIEWS[k].name} · ${levelName(k, l)}`, VIEWS[k].lesson.replace('1, 2, 3 and 4', '1 to ' + P.n).replace('block of 4', 'block of ' + P.n), false); };
  act.print4 = () => { const k = PAGE.kind; show(`<h2>Print ${esc(VIEWS[k].name.toLowerCase())}</h2><p>Four new puzzles on one page, the answers on a second one.</p><div class="levels">${VIEWS[k].levels.map((n, i) => `<button class="btn" data-print="${i + 1}">${n} <small>📄 4 puzzles</small></button>`).join('')}</div>`); };
  async function print4(k, l, btn) { btn.disabled = true; btn.querySelector('small').textContent = 'Making them…'; const list = await Promise.all(range(4).map(i => PAGE.make(k, l, k === 'picture' ? (Date.now() + i) % 2e9 : PAGE.newSeed(k, l)))); paper(list, `${VIEWS[k].name} · ${levelName(k, l)}`, VIEWS[k].lesson.replace('1, 2, 3 and 4', '1 to ' + list[0].n).replace('block of 4', 'block of ' + list[0].n), true); }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'b-cal') calendar(); else if (b.id === 'b-stats') numbers(); else if (d.cal) { calendar(d.cal); const on = document.querySelector('.cal .on'); if (on && B.keys) on.focus(); } else if (d.playday) { const [k, day] = d.playday.split('|'); PAGE.startDay(k, day); } else if (d.print) print4(PAGE.kind, +d.print, b);
  });
  PAGE.extras = { calendar, numbers, album, sheetOf, paper };
})();
