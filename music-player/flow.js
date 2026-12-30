'use strict';
// One song into the next: without a gap or fading over, all equally loud. Also what comes next, and repeating a part.
const more = new Map();   // what we know about a song besides its name (id → { album, bpm, lufs, lyrics … }), saved in the browser as "more:id"
const infoOf = t => { let m = t && more.get(t.id); if (t && !m) more.set(t.id, m = { id: t.id }); return m || {}; };
const saveInfo = t => db.putMore(infoOf(t));
let queue = [], from = null;   // queue: ids that come first ("Next up"); from: { name, ids } while an album or a list plays, null for the whole playlist
const Flow = (() => {
  let ready = {}, bell = null, fading = null, late = .03, coming = null, base = null, loop = null;
  const at = id => tracks.findIndex(t => t.id === id);

  // ---------- What comes next ----------
  function order() { const all = tracks.map((t, i) => i), l = from ? from.ids.map(at).filter(i => i >= 0) : all; return l.length ? l : all; }
  const ids = () => order().map(i => tracks[i].id);
  function upcoming(auto = true) {
    while (queue.length && at(queue[0]) < 0) queue.shift();
    if (queue.length) return at(queue[0]);
    if (S.shuffle) { if (coming === null || at(coming) < 0 || at(coming) === current) { const t = tracks[randomIndex()]; coming = t ? t.id : null; } return at(coming); }
    const l = order(), p = l.indexOf(base && at(base) >= 0 ? at(base) : current);
    return p + 1 < l.length ? l[p + 1] : S.repeat === 'all' || !auto ? l[0] ?? -1 : -1;
  }
  function take(i) {   // this song starts now: cross it off
    const id = tracks[i].id;
    if (queue[0] === id) { queue.shift(); base = base || (tracks[current] ? tracks[current].id : null); keepQueue(); } else base = null;
    if (coming === id) coming = null;
  }
  const keepQueue = () => { try { localStorage.setItem('mp-queue', JSON.stringify(queue)); } catch (e) {} dispatchEvent(new Event('mp-queue')); };
  try { const q = JSON.parse(localStorage.getItem('mp-queue') || '[]'); if (Array.isArray(q)) queue = q.filter(x => typeof x === 'string').slice(0, 500); } catch (e) {}
  function list(name, songs, first = 0, mix = false) {   // plays an album or a list
    if (!songs.length) return; from = name ? { name, ids: songs } : null; bag = []; coming = base = null; S.shuffle = mix; applyModes(); if (S.rememberModes) save();
    if (current !== -1) history.push(current); const id = mix ? pick(songs) : songs[first]; load(at(id));
  }
  function add(id, soon) { soon ? queue.unshift(id) : queue.push(id); ready = {}; keepQueue(); }
  const again = () => { coming = null; ready = {}; };   // (shuffle was switched, or the list changed)

  // ---------- Sound: every song equally loud, and the equalizer ----------
  const levelOf = t => S.even && t ? Lib.level(more.get(t.id)) : 1;
  function setLevel(n, t, slow) { if (!nodes.level) return; const g = nodes.level[n].gain, v = levelOf(t); if (slow) g.setTargetAtTime(v, audioCtx.currentTime, .6); else { g.cancelScheduledValues(0); g.value = v; } }
  function sound() {
    players.forEach(p => { p.defaultPlaybackRate = p.playbackRate = S.speed; p.preservesPitch = p.mozPreservesPitch = p.webkitPreservesPitch = S.keepPitch; });
    if (!nodes.eq) return;
    nodes.eq.forEach((f, i) => f.gain.setTargetAtTime(S.eqOn ? S.eq[i] : 0, audioCtx.currentTime, .03));
    nodes.room.gain.setTargetAtTime(S.eqOn ? Lib.EQ.room(S.eq) : 1, audioCtx.currentTime, .03);
    setLevel(players.indexOf(audio), tracks[current], true);
  }
  function graph() {   // both players → loudness → fading over → one way for everything
    nodes.level = players.map(() => audioCtx.createGain()); nodes.mix = players.map(() => audioCtx.createGain()); nodes.room = audioCtx.createGain(); nodes.extra = audioCtx.createGain();
    players.forEach((p, i) => audioCtx.createMediaElementSource(p).connect(nodes.level[i]).connect(nodes.mix[i]).connect(nodes.room)); nodes.mix[players.indexOf(audio) ? 0 : 1].gain.value = 0;
    nodes.eq = Lib.EQ.BANDS.map((f, i) => { const n = audioCtx.createBiquadFilter(); n.type = Lib.EQ.kind(i); n.frequency.value = Lib.EQ.place(i); n.Q.value = Lib.EQ.WIDTH; return n; });
    nodes.limit = audioCtx.createDynamicsCompressor(); nodes.limit.threshold.value = -1.5; nodes.limit.knee.value = 0; nodes.limit.ratio.value = 20; nodes.limit.attack.value = .002; nodes.limit.release.value = .2;   // (keeps loud moments from crackling)
    nodes.fine = audioCtx.createAnalyser(); nodes.fine.fftSize = 4096; nodes.fine.smoothingTimeConstant = .5;
    const p = players[1 - players.indexOf(audio)]; if (!p.src) { p.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=='; p.play().then(() => p.pause(), () => {}); }   // (iPhones only let a player start later when it has started once in a tap)
  }

  // ---------- The change ----------
  function ring(secs, run) {   // an alarm that is on time in a hidden tab too: the end of a silent tone
    const n = audioCtx.createConstantSource(), g = audioCtx.createGain(); let on = true; g.gain.value = 0; n.connect(g).connect(audioCtx.destination);
    n.onended = () => { g.disconnect(); if (on) run(); }; n.start(); n.stop(audioCtx.currentTime + Math.max(.005, secs)); return { stop() { on = false; try { n.stop(); } catch (e) {} } };
  }
  const span = (t, p) => { const m = more.get(t.id) || {}, dur = p && p.duration > 0 && isFinite(p.duration) ? p.duration : t.duration; return { dur, from: m.from || 0, to: m.to || dur }; };
  function arm() {
    if (bell) { bell.stop(); bell = null; }
    const t = tracks[current]; if (!t || audio.paused || !audioCtx || !nodes.mix || fading || !(audio.duration > 0) || sleepMode === 'end' && !loop) return;
    let i, pl;
    if (loop) { if (!(loop.b > loop.a + .2) || audio.currentTime > loop.b + .1) return; i = current; pl = { start: loop.a, end: loop.b, fade: .015 }; }
    else { if (!S.tight && !S.cross) return; i = S.repeat === 'one' ? current : upcoming(); if (i < 0) return; pl = Lib.plan(span(t, audio), span(tracks[i]), S.repeat === 'one' ? 0 : S.cross, S.tight); }
    const left = (pl.end - audio.currentTime) / audio.playbackRate; if (left > 20 || left < -.5) return;
    get(i, pl.start); if (left < 3) bell = ring(left - late, () => { bell = null; over(i, pl); });
  }
  function get(i, start) {   // the other player gets the next song ready
    const t = tracks[i], p = players[1 - players.indexOf(audio)], key = t.id + '@' + start.toFixed(2); if (ready.key === key) return;
    ready = { key, id: t.id }; p.preload = 'auto'; p.src = urlFor(t); p.defaultPlaybackRate = p.playbackRate = S.speed;
    const good = () => { if (ready.key === key) ready.ok = true; };
    p.addEventListener('canplay', () => { if (ready.key !== key) return; if (start > .01) { p.addEventListener('seeked', good, { once: true }); p.currentTime = start; } else good(); }, { once: true });
  }
  function over(i, pl) {
    if (!ready.ok || !tracks[i] || tracks[i].id !== ready.id || audio.paused) return;   // not ready in time: then the usual way, when the song has ended
    const a = players.indexOf(audio), old = audio, p = players[1 - a], up = nodes.mix[1 - a].gain, down = nodes.mix[a].gain, now = audioCtx.currentTime, long = pl.fade > .1, same = i === current;
    setLevel(1 - a, tracks[i]); up.cancelScheduledValues(0); down.cancelScheduledValues(0); up.value = 0; down.value = 1;
    const wave = fn => Float32Array.from({ length: 33 }, (x, k) => fn(k / 32 * Math.PI / 2));
    if (long) { up.setValueCurveAtTime(wave(Math.sin), now + late, pl.fade); down.setValueCurveAtTime(wave(Math.cos), now + late, pl.fade); }
    else { up.setValueAtTime(0, now); up.linearRampToValueAtTime(1, now + .008); down.setValueAtTime(1, now + late); down.linearRampToValueAtTime(0, now + late + pl.fade); }
    if (loop && S.loopUp && same) { S.speed = Math.min(1, Math.round((S.speed + .05) * 100) / 100); save(); applyAll(); syncControls(); }   // (practising: a bit faster every round)
    p.playbackRate = S.speed; p.play().catch(() => {}); audio = p; ready = {};
    setTimeout(() => { const l = audioCtx.currentTime - now - (p.currentTime - pl.start) / p.playbackRate; if (!p.paused && l >= 0 && l < .4) late = (late + l) / 2; }, 160);   // how long this device needs to start a song
    fading = ring(late + pl.fade + .06, () => { fading = null; old.pause(); });
    if (!same) { if (current !== -1) history.push(current); take(i); current = i; show(i); } dispatchEvent(new Event(same ? 'mp-again' : 'mp-song'));
  }
  function stop() {   // somebody picked a song: forget what was planned
    if (bell) { bell.stop(); bell = null; } if (fading) { fading.stop(); fading = null; } ready = {};
    if (!nodes.mix) return; const a = players.indexOf(audio); players[1 - a].pause(); nodes.mix.forEach((n, i) => { n.gain.cancelScheduledValues(0); n.gain.value = i === a ? 1 : 0; });
  }
  const quiet = () => { if (fading) { fading.stop(); fading = null; players[1 - players.indexOf(audio)].pause(); nodes.mix.forEach((n, i) => { n.gain.cancelScheduledValues(0); n.gain.value = players[i] === audio ? 1 : 0; }); } if (bell) { bell.stop(); bell = null; } };
  for (const e of ['timeupdate', 'play', 'seeked', 'ratechange']) onAudio(e, arm); onAudio('pause', quiet);
  return { order, ids, upcoming, take, list, add, again, sound, graph, arm, stop, setLevel, keepQueue, ring, get base() { return base; }, get late() { return late; }, get loop() { return loop; }, set loop(v) { loop = v; again(); arm(); } };
})();
