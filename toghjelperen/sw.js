// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "toghjelperen-").
const CACHE = 'toghjelperen-db45b06e67';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './manifest.webmanifest',
  './js/data.js',
  './js/level.js',
  './js/art.js',
  './js/audio.js',
  './js/game.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './voice/hello.mp3',
  './voice/how.mp3',
  './voice/need_straight.mp3',
  './voice/need_curve.mp3',
  './voice/need_bridge.mp3',
  './voice/need_tunnel.mp3',
  './voice/need_cross.mp3',
  './voice/wrong.mp3',
  './voice/rotate.mp3',
  './voice/pan.mp3',
  './voice/find.mp3',
  './voice/guess.mp3',
  './voice/all_done.mp3',
  './voice/line_bergen.mp3',
  './voice/line_dovre.mp3',
  './voice/line_nordland.mp3',
  './voice/line_sor.mp3',
  './voice/line_europa.mp3',
  './voice/line_istanbul.mp3',
  './voice/line_thailand.mp3',
  './voice/pairs.mp3',
  './voice/go_0.mp3',
  './voice/at_0.mp3',
  './voice/go_1.mp3',
  './voice/at_1.mp3',
  './voice/go_2.mp3',
  './voice/at_2.mp3',
  './voice/go_3.mp3',
  './voice/at_3.mp3',
  './voice/go_4.mp3',
  './voice/at_4.mp3',
  './voice/go_5.mp3',
  './voice/at_5.mp3',
  './voice/go_6.mp3',
  './voice/at_6.mp3',
  './voice/go_7.mp3',
  './voice/at_7.mp3',
  './voice/go_8.mp3',
  './voice/at_8.mp3',
  './voice/go_9.mp3',
  './voice/at_9.mp3',
  './voice/go_10.mp3',
  './voice/at_10.mp3',
  './voice/go_11.mp3',
  './voice/at_11.mp3',
  './voice/go_12.mp3',
  './voice/at_12.mp3',
  './voice/go_13.mp3',
  './voice/at_13.mp3',
  './voice/go_14.mp3',
  './voice/at_14.mp3',
  './voice/go_15.mp3',
  './voice/at_15.mp3',
  './voice/go_16.mp3',
  './voice/at_16.mp3',
  './voice/go_17.mp3',
  './voice/at_17.mp3',
  './voice/go_18.mp3',
  './voice/at_18.mp3',
  './voice/go_19.mp3',
  './voice/at_19.mp3',
  './voice/go_20.mp3',
  './voice/at_20.mp3',
  './voice/go_21.mp3',
  './voice/at_21.mp3',
  './voice/go_22.mp3',
  './voice/at_22.mp3',
  './voice/go_23.mp3',
  './voice/at_23.mp3',
  './voice/go_24.mp3',
  './voice/at_24.mp3',
  './voice/go_25.mp3',
  './voice/at_25.mp3',
  './voice/go_26.mp3',
  './voice/at_26.mp3',
  './voice/go_27.mp3',
  './voice/at_27.mp3',
  './voice/go_28.mp3',
  './voice/at_28.mp3',
  './voice/go_29.mp3',
  './voice/at_29.mp3',
  './voice/go_30.mp3',
  './voice/at_30.mp3',
  './voice/go_31.mp3',
  './voice/at_31.mp3',
  './voice/go_32.mp3',
  './voice/at_32.mp3',
  './voice/go_33.mp3',
  './voice/at_33.mp3',
  './voice/go_34.mp3',
  './voice/at_34.mp3',
  './voice/go_35.mp3',
  './voice/at_35.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('toghjelperen-') && k !== CACHE).map((k) => caches.delete(k))))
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
