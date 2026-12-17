// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når du endrer filene, slik at enhetene henter den nye versjonen.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "togbyggeren-").
const CACHE = 'togbyggeren-37e484c281';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './manifest.webmanifest',
  './js/data.js',
  './js/track.js',
  './js/art.js',
  './js/audio.js',
  './js/ui.js',
  './js/world.js',
  './js/shop.js',
  './js/explain.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './voice/hello.mp3',
  './voice/mode_build.mp3',
  './voice/mode_drive.mp3',
  './voice/gap.mp3',
  './voice/bump.mp3',
  './voice/water_straight.mp3',
  './voice/road_straight.mp3',
  './voice/cant_build.mp3',
  './voice/switch_tip.mp3',
  './voice/wait_block.mp3',
  './voice/no_room.mp3',
  './voice/info_skog.mp3',
  './voice/info_gard.mp3',
  './voice/info_gruve.mp3',
  './voice/info_sag.mp3',
  './voice/info_by.mp3',
  './voice/loaded.mp3',
  './voice/delivered.mp3',
  './voice/sawing.mp3',
  './voice/need_tank.mp3',
  './voice/need_gods.mp3',
  './voice/switch_M.mp3',
  './voice/switch_T.mp3',
  './voice/switch_G.mp3',
  './voice/switch_F.mp3',
  './voice/switch_S.mp3',
  './voice/switch_P.mp3',
  './voice/shop_hint.mp3',
  './voice/town_grows.mp3',
  './voice/milk_thanks.mp3',
  './voice/all_aboard.mp3',
  './voice/thanks_trip.mp3',
  './voice/workshop.mp3',
  './voice/loco_damp.mp3',
  './voice/loco_el.mp3',
  './voice/loco_diesel.mp3',
  './voice/wagon_gods.mp3',
  './voice/wagon_tank.mp3',
  './voice/wagon_person.mp3',
  './voice/train_full.mp3',
  './voice/explain_menu.mp3',
  './voice/damp_1.mp3',
  './voice/damp_2.mp3',
  './voice/damp_3.mp3',
  './voice/damp_4.mp3',
  './voice/el_1.mp3',
  './voice/el_2.mp3',
  './voice/el_3.mp3',
  './voice/el_4.mp3',
  './voice/veksel_1.mp3',
  './voice/veksel_2.mp3',
  './voice/veksel_3.mp3',
  './voice/bom_1.mp3',
  './voice/bom_2.mp3',
  './voice/bom_3.mp3',
  './voice/bom_4.mp3',
  './voice/hjul_1.mp3',
  './voice/hjul_2.mp3',
  './voice/hjul_3.mp3',
  './voice/oops.mp3',
  './voice/sag_1.mp3',
  './voice/sag_2.mp3',
  './voice/sag_3.mp3',
  './voice/info_lek.mp3',
  './voice/m_tog.mp3',
  './voice/m_tog_need.mp3',
  './voice/m_pass.mp3',
  './voice/m_skinner.mp3',
  './voice/m_stasjon.mp3',
  './voice/m_veksel.mp3',
  './voice/m_stein.mp3',
  './voice/m_bro.mp3',
  './voice/m_tommer.mp3',
  './voice/m_fri.mp3',
  './voice/m_done.mp3',
  './voice/m_next_hint.mp3',
  './voice/m_menu.mp3',
  './voice/new_piece.mp3',
  './voice/reversed.mp3',
  './voice/reset_hold.mp3',
  './voice/reset_done.mp3',
  './voice/clear_hold.mp3',
  './voice/cleared.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('togbyggeren-') && k !== CACHE).map((k) => caches.delete(k))))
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
