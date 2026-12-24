/*global UVServiceWorker,__uv$config,$scramjetLoadWorker*/
// The Browser's proxy worker: every page opened in the Browser (addresses under go/) is fetched through the proxy here.
// Two proxy engines live side by side: Scramjet (go/sj/…, the default, best for big modern sites) and Ultraviolet (go/…).
importScripts('uv/uv.bundle.js');
importScripts('uv/uv.config.js');
importScripts(__uv$config.sw);
importScripts('scramjet/scramjet.all.js');

const uv = new UVServiceWorker();
// Scramjet's worker opens its database without creating the tables in it, and if it gets there first the page
// can't save Scramjet's settings. So open it the right way first (database requests run in order).
const SJ_TABLES = ['config', 'cookies', 'redirectTrackers', 'referrerPolicies', 'publicSuffixList'];
try {
  const req = indexedDB.open('$scramjet', 1);
  req.onupgradeneeded = () => { for (const t of SJ_TABLES) if (!req.result.objectStoreNames.contains(t)) req.result.createObjectStore(t); };
  req.onsuccess = () => req.result.close();
} catch (e) {}
const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
const HERE = new URL('./', location).href;                 // …/browser/
const SCRAMJET = [HERE + 'go/sj/', HERE + 'scramjet/'];    // Scramjet's pages and its own files

const VERSION = 3;   // ✏️ bump this when this file changes, so the Browser page waits for the new copy

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.browser === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION);   // the page checks it's talking to this copy
  // "Clear cookies and site data" in the Browser's settings: forget the cookies Scramjet keeps in memory too
  if (d.browser === 'clear-cookies') scramjet.cookieStore = new scramjet.cookieStore.constructor();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const text = t => JSON.stringify(t).replace(/</g, '\\u003c');
const oops = (err, url) => new Response(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Error</title></head><body>
  <h1 id="errorTitle">The proxy couldn't load this page</h1><p id="fetchedURL"></p><textarea id="errorTrace"></textarea>
  <script>errorTrace.value = ${text(String((err && err.stack) || err))}; fetchedURL.textContent = ${text(url)};</script></body></html>`,
  { status: 500, headers: { 'content-type': 'text/html; charset=utf-8' } });

// The proxy engines rewrite a page's code so it can't touch this site's own saved data (your notes, scores…), but only for
// normal web pages (text/html, in a tab or a frame). Everything else a site can send as a page (SVG, XHTML, XML, a page inside
// <object>, a page with no type…) comes through as it is, and would run as part of this site. So those are shown without
// any code or outside connections. Pictures, videos and plain text can't run code: they only get "nosniff".
const PLAIN = /^(image\/(?!svg)|video\/|audio\/|text\/plain|text\/css|application\/(pdf|json|octet-stream|zip)\b)/i;
function guard(req, res) {
  const as = req.destination, page = req.mode === 'navigate' || /^(document|iframe|frame|object|embed|fencedframe)$/.test(as);
  if (!page || !res || res.type === 'error' || res.type === 'opaqueredirect') return res;
  const type = res.headers.get('content-type') || '';
  if ((as === 'document' || as === 'iframe') && type.startsWith('text/html')) return res;   // (the very same check the engines make before rewriting)
  const headers = new Headers(res.headers);
  headers.set('x-content-type-options', 'nosniff');
  if (!type) headers.set('content-type', 'text/plain; charset=utf-8');
  else if (!PLAIN.test(type)) headers.set('content-security-policy', "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:");
  return new Response([101, 204, 205, 304].includes(res.status) ? null : res.body, { status: res.status, statusText: res.statusText, headers });
}

self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (SCRAMJET.some(p => url.startsWith(p))) {
    e.respondWith((async () => {
      try {
        await scramjet.loadConfig();   // the Browser page saves Scramjet's settings before it opens anything
        if (!scramjet.config) throw new Error('Scramjet isn\'t set up yet: open the Browser page first.');
        if (scramjet.route(e)) return guard(e.request, await scramjet.fetch(e));
        return fetch(e.request);
      } catch (err) {
        console.error('Scramjet:', err);
        return oops(err, url);
      }
    })());
    return;
  }
  e.respondWith(uv.route(e) ? uv.fetch(e).then(res => guard(e.request, res)) : fetch(e.request));
});
