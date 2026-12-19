// Service worker template: publish-app.js copies it to the site root and fills the first code line (cache version = hash of this file, the shells and the shared file names).
// Cache-first: the hashed shared files in a/, icons, manifests and the real page shells. Stale-while-revalidate: data.bin / raw.bin and the demo pages; when a newer
// copy lands, the page that asked gets 'thamu-fresh' (it reloads only if nobody touched it). Only public files and encrypted bytes are cached (keys stay in #hash,
// which never reaches a worker). sw.js itself and status.json are never cached here; a new version clears every older cache on activate.
const VERSION = '93db7bd6d1', FIRST = ["d/","o/","h/","g/","k/","p/"], PRE = ["a/fonts-f5ab2b5f73.css","a/fredoka-99d6c78e04.woff2","a/nunito-ba344451ea.woff2","a/fx-39e81d24b4.css","a/fx-9032f47a01.js","a/arcade-621cafd498.js","a/music-a619e30e93.js","icon.svg","icon-192.png"];
const NAME = 'thamu-' + VERSION, ROOT = new URL(self.registration.scope).pathname;
const keep = (r) => r.ok && !r.redirected && r.type === 'basic';   // a redirected response cannot answer a page navigation
const rel = (u) => (u.origin === location.origin && u.pathname.startsWith(ROOT) ? u.pathname.slice(ROOT.length) : null);
const lm = (r) => Date.parse(r.headers.get('last-modified')) || 0;
const same = async (a, b) => { const [x, y] = (await Promise.all([a.clone().arrayBuffer(), b.clone().arrayBuffer()])).map((v) => new Uint8Array(v)); return x.length === y.length && x.every((v, i) => v === y[i]); };
const isFirst = (p) => FIRST.includes(p) || p.startsWith('a/') || /^icon|manifest\.webmanifest$/.test(p);
const isSwr = (p) => /\.bin$/.test(p) || p.startsWith('demo/');

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(PRE.map((p) => ROOT + p)))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('thamu-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

async function first(url) {
  const c = await caches.open(NAME), hit = await c.match(url);
  if (hit) return hit;
  const r = await fetch(url);
  if (keep(r)) await c.put(url, r.clone());
  return r;
}
// Network copy into the cache; newer = there was an older copy and this one is newer (Last-Modified when both have it, else different bytes).
async function refresh(c, url, old) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!keep(r) || (old && (lm(r) && lm(old) ? lm(r) <= lm(old) : await same(r, old)))) return { r, newer: false };
  await c.put(url, r.clone());
  return { r, newer: !!old };
}
// data.bin: the page that fetched it; a demo page itself: the open tabs showing that address (a navigation has no client yet when it starts).
async function tell(e, url) {
  const nav = e.request.mode === 'navigate';   // a navigation's clientId is the page it was opened FROM
  const tabs = async () => (nav ? (await self.clients.matchAll({ type: 'window' })).filter((c) => c.id === e.resultingClientId || c.url.split('#')[0] === url) : [await self.clients.get(e.clientId)]);
  let to = (await tabs()).filter(Boolean);
  if (!to.length) to = (await new Promise((ok) => setTimeout(ok, 1500)).then(tabs)).filter(Boolean);
  for (const c of to) c.postMessage('thamu-fresh');
}
// Called inside the fetch event (waitUntil must be called before it returns): answer from the cache when there is a copy, refresh behind it.
function swr(e) {
  const url = e.request.url, work = caches.open(NAME).then(async (c) => { const old = await c.match(url); return { old, net: refresh(c, url, old) }; });
  e.waitUntil(work.then(({ old, net }) => old && net.then(({ newer }) => newer && tell(e, url))).catch(() => {}));   // offline or server down: the cached copy already answered
  return work.then(({ old, net }) => old || net.then((x) => x.r));
}

self.addEventListener('fetch', (e) => {
  const p = e.request.method === 'GET' ? rel(new URL(e.request.url)) : null;
  if (p === null || p === 'status.json' || p === 'sw.js') return;   // status.json: always the network (pages poll it with cache 'no-store')
  if (isFirst(p)) e.respondWith(first(e.request.url));
  else if (isSwr(p)) e.respondWith(swr(e));
});

// Idle prefetch from a page: { warm: [absolute urls] } of the pages its keys open (or the demo pages). Cached ones of the first kind are skipped.
self.addEventListener('message', (e) => {
  const warm = e.data && Array.isArray(e.data.warm) ? e.data.warm : [];
  e.waitUntil(caches.open(NAME).then((c) => Promise.all(warm.map(async (url) => {
    const p = rel(new URL(url));
    if (p === null) return;
    if (isFirst(p)) await first(url);
    else if (isSwr(p)) await refresh(c, url, await c.match(url));
  }))).catch(() => {}));   // a failed warm-up only means that page loads from the network later
});

// Reminders (LOOP.md Contract SB-4, push.js): {title, body, tag, lang}; a bad or empty one shows nothing. A tap focuses an open Thamu window, else opens
// the desk page (it reads its own saved key; no key ever reaches the worker).
self.addEventListener('push', (e) => {
  let m = null; try { m = e.data && e.data.json(); } catch {}
  if (!m || typeof m.title !== 'string' || !m.title || typeof m.body !== 'string' || !m.body) return;
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, tag: m.tag || 'thamu', lang: m.lang, icon: ROOT + 'icon-192.png', badge: ROOT + 'icon-192.png', renotify: false, data: { to: 'd/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const scope = self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => { const w = ws.find((c) => c.url.startsWith(scope)); return w ? w.focus() : self.clients.openWindow(scope + ((e.notification.data && e.notification.data.to) || 'd/')); }));
});
