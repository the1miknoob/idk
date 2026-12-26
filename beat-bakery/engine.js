'use strict';
// Plays the song: a mixer built out of Web Audio parts, and a clock that plans every note a little ahead (so the timing stays exact even when the page is busy).
{
const BB = globalThis.BB;
const { max, min, pow } = Math, STEP = s => 15 / s.bpm;   // one step (1/16) in seconds

// ---- All calculated sounds ----
const bank = BB.bank = { got: new Map(), wait: new Map(), own: {}, worker: null };
const zone = (i, key) => BB.INST[i].drum ? 60 : Math.round(key / 4) * 4;   // every 4th key is calculated, the ones between are played a bit faster or slower
const toBuffer = (ch, rate = BB.SR) => { const b = new AudioBuffer({ numberOfChannels: ch.length, length: ch[0].length, sampleRate: rate }); ch.forEach((x, c) => b.copyToChannel(x, c)); return b; };
bank.toBuffer = toBuffer;
try { bank.worker = new Worker('sounds.js'); bank.worker.onmessage = e => done(e.data); bank.worker.onerror = () => { bank.worker = null; for (const [id, w] of [...bank.wait]) { const [i, k] = id.split(':').map(Number); done({ i, key: k, ...BB.render(i, k) }); } }; } catch (e) { /* then the page calculates them itself */ }
function done(m) { const id = m.i + ':' + m.key, w = bank.wait.get(id); if (m.ch) bank.got.set(id, { buf: toBuffer(m.ch), loop: m.loop, key: m.key }); bank.wait.delete(id); if (w) w.forEach(f => f()); }
/** Makes sure this sound is there; the promise is done when it can be played. */
bank.need = (i, key) => {
  if (i >= 240 || !BB.INST[i]) return Promise.resolve(); const z = zone(i, key), id = i + ':' + z; if (bank.got.has(id)) return Promise.resolve();
  return new Promise(ok => { if (bank.wait.has(id)) return bank.wait.get(id).push(ok); bank.wait.set(id, [ok]); if (bank.worker) bank.worker.postMessage([i, z]); else setTimeout(() => done({ i, key: z, ...BB.render(i, z) }), 0); });
};
/** Everything these patterns need. */
bank.prepare = (s, pats = s.pt.map((p, i) => i)) => {
  const list = new Map(); for (const pi of pats) s.tr.forEach((t, ti) => { if (t.i >= 240) return; for (const n of s.pt[pi].n[ti]) for (const k of BB.keysOf(s, t, n)) for (const o of t.ch && t.ar > 1 ? [0, 12] : [0]) { const z = zone(t.i, k + o); list.set(t.i + ':' + z, [t.i, z]); } });
  return Promise.all([...list.values()].map(([i, z]) => bank.need(i, z)));
};

// ---- Curves and rooms ----
const curves = {}, dirt = a => curves[a] || (curves[a] = (() => { const c = new Float32Array(2049), k = 1 + pow(a / 100, 1.7) * 34, g = pow(k, -.62); for (let i = 0; i < 2049; i++) c[i] = Math.tanh(k * (i / 1024 - 1)) * g; return c; })());
const ceiling = (() => { const c = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27)); } return c; })();   // straight up to .7, then bends: it can never be louder than .97
const hall = (ctx, size) => {   // a room is noise that dies away and gets darker
  const sec = .35 + pow(size / 100, 1.5) * 4.6, n = Math.floor(sec * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const R = BB.rng(11 + c), x = b.getChannelData(c); let z = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .75 * pow(1 - t, 2) + .06; z += ((R() * 2 - 1) - z) * k; x[i] = z / Math.sqrt(k) * Math.exp(-6.2 * t) * min(1, i / 500) * (1 - t); } } return b; };
const dust = ctx => { const n = ctx.sampleRate * 5, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0), R = BB.rng(5); let z = 0; for (let i = 0; i < n; i++) { z += ((R() * 2 - 1) - z) * .3; x[i] = z * .02; } for (let k = 0; k < 75; k++) { const at = Math.floor(R() * (n - 99)), a = (.08 + R() * R() * .5) * (R() < .5 ? -1 : 1); for (let j = 0; j < 40; j++) x[at + j] += a * Math.exp(-j / (3 + R() * 6)) * (j ? 1 : .5); } return b; };
const lpHz = c => c >= 50 ? 20000 : 110 * pow(20000 / 110, c / 50), hpHz = c => c <= 50 ? 10 : 20 * pow(300, (c - 50) / 50);

