// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Sletter bare sine egne gamle cacher (prefiks "jordogsola-"), så de andre spillene beholder sine.
// Versjonen i CACHE settes av tools/cache-versions.js: kjør den fra rota når filer endres.
const CACHE = 'jordogsola-1c0525df56';
const FILES = [
  './',
  './index.html',
  './barnelas.js',
  './style.css',
  './voice.js',
  './voice/hei_jeg_er_sola_trykk_pa_en_lek.mp3',
  './voice/hi_hi_jeg_lyser_og_varmer.mp3',
  './voice/jorda_er_en_stor_ball_som_snurrer_rundt_sola_lyser_pa_den_ene_siden_dra_i_jorda_for_a_snurre_den.mp3',
  './voice/jorda_reiser_rundt_sola_en_hel_runde_tar_ett_ar_dra_jorda_rundt_sola.mp3',
  './voice/se_pinnen_gjennom_jorda_jorda_star_litt_pa_skra.mp3',
  './voice/morgen_norge_snur_seg_mot_sola_og_sola_star_opp.mp3',
  './voice/morgen_men_det_er_fortsatt_morkt_om_vinteren_star_sola_opp_sent.mp3',
  './voice/dag_na_lyser_sola_pa_norge.mp3',
  './voice/om_vinteren_er_dagene_korte_sola_har_allerede_gatt_ned.mp3',
  './voice/morketid_om_vinteren_kommer_ikke_sola_opp_i_nord_norge.mp3',
  './voice/kveld_sola_er_pa_vei_ned.mp3',
  './voice/kveld_om_sommeren_er_det_lyst_lenge_om_kvelden.mp3',
  './voice/kveld_na_er_det_morkt_ute_snart_er_det_leggetid.mp3',
  './voice/natt_norge_har_snudd_seg_bort_fra_sola_na_sover_vi.mp3',
  './voice/midnattssol_om_sommeren_gar_ikke_sola_ned_i_nord_norge.mp3',
  './voice/natt_men_det_er_lyst_ute_om_sommeren_er_nettene_lyse.mp3',
  './voice/sola_star_opp.mp3',
  './voice/sola_gar_ned.mp3',
  './voice/vinter_na_heller_norge_bort_fra_sola_sola_star_lavt_og_dagene_er_korte_og_kalde.mp3',
  './voice/var_dagene_blir_lengre_og_det_blir_varmere.mp3',
  './voice/sommer_na_heller_norge_mot_sola_sola_star_hoyt_og_dagene_er_lange_og_varme.mp3',
  './voice/host_dagene_blir_kortere_og_det_blir_kaldere.mp3',
  './voice/na_bor_du_i_sor_norge.mp3',
  './voice/na_bor_du_i_nord_norge.mp3',
  './voice/god_jul.mp3',
  './voice/hurra_for_syttende_mai.mp3',
  './voice/er_det_dag_eller_natt_i_norge.mp3',
  './voice/snurr_jorda_sa_det_blir_natt_i_norge.mp3',
  './voice/snurr_jorda_sa_det_blir_dag_i_norge.mp3',
  './voice/hvilken_arstid_er_det.mp3',
  './voice/flytt_jorda_sa_det_blir_sommer_i_norge.mp3',
  './voice/flytt_jorda_sa_det_blir_vinter_i_norge.mp3',
  './voice/norge_er_pa_den_lyse_siden_da_er_det_dag.mp3',
  './voice/norge_er_pa_den_morke_siden_da_er_det_natt.mp3',
  './voice/se_pa_flagget_er_norge_pa_den_lyse_eller_den_morke_siden.mp3',
  './voice/snurr_til_flagget_er_pa_den_morke_siden.mp3',
  './voice/snurr_til_flagget_er_pa_den_lyse_siden.mp3',
  './voice/om_sommeren_heller_norge_mot_sola.mp3',
  './voice/om_vinteren_heller_norge_bort_fra_sola.mp3',
  './voice/na_er_det_natt_i_norge.mp3',
  './voice/na_er_det_dag_i_norge.mp3',
  './voice/na_er_det_sommer_i_norge.mp3',
  './voice/na_er_det_vinter_i_norge.mp3',
  './voice/det_er_vinter_se_snoen.mp3',
  './voice/det_er_var_se_blomstene.mp3',
  './voice/det_er_sommer_se_hvor_gront_det_er.mp3',
  './voice/det_er_host_se_de_gule_bladene.mp3',
  './voice/prov_igjen.mp3',
  './voice/se_pa_bildet_en_gang_til.mp3',
  './voice/hurra_du_fikk_en_stjerne.mp3',
  './voice/na_er_du_i_thailand_langt_borte_fra_norge.mp3',
  './voice/i_thailand_er_dagen_og_natten_nesten_like_lange_hele_aret.mp3',
  './voice/thailand_ligger_naer_midten_av_jorda_der_star_sola_hoyt_hele_aret_dagene_er_nesten_like_lange_og_det_er_varmt_hele_aret.mp3',
  './voice/morgen_thailand_snur_seg_mot_sola_og_sola_star_opp.mp3',
  './voice/morgen_snart_star_sola_opp.mp3',
  './voice/dag_na_lyser_sola_pa_thailand_sola_star_hoyt_pa_himmelen.mp3',
  './voice/kveld_na_er_det_morkt_ute_i_thailand_gar_sola_ned_tidlig_hele_aret.mp3',
  './voice/natt_thailand_har_snudd_seg_bort_fra_sola_na_sover_vi.mp3',
  './voice/kjolig_tid_det_er_vinter_i_norge_men_i_thailand_star_sola_like_hoyt_som_om_sommeren_i_norge_derfor_er_det_varmt.mp3',
  './voice/varm_tid_na_star_sola_nesten_rett_over_hodet_det_er_den_varmeste_tida_i_thailand.mp3',
  './voice/regntid_det_regner_mye_i_thailand_na_men_det_er_fortsatt_varmt.mp3',
  './voice/morgen.mp3',
  './voice/dag.mp3',
  './voice/morketid.mp3',
  './voice/kveld.mp3',
  './voice/natt.mp3',
  './voice/midnattssol.mp3',
  './voice/vinter.mp3',
  './voice/var.mp3',
  './voice/sommer.mp3',
  './voice/host.mp3',
  './voice/kjolig_tid.mp3',
  './voice/varm_tid.mp3',
  './voice/regntid.mp3',
  './voice/riktig.mp3',
  './voice/sa_flink_du_er.mp3',
  './voice/supert.mp3',
  './voice/bra_jobba.mp3',
  './voice/ja.mp3',
  './game.js',
  './img/kart.png',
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
      .then(keys => Promise.all(keys.filter(k => k.startsWith('jordogsola-') && k !== CACHE).map(k => caches.delete(k))))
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
