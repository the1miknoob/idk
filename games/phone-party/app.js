'use strict';
// What all games share: the people, the stars of the evening, the screens, handing the phone over, timers, points.
const $ = s => document.querySelector(s);
// ✏️ EDIT: how many can play, and which cards belong to which level
const MIN_PEOPLE = 2, MAX_PEOPLE = 12, LEVELS = { kids: ['Kids', [1]], mix: ['Everyone', [1, 2]], clever: ['Clever', [2, 3]] };
const GAMES = {}, KEY = 'phone-party', TAGS = { all: 'All', bus: 'On a bus', loud: 'Loud', draw: 'Drawing', quick: 'Quick' };

// Builds a piece of the page. Texts always go in as text, never as HTML (names and own cards come from people)
function h(sel, attrs, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
  kids.flat(9).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); }); return e;
}
const art = (svg, cls = '') => { const e = h('div.art' + (cls ? '.' + cls : '')); e.innerHTML = svg; return e; }; // only for our own pictures from art.js
const btn = (text, fn, cls = '', attrs = {}) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: fn, ...attrs }, text);
const P = (text, cls) => h('p' + (cls ? '.' + cls : ''), null, text), H = text => h('h2', null, text), HUGE = (text, max = 96, part = .4) => h('div.huge', { 'data-max': max, 'data-h': part }, text);

// ---- What is saved. Broken or old data never stops the page ----
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, ownKinds = ['words', 'likely', 'rather', 'truth', 'dare', 'hands', 'splash', 'three', 'sync', 'scenes'];
let S = (() => {
  const s = obj(GS.store.get(KEY, {})), str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  let people = (Array.isArray(s.people) ? s.people : []).filter(p => p && Number.isInteger(p.i)).slice(0, MAX_PEOPLE).map(p => ({ i: p.i, n: str(p.n, 14), k: Math.abs(p.k | 0) % 12 }));
  people = people.filter((p, i) => people.findIndex(q => q.i === p.i) === i); if (people.length < MIN_PEOPLE) people = [0, 1, 2, 3].map(i => ({ i: i + 1, n: '', k: [0, 6, 2, 4][i] }));
  const own = {}; ownKinds.forEach(k => { own[k] = (Array.isArray(obj(s.own)[k]) ? s.own[k] : []).filter(t => typeof t === 'string' && t.trim()).slice(0, 300).map(t => t.slice(0, 160)); });
  const num = o => Object.fromEntries(Object.entries(obj(o)).filter(([, v]) => Number.isFinite(v))), count = {}; Object.keys(obj(s.count)).forEach(k => { count[k] = num(s.count[k]); });
  return { v: 1, people, next: Math.max(1, ...people.map(p => p.i)) + 1, lv: s.lv in LEVELS ? s.lv : 'mix', stars: num(s.stars), games: (Array.isArray(s.games) ? s.games : []).slice(-60), used: num(s.used), own, opt: obj(s.opt), count, done: num(s.done), day: obj(s.day), tot: Object.fromEntries(Object.entries(obj(s.tot)).map(([k, v]) => [k, num(v)])), both: !!s.both, now: s.now && Array.isArray(s.now.ids) ? s.now : null };
})();
const save = () => GS.store.set(KEY, S);
const person = id => S.people.find(p => p.i === +id), name = id => { const i = S.people.findIndex(p => p.i === +id); return i < 0 ? 'Somebody' : S.people[i].n || 'Player ' + (i + 1); };
const color = id => Art.LOOKS[person(id) ? person(id).k : 0][0], face = (id, mood = 'happy') => Art.face(person(id) ? person(id).k : 0, mood);
const list = ids => ids.map(name).join(ids.length > 2 ? ', ' : ' and ');
const levels = () => LEVELS[S.lv][1], tally = k => S.count[k] = S.count[k] || {};

// ---- Cards: nothing comes twice in one evening ----
function deal(cards, own = [], n = 1) {
  const r = Rules.draw(cards, S.used, n, Math.random, own); if (r.again) GS.toast('You have seen all of these. They start again.', 2600);
  save(); return n === 1 ? r.cards[0] : r.cards;
}
const split = t => { const [a, b] = t.split(/\s*\|\s*|\s+or\s+/i); return { a, b: b || 'the opposite' }; };
const own = kind => S.own[kind].map(t => ({ t, own: 1, ...(kind === 'rather' ? split(t) : {}) }));
const card = kind => deal(Cards.list(kind, levels()), own(kind));

