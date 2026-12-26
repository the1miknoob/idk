// Study Buddy's textbooks: finds the right sections in OpenStax's free school books (books.json knows where every section is)
// and reads them: what you should know, key words with their meanings, the summary, real textbook questions with answers, worked examples.
// Works in the browser (window.StudyBooks) and in Node (for tests and for making books.json).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./brain.js'));
  else root.StudyBooks = factory(root.StudyBrain);
})(typeof self !== 'undefined' ? self : this, function (Brain) {
  'use strict';

  // ---------- a small reader for XML and HTML: every tag becomes { t: name, a: its attributes, k: what's inside } ----------
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', thinsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', times: '×', minus: '−', deg: '°', middot: '·', eacute: 'é', egrave: 'è', ouml: 'ö', uuml: 'ü', auml: 'ä', sup2: '²', sup3: '³', frac12: '½', frac14: '¼', pi: 'π' };
  const decode = s => (s.includes('&') ? s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] !== '#') return ENT[e] != null ? ENT[e] : m;
    const c = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1);
    return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : '';
  }) : s);
  const VOID = /^(br|img|hr|wbr|input|meta|source)$/;
  function tree(src) {
    const top = { t: '#', a: '', k: [] }, stack = [top], re = /<(?:!--[\s\S]*?--|!\[CDATA\[([\s\S]*?)\]\]|[!?][^>]*|(\/?)([\w:.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?))>/g;
    let at = 0, m;
    const put = s => { if (s) stack[stack.length - 1].k.push(s); };
    while ((m = re.exec(src))) {
      put(decode(src.slice(at, m.index))); at = re.lastIndex;
      if (m[1] != null) { put(m[1]); continue; }
      if (!m[3]) continue;
      const tag = m[3].toLowerCase().replace(/^\w+:/, '');
      if (m[2]) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].t === tag) { stack.length = i; break; } }
      else { const n = { t: tag, a: m[4] || '', k: [] }; stack[stack.length - 1].k.push(n); if (!m[5] && !VOID.test(tag)) stack.push(n); }
    }
    put(decode(src.slice(at))); return top;
  }
  const attr = (n, name) => { const m = n.a && n.a.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)); return m ? decode(m[1] != null ? m[1] : m[2]) : ''; };
  function all(n, tag, out = []) { for (const x of n.k) if (x.t) { if (x.t === tag) out.push(x); all(x, tag, out); } return out; }
  function one(n, tag) { for (const x of n.k) if (x.t) { if (x.t === tag) return x; const y = one(x, tag); if (y) return y; } return null; }

  // ---------- math and small print in plain letters: x², H₂O, √(b² − 4ac), (a + b)/2 ----------
  const UP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '–': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', x: 'ˣ', y: 'ʸ', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', k: 'ᵏ', m: 'ᵐ', t: 'ᵗ', r: 'ʳ', p: 'ᵖ' };
  const LOW = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '−': '₋', '–': '₋', a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', h: 'ₕ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', p: 'ₚ', s: 'ₛ', t: 'ₜ', i: 'ᵢ', r: 'ᵣ', u: 'ᵤ', v: 'ᵥ' };
  const sup = s => { s = s.trim(); if (/^(st|nd|rd|th)$/.test(s)) return s; if (/^[°′″'*]+$/.test(s)) return s; const c = [...s.replace(/\s/g, '')]; return !c.length ? '' : c.every(x => UP[x]) ? c.map(x => UP[x]).join('') : c.length === 1 ? '^' + s : `^(${s})`; };
  const sub = s => { s = s.trim(); const c = [...s.replace(/\s/g, '')]; return !c.length ? '' : c.every(x => LOW[x]) ? c.map(x => LOW[x]).join('') : `_${/^\w+$/.test(s) ? s : `(${s})`}`; };
  const BAD = '\u0002', REF = '\u0001';   // something that can't be said in letters (a table, a picture), and "see figure 5"
  const single = s => /^(?:[\w.α-ωΑ-Ω]+[²³⁴⁵⁶ⁿ₀-₉ₐ-ₜᵢᵣᵤᵥ]*|√\([^()]*\)|√\w+|\([^()]*\)[²³⁴]?)$/.test(s);
  const wrap = (s, down) => { s = s.trim(); return single(s) && !(down && /^\d+[a-zA-Zα-ω√]/.test(s)) ? s : `(${s})`; };   // (down: below the line, where 1/2a would be read wrong)
  function mathKids(n) {
    let s = '', frac = -1;   // (frac: where the last fraction starts, so "1/2 b" becomes (1/2)b)
    for (const x of n.k) {
      if (!x.t) { if (x.trim()) s += x.replace(/\s+/g, ' ').trim(); continue; }
      let p = mathOf(x); if (!p) continue;
      if (x.t === 'mo') {
        const o = p.trim(); if (/^[=<>≤≥≠≈→←⟶↔⇌∈≡~×·÷∙⋅•*∝+\-−–±∓,;:]$/.test(o)) frac = -1;   // (a sign after a fraction: it's done, no brackets needed)
        if (/^[=<>≤≥≠≈→←⟶↔⇌∈≡~×·÷∙⋅•*∝]$/.test(o)) { s = s.trimEnd() + ` ${o === '⋅' || o === '∙' || o === '•' ? '·' : o} `; continue; }
        if (/^[+\-−–±∓]$/.test(o)) { const k = o === '-' || o === '–' ? '−' : o; s = /[\w)\]²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀-₉′°%|!πθαβγλμσωΔ]\s*$/.test(s) ? s.trimEnd() + ` ${k} ` : s + k; continue; }
        if (o === ',' || o === ';' || o === ':') { s = s.trimEnd() + o + ' '; continue; }
        p = o;
      }
      if (/[a-z]{2,}$/i.test(s) && /^[\w(θαβπ]/.test(p) && x.t !== 'mo' && !/^\(/.test(p)) s += ' ';
      if (frac >= 0 && x.t !== 'mo' && /^[\w(√α-ω]/.test(p)) s = `${s.slice(0, frac)}(${s.slice(frac).trim()})`;
      frac = x.t === 'mfrac' ? s.length : -1; s += p;
    }
    return s;
  }
  function mathOf(n) {
    const k = n.k.filter(x => x.t), a = i => (k[i] ? mathOf(k[i]) : '');
    switch (n.t) {
      case 'mi': case 'mn': case 'mo': case 'ms': return n.k.map(x => (x.t ? mathOf(x) : x)).join('').replace(/[\u2061-\u2064]/g, '').replace(/\s+/g, ' ').trim();
      case 'mtext': return n.k.map(x => (x.t ? mathOf(x) : x)).join('').replace(/\s+/g, ' ');
      case 'mspace': return ' ';
      case 'mfrac': return `${wrap(a(0))}/${wrap(a(1), true)}`;
      case 'msqrt': { const s = mathKids(n).trim(); return '√' + (/^[\w.]+$/.test(s) ? s : `(${s})`); }
      case 'mroot': return `${a(1).trim() === '3' ? '∛' : a(1).trim() === '4' ? '∜' : sup(a(1)) + '√'}${wrap(a(0))}`;
      case 'msup': return `${/[ /]/.test(a(0).trim()) && !/^\(.*\)$/.test(a(0).trim()) ? `(${a(0).trim()})` : a(0)}${/^[′'″]+$/.test(a(1).trim()) ? a(1).trim() : sup(a(1))}`;
      case 'msub': return a(0) + sub(a(1));
      case 'msubsup': return a(0) + sub(a(1)) + sup(a(2));
      case 'mover': { const b = a(0).trim(), o = a(1).trim(); return b.length === 1 && /^[¯‾_ˉ―–—-]$/.test(o) ? b + '\u0304' : b.length === 1 && /^[\^ˆ⌢]$/.test(o) ? b + '\u0302' : b; }
      case 'munder': return /^\s*lim\s*$/.test(a(0)) ? `lim(${a(1).trim()}) ` : a(0);
      case 'munderover': return `${a(0).trim()}(${a(1).trim()} to ${a(2).trim()}) `;
      case 'mfenced': { const o = attr(n, 'open') || '(', c = attr(n, 'close') || ')'; return o + k.map(mathOf).join(', ') + c; }
      case 'mtable': case 'mmultiscripts': case 'mlongdiv': case 'mstack': return BAD;
      case 'mphantom': case 'annotation': case 'annotation-xml': case 'none': return '';
      default: return mathKids(n);
    }
  }
  const math = n => mathKids(n).replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();

  // ---------- the words in a tag ----------
  const DROP = /^(figure|media|image|iframe|table|note|exercise|footnote|label|caption|title|commentary|example|script|style|metadata)$/;
  function txt(n) {
    if (!n.t) return n;
    if (n.t === 'math') return math(n);
    if (n.t === 'newline' || n.t === 'br' || n.t === 'space') return ' ';
    if (n.t === 'sup' || n.t === 'sub') return (n.t === 'sup' ? sup : sub)(n.k.map(txt).join(''));
    if (n.t === 'link') { const s = n.k.map(txt).join(''); return s.trim() ? s : attr(n, 'url') ? '' : REF; }
    if (n.t === 'list') { const l = n.k.filter(x => x.t === 'item').map(x => txt(x).trim().replace(/[;,]$/, '')); return ' ' + (/enumerated/.test(n.a) ? l.map((t, i) => `${i + 1}) ${t}`).join(' ') : l.map(t => t.replace(/\.$/, '')).join('; ') + (/\.$/.test(l[l.length - 1] || '') ? '.' : '')); }
    if (n.t === 'media' || n.t === 'figure' || n.t === 'table') return BAD;
    if (DROP.test(n.t)) return '';
    return n.k.map(txt).join('');
  }
  // "(Figure 5)" and "as shown in Figure 5" go, so a sentence can stand without its picture
  const tidy = s => s.replace(/\s+/g, ' ')
    .replace(/\s*[([][^()[\]]{0,40}\u0001[^()[\]]{0,40}[)\]]/g, '').replace(/,?\s*(?:as )?(?:shown|illustrated|pictured|seen|depicted|summarized|listed|described) (?:in|by) (?:the )?\u0001(?: (?:above|below))?/gi, '').replace(/\(\s*\)/g, '')
    .replace(/\s+([,.;:?!])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const line = n => (n ? tidy(typeof n === 'string' ? n : n.k.map(txt).join('')) : '');
  const ok = s => s && !s.includes(REF) && !s.includes(BAD);

  // ---------- one section of a book ----------
  const SKIP = /reference|further|suggested|contrib|works-?c|hot-links|living-words|video|project|activities|exploration|\blab\b|workplace|working-net|ethics|collab|personal-application|interactive-exercise|visual-exercise|peer-review|column-container/i;
  const SUM = /^(?:section-)?summary$|^key-concepts$/, ASK = /multiple-choice|review-questions|section-quiz|short-answer|free-response|critical-thinking|self-check|true-false|fill-in|check-understanding|exercises|practice|problems|homework|^concept$|thought-questions|extended-response|writing|everyday|practice-test/;
  function read(xml) {
    const d = tree(xml), doc = one(d, 'document') || d, meta = one(doc, 'metadata');
    const out = { title: '', goals: [], paras: [], sum: [], gloss: [], asks: [], open: [], drill: [], examples: [], forms: [] };
    const tn = doc.k.find(x => x.t === 'title') || (meta && one(meta, 'title')); out.title = line(tn);
    const goals = n => { for (const x of all(n, 'item')) { const s = line(x).replace(/[.;]$/, ''); if (ok(s) && s.length > 8 && s.length < 190 && out.goals.length < 9 && !out.goals.includes(s)) out.goals.push(s.charAt(0).toUpperCase() + s.slice(1)); } };
    if (meta && one(meta, 'abstract')) goals(one(meta, 'abstract'));
    let lead = '';   // "In the following exercises, solve…": what to do with the problems below it
    const ask = (n, cls) => {
      const p = one(n, 'problem'), s = one(n, 'solution'); if (!p) return;
      const list = all(p, 'list').find(l => /enumerated/.test(l.a) || /multiple-choice|section-quiz|review-questions/.test(cls)), opts = list ? list.k.filter(x => x.t === 'item').map(line) : [];
      const drop = (x, y) => ({ ...x, k: x.k.filter(z => z !== y).map(z => (z.t ? drop(z, y) : z)) });
      const q = line(list ? drop(p, list) : p), a = s ? line(s) : '';
      if (!ok(q) || q.length > 420) return;
      if (opts.length >= 2) {
        if (!opts.every(o => ok(o) && o.length < 220) || opts.length > 6 || !a) return;
        const L = a.match(/^\(?([A-Fa-f])\)?\s*(?:[.):]|$)/), i = L ? L[1].toLowerCase().charCodeAt(0) - 97 : opts.indexOf(a);
        if (i >= 0 && i < opts.length) out.asks.push({ q, o: opts, a: i });
        return;
      }
      if (!ok(a) || /^(?:sample |possible )?(?:answers?|responses?|student answers?) (?:may|will|can|should|could) vary/i.test(a)) return;
      if (/^(true|false)\.?$/i.test(a)) { out.asks.push({ q, o: ['True', 'False'], a: /^t/i.test(a) ? 0 : 1 }); return; }
      if (/_{3,}/.test(q)) { if (a.length < 40) out.open.push({ q: q.replace(/_{3,}/g, '_____'), a: a.replace(/\.$/, ''), blank: true }); return; }
      if (/ⓑ|\(b\)/.test(q + a)) return;
      if (lead && q.length < 110) { if (a.length < 90) out.drill.push({ q: `${lead}: ${q}`, a }); }
      else if (/[?]$|^(why|how|what|explain|describe|compare|name|list|define)/i.test(q) && q.length > 14 && a.length > 3 && a.length < 420) out.open.push({ q, a });
    };
    const example = n => {
      const p = one(n, 'problem'), s = one(n, 'solution'), t = n.k.find(x => x.t === 'title'); if (!p || !s || all(s, 'media').length || all(s, 'table').length || all(p, 'media').length) return;
      const q = line({ t: 'x', k: p.k.filter(x => x.t !== 'note' && x.t !== 'title') }), steps = [];
      const go = x => { for (const y of x.k) if (y.t) { if (/^(para|item|equation)$/.test(y.t) && !all(y, 'para').length && !all(y, 'item').length) { const l = line(y); if (l) steps.push(l); } else if (!/^(title|label|commentary)$/.test(y.t)) go(y); } };
      go(s);
      if (ok(q) && q.length > 12 && q.length < 420 && steps.length && steps.length < 13 && steps.every(ok) && steps.join('').length < 1000 && !/ⓑ/.test(q)) out.examples.push({ title: line(t), q, steps });
    };
    // the summary: "Quadratic Formula The solutions…" gets its colon back, and numbered steps stay together with what they're for
    const main = n => { const k = n.k.filter(x => x.t || x.trim()), flat = k[0] && k[0].t === 'para' ? k[0].k.concat(k.slice(1)) : n.k, f = flat.find(x => x.t || x.trim()); if (f && f.t === 'emphasis' && !/italic/.test(f.a)) { const h = line(f), r = line({ t: 'x', k: flat.filter(x => x !== f) }); if (h && r && h.length < 80 && /^[A-Z(]/.test(r) && !/[.:!?,]$/.test(h)) return `${h}: ${r}`; } const nl = flat.findIndex(x => x.t === 'newline'); if (nl > 0) { const h = line({ t: 'x', k: flat.slice(0, nl) }), r = line({ t: 'x', k: flat.slice(nl + 1) }); if (h && r && h.length < 80 && !/[.:!?,;]$/.test(h)) return `${h}: ${r}`; } return line(n); };
    const para = (n, sec, level) => {
      const t = line(n), terms = all(n, 'term').map(line).filter(x => x && ok(x) && x.length < 60);
      if (t.replace(/[\u0001\u0002]/g, '').length > 1) out.paras.push({ sec, level, t, terms });
    };
    const walk = (n, sec, level, mode, cls) => {
      for (const x of n.k) {
        if (!x.t) continue;
        const c = attr(x, 'class');
        if (x.t === 'section') {
          const title = line(x.k.find(y => y.t === 'title'));
          if (/objective|outcome/i.test(c) && !mode) goals(x);
          else if (SKIP.test(c) || /^(references|further reading|glossary)$/i.test(title)) continue;
          else if (SUM.test(c) || /^(key concepts|section summary|summary|chapter review)$/i.test(title)) walk(x, title, level + 1, 'sum', c);
          else if (/key-equations|formula-review/.test(c) || /^(key equations|formula review)$/i.test(title)) forms(x);
          else if (/key-terms/.test(c)) out.keys = all(x, 'item').map(line).filter(ok);
          else if (ASK.test(c) || mode === 'ask') { lead = ''; walk(x, title, level + 1, 'ask', c || cls); lead = ''; }
          else walk(x, title || sec, level + 1, mode, cls);
        } else if (x.t === 'note') {
          if (/objective/.test(c)) goals(x);
          else if (/worked-example/.test(c)) example(x);
          else if (/\bformula\b/.test(c)) { const s = line(x); if (ok(s) && s.length < 200 && /=/.test(s)) out.forms.push({ name: line(x.k.find(y => y.t === 'title')).replace(/^formula$/i, ''), text: s }); }
        } else if (x.t === 'example') example(x);
        else if (x.t === 'exercise') { if (mode === 'ask') ask(x, cls || ''); else if (!mode && attr(x, 'type') !== 'example') ask(x, 'inline'); }
        else if (x.t === 'para') {
          const l = mode === 'ask' ? line(x) : '', m = l.match(/^(?:For|In) the following (?:exercises?|problems?),?\s*(.{5,120}?)[.:]?$/i);
          if (mode === 'ask') { if (m) lead = ok(m[1]) ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : ''; }
          else if (mode === 'sum') { const s = main(x); if (ok(s)) out.sum.push(s); }
          else para(x, sec, level);
        } else if (x.t === 'list') {
          if (mode === 'ask') continue;
          if (mode === 'sum' && /enumerated/.test(x.a) && out.sum.length) { const t = `${out.sum.pop().replace(/[.:]$/, '')}: ${line({ t: 'x', k: [x] })}`; if (ok(t) && t.length < 330) out.sum.push(t); continue; }
          for (const y of x.k) if (y.t === 'item') { if (mode === 'sum') { const s = main(y); if (ok(s)) out.sum.push(s); } else { const s = line(y); if (s) out.paras.push({ sec, level, t: s, terms: all(y, 'term').map(line).filter(ok), item: true }); } }
        } else if (x.t === 'equation' && !mode && out.paras.length) { const s = line(x).replace(/\s*[,.;]$/, ''), p = out.paras[out.paras.length - 1]; if (ok(s) && s.length < 90) p.eq = (p.eq ? p.eq + '; ' : '') + s; }
        else if (x.t === 'div' || x.t === 'content') walk(x, sec, level, mode, cls);
      }
    };
    const forms = n => { for (const r of all(n, 'row')) { const e = all(r, 'entry').map(line); if (e.length === 2 && ok(e[0]) && ok(e[1]) && e[0] && /[=≈≤≥<>]/.test(e[1]) && e[1].length < 120) out.forms.push({ name: e[0].charAt(0).toUpperCase() + e[0].slice(1), text: e[1] }); } for (const p of all(n, 'para').concat(all(n, 'item'))) { const s = line(p); if (ok(s) && /[=≈≤≥]/.test(s) && s.length < 130 && !all(p, 'item').length) out.forms.push({ name: '', text: s }); } };
    walk(one(doc, 'content') || doc, '', 0, '', '');
    const g = one(doc, 'glossary');
    if (g) for (const x of all(g, 'definition')) { const t = line(one(x, 'term')), m = line(one(x, 'meaning')).replace(/[.;]$/, ''); if (ok(t) && ok(m) && t.length < 60 && m.length > 5) out.gloss.push({ term: t, def: m }); }
    // some books put the meaning straight after the word: "**erosion** the wearing away of rock"
    return out;
  }

  // ---------- finding sections ----------
  const SMALL = new Set('a an the of in and or to for on with by from at as is are was were be do does how what why its their your you i vs versus into about introduction'.split(' '));
  const flat = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const stem = w => (w.length < 4 || /(ss|us|is)$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/([^aeiou]o|ch|sh|x|ss)es$/, '$1').replace(/s$/, ''));
  const toks = s => { const w = flat(s).split(' ').filter(Boolean), k = w.filter(x => !SMALL.has(x) || (x === 'i' && w.length > 1)); return (k.length ? k : w).map(stem); };
  const within = (small, big) => { if (!small.length || small.length > big.length) return -1; for (let i = 0; i + small.length <= big.length; i++) { let j = 0; while (j < small.length && big[i + j] === small[j]) j++; if (j === small.length) return i; } return -1; };
  // ✏️ EDIT: other names a topic has in the books (what people type: what to look for)
  const ALSO = { 'american revolution': ['war for independence', 'declaring independence'], 'american revolutionary war': ['war for independence'], 'american civil war': ['civil war'], 'world war 1': ['world war i', 'great war'], 'first world war': ['world war i', 'great war'], 'world war i': ['great war', 'american isolationism and the european origins of war'], 'second world war': ['world war ii'], 'world war 2': ['world war ii'],
    'global warming': ['climate change'], 'climate change': ['climate and the effects of global climate change'], heart: ['heart anatomy', 'cardiac'], 'human heart': ['heart anatomy'], 'quadratic formula': ['quadratic equations using the quadratic formula'], 'newtons laws of motion': ['newtons second law of motion', 'newtons first law of motion', 'newtons third law of motion'], 'newtons laws': ['newtons second law of motion', 'newtons first law of motion', 'newtons third law of motion'],
    fraction: ['visualize fractions', 'add and subtract fractions'], percentage: ['percent'], 'great depression': ['great depression'], 'roman empire': ['ancient rome', 'roman'], 'ancient egypt': ['egypt'], dna: ['dna structure', 'dna replication'], 'human digestive system': ['digestive system'], brain: ['brain and spinal cord', 'central nervous system'], 'human brain': ['brain and spinal cord'], skeleton: ['skeletal system'], 'human skeleton': ['skeletal system'],
    lungs: ['lungs'], lung: ['the lungs'], blood: ['components of the blood', 'overview of blood'], evolution: ['understanding evolution', 'evolution'], 'natural selection': ['natural selection', 'understanding evolution'], 'electric current': ['ohms law'], electricity: ['electrical charges', 'ohms law'], magnetism: ['magnetic fields'], light: ['speed of light', 'behavior of light'], gravity: ['newtons law of universal gravitation'], 'united states constitution': ['development of the constitution', 'constitutional convention'],
    'triangle': ['triangles'], trigonometry: ['right triangle trigonometry', 'unit circle'], calculus: ['derivatives', 'finding limits'], integer: ['add and subtract integers'], 'negative number': ['add and subtract integers'], 'linear equation': ['solve linear equations', 'linear equations'], mean: ['measures of the center'], 'arithmetic mean': ['measures of the center'], median: ['measures of the center'], 'standard deviation': ['measures of the spread'],
    'loop (computing)': ['while loop', 'for loop'], 'for loop': ['for loop'], 'variable (computer science)': ['variables'], 'computer programming': ['background', 'variables'], 'python (programming language)': ['background'], essay: ['essay'], 'moon': ['the moon'], 'sun': ['the sun'], 'star': ['stars'] };
  // (~ in front: that section is only partly about it, so only the paragraphs that talk about it are used)
  Object.assign(ALSO, {   // what schools call it: what the textbooks call it
    'water cycle': ['biogeochemical cycles'], 'carbon cycle': ['biogeochemical cycles'], 'nitrogen cycle': ['biogeochemical cycles'], 'food chain': ['energy flow through ecosystems'], 'global warming': ['climate and the effects of global climate change'],
    'chemical reaction': ['classifying chemical reactions', 'writing and balancing chemical equations'], 'acid': ['brønsted-lowry acids and bases', 'ph and poh'], 'cell': ['comparing prokaryotic and eukaryotic cells', 'eukaryotic cells'], 'cell (biology)': ['comparing prokaryotic and eukaryotic cells', 'eukaryotic cells'],
    'electoral college': ['the presidential election process'], 'u.s. electoral college': ['the presidential election process'], 'united states electoral college': ['the presidential election process'], 'middle ages': ['the post-roman west in the early middle ages'],
    'american civil war': ['the origins and outbreak of the civil war', 'early mobilization and war', 'the union triumphant'], 'virus': ['viral evolution, morphology, and classification', 'virus infections and hosts'], 'bacteria': ['structure of prokaryotes: bacteria and archaea', 'prokaryotic diversity'],
    'circle': ['solve geometry applications: circles and irregular figures'], 'mean': ['mean, median and mode'], 'median': ['mean, median and mode'], 'average': ['mean, median and mode'], 'mode (statistics)': ['mean, median and mode'],
  });
  Object.assign(ALSO, { 'french revolution': ['revolutions america france haiti'], 'american revolution': ['early years revolution', 'britains law order strategy its consequences', 'destruction tea coercive acts'], 'american revolutionary war': ['early years revolution', 'war south', 'britains law order strategy its consequences'], 'haitian revolution': ['revolutions america france haiti'], 'world war i': ['total war', 'war ends', 'american isolationism european origins war'], 'first world war': ['total war', 'war ends', 'american isolationism european origins war'], 'world war 1': ['total war', 'war ends', 'american isolationism european origins war'],
    'world war ii': ['theaters war', 'unstable peace', 'victory european theater', 'origins war europe asia united states'], 'second world war': ['theaters war', 'unstable peace', 'victory european theater'], 'world war 2': ['theaters war', 'unstable peace', 'victory european theater'], 'cold war': ['cold war begins', 'cold war'], 'industrial revolution': ['capitalism first industrial revolution', 'second industrial revolution', 'early industrialization northeast'], 'age of enlightenment': ['enlightenment'],
    'great depression': ['stock market crash 1929', 'depths great depression', 'great depression'], 'roman empire': ['roman economy trade taxes conquest', 'regions rome', 'religion roman empire'], 'ancient rome': ['roman republic', 'daily life roman family'], 'ancient greece': ['ancient greece'], islam: ['rise message islam', 'islamization religious rule under islam'], 'mongol empire': ['chinggis khan early mongol empire', 'mongol empire fragments'], reformation: ['protestant reformation'], colonialism: ['colonial empires', 'motives means imperialism'], imperialism: ['motives means imperialism', 'colonial empires'],
    mitosis: ['cell cycle', 'cell division'], 'cell division': ['cell cycle', 'cell division'], meiosis: ['process meiosis', 'meiosis'], 'cell biology': ['how cells studied', 'eukaryotic cells', 'prokaryotic cells'], genetics: ['mendels experiments', 'laws inheritance'], heredity: ['mendels experiments', 'laws inheritance'], 'human heart': ['heart anatomy', 'mammalian heart blood vessels'], 'cellular respiration': ['glycolysis', 'citric acid cycle oxidative phosphorylation'],
    volcano: ['~earths crust'], 'plate tectonics': ['~earths crust'], earthquake: ['~earths crust'], 'solar system': ['overview our planetary system', 'origin solar system'], 'theory of relativity': ['spacetime gravity', 'einsteins theory general relativity'], 'general relativity': ['spacetime gravity', 'tests general relativity'], sun: ['structure composition sun', 'the sun'],
    acid: ['bronsted lowry acids bases', 'ph poh', 'relative strengths acids bases'], 'base chemistry': ['bronsted lowry acids bases', 'ph poh'], ph: ['ph poh'], 'electrical circuit': ['series circuits', 'parallel circuits'], 'electrical network': ['series circuits', 'parallel circuits'], 'electric circuit': ['series circuits', 'parallel circuits'], gravity: ['newtons law universal gravitation einsteins theory general relativity', 'newtons universal law gravitation'], energy: ['mechanical energy conservation energy', 'work power workenergy theorem'], memory: ['how memory functions', 'parts brain involved memory', 'problems memory'],
    'mean median and mode': ['mean median mode', 'measures center'], average: ['mean median mode'], function: ['functions function notation'], voting: ['voter turnout', 'voting methods'], 'united states congress': ['institutional design congress'], 'supreme court of the united states': ['supreme court'], 'bill of rights': ['bill rights', 'what civil liberties'] });
  // which books fit which kind of topic (so "Mercury" the planet never gets the metal's page)
  const FIELDS = { space: 'space phys', element: 'chem', chemical: 'chem bio', species: 'bio micro', body: 'body bio', person: '', event: 'hist gov pol', country: 'hist', place: 'hist pol', math: 'math stats', book: 'write', code: 'code' };

  // The index as a list: { id, title, book, ch: chapter's name, no: '5-1', terms, tt: title in stems … }
  function unpack(j) {
    const out = [];
    for (const b of j.books) {
      const book = { key: b[0], name: b[1], by: b[2], repo: b[3], sha: b[4], field: b[5], level: b[6] };
      for (const row of b[7]) {   // "5 Photosynthesis~z2g||Overview Photosynthesis|autotroph,stroma~…": chapter, then module id (in base 36), number if one was left out, title, key words
        const [ch, ...secs] = row.split('~'), no = ch.slice(0, ch.indexOf(' ')), cname = ch.slice(no.length + 1), ct = toks(cname);
        let n = 0;
        secs.forEach((s, i) => { const [id, num, title, terms] = s.split('|'), T = terms ? terms.split(',') : []; n = +num || n + 1; out.push({ id: 'm' + String(parseInt(id, 36)).padStart(5, '0'), title, book, ch: cname, no: `${no}-${n}`, at: i, terms: T, tt: toks(title), ct, kt: T.map(toks) }); });
      }
    }
    return out;
  }
  const slug = t => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘“”"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const urls = s => ({ raw: `https://raw.githubusercontent.com/openstax/osbooks-${s.book.repo}/${s.book.sha}/modules/${s.id}/index.cnxml`, page: `https://openstax.org/books/${s.book.key}/pages/${s.no}-${slug(s.title)}`, book: `https://openstax.org/details/books/${s.book.key}` });

  // topic: what it's called · text: the article about it (when there is one), to check it's really the same thing · field: kind of topic
  const NOT = { 'pythagorean theorem': /cosines/i };   // (sections that only mention it on the way to something harder)
  function find(list, topic, o = {}) {
    const name = String(topic).replace(/\s*\(.*\)$/, ''), key = flat(topic), names = [toks(name)];
    for (const k of new Set([key, flat(name), key.replace(/^the /, ''), toks(name).join(' ')])) for (const a of ALSO[k] || ALSO[String(topic).toLowerCase()] || []) names.push(Object.assign(toks(a), { part: a[0] === '~' }));
    for (const a of o.also || []) names.push(toks(a));
    const text = o.text ? ' ' + toks(o.text).join(' ') + ' ' : '', has = t => text.includes(' ' + t.join(' ') + ' ');
    const fields = o.field ? (FIELDS[o.field] || '').split(' ') : [], hits = [];
    for (const s of list) {
      if (NOT[key] && NOT[key].test(s.title)) continue;
      let sc = 0, whole = false, sure = false;   // (sure: the list above names exactly this section for this topic)
      names.forEach((T, ni) => {
        if (!T.length) return;
        const cut = ni ? 3 : 0, p = within(T, s.tt), all = T.every(w => s.tt.includes(w)); let v = 0, w = false;
        if (T.length === s.tt.length && p === 0) { v = 100; w = true; }
        else if (p >= 0) { v = 72 + 24 * T.length / s.tt.length; w = T.length / s.tt.length >= 0.3; }
        else if (all && T.length > 1) { v = 70 + 16 * T.length / s.tt.length; w = true; }
        const c = within(T, s.ct);
        if (c >= 0 && v < 80) { const cv = 58 + 18 * T.length / s.ct.length - s.at * 2; if (cv > v) { v = cv; w = T.length / s.ct.length >= 0.5; } }
        s.kt.forEach((t, i) => { const e = t.length === T.length && within(T, t) === 0 ? 74 - i * 3 : T.length > 1 && within(T, t) >= 0 ? 58 - i * 2 : T.length === 1 && t[t.length - 1] === T[0] ? 50 - i * 2 : 0; if (e > v) { v = e; w = false; } });
        if (!v && T.length > 1) { const bag = new Set([...s.tt, ...s.ct, ...s.kt.flat()]); if (T.every(x => bag.has(x))) v = 48; }
        if (v - cut > sc) { sc = v - cut; whole = w && !T.part; sure = ni > 0 && v === 100 && !T.part && !/\(/.test(topic); }
      });
      // the article about the topic uses this section's key words: that's what it's about
      let near = 0;
      if (text) { const ks = s.kt.concat(s.tt.filter(w => w.length > 3).map(w => [w])); near = ks.length ? ks.filter(has).length / ks.length : 0; if (sc) sc += near >= 0.5 ? 14 * near : near < 0.2 ? (sure ? 0 : -34) : sure ? 0 : -8; }
      if (!sc) continue;
      if (/^(?:recovering|careers?|confronting|collapse|assault|problems|threats|python careers)\b/i.test(s.title) || /\bcareers\b/i.test(s.title)) sc -= 16;   // (what came after it, or jobs with it: not the thing itself)
      if (fields[0]) sc += fields.includes(s.book.field) ? 8 : -26;
      sc += s.book.level === 1 ? (o.simple ? 9 : 5) : 0;
      hits.push({ s, score: sc, whole, near });
    }
    return hits.sort((a, b) => b.score - a.score);
  }
  // the best one to three: all about the same thing, none twice
  function pick(hits, o = {}) {
    const best = hits[0]; if (!best || best.score < (o.min || 62)) return [];
    const out = [best], kin = { bio: 'bio body micro', body: 'bio body', micro: 'bio micro', chem: 'chem', phys: 'phys space', space: 'space phys', math: 'math', stats: 'stats math', econ: 'econ biz', biz: 'biz econ', hist: 'hist gov', gov: 'gov hist pol', pol: 'pol gov', psych: 'psych', soc: 'soc anth', anth: 'anth soc', phil: 'phil', code: 'code', write: 'write' }[best.s.book.field].split(' ');
    for (const h of hits.slice(1, 40)) {
      if (out.length >= (o.max || 3)) break;
      if (!h.whole && out.filter(x => x.whole).length > 1) continue;   // (two that are all about it are better than a half one)
      if (h.score < best.score - 24 || h.score < 60 || !kin.includes(h.s.book.field)) continue;
      if (out.some(x => { const A = x.s.tt, C = h.s.tt, same = A.filter(w => C.includes(w)).length; return x.s.id === h.s.id || same / Math.min(A.length, C.length) >= 0.99 && x.s.book !== h.s.book || same / Math.max(A.length, C.length) > 0.74; })) continue;
      out.push(h);
    }
    const w = out.filter(h => h.whole); return w.length > 1 ? w : out;
  }

  return { tree, attr, all, one, txt, line, tidy, ok, math, read, unpack, urls, find, pick, toks, flat, stem, within, slug, ALSO, REF, BAD, decode };
});
