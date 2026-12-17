'use strict';
/* Toghjelperen – data: banene, byene, hvor vanskelig hver strekning er, og alt spillet sier. */
(function () {
const TH = (typeof window !== 'undefined' ? window : globalThis).TH = {};

// Tre baner. Hver strekning mellom to byer er ett brett.
TH.LINES = [
  { id: 'bergen', name: 'Bergensbanen', color: '#E8443A', cities: ['Oslo', 'Drammen', 'Hønefoss', 'Gol', 'Geilo', 'Finse', 'Myrdal', 'Voss', 'Bergen'] },
  { id: 'dovre', name: 'Dovrebanen', color: '#2E86DE', cities: ['Oslo', 'Hamar', 'Lillehammer', 'Dombås', 'Oppdal', 'Trondheim'] },
  { id: 'nordland', name: 'Nordlandsbanen', color: '#1FA36B', cities: ['Trondheim', 'Steinkjer', 'Mosjøen', 'Mo i Rana', 'Fauske', 'Bodø'] },
  // Reisen ut i verden: fra Oslo, gjennom Europa og Asia, helt til Thailand. [by, land]
  { id: 'sor', name: 'Sørover til København', color: '#8E5BD0', cities: ['Oslo', ['Halden', 'Norge'], ['Göteborg', 'Sverige'], ['Malmö', 'Sverige'], ['København', 'Danmark']] },
  { id: 'europa', name: 'Gjennom Europa', color: '#E07B1A', cities: ['København', ['Hamburg', 'Tyskland'], ['Berlin', 'Tyskland'], ['Praha', 'Tsjekkia'], ['Wien', 'Østerrike'], ['Budapest', 'Ungarn']] },
  { id: 'istanbul', name: 'Mot Istanbul', color: '#D6457F', cities: ['Budapest', ['Beograd', 'Serbia'], ['Sofia', 'Bulgaria'], ['Istanbul', 'Tyrkia']] },
  { id: 'thailand', name: 'Til Thailand', color: '#0E9AA7', cities: ['Istanbul', ['Ankara', 'Tyrkia'], ['Teheran', 'Iran'], ['Delhi', 'India'], ['Kolkata', 'India'], ['Yangon', 'Myanmar'], ['Bangkok', 'Thailand']] },
];
for (const line of TH.LINES) {
  line.lands = line.cities.map((c) => (Array.isArray(c) ? c[1] : ''));
  line.cities = line.cities.map((c) => (Array.isArray(c) ? c[0] : c));
}

// Hvor vanskelig hver strekning er. Én ny ting av gangen:
//   w, h      størrelsen på kartet i ruter        bands   hvor mange ganger sporet går på tvers av kartet
//   turn      hvor ofte sporet svinger (0–1)      miss    hvor mange biter som mangler
//   need      biter som må mangle                 only    bare disse bitene kan mangle
//   river, mountain, road   elver, fjell og veier sporet må over, gjennom og krysse
//   fit       hele kartet vises på skjermen (ellers må barnet dra i kartet for å se alt)
//   rotate    skinnene må snus riktig vei         ghost   hullet viser hvilken bit som mangler
//   pairs     så mange steder mangler to biter etter hverandre
const SPECS = [
  // Bergensbanen: skinner, sving, bro, tunnel og planovergang – og etter hvert et kart som er større enn skjermen
  { w: 8, h: 5, turn: 0, miss: 1, only: ['straight'], fit: true, theme: 'green', seed: 11 },
  { w: 9, h: 5, turn: 0, miss: 3, only: ['straight'], fit: true, theme: 'green', seed: 12 },
  { w: 9, h: 5, turn: 0.6, miss: 3, need: ['curve'], fit: true, theme: 'green', seed: 13 },
  { w: 10, h: 5, turn: 0.5, miss: 4, river: 1, need: ['bridge', 'curve'], fit: true, theme: 'forest', seed: 14 },
  { w: 11, h: 5, turn: 0.5, miss: 5, river: 1, mountain: 1, need: ['tunnel', 'bridge'], fit: true, theme: 'highland', seed: 15 },
  { w: 14, h: 6, turn: 0.5, miss: 5, river: 1, mountain: 1, need: ['tunnel'], theme: 'snow', seed: 16 },
  { w: 16, h: 6, turn: 0.5, miss: 6, river: 1, mountain: 1, road: 1, need: ['cross', 'bridge'], theme: 'highland', seed: 17 },
  { w: 18, h: 6, turn: 0.55, miss: 7, river: 1, mountain: 1, road: 1, need: ['cross', 'bridge', 'tunnel'], theme: 'forest', seed: 18 },
  // Dovrebanen: skinnene må snus riktig vei, og kartet blir høyere enn skjermen også
  { w: 10, h: 5, turn: 0.6, miss: 4, river: 1, need: ['curve', 'straight'], fit: true, rotate: true, theme: 'green', seed: 21 },
  { w: 13, h: 9, bands: 2, turn: 0.45, miss: 6, river: 1, mountain: 1, need: ['bridge'], rotate: true, theme: 'green', seed: 22 },
  { w: 15, h: 9, bands: 2, turn: 0.5, miss: 7, river: 1, mountain: 1, road: 1, need: ['cross'], rotate: true, theme: 'forest', seed: 23 },
  { w: 17, h: 9, bands: 2, turn: 0.5, miss: 8, river: 1, mountain: 2, road: 1, need: ['tunnel'], rotate: true, theme: 'snow', seed: 24 },
  { w: 19, h: 9, bands: 2, turn: 0.55, miss: 9, river: 2, mountain: 2, road: 1, need: ['bridge', 'tunnel', 'cross'], rotate: true, theme: 'highland', seed: 25 },
  // Nordlandsbanen: hullene viser ikke lenger hvilken bit som mangler, og kartet er stort
  { w: 12, h: 9, bands: 2, turn: 0.5, miss: 7, river: 1, need: ['curve'], rotate: true, ghost: false, theme: 'green', seed: 31 },
  { w: 16, h: 13, bands: 3, turn: 0.5, miss: 9, river: 1, mountain: 2, road: 1, rotate: true, ghost: false, theme: 'forest', seed: 32 },
  { w: 18, h: 13, bands: 3, turn: 0.5, miss: 11, river: 2, mountain: 2, road: 1, rotate: true, ghost: false, theme: 'highland', seed: 33 },
  { w: 20, h: 13, bands: 3, turn: 0.55, miss: 12, river: 2, mountain: 3, road: 1, rotate: true, ghost: false, theme: 'snow', seed: 34 },
  { w: 22, h: 13, bands: 3, turn: 0.55, miss: 14, river: 2, mountain: 3, road: 2, rotate: true, ghost: false, theme: 'snow', seed: 35 },
  // Sørover til København: noen steder mangler to biter etter hverandre
  { w: 18, h: 13, bands: 3, turn: 0.55, miss: 11, pairs: 1, river: 1, mountain: 2, road: 1, rotate: true, ghost: false, theme: 'forest', seed: 41 },
  { w: 20, h: 13, bands: 3, turn: 0.55, miss: 13, pairs: 2, river: 2, mountain: 2, road: 1, rotate: true, ghost: false, theme: 'green', seed: 42 },
  { w: 22, h: 13, bands: 3, turn: 0.55, miss: 14, pairs: 2, river: 2, mountain: 1, road: 2, rotate: true, ghost: false, theme: 'plain', seed: 43 },
  { w: 22, h: 13, bands: 3, turn: 0.55, miss: 15, pairs: 3, river: 4, mountain: 0, road: 2, need: ['bridge'], rotate: true, ghost: false, theme: 'plain', seed: 44 },
  // Gjennom Europa: sporet går fire ganger over kartet
  { w: 18, h: 17, bands: 4, turn: 0.55, miss: 14, pairs: 2, river: 2, mountain: 1, road: 2, rotate: true, ghost: false, theme: 'plain', seed: 51 },
  { w: 20, h: 17, bands: 4, turn: 0.55, miss: 15, pairs: 3, river: 2, mountain: 2, road: 2, rotate: true, ghost: false, theme: 'green', seed: 52 },
  { w: 20, h: 17, bands: 4, turn: 0.6, miss: 16, pairs: 3, river: 2, mountain: 3, road: 1, rotate: true, ghost: false, theme: 'forest', seed: 53 },
  { w: 22, h: 17, bands: 4, turn: 0.6, miss: 17, pairs: 3, river: 2, mountain: 4, road: 1, rotate: true, ghost: false, theme: 'snow', seed: 54 },
  { w: 22, h: 17, bands: 4, turn: 0.6, miss: 18, pairs: 4, river: 3, mountain: 2, road: 2, rotate: true, ghost: false, theme: 'plain', seed: 55 },
  // Mot Istanbul
  { w: 24, h: 17, bands: 4, turn: 0.6, miss: 18, pairs: 4, river: 2, mountain: 4, road: 1, rotate: true, ghost: false, theme: 'highland', seed: 61 },
  { w: 24, h: 17, bands: 4, turn: 0.6, miss: 19, pairs: 4, river: 2, mountain: 4, road: 2, rotate: true, ghost: false, theme: 'forest', seed: 62 },
  { w: 24, h: 17, bands: 4, turn: 0.6, miss: 20, pairs: 5, river: 3, mountain: 2, road: 2, rotate: true, ghost: false, theme: 'desert', seed: 63 },
  // Til Thailand: ørken, fjell og jungel
  { w: 24, h: 17, bands: 4, turn: 0.6, miss: 20, pairs: 5, river: 1, mountain: 4, road: 2, rotate: true, ghost: false, theme: 'desert', seed: 71 },
  { w: 26, h: 17, bands: 4, turn: 0.6, miss: 21, pairs: 5, river: 1, mountain: 4, road: 2, rotate: true, ghost: false, theme: 'desert', seed: 72 },
  { w: 26, h: 17, bands: 4, turn: 0.6, miss: 22, pairs: 5, river: 2, mountain: 4, road: 2, rotate: true, ghost: false, theme: 'snow', seed: 73 },
  { w: 26, h: 17, bands: 4, turn: 0.6, miss: 22, pairs: 6, river: 3, mountain: 2, road: 3, rotate: true, ghost: false, theme: 'jungle', seed: 74 },
  { w: 26, h: 21, bands: 5, turn: 0.6, miss: 24, pairs: 6, river: 3, mountain: 3, road: 2, rotate: true, ghost: false, theme: 'jungle', seed: 75 },
  { w: 26, h: 21, bands: 5, turn: 0.6, miss: 26, pairs: 7, river: 3, mountain: 4, road: 3, rotate: true, ghost: false, theme: 'jungle', seed: 76 },
];

TH.LEGS = [];
TH.LINES.forEach((line, li) => {
  line.first = TH.LEGS.length;
  for (let i = 0; i < line.cities.length - 1; i++) {
    const n = TH.LEGS.length;
    TH.LEGS.push(Object.assign({ ghost: true, bands: 1 }, SPECS[n], { n, line: li, from: line.cities[i], to: line.cities[i + 1], land: line.lands[i + 1], lastOfLine: i === line.cities.length - 2 }));
  }
});

TH.TYPES = ['straight', 'curve', 'bridge', 'tunnel', 'cross'];

TH.PHRASES = {
  hello: 'Hei! Toget skal kjøre fra by til by. Men noen skinner mangler. Kan du hjelpe toget?',
  how: 'Dra skinnen bort til hullet i sporet.',
  need_straight: 'Her mangler det en rett skinne.',
  need_curve: 'Her mangler det en sving.',
  need_bridge: 'Toget må over elva. Her mangler det en bro.',
  need_tunnel: 'Toget må gjennom fjellet. Her mangler det en tunnel.',
  need_cross: 'Her går sporet over veien. Her mangler det en planovergang.',
  wrong: 'Den passer ikke her. Prøv en annen.',
  rotate: 'Skinnen ligger feil vei. Trykk på den for å snu den.',
  pan: 'Nå er kartet større enn skjermen. Dra i kartet med fingeren for å se mer.',
  find: 'Det mangler mer. Følg pilen for å finne toget.',
  guess: 'Nå må du selv se hvilken skinne som mangler. Se på sporet ved siden av hullet.',
  all_done: 'Nå er sporet helt. Toget kjører!',
  line_bergen: 'Hurra! Nå kan toget kjøre hele Bergensbanen, fra Oslo til Bergen!',
  line_dovre: 'Hurra! Nå kan toget kjøre hele Dovrebanen, fra Oslo til Trondheim!',
  line_nordland: 'Hurra! Nå kan toget kjøre hele Nordlandsbanen, fra Trondheim til Bodø!',
  line_sor: 'Hurra! Nå kan toget kjøre helt fra Oslo til København!',
  line_europa: 'Hurra! Nå kan toget kjøre gjennom hele Europa, fra København til Budapest!',
  line_istanbul: 'Hurra! Nå kan toget kjøre helt til Istanbul!',
  line_thailand: 'Hurra! Nå kan toget kjøre helt fra Norge til Thailand! For en lang reise!',
  pairs: 'Noen steder mangler det to skinner etter hverandre.',
};
for (const leg of TH.LEGS) {
  TH.PHRASES['go_' + leg.n] = 'Toget skal fra ' + leg.from + ' til ' + leg.to + '.';
  TH.PHRASES['at_' + leg.n] = 'Framme i ' + leg.to + (leg.land ? ' i ' + leg.land : '') + '! Bra jobbet!';
}
// Taleklipp som finnes i voice/. Resten leses opp av enhetens egen norske stemme.
TH.VOICE_FILES = ['hello', 'how', 'need_straight', 'need_curve', 'need_bridge', 'need_tunnel', 'need_cross', 'wrong', 'rotate', 'pan', 'find', 'guess', 'all_done', 'line_bergen', 'line_dovre', 'line_nordland', 'line_sor', 'line_europa', 'line_istanbul', 'line_thailand', 'pairs', 'go_0', 'at_0', 'go_1', 'at_1', 'go_2', 'at_2', 'go_3', 'at_3', 'go_4', 'at_4', 'go_5', 'at_5', 'go_6', 'at_6', 'go_7', 'at_7', 'go_8', 'at_8', 'go_9', 'at_9', 'go_10', 'at_10', 'go_11', 'at_11', 'go_12', 'at_12', 'go_13', 'at_13', 'go_14', 'at_14', 'go_15', 'at_15', 'go_16', 'at_16', 'go_17', 'at_17', 'go_18', 'at_18', 'go_19', 'at_19', 'go_20', 'at_20', 'go_21', 'at_21', 'go_22', 'at_22', 'go_23', 'at_23', 'go_24', 'at_24', 'go_25', 'at_25', 'go_26', 'at_26', 'go_27', 'at_27', 'go_28', 'at_28', 'go_29', 'at_29', 'go_30', 'at_30', 'go_31', 'at_31', 'go_32', 'at_32', 'go_33', 'at_33', 'go_34', 'at_34', 'go_35', 'at_35'];
})();
