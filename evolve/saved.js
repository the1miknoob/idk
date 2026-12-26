'use strict';
/* The gallery, races, links for friends, and the 12 tasks. */
const SYL = [['Wob', 'Zup', 'Plim', 'Toff', 'Mip', 'Bram', 'Kik', 'Dud', 'Nonk', 'Fizz', 'Gump', 'Twig', 'Pog', 'Lump', 'Zick', 'Hum'], ['o', 'y', 'el', 'bert', 'ina', 'us', 'ander', 'is', 'ette', 'ino']];      // ✏️ EDIT: parts of random names
const someName = () => SYL[0][Math.floor(Math.random() * SYL[0].length)] + SYL[1][Math.floor(Math.random() * SYL[1].length)];
const Saved = { all: [] };
const FIELDS = { grav: [0.1, 2], score: [0, 500], gen: [1, 99999], fam: [0, 47] };
/* one saved or sent creature: only what makes sense gets through */
function checkOne(q) {
  if (!q || typeof q !== 'object' || !GOALS[q.goal] || !okGround(q.ground) || typeof q.g !== 'string' || q.g.length > 4000) return null; const body = checkBody(q.body); if (!body) return null; let g; try { g = un64(q.g, Int16Array); } catch (e) { return null; } if (g.length !== Phys.genes(body.length)) return null;
  const o = { name: String(q.name || 'Nobody').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 16) || 'Nobody', kind: NAMES[q.kind] ? q.kind : 'own', goal: q.goal, ground: q.ground, load: !!q.load, fall: q.fall !== false, body, g: q.g, brain: g }; for (const k in FIELDS) o[k] = typeof q[k] === 'number' && isFinite(q[k]) ? Phys.clamp(q[k], ...FIELDS[k]) : FIELDS[k][0]; if (!q.grav) o.grav = 1; return o;
}
const keepAll = () => GS.store.set('evolve-saved', Saved.all.map(o => Object.assign({}, o, { brain: undefined })));
{ const l = GS.store.get('evolve-saved', []); if (Array.isArray(l)) Saved.all = l.slice(0, 30).map(checkOne).filter(Boolean); }
const today = name => { const r = App.run, d = r.hist[r.hist.length - 1]; if (!d) return null; let t = d; for (const h of r.hist) if (h.champ && h.gen > (r.marks ? r.marks[r.marks.length - 1].gen : 0) && h.best > t.best) t = h; const o = r.opt; return { name, kind: o.name, goal: o.goal, ground: o.ground, grav: o.grav, load: !!o.load, fall: !!o.fall, body: o.body, brain: t.champ, g: b64(t.champ), score: t.best, gen: t.gen, fam: t.fam[0] }; };
const envFor = o => Evo.envOf(o), where = o => `${GOALS[o.goal].name}${o.goal === 'walk' ? ', ' + groundName(o.ground).toLowerCase() : ''}${o.load ? ', with load' : ''}${o.grav < 0.3 ? ', Moon' : o.grav < 0.7 ? ', Mars' : o.grav > 1.2 ? ', heavy gravity' : ''}`;

