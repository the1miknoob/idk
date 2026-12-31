// World Watch: everything that comes from outside, live. Which service is asked, and how, hasn't changed; the globe and the detailed map draw what arrives here.
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '#';
const link = (href, text) => `<a href="${esc(safeUrl(href))}" target="_blank" rel="noopener">${esc(text)}</a>`;
const WIKI = 'https://en.wikipedia.org/w/api.php';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

async function getJSON(url, timeout = 15000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); }
    catch (e) { throw new Error(/limit|too many|slow down/i.test(txt) ? 'HTTP 429' : 'Unexpected response'); }   // some APIs answer in plain text when busy
  } finally { clearTimeout(t); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
// OpenStreetMap's place search asks for at most one request per second, so line them up
let nomQueue = Promise.resolve();
function nominatim(url) {
  const p = nomQueue.then(() => getJSON(url, 10000));
  nomQueue = p.catch(() => {}).then(() => sleep(1100));
  return p;
}
const ago = t => {
  if (!t) return '';
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' d ago';
};
const wrapLon = lon => ((lon + 180) % 360 + 360) % 360 - 180;
const distKm = Geo.dist;
function dms(v, pos, neg) {
  const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = (a - d - m / 60) * 3600;
  return `${d}°${String(m).padStart(2, '0')}′${s.toFixed(1).padStart(4, '0')}″${v >= 0 ? pos : neg}`;
}
const fmtDay = d => d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';
const yearStr = y => y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y);
function friendlyError(e) {
  if (!e) return 'Error';
  if (e.name === 'AbortError') return 'Timed out';
  if (/HTTP 429/.test(e.message)) return 'Too many requests, will retry';
  if (/HTTP/.test(e.message)) return e.message;
  if (e instanceof TypeError) return "Couldn't connect";
  return e.message || 'Error';
}

