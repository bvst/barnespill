'use strict';
/* Toghjelperen – data: banene, byene, hvor vanskelig hver strekning er, og alt spillet sier. */
(function () {
const TH = (typeof window !== 'undefined' ? window : globalThis).TH = {};

// Tre baner. Hver strekning mellom to byer er ett brett.
TH.LINES = [
  { id: 'bergen', name: 'Bergensbanen', color: '#E8443A', cities: ['Oslo', 'Drammen', 'Hønefoss', 'Gol', 'Geilo', 'Finse', 'Myrdal', 'Voss', 'Bergen'] },
  { id: 'dovre', name: 'Dovrebanen', color: '#2E86DE', cities: ['Oslo', 'Hamar', 'Lillehammer', 'Dombås', 'Oppdal', 'Trondheim'] },
  { id: 'nordland', name: 'Nordlandsbanen', color: '#1FA36B', cities: ['Trondheim', 'Steinkjer', 'Mosjøen', 'Mo i Rana', 'Fauske', 'Bodø'] },
];

// Hvor vanskelig hver strekning er. Én ny ting av gangen:
//   w, h      størrelsen på kartet i ruter        bands   hvor mange ganger sporet går på tvers av kartet
//   turn      hvor ofte sporet svinger (0–1)      miss    hvor mange biter som mangler
//   need      biter som må mangle                 only    bare disse bitene kan mangle
//   river, mountain, road   elver, fjell og veier sporet må over, gjennom og krysse
//   fit       hele kartet vises på skjermen (ellers må barnet dra i kartet for å se alt)
//   rotate    skinnene må snus riktig vei         ghost   hullet viser hvilken bit som mangler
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
];

TH.LEGS = [];
TH.LINES.forEach((line, li) => {
  line.first = TH.LEGS.length;
  for (let i = 0; i < line.cities.length - 1; i++) {
    const n = TH.LEGS.length;
    TH.LEGS.push(Object.assign({ ghost: true, bands: 1 }, SPECS[n], { n, line: li, from: line.cities[i], to: line.cities[i + 1], lastOfLine: i === line.cities.length - 2 }));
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
};
for (const leg of TH.LEGS) {
  TH.PHRASES['go_' + leg.n] = 'Toget skal fra ' + leg.from + ' til ' + leg.to + '.';
  TH.PHRASES['at_' + leg.n] = 'Framme i ' + leg.to + '! Bra jobbet!';
}
// Taleklipp som finnes i voice/. Resten leses opp av enhetens egen norske stemme.
TH.VOICE_FILES = ['hello', 'how', 'need_straight', 'need_curve', 'need_bridge', 'need_tunnel', 'need_cross', 'wrong', 'rotate', 'pan', 'find', 'guess', 'all_done', 'line_bergen', 'line_dovre', 'line_nordland', 'go_0', 'at_0', 'go_1', 'at_1', 'go_2', 'at_2', 'go_3', 'at_3', 'go_4', 'at_4', 'go_5', 'at_5', 'go_6', 'at_6', 'go_7', 'at_7', 'go_8', 'at_8', 'go_9', 'at_9', 'go_10', 'at_10', 'go_11', 'at_11', 'go_12', 'at_12', 'go_13', 'at_13', 'go_14', 'at_14', 'go_15', 'at_15', 'go_16', 'at_16', 'go_17', 'at_17'];
})();