// ---- Time: all timers stop during a pause, when the page is hidden, and when the next screen comes ----
let clocks = [], held = false, last = 0, speed = 1; // speed: only for tests
setInterval(() => {
  const t = performance.now(), dt = Math.min(.3, (t - last) / 1000) * speed; last = t; if (held || !clocks.length || document.hidden) return;
  for (const c of [...clocks]) { if (c.off || c.wait) continue; c.left -= dt; if (c.tick) c.tick(Math.max(0, c.left), c); if (c.left <= 0 && !c.off) { c.off = true; clocks = clocks.filter(x => x !== c); c.end(); } }
}, 50);
const clock = (sec, end, tick) => { const c = { left: sec, all: sec, end, tick }; clocks.push(c); return c; };
const later = (ms, fn) => clock(ms / 1000, fn), stop = c => { if (c) { c.off = true; clocks = clocks.filter(x => x !== c); } };
// A timer with the bar on top. The last five seconds tick
function timer(sec, end, quiet) {
  let shown = -1; const bar = $('#p-time'); bar.hidden = false; bar.classList.remove('low');
  const show = left => { bar.firstElementChild.style.width = 100 * left / c.all + '%'; const s = Math.ceil(left); if (s !== shown) { shown = s; $('#p-right').textContent = s > 99 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s; if (s <= 5) bar.classList.add('low'); if (s <= 5 && s > 0 && !quiet) GS.tone(s % 2 ? 620 : 500, .06, 'square', .05); } };
  const c = clock(sec, () => { show(0); end(); }, show); show(sec); return c;
}
const snd = { pass: () => GS.tone(300, .16, 'sine', .1, 0, 620), beep: hi => GS.tone(hi ? 880 : 440, hi ? .3 : .12, 'triangle', .16), yes: () => GS.sfx('pop'), no: () => GS.tone(240, .16, 'triangle', .14, 0, 170), drum: s => { for (let i = 0; i < s * 16; i++) GS.tone(95 + (i % 2) * 18, .06, 'triangle', .05 + .09 * i / (s * 16), i / 16); }, boo: () => [330, 294, 247].forEach((f, i) => GS.tone(f, .24, 'triangle', .13, i * .2)) };

// ---- Screens ----
let run = null, screenNo = 0, byKey = false; // the ring around the main key only shows for people who play with a keyboard
addEventListener('keydown', () => { byKey = true; }, true); addEventListener('pointerdown', () => { byKey = false; }, true);
function fit(e) { // makes big words as big as they can be
  const top = +e.dataset.max, room = +e.dataset.h * Math.min(innerHeight, 1000); let lo = 17, hi = top;
  for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; e.style.fontSize = m + 'px'; if (e.scrollWidth <= e.clientWidth + 1 && e.offsetHeight <= room) lo = m; else hi = m; }
  e.style.fontSize = Math.floor(lo) + 'px';
}
const fitAll = () => document.querySelectorAll('#play .huge').forEach(fit);
addEventListener('resize', fitAll);
// One screen: what is in the middle, which buttons are below. `both` is a text that people on the other side of the table can also read
function screen({ body = [], foot = [], tint = null, cls = '', title, both, keep }) {
  const p = $('#play'), b = $('#p-body'), f = $('#p-foot'); screenNo++; since = performance.now();
  if (!keep) { clocks = []; $('#p-time').hidden = true; $('#p-right').textContent = ''; } else clocks = clocks.filter(c => c === keep);
  p.className = 'on ' + (tint ? 'tint ' : '') + cls + (GS.calm() ? ' calm' : ''); p.style.setProperty('--p', tint || ''); if (title != null) $('#p-name').textContent = title;
  const kids = [both && S.both ? h('div.flip', { 'aria-hidden': 'true' }, HUGE(both, 60, .2)) : null, body].flat(9).filter(Boolean);
  b.replaceChildren(...kids); f.replaceChildren(...[foot].flat(9).filter(Boolean)); b.scrollTop = 0; b.tabIndex = b.scrollHeight > b.clientHeight + 4 ? 0 : -1; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  if (both) $('#p-right').replaceChildren(h('button.icon-btn', { 'aria-label': 'Show the question to both sides of the table', title: 'For both sides of the table', 'aria-pressed': String(S.both), onclick: () => { S.both = !S.both; save(); screen({ body, foot, tint, cls, title, both }); } }, '⇅'));
  fitAll(); const main = f.querySelector('.primary:not(.ghost),.gold') || b.querySelector('.f-btn,.two button,.words .btn,.thumbs button') || f.querySelector('.btn:not(.ghost)') || b.querySelector('button'); (byKey && main ? main : b).focus({ preventScroll: true }); return screenNo;
}
// Two quick taps must not press a key of the next screen by accident
let since = 0; $('#play').addEventListener('click', e => { if (e.detail && performance.now() - since < 260) { e.preventDefault(); e.stopPropagation(); } }, true);
const round = () => run ? GAMES[run.id].name + (run.round ? ' · round ' + (run.round + 1) : '') : '';

