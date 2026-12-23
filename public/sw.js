/* HERACLES Offline-First Gym PWA Service Worker */
const CACHE_NAME = 'heracles-shell-v2';
const MAX_CACHED_ENTRIES = 80;
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/heracles-logo.svg',
  '/icon-192.png',
  '/icon-512.png',
];

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxItems) return;
  const excess = keys.length - maxItems;
  await Promise.all(
    keys
      .filter((req) => !SHELL_ASSETS.includes(new URL(req.url).pathname))
      .slice(0, excess)
      .map((req) => cache.delete(req)),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(SHELL_ASSETS.map((asset) => cache.add(asset))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('heracles-shell-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls or dynamic auth endpoints
  if (url.pathname.startsWith('/api/')) return;

  // Network-first for HTML navigations so deploys show up immediately, falling back to cache offline
  if (request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error())),
    );
    return;
  }

  // Cache-first for content-hashed Vite bundles and canonical static icons
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(png|svg|ico|webp|woff2|webmanifest)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, copy))
                .then(() => trimCache(CACHE_NAME, MAX_CACHED_ENTRIES))
                .catch(() => undefined);
            }
            return res;
          })
          .catch(() => Response.error());
      }),
    );
  }
});
