// Service worker: lagrer hele spillet (også taleklippene i voice/index.json) slik at det virker uten nett.
// Øk versjonen i CACHE når du endrer filene. Sletter bare sine egne cacher (prefiks "sangthong-").
const CACHE = 'sangthong-v1';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './manifest.webmanifest',
  './js/words.js',
  './js/story.js',
  './js/story2.js',
  './js/story3.js',
  './js/story4.js',
  './js/art.js',
  './js/audio.js',
  './js/game.js',
  './voice/index.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES);
    try {
      const list = await (await fetch('./voice/index.json', { cache: 'no-store' })).json();
      await c.addAll(list.map((k) => './voice/' + k + '.mp3'));
    } catch (err) { /* ingen taleklipp */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sangthong-') && k !== CACHE).map((k) => caches.delete(k))))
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
