/* ============================================================
   Fish Log — Version 6.1 — sw.js (service worker)
   Lets the app open without internet and be installed.
   Strategy: try the internet first (so you always get the newest
   version), fall back to the saved copy when offline.
   Weather requests are never saved here.
   ============================================================ */

const CACHE = 'fishlog-v6-1';
const FILES = [
  './', './index.html', './style.css', './manifest.json',
  './storage.js', './photos.js', './weather.js', './charts.js', './combo.js', './fishdex.js', './map.js', './app.js',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'
];

// Save the app files when first installed
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

// Remove old saved versions
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Only handle our own files (not the weather service)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  e.respondWith(
    // Version 6.1: 'no-cache' asks GitHub for the newest file every time
    // (GitHub lets phones keep old copies for 10 minutes otherwise)
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then(r => r || caches.match('./index.html')))
  );
});
