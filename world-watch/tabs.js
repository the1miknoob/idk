// World Watch: the pages to read in Today (news, conflicts, nature, live TV, space, tech, money, battles, sources)
'use strict';
const HELP = { news: ['Wikipedia', 'Until then: the time line in History has 100 stories that never go away.'], warnews: ['The GDELT Project', ''], conflicts: ['Wikipedia', ''], quakes: ['The U.S. Geological Survey', 'Until then: did you know that the Earth has about 40 quakes a day that are 4 or stronger?'], events: ['NASA', ''], iss: ['The space station tracker', 'It still flies up there, once around the Earth in about 92 minutes.'], space: ['The space news service', ''], tech: ['Hacker News', ''], markets: ['The price services', ''] };
// A kind message when a service doesn't answer: who, what we do about it, and what works in the meantime
const loadingOr = (feed, what) => { const st = status[feed], h = HELP[feed] || ['The service', '']; return st && st.state === 'error' ? `<div class="empty"><b>${esc(cap1(what))}: unavailable right now.</b>${h[0]} didn't answer (${esc(st.msg)}). That's usually over soon, and we ask again every minute. ${h[1]}</div>` : `<div class="empty">⏳ Asking for ${esc(what)}…</div>`; };
// Official 24/7 news channels on YouTube: [key, name, YouTube channel id, where it's from]
const TV = [
  ['aje', 'Al Jazeera English', 'UCNye-wNBqNL5ZzHSJj3l8Bg', 'Qatar'],
  ['dw', 'DW News', 'UCknLrEdhRCp1aegoMqRaCZg', 'Germany'],
  ['f24', 'France 24 English', 'UCQfwfsi5VrQ8yKZ-UWmAEFg', 'France'],
  ['sky', 'Sky News', 'UCoMdktPbSTixAyNGwb-UYkQ', 'UK'],
  ['euronews', 'Euronews', 'UCSrZ3UV4jOidv8ppoVuvW9Q', 'Europe'],
  ['nasa', 'NASA', 'UCLA_DiR1FfKNvjuUpBHmylQ', 'Space'],
];
let tvPlaying = null;   // nothing plays until you pick a channel

