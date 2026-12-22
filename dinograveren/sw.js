// Laget av tools/dino/build.js – ikke endre her, endre i tools/dino/ og bygg på nytt.
// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "dinograveren-").
const CACHE = 'dinograveren-3595f442a9';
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
  './voice/all_animals.mp3',
  './voice/all_bones.mp3',
  './voice/all_found.mp3',
  './voice/bone1.mp3',
  './voice/bone2.mp3',
  './voice/bone3.mp3',
  './voice/build_go.mp3',
  './voice/chase.mp3',
  './voice/dig_go.mp3',
  './voice/dig_go2.mp3',
  './voice/eat_off.mp3',
  './voice/eat_on.mp3',
  './voice/eaten.mp3',
  './voice/fight2.mp3',
  './voice/found_ankylosaurus.mp3',
  './voice/found_brachiosaurus.mp3',
  './voice/found_elefant.mp3',
  './voice/found_gaupe.mp3',
  './voice/found_gepard.mp3',
  './voice/found_kanin.mp3',
  './voice/found_krokodille.mp3',
  './voice/found_leopard.mp3',
  './voice/found_love.mp3',
  './voice/found_neshorn.mp3',
  './voice/found_panter.mp3',
  './voice/found_parasaurolophus.mp3',
  './voice/found_sebra.mp3',
  './voice/found_sjiraff.mp3',
  './voice/found_snoleopard.mp3',
  './voice/found_spinosaurus.mp3',
  './voice/found_stegosaurus.mp3',
  './voice/found_tiger.mp3',
  './voice/found_trex.mp3',
  './voice/found_triceratops.mp3',
  './voice/found_ulv.mp3',
  './voice/found_velociraptor.mp3',
  './voice/hello.mp3',
  './voice/name_ankylosaurus.mp3',
  './voice/name_brachiosaurus.mp3',
  './voice/name_elefant.mp3',
  './voice/name_gaupe.mp3',
  './voice/name_gepard.mp3',
  './voice/name_kanin.mp3',
  './voice/name_krokodille.mp3',
  './voice/name_leopard.mp3',
  './voice/name_love.mp3',
  './voice/name_neshorn.mp3',
  './voice/name_panter.mp3',
  './voice/name_parasaurolophus.mp3',
  './voice/name_sebra.mp3',
  './voice/name_sjiraff.mp3',
  './voice/name_snoleopard.mp3',
  './voice/name_spinosaurus.mp3',
  './voice/name_stegosaurus.mp3',
  './voice/name_tiger.mp3',
  './voice/name_trex.mp3',
  './voice/name_triceratops.mp3',
  './voice/name_ulv.mp3',
  './voice/name_velociraptor.mp3',
  './voice/new_pens.mp3',
  './voice/park.mp3',
  './voice/peace.mp3',
  './voice/place_blad.mp3',
  './voice/place_kjott.mp3',
  './voice/place_new.mp3',
  './voice/won.mp3',
  './voice/won_eat.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('dinograveren-') && k !== CACHE).map((k) => caches.delete(k))))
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