/* ---- Races: 2 to 6 creatures at the same time, same rules for all ---- */
App.race = (who, title, back) => {
  Pool.stop(); busy = false; App.paused = false; ui(); const o = who[0], opt = { goal: o.goal, ground: o.ground, grav: o.grav, load: o.load, fall: o.fall }, seen = new Set();
  const list = who.map((q, i) => { let fam = q.fam; while (seen.has(fam % 48)) fam += 7; seen.add(fam % 48); return { q, w: new Phys.Walker(q.body, q.brain, Evo.envOf(opt)), rank: i, fam: fam % 48, limp: 0, wink: i * 31, name: q.name }; });
  App.show = { race: true, opt, list, t: 0, judge: 0, title, back, who }; App.lead = null; freshCam = true; $('#overlay').classList.remove('show'); $('#gen').textContent = title || 'Race'; tell(who.map(q => q.name).join(' against ') + '. ' + where(opt) + '.'); $('#best').textContent = '…'; scrollTo({ top: 0, behavior: GS.calm() ? 'auto' : 'smooth' }); GS.sfx('level');
};
App.raceDraw = (s, v) => {
  const up = [...s.list].sort((a, b) => b.w.score - a.w.score); if (s.t % 6 === 0) $('#best').textContent = App.fmt(up[0].w.score, s.opt.goal);
  [...s.list].reverse().forEach(c => { const lane = Object.assign({}, v, { y: v.y - c.rank * 0.07 }); Art.walker(ctx, c.w, lane, { fam: c.fam, lead: true, down: c.w.done && c.w.fell, blink: (time + c.wink) % 200 < 7, crown: s.judge && c === up[0] }); });
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const z = Math.min(15 * dpr, v.S * 0.2), taken = []; for (const c of up) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.font = `600 ${z}px Rubik, sans-serif`; const t = c.name + '  ' + App.fmt(c.w.score, s.opt.goal), w = ctx.measureText(t).width + z, x = Phys.clamp((c.w.mx - v.x) * v.S, w / 2 + 4, W - w / 2 - 4); let y = Hh - (c.w.my + 0.75 - v.y) * v.S; for (const [a, b, l] of taken) if (Math.abs(a - x) < (l + w) / 2 && Math.abs(b - y) < z * 1.7) y = b - z * 1.75; taken.push([x, y, w]); Art.blk(ctx, x - w / 2, y - z * 0.8, w, z * 1.6, z * 0.4, Art.col(c.fam).e); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + z * 0.05); }
};
App.raceEnd = s => {
  const up = [...s.list].sort((a, b) => b.w.score - a.w.score), F = c => App.fmt(c.w.score, s.opt.goal), card = $('#card'), close = () => { $('#overlay').classList.remove('show'); App.show = null; const h = App.run.hist; if (h.length && h[h.length - 1].pop) newShow(h[h.length - 1]); pump(); };
  const tie = up[1] && F(up[0]) === F(up[1]); GS.result('evolve-race', 1); GS.sfx('win'); const mine = s.back && s.back.friend ? up[0].q !== s.back.friend && !tie : null;
  setTimeout(() => { if (App.show !== s) return; card.replaceChildren(el('h2', {}, tie ? 'A tie!' : `${up[0].name} wins!`), el('p', { class: 'big' }, F(up[0])), el('p', {}, up.slice(1).map(c => `${c.name}: ${F(c)}`).join(' · ')), mine === null ? '' : el('p', {}, mine ? 'Send yours back and see what your friend says.' : 'Let yours learn a little longer, then try again.'),
    el('div', { class: 'row' }, mine ? el('button', { class: 'btn gold', onclick: () => share(up[0].q) }, '🔗 Send mine back') : el('button', { class: 'btn gold', onclick: close }, 'Back to the lab'), el('button', { class: 'btn', onclick: () => App.race(s.who, s.title, s.back) }, '↻ Again'), mine ? el('button', { class: 'btn', onclick: close }, 'Back to the lab') : '')); $('#overlay').classList.add('show'); GS.say(`${up[0].name} wins with ${F(up[0])}`); }, 1100);
};
App.thenNow = gen => { const h = App.run.hist, m = App.run.marks, from = m ? m[m.length - 1].gen : 0, a = gen ? h.slice(from).filter(g => g.champ && g.gen <= gen).pop() || h.slice(from).find(g => g.champ) : h.slice(from).find(g => g.champ), b = today('Today'); if (!a || !b || h.length < 3) { GS.toast('Wait for a few more generations first.'); return; } App.race([Object.assign({}, b, { name: 'Generation ' + b.gen }), Object.assign({}, b, { name: 'Generation ' + a.gen, brain: a.champ, fam: a.fam[0] })], 'Then and now'); };

