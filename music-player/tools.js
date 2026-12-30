'use strict';
// The keys under the player: equalizer, lyrics, speed and repeating a part (sounds, DJ mode and statistics load when you open them).
const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; return e; };
const key = (cls, text, run, name) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = run; if (name) { b.setAttribute('aria-label', name); b.title = name; } return b; };
const say = (msg, ms) => window.SiteJump && SiteJump.toast ? SiteJump.toast(msg, ms) : window.GS && GS.toast(msg, ms);
const picks = (box, items, on, run) => { box.replaceChildren(...items.map(([v, label]) => { const b = key(v === on ? 'on' : '', label, () => run(v)); b.setAttribute('aria-pressed', v === on); return b; })); };
function toggle(label, k, after) { const l = make('label', 'toggle', label), c = make('input'); c.type = 'checkbox'; c.checked = !!S[k]; c.onchange = () => { S[k] = c.checked; save(); if (after) after(); }; l.append(c); const d = make('div', 'srow'); d.append(l); return d; }
function sheet(id, title, fill) {   // a window for one tool; on phones it comes up from below. Playing goes on, with a key for it at the top.
  let d = $('sheet-' + id); if (d) d.remove();
  d = make('dialog', 'sheet'); d.id = 'sheet-' + id; const head = make('div', 'dlg-head'), h = make('h2', '', title), body = make('div', 'sheet-body'); h.id = 'sheet-h-' + id; d.setAttribute('aria-labelledby', h.id);
  const pl = key('icon-btn sheet-play', '', togglePlay); head.append(h, pl, key('icon-btn', '✕', () => d.close(), 'Close')); d.append(head, body); document.body.append(d);
  const icon = () => { pl.textContent = audio.paused ? '▶' : '⏸'; pl.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); pl.hidden = current === -1; }; icon(); players.forEach(p => ['play', 'pause'].forEach(e => p.addEventListener(e, icon)));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => { players.forEach(p => ['play', 'pause'].forEach(e => p.removeEventListener(e, icon))); if (d.onshut) d.onshut(); d.remove(); });
  fill(body, d); d.showModal(); return d;
}
const loaded = {};   // bigger parts come when they are opened
const need = file => loaded[file] || (loaded[file] = new Promise((ok, no) => { const s = make('script'); s.src = file; s.onload = ok; s.onerror = () => { delete loaded[file]; say('This part didn\'t load. Are you offline?'); no(); }; document.head.append(s); }));

