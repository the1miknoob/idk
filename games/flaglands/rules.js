'use strict';
/* rules.js: every rule of Flaglands. It needs no page: the game, the computer players (in a Worker)
   and the tests all use this one file. A field is a number: i = y * w + x. */
(function (root) {
const FL = {};

/* ---------- fields ----------
   ✏️ EDIT: d = how much cover a field gives (percent), c = what one step costs for [feet, wheels, tracks, hover, walker].
   3 is a normal step, 0 means "can't go there". */
const T = FL.T = {
  '.': { n: 'Grass', d: 0, c: [3, 3, 3, 3, 3] },
  '-': { n: 'Road', d: 0, c: [2, 2, 2, 2, 2] },
  f: { n: 'Forest', d: 25, c: [3, 9, 6, 6, 3], hide: 1 },
  h: { n: 'Hills', d: 25, c: [5, 8, 6, 6, 3], see: 1 },
  m: { n: 'Mountain', d: 40, c: [8, 0, 0, 0, 6], see: 2 },
  s: { n: 'Swamp', d: -10, c: [5, 9, 8, 3, 4] },
  r: { n: 'River', d: -20, c: [8, 0, 0, 3, 3] },
  '=': { n: 'Bridge', d: 0, c: [2, 2, 2, 2, 2] },
  '~': { n: 'Sea', d: 0, sea: 1 },
  o: { n: 'Reef', d: 20, sea: 2 }
};
/* ✏️ EDIT: buildings. pay = coins every round, make = what can be built there, heal = whom it repairs */
const B = FL.B = {
  hq: { n: 'Capital', pay: 200, make: 'foot', d: 40, see: 3 },
  city: { n: 'City', pay: 100, d: 30, see: 2 },
  factory: { n: 'Factory', pay: 50, make: 'land', d: 30, see: 2 },
  airport: { n: 'Airport', pay: 50, make: 'air', d: 20, see: 2 },
  harbor: { n: 'Harbor', pay: 50, make: 'sea', d: 20, see: 2 },
  mine: { n: 'Gold mine', pay: 200, d: 10, see: 1 },
  lab: { n: 'Lab', pay: 50, d: 20, see: 2 },
  radar: { n: 'Radar', pay: 0, d: 10, see: 7 },
  bunker: { n: 'Bunker', pay: 0, d: 55, see: 1 }
};

/* ---------- units ----------
   ✏️ EDIT: mv = fields per turn, r = how far it shoots, see = how far it sees, arm = 1 normal, 0.7 thick steel,
   a = damage in percent against [soldiers, light vehicles, tanks, helicopters, jets, ships, submarines, landing boats] */
FL.CLASS = ['soldiers', 'trucks and guns', 'tanks', 'helicopters', 'jets', 'ships', 'submarines', 'landing boats'];
const U = FL.U = {
  inf: { n: 'Infantry', cost: 100, in: 'land', mc: 0, cl: 0, mv: 3, r: [1, 1], see: 2, a: [50, 25, 8, 12, 0, 0, 0, 40], take: 1, d: 'Takes cities. Hides well in forests.' },
  rpg: { n: 'Rocket team', cost: 200, in: 'land', mc: 0, cl: 0, mv: 3, r: [1, 1], see: 2, a: [30, 70, 68, 45, 0, 20, 0, 60], take: 1, d: 'Soldiers who stop tanks. Can take cities.' },
  eng: { n: 'Engineer', cost: 150, in: 'land', mc: 0, cl: 0, mv: 3, r: [1, 1], see: 2, a: [28, 20, 5, 0, 0, 0, 0, 30], take: 1, fix: 1, d: 'Builds bridges, digs trenches and repairs friends.' },
  scout: { n: 'Scout car', cost: 200, in: 'land', mc: 1, cl: 1, mv: 7, r: [1, 1], see: 5, a: [65, 42, 8, 15, 0, 5, 0, 55], d: 'Fast and sees far. Good against soldiers.' },
  tank: { n: 'Tank', cost: 500, in: 'land', mc: 2, cl: 2, mv: 5, r: [1, 1], see: 2, a: [60, 78, 50, 10, 0, 25, 0, 80], d: 'Strong all-rounder on land.' },
  heavy: { n: 'Heavy tank', cost: 900, in: 'land', mc: 2, cl: 2, mv: 4, r: [1, 1], see: 2, arm: .7, a: [72, 95, 75, 12, 0, 40, 0, 95], d: 'Slow, with very thick steel.' },
  arty: { n: 'Artillery', cost: 450, in: 'land', mc: 2, cl: 1, mv: 4, r: [2, 3], see: 1, still: 1, a: [72, 75, 60, 0, 0, 50, 0, 80], d: 'Shoots over 2 or 3 fields. Moves or shoots, not both.' },
  flak: { n: 'Anti-air', cost: 450, in: 'land', mc: 2, cl: 1, mv: 5, r: [1, 2], see: 3, a: [48, 38, 10, 88, 72, 10, 0, 45], d: 'Brings down anything that flies.' },
  rocket: { n: 'Rocket truck', cost: 900, in: 'land', mc: 1, cl: 1, mv: 4, r: [3, 5], see: 1, still: 1, a: [75, 80, 70, 0, 0, 65, 0, 90], d: 'Shoots over 3 to 5 fields. Keep it safe.' },
  heli: { n: 'Helicopter', cost: 600, in: 'air', mc: 5, cl: 3, mv: 6, r: [1, 1], see: 3, a: [58, 72, 68, 45, 0, 42, 0, 85], d: 'Flies over everything. Hunts tanks.' },
  jet: { n: 'Fighter jet', cost: 800, in: 'air', mc: 5, cl: 4, mv: 9, r: [1, 1], see: 4, a: [15, 20, 8, 95, 55, 12, 0, 25], d: 'Rules the sky. Weak against the ground.' },
  bomber: { n: 'Bomber', cost: 1100, in: 'air', mc: 5, cl: 4, mv: 7, r: [1, 1], see: 2, a: [90, 98, 85, 0, 0, 75, 0, 98], d: 'Hits very hard, but can not fight other planes.' },
  ship: { n: 'Destroyer', cost: 600, in: 'sea', mc: 6, cl: 5, mv: 6, r: [1, 2], see: 3, a: [35, 40, 25, 60, 38, 45, 88, 98], sonar: 3, d: 'Fast ship. Finds and sinks submarines.' },
  battle: { n: 'Battleship', cost: 1300, in: 'sea', mc: 6, cl: 5, mv: 4, r: [2, 4], see: 2, arm: .65, a: [72, 78, 72, 0, 0, 82, 0, 98], d: 'Huge guns that reach far onto land.' },
  sub: { n: 'Submarine', cost: 750, in: 'sea', mc: 6, cl: 6, mv: 5, r: [1, 1], see: 3, a: [0, 0, 0, 0, 0, 92, 55, 98], sub: 1, d: 'Nobody sees it until it is next to them.' },
  drone: { n: 'Drone swarm', cost: 250, in: 'air', mc: 5, cl: 3, mv: 7, r: [1, 1], see: 3, tech: 'drone', a: [42, 48, 32, 40, 12, 15, 0, 55], d: 'Cheap, fast and a little annoying.' },
  hover: { n: 'Hover tank', cost: 600, in: 'land', mc: 3, cl: 2, mv: 7, r: [1, 1], see: 3, tech: 'hover', a: [58, 72, 52, 15, 0, 50, 0, 90], d: 'Glides over land, rivers and the sea.' },
  laser: { n: 'Laser truck', cost: 1000, in: 'land', mc: 1, cl: 1, mv: 5, r: [1, 3], see: 3, tech: 'beam', a: [60, 62, 62, 85, 75, 55, 0, 80], d: 'Its beam reaches 3 fields, on the ground and in the sky.' },
  shield: { n: 'Shield truck', cost: 500, in: 'land', mc: 2, cl: 1, mv: 5, r: [0, 0], see: 2, tech: 'field', a: [0, 0, 0, 0, 0, 0, 0, 0], d: 'Protects every friend next to it.' },
  walker: { n: 'Walker', cost: 1100, in: 'land', mc: 4, cl: 2, mv: 5, r: [1, 1], see: 3, arm: .62, tech: 'walk', a: [80, 90, 72, 30, 0, 45, 0, 90], d: 'A giant robot that steps over mountains and rivers.' },
  titan: { n: 'Titan', cost: 2600, in: '', mc: 4, cl: 2, mv: 3, r: [1, 2], see: 4, arm: .4, a: [90, 98, 85, 70, 45, 80, 0, 98], d: 'A walking fortress. Attack it from all sides.' },
  truck: { n: 'Supply truck', cost: 200, in: '', mc: 1, cl: 1, mv: 5, r: [0, 0], see: 2, a: [0, 0, 0, 0, 0, 0, 0, 0], d: 'Has no weapon. Bring it home safely.' }
};
/* ✏️ EDIT: technologies. need = what you must have first */
const TECH = FL.TECH = {
  engine: { n: 'Better engines', c: 600, row: 0, d: 'Vehicles drive 1 field further.' },
  steel: { n: 'Thick steel', c: 700, row: 0, need: 'engine', d: 'Vehicles take 10% less damage.' },
  guns: { n: 'Long barrels', c: 900, row: 0, need: 'steel', d: 'Artillery, rocket trucks and battleships shoot 1 field further.' },
  trade: { n: 'Trade', c: 500, row: 1, d: 'Every city pays 25 more coins.' },
  doctor: { n: 'Field doctors', c: 600, row: 1, need: 'trade', d: 'Units on your land get well faster.' },
  school: { n: 'Officer school', c: 700, row: 1, need: 'doctor', d: 'New units start with a bronze medal.' },
  eyes: { n: 'Sharp eyes', c: 400, row: 2, d: 'Everybody sees 1 field further. Finds submarines and hidden units.' },
  wings: { n: 'Strong wings', c: 600, row: 2, need: 'eyes', d: 'Aircraft fly 2 fields further.' },
  keel: { n: 'Fast ships', c: 500, row: 2, need: 'eyes', d: 'Ships and landing boats move 2 fields further.' },
  drone: { n: 'Drones', c: 400, row: 3, unit: 'drone', d: 'Airports can build the Drone swarm.' },
  hover: { n: 'Hover engines', c: 600, row: 3, need: 'drone', unit: 'hover', d: 'Factories can build the Hover tank.' },
  field: { n: 'Force fields', c: 600, row: 3, need: 'drone', unit: 'shield', d: 'Factories can build the Shield truck.' },
  beam: { n: 'Lasers', c: 800, row: 3, need: 'field', unit: 'laser', d: 'Factories can build the Laser truck.' },
  walk: { n: 'Walkers', c: 1100, row: 3, need: 'hover', unit: 'walker', d: 'Factories can build the Walker.' }
};
/* ✏️ EDIT: generals: p = what they always give, pw = their big move */
const GEN = FL.GEN = {
  rosa: { n: 'Rosa Brick', p: 'Your units have more cover on buildings and get well faster there.', pw: 'Big repair', pd: 'All your units get 3 health back.' },
  otto: { n: 'Otto Rumble', p: 'Tanks hit 15% harder and cost 10% less.', pw: 'Full throttle', pd: 'Vehicles drive 2 fields further and hit 15% harder this turn.' },
  ada: { n: 'Ada Volt', p: 'Technologies cost 30% less. Every city pays 15 more coins.', pw: 'Blackout', pd: 'All your enemies only move half as far next turn.' },
  kit: { n: 'Kit Falcon', p: 'Aircraft cost 10% less and hit 10% harder.', pw: 'Air strike', pd: 'The 3 most expensive enemies you see lose 2 health.' },
  marlow: { n: 'Marlow Tide', p: 'Ships hit 10% harder, landing boats are faster.', pw: 'Coast guns', pd: 'Every enemy within 2 fields of water loses 2 health.' },
  nia: { n: 'Nia Moss', p: 'Soldiers hit 10% harder and have 10% more cover.', pw: 'Second wind', pd: 'Your soldiers may move and fight again this turn.' }
};
FL.WX = {
  sun: { n: 'Sunny', d: 'Nothing special.' },
  rain: { n: 'Rain', d: 'Vehicles are slow, except on roads.' },
  mist: { n: 'Mist', d: 'Everybody sees 2 fields less.' },
  storm: { n: 'Storm', d: 'Planes and ships are slow and hit 20% less.' }
};
FL.NAMES = ['Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Orange'];
FL.MEDAL = [0, 8, 18, 32];

/* ---------- small helpers ---------- */
const mk = (s, k, v) => Object.defineProperty(s, k, { value: v, writable: true, enumerable: false, configurable: true });
FL.rnd = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DX = [1, 1, 0, -1, -1, 0], DYE = [0, -1, -1, -1, 0, 1], DYO = [1, 0, -1, 0, 1, 1];
FL.neigh = (w, h) => {
  const nb = new Int16Array(w * h * 6).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let d = 0; d < 6; d++) {
    const a = x + DX[d], b = y + (x & 1 ? DYO : DYE)[d]; if (a >= 0 && b >= 0 && a < w && b < h) nb[(y * w + x) * 6 + d] = b * w + a;
  }
  return nb;
};
FL.dist = (s, i, j) => { const g = s.g, a = g.q[i] - g.q[j], b = g.r[i] - g.r[j]; return Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)); };
/* every field up to r steps away */
FL.around = (s, i, r, f) => {
  const x0 = i % s.w, r0 = s.g.r[i];
  for (let q = -r; q <= r; q++) { const x = x0 + q; if (x < 0 || x >= s.w) continue;
    for (let k = Math.max(-r, -q - r); k <= Math.min(r, -q + r); k++) { const y = r0 + k + (x - (x & 1)) / 2; if (y >= 0 && y < s.h) f(y * s.w + x); } }
};
FL.friends = (s, a, b) => a === b || s.teams[a].side === s.teams[b].side;
FL.war = (s, a, b) => !FL.friends(s, a, b) && !s.rel[a * s.teams.length + b];
FL.at = (s, i) => s.g.at[i];
FL.unit = (s, id) => s.units.find(u => u.id === id);
FL.bAt = (s, i) => { const k = s.g.bi[i]; return k < 0 ? null : s.b[k]; };
FL.cls = u => u.boat ? 7 : U[u.t].cl;
FL.isSea = (s, i) => !!T[s.t[i]].sea;
const level = u => u.xp >= 32 ? 3 : u.xp >= 18 ? 2 : u.xp >= 8 ? 1 : 0; FL.level = level;
FL.army = (s, t) => s.units.reduce((n, u) => u.team === t ? n + U[u.t].cost * u.hp / 10 : n, 0);
FL.cities = (s, t) => s.b.reduce((n, b) => n + (b.o === t ? 1 : 0), 0);
FL.income = (s, t) => { const te = s.teams[t]; return s.b.reduce((n, b) => n + (b.o === t ? B[b.k].pay + (b.k === 'city' ? (te.tech.trade ? 25 : 0) + (te.gen === 'ada' ? 15 : 0) : 0) : 0), 0) * (te.ai === 4 ? 1.2 : 1) | 0; }; // ✏️ EDIT: the Expert computer gets 20% more coins

