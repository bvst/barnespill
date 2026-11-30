'use strict';
/* Togreisen – et offline togspill for barn.
 * Du er lokfører: kjør toget gjennom mange landskap, se på dyrene, tut i fløyta
 * og stopp på stasjonene så passasjerene kan gå på og av.
 * Ingen eksterne filer: landskap og tog tegnes med kode, dyrene er emoji og
 * all lyd lages med Web Audio. */
(function () {

// ---------- Hjelpere ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x) { const i = Math.floor(x), f = x - i; return lerp(hash(i), hash(i + 1), smooth(f)); }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { return t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function rgb(c, a) { return a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); }
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const store = {
  get(k, d) { try { const v = localStorage.getItem('togreisen_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('togreisen_' + k, JSON.stringify(v)); } catch (e) { /* privat modus */ } }
};
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';

// ---------- Dyrene ----------
// type: walk (går fram og tilbake), stand, hop, fly (i lufta), flutter (lavt flygende),
//       swim (i vannet), jump (hopper opp av vannet), peek (gjemmer seg – kommer fram når du tuter)
const A = (e, name, type, extra) => Object.assign({ e, name, type, big: 1 }, extra || {});
const ANIMALS = {
  hund: A('🐕', 'Hund', 'walk'), katt: A('🐈', 'Katt', 'stand'), due: A('🕊️', 'Due', 'fly'),
  and: A('🦆', 'And', 'swim'), mus: A('🐁', 'Mus', 'peek', { cover: 'hole', big: .7 }),
  ku: A('🐄', 'Ku', 'stand', { big: 1.3 }), sau: A('🐑', 'Sau', 'walk'), gris: A('🐖', 'Gris', 'walk'),
  hone: A('🐔', 'Høne', 'walk', { big: .8 }), hest: A('🐎', 'Hest', 'stand', { big: 1.3 }), kanin: A('🐇', 'Kanin', 'hop', { big: .8 }),
  elg: A('', 'Elg', 'stand', { big: 1.45, vec: 'elg' }), rev: A('', 'Rev', 'walk', { big: 1, vec: 'rev' }), ekorn: A('🐿️', 'Ekorn', 'hop', { big: .75 }),
  ugle: A('🦉', 'Ugle', 'peek', { cover: 'bush' }), pinnsvin: A('🦔', 'Pinnsvin', 'walk', { big: .75 }), bjorn: A('', 'Bjørn', 'peek', { cover: 'bush', big: 1.3, vec: 'bjorn' }),
  rein: A('🦌', 'Rein', 'walk', { big: 1.25 }), orn: A('🦅', 'Ørn', 'fly', { big: 1.1 }), geit: A('🐐', 'Geit', 'hop'),
  ulv: A('', 'Ulv', 'peek', { cover: 'rock', big: 1.2, vec: 'ulv' }),
  hval: A('🐋', 'Hval', 'jump', { big: 1.9 }), sel: A('🦭', 'Sel', 'swim', { big: 1.1 }), fisk: A('🐟', 'Fisk', 'jump', { big: .7 }),
  krabbe: A('🦀', 'Krabbe', 'swim', { big: .8 }), make: A('🐦', 'Måke', 'fly', { big: .8 }),
  isbjorn: A('', 'Isbjørn', 'walk', { big: 1.5, vec: 'isbjorn' }),
  // Safari i Øst-Afrika
  love: A('', 'Løve', 'stand', { big: 1.35, vec: 'love', herd: [1, 3] }), sjiraff: A('', 'Sjiraff', 'walk', { big: 1.45, vec: 'sjiraff', herd: [1, 3] }),
  sebra: A('', 'Sebra', 'walk', { big: 1.3, vec: 'sebra', herd: [2, 5] }), gnu: A('', 'Gnu', 'walk', { big: 1.3, vec: 'gnu', herd: [3, 6] }),
  gepard: A('', 'Gepard', 'walk', { big: 1.25, vec: 'gepard', spd: 3 }), struts: A('', 'Struts', 'walk', { big: 1.3, vec: 'struts', spd: 1.6 }),
  vortesvin: A('', 'Vortesvin', 'walk', { big: 1, vec: 'vortesvin', herd: [1, 3] }),
  elefant: A('🐘', 'Elefant', 'walk', { big: 1.8, herd: [2, 4] }), neshorn: A('🦏', 'Neshorn', 'stand', { big: 1.5 }),
  boffel: A('🐃', 'Bøffel', 'stand', { big: 1.45, herd: [2, 4] }), hyene: A('', 'Hyene', 'walk', { big: 1.15, vec: 'hyene', herd: [1, 3] }),
  impala: A('', 'Impala', 'hop', { big: 1.2, vec: 'impala', herd: [3, 6] }), leopard: A('🐆', 'Leopard', 'peek', { cover: 'bush', big: 1.2 }),
  flodhest: A('🦛', 'Flodhest', 'swim', { big: 1.6 }), krokodille: A('🐊', 'Krokodille', 'peek', { cover: 'eyes', big: 1.3 }),
  flamingo: A('🦩', 'Flamingo', 'stand', { big: 1.1, herd: [3, 6] }), fiskeorn: A('🦅', 'Fiskeørn', 'fly', { big: 1.1 }),
  frosk: A('', 'Frosk', 'swim', { big: .8, vec: 'frosk' }),
  gorilla: A('🦍', 'Gorilla', 'stand', { big: 1.4, herd: [1, 3] }), ape: A('🐒', 'Ape', 'hop'), papegoye: A('🦜', 'Papegøye', 'fly'),
  kameleon: A('🦎', 'Kameleon', 'peek', { cover: 'bush', big: .8 }), slange: A('🐍', 'Slange', 'peek', { cover: 'bush' }),
  sommerfugl: A('🦋', 'Sommerfugl', 'flutter', { big: .7 }),
  // Jorda rundt
  delfin: A('🐬', 'Delfin', 'jump', { big: 1.3 }), skilpadde: A('🐢', 'Skilpadde', 'swim'), blekksprut: A('🐙', 'Blekksprut', 'peek', { cover: 'ripple' }),
  hai: A('🦈', 'Hai', 'swim', { big: 1.4 }), tropefisk: A('🐠', 'Tropisk fisk', 'jump', { big: .7 }),
  panda: A('', 'Panda', 'peek', { cover: 'bush', big: 1.3, vec: 'panda' }), tiger: A('🐅', 'Tiger', 'walk', { big: 1.4 }),
  pafugl: A('🦚', 'Påfugl', 'walk', { big: 1.1 }), orangutang: A('🦧', 'Orangutang', 'hop', { big: 1.1 }),
  kenguru: A('🦘', 'Kenguru', 'hop', { big: 1.2 }), koala: A('', 'Koala', 'peek', { cover: 'bush', big: 1.1, vec: 'koala' }),
  edderkopp: A('🕷️', 'Edderkopp', 'walk', { big: .6 }),
  bison: A('🦬', 'Bison', 'walk', { big: 1.5, fb: '🐃' }), vaskebjorn: A('', 'Vaskebjørn', 'peek', { cover: 'bush', big: 1.1, vec: 'vaskebjorn' }),
  stinkdyr: A('🦨', 'Stinkdyr', 'walk', { big: .85 }), lama: A('🦙', 'Lama', 'stand', { big: 1.3 }),
  pingvin: A('🐧', 'Pingvin', 'walk', { big: .9 })
};

// ---------- Landskapene ----------
// far/mid: [terrengtype, farge, høyde, snø]
const BIOMES = {
  // --- Norge ---
  oslo: { name: 'Oslo', area: 'Byen', icon: '🏙️', welcome: 'Byen',
    sky: ['#5fb2ee', '#dff3ff'], far: ['skyline', '#9fb0c6', 210], mid: ['hills', '#7fb06c', 70],
    near: '#74b35a', ground: '#7fc260', trees: ['round', 'birch'], treeRate: .45,
    props: ['🏠', '🏢', '🏡', '⛪', '🏬', '🏫'], propSize: [70, 120], deco: ['🌷', '🌼'],
    poles: true, crossing: true, river: true, wall: '#f0dcb0',
    animals: ['hund', 'katt', 'due', 'and', 'mus'], pax: ['🐶', '🐱', '👧', '👴', '👩', '🧒'] },
  gard: { name: 'Hamar', area: 'Gården', icon: '🚜', welcome: 'På gården',
    sky: ['#59aef0', '#e7f7ff'], far: ['hills', '#8fb7c9', 150], mid: ['hills', '#6fae4f', 90],
    near: '#8cc84b', ground: '#8fcf55', trees: ['round', 'birch'], treeRate: .35,
    props: ['🚜', '🌻', '🌾'], propSize: [40, 70], marks: [['barn', 'near', 4], ['hay', 'near', 8]],
    deco: ['🌼', '🌾', '🌻'], poles: true, crossing: true, fence: true, wall: '#c9463d',
    animals: ['ku', 'sau', 'gris', 'hone', 'hest', 'kanin'], pax: ['🐮', '🐷', '🐔', '🐴', '👩‍🌾'] },
  skog: { name: 'Trysil', area: 'Skogen', icon: '🌲', welcome: 'Inn i skogen',
    sky: ['#79bcd8', '#e3f4ea'], far: ['hills', '#5f8f7a', 200], mid: ['hills', '#2f6e46', 110],
    near: '#4f9a45', ground: '#5aa64a', trees: ['pine', 'pine', 'pine', 'birch'], treeRate: .95, treeGap: .55,
    props: ['🪨'], propSize: [40, 60], deco: ['🍄', '🌿', '🪨', '🫐'], poles: true, weather: 'rain', river: true, wall: '#b5813f',
    animals: ['elg', 'rev', 'ekorn', 'ugle', 'pinnsvin', 'bjorn'], pax: ['🦊', '🐻', '🐰', '🐿️'] },
  fjell: { name: 'Dovre', area: 'Fjellet', icon: '⛰️', welcome: 'Opp på fjellet',
    sky: ['#6aa6e8', '#f2ead8'], far: ['peaks', '#7f8fae', 300, 1], mid: ['peaks', '#8a9a80', 150, .4],
    near: '#9bb07a', ground: '#a3b77c', trees: ['pine', 'birch'], treeRate: .35, treeGap: 1.4,
    props: ['🪨'], propSize: [40, 80], marks: [['cabin', 'near', 4]], deco: ['🪨', '🌸'], poles: true, tunnel: true, wall: '#c0463a',
    animals: ['rein', 'orn', 'geit', 'ulv'], pax: ['🐐', '🐺', '🧑', '👵'] },
  fjord: { name: 'Geiranger', area: 'Fjorden', icon: '🌊', welcome: 'Over fjorden',
    sky: ['#8a8fd8', '#ffcf98'], sunLow: 1, far: ['peaks', '#6f7fa0', 330, 1], mid: ['peaks', '#4f7a5a', 200, .3],
    near: '#5f9a55', ground: '#6aa65a', midWater: true, fgWater: true, water: '#2f6f9f',
    trees: ['pine'], treeRate: 0, marks: [['waterfall', 'mid', 5], ['boat', 'near', 5], ['lighthouse', 'near', 1]], wall: '#e8e2d0',
    animals: ['hval', 'sel', 'fisk', 'krabbe', 'make'], pax: ['🐸', '🐱', '🧔', '👱‍♀️'] },
  svalbard: { name: 'Longyearbyen', area: 'Svalbard', icon: '❄️', welcome: 'Svalbard',
    sky: ['#0b1a3a', '#2f5486'], night: .75, aurora: 1, weather: 'snow',
    far: ['peaks', '#c8d4ea', 250, 1], mid: ['hills', '#e6eef8', 70, 1], near: '#eef4fb', ground: '#f4f8fd',
    midWater: true, water: '#1f3f6a', trees: [], treeRate: 0, marks: [['house', 'near', 7], ['ice', 'near', 8]],
    deco: ['❄️'], poles: true, wall: '#3d78c8',
    animals: ['isbjorn', 'rein', 'sel', 'hval'], pax: ['🐻‍❄️', '🧑‍🔬', '👨'] },
  // --- Safari i Øst-Afrika ---
  mara: { name: 'Masai Mara', area: 'Kenya', icon: '🌍', welcome: 'Safari i Kenya',
    sky: ['#6fb8ea', '#fff0c8'], sunLow: .3, far: ['flat', '#b9a37a', 40], mid: ['hills', '#b8a050', 35],
    near: '#c9b45a', ground: '#d2bb62', trees: ['acacia', 'acacia', 'acacia', 'baobab'], treeRate: .5, treeGap: 1.3,
    props: ['🛖', '🪨'], propSize: [40, 70], deco: ['🌾', '🪨', '🌾'], wall: '#d9a35a',
    animals: ['love', 'sjiraff', 'sebra', 'gnu', 'gepard', 'struts', 'vortesvin'], pax: ['🦁', '🦓', '👧🏾', '👦🏿', '👩🏾'] },
  serengeti: { name: 'Serengeti', area: 'Tanzania', icon: '🦏', welcome: 'Tanzania og Kilimanjaro',
    sky: ['#f6a650', '#ffe7b0'], sunLow: .5, far: ['flat', '#c9a77a', 40], mid: ['hills', '#c0a050', 30],
    near: '#c8b25a', ground: '#d4bb62', trees: ['acacia', 'acacia', 'baobab'], treeRate: .45, treeGap: 1.5,
    props: ['🪨'], propSize: [40, 70], marks: [['volcano', 'far', 1]], deco: ['🌾', '🪨'], wall: '#d99a4a',
    animals: ['elefant', 'neshorn', 'boffel', 'hyene', 'impala', 'leopard'], pax: ['🐘', '🐵', '👧🏿', '👨🏾'] },
  victoria: { name: 'Entebbe', area: 'Uganda', icon: '🦛', welcome: 'Victoriasjøen i Uganda',
    sky: ['#e57f5a', '#ffd39a'], sunLow: 1, far: ['hills', '#8fa070', 80], mid: ['hills', '#5f8f45', 60],
    near: '#6fa64a', ground: '#78b050', fgWater: true, water: '#3f7f8f', trees: ['palm', 'round'], treeRate: .7,
    marks: [['reeds', 'near', 14], ['boat', 'near', 3]], wall: '#c9a05a',
    animals: ['flodhest', 'krokodille', 'flamingo', 'fiskeorn', 'frosk'], pax: ['🐸', '🐵', '👦🏿', '👩🏿'] },
  rwanda: { name: 'Musanze', area: 'Rwanda', icon: '🦍', welcome: 'Gorillaskogen i Rwanda',
    sky: ['#5fae9c', '#d8f0d0'], far: ['peaks', '#4f7a6a', 290], mid: ['canopy', '#2a6a3a', 150],
    near: '#3f8a3a', ground: '#4a9440', trees: ['jungle', 'jungle', 'bamboo', 'palm'], treeRate: 1, treeGap: .5,
    props: ['🌺'], propSize: [30, 40], deco: ['🌺', '🌿', '🍄'], weather: 'rain', river: true, tunnel: true, wall: '#8f6a3a',
    animals: ['gorilla', 'ape', 'papegoye', 'kameleon', 'sommerfugl', 'slange'], pax: ['🐵', '🦜', '👧🏾', '👴🏿'] },
  // --- Jorda rundt ---
  hav: { name: 'Hawaii', area: 'Havet', icon: '🐬', welcome: 'Ut på havet',
    sky: ['#3fa9f0', '#d6f3ff'], far: ['islands', '#5f9f7f', 70], mid: ['islands', '#4f9f5f', 60],
    near: '#e8d49a', ground: '#f0dca0', midWater: true, fgWater: true, water: '#2b86c8',
    trees: [], treeRate: 0, marks: [['boat', 'near', 6], ['island', 'near', 4], ['lighthouse', 'near', 1]], wall: '#f3e1b5',
    animals: ['delfin', 'skilpadde', 'blekksprut', 'hai', 'tropefisk'], pax: ['🐢', '🐬', '👩', '🧒'] },
  kina: { name: 'Chengdu', area: 'Kina', icon: '🎋', welcome: 'Kina',
    sky: ['#9cc4dc', '#f0f3e6'], far: ['karst', '#8fa8a8', 300], mid: ['karst', '#5f8f6a', 170],
    near: '#6fae5a', ground: '#78b65f', trees: ['bamboo', 'bamboo', 'round'], treeRate: .8, treeGap: .8,
    props: ['🏯', '🏮'], propSize: [60, 110], deco: ['🌸', '🌿'], poles: true, tunnel: true, wall: '#c8402e',
    animals: ['panda', 'tiger', 'pafugl', 'orangutang'], pax: ['🐼', '🐯', '👧', '👴'] },
  australia: { name: 'Uluru', area: 'Australia', icon: '🦘', welcome: 'Australia',
    sky: ['#3b9de8', '#ffe6c0'], far: ['mesas', '#c8704a', 90], mid: ['flat', '#c8804f', 30],
    near: '#d38a52', ground: '#dc9a5c', trees: ['eucalyptus'], treeRate: .45, treeGap: 1.6,
    props: ['🪨'], propSize: [30, 60], marks: [['uluru', 'far', 1]], deco: ['🪨', '🌵'], poles: true, river: true, wall: '#e3b07a',
    animals: ['kenguru', 'koala', 'edderkopp', 'krokodille'], pax: ['🐨', '🦘', '🧑', '👩'] },
  amerika: { name: 'Grand Canyon', area: 'Amerika', icon: '🦬', welcome: 'Amerika',
    sky: ['#f08a4b', '#ffd9a0'], sunLow: .8, far: ['mesas', '#c25a3a', 220], mid: ['mesas', '#d07a45', 120],
    near: '#d6a46a', ground: '#dcae74', trees: ['cactus'], treeRate: .4, treeGap: 1.6,
    props: ['🪨', '⛺'], propSize: [40, 60], deco: ['🌵', '🪨'], poles: true, crossing: true, wall: '#b8673e',
    animals: ['bison', 'vaskebjorn', 'stinkdyr', 'orn', 'lama'], pax: ['🤠', '🦝', '🐴', '👧'] },
  sydpolen: { name: 'Sydpolen', area: 'Antarktis', icon: '🐧', welcome: 'Sydpolen',
    sky: ['#20305e', '#8aa6d6'], night: .55, aurora: .8, weather: 'snow',
    far: ['ice', '#dfe8f7', 130], mid: ['ice', '#f2f7ff', 60], near: '#f2f7ff', ground: '#f5f9ff',
    midWater: true, water: '#2a4f80', trees: [], treeRate: 0, marks: [['ice', 'near', 10]], deco: ['❄️'], wall: '#d8403a',
    animals: ['pingvin', 'sel', 'hval'], pax: ['🐧', '🧑‍🔬', '👩‍🔬'] }
};

const JOURNEYS = [
  { id: 'norge', name: 'Gjennom Norge', go: 'Vi reiser gjennom Norge', text: 'By, gård, skog, fjell, fjord og nordlys', strip: '🏙️🐄🌲⛰️🌊🌌',
    biomes: ['oslo', 'gard', 'skog', 'fjell', 'fjord', 'svalbard'] },
  { id: 'afrika', name: 'Safari i Afrika', go: 'Vi skal på safari i Afrika', text: 'Kenya, Tanzania, Uganda og Rwanda', strip: '🐘🦛🦏🐆🦍',
    biomes: ['mara', 'serengeti', 'victoria', 'rwanda'] },
  { id: 'verden', name: 'Jorda rundt', go: 'Vi reiser jorda rundt', text: 'Hav, Kina, Australia, Amerika og Sydpolen', strip: '🐬🎋🦘🦬🐧',
    biomes: ['hav', 'kina', 'australia', 'amerika', 'sydpolen'] }
];
const DRIVERS = ['🧒', '👧', '🐻', '🐰', '🦊', '🐱', '🐸', '🐵'];
const TRAINS = [{ id: 'steam', icon: '🚂', name: 'Damptog' }, { id: 'electric', icon: '🚄', name: 'Ekspress' }];

// ---------- Konstanter ----------
const VH = 720, TRACK_Y = 590, PLAT_Y = TRACK_Y - 20, LEN = 14000, TRANS = 1800;
const LOCO = 230, GAP = 14, WAG = 170, NWAG = 2, SEATS = NWAG * 3;
const TRAIN_LEN = LOCO + NWAG * (GAP + WAG);
const SPEEDS = { stop: 0, slow: 150, fast: 360 };
const LF = { far: 0.12, mid: 0.3, near: 0.6, sky: 0.5, fg: 1, cloud: 0.05 };

// Fargene gjøres om til tall én gang
for (const b of Object.values(BIOMES)) {
  b.skyC = b.sky.map(hex);
  b.farT = { type: b.far[0], col: hex(b.far[1]), h: b.far[2], snow: b.far[3] || 0 };
  b.midT = { type: b.mid[0], col: hex(b.mid[1]), h: b.mid[2], snow: b.mid[3] || 0 };
  b.nearC = hex(b.near); b.groundC = hex(b.ground); b.waterC = hex(b.water || '#3a86c8');
  b.wallC = b.wall || '#e8d8b0';
  b.night = b.night || 0; b.sunLow = b.sunLow || 0; b.aurora = b.aurora || 0;
  b.rain = b.weather === 'rain' ? 1 : 0; b.snow = b.weather === 'snow' ? 1 : 0;
  b.mw = b.midWater ? 1 : 0; b.fw = b.fgWater ? 1 : 0;
}

// ---------- Terreng ----------
const tri = v => Math.abs(((v % 1) + 1) % 1 - .5) * 2;
const TER = {
  hills: x => 0.55 + 0.28 * Math.sin(x / 310) + 0.17 * (noise(x / 95) - .5) * 2,
  peaks: x => clamp(0.08 + 0.62 * (1 - tri(x / 520 + noise(x / 700))) + 0.3 * (1 - tri(x / 210 + .37)) + 0.08 * noise(x / 37) - 0.05, 0, 1.1),
  dunes: x => 0.45 + 0.3 * Math.sin(x / 240) + 0.2 * Math.sin(x / 97 + 1.3),
  flat: x => 0.35 + 0.25 * noise(x / 160),
  skyline: x => { const k = Math.floor(x / 64); const h = hash(k * 1.7); return hash(k * 3.3) < .12 ? 0.12 : 0.25 + 0.75 * h * h; },
  mesas: x => 0.15 + 0.75 * smooth((noise(x / 260) - .45) / .12),
  canopy: x => 0.6 + 0.2 * Math.abs(Math.sin(x / 55)) + 0.2 * Math.abs(Math.sin(x / 23 + 1)) - 0.1 * noise(x / 200),
  karst: x => { const w = 120, k = Math.floor(x / w), u = x / w - k; const b = Math.sqrt(Math.max(0, 1 - Math.pow((u - .5) * 2.1, 2))); return 0.12 + (0.35 + 0.65 * hash(k * 2.1)) * Math.pow(b, 0.5) * 0.88; },
  islands: x => { const w = 500, k = Math.floor(x / w), u = x / w - k; if (hash(k * 5.1) < .55) return 0.02; const b = Math.max(0, 1 - Math.pow((u - .5) * 2.4, 2)); return 0.02 + 0.6 * b * (0.4 + 0.6 * hash(k * 1.3 + .5)); },
  ice: x => { const w = 180, k = Math.floor(x / w), u = x / w - k; if (hash(k * 2.9) < .35) return 0.05; return (0.2 + 0.6 * hash(k * 4.7)) * smooth(Math.min(u, 1 - u) * 8); }
};

// ---------- Emoji som bilder ----------
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const spriteCache = new Map();
let PXS = 1; // skjermpiksler per verdensenhet
function sprite(e, px) {
  px = clamp(Math.ceil(px / 6) * 6, 12, 360);
  const key = e + '|' + px;
  let s = spriteCache.get(key);
  if (s) return s;
  const S = Math.ceil(px * 1.4);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.font = px + 'px ' + EMOJI_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(e, S / 2, S / 2);
  let top = S * .15, bottom = S * .85, colored = 0;
  try {
    const d = g.getImageData(0, 0, S, S).data;
    top = -1;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4;
        if (d[i + 3] > 40) {
          if (top < 0) top = y;
          bottom = y;
          const r = d[i], gg = d[i + 1], b = d[i + 2];
          if (Math.max(r, gg, b) - Math.min(r, gg, b) > 50) colored++;
        }
      }
    }
    if (top < 0) { top = S * .15; bottom = S * .85; }
  } catch (err) { colored = 999; }
  s = { cv, S, px, top, bottom, colored };
  spriteCache.set(key, s);
  return s;
}
// Tegner emoji med bunnen (føttene) i y
function drawEmoji(c, e, x, y, size, flip, rot) {
  const s = sprite(e, size * PXS);
  const k = size / s.px, w = s.S * k;
  c.save(); c.translate(x, y);
  if (rot) c.rotate(rot);
  if (flip) c.scale(-1, 1);
  c.drawImage(s.cv, -w / 2, -s.bottom * k, w, w);
  c.restore();
}
// Sjekker om enheten kan vise en (ny) emoji – ellers brukes reserven
function emojiOk(e) {
  try {
    const g = document.createElement('canvas').getContext('2d');
    g.font = '40px ' + EMOJI_FONT;
    const w = g.measureText(e).width, w0 = g.measureText('🐻').width;
    if (w > w0 * 1.5) return false; // sammensatt emoji vises som to tegn
    return sprite(e, 36).colored > 20;
  } catch (err) { return true; }
}
let emojiChecked = false;
function checkEmoji() {
  if (emojiChecked) return;
  emojiChecked = true;
  for (const a of Object.values(ANIMALS)) if (a.fb && !emojiOk(a.e)) a.e = a.fb;
}

// ---------- Lyd ----------
// iPhone/iPad: Web Audio er stum når enheten står på lydløs. Ved å be om "avspilling"
// (eller spille en stille lydfil i løkke på eldre iOS) høres lyden likevel, slik som i en video.
const playbackSession = (() => {
  let el = null;
  document.addEventListener('visibilitychange', () => { if (el && document.hidden) el.pause(); });
  return function () {
    try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
      if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
      if (!el) {
        el = document.createElement('audio');
        el.setAttribute('x-webkit-airplay', 'deny');
        el.loop = true; el.preload = 'auto';
        el.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
      }
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* lyd er valgfritt */ }
  };
})();
const Snd = {
  ctx: null, on: store.get('sound', true), master: null, noiseBuf: null, hum: null,
  init() {
    playbackSession();
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.7 : 0;
    this.master.connect(this.ctx.destination);
    const n = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, n, n);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  },
  setOn(v) { this.on = v; store.set('sound', v); if (this.master) this.master.gain.value = v ? 0.7 : 0; if (!v) Speech.stop(); },
  ok() { return this.ctx && this.on && this.ctx.state === 'running'; },
  noise(t, dur, freq, q, vol, type) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * .2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  },
  tone(t, freq, dur, vol, type, slideTo) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  chuff(strong) { if (!this.ok()) return; this.noise(this.ctx.currentTime, strong ? 0.16 : 0.11, strong ? 700 : 1100, 0.8, strong ? 0.22 : 0.12); },
  clack() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.noise(t, 0.05, 2400, 2, 0.12); this.tone(t, 90, 0.08, 0.15, 'triangle');
    this.noise(t + 0.11, 0.05, 2200, 2, 0.1); this.tone(t + 0.11, 85, 0.08, 0.12, 'triangle');
  },
  horn(kind) {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime, dur = 1.0;
    const freqs = kind === 'electric' ? [370, 466] : [523, 659, 784];
    for (const fr of freqs) {
      const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = kind === 'electric' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(fr * 0.92, t); o.frequency.linearRampToValueAtTime(fr, t + 0.08);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = fr * 0.006;
      lfo.connect(lg); lg.connect(o.frequency);
      f.type = 'lowpass'; f.frequency.value = kind === 'electric' ? 1400 : 3000;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
      g.gain.setValueAtTime(0.16, t + dur - 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(this.master);
      o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
    }
    if (kind !== 'electric') this.noise(t, dur, 2500, 0.7, 0.05);
  },
  bell() {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    this.tone(t, 880, 1.0, 0.18, 'sine'); this.tone(t, 1760, 0.5, 0.05, 'sine');
    this.tone(t + 0.35, 698, 1.2, 0.18, 'sine'); this.tone(t + 0.35, 1396, 0.5, 0.05, 'sine');
  },
  whistle() {
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sine'; o.frequency.value = 2300; lfo.frequency.value = 28; lg.gain.value = 120;
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.03);
    g.gain.setValueAtTime(0.1, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(this.master); o.start(t); lfo.start(t); o.stop(t + 0.65); lfo.stop(t + 0.65);
  },
  chime(big) {
    if (!this.ok()) return;
    const t = this.ctx.currentTime;
    const notes = big ? [784, 988, 1175, 1568] : [880, 1175];
    notes.forEach((n, i) => this.tone(t + i * 0.08, n, 0.4, 0.13, 'triangle'));
  },
  pop() { if (!this.ok()) return; this.tone(this.ctx.currentTime, 500, 0.12, 0.15, 'sine', 900); },
  boing() { if (!this.ok()) return; this.tone(this.ctx.currentTime, 300, 0.25, 0.14, 'triangle', 600); },
  ding() { if (!this.ok()) return; const t = this.ctx.currentTime; this.tone(t, 1300, 0.18, 0.06, 'square'); },
  setHum(v) {
    if (!this.ok()) { if (this.hum) this.hum.g.gain.value = 0; return; }
    if (!this.hum) {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'sine'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o.start(); o2.start();
      this.hum = { o, o2, g };
    }
    this.hum.o.frequency.value = 60 + v * 0.5; this.hum.o2.frequency.value = 120 + v * 1.1;
    this.hum.g.gain.value = v > 1 ? 0.012 + v / 360 * 0.03 : 0;
  }
};

