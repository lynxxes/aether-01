// ============================================================================
// AETHER-01 // OFFLINE-FIRST SERVICE WORKER
// ============================================================================

const CACHE_NAME = 'aether-01-cache-v29';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=29',
  './stats.html',
  './stats.css',
  './manifest.json?v=2',
  './js/app.js?v=29',
  './js/audio-engine.js?v=29',
  './js/presets.js?v=28',
  './js/pixel-art.js',
  './js/telemetry.js',
  './js/stats.js',
  './icons/apple-touch-icon.png?v=2',
  './icons/icon-192.png?v=2',
  './icons/icon-512.png?v=2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.endsWith('firebase-applet-config.json')) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
