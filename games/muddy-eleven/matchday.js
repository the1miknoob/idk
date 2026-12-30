'use strict';
// The day of a match: watching (best scenes, everything, or only words), shouts, changes, half-time, the end, and the start of a career.
const MATCHDAY = (() => {
  const A = APP, W = WORLD, N = NAMES, { h, put, $, btn, dialog, pic, crest, face, set, money } = A, SND = PITCH.SND; let V = null, M = null, raf = 0, before = 0;
  if (!['best', 'all', 'words'].includes(set.view)) set.view = 'best'; if (![1, 2, 4].includes(set.speed)) set.speed = 1;
  const VIEWS = { best: ['✨', 'Best scenes', 'About 1 minute'], all: ['👁', 'The whole match', '3 minutes, or faster'], words: ['📝', 'Only words', 'A few seconds'] };
  const GRASS = [.12, .38, .62, .84, 1], AWAY = [[5, 4, 4, 4], [3, 3, 2, 2], [2, 1, 1, 0], [1, 0, 0, 0]];
  const over = (kids) => { put($('card'), kids); $('overlay').classList.add('show'); $('card').scrollTop = 0; }, clear = () => $('overlay').classList.remove('show');
  const tick = t => { $('tick').textContent = t; };

  // ---- a match starts. g: { h, a, seed, weather, home, late, big, k }, sides: [home team, away team], done(m, pen) ----
  function begin(g, sides, o) {
    $('app').hidden = true; $('game').hidden = false; document.body.classList.add('playing'); document.querySelector('main').classList.remove('with-tabs'); clear(); scrollTo(0, 0); $('dlg').open && $('dlg').close(); if (!V) V = PITCH.make($('c'));
    const me = g.home ? 0 : 1, m = MATCH.create({ seed: g.seed, home: sides[0], away: sides[1], weather: g.weather, grass: GRASS[o.grass], big: g.big, neutral: o.neutral, rec: true, auto: o.watch ? [true, true] : [me === 1 || !!o.helper, me === 0 || !!o.helper], soft: [me === 0, me === 1] }), [ka, kb] = o.clubs, kits = PITCH.kits(ka, kb);
    if (o.help) m.teams[me].lift = o.help; M = { m, g, me, o, kits, cur: 0, paused: false, told: 0, score: [0, 0], lines: [], clubs: o.clubs, replay: null, hintAt: 0, first: o.first }; V.flip = me === 1; V.quiet(); V.exc = .3; V.parts = [];
    V.scene({ kits, grass: o.grass, stands: o.stands, full: o.full, late: g.late, weather: g.weather, color: ka.a, color2: ka.b }); $('words').replaceChildren(); mode(); board(); tools(); GS.shareText = null; SND.start(); SND.whistle(1); GS.played('muddy-eleven');
    tick(o.first ? 'You are the team in ' + colorName(kits[me].a) + '. You always play ' + (vertical() ? 'up' : 'to the right') + '.' : W.nm && g.k === 'C' ? N.CUP + ': win, or you\'re out!' : A.SKY[g.weather][1] + ' weather, ' + (o.people ? o.people.toLocaleString('en') + ' people. ' : '') + 'Here we go!'); if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame); }
  }
  const vertical = () => { V.size(); return V.vertical(); };
  const colorName = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 34) return mx > 200 ? 'white' : mx < 80 ? 'black' : 'gray'; if (mx < 95) return b === mx ? 'dark blue' : g === mx ? 'dark green' : 'brown'; const d = mx - mn, H = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; return H < 15 || H >= 345 ? 'red' : H < 45 ? mx < 170 ? 'brown' : 'orange' : H < 68 ? 'yellow' : H < 165 ? 'green' : H < 200 ? 'light blue' : H < 255 ? 'blue' : H < 290 ? 'purple' : 'pink'; };
  const mode = () => { $('words').hidden = set.view !== 'words'; };
  function board() { const m = M.m, f = m.frames[Math.min(m.frames.length - 1, Math.floor(M.cur))]; $('score').hidden = false; $('score').replaceChildren(h('span.r', {}, M.clubs[0].name), h('div.n', { 'aria-label': 'Score ' + M.score[0] + ' to ' + M.score[1] }, M.score[0] + ' : ' + M.score[1], h('small', { id: 'min' }, f[50] + '\'')), h('span', {}, M.clubs[1].name)); }
  function tools(tip) {
    const v = VIEWS[set.view], T = M.m.teams[M.me]; put($('tools'), btn(M.paused ? '▶' : '⏸', pause, '', { 'aria-label': M.paused ? 'Go on' : 'Pause' }), set.view === 'all' ? btn('×' + set.speed, () => { set.speed = set.speed % 4 === 0 ? 1 : set.speed * 2; A.save(); tools(); }, '', { 'aria-label': 'Speed ' + set.speed }) : null, btn(v[0] + ' View', view, '', { 'aria-label': 'How to watch: ' + v[1] }), M.o.watch ? null : btn('📣 Shout', shout), M.o.watch ? null : btn('🔁 Change' + (T.subs ? ' ' + (5 - T.subs) : ''), change), M.o.watch ? null : btn('📋 Plan', plan)); void tip;
  }
  function pause() { if (!M || M.done) return; M.paused = !M.paused; if (M.paused) { SND.crowd(0); tick('Pause. The players drink some tea.'); } tools(); }
  const stop = f => { if (!M || M.done || M.half) return; const was = M.paused; M.paused = true; SND.crowd(0); const d = f(); d.onclose = () => { d.onclose = null; if (M && !M.done) { M.paused = was && !M.rush; tools(); } }; };
  const view = () => stop(() => dialog([h('h2', {}, 'How do you want to watch?'), h('div.stack', {}, Object.entries(VIEWS).map(([k, v]) => h('button.big-key' + (set.view === k ? '.on' : ''), { type: 'button', onclick: () => { set.view = k; A.save(); mode(); $('dlg').close(); } }, h('span.ic', {}, v[0]), h('span', {}, h('b', {}, v[1]), h('small', {}, v[2])))), btn('⏭ Straight to the end', () => { M.rush = true; $('dlg').close(); M.paused = false; }))]));
  // ✏️ EDIT: what you can shout: key, button, what it does
  const SHOUTS = [['go', '💪 Come on!', 'A bit more power for everybody'], ['up', '⬆ Push up!', 'Everybody moves up and attacks'], ['back', '⬇ Drop back!', 'Everybody helps to defend'], ['press', '🔥 Hunt the ball!', 'They get no time. Costs power'], ['calm', '🧊 Stay calm!', 'Short, safe passes'], ['shoot', '🎯 Shoot!', 'More shots, also from far away']];
  const shout = () => stop(() => dialog([h('h2', {}, 'What do you shout?'), h('p.muted.small', {}, 'It works for 12 minutes. The louder you get, the less they listen.'), h('div.stack', {}, SHOUTS.map(([k, t, l]) => h('button.btn', { type: 'button', onclick: () => { const ok = M.m.shout(M.me, k); $('dlg').close(); if (ok) { const d = { up: 1, back: -1, press: 1, go: 1, calm: -1, shoot: 1 }[k]; if (k === 'up' || k === 'back' || k === 'press') V.arrow(M.me, d); tick('You shout: "' + t.slice(2).trim() + '"'); GS.tone(330, .12, 'square', .05); GS.tone(440, .18, 'square', .05, .12); V.exc = Math.max(V.exc, .3); } else tick('They still have your last words in their ears.'); } }, h('span', {}, h('b', {}, t.replace('🧊', '❄')), h('small.muted', { style: 'display:block;font-weight:500' }, l)))))]));
  const last = i => N.person(M.m.teams[M.me].d.players[i].n).l, full = i => { const p = N.person(M.m.teams[M.me].d.players[i].n); return p.f + ' ' + p.l; };
  const line = (id, end, on, role) => { const p = M.m.teams[M.me].d.players[id], S = Math.round(MATCH.rating(p.a, role) - MATCH.lost(p.pos, role)); return h('button.pl', { type: 'button', onclick: on }, h('span.pos.' + role, {}, role), pic(face(p.n, 36, M.clubs[M.me].a)), h('span.n', {}, full(id), h('small', {}, end < 0 ? 'fresh' : Math.round(end) + '% power')), h('span.s', {}, S), A.bar(end < 0 ? p.fit : end, 45, 62)); };
  function change(slot) {
    const T = M.m.teams[M.me]; stop(() => {
      if (T.subs >= 5) return dialog([h('h2', {}, 'No changes left'), h('p', {}, 'Five changes are allowed, and you made them all.')]); const list = T.P.filter(p => p.on), one = typeof slot === 'number' ? T.P[slot] : null;
      const into = p => dialog([h('h2', {}, 'Who comes on for ' + last(p.id) + '?'), T.bench.filter(id => (T.d.players[id].pos === 'GK') === (p.role === 'GK')).map(id => [MATCH.rating(T.d.players[id].a, p.role) - MATCH.lost(T.d.players[id].pos, p.role), id]).sort((a, b) => b[0] - a[0]).map(([, id]) => line(id, -1, () => { M.m.sub(M.me, p.slot, id); GS.sfx('place'); $('dlg').close(); }, p.role))]);
      return one ? into(one) : dialog([h('h2', {}, 'Who comes off?'), h('p.muted.small', {}, (5 - T.subs) + ' changes left. The bar shows how much power is left.'), list.sort((a, b) => (b.hurt > 0) - (a.hurt > 0) || a.e - b.e).map(p => line(p.id, p.e, () => into(p), p.role))]);
    });
  }
  function plan() { stop(() => { const T = M.m.teams[M.me], P = MATCH.PLANS, S = A.S, use = k => { const old = T.tac.high; M.m.tactic(M.me, P[k]); M.plan = k; V.arrow(M.me, P[k].high >= old ? 1 : -1); $('dlg').close(); tick('New plan: ' + P[k].name + '. Look how they move!'); if (S && !M.o.free) { S.plan = k; S.tac = { ...P[k] }; } };
    return dialog([h('h2', {}, 'How shall we play?'), h('div.stack', {}, Object.keys(P).map(k => h('button.big-key' + ((M.plan || (S && S.plan)) === k ? '.on' : ''), { type: 'button', onclick: () => use(k) }, h('span.ic', {}, PLANINFO[k][0]), h('span', {}, h('b', {}, P[k].name), h('small', {}, PLANINFO[k][1])))))]); }); }
  // ✏️ EDIT: one line about each plan
  const PLANINFO = { even: ['⚖', 'A bit of everything'], hunt: ['🔥', 'Win the ball early. Costs a lot of power'], wait: ['⏳', 'Stand deep, then long balls into the space'], wings: ['↔', 'Run down the sides, cross the ball'], short: ['🔄', 'Keep the ball with many short passes'], wall: ['🧱', 'Everybody defends. Good for a lead'], storm: ['⚡', 'Everybody attacks. Risky!'] }; PLANINFO.wings[0] = '⇄';

  // ---- the clock runs ----
  const big = e => (e.type === 'shot' && e.res && (e.res === 'goal' || e.res === 'post' || e.xg > .13)) || (e.type === 'foul' && (e.pen || e.card === 'red')), end = e => (e.f2 || e.f) + (e.res === 'goal' ? 36 : 13);
  const hot = c => { const l = M.m.ev; for (let i = l.length - 1; i >= 0; i--) { const e = l[i]; if (e.f < c - 200) break; if (big(e) && c >= e.f - 46 && c <= end(e)) return true; } return false; };
  function frame(t) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, Math.max(0, (t - before) / 1000)); before = t; if (!M || $('game').hidden || document.hidden) return;
    if (!M.paused && !M.done && !M.half) go(dt); if (M.replay) { M.cur += dt * 11; if (M.cur >= M.replay.to) back(); } if (set.view !== 'words' || M.replay || M.demo) V.draw(M.m, M.cur, dt, { quiet: M.demo });
  }
  function go(dt) {
    const m = M.m, best = set.view === 'best' && !M.demo; let sp = M.demo ? 1 : best ? hot(M.cur) ? 1 : 15 : set.view === 'words' ? 26 : set.speed; if (M.rush) sp = 400; if (M.hold > 0) { M.hold -= dt; sp = Math.min(sp, 1); }
    M.cur += 15 * dt * sp; const need = M.cur + (best ? 78 : 3); let n = 0; while (m.frames.length - 1 < need && !m.over && !m.wait && n++ < 420) m.step(); M.cur = Math.min(M.cur, m.frames.length - 1);
    if (M.demo) { if (m.wait) m.go(); if (m.over) demo(); return; }
    for (; M.told < m.ev.length; M.told++) { const e = m.ev[M.told], at = e.type === 'shot' ? e.f2 : e.f; if (e.type === 'shot' && e.f2 === undefined) { if (m.frames.length - e.f < 40) break; continue; } if (at > M.cur + 1) break; tell(e); }
    const f = m.frames[Math.floor(M.cur)], mn = $('min'); if (mn) mn.textContent = f[50] + '\''; const bx = Math.abs(f[44] - 5250); SND.crowd(M.rush ? 0 : (.25 + Math.max(0, bx - 2600) / 9000 + V.exc * .7) * Math.min(1, .35 + M.o.full)); const own = f[47]; if (own !== M.own) { if (own < 0 && M.own >= 0 && sp < 5) SND.kick(.7); M.own = own; }
    if ((M.hintAt -= dt) < 0) { M.hintAt = 1.6; hint(f[50]); } if (M.cur >= m.frames.length - 1.01) { if (m.over) finish(); else if (m.wait) half(); }
  }
  function tell(e) {
    const t = WHY.line(M.m, e), we = e.t === M.me, kit = M.kits[e.t]; if (e.res === 'goal') { M.score[e.t]++; board(); const who = N.person(M.m.teams[e.t].d.players[e.p].n); if (!M.rush) { V.shout('GOAL!', who.f + ' ' + who.l + ', ' + e.min + '\'', kit.a); if (e.t === 0 || we) V.party(kit.a, kit.b); V.exc = e.t === 0 ? 1.6 : .5; if (set.view !== 'words') M.hold = 2; SND.goal(we); } GS.say(t + ' ' + M.score.join(' to ')); }
    else if (e.type === 'shot') { V.exc = Math.max(V.exc, .55); if (e.res === 'post') SND.post(); } else if (e.type === 'foul' || e.type === 'half' || e.type === 'end') { if (!M.rush) SND.whistle(e.type === 'end' ? 3 : e.type === 'half' ? 2 : 1); if (e.pen && !M.rush) { V.shout('PENALTY', 'for ' + M.clubs[1 - e.t].name, M.kits[1 - e.t].a, 1.8); M.hold = 1.5; } }
    if (!t) return; tick(e.min + '\' ' + t); const p = h('p' + (e.res === 'goal' ? '.goal' : ''), {}, h('b', {}, e.min + '\''), t); $('words').append(p); $('words').scrollTop = 1e6;
  }
  function hint(min) {   // Pip sees tired legs before you do
    const T = M.m.teams[M.me], old = $('tools').querySelector('.hint'); if (old) old.remove(); if (T.subs >= 5 || M.rush || M.o.watch || M.o.helper) return; const p = T.P.filter(q => q.on && (q.hurt || (min > 52 && q.slot && q.e < 46))).sort((a, b) => (b.hurt > 0) - (a.hurt > 0) || a.e - b.e)[0]; if (!p) return; const id = M.m.swap(M.me, p.slot); if (id < 0) return;
    const b = btn((p.hurt ? '⚠ ' + last(p.id) + ' is hurt: ' : '💡 ' + last(p.id) + ' is tired: ') + last(id) + ' in?', () => { M.m.sub(M.me, p.slot, id); GS.sfx('place'); b.remove(); }, '.hint'); $('tools').append(b);
  }

  // ---- half-time ----
  const nums = () => { const [a, b] = M.m.teams, sh = Math.round(a.st.poss / (a.st.poss + b.st.poss) * 100), r = (l, x, y) => h('tr', {}, h('td', { style: 'text-align:center' }, h('b', {}, x)), h('td', { style: 'text-align:center' }, l), h('td', { style: 'text-align:center' }, h('b', {}, y))); return h('table.t', {}, h('tbody', {}, r('Shots', a.st.shots, b.st.shots), r(A.term('Goal chance', 'Goal chances'), a.st.xg.toFixed(1), b.st.xg.toFixed(1)), r('Ball', sh + '%', 100 - sh + '%'), r('Passes that arrived', Math.round(a.st.ok / Math.max(1, a.st.pass) * 100) + '%', Math.round(b.st.ok / Math.max(1, b.st.pass) * 100) + '%'))); };
  function half() {
    M.half = true; SND.crowd(.1); const m = M.m, d = M.score[M.me] - M.score[1 - M.me], xi = m.teams[M.me].P, mood = xi.reduce((s, p) => s + p.mood, 0) / 11, go2 = () => { M.half = false; m.go(); clear(); SND.whistle(1); }; if (M.rush || M.o.watch) return go2();
    const talk = (add, t) => { m.talk(M.me, add); over([h('h2', {}, add > 0 ? 'That helped' : 'Hm, that didn\'t help'), h('p', {}, t), h('div.row', {}, btn('▶ Second half', go2, '.primary'))]); GS.sfx(add > 0 ? 'point' : 'error'); $('card').querySelector('.primary').focus(); };
    over([h('h2', {}, 'Half-time'), h('div.big', {}, M.score.join(' : ')), nums(), h('p', { style: 'margin-top:10px' }, 'What do you tell your team?'), h('div.stack', {}, btn('👏 "Well played! Keep going!"', () => d >= 0 ? talk(1, 'They smile and drink their tea. Everybody wants the ball now.') : talk(-.4, 'They look at the score, then at you. Nobody believes you.')), btn('🙂 "Stay calm. Do the simple things."', () => talk(.6, 'Heads nod. The tea is good, the plan is clear.')), btn('🔥 "Wake up! You can do better!"', () => d <= 0 && mood > 42 ? talk(1.3, 'Somebody kicks a bucket. Now they\'re awake!') : talk(-.7, d > 0 ? '"But we\'re winning?" They look confused.' : 'Too much shouting. Heads go down.')))]);
  }

  // ---- the end ----
  function kicks(m) {   // a cup match without a winner: penalties. Nerves decide
    const r = N.rng(N.hash(M.g.seed, 'pens')), s = [0, 0], log = [[], []], men = m.teams.map(T => T.P.filter(p => p.on && p.slot).sort((a, b) => b.f[3] + b.f[7] - a.f[3] - a.f[7])); for (let i = 0; i < 12; i++) { for (const t of [0, 1]) { const p = men[t][i % men[t].length], K = m.teams[1 - t].P[0], ok = r() < .74 + (p.f[3] - .5) * .25 + (p.f[7] - .5) * .3 - (K.f[8] - .5) * .3; s[t] += ok; log[t].push(ok); const left = [Math.max(0, 5 - log[0].length), Math.max(0, 5 - log[1].length)]; if (i < 5 && (s[0] > s[1] + left[1] || s[1] > s[0] + left[0])) return { s, log }; } if (i >= 4 && s[0] !== s[1]) return { s, log }; } s[0]++; return { s, log };
  }
  function finish() {
    M.done = true; SND.crowd(.1); const m = M.m, g = M.g, me = M.me, us = M.score[me], they = M.score[1 - me], pen = g.k === 'C' && us === they ? kicks(m) : null, d = us - they || (pen ? pen.s[me] - pen.s[1 - me] : 0); M.why = WHY.look(m, me); $('tools').replaceChildren(); const res = M.o.done(m, pen && pen.s, d, M.why); GS.sfx(d > 0 ? 'win' : d < 0 ? 'lose' : 'point'); if (d > 0) GS.confetti();
    const star = m.marks()[me].slice().sort((a, b) => b.mark - a.mark)[0], sp = m.teams[me].d.players[star.id]; M.card = () => { over([h('h2', {}, d > 0 ? 'You won!' : d < 0 ? 'You lost' : 'A draw'), h('div.big', {}, M.score.join(' : ')), pen ? h('p', {}, 'Penalties ' + pen.s.join(' : ') + ' ', pen.log.map((l, i) => h('span', { style: 'display:block' }, M.clubs[i].code + ' ', l.map(x => x ? '✓ ' : '✕ ')))) : null, h('h3', { style: 'margin:8px 0 0;text-align:left' }, 'What decided it'), h('div.why', {}, M.why.map(x => h('div', {}, h('span', {}, x.t), x.n >= 0 ? btn('▶ Watch', () => replay(x), '', { 'aria-label': 'Watch this scene again' }) : null)), M.why.find(x => x.tip) ? h('p.small', { style: 'margin:0' }, '💡 ' + M.why.find(x => x.tip).tip) : null), h('p.small', {}, 'Best player: ' + full(star.id) + ' (' + star.mark.toFixed(1) + ')'), res.extra || null, h('details', { style: 'text-align:left' }, h('summary', {}, 'Numbers'), nums()), h('div.row', { style: 'margin-top:10px' }, btn(res.next || '▶ On we go', res.go, '.gold.primary'))]); void sp; }; M.card(); const b = $('card').querySelector('.primary'); if (b) b.focus({ preventScroll: true });
  }
  function replay(x) { const e = M.m.ev.find(q => q.f === x.n || q.n === x.n), f = e ? e.f : x.n; clear(); $('words').hidden = true; V.quiet(); M.cur = Math.max(0, f - 48); M.replay = { to: Math.min(M.m.frames.length - 1, (e && e.f2 || f) + 16) }; tick('Once more, a little slower.'); put($('tools'), btn('✕ Back to the result', back)); }
  function back() { M.replay = null; mode(); $('tools').replaceChildren(); M.card(); }

  // ---- your next match ----
  function start() {
    const S = A.S; W.skip(S); const g = W.next(S); if (!g) return A.show('home'); const news = W.auto(S, true); if (S.helper !== 0) W.auto(S); if (news.length) GS.toast(news.length + (news.length > 1 ? ' players' : ' player') + ' can\'t play. Pip put others in.'); const H = S.clubs[g.h], T = S.clubs[g.a], lg = H.lg, people = g.home ? W.crowd(S, g) : 0;
    begin(g, [W.side(S, g.h), W.side(S, g.a)], { clubs: [H, T], grass: g.home ? S.build.grass : 4 - lg, stands: g.home ? [S.build.south, S.build.north, S.build.west, S.build.east] : AWAY[lg], full: g.home ? Math.max(.15, people / W.seats(S)) : .8, people, neutral: g.final, helper: S.helper !== 0, first: S.played === 0, help: S.played === 0 ? 6 : S.season === 1 && S.day < 8 ? 2.5 : 0, done(m, pen, d, why) {
      const r = W.played(S, g, m, pen), before = W.place(S), c = S.clubs[0]; W.finish(S, r); S.log = [{ t: H.name + ' ' + r.hg + ' : ' + r.ag + ' ' + T.name, why: why.map(x => x.t) }]; if (d > 0) GS.result('muddy-win', S.won); GS.best('muddy-eleven', S.won); if (window.LETTERS) LETTERS.daily(S); W.skip(S); if (window.LETTERS) LETTERS.daily(S, true); A.save();
      const now = W.place(S), day = S.res[S.day - 1] || []; void day; return { extra: h('p.small', {}, g.k === 'L' ? 'You are ' + A.th(now) + ' in the ' + N.LEAGUES[c.lg] + (S.day < 4 ? '' : now < before ? ' (up from ' + A.th(before) + ')' : now > before ? ' (down from ' + A.th(before) + ')' : '') + '.' : d > 0 ? 'You\'re in the next round and get ' + money(W.CUPPAY[g.rd] * 1000) + '.' : 'The cup is over for this year.', g.home ? ' ' + S.crowd.toLocaleString('en') + ' people came.' : ''), go: () => { leave(); A.show('home'); } };
    } });
  }
  const leave = () => { M = null; clear(); SND.crowd(0); $('score').hidden = true; $('tick').textContent = ''; $('tools').replaceChildren(); };

  // ---- the start: a match plays behind the card ----
  function demo() {
    const S = { nid: 1, seed: 11 + Math.floor(Math.random() * 1e6), season: 1 }, r = N.rng(S.seed), team = i => { const l = []; for (const pos in W.NEED) for (let k = 0; k < W.NEED[pos]; k++) { const p = W.make(S, r, { c: i, pos, lvl: 55 }); l.push({ ...p, char: p.ch, pal: -1 }); } const f = MATCH.form('4-3-3'), k = MATCH.pick(l, f); return { name: 'x', players: l, ...k, form: f, tac: MATCH.PLANS[i ? 'storm' : 'wings'] }; }, a = club0(), b = N.CLUBS[r() * 40 | 0], kits = PITCH.kits(a, b);
    M = { m: MATCH.create({ seed: S.seed, home: team(0), away: team(1), rec: true }), cur: 0, demo: true, kits, clubs: [a, b], o: { full: .7 }, me: 0 }; if (!V) V = PITCH.make($('c')); V.flip = false; V.quiet(); V.scene({ kits, grass: 1, stands: [2, 2, 1, 1], full: .7, weather: 'sun', color: a.a, color2: a.b }); if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame); }
  }
  // ✏️ EDIT: the club everybody starts with
  let mine = { name: 'Muddleford Town', code: 'MUD', a: '#7a4a24', b: '#ffd23f', pat: 2 }; const club0 = () => mine, COLORS = ['#7a4a24', '#d8343c', '#f28a1c', '#ffd23f', '#1a8f5a', '#12a594', '#1f6fd6', '#13294b', '#7b3fc4', '#ff9ec4', '#ffffff', '#2b2f45'];
  function welcome() {
    $('app').hidden = true; $('game').hidden = false; $('score').hidden = true; document.body.classList.remove('playing'); demo(); tick(''); $('tools').replaceChildren(); const c = mine;
    over([pic(crest(c, 72)), h('h2', {}, 'This club needs a boss: you!'), h('p', {}, c.name + ' is the smallest club in the country. Pick the team, win matches, build a stadium and climb to the top.'), h('div.row', {}, btn('▶ Take over the club', () => { leave(); A.S = W.start({ ...mine, seed: Math.floor(Math.random() * 4e9) }); if (window.LETTERS) LETTERS.daily(A.S, true); A.save(); GS.sfx('level'); A.show('home'); }, '.gold.primary')), h('div.row', { style: 'margin-top:8px' }, btn('🎨 Name and colors', edit), window.EXTRA ? btn('📅 Match of the day', () => EXTRA.daily()) : null)]);
  }
  function edit() {
    const c = { ...mine }, name = h('input.field', { type: 'text', maxlength: 22, value: c.name, 'aria-label': 'Name of your club', style: 'width:100%' }), show = h('div', { style: 'text-align:center;margin:8px 0' }), draw = () => show.replaceChildren(pic(crest(c, 84))), sw = (k, t) => h('div', {}, h('h3', {}, t), h('div.row', { style: 'justify-content:flex-start;gap:7px' }, COLORS.map(x => h('button', { type: 'button', 'aria-label': colorName(x), style: 'width:40px;height:40px;border-radius:10px;border:2px solid var(--rim);cursor:pointer;background:' + x, onclick: () => { c[k] = x; draw(); } }))));
    name.oninput = () => { c.name = name.value.trim().slice(0, 22) || 'Muddleford Town'; c.code = (c.name.normalize('NFD').replace(/[^a-z]/gi, '') + 'FCX').slice(0, 3).toUpperCase(); draw(); }; draw();
    dialog([h('h2', {}, 'Name and colors'), name, show, sw('a', 'Shirt'), sw('b', 'Second color'), h('h3', {}, 'Pattern'), h('div.picks', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:6px' }, ['Plain', 'Stripes', 'Halves', 'Hoop', 'Sash'].map((t, i) => h('button', { type: 'button', style: 'min-height:44px;font-size:14px;padding:4px', onclick: () => { c.pat = i; draw(); } }, t))), h('div.row', { style: 'margin-top:12px' }, btn('✓ Done', () => { mine = c; $('dlg').close(); welcome(); }, '.primary'))]);
  }

  // ---- the end of a season ----
  function seasonEnd() {
    const S = A.S, x = W.endSeason(S); if (window.LETTERS) LETTERS.daily(S, true); if (x.up) set.ups = (set.ups || 0) + 1; A.save(); if (x.up) { GS.confetti(); GS.sfx('win'); GS.result('muddy-up', 1); } const who = n => { const p = N.person(n); return p.f + ' ' + p.l; };
    const L = N.LEAGUES, v = $('view'); v.className = ''; put($('bar'), pic(crest(S.clubs[0], 40)), h('div.who', {}, h('b', {}, S.clubs[0].name), h('small', {}, 'Season ' + x.season + ' is over')));
    put(v, h('div.box', { style: 'text-align:center' }, h('h2', { style: 'font-size:26px' }, x.up ? 'You go up! Hello, ' + L[x.lg - 1] + '!' : x.down ? 'You go down to the ' + L[x.lg + 1] : x.pos === 1 ? 'Champions of the country!' : 'A season full of mud and joy'), h('p', {}, 'You finished ', h('b', {}, A.th(x.pos)), ' in the ' + L[x.lg] + ' with ' + x.pts + ' points and ' + x.f + ' : ' + x.a + ' goals.', x.cup === 6 ? ' And you won the ' + N.CUP + '!' : ''), x.goal !== undefined ? h('p', {}, x.goal ? '👍 You kept your promise to the board. They trust you more now.' : '👎 You promised the board more than this. They\'re a bit disappointed.') : null, h('p', {}, 'Prize money: ', h('b', {}, money(x.prize) + (x.welcome ? ' + ' + money(x.welcome) + ' to get ready for the new league' : '')))),
      h('div.box', {}, h('h2', {}, 'People of the season'), x.top && x.top[1] ? h('p', {}, '⭐ Most goals: ' + who(x.top[0]) + ' (' + x.top[1] + ')') : null, x.star ? h('p', {}, '🏅 Best marks: ' + who(x.star[0]) + ' (' + x.star[1] + ')') : null, x.old.length ? h('p', {}, '👋 Stopped playing: ' + x.old.map(who).join(', ')) : null, x.gone.length ? h('p', {}, '🚪 Contract over, left the club: ' + x.gone.map(who).join(', ')) : null, h('h3', {}, 'Champions'), x.champs.map((i, l) => h('p.small', {}, L[l] + ': ' + S.clubs[i].name))), h('div.box', {}, btn('▶ Start season ' + S.season, () => A.show('home'), '.gold.goal-btn'))); scrollTo(0, 0);
  }

  addEventListener('keydown', e => { if (!M || M.demo || $('game').hidden || $('dlg').open || e.ctrlKey || e.metaKey || e.altKey || M.done || M.half) return; const k = e.key.toLowerCase(), f = { ' ': pause, p: pause, s: shout, c: () => change(), t: plan, v: view }[k]; if (M.o.watch && 'sct'.includes(k)) return; if (f && !(k === ' ' && e.target.closest && e.target.closest('button'))) { e.preventDefault(); f(); } });
  GS.onAway(() => { SND.crowd(0); if (M && !M.demo && !M.done && !M.half && !M.paused) pause(); }); GS.leaving(() => { if (A.S && !(M && !M.demo && !M.done)) A.save(); });
  addEventListener('DOMContentLoaded', () => { }); const boot = () => { if (window.EXTRA && EXTRA.link && EXTRA.link()) return; if (A.load()) { if (window.LETTERS) LETTERS.daily(A.S, true); A.show('home'); } else welcome(); }; setTimeout(boot, 0);
  return { before: start, begin, seasonEnd, welcome, leave, colorName, PLANINFO, kicks, get M() { return M; }, over, clear };
})();
window.__t = { get S() { return APP.S; }, get M() { return MATCHDAY.M; }, A: APP };