// ---------- Tale ----------
// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
// Ellers leses teksten opp av enhetens egen norske stemme, hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
const voiceKey = t => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.TR_VOICE || []), buf: {}, src: null, n: 0,
  has(text) { return this.have.has(voiceKey(text)); },
  // Henter og dekoder klippet første gang det trengs, og husker det etterpå.
  get(k) {
    if (!this.buf[k]) {
      this.buf[k] = fetch('voice/' + k + '.mp3')
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then(ab => new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)))
        .catch(e => { delete this.buf[k]; throw e; });
    }
    return this.buf[k];
  },
  play(text, onFail) {
    const id = ++this.n;
    this.get(voiceKey(text)).then(b => {
      if (id !== this.n || !Snd.ok()) return;
      const s = Snd.ctx.createBufferSource(); s.buffer = b; s.connect(Snd.master); s.start();
      this.src = s;
    }).catch(() => { if (id === this.n) onFail(); });
  },
  stop() { this.n++; if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } }
};
const Speech = {
  voice: null,
  find() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    this.voice = vs.find(v => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null;
  },
  say(text) {
    if (!Snd.on) return;
    this.stop();
    if (Snd.ctx && Clips.has(text)) { Clips.play(text, () => this.tts(text)); return; }
    this.tts(text);
  },
  tts(text) {
    if (!Snd.on || !window.speechSynthesis) return;
    if (!this.voice) this.find();
    if (!this.voice) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = this.voice; u.lang = this.voice.lang; u.rate = 0.92; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch (e) { /* ingen tale */ }
  },
  stop() { Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};
if (window.speechSynthesis) { Speech.find(); try { speechSynthesis.addEventListener('voiceschanged', () => Speech.find()); } catch (e) { /* */ } }

// ---------- Canvas ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const off = document.createElement('canvas');
const octx = off.getContext('2d');
let cssW = 0, cssH = 0, dpr = 1, scale = 1, Ww = 1280, yOff = 0, FX = 720;
function resize() {
  cssW = window.innerWidth; cssH = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = off.width = Math.round(cssW * dpr);
  canvas.height = off.height = Math.round(cssH * dpr);
  scale = Math.min(cssH / VH, cssW / 1000);
  Ww = cssW / scale;
  yOff = cssH / scale - VH;
  FX = clamp(Ww * 0.56, 620, Ww - 380);
  const newPXS = scale * dpr;
  if (Math.abs(newPXS - PXS) > 0.01) { spriteCache.clear(); PXS = newPXS; }
}
window.addEventListener('resize', resize);
resize();
function setT(c) { c.setTransform(PXS, 0, 0, PXS, 0, yOff * PXS); }

// ---------- Spilltilstand ----------
const G = {
  state: 'menu', demo: true, J: null, B: [], total: 0, time: 0,
  stations: [], tunnels: [], rivers: [], crossings: [],
  near: [], fg: [], far: [], mid: [], animals: [], clouds: [], smoke: [], pax: [], fx: [], snow: [], drops: [],
  train: null, stop: null, nextSt: 0, curBiome: -1, trip: new Set(), newSeen: new Set(), stats: { pax: 0, stops: 0 },
  hintT: 0, endT: 0
};
let album = store.get('album', {});
let settings = Object.assign({ driver: '🧒', train: 'steam' }, store.get('settings', {}));

function biomeAt(wx) {
  const n = G.B.length;
  let i = clamp(Math.floor(wx / LEN), 0, n - 1);
  const end = (i + 1) * LEN;
  if (i < n - 1 && wx > end - TRANS) return { a: i, b: i + 1, t: smooth((wx - (end - TRANS)) / TRANS) };
  return { a: i, b: i, t: 0 };
}
const bv = (bi, fn) => { const a = fn(G.B[bi.a]); return bi.t ? lerp(a, fn(G.B[bi.b]), bi.t) : a; };
const bc = (bi, fn) => { const a = fn(G.B[bi.a]); return bi.t ? mix(a, fn(G.B[bi.b]), bi.t) : a; };
function riverW(wx) {
  for (const r of G.rivers) {
    if (wx > r.x0 - 120 && wx < r.x1 + 120) return smooth((wx - (r.x0 - 120)) / 120) * smooth(((r.x1 + 120) - wx) / 120);
  }
  return 0;
}
function fgWaterW(wx) { const bi = biomeAt(wx); return Math.max(bv(bi, b => b.fw), riverW(wx)); }
function inTunnel(wx) { for (const t of G.tunnels) if (wx > t.x0 && wx < t.x1) return t; return null; }
function inSpan(wx, list, pad) { for (const s of list) if (wx > s.x0 - pad && wx < s.x1 + pad) return true; return false; }

// ---------- Bygg en reise ----------
function build(ji, demo) {
  checkEmoji();
  const J = JOURNEYS[ji];
  G.J = J; G.ji = ji; G.demo = demo;
  G.B = J.biomes.map(id => BIOMES[id]);
  const n = G.B.length;
  G.total = n * LEN;
  const r = mulberry32(1234 + ji * 77 + (demo ? 0 : Math.floor(Math.random() * 1e6)));
  G.stations = []; G.tunnels = []; G.rivers = []; G.crossings = [];
  G.near = []; G.fg = []; G.far = []; G.mid = []; G.animals = []; G.clouds = []; G.smoke = []; G.pax = []; G.fx = [];
  G.trip = new Set(); G.newSeen = new Set(); G.stats = { pax: 0, stops: 0 }; G.stop = null; G.nextSt = 0; G.curBiome = -1;
  G.time = 0; G.endT = 0; G.hintT = 0;

  for (let i = 0; i < n; i++) {
    const b = G.B[i], s = i * LEN;
    const x = i === 0 ? 700 : i === n - 1 ? G.total - 900 : s + LEN * 0.45;
    G.stations.push({ x, bi: i, name: b.name, b, final: i === n - 1, first: i === 0, visited: false, passed: false, announced: i === 0 });
    if (b.tunnel) G.tunnels.push({ x0: s + LEN * 0.72, x1: s + LEN * 0.72 + 1500, bi: i, seed: r() * 100 });
    if (b.river && !b.fgWater) G.rivers.push({ x0: s + LEN * 0.25, x1: s + LEN * 0.25 + 460, bi: i });
    if (b.crossing) G.crossings.push({ x: s + LEN * 0.62, bi: i, down: 0, car: pick(r, ['🚗', '🚙', '🚕', '🚐']), carY: 0, gone: false });
  }
  const stZone = wx => G.stations.some(st => wx > st.x - 900 && wx < st.x + 650);
  const bad = wx => stZone(wx) || inSpan(wx, G.crossings.map(c => ({ x0: c.x, x1: c.x })), 160);

  // Passasjerer som venter på perrongen
  for (const st of G.stations) {
    if (st.final) continue;
    const k = st.first ? 3 : 2 + Math.floor(r() * 2);
    for (let j = 0; j < k; j++) {
      G.pax.push({ e: pick(r, st.b.pax), x: st.x - 520 + j * 150 + r() * 60, y: PLAT_Y, mode: 'wait', st, t: r() * 5, alpha: 1 });
    }
  }

  // Trær og ting i nærlaget (f = 0.6)
  for (let wx = -1500; wx < G.total + 2500;) {
    const bi = biomeAt(wx);
    const b = G.B[r() < bi.t ? bi.b : bi.a];
    const gap = (b.treeGap || 1) * (110 + r() * 240);
    wx += gap;
    const lx = wx * LF.near;
    if (b.mw && r() < .9) continue;
    if (b.trees.length && r() < b.treeRate) G.near.push({ kind: 'tree', tree: pick(r, b.trees), lx, y: 548 + r() * 6, s: 0.75 + r() * 0.5, ph: r() * TAU, bt: 0 });
    else if (b.props && r() < .55) {
      const ps = b.propSize || [50, 80];
      G.near.push({ kind: 'emoji', e: pick(r, b.props), lx, y: 550 + r() * 4, s: lerp(ps[0], ps[1], r()), bt: 0, flip: r() < .5 });
    }
  }
  // Landemerker
  for (let i = 0; i < n; i++) {
    const b = G.B[i], s = i * LEN;
    for (const [kind, layer, count] of (b.marks || [])) {
      for (let j = 0; j < count; j++) {
        const wx = s + LEN * (count === 1 ? 0.55 : (j + 0.3 + r() * 0.5) / count);
        const o = { kind, lx: wx * LF[layer], y: layer === 'near' ? 550 : 0, s: 0.8 + r() * 0.4, ph: r() * TAU, bt: 0 };
        if (kind === 'boat') { o.e = pick(r, ['⛵', '🚢', '🛥️', '⛵']); o.y = 568 + r() * 8; o.vx = (r() < .5 ? -1 : 1) * (8 + r() * 14); o.s = o.e === '🚢' ? 70 : 50; }
        if (kind === 'ice') { o.y = 566 + r() * 10; }
        if (kind === 'house') { o.col = pick(r, ['#d8403a', '#3d78c8', '#f2b83a', '#3fa06a', '#9a5ac8']); }
        (layer === 'near' ? G.near : layer === 'mid' ? G.mid : G.far).push(o);
      }
    }
  }
  G.near.sort((a, b) => a.y - b.y);

  // Pynt i forgrunnen (f = 1)
  for (let wx = -1500; wx < G.total + 2500;) {
    wx += 60 + r() * 170;
    const bi = biomeAt(wx); const b = G.B[r() < bi.t ? bi.b : bi.a];
    if (b.fw || riverW(wx) > 0 || stZone(wx)) continue;
    if (b.deco && r() < .5) G.fg.push({ kind: 'emoji', e: pick(r, b.deco), lx: wx, y: 640 + r() * 70, s: 24 + r() * 14, bt: 0, flip: r() < .5 });
    else G.fg.push({ kind: 'tuft', lx: wx, y: 625 + r() * 90, s: 0.7 + r() * 0.6, col: b.groundC });
  }
  for (const t of G.tunnels) t.h = 330 + r() * 60;

  // Dyrene
  for (let i = 0; i < n; i++) {
    const b = G.B[i], s = i * LEN;
    const lo = s + (i === 0 ? 1600 : 400), hi = s + LEN - TRANS - 200;
    for (const id of b.animals) {
      const def = ANIMALS[id];
      const water = def.type === 'swim' || def.type === 'jump' || def.cover === 'ripple' || def.cover === 'eyes' || id === 'flamingo';
      const count = def.type === 'fly' ? 4 : def.herd ? 3 : 5;
      for (let k = 0; k < count; k++) {
        let layer, wx, tries = 0;
        do {
          wx = lo + r() * (hi - lo); tries++;
          if (def.type === 'fly') layer = 'sky';
          else if (water) {
            const riv = G.rivers.find(rv => rv.bi === i);
            if (b.fw) layer = (k === 0 || r() < .6 || !b.mw) ? 'fg' : 'mid';
            else if (b.mw) layer = 'mid';
            else if (riv) { layer = 'fg'; wx = riv.x0 + 60 + r() * (riv.x1 - riv.x0 - 120); }
            else layer = null;
          } else layer = (k === 0 || r() < .55) ? 'fg' : 'mid';
          if (layer === 'fg' && !water && (fgWaterW(wx) > 0.01 || inTunnel(wx))) continue;
          if (layer === 'fg' && bad(wx)) continue;
          break;
        } while (tries < 30);
        if (!layer) continue;
        if (water && layer === 'fg' && k > 0 && !b.fw) { if (k > 1) continue; }
        mkAnimal(id, def, wx, layer, r);
        if (def.herd && layer !== 'sky') {
          // en flokk står sammen
          const n = def.herd[0] + Math.floor(r() * (def.herd[1] - def.herd[0] + 1));
          for (let h = 1; h < n; h++) {
            const hx = wx + h * (layer === 'fg' ? 70 : 45) * def.big * (0.8 + r() * 0.5) * (layer === 'fg' ? 1 : 1.6);
            if (layer === 'fg' && !water && (fgWaterW(hx) > 0.01 || inTunnel(hx) || bad(hx))) continue;
            mkAnimal(id, def, hx, layer, r);
          }
        }
      }
    }
  }

  // Skyer
  for (let lx = -1500; lx < G.total * LF.cloud + 3000; lx += 160 + r() * 260) {
    G.clouds.push({ lx, y: 40 + r() * 200, s: 0.6 + r() * 0.9, seed: r() * 100 });
  }

  G.train = {
    x: demo ? 2600 : G.stations[0].x, v: demo ? SPEEDS.slow : 0, lever: demo ? 'slow' : 'stop', wheel: 0,
    kind: settings.train, driver: settings.driver, seats: new Array(SEATS).fill(null), seatT: new Array(SEATS).fill(0),
    chuffD: 0, clackD: 0, chuffN: 0, smokeT: 0, bounce: 0
  };
}

function mkAnimal(id, def, wx, layer, r) {
  const f = LF[layer];
  const fgSize = 66, midSize = 38;
  let size = (layer === 'fg' ? fgSize : layer === 'mid' ? midSize : 46) * def.big;
  const water = layer !== 'sky' && fgWaterOrMid(wx, layer);
  let y;
  if (layer === 'sky') { y = 120 + r() * 230; size = 46 * def.big; }
  else if (layer === 'fg') y = water ? 668 + r() * 30 : 650 + r() * 50;
  else y = water ? 566 + r() * 10 : 550 + r() * 8;
  const a = {
    id, def, e: def.e, name: def.name, type: def.type, layer, f, lx: wx * f, home: wx * f, y, size, water,
    dir: r() < .5 ? -1 : 1, spd: (14 + r() * 22) * (def.spd || 1), ph: r() * TAU, react: 0, label: 0, show: 0, jt: 0, next: 1 + r() * 5,
    vx: (r() < .5 ? -1 : 1) * (20 + r() * 30), flip: r() < .5, hopT: r() * 3
  };
  if (def.type === 'peek') a.show = 0;
  G.animals.push(a);
}
function fgWaterOrMid(wx, layer) {
  if (layer === 'fg') return fgWaterW(wx) > 0.5;
  const bi = biomeAt(wx); return bv(bi, b => b.mw) > 0.5;
}

// ---------- Tegning: himmel ----------
function drawSky(c) {
  const T = G.train, bi = biomeAt(T.x);
  const rain = rainAt(T.x);
  let top = bc(bi, b => b.skyC[0]), bot = bc(bi, b => b.skyC[1]);
  if (rain > 0) { top = mix(top, [120, 135, 150], rain * 0.5); bot = mix(bot, [190, 198, 205], rain * 0.5); }
  const night = bv(bi, b => b.night);
  const g = c.createLinearGradient(0, -yOff, 0, 520);
  g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot));
  c.fillStyle = g; c.fillRect(-10, -yOff - 10, Ww + 20, VH + yOff + 20);
  // stjerner
  if (night > 0.05) {
    for (let i = 0; i < 90; i++) {
      const x = ((hash(i * 3.1) * (Ww + 400) - T.x * 0.01) % (Ww + 400) + Ww + 400) % (Ww + 400) - 200;
      const y = -yOff + hash(i * 7.7) * (yOff + 420);
      const tw = 0.5 + 0.5 * Math.sin(G.time * 2 + i);
      c.fillStyle = `rgba(255,255,240,${night * (0.4 + 0.6 * tw)})`;
      c.fillRect(x, y, 2.4, 2.4);
    }
  }
  // sol og måne
  const sunLow = bv(bi, b => b.sunLow);
  const sx = Ww * 0.8, sy = 110 + sunLow * 250;
  if (night < 0.6) {
    const sa = clamp(1 - night * 2, 0, 1);
    const glow = c.createRadialGradient(sx, sy, 10, sx, sy, 140);
    const sc = sunLow > 0.5 ? '255,170,90' : '255,245,190';
    glow.addColorStop(0, `rgba(${sc},${0.7 * sa})`); glow.addColorStop(1, `rgba(${sc},0)`);
    c.fillStyle = glow; c.fillRect(sx - 140, sy - 140, 280, 280);
    c.fillStyle = sunLow > 0.5 ? `rgba(255,190,110,${sa})` : `rgba(255,240,150,${sa})`;
    circ(c, sx, sy, 46); c.fill();
  }
  if (night > 0.3) {
    c.fillStyle = `rgba(250,250,230,${night})`; circ(c, Ww * 0.22, 100, 34); c.fill();
    c.fillStyle = rgb(top, night); circ(c, Ww * 0.22 + 14, 92, 30); c.fill();
  }
  // nordlys
  const aur = bv(bi, b => b.aurora);
  if (aur > 0.02) drawAurora(c, aur);
  // regnbue
  const rb = rainbowAt(T.x);
  if (rb > 0.02) {
    const cols = ['#ff4b4b', '#ff9b3b', '#ffe23b', '#4bd16b', '#3b9bff', '#7b5bff'];
    c.save(); c.globalAlpha = rb * 0.45; c.lineWidth = 16;
    cols.forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(Ww * 0.45, 560, 420 - i * 16, Math.PI, TAU); c.stroke(); });
    c.restore();
  }
  // skyer
  const dark = mix([255, 255, 255], [150, 160, 175], rain);
  const cn = mix(dark, [90, 100, 140], night * 0.8);
  for (const cl of G.clouds) {
    const x = cl.lx + G.time * 8 - T.x * LF.cloud + FX;
    if (x < -300 || x > Ww + 300) continue;
    c.fillStyle = rgb(cn, 0.85 + rain * 0.1);
    const s = cl.s * (1 + rain * 0.4);
    for (let k = 0; k < 4; k++) { ell(c, x + (k - 1.5) * 34 * s, cl.y - Math.sin(k * 1.3 + cl.seed) * 14 * s, 38 * s, 24 * s); c.fill(); }
  }
}
function drawAurora(c, a) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const cols = [[60, 255, 150], [80, 220, 255], [190, 100, 255]];
  for (let k = 0; k < 3; k++) {
    const g = c.createLinearGradient(0, 30, 0, 260);
    g.addColorStop(0, rgb(cols[k], 0)); g.addColorStop(0.5, rgb(cols[k], 0.28 * a)); g.addColorStop(1, rgb(cols[k], 0));
    c.fillStyle = g;
    c.beginPath();
    const yy = x => 90 + k * 34 + Math.sin(x / 220 + G.time * 0.35 + k * 2) * 34 + Math.sin(x / 90 + G.time * 0.8) * 10;
    c.moveTo(-10, yy(-10));
    for (let x = 0; x <= Ww + 20; x += 20) c.lineTo(x, yy(x));
    for (let x = Ww + 20; x >= -10; x -= 20) c.lineTo(x, yy(x) + 110 + Math.sin(x / 60 + k) * 20);
    c.closePath(); c.fill();
  }
  c.restore();
}
function rainAt(wx) {
  const bi = biomeAt(wx);
  let r = 0;
  for (const [idx, w] of [[bi.a, 1 - bi.t], [bi.b, bi.t]]) {
    const b = G.B[idx]; if (!b.rain || w <= 0) continue;
    const rel = (wx - idx * LEN) / LEN;
    r += w * smooth((rel - 0.08) / 0.08) * (1 - smooth((rel - 0.38) / 0.08));
  }
  return clamp(r, 0, 1);
}
function rainbowAt(wx) {
  const bi = biomeAt(wx);
  let r = 0;
  for (const [idx, w] of [[bi.a, 1 - bi.t], [bi.b, bi.t]]) {
    const b = G.B[idx]; if (!b.rain || w <= 0) continue;
    const rel = (wx - idx * LEN) / LEN;
    r += w * smooth((rel - 0.42) / 0.06) * (1 - smooth((rel - 0.72) / 0.08));
  }
  return clamp(r, 0, 1);
}

