// World Watch: the page itself. The parts (Today, Explore, History, Quiz, Layers), what's on the globe, links and saved things.
'use strict';
const $ = id => document.getElementById(id);
// Saved data that's missing, broken or the wrong kind of thing (say, a word where a list should be) counts as not saved, so the page never gets stuck on it
const fits = (v, d) => v != null && (d == null || (Array.isArray(d) ? Array.isArray(v) : typeof v === typeof d && !Array.isArray(v) && (typeof d !== 'number' || Number.isFinite(v))));
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return fits(v, d) ? v : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
// ✏️ EDIT: which layers a new visitor sees first
const DEFAULT_LAYERS = { borders: true, night: true, news: true, conflicts: false, warnews: false, quakes: true, events: true, iss: true, radar: false, flights: false, battles: false };
const saved = store.get('worldwatch', {}), more = store.get('worldwatch-2', {});
const S = { base: 'dark', tab: 'today', era: 'all', newsCat: 'all', layersOpen: true, ...saved, layers: { ...DEFAULT_LAYERS, ...(fits(saved.layers, {}) ? saved.layers : {}) } };
const M = { mode: 'globe', names: true, km: true, places: [], clocks: [], met: false, ...more };   // the newer settings live in their own box
const okPlace = p => p && typeof p.name === 'string' && Array.isArray(p.at) && Number.isFinite(p.at[0]) && Number.isFinite(p.at[1]) && Math.abs(p.at[0]) <= 90;
M.places = Array.isArray(M.places) ? M.places.filter(okPlace).slice(0, 60) : []; M.clocks = Array.isArray(M.clocks) ? M.clocks.filter(c => c && typeof c.name === 'string' && typeof c.tz === 'string').slice(0, 24) : [];
M.mode = 'globe';   // every visit starts on the globe
if (!more.met) S.tab = 'today'; if (typeof ERAS[S.era] === 'undefined') S.era = 'all';
const save = () => { store.set('worldwatch', S); store.set('worldwatch-2', { ...M, met: true }); };
const calm = () => GS.calm(), upright = () => matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const km = d => { const v = M.km ? d : d / 1.609344; return `${v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US')} ${M.km ? 'km' : 'miles'}`; };
const people = p => !p ? 'Nobody lives there for good' : p >= 1 ? `about ${p >= 100 ? Math.round(p).toLocaleString('en-US') : p} million` : `about ${Math.round(p * 1e6).toLocaleString('en-US')}`;
const land = cc => Lands.by[cc], short = c => c.name.replace(/^The /, ''), timeIn = (tz, d = new Date()) => { try { return d.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
const where = (lat, lon) => { const cc = Globe.ready && Globe.nearLand(lat, lon); return cc && land(cc) ? short(land(cc)) : Geo.ocean(lat, lon); };
const need = (f => name => f[name] = f[name] || new Promise((ok, no) => { const css = name.endsWith('.css'), e = document.createElement(css ? 'link' : 'script'); if (css) e.rel = 'stylesheet'; e[css ? 'href' : 'src'] = name; e.onload = ok; e.onerror = () => { delete f[name]; e.remove(); no(new Error("Couldn't load a part of this page")); }; document.head.append(e); }))({});
let flags = null; const needFlags = () => flags ? Promise.resolve(flags) : getJSON('../games/quizberry/flags.json').then(j => flags = j);
const flagSVG = cc => { const f = flags && flags[cc]; return f ? `<svg viewBox="${f[0]}" aria-hidden="true">${f[1]}</svg>` : ''; };
async function showFlags(root) { const l = [...root.querySelectorAll('[data-flag]')]; if (!l.length) return; try { await needFlags(); } catch (e) { return; } l.forEach(x => { x.innerHTML = flagSVG(x.dataset.flag); }); }

// ---- the parts of the page. Those that aren't needed at once are only loaded when you open them ----
const SEC = {}, FILES = { history: ['past.js', 'history.js'], quiz: ['past.js', 'quiz.js'], tools: ['tools.js'] };
let sec = null, onTap = null, opening = 0, extra = [];
async function go(name, arg) {
  const id = ++opening; if (FILES[name] && !SEC[name]) { try { for (const f of FILES[name]) await need(f); } catch (e) { GS.toast('📡 This part couldn\'t load. Check your internet and try again.'); return; } if (id !== opening) return; }
  if (sec && SEC[sec] && SEC[sec].close) SEC[sec].close(); sec = name; onTap = null; extra = [];
  Object.assign(Globe, { ghost: null, marks: {}, sel: null, labels: M.names, plain: false, busy: false, when: null, onCarry: null, onDrop: null, pin: null, night: S.layers.night }); $('ask').hidden = $('time').hidden = true; $('panel').scrollTop = 0;
  document.querySelectorAll('#nav button').forEach(b => { const on = b.dataset.go === (name === 'tools' ? 'explore' : name); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  SEC[name].open($('panel'), arg); if (!SEC[name].sheet) sheet('half'); pins(); Globe.draw();
}
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; GS.sfx('click'); if (sec === b.dataset.go && upright() && sheetAt !== 'half') return sheet('half'); go(b.dataset.go); });
const ask = html => { $('ask').hidden = !html; $('ask').innerHTML = html ? `<div>${html}</div>` : ''; roomy(); };

// ---- the sheet on upright phones ----
let sheetAt = 'half', sheetPx = 0;
function sheet(at) { sheetAt = at; const H = $('stage').clientHeight; sheetPx = { peek: 84, low: Math.round(H * .34), half: Math.round(H * .47), tall: Math.round(H * .68), full: H - 34 }[at] || 0; document.body.style.setProperty('--sheet', sheetPx + 'px'); roomy(); }
function roomy() { const up = upright(), t = $('time').hidden ? 0 : $('time').offsetHeight + 14; Globe.room({ t: $('ask').hidden ? (up ? 6 : 10) : Math.min($('ask').offsetHeight + 16, $('stage').clientHeight < 420 ? 58 : 150), b: t + (up ? Math.min(sheetPx, $('stage').clientHeight * .5) + 6 : t ? 0 : 14), l: 6, r: up ? 6 : 54 }); }
addEventListener('resize', () => sheet(sheetAt));
{ let y0 = 0, h0 = 0, y1 = 0, down = false; const g = $('grab');
  g.addEventListener('pointerdown', e => { down = true; y0 = y1 = e.clientY; h0 = $('side').offsetHeight; g.setPointerCapture(e.pointerId); $('side').style.transition = 'none'; });
  g.addEventListener('pointermove', e => { if (!down) return; y1 = e.clientY; document.body.style.setProperty('--sheet', Math.max(60, Math.min($('stage').clientHeight - 30, h0 + y0 - y1)) + 'px'); });
  const up = () => { if (!down) return; down = false; $('side').style.transition = ''; const d = y0 - y1, all = ['peek', 'half', 'full'], i = Math.max(0, all.indexOf(sheetAt === 'low' ? 'half' : sheetAt)); sheet(Math.abs(d) < 8 ? (sheetAt === 'half' ? 'full' : 'half') : all[Math.max(0, Math.min(2, i + Math.sign(d)))]); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sheet(sheetAt === 'half' ? 'full' : 'half'); } }); }

