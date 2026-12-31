// World Watch: the detailed map, down to the streets (Leaflet). Same pins, zones and pop-ups as always; it's only loaded when somebody opens it.
'use strict';
const Flat = (() => {
// A name for a map pin, for people who use a screen reader (or hover over it)
const named = (m, name) => m.on('add', () => { const el = m.getElement && m.getElement(); if (el) { el.setAttribute('aria-label', name); el.title = name.length > 90 ? name.slice(0, 88) + '…' : name; } });
const CAN_HOVER = matchMedia('(hover: hover)').matches;
const pulseIcon = c => L.divIcon({ className: 'ww-icon', html: `<div class="pulse" style="--c:${c}"></div>`, iconSize: [22, 22] });
const dms = (v, pos, neg) => { const a = Math.abs(v), g = Math.floor(a), m = Math.floor((a - g) * 60); return `${g}°${String(m).padStart(2, '0')}′${v >= 0 ? pos : neg}`; };
// SVG (not canvas) so clicks pass through empty space to the conflict zones underneath
const map = L.map('map', { zoomControl: false, worldCopyJump: true, minZoom: 1.5, maxZoom: 18, zoomSnap: 0.5 }).setView([24, 18], innerWidth < 700 ? 2 : 2.5);
map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
[['night', 350], ['zones', 360], ['borders', 370]].forEach(([n, z]) => {
  map.createPane(n); map.getPane(n).style.zIndex = z;
  if (n !== 'zones') map.getPane(n).style.pointerEvents = 'none';
});
const zoneRenderer = L.svg({ pane: 'zones' });
const FLY = 1.6;   // seconds; Leaflet's default can take 3+ s for long trips
const fly = (ll, z) => map.flyTo(ll, z, { duration: FLY });

const BASES = {
  satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community' }),
  // Esri's dark gray canvas: free, no API key (CARTO's dark tiles now need one)
  dark: L.layerGroup([
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, maxNativeZoom: 16, attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ' }),
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 16 }),
  ]),
  streets: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }),
};
let baseLayer = null;
function setBase(b) {
  if (!BASES[b]) b = 'dark';
  if (baseLayer) baseLayer.remove();
  S.base = b; baseLayer = BASES[b].addTo(map);
  save();
}