// ---------- Equalizer ----------
function openEq() {
  sheet('eq', 'Equalizer', (body, d) => {
    const box = make('div', 'eq-box'), c = make('canvas'), x = c.getContext('2d'), presets = make('div', 'picks eq-picks'), saveRow = make('div', 'row eq-save'), name = make('input', 'field'); name.placeholder = 'Name for your curve'; name.maxLength = 24; name.setAttribute('aria-label', 'Name for your curve');
    const B = Lib.EQ.BANDS, label = f => f < 1000 ? String(f) : f / 1000 + 'k', tones = Array.from({ length: 72 }, (v, i) => 22 * Math.pow(900, i / 71)); let hold = -1, W = 0, H = 0;
    const px = f => 16 + (W - 32) * Math.log(f / 22) / Math.log(900), py = g => 12 + (H - 40) * (15 - g) / 30, colX = i => 22 + (W - 44) * i / (B.length - 1);
    const old3 = () => [['lowshelf', 200, S.eqLow, 1], ['peaking', 1200, S.eqMid, .9], ['highshelf', 4500, S.eqHigh, 1]].filter(v => v[2]).map(v => Lib.EQ.filter(...v, 44100));
    const sliders = B.map((f, i) => { const r = make('input', 'sr'); r.type = 'range'; r.min = -15; r.max = 15; r.step = 1; r.value = S.eq[i]; r.setAttribute('aria-label', f < 1000 ? f + ' hertz' : f / 1000 + ' kilohertz'); r.oninput = () => put(i, +r.value); return r; });
    function put(i, g) { S.eq[i] = Math.max(-15, Math.min(15, Math.round(g))); sliders[i].value = S.eq[i]; if (!S.eqOn) { S.eqOn = true; on.querySelector('input').checked = true; } changed(); }
    function changed() { save(); Flow.sound(); list(); }
    function list() {
      const now = Lib.EQ.name(S.eq), mine = S.eqMine.filter(m => m && Lib.EQ.good(m.g)), me = mine.find(m => m.g.every((v, i) => v === S.eq[i]));
      picks(presets, [...Lib.EQ.PRESETS.map(p => [p[0], p[0]]), ...mine.map(m => ['*' + m.n, '⭐ ' + m.n])], me ? '*' + me.n : S.eqLow || S.eqMid || S.eqHigh ? '' : now, v => {
        S.eq = (v[0] === '*' ? mine.find(m => m.n === v.slice(1)).g : Lib.EQ.PRESETS.find(p => p[0] === v)[1]).slice(); S.eqLow = S.eqMid = S.eqHigh = 0; S.eqOn = true; on.querySelector('input').checked = true; sliders.forEach((r, i) => { r.value = S.eq[i]; }); applyAll(); syncControls(); changed();
      });
      saveRow.replaceChildren(...(me ? [key('btn', '🗑 Delete “' + me.n + '”', () => { S.eqMine = mine.filter(m => m !== me); changed(); })] : now ? [] : [name, key('btn', '⭐ Save my curve', () => { const n = name.value.trim() || 'My curve ' + (mine.length + 1); S.eqMine = [...mine.filter(m => m.n !== n), { n, g: S.eq.slice() }].slice(-12); name.value = ''; changed(); say('Saved: ' + n); })]));
    }
    const live = new Uint8Array(2048);
    function draw() {
      if (!d.open) return; requestAnimationFrame(draw); const dpr = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; if (!W) return; if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); const css = getComputedStyle(d), acc = css.getPropertyValue('--accent'), mut = css.getPropertyValue('--muted'), txt = css.getPropertyValue('--text'), gold = css.getPropertyValue('--gold');
      if (nodes.fine && !audio.paused) { nodes.fine.getByteFrequencyData(live); x.fillStyle = txt; const bin = audioCtx.sampleRate / 4096, n = Math.floor((W - 24) / 11); for (let i = 0; i < n; i++) { const f = 22 * Math.pow(900, (i + .5) / n), v = live[Math.min(2047, Math.round(f / bin))] / 255, rows = Math.round(v * (H - 42) / 9); x.globalAlpha = .09; for (let k = 0; k < rows; k++) { x.beginPath(); x.roundRect(13 + i * 11, H - 36 - k * 9, 9, 7, 2); x.fill(); } } }
      x.globalAlpha = .25; x.fillStyle = mut; x.fillRect(12, py(0) - 1, W - 24, 2); x.globalAlpha = 1;
      const curve = Lib.EQ.curve(S.eqOn ? S.eq : S.eq.map(() => 0), tones, 44100, old3()); x.beginPath(); curve.forEach((g, i) => { const X = px(tones[i]), Y = py(Math.max(-15.5, Math.min(15.5, g))); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.strokeStyle = acc; x.lineWidth = 4; x.lineJoin = 'round'; x.globalAlpha = S.eqOn ? 1 : .35; x.stroke(); x.globalAlpha = 1;
      x.font = '600 12px Rubik, sans-serif'; x.textAlign = 'center';
      B.forEach((f, i) => { const X = colX(i), Y = py(S.eq[i]), me = hold === i || document.activeElement === sliders[i]; x.fillStyle = txt; x.globalAlpha = .1; x.beginPath(); x.roundRect(X - 2, 12, 4, H - 40, 2); x.fill(); x.globalAlpha = S.eqOn ? 1 : .45;
        x.fillStyle = css.getPropertyValue('--accent-edge'); x.beginPath(); x.roundRect(X - 11, Y - 6, 22, 16, 5); x.fill(); x.fillStyle = me ? gold : acc; x.beginPath(); x.roundRect(X - 11, Y - 9, 22, 16, 5); x.fill(); x.globalAlpha = 1; x.fillStyle = me ? txt : mut; x.fillText(me ? (S.eq[i] > 0 ? '+' : '') + S.eq[i] : label(f), X, H - 8); });
    }
    const touch = e => { const r = c.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; hold = Math.max(0, Math.min(B.length - 1, Math.round((X - 22) / (W - 44) * (B.length - 1)))); put(hold, 15 - (Y - 12) / (H - 40) * 30); };
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); touch(e); }; c.onpointermove = e => { if (hold >= 0) touch(e); }; c.onpointerup = c.onpointercancel = () => { hold = -1; };
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'The curve: bass on the left, high sounds on the right'); box.append(c, ...sliders);
    const on = toggle('Equalizer on', 'eqOn', changed), cross = make('div', 'srow'), cl = make('label', '', 'Fade songs into each other '), cv = make('span', 'val'), cr = make('input'); cr.type = 'range'; cr.min = 0; cr.max = 12; cr.step = 1; cr.value = S.cross; cr.id = 'cross-range'; cl.htmlFor = cr.id;
    const crossText = () => { cv.textContent = S.cross ? S.cross + ' seconds' : 'Off'; paintRange(cr); }; cr.oninput = () => { S.cross = +cr.value; crossText(); save(); Flow.again(); }; cl.append(cv); cross.append(cl, cr);
    body.append(make('p', 'muted small', 'Pull the blocks up or down, or draw a curve with your finger. Bass is on the left.'), box, presets, saveRow, on, toggle('Make all songs equally loud', 'even', Flow.sound), toggle('No gaps between songs', 'tight', Flow.again), cross, key('btn', '⚙ More sound settings', () => { d.close(); $('open-settings').click(); document.querySelector('[data-tab="sound"]').click(); }));
    crossText(); list(); requestAnimationFrame(draw);
  });
}