/* what doesn't get saved but is needed all the time: neighbours, costs, regions, who stands where */
function costs(s) {
  const n = s.w * s.h, wet = s.wx.now === 'rain', ct = [];
  for (let m = 0; m < 7; m++) { const c = ct[m] = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const t = T[s.t[i]], bk = s.g.bi[i] < 0 ? null : s.b[s.g.bi[i]].k;
      if (m === 5) c[i] = 3; else if (m === 6) c[i] = t.sea ? t.sea * 3 : bk === 'harbor' ? 3 : 0;
      else if (t.sea) c[i] = m === 3 ? 3 : 0; else if (bk) c[i] = 2; else { c[i] = t.c[m]; if (wet && c[i] > 2 && (m === 1 || m === 2)) c[i]++; } } }
  s.g.ct = ct;
}
FL.regions = (s) => { // every piece of land belongs to its nearest building
  const n = s.w * s.h, R = new Int16Array(n).fill(-1); let q = [];
  s.b.forEach((b, k) => { R[b.i] = k; q.push(b.i); });
  while (q.length) { const z = []; for (const i of q) for (let d = 0; d < 6; d++) { const j = s.g.nb[i * 6 + d]; if (j >= 0 && R[j] < 0 && !T[s.t[j]].sea) { R[j] = R[i]; z.push(j); } } q = z; }
  return R;
};
FL.wake = s => {
  const n = s.w * s.h, g = { nb: FL.neigh(s.w, s.h), q: new Int16Array(n), r: new Int16Array(n), bi: new Int16Array(n).fill(-1), at: new Array(n).fill(null), vis: [] };
  for (let i = 0; i < n; i++) { const x = i % s.w; g.q[i] = x; g.r[i] = (i / s.w | 0) - (x - (x & 1)) / 2; }
  mk(s, 'g', g); s.b.forEach((b, k) => g.bi[b.i] = k); s.units.forEach(u => g.at[u.i] = u); costs(s); g.reg = FL.regions(s); return s;
};
/* a copy to think with. keep(u) can leave out units (the ones a player can't see) */
FL.copy = (s, keep) => {
  const c = Object.assign({}, s, { b: s.b.map(b => Object.assign({}, b)), teams: s.teams.map(t => Object.assign({}, t, { tech: Object.assign({}, t.tech) })), units: [], rel: s.rel.slice(), mood: s.mood.slice(), wx: Object.assign({}, s.wx), hist: [] });
  const g = Object.assign({}, s.g, { at: new Array(s.w * s.h).fill(null), vis: [] }); mk(c, 'g', g);
  for (const u of s.units) if (!keep || keep(u)) { const v = Object.assign({}, u); c.units.push(v); g.at[v.i] = v; } return c;
};

