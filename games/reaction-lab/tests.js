/* Reaction Lab, the 16 tests. Each one gets a Run (stage.js) and gives back { score, share, bars, note }: score null = it was guessing.
   They all know three ways: the test (always the same, so you can compare), an exercise with levels (x.drill), and the short form in the 60-second check (x.n). */
'use strict';
const TESTS = {};
const say = (ic, h, p = '') => `<div class="say"><div class="ico">${ic}</div><h2>${h}</h2><p>${p}</p></div>`;
const fairly = (x, m, least) => { const s = m.sum(); return { score: C.fair(s, least), share: s.share, right: s.right, of: s.n, bars: s.times, mean: s.mean }; };
const clock = s => (Math.round(s / 10) / 100).toFixed(2);

// ---- Speed ----
async function simple(x, ear) { // reaction and sound: five rounds, only real answers count
  const n = x.n || 5, m = new C.Timed(Array.from({ length: n }, () => ({ want: 'tap' }))); let missed = 0;
  while (!m.over) {
    x.paint(ear ? 'speed' : 'red', x.dots(n) + (ear ? say('👂', 'Listen…', 'Tap when you hear the beep.') : say('⏳', 'Wait for green…')));
    const v = ear ? await x.listen(m, C.pause(x.r, 1500)) : await x.round(m, C.pause(x.r, x.n ? 900 : 1100, x.n ? 700 : 1000), () => x.paint('green', x.dots(n) + say('👆', 'NOW!')), 3000, true);
    if (v === 'right') { const ms = Math.round(m.done[m.done.length - 1].ms); x.marks.push(1); GS.sfx('point'); x.paint(ear ? 'speed' : 'blue', x.dots(n) + say('⏱', ms + ' ms', m.over ? '' : 'Get ready for the next one')); GS.say(ms + ' milliseconds'); if (!m.over) await x.rest(x.n ? 750 : 1150); }
    else if (v === 'early') { GS.sfx('error'); x.paint('blue', x.dots(n) + say('😅', 'Too soon!', ear ? 'Wait for the beep. That one doesn’t count.' : 'Wait for the green. That one doesn’t count.')); GS.say('Too soon'); await x.rest(1500); }
    else if (v === 'gone' && ++missed) { x.paint('blue', x.dots(n) + say('💤', 'Still there?', ear ? 'Hear nothing? Check the volume. Tap to go on.' : 'Tap to go on.')); GS.say('Tap to go on'); await x.tap(); }
  }
  const s = m.sum(); return { score: Math.round(s.mean), share: 1, bars: s.times, unit: 'ms', note: s.early ? `${s.early} false start${s.early > 1 ? 's' : ''}, not counted.` : '' };
}
TESTS.reaction = x => simple(x, false);
TESTS.sound = async x => {
  if (GS.muted) { x.paint('speed', say('🔇', 'The sound is off', 'This test needs it.') + '<div class="row"><button type="button" class="btn light real" id="ear-on">🔊 Turn it on</button></div>'); await x.hold(ok => $('ear-on').onclick = () => { GS.setMuted(false); ok(); }); }
  if (!await hear(x)) return { score: null, why: 'This browser doesn’t let the page make sounds.' };
  x.paint('speed', say('🔊', 'This is the beep', 'Hear nothing? Check the volume. Bluetooth makes you slower here.')); await x.wait(250); beep(.1); await x.wait(1300); return simple(x, true);
};
TESTS.choice = async x => {
  const d = x.drill ? C.DRILLS.choice(x.level) : { n: x.n || 12, pads: 4, limit: 2500 }, home = d.pads === 4 ? 'dfjk' : '', list = Array.from({ length: d.pads }, (_, i) => ({ key: String(i + 1), keys: [String(i + 1), ...(home ? [home[i]] : d.pads === 2 ? [i ? 'ArrowRight' : 'ArrowLeft'] : [])], label: `<span class="sr">Block ${i + 1}</span>` })), m = new C.Timed(C.even(list.map(p => p.key), d.n, x.r).map(want => ({ want })));
  x.paint('speed', x.dots(d.n) + x.pads(list, 'lights n' + d.pads) + '<p class="foot">Tap the block that lights up</p>'); const el = [...arena.querySelectorAll('.pad')]; await x.wait(700);
  while (!m.over) { const b = el[m.now.want - 1], v = await x.round(m, 420 + x.r() * 750, () => b.classList.add('lit'), d.limit); b.classList.remove('lit'); if (v === 'right' || v === 'wrong') { x.mark(v === 'right'); x.foot(v === 'right' ? '' : 'That was block ' + m.done[m.done.length - 1].want); } else if (v === 'early') { x.foot('Too soon. Wait for the light.'); GS.sfx('error'); await x.wait(700); } await x.wait(v === 'wrong' ? 450 : 160); }
  return fairly(x, m, .6);
};
TESTS.go = async x => {
  const d = x.drill ? C.DRILLS.go(x.level) : { n: 20, stops: 6, limit: 900 }, m = new C.Timed(C.goList(d.n, d.stops, x.r));
  x.paint('dark', x.dots(d.n) + '<div class="traffic"><b></b></div><p class="foot">Green: tap. Red: hold still.</p>'); const b = arena.querySelector('.traffic'), t = b.firstChild; await x.wait(800);
  while (!m.over) { const go = m.now.want, v = await x.round(m, 550 + x.r() * 750, () => { b.className = 'traffic ' + (go ? 'go' : 'stop'); t.textContent = go ? 'TAP' : 'STOP'; }, d.limit); if (v === 'right' || v === 'wrong') { x.mark(v === 'right', !!go || v === 'wrong'); x.foot(v === 'right' ? '' : go ? 'Too slow, the light went out' : 'That was red'); } else if (v === 'early') { x.foot('Too soon. Wait for the light.'); GS.sfx('error'); } await x.wait(v === 'right' ? 90 : 420); b.className = 'traffic'; t.textContent = ''; if (v === 'early') await x.wait(500); }
  const f = fairly(x, m, .75), slips = m.done.filter(q => !q.want && !q.good).length; f.note = slips ? `You tapped ${slips} of ${d.stops} red ones.` : 'Not one red one tapped!'; return f;
};