// ---------- Speed, and repeating a part ----------
function openSpeed() {
  sheet('speed', 'Speed and practice', (body, d) => {
    const big = make('div', 'big-num'), r = make('input'), quick = make('div', 'picks'), beats = make('p', 'muted'); r.type = 'range'; r.min = .5; r.max = 2; r.step = .05; r.setAttribute('aria-label', 'Speed');
    const show = () => { big.textContent = S.speed + '×'; r.value = S.speed; paintRange(r); picks(quick, [.5, .75, .9, 1, 1.1, 1.25, 1.5, 2].map(v => [v, v + '×']), S.speed, set); const m = more.get((tracks[current] || {}).id); beats.textContent = m && m.bpm ? `This song: ${Math.round(m.bpm)} beats a minute${S.speed !== 1 ? `, now ${Math.round(m.bpm * S.speed)}` : ''}${Lib.Keys.name(m.key) ? ' · ' + Lib.Keys.name(m.key) : ''}` : ''; };
    const set = v => { S.speed = Math.round(v * 100) / 100; save(); applyAll(); syncControls(); show(); }; r.oninput = () => set(+r.value);
    const part = make('div', 'part'), text = make('p'), row = make('div', 'row'); let a = null;
    const draw = () => {
      const l = Flow.loop; text.textContent = l ? `Repeating ${fmt(l.a)}.${Math.floor(l.a * 10 % 10)} to ${fmt(l.b)}.${Math.floor(l.b * 10 % 10)}` : a !== null ? `Starts at ${fmt(a)}. Now press “End here”.` : 'Learn a hard part: it plays again and again.';
      const nudge = (label, k, by) => key('btn', label, () => { const n = { ...Flow.loop, [k]: Math.max(0, Math.min(audio.duration, Flow.loop[k] + by)) }; if (n.b > n.a + .3) Flow.loop = n; draw(); mark(); });
      row.replaceChildren(...(l ? [nudge('Start −', 'a', -.1), nudge('Start +', 'a', .1), nudge('End −', 'b', -.1), nudge('End +', 'b', .1), key('btn primary', '✕ Stop repeating', () => { Flow.loop = null; a = null; draw(); mark(); })]
        : [key('btn' + (a === null ? ' primary' : ''), '📍 Start here', () => { a = audio.currentTime; draw(); }), ...(a === null ? [] : [key('btn primary', '🔁 End here', () => { const b = audio.currentTime; if (b < a + .5) return say('Let it play a little first.'); Flow.loop = { a, b }; audio.currentTime = a; if (audio.paused) play(); draw(); mark(); })])]));
      if (current === -1) row.querySelectorAll('button').forEach(b => { b.disabled = true; });
    };
    part.append(make('h3', '', '🔁 Repeat a part'), text, row, toggle('A little faster each time, up to 1×', 'loopUp')); body.append(big, r, quick, toggle('Keep the pitch (no squeaky voices)', 'keepPitch', () => { applyAll(); syncControls(); }), beats, part); show(); draw();
    const upd = () => { show(); draw(); }; addEventListener('mp-again', upd); d.onshut = () => removeEventListener('mp-again', upd);
  });
}
const mark = () => { let m = $('loop-mark'); if (!m) { m = make('i'); m.id = 'loop-mark'; document.querySelector('.seek-wrap').append(m); } const l = Flow.loop, n = audio.duration; m.hidden = !(l && n > 0); if (l && n > 0) { m.style.left = l.a / n * 100 + '%'; m.style.width = Math.max(.5, (l.b - l.a) / n * 100) + '%'; } };
addEventListener('mp-song', mark);