/* ---------- a new game ----------
   map: { w, h, t: 'one letter per field', b: [[field, kind, owner]], u: [[field, unit, team, health, experience, tag]], th: 'grass' } */
FL.start = (map, o = {}) => {
  const teams = (o.teams || [{}, { ai: 1 }]).map((t, i) => Object.assign({ id: i, side: i, ai: 0, name: FL.NAMES[i], gen: '', money: o.money == null ? 500 : o.money, charge: 0, used: 0, tech: {}, rush: 0, slow: 0, out: 0, lost: 0, kills: 0, made: 0 }, t));
  const n = teams.length, s = { v: 1, w: map.w, h: map.h, t: map.t, th: map.th || 'grass', name: map.name || '', b: map.b.map(b => ({ i: b[0], k: b[1], o: b[2] == null || b[2] >= n ? -1 : b[2], s: -1, used: 0 })),
    teams, units: [], nid: 1, turn: 0, round: 1, fog: o.fog ? 1 : 0, seed: (o.seed || 1) | 0, wx: { on: o.weather ? 1 : 0, now: o.wx || 'sun', next: 'sun', left: 3 }, rel: new Array(n * n).fill(0), mood: new Array(n * n).fill(0),
    f: {}, goals: o.goals || null, waves: o.waves || [], opt: Object.assign({ tech: 1, dip: 0, dom: .75, quit: 1, cap: 26, allow: null }, o.opt || {}), hist: [], over: null };
  for (const u of map.u || []) if (u[2] < n) { const v = add(s, u[1], u[2], u[0]); if (u[3]) v.hp = u[3]; if (u[4]) v.xp = u[4]; if (u[5]) v.tag = u[5]; if (u[6]) v.stay = u[6]; }
  FL.wake(s); for (const u of s.units) u.boat = FL.isSea(s, u.i) && U[u.t].mc < 3 || FL.isSea(s, u.i) && U[u.t].mc === 4 ? 1 : 0;
  begin(s, [], true); note(s); return s;
};
function add(s, t, team, i) { const u = { id: s.nid++, t, team, i, hp: 10, xp: 0, mv: 0, dn: 0, boat: 0, cut: 0, shown: 0, stay: 0 }; s.units.push(u); return u; }
function note(s) { s.hist.push({ o: s.b.map(b => b.o < 0 ? '.' : b.o).join(''), a: s.teams.map((t, i) => Math.round(FL.army(s, i))) }); }