// ---------- Tegning: terreng ----------
function drawTerrain(c, layer, baseY) {
  const T = G.train, f = LF[layer], step = 8;
  const key = layer === 'far' ? 'farT' : 'midT';
  const pts = [], caps = [];
  const g = c.createLinearGradient(0, 0, Ww, 0);
  let lastStop = -999;
  for (let sx = -step; sx <= Ww + step; sx += step) {
    const lx = sx - FX + T.x * f, wx = lx / f;
    const bi = biomeAt(wx);
    const A = G.B[bi.a][key], Bt = G.B[bi.b][key];
    const hnA = TER[A.type](lx);
    let h = hnA * A.h, sn = A.snow * Math.max(0, hnA - 0.55);
    if (bi.t) { const hnB = TER[Bt.type](lx); h = lerp(h, hnB * Bt.h, bi.t); sn = lerp(sn, Bt.snow * Math.max(0, hnB - 0.55), bi.t); }
    const y = baseY - h;
    pts.push(sx, y);
    caps.push(sn * h * 0.9);
    if (sx - lastStop >= 48) {
      g.addColorStop(clamp(sx / Ww, 0, 1), rgb(bi.t ? mix(A.col, Bt.col, bi.t) : A.col));
      lastStop = sx;
    }
  }
  c.fillStyle = g;
  c.beginPath(); c.moveTo(pts[0], VH + 10);
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineTo(pts[pts.length - 2], VH + 10); c.closePath(); c.fill();
  // snø på toppene
  if (caps.some(v => v > 0.5)) {
    c.fillStyle = 'rgba(248,251,255,0.95)';
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    for (let i = pts.length - 2; i >= 0; i -= 2) {
      const d = caps[i / 2];
      c.lineTo(pts[i], pts[i + 1] + d * (0.8 + 0.3 * Math.sin(pts[i] * 0.07)));
    }
    c.closePath(); c.fill();
  }
  // svak dis over fjellene langt borte
  if (layer === 'far') {
    const hz = c.createLinearGradient(0, baseY - 120, 0, baseY + 40);
    const bi = biomeAt(T.x);
    const sky = bc(bi, b => b.skyC[1]);
    hz.addColorStop(0, rgb(sky, 0)); hz.addColorStop(1, rgb(sky, 0.45));
    c.fillStyle = hz; c.fillRect(-10, baseY - 120, Ww + 20, 170);
  }
}
function drawWaterBand(c, y0, f, colFn) {
  const T = G.train;
  const g = c.createLinearGradient(0, 0, Ww, 0);
  for (let sx = 0; sx <= Ww; sx += 96) {
    const wx = (sx - FX) / f + T.x;
    g.addColorStop(sx / Ww, rgb(colFn(biomeAt(wx))));
  }
  c.fillStyle = g; c.fillRect(-10, y0, Ww + 20, VH - y0 + 10);
  // bølger
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3;
  for (let row = 0; row < 5; row++) {
    const yy = y0 + 10 + row * (VH - y0) / 5;
    const sp = 40 + row * 20;
    c.beginPath();
    for (let sx = -40; sx < Ww + 40; sx += 70) {
      const xx = sx - ((T.x * f * (1 + row * 0.15) + G.time * 15) % 70);
      c.moveTo(xx, yy); c.quadraticCurveTo(xx + 12, yy - 5, xx + 24 + sp * 0, yy);
    }
    c.stroke();
  }
}
function drawNearGround(c) {
  const T = G.train, f = LF.near, step = 12;
  const pts = [];
  let anyW = false;
  const g = c.createLinearGradient(0, 0, Ww, 0);
  let last = -999;
  for (let sx = -step; sx <= Ww + step; sx += step) {
    const lx = sx - FX + T.x * f, wx = lx / f;
    const bi = biomeAt(wx);
    const ww = bv(bi, b => b.mw);
    if (ww > 0.01) anyW = true;
    pts.push(sx, 545 - 5 * noise(lx / 80) + smooth((ww - 0.25) / 0.5) * 220);
    if (sx - last >= 60) { g.addColorStop(clamp(sx / Ww, 0, 1), rgb(bc(bi, b => b.nearC))); last = sx; }
  }
  if (anyW) drawWaterBand(c, 556, f, bi => bc(bi, b => b.waterC));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(pts[0], VH + 10);
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineTo(pts[pts.length - 2], VH + 10); c.closePath(); c.fill();
}

