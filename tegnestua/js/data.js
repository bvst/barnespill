'use strict';
/* Tegnestua – data: farger, stempler og alt som blir sagt. */
const TS = (typeof window !== 'undefined' ? window : globalThis).TS = {};

TS.COLORS = [
  { id: 'rod', hex: '#F4433A' },
  { id: 'oransje', hex: '#FF9320' },
  { id: 'gul', hex: '#FFD92E' },
  { id: 'lysegronn', hex: '#8ADB3C' },
  { id: 'gronn', hex: '#1FA85A' },
  { id: 'lysebla', hex: '#55C8F5' },
  { id: 'bla', hex: '#2B63E0' },
  { id: 'lilla', hex: '#9A4FE0' },
  { id: 'rosa', hex: '#FF7EB6' },
  { id: 'brun', hex: '#9A5B2E' },
  { id: 'svart', hex: '#26212E' },
  { id: 'hvit', hex: '#FFFFFF' },
  { id: 'regnbue', hex: 'rainbow' }
];

TS.STAMPS = ['⭐', '❤️', '🌸', '🦋', '🐱', '🐶', '🚗', '🚀', '🌈', '☀️', '🍎', '🎈'];

TS.MODES = [
  { id: 'fritt', icon: '🖍️', name: 'Tegn fritt', bg: '#FFD6A0' },
  { id: 'farge', icon: '🎨', name: 'Fargelegg', bg: '#BFE8A8' },
  { id: 'tryll', icon: '✨', name: 'Trylletegning', bg: '#C9B8F5' },
  { id: 'prikk', icon: '🔢', name: 'Prikk til prikk', bg: '#A9DDF7' },
  { id: 'levende', icon: '🐟', name: 'Levende tegning', bg: '#9FE3D6' },
  { id: 'galleri', icon: '🖼️', name: 'Mine tegninger', bg: '#FFC2D4' }
];

// Alt som blir sagt. Finnes voice/<nøkkel>.mp3, brukes den. Ellers leser enhetens norske stemme teksten.
TS.PHRASES = {
  mode_fritt: 'Tegn akkurat hva du vil!',
  mode_farge: 'Velg et bilde, og fargelegg det!',
  mode_tryll: 'Trylletegning! Tegn, og se hva som skjer!',
  mode_prikk: 'Prikk til prikk! Finn tallet én, og følg tallene.',
  mode_levende: 'Trykk på en knapp og tegn noe. Så blir tegningen levende!',
  mode_galleri: 'Her er tegningene dine!',
  farge_go: 'Trykk for å fylle med farge, eller tegn med fingeren.',
  saved: 'Tegningen er lagret!',
  fine1: 'Så fint!',
  fine2: 'Wow, så flott!',
  fine3: 'Nydelig!',
  empty: 'Tegn noe først!',
  gallery_empty: 'Her er det tomt. Lag en tegning, og trykk på den grønne knappen!',
  draw_sky: 'Tegn noe som kan fly!',
  draw_land: 'Tegn noe som går eller kjører!',
  draw_sea: 'Tegn noe som bor i havet!',
  alive: 'Se! Nå lever tegningen din!',
  erase_mode: 'Trykk på en tegning for å ta den bort.',
  next: 'Trykk på pila for å prøve en ny!',
  c_rod: 'Rød', c_oransje: 'Oransje', c_gul: 'Gul', c_lysegronn: 'Lysegrønn', c_gronn: 'Grønn',
  c_lysebla: 'Lyseblå', c_bla: 'Blå', c_lilla: 'Lilla', c_rosa: 'Rosa', c_brun: 'Brun',
  c_svart: 'Svart', c_hvit: 'Hvit', c_regnbue: 'Regnbue!',
  n1: 'Én', n2: 'To', n3: 'Tre', n4: 'Fire', n5: 'Fem', n6: 'Seks', n7: 'Sju', n8: 'Åtte', n9: 'Ni', n10: 'Ti',
  n11: 'Elleve', n12: 'Tolv', n13: 'Tretten', n14: 'Fjorten',
  d_drage: 'Det ble en drage!',
  d_hus: 'Det ble et hus!',
  d_bat: 'Det ble en seilbåt!',
  d_fisk: 'Det ble en fisk!',
  d_rakett: 'Det ble en rakett!',
  d_katt: 'Det ble en katt!',
  d_stjerne: 'Det ble en stjerne!',
  d_hjerte: 'Det ble et hjerte!',
  d_juletre: 'Det ble et juletre!',
  d_sommerfugl: 'Det ble en sommerfugl!'
};

// Taleklippene i voice/ er laget med Piper (se tools/make-voice.js). Mangler et klipp, leser enhetens stemme teksten.
TS.VOICE_FILES = Object.keys(TS.PHRASES);

if (typeof module !== 'undefined') module.exports = TS;
