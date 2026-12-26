// Medals for each of the 27 battles, and a page with your numbers.
(function () {
  'use strict';
  // ✏️ EDIT: a fast win, in turns, for every battle: [as the chess army, as the enemy]. (Measured: the computer needs about this long.)
  const PAR = { tanks: [24, 8], air: [50, 13], kaiju: [12, 9], artillery: [19, 19], engineers: [19, 8], trenches: [16, 8], drones: [40, 8], para: [31, 32], mountain: [25, 30], gas: [28, 17], navy: [50, 28], beach: [35, 21], airdef: [28, 13], guerrilla: [36, 23], spies: [22, 12], swarm: [23, 37], robots: [13, 8], aliens: [25, 26], night: [42, 29], train: [41, 8], zerog: [16, 8], blackhole: [19, 13], time: [31, 23], laser: [21, 17], mechs: [26, 11], fortress: [19, 14], ambush: [12, 8] };
  window.CVT_MEDALS = function (G) {
    const { $, store } = G, R = window.CVT, LV = ['easy', 'medium', 'hard'], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    const make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const button = (text, fn, cls) => { const b = make('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; };
    const all = Object.keys(G.ARMY_TEXT).filter(k => k !== 'own'), best = () => obj(store.get('cvt-medals', {})), NAME = ['', 'Bronze', 'Silver', 'Gold'], ICON = ['', '🥉', '🥈', '🥇'], par = (k, s) => (PAR[k] || [24, 24])[s === 'c' ? 0 : 1] || 24;
    // cvt-medals: { battle: { c: [fewest turns on easy, medium, hard], t: [the same for the other side] } }
    function medal(k) {
      const m = obj(best()[k]); let top = store.get('cvt-modes', []).includes(k) ? 1 : 0;   // (won before there were medals)
      for (const s of ['c', 't']) { const [e, d, h] = Array.isArray(m[s]) ? m[s] : []; if (h || (d && d <= par(k, s))) top = 3; else if (d || (e && e <= par(k, s))) top = Math.max(top, 2); else if (e) top = Math.max(top, 1); }
      return top;
    }
    const count = () => { const n = [0, 0, 0, 0]; all.forEach(k => n[medal(k)]++); return n; };
    // after every battle against the computer: a few numbers, and a medal for the 27 battles
    function over(st, won, lost) {
      if (G.S.side === '2p') return 0;
      const s = obj(store.get('cvt-stats', {})), add = (k, n) => { s[k] = (+s[k] || 0) + n; }, turns = Math.ceil(st.ply / 2), seen = { c: new Set(), t: new Set() };
      for (const v of G.hist.map(h => h.st).concat(st)) for (const u of v.cells) if (u) seen[u.s].add(u.id); const now = new Set(st.cells.filter(Boolean).map(u => u.id)), gone = q => [...seen[q]].filter(i => !now.has(i)).length, me = G.S.side, foe = me === 'c' ? 't' : 'c';
      add('n', 1); add(won ? 'won' : lost ? 'lost' : 'draw', 1); add('turns', turns); add('ko', gone(foe)); add('men', gone(me)); if (won) { add('w' + G.S.level, 1); if (!s.fast || turns < s.fast) s.fast = turns; } if (turns > (s.long || 0)) s.long = turns;
      if (st.army !== 'own' && !G.mode) { s.by = obj(s.by); s.by[st.army] = (s.by[st.army] || 0) + 1; } store.set('cvt-stats', s);
      if (!won || st.army === 'own' || G.mode) return 0;
      const old = medal(st.army), b = best(), m = b[st.army] = obj(b[st.army]), l = LV.indexOf(G.S.level); m[me] = Array.isArray(m[me]) ? m[me] : [0, 0, 0]; if (!m[me][l] || turns < m[me][l]) m[me][l] = turns; store.set('cvt-medals', b);
      const now2 = medal(st.army); if (now2 > old) GS.result('mc-medals', all.filter(medal).length); return now2 > old ? now2 : 0;
    }
    // what the next medal needs
    function wish(k, s) { const m = medal(k); return m >= 3 ? '' : m === 2 ? `For gold: win on Hard, or on Medium in ${par(k, s)} turns or less.` : m === 1 ? `For silver: win on Medium, or on Easy in ${par(k, s)} turns or less.` : 'Win it on any level for a bronze medal.'; }
    // on the end card of one of the 27 battles
    function card(c, st, won, fresh) {
      if (st.army === 'own' || G.S.side === '2p') return; const m = medal(st.army), p = make('p', 'medal-line' + (fresh ? ' fresh' : '')); if (won && m) p.append(make('span', 'medal m' + m, ICON[m]), make('b', '', fresh ? `${NAME[fresh]} medal! ` : '')); p.append(wish(st.army, G.S.side)); if (p.textContent) c.querySelector('.end-stats').after(p);
    }
    // on the battle picker
    function dress(c) {
      const n = count(), h = c.querySelector('h2'), box = make('div', 'medal-sum'), t = make('p'); for (const k of [3, 2, 1]) { const s = make('span', 'medal m' + k, ICON[k]); s.setAttribute('role', 'img'); s.setAttribute('aria-label', NAME[k]); t.append(s, make('b', '', String(n[k]))); }
      box.append(t, button('📊 Your numbers', numbers)); (c.querySelector('.own-invite') || h).after(box);
      c.querySelectorAll('[data-army]').forEach(b => { const m = medal(b.dataset.army), i = b.querySelector('i'); if (i) i.remove(); if (!m) return; const e = make('i', 'medal m' + m, ICON[m]); b.append(e); b.title = wish(b.dataset.army, 'c'); b.setAttribute('aria-label', b.getAttribute('aria-label').replace(', won', `, ${NAME[m].toLowerCase()} medal`)); });
    }
    const D = make('dialog', 'numbers'); D.setAttribute('aria-label', 'Your numbers'); document.body.append(D); D.addEventListener('click', e => { if (e.target === D) D.close(); });
    function numbers() {
      const s = obj(store.get('cvt-stats', {})), n = count(), modes = G.modes(), old = ['c', 't'].flatMap(a => LV.map(l => store.get(`cvt-wins-${a}-${l}`, 0) || 0)).reduce((a, b) => a + b, 0), num = v => (+v || 0).toLocaleString('en'), top = Object.entries(obj(s.by)).sort((a, b) => b[1] - a[1])[0];
      D.textContent = ''; const h = make('div', 'num-top'), q = button('✕', () => D.close(), 'icon-btn'), grid = make('div', 'num-grid'), add = (v, t) => { const d = make('div'); d.append(make('b', '', String(v)), make('span', '', t)); grid.append(d); }; q.setAttribute('aria-label', 'Close'); h.append(make('h2', '', '📊 Your numbers'), q); D.append(h, grid);
      add(num(Math.max(+s.won || 0, old)), 'battles won'); add(s.n ? Math.round((+s.won || 0) / s.n * 100) + '%' : '-', 'of your battles won'); add(num(s.ko), 'enemies knocked out'); add(num(s.men), 'pieces lost'); add(s.fast || '-', 'turns: fastest win'); add(s.long || '-', 'turns: longest battle');
      if (modes.camp) { add(`${modes.camp.wins()} / 30`, 'missions won'); add(`${modes.camp.total()} / 90`, 'campaign stars'); } if (modes.day) { add(modes.day.won(), 'battles of the day won'); add(modes.day.best(), 'days: longest streak'); }
      add(`${n[3]} / ${all.length}`, 'gold medals'); add(n[1] + n[2] + n[3], 'battles with a medal');
      const w = make('div', 'num-bars'), max = Math.max(1, ...LV.map(l => +s['w' + l] || 0)); LV.forEach((l, i) => { const r = make('div'), v = +s['w' + l] || 0, b = make('i'); b.style.width = v / max * 100 + '%'; const t = make('span', 'trk'); t.append(b); r.append(make('span', '', ['Easy', 'Medium', 'Hard'][i]), t, make('b', '', num(v))); w.append(r); }); D.append(make('h3', '', 'Wins by level'), w);
      if (top && G.ARMY_TEXT[top[0]]) D.append(make('p', 'muted', `Your favorite: ${G.ARMY_TEXT[top[0]].title} (${top[1]} ${top[1] === 1 ? 'time' : 'times'}).`)); if (!s.n) D.append(make('p', 'muted', 'Most of these start counting today. Go and win something!')); D.showModal(); q.focus();
    }
    return { over, card, dress, numbers, medal, count, wish, PAR };
  };
})();
