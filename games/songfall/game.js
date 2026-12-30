'use strict';
// The heart of the page: sound, time, fingers and keys, and the falling blocks. (menu.js has the cards and lists, run.js the second way to play)
{
const { min, max, abs, round, floor, sin, cos, PI } = Math, $ = id => document.getElementById(id), clamp = SF.clamp, cv = $('c'), c = cv.getContext('2d'), now = () => performance.now() / 1000;
const DEF = { level: 0, mode: 'fall', song: 'sunny', skin: 'keys', hit: 1, hitVol: .6, fast: 5, delay: 0, health: true, bar: true, keys: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], keys2: ['KeyF', 'KeyJ'], got: {}, seen: {}, taught: false };
const saved = GS.store.get('songfall', {}), S = SF.S = { ...DEF, ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) };
for (const k in DEF) if (typeof S[k] !== typeof DEF[k] || Array.isArray(S[k]) !== Array.isArray(DEF[k]) || (Array.isArray(DEF[k]) && S[k].length !== DEF[k].length)) S[k] = DEF[k]; S.level = clamp(floor(S.level) || 0, 0, 3); S.fast = clamp(+S.fast || 5, 1, 10); S.delay = clamp(+S.delay || 0, -300, 600); if (!SF.SKINS.some(s => s.id === S.skin)) S.skin = 'keys';
SF.save = () => GS.store.set('songfall', S);
const G = SF.G = { state: 'menu', song: null, info: null, map: null, play: null, buf: null, speed: 1, part: null, pos: 0, bump: 0, words: null, ticks: [], down: [0, 0, 0, 0], pads: [0, 0, 0, 0], fx: [] };

// ---- The helper next to the page ----
let worker = null, jobs = new Map(), jobN = 0;
SF.ask = (job, data = {}, say = null, move = []) => new Promise((ok, no) => {
  if (!worker) { worker = new Worker('worker.js'); worker.onmessage = e => { const j = jobs.get(e.data.id); if (!j) return; if (e.data.at !== undefined) { if (j.say) j.say(e.data.at); return; } jobs.delete(e.data.id); e.data.error ? j.no(Error(e.data.error)) : j.ok(e.data.done); }; worker.onerror = () => { for (const j of jobs.values()) j.no(Error('worker')); jobs.clear(); worker = null; }; }
  const id = ++jobN; jobs.set(id, { ok, no, say }); worker.postMessage({ id, job, ...data }, move);
});

// ---- Sound ----
const au = SF.au = { ctx: null }; let src = null, hitBufs = null; const clock = new SF.Clock();
SF.wake = () => {   // (browsers only allow sound after a tap or a key)
  if (!au.ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} au.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); au.out = au.ctx.createGain(); au.out.connect(au.ctx.destination); au.music = au.ctx.createGain(); au.music.connect(au.out); au.hits = au.ctx.createGain(); au.hits.connect(au.out); }
  if (au.ctx.state !== 'running') au.ctx.resume(); return au.ctx;
};
SF.HITS = [['None', null], ['Tick', 'wood'], ['Clap', 'clap'], ['Snap', 'snap'], ['Bubble', 'bubble'], ['Drum', 'conga']];
SF.toBuf = m => { const b = new AudioBuffer({ numberOfChannels: m.ch.length, length: m.ch[0].length, sampleRate: m.sr }); m.ch.forEach((x, i) => b.copyToChannel(x, i)); return b; };
SF.getHits = async () => { if (hitBufs) return; hitBufs = []; try { (await SF.ask('hits', { list: SF.HITS.slice(1).map(h => h[1]) })).forEach((x, i) => { hitBufs[i + 1] = SF.toBuf({ ch: [x], sr: 44100 }); }); } catch (e) { hitBufs = null; } };
const hitSound = (v = 1) => { if (!S.hit || !hitBufs || !hitBufs[S.hit] || GS.muted) return; const s = au.ctx.createBufferSource(), g = au.ctx.createGain(); s.buffer = hitBufs[S.hit]; g.gain.value = S.hitVol * v; s.connect(g); g.connect(au.hits); s.start(); }; SF.hitSound = hitSound;
const still = SF.still = () => { if (src) { try { src.stop(); } catch (e) {} src.disconnect(); src = null; } };
/** Plays the song from a second on. lead: so many seconds of only blocks before the sound starts */
const roll = SF.roll = (from, lead = 0, gain = 1) => {
  still(); if (heard === 0) heard = lag(); const ctx = SF.wake(), when = ctx.currentTime + .06 + lead; au.music.gain.cancelScheduledValues(0); au.music.gain.setValueAtTime(gain, ctx.currentTime);
  if (G.buf) { src = ctx.createBufferSource(); src.buffer = G.buf; src.connect(au.music); src.start(when, max(0, from)); if (from < 0) { still(); src = ctx.createBufferSource(); src.buffer = G.buf; src.connect(au.music); src.start(when - from, 0); } } G.t0 = when - from; clock.off = null; clock.s = [];
};
const lag = () => { const l = au.ctx && au.ctx.outputLatency; return l > 0 && l < .6 ? l : (au.ctx && au.ctx.baseLatency) || 0; };
let heard = 0; const posAt = t => clock.at(t) - G.t0 - heard - S.delay / 1000;   // the second of the song that you hear at this moment
const stamp = e => { const t = e.timeStamp / 1000, n = now(); return t > 0 && n - t >= 0 && n - t < .25 ? t : n; };   // (when the finger really came down, not when we heard of it)