// ---------- Tegning: trær og ting ----------
function drawTree(c, kind, x, y, s, sway) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const sw = Math.sin(sway) * 2;
  switch (kind) {
    case 'pine':
      c.fillStyle = '#6b4a2b'; c.fillRect(-5, -18, 10, 18);
      c.fillStyle = '#2f6b3a';
      for (let i = 0; i < 3; i++) {
        const w = 34 - i * 8, yy = -16 - i * 24;
        c.beginPath(); c.moveTo(-w + sw * i * .3, yy); c.lineTo(w + sw * i * .3, yy); c.lineTo(sw * (i + 1) * .4, yy - 40); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,.08)';
      c.beginPath(); c.moveTo(0, -96); c.lineTo(10, -60); c.lineTo(0, -64); c.closePath(); c.fill();
      break;
    case 'round':
      c.fillStyle = '#7a5230'; c.fillRect(-5, -36, 10, 36);
      c.fillStyle = '#4f9a3c'; circ(c, sw, -60, 30); c.fill(); circ(c, -20 + sw, -48, 20); c.fill(); circ(c, 20 + sw, -48, 20); c.fill();
      c.fillStyle = '#62b24a'; circ(c, -8 + sw, -68, 14); c.fill();
      break;
    case 'birch':
      c.fillStyle = '#f2f0ea'; c.fillRect(-4, -50, 8, 50);
      c.fillStyle = '#333'; for (let i = 0; i < 4; i++) c.fillRect(-4 + (i % 2) * 4, -44 + i * 11, 4, 2);
      c.fillStyle = '#7cc04a'; ell(c, sw, -70, 22, 30); c.fill();
      c.fillStyle = '#93d05f'; ell(c, -6 + sw, -78, 10, 14); c.fill();
      break;
    case 'palm': {
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -50, 4 + sw, -95); c.stroke();
      c.strokeStyle = '#3f9a3a'; c.lineWidth = 6;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(sway) * 0.05;
        c.beginPath(); c.moveTo(4 + sw, -95);
        c.quadraticCurveTo(4 + sw + Math.cos(a) * 30, -95 + Math.sin(a) * 30 - 10, 4 + sw + Math.cos(a) * 48, -95 + Math.sin(a) * 30 + 14); c.stroke();
      }
      c.fillStyle = '#6b4a2b'; circ(c, 2 + sw, -90, 5); c.fill(); circ(c, 8 + sw, -89, 5); c.fill();
      break;
    }
    case 'acacia':
      c.strokeStyle = '#6b4a2b'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.lineTo(-22, -68); c.moveTo(0, -40); c.lineTo(20, -70); c.stroke();
      c.fillStyle = '#7a9a3a'; ell(c, sw, -76, 58, 13); c.fill();
      c.fillStyle = '#8fb04a'; ell(c, -10 + sw, -82, 34, 8); c.fill();
      break;
    case 'baobab':
      c.fillStyle = '#9a7a5a'; c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-14, -40, -12, -70); c.lineTo(12, -70); c.quadraticCurveTo(14, -40, 20, 0); c.closePath(); c.fill();
      c.strokeStyle = '#9a7a5a'; c.lineWidth = 5;
      c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * 4, -68); c.lineTo(i * 12, -86); } c.stroke();
      c.fillStyle = '#6f9a3a'; for (let i = -2; i <= 2; i++) { circ(c, i * 12 + sw, -88, 10); c.fill(); }
      break;
    case 'jungle':
      c.fillStyle = '#5a3d22'; c.fillRect(-6, -90, 12, 90);
      c.fillStyle = '#1f5a2a'; ell(c, sw, -110, 46, 30); c.fill();
      c.fillStyle = '#2f7a35'; ell(c, -18 + sw, -118, 26, 18); c.fill(); ell(c, 20 + sw, -104, 24, 16); c.fill();
      c.strokeStyle = '#2f7a35'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-26 + sw, -96); c.quadraticCurveTo(-30, -60, -24, -40); c.moveTo(24 + sw, -92); c.quadraticCurveTo(30, -66, 22, -54); c.stroke();
      break;
    case 'bamboo':
      for (let i = 0; i < 4; i++) {
        const bx = -15 + i * 10, h = 80 + (i % 2) * 25;
        c.strokeStyle = i % 2 ? '#6fae3a' : '#5a9a30'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + sw * 0.6, -h); c.stroke();
        c.fillStyle = '#3f7a25'; for (let k = 1; k < 5; k++) c.fillRect(bx - 3, -k * h / 5, 6, 2);
        c.fillStyle = '#7cc04a'; ell(c, bx + 8 + sw * .6, -h + 6, 9, 3); c.fill();
      }
      break;
    case 'eucalyptus':
      c.strokeStyle = '#d8d0c0'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-6, -40, 4, -70); c.moveTo(0, -40); c.lineTo(16, -60); c.stroke();
      c.fillStyle = '#7aa08a'; ell(c, 4 + sw, -80, 22, 14); c.fill(); ell(c, 20 + sw, -64, 14, 10); c.fill(); ell(c, -12 + sw, -66, 12, 9); c.fill();
      break;
    case 'cactus':
      c.strokeStyle = '#4f9a4a'; c.lineCap = 'round'; c.lineWidth = 14;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -70); c.stroke();
      c.lineWidth = 9;
      c.beginPath(); c.moveTo(0, -30); c.lineTo(-16, -30); c.lineTo(-16, -50); c.moveTo(0, -42); c.lineTo(15, -42); c.lineTo(15, -60); c.stroke();
      break;
  }
  c.restore();
}
function drawMark(c, o, sx) {
  const s = o.s, y = o.y;
  c.save(); c.translate(sx, y); c.scale(s, s);
  switch (o.kind) {
    case 'barn':
      c.fillStyle = '#b5332e'; c.fillRect(-55, -60, 110, 60);
      c.fillStyle = '#5a5a60'; c.beginPath(); c.moveTo(-64, -58); c.lineTo(0, -98); c.lineTo(64, -58); c.closePath(); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(-18, -40, 36, 40);
      c.beginPath(); c.moveTo(-18, -40); c.lineTo(18, 0); c.moveTo(18, -40); c.lineTo(-18, 0); c.stroke();
      c.strokeRect(-55, -60, 110, 60);
      break;
    case 'hay':
      c.fillStyle = '#f4f4f0'; rr(c, -18, -26, 36, 26, 10); c.fill();
      c.fillStyle = '#dcdcd4'; ell(c, 14, -13, 6, 12); c.fill();
      break;
    case 'cabin':
      c.fillStyle = '#9a3b2e'; c.fillRect(-36, -38, 72, 38);
      c.fillStyle = '#5a9a3a'; c.beginPath(); c.moveTo(-44, -36); c.lineTo(0, -64); c.lineTo(44, -36); c.closePath(); c.fill();
      c.fillStyle = '#7cc04a'; c.fillRect(-44, -40, 88, 5);
      c.fillStyle = '#fff'; c.fillRect(-24, -28, 14, 12); c.fillRect(10, -28, 14, 12);
      c.fillStyle = '#4a2a1a'; c.fillRect(-6, -24, 12, 24);
      break;
    case 'house':
      c.fillStyle = o.col; c.fillRect(-26, -34, 52, 34);
      c.fillStyle = '#5a5a66'; c.beginPath(); c.moveTo(-30, -32); c.lineTo(0, -52); c.lineTo(30, -32); c.closePath(); c.fill();
      c.fillStyle = '#ffe08a'; c.fillRect(-18, -24, 10, 10); c.fillRect(8, -24, 10, 10);
      break;
    case 'ice':
      c.fillStyle = '#f2f8ff'; c.beginPath(); c.moveTo(-40, 0); c.lineTo(-30, -14); c.lineTo(10, -18); c.lineTo(36, -6); c.lineTo(42, 0); c.closePath(); c.fill();
      c.fillStyle = '#cfe2f5'; c.fillRect(-40, 0, 82, 4);
      break;
    case 'reeds':
      c.strokeStyle = '#6f8f3a'; c.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-18 + i * 6, 0); c.quadraticCurveTo(-18 + i * 6 + Math.sin(G.time + i) * 3, -20, -14 + i * 6 + Math.sin(G.time * 1.3 + i) * 5, -40 - (i % 3) * 8); c.stroke(); }
      c.fillStyle = '#7a5230'; for (let i = 1; i < 7; i += 2) { ell(c, -14 + i * 6, -42 - (i % 3) * 8, 2.5, 7); c.fill(); }
      break;
    case 'island':
      c.fillStyle = '#e8d49a'; ell(c, 0, 0, 70, 16); c.fill();
      c.restore(); drawTree(c, 'palm', sx, y - 6, 0.8 * s, G.time + o.ph); return;
    case 'lighthouse':
      c.fillStyle = '#6a6a70'; ell(c, 0, 0, 40, 12); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-14, -4); c.lineTo(-9, -110); c.lineTo(9, -110); c.lineTo(14, -4); c.closePath(); c.fill();
      c.fillStyle = '#d8403a'; for (let i = 0; i < 3; i++) c.fillRect(-13 + i * 1.5, -30 - i * 30, 26 - i * 3, 14);
      c.fillStyle = '#ffe680'; c.fillRect(-9, -124, 18, 14);
      c.fillStyle = '#333'; c.beginPath(); c.moveTo(-12, -124); c.lineTo(0, -138); c.lineTo(12, -124); c.closePath(); c.fill();
      break;
    case 'boat':
      c.restore();
      drawEmoji(c, o.e, sx, y + Math.sin(G.time * 2 + o.ph) * 2, o.s, o.vx > 0);
      return;
  }
  c.restore();
}
function drawBigMark(c, o, sx, baseY) {
  c.save(); c.translate(sx, baseY);
  switch (o.kind) {
    case 'pyramid': {
      const s = 1.4 * o.s;
      c.scale(s, s);
      c.fillStyle = '#e2b56a'; c.beginPath(); c.moveTo(-90, 0); c.lineTo(0, -90); c.lineTo(90, 0); c.closePath(); c.fill();
      c.fillStyle = '#c99a50'; c.beginPath(); c.moveTo(0, -90); c.lineTo(90, 0); c.lineTo(30, 0); c.closePath(); c.fill();
      c.fillStyle = '#d8a85a'; c.beginPath(); c.moveTo(150, 0); c.lineTo(200, -50); c.lineTo(250, 0); c.closePath(); c.fill();
      break;
    }
    case 'volcano':
      c.fillStyle = '#7f7fa8'; c.beginPath(); c.moveTo(-300, 30); c.lineTo(-60, -230); c.lineTo(60, -230); c.lineTo(300, 30); c.closePath(); c.fill();
      c.fillStyle = '#f6f8ff'; c.beginPath(); c.moveTo(-60, -230); c.lineTo(60, -230); c.lineTo(100, -186); c.lineTo(50, -196); c.lineTo(0, -180); c.lineTo(-50, -198); c.lineTo(-100, -186); c.closePath(); c.fill();
      break;
    case 'uluru':
      c.fillStyle = '#c4552e'; c.beginPath(); c.moveTo(-260, 20); c.quadraticCurveTo(-240, -110, -120, -120); c.lineTo(150, -116); c.quadraticCurveTo(250, -100, 270, 20); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,40,20,.35)'; c.lineWidth = 6;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 60, -112); c.quadraticCurveTo(i * 62 + 10, -60, i * 66, 10); c.stroke(); }
      break;
    case 'waterfall': {
      // fossefall nedover fjellsida
      const h = 150;
      c.fillStyle = 'rgba(235,245,255,.85)';
      c.fillRect(-7, -h, 14, h);
      c.fillStyle = 'rgba(255,255,255,.9)';
      for (let i = 0; i < 6; i++) { const yy = -h + ((G.time * 80 + i * 26) % h); c.fillRect(-6, yy, 12, 9); }
      ell(c, 0, 0, 22, 7); c.fill();
      break;
    }
  }
  c.restore();
}

// ---------- Tegning: toget ----------
function wagonLeft(T, k) { return T.x - LOCO - GAP - k * (WAG + GAP) - WAG; }
function windowPos(T, seat) {
  const k = Math.floor(seat / 3), j = seat % 3;
  return [wagonLeft(T, k) + 34 + j * 52, TRACK_Y - 95];
}
function drawWheel(c, x, y, r, ang, col) {
  c.fillStyle = '#2a2a30'; circ(c, x, y, r); c.fill();
  c.fillStyle = col; circ(c, x, y, r * 0.78); c.fill();
  c.strokeStyle = '#2a2a30'; c.lineWidth = Math.max(2, r * 0.14);
  c.beginPath();
  for (let i = 0; i < 4; i++) { const a = ang + i * Math.PI / 4; c.moveTo(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75); c.lineTo(x - Math.cos(a) * r * .75, y - Math.sin(a) * r * .75); }
  c.stroke();
  c.fillStyle = '#f2c14e'; circ(c, x, y, r * 0.22); c.fill();
}
function drawDriver(c, x, y) {
  drawEmoji(c, G.train.driver, x, y + 16, 34, false);
  // konduktørlue
  c.fillStyle = '#1f3a7a'; rr(c, x - 14, y - 22, 28, 11, 5); c.fill();
  c.fillRect(x - 17, y - 13, 34, 4);
  c.fillStyle = '#f2c14e'; circ(c, x, y - 17, 3); c.fill();
}
function drawTrain(c, sxFront) {
  const T = G.train, ang = T.wheel;
  const bob = Math.sin(G.time * 18) * Math.min(1, T.v / 200) * 0.8;
  const steam = T.kind === 'steam';
  const wagCol = steam ? '#2f8f6a' : '#eef2f6', wagBand = steam ? '#f6e7b8' : '#d8232a', roof = steam ? '#3a3a44' : '#9aa4b0';
  // vogner
  for (let k = 0; k < NWAG; k++) {
    const x0 = wagonLeft(T, k) - T.x + sxFront;
    c.save(); c.translate(x0, TRACK_Y + bob);
    c.fillStyle = '#444'; c.fillRect(WAG, -44, GAP, 6); // kobling
    drawWheel(c, 28, -12, 12, ang * 2, '#c33'); drawWheel(c, 56, -12, 12, ang * 2, '#c33');
    drawWheel(c, 114, -12, 12, ang * 2, '#c33'); drawWheel(c, 142, -12, 12, ang * 2, '#c33');
    c.fillStyle = '#333'; c.fillRect(8, -40, WAG - 16, 9);
    c.fillStyle = wagCol; rr(c, 0, -130, WAG, 94, 12); c.fill();
    c.fillStyle = wagBand; c.fillRect(0, steam ? -122 : -62, WAG, steam ? 46 : 8);
    c.fillStyle = roof; rr(c, -4, -140, WAG + 8, 16, 8); c.fill();
    for (let j = 0; j < 3; j++) {
      const wx = 14 + j * 52, seat = k * 3 + j;
      c.fillStyle = '#bfe3ff'; rr(c, wx, -114, 40, 38, 7); c.fill();
      const p = T.seats[seat];
      if (p) {
        c.save(); rr(c, wx, -114, 40, 38, 7); c.clip();
        const hop = Math.max(0, T.seatT[seat]) * 6;
        drawEmoji(c, p, wx + 20, -74 - Math.abs(Math.sin(G.time * 3 + seat)) * 1.5 - hop, 30, false);
        c.restore();
      }
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(wx + 4, -110, 6, 14);
    }
    c.restore();
  }
  // lokomotiv
  c.save(); c.translate(sxFront, TRACK_Y + bob);
  if (steam) {
    c.fillStyle = '#444'; c.beginPath(); c.moveTo(4, -4); c.lineTo(-24, -40); c.lineTo(-24, -4); c.closePath(); c.fill();
    c.fillStyle = '#c7362f'; c.fillRect(-222, -50, 210, 14);
    c.fillStyle = '#888'; rr(c, -46, -48, 30, 20, 4); c.fill();
    drawWheel(c, -205, -15, 15, ang * 1.4, '#c7362f');
    drawWheel(c, -152, -23, 23, ang, '#c7362f'); drawWheel(c, -102, -23, 23, ang, '#c7362f'); drawWheel(c, -52, -23, 23, ang, '#c7362f');
    // stang mellom hjulene
    const px = Math.cos(ang) * 10, py = Math.sin(ang) * 10;
    c.strokeStyle = '#b8b8c0'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-152 + px, -23 + py); c.lineTo(-52 + px, -23 + py); c.lineTo(-30, -38); c.stroke();
    c.fillStyle = '#e0413a'; rr(c, -178, -116, 166, 68, 30); c.fill();
    c.fillStyle = '#f2c14e'; for (const bx of [-150, -105, -60]) c.fillRect(bx, -116, 6, 68);
    c.fillStyle = '#333'; rr(c, -26, -112, 18, 60, 8); c.fill();
    c.fillStyle = '#333'; c.fillRect(-60, -152, 24, 38); c.fillRect(-66, -162, 36, 12);
    c.fillStyle = '#f2c14e'; ell(c, -106, -116, 15, 12); c.fill();
    c.fillStyle = '#333'; c.fillRect(-22, -134, 16, 18);
    c.fillStyle = '#fff6a0'; circ(c, -10, -125, 6); c.fill();
    // førerhus
    c.fillStyle = '#c7362f'; c.fillRect(-232, -152, 64, 104);
    c.fillStyle = '#333'; rr(c, -242, -164, 84, 15, 6); c.fill();
    c.fillStyle = '#bfe3ff'; rr(c, -222, -138, 44, 42, 6); c.fill();
    c.save(); rr(c, -222, -138, 44, 42, 6); c.clip(); drawDriver(c, -200, -114); c.restore();
    c.fillStyle = '#f2c14e'; c.fillRect(-232, -82, 64, 5);
  } else {
    drawWheel(c, -200, -14, 14, ang * 1.6, '#555'); drawWheel(c, -160, -14, 14, ang * 1.6, '#555');
    drawWheel(c, -70, -14, 14, ang * 1.6, '#555'); drawWheel(c, -30, -14, 14, ang * 1.6, '#555');
    c.fillStyle = '#333'; c.fillRect(-226, -40, 222, 10);
    c.fillStyle = '#d8232a';
    c.beginPath(); c.moveTo(-230, -140); c.lineTo(-70, -140); c.quadraticCurveTo(-8, -132, 4, -60); c.lineTo(4, -36); c.lineTo(-230, -36); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-230, -72, 232, 8);
    c.fillStyle = '#26303f';
    c.beginPath(); c.moveTo(-64, -134); c.quadraticCurveTo(-22, -128, -10, -92); c.lineTo(-44, -92); c.closePath(); c.fill();
    c.fillStyle = '#bfe3ff'; rr(c, -112, -128, 42, 38, 6); c.fill();
    c.save(); rr(c, -112, -128, 42, 38, 6); c.clip(); drawDriver(c, -91, -106); c.restore();
    for (let j = 0; j < 2; j++) { c.fillStyle = '#bfe3ff'; rr(c, -214 + j * 50, -122, 36, 30, 5); c.fill(); }
    c.fillStyle = '#fff6a0'; circ(c, -6, -52, 5); c.fill();
    c.fillStyle = '#9aa4b0'; c.fillRect(-200, -146, 120, 6);
    c.strokeStyle = '#333'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-170, -146); c.lineTo(-140, -176); c.lineTo(-110, -146); c.moveTo(-160, -178); c.lineTo(-120, -174); c.stroke();
  }
  c.restore();
}
function drawTrainLights(c, sxFront, amount, wagonsLit) {
  if (amount <= 0.01 && !wagonsLit) return;
  const T = G.train, steam = T.kind === 'steam';
  c.save(); c.globalCompositeOperation = 'lighter';
  const hx = sxFront + (steam ? -10 : -6), hy = TRACK_Y + (steam ? -125 : -52);
  const g = c.createRadialGradient(hx, hy, 4, hx + 160, hy + 20, 260);
  g.addColorStop(0, `rgba(255,240,170,${0.7 * amount})`); g.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(hx, hy - 6); c.lineTo(hx + 420, hy - 70); c.lineTo(hx + 420, hy + 110); c.lineTo(hx, hy + 6); c.closePath(); c.fill();
  if (wagonsLit) {
    c.fillStyle = 'rgba(255,210,120,0.3)';
    for (let s = 0; s < SEATS; s++) { const [wx] = windowPos(T, s); rr(c, wx - T.x + sxFront - 22, TRACK_Y - 116, 44, 42, 8); c.fill(); }
  }
  c.restore();
}