/* ---- Links ---- */
const small = b => b.map(q => [q.p, ...['x1', 'y1', 'x2', 'y2', 'w'].map(k => Math.round(q[k] * 1000)), q.far ? 1 : 0, q.lo === undefined ? 0 : Math.round(q.lo * 100), q.hi === undefined ? 0 : Math.round(q.hi * 100)]);
const share = o => { const m = GS.pack({ n: o.name, k: o.kind, o: o.goal, r: o.ground, y: o.grav, l: o.load ? 1 : 0, f: o.fall ? 1 : 0, s: +o.score.toFixed(2), e: o.gen, c: o.fam, b: small(o.body) }); GS.copyLink(location.origin + location.pathname + '#c=' + m + '.' + o.g.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), `🔗 Link copied! Your friend can race against ${o.name}.`); };
function fromLink() {
  const m = /^#c=([\w-]{20,6000})\.([\w-]{20,4000})$/.exec(location.hash); if (!location.hash.startsWith('#c=')) return null; history.replaceState(null, '', location.pathname); const d = m && GS.unpack(m[1]); if (!d || !Array.isArray(d.b)) return false;
  const body = d.b.map(a => { if (!Array.isArray(a) || a.some(v => typeof v !== 'number')) return null; const o = { p: a[0], x1: a[1] / 1000, y1: a[2] / 1000, x2: a[3] / 1000, y2: a[4] / 1000, w: a[5] / 1000 }; if (a[6]) o.far = 1; if (a[7]) o.lo = a[7] / 100; if (a[8]) o.hi = a[8] / 100; return o; });
  return checkOne({ name: d.n, kind: d.k, goal: d.o, ground: d.r, grav: d.y, load: d.l === 1, fall: d.f !== 0, score: d.s, gen: d.e, fam: d.c, body, g: m[2].replace(/-/g, '+').replace(/_/g, '/') }) || false;
}
const same = (a, b) => a.goal === b.goal && (a.goal !== 'walk' || a.ground === b.ground);
function guest(o) {
  const card = $('#card'), off = () => { $('#overlay').classList.remove('show'); App.pause(false); }; App.pause(true); const pic = el('canvas', { style: 'width:150px;height:96px;display:block;margin:6px auto' });
  const learn = () => { off(); Object.assign(App.set, { body: 'own', own: o.body, goal: o.goal, ground: o.ground, grav: o.grav, load: o.load, fall: o.fall }); if (Evo.BODIES[o.kind]) App.set.body = o.kind; App.start({ from: o.brain, body: o.body, name: App.set.body }); };
  const race = () => { off(); const best = Saved.all.filter(q => same(q, o)).sort((a, b) => b.score - a.score)[0], t = App.run.hist.length ? today('Yours') : null, me = best && (!t || !same(t, o) || best.score > t.score) ? best : t; if (!me) { GS.toast('Yours aren\'t ready yet. Try again in a few seconds.'); return; } App.race([o, me], 'Race', { friend: o }); };
  card.replaceChildren(el('h2', {}, `This is ${o.name}`), pic, el('p', {}, `A friend's creature. ${where(o)}: ${App.fmt(o.score, o.goal)} after ${o.gen} generations.`), el('div', { class: 'row' }, el('button', { class: 'btn gold', onclick: race }, '🏁 Race against it'), el('button', { class: 'btn', onclick: () => { Saved.all.unshift(o); Saved.all.length = Math.min(30, Saved.all.length); keepAll(); GS.toast(`${o.name} is in your gallery now.`); off(); openTab('saved'); } }, '⭐ Keep it'), el('button', { class: 'btn', onclick: learn }, '▶ Let it learn more'), el('button', { class: 'btn', onclick: off }, 'Not now'))); $('#overlay').classList.add('show'); setTimeout(() => Art.still(pic, o.body, o.brain, o.fam, 20), 30);
}

Panels.saved = box => {
  const name = el('input', { class: 'field', value: someName(), maxLength: 16, 'aria-label': 'Name' }), list = el('div', { style: 'display:grid;gap:11px' }); name.style.minWidth = '0'; name.style.flex = '1';
  box.append(part('Keep today\'s best', el('div', { class: 'row', style: 'flex-wrap:nowrap' }, name, el('button', { class: 'btn', style: 'flex:none', onclick: () => { const o = today(''); if (!o) { GS.toast('Nobody has tried yet. Wait a moment.'); return; } const q = checkOne(Object.assign(o, { name: name.value })); if (!q) return; Saved.all.unshift(q); Saved.all.length = Math.min(30, Saved.all.length); keepAll(); GS.sfx('point'); GS.toast(`${q.name} is saved.`); openTab('saved'); } }, '💾 Save'))), list);
  const again = Saved.all.filter(q => same(q, App.run.opt)); if (again.length > 1) box.insertBefore(el('button', { class: 'btn gold', onclick: () => App.race(again.slice(0, 6), 'The big race') }, `🏁 Big race: ${Math.min(6, again.length)} of your saved ones`), list);
  if (!Saved.all.length) list.append(el('p', { class: 'muted' }, 'Nobody here yet. Save a creature to race it, to send it to a friend, or to go on with it later.'));
  Saved.all.forEach((o, i) => {
    const c = el('canvas', { 'aria-hidden': 'true' }), B = (t, f, n) => el('button', { onclick: f, title: n || '', 'aria-label': (n || t) + ' ' + o.name }, t);
    list.append(el('div', { class: 'item' }, c, el('div', {}, el('b', {}, o.name), el('small', {}, `${where(o)}: ${App.fmt(o.score, o.goal)}, generation ${o.gen}`)), el('div', { class: 'keysrow' },
      B('🏁 Race', () => { const t = App.run.hist.length && same(App.run.opt, o) ? today('Today\'s best') : null; App.race(t && t.g !== o.g ? [o, t] : [o, Object.assign({}, o, { name: 'Newborn', brain: Evo.newborn(o.body.length, Evo.dice(o.gen), false), fam: o.fam + 9 })], 'Race'); }, 'Race'), B('▶ Learn on', () => { Object.assign(App.set, { body: Evo.BODIES[o.kind] ? o.kind : 'own', goal: o.goal, ground: o.ground, grav: o.grav, load: o.load, fall: o.fall }); if (App.set.body === 'own') App.set.own = o.body; App.task = null; App.start({ from: o.brain, body: o.body, name: App.set.body }); scrollTo({ top: 0 }); }, 'Learn on with'), B('🔗 Send', () => share(o), 'Copy a link with'), B('🗑', () => { const at = Saved.all.indexOf(o); Saved.all.splice(at, 1); keepAll(); openTab('saved'); GS.toast(`${o.name} is deleted.`); }, 'Delete')))); setTimeout(() => Art.still(c, o.body, o.brain, o.fam, 24), i * 8);
  });
};

