// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
const CACHE = 'byggeplassen-d97457632b';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './voice.js',
  './voice/hva_vil_du_bygge.mp3',
  './voice/her_kommer_gravemaskinen.mp3',
  './voice/trykk_for_a_grave_et_hull_til_grunnmuren.mp3',
  './voice/grav_mer.mp3',
  './voice/lastebilen_er_full_trykk_for_a_kjore_bort_jorda.mp3',
  './voice/hullet_er_ferdig_trykk_for_a_kjore_bort_maskinene.mp3',
  './voice/her_kommer_betongbilen_den_rygger_pip_pip.mp3',
  './voice/trykk_for_a_helle_betong_i_hullet.mp3',
  './voice/mer_betong.mp3',
  './voice/grunnmuren_torker_i_sola.mp3',
  './voice/her_kommer_kranbilen.mp3',
  './voice/sa_fint_kranen_kjorer_hjem.mp3',
  './voice/hvilken_farge_skal_bygget_ha_trykk_pa_en_malingsbotte.mp3',
  './voice/fint_trykk_nar_du_er_fornoyd_eller_prov_en_annen_farge.mp3',
  './voice/trykk_pa_bygget_for_a_sette_inn_vinduer_og_dor.mp3',
  './voice/trykk_pa_kranen_og_loft_forste_etasje.mp3',
  './voice/trykk_pa_kranen_og_loft_andre_etasje.mp3',
  './voice/trykk_pa_kranen_og_loft_taket.mp3',
  './voice/trykk_pa_kranen_og_loft_pipa.mp3',
  './voice/trykk_pa_kranen_og_loft_tredje_etasje.mp3',
  './voice/trykk_pa_kranen_og_loft_fjerde_etasje.mp3',
  './voice/trykk_pa_kranen_og_loft_antennen.mp3',
  './voice/trykk_pa_kranen_og_loft_veggen.mp3',
  './voice/trykk_pa_kranen_og_loft_vaerhanen.mp3',
  './voice/trykk_pa_kranen_og_loft_butikken.mp3',
  './voice/trykk_pa_kranen_og_loft_markisen.mp3',
  './voice/trykk_pa_kranen_og_loft_skiltet.mp3',
  './voice/trykk_pa_kranen_og_loft_den_nederste_delen.mp3',
  './voice/trykk_pa_kranen_og_loft_den_midterste_delen.mp3',
  './voice/trykk_pa_kranen_og_loft_den_overste_delen.mp3',
  './voice/trykk_pa_kranen_og_loft_balkongen.mp3',
  './voice/trykk_pa_kranen_og_loft_lyktehuset.mp3',
  './voice/trykk_pa_kranen_og_loft_kuppelen.mp3',
  './voice/her_kommer_familien_som_skal_bo_her.mp3',
  './voice/her_kommer_bondefamilien.mp3',
  './voice/her_kommer_de_forste_kundene.mp3',
  './voice/her_kommer_fyrvokteren.mp3',
  './voice/hurra_huset_er_ferdig.mp3',
  './voice/hurra_hoyhuset_er_ferdig.mp3',
  './voice/hurra_laven_er_ferdig.mp3',
  './voice/hurra_butikken_er_ferdig.mp3',
  './voice/hurra_fyrtarnet_er_ferdig.mp3',
  './game.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('byggeplassen-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(res => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
