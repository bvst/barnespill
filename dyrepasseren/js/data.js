'use strict';
/* Dyrepasseren – data: dyr, mat, behov, pynt og taletekster. */
window.DP = window.DP || {};

DP.ANIMALS = [
  { id: 'gepard', name: 'Gepard', food: 'kjott', habitat: 'savanne', pitch: 1.0 },
  { id: 'kanin', name: 'Kanin', food: 'gulrot', habitat: 'eng', pitch: 1.1 },
  { id: 'bjorn', name: 'Bjørn', food: 'honning', habitat: 'skog', pitch: 0.88 },
  { id: 'pingvin', name: 'Pingvin', food: 'fisk', habitat: 'is', pitch: 1.05 }
];

DP.FOODS = {
  kjott: { emoji: '🍖' },
  gulrot: { emoji: '🥕' },
  honning: { emoji: '🍯' },
  fisk: { emoji: '🐟' }
};

// Behovene. "min" er hvor mange minutter det tar fra helt fornøyd til at dyret ønsker det igjen.
DP.NEEDS = [
  { id: 'mat', icon: '🍽️', label: 'Mat', min: 5 },
  { id: 'bad', icon: '🛁', label: 'Bad', min: 7 },
  { id: 'lek', icon: '⚽', label: 'Lek', min: 4 },
  { id: 'sove', icon: '🌙', label: 'Sove', min: 8 }
];

// Pynt, gruppert i faner. Hver gruppe har sin egen plass på dyret, så dyret kan ha på seg én ting fra hver.
DP.WEAR_GROUPS = [
  { id: 'head', icon: '👒' },   // hodeplagg
  { id: 'eyes', icon: '👓' },   // briller
  { id: 'neck', icon: '🧣' },   // rundt halsen
  { id: 'top', icon: '👕' },    // gensere
  { id: 'legs', icon: '👖' }    // bukser
];

// Pynt. "stars" er hvor mange stjerner man må ha samlet for å få den.
// Ting med "emoji" tegnes som emoji. Ting med "draw" tegnes med kode i art.js (genser, bukser, noen briller m.m.),
// og "col"/"col2" er fargene, "pat" mønsteret.
DP.ITEMS = [
  // hodeplagg
  { id: 'sloyfe', emoji: '🎀', slot: 'head', stars: 0 },
  { id: 'blomst', emoji: '🌸', slot: 'head', stars: 0 },
  { id: 'hatt', emoji: '🎩', slot: 'head', stars: 2 },
  { id: 'krone', emoji: '👑', slot: 'head', stars: 4 },
  { id: 'caps', emoji: '🧢', slot: 'head', stars: 6 },
  { id: 'bursdagshatt', draw: 'partyhat', col: '#FF5C8A', col2: '#FFD23F', slot: 'head', stars: 1 },
  { id: 'strahatt', emoji: '👒', slot: 'head', stars: 9 },
  { id: 'studenthatt', emoji: '🎓', slot: 'head', stars: 12 },
  // briller
  { id: 'briller', emoji: '🕶️', slot: 'eyes', stars: 1 },
  { id: 'runde_briller', draw: 'glasses', shape: 'round', col: '#2B7DE9', slot: 'eyes', stars: 0 },
  { id: 'hjertebriller', draw: 'glasses', shape: 'heart', col: '#FF4F8B', slot: 'eyes', stars: 3 },
  { id: 'stjernebriller', draw: 'glasses', shape: 'star', col: '#FFB000', slot: 'eyes', stars: 7 },
  // rundt halsen
  { id: 'skjerf', emoji: '🧣', slot: 'neck', stars: 3 },
  { id: 'medalje', emoji: '🏅', slot: 'neck', stars: 8 },
  { id: 'tversloyfe', draw: 'bowtie', col: '#E8423F', col2: '#FFFFFF', slot: 'neck', stars: 0 },
  { id: 'blomsterkrans', draw: 'garland', slot: 'neck', stars: 5 },
  // gensere
  { id: 'genser_rod', draw: 'top', col: '#E8423F', col2: '#B92B28', pat: 'plain', slot: 'top', stars: 0 },
  { id: 'genser_stripet', draw: 'top', col: '#2B7DE9', col2: '#FFFFFF', pat: 'stripes', slot: 'top', stars: 0 },
  { id: 'genser_hjerte', draw: 'top', col: '#3FBF5F', col2: '#FF4F8B', pat: 'heart', slot: 'top', stars: 2 },
  { id: 'genser_stjerne', draw: 'top', col: '#FFC83D', col2: '#FF8A1F', pat: 'star', slot: 'top', stars: 5 },
  { id: 'genser_prikket', draw: 'top', col: '#9B5DE5', col2: '#FFFFFF', pat: 'dots', slot: 'top', stars: 8 },
  { id: 'genser_regnbue', draw: 'top', col: '#E8423F', pat: 'rainbow', slot: 'top', stars: 11 },
  // bukser
  { id: 'bukse_bla', draw: 'legs', col: '#3D6FB6', col2: '#F2C14E', pat: 'jeans', slot: 'legs', stars: 0 },
  { id: 'bukse_rod', draw: 'legs', col: '#E8423F', col2: '#B92B28', pat: 'plain', slot: 'legs', stars: 0 },
  { id: 'bukse_rutete', draw: 'legs', col: '#3E9B4F', col2: '#F2D24B', pat: 'check', slot: 'legs', stars: 4 },
  { id: 'bukse_rosa', draw: 'legs', col: '#FF8FB8', col2: '#FFFFFF', pat: 'dots', slot: 'legs', stars: 7 },
  { id: 'bukse_gul', draw: 'legs', col: '#FFC83D', col2: '#E89B00', pat: 'stripes', slot: 'legs', stars: 10 }
];