// ---- Screen ----
let W = 0, H = 0, dpr = 1, g = {}, dark = false, finger = matchMedia('(pointer: coarse)').matches;
const measure = SF.measure = () => {
  const r = cv.getBoundingClientRect(); W = max(200, round(r.width)); H = max(200, round(r.height)); dpr = min(2, window.devicePixelRatio || 1); const w = round(W * dpr), h = round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const slim = W < 640, lw = slim ? (W - 10) / 4 : min(112, H * .215), side = !slim && H < 460; g = { slim, lw, x0: (W - lw * 4) / 2, hit: H - (slim ? max(104, H * .19) : side ? 84 : max(84, H * .17)), bh: clamp(round(lw * .33), 22, 34), top: 54 };
  dark = SF.dark = parseInt((getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().match(/^#(..)/) || [0, 'ff'])[1], 16) < 110;
};
new ResizeObserver(measure).observe(cv); new MutationObserver(measure).observe(document.documentElement, { attributes: true });
const skin = () => SF.SKINS.find(s => s.id === S.skin), ahead = () => G.ahead = [2, 1.65, 1.35, 1.15][S.level] * (1.62 - S.fast * .124);
const text = (s, x, y, size, col, al = 'center', w = 700) => { c.font = `${w} ${size}px Rubik, sans-serif`; c.textAlign = al; c.fillStyle = col; c.fillText(s, x, y); };
const keyName = code => (code || '').replace(/^Key|^Digit/, '').replace('Arrow', '').replace('Semicolon', ';').replace('Comma', ',').replace('Period', '.').replace('Space', 'Space'); SF.keyName = keyName;
const viewAt = p => { const I = G.info, o = []; if (!I) return null; const k = floor(clamp(p * (G.speed || 1), 0, I.dur) * 20) * 8; for (let i = 0; i < 8; i++) o.push((I.view[k + i] || 0) / 255); return o; };
let beatI = 0; const beatNow = p => { const B = G.beats; if (!B || !B.length) return 0; if (B[beatI] > p) beatI = 0; while (beatI + 1 < B.length && B[beatI + 1] <= p) beatI++; const u = (p - B[beatI]) / ((B[beatI + 1] || B[beatI] + .5) - B[beatI]); return u < 0 ? 0 : max(0, 1 - u * 2.2); };

function drawFall(p, t) {
  const calm = GS.calm(), P = G.play, sk = skin(), { lw, x0, hit, bh } = g, A = ahead(), run = hit + bh, beat = beatNow(p), y = s => hit - (s - p) / A * run, panel = dark ? '#151b33' : '#f8f9ff', ink = dark ? '#ffffff' : '#1d2542', bw = floor(lw - 8);
  SF.land(c, W, H, G.song.art, { t, v: viewAt(p), calm, dpr });
  if (!g.slim) { SF.boop(c, x0 / 2, H * .9, min(118, x0 * .42), { t, beat, mood: P ? P.hp > 60 ? (P.combo > 9 ? 2 : 1) : P.hp > 30 ? .4 : 0 : 1, col: SF.boopCol && SF.boopCol(), look: .6 }); }
  c.globalAlpha = .88; c.fillStyle = panel; c.fillRect(x0 - 5, 0, lw * 4 + 10, H); c.globalAlpha = 1;
  // beat lines, lanes, and the light of a pressed key
  if (G.beats) { let i = beatI; while (i > 0 && y(G.beats[i]) < H) i--; for (; i < G.beats.length; i++) { const Y = y(G.beats[i]); if (Y < 0) break; if (Y > H) continue; const one = ((i - G.info.down) % G.info.meter + G.info.meter) % G.info.meter === 0; c.globalAlpha = one ? .2 : .07; c.fillStyle = ink; c.fillRect(x0, Y, lw * 4, one ? 3 : 2); } }
  c.globalAlpha = .1; c.fillStyle = ink; for (let l = 0; l <= 4; l++) c.fillRect(x0 + l * lw - 1, 0, 2, H); c.globalAlpha = 1;
  for (let l = 0; l < 4; l++) if (G.pads[l] > .02) { c.fillStyle = sk.col[l]; for (let k = 0; k < 3; k++) { c.globalAlpha = G.pads[l] * (.14 - k * .04); c.fillRect(x0 + l * lw + 2, hit - (k + 1) * H * .08, lw - 4, H * .08); } } c.globalAlpha = 1;
  // the row of blocks you hit in a row
  if (P && P.combo > 4) { const big = 1 + G.bump * (calm ? 0 : .16); c.globalAlpha = .16 + .1 * G.bump; text(P.combo, W / 2, H * .36, round(min(110, lw * 1.05) * big), ink, 'center', 800); c.globalAlpha = .4; text('in a row', W / 2, H * .36 + 26, 15, ink, 'center', 600); c.globalAlpha = 1; }
  // pads: keys you press
  const ph = bh + 14; for (let l = 0; l < 4; l++) { const X = x0 + l * lw + 4, d = G.down[l] ? 4 : 0, Y = hit - ph / 2; SF.box(c, X, Y + 5, bw, ph, 11, dark ? '#0b0f20' : '#c3cae2'); SF.box(c, X, Y + d, bw, ph, 11, dark ? '#2b3560' : '#e3e8f8'); c.globalAlpha = .3 + .7 * G.pads[l]; c.strokeStyle = sk.col[l]; c.lineWidth = 3; c.beginPath(); c.roundRect(X + 1.5, Y + d + 1.5, bw - 3, ph - 3, 10); c.stroke(); c.globalAlpha = 1; if (!finger) text(keyName(S.keys[l]), X + bw / 2, Y + d + ph / 2 + 6, 17, dark ? '#c6cef0' : '#4a5580'); }
  // blocks: first the long bodies, then the heads
  if (P) {
    for (let i = P.first; i < P.notes.length; i++) {
      const n = P.notes[i], Y = y(n.t); if (Y < -bh * 2) break; if (!n.d || n.st === 2 && n.kept) continue;
      const lost = n.st === 2 || n.j === 3, on = n.st === 1 && n.ids.size > 0, X = x0 + n.l * lw + lw / 2, Y0 = n.st === 1 ? hit : Y, Y1 = min(Y0, y(n.end)), w = bw * .3, col = sk.col[n.l]; c.globalAlpha = lost ? .22 : on ? .95 : .62; c.fillStyle = on ? SF.shade(col, .25) : col;
      if (n.to === undefined) { c.beginPath(); c.roundRect(X - w, Y1, w * 2, max(2, Y0 - Y1), 8); c.fill(); if (on && !calm) { c.globalAlpha = .35; c.fillStyle = '#fff'; for (let q = hit - ((t * 180) % 34); q > Y1 + 8; q -= 34) c.fillRect(X - w + 5, q, w * 2 - 10, 5); } }
      else { const X2 = x0 + n.to * lw + lw / 2, Yn = y(n.t), at = v => X + (X2 - X) * clamp((v - n.t) / n.d, 0, 1), xa = at(n.st === 1 ? max(p, n.t) : n.t); c.beginPath(); c.moveTo(xa - w, Y0); c.lineTo(xa + w, Y0); c.lineTo(X2 + w, Y1); c.lineTo(X2 - w, Y1); c.fill(); c.globalAlpha = lost ? .2 : 1; const sg = X2 > X ? 1 : -1; c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; for (let k = .25; k < .95; k += .25) { const v = n.t + n.d * k, a = at(v), b = y(v); if (b > hit) continue; c.beginPath(); c.moveTo(a - sg * 5, b + 7); c.lineTo(a + sg * 5, b); c.lineTo(a - sg * 5, b - 7); c.stroke(); } SF.box(c, X2 - bw * .4, Y1 - 5, bw * .8, 10, 5, SF.shade(col, .2)); }
      c.globalAlpha = 1; if (on) SF.box(c, (n.to === undefined ? X : X + (X2of(n) - X) * clamp((p - n.t) / n.d, 0, 1)) - bw / 2, hit - bh / 2, bw, bh, 9, SF.shade(col, .35));
    }
    let same = null; for (let i = P.first; i < P.notes.length; i++) {
      const n = P.notes[i], Y = y(n.t); if (Y < -bh * 2) break; if (n.st || n.j >= 0 && n.j < 3) continue; if (Y > H + bh) continue;
      const im = SF.block(sk, n.l, bw, bh, n.s ? n.s < 0 ? 'l' : 'r' : n.d ? 'h' : '', dpr), X = x0 + n.l * lw + 4; if (same && abs(same.t - n.t) < .002) { c.fillStyle = ink; c.globalAlpha = .55; c.fillRect(min(X, same.X) + bw / 2, Y - 2, abs(X - same.X), 4); c.globalAlpha = 1; c.drawImage(same.im, same.X, same.Y - bh / 2, bw, bh + im.e); } same = { t: n.t, X, Y, im };
      c.globalAlpha = Y > hit + bh ? .35 : n.wait ? .6 : 1; c.drawImage(im, X, Y - bh / 2, bw, bh + im.e); c.globalAlpha = 1;
    }
  }
}
const X2of = n => g.x0 + n.to * g.lw + g.lw / 2;
/** Points, health, the last words and the little early/late bar: the same for both ways to play */
function drawTop(p, dt) {
  const P = G.play, calm = GS.calm(), wide = g.slim ? W : g.lw * 4 + 10, x0 = (W - wide) / 2, ink = dark ? '#ffffff' : '#1d2542', panel = dark ? '#1b2342' : '#ffffff', Y = g.hit + g.bh / 2 + 34;
  SF.drawBits(c, dt); for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.a += dt; const k = f.a / .32; if (k > 1) { G.fx.splice(i, 1); continue; } c.globalAlpha = (1 - k) * .9; c.strokeStyle = f.col; c.lineWidth = 5 * (1 - k) + 1; const s = calm ? 0 : k * 16; c.beginPath(); c.roundRect(f.x - f.w / 2 - s, f.y - f.h / 2 - s, f.w + 2 * s, f.h + 2 * s, 12 + s / 2); c.stroke(); } c.globalAlpha = 1;
  if (G.words) { const w = G.words; w.a += dt; if (w.a < .7) { const k = calm ? 1 : w.a < .09 ? 1.25 - w.a * 2.8 : 1; c.globalAlpha = w.a > .45 ? (0.7 - w.a) * 4 : 1; const y = g.mode === 'run' ? max(H * .24, g.top + 66) : H * .36 + 66; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = panel; c.font = `800 ${round((g.slim ? 27 : 30) * k)}px Rubik, sans-serif`; c.textAlign = 'center'; c.strokeText(w.s, W / 2, y); text(w.s, W / 2, y, round((g.slim ? 27 : 30) * k), w.col, 'center', 800); if (w.e) text(w.e, W / 2, y + 21, 15, ink, 'center', 600); c.globalAlpha = 1; } }
  if (!P) return; c.fillStyle = panel; c.fillRect(x0, 0, wide, g.top); c.fillStyle = dark ? '#0d1226' : '#d3d9ee'; c.fillRect(x0, g.top, wide, 4);
  const end = G.part ? G.part[1] : P.last + .5, from = G.part ? G.part[0] : 0; c.fillStyle = '#ffc02e'; c.fillRect(x0, g.top, wide * clamp((p - from) / (end - from), 0, 1), 4);
  const score = P.score.toLocaleString('en-US'); text(score, x0 + 12, 24, 19, ink, 'left', 700); text(`${(P.now * 100).toFixed(1)}%`, x0 + 12, 43, 13, dark ? '#aab4dd' : '#56618c', 'left', 600);
  const bx = x0 + 104, bw = wide - 104 - (g.slim ? 66 : 26), n = 10, u = bw / n, hp = S.health && !G.part ? P.hp : -1; if (hp >= 0) { for (let i = 0; i < n; i++) { const f = clamp(hp / 10 - i, 0, 1); SF.box(c, bx + i * u, 24, u - 3, 14, 4, dark ? '#0f1530' : '#dfe4f4'); if (f > 0) SF.box(c, bx + i * u, 24, max(5, (u - 3) * f), 14, 4, hp > 60 ? '#35c26b' : hp > 30 ? '#ffa62b' : '#ff4f5e'); } SF.boop(c, bx + clamp(hp / 100 * bw, 9, bw - 9), 40, 25, { t: p, beat: beatNow(p), mood: hp > 60 ? 1 : hp > 30 ? .4 : 0, col: SF.boopCol && SF.boopCol() }); } else text(G.part ? 'Practice' : G.song.name, bx + bw / 2, 34, 15, ink, 'center', 600);
  if (S.bar && g.mode !== 'run') { const w = min(200, g.lw * 2.3), L = P.L.win; c.globalAlpha = .9; SF.box(c, W / 2 - w / 2, Y, w, 6, 3, dark ? '#333d69' : '#ccd4ec'); SF.box(c, W / 2 - w / 2 * L[0] / L[2], Y, w * L[0] / L[2], 6, 3, dark ? '#4f5d99' : '#a9b6de'); c.fillStyle = ink; c.fillRect(W / 2 - 1, Y - 4, 2, 14); for (const k of G.ticks) { k.a += dt; c.globalAlpha = max(0, 1 - k.a / 2.6); c.fillStyle = COL[k.j]; c.fillRect(W / 2 + clamp(k.e / L[2], -1, 1) * w / 2 - 1.5, Y - 5, 3, 16); } c.globalAlpha = 1; while (G.ticks.length && G.ticks[0].a > 2.6) G.ticks.shift(); if (!g.slim || H > 620) { c.globalAlpha = .65; text('early', W / 2 - w / 2 - 6, Y + 8, 12, ink, 'right', 500); text('late', W / 2 + w / 2 + 6, Y + 8, 12, ink, 'left', 500); c.globalAlpha = 1; } }
}
const COL = SF.COL = ['#ffb400', '#35c26b', '#3a9bff', '#ff5c6c']; SF.tools = { text, c, get g() { return g; }, get W() { return W; }, get H() { return H; }, viewAt, beatNow, skin, ahead, get dpr() { return dpr; } };
const tipBox = $('tip'); let tipT = 0; const tip = SF.tip = (s, ms = 2600) => { tipBox.textContent = s; tipBox.classList.add('show'); tipBox.classList.toggle('low', G.mode === 'run'); clearTimeout(tipT); tipT = setTimeout(() => tipBox.classList.remove('show'), ms); };
const word = (j, e) => { G.words = { s: SF.WORDS[j], a: 0, col: COL[j], e: j && j < 3 && e !== null ? e < 0 ? 'early' : 'late' : '' }; };

// what happened since the last picture: show it, let it be heard
function news() {
  const P = G.play, calm = GS.calm(); for (const o of P.out.splice(0)) {
    const n = o.n, l = o.k === 'kept' && n.to !== undefined ? n.to : n.l, x = g.x0 + l * g.lw + g.lw / 2, col = skin().col[l]; if (SF.runNews && g.mode === 'run') SF.runNews(o);
    if (o.k === 'hit') { word(o.j, o.e); G.ticks.push({ e: o.e, j: o.j, a: 0 }); G.bump = 1; if (g.mode !== 'run') { G.fx.push({ x, y: g.hit, w: g.lw - 8, h: g.bh, a: 0, col: COL[o.j] }); SF.burst(x, g.hit - 6, col, calm ? 3 : o.j === 0 ? 12 : 7); } if (n.s && n.tapped) hint('swipe', 'Swipe over the green blocks!'); if (P.combo && P.combo % 50 === 0) { G.words = { s: P.combo + ' in a row!', a: -.3, col: '#ffb400', e: '' }; if (!calm) for (let i = 0; i < 4; i++) SF.burst(g.x0 + (i + .5) * g.lw, g.hit, COL[i], 9, 1.3); } }
    else if (o.k === 'miss') { word(3, null); GS.buzz(18); } else if (o.k === 'drop') { G.words = { s: n.to !== undefined ? 'Slide to the end' : 'Too short', a: 0, col: COL[3], e: '' }; if (n.to !== undefined) hint('slide', finger ? 'Keep your finger down and slide over' : 'Press the first key, then the next one'); else hint('hold', 'Hold long blocks until they end'); }
    else if (o.k === 'kept') { G.fx.push({ x, y: g.hit, w: g.lw - 8, h: g.bh, a: 0, col: COL[0] }); if (g.mode !== 'run') SF.burst(x, g.hit - 6, col, calm ? 2 : 6, .8); hitSound(.55); }
  }
}
const hint = (id, s) => { if ((S.seen[id] || 0) < 2) { S.seen[id] = (S.seen[id] || 0) + 1; tip(s); SF.save(); } };
/** Tell about a new kind of block just before the first one lands */
function early(p) { const P = G.play; for (let i = P.first; i < P.notes.length && P.notes[i].t < p + G.ahead * .75; i++) { const n = P.notes[i], k = n.to !== undefined ? 'slide1' : n.d ? 'hold1' : n.s ? 'swipe1' : ''; if (k && !S.seen[k] && !n.st) { S.seen[k] = 1; tip(g.mode === 'run' ? 'Hold it as long as the bar' : { slide1: finger ? 'Press, then slide over to the end' : 'Press the first key, then the key where it ends', hold1: 'Long block: press and hold until it ends', swipe1: finger ? 'Green arrow: swipe that way' : 'Green arrow: just press the key' }[k], 3200); } } }

// ---- The loop ----
let lastT = 0, looping = false; const frame = ms => {
  looping = false; const t = ms / 1000, dt = clamp(t - lastT, 0, .05); lastT = t; const n = now(), st = G.state; g.mode = G.mode || 'fall';
  if (au.ctx) { au.out.gain.value = GS.muted ? 0 : 1; if (au.ctx.state === 'running') { clock.feed(n, au.ctx.currentTime); heard += (lag() - heard) * (st === 'play' ? .03 : .2); } }
  for (let l = 0; l < 4; l++) G.pads[l] = G.down[l] ? 1 : max(0, G.pads[l] - dt * 6); G.bump = max(0, G.bump - dt * 5);
  if (st === 'play') {
    const p = G.pos = posAt(n), P = G.play; P.tick(p); if (SF.auto) SF.auto(p); news(); early(p);
    if (P.failed && S.health && !G.part) return SF.fail(); if (G.part ? p > G.part[1] : (P.done && p > P.last + .7) || p > G.info.dur / G.speed + .3) return SF.finish();
  } else if (st === 'demo') { G.pos += dt; demo(G.pos); } else if (st === 'teach') teach(dt); else if (st === 'dying') G.pos += dt * max(0, 1 - (n - G.dead) / .9);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); if (G.song && st !== 'edit') { (g.mode === 'run' && SF.drawRun ? SF.drawRun : drawFall)(G.pos, t, dt); drawTop(G.pos, dt); if (st === 'teach') drawTeach(t); } if (SF.extra) SF.extra(t, dt); go();
};
const go = SF.go = () => { if (!looping && !document.hidden && G.state !== 'edit') { looping = true; requestAnimationFrame(frame); } }; document.addEventListener('visibilitychange', () => { lastT = performance.now() / 1000; go(); });

// ---- Behind the start card: the game plays by itself, without sound ----
let bot = null, botI = 0; const demo = p => { const P = G.play; if (!bot) return; while (botI < bot.length && bot[botI].t <= p) { const a = bot[botI++]; if (a.k === 'press') G.down[a.l] = 1; if (a.k === 'release') G.down = [0, 0, 0, 0]; SF.act(P, a); } P.tick(p); news(); if (G.words) G.words = null; if (P.done) SF.showDemo(); };
SF.showDemo = () => { if (!G.song) return; G.play = new SF.Play(G.map, S.level, { health: false }); bot = SF.robot(G.map, { sd: .012 }); botI = 0; G.pos = 0; while (botI < bot.length && G.map.notes[0] && bot[botI].t < G.map.notes[0].t - 1) botI++; G.pos = max(0, (G.map.notes[0] || { t: 2 }).t - 1.4); G.state = 'demo'; go(); };

// ---- The first three blocks: they wait until you tap them ----
let L = null; const LES = [1, 2, 0, 3]; const teach = dt => { L.p = min(1, L.p + dt / 1.25); };
SF.lesson = then => { L = { i: 0, p: 0, then, wrong: 0 }; G.play = null; G.state = 'teach'; G.words = null; go(); GS.say('Lesson. A block falls and waits on the line. ' + (finger ? 'Tap its lane.' : `Press the key ${keyName(S.keys[LES[0]])}.`)); };
function drawTeach(t) {
  const { lw, x0, hit, bh } = g, l = LES[L.i], bw = floor(lw - 8), X = x0 + l * lw + 4, y = -bh + (hit + bh) * L.p, im = SF.block(skin(), l, bw, bh, '', dpr), ink = dark ? '#fff' : '#1d2542', up = GS.calm() ? 0 : abs(sin(t * 4)) * 10; c.drawImage(im, X, y - bh / 2, bw, bh + im.e);
  text(L.i ? L.i === LES.length - 1 ? 'Last one!' : 'Nice! Again.' : 'Blocks fall with the music.', W / 2, H * .26, g.slim ? 23 : 26, ink, 'center', 700); if (L.p > .55) { const s = finger ? 'Tap here!' : `Press ${keyName(S.keys[l])}`, cx = clamp(X + bw / 2, x0 + 62, x0 + lw * 4 - 62), yy = hit - bh - 46 - up; SF.box(c, cx - 58, yy - 24, 116, 36, 11, '#ffc02e'); c.fillStyle = '#ffc02e'; c.beginPath(); c.moveTo(X + bw / 2 - 11, yy + 11); c.lineTo(X + bw / 2 + 11, yy + 11); c.lineTo(X + bw / 2, yy + 25); c.fill(); text(s, cx, yy + 1, 18, '#2a1d00', 'center', 700); }
}
const lessonTap = l => { if (l !== LES[L.i]) { return; } if (L.p < .72) return; G.fx.push({ x: g.x0 + l * g.lw + g.lw / 2, y: g.hit, w: g.lw - 8, h: g.bh, a: 0, col: COL[0] }); SF.burst(g.x0 + l * g.lw + g.lw / 2, g.hit, skin().col[l], 12); GS.tone([523, 659, 784, 1047][L.i], .35, 'triangle', .13); G.words = { s: 'Perfect', a: 0, col: COL[0], e: '' }; L.p = 0; if (++L.i >= LES.length) { S.taught = true; SF.save(); const f = L.then; G.state = 'wait'; setTimeout(f, 450); } };

// ---- Fingers and keys ----
const fingers = new Map(), laneAt = x => G.mode === 'run' ? (x < W / 2 ? 0 : 1) : clamp(floor((x - g.x0) / g.lw), 0, 3);
const press = (l, t, id, f) => { G.down[l]++; if (G.state === 'teach') return lessonTap(l); if (G.state !== 'play') return; const n = G.play.press(l, posAt(t), id, f); if (SF.runPress && g.mode === 'run') SF.runPress(l, n); if (n) hitSound(); news(); };
const release = (l, t, id) => { G.down[l] = max(0, G.down[l] - 1); if (G.state === 'play') { G.play.release(id, posAt(t)); news(); } };
cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (e.pointerType !== 'mouse' && !finger) { finger = true; } else if (e.pointerType === 'mouse') finger = false; try { cv.setPointerCapture(e.pointerId); } catch (err) {} const r = cv.getBoundingClientRect(), x = e.clientX - r.left, l = laneAt(x); fingers.set(e.pointerId, { l, x, y: e.clientY, t: now() }); if (SF.tapCheck && SF.tapCheck(stamp(e))) return; press(l, stamp(e), e.pointerId, g.mode !== 'run'); });
cv.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const x = e.clientX - cv.getBoundingClientRect().left, l = laneAt(x); if (G.state === 'play') { if (l !== f.l) G.play.move(e.pointerId, l); if (abs(x - f.x) > 20) { const n = G.play.swipe(e.pointerId, x > f.x ? 1 : -1, posAt(stamp(e))); if (n) { hitSound(); news(); } f.x = x; } } if (l !== f.l) { G.down[f.l] = max(0, G.down[f.l] - 1); G.down[l]++; f.l = l; } });
const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); release(f.l, stamp(e), e.pointerId); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
const ARROWS = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'], held = new Set(), RUN1 = ['ArrowUp', 'KeyW', 'Space'], RUN2 = ['ArrowDown', 'ArrowRight', 'KeyS', 'Enter'];
const laneOf = code => { if (G.mode === 'run') { const i = S.keys2.indexOf(code); return i >= 0 ? i : RUN1.includes(code) ? 0 : RUN2.includes(code) ? 1 : -1; } const i = S.keys.indexOf(code); return i >= 0 ? i : ARROWS.indexOf(code); };
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || G.state === 'edit') return; const st = G.state, busy = st === 'play' || st === 'teach' || st === 'check'; if (!busy) return;
  const l = laneOf(e.code); if (l >= 0) { e.preventDefault(); if (finger) finger = false; if (SF.tapCheck && SF.tapCheck(stamp(e))) return; held.add(e.code); press(l, stamp(e), e.code, false); return; } if (st === 'check' && e.code !== 'Escape' && SF.tapCheck) { e.preventDefault(); SF.tapCheck(stamp(e)); return; } if (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); SF.pause(); }
});
addEventListener('keyup', e => { if (!held.delete(e.code)) return; const l = laneOf(e.code); if (l >= 0) release(l, stamp(e), e.code); }); addEventListener('keydown', e => { if (e.repeat && held.has(e.code)) e.preventDefault(); });
SF.letGo = () => { held.clear(); fingers.clear(); G.down = [0, 0, 0, 0]; };
SF.posAt = posAt; SF.clock = clock; SF.isTouch = () => finger; SF.drawFall = drawFall; SF.lag = lag; measure();
}