/* ---------- seeing ---------- */
FL.vision = (s, team) => {
  if (s.g.vis[team]) return s.g.vis[team];
  const V = new Uint8Array(s.w * s.h), less = s.wx.now === 'mist' ? 2 : 0;
  if (!s.fog) V.fill(1);
  else {
    const look = (i, r) => FL.around(s, i, Math.max(1, r), j => { V[j] = 1; });
    for (const u of s.units) if (FL.friends(s, u.team, team)) { const t = T[s.t[u.i]]; look(u.i, U[u.t].see + (U[u.t].mc < 5 && t.see || 0) + (s.teams[u.team].tech.eyes ? 1 : 0) - less); }
    for (const b of s.b) if (b.o >= 0 && FL.friends(s, b.o, team)) look(b.i, B[b.k].see - less);
  }
  return s.g.vis[team] = V;
};
FL.sees = (s, team, v) => {
  if (FL.friends(s, v.team, team) || v.shown) return true; const K = U[v.t], deep = K.sub, V = FL.vision(s, team);
  const inWood = s.fog && K.mc < 5 && T[s.t[v.i]].hide && s.g.bi[v.i] < 0;
  if (!V[v.i] && s.fog) return false; if (!deep && !inWood) return true;
  const eyes = s.teams[team].tech.eyes ? 3 : 1;
  for (const u of s.units) if (FL.friends(s, u.team, team) && FL.dist(s, u.i, v.i) <= Math.max(eyes, deep && U[u.t].sonar || 0)) return true;
  return false;
};

/* ---------- moving ---------- */
FL.moves = (s, u) => {
  const K = U[u.t], t = s.teams[u.team], car = K.mc === 1 || K.mc === 2; let m = u.boat ? 5 + (t.gen === 'marlow' ? 2 : 0) + (t.tech.keel ? 2 : 0) : K.mv;
  if (!u.boat) { if (car && t.tech.engine) m++; if (car && t.rush) m += 2; if (K.mc === 5 && t.tech.wings) m += 2; if (K.mc === 6 && t.tech.keel) m += 2; }
  if (s.wx.now === 'storm' && (K.mc >= 5 || u.boat)) m = Math.ceil(m * .6); if (t.slow) m = Math.ceil(m / 2); return m * 3;
};
/* fields next to enemies on the ground are slow to walk through */
FL.guarded = (s, team, sees) => { const z = new Uint8Array(s.w * s.h), nb = s.g.nb; for (const v of s.units) if (U[v.t].mc < 5 && !v.boat && FL.war(s, v.team, team) && (!sees || FL.sees(s, team, v))) for (let d = 0; d < 6; d++) { const j = nb[v.i * 6 + d]; if (j >= 0) z[j] = 1; } return z; };
/* where can this unit go? D = cost (-1 can't), P = the field before, list = fields where it may stop */
FL.reach = (s, u, zone, max) => {
  const n = s.w * s.h, g = s.g, D = new Int16Array(n).fill(-1), P = new Int16Array(n).fill(-1), K = U[u.t], mc = u.boat ? 6 : K.mc, left = max || FL.moves(s, u), ct = g.ct[mc], own = g.ct[K.mc], list = [], floats = K.mc < 3 || K.mc === 4, land = K.mc < 5;
  const z = land && !u.boat ? zone || FL.guarded(s, u.team, true) : null, Q = []; for (let i = 0; i <= left; i++) Q.push([]); Q[0].push(u.i); D[u.i] = 0;
  for (let c = 0; c <= left; c++) for (let k = 0; k < Q[c].length; k++) {
    const i = Q[c][k]; if (D[i] !== c) continue; if (canStop(s, u, i)) list.push(i);
    if (i !== u.i && floats && !!T[s.t[i]].sea !== !!u.boat) continue; // into a boat or onto land: the move ends there
    for (let d = 0; d < 6; d++) {
      const j = g.nb[i * 6 + d]; if (j < 0) continue; let q = ct[j];
      if (floats) { const w = T[s.t[j]].sea; if (u.boat) q = w ? 3 * w : own[j] ? 3 : 0; else if (w) q = 3; }
      if (!q) continue; const o = g.at[j]; if (o && o !== u && K.mc !== 5 && FL.war(s, o.team, u.team) && FL.sees(s, u.team, o)) continue;
      if (z && z[j]) q += 2; const e = c + q; if (e > left || (D[j] >= 0 && D[j] <= e)) continue; D[j] = e; P[j] = i; Q[e].push(j);
    }
  }
  return { D, P, list };
};
function canStop(s, u, i) { if (i === u.i) return true; const o = s.g.at[i]; if (o && (FL.friends(s, o.team, u.team) || FL.sees(s, u.team, o))) return false; const b = FL.bAt(s, i); return !(b && b.o >= 0 && b.o !== u.team && !FL.war(s, b.o, u.team) && !FL.friends(s, b.o, u.team)); }
FL.path = (R, i) => { const p = [i]; while (R.P[i] >= 0) p.unshift(i = R.P[i]); return p; };

