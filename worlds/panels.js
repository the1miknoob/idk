'use strict';
/* Jar of Worlds: everything around the open jar. Finger tools, time keys, rules, guesses, chart, the why, keeping and sharing, two worlds side by side, the quiz. */
(() => {
  const J = Jar, { $, el } = J, W = Worlds, store = GS.store, panel = $('panel');
  const btn = (text, onclick, cls = 'btn', more) => el('button', { className: cls, textContent: text, onclick, ...more }), h2 = t => el('h2', { textContent: t }), p = t => el('p', { textContent: t });
  let tab = 'rules';
  const TABS = [['rules', '🎛', 'Rules'], ['guess', '🔮', 'Guess'], ['chart', '📈', 'Chart'], ['why', '💡', 'Why'], ['keep', '📤', 'Keep']];

  // ---------- Under the world: what the finger does, and time ----------
  J.pick = t => { J.tool = t; tools(); const x = J.d.tools.find(x => x[0] === t); if (x[3]) J.hint(x[3]); if (J.d.picked) J.d.picked(J.P[0].s, t); };
  function tools() { $('tools').replaceChildren(...J.d.tools.map(([k, ic, name]) => btn(`${ic} ${name}`, () => J.pick(k), J.tool === k ? 'on' : '', { 'aria-pressed': String(J.tool === k) }))); }
  const SPEEDS = [1, .5, .25, 4, 2];
  J.bar = () => {
    const ic = (icon, name, f) => btn(icon, f, 'icon-btn', { 'aria-label': name, title: name });
    $('play').replaceChildren(ic(J.run ? '⏸' : '▶', J.run ? 'Pause' : 'Go on', () => J.toggle()), ic('⏭', 'One small step', J.one), btn(J.speed + '×', () => { J.speed = SPEEDS[(SPEEDS.indexOf(J.speed) + 1) % SPEEDS.length]; J.bar(); }, 'btn', { 'aria-label': `Speed: ${J.speed} times. Tap to change`, title: 'Speed' }), ic('↺', 'Start again', J.again), ic('🔀', 'New start', J.fresh), ic(J.big ? '✕' : '⛶', J.big ? 'Leave the big view' : 'Big view', () => J.big_()));
  };
  J.big_ = () => J.big === true ? bigOff() : bigOn(); const bigFn = J.big; J.big = false; const bigOn = () => bigFn(true), bigOff = () => bigFn(false);
  J.words = () => { const s = J.P.map(p => J.d.say(p.s, p.o)); return s.length > 1 ? `${side(0)}: ${s[0]} ${side(1)}: ${s[1]}` : s[0] || ''; };
  J.line = () => { const t = J.words(); if ($('now').textContent !== t) $('now').textContent = t; };

  // ---------- Rules ----------
  const shown = (c, v) => c.f ? c.f(v) : c.of ? c.of[v] : typeof v === 'boolean' ? (v ? 'on' : 'off') : v <= c.min + (c.max - c.min) * .2 ? c.lo || 'little' : v >= c.max - (c.max - c.min) * .2 ? c.hi || 'a lot' : 'in between';
  function control(c, v, on, name = c.n) {
    if (c.own) return J.own[c.own](c, v, on);
    if (c.of) { const box = el('div', { className: 'keys2', role: 'group', 'aria-label': name }), fill = now => box.replaceChildren(...Object.keys(c.of).map(k => btn(c.of[k], () => { fill(k); on(k); }, k === now ? 'on' : '', { 'aria-pressed': String(k === now) }))); fill(v); return el('div', { className: 'ctl' }, el('span', {}, name), box); }
    if (typeof c.v === 'boolean') return el('label', { className: 'toggle' }, name, el('input', { type: 'checkbox', checked: v, onchange() { on(this.checked); } }));
    const out = el('output', { textContent: c.f ? c.f(v) : '' });
    return el('label', { className: 'ctl' }, el('span', {}, name, out), el('input', { type: 'range', min: c.min, max: c.max, step: c.st || 1, value: v, oninput() { out.textContent = c.f ? c.f(+this.value) : ''; if (!c.re) on(+this.value); }, onchange() { if (c.re) on(+this.value); } }), el('span', { className: 'ends' }, el('span', {}, c.lo || 'little'), el('span', {}, c.hi || 'a lot')));
  }
  J.own = {
    // who likes whom: tap a field to change it
    likes(c, v, on) {
      const COL = J.d.colors, names = J.d.colorNames, n = J.o.kinds, FACE = ['😡', '😡', '🙂', '❤', '❤'], WORD = ['hates', 'dislikes', 'does not mind', 'likes', 'loves'], VAL = [-4, -2, 0, 2, 4], box = el('div', { className: 'likes' }); box.style.gridTemplateColumns = `28px repeat(${n}, minmax(0, 1fr))`;
      const look = (b, i, j) => { const x = v[i * 6 + j], w = VAL.indexOf(x) < 0 ? 2 : VAL.indexOf(x); b.textContent = ['− −', '−', '0', '+', '+ +'][w]; b.style.background = ['#d92c4b', '#f3a0ae', '#d5dae8', '#9ce0c2', '#178a5f'][w]; b.style.color = w === 0 || w === 4 ? '#fff' : '#20294a'; b.setAttribute('aria-label', `${names[i]} ${WORD[w]} ${names[j]}`); };
      box.append(el('i')); for (let j = 0; j < n; j++) box.append(el('i', { style: 'background:' + COL[j], title: names[j] }));
      for (let i = 0; i < n; i++) { box.append(el('i', { style: 'background:' + COL[i], title: names[i] })); for (let j = 0; j < n; j++) { const b = el('button', { onclick() { v = v.slice(); const w = VAL.indexOf(v[i * 6 + j]); v[i * 6 + j] = VAL[(w + 1) % 5]; look(b, i, j); on(v); GS.sfx('click'); GS.say(b.getAttribute('aria-label')); } }); look(b, i, j); box.append(b); } }
      return el('div', { className: 'box' }, h2('Your rules: who likes whom?'), p('The color on the left feels something for the color on top. Tap a field to change it.'), box, el('div', { className: 'row' }, btn('🎲 Random rules', () => { const r = Math.random; J.rules({ ...J.o, m: v.map(() => VAL[r() * 5 | 0]) }, 1 + r() * 1e9 | 0); }, 'btn gold'), btn('0 All neutral', () => J.rules({ ...J.o, m: v.map(() => 0) }))));
    },
    // game of life: with how many neighbors a cell is born, and stays alive
    born(c, v, on) { const line = (off, text) => el('div', {}, p(text), el('div', { className: 'born' }, Array.from({ length: 9 }, (_, i) => btn(i, function () { v = v.slice(); v[off + i] = v[off + i] ? 0 : 1; this.className = v[off + i] ? 'on' : ''; this.setAttribute('aria-pressed', String(!!v[off + i])); on(v); }, v[off + i] ? 'on' : '', { 'aria-pressed': String(!!v[off + i]), 'aria-label': `${i} neighbors: ${off ? 'stays alive' : 'is born'}` })))); return el('div', { className: 'box' }, h2('Your rules'), line(0, 'A cell is born with this many neighbors:'), line(9, 'A living cell stays alive with this many:')); },
    // shell patterns: eight switches
    eight(c, v, on) { const box = el('div', { className: 'eight' }), dot = x => el('i', { className: x ? 'on' : '' }); const fill = () => box.replaceChildren(...Array.from({ length: 8 }, (_, i) => 7 - i).map(n => el('button', { 'aria-pressed': String(!!(v >> n & 1)), 'aria-label': `When above it is ${[4, 2, 1].map(b => n & b ? 'dark' : 'light').join(', ')}: ${v >> n & 1 ? 'dark' : 'light'}`, onclick() { v ^= 1 << n; on(v); fill(); box.children[7 - n].focus(); num.textContent = 'Rule ' + v; } }, dot(n & 4), dot(n & 2), dot(n & 1), el('br'), dot(v >> n & 1)))), num = el('b', { textContent: 'Rule ' + v }); fill(); return el('div', { className: 'box' }, h2('Your rules: eight switches'), p('Three cells above decide about the one below. Tap a picture to flip its answer.'), box, num); },
    // plants: what every letter turns into
    letters(c, v, on) { const names = ['Start', 'F becomes', 'X becomes'], box = el('div', { className: 'letters' }, names.map((n, i) => el('label', {}, n, el('input', { className: 'field', value: v[i], maxLength: 60, spellcheck: false, autocapitalize: 'off', onchange() { const w = v.slice(); w[i] = this.value.replace(/[^FX+\-\[\]]/gi, '').toUpperCase(); if (c.ok(w)) { v = w; on(v); } else GS.toast('Every [ needs a ], and the start can\'t be empty.', 2600); this.value = v[i]; } })))); return el('div', { className: 'box' }, h2('Your rules: letters'), p('F: grow forward. + and −: turn. [ ]: a side branch that comes back. X: only a bud.'), box); },
  };
  const side = i => J.wide ? ['Left', 'Right'][i] : ['Top', 'Bottom'][i];
  J.names = () => { const box = $('names'); box.replaceChildren(); if (!J.vs) return; const c = J.d.ctl.find(c => c.k === J.vs.k); J.P.forEach((q, i) => { const e = el('span', { textContent: `${c.n}: ${shown(c, J.vs.v[i])}` }); e.style.left = q.x + 10 + 'px'; e.style.top = q.y + 10 + 'px'; box.append(e); }); };
  const free = () => J.d.ctl.filter(c => !c.own);
  function versus(k) { const c = free().find(c => c.k === k) || free().find(c => J.d.vs && c.k === J.d.vs[0]) || free()[0], v = !k && J.d.vs ? J.d.vs.slice(1) : c.of ? Object.keys(c.of).slice(0, 2) : typeof c.v === 'boolean' ? [false, true] : [c.min, c.max]; J.exp = null; J.vs = { k: c.k, v }; J.build(); ui(); }
  function compare() {
    const c = J.d.ctl.find(c => c.k === J.vs.k);
    return el('div', { className: 'box' }, h2('Two worlds, one difference'), el('label', { className: 'ctl' }, el('span', {}, 'What is different?'), el('select', { className: 'field', onchange() { versus(this.value); } }, free().map(x => el('option', { value: x.k, textContent: x.n, selected: x.k === c.k })))),
      [0, 1].map(i => control(c, J.vs.v[i], v => { J.vs.v[i] = v; if (c.re) J.build(); else { J.P[i].o[c.k] = v; if (J.d.set) J.d.set(J.P[i].s, J.P[i].o, c.k); J.names(); } }, `${side(i)}: ${c.n}`)), p('Your finger touches both worlds at the same place.'), btn('✕ Back to one world', () => { J.vs = null; J.build(); ui(); }));
  }
  const same = (a, b) => Object.keys(b).every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
  function rules() {
    const d = J.d, box = [];
    if (J.vs) box.push(compare());
    if (d.sets) box.push(el('div', {}, h2(d.setsName || 'Start with'), el('div', { className: 'keys2' }, d.sets.map(([n, o]) => { const on = same(J.o, W.clean(d, o)); return btn(n, () => J.rules(o), on ? 'on' : '', { 'aria-pressed': String(on) }); }))));
    for (const c of d.ctl) if (!(J.vs && J.vs.k === c.k) && !c.hide) box.push(control(c, J.o[c.k], v => J.setRule(c, v)));
    if (d.extra) box.push(d.extra(J));
    box.push(el('div', { className: 'row' }, btn('↺ Normal rules', () => J.rules({}, d.seed || 7)), J.vs ? null : btn('⇄ Side by side', () => versus())));
    return box;
  }

  // ---------- "Try this": first your guess, then the world shows it ----------
  function begin(i, pick) {
    const t = J.d.tries[i]; Object.assign(J, { vs: t.vs ? { k: t.vs[0], v: t.vs.slice(1) } : null, data: null, size: null, seed: t.seed || J.d.seed || 7, o: W.clean(J.d, t.set || {}), run: true, speed: 1 });
    J.exp = null; J.build(); const e = J.exp = { i, pick, sec: t.sec || 6, left: t.sec || 6, go: t.go }; if (t.go) J.P.forEach(p => t.go(p.s, p.o)); J.bar(); $('hint').hidden = true;
    if (J.quiz) { J.quiz.asked = true; if (pick === t.ok) J.quiz.ok++; } J.mark(J.id, i); GS.sfx('click'); ui(); GS.say('Watch what happens.'); return e;
  }
  J.verdict = () => { const e = J.exp, t = J.d.tries[e.i], ok = e.pick === t.ok; e.left = 0; e.told = true; GS.sfx(ok ? 'point' : 'place'); if (tab === 'guess') ui(); else if (!J.big) GS.toast(ok ? 'Good guess! See “Guess”.' : 'Not quite. See “Guess”.', 2400); GS.say((ok ? 'Good guess! ' : 'Not quite. ') + t.t); };
  function ask(i) {
    const t = J.d.tries[i], e = J.exp && J.exp.i === i ? J.exp : null, was = J.done()[J.id][i];
    const box = el('div', { className: 'box ask' }, el('b', { textContent: t.q }));
    if (!e) { box.append(el('div', { className: 'row' }, t.a.map((a, n) => btn(a, () => begin(i, n))))); if (was) box.append(el('small', { className: 'muted', textContent: '✓ You guessed this one before.' })); return box; }
    if (!e.told) { box.append(p('Your guess: ' + t.a[e.pick]), el('div', { className: 'watch' }, el('i')), el('div', { className: 'row' }, btn('👀 Watch… or tell me now', () => J.verdict()))); return box; }
    box.append(el('div', { className: 'row' }, t.a.map((a, n) => btn((n === t.ok ? '✓ ' : n === e.pick ? '✗ ' : '') + a, null, 'btn' + (n === t.ok ? ' right' : n === e.pick ? ' wrong' : ''), { disabled: true })))), box.append(p((e.pick === t.ok ? 'Good guess! ' : 'Not quite. ') + t.t));
    box.append(J.quiz ? btn(J.quiz.at < 4 ? 'Next world ▶' : 'See your result', quizNext, 'btn gold') : el('div', { className: 'keys2' }, btn('↺ Watch again', () => begin(i, e.pick), ''), btn('Normal rules', () => J.rules({}, J.d.seed || 7), ''))); return box;
  }
  function guess() {
    if (J.quiz) return [el('p', { className: 'muted', textContent: `World ${J.quiz.at + 1} of 5 · right so far: ${J.quiz.ok}` }), ask(J.quiz.list[J.quiz.at][1]), btn('✕ Stop the quiz', () => { J.quiz = null; J.exp = null; ui(); })];
    return [p('Try this: guess first, then watch the world do it.'), ...J.d.tries.map((t, i) => ask(i))];
  }
  setInterval(() => { const e = J.exp, b = panel.querySelector('.watch i'); if (e && b) b.style.width = 100 * (1 - e.left / e.sec) + '%'; }, 200);

  // ---------- The quiz: five worlds, five guesses ----------
  async function quiz() { const l = W.LIST.slice(), list = []; while (list.length < 5) list.push([l.splice(Math.random() * l.length | 0, 1)[0].id, Math.random() * 3 | 0]); J.quiz = { list, at: 0, ok: 0 }; GS.played('worlds-quiz'); show(); }
  async function show() { const [id] = J.quiz.list[J.quiz.at], q = J.quiz; history[J.id ? 'replaceState' : 'pushState'](null, '', '#' + id); if (await J.open(id, { o: {}, tab: 'guess' })) { J.quiz = q; J.quiz.asked = false; ui('guess'); } }
  function quizNext() {
    const q = J.quiz; if (++q.at < 5) return show(); const b = GS.best('worlds-quiz', q.ok); GS.shareText = () => `I guessed ${q.ok} of 5 little worlds right`;
    $('card').replaceChildren(h2(['Tricky worlds!', 'Tricky worlds!', 'Not bad!', 'Well guessed!', 'Great eye!', 'All five right!'][q.ok]), el('p', { className: 'big', textContent: q.ok + ' of 5' }), p(b.isNew && !b.first ? 'Your best so far!' : `Your best: ${b.best} of 5`), el('div', { className: 'row' }, btn('▶ Five more', () => { $('overlay').classList.remove('show'); quiz(); }, 'btn primary'), btn('All jars', () => { J.quiz = null; J.home(); })));
    $('overlay').classList.add('show'); if (q.ok === 5) GS.confetti(); GS.sfx(q.ok > 2 ? 'win' : 'level');
  }
  $('quiz').onclick = quiz;

  // ---------- Chart ----------
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function sheet(id) { const c = $(id); if (!c || !c.clientWidth) return null; const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d)) { c.width = w * d; c.height = h * d; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.font = '500 12px Rubik, sans-serif'; return { g, w, h }; }
  const nice = v => Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en') : Math.abs(v) >= 20 ? String(Math.round(v)) : String(+v.toFixed(Math.abs(v) < 1 ? 2 : 1));
  J.graph = () => {
    if (tab !== 'chart' || !J.d) return; const d = J.d, a = sheet('lines');
    if (a) {
      const { g, w, h } = a, L = 8, B = 10; let lo = d.floor == null ? Infinity : d.floor, hi = d.top == null ? -Infinity : d.top; for (const l of J.hist) for (const r of l) for (const v of r) { if (v < lo) lo = v; if (v > hi) hi = v; } if (!isFinite(lo)) { lo = 0; hi = 1; } if (hi - lo < 1e-9) hi = lo + 1;
      const n = Math.max(40, J.hist[0].length), X = i => L + i / (n - 1) * (w - 2 * L), Y = v => h - B - (v - lo) / (hi - lo) * (h - 2 * B - 14); g.fillStyle = css('--border'); for (const f of [0, .5, 1]) g.fillRect(L, Math.round(Y(lo + (hi - lo) * f)), w - 2 * L, 1); g.fillStyle = css('--muted'); g.textAlign = 'left'; g.fillText(nice(hi), L, 15);
      J.hist.forEach((l, q) => d.lines.forEach(([, c], j) => { g.strokeStyle = c; g.lineWidth = 2.6; g.lineJoin = 'round'; g.setLineDash(q ? [5, 4] : []); g.beginPath(); l.forEach((r, i) => i ? g.lineTo(X(i), Y(r[j])) : g.moveTo(X(i), Y(r[j]))); g.stroke(); })); g.setLineDash([]);
      const k = $('key'), s = d.lines.map(([name], j) => J.hist.map(l => l.length ? nice(l[l.length - 1][j]) : '…').join(' / ')); if (k) k.querySelectorAll('b').forEach((b, j) => { b.textContent = s[j]; });
    }
    const b = d.bars && sheet('bars'); if (b) {
      const { g, w, h } = b, r = d.bars(J.P[0].s, J.P[0].o), n = r.v.length, m = Math.max(1e-9, ...r.v, ...(r.curve || [])), u = (w - 16) / n; g.fillStyle = r.c || css('--accent'); r.v.forEach((v, i) => { const x = v / m * (h - 34); g.beginPath(); W.rr(g, 8 + i * u + 1, h - 20 - x, Math.max(1, u - 2), x, Math.min(4, u / 3, x / 2)); g.fill(); });
      if (r.curve) { g.strokeStyle = css('--text'); g.lineWidth = 2; g.beginPath(); r.curve.forEach((v, i) => g.lineTo(8 + (i + .5) * u, h - 20 - v / m * (h - 34))); g.stroke(); } g.fillStyle = css('--muted'); g.textAlign = 'left'; g.fillText(r.x[0], 8, h - 5); g.textAlign = 'right'; g.fillText(r.x[1], w - 8, h - 5);
    }
  };
  function chart() {
    const d = J.d; return [d.lines ? el('div', {}, h2(d.chartName || 'Over time'), el('canvas', { className: 'graph', id: 'lines', role: 'img', 'aria-label': 'Chart: ' + d.lines.map(l => l[0]).join(', ') })) : null, d.lines ? el('div', { className: 'legend', id: 'key' }, d.lines.map(([n, c]) => el('span', {}, el('i', { style: 'background:' + c }), n + ' ', el('b')))) : null, J.vs ? p(`Full line: ${side(0).toLowerCase()}. Dashed: ${side(1).toLowerCase()}.`) : null,
      d.bars ? el('div', {}, h2(d.barsName), el('canvas', { className: 'graph', id: 'bars', role: 'img', 'aria-label': d.barsName })) : null, d.barsText ? p(d.barsText) : null, d.lines ? btn('📋 Copy the numbers', () => { const t = ['step\t' + d.lines.map(l => l[0]).join('\t'), ...J.hist[0].map((r, i) => `${(i + 1) * J.every}\t${r.map(v => +v.toFixed(3)).join('\t')}`)].join('\n'); navigator.clipboard.writeText(t).then(() => GS.toast('Copied. Paste it into a table.', 2200), () => GS.toast('Copying is blocked here.', 2000)); }) : null];
  }
  const why = () => [el('div', {}, h2('Why does it do that?'), p(J.d.why)), el('div', {}, h2('Where you see this in real life'), p(J.d.real)), el('div', {}, h2('To be honest'), p(J.d.honest)), el('p', { className: 'muted keys' }, 'Keys: arrows move a finger, Enter touches, Space pauses, . is one step, R starts again, N is a new start, F is the big view, I says what is going on.')];

  // ---------- Keeping it: saved jars, link, picture, film ----------
  function shot() {   // the world with its name below, as one picture
    const c = document.createElement('canvas'), bar = Math.round(44 * J.dpr); c.width = $('c').width; c.height = $('c').height + bar; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); J.paint(g, J.dpr, true); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, c.height - bar, c.width, bar); g.fillStyle = '#20294a'; g.font = `700 ${17 * J.dpr}px Rubik, sans-serif`; g.textBaseline = 'middle'; g.fillText(J.m.name, 14 * J.dpr, c.height - bar / 2); const w = g.measureText(J.m.name).width; g.font = `500 ${13 * J.dpr}px Rubik, sans-serif`; g.fillStyle = '#5b6584'; if (w + 200 * J.dpr < c.width) { g.textAlign = 'right'; g.fillText('Jar of Worlds · Mishmash', c.width - 14 * J.dpr, c.height - bar / 2); } return c;
  }
  async function give(blob, name) { const f = typeof File === 'function' && new File([blob], name, { type: blob.type }); if (f && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); GS.toast('Saved: ' + name, 2200); }
  const MIME = window.MediaRecorder && $('c').captureStream ? ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) : null;
  function film(b) {   // ✏️ EDIT: SEC = how long a film is
    const SEC = 6, r = new MediaRecorder($('c').captureStream(30), { mimeType: MIME, videoBitsPerSecond: 5e6 }), parts = [], id = J.id; b.disabled = true; let n = SEC; b.textContent = `⏺ ${n}`.replace('⏺', '🎥'); if (!J.run) J.toggle(true);
    r.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; r.onstop = () => { b.disabled = false; b.textContent = '🎥 Film 6 seconds'; if (J.id === id && parts.length) give(new Blob(parts, { type: MIME.split(';')[0] }), `jar-${id}.${MIME.includes('mp4') ? 'mp4' : 'webm'}`); }; r.start(500);
    const t = setInterval(() => { n--; b.textContent = `🎥 ${n}`; if (n <= 0 || J.id !== id) { clearInterval(t); r.stop(); } }, 1000);
  }
  function keep() {
    const name = el('input', { className: 'field', maxLength: 40, placeholder: 'Name of your jar', 'aria-label': 'Name of your jar' });
    return [el('div', { className: 'box' }, h2('Keep this jar'), p('Its rules, its start and what you drew are saved on your shelf.'), name, btn('🏷 Put it on my shelf', () => { const l = store.get('worlds-saved', []), list = Array.isArray(l) ? l : []; if (list.length > 39) return GS.toast('Your shelf is full (40 jars). Throw one away first.', 2600); list.unshift(J.link(name.value.trim())); store.set('worlds-saved', list); GS.sfx('point'); GS.toast('It stands on your shelf now.', 2000); GS.result('worlds-saved', list.length); }, 'btn primary')),
      el('div', { className: 'box' }, h2('Show it to somebody'), el('div', { className: 'shots' }, btn('🔗 Copy link', () => GS.copyLink(location.href.split('#')[0] + '#j=' + GS.pack(J.link()), '🔗 Copied. Your friend gets the same world.')), btn('📷 Picture', () => shot().toBlob(b => give(b, `jar-${J.id}.png`), 'image/png')), MIME ? btn('🎥 Film 6 seconds', function () { film(this); }) : null, btn('⛶ Big view', () => J.big_())), p('The big view is made for a classroom screen.'))];
  }

  // ---------- Putting it together ----------
  const PANELS = { rules, guess, chart, why, keep };
  function ui(t) {
    if (t) tab = t; tools(); J.bar(); J.line();
    $('tabs').replaceChildren(...TABS.map(([k, ic, name]) => el('button', { role: 'tab', className: k === tab ? 'on' : '', 'aria-selected': String(k === tab), onclick() { ui(k); $('tabs').querySelector('.on').focus(); panel.scrollTop = 0; } }, ic, el('span', { textContent: name }))));
    panel.replaceChildren(...PANELS[tab]().flat().filter(Boolean)); J.graph();
  }
  J.ui = ui; J.begin();
})();
