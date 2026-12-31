// World Watch: Explore. Find a place, read about a country, keep places, jump somewhere at random.
'use strict';
// ✏️ EDIT: places for "Somewhere surprising": name|lat,lon|one line about it
const WONDERS = `Salar de Uyuni, Bolivia|-20.13,-67.49|The largest salt flat on Earth. After rain it turns into a giant mirror.
Lake Baikal, Russia|53.5,108.2|The deepest lake in the world. It holds about a fifth of all fresh water that isn't frozen.
Victoria Falls|-17.92,25.86|People nearby call it Mosi-oa-Tunya, the smoke that thunders. It lies between Zambia and Zimbabwe.
Socotra, Yemen|12.46,53.82|An island where dragon blood trees look like umbrellas. Many of its plants grow nowhere else.
Machu Picchu, Peru|-13.16,-72.55|The Inca built this town high in the mountains around 1450.
Great Barrier Reef, Australia|-18.29,147.7|The largest coral reef system on Earth, more than 2,000 km long.
Mount Everest|27.99,86.93|The highest point above the sea: about 8,849 meters.
Challenger Deep|11.37,142.59|The deepest known spot of the sea, almost 11 km down.
Death Valley, USA|36.46,-116.87|One of the hottest places on Earth, and it lies below the level of the sea.
Pamukkale, Turkey|37.92,29.12|Warm water has built white terraces out of stone here.
Giant's Causeway, Northern Ireland|55.24,-6.51|About 40,000 stone columns, most of them with six sides, left by a volcano.
Uluru, Australia|-25.34,131.04|A huge red rock in the desert, holy to the Anangu people.
Galápagos Islands, Ecuador|-0.67,-90.55|Giant tortoises live here. The animals helped Charles Darwin with his ideas about evolution.
Angkor Wat, Cambodia|13.41,103.87|One of the largest religious buildings in the world, from the 12th century.
Petra, Jordan|30.33,35.44|A city cut into pink rock more than 2,000 years ago.
Easter Island, Chile|-27.12,-109.35|Almost 900 stone figures stand on one of the loneliest islands people live on.
Svalbard Global Seed Vault|78.24,15.49|Deep in a cold mountain, seeds from all over the world are kept safe.
Lake Hillier, Australia|-34.09,123.2|A lake as pink as strawberry milk.
Danakil Depression, Ethiopia|14.24,40.3|One of the hottest and lowest places, with yellow and green hot springs.
Iguazu Falls|-25.69,-54.44|About 275 waterfalls next to each other, between Argentina and Brazil.
Mont-Saint-Michel, France|48.64,-1.51|At high tide the sea surrounds this village on a rock.
Timbuktu, Mali|16.77,-3.01|Once a rich city of trade and books at the edge of the Sahara.
Banaue Rice Terraces, Philippines|16.93,121.06|People built these steps into the mountains by hand, long ago.
Nazca Lines, Peru|-14.74,-75.13|Giant drawings in the desert that you only see well from above.
Hang Sơn Đoòng, Vietnam|17.46,106.29|The largest known cave. It has its own river and forest.
Point Nemo|-48.88,-123.39|The spot in the ocean farthest from any land. The nearest people are often those in the space station.
Null Island|0,0|There is no island, just a buoy: it's where 0° north meets 0° east.
Tristan da Cunha|-37.07,-12.31|The most remote island where people live. There's no airport.
Yellowstone, USA|44.46,-110.83|Old Faithful shoots hot water into the air many times a day.
Mount Fuji, Japan|35.36,138.73|The highest mountain in Japan is a volcano.
Mariana Islands|15.19,145.75|The tops of a mountain range that mostly lies under water.
Aral Sea|45.0,59.6|Once the fourth largest lake. It shrank because its rivers were used to water fields.
Ngorongoro Crater, Tanzania|-3.17,35.58|About 25,000 large animals live inside of this old volcano.
Zhangjiajie, China|29.32,110.43|Thin stone towers, hundreds of meters high, with trees on top.
Reykjavik, Iceland|64.15,-21.94|Hot water from the ground heats almost every house here.
Cappadocia, Turkey|38.64,34.83|People carved houses, churches and whole cities into soft rock.`.split('\n').map(l => { const [name, at, fact] = l.split('|'); return { name, at: at.split(',').map(Number), fact }; });
const like = (a, own) => { const c = Lands.list.filter(x => x.level <= 2 && x.cc !== own && x.area > 80 && Math.abs(Math.log(x.area / a)) < .6).sort((x, y) => Math.abs(Math.log(x.area / a)) - Math.abs(Math.log(y.area / a)))[0]; if (!a || !c) return ''; const r = a / c.area; return Math.abs(r - 1) < .12 ? `about as big as ${short(c)}` : r > 1 ? `${r.toFixed(1)} times as big as ${short(c)}` : `${Math.round(r * 100)}% of ${short(c)}`; };
const ahead = tz => { const d = Geo.offset(tz, Date.now()) + new Date().getTimezoneOffset(), h = Math.abs(d) / 60, t = Number.isInteger(h) ? h : h.toFixed(1); return !d ? 'the same time as yours' : `${t} h ${d > 0 ? 'ahead of' : 'behind'} you`; };
let openLand = null, openSpot = null;
const starKey = (name, at) => { const on = M.places.some(p => p.name === name); return `<button class="btn" data-star="${esc(name)}" data-at="${at}" aria-pressed="${on}">${on ? '⭐ Saved' : '⭐ Save'}</button>`; };
function closeTo(ll, cc, r = 700) {   // what happens near a place right now
  const out = [], push = (x, i) => out.push([i, x]); const n = Object.entries(COUNTRY_INDEX || {}).find(([, v]) => cc && Lands.byMap[v] && Lands.byMap[v].cc === cc);
  news.filter(s => s.ll && (cc ? Globe.pick(...s.ll) === cc : Geo.dist(ll, s.ll) < r)).slice(0, 4).forEach(s => push(s.text, newsItem(s))); quakes.filter(q => cc ? Globe.pick(...q.ll) === cc : Geo.dist(ll, q.ll) < r).slice(0, 2).forEach(q => push(`Earthquake of ${q.mag.toFixed(1)}, ${ago(q.time)}`, quakeItem(q))); events.filter(e => cc ? Globe.pick(...e.ll) === cc : Geo.dist(ll, e.ll) < r).slice(0, 2).forEach(e => push(e.title, eventItem(e)));
  if (n && conflictByCountry[n[1]]) out.push([null, `On Wikipedia's list of ongoing conflicts: ${conflictByCountry[n[1]].slice(0, 2).map(c => c.name).join(', ')}`]); return out;
}
let nearItems = [];
const nearHTML = l => { nearItems = l; return l.length ? `<h3>Going on now</h3><div class="list">${l.map(([i, t], k) => `<button class="it" ${i ? `data-near="${k}"` : 'disabled'} style="--c:${i ? i.color : '#a61e1e'}"><i aria-hidden="true">${i ? i.icon : '⚔'}</i><small style="grid-row:span 2;color:var(--text)">${esc(t.length > 150 ? t.slice(0, 150) + '…' : t)}</small></button>`).join('')}</div>` : ''; };
function showLand(cc, ll) {
  const inCrimea = ll && Geo.inside(Lands.CRIMEA.ring, ...ll) && (cc === 'RU' || cc === 'UA'); if (sec !== 'explore') go('explore', 'quiet'); openLand = cc; openSpot = null; const c = land(cc), at = Globe.middle(cc), dayNow = Geo.sunHeight(c.at, Date.now()) > -.8;
  const near = c.near.filter(land).sort((a, b) => land(b).pop - land(a).pop);
  $('panel').innerHTML = `<div class="who"><span class="flag" data-flag="${cc}"></span><div><h2>${esc(c.name)}</h2><p class="lead" style="margin:0">${Lands.CONT[c.cont]}${c.two ? ', on two continents' : ''}</p></div></div>
    ${inCrimea ? `<p class="note-box"><b>You tapped Crimea.</b> ${Lands.CRIMEA.note}</p>` : ''}${c.fact ? `<p>${esc(c.fact)}</p>` : ''}
    <div class="facts">${c.capText ? `<div><small>Capital</small><b>${esc(c.capText)}</b></div>` : ''}${c.cc === 'AQ' || c.cc === 'TF' ? '' : `<div><small>Time there</small><b>${dayNow ? '☀' : '🌙'} ${timeIn(c.tz)}</b><em>${ahead(c.tz)}</em></div>`}${c.pop || !c.lang ? `<div><small>People</small><b>${people(c.pop)}</b>${c.pop ? '<em>around 2020</em>' : ''}</div>` : ''}${c.area ? `<div><small>Size</small><b>${c.area >= 1 ? Math.round(c.area * 1000).toLocaleString('en-US') : +(c.area * 1000).toFixed(1)} km²</b><em>${like(c.area, cc)}</em></div>` : ''}${c.lang ? `<div><small>Many people speak</small><b>${esc(c.lang)}</b></div>` : ''}${c.money ? `<div><small>Money</small><b>${esc(cap1(c.money))}</b></div>` : ''}</div>
    <div class="acts">${starKey(short(c), at)}<button class="btn" data-do="size" data-cc="${cc}">📐 Compare its size</button>${c.lang ? '<button class="btn" data-do="weather">🌡 Weather now</button>' : ''}<button class="btn" data-do="closer">🔎 Look closer</button></div><div id="wx"></div>
    ${near.length ? `<h3>Neighbors</h3><div class="chips">${near.map(n => `<button data-land="${n}">${esc(short(land(n)))}</button>`).join('')}</div>` : c.map ? '' : '<p class="note">So small that the globe shows it as a dot.</p>'}${nearHTML(closeTo(at, cc))}${c.note ? `<p class="note-box">${esc(c.note)}</p>` : ''}
    <button class="btn" data-do="back">← Back</button><p class="note">Facts written down for this page in 2026. Sizes and numbers of people are rounded.</p>`;
  $('panel').scrollTop = 0; showFlags($('panel')); Globe.marks = { [cc]: '#ffc93c' }; Globe.sel = cc; Globe.draw(); if (sheetAt === 'peek' || sheetAt === 'full') sheet('half'); look(at, Globe.zoomFor(cc)); GS.say(`${c.name}. ${c.cap ? 'Capital: ' + c.cap : ''}`); GS.result('world-watch-lands', 1);
}
function openPlace(p) {
  if (sec !== 'explore') go('explore', 'quiet'); openSpot = p; openLand = null; const tz = p.tz || '', d = Geo.sunTimes(p.at, Date.now()), t = v => tz ? timeIn(tz, new Date(v)) : new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), cc = p.cc || Globe.pick(...p.at);
  $('panel').innerHTML = `<h2>${esc(p.name)}</h2><p class="lead">${esc(p.fact || where(...p.at))}</p><div class="facts">${tz ? `<div><small>Time there</small><b>${Geo.sunHeight(p.at, Date.now()) > -.8 ? '☀' : '🌙'} ${timeIn(tz)}</b><em>${ahead(tz)}</em></div>` : ''}<div><small>Daylight today</small><b>${d.always ? (d.always === 'day' ? 'All day and night' : 'None, the sun stays down') : `${t(d.rise)} to ${t(d.set)}`}</b><em>${d.always ? '' : d.len.toFixed(1) + ' hours' + (tz ? '' : ', on your clock')}</em></div></div>
    <div class="acts">${starKey(p.name, p.at)}<button class="btn" data-do="weather">🌡 Weather now</button><button class="btn" data-do="closer">🔎 Look closer</button>${cc && land(cc) ? `<button class="btn" data-land="${cc}">About ${esc(short(land(cc)))}</button>` : ''}${p.wonder ? '<button class="btn gold" data-do="random">🎲 Another one</button>' : ''}</div><div id="wx"></div>${nearHTML(closeTo(p.at))}<button class="btn" data-do="back" style="margin-top:14px">← Back</button>`;
  $('panel').scrollTop = 0; Globe.marks = {}; Globe.sel = null; extra = [{ kind: 'block', icon: '📍', color: '#e03131', lat: p.at[0], lon: p.at[1], top: 10, label: p.name, id: 'spot', quiet: true }]; pins(); Globe.pin = extra[0]; if (sheetAt !== 'half') sheet('half'); look(p.at, 3.4);
}
async function weather(at) {   // the same question the detailed map asks, only when somebody wants to know
  const el = $('wx'); el.innerHTML = '<p class="note">⏳ Asking…</p>'; try { const w = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${at[0].toFixed(4)}&longitude=${at[1].toFixed(4)}&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`, 10000), c = w.current; el.innerHTML = `<p class="note-box"><b>${wxEmoji(c.weather_code, c.is_day)} ${esc(WX[c.weather_code] || 'Weather')}, ${Math.round(c.temperature_2m)}°C</b> (${Math.round(c.temperature_2m * 9 / 5 + 32)}°F), wind ${Math.round(c.wind_speed_10m)} km/h. From Open-Meteo.</p>`; } catch (e) { el.innerHTML = '<p class="note-box">The weather service doesn\'t answer right now. Try again in a minute.</p>'; }
}
function randomPlace() { const w = WONDERS[Math.floor(Math.random() * WONDERS.length)]; openPlace({ ...w, wonder: true, cc: null }); }
const TOOLS = [['random', '🎲', '#a24b00', 'Somewhere surprising', 'Jump to a remarkable place'], ['size', '🗺', '#17794a', 'Compare sizes', 'Lay one country on another'], ['measure', '📐', '#1c6dd0', 'Measure', 'How far is it really?'], ['clocks', '🕒', '#5b4bd6', 'Clocks', 'What time is it there?'], ['sun', '☀', '#b45f06', 'Move the sun', 'Day, night and the seasons']];
SEC.explore = {
  open(p, arg) {
    openLand = openSpot = null; if (arg === 'quiet') return;
    p.innerHTML = `<h2>Explore</h2><p class="lead">Tap a country on the globe, or find one here.</p><form class="w-find" id="find"><input id="q" placeholder="Country, city or 48.85, 2.35" aria-label="Find a country or a place" autocomplete="off"><button class="btn primary" aria-label="Search every place on Earth">🔎</button></form><div class="list" id="hits" style="margin:10px 0"></div>
      <div class="list" id="tools">${TOOLS.map(([k, i, c, n, t]) => `<button class="it" data-do="${k}" style="--c:${c}"><i aria-hidden="true">${i}</i><b>${n}</b><small>${t}</small></button>`).join('')}</div>
      <h3>⭐ Your places</h3>${M.places.length ? `<div class="list">${M.places.map((q, i) => { const n = news.length + quakes.length + events.length ? closeTo(q.at).length : 0; return `<div class="clock-row"><div><b>${esc(q.name)}</b><small>${q.tz ? timeIn(q.tz) + ' · ' : ''}${n ? `${n} thing${n > 1 ? 's' : ''} going on close by` : 'nothing new close by'}</small></div><button class="icon-sm" data-place="${i}" aria-label="Show ${esc(q.name)}">📍</button><button class="icon-sm" data-drop="${i}" aria-label="Remove ${esc(q.name)}">✕</button></div>`; }).join('')}</div>` : '<p class="note">Save a country or a place with ⭐. Then this list shows its time and what happens close by.</p>'}`;
    const q = $('q'), show = () => { const l = Lands.find(q.value, 7); $('hits').innerHTML = l.map(x => `<button class="it" ${x.kind === 'land' ? `data-land="${x.cc}"` : `data-city="${esc(x.name)}|${x.at}|${x.tz}|${x.cc}"`} style="--c:#1c6dd0"><i aria-hidden="true"${x.kind === 'land' ? ` data-flag="${x.cc}"` : ''}>${x.kind === 'land' ? '🗺' : '🏙'}</i><b>${esc(x.name)}</b><small>${x.kind === 'land' ? 'Country or area' : `${x.capital ? 'Capital' : 'City'} in ${esc(short(land(x.cc)))}`}</small></button>`).join(''); $('tools').hidden = !!q.value.trim(); showFlags($('hits')); };
    q.oninput = show; if (arg === 'find') { sheet(upright() ? 'full' : 'half'); q.focus(); SEC.explore.sheet = true; setTimeout(() => { SEC.explore.sheet = false; }); }
    $('find').onsubmit = async e => {
      e.preventDefault(); const t = q.value.trim(), m = t.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/); if (!t) return; if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return openPlace({ name: `${+m[1]}, ${+m[2]}`, at: [+m[1], +m[2]] });
      const l = Lands.find(t, 1)[0]; if (l && l.score <= 1 && Lands.norm(l.name) === Lands.norm(t)) return $('hits').firstElementChild.click();
      $('hits').insertAdjacentHTML('beforeend', '<p class="note" id="wide">⏳ Looking on the whole Earth…</p>'); try { const r = await nominatim(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=en&q=${encodeURIComponent(t)}`); const w = $('wide'); if (!w) return; w.remove(); $('hits').insertAdjacentHTML('beforeend', r.length ? r.map(x => `<button class="it" data-city="${esc(x.display_name.split(',').slice(0, 2).join(','))}|${+x.lat},${+x.lon}||" style="--c:#0b7a5b"><i aria-hidden="true">📍</i><b>${esc(x.display_name.split(',')[0])}</b><small>${esc(x.display_name.split(',').slice(1).join(',').trim())}</small></button>`).join('') : '<p class="note">No place with this name. Check the spelling?</p>'); } catch (err) { const w = $('wide'); if (w) w.textContent = 'The place search doesn\'t answer right now. Countries and big cities still work, just type their names.'; }
    };
  },
  close() { extra = []; }, link: () => openLand ? `#land=${openLand}` : '',
};
$('panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || sec !== 'explore') return; const d = b.dataset, at = openLand ? Globe.middle(openLand) : openSpot && openSpot.at;
  if (d.land) { GS.sfx('click'); return showLand(d.land); } if (d.city) { const [name, ll, tz, cc] = d.city.split('|'); return openPlace({ name, at: ll.split(',').map(Number), tz, cc }); } if (d.place) return openPlace(M.places[+d.place]); if (d.drop) { M.places.splice(+d.drop, 1); save(); return go('explore'); } if (d.near) { const x = nearItems[+d.near]; if (x && x[0]) showItem(x[0]); return; }
  if (d.star) { const i = M.places.findIndex(p => p.name === d.star); if (i >= 0) M.places.splice(i, 1); else { M.places.push({ name: d.star, at: d.at.split(',').map(Number), tz: openLand ? land(openLand).tz : openSpot && openSpot.tz || '', cc: openLand || '' }); GS.sfx('place'); GS.toast('⭐ Saved. You find it in Explore, with its time and what happens there.'); } save(); b.textContent = i >= 0 ? '⭐ Save' : '⭐ Saved'; b.setAttribute('aria-pressed', i < 0); return pins(); }
  if (d.do === 'back') return go('explore'); if (d.do === 'random') { GS.sfx('click'); return randomPlace(); } if (d.do === 'weather') return weather(openLand ? land(openLand).at : at); if (d.do === 'closer') return setMode('flat', [...at, openLand ? Math.max(4, Math.min(8, 3 + Math.log2(Globe.zoomFor(openLand)))) : 10]); if (d.do) go('tools', d.do === 'size' && d.cc ? 'size:' + d.cc : d.do);
});
