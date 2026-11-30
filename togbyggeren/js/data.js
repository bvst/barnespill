'use strict';
/* Togbyggeren – data: kartet, skinnebitene, bygningene, togene og taletekstene. */
window.TB = window.TB || {};

// Kartet er 14 x 9 ruter.
//  .  gress        ~  elv (bare rette broer)    ^  fjell (tunnel)
//  =  vei (skinner rett over veien blir planovergang)   w  veibro over elva (kan ikke bygges på)
//  Bokstaver er bygninger: F skogen, G gården, M gruva, S sagbruket, T byen, P lekeplassen.
TB.MAP = [
  'FF....~...^^^^',
  'FF..GG~...^^^^',
  '....GG~...^^^^',
  '......~...MM..',
  '......~.......',
  'SS....~.PP.TTT',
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
  T: { id: 'by', name: 'Byen', takes: ['planker', 'stein', 'melk'], people: true, say: 'info_by' },
  P: { id: 'lek', name: 'Lekeplassen', say: 'info_lek' }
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
// Oppdragene: hvert oppdrag lærer bort én ny ting. «pal» er det man kan bygge med,
// «board» er sporet man starter med, «goal» er hva som skal til for å klare det.
TB.MISSIONS = [
  { id: 'tog', say: 'm_tog', board: 'full', pal: [], goal: { kind: 'design' } },
  { id: 'pass', say: 'm_pass', board: 'full', pal: [], goal: { kind: 'people', at: 'P', n: 6 } },
  { id: 'skinner', say: 'm_skinner', board: 'broken', pal: ['rett', 'sving', 'eraser'], goal: { kind: 'people', at: 'P', n: 4 } },
  { id: 'stasjon', say: 'm_stasjon', board: 'nostation', pal: ['rett', 'sving', 'stasjon', 'eraser'], goal: { kind: 'people', at: 'P', n: 4 } },
  { id: 'veksel', say: 'm_veksel', board: 'spur', pal: ['rett', 'sving', 'stasjon', 'veksel_h', 'eraser'], goal: { kind: 'people', at: 'M', n: 4 } },
  { id: 'stein', say: 'm_stein', board: 'spurdone', pal: ['rett', 'sving', 'stasjon', 'veksel_h', 'eraser'], goal: { kind: 'cargo', cargo: 'stein', n: 1 } },
  { id: 'bro', say: 'm_bro', board: 'farm', pal: ['rett', 'sving', 'stasjon', 'veksel_h', 'eraser'], goal: { kind: 'cargo', cargo: 'melk', n: 1 } },
  { id: 'tommer', say: 'm_tommer', board: 'farmdone', pal: ['rett', 'sving', 'stasjon', 'veksel_h', 'veksel_v', 'stopp', 'eraser'], goal: { kind: 'cargo', cargo: 'planker', n: 1 } },
  { id: 'fri', say: 'm_fri', board: 'free', pal: ['rett', 'sving', 'stasjon', 'veksel_h', 'veksel_v', 'stopp', 'kryss', 'eraser'], goal: null, trains: 3 }
];

TB.COLORS = ['#E8443A', '#2F7FE0', '#3BAA4A', '#F5C21B', '#3A3A44', '#FF8A2A', '#8E5BD8', '#F2F2EE'];
TB.MAX_WAGONS = 5;
TB.MAX_TRAINS = 3;

// Byen vokser: én ny bygning for hver levering av planker eller stein.
TB.TOWN_STEPS = ['hus', 'hus', 'butikk', 'hus', 'taarn', 'hus', 'kirke', 'hus', 'hus', 'stadion', 'hus', 'hus'];

// Taletekster. Lydfilene ligger i voice/<nøkkel>.mp3 (lages med tools/make-voice.js).
TB.PHRASES = {
  hello: 'Hei! Velkommen til Togbyggeren! Bygg en jernbane, og kjør toget ditt.',
  mode_build: 'Nå kan du bygge. Dra skinnene ut på bakken. Trykk på en skinne for å snu den.',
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
  switch_M: 'Trykk på den gule spaken, så kjører toget til gruva!',
  switch_T: 'Trykk på den gule spaken, så kjører toget til byen!',
  switch_G: 'Trykk på den gule spaken, så kjører toget til gården!',
  switch_F: 'Trykk på den gule spaken, så kjører toget til skogen!',
  switch_S: 'Trykk på den gule spaken, så kjører toget til sagbruket!',
  switch_P: 'Trykk på den gule spaken, så kjører toget til lekeplassen!',
  shop_hint: 'Trykk på toget til høyre for å koble på vogna i verkstedet.',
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
  info_lek: 'Dette er lekeplassen. Hit vil passasjerene fra byen reise.',
  m_tog: 'Oppdrag: Bygg ditt eget tog! Velg et lokomotiv, koble på en personvogn, og mal toget i fine farger. Trykk på den grønne haken når du er ferdig.',
  m_tog_need: 'Toget trenger en personvogn til passasjerene.',
  m_pass: 'Oppdrag: Kjør passasjerene fra byen til lekeplassen. Toget stopper ved stasjonene. Trykk på den grønne pila for å kjøre.',
  m_skinner: 'Oppdrag: Sporet er ødelagt! Trykk på hammeren, og bygg det ferdig med rette skinner og svinger. Trykk på en skinne for å snu den.',
  m_stasjon: 'Oppdrag: Lekeplassen trenger en stasjon. Toget stopper bare ved en stasjon. Sett stasjonen rett ved siden av lekeplassen.',
  m_veksel: 'Oppdrag: Kjør passasjerer til gruva. Bytt ut den rette skinna med en sporveksel. Når toget kjører, trykker du på den gule spaken for å velge vei.',
  m_stein: 'Oppdrag: Hent stein i gruva, og kjør den til byen. Stein fraktes i godsvogna. Trykk på den gule spaken, så kjører toget opp til gruva.',
  m_bro: 'Oppdrag: Bygg en bro over elva til gården, og hent melk til byen. Melk må fraktes i en tankvogn.',
  m_tommer: 'Oppdrag: Byen trenger planker. Bygg spor til skogen og sagbruket. Hent tømmer i skogen, kjør det til sagbruket, og kjør plankene til byen.',
  m_fri: 'Nå kan du alt! Bygg akkurat hva du vil. Nå kan du også bygge kryss og ha flere tog.',
  m_done: 'Hurra! Du klarte oppdraget! Vil du gå videre, eller leke litt mer her?',
  m_next_hint: 'Trykk på flagget når du vil gå videre til neste oppdrag.',
  m_menu: 'Velg et oppdrag.',
  new_piece: 'Se! Du har fått nye ting å bygge med.',
  reversed: 'Toget snur.',
  reset_hold: 'Hold fingeren på knappen for å starte oppdraget på nytt.',
  reset_done: 'Nå starter vi oppdraget på nytt.',
  clear_hold: 'Hold fingeren på knappen for å fjerne alle skinnene.',
  cleared: 'Nå er alt tomt. Bygg noe nytt!'
};

// Taleklippene som finnes som filer i voice/ (resten bruker enhetens egen norske talesyntese).
// Holdes lik innholdet i voice/ – tools/test.js sjekker det.
// Taleklipp i voice/ laget med Piper (tools/make-voice-piper.js), lyttet gjennom før de ble tatt i bruk.
TB.VOICE_FILES = [
  'hello', 'mode_build', 'mode_drive', 'gap', 'bump', 'water_straight', 'road_straight',
  'cant_build', 'switch_tip', 'wait_block', 'no_room', 'info_skog', 'info_gard', 'info_gruve',
  'info_sag', 'info_by', 'loaded', 'delivered', 'sawing', 'need_tank', 'need_gods', 'switch_M',
  'switch_T', 'switch_G', 'switch_F', 'switch_S', 'switch_P', 'shop_hint', 'town_grows',
  'milk_thanks', 'all_aboard', 'thanks_trip', 'workshop', 'loco_damp', 'loco_el', 'loco_diesel',
  'wagon_gods', 'wagon_tank', 'wagon_person', 'train_full', 'explain_menu', 'damp_1', 'damp_2',
  'damp_3', 'damp_4', 'el_1', 'el_2', 'el_3', 'el_4', 'veksel_1', 'veksel_2', 'veksel_3', 'bom_1',
  'bom_2', 'bom_3', 'bom_4', 'hjul_1', 'hjul_2', 'hjul_3', 'oops', 'sag_1', 'sag_2', 'sag_3',
  'info_lek', 'm_tog', 'm_tog_need', 'm_pass', 'm_skinner', 'm_stasjon', 'm_veksel', 'm_stein',
  'm_bro', 'm_tommer', 'm_fri', 'm_done', 'm_next_hint', 'm_menu', 'new_piece', 'reversed',
  'reset_hold', 'reset_done', 'clear_hold', 'cleared'
];

TB.EXPLAINS = [
  { id: 'damp', steps: 4 },
  { id: 'el', steps: 4 },
  { id: 'veksel', steps: 3 },
  { id: 'bom', steps: 4 },
  { id: 'hjul', steps: 3 },
  { id: 'sag', steps: 3 }
];
