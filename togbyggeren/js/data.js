'use strict';
/* Togbyggeren – data: kartet, skinnebitene, bygningene, togene og taletekstene. */
window.TB = window.TB || {};

// Kartet er 14 x 9 ruter.
//  .  gress        ~  elv (bare rette broer)    ^  fjell (tunnel)
//  =  vei (skinner rett over veien blir planovergang)   w  veibro over elva (kan ikke bygges på)
//  Bokstaver er bygninger: F skogen, G gården, M gruva, S sagbruket, T byen.
TB.MAP = [
  'FF....~...^^^^',
  'FF..GG~...^^^^',
  '....GG~...^^^^',
  '......~...MM..',
  '......~.......',
  'SS....~....TTT',
  'SS....~....TTT',
  '======w====TTT',
  '......~.......'
];
TB.COLS = 14;
TB.ROWS = 9;

// Kantene i en rute: 0 = opp (nord), 1 = høyre (øst), 2 = ned (sør), 3 = venstre (vest).
// En skinnebit er en liste med "ruter" [inn, ut]. To ruter som deler én kant er en sporveksel.
TB.PIECES = [
  { id: 'rett', routes: [[0, 2]] },
  { id: 'sving', routes: [[2, 1]] },
  { id: 'veksel_h', routes: [[2, 0], [2, 1]] },
  { id: 'veksel_v', routes: [[2, 0], [2, 3]] },
  { id: 'kryss', routes: [[0, 2], [1, 3]] },
  { id: 'stopp', routes: [[2, 2]], kind: 'end' },
  { id: 'stasjon', routes: [[0, 2]], kind: 'station' }
];

// Bygninger. "gives" lastes på toget, "takes" tas imot. Sagbruket gjør tømmer om til planker.
TB.BUILDINGS = {
  F: { id: 'skog', name: 'Skogen', gives: 'tommer', say: 'info_skog' },
  G: { id: 'gard', name: 'Gården', gives: 'melk', say: 'info_gard' },
  M: { id: 'gruve', name: 'Gruva', gives: 'stein', say: 'info_gruve' },
  S: { id: 'sag', name: 'Sagbruket', takes: ['tommer'], gives: 'planker', makes: true, say: 'info_sag' },
  T: { id: 'by', name: 'Byen', takes: ['planker', 'stein', 'melk'], people: true, say: 'info_by' }
};

// Last og hvilken vogn den må fraktes i.
TB.CARGO = {
  tommer: { wagon: 'gods', col: '#9C6A3C' },
  planker: { wagon: 'gods', col: '#E7C17F' },
  stein: { wagon: 'gods', col: '#9AA1A8' },
  melk: { wagon: 'tank', col: '#FFFFFF' }
};

TB.LOCOS = [
  { id: 'damp', say: 'loco_damp' },
  { id: 'el', say: 'loco_el' },
  { id: 'diesel', say: 'loco_diesel' }
];
TB.WAGONS = [
  { id: 'gods', say: 'wagon_gods' },
  { id: 'tank', say: 'wagon_tank' },
  { id: 'person', say: 'wagon_person' }
];
TB.COLORS = ['#E8443A', '#2F7FE0', '#3BAA4A', '#F5C21B', '#3A3A44', '#FF8A2A', '#8E5BD8', '#F2F2EE'];
TB.MAX_WAGONS = 5;
TB.MAX_TRAINS = 3;

// Byen vokser: én ny bygning for hver levering av planker eller stein.
TB.TOWN_STEPS = ['hus', 'hus', 'butikk', 'hus', 'taarn', 'hus', 'kirke', 'hus', 'hus', 'stadion', 'hus', 'hus'];

