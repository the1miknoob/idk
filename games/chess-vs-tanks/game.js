// Chess vs Tanks: the page (board, effects, sounds, menus). The rules and the computer player are in rules.js.
(function () {
  'use strict';
  const R = window.CVT, store = GS.store, N = R.N;
  const $ = id => document.getElementById(id);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, calm() ? Math.min(ms, 60) : ms));

  // ---------- drawings ----------
  // Wooden chess pieces (the same drawings as the Chess game)
  const PIECE_SVG = {"p": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><path d=\"M50 14a13 13 0 0 1 8.2 23.1C63 40 64 43 62.5 46H37.5C36 43 37 40 41.8 37.1A13 13 0 0 1 50 14Z\"/><path d=\"M39 49h22c0 9 6 17 11 28H28c5-11 11-19 11-28Z\"/>", "n": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><path d=\"M69 77H31c0-11 5-17 12-23-5-1-10 1-15 4-4 2-8-1-7-5 3-9 10-16 15-22l-1-11 7 5 4-8 4 9c13 3 22 16 21 32-.5 8-2 13-2 19Z\"/><circle cx=\"42\" cy=\"33\" r=\"2.6\" class=\"f\"/><path d=\"M52 30c7 3 11 10 11 19\" class=\"d\"/>", "b": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><circle cx=\"50\" cy=\"11\" r=\"5\"/><path d=\"M50 17c11 9 17 19 15 30-1 4-3 6-5 7H40c-2-1-4-3-5-7-2-11 4-21 15-30Z\"/><path d=\"M55 28 45 42\" class=\"d\"/><path d=\"M40 57h20c0 8 5 13 10 20H30c5-7 10-12 10-20Z\"/>", "r": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><path d=\"M27 16h10v7h7v-7h12v7h7v-7h10v17l-6 6H33l-6-6Z\"/><path d=\"M34 42h32l-3 35H37Z\"/><path d=\"M31 39h38\" class=\"d\"/>", "q": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><circle cx=\"23\" cy=\"27\" r=\"4.5\"/><circle cx=\"38\" cy=\"19\" r=\"4.5\"/><circle cx=\"50\" cy=\"15\" r=\"4.5\"/><circle cx=\"62\" cy=\"19\" r=\"4.5\"/><circle cx=\"77\" cy=\"27\" r=\"4.5\"/><path d=\"M24 31l11 25 3-32 12 29 12-29 3 32 11-25-6 34H30Z\"/><path d=\"M30 65h40l-3 12H33Z\"/><path d=\"M31 71h38\" class=\"d\"/>", "k": "<path d=\"M24 88h52a4 4 0 0 0 4-4v-3a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4Z\"/><path d=\"M46.5 7h7v7h6v6h-6v9h-7v-9h-6v-6h6Z\"/><path d=\"M50 33c4-7 11-10 17-8 9 3 10 14 5 22-3 5-6 9-7 17H35c-1-8-4-12-7-17-5-8-4-19 5-22 6-2 13 1 17 8Z\"/><path d=\"M50 33v31\" class=\"d\"/><path d=\"M33 64h34l-2 13H35Z\"/><path d=\"M34 70h32\" class=\"d\"/>"};
  // Vehicles, side view, facing right (they're flipped to face the chess army on the left)
  const WHEELS = (xs, y, r) => xs.map(x => `<circle class="tw" cx="${x}" cy="${y}" r="${r}"/><circle class="th" cx="${x}" cy="${y}" r="${(r * .28).toFixed(1)}"/>`).join('');
  const TANK_SVG = {
    // pawn: a small light tank
    p: `<rect class="tt" x="13" y="65" width="72" height="20" rx="10"/>${WHEELS([24, 36.5, 49, 61.5, 74], 75, 6.2)}
      <path d="M10 66 L14 55 H70 L87 62 L86 66 Z"/>
      <rect class="ts" x="63" y="45.5" width="27" height="4.2" rx="1.6"/>
      <path d="M32 55 L35 44 Q36 40 40 40 H57 Q62 40 63.5 44 L66 55 Z"/>
      <rect x="41" y="36.3" width="9" height="4.2" rx="1.6"/>`,
    // knight: an infantry fighting vehicle (fast, with a long sloped nose)
    n: `<rect class="tt" x="9" y="69" width="80" height="15" rx="7.5"/>${WHEELS([18, 30, 42, 54, 66, 78], 76.5, 5.2)}
      <path d="M7 70 L9 57 H55 L93 66 L91 70 Z"/>
      <path class="tl" d="M63 60.5 L66.5 69 M72 62.5 L74.5 69 M81 64.5 L82.5 69"/>
      <rect class="ts" x="54" y="50.8" width="30" height="2.8" rx="1.1"/>
      <path d="M35 57 L38.5 48.5 H52.5 L56.5 57 Z"/>
      <rect class="ts" x="40" y="44" width="12" height="3.6" rx="1.6"/>
      <rect class="ts" x="12" y="60" width="7" height="7" rx="1"/>`,
    // bishop: a rocket launcher (its rails point diagonally, like a bishop moves)
    b: `<rect class="tt" x="14" y="68" width="68" height="17" rx="8.5"/>${WHEELS([24, 35.5, 47, 58.5, 70], 76.5, 5.6)}
      <g transform="rotate(-34 40 52)">
        <path class="ts" d="M82 44.5 l6 2.2 -6 2.2 Z M82 49.5 l6 2.2 -6 2.2 Z M82 54.5 l6 2.2 -6 2.2 Z"/>
        <rect x="18" y="43" width="65" height="14" rx="2"/>
        <path class="tl" d="M21 48 H82 M21 52.5 H82"/>
      </g>
      <path class="ts" d="M29 58 L37 45.5 L43 47 L37 58 Z"/>
      <path d="M11 68 L14 57 H70 L85 63 L84 68 Z"/>`,
    // rook: a heavy tank with a tall box turret (a castle on tracks)
    r: `<rect class="tt" x="9" y="67" width="82" height="18" rx="9"/>${WHEELS([19, 31, 43, 55, 67, 79], 76, 5.6)}
      <path d="M7 67 L10 57 H76 L92 63 L91 67 Z"/>
      <rect class="ts" x="70" y="33" width="19" height="8.5" rx="2"/>
      <rect x="85.5" y="31" width="6" height="12.5" rx="1.8"/>
      <path d="M27 57 V26 Q27 23 30 23 H65 Q68 23 69 26 L72 57 Z"/>
      <rect x="33" y="18.5" width="13" height="5" rx="1.6"/>
      <path class="tl" d="M28 51 H71.4"/>
      <circle class="th" cx="31.5" cy="27.5" r="1.1"/><circle class="th" cx="64" cy="27.5" r="1.1"/><circle class="th" cx="31.5" cy="47" r="1.1"/><circle class="th" cx="66" cy="47" r="1.1"/>`,
    // queen: a giant tank with five turrets (the strongest piece)
    q: `<rect class="tt" x="5" y="69" width="90" height="15" rx="7.5"/>${WHEELS([13.5, 24, 34.5, 45, 55.5, 66, 76.5, 87], 76.8, 4.4)}
      <path class="ts" d="M5 61 H95 V70 Q95 72 93 72 H7 Q5 72 5 70 Z"/>
      <path class="tt" d="M14 66.5 h5 v2.4 h-5 Z M30 66.5 h5 v2.4 h-5 Z M46 66.5 h5 v2.4 h-5 Z M62 66.5 h5 v2.4 h-5 Z M78 66.5 h5 v2.4 h-5 Z"/>
      <path d="M4 61 L6 52 H83 L96 57 L96 61 Z"/>
      <rect class="ts" x="2.5" y="47.8" width="10" height="2.4" rx="1"/>
      <path d="M10 52 L11.5 45 H23 L25 52 Z"/>
      <rect class="ts" x="80" y="47.6" width="13.5" height="2.6" rx="1"/>
      <path d="M68 52 L69.5 45 H80 L82 52 Z"/>
      <rect class="ts" x="62" y="41.3" width="33" height="3.8" rx="1.4"/>
      <path d="M34 52 L36 39 Q37 35 41 35 H58 Q62 35 63 39 L65 52 Z"/>
      <path class="tl" d="M35 33 Q49.5 26.5 64 33 M38.5 31 V35 M60.5 31 V35"/>`,
    // king: the command tank, with a long gun and a flag
    k: `<rect class="tt" x="9" y="67" width="80" height="18" rx="9"/>${WHEELS([19, 31, 43, 55, 67, 79], 76, 5.6)}
      <path class="tl" d="M33.5 40 L27 6.5" style="stroke-width:1.6"/>
      <path class="tf" d="M27.6 7.5 L45 12 L29 17 Z"/>
      <path d="M7 67 L10 56 H72 L90 62 L89 67 Z"/>
      <rect class="ts" x="67" y="44.2" width="27" height="3.9" rx="1.4"/>
      <rect x="91" y="42.6" width="6.5" height="7" rx="1.4"/>
      <path d="M28 56 Q29 40 48 38.5 Q64 38 69 48 L71 56 Z"/>
      <rect x="37" y="34.2" width="10" height="5.5" rx="2"/>`,
  };
  // the IS-2 is the long-gun tank without the command flag
  TANK_SVG.is = TANK_SVG.k.replace(/<path class="tl" d="M33\.5 40[^>]*>/, '').replace(/<path class="tf"[^>]*>/, '');
  // ✏️ EDIT: how each vehicle looks (which drawing, its colors, where its number is painted), like the toys in the photo
  const LOOK = {
    kat: { draw: 'b', tb: '#6b7564', ts: '#4d5548', tt: '#22251f', tw: '#7b8473', mark: [48, 62.5, 9] },
    kv: { draw: 'r', tb: '#3f4c2b', ts: '#2c361e', tt: '#191c12', tw: '#58643f' },
    t35: { draw: 'q', tb: '#dcdad0', ts: '#b5b2a6', tt: '#4a4944', tw: '#8c897f', to: '#2e2d29' },
    is: { draw: 'is', tb: '#4e6b34', ts: '#3a5026', tt: '#1d2414', tw: '#64804a' },
    bmp: { draw: 'n', tb: '#51584f', ts: '#3b4139', tt: '#1e211d', tw: '#6a7168', mark: [69, 63.5, 8.5] },
    t34a: { draw: 'p', tb: '#5b635c', ts: '#434a44', tt: '#1f2220', tw: '#737b74', mark: [50.5, 48, 10] },
    t34b: { draw: 'p', tb: '#a28d5f', ts: '#7d6b44', tt: '#2b261c', tw: '#8f7d55', mark: [50.5, 48, 9] },
  };
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dfb2"/><stop offset=".55" stop-color="#ddb377"/><stop offset="1" stop-color="#c0904f"/></linearGradient>
    ${Object.entries(PIECE_SVG).map(([t, d]) => `<symbol id="p-${t}" viewBox="0 0 100 100">${d}</symbol>`).join('')}
    ${Object.entries(TANK_SVG).map(([t, d]) => `<symbol id="t-${t}" viewBox="0 0 100 100">${d}</symbol>`).join('')}
  </defs></svg>`);
  function tankSVG(k) {
    const L = LOOK[k], T = R.TANKS[k];
    const vars = `--tb:${L.tb};--ts:${L.ts};--tt:${L.tt};--tw:${L.tw}${L.to ? ';--to:' + L.to : ''}`;
    const mark = T.mark && L.mark ? `<text class="mk" x="${L.mark[0]}" y="${L.mark[1]}" style="font-size:${L.mark[2]}px">${T.mark}</text>` : '';
    return `<svg class="tk" viewBox="0 0 100 100" style="${vars}"><use href="#t-${L.draw}" transform="matrix(-1 0 0 1 100 0)"/>${mark}</svg>`;
  }
  const pieceSVG = t => `<svg class="pc" viewBox="0 0 100 100"><use href="#p-${t}"/></svg>`;
  const unitName = u => u.s === 'c' ? R.PIECE[u.t] : R.TANKS[u.k].name;

  // ---------- settings and saving ----------
  let S = Object.assign({ side: 'c', level: 'medium', danger: true, seen: false }, store.get('cvt-settings', {}));
  const saveS = () => store.set('cvt-settings', S);
  let st, hist = [], log = [], sel = -1, acts = [], busy = false, lastMove = null, run = 0;
  const human = side => !!tut || S.side === '2p' || S.side === side;
  function save() { if (tut) return; store.set('cvt-game', { side: S.side, level: S.level, st, hist: hist.slice(-80), log: log.slice(0, 30), lastMove }); }

  // ---------- the board ----------
  const squares = $('squares'), clicks = $('clicks'), units = $('units'), fx = $('fx');
  for (let i = 0; i < N * N; i++) {
    const [x, y] = R.xy(i);
    const sq = document.createElement('div');
    if ((x + y) % 2) sq.className = 'dk';
    squares.appendChild(sq);
    const b = document.createElement('button');
    b.dataset.i = i;
    clicks.appendChild(b);
  }
  const unitEls = new Map();   // unit id → its element
  function unitHTML(u) {
    if (u.s === 'c') return pieceSVG(u.t);
    const T = R.TANKS[u.k];
    const pips = Array.from({ length: T.hp }, (_, k) => `<i${k >= u.hp ? ' class="gone"' : ''}></i>`).join('');
    return tankSVG(u.k) + `<div class="hp${u.hp <= 1 && T.hp > 1 ? ' low' : ''}">${pips}</div>` + (u.cd ? `<div class="reload" title="Reloading">⟳${u.cd}</div>` : '');
  }
  function drawUnits() {
    const seen = new Set();
    st.cells.forEach((u, i) => {
      if (!u) return;
      seen.add(u.id);
      let el = unitEls.get(u.id);
      if (!el) { el = document.createElement('div'); el.className = 'unit ' + (u.s === 'c' ? 'chess' : 'tank'); units.appendChild(el); unitEls.set(u.id, el); }
      const [x, y] = R.xy(i);
      el.style.setProperty('--x', x); el.style.setProperty('--y', y);
      const key = u.s === 'c' ? u.t : u.k + u.hp + '/' + u.cd;
      if (el.dataset.key !== key) { el.innerHTML = unitHTML(u); el.dataset.key = key; }
      el.dataset.sq = i;
    });
    for (const [id, el] of unitEls) if (!seen.has(id)) { el.remove(); unitEls.delete(id); }
  }
  // the squares a loaded tank can hit right now (empty squares too), for the red danger zones
  function dangerSquares() {
    const out = new Set(), c = st.cells;
    c.forEach((u, i) => {
      if (!u || u.s !== 't' || u.cd) return;
      const g = R.TANKS[u.k].gun, [x, y] = R.xy(i);
      const dirs = { orth: [[1, 0], [-1, 0], [0, 1], [0, -1]], diag: [[1, 1], [1, -1], [-1, 1], [-1, -1]], fwd: [[-1, 0]], arc: [[-1, 0], [-1, -1], [-1, 1]] };
      dirs.all = dirs.orth.concat(dirs.diag);
      for (const [dx, dy] of dirs[g.dirs]) {
        let pierced = 0;
        for (let d = 1; d <= g.range; d++) {
          const tx = x + dx * d, ty = y + dy * d;
          if (tx < 0 || ty < 0 || tx >= N || ty >= N) break;
          const t = c[R.at(tx, ty)];
          if (g.indirect) { if (d >= (g.min || 1)) out.add(R.at(tx, ty)); continue; }
          if (t && t.s === 't') break;
          out.add(R.at(tx, ty));
          if (t && ++pierced >= (g.pierce || 1)) break;
        }
      }
    });
    return out;
  }
  function render() {
    drawUnits();
    const danger = (tut ? TUT[tut.i].danger !== false : S.danger && S.side !== 't') && !st.over ? dangerSquares() : new Set();
    const glow = new Set(tut && TUT[tut.i].glow && (!tut.ok || TUT[tut.i].wait === 'next') ? TUT[tut.i].glow.map(([x, y]) => P(x, y)) : []);
    // chess pieces that can hit a tank right now (shown to the tank commander)
    const threatened = new Set();
    if (human('t') && st.turn === 't' && !st.over) {
      st.cells.forEach((u, i) => { if (u && u.s === 'c') for (const a of R.actionsFrom({ ...st, turn: 'c' }, i)) if (a.kind === 'attack') threatened.add(a.to); });
    }
    [...squares.children].forEach((sq, i) => {
      sq.classList.toggle('danger', danger.has(i));
      sq.classList.toggle('sel', i === sel);
      sq.classList.toggle('from', !!lastMove && lastMove.from === i && i !== sel);
      sq.classList.toggle('to', !!lastMove && lastMove.to === i && i !== sel);
    });
    for (const [, el] of unitEls) el.classList.toggle('threat', threatened.has(+el.dataset.sq));
    [...clicks.children].forEach((b, i) => {
      const here = acts.filter(x => x.to === i || (x.hits && x.hits.includes(i))), a = here.find(x => x.kind === 'fire') || here[0];
      b.className = (!a ? '' : a.kind === 'move' ? 'dot' : a.kind === 'crush' ? 'crush' : 'hit') + (glow.has(i) ? ' glow' : '');
      const u = st.cells[i], [x, y] = R.xy(i);
      b.setAttribute('aria-label', `Row ${y + 1}, column ${x + 1}${u ? ': ' + (u.s === 'c' ? 'chess ' + unitName(u) : unitName(u) + ', ' + u.hp + ' armor') : ''}${a ? ' (' + (a.kind === 'move' ? 'move here' : 'attack') + ')' : ''}`);
    });
    drawArmies();
    drawStatus();
    drawInfo();
    $('undo').disabled = busy || !hist.length || !!tut;
  }
  function drawArmies() {
    const tanks = new Map(st.cells.filter(u => u && u.s === 't').map(u => [u.k, u]));
    $('tank-army').innerHTML = R.TANK_ROWS.map(k => `<span class="${tanks.has(k) ? '' : 'lost'}" title="${R.TANKS[k].name}">${tankSVG(k)}</span>`).join('');
    const have = {}; st.cells.forEach(u => { if (u && u.s === 'c') have[u.t] = (have[u.t] || 0) + 1; });
    const full = { k: 1, q: 1, r: 2, b: 2, n: 2, p: 8 };
    let html = '';
    for (const t of ['k', 'q', 'r', 'b', 'n', 'p']) {
      const n = have[t] || 0;
      for (let k = 0; k < Math.max(n, full[t]); k++) html += `<span class="${k < n ? '' : 'lost'}">${pieceSVG(t)}</span>`;
    }
    $('chess-army').innerHTML = html;
    $('top-name').textContent = tut ? 'Tank army' : S.side === 't' ? 'Your tanks' : S.side === '2p' ? 'Tank army' : 'Computer tanks';
    $('bottom-name').textContent = tut ? 'Chess army' : S.side === 'c' ? 'Your chess army' : S.side === '2p' ? 'Chess army' : 'Computer chess army';
  }
  function drawStatus() {
    const el = $('status'), side = st.turn === 'c' ? 'chess army' : 'tanks';
    let txt, sub = '';
    if (tut) { txt = '🎓 Tutorial'; sub = `Lesson ${tut.i + 1} of ${TUT.length}: ${TUT[tut.i].title}`; }
    else if (st.over) {
      txt = st.over.winner === 'draw' ? '🤝 Ceasefire' : st.over.winner === 'c' ? '♟ The chess army wins' : '🪖 The tanks win';
      sub = st.over.why;
    } else if (busy && !human(st.turn)) { txt = st.turn === 'c' ? 'The chess army is thinking…' : 'The tanks are thinking…'; }
    else if (S.side === '2p') { txt = st.turn === 'c' ? '♟ Chess army\'s turn' : '🪖 Tanks\' turn'; sub = st.turn === 'c' ? 'Move a chess piece, or move onto a tank to hit it.' : 'Pick one tank: drive it, or fire at a target.'; }
    else if (human(st.turn)) { txt = 'Your move'; sub = st.turn === 'c' ? 'Move a chess piece, or move onto a tank to hit it.' : 'Pick one tank: drive it, or fire at a target.'; }
    else txt = 'The ' + side + '…';
    $('status-text').textContent = txt;
    $('status-sub').textContent = sub;
    el.classList.toggle('thinking', busy && !st.over && !human(st.turn));
    $('level-box').style.display = S.side === '2p' ? 'none' : '';
    document.querySelectorAll('[data-set]').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', S[g.dataset.set] === b.dataset.v)));
    $('danger').checked = S.danger;
  }
  function drawInfo() {
    const u = sel >= 0 ? st.cells[sel] : null;
    if (!u) {
      $('info').innerHTML = `<div class="pic">${tankSVG('t35')}</div><div><h3>Pick a ${st.turn === 'c' ? 'chess piece' : 'tank'}</h3><p>${st.turn === 'c'
        ? 'Tap one of your pieces to see where it can go. Red circles are tanks you can hit.'
        : 'Tap a tank to see where it can drive and what it can shoot.'}</p></div>`;
      return;
    }
    if (u.s === 'c') {
      $('info').innerHTML = `<div class="pic">${pieceSVG(u.t)}</div><div><h3>${R.PIECE[u.t]}</h3><p>Moves like a chess ${R.PIECE[u.t].toLowerCase()}${u.t === 'p' ? ' (to the right)' : ''}. Hits a tank for ${R.HIT[u.t]}.</p>
        <div class="stats"><span>💥 ${R.HIT[u.t]} damage</span></div></div>`;
      return;
    }
    const T = R.TANKS[u.k];
    $('info').innerHTML = `<div class="pic">${tankSVG(u.k)}</div><div><h3>${T.name} <span class="muted" style="font-weight:400;font-size:13px">${T.what}</span></h3><p>${T.about}</p>
      <div class="stats"><span>🛡️ ${u.hp}/${T.hp} armor</span><span>🛞 drives ${T.move}</span>${T.crush ? '<span>⛓ runs over pawns</span>' : ''}${u.cd ? `<span>⟳ reloading: ${u.cd} turn${u.cd > 1 ? 's' : ''}</span>` : '<span>✅ loaded</span>'}</div></div>`;
  }
  function addLog(text, side) {
    log.unshift({ text, side });
    log = log.slice(0, 30);
    $('log').innerHTML = log.map(l => `<li class="${l.side}">${l.text}</li>`).join('') || '<li>The battle is about to begin.</li>';
  }

  // ---------- effects ----------
  function center(i) { const [x, y] = R.xy(i), s = $('board').clientWidth / N; return { x: (x + .5) * s, y: (y + .5) * s, s }; }
  function fxEl(cls, x, y, w, h) {
    const el = document.createElement('div');
    el.className = cls; el.style.width = w + 'px'; el.style.height = (h || w) + 'px';
    el.style.transform = `translate(${x - w / 2}px, ${y - (h || w) / 2}px)`;
    fx.appendChild(el);
    return el;
  }
  const gone = (el, a) => { a.onfinish = () => el.remove(); return a; };
  function flash(x, y, size) {
    const f = fxEl('flash', x, y, size);
    gone(f, f.animate([{ transform: f.style.transform + ' scale(.3)', opacity: 1 }, { transform: f.style.transform + ' scale(1.3)', opacity: 0 }], { duration: 240, easing: 'ease-out' }));
  }
  function explode(i, big, wood) {
    const { x, y, s } = center(i);
    const bm = fxEl('boom', x, y, s * (big ? 1.7 : 1.2));
    gone(bm, bm.animate([{ transform: bm.style.transform + ' scale(.2)', opacity: 1 }, { transform: bm.style.transform + ' scale(1)', opacity: .9, offset: .45 }, { transform: bm.style.transform + ' scale(1.15)', opacity: 0 }], { duration: big ? 650 : 480, easing: 'ease-out' }));
    if (calm()) return;
    for (let k = 0; k < (big ? 14 : 9); k++) {
      const ang = Math.random() * Math.PI * 2, d = s * (.45 + Math.random() * (big ? .9 : .55));
      const sp = fxEl(wood && k % 2 ? 'splinter' : 'spark', x, y, wood && k % 2 ? 7 : 6, wood && k % 2 ? 4 : 6);
      const t0 = sp.style.transform;
      gone(sp, sp.animate([{ transform: t0, opacity: 1 }, { transform: `translate(${x - 3 + Math.cos(ang) * d}px, ${y - 3 + Math.sin(ang) * d + s * .2}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 420 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' }));
    }
    for (let k = 0; k < (big ? 6 : 3); k++) {
      const ox = (Math.random() - .5) * s * .6, w = s * (.55 + Math.random() * .4);
      const sm = fxEl('smoke', x + ox, y, w), t0 = sm.style.transform;
      gone(sm, sm.animate([{ transform: t0 + ' scale(.4)', opacity: 0 }, { transform: t0 + ' scale(1)', opacity: .9, offset: .25 }, { transform: `translate(${x + ox - w / 2 + (Math.random() - .5) * s * .4}px, ${y - w / 2 - s * (big ? 1.1 : .7)}px) scale(1.7)`, opacity: 0 }], { duration: 1100 + k * 160, delay: 100 + k * 70, easing: 'ease-out', fill: 'backwards' }));
    }
    if (big || !wood) { const b = $('board'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
  }
  function floatText(i, text) {
    const { x, y, s } = center(i);
    const el = fxEl('dmg', x, y - s * .2, 40, 22);
    el.textContent = text;
    el.style.textAlign = 'center';
    const t0 = el.style.transform;
    gone(el, el.animate([{ transform: t0, opacity: 1 }, { transform: t0 + ` translateY(${-s * .6}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }));
  }
  function dust(i) {
    if (calm()) return;
    const { x, y, s } = center(i);
    for (let k = 0; k < 3; k++) {
      const d = fxEl('dust', x + (k - 1) * s * .25, y + s * .28, s * .45), t0 = d.style.transform;
      gone(d, d.animate([{ transform: t0 + ' scale(.5)', opacity: .9 }, { transform: t0 + ' translateY(-6px) scale(1.5)', opacity: 0 }], { duration: 650 + k * 80, easing: 'ease-out' }));
    }
  }
  // a shell from a tank's gun (on the left of the drawing, since they face left) to the squares it hits
  async function shoot(from, hits) {
    const a = center(from), b = center(hits[hits.length - 1]), s = a.s;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const mx = a.x + dx / len * s * .46, my = a.y - s * .03 + dy / len * s * .3;
    sound('cannon');
    flash(mx, my, s * .9);
    const sh = fxEl('shell', 0, 0, s * .7, 4), ang = Math.atan2(b.y - my, b.x - mx);
    const at = (x, y) => `translate(${x}px, ${y - 2}px) rotate(${ang}rad) translateX(${-s * .7}px)`;
    const ms = Math.min(300, 90 + len / s * 40);
    gone(sh, sh.animate([{ transform: at(mx, my) }, { transform: at(b.x, b.y) }], { duration: ms, easing: 'linear' }));
    await wait(ms * (hits.length > 1 ? .55 : 1));
    for (const h of hits) { explode(h, false, true); sound('boom'); if (hits.length > 1) await wait(ms * .45); }
  }
  // a Katyusha salvo: rockets arc over the board onto the target
  async function rockets(from, to) {
    const a = center(from), b = center(to), s = a.s;
    for (let k = 0; k < 4; k++) {
      setTimeout(() => {
        sound('rocket');
        const sx = a.x - s * .1, sy = a.y - s * .25, ex = b.x + (Math.random() - .5) * s * .35, ey = b.y + (Math.random() - .5) * s * .35;
        const peak = Math.min(sy, ey) - s * (1 + Math.random() * .4);
        const r = fxEl('rocket', sx, sy, 10, 4), frames = [];
        for (let f = 0; f <= 12; f++) {
          const t = f / 12, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * ((sx + ex) / 2) + t * t * ex, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * peak + t * t * ey;
          const t2 = Math.min(1, t + .05), x2 = (1 - t2) * (1 - t2) * sx + 2 * (1 - t2) * t2 * ((sx + ex) / 2) + t2 * t2 * ex, y2 = (1 - t2) * (1 - t2) * sy + 2 * (1 - t2) * t2 * peak + t2 * t2 * ey;
          frames.push({ transform: `translate(${x - 5}px, ${y - 2}px) rotate(${Math.atan2(y2 - y, x2 - x)}rad)` });
          if (!calm() && f % 3 === 1) setTimeout(() => { const p = fxEl('smoke', x, y, s * .3), t0 = p.style.transform; gone(p, p.animate([{ transform: t0 + ' scale(.5)', opacity: .7 }, { transform: t0 + ' scale(1.6)', opacity: 0 }], { duration: 700 })); }, t * 520);
        }
        gone(r, r.animate(frames, { duration: 520, easing: 'ease-in' }));
      }, k * 110);
    }
    await wait(520 + 110 * 3);
    explode(to, true, true); sound('boom');
  }
  // a chess piece charges at a tank and comes back (unless the tank is destroyed)
  async function charge(from, to, kills) {
    const el = [...unitEls.values()].find(e => +e.dataset.sq === from);
    const a = center(from), b = center(to), dx = (b.x - a.x) * .6, dy = (b.y - a.y) * .6;
    sound('whoosh');
    if (el) {
      const base = getComputedStyle(el).transform;
      el.style.zIndex = 3;
      await new Promise(r => { const an = el.animate([{ transform: base }, { transform: `${base} translate(${dx / el.clientWidth * 100}%, ${dy / el.clientHeight * 100}%)` }], { duration: 170, easing: 'ease-in' }); an.onfinish = r; });
      el.style.zIndex = '';
    }
    sound(kills ? 'boom' : 'clank');
    if (kills) explode(to, true, false);
    else { const t = [...unitEls.values()].find(e => +e.dataset.sq === to); if (t) { t.classList.remove('hurt'); void t.offsetWidth; t.classList.add('hurt'); } explodeSmall(to); }
    if (el && !kills) el.animate([{ transform: `${getComputedStyle(el).transform} translate(${dx / el.clientWidth * 100}%, ${dy / el.clientHeight * 100}%)` }, { transform: getComputedStyle(el).transform }], { duration: 200, easing: 'ease-out' });
  }
  function explodeSmall(i) {
    const { x, y, s } = center(i);
    for (let k = 0; k < 7; k++) {
      const ang = Math.random() * Math.PI * 2, d = s * (.3 + Math.random() * .3);
      const sp = fxEl('spark', x, y, 5), t0 = sp.style.transform;
      gone(sp, sp.animate([{ transform: t0, opacity: 1 }, { transform: `translate(${x + Math.cos(ang) * d}px, ${y + Math.sin(ang) * d}px)`, opacity: 0 }], { duration: 380 + Math.random() * 200, easing: 'ease-out' }));
    }
  }

  // ---------- sounds ----------
  let ac = null;
  function sound(kind) {
    if (GS.muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const now = ac.currentTime;
      const tone = (f, t0, dur, vol, type = 'triangle', slide) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, now + t0);
        if (slide) o.frequency.exponentialRampToValueAtTime(slide, now + t0 + dur);
        g.gain.setValueAtTime(0.0001, now + t0); g.gain.exponentialRampToValueAtTime(vol, now + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
        o.connect(g).connect(ac.destination); o.start(now + t0); o.stop(now + t0 + dur + 0.02);
      };
      const noise = (len, cut, vol, fall, type = 'lowpass', sweep) => {
        const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, fall);
        const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf; f.type = type; f.frequency.setValueAtTime(cut, now); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, now + len); g.gain.value = vol;
        src.connect(f).connect(g).connect(ac.destination); src.start();
      };
      if (kind === 'move') { tone(520, 0, 0.06, 0.18); tone(330, 0.03, 0.07, 0.14); }   // a wooden clack
      if (kind === 'tank') { tone(70, 0, 0.35, 0.25, 'sawtooth', 55); noise(0.35, 300, 0.25, 1); }
      if (kind === 'cannon') { noise(0.35, 1800, 0.45, 3.5); tone(90, 0, 0.22, 0.5, 'sine', 45); }
      if (kind === 'boom') { noise(0.9, 900, 0.55, 2.2); tone(55, 0, 0.5, 0.5, 'sine', 30); }
      if (kind === 'rocket') noise(0.45, 600, 0.25, 0.6, 'bandpass', 2400);
      if (kind === 'clank') { tone(880, 0, 0.12, 0.18, 'square', 620); tone(1320, 0.01, 0.1, 0.1, 'square'); }
      if (kind === 'whoosh') noise(0.18, 900, 0.18, 1.2, 'bandpass', 2600);
      if (kind === 'crunch') { noise(0.3, 1400, 0.45, 2); tone(140, 0, 0.18, 0.3, 'square', 60); }
      if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, k * 0.09, 0.18, 0.16, 'sine'));
      if (kind === 'lose') [392, 330, 262, 196].forEach((f, k) => tone(f, k * 0.13, 0.2, 0.18));
    } catch (e) {}
  }

  // ---------- playing ----------
  function describe(a, u, ev) {
    const you = side => S.side === side ? 'your ' : S.side === '2p' ? 'the ' : 'the ';
    const victims = ev.destroyed.map(d => d.unit);
    if (a.side === 'c') {
      if (a.kind !== 'attack') return null;
      const T = R.TANKS[(victims[0] || ev.damaged[0].unit).k];
      if (victims.length) return `💥 ${R.PIECE[u.t]} destroyed ${you('t')}${T.name}!`;
      return `🔨 ${R.PIECE[u.t]} hit ${you('t')}${T.name} for ${R.HIT[u.t]} (${ev.damaged[0].unit.hp} armor left)`;
    }
    const T = R.TANKS[u.k];
    if (a.kind === 'crush') return `⛓ ${T.name} ran over ${you('c')}pawn`;
    if (a.kind === 'fire') return `${u.k === 'kat' ? '🚀' : '💥'} ${T.name} ${u.k === 'kat' ? 'rockets hit' : 'shot'} ${victims.map(v => you('c') + R.PIECE[v.t].toLowerCase()).join(' and ')}${victims.length > 1 ? ' with one shell!' : ''}`;
    return null;
  }
  async function perform(a) {
    const before = st, u = before.cells[a.from], my = ++run;
    busy = true; sel = -1; acts = []; closeChoice();
    hist.push({ st: before, log: log.slice(), lastMove });
    const { st: next, ev } = R.apply(before, a);
    render();
    // the animation first, then the new position
    if (a.side === 'c') {
      if (a.kind === 'attack') {
        await charge(a.from, a.to, ev.destroyed.length > 0);
        if (!ev.destroyed.length) floatText(a.to, '−' + R.HIT[u.t]); else await wait(160);
      } else sound('move');
    } else if (a.kind === 'fire') {
      if (u.k === 'kat') await rockets(a.from, a.to); else await shoot(a.from, a.hits);
    } else if (a.kind === 'crush') { sound('tank'); dust(a.from); }
    else { sound('tank'); dust(a.from); }
    if (my !== run) return;
    st = next; lastMove = { from: a.from, to: a.to };
    if (a.kind === 'crush') { setTimeout(() => { explode(a.to, false, true); sound('crunch'); }, 260); }
    const text = describe(a, u, ev);
    if (text) addLog(text, a.side);
    if (ev.promoted) { addLog('👑 A pawn reached the far side and became a queen!', 'c'); GS.toast('👑 Your pawn became a queen!'); }
    render();
    save();
    await wait(a.side === 't' || a.kind === 'attack' ? 380 : 260);
    if (my !== run) return;
    busy = false;
    if (tut) return tutDone();
    if (st.over) return gameOver();
    render();
    next_();
  }
  function next_() {
    if (tut || st.over || human(st.turn)) { render(); return; }
    busy = true; render();
    const my = run;
    setTimeout(() => {
      if (my !== run) return;
      const a = R.bestAction(st, S.level);
      if (!a) { busy = false; render(); return; }
      perform(a);
    }, 420);
  }
  function gameOver() {
    render();
    const o = st.over, won = S.side !== '2p' && o.winner === S.side, lost = S.side !== '2p' && o.winner !== 'draw' && o.winner !== S.side;
    const left = st.cells.filter(u => u && u.s === 'c').length, tanks = st.cells.filter(u => u && u.s === 't').length;
    const title = o.winner === 'draw' ? '🤝 Ceasefire' : won ? '🎉 Victory!' : lost ? '💥 Defeat' : o.winner === 'c' ? '♟ The chess army wins!' : '🪖 The tanks win!';
    $('card').innerHTML = `<h2>${title}</h2><p>${o.why}</p>
      <div class="end-stats"><div><b>${Math.ceil(st.ply / 2)}</b>turns</div><div><b>${16 - left}</b>chess pieces lost</div><div><b>${7 - tanks}</b>tanks destroyed</div></div>
      <div class="row"><button class="btn primary" id="again">Play again</button>${S.side !== '2p' ? '<button class="btn" id="swap">Switch sides</button>' : ''}<button class="btn" id="look">Look at the board</button></div>`;
    $('overlay').classList.add('show');
    $('again').onclick = () => newGame();
    if ($('swap')) $('swap').onclick = () => { S.side = S.side === 'c' ? 't' : 'c'; saveS(); newGame(); };
    $('look').onclick = () => $('overlay').classList.remove('show');
    if (won) { sound('win'); GS.confetti(120); } else if (lost) sound('lose');
    if (won) { const k = 'cvt-wins-' + S.side + '-' + S.level; store.set(k, store.get(k, 0) + 1); GS.best('chessvstanks', (store.get('game-best-chessvstanks', 0) || 0) + 1); }
    GS.played('chessvstanks');
    store.set('cvt-game', null);
  }
  function newGame() {
    endTutorial();
    run++; busy = false; sel = -1; acts = []; lastMove = null; hist = []; log = [];
    st = R.start();
    $('overlay').classList.remove('show');
    fx.innerHTML = '';
    addLog(S.side === 't' ? '🪖 You command the tanks. Destroy the chess king!' : S.side === 'c' ? '♟ You command the chess army. Destroy every tank!' : '👥 Two players: the chess army moves first.', S.side === 't' ? 't' : 'c');
    render(); save();
    next_();
  }
  function intro() {
    $('card').innerHTML = `<h2>🪖 Chess vs Tanks</h2><p>A wooden chess army against a row of tanks, like the photo. Which side do you command?</p>
      <div class="sides">
        <button data-side="tut" class="${S.tutDone ? '' : 'first'}"><span class="emo">🎓</span><span><b>Learn to play</b><small>A quick tutorial: 16 short lessons, about 3 minutes.</small></span></button>
        <button data-side="c"><span class="emo">♟</span><span><b>The chess army</b><small>16 pieces against 7 tanks. Swarm them!</small></span></button>
        <button data-side="t"><span class="emo">🪖</span><span><b>The tanks</b><small>Drive, aim and fire. Get the king!</small></span></button>
        <button data-side="2p"><span class="emo">👥</span><span><b>Two players</b><small>Take turns on this device.</small></span></button>
      </div>`;
    $('overlay').classList.add('show');
    $('card').querySelectorAll('[data-side]').forEach(b => b.onclick = () => { if (b.dataset.side === 'tut') { startTutorial(); return; } S.side = b.dataset.side; S.seen = true; saveS(); newGame(); });
  }


  // ---------- the tutorial ----------
  // Short lessons, each on its own small battlefield. Some wait for you to do something (the glowing squares show
  // what), some show a tank in action. x is the column (0 = left), y the row (0 = top).
  const P = (x, y) => R.at(x, y);
  // ✏️ EDIT: the lessons
  const TUT = [
    { title: 'Welcome to the battlefield', setup: 'start', wait: 'next',
      text: 'Your wooden chess army is on the left. Seven tanks wait on the right, aiming at you. Destroy every tank to win. The tanks win if they destroy your king.' },
    { title: 'Move like in chess', setup: 'start', wait: 'act', glow: [[1, 6], [3, 6]], allow: a => a.from === P(1, 6) && a.to === P(3, 6),
      text: 'Your pieces move like chess pieces, and pawns march to the right, toward the tanks. Tap the glowing pawn, then the glowing square.',
      after: 'Nice! Pawns can move two squares on their first move, just like in chess.' },
    { title: 'Red squares are danger', setup: { c: 'start', move: [[1, 3, 3, 3]], turn: 't' }, wait: 'auto', auto: a => a.from === P(7, 3) && a.kind === 'fire',
      text: 'The red squares show where a loaded tank can shoot. This pawn just stepped onto a red square, in front of the IS-2. Watch…',
      after: 'Boom! Never stop on a red square. The ⟳2 on the IS-2 means it must reload for 2 turns before it can shoot again.' },
    { title: 'Get to know the tanks', setup: 'start', wait: 'selectTank', glow: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
      text: 'Every tank is different. Tap any tank: the box next to the board says what it does. Tap a few!',
      after: 'Each tank has its own armor (the green bars), gun, range and reload. Tap any unit during a battle to check.' },
    { title: 'Hit a tank', setup: { c: [[0, 4, 'k'], [4, 5, 'n'], [1, 2, 'p'], [1, 6, 'p']], t: [[6, 6, 't34b'], [7, 1, 'is'], [7, 3, 't35']] },
      wait: 'act', glow: [[4, 5], [6, 6]], allow: a => a.from === P(4, 5) && a.to === P(6, 6),
      text: 'To hit a tank, move onto it. Your knight can reach the T-34. A knight hits for 2, and this T-34 has 2 armor. Tap the knight, then the tank.',
      after: 'Destroyed! When you finish a tank off, your piece takes its square.' },
    { title: 'Big tanks take several hits', setup: { c: [[0, 4, 'k'], [3, 4, 'b'], [4, 1, 'p'], [1, 6, 'p']], t: [[5, 2, 'kv'], [7, 7, 't34b'], [7, 5, 't35']] },
      wait: 'act', glow: [[3, 4], [5, 2]], allow: a => a.from === P(3, 4) && a.to === P(5, 2),
      text: 'The KV-2 has 3 armor. Your bishop hits for 2. Hit it!',
      after: 'It survived with 1 armor left, and your bishop stayed where it was. Hits: pawn 1, knight 2, bishop 2, king 2, rook 3, queen 4.' },
    { title: 'Finish it off', setup: 'keep', turn: 'c', wait: 'act', glow: [[4, 1], [5, 2]], allow: a => a.from === P(4, 1) && a.to === P(5, 2),
      text: 'Now finish the KV-2 with your pawn. Pawns hit diagonally forward, like a pawn capturing in chess.',
      after: 'Destroyed! Teamwork: several pieces hitting the same big tank.' },
    { title: 'Sneak behind them', setup: { c: [[0, 4, 'k'], [7, 6, 'r'], [1, 3, 'p'], [1, 5, 'p'], [0, 1, 'n']], t: [[5, 3, 'is'], [7, 0, 'kat'], [6, 7, 't34a']] },
      wait: 'act', glow: [[7, 6], [7, 3]], allow: a => a.from === P(7, 6) && a.to === P(7, 3),
      text: 'Most tanks only shoot forward, to the left. See how the IS-2\'s red squares are all in front of it? Move your rook behind it, to the glowing square.',
      after: 'Safe! Behind most tanks, nothing can hit you.' },
    { title: 'Hit it from behind', setup: 'keep', turn: 'c', wait: 'act', glow: [[7, 3], [5, 3]], allow: a => a.from === P(7, 3) && a.to === P(5, 3),
      text: 'Now attack the IS-2 from behind. Your rook hits for 3.',
      after: 'Destroyed! Going around the tanks is the smartest way to win.' },
    { title: 'Charge while they reload', setup: { c: [[0, 4, 'k'], [2, 1, 'q'], [1, 5, 'p'], [1, 6, 'p']], t: [[5, 4, 't34a', 3, 1], [7, 6, 't35'], [7, 1, 'bmp']] },
      wait: 'act', glow: [[2, 1], [5, 4]], allow: a => a.from === P(2, 1) && a.to === P(5, 4),
      text: 'This T-34-85 just fired, so it\'s reloading (⟳1) and can\'t shoot this turn. That\'s why it has no red squares. Charge it with your queen: she hits for 4!',
      after: 'Destroyed! Watch for the ⟳ badges: a reloading tank can\'t shoot back.' },
    { title: 'Watch out: the Katyusha', setup: { c: [[0, 4, 'k'], [6, 1, 'p'], [4, 3, 'q'], [1, 6, 'p']], t: [[7, 0, 'kat'], [7, 5, 't35']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(7, 0) && a.kind === 'fire',
      text: 'The Katyusha fires rockets diagonally, 2 to 4 squares away, and they fly over everything. Your queen thinks the pawn protects her…',
      after: 'Hiding behind a piece doesn\'t help against rockets. Keep away from its diagonals.' },
    { title: 'Watch out: the KV-2', setup: { c: [[0, 1, 'k'], [4, 4, 'p'], [3, 4, 'n'], [1, 6, 'b']], t: [[6, 4, 'kv'], [7, 7, 't34b']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 4) && a.kind === 'fire',
      text: 'The KV-2\'s huge shell goes through the first piece and hits the one behind it too…',
      after: 'Two pieces with one shell! Don\'t line your pieces up in front of a KV-2.' },
    { title: 'Watch out: tanks run over pawns', setup: { c: [[0, 4, 'k'], [4, 6, 'p'], [0, 0, 'r']], t: [[6, 6, 't34b'], [7, 2, 'kv']], turn: 't' },
      wait: 'auto', auto: a => a.from === P(6, 6) && a.kind === 'crush',
      text: 'Heavy tanks (every tank except the BMP and the Katyusha) can drive right over a pawn…',
      after: 'Squashed! Pawns are safest next to bigger pieces that can hit back.' },
    { title: 'Protect your king', setup: 'start', wait: 'next', glow: [[0, 4]],
      text: 'If a tank destroys your king, you lose. You also lose if he\'s left all alone. Keep him behind your pawns and off the red squares.' },
    { title: 'Commanding the tanks', setup: { c: [[0, 4, 'k'], [4, 4, 'p'], [1, 2, 'p'], [2, 6, 'n']], t: [[6, 4, 't34a'], [7, 1, 'kv'], [7, 6, 't35']], turn: 't' },
      wait: 'act', glow: [[6, 4], [4, 4]], allow: a => a.from === P(6, 4) && a.kind === 'fire',
      text: 'You can command the tanks too. Each turn you pick ONE tank: drive it (dots) or fire at a target (red circles). Tap the T-34-85, then fire at the pawn.',
      after: 'Hit! Now that tank has to reload, so use a different one next turn.' },
    { title: 'You\'re ready!', setup: 'start', wait: 'done',
      text: 'That\'s everything. Swarm the tanks with the chess army, or take command of the tanks and hunt the king. Good luck, commander!' },
  ];
  let tut = null;   // { i, ok, msg } while the tutorial runs
  function makePos(spec) {
    if (spec === 'start' || (spec && spec.c === 'start')) {
      const s = R.start();
      for (const [fx, fy, tx, ty] of (spec.move || [])) { s.cells[P(tx, ty)] = s.cells[P(fx, fy)]; s.cells[P(fx, fy)] = null; }
      if (spec.turn) s.turn = spec.turn;
      return s;
    }
    const s = { cells: new Array(N * N).fill(null), turn: spec.turn || 'c', ply: 0, quiet: 0, over: null };
    let id = 900;
    for (const [x, y, t] of spec.c) s.cells[P(x, y)] = { s: 'c', t, id: id++ };
    for (const [x, y, k, hp, cd] of spec.t) s.cells[P(x, y)] = { s: 't', k, hp: hp || R.TANKS[k].hp, cd: cd || 0, id: id++ };
    return s;
  }
  function startTutorial() {
    run++; busy = false; closeChoice(); fx.innerHTML = '';
    $('overlay').classList.remove('show');
    tut = { i: 0, ok: false, msg: '' };
    log = []; $('log').innerHTML = '';
    showStep(0);
  }
  function showStep(k) {
    run++; busy = false; closeChoice(); fx.innerHTML = '';
    const step = TUT[k];
    tut = { i: k, ok: step.wait === 'next', msg: '' };
    if (step.setup !== 'keep') { st = makePos(step.setup); unitEls.forEach(el => el.remove()); unitEls.clear(); }
    else { st = { ...st, turn: step.turn || st.turn, over: null }; }
    sel = -1; acts = []; lastMove = null; hist = [];
    log = []; $('log').innerHTML = '<li>Each lesson\'s events show up here.</li>';
    render(); drawCoach();
    if (step.wait === 'auto') {
      const my = run;
      setTimeout(() => {
        if (my !== run) return;
        const a = R.actions(st).find(step.auto);
        if (a) perform(a);
      }, 1600);
    }
  }
  // the lesson's action is done (or the demo has played)
  function tutDone(keepSel) {
    const step = TUT[tut.i];
    tut.ok = true; tut.msg = step.after || '';
    if (!keepSel) { sel = -1; acts = []; }
    render(); drawCoach();
    GS.sfx('pop');
  }
  function drawCoach() {
    const box = $('coach');
    box.hidden = !tut;
    document.body.classList.toggle('tutorial', !!tut);
    if (!tut) return;
    const step = TUT[tut.i], n = TUT.length;
    $('coach-step').textContent = `${tut.i + 1} of ${n}`;
    $('coach-fill').style.width = ((tut.i + 1) / n * 100) + '%';
    $('coach-title').textContent = step.title;
    $('coach-text').textContent = step.text;
    const msg = $('coach-msg');
    msg.textContent = tut.msg ? '✅ ' + tut.msg : step.wait === 'act' ? '👉 Tap the glowing squares.' : step.wait === 'auto' ? '👀 Watch the board…' : step.wait === 'selectTank' ? '👉 Tap a tank.' : '';
    msg.classList.toggle('ok', !!tut.msg);
    msg.classList.remove('nudge');
    placeCoach();
    if (step.wait === 'done') {
      $('coach-btns').innerHTML = `<button class="btn" id="coach-back">‹ Back</button><button class="btn primary" data-go="c">♟ Battle as the chess army</button><button class="btn primary" data-go="t">🪖 Battle as the tanks</button>`;
    } else {
      $('coach-btns').innerHTML = `${tut.i ? '<button class="btn" id="coach-back">‹ Back</button>' : ''}<button class="btn primary" id="coach-next"${tut.ok ? '' : ' disabled'}>${tut.ok ? 'Next ›' : step.wait === 'auto' ? 'Watch…' : 'Your turn…'}</button>`;
    }
  }
  // the coach card: beside the board on wide screens (so the whole board fits), right above it on phones
  const wide = matchMedia('(min-width: 881px)');
  function placeCoach() {
    const c = $('coach');
    if (wide.matches) { if (c.parentElement !== $('aside')) $('aside').prepend(c); }
    else if (c.parentElement !== $('stage')) $('stage').prepend(c);
  }
  wide.addEventListener('change', placeCoach);
  function endTutorial() {
    if (!tut) return;
    tut = null;
    drawCoach();
  }
  $('coach').addEventListener('click', e => {
    if (!tut) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'coach-exit') { endTutorial(); resume(); return; }
    if (b.id === 'coach-next' && tut.ok) { if (tut.i + 1 < TUT.length) showStep(tut.i + 1); return; }
    if (b.id === 'coach-back') {
      let k = tut.i - 1;
      while (k > 0 && TUT[k].setup === 'keep') k--;   // a lesson that carries on from the one before it starts with that one
      showStep(Math.max(0, k));
      return;
    }
    if (b.dataset.go) { S.side = b.dataset.go; S.tutDone = true; saveS(); endTutorial(); newGame(); }
  });

  // ---------- input ----------
  clicks.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i;
    if (busy || st.over || !human(st.turn)) return;
    if (tut && tut.ok && TUT[tut.i].wait !== 'selectTank') return;   // (this lesson is done: on to the next one)
    closeChoice();
    const options = acts.filter(a => a.to === i || (a.hits && a.hits.includes(i))).sort((p, q) => (q.kind === 'fire') - (p.kind === 'fire'));
    if (sel >= 0 && options.length > 1) { askChoice(options, i); return; }
    if (sel >= 0 && options.length) { perform(options[0]); return; }
    const u = st.cells[i];
    if (u && u.s === st.turn && i !== sel) { sel = i; acts = R.actionsFrom(st, i); if (tut) acts = acts.filter(TUT[tut.i].allow || (() => false)); GS.sfx('click'); }
    else if (u && u.s !== st.turn) { sel = i; acts = []; }   // look at an enemy unit
    else { sel = -1; acts = []; }
    if (tut && TUT[tut.i].wait === 'selectTank' && u && u.s === 't') { tutDone(true); return; }
    if (tut && TUT[tut.i].wait === 'act' && u && !acts.length && u.s === st.turn) { const m = $('coach-msg'); m.textContent = '👉 Not that one: tap a glowing square.'; m.classList.remove('nudge'); void m.offsetWidth; m.classList.add('nudge'); }
    render();
  });
  // a tank that could either shoot a pawn or drive over it: ask which
  function closeChoice() { const c = document.querySelector('.choice'); if (c) c.remove(); }
  function askChoice(options, i) {
    const { x, y, s } = center(i), box = document.createElement('div');
    box.className = 'choice';
    box.style.left = Math.min(Math.max(x, 90), s * N - 90) + 'px'; box.style.top = Math.max(y - s * .35, 50) + 'px';
    const label = a => a.kind === 'fire' ? '🎯 Fire' : a.kind === 'crush' ? '⛓ Run it over' : '🛞 Drive here';
    box.innerHTML = options.map((a, k) => `<button data-k="${k}">${label(a)}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; closeChoice(); perform(options[+b.dataset.k]); });
    $('board').appendChild(box);
    box.querySelector('button').focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeChoice(); });
  $('new').onclick = () => { if (st && st.ply > 2 && !st.over && !confirm('Start a new battle? This one will be lost.')) return; intro(); };
  $('undo').onclick = () => {
    if (busy || !hist.length) return;
    run++;
    let h;
    do { h = hist.pop(); } while (hist.length && S.side !== '2p' && !human(h.st.turn));
    st = h.st; log = h.log; lastMove = h.lastMove; sel = -1; acts = [];
    $('overlay').classList.remove('show');
    addLog('↶ Took back a move', st.turn);
    render(); save();
    next_();
  };
  document.querySelectorAll('[data-set]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || S[g.dataset.set] === b.dataset.v) return;
    S[g.dataset.set] = b.dataset.v; saveS();
    newGame();
  }));
  $('danger').onchange = () => { S.danger = $('danger').checked; saveS(); render(); };
  addEventListener('resize', () => { fx.innerHTML = ''; });

  // ---------- start: carry on with a saved battle, or pick a side ----------
  function resume() {
    run++; busy = false; sel = -1; acts = []; fx.innerHTML = '';
    const saved = store.get('cvt-game', null);
    if (saved && saved.st && !saved.st.over) {
      S.side = saved.side; S.level = saved.level;
      st = saved.st; hist = saved.hist || []; log = saved.log || []; lastMove = saved.lastMove || null;
      $('log').innerHTML = log.map(l => `<li class="${l.side}">${l.text}</li>`).join('');
      unitEls.forEach(el => el.remove()); unitEls.clear();
      render();
      next_();
    } else {
      st = R.start(); hist = []; log = []; lastMove = null;
      unitEls.forEach(el => el.remove()); unitEls.clear();
      render();
      addLog('The battle is about to begin.', 'c');
      intro();
    }
  }
  $('tutorial').onclick = () => { if (st && st.ply > 2 && !st.over && !tut && !confirm('Start the tutorial? Your battle is saved, and Exit brings you back to it.')) return; startTutorial(); };
  resume();
  window.CVTGame = { get st() { return st; }, get busy() { return busy; }, get tut() { return tut; }, perform, newGame, startTutorial, showStep };   // for the automated tests
})();
