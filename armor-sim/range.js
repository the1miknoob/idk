// The firing range: the first minute (one step at a time), then free firing with one or two shots, links, pictures and films.
'use strict';
(() => {
  const { AR, E, $, el, btn, slider, seg, side, save, keep, S, show, fire, say, plate, art, clamp, budget } = App;
  // ✏️ EDIT: the shells to choose from: id in engine.js, name, small line, how it works
  const SOLID = 'A solid lump of hard steel. It pushes its way through.', CORE = 'A small, very hard core in a light shell: the whole push lands on one small spot.', DART = 'A long, thin, heavy arrow. It flies faster than any shell and hardly ever bounces.', JET = 'It squeezes a copper cone into a thin, very fast jet. How fast the shell itself flies hardly matters.';
  const SHELLS = [['ap88', '88 mm shell', 'solid steel', SOLID], ['ap37', '37 mm shell', 'solid steel', SOLID], ['ap75', '75 mm shell', 'solid steel', SOLID], ['ap122', '122 mm shell', 'solid steel', SOLID], ['cr76', 'Hard core', '76 mm', CORE], ['ds105', 'Sabot', '105 mm gun', CORE], ['fs2', 'Dart', 'tungsten', DART], ['fs3', 'Long dart', 'tungsten', DART],
    ['heat75', 'Small jet', '75 mm', JET], ['heat120', 'Big jet', '120 mm', JET], ['hesh120', 'Squash head', '120 mm', 'It spreads out flat on the plate and goes off. The shock can knock bits off the inside.'], ['he152', 'Blast shell', '152 mm', 'No hole, just a very big bang. Dangerous for thin plates.'], ['cannon32', 'Cannonball', '1800s', 'A ball of iron, as used on sailing ships.'], ['musket', 'Musket ball', '1700s', 'A soft ball of lead.']];
  const MORE = { ap57: '57 mm shell', ap76: '76 mm shell', ap100: '100 mm shell', ap128: '128 mm shell', cr57: '57 mm hard core', cr76: '76 mm hard core', cr88: '88 mm hard core', ds84: '84 mm sabot', ds105: '105 mm sabot', b145: 'Heavy rifle bullet', b762ap: 'Hard rifle bullet', bazooka: 'Bazooka rocket', rpg7: 'RPG rocket', pzf: 'Panzerfaust', fs1: 'Short steel dart', fs2: 'Tungsten dart', ac30fs: 'Small dart', heat75: '75 mm jet shell', heat105: '105 mm jet shell', heat120: '120 mm jet shell', hesh105: 'Squash head shell', he122: 'Blast shell', ball: 'Steel ball' };
  const info = id => SHELLS.find(s => s[0] === id) || [id, MORE[id] || AR.projOf(id).name, '', ''], named = id => MORE[id] || info(id)[1];
  const MATS = [['rha', 'Armor steel'], ['mild', 'Mild steel'], ['hhs', 'Extra hard steel'], ['alu', 'Aluminium'], ['al2o3', 'Ceramic'], ['oak', 'Oak wood'], ['concrete', 'Concrete'], ['ice', 'Ice'], ['glass', 'Glass'], ['rubber', 'Rubber']];
  const READY = [['', 'One plate (you choose)'], ['spaced', 'Skirt and plate'], ['era', 'Reactive tile on a plate'], ['composite', 'Sandwich: steel and ceramic'], ['nera', 'Steel and rubber sandwiches'], ['tracks', 'Spare tracks on the hull'], ['liner', 'Plate with a soft lining'], ['cheek', 'Turret front (made up)'], ['ship', 'Side of a wooden warship'], ['castle', 'Castle wall'], ['breastplate', 'Knight\'s breastplate'], ['water', 'Tank of water']];
  const clean = x => { x = x && typeof x === 'object' ? x : {}; const n = (v, a, b, d) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.round(+v), a, b) : d); return { p: SHELLS.some(s => s[0] === x.p) ? x.p : 'ap88', t: n(x.t, 5, 600, 100), a: n(x.a, 0, 75, 0), m: MATS.some(m => m[0] === x.m) ? x.m : 'rha', d: n(x.d, 0, 3000, 0), r: READY.some(r => r[0] === x.r) ? x.r : '' }; };
  const R = { A: clean(save.range.A), B: clean(save.range.B || { p: 'ap88', a: 60 }), two: !!save.range.two, cur: 'A' };
  const store = () => { save.range = { A: R.A, B: R.B, two: R.two }; keep(); };
  const platesOf = x => (x.r ? JSON.parse(JSON.stringify(E.ARMORS.find(a => a.id === x.r).plates)) : plate(x.t, x.a, x.m));
  const speedOf = x => Math.round(AR.speedAt(AR.projOf(x.p), x.d));
  const job = (x, b) => ({ proj: x.p, v: speedOf(x), plates: platesOf(x), budget: b || budget() });
  const list = () => (R.two ? [R.A, R.B] : [R.A]);
  let soon = 0; const preview = () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(() => show(list().map(x => job(x)), S.fired)); };

  // What happened, in words
  function told(r, x) {
    const T = x.t, los = Math.round(T / Math.cos(x.a * Math.PI / 180)), hard = Math.round(r.resid / 10) * 10, one = !x.r;
    if (r.v === 'pen') return [`Straight through!`, hard > 40 ? `What's left of it still flies ${hard} m/s on the other side${hard > 343 ? ', faster than sound' : ''}.` : 'But only just: hardly any speed was left.'];
    if (r.v === 'rico') return ['It bounced off!', one && x.a > 20 ? `Tilted ${x.a}°, the plate puts ${los} mm of steel in its way instead of ${T}. And the shell hits so flat that it skids off.` : 'It hit so flat that it skidded off.'];
    if (r.v === 'spall') return ['Not through, but not safe', 'The shell stayed outside. Its shock knocked pieces off the back of the plate, and those fly around inside.'];
    return ['The armor held!', r.depth > 1 ? `It got ${Math.round(r.depth)} mm deep, then all its energy was used up.` : 'It never got past the surface.'];
  }

  // ---------- the first minute ----------
  const FIRST = { p: 'ap88', t: 100, a: 0, m: 'rha', d: 0, r: '' };
  function first(step = 0) {
    side.textContent = ''; const x = { ...FIRST, ...first.x }; first.x = x;
    const go = (text, on, cls = 'gold') => { const b = btn(text, on, cls + ' fire'); side.append(b); return b; }, set = () => show([job(x, AR.FAIR)]);
    if (step === 0) { x.a = 0; x.p = 'ap88'; set(); side.append(say('Will the plate hold?', 'A 10 kilo shell, more than twice as fast as sound, against 10 cm of armor steel.')); go('🔥 Fire!', shoot); }
    if (step === 1) {
      side.append(say(first.still ? 'Still through. Tilt it more!' : 'Straight through!', first.still ? 'Slide a bit further and fire again.' : 'Same shell, same plate. Now tilt the plate and fire again.'));
      const s = slider('Tilt', 0, 70, 1, x.a, v => v + '°', v => { x.a = v; s.classList.remove('glow'); cancelAnimationFrame(soon); soon = requestAnimationFrame(set); }); s.classList.add('glow');
      go('🔥 Fire!', () => { if (x.a < 10) { GS.toast('First tilt the plate: move the slider.'); s.querySelector('input').focus(); return; } shoot(); }); side.append(s);
    }
    if (step === 2) { side.append(say(first.r.v === 'rico' ? 'It bounced! Why?' : 'It held! Why?', `The plate is still 100 mm thick. But tilted ${x.a}°, there are ${Math.round(100 / Math.cos(x.a * Math.PI / 180))} mm of steel along the shell's path. And at such a flat angle, a shell likes to skid off.`)); go('Now try a dart', () => { x.p = 'fs2'; set(); first(3); }); }
    if (step === 3) { side.append(say('A dart from a modern tank', 'It\'s as thin as a broomstick, made of heavy tungsten, and twice as fast as the shell. Same tilted plate.')); go('🔥 Fire!', shoot); }
    if (step === 4) {
      save.first = 1; keep(); GS.result('armor-first', 1);
      side.append(say(first.r.v === 'pen' ? 'Darts don\'t care.' : 'Even the dart got stuck!', 'A dart digs in before it can skid away. That\'s why today\'s tanks hide layers of other things in their armor. Want to find out more?'));
      go('🧪 24 short experiments', () => App.open('course')); side.append(btn('Fire what I like', () => free(), 'wide'));
    }
    if (step < 4) side.append(btn('Skip this', () => { save.first = 1; keep(); free(); }, 'wide'));
    function shoot() { side.querySelector('.fire').disabled = true; fire(r => { first.r = r[0]; if (step === 0) { if (r[0].v !== 'pen') first.r = r[0]; first.still = 0; first(1); } else if (step === 1) { if (r[0].v === 'pen') { first.still = 1; first(1); } else first(2); } else first(4); }); }
  }

  // ---------- free firing ----------
  let last = null;
  function free() {
    side.textContent = ''; const x = R[R.cur], head = el('div');
    const words = () => { head.textContent = ''; if (!last) { head.append(say(R.two ? 'Two shots at the same time' : info(R.A.p)[1], R.two ? 'Change one thing between A and B, then fire both.' : info(R.A.p)[3])); return; } if (R.two) { head.append(say(`A: ${told(last[0], R.A)[0]} B: ${told(last[1], R.B)[0]}`, `A left ${Math.round(last[0].resid)} m/s, B left ${Math.round(last[1].resid)} m/s.`)); } else head.append(say(...told(last[0], R.A))); };
    const change = redo => { last = null; store(); preview(); if (redo) free(); else words(); };
    words(); const f = btn(S.fired && last ? '🔥 Fire again' : '🔥 Fire!', () => { f.disabled = true; last = null; words(); fire(r => { last = r; f.disabled = false; f.textContent = '🔥 Fire again'; words(); GS.say(told(r[0], R.A).join(' ')); }); }, 'gold fire'); side.append(head, f);
    side.append(seg([['1', 'One shot'], ['2', 'Two, to compare']], R.two ? '2' : '1', k => { R.two = k === '2'; R.cur = R.two ? 'B' : 'A'; change(true); }, 'How many shots'));
    if (R.two) side.append(seg([['A', 'Change A'], ['B', 'Change B']], R.cur, k => { R.cur = k; free(); }, 'Which shot to change'));
    const row = el('div', { cls: 'shells', role: 'group', 'aria-label': 'Shell' });
    for (const [id, name, small] of SHELLS) { const c = el('canvas', { 'aria-hidden': 'true' }), b = el('button', { type: 'button', cls: id === x.p ? 'on' : '', 'aria-pressed': String(id === x.p), on: { click: () => { x.p = id; const l = row.scrollLeft; change(true); side.querySelector('.shells').scrollLeft = l; } } }, c, el('span', {}, name, el('small', { text: small }))); art(c, AR.projOf(id)); row.append(b); }
    side.append(row);
    const armor = el('select', { 'aria-label': 'Armor', on: { change: () => { x.r = armor.value; change(true); } } }, ...READY.map(([v, t]) => el('option', { value: v, text: t }))); armor.value = x.r;
    if (!x.r) side.append(slider('Tilt', 0, 75, 1, x.a, v => v + '°', v => { x.a = v; change(); }), slider('Thickness', 5, 600, 5, x.t, v => v + ' mm', v => { x.t = v; change(); }));
    side.append(slider('Distance', 0, 3000, 100, x.d, v => (v ? `${v} m: hits with ${Math.round(AR.speedAt(AR.projOf(x.p), v))} m/s` : `very close: ${AR.projOf(x.p).v} m/s`), v => { x.d = v; change(); }));
    const mat = el('select', { 'aria-label': 'Made of', on: { change: () => { x.m = mat.value; change(); } } }, ...MATS.map(([v, t]) => el('option', { value: v, text: t }))); mat.value = x.m;
    side.append(el('div', {}, el('div', { cls: 'lab', text: 'Armor' }), armor), x.r ? '' : el('div', {}, el('div', { cls: 'lab', text: 'Made of' }), mat), deeper());
    const on = row.querySelector('.on'); if (on && on.offsetLeft > row.clientWidth) row.scrollLeft = on.offsetLeft - 60;
  }
  function deeper() {
    const a = el('a', { cls: 'big-key', href: 'workshop.html' }, el('span', { cls: 'ic', text: '🔧' }), el('span', {}, el('b', { text: 'Workshop' }), el('small', { text: 'Build your own shells, armor and tanks, 71 shells, calculator' })));
    const d = el('details', {}, el('summary', { text: 'How real is this?' }), el('div', {}, ...['Every shot is worked out with thousands of little blocks held together by springs that bend, heat up and break. Nothing is acted out.', 'What\'s simplified: it\'s a flat slice, not 3D. Real tests also differ from shot to shot, the numbers for materials are rounded, and modern armor is secret, so those are guesses.', 'It\'s a toy for learning about physics and history. Don\'t use it to decide what is safe.'].map(t => el('p', { text: t })))); return el('div', { style: 'display:grid;gap:12px' }, a, d);
  }
  App.deeper = deeper; App.SHELLS = SHELLS; App.info = info; App.named = named;

  App.modes.range = {
    open(x) { last = null; if (x) { save.first = 1; R.A = clean(x.A); if (x.B) R.B = clean(x.B); R.two = !!x.B; R.cur = 'A'; store(); } if (!save.first) { first.x = null; first(0); } else { preview(); free(); } },
    stamp: null, link: () => ({ A: R.A, ...(R.two ? { B: R.B } : {}) }),
  };

  // ---------- picture, film, link ----------
  function sheet(w, h) {   // the moment you're looking at, on its own canvas
    const c = el('canvas', { width: w, height: h }), g = c.getContext('2d'); return { c, paint(p) { const n = S.reels.length, H = h - 40; S.reels.forEach((r, k) => Film.paint(g, r, p, k * w / n, 0, w / n - (n > 1 ? 2 : 0), H, 1, { cam: S.cam[k] ? { ...S.cam[k] } : null, view: S.view === 'heat' ? 'plain' : S.view })); g.fillStyle = Film.C.surface; g.fillRect(0, H, w, 40); g.fillStyle = Film.C.text; g.font = '600 18px Rubik, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(S.reels.map(r => (r.veh ? r.veh.name + ' · ' : '') + info(typeof r.job.proj === 'string' ? r.job.proj : '')[1] + (r.done && p >= r.cue ? ': ' + App.WORDS[r.done.v].toLowerCase() : '')).join('   |   ').slice(0, 90), 14, H + 21); g.textAlign = 'right'; g.fillStyle = Film.C.muted; if (w > 700) g.fillText('Mishmash: Tank Armor Sim', w - 14, H + 21); } };
  }
  const give = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const kind = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '');
  function film(note) {
    const s = sheet(960, 600), type = kind(), rec = new MediaRecorder(s.c.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }), parts = [], end = Math.max(...S.reels.map(r => r.end)) + 0.4; let p = -Film.APPROACH, t0 = 0, off = false;
    s.paint(p); rec.ondataavailable = e => parts.push(e.data); rec.onstop = () => { if (!off && parts.length) { give(new Blob(parts, { type }), 'armor-shot.' + (type.includes('mp4') ? 'mp4' : 'webm')); note.textContent = 'Saved with your downloads.'; } App.loop(); };
    rec.start(); const go = now => { p += t0 ? Math.min(0.1, (now - t0) / 1000) : 0; t0 = now; if (!$('dlg').open) { off = true; rec.stop(); return; } s.paint(Math.min(p, end - 0.4)); note.textContent = `Making the film: ${Math.min(99, Math.round(100 * (p + Film.APPROACH) / (end + Film.APPROACH)))}%`; if (p < end) requestAnimationFrame(go); else rec.stop(); }; requestAnimationFrame(go);
  }
  $('keep').addEventListener('click', () => {
    const d = $('dlg'), note = el('p', { cls: 'muted', text: S.fired ? '' : 'Fire first, then you can save the film.' }); note.setAttribute('aria-live', 'polite'); d.textContent = ''; if (S.on) $('pp').click();
    d.append(el('h2', { text: 'Save or share' }), btn('🖼 Save a picture', () => { const s = sheet(1200, 760); s.paint(S.p); s.c.toBlob(b => { if (b) { give(b, 'armor-shot.png'); note.textContent = 'Saved with your downloads.'; } App.loop(); }); }, 'wide primary'));
    if (kind() && S.fired && App.allDone()) d.append(btn('🎥 Save a short film', e => { e.currentTarget.disabled = true; film(note); }, 'wide'));
    const m = App.mode; if (m.link) d.append(btn('🔗 Copy a link to this', () => GS.copyLink(location.href.split('#')[0] + '#s=' + GS.pack({ m: save.tab, ...m.link() })), 'wide'));
    d.append(note, btn('Close', () => d.close(), 'wide')); d.showModal();
  });

  addEventListener('hashchange', () => { if (/[#&][pv]=/.test(location.hash)) location.replace('workshop.html' + location.hash); else if (/[#&]s=/.test(location.hash)) App.start(); });
  App.start = () => {   // the last file calls this when everything is there
    const m = /[#&]s=([^&]+)/.exec(location.hash); let x = null; if (m) { try { x = GS.unpack(m[1]); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); if (!x || typeof x !== 'object') { x = null; GS.toast('That link doesn\'t work any more.'); } }
    if (x) { save.first = 1; App.open(typeof x.m === 'string' ? x.m : 'range', x); } else App.open(save.first ? save.tab || 'range' : 'range');
  };
})();
