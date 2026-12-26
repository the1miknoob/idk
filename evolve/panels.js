'use strict';
/* The keys and pages next to the stage: body, rules, family, graph, why. (Tasks and saved ones are in saved.js.) */
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const TABS = [['body', '🐾', 'Body'], ['rules', '⚙', 'Rules'], ['tasks', '🏆', 'Tasks'], ['family', '🌳', 'Family'], ['graph', '📈', 'Graph'], ['saved', '⭐', 'Saved'], ['why', '💡', 'Why?']];
const Panels = {}; let tab = 'body', live = null;
const keys = (list, on, pick) => { const row = el('div', { class: 'keysrow' }); for (const [v, t, tip] of list) { const b = el('button', { onclick: () => { for (const x of row.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); } pick(v); } }, t); if (tip) b.title = tip; b.classList.toggle('on', v === on); b.setAttribute('aria-pressed', v === on); row.append(b); } return row; };
const flip = (name, small, on, pick) => { const i = el('input', { type: 'checkbox', checked: on, onchange: () => pick(i.checked) }); return el('label', { class: 'toggle' }, el('span', {}, name, el('small', {}, small)), i); };
const part = (title, ...kids) => el('div', {}, title ? el('h2', {}, title) : null, ...kids);
const board = (h, label) => { const c = el('canvas', { class: 'board', role: 'img' }); c.style.cssText = `width:100%;height:${h}px;display:block`; c.setAttribute('aria-label', label); return c; };
const fit = c => { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth || 340, h = c.clientHeight || 200; if (c.width !== Math.round(w * d)) c.width = Math.round(w * d); if (c.height !== Math.round(h * d)) c.height = Math.round(h * d); const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; };

function openTab(id, jump) {
  tab = id; live = null; const p = $('#panel'); p.replaceChildren(); live = Panels[id](p) || null; p.scrollTop = 0;
  for (const b of $('#tabs').children) { b.classList.toggle('on', b.dataset.tab === id); b.setAttribute('aria-pressed', b.dataset.tab === id); } if (jump && p.getBoundingClientRect().top > innerHeight - 90) p.scrollIntoView({ block: 'end', behavior: GS.calm() ? 'auto' : 'smooth' });
}
const setTabs = list => { $('#tabs').replaceChildren(); for (const [id, ic, name] of list) $('#tabs').append(el('button', { 'data-tab': id, onclick: () => openTab(id, true) }, ic, el('span', {}, name))); }; setTabs(TABS);
App.on(what => { if (live && App.mode === 'walk') live(what); });

/* Change one rule. The creatures stay: they have to get used to the new world. Only another goal or body starts from zero. */
App.change = (key, v) => {
  App.set[key] = v; const s = App.set, r = App.run, t = App.task; GS.played('evolve'); if (key === 'body' && t) { App.play(t.id); return; } if (key !== 'size') App.task = null;
  if (key === 'goal' || key === 'body' || key === 'shape') { App.start(); return; }
  Pool.stop(); busy = false; r.opt = Object.assign({}, r.opt, { ground: s.ground, grav: s.grav, load: s.load, size: s.size, fall: s.fall && canStand(r.opt.body), from: undefined });
  if (key !== 'size') { App.best = App.peak = 0; App.bestAt = r.hist.length; r.marks = (r.marks || []).concat({ gen: r.hist.length, text: key === 'ground' ? groundName(v) : key === 'grav' ? (v < 0.3 ? 'Moon' : v < 0.7 ? 'Mars' : v > 1.2 ? 'Heavy' : 'Earth') : key === 'load' ? (v ? 'Load' : 'No load') : 'Falling' }); GS.toast('The same creatures, a new world. Can they get used to it?'); App.show = null; }
  if (!App.task && r.hist.length >= App.until - 10) App.until = r.hist.length + REST; if (App.paused) App.pause(false); pump();
};

