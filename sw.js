// Earlier versions of the games were served from the site root with a service
// worker here. This replacement removes that old worker so the front page and
// each game's own (folder) service worker work normally. It only deletes the
// old root caches of Rally Pals; every game keeps its own offline data.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (/^rallypals-v\d+$/.test(k)) await caches.delete(k);
    }
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => c.navigate(c.url));
  })());
});
