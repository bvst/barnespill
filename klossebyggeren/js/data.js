'use strict';
/* Klossebyggeren – data: byggeplata, fargene, klossene og taletekstene. */
window.KB = window.KB || {};
KB.N = 24;        // byggeplata er N x N knotter
KB.H = 45;        // største høyde, målt i plater (en vanlig kloss er 3 plater høy)

// a: gjennomsiktig farge
KB.COLORS = [
  { id: 'red', hex: '#D92B2B' }, { id: 'orange', hex: '#F58220' }, { id: 'yellow', hex: '#F7C81C' },
  { id: 'lime', hex: '#9ACA3C' }, { id: 'green', hex: '#1F9A4B' }, { id: 'blue', hex: '#1763B8' },
  { id: 'sky', hex: '#58B5E6' }, { id: 'purple', hex: '#8A4DBF' }, { id: 'pink', hex: '#EE7BB0' },
  { id: 'brown', hex: '#7A4A2A' }, { id: 'sand', hex: '#DDC28E' }, { id: 'white', hex: '#F4F4F0' },
  { id: 'gray', hex: '#A3A9AE' }, { id: 'dark', hex: '#5C636B' }, { id: 'black', hex: '#2B2B30' },
  { id: 'tblue', hex: '#8FD3FF', a: 0.55 }, { id: 'tyellow', hex: '#FFE14A', a: 0.6 }, { id: 'tred', hex: '#FF4B3A', a: 0.6 }
];

// w: bredde, d: dybde (knotter), h: høyde (plater). kind bestemmer formen. decals: påmalte felt på sidene.
const GLASS = '#BFE6FF';
const P = [];
const add = (cat, id, w, d, h, kind, extra) => P.push(Object.assign({ cat, id, w, d, h, kind: kind || 'box', studs: true }, extra));
[[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8]].forEach(([d, w]) => add('brick', 'b' + d + 'x' + w, w, d, 3));
[[1, 1], [1, 2], [1, 4], [1, 6], [2, 2], [2, 4], [2, 6], [2, 8], [4, 4], [4, 8]].forEach(([d, w]) => add('plate', 'p' + d + 'x' + w, w, d, 1));
[[1, 1], [1, 2], [2, 2]].forEach(([d, w]) => add('plate', 't' + d + 'x' + w, w, d, 1, 'box', { studs: false }));
[1, 2, 4].forEach((w) => add('roof', 's' + w, w, 2, 3, 'slope'));
[1, 2].forEach((w) => add('roof', 'm' + w, w, 1, 3, 'slope1', { studs: false }));
[2, 4].forEach((w) => add('roof', 'ridge' + w, w, 2, 3, 'ridge', { studs: false }));
add('special', 'r1', 1, 1, 3, 'round');
add('special', 'cone', 1, 1, 3, 'cone');
add('special', 'rp1', 1, 1, 1, 'round');
add('special', 'eye', 1, 1, 3, 'box', { decals: [
  { face: 1, shape: 'ell', x: 0.5, z: 1.5, rx: 0.36, col: '#FFFFFF' }, { face: 1, shape: 'ell', x: 0.5, z: 1.5, rx: 0.16, col: '#1B1B1F' }] });
add('special', 'win2', 2, 1, 6, 'box', { decals: [0, 1].map((i) => i * 2 + 1).reduce((a, f) => a.concat([
  { face: f, x0: 0.22, x1: 1.78, z0: 0.7, z1: 5.3, col: GLASS }, { face: f, x0: 0.94, x1: 1.06, z0: 0.7, z1: 5.3, col: 'self' },
  { face: f, x0: 0.22, x1: 1.78, z0: 2.85, z1: 3.15, col: 'self' }]), []) });
add('special', 'door', 3, 1, 12, 'box', { decals: [1, 3].reduce((a, f) => a.concat([
  { face: f, x0: 0.3, x1: 2.7, z0: 0.5, z1: 11.3, col: 'dark' }, { face: f, x0: 0.7, x1: 2.3, z0: 7.2, z1: 10.3, col: GLASS },
  { face: f, shape: 'ell', x: 2.3, z: 5.4, rx: 0.14, col: '#F7C81C' }]), []) });
add('special', 'arch4', 4, 1, 3, 'arch');
add('special', 'arch6', 6, 1, 15, 'arch');     // en port som er høy nok til at en figur kan gå under
add('special', 'wheels', 4, 2, 4, 'wheels');
add('special', 'fig', 2, 1, 11, 'fig', { studs: false });
KB.PIECES = P;
KB.CATS = ['brick', 'plate', 'roof', 'special'];

// Tekstene stemmen sier. Taleklippene i voice/ lages av tools/make-voice.js.
KB.PHRASES = {
  hello: 'Hei! Vil du bygge helt fritt, eller bygge noe fra byggeboka?',
  free_intro: 'Velg en kloss og en farge. Trykk på plata der du vil sette klossen.',
  free_more: 'Her er byggverket ditt. Bygg videre!',
  t_rotate: 'Nå er klossen snudd.',
  t_erase: 'Trykk på klossen du vil ta bort.',
  t_paint: 'Velg en farge, og trykk på klossen du vil male.',
  t_clear: 'Trykk en gang til for å rydde bort alle klossene.',
  cleared: 'Plata er tom. Hva vil du bygge nå?',
  too_high: 'Høyere går det ikke.',
  book_how: 'Velg riktig kloss nederst, og trykk der det lyser.',
  book_wrong: 'Den klossen passer ikke der. Finn en som har samme form og farge.',
  book_pick: 'Velg en kloss nederst først.',
  good_1: 'Bra!', good_2: 'Fint!', good_3: 'Supert!', good_4: 'Sånn, ja!',
  half: 'Du er halvveis!',
  done: 'Hurra! Du klarte det! Nå kan du bygge videre på den.',
  m_tarn: 'Nå bygger vi et tårn.',
  m_and: 'Nå bygger vi en and.',
  m_tre: 'Nå bygger vi et tre med epler.',
  m_bil: 'Nå bygger vi en bil.',
  m_rakett: 'Nå bygger vi en rakett.',
  m_robot: 'Nå bygger vi en robot.',
  m_hus: 'Nå bygger vi et hus. Det er mange klosser!',
  m_borg: 'Nå bygger vi en stor borg. Den er vanskelig!'
};
