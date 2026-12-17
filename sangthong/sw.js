// Service worker: lagrer hele spillet (også taleklippene i voice/index.json) slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, også når taleklipp legges til eller fjernes. Sletter bare sine egne cacher (prefiks "sangthong-").
const CACHE = 'sangthong-085ba3af6d';
// Taleklippene ligger i sin egen cache, så de ikke lastes ned på nytt hver gang spillet oppdateres.
// Øk tallet bare når klipp er laget på nytt med samme navn.
const VOICE = 'sangthong-voice-1';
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

const clipUrl = (k) => new URL('./voice/' + k + '.mp3', self.location).href;

/* Henter klippene som mangler, ett og ett. Feiler ett klipp, mister vi ikke de andre. Klipp som ikke er i bruk lenger, slettes. */
async function cacheClips() {
  let list;
  try { list = await (await fetch('./voice/index.json', { cache: 'no-store' })).json(); } catch (err) { return; }
  const v = await caches.open(VOICE);
  const want = new Set(list.map(clipUrl));
  const have = new Set((await v.keys()).map((r) => r.url));
  for (const u of have) if (!want.has(u)) await v.delete(u);
  const todo = [...want].filter((u) => !have.has(u));
  const worker = async () => {
    for (let u = todo.pop(); u; u = todo.pop()) {
      try {
        // Finnes klippet i en eldre cache fra dette spillet, kopieres det derfra i stedet for å lastes ned.
        const res = await caches.match(u) || await fetch(u);
        if (res && res.status === 200) await v.put(u, res);
      } catch (err) { /* prøver igjen neste gang service workeren installeres */ }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FILES);
    await cacheClips();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sangthong-') && k !== CACHE && k !== VOICE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Safari ber om lyd i biter (Range). Da må svaret være 206 med akkurat de bytene, ellers spilles ikke klippet. */
async function ranged(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(start, end + 1), {
    status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const hit = await caches.match(req.url, { ignoreSearch: true });
    if (hit) return ranged(req, hit);
    try {
      const isClip = /\/voice\/[^/]+\.mp3$/.test(new URL(req.url).pathname);
      // Hentes alltid hel (uten Range), så svaret kan lagres og brukes uten nett senere.
      const res = await fetch(req.url, { credentials: 'same-origin' });
      if (res.status === 200) { const copy = res.clone(); caches.open(isClip ? VOICE : CACHE).then((c) => c.put(req.url, copy)).catch(() => {}); }
      return ranged(req, res);
    } catch (err) {
      return req.mode === 'navigate' ? (await caches.match('./index.html')) || Response.error() : Response.error();
    }
  })());
});