// ---- The mixer: every track goes through filter, dirt, pump, volume and pan, then into the main one ----
class Mixer {
  constructor(ctx, s) {
    this.ctx = ctx; this.tr = []; this.voices = []; this.auto = {}; this.live = !(ctx instanceof OfflineAudioContext);
    const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, F = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.G = G; this.F = F; this.sum = G(1); this.tapeL = F('lowpass', 20000, .5); this.wow = ctx.createDelay(.1); this.wow.delayTime.value = 0;
    this.lfo = ctx.createOscillator(); this.lfo.frequency.value = .55; this.lfoG = G(0); this.lfo.connect(this.lfoG).connect(this.wow.delayTime); this.lfo.start();
    const c = this.comp = ctx.createDynamicsCompressor(); c.threshold.value = -15; c.ratio.value = 3; c.knee.value = 14; c.attack.value = .012; c.release.value = .16;
    const w = ctx.createWaveShaper(); w.curve = ceiling; this.half = G(.5); this.vol = G(.8); this.out = G(1);
    this.sum.connect(this.tapeL).connect(this.wow).connect(c).connect(this.vol).connect(this.half).connect(w).connect(this.out).connect(ctx.destination);
    this.crack = ctx.createBufferSource(); this.crack.buffer = dust(ctx); this.crack.loop = true; this.crackG = G(0); this.crack.connect(this.crackG).connect(this.sum); this.crack.start();
    // room and echo
    this.revIn = F('highpass', 230); this.conv = ctx.createConvolver(); this.revOut = G(.9); this.revIn.connect(this.conv).connect(this.revOut).connect(this.sum); this.roomIs = -1;
    this.ecoIn = F('highpass', 180); const a = this.d1 = ctx.createDelay(3.2), b = this.d2 = ctx.createDelay(3.2), dark = F('lowpass', 3600), pl = this.pan(-.55), pr = this.pan(.55); this.again = G(.35);
    this.ecoIn.connect(a); a.connect(dark).connect(this.again).connect(b); const back = this.back = G(.35); b.connect(back).connect(a); a.connect(pl); b.connect(pr); pl.connect(this.sum); pr.connect(this.sum);
    this.sync(s, true);
  }
  pan(v) { if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = v; return p; } return this.G(1); }
  strip() {
    const { G, F, ctx } = this, k = { in: G(1), hp: F('highpass', 10), lp: F('lowpass', 20000), drv: ctx.createWaveShaper(), duck: G(1), vol: G(0), pan: this.pan(0), rev: G(0), eco: G(0), drvIs: 0, last: null };
    k.in.connect(k.hp).connect(k.lp).connect(k.drv).connect(k.duck).connect(k.vol).connect(k.pan); k.pan.connect(this.sum); k.pan.connect(k.rev).connect(this.revIn); k.pan.connect(k.eco).connect(this.ecoIn); return k;
  }
  /** Sets every knob to what the song says. Cheap, so it's simply called after every change. */
  sync(s, now) {
    const t = this.ctx.currentTime, set = (p, v) => { if (now) p.value = v; else if (p._v !== v) p.setTargetAtTime(v, t, .02); p._v = v; }, solo = s.tr.some(x => x.s), step = STEP(s), F = s.fx;
    while (this.tr.length < s.tr.length) this.tr.push(this.strip());
    this.tr.forEach((k, i) => {
      const x = s.tr[i]; if (!x) return set(k.vol.gain, 0); const K = id => BB.knob(x, id); k.on = !x.m && (!solo || x.s);
      set(k.vol.gain, k.on ? pow(x.vol / 75, 1.8) : 0); if (k.pan.pan) set(k.pan.pan, x.pan / 50); const w = K('wob') / 100;
      if (!this.auto[i + 'cut']) { set(k.lp.frequency, min(lpHz(K('cut')), w ? 20000 * pow(.045, Math.sqrt(w)) : 20000)); set(k.hp.frequency, hpHz(K('cut'))); }
      const q = .7 + pow(K('res') / 100, 1.6) * 13; set(k.lp.Q, q > .9 ? 20 * Math.log10(q) : 0); set(k.hp.Q, K('cut') > 50 && q > .9 ? 14 * Math.log10(q) : 0);
      const d = K('drv'); if (d !== k.drvIs) { k.drvIs = d; k.drv.curve = d ? dirt(d) : null; k.drv.oversample = d ? '2x' : 'none'; }
      set(k.rev.gain, pow(K('rev') / 100, 1.4) * 1.3); set(k.eco.gain, pow(K('eco') / 100, 1.3)); if (!K('duck')) set(k.duck.gain, 1);
      if (w && !k.wob) { k.wobG = this.G(0); k.wobG.connect(k.lp.detune); k.wob = this.ctx.createOscillator(); k.wob.connect(k.wobG); k.wob.start(this.from || t); }
      if (k.wob) { set(k.wobG.gain, w * 2500); set(k.wob.frequency, [.125, .25, .5, 1][min(3, K('wsp') >> 5)] / 2 / step); }
    });
    if (F.room !== this.roomIs) { this.roomIs = F.room; clearTimeout(this.roomT); const go = () => { this.conv.buffer = hall(this.ctx, F.room); }; if (now) go(); else this.roomT = setTimeout(go, 160); }
    const e = BB.ECHO[F.time][1] * step; set(this.d1.delayTime, min(3.1, e)); set(this.d2.delayTime, min(3.1, e)); set(this.again.gain, F.again / 100 + .1); set(this.back.gain, F.again / 100);
    const p = F.tape / 100; set(this.tapeL.frequency, p ? 15000 * pow(.23, p) : 20000); set(this.wow.delayTime, p * .006); set(this.lfoG.gain, p * p * .0011); set(this.crackG.gain, p * .55); set(this.vol.gain, pow(F.vol / 80, 1.6));
  }
  /** One sound, exactly at t. dur: seconds until the key is let go. */
  play(s, ti, key, t, dur, v = 2, soft = 1) {
    const x = s.tr[ti], k = this.tr[ti]; if (!x || !k) return null; const K = id => BB.knob(x, id), own = x.i >= 240, it = own ? { drum: x.om !== 1 } : BB.INST[x.i], ctx = this.ctx;
    let b, rate, from = 0, cut = 0; if (own) { const o = bank.own[x.i - 240] || bank.own.none; if (!o) return null; b = o; rate = pow(2, (key - 60) / 12); if (x.om === 2 && o.cuts) { const c = ((key - 60 - x.up) % 8 + 8) % 8; from = o.cuts[c]; cut = o.cuts[c + 1] - from; rate = pow(2, x.up / 12); } }
    else { b = bank.got.get(x.i + ':' + zone(x.i, key)); if (!b) { bank.need(x.i, key); return null; } rate = pow(2, (key - b.key) / 12); }
    const src = ctx.createBufferSource(), g = ctx.createGain(), long = b.buf.duration / rate, lenK = K('len') / 100, vol = [0, .42, .76, 1.05][v] * soft; src.buffer = b.buf; src.playbackRate.value = rate; if (b.loop) { src.loop = true; src.loopStart = b.loop[0]; src.loopEnd = b.loop[1]; }
    const rel = .008 + pow(K('rel') / 100, 2) * 1.1; let off = it.drum ? (cut ? cut / rate : long) * (lenK < 1 ? .04 + lenK * lenK * .8 : 1) : max(.03, dur * max(.06, lenK)); if (!b.loop) off = min(off, long);
    const a = min(pow(K('att') / 100, 2) * 1.6, off * .9); if (a > .002) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); } else g.gain.setValueAtTime(vol, t);
    const tail = it.drum ? (cut ? .006 : lenK < 1 ? .03 : 0) : rel; let end = t + long; if (tail && off < long || b.loop) { g.gain.setTargetAtTime(0, t + off, tail || .01); end = min(b.loop ? 1e9 : end, t + off + tail * 7 + .02); }
    // one voice at a time for basses and leads; a closed hat closes the open one
    const mono = it.mono || it.group === 'Kick' || own && !x.ch, l = k.last; if (mono && l && l.end > t && l.t < t - .001) { this.hush(l, t); const sl = K('sld'); if (sl && !own && l.off > t - .06 && l.key !== key) { src.playbackRate.setValueAtTime(rate * pow(2, (l.key - key) / 12), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + .03 + sl / 100 * .3); } }
    const vo = { src, g, t, end, off: t + off, key, ti }; if ((it.shut || it.open) && this.open && this.open.end > t && this.open.t < t) this.hush(this.open, t, .012); if (it.open) this.open = vo; k.last = vo;
    src.connect(g).connect(k.in); src.start(t, from); src.stop(end);
    if (this.live) { this.voices.push(vo); if (this.voices.length > 56) { const now = ctx.currentTime; this.voices = this.voices.filter(z => z.end > now); while (this.voices.length > 44) this.hush(this.voices.shift(), max(now, 0), .02); } }
    return vo;
  }
  hush(v, t, tau = .005) { if (v.end <= t) return; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, tau); v.end = t + tau * 8; try { v.src.stop(v.end); } catch (e) { /* already over */ } }
  /** The pump: everything with "Pump" steps back when the kick comes. */
  pump(s, t) { s.tr.forEach((x, i) => { const d = BB.knob(x, 'duck'); if (!d) return; const g = this.tr[i].duck.gain, r = min(.42, STEP(s) * 3.4); g.setTargetAtTime(1 - d / 100, t, .004); g.setTargetAtTime(1, t + .035, r / 3); }); }
  /** A drawn curve (or back to the knob when this pattern has none). */
  curve(s, pi, step, t) {
    const len = STEP(s); s.tr.forEach((x, i) => { const a = s.pt[pi].au[i], k = this.tr[i]; for (const id of BB.AUTO) { const on = a && a.k === id, tag = i + id; if (!on && !this.auto[tag]) continue; const z = p => p.setTargetAtTime, go = (p, v) => { p.setTargetAtTime(v, t, len * .3); p._v = on ? null : v; };
      const v = on ? a.p[step] / 31 * 100 : null; this.auto[tag] = !!on; if (id === 'cut') { const c = on ? v : BB.knob(x, 'cut'); go(k.lp.frequency, lpHz(c)); go(k.hp.frequency, hpHz(c)); } else if (id === 'vol') { if (k.on) go(k.vol.gain, pow((on ? v : x.vol) / 75, 1.8)); }
      else if (id === 'pan') { if (k.pan.pan) go(k.pan.pan, on ? v / 50 - 1 : x.pan / 50); } else { const w = on ? v : BB.knob(x, id); go(k[id].gain, id === 'rev' ? pow(w / 100, 1.4) * 1.3 : pow(w / 100, 1.3)); } } });
  }
  /** Plans one step of one pattern. tell(track, time, hit) is called for every sound (for the moving pictures). */
  step(s, pi, step, t, tell) {
    const len = STEP(s), late = BB.late(s, step) * len, kick = s.tr.findIndex(x => x.i < 240 && BB.INST[x.i].group === 'Kick'); this.curve(s, pi, step, t);
    s.tr.forEach((x, ti) => { const on = this.tr[ti].on; if (!s.pt[pi].n[ti].length) return; for (const h of BB.hits(s, pi, ti, step)) {
      const at = t + late + h.at * len; if (ti === kick && !h.roll) this.pump(s, at); if (!on) continue;
      const soft = h.keys.length > 1 ? .8 : 1; for (const key of h.keys) this.play(s, ti, key, at, h.len * len, h.v, soft * (h.roll ? .82 : 1)); if (tell) tell(ti, at, h); } });
  }
  wobble(t) { this.from = t; for (const k of this.tr) if (k.wob) { try { k.wob.stop(t); } catch (e) { /* never started */ } const f = k.wob.frequency._v; k.wob = this.ctx.createOscillator(); k.wob.frequency.value = f || 2; k.wob.frequency._v = f; k.wob.connect(k.wobG); k.wob.start(t); } }
  quiet() { const t = this.ctx.currentTime; for (const v of this.voices) if (v.t > t) { v.end = 0; try { v.src.stop(0); } catch (e) { /* fine */ } v.g.disconnect(); } else this.hush(v, t, .02); this.voices = []; this.tr.forEach(k => { k.last = null; k.duck.gain.cancelScheduledValues(t); k.duck.gain.setTargetAtTime(1, t, .02); }); this.open = null; }
}
BB.Mixer = Mixer;

