'use strict';
// What a song file says about itself: name, artist, album, cover, words, tempo, loudness …
// Reads MP3 (ID3v2.2, 2.3, 2.4 and the old ID3v1), MP4/M4A, FLAC, Ogg (Vorbis, Opus, FLAC) and WAV.
// Only the few parts it needs are read, never the whole song. A broken file just gives less: this never throws.
// It needs no page, so the tests can run it in Node.
(function (root) {
  const MAX_TAG = 40e6, MAX_COVER = 16e6, MAX_TEXT = 300, MAX_WORDS = 60000;
  const GENRES = 'Blues|Classic Rock|Country|Dance|Disco|Funk|Grunge|Hip-Hop|Jazz|Metal|New Age|Oldies|Other|Pop|R&B|Rap|Reggae|Rock|Techno|Industrial|Alternative|Ska|Death Metal|Pranks|Soundtrack|Euro-Techno|Ambient|Trip-Hop|Vocal|Jazz+Funk|Fusion|Trance|Classical|Instrumental|Acid|House|Game|Sound Clip|Gospel|Noise|Alternative Rock|Bass|Soul|Punk|Space|Meditative|Instrumental Pop|Instrumental Rock|Ethnic|Gothic|Darkwave|Techno-Industrial|Electronic|Pop-Folk|Eurodance|Dream|Southern Rock|Comedy|Cult|Gangsta|Top 40|Christian Rap|Pop/Funk|Jungle|Native American|Cabaret|New Wave|Psychedelic|Rave|Showtunes|Trailer|Lo-Fi|Tribal|Acid Punk|Acid Jazz|Polka|Retro|Musical|Rock & Roll|Hard Rock'.split('|');

  // A file in small pieces: read(from, length) gives the bytes, fewer at the end of the file
  function reader(blob) {
    let at = 0, got = new Uint8Array(0);
    const size = blob.size;
    return { size, async read(from, len) {
      len = Math.max(0, Math.min(len, size - from)); if (!(len > 0) || from < 0) return new Uint8Array(0);
      if (from < at || from + len > at + got.length) { got = new Uint8Array(await blob.slice(from, from + Math.max(len, 65536)).arrayBuffer()); at = from; }
      return got.subarray(from - at, from - at + len);
    } };
  }
  const u32 = (b, i) => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0, u24 = (b, i) => b[i] << 16 | b[i + 1] << 8 | b[i + 2], u16 = (b, i) => b[i] << 8 | b[i + 1];
  const le32 = (b, i) => (b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24) >>> 0;
  const sync = (b, i) => (b[i] & 127) << 21 | (b[i + 1] & 127) << 14 | (b[i + 2] & 127) << 7 | b[i + 3] & 127;   // ID3's own kind of number: 7 bits a byte
  const word = (b, i, n = 4) => String.fromCharCode(...b.subarray(i, i + n));

  // ---------- Text ----------
  const decoders = {}, decode = (label, b) => (decoders[label] || (decoders[label] = new TextDecoder(label))).decode(b);
  function latin(b) {   // should be old western text, but is often something newer
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return decode('windows-1252', b); }
  }
  function text(kind, b) {   // the four ways ID3 writes text
    if (kind === 1 || kind === 2) {
      if (b[0] === 0xFE && b[1] === 0xFF) return decode('utf-16be', b.subarray(2));
      return decode(kind === 2 ? 'utf-16be' : 'utf-16le', b);
    }
    return kind === 3 ? decode('utf-8', b) : latin(b);
  }
  const clean = (s, max = MAX_TEXT) => String(s).replace(/\r\n?/g, '\n').replace(/[\0-\x08\x0b-\x1f\x7f\ufeff\ufffe]/g, ' ').trim().slice(0, max);
  const timed = s => /\[\d+:\d\d/.test(s);
  function set(o, k, v) {   // keeps the first good value of everything
    if (v == null || v === '') return;
    if (k === 'lyrics') { const t = clean(v, MAX_WORDS); if (t && (!o.lyrics || timed(t) && !timed(o.lyrics))) o.lyrics = t; return; }
    v = clean(v); if (!v || o[k] != null) return;
    if (k === 'track' || k === 'disc') { const n = parseInt(v, 10); if (n > 0 && n < 1000) o[k] = n; }
    else if (k === 'year') { const m = /(1[89]|20)\d\d/.exec(v); if (m) o.year = +m[0]; }
    else if (k === 'bpm') { const n = parseFloat(v.replace(',', '.')); if (n >= 30 && n <= 300) o.bpm = Math.round(n * 100) / 100; }
    else if (k === 'gain') { const n = parseFloat(v.replace(',', '.')); if (Number.isFinite(n) && Math.abs(n) < 40) o.gain = n; }
    else if (k === 'genre') { v = v.replace(/^\((\d+)\)(?=.)/, '').replace(/^\(?(\d+)\)?$/, (all, n) => GENRES[n] || ''); if (v) o.genre = v; }
    else o[k] = v;
  }
  function picture(b, o, front) {   // looks at the first bytes: files often lie about the kind of picture
    const is = (...x) => x.every((v, i) => b[i] === v);
    const mime = is(0xFF, 0xD8, 0xFF) ? 'image/jpeg' : is(0x89, 0x50, 0x4E, 0x47) ? 'image/png' : is(0x47, 0x49, 0x46, 0x38) ? 'image/gif' : is(0x52, 0x49, 0x46, 0x46) && word(b, 8) === 'WEBP' ? 'image/webp' : is(0x42, 0x4D) ? 'image/bmp' : '';
    if (mime && b.length > 40 && b.length < MAX_COVER && (!o.cover || front && !o.cover.front)) o.cover = { mime, front: !!front, bytes: b.slice() };
  }
  const EXTRA = { REPLAYGAIN_TRACK_GAIN: 'gain', BPM: 'bpm', TEMPO: 'bpm', INITIALKEY: 'key', KEY: 'key', LYRICS: 'lyrics', UNSYNCEDLYRICS: 'lyrics', SYNCEDLYRICS: 'lyrics' };

  // ---------- MP3: ID3v2 at the start, ID3v1 at the end ----------
  const FRAMES = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album', TPE2: 'albumArtist', TP2: 'albumArtist', TRCK: 'track', TRK: 'track', TPOS: 'disc', TPA: 'disc',
    TYER: 'year', TYE: 'year', TDRC: 'year', TDRL: 'year', TCON: 'genre', TCO: 'genre', TBPM: 'bpm', TBP: 'bpm', TKEY: 'key', TKE: 'key' };
  function resync(b) {   // takes out the zeros that were put behind every FF
    const out = new Uint8Array(b.length); let n = 0;
    for (let i = 0; i < b.length; i++) { out[n++] = b[i]; if (b[i] === 255 && b[i + 1] === 0) i++; }
    return out.subarray(0, n);
  }
  function endOf(b, i, wide) {   // where a text ends: one zero, or two in the wide kinds
    if (wide) { while (i + 1 < b.length && (b[i] || b[i + 1])) i += 2; return i; }
    while (i < b.length && b[i]) i++; return i;
  }
  function id3(b, ver, flags, o) {
    if (flags & 0x80 && ver < 4) b = resync(b);
    if (ver === 2 && flags & 0x40) return;
    let p = flags & 0x40 ? (ver === 4 ? sync(b, 0) : u32(b, 0) + 4) : 0;
    const idn = ver === 2 ? 3 : 4, head = ver === 2 ? 6 : 10, named = q => /^[A-Z][A-Z0-9 ]+$/.test(word(b, q, idn));
    while (p + head < b.length && named(p)) {
      const id = word(b, p, idn); let len = ver === 2 ? u24(b, p + 3) : ver === 4 ? sync(b, p + 4) : u32(b, p + 4);
      if (ver === 4) {   // some programs write normal numbers here by mistake: take the one that leads to the next part
        const raw = u32(b, p + 4), fits = n => { const q = p + head + n; return q === b.length || q < b.length && (!b[q] || named(q)); };
        if (raw !== len && !fits(len) && fits(raw)) len = raw;
      }
      const f = ver === 2 ? 0 : b[p + 9], cut = p + head + len > b.length;
      let d = b.subarray(p + head, p + head + len); p += head + len;
      if (ver === 3 ? f & 0xC0 : f & 0x0C) continue;   // packed or locked
      if (ver === 3 && f & 0x20) d = d.subarray(1);
      if (ver === 4) { d = d.subarray((f & 0x40 ? 1 : 0) + (f & 1 ? 4 : 0)); if (f & 2 || flags & 0x80) d = resync(d); }
      if (d.length < 2) continue;
      const wide = d[0] === 1 || d[0] === 2;
      if (FRAMES[id]) set(o, FRAMES[id], text(d[0], d.subarray(1)).split('\0').map(s => s.trim()).filter(Boolean).join(', '));
      else if (id === 'TXXX' || id === 'TXX') { const [what, ...v] = text(d[0], d.subarray(1)).split('\0'); set(o, EXTRA[clean(what).toUpperCase()] || '', v.join('')); }
      else if (id === 'USLT' || id === 'ULT') { const s = text(d[0], d.subarray(4)), z = s.indexOf('\0'); set(o, 'lyrics', s.slice(z + 1)); }
      else if (id === 'SYLT' || id === 'SLT') set(o, 'lyrics', d[4] === 2 && sylt(d, wide));
      else if ((id === 'APIC' || id === 'PIC') && !cut) {
        let i = ver === 2 ? 4 : endOf(d, 1) + 1; const front = d[i] === 3;
        i = endOf(d, i + 1, wide) + (wide ? 2 : 1); picture(d.subarray(i), o, front);
      }
    }
    delete o[''];
  }
  function sylt(d, wide) {   // words with their times → the same as an .lrc file
    const lines = []; let i = endOf(d, 6, wide) + (wide ? 2 : 1), first = true;
    while (i < d.length && lines.length < 5000) {
      const e = endOf(d, i, wide), s = text(d[0], d.subarray(i, e)).replace(/\ufeff/g, ''); i = e + (wide ? 2 : 1); if (i + 4 > d.length) break;
      const ms = u32(d, i); i += 4;
      const fresh = first || /^[\r\n]/.test(s) || !lines.bits; if (/^[\r\n]/.test(s)) lines.bits = true; first = false;
      if (fresh) lines.push([ms, s.trim()]); else lines[lines.length - 1][1] += s;
    }
    return lines.map(([ms, s]) => `[${String(Math.floor(ms / 60000)).padStart(2, '0')}:${(ms % 60000 / 1000).toFixed(2).padStart(5, '0')}]${s}`).join('\n');
  }
  async function id3At(r, p, o) {   // gives back where the song itself starts
    const h = await r.read(p, 10), ver = h[3], size = sync(h, 6);
    if (h.length < 10 || word(h, 0, 3) !== 'ID3') return p;
    if (ver >= 2 && ver <= 4 && size < MAX_TAG) id3(await r.read(p + 10, size), ver, h[5], o);
    return p + 10 + size + (h[5] & 0x10 ? 10 : 0);
  }
  async function id3v1(r, o) {
    const b = await r.read(r.size - 128, 128); if (b.length < 128 || word(b, 0, 3) !== 'TAG') return;
    const part = (i, n) => latin(b.subarray(i, i + n)).split('\0')[0];
    set(o, 'title', part(3, 30)); set(o, 'artist', part(33, 30)); set(o, 'album', part(63, 30)); set(o, 'year', part(93, 4));
    if (!b[125] && b[126]) set(o, 'track', String(b[126]));
    if (b[127] < GENRES.length) set(o, 'genre', GENRES[b[127]]);
  }

  // ---------- MP4 / M4A: boxes inside of boxes ----------
  function* boxes(b) { for (let p = 0; p + 8 <= b.length;) { const len = u32(b, p); if (len < 8) return; yield [word(b, p + 4), b.subarray(p + 8, p + len)]; p += len; } }
  const inside = (b, kind) => { if (b) for (const [k, d] of boxes(b)) if (k === kind) return d; return null; };
  const ATOMS = { '\xa9nam': 'title', '\xa9ART': 'artist', '\xa9alb': 'album', aART: 'albumArtist', '\xa9day': 'year', '\xa9gen': 'genre', '\xa9lyr': 'lyrics' };
  async function mp4(r, p, o) {
    let moov = null;
    for (let n = 0; n < 500 && !moov; n++) {
      const h = await r.read(p, 16); if (h.length < 8) return;
      let len = u32(h, 0), head = 8; if (len === 1) { len = u32(h, 8) * 4294967296 + u32(h, 12); head = 16; } else if (!len) len = r.size - p;
      if (len < head) return;
      if (word(h, 4) === 'moov') { if (len > MAX_TAG) return; moov = await r.read(p + head, len - head); }
      p += len;
    }
    let meta = inside(inside(moov, 'udta'), 'meta') || inside(moov, 'meta'); if (!meta) return;
    if (word(meta, 4) !== 'hdlr') meta = meta.subarray(4);
    for (const [k, d] of boxes(inside(meta, 'ilst') || new Uint8Array(0))) {
      if (k === '----') { const what = inside(d, 'name'), v = inside(d, 'data'); if (what && v) { const n = EXTRA[latin(what.subarray(4)).toUpperCase()]; if (n) set(o, n, decode('utf-8', v.subarray(8))); } continue; }
      for (const [kind, all] of boxes(d)) {
        if (kind !== 'data') continue; const v = all.subarray(8);
        if (ATOMS[k]) set(o, ATOMS[k], decode('utf-8', v));
        else if (k === 'covr') picture(v, o, true);
        else if (k === 'trkn') set(o, 'track', String(u16(v, 2))); else if (k === 'disk') set(o, 'disc', String(u16(v, 2)));
        else if (k === 'tmpo') set(o, 'bpm', String(v.length > 1 ? u16(v, 0) : 0)); else if (k === 'gnre') set(o, 'genre', GENRES[u16(v, 0) - 1]);
      }
    }
  }

  // ---------- FLAC and Ogg: lines like "TITLE=…" ----------
  const LINES = { TITLE: 'title', ARTIST: 'artist', ALBUM: 'album', ALBUMARTIST: 'albumArtist', 'ALBUM ARTIST': 'albumArtist', TRACKNUMBER: 'track', DISCNUMBER: 'disc', DATE: 'year', YEAR: 'year', GENRE: 'genre', ...EXTRA };
  function comments(b, p, o) {
    p += 4 + le32(b, p); const many = le32(b, p), all = {}; p += 4;
    for (let n = 0; n < many && n < 5000 && p + 4 <= b.length; n++) {
      const len = le32(b, p), line = b.subarray(p + 4, p + 4 + len), eq = line.indexOf(61); p += 4 + len; if (eq < 1) continue;
      const k = word(line, 0, Math.min(eq, 60)).toUpperCase(), v = line.subarray(eq + 1);
      if (k === 'METADATA_BLOCK_PICTURE' || k === 'COVERART') { try { const s = atob(word2(v)), pic = Uint8Array.from(s, c => c.charCodeAt(0)); k === 'COVERART' ? picture(pic, o) : flacPicture(pic, o); } catch (e) {} }
      else if (k === 'R128_TRACK_GAIN') set(o, 'gain', String(parseInt(latin(v), 10) / 256 + 5));   // (Opus counts from another loudness)
      else if (LINES[k]) (all[LINES[k]] = all[LINES[k]] || []).push(decode('utf-8', v));
    }
    for (const k in all) set(o, k, k === 'artist' || k === 'genre' ? [...new Set(all[k])].join(', ') : k === 'lyrics' ? all[k].find(timed) || all[k][0] : all[k][0]);
  }
  const word2 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
  function flacPicture(b, o) {
    let p = 4; p += 4 + u32(b, p); p += 4 + u32(b, p); p += 16; const len = u32(b, p);
    if (p + 4 + len <= b.length) picture(b.subarray(p + 4, p + 4 + len), o, u32(b, 0) === 3);
  }
  async function flac(r, p, o) {
    p += 4;
    for (let n = 0; n < 300; n++) {
      const h = await r.read(p, 4); if (h.length < 4) return;
      const kind = h[0] & 127, len = u24(h, 1); p += 4;
      if (kind === 4) comments(await r.read(p, len), 0, o); else if (kind === 6) flacPicture(await r.read(p, len), o); else if (kind === 127) return;
      p += len; if (h[0] & 128) return;
    }
  }
  async function ogg(r, p, o) {   // pages; a packet can go on over many of them. The second packet has the comments.
    let bits = [], size = 0, count = 0, serial = null, kind = '';
    const packet = b => {   // true: nothing more to find
      if (!count++) { kind = word(b, 1, 6) === 'vorbis' ? 'vorbis' : word(b, 0, 8) === 'OpusHead' ? 'opus' : b[0] === 0x7F && word(b, 1) === 'FLAC' ? 'flac' : ''; return !kind; }
      if (kind === 'flac') { if ((b[0] & 127) === 4) comments(b, 4, o); else if ((b[0] & 127) === 6) flacPicture(b.subarray(4), o); return b[0] >= 128 || count > 20; }
      if (kind === 'vorbis' && b[0] === 3) comments(b, 7, o); if (kind === 'opus' && word(b, 0, 8) === 'OpusTags') comments(b, 8, o);
      return true;
    };
    for (let n = 0; n < 5000 && size < MAX_TAG; n++) {
      const h = await r.read(p, 282); if (h.length < 28 || word(h, 0) !== 'OggS') return;
      const table = h.slice(27, 27 + h[26]), who = le32(h, 14), len = table.reduce((a, v) => a + v, 0); if (serial === null) serial = who;
      if (who === serial) {
        const body = await r.read(p + 27 + h[26], len); let q = 0;
        for (const s of table) {
          bits.push(body.subarray(q, q + s)); q += s; size += s; if (s === 255) continue;
          const all = new Uint8Array(size); let at = 0; for (const x of bits) { all.set(x, at); at += x.length; }
          bits = []; size = 0; if (packet(all)) return;
        }
      }
      p += 27 + h[26] + len;
    }
  }

  // ---------- WAV ----------
  const INFO = { INAM: 'title', IART: 'artist', IPRD: 'album', ICRD: 'year', IGNR: 'genre', ITRK: 'track', IPRT: 'track' };
  async function wav(r, o) {
    let p = 12;
    for (let n = 0; n < 300; n++) {
      const h = await r.read(p, 8); if (h.length < 8) return; const kind = word(h, 0), len = le32(h, 4);
      if (kind === 'LIST' && len < 1e6) {
        const b = await r.read(p + 8, len);
        if (word(b, 0) === 'INFO') for (let q = 4; q + 8 <= b.length;) { const l = le32(b, q + 4), k = INFO[word(b, q)]; if (k) set(o, k, latin(b.subarray(q + 8, q + 8 + l)).split('\0')[0]); q += 8 + l + (l & 1); }
      } else if (kind.toLowerCase() === 'id3 ') await id3At(r, p + 8, o);
      p += 8 + len + (len & 1);
    }
  }

  // Everything a file tells: { title, artist, album, albumArtist, year, genre, track, disc, bpm, key, gain, lyrics, cover: { mime, bytes } }, only what is there
  async function read(blob) {
    const o = {};
    try {
      const r = reader(blob), p = await id3At(r, 0, o), h = await r.read(p, 12), kind = word(h, 0);
      if (kind === 'fLaC') await flac(r, p, o);
      else if (kind === 'OggS') await ogg(r, p, o);
      else if (kind === 'RIFF') await wav(r, o);
      else if (/^(ftyp|moov|mdat|free|wide|skip)$/.test(word(h, 4))) await mp4(r, p, o);
      else await id3v1(r, o);
    } catch (e) {}
    return o;
  }
  // A file without any information: "02 - Some Band - Some Song (Official Video).mp3" → { artist, title }
  function guess(file) {
    let s = String(file).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim(); const plain = s;
    s = s.replace(/\s*[([](the )?(official|lyrics?|music|audio|video|visuali[sz]er|h[dq]|4k)\b[^)\]]*[)\]]/gi, '').replace(/^(0\d\s*[-.]?\s*|\d{1,2}\.\s+|\d{1,2}\s+-\s+)(?=\S)/, '').trim();
    const cut = / [-–] /.exec(s); if (cut && cut.index && s.slice(cut.index + 3).trim()) return { artist: s.slice(0, cut.index).trim(), title: s.slice(cut.index + 3).trim() };
    return { title: s || plain };
  }
  const Tags = { read, guess, GENRES };
  if (typeof module !== 'undefined') module.exports = Tags; else root.Tags = Tags;
})(typeof self !== 'undefined' ? self : this);
