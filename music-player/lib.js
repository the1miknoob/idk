'use strict';
// The player's sums: lyrics files, equalizer curves, loudness, keys, albums, artists, smart lists and statistics.
// No page needed: the tests run all of this in Node.
(function (root) {
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim();
  const byName = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });

  // ---------- Lyrics: "[01:23.45]Some words" ----------
  const Lrc = {
    // → { lines: [{ t, text }], timed, info: { ti, ar … } }. Text without times gives lines without t.
    parse(text) {
      const lines = [], info = {}, plain = []; let shift = 0;
      for (let row of String(text || '').slice(0, 200000).replace(/\r\n?/g, '\n').split('\n')) {
        row = row.replace(/^\ufeff/, '').trimEnd(); const times = []; let m;
        while ((m = /^\s*\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/.exec(row))) { times.push(+m[1] * 60 + +m[2] + (m[3] ? +m[3] / Math.pow(10, m[3].length) : 0)); row = row.slice(m[0].length); }
        if (!times.length && (m = /^\s*\[([a-z#]{2,10}):(.*)\]\s*$/i.exec(row))) { const k = m[1].toLowerCase(); if (k === 'offset') shift = (parseInt(m[2], 10) || 0) / 1000; else info[k] = m[2].trim().slice(0, 200); continue; }
        const words = row.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
        if (times.length) for (const t of times) lines.push({ t, text: words }); else plain.push(words);
      }
      if (lines.length) { lines.sort((a, b) => a.t - b.t); for (const l of lines) l.t = Math.max(0, Math.round((l.t - shift) * 100) / 100); return { lines, timed: true, info }; }
      while (plain.length && !plain[0]) plain.shift(); while (plain.length && !plain[plain.length - 1]) plain.pop();
      return { lines: plain.map(text => ({ text })), timed: false, info };
    },
    stamp: t => { const c = Math.round(Math.max(0, t) * 100); return `[${String(Math.floor(c / 6000)).padStart(2, '0')}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}]`; },
    write(lines, info = {}) { return Object.entries(info).filter(e => e[1]).map(([k, v]) => `[${k}:${String(v).replace(/[\]\n]/g, ' ')}]\n`).join('') + lines.map(l => (l.t == null ? '' : Lrc.stamp(l.t)) + l.text).join('\n') + '\n'; },
    at(lines, t) { let a = 0, b = lines.length; while (a < b) { const m = a + b >> 1; if (lines[m].t <= t) a = m + 1; else b = m; } return a - 1; },   // which line is sung now? -1: before the first
  };

  // ---------- Equalizer: ten bands ----------
  const BANDS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000], WIDTH = 1.1;
  // ✏️ EDIT: the ready curves (how much louder or quieter each band gets, from deep to high)
  const PRESETS = [
    ['Flat', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], ['Bass boost', [7, 6, 4, 2, 0, 0, 0, 0, 0, 0]], ['Big bass', [10, 9, 6, 2, -1, -1, 0, 1, 1, 1]], ['Clear voices', [-4, -3, -1, 0, 2, 4, 4, 3, 1, 0]],
    ['Sparkle', [0, 0, 0, 0, 0, 0, 1, 3, 5, 6]], ['Party', [6, 5, 2, 0, -2, -1, 1, 3, 4, 5]], ['Warm', [2, 3, 3, 2, 1, 0, -1, -2, -3, -4]], ['Quiet listening', [6, 5, 3, 1, 0, 0, 1, 2, 4, 5]],
    ['Small speaker', [-8, -4, 4, 4, 2, 0, 1, 3, 4, 2]], ['Late at night', [-9, -7, -4, -1, 0, 1, 1, 0, -2, -4]], ['Old radio', [-15, -15, -9, -2, 3, 6, 5, -2, -12, -15]], ['Under water', [4, 4, 3, 0, -5, -10, -14, -15, -15, -15]],
  ];
  const kind = i => i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking', place = i => i === 0 ? 45 : i === BANDS.length - 1 ? 12000 : BANDS[i];
  // How much a filter changes one tone, in dB (the same sums as the browser's own filters)
  function filter(type, f0, gain, q, sr) {
    const A = Math.pow(10, gain / 40), w = 2 * Math.PI * f0 / sr, c = Math.cos(w), s = Math.sin(w); let b0, b1, b2, a0, a1, a2;
    if (type === 'peaking') { const al = s / (2 * q); b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
    else { const al = s / 2 * Math.SQRT2 * 2 * Math.sqrt(A), k = type === 'lowshelf' ? 1 : -1; b0 = A * (A + 1 - k * (A - 1) * c + al); b1 = k * 2 * A * (A - 1 - k * (A + 1) * c); b2 = A * (A + 1 - k * (A - 1) * c - al); a0 = A + 1 + k * (A - 1) * c + al; a1 = -k * 2 * (A - 1 + k * (A + 1) * c); a2 = A + 1 + k * (A - 1) * c - al; }
    return f => { const p = 2 * Math.PI * f / sr, c1 = Math.cos(p), s1 = Math.sin(p), c2 = Math.cos(2 * p), s2 = Math.sin(2 * p), nr = b0 + b1 * c1 + b2 * c2, ni = b1 * s1 + b2 * s2, dr = a0 + a1 * c1 + a2 * c2, di = a1 * s1 + a2 * s2; return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di)); };
  }
  const EQ = {
    BANDS, PRESETS, WIDTH, kind, place, filter,
    curve(gains, tones, sr = 44100, more = []) { const all = gains.map((g, i) => g ? filter(kind(i), place(i), g, WIDTH, sr) : null).filter(Boolean).concat(more); return tones.map(f => all.reduce((s, fn) => s + fn(f), 0)); },
    room(gains) { const top = Math.max(0, ...EQ.curve(gains, BANDS)); return Math.pow(10, -top * .5 / 20); },   // louder bands need some room, or it crackles
    good: g => Array.isArray(g) && g.length === BANDS.length && g.every(v => Number.isFinite(v) && Math.abs(v) <= 15),
    name(gains) { const p = PRESETS.find(p => p[1].every((v, i) => v === gains[i])); return p ? p[0] : ''; },
  };

  // ---------- Loudness, and one song into the next ----------
  const TARGET = -13;   // ✏️ EDIT: how loud all songs should be (lower: quieter)
  const level = m => { if (!m) return 1; const l = Number.isFinite(m.lufs) ? m.lufs : Number.isFinite(m.gain) ? -18 - m.gain : null; if (l === null || l < -60) return 1; const db = Math.max(-14, Math.min(9, TARGET - l)), v = Math.pow(10, db / 20); return Math.min(v, Math.max(1, 1.25 / (m.peak || 1))); };
  // a, b: { dur, from, to } of this song and the next → when the next one starts (end), at which second (start) and how long both sound (fade)
  function plan(a, b, cross, tight) {
    const end = tight && a.to > 1 && a.to < a.dur ? a.to : a.dur, start = tight && b.from > 0 && b.from < b.dur / 2 ? Math.max(0, b.from - .005) : 0;
    const fade = cross > 0 ? Math.max(.03, Math.min(cross, (end - 0) / 3, ((b.to || b.dur) - start) / 3)) : .03;
    return { end: Math.max(0, end - fade), start, fade };
  }

  // ---------- Keys ----------
  const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const Keys = {
    name: k => Number.isInteger(k) && k >= 0 && k < 24 ? NOTES[k % 12] + (k > 11 ? ' minor' : ' major') : '',
    fits(a, b) {   // sound good together: the same key, its neighbours in fifths, and its major or minor partner
      if (!Keys.name(a) || !Keys.name(b)) return false; const wheel = k => (k > 11 ? (k - 12 + 3) * 7 : k * 7) % 12, d = (wheel(a) - wheel(b) + 12) % 12, same = a > 11 === b > 11;
      return d === 0 || same && (d === 1 || d === 11);
    },
    parse(s) { const m = /^\s*([A-Ga-g])\s*([#♯b♭]?)\s*(m(?!aj)|min|minor)?/.exec(String(s || '')); if (!m) return null; const n = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()] + (/[#♯]/.test(m[2]) ? 1 : m[2] ? -1 : 0); return (n + 12) % 12 + (m[3] ? 12 : 0); },
  };

  // ---------- Albums and artists. A song here: { id, name, artist, album, albumArtist, track, disc, year … } ----------
  const lead = s => String(s || '').replace(/\s*[([]?\b(feat|ft|featuring)\b\.?.*$/i, '').trim();
  function group(songs, of) { const m = new Map(); for (const s of songs) { const k = of(s); if (!k) continue; const n = norm(k); if (!m.has(n)) m.set(n, { name: k, songs: [] }); m.get(n).songs.push(s); } return [...m.values()]; }
  const inOrder = (a, b) => (a.disc || 1) - (b.disc || 1) || (a.track || 999) - (b.track || 999) || byName(a.name, b.name);
  function albums(songs) {
    const out = [];
    for (const g of group(songs, s => s.album)) {
      const who = group(g.songs, s => s.albumArtist || lead(s.artist) || '?'), mixed = !g.songs.some(s => s.albumArtist) && who.length > 2 && Math.max(...who.map(w => w.songs.length)) <= g.songs.length / 2;
      for (const p of mixed ? [{ name: 'Different artists', songs: g.songs }] : who) out.push({ key: norm(g.name) + '|' + norm(p.name), name: g.name, artist: p.name === '?' ? '' : p.name, year: Math.max(0, ...p.songs.map(s => s.year || 0)) || null, songs: p.songs.sort(inOrder) });
    }
    return out.sort((a, b) => byName(a.name, b.name));
  }
  const artists = songs => group(songs, s => lead(s.artist)).map(g => ({ key: norm(g.name), name: g.name, songs: g.songs.sort((a, b) => byName(a.album || '\uffff', b.album || '\uffff') || inOrder(a, b)) })).sort((a, b) => byName(a.name, b.name));

  // ---------- Smart lists: rules that find songs by themselves ----------
  // kind n: a number, t: text, y: yes or no. A song also has plays, last and added (times), fav, secs, bpm, energy, key
  const FIELDS = { artist: ['Artist', 't'], name: ['Name', 't'], album: ['Album', 't'], genre: ['Kind of music', 't'], year: ['Year', 'n'], bpm: ['Beats a minute', 'n'], energy: ['Energy (0 to 100)', 'n'], mins: ['Length in minutes', 'n'], plays: ['Times played', 'n'], added: ['Days since added', 'n'], last: ['Days since played', 'n'], fav: ['Favorite', 'y'], words: ['Has lyrics', 'y'] };
  const DAY = 864e5, value = (s, f, now) => f === 'mins' ? (s.secs || 0) / 60 : f === 'added' ? (now - (s.added || 0)) / DAY : f === 'last' ? (s.last ? (now - s.last) / DAY : 99999) : s[f];
  function match(s, r, now) {
    const f = FIELDS[r.f]; if (!f) return true; const v = value(s, r.f, now);
    if (f[1] === 'y') return !!v === (r.v !== false && r.v !== 'no');
    if (f[1] === 't') { const a = norm(v), b = norm(r.v); return !b || (r.op === 'not' ? !a.includes(b) : r.op === 'is' ? a === b : a.includes(b)); }
    const n = parseFloat(r.v); if (!Number.isFinite(n)) return true; if (v == null || !Number.isFinite(+v)) return false; return r.op === '<' ? v < n : r.op === '=' ? Math.round(v) === Math.round(n) : v > n;
  }
  const SORTS = { plays: (a, b) => (b.plays || 0) - (a.plays || 0), added: (a, b) => (b.added || 0) - (a.added || 0), last: (a, b) => (b.last || 0) - (a.last || 0), bpm: (a, b) => (a.bpm || 999) - (b.bpm || 999), energy: (a, b) => (b.energy || 0) - (a.energy || 0), name: (a, b) => byName(a.name, b.name) };
  function smart(songs, list, now = Date.now()) {
    const rules = Array.isArray(list.rules) ? list.rules : [], hit = s => list.any && rules.length ? rules.some(r => match(s, r, now)) : rules.every(r => match(s, r, now));
    const out = songs.filter(hit); if (SORTS[list.sort]) out.sort(SORTS[list.sort]); return list.limit > 0 ? out.slice(0, list.limit) : out;
  }
  // ✏️ EDIT: the lists that are always there
  const READY = [
    { id: 'fav', icon: '❤', name: 'Favorites', rules: [{ f: 'fav' }], sort: 'name' }, { id: 'top', icon: '🔥', name: 'Most played', rules: [{ f: 'plays', op: '>', v: 0 }], sort: 'plays', limit: 50 },
    { id: 'new', icon: '✨', name: 'New here', rules: [{ f: 'added', op: '<', v: 30 }], sort: 'added', limit: 50 }, { id: 'never', icon: '🎁', name: 'Never played yet', rules: [{ f: 'plays', op: '<', v: 1 }], sort: 'added' },
    { id: 'old', icon: '🕒', name: 'Long time no hear', rules: [{ f: 'plays', op: '>', v: 0 }, { f: 'last', op: '>', v: 21 }], sort: 'plays' }, { id: 'power', icon: '⚡', name: 'Full of energy', rules: [{ f: 'energy', op: '>', v: 62 }], sort: 'energy' },
    { id: 'calm', icon: '🌿', name: 'Calm songs', rules: [{ f: 'energy', op: '<', v: 42 }], sort: 'name' }, { id: 'words', icon: '🎤', name: 'With lyrics', rules: [{ f: 'words' }], sort: 'name' },
  ];

  // ---------- Statistics: { months: { '2026-12': { s: seconds, d: { 26: s }, h: [24 numbers], t: { id: [plays, s] } } }, names: { id: [name, artist] } } ----------
  const month = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const Stats = {
    fix(st) { return isObj(st) && isObj(st.months) && isObj(st.names) ? st : { v: 1, months: {}, names: {} }; },
    add(st, song, secs, plays = 0, now = new Date()) {
      const k = month(now), m = st.months[k] = isObj(st.months[k]) ? st.months[k] : { s: 0, d: {}, h: new Array(24).fill(0), t: {} }, day = now.getDate();
      m.s += secs; m.d[day] = (m.d[day] || 0) + secs; m.h[now.getHours()] += secs;
      if (song) { const t = m.t[song.id] || (m.t[song.id] = [0, 0]); t[0] += plays; t[1] += secs; st.names[song.id] = [song.name, song.artist || '']; }
      const old = Object.keys(st.months).sort(); while (old.length > 36) delete st.months[old.shift()];
      return st;
    },
    plays(st) { const out = {}; for (const m of Object.values(st.months)) for (const id in m.t) out[id] = (out[id] || 0) + m.t[id][0]; return out; },
    streak(st, now = new Date()) {   // days in a row with music, today or yesterday included
      const has = d => { const m = st.months[month(d)]; return !!m && m.d[d.getDate()] > 59; }, d = new Date(now); let n = 0; if (!has(d)) d.setDate(d.getDate() - 1);
      while (has(d) && n < 4000) { n++; d.setDate(d.getDate() - 1); } return n;
    },
    look(st, k) {   // one month, ready to show
      const m = st.months[k]; if (!m) return null; const by = {}, songs = Object.entries(m.t).map(([id, [plays, s]]) => ({ id, plays, s, name: (st.names[id] || ['?'])[0], artist: (st.names[id] || ['', ''])[1] }));
      for (const s of songs) if (s.artist) { const n = lead(s.artist), a = by[norm(n)] || (by[norm(n)] = { name: n, s: 0, plays: 0 }); a.s += s.s; a.plays += s.plays; }
      const days = Object.entries(m.d).sort((a, b) => b[1] - a[1]), part = [5, 11, 17, 22].map((from, i, all) => { let s = 0; for (let h = from; h < (all[i + 1] || 29); h++) s += m.h[h % 24]; return s; });
      return { mins: Math.round(m.s / 60), days: days.length, best: days[0] ? [+days[0][0], Math.round(days[0][1] / 60)] : null, when: ['morning', 'afternoon', 'evening', 'night'][part.indexOf(Math.max(...part))], hours: m.h, each: m.d,
        songs: songs.filter(s => s.s > 20).sort((a, b) => b.plays - a.plays || b.s - a.s).slice(0, 10), artists: Object.values(by).sort((a, b) => b.s - a.s).slice(0, 10), plays: songs.reduce((n, s) => n + s.plays, 0) };
    },
  };
  const Lib = { norm, byName, Lrc, EQ, level, plan, TARGET, Keys, lead, albums, artists, FIELDS, SORTS, READY, match, smart, Stats, month };
  if (typeof module !== 'undefined') module.exports = Lib; else root.Lib = Lib;
})(typeof self !== 'undefined' ? self : this);