// ---------- Lyrics that follow the song ----------
const Words = (() => {
  const box = $('lyrics'); let P = { lines: [] }, li = [], now = -2, touched = 0;
  const song = () => tracks[current], textOf = t => (more.get((t || {}).id) || {}).lyrics || '';
  async function put(t, text) { const m = infoOf(t); if (text.trim()) m.lyrics = text.slice(0, 60000); else delete m.lyrics; await saveInfo(t); if (t === song()) draw(); }
  async function files(list) {   // .lrc files: to the song with the same name, or else to the one that plays
    for (const f of list) { const text = await f.text(), n = Lib.norm(f.name.replace(/\.[^.]+$/, '')), p = Lib.Lrc.parse(text), ti = Lib.norm(p.info.ti); if (!p.lines.length) { say('There are no words in ' + f.name); continue; }
      const t = tracks.find(t => Lib.norm(((more.get(t.id) || {}).file || '').replace(/\.[^.]+$/, '')) === n) || tracks.find(t => [n, ti].includes(Lib.norm(t.name)) || n === Lib.norm(t.artist + ' - ' + t.name)) || song(); if (!t) { say('Add the song first, then its lyrics.'); continue; } await put(t, text); say(`Lyrics added to ${t.name}`); if (t === song() && !S.lyricsOn) flip(); }
  }
  const pickFile = () => { const i = make('input'); i.type = 'file'; i.accept = '.lrc,.txt'; i.onchange = () => { const t = song(); if (i.files[0] && t) i.files[0].text().then(x => put(t, x)); }; i.click(); };
  function edit() { const t = song(); if (!t) return say('Pick a song first.'); sheet('words', 'Lyrics of ' + t.name, (body, d) => { const a = make('textarea', 'field words-in'); a.value = textOf(t); a.placeholder = 'Paste or type the words here, one line for each line of the song.'; a.setAttribute('aria-label', 'Lyrics'); const row = make('div', 'row'); row.append(key('btn primary', '✅ Save', () => { put(t, a.value); d.close(); }), key('btn', '📂 Open a .lrc file', () => { pickFile(); d.close(); })); body.append(a, row); }); }
  function tap() {   // the song plays, you press at the start of every line
    const t = song(), lines = Lib.Lrc.parse(textOf(t)).lines.filter(l => l.text).map(l => ({ text: l.text })); if (!lines.length) return edit(); let i = 0; const loopWas = S.speed;
    sheet('tap', 'Tap along', (body, d) => {
      const was = make('p', 'muted'), line = make('p', 'tap-line'), then = make('p', 'muted'), bar = make('div', 'tap-bar'), go = key('btn primary tap-key', '', hit), row = make('div', 'row');
      function show() { was.textContent = i ? lines[i - 1].text : 'Press the big key at the moment each line starts.'; line.textContent = i < lines.length ? lines[i].text : 'All lines have their time.'; then.textContent = i + 1 < lines.length ? lines[i + 1].text : ''; go.textContent = i < lines.length ? '👆 This line starts now' : '✅ Save'; bar.style.width = i / lines.length * 100 + '%'; }
      function hit() { if (i >= lines.length) { put(t, Lib.Lrc.write(lines, { ti: t.name, ar: t.artist })); d.close(); audio.currentTime = 0; say('Saved. The words follow the song now.'); if (window.GS) GS.result('music-lyrics', 1); return; } if (audio.paused) { play(); if (!audio.currentTime) return; } lines[i++].t = Math.max(0, audio.currentTime - .06); show(); }
      row.append(key('btn', '↶ One line back', () => { if (!i) return; i--; delete lines[i].t; audio.currentTime = Math.max(0, (i ? lines[i - 1].t : 0) - 1); show(); }), key('btn', '🐢 Slower', () => { S.speed = S.speed > .8 ? .75 : 1; applyAll(); })); body.append(was, line, then, bar, go, row); show(); audio.currentTime = 0; Flow.loop = null; play(); setTimeout(() => go.focus(), 60);
      d.onshut = () => { S.speed = loopWas; applyAll(); };
    });
  }
  function save1() { const t = song(), a = make('a'); a.href = URL.createObjectURL(new Blob([textOf(t)], { type: 'text/plain' })); a.download = (t.artist ? t.artist + ' - ' : '') + t.name.replace(/[\\/:*?"<>|]/g, ' ') + '.lrc'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  const shift = by => { const t = song(); put(t, Lib.Lrc.write(P.lines.map(l => ({ t: Math.max(0, l.t + by), text: l.text })), P.info)); say(by < 0 ? 'Words come a little earlier' : 'Words come a little later'); };
  function draw() {
    box.hidden = !S.lyricsOn; $('tool-lyrics').setAttribute('aria-pressed', S.lyricsOn); $('tool-lyrics').classList.toggle('on', S.lyricsOn); if (!S.lyricsOn) return;
    const t = song(), lines = $('words'), keys = $('words-keys'); P = Lib.Lrc.parse(textOf(t)); now = -2;
    li = P.lines.map(l => { const e = P.timed ? key('', l.text || '♪', () => { touched = 0; audio.currentTime = l.t; if (audio.paused) play(); }) : make('p', '', l.text || '\u00a0'); return e; }); lines.replaceChildren(...li); lines.classList.toggle('timed', !!P.timed); lines.scrollTop = 0;
    if (!li.length) lines.append(make('p', 'muted none', t ? 'No lyrics for this song yet. Paste the words, then tap along to give every line its time.' : 'Pick a song, then its words show up here.'));
    keys.replaceChildren(...(!t ? [] : !li.length ? [key('btn primary', '✏ Add the words', edit), key('btn', '📂 .lrc file', pickFile)] : [...(P.timed ? [key('btn', '−0.3 s', () => shift(-.3), 'Words earlier'), key('btn', '+0.3 s', () => shift(.3), 'Words later')] : [key('btn primary', '👆 Tap along', tap)]), key('btn', '✏ Edit', edit), ...(P.timed ? [key('btn', '↺ Tap again', tap), key('btn', '📤 .lrc', save1, 'Save as a .lrc file')] : []), key('btn', '⛶', full, 'Big lyrics')])); follow();
  }
  const full = () => { const on = box.classList.toggle('full'); document.body.classList.toggle('words-full', on); now = -2; follow(); };
  function follow() {
    if (!S.lyricsOn || !P.timed) return; const i = Lib.Lrc.at(P.lines, audio.currentTime + .12); if (i === now) return; now = i;
    li.forEach((e, k) => { e.classList.toggle('now', k === i); e.classList.toggle('past', k < i); }); if (Date.now() - touched < 3500) return; const e = li[Math.max(0, i)], w = $('words'); w.scrollTo({ top: e.offsetTop - w.clientHeight * .4 + e.offsetHeight / 2, behavior: calm ? 'auto' : 'smooth' });
  }
  for (const e of ['wheel', 'touchmove']) $('words').addEventListener(e, () => { touched = Date.now(); }, { passive: true });
  onAudio('timeupdate', follow); onAudio('seeked', follow); setInterval(() => { if (!audio.paused && !document.hidden) follow(); }, 90); addEventListener('mp-song', draw); addEventListener('mp-info', () => { if (S.lyricsOn && !li.length) draw(); });
  function flip() { S.lyricsOn = !S.lyricsOn; save(); draw(); if (S.lyricsOn) box.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }
  return { files, draw, flip, full, edit, tap, put };
})();

const Tools = { eq: openEq, lyrics: Words.flip, speed: openSpeed, calm: () => need('made.js').then(() => need('sounds.js')).then(() => Sounds.open(), () => {}), dj: () => need('dj.js').then(() => DJ.open(), () => {}), stats: () => need('stats.js').then(() => StatsView.open(), () => {}) };
document.querySelectorAll('[data-tool]').forEach(b => { b.onclick = () => Tools[b.dataset.tool](); });

// ---------- More keys, on the keyboard and on headsets ----------
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('textarea, input:not([type="range"]), select')) return; const open = document.querySelector('dialog[open]');
  if (e.key === 'Escape' && document.body.classList.contains('words-full')) return Words.full(); if (open) { if (e.code === 'Space' && open.classList.contains('sheet') && !e.target.closest('button, input')) { e.preventDefault(); togglePlay(); } return; }
  const k = e.key.toLowerCase(), run = { s: () => $('shuffle').click(), r: () => $('repeat').click(), e: openEq, l: Words.flip, d: Tools.dj, f: () => Shelf.love(tracks[current]), n: () => Shelf.tab('next'), '[': () => faster(-.05), ']': () => faster(.05) }[k];
  if (run) { e.preventDefault(); run(); } else if (/^[0-9]$/.test(k) && audio.duration) audio.currentTime = audio.duration * k / 10;
});
const faster = by => { S.speed = Math.max(.5, Math.min(2, Math.round((S.speed + by) * 100) / 100)); save(); applyAll(); syncControls(); };
if ('mediaSession' in navigator) {
  const set = (k, f) => { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) {} }, jump = by => { audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + by)); };
  set('seekto', e => { audio.currentTime = e.seekTime; }); set('seekbackward', e => jump(-(e.seekOffset || 10))); set('seekforward', e => jump(e.seekOffset || 10)); set('stop', () => pause());
  const tell = () => { try { if (audio.duration > 0 && isFinite(audio.duration)) navigator.mediaSession.setPositionState({ duration: audio.duration, playbackRate: audio.playbackRate, position: Math.min(audio.currentTime, audio.duration) }); } catch (e) {} }; for (const e of ['play', 'seeked', 'ratechange', 'loadedmetadata']) onAudio(e, tell);
}

