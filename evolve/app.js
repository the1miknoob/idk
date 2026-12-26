'use strict';
/* The first mode: a group of creatures tries, the best have children, again and again. */
const $ = s => document.querySelector(s);
const el = (tag, props, ...kids) => { const n = document.createElement(tag); for (const k in props || {}) { if (k === 'class') n.className = props[k]; else if (k in n && k !== 'list') n[k] = props[k]; else n.setAttribute(k, props[k]); } n.append(...kids.filter(k => k !== null && k !== undefined)); return n; };
const GOALS = {                                                // ✏️ EDIT: names and texts of the goals
  walk: { ic: '🏃', name: 'Walk far', line: 'The farthest after 10 seconds wins.', cant: 'Nobody knows how to walk yet.', unit: ' m', dig: 1 },
  jump: { ic: '⬆', name: 'Jump high', line: 'The whole body has to be in the air.', cant: 'Nobody knows how to jump yet.', unit: ' m', dig: 2 },
  climb: { ic: '⛰', name: 'Climb', line: 'The hill gets steeper and steeper.', cant: 'Nobody knows how to climb yet.', unit: ' m up', dig: 1 },
  swim: { ic: '🌊', name: 'Swim', line: 'Water pushes back. That moves them.', cant: 'Nobody knows how to swim yet.', unit: ' m', dig: 1 },
  throw: { ic: '🎯', name: 'Throw far', line: 'Hold the ball, swing, let go.', cant: 'Nobody knows how to throw yet.', unit: ' m', dig: 1 }
};
const GROUNDS = { flat: 'Flat', bumps: 'Bumpy', hills: 'Hills', stairs: 'Stairs', ice: 'Ice', gaps: 'Gaps', mix: 'A bit of all' };
const okGround = g => typeof g === 'string' && (!!GROUNDS[g] || /^own:[0-9a-z]{40}$/.test(g)), groundName = g => GROUNDS[g] || 'My own ground';
const NAMES = { pup: 'Pup', strider: 'Strider', hopper: 'Hopper', crawler: 'Crawler', crab: 'Crab', star: 'Star', eel: 'Eel', slinger: 'Slinger', own: 'My own' };
const PLAN = [1, 2, 4, 8, 14, 22, 32, 45, 60, 80, 100];     // ✏️ EDIT: which generations you see at normal speed
const REST = 100;                                              // after so many generations they rest (saves your battery)

const App = {
  set: { body: 'pup', own: null, goal: 'walk', ground: 'flat', grav: 1, load: false, size: 3, shape: true, fall: true, pace: 'normal' }, run: null, show: null, paused: false, mode: 'walk', seen: 0, until: REST, best: 0, peak: 0, bestAt: 0, live: new Set(), told: new Set(), task: null, frames: [],
  bodyOf(s) { return s.body === 'own' && s.own ? s.own : Evo.BODIES[s.body] || Evo.BODIES.pup; },
  fmt(v, goal) { const g = GOALS[goal || App.run.opt.goal]; return v.toFixed(g.dig) + g.unit; },
  on(f) { App.live.add(f); }, tell(what) { for (const f of App.live) f(what); }
};