const groups = {}; Object.keys(DEFAULT_LAYERS).forEach(k => groups[k] = L.layerGroup()); const scanLayer = L.layerGroup().addTo(map), starred = L.layerGroup().addTo(map);
function layers() { for (const [k, on] of Object.entries(S.layers)) { if (!groups[k]) continue; if (on) groups[k].addTo(map); else groups[k].remove(); } }
// The map data joins shapes across the 180° line (fine on a globe). On a flat map that draws a
// stripe across the whole world (Russia, Fiji), so "unwrap" each ring and keep it on the main copy.
function unwrapRing(ring) {
  let off = 0;
  const out = ring.map((p, i) => {
    if (i) { const d = p[0] - ring[i - 1][0]; if (d > 180) off -= 360; else if (d < -180) off += 360; }
    return [p[0] + off, p[1]];
  });
  const mean = out.reduce((s, p) => s + p[0], 0) / out.length;
  const shift = mean > 180 ? -360 : mean < -180 ? 360 : 0;
  return shift ? out.map(p => [p[0] + shift, p[1]]) : out;
}
function unwrapGeometry(g) {
  if (g && g.type === 'Polygon') g.coordinates = g.coordinates.map(unwrapRing);
  else if (g && g.type === 'MultiPolygon') {
    const polys = g.coordinates.map(p => p.map(unwrapRing));
    // keep every piece on the same side as the biggest one (Russia's islands stay next to Russia)
    const mid = ring => ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const m = mid(polys.reduce((a, b) => b[0].length > a[0].length ? b : a)[0]);
    g.coordinates = polys.map(p => { const d = mid(p[0]) - m, sh = d > 180 ? -360 : d < -180 ? 360 : 0; return sh ? p.map(r => r.map(q => [q[0] + sh, q[1]])) : p; });
  }
}
let shapes = [], countryLayers = {};
getJSON('../lib/countries-110m.json', 20000).then(topo => { shapes = topojson.feature(topo, topo.objects.countries).features.filter(f => f.properties.name !== 'Antarctica'); shapes.forEach(f => unwrapGeometry(f.geometry)); L.geoJSON({ type: 'FeatureCollection', features: shapes }, { pane: 'borders', interactive: false, style: { color: '#3fd0ff', weight: 0.7, opacity: 0.45, fill: false } }).addTo(groups.borders); PAINT.conflicts(); }).catch(() => {});
let nightPolys = [];
function night() {
  const sun = Geo.sun(Date.now()), rad = Math.PI / 180, lat = Math.abs(sun[0]) < .05 ? .05 : sun[0], pts = []; for (let lon = -180; lon <= 180; lon += 2) pts.push([Math.atan(-Math.cos((lon - sun[1]) * rad) / Math.tan(lat * rad)) / rad, lon]); const pole = lat > 0 ? -90 : 90; pts.push([pole, 180], [pole, -180]);
  const copies = [-360, 0, 360].map(o => pts.map(([a, b]) => [a, b + o])); if (!nightPolys.length) nightPolys = copies.map(c => L.polygon(c, { pane: 'night', stroke: false, fillColor: '#000610', fillOpacity: 0.42, interactive: false }).addTo(groups.night)); else nightPolys.forEach((p, i) => p.setLatLngs(copies[i]));
}
function newsPins() {
  groups.news.clearLayers();
  const seen = {};
  news.forEach(s => {
    if (!s.ll) return;
    const key = s.ll.map(v => v.toFixed(1)).join();
    const k = seen[key] = (seen[key] || 0) + 1;
    const r = k > 1 ? 0.35 * Math.sqrt(k) : 0, ang = k * 2.4;
    const c = CAT[s.cat];
    s.marker = named(L.marker([s.ll[0] + Math.sin(ang) * r, s.ll[1] + Math.cos(ang) * r], {
      icon: L.divIcon({ className: 'ww-icon', html: `<div class="pin ${s.cat}" style="--c:${CAT_BG[s.cat]}">${c.emoji}</div>`, iconSize: [24, 24] }),
      riseOnHover: true, zIndexOffset: s.cat === 'conflict' ? 500 : 0,
    }), `${c.short}: ${s.topic || s.text}${s.place ? ' (' + s.place + ')' : ''}`).bindPopup(() => storyPopup(s), { maxWidth: 320 }).addTo(groups.news);
  });
}
function storyPopup(s) {
  const c = CAT[s.cat];
  return `<div class="pp-cat" style="color:${c.color}">${c.emoji} ${cap1(c.short.toLowerCase())}</div>${s.topic ? `<div class="pp-topic">${esc(s.topic)}</div>` : ''}
    <div>${esc(s.text)}</div><div class="pp-meta">📍 ${esc(s.place || '')} · ${fmtDay(s.date)}</div>
    <div class="pp-links">${s.sources.slice(0, 4).map(x => link(x.href, x.label)).join('')}${link(dayUrl(s.date), 'Wikipedia')}</div>`;
}

function conflictPopup(name) {
  const list = (conflictByCountry[name] || []).slice().sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank);
  return `<div class="pp-cat" style="color:${LEVELS[worstLevel(name)].color}">⚔ Ongoing conflict</div><b>${esc(name)}</b>
    <ul class="pp-list">${list.map(c => `<li><span class="lvl" style="background:${LEVELS[c.level].color}">${LEVELS[c.level].label}</span> ${c.href ? link(c.href, c.name) : esc(c.name)}</li>`).join('')}</ul>
    <div class="pp-meta">Source: ${link('https://en.wikipedia.org/wiki/List_of_ongoing_armed_conflicts', 'Wikipedia list of ongoing armed conflicts')}</div>`;
}
const quakePopup = q => `<div class="pp-cat" style="color:${qColor(q.mag)}">🌍 Earthquake</div><b>Magnitude ${q.mag.toFixed(1)}</b><div>${esc(q.place || '')}</div>
  <div class="pp-meta">${ago(q.time)} · depth ${Math.round(q.depth)} km${q.tsunami ? ' · 🌊 tsunami alert issued' : ''}</div><div class="pp-links">${link(q.url, 'USGS details')}</div>`;