const storyItem = s => {
  const c = CAT[s.cat];
  return `<div class="item" style="--c:${c.color}"><div class="head"><span class="tag">${c.emoji} ${cap1(c.short.toLowerCase())}</span>${s.topic ? `<span class="topic">${esc(s.topic)}</span>` : ''}</div>
    <div>${esc(s.text)}</div><div class="meta"><span>${fmtDay(s.date)}</span>${s.sources.slice(0, 3).map(x => link(x.href, x.label)).join('')}${s.ll ? `<button class="go" data-story="${s.id}">📍 ${esc(s.place)}</button>` : ''}</div></div>`;
};
const headlineItem = (title, url, meta, color) => `<div class="item" style="--c:${color}"><div>${link(url, title)}</div><div class="meta">${meta}</div></div>`;
function renderTab() {   // (redrawing keeps the keyboard focus on the same button)
  const body = $('tab-body'), a = document.activeElement, at = body && body.contains(a) && Object.entries(a.dataset)[0];
  if (!body || sec !== 'today') return;
  drawTab();
  if (at) { const same = [...body.querySelectorAll(`[data-${at[0]}]`)].find(x => x.dataset[at[0]] === at[1]); if (same) same.focus({ preventScroll: true }); }
}
function drawTab() {
  const body = $('tab-body');
  const t = S.tab;
  let h = '';
  if (t === 'today') return drawToday(body);
  if (t === 'news') {
    const cats = ['all', ...CATS.map(c => c[1]).filter(k => news.some(s => s.cat === k))];
    if (!cats.includes(S.newsCat)) S.newsCat = 'all';
    h += `<div class="chips" id="news-chips">${cats.map(k => `<button data-cat="${k}" class="${S.newsCat === k ? 'on' : ''}">${k === 'all' ? 'All' : CAT[k].emoji + ' ' + CAT[k].short[0] + CAT[k].short.slice(1).toLowerCase()}</button>`).join('')}</div>`;
    const list = news.filter(s => S.newsCat === 'all' || s.cat === S.newsCat);
    h += list.length ? list.slice(0, 150).map(storyItem).join('') : loadingOr('news', 'world news');
    h += `<p class="note">News summaries from ${link('https://en.wikipedia.org/wiki/Portal:Current_events', 'Wikipedia Current events')}, written by volunteers with links to the original reporting. Pins show the first place each story mentions.</p>`;
  } else if (t === 'conflicts') {
    const cn = news.filter(s => s.cat === 'conflict');
    h += `<div class="sec"><span>⚔️ Latest conflict news</span><span>${cn.length}</span></div>` + (cn.length ? cn.slice(0, 40).map(storyItem).join('') : loadingOr('news', 'conflict news'));
    h += `<div class="sec"><span>💥 Headlines from the last 24 hours</span><span>${warHeadlines.length || ''}</span></div>`;
    h += warHeadlines.length ? warHeadlines.slice(0, 25).map(x => headlineItem(x.title, x.url, `<span>${esc(x.domain || '')}</span><span>${x.country ? esc(x.country) + ' · ' : ''}${ago(x.time)}</span>`, '#ff6b6b')).join('') : loadingOr('warnews', 'war headlines');
    h += `<div class="sec"><span>🗺️ Ongoing armed conflicts</span><span>${conflicts.length || ''}</span></div>`;
    if (conflicts.length) {
      for (const [lv, info] of Object.entries(LEVELS)) {
        const list = conflicts.filter(c => c.level === lv);
        if (!list.length) continue;
        h += `<div class="sec" style="margin-top:8px"><span><span class="lvl" style="background:${info.color}">${info.label}</span> ${esc(info.note)}</span><span>${list.length}</span></div>`;
        h += list.map(c => `<div class="stat-row"><div class="info">${c.href ? link(c.href, c.name) : esc(c.name)}<small>${c.countries.map(esc).join(', ')}</small></div>${Lands.byMap[c.countries[0]] ? `<button class="go" data-country="${esc(c.countries[0])}">📍 Map</button>` : ''}</div>`).join('');
      }
      h += `<p class="note">Based on ${link('https://en.wikipedia.org/wiki/List_of_ongoing_armed_conflicts', 'Wikipedia\'s list of ongoing armed conflicts')}, sorted by how serious they are. On the globe these countries have stripes.</p>`;
    } else h += loadingOr('conflicts', 'the conflicts list');
  } else if (t === 'disasters') {
    const big = quakes.filter(q => q.mag >= 4.5).sort((a, b) => b.time - a.time);
    h += `<div class="sec"><span>🌍 Earthquakes of 4.5 or more, last 24 hours</span><span>${big.length}</span></div>`;
    h += big.length ? big.map(q => `<div class="item" style="--c:${qColor(q.mag)}"><div class="head"><span class="tag">M${q.mag.toFixed(1)}</span><span class="topic">${ago(q.time)}</span></div><div>${esc(q.place || '')}</div><div class="meta">${link(q.url, 'USGS')}<button class="go" data-quake="${esc(q.id)}">📍 Map</button></div></div>`).join('')
      : status.quakes && status.quakes.state === 'ok' ? '<div class="empty">No big earthquakes in the last day. 🙂</div>' : loadingOr('quakes', 'earthquakes');
    const ev = events.slice().sort((a, b) => (b.time || 0) - (a.time || 0));
    h += `<div class="sec"><span>🔥 Fires, storms and volcanoes</span><span>${ev.length}</span></div>`;
    h += ev.length ? ev.slice(0, 40).map(e => `<div class="item" style="--c:#ff9f43"><div class="head"><span class="tag">${EV_ICON[e.cat] || '⚠️'} ${esc(e.catTitle)}</span><span class="topic">${e.time ? ago(e.time) : ''}</span></div><div>${esc(e.title)}</div><div class="meta">${e.link ? link(e.link, 'Source') : ''}<button class="go" data-event="${esc(e.id)}">📍 Map</button></div></div>`).join('') : loadingOr('events', 'natural events');
    const dn = news.filter(s => s.cat === 'disaster');
    if (dn.length) h += `<div class="sec"><span>⚠️ Disaster news</span><span>${dn.length}</span></div>` + dn.map(storyItem).join('');
  } else if (t === 'tv') {
    const ch = TV.find(c => c[0] === tvPlaying);
    h += `<div class="sec"><span>📺 Live news TV</span><span>${ch ? 'On air' : 'pick a channel'}</span></div>`;
    h += ch ? `<div class="tv"><iframe src="https://www.youtube.com/embed/live_stream?channel=${ch[2]}&autoplay=1" title="${esc(ch[1])} live stream" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <div class="meta" style="margin:6px 0 4px"><b style="color:var(--text)">${esc(ch[1])}</b><span>${esc(ch[3])}</span>${link(`https://www.youtube.com/channel/${ch[2]}/live`, 'Open on YouTube')}</div>`
      : '<div class="tv tv-off"><div>📡<br>Choose a channel below to watch it live</div></div>';
    h += `<div class="tv-grid">${TV.map(([k, name, , where]) => `<button data-tv="${k}" class="${k === tvPlaying ? 'on' : ''}"><b>${esc(name)}</b><small>${esc(where)}</small></button>`).join('')}</div>`;
    h += `<p class="note">These are the channels' own live streams on YouTube. If one isn't live right now, try another one or open it on YouTube.</p>`;
  } else if (t === 'space') {
    h += `<div class="sec"><span>🛰️ The space station</span></div><div id="iss-card"></div>`;
    h += `<div class="sec"><span>🚀 Space news</span><span>${spaceNews.length || ''}</span></div>`;
    h += spaceNews.length ? spaceNews.map(a => headlineItem(a.title, a.url, `<span>${esc(a.site || '')}</span><span>${ago(a.time)}</span>`, '#8e9bff')).join('') : loadingOr('space', 'space news');
  } else if (t === 'tech') {
    h += `<div class="sec"><span>💻 What programmers read (Hacker News)</span><span>${tech.length || ''}</span></div>`;
    h += tech.length ? tech.map(a => headlineItem(a.title, a.url, `<span>▲ ${a.points ?? 0}</span>${link('https://news.ycombinator.com/item?id=' + a.id, `💬 ${a.comments ?? 0}`)}<span>${ago(a.time)}</span>`, '#ff8a3d')).join('') : loadingOr('tech', 'tech news');
  } else if (t === 'markets') {
    if (!markets) h += loadingOr('markets', 'market data');
    else {
      if (markets.crypto) {
        h += '<div class="sec"><span>🪙 Crypto in US dollars</span><span>24 h change</span></div><div class="cards">';
        [['bitcoin', 'Bitcoin', 'BTC'], ['ethereum', 'Ethereum', 'ETH'], ['solana', 'Solana', 'SOL'], ['dogecoin', 'Dogecoin', 'DOGE']].forEach(([id, name, sym]) => {
          const c = markets.crypto[id]; if (!c) return;
          const ch = c.usd_24h_change || 0;
          h += `<div class="card"><small>${name} · ${sym}</small><b>$${c.usd >= 100 ? Math.round(c.usd).toLocaleString() : c.usd.toFixed(c.usd < 1 ? 4 : 2)}</b><div class="${ch >= 0 ? 'up' : 'down'}" style="font-size:12px">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%</div></div>`;
        });
        h += '</div>';
      }
      if (markets.fx && markets.fx.rates) {
        h += `<div class="sec"><span>💱 1 US dollar =</span><span>${esc(markets.fx.date || '')}</span></div><div class="cards">`;
        const NAMES = { EUR: 'Euro', GBP: 'British pound', JPY: 'Japanese yen', CNY: 'Chinese yuan', INR: 'Indian rupee', CAD: 'Canadian dollar' };
        Object.entries(markets.fx.rates).forEach(([k, v]) => { h += `<div class="card"><small>${NAMES[k] || k}</small><b>${v >= 100 ? v.toFixed(1) : v.toFixed(3)}</b> <span style="color:var(--muted);font-size:12px">${k}</span></div>`; });
        h += '</div>';
      }
      h += `<p class="note">Crypto prices from ${link('https://www.coingecko.com/', 'CoinGecko')}. Currency rates from the European Central Bank via ${link('https://frankfurter.dev/', 'Frankfurter')} (updated on weekdays).</p>`;
    }
  } else if (t === 'history') {
    h += `<div class="chips" id="era-chips">${Object.entries(ERAS).map(([k, [n]]) => `<button data-era="${k}" class="${S.era === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    h += battlesInEra().map(b => `<div class="item" style="--c:#e0c070"><div class="head"><span class="tag">⚔️ ${yearStr(b.year)}</span><span class="topic">${esc(b.war)}</span></div><div><b>${esc(b.name)}</b></div><div style="color:var(--muted);font-size:13px">${esc(b.fact)}</div><div class="meta"><button class="go" data-battle="${esc(b.name)}">📍 Show on map</button>${link('https://en.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(b.name), 'Wikipedia')}</div></div>`).join('');
  } else if (t === 'status') {
    h += '<div class="sec"><span>📡 Where everything comes from</span><span>refreshes automatically</span></div>';
    h += Object.entries(FEED_INFO).map(([k, [name, src, url]]) => {
      const st = status[k];
      const state = st ? { ok: '✅ Live', loading: '⏳ Loading', error: '⚠️ ' + st.msg, idle: '💤 ' + st.msg }[st.state] : '💤 Not loaded yet';
      return `<div class="stat-row"><i class="dot ${st ? st.state : ''}"></i><div class="info"><b>${name}</b><small>${link(url, src)}${st && st.at ? ' · ' + ago(st.at) : ''}</small></div><span style="font-size:12px;text-align:right">${esc(state)}</span></div>`;
    }).join('');
    h += `<p class="note">Everything here comes from free, public data. If one shows ⚠, that service is busy or blocked on your network, and we keep asking. The globe, the facts, the time line and the quizzes are always here. This page never tracks people.</p>`;
  }
  body.innerHTML = h;
  if (t === 'space') renderISSCard();
}
function renderISSCard() {
  const el = $('iss-card'); if (!el) return;
  el.innerHTML = iss ? `<div class="cards"><div class="card"><small>Position</small><b style="font-size:13px">${dms(iss.latitude, 'N', 'S')}<br>${dms(iss.longitude, 'E', 'W')}</b></div>
    <div class="card"><small>Height</small><b>${Math.round(iss.altitude)} km</b></div><div class="card"><small>Speed</small><b>${Math.round(iss.velocity).toLocaleString()}</b> <span style="color:var(--muted);font-size:12px">km/h</span></div>
    <div class="card"><small>Light</small><b style="font-size:15px">${iss.visibility === 'daylight' ? '☀️ Sunlight' : '🌑 Shadow'}</b></div></div>
    <div class="meta" style="margin-top:8px"><button class="go" id="iss-go">📍 Show</button><button class="go" id="iss-follow">${followISS ? '⏹ Stop following' : '🎯 Follow it'}</button><span>It circles Earth about every 92 minutes.</span></div>` : loadingOr('iss', 'space station position');
}

