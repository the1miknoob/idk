'use strict';
// The screens around the matches: home, team, league. Everything that calculates is in world.js; this file only shows it and passes on what you decide.
const APP = (() => {
  const N = NAMES, W = WORLD, $ = id => document.getElementById(id), KEY = 'muddy-eleven', set = GS.store.get(KEY, {}) || {};
  if (!(set.slot >= 1 && set.slot <= 3)) set.slot = 1;
  const A = { S: null, tab: 'home', set, tabs: {}, N, W };
  // builds page parts. Texts always go in as text, so names from links can't do any harm
  function h(tag, props, ...kids) {
    const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' ');
    for (const k in props || {}) { const v = props[k]; if (v === undefined || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e[k] = v; else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat(3).filter(x => x !== null && x !== undefined && x !== false).map(x => typeof x === 'number' ? String(x) : x)); return e;
  }
  const put = (e, ...kids) => { e.replaceChildren(...kids.flat(3).filter(x => x !== null && x !== undefined && x !== false)); return e; };
  const money = n => { const a = Math.abs(n), s = n < 0 ? '−$' : '$'; return a >= 1e6 ? s + (a / 1e6).toFixed(a < 1e7 ? 1 : 0) + 'M' : a >= 1e4 ? s + Math.round(a / 1e3) + 'k' : a >= 1e3 ? s + (a / 1e3).toFixed(1).replace('.0', '') + 'k' : s + Math.round(a); };
  const th = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  const okColor = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#888888';
  // a little block face, made from the player's number
  function face(n, size = 40, shirt = '#5b6474', sad) {
    const p = N.person(n), s = N.SKIN[p.skin], k = N.HAIR[p.hair], c = p.cut, r = (x, y, w, hh, f, q = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${q}" fill="${f}"/>`;
    const hair = [r(8, 5, 24, 9, k, 4), r(6, 6, 28, 8, k, 4) + r(6, 9, 5, 19, k) + r(29, 9, 5, 19, k), r(15, 1, 10, 12, k), r(8, 6, 24, 7, k, 4) + r(15, 0, 10, 8, k, 5), r(8, 7, 24, 4, k, 2), r(6, 4, 10, 10, k, 5) + r(15, 2, 10, 10, k, 5) + r(24, 4, 10, 10, k, 5)][c];
    return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${r(5, 32, 30, 10, okColor(shirt), 4)}${r(9, 8, 22, 25, s, 6)}${r(9, 29, 22, 4, 'rgba(0,0,0,.13)', 3)}${hair}${r(14, 18, 4, 4, '#1c2230', 1)}${r(23, 18, 4, 4, '#1c2230', 1)}${p.beard ? r(12, 25, 17, 7, k, 3) : ''}${sad ? r(16, 27, 9, 2, '#7d2f2f', 1) : r(16, 25, 9, 3, '#fff', 1)}</svg>`;
  }
  // the badge of a club: its colors, its pattern and three letters
  function crest(c, size = 44) {
    const a = okColor(c.a), b = okColor(c.b), code = String(c.code).replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase(), id = 'k' + code + size, lum = x => parseInt(x.slice(1, 3), 16) * .3 + parseInt(x.slice(3, 5), 16) * .59 + parseInt(x.slice(5, 7), 16) * .11;
    const pat = ['', `<path d="M12 0h7v48h-7zM26 0h7v48h-7z" fill="${b}"/>`, `<path d="M22 0h22v48H22z" fill="${b}"/>`, `<path d="M0 8h44v8H0z" fill="${b}"/>`, `<path d="M0 26 30 0h12L0 38z" fill="${b}"/>`][c.pat | 0] || '';
    return `<svg width="${size}" height="${size * 48 / 44}" viewBox="0 0 44 48" aria-hidden="true"><clipPath id="${id}"><path d="M4 2h36q2 0 2 2v24q0 13-20 19Q2 41 2 28V4q0-2 2-2z"/></clipPath><g clip-path="url(#${id})"><rect width="44" height="48" fill="${a}"/>${pat}<rect y="19" width="44" height="15" fill="${lum(a) > 150 ? '#1c2230' : '#fff'}"/></g><path d="M4 2h36q2 0 2 2v24q0 13-20 19Q2 41 2 28V4q0-2 2-2z" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2.5"/><text x="22" y="31" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="700" font-size="13" fill="${lum(a) > 150 ? '#fff' : '#1c2230'}">${code}</text></svg>`;
  }
  const pic = html => h('span', { html, style: 'display:inline-flex;flex:none' });
  const bar = (v, a = 40, b = 70) => h('span.bar' + (v < a ? '.low' : v < b ? '.mid' : ''), {}, h('i', { style: 'width:' + Math.round(v) + '%' }));
  const btn = (text, on, cls = '', more) => h('button.btn' + cls, { type: 'button', onclick: on, ...more }, text);
  // ✏️ EDIT: tap a dotted word and this is what it says
  const WORDS = { Strength: 'How good somebody is in this position, from 1 to 99. In your first league 40 is normal.', Fitness: 'Below 70 legs get heavy: slower runs, more mistakes. It comes back between matches.', Mood: 'Happy players do a little more on the grass and stay for less money.', Talent: 'How good somebody can still become. The younger, the faster they learn.', Contract: 'The last season somebody is yours. After that they leave for nothing.', 'Goal chance': 'All shots together: how many goals they are normally worth.', Trust: 'What the board thinks of you. Keep your promises and win.', Wage: 'What a player costs on every match day.' };
  const term = (w, t) => h('button.term', { type: 'button', onclick: e => { e.stopPropagation(); GS.toast(WORDS[w]); } }, t || w);
  function dialog(kids, cls) { const d = $('dlg'); d.className = cls || ''; d.replaceChildren(h('button.icon-btn.x', { type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, '✕'), ...[kids].flat(3).filter(Boolean)); if (!d.open) d.showModal(); d.scrollTop = 0; const f = d.querySelector('.primary, .stack button, .pl'); if (f) f.focus({ preventScroll: true }); return d; }
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });

  // ---- saving ----
  const slotKey = i => KEY + '-save-' + i;
  A.save = () => { if (A.S && !A.S._test) GS.store.set(slotKey(set.slot), W.pack(A.S)); GS.store.set(KEY, set); };
  A.read = i => { try { return W.unpack(GS.store.get(slotKey(i), null)); } catch (e) { return null; } };
  A.load = () => { A.S = A.read(set.slot); if (A.S) { set.last = A.S.clubs[0].name; } return A.S; };
  A.change = (why) => { A.save(); A.show(); if (why) GS.toast(why); };

  // ---- the frame ----
  const TABS = [['home', '🏠', 'Home'], ['team', '👥', 'Team'], ['plan', '📋', 'Tactics'], ['market', '🔁', 'Market'], ['league', '🏆', 'League'], ['club', '🏗', 'Club']];
  A.show = tab => {
    if (tab) { A.tab = tab; scrollTo(0, 0); } const S = A.S, c = S.clubs[0]; $('app').hidden = false; $('game').hidden = true; document.body.classList.remove('playing'); document.querySelector('main').classList.add('with-tabs');
    put($('bar'), pic(crest(c, 40)), h('div.who', {}, h('b', {}, c.name), h('small', {}, th(W.place(S)) + ' in the ' + N.LEAGUES[c.lg] + ' · ', h('span' + (S.money < 0 ? '.bad' : ''), {}, money(S.money)))), S.day < 24 && A.tab !== 'home' ? btn('▶ Match', () => MATCHDAY.before(), '.gold') : null);
    const open = S.mail.filter(m => m.done === undefined).length;
    $('tabs').replaceChildren(...TABS.map(([k, i, t]) => h('button' + (A.tab === k ? '.on' : ''), { type: 'button', 'aria-current': A.tab === k ? 'page' : false, onclick: () => { GS.sfx('click'); A.show(k); } }, h('i', { 'aria-hidden': true }, i), t, k === 'home' && open ? h('em', { 'aria-label': open + ' new letters' }, open) : null)));
    const v = $('view'); v.className = ''; const parts = A.tabs[A.tab](S, v); v.replaceChildren(...[parts].flat().filter(Boolean));
  };

  // ---- home ----
  const SKY = { sun: ['☀', 'Sunny'], cloud: ['🌫', 'Cloudy'], rain: ['🌧', 'Rain'], wind: ['💨', 'Windy'], snow: ['❄', 'Snow'], hot: ['🌡', 'Hot'] }; A.SKY = SKY;
  A.tabs.home = (S, v) => {
    v.className = 'two'; if (S.day < 24 && !W.next(S)) W.skip(S); const g = W.next(S), left = h('div.col'), right = h('div.col'), c = S.clubs[0];
    if (g) {
      const f = S.clubs[g.foe], us = Math.round(W.power(S, 0)), they = Math.round(W.power(S, g.foe)), H = g.home ? c : f, T = g.home ? f : c;
      left.append(h('div.box', {}, h('p.muted.small', { style: 'text-align:center' }, g.k === 'C' ? N.CUP + ' · ' + W.CUPNAME[g.rd] : 'Match ' + g.rd + ' of 18 · ' + SKY[g.weather].join(' ') + (g.home ? ' · at home' : ' · away')),
        h('div.duo', {}, h('div', {}, pic(crest(H, 60)), h('b', {}, H.name)), h('div.mid', {}, term('Strength'), h('strong', {}, (g.home ? us : they) + ' : ' + (g.home ? they : us))), h('div', {}, pic(crest(T, 60)), h('b', {}, T.name))),
        btn('▶ To the match', () => MATCHDAY.before(), '.gold.goal-btn', { id: 'goon' })));
    } else left.append(h('div.box', {}, h('h2', {}, 'The season is over'), h('p', {}, 'Let\'s see what the board says.'), btn('▶ To the big day', () => MATCHDAY.seasonEnd(), '.gold.goal-btn', { id: 'goon' })));
    const tip = advice(S, g); left.append(h('div.box.pip', {}, pic(face(77, 46, c.a)), h('div.say', {}, h('b', {}, 'Pip, your assistant'), h('div', {}, tip.t), tip.b ? btn(tip.b, tip.f) : null)));
    const mail = S.mail.filter(m => m.done === undefined); if (mail.length && window.LETTERS) left.append(h('div.box', {}, h('h2', {}, 'Letters'), mail.map(m => LETTERS.row(S, m))));
    if (S.log.length) { const l = S.log[0]; right.append(h('div.box', {}, h('h2', {}, 'Last match'), h('p', {}, h('b', {}, l.t)), l.why.map(x => h('p.small', {}, '• ' + x)))); }
    right.append(h('div.box', {}, h('h2', {}, N.LEAGUES[c.lg]), tableOf(S, c.lg, true), h('div.row', { style: 'margin-top:10px' }, btn('Whole table', () => A.show('league')))));
    return [left, right];
  };
  function advice(S, g) {   // the one thing that helps most right now
    const xi = S.xi.map(id => W.get(S, id)).filter(Boolean), l = W.squad(S), nm = p => W.who(p).f; const auto = () => { W.auto(S); A.change('Pip picked the best team for today'); };
    if (!g) return { t: 'What a year! Come on, everybody is waiting in the club house.' };
    if (S.xi.some(id => id < 0) || xi.length < 11) return { t: 'We don\'t have eleven people on the list. Shall I fill the gaps?', b: 'Yes, please', f: auto };
    const tired = xi.filter(p => p.fit < 74), pick = MATCH.pick(l.map(p => ({ ...p, out: !W.fine(p) })), S.form), better = pick.xi.map(i => l[i]).filter(p => p && !S.xi.includes(p.id));
    if (S.played === 0) return { t: 'Welcome, boss! I\'ve picked a team for our first match. Just press the golden button. You\'ll see everything from above.' };
    if (tired.length > 1 && better.length) return { t: nm(tired[0]) + ' and ' + (tired.length === 2 ? nm(tired[1]) : (tired.length - 1) + ' others') + ' still have heavy legs. ' + nm(better[0]) + ' is fresh. Shall I change the team?', b: 'Yes, change it', f: auto };
    const end = l.filter(p => p.y === S.season).sort((a, b) => W.rate(b) - W.rate(a))[0]; if (S.day > 9 && end && W.rate(end) > W.power(S, 0) - 4) return { t: 'The contract of ' + W.nm(end) + ' ends this season. Do we want to keep them?', b: 'Talk to ' + nm(end), f: () => A.player(end) };
    if (better.length > 1) return { t: 'I think ' + nm(better[0]) + ' should play today. Shall I pick the strongest team?', b: 'Yes, pick it', f: auto };
    if (!S.job && window.STADIUM) { const k = STADIUM.idea(S); if (k) return { t: 'We have some money left. A builder is free: ' + W.BUILD[k].name + ' for ' + money(W.BUILD[k].cost[S.build[k]]) + '?', b: 'Show me', f: () => A.show('club') }; }
    const st = S.clubs[g.foe].st, hint = WHY.against[st]; if (hint && S.plan !== hint[1]) return { t: S.clubs[g.foe].name + ' ' + hint[0], b: 'Use "' + MATCH.PLANS[hint[1]].name + '"', f: () => { S.plan = hint[1]; S.tac = { ...MATCH.PLANS[hint[1]] }; A.change('New plan: ' + MATCH.PLANS[hint[1]].name); } };
    return { t: ['Everybody is fit and in a good mood. Let\'s go!', 'The grass is ready, the tea is hot. Let\'s play!', 'I counted the balls twice. We can start.', 'Our goat Penalty ate a corner flag. Apart from that, all is well.'][(S.day + S.season) % 4] };
  }
  const tableOf = (S, lg, few) => {
    const t = W.table(S, lg), me = t.findIndex(x => x.i === 0), from = few && me >= 0 ? Math.max(0, Math.min(5, me - 2)) : 0;
    return h('table.t', {}, h('caption', { style: 'position:absolute;clip-path:inset(50%);height:1px;overflow:hidden' }, N.LEAGUES[lg]), h('thead', {}, h('tr', {}, ...['#', 'Club', 'P', few ? null : 'W', few ? null : 'D', few ? null : 'L', '+/−', 'Pts'].filter(Boolean).map((x, i) => h('th' + (i < 2 ? '.l' : ''), { scope: 'col' }, x)))),
      h('tbody', {}, t.map((x, k) => few && (k < from || k > from + 4) ? null : h('tr' + (x.i ? '' : '.me') + (k < 2 && lg ? '.up' : k > 7 && lg < 3 ? '.down' : ''), {}, h('td.l', {}, k + 1), h('td.l.nm', {}, x.c.name), h('td', {}, x.p), few ? null : [h('td', {}, x.w), h('td', {}, x.d), h('td', {}, x.l)], h('td', {}, (x.f - x.a > 0 ? '+' : '') + (x.f - x.a)), h('td', {}, h('b', {}, x.pts))))));
  };

  // ---- league ----
  let lgView = -1;
  A.tabs.league = (S, v) => {
    v.className = 'two'; const lg = lgView < 0 ? S.clubs[0].lg : lgView, c = i => S.clubs[i], day = S.day - 1;
    const seg = h('div.seg', { role: 'group', 'aria-label': 'League' }, [0, 1, 2, 3].map(i => h('button' + (i === lg ? '.on' : ''), { type: 'button', 'aria-pressed': i === lg, onclick: () => { lgView = i; A.show(); } }, N.LEAGUES[i].split(' ')[0])));
    const best = S.pl.filter(p => p.c >= 0 && c(p.c).lg === lg && p.g).sort((a, b) => b.g - a.g || b.as - a.as || a.id - b.id).slice(0, 8);
    const res = (S.res[day] || []).filter(r => W.CAL[day] === 'C' || c(r[0]).lg === lg).slice(0, 16), q = S.cup;
    return [h('div.box', {}, h('h2', {}, N.LEAGUES[lg]), seg, h('div', { style: 'height:8px' }), tableOf(S, lg), h('p.muted.small', { style: 'margin-top:8px' }, lg ? 'The first two go up' : 'The first one is champion', lg < 3 ? ', the last two go down.' : '. Nobody goes down from here.')),
      h('div.col', {}, h('div.box', {}, h('h2', {}, 'Last results'), res.length ? h('table.t', {}, h('tbody', {}, res.map(r => h('tr' + (r[0] && r[1] ? '' : '.me'), {}, h('td.l.nm', {}, c(r[0]).name), h('td', { style: 'text-align:center;white-space:nowrap' }, r[2] + ' : ' + r[3] + (r[4] ? ' *' : '')), h('td.nm', {}, c(r[1]).name)))), res.some(r => r[4]) ? h('caption', { style: 'caption-side:bottom;font-size:13px;color:var(--muted)' }, '* decided by penalties') : null) : h('p.muted', {}, 'The first matches are today.')),
        h('div.box', {}, h('h2', {}, 'Most goals'), best.length ? h('table.t', {}, h('tbody', {}, best.map((p, i) => h('tr' + (p.c ? '' : '.me'), {}, h('td.l', {}, i + 1), h('td.l.nm', {}, W.nm(p) + ' · ' + c(p.c).name), h('td', {}, h('b', {}, p.g)))))) : h('p.muted', {}, 'No goals yet.')),
        h('div.box', {}, h('h2', {}, N.CUP), h('p', {}, q.won !== undefined ? (q.won ? c(q.won).name + ' won the cup.' : 'You won the cup!') : q.out >= 0 ? 'You were out in: ' + W.CUPNAME[q.out].toLowerCase() + '. ' + q.in.length + ' clubs are left.' : 'You\'re still in! Next: ' + W.CUPNAME[q.r].toLowerCase() + '.'), h('p.muted.small', {}, 'Small clubs play at home, and one match decides.')))];
  };

  // ---- the team ----
  const moodIcon = m => m >= 62 ? '🙂' : m >= 40 ? '😕' : '😡', moodWord = m => m >= 75 ? 'very happy' : m >= 62 ? 'happy' : m >= 40 ? 'so-so' : m >= 22 ? 'unhappy' : 'angry';
  A.row = (S, p, o = {}) => { const s = Math.max(1, Math.round(W.rate(p, o.role))); return h('button.pl' + (o.sel ? '.sel' : ''), { type: 'button', onclick: o.on || (() => A.player(p)), 'aria-label': W.nm(p) + ', ' + W.POS[p.pos] + ', strength ' + s + ', fitness ' + Math.round(p.fit) + ', ' + moodWord(p.mood) }, h('span.pos.' + (o.role || p.pos), {}, o.role || p.pos), pic(face(p.n, 36, p.c === 0 ? S.clubs[0].a : p.c > 0 ? S.clubs[p.c].a : '#8a93a3', p.mood < 40)), h('span.n', {}, W.nm(p), h('small', {}, o.note || (p.hurt ? 'Hurt for ' + p.hurt + (p.hurt > 1 ? ' matches' : ' match') : p.ban ? 'Not allowed to play today' : p.age + ' years · ' + moodIcon(p.mood) + ' ' + moodWord(p.mood)))), h('span.s', {}, s), o.end || bar(p.fit, 60, 78)); };
  A.legend = () => h('p.muted.small', {}, Object.entries(W.POS).map(([k, t]) => k + ' ' + t.toLowerCase()).join(' · '));
  A.tabs.team = (S, v) => {
    v.className = 'two'; const l = W.squad(S), on = S.xi.map(id => W.get(S, id)), bench = S.bench.map(id => W.get(S, id)).filter(Boolean), rest = l.filter(p => !S.xi.includes(p.id) && !S.bench.includes(p.id)).sort((a, b) => W.rate(b) - W.rate(a)), role = k => MATCH.roleAt(S.form[k].x, S.form[k].y);
    const T = W.TRAIN, seg = (vals, cur, f, lab) => h('div.seg', { role: 'group', 'aria-label': lab }, vals.map(([k, t]) => h('button' + (k === cur ? '.on' : ''), { type: 'button', 'aria-pressed': k === cur, onclick: () => { f(k); A.change(); } }, t)));
    return [h('div.box', {}, h('h2', {}, 'Playing today'), h('p.muted.small', {}, 'Tap somebody to see more, swap or talk. The number is ', term('Strength', 'strength'), ', the bar is ', term('Fitness', 'fitness'), '.'), A.legend(), on.map((p, k) => p ? A.row(S, p, { role: role(k) }) : h('p.bad', {}, 'Nobody for ' + W.POS[role(k)])), h('h3', {}, 'On the bench'), bench.map(p => A.row(S, p)), rest.length ? h('h3', {}, 'Not today') : null, rest.map(p => A.row(S, p))),
      h('div.col', {}, h('div.box', {}, h('h2', {}, 'Pip helps'), h('p', {}, h('label.toggle', { style: 'display:flex;align-items:center;gap:9px' }, h('input', { type: 'checkbox', checked: S.helper !== 0, onchange: e => { S.helper = e.target.checked ? 1 : 0; A.change(S.helper ? 'Pip picks the team before every match' : 'You pick the team yourself now'); } }), ' Pip picks the team and changes tired players')), btn('Pick the strongest team now', () => { W.auto(S); A.change('Done!'); })),
        h('div.box', {}, h('h2', {}, 'Training until the next match'), h('div.picks', { style: 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px' }, Object.keys(T).map(k => h('button' + (S.focus === k ? '.on' : ''), { type: 'button', 'aria-pressed': S.focus === k, style: 'min-height:44px', onclick: () => { S.focus = k; A.change(); } }, T[k][0]))), h('h3', {}, 'How hard?'), seg([[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], S.hard, k => { S.hard = k; }, 'How hard'), h('p.muted.small', { style: 'margin-top:8px' }, S.focus === 'rest' ? 'Legs and moods get better, but nobody learns much.' : ['They learn slowly but stay fresh.', 'A good mix.', 'They learn faster, but get tired and grumpy.'][S.hard])),
        h('div.box', {}, h('h2', {}, 'All together'), h('p', {}, l.length + ' players, on average ' + (l.reduce((s, p) => s + p.age, 0) / l.length).toFixed(1) + ' years old. ', term('Wage', 'Wages'), ': ' + money(l.reduce((s, p) => s + p.w, 0)) + ' per match day.')))];
  };
  const stars = p => { const n = W.clamp(Math.round((p.pot - 26) / 6.4), 1, 10) / 2; return '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(n)); }; A.stars = stars;
  A.skills = (p, lv = W.power(A.S, 0)) => h('div.skills', {}, W.ATT.map((t, k) => (k === 8) === (p.pos === 'GK') || (k < 8 && p.pos !== 'GK') || [2, 5, 7].includes(k) ? [h('span', {}, t), bar(p.a[k], lv - 9, lv + 1), h('b', {}, Math.round(p.a[k]))] : null));
  A.player = p => {   // everything about one of your players
    const S = A.S, me = p.c === 0, c = W.CHAR[p.ch], pal = p.pal >= 0 && W.get(S, p.pal), foe = p.foe >= 0 && W.get(S, p.foe), inXi = S.xi.includes(p.id);
    if (!me) return A.deal ? A.deal(p) : null; const ex = S.extra.includes(p.id);
    dialog([h('div.top', {}, pic(face(p.n, 64, S.clubs[0].a, p.mood < 40)), h('div', {}, h('h2', {}, W.nm(p)), h('div', {}, h('span.pos.' + p.pos, {}, p.pos), ' ' + W.POS[p.pos] + ', ' + p.age + ' · No. ' + p.no))),
      h('p', {}, term('Strength'), ' ', h('b', {}, Math.round(W.rate(p))), ' · ', term('Talent'), ' ', h('span', { 'aria-label': 'about ' + Math.round(p.pot) }, stars(p)), ' · ', term('Mood'), ' ' + moodIcon(p.mood) + ' ' + moodWord(p.mood)),
      h('p', {}, h('b', {}, c[0] + '. '), c[1], pal ? ' Best friend: ' + W.nm(pal) + '.' : '', foe ? ' Doesn\'t get along with ' + W.nm(foe) + '.' : ''), A.skills(p),
      h('p.small', {}, 'This season: ' + p.ap + ' matches, ' + p.g + ' goals, ' + p.as + ' assists' + (p.ap ? ', average mark ' + (p.ms / p.ap).toFixed(1) : '') + '.'), h('p.small', {}, term('Contract'), ' until the end of season ' + p.y + (p.y === S.season ? ' (this one!)' : '') + ' · ', term('Wage'), ' ' + money(p.w) + ' · worth about ' + money(W.value(p))),
      h('div.stack', {}, btn(inXi ? '🔁 Swap with somebody' : '🔁 Put into the team', () => A.swap(p)), btn('📝 Talk about a new contract', () => A.renew && A.renew(p)), btn((ex ? '✓ ' : '') + 'Extra lessons (learns faster, more tired)', () => { if (ex) S.extra = S.extra.filter(i => i !== p.id); else if (S.extra.length >= 3) return GS.toast('Only 3 players can get extra lessons'); else S.extra.push(p.id); A.change(); A.player(p); }), btn(p.list ? '✕ No longer for sale' : '🏷 Tell others: for sale', () => { p.list = p.list ? 0 : 1; if (p.list) p.mood = Math.max(5, p.mood - 6); A.change(p.list ? 'Other clubs know now. Offers come by letter.' : 'Not for sale any more'); A.player(p); }))]);
  };
  A.swap = p => { const S = A.S, k = S.xi.indexOf(p.id), role = k >= 0 ? MATCH.roleAt(S.form[k].x, S.form[k].y) : null, l = (k >= 0 ? W.squad(S).filter(q => !S.xi.includes(q.id) && W.fine(q) && (q.pos === 'GK') === (role === 'GK')).sort((a, b) => W.rate(b, role) - W.rate(a, role)) : S.xi.map(id => W.get(S, id)).filter(q => q && (q.pos === 'GK') === (p.pos === 'GK')));
    if (k < 0 && !W.fine(p)) return GS.toast(W.who(p).f + ' can\'t play today'); dialog([h('h2', {}, k >= 0 ? 'Who plays instead of ' + W.nm(p) + '?' : 'Who makes room for ' + W.nm(p) + '?'), l.map(q => { const kk = k >= 0 ? k : S.xi.indexOf(q.id), r = MATCH.roleAt(S.form[kk].x, S.form[kk].y); return A.row(S, q, { role: r, on: () => { const inn = k >= 0 ? q : p, out = k >= 0 ? p : q; S.xi[kk] = inn.id; S.bench = S.bench.filter(i => i !== inn.id); if (W.fine(out)) S.bench.unshift(out.id); S.bench.length = Math.min(7, S.bench.length); W.auto(S, true); $('dlg').close(); const was = S.helper; S.helper = 0; A.change(W.who(inn).f + ' plays for ' + W.who(out).f + (was !== 0 ? '. From now on you pick the team' : '')); } }); })]); };
  Object.assign(A, { h, put, $, money, th, face, crest, pic, bar, btn, term, dialog, moodWord, moodIcon, tableOf, okColor }); return A;
})();
