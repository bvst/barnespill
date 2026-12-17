// Service worker for forsiden. Den lagrer forsiden og spillikonene slik at
// Barnespill-appen på Hjem-skjermen kan åpnes uten nett. Selve spillene har hver
// sin service worker i sin egen mappe. Forsiden registrerer dem alle
// (se index.html), så alle spillene lastes ned første gang forsiden åpnes med nett.
// Rører bare cacher som begynner på «forside-» (og den gamle «rallypals-vN»).
const PREFIX = 'forside-';
const CACHE = PREFIX + 'a4f82eea1b';
const CORE = ['./', './index.html', './barnelas.js', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    // ikonene til spillene som står på forsiden
    try {
      const html = await (await fetch('./index.html', { cache: 'no-cache' })).text();
      const imgs = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
      await Promise.all(imgs.map((src) => cache.add(src).catch(() => {})));
    } catch (e) { /* ikonene hentes senere */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if ((k.startsWith(PREFIX) && k !== CACHE) || /^rallypals-v\d+$/.test(k)) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

const ROOT_FILE = /^[^/]*$/; // filer rett i rotmappen (ikke inne i et spill)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  // Bare forsidens egne filer og spillikonene; resten tar spillenes egne service workers.
  if (!ROOT_FILE.test(rel) && !/^[\w-]+\/icons\//.test(rel)) return;
  const isPage = req.mode === 'navigate' && ROOT_FILE.test(rel);

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true }) || (isPage ? await cache.match('./index.html') : null);
    // Uten nett: svar fra lageret med en gang, uten å prøve nettet.
    if (!self.navigator.onLine) return hit || fetch(req);
    const fresh = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    if (isPage) {
      // forsiden: helst fersk (nye spill vises), men aldri vent lenge
      try {
        return await Promise.race([fresh, new Promise((_, no) => setTimeout(no, 3000))]);
      } catch (e) {
        if (hit) return hit;
        return fresh;
      }
    }
    if (hit) { fresh.catch(() => {}); return hit; }
    return fresh;
  })());
});
