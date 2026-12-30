// Reminders: rings for reminders, events and tasks with a time, while this page is open in a tab. Also the first hello for newcomers.
'use strict';
(function () {
  const D = Dash, { el, get, put, $ } = D, W = When;
  D.data('told', {});
  function due() {   // → everything that should have rung by now: [{ key, text, say, r }]
    const now = Date.now(), t = W.today(), ahead = D.S().remind, out = [], add = (key, ms, text, r) => { if (ms <= now && ms > now - 12 * 3600000) out.push({ key, ms, text, r }); };
    for (const x of W.expand(get('reminders'), t - 1, t)) add(`r${x.e.id}-${x.d}`, x.e.ms || W.moment(x.n, x.at || 0), x.e.text, x.e);
    if (ahead >= 0) for (const x of W.expand(get('events'), t, t + 1)) if (x.at != null) { const ms = W.moment(x.n, x.at); if (now < ms + 60000) add(`e${x.e.id}-${x.d}`, ms - ahead * 60000, `${x.e.text}, ${W.clock(x.at, D.S().clock24)}`); }
    for (const x of get('todos')) if (!x.done && x.at != null && x.due === W.day(t)) add(`t${x.id}-${x.due}`, W.moment(t, x.at), x.text);
    return out;
  }
  function ring() {
    const go = () => {
      let told = {}; try { told = JSON.parse(localStorage.getItem('dash-told')) || {}; } catch (e) {} const l = due().filter(x => !told[x.key]); if (!l.length) return;
      for (const x of l) told[x.key] = Date.now(); for (const k in told) if (Date.now() - told[k] > 3 * 864e5) delete told[k]; put('told', told);
      const gone = new Set(l.filter(x => x.r && !x.r.rep).map(x => x.r.id)); if (gone.size) put('reminders', get('reminders').filter(r => !gone.has(r.id)));
      l.slice(-4).forEach(card); D.beep(); D.notify('⏰ ' + l[0].text, l.length > 1 ? `and ${l.length - 1} more` : 'Your reminder', 'dash-bell');
    };
    if (navigator.locks) navigator.locks.request('dash-bell', go); else go();
  }
  function card(x) {
    let tray = document.querySelector('.bells'); if (!tray) document.body.append(tray = el('<div class="bells" role="alert"></div>'));
    const late = Date.now() - x.ms > 90000 && x.key[0] !== 'e', c = el(`<div class="bell"><span class="big">⏰</span><div><b></b><small></small></div><button type="button" class="btn" data-a="later">In 10 min</button><button type="button" class="btn primary" data-a="ok">OK</button></div>`);
    c.querySelector('b').textContent = x.text; c.querySelector('small').textContent = late ? `This was for ${new Date(x.ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'Now'; if (x.key[0] === 'e') c.querySelector('small').textContent = 'Soon';
    c.onclick = e => { const a = (e.target.closest('button') || { dataset: {} }).dataset.a; if (!a) return; if (a === 'later') { const d = new Date(Date.now() + 600000); get('reminders').push({ id: D.uid(), text: x.text, day: W.key(d), at: W.mins(d), ms: d.getTime() }); put('reminders'); } c.remove(); if (!tray.children.length) tray.remove(); };
    tray.append(c);
  }
  // A birthday that has passed moves on to next year (the start page of the site reads these dates too)
  const past = get('countdowns').filter(c => c.y && W.num(c.date) < W.today()); if (past.length) { past.forEach(c => { c.date = W.day(D.nextDate(c)); }); put('countdowns'); }
  D.ring = ring; ring(); setInterval(ring, 10000); D.on('reminders', () => {});
  // The first visit: three lines to try. Somebody who was here before: one small tip that there's more now.
  const tries = $('tries');
  if (D.newcomer && !get('todos').length) { tries.hidden = false; tries.innerHTML = ['math homework friday 5pm', 'every tuesday soccer 16:30', 'in 20 minutes pizza'].map(t => `<button type="button">${t}</button>`).join(''); tries.onclick = e => { const b = e.target.closest('button'); if (b) D.need('read').then(() => D.need('line')).then(() => D.line.try(b.textContent)); }; }
  else if (!D.has('boards') && !D.has('tip')) {
    const tip = el('<div class="tip"><p><b>New here:</b> a calendar, day plan, habits, timetable and more boards. Everything you had is still in its place.</p><button type="button" class="btn primary">➕ See the tiles</button><button type="button" class="icon-btn" aria-label="Close this tip">✕</button></div>'), [a, b] = tip.querySelectorAll('button'), done = () => { tip.remove(); put('tip', 1); };
    a.onclick = () => { done(); D.open('arrange', x => x.pick()); }; b.onclick = done; $('bar').before(tip);
  }
})();
