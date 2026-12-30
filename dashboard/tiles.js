// The smaller tiles: weather, focus timer, notes, quick links, countdowns and a thought for today.
'use strict';
(function () {
  const D = Dash, { $, el, esc, get, put, data, make, short } = D, W = When, S = D.S;
  const later = (msg, k, l, i, x) => D.undo(msg, () => { const n = [...get(k)]; n.splice(Math.min(i, n.length), 0, x); put(k, n); });   // puts something that was deleted back where it was

  // ================= Weather (Open-Meteo, free, no key). Nothing is asked before you pick a place. =================
  const WX = {
    0: ['☀️', 'Clear sky'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Cloudy'],
    45: ['🌫️', 'Fog'], 48: ['🌫️', 'Icy fog'], 51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Heavy drizzle'],
    56: ['🌧️', 'Freezing drizzle'], 57: ['🌧️', 'Freezing drizzle'], 61: ['🌦️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'],
    66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'], 71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'], 75: ['❄️', 'Heavy snow'],
    77: ['🌨️', 'Snow grains'], 80: ['🌦️', 'Showers'], 81: ['🌧️', 'Showers'], 82: ['⛈️', 'Heavy showers'], 85: ['🌨️', 'Snow showers'],
    86: ['❄️', 'Snow showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm & hail'], 99: ['⛈️', 'Thunderstorm & hail'],
  };
  const toUnit = c => S().unit === 'f' ? Math.round(c * 9 / 5 + 32) : Math.round(c);
  const ask = place => `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
  let failed = false, asking = false;
  data('place', null, p => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? { ...p, name: String(p.name || 'My place') } : null);
  data('weather', null, w => w && w.data && w.data.current && w.data.daily && Array.isArray(w.data.daily.time) ? w : null);
  async function loadWeather(force) {
    const p = get('place'), wx = get('weather'); if (!p || asking || !force && wx && wx.lat === p.lat && wx.lon === p.lon && Date.now() - wx.at < 30 * 60000) return;
    asking = true;
    try { const r = await fetch(ask(p)); if (!r.ok) throw new Error(); const j = await r.json(); failed = false; asking = false; put('weather', { at: Date.now(), lat: p.lat, lon: p.lon, data: j }); }
    catch (e) { failed = true; asking = false; D.tell('weather'); }
  }
  setInterval(loadWeather, 10 * 60000); D.on('place', () => loadWeather());
  make.weather = box => {
    let looking = false;
    box.innerHTML = `<div class="box-head"><h2>🌤️ Weather</h2><button type="button" class="link-btn" id="wx-change">Change place</button></div><div id="wx-body"></div>
      <div id="wx-search" hidden><div class="row-form"><input class="field" id="wx-q" placeholder="Type a city…" aria-label="City"><button type="button" class="btn primary" id="wx-go">Search</button></div>
      <div class="row-form gap"><button type="button" class="btn" id="wx-locate">📍 Use my location</button></div><div class="wx-results" id="wx-results"></div></div>`;
    const q = s => box.querySelector(s), body = q('#wx-body'), res = q('#wx-results'), say = t => { res.innerHTML = `<p class="empty">${t}</p>`; };
    function draw() {
      const place = get('place'), wx = get('weather'); q('#wx-search').hidden = !looking && !!place; q('#wx-change').hidden = !place;
      if (!place) { body.innerHTML = '<p class="empty">Pick a place to see the weather.</p>'; return; }
      if (!wx || wx.lat !== place.lat || wx.lon !== place.lon) { body.innerHTML = failed ? `<p class="empty">Couldn't load the weather right now. <button type="button" class="link-btn">Try again</button></p>` : `<p class="empty">Loading weather for ${esc(place.name)}…</p>`; const b = body.querySelector('button'); if (b) b.onclick = () => { failed = false; draw(); loadWeather(true); }; return; }
      const c = wx.data.current, d = wx.data.daily, [icon, desc] = WX[c.weather_code] || ['🌡️', 'Weather'], today = W.key(new Date());
      const days = d.time.slice(0, 5).map((t, i) => `<div class="wx-day"><div class="d">${t === today ? 'Today' : W.isDay(t) ? W.DAYS[W.wd(W.num(t))].slice(0, 3) : ''}</div><div class="i">${(WX[d.weather_code[i]] || ['🌡️'])[0]}</div><div><b>${toUnit(d.temperature_2m_max[i])}°</b> <span>${toUnit(d.temperature_2m_min[i])}°</span></div></div>`).join('');
      body.innerHTML = `<div class="wx-now"><div class="wx-icon">${icon}</div><div><div class="wx-temp">${toUnit(c.temperature_2m)}${S().unit === 'f' ? '°F' : '°C'}</div><div class="wx-desc">${desc}</div></div></div>
        <div class="wx-extra"><span class="wx-place">📍 ${esc(place.name)}</span><span>Feels like ${toUnit(c.apparent_temperature)}°</span><span>💧 ${+c.relative_humidity_2m}%</span><span>💨 ${S().unit === 'f' ? `${Math.round(c.wind_speed_10m * .621)} mph` : `${Math.round(c.wind_speed_10m)} km/h`}</span></div>
        <div class="wx-days">${days}</div>${Date.now() - wx.at > 3 * 3600000 ? `<p class="empty">⚠️ Couldn't get new weather. This is from ${new Date(wx.at).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.</p>` : ''}`;
    }
    const choose = p => { looking = false; res.innerHTML = ''; q('#wx-q').value = ''; put('place', p); loadWeather(true); };
    async function search() {
      const t = q('#wx-q').value.trim(); if (!t) return; say('Searching…');
      try {
        const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(t)}&count=5&language=en`)).json(); if (!j.results || !j.results.length) return say('No places found. Try another spelling.');
        res.innerHTML = ''; for (const r of j.results) { const b = el('<button type="button"></button>'); b.textContent = [r.name, r.admin1, r.country].filter(Boolean).join(', '); b.onclick = () => choose({ name: r.name, lat: +r.latitude.toFixed(3), lon: +r.longitude.toFixed(3) }); res.append(b); }
      } catch (e) { say('Search failed. Check your internet and try again.'); }
    }
    q('#wx-change').onclick = () => { looking = !looking; draw(); if (looking) q('#wx-q').focus(); }; q('#wx-go').onclick = search; q('#wx-q').onkeydown = e => { if (e.key === 'Enter') search(); };
    q('#wx-locate').onclick = () => { if (!navigator.geolocation) return; say('Finding you…'); navigator.geolocation.getCurrentPosition(p => choose({ name: 'My location', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }), () => say('Location was blocked. Search for your city instead.'), { timeout: 10000 }); };
    loadWeather(); return { draw };
  };

  // ================= Focus timer =================
  // The timer is saved, so reloading or closing the page doesn't stop it, and other tabs show the same one
  data('sessions', { date: '', count: 0 }); data('focus-log', {}); data('focus-by', {}); data('timer', null);
  const LABEL = { focus: 'Focus', short: 'Short break', long: 'Long break' }, fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${W.pad(s % 60)}`; }, round = 2 * Math.PI * 88;
  let T = null, beat = null, title = document.title;
  const minutesFor = m => ({ focus: S().focusMin, short: S().shortMin, long: S().longMin }[m]), blank = (mode, task) => ({ mode, left: minutesFor(mode) * 60, total: minutesFor(mode) * 60, running: false, endAt: 0, ...(task ? { task } : {}) });
  function savedTimer() {
    const t = get('timer'); if (!t || !minutesFor(t.mode) || ![t.left, t.total, t.endAt].every(Number.isFinite) || !(t.total > 0) || t.left > t.total) return blank('focus');
    const task = typeof t.task === 'string' ? t.task.slice(0, 200) : ''; if (!t.running && t.left === t.total && !t.own) return blank(t.mode, task);   // (not started: use today's settings)
    return { mode: t.mode, left: Math.max(0, t.left), total: t.total, running: !!t.running, endAt: t.endAt, ...(t.own ? { own: 1 } : {}), ...(task ? { task } : {}) };
  }
  const drawTimer = () => { document.title = T.running ? `${fmt(T.left)} · ${LABEL[T.mode]}` : title; for (const x of D.live.values()) if (x.t.k === 'focus' && x.api) x.api.time(); };
  function run(t) {
    clearInterval(beat); T = t;
    if (T.running) { T.left = (T.endAt - Date.now()) / 1000; if (T.left <= 0) return finish(); beat = setInterval(() => { T.left = (T.endAt - Date.now()) / 1000; if (T.left <= 0) finish(); else drawTimer(); }, 250); }
    drawTimer();
  }
  const keep = t => { put('timer', t); }, start = () => keep({ ...T, running: true, endAt: Date.now() + T.left * 1000 }), pause = () => keep({ ...T, left: Math.max(0, (T.endAt - Date.now()) / 1000), running: false });
  function stop(next) {   // reset or switch, with a way back when there was something to lose
    const was = { ...T }; if (was.running) was.left = (was.endAt - Date.now()) / 1000; keep(next);
    if (was.mode === 'focus' && was.total - was.left > 60) D.undo('Focus session stopped', () => keep({ ...was, running: false }));
  }
  function finish() {
    clearInterval(beat); const ended = T.endAt, done = T.mode, minutes = Math.round(T.total / 60), task = T.task;
    const go = () => {
      let s = null; try { s = JSON.parse(localStorage.getItem('dash-timer')); } catch (e) {} if (s && (!s.running || s.endAt !== ended)) return;   // another tab got here first
      const late = Date.now() - ended > 90000, when = new Date(ended), k = W.key(when);
      D.batch(() => {
        if (done === 'focus') {
          const log = get('focus-log'), date = when.toDateString(), n = get('sessions'), by = get('focus-by'); log[k] = Math.round(+log[k] || 0) + minutes; put('focus-log');
          if (task) { by[k] = by[k] && typeof by[k] === 'object' ? by[k] : {}; by[k][task] = (by[k][task] || 0) + minutes; put('focus-by'); }
          const count = (n.date === date ? n.count : 0) + 1; put('sessions', { date, count }); put('timer', blank(count % 4 === 0 ? 'long' : 'short', task));
        } else put('timer', blank('focus', task));
      });
      if (window.GS && done === 'focus') GS.result('dash-focus', get('sessions').count);
      if (late) { if (done === 'focus') D.toast(`⏱️ Your focus session finished at ${W.clock(W.mins(when), S().clock24)}. It counts!`, 6000); return; }
      beep(); notify(done === 'focus' ? '⏱️ Focus session done' : '⏱️ Break over', done === 'focus' ? 'Time for a break.' : 'Ready for the next one?', 'focus-timer');
    };
    if (navigator.locks) navigator.locks.request('dash-timer', go); else go();
  }
  function beep() {
    if (!S().sound) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [0, .25, .5].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [660, 880, 1100][i]; g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.3, ac.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .22); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .25); });
      setTimeout(() => ac.close(), 1500);
    } catch (e) {}
  }
  async function notify(title, body, tag) {   // a message from the device, if you turned that on in ⚙ and you're looking at something else
    if (!S().notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    const o = { body, icon: '../icon-192.png', tag }; try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.showNotification(title, o); else new Notification(title, o); } catch (e) {}
  }
  D.on('timer settings', () => run(savedTimer()));
  D.startFocus = (min, task) => { keep({ ...blank('focus', task || (T && T.task)), ...(min ? { left: min * 60, total: min * 60, own: 1 } : {}), running: true, endAt: Date.now() + (min || S().focusMin) * 60000 }); };
  D.focusOn = task => { if (T.running && T.mode === 'focus') keep({ ...T, task }); else D.startFocus(0, task); D.toast(`⏱️ Focusing on “${short(task)}”`, 4000); };
  Object.assign(D, { beep, notify, timer: () => T });
  const bars = days => { const top = Math.max(60, ...days.map(x => x.min)); return days.map(x => `<li class="${x.min ? 'some' : ''} ${x.now ? 'today' : ''}" title="${esc(x.say)}"><i style="height:${Math.round(x.min / top * 40)}px"></i><span aria-label="${esc(x.say)}">${esc(x.name)}</span></li>`).join(''); };
  make.focus = box => {
    box.innerHTML = `<div class="box-head"><h2>⏱️ Focus timer</h2><span class="sub" id="sessions"></span></div><div class="timer"><div class="seg" role="group" aria-label="Timer"><button type="button" data-mode="focus">Focus</button><button type="button" data-mode="short">Short break</button><button type="button" data-mode="long">Long break</button></div>
      <div class="ring" id="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="88"/><circle class="bar" id="ring-bar" cx="100" cy="100" r="88" stroke-dasharray="${round}"/></svg><div class="ring-label"><div><div class="ring-time" id="ring-time"></div><div class="ring-mode" id="ring-mode"></div></div></div></div>
      <button type="button" class="on-task" id="on-task"></button><div class="row-form"><button type="button" class="btn primary" id="timer-start"></button><button type="button" class="btn" id="timer-reset">↺ Reset</button><button type="button" class="btn" id="timer-skip" title="Skip to next" aria-label="Skip to next">⏭</button></div><div class="week" id="week" hidden></div></div>`;
    const q = s => box.querySelector(s), text = (s, t) => { if (q(s).textContent !== t) q(s).textContent = t; };
    function time() {
      text('#ring-time', fmt(T.left)); text('#ring-mode', LABEL[T.mode] + (T.running ? '' : T.left < T.total ? ' · paused' : '')); q('#ring-bar').style.strokeDashoffset = round * (1 - (T.total ? T.left / T.total : 0)); q('#ring').classList.toggle('break', T.mode !== 'focus');
      text('#timer-start', T.running ? '⏸ Pause' : T.left < T.total ? '▶ Resume' : '▶ Start'); text('#on-task', T.task ? `🎯 ${T.task}` : '🎯 Pick a task');
      box.querySelectorAll('[data-mode]').forEach(b => { const is = b.dataset.mode === T.mode; b.classList.toggle('on', is); b.setAttribute('aria-pressed', is); });
    }
    function draw(k) {
      if (!T) run(savedTimer()); time(); if (k === 'timer') return;
      const s = get('sessions'), n = s.date === new Date().toDateString() ? s.count : 0, log = get('focus-log'), t = W.today(); text('#sessions', n ? `${n} done today` : '');
      const days = Array.from({ length: 7 }, (_, i) => { const d = t - 6 + i, min = Math.max(0, Math.round(+log[W.day(d)] || 0)); return { min, now: i === 6, name: W.DAYS[W.wd(d)].slice(0, 2), say: `${W.DAYS[W.wd(d)]}: ${W.lasts(min)}` }; }), sum = days.reduce((a, x) => a + x.min, 0);
      q('#week').hidden = !sum; if (sum) q('#week').innerHTML = `<p><span>Focus, last 7 days</span><b>${W.lasts(sum)}</b></p><ol>${bars(days)}</ol>`;
    }
    q('#timer-start').onclick = () => T.running ? pause() : start(); q('#timer-reset').onclick = () => stop(blank(T.mode, T.task)); q('#timer-skip').onclick = () => stop(blank(T.mode === 'focus' ? 'short' : 'focus', T.task));
    box.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (b.dataset.mode !== T.mode) stop(blank(b.dataset.mode, T.task)); });
    q('#on-task').onclick = e => D.pop(e.currentTarget, [{ ic: '➖', name: 'Nothing special', on: !T.task, run: () => { const t = { ...T }; delete t.task; keep(t); } }, ...get('todos').filter(t => !t.done).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1).slice(0, 8).map(t => ({ ic: '✅', name: short(t.text), on: T.task === t.text, run: () => keep({ ...T, task: t.text }) }))]);
    return { draw, time };
  };

  // ================= Notes =================
  data('notes', ''); data('pages', [], l => l.filter(p => p && typeof p.id === 'string' && typeof p.text === 'string').map(p => ({ ...p, name: String(p.name || 'Page').slice(0, 24) })));
  const rich = t => /(^|\n)\s*(#{1,3} |[-*•] |(?:[-*] )?\[[ xX]?\] |> |---)|\*\*[^*\n]+\*\*|https?:\/\/\S/.test(t);
  function format(text) {   // simple formatting → safe HTML: everything is escaped first
    const inl = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=$|[\s).,;:!?])/g, '$1<i>$2</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    return text.split('\n').map((l, i) => { let m;
      if ((m = /^\s*(#{1,3}) (.*)/.exec(l))) return `<h${m[1].length + 2}>${inl(m[2])}</h${m[1].length + 2}>`; if ((m = /^\s*(?:[-*] )?\[([ xX]?)\] (.*)/.exec(l))) return `<label class="ck ${/x/i.test(m[1]) ? 'done' : ''}"><input type="checkbox" data-l="${i}" ${/x/i.test(m[1]) ? 'checked' : ''}><span>${inl(m[2])}</span></label>`;
      if ((m = /^(\s*)[-*•] (.*)/.exec(l))) return `<p class="li" style="margin-left:${Math.min(4, m[1].length / 2)}em">${inl(m[2])}</p>`; if ((m = /^\s*> (.*)/.exec(l))) return `<blockquote>${inl(m[1])}</blockquote>`; if (/^\s*---+\s*$/.test(l)) return '<hr>'; return `<p>${inl(l) || '&nbsp;'}</p>`; }).join('');
  }
  D.format = format;
  make.notes = (box, tile) => {
    box.innerHTML = `<div class="box-head"><h2>📝 Notes</h2><span class="acts"><span class="sub" role="status"></span><button type="button" class="dots" aria-label="More for notes">⋯</button></span></div><div class="seg pages" role="group" aria-label="Pages" hidden></div>
      <div class="tools" role="toolbar" aria-label="Formatting" hidden><button type="button" data-f="**" aria-label="Bold"><b>B</b></button><button type="button" data-f="*" aria-label="Italic"><i>I</i></button><button type="button" data-l="# " aria-label="Heading">H</button><button type="button" data-l="- " aria-label="List">☰</button><button type="button" data-l="[ ] " aria-label="Check box">✓</button><button type="button" class="ok" data-ok>Done</button></div>
      <textarea class="notes" placeholder="Write anything… it saves by itself." aria-label="Notes"></textarea><div class="note-view" hidden></div>`;
    const q = s => box.querySelector(s), area = q('textarea'), view = q('.note-view'), info = q('.sub'); let timer = 0, writing = false;
    const page = () => get('pages').find(p => p.id === tile.o.page), text = () => { const p = page(); return p ? p.text : get('notes'); };
    const write = v => { const p = page(); if (p) { p.text = v; return put('pages'); } return put('notes', v); };
    function save() { if (!timer) return; clearTimeout(timer); timer = 0; area.classList.remove('edit'); info.textContent = write(area.value) ? 'Saved ✓' : '⚠️ Not saved: this browser\'s storage is full'; }
    function draw() {
      if (timer) return; const t = text(), l = get('pages'); if (!page()) area.id = 'notes'; else area.removeAttribute('id');
      if (area.value !== t) area.value = t; const nice = !writing && rich(t); area.hidden = nice; view.hidden = !nice; if (nice) view.innerHTML = format(t);
      q('.pages').hidden = !l.length; q('.pages').innerHTML = [{ id: '', name: 'Notes' }, ...l].map(p => `<button type="button" data-p="${esc(p.id)}" class="${(page() ? tile.o.page : '') === p.id ? 'on' : ''}">${esc(p.name)}</button>`).join('');
    }
    const turn = id => { save(); writing = false; if (id) tile.o.page = id; else delete tile.o.page; D.saveBoards(); draw(); };
    q('.pages').onclick = e => { const b = e.target.closest('button'); if (b) turn(b.dataset.p); };
    area.oninput = () => { clearTimeout(timer); area.classList.add('edit'); info.textContent = 'Saving…'; timer = setTimeout(save, 400); };
    area.onfocus = () => { writing = true; q('.tools').hidden = false; }; box.addEventListener('focusout', () => setTimeout(() => { if (box.contains(document.activeElement) || document.hidden) return; save(); writing = false; q('.tools').hidden = true; draw(); }, 80));
    const edit = () => { writing = true; draw(); area.hidden = false; view.hidden = true; area.focus(); };
    view.onclick = e => { const c = e.target.closest('input'); if (c) { const l = text().split('\n'); l[c.dataset.l] = l[c.dataset.l].replace(/\[[ xX]?\]/, c.checked ? '[x]' : '[ ]'); write(l.join('\n')); } else if (!e.target.closest('a, label')) edit(); };
    q('.tools').onpointerdown = e => { if (!e.target.closest('[data-ok]')) e.preventDefault(); };
    q('.tools').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; if ('ok' in b.dataset) { b.blur(); return; }
      const { value: v, selectionStart: a, selectionEnd: z } = area, f = b.dataset.f; if (f) { area.setRangeText(f + (v.slice(a, z) || 'text') + f, a, z, 'select'); area.selectionStart += f.length; area.selectionEnd -= f.length; }
      else { const s = v.lastIndexOf('\n', a - 1) + 1, m = b.dataset.l; if (v.startsWith(m, s)) area.setRangeText('', s, s + m.length, 'preserve'); else area.setRangeText(m, s, s, 'end'); } area.focus(); area.oninput();
    };
    area.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); area.blur(); } if (e.key !== 'Enter' || e.isComposing) return; const a = area.selectionStart, s = area.value.lastIndexOf('\n', a - 1) + 1, l = area.value.slice(s, a), m = /^(\s*(?:[-*•] |\[[ xX]?\] ))(.*)/.exec(l); if (!m) return; e.preventDefault(); if (!m[2]) area.setRangeText('', s, a, 'end'); else area.setRangeText('\n' + m[1].replace(/x/i, ' '), a, area.selectionEnd, 'end'); area.oninput(); };   // (a list goes on by itself)
    q('.dots').onclick = e => D.pop(e.currentTarget, [{ ic: '✏', name: 'Write', run: edit }, { ic: '➕', name: 'New page', run: () => { const name = prompt('A name for the new page', 'Page ' + (get('pages').length + 2)); if (!name || !name.trim()) return; const p = { id: D.uid(), name: name.trim().slice(0, 24), text: '' }; get('pages').push(p); put('pages'); turn(p.id); edit(); } },
      page() && { ic: '🏷', name: 'Rename this page', run: () => { const n = prompt('Name', page().name); if (n && n.trim()) { page().name = n.trim().slice(0, 24); put('pages'); } } }, page() && { ic: '🗑', name: 'Delete this page', run: () => { const l = get('pages'), p = page(), i = l.indexOf(p); l.splice(i, 1); put('pages'); turn(''); later(`Deleted “${short(p.name)}”`, 'pages', l, i, p); } }]);
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    return { draw, stop: save, tile: t => { tile = t; } };
  };

  // ================= Quick links =================
  const FIRST_LINKS = [
    { name: 'GitHub', url: 'https://github.com/the1miknoob' },
    { name: 'My site', url: 'https://the1miknoob.github.io/idk/' },
    { name: 'Music', url: 'https://the1miknoob.github.io/idk/music-player/' },
  ];
  data('links', FIRST_LINKS, l => l.filter(x => x && typeof x.url === 'string' && /^https?:\/\//i.test(x.url)).map(x => ({ name: typeof x.name === 'string' ? x.name : '', url: x.url })));
  const hue = t => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);   // every site gets its own color
  D.addLink = (url, name = '') => {
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url; let host = ''; try { host = new URL(url).hostname; } catch (e) {}
    if (!/^(localhost|[^\s%]+\.[^\s%.]+|\[.+\])$/.test(host)) return null;
    if (!name) { const h = host.replace(/^www\./, '').split('.')[0]; name = h[0].toUpperCase() + h.slice(1); } const x = { name, url }; get('links').push(x); put('links'); return x;
  };
  make.links = box => {
    box.innerHTML = `<div class="box-head"><h2>🔗 Quick links</h2></div><div class="links" id="links"></div><form class="add-link" id="link-form"><input class="field" id="link-name" placeholder="Name" maxlength="30" aria-label="Link name"><input class="field" id="link-url" placeholder="youtube.com" inputmode="url" autocapitalize="off" aria-label="Link address"><button class="btn primary" type="submit" aria-label="Add">➕</button></form>`;
    const list = box.querySelector('#links'), [name, url] = box.querySelectorAll('.field');
    box.querySelector('form').onsubmit = e => { e.preventDefault(); if (!url.value.trim()) return; if (!D.addLink(url.value.trim(), name.value.trim())) { D.toast('That doesn\'t look like a web address. Try one like example.com'); url.focus(); return; } name.value = url.value = ''; };
    return { draw() {
      const l = get('links'); list.innerHTML = l.length ? '' : '<p class="empty" style="grid-column:1/-1">Add your favorite sites below.</p>';
      l.forEach((x, i) => {
        let host = ''; try { host = new URL(x.url).hostname; } catch (e) {} const n = x.name || host, w = el('<div class="link-wrap"><a class="link" target="_blank" rel="noopener"><span class="letter" aria-hidden="true"></span><span class="n"></span></a><button type="button" class="x-btn">✕</button></div>'), a = w.firstChild;
        a.href = x.url; a.querySelector('.letter').textContent = ([...n][0] || '?').toUpperCase(); a.querySelector('.letter').style.background = `hsl(${hue(host + n)} 58% 44%)`; a.querySelector('.n').textContent = n;
        w.lastChild.setAttribute('aria-label', `Remove ${n}`); w.lastChild.onclick = () => { get('links').splice(i, 1); put('links'); later(`Removed ${short(n)}`, 'links', l, i, x); }; list.append(w);
      });
    } };
  };

  // ================= Countdowns =================
  const nextDate = c => { const now = W.today(); if (!c.y) return W.num(c.date); const [, m, d] = c.date.split('-').map(Number), y = W.ymd(now)[0]; for (const yy of [y, y + 1]) { const n = W.dn(yy, m, Math.min(d, W.len(yy, m))); if (n >= now) return n; } };
  D.nextDate = nextDate;
  make.countdowns = box => {
    box.classList.add('cd'); box.innerHTML = `<div class="box-head"><h2>⏳ Countdowns</h2></div><ul id="cd-list"></ul><form class="add-cd" id="cd-form"><input class="field" id="cd-name" placeholder="Birthday, holiday…" maxlength="40" aria-label="Event name"><input class="field" type="date" id="cd-date" min="1000-01-01" max="9999-12-31" aria-label="Event date"><button class="btn primary" type="submit" aria-label="Add">➕</button></form>`;
    const list = box.querySelector('ul'), [name, date] = box.querySelectorAll('.field');
    box.querySelector('form').onsubmit = e => { e.preventDefault(); if (!name.value.trim()) return name.focus(); if (!date.value) return date.focus(); get('countdowns').push({ name: name.value.trim(), date: date.value }); name.value = date.value = ''; put('countdowns'); };
    return { draw() {
      const all = get('countdowns'), now = W.today(), l = all.map((c, i) => ({ c, i, d: nextDate(c), n: nextDate(c) - now })).sort((a, b) => (a.n < 0) - (b.n < 0) || Math.abs(a.n) - Math.abs(b.n)); list.innerHTML = l.length ? '' : '<li class="empty">Add something to look forward to.</li>';
      for (const { c, i, n, d } of l) {
        const [y, m, dd] = W.ymd(d), li = el(`<li><div class="days"><b>${n === 0 ? '🎉' : Math.abs(n)}</b><small>${n === 0 ? 'today!' : n > 0 ? (n === 1 ? 'day left' : 'days left') : n === -1 ? 'day ago' : 'days ago'}</small></div><div class="info"><div class="t"></div><div class="when">${new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}${c.y ? ' · every year' : ''}</div></div><button type="button" class="x-btn">✕</button></li>`);
        li.querySelector('.t').textContent = c.name; const x = li.querySelector('.x-btn'); x.setAttribute('aria-label', `Delete “${c.name}”`); x.onclick = () => { all.splice(i, 1); put('countdowns'); later(`Deleted “${short(c.name)}”`, 'countdowns', all, i, c); }; list.append(li);
      }
    } };
  };

  // ================= Today's thought =================
  const THOUGHTS = [
    'Small steps every day add up to big things.',
    'You don\'t have to be great to start, but you have to start to be great at anything.',
    'Done is better than perfect. You can always improve it later.',
    'Every expert was once a beginner who didn\'t quit.',
    'Mistakes are proof that you\'re trying.',
    'Focus on progress, not perfection.',
    'The best time to start was yesterday. The next best time is now.',
    'Be the kind of person who finishes what they start.',
    'Your future self will thank you for what you do today.',
    'Learning something new is like leveling up in real life.',
    'Showing up is half the battle. Keep showing up.',
    'Take a break when you need it, then come back stronger.',
    'Curiosity is a superpower. Keep asking questions.',
    'Build things you\'re proud of, even if they\'re small.',
    'Consistency is more important than intensity.',
    'If it scares you a little, it might be worth doing.',
    'Kindness costs nothing and means everything.',
    'Think like a beginner, work like a pro.',
    'One page, one line, one step. That\'s how everything gets made.',
    'Stay patient. Good things take time to build.',
    'A bug is just a puzzle waiting to be solved.',
    'Compare yourself to last month\'s you, not to anyone else.',
    'Rest is part of the work, not the opposite of it.',
    'Great ideas get better when you share them.',
  ];
  let thought = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) % THOUGHTS.length;
  make.quote = box => { box.innerHTML = `<div class="box-head"><h2>💡 Today's thought</h2><button type="button" class="link-btn" id="quote-next">Another one ↻</button></div><p class="quote" id="quote"></p>`; const draw = () => { box.querySelector('p').textContent = THOUGHTS[thought]; }; box.querySelector('button').onclick = () => { thought = (thought + 1) % THOUGHTS.length; draw(); }; return { draw }; };
  run(savedTimer());
})();