function renderTicker() {   // one line on top: the newest headline
  const el = $('ticker'); if (!el) return; const s = news.slice().sort((a, b) => b.date - a.date)[0], bad = status.news && status.news.state === 'error';
  el.hidden = S.tab === 'today' || !(s || bad); el.textContent = s ? `Newest: ${s.text.length > 130 ? s.text.slice(0, 130) + '…' : s.text}` : "No live news right now: the news couldn't be loaded. We try again every minute.";
}
function tabClick(b) {   // buttons inside of these pages
  const d = b.dataset, on = k => { if (!S.layers[k]) { S.layers[k] = true; save(); if (window.Flat) Flat.layers(); } };
  if (d.cat) { S.newsCat = d.cat; save(); return renderTab(); } if (d.tv) { tvPlaying = tvPlaying === d.tv ? null : d.tv; return renderTab(); } if (d.era) { S.era = d.era; on('battles'); save(); paint('battles'); return renderTab(); }
  if (d.story) { const s = news[+d.story]; if (s && s.ll) { on('news'); showItem(newsItem(s)); } } if (d.quake) { const q = quakes.find(x => x.id === d.quake); if (q) { on('quakes'); showItem(quakeItem(q)); } } if (d.event) { const x = events.find(q => q.id === d.event); if (x) { on('events'); showItem(eventItem(x)); } }
  if (d.country) { const l = Lands.byMap[d.country]; if (l) { on('conflicts'); showLand(l.cc); } } if (d.battle) { const x = BATTLES.find(q => q.name === d.battle); if (x) { on('battles'); showItem(battleItem(x)); } }
  if (b.id === 'iss-go' && iss) { on('iss'); showItem(issItem()); } if (b.id === 'iss-follow') { followISS = !followISS; on('iss'); if (followISS && iss) look([iss.latitude, iss.longitude], 1.8); renderISSCard(); }
}