// ---- what lies on the globe ----
const EV_COLOR = { wildfires: '#e8590c', severeStorms: '#1971c2', volcanoes: '#c92a2a', seaLakeIce: '#1098ad', floods: '#1864ab' }, CAT_BG = { conflict: '#a61e1e', disaster: '#c2570c', intl: '#1c6dd0', politics: '#5b4bd6', law: '#7d3fc4', business: '#8a6500', science: '#0b7a5b', health: '#2b7a2b', arts: '#b8237f', sports: '#0b7285' };
function pins() {
  const p = [], y = S.layers; Globe.lines = [];
  if (sec === 'quiz' || sec === 'history' || (sec === 'tools' && SEC.tools.clean)) { Globe.pins = extra; Globe.stripes = {}; if (sec !== 'quiz' && SEC[sec].lines) Globe.lines = SEC[sec].lines(); Globe.draw(); return; }
  if (y.warnews) warSpots.slice().sort((a, b) => b.count - a.count).slice(0, 60).forEach((s, i) => p.push({ kind: 'dot', lat: s.ll[0], lon: s.ll[1], color: '#c92a2a', r: Math.min(11, 3 + Math.sqrt(s.count)), id: 'w' + i, open: () => showItem(warItem(s)) }));
  if (y.quakes) quakes.forEach(q => p.push({ kind: 'ring', lat: q.ll[0], lon: q.ll[1], color: q.mag >= 6 ? '#c026b5' : q.mag >= 5 ? '#e03131' : q.mag >= 4 ? '#f08c00' : '#fcc419', r: 2.5 + Math.pow(Math.max(q.mag, 0), 1.6) * .55, top: q.mag, pulse: q.mag >= 4.5 && Date.now() - q.time < 6 * 36e5, id: 'q' + q.id, open: () => showItem(quakeItem(q)) }));
  if (y.events) events.forEach(e => { const small = e.cat === 'wildfires' || e.cat === 'seaLakeIce'; p.push({ kind: small ? 'dot' : 'block', r: 3.6, size: 22, icon: EV_ICON[e.cat] || '⚠', lat: e.ll[0], lon: e.ll[1], color: EV_COLOR[e.cat] || '#c2570c', top: small ? 0 : 3, id: 'e' + e.id, open: () => showItem(eventItem(e)) }); });
  if (y.news) { const seen = {}; news.forEach(s => { if (!s.ll) return; const k = s.ll.map(v => v.toFixed(0)).join(); if (seen[k]) return; seen[k] = 1; p.push({ kind: 'block', icon: CAT[s.cat].emoji, lat: s.ll[0], lon: s.ll[1], color: CAT_BG[s.cat], top: s.cat === 'conflict' ? 4 : 5, id: 'n' + s.id, open: () => showItem(newsItem(s)) }); }); }
  if (y.battles) battlesInEra().forEach(b => p.push({ kind: 'block', size: 20, icon: '⚔', lat: b.ll[0], lon: b.ll[1], color: '#8a6b2f', top: 2, id: 'b' + b.name, open: () => showItem(battleItem(b)) }));
  if (y.iss && iss) { p.push({ kind: 'block', size: 28, icon: '🛰', lat: iss.latitude, lon: iss.longitude, color: '#1557ff', top: 9, id: 'iss', open: () => showItem(issItem()) }); if (issTrack.length) Globe.lines.push({ pts: issTrack, color: '#9cc2ff', dash: [6, 6], width: 2 }); }
  M.places.forEach((q, i) => p.push({ kind: 'block', size: 22, icon: '⭐', ink: '#33260a', lat: q.at[0], lon: q.at[1], color: '#ffc93c', top: 8, id: 'p' + i, open: () => openPlace(q) }));
  Globe.pins = [...p, ...extra]; Globe.stripes = {}; if (y.conflicts) Object.keys(conflictByCountry).forEach(n => { const l = Lands.byMap[n]; if (l) Globe.stripes[l.cc] = LEVELS[worstLevel(n)].color; });
  Globe.night = y.night; Globe.borders = y.borders; if (Globe.pin) Globe.pin = Globe.pins.find(x => x.id === Globe.pin.id) || Globe.pin; Globe.draw();
}
function paint(k) { if (window.Flat && Flat.PAINT[k]) Flat.PAINT[k](); pins(); if (sec === 'today' && S.tab === 'today' && !tour) renderTab(); }

