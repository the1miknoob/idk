'use strict';
// The thinking part of the tier list maker: sorting by questions, cups, averages, links. No page in here, so it can be tested in Node.
const Brain = (() => {
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const newId = () => Math.random().toString(36).slice(2, 9), hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), text = (s, n) => (typeof s === 'string' || typeof s === 'number' ? String(s) : '').replace(/\s+/g, ' ').trim().slice(0, n);

  // ---------- How many things go in each row: few at the top and the bottom, most in the middle ----------
  function sizes(n, rows) {
    const w = Array.from({ length: rows }, (_, i) => rows > 7 ? 1 : 1 + Math.min(i, rows - 1 - i, 2)), all = w.reduce((a, b) => a + b, 0), out = w.map(() => n >= rows ? 1 : 0);
    for (let left = n - out.reduce((a, b) => a + b, 0); left > 0; left--) { let k = 0; for (let i = 1; i < rows; i++) if (w[i] * n / all - out[i] > w[k] * n / all - out[k] + 1e-9) k = i; out[k]++; }
    return out;
  }
  const cut = (order, size) => { let p = 0; return size.map(s => order.slice(p, p += s)); };

  // ---------- "A or B?" ----------
  // Two ways, both never ask what already follows from your answers (pizza beats fries, fries beat tacos: so pizza beats tacos).
  // Every place: "merge insertion", the way to sort with the fewest questions people know. Rows only: sort 11 things, five of them become
  // the borders between the rows, and everything else needs only two or three questions to find its row.
  const most = n => { let s = 0; for (let k = 2; k <= n; k++) s += Math.ceil(Math.log2(.75 * k)); return s; };   // questions for n things at the very most
  function* sortUp(list) {   // the weakest first. Every "yield [a, b]" is a question and gets the winner back
    if (list.length < 2) return list.slice(); const loser = new Map(), win = [];
    for (let i = 0; i + 1 < list.length; i += 2) { const [a, b] = [list[i], list[i + 1]], w = yield [a, b]; win.push(w); loser.set(w, w === a ? b : a); }
    const up = yield* sortUp(win), wait = up.map(w => [loser.get(w), w]); if (list.length % 2) wait.push([list.at(-1), null]);
    const chain = [wait[0][0], ...up]; for (let done = 1, a = 1, b = 3; done < wait.length; [a, b] = [b, b + 2 * a]) { for (let i = Math.min(b, wait.length) - 1; i >= done; i--) { const [x, over] = wait[i]; let lo = 0, hi = over === null ? chain.length : chain.indexOf(over); while (lo < hi) { const m = lo + hi >> 1; if ((yield [x, chain[m]]) === x) lo = m + 1; else hi = m; } chain.splice(lo, 0, x); } done = Math.min(b, wait.length); }
    return chain;
  }
  const sample = rows => rows < 3 ? 7 : Math.max(11, 2 * rows - 1);
  const guess = (n, rows, exact) => { const m = sample(rows); return exact || n <= m ? most(n) : most(m) + Math.round((n - m) * Math.log2(rows) * .97); };   // about how many questions it will be
  function duel(n, rows, exact, answers = [], seed = 1) {
    const size = sizes(n, rows), m = sample(rows), quick = !exact && n > m, per = Math.log2(rows) * .97; let run, now, ans, above, placed, waiting;
    function* plan() {
      const rand = rng(seed), all = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
      if (!quick) { placed = cut((yield* sortUp(all)).reverse(), size); return; }
      const few = (yield* sortUp(all.slice(0, m))).reverse(), want = sizes(1200, rows); let sum = 0, last = -1; const at = want.slice(0, -1).map((w, j) => { sum += w; return last = Math.min(m - rows + 1 + j, Math.max(last + 1, Math.round(sum / 1200 * (m + 1)) - 1)); }), post = at.map(i => few[i]);
      placed = cut(few, at.map((p, j) => p - (j ? at[j - 1] : -1)).concat(m - 1 - at.at(-1))); waiting = all.slice(m);
      while (waiting.length) { const x = waiting[0]; let lo = 0, hi = post.length; while (lo < hi) { const mid = lo + hi >> 1; if ((yield [x, post[mid]]) === x) hi = mid; else lo = mid + 1; } waiting.shift(); (lo < post.length ? placed[lo].splice(-1, 0, x) : placed[lo].push(x)); }
      post.forEach((p, j) => { if (placed[j + 1].length < placed[j].length - 1) { placed[j].pop(); placed[j + 1].unshift(p); } });   // (a border thing may stand on either side: it goes where there's less)
    }
    const step = w => { const [a, b] = now.value, l = w === a ? b : a, hi = [w], lo = [l]; ans.push(w); for (let x = 0; x < n; x++) { if (above[x * n + w]) hi.push(x); if (above[l * n + x]) lo.push(x); } for (const x of hi) for (const y of lo) above[x * n + y] = 1; now = run.next(w); };
    const start = list => { placed = waiting = null; ans = []; above = new Uint8Array(n * n); run = plan(); now = run.next(); for (const w of list) { if (now.done || !now.value.includes(w)) break; step(w); } };
    const place = () => { const up = Array(n).fill(0), down = Array(n).fill(0); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (above[a * n + b]) { down[a]++; up[b]++; } return up.map((u, i) => u + down[i] ? (u + 1) / (u + down[i] + 2) : null); };   // 0: probably the best, 1: the worst, null: no idea yet
    start(answers);
    return { n, exact, seed, get done() { return !!now.done; }, get asked() { return ans.length; }, get answers() { return ans.slice(); }, next: () => now.done ? null : now.value,
      get left() { return now.done ? 0 : Math.max(1, Math.round(waiting ? waiting.length * per : (quick ? most(m) + (n - m) * per : most(n)) - ans.length)); },
      answer(w) { if (!now.done && now.value.includes(w)) step(w); }, undo() { if (!ans.length) return false; start(ans.slice(0, -1)); return true; },
      tie() { if (now.done) return; const [a, b] = now.value, p = place(); step((p[a] ?? .5) <= (p[b] ?? .5) ? a : b); },   // "can't decide": the one that's ahead so far
      rows() { if (placed) return placed.map(r => r.slice()); const p = place(), list = p.map((_, i) => i).filter(i => p[i] !== null).sort((a, b) => p[a] - p[b] || a - b); return cut(list, sizes(list.length, rows)); },   // (also in the middle: the best guess so far)
      rest() { const r = new Set(this.rows().flat()); return Array.from({ length: n }, (_, i) => i).filter(i => !r.has(i)); } };
  }

  // ---------- Knockout: the best ones (as far as we know) meet late ----------
  const cup = {
    make(list) {   // list: the strongest first. Too few for a full round: the strongest skip the first one
      let size = 2; while (size < list.length) size *= 2; let seat = [0]; while (seat.length < size) { const m = seat.length * 2 - 1; seat = seat.flatMap((s, i) => i % 2 ? [m - s, s] : [s, m - s]); }
      const c = { size, games: [], log: [] }; for (let g = size / 2, r = 0; g >= 1; g /= 2, r++) c.games.push(Array.from({ length: g }, (_, i) => r ? [null, null, null] : [seat[2 * i], seat[2 * i + 1]].map(s => list[s] ?? null).concat(null)));
      c.games[0].forEach((g, i) => { if (g[1] === null) cup.put(c, 0, i, g[0]); else if (g[0] === null) cup.put(c, 0, i, g[1]); }); return c;
    },
    put(c, r, i, who) { c.games[r][i][2] = who; if (c.games[r + 1]) c.games[r + 1][i >> 1][i & 1] = who; },
    next(c) { for (let r = 0; r < c.games.length; r++) { const i = c.games[r].findIndex(g => g[2] === null); if (i >= 0) return { round: r, game: i, a: c.games[r][i][0], b: c.games[r][i][1], of: c.games[r].length }; } return null; },
    win(c, who) { const n = cup.next(c); if (!n || who !== n.a && who !== n.b) return; c.log.push([n.round, n.game]); cup.put(c, n.round, n.game, who); },
    undo(c) { const l = c.log.pop(); if (!l) return false; const [r, i] = l; c.games[r][i][2] = null; if (c.games[r + 1]) c.games[r + 1][i >> 1][i & 1] = null; return true; },
    left: c => c.games.flat().filter(g => g[2] === null).length,
    places(c) {   // groups: the winner, the other finalist, out in the semi-final…
      const last = c.games.at(-1)[0]; if (last[2] === null) return []; const out = [[last[2]]]; for (let r = c.games.length - 1; r >= 0; r--) out.push(c.games[r].map(g => g[2] === g[0] ? g[1] : g[0]).filter(x => x !== null)); return out.filter(g => g.length);
    },
  };

  // ---------- Ranking with friends. An answer is a list of rows with numbers of things: [[3, 0], [1], …] ----------
  const spots = (rows, n) => { const at = Array(n).fill(null); rows.forEach((row, r) => row.forEach((i, k) => { if (i >= 0 && i < n && at[i] === null) at[i] = [r, r + (k + .5) / row.length]; })); return at; };
  function average(answers, n, rows) {
    const all = answers.map(a => spots(a, n)), things = [];
    for (let i = 0; i < n; i++) { const got = all.map(a => a[i]).filter(Boolean); if (!got.length) continue; const m = got.reduce((s, g) => s + g[0], 0) / got.length, fine = got.reduce((s, g) => s + g[1], 0) / got.length; things.push({ i, mean: m, fine, votes: got.length, far: got.reduce((s, g) => s + Math.abs(g[0] - m), 0) / got.length, top: Math.min(...got.map(g => g[0])), low: Math.max(...got.map(g => g[0])) }); }
    const out = Array.from({ length: rows }, () => []); things.slice().sort((a, b) => a.fine - b.fine || a.i - b.i).forEach(t => out[Math.min(rows - 1, Math.max(0, Math.ceil(t.mean - .5 - 1e-9)))].push(t.i));
    return { rows: out, things, none: Array.from({ length: n }, (_, i) => i).filter(i => !things.some(t => t.i === i)) };
  }
  function agree(a, b, n) {   // of all pairs of things: how many do both put the same way round? (half a point when one says "same row")
    const p = spots(a, n), q = spots(b, n); let sum = 0, all = 0;
    for (let i = 0; i < n; i++) if (p[i] && q[i]) for (let j = i + 1; j < n; j++) if (p[j] && q[j]) { const s = Math.sign(p[i][0] - p[j][0]), t = Math.sign(q[i][0] - q[j][0]); all++; sum += s === t ? 1 : s && t ? 0 : .5; }
    return all ? sum / all : null;
  }
  const fights = avg => avg.things.filter(t => t.low > t.top).sort((a, b) => b.far - a.far || (b.low - b.top) - (a.low - a.top) || a.i - b.i);

  // ---------- Saved lists and links: check everything that comes in ----------
  function repair(l) {   // a saved list with holes in it: keeps whatever is still good. null: nothing to save
    if (!l || typeof l !== 'object' || !Array.isArray(l.tiers) || !l.items || typeof l.items !== 'object' || Array.isArray(l.items)) return null;
    l.tiers = l.tiers.filter(t => t && typeof t === 'object' && Array.isArray(t.items)); if (!l.tiers.length) return null;
    const seen = new Set(), ids = new Set(); for (const id of Object.keys(l.items)) { const it = l.items[id]; if (!it || typeof it !== 'object') { delete l.items[id]; continue; } if (typeof it.text !== 'string') it.text = text(it.text, 80); if (it.bg !== undefined && !hex(it.bg)) delete it.bg; if (it.img !== undefined && !/^data:image\//.test(it.img)) delete it.img; }
    const keep = list => (Array.isArray(list) ? list : []).filter(id => typeof id === 'string' && Object.hasOwn(l.items, id) && !seen.has(id) && seen.add(id));
    for (const t of l.tiers) { t.items = keep(t.items); if (typeof t.id !== 'string' || ids.has(t.id) || t.id === 'pool' || t.id === 'trash') t.id = newId(); ids.add(t.id); t.label = typeof t.label === 'string' ? t.label.slice(0, 40) : ' '; if (!hex(t.color)) t.color = '#cfcfcf'; }
    l.pool = keep(l.pool); l.pool.push(...Object.keys(l.items).filter(id => !seen.has(id))); l.title = typeof l.title === 'string' ? l.title : '';
    if (l.grid) { const g = l.grid, at = g.at; if (typeof g !== 'object' || !Array.isArray(g.names) || g.names.length !== 4 || !at || typeof at !== 'object' || Array.isArray(at)) delete l.grid; else { g.names = g.names.map(s => text(s, 20)); for (const id of Object.keys(at)) if (!Object.hasOwn(l.items, id) || !Array.isArray(at[id]) || !at[id].slice(0, 2).every(v => v >= 0 && v <= 1)) delete at[id]; } }
    if (l.mates) { const m = l.mates; if (typeof m !== 'object' || typeof m.code !== 'string' || !Array.isArray(m.ids) || !Array.isArray(m.words) || m.words.length !== m.ids.length || !Array.isArray(m.tiers) || !m.tiers.length || !m.tiers.every(t => Array.isArray(t) && typeof t[0] === 'string' && hex(t[1])) || !Array.isArray(m.got)) delete l.mates; else { m.got = m.got.map(a => answerIn(a, m.ids.length, m.tiers.length)).filter(Boolean); } }
    return l;
  }
  const slug = s => typeof s === 'string' && /^[a-z0-9-]{1,30}$/.test(s);
  function listOut(L) {   // [title, [[row, color, [things]]…], [not ranked], extras]: the first three are the same since the first version, so old links always work
    let n = 0, pics = 0; const extra = {}, words = ids => ids.map(id => { const it = L.items[id], k = n++; if (it.img || it.pic) pics++; if (it.mine && hex(it.bg)) (extra.c ||= {})[k] = it.bg; if (slug(it.icon)) (extra.i ||= {})[k] = it.icon; const p = L.grid && L.grid.at[id]; if (Array.isArray(p)) (extra.g ||= {})[k] = p.map(v => Math.round(v * 100)); return it.text || 'Picture ' + (k + 1); });
    const out = [L.title, L.tiers.map(t => [t.label, t.color, words(t.items)]), words(L.pool)]; if (L.grid) extra.a = L.grid.names; if (Object.keys(extra).length) out.push(extra); return { out, pics };
  }
  function listIn(v, colors) {
    if (!Array.isArray(v) || !Array.isArray(v[1])) return null; const rows = v[1].slice(0, 20).filter(Array.isArray); if (!rows.length) return null;
    const x = v[3] && typeof v[3] === 'object' ? v[3] : {}, L = { title: text(v[0], 60) || 'Shared tier list', tiers: [], pool: [], items: {} }; let n = -1, made = 0; const grid = {};
    const add = list => (Array.isArray(list) ? list : []).map(s => { n++; s = text(s, 80); if (!s || made >= 300) return null; const id = newId() + made, c = x.c && x.c[n], i = x.i && x.i[n], g = x.g && x.g[n]; L.items[id] = { text: s, bg: hex(c) ? c : colors[made % colors.length] }; if (hex(c)) L.items[id].mine = 1; if (slug(i)) L.items[id].icon = i; if (Array.isArray(g) && g.length === 2 && g.every(q => q >= 0 && q <= 100)) grid[id] = g.map(q => q / 100); made++; return id; }).filter(Boolean);
    L.tiers = rows.map(([label, color, list]) => ({ id: newId(), label: text(label, 20) || ' ', color: hex(color) ? color : '#cfcfcf', items: add(list) })); L.pool = add(v[2]);
    if (Array.isArray(x.a) && x.a.length === 4) L.grid = { names: x.a.map(s => text(s, 20)), at: grid }; return L;
  }
  // an answer in a link: one or two letters for every thing, "-" between the rows
  const squeeze = (rows, n) => rows.map(r => r.map(i => i.toString(36).padStart(n > 36 ? 2 : 1, '0')).join('')).join('-');
  const unsqueeze = (s, n) => String(s).split('-').map(r => (r.match(n > 36 ? /../g : /./g) || []).map(q => parseInt(q, 36)));
  function answerIn(a, n, rows) { if (!a || typeof a !== 'object' || !text(a.name, 20) || typeof a.who !== 'string' || !/^[a-z0-9]{1,12}$/.test(a.who) || !Array.isArray(a.rows)) return null; const seen = new Set(), clean = Array.from({ length: rows }, (_, r) => (Array.isArray(a.rows[r]) ? a.rows[r] : []).filter(i => Number.isInteger(i) && i >= 0 && i < n && !seen.has(i) && seen.add(i))); return seen.size ? { who: a.who, name: text(a.name, 20), t: a.t > 0 ? Math.floor(a.t) : 0, rows: clean } : null; }
  const matesOut = (title, m, words, icons) => [1, m.code, title, m.tiers, words, m.got.map(a => [a.who, a.name, a.t, squeeze(a.rows, words.length)]), icons || 0];
  function matesIn(v) {
    if (!Array.isArray(v) || typeof v[1] !== 'string' || !/^[a-z0-9]{3,12}$/.test(v[1]) || !Array.isArray(v[3]) || !Array.isArray(v[4])) return null; const tiers = v[3].slice(0, 20).filter(Array.isArray).map(([l, c]) => [text(l, 20) || ' ', hex(c) ? c : '#cfcfcf']), words = v[4].slice(0, 300).map(s => text(s, 80) || '?'); if (!tiers.length || !words.length) return null;
    const got = (Array.isArray(v[5]) ? v[5] : []).slice(0, 30).filter(Array.isArray).map(a => answerIn({ who: a[0], name: a[1], t: a[2], rows: unsqueeze(a[3], words.length) }, words.length, tiers.length)).filter(Boolean), icons = {}; if (v[6] && typeof v[6] === 'object') for (const k of Object.keys(v[6])) if (slug(v[6][k])) icons[k] = v[6][k];
    return { code: v[1], title: text(v[2], 60) || 'Tier list', tiers, words, got: join([], got), icons };
  }
  function join(old, more) { const by = new Map(old.map(a => [a.who, a])); for (const a of more) { const b = by.get(a.who); if (!b || a.t >= b.t) by.set(a.who, a); } return [...by.values()].slice(0, 30); }   // (the newest answer of everybody counts)
  return { rng, newId, hex, text, sizes, cut, duel, guess, most, cup, average, agree, fights, repair, listOut, listIn, matesOut, matesIn, join, squeeze, unsqueeze, spots };
})();
if (typeof module !== 'undefined') module.exports = Brain;
