'use strict';
// Rain, waves, a fire … and calm music that never ends. Nothing here is a recording: the page makes every sound by itself.
const Sounds = (() => {
  const { ALL, SR } = Made, rnd = Math.random, white = () => rnd() * 2 - 1; let wanted = false, bus = null, room = null, on = {}, song = null, voices = {}, tick = 0, secs = 0, secsAll = 0;
  const made = {}, waiting = {}; let maker = null;
  function bake(id) {   // the Worker makes a sound the first time you want it
    if (!maker) { maker = new Worker('made.js'); maker.onmessage = ({ data: m }) => { const b = made[m.id] = audioCtx.createBuffer(2, m.l.length, SR); b.copyToChannel(m.l, 0); b.copyToChannel(m.r, 1); delete waiting[m.id]; if (on[m.id] && wanted) start(m.id, on[m.id]); }; }
    if (!waiting[id]) { waiting[id] = true; maker.postMessage(id); }
  }
  function start(id, v) {
    if (!made[id]) return bake(id);
    if (!voices[id]) { const s = audioCtx.createBufferSource(), g = audioCtx.createGain(); s.buffer = made[id]; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(0, rnd() * ALL[id][2]); voices[id] = { s, g }; }
    voices[id].g.gain.setTargetAtTime(Math.pow(v / 100, 1.6) * 1.1, audioCtx.currentTime, .35);
  }
  function stop(id) { const v = voices[id]; if (!v) return; delete voices[id]; v.g.gain.setTargetAtTime(0, audioCtx.currentTime, .25); v.s.stop(audioCtx.currentTime + 1.5); }

  // ---------- Music that never ends: chords, a melody that comes back changed, and soft drums in some moods ----------
  const MOODS = {   // ✏️ EDIT: speed, how high, which chords (steps of the scale), and who plays
    piano: ['Soft piano', '🎹', { bpm: 62, root: 57, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 0, 4, 5]], pad: .035, tone: 'piano', busy: .42 }],
    space: ['Far away', '🪐', { bpm: 46, root: 50, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 1, 4, 1], [0, 4, 1, 5]], pad: .085, tone: 'bell', busy: .22 }],
    bus: ['Night bus', '🎧', { bpm: 74, root: 53, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 3, 6, 2], [0, 5, 3, 4], [5, 4, 0, 0]], pad: .03, tone: 'keys', busy: .4, drums: true }],
    box: ['Music box', '🎁', { bpm: 84, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 3, 4, 0], [0, 5, 1, 4]], pad: .02, tone: 'box', busy: .6 }],
    deep: ['Under water', '🐋', { bpm: 40, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 5, 0, 3], [0, 2, 5, 4]], pad: .1, tone: 'bell', busy: .15 }],
    blocks: ['Little blocks', '🧱', { bpm: 96, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 1, 3, 2], [0, 3, 1, 2]], pad: .018, tone: 'chip', busy: .55, drums: true }],
  };
  MOODS.bus[1] = '🚌'; MOODS.deep[1] = '🌊';
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(t, m, len, v, kind, out) {
    const P = { piano: [[1, 1, 1.6], [2, .42, 2.4], [3, .16, 3.6], [4.01, .07, 5]], keys: [[1, 1, 1.5], [2, .18, 2], [7, .05, 9]], bell: [[1, 1, .8], [2.76, .22, 1.8], [5.4, .08, 3.4]], box: [[1, 1, 2.6], [4, .2, 6], [6.3, .07, 9]], chip: [[1, 1, 4.5]] }[kind], f = hz(m);
    for (const [mul, amp, fall] of P) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = kind === 'chip' ? 'triangle' : 'sine'; o.frequency.value = f * mul; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * amp, t + (kind === 'bell' ? .02 : .006)); g.gain.setTargetAtTime(0, t + .01, 1 / fall * .55 * (kind === 'bell' ? 2 : 1)); o.connect(g).connect(out); o.start(t); o.stop(t + Math.min(9, 6 / fall + len)); }
  }
  function pad(t, m, len, v, out) { const g = audioCtx.createGain(), l = audioCtx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(380, t); l.frequency.linearRampToValueAtTime(950, t + len / 2); l.frequency.linearRampToValueAtTime(380, t + len * 1.3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .4); g.gain.setValueAtTime(v, t + len * .8); g.gain.linearRampToValueAtTime(0, t + len * 1.35); for (const d of [-6, 5]) { const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(l); o.start(t); o.stop(t + len * 1.4); } l.connect(g).connect(out); }
  let hiss = null;
  function drum(t, kind, v, out) { const g = audioCtx.createGain(); if (kind === 'kick') { const o = audioCtx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(44, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(out); o.start(t); o.stop(t + .3); return; }
    if (!hiss) { hiss = audioCtx.createBuffer(1, SR * 2, SR); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = white() * .5; } const s = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(); s.buffer = hiss; f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 6500 : 1500; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + (kind === 'hat' ? .05 : .16)); s.connect(f).connect(g).connect(out); s.start(t, rnd()); s.stop(t + .2); }
  function play1(id) {
    end(); const M = MOODS[id][2], out = audioCtx.createGain(), wet = audioCtx.createGain(), beat = 60 / M.bpm, me = { id, out, stop: false, vol: on.vol ?? 70 }; out.gain.value = 0; out.gain.setTargetAtTime(me.vol / 70 * .9, audioCtx.currentTime, .4); out.connect(bus);
    if (!room) { room = audioCtx.createConvolver(); const b = audioCtx.createBuffer(2, audioCtx.sampleRate * 3, audioCtx.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let y = 0; for (let i = 0; i < x.length; i++) { y += .3 * (white() - y); x[i] = y * Math.pow(1 - i / x.length, 3); } } room.buffer = b; }
    wet.gain.value = .5; out.connect(wet).connect(room); room.connect(bus);
    const S7 = M.scale, L = S7.length, step = d => M.root + S7[((d % L) + L) % L] + 12 * Math.floor(d / L); let bar = 0, at = audioCtx.currentTime + .15, chords = pick(M.chords), root = 0, idea = [], place = 7;
    const newIdea = () => { idea = []; let p = place; for (let i = 0; i < 8; i++) { if (rnd() < M.busy || i === 0) { p += pick([-2, -1, -1, 1, 1, 2, 3, -3]); p = Math.max(L - 2, Math.min(L * 2 + 2, p)); idea.push([i, p, .6 + rnd() * .4]); } } place = p; }; newIdea();
    const next = () => {
      if (me.stop) return; while (at < audioCtx.currentTime + beat * 4 + 1.5) {
        if (bar && bar % 16 === 0) { chords = pick(M.chords); root = pick([0, 0, 2, -3, 5]); } if (bar % 4 === 0 && rnd() < .55) newIdea();
        const c = chords[bar % 4], notes = [0, 2, 4].map(q => step(c + q) + root); notes.forEach((n, i) => { if (M.pad) pad(at, n, beat * 4, M.pad, out); if (M.tone === 'piano' || M.tone === 'keys') tone(at + i * .035, n, beat * 3, .075, M.tone, out); }); tone(at, notes[0] - 12, beat * 4, .13, M.tone === 'chip' ? 'chip' : 'keys', out);
        if (bar % 8 < 7) for (const [i, p, v] of idea) { const q = bar % 2 && rnd() < .3 ? p + pick([-1, 1]) : p, near = notes.some(n => (n - step(q) - root) % 12 === 0) || i % 2, m = (near ? step(q) : step(q - 1)) + root + (M.tone === 'box' ? 12 : 0); tone(at + i * beat / 2 + (M.drums && i % 2 ? beat * .06 : 0) + rnd() * .012, m, beat, .1 * v, M.tone, out); }
        if (M.drums && bar > 1) for (let i = 0; i < 4; i++) { if (i % 2 === 0) drum(at + i * beat, 'kick', .28, out); else drum(at + i * beat, 'snare', .1, out); drum(at + i * beat, 'hat', .03, out); drum(at + (i + .56) * beat, 'hat', .045, out); }
        bar++; at += beat * 4;
      }
      me.bell = Flow.ring(beat * 3, next);
    }; next(); song = me;
  }
  function end() { if (!song) return; const o = song.out; song.stop = true; if (song.bell) song.bell.stop(); o.gain.cancelScheduledValues(0); o.gain.setTargetAtTime(0, audioCtx.currentTime, .3); setTimeout(() => o.disconnect(), 2500); song = null; }

  // ---------- On and off ----------
  const keep = () => { try { localStorage.setItem('mp-sounds', JSON.stringify(on)); } catch (e) {} };
  try { const o = JSON.parse(localStorage.getItem('mp-sounds') || '{}'); if (o && typeof o === 'object') { for (const k in ALL) if (o[k] > 0 && o[k] <= 100) on[k] = +o[k]; if (MOODS[o.mood]) on.mood = o.mood; if (o.vol > 0 && o.vol <= 100) on.vol = +o.vol; } } catch (e) {}
  const busy = () => wanted && (!!song || Object.keys(ALL).some(k => on[k]));
  function wake() { setupAudioGraph(); if (!audioCtx) return false; if (!bus) { bus = audioCtx.createGain(); bus.gain.value = .9; bus.connect(nodes.extra); } if (audioCtx.state === 'suspended') audioCtx.resume(); return true; }
  function apply() {
    if (!wake()) return; wanted = true; for (const k in ALL) if (on[k]) start(k, on[k]); else stop(k); if (!on.mood) end(); else if (!song || song.id !== on.mood) play1(on.mood); if (song) song.out.gain.setTargetAtTime((on.vol ?? 70) / 70 * .9, audioCtx.currentTime, .2); keep(); lit();
  }
  function hush() { wanted = false; for (const k in voices) stop(k); end(); lit(); }
  function lit() {
    const b = busy(); window.extraLive = b; document.querySelector('.tools [data-tool="calm"]').classList.toggle('on', b); clearInterval(tick); if (b) tick = setInterval(() => { secs += 5; secsAll += 5; if (secs >= 15) { Shelf.sum(secs); secs = 0; } if (secsAll % 60 === 0 && window.GS) GS.result('music-sounds', secsAll / 60); }, 5000);
    if ('mediaSession' in navigator && b && audio.paused) navigator.mediaSession.playbackState = 'playing';
  }
  addEventListener('mp-sleep', hush);
  const MIXES = [['Rainy window', { rain: 65, fire: 35, mood: 'piano' }], ['Beach', { waves: 75, wind: 25, mood: 'space' }], ['Study', { brown: 30, rain: 25, mood: 'bus' }], ['Camping', { night: 45, fire: 60, stream: 25 }], ['Sleeping train', { train: 70, rain: 30 }], ['Storm', { rain: 80, storm: 90, wind: 45 }], ['Only noise', { brown: 70 }]];
  function open() {
    sheet('calm', 'Rain and calm music', (body, d) => {
      const mixes = make('div', 'picks'), nat = make('div', 'calm-grid'), mus = make('div', 'calm-grid'), vol = make('div', 'srow'), foot = make('div', 'row calm-foot');
      const card = (icon, name, isOn, run, value, slide) => { const w = make('div', 'calm-key' + (isOn ? ' on' : '')), b = key('', '', run), s = make('span', 'ic', icon); b.append(s, make('b', '', name)); b.setAttribute('aria-pressed', !!isOn); w.append(b); if (isOn && slide) { const r = make('input'); r.type = 'range'; r.min = 5; r.max = 100; r.step = 5; r.value = value; r.setAttribute('aria-label', name + ': how loud'); r.oninput = () => { slide(+r.value); paintRange(r); }; paintRange(r); w.append(r); } return w; };
      const paint = () => {
        const b = busy(), same = o => { const n = Object.fromEntries(Object.entries(on).filter(e => e[0] !== 'vol' && e[1])); return b && JSON.stringify(Object.entries(n).sort()) === JSON.stringify(Object.entries(o).sort()); }, had = document.activeElement && document.activeElement.textContent;
        picks(mixes, MIXES.map(([n]) => [n, n]), (MIXES.find(m => same(m[1])) || [])[0], n => { const v = on.vol; on = { ...MIXES.find(m => m[0] === n)[1] }; if (v) on.vol = v; apply(); paint(); });
        nat.replaceChildren(...Object.entries(ALL).map(([k, [n, i]]) => card(i, n, b && on[k], () => { if (!busy()) for (const x in ALL) delete on[x]; on[k] = on[k] && b ? 0 : 60; if (!on[k]) delete on[k]; if (!busy() && !song) delete on.mood; apply(); paint(); }, on[k], v => { on[k] = v; apply(); })));
        mus.replaceChildren(...Object.entries(MOODS).map(([k, [n, i]]) => card(i, n, song && song.id === k, () => { if (!busy()) for (const x in ALL) delete on[x]; if (song && song.id === k) delete on.mood; else on.mood = k; apply(); paint(); }, on.vol ?? 70, v => { on.vol = v; apply(); })));
        foot.replaceChildren(...(b ? [key('btn primary', '⏹ Stop all', () => { hush(); paint(); }), ...(song ? [key('btn', '🎲 Another tune', () => play1(song.id))] : [])] : Object.keys(on).some(k => k !== 'vol') ? [key('btn gold', '▶ Same as last time', () => { apply(); paint(); })] : []), ...[[15, '15 min'], [30, '30 min'], [60, '1 hour']].map(([m, t]) => key('btn' + (sleepMode === m ? ' on' : ''), '💤 ' + t, () => { document.querySelector(`#sleep-seg [data-sleep="${sleepMode === m ? 0 : m}"]`).click(); paint(); say(sleepMode ? `Everything stops after ${t}` : 'Sleep timer off'); })));
        if (had) { const f = [...d.querySelectorAll('button')].find(x => x.textContent === had); if (f) f.focus({ preventScroll: true }); }
      };
      body.append(make('p', 'muted small', 'Made by this page, not recorded. Mix as many as you like, also under your own songs.'), mixes, make('h3', '', 'Sounds'), nat, make('h3', '', 'Music that never ends'), mus, foot); paint();
    });
  }
  return { open, apply, hush, busy, ALL, MOODS, get on() { return on; }, set on(v) { on = v; } };
})();