// The phone changes hands. Only the name shows. The secret is there only while the big key is held down
function secretTo(id, secret, done, isLast) {
  let seen = 0, up = 0; const n = name(id), box = h('div.who');
  const cover = again => box.replaceChildren(art(face(id, 'sleep')), P(again ? 'Hidden again. Look as often as you like,' : 'Give the phone to'), HUGE(again ? n : n, 84, .22), P(again ? (isLast ? 'then put the phone in the middle.' : 'then pass the phone on.') : 'Everybody else looks away.'));
  const show = e => { if (up) return; up = performance.now(); box.replaceChildren(secret()); fitAll(); key.classList.add('go'); };
  const hide = () => { if (!up) return; seen += performance.now() - up; up = 0; key.classList.remove('go'); cover(true); fitAll(); if (seen > 200) next.classList.remove('ghost'); };
  const key = btn('👁 Hold to look', null, 'wide tall hold'), next = btn(isLast ? 'All done ✓' : 'Hide and pass on →', () => { hide(); snd.pass(); done(); }, 'primary wide ghost');
  key.onpointerdown = e => { e.preventDefault(); try { key.setPointerCapture(e.pointerId); } catch (x) {} show(); }; key.onpointerup = key.onpointercancel = key.onlostpointercapture = hide; key.oncontextmenu = e => e.preventDefault();
  key.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(); } }; key.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hide(); } }; key.onblur = hide;
  key.onclick = e => { if (e.detail === 0 && !e.pointerType) up ? hide() : show(); }; // for screen readers: one tap shows it, the next one hides it
  cover(); screen({ tint: color(id), body: box, foot: [key, next], title: round() }); hideNow = hide; GS.say(`Give the phone to ${n}.`);
}
let hideNow = null; // when the page is hidden, a secret disappears at once
document.addEventListener('visibilitychange', () => { if (document.hidden && hideNow) hideNow(); });
const secretCard = (small, big, note) => h('div.paper', null, h('span.tag', null, small), HUGE(big, 74, .24), P(note, 'muted'));
// For secrets where you have to tap something: hold a moment to open, so nobody opens it by accident
function openFor(id, note, open, label) {
  const n = name(id), key = btn(label || `🔓 I’m ${n}. Hold to open`, null, 'wide tall hold primary'); let t = null; const no = screenNo + 1;
  const go = () => { if (screenNo !== no) return; hideNow = null; snd.pass(); open(); }, off = () => { clearTimeout(t); key.classList.remove('go'); };
  key.onpointerdown = e => { e.preventDefault(); try { key.setPointerCapture(e.pointerId); } catch (x) {} key.classList.add('go'); clearTimeout(t); t = setTimeout(go, 450); }; key.onpointerup = key.onpointercancel = key.onlostpointercapture = off; key.oncontextmenu = e => e.preventDefault(); key.onclick = e => { if (e.detail === 0) go(); };
  screen({ tint: color(id), body: h('div.who', null, art(face(id, 'sleep')), P('Give the phone to'), HUGE(n, 84, .22), P(note)), foot: key, title: round() }); GS.say(`Give the phone to ${n}. ${note}`);
}
// The faces of the people as buttons. With `multi` you can choose several
function faces(ids, pick, { multi, on = [], mood } = {}) {
  const n = ids.length, set = new Set(on), across = innerWidth > 560 ? Math.min(6, n) : n > 9 ? 4 : n === 4 ? 2 : Math.min(3, n), box = h('div.faces' + (n > 9 ? '.many' : ''), { style: `--n:${across};--l:${Math.min(n > 6 ? 7 : 5, n)}` });
  box.append(...ids.map(id => { const b = h('button.f-btn', { type: 'button', 'aria-pressed': multi ? String(set.has(id)) : null }, art(face(id, mood)), h('span', null, name(id))); b.classList.toggle('on', set.has(id)); b.onclick = () => { if (!multi) return pick(id); set.has(id) ? set.delete(id) : set.add(id); b.classList.toggle('on', set.has(id)); b.setAttribute('aria-pressed', set.has(id)); GS.sfx('click'); pick([...set]); }; return b; })); return box;
}
// 3, 2, 1 … and then all of you point, show or shout at the same time
function countdown(then, words = ['3', '2', '1', 'Point!'], tint = null) {
  let i = 0; const step = () => { const lastOne = i === words.length - 1; screen({ tint, cls: 'solo', body: h('div.huge', { 'data-max': 260, 'data-h': .5 }, words[i]), title: round() }); snd.beep(lastOne); GS.say(words[i]); if (++i < words.length) later(i === 1 && words[0].length > 2 ? 1900 : 750, step); else later(1100, then); }; step();
}
// A little drum roll before the truth comes out
function suspense(text, then, id) { screen({ cls: 'solo', body: [id ? art(face(id, 'think'), 'mid') : null, HUGE(text, 60, .3)], title: round() }); snd.drum(GS.calm() ? .6 : 1.5); later(GS.calm() ? 700 : 1700, then); }
// Who got the most fingers? `none` is the way out for a tie
function vote({ title, text, ids = run.ids, none = 'It’s a tie', pick }) { screen({ body: [H(title), text ? P(text, 'muted') : null, faces(ids, pick)], foot: none ? btn(none, () => pick(null)) : [], title: round() }); }

