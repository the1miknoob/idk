// Study Buddy's sources: asks several places at the same time (each with its own time limit, so a slow one never blocks the others)
// and makes one study set out of what they say: notes, key words, facts, real textbook questions. Two places saying the same thing: shown once.
// Works in the browser (window.StudySources) and in Node (for tests): research() takes the fetch function to use.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./brain.js'), require('./books.js'), '');
  else root.StudySources = factory(root.StudyBrain, root.StudyBooks, (document.currentScript || {}).src || location.href);
})(typeof self !== 'undefined' ? self : this, function (B, K, HERE) {
  'use strict';

  // ✏️ EDIT: the places it can ask. Take one out here and it's gone everywhere; `start: false` means it's off until somebody switches it on
  const PLACES = [
    { id: 'wiki', ic: '🌐', name: 'Wikipedia', tag: 'Wikipedia', line: 'The big encyclopedia', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    { id: 'book', ic: '📚', name: 'School textbooks', tag: 'Textbook', line: 'Real textbooks by teachers, with their questions (OpenStax)', lic: 'CC BY 4.0', licUrl: 'https://creativecommons.org/licenses/by/4.0/' },
    { id: 'lib', ic: '📖', name: 'Wikibooks', tag: 'Wikibooks', line: 'Free study books anyone can help write', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    { id: 'word', ic: '🔤', name: 'Wiktionary', tag: 'Wiktionary', line: 'What a word means and where it comes from', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    { id: 'data', ic: '🔢', name: 'Wikidata', tag: 'Wikidata', line: 'Exact dates and numbers', lic: 'CC0', licUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    { id: 'land', ic: '🗺', name: 'World Factbook', tag: 'World Factbook', line: 'Facts about every country', lic: 'Public domain' },
    { id: 'quote', ic: '💬', name: 'Wikiquote', tag: 'Wikiquote', line: 'What famous people really said', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
    { id: 'chem', ic: '🧪', name: 'PubChem', tag: 'PubChem', line: 'Elements and substances', lic: 'Public domain' },
    { id: 'life', ic: '🐾', name: 'GBIF', tag: 'GBIF', line: 'The family tree of animals and plants', lic: 'CC BY 4.0', licUrl: 'https://creativecommons.org/licenses/by/4.0/' },
    { id: 'nasa', ic: '🔭', name: 'NASA', tag: 'NASA', line: 'Pictures from space', lic: 'Free to use' },
    { id: 'olib', ic: '🏛', name: 'Open Library', tag: 'Open Library', line: 'Who wrote a book, and when', lic: 'Public domain' },
    { id: 'poem', ic: '📝', name: 'PoetryDB', tag: 'PoetryDB', line: 'Whole poems to read and learn', lic: 'Public domain' },
    { id: 'art', ic: '🎨', name: 'Art Institute of Chicago', tag: 'Art museum', line: 'Paintings from a big museum', lic: 'CC0', licUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    { id: 'mdn', ic: '💻', name: 'MDN', tag: 'MDN', line: 'Words from coding and the web', lic: 'CC BY-SA 2.5', licUrl: 'https://creativecommons.org/licenses/by-sa/2.5/' },
  ];
  const place = id => PLACES.find(p => p.id === id) || { id, ic: '📄', name: id === 'own' ? 'Your own text' : id, tag: id === 'own' ? 'Your text' : id, line: '', lic: '' };
  const src = (id, title, url, more) => { const p = place(id); return { id: (more && more.key) || id, place: id, name: p.name, tag: p.tag, title, url: url || '', lic: p.lic, licUrl: p.licUrl || '', by: '', ...(more || {}) }; };

  // ---------- asking: a time limit for every request, nothing asked twice, and after "too many requests" one more try a moment later ----------
  const WM = /^https:\/\/[\w.]*\b(?:wikipedia|wiktionary|wikibooks|wikiversity|wikiquote|wikidata)\.org\//;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function network(fetchFn, most = 10) {   // most: how many questions Wikipedia and its sisters get for one topic (they have a limit per minute)
    const asked = new Map(), count = { wiki: 0, all: 0 };
    function get(url, { ms = 6500, as = 'json', must = false, headers } = {}) {
      const key = as + ' ' + url; if (asked.has(key)) return asked.get(key);
      if (WM.test(url)) { if (count.wiki >= most && !must) return Promise.reject(new Error('enough questions for now')); count.wiki++; }
      count.all++;
      const stop = typeof AbortController === 'function' ? new AbortController() : null; let t;
      const late = new Promise((_, no) => { t = setTimeout(() => { no(new Error('too slow')); if (stop) stop.abort(); }, ms); });
      const go = async again => {
        const r = await fetchFn(url, stop || headers ? { ...(stop ? { signal: stop.signal } : {}), ...(headers ? { headers } : {}) } : undefined);
        if ((r.status === 429 || r.status === 503) && !again) { const s = Math.min(4, +(r.headers && r.headers.get && r.headers.get('retry-after')) || 1.5); await nap(s * 1000); return go(true); }
        if (!r.ok) throw Object.assign(new Error(`answered ${r.status}`), { status: r.status });
        return as === 'json' ? r.json() : r.text();
      };
      const p = Promise.race([go(false), late]).finally(() => clearTimeout(t)); p.catch(() => {});
      asked.set(key, p); return p;
    }
    const like = opts => async url => { const j = await get(url, opts); return { ok: true, status: 200, json: async () => j }; };   // (looks like fetch, for brain.js)
    return { get, like, count };
  }
  const api = (host, params) => `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });

  // ---------- words ----------
  const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  const bare = t => String(t).replace(/\s*\([^)]*\)$/, '');
  const cut = (s, n) => { s = String(s).trim(); if (s.length <= n) return s; const c = s.slice(0, n), k = Math.max(c.lastIndexOf('. '), c.lastIndexOf('; ')); return k > n * .5 ? c.slice(0, k + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const list3 = a => a.slice(0, 4).join(', ');
  const DULL = new Set(K.toks('example called many different also people used use uses using important number large small high low time year way form part type kind group system include including section chapter figure table following term know known first second third two three four five new old good great make made help see found world work working day common general change process result cause place area main major long short often usually mean means became become begin began end set order point side called given need take took using early late later around between during while different another certain however therefore because within without several most more less much very'));
  const topWords = (text, n = 30) => { const m = new Map(); for (const w of K.toks(text)) if (w.length > 3 && !DULL.has(w)) m.set(w, (m.get(w) || 0) + 1); return [...m].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); };
  function about(a, b) { const w = topWords(a), t = new Set(K.toks(b)); return w.length ? w.filter(x => t.has(x)).length / w.length : 0; }   // how much of what a is about is also in b (0 to 1)
  const bag = s => new Set(K.toks(s).filter(w => w.length > 2));
  const same = (a, b) => { const m = Math.min(a.size, b.size); if (m < 3) return false; let n = 0; for (const w of a) if (b.has(w)) n++; return n / m > .74; };
  // sentences that talk to the reader or point at a picture: fine to read, no good as a fact
  // wrong answers for "was born in ___": real cities, never a random word
  const CITIES = 'London,Paris,Vienna,Berlin,Rome,Madrid,Prague,Budapest,Moscow,New York City,Boston,Chicago,Dublin,Edinburgh,Amsterdam,Brussels,Stockholm,Athens,Cairo,Istanbul,Tokyo,Beijing,Mexico City,Buenos Aires,Toronto'.split(',');
  const PEAKS = 'Mount Everest,K2,Kilimanjaro,Mont Blanc,Denali,Aconcagua,Mount Fuji,Mount Elbrus,Mount Olympus,Ben Nevis,Zugspitze,Mount Etna,Matterhorn,Mount Ararat'.split(',');
  const POINTS = /\b[Tt]his(?=[,.;)]| (?:at|in|on|is|was|with|and|to|by|for|from|of|as|can|would|will|may|means|has)\b)/;   // "a pea orbiting this at a distance of 40 centimeters": this what?
  const CHAT = /\b[Tt]his(?=[,.;)]| (?:at|in|on|is|was|with|and|to|by|for|from|of|as|can|would|will|may|means|has)\b)|\bwill be (?:helpful|useful)\b|\b[Ww]ith apologies\b|\bworth (?:remembering|noting|mentioning)\b|\bfinal points?\b|\b(?:[Ww]e|[Ww]e[’'](?:ll|ve|re)|[Uu]s|[Oo]ur|[Yy]ou|[Yy]ou[’'](?:ll|ve|re)|[Yy]our|[Ll]et[’']s|I|my)\b|\b[Tt]h(?:is|ese) (?:section|chapter|module|unit|figure|table|exercise|example|feature|book|text|problem|lesson|image|picture|map|graph|diagram|photo|page|equation|video)s?\b|\b(?:next|previous|last|following) (?:section|chapter|module|example)\b|\b[Ff]igures?\b|\b[Rr]ecall\b|\bearlier in\b|\bsee (?:Chapter|Section|Appendix|above|below)\b|\(credit|\?$|[\u0001\u0002]/;

  // ---------- what kind of topic is it? (from Wikipedia's one-line description and the start of the article) ----------
  const JOB = /\b(?:physicist|chemist|biologist|scientist|naturalist|mathematician|astronomer|engineer|inventor|philosopher|writer|author|novelist|poet|playwright|dramatist|painter|sculptor|artist|composer|musician|singer|rapper|actor|actress|politician|president|prime minister|king|queen|emperor|empress|pharaoh|statesman|stateswoman|general|commander|explorer|navigator|nurse|physician|surgeon|psychologist|economist|historian|activist|leader|lawyer|judge|journalist|footballer|athlete|player|astronaut|cosmonaut|aviator|pilot|business(?:man|woman)|entrepreneur|theologian|saint|pope|monk|prophet|dictator|revolutionary|conqueror|diarist|architect|photographer|director|filmmaker|founder|monarch|slave|abolitionist|suffragette)\b/i;
  const KINDS = [   // (looked for in the first words of the description: "Rupture in a planet's crust" is no planet)
    ['element', /\bchemical element\b/], ['country', /\b(?:country|sovereign state|island nation|city-state)\b(?! music)/],
    ['space', /\b(?:planet|planets|moon of|natural satellite|galaxy|constellation|asteroid|comet|nebula|star|stars|sun|black hole|space (?:probe|station|telescope|mission|shuttle)|spacecraft|spaceflight|planetary system|astronomical|cosmolog\w+)\b/],
    ['poem', /\b(?:poem|sonnet|ode|ballad|haiku)\b/], ['book', /\b(?:novel|novella|play|short story|tragedy|comedy|fable|epic|literary work|book|memoir)\b.*\b(?:by|of|written)\b|\bnovel\b/],
    ['art', /\b(?:painting|sculpture|fresco|mural|statue|art movement|artistic|style of art)\b/],
    ['code', /\b(?:programming|computer|computing|software|algorithm|data structure|markup language|internet|world wide web|operating system|encryption|website)\b/],
    ['math', /\b(?:mathemati\w*|geometr\w*|algebra\w*|theorem|equations?|polynomial|polygon|triangles?|trigonometr\w*|arithmetic|calculus|statistic\w*|probability|integers?|fractions?|quadratic|derivative)\b/],
    ['species', /\b(?:species|subspecies|genus|family|order|class|clade|superorder|suborder|infraorder|phylum|subfamily|breed|group) of\b.*\b(?:mammals?|birds?|fish(?:es)?|reptiles?|insects?|amphibians?|plants?|trees?|flowers?|flowering|animals?|dinosaurs?|cats?|whales?|sharks?|frogs?|snakes?|spiders?|fungi|fungus|bacteria|arachnids?|crustaceans?|mollus[ck]s?|primates?|rodents?|carnivor\w+|felid|canid|bears?|bees?|ants?|butterfl\w+|toothed)\b|\b(?:mammals?|birds?|reptiles?|insects?|amphibians?|marsupials?|rodents?|primates?)$/],
    ['body', /\b(?:organs?|bones?|muscles?|glands?|tissue|blood|human body|digestive|circulatory|respiratory|nervous system|brain|anatom\w*|skeleton|skeletal)\b/],
    ['event', /\b(?:war|wars|battle|revolution|uprising|rebellion|revolt|conflict|siege|invasion|treaty|massacre|pandemic|epidemic|famine|genocide|assassination|crusades?|empire|dynasty|civili[sz]ation|great depression|(?:historical|geopolitical|political) (?:period|movement)|(?:social|reform|cultural) movement)\b|\b\d{3,4}\s?[–-]\s?\d{2,4}\b/],
    ['chemical', /\b(?:chemical (?:compound|substance)|compound|acid|alkali|molecule|mineral|alloy|polymer|sugar|protein|enzyme|hormone|vitamin|medication|drug|hydrocarbon|oxide|gas)\b/],
    ['place', /\b(?:city|capital|town|village|state|province|region|county|river|mountain|island|lake|sea|ocean|desert|strait|canal|continent|peninsula|mountain range|waterfall|bay|gulf|archipelago|territory)\b/],
  ];
  const headOf = d => d.replace(/^(?:an?|the) /i, '').split(/\s(?:in|on|from|that|which|who|where|when|with|for|to|used|between|at|as|whose|concerning|occurring|following|located|along)\s|[,;:]/)[0];
  function kindOf(desc, text, title) {
    const lead = String(text || '').slice(0, 1600), first = (/^[^]*?\w{3}[.!?](?=\s)/.exec(lead) || [lead])[0], d = String(desc || ''), t = String(title || '');
    if (landOf(t)) return 'country';
    const he = (lead.match(/\b(?:he|she|his|her|him)\b/gi) || []).length, dated = /\((?:[^()]*\bborn\b|[^()]*\d{1,4}[^()]*[–-][^()]*\d{1,4})[^()]*\)/.test(first.slice(0, 220)) || /\((?:born|c\.|\d)[^)]*\)|\bfrom \d{3,4}\b/.test(d);
    if ((JOB.test(headOf(d)) || JOB.test(first)) && (he >= 2 || dated && /\(/.test(d)) && !/^(?:\d+[–-]\d+|war|battle|list|position|title|head of|period|revolution|tragedy|play|novel|poem|sonnet)\b/i.test(d) && !/\b(?:war|revolution|empire|dynasty|battle)\b/i.test(t)) return 'person';
    const look = x => { const s = x.toLowerCase(), k = KINDS.find(([, re]) => re.test(s)); return k && k[0]; }, inBrackets = (t.match(/\(([^)]+)\)/) || [])[1] || '';
    return inBrackets && look(inBrackets) || d && (look(headOf(d)) || look((d.match(/\(([^)]+)\)/) || [])[1] || '')) || /\b(?:theorem|equation|triangle|calculus|algebra|geometry|fraction|polygon)s?\b/i.test(t) && 'math' || /\b(?:war|revolution|empire|dynasty|crusades|rebellion)\b/i.test(t) && 'event' || !d && look(headOf(first.replace(/^.*?\b(?:is|are|was|were)\b\s*/, ''))) || 'idea';
  }

  // ---------- one piece per place: { srcs, terms, facts, points, goals, table, timeline, asks, open, quotes, pics, reads … } ----------
  const term = (name, def, more, s, o = {}) => {
    { const c = String(def).match(new RegExp(`^(.{15,}?),? (?:is|are|was|were) (?:also )?called (?:an? |the )?${rx(name)}(?:e?s)?\\b`, 'i')); if (c && !/\bcalled\b/.test(c[1])) def = c[1]; def = String(def).replace(/^If (.+?),? then (?:they|it|these)$/i, 'When $1'); }   // ("The side opposite the 90° angle is called the hypotenuse")
    const T = cap(name), again = new RegExp(`^(?:an? |the )?${rx(name)}s? (?:is|are|was|were|means|refers to|states?(?: that)?|says?(?: that)?),? `, 'i');   // ("Mitosis is the…" → "The…")
    let d = cap(String(def).replace(/\s+/g, ' ').replace(again, '').replace(/^(?:is|are|was|were|means|refers to) (?=an?\b|the\b|any\b|when\b|\w+s\b)/i, '').replace(/[.;,]$/, '').trim()); d = cut(d, 260); return { term: T, def: d, more: more || '', masked: B.mask(d, name), link: '', lc: /^[a-z]/.test(name), s, ...o };
  };
  const good = t => !POINTS.test(t.def) && !/\b(?:is|are) called [^,]{3,40}, and\b|\b(?:they|it|and|or|then|the|an?|of|to|is|are|which|that)$/i.test(t.def) && !/^(?:see |one of the most|not |just |only |also |still |very |part of the reason|e\.g)/i.test(t.def) && t.term.length > 1 && t.def.length > 7 && t.def.split(' ').length > 1 && (t.masked.match(/___/g) || []).length < 2 && t.masked.replace(/___/g, '').trim().length > 7;
  // a sentence with a gap, made by hand: fact('Paris is the capital…', 'Paris')
  const fact = (id, text, answer, type, s, more) => { const at = text.indexOf(answer); return at < 0 ? null : { id, text, answer, type, before: text.slice(0, at), after: text.slice(at + answer.length), sec: '', score: 2, i: 0, s, ...(more || {}) }; };

  // meanings hiding in plain sentences: "Osmosis is the movement of…", "The process is called osmosis."
  const NOTERM = /^(?:it|its|this|these|that|those|they|there|here|he|she|his|her|their|one|what|which|who|some|many|most|all|both|each|every|another|other|such|no|if|when|where|while|as|in|on|at|for|and|but|so|also|then|now|today|the (?:first|second|third|last|next|other|most|main|best|only|same|result|reason|purpose|goal|key|difference|problem|answer|author|following|idea|word|term|name|rest)|an? (?:good|great|common|important|major|new|number|lot|few))\b/i;
  function mine(sents, o = {}) {
    const out = new Map(), want = o.want ? new Set(o.want.map(w => K.toks(w).join(' '))) : null;
    const add = (name, def, whole) => {
      const who = name.match(/^(?:The )?(?:[A-Z][a-z]+ )?(?:[a-z]+ )+((?:[A-Z][\w’'-]+ ?){2,3})$/); if (who) name = who[1];   // ("the French potter Bernard Palissy")
      name = name.replace(/^(?:an?|the)\s/i, '').replace(/[“”"*_]/g, '').trim(); const key = K.toks(name).join(' ');
      if (!key || out.has(key) || name.split(' ').length > 5 || NOTERM.test(name) || /[,;:]/.test(name) || CHAT.test(def) || def.split(' ').length < 4 || def.length > 260 || want && !want.has(key)) return;
      out.set(key, { name, def, whole });
    };
    for (const t of sents) {
      if (t.length > 330 || t.length < 24) continue;
      let m = t.match(/^(?:In [\w ]{3,30}, )?((?:An? |The )?[“"]?[A-Z]?[\w’'-]+[”"]?(?: [\w’'-]+[”"]?){0,4}?)(?: \([^)]{1,60}\))?,? (?:is|are|means?|refers? to|(?:is|are|can be) defined as|occurs? when|was|were) ((?:an?|the|any|one of|when|where|how|those|something|someone) .+)$/);
      if (m && (!/ (?:was|were) (?:an?|the|any|one)/.test(t.slice(m[1].length, m[1].length + 12)) || /^[A-Z][a-z]+ [A-Z]/.test(m[1]))) add(m[1], m[2].replace(/\.$/, ''), t);
      m = t.match(/^(.{18,190}?),? (?:is|are|is also|are also|was|were) (?:called|known as|termed|named|referred to as) (?:an?|the)? ?[“"]?([A-Za-z][\w’'-]*(?: [\w’'-]+){0,3})[”"]?\.?$/);
      if (m && !NOTERM.test(m[1])) add(m[2], m[1].replace(/[;,]?\s*(?:and |but )?(?:this|that|it|which|these|they)$/i, '').replace(/^(\w+) also /, '$1 '), t);
    }
    return [...out.values()];
  }

  // any plain text with "== headings ==" into terms, facts and points, the way brain.js reads an article
  // sentences that only make sense after the one before them (fine to read, no good alone)
  const LEADIN = /^(?:Interestingly|Surprisingly|Not surprisingly|Unfortunately|Fortunately|Importantly|More importantly|Notably|Remarkably|Specifically|Essentially|Basically|Naturally|Obviously|However|Therefore|Thus|Hence|Moreover|Furthermore|In addition|Indeed|In fact|Of course|Similarly|Finally|Consequently|As a result|Also|Still|Likewise|In general|Generally|Nevertheless|Nonetheless|Instead|Additionally|Overall|Clearly|Today), (\w)/;
  const WEAK = /^(?:So|Thus|Then|Therefore|Hence|This|These|That|Those|It|Its|They|Their|He|She|His|Her|Such|Here|There|Now|First|Second|Third|Next|Finally|Once|But|And|Or|Yet|Each of these|Both|Neither|Either|In (?:this|these|that|those|other words|contrast|turn|particular)|By (?:this|doing)|At (?:this|that)|During this|After this|From this|For (?:this|these|example|instance|that)|The (?:organization|group|party|committee|study|researchers|scientists|authors?|team|two|three|pair|couple|incident|attack|speech|treaty|agreement|document|law|bill|act|plan|following)(?:[’']s)?\b(?! of\b)|The (?:result|former|latter|above|answer|rest|same|other)|On the other|Another|Other|Others|One of these|Some of (?:these|them)|Many of (?:these|them)|All of (?:these|this)|Most of (?:these|them)|As (?:shown|described|noted|mentioned|seen|discussed|you)|Notice|Note|Remember|Consider|Suppose|Imagine|Listed|Let|Because of this|Not only|Unlike)\b|[:;]$|\b(?:will be (?:shown|discussed|covered|explored)|as follows|the following|(?:described|shown|listed|discussed|mentioned|given) (?:above|below|earlier)|earlier|below)\b(?=[^.]{0,25}[.:]?$)|, (?:however|though|therefore)[.,]/;
  function digest(text, title, s, o = {}) {
    const art = { title, text, description: '' }, R = B.read(art), plain = x => ({ ...x, lead: false, t: x.t.replace(LEADIN, (m, a) => a.toUpperCase()) });
    const all = R.all.map(plain).filter(x => !CHAT.test(x.t) && !WEAK.test(x.t) && x.t.length < 270), near = o.keys ? all.filter(x => o.keys.some(T => mentions(x.t, T))) : all;
    R.all = near.length >= 5 || o.strict ? near : all;
    if (o.strict) R.all = R.all.filter(x => o.keys.some(T => { const i = K.within(T, K.toks(x.t)); return i >= 0 && i < 3; }) && !/^(?:Think|Use|Find|Solve|Write|Add|Look|Try|Start|Check|Make|Take|Get|Set|Put)\b/.test(x.t));   // (math: only sentences that are about one of the words, not steps of a sum)
    const T = (o.terms || []).slice(), F = B.blanks(R, T, art, o.facts || 14).map(f => ({ ...f, id: s + f.id, s }));
    return { R, F, art };
  }
  const titleCase = s => (s && s === s.toUpperCase() && /[A-Z]{4}/.test(s) ? s.toLowerCase().replace(/(^|[\s:–—-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (Of|And|The|In|To|For|A|An|On|By|With|From|At|Or) /g, x => x.toLowerCase()).replace(/ (Of|And|The|In|To|For|A|An|On|By|With|From|At|Or) /g, x => x.toLowerCase()) : s);

  // Words everybody knows already, and countries that are only mentioned: they go to the end of the list, and out when there are enough others
  const EVERYDAY = /^(?:american|british|english|french|german|russian|chinese|japanese|european|examples?|television|radio|newspaper|hour|minute|second|day|week|month|year|century|quarter|half|people|person|human|man|woman|child|family|friend|house|home|money|name|word|language|number|book|film|movie|music|song|school|website|internet|colou?r|north|south|east|west|world|thing|union|state|city|country|town|village|road|car|train|ship|boat|airplane|summer|winter|spring|autumn|accident|hospital|service|professor|teacher|student|universit(?:y|ie)|college|surface|football|sport|game|doctor|police|story|letter|picture|photograph|size|table|door|street|building|shop|job|eagle)s?$/i;
  const MENTIONED = /^(?:the |an? )?(?:\w+ )?(?:country|sovereign state|island country|nation|city|capital|continent|demonym|nationality|language|unit of time|natural number)\b|^(?:used to mean|people (?:of|from)) /i;

  // --- Wikipedia: the article, its links and their one-line meanings
  async function askWiki(ctx, art) {
    // (now and then a bit of the box at the side comes along: "orbit: 57,910,000 km from Sun Mercury is the…")
    const name = bare(art.title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); art.text = art.text.replace(new RegExp('^\\s*[A-Za-z ]{2,24}: [^\\n]{3,160}? (?=(?:The |An? )?' + name + ' (?:is|was|are|were) )'), '');
    const f = ctx.net.like({ ms: 8000, must: true }), R = B.read(art);
    let linked = [];
    try { const j = await ctx.net.get(api(B.HOST[art.lang], { action: 'parse', page: art.title, prop: 'links', redirects: 1 }), { ms: 5000 }); linked = ((j.parse && j.parse.links) || []).filter(l => l.ns === 0 && l.exists !== false).map(l => l.title || l['*']).filter(Boolean); } catch (e) {}
    if (!linked.length) linked = await B.links(art.title, art.lang, f).catch(() => []);
    const cands = B.candidates(art, R, linked).filter((c, i) => c.score > 1.5 || i < 14), defs = cands.length ? await B.definitions(cands.map(c => c.link), art.lang, f).catch(() => ({})) : {};
    const dull = t => !t.main && !/country|place/.test(ctx.kind || '') && (EVERYDAY.test(t.term) || MENTIONED.test(t.def)), all = B.terms(cands, defs, art), good1 = all.filter(t => !dull(t)), T = good1.concat(all.filter(dull).slice(0, Math.max(0, 12 - good1.length)).map(t => ({ ...t, dull: 1 })));
    const F = B.blanks(R, T, art), N = B.notes(art, R, T, F), s = 'wiki', tag = x => ({ ...x, s });
    return { place: 'wiki', srcs: [src('wiki', art.title, art.url, art.lang === 'simple' ? { name: 'Simple English Wikipedia' } : null)], summary: N.summary.filter(t => t.split(' ').length > 4 && !/^(?:Where|With) /.test(t)), keyFacts: N.keyFacts.filter(t => /[.!?]["”’)]?$/.test(t) && (ctx.kind !== 'math' || K.within(K.toks(name), K.toks(t)) >= 0) && !/^(?:(?:It|This|That) (?:means?|is why)|These|Those|Such|As such|So|But|And|Then|Here|There|Also)\b|^[^,.]{0,24}\bones\b/.test(t)).map(t => ({ t, s })), outline: N.outline.map(tag), timeline: N.timeline.map(tag),
      terms: T.map(tag), facts: F.map(tag), sections: R.secs.map(x => ({ title: x.title, level: x.level, text: x.text })), words: R.all.reduce((a, x) => a + x.n, 0), note: art.title };
  }

  // --- the textbooks: the best one to three sections about the topic, or none
  let shelf = null;
  const books = fetchFn => shelf || (shelf = Promise.resolve().then(() => fetchFn(new URL('books.json', HERE).href)).then(r => { if (!r.ok) throw new Error('no books'); return r.json(); }).then(K.unpack).catch(e => { shelf = null; throw e; }));
  async function pageOf(ctx, s) {   // a section's text. It never changes (the address has the exact version in it), so the browser may keep it
    const u = K.urls(s).raw, box = typeof caches === 'object' && caches ? await caches.open('study-books').catch(() => null) : null;
    const kept = box && await box.match(u).catch(() => null); if (kept) return kept.text();
    let t;
    try { t = await ctx.net.get(u, { as: 'text', ms: 7000 }); }
    catch (e) { t = await ctx.net.get(`https://api.github.com/repos/openstax/osbooks-${s.book.repo}/contents/modules/${s.id}/index.cnxml?ref=${s.book.sha}`, { as: 'text', ms: 6000, headers: { Accept: 'application/vnd.github.raw+json' } }); }   // (some schools block the first address)
    if (!/<document/.test(t)) throw new Error('not a book page');
    if (box) box.put(u, new Response(t)).then(() => box.keys()).then(k => Promise.all(k.slice(0, Math.max(0, k.length - 60)).map(x => box.delete(x)))).catch(() => {});
    return t;
  }
  const mentions = (t, T) => { const w = K.toks(t); return K.within(T, w) >= 0 || T.length > 1 && T.every(x => w.includes(x)); };
  function readBook(ctx, hit, xml) {   // one section → a piece, or null when it turns out to be about something else
    const m = K.read(xml), sec = hit.s, u = K.urls({ ...sec, title: m.title }), key = 'b' + sec.id.slice(1) + (sec.id.startsWith('m0') ? sec.book.key.slice(0, 3) : ''), s = key;
    const names = [K.toks(bare(ctx.topic)), ...(K.ALSO[K.flat(ctx.topic)] || K.ALSO[K.flat(bare(ctx.topic))] || []).map(K.toks)].filter(T => T.length), on = t => names.some(T => mentions(t, T));
    let paras = m.paras.map(p => (/openstax\.org\/l\//.test(p.t) ? { ...p, t: p.t.replace(/[^.!?\n]*https?:\/\/(?:www\.)?openstax\.org\/l\/\S*\s*/g, '').trim() } : p)).filter(p => p.t.length > 25), whole = hit.whole;
    const talk = paras.filter(p => on(p.t) || p.terms.some(on)), text0 = paras.map(p => p.t).join('\n'), near = ctx.text ? about(text0, ctx.text) : 1;
    if (!whole && talk.length >= Math.max(4, paras.length * .45)) whole = true;   // (nearly every paragraph is about it)
    if (whole ? near < .2 && !on(m.title) || near < .12 : near < .24) return null;
    if (!whole) {
      if (talk.length < 3 && !paras.some(p => p.sec && on(p.sec)) && !m.gloss.some(g => on(g.term))) return null;   // (only named in passing)
      const secs = new Set(paras.filter(p => p.sec && on(p.sec)).map(p => p.sec)); paras = paras.filter(p => secs.has(p.sec) || talk.includes(p));
      if (paras.length < 2 && !m.gloss.some(g => on(g.term))) return null;
    }
    const clean = p => B.sentences(p.t).filter(t => !/[\u0001\u0002]/.test(t)).join(' ') + (p.eq && !/[.!?]$/.test(p.t) ? ' ' + p.eq.replace(/[,.]$/, '') + '.' : '');
    let text = '', last = null; const secs = [];
    for (const p of paras) { const t = clean(p); if (t.length < 25) continue; const h = titleCase(p.sec) || m.title; if (h !== last) { text += `\n== ${h} ==\n`; secs.push({ title: h, level: 1, text: '' }); last = h; } text += t + '\n'; const z = secs[secs.length - 1]; z.text += (z.text ? '\n' : '') + (p.item ? '• ' : '') + t; }
    if (text.length < 200) return null;
    // key words: the book's own list first, then bold words whose sentence says what they are
    const flatText = ' ' + K.toks(text).join(' ') + ' ', times = n => flatText.split(' ' + K.toks(n).join(' ') + ' ').length - 1, bold = [...new Set(paras.flatMap(p => p.terms))];
    const have = new Set(), T = [], artText = ' ' + K.toks(ctx.text || '').join(' ') + ' ';
    const take = (name, def, more) => { const k = K.toks(name).join(' '), n = times(name); if (have.has(k) || !whole && !n && !on(name)) return; const t = term(name.replace(/\s*\([^)]*\)$/, ''), def, more, s); if (!good(t) || CHAT.test(t.def)) return; have.add(k); const said = ctx.text ? artText.split(' ' + K.toks(name).join(' ') + ' ').length - 1 : 0; T.push({ ...t, w: Math.min(n, 9) + (on(name) ? 6 : 0) + (said ? 7 + Math.min(6, said) : 0) }); };   // (w: how much it matters here. The encyclopedia using the word too says a lot)
    m.gloss.forEach(g => take(g.term, g.def));
    const sents = B.read({ title: m.title, text }).all.map(x => x.t);
    mine(sents, { want: bold }).forEach(d => take(d.name, d.def, d.whole));
    T.sort((a, b) => b.w - a.w); const terms = T.slice(0, whole ? 13 : 6), math = /math|stats/.test(sec.book.field), D = digest(text, bare(ctx.topic), s, { terms, strict: math, facts: math ? 5 : whole ? 14 : 7, keys: (math ? [] : names).concat(terms.map(t => K.toks(t.term))) });
    // the summary at the end of the section: the main ideas in the book's own words
    let points = m.sum.flatMap(x => (x.length > 240 && !/ 2\) /.test(x) ? B.sentences(x) : [x])).filter(t => t.length > 28 && t.length < 330 && !CHAT.test(t)).map(t => t.replace(/([^.!?])$/, '$1.'));
    if (!whole) points = points.filter(on);
    const why = (q, a) => { const w = bag(q + ' ' + a), A = bag(a); let best = '', bs = 0; for (const t of sents) { if (t.length > 260) continue; const b = bag(t); let n = 0, k = 0; for (const x of w) if (b.has(x)) n++; for (const x of A) if (b.has(x)) k++; const v = n / Math.sqrt(w.size) + (A.size ? 1.6 * k / A.size : 0); if (n >= 3 && (k || !A.size) && v > bs) { bs = v; best = t; } } return bs > 1.7 ? best : ''; };
    const asks = m.asks.filter(q => q.q.length < 300 && !CHAT.test(q.q.replace(/\?$/, '')) && !/\b(?:shown|above|below|passage|excerpt)\b/i.test(q.q) && (whole || on(q.q + ' ' + q.o.join(' ')))).slice(0, 12).map((q, i) => ({ id: `q:${key}:${i}`, q: q.q, o: q.o, a: q.a, why: why(q.q, q.o[q.a]), s }));
    const open = m.open.filter(q => !/[\u0001\u0002]|\bfigure\b/i.test(q.q + q.a) && q.a.length < 330 && q.q.length < 230 && (whole || on(q.q + ' ' + q.a))).slice(0, 7).map((q, i) => ({ id: `o:${key}:${i}`, q: q.q, a: q.a, blank: !!q.blank, s }));
    const drill = whole ? m.drill.filter(q => q.q.length < 170 && !/graph|sketch|draw|table|calculator/i.test(q.q)).filter((q, i, a) => i % Math.max(1, Math.floor(a.length / 8)) === 0).slice(0, 8).map((q, i) => ({ id: `d:${key}:${i}`, q: q.q, a: q.a, s })) : [];
    const N = B.notes(D.art, D.R, terms, D.F), past = /hist|gov|pol/.test(sec.book.field) || /event|person|country|place/.test(ctx.kind);
    return { s, whole, near, score: hit.score, src: src('book', m.title, u.page, { key, name: sec.book.name, by: `${sec.book.by}, OpenStax`, more: u.book }), goals: whole ? m.goals : [], terms, facts: D.F, points, asks, open, drill, examples: whole ? m.examples.map(e => ({ ...e, s })) : [], forms: whole ? m.forms.map(f => ({ ...f, s })) : [],
      keyFacts: N.keyFacts.filter(t => t.length < 240 && !WEAK.test(t)).slice(0, 6).map(t => ({ t, s })), timeline: past ? N.timeline.map(t => ({ ...t, s })) : [], outline: whole ? N.outline.map(o => ({ ...o, s })) : [], read: { title: m.title, s, secs } };
  }
  async function askBooks(ctx) {
    const all = await ctx.books(), hits = K.find(all, ctx.topic, { text: ctx.text, field: ctx.kind, simple: ctx.simple, also: ctx.topic === ctx.query ? [] : [bare(ctx.query)] }), pick = K.pick(ctx.kind === 'country' ? hits.filter(h => h.whole) : hits, { max: ctx.simple ? 2 : 3 });
    const got = (await Promise.all(pick.map(h => pageOf(ctx, h.s).then(x => readBook(ctx, h, x), e => e)))).filter(Boolean), pages = got.filter(g => !(g instanceof Error)).sort((a, b) => b.whole - a.whole || b.score - a.score);
    if (!pages.length) { if (got.length) throw got[0]; return null; }
    const seen = new Set(), terms = pages.flatMap(p => p.terms).sort((a, b) => b.w - a.w).filter(t => { const k = K.toks(t.term).join(' '); return !seen.has(k) && seen.add(k); }).slice(0, 20).map(({ w, ...t }) => t);
    const lots = (k, n) => { const out = [], most = Math.max(...pages.map(p => p[k].length)); for (let i = 0; i < most && out.length < n; i++) for (const p of pages) if (p[k][i] && out.length < n) out.push(p[k][i]); return out; };   // (a few from each, best first)
    return { place: 'book', srcs: pages.map(p => p.src), goals: lots('goals', 7), terms, facts: lots('facts', 24), points: pages[0].points.slice(0, 7).map(t => ({ t, s: pages[0].s })).concat(pages.slice(1).flatMap(p => p.points.slice(0, 3).map(t => ({ t, s: p.s })))).slice(0, 10),
      asks: lots('asks', 24), open: lots('open', 12), drill: lots('drill', 10), examples: lots('examples', 3), forms: lots('forms', 8), keyFacts: lots('keyFacts', 8), timeline: lots('timeline', 10), outline: pages.flatMap(p => p.outline.slice(0, 3)).slice(0, 5), reads: pages.map(p => p.read), note: pages.map(p => p.src.title).join(', ') };
  }

  // --- Wikibooks (and its schoolbooks for children): the page whose name has the topic in it
  async function askLibrary(ctx) {
    const name = bare(ctx.topic), T = K.toks(name), host = 'en.wikibooks.org';
    const j = await ctx.net.get(api(host, { action: 'query', generator: 'search', gsrsearch: `intitle:"${name.replace(/"/g, '')}"`, gsrlimit: 8, gsrnamespace: '0|110', prop: 'info', inprop: 'url' }), { ms: 5000 });
    const pages = ((j.query && j.query.pages) || []).map(p => { const part = String(p.title).split('/').pop(), t = K.toks(part.replace(/^Wikijunior:/, '')); return { ...p, part, v: K.within(T, t) < 0 ? 0 : T.length / t.length * 3 + Math.min(2, (p.length || 0) / 9000) + (/A-level|IB |GCSE|High School|General|Wikijunior|Biology|Chemistry|Physics|Calculus|Algebra|History/i.test(p.title) ? .7 : 0) }; }).filter(p => p.v > 1.4 && p.length > 1800 && p.length < 90000 && !/cookbook|minecraft|cheats?\b|test bank|quiz/i.test(p.title)).sort((a, b) => b.v - a.v);
    if (!pages.length) return null;
    const p = pages[0], e = await ctx.net.get(api(host, { action: 'query', prop: 'extracts', titles: p.title, explaintext: 1, exsectionformat: 'wiki' }), { ms: 6000 }), text = ((((e.query || {}).pages || [])[0] || {}).extract || '');
    if (text.length < 900 || ctx.text && about(text, ctx.text) < .3) return null;
    const s = 'lib', D = digest(text.replace(/^(.)/, '== ' + p.part + ' ==\n$1'), name, s, { facts: 8 }), secs = D.R.secs.filter(x => x.text).map(x => ({ title: x.title, level: x.level, text: x.text }));
    if (D.R.all.filter(x => mentions(x.t, T)).length < 4) return null;
    const N = B.notes(D.art, D.R, [], D.F);
    return { place: 'lib', srcs: [src('lib', p.title.replace(/\//g, ' › '), p.fullurl || `https://${host}/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`)], facts: D.F, keyFacts: N.keyFacts.slice(0, 4).map(t => ({ t, s })), reads: [{ title: p.part, s, secs }], terms: mine(D.R.all.map(x => x.t)).map(d => term(d.name, d.def, d.whole, s)).filter(good).slice(0, 6), note: p.title.split('/')[0] };
  }

  // --- Wiktionary: where the word comes from, and what it means
  async function askWord(ctx) {
    const w = bare(ctx.topic), low = w.charAt(0).toLowerCase() + w.slice(1), proper = ctx.text && !new RegExp(`(^|[^\\w])${rx(low)}(?![\\w])`).test(ctx.text) || /country|person|place/.test(ctx.kind);
    const j = await ctx.net.get(api('en.wiktionary.org', { action: 'query', prop: 'extracts', titles: proper ? w : low, redirects: 1, explaintext: 1, exsectionformat: 'wiki' }), { ms: 5500 });
    return readWord(ctx, proper ? w : low, ((((j.query || {}).pages || [])[0] || {}).extract || ''));
  }
  function readWord(ctx, w, text) {
    const m = text.match(/(?:^|\n)==\s*English\s*==\s*\n([\s\S]*?)(?=\n==[^=]|$)/); if (!m) return null;
    const part = re => { const x = m[1].match(new RegExp(`(?:^|\\n)={3,5}\\s*(?:${re})\\s*={3,5}\\s*\\n([\\s\\S]*?)(?=\\n={3,5}[^=]|$)`)); return x ? x[1].split('\n').map(l => l.trim()).filter(Boolean) : []; };
    let from = part('Etymology(?: 1)?').filter(l => l.length > 18 && /\bfrom\b|borrowed|coined|compound|named after|formed|equivalent to/i.test(l))[0] || '';
    from = cut(from.replace(/\s*\((?=[^)]*[^\x00-\u024f\u1e00-\u1eff“”’‘–])[^()]*\)/g, '').replace(/[\u0370-\u03ff\u1f00-\u1fff\u0400-\u04ff\u0590-\u06ff]+\s*/g, '').replace(/\s{2,}/g, ' ').replace(/\s([,.;)])/g, '$1').replace(/PIE root/g, 'the very old root').replace(/Proto-Indo-European/g, 'a very old language'), 300);
    const noun = part('Noun').concat(part('Proper noun'), part('Verb'), part('Adjective')), mean = noun.slice(1).find(l => l.length > 12 && !/^\(?(?:obsolete|archaic|rare|dated|slang|historical)\b/i.test(l) && !/^(?:synonym|antonym|hypernym|see also)/i.test(l)) || '';
    if (!from && !mean) return null;
    const s = 'word', def = mean.replace(/^\((?:[^()]*)\)\s*/, '').replace(/\.$/, '');
    return { place: 'word', srcs: [src('word', w, `https://en.wiktionary.org/wiki/${encodeURIComponent(w.replace(/ /g, '_'))}#English`)], origin: from ? { word: w, t: from, s } : null, meaning: def ? { t: cap(cut(def, 220)), s } : null, note: from ? 'where the word comes from' : 'what it means' };
  }

  // --- Wikidata: exact dates and numbers
  // ✏️ EDIT: which facts to ask for, for each kind of topic (Wikidata's own code for it: what we call it)
  const ASK = {
    person: { P569: 'Born', P19: 'Place of birth', P570: 'Died', P20: 'Place of death', P106: 'Work', P27: 'Country', P69: 'Studied at', P166: 'Prizes', P800: 'Famous for' },
    place: { P17: 'Country', P36: 'Capital', P1082: 'Population', P2046: 'Area', P2044: 'Height above the sea', P2043: 'Length', P2048: 'Height', P4511: 'Depth', P403: 'Flows into', P571: 'Founded', P610: 'Highest point' },
    country: { P36: 'Capital', P1082: 'Population', P2046: 'Area', P37: 'Languages', P38: 'Money', P571: 'Founded', P610: 'Highest point' },
    space: { P397: 'Goes around', P2120: 'Radius', P2146: 'One trip around takes', P61: 'Discovered by', P575: 'Discovered', P138: 'Named after' },
    event: { P580: 'Began', P585: 'Date', P582: 'Ended', P276: 'Where', P1120: 'People killed', P710: 'Who took part' },
    book: { P50: 'Written by', P577: 'First published', P407: 'Language', P136: 'Kind of story', P840: 'Set in' }, poem: { P50: 'Written by', P577: 'First published' },
    art: { P170: 'Made by', P571: 'Made in', P186: 'Made with', P276: 'You can see it at', P2048: 'Height', P2049: 'Width' },
    species: { P225: 'Scientific name', P141: 'Status in the wild', P2250: 'Lives for about', P2067: 'Weight' },
    element: { P246: 'Symbol', P1086: 'Atomic number', P61: 'Discovered by', P575: 'Discovered' },
    idea: { P61: 'Discovered or invented by', P575: 'Discovered or invented', P138: 'Named after' }, code: { P170: 'Made by', P178: 'Made by', P571: 'Began', P577: 'First version', P61: 'Invented by', P575: 'Invented' },
  };
  const UNIT = { kilometre: 'km', metre: 'm', centimetre: 'cm', millimetre: 'mm', 'square kilometre': 'km²', kilogram: 'kg', gram: 'g', tonne: 'tonnes', 'degree celsius': '°C', kelvin: 'K', year: 'years', day: 'days', annum: 'years', mile: 'miles', foot: 'feet', hour: 'hours', 'kilometre per second': 'km/s', 'light-year': 'light-years' };
  const num = n => (n >= 1e9 ? +(n / 1e9).toFixed(2) + ' billion' : n >= 1e7 ? +(n / 1e6).toFixed(1) + ' million' : n >= 10000 ? Math.round(n).toLocaleString('en-US') : n >= 100 ? (+n.toFixed(1)).toLocaleString('en-US') : String(+n.toPrecision(4)));
  const day = (iso, prec) => { const m = String(iso).match(/^(\d{4})-(\d\d)-(\d\d)/); if (!m) return null; const y = +m[1], M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m[2] - 1]; return !y ? null : prec >= 11 ? `${+m[3]} ${M} ${y}` : prec === 10 ? `${M} ${y}` : prec === 9 ? String(y) : null; };   // (years BC count differently there, so better none than a wrong one)
  async function askData(ctx) {
    const props = ASK[ctx.kind] || ASK.idea; if (!/^Q\d+$/.test(ctx.qid)) return null;
    const q = `SELECT ?p ?v ?vLabel ?uLabel ?t ?prec WHERE { VALUES ?p { ${Object.keys(props).map(p => 'wd:' + p).join(' ')} } ?p wikibase:claim ?c ; wikibase:statementProperty ?s ; wikibase:statementValue ?n . wd:${ctx.qid} ?c ?st . ?st a wikibase:BestRank ; ?s ?v . OPTIONAL { ?st ?n ?x . OPTIONAL { ?x wikibase:quantityUnit ?u } OPTIONAL { ?x wikibase:timePrecision ?prec } } OPTIONAL { ?st pq:P585 ?t } SERVICE wikibase:label { bd:serviceParam wikibase:language "en" } } LIMIT 150`;
    return readData(ctx, await ctx.net.get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { ms: 7000 }), props);
  }
  function readData(ctx, j, props = ASK[ctx.kind] || ASK.idea) {
    const rows = ((j.results || {}).bindings || []), by = {}, name = bare(ctx.topic), s = 'data', x = (r, k) => (r[k] ? r[k].value : '');
    for (const r of rows) {
      const p = x(r, 'p').split('/').pop(), v = x(r, 'v'), type = (r.v || {}).datatype || '', label = x(r, 'vLabel'); if (!props[p]) continue;
      let t = null, n = null;
      if (/dateTime/.test(type)) t = day(v, +x(r, 'prec') || 9);
      else if (/decimal|integer|double/.test(type)) { n = +v; const u = x(r, 'uLabel').toLowerCase(); if (!isFinite(n) || u && u !== '1' && !UNIT[u]) continue; t = num(n) + (UNIT[u] ? ' ' + UNIT[u] : ''); }
      else if (r.v && r.v.type === 'uri') t = /^Q\d+$/.test(label) ? null : label; else t = label || v;
      if (t && t.length < 90) (by[p] = by[p] || []).push({ t, n, when: x(r, 't') });
    }
    const table = [], facts = [], one = p => by[p] && by[p][0].t, year = p => { const m = String(one(p) || '').match(/\b\d{4}$/); return m && m[0]; };
    for (const p in props) {
      if (!by[p]) continue; let v = by[p];
      if (p === 'P1082') v = [v.slice().sort((a, b) => (b.when > a.when ? 1 : -1))[0]];
      const t = /^P(569|570|1082|2046|2044|2043|2048|2049|4511|571|580|582|585|577|575|2120|2146|225|246|1086|141|2250|2067)$/.test(p) ? v[0].t + (p === 'P1082' && v[0].when ? ` (${v[0].when.slice(0, 4)})` : '') : list3([...new Set(v.map(y => y.t))]);
      table.push([props[p], ctx.kind === 'person' && p === 'P106' ? cap(t) : t, s]);
    }
    const add = (p, text, a, type, wrong) => { if (a && !facts.some(f => f.text === text)) { const f = fact('w:' + p, text, a, type, s); if (f) facts.push(wrong ? { ...f, wrong } : f); } };
    if (ctx.kind === 'person') { if (year('P569')) add('P569', `${name} was born in ${year('P569')}.`, year('P569'), 'year'); if (year('P570')) add('P570', `${name} died in ${year('P570')}.`, year('P570'), 'year'); if (one('P19')) add('P19', `${name} was born in ${one('P19')}.`, one('P19'), 'name', CITIES.filter(c => c !== one('P19'))); }
    if (ctx.kind === 'book' || ctx.kind === 'poem') { if (one('P50')) add('P50', `${name} was written by ${one('P50')}.`, one('P50'), 'name'); if (year('P577')) add('P577', `${name} was first published in ${year('P577')}.`, year('P577'), 'year'); }
    if (/place|country/.test(ctx.kind) && one('P36')) add('P36', `The capital of ${name} is ${one('P36')}.`, one('P36'), 'name');
    if (ctx.kind === 'art' && one('P170')) add('P170', `${name} was made by ${one('P170')}.`, one('P170'), 'name');
    if (ctx.kind === 'event' && year('P580')) add('P580', `${name.replace(/^/, /^(?:the|world)\b/i.test(name) ? '' : 'The ')} began in ${year('P580')}.`, year('P580'), 'year');
    if (ctx.kind === 'space' && year('P575') && one('P61')) add('P61', `${name} was discovered by ${one('P61')} in ${year('P575')}.`, one('P61'), 'name');
    return table.length ? { place: 'data', srcs: [src('data', name, `https://www.wikidata.org/wiki/${ctx.qid || ''}`)], table, facts, note: `${table.length} exact facts` } : null;
  }

  // --- the World Factbook: the CIA stopped it in 2026, this is the last version, kept by other people. region:code name=other names
  const FB = { repo: 'factbook/factbook.json', sha: '144d6977b2b01ac1cbd220de754c0a005616760b' };
  const LANDS = 'africa:ag Algeria,ao Angola,bc Botswana,bn Benin,by Burundi,cd Chad,cf Republic of the Congo,cg Democratic Republic of the Congo=DR Congo=Congo,cm Cameroon,cn Comoros,ct Central African Republic,cv Cape Verde=Cabo Verde,dj Djibouti,eg Egypt,ek Equatorial Guinea,er Eritrea,et Ethiopia,ga The Gambia,gb Gabon,gh Ghana,gv Guinea,iv Ivory Coast=Cote d\'Ivoire,ke Kenya,li Liberia,lt Lesotho,ly Libya,ma Madagascar,mi Malawi,ml Mali,mo Morocco,mp Mauritius,mr Mauritania,mz Mozambique,ng Niger,ni Nigeria,od South Sudan,pu Guinea-Bissau,rw Rwanda,se Seychelles,sf South Africa,sg Senegal,sl Sierra Leone,so Somalia,su Sudan,to Togo,tp Sao Tome and Principe,ts Tunisia,tz Tanzania,ug Uganda,uv Burkina Faso,wa Namibia,wi Western Sahara,wz Eswatini=Swaziland,za Zambia,zi Zimbabwe;australia-oceania:as Australia,bp Solomon Islands,cw Cook Islands,fj Fiji,fm Federated States of Micronesia=Micronesia,fp French Polynesia,gq Guam,kr Kiribati,nc New Caledonia,nh Vanuatu,nr Nauru,nz New Zealand,ps Palau,rm Marshall Islands,tn Tonga,tv Tuvalu,ws Samoa;central-america-n-caribbean:aa Aruba,ac Antigua and Barbuda,bb Barbados,bf The Bahamas,bh Belize,cj Cayman Islands,cs Costa Rica,cu Cuba,do Dominica,dr Dominican Republic,es El Salvador,gj Grenada,gt Guatemala,ha Haiti,ho Honduras,jm Jamaica,nu Nicaragua,pm Panama,rq Puerto Rico,sc Saint Kitts and Nevis,st Saint Lucia,td Trinidad and Tobago,uc Curacao,vc Saint Vincent and the Grenadines;central-asia:aj Azerbaijan,am Armenia,gg Georgia (country)=Georgia,kg Kyrgyzstan,kz Kazakhstan,rs Russia,ti Tajikistan,tx Turkmenistan,uz Uzbekistan;east-n-southeast-asia:bm Myanmar=Burma,bx Brunei,cb Cambodia,ch China,hk Hong Kong,id Indonesia,ja Japan,kn North Korea,ks South Korea,la Laos,mc Macau,mg Mongolia,my Malaysia,pp Papua New Guinea,rp Philippines,sn Singapore,th Thailand,tt East Timor=Timor-Leste,tw Taiwan,vm Vietnam;europe:al Albania,an Andorra,au Austria,be Belgium,bk Bosnia and Herzegovina,bo Belarus,bu Bulgaria,cy Cyprus,da Denmark,ei Republic of Ireland=Ireland,en Estonia,ez Czech Republic=Czechia,fi Finland,fo Faroe Islands,fr France,gm Germany,gr Greece,hr Croatia,hu Hungary,ic Iceland,it Italy,kv Kosovo,lg Latvia,lh Lithuania,lo Slovakia,ls Liechtenstein,lu Luxembourg,md Moldova,mj Montenegro,mk North Macedonia,mn Monaco,mt Malta,nl Netherlands,no Norway,pl Poland,po Portugal,ri Serbia,ro Romania,si Slovenia,sm San Marino,sp Spain,sw Sweden,sz Switzerland,uk United Kingdom,up Ukraine,vt Vatican City;middle-east:ae United Arab Emirates,ba Bahrain,ir Iran,is Israel,iz Iraq,jo Jordan,ku Kuwait,le Lebanon,mu Oman,qa Qatar,sa Saudi Arabia,sy Syria,tu Turkey=Turkiye,ym Yemen;north-america:bd Bermuda,ca Canada,gl Greenland,mx Mexico,us United States=United States of America=USA;south-america:ar Argentina,bl Bolivia,br Brazil,ci Chile,co Colombia,ec Ecuador,gy Guyana,ns Suriname,pa Paraguay,pe Peru,uy Uruguay,ve Venezuela;south-asia:af Afghanistan,bg Bangladesh,bt Bhutan,ce Sri Lanka,in India,mv Maldives,np Nepal,pk Pakistan';
  let lands = null;
  function landOf(title) {
    if (!lands) { lands = new Map(); for (const r of LANDS.split(';')) { const [dir, all] = r.split(':'); for (const c of all.split(',')) for (const n of c.slice(3).split('=')) lands.set(K.flat(n).replace(/^the /, ''), `${dir}/${c.slice(0, 2)}`); } }
    return lands.get(K.flat(title || '').replace(/^the /, '')) || '';
  }
  async function askLand(ctx) { const at = landOf(ctx.topic); return at ? readLand(ctx, await ctx.net.get(`https://raw.githubusercontent.com/${FB.repo}/${FB.sha}/${at}.json`, { ms: 7000 }), at) : null; }
  function readLand(ctx, d, at) {
    const name = bare(ctx.topic), s = 'land', say = v => String(v || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const g = (...path) => { let v = d; for (const k of path) { if (!v) return ''; const key = Object.keys(v).find(x => x.trim() === k) || (k.endsWith('*') && Object.keys(v).filter(x => x.startsWith(k.slice(0, -1))).sort().pop()); v = v[key]; } return say(v && (typeof v === 'string' ? v : v.text)); };
    const est = t => t.replace(/ \((\d{4}) est\.\)/, ' ($1)').replace(/ est\.\)/, ')'), top = (t, n) => t.replace(/\s*\([^)]*\)/g, '').split(/[,;]\s*/).slice(0, n).join(', ');
    const pop = g('People and Society', 'Population', 'total'), m = pop.match(/^([\d,]+)/), high = g('Geography', 'Elevation', 'highest point'), capital = g('Government', 'Capital', 'name').replace(/\s*[(;].*$/, ''), money = g('Economy', 'Exchange rates', 'Currency').replace(/ per US dollar.*$/, '').replace(/\s*\([A-Z]{3}\).*$/, '');
    const rows = [['Capital', capital], ['Where it is', cut(g('Geography', 'Location').split(';')[0], 120)], ['Population', m ? num(+m[1].replace(/,/g, '')) + (pop.match(/\b20\d\d\b/) ? ` (${pop.match(/\b20\d\d\b/)[0]})` : '') : ''], ['Area', g('Geography', 'Area', 'total').split(/[;(]/)[0].replace('sq km', 'km²').trim()], ['Languages', cut(top(g('People and Society', 'Languages', 'Languages'), 4), 110)], ['Money', money], ['Government', cap(g('Government', 'Government type').split(';')[0])], ['Independent since', cut(g('Government', 'Independence').split(';')[0], 90)], ['Highest point', high.split(';')[0]], ['Climate', cut(g('Geography', 'Climate').split(';')[0], 120)], ['Life expectancy', est(g('People and Society', 'Life expectancy at birth', 'total population'))], ['Sells to the world', cut(top(g('Economy', 'Exports - commodities'), 5), 110)]].filter(r => r[1] && r[1].length > 1 && !/^(?:none|NA)\b/i.test(r[1]));
    if (rows.length < 3) return null;
    // the Factbook writes family names in capitals (Jomo KENYATTA): make them normal, but leave real short names like USSR alone
    const story = g('Introduction', 'Background'), plainName = t => t.replace(/\b([A-Z][a-zà-ÿ.]+|[A-Z]\.|al|bin|bint|de|el|la|von|van) ([A-Z][A-Z’'-]{2,})(?![\w)])/g, (m, a, b) => (/^(?:USSR|USA|NATO|UNSC|ASEAN|ECOWAS|OPEC|OECD|HIV|AIDS|GDP|IMF|WTO|COVID|ISIS|ISIL|FARC|CARICOM|BRICS|III|VII|VIII|XII|XIV|XVI)/.test(b) || story.includes(`(${b})`) ? m : `${a} ${b.toLowerCase().replace(/(^|[’'-])([a-z])/g, (n, x, y) => x + y.toUpperCase())}`));
    const back = B.sentences(plainName(story)), text = `== A short history ==\n${back.join(' ')}`, D = digest(text, name, s, { facts: 6 }), N = B.notes(D.art, D.R, [], D.F), the = /^(?:United|Netherlands|Philippines|Czech|Dominican|Central African|Democratic|Republic)/.test(name) ? 'the ' + name : name;
    const facts = [capital && { ...fact('n:cap', `The capital of ${the} is ${capital}.`, capital, 'name', s), wrong: CITIES.filter(c => c !== capital) }, high && { ...fact('n:high', `The highest point in ${the} is ${high.replace(/\s[\d,]+ m\b.*$/, '')}.`, high.replace(/\s[\d,]+ m\b.*$/, ''), 'name', s), wrong: PEAKS.filter(c => !high.startsWith(c)) }].filter(x => x && x.id).concat(D.F);
    const secs = [['A short history', back], ['Land', [g('Geography', 'Terrain'), g('Geography', 'Climate')]], ['Nature', [g('Geography', 'Natural resources') && 'Natural resources: ' + g('Geography', 'Natural resources'), g('Geography', 'Natural hazards') && 'Dangers: ' + g('Geography', 'Natural hazards')]], ['Work and trade', [g('Economy', 'Economic overview'), g('Economy', 'Industries') && 'Industries: ' + g('Economy', 'Industries'), g('Economy', 'Agricultural products') && 'Farming: ' + g('Economy', 'Agricultural products')]]].map(([title, t]) => ({ title, level: 1, text: t.filter(Boolean).map(x => cap(x.replace(/<[^>]*>/g, ''))).join(title === 'A short history' ? ' ' : '\n') })).filter(x => x.text);
    return { place: 'land', srcs: [src('land', name, `https://github.com/${FB.repo}/blob/${FB.sha}/${at}.json`, { by: 'CIA, last version (2026)' })], table: rows.map(r => [r[0], r[1], s]), facts, timeline: N.timeline.map(t => ({ ...t, s })), reads: [{ title: `${name} in the World Factbook`, s, secs }], note: `${rows.length} facts about the country` };
  }

  // --- Wikiquote: a few short ones that say where they come from
  async function askQuotes(ctx) { const j = await ctx.net.get(api('en.wikiquote.org', { action: 'parse', page: bare(ctx.topic), prop: 'text', section: 1, redirects: 1, disableeditsection: 1 }), { ms: 6500 }); return readQuotes(ctx, (j.parse && (typeof j.parse.text === 'string' ? j.parse.text : (j.parse.text || {})['*'])) || ''); }
  function readQuotes(ctx, html) {
    const d = K.tree(html), out = [], t = n => (typeof n === 'string' ? n : /^(?:style|script|sup|table)$/.test(n.t) ? '' : n.t === 'br' ? ' ' : n.k.map(t).join('')), tidy = x => x.replace(/\s+/g, ' ').trim();
    const lis = []; (function go(n, bad) { for (const x of n.k) if (x.t) { if (/^h[2-5]$/.test(x.t)) bad = /disputed|misattributed|attributed|about/i.test(t(x)); if (x.t === 'li') { if (!bad) lis.push(x); } else go(x, bad); } })(d, false);
    for (const li of lis) {
      const sub = li.k.find(x => x.t === 'ul' || x.t === 'dl'), q = tidy(li.k.filter(x => x !== sub).map(t).join('')), from = sub ? tidy(t(sub.k.find(x => x.t) || sub)) : '';
      if (q.length < 30 || q.length > 230 || !from || from.length > 260 || /misattributed|disputed|attributed to|unsourced|variant/i.test(from) || /^[[(]|[=]/.test(q) || !/[.!?…”"]$/.test(q)) continue;
      out.push({ t: q.replace(/^["“]|["”]$/g, ''), from: cut(from, 110), v: (K.one(li, 'b') ? 2 : 0) + (q.length < 140 ? 1 : 0) + (/\b(?:1[5-9]|20)\d\d\b/.test(from) ? .5 : 0) });
    }
    out.sort((a, b) => b.v - a.v); if (!out.length) return null;
    const name = bare(ctx.topic);
    return { place: 'quote', srcs: [src('quote', name, `https://en.wikiquote.org/wiki/${encodeURIComponent(name.replace(/ /g, '_'))}`)], quotes: out.slice(0, 3).map(({ t: q, from }) => ({ t: q, from, s: 'quote' })), note: `${Math.min(3, out.length)} quotes` };
  }

  // --- PubChem: the table of elements, or a substance's formula
  async function askChem(ctx) {
    const base = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/', name = bare(ctx.topic).toLowerCase();
    if (ctx.kind === 'element') return readElement(ctx, await ctx.net.get(base + 'periodictable/JSON', { ms: 7000 }));
    return readStuff(ctx, await ctx.net.get(`${base}compound/name/${encodeURIComponent(name)}/property/Title,MolecularFormula,MolecularWeight,IUPACName/JSON`, { ms: 6000 }));
  }
  function readElement(ctx, j) {
    const T = j.Table, col = T.Columns.Column, all = T.Row.map(r => Object.fromEntries(col.map((c, i) => [c, r.Cell[i]]))), name = bare(ctx.topic), low = name.toLowerCase(), e = all.find(x => String(x.Name).toLowerCase() === low); if (!e) return null;
    const s = 'chem', C = k => (k && isFinite(+k) ? `${Math.round(+k - 273.15).toLocaleString('en-US')} °C` : ''), near = all.filter(x => x !== e && Math.abs(x.AtomicNumber - e.AtomicNumber) < 14), pick = (k, n = 3) => near.map(x => String(x[k])).filter((v, i, a) => v && v !== String(e[k]) && a.indexOf(v) === i).sort((a, b) => ((a.charCodeAt(0) * 7 + a.length) % 5) - ((b.charCodeAt(0) * 7 + b.length) % 5)).slice(0, n), group = String(e.GroupBlock || '').toLowerCase();
    const table = [['Symbol', e.Symbol], ['Atomic number', e.AtomicNumber], ['Atomic mass', e.AtomicMass && String(+(+e.AtomicMass).toFixed(3))], ['Kind', cap(group)], ['At room temperature', cap(String(e.StandardState || '').replace(/^Expected to be a /i, 'probably a '))], ['Melts at', C(e.MeltingPoint)], ['Boils at', C(e.BoilingPoint)], ['Electrons', e.ElectronConfiguration], ['Discovered', /^\d{4}$/.test(e.YearDiscovered) ? e.YearDiscovered : e.YearDiscovered ? 'Known since ancient times' : '']].filter(r => r[1]).map(r => [...r, s]);
    const facts = [fact('c:sym', `The symbol for ${low} is ${e.Symbol}.`, e.Symbol, 'symbol', s, { wrong: pick('Symbol') }), fact('c:num', `${cap(low)} has ${e.AtomicNumber} protons, so its atomic number is ${e.AtomicNumber}.`, e.AtomicNumber, 'symbol', s, { wrong: pick('AtomicNumber'), twice: true })].filter(Boolean);
    const n = facts.find(f => f.id === 'c:num'); if (n) { n.text = `The atomic number of ${low} is ${e.AtomicNumber}.`; n.before = `The atomic number of ${low} is `; n.after = '.'; }
    return { place: 'chem', srcs: [src('chem', cap(low), `https://pubchem.ncbi.nlm.nih.gov/element/${encodeURIComponent(cap(low))}`)], table, facts, note: 'the table of elements' };
  }
  function readStuff(ctx, j) {
    const p = (((j.PropertyTable || {}).Properties) || [])[0]; if (!p || !p.MolecularFormula) return null;
    const s = 'chem', name = bare(ctx.topic), f = p.MolecularFormula.replace(/\d+/g, d => [...d].map(x => '₀₁₂₃₄₅₆₇₈₉'[x]).join(''));
    return { place: 'chem', srcs: [src('chem', p.Title || name, `https://pubchem.ncbi.nlm.nih.gov/compound/${p.CID}`)], table: [['Formula', f, s], ['Mass of one molecule', p.MolecularWeight && `${+(+p.MolecularWeight).toFixed(2)} u`, s], ['Full chemical name', p.IUPACName && p.IUPACName.length < 70 && p.IUPACName.toLowerCase() !== name.toLowerCase() ? p.IUPACName : '', s]].filter(r => r[1]), facts: [fact('c:form', `The chemical formula of ${name.toLowerCase()} is ${f}.`, f, 'symbol', s, { wrong: ['H₂O', 'CO₂', 'NaCl', 'CH₄', 'NH₃', 'C₆H₁₂O₆', 'H₂SO₄', 'O₃'].filter(x => x !== f).slice(0, 3) })].filter(Boolean),
      pics: [{ url: `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${+p.CID}/PNG?image_size=300x300`, title: `${cap(name)}: its atoms and how they hold together`, link: `https://pubchem.ncbi.nlm.nih.gov/compound/${+p.CID}`, s }], note: f };
  }

  // --- GBIF: where a living thing belongs
  const FOLK = { Animalia: 'animals', Plantae: 'plants', Fungi: 'mushrooms and moulds', Bacteria: 'bacteria', Chordata: 'animals with a backbone', Arthropoda: 'insects, spiders and crabs', Mollusca: 'snails, squids and shells', Mammalia: 'mammals', Aves: 'birds', Reptilia: 'reptiles', Squamata: 'lizards and snakes', Testudines: 'turtles', Crocodylia: 'crocodiles', Amphibia: 'frogs and salamanders', Actinopterygii: 'fish with bony fins', Elasmobranchii: 'sharks and rays', Insecta: 'insects', Arachnida: 'spiders and scorpions', Malacostraca: 'crabs and shrimps', Cephalopoda: 'octopuses and squids', Gastropoda: 'snails', Magnoliopsida: 'flowering plants', Liliopsida: 'grasses, lilies and palms', Pinopsida: 'pines and other conifers', Carnivora: 'meat eaters', Primates: 'monkeys, apes and people', Rodentia: 'rodents', Cetacea: 'whales and dolphins', Artiodactyla: 'animals with an even number of toes', Perissodactyla: 'animals with an odd number of toes', Proboscidea: 'elephants', Chiroptera: 'bats', Felidae: 'cats', Canidae: 'dogs, wolves and foxes', Ursidae: 'bears', Hominidae: 'great apes and people', Lepidoptera: 'butterflies and moths', Coleoptera: 'beetles', Hymenoptera: 'bees, wasps and ants', Diptera: 'flies', Tracheophyta: 'plants with tubes for water' };
  async function askLife(ctx) {
    const lead = ctx.text.slice(0, 700), m = lead.match(/\(\s*(?:also [^;()]*; )?(?:[Ss]cientific name:? ?|species |genus |family |order |class )?([A-Z][a-z]{2,}(?: (?:×\s?)?[a-z]{3,}){0,2})\s*(?=[),;])/) || lead.match(/\b(?:genus|species|family|order|class) ([A-Z][a-z]{3,}(?: [a-z]{4,})?)\b/), name = m ? m[1] : bare(ctx.topic);
    return readLife(ctx, await ctx.net.get('https://api.gbif.org/v1/species/match?name=' + encodeURIComponent(name), { ms: 6000 }));
  }
  function readLife(ctx, j) {
    if (!j || !j.usageKey || j.matchType === 'NONE' || j.confidence < 88) return null;
    const s = 'life', name = bare(ctx.topic).toLowerCase(), rows = [['Kingdom', 'kingdom'], ['Phylum', 'phylum'], ['Class', 'class'], ['Order', 'order'], ['Family', 'family'], ['Genus', 'genus'], ['Species', 'species']].filter(([, k]) => j[k]).map(([l, k]) => [l, j[k] + (FOLK[j[k]] ? ` (${FOLK[j[k]]})` : ''), s]); if (rows.length < 3) return null;
    const cls = j.class && FOLK[j.class] ? `${j.class} (${FOLK[j.class]})` : '', fam = j.family && FOLK[j.family] ? `${j.family} (${FOLK[j.family]})` : '', others = (now, all) => all.filter(x => x !== now).slice(0, 3).map(x => `${x} (${FOLK[x]})`), the = /s$/.test(name) ? `The ${name} belong` : `The ${name} belongs`;
    return { place: 'life', srcs: [src('life', j.canonicalName || j.scientificName, `https://www.gbif.org/species/${+j.usageKey}`)], table: rows.concat(j.canonicalName && j.rank === 'SPECIES' ? [['Scientific name', j.canonicalName, s]] : []).filter((r, i, a) => !(r[0] === 'Species' && a.some(x => x[0] === 'Scientific name'))),
      facts: [cls && fact('g:class', `${the} to the class ${cls}.`, cls, 'symbol', s, { wrong: others(j.class, ['Mammalia', 'Aves', 'Amphibia', 'Insecta', 'Actinopterygii', 'Arachnida']) }), fam && fact('g:fam', `${the} to the family ${fam}.`, fam, 'symbol', s, { wrong: others(j.family, ['Canidae', 'Felidae', 'Ursidae', 'Hominidae']) })].filter(Boolean), note: 'its family tree' };
  }

  // --- pictures from space
  async function askNasa(ctx) { return readNasa(ctx, await ctx.net.get('https://images-api.nasa.gov/search?media_type=image&page_size=40&q=' + encodeURIComponent(bare(ctx.topic) + (/planet/i.test(ctx.desc) && !/planet/i.test(ctx.topic) ? ' planet' : ''))), { ms: 6000 }); }
  function readNasa(ctx, j) {
    const T = K.toks(bare(ctx.topic)), got = (((j || {}).collection || {}).items || []).map(i => ({ d: (i.data || [])[0] || {}, l: (i.links || []).find(l => l.render === 'image' && /^https?:\/\/images-assets\.nasa\.gov\//.test(l.href)) })).filter(x => x.l && x.d.title && x.d.nasa_id && K.within(T, K.toks(x.d.title)) >= 0);
    const seen = new Set(), pics = []; for (const x of got) { const k = K.toks(x.d.title).slice(0, 4).join(' '); if (seen.has(k) || pics.length >= 4) continue; seen.add(k); pics.push({ url: x.l.href.replace(/^http:/, 'https:'), title: cut(x.d.title.replace(/\s+/g, ' '), 90), link: 'https://images.nasa.gov/details/' + encodeURIComponent(x.d.nasa_id), s: 'nasa' }); }
    return pics.length ? { place: 'nasa', srcs: [src('nasa', `Pictures of ${bare(ctx.topic)}`, 'https://images.nasa.gov/search?media=image&q=' + encodeURIComponent(bare(ctx.topic)))], pics, note: `${pics.length} pictures` } : null;
  }

  // --- books, poems, paintings
  async function askOpenLibrary(ctx) { return readOpenLibrary(ctx, await ctx.net.get('https://openlibrary.org/search.json?limit=5&fields=key,title,author_name,first_publish_year,edition_count,person,place&q=' + encodeURIComponent('title:"' + bare(ctx.topic).replace(/"/g, '') + '"'), { ms: 7000 })); }
  function readOpenLibrary(ctx, j) {
    const T = K.toks(bare(ctx.topic)).join(' '), b = ((j || {}).docs || []).filter(d => d.author_name && K.toks(d.title).join(' ') === T).sort((x, y) => (y.edition_count || 0) - (x.edition_count || 0))[0]; if (!b) return null;
    const s = 'olib', name = bare(ctx.topic), who = b.author_name[0], old = b.first_publish_year, plain = a => (a || []).filter(x => /^[\w .,'’()-]{3,40}$/.test(x) && !/fictitious/i.test(x)).slice(0, 5);
    return { place: 'olib', srcs: [src('olib', b.title, 'https://openlibrary.org' + String(b.key).replace(/[^\w/]/g, ''))], table: [['Written by', who, s], ['First published', old > 1400 ? String(old) : '', s], ['Who is in it', plain(b.person).join(', '), s], ['Where it happens', plain(b.place).slice(0, 3).join(', '), s], ['Printed editions', b.edition_count > 5 ? `${b.edition_count.toLocaleString('en-US')} or more` : '', s]].filter(r => r[1]), facts: [fact('l:by', `${name} was written by ${who}.`, who, 'name', s)].filter(Boolean), note: who };
  }
  async function askPoem(ctx) {
    const base = 'https://poetrydb.org/', enc = encodeURIComponent, name = bare(ctx.topic);
    if (ctx.kind !== 'person') return readPoem(ctx, await ctx.net.get(`${base}title/${enc(name)}`, { ms: 6000 }));
    const l = await ctx.net.get(`${base}author/${enc(name)}/title,linecount`, { ms: 5000 }); if (!Array.isArray(l)) return null;
    const p = l.filter(x => +x.linecount >= 8 && +x.linecount <= 20)[0]; return p ? readPoem(ctx, await ctx.net.get(`${base}title/${enc(p.title)}`, { ms: 5000 })) : null;
  }
  function readPoem(ctx, j) {
    const T = K.flat(bare(ctx.topic)), p = Array.isArray(j) && (j.find(x => K.flat(x.title) === T || K.flat(x.author) === T) || (ctx.kind === 'poem' ? j[0] : null)); if (!p || !Array.isArray(p.lines) || p.lines.length > 220) return null;
    const lines = p.lines.map(x => String(x).replace(/\s+$/, '')), full = lines.filter(x => x.trim()), s = 'poem';
    return { place: 'poem', srcs: [src('poem', p.title, `https://poetrydb.org/title/${encodeURIComponent(p.title)}`, { by: p.author })], poem: { title: p.title, by: p.author, lines, s }, open: full.slice(0, 13).map((l, i) => (full[i + 1] ? { id: `p:${i}`, q: `What comes after this line?\n“${l.trim()}”`, a: full[i + 1].trim(), s } : null)).filter(Boolean).slice(0, 12), note: p.title };
  }
  async function askArt(ctx) { return readArt(ctx, await ctx.net.get('https://api.artic.edu/api/v1/artworks/search?limit=12&fields=id,title,artist_title,date_display,image_id,is_public_domain&query[term][is_public_domain]=true&q=' + encodeURIComponent(bare(ctx.topic)), { ms: 6000 })); }
  function readArt(ctx, j) {
    const T = K.toks(bare(ctx.topic)), last = T[T.length - 1], iiif = /^https:\/\/www\.artic\.edu\//.test(((j || {}).config || {}).iiif_url) ? j.config.iiif_url : 'https://www.artic.edu/iiif/2';
    const pics = ((j || {}).data || []).filter(d => d.image_id && /^[\w-]+$/.test(d.image_id) && d.is_public_domain !== false && (ctx.kind === 'person' ? K.toks(d.artist_title || '').includes(last) : K.within(T, K.toks(d.title || '')) >= 0)).slice(0, 4).map(d => ({ url: `${iiif}/${d.image_id}/full/400,/0/default.jpg`, title: cut([d.title, d.artist_title, d.date_display].filter(Boolean).join(', '), 100), link: `https://www.artic.edu/artworks/${+d.id}`, s: 'art' }));
    return pics.length ? { place: 'art', srcs: [src('art', pics.map(p => p.title.split(',')[0]).join(', '), 'https://www.artic.edu/collection?q=' + encodeURIComponent(bare(ctx.topic)))], pics, note: `${pics.length} pictures` } : null;
  }

  // --- MDN's dictionary for coders
  async function askMdn(ctx) {
    for (const n of new Set([bare(ctx.topic), ctx.query])) { try { return readMdn(ctx, await ctx.net.get(`https://raw.githubusercontent.com/mdn/content/${MDN_SHA}/files/en-us/glossary/${encodeURIComponent(n.toLowerCase().replace(/\s+/g, '_'))}/index.md`, { as: 'text', ms: 5000 }), n); } catch (e) { if (e.status !== 404) throw e; } }
    return null;
  }
  const MDN_SHA = 'b7f0930346223bb7a1b2e425e7dfdc8be3a4af5d';
  function plainMd(md) {   // Markdown → plain text with == headings ==
    return md.replace(/^---[\s\S]*?\n---\n/, '').replace(/```[\s\S]*?```/g, '').replace(/\{\{\s*\w+\(\s*["'`]([^"'`]*)["'`](?:\s*,\s*["'`]([^"'`]*)["'`])?[^}]*\}\}/g, (m, a, b) => b || a).replace(/\{\{[^}]*\}\}/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^(#{1,6})\s+(.+?)\s*#*$/gm, (m, h, t) => { const e = '='.repeat(Math.min(5, Math.max(2, h.length))); return `${e} ${t} ${e}`; })
      .replace(/^\s*>\s?/gm, '').replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (m, a, b) => a || b).replace(/(^|[^\w*])\*([^*\n]+)\*/g, '$1$2').replace(/(^|[^\w_])_([^_\n]+)_(?![\w])/g, '$1$2').replace(/`([^`\n]*)`/g, '$1').replace(/<[^>\n]{1,80}>/g, '');
  }
  function readMdn(ctx, md, name) {
    const title = (md.match(/^title:\s*(.+)$/m) || [, name])[1].replace(/^["']|["']$/g, ''), text = plainMd(md).replace(/\n== See also ==[\s\S]*$/, '').trim(), paras = text.split(/\n{2,}/).filter(p => p.length > 40 && !/^==/.test(p)); if (!paras.length) return null;
    const s = 'mdn', first = B.sentences(paras[0].replace(/\s*\n\s*/g, ' '))[0] || '', D = digest('== ' + title + ' ==\n' + paras.map(p => p.replace(/\s*\n\s*/g, ' ')).join('\n'), title, s, { facts: 5 });
    const def = first.replace(/^.*?\b(?:is|are)\b\s*/, ''), t = def !== first && def.length > 20 ? term(title, def, '', s, { main: true }) : null;
    return { place: 'mdn', srcs: [src('mdn', title, `https://developer.mozilla.org/en-US/docs/Glossary/${encodeURIComponent(title.replace(/ /g, '_'))}`, { by: 'Mozilla' })], terms: t && good(t) ? [t] : [], facts: D.F, keyFacts: paras.slice(0, 2).map(p => ({ t: cut(p.replace(/\s*\n\s*/g, ' '), 260), s })).filter(x => !CHAT.test(x.t)), reads: [{ title: `${title} (MDN)`, s, secs: [{ title, level: 1, text: paras.map(p => p.replace(/\s*\n\s*/g, ' ')).join('\n') }] }], note: title };
  }

  // Who gets asked, for which kind of topic. (Wikipedia and the textbooks always are.)
  const WHO = [
    ['land', c => c.kind === 'country', askLand], ['data', c => !!c.qid && c.kind !== 'math' && !(c.kind === 'country' && c.on('land')), askData], ['chem', c => /element|chemical/.test(c.kind), askChem], ['life', c => c.kind === 'species', askLife],
    ['nasa', c => c.kind === 'space', askNasa], ['olib', c => c.kind === 'book', askOpenLibrary], ['poem', c => c.kind === 'poem' || c.kind === 'person' && /\bpoet\b/i.test(c.desc + ' ' + c.text.slice(0, 300)), askPoem], ['art', c => c.kind === 'art' || c.kind === 'person' && /painter|artist|sculptor/i.test(c.desc + ' ' + c.text.slice(0, 300)), askArt],
    ['mdn', c => c.kind === 'code', askMdn], ['quote', c => c.kind === 'person', askQuotes], ['word', c => !/person|event|book|poem|art|country/.test(c.kind) && !/\s/.test(bare(c.topic)), askWord], ['lib', c => /idea|math|code|body|chemical|event|element|space/.test(c.kind), askLibrary],
  ];

  // ---------- putting the pieces together ----------
  const ORDER = ['own', 'book', 'wiki', 'land', 'chem', 'life', 'data', 'olib', 'mdn', 'lib', 'word', 'poem', 'quote', 'nasa', 'art'];
  const MOST = { terms: 34, facts: 56, cards: 24, keyFacts: 10, timeline: 16, asks: 40, open: 14 };
  const fresh = h => ({ v: 2, query: h.query || '', lang: h.lang || 'en', title: h.title, description: h.description || '', image: h.image || '', url: h.url || '', made: Date.now(), others: h.others || [], kind: h.kind || 'idea', ...(h.text ? { own: true, text: true } : {}), notes: { summary: [], keyFacts: [], outline: [], timeline: [], glossary: [] }, terms: [], facts: [], sections: [], words: 0,
    sources: [], goals: [], points: [], table: [], asks: [], open: [], drill: [], examples: [], forms: [], quotes: [], pics: [], reads: [], origin: null, poem: null, tried: [] });
  // Adds a piece to a set. live: somebody is already looking at it, so nothing that's there changes, new things only go at the end
  function grow(set, p, live) {
    const was = B.cards(set).length, n = set.notes, room = p.place === 'own' ? 20 : 0, tk = t => K.toks(t).join(' '), say = x => bag(typeof x === 'string' ? x : x.t || x.text);
    for (const s of p.srcs) if (!set.sources.some(x => x.id === s.id)) set.sources.push(s);
    if (!n.summary.length && p.summary && p.summary.length) { n.summary = p.summary; set.sumFrom = p.srcs[0].id; }
    if (p.sections && !set.sections.length) { set.sections = p.sections; }
    for (const t of p.terms || []) {
      const k = tk(t.term), h = set.terms.find(x => tk(x.term) === k);
      if (h) { if (!live) { if (t.main && !h.main) { h.main = true; set.terms.splice(set.terms.indexOf(h), 1); set.terms.unshift(h); } if (!h.more && t.def !== h.def && !same(bag(t.def), bag(h.def))) h.more = t.more && t.more.length < 240 ? t.more : t.def; } continue; }
      if (t.dull && set.terms.length > 11 || set.terms.some(x => x.def.toLowerCase() === t.def.toLowerCase())) continue;
      if (t.main && !live) set.terms.unshift(t); else if (set.terms.length < MOST.terms + room) set.terms.push(t);
    }
    // ("The ___ war was a…": the blank sits in the topic's own name, so the title gives it away)
    const self = bare(set.title).toLowerCase(), inside = f => { const at = f.before.length, i = f.text.toLowerCase().indexOf(self, Math.max(0, at - self.length)); return i >= 0 && i <= at && f.answer.length < self.length && at + f.answer.length <= i + self.length; };
    const bags = set.facts.map(say), left = (room ? 30 : live ? 6 : p.place === 'wiki' ? 30 : 24); let put = 0; const added = [];
    for (const f of (p.facts || []).slice().sort((a, b) => b.score - a.score)) { if (put >= left || set.facts.length >= MOST.facts + room) break; const b = say(f); if (inside(f) || set.facts.some(x => x.id === f.id) || bags.some(x => same(x, b))) continue; bags.push(b); set.facts.push(f); added.push(f); put++; }
    // which facts become cards: the best of each place take turns (and a card that's there stays)
    set.cardAt = set.cardAt || 0;
    if (live) for (const f of added) { if (set.facts.filter(x => x.c).length < MOST.cards + room) f.c = ++set.cardAt; }
    for (const k of p.keyFacts || []) { const b = say(k); if (n.keyFacts.length < MOST.keyFacts + room / 5 && !n.keyFacts.some(x => same(say(x), b)) && !n.summary.some(x => same(say(x), b)) && !set.points.some(x => same(say(x), b))) n.keyFacts.push(k); }
    for (const x of p.points || []) { const b = say(x); if (set.points.length < 10 && !set.points.some(y => same(say(y), b))) set.points.push(x); }
    for (const t of p.timeline || []) { if (n.timeline.length < MOST.timeline && !n.timeline.some(x => x.v === t.v && (same(say(x), say(t)) || n.timeline.filter(y => y.v === t.v).length > 1) || same(say(x), say(t)))) n.timeline.push(t); }
    n.timeline.sort((a, b) => a.v - b.v);
    for (const r of p.table || []) if (r[1] && !set.table.some(x => x[0].toLowerCase() === r[0].toLowerCase())) set.table.push(r);
    for (const o of p.outline || []) if (n.outline.length < 11 && !n.outline.some(x => tk(x.title) === tk(o.title))) n.outline.push(o);
    for (const k of ['goals', 'examples', 'forms', 'quotes', 'pics', 'reads', 'asks', 'open', 'drill']) for (const x of p[k] || []) { const id = y => (typeof y === 'string' ? y : y.id || y.url || (y.q || y.text || y.t || '') + (y.title || '')); if (set[k].length < (MOST[k] || 12) && !set[k].some(y => id(y) === id(x))) set[k].push(x); }
    if (!set.origin && p.origin) set.origin = p.origin;
    if (!set.poem && p.poem) set.poem = p.poem;
    if (p.meaning && !set.description && !set.terms.some(t => tk(t.term) === tk(bare(set.title)))) { const t = term(bare(set.title), p.meaning.t, '', p.meaning.s, { main: true }); if (good(t)) set.terms[live ? 'push' : 'unshift'](t); }
    set.words += p.words || (p.reads || []).reduce((a, r) => a + r.secs.reduce((c, x) => c + x.text.split(' ').length, 0), 0);
    n.glossary = set.terms.slice(0, 18 + room / 2);
    return B.cards(set).length - was;
  }
  // a set from before there were more sources than Wikipedia, with the new parts in it
  const modern = old => { const wiki = src('wiki', old.title, old.url, old.lang === 'simple' ? { name: 'Simple English Wikipedia' } : null), tag = x => ({ ...x, s: 'wiki' }), n = old.notes; return { ...fresh(old), ...old, v: 2, sources: old.url ? [wiki] : [], terms: old.terms.map(tag), facts: old.facts.map(tag), notes: { ...n, keyFacts: n.keyFacts.map(t => (typeof t === 'string' ? { t, s: 'wiki' } : t)) } }; };
  function compose(head, pieces) {
    const set = fresh(head);
    const rank = p => (p.place === 'own' && set.lang !== 'own' ? 99 : ORDER.indexOf(p.place)), list = pieces.slice().sort((a, b) => rank(a) - rank(b));   // (your own text leads your own set, but only adds to a topic)
    for (const p of list) grow(set, { ...p, keyFacts: [], terms: p.place === 'wiki' && set.terms.length > 13 ? (p.terms || []).slice(0, 15) : p.terms });
    // key facts: the encyclopedia (simple and broad) and the others take turns
    const turn = list.filter(p => p.keyFacts && p.keyFacts.length).sort((a, b) => (b.place === 'own') - (a.place === 'own') || (b.place === 'wiki') - (a.place === 'wiki'));
    for (let i = 0; i < 10; i++) for (const p of turn) if (p.keyFacts[i]) grow(set, { place: p.place, srcs: [], keyFacts: [p.keyFacts[i]] });
    if (!set.notes.summary.length) {   // no encyclopedia: the textbook's own first words about it
      const me = new RegExp(`^(?:An? |The )?${rx(bare(set.title).replace(/s$/, ''))}(?:e?s)? (?:is|are|refers|means) `, 'i'); let first = null;   // ("A fraction is written a/b, where…")
      for (const r of set.reads) for (const x of r.secs) if (!first) { const t = B.sentences(x.text.replace(/\n/g, ' ')).find(t => me.test(t) && t.length < 320 && !CHAT.test(t) && t.split(' ').length > 5); if (t) first = { t, s: r.s }; }
      const pt = set.points.filter(x => !/^[^.]{3,70}: |\b\d\) /.test(x.t)).slice(0, 3);   // (not the rules and recipes of a math book)
      if (pt.length) { set.notes.summary = pt.map(x => x.t); set.points = set.points.filter(x => !pt.includes(x)); set.sumFrom = pt[0].s; } else if (set.notes.keyFacts.length > 4) { const k = set.notes.keyFacts.splice(0, 3); set.notes.summary = k.map(x => x.t); set.sumFrom = k[0].s; } else if (set.reads.length) { const r = set.reads[0]; set.notes.summary = B.sentences(r.secs[0].text.split('\n')[0]).filter(t => !CHAT.test(t)).slice(0, 3); set.sumFrom = r.s; }
      if (first) { set.notes.summary = [first.t].concat(set.notes.summary.filter(t => !same(bag(t), bag(first.t)))).slice(0, 3); set.sumFrom = first.s; }
    }
    if (set.terms.length && !set.description && set.terms[0].main) set.description = set.terms[0].def;
    const by = new Map(); for (const f of set.facts.slice().sort((a, b) => b.score - a.score)) { const k = f.s && f.s[0] === 'b' ? 'book' : f.s || 'wiki'; (by.get(k) || by.set(k, []).get(k)).push(f); }
    const lines = [...by.values()]; for (let i = 0; set.cardAt < MOST.cards && lines.some(l => l[i]); i++) for (const l of lines) if (l[i] && set.cardAt < MOST.cards) l[i].c = ++set.cardAt;
    return set;
  }

  // ---------- everything at once ----------
  const full = p => p && ((p.terms || []).length + (p.facts || []).length + (p.asks || []).length >= 4);
  async function research(query, o = {}) {
    query = String(query).trim(); const fetchFn = o.fetch || fetch.bind(globalThis), net = network(fetchFn, o.most), off = new Set(o.off || []), on = id => !off.has(id), step = o.onStep || (() => {});
    let lang = o.lang === 'simple' ? 'simple' : 'en';
    const ctx = { query, topic: cap(o.title || query), kind: 'idea', desc: '', text: '', qid: '', simple: lang === 'simple', net, on, books: () => (o.books ? Promise.resolve(o.books) : books(fetchFn)) };
    if (on('book')) ctx.books().catch(() => {});   // (already on its way while Wikipedia searches)
    // 1. Wikipedia says what the topic is really called and what kind of thing it is
    const f = net.like({ ms: 8000, must: true });
    const head = !on('wiki') ? Promise.resolve({ off: true }) : (async () => {
      let found = await B.search(o.title || query, lang, f);
      if (!found.results.length && found.suggestion) found = await B.search(found.suggestion, lang, f);
      if (!found.results.length && lang === 'simple') { lang = 'en'; found = await B.search(query, lang, f); }
      if (!found.results.length) return { none: true };
      const art = await B.article(o.title && found.results.some(r => r.title.toLowerCase() === o.title.toLowerCase()) ? o.title : found.results[0].title, lang, f);
      return art ? { art: { ...art, lang }, found, choose: art.disambiguation } : { none: true };
    })();
    if (on('wiki')) step('wiki', 'ask');
    let h = await Promise.race([head.catch(e => ({ err: e })), nap(o.headWait || 3500).then(() => ({ late: true }))]);
    if (h.err) step('wiki', 'fail');
    if (h.choose && o.extra) h = { none: true };   // (with your own text there's something to study either way)
    if (h.choose) return { choose: true, query, options: h.found.results.filter(r => r.title !== h.art.title).slice(0, 8), lang };
    const learn = x => { ctx.topic = x.art.title; ctx.text = x.art.text; ctx.desc = x.art.description; ctx.qid = x.art.qid || ''; ctx.kind = kindOf(x.art.description, x.art.text, x.art.title); };
    if (h.art) learn(h); else ctx.kind = kindOf('', '', ctx.topic);
    const info = () => ({ query, lang, title: h.art ? h.art.title : ctx.topic, description: h.art ? h.art.description : '', image: h.art ? h.art.image : '', url: h.art ? h.art.url : '', others: h.found ? h.found.results.filter(r => r.title !== h.art.title).slice(0, 6) : [], kind: ctx.kind, ...(o.as || {}) });
    // 2. everybody at the same time
    const pieces = (o.extra || []).slice(), jobs = [], tried = []; let set = null, asked = 0;
    const job = (id, run) => {
      asked++; step(id, 'ask'); const j = (async () => {
        let p = null, state = 'none'; try { p = await run(); state = p ? 'ok' : 'none'; } catch (e) { state = 'fail'; }
        tried.push([id, state]); if (set) set.tried = tried.slice();
        if (p) { if (set) { const more = grow(set, p, true); if (o.onMore) o.onMore(set, more, p); } else pieces.push(p); }
        step(id, state, p ? p.note : ''); return p;
      })(); jobs.push(j); return j;
    };
    const wiki = h.art ? job('wiki', () => askWiki(ctx, h.art)) : h.late ? job('wiki', async () => { const x = await Promise.race([head, nap(7000).then(() => { throw new Error('too slow'); })]); if (!x.art || x.choose || K.toks(bare(x.art.title)).join() !== K.toks(bare(ctx.topic)).join()) return null; h = x; ctx.text = ctx.text || x.art.text; const p = await askWiki(ctx, x.art); if (set) { if (!set.image) set.image = x.art.image; if (!set.description) set.description = x.art.description; if (!set.url) set.url = x.art.url; } return p; }) : null;
    if (h.none) { tried.push(['wiki', 'none']); step('wiki', 'none'); } if (h.err) tried.push(['wiki', 'fail']);
    const book = on('book') ? job('book', () => askBooks(ctx)) : null;
    for (const [id, when, run] of WHO) if (on(id) && when(ctx)) job(id, () => run(ctx));
    // 3. as soon as there's something good, the others get a moment more, then the set opens. Whoever is later still joins in
    const never = new Promise(() => {}), ok = j => (j ? j.then(p => (full(p) ? p : never)) : never), all = Promise.all(jobs);
    await Promise.race([ok(wiki), ok(book), all]);
    await Promise.race([all, nap(o.grace == null ? (h.late ? 600 : 1500) : o.grace)]);
    if (!pieces.some(full)) await all;
    if (!pieces.length) { if (tried.length && tried.every(t => t[1] === 'fail') || h.err && !tried.some(t => t[1] === 'ok')) throw (h.err || new Error('nobody answered')); return { notFound: true, query }; }
    set = compose(info(), pieces); set.tried = tried.slice(); set.asked = net.count.wiki;
    if (!set.terms.length && !set.facts.length && !set.open.length) return { notFound: !h.art, thin: !!h.art, query, title: set.title, terms: [], facts: [] };
    if (jobs.length > tried.filter(t => t[0] !== 'wiki' || !h.none && !h.err).length && o.onSet) { set.busy = true; o.onSet(set); await all; delete set.busy; }
    set.tried = tried.slice(); return set;
  }

  // ---------- your own text: pasted, or from a file ----------
  function fromText(title, text, name, s = 'own') {   // s: its short name in the set (own, own2, …)
    text = plainMd(String(text).replace(/\r\n?/g, '\n').replace(/\u0000/g, '')).slice(0, 200000);
    const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()), T = [], have = new Set(), out = [];
    const take = (n, d, more, main) => { const k = K.toks(n).join(' '); if (!k || have.has(k)) return false; const t = term(n, d, more, s, main ? { main: true } : {}); if (!good(t)) return false; have.add(k); T.push(t); return true; };
    lines.forEach((l, i) => {
      if (!l) { out.push(''); return; }
      l = l.replace(/^(?:[•◦▪●○■·*–-]|\d{1,2}[.)]|[a-z]\))\s+/, '• ');
      const next = lines.slice(i + 1).find(Boolean) || '', b = l.replace(/^• /, '');
      if (/^={2,5} .+ ={2,5}$/.test(l)) { out.push(l); return; }
      const m = b.match(/^([^.:;!?=]{2,60}?)(?:\s*[:=]\s+|\s+[–—-]\s+)(.{8,300})$/);   // "word: what it means"
      if (m && m[1].split(' ').length <= 6 && !/^(?:note|example|e\.g|question|answer|page|chapter|date|name|homework|hint|tip|source|figure|https?)\b/i.test(m[1])) { take(m[1], m[2]); out.push(`${b}${/[.!?]$/.test(b) ? '' : '.'}`); return; }
      if (b.length < 70 && !/[.!?,;]$/.test(b) && !l.startsWith('• ') && next.length > b.length && /^[A-Z0-9“"]/.test(b) && b.split(' ').length < 10) { out.push(`== ${b.replace(/:$/, '')} ==`); return; }
      out.push(l.startsWith('• ') && !/[.!?]$/.test(b) ? b + '.' : b);
    });
    // lines a file broke in the middle of a sentence belong together
    const joined = []; for (const l of out) { const p = joined[joined.length - 1]; if (p && l && !/^==/.test(p) && !/^==/.test(l) && !/[.!?:”"]$/.test(p) && /^[a-z(,]/.test(l)) joined[joined.length - 1] = p + ' ' + l; else if (l) joined.push(l); }
    const body = joined.join('\n'), art = { title, text: body, description: '' }, R0 = B.read(art), sents = R0.all.map(x => x.t);
    mine(sents).forEach(d => take(d.name, d.def, d.whole));
    // words that come up again and again, with the sentence that uses them first
    const R = B.read(art); R.all.forEach(x => { if (x.si === 0 && x.k > 3) x.lead = false; });
    const F = B.blanks(R, T, art, 44).map(f => ({ ...f, id: `${s}:${f.id}`, s })), N = B.notes(art, R, T, F), secs = R.secs.filter(x => x.text), first = R.all.filter(x => x.n > 5 && !/^\W/.test(x.t));
    const best = first.slice().sort((a, b) => b.score - a.score).slice(0, 4).sort((a, b) => a.i - b.i).map(x => x.t);
    return { place: 'own', srcs: [src('own', name || title, '', { key: s })], summary: N.summary.length >= 2 && R.secs[0].text ? N.summary : best, keyFacts: N.keyFacts.map(t => ({ t, s })), outline: N.outline.map(x => ({ ...x, s })), timeline: N.timeline.map(x => ({ ...x, s })), terms: T.slice(0, 34), facts: F, reads: [{ title: name || title, s, secs: secs.map(x => ({ title: x.title === 'Introduction' && x.level === 1 ? title : x.title, level: x.level, text: x.text })) }], words: R.all.reduce((a, x) => a + x.n, 0), note: name || title };
  }

  // ---------- other good sites (only links: nothing is read from them) ----------
  function further(topic, kind) {
    const q = encodeURIComponent(bare(topic)), out = [['Khan Academy', `https://www.khanacademy.org/search?page_search_query=${q}`, 'Videos and exercises'], ['BBC Bitesize', `https://www.bbc.co.uk/bitesize/search?q=${q}`, 'Short school lessons'], ['CrashCourse', `https://www.youtube.com/@crashcourse/search?query=${q}`, 'Quick, funny videos'], ['Britannica', `https://www.britannica.com/search?query=${q}`, 'Another encyclopedia']];
    if (kind === 'math') out.push(['Desmos', 'https://www.desmos.com/calculator', 'Draw graphs']);
    if (/idea|chemical|element|space/.test(kind)) out.push(['PhET', 'https://phet.colorado.edu/en/simulations/browse', 'Try it in a simulation']);
    if (kind === 'code') out.push(['W3Schools', 'https://www.w3schools.com/', 'Try code right away']);
    return out;
  }
  // topics from the books, for the list under the search box when Wikipedia can't be reached
  async function suggest(q, fetchFn) { const T = K.toks(q), l = await books(fetchFn), out = new Map(); for (const s of l) for (const t of [s.title, ...s.terms]) { const k = K.toks(t); if (k.some(w => w.startsWith(T[T.length - 1])) && T.slice(0, -1).every(w => k.includes(w))) out.set(cap(t), k.length); } return [...out].sort((a, b) => a[1] - b[1]).slice(0, 7).map(x => x[0]); }

  return { PLACES, place, research, compose, grow, fromText, modern, further, suggest, network, kindOf, about, landOf, mine, plainMd, readBook, readWord, readData, readLand, readQuotes, readElement, readStuff, readLife, readNasa, readOpenLibrary, readPoem, readArt, readMdn, CHAT };
});
