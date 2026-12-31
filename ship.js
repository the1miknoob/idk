// Run this before you put a new version of the site online:   node ship.js
// It checks that every page has what it needs, counts the version in sw.js up by one, writes sums.json (a fingerprint of every file, so visitors only download
// what changed) and sitemap.xml (the list for search engines). "node ship.js check" only checks. "node ship.js v40" uses that version.
// Forgot it? Everything still works, visitors just download a bit more. But count VERSION in sw.js up yourself then.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = __dirname + '/', read = f => fs.readFileSync(root + f, 'utf8'), there = f => fs.existsSync(root + f), what = process.argv[2] || '';
const box = {}; new Function('self', read('site.js'))(box);
const { PAGES, GAMES, KINDS, NEW, SHELVES } = box.SITE, slug = a => a.replace(/\/$/, '').split('/').pop() || 'home', all = PAGES.map(p => p[2]);
const wrong = [], maybe = [], say = (ok, list, text) => { if (!ok) list.push(text); };

// ---------- does every page have what it needs? ----------
say(new Set(all).size === all.length, wrong, 'PAGES has the same address twice');
for (const p of PAGES) {
  const [emoji, name, a, words, kind, color, line] = p, s = slug(a);
  say(p.length === 7 && [emoji, name, words, color, line].every(x => typeof x === 'string' && x) && ['app', 'game', 'home'].includes(kind) && /^#[0-9a-f]{6}$/i.test(color), wrong, `PAGES: the line of "${name || a}" needs [emoji, name, address, search words, kind, #color, a line about it]`);
  say(there(a + 'index.html'), wrong, `${a} has no index.html`); say(there(`icons/${s}.svg`), wrong, `${name} has no icon (icons/${s}.svg)`);
  if (kind !== 'home' && !['games/', 'games/trophies/'].includes(a)) { say(there(`previews/${s}.webp`), wrong, `${name} has no picture (previews/${s}.webp)`); say(there(`share/${s}.jpg`), maybe, `${name} has no picture for shared links (share/${s}.jpg)`); }
  if (kind === 'game') say(GAMES.some(g => g.page === a), wrong, `${name} is a game, but it has no line in GAMES`);
}
for (const g of GAMES) { say(all.includes(g.page), wrong, `GAMES: ${g.page} isn't in PAGES`); say(Array.isArray(g.tags) && g.tags.length && g.tags.every(t => KINDS[t]), wrong, `GAMES: ${g.id} needs tags from KINDS (${Object.keys(KINDS).join(', ')})`); say(!!g.id, wrong, `GAMES: ${g.page} has no id`); }
for (const a of [...NEW, ...SHELVES.flatMap(s => s.pages || [])]) say(all.includes(a), wrong, `NEW or SHELVES has "${a}", but PAGES doesn't`);
say(NEW.length <= 8, maybe, `NEW has ${NEW.length} pages, only the first 8 count`);
for (const d of ['', 'games/']) for (const f of fs.readdirSync(root + (d || '.'), { withFileTypes: true })) if (f.isDirectory() && there(d + f.name + '/index.html') && !all.includes(d + f.name + '/') && f.name !== 'chess-vs-tanks') maybe.push(`${d + f.name}/ isn't in PAGES, so nobody finds it`);
for (const [, a] of read('games/goals.js').matchAll(/^\s*\['((?:games\/|[a-z0-9-]+\/)[^'#]*)/gm)) say(all.includes(a), wrong, `goals.js has a goal for ${a}, but that page isn't in PAGES`);
// files that scripts load themselves have to be in FILES in sw.js, or the page won't work offline
const sw = read('sw.js'), files = new Function(sw.slice(sw.indexOf('const FILES'), sw.indexOf('// The parts every page needs')) + 'return { FILES, ONLY };')();
for (const [a, list] of [...Object.entries(files.FILES), ...Object.entries(files.ONLY)]) { say(all.includes(a), wrong, `sw.js: FILES has ${a}, but that page isn't in PAGES`); for (const f of list) say(there(path.join(a, f)), wrong, `sw.js: ${a} has no file ${f}`); }
for (const a of all) if (a && there(a + 'index.html') && !files.ONLY[a]) {
  const html = read(a + 'index.html'), code = [html, ...fs.readdirSync(root + a).filter(f => f.endsWith('.js')).map(f => read(a + f))].join('\n');
  for (const [, n] of code.matchAll(/indexedDB\.open\((?:'([\w-]+)')?/g)) { const name = n || (/\bKEY = '([\w-]+)'/.exec(code) || [])[1]; if (name && !new RegExp(`\\[[^\\]]*'${name}'[^\\]]*\\], '`).test(read('data.js'))) wrong.push(`${a} keeps a database "${name}": give it a line in GROUPS in data.js, or "Delete everything" forgets it`); }
  for (const [, f] of code.matchAll(/(?:new (?:Shared)?Worker\(|importScripts\(|fetch\(|import\()\s*(?:new URL\(\s*)?["'`]([\w./-]+\.(?:js|json|txt|csv|bin|wasm))["'`]/g)) if (there(path.join(a, f)) && !html.includes(`src="${f}"`) && !(files.FILES[a] || []).includes(f)) maybe.push(`${a} loads ${f} from a script: add it to FILES in sw.js, or it won't work offline`);
}
// is there a file that no page names and no list has? Then a script loads it, and "Save everything for offline" doesn't know about it
const known = new Set([...all.flatMap(a => there(a + 'index.html') ? [...read(a + 'index.html').matchAll(/\b(?:src|href)\s*=\s*["']?([^"'\s<>#?]+)/g)].map(m => path.join(a, m[1])) : []), ...Object.entries(files.FILES).flatMap(([a, list]) => list.map(f => path.join(a, f)))]);
for (const a of all) if (a && !files.ONLY[a]) (function walk(d) {
  for (const f of fs.readdirSync(root + d, { withFileTypes: true })) if (f.isDirectory()) { if (!there(d + f.name + '/index.html')) walk(d + f.name + '/'); }
    else if (/\.(js|json|css|wasm|html)$/.test(f.name) && f.name !== 'index.html' && !known.has(d + f.name)) maybe.push(`${d + f.name}: no page and no list has this file. If a script loads it, add it to FILES in sw.js, or it won't work offline`);
})(a);
// does every link and picture in the pages lead somewhere?
for (const a of all) if (there(a + 'index.html')) for (const [, kind, u] of read(a + 'index.html').replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').matchAll(/\s(href|src|data-heart)="([^"$#{]*)(?:#[^"]*)?"/g)) {
  const f = u.split('?')[0], to = path.join(a, f); if (!f || /^([a-z]+:|\/\/)/i.test(f)) continue;
  if (kind === 'data-heart') say(all.includes(f), wrong, `${a || 'The home page'} has a heart for ${f}, but that page isn't in PAGES`); else say(there(/\/$|^\.$/.test(to) ? path.join(to, 'index.html') : to), wrong, `${a || 'The home page'} points to ${f}, but there's nothing there`);
}
// can the browser read every script? (a missing comma would stop a whole page. Scripts inside the pages count too)
const vm = require('vm'), scripts = (d = '') => fs.readdirSync(root + (d || '.'), { withFileTypes: true }).flatMap(f => f.isDirectory() ? (/^(\.|node_modules|uv$|scramjet$|epoxy$)/.test(f.name) ? [] : scripts(d + f.name + '/')) : /\.(js|html)$/.test(f.name) ? [d + f.name] : []);
for (const f of scripts()) {
  const text = read(f), parts = f.endsWith('.js') ? [text] : [...text.matchAll(/<script(?![^>]*\b(?:src|type)=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const t of parts) if (!/^\s*(import|export)\s/m.test(t)) try { new vm.Script(t, { filename: f }); } catch (err) { wrong.push(`${f} can't be read: ${err.message} (${String(err.stack).split('\n')[0].replace(root, '')})`); }
}
if (maybe.length) console.log('Have a look:\n  · ' + [...new Set(maybe)].join('\n  · '));
if (wrong.length) { console.log('Fix this first:\n  ✕ ' + wrong.join('\n  ✕ ')); process.exit(1); }
console.log(`${PAGES.length} pages, ${GAMES.length} games, ${NEW.length} new: all there.`);
if (what === 'check') process.exit(0);

// ---------- the next version ----------
const now = /^const VERSION = 'v(\d+)'/m.exec(sw)[1], v = /^v\d+$/.test(what) ? what : 'v' + (+now + 1);
fs.writeFileSync(root + 'sw.js', sw.replace(/^const VERSION = 'v\d+'/m, `const VERSION = '${v}'`));
const sums = {}, skip = /^(share|screenshots|docs|\.git|browser\/(uv|scramjet|epoxy))(\/|$)|(^|\/)(README\.md|LICENSE.*|OFL.*|sums\.json|ship\.js|sw\.js)$/;
(function walk(dir) {
  for (const f of fs.readdirSync(root + (dir || '.'), { withFileTypes: true })) {
    const p = dir + f.name; if (skip.test(p) || f.name[0] === '.') continue;
    if (f.isDirectory()) walk(p + '/'); else if (/\.(html|js|mjs|css|json|svg|webp|png|jpe?g|woff2|wasm|webmanifest|mp3|ogg)$/.test(p)) sums[p.replace(/(^|\/)index\.html$/, '$1') || './'] = crypto.createHash('sha1').update(fs.readFileSync(root + p)).digest('hex').slice(0, 10);
  }
})('');
fs.writeFileSync(root + 'sums.json', JSON.stringify({ v, files: sums }).replace(/,/g, ',\n') + '\n');
fs.writeFileSync(root + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(a => `  <url><loc>https://the1miknoob.github.io/idk/${a}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Version ${v} is ready: sw.js, sums.json (${Object.keys(sums).length} files) and sitemap.xml are written.`);