/* ---------- fighting: always the same result as the one shown before ---------- */
FL.range = (s, u) => { const r = U[u.t].r; return [r[0], r[1] + (U[u.t].still && s.teams[u.team].tech.guns ? 1 : 0)]; };
FL.canHit = (s, a, d, from = a.i) => { if (a.boat || !U[a.t].a[FL.cls(d)]) return false; const n = FL.dist(s, from, d.i), r = FL.range(s, a); return n >= r[0] && n <= r[1]; };
FL.targets = (s, u, from = u.i) => u.dn || (U[u.t].still && (u.mv || from !== u.i)) || U[u.t].r[1] === 0 || (from !== u.i && FL.isSea(s, from) && U[u.t].mc < 3) ? [] : s.units.filter(v => FL.war(s, v.team, u.team) && FL.canHit(s, u, v, from) && FL.sees(s, u.team, v));
/* all the plus and minus points of one shot; L (if given) gets the reasons as words */
FL.percent = (s, a, d, from, back, L) => {
  let p = 100; const A = U[a.t], D = U[d.t], ta = s.teams[a.team], td = s.teams[d.team], put = (w, n) => { if (n) { p += n; if (L) L.push([w, n]); } };
  put('Medals', level(a) * 10); if (a.cut) put('Cut off from home', -30);
  if (ta.gen === 'otto' && A.mc === 2) put('General', 15); if (ta.gen === 'kit' && A.mc === 5 || ta.gen === 'marlow' && A.mc === 6 || ta.gen === 'nia' && A.mc === 0) put('General', 10);
  if (ta.rush && (A.mc === 1 || A.mc === 2)) put('Full throttle', 15); if (s.wx.now === 'storm' && A.mc >= 5) put('Storm', -20);
  let n = 0, sh = 0; for (let k = 0; k < 6; k++) { const j = s.g.nb[d.i * 6 + k], o = j < 0 ? null : s.g.at[j]; if (!o) continue; if (o !== a && FL.friends(s, o.team, a.team) && j !== from) n++; if (o !== d && o.t === 'shield' && FL.friends(s, o.team, d.team)) sh = 1; }
  put('Friends next to the target', Math.min(3, n) * 10); if (back) put('Hits back', -20);
  if (D.mc < 5 && !d.boat || D.mc === 6) { const b = FL.bAt(s, d.i), f = T[s.t[d.i]]; put(b ? B[b.k].n : f.n, -(b ? B[b.k].d + (td.gen === 'rosa' ? 10 : 0) : f.d)); if (s.f[d.i] && D.mc < 5) put('Trench', -25); }
  put('Their medals', -5 * level(d)); if (td.tech.steel && (D.mc === 1 || D.mc === 2)) put('Thick steel', -10); if (sh) put('Force field', -35); if (td.gen === 'nia' && D.mc === 0) put('Their general', -10);
  return Math.max(20, p);
};
FL.damage = (s, a, d, from, hpA, hpD, back, L) => { const b = U[a.t].a[FL.cls(d)]; if (!b) return 0; return Math.min(hpD, Math.max(1, Math.round(b * (hpA + 2) / 12 * FL.percent(s, a, d, from, back, L) / 100 * (U[d.t].arm || 1) / 10))); };
FL.fight = (s, a, d, from = a.i, L, M) => {
  const n = FL.damage(s, a, d, from, a.hp, d.hp, false, L), left = d.hp - n; let back = 0;
  if (left > 0 && !U[d.t].still && !d.boat && !(U[a.t].still)) { const r = FL.range(s, d), k = FL.dist(s, from, d.i); if (k >= r[0] && k <= r[1] && U[d.t].a[U[a.t].cl]) { const was = a.i; a.i = from; back = FL.damage(s, d, a, d.i, left, a.hp, true, M); a.i = was; } }
  return { n, back, kill: left <= 0, dies: back >= a.hp };
};
/* the fields one unit could shoot at in its next turn */
FL.danger = (s, u, zone, out) => {
  const V = out || new Uint8Array(s.w * s.h), r = FL.range(s, u); if (!r[1] || u.boat) return V; const from = U[u.t].still ? [u.i] : FL.reach(s, u, zone).list;
  for (const i of from) { if (i !== u.i && U[u.t].mc < 3 && FL.isSea(s, i)) continue; FL.around(s, i, r[1], j => { if (r[0] < 2 || FL.dist(s, i, j) >= r[0]) V[j]++; }); } return V;
};

