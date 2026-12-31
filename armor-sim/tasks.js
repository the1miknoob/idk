// The 40 challenges: every try is checked by the simulation itself, always with the same number of blocks, so it's fair on every device
'use strict';
(() => {
  const { AR, E, el, btn, side, save, keep, S, show, fire, say, slider, info, seg } = App, { LIST, STARS, plate, wall, weight } = window.ArmorTasks, V = window.Vehicles, copy = x => JSON.parse(JSON.stringify(x));
  let k = 0, st = {}, tries = 0, head, fireKey, stamp = null; const nm = App.named, low = id => { const s = nm(id); return s === 'Panzerfaust' || s === 'RPG rocket' ? s : s.charAt(0).toLowerCase() + s.slice(1); }, a = id => (/^(8|RPG)/.test(nm(id)) ? 'an ' : 'a ') + low(id), A = id => a(id).replace(/^a/, 'A'), stars = i => save.tasks[LIST[i].id] | 0, sum = () => LIST.reduce((t, _, i) => t + stars(i), 0), row = n => '★★★'.slice(0, n) + '☆☆☆'.slice(n), hold = v => v === 'stop' || v === 'rico', beaten = (q, r) => r.fate === 'destroyed' || r.fate === 'knocked' || q.stuck && r.fate === 'stuck' || q.gun && r.fate === 'nogun';
  const armor = q => (q.r ? copy(E.ARMORS.find(a => a.id === q.r).plates) : plate(q.t, q.a));
  const ASK = {
    tilt: q => `${A(q.s)} flies at a plate of ${q.t} mm. Find the smallest tilt that keeps it out. Less tilt, more stars.`, gun: q => `${q.r ? E.ARMORS.find(a => a.id === q.r).name : `${q.t} mm of steel${q.a ? `, tilted ${q.a}°` : ''}`}. Which is the smallest shell that gets through? Smaller, more stars.`,
    far: q => `${A(q.s)} against ${q.t} mm of steel${q.a ? `, tilted ${q.a}°` : ''}. How far away can it start and still get through? Further, more stars.`, spot: q => `${AR.vehOf(q.veh).name}, seen from ${{ front: 'the front', rear: 'behind', top: 'above' }[q.f]}. You only have ${a(q.s)}. ${q.stuck ? 'Tap a place where a hit stops it from driving on.' : q.gun ? 'Tap a place where a hit breaks its gun.' : 'Tap a place where a hit puts it out of action.'} Fewer tries, more stars.`,
    build: q => `Build armor that stops ${q.s.length > 1 ? `these ${q.s.length} shells, one after the other: ${q.s.map(low).join(', ')}` : a(q.s[0])}. Lighter, more stars.`,
  };
  const speed = (id, d) => Math.round(AR.speedAt(AR.projOf(id), d || 0)), stage = (q, i = 0) => (q.k === 'spot' ? { proj: q.s, v: speed(q.s, q.d), veh: q.veh, from: q.f, at: st.at, budget: AR.TANK[0] } : { proj: q.k === 'gun' ? st.g : q.k === 'build' ? q.s[i] : q.s, v: q.k === 'far' ? speed(q.s, st.d) : 0, plates: q.k === 'tilt' ? plate(q.t, st.a) : q.k === 'build' ? wall(st.b) : armor(q), budget: AR.FAIR });
  let raf = 0; const preview = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const q = LIST[k], j = stage(q); show([q.k === 'spot' ? { ...j, idle: 1 } : j]); }); };
  function list() { const g = el('div', { cls: 'dots' }); LIST.forEach((q, i) => { const n = stars(i), b = el('button', { type: 'button', cls: (n ? 'done ' : '') + (i === k ? 'on' : ''), on: { click: () => task(i) } }, String(i + 1), el('small', { text: n ? row(n) : '·' })); b.setAttribute('aria-label', `Challenge ${i + 1}: ${q.n}, ${n} of 3 stars`); g.append(b); }); return el('details', {}, el('summary', { text: `All 40 challenges · ${sum()} of 120 stars` }), el('div', {}, g)); }
  const top = q => el('div', { cls: 'fact', text: `Challenge ${k + 1} of ${LIST.length} · ${stars(k) ? row(stars(k)) : 'not solved yet'}` });
  function task(i) {
    k = i; save.taskAt = i; keep(); tries = 0; const q = LIST[i]; stamp = null;
    st = { a: 20, d: 300, g: q.g && q.g[Math.floor(q.g.length / 2)], b: q.k === 'build' ? { l: Array.from({ length: q.layers }, (_, j) => [q.mats[0], j ? 0 : Math.max(q.step, Math.round(q.max * 0.15 / q.step) * q.step)]), a: 0, k: 0 } : null, at: null };
    if (q.k === 'spot') { const b = V.bbox(AR.vehOf(q.veh), false); st.at = q.f === 'front' ? AR.aimOf(AR.vehOf(q.veh)) : q.f === 'top' ? [b[0] + (b[1] - b[0]) * 0.3, b[3]] : [b[1], b[2] + (b[3] - b[2]) * 0.55]; }
    ui(); preview();
  }
  function ui(res) {
    const q = LIST[k]; side.textContent = ''; head = el('div'); head.append(...(res || [say(q.n, ASK[q.k](q))])); fireKey = btn('🔥 Fire!', shoot, 'gold fire'); side.append(top(q), head); const change = () => { if (S.on) return; stamp = null; preview(); };
    if (q.k === 'tilt') side.append(slider('Tilt', 0, 75, 1, st.a, v => v + '°', v => { st.a = v; change(); }), fireKey);
    if (q.k === 'far') side.append(slider('Distance', 0, 3000, 100, st.d, v => `${v} m: ${speed(q.s, v)} m/s`, v => { st.d = v; change(); }), fireKey);
    if (q.k === 'spot') side.append(fireKey, el('p', { cls: 'fact', text: 'Tap the tank to aim. With the keyboard: click the picture, then use the arrow keys.' }));
    if (q.k === 'gun') { const g = el('div', { cls: 'picks', role: 'group', 'aria-label': 'Shell, small to big' }); q.g.forEach(id => g.append(el('button', { type: 'button', text: nm(id), cls: id === st.g ? 'on' : '', 'aria-pressed': String(id === st.g), on: { click: () => { if (S.on) return; st.g = id; for (const b of g.children) { b.classList.toggle('on', b.textContent === nm(id)); b.setAttribute('aria-pressed', b.textContent === nm(id)); } change(); } } }))); side.append(el('div', { cls: 'lab', text: 'From small to big' }), g, fireKey); }
    if (q.k === 'build') build(q, change);
    side.append(list()); side.scrollTop = 0;
  }
  function build(q, change) {
    const lim = STARS[q.id] || [0, 0, 0], m = el('div', { cls: 'meter' }, el('i')), line = el('div', { cls: 'lab' }), box = el('div', { style: 'display:grid;gap:10px' });
    const now = () => { const w = Math.round(weight(st.b, E.MATERIALS)), ok = w <= lim[2] && st.b.l.some(l => l[1] > 0); m.firstChild.style.width = Math.min(100, 100 * w / lim[2]) + '%'; m.classList.toggle('over', w > lim[2]); line.textContent = ''; line.append(el('b', { text: `${w} kg` }), ` for each square metre of front. ${w > lim[2] ? 'Too heavy!' : ''} ★★★ up to ${lim[0]}, ★★ up to ${lim[1]}, ★ up to ${lim[2]}`); fireKey.disabled = !ok; }, all = () => { now(); change(); };
    st.b.l.forEach((l, j) => { const s = el('select', { 'aria-label': `Layer ${j + 1}: made of`, on: { change: () => { l[0] = s.value; all(); } } }, ...q.mats.map(x => el('option', { value: x, text: E.MATERIALS[x].name }))); s.value = l[0]; box.append(el('div', {}, q.mats.length > 1 ? s : '', slider(q.layers > 1 ? `Layer ${j + 1}` : E.MATERIALS[l[0]].name, 0, q.max, q.step, l[1], v => (v ? v + ' mm' : 'none'), v => { l[1] = v; all(); }))); });
    if (q.tilt) box.append(slider('Tilt', 0, 70, 1, st.b.a, v => v + '°', v => { st.b.a = v; all(); })); if (q.skirt) box.append(slider('Thin plate in front', 0, 20, 1, st.b.k, v => (v ? v + ' mm' : 'none'), v => { st.b.k = v; all(); }));
    side.append(line, m, fireKey, box); now();
  }
  function shoot() {
    const q = LIST[k]; fireKey.disabled = true; tries++; for (const x of side.querySelectorAll('.side input, .side select, input, select')) x.disabled = true;
    const go = i => { stamp = r => (q.k === 'tilt' || q.k === 'build' ? (hold(r.v) ? ['Held!', 1] : null) : q.k === 'spot' ? (beaten(q, r) ? [r.fate === 'destroyed' ? 'Destroyed' : r.fate === 'stuck' ? 'Can\'t move' : r.fate === 'nogun' ? 'Gun broken' : 'Out of action', 1] : null) : r.v === 'pen' ? ['Through!', 1] : null); if (i || S.fired) show([stage(q, i)]); else S.reels[0].job = stage(q, i);
      fire(([r]) => { if (q.k === 'build' && hold(r.v) && i < q.s.length - 1) { GS.toast(`${nm(q.s[i])}: stopped. Next one!`); setTimeout(() => { if (LIST[k] === q && App.mode === App.modes.tasks) go(i + 1); }, 700); } else judge(q, r, i); }); }; go(0);
  }
  function judge(q, r, i) {
    const lim = STARS[q.id] || [0, 0, 0]; let n = 0, why = App.modes.course.tell(r); why = why.charAt(0).toUpperCase() + why.slice(1);
    if (q.k === 'tilt') { if (hold(r.v)) { n = st.a <= lim[0] ? 3 : st.a <= lim[1] ? 2 : 1; why += n < 3 ? ' It works with less tilt, too.' : ` ${st.a}° is as good as it gets.`; } else why += r.v === 'spall' ? ' That doesn\'t count as held.' : ' Tilt it more.'; }
    if (q.k === 'far') { if (r.v === 'pen') { n = st.d >= lim[0] ? 3 : st.d >= lim[1] ? 2 : 1; why += n < 3 ? ' You can go further away.' : ' You can\'t go much further.'; } else why += ' Go closer.'; }
    if (q.k === 'gun') { const at = q.g.indexOf(st.g), best = lim[0]; if (r.v === 'pen') { n = at <= best ? 3 : at === best + 1 ? 2 : 1; why += n < 3 ? ' A smaller one can do it, too.' : ' And nothing smaller can.'; } else why += ' Try another one.'; }
    if (q.k === 'spot') { if (beaten(q, r)) n = tries < 2 ? 3 : tries < 4 ? 2 : 1; why = `${r.text || why}${n ? '' : ' Aim somewhere else: where is the armor thin, and what\'s behind it?'}`; }
    if (q.k === 'build') { const w = Math.round(weight(st.b, E.MATERIALS)); if (hold(r.v)) { n = w <= lim[0] ? 3 : w <= lim[1] ? 2 : 1; why = `${q.s.length > 1 ? 'All of them stopped' : 'Stopped'}, with ${w} kg.${n < 3 ? ` Under ${lim[n === 2 ? 0 : 1] + 1} kg you get another star.` : ''}`; } else why = `${nm(q.s[i])}: ${App.modes.course.tell(r)} ${r.v === 'spall' ? 'Pieces flying around inside don\'t count as stopped. A gap or something softer behind can help.' : 'Make it thicker, tilt it or try another material.'}`; }
    const old = stars(k), won = sum(); if (n > old) { save.tasks[q.id] = n; keep(); GS.result('armor-stars', sum()); if (!old) GS.result('armor-tasks', LIST.filter((_, j) => stars(j)).length); } if (n) { GS.sfx(n === 3 ? 'win' : 'point'); if (n === 3 && old < 3) GS.confetti(); }
    const next = LIST.findIndex((_, j) => j > k && !stars(j)), nx = next < 0 ? LIST.findIndex((_, j) => !stars(j)) : next, out = [say(n ? `${row(n)} Solved!` : 'Not yet', why)]; if (n) out.push(btn(nx < 0 ? 'More stars' : 'Next challenge', () => task(nx < 0 ? Math.max(0, LIST.findIndex((_, j) => stars(j) < 3)) : nx), (n === 3 ? 'primary' : '') + ' wide')); if (n && out[1]) out[1].style.marginTop = '10px';
    ui(out); fireKey.textContent = '🔥 Try again'; if (won < sum() && sum() === 120) GS.toast('All 120 stars!'); GS.say((n ? `Solved, ${n} stars. ` : 'Not yet. ') + why);
  }
  function aim(x, y) { const q = LIST[k]; if (q.k !== 'spot' || S.on) return; const p = [Math.round(x), Math.round(y)]; if (!V.entryPoint(AR.vehOf(q.veh), { from: q.f, tilt: 0, at: p })) { GS.toast('That line misses the armor. Tap on the tank.'); return; } st.at = p; stamp = null; if (S.fired) preview(); else { S.reels[0].job = { ...stage(q), idle: 1 }; App.loop(); } }
  App.modes.tasks = { open(x) { const f = LIST.findIndex((_, i) => !stars(i)); task(x && x.i >= 0 && x.i < 40 ? x.i | 0 : f < 0 ? 0 : f); }, tap: aim, stamp: r => stamp && stamp(r), link: () => ({ i: k }),
    key(e) { const q = LIST[k], d = { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (q.k !== 'spot' || !d || S.on) return false; const t = q.f === 'top'; if (t ? /Up|Down/.test(e.key) : /Left|Right/.test(e.key)) return false; aim(st.at[0] + (t ? d * 90 : 0), st.at[1] + (t ? 0 : d * 60)); return true; } };
})();