/* a strip to draw your own ground: 20 meters, then it starts again */
function drawGround() {
  const N = 40, own = /^own:([0-9a-z]{40})$/.exec(App.set.ground), v = own ? [...own[1]].map(q => parseInt(q, 36)) : Array.from({ length: N }, (_, i) => Math.round(6 + 6 * Math.sin(i / 3) - 6 * (i < 2))), c = board(92, 'Draw the ground. Left and right pick a place, up and down change its height.'); c.tabIndex = 0; c.style.touchAction = 'none'; c.style.borderRadius = '10px'; let at = 0, last = -1, wait = 0;
  c.paint = () => { const [x, w, h] = fit(c), X = i => i / (N - 1) * w, Y = q => h - 12 - q / 35 * (h - 22); x.fillStyle = Art.P.sky; x.fillRect(0, 0, w, h); x.beginPath(); x.moveTo(0, h); v.forEach((q, i) => x.lineTo(X(i), Y(q))); x.lineTo(w, h); x.fillStyle = Art.P.dirt; x.fill(); x.strokeStyle = Art.P.grass; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); v.forEach((q, i) => x.lineTo(X(i), Y(q))); x.stroke(); if (document.activeElement === c) { x.fillStyle = css('--accent'); x.fillRect(X(at) - 1.5, 0, 3, h); } };
  const use = () => { clearTimeout(wait); wait = setTimeout(() => App.change('ground', 'own:' + v.map(q => q.toString(36)).join('')), 450); }, put = e => { const r = c.getBoundingClientRect(), i = Phys.clamp(Math.round((e.clientX - r.left) / r.width * (N - 1)), 0, N - 1), q = Phys.clamp(Math.round((r.height - 12 - e.clientY + r.top) / (r.height - 22) * 35), 0, 35), from = last < 0 ? i : last, a = v[from]; for (let k = Math.min(i, from); k <= Math.max(i, from); k++) v[k] = i === from ? q : Math.round(a + (q - a) * (k - from) / (i - from)); last = at = i; c.paint(); };
  c.onpointerdown = e => { last = -1; c.setPointerCapture(e.pointerId); put(e); }; c.onpointermove = e => { if (last >= 0) put(e); }; c.onpointerup = () => { last = -1; use(); }; c.onpointercancel = () => { last = -1; }; c.onfocus = c.onblur = c.paint;
  c.onkeydown = e => { const k = e.key; if (k === 'ArrowLeft') at = Math.max(0, at - 1); else if (k === 'ArrowRight') at = Math.min(N - 1, at + 1); else if (k === 'ArrowUp' || k === 'ArrowDown') { v[at] = Phys.clamp(v[at] + (k === 'ArrowUp' ? 2 : -2), 0, 35); use(); } else return; e.preventDefault(); c.paint(); };
  return el('div', { style: 'margin-top:11px' }, c, el('p', { class: 'muted', style: 'margin-top:6px' }, 'Draw hills and holes with your finger or mouse. It\'s 20 meters long, then it starts again.'));
}

