// Study Buddy's file reader: turns a file of yours into plain text, right here in the browser. Nothing is sent anywhere.
// Text (.txt, .md), Word (.docx), PowerPoint (.pptx), LibreOffice (.odt, .odp) and PDFs with real letters in them.
// Headings come out as "== Heading ==", lists as "• …", tables with two columns as "word: meaning". sources.js makes the notes from that.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./books.js'));
  else root.StudyOwn = factory(root.StudyBooks);
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const MOST = 40e6, LETTERS = 200000, PAGES = 150;   // ✏️ EDIT: the biggest file it opens (in bytes), and how many letters and PDF pages it reads
  const sorry = t => Object.assign(new Error(t), { sorry: true });   // (a message for the visitor)
  const PASTE = 'You can still open it, copy the text and paste it here.';

  // ---------- unzipping: the browser can do it by itself. The small one below is for old browsers and for files that aren't quite right ----------
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function tiny(src, at = 0) {
    let out = new Uint8Array(Math.max(4096, src.length * 4)), n = 0, hold = 0, bit = 0;
    const bits = k => { while (bit < k) { if (at >= src.length) throw new Error('cut off'); hold |= src[at++] << bit; bit += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; bit -= k; return v; };
    const room = k => { if (n + k > 120e6) throw sorry('This file is too big to read here.'); if (n + k > out.length) { const b = new Uint8Array(Math.max(out.length * 2, n + k)); b.set(out.subarray(0, n)); out = b; } };
    const tree = lens => { const count = new Uint16Array(16), off = new Uint16Array(17), sym = new Uint16Array(lens.length); for (const l of lens) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) off[i + 1] = off[i] + count[i]; lens.forEach((l, i) => { if (l) sym[off[l]++] = i; }); return { count, sym }; };
    const read = t => { let code = 0, first = 0, from = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - first < c) return t.sym[from + code - first]; from += c; first = (first + c) << 1; code <<= 1; } throw new Error('bad code'); };
    try {
      for (let last = 0; !last;) {
        last = bits(1); const kind = bits(2); let L, D;
        if (kind === 0) { hold = bit = 0; const len = src[at] | src[at + 1] << 8; at += 4; room(len); out.set(src.subarray(at, at + len), n); n += len; at += len; continue; }
        if (kind === 1) { L = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); D = tree(Array(30).fill(5)); }
        else if (kind === 2) {
          const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, cl = Array(19).fill(0), lens = []; for (let i = 0; i < c; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
          const t = tree(cl); while (lens.length < a + b) { const s = read(t); if (s < 16) lens.push(s); else { const v = s === 16 ? lens[lens.length - 1] : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k > 0; k--) lens.push(v); } }
          L = tree(lens.slice(0, a)); D = tree(lens.slice(a, a + b));
        } else throw new Error('bad block');
        for (;;) { const s = read(L); if (s === 256) break; if (s < 256) { room(1); out[n++] = s; continue; } const len = LB[s - 257] + bits(LX[s - 257]), d = read(D), back = DB[d] + bits(DX[d]); if (back > n) throw new Error('bad copy'); room(len); for (let i = 0; i < len; i++, n++) out[n] = out[n - back]; }
      }
    } catch (e) { if (e.sorry || !n) throw e; }   // (a file that stops too early: what's there is better than nothing)
    return out.subarray(0, n);
  }
  async function inflate(bytes, how) {   // how: 'deflate-raw' in zip files, 'deflate' in PDFs
    if (typeof DecompressionStream === 'function') try { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(how))).arrayBuffer()); } catch (e) {}
    return tiny(bytes, how === 'deflate' ? 2 : 0);
  }
  function unzip(b) {   // Word, PowerPoint and LibreOffice files are zip files with XML inside
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), files = new Map(); let e = b.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw sorry('This file looks broken. ' + PASTE);
    let at = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0 && at + 46 <= b.length && v.getUint32(at, true) === 0x02014b50; i--) {
      const l = v.getUint16(at + 28, true);
      files.set(new TextDecoder().decode(b.subarray(at + 46, at + 46 + l)), { how: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), full: v.getUint32(at + 24, true), at: v.getUint32(at + 42, true) });
      at += 46 + l + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return { names: [...files.keys()], async text(name) {
      const f = files.get(name); if (!f) return ''; if (f.full > 60e6) throw sorry('This file is too big to read here.');
      const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = b.subarray(s, s + f.size);
      return new TextDecoder().decode(f.how === 8 ? await inflate(raw, 'deflate-raw') : raw);
    } };
  }

  // ---------- what comes out: headings, paragraphs, list lines ----------
  function page() {
    const out = [], one = t => String(t).replace(/[\u00ad\u200b-\u200f\ufeff]/g, '').replace(/[\ue000-\uf8ff]/g, '•').replace(/[\s\u00a0]+/g, ' ').trim();
    return { out, head(t) { t = one(t); if (t) out.push('', `== ${t.slice(0, 120)} ==`); }, para(t) { for (const l of String(t).split('\n')) if (one(l)) out.push('', one(l)); }, item(t) { t = one(t).replace(/^[•◦▪●○■·*–-]\s*/, ''); if (t) out.push('• ' + t); },
      table(rows) {   // two columns: a word and what it means. More: the first one is what the others are about
        rows = rows.map(r => r.map(one)).filter(r => r.filter(Boolean).length); if (!rows.length) return; const heads = rows.length > 2 && /^(?:word|term|vocab|concept|name|key word|date|year|country|topic)s?\b/i.test(rows[0][0] || '');
        rows.slice(heads ? 1 : 0).forEach(r => { const [a, ...b] = r, rest = b.filter(Boolean).join(', '); if (a && rest && a.length < 61 && rest.length < 300) out.push('', `${a.replace(/[:.]$/, '')}: ${rest}`); else out.push('', r.filter(Boolean).join('. ')); });
      }, text() { return out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, LETTERS); } };
  }
  const pull = (n, tag, out = []) => { for (const x of n.k) if (x.t && x.t !== 'fallback') { if (x.t === tag) out.push(x); else pull(x, tag, out); } return out; };
  const QUIET = /^(?:fallback|txbxcontent|del|instrtext|deltext|ppr|rpr|note|annotation|tracked-changes)$/;
  const words = n => n.k.map(x => (!x.t || QUIET.test(x.t) ? '' : x.t === 't' ? x.k.filter(y => !y.t).join('') : x.t === 'tab' ? ' ' : x.t === 'br' || x.t === 'cr' ? '\n' : words(x))).join('');

  async function docx(z) {
    const d = K.tree(await z.text('word/document.xml')), P = page(), val = (n, tag) => { const x = n && K.one(n, tag), m = x && /\bval="([^"]*)"/.exec(x.a); return x ? (m ? m[1] : '1') : ''; };
    const go = n => {
      for (const x of n.k) {
        if (!x.t || x.t === 'fallback' || x.t === 'del') continue;
        if (x.t === 'p') {
          const pr = x.k.find(y => y.t === 'ppr'), style = val(pr, 'pstyle'), t = words(x).trim(), runs = pull(x, 'r').filter(r => words(r).trim()), bold = runs.length && runs.every(r => { const b = val(r.k.find(y => y.t === 'rpr'), 'b'); return b && !/^(?:0|false)$/.test(b); });
          if (/^(?:heading|title|subtitle|.?berschrift|titre|t.{0,2}tulo|titolo|kop|rubrik|nag)/i.test(style) || pr && K.one(pr, 'outlinelvl') || bold && t.length < 70 && !/[.:,;!?]$/.test(t)) P.head(t); else if (pr && K.one(pr, 'numpr') || /^(?:list|aufz|liste|lista)/i.test(style)) P.item(t); else P.para(t);
          pull(x, 'txbxcontent').forEach(go);
        } else if (x.t === 'tbl') P.table(pull(x, 'tr').map(r => pull(r, 'tc').map(c => pull(c, 'p').map(words).join(' '))));
        else go(x);
      }
    };
    go(K.one(d, 'body') || d); return P.text();
  }
  async function pptx(z) {
    const P = page(), pres = await z.text('ppt/presentation.xml'), rels = Object.fromEntries([...(await z.text('ppt/_rels/presentation.xml.rels')).matchAll(/<Relationship\b[^>]*>/g)].map(m => [(/\bId="([^"]*)"/.exec(m[0]) || [])[1], (/\bTarget="([^"]*)"/.exec(m[0]) || [])[1]]));
    let list = [...pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]*)"/g)].map(m => rels[m[1]]).filter(Boolean).map(t => 'ppt/' + t.replace(/^\/?(?:ppt\/)?/, ''));
    if (!list.length) list = z.names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/));
    for (const name of list) {
      const d = K.tree(await z.text(name)), lines = [];
      for (const sp of pull(d, 'sp')) { const ph = K.one(sp, 'ph'), kind = ph ? (/\btype="([^"]*)"/.exec(ph.a) || [])[1] || '' : ''; if (/^(?:sldNum|dt|ftr)$/.test(kind)) continue; const t = pull(sp, 'p').map(words).map(x => x.trim()).filter(Boolean); if (/title/i.test(kind) && !/sub/i.test(kind)) P.head(t.join(' ')); else lines.push(...t); }
      if (lines.length > 1) lines.forEach(t => (/^.{2,50}(?::| [–-]) ./.test(t) ? P.para(t) : P.item(t))); else lines.forEach(P.para);
      pull(d, 'tbl').forEach(t => P.table(pull(t, 'tr').map(r => pull(r, 'tc').map(c => pull(c, 'p').map(words).join(' ')))));
    }
    return P.text();
  }
  async function odt(z) {
    const d = K.tree(await z.text('content.xml')), P = page(), say = n => n.k.map(x => (!x.t ? x : QUIET.test(x.t) ? '' : x.t === 's' || x.t === 'tab' ? ' ' : x.t === 'line-break' ? '\n' : say(x))).join('');
    const go = n => { for (const x of n.k) { if (!x.t || QUIET.test(x.t)) continue; if (x.t === 'h') P.head(say(x)); else if (x.t === 'p') (/style-name="(?:Title|Heading[^"]*)"/.test(x.a) ? P.head : P.para)(say(x)); else if (x.t === 'list') pull(x, 'p').forEach(p => P.item(say(p))); else if (x.t === 'table') P.table(pull(x, 'table-row').map(r => pull(r, 'table-cell').map(c => pull(c, 'p').map(say).join(' ')))); else if (x.t === 'frame' && /class="(?:title)"/.test(x.a)) P.head(pull(x, 'p').map(say).join(' ')); else go(x); } };
    go(K.one(d, 'body') || d); return P.text();
  }

  // ---------- PDF: only knows letters and where they stand, so lines and paragraphs have to be put back together ----------
  class Ref { constructor(n) { this.n = n; } }
  const EDGE = /[\0\t\n\f\r ()<>[\]{}/%]/, NUM = /[+-]?(?:\d+\.?\d*|\.\d+)/y, REFS = /(\d+)\s+\d+\s+R(?!\w)/y;
  function lex(T, at = 0) {   // reads PDF's own way of writing: /Names, (strings), <hex>, [lists], << dictionaries >>, 12 0 R, and commands ({ op })
    const L = { at, skip() { for (;;) { const c = T.charCodeAt(L.at); if (c <= 32) L.at++; else if (c === 37) { while (L.at < T.length && T[L.at] !== '\n' && T[L.at] !== '\r') L.at++; } else break; } }, next() {
      L.skip(); let i = L.at; if (i >= T.length) return undefined; const c = T[i];
      if (c === '/') { i++; while (i < T.length && !EDGE.test(T[i])) i++; const s = T.slice(L.at, i); L.at = i; return s.includes('#') ? s.replace(/#([0-9a-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))) : s; }
      if (c === '(') {
        let deep = 1, s = ''; i++;
        while (i < T.length) { const x = T[i++]; if (x === '\\') { const e = T[i++]; if (e >= '0' && e <= '7') { let o = e; while (o.length < 3 && T[i] >= '0' && T[i] <= '7') o += T[i++]; s += String.fromCharCode(parseInt(o, 8) & 255); } else if (e === '\r') { if (T[i] === '\n') i++; } else if (e !== '\n') s += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[e] || e || ''; } else if (x === '(') { deep++; s += x; } else if (x === ')') { if (!--deep) break; s += x; } else s += x; }
        L.at = i; return { s };
      }
      if (c === '<' && T[i + 1] === '<') { const d = Object.create(null); L.at += 2; for (;;) { L.skip(); if (L.at >= T.length) return d; if (T[L.at] === '>') { L.at += 2; return d; } const k = L.next(); if (typeof k !== 'string') continue; L.skip(); if (T[L.at] === '>') continue; d[k.slice(1)] = L.next(); } }
      if (c === '<') { const e = T.indexOf('>', i), h = T.slice(i + 1, e < 0 ? T.length : e).replace(/[^0-9a-f]/gi, ''); L.at = e < 0 ? T.length : e + 1; let s = ''; for (let j = 0; j < h.length; j += 2) s += String.fromCharCode(parseInt((h.slice(j, j + 2) + '0').slice(0, 2), 16)); return { s }; }
      if (c === '[') { const a = []; L.at++; for (;;) { L.skip(); if (L.at >= T.length) return a; if (T[L.at] === ']') { L.at++; return a; } a.push(L.next()); } }
      if (c >= '0' && c <= '9') { REFS.lastIndex = i; const m = REFS.exec(T); if (m) { L.at = REFS.lastIndex; return new Ref(+m[1]); } }
      NUM.lastIndex = i; const m = NUM.exec(T); if (m) { L.at = NUM.lastIndex; return +m[0]; }
      while (i < T.length && !EDGE.test(T[i])) i++; if (i === L.at) i++; const w = T.slice(L.at, i); L.at = i; return w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w };
    } };
    return L;
  }
  const text8 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return s; };
  // letters by number and by name
  const WIN = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ', MAC = 'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»… ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\0ÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';
  const GREEK = { low: 'αβχδεφγηιϕκλμνοπθρστυϖωξψζ', up: 'ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ', 0xb7: '•', 0xb4: '×', 0xb1: '±', 0xb3: '≥', 0xa3: '≤', 0xb9: '≠', 0xd7: '·', 0xae: '→', 0xb0: '°', 0xa5: '∞', 0x2d: '−', 0xbb: '≈', 0xb8: '÷', 0xd6: '√' };
  const NAME = Object.fromEntries('space  ,exclam !,quotedbl ",numbersign #,dollar $,percent %,ampersand &,quotesingle \',quoteright ’,quoteleft ‘,quotedblleft “,quotedblright ”,quotedblbase „,quotesinglbase ‚,parenleft (,parenright ),asterisk *,plus +,hyphen -,minus −,period .,slash /,zero 0,one 1,two 2,three 3,four 4,five 5,six 6,seven 7,eight 8,nine 9,colon :,semicolon ;,less <,equal =,greater >,question ?,at @,bracketleft [,bracketright ],backslash \\,underscore _,braceleft {,braceright },bar |,asciitilde ~,asciicircum ^,grave `,bullet •,endash –,emdash —,ellipsis …,fi fi,fl fl,ff ff,ffi ffi,ffl ffl,dagger †,daggerdbl ‡,section §,paragraph ¶,copyright ©,registered ®,trademark ™,degree °,mu μ,multiply ×,divide ÷,plusminus ±,lessequal ≤,greaterequal ≥,notequal ≠,approxequal ≈,infinity ∞,arrowright →,germandbls ß,ae æ,AE Æ,oe œ,OE Œ,oslash ø,Oslash Ø,eth ð,thorn þ,dotlessi ı,Euro €,sterling £,yen ¥,cent ¢,onehalf ½,onequarter ¼,threequarters ¾,guillemotleft «,guillemotright »,exclamdown ¡,questiondown ¿,periodcentered ·,nbspace  ,sfthyphen -,onesuperior ¹,twosuperior ²,threesuperior ³,alpha α,beta β,gamma γ,delta δ,epsilon ε,theta θ,lambda λ,pi π,rho ρ,sigma σ,tau τ,phi φ,omega ω,Delta Δ,Omega Ω,Sigma Σ,Pi Π'.split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; }));
  NAME.comma = ',';
  const ACC = { grave: '\u0300', acute: '\u0301', circumflex: '\u0302', tilde: '\u0303', macron: '\u0304', breve: '\u0306', dotaccent: '\u0307', dieresis: '\u0308', ring: '\u030a', hungarumlaut: '\u030b', caron: '\u030c', cedilla: '\u0327', ogonek: '\u0328' };
  const glyph = n => { n = n.slice(1).replace(/\..*$/, ''); let m; return n.length === 1 ? n : NAME[n] || ((m = /^uni([0-9A-F]{4})/.exec(n)) || (m = /^u([0-9A-F]{4,5})$/.exec(n)) ? String.fromCodePoint(parseInt(m[1], 16)) : (m = /^([A-Za-z])([a-z]+)$/.exec(n)) && ACC[m[2]] ? (m[1] + ACC[m[2]]).normalize('NFC') : ''); };
  const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]], I = [1, 0, 0, 1, 0, 0];

  async function pdf(b, tell) {
    const S = text8(b), where = new Map(), objs = new Map(); let m;
    if (!S.slice(0, 2000).includes('%PDF-')) throw sorry('This isn\'t a real PDF. ' + PASTE);
    if (/\/Encrypt\s*(?:\d+\s+\d+\s+R|<<)/.test(S)) throw sorry('This PDF is locked, so I can\'t read it. ' + PASTE);
    for (const re = /(?:^|[^\d])(\d+)\s+\d+\s+obj\b/g; (m = re.exec(S));) where.set(+m[1], re.lastIndex);
    const raw = n => {
      if (objs.has(n)) return objs.get(n); let v = null; const at = where.get(n);
      if (at != null) { const p = lex(S, at); v = p.next(); p.skip(); if (v && typeof v === 'object' && S.startsWith('stream', p.at)) { let s = p.at + 6; if (S[s] === '\r') s++; if (S[s] === '\n') s++; v = { d: v, s, from: S }; } }
      objs.set(n, v); return v;
    };
    const val = v => { for (let i = 0; v instanceof Ref && i < 9; i++) v = raw(v.n); return v; }, list = v => { v = val(v); return v == null ? [] : Array.isArray(v) ? v : [v]; }, dict = v => { v = val(v); return v && typeof v === 'object' && !Array.isArray(v) ? v.d || v : {}; };
    async function data(st) {   // what's in a stream, unpacked
      if (st.data) return st.data; let len = val(st.d.Length);
      if (typeof len !== 'number' || !/^\s*endstream/.test(S.substr(st.s + len, 14))) { const e = S.indexOf('endstream', st.s); len = (e < 0 ? S.length : e) - st.s; while (len && /[\r\n]/.test(S[st.s + len - 1])) len--; }
      let d = b.subarray(st.s, st.s + len); const P = list(st.d.DecodeParms);
      for (const [i, f] of list(st.d.Filter).map(val).entries()) {
        if (/^\/(?:FlateDecode|Fl)$/.test(f)) d = await inflate(d, 'deflate');
        else if (/^\/(?:ASCII85Decode|A85)$/.test(f)) { const o = []; let v = 0, k = 0; for (const c of d) { if (c === 126) break; if (c === 122 && !k) { o.push(0, 0, 0, 0); continue; } if (c < 33 || c > 117) continue; v = v * 85 + c - 33; if (++k === 5) { o.push(v / 16777216 & 255, v >> 16 & 255, v >> 8 & 255, v & 255); v = k = 0; } } if (k > 1) { for (let j = k; j < 5; j++) v = v * 85 + 84; o.push(...[v / 16777216 & 255, v >> 16 & 255, v >> 8 & 255].slice(0, k - 1)); } d = Uint8Array.from(o); }
        else if (/^\/(?:ASCIIHexDecode|AHx)$/.test(f)) d = Uint8Array.from([...lex('<' + text8(d)).next().s].map(c => c.charCodeAt(0)));
        else throw new Error('can\'t unpack ' + f);
        const p = dict(P[i]), pre = val(p.Predictor);
        if (pre >= 10) { const w = Math.ceil((val(p.Columns) || 1) * (val(p.Colors) || 1) * (val(p.BitsPerComponent) || 8) / 8), bpp = Math.max(1, Math.ceil((val(p.Colors) || 1) * (val(p.BitsPerComponent) || 8) / 8)), rows = Math.floor(d.length / (w + 1)), o = new Uint8Array(rows * w); for (let r = 0; r < rows; r++) { const t = d[r * (w + 1)]; for (let x = 0; x < w; x++) { const v = d[r * (w + 1) + 1 + x], a = x >= bpp ? o[r * w + x - bpp] : 0, u = r ? o[(r - 1) * w + x] : 0, c = r && x >= bpp ? o[(r - 1) * w + x - bpp] : 0, q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); o[r * w + x] = v + (t === 1 ? a : t === 2 ? u : t === 3 ? a + u >> 1 : t === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0); } } d = o; }
      }
      return (st.data = d);
    }
    for (const [n, at] of [...where]) if (S.substr(at, 400).includes('/ObjStm')) try {   // (newer PDFs keep most of their parts packed together)
      const st = raw(n), t = text8(await data(st)), first = val(st.d.First), h = lex(t); for (let i = val(st.d.N); i > 0; i--) { const id = h.next(), off = h.next(); if (typeof id === 'number' && !(where.get(id) > at)) objs.set(id, lex(t, first + off).next()); }
    } catch (e) {}
    const root = [...S.matchAll(/\/Root\s+(\d+)\s+\d+\s+R/g)].pop(), pages = [], seen = new Set();
    const go = (r, up) => { if (r instanceof Ref) { if (seen.has(r.n)) return; seen.add(r.n); } const p = val(r); if (!p || typeof p !== 'object') return; const own = { Resources: p.Resources || up.Resources, MediaBox: p.MediaBox || up.MediaBox }; if (p.Kids) list(p.Kids).forEach(k => go(k, own)); else if (p.Contents) pages.push({ ...own, Contents: p.Contents }); };
    if (root) go(dict(new Ref(+root[1])).Pages, {});
    if (!pages.length) for (const n of where.keys()) { const p = raw(n); if (p && p.Type === '/Page') go(p, {}); }

    const fonts = new Map(); let known = 0, lost = 0, pics = 0;
    async function font(f) {
      if (fonts.has(f)) return fonts.get(f);
      const two = f.Subtype === '/Type0', name = String(val(f.BaseFont) || ''), F = { two, map: new Map(), wide: new Map(), dw: 500, code: [], k: 1, bold: /bold|black|heavy|demi/i.test(name) }; fonts.set(f, F);
      if (two) { const d = dict(list(f.DescendantFonts)[0]), W = list(d.W).map(val); F.dw = typeof val(d.DW) === 'number' ? val(d.DW) : 1000; for (let i = 0; i < W.length;) if (Array.isArray(W[i + 1])) { W[i + 1].forEach((w, j) => F.wide.set(W[i] + j, val(w))); i += 2; } else { for (let c = W[i]; c <= W[i + 1] && c < W[i] + 5000; c++) F.wide.set(c, W[i + 2]); i += 3; } }
      else {
        const first = val(f.FirstChar) || 0, enc = val(f.Encoding), base = enc && typeof enc === 'object' ? val(enc.BaseEncoding) : enc, sym = /symbol/i.test(name) && !/segoe/i.test(name), fd = dict(f.FontDescriptor);
        list(f.Widths).forEach((w, i) => F.wide.set(first + i, val(w))); if (F.wide.size) F.dw = val(fd.MissingWidth) || 0; if (f.Subtype === '/Type3') F.k = Math.abs(val(list(f.FontMatrix)[0]) || .001) * 1000;
        for (let c = 0; c < 256; c++) F.code[c] = sym ? (c > 96 && c < 123 ? GREEK.low[c - 97] : c > 64 && c < 91 ? GREEK.up[c - 65] : GREEK[c] || (c < 127 ? String.fromCharCode(c) : '')) : c < 32 ? '' : c < 128 ? String.fromCharCode(c) : base === '/MacRomanEncoding' ? MAC[c - 128] : c < 160 ? WIN[c - 128] : String.fromCharCode(c);
        if (enc && typeof enc === 'object') { let c = 0; for (const x of list(enc.Differences).map(val)) if (typeof x === 'number') c = x; else F.code[c++] = glyph(x); }
      }
      const tu = val(f.ToUnicode);
      if (tu && tu.d) try {
        const t = text8(await data(tu)), hex = h => h.replace(/\s/g, ''), uni = h => { h = hex(h); let s = ''; for (let i = 0; i < h.length; i += 4) s += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return s; };
        for (const x of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const y of x[1].matchAll(/<([^>]*)>\s*<([^>]*)>/g)) F.map.set(parseInt(hex(y[1]), 16), uni(y[2]));
        for (const x of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const y of x[1].matchAll(/<([^>]*)>\s*<([^>]*)>\s*(?:<([^>]*)>|\[([^\]]*)\])/g)) { const a = parseInt(hex(y[1]), 16), z = Math.min(parseInt(hex(y[2]), 16), a + 9999); if (y[3] != null) { const u = uni(y[3]), l = u.charCodeAt(u.length - 1); for (let c = a; c <= z; c++) F.map.set(c, u.slice(0, -1) + String.fromCharCode(l + c - a)); } else [...y[4].matchAll(/<([^>]*)>/g)].forEach((w, i) => F.map.set(a + i, uni(w[1]))); }
      } catch (e) {}
      return F;
    }
    async function run(bytes, res, ctm, out, deep) {   // plays the page's drawing commands, and only writes down where the letters go
      const p = lex(text8(bytes)), R = dict(res), stack = []; let a = [], g = { m: ctm, F: null, z: 1, tc: 0, tw: 0, tz: 1, tl: 0, up: 0 }, tm = I, lm = I;
      const show = s => {
        if (!g.F || !s) return; let t = '', w = 0; const F = g.F;
        for (let i = 0; i < s.length; i += F.two ? 2 : 1) { const c = F.two ? s.charCodeAt(i) << 8 | s.charCodeAt(i + 1) : s.charCodeAt(i); let u = F.map.get(c); if (u == null || u === '\0') u = F.two ? null : F.code[c]; if (u) { t += u; known++; } else lost++; w += ((F.wide.has(c) ? F.wide.get(c) : F.dw) * F.k / 1000 * g.z + g.tc + (c === 32 && !F.two ? g.tw : 0)) * g.tz; }
        const M = mul([1, 0, 0, 1, 0, g.up], mul(tm, g.m)), k = Math.hypot(M[0], M[1]), size = g.z * Math.hypot(M[2], M[3]); if (t && size > .5) out.push({ x: M[4], y: M[5], w: w * k, size: Math.abs(size), t, a: Math.round(Math.atan2(M[1], M[0]) / Math.PI * 2) & 3, off: Math.abs(Math.sin(2 * Math.atan2(M[1], M[0]))) > .2, bold: F.bold });
        tm = mul([1, 0, 0, 1, w, 0], tm);
      };
      const down = (x, y) => { lm = mul([1, 0, 0, 1, x, y], lm); tm = lm; };
      for (let v; (v = p.next()) !== undefined;) {
        if (!v || typeof v !== 'object' || !v.op) { a.push(v); if (a.length > 200) a.shift(); continue; }
        const n = i => (typeof a[i] === 'number' ? a[i] : 0);
        switch (v.op) {
          case 'BT': tm = lm = I; break; case 'Td': down(n(0), n(1)); break; case 'TD': g.tl = -n(1); down(n(0), n(1)); break; case 'T*': down(0, -g.tl); break; case 'Tm': tm = lm = [0, 1, 2, 3, 4, 5].map(n); break;
          case 'Tf': { const f = dict(R.Font)[String(a[0]).slice(1)]; g.F = f ? await font(dict(f)) : null; g.z = n(1); break; }
          case 'Tc': g.tc = n(0); break; case 'Tw': g.tw = n(0); break; case 'Tz': g.tz = n(0) / 100; break; case 'TL': g.tl = n(0); break; case 'Ts': g.up = n(0); break;
          case 'Tj': show(a[0] && a[0].s); break; case '\'': down(0, -g.tl); show(a[0] && a[0].s); break; case '"': g.tw = n(0); g.tc = n(1); down(0, -g.tl); show(a[2] && a[2].s); break;
          case 'TJ': for (const x of Array.isArray(a[0]) ? a[0] : []) if (typeof x === 'number') tm = mul([1, 0, 0, 1, -x / 1000 * g.z * g.tz, 0], tm); else show(x && x.s); break;
          case 'q': stack.push({ ...g }); break; case 'Q': if (stack.length) g = stack.pop(); break; case 'cm': g.m = mul([0, 1, 2, 3, 4, 5].map(n), g.m); break;
          case 'BI': { pics++; const T = text8(bytes), e = T.slice(p.at).search(/\sEI(?=\s|$)/); p.at = e < 0 ? T.length : p.at + e + 3; break; }
          case 'Do': { const x = val(dict(R.XObject)[String(a[0]).slice(1)]); if (x && x.d && x.d.Subtype === '/Form' && deep < 6) { try { await run(await data(x), x.d.Resources || res, mul(list(x.d.Matrix).length === 6 ? list(x.d.Matrix).map(val) : I, g.m), out, deep + 1); } catch (e) {} } else pics++; break; }
        }
        a = [];
      }
    }
    const all = [], N = Math.min(pages.length, PAGES); let letters = 0;
    for (let i = 0; i < N && letters < LETTERS; i++) {
      const p = pages[i], out = [], parts = []; if (tell) tell(i + 1, N); if (i % 4 === 3) await new Promise(r => setTimeout(r));
      for (const c of list(p.Contents)) { const st = val(c); if (st && st.d) try { parts.push(await data(st), Uint8Array.of(10)); } catch (e) {} }
      const bytes = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of parts) { bytes.set(x, at); at += x.length; }
      try { await run(bytes, p.Resources, I, out, 0); } catch (e) {}
      const L = linesOf(out); letters += L.reduce((n, l) => n + l.t.length, 0); all.push(L);
    }
    if (known + lost > 50 && lost > known * .35) throw sorry('The letters in this PDF are stored in a way I can\'t read. ' + PASTE);
    if (letters < 30 * N || letters < 60) throw sorry(pics ? 'This PDF is made of pictures (a scan), so there are no letters in it to read.' : 'I couldn\'t find any text in this PDF. ' + PASTE);
    return joinPages(all);
  }
  function linesOf(runs) {   // letters → lines, in the order they were written (so columns stay whole)
    const way = [0, 0, 0, 0]; for (const r of runs) if (!r.off) way[r.a] += r.t.length; const A = way.indexOf(Math.max(...way)), out = []; let L = null;
    for (const r of runs) {
      if (r.off || r.a !== A) continue; const u = [r.x, r.y, -r.x, -r.y][A], v = [r.y, -r.x, -r.y, r.x][A], gap = L ? u - L.end : 0;
      if (L && Math.abs(v - L.v) < .5 * L.size && gap > -.6 * L.size - (r.size < L.size * .8 ? 0 : 0) && gap < 14 * L.size) {
        if (r.t.trim() && r.t === L.last && Math.abs(u - L.at) < .12 * r.size) continue;   // (fake bold: the same letters twice)
        if (gap > 2.6 * L.size) { L.t = L.t.trimEnd() + '\t' + r.t.trimStart(); } else L.t += (gap > .17 * Math.min(r.size, L.size) && !/\s$/.test(L.t) && !/^\s/.test(r.t) ? ' ' : '') + r.t;
        if (r.size > L.size * 1.1) { L.v = v; L.size = r.size; } L.end = Math.max(L.end, u + r.w); L.bold = L.bold && (r.bold || !r.t.trim()); L.last = r.t; L.at = u;
      } else { if (!r.t.trim()) { if (L && Math.abs(v - L.v) < .5 * L.size) L.end = Math.max(L.end, u + r.w); continue; } if (L) out.push(L); L = { t: r.t, u, v, end: u + r.w, size: r.size, bold: r.bold, last: r.t, at: u }; }
    }
    if (L) out.push(L);
    return out.map(l => ({ ...l, t: l.t.replace(/[ﬀ-ﬆ]/g, c => ['ff', 'fi', 'fl', 'ffi', 'ffl', 'st', 'st'][c.charCodeAt(0) - 0xfb00]).replace(/[\ue000-\uf8ff]/g, '•').replace(/ {2,}/g, ' ').trim() })).filter(l => l.t);
  }
  const mid = a => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0);
  function joinPages(pages) {   // lines → paragraphs and headings, without page numbers and the line that's on top of every page
    const sizes = new Map(), same = new Map(), P = page(); for (const L of pages) for (const l of L) { const k = Math.round(l.size * 2) / 2; sizes.set(k, (sizes.get(k) || 0) + l.t.length); }
    const body = [...sizes].sort((a, b) => b[1] - a[1])[0][0], key = l => l.t.replace(/\d+/g, '#').toLowerCase(), boldly = pages.flat().filter(l => l.bold).length > pages.flat().length * .5;
    for (const L of pages) { const vs = L.map(l => l.v), top = Math.max(...vs), low = Math.min(...vs), h = Math.max(1, top - low); for (const l of L) { l.rim = top - l.v < h * .07 || l.v - low < h * .07; } for (const k of new Set(L.filter(l => l.rim).map(key))) same.set(k, (same.get(k) || 0) + 1); }
    let cur = null, prev = null, stop = false; const done = () => { if (cur) { const t = cur.t.replace(/\s?\[\d+(?:[,–-]\s?\d+)*\]/g, '').replace(/\t/g, ' '); if (cur.k === 'h') P.head(t); else if (cur.k === 'li') P.item(t); else P.para(t); } cur = null; };
    for (const L of pages) {
      if (stop) break; const list = L.filter(l => !(l.rim && (/^(?:page |p\. ?|[-–—] ?)?\d{1,4}(?: ?[-–—]| ?(?:of|\/) ?\d+)?$/i.test(l.t) || pages.length > 2 && same.get(key(l)) > Math.max(2, pages.length * .3))));
      const steps = list.slice(1).map((l, i) => list[i].v - l.v).filter(d => d > 0 && d < 4 * body), lead = mid(steps) || body * 1.3; prev = prev && { ...prev, over: true };
      const wide = mid(list.filter(l => l.t.length > 25).map(l => l.end - l.u)) || 1, tabs = list.filter(l => l.t.split('\t').length === 2).length;
      for (const l of list) {
        const gap = prev ? prev.v - l.v : 0, head = l.t.length < 110 && !/[.,;]$/.test(l.t) && /[A-Za-zÀ-ɏͰ-ӿ]{2}/.test(l.t) && (l.size > body * 1.14 || l.bold && !boldly && l.t.length < 75 && !/:$/.test(l.t)), dot = /^(?:[•◦▪●○■□‣·*–-]|\d{1,2}[.)]|[a-z]\)|\([a-z0-9]\))\s+\S/.test(l.t);
        if (head && /^(?:\d+\.?\s*)?(?:references|bibliography|works cited|literature cited)$/i.test(l.t)) { stop = true; break; }
        if (tabs > 2 && l.t.split('\t').length === 2 && l.t.split('\t')[0].length < 50) { done(); P.out.push(l.t.replace(/:?\t/, ': ')); prev = l; continue; }   // (a list of words and meanings)
        const turned = prev && (prev.over || gap <= 0), near = prev && !turned && gap < lead * 1.32, full = prev && prev.end - prev.u > wide * .72, ends = prev && /[.!?:”")]$/.test(prev.t);
        if (cur && !dot && (head ? cur.k === 'h' && near && Math.abs(prev.size - l.size) < .6 : cur.k !== 'h' && Math.abs(prev.size - l.size) < body * .14 && (near ? !(ends && (!full || l.u > prev.u + .8 * body && l.u < prev.u + 5 * body)) : turned && !ends && /^[a-zà-ÿ(“"\d]/.test(l.t)))) cur.t = /[a-zà-ÿ]-$/.test(cur.t) && /^[a-zà-ÿ]/.test(l.t) ? cur.t.slice(0, -1) + l.t : `${cur.t} ${l.t}`;
        else { done(); cur = { k: head ? 'h' : dot ? 'li' : 'p', t: l.t }; }
        prev = l;
      }
    }
    done(); return P.text();
  }

  // ---------- any file ----------
  function plain(b) {
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
  }
  async function bytes(name, b, tell) {   // → plain text
    const at = (...x) => x.every((c, i) => b[i] === c); if (!b.length) throw sorry('This file is empty.'); if (b.length > MOST) throw sorry('This file is too big to read here. ' + PASTE);
    if (at(0x50, 0x4b)) { const z = unzip(b), has = n => z.names.includes(n), t = has('word/document.xml') ? await docx(z) : has('ppt/presentation.xml') ? await pptx(z) : has('content.xml') ? await odt(z) : null; if (t == null) throw sorry('I can\'t read this kind of file. Word, PowerPoint, LibreOffice, PDF and text files work.'); if (t.length < 20) throw sorry('There\'s no text in this file.'); return t; }
    if (text8(b.subarray(0, 1024)).includes('%PDF-')) return pdf(b, tell);
    if (at(0xd0, 0xcf, 0x11, 0xe0)) throw sorry('This is an old kind of Office file, or it has a password. Save it as .docx or .pptx, or copy the text and paste it here.');
    if (/^\{\\rtf/.test(text8(b.subarray(0, 8)))) throw sorry('I can\'t read .rtf files. Save it as .docx, or copy the text and paste it here.');
    const t = plain(b); if ((t.slice(0, 4000).match(/[\u0000-\u0008\u000e-\u001f\ufffd]/g) || []).length > 8) throw sorry('I can\'t read this kind of file. Word, PowerPoint, LibreOffice, PDF and text files work.');
    return t.slice(0, LETTERS);
  }
  async function read(file, tell) { return { title: String(file.name || 'My text').replace(/\.\w{1,5}$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'My text', text: await bytes(file.name, new Uint8Array(await file.arrayBuffer()), tell) }; }
  return { read, bytes, tiny };
});
