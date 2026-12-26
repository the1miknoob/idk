'use strict';
// Runs what lang.js has read. Every value goes through get, put and method below, with short lists of what's
// allowed: a program can't climb out (no constructor, no prototypes), can't fill the memory, can't run for ever.
const Exec = (() => {
  const { Oops } = typeof Lang === 'undefined' ? require('./lang.js') : Lang;
  const HOLE = { early: 1 }, MAXTEXT = 1e5, MAXLIST = 2e4;
  const bare = o => Object.freeze(Object.assign(Object.create(null), o)), has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const fnName = new WeakMap(), isThing = v => (typeof v === 'object' && v !== null) || typeof v === 'function';
  const num = v => typeof v === 'number' ? v : isThing(v) ? NaN : Number(v);
  const kindOf = v => v === undefined ? 'nothing (undefined)' : v === null ? 'nothing (null)' : Array.isArray(v) ? 'a list' : { number: 'a number', string: 'a text', boolean: 'true or false', function: 'a command' }[typeof v] || 'an object';
  let line = 0, mem = 0, maxMem = 4e6;      // mem: how many places in lists a program has used so far
  const list = a => { mem += a.length; if (a.length > MAXLIST || mem > maxMem) throw new Oops('toobig', line, { what: 'list' }); return a; };
  const long = s => { if (s.length > MAXTEXT) throw new Oops('toobig', line, { what: 'text' }); return s; };
  /** How a value looks in the box of variables and in say(). */
  function show(v, deep = 0) {
    if (typeof v === 'string') return deep ? "'" + (v.length > 40 ? v.slice(0, 39) + '…' : v) + "'" : v;
    if (typeof v === 'number') return deep ? String(+v.toFixed(3)) : String(v);
    if (typeof v === 'function') return (fnName.get(v) || 'command') + '()';
    if (v === null || typeof v !== 'object') return String(v);
    if (deep > 3) return '…';
    const max = deep ? 8 : 40;
    if (Array.isArray(v)) return '[' + v.slice(0, max).map(x => show(x, deep + 1)).join(', ') + (v.length > max ? ', …' : '') + ']';
    const ks = Object.keys(v); return '{' + ks.slice(0, max).map(k => k + ': ' + show(v[k], deep + 1)).join(', ') + (ks.length > max ? ', …' : '') + '}';
  }
  function str(v, d = 0, by = ',') {      // like JavaScript: lists turn into 1,2,3
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) { let s = ''; if (d > 4) return s; for (let i = 0; i < v.length; i++) { if (i) s += by; if (v[i] !== null && v[i] !== undefined) s += str(v[i], d + 1); long(s); } return s; }
    return isThing(v) ? show(v) : String(v);
  }
  const less = (a, b) => typeof a === 'string' && typeof b === 'string' ? a < b : num(a) < num(b);
  const same = (a, b) => isThing(a) || isThing(b) ? a === b : a == b;   // eslint-disable-line eqeqeq
  const OP = {
    '+': (a, b) => typeof a === 'number' && typeof b === 'number' ? a + b : isThing(a) || isThing(b) || typeof a === 'string' || typeof b === 'string' ? long(str(a) + str(b)) : num(a) + num(b),
    '-': (a, b) => num(a) - num(b), '*': (a, b) => num(a) * num(b), '/': (a, b) => num(a) / num(b), '%': (a, b) => num(a) % num(b), '**': (a, b) => num(a) ** num(b),
    '===': (a, b) => a === b, '!==': (a, b) => a !== b, '==': same, '!=': (a, b) => !same(a, b),
    '<': less, '>': (a, b) => less(b, a), '<=': (a, b) => typeof a === 'string' && typeof b === 'string' ? a <= b : num(a) <= num(b), '>=': (a, b) => typeof a === 'string' && typeof b === 'string' ? a >= b : num(a) >= num(b),
  };

  function load(ast, host, hook = {}) {
    const rt = { steps: 0, max: hook.max || 2e5, end: Infinity, depth: 0, ret: undefined };
    mem = 0; maxMem = hook.maxMem || 4e6;
    const beat = (l, its) => {
      if (++rt.steps > rt.max && (its > 200 || rt.steps > rt.max * 1.5)) throw new Oops('endless', l);
      if (!(rt.steps & 255) && performance.now() > rt.end) throw new Oops('endless', l, { slow: true });
    };
    const call = (f, args) => { if (typeof f !== 'function') throw new Oops('needfn', line, { got: kindOf(f) }); return f(...args); };

    // ---- lists, texts and numbers: what they can do ----
    const ARR = {
      push: (a, v) => { if (a.length + v.length > MAXLIST) throw new Oops('toobig', line, { what: 'list' }); return a.push(...v); }, unshift: (a, v) => { if (a.length + v.length > MAXLIST) throw new Oops('toobig', line, { what: 'list' }); return a.unshift(...v); },
      pop: a => a.pop(), shift: a => a.shift(), slice: (a, [s, e]) => list(a.slice(s, e)), splice: (a, v) => list(a.splice(...v)), reverse: a => a.reverse(), fill: (a, [v, s, e]) => a.fill(v, s, e),
      indexOf: (a, [v]) => a.indexOf(v), lastIndexOf: (a, [v]) => a.lastIndexOf(v), includes: (a, [v]) => a.includes(v), at: (a, [i]) => a.at(i), concat: (a, v) => list(a.concat(...v)), flat: a => list(a.flat()),
      join: (a, [s = ',']) => str(a, 0, str(s)), map: (a, [f]) => list(a.map((v, i) => call(f, [v, i, a]))), filter: (a, [f]) => list(a.filter((v, i) => call(f, [v, i, a]))), forEach: (a, [f]) => a.forEach((v, i) => { call(f, [v, i, a]); }),
      find: (a, [f]) => a.find((v, i) => call(f, [v, i, a])), findIndex: (a, [f]) => a.findIndex((v, i) => call(f, [v, i, a])), some: (a, [f]) => a.some((v, i) => call(f, [v, i, a])), every: (a, [f]) => a.every((v, i) => call(f, [v, i, a])),
      reduce: (a, v) => { if (v.length < 2) { if (!a.length) return undefined; let r = a[0]; for (let i = 1; i < a.length; i++) r = call(v[0], [r, a[i], i, a]); return r; } return a.reduce((r, x, i) => call(v[0], [r, x, i, a]), v[1]); },
      sort: (a, [f]) => f === undefined ? a.sort((x, y) => { const p = str(x), q = str(y); return p < q ? -1 : p > q ? 1 : 0; }) : a.sort((x, y) => num(call(f, [x, y])) || 0),
    };
    const STR = {
      toUpperCase: s => s.toUpperCase(), toLowerCase: s => s.toLowerCase(), trim: s => s.trim(), includes: (s, [x]) => s.includes(str(x)), startsWith: (s, [x]) => s.startsWith(str(x)), endsWith: (s, [x]) => s.endsWith(str(x)),
      indexOf: (s, [x]) => s.indexOf(str(x)), slice: (s, [a, b]) => s.slice(a, b), substring: (s, [a, b]) => s.substring(a, b), charAt: (s, [i]) => s.charAt(i), charCodeAt: (s, [i]) => s.charCodeAt(i), at: (s, [i]) => s.at(i),
      split: (s, [x]) => list(x === undefined ? [s] : s.split(str(x))), repeat: (s, [n]) => { n = Math.floor(num(n)); if (!(n >= 0)) n = 0; if (s.length * n > MAXTEXT) throw new Oops('toobig', line, { what: 'text' }); return s.repeat(n); },
      padStart: (s, [n, x]) => s.padStart(Math.min(MAXTEXT, num(n)), x === undefined ? ' ' : str(x)), padEnd: (s, [n, x]) => s.padEnd(Math.min(MAXTEXT, num(n)), x === undefined ? ' ' : str(x)),
      replace: (s, [a, b]) => { const i = s.indexOf(str(a)); return i < 0 ? s : long(s.slice(0, i) + str(b) + s.slice(i + str(a).length)); }, replaceAll: (s, [a, b]) => str(s.split(str(a)), 0, str(b)),
    };
    const NUM = { toFixed: (n, [d]) => n.toFixed(Math.max(0, Math.min(20, num(d) || 0))), toString: n => String(n) };
    const table = o => Array.isArray(o) ? ARR : typeof o === 'string' ? STR : typeof o === 'number' ? NUM : null;
    const isKey = k => typeof k === 'number' || typeof k === 'string' && /^\d+$/.test(k);

    function get(o, k, l, n) {
      if (o === undefined || o === null) throw new Oops('nothing', l, { s: n.o.s, e: n.o.e, key: show(k), is: String(o) });
      if (Array.isArray(o) || typeof o === 'string') { if (k === 'length') return o.length; if (isKey(k)) return o[k]; }
      else if (typeof o === 'object') { if (has(o, k)) return o[k]; if (Object.isFrozen(o)) throw new Oops('noprop', l, { k: str(k), s: n.o.s, e: n.o.e, names: Object.keys(o) }); return undefined; }
      const t = table(o); if (t && has(t, k)) throw new Oops('brackets', l, { name: str(k) });
      throw new Oops('noprop', l, { k: str(k), of: kindOf(o), s: n.o.s, e: n.o.e, names: t ? [...Object.keys(t), 'length'] : [] });
    }
    function put(o, k, v, l, n) {
      if (o === undefined || o === null) throw new Oops('nothing', l, { s: n.o.s, e: n.o.e, key: show(k), is: String(o) });
      if (Array.isArray(o)) {
        if (k === 'length' && v >= 0 && v <= o.length) return o.length = Math.floor(v);
        if (!isKey(k) || k < 0 || k % 1) throw new Oops('badindex', l, { k: show(k) }); if (k >= MAXLIST) throw new Oops('toobig', l, { what: 'list' });
        return o[k] = v;
      }
      if (typeof o !== 'object' || Object.isFrozen(o)) throw new Oops('locked', l, { name: '', s: n.s, e: n.e });
      if (!has(o, k) && ++mem > maxMem) throw new Oops('toobig', l, { what: 'object' });
      return o[k] = v;
    }
    function method(o, k, args, l, n) {
      line = l; const t = table(o);
      if (t) { if (has(t, k)) return t[k](o, args); throw new Oops('noprop', l, { k: str(k), of: kindOf(o), s: n.o.s, e: n.o.e, names: Object.keys(t), call: true }); }
      const f = get(o, k, l, n); if (typeof f !== 'function') throw new Oops('notfn', l, { s: n.s, e: n.e, is: kindOf(f) });
      return f(...args);
    }

    // ---- where the names live ----
    const scope = (up, real = true) => ({ up, names: new Map(), size: 1, real });
    const look = (sc, name) => { let hops = 0; for (let s = sc; s; s = s.up) { const v = s.names.get(name); if (v) return { hops, v }; if (s.real) hops++; } return null; };
    const fresh = (s, up) => { const e = new Array(s.size); e[0] = up; for (let i = 1; i < s.size; i++) e[i] = HOLE; return e; };
    const all = sc => { const out = Object.keys(host); for (let s = sc; s; s = s.up) out.push(...s.names.keys()); return out; };
    function declare(s, name, kind, l) {
      const old = s.names.get(name); if (old) { if (kind === 'var' && old.kind === 'var') return; throw new Oops(kind === 'def' && old.kind === 'def' ? 'twicefn' : 'twice', l, { name, first: old.l }); }
      s.names.set(name, { i: s.size++, kind, l });
    }
    function slot(to, sc) {
      const r = look(sc, to.v), name = to.v; if (!r) throw new Oops(has(host, name) ? 'locked' : 'nolet', to.l, { name, names: all(sc) });
      if (r.v.kind === 'const') throw new Oops('const', to.l, { name, first: r.v.l });
      const i = r.v.i, h = r.hops, env = e => { for (let k = h; k; k--) e = e[0]; return e; };
      return { get: E(to, sc), set: (e, v) => { env(e)[i] = v; if (hook.set) hook.set(name, v, to.l); return v; } };
    }

    // ---- everything that has a value ----
    const E = (n, sc) => X[n.t](n, sc), key = (n, sc) => n.k ? E(n.k, sc) : () => n.name;
    const many = (as, sc) => {
      const f = as.map(a => E(a.t === 'spread' ? a.v : a, sc)), n = f.length;
      if (as.some(a => a.t === 'spread')) return e => list(as.flatMap((a, i) => { const v = f[i](e); if (a.t !== 'spread') return [v]; if (typeof v === 'string') return [...v]; if (!Array.isArray(v)) throw new Oops('needlist', a.l, { got: kindOf(v) }); return v; }));
      if (n === 0) return () => []; if (n === 1) return e => [f[0](e)]; if (n === 2) return e => [f[0](e), f[1](e)];
      return e => { const out = new Array(n); for (let i = 0; i < n; i++) out[i] = f[i](e); return out; };
    };
    const X = {
      num: n => () => n.v, str: n => () => n.v, lit: n => () => n.v,
      tpl: (n, sc) => { const ps = n.parts.map(q => typeof q === 'string' ? () => q : E(q, sc)); return e => { let s = ''; for (const f of ps) s += str(f(e)); return long(s); }; },
      id(n, sc) {
        const name = n.v, l = n.l, r = look(sc, name);
        if (!r) { if (has(host, name)) { const v = host[name]; return () => v; } throw new Oops('unknown', l, { name, names: all(sc), s: n.s, e: n.e }); }
        const i = r.v.i, h = r.hops, ok = v => { if (v === HOLE) throw new Oops('early', l, { name, first: r.v.l }); return v; };
        return h === 0 ? e => ok(e[i]) : h === 1 ? e => ok(e[0][i]) : h === 2 ? e => ok(e[0][0][i]) : e => { for (let k = h; k; k--) e = e[0]; return ok(e[i]); };
      },
      un: (n, sc) => { const a = E(n.a, sc); return n.op === '!' ? e => !a(e) : n.op === '-' ? e => -num(a(e)) : n.op === '+' ? e => num(a(e)) : e => typeof a(e); },
      bin(n, sc) {
        const a = E(n.a, sc), b = E(n.b, sc), f = OP[n.op];
        return n.op === '&&' ? e => a(e) && b(e) : n.op === '||' ? e => a(e) || b(e) : n.op === '??' ? e => a(e) ?? b(e) : e => { const x = a(e), y = b(e); line = n.l; return f(x, y); };
      },
      cond: (n, sc) => { const c = E(n.c, sc), a = E(n.a, sc), b = E(n.b, sc); return e => c(e) ? a(e) : b(e); },
      arr: (n, sc) => many(n.items, sc),
      newarr: (n, sc) => { const a = many(n.args, sc); return e => { const v = a(e); if (v.length !== 1 || typeof v[0] !== 'number') return v; if (!(v[0] >= 0 && v[0] <= MAXLIST)) throw new Oops('toobig', n.l, { what: 'list' }); return list(new Array(Math.floor(v[0])).fill(undefined)); }; },
      obj: (n, sc) => { const ps = n.props.map(q => [q.key, E(q.v, sc)]); return e => { const o = Object.create(null); for (const [k, f] of ps) o[k] = f(e); return o; }; },
      mem: (n, sc) => { const o = E(n.o, sc), k = key(n, sc), l = n.l; return e => get(o(e), k(e), l, n); },
      set(n, sc) {
        const f = n.op === '=' ? null : OP[n.op.slice(0, -1)], v = E(n.v, sc), l = n.l;
        if (n.to.t === 'mem') { const o = E(n.to.o, sc), k = key(n.to, sc); return e => { const a = o(e), b = k(e), x = v(e); return put(a, b, f ? f(get(a, b, l, n.to), x) : x, l, n.to); }; }
        const s = slot(n.to, sc); return f ? e => { const old = s.get(e); return s.set(e, f(old, v(e))); } : e => s.set(e, v(e));
      },
      up(n, sc) {
        const d = n.op === '++' ? 1 : -1;
        if (n.to.t === 'mem') { const o = E(n.to.o, sc), k = key(n.to, sc); return e => { const a = o(e), b = k(e), v = num(get(a, b, n.l, n.to)); put(a, b, v + d, n.l, n.to); return n.pre ? v + d : v; }; }
        const s = slot(n.to, sc); return e => { const v = num(s.get(e)); s.set(e, v + d); return n.pre ? v + d : v; };
      },
      call(n, sc) {
        const args = many(n.args, sc), l = n.l;
        if (n.f.t === 'mem') { const o = E(n.f.o, sc), k = key(n.f, sc); return e => { const a = o(e), b = k(e); return method(a, b, args(e), l, n.f); }; }
        const f = E(n.f, sc); return e => { const g = f(e), a = args(e); if (typeof g !== 'function') throw new Oops('notfn', l, { s: n.f.s, e: n.f.e, is: kindOf(g), hides: n.f.t === 'id' && has(host, n.f.v) }); line = l; return g(...a); };
      },
      fn: (n, sc) => func(n, sc),
    };
    function func(n, sc) {
      const s = scope(sc); for (const q of n.params) declare(s, q.name, 'param', n.l);
      const defs = n.params.map(q => q.def && E(q.def, s)), count = defs.length, x = n.x && E(n.x, s), go = x ? null : code(n.body, s);
      return env => {
        const f = (...a) => {
          if (++rt.depth > 600) throw new Oops('deep', n.l, { name: n.name }); beat(n.l, 0);
          const e = fresh(s, env); for (let i = 0; i < count; i++) e[i + 1] = a[i] === undefined && defs[i] ? defs[i](e) : a[i];
          if (hook.enter) hook.enter(n, e);
          let v; if (x) v = x(e); else { v = go(e) === 3 ? rt.ret : undefined; rt.ret = undefined; }
          rt.depth--; if (hook.leave) hook.leave(n, v); return v;
        };
        fnName.set(f, n.name || ''); return f;
      };
    }

    // ---- everything that does something. They answer 0 (go on), 1 (break), 2 (continue) or 3 (return) ----
    function code(ls, s) {
      for (const n of ls) if (n.t === 'let') for (const d of n.list) declare(s, d.name, n.kind, d.l); else if (n.t === 'def') declare(s, n.name, 'def', n.l);
      const fns = ls.filter(n => n.t === 'def').map(n => [s.names.get(n.name).i, func(n, s)]), run = ls.filter(n => n.t !== 'def' && n.t !== 'note').map(n => S(n, s)), k = run.length;
      return e => { for (let i = 0; i < fns.length; i++) e[fns[i][0]] = fns[i][1](e); for (let i = 0; i < k; i++) { const r = run[i](e); if (r) return r; } return 0; };
    }
    function block(ls, up) { const s = scope(up, ls.some(n => n.t === 'let' || n.t === 'def')), go = code(ls, s); return s.real ? e => go(fresh(s, e)) : go; }
    const S = (n, sc) => { const f = ST[n.t](n, sc), l = n.l; return hook.line && n.t !== 'block' ? e => { hook.line(l, n); return f(e); } : f; };
    const ST = {
      do: (n, sc) => { const x = E(n.x, sc); return e => { x(e); return 0; }; },
      let: (n, sc) => { const ds = n.list.map(d => [sc.names.get(d.name).i, d.v && E(d.v, sc), d.name, d.l]); return e => { for (const [i, v, name, l] of ds) { e[i] = v ? v(e) : undefined; if (hook.set) hook.set(name, e[i], l, n.kind); } return 0; }; },
      if: (n, sc) => { const c = E(n.c, sc), a = block(n.a, sc), b = n.b && block(n.b, sc); return e => c(e) ? a(e) : b ? b(e) : 0; },
      while: (n, sc) => { const c = E(n.c, sc), b = block(n.body, sc), l = n.l; return e => { let its = 0; while (c(e)) { beat(l, ++its); const r = b(e); if (r === 1) break; if (r === 3) return 3; if (hook.line) hook.line(l, n); } return 0; }; },
      for(n, sc) {
        const own = n.init && n.init.t === 'let', s = scope(sc, !!own); if (own) for (const d of n.init.list) declare(s, d.name, n.init.kind, d.l);
        const init = n.init && (own ? ST.let(n.init, s) : E(n.init, s)), c = n.c ? E(n.c, s) : () => true, up = n.up && E(n.up, s), b = block(n.body, s), l = n.l;
        let copy = false; (typeof Lang === 'undefined' ? require('./lang.js') : Lang).walk(n.body, x => { if (x.t === 'fn' || x.t === 'def') copy = true; });
        return env => { let e = own ? fresh(s, env) : env, its = 0; if (init) init(e); while (c(e)) { beat(l, ++its); const r = b(e); if (r === 1) break; if (r === 3) return 3; if (copy && own) e = e.slice(); if (up) up(e); if (hook.line) hook.line(l, n); } return 0; };
      },
      each(n, sc) {
        const s = scope(sc); declare(s, n.name, 'let', n.l); const x = E(n.x, sc), b = block(n.body, s), l = n.l;
        return env => {
          const v = x(env); if (!Array.isArray(v) && typeof v !== 'string') throw new Oops('needlist', l, { got: kindOf(v) }); let its = 0;
          for (const q of v) { if (its && hook.line) hook.line(l, n); beat(l, ++its); const e = [env, q]; if (hook.set) hook.set(n.name, q, l, 'let'); const r = b(e); if (r === 1) break; if (r === 3) return 3; } return 0;
        };
      },
      block: (n, sc) => block(n.body, sc), break: () => () => 1, continue: () => () => 2,
      return: (n, sc) => { const v = n.v && E(n.v, sc); return e => { rt.ret = v ? v(e) : undefined; return 3; }; },
    };
    const top = scope(null), main = code(ast, top), env = fresh(top, null);
    return {
      rt, start: () => main(env), get: name => { const v = top.names.get(name); return v && env[v.i] !== HOLE ? env[v.i] : undefined; },
      globals: () => [...top.names].filter(([, v]) => env[v.i] !== HOLE && typeof env[v.i] !== 'function').map(([k, v]) => [k, env[v.i]]),
    };
  }
  /** The part of JavaScript that's there in every program. */
  function basics(print) {
    const m = {}; for (const k of 'abs ceil floor round sqrt min max sin cos tan atan2 pow sign hypot trunc'.split(' ')) m[k] = (...a) => Math[k](...a.map(num));
    const arr = v => { if (!Array.isArray(v) && typeof v !== 'string') throw new Oops('needlist', line, { got: kindOf(v) }); return v; }, keys = o => o && typeof o === 'object' ? Object.keys(o) : [];
    return {
      Math: bare({ ...m, PI: Math.PI, random: () => Math.random() }), console: bare({ log: (...a) => { print(a.map(v => show(v)).join(' ')); } }),
      Number: v => num(v), String: v => str(v), Boolean: v => !!v, parseInt: v => parseInt(str(v), 10), parseFloat: v => parseFloat(str(v)), isNaN: v => Number.isNaN(num(v)),
      Object: bare({ keys, values: o => keys(o).map(k => o[k]), entries: o => keys(o).map(k => [k, o[k]]) }),
      Array: bare({ isArray: v => Array.isArray(v), from: (v, f) => { const n = Array.isArray(v) || typeof v === 'string' ? v.length : num(v && typeof v === 'object' ? v.length : 0); if (!(n <= MAXLIST)) throw new Oops('toobig', line, { what: 'list' }); const a = Array.isArray(v) || typeof v === 'string' ? [...arr(v)] : new Array(Math.max(0, Math.floor(n))).fill(undefined); list(a); return f ? a.map((x, i) => f(x, i)) : a; } }),
    };
  }
  const problem = e => e instanceof Oops ? { kind: e.kind, line: e.line, data: e.data } : e instanceof RangeError && /stack|recursion/i.test(e.message) ? { kind: 'deep', line, data: {} } : { kind: 'broken', line, data: { m: String(e && e.message).slice(0, 120) } };
  return { load, rest: () => { mem = 0; }, basics, problem, show, str, num, kindOf, bare, line: () => line };
})();
if (typeof module !== 'undefined') module.exports = Exec;