/* ---------- supply: a land unit needs a free way of at most 8 fields to one of your buildings ---------- */
FL.supply = (s, team) => {
  const S = new Uint8Array(s.w * s.h), nb = s.g.nb; let q = s.b.filter(b => b.o >= 0 && FL.friends(s, b.o, team) && !(s.g.at[b.i] && FL.war(s, s.g.at[b.i].team, team))).map(b => b.i); if (!q.length) { if (!s.b.some(b => b.o === team)) S.fill(1); return S; }
  for (const i of q) S[i] = 1;
  for (let k = 0; k < 8; k++) { const z = []; for (const i of q) for (let d = 0; d < 6; d++) { const j = nb[i * 6 + d]; if (j < 0 || S[j]) continue; const o = s.g.at[j]; if (o && FL.war(s, o.team, team)) continue; if (T[s.t[j]].sea && !T[s.t[i]].sea && !(FL.bAt(s, i) || {}).k) continue; S[j] = 1; z.push(j); } q = z; }
  return S;
};

/* ---------- building and research ---------- */
FL.price = (s, team, k) => Math.round(U[k].cost * (s.teams[team].gen === 'kit' && U[k].mc === 5 || s.teams[team].gen === 'otto' && U[k].mc === 2 ? .9 : 1) / 10) * 10;
FL.techPrice = (s, team, k) => { const t = s.teams[team], labs = s.b.filter(b => b.o === team && b.k === 'lab').length; return Math.round(TECH[k].c * (t.gen === 'ada' ? .7 : 1) * (1 - Math.min(2, labs) * .2) / 10) * 10; };
FL.shop = (s, team, b) => { const m = B[b.k].make; if (!m) return []; return Object.keys(U).filter(k => (m === 'foot' ? U[k].mc === 0 : U[k].in === m) && U[k].in && (!U[k].tech || s.teams[team].tech[U[k].tech]) && (!s.opt.allow || s.opt.allow.includes(k)) && s.teams[team].ban !== k); };
FL.power = u => 24 + 8 * Math.min(4, u.used); // ✏️ EDIT: how much fighting a general needs before the big move