/* ---- Helpers in the background (Workers). If a browser has none, it's done here in small bites. ---- */
const Pool = (() => {
  const N = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)), BITE = 6; let ws = null, broken = false, id = 0, job = null;
  function wake() { if (ws || broken) return; ws = []; try { for (let i = 0; i < N; i++) { const w = new Worker('worker.js'); w.onmessage = got; w.onerror = () => { broken = true; stop(); if (job) here(job); }; ws.push(w); } } catch (e) { broken = true; ws = null; } }
  function stop() { if (ws) for (const w of ws) w.terminate(); ws = null; }
  function give(w) { if (!job || job.next >= Evo.POP) return; const from = job.next; job.next += BITE; w.postMessage({ id: job.id, from, opt: job.opt, list: job.pop.slice(from, from + BITE) }); }
  function put(j, from, r) { for (let i = 0; i < r.fit.length; i++) { j.fit[from + i] = r.fit[i]; j.score[from + i] = r.score[i]; j.fell += r.fell[i]; j.left--; } if (!j.left) { job = null; j.done(j); } }
  function got(e) { const d = e.data; if (job && d.id === job.id) put(job, d.from, d); give(e.target); }
  function here(j) { const env = Evo.envOf(j.opt); let k = 0; j.left = Evo.POP; j.fell = 0; (function bite() { if (job !== j) return; const w = Phys.trial(j.opt.body, j.pop[k], env); put(j, k, { fit: [w.fit], score: [w.score], fell: [w.fell ? 1 : 0] }); if (++k < Evo.POP) setTimeout(bite, 0); })(); }
  return {
    test(run) { return new Promise(done => { job = { id: ++id, opt: run.opt, pop: run.pop, fit: [], score: [], fell: 0, left: Evo.POP, next: 0, done }; wake(); if (broken) here(job); else ws.forEach(give); }); },
    stop() { stop(); job = null; }, get busy() { return !!job; }
  };
})();

