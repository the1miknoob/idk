'use strict';
// Writes new songs all by itself: one for every day, or as many as you like. The same number always gives the same song, so friends hear the same one.
{
const SF = globalThis.SF = globalThis.SF || {}, { abs, round, floor, min, max } = Math, NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// ✏️ EDIT: chords that sound good after each other (steps of the scale), rhythms for the tunes, and words for the names
const MAJOR = ['1 5 6 4', '1 6 4 5', '6 4 1 5', '1 4 6 5', '4 5 3 6', '1 3 4 5', '4 1 5 6', '2 5 1 6'], MINOR = ['1 6 3 7', '1 4 7 3', '1 7 6 5', '6 7 1 1', '1 3 7 4', '1 6 4 5', '4 6 1 7'];
const CALM = ['x---x-x-', 'x-x-x---', 'x--x--x-', 'x-----x-', 'x-x-x-x-', 'x---x---'], BUSY = ['x-xxx-x-', 'x--xx-x-', 'x.xx.xx-', 'x-x--xx-', '.xx-x-x-', 'x--x--xx', 'x-xx-xx-'];
const W1 = ['Velvet', 'Tiny', 'Paper', 'Copper', 'Sleepy', 'Lemon', 'Secret', 'Electric', 'Crooked', 'Silver', 'Salty', 'Lucky', 'Hidden', 'Purple', 'Dusty', 'Frozen', 'Jumpy', 'Golden', 'Wooden', 'Fuzzy'], W2 = ['Comet', 'Toaster', 'Lantern', 'Harbor', 'Balloon', 'Penguin', 'Staircase', 'Garden', 'Engine', 'Postcard', 'Umbrella', 'Satellite', 'Pancake', 'Tunnel', 'Marble', 'Kite', 'Library', 'Submarine', 'Window', 'Rocket'];
SF.compose = id => {
  const R = SF.rng(SF.hash('song' + id)), pick = a => a[floor(R() * a.length)], bases = SF.SONGS.filter(s => !s.meter && s.scale !== 'desert' && s.id !== 'giant'), base = pick(bases), minor = base.scale && base.scale !== 'mixo', shift = floor(R() * 8) - 4, pool = minor ? MINOR : MAJOR;
  const key = base.key + shift, sc = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], Q = minor ? ['m', 'd', '', 'm', '', '', ''] : ['', 'm', 'm', '', '', 'm', 'd'], name = d => NAMES[((key + sc[d - 1]) % 12 + 12) % 12] + Q[d - 1];
  const pa = pick(pool), pb = pick(pool.filter(p => p !== pa)), da = [...pa.split(' '), ...pa.split(' ')].map(Number), db = [...pb.split(' '), ...pb.split(' ')].map(Number); db[7] = 5; if (R() < .5) da[7] = 5;
  const inChord = (st, d) => { const r = ((st - (d - 1)) % 7 + 7) % 7; return r === 0 || r === 2 || r === 4; }, snap = (st, d, dir) => { for (let k = 0; k < 4; k++) for (const m of dir > 0 ? [k, -k] : [-k, k]) if (inChord(st + m, d)) return st + m; return st; };
  const tune = (deg, mid, rhythms, seed) => {   // two bars make an idea; it comes back on new chords, and the end of each half rests on a long note
    let at = mid; const out = []; for (let b = 0; b < 8; b++) {
      const end = b % 4 === 3, idea = b % 4 === 2 ? 0 : b % 4, r = SF.rng(seed + idea * 71 + (b === 5 ? 9 : 0)), rh = end ? (b === 7 ? 'x-------' : 'x---x-..') : rhythms[idea]; let s = '';
      for (let i = 0; i < 8; i++) { if (rh[i] !== 'x') { s += rh[i]; continue; } const mv = r() < .62 ? (r() < .5 ? -1 : 1) : r() < .5 ? 0 : r() < .5 ? -2 : 2; let n = at + mv; if (n > mid + 5) n = at - 1; if (n < mid - 4) n = at + 1; if (i % 4 === 0) n = snap(n, deg[b], mv); if (b === 7 && i === 0) n = snap(mid, deg[b], -1); if (minor && deg[b] === 5 && (n % 7 + 7) % 7 === 6) n -= 2; at = n; const o = floor(n / 7); s += (o > 0 ? '^'.repeat(o) : '_'.repeat(-o)) + ((n % 7 + 7) % 7 + 1); } out.push(s);
    } return out.join('|');
  };
  const seed = floor(R() * 1e9), a = tune(da, 3, [pick(CALM), pick(CALM)], seed), b = tune(db, 6, [pick(BUSY), pick(CALM)], seed + 500), c = tune(da, 4, [pick(BUSY), pick(BUSY)], seed + 900), lead = Object.keys(base.tracks).filter(t => 'LVW'.includes(t));
  const tunes = { a, b, c, e: '1-------', g: a }, chords = { a: da.map(name).join(' '), b: db.map(name).join(' '), e: name(1) }, tracks = Object.fromEntries(Object.entries(base.tracks).map(([k, v]) => [k, { ...v }])), two = lead[1] || lead[0];
  const plan = base.plan.map((l, i) => /^!?e/.test(l) ? l.replace(/^(!?)e\d+/, '$1e1') : l), words = [pick(W1), pick(W2)], arts = Object.keys(SF.ART || { [base.art]: 1 }); if (two !== lead[0] && !plan.some(l => l.includes(':c'))) plan.splice(plan.length - 1, 0, plan.find(l => /^!?a8/.test(l)).replace(/ [LVW]:\w/g, '') + ` ${two}:c`);
  return { ...base, id, name: words.join(' '), line: 'New song, ' + base.line.toLowerCase().replace(/ .*/, '') + ' style', bpm: round(base.bpm * (.93 + R() * .15)), key, scale: minor ? 'minor' : 'major', chords, tunes, tracks, plan: plan.map(l => l.replace(/ G:g/, '')), art: arts[floor(R() * arts.length)] };
};
let day = null; SF.daily = () => { const d = new Date(), id = 'd' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); if (!day || day.id !== id) { day = SF.compose(id); day.line = 'Song of the day'; day.daily = true; } return day; };
}
if (typeof module !== 'undefined') module.exports = globalThis.SF;