/* ---- 12 tasks. at = what you need for 1, 2 and 3 stars within 60 generations (tested with a simple player, see goals) ---- */
const TRY = 60, TASKS = [                                      // ✏️ EDIT: tasks and what you need for the stars
  { id: 'first', name: 'First steps', text: 'Teach them to walk.', goal: 'walk', ground: 'flat', at: [5, 12, 20], tip: 'Just let them try.' },
  { id: 'ice', name: 'On ice', text: 'Slippery! Nobody can push off well.', goal: 'walk', ground: 'ice', at: [5, 10, 17], tip: 'Wide bodies fall less.' },
  { id: 'moon', name: 'Moon walk', text: 'Everything is six times lighter.', goal: 'walk', ground: 'flat', grav: 0.17, at: [7, 14, 22], tip: 'Long jumps are fine here.' },
  { id: 'bumps', name: 'Bumpy road', text: 'Keep your feet up.', goal: 'walk', ground: 'bumps', at: [5, 12, 20], tip: 'Longer legs help.' },
  { id: 'swim', name: 'Swimming lesson', text: 'No ground, only water.', goal: 'swim', ground: 'flat', body: 'eel', at: [5, 7.5, 9.4], tip: 'Long and bendy bodies do well.' },
  { id: 'jump', name: 'Up in the air', text: 'Get all of the body off the ground.', goal: 'jump', ground: 'flat', body: 'hopper', at: [0.2, 0.4, 0.7], tip: 'Strong folded legs, little weight.' },
  { id: 'throw', name: 'Long throw', text: 'Swing the ball and let go in time.', goal: 'throw', ground: 'flat', body: 'slinger', at: [3, 5, 8], tip: 'A long arm on a steady body.' },
  { id: 'load', name: 'Heavy load', text: 'With a big crate on the back.', goal: 'walk', ground: 'flat', load: true, at: [5, 11, 18], tip: 'More legs carry more.' },
  { id: 'hills', name: 'Hill walk', text: 'Up and down and up again.', goal: 'walk', ground: 'hills', at: [3, 8, 13], tip: 'Bigger changes can help at first.' },
  { id: 'gaps', name: 'Mind the gap', text: 'Fall in and it\'s over.', goal: 'walk', ground: 'gaps', at: [5, 8, 12], tip: 'The holes get wider. Long bodies reach across.' },
  { id: 'stairs', name: 'Up the stairs', text: 'Every step is a little higher.', goal: 'walk', ground: 'stairs', at: [5, 8, 11], tip: 'Lift those knees.' },
  { id: 'tour', name: 'The big tour', text: 'Bumps, ice, stairs and a gap, all in one go.', goal: 'walk', ground: 'mix', at: [5, 10, 12.5], tip: 'Good all-round legs win here.' }
];
const Stars = (() => { const s = GS.store.get('evolve-tasks', {}); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; })(), starsOf = v => el('span', { class: 'stars', 'aria-label': `${v} of 3 stars` }, '★'.repeat(v), el('i', {}, '★'.repeat(3 - v)));
App.play = id => {
  const t = TASKS.find(q => q.id === id), s = App.set; if (!t) return; if (t.body && !['own', t.body].includes(s.body)) s.body = t.body; else if (!t.body && s.body === 'eel') s.body = 'pup'; GS.played('evolve'); $('#overlay').classList.remove('show');
  App.task = { id, won: 0, at: t.at }; App.start({ goal: t.goal, ground: t.ground, grav: t.grav || 1, load: !!t.load, fall: canStand(App.bodyOf(s)) }); App.until = TRY; $('#say').textContent = `${t.name}: ${t.text}`; openTab('tasks');
};
App.on(what => {
  const k = App.task, t = k && TASKS.find(q => q.id === k.id); if (!t || App.show && App.show.race || (what !== 'judge' && what !== 'show')) return; const s = App.show, d = s && s.d; if (!d) return;
  if (what === 'judge') { const n = t.at.filter(a => d.best >= a).length; if (n > (k.won || 0)) { k.won = n; const old = Stars[t.id] || 0; if (n > old) { Stars[t.id] = n; GS.store.set('evolve-tasks', Stars); GS.result('evolve-task', n); if (n === 1) GS.confetti(); } GS.sfx(n > 1 ? 'win' : 'level'); GS.toast(`${t.name}: ${'⭐'.repeat(n)} ${App.fmt(d.best)}`); if (tab === 'tasks') openTab('tasks'); } }
  if (what === 'judge' && d.gen >= App.until && !k.end) { k.end = true; const n = k.won || 0, nx = TASKS[TASKS.indexOf(t) + 1], next1 = t.at[n];
    setTimeout(() => { if (App.task !== k) return; $('#card').replaceChildren(el('h2', {}, t.name), el('p', { class: 'big' }, App.fmt(App.best)), el('p', {}, starsOf(n)), el('p', {}, n === 3 ? 'All three stars. Wow.' : `${App.fmt(next1)} gives ${n ? 'the next star' : 'the first star'}. ${t.tip}`), el('div', { class: 'row' }, n && nx ? el('button', { class: 'btn gold', onclick: () => App.play(nx.id) }, 'Next: ' + nx.name) : el('button', { class: 'btn gold', onclick: () => App.play(t.id) }, '↻ Try again'), n && nx && n < 3 ? el('button', { class: 'btn', onclick: () => App.play(t.id) }, '↻ Again') : '', el('button', { class: 'btn', onclick: () => { $('#overlay').classList.remove('show'); App.draw(); } }, '✏ Draw a better body'), el('button', { class: 'btn', onclick: () => { $('#overlay').classList.remove('show'); App.task = null; App.until = App.run.hist.length + REST; pump(); openTab('tasks'); } }, 'Just go on'))); $('#overlay').classList.add('show'); GS.say(`${t.name} is over. ${n} of 3 stars.`); }, 1500); }
});
Panels.tasks = box => {
  const got = TASKS.reduce((a, t) => a + (Stars[t.id] || 0), 0), k = App.task; box.append(el('p', {}, `${got} of 36 stars. You have ${TRY} generations for each task. Choose the body, or draw a better one.`));
  for (const t of TASKS) { const on = k && k.id === t.id, u = GOALS[t.goal]; box.append(el('div', { class: 'item' + (on ? ' now-on' : ''), style: 'grid-template-columns:minmax(0,1fr) auto' }, el('div', {}, el('b', {}, u.ic + ' ' + t.name + '  ', starsOf(Stars[t.id] || 0)), el('small', {}, `${t.text} Stars at ${t.at.map(a => a.toFixed(a % 1 ? u.dig : 0)).join(', ').replace(/, ([^,]*)$/, ' and $1')}${u.unit}.`)), el('button', { class: 'btn' + (t === TASKS[0] && !got ? ' gold' : ''), style: 'width:auto', onclick: () => { App.play(t.id); scrollTo({ top: 0, behavior: GS.calm() ? 'auto' : 'smooth' }); }, 'aria-label': (on ? 'Start again: ' : 'Start: ') + t.name }, on ? '↻' : '▶'))); }
};

/* ---- Go! ---- */
const sent = fromLink(); App.boot(); openTab(['body', 'rules', 'tasks', 'family', 'graph', 'saved', 'why'].includes(GS.store.get('evolve-tab', 'body')) ? GS.store.get('evolve-tab', 'body') : 'body');
$('#tabs').addEventListener('click', () => GS.store.set('evolve-tab', tab)); if (sent) guest(sent); else if (sent === false) GS.toast('This link is broken. Ask your friend to send it again.');
addEventListener('hashchange', () => { const o = fromLink(); if (o) guest(o); }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('#overlay').classList.contains('show')) { const b = [...$('#card').querySelectorAll('button')].find(x => /Back|Just go on|Not now/.test(x.textContent)); if (b) b.click(); } });