const ABOUT = { pup: 'Four legs. Learns quickly.', strider: 'Two legs. Falls over a lot before it gets it.', hopper: 'One big leg and a tail. Good at jumping.', crawler: 'No legs at all. It has to find its own way.', crab: 'Wide and stable, with four thin legs.', star: 'Five arms. Will it walk or roll?', eel: 'Long and bendy. Let it swim.', slinger: 'Two legs and a long arm for throwing.', own: 'Drawn by you.' };
Panels.body = box => {
  const list = Object.keys(Evo.BODIES).concat(App.set.own ? ['own'] : []), grid = el('div', { class: 'bodies' }), info = el('p', { class: 'muted' }, ABOUT[App.set.body]);
  for (const id of list) { const c = el('canvas', { 'aria-hidden': 'true' }), b = el('button', { onclick: () => { App.set.body = id; if (id === 'eel' && App.set.goal === 'walk') { App.set.goal = 'swim'; GS.toast('An eel needs water: the goal is swimming now.'); } else if (id !== 'eel' && App.set.goal === 'swim' && App.run.opt.name === 'eel') App.set.goal = 'walk'; App.change('body', id); openTab('body'); } }, c, NAMES[id]); b.classList.toggle('on', id === App.run.opt.name); b.setAttribute('aria-pressed', id === App.run.opt.name); grid.append(b); setTimeout(() => Art.still(c, App.bodyOf({ body: id, own: App.set.own }), null, list.indexOf(id) * 3 + 1), 0); }
  box.append(el('button', { class: 'btn gold', onclick: () => App.draw && App.draw() }, App.set.own ? '✏ Change my own creature' : '✏ Draw your own creature'), part('Who should learn?', grid), info);
};
Panels.rules = box => {
  const s = App.set, water = s.goal === 'swim', seed = el('input', { class: 'field', inputMode: 'numeric', value: App.run.opt.seed, 'aria-label': 'Start number', maxLength: 6 }); seed.style.width = '110px';
  const strip = drawGround(); strip.hidden = !!GROUNDS[s.ground]; if (!strip.hidden) setTimeout(() => strip.querySelector('canvas').paint(), 0);
  const size = el('p', { class: 'muted' }), sizeText = v => { size.textContent = ['', 'Safe but slow: children are almost like mom.', 'Small steps.', 'A good start.', 'Risky: many children fail, some surprise.', 'Wild: hardly anything good gets passed on.'][v]; }; sizeText(s.size);
  if (App.task) box.append(el('p', {}, 'You\'re in a task: goal, ground and gravity are fixed. The size of the changes is up to you. If you change anything else, the task ends.'));
  box.append(part('Goal', keys(Object.entries(GOALS).map(([k, g]) => [k, g.ic + ' ' + g.name]), s.goal, v => { App.change('goal', v); openTab('rules'); }), el('p', { class: 'muted', style: 'margin-top:9px' }, GOALS[s.goal].line)));
  if (!water && s.goal !== 'climb') box.append(part('Ground', keys(Object.entries(GROUNDS).concat([['own', '✏ Draw it']]), GROUNDS[s.ground] ? s.ground : 'own', v => { strip.hidden = v !== 'own'; if (v !== 'own') App.change('ground', v); else strip.querySelector('canvas').paint(); }), strip));
  if (!water) box.append(part('Gravity', keys([[0.17, 'Moon'], [0.38, 'Mars'], [1, 'Earth'], [1.6, 'Heavy']], s.grav, v => App.change('grav', v))));
  box.append(part('Size of the random changes', keys([[1, 'Tiny'], [2, 'Small'], [3, 'Medium'], [4, 'Big'], [5, 'Huge']], s.size, v => { App.change('size', v); sizeText(v); }), size));
  if (!water) box.append(flip('A heavy crate on the back', 'More than half their own weight', s.load, v => App.change('load', v)), flip('Falling over ends the try', 'Off: rolling and crawling count too', s.fall, v => App.change('fall', v)));
  box.append(flip('Bodies change too', 'Longer legs, thicker arms. Off: only the brain', s.shape, v => App.change('shape', v)));
  box.append(part('Start number', el('div', { class: 'row' }, seed, el('button', { class: 'btn', onclick: () => { App.task = null; App.start({ seed: Phys.clamp(parseInt(seed.value, 10) || 1, 1, 999999) }); openTab('rules'); } }, 'Start again')), el('p', { class: 'muted', style: 'margin-top:9px' }, 'Same number and same rules: the same story every time, on every device.')));
  size.style.marginTop = '9px';
};