// ---- Points and stars ----
function board(pts, plus = {}) {
  const ids = Object.keys(pts).filter(person).sort((a, b) => pts[b] - pts[a]), top = Math.max(1, ...ids.map(i => pts[i]));
  return h('div.board', null, ids.map(i => h('div', { style: `--c:${color(i)}` }, art(face(i)), h('span.b', null, h('i', { style: `width:${100 * pts[i] / top}%` }), h('span', null, name(i))), h('em', null, plus[i] ? h('small', null, `+${plus[i]} `) : null, String(pts[i])))));
}
// The end of a round: show the points, then go on or stop. The group decides when it has had enough
function roundEnd({ title, text, node, pts = {}, next, label = 'Next round' }) {
  Object.keys(pts).forEach(i => { run.pts[i] = (run.pts[i] || 0) + pts[i]; }); run.round++; hideNow = null; remember();
  screen({ body: [H(title), text ? P(text) : null, node, board(run.pts, pts)], foot: [btn('Finish', finish), btn(label, next, 'primary')], title: GAMES[run.id].name }); GS.say(title + '. ' + (text || ''));
}
const remember = () => { S.now = { id: run.id, ids: run.ids, pts: run.pts, round: run.round, at: Date.now() }; save(); };
function finish() {
  const g = GAMES[run.id], st = Rules.stars(run.pts), ids = Object.keys(run.pts).filter(person).sort((a, b) => run.pts[b] - run.pts[a]), best = ids.filter(i => st[i] === 3), id = run.id;
  ids.forEach(i => { S.stars[i] = (S.stars[i] || 0) + (st[i] || 0); }); S.games.push({ id, at: Date.now() }); const sum = S.tot[id] = S.tot[id] || {}; ids.forEach(i => { sum[i] = (sum[i] || 0) + run.pts[i]; }); S.done[id] = (S.done[id] || 0) + 1; S.now = null;
  const today = new Date().toDateString(); S.day = S.day.d === today ? { d: today, n: (S.day.n || 0) + 1 } : { d: today, n: 1 }; save(); GS.result('phone-party-done', S.day.n);
  const show = best.length > 3 ? ids.slice(0, 3) : ids.filter(i => st[i]).slice(0, 3), order = show.length === 3 ? [show[1], show[0], show[2]] : show;
  screen({ title: g.name, body: [H(!best.length ? 'What a game!' : best.length > 3 ? 'So many winners!' : best.length > 1 ? `${list(best)} win!` : `${name(best[0])} wins!`),
    h('div.podium', null, order.map(i => h('div', { style: `--c:${color(i)}` }, art(face(i, st[i] === 3 ? 'laugh' : 'happy')), h('b', null, name(i)), h('i', { style: `height:${[0, 46, 66, 92][st[i] || 0] * Math.min(1, innerHeight / 700)}px` }, '★'.repeat(st[i] || 0))))),
    P('Stars tonight', 'muted'), board(Object.fromEntries(run.ids.map(i => [i, S.stars[i] || 0])), st)], foot: [btn('↻ Again', () => play(id, true)), btn('Next game', leave, 'primary')] });
  run = null; GS.sfx('win'); GS.confetti(110); GS.say(best.length ? list(best) + ' won.' : 'The game is over.');
}

