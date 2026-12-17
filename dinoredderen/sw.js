// Laget av tools/dino/build.js – ikke endre her, endre i tools/dino/ og bygg på nytt.
// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "dinoredderen-").
const CACHE = 'dinoredderen-533fc7c34b';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './barnelas.js',
  './js/phrases.js',
  './js/voicelist.js',
  './js/core.js',
  './js/dino.js',
  './js/game.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './voice/awake.mp3',
  './voice/boulder.mp3',
  './voice/bridge.mp3',
  './voice/fixed.mp3',
  './voice/gap.mp3',
  './voice/gap_rock.mp3',
  './voice/hello.mp3',
  './voice/home.mp3',
  './voice/home_all.mp3',
  './voice/sleeper.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dinoredderen-') && k !== CACHE).map((k) => caches.delete(k))))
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