// ---- The clock ----
BB.player = {
  ctx: null, mix: null, on: false, song: null, mode: 'loop', pat: 0, next: null, step: 0, pos: 0, t: 0, ahead: .1, ev: [], stats: { late: 0, plans: 0, gap: 0 },
  /** The first time somebody taps something that sounds. */
  wake(s) { this.song = s || this.song; if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); this.mix = new Mixer(this.ctx, this.song); this.hear(); } if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return this.ctx; },
  hear() { if (this.mix) this.mix.out.gain.setTargetAtTime(window.GS && GS.muted ? 0 : 1, this.ctx.currentTime, .015); },
  start() { const c = this.wake(); if (this.on) return; this.on = true; this.step = 0; this.next = null; this.t = c.currentTime + .06; this.mix.wobble(this.t); this.ev = []; this.was = performance.now(); this.ahead = .12; this.tick(); this.timer = setInterval(() => this.tick(), 25); },
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); this.mix.quiet(); this.ev = []; this.next = null; },
  tick() {
    const c = this.ctx, w = performance.now(), gap = (w - this.was) / 1000; this.was = w; if (c.state !== 'running') { this.t = max(this.t, c.currentTime + .05); if (c.currentTime > .001) return; }
    this.stats.gap = max(this.stats.gap, gap); this.ahead = max(gap * 1.6 + .06, .1 + (this.ahead - .1) * .995); this.ahead = min(this.ahead, .6);   // a busy phone: plan further ahead
    if (this.t < c.currentTime - .02) { const st = STEP(this.song), n = Math.ceil((c.currentTime + .03 - this.t) / st); this.stats.late += n; for (let i = 0; i < n; i++) { this.t += st; this.go(); } }   // it stood still for too long: leave steps out, but stay on the beat
    while (this.t < c.currentTime + this.ahead) {
      const s = this.song, pi = min(this.pat, s.pt.length - 1), t = this.t; if (this.step === 0 || this.step >= s.pt[pi].bars * 16) this.step = 0;
      this.ev.push({ t, step: this.step, pi, pos: this.pos }); this.mix.step(s, pi, this.step, t, (ti, at, h) => this.ev.push({ t: at, hit: ti, v: h.v, len: h.len, d: h.d })); this.stats.plans++; this.t += STEP(s); this.go();
    }
    if (this.ev.length > 600) this.ev.splice(0, 300);
  },
  go() {   // one step further: the same pattern again, the next one of the song, or the one you picked
    const s = this.song; this.step++; const end = this.step >= s.pt[min(this.pat, s.pt.length - 1)].bars * 16; if (this.next !== null && (end || this.step % 16 === 0)) { this.pat = this.next; this.next = null; this.step = 0; return; }
    if (!end) return; this.step = 0; if (this.mode === 'song') { this.pos = (this.pos + 1) % s.ord.length; this.pat = s.ord[this.pos]; }
  },
  /** Which moment you hear right now (sound needs a little time to the ear). */
  now() { return this.ctx ? this.ctx.currentTime - min(.25, this.ctx.outputLatency || this.ctx.baseLatency || 0) : 0; },
};