const issPopup = () => iss ? `<div class="pp-cat" style="color:var(--cyan)">🛰 The space station</div>
  <div>Height: <b>${Math.round(iss.altitude)} km</b><br>Speed: <b>${Math.round(iss.velocity).toLocaleString()} km/h</b><br>${iss.visibility === 'daylight' ? '☀️ In sunlight' : '🌑 In Earth\'s shadow'}</div>
  <div class="pp-meta">${dms(iss.latitude, 'N', 'S')} ${dms(iss.longitude, 'E', 'W')}</div>` : 'Loading…';
function battlePins() {
  groups.battles.clearLayers();
  battlesInEra().forEach(b => {
    b.marker = named(L.marker(b.ll, { icon: L.divIcon({ className: 'ww-icon', html: '<div class="battle">⚔️</div>', iconSize: [20, 20] }) }), `Battle: ${b.name}, ${yearStr(b.year)}`)
      .bindPopup(() => `<div class="pp-cat" style="color:#e0c070">🏰 ${esc(b.war)}</div><b>${esc(b.name)}</b> · ${yearStr(b.year)}<div style="margin-top:4px">${esc(b.fact)}</div>
        <div class="pp-links">${link('https://en.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(b.name), 'Read more on Wikipedia')}</div>`, { maxWidth: 300 })
      .addTo(groups.battles);
  });
}

