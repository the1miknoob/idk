// The campaign: the map, the talks before a battle, the stars, the shop and the helpers. (The missions themselves are in missions.js.)
(function () {
  'use strict';
  window.CVT_CAMP = function (G) {
    const { $, store } = G, M = window.CVTMissions, A = window.CVT_ART, R = window.CVT, O = window.CVTOwn, HUGE = 90;
    const make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
    const button = (text, fn, cls) => { const b = make('button', 'btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; b.onclick = fn; return b; };
    // ---------- what's saved: s: the stars of every mission (1, 2 and 4 added up), t: fewest turns, f: lost how often, up: bought, skip: skipped ----------
    const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    let P = obj(store.get('cvt-camp', {})); for (const k of ['s', 't', 'f', 'up', 'skip']) P[k] = obj(P[k]);
    const save = () => store.set('cvt-camp', P), bits = v => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1), starsOf = m => bits(P.s[m.id] | 0);
    const total = () => M.LIST.reduce((n, m) => n + starsOf(m), 0), wins = () => M.LIST.filter(m => P.s[m.id] & 1).length;
    const upCount = u => Math.max(0, Math.min(u.cost.length, P.up[u.k] | 0)), spent = () => M.UPS.reduce((n, u) => n + u.cost.slice(0, upCount(u)).reduce((a, b) => a + b, 0), 0), purse = () => total() - spent();
    const bought = () => { const o = {}; for (const u of M.UPS) if (upCount(u)) o[u.k] = upCount(u); return o; };
    const isOpen = m => m.nr === 1 || P.s[m.id] || ((q => P.s[q.id] & 1 || P.skip[q.id])(M.LIST[m.nr - 2]));
    const nextUp = () => M.LIST.find(m => isOpen(m) && !(P.s[m.id] & 1)) || M.LIST.find(m => starsOf(m) < 3) || M.LIST[0];

    let now = null, ups = {}, back = null, armed = false;   // the mission that's being played, with what was bought when it started
    let ch = 0, pick = null;
    // ---------- the window with the map ----------
    const D = make('dialog', 'camp'); D.id = 'camp'; D.setAttribute('aria-label', 'Campaign'); document.body.append(D);
    const top = make('div', 'camp-top'), body = make('div', 'camp-body'), mapBox = make('div', 'camp-map'), canvas = make('canvas'), side = make('div', 'camp-side');
    const prev = button('◀', () => turn(-1), 'icon-btn'), next = button('▶', () => turn(1), 'icon-btn'), title = make('h2'), purseEl = make('b', 'camp-stars'), shopB = button('🛒 Shop', () => shop(), 'camp-shop'), quit = button('✕', () => D.close(), 'icon-btn');
    prev.setAttribute('aria-label', 'The part before'); next.setAttribute('aria-label', 'The next part'); quit.setAttribute('aria-label', 'Close the campaign'); canvas.setAttribute('aria-hidden', 'true');
    top.append(prev, title, next, purseEl, shopB, quit); body.append(mapBox, side); D.append(top, body);
    const turn = d => { ch = Math.max(0, Math.min(4, ch + d)); pick = M.LIST.slice(ch * 6, ch * 6 + 6).find(m => isOpen(m) && starsOf(m) < 3) || M.LIST[ch * 6]; GS.sfx('click'); draw(); };
    // closing it: back to the battle that waits, or to the start card
    D.addEventListener('close', () => { if (D.keep) { D.keep = false; return; } if (!G.waiting()) G.leave(); G.resume(); });
    D.addEventListener('click', e => { if (e.target === D) D.close(); });
    D.addEventListener('keydown', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !shopping) { const list = [...mapBox.querySelectorAll('button')], k = list.indexOf(document.activeElement); if (k >= 0) { e.preventDefault(); const n = list[(k + (e.key === 'ArrowRight' ? 1 : 5)) % 6]; n.focus(); n.click(); } } });
    let shopping = false;
    function open(m) {
      G.stop(); if (!m) m = now && !(P.s[now.id] & 1) ? now : nextUp();
      ch = m.ch; pick = m; shopping = false; if (!D.open) D.showModal(); draw(); const b = side.querySelector('.camp-go .gold') || quit; b.focus({ preventScroll: true });
    }
    const hide = () => { D.keep = true; D.close(); };
    function draw() {
      shopping = false; D.classList.remove('shopping'); title.textContent = `${ch + 1}. ${M.CHAPTERS[ch].n}`; prev.disabled = ch === 0; next.disabled = ch === 4;
      purseEl.textContent = `⭐ ${total()}`; purseEl.append(make('span', 'of', ` / ${HUGE}`)); purseEl.setAttribute('aria-label', `${total()} of ${HUGE} stars`);
      const free = purse(), can = M.UPS.some(u => upCount(u) < u.cost.length && u.cost[upCount(u)] <= free);
      shopB.textContent = '🛒'; shopB.append(make('span', 'txt', ' Shop')); shopB.classList.toggle('primary', can); if (free) shopB.append(make('span', 'camp-n', '⭐ ' + free)); shopB.hidden = !total();
      mapBox.textContent = ''; mapBox.append(canvas); body.textContent = ''; body.append(mapBox, side);
      const list = M.LIST.slice(ch * 6, ch * 6 + 6), spots = A.spots(ch), done = list.findIndex(m => !(P.s[m.id] & 1));
      const here = nextUp();
      list.forEach((m, k) => {
        const b = make('button', 'node' + (m.boss ? ' boss' : '') + (P.s[m.id] & 1 ? ' won' : isOpen(m) ? '' : ' shut') + (m === pick ? ' on' : '') + (m === here ? ' here' : '')), n = starsOf(m); b.type = 'button';
        b.style.left = spots[k][0] * 100 + '%'; b.style.top = spots[k][1] * 100 + '%';
        b.append(make('b', '', isOpen(m) ? (m.boss ? '💀' : m.nr) : '🔒')); const s = make('span', 'mini'); s.textContent = '★★★'.slice(0, n); if (P.s[m.id] & 1) b.append(s);
        b.setAttribute('aria-label', `Mission ${m.nr}: ${isOpen(m) ? m.n + (P.s[m.id] & 1 ? `, won with ${n} ${n === 1 ? 'star' : 'stars'}` : '') : 'locked'}`); if (m === pick) b.setAttribute('aria-current', 'true');
        b.onclick = () => { if (!isOpen(m)) { GS.sfx('error'); GS.toast(`Win mission ${m.nr - 1} first.`); return; } GS.sfx('click'); pick = m; draw(); mapBox.children[k + 1].focus({ preventScroll: true }); };
        mapBox.append(b);
      });
      A.map(canvas, ch, done < 0 ? 6 : done); card();
    }
    new ResizeObserver(() => { if (D.open && !shopping && canvas.clientWidth) A.map(canvas, ch, M.LIST.slice(ch * 6, ch * 6 + 6).filter(m => P.s[m.id] & 1).length); }).observe(mapBox);
    const bubble = ([who, text]) => { const d = make('div', 'say' + (who === 'clank' || who === 'fizz' || who === 'bub' ? ' them' : '')), t = make('p'); d.innerHTML = A.face(who); t.append(make('b', '', A.WHO[who][0]), text); d.append(t); return d; };
    const goalOf = m => m.army ? G.ARMY_TEXT[m.army].goal || 'Knock out every enemy.' : M.goal(m);
    const unitName = k => R.TANKS[k].name.replace(/ \d$/, '');
    const aimList = (m, got) => { const ul = make('ul', 'aims'); M.aims(m).forEach((t, i) => { const li = make('li', got >> i & 1 ? 'got' : ''); li.append(make('span', 'st', '★'), t); if (got >> i & 1) li.setAttribute('aria-label', t + ', done'); ul.append(li); }); return ul; };
    function card() {   // the mission next to the map
      const m = pick; side.textContent = ''; side.scrollTop = 0;
      if (!isOpen(m)) { side.append(make('h3', '', `${M.CHAPTERS[ch].n}`), make('p', 'muted', M.CHAPTERS[ch].s), make('p', '', `🔒 Win mission ${m.nr - 1} to get here.`)); return; }
      const h = make('h3', '', `${m.nr}. ${m.n}`), goal = make('p', 'camp-goal', '🎯 ' + goalOf(m)), talk = make('div', 'talk'); if (m.boss) h.append(make('span', 'tag', 'Boss'));
      m.talk.forEach((t, k) => { const b = bubble(t); b.style.animationDelay = k * .25 + 's'; talk.append(b); });
      side.append(h); if (m.nr % 6 === 1) side.append(make('p', 'muted', M.CHAPTERS[ch].s)); side.append(goal, talk);
      if (m.show) { const T = R.TANKS[m.show], n = make('div', 'newbie'), t = make('p'); n.innerHTML = `<div class="pic">${G.tankSVG(m.show)}</div>`; t.append(make('b', '', (m.side === 't' ? 'You are: ' : 'New: ') + unitName(m.show)), T.about); n.append(t); side.append(n); }
      side.append(aimList(m, P.s[m.id] | 0));
      if (m.solo && m.side === 'c' && spent()) side.append(make('p', 'muted small', 'Special mission: your helpers from the shop stay home.'));
      const go = make('div', 'camp-go'), seg = levels();
      const w = G.waiting(), mine = w && w.mode && w.mode[0] === 'camp' && w.mode[1].id === m.id;
      go.append(seg, mine ? button('▶ Carry on', () => { hide(); G.resume(); }, 'gold') : button(P.s[m.id] & 1 ? '▶ Play again' : '▶ Play', () => play(m), 'gold'));
      if (P.f[m.id] >= 3 && !(P.s[m.id] & 1) && m.nr < 30) go.append(button('⏭ Skip this one for now', () => { P.skip[m.id] = 1; save(); open(M.LIST[m.nr]); }, 'skip'));
      side.append(go);
    }
    function levels() {
      if (!G.S.campEasy && G.S.level === 'medium' && !Object.keys(P.s).length) { G.S.campEasy = 1; G.S.level = 'easy'; G.saveS(); }   // somebody new starts on Easy (one tap changes it)
      const seg = make('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'How good the enemy is');
      for (const [v, n] of [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]) { const b = make('button', G.S.level === v ? 'on' : '', n); b.type = 'button'; b.setAttribute('aria-pressed', G.S.level === v); b.onclick = () => { G.S.level = v; G.saveS(); GS.sfx('click'); [...seg.children].forEach(c => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); }); }; seg.append(b); }
      return seg;
    }
    function starRow(got) { const m = now, s = make('div', 'stars3'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${bits(got)} of 3 stars`); for (let i = 0; i < 3; i++) { const b = make('span', got >> i & 1 ? 'got' : '', '★'); b.style.animationDelay = .25 + i * .3 + 's'; s.append(b); if (got >> i & 1) setTimeout(() => { if (now === m) GS.tone(520 + i * 150, .16, 'triangle', .09); }, 300 + i * 300); } return s; }
    // ---------- the shop ----------
    function shop() {
      if (shopping) { draw(); return; }
      shopping = true; D.classList.add('shopping'); title.textContent = 'Your army'; body.textContent = ''; shopB.textContent = '🗺 Map'; shopB.classList.remove('primary');
      const box = make('div', 'shop'), say = make('p', 'muted'), grid = make('div', 'shop-grid'); box.append(say, grid); body.append(box);
      const fill = focus => {
        const free = purse(); say.textContent = `You have ${free} ${free === 1 ? 'star' : 'stars'} to spend. Changed your mind? Give something back and you get all of its stars again.`; grid.textContent = '';
        for (const u of M.UPS) {
          const n = upCount(u), full = n >= u.cost.length, c = make('div', 'ware' + (n ? ' have' : '')), t = make('div'), row = make('div', 'row'), h = make('b', '', u.n);
          if (u.cost.length > 1 || n) h.append(make('span', 'tag', n ? (u.cost.length > 1 ? `${n} of ${u.cost.length}` : 'Yours') : `up to ${u.cost.length}`));
          t.append(h, make('small', '', u.s)); c.append(make('span', 'ic', u.ic), t);
          if (!full) { const b = button(`⭐ ${u.cost[n]}`, () => { if (u.cost[n] > purse()) { GS.sfx('error'); GS.toast('Not enough stars yet. Win more missions!'); return; } P.up[u.k] = n + 1; save(); GS.sfx('level'); fill(u.k); }, u.cost[n] <= free ? 'primary' : 'poor'); b.dataset.k = u.k; b.setAttribute('aria-label', `Get ${u.n} for ${u.cost[n]} stars`); row.append(b); }
          if (n) { const b = button('↶ Give back', () => { P.up[u.k] = n - 1; save(); GS.sfx('pop'); fill(u.k); }); b.dataset.k = u.k; b.setAttribute('aria-label', 'Give back ' + u.n); row.append(b); }
          c.append(row); grid.append(c);
        }
        purseEl.textContent = `⭐ ${free}`; purseEl.setAttribute('aria-label', `${free} stars to spend`); if (focus) { const b = grid.querySelector(`[data-k="${focus}"]`); if (b) b.focus(); }
      };
      fill(); shopB.focus();
    }
    // ---------- playing ----------
    function start(m, have, mode) {
      const w = G.waiting(); if (w && w.mode && !(now && now.id === m.id) && !G.leaveOk()) return false;
      if (w && !w.mode && w.st.army !== 'own' && w.st.ply >= 3) store.set('cvt-own-aside', store.get('cvt-game', null));   // (an ordinary battle waits until you come back)
      if (!now) back = G.S.army === 'own' ? 'tanks' : G.S.army;
      now = m; ups = have; armed = false; if (D.open) hide();
      G.S.army = M.load(m, ups); G.S.side = m.side; G.S.seen = true; G.saveS(); G.enter(mode); G.newGame(); scrollTo(0, 0);
      GS.say(`${m.n}. ${goalOf(m)}`); return true;
    }
    const play = m => { if (start(m, bought(), API)) GS.result('mc-played', 1); };
    // the once-per-battle helpers, under the usual buttons
    const box = make('div', 'helpers'); box.hidden = true; $('undo').closest('div').after(box);
    const goalEl = make('p', 'mode-goal'); goalEl.hidden = true; $('status-sub').before(goalEl);
    const ready = () => now && !G.busy && !G.tut && !G.st.over && G.st.turn === 'c' && now.side === 'c';
    function helpers() {
      const k = now && G.st.kit, at = [...box.children].indexOf(document.activeElement); box.textContent = ''; box.hidden = !(k && now.side === 'c' && (k.air || k.med || k.ice || k.skip)); if (box.hidden) return;
      const add = (n, text, fn, on) => { if (!n) return; const b = button(text + (n > 1 ? ' ×' + n : ''), fn, on ? 'primary' : ''); b.disabled = !ready(); b.setAttribute('aria-pressed', !!on); box.append(b); };
      add(k.air, armed ? '🎯 Pick an enemy' : '🎯 Airstrike', () => { armed = !armed; GS.sfx('click'); document.body.classList.toggle('aiming', armed); helpers(); if (armed) GS.say('Pick the enemy that gets hit'); }, armed);
      add(k.med, '➕ Doctor', doctor); add(k.ice, '❄ Freeze', freeze); if (k.skip) box.append(make('span', 'frozen', '❄ The enemy is frozen: move twice!'));
      if (at >= 0) { const b = box.children[at]; (b && !b.disabled ? b : $('undo')).focus({ preventScroll: true }); }   // (the buttons are new, the keyboard stays where it was)
    }
    const change = (st, text, sq) => { G.stop(); G.push(); st.over = R.result(st); G.st = st; G.addLog(text, 'c'); G.render(); if (sq !== undefined) { G.explode(sq, true); G.sound('boom'); } G.save(); if (st.over) G.gameOver(); };
    function tap(i) {   // a square was tapped while the airstrike is ready
      if (!armed) return false;
      const st = G.st, u = st.cells[i]; armed = false; document.body.classList.remove('aiming');
      if (!ready() || !u || u.s !== 't' || G.hidden(i)) { GS.toast('That\'s not an enemy. The airstrike waits.'); helpers(); return true; }
      const cells = st.cells.slice(), hit = { ...u, hp: u.hp - 2 }, gone = hit.hp <= 0; R.footOf(u, i).forEach(q => { cells[q] = gone ? null : hit; });
      change({ ...st, cells, quiet: 0, kit: { ...st.kit, air: st.kit.air - 1 }, x: { ...(st.x || {}), ko: ((st.x || {}).ko || 0) + (gone ? 1 : 0) } }, `🎯 Airstrike! ${R.TANKS[u.k].name} ${gone ? 'is gone' : 'took 2 damage'}.`, i); return true;
    }
    function doctor() {
      if (!ready()) return; const st = G.st, alive = new Set(st.cells.filter(Boolean).map(u => u.id)), lost = st.kit.all.filter(([id, t]) => t !== 'k' && !alive.has(id)).sort((a, b) => 'qrbnp'.indexOf(a[1]) - 'qrbnp'.indexOf(b[1]))[0];
      if (!lost) { GS.sfx('error'); GS.toast('Nobody is lost yet. The doctor waits.'); return; }
      const king = st.cells.findIndex(u => u && u.t === 'k' && u.s === 'c'), c = lost[1].toUpperCase(), i = M.room(st.cells, st.terrain, c, Math.floor(king / 8)); if (i < 0) { GS.toast('There\'s no room near your king.'); return; }
      const cells = st.cells.slice(); cells[i] = O.make(c, i, M.newId(cells));
      change({ ...st, cells, kit: { ...st.kit, med: st.kit.med - 1, back: (st.kit.back || 0) + 1, all: st.kit.all.filter(p => p[0] !== lost[0]).concat([[cells[i].id, lost[1]]]) } }, `➕ The doctor brought back your ${R.PIECE[lost[1]].toLowerCase()}!`); GS.sfx('level');
    }
    function freeze() { if (!ready()) return; const st = G.st; change({ ...st, kit: { ...st.kit, ice: st.kit.ice - 1, skip: 1 } }, '❄ The enemy is frozen: you move twice!'); GS.sfx('level'); }
    function status() {   // one more line next to the board
      const st = G.st, t = Math.floor(st.ply / 2) + 1, w = now.waves && now.waves[(st.x || {}).wave || 0]; goalEl.textContent = '🎯 ' + goalOf(now); goalEl.hidden = false; helpers();
      return st.over ? '' : ` Turn ${now.lim ? Math.min(t, now.lim) + ' of ' + now.lim : t}.` + (w ? ` ${O.isChess(w[1]) ? 'Help comes' : 'More enemies come'} ${w[0] - t < 1 ? 'after this turn' : `in ${O.turns(w[0] - t + 1)}`}.` : '');
    }
    function moved(before, a, ev) {   // after every move
      const st = G.st, k0 = (before.x || {}).wave || 0, k1 = (st.x || {}).wave || 0;
      if (k1 > k0 && now.waves) { const help = O.isChess(now.waves[k0][1]) , both = now.waves.slice(k0, k1).some(w => O.isChess(w[1]) !== help); G.addLog(both ? '📣 Help is here! And more enemies too.' : help ? '📣 Help is here!' : '📣 More enemies!', help ? 'c' : 't'); GS.toast(both ? 'Help is here! And more enemies too.' : help ? 'Help is here!' : 'More enemies are coming!'); G.sound(help && !both ? 'win' : 'radio'); }
    }
    // ---------- the end ----------
    function over(o, won) {
      const m = now, st = G.st, got = M.stars(m, st).reduce((n, v, i) => n | (v ? 1 << i : 0), 0), had = P.s[m.id] | 0, c = $('card'), f = M.facts(m, st), before = wins();
      if (won) { P.s[m.id] = had | got; if (!P.t[m.id] || f.turns < P.t[m.id]) P.t[m.id] = f.turns; delete P.skip[m.id]; } else P.f[m.id] = (P.f[m.id] | 0) + 1; save();
      const fresh = bits(P.s[m.id] | 0) - bits(had), all = !!won && before < 30 && wins() === 30; c.textContent = '';
      c.append(make('h2', '', won ? (all ? '🏆 You did it!' : m.boss ? `🎉 ${M.CHAPTERS[m.ch].n} is free!` : `🎉 Mission ${m.nr} done!`) : o.winner === 'draw' ? '🤝 Nobody won' : '💥 Not this time'));
      if (won) { c.append(starRow(got), bubble(m.end)); }
      else c.append(make('p', '', o.why + '.'), make('p', 'tip', '💡 ' + m.tip));
      if (won) c.append(aimList(m, got)); c.append(make('p', 'muted small', `${O.turns(f.turns)}, ${m.hurt ? `${f.hurt} damage taken` : `${f.lost} ${f.lost === 1 ? 'piece' : 'pieces'} lost`}` + (m.waves || m.ko ? `, ${f.ko} knocked out` : '')));
      const row = make('div', 'row'), nx = M.LIST[m.nr], again = button(won ? '↻ Play again' : '↻ Try again', () => play(m), won ? '' : 'gold');
      if (won && nx) row.append(button(fresh && purse() ? `▶ Next (⭐ ${purse()} to spend)` : '▶ Next mission', () => open(nx), 'gold')); if (won && !nx && G.modes().day) row.append(button('📅 Clank\'s battle of the day', () => { leave(); G.modes().day.open(); }, 'gold')); row.append(again);
      if (won && !nx) c.querySelector('.say').after(make('p', '', `The end! You have ${total()} of ${HUGE} stars.`));
      if (!won && G.S.level !== 'easy') row.append(button('🙂 Try it on easy', () => { G.S.level = 'easy'; G.saveS(); play(m); }));
      row.append(button('🗺 Map', () => open(m))); if (G.look) G.look(row); c.append(row); c.scrollTop = 0; $('overlay').classList.add('show'); (won && nx ? row.firstChild : again).focus({ preventScroll: true });
      if (won) { G.sound('win'); if (got === 7 || m.boss) GS.confetti(140); GS.result('mc-mission', 1); GS.result('mc-missions', wins()); if (fresh) GS.result('mc-stars', total()); } else G.sound('lose');
    }
    function leave() { if (!now) return; now = null; armed = false; document.body.classList.remove('aiming'); box.hidden = goalEl.hidden = true; if (G.S.army === 'own' || back) G.S.army = back || 'tanks'; back = null; }
    const API = {
      key: 'camp', label: '🗺 Map', tag: () => ({ id: now.id, ups, back }), dress: st => M.dress(st, now, ups), over, open: () => open(), status, moved, tap,
      refresh(t) { const m = t && M.byId(t.id); if (!m) return false; API.restore(m, obj(t.ups), t.back); return true; },
      leave,
      invite() { const n = nextUp(), w = wins(), b = make('button', 'big-key camp-key'), t = make('span'); b.type = 'button'; b.innerHTML = '<span class="ic">🗺</span>'; t.append(make('b', '', 'Campaign'), make('small', '', w ? (w >= 30 ? `All 30 missions won. ⭐ ${total()} of ${HUGE}` : `Mission ${n.nr} of 30: ${n.n}`) : 'Win back the board in 30 missions.')); b.append(t); b.onclick = () => open(); return b; },
      now: () => now, back: () => back, start, levels, starRow, restore(m, have, from) { now = m; ups = have; back = G.ARMY_TEXT[from] && from !== 'own' ? from : 'tanks'; armed = false; M.load(m, ups); },
      get test() { return { P, open, play, get now() { return now; }, wins, total, purse, shop, D, tap, doctor, freeze, arm() { armed = true; } }; }, total, wins,
    };
    return API;
  };
})();
