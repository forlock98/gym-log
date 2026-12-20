const CACHE = 'gymlog-v2';

const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.svg',
  './icon-512.svg',
  './apple-touch-icon.png',
  './vendor/tailwind.js',
  './vendor/dexie.js'
];

// On install: cache the whole app, libraries included, so it works with no signal
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL.map(url => new Request(url, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

// On activate: remove old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k.startsWith('gymlog-') && k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: serve from cache, refresh the cache in the background
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  const network = fetch(req).then(res => {
    if (res.status === 200) {
      const clone = res.clone();
      return caches.open(CACHE).then(c => c.put(req, clone)).then(() => res);
    }
    return res;
  });

  e.waitUntil(network.catch(() => {}));
  e.respondWith(
    caches.match(req).then(cached =>
      cached || network.catch(() =>
        req.mode === 'navigate' ? caches.match('./index.html') : Response.error()
      )
    )
  );
});