// Taletekster. Lydfilene ligger i voice/<nøkkel>.mp3 (lages med tools/make-voice.js).
// Mangler en fil, prøver spillet enhetens egen norske talesyntese i stedet.
DP.PHRASES = {
  hello: 'Hei! Hvem vil du passe på i dag?',
  hi_gepard: 'Hei! Jeg er Gepard!',
  hi_kanin: 'Hei! Jeg er Kanin!',
  hi_bjorn: 'Hei! Jeg er Bjørn!',
  hi_pingvin: 'Hei! Jeg er Pingvin!',
  wish_mat: 'Jeg er så sulten!',
  wish_bad: 'Jeg er skitten!',
  wish_lek: 'Jeg vil leke!',
  wish_sove: 'Jeg er trøtt.',
  wish_none: 'Jeg har det kjempefint!',
  want_gepard: 'Jeg vil ha kjøtt!',
  want_kanin: 'Jeg vil ha gulrot!',
  want_bjorn: 'Jeg vil ha honning!',
  want_pingvin: 'Jeg vil ha fisk!',
  food_go: 'Gi meg mat! Dra maten til meg.',
  no_thanks: 'Nei takk!',
  yum: 'Nam nam! Så godt!',
  full: 'Nå er jeg mett!',
  bath_go: 'Vask bort skitten med svampen!',
  shower: 'Nå kan du dusje meg!',
  clean: 'Nå er jeg helt ren!',
  play_go: 'Kast ballen til meg!',
  caught: 'Fanget!',
  fun: 'Så gøy!',
  sleep_go: 'Slå av lyset, så jeg kan sove.',
  not_tired: 'Jeg er ikke trøtt nå!',
  goodnight: 'God natt!',
  goodmorning: 'God morgen!',
  happy: 'Tusen takk! Jeg er så glad!',
  star: 'Du fikk en stjerne!',
  new_item: 'Hurra! Du har fått ny pynt!',
  dress_go: 'Hva skal jeg ha på meg?',
  locked: 'Samle flere stjerner for å få denne!',
  tickle: 'Hihi! Det kiler!',
  pretty: 'Så fin jeg ble!'
};

// Taleklipp som finnes som filer i voice/. Står det ingen her, brukes enhetens egen norske stemme.
// De første ElevenLabs-klippene ble laget med en engelsk stemme og hørtes danske ut, så de er tatt bort.
// Nye klipp MÅ lages med en norsk stemme (se tools/make-voice.js og README).
// Taleklipp i voice/ laget med Piper (tools/make-voice-piper.js), lyttet gjennom før de ble tatt i bruk.
DP.VOICE_FILES = [
  'hello', 'hi_gepard', 'hi_kanin', 'hi_bjorn', 'hi_pingvin', 'wish_mat', 'wish_bad', 'wish_lek',
  'wish_sove', 'wish_none', 'want_gepard', 'want_kanin', 'want_bjorn', 'want_pingvin', 'food_go',
  'no_thanks', 'yum', 'full', 'bath_go', 'shower', 'clean', 'play_go', 'caught', 'fun', 'sleep_go',
  'not_tired', 'goodnight', 'goodmorning', 'happy', 'star', 'new_item', 'dress_go', 'locked',
  'tickle', 'pretty'
];

DP.HABITATS = {
  savanne: { sky: ['#FFC37A', '#FFF1D2'], sun: '#FFF4B0', far: '#E9B27C', ground: '#D6A45E', top: '#B9B84A', deco: 'savanne' },
  eng: { sky: ['#6EC3F2', '#DDF3FF'], sun: '#FFF7B0', far: '#9FD0B0', ground: '#77BE66', top: '#5BC14A', deco: 'eng' },
  skog: { sky: ['#86C9CF', '#E8F6EA'], sun: '#FFF7C8', far: '#6F9F7E', ground: '#4F8E45', top: '#4C9C3A', deco: 'skog' },
  is: { sky: ['#93B9EC', '#F0F7FF'], sun: '#FFFFFF', far: '#C4D6EE', ground: '#E8F1FB', top: '#FFFFFF', deco: 'is' }
};