let issMarker = null, radarLayer = null;
const PAINT = {
  news: newsPins, battles: battlePins,
  conflicts() { if (!shapes.length) return; const countries = shapes;
    groups.conflicts.clearLayers(); countryLayers = {};
    const feats = countries.filter(f => conflictByCountry[f.properties.name]);
    L.geoJSON({ type: 'FeatureCollection', features: feats }, {
      pane: 'zones', renderer: zoneRenderer, bubblingMouseEvents: false,
      style: f => { const lv = LEVELS[worstLevel(f.properties.name)]; return { color: lv.color, weight: 1.2, opacity: 0.9, fillColor: lv.color, fillOpacity: lv.op, className: 'zone ' + worstLevel(f.properties.name) }; },
      onEachFeature: (f, layer) => {
        const n = f.properties.name;
        countryLayers[n] = layer;
        layer.bindPopup(() => conflictPopup(n), { maxWidth: 320 });
        if (CAN_HOVER) layer.bindTooltip(`${esc(n)} · ${LEVELS[worstLevel(n)].label}`, { sticky: true, direction: 'top', offset: [0, -6], className: 'ww-tip' });
      },
    }).addTo(groups.conflicts);
  },
  warnews() {
      groups.warnews.clearLayers();
      warSpots.forEach(s => {
        L.circleMarker(s.ll, { radius: Math.min(22, 4 + Math.sqrt(s.count) * 2), color: '#ff3b3b', weight: 1, fillColor: '#ff3b3b', fillOpacity: 0.28, bubblingMouseEvents: false })
          .bindPopup(() => `<div class="pp-cat" style="color:#ff6b6b">💥 Reports about fighting</div><b>${esc(s.name)}</b> · ${s.count} report${s.count === 1 ? '' : 's'} in the last day
            <ul class="pp-list">${s.items.map(i => `<li>${link(i.url, i.title)}</li>`).join('')}</ul><div class="pp-meta">Source: GDELT Project</div>`, { maxWidth: 330 })
          .addTo(groups.warnews);
      });
      // radar pings on the places with the most reports
      warSpots.slice().sort((a, b) => b.count - a.count).slice(0, 8).forEach(s => L.marker(s.ll, { icon: pulseIcon('#ff3b3b'), interactive: false, keyboard: false }).addTo(groups.warnews));
  },
  quakes() {
    groups.quakes.clearLayers();
    quakes.slice().sort((a, b) => a.mag - b.mag).forEach(q => {
      q.layer = L.circleMarker(q.ll, { radius: 3 + Math.pow(Math.max(q.mag, 0), 1.7) * 0.9, color: qColor(q.mag), weight: 1.5, fillColor: qColor(q.mag), fillOpacity: 0.35, bubblingMouseEvents: false })
        .bindPopup(() => quakePopup(q)).addTo(groups.quakes);
      if (Date.now() - q.time < 3 * 3600e3 && q.mag >= 4) L.marker(q.ll, { icon: pulseIcon(qColor(q.mag)), interactive: false, keyboard: false }).addTo(groups.quakes);
    });
  },
  events() {
    groups.events.clearLayers();
    events.forEach(e => {
      if (e.track) L.polyline(e.track, { color: '#9be7ff', weight: 1.5, opacity: 0.6, dashArray: '4 4', interactive: false }).addTo(groups.events);
      e.layer = named(L.marker(e.ll, { icon: L.divIcon({ className: 'ww-icon', html: `<div class="emo">${EV_ICON[e.cat] || '⚠️'}</div>`, iconSize: [20, 20] }) }), `${e.catTitle}: ${e.title}`)
        .bindPopup(() => `<div class="pp-cat" style="color:#ff9f43">${EV_ICON[e.cat] || '⚠️'} ${esc(e.catTitle)}</div><b>${esc(e.title)}</b>
          <div class="pp-meta">${e.time ? 'updated ' + ago(e.time) : ''}${e.mag ? ` · ${e.mag} ${esc(e.unit || '')}` : ''}</div><div class="pp-links">${e.link ? link(e.link, 'Source') : ''}${link('https://eonet.gsfc.nasa.gov/', 'NASA EONET')}</div>`)
        .addTo(groups.events);
    });
  },
  iss() { if (!iss) return; const d = iss;
    const ll = [d.latitude, d.longitude];
    if (!issMarker) issMarker = named(L.marker(ll, { icon: L.divIcon({ className: 'ww-icon', html: '<div class="iss">🛰️</div>', iconSize: [30, 30] }), zIndexOffset: 2000 }), 'The space station')
      .bindPopup(() => issPopup()).addTo(groups.iss);
    else issMarker.setLatLng(ll);
    if (issMarker.isPopupOpen()) issMarker.setPopupContent(issPopup());
    if (followISS) map.panTo(ll, { animate: true });
  },
  issPath() { const pts = issTrack;
    groups.iss.eachLayer(l => { if (l instanceof L.Polyline) groups.iss.removeLayer(l); });
    let seg = [];
    pts.forEach((p, i) => {
      if (i && Math.abs(p[1] - pts[i - 1][1]) > 180) { L.polyline(seg, { color: '#3fd0ff', weight: 1.5, opacity: 0.7, dashArray: '6 6', interactive: false }).addTo(groups.iss); seg = []; }
      seg.push(p);
    });
    if (seg.length) L.polyline(seg, { color: '#3fd0ff', weight: 1.5, opacity: 0.7, dashArray: '6 6', interactive: false }).addTo(groups.iss);
  },
  radar() { const url = radarUrl; if (!url) return;
    if (!radarLayer) radarLayer = L.tileLayer(url, { opacity: 0.65, zIndex: 10, maxNativeZoom: 7, maxZoom: 18, attribution: 'Radar &copy; <a href="https://www.rainviewer.com/">RainViewer</a>' }).addTo(groups.radar);
    else radarLayer.setUrl(url);
  },
};
// ===================== Flights (OpenSky) =====================
const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.9 0 1.4.8 1.4 1.8V9l7.6 4.4v2.1l-7.6-2.3v4.9l2.3 1.7v1.7L12 20.6l-3.7.9v-1.7l2.3-1.7v-4.9L3 15.5v-2.1L10.6 9V3.3c0-1 .5-1.8 1.4-1.8z"/></svg>';
async function flights() {
  groups.flights.clearLayers();
  if (map.getZoom() < 6) { setStatus('flights', 'idle', 'Zoom in closer to see planes'); return; }
  const b = map.getBounds();
  const d = await getJSON(`https://opensky-network.org/api/states/all?lamin=${b.getSouth().toFixed(2)}&lomin=${wrapLon(b.getWest()).toFixed(2)}&lamax=${b.getNorth().toFixed(2)}&lomax=${wrapLon(b.getEast()).toFixed(2)}`, 15000);
  let n = 0;
  (d.states || []).slice(0, 500).forEach(s => {
    const [, callsign, country, , , lon, lat, alt, onGround, vel, track] = s;
    if (lat == null || lon == null || onGround) return;
    n++;
    L.marker([lat, lon], { icon: L.divIcon({ className: 'ww-icon', html: `<div class="plane" style="transform:rotate(${track || 0}deg)">${PLANE}</div>`, iconSize: [18, 18] }) })
      .bindPopup(() => `<div class="pp-cat" style="color:#ffd23f">✈ Flight ${esc((callsign || '').trim() || '(no callsign)')}</div>From: ${esc(country || '?')}<br>
        Altitude: <b>${alt != null ? Math.round(alt * 3.281).toLocaleString() + ' ft' : '?'}</b><br>Speed: <b>${vel != null ? Math.round(vel * 3.6) + ' km/h' : '?'}</b>
        <div class="pp-meta">Live data: OpenSky Network</div>`).addTo(groups.flights);
  });
  setStatus('flights', 'ok', 'in view', n);
}

