// Thinks next to the page. Gets { id, game, pos, level, ms, soft, kind } and answers with the place of its move in the list of possible moves.
'use strict';
importScripts('rules.js', 'rules2.js', 'think.js');
onmessage = e => { const q = e.data; try { postMessage({ id: q.id, ...answer(q) }); } catch (err) { postMessage({ id: q.id, error: String(err && err.message || err) }); } };
function answer({ game, pos, level = 4, ms, soft, kind, n, me }) {
  const G = Games[game], s = posRead(G, pos); if (kind === 'forced') return { all: Think.forced(G, s, n).map(m => moveNo(G, s, m)) };
  if (kind === 'judge') { const r = Think.judge(G, s, me, n); return { ok: r.ok, i: moveNo(G, s, r.m) }; }
  const r = Think.pick(G, s, level, { ms, soft }); return { i: moveNo(G, s, r.m), v: r.v, d: r.d, trick: r.trick, open: r.open, share: r.share };
}