// ---- Memory ---- one more each time (or always the same number in an exercise)
async function longer(x, id, start, tries, one) {
  const d = x.drill ? C.DRILLS[id](x.level) : null, s = new C.Span(start, tries); let right = 0, i = 0, sum = 0;
  if (d) { while (i < d.rounds) { const v = await one(d.n, x.dots(d.rounds)); i++; if (v === 1) right++; x.marks.push(v === 1); } return { score: right, share: right / d.rounds, right, of: d.rounds }; }
  if (x.n) { while (i < x.n) { const v = await one(4 + i, x.dots(x.n)); i++; sum += v; x.marks.push(v === 1); } return { score: sum / x.n, share: sum / x.n }; }
  while (!s.over) { const n = s.n, v = await one(n, `<div class="lives">${'<i></i>'.repeat(s.left)}</div>`, s); s.answer(v === 1); if (tries > 1 && !s.over && v !== 1 && s.best) x.next = 'One more try'; } return { score: s.best, share: 1, rounds: s.rounds, note: x.note || '' };
}
TESTS.memory = x => longer(x, 'memory', 3, 1, async (n, top, s) => {
  const number = C.digits(n, x.r), ms = 1200 + n * 600; x.free = false; x.paint('memory', `${top}<div class="say"><p>${n} digit${n > 1 ? 's' : ''}</p><div class="num" style="font-size:clamp(30px,${Math.round(90 / Math.max(5, n))}vw,76px)">${number}</div><div class="timebar"><div id="tb"></div></div></div>`); GS.say(number.split('').join(' ')); const tb = $('tb'); tb.animate([{ width: '100%' }, { width: '0%' }], { duration: ms, fill: 'forwards' }); await x.wait(ms);
  x.free = true; x.paint('memory', `<div class="say"><h2>What was the number?</h2><form id="m-form"><input class="num-input real" id="m-in" inputmode="none" autocomplete="off" maxlength="40" aria-label="Your answer"><div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'back', 0, 'ok'].map(k => `<button type="${k === 'ok' ? 'submit' : 'button'}" class="btn real${k === 'ok' ? ' gold' : ''}" data-n="${k}"${k === 'back' ? ' aria-label="Delete the last digit"' : ''}>${k === 'back' ? '←' : k === 'ok' ? 'OK' : k}</button>`).join('')}</div></form></div>`);
  const inp = $('m-in'), form = $('m-form'); inp.focus({ preventScroll: true }); form.onclick = e => { const b = e.target.closest('[data-n]'); if (!b || b.dataset.n === 'ok') return; inp.value = b.dataset.n === 'back' ? inp.value.slice(0, -1) : inp.value + b.dataset.n; GS.tone(500, .03, 'sine', .05); };
  form.onpointerup = e => { const b = e.target.closest('[data-n]'); x.kinds[!b ? 'k' : e.pointerType === 'mouse' ? 'm' : 't']++; }; const v = await x.hold(ok => form.onsubmit = e => { e.preventDefault(); const t = inp.value.replace(/\D/g, ''); if (t) ok(t); else inp.focus(); });
  x.free = false; const good = v === number; good ? GS.sfx('point') : GS.sfx('lose'); if (!good && s && (s.best || s.n <= s.least)) { x.note = `The number was <b class="mono">${number}</b><br>You typed <s class="mono">${v}</s>`; return 0; } x.paint('memory', say(good ? '✅' : '❌', good ? 'Right!' : 'Not quite', good ? number : `It was <b class="mono">${number}</b><br>You typed <s class="mono">${v}</s>`) + (good ? '<button type="button" class="btn light" id="m-next" data-key="tap">Next →</button>' : '')); GS.say(good ? 'Right' : 'Not quite. It was ' + number); await x.rest(good ? 1300 : 2300); return good ? 1 : 0;
});
TESTS.grid = x => longer(x, 'grid', 3, 2, async (n, top) => {
  const side = C.gridFor(n), lit = new Set(C.cells(side, n, x.r).map(String)); x.only = true; x.keys = {}; x.free = false;
  x.paint('memory', `${top}<div class="board" style="--n:${side}">${Array.from({ length: side * side }, (_, i) => `<button type="button" class="cell" data-key="${i}" aria-label="Row ${Math.floor(i / side) + 1}, column ${i % side + 1}"></button>`).join('')}</div><p class="foot">${x.next || n + ' squares'}</p>`); x.next = ''; const cell = arena.querySelectorAll('.cell'), all = on => lit.forEach(i => cell[i].classList.toggle('lit', on));
  await x.wait(520); await x.seen(() => all(true)); await x.wait(700 + n * 130); all(false); x.foot('Your turn'); x.free = true; const off = arrows(x, arena.querySelector('.board')); let found = 0, bad = false;
  while (found < n && !bad) { const p = await x.tap(), b = cell[p.key]; if (!b || b.classList.contains('lit')) continue; if (lit.has(p.key)) { found++; b.classList.add('lit'); GS.tone(520 + found * 40, .05, 'sine', .08); } else { bad = true; b.classList.add('no'); GS.sfx('error'); } }
  off(); x.free = false; if (bad) { lit.forEach(i => cell[i].classList.contains('lit') || cell[i].classList.add('miss')); x.foot('It was these'); GS.say('Not quite'); await x.rest(1500); } else { x.foot('Right!'); GS.say('Right'); await x.wait(420); } return bad ? found / n * .8 : 1;
});
TESTS.order = x => longer(x, 'order', 4, 2, async (n, top) => {
  x.only = true; x.keys = {}; x.free = true; x.paint('memory', `${top}<div class="field-of"></div><p class="foot">${x.next || 'Look first. Then tap 1, 2, 3…'}</p>`); x.next = ''; const box = arena.querySelector('.field-of'), size = n > 12 ? 48 : 56, spot = C.places(n, box.clientWidth, box.clientHeight, size, x.r);
  box.innerHTML = spot.map(([a, b], i) => `<button type="button" class="tile" data-key="${i + 1}" style="left:${a}px;top:${b}px;width:${size}px;height:${size - 5}px">${i + 1}</button>`).join(''); const tile = [...box.children], off = arrows(x, box); let next = 1, bad = false;
  while (next <= n && !bad) { const p = await x.tap(), b = tile[p.key - 1]; if (!b || b.disabled) continue; if (+p.key === next) { next++; b.disabled = true; b.classList.add('gone'); GS.tone(480 + next * 36, .05, 'sine', .08); if (next === 2) tile.forEach((q, i) => { if (i) { q.classList.add('hide'); q.textContent = ''; q.setAttribute('aria-label', 'Hidden number'); } }); } else { bad = true; b.classList.add('no'); GS.sfx('error'); } }
  off(); if (bad) { tile.forEach((q, i) => { q.classList.remove('hide'); q.textContent = i + 1; }); x.foot(`${next} was next`); await x.rest(1600); } else { x.foot('Right!'); await x.wait(420); } return bad ? 0 : 1;
});
TESTS.twoback = async x => {
  const d = x.drill ? C.DRILLS.twoback(x.level) : { back: 2, pace: 1900, n: 22, hits: 6 }, list = C.backList(d.n, d.back, d.hits, [0, 1, 2, 3, 4, 5], x.r), taps = [], how = d.back === 1 ? 'the one before' : `${d.back} before`;
  x.paint('memory', `${x.dots(d.n)}<div class="figure"></div><p class="foot">Tap when it’s the same as ${how}</p>`); const f = arena.querySelector('.figure'); await x.wait(1100);
  for (let i = 0; i < d.n; i++) { f.className = 'figure'; f.innerHTML = A.fig(list[i].kind); const dot = arena.querySelectorAll('.progress-dots i')[i]; dot.className = 'on'; let done = false; x.onpress = () => { if (done) return; done = true; taps.push(i); const ok = list[i].hit; f.className = 'figure ' + (ok ? 'yes' : 'nope'); ok ? GS.tone(720, .07, 'sine', .1) : GS.sfx('error'); }; await x.wait(d.pace * .74); f.innerHTML = ''; await x.wait(d.pace * .26); if (list[i].hit && !done) { dot.className = 'no'; f.className = 'figure miss'; } } x.onpress = null;
  const s = C.backScore(list, taps); return { score: s.score, share: x.drill ? Math.max(0, s.ok / d.hits - s.no / d.hits) : s.share, right: s.ok, of: d.hits, note: `Found ${s.ok} of ${d.hits}${s.no ? `, and ${s.no} wrong tap${s.no > 1 ? 's' : ''}` : ''}.` };
};