/* ---- The family: who is whose child, and which families are left ---- */
Panels.family = box => {
  const tree = board(268, 'Family tree of the last generations'), flow = board(110, 'Share of every family over time'), t1 = el('p'), t2 = el('p');
  const past = el('div', { class: 'bodies' }), pastBox = part('The best of their time', past, el('p', { class: 'muted', style: 'margin-top:9px' }, 'Tap one to let it race against today\'s best.')); let shown = '';
  const album = () => {                                         // small pictures of the best ones from then until now
    const H = App.run.hist.filter(h => h.champ), from = App.run.marks ? App.run.marks[App.run.marks.length - 1].gen : 0, l = []; let top = 0; for (const h of H) if (h.gen > from && (h.best > top * 1.25 + 0.05)) { top = h.best; l.push(h); } while (l.length > 6) { let k = 1; for (let i = 1; i < l.length - 1; i++) if (l[i + 1].best / l[i - 1].best < l[k + 1].best / l[k - 1].best) k = i; l.splice(k, 1); }
    const id = l.map(h => h.gen).join(); if (id === shown) return; shown = id; past.replaceChildren(); pastBox.hidden = l.length < 2; for (const h of l) { const c = el('canvas', { 'aria-hidden': 'true' }); past.append(el('button', { onclick: () => App.thenNow(h.gen), 'aria-label': `Generation ${h.gen}, ${App.fmt(h.best)}: race against today` }, c, `Gen ${h.gen}: ${App.fmt(h.best)}`)); setTimeout(() => Art.still(c, App.run.opt.body, h.champ, h.fam[0], 26), 0); }
  };
  box.append(part('Who is whose child?', tree), t1, part('Which families are left?', flow), t2, pastBox); pastBox.hidden = true;
  const draw = () => {
    const H = App.run.hist, n = Math.min(14, H.length); if (!n) { t1.textContent = 'The first generation is on its way.'; return; } const list = H.slice(-n), N = Evo.POP, [c, w, h] = fit(tree), gap = n > 1 ? (w - 34) / (n - 1) : 0, X = i => 17 + (n > 1 ? i * gap : (w - 34) / 2), Y = r => 9 + r * (h - 36) / (N - 1);
    const on = list.map(() => new Set()); on[n - 1].add(0); for (let i = n - 1; i > 0; i--) { const m = list[i].mom[0 | [...on[i]][0]]; if (m >= 0) on[i - 1].add(m); }
    c.lineWidth = 1; for (let i = 1; i < n; i++) for (let r = 0; r < N; r++) { const m = list[i].mom[r]; if (m < 0) continue; c.strokeStyle = Art.col(list[i].fam[r]).a; c.globalAlpha = 0.33; c.beginPath(); c.moveTo(X(i - 1), Y(m)); c.bezierCurveTo(X(i - 0.5), Y(m), X(i - 0.5), Y(r), X(i), Y(r)); c.stroke(); } c.globalAlpha = 1;
    c.strokeStyle = css('--text'); c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < n; i++) { const r = [...on[i]][0] || 0; if (!i) c.moveTo(X(i), Y(r)); else { const m = [...on[i - 1]][0] || 0; c.bezierCurveTo(X(i - 0.5), Y(m), X(i - 0.5), Y(r), X(i), Y(r)); } } c.stroke();
    for (let i = 0; i < n; i++) for (let r = 0; r < N; r++) { const me = on[i].has(r), z = me ? 9 : 4.4; Art.blk(c, X(i) - z / 2, Y(r) - z / 2, z, z, z * 0.3, Art.col(list[i].fam[r]).a); if (me) { c.strokeStyle = css('--text'); c.lineWidth = 2; Art.rr(c, X(i) - z / 2, Y(r) - z / 2, z, z, 3); c.stroke(); } }
    c.fillStyle = css('--muted'); c.font = '500 12px Rubik, sans-serif'; c.textAlign = 'center'; for (let i = 0; i < n; i++) if (n < 9 || (n - 1 - i) % 3 === 0) c.fillText(list[i].gen, X(i), h - 5);
    const last = H[H.length - 1], left = new Set(last.fam).size; let r = 0, d = 0; for (let i = H.length - 1; i > 0; i--) { r = H[i].mom[r]; if (r < 0) break; d++; }
    t1.textContent = `Left to right: generations. Top: the best, bottom: the worst. The thick line leads from today's best back to its ${d > 2 ? 'great-'.repeat(Math.min(3, d - 2)) + 'grandmother' : d === 2 ? 'grandmother' : 'mother'}. Most of the lower ones have no children, so their line ends.`;
    const [f, fw, fh] = fit(flow), cnt = H.map(g => { const a = new Uint8Array(N); for (const x of g.fam) a[x]++; return a; }), m = cnt.length, FX = i => (m > 1 ? i / (m - 1) : 1) * fw; let base = new Array(m).fill(0);
    for (let k = 0; k < N; k++) { if (!cnt.some(a => a[k])) continue; f.fillStyle = Art.col(k).a; f.beginPath(); for (let i = 0; i < m; i++) f.lineTo(FX(i), base[i] / N * fh); if (m === 1) f.lineTo(0, base[0] / N * fh); for (let i = m - 1; i >= 0; i--) { base[i] += cnt[i][k]; f.lineTo(FX(i), base[i] / N * fh + 0.4); } if (m === 1) f.lineTo(0, base[0] / N * fh); f.fill(); }
    t2.textContent = left === 1 ? `Every creature alive now comes from number ${last.fam[0] + 1} of generation 1. All other families died out. That happened in real life too, many times.` : `48 families started, ${left} ${left < 48 ? 'are left' : 'are still here'}. Every color is one family.`;
  }; draw(); album(); return what => { if (what === 'show' || what === 'theme' || what === 'start') { draw(); album(); } };
};

