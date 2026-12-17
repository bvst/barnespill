// Service worker: lagrer hele spillet (og eventuelle taleklipp i voice/) på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "dyrepasseren-").
const CACHE = 'dyrepasseren-fce04fcd73';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './manifest.webmanifest',
  './js/data.js',
  './js/art.js',
  './js/audio.js',
  './js/game.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './voice/hello.mp3',
  './voice/hi_gepard.mp3',
  './voice/hi_kanin.mp3',
  './voice/hi_bjorn.mp3',
  './voice/hi_pingvin.mp3',
  './voice/wish_mat.mp3',
  './voice/wish_bad.mp3',
  './voice/wish_lek.mp3',
  './voice/wish_sove.mp3',
  './voice/wish_none.mp3',
  './voice/want_gepard.mp3',
  './voice/want_kanin.mp3',
  './voice/want_bjorn.mp3',
  './voice/want_pingvin.mp3',
  './voice/food_go.mp3',
  './voice/no_thanks.mp3',
  './voice/yum.mp3',
  './voice/full.mp3',
  './voice/bath_go.mp3',
  './voice/shower.mp3',
  './voice/clean.mp3',
  './voice/play_go.mp3',
  './voice/caught.mp3',
  './voice/fun.mp3',
  './voice/sleep_go.mp3',
  './voice/not_tired.mp3',
  './voice/goodnight.mp3',
  './voice/goodmorning.mp3',
  './voice/happy.mp3',
  './voice/star.mp3',
  './voice/new_item.mp3',
  './voice/dress_go.mp3',
  './voice/locked.mp3',
  './voice/tickle.mp3',
  './voice/pretty.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dyrepasseren-') && k !== CACHE).map((k) => caches.delete(k))))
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
