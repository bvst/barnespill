'use strict';
/* Flyskolen – data: flyene, delene, «Hvordan virker det?» og taletekstene. */
window.FLY = window.FLY || {};

// Fart er i «flyenheter» per sekund (et fly er 300 enheter langt). kmt er tallet som vises på fartsmåleren ved full gass.
FLY.PLANES = [
  { id: 'prop', name: 'Propellflyet', color: '#E8443A', vmax: 520, vto: 260, pitch: 0.42, ceil: 1700, kmt: 220, accel: 0.55, gear: false, ground: 75 },
  { id: 'pass', name: 'Passasjerflyet', color: '#2F6FD0', vmax: 900, vto: 600, pitch: 0.3, ceil: 4200, kmt: 900, accel: 0.32, gear: true, ground: 53 },
  { id: 'jager', name: 'Jagerflyet', color: '#8E9AAB', vmax: 1300, vto: 560, pitch: 0.7, ceil: 6500, kmt: 1100, accel: 0.8, gear: true, ground: 47, ab: 2300 }
];
FLY.PLANE = {}; for (const p of FLY.PLANES) FLY.PLANE[p.id] = p;

// Delene som settes på i verkstedet (kroppen står der fra før), og hva stemmen sier om hver del.
FLY.PARTS = ['hale', 'hjul', 'kropp', 'motor', 'vinge'];
FLY.PART_SAY = {
  prop: { kropp: 'p_prop_kropp', vinge: 'p_prop_vinge', hale: 'p_hale', motor: 'p_prop_motor', hjul: 'p_prop_hjul' },
  pass: { kropp: 'p_pass_kropp', vinge: 'p_pass_vinge', hale: 'p_hale', motor: 'p_pass_motor', hjul: 'p_hjul_inn' },
  jager: { kropp: 'p_jager_kropp', vinge: 'p_jager_vinge', hale: 'p_jager_hale', motor: 'p_jager_motor', hjul: 'p_hjul_inn' }
};

FLY.EXPLAINS = [
  { id: 'vinge', steps: 4 },
  { id: 'propell', steps: 4 },
  { id: 'jet', steps: 4 },
  { id: 'ror', steps: 4 }
];