function scanHTML(ll, label, place, wx) {
  const lat = ll.lat, lon = wrapLon(ll.lng);
  let h = `<div class="scan-card"><div class="sc-title">📍 Here</div><div class="sc-coords">${dms(lat, 'N', 'S')} &nbsp;${dms(lon, 'E', 'W')}</div>`;
  if (!place) return h + '<div class="sc-near">⏳ Looking…</div></div>';
  let country = null;
  if (place.status === 'fulfilled' && place.value && place.value.address) {
    const a = place.value.address; country = a.country;
    h += `<div class="sc-place">📍 ${esc(label || [a.city || a.town || a.village || a.hamlet || a.county || a.state, a.country].filter(Boolean).join(', ') || place.value.display_name)}</div>`;
  } else if (label) h += `<div class="sc-place">📍 ${esc(label)}</div>`;
  else h += `<div class="sc-near" style="color:var(--muted)">📍 Ocean or remote area</div>`;
  if (wx.status === 'fulfilled' && wx.value && wx.value.current) {
    const c = wx.value.current;
    let time = '';
    try { time = new Intl.DateTimeFormat([], { timeZone: wx.value.timezone, weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date()); } catch (e) {}
    h += `<div class="sc-grid"><div><small>Local time</small><b>${esc(time || '?')}</b></div><div><small>Weather</small><b>${wxEmoji(c.weather_code, c.is_day)} ${Math.round(c.temperature_2m)}°C / ${Math.round(c.temperature_2m * 9 / 5 + 32)}°F</b></div>
      <div><small>Sky</small><b>${esc(WX[c.weather_code] || '—')}</b></div><div><small>Height</small><b>${Math.round(wx.value.elevation)} m</b></div></div>`;
  }
  const near = nearby(lat, lon, country);
  if (near.length) h += '<div class="sc-sub">Close by</div>' + near.map(n => `<div class="sc-near">${n}</div>`).join('');
  return h + '</div>';
}
let scanSeq = 0;
async function scan(ll, label) {
  const id = ++scanSeq;
  scanLayer.clearLayers();
  L.marker(ll, { icon: L.divIcon({ className: 'ww-icon', html: '<div class="scan"><i></i><i></i><i></i><b></b></div>', iconSize: [90, 90] }), interactive: false, keyboard: false }).addTo(scanLayer);
  const popup = L.popup({ maxWidth: 310, offset: [0, -24], autoPanPadding: [30, 30] }).setLatLng(ll).setContent(scanHTML(ll, label)).openOn(map);
  popup.on('remove', () => { if (id === scanSeq) scanLayer.clearLayers(); });
  const lat = ll.lat.toFixed(4), lon = wrapLon(ll.lng).toFixed(4);
  const res = await Promise.allSettled([
    nominatim(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=en`),
    getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`, 10000),
  ]);
  if (id === scanSeq && map.hasLayer(popup)) popup.setContent(scanHTML(ll, label, res[0], res[1]));
}
map.on('click', e => scan(e.latlng));

// Pop-ups open clear of the Layers box, and Escape closes them
let popFrom = null;
function popRoom() {
  const m = map.getContainer().getBoundingClientRect(), side = false, l = m;
  Object.assign(L.Popup.prototype.options, { autoPanPaddingTopLeft: [side && l.left - m.left < m.width / 2 ? Math.round(l.right - m.left + 12) : 12, 12], autoPanPaddingBottomRight: [12, 12] });
}
map.on('preclick click keypress', popRoom); addEventListener('resize', popRoom); popRoom();
map.on('popupopen', e => { popFrom = e.popup._source && e.popup._source.getElement && e.popup._source.getElement(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !document.querySelector('.leaflet-popup')) return;
  map.closePopup(); if (popFrom && popFrom.isConnected && popFrom.tabIndex >= 0) popFrom.focus({ preventScroll: true });
});
let flightTimer = null;
map.on('moveend', () => {
  if (!S.layers.flights) return;
  clearTimeout(flightTimer);
  // reload for the new view, but at most every 10 s while planes are showing (OpenSky has a daily limit)
  const showing = status.flights && status.flights.state === 'ok';
  flightTimer = setTimeout(() => runFeed('flights'), showing ? Math.max(1200, (lastRun.flights || 0) + 10000 - Date.now()) : 600);
});

// The link remembers where you're looking: …/world-watch/#lat,lon,zoom
const api = { PAINT, layers, flights, own: '', view: () => { const c = map.getCenter(); return [c.lat, wrapLon(c.lng), map.getZoom()]; }, base: setBase, zoom: n => map.setZoom(map.getZoom() + n), fly: (ll, z) => calm() ? map.setView(ll, z, { animate: false }) : fly(ll, z), show(v) { map.invalidateSize(); map.setView([Math.max(-80, Math.min(80, v[0])), v[1]], v[2], { animate: false }); layers(); } };
map.on('moveend', () => { if ($('map').hidden) return; const c = map.getCenter(); api.own = `#${c.lat.toFixed(3)},${wrapLon(c.lng).toFixed(3)},${map.getZoom()}`; history.replaceState(null, '', api.own); }); new ResizeObserver(() => map.invalidateSize()).observe($('map'));
let bad = 0, good = 0; map.on('layeradd', e => { if (e.layer instanceof L.TileLayer && !e.layer._heard) { e.layer._heard = 1; e.layer.on('tileload', () => good++).on('tileerror', () => { if (++bad === 6 && !good) GS.toast("📡 The map pictures don't load here. The outlines and the globe still work."); }); } });
setBase(S.base); night(); setInterval(night, 60000); ['news', 'warnews', 'quakes', 'events', 'iss', 'issPath', 'radar', 'battles'].forEach(k => { if (k !== 'issPath' || issTrack.length) PAINT[k](); }); map.on('dragstart', () => { followISS = false; });
return api;
})();
window.Flat = Flat;