/* ---- The graph, and what it says in plain words ---- */
Panels.graph = box => {
  const c0 = board(210, 'How far they got, generation by generation'), words = el('div', { class: 'words' }), past = el('div', { class: 'row' }); box.append(part(null, c0, el('p', { class: 'muted legend' }, el('i', { style: 'background:var(--accent)' }), 'The best  ', el('i', { style: 'background:var(--gold-edge)' }), 'One from the middle')), words, past);
  const draw = () => {
    const H = App.run.hist, [c, w, h] = fit(c0); words.replaceChildren(); if (!H.length) return; const n = H.length, top = Math.max(0.5, ...H.map(g => g.best)) * 1.12, X = i => 34 + (n > 1 ? i / (n - 1) : 0.5) * (w - 44), Y = v => h - 24 - Math.max(0, v) / top * (h - 38), step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find(s => top / s <= 5) || 100;
    c.font = '500 12px Rubik, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let v = 0; v < top; v += step) { c.fillStyle = css('--border'); c.fillRect(34, Y(v), w - 44, 1); c.fillStyle = css('--muted'); c.fillText(+v.toFixed(1), 28, Y(v)); }
    c.textAlign = 'center'; const gs = Math.ceil(n / 5 / 5) * 5; for (let i = 0; i < n; i++) if (i === 0 || (i + 1) % gs === 0) c.fillText(i + 1, X(i), h - 9);
    for (const m of App.run.marks || []) { const x = X(m.gen); c.fillStyle = css('--muted'); c.fillRect(x, 6, 1.5, h - 30); c.textAlign = 'left'; c.fillText(m.text, x + 5, 12); }
    for (const [k, f, z] of [['mid', css('--gold-edge'), 2.5], ['best', css('--accent'), 3.5]]) { c.strokeStyle = f; c.lineWidth = z; c.lineJoin = 'round'; c.beginPath(); H.forEach((g, i) => c.lineTo(X(i), Y(g[k]))); if (n === 1) c.arc(X(0), Y(H[0][k]), 2, 0, 7); c.stroke(); }
    const last = H[n - 1], from = (App.run.marks || []).length ? App.run.marks[App.run.marks.length - 1].gen : 0, first = H[Math.min(from, n - 1)], say = t => words.append(el('p', {}, t)), F = v => App.fmt(v);
    if (n - from < 3) { say('Too early to say much. Wait for a few more generations.'); return; } let j = 0, jump = 0; for (let i = from + 1; i < n; i++) if (H[i].best - H[i - 1].best > jump) { jump = H[i].best - H[i - 1].best; j = i; }
    say(last.best > first.best * 1.1 ? `The best went from ${F(first.best)} to ${F(last.best)}. That's ${(last.best / Math.max(0.05, first.best)).toFixed(1)} times as much.` : 'No real progress yet. Good changes are rare, so it takes time.');
    if (jump > last.best * 0.12) say(`Biggest step: generation ${H[j].gen}, ${F(jump)} more at once. One child had a very lucky change.`);
    say(last.mid < last.best * 0.4 ? `One from the middle only makes ${F(last.mid)}. Most children are worse than their mother: random changes break more than they fix.` : `One from the middle makes ${F(last.mid)}. Most of the family can do it now.`);
    const still = n - App.bestAt; if (still > 20) say(`Nothing new for ${still} generations. They found something that works, and every small change makes it worse. Bigger changes or new ground can shake them up.`);
  }; draw();
  const slide = el('input', { type: 'range', min: 1, max: Math.max(2, App.run.hist.length - 1), value: 1, 'aria-label': 'Generation to race against', style: 'width:100%;accent-color:var(--accent);min-height:40px' }), go = el('button', { class: 'btn', onclick: () => App.thenNow(+slide.value) }), name = () => { go.textContent = `🏁 Generation ${slide.value} against today`; }; slide.oninput = name; name(); past.append(part('Race against the past', slide, go)); past.style.display = 'block';
  return what => { if (what === 'show' || what === 'theme' || what === 'start' || (what === 'gen' && App.set.pace === 'fast')) { slide.max = Math.max(2, App.run.hist.length - 1); draw(); } };
};