// ---------- Tegnede dyr ----------
// Noen emoji viser bare hodet (løve, rev, bjørn, panda …) eller finnes ikke (gnu, struts, impala …).
// Disse dyrene tegnes derfor med hele kroppen her. Alle ser mot venstre, føttene står i y = 0,
// og de er tegnet i en boks på ca. 100 × 100.
const VEC = {
  love: { col: '#e2a640', belly: '#f3d08a', bl: 64, bh: 30, leg: 26, lw: 9, neck: [-6, -4], head: [13, 12], snout: [9, 7], snoutC: '#f3d08a',
    ear: 'round', earC: '#c88a30', tail: 'tuft', tailC: '#7a3e1a', mane: '#a8561e', nose: '#5a3020' },
  gepard: { col: '#eab84e', belly: '#fbecc0', bl: 62, bh: 21, leg: 33, lw: 5.5, neck: [-8, -5], head: [9, 8], snout: [5, 5], snoutC: '#fbecc0',
    ear: 'round', earC: '#b88a30', spots: '#3a2a1a', tail: 'long', tears: true, nose: '#3a2a1a' },
  hyene: { col: '#bca47c', belly: '#d8c8a0', bl: 54, bh: 27, leg: 27, lw: 7.5, slope: 0.2, neck: [-7, -3], head: [11, 10], snout: [9, 6], snoutC: '#5a4a3a',
    ear: 'round', earC: '#6a5640', spots: '#5a4630', tail: 'bushy', tailC: '#4a3828', manes: '#4a3828', nose: '#222' },
  gnu: { col: '#626a74', belly: '#7c828c', bl: 56, bh: 28, leg: 32, lw: 6, slope: 0.12, neck: [-7, -5], head: [9, 13], snout: [6, 8], snoutC: '#3a3a40',
    ear: 'point', earC: '#4a4e56', horns: 'gnu', beard: '#24242a', manes: '#24242a', tail: 'tuft', tailC: '#24242a', nose: '#222', stripes: '#4a5058' },
  impala: { col: '#c47a3e', belly: '#f6efe0', bl: 46, bh: 20, leg: 34, lw: 4.5, neck: [-9, -13], head: [7, 8], snout: [6, 5], snoutC: '#d88e50',
    ear: 'point', earC: '#a8622e', horns: 'impala', tail: 'short', nose: '#2a2a30' },
  vortesvin: { col: '#7c6c64', belly: '#8c7c72', bl: 48, bh: 27, leg: 17, lw: 7, neck: [-1, 5], head: [13, 11], snout: [10, 8], snoutC: '#8c7c72',
    ear: 'point', earC: '#5a4a42', tusks: true, manes: '#3a2c24', tail: 'up', tailC: '#3a2c24', nose: '#3a2c24' },
  rev: { col: '#e27a2e', belly: '#fff3e6', bl: 46, bh: 18, leg: 20, lw: 5, neck: [-7, -6], head: [9, 8], snout: [10, 5], snoutC: '#fff3e6',
    ear: 'point', earC: '#3a2a20', tail: 'bushy', tailC: '#e27a2e', tailTip: '#ffffff', nose: '#222', socks: '#3a2a20' },
  ulv: { col: '#8a909a', belly: '#dadee4', bl: 56, bh: 24, leg: 28, lw: 7, neck: [-7, -6], head: [11, 10], snout: [11, 6], snoutC: '#dadee4',
    ear: 'point', earC: '#6a7078', tail: 'bushy', tailC: '#7a808a', nose: '#222' },
  bjorn: { col: '#7c4a2a', belly: '#8c5a38', bl: 64, bh: 36, leg: 20, lw: 12, neck: [-3, -1], head: [14, 13], snout: [8, 7], snoutC: '#b8865a',
    ear: 'round', earC: '#5a3420', tail: 'nub', nose: '#222' },
  isbjorn: { col: '#f4f2e8', belly: '#e8e4d4', bl: 68, bh: 34, leg: 22, lw: 12, neck: [-12, -1], head: [12, 11], snout: [9, 7], snoutC: '#f4f2e8',
    ear: 'round', earC: '#ddd8c8', tail: 'nub', nose: '#222', outline: '#b8b4a4' },
  panda: { col: '#f6f6f2', belly: '#f6f6f2', bl: 58, bh: 34, leg: 20, lw: 12, neck: [-3, -2], head: [15, 14], snout: [7, 6], snoutC: '#f6f6f2',
    ear: 'round', earC: '#222', legC: '#222', band: '#222', eyePatch: '#222', tail: 'nub', nose: '#222', outline: '#c8c8c0' },
  sebra: { col: '#f8f8f4', belly: '#f8f8f4', bl: 56, bh: 27, leg: 32, lw: 7, neck: [-8, -9], head: [10, 9], snout: [9, 7], snoutC: '#2a2a2a',
    ear: 'point', earC: '#2a2a2a', stripes: '#1e1e22', stripesN: 9, manes: '#1e1e22', tail: 'tuft', tailC: '#1e1e22', nose: '#111', outline: '#b8b8b0', legStripes: true },
  sjiraff: { col: '#f0bb5a', belly: '#f6d38a', bl: 50, bh: 26, leg: 48, lw: 6, slope: 0.22, neck: [-14, -50], head: [8, 6.5], snout: [7, 5], snoutC: '#f6d38a',
    ear: 'point', earC: '#d89a40', patches: '#a8622a', ossicones: true, manes: '#a8622a', tail: 'tuft', tailC: '#5a3018', nose: '#5a3018' },
  elg: { col: '#5e3c24', belly: '#6e4a30', bl: 60, bh: 32, leg: 40, lw: 6.5, slope: 0.1, neck: [-8, -4], head: [12, 9], snout: [12, 9], snoutC: '#4e3020',
    ear: 'point', earC: '#4e3020', legC: '#c4ac90', antlers: true, beard: '#4e3020', tail: 'nub', nose: '#2a1a10' },
  vaskebjorn: { col: '#8c8c94', belly: '#b8b8be', bl: 44, bh: 22, leg: 16, lw: 6, neck: [-6, -3], head: [10, 9], snout: [8, 5], snoutC: '#f2f2ee',
    ear: 'round', earC: '#5a5a62', eyePatch: '#26262c', mask: true, tail: 'bushy', tailC: '#8c8c94', tailRings: '#3a3a40', nose: '#222', legC: '#4a4a52' }
};
function vecDark(S) { return S._dark || (S._dark = rgb(shade(hex(S.col), 0.72))); }
function drawQuad(c, S, t, moving) {
  const L = S.leg, bl = S.bl, bh = S.bh, sl = S.slope || 0;
  const by = -L - bh / 2 + 5;
  const cs = Math.cos(sl), sn = Math.sin(sl);
  const rot = (x, y) => [x * cs + y * sn, by - x * sn + y * cs];
  const dark = vecDark(S), legC = S.legC || S.col, legFar = S.legC || dark;
  const sw = moving ? 0.4 : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const leg = (x, ph, col, far) => {
    const [hx, hy] = rot(x, bh * 0.2);
    const len = -hy;
    const a = Math.sin(t + ph) * sw;
    const fx = hx + Math.sin(a) * len, fy = hy + Math.cos(a) * len - (moving ? Math.max(0, Math.sin(t + ph)) * 3 : 0);
    c.strokeStyle = col; c.lineWidth = S.lw;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(fx, fy); c.stroke();
    if (S.legStripes) { c.lineCap = 'butt'; c.strokeStyle = '#1e1e22'; c.lineWidth = S.lw; for (let k = 1; k < 4; k++) { const u = 0.15 + k * 0.2; c.beginPath(); c.moveTo(lerp(hx, fx, u), lerp(hy, fy, u)); c.lineTo(lerp(hx, fx, u + 0.06), lerp(hy, fy, u + 0.07)); c.stroke(); } c.lineCap = 'round'; }
    if (S.socks) { c.strokeStyle = S.socks; c.beginPath(); c.moveTo(lerp(hx, fx, 0.6), lerp(hy, fy, 0.6)); c.lineTo(fx, fy); c.stroke(); }
    if (S.outline && !far) { c.strokeStyle = S.outline; c.lineWidth = 1; }
  };
  // bein på andre siden
  leg(-bl * 0.3 - 6, Math.PI, legFar, true); leg(bl * 0.3 + 6, 0, legFar, true);
  // hale
  const [tx, ty] = rot(bl * 0.47, -bh * 0.15);
  const tc = S.tailC || S.col;
  c.strokeStyle = tc; c.fillStyle = tc;
  const wag = Math.sin(t * 0.5) * 3;
  switch (S.tail) {
    case 'tuft':
      c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 14, ty + 4, tx + 12 + wag, ty + 22); c.stroke();
      ell(c, tx + 12 + wag, ty + 24, 3.5, 5); c.fill(); break;
    case 'long':
      c.strokeStyle = S.col; c.lineWidth = 3; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 20, ty + 22, tx + 28 + wag, ty + 8); c.stroke();
      c.strokeStyle = '#3a2a1a'; c.lineWidth = 3.4;
      for (let k = 0; k < 3; k++) { const px = tx + 21 + k * 2.5 + wag * .6, py = ty + 16 - k * 3; c.beginPath(); c.moveTo(px - 1.5, py - 1); c.lineTo(px + 1.5, py + 1); c.stroke(); }
      break;
    case 'bushy':
      c.save(); c.translate(tx + 3, ty + 2); c.rotate(0.55 + wag * 0.03);
      ell(c, 13, 0, 15, 6.5); c.fill();
      if (S.tailTip) { c.fillStyle = S.tailTip; ell(c, 25, 0, 4.5, 4.5); c.fill(); }
      if (S.tailRings) { c.fillStyle = S.tailRings; for (let k = 0; k < 3; k++) c.fillRect(6 + k * 7, -6, 3, 12); }
      c.restore(); break;
    case 'nub': c.fillStyle = S.col; circ(c, tx + 1, ty, 5); c.fill(); break;
    case 'short': c.fillStyle = S.col; ell(c, tx + 3, ty - 2, 4, 6); c.fill(); c.fillStyle = '#fff'; ell(c, tx + 4, ty, 2.5, 4); c.fill(); break;
    case 'up':
      c.lineWidth = 2; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + 4, ty - 26); c.stroke();
      ell(c, tx + 4, ty - 28, 2.5, 4); c.fill(); break;
  }
  // kropp
  c.save(); c.translate(0, by); c.rotate(-sl);
  ell(c, 0, 0, bl / 2, bh / 2);
  c.fillStyle = S.col; c.fill();
  if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.2; c.stroke(); }
  c.save(); ell(c, 0, 0, bl / 2, bh / 2); c.clip();
  if (S.belly !== S.col) { c.fillStyle = S.belly; ell(c, -2, bh * 0.34, bl * 0.4, bh * 0.28); c.fill(); }
  if (S.spots) {
    c.fillStyle = S.spots;
    for (let i = 0; i < 18; i++) { circ(c, (hash(i * 3.7) - 0.5) * bl * 0.95, (hash(i * 5.3) - 0.6) * bh * 0.9, 1.6 + hash(i) * 1.4); c.fill(); }
  }
  if (S.stripes) {
    const n = S.stripesN || 6, w = S.stripesN ? 3.2 : 2.2;
    c.fillStyle = S.stripes;
    for (let i = 0; i < n; i++) c.fillRect(-bl * 0.45 + i * bl * 0.9 / n, -bh / 2, w, S.stripesN ? bh * 0.85 : bh * 0.6);
  }
  if (S.patches) {
    c.fillStyle = S.patches;
    for (let i = 0; i < 14; i++) { rr(c, (hash(i * 2.3) - 0.5) * bl * 0.9 - 4, (hash(i * 4.1) - 0.55) * bh * 0.9 - 3, 7 + hash(i) * 3, 6 + hash(i * 9) * 3, 2.5); c.fill(); }
  }
  if (S.band) { c.fillStyle = S.band; ell(c, -bl * 0.2, -2, bl * 0.17, bh * 0.6); c.fill(); }
  c.restore();
  c.restore();
  // hals og hode
  const [nx, ny] = rot(-bl * 0.36, -bh * 0.12);
  const hx = nx + S.neck[0], hy = ny + S.neck[1] - S.head[1] * 0.55;
  if (S.mane) {
    c.fillStyle = S.mane;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; circ(c, hx + 3 + Math.cos(a) * S.head[1] * 1.15, hy + 2 + Math.sin(a) * S.head[1] * 1.2, S.head[1] * 0.55); c.fill(); }
    circ(c, hx + 3, hy + 2, S.head[1] * 1.25); c.fill();
  }
  c.strokeStyle = S.col; c.lineWidth = Math.min(bh * 0.75, S.head[1] * 1.5);
  c.beginPath(); c.moveTo(nx + 4, ny + 4); c.lineTo(hx + 2, hy + 2); c.stroke();
  if (S.patches) {
    c.fillStyle = S.patches;
    for (let k = 1; k < 6; k++) { const u = k / 6; circ(c, lerp(nx + 4, hx + 2, u) + 1.5, lerp(ny + 4, hy + 2, u), 2.4); c.fill(); }
  }
  if (S.manes) { c.strokeStyle = S.manes; c.lineWidth = 3; c.beginPath(); c.moveTo(nx + 10, ny - bh * 0.32); c.lineTo(hx + S.head[0] * 0.4, hy - S.head[1] * 0.6); c.stroke(); }
  drawHead(c, S, hx, hy);
  // bein på denne siden
  leg(-bl * 0.3, 0, legC, false); leg(bl * 0.3, Math.PI, legC, false);
}
function drawHead(c, S, hx, hy) {
  const [rx, ry] = S.head;
  const dark = vecDark(S);
  // ører
  const ex = hx + rx * 0.35, ey = hy - ry * 0.82;
  c.fillStyle = S.earC || dark;
  if (S.ear === 'round') { circ(c, ex, ey, ry * 0.38); c.fill(); c.fillStyle = S.col; circ(c, ex, ey + 1, ry * 0.2); c.fill(); }
  else { c.beginPath(); c.moveTo(ex - ry * 0.32, ey + ry * 0.3); c.lineTo(ex + ry * 0.12, ey - ry * 0.75); c.lineTo(ex + ry * 0.42, ey + ry * 0.35); c.closePath(); c.fill(); }
  // horn
  if (S.horns === 'gnu') {
    c.strokeStyle = '#c8c0b0'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(hx - 1, hy - ry * 0.75); c.quadraticCurveTo(hx - rx * 1.6, hy - ry * 0.8, hx - rx * 1.1, hy - ry * 1.55);
    c.moveTo(hx + 2, hy - ry * 0.75); c.quadraticCurveTo(hx + rx * 1.5, hy - ry * 0.8, hx + rx * 1.2, hy - ry * 1.5); c.stroke();
  } else if (S.horns === 'impala') {
    c.strokeStyle = '#3a2a20'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(hx + 1, hy - ry * 0.7); c.bezierCurveTo(hx + rx * 1.2, hy - ry * 1.8, hx - rx * 0.6, hy - ry * 2.4, hx + rx * 0.5, hy - ry * 3.3); c.stroke();
  }
  if (S.ossicones) {
    c.strokeStyle = S.col; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(hx + 1, hy - ry * 0.6); c.lineTo(hx + 1, hy - ry * 1.7); c.moveTo(hx + 4, hy - ry * 0.6); c.lineTo(hx + 5, hy - ry * 1.6); c.stroke();
    c.fillStyle = '#5a3018'; circ(c, hx + 1, hy - ry * 1.75, 1.8); c.fill(); circ(c, hx + 5, hy - ry * 1.65, 1.8); c.fill();
  }
  if (S.antlers) {
    c.fillStyle = '#e2d2b0'; c.strokeStyle = '#e2d2b0'; c.lineWidth = 3;
    for (const dir of [-1, 1]) {
      const ax = hx + 3 + dir * 2, ay = hy - ry * 0.8;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + dir * 7, ay - 5); c.stroke();
      c.beginPath(); c.moveTo(ax + dir * 5, ay - 3); c.quadraticCurveTo(ax + dir * 18, ay - 4, ax + dir * 20, ay - 14);
      c.lineTo(ax + dir * 16, ay - 12); c.lineTo(ax + dir * 15, ay - 18); c.lineTo(ax + dir * 11, ay - 11); c.lineTo(ax + dir * 8, ay - 15); c.lineTo(ax + dir * 7, ay - 6); c.closePath(); c.fill();
    }
  }
  // hode
  c.fillStyle = S.col; ell(c, hx, hy, rx, ry); c.fill();
  if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1; c.stroke(); }
  // snute
  const sx = hx - rx * 0.78, sy = hy + ry * 0.3;
  c.fillStyle = S.snoutC || S.col; ell(c, sx, sy, S.snout[0], S.snout[1]); c.fill();
  if (S.beard) { c.fillStyle = S.beard; c.beginPath(); c.moveTo(sx + 2, sy + S.snout[1] * 0.6); c.lineTo(sx + 6, sy + S.snout[1] + 9); c.lineTo(sx + 9, sy + S.snout[1] * 0.4); c.closePath(); c.fill(); }
  if (S.tusks) {
    c.strokeStyle = '#fffaf0'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(sx + 1, sy + 2); c.quadraticCurveTo(sx - 7, sy + 1, sx - 6, sy - 8); c.stroke();
    c.fillStyle = '#5a4a42'; circ(c, hx - rx * 0.1, hy + ry * 0.05, 2.5); c.fill(); circ(c, sx + 5, sy - S.snout[1] * 0.9, 2); c.fill();
  }
  c.fillStyle = S.nose || '#222'; ell(c, sx - S.snout[0] * 0.8, sy - S.snout[1] * 0.35, 2.6, 2.2); c.fill();
  // øye
  const ox = hx - rx * 0.3, oy = hy - ry * 0.2;
  if (S.mask) { c.fillStyle = S.eyePatch; ell(c, hx - rx * 0.25, oy + 1, rx * 0.75, ry * 0.26); c.fill(); }
  else if (S.eyePatch) { c.fillStyle = S.eyePatch; c.save(); c.translate(ox, oy + 1); c.rotate(0.5); ell(c, 0, 0, rx * 0.26, ry * 0.32); c.fill(); c.restore(); }
  c.fillStyle = S.eyePatch ? '#fff' : '#1a1a1a'; circ(c, ox, oy, 2); c.fill();
  if (S.eyePatch) { c.fillStyle = '#1a1a1a'; circ(c, ox - 0.4, oy, 1.2); c.fill(); }
  else { c.fillStyle = '#fff'; circ(c, ox - 0.6, oy - 0.7, 0.7); c.fill(); }
  if (S.tears) { c.strokeStyle = '#2a1a10'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox - 0.5, oy + 2); c.quadraticCurveTo(ox - 2, oy + 6, sx - 1, sy + 1); c.stroke(); }
  // munn
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(sx - S.snout[0] * 0.6, sy + S.snout[1] * 0.45); c.quadraticCurveTo(sx, sy + S.snout[1] * 0.7, sx + S.snout[0] * 0.4, sy + S.snout[1] * 0.4); c.stroke();
}
function drawOstrich(c, t, moving) {
  c.lineCap = 'round';
  const sw = moving ? 0.55 : 0;
  for (const [ph, col] of [[Math.PI, '#d0908a'], [0, '#eaa8a0']]) {
    const a = Math.sin(t + ph) * sw;
    c.strokeStyle = col; c.lineWidth = 4;
    const kx = 2 + Math.sin(a) * 22, ky = -26;
    c.beginPath(); c.moveTo(2, -50); c.lineTo(kx + 4, ky); c.lineTo(kx + Math.sin(a) * 22 - 2, -(moving ? Math.max(0, Math.sin(t + ph)) * 4 : 0)); c.stroke();
  }
  c.fillStyle = '#f4f4ee'; ell(c, 28, -64, 10, 9); c.fill();
  c.fillStyle = '#2a2a2a'; ell(c, 6, -60, 25, 15); c.fill();
  c.fillStyle = '#4a4a4a'; ell(c, 10, -62, 14, 7); c.fill();
  c.strokeStyle = '#eab4aa'; c.lineWidth = 5;
  const bob = moving ? Math.sin(t * 2) * 3 : 0;
  c.beginPath(); c.moveTo(-14, -66); c.quadraticCurveTo(-24, -84, -20 + bob, -104); c.stroke();
  c.fillStyle = '#9a9a9a'; ell(c, -22 + bob, -107, 6.5, 5.5); c.fill();
  c.fillStyle = '#e8a060'; c.beginPath(); c.moveTo(-27 + bob, -108); c.lineTo(-34 + bob, -105); c.lineTo(-27 + bob, -103); c.closePath(); c.fill();
  c.fillStyle = '#1a1a1a'; circ(c, -23 + bob, -108, 1.6); c.fill();
}
function drawKoala(c) {
  c.fillStyle = '#9a9aa4'; ell(c, 2, -30, 22, 28); c.fill();
  c.fillStyle = '#ece8e0'; ell(c, -4, -24, 12, 19); c.fill();
  c.fillStyle = '#8a8a94'; ell(c, -16, -38, 6, 14); c.fill(); ell(c, -8, -4, 11, 5); c.fill(); ell(c, 14, -4, 11, 5); c.fill();
  for (const x of [-24, 14]) { c.fillStyle = '#9a9aa4'; circ(c, x, -78, 12); c.fill(); c.fillStyle = '#f2eee8'; circ(c, x, -77, 7); c.fill(); }
  c.fillStyle = '#9a9aa4'; circ(c, -5, -66, 20); c.fill();
  c.fillStyle = '#2a2a30'; ell(c, -10, -61, 6, 8.5); c.fill();
  circ(c, -18, -70, 2.2); c.fill(); circ(c, 2, -70, 2.2); c.fill();
}
function drawFrog(c, t) {
  const g = '#4caf3a', d = '#3a8a2c';
  c.fillStyle = d; ell(c, 12, -9, 13, 9); c.fill();
  c.fillStyle = g; ell(c, 0, -15, 21, 14); c.fill();
  c.fillStyle = '#cfe88a'; ell(c, -6, -10, 13, 7); c.fill();
  c.fillStyle = d; ell(c, -15, -3, 7, 3.5); c.fill();
  for (const x of [-13, 3]) {
    c.fillStyle = g; circ(c, x, -28, 7.5); c.fill();
    c.fillStyle = '#fff'; circ(c, x, -29, 5); c.fill();
    c.fillStyle = '#1a1a1a'; circ(c, x - 1, -29, 2.6); c.fill();
  }
  c.strokeStyle = '#2a6a20'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-19, -16); c.quadraticCurveTo(-8, -10, 2, -16); c.stroke();
}
function drawVec(c, id, t, moving) {
  if (VEC[id]) return drawQuad(c, VEC[id], t, moving);
  if (id === 'struts') return drawOstrich(c, t, moving);
  if (id === 'koala') return drawKoala(c);
  if (id === 'frosk') return drawFrog(c, t);
}
// Tegner et dyr: tegnet med kode hvis det finnes, ellers emoji
function drawCreature(c, a, x, y, size, flip, rot) {
  const v = a.def.vec;
  if (!v) return drawEmoji(c, a.e, x, y, size, flip, rot);
  c.save(); c.translate(x, y);
  if (rot) c.rotate(rot);
  if (flip) c.scale(-1, 1);
  const k = size / 100 * 1.3; c.scale(k, k);
  const moving = a.type === 'walk' || (a.type === 'hop' && (a.hopT % 2.2) < 0.5);
  drawVec(c, v, G.time * (a.def.spd ? 9 * Math.sqrt(a.def.spd) : 9) + a.ph, moving);
  c.restore();
}
// Lite bilde av dyret til menyer og album
const iconCache = {};
function iconHTML(id) {
  const d = ANIMALS[id];
  if (!d.vec) return d.e;
  if (!iconCache[id]) {
    try {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d');
      const tall = d.vec === 'struts' || d.vec === 'impala' || d.vec === 'sjiraff' || d.vec === 'elg';
      const s = tall ? 1.0 : 1.18;
      g.translate(66, tall ? 122 : 110); g.scale(s, s);
      drawVec(g, d.vec, 0, false);
      iconCache[id] = cv.toDataURL('image/png');
    } catch (e) { return d.name; }
  }
  return `<img class="vi" src="${iconCache[id]}" alt="">`;
}