// ---- Focus ----
TESTS.colors = async x => {
  const d = x.drill ? C.DRILLS.colors(x.level) : { n: x.n || 16, clash: .5, limit: 4000 }, m = new C.Timed(C.colorList(d.n, d.clash, x.r));
  x.paint('focus', x.dots(d.n) + '<div class="wordbox"></div>' + x.pads(C.COLORS.map((c, i) => ({ key: c, keys: [String(i + 1), c[0]], label: c[0].toUpperCase() + c.slice(1), style: `--pad:${A.INK[c]}` })), 'inks') + '<p class="foot">Which color are the letters?</p>'); const w = arena.querySelector('.wordbox'); await x.wait(900);
  while (!m.over) { const t = m.now, v = await x.round(m, 380 + x.r() * 300, () => { w.textContent = t.word.toUpperCase(); w.style.color = A.INK[t.want]; }, d.limit); if (v === 'right' || v === 'wrong') { x.mark(v === 'right'); x.foot(v === 'right' ? '' : `Those letters were ${t.want}`); } else if (v === 'early') x.foot('Too soon. Wait for the word.'); await x.wait(v === 'right' ? 110 : 650); w.textContent = ''; }
  const f = fairly(x, m, .6), a = m.part('match'), b = m.part('clash'); if (Number.isFinite(a) && Number.isFinite(b) && !x.n) f.note = b > a ? `Words that disagree cost you ${Math.round(b - a)} ms extra.` : 'The wrong words didn’t slow you down at all!'; return f;
};
TESTS.turn = async x => {
  const d = x.drill ? C.DRILLS.turn(x.level) : { n: 10, cells: 5, angles: [0, 60, 120, 180], limit: 12000 }, m = new C.Timed(C.turnList(d.n, d, x.r));
  x.paint('focus', x.dots(d.n) + '<div class="two"><div></div><div></div></div>' + x.pads([{ key: 'same', keys: ['ArrowLeft', 's'], label: '↻ Same, turned' }, { key: 'mirrored', keys: ['ArrowRight', 'm'], label: '⇄ Mirrored' }], 'pair') + '<p class="foot"></p>'); const [a, b] = arena.querySelector('.two').children; await x.wait(700);
  while (!m.over) { const t = m.now, v = await x.round(m, 350, () => { a.innerHTML = A.shape(t.cells); b.innerHTML = A.shape(t.want === 'same' ? t.cells : C.mirror(t.cells).map(([p, q]) => [p + Math.max(...t.cells.map(c => c[0])), q]), t.angle, '#8fd3ff'); }, d.limit); if (v === 'right' || v === 'wrong') { x.mark(v === 'right'); x.foot(v === 'right' ? '' : t.want === 'same' ? 'That was the same one, turned' : 'That one was mirrored'); if (v === 'wrong') await x.wait(900); } await x.wait(150); a.innerHTML = b.innerHTML = ''; }
  const f = fairly(x, m, .7), small = C.mean(m.done.filter(q => q.good && q.ms && q.tag <= 60).map(q => q.ms)), big = C.mean(m.done.filter(q => q.good && q.ms && q.tag >= 120).map(q => q.ms)); if (big > small) f.note = `Far turns took you ${clock(big - small)} s longer than small ones.`; return f;
};
TESTS.odd = async x => {
  let left = 30000, k = 0, wrong = 0, least = 99; x.only = true; x.keys = {}; x.paint('focus', '<div class="timebar top"><div id="tb"></div></div><div class="board tight"></div><p class="foot">Find the one with another shade</p>'); const box = arena.querySelector('.board'), tb = $('tb'); let over = false, end; const done = x.hold(ok => end = ok);
  arrows(x, box); x.each((t, dt) => { left -= dt; tb.style.width = Math.max(0, left / 300) + '%'; if (left <= 0 && !over) { over = true; end(); } });
  const next = () => { const { side, diff } = C.odd(k), hue = C.int(0, 359, x.r), odd = C.int(0, side * side - 1, x.r), base = 52, up = x.r() < .5 ? -1 : 1, c = l => `hsl(${hue} 62% ${l}%)`; box.style.setProperty('--n', side); box.innerHTML = Array.from({ length: side * side }, (_, i) => `<button type="button" class="cell shade" data-key="${i}" aria-label="Block ${i + 1}" style="background:${c(i === odd ? base + up * diff : base)}"></button>`).join('');
    x.onpress = key => { if (over) return; if (+key === odd) { k++; least = Math.min(least, diff); GS.tone(560 + k * 18, .05, 'sine', .08); next(); } else { wrong++; left -= 2000; GS.sfx('error'); x.foot('Not that one: 2 seconds gone'); } }; }; next(); await done; x.onpress = null;
  return { score: k, share: 1, note: k ? `The finest difference you saw: ${least.toFixed(1)} % lighter or darker.${wrong ? ` ${wrong} wrong tap${wrong > 1 ? 's' : ''}.` : ''}` : '' };
};
TESTS.change = async x => {
  const sizes = [6, 9, 12, 15], times = []; x.keys = { ' ': 'tap', Enter: 'tap' }; x.cross && x.cross(); const slow = GS.calm();
  for (const n of sizes) {
    const sc = A.scene(n, x.r); x.paint('focus', `${x.dots(sizes.length)}<div class="town${slow ? ' soft' : ''}"><div>${A.drawScene(sc, false)}</div><div class="b">${A.drawScene(sc, true)}</div><i></i></div><p class="foot">${times.length ? 'Find the next one' : 'What changes? Tap it'}</p>`); const box = arena.querySelector('.town'), svg = box.querySelector('svg'); let t0 = 0, on = true, turned = false; box.className += ' first';
    const flip = async () => { while (on && !x.dead) { await x.wait(1000); if (!on) return; box.classList.add('blank'); await x.wait(slow ? 420 : 150); if (!on) return; turned = !turned; await x.seen(() => { box.classList.toggle('second', turned); box.classList.remove('blank'); }).then(t => { if (!t0) t0 = t; }); } }; flip().catch(e => { if (e !== STOP) throw e; });
    let extra = 0; const found = await x.hold(ok => { const off = x.later(() => ok(null), 23000); x.onpress = (key, t, kind, e) => { const b = svg.getBoundingClientRect(), k = Math.min(b.width / 320, b.height / 230), at = kind === 'k' && x.spot && x.spot() ? { x: x.spot().x + arena.getBoundingClientRect().left, y: x.spot().y + arena.getBoundingClientRect().top } : { x: e.clientX, y: e.clientY }, px = (at.x - b.left - (b.width - 320 * k) / 2) / k, py = (at.y - b.top - (b.height - 230 * k) / 2) / k; if (px < 0 || py < 0 || px > 320 || py > 230 || !t0) return; if (A.hit(sc, px, py)) { off(); ok(t); } else { extra += 2000; GS.sfx('error'); x.foot('Not that. 2 seconds more on the clock'); } }; });
    on = false; x.onpress = null; const ms = found ? Math.min(20000, found - t0 + extra) : 20000; times.push(ms); x.marks.push(!!found); box.classList.remove('blank'); const o = sc.list[sc.k]; box.lastChild.style.cssText = `left:${o.x / 3.2}%;top:${(o.y - (o.row === 'sky' ? 0 : o.row === 'back' ? 26 : 14)) / 2.3}%`; box.classList.add('found'); found ? GS.sfx('point') : GS.sfx('lose'); x.foot(`${found ? clock(ms) + ' s. ' : ''}The ${sc.name} ${sc.say}`); GS.say(`The ${sc.name} ${sc.say}`); await x.wait(700); await x.rest(1500);
  }
  return { score: Math.round(C.mean(times)), share: 1, bars: times, note: '' };
};