/* ---- Why does it work? With a look into the head of the one in front ---- */
Panels.why = box => {
  const head = board(250, 'The brain of the creature in front'), tx = (h, ...ps) => part(h, ...ps.map(p => el('p', { style: 'margin-bottom:7px' }, p)));
  box.append(part('Inside its head, right now', head, el('p', { class: 'muted' }, 'Left: what it feels. Middle: nerve cells. Right: its muscles. Bright lines are busy. On its body, a red band is a muscle that pulls right now.')),
    tx('How it works', '48 creatures try. The best 10 have children. A child gets its mother\'s brain, with small random changes. Then the children try.', 'Nobody explains walking to them. No creature learns anything in its life either: it keeps the brain it was born with. Only the family gets better.'),
    tx('What is like in nature', 'Changes are random, and most don\'t help. What works gets passed on more often. After many generations that adds up to things nobody planned.', 'There is no "perfect", only what fits here and now. Put good walkers on ice (Rules) and look what happens.'),
    tx('What is different in nature', 'In nature nobody sets a goal and nobody picks the best 10. What counts is who has children that live. Picking on purpose is what people do when they breed dogs or wheat. In our World there is no goal, so have a look there too.', 'Real changes happen in DNA, and a body and a brain grow from it. Here we change the numbers in the brain directly. Real animals also learn during their life, and evolution needs far more creatures and time.', 'Our creatures are flat, feel no pain and can walk through each other.'));
  const feel = ['', 'Clock', 'Clock', 'Tilt', 'Turning', 'Speed', 'Up, down', 'Height', 'Ground near', 'Ground far'];
  const draw = () => {
    const s = App.show, w = (App.lead && s && s.list.includes(App.lead) ? App.lead : s && s.list[0] || {}).w; if (!w || !w.g) return; const [c, W, H] = fit(head), J = w.P - 1, I = w.inp.length, g = w.g, k0 = 2 + 2 * w.P, HD = Phys.HID, f = css('--text'), good = css('--accent'), bad = css('--bad');
    const IX = 92, MX = W * 0.6, OX = W - 26, iy = i => 8 + (i - 1) * (H - 16) / (I - 2), hy = h => 26 + h * (H - 52) / (HD - 1), oy = o => 14 + (o - 0.5) * (H - 28) / J; c.lineCap = 'round';
    const line = (x1, y1, x2, y2, v) => { const a = Math.min(1, Math.abs(v) * 0.75); if (a < 0.06) return; c.globalAlpha = a; c.strokeStyle = v > 0 ? good : bad; c.lineWidth = 0.6 + a * 2.2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    let k = k0; for (let h = 0; h < HD; h++) for (let i = 0; i < I; i++, k++) if (i) line(IX, iy(i), MX, hy(h), g[k] / 512 * w.inp[i]); for (let o = 1; o <= J; o++) { k += 3; for (let h = 0; h < HD; h++) line(MX, hy(h), OX, oy(o), g[k++] / 512 * w.hid[h]); } c.globalAlpha = 1;
    const dot = (x, y, v, z) => { Art.blk(c, x - z / 2, y - z / 2, z, z, z * 0.3, css('--rim')); const q = z * (0.25 + 0.75 * Math.min(1, Math.abs(v))); Art.blk(c, x - q / 2, y - q / 2, q, q, q * 0.3, v > 0 ? good : bad); };
    for (let i = 1; i < I; i++) dot(IX, iy(i), w.inp[i], 8); for (let h = 0; h < HD; h++) dot(MX, hy(h), w.hid[h], 16); for (let o = 1; o <= J; o++) dot(OX, oy(o), w.out[o], 13);
    c.fillStyle = f; c.font = '500 12px Rubik, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; const lh = (H - 16) / (I - 2); let ly = -99; for (let i = 1; i < 10; i++) if (feel[i] && (i === 1 || feel[i] !== feel[i - 1]) && iy(i) - ly > 11) { ly = iy(i); c.fillText(feel[i], IX - 10, ly); } c.fillText('Joints', IX - 10, iy(9 + (J + 1) / 2)); c.fillText('Touch', IX - 10, iy(9 + J + (J + 1) / 2)); if (lh < 0) c.fillText('', 0, 0);
  }; let n = 0; draw(); return what => { if (what === 'draw' && ++n % 3 === 0) draw(); };
};