/* ---- Start, go on, save ---- */
App.start = (more = {}) => {
  const s = App.set, body = App.bodyOf(s); Pool.stop();
  App.run = Evo.newRun(Object.assign({ seed: Math.floor(Math.random() * 90000) + 10000, body, name: s.body, goal: s.goal, ground: s.ground, grav: s.grav, load: s.load, size: s.size, shape: s.shape, fall: s.fall && canStand(body) }, more));
  App.show = null; App.seen = 0; App.best = 0; App.peak = 0; App.told = new Set(); App.bestAt = 0; App.until = REST; App.paused = false; busy = false; App.tell('start'); ui(); pump(); save();
};
/* "don't touch the ground with your body" only makes sense for creatures with legs below the body */
function canStand(body) { let low = 9; for (const p of body.slice(1)) low = Math.min(low, p.y2 - p.w / 2); return low < Math.min(body[0].y1, body[0].y2) - body[0].w / 2 - 0.12; }
const next = () => { const s = App.set.pace, n = App.run.hist.length; if (App.until <= n) return 0; if (s === 'fast') return App.until; if (s === 'slow') return App.seen + 1; const p = PLAN.find(g => g > App.seen); return Math.min(App.until, p || App.seen + 20); };
let busy = false;
async function pump() {
  const run = App.run; if (busy || App.paused || document.hidden || App.mode !== 'walk' || !run || (App.show && App.show.race) || run.hist.length >= next()) return; busy = true;
  const j = await Pool.test(run); if (run !== App.run) return; busy = false;
  const d = Evo.breed(run, j.fit, j.score); d.fell = j.fell; if (d.best > App.best * 1.02 + 0.01) { App.best = d.best; App.bestAt = d.gen; } else App.best = Math.max(App.best, d.best);
  if (run.hist.length >= App.until && App.set.pace === 'fast') { App.set.pace = 'normal'; ui(); }
  App.tell('gen'); pump();
}
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode(...u.subarray(i, i + 4096)); return btoa(s); };
const un64 = (t, T) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer, 0, Math.floor(u.length / T.BYTES_PER_ELEMENT)); };
function save() {
  GS.store.set('evolve-set', App.set); const r = App.run; if (!r) return; let top = 0;
  GS.store.set('evolve-run', { v: 1, opt: Object.assign({}, r.opt, { from: undefined }), dice: r.dice, gen: r.gen, pop: r.pop.map(b64), mom: b64(r.mom), fam: b64(r.fam), until: App.until, best: App.best, bestAt: App.bestAt, seen: App.seen, task: App.task,
    hist: r.hist.slice(-400).map((h, i, a) => { const big = h.best > top * 1.05 + 0.02 || i === a.length - 1; if (big) top = h.best; return [h.gen, +h.best.toFixed(3), +h.mid.toFixed(3), h.fell || 0, b64(h.fam), b64(h.mom), big && h.champ ? b64(h.champ) : 0]; }) });
}
function load() {
  const s = GS.store.get('evolve-set', null); if (s && typeof s === 'object') { const own = checkBody(s.own); for (const k in App.set) if (typeof s[k] === typeof App.set[k] && k !== 'own') App.set[k] = s[k]; App.set.own = own; if (!GOALS[App.set.goal]) App.set.goal = 'walk'; if (!okGround(App.set.ground)) App.set.ground = 'flat'; if (!Evo.BODIES[App.set.body] && !(App.set.body === 'own' && own)) App.set.body = 'pup'; App.set.grav = Phys.clamp(App.set.grav, 0.1, 2) || 1; App.set.size = Phys.clamp(Math.round(App.set.size), 1, 5) || 3; if (!['slow', 'normal', 'fast'].includes(App.set.pace)) App.set.pace = 'normal'; }
  try {
    const r = GS.store.get('evolve-run', null); if (!r || r.v !== 1) return false; const body = checkBody(r.opt.body), G = Phys.genes(body.length); if (!GOALS[r.opt.goal] || !okGround(r.opt.ground)) return false; r.opt.body = body;
    const pop = r.pop.map(t => un64(t, Int16Array)); if (pop.length !== Evo.POP || pop.some(g => g.length !== G)) return false;
    const hist = r.hist.map(h => ({ gen: h[0], best: h[1], mid: h[2], fell: h[3], fam: un64(h[4], Uint8Array), mom: un64(h[5], Int8Array), champ: h[6] ? un64(h[6], Int16Array) : null })); if (hist.some(h => h.fam.length !== Evo.POP || h.mom.length !== Evo.POP || (h.champ && h.champ.length !== G) || !(h.best >= 0))) return false;
    App.run = { opt: r.opt, dice: r.dice | 0, gen: r.gen, pop, mom: un64(r.mom, Int8Array), fam: un64(r.fam, Uint8Array), hist }; const t = r.task && TASKS.find(q => q.id === r.task.id); App.task = t ? { id: t.id, won: r.task.won | 0, at: t.at, end: !!r.task.end } : null; App.until = t ? Phys.clamp(r.until | 0, 1, 99999) : Math.max(REST, r.until | 0); App.best = App.peak = +r.best || 0; App.bestAt = r.bestAt | 0; App.seen = Math.min(hist.length, r.seen | 0);
    const lastH = hist[hist.length - 1]; if (lastH) lastH.pop = pop.map((g, i) => (i === 0 && lastH.champ) || g); return true;      // the last group is gone, so its children stand in for it
  } catch (e) { return false; }
}
/* a body from a link or from storage: only take what makes sense */
function checkBody(b) {
  if (!Array.isArray(b) || b.length < 2 || b.length > 12) return null; const num = (v, a, z) => typeof v === 'number' && v >= a && v <= z, out = [];
  for (let i = 0; i < b.length; i++) { const q = b[i]; if (!q || ![q.x1, q.x2, q.y1, q.y2].every(v => num(v, -3, 3)) || !num(q.w, 0.06, 0.8) || !(Number.isInteger(q.p) && q.p >= 0 && (i === 0 || q.p < i))) return null; const l = Math.hypot(q.x2 - q.x1, q.y2 - q.y1); if (l < 0.08 || l > 2) return null; const o = { p: q.p, x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, w: q.w }; if (q.far) o.far = 1; if (num(q.lo, -3, 0)) o.lo = q.lo; if (num(q.hi, 0, 3)) o.hi = q.hi; out.push(o); }
  return out;
}