/* ---------- doing something: returns what happened (for the pictures), or null if that's not allowed ---------- */
const gone = (s, u, ev, by) => { s.units.splice(s.units.indexOf(u), 1); if (s.g.at[u.i] === u) s.g.at[u.i] = null; s.teams[u.team].lost++; if (by != null) s.teams[by].kills++; ev.push({ e: 'die', u: u.id, i: u.i, t: u.t, team: u.team, tag: u.tag, by }); };
function hurt(s, u, n, ev) { n = Math.min(n, u.hp - 1); if (n > 0) { u.hp -= n; ev.push({ e: 'hurt', u: u.id, i: u.i, n }); } }
function charge(s, t, n) { const te = s.teams[t]; if (te.gen) te.charge = Math.min(FL.power(te), te.charge + n); }
function knock(s, t, ev, how) { // an army is out: its buildings are free for everybody
  const te = s.teams[t]; if (te.out) return; te.out = s.round; for (const u of s.units.filter(u => u.team === t)) { s.units.splice(s.units.indexOf(u), 1); s.g.at[u.i] = null; }
  for (const b of s.b) { if (b.o === t) b.o = -1; if (b.s === t) b.s = -1; } ev.push({ e: 'out', team: t, how });
}
function take(s, u, ev) {
  const b = FL.bAt(s, u.i); if (!b || !U[u.t].take || u.boat || (b.o >= 0 && !FL.war(s, b.o, u.team))) return;
  if (b.k === 'hq' && b.o >= 0) { if (b.s !== u.team) { b.s = u.team; ev.push({ e: 'siege', i: b.i, team: u.team, of: b.o }); } return; }
  ev.push({ e: 'take', i: b.i, team: u.team, was: b.o, k: b.k, u: u.id }); b.o = u.team; b.s = -1; b.used = 1;
}
const can = (s, u) => u && u.team === s.turn && !s.over;
FL.act = (s, a) => {
  if (s.over) return null; const ev = [], me = s.turn, te = s.teams[me], g = s.g, u = a.u != null ? FL.unit(s, a.u) : null;
  if (a.k === 'move') {
    if (!can(s, u) || u.dn || u.mv) return null; const R = FL.reach(s, u); if (a.to === u.i || R.D[a.to] < 0 || !R.list.includes(a.to)) return null;
    let p = FL.path(R, a.to), stop = p.length - 1, trap = null; for (let k = 1; k < p.length; k++) { const o = g.at[p[k]]; if (o && FL.war(s, o.team, me) && (U[u.t].mc !== 5 || k === p.length - 1)) { trap = o; stop = k - 1; while (stop > 0 && g.at[p[stop]] && g.at[p[stop]] !== u) stop--; break; } }
    p = p.slice(0, stop + 1); const b0 = u.boat, to = p[stop], left = FL.bAt(s, u.i); g.at[u.i] = null; u.i = to; g.at[to] = u; u.mv = 1; u.boat = FL.isSea(s, to) && (U[u.t].mc < 3 || U[u.t].mc === 4) ? 1 : 0; g.vis = [];
    if (left && left.s === me) left.s = -1; if (p.length > 1) ev.push({ e: 'move', u: u.id, path: p, b0, b1: u.boat }); if (trap) ev.push({ e: 'trap', u: u.id, i: to }); take(s, u, ev);
  } else if (a.k === 'hit') {
    const v = FL.unit(s, a.v); if (!can(s, u) || !v || !FL.targets(s, u).includes(v)) return null; const f = FL.fight(s, u, v), l0 = level(u), l1 = level(v); u.dn = u.mv = 1; if (U[u.t].sub) u.shown = 1; v.hp -= f.n; g.vis = [];
    ev.push({ e: 'hit', a: u.id, b: v.id, ai: u.i, bi: v.i, n: f.n, t: u.t }); charge(s, me, f.n); charge(s, v.team, f.n); u.xp += f.n + (f.kill ? 3 : 0);
    if (f.kill) gone(s, v, ev, me); else if (f.back) { u.hp -= f.back; ev.push({ e: 'hit', a: v.id, b: u.id, ai: v.i, bi: u.i, n: f.back, t: v.t, back: 1 }); charge(s, me, f.back); charge(s, v.team, f.back); v.xp += f.back + (u.hp <= 0 ? 3 : 0); if (u.hp <= 0) gone(s, u, ev, v.team); }
    if (u.hp > 0 && level(u) > l0) ev.push({ e: 'medal', u: u.id, i: u.i, l: level(u) }); if (v.hp > 0 && level(v) > l1) ev.push({ e: 'medal', u: v.id, i: v.i, l: level(v) });
    const n = s.teams.length; s.mood[v.team * n + me] = Math.max(-100, s.mood[v.team * n + me] - 4);
  } else if (a.k === 'buy') {
    const b = FL.bAt(s, a.at); if (!b || b.o !== me || b.used || g.at[a.at] || !FL.shop(s, me, b).includes(a.t) || te.money < FL.price(s, me, a.t) || s.units.filter(u => u.team === me).length >= s.opt.cap) return null;
    te.money -= FL.price(s, me, a.t); b.used = 1; const v = add(s, a.t, me, a.at); v.mv = v.dn = 1; if (te.tech.school) v.xp = 8; g.at[a.at] = v; g.vis = []; te.made++; ev.push({ e: 'buy', u: v.id, i: a.at, t: a.t, team: me });
  } else if (a.k === 'tech') {
    const t = TECH[a.t]; if (!s.opt.tech || !t || te.tech[a.t] || (t.need && !te.tech[t.need]) || te.money < FL.techPrice(s, me, a.t)) return null; te.money -= FL.techPrice(s, me, a.t); te.tech[a.t] = 1; g.vis = []; ev.push({ e: 'tech', t: a.t, team: me });
  } else if (a.k === 'bridge') { if (!can(s, u) || u.dn || !U[u.t].fix || s.t[a.at] !== 'r' || FL.dist(s, u.i, a.at) !== 1) return null; s.t = s.t.slice(0, a.at) + '=' + s.t.slice(a.at + 1); costs(s); u.mv = u.dn = 1; ev.push({ e: 'bridge', i: a.at, u: u.id }); }
  else if (a.k === 'dig') { if (!can(s, u) || u.dn || !U[u.t].fix || u.boat || s.f[u.i] || FL.bAt(s, u.i) || s.t[u.i] === 'r' || s.t[u.i] === '=') return null; s.f = Object.assign({}, s.f, { [u.i]: 1 }); u.mv = u.dn = 1; ev.push({ e: 'dig', i: u.i, u: u.id }); }
  else if (a.k === 'fix') { const L = can(s, u) && !u.dn && U[u.t].fix ? FL.fixable(s, u) : []; if (!L.length) return null; for (const v of L) { const n = Math.min(3, 10 - v.hp); v.hp += n; ev.push({ e: 'heal', u: v.id, i: v.i, n }); } u.mv = u.dn = 1; }
  else if (a.k === 'power') {
    if (!te.gen || te.charge < FL.power(te)) return null; te.charge = 0; te.used++; ev.push({ e: 'power', team: me, gen: te.gen }); const foes = s.units.filter(v => FL.war(s, v.team, me) && FL.sees(s, me, v));
    if (te.gen === 'rosa') for (const v of s.units) { if (v.team === me && v.hp < 10) { const n = Math.min(3, 10 - v.hp); v.hp += n; ev.push({ e: 'heal', u: v.id, i: v.i, n }); } }
    if (te.gen === 'otto') te.rush = 1; if (te.gen === 'ada') s.teams.forEach((t, i) => { if (!t.out && FL.war(s, i, me)) t.slow = 1; });
    if (te.gen === 'kit') foes.sort((x, y) => U[y.t].cost * y.hp - U[x.t].cost * x.hp).slice(0, 3).forEach(v => hurt(s, v, 2, ev));
    if (te.gen === 'marlow') for (const v of foes) { let wet = 0; FL.around(s, v.i, 2, j => { if (T[s.t[j]].sea || s.t[j] === 'r') wet = 1; }); if (wet) hurt(s, v, 2, ev); }
    if (te.gen === 'nia') for (const v of s.units) if (v.team === me && U[v.t].mc === 0 && v.id !== undefined) v.mv = v.dn = 0;
  } else if (a.k === 'truce' || a.k === 'war') {
    const n = s.teams.length, o = s.teams[a.to]; if (!o || o.out || a.to === me || FL.friends(s, a.to, me)) return null; const v = a.k === 'truce' ? 1 : 0; if (s.rel[me * n + a.to] === v) return null; s.rel[me * n + a.to] = s.rel[a.to * n + me] = v;
    if (!v) { s.mood[a.to * n + me] = -60; for (let i = 0; i < n; i++) if (i !== me && i !== a.to) s.mood[i * n + me] -= 20; } ev.push({ e: a.k, team: me, to: a.to });
  } else if (a.k === 'gift') { const n = s.teams.length; if (te.money < a.n || !(a.n > 0) || !s.teams[a.to] || s.teams[a.to].out || a.to === me) return null; te.money -= a.n; s.teams[a.to].money += a.n; s.mood[a.to * n + me] = Math.min(100, s.mood[a.to * n + me] + a.n / 10); ev.push({ e: 'gift', team: me, to: a.to, n: a.n }); }
  else if (a.k === 'ask') { const o = s.teams[a.to]; if (!o || o.out || FL.war(s, me, a.to) || !s.teams[a.on] || s.teams[a.on].out) return null; o.hunt = a.on; o.hunts = s.round + 5; ev.push({ e: 'ask', team: me, to: a.to, on: a.on }); } // a friend goes for the same enemy for 5 rounds
  else if (a.k === 'end') { te.rush = te.slow = 0; next(s, ev); }
  else return null;
  check(s, ev); return ev;
};
FL.fixable = (s, u) => { const L = []; for (let d = 0; d < 6; d++) { const j = s.g.nb[u.i * 6 + d], v = j < 0 ? null : s.g.at[j]; if (v && FL.friends(s, v.team, u.team) && v.hp < 10) L.push(v); } return L; };

