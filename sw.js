// One self-contained game page. Keep saves in the game's existing localStorage.
const home = self.registration.scope;
const prefix = 'paw-yard:' + home + ':';
const version = '2e225d1520fbc076';
const current = prefix + version;
const index = new URL('index.html', home).href;

async function installPage(cache) {
  // Reuse the first navigation from HTTP cache. A Pages edge may still
  // have the previous release when the new worker arrives.
  for (const url of [home, home + '?build=' + version]) {
    const response = await fetch(url, {cache: url === home ? 'force-cache' : 'no-cache'});
    if (response.status === 200 && !response.redirected &&
        response.headers.get('content-type')?.includes('text/html') &&
        (await response.clone().text()).includes('name="yard-build" content="' + version + '"')) {
      await cache.put(home, response);
      return;
    }
  }
  throw new Error('Yard version not available yet');
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(current);
    await installPage(cache);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== current)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('Range')) return;
  const page = (req.url === home || req.url === index) && req.mode === 'navigate';
  const icon = req.url.startsWith(home) &&
    /^(yard3d\/(friend|treat)-\d+|assets\/food-items)\.png$/.test(req.url.slice(home.length));
  if (!page && !icon) return;
  // Versioned installs update the page in the background. A missing cache
  // must never prevent entry, including in browsers with limited storage.
  const key = page ? home : req;
  const result = (async () => {
    const cache = await caches.open(current).catch(() => null);
    const hit = cache && await cache.match(key).catch(() => null);
    if (hit) return {response:hit};
    const response = await fetch(req);
    if (!cache || response.status !== 200 || response.redirected) return {response};
    const stored = cache.put(key, response.clone()).catch(() => {});
    return {response, stored};
  })();
  event.respondWith(result.then(r => r.response));
  event.waitUntil(result.then(r => r.stored).catch(() => {}));
});