// ---- Starting and leaving ----
let awake = null; const stayOn = async on => { try { if (on && !awake) awake = await navigator.wakeLock.request('screen'); else if (!on && awake) { awake.release(); awake = null; } } catch (e) {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('playing')) { awake = null; stayOn(true); } });
function enter() { if (document.body.classList.contains('playing')) return; document.body.classList.add('playing'); $('main').inert = true; $('#play').classList.add('on'); history.pushState({ party: 1 }, ''); stayOn(true); }
function leave(fromBack) { run = null; hideNow = null; clocks = []; screenNo++; $('#play').className = ''; document.body.classList.remove('playing'); $('main').inert = false; stayOn(false); if (fromBack !== true && history.state && history.state.party) { quietBack = true; history.back(); } lobby(); const t = lastTile && document.querySelector(`[data-game="${lastTile}"]`); if (t) t.focus({ preventScroll: true }); }
let quietBack = false, lastTile = null;
addEventListener('popstate', () => { if (quietBack) { quietBack = false; return; } if (!document.body.classList.contains('playing')) return; if (!run || !run.started) return leave(true); history.pushState({ party: 1 }, ''); pause(); });
const opt = (id, o) => { const v = obj(S.opt[id])[o.id]; return o.picks.some(p => p[0] === v) ? v : o.def; };
const seg = (name2, picks, now, pick) => h('div', null, name2 ? h('span', null, name2) : null, h('div.seg', { role: 'group', 'aria-label': name2 || 'Choose' }, picks.map(([v, label]) => h('button' + (v === now ? '.on' : ''), { type: 'button', 'aria-pressed': String(v === now), onclick: e => { [...e.currentTarget.parentNode.children].forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); e.currentTarget.classList.add('on'); e.currentTarget.setAttribute('aria-pressed', 'true'); GS.sfx('click'); pick(v); } }, label))));
// The card before a game: one picture, one line, the few things you can choose
function openGame(id) {
  const g = GAMES[id], n = S.people.length, few = n < g.min; lastTile = id; enter(); run = null;
  const step = d => { setCount(S.people.length + d); openGame(id); };
  screen({ title: 'Phone Party', body: [art(Art.pic(id), 'intro'), H(g.name), P(g.line), h('div.opts', null,
    h('div', null, btn('➖', () => step(-1), '', { 'aria-label': 'One person less' }), h('b', { style: 'min-width:5.4em' }, n + ' people'), btn('➕', () => step(1), '', { 'aria-label': 'One person more' })),
    few ? h('span.need', null, `This game needs at least ${g.min} people.`) : null, (g.opts || []).filter(o => !o.when || o.when(n)).map(o => seg(o.name, o.picks, opt(id, o), v => { S.opt[id] = { ...obj(S.opt[id]), [o.id]: v }; save(); })),
    g.cards === false ? null : seg('Cards', Object.entries(LEVELS).map(([k, v]) => [k, v[0]]), S.lv, v => { S.lv = v; save(); }))],
  foot: [btn('← All games', leave), few ? btn(`➕ ${g.min} people`, () => { setCount(g.min); openGame(id); }, 'gold') : btn('▶ Play', () => play(id), 'gold')] });
}
function play(id, again, old) {
  const g = GAMES[id]; enter(); if (S.people.length < g.min) return openGame(id); lastTile = id;
  run = { id, ids: old ? old.ids : S.people.map(p => p.i), pts: old ? old.pts : {}, round: old ? old.round : 0, opt: Object.fromEntries((g.opts || []).map(o => [o.id, opt(id, o)])), started: true };
  run.ids.forEach(i => { run.pts[i] = run.pts[i] || 0; }); run.turn = Rules.int(run.ids.length); if (!old) { GS.played('phone-party'); GS.sfx('click'); } g.play(run);
}
const nextUp = () => run.ids[run.turn++ % run.ids.length]; // around the table, everybody equally often

