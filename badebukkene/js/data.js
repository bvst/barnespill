'use strict';
/* Badebukkene – alt som blir sagt. Nøkkelen er også navnet på taleklippet (voice/<nøkkel>.mp3). */
window.BF = window.BF || {};
BF.SCENES = ['ring', 'slide', 'dive', 'bridge'];
BF.PHRASES = {
  intro_1: 'Det var en gang tre bukker som skulle til seters og spise gress. Igjen.',
  intro_2: 'Gress? Vi hadde gress i går!',
  intro_3: 'Se! Et badeland! Kom igjen, brødre!',

  // Garderoben
  ring_start: 'Alle må ha badering. Dra ringene til bukkene. Hvem skal ha hvilken?',
  ring_small: 'Oi! Den var altfor trang!',
  ring_big: 'Ops! Den bare datt ned!',
  ring_ok_liten: 'Perfekt! Kan vi bade nå? Kan vi bade nå?',
  ring_ok_mellom: 'Den passer. Men er vannet kaldt?',
  ring_ok_stor: 'Sånn, ja. Nå er jeg klar.',
  ring_done: 'Alle er klare! Nå skal vi bade!',

  // Vannsklia
  slide_start: 'Vannsklia! Dra med fingeren for å styre, og fang badeendene.',
  slide_who: 'Hvem er det som plasker i mitt basseng?',
  slide_a_liten: 'Bare meg! Jeg er så liten. Vent til broren min kommer, han plasker mye mer!',
  slide_mellom: 'Så var det den mellomste bukken. Er det ikke litt høyt?',
  slide_a_mellom: 'Unnskyld! Men bare vent på storebror. Han plasker aller mest!',
  slide_stor: 'Og nå kommer den store Bukken Bruse!',
  slide_a_stor: 'Hei, troll. Ble du våt?',
  slide_troll: 'Jeg hadde akkurat blitt tørr!',

  // Stupetårnet
  dive_start: 'Trollet sover! Lag store plask, så bøtta over trollet blir full.',
  dive_pick: 'Trykk på en bukk.',
  dive_board: 'Hvor høyt skal bukken hoppe fra?',
  dive_small: 'Et lite plask.',
  dive_mid: 'Det var et godt plask!',
  dive_big: 'Kjempeplask!',
  dive_full: 'Bøtta er full! Pass på, troll!',
  dive_troll: 'Brrr! Hvem slo på dusjen?',

  // Vannkrigen
  bridge_start: 'Vannkrig! Trykk på trollet når det dukker opp.',
  bridge_who: 'Hvem er det som tripper på min badebro?',
  bridge_liten: 'Det er bare meg! Du tar meg aldri!',
  bridge_mellom: 'Eh, det er meg. Kan vi snakke om det?',
  bridge_stor: 'Det er meg. Og jeg har den største vannpistolen.',
  bridge_wet: 'Ha ha! Der ble du våt!',
  bridge_troll: 'Jeg gir meg! Kan jeg ikke bare få være med og bade?',

  // Slutten
  end_1: 'Klart du kan! Det er plass til alle i bassenget.',
  end_2: 'Og seteren? Den kan vente til i morgen.',
  end_3: 'Snipp, snapp, plask, så var badedagen ute!',
};
/* Hvem som sier hva. Det som ikke står her, sier fortelleren. Brukes til stemmeleie: lys for den minste, mørk for den store. */
BF.WHO = {
  liten: ['intro_2', 'intro_3', 'ring_ok_liten', 'slide_a_liten', 'bridge_liten'],
  mellom: ['ring_ok_mellom', 'slide_mellom', 'slide_a_mellom', 'bridge_mellom', 'end_2'],
  stor: ['ring_ok_stor', 'slide_a_stor', 'bridge_stor', 'end_1'],
  troll: ['slide_who', 'slide_troll', 'dive_troll', 'bridge_who', 'bridge_wet', 'bridge_troll'],
};
BF.PITCH = { liten: 1.45, mellom: 1.12, stor: 0.76, troll: 0.62 };
BF.pitchOf = (key) => { for (const w in BF.WHO) if (BF.WHO[w].includes(key)) return BF.PITCH[w]; return 1; };