// ---------- Tegning: dyr ----------
function animalScreen(a) { return a.lx - G.train.x * a.f + FX; }
function animalPose(a) {
  // returnerer [xoff, yoff, synlig(0..1), rot]
  let yo = 0, xo = 0, vis = 1, rot = 0;
  const t = G.time;
  switch (a.type) {
    case 'walk': yo = -Math.abs(Math.sin(t * 7 + a.ph)) * 3; break;
    case 'stand': yo = -Math.max(0, Math.sin(t * 1.3 + a.ph) - 0.85) * 30; break;
    case 'hop': { const p = (a.hopT % 2.2) / 0.5; if (p < 1) yo = -Math.sin(p * Math.PI) * a.size * 0.5; break; }
    case 'fly': yo = Math.sin(t * 2 + a.ph) * 14; break;
    case 'flutter': yo = Math.sin(t * 5 + a.ph) * 10 - 40; xo = Math.sin(t * 1.7 + a.ph) * 20; break;
    case 'swim': yo = Math.sin(t * 2 + a.ph) * 3 + a.size * 0.42; break;
    case 'jump':
      if (a.jt > 0) { const p = 1 - a.jt / 1.3; yo = -Math.sin(p * Math.PI) * a.size * 1.1 + a.size * 0.2; rot = (p - 0.5) * 1.2 * (a.flip ? 1 : -1); }
      else { yo = a.size * 0.75; vis = 0.25; }
      break;
    case 'peek': vis = clamp(a.show * 3, 0, 1); yo = (1 - vis) * a.size * 0.8; break;
  }
  if (a.react > 0) yo -= Math.sin(a.react * Math.PI) * 26;
  return [xo, yo, vis, rot];
}
function drawCover(c, a, sx) {
  const s = a.size;
  switch (a.def.cover) {
    case 'bush':
      c.fillStyle = '#3f8a3a'; circ(c, sx - s * .28, a.y - s * .22, s * .3); c.fill(); circ(c, sx + s * .28, a.y - s * .22, s * .3); c.fill();
      c.fillStyle = '#4f9a45'; circ(c, sx, a.y - s * .36, s * .36); c.fill();
      break;
    case 'rock':
      c.fillStyle = '#8a8a90'; c.beginPath(); c.moveTo(sx - s * .55, a.y); c.quadraticCurveTo(sx - s * .4, a.y - s * .6, sx, a.y - s * .6); c.quadraticCurveTo(sx + s * .5, a.y - s * .55, sx + s * .55, a.y); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; ell(c, sx - s * .15, a.y - s * .45, s * .15, s * .06); c.fill();
      break;
    case 'hole':
      c.fillStyle = '#5a3a22'; ell(c, sx, a.y - 4, s * .5, s * .16); c.fill();
      c.fillStyle = '#2a1a10'; ell(c, sx, a.y - 4, s * .36, s * .1); c.fill();
      break;
    case 'ripple': case 'eyes':
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5;
      const rp = (G.time * 0.8 + a.ph) % 1;
      ell(c, sx, a.y + s * .15, s * (.3 + rp * .3), s * (.06 + rp * .05)); c.stroke();
      if (a.def.cover === 'eyes' && a.show <= 0) {
        c.fillStyle = '#3f6a2a'; ell(c, sx - 8, a.y + s * .1, 7, 5); c.fill(); ell(c, sx + 8, a.y + s * .1, 7, 5); c.fill();
        c.fillStyle = '#ffe680'; circ(c, sx - 8, a.y + s * .08, 2.5); c.fill(); circ(c, sx + 8, a.y + s * .08, 2.5); c.fill();
      }
      break;
  }
}
function drawAnimal(c, a, sx) {
  const [xo, yo, vis, rot] = animalPose(a);
  const isPeek = a.type === 'peek';
  const coverFront = isPeek && a.def.cover !== 'hole' && a.def.cover !== 'ripple' && a.def.cover !== 'eyes';
  if (isPeek && !coverFront) drawCover(c, a, sx);
  if (a.water && a.type !== 'fly') {
    // vannring rundt dyret
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
    ell(c, sx + xo, a.y + a.size * 0.05, a.size * 0.45, a.size * 0.08); c.stroke();
  }
  if (vis > 0.02) {
    let flip = a.flip;
    if (a.type === 'walk') flip = a.dir > 0;
    if (a.type === 'fly' || a.type === 'flutter') flip = a.vx > 0;
    c.save();
    if (a.water && a.type !== 'fly' && a.type !== 'flutter') {
      // bare det som er over vannet vises
      c.beginPath(); c.rect(sx - a.size * 1.5, -2000, a.size * 3, 2000 + a.y + a.size * 0.05); c.clip();
    } else if (isPeek) {
      c.beginPath(); c.rect(sx - a.size * 1.5, -2000, a.size * 3, 2000 + a.y + 2); c.clip();
    }
    c.globalAlpha = a.type === 'jump' && a.jt <= 0 ? 0.0 : 1;
    let sz = a.size;
    if (a.type === 'fly' || a.type === 'flutter') sz *= 1 + Math.sin(G.time * 14 + a.ph) * 0.05;
    if (a.label > 0 && a.label > 2.3) sz *= 1 + (a.label - 2.3) * 0.6;
    if (c.globalAlpha > 0) drawCreature(c, a, sx + xo, a.y + yo, sz, flip, rot);
    c.restore();
  }
  if (a.type === 'jump' && a.jt <= 0) {
    // en liten sprut viser hvor den er
    c.fillStyle = 'rgba(255,255,255,.75)';
    const p = (G.time * 1.3 + a.ph) % 1;
    if (a.id === 'hval' && p < 0.5) { for (let i = -1; i <= 1; i++) { circ(c, sx + i * 8 * p * 2, a.y - p * 50, 4); c.fill(); } }
    ell(c, sx, a.y + a.size * 0.3, a.size * 0.35, 5); c.fill();
  }
  if (coverFront) drawCover(c, a, sx);
}

// ---------- Tegning: stasjon, tunnel, bro ----------
function drawStationBack(c, st, sx) {
  const x = sx + 180, y = TRACK_Y - 8, w = 300, h = 140;
  c.fillStyle = rgb(hex(st.b.wallC)); c.fillRect(x, y - h, w, h);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y - 30, w, 30);
  c.fillStyle = '#6a3a2e';
  c.beginPath(); c.moveTo(x - 24, y - h + 4); c.lineTo(x + w / 2, y - h - 70); c.lineTo(x + w + 24, y - h + 4); c.closePath(); c.fill();
  c.fillStyle = '#fff'; circ(c, x + w / 2, y - h - 22, 20); c.fill();
  c.strokeStyle = '#333'; c.lineWidth = 3; circ(c, x + w / 2, y - h - 22, 20); c.stroke();
  c.beginPath(); c.moveTo(x + w / 2, y - h - 22); c.lineTo(x + w / 2, y - h - 36); c.moveTo(x + w / 2, y - h - 22); c.lineTo(x + w / 2 + 10, y - h - 22); c.stroke();
  for (let i = 0; i < 4; i++) {
    const wx = x + 24 + i * 70;
    c.fillStyle = i === 2 ? '#6a4a30' : '#bfe3ff';
    rr(c, wx, i === 2 ? y - 90 : y - 110, 40, i === 2 ? 90 : 56, 14); c.fill();
  }
}
function drawStationFront(c, st, sx) {
  const x0 = sx - 700, x1 = sx + 160;
  const water = fgWaterW(st.x) > 0.3;
  if (water) { c.fillStyle = '#6a5040'; for (let x = x0 + 30; x < x1; x += 110) c.fillRect(x, TRACK_Y + 40, 12, VH - TRACK_Y); }
  c.fillStyle = '#d4cdc0'; c.fillRect(x0, TRACK_Y - 22, x1 - x0, 12);
  c.fillStyle = '#a8a092'; c.fillRect(x0, TRACK_Y - 10, x1 - x0, 52);
  c.fillStyle = '#ffd23f'; c.fillRect(x0, TRACK_Y - 22, x1 - x0, 4);
  c.fillStyle = 'rgba(0,0,0,.12)'; for (let x = x0 + 60; x < x1; x += 60) c.fillRect(x, TRACK_Y - 10, 3, 52);
  // skilt med navnet
  const name = st.name;
  c.font = `900 30px ${FONT}`;
  const tw = c.measureText(name).width + 40;
  const bx = sx + 110;
  c.fillStyle = '#555'; c.fillRect(bx - tw / 2 + 14, TRACK_Y - 140, 8, 120); c.fillRect(bx + tw / 2 - 22, TRACK_Y - 140, 8, 120);
  c.fillStyle = '#1f4e9c'; rr(c, bx - tw / 2, TRACK_Y - 176, tw, 50, 10); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; rr(c, bx - tw / 2 + 4, TRACK_Y - 172, tw - 8, 42, 8); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, bx, TRACK_Y - 150);
}
function drawTunnelBack(c, t, sx0, sx1) {
  const T = G.train;
  const bi = biomeAt((t.x0 + t.x1) / 2);
  const rock = shade(mix(G.B[bi.a].midT.col, [128, 120, 112], 0.55), 0.85);
  const sn = G.B[bi.a].farT.snow;
  const L = sx0 - 520, R = sx1 + 520;
  const pts = [], caps = [];
  for (let x = L; x <= R + 1; x += 16) {
    const u = (x - L) / (R - L), wx = x - FX + T.x;
    const e = Math.pow(Math.sin(Math.PI * u), 0.7);
    const hh = e * t.h * (0.8 + 0.2 * noise(wx / 140 + t.seed)) + 70 * e * (1 - tri(wx / 300 + t.seed));
    pts.push(x, TRACK_Y + 10 - hh);
    caps.push(Math.max(0, hh - t.h * 0.78) * 0.9);
  }
  c.fillStyle = rgb(rock);
  c.beginPath(); c.moveTo(L, TRACK_Y + 10);
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineTo(R, TRACK_Y + 10); c.closePath(); c.fill();
  // skygge nederst
  c.fillStyle = 'rgba(0,0,0,.13)';
  c.beginPath(); c.moveTo(L, TRACK_Y + 10);
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], Math.max(pts[i + 1] + 50, TRACK_Y - 150));
  c.lineTo(R, TRACK_Y + 10); c.closePath(); c.fill();
  if (sn) {
    c.fillStyle = '#f6f9ff';
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    for (let i = pts.length - 2; i >= 0; i -= 2) c.lineTo(pts[i], pts[i + 1] + caps[i / 2] * (0.8 + 0.3 * Math.sin(pts[i] * 0.09)));
    c.closePath(); c.fill();
  }
  c.fillStyle = '#17151c'; c.fillRect(sx0, TRACK_Y - 190, sx1 - sx0, 200);
}
function drawTunnelFront(c, t, sx0, sx1) {
  c.fillStyle = 'rgba(10,10,20,.72)'; c.fillRect(sx0, TRACK_Y - 190, sx1 - sx0, 200);
  for (const x of [sx0, sx1]) {
    c.fillStyle = '#7d736a'; c.fillRect(x - 16, TRACK_Y - 206, 32, 214);
    c.fillStyle = '#968b80'; for (let i = 0; i < 6; i++) c.fillRect(x - 16, TRACK_Y - 200 + i * 36, 32, 4);
    c.fillStyle = '#8a8076'; rr(c, x - 24, TRACK_Y - 222, 48, 22, 6); c.fill();
  }
}
function drawPolesAndWires(c) {
  const T = G.train, sp = 380;
  const first = Math.floor((T.x - FX - 400) / sp), last = Math.ceil((T.x - FX + Ww + 400) / sp);
  const tops = [];
  for (let k = first; k <= last; k++) {
    const wx = k * sp;
    const bi = biomeAt(wx);
    const has = (G.B[bi.t > 0.5 ? bi.b : bi.a].poles) && fgWaterW(wx) < 0.05 && !inTunnel(wx) && !inTunnel(wx + 200) && !inTunnel(wx - 200);
    if (!has) { tops.push(null); continue; }
    const sx = wx - T.x + FX;
    c.fillStyle = '#6b4a2b'; c.fillRect(sx - 3, TRACK_Y - 150, 6, 150);
    c.fillRect(sx - 18, TRACK_Y - 140, 36, 4);
    tops.push(sx);
  }
  c.strokeStyle = 'rgba(40,40,40,.55)'; c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i < tops.length - 1; i++) {
    if (tops[i] == null || tops[i + 1] == null) continue;
    for (const dx of [-14, 14]) { c.moveTo(tops[i] + dx, TRACK_Y - 139); c.quadraticCurveTo((tops[i] + tops[i + 1]) / 2 + dx, TRACK_Y - 118, tops[i + 1] + dx, TRACK_Y - 139); }
  }
  c.stroke();
}
function drawFence(c) {
  const T = G.train;
  c.strokeStyle = '#f4efe6'; c.lineWidth = 3;
  c.beginPath();
  const x0 = Math.floor((T.x - FX - 100) / 40) * 40;
  for (let wx = x0; wx < T.x - FX + Ww + 100; wx += 40) {
    const bi = biomeAt(wx);
    if (!G.B[bi.t > 0.5 ? bi.b : bi.a].fence || fgWaterW(wx) > 0.05 || G.stations.some(s => wx > s.x - 760 && wx < s.x + 500)) continue;
    const sx = wx - T.x + FX;
    c.moveTo(sx, TRACK_Y - 14); c.lineTo(sx, TRACK_Y - 46);
    c.moveTo(sx - 20, TRACK_Y - 40); c.lineTo(sx + 20, TRACK_Y - 40);
    c.moveTo(sx - 20, TRACK_Y - 26); c.lineTo(sx + 20, TRACK_Y - 26);
  }
  c.stroke();
}
function drawGround(c) {
  const T = G.train, step = 10;
  const land = [], emb = [];
  let anyW = false;
  const g = c.createLinearGradient(0, 0, Ww, 0);
  let last = -999;
  for (let sx = -step; sx <= Ww + step; sx += step) {
    const wx = sx - FX + T.x;
    const ww = fgWaterW(wx);
    if (ww > 0.01) anyW = true;
    land.push(sx, 600 + smooth((ww - 0.2) / 0.6) * 220);
    emb.push(sx, TRACK_Y + 4 + smooth((ww - 0.05) / 0.35) * 160);
    if (sx - last >= 60) { g.addColorStop(clamp(sx / Ww, 0, 1), rgb(bc(biomeAt(wx), b => b.groundC))); last = sx; }
  }
  if (anyW) drawWaterBand(c, 622, 1, bi => bc(bi, b => b.waterC));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(land[0], VH + 10);
  for (let i = 0; i < land.length; i += 2) c.lineTo(land[i], land[i + 1]);
  c.lineTo(land[land.length - 2], VH + 10); c.closePath(); c.fill();
  // grusvoll under sporet
  c.fillStyle = '#9b8a74';
  c.beginPath(); c.moveTo(emb[0], emb[1]);
  for (let i = 0; i < emb.length; i += 2) c.lineTo(emb[i], emb[i + 1]);
  for (let i = emb.length - 2; i >= 0; i -= 2) c.lineTo(emb[i], emb[i + 1] + 16);
  c.closePath(); c.fill();
  // bro over vannet
  if (anyW) {
    const sp = 160;
    const first = Math.floor((T.x - FX) / sp) - 1, lastK = Math.ceil((T.x - FX + Ww) / sp) + 1;
    for (let k = first; k <= lastK; k++) {
      const wx = k * sp, ww = fgWaterW(wx);
      if (ww < 0.3) continue;
      const sx = wx - T.x + FX;
      c.fillStyle = '#8f857a'; c.fillRect(sx - 12, TRACK_Y + 10, 24, VH - TRACK_Y);
      c.fillStyle = '#a59b90'; c.fillRect(sx - 16, TRACK_Y + 10, 32, 8);
    }
    c.fillStyle = '#5a5560';
    let inB = false, bx0 = 0;
    for (let sx = -step; sx <= Ww + step; sx += step) {
      const ww = fgWaterW(sx - FX + T.x);
      if (ww > 0.05 && !inB) { inB = true; bx0 = sx; }
      if ((ww <= 0.05 || sx >= Ww) && inB) { inB = false; c.fillRect(bx0 - 10, TRACK_Y + 2, sx - bx0 + 20, 14); }
    }
    if (inB) c.fillRect(bx0 - 10, TRACK_Y + 2, Ww - bx0 + 30, 14);
  }
}
function drawTrack(c) {
  const T = G.train;
  c.fillStyle = '#6b4a30';
  const off0 = ((T.x % 34) + 34) % 34;
  for (let sx = -off0; sx < Ww + 34; sx += 34) c.fillRect(sx, TRACK_Y + 1, 20, 7);
  c.fillStyle = '#8a8a94'; c.fillRect(-10, TRACK_Y - 3, Ww + 20, 5);
  c.fillStyle = '#c8c8d0'; c.fillRect(-10, TRACK_Y - 3, Ww + 20, 1.5);
}
function drawCrossing(c, cr, sx, front) {
  if (!front) {
    c.fillStyle = '#6f6f76';
    c.beginPath(); c.moveTo(sx - 30, 548); c.lineTo(sx + 30, 548); c.lineTo(sx + 44, TRACK_Y); c.lineTo(sx - 44, TRACK_Y); c.closePath(); c.fill();
    return;
  }
  c.fillStyle = '#6f6f76';
  c.beginPath(); c.moveTo(sx - 48, TRACK_Y + 8); c.lineTo(sx + 48, TRACK_Y + 8); c.lineTo(sx + 100, VH + 10); c.lineTo(sx - 100, VH + 10); c.closePath(); c.fill();
  c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) c.fillRect(sx - 3, TRACK_Y + 20 + i * 30, 6, 16);
  // bom
  const bxp = sx + 80, by = TRACK_Y + 40;
  c.fillStyle = '#444'; c.fillRect(bxp - 5, by - 70, 10, 70);
  const blink = cr.down > 0.5 && Math.sin(G.time * 10) > 0;
  c.fillStyle = blink ? '#ff3b2f' : '#6a1a1a'; circ(c, bxp - 10, by - 60, 7); c.fill();
  c.fillStyle = !blink && cr.down > 0.5 ? '#ff3b2f' : '#6a1a1a'; circ(c, bxp + 10, by - 60, 7); c.fill();
  c.save(); c.translate(bxp, by - 40); c.rotate(-Math.PI / 2 * (1 - cr.down));
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e8322a'; c.fillRect(-160 + i * 26, -5, 26, 10); }
  c.restore();
  if (!cr.gone) {
    const t = clamp(cr.carY, 0, 1);
    drawEmoji(c, cr.car, sx + 10 - t * 40, lerp(700, 600, t), lerp(62, 38, t), false);
  }
}