/** The whole song as sound, faster than listening: for files and tests. */
BB.offline = async (s, order = s.ord, tail = 2.5, tell, progress) => {
  await bank.prepare(s, [...new Set(order)]); const len = STEP(s), steps = order.reduce((a, i) => a + s.pt[i].bars * 16, 0), ctx = new OfflineAudioContext(2, Math.ceil((steps * len + tail) * BB.SR), BB.SR), m = new Mixer(ctx, s); m.wobble(0);
  const plan = []; for (const pi of order) for (let i = 0; i < s.pt[pi].bars * 16; i++) plan.push([pi, i]); const PART = 48, part = k => { for (let i = k * PART; i < Math.min(plan.length, (k + 1) * PART); i++) m.step(s, plan[i][0], plan[i][1], i * len, tell); };
  part(0); const parts = Math.ceil(plan.length / PART); if (Object.prototype.hasOwnProperty.call(OfflineAudioContext.prototype, 'suspend')) for (let k = 1; k < parts; k++) ctx.suspend(k * PART * len - .06).then(() => { part(k); if (progress) progress(k / parts); ctx.resume(); }, () => part(k)); else for (let k = 1; k < parts; k++) part(k);   // (bit by bit: thousands of waiting notes at once would make it very slow)
  return ctx.startRendering();
};
}