// ---- Hands ----
TESTS.aim = async x => { // always 30 targets of 70 pixels, the time from the first tap: that's how it has always been counted
  const d = x.drill ? C.DRILLS.aim(x.level) : { n: x.n || 30, size: 70 }, start = performance.now(); let hits = 0, gone = 0, misses = 0, last = null, bits = [], t0 = x.t0 || start; x.paint('dark', '<h2 class="left"></h2>'); x.cross();
  const h = arena.querySelector('h2'); let el = null, off = null, end; const over = x.hold(ok => end = ok);
  const spawn = t => { if (hits + gone >= d.n) return end(t); el && el.remove(); const w = arena.clientWidth, H = arena.clientHeight, s = d.size, at = { x: s / 2 + 10 + x.r() * (w - s - 20), y: 60 + x.r() * Math.max(10, H - 105) }; el = document.createElement('button'); el.className = 'target'; el.type = 'button'; el.setAttribute('aria-label', 'Target'); el.style.cssText = `left:${at.x}px;top:${at.y}px;width:${s}px;height:${s}px;margin:${-s / 2}px`; arena.append(el); h.textContent = `${d.n - hits - gone} left`; if (last) at.from = { d: Math.hypot(at.x - last.x, at.y - last.y), t }; last = at; if (d.life) { off = x.later(() => { gone++; GS.tone(200, .08, 'triangle', .08); spawn(performance.now()); }, d.life); } };
  x.onpress = (key, t, kind, e) => { let hit = e.target; if (kind === 'k') { const p = x.spot(), b = arena.getBoundingClientRect(); hit = p && document.elementFromPoint(p.x + b.left, p.y + b.top); } if (hit && hit === el) { hits++; off && off(); if (last.from && last.from.d > 20) bits.push(Math.log2(last.from.d / d.size + 1) / Math.max(.08, (t - last.from.t) / 1000)); GS.tone(700 + hits * 12, .05, 'sine', .1); spawn(t); } else { misses++; GS.sfx('error'); } }; spawn(t0);
  const t1 = await over; x.onpress = null; const total = t1 - t0, per = Math.round(total / d.n); return { score: per, share: hits / d.n * (hits / Math.max(1, hits + misses)) ** .5, right: hits, of: d.n, note: `${(total / 1000).toFixed(1)} s in all, ${Math.round(hits / Math.max(1, hits + misses) * 100)} % of your taps hit.${bits.length > 9 && !x.n ? ` Fitts’ number: ${C.median(bits).toFixed(1)} (it counts how far you had to go).` : ''}` };
};
TESTS.track = async x => {
  const way = C.path(C.int(1, 1e6, x.r)), R = 46; x.paint('dark', '<div class="timebar top"><div id="tb"></div></div><div class="chase"><i></i></div><p class="foot">Put your finger or mouse on the block to start</p>'); x.cross(); const b = arena.querySelector('.chase'), tb = $('tb'); let me = null, t = 0, on = 0, going = false, end; const over = x.hold(ok => end = ok);
  const move = e => { const q = arena.getBoundingClientRect(); me = { x: e.clientX - q.left, y: e.clientY - q.top }; if (e.type === 'pointermove' && !x.moved) { x.moved = 1; x.kinds[e.pointerType === 'mouse' ? 'm' : 't'] += 3; } }, lift = e => { if (e.pointerType !== 'mouse') me = null; }; for (const [k, f] of [['pointermove', move], ['pointerdown', move], ['pointerup', lift], ['pointercancel', lift]]) { arena.addEventListener(k, f); x.off(() => arena.removeEventListener(k, f)); }
  x.each((_, dt) => { const w = arena.clientWidth, h = arena.clientHeight, [px, py] = way(t, .8), bx = R + px * (w - 2 * R), by = R + 14 + py * (h - 2 * R - 28), p = x.spot() || me, near = p && Math.hypot(p.x - bx, p.y - by) < R; b.style.transform = `translate(${bx}px,${by}px)`; b.classList.toggle('on', !!near); if (!going) { if (near) { going = true; x.foot(''); GS.sfx('point'); } return; } t += dt / 1000; if (near) on += dt; tb.style.width = Math.max(0, 100 - t / .15) + '%'; if (t >= 15) end(); });
  await over; return { score: Math.round(Math.min(100, on / 150)), share: 1, note: 'The block gets a little faster all the time.' };
};
TESTS.clicks = async x => {
  x.paint('dark', '<div class="timebar top"><div id="tb"></div></div><div class="mash"><b>0</b></div><p class="foot">The clock starts with your first tap</p>'); const b = arena.querySelector('.mash'), n = b.firstChild, tb = $('tb'); let taps = [], end, off; const over = x.hold(ok => end = ok);
  x.onpress = (key, t) => { if (!taps.length) { x.foot(''); off = x.later(end, 5000); } else if (t - taps[0] >= 5000) return; taps.push(t); n.textContent = taps.length; b.classList.toggle('down', taps.length % 2 === 1); if (taps.length % 5 === 0) GS.tone(400 + taps.length * 8, .03, 'square', .03); }; x.each(() => { if (taps.length) tb.style.width = Math.max(0, 100 - (performance.now() - taps[0]) / 50) + '%'; });
  await over; x.onpress = null; const per = [0, 1, 2, 3, 4].map(s => taps.filter(t => Math.floor((t - taps[0]) / 1000) === s).length); return { score: taps.length, share: 1, bars: per, plain: 1, note: `That’s ${(taps.length / 5).toFixed(1)} a second. The bars show each second.`, calm: 1 };
};
TESTS.time = async x => {
  const goals = C.mix([3, 5, 7], x.r), miss = []; for (const g of goals) {
    x.paint('dark', `${x.dots(3)}<div class="say"><p>Stop the clock at</p><h2 class="goal">${g} seconds</h2><div class="ticker mono">0.00</div></div><p class="foot">Counting in your head is fine</p>`); GS.say(`Stop at ${g} seconds`); const c = arena.querySelector('.ticker'); await x.wait(1300); let t0 = await x.seen(() => { c.textContent = '0.00'; c.classList.add('run'); }); GS.tone(660, .08, 'sine', .1); let hid = false; const off = x.each(t => { const s = t - t0; if (s < 1000) c.textContent = clock(Math.max(0, s)); else if (!hid) { hid = true; c.textContent = '?'; } }); let p = null;
    x.free = false; p = await x.hold(ok => { const cut = x.later(() => { x.onpress = null; ok(null); }, g * 1000 + 8000); x.onpress = (k, t) => { if (t - t0 < 400) return; cut(); x.onpress = null; ok(t); }; }); off(); const s = p === null ? g * 1000 + 8000 : p - t0, d = s - g * 1000; miss.push(Math.abs(d)); x.marks.push(Math.abs(d) < g * 120); GS.sfx(Math.abs(d) < g * 60 ? 'clear' : 'point'); c.textContent = clock(s); c.classList.remove('run'); const w = Math.abs(d) < 60 ? 'Wow, right on it!' : `${clock(Math.abs(d))} s too ${d > 0 ? 'late' : 'early'}`; x.foot(w); GS.say(`${clock(s)} seconds. ${w}`); await x.wait(500); await x.rest(1500);
  }
  return { score: Math.round(C.mean(miss)), share: 1, bars: miss, note: 'On average you were this far away.' };
};