const FEED_INFO = {
  news:      ['📰 World news', 'Wikipedia Current events (CC BY-SA)', 'https://en.wikipedia.org/wiki/Portal:Current_events'],
  conflicts: ['⚔️ Ongoing conflicts', 'Wikipedia: List of ongoing armed conflicts (CC BY-SA)', 'https://en.wikipedia.org/wiki/List_of_ongoing_armed_conflicts'],
  warnews:   ['💥 War news hotspots', 'The GDELT Project', 'https://www.gdeltproject.org/'],
  quakes:    ['🌍 Earthquakes', 'U.S. Geological Survey', 'https://earthquake.usgs.gov/'],
  events:    ['🔥 Fires, storms & volcanoes', 'NASA EONET', 'https://eonet.gsfc.nasa.gov/'],
  iss:       ['🛰️ Space station', 'Where the ISS at?', 'https://wheretheiss.at/'],
  radar:     ['🌧️ Weather radar', 'RainViewer', 'https://www.rainviewer.com/'],
  flights:   ['✈️ Flights', 'The OpenSky Network', 'https://opensky-network.org/'],
  tech:      ['💻 Tech news', 'Hacker News', 'https://news.ycombinator.com/'],
  space:     ['🚀 Space news', 'Spaceflight News API', 'https://spaceflightnewsapi.net/'],
  markets:   ['📈 Markets', 'CoinGecko and Frankfurter (ECB rates)', 'https://www.coingecko.com/'],
  borders:   ['🗺️ Country shapes', 'Natural Earth via world-atlas', 'https://github.com/topojson/world-atlas'],
};
const ALIASES = {
  'Democratic Republic of the Congo': 'Dem. Rep. Congo', 'DR Congo': 'Dem. Rep. Congo', 'DRC': 'Dem. Rep. Congo', 'Congo-Kinshasa': 'Dem. Rep. Congo',
  'Republic of the Congo': 'Congo', 'Congo-Brazzaville': 'Congo', 'Central African Republic': 'Central African Rep.', 'South Sudan': 'S. Sudan',
  'State of Palestine': 'Palestine', 'Palestinian territories': 'Palestine', 'Palestinian Territories': 'Palestine', 'Gaza Strip': 'Palestine', 'Gaza': 'Palestine', 'West Bank': 'Palestine',
  'United States': 'United States of America', 'USA': 'United States of America', 'Ivory Coast': "Côte d'Ivoire", 'Western Sahara': 'W. Sahara',
  'Sahrawi Arab Democratic Republic': 'W. Sahara', 'Bosnia and Herzegovina': 'Bosnia and Herz.', 'Dominican Republic': 'Dominican Rep.', 'Equatorial Guinea': 'Eq. Guinea',
  'Eswatini': 'eSwatini', 'Swaziland': 'eSwatini', 'Solomon Islands': 'Solomon Is.', 'North Macedonia': 'Macedonia', 'East Timor': 'Timor-Leste', 'Czech Republic': 'Czechia',
  'Burma': 'Myanmar', 'Türkiye': 'Turkey', 'The Gambia': 'Gambia', 'The Bahamas': 'Bahamas', "People's Republic of China": 'China', 'Republic of China': 'Taiwan',
  'Russian Federation': 'Russia', 'Syrian Arab Republic': 'Syria', 'Northern Cyprus': 'N. Cyprus', 'Falkland Islands': 'Falkland Is.', 'Lao PDR': 'Laos', 'Viet Nam': 'Vietnam',
  "Democratic People's Republic of Korea": 'North Korea', 'Republic of Korea': 'South Korea',
};
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
const matchCountry = s => s && COUNTRY_INDEX ? COUNTRY_INDEX[norm(s)] || null : null;
let COUNTRY_INDEX = null;
// ===================== World news (Wikipedia "Current events") =====================
const CATS = [
  ['Armed conflicts and attacks', 'conflict', '⚔️', 'CONFLICT', '#ff4d4d'],
  ['Disasters and accidents', 'disaster', '⚠️', 'DISASTER', '#ff9f43'],
  ['International relations', 'intl', '🌐', 'WORLD', '#48a3ff'],
  ['Politics and elections', 'politics', '🏛️', 'POLITICS', '#8e9bff'],
  ['Law and crime', 'law', '⚖️', 'LAW', '#c9a0ff'],
  ['Business and economy', 'business', '📈', 'ECONOMY', '#feca57'],
  ['Science and technology', 'science', '🔬', 'SCIENCE', '#1dd1a1'],
  ['Health and environment', 'health', '🩺', 'HEALTH', '#4cd97b'],
  ['Arts and culture', 'arts', '🎭', 'CULTURE', '#ff6bcb'],
  ['Sports', 'sports', '🏅', 'SPORTS', '#54d1ff'],
];
const CAT = Object.fromEntries(CATS.map(([name, k, emoji, short, color]) => [k, { name, emoji, short, color }]));
let news = [];
const dayParts = d => [d.getUTCFullYear(), MONTHS[d.getUTCMonth()], d.getUTCDate()];
const dayTitle = d => { const [y, m, dd] = dayParts(d); return `Portal:Current events/${y} ${m} ${dd}`; };
const dayUrl = d => { const [y, m, dd] = dayParts(d); return `https://en.wikipedia.org/wiki/Portal:Current_events/${y}_${m}_${dd}`; };
const titleOf = a => { try { return decodeURIComponent((a.getAttribute('href') || '').replace(/^\/wiki\//, '').split('#')[0]).replace(/_/g, ' '); } catch (e) { return ''; } };

function parseCurrentEvents(html, date) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const root = doc.querySelector('.current-events-content') || doc.querySelector('.mw-parser-output') || doc.body;
  const out = [];
  let cat = null;
  const catFor = txt => CATS.find(c => txt.toLowerCase().startsWith(c[0].toLowerCase()));
  function walk(ul, topics) {
    for (const li of ul.children) {
      if (li.tagName !== 'LI') continue;
      const sub = [...li.children].find(c => c.tagName === 'UL');
      if (sub) {
        const own = li.cloneNode(true);
        own.querySelectorAll('ul').forEach(u => u.remove());
        const topic = { text: own.textContent.replace(/\s+/g, ' ').trim(), links: [...own.querySelectorAll('a[href^="/wiki/"]')].map(titleOf) };
        walk(sub, [...topics, topic]);
      } else {
        const clone = li.cloneNode(true);
        const sources = [...clone.querySelectorAll('a.external, a[rel~="nofollow"]')].map(a => ({ label: a.textContent.replace(/[()]/g, '').trim() || 'source', href: a.getAttribute('href') }));
        clone.querySelectorAll('a.external, a[rel~="nofollow"], sup').forEach(a => a.remove());
        const text = clone.textContent.replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
        if (text.length < 12) continue;
        out.push({
          text, cat: cat[1], date, sources,
          topic: topics.map(t => t.text).filter(Boolean).join(' › '),
          links: [...li.querySelectorAll('a[href^="/wiki/"]')].map(titleOf).filter(Boolean),
          topicLinks: topics.flatMap(t => t.links).filter(Boolean),
        });
      }
    }
  }
  for (const el of root.children) {
    if (el.tagName === 'UL') { if (cat) walk(el, []); continue; }
    const txt = el.textContent.trim();
    const c = txt.length < 60 && catFor(txt);
    if (c) cat = c;
  }
  return out;
}

// Find coordinates for the places a story links to (cities, countries…)
async function geolocate(stories) {
  const titles = [...new Set(stories.flatMap(s => [...s.links, ...s.topicLinks]))].filter(t => t && !/^(File|Category|Portal|Help|Wikipedia|Template|Special|Talk):/i.test(t));
  const coords = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    try {
      const d = await getJSON(`${WIKI}?action=query&prop=coordinates&colimit=max&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(batch.join('|'))}`);
      const alias = {};
      (d.query?.normalized || []).forEach(n => alias[n.from] = n.to);
      (d.query?.redirects || []).forEach(n => alias[n.from] = n.to);
      const byTitle = {};
      (d.query?.pages || []).forEach(p => { const c = p.coordinates && p.coordinates[0]; if (c && (!c.globe || c.globe === 'earth')) byTitle[p.title] = [c.lat, c.lon]; });
      batch.forEach(t => { let k = t; for (let h = 0; h < 3 && alias[k]; h++) k = alias[k]; if (byTitle[k]) coords[t] = byTitle[k]; });
    } catch (e) { /* places for this batch just won't get pins */ }
  }
  try { await loadCountries(); } catch (e) { /* no country fallback then */ }
  const countryIn = list => { for (const t of list) { const c = matchCountry(t); if (c && countryPt(c)) return [c, t]; } return null; };
  stories.forEach(s => {
    // 1) a specific place with coordinates (a city, a dam…), 2) a country the story links to
    const t = s.links.find(t => coords[t]) || s.topicLinks.find(t => coords[t]);
    if (t) { s.ll = coords[t]; s.place = t; return; }
    const c = countryIn(s.links) || countryIn(s.topicLinks);
    if (c) { s.ll = countryPt(c[0]); s.place = c[1]; }
  });
}

async function loadNews() {
  const days = [0, 1, 2].map(k => new Date(Date.now() - k * 86400000));
  const res = await Promise.allSettled(days.map(d => getJSON(`${WIKI}?action=parse&page=${encodeURIComponent(dayTitle(d))}&prop=text&format=json&formatversion=2&origin=*`)));
  const stories = [];
  res.forEach((r, i) => { if (r.status === 'fulfilled' && r.value.parse && r.value.parse.text) stories.push(...parseCurrentEvents(r.value.parse.text, days[i])); });
  if (!stories.length) throw new Error(res.every(r => r.status === 'rejected') ? friendlyError(res[0].reason) : 'No stories found');
  await geolocate(stories);
  news = stories.map((s, i) => ({ ...s, id: i }));
  paint('news');
  setStatus('news', 'ok', `${news.filter(s => s.ll).length} on the map`, news.length);
  renderTicker();
  if (['news', 'conflicts', 'disasters'].includes(S.tab)) renderTab();
}

// ===================== Ongoing conflicts (Wikipedia list) =====================
const LEVELS = {
  major:    { label: 'Major war', note: '10,000+ deaths in the last year', color: '#ff2d2d', op: 0.45, rank: 4 },
  minor:    { label: 'War', note: '1,000–9,999 deaths in the last year', color: '#ff7a1a', op: 0.38, rank: 3 },
  conflict: { label: 'Conflict', note: '100–999 deaths in the last year', color: '#ffb81a', op: 0.3, rank: 2 },
  skirmish: { label: 'Clashes', note: 'fewer than 100 deaths in the last year', color: '#ffe066', op: 0.2, rank: 1 },
};
let conflicts = [], conflictByCountry = {};
const clean = s => s.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
const CONTINENT_RE = /^(?:(?:africa|asia|europe|americas?|north america|south america|central america|latin america|caribbean|middle east|oceania|worldwide|global|international)\s*(?:,|and|&|\/)?\s*)+$/i;
function levelFromHeading(t) {
  t = clean(t);
  if (/10,000/.test(t)) return 'major';
  if (/1,000/.test(t)) return 'minor';
  if (/\b100\b/.test(t)) return 'conflict';
  if (/skirmish|clashes|1–99|1-99|fewer than 100/i.test(t)) return 'skirmish';
  return null;
}
function parseConflicts(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = []; let level = null;
  doc.querySelectorAll('h2, h3, table').forEach(n => {
    if (n.tagName === 'H2') { level = levelFromHeading(n.textContent); return; }
    if (n.tagName === 'H3') { const l = levelFromHeading(n.textContent); if (l) level = l; return; }
    if (!level || !n.classList.contains('wikitable')) return;
    n.querySelectorAll('tr').forEach(tr => {
      const tds = [...tr.children].filter(c => c.tagName === 'TD');
      if (tds.length < 2) return;
      const locCell = tds.find(td => td.querySelector('.flagicon, img'));
      if (!locCell) return;
      const found = [...locCell.querySelectorAll('a')].map(a => matchCountry(a.getAttribute('title')) || matchCountry(a.textContent)).filter(Boolean);
      const countriesHere = [...new Set(found)];
      if (!countriesHere.length) return;
      const nameCell = tds.find(td => td !== locCell && /[a-z]{3}/i.test(td.textContent) && !CONTINENT_RE.test(clean(td.textContent)) && !/^\s*\d{3,4}\b/.test(td.textContent));
      const a = nameCell && nameCell.querySelector('a[href^="/wiki/"]');
      out.push({ name: nameCell ? clean(nameCell.textContent) : 'Armed conflict', level, countries: countriesHere, href: a ? 'https://en.wikipedia.org' + a.getAttribute('href') : null });
    });
  });
  return out;
}
const worstLevel = name => (conflictByCountry[name] || []).reduce((w, c) => !w || LEVELS[c.level].rank > LEVELS[w].rank ? c.level : w, null);
async function loadConflicts() {
  await loadCountries();
  const d = await getJSON(`${WIKI}?action=parse&page=List_of_ongoing_armed_conflicts&prop=text&format=json&formatversion=2&origin=*`, 20000);
  if (!d.parse || !d.parse.text) throw new Error('No data');
  const list = parseConflicts(d.parse.text);
  if (!list.length) throw new Error("Couldn't read the list");
  conflicts = list; conflictByCountry = {};
  conflicts.forEach(c => c.countries.forEach(n => (conflictByCountry[n] = conflictByCountry[n] || []).push(c)));
  paint('conflicts');
  setStatus('conflicts', 'ok', `${Object.keys(conflictByCountry).length} countries`, conflicts.length);
  if (S.tab === 'conflicts') renderTab();
}

// ===================== War news hotspots (GDELT) =====================
const WAR_QUERY = '(airstrike OR shelling OR "missile strike" OR ceasefire OR clashes OR "drone attack" OR insurgents)';
let warHeadlines = [], warSpots = [];
async function loadWarNews() {
  const settle = p => p.then(value => ({ ok: true, value }), reason => ({ ok: false, reason }));
  // GDELT asks for no more than one request every 5 seconds, so the two calls take turns
  const g = await settle(getJSON(`https://api.gdeltproject.org/api/v2/geo/geo?query=${encodeURIComponent(WAR_QUERY)}&format=GeoJSON&maxpoints=300`, 25000));
  if (g.ok) {
    warSpots = (g.value.features || []).map(f => {
      const p = f.properties || {}, c = f.geometry && f.geometry.coordinates;
      const items = [];
      if (p.html) new DOMParser().parseFromString(p.html, 'text/html').querySelectorAll('a').forEach(x => items.push({ title: (x.getAttribute('title') || x.textContent).trim(), url: x.getAttribute('href') }));
      return c ? { name: p.name || 'Unknown place', count: p.count || items.length || 1, ll: [c[1], c[0]], items: items.filter(i => i.title).slice(0, 6) } : null;
    }).filter(Boolean);
    paint('warnews');
    setStatus('warnews', 'loading', 'Getting headlines', warSpots.length);
    await sleep(5500);
  }
  const a = await settle(getJSON(`https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(WAR_QUERY + ' sourcelang:english')}&mode=artlist&maxrecords=30&format=json&sort=datedesc&timespan=24h`, 25000));
  if (!g.ok && !a.ok) throw g.reason;
  if (a.ok) {
    warHeadlines = (a.value.articles || []).map(x => ({ title: x.title, url: x.url, domain: x.domain, country: x.sourcecountry, time: gdeltTime(x.seendate) })).filter(x => x.title);
  }
  setStatus('warnews', 'ok', !g.ok ? 'Headlines only' : !a.ok ? 'Map only' : '', warSpots.length || warHeadlines.length);
  renderTicker();
  if (S.tab === 'conflicts') renderTab();
}
const gdeltTime = s => { const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(s || ''); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null; };

// ===================== Earthquakes (USGS) =====================
let quakes = [];
const qColor = m => m >= 6 ? '#ff3df0' : m >= 5 ? '#ff4d4d' : m >= 4 ? '#ff9f43' : '#ffe066';
async function loadQuakes() {
  const d = await getJSON('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson');
  quakes = (d.features || []).map(f => ({ id: f.id, mag: f.properties.mag, place: f.properties.place, time: f.properties.time, url: f.properties.url, tsunami: f.properties.tsunami,
    ll: [f.geometry.coordinates[1], f.geometry.coordinates[0]], depth: f.geometry.coordinates[2] })).filter(q => q.mag != null);
  paint('quakes');
  setStatus('quakes', 'ok', '', quakes.length);
  renderTicker();
  if (S.tab === 'disasters') renderTab();
}
// ===================== Natural events (NASA EONET) =====================
const EV_ICON = { wildfires: '🔥', severeStorms: '🌀', volcanoes: '🌋', seaLakeIce: '🧊', floods: '🌊', drought: '🏜️', dustHaze: '🌫️', landslides: '⛰️', snow: '❄️', tempExtremes: '🌡️', earthquakes: '🌍', manmade: '🏭', waterColor: '💧' };
let events = [];
async function loadEvents() {
  const d = await getJSON('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30&limit=400', 25000);
  events = (d.events || []).map(e => {
    const g = e.geometry && e.geometry[e.geometry.length - 1];
    let ll = null;
    if (g && g.type === 'Point') ll = [g.coordinates[1], g.coordinates[0]];
    else if (g && g.type === 'Polygon') { const ring = g.coordinates[0]; ll = [ring.reduce((s, p) => s + p[1], 0) / ring.length, ring.reduce((s, p) => s + p[0], 0) / ring.length]; }
    const cat = (e.categories && e.categories[0]) || {};
    return { id: e.id, title: e.title, cat: cat.id || 'other', catTitle: cat.title || 'Event', time: g ? Date.parse(g.date) : null, ll, link: e.sources && e.sources[0] && e.sources[0].url,
      mag: g && g.magnitudeValue, unit: g && g.magnitudeUnit, track: e.geometry && e.geometry.length > 1 && cat.id === 'severeStorms' ? e.geometry.filter(x => x.type === 'Point').map(x => [x.coordinates[1], x.coordinates[0]]) : null };
  }).filter(e => e.ll);
  paint('events');
  setStatus('events', 'ok', '', events.length);
  if (S.tab === 'disasters') renderTab();
}

// ===================== International Space Station =====================
let iss = null, followISS = false, issTrack = [];
async function loadISS() {
  const d = await getJSON('https://api.wheretheiss.at/v1/satellites/25544', 8000);
  iss = d;
  paint('iss');
  if (!status.iss || status.iss.state !== 'ok') setStatus('iss', 'ok');   // it updates every few seconds; no need to redraw the panels each time
  else status.iss.at = Date.now();
  if (S.tab === 'space') renderISSCard();
}
async function loadISSPath() {
  const now = Math.floor(Date.now() / 1000);
  const stamps = Array.from({ length: 20 }, (_, i) => now - 45 * 60 + i * 5 * 60);
  const parts = await Promise.all([stamps.slice(0, 10), stamps.slice(10)].map(ts => getJSON(`https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps=${ts.join(',')}&units=kilometers`, 10000)));
  const pts = parts.flat().map(p => [p.latitude, p.longitude]);
  issTrack = pts; paint('issPath');
}

// ===================== Weather radar (RainViewer) =====================
let radarUrl = null;
async function loadRadar() {
  const d = await getJSON('https://api.rainviewer.com/public/weather-maps.json');
  const frames = (d.radar && d.radar.past) || [];
  const f = frames[frames.length - 1];
  if (!f) throw new Error('No radar frames');
  const url = `${d.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`;
  radarUrl = url; paint('radar');
  setStatus('radar', 'ok', 'as of ' + new Date(f.time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
}

// ===================== Tech, space & market feeds =====================
let tech = [], spaceNews = [], markets = null;
async function loadTech() {
  const d = await getJSON('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=30');
  tech = (d.hits || []).map(h => ({ title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, points: h.points, comments: h.num_comments, id: h.objectID, time: Date.parse(h.created_at) }));
  setStatus('tech', 'ok', '', tech.length);
  if (S.tab === 'tech') renderTab();
}
async function loadSpace() {
  const d = await getJSON('https://api.spaceflightnewsapi.net/v4/articles/?limit=20&ordering=-published_at');
  spaceNews = (d.results || []).map(a => ({ title: a.title, url: a.url, site: a.news_site, time: Date.parse(a.published_at) }));
  setStatus('space', 'ok', '', spaceNews.length);
  if (S.tab === 'space') renderTab();
}
async function loadMarkets() {
  const [c, fx] = await Promise.allSettled([
    getJSON('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,dogecoin&vs_currencies=usd&include_24hr_change=true'),
    getJSON('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,JPY,CNY,INR,CAD').catch(() => getJSON('https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CNY,INR,CAD')),
  ]);
  if (c.status === 'rejected' && fx.status === 'rejected') throw c.reason;
  markets = { crypto: c.status === 'fulfilled' ? c.value : null, fx: fx.status === 'fulfilled' ? fx.value : null };
  setStatus('markets', 'ok', c.status === 'rejected' ? 'Currencies only' : fx.status === 'rejected' ? 'Crypto only' : '');
  if (S.tab === 'markets') renderTab();
}

// ===================== Famous battles (history) =====================
// [name, year (negative = BC), lat, lon, war, short fact]
const BATTLES = [
  ['Battle of Marathon', -490, 38.118, 23.978, 'Greco-Persian Wars', 'Athenian soldiers beat a much larger Persian army. The legend of the runner who carried the news to Athens comes from here.'],
  ['Battle of Thermopylae', -480, 38.796, 22.536, 'Greco-Persian Wars', 'A small Greek force led by King Leonidas of Sparta held a narrow pass against the Persian army for three days.'],
  ['Battle of Salamis', -480, 37.95, 23.55, 'Greco-Persian Wars', 'The Greek navy defeated the Persian fleet in narrow waters, a turning point of the war.'],
  ['Battle of Gaugamela', -331, 36.55, 43.43, 'Wars of Alexander the Great', 'Alexander the Great defeated King Darius III, leading to the fall of the Persian Empire.'],
  ['Battle of Cannae', -216, 41.306, 16.132, 'Second Punic War', 'Hannibal surrounded and destroyed a much larger Roman army. It is still studied by military schools today.'],
  ['Battle of Alesia', -52, 47.537, 4.5, 'Gallic Wars', 'Julius Caesar besieged Vercingetorix, completing the Roman conquest of Gaul.'],
  ['Battle of Actium', -31, 38.95, 20.73, 'Final war of the Roman Republic', 'Octavian defeated Mark Antony and Cleopatra at sea. Octavian later became Augustus, the first Roman emperor.'],
  ['Battle of the Teutoburg Forest', 9, 52.408, 8.13, 'Roman–Germanic wars', 'Germanic tribes ambushed and destroyed three Roman legions, stopping Rome\'s expansion east of the Rhine.'],
  ['Battle of Adrianople', 378, 41.67, 26.56, 'Gothic War', 'Gothic forces defeated the Eastern Roman army, and Emperor Valens was killed.'],
  ['Battle of Tours', 732, 46.73, 0.43, 'Umayyad invasion of Gaul', 'Frankish leader Charles Martel defeated an Umayyad army in what is now France.'],
  ['Battle of Hastings', 1066, 50.912, 0.487, 'Norman conquest of England', 'William of Normandy defeated King Harold II and became king of England.'],
  ['Battle of Manzikert', 1071, 39.14, 42.54, 'Byzantine–Seljuk wars', 'The Seljuk Turks defeated the Byzantine army and captured Emperor Romanos IV.'],
  ['Siege of Jerusalem', 1099, 31.778, 35.235, 'First Crusade', 'Crusader armies captured the city, the main goal of the First Crusade.'],
  ['Battle of Hattin', 1187, 32.8, 35.45, 'Crusades', 'Saladin defeated the Crusader armies and took Jerusalem a few months later.'],
  ['Battle of Ain Jalut', 1260, 32.55, 35.36, 'Mongol invasions', 'The Mamluks of Egypt defeated a Mongol army, stopping the Mongol advance toward Egypt.'],
  ['Battle of Bannockburn', 1314, 56.093, -3.937, 'First War of Scottish Independence', 'Robert the Bruce\'s Scottish army defeated the English army of Edward II.'],
  ['Battle of Agincourt', 1415, 50.463, 2.13, 'Hundred Years\' War', 'English archers with longbows helped King Henry V beat a larger French army.'],
  ['Fall of Constantinople', 1453, 41.015, 28.98, 'Byzantine–Ottoman wars', 'The Ottoman army of Mehmed II captured the city, ending the Byzantine Empire.'],
  ['First Battle of Panipat', 1526, 29.39, 76.97, 'Mughal conquests', 'Babur defeated the Sultan of Delhi, founding the Mughal Empire in India.'],
  ['Battle of Lepanto', 1571, 38.25, 21.1, 'Ottoman–Habsburg wars', 'A Holy League fleet defeated the Ottoman navy in one of the largest sea battles of its time.'],
  ['Spanish Armada (Gravelines)', 1588, 51.0, 2.12, 'Anglo-Spanish War', 'English ships, and then storms, stopped the Spanish Armada from invading England.'],
  ['Battle of Sekigahara', 1600, 35.366, 136.466, 'Unification of Japan', 'Tokugawa Ieyasu\'s victory led to more than 250 years of rule by the Tokugawa shogunate.'],
  ['Battle of Vienna', 1683, 48.21, 16.37, 'Great Turkish War', 'A combined European army broke the Ottoman siege of Vienna.'],
  ['Battle of Plassey', 1757, 23.8, 88.25, 'Seven Years\' War', 'The British East India Company\'s win began British control of Bengal.'],
  ['Battles of Lexington and Concord', 1775, 42.45, -71.29, 'American Revolutionary War', 'The first battles of the American Revolutionary War.'],
  ['Battles of Saratoga', 1777, 43.0, -73.64, 'American Revolutionary War', 'An American victory that convinced France to join the war as an ally.'],
  ['Siege of Yorktown', 1781, 37.238, -76.51, 'American Revolutionary War', 'American and French forces trapped the British army, effectively ending the war.'],
  ['Battle of Trafalgar', 1805, 36.3, -6.25, 'Napoleonic Wars', 'Admiral Nelson\'s British fleet defeated the French and Spanish navies. Nelson was killed in the battle.'],
  ['Battle of Austerlitz', 1805, 49.15, 16.76, 'Napoleonic Wars', 'Napoleon\'s great victory over Russia and Austria, also called the Battle of the Three Emperors.'],
  ['Battle of Borodino', 1812, 55.52, 35.82, 'Napoleonic Wars', 'A huge and bloody battle during Napoleon\'s invasion of Russia, just before he reached Moscow.'],
  ['Battle of Waterloo', 1815, 50.68, 4.41, 'Napoleonic Wars', 'Napoleon\'s final defeat, by a British-led army and the Prussians.'],
  ['Battle of the Alamo', 1836, 29.426, -98.486, 'Texas Revolution', 'Mexican forces captured the Alamo mission. "Remember the Alamo" became a rallying cry.'],
  ['Battle of Balaclava', 1854, 44.52, 33.6, 'Crimean War', 'Remembered for the Charge of the Light Brigade.'],
  ['Battle of Antietam', 1862, 39.47, -77.74, 'American Civil War', 'The bloodiest single day in American history.'],
  ['Battle of Gettysburg', 1863, 39.811, -77.226, 'American Civil War', 'A major Union victory and a turning point of the war. Lincoln later gave the Gettysburg Address here.'],
  ['Siege of Vicksburg', 1863, 32.35, -90.88, 'American Civil War', 'The Union won control of the Mississippi River, splitting the Confederacy in two.'],
  ['Battle of the Little Bighorn', 1876, 45.57, -107.43, 'Great Sioux War', 'Lakota, Northern Cheyenne and Arapaho warriors defeated Custer\'s 7th Cavalry.'],
  ['Battle of Isandlwana', 1879, -28.36, 30.65, 'Anglo-Zulu War', 'The Zulu army defeated a British force.'],
  ['Battle of Adwa', 1896, 14.16, 38.9, 'First Italo-Ethiopian War', 'Ethiopia defeated an Italian invasion and kept its independence.'],
  ['Battle of Tsushima', 1905, 34.5, 129.9, 'Russo-Japanese War', 'Japan\'s navy destroyed the Russian fleet.'],
  ['Battle of Tannenberg', 1914, 53.49, 20.12, 'World War I', 'Germany defeated the Russian Second Army in East Prussia.'],
  ['First Battle of the Marne', 1914, 48.95, 3.3, 'World War I', 'French and British troops stopped the German advance on Paris.'],
  ['Gallipoli campaign', 1915, 40.23, 26.27, 'World War I', 'Allied forces, including ANZAC troops, tried and failed to take the peninsula from the Ottoman Empire.'],
  ['Battle of Verdun', 1916, 49.16, 5.39, 'World War I', 'One of the longest battles of the war. France held the city.'],
  ['Battle of the Somme', 1916, 50.0, 2.69, 'World War I', 'One of the deadliest battles in history, and the first battle where tanks were used.'],
  ['Battle of Jutland', 1916, 56.7, 5.9, 'World War I', 'The biggest naval battle of World War I, between Britain and Germany.'],
  ['Battle of Passchendaele', 1917, 50.9, 3.0, 'World War I', 'Fought in deep mud near Ypres, Belgium.'],
  ['Dunkirk evacuation', 1940, 51.03, 2.37, 'World War II', 'More than 330,000 Allied soldiers were rescued across the English Channel by ships and small boats.'],
  ['Battle of Britain', 1940, 51.4, 0.0, 'World War II', 'Britain\'s Royal Air Force held off the German air force.'],
  ['Attack on Pearl Harbor', 1941, 21.364, -157.95, 'World War II', 'Japan\'s surprise attack brought the United States into the war.'],
  ['Battle of Moscow', 1941, 55.75, 37.62, 'World War II', 'The Soviet army stopped the German advance at the gates of Moscow.'],
  ['Battle of Midway', 1942, 28.2, -177.37, 'World War II', 'The US Navy sank four Japanese aircraft carriers, a turning point in the Pacific.'],
  ['Battle of Stalingrad', 1942, 48.71, 44.51, 'World War II', 'One of the largest and deadliest battles ever. The German Sixth Army surrendered in February 1943.'],
  ['Second Battle of El Alamein', 1942, 30.83, 28.95, 'World War II', 'British-led forces defeated Rommel\'s army in Egypt.'],
  ['Guadalcanal campaign', 1942, -9.43, 160.0, 'World War II', 'A long fight for an island and its airfield in the Solomon Islands.'],
  ['Battle of Kursk', 1943, 51.73, 36.19, 'World War II', 'Included one of the largest tank battles in history, and ended in a Soviet victory.'],
  ['D-Day (Normandy landings)', 1944, 49.37, -0.87, 'World War II', 'The largest seaborne invasion in history began the liberation of Western Europe.'],
  ['Battle of Leyte Gulf', 1944, 10.6, 125.4, 'World War II', 'Often called the largest naval battle of World War II.'],
  ['Battle of the Bulge', 1944, 50.0, 5.72, 'World War II', 'Germany\'s last big attack on the Western Front, in the Ardennes forest.'],
  ['Battle of Iwo Jima', 1945, 24.78, 141.32, 'World War II', 'US Marines captured the island. The flag raising on Mount Suribachi became a famous photo.'],
  ['Battle of Okinawa', 1945, 26.33, 127.8, 'World War II', 'The last major battle of the Pacific War.'],
  ['Battle of Berlin', 1945, 52.52, 13.405, 'World War II', 'The Soviet army captured Berlin, and Germany surrendered days later.'],
  ['Battle of Inchon', 1950, 37.47, 126.62, 'Korean War', 'A surprise UN landing from the sea that changed the course of the war.'],
  ['Battle of Chosin Reservoir', 1950, 40.47, 127.25, 'Korean War', 'UN troops fought their way out of a Chinese encirclement in freezing cold.'],
  ['Battle of Dien Bien Phu', 1954, 21.39, 103.02, 'First Indochina War', 'Viet Minh forces defeated France, ending French rule in Indochina.'],
  ['Battle of Hue (Tet Offensive)', 1968, 16.47, 107.58, 'Vietnam War', 'Part of a huge offensive that changed how many Americans saw the war.'],
  ['Operation Desert Storm', 1991, 29.37, 47.98, 'Gulf War', 'A US-led coalition drove Iraqi forces out of Kuwait.'],
].map(([name, year, lat, lon, war, fact]) => ({ name, year, ll: [lat, lon], war, fact }));
const ERAS = { all: ['All eras', -9999, 9999], ancient: ['Ancient (before 500)', -9999, 499], medieval: ['Medieval (500–1499)', 500, 1499],
  early: ['1500–1799', 1500, 1799], c19: ['1800–1913', 1800, 1913], ww1: ['World War I', 1914, 1918], ww2: ['World War II', 1939, 1945], modern: ['After 1945', 1946, 9999] };
const battlesInEra = () => BATTLES.filter(b => b.year >= ERAS[S.era][1] && b.year <= ERAS[S.era][2]);
const WX = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Rain', 63: 'Rain', 65: 'Heavy rain',
  71: 'Snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
const wxEmoji = (c, day) => c === 0 ? (day ? '☀️' : '🌙') : c <= 2 ? '⛅' : c === 3 ? '☁️' : c <= 48 ? '🌫️' : c <= 67 || (c >= 80 && c <= 82) ? '🌧️' : c <= 77 || c === 85 || c === 86 ? '🌨️' : c >= 95 ? '⛈️' : '🌡️';
function nearby(lat, lon, countryName) {
  const out = [], p = [lat, lon];
  const country = matchCountry(countryName);
  if (country && conflictByCountry[country]) conflictByCountry[country].slice(0, 2).forEach(c => out.push(`⚔️ <b>${LEVELS[c.level].label}:</b> ${esc(c.name)}`));
  news.filter(s => s.ll && distKm(p, s.ll) < 500).slice(0, 3).forEach(s => out.push(`${CAT[s.cat].emoji} ${esc(s.text.length > 110 ? s.text.slice(0, 110) + '…' : s.text)}`));
  quakes.filter(q => distKm(p, q.ll) < 400).sort((a, b) => b.mag - a.mag).slice(0, 2).forEach(q => out.push(`🌍 M${q.mag.toFixed(1)} earthquake ${ago(q.time)}`));
  events.filter(e => distKm(p, e.ll) < 400).slice(0, 2).forEach(e => out.push(`${EV_ICON[e.cat] || '⚠️'} ${esc(e.title)}`));
  return out;
}
// ===================== Scheduler =====================
const FEEDS = {
  news:      { fn: loadNews, every: 900 },
  conflicts: { fn: loadConflicts, every: 3600, when: () => S.layers.conflicts || S.tab === 'conflicts' },
  warnews:   { fn: loadWarNews, every: 900, when: () => S.layers.warnews || S.tab === 'conflicts' },
  quakes:    { fn: loadQuakes, every: 120 },
  events:    { fn: loadEvents, every: 900 },
  iss:       { fn: loadISS, every: 5, when: () => S.layers.iss || S.tab === 'space' },
  issPath:   { fn: loadISSPath, every: 300, when: () => S.layers.iss, quiet: true },
  radar:     { fn: loadRadar, every: 600, when: () => S.layers.radar && M.mode === 'flat' },
  flights:   { fn: () => Flat.flights(), every: 60, when: () => S.layers.flights && M.mode === 'flat' && !!window.Flat },
  tech:      { fn: loadTech, every: 900, when: () => S.tab === 'tech' },
  space:     { fn: loadSpace, every: 1800, when: () => S.tab === 'space' },
  markets:   { fn: loadMarkets, every: 120, when: () => S.tab === 'markets' },
};
const lastRun = {}, running = {};
async function runFeed(k) {
  const f = FEEDS[k];
  if (!f || running[k]) return;
  running[k] = true; lastRun[k] = Date.now();
  if (!f.quiet && (!status[k] || status[k].state !== 'ok')) setStatus(k, 'loading');
  try { await f.fn(); }
  catch (err) { console.warn('[World Watch]', k, err); if (!f.quiet) setStatus(k, 'error', friendlyError(err)); lastRun[k] = Date.now() - f.every * 1000 + 60000; }   // retry in a minute
  running[k] = false;
}
const startFeeds = () => setInterval(() => {
  if (document.hidden) return;
  for (const [k, f] of Object.entries(FEEDS)) {
    if (f.when && !f.when()) continue;
    if (Date.now() - (lastRun[k] || 0) >= f.every * 1000) runFeed(k);
  }
}, 1000);