// ---- Pause: Esc, P or the key on the top left ----
function pause() {
  const d = $('#dlg'); if (d.open || !document.body.classList.contains('playing')) return; if (hideNow) hideNow(); if (!run) return leave(); held = true; const g = GAMES[run.id];
  d.replaceChildren(h('h2', null, g.name), art(Art.pic(run.id), 'intro'), ...g.how.map(t => P(t)), h('div.list', null, btn('▶ Go on', () => d.close(), 'primary'), run.round ? btn('🏆 Finish and give out stars', () => { d.close(); finish(); }) : null, btn('✕ Stop this game', () => { S.now = null; save(); d.close(); leave(); }))); d.showModal();
}
$('#dlg').addEventListener('close', () => { held = false; });
$('#b-pause').onclick = pause;
addEventListener('keydown', e => {
  if (!document.body.classList.contains('playing') || $('#dlg').open || e.target.matches('input,textarea')) return;
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); return pause(); }
  const b = [...document.querySelectorAll('#play [data-key]')].find(x => x.dataset.key === e.key && !x.disabled); if (b) { e.preventDefault(); b.click(); }
});

// ---- People ----
const freeLook = () => { const taken = S.people.map(p => p.k), order = [0, 6, 2, 4, 8, 1, 9, 5, 7, 3, 10, 11]; return order.find(k => !taken.includes(k)) ?? 0; };
function setCount(n) { n = Math.max(MIN_PEOPLE, Math.min(MAX_PEOPLE, n)); while (S.people.length < n) S.people.push({ i: S.next++, n: '', k: freeLook() }); S.people.length = n; save(); }
function namesDialog() {
  const d = $('#dlg'), input = h('input.field', { type: 'text', maxlength: 160, placeholder: 'A name, or several: Mia, Ben, Leo', 'aria-label': 'Names', autocomplete: 'off', enterkeyhint: 'done' });
  const add = () => { // the first names fill up "Player 1, 2, 3"
    const got = Rules.names(input.value, S.people.map(p => p.n).filter(Boolean)); input.value = '';
    got.forEach(n => { const p = S.people.find(q => !q.n); if (p) p.n = n; else if (S.people.length < MAX_PEOPLE) S.people.push({ i: S.next++, n, k: freeLook() }); }); if (got.length) GS.sfx('pop'); save(); draw(); input.focus();
  };
  const box = h('div.list'), draw = () => box.replaceChildren(...S.people.map((p, i) => h('div', null, h('button.f-ico', { type: 'button', 'aria-label': `Change the face of ${name(p.i)}`, title: 'Another face', onclick: () => { p.k = (p.k + 1) % 12; save(); draw(); box.children[i].firstChild.focus(); } }, art(face(p.i))), h('span', null, name(p.i)),
    h('button.icon-btn', { type: 'button', 'aria-label': `Move ${name(p.i)} up`, disabled: !i, onclick: () => { S.people.splice(i - 1, 0, S.people.splice(i, 1)[0]); save(); draw(); } }, '↑'), h('button.icon-btn', { type: 'button', 'aria-label': `Remove ${name(p.i)}`, disabled: S.people.length <= MIN_PEOPLE, onclick: () => { S.people.splice(i, 1); save(); draw(); } }, '✕'))));
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; draw();
  d.replaceChildren(h('h2', null, 'Who’s playing?'), P('In the order you sit. Tap a face for another one.', 'muted'), h('div.row', null, input, btn('➕ Add', add), btn('Done', () => { if (input.value.trim()) add(); d.close(); }, 'primary')), box); d.addEventListener('close', lobby, { once: true }); d.showModal(); input.focus();
}
function starsDialog() {
  const d = $('#dlg'), any = S.people.some(p => S.stars[p.i]), n = S.games.length;
  d.replaceChildren(h('h2', null, 'Stars tonight'), P(any ? `After ${n} ${n === 1 ? 'game' : 'games'}. First place gives 3 stars, second 2, third 1.` : 'No stars yet. Win a game: first place gives 3 stars, second 2, third 1.', 'muted'), board(Object.fromEntries(S.people.map(p => [p.i, S.stars[p.i] || 0]))),
    n > 1 && any ? h('div.row', { style: 'margin-top:18px' }, btn('🎉 The big finale', () => { d.close(); finale(); }, 'gold')) : null, h('div.row', { style: 'margin-top:14px' }, any ? btn('New evening', e => { if (e.target.dataset.sure) { S.stars = {}; S.games = []; S.tot = {}; save(); d.close(); lobby(); GS.toast('Everybody starts at zero.'); } else { e.target.dataset.sure = 1; e.target.textContent = 'Really? Tap again'; } }) : null, btn('Close', () => d.close(), 'primary'))); d.showModal();
}
// ---- The big finale: one title for everybody, then the winner of the evening ----
// ✏️ EDIT: the titles
const TITLES = { odd: 'Master detective', chain: 'Wild artist', act: 'Star of the stage', forehead: 'Mind reader', splash: 'Dry as the desert', line: 'One-line wonder', likely: 'Talk of the town', night: 'Keeper of the cookies', duel: 'Fastest finger', rather: 'Knows everybody', three: 'Lightning brain', sync: 'Lost twin', dare: 'Lion heart', lie: 'Best poker face', hands: 'Great adventurer', facts: 'Walking encyclopedia' };
const KIND = ['Good soul of the evening', 'Best laugh of the evening', 'Heart of the group', 'Secret favorite', 'Hero behind the scenes', 'Calm in the storm'];
function finale() {
  const ids = S.people.map(p => p.i).sort((a, b) => (S.stars[a] || 0) - (S.stars[b] || 0)), t = Rules.titles(S.tot, ids), kind = Rules.shuffle(KIND), title = Object.fromEntries(ids.map((id, i) => [id, TITLES[t[id]] || kind[i % kind.length]])); enter(); run = null;
  const top = S.stars[ids[ids.length - 1]] || 0, winners = ids.filter(i => (S.stars[i] || 0) === top);
  const show = i => { if (i === ids.length) return end(); const id = ids[i]; screen({ title: 'The big finale', body: [P('The title'), HUGE(`“${title[id]}”`, 76, .3), P('goes to …')], foot: [] }); snd.drum(GS.calm() ? .5 : 1.1); later(GS.calm() ? 700 : 1500, () => { GS.sfx('level'); screen({ title: 'The big finale', tint: color(id), body: [art(face(id, 'laugh'), 'who'), HUGE(`${name(id)}!`, 100, .2), P(`“${title[id]}”${TITLES[t[id]] ? `, for ${GAMES[t[id]].name}` : ''}`)], foot: btn(i + 1 < ids.length ? 'Next title →' : 'And the winner is …', () => show(i + 1), 'primary wide') }); GS.say(`${title[id]}: ${name(id)}`); }); };
  const end = () => { screen({ title: 'The big finale', body: [h('div.row', { style: 'justify-content:center;gap:14px' }, winners.slice(0, 4).map(i => art(face(i, 'laugh'), 'mid'))), HUGE(winners.length > 3 ? 'You all win!' : `${list(winners)} ${winners.length > 1 ? 'win' : 'wins'} the evening!`, 60, .24), h('div.titles', null, [...ids].reverse().map(i => h('div', null, art(face(i)), h('div', null, h('b', null, `${name(i)} · ★ ${S.stars[i] || 0}`), title[i]))))], foot: btn('Thank you all!', leave, 'gold wide') }); GS.sfx('win'); GS.confetti(160); };
  screen({ title: 'The big finale', body: [h('div.row', { style: 'justify-content:center;gap:4px' }, ids.map(i => h('div', { style: 'width:54px' }, art(face(i, 'laugh'))))), HUGE('The big finale', 72, .2), P(`${S.games.length} games, ${S.people.length} people and one title for everybody. Put the phone where all of you can see it.`)], foot: [btn('Not yet', leave), btn('▶ Start the show', () => show(0), 'gold')] });
}
// ---- Own cards: they stay on this phone ----
const OWN = { words: ['Secret words', 'grandma’s sofa'], likely: ['Most likely to', 'eat the whole pizza'], rather: ['Would you rather', 'be a cat or be a dog'], truth: ['Truth', 'What is your funniest memory?'], dare: ['Dare', 'Sing your favorite song.'], hands: ['Hands up if', 'eaten cold pizza'], splash: ['Splash', 'Things in our classroom'], three: ['Name three', 'teachers with glasses'], sync: ['Mind Twins', 'Name a teacher!'], scenes: ['Scribble Chain', 'our bus driver on the moon'] };
function ownDialog(kind = 'words') {
  const d = $('#dlg'), input = h('input.field', { type: 'text', maxlength: 160, placeholder: OWN[kind][1], 'aria-label': 'Your card', autocomplete: 'off', enterkeyhint: 'done' }), box = h('div.list');
  const pick = h('select.field', { 'aria-label': 'For which game?', onchange: e => { kind = e.target.value; input.placeholder = OWN[kind][1]; draw(); } }, Object.entries(OWN).map(([k, v]) => h('option', { value: k, selected: k === kind }, `${v[0]} (${S.own[k].length})`)));
  const add = () => { const t = input.value.replace(/\s+/g, ' ').trim(); if (!t) return; if (S.own[kind].some(x => x.toLowerCase() === t.toLowerCase())) return GS.toast('You already have this card.'); if (kind === 'rather' && !/\||\sor\s/i.test(t)) return GS.toast('Write both sides with “or” between them.', 2600); S.own[kind].unshift(t); input.value = ''; save(); GS.sfx('pop'); draw(); input.focus(); };
  const draw = () => { [...pick.options].forEach(o => { o.textContent = `${OWN[o.value][0]} (${S.own[o.value].length})`; }); box.replaceChildren(...S.own[kind].map((t, i) => h('div', null, h('span', null, t), h('button.icon-btn', { type: 'button', 'aria-label': 'Delete ' + t, onclick: () => { S.own[kind].splice(i, 1); save(); draw(); } }, '🗑')))); };
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }; draw();
  d.replaceChildren(h('h2', null, 'Own cards'), P('Things only your group knows are the funniest. Own cards come early and stay on this phone.', 'muted'), pick, h('div', { style: 'height:10px' }), h('div.row', null, input, btn('➕ Add', add), btn('Done', () => d.close(), 'primary')), box); d.showModal(); input.focus();
}