// Taletekster. Lydfilene ligger i voice/<nøkkel>.mp3 (lages med tools/make-voice.js).
TB.PHRASES = {
  hello: 'Hei! Velkommen til Togbyggeren! Bygg en jernbane, og kjør toget ditt.',
  mode_build: 'Nå kan du bygge. Dra skinnene ut på bakken.',
  mode_drive: 'Tut tut! Nå kjører toget.',
  gap: 'Oi! Skinnene henger ikke sammen her.',
  bump: 'Stopp! Her slutter sporet. Toget må rygge.',
  water_straight: 'Over vannet kan du bare bygge en rett bro.',
  road_straight: 'Over veien må skinnene gå rett.',
  cant_build: 'Her står det et hus. Bygg et annet sted.',
  switch_tip: 'Trykk på sporvekselen for å bytte vei.',
  wait_block: 'Toget venter til sporet er ledig.',
  no_room: 'Toget trenger flere skinner.',
  info_skog: 'Dette er skogen. Her kan toget hente tømmer. Bygg en stasjon ved siden av.',
  info_gard: 'Dette er gården. Her får du melk. Melk må fraktes i en tankvogn.',
  info_gruve: 'Dette er gruva inne i fjellet. Her kan toget hente stein.',
  info_sag: 'Sagbruket sager tømmer til planker. Kom med tømmer!',
  info_by: 'Dette er byen. Byen trenger planker, stein og melk for å vokse.',
  loaded: 'Lastet på!',
  delivered: 'Levert! Tusen takk!',
  sawing: 'Sagbruket sager tømmeret til planker.',
  need_tank: 'Melk må fraktes i en tankvogn.',
  need_gods: 'Dette må fraktes i en godsvogn.',
  town_grows: 'Hurra! Byen vokser. Det kom en ny bygning!',
  milk_thanks: 'Fersk melk! Takk!',
  all_aboard: 'Alle mann om bord!',
  thanks_trip: 'Takk for turen!',
  workshop: 'Velkommen til verkstedet! Her bygger du ditt eget tog.',
  loco_damp: 'Damplokomotiv. Det går på kull og vann.',
  loco_el: 'Elektrisk lokomotiv. Det går på strøm.',
  loco_diesel: 'Diesellokomotiv. Det har en stor motor.',
  wagon_gods: 'Godsvogn. Den frakter tømmer, planker og stein.',
  wagon_tank: 'Tankvogn. Den frakter melk.',
  wagon_person: 'Personvogn. Her sitter passasjerene.',
  train_full: 'Toget er langt nok nå!',
  explain_menu: 'Hvordan virker det? Velg noe du vil se inni.',
  damp_1: 'Inne i damplokomotivet brenner det kull i et ildsted.',
  damp_2: 'Varmen koker vannet i kjelen, og vannet blir til damp.',
  damp_3: 'Dampen dytter stempelet fram og tilbake.',
  damp_4: 'Stempelstanga dreier hjulene rundt. Trykk på bålet for å legge på mer kull!',
  el_1: 'Over skinnene henger en ledning med strøm.',
  el_2: 'Strømavtakeren på taket henter strømmen ned i lokomotivet.',
  el_3: 'Strømmen får den elektriske motoren til å snurre rundt.',
  el_4: 'Motoren dreier tannhjul, og tannhjulene dreier hjulene. Prøv å slå av strømmen!',
  veksel_1: 'En sporveksel har to skinner som kan flytte seg. De heter tunger.',
  veksel_2: 'Når du trykker på spaken, flytter tungene seg.',
  veksel_3: 'Tungene bestemmer om toget kjører rett fram eller svinger. Send toget!',
  bom_1: 'Der veien krysser jernbanen, er det en planovergang.',
  bom_2: 'Når toget kommer, blinker lysene, og klokka ringer.',
  bom_3: 'Så går bommen ned, og bilene må vente.',
  bom_4: 'Når toget har kjørt forbi, går bommen opp igjen. Send toget!',
  hjul_1: 'Hvorfor faller ikke toget av skinnene?',
  hjul_2: 'Hjulene har en kant på innsiden. Den heter flens.',
  hjul_3: 'Flensen holder hjulet på skinna, også i svingene. Prøv uten flens!',
  oops: 'Oi! Uten flens sklir hjulet av skinna.',
  sag_1: 'Toget kommer med tømmer til sagbruket.',
  sag_2: 'Den store runde saga skjærer stokken i tynne planker.',
  sag_3: 'Plankene kjøres til byen, og der bygger de nye hus. Legg på en stokk!',
  clear_hold: 'Hold fingeren på knappen for å fjerne alle skinnene.',
  cleared: 'Nå er alt tomt. Bygg noe nytt!'
};

// Taleklippene som finnes som filer i voice/ (resten bruker enhetens egen norske talesyntese).
// Holdes lik innholdet i voice/ – tools/test.js sjekker det.
TB.VOICE_FILES = [];

TB.EXPLAINS = [
  { id: 'damp', steps: 4 },
  { id: 'el', steps: 4 },
  { id: 'veksel', steps: 3 },
  { id: 'bom', steps: 4 },
  { id: 'hjul', steps: 3 },
  { id: 'sag', steps: 3 }
];
