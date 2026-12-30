'use strict';
// Everything about a song that isn't its name: read from the file, and measured while nothing else is going on.
const Info = (() => {
  const VERSION = 1;   // (one higher: all songs are read and measured again)
  const KEEP = ['album', 'albumArtist', 'year', 'genre', 'track', 'disc', 'gain', 'lyrics'];
  let worker = null, busy = false, timer = 0, jobs = 0; const open = new Map(), bad = new Set();
  function from(t, tags) {   // what a file said about itself (what somebody typed in stays)
    const m = more.get(t.id) || { id: t.id }; m.read = VERSION; if (t.blob && t.blob.name) m.file = t.blob.name;
    for (const k of KEEP) if (tags[k] != null && m[k] == null) m[k] = tags[k];
    if (tags.bpm && !m.bpm) { m.bpm = tags.bpm; m.bpmFile = true; } if (tags.key && m.key == null) { const k = Lib.Keys.parse(tags.key); if (k !== null) { m.key = k; m.keyFile = true; } }
    return m;
  }
  function ask(job, chs, sr) {   // the long sums happen in a Worker
    if (!worker) { worker = new Worker('analyse.js'); worker.onmessage = e => { const f = open.get(e.data.id); open.delete(e.data.id); if (f) f(e.data.out); }; worker.onerror = () => { for (const f of open.values()) f(null); open.clear(); worker = null; }; }
    return new Promise(ok => { const id = ++jobs; open.set(id, ok); worker.postMessage({ id, job, chs, sr }, chs.map(c => c.buffer)); });
  }
  async function decode(blob, sr = 22050) {
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new Ctx(1, 1, sr); } catch (e) { c = new Ctx(1, 1, 44100); }
    const data = await blob.arrayBuffer(); return new Promise((ok, no) => { const p = c.decodeAudioData(data, ok, no); if (p) p.catch(no); });
  }
  async function measure(t) {
    const m = infoOf(t); if (t.duration > 900 || t.blob.size > 6e7) { m.heard = VERSION; return saveInfo(t); }   // (too long to hold in memory)
    const b = await decode(t.blob), chs = []; for (let i = 0; i < Math.min(2, b.numberOfChannels); i++) chs.push(b.getChannelData(i).slice());
    const o = await ask('song', chs, b.sampleRate); if (!o) throw 0;
    for (const k of ['lufs', 'peak', 'from', 'to', 'beat', 'sure', 'energy', 'shape']) m[k] = o[k];
    if (!m.bpmFile || !m.bpm) m.bpm = o.bpm; else if (o.bpm && Math.abs(o.bpm / m.bpm - 1) < .02) m.bpm = o.bpm; if (!m.keyFile) m.key = o.key; m.heard = VERSION;
    if (more.get(t.id) === m) await saveInfo(t); if (t === tracks[current]) Flow.setLevel(players.indexOf(audio), t, true);
  }
  const waiting = () => tracks.filter(t => { const m = more.get(t.id); return !bad.has(t.id) && (!m || m.read !== VERSION || m.heard !== VERSION); });
  async function step() {   // one song after the other, first the one that comes next
    if (busy || document.hidden) return; const todo = waiting(); if (!todo.length) { dispatchEvent(new Event('mp-info')); if (worker && !open.size) { worker.terminate(); worker = null; } return; }
    const nextOne = tracks[Flow.upcoming()], t = [tracks[current], nextOne].find(x => todo.includes(x)) || todo[0]; busy = true;
    try { const m = more.get(t.id); if (!m || m.read !== VERSION) { more.set(t.id, from(t, S.readTags ? await Tags.read(t.blob) : {})); await saveInfo(t); } if (infoOf(t).heard !== VERSION) await measure(t); } catch (e) { bad.add(t.id); }
    busy = false; dispatchEvent(new Event('mp-info')); soon(250);
  }
  function tidy(m) {   // saved information that got broken is left out, the rest stays
    const n = { id: m.id }; for (const k of ['lufs', 'peak', 'from', 'to', 'bpm', 'beat', 'key', 'energy', 'sure', 'year', 'track', 'disc', 'gain', 'read', 'heard']) if (Number.isFinite(m[k])) n[k] = m[k]; for (const k of ['album', 'albumArtist', 'genre', 'lyrics', 'file']) if (typeof m[k] === 'string') n[k] = m[k];
    for (const k of ['fav', 'bpmFile', 'keyFile']) if (m[k] === true) n[k] = true; if (m.shape instanceof Uint8Array) n.shape = m.shape; return n;
  }
  const soon = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(step, ms); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(); });
  return { from, soon, tidy, waiting, decode, ask, measure };
})();
