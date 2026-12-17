// Laget av tools/dino/build.js – ikke endre her, endre i tools/dino/ og bygg på nytt.
// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "dinotrampen-").
const CACHE = 'dinotrampen-66f159451f';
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
  './voice/baby.mp3',
  './voice/go.mp3',
  './voice/kick.mp3',
  './voice/mud.mp3',
  './voice/name_ankylosaurus.mp3',
  './voice/name_brachiosaurus.mp3',
  './voice/name_parasaurolophus.mp3',
  './voice/name_spinosaurus.mp3',
  './voice/name_stegosaurus.mp3',
  './voice/name_trex.mp3',
  './voice/name_triceratops.mp3',
  './voice/name_velociraptor.mp3',
  './voice/nut.mp3',
  './voice/pick.mp3',
  './voice/wash.mp3',
  './voice/yum.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dinotrampen-') && k !== CACHE).map((k) => caches.delete(k))))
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