// ---------- Tegning: alt sammen ----------
function render() {
  const T = G.train; if (!T) return;
  setT(ctx);
  drawSky(ctx);
  const c = octx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, off.width, off.height);
  setT(c);
  const bi = biomeAt(T.x);
  const night = bv(bi, b => b.night);

  // fjern: fjell
  drawTerrain(c, 'far', 470);
  for (const o of G.far) { const sx = o.lx - T.x * LF.far + FX; if (sx > -400 && sx < Ww + 400) drawBigMark(c, o, sx, 470); }
  drawTerrain(c, 'mid', 528);
  for (const o of G.mid) {
    const sx = o.lx - T.x * LF.mid + FX; if (sx < -400 || sx > Ww + 400) continue;
    if (o.kind === 'waterfall') {
      const lx = o.lx, wx = lx / LF.mid, b2 = biomeAt(wx);
      const h = TER[G.B[b2.a].midT.type](lx) * G.B[b2.a].midT.h;
      c.save(); c.translate(0, 0); drawBigMarkWaterfall(c, sx, 528 - h + 12, 528 + 20); c.restore();
    } else drawBigMark(c, o, sx, 528);
  }
  // fugler i lufta
  for (const a of G.animals) if (a.layer === 'sky') { const sx = animalScreen(a); if (sx > -100 && sx < Ww + 100) drawAnimal(c, a, sx); }
  // nærlaget
  drawNearGround(c);
  const nearItems = [];
  for (const o of G.near) { const sx = o.lx - T.x * LF.near + FX; if (sx > -160 && sx < Ww + 160) nearItems.push([o.y, 0, o, sx]); }
  for (const a of G.animals) if (a.layer === 'mid') { const sx = animalScreen(a); if (sx > -120 && sx < Ww + 120) nearItems.push([a.y, 1, a, sx]); }
  nearItems.sort((p, q) => p[0] - q[0]);
  for (const [, t, o, sx] of nearItems) {
    if (t === 1) { drawAnimal(c, o, sx); continue; }
    const bt = o.bt > 0 ? Math.sin(o.bt * Math.PI * 3) * o.bt * 0.25 : 0;
    if (o.kind === 'tree') drawTree(c, o.tree, sx, o.y, o.s * 0.62 * (1 + bt), G.time * 1.2 + o.ph);
    else if (o.kind === 'emoji') drawEmoji(c, o.e, sx, o.y, o.s * (1 + bt), o.flip);
    else drawMark(c, o, sx);
  }
  // bak sporet
  for (const cr of G.crossings) { const sx = cr.x - T.x + FX; if (sx > -200 && sx < Ww + 200) drawCrossing(c, cr, sx, false); }
  drawPolesAndWires(c);
  drawFence(c);
  for (const st of G.stations) { const sx = st.x - T.x + FX; if (sx > -900 && sx < Ww + 600) drawStationBack(c, st, sx); }
  for (const t of G.tunnels) { const a = t.x0 - T.x + FX, b = t.x1 - T.x + FX; if (b > -700 && a < Ww + 700) drawTunnelBack(c, t, a, b); }
  drawGround(c);
  drawTrack(c);
  // toget
  drawTrain(c, FX);
  drawSmoke(c);
  let tunnelLight = 0, frontIn = 0;
  for (const t of G.tunnels) {
    const a = t.x0 - T.x + FX, b = t.x1 - T.x + FX;
    if (b > -700 && a < Ww + 700) drawTunnelFront(c, t, a, b);
    if (T.x > t.x0 - 50 && T.x - TRAIN_LEN < t.x1) tunnelLight = 1;
    if (T.x > t.x0 - 50 && T.x < t.x1 + 30) frontIn = 1;
  }
  // foran sporet
  for (const st of G.stations) { const sx = st.x - T.x + FX; if (sx > -900 && sx < Ww + 900) drawStationFront(c, st, sx); }
  for (const p of G.pax) { const sx = p.x - T.x + FX; if (sx > -80 && sx < Ww + 80) drawPax(c, p, sx); }
  for (const cr of G.crossings) { const sx = cr.x - T.x + FX; if (sx > -200 && sx < Ww + 200) drawCrossing(c, cr, sx, true); }
  const fgItems = [];
  for (const o of G.fg) { const sx = o.lx - T.x + FX; if (sx > -60 && sx < Ww + 60) fgItems.push([o.y, 0, o, sx]); }
  for (const a of G.animals) if (a.layer === 'fg') { const sx = animalScreen(a); if (sx > -150 && sx < Ww + 150) fgItems.push([a.y, 1, a, sx]); }
  fgItems.sort((p, q) => p[0] - q[0]);
  for (const [, t, o, sx] of fgItems) {
    if (t === 1) { drawAnimal(c, o, sx); continue; }
    if (o.kind === 'tuft') {
      c.strokeStyle = rgb(shade(o.col, 0.75)); c.lineWidth = 2.5;
      c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(sx + i * 3, o.y); c.lineTo(sx + i * 5 * o.s, o.y - (12 - Math.abs(i) * 2) * o.s); } c.stroke();
    } else {
      const bt = o.bt > 0 ? Math.sin(o.bt * Math.PI * 3) * o.bt * 0.3 : 0;
      drawEmoji(c, o.e, sx, o.y, o.s * (1 + bt), o.flip);
    }
  }
  drawFx(c);
  drawWeather(c);
  // natt: mørklegg alt som er tegnet (ikke himmelen)
  if (night > 0.02) {
    c.save(); c.globalCompositeOperation = 'source-atop';
    c.fillStyle = `rgba(10,22,64,${night * 0.6})`; c.fillRect(-10, -yOff - 10, Ww + 20, VH + yOff + 20);
    c.restore();
  }
  drawTrainLights(c, FX, Math.max(night, frontIn), Math.max(night, tunnelLight) > 0.3);
  // tegn landskapet over himmelen
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(off, 0, 0);
  setT(ctx);
  drawLabels(ctx);
}
function drawBigMarkWaterfall(c, sx, yTop, yBot) {
  yTop += 20;
  const h = yBot - yTop;
  if (h < 20) return;
  c.fillStyle = 'rgba(235,245,255,.75)';
  c.beginPath(); c.moveTo(sx - 4, yTop); c.lineTo(sx + 4, yTop); c.lineTo(sx + 12, yBot); c.lineTo(sx - 12, yBot); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 6; i++) { const k = ((G.time * 60 + i * h / 6) % h) / h; c.fillRect(sx - 3 - k * 7, yTop + k * h, 6 + k * 14, 5); }
  c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, sx, yBot - 4, 20, 6); c.fill();
}
function drawPax(c, p, sx) {
  let yo = 0, sz = 46;
  if (p.mode === 'wait') yo = -Math.max(0, Math.sin(G.time * 2 + p.t) - 0.7) * 20;
  if (p.mode === 'wave') yo = -Math.abs(Math.sin(G.time * 8 + p.t)) * 16;
  if (p.mode === 'walk' || p.mode === 'walkoff') yo = -Math.abs(Math.sin(G.time * 10 + p.t)) * 6;
  if (p.mode === 'hop') { sz = lerp(46, 30, p.k); }
  if (p.mode === 'hopdown') { sz = lerp(30, 46, p.k); }
  c.save(); c.globalAlpha = p.alpha;
  drawEmoji(c, p.e, sx, p.y + yo, sz, p.mode === 'walkoff');
  if (p.mode === 'wave') drawEmoji(c, '👋', sx + 22, p.y + yo - 26, 22, false);
  c.restore();
}
function drawSmoke(c) {
  const T = G.train;
  for (const p of G.smoke) {
    const sx = p.x - T.x + FX;
    c.fillStyle = `rgba(245,245,250,${p.a * (1 - p.age / p.life)})`;
    circ(c, sx, p.y, p.r); c.fill();
  }
}
function drawFx(c) {
  const T = G.train;
  for (const p of G.fx) {
    const sx = p.lx - T.x * p.f + FX;
    c.save(); c.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    if (p.e) drawEmoji(c, p.e, sx, p.y, p.s, false);
    else { c.fillStyle = p.col; circ(c, sx, p.y, p.s); c.fill(); }
    c.restore();
  }
}
function drawWeather(c) {
  const T = G.train, bi = biomeAt(T.x);
  const snow = bv(bi, b => b.snow), rain = rainAt(T.x);
  if (snow > 0.02) {
    c.fillStyle = `rgba(255,255,255,${0.85 * snow})`;
    for (let i = 0; i < 110; i++) {
      const sp = 30 + hash(i) * 40;
      const x = ((hash(i * 1.3) * (Ww + 100) - T.x * (0.3 + hash(i) * 0.5) * 0.4 + Math.sin(G.time + i) * 20) % (Ww + 100) + Ww + 100) % (Ww + 100) - 50;
      const y = ((hash(i * 2.7) * (VH + yOff) + G.time * sp) % (VH + yOff + 20)) - yOff - 10;
      circ(c, x, y, 2 + hash(i * 5.1) * 3); c.fill();
    }
  }
  if (rain > 0.02) {
    c.strokeStyle = `rgba(200,220,255,${0.6 * rain})`; c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 140; i++) {
      const x = ((hash(i * 1.7) * (Ww + 100) - T.x * 0.6 - G.time * 60) % (Ww + 100) + Ww + 100) % (Ww + 100) - 50;
      const y = ((hash(i * 3.1) * (VH + yOff) + G.time * 700) % (VH + yOff + 40)) - yOff - 20;
      c.moveTo(x, y); c.lineTo(x - 5, y + 18);
    }
    c.stroke();
  }
}
function drawLabels(c) {
  const T = G.train;
  for (const a of G.animals) {
    if (a.label <= 0) continue;
    const sx = animalScreen(a);
    if (sx < -100 || sx > Ww + 100) continue;
    const [, yo] = animalPose(a);
    const alpha = clamp(a.label * 2, 0, 1);
    const y = a.y + yo - a.size - 18;
    c.save(); c.globalAlpha = alpha;
    c.font = `900 ${a.layer === 'fg' ? 28 : 24}px ${FONT}`;
    const w = c.measureText(a.name).width + 28;
    c.fillStyle = 'rgba(255,255,255,.96)'; rr(c, sx - w / 2, y - 22, w, 40, 18); c.fill();
    c.beginPath(); c.moveTo(sx - 8, y + 17); c.lineTo(sx + 8, y + 17); c.lineTo(sx, y + 27); c.closePath(); c.fill();
    c.fillStyle = '#23304a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a.name, sx, y);
    c.restore();
  }
}

// ---------- Oppdatering ----------
function update(dt) {
  G.time += dt;
  const T = G.train;
  // fart
  let target = SPEEDS[T.lever];
  if (G.stop) target = 0;
  let brakeA = 0, assist = false;
  const st = G.stations[G.nextSt];
  if (st && !G.demo) {
    const d = st.x - T.x;
    if (!st.announced && d < 3400 && d > 0) {
      st.announced = true;
      toast((st.final ? 'Endestasjon: ' : 'Neste stasjon: ') + st.name + ' 🛑', 4);
      Speech.say((st.final ? 'Endestasjon, ' : 'Neste stasjon, ') + st.name);
      if (!st.final) setPulse('stop', true);
    }
    if (st.final && d < 2600) { if (T.lever !== 'stop') setLever('stop', true); }
    // Stopp-hjelp: toget stopper av seg selv akkurat ved perrongen
    if (T.lever === 'stop' && d > -200 && d < 2600 && !st.visited) {
      const need = d > 8 ? T.v * T.v / (2 * d) : 999;
      if (need >= 110) brakeA = Math.min(need, 900);
      else if (d > 30) { target = Math.max(T.v, 70); assist = true; }
      else brakeA = 900;
    }
    if (d < -240 && !st.visited) {
      st.passed = true; G.nextSt++; setPulse('stop', false); updateMap();
      for (const p of G.pax) if (p.st === st && p.mode === 'wait') p.mode = 'wave';
      toast('Vi kjørte forbi ' + st.name + ' 👋', 2.5);
    }
  }
  if (brakeA) T.v = Math.max(0, T.v - brakeA * dt);
  else if (T.v < target) T.v = Math.min(target, T.v + 70 * dt);
  else T.v = Math.max(target, T.v - 150 * dt);
  if (T.v < 3 && !assist && (target === 0 || brakeA)) T.v = 0;
  const dx = T.v * dt;
  T.x += dx;
  T.wheel += dx / 23;
  if (G.demo && T.x > G.total - 3000) T.x = 2600;
  if (!G.demo && T.x > G.total - 200) { T.x = G.total - 200; T.v = 0; }
  if (st && !G.demo && !G.stop && T.v === 0 && !st.visited && Math.abs(st.x - T.x) < 260) arrive(st);

  // lyd fra toget
  if (!G.demo) {
    T.clackD += dx; T.chuffD += dx;
    if (T.clackD > 230) { T.clackD = 0; Snd.clack(); }
    if (T.kind === 'steam') { if (T.chuffD > 52) { T.chuffD = 0; T.chuffN++; Snd.chuff(T.chuffN % 4 === 0); } }
    else Snd.setHum(T.v);
  } else Snd.setHum(0);

  // røyk
  if (T.kind === 'steam') {
    T.smokeT -= dt;
    if (T.smokeT <= 0) {
      T.smokeT = T.v > 20 ? clamp(30 / T.v, 0.07, 0.3) : 0.45;
      G.smoke.push({ x: T.x - 48, y: TRACK_Y - 168, r: 10 + Math.random() * 6, vy: -40 - Math.random() * 30, vx: -10 + Math.random() * 20, age: 0, life: 2.2 + Math.random(), a: 0.85 });
    }
  }
  for (const p of G.smoke) { p.age += dt; p.y += p.vy * dt; p.x += p.vx * dt; p.r += 14 * dt; p.vy *= 0.99; }
  G.smoke = G.smoke.filter(p => p.age < p.life);

  // nytt landskap?
  const bi = clamp(Math.floor(T.x / LEN), 0, G.B.length - 1);
  if (bi !== G.curBiome) {
    G.curBiome = bi;
    if (!G.demo) {
      const b = G.B[bi];
      updatePlace();
      if (bi > 0) { banner(b.icon + ' ' + b.welcome); Speech.say(b.welcome); }
    }
  }

  // dyrene
  for (const a of G.animals) {
    const sx = animalScreen(a);
    if (sx < -1500 || sx > Ww + 1500) continue;
    if (a.react > 0) a.react = Math.max(0, a.react - dt * 2);
    if (a.label > 0) a.label -= dt;
    switch (a.type) {
      case 'walk':
        a.lx += a.dir * a.spd * dt * (a.f < 1 ? 0.6 : 1);
        if (Math.abs(a.lx - a.home) > 120) { a.dir = Math.sign(a.home - a.lx); }
        break;
      case 'hop': a.hopT += dt; break;
      case 'fly': case 'flutter': a.lx += a.vx * dt; if (Math.abs(a.lx - a.home) > 500) a.vx = -a.vx; break;
      case 'jump':
        if (a.jt > 0) a.jt -= dt;
        else { a.next -= dt; if (a.next <= 0) { a.jt = 1.3; a.next = 3 + Math.random() * 5; } }
        break;
      case 'peek':
        if (a.show > 0) a.show -= dt * 0.25;
        else { a.next -= dt; if (a.next <= 0) { a.next = 6 + Math.random() * 8; if (Math.random() < 0.35) a.show = 1.2; } }
        break;
    }
  }
  // bomvei
  for (const cr of G.crossings) {
    const near = T.x > cr.x - 1500 && T.x - TRAIN_LEN < cr.x + 60;
    const prev = cr.down;
    cr.down = clamp(cr.down + (near ? dt * 1.5 : -dt * 1.2), 0, 1);
    if (near && prev < 1 && Math.abs(cr.x - T.x + FX - Ww / 2) < Ww && Math.floor(G.time * 4) !== Math.floor((G.time - dt) * 4)) Snd.ding();
    if (!near && cr.down === 0 && T.x - TRAIN_LEN > cr.x && !cr.gone) { cr.carY += dt * 0.7; if (cr.carY > 1) cr.gone = true; }
  }
  // passasjerer
  updatePax(dt);
  if (G.stop) runStop(dt);
  // effekter
  for (const p of G.fx) { p.age += dt; p.y += (p.vy || 0) * dt; p.lx += (p.vx || 0) * dt; }
  G.fx = G.fx.filter(p => p.age < p.life);
  for (const o of G.near) if (o.bt > 0) o.bt = Math.max(0, o.bt - dt * 1.5);
  for (const o of G.fg) if (o.bt > 0) o.bt = Math.max(0, o.bt - dt * 1.5);
  for (const o of G.near) if (o.kind === 'boat') o.lx += o.vx * dt;
  for (let s = 0; s < SEATS; s++) if (T.seatT[s] > 0) T.seatT[s] = Math.max(0, T.seatT[s] - dt * 3);

  // hint om å kjøre videre
  if (!G.demo && !G.stop && T.v === 0 && T.lever === 'stop' && G.state === 'play') {
    G.hintT += dt;
    if (G.hintT > 4 && G.nextSt < G.stations.length) { setPulse('go', true); }
  } else { G.hintT = 0; }
  if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) showEnd(); }
  if (!G.demo) updateMapTrain();
}