// ---- The page with all games ----
let filter = 'all';
function lobby() {
  const n = S.people.length, lead = Math.max(1, ...S.people.map(p => S.stars[p.i] || 0)); $('#crew-n').textContent = n + ' people'; $('#less').disabled = n <= MIN_PEOPLE; $('#more').disabled = n >= MAX_PEOPLE;
  $('#crew').replaceChildren(...S.people.map(p => h('button.crew-1', { type: 'button', onclick: namesDialog, 'aria-label': `${name(p.i)}, ${S.stars[p.i] || 0} stars. Change names` }, art(face(p.i, S.stars[p.i] === lead ? 'laugh' : 'happy')), name(p.i), S.stars[p.i] ? h('div', null, '★ ' + S.stars[p.i]) : null)));
  $('#filter').replaceChildren(...Object.entries(TAGS).map(([k, v]) => h('button' + (k === filter ? '.on' : ''), { type: 'button', 'aria-pressed': String(k === filter), onclick: () => { filter = k; lobby(); } }, v)));
  $('#games').replaceChildren(...Object.entries(GAMES).filter(([, g]) => filter === 'all' || g.tags.includes(filter)).map(([id, g]) => { const b = h('button.tile' + (n < g.min ? '.few' : ''), { type: 'button', 'data-game': id, onclick: () => { GS.sfx('click'); openGame(id); } }, h('b', null, g.name), h('span', null, g.line), h('small', null, `${g.min} or more · ${g.mins} min`)); b.prepend(art(Art.pic(id)).firstChild); return b; }));
  const w = S.now, box = $('#resume'), ok = w && GAMES[w.id] && w.round && Date.now() - w.at < 6 * 36e5 && w.ids.every(person); box.hidden = !ok;
  if (ok) box.replaceChildren(h('b', null, `${GAMES[w.id].name}: go on with round ${w.round + 1}?`), h('div.row', null, btn('✕ No', () => { S.now = null; save(); lobby(); }), btn('▶ Go on', () => play(w.id, false, { ids: w.ids, pts: obj(w.pts), round: w.round }), 'primary')));
}