/* ---- The show: some creatures of one generation, really walking (the same physics as in the background) ---- */
const cv = $('#c'), ctx = cv.getContext('2d'), cam = { x: 0, y: 0, S: 100 }; let many = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) < 4 ? 14 : 24, W = 0, Hh = 0, dpr = 1, cost = 0, time = 0, freshCam = true;
function newShow(d) {
  const opt = App.run.opt, env = Evo.envOf(opt), list = [], ids = new Set(); for (let i = 0; i < many; i++) ids.add(Math.round(Math.pow(i / (many - 1), 1.15) * (Evo.POP - 1)));
  for (const r of ids) list.push({ w: new Phys.Walker(opt.body, d.pop[r], env), rank: r, fam: d.fam[r], limp: 0, wink: Math.random() * 200 });
  App.show = { d, list, t: 0, judge: 0, was: App.seen }; App.seen = d.gen; freshCam = true; $('#gen').textContent = 'Generation ' + d.gen; { const t = story(d); tell(t); if (App.set.pace !== 'fast') GS.say(`Generation ${d.gen}. ${t}`); } $('#best').textContent = App.fmt(App.peak); App.tell('show'); pump();
}
const tell = t => { $('#say').textContent = t; };
function story(d) {                                            // one plain line about what's going on
  const { opt, hist } = App.run, g = GOALS[opt.goal], was = App.show && App.show.d, up = was ? d.best - was.best : 0, fams = new Set(d.fam).size;
  if (App.task && App.task.text) return App.task.text;
  if (d.gen === 1) return opt.from ? 'They start with the brain you saved.' : 'Random brains. ' + g.cant;
  if (d.gen === 2) return 'Children of the best: mom\'s brain, plus small random changes.';
  if (was && up > Math.max(0.15, was.best * 0.12)) return `${App.fmt(d.best)}! Generation ${was.gen} only made ${App.fmt(was.best)}.`;
  if (d.gen < 5) return 'Most changes are useless. The few good ones spread.';
  if (d.gen - App.bestAt > 28) return `No progress for ${d.gen - App.bestAt} generations. Try bigger changes (Rules).`;
  const once = (k, t) => (t && !App.told.has(k) ? (App.told.add(k), t) : ''); let t = '';
  if (d.gen >= App.until) return `${d.gen} generations are done, they rest now. Press Fast for ${REST} more.`;
  if (fams === 1 && (t = once('fam', `All of them come from number ${d.fam[0] + 1} of generation 1 now.`))) return t;
  if (opt.shape && opt.body.length > 1) { let l = 0; for (let i = 1; i < opt.body.length; i++) l += d.champ[2 + 2 * i]; l = Math.round(l / (opt.body.length - 1) / 5.12); if (Math.abs(l) >= 8 && (t = once('legs' + Math.round(l / 12), `The best one's legs are ${Math.abs(l)}% ${l > 0 ? 'longer' : 'shorter'} than in the beginning.`))) return t; }
  if (d.fell > 0 && d.fell < 24) return `${48 - d.fell} of 48 stay on their feet now.`;
  if (d.fell >= 24) return `${d.fell} of 48 fell over. Their brains won't be passed on.`;
  return ['Nobody tells them how. The best just have more children.', 'One creature never learns. Only the family gets better.', 'The changes are random. The choosing is not.'][d.gen % 3];
}
function tick() {
  const s = App.show; if (!s) return; s.t++;
  for (const c of s.list) if (!c.w.done || c.limp < (c.w.fell ? 80 : 200)) { c.w.step(); if (c.w.done) c.limp++; }
  if (!s.judge) {
    if (!s.race && !App.peak && s.t % 6 === 0) { const far = Math.max(...s.list.map(c => c.w.score)); if (far > .05) $('#best').textContent = App.fmt(far); }   // nobody has a record yet: show how far they are right now
    const all = s.list.every(c => c.w.done); if (s.race) { if (all) { s.judge = 1; App.raceEnd(s); } return; } const hist = App.run.hist, newer = App.set.pace === 'fast' && s.t > 210 && hist[hist.length - 1].best > s.d.best * 1.04;
    if (all || s.list[0].w.done || newer) { s.judge = 1; if (s.d.best > App.peak) { App.peak = s.d.best; $('#best').textContent = App.fmt(App.peak); if ((navigator.userActivation || {}).hasBeenActive) GS.sfx('point'); } if (!newer) tell(s.d.gen === 1 ? `By pure luck, one made ${App.fmt(s.d.best)}. Only the best 10 have children.` : s.d.gen < 5 ? 'The best 10 of 48 have children. The others don\'t.' : `Best of generation ${s.d.gen}: ${App.fmt(s.d.best)}.`); App.tell('judge'); }
  } else if (s.race) s.judge++; else if (++s.judge > (App.set.pace === 'fast' ? 40 : 110)) { const h = App.run.hist, d = h[h.length - 1]; if (d.pop && (d !== s.d || h.length >= App.until)) newShow(d); else if (!Pool.busy) pump(); }
}
function size() { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = Math.round(r.width * dpr); Hh = Math.round(r.height * dpr); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; freshCam = true; } }
function view() {                                              // the camera follows the one in front
  const s = App.show, opt = s.opt || App.run.opt, tall = opt.goal === 'jump' ? 3.1 : opt.goal === 'throw' ? 4.2 : 3.2; let f = s.list[0];
  if (!s.judge) for (const c of s.list) if (!c.w.done && c.w.mx > f.w.mx + 0.4) f = c; const w = f.w, ball = w.ball && w.kind[w.ball] === 3, x = ball ? Math.max(w.px[w.ball], 0) : w.mx, S = Math.max(Hh / tall, Math.min(W / 3.6, Hh / 2.3)) * (ball ? 0.8 : 1);
  const y = w.gr.water ? w.my - Hh / S / 2 : opt.goal === 'jump' ? -0.62 : Math.max(-0.9, Phys.heightAt(w.gr, x)) - Hh / S * (opt.goal === 'climb' ? 0.34 : 0.22) + (ball ? Math.max(0, w.py[w.ball] - 2) * 0.8 : 0), tx = x - W / S * 0.42, k = freshCam ? 1 : 0.09;
  cam.S += (S - cam.S) * (freshCam ? 1 : 0.06); cam.x += (tx - cam.x) * k; cam.y += (y - cam.y) * k; freshCam = false; return { S: cam.S, x: cam.x, y: cam.y, W, H: Hh };
}
function draw() {
  const s = App.show; if (!W) return; if (!s) { const o = App.run.opt; Art.scene(ctx, { S: Hh / 3.2, x: -W / Hh * 1.35, y: -0.7, W, H: Hh }, Phys.ground(o.goal === 'swim' ? 'water' : o.goal === 'climb' ? 'climb' : o.ground), time / 60); return; } const v = view(), opt = s.opt || App.run.opt, gr = s.list[0].w.gr; Art.scene(ctx, v, gr, time / 60);
  if (s.race) { App.raceDraw(s, v); return; } if (App.peak > 0.5 && (opt.goal === 'walk' || opt.goal === 'throw')) Art.flag(ctx, v, App.peak, Phys.heightAt(gr, App.peak), App.fmt(App.peak)); else if (App.peak > 0.1 && opt.goal === 'jump') { const y = Hh - (App.peak - v.y) * v.S; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ffc933'; ctx.fillRect(0, y, W, 0.03 * v.S); ctx.font = `700 ${0.17 * v.S}px Rubik, sans-serif`; ctx.textAlign = 'right'; ctx.fillStyle = Art.dark ? '#ffd85e' : '#7a5300'; ctx.fillText('Best ' + App.fmt(App.peak), W - 0.12 * v.S, y - 0.14 * v.S); }
  if (App.task && App.task.at && opt.goal !== 'jump' && opt.goal !== 'climb') App.task.at.forEach((a, i) => Art.flag(ctx, v, a, Phys.heightAt(gr, a), '★'.repeat(i + 1)));      // in a task: where the stars are
  let lead = s.list[0]; if (!s.judge) { for (const c of s.list) if (!c.w.done && (lead.w.done || c.w.mx > lead.w.mx + 0.25)) lead = c; if (App.lead && App.lead !== lead && !App.lead.w.done && App.lead.w.mx > lead.w.mx - 0.25 && s.list.includes(App.lead)) lead = App.lead; App.lead = lead; }
  for (let i = s.list.length - 1; i >= 0; i--) { const c = s.list[i]; if (c === lead) continue; if (s.judge && c.rank >= 10) { const a = 1 - s.judge / 45; if (a <= 0) continue; ctx.globalAlpha = a; } Art.walker(ctx, c.w, v, { fam: c.fam, down: c.w.done && c.w.fell, blink: (time + c.wink) % 200 < 7, bright: s.judge && c.rank < 10, tiny: many > 14 }); ctx.globalAlpha = 1; }
  Art.walker(ctx, lead.w, v, { fam: lead.fam, lead: true, down: lead.w.done && lead.w.fell, blink: (time + lead.wink) % 200 < 7, crown: s.judge }); App.tell('draw');
}
let lastT = 0, acc = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t; if (App.mode !== 'walk') return; if (App.paused && !freshCam) return;
  const t0 = performance.now(); acc = Math.min(acc + dt * 60, 5); let n = 0; while (acc >= 1 && !App.paused) { acc--; time++; tick(); n++; } if (!App.show && App.run && App.run.hist.length) { const d = App.run.hist[App.run.hist.length - 1]; if (d.pop) newShow(d); } draw();
  cost += (performance.now() - t0 - cost) * 0.05; if (cost > 9 && many > 7 && time % 60 === 0) many = Math.max(7, Math.round(many * 0.75));      // slow device: show fewer
}
function ui() {
  const b = $('#pause'); b.textContent = App.paused ? '▶' : '⏸'; b.setAttribute('aria-label', App.paused ? 'Go on' : 'Pause'); b.title = App.paused ? 'Go on' : 'Pause';
  for (const x of document.querySelectorAll('#pace button')) { const on = x.dataset.pace === App.set.pace; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }
}
App.pause = on => { App.paused = on === undefined ? !App.paused : on; ui(); pump(); };
$('#pause').onclick = () => App.pause();
$('#pace').onclick = e => { const p = e.target.dataset.pace; if (!p) return; App.set.pace = p; if (App.paused) App.pause(false); if (App.run.hist.length >= App.until) App.until = App.run.hist.length + REST; ui(); pump(); };
$('#fresh').onclick = () => { App.task = null; App.start(); };
addEventListener('keydown', e => { if (e.target.closest('button, input, dialog, a, select') && e.key === ' ') return; if (App.mode === 'walk' && (e.key === ' ' || e.key === 'p') && !e.ctrlKey && !e.metaKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); App.pause(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Pool.stop(); busy = false; } else pump(); }); GS.leaving(save);
const paint = () => { const [r, g, b] = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().match(/[0-9a-f]{2}/gi)?.map(h => parseInt(h, 16)) || [255, 255, 255]; Art.theme(r + g + b < 380); freshCam = freshCam || App.paused; App.tell('theme'); };
new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
new ResizeObserver(size).observe($('#stage')); size(); paint();
App.boot = () => { if (!load()) App.start(); ui(); App.tell('start'); pump(); requestAnimationFrame(frame); };
/* the steps of the one in front, very quiet, and only after you've touched something */
let foot = 0; App.on(what => { if (what !== 'draw' || GS.muted || App.paused || !App.lead || !(navigator.userActivation || {}).hasBeenActive) return; const w = App.lead.w; if (!w || w.done || w.gr.water) return; let f = 0; for (let i = 1; i < w.P; i++) if (w.touch[i]) f |= 1 << i; if (f & ~foot && time - (App.stepT || 0) > 5) { App.stepT = time; GS.tone(105 + (f % 5) * 14, 0.05, 'triangle', 0.025, 0, 70); } foot = f; });
window.__t = { App, Pool, get many() { return many; }, get cost() { return cost; }, tick, draw };
