// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "flyskolen-").
const CACHE = 'flyskolen-6fbd01d21f';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './barnelas.js',
  './js/data.js',
  './js/voicelist.js',
  './js/art.js',
  './js/audio.js',
  './js/ui.js',
  './js/home.js',
  './js/flight.js',
  './js/explain.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './voice/build_done.mp3',
  './voice/build_go.mp3',
  './voice/explain_menu.mp3',
  './voice/f_airport.mp3',
  './voice/f_brake.mp3',
  './voice/f_fly.mp3',
  './voice/f_gas.mp3',
  './voice/f_gear_in.mp3',
  './voice/f_gear_out.mp3',
  './voice/f_gear_remind.mp3',
  './voice/f_gear_up.mp3',
  './voice/f_jager_ab.mp3',
  './voice/f_jager_boom.mp3',
  './voice/f_landed.mp3',
  './voice/f_loop.mp3',
  './voice/f_morefart.mp3',
  './voice/f_noland.mp3',
  './voice/f_pass_arrive.mp3',
  './voice/f_pass_board.mp3',
  './voice/f_pass_clouds.mp3',
  './voice/f_pass_heavy.mp3',
  './voice/f_prop_tip.mp3',
  './voice/f_pull.mp3',
  './voice/f_stall.mp3',
  './voice/f_stars.mp3',
  './voice/f_steer.mp3',
  './voice/f_top.mp3',
  './voice/hello.mp3',
  './voice/jet_1.mp3',
  './voice/jet_2.mp3',
  './voice/jet_3.mp3',
  './voice/jet_4.mp3',
  './voice/name_jager.mp3',
  './voice/name_pass.mp3',
  './voice/name_prop.mp3',
  './voice/p_hale.mp3',
  './voice/p_hjul_inn.mp3',
  './voice/p_jager_hale.mp3',
  './voice/p_jager_kropp.mp3',
  './voice/p_jager_motor.mp3',
  './voice/p_jager_vinge.mp3',
  './voice/p_pass_kropp.mp3',
  './voice/p_pass_motor.mp3',
  './voice/p_pass_vinge.mp3',
  './voice/p_prop_hjul.mp3',
  './voice/p_prop_kropp.mp3',
  './voice/p_prop_motor.mp3',
  './voice/p_prop_vinge.mp3',
  './voice/propell_1.mp3',
  './voice/propell_2.mp3',
  './voice/propell_3.mp3',
  './voice/propell_4.mp3',
  './voice/ror_1.mp3',
  './voice/ror_2.mp3',
  './voice/ror_3.mp3',
  './voice/ror_4.mp3',
  './voice/tap_parts.mp3',
  './voice/vinge_1.mp3',
  './voice/vinge_2.mp3',
  './voice/vinge_3.mp3',
  './voice/vinge_4.mp3'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('flyskolen-') && k !== CACHE).map((k) => caches.delete(k))))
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