// ---------- The next visualizer, and the big show: the visualizer on the whole screen ----------
(() => {
  const all = [...document.querySelectorAll('[data-seg="viz"] button')].map(b => [b.dataset.v, b.textContent]).filter(v => v[0] !== 'off'), keys = $('viz-keys'), name = make('b', 'viz-name'), body = document.body; let t = 0;
  const go = by => { const i = all.findIndex(v => v[0] === S.viz); S.viz = all[(i + by + all.length) % all.length][0]; save(); applyAll(); syncControls(); name.textContent = all.find(v => v[0] === S.viz)[1]; name.classList.add('show'); clearTimeout(t); t = setTimeout(() => name.classList.remove('show'), 1600); };
  const big = on => { if (on === body.classList.contains('viz-full')) return; body.classList.toggle('viz-full', on); (on ? body : $('player')).prepend(canvas, keys); if (S.viz === 'off') go(1); $('viz-full').textContent = on ? '✕' : '⛶'; $('viz-full').setAttribute('aria-label', on ? 'Close the big show' : 'Big show'); if (on && root.requestFullscreen && matchMedia('(pointer: coarse)').matches) root.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  keys.prepend(name); $('viz-next').onclick = () => go(1); $('viz-full').onclick = () => big(!body.classList.contains('viz-full')); canvas.addEventListener('click', () => { if (body.classList.contains('viz-full')) keys.classList.toggle('away'); });
  document.addEventListener('keydown', e => { if (e.target.matches('textarea, input:not([type="range"]), select') || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') big(false); else if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey) go(1); else if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey) big(!body.classList.contains('viz-full')); }); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && matchMedia('(pointer: coarse)').matches) big(false); });
})();
