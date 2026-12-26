'use strict';
// Rattle Rally, part 10: the endless road, the track of the day, and links to friends.
(R => {
  const A = R.app, { save, keep, play, card, closeCard, fmt, esc, $, MED, NAMES } = A, dice = () => Math.floor(Math.random() * 1e9), secs = n => (Math.abs(n) / 120).toFixed(2) + ' s';

  // ---- the endless road: a new one every time ----
  A.endless = () => play({ kind: 'endless', id: 'endless', title: 'Endless road', tr: R.endless(dice()), best: save.far.m || 0, fresh: m => { m.tr = R.endless(dice()); m.best = save.far.m || 0; }, finish(G, r) {
    const d = Math.max(0, Math.floor(r.top - 5)), old = save.far.m || 0; save.bolts += r.bolts; save.far = { m: Math.max(old, d) }; keep(); GS.best('rattle-rally', d); GS.shareText = () => `I drove ${d} m on the endless road in Rattle Rally`; if (old && d > old) GS.confetti();
    card(`<h2>${r.over === 'empty' ? 'Out of fuel!' : 'What a ride!'}</h2><div class="big">${d} m</div><p>${d > old && old ? '<span class="new-best">New best!</span>' : old ? 'Your best: ' + Math.max(old, d) + ' m' : 'You got to: ' + R.WORLDS[R.zoneOf(r.top)].n}</p><div class="goals"><span>🔩 +${r.bolts}</span>${r.flips ? `<span>🔄 ${r.flips} flip${r.flips > 1 ? 's' : ''}</span>` : ''}</div><div class="row"><button class="btn gold" data-do="again">↻ Again</button><button class="btn" data-do="garage">🔧 Garage</button><button class="btn" data-do="out">🏠 Menu</button></div>`, { on: { again: A.again, garage: () => { A.leave(); A.go('garage'); }, out: A.leave } });
  } });

  // ---- the track of the day: the same one for everybody ----
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // The robot makes a road and drives it to the end first, in the background, so nothing stands still: f({ tr, n, k })
  A.robotRoad = (key, f) => { let open = true; const ready = d => { if (open) { open = false; f(d); } }, here = () => R.makeDay(key, ready); try { const w = new Worker('day.js'); w.onmessage = e => { w.terminate(); ready(e.data); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage(key); } catch (e) { here(); } };
  let day = null, busy = false, want = false; const mine = () => save.day.key === today() ? save.day : null;
  A.daily = () => {
    const key = today(); if (day && day.key === key) return dayCard(); want = true; card('<h2>Track of the day</h2><p>The robot is testing today\'s road…</p><div class="row"><button class="btn" data-do="no">Back</button></div>', { on: { no: () => { want = false; closeCard(); } } }); if (busy) return; busy = true;
    A.robotRoad(key, d => { busy = false; day = { key, tr: d.tr, gold: Math.round((d.n || d.tr.f * 10) * .97), k: d.k }; if (A.view === 'home' && want && A.shown()) dayCard(); });
  };
  const dayMode = () => { const m = { kind: 'daily', id: 'daily', key: day.key, title: 'Track of the day', tr: day.tr, gold: day.gold, finish: dayEnd, fresh: q => { q.ghosts = ghosts(); } }, ghosts = () => { const L = [], b = mine(), robot = { ...R.carOf({ id: 'pip' }), c: ['#c9d2ee', '#58e0ff'] }; if (save.ghost !== 'off' && b && b.k && save.ghost === 'best') L.push({ k: R.unpackKeys(b.k) || [], car: R.carOf(b.c) || robot, name: 'You' }); else if (save.ghost !== 'off' && day.k) L.push({ k: R.unpackKeys(day.k) || [], car: robot, name: 'Robot' }); return L; }; m.ghosts = ghosts(); return m; };
  function dayCard() {
    const b = mine(), [g3, g2] = A.goals(day.gold), d = new Date(), w = R.WORLDS[day.tr.w];
    card(`<div class="duo"><div><h2>Track of the day</h2><p>${d.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })} · ${w.ic} ${w.n}</p><canvas class="mini" id="mini" aria-hidden="true"></canvas><div class="goals"><span class="${b && b.m > 2 ? 'got' : ''}"><span class="emoji">🥇</span> ${fmt(g3)}</span><span class="${b && b.m > 1 ? 'got' : ''}"><span class="emoji">🥈</span> ${fmt(g2)}</span><span class="${b ? 'got' : ''}"><span class="emoji">🥉</span> finish</span></div>${b ? `<p>Your best today: <b>${fmt(b.n)}</b></p>` : ''}</div><div><div class="pickcar" id="pick"></div><div class="row"><button class="btn gold" data-do="go">▶ Drive</button><button class="btn" data-do="no">Back</button></div></div></div>`, { cls: 'two', on: { go: () => play(dayMode()), no: closeCard } }); A.mini($('mini'), day.tr); A.carPick($('pick'));
  }
  function dayEnd(G, r) {
    const n = r.n, old = mine(), medal = A.medalOf(n, day.gold), was = old ? old.m : 0, isNew = !old || n < old.n; let found = r.bolts; for (let k = was + 1; k <= medal; k++) found += [0, 30, 40, 60][k];   // ✏️ EDIT: bolts for the daily medals
    save.bolts += found; const b = { key: day.key, n, m: Math.max(was, medal), k: R.packKeys(G.keys), c: R.carJson(G.car) }; if (isNew) save.day = b; else old.m = b.m; keep(); GS.result('rattle-rally-day', 1); if (medal === 3 && was < 3) GS.confetti(); GS.shareText = null;
    card(`<div class="medal emoji">${MED[medal]}</div><h2>${NAMES[medal]}!</h2><div class="big">${fmt(n)}</div>${old ? `<p>${isNew ? `<span class="new-best">New best: ${secs(n - old.n)} faster</span>` : 'Your best today: ' + fmt(old.n)}</p>` : ''}<div class="goals"><span>🔩 +${found}</span>${medal < 3 ? `<span><span class="emoji">${MED[medal + 1]}</span> ${fmt(A.goals(day.gold)[2 - medal])}</span>` : ''}</div><div class="row"><button class="btn gold" data-do="again">↻ Again</button><button class="btn" data-do="share">🔗 Beat my ghost</button><button class="btn" data-do="out">🏠 Menu</button></div>`, { on: { again: A.again, share: () => R.shareRun(G.m, isNew ? b : save.day), out: A.leave } });
  }

  // ---- links: a race against my ghost (#r=…), or a car (#c=…) ----
  const here = () => location.href.split(/[?#]/)[0];
  R.shareRun = (m, b) => { const o = { n: b.n, k: b.k, c: b.c }; if (m.kind === 'level') o.l = m.id; else if (m.kind === 'daily') { o.t = R.packTrack(m.tr); o.t.n = 'Track of ' + m.key; } else o.t = R.packTrack(m.src || m.tr); GS.copyLink(here() + '#r=' + GS.pack(o), '🔗 Link copied. Send it to a friend!'); };
  R.shareCar = c => GS.copyLink(here() + '#c=' + GS.pack({ d: c.d, c: c.c, n: c.n }), '🔗 Link copied. Send it to a friend!');
  function openLink() {
    const m = /^#([rc])=([\w-]{8,9000})$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname + location.search); const o = GS.unpack(m[2]), bad = () => { card('<h2>Oh no</h2><p>This link is broken. Ask your friend to send it again.</p><div class="row"><button class="btn gold" data-do="ok">OK</button></div>', { on: { ok: closeCard } }); };
    if (!o || typeof o !== 'object') return bad(); if (m[1] === 'c') { const c = R.carOf({ d: o.d, c: o.c, n: o.n }); return c ? carCard(c) : bad(); }
    const l = typeof o.l === 'string' ? R.LEVELS.find(q => q.id === o.l) : null, tr = l ? A.trackOf(l) : R.unpackTrack(o.t), car = R.carOf(o.c || { id: 'pip' }); if (!tr || !car) return bad();
    const n = A.int(o.n, 1, 1e6, 0), keys = typeof o.k === 'string' && o.k.length < 9000 ? R.unpackKeys(o.k) : null; let ok = false; if (keys && n) { const r = new R.Run(tr, car); for (const b of keys) { r.step(b); r.ev.length = 0; if (r.over === 'done') break; } ok = r.over === 'done' && r.n === n; }   // (the ghost really has to get there in that time)
    raceCard({ tr, l, car, n: ok ? n : 0, keys: ok ? keys : null });
  }
  function raceCard(d) {
    card(`<div class="duo"><div><h2>${d.n ? 'A friend wants a race!' : 'A track for you'}</h2><p>${esc(d.l ? d.l.n : d.tr.n)} · ${R.WORLDS[d.tr.w].ic} ${R.WORLDS[d.tr.w].n}</p><canvas class="mini" id="mini" aria-hidden="true"></canvas>${d.n ? `<div class="goals"><span>👻 Time to beat: ${fmt(d.n)}</span></div>` : ''}</div><div><div class="pickcar" id="pick"></div><div class="row"><button class="btn gold" data-do="go">▶ ${d.n ? 'Race the ghost' : 'Drive'}</button>${d.l ? '' : '<button class="btn" data-do="keep">💾 Keep this track</button>'}<button class="btn" data-do="no">Back</button></div></div></div>`, { cls: 'two', on: { no: closeCard, keep: b => { save.tracks.unshift(d.tr); save.tracks.length = Math.min(40, save.tracks.length); keep(); b.disabled = true; b.textContent = '✓ Saved'; GS.toast('It is in "Draw a track" now'); },
      go: () => play({ kind: 'dare', id: 'dare', title: d.l ? d.l.n : d.tr.n, tr: d.tr, car: d.l && d.l.car ? R.carOf({ id: d.l.car }) : undefined, ghosts: d.keys ? [{ k: d.keys, car: d.car, name: 'Friend' }] : [], finish: (G, r) => raceEnd(d, G, r) }) } });
    A.mini($('mini'), d.tr); A.carPick($('pick'), d.l && d.l.car);
  }
  function raceEnd(d, G, r) {
    const won = !d.n || r.n < d.n, b = { n: r.n, k: R.packKeys(G.keys), c: R.carJson(G.car) }; save.bolts += r.bolts; keep(); if (won && d.n) GS.confetti(); GS.shareText = null;
    card(`<h2>${!d.n ? 'You made it!' : won ? 'You won!' : 'So close!'}</h2><div class="big">${fmt(r.n)}</div>${d.n ? `<p>${won ? secs(r.n - d.n) + ' faster than the ghost' : 'The ghost was ' + secs(r.n - d.n) + ' faster'}</p>` : ''}<div class="row">${won ? '<button class="btn gold" data-do="share">🔗 Send your ghost back</button>' : ''}<button class="btn${won ? '' : ' gold'}" data-do="again">↻ Again</button><button class="btn" data-do="out">🏠 Menu</button></div>`, { on: { again: A.again, share: () => R.shareRun(d.l ? { kind: 'level', id: d.l.id } : G.m, b), out: A.leave } });
  }
  function carCard(c) {
    card(`<h2>A friend built this</h2><p>${esc(c.n)}</p><div class="pickcar" style="grid-template-columns:1fr"><canvas id="cc"></canvas></div><div class="row"><button class="btn gold" data-do="go">▶ Drive it</button><button class="btn" data-do="keep">💾 Keep it</button><button class="btn" data-do="no">Back</button></div>`, { on: { no: closeCard, go: () => R.testCar(c, 'home'), keep: b => { save.mine.push(R.carJson(c)); save.car = 'm' + (save.mine.length - 1); keep(); b.disabled = true; b.textContent = '✓ Saved'; } } }); R.Art.still($('cc'), c);
  }
  $('goEndless').onclick = () => { GS.sfx('click'); A.endless(); }; $('goDay').onclick = () => { GS.sfx('click'); A.daily(); };
  const home = R.onShow.home; R.onShow.home = () => { home(); $('farBest').textContent = save.far.m ? 'Best: ' + save.far.m + ' m' : ''; const b = mine(); $('dayBest').textContent = b ? 'Today: ' + fmt(b.n) : ''; const g = $('home').querySelector('[data-go=garage]'), hot = !!R.canUpgrade && R.canUpgrade(); g.classList.toggle('hot', hot); g.querySelector('small').textContent = hot ? 'New part for you' : ''; }; R.onShow.home();
  addEventListener('hashchange', openLink); setTimeout(openLink, 60); if (GS.dare && GS.dare.id === 'rattle-rally' && !location.hash) A.endless();   // (somebody sent how far they got: go and beat it)
})(globalThis.RR);