// ---- one thing that happened: the same shape for everything, so lists, pins and the flight through the day can all use it ----
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const quakeItem = q => ({ id: 'q' + q.id, icon: '🌍', color: '#e03131', title: `Earthquake of ${q.mag.toFixed(1)}`, sub: `${q.place || 'Somewhere'} · ${ago(q.time)}`, ll: q.ll, z: 2.6, more: `<p>${q.depth != null ? `It started about ${Math.round(q.depth)} km down. ` : ''}${q.mag >= 7 ? 'Quakes this strong happen about 15 times a year.' : q.mag >= 6 ? 'About 130 quakes a year are this strong or stronger.' : q.mag >= 5 ? 'People close by feel a quake like this clearly.' : 'A quake like this is mostly just a short shake.'}${q.tsunami ? ' A tsunami notice was put out for it.' : ''}</p>`, src: [q.url, 'U.S. Geological Survey'] });
const eventItem = e => ({ id: 'e' + e.id, icon: EV_ICON[e.cat] || '⚠', color: EV_COLOR[e.cat] || '#c2570c', title: e.title, sub: `${e.catTitle}${e.time ? ' · ' + ago(e.time) : ''}`, ll: e.ll, z: 2.8, more: e.mag ? `<p>Measured: ${esc(e.mag)} ${esc(e.unit || '')}</p>` : '', src: [e.link || 'https://eonet.gsfc.nasa.gov/', 'NASA EONET'] });
const newsItem = s => ({ id: 'n' + s.id, icon: CAT[s.cat].emoji, color: CAT_BG[s.cat], title: s.topic ? s.topic.split(' › ').pop() : cap1(CAT[s.cat].short.toLowerCase()), sub: `${s.place || ''} · ${fmtDay(s.date)}`, ll: s.ll, z: 2.6, more: `<p>${esc(s.text)}</p><div class="meta">${s.sources.slice(0, 4).map(x => link(x.href, x.label)).join('')}</div>`, src: [dayUrl(s.date), 'Wikipedia Current events'] });
const warItem = s => ({ id: '', icon: '💥', color: '#a61e1e', title: s.name, sub: `${s.count} report${s.count === 1 ? '' : 's'} about fighting in the last day`, ll: s.ll, z: 3, more: `<ul>${s.items.map(i => `<li>${link(i.url, i.title)}</li>`).join('')}</ul>`, src: ['https://www.gdeltproject.org/', 'GDELT Project'] });
const battleItem = b => ({ id: 'b' + b.name, icon: '⚔', color: '#8a6b2f', title: b.name, sub: `${yearStr(b.year)} · ${b.war}`, ll: b.ll, z: 3.4, more: `<p>${esc(b.fact)}</p>`, src: ['https://en.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(b.name), 'Read more on Wikipedia'] });
const issItem = () => ({ id: 'iss', icon: '🛰', color: '#1557ff', title: `The space station is over ${where(iss.latitude, iss.longitude)}`, sub: 'Right now', ll: [iss.latitude, iss.longitude], z: 1.7, more: `<p>It flies about ${Math.round(iss.altitude)} km up at ${Math.round(iss.velocity).toLocaleString('en-US')} km/h and goes around the Earth in about 92 minutes. It's in ${iss.visibility === 'daylight' ? 'sunlight' : 'the shadow of the Earth'} right now.</p>`, src: ['https://wheretheiss.at/', 'Where the ISS at?'] });
// These don't need the internet: worked out from the date
function always() {
  const d = Geo.day(), now = new Date(), sun = Geo.sun(now), big = Lands.list.filter(c => c.map && c.level <= 4), c = big[(d * 37 + 11) % big.length], out = [], over = where(sun[0], sun[1]), n = Geo.daylight(60, now), m = Geo.moon(now);
  if (window.Past) { const e = Past.today(now); if (e) out.push(e); }
  out.push({ id: 'land', icon: '🗺', cc: c.cc, color: '#17794a', title: `Country of the day: ${c.name}`, sub: c.fact, ll: Globe.ready ? Globe.middle(c.cc) : c.at, z: Globe.zoomFor(c.cc), more: '', act: ['Everything about it', () => showLand(c.cc)] });
  out.push({ id: 'sun', icon: '☀', color: '#b45f06', title: `The sun is straight above ${over}`, sub: `Noon there, right now`, ll: sun, z: 1.2, more: `<p>Halfway up north (60°, like Oslo or Helsinki) today has ${n.toFixed(1)} hours of daylight. As far south it's ${Geo.daylight(-60, now).toFixed(1)} hours.</p>`, act: ['Move the sun yourself', () => go('tools', 'sun')] });
  out.push({ id: 'moon', icon: '🌙', color: '#4a4fb5', title: `Moon tonight: ${Geo.moonName(m).toLowerCase()}`, sub: `${Math.round((1 - Math.cos(m * 2 * Math.PI)) * 50)}% of it is lit`, ll: null, more: '<p>Everybody on Earth sees the same phase of the moon. In the south it just looks upside down.</p>' });
  return out;
}
function dayList() {   // ✏️ EDIT: how many news stories the list of the day has at most
  const STORIES = 5, out = [], t = Date.now(), seen = {}, bigQ = quakes.filter(q => t - q.time < 864e5).sort((a, b) => b.mag - a.mag)[0];
  const order = ['disaster', 'science', 'intl', 'sports', 'politics', 'conflict', 'arts', 'health', 'business', 'law']; news.filter(s => s.ll).sort((a, b) => b.date - a.date || order.indexOf(a.cat) - order.indexOf(b.cat)).forEach(s => { if (out.length < STORIES && !seen[s.cat]) { seen[s.cat] = 1; out.push(newsItem(s)); } });
  if (bigQ) { const i = quakeItem(bigQ); i.title = `Strongest earthquake: ${bigQ.mag.toFixed(1)}`; i.more += `<p>${quakes.length} quakes of 2.5 or more were measured in 24 hours. That's a normal day for the Earth.</p>`; out.splice(1, 0, i); }
  const storm = events.filter(e => e.cat === 'severeStorms').sort((a, b) => b.time - a.time)[0], volcano = events.filter(e => e.cat === 'volcanoes').sort((a, b) => b.time - a.time)[0]; if (storm) out.push(eventItem(storm)); if (volcano) out.push(eventItem(volcano)); if (iss) out.push(issItem());
  return out;
}
const row = (i, k) => `<button class="it" data-day="${k}" style="--c:${i.color}"><i aria-hidden="true"${i.cc ? ` data-flag="${i.cc}"` : ''}>${i.icon}</i><b>${esc(i.title)}</b><small>${esc(i.sub || '')}</small></button>`;
let dayItems = [];
function drawToday(body) {
  const live = dayList(), own = always(), off = ['news', 'quakes', 'events', 'iss'].filter(k => status[k] && status[k].state === 'error'), busy = ['news', 'quakes', 'events'].some(k => !status[k] || status[k].state === 'loading'); dayItems = [...live, ...own];
  body.innerHTML = `<h2>${live.length ? 'The last 24 hours' : 'Today on Earth'}</h2><p class="lead">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}. Tap something, or fly to all of it.</p>
    <button class="btn gold wide-key" id="play-day">▶ Fly through ${live.length ? 'the day' : 'today'} <small>${dayItems.length} stops</small></button>
    ${off.length ? `<div class="empty"><b>${off.length > 3 ? 'The live services don\'t answer right now.' : `No answer from: ${off.map(k => FEED_INFO[k][0].replace(/^\S+\s/, '').toLowerCase()).join(', ')}.`}</b>We ask again every minute. Everything else on this page works without them.</div><br>` : ''}
    <div class="list">${live.map((x, i) => row(x, i)).join('')}</div>${busy && !live.length && !off.length ? '<p class="note">⏳ Asking for news, earthquakes and storms…</p>' : ''}
    <h3>${live.length ? 'Also today' : 'Look at this'}</h3><div class="list">${own.map((x, i) => row(x, live.length + i)).join('')}<button class="it" id="day-quiz" style="--c:#8a6500"><i aria-hidden="true">🎯</i><b>Quiz of the day</b><small>Ten questions, the same for everybody today</small></button></div>`;
  showFlags(body);
}
SEC.today = { open(p) { p.innerHTML = `<div class="tabs" id="tabs" role="group" aria-label="What to read"></div><p class="note" id="ticker" hidden></p><div id="tab-body"></div>`; renderTabs(); renderTab(); renderTicker(); }, close() { tour = null; clearTimeout(tourT); } };

// ---- the flight through the day ----
let tour = null, tourT = 0, tourTurn = 0;
function startTour(list, i = 0, play = !calm()) { tour = { list, i, play, all: list.length > 1 }; stopTour(i); }
async function stopTour(i) {
  const t = tour; if (!t) return; clearTimeout(tourT); t.i = i; const x = t.list[i], id = ++tourTurn, T = 5200 + (x.title + (x.sub || '') + x.more.replace(/<[^>]*>/g, '')).length * 38;
  $('panel').innerHTML = `${t.all ? `<div class="tour-bar ${t.play ? '' : 'still'}" style="--t:${T}ms" aria-hidden="true">${t.list.map((_, k) => `<i class="${k < i ? 'past' : k === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}<div class="it" style="--c:${x.color};box-shadow:none;cursor:default"><i aria-hidden="true"${x.cc ? ` data-flag="${x.cc}"` : ''}>${x.icon}</i><b>${esc(x.title)}</b><small>${esc(x.sub || '')}</small></div>${x.more}
    ${x.act ? `<button class="btn" id="t-act">${x.act[0]}</button>` : ''}${x.src ? `<p class="note">From ${link(x.src[0], x.src[1])}</p>` : ''}
    <div class="tour-keys">${t.all ? `<button class="btn" id="t-prev" aria-label="Back" ${i ? '' : 'disabled'}>◀</button><button class="btn" id="t-play" aria-label="${t.play ? 'Pause' : 'Play'}">${t.play ? '⏸' : '▶'}</button><button class="btn primary" id="t-next">${i < t.list.length - 1 ? 'Next' : 'Done'}</button>` : ''}<button class="btn" id="t-end">✕ ${t.all ? 'Stop' : 'Close'}</button></div>`;
  $('panel').scrollTop = 0; showFlags($('panel')); if (sheetAt === 'peek' || sheetAt === 'full') sheet('half'); GS.say(`${x.title}. ${x.sub || ''}`); if (x.act) $('t-act').onclick = x.act[1];
  extra = []; Globe.marks = {}; Globe.sel = null; if (x.cc) { Globe.marks[x.cc] = '#ffc93c'; Globe.sel = x.cc; } pins(); if (x.ll) { let p = Globe.pins.find(q => q.id === x.id && x.id); if (!p && !x.cc) { p = { kind: 'block', icon: x.icon, color: x.color, lat: x.ll[0], lon: x.ll[1], top: 10, id: x.id || 'x' }; extra = [p]; pins(); } Globe.pin = p || null; }
  if (x.ll) await look(x.ll, x.z || 2.2); if (t.play && t.all && tour === t && id === tourTurn) tourT = setTimeout(() => { if (document.hidden) { t.play = false; stopTour(i); } else if (i < t.list.length - 1) stopTour(i + 1); else endTour(true); }, T);
}
function endTour(done) { const all = tour && tour.all; tour = null; clearTimeout(tourT); tourTurn++; Globe.marks = {}; Globe.sel = Globe.pin = null; extra = []; if (done && all) { GS.result('world-watch-day', 1); GS.sfx('win'); GS.toast('🎉 That was today. See you tomorrow!'); if (!Globe.off) Globe.fly(Globe.lat * .5, Globe.lon, 1); } go('today'); }
const showItem = x => { if (sec !== 'today') go('today'); startTour([x], 0, false); };
const look = (ll, z) => M.mode === 'flat' && window.Flat ? (Flat.fly(ll, z * 1.9 + 1), Promise.resolve(true)) : Globe.fly(ll[0], ll[1], z);
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || sec !== 'today') return; const t = tour;
  if (b.id === 'play-day') { GS.sfx('click'); return startTour(dayItems); } if (b.id === 'day-quiz') return go('quiz', 'daily'); if (b.dataset.day) { const x = dayItems[+b.dataset.day]; if (x) { startTour([x], 0, false); } return; }
  if (t) { if (b.id === 't-next') return t.i < t.list.length - 1 ? stopTour(t.i + 1) : endTour(true); if (b.id === 't-prev') return stopTour(Math.max(0, t.i - 1)); if (b.id === 't-play') { t.play = !t.play; return stopTour(t.i); } if (b.id === 't-end') return endTour(); }
  if (b.dataset.tab) { S.tab = b.dataset.tab; save(); renderTabs(); renderTab(); const lazy = { tech: 'tech', space: 'space', markets: 'markets', conflicts: 'conflicts' }[S.tab]; if (lazy && !status[lazy]) runFeed(lazy); if (S.tab === 'conflicts' && !status.warnews) runFeed('warnews'); return; }
  tabClick(b);
});
const TABS = [['today', 'Today'], ['news', '📰 News'], ['conflicts', '⚔ Conflicts'], ['disasters', '🌋 Nature'], ['tv', '📺 Live TV'], ['space', '🚀 Space'], ['tech', '💻 Tech'], ['markets', '📈 Money'], ['history', '🏰 Battles'], ['status', '📡 Sources']];
if (!TABS.some(t => t[0] === S.tab)) S.tab = 'today';
function renderTabs() { const el = $('tabs'); if (!el) return; const n = { news: news.length, disasters: quakes.filter(q => q.mag >= 4.5).length + events.length }, x = el.scrollLeft, at = el.contains(document.activeElement); el.innerHTML = TABS.map(([k, name]) => `<button data-tab="${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${name}${n[k] ? `<span class="n">${n[k]}</span>` : ''}</button>`).join(''); el.scrollLeft = x; if (at) el.querySelector('.on').focus({ preventScroll: true }); }

// ---- which service is awake? ----
const status = {};
function setStatus(k, state, msg = '', count = null) {
  status[k] = { state, msg, count, at: Date.now() }; if (sec === 'layers') renderLayers(); if (sec !== 'today' || tour) return; renderTabs(); if (k === 'news') renderTicker();
  const mine = { today: ['news', 'quakes', 'events', 'iss'], news: ['news'], conflicts: ['news', 'warnews', 'conflicts'], disasters: ['quakes', 'events', 'news'], space: ['iss', 'space'] }[S.tab] || [S.tab]; if (S.tab === 'status' || mine.includes(k)) renderTab();
}
const countryPt = n => n === 'Russia' ? [55.75, 37.62] : Lands.byMap[n] ? Globe.middle(Lands.byMap[n].cc) : null;
let landsPromise = null;
function loadCountries() { return landsPromise = landsPromise || getJSON('../lib/countries-110m.json', 20000).then(t => { Globe.setLand(t); COUNTRY_INDEX = {}; t.objects.countries.geometries.forEach(g => { COUNTRY_INDEX[norm(g.properties.name)] = g.properties.name; }); for (const [k, v] of Object.entries(ALIASES)) COUNTRY_INDEX[norm(k)] = v; setStatus('borders', 'ok', '', 177); }).catch(e => { landsPromise = null; setStatus('borders', 'error', friendlyError(e)); throw e; }); }

// ---- layers ----
const LAYERS = [['quakes', '🌍', '#e03131', 'Earthquakes', 'Every quake of 2.5 or more in the last 24 hours. A bigger circle is a stronger quake.'], ['events', '🔥', '#e8590c', 'Fires, storms, volcanoes', 'What NASA\'s satellites see right now.'], ['news', '📰', '#1c6dd0', 'World news', 'Stories of the last three days, pinned to where they happened.'], ['iss', '🛰', '#1557ff', 'Space station', 'Where it is right now, and its path.'], ['night', '🌙', '#4a4fb5', 'Day and night', 'The dark side has night. The small lights are big cities.'], ['borders', '🗺', '#17794a', 'Borders', 'Lines between countries. They have dashes where people don\'t agree.'],
  ['conflicts', '⚔', '#a61e1e', 'Ongoing conflicts', 'Countries with a war or armed conflict get stripes. From Wikipedia\'s list.'], ['warnews', '💥', '#a61e1e', 'Reports about fighting', 'Places that many news reports mention today.'], ['battles', '🏰', '#8a6b2f', 'Famous battles', '61 battles from the history books.'], ['radar', '🌧', '#1971c2', 'Rain radar', 'Where it rains or snows. On the detailed map.'], ['flights', '✈', '#0b7285', 'Planes', 'Planes in the air. On the detailed map, when you zoom in.']];
const SETS = { Calm: ['night', 'borders'], Nature: ['quakes', 'events', 'iss', 'night', 'borders'], News: ['news', 'conflicts', 'night', 'borders'], All: LAYERS.map(l => l[0]).filter(k => k !== 'radar' && k !== 'flights') };
function renderLayers() {
  const p = $('panel'), at = p.contains(document.activeElement) && document.activeElement.dataset.layer, y = p.scrollTop;
  p.innerHTML = `<h2>What's on the globe?</h2><p class="lead">Pick a set, or switch things on one by one.</p><div class="chips" style="margin-top:12px">${Object.keys(SETS).map(k => `<button data-set="${k}">${k}</button>`).join('')}</div>${LAYERS.map(([k, ic, c, name, what]) => { const st = status[k === 'battles' ? '' : k], bad = st && st.state === 'error'; return `<label class="lay" style="--c:${c}"><i aria-hidden="true">${ic}</i><span><b>${name}${st && st.count ? ` (${st.count})` : ''}</b><small class="${bad ? 'err' : ''}">${bad ? `No answer right now (${esc(st.msg)}). We ask again every minute.` : what}</small></span><input type="checkbox" data-layer="${k}" ${S.layers[k] ? 'checked' : ''}></label>`; }).join('')}
    <label class="lay" style="--c:#5b4bd6"><i aria-hidden="true">🔤</i><span><b>Country names</b><small>Written on the globe when there's room.</small></span><input type="checkbox" data-layer="names" ${M.names ? 'checked' : ''}></label>
    <h3>Detailed map</h3><p class="note">The detailed map goes down to streets. It loads its pictures from the internet.</p><div class="chips" style="margin-top:8px">${[['dark', 'Dark'], ['satellite', 'Satellite'], ['streets', 'Streets']].map(([k, n]) => `<button data-base="${k}" class="${S.base === k && M.mode === 'flat' ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  p.scrollTop = y; if (at) { const s = p.querySelector(`[data-layer="${at}"]`); if (s) s.focus({ preventScroll: true }); }
}
SEC.layers = { open: renderLayers };
$('panel').addEventListener('change', e => { const k = e.target.dataset.layer; if (!k) return; if (k === 'names') { M.names = Globe.labels = e.target.checked; save(); Globe.draw(); return; } S.layers[k] = e.target.checked; layersNow(k); });
function layersNow(k) { save(); pins(); if (window.Flat) Flat.layers(); const f = { radar: 'radar', flights: 'flights', conflicts: 'conflicts', warnews: 'warnews' }; if (k && f[k] && S.layers[k]) { if (k === 'radar' || k === 'flights') setMode('flat'); if (k !== 'flights') runFeed(f[k]); } renderLayers(); }
$('panel').addEventListener('click', e => { if (sec !== 'layers') return; const s = e.target.closest('[data-set]'), b = e.target.closest('[data-base]'); if (s) { GS.sfx('click'); LAYERS.forEach(l => { S.layers[l[0]] = SETS[s.dataset.set].includes(l[0]); }); layersNow(); GS.toast(`${s.dataset.set}: ${s.dataset.set === 'Calm' ? 'just the Earth' : 'switched on'}`); } if (b) { S.base = b.dataset.base; save(); setMode('flat').then(() => { if (window.Flat) Flat.base(S.base); renderLayers(); }); } });

// ---- the detailed map (only loaded when somebody wants it) ----
async function setMode(m, view) {
  if (m === 'flat') {
    try { await Promise.all([need('../lib/leaflet.css'), need('../lib/leaflet.js'), need('../lib/topojson-client.min.js')]); $('map').hidden = false; Globe.off = true; $('globe').hidden = $('pins').hidden = true; await need('flat.js'); Flat.show(view || [Globe.lat, Globe.lon, Math.max(2, Math.log2(Globe.R * 2 * Math.PI / 256) || 2)]); }
    catch (e) { console.warn(e); $('map').hidden = true; m = 'globe'; GS.toast('📡 The detailed map couldn\'t load. The globe is still here.'); }
  }
  if (m === 'globe') { if (window.Flat && M.mode === 'flat') { const v = Flat.view(); Globe.setView(v[0], v[1], Math.max(1, Math.min(14, Math.pow(2, v[2]) * 256 / (2 * Math.PI) / (Globe.R / Globe.z || 200)))); history.replaceState(null, '', location.pathname + location.search); } $('map').hidden = true; Globe.off = false; $('globe').hidden = $('pins').hidden = false; Globe.draw(); }
  M.mode = m; $('k-mode').innerHTML = m === 'flat' ? '<b>🌐</b><small>Globe</small>' : '<b>🗺</b><small>Map</small>'; $('k-mode').setAttribute('aria-label', m === 'flat' ? 'Back to the globe' : 'Detailed map'); pins();
}
const onGlobe = async () => { if (M.mode === 'flat') await setMode('globe'); };
$('k-mode').onclick = () => { GS.sfx('click'); if (M.mode === 'globe' && (sec === 'quiz' || sec === 'history' || sec === 'tools')) go('explore'); setMode(M.mode === 'flat' ? 'globe' : 'flat'); };
$('k-in').onclick = () => M.mode === 'flat' ? Flat.zoom(1) : Globe.fly(Globe.lat, Globe.lon, Math.min(16, Globe.z * 1.7), 300); $('k-out').onclick = () => M.mode === 'flat' ? Flat.zoom(-1) : Globe.fly(Globe.lat, Globe.lon, Math.max(.8, Globe.z / 1.7), 300); $('k-find').onclick = () => go('explore', 'find');
Globe.onTap = hit => { if (onTap) return onTap(hit); if (hit.pin && hit.pin.open) { GS.sfx('click'); return hit.pin.open(); } if (hit.cc && land(hit.cc)) { GS.sfx('click'); showLand(hit.cc, hit.ll); } };
function nowLine() { const s = Geo.sun(Date.now()), near = lon => [...Lands.cities, ...Lands.capitals].filter(c => land(c.cc).level <= 2).reduce((a, b) => Math.abs(Geo.wrap(b.at[1] - lon)) < Math.abs(Geo.wrap(a.at[1] - lon)) ? b : a).name; $('now').textContent = `It's noon in ${near(s[1])}, midnight in ${near(s[1] + 180)}`; }

// ---- links, keys, start ----
function shareLink() { const u = location.origin + location.pathname, r = v => +v.toFixed(2); if (M.mode === 'flat') return location.href; const h = SEC[sec] && SEC[sec].link && SEC[sec].link(); return u + (h || `#globe=${r(Globe.lat)},${r(Globe.lon)},${r(Globe.z)}`); }
$('share-btn').onclick = () => GS.copyLink(shareLink());
const toggleFS = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); $('fs-btn').onclick = toggleFS; if (!document.documentElement.requestFullscreen) $('fs-btn').hidden = true;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape') { if (tour) return endTour(); if (sec !== 'today' && !document.querySelector('.leaflet-popup, dialog[open]')) return go('today'); }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return; const k = e.key.toLowerCase(), i = '12345'.indexOf(k); if (k === 'f') toggleFS(); if (k === 'l') go('layers'); if (k === 'm') $('k-mode').click(); if (k === '/') { e.preventDefault(); go('explore', 'find'); }
  if (i >= 0 && k && sec !== 'quiz') go(['today', 'explore', 'history', 'quiz', 'layers'][i]); if ((k === ' ' || k === 'p') && tour && tour.all && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); $('t-play').click(); }
});
function fromLink() {   // #lat,lon,zoom is the old link to the detailed map; #name=… are the newer ones
  const h = location.hash.slice(1), flat = h.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/), n = h.match(/^(\w+)=([\w.,-]{1,60})$/);
  if (flat && Math.abs(+flat[1]) <= 90) { setMode('flat', [+flat[1], +flat[2], Math.min(18, Math.max(2, +flat[3]))]); return true; } if (!n) return false;
  if (n[1] === 'globe') { const v = n[2].split(',').map(Number); if (v.length === 3 && v.every(Number.isFinite)) { Globe.setView(...v); return true; } } if (n[1] === 'land' && land(n[2])) { showLand(n[2]); return true; } if (n[1] === 'quiz') { go('quiz', n[2]); return true; } if (n[1] === 'event') { go('history', n[2]); return true; } return false;
}
