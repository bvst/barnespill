// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Sletter bare sine egne gamle cacher (prefiks "togreisen-"), så de andre spillene beholder sine.
const CACHE = 'togreisen-ae2d10be41';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './voice.js',
  './voice/alle_om_bord.mp3',
  './voice/alle_om_bord_vi_reiser_gjennom_norge.mp3',
  './voice/pa_garden.mp3',
  './voice/neste_stasjon_hamar.mp3',
  './voice/inn_i_skogen.mp3',
  './voice/neste_stasjon_trysil.mp3',
  './voice/opp_pa_fjellet.mp3',
  './voice/neste_stasjon_dovre.mp3',
  './voice/over_fjorden.mp3',
  './voice/neste_stasjon_geiranger.mp3',
  './voice/svalbard.mp3',
  './voice/endestasjon_longyearbyen.mp3',
  './voice/endestasjon_du_sa_0_dyr.mp3',
  './voice/endestasjon_du_sa_1_dyr.mp3',
  './voice/endestasjon_du_sa_2_dyr.mp3',
  './voice/endestasjon_du_sa_3_dyr.mp3',
  './voice/endestasjon_du_sa_4_dyr.mp3',
  './voice/endestasjon_du_sa_5_dyr.mp3',
  './voice/endestasjon_du_sa_6_dyr.mp3',
  './voice/endestasjon_du_sa_7_dyr.mp3',
  './voice/endestasjon_du_sa_8_dyr.mp3',
  './voice/endestasjon_du_sa_9_dyr.mp3',
  './voice/endestasjon_du_sa_10_dyr.mp3',
  './voice/endestasjon_du_sa_11_dyr.mp3',
  './voice/endestasjon_du_sa_12_dyr.mp3',
  './voice/endestasjon_du_sa_13_dyr.mp3',
  './voice/endestasjon_du_sa_14_dyr.mp3',
  './voice/endestasjon_du_sa_15_dyr.mp3',
  './voice/endestasjon_du_sa_16_dyr.mp3',
  './voice/endestasjon_du_sa_17_dyr.mp3',
  './voice/endestasjon_du_sa_18_dyr.mp3',
  './voice/endestasjon_du_sa_19_dyr.mp3',
  './voice/endestasjon_du_sa_20_dyr.mp3',
  './voice/endestasjon_du_sa_21_dyr.mp3',
  './voice/endestasjon_du_sa_22_dyr.mp3',
  './voice/endestasjon_du_sa_23_dyr.mp3',
  './voice/endestasjon_du_sa_24_dyr.mp3',
  './voice/endestasjon_du_sa_25_dyr.mp3',
  './voice/endestasjon_du_sa_26_dyr.mp3',
  './voice/endestasjon_du_sa_27_dyr.mp3',
  './voice/alle_om_bord_vi_skal_pa_safari_i_afrika.mp3',
  './voice/tanzania_og_kilimanjaro.mp3',
  './voice/neste_stasjon_serengeti.mp3',
  './voice/victoriasjoen_i_uganda.mp3',
  './voice/neste_stasjon_entebbe.mp3',
  './voice/gorillaskogen_i_rwanda.mp3',
  './voice/endestasjon_musanze.mp3',
  './voice/alle_om_bord_vi_reiser_jorda_rundt.mp3',
  './voice/kina.mp3',
  './voice/neste_stasjon_chengdu.mp3',
  './voice/australia.mp3',
  './voice/neste_stasjon_uluru.mp3',
  './voice/amerika.mp3',
  './voice/neste_stasjon_grand_canyon.mp3',
  './voice/sydpolen.mp3',
  './voice/endestasjon_sydpolen.mp3',
  './voice/hund.mp3',
  './voice/katt.mp3',
  './voice/due.mp3',
  './voice/and.mp3',
  './voice/mus.mp3',
  './voice/ku.mp3',
  './voice/sau.mp3',
  './voice/gris.mp3',
  './voice/hone.mp3',
  './voice/hest.mp3',
  './voice/kanin.mp3',
  './voice/elg.mp3',
  './voice/rev.mp3',
  './voice/ekorn.mp3',
  './voice/ugle.mp3',
  './voice/pinnsvin.mp3',
  './voice/bjorn.mp3',
  './voice/rein.mp3',
  './voice/orn.mp3',
  './voice/geit.mp3',
  './voice/ulv.mp3',
  './voice/hval.mp3',
  './voice/sel.mp3',
  './voice/fisk.mp3',
  './voice/krabbe.mp3',
  './voice/make.mp3',
  './voice/isbjorn.mp3',
  './voice/love.mp3',
  './voice/sjiraff.mp3',
  './voice/sebra.mp3',
  './voice/gnu.mp3',
  './voice/gepard.mp3',
  './voice/struts.mp3',
  './voice/vortesvin.mp3',
  './voice/elefant.mp3',
  './voice/neshorn.mp3',
  './voice/boffel.mp3',
  './voice/hyene.mp3',
  './voice/impala.mp3',
  './voice/leopard.mp3',
  './voice/flodhest.mp3',
  './voice/krokodille.mp3',
  './voice/flamingo.mp3',
  './voice/fiskeorn.mp3',
  './voice/frosk.mp3',
  './voice/gorilla.mp3',
  './voice/ape.mp3',
  './voice/papegoye.mp3',
  './voice/kameleon.mp3',
  './voice/slange.mp3',
  './voice/sommerfugl.mp3',
  './voice/delfin.mp3',
  './voice/skilpadde.mp3',
  './voice/blekksprut.mp3',
  './voice/hai.mp3',
  './voice/tropisk_fisk.mp3',
  './voice/panda.mp3',
  './voice/tiger.mp3',
  './voice/pafugl.mp3',
  './voice/orangutang.mp3',
  './voice/kenguru.mp3',
  './voice/koala.mp3',
  './voice/edderkopp.mp3',
  './voice/bison.mp3',
  './voice/vaskebjorn.mp3',
  './voice/stinkdyr.mp3',
  './voice/lama.mp3',
  './voice/pingvin.mp3',
  './game.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('togreisen-') && k !== CACHE).map(k => caches.delete(k))))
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