function next(s, ev) {
  let k = s.turn; do { k++; if (k >= s.teams.length) { k = 0; s.round++; ev.push({ e: 'round', n: s.round }); weather(s, ev); note(s); waves(s, ev); } } while (s.teams[k].out); s.turn = k; ev.push({ e: 'turn', team: k }); begin(s, ev);
}
/* fresh enemies that arrive in some missions: [round, field, unit, team, health, xp, tag, stay] */
function waves(s, ev) { for (const q of s.waves || []) if (q[0] === s.round && !s.g.at[q[1]] && !s.teams[q[3]].out) { const u = add(s, q[2], q[3], q[1]); s.g.at[u.i] = u; s.g.vis = []; ev.push({ e: 'buy', u: u.id, i: u.i, t: u.t, team: u.team, wave: 1 }); } }
function weather(s, ev) {
  if (!s.wx.on || --s.wx.left > 0) return; s.wx.now = s.wx.next; const r = FL.rnd(s); s.wx.next = s.wx.now !== 'sun' ? 'sun' : r < .4 ? 'rain' : r < .7 ? 'mist' : 'storm'; s.wx.left = s.wx.now === 'sun' ? 3 : 2; costs(s); s.g.vis = []; ev.push({ e: 'wx', now: s.wx.now });
}
function begin(s, ev, first) {
  const me = s.turn, te = s.teams[me];
  for (const b of s.b) if (b.s === me) { const u = s.g.at[b.i]; b.s = -1; if (u && u.team === me && b.o >= 0 && b.o !== me) { const was = b.o; knock(s, was, ev, 'hq'); b.o = me; b.k = 'city'; ev.push({ e: 'take', i: b.i, team: me, was, k: 'hq' }); } }
  const sup = FL.supply(s, me), pay = first ? 0 : FL.income(s, me); te.money += pay; if (pay) ev.push({ e: 'pay', team: me, n: pay }); for (const b of s.b) if (b.o === me) b.used = 0;
  for (const u of s.units) if (u.team === me) {
    const K = U[u.t], b = FL.bAt(s, u.i), home = b && b.o >= 0 && FL.friends(s, b.o, me) && (K.mc === 5 ? b.k === 'airport' : K.mc === 6 ? b.k === 'harbor' : b.k !== 'radar'), reg = s.g.reg[u.i], ours = reg >= 0 && s.b[reg].o >= 0 && FL.friends(s, s.b[reg].o, me);
    u.mv = u.dn = u.shown = 0; u.cut = K.mc < 5 && !u.boat && !sup[u.i] ? 1 : 0; if (first) continue;
    let n = home ? 3 + (te.gen === 'rosa' ? 1 : 0) : ours && K.mc < 5 && !u.cut ? 1 : 0; if (n && te.tech.doctor) n++; if (level(u) === 3) n++; if (u.cut) n = 0;
    n = Math.min(n, 10 - u.hp); if (n > 0) { u.hp += n; ev.push({ e: 'heal', u: u.id, i: u.i, n }); } if (u.cut) hurt(s, u, 1, ev);
  }
  s.g.vis = [];
}

/* ---------- who has won? goals (missions): win and lose are lists of small conditions ---------- */
FL.met = (s, c) => {
  if (c.k === 'take') return c.at.every(i => { const b = FL.bAt(s, i); return b && b.o >= 0 && FL.friends(s, b.o, 0); });
  if (c.k === 'kill') return !s.units.some(u => !FL.friends(s, u.team, 0) && (!c.tag || u.tag === c.tag));
  if (c.k === 'hold') return s.round > c.n; if (c.k === 'out') return !!s.teams[c.team].out; if (c.k === 'reach') return s.units.some(u => u.tag === c.tag && c.at.includes(u.i));
  if (c.k === 'lost') return !s.units.some(u => u.tag === c.tag); if (c.k === 'late') return s.round > c.n;
  if (c.k === 'gone') return c.at.some(i => { const b = FL.bAt(s, i); return b && b.o >= 0 && FL.war(s, b.o, 0); }); if (c.k === 'own') return FL.cities(s, 0) >= c.n; return false;
};
function check(s, ev) {
  if (s.over) return; const live = s.teams.filter(t => !t.out);
  for (const t of live) { if (s.units.some(u => u.team === t.id) || (s.waves || []).some(q => q[3] === t.id && q[0] > s.round)) continue; if (!s.b.some(b => b.o === t.id && B[b.k].make)) knock(s, t.id, ev, 'gone'); }
  if (s.opt.quit && !s.goals && s.round > 6) for (const t of live) if (t.ai && !t.out && t.id === s.turn) { const mine = FL.army(s, t.id) + 300 * FL.cities(s, t.id), best = Math.max(...live.filter(o => FL.war(s, o.id, t.id)).map(o => FL.army(s, o.id) + 300 * FL.cities(s, o.id)), 0); if (mine < best * .14) knock(s, t.id, ev, 'quit'); }
  const end = (side, why) => { s.over = { side, why, round: s.round }; note(s); ev.push({ e: 'over', side, why }); };
  if (s.goals) { if (s.teams[0].out) return end(-1, 'out'); for (const c of s.goals.lose || []) if (FL.met(s, c)) return end(-1, c.k); if ((s.goals.win || []).length && s.goals.win.every(c => FL.met(s, c))) return end(s.teams[0].side, 'goal'); }
  const sides = new Set(s.teams.filter(t => !t.out).map(t => t.side)); if (sides.size < 2) return end(sides.size ? [...sides][0] : -1, 'last');
  if (!s.goals && s.opt.dom && s.round > 3 && s.b.length > 3) for (const side of sides) { const n = s.b.filter(b => b.k !== 'bunker'), c = n.filter(b => b.o >= 0 && s.teams[b.o].side === side).length; if (c >= n.length * s.opt.dom && s.teams[s.turn].side === side && ev.some(e => e.e === 'turn')) return end(side, 'most'); }
}
root.FL = FL; if (typeof module !== 'undefined') module.exports = FL;
})(typeof self !== 'undefined' ? self : globalThis);
