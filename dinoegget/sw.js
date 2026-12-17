// Laget av tools/dino/build.js – ikke endre her, endre i tools/dino/ og bygg på nytt.
// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "dinoegget-").
const CACHE = 'dinoegget-1e7e2893d1';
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
  './voice/big_ankylosaurus.mp3',
  './voice/big_brachiosaurus.mp3',
  './voice/big_parasaurolophus.mp3',
  './voice/big_spinosaurus.mp3',
  './voice/big_stegosaurus.mp3',
  './voice/big_trex.mp3',
  './voice/big_triceratops.mp3',
  './voice/big_velociraptor.mp3',
  './voice/bye.mp3',
  './voice/grow.mp3',
  './voice/hatched_ankylosaurus.mp3',
  './voice/hatched_brachiosaurus.mp3',
  './voice/hatched_parasaurolophus.mp3',
  './voice/hatched_spinosaurus.mp3',
  './voice/hatched_stegosaurus.mp3',
  './voice/hatched_trex.mp3',
  './voice/hatched_triceratops.mp3',
  './voice/hatched_velociraptor.mp3',
  './voice/hello.mp3',
  './voice/hungry_blad.mp3',
  './voice/hungry_fisk.mp3',
  './voice/hungry_kjott.mp3',
  './voice/more.mp3',
  './voice/no_blad.mp3',
  './voice/no_fisk.mp3',
  './voice/no_kjott.mp3',
  './voice/pick.mp3',
  './voice/tap_egg.mp3',
  './voice/yum.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dinoegget-') && k !== CACHE).map((k) => caches.delete(k))))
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
