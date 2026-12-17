// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "klossebyggeren-").
const CACHE = 'klossebyggeren-f9d668aa09';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './barnelas.js',
  './js/data.js',
  './js/voicelist.js',
  './js/iso.js',
  './js/models.js',
  './js/audio.js',
  './js/app.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './voice/book_how.mp3',
  './voice/book_pick.mp3',
  './voice/book_wrong.mp3',
  './voice/cleared.mp3',
  './voice/done.mp3',
  './voice/free_intro.mp3',
  './voice/free_more.mp3',
  './voice/good_1.mp3',
  './voice/good_2.mp3',
  './voice/good_3.mp3',
  './voice/good_4.mp3',
  './voice/half.mp3',
  './voice/hello.mp3',
  './voice/m_and.mp3',
  './voice/m_bil.mp3',
  './voice/m_borg.mp3',
  './voice/m_hus.mp3',
  './voice/m_rakett.mp3',
  './voice/m_robot.mp3',
  './voice/m_tarn.mp3',
  './voice/m_tre.mp3',
  './voice/t_clear.mp3',
  './voice/t_erase.mp3',
  './voice/t_paint.mp3',
  './voice/t_rotate.mp3',
  './voice/too_high.mp3'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('klossebyggeren-') && k !== CACHE).map((k) => caches.delete(k))))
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
