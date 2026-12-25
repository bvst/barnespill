// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "badebukkene-").
const CACHE = 'badebukkene-2da34d82a6';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './barnelas.js',
  './js/vendor/three.min.js',
  './js/data.js',
  './js/voicelist.js',
  './js/figures.js',
  './js/stage.js',
  './js/audio.js',
  './js/main.js',
  './js/park.js',
  './js/ring.js',
  './js/slide.js',
  './js/dive.js',
  './js/bridge.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './img/bridge.jpg',
  './img/dive.jpg',
  './img/ring.jpg',
  './img/slide.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('badebukkene-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