FLY.PHRASES = {
  hello: 'Hei, og velkommen til Flyskolen! Velg et fly.',
  name_prop: 'Propellflyet. Det er lite og lett, og flyr ikke så fort.',
  name_pass: 'Passasjerflyet. Det er kjempestort, og tar med mange mennesker på ferie.',
  name_jager: 'Jagerflyet. Det er det raskeste flyet, og kan fly fortere enn lyden.',
  build_go: 'Flyet mangler noen deler. Dra delene på plass!',
  build_done: 'Flyet er ferdig! Trykk på den grønne knappen for å fly.',
  tap_parts: 'Trykk på delene på flyet, så forteller jeg hva de gjør.',

  p_prop_kropp: 'Kroppen. Her inne sitter piloten og styrer.',
  p_prop_vinge: 'Vingene. De løfter flyet opp i lufta.',
  p_hale: 'Halen. Den holder flyet stødig. Rorene på halen styrer flyet.',
  p_prop_motor: 'Propellen. Motoren snurrer den rundt, og den drar flyet framover.',
  p_prop_hjul: 'Hjulene. Flyet ruller på dem når det letter og lander. På dette flyet er hjulene ute hele tiden.',
  p_pass_kropp: 'Kroppen. Her inne sitter alle passasjerene. Pilotene sitter helt foran.',
  p_pass_vinge: 'De store vingene løfter det tunge flyet. Inni vingene ligger drivstoffet.',
  p_pass_motor: 'Jetmotoren. Den suger inn luft foran, og blåser den ut bak.',
  p_hjul_inn: 'Hjulene. Flyet trekker dem inn i magen når det flyr.',
  p_jager_kropp: 'Kroppen er spiss og glatt. Da kan flyet fly kjempefort.',
  p_jager_vinge: 'Vingene er korte og skrå. Det er bra når flyet skal fly veldig fort.',
  p_jager_hale: 'To halefinner holder jagerflyet stødig, også når det svinger brått.',
  p_jager_motor: 'Jetmotoren med etterbrenner. Den lager en lang flamme og gir kjempefart.',

  f_gas: 'Skyv gassen helt opp, så flyet får fart.',
  f_morefart: 'Flyet må ha mer fart før det kan lette.',
  f_pull: 'Nå går det fort nok! Hold fingeren over flyet, så letter det.',
  f_fly: 'Du flyr! Lufta under vingene løfter flyet.',
  f_steer: 'Hold fingeren over flyet for å fly opp, og under flyet for å fly ned.',
  f_stars: 'Fang stjernene!',
  f_gear_up: 'Trykk på hjulknappen, så trekker flyet inn hjulene.',
  f_gear_in: 'Hjulene er inne. Nå glir flyet lettere gjennom lufta.',
  f_gear_out: 'Hjulene er ute. Klar for landing!',
  f_stall: 'Oi, det går for sakte! Vingene trenger fart for å løfte. Gi mer gass!',
  f_top: 'Høyere kommer vi ikke. Her oppe er lufta for tynn.',
  f_airport: 'Der framme er flyplassen! Ta ned farten litt, og hold fingeren nede på rullebanen.',
  f_gear_remind: 'Husk hjulene! Trykk på hjulknappen.',
  f_noland: 'Her kan vi ikke lande. Fly videre til rullebanen.',
  f_brake: 'Dra gassen helt ned, så bremser flyet.',
  f_landed: 'For en fin landing! Bra jobba, pilot!',
  f_prop_tip: 'Hører du propellen? Den snurrer rundt og drar flyet framover.',
  f_pass_board: 'Passasjerene går om bord. Snart er vi klare for avgang!',
  f_pass_heavy: 'Passasjerflyet er tungt. Det trenger mye fart og en lang rullebane.',
  f_pass_clouds: 'Nå er vi over skyene! Her oppe skinner sola alltid, og lufta er rolig.',
  f_pass_arrive: 'Vi er framme! Passasjerene sier tusen takk for turen.',
  f_jager_ab: 'Trykk på flammen! Da tenner du etterbrenneren og får kjempefart.',
  f_jager_boom: 'Pang! Det var lydmuren. Nå flyr du fortere enn lyden!',
  f_loop: 'Jippi, en loop!',

  explain_menu: 'Hvordan virker det? Velg noe du vil vite mer om.',
  vinge_1: 'Dette er vingen sett fra siden. Den er rund foran og spiss bak.',
  vinge_2: 'Når flyet får fart, strømmer lufta forbi vingen. Vingen bøyer lufta nedover.',
  vinge_3: 'Når vingen dytter lufta ned, dytter lufta vingen opp. Det heter løft.',
  vinge_4: 'Nå kan du prøve! Dra gassen opp og ned. Mer fart gir mer løft. Når løftet er sterkere enn tyngden, flyr flyet.',
  propell_1: 'Propellen har blader som står litt på skrå, akkurat som på en vifte.',
  propell_2: 'Motoren snurrer propellen rundt, kjempefort.',
  propell_3: 'Bladene skyver lufta bakover. Da blir flyet dratt framover.',
  propell_4: 'Trykk på propellen mange ganger, og se hvor fort du får den til å snurre!',
  jet_1: 'Dette er en jetmotor sett inni. Foran sitter en stor vifte som suger inn luft.',
  jet_2: 'Så blir lufta klemt hardt sammen, så den får veldig liten plass.',
  jet_3: 'Her sprutes det inn drivstoff som brenner. Lufta blir glovarm, og vil ut!',
  jet_4: 'Den varme lufta fyker ut bak, og da skyves flyet framover. Akkurat som en ballong du slipper! Trykk på ballongen.',
  ror_1: 'Piloten styrer flyet med en spak. Spaken flytter på små klaffer som heter ror. Dra i spaken!',
  ror_2: 'Høyderoret sitter bak på halen. Det vipper nesa opp eller ned.',
  ror_3: 'Balanserorene sitter ute på vingene. Når det ene går opp og det andre ned, legger flyet seg på siden og svinger.',
  ror_4: 'Sideroret sitter på halefinnen. Det peker nesa mot høyre eller venstre.'
};
