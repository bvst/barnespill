// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "tegnestua-").
const CACHE = 'tegnestua-67b0c11a82';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './barnelas.js',
  './js/data.js',
  './js/audio.js',
  './js/paper.js',
  './js/pictures.js',
  './js/gallery.js',
  './js/modes.js',
  './js/color.js',
  './js/dots.js',
  './js/alive.js',
  './js/main.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './voice/alive.mp3',
  './voice/c_bla.mp3',
  './voice/c_brun.mp3',
  './voice/c_gronn.mp3',
  './voice/c_gul.mp3',
  './voice/c_hvit.mp3',
  './voice/c_lilla.mp3',
  './voice/c_lysebla.mp3',
  './voice/c_lysegronn.mp3',
  './voice/c_oransje.mp3',
  './voice/c_regnbue.mp3',
  './voice/c_rod.mp3',
  './voice/c_rosa.mp3',
  './voice/c_svart.mp3',
  './voice/d_bat.mp3',
  './voice/d_drage.mp3',
  './voice/d_fisk.mp3',
  './voice/d_hjerte.mp3',
  './voice/d_hus.mp3',
  './voice/d_juletre.mp3',
  './voice/d_katt.mp3',
  './voice/d_rakett.mp3',
  './voice/d_sommerfugl.mp3',
  './voice/d_stjerne.mp3',
  './voice/draw_land.mp3',
  './voice/draw_sea.mp3',
  './voice/draw_sky.mp3',
  './voice/empty.mp3',
  './voice/erase_mode.mp3',
  './voice/farge_go.mp3',
  './voice/fine1.mp3',
  './voice/fine2.mp3',
  './voice/fine3.mp3',
  './voice/gallery_empty.mp3',
  './voice/mode_farge.mp3',
  './voice/mode_fritt.mp3',
  './voice/mode_galleri.mp3',
  './voice/mode_levende.mp3',
  './voice/mode_prikk.mp3',
  './voice/mode_tryll.mp3',
  './voice/n1.mp3',
  './voice/n10.mp3',
  './voice/n11.mp3',
  './voice/n12.mp3',
  './voice/n13.mp3',
  './voice/n14.mp3',
  './voice/n2.mp3',
  './voice/n3.mp3',
  './voice/n4.mp3',
  './voice/n5.mp3',
  './voice/n6.mp3',
  './voice/n7.mp3',
  './voice/n8.mp3',
  './voice/n9.mp3',
  './voice/next.mp3',
  './voice/saved.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tegnestua-') && k !== CACHE).map((k) => caches.delete(k))))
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
