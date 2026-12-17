// Service worker: caches every file the game needs so it runs fully offline.
// VERSION is set by tools/cache-versions.js: run it from the repo root whenever a game file changes, so devices pick up the update.
// Several games share this website, so only this game's own caches are touched.
const PREFIX = 'rallypals-app-';
const VERSION = PREFIX + '99d4fe4143';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './manifest.webmanifest',
  './css/style.css',
  './voice.js',
  './js/util.js',
  './js/data.js',
  './js/art.js',
  './js/track.js',
  './js/audio.js',
  './js/input.js',
  './js/race.js',
  './js/vendor/three.min.js',
  './js/render3d.js',
  './js/main.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first (instant + offline), then update the cache in the background.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => null);
        if (hit) { event.waitUntil(net); return hit; }
        return net.then((res) => res || (req.mode === 'navigate' ? cache.match('./index.html') : Response.error()));
      })
    )
  );
});