function arrive(st) {
  st.visited = true;
  G.stats.stops++;
  setPulse('stop', false);
  Snd.bell();
  toast((st.final ? '🎉 Endestasjon ' : '🚉 ') + st.name, 3);
  const T = G.train;
  const seq = [];
  const leaving = [];
  for (let s = 0; s < SEATS; s++) {
    if (!T.seats[s]) continue;
    if (st.final || (!st.first && Math.random() < 0.45)) leaving.push(s);
  }
  // det må være plass til de som venter
  const waiting = G.pax.filter(p => p.st === st && p.mode === 'wait');
  let free = T.seats.filter(x => !x).length + leaving.length;
  for (let s = 0; s < SEATS && free < waiting.length; s++) if (T.seats[s] && !leaving.includes(s)) { leaving.push(s); free++; }
  seq.push({ d: 0.8 });
  for (const s of leaving) seq.push({ d: 0.45, fn: () => leaveSeat(s) });
  if (leaving.length) seq.push({ d: 0.8 });
  for (const p of waiting) seq.push({ d: 0.5, fn: () => boardPax(p) });
  seq.push({ wait: () => !G.pax.some(p => p.mode === 'walk' || p.mode === 'hop') });
  seq.push({ d: 0.4, fn: () => departReady(st) });
  G.stop = { seq, i: 0, t: 0, st };
  updateMap();
}
function runStop(dt) {
  const S = G.stop;
  S.t += dt;
  while (S && S.i < S.seq.length) {
    const step = S.seq[S.i];
    if (step.wait) { if (!step.wait()) return; S.i++; S.t = 0; continue; }
    if (S.t < step.d) return;
    S.t -= step.d; S.i++;
    if (step.fn) step.fn();
    if (!G.stop) return;
  }
}
function leaveSeat(s) {
  const T = G.train, e = T.seats[s];
  if (!e) return;
  T.seats[s] = null;
  const [wx, wy] = windowPos(T, s);
  G.pax.push({ e, x: wx, y: wy + 30, fx: wx, fy: wy + 30, tx: wx + 20, ty: PLAT_Y, mode: 'hopdown', k: 0, t: Math.random() * 5, alpha: 1 });
  Snd.pop();
}
function boardPax(p) {
  const T = G.train;
  let best = -1, bd = 1e9;
  for (let s = 0; s < SEATS; s++) {
    if (T.seats[s] || G.pax.some(q => q.seat === s && (q.mode === 'walk' || q.mode === 'hop'))) continue;
    const d = Math.abs(windowPos(T, s)[0] - p.x);
    if (d < bd) { bd = d; best = s; }
  }
  if (best < 0) { p.mode = 'wave'; return; }
  p.seat = best; p.mode = 'walk'; p.tx = windowPos(T, best)[0];
}
function departReady(st) {
  G.stop = null;
  if (st.final) {
    Snd.chime(true);
    for (let i = 0; i < 40; i++) G.fx.push({ lx: G.train.x - 300 + Math.random() * 900, f: 1, y: 300 + Math.random() * 200, vy: -60 - Math.random() * 80, vx: (Math.random() - .5) * 60, s: 22, e: pick(Math.random, ['🎉', '⭐', '🎊', '✨']), age: 0, life: 2.5 });
    G.endT = 2.8;
    return;
  }
  G.nextSt++;
  Snd.whistle();
  Speech.say('Alle om bord!');
  toast('Alle om bord! 🎫', 2.5);
  updateMap();
  if (G.train.lever === 'stop') setPulse('go', true);
}
function updatePax(dt) {
  const T = G.train;
  for (const p of G.pax) {
    switch (p.mode) {
      case 'walk': {
        const d = p.tx - p.x;
        if (Math.abs(d) < 4) { p.mode = 'hop'; p.k = 0; p.fx = p.x; p.fy = p.y; break; }
        p.x += Math.sign(d) * Math.min(Math.abs(d), 170 * dt);
        break;
      }
      case 'hop': {
        p.k = Math.min(1, p.k + dt * 2);
        const [wx, wy] = windowPos(T, p.seat);
        p.x = lerp(p.fx, wx, p.k); p.y = lerp(p.fy, wy + 22, p.k) - Math.sin(p.k * Math.PI) * 60;
        if (p.k >= 1) { T.seats[p.seat] = p.e; T.seatT[p.seat] = 1; p.mode = 'gone'; G.stats.pax++; Snd.pop(); }
        break;
      }
      case 'hopdown': {
        p.k = Math.min(1, p.k + dt * 2);
        p.x = lerp(p.fx, p.tx, p.k); p.y = lerp(p.fy, p.ty, p.k) - Math.sin(p.k * Math.PI) * 50;
        if (p.k >= 1) { p.mode = 'walkoff'; p.k = 0; }
        break;
      }
      case 'walkoff':
        p.x += 110 * dt; p.k += dt;
        if (p.k > 2) p.alpha = Math.max(0, 1 - (p.k - 2));
        if (p.alpha <= 0) p.mode = 'gone';
        break;
    }
  }
  if (G.pax.length > 40) G.pax = G.pax.filter(p => p.mode !== 'gone');
}

// ---------- Handlinger ----------
function horn() {
  if (G.state !== 'play') return;
  Snd.init();
  Snd.horn(G.train.kind);
  const hb = document.getElementById('hornBtn');
  hb.classList.add('on'); setTimeout(() => hb.classList.remove('on'), 300);
  for (const a of G.animals) {
    const sx = animalScreen(a);
    if (sx < -100 || sx > Ww + 100) continue;
    a.react = 1;
    if (a.type === 'peek') a.show = 1.6;
    if (a.type === 'jump' && a.jt <= 0) { a.jt = 1.3; a.next = 3 + Math.random() * 4; }
    if (a.type === 'fly') a.vx *= 1.5;
  }
  for (const p of G.pax) if (p.mode === 'wait' || p.mode === 'wave') p.t += 1;
  for (let i = 0; i < 3; i++) G.fx.push({ lx: G.train.x + 10, f: 1, y: TRACK_Y - 150, vy: -50, vx: 40 + i * 30, s: 26, e: '🎵', age: i * -0.15, life: 1.4 });
}
function spot(a) {
  a.react = 1; a.label = 2.6;
  if (a.type === 'peek' && a.show < 1) a.show = 1.4;
  if (a.type === 'jump' && a.jt <= 0) a.jt = 1.3;
  const first = !album[a.id];
  const newTrip = !G.trip.has(a.id);
  G.trip.add(a.id);
  album[a.id] = (album[a.id] || 0) + 1;
  store.set('album', album);
  if (first) G.newSeen.add(a.id);
  Snd.chime(first || newTrip);
  Speech.say(a.name);
  const n = first ? 8 : 4;
  for (let i = 0; i < n; i++) G.fx.push({ lx: a.lx, f: a.f, y: a.y - a.size * 0.6, vx: (Math.random() - .5) * 120, vy: -40 - Math.random() * 80, s: 18, e: first ? '⭐' : '✨', age: 0, life: 1.1 });
  if (first) toast(`⭐ Ny i albumet: ${iconHTML(a.id)} ${a.name}!`, 2.6);
  updateLook(a.id);
}
function tapAt(px, py) {
  // px, py i css-piksler
  if (G.state !== 'play') return false;
  const sx = px / scale, sy = py / scale - yOff;
  let best = null, bd = 1e9;
  for (const a of G.animals) {
    const x = animalScreen(a);
    if (x < -100 || x > Ww + 100) continue;
    const [xo, yo, vis] = animalPose(a);
    const cx = x + xo, cy = a.y + (a.type === 'peek' && vis < 0.5 ? -a.size * 0.25 : yo - a.size * 0.45);
    const r = a.size * 0.6 + 26;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < r && d / r < bd) { bd = d / r; best = a; }
  }
  if (best) { spot(best); return true; }
  // toget tuter når man trykker på det
  if (sx > FX - TRAIN_LEN && sx < FX + 10 && sy > TRACK_Y - 180 && sy < TRACK_Y + 10) { horn(); return true; }
  // trær og ting hopper
  for (const list of [G.fg, G.near]) {
    const f = list === G.fg ? 1 : LF.near;
    for (const o of list) {
      if (o.kind === 'tuft') continue;
      const x = o.lx - G.train.x * f + FX;
      if (Math.abs(x - sx) < 40 && sy < o.y + 10 && sy > o.y - (o.kind === 'tree' ? 90 : 60)) { o.bt = 1; Snd.boing(); return true; }
    }
  }
  return false;
}

// ---------- HUD ----------
const $ = id => document.getElementById(id);
let toastTimer = 0;
function toast(text, sec) {
  const t = $('toast');
  t.innerHTML = text; t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), (sec || 2.5) * 1000);
}
function banner(html) {
  const b = $('banner');
  b.innerHTML = html; b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hidden'), 3300);
}
function setLever(sp, silent) {
  const T = G.train; if (!T) return;
  const st = G.stations[G.nextSt];
  if (!silent && st && st.final && st.x - T.x < 2600 && sp !== 'stop') return;
  T.lever = sp;
  for (const b of document.querySelectorAll('#lever button')) b.classList.toggle('on', b.dataset.sp === sp);
  if (sp !== 'stop') setPulse('go', false);
  if (sp === 'stop') setPulse('stop', false);
}
function setPulse(which, on) {
  if (which === 'stop') document.querySelector('#lever [data-sp="stop"]').classList.toggle('pulse', on);
  else for (const s of ['slow', 'fast']) document.querySelector(`#lever [data-sp="${s}"]`).classList.toggle('pulse', on);
}
function updatePlace() {
  const b = G.B[G.curBiome];
  $('placeIcon').textContent = b.icon; $('placeName').textContent = b.area;
  const list = $('lookList'); list.innerHTML = '';
  const seen = new Set();
  for (const id of b.animals) {
    if (seen.has(id)) continue; seen.add(id);
    const s = document.createElement('span');
    s.className = 'look' + (G.trip.has(id) ? ' seen' : '');
    s.dataset.id = id; s.innerHTML = iconHTML(id);
    list.appendChild(s);
  }
}
function updateLook(id) {
  const el = document.querySelector(`#lookList .look[data-id="${id}"]`);
  if (!el) return;
  el.classList.add('seen', 'pop');
  setTimeout(() => el.classList.remove('pop'), 350);
}
function buildMap() {
  const m = $('map');
  m.querySelectorAll('.map-dot').forEach(d => d.remove());
  G.stations.forEach((st, i) => {
    const d = document.createElement('div');
    d.className = 'map-dot'; d.style.left = (st.x / G.total * 100) + '%';
    d.textContent = st.b.icon; d.id = 'dot' + i;
    m.insertBefore(d, $('mapTrain'));
  });
  updateMap();
}
function updateMap() {
  G.stations.forEach((st, i) => {
    const d = $('dot' + i); if (!d) return;
    d.classList.toggle('done', st.visited); d.classList.toggle('missed', st.passed);
  });
}
function updateMapTrain() {
  const p = clamp(G.train.x / G.total, 0, 1) * 100;
  $('mapTrain').style.left = p + '%';
  $('mapFill').style.width = p + '%';
}

// ---------- Skjermbilder ----------
function show(id) {
  for (const o of ['menu', 'pause', 'end', 'album']) $(o).classList.toggle('hidden', o !== id);
  $('hud').classList.toggle('hidden', !(id === null || id === 'pause'));
}
function buildMenu() {
  const js = $('journeys'); js.innerHTML = '';
  JOURNEYS.forEach((J, i) => {
    const ids = new Set(); J.biomes.forEach(b => BIOMES[b].animals.forEach(a => ids.add(a)));
    const seen = [...ids].filter(a => album[a]).length;
    const b = document.createElement('button');
    b.className = 'journey';
    b.innerHTML = `<div class="strip">${J.strip}</div><b>${J.name}</b><span>${J.text}</span><span class="seen-count">👀 ${seen} av ${ids.size} dyr</span><span class="go">Kjør! ▶</span>`;
    b.onclick = () => startJourney(i);
    js.appendChild(b);
  });
  const dr = $('drivers'); dr.innerHTML = '';
  for (const d of DRIVERS) {
    const b = document.createElement('button'); b.className = 'chip' + (settings.driver === d ? ' on' : ''); b.textContent = d;
    b.onclick = () => { settings.driver = d; store.set('settings', settings); if (G.train) G.train.driver = d; buildMenu(); Snd.init(); Snd.pop(); };
    dr.appendChild(b);
  }
  const tr = $('trains'); tr.innerHTML = '';
  for (const t of TRAINS) {
    const b = document.createElement('button'); b.className = 'chip wide' + (settings.train === t.id ? ' on' : '');
    b.innerHTML = `<span>${t.icon}</span>${t.name}`;
    b.onclick = () => { settings.train = t.id; store.set('settings', settings); if (G.train) G.train.kind = t.id; buildMenu(); Snd.init(); Snd.pop(); };
    tr.appendChild(b);
  }
  const all = Object.keys(ANIMALS).filter(id => JOURNEYS.some(J => J.biomes.some(b => BIOMES[b].animals.includes(id))));
  $('albumCount').textContent = `(${all.filter(a => album[a]).length}/${all.length})`;
}
function buildAlbum() {
  const body = $('albumBody'); body.innerHTML = '';
  let tot = 0, seenTot = 0;
  const done = new Set();
  for (const J of JOURNEYS) {
    const grp = document.createElement('div'); grp.className = 'album-group';
    grp.innerHTML = `<h3>${J.name}</h3>`;
    const grid = document.createElement('div'); grid.className = 'album-grid';
    for (const bid of J.biomes) for (const id of BIOMES[bid].animals) {
      if (done.has(id)) continue; done.add(id);
      const a = ANIMALS[id], seen = !!album[id];
      tot++; if (seen) seenTot++;
      const cell = document.createElement('div');
      cell.className = 'album-cell' + (seen ? '' : ' unseen');
      cell.innerHTML = `<span class="e">${iconHTML(id)}</span><span class="n">${seen ? a.name : '???'}</span>`;
      cell.onclick = () => {
        Snd.init();
        if (seen) { Speech.say(a.name); Snd.chime(false); } else Snd.boing();
        cell.classList.add('bounce'); setTimeout(() => cell.classList.remove('bounce'), 250);
      };
      grid.appendChild(cell);
    }
    grp.appendChild(grid); body.appendChild(grp);
  }
  $('albumTotal').textContent = `${seenTot} av ${tot}`;
}
let albumBack = 'menu';
function openAlbum(from) { albumBack = from; buildAlbum(); show('album'); }

function startJourney(i) {
  Snd.init();
  build(i, false);
  G.state = 'play';
  show(null);
  setLever('stop', true);
  setPulse('go', false);
  G.curBiome = -1;
  update(0);
  buildMap();
  updatePlace();
  banner(`🚂 ${JOURNEYS[i].name}<small>Første stasjon: ${G.stations[0].name}</small>`);
  if (!G.stop) arrive(G.stations[0]);
  Speech.say('Alle om bord! ' + JOURNEYS[i].go + '.');
}
function showEnd() {
  G.state = 'end';
  const J = G.J;
  const ids = new Set(); J.biomes.forEach(b => BIOMES[b].animals.forEach(a => ids.add(a)));
  $('endTitle').textContent = `Du kjørte hele veien: ${J.name}!`;
  $('endStats').innerHTML =
    `<div class="stat"><b>${G.trip.size} / ${ids.size}</b>👀 dyr</div>` +
    `<div class="stat"><b>${G.stats.pax}</b>🧳 passasjerer</div>` +
    `<div class="stat"><b>${G.stats.stops} / ${G.stations.length}</b>🚉 stasjoner</div>`;
  const ea = $('endAnimals'); ea.innerHTML = '';
  for (const id of ids) {
    if (!G.trip.has(id)) continue;
    const s = document.createElement('span'); s.innerHTML = iconHTML(id);
    if (G.newSeen.has(id)) s.className = 'new';
    ea.appendChild(s);
  }
  if (!G.trip.size) ea.textContent = '🙈';
  show('end');
  Speech.say('Endestasjon! Du så ' + G.trip.size + ' dyr.');
}
function toMenu() {
  Speech.stop();
  G.state = 'menu';
  build(Math.floor(Math.random() * JOURNEYS.length), true);
  buildMenu();
  show('menu');
}

// ---------- Inndata ----------
canvas.addEventListener('pointerdown', e => {
  Snd.init();
  tapAt(e.clientX, e.clientY);
});
$('hornBtn').addEventListener('pointerdown', e => { e.preventDefault(); horn(); });
for (const b of document.querySelectorAll('#lever button')) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); setLever(b.dataset.sp); Snd.ding(); });
}
$('pauseBtn').onclick = () => { if (G.state === 'play') { G.state = 'pause'; show('pause'); Speech.stop(); } };
$('resumeBtn').onclick = () => { G.state = 'play'; show(null); };
$('quitBtn').onclick = toMenu;
$('againBtn').onclick = toMenu;
$('albumBtn').onclick = () => { Snd.init(); openAlbum('menu'); };
$('endAlbumBtn').onclick = () => openAlbum('end');
$('albumClose').onclick = () => { show(albumBack); if (albumBack === 'menu') buildMenu(); };
function syncSoundBtn() { $('soundBtn').textContent = Snd.on ? '🔊' : '🔇'; }
$('soundBtn').onclick = () => { Snd.init(); Snd.setOn(!Snd.on); syncSoundBtn(); };
syncSoundBtn();
window.addEventListener('keydown', e => {
  if (G.state !== 'play') return;
  if (e.code === 'Space') { e.preventDefault(); horn(); }
  if (e.code === 'ArrowUp' || e.code === 'ArrowRight') setLever(G.train.lever === 'stop' ? 'slow' : 'fast');
  if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') setLever(G.train.lever === 'fast' ? 'slow' : 'stop');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play') { G.state = 'pause'; show('pause'); Speech.stop(); }
  if (Snd.ctx) { if (document.hidden) Snd.ctx.suspend(); else Snd.ctx.resume(); }
});

// ---------- Hovedløkke ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'play' || G.state === 'menu' || G.state === 'end') update(dt);
  render();
  requestAnimationFrame(frame);
}
toMenu();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// For testing og ikon-tegning
window.TG = {
  G, ANIMALS, BIOMES, JOURNEYS, Speech, Clips, voiceKey, drawVec, iconHTML, startJourney, setLever, horn, tapAt, spot, render, update,
  step(sec) { const n = Math.ceil(sec * 30); for (let i = 0; i < n; i++) update(1 / 30); render(); },
  screenOf(a) { return [animalScreen(a) * scale, (a.y + yOff) * scale]; },
  drawTrainIcon(c, kind, driver, x, y, s) {
    const saved = G.train, savedT = setT;
    G.train = { x: 0, v: 0, wheel: 0, kind, driver, seats: [], seatT: [] };
    c.save(); c.translate(x, y); c.scale(s, s); c.translate(0, -TRACK_Y);
    const oldPXS = PXS; PXS = s * 1;
    drawTrain(c, 0);
    PXS = oldPXS;
    c.restore();
    G.train = saved;
  }
};
})();
