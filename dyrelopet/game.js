'use strict';
/* Dyreløpet – et offline løpespill for barn.
 * Ingen eksterne filer: all grafikk tegnes med kode, all lyd lages med Web Audio. */
(function () {

// ---------- Hjelpere ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = t => t * t * (3 - 2 * t);
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function fmtSec(t) { return t.toFixed(1).replace('.', ',') + ' s'; }
function fmtTotal(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1).replace('.', ',');
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('dyrelop_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('dyrelop_' + k, JSON.stringify(v)); } catch (e) { /* privat modus */ } }
};

// ---------- Verdener ----------
const THEMES = {
  savanne: { sky: ['#FFC37A', '#FFF1D2'], sun: '#FFF4B0', far: '#E9B27C', mid: '#D6A45E', top: '#B9B84A', dirt: '#C98F45', dirt2: '#B07A36', tree: 'acacia', deco: 'grass', dust: '#E6C38A' },
  eng:     { sky: ['#6EC3F2', '#DDF3FF'], sun: '#FFF7B0', far: '#9FD0B0', mid: '#77BE66', top: '#5BC14A', dirt: '#93613A', dirt2: '#7D502E', tree: 'round', deco: 'flower', dust: '#C9B48A' },
  skog:    { sky: ['#86C9CF', '#E8F6EA'], sun: '#FFF7C8', far: '#6F9F7E', mid: '#3E7B4C', top: '#4C9C3A', dirt: '#6E4527', dirt2: '#5A381F', tree: 'pine', deco: 'mushroom', dust: '#A88B62' },
  sno:     { sky: ['#93B9EC', '#F0F7FF'], sun: '#FFFFFF', far: '#C4D6EE', mid: '#E2ECF8', top: '#FFFFFF', dirt: '#CFE0F3', dirt2: '#B6CDEA', tree: 'snowpine', deco: 'snow', dust: '#FFFFFF' },
  jungel:  { sky: ['#7CC6A4', '#E4F7DC'], sun: '#FFF7C0', far: '#4F9A6C', mid: '#2F7B46', top: '#3EA34B', dirt: '#6B4A2B', dirt2: '#573B21', tree: 'palm', deco: 'fern', dust: '#A8946A' },
  kveld:   { sky: ['#F4846A', '#FFD9A8'], sun: '#FFE29A', far: '#B9687E', mid: '#C98957', top: '#B3A443', dirt: '#B9783E', dirt2: '#9E6533', tree: 'acacia', deco: 'grass', dust: '#E3B585' },
  natt:    { sky: ['#1C2454', '#4D4F8E'], sun: '#FFF3C4', far: '#2F3762', mid: '#24404A', top: '#3F8A5C', dirt: '#3E312B', dirt2: '#302520', tree: 'nightacacia', deco: 'firefly', dust: '#6E6A78', night: true, cloud: 'rgba(160,170,220,.35)' }
};

// ---------- Dyrene ----------
// power: hvilken superkraft dyret har (turbo, superjump, smash, slide, roar, leap, sneak)
const DEFS = {
  gepard: {
    id: 'gepard', name: 'Gepard', def: 'geparden', theme: 'savanne', long: true,
    item: '⚡', target: 25, task: 'Samle 25 lyn ⚡ – hvert lyn gir litt ekstra fart!', itemBoost: 0.35,
    power: 'turbo', ability: 'Turbo', abilityIcon: '💨', abilityDesc: 'Verdens raskeste dyr! Løper lynfort og hopper av seg selv over hindringer.',
    base: 440, jump: 800, length: 11000, hills: [[70, 1400], [22, 520], [8, 230]],
    obstacleRate: 0.28, highRate: 0, obstacles: ['stein', 'busk'],
    dur: 2.6, cd: 7, speedMul: 1.85, hitW: 84, hitH: 56, stride: 0.042, size: 1.1
  },
  kanin: {
    id: 'kanin', name: 'Kanin', def: 'kaninen', theme: 'eng',
    item: '🥕', target: 20, task: 'Samle 20 gulrøtter 🥕 – noen henger høyt oppe!',
    power: 'superjump', ability: 'Superhopp', abilityIcon: '🌟', abilityDesc: 'Hopper kjempehøyt – til og med midt i lufta!',
    base: 360, jump: 840, length: 8500, hills: [[45, 900], [28, 380], [10, 170]],
    obstacleRate: 0.26, highRate: 0.24, highH: [210, 270], obstacles: ['stein', 'stokk'],
    dur: 0, cd: 2.2, speedMul: 1, hitW: 60, hitH: 56, stride: 0.05, size: 1.15
  },
  bjorn: {
    id: 'bjorn', name: 'Bjørn', def: 'bjørnen', theme: 'skog',
    item: '🍯', target: 15, task: 'Samle 15 honningkrukker 🍯 i skogen',
    power: 'smash', ability: 'Bjørnekraft', abilityIcon: '💪', abilityDesc: 'Sterk som en bjørn! Knuser steiner og stokker som står i veien.',
    base: 320, jump: 800, length: 7500, hills: [[115, 1700], [30, 600], [8, 220]],
    obstacleRate: 0.42, highRate: 0, obstacles: ['stein', 'stokk'],
    dur: 3.2, cd: 6, speedMul: 1.2, hitW: 86, hitH: 76, stride: 0.04, size: 1.05
  },
  pingvin: {
    id: 'pingvin', name: 'Pingvin', def: 'pingvinen', theme: 'sno',
    item: '🐟', target: 20, task: 'Samle 20 fisk 🐟 på isen',
    power: 'slide', ability: 'Mageskli', abilityIcon: '🛷', abilityDesc: 'Sklir på magen – superfort nedover bakkene og rett gjennom snøfonner!',
    base: 330, jump: 800, length: 9000, hills: [[150, 1900], [30, 650], [6, 200]],
    obstacleRate: 0.3, highRate: 0, obstacles: ['snofonn', 'snostein'],
    dur: 3.2, cd: 6, speedMul: 1.5, slopeMul: 2.2, hitW: 52, hitH: 70, stride: 0.06, size: 1.15
  },
  love: {
    id: 'love', name: 'Løve', def: 'løven', theme: 'savanne', long: true,
    item: '👑', target: 20, task: 'Løven er dyrenes konge – samle 20 kroner 👑',
    power: 'roar', ability: 'Brøl', abilityIcon: '🦁', abilityDesc: 'Brøler så høyt at alle hindringer foran blåser vekk!',
    base: 380, jump: 820, length: 9000, hills: [[90, 1600], [25, 500], [8, 230]],
    obstacleRate: 0.38, highRate: 0, obstacles: ['stein', 'busk'],
    dur: 0.6, cd: 5, speedMul: 1, hitW: 90, hitH: 64, stride: 0.044, size: 1.05
  },
  tiger: {
    id: 'tiger', name: 'Tiger', def: 'tigeren', theme: 'jungel', long: true,
    item: '💧', target: 20, task: 'Tigeren elsker å bade – samle 20 vanndråper 💧. Noen henger høyt!',
    power: 'leap', ability: 'Tigersprang', abilityIcon: '🐾', abilityDesc: 'Et kjempelangt sprang fremover med ekstra fart!',
    base: 400, jump: 820, length: 9500, hills: [[60, 1100], [35, 420], [10, 190]],
    obstacleRate: 0.3, highRate: 0.14, highH: [175, 205], obstacles: ['stokk', 'stein'],
    dur: 0, cd: 3, speedMul: 1, hitW: 90, hitH: 62, stride: 0.043, size: 1.05
  },
  leopard: {
    id: 'leopard', name: 'Leopard', def: 'leoparden', theme: 'natt', long: true,
    item: '🍖', target: 20, task: 'Leoparden jakter om natta – samle 20 kjøttbein 🍖',
    power: 'sneak', ability: 'Snik', abilityIcon: '🌙', abilityDesc: 'Blir nesten usynlig og sniker seg rett gjennom hindringer!',
    base: 410, jump: 880, length: 9500, hills: [[100, 1500], [30, 520], [10, 200]],
    obstacleRate: 0.32, highRate: 0.15, highH: [140, 170], obstacles: ['stein', 'stokk'],
    dur: 3.5, cd: 6, speedMul: 1.25, hitW: 82, hitH: 58, stride: 0.045, size: 1.05
  }
};
const ANIMALS = Object.values(DEFS);

// Banene: hver bane er fire etapper. En etappe kan bytte verden for et dyr.
const TRACKS = [
  { id: 'dyr', name: 'Dyrebanen', icon: '🏁', legs: [{ id: 'gepard' }, { id: 'kanin' }, { id: 'bjorn' }, { id: 'pingvin' }] },
  { id: 'katt', name: 'Kattebanen', icon: '🦁', legs: [{ id: 'love' }, { id: 'tiger' }, { id: 'gepard', theme: 'kveld' }, { id: 'leopard' }] }
];
const trackLegs = T => T.legs.map(l => Object.assign({}, DEFS[l.id], l));

// ---------- Det spillet sier ----------
// tools/phrases.js leser denne delen (fra DEFS hit) for å lage lista over alt spillet kan si.
// Talen tar bort emoji og (…), og ingen mellomrom før skilletegn.
const speechText = t => t.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
  .replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
const SAY = {
  menu: 'Velg bane – og bytt dyr underveis!',
  // «Velg selv»: barnet velger dyr og rekkefølge, og hører navnet på dyret det trykker på.
  pick: 'Trykk på dyrene som skal løpe, i den rekkefølgen du vil!',
  name: A => A.name + '.',
  jump: 'Trykk på den store hoppeknappen for å hoppe!',
  ability: A => 'Trykk på den runde knappen for ' + A.ability + '!',
  // Kortet før hver etappe: hvem som løper, superkraften og oppgaven.
  intro: (A, leg) => {
    const task = speechText(A.task);
    return (leg > 0 ? 'Bra løpt! Nå er det ' + A.def + ' sin tur!' : 'Først løper ' + A.def + '!') +
      ' Superkraften heter ' + A.ability + '. ' + speechText(A.abilityDesc) + ' ' + task + (/[.!?]$/.test(task) ? '' : '.');
  },
  task: 'Hurra! Oppgave klart!',
  swap: 'Bytt dyr!',
  goal: 'I mål!',
  end: 'Hurra! Alle dyrene kom i mål!',
  record: 'Hurra! Ny rekord!'
};

// ---------- Tegning av dyr ----------
function leg(c, x, y, l1, l2, a1, a2, w, col) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
  const fx = kx + Math.sin(a1 + a2) * l2, fy = ky + Math.cos(a1 + a2) * l2;
  c.strokeStyle = col; c.lineWidth = w;
  c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
  return [fx, fy];
}
function eye(c, x, y, r) {
  c.fillStyle = '#fff'; ell(c, x, y, r, r); c.fill();
  c.fillStyle = '#1d1b26'; ell(c, x + r * 0.28, y, r * 0.6, r * 0.66); c.fill();
  c.fillStyle = '#fff'; ell(c, x + r * 0.45, y - r * 0.3, r * 0.22, r * 0.22); c.fill();
}

const SPOTS = [[-42, -6, 3], [-30, 3, 2.6], [-19, -9, 3], [-7, -1, 2.4], [5, -10, 2.8], [15, 1, 2.5], [27, -8, 2.8],
  [37, 2, 2.2], [-50, 3, 2.2], [-14, 9, 1.8], [22, 9, 1.8], [44, -8, 2.2], [-36, -12, 2], [12, -14, 2]];
const ROSETTES = [[-40, -6], [-26, 6], [-14, -9], [0, 2], [12, -11], [24, 5], [36, -6], [-48, 6], [46, 4], [-30, -14], [4, -16]];
const STRIPES = [-0.82, -0.6, -0.38, -0.16, 0.06, 0.28, 0.48];

// Kattedyr: samme kropp, ulik pels, man og hale
const CATS = {
  gepard:  { Y: '#EDB34D', YD: '#C98A2B', B: '#FCE6B0', M: '#4A2E12', pat: 'spots', len: 58, bh: 18, legL: 24, legW: 8, head: 16, tear: true, tail: 'ring' },
  leopard: { Y: '#E7A740', YD: '#BF8128', B: '#FBE6BC', M: '#3B2410', pat: 'rosettes', len: 56, bh: 20, legL: 22, legW: 9.5, head: 17, tail: 'spots' },
  tiger:   { Y: '#F28C28', YD: '#C8651A', B: '#FFF4E4', M: '#2A1A12', pat: 'stripes', len: 62, bh: 22, legL: 22, legW: 11, head: 19, cheeks: true, tail: 'stripes' },
  love:    { Y: '#E2A956', YD: '#B9853A', B: '#F5DDAA', M: '#7A4A1C', pat: 'none', len: 62, bh: 22, legL: 22, legW: 11.5, head: 17, mane: '#94561F', tail: 'tuft' }
};

function drawCat(c, ph, o, S) {
  const run = o.run, air = o.air;
  const amp = run ? (air ? 0.55 : (S.tear ? 0.95 : 0.82)) : 0.06;
  const bob = run && !air ? -Math.abs(Math.sin(ph)) * 5 : Math.sin(o.t * 2) * 0.8;
  const E = S.len, LL = S.legL, k = S.head / 16, d = E - 58;
  const by = -2 * LL - 4 + bob;
  const flex = run ? Math.sin(ph) * 0.06 : 0;
  const tw = run ? Math.sin(ph * 0.5 + 1) * 10 : Math.sin(o.t * 1.5) * 6;
  // hale
  const P0 = [-E + 8, by - 4], P1 = [-E - 27, by - 2 + tw * 0.3], P2 = [-E - 50, by - 18 + tw];
  const q = t => [(1 - t) * (1 - t) * P0[0] + 2 * t * (1 - t) * P1[0] + t * t * P2[0], (1 - t) * (1 - t) * P0[1] + 2 * t * (1 - t) * P1[1] + t * t * P2[1]];
  c.strokeStyle = S.Y; c.lineWidth = S.tail === 'stripes' || S.tail === 'spots' ? 8.5 : 7;
  c.beginPath(); c.moveTo(P0[0], P0[1]); c.quadraticCurveTo(P1[0], P1[1], P2[0], P2[1]); c.stroke();
  const e1 = q(0.88);
  if (S.tail === 'tuft') {
    c.fillStyle = S.mane; ell(c, P2[0] - 2, P2[1] - 1, 8, 7); c.fill();
  } else {
    c.strokeStyle = S.M; c.lineWidth = S.tail === 'ring' ? 7.5 : 9;
    c.beginPath(); c.moveTo(e1[0], e1[1]); c.lineTo(P2[0] - 1, P2[1] - 1); c.stroke();
    if (S.tail === 'stripes' || S.tail === 'spots') {
      c.lineWidth = 3;
      for (const t of [0.35, 0.55, 0.72]) {
        const a = q(t);
        if (S.tail === 'stripes') { c.beginPath(); c.moveTo(a[0] - 2, a[1] - 5); c.lineTo(a[0] + 2, a[1] + 5); c.stroke(); }
        else { c.fillStyle = S.M; ell(c, a[0], a[1] - 1, 2.2, 2.2); c.fill(); }
      }
    }
  }
  // bein langt unna
  const ly = by + 8, w = S.legW;
  const paw = p => { if (w > 9) { c.fillStyle = S.YD; ell(c, p[0] + 2, p[1] - 1, w * 0.55, w * 0.35); c.fill(); } };
  paw(leg(c, -E * 0.55, ly, LL, LL, Math.sin(ph + 0.5) * amp, -Math.max(0, Math.sin(ph + 1.9)) * 1.1 - 0.1, w, S.YD));
  paw(leg(c, E * 0.55, ly, LL, LL, Math.sin(ph + Math.PI + 0.5) * amp, -Math.max(0, Math.sin(ph + Math.PI + 1.9)) * 1.1, w - 1, S.YD));
  // kropp med pels
  c.save(); c.translate(0, by); c.rotate(flex * 0.4);
  const bw = E * (1 + flex), bh = S.bh;
  c.fillStyle = S.Y; ell(c, 0, 0, bw, bh); c.fill();
  c.save(); ell(c, 0, 0, bw, bh); c.clip();
  c.fillStyle = S.B; ell(c, 4, bh * 0.5, E * 0.76, bh * 0.39); c.fill();
  if (S.pat === 'spots') {
    c.fillStyle = S.M;
    for (const s of SPOTS) { ell(c, s[0] * (1 + flex) * E / 58, s[1] * bh / 18, s[2], s[2]); c.fill(); }
  } else if (S.pat === 'rosettes') {
    for (const s of ROSETTES) {
      const x = s[0] * (1 + flex) * E / 56, y = s[1] * bh / 20;
      c.fillStyle = S.YD; ell(c, x, y, 3, 3); c.fill();
      c.strokeStyle = S.M; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 4.4, 0.3, TAU - 0.6); c.stroke();
    }
  } else if (S.pat === 'stripes') {
    c.strokeStyle = S.M; c.lineWidth = 4;
    for (const f of STRIPES) {
      const x = f * bw;
      c.beginPath(); c.moveTo(x + 3, -bh - 1); c.quadraticCurveTo(x - 4, -bh * 0.45, x + 1, -bh * 0.02); c.stroke();
    }
  }
  c.restore();
  c.restore();
  // bein nær
  paw(leg(c, -E * 0.655, ly, LL, LL, Math.sin(ph) * amp, -Math.max(0, Math.sin(ph + 1.4)) * 1.1 - 0.1, w + 0.5, S.Y));
  paw(leg(c, E * 0.655, ly, LL, LL, Math.sin(ph + Math.PI) * amp, -Math.max(0, Math.sin(ph + Math.PI + 1.4)) * 1.1, w - 0.5, S.Y));
  // nakke, man og hode
  const hx = 68 + d, hy = by - 16 + (run ? Math.sin(ph * 2) * 1.5 : 0);
  if (S.mane) {
    c.fillStyle = S.mane;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      ell(c, hx - 5 + Math.cos(a) * 23, hy + 3 + Math.sin(a) * 24, 9, 9); c.fill();
    }
    ell(c, hx - 6, hy + 3, 26, 27); c.fill();
    ell(c, hx - 20, hy + 14, 16, 16); c.fill();
  }
  c.fillStyle = S.Y;
  c.beginPath(); c.moveTo(38 + d, by - 14); c.quadraticCurveTo(56 + d, by - 28, hx - 2, hy - 8);
  c.lineTo(hx + 2, hy + 12); c.quadraticCurveTo(52 + d, by + 6, 36 + d, by + 8); c.closePath(); c.fill();
  c.fillStyle = S.YD; ell(c, hx - 9 * k, hy - 12 * k, 5 * k, 5 * k); c.fill(); ell(c, hx + 3 * k, hy - 14 * k, 5 * k, 5 * k); c.fill();
  if (S.tail === 'stripes') { c.fillStyle = '#fff'; ell(c, hx + 3 * k, hy - 14 * k, 2 * k, 2 * k); c.fill(); }
  c.fillStyle = S.Y; ell(c, hx, hy, 16 * k, 14 * k); c.fill();
  if (S.cheeks) {
    c.fillStyle = S.B; ell(c, hx + 1 * k, hy + 7 * k, 12 * k, 6.5 * k); c.fill();
    c.strokeStyle = S.M; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(hx - 4 * k, hy - 13 * k); c.lineTo(hx - 2 * k, hy - 7 * k);
    c.moveTo(hx + 1 * k, hy - 14 * k); c.lineTo(hx + 2 * k, hy - 8 * k);
    c.moveTo(hx - 13 * k, hy - 2 * k); c.lineTo(hx - 7 * k, hy);
    c.moveTo(hx - 13 * k, hy + 4 * k); c.lineTo(hx - 7 * k, hy + 4 * k); c.stroke();
  }
  if (S.pat === 'rosettes') {
    c.fillStyle = S.M;
    for (const s of [[-6, -6], [-2, -10], [-9, 1], [3, -9]]) { ell(c, hx + s[0] * k, hy + s[1] * k, 1.4, 1.4); c.fill(); }
  }
  c.fillStyle = S.B; ell(c, hx + 11 * k, hy + 5 * k, 10 * k, 7 * k); c.fill();
  c.fillStyle = S.mane ? '#6B3A22' : S.cheeks ? '#C9705C' : '#3A2210'; ell(c, hx + 20 * k, hy + 1 * k, 3.6 * k, 2.8 * k); c.fill();
  eye(c, hx + 4 * k, hy - 4 * k, 4.6 * Math.min(k, 1.1));
  c.strokeStyle = S.M; c.lineWidth = 2.2;
  if (S.tear) { c.beginPath(); c.moveTo(hx + 4, hy + 1); c.quadraticCurveTo(hx + 6, hy + 7, hx + 11, hy + 11); c.stroke(); }
  c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx + 12 * k, hy + 9 * k); c.quadraticCurveTo(hx + 16 * k, hy + 12 * k, hx + 20 * k, hy + 8 * k); c.stroke();
}
const drawGepard = (c, ph, o) => drawCat(c, ph, o, CATS.gepard);
const drawLeopard = (c, ph, o) => drawCat(c, ph, o, CATS.leopard);
const drawTiger = (c, ph, o) => drawCat(c, ph, o, CATS.tiger);
const drawLove = (c, ph, o) => drawCat(c, ph, o, CATS.love);

function drawKanin(c, ph, o) {
  const run = o.run, air = o.air;
  const hop = run && !air ? Math.max(0, Math.sin(ph)) * 16 : 0;
  const back = run ? (air ? 0.9 : Math.max(0, Math.sin(ph)) * 0.9) : 0;
  const B = '#C49A6C', BD = '#A47A4E', L = '#F3E7D4', P = '#F7A8B8';
  c.save(); c.translate(0, -hop);
  leg(c, 14, -26, 10, 11, run ? Math.sin(ph + Math.PI) * 0.8 : 0, -0.3, 6, BD);
  c.save(); c.translate(-14, -12); c.rotate(back); c.fillStyle = BD; ell(c, 5, 9, 13, 5); c.fill(); c.restore();
  c.fillStyle = '#fff'; ell(c, -31, -36, 8.5, 8.5); c.fill();
  c.fillStyle = B; ell(c, -2, -32, 28, 19, -0.15); c.fill();
  ell(c, -13, -25, 16, 14); c.fill();
  c.fillStyle = L; ell(c, 6, -24, 14, 9); c.fill();
  c.save(); c.translate(-11, -11); c.rotate(back); c.fillStyle = B; ell(c, 6, 9, 15, 5.5); c.fill(); c.restore();
  leg(c, 18, -24, 10, 11, run ? Math.sin(ph) * 0.8 : 0, -0.3, 6.5, B);
  const hx = 26, hy = -52;
  const sw = run ? Math.sin(ph + 1) * 0.22 : Math.sin(o.t * 2) * 0.06;
  c.save(); c.translate(hx - 5, hy - 8); c.rotate(-0.55 + sw); c.fillStyle = BD; ell(c, 0, -18, 6.5, 20); c.fill(); c.restore();
  c.save(); c.translate(hx + 2, hy - 9); c.rotate(-0.28 + sw); c.fillStyle = B; ell(c, 0, -19, 7, 21); c.fill(); c.fillStyle = P; ell(c, 0, -19, 3.4, 15); c.fill(); c.restore();
  c.fillStyle = B; ell(c, hx, hy, 15, 13); c.fill();
  c.fillStyle = L; ell(c, hx + 9, hy + 5, 8, 6); c.fill();
  eye(c, hx + 4, hy - 3, 4.4);
  c.fillStyle = P; ell(c, hx + 15, hy + 1, 3, 2.4); c.fill();
  c.fillStyle = '#fff'; c.fillRect(hx + 10.5, hy + 7, 3.4, 3.4);
  c.strokeStyle = 'rgba(80,60,40,.6)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(hx + 14, hy + 3); c.lineTo(hx + 24, hy); c.moveTo(hx + 14, hy + 4); c.lineTo(hx + 24, hy + 6); c.stroke();
  c.restore();
}

function drawBjorn(c, ph, o) {
  const run = o.run, air = o.air;
  const amp = run ? (air ? 0.4 : 0.62) : 0.04;
  const bob = run && !air ? -Math.abs(Math.sin(ph)) * 4 : Math.sin(o.t * 1.6) * 0.8;
  const by = -58 + bob;
  const B = '#7A4A25', BD = '#5C3519', M = '#C9935F';
  const paw = (p) => { c.fillStyle = '#3E220F'; ell(c, p[0] + 3, p[1] - 2, 9, 5); c.fill(); };
  paw(leg(c, -26, by + 12, 18, 19, Math.sin(ph + 0.6) * amp, -Math.max(0, Math.sin(ph + 2)) * 0.7, 17, BD));
  paw(leg(c, 32, by + 12, 18, 19, Math.sin(ph + Math.PI + 0.6) * amp, -Math.max(0, Math.sin(ph + Math.PI + 2)) * 0.7, 16, BD));
  c.fillStyle = B; ell(c, -54, by - 8, 8, 7); c.fill();
  ell(c, 0, by, 56, 31); c.fill();
  ell(c, 22, by - 15, 27, 19); c.fill();
  c.fillStyle = '#8B5A31'; ell(c, 4, by + 15, 38, 11); c.fill();
  paw(leg(c, -32, by + 12, 18, 19, Math.sin(ph) * amp, -Math.max(0, Math.sin(ph + 1.4)) * 0.7, 18, B));
  paw(leg(c, 38, by + 12, 18, 19, Math.sin(ph + Math.PI) * amp, -Math.max(0, Math.sin(ph + Math.PI + 1.4)) * 0.7, 17, B));
  const hx = 62, hy = by - 14 + (run ? Math.sin(ph * 2) * 1.5 : 0);
  c.fillStyle = BD; ell(c, hx - 13, hy - 17, 9, 9); c.fill(); ell(c, hx + 5, hy - 20, 9, 9); c.fill();
  c.fillStyle = M; ell(c, hx - 13, hy - 17, 4, 4); c.fill(); ell(c, hx + 5, hy - 20, 4, 4); c.fill();
  c.fillStyle = B; ell(c, hx, hy, 24, 21); c.fill();
  c.fillStyle = M; ell(c, hx + 17, hy + 6, 13, 10); c.fill();
  c.fillStyle = '#221509'; ell(c, hx + 27, hy + 2, 5, 4); c.fill();
  eye(c, hx + 7, hy - 5, 4.2);
  c.strokeStyle = '#221509'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(hx + 18, hy + 11); c.quadraticCurveTo(hx + 23, hy + 14, hx + 28, hy + 10); c.stroke();
}

function penguinBody(c, ph, o, sliding) {
  const K = '#1F2440', W = '#FFFFFF', O = '#F39C1E';
  const flap = sliding ? -0.9 : (o.run ? Math.sin(ph * 2) * 0.45 : Math.sin(o.t * 2) * 0.1);
  c.save(); c.translate(-14, -50); c.rotate(0.25 + flap * 0.4); c.fillStyle = '#151a30'; ell(c, -2, 14, 6, 16); c.fill(); c.restore();
  c.fillStyle = K; ell(c, 0, -40, 24, 38); c.fill();
  c.fillStyle = W; ell(c, 7, -35, 16, 30); c.fill();
  ell(c, 9, -61, 11, 9); c.fill();
  eye(c, 11, -63, 4);
  c.fillStyle = '#FF9EB0'; ell(c, 13, -54, 3.5, 2.2); c.fill();
  c.fillStyle = O; c.beginPath(); c.moveTo(16, -63); c.lineTo(32, -59); c.lineTo(16, -55); c.closePath(); c.fill();
  c.save(); c.translate(-2, -48); c.rotate(-0.2 - flap); c.fillStyle = K; ell(c, 0, 15, 6.5, 17); c.fill(); c.restore();
}
function drawPingvin(c, ph, o) {
  const O = '#F39C1E';
  if (o.slide) {
    c.save(); c.translate(-6, -24); c.rotate(Math.PI / 2 - 0.08); c.translate(0, 40);
    c.fillStyle = O; ell(c, -6, -2, 9, 4); c.fill(); ell(c, 6, -2, 9, 4); c.fill();
    penguinBody(c, ph, o, true);
    c.restore();
    return;
  }
  const run = o.run;
  const wob = run ? Math.sin(ph) * 0.14 : Math.sin(o.t * 2) * 0.03;
  const fx = run ? Math.sin(ph) * 9 : 0;
  const l1 = run ? Math.max(0, Math.cos(ph)) * 7 : 0, l2 = run ? Math.max(0, -Math.cos(ph)) * 7 : 0;
  c.fillStyle = '#D9811A'; ell(c, -fx + 5, -3 - l2, 10, 4); c.fill();
  c.save(); c.rotate(wob); penguinBody(c, ph, o, false); c.restore();
  c.fillStyle = O; ell(c, fx + 7, -3 - l1, 11, 4.5); c.fill();
}

const DRAW = { gepard: drawGepard, kanin: drawKanin, bjorn: drawBjorn, pingvin: drawPingvin, love: drawLove, tiger: drawTiger, leopard: drawLeopard };
function drawAnimal(c, id, ph, o) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  DRAW[id](c, ph, o);
}

// Små bilder av dyrene til HUD og tabeller
const THUMBS = {};
function makeThumbs() {
  for (const A of ANIMALS) {
    const cv = document.createElement('canvas'); cv.width = 180; cv.height = 120;
    const c = cv.getContext('2d');
    c.translate(A.long ? 105 : 85, 112); c.scale(A.long ? 0.78 : 0.95, A.long ? 0.78 : 0.95);
    drawAnimal(c, A.id, 1, { run: false, air: false, t: 0 });
    THUMBS[A.id] = cv.toDataURL();
  }
}

// ---------- Emoji-bilder (bufret for fart) ----------
const EMOJI = {};
function emoji(e) {
  if (EMOJI[e]) return EMOJI[e];
  const s = 96, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const c = cv.getContext('2d');
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = (s * 0.78) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  c.fillText(e, s / 2, s / 2 + s * 0.04);
  EMOJI[e] = cv;
  return cv;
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
const Snd = (() => {
  let ctx = null, master = null, noiseBuf = null, muted = store.get('mute', false);
  function init() {
    playbackSession();
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(f, dur, opt) {
    if (!ctx) return; opt = opt || {};
    const t0 = opt.at != null ? opt.at : ctx.currentTime + (opt.delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
    const v = opt.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(opt.dest || master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, opt) {
    if (!ctx) return; opt = opt || {};
    const t0 = ctx.currentTime + (opt.delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = opt.q || 1;
    f.frequency.setValueAtTime(opt.freq || 1000, t0);
    if (opt.to) f.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(opt.vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.03);
  }
  const sfx = {
    jump() { tone(380, 0.18, { type: 'square', vol: 0.07, to: 760 }); },
    superjump() { tone(300, 0.4, { type: 'square', vol: 0.07, to: 1200 }); tone(600, 0.4, { vol: 0.12, to: 1800, delay: 0.05 }); },
    collect() { tone(988, 0.09, { type: 'square', vol: 0.06 }); tone(1319, 0.18, { type: 'square', vol: 0.06, delay: 0.07 }); },
    boost() { noise(0.5, { vol: 0.25, freq: 500, to: 3000 }); tone(400, 0.4, { type: 'sawtooth', vol: 0.04, to: 900 }); },
    hit() { tone(170, 0.28, { type: 'triangle', vol: 0.3, to: 70 }); noise(0.15, { vol: 0.2, freq: 300 }); },
    smash() { noise(0.35, { vol: 0.4, freq: 600, to: 120 }); tone(120, 0.2, { type: 'square', vol: 0.08, to: 50 }); },
    plow() { noise(0.4, { vol: 0.3, freq: 2500, to: 800, q: 0.7 }); },
    ability() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.13, delay: i * 0.05 })); },
    count() { tone(660, 0.16, { type: 'square', vol: 0.07 }); },
    go() { tone(1320, 0.4, { type: 'square', vol: 0.07 }); tone(990, 0.4, { type: 'triangle', vol: 0.1 }); },
    task() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.2, { type: 'square', vol: 0.06, delay: i * 0.08 })); },
    finish() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.15, delay: i * 0.1 })); },
    land() { noise(0.07, { vol: 0.07, freq: 400 }); },
    roar() { noise(0.9, { vol: 0.55, freq: 380, to: 110, q: 0.8 }); tone(115, 0.8, { type: 'sawtooth', vol: 0.12, to: 65 }); tone(160, 0.6, { type: 'square', vol: 0.05, to: 80, delay: 0.05 }); },
    sneak() { [1047, 880, 740, 587].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.08 })); }
  };
  // Enkel glad bakgrunnsmusikk
  const mel = [72, 0, 76, 79, 81, 79, 76, 0, 74, 0, 76, 74, 72, 0, 67, 0, 72, 0, 76, 79, 84, 81, 79, 0, 81, 79, 76, 74, 72, 0, 0, 0];
  const bas = [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 57, 0, 43, 0, 55, 0, 48, 0, 55, 0, 53, 0, 57, 0, 55, 0, 50, 0, 48, 0, 48, 0];
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  let timer = null, next = 0, step = 0;
  const stepDur = 60 / 132 / 2;
  function sched() {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.25) {
      const m = mel[step % 32], b = bas[step % 32];
      if (m) tone(midi(m), stepDur * 0.9, { type: 'square', vol: 0.025, at: next });
      if (b) tone(midi(b), stepDur * 1.7, { type: 'triangle', vol: 0.07, at: next });
      next += stepDur; step++;
    }
  }
  return {
    init, sfx,
    get muted() { return muted; },
    get ctx() { return ctx; },
    get master() { return master; },
    setMuted(m) { muted = m; store.set('mute', m); if (master) master.gain.value = m ? 0 : 0.8; },
    musicStart() { if (!ctx || timer) return; next = ctx.currentTime + 0.05; timer = setInterval(sched, 90); },
    musicStop() { clearInterval(timer); timer = null; }
  };
})();

// ---------- Stemme ----------
// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
// Ellers leses teksten opp av enhetens egen norske stemme, hvis den har en (bare nb/no/nn).
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
const voiceKey = t => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.DL_VOICE || []), buf: {}, src: null, n: 0,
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
      if (id !== this.n || !Snd.ctx || Snd.muted) return;
      const s = Snd.ctx.createBufferSource(); s.buffer = b; s.connect(Snd.master); s.start();
      this.src = s;
      s.onended = () => { if (this.src === s) this.src = null; };
    }).catch(() => { if (id === this.n) onFail(); });
  },
  stop() { this.n++; if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } }
};
const Voice = {
  on: store.get('voice', true), v: null,
  init() {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices() || [];
      this.v = vs.find(v => /^nb/i.test(v.lang)) || vs.find(v => /^(no|nn)/i.test(v.lang)) || null;
      updateVoiceBtn();
    };
    pick();
    if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = pick;
  },
  available() { return !!this.v || Clips.have.size > 0; },
  say(text) {
    this.stop();
    if (!this.on || Snd.muted) return;
    text = speechText(text);
    if (!text) return;
    if (Snd.ctx && Clips.has(text)) { Clips.play(text, () => this.tts(text)); return; }
    this.tts(text);
  },
  tts(text) {
    if (!this.v) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = this.v; u.lang = this.v.lang; u.rate = 0.92; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch (e) { /* ingen stemme */ }
  },
  stop() { Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};

// ---------- Baneoppbygging ----------
function buildLevel(A, seed) {
  for (let tries = 0; tries < 20; tries++) {
    const L = tryBuild(A, seed + tries * 7919);
    if (L.taskCount >= Math.ceil(A.target * 1.5)) return L;
  }
  return tryBuild(A, seed);
}
function tryBuild(A, seed) {
  const rnd = mulberry32(seed);
  const len = A.length;
  const ph = A.hills.map(() => rnd() * TAU);
  const ground = x => {
    const r = smooth(clamp((x - 250) / 700, 0, 1)) * smooth(clamp((len - x - 150) / 700, 0, 1));
    if (r === 0) return 0;
    let h = 0;
    for (let i = 0; i < A.hills.length; i++) h += A.hills[i][0] * Math.sin(x * TAU / A.hills[i][1] + ph[i]);
    return -h * r;
  };
  const obstacles = [], items = [], pads = [];
  let taskCount = 0;
  const addItem = (x, h, kind) => {
    items.push({ x, y: ground(x) - h, kind, e: kind === 'star' ? '⭐' : A.item, taken: false, b: rnd() * TAU });
    if (kind === 'task') taskCount++;
  };
  let x = 900;
  const gap = A.base * 0.95;
  while (x < len - 550) {
    const r = rnd();
    if (r < A.obstacleRate) {
      const type = A.obstacles[Math.floor(rnd() * A.obstacles.length)];
      const size = { stein: [56, 40], busk: [62, 44], stokk: [74, 34], snofonn: [84, 40], snostein: [58, 42] }[type];
      obstacles.push({ x, type, w: size[0], h: size[1], top: ground(x) - size[1] + 4, dead: false, hit: false, seed: rnd() });
      if (rnd() < 0.6) for (const dx of [-90, 0, 90]) addItem(x + dx, 50 + 90 * (1 - (dx / 140) * (dx / 140)), 'task');
      x += gap + rnd() * 260;
    } else if (r < A.obstacleRate + 0.12) {
      pads.push({ x, used: false });
      for (let i = 0; i < 4; i++) addItem(x + 180 + i * 75, 45, 'task');
      x += 720;
    } else if (r < A.obstacleRate + 0.12 + A.highRate) {
      const hh = A.highH || [210, 270], h = hh[0] + rnd() * (hh[1] - hh[0]);
      for (const dx of [-55, 0, 55]) addItem(x + dx, h - Math.abs(dx) * 0.4, 'task');
      x += 520;
    } else if (r < A.obstacleRate + 0.2 + A.highRate) {
      addItem(x, 120, 'star');
      x += 320;
    } else {
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) addItem(x + i * 65, 45, 'task');
      x += 300 + n * 65;
    }
  }
  return { A, len, ground, obstacles, items, pads, taskCount };
}

// ---------- DOM ----------
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const ui = {
  hud: $('hud'), hudIcon: $('hudIcon'), hudName: $('hudName'), hudLeg: $('hudLeg'), hudTotal: $('hudTotal'), hudTask: $('hudTask'),
  progress: $('progress'), hint: $('hint'), ability: $('abilityBtn'), jumpBtn: $('jumpBtn'), abilityIcon: $('abilityIcon'), abilityLabel: $('abilityLabel'),
  menu: $('menu'), intro: $('intro'), pause: $('pause'), end: $('end'), pick: $('pick')
};

let W = 0, H = 0, DPR = 1, scale = 1, viewW = 0, viewH = 0;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  scale = Math.min(H / 600, W / 1000);
  viewW = W / scale; viewH = H / scale;
  skyCache = null;
  for (const cv of document.querySelectorAll('canvas.preview, canvas.parade')) sizeCanvas(cv);
}
function sizeCanvas(cv) {
  const r = cv.getBoundingClientRect();
  cv.width = Math.max(1, Math.round(r.width * DPR)); cv.height = Math.max(1, Math.round(r.height * DPR));
}

// ---------- Spilltilstand ----------
const game = {
  state: 'menu', prevState: null, leg: 0, track: TRACKS[0], legs: trackLegs(TRACKS[0]), results: [], level: null, p: null,
  t: 0, countdown: 0, finishTimer: 0, legTime: 0, camX: 0, camY: 0, shake: 0, hurt: 0,
  particles: [], floats: [], hintTimer: 0, seed: 1
};

function newPlayer(A) {
  return {
    x: 160, y: 0, vx: 0, vy: 0, grounded: true, ph: 0, angle: 0,
    boost: 0, active: 0, cd: 0, invuln: 0, stumble: 0, jumpBuf: 0,
    collected: 0, taskDone: false, dustT: 0, smashed: 0
  };
}

function prepareLeg() {
  const A = game.legs[game.leg];
  game.level = buildLevel(A, game.seed + game.leg * 101);
  game.p = newPlayer(A);
  game.p.y = game.level.ground(game.p.x);
  game.particles = []; game.floats = [];
  game.legTime = 0;
  game.camX = game.p.x - viewW * 0.28;
  game.camY = game.p.y - viewH * 0.66;
  buildProgress();
  updateHudStatic();
}

function bestKey() { return 'best_' + game.track.id; }
function getBest(T) {
  const b = store.get('best_' + T.id, null);
  return b || (T.id === 'dyr' ? store.get('best', null) : null);  // eldre lagret rekord
}
function startGame(trackId) {
  Snd.init();
  if (trackId) { game.track = TRACKS.find(t => t.id === trackId) || TRACKS[0]; game.legs = trackLegs(game.track); }
  game.seed = (Date.now() & 0xffffff) | 1;
  game.results = []; game.leg = 0;
  prepareLeg();
  showIntro();
}

function showIntro() {
  const A = game.legs[game.leg];
  game.state = 'intro';
  hideAll(); ui.intro.classList.remove('hidden');
  $('introStage').textContent = 'Etappe ' + (game.leg + 1) + ' av ' + game.legs.length;
  $('introName').textContent = A.name;
  $('introAbility').textContent = A.abilityIcon + ' ' + A.ability + ' – ' + A.abilityDesc;
  $('introTask').textContent = A.task;
  const prev = $('prevResult');
  if (game.leg > 0) {
    const r = game.results[game.leg - 1];
    prev.classList.remove('hidden');
    prev.innerHTML = 'Bra løpt! ' + r.name + ' brukte <b>' + fmtSec(r.time) + '</b> ' + '⭐'.repeat(r.stars) +
      '<br>Nå er det ' + A.def + ' sin tur!';
  } else prev.classList.add('hidden');
  sizeCanvas($('introAnimal'));
  Voice.say(SAY.intro(A, game.leg));
}

function beginLeg() {
  Snd.init();
  hideAll();
  showHud(true);
  game.state = 'countdown';
  game.countdown = 3;
  game.lastCount = 4;
  game.hintTimer = 6;
  Snd.musicStart();
}

function finishLeg() {
  const A = game.legs[game.leg], p = game.p;
  const ratio = p.collected / A.target;
  const stars = ratio >= 1 ? 3 : ratio >= 0.6 ? 2 : 1;
  game.results.push({ id: A.id, name: A.name, time: game.legTime, collected: p.collected, target: A.target, stars });
  game.state = 'finishing';
  game.finishTimer = 2.2;
  Snd.sfx.finish();
  confetti(p.x + 60, p.y - 120);
  const last = game.leg >= game.legs.length - 1;
  addFloat(p.x + 40, p.y - 140, last ? 'I mål!' : 'Bytt dyr!', '#ff7b2e', 44);
  Voice.say(last ? SAY.goal : SAY.swap);
}

function nextAfterFinish() {
  if (game.leg + 1 < game.legs.length) { game.leg++; prepareLeg(); showIntro(); }
  else showEnd();
}

function showEnd() {
  game.state = 'end';
  Snd.musicStop();
  hideAll(); ui.end.classList.remove('hidden');
  const total = game.results.reduce((s, r) => s + r.time, 0);
  const best = getBest(game.track);
  const tb = $('resultTable');
  tb.innerHTML = '';
  game.results.forEach((r, i) => {
    const tr = document.createElement('tr');
    const pb = best && best.legs && best.legs[i];
    tr.innerHTML = '<td><img src="' + THUMBS[r.id] + '" alt=""></td><td>' + r.name + '</td>' +
      '<td class="time">' + fmtSec(r.time) + '</td>' +
      '<td>' + game.legs[i].item + ' ' + r.collected + '/' + r.target + '</td>' +
      '<td>' + '⭐'.repeat(r.stars) + '</td>' +
      (pb != null && r.time < pb ? '<td>🆕</td>' : '<td></td>');
    tb.appendChild(tr);
  });
  $('endTotal').textContent = fmtTotal(total);
  const rec = $('endRecord');
  const legs = game.results.map((r, i) => Math.min(r.time, best && best.legs ? best.legs[i] || Infinity : Infinity));
  if (!best || total < best.total) {
    Voice.say(best ? SAY.record : SAY.end);
    rec.textContent = best ? '🎉 Ny rekord på ' + game.track.name + '! (forrige: ' + fmtTotal(best.total) + ')' : '🎉 Din første rekord på ' + game.track.name + '!';
    store.set(bestKey(), { total, legs });
  } else {
    Voice.say(SAY.end);
    rec.textContent = 'Rekord på ' + game.track.name + ': ' + fmtTotal(best.total);
    store.set(bestKey(), { total: best.total, legs });
  }
}

function showMenu() {
  game.state = 'menu';
  Snd.musicStop();
  hideAll(); ui.menu.classList.remove('hidden');
  for (const T of TRACKS) {
    const b = getBest(T);
    $('best-' + T.id).textContent = b ? '🏆 ' + fmtTotal(b.total) : '4 dyr';
  }
  const eb = pickIds.length && getBest(customTrack(pickIds));
  $('best-egen').textContent = eb ? '🏆 ' + fmtTotal(eb.total) : 'Velg dyr og rekkefølge';
  game.leg = 0; prepareLeg();
  for (const cv of document.querySelectorAll('canvas.parade')) sizeCanvas(cv);
  Voice.say(SAY.menu);
}

function pauseGame() {
  if (game.state !== 'running' && game.state !== 'countdown') return;
  game.prevState = game.state; game.state = 'paused';
  Snd.musicStop();
  Voice.stop();
  ui.pause.classList.remove('hidden');
  updateMuteBtn();
}
function resumeGame() {
  if (game.state !== 'paused') return;
  ui.pause.classList.add('hidden');
  game.state = game.prevState;
  Snd.init(); Snd.musicStart();
}
function updateMuteBtn() { $('muteBtn').textContent = Snd.muted ? '🔇 Lyd av' : '🔊 Lyd på'; updateVoiceBtn(); }
function updateVoiceBtn() {
  $('voiceBtn').textContent = Voice.on ? '🗣️ Stemme på' : '🤐 Stemme av';
  $('voiceBtn').classList.toggle('hidden', !Voice.available());
}

function hideAll() { for (const k of ['menu', 'intro', 'pause', 'end', 'pick']) ui[k].classList.add('hidden'); showHud(false); }

// ---------- Velg selv: barnet velger dyr og rekkefølge (1–4 dyr, samme dyr kan velges flere ganger) ----------
const PICK_MAX = 4;
let pickIds = (store.get('egen', []) || []).filter(id => DEFS[id]).slice(0, PICK_MAX);
function customTrack(ids) {
  // rekorden lagres for hver rekkefølge for seg
  return { id: 'egen-' + ids.join('-'), name: 'din bane', icon: '🎨', legs: ids.map(id => ({ id })) };
}
function showPick() {
  game.state = 'pick';
  hideAll(); ui.pick.classList.remove('hidden');
  Voice.say(SAY.pick);
  const grid = $('pickAnimals');
  if (!grid.children.length) {
    for (const A of ANIMALS) {
      const b = document.createElement('button');
      b.className = 'animal';
      b.innerHTML = '<img src="' + THUMBS[A.id] + '" alt="">' + A.name;
      b.addEventListener('pointerdown', e => { e.preventDefault(); pickAdd(A.id); });
      b.addEventListener('click', e => { if (e.detail === 0) pickAdd(A.id); });  // tastatur
      grid.appendChild(b);
    }
  }
  renderSlots();
}
function pickAdd(id) {
  Snd.init();
  if (pickIds.length >= PICK_MAX) { Snd.sfx.hit(); return; }
  pickIds.push(id); Snd.sfx.collect();
  Voice.say(SAY.name(DEFS[id]));
  renderSlots();
}
function renderSlots() {
  const row = $('pickSlots');
  row.innerHTML = '';
  for (let i = 0; i < PICK_MAX; i++) {
    const id = pickIds[i];
    const d = document.createElement('div');
    d.className = 'slot' + (id ? ' full' : i === pickIds.length ? ' next' : '');
    d.innerHTML = '<span class="num">' + (i + 1) + '</span>' + (id ? '<img src="' + THUMBS[id] + '" alt="' + DEFS[id].name + '">' : '');
    // trykk på et dyr i rekka for å ta det bort
    if (id) d.addEventListener('pointerdown', e => { e.preventDefault(); pickIds.splice(i, 1); Snd.sfx.jump(); renderSlots(); });
    row.appendChild(d);
  }
  $('pickGo').disabled = !pickIds.length;
  store.set('egen', pickIds);
}
function startCustom() {
  if (!pickIds.length) return;
  game.track = customTrack(pickIds);
  game.legs = trackLegs(game.track);
  startGame();
}
function showHud(on) {
  for (const el of [ui.hud, ui.progress, ui.ability, ui.jumpBtn]) el.classList.toggle('hidden', !on);
  if (!on) ui.hint.classList.add('hidden');
}

function buildProgress() {
  ui.progress.innerHTML = '';
  game.legs.forEach((A, i) => {
    const s = document.createElement('div');
    s.className = 'seg' + (i > game.leg ? ' todo' : '');
    s.innerHTML = '<div class="fill"></div><img src="' + THUMBS[A.id] + '" alt="">';
    ui.progress.appendChild(s);
  });
}

let hudCache = {};
function setText(el, key, txt) { if (hudCache[key] !== txt) { hudCache[key] = txt; el.textContent = txt; } }
function updateHudStatic() {
  const A = game.legs[game.leg];
  hudCache = {};
  ui.hudIcon.src = THUMBS[A.id];
  ui.hudName.textContent = A.name;
  ui.abilityIcon.textContent = A.abilityIcon;
  ui.abilityLabel.textContent = A.ability;
  ui.hudTask.classList.remove('done');
}
function updateHud() {
  const A = game.legs[game.leg], p = game.p;
  const done = game.results.reduce((s, r) => s + r.time, 0);
  const cur = game.state === 'finishing' || game.state === 'end' ? 0 : game.legTime;
  setText(ui.hudLeg, 'leg', fmtSec(game.state === 'finishing' ? game.results[game.leg].time : game.legTime));
  setText(ui.hudTotal, 'tot', fmtTotal(done + cur));
  setText(ui.hudTask, 'task', A.item + ' ' + p.collected + '/' + A.target);
  // superkraft-knapp
  const prog = A.cd > 0 ? 1 - p.cd / A.cd : 1;
  const st = p.active > 0 ? 'active' : p.cd > 0 ? 'cooling' : 'ready';
  if (hudCache.abState !== st) { hudCache.abState = st; ui.ability.classList.remove('ready', 'cooling', 'active'); ui.ability.classList.add(st); }
  const pr = Math.round(prog * 50) / 50;
  if (hudCache.abP !== pr) { hudCache.abP = pr; ui.ability.style.setProperty('--p', pr); }
  // fremdrift
  const fills = ui.progress.querySelectorAll('.fill');
  const imgs = ui.progress.querySelectorAll('img');
  fills.forEach((f, i) => {
    const v = i < game.leg ? 1 : i > game.leg ? 0 : clamp(p.x / game.level.len, 0, 1);
    f.style.width = (v * 100) + '%';
    imgs[i].style.left = (v * 100) + '%';
  });
  // hint
  if (game.hintTimer > 0 && (game.state === 'running' || game.state === 'countdown')) {
    ui.hint.classList.remove('hidden');
    const first = game.leg === 0 && game.hintTimer > 3;
    const txt = first ? '⬅️ Trykk på den store hoppeknappen for å hoppe!' : '⭐ Trykk på ' + A.abilityIcon + ' for ' + A.ability + '!';
    if (hudCache.hint !== txt) Voice.say(first ? SAY.jump : SAY.ability(A));
    setText(ui.hint, 'hint', txt);
    ui.jumpBtn.classList.toggle('show', first);
  } else { ui.hint.classList.add('hidden'); ui.jumpBtn.classList.remove('show'); }
}

// ---------- Handlinger ----------
function jump() {
  const p = game.p, A = game.legs[game.leg];
  if (game.state !== 'running') return;
  if (p.grounded) {
    p.vy = -A.jump; p.grounded = false; p.jumpBuf = 0;
    Snd.sfx.jump();
    puff(p.x - 10, p.y, 5);
  } else p.jumpBuf = 0.16;
}
function useAbility() {
  const p = game.p, A = game.legs[game.leg];
  if (game.state !== 'running' || p.cd > 0) return;
  p.cd = A.cd;
  Snd.sfx.ability();
  if (A.power === 'superjump') {
    p.vy = -1250; p.grounded = false;
    Snd.sfx.superjump();
    sparkle(p.x, p.y - 30, 14, '#FFE066');
    addFloat(p.x + 20, p.y - 90, 'Superhopp!', '#ff9f1c', 30);
  } else if (A.power === 'leap') {
    p.vy = -980; p.grounded = false;
    giveBoost(1.7);
    sparkle(p.x, p.y - 30, 14, '#FF9F43');
    addFloat(p.x + 20, p.y - 100, 'Tigersprang!', '#e8590c', 32);
  } else if (A.power === 'roar') {
    p.active = A.dur;
    Snd.sfx.roar();
    game.particles.push({ x: p.x + 70, y: p.y - 60, vx: 0, vy: 0, life: 0.7, max: 0.7, r: 30, col: '#ffffff', g: 0, type: 'ring' });
    game.particles.push({ x: p.x + 70, y: p.y - 60, vx: 0, vy: 0, life: 0.5, max: 0.5, r: 10, col: '#ffd43b', g: 0, type: 'ring' });
    for (const o of game.level.obstacles) {
      const dx = o.x - p.x;
      if (!o.dead && dx > -30 && dx < 850) {
        o.dead = true; p.smashed++;
        chips(o.x, o.top + o.h / 2, o.type === 'busk' ? '#7C8C3A' : o.type === 'stokk' ? '#8B5A2B' : '#8E949C', 10);
      }
    }
    game.shake = 0.4;
    addFloat(p.x + 40, p.y - 130, 'BRØØØL!', '#e8590c', 44);
  } else {
    if (A.power === 'sneak') Snd.sfx.sneak();
    p.active = A.dur;
    addFloat(p.x + 20, p.y - 110, A.ability + '!', '#ff7b2e', 32);
    if (A.power === 'slide') puff(p.x, p.y, 10, '#fff');
  }
}
function giveBoost(t, label) {
  const p = game.p;
  p.boost = Math.max(p.boost, t);
  Snd.sfx.boost();
  if (label) addFloat(p.x + 30, p.y - 100, label, '#22b8cf', 28);
}

// ---------- Effekter ----------
function addFloat(x, y, text, color, size) { game.floats.push({ x, y, text, color, size: size || 26, life: 1.3, max: 1.3 }); }
function puff(x, y, n, col) {
  const T = THEMES[game.legs[game.leg].theme];
  for (let i = 0; i < n; i++) game.particles.push({ x, y: y - 4, vx: -60 - Math.random() * 100, vy: -30 - Math.random() * 60, life: 0.5 + Math.random() * 0.3, max: 0.8, r: 5 + Math.random() * 6, col: col || T.dust, g: 0, type: 'puff' });
}
function sparkle(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, s = 80 + Math.random() * 180;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6, max: 0.6, r: 3 + Math.random() * 3, col, g: 200, type: 'star' });
  }
}
function chips(x, y, col, n) {
  for (let i = 0; i < n; i++) game.particles.push({ x, y, vx: (Math.random() - 0.2) * 420, vy: -150 - Math.random() * 380, life: 1, max: 1, r: 4 + Math.random() * 6, col, g: 1400, type: 'chip', rot: Math.random() * TAU });
}
function confetti(x, y) {
  const cols = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f1c'];
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, s = 250 + Math.random() * 400;
    game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.8, max: 1.8, r: 4 + Math.random() * 4, col: cols[i % cols.length], g: 600, type: 'conf', rot: Math.random() * TAU });
  }
}

// ---------- Oppdatering ----------
function update(dt) {
  game.t += dt;
  const st = game.state;
  if (st === 'paused' || st === 'end') return;
  const p = game.p, A = game.legs[game.leg], L = game.level;

  if (st === 'countdown') {
    game.countdown -= dt;
    const n = Math.ceil(game.countdown);
    if (n !== game.lastCount && n > 0) { game.lastCount = n; Snd.sfx.count(); }
    if (game.countdown <= 0) {
      game.state = 'running';
      Snd.sfx.go();
      addFloat(p.x + 60, p.y - 120, 'Løp!', '#2fb344', 56);
    }
  }
  if (game.state === 'running') {
    game.legTime += dt;
    if (game.hintTimer > 0) game.hintTimer -= dt;
  }
  if (game.state === 'running' || game.state === 'finishing') updatePlayer(dt, p, A, L);

  if (game.state === 'finishing') {
    game.finishTimer -= dt;
    if (game.finishTimer <= 0) nextAfterFinish();
  }

  // partikler
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const q = game.particles[i];
    q.life -= dt;
    if (q.life <= 0) { game.particles.splice(i, 1); continue; }
    q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.rot != null) q.rot += dt * 8;
  }
  for (let i = game.floats.length - 1; i >= 0; i--) {
    const f = game.floats[i];
    f.life -= dt; f.y -= 40 * dt;
    if (f.life <= 0) game.floats.splice(i, 1);
  }
  if (game.shake > 0) game.shake -= dt;
  if (game.hurt > 0) game.hurt = Math.max(0, game.hurt - dt);

  // kamera
  if (game.p) {
    const tx = p.x - viewW * 0.28;
    game.camX += (tx - game.camX) * Math.min(1, dt * 8);
    if (game.state === 'intro' || game.state === 'menu') game.camX = tx;
    const gy = (L.ground(p.x) + L.ground(p.x + 250)) / 2;
    let ty = gy - viewH * 0.66;
    ty = Math.min(ty, p.y - 170);
    game.camY += (ty - game.camY) * Math.min(1, dt * 4);
  }
}

function updatePlayer(dt, p, A, L) {
  const finishing = game.state === 'finishing';
  p.cd = Math.max(0, p.cd - dt);
  p.active = Math.max(0, p.active - dt);
  p.boost = Math.max(0, p.boost - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.stumble = Math.max(0, p.stumble - dt);
  p.jumpBuf = Math.max(0, p.jumpBuf - dt);

  const sliding = A.power === 'slide' && p.active > 0;
  let target = A.base;
  if (p.boost > 0) target *= 1.55;
  if (p.active > 0) target *= A.speedMul;
  if (finishing) target = 0;

  const slope = (L.ground(p.x + 3) - L.ground(p.x - 3)) / 6;
  if (p.grounded && !finishing) p.vx += slope * 520 * (sliding ? A.slopeMul : 1) * dt;
  const k = finishing ? 3.5 : p.vx < target ? 1.5 : 0.9;
  p.vx += (target - p.vx) * k * dt;
  p.vx = clamp(p.vx, finishing ? 0 : 110, A.base * 2.5);
  p.x += p.vx * dt;
  p.ph += p.vx * dt * A.stride * (p.grounded ? 1 : 0.35);

  const gy = L.ground(p.x);
  if (p.grounded) {
    p.y = gy;
  } else {
    p.vy += 2200 * dt;
    p.y += p.vy * dt;
    if (p.y >= gy && p.vy > 0) {
      p.y = gy; p.vy = 0; p.grounded = true;
      Snd.sfx.land(); puff(p.x - 10, p.y, 4);
      if (p.jumpBuf > 0) jump();
    }
  }
  const targetAngle = p.grounded ? Math.atan(slope) : clamp(p.vy / 2400, -0.35, 0.45);
  p.angle += (targetAngle - p.angle) * Math.min(1, dt * 10);

  // støv
  p.dustT -= dt;
  if (p.grounded && p.vx > 150 && p.dustT <= 0) {
    p.dustT = sliding ? 0.025 : 0.09;
    if (sliding) game.particles.push({ x: p.x - 30, y: p.y - 4, vx: -80 - Math.random() * 120, vy: -120 - Math.random() * 140, life: 0.6, max: 0.6, r: 4 + Math.random() * 5, col: '#fff', g: 600, type: 'puff' });
    else puff(p.x - A.hitW * 0.4, p.y, 1);
  }
  if ((p.boost > 0 || (A.power === 'turbo' && p.active > 0)) && Math.random() < 0.6) {
    const cols = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'];
    game.particles.push({ x: p.x - A.hitW * 0.5, y: p.y - 15 - Math.random() * A.hitH * 0.8, vx: -200, vy: 0, life: 0.35, max: 0.35, r: 3 + Math.random() * 3, col: cols[(Math.random() * 5) | 0], g: 0, type: 'star' });
  }

  if (finishing) return;

  // hindringer
  for (const o of L.obstacles) {
    if (o.dead || o.hit) continue;
    const dx = o.x - p.x;
    if (dx > 600) break;
    if (dx < -150) continue;
    // gepardens turbo hopper automatisk
    if (A.power === 'sneak' && p.active > 0) continue;  // leoparden sniker seg gjennom
    if (A.power === 'turbo' && p.active > 0 && p.grounded && dx > 0 && dx < p.vx * 0.22 + o.w / 2) {
      p.vy = -A.jump; p.grounded = false; Snd.sfx.jump();
    }
    const reach = o.w / 2 + A.hitW / 2 - 8;
    if (Math.abs(dx) < reach + (p.active > 0 ? 12 : 0)) {
      const powered = p.active > 0 && (A.power === 'smash' || A.power === 'slide' || A.power === 'turbo');
      if (powered && (A.power !== 'turbo' || p.y > o.top + 6)) {
        o.dead = true; p.smashed++;
        const snow = o.type === 'snofonn' || o.type === 'snostein';
        chips(o.x, o.top + o.h / 2, snow ? '#ffffff' : o.type === 'stokk' ? '#8B5A2B' : o.type === 'busk' ? '#7C8C3A' : '#8E949C', 14);
        if (snow) Snd.sfx.plow(); else Snd.sfx.smash();
        game.shake = 0.2;
        addFloat(o.x, o.top - 30, A.power === 'smash' ? 'KNUS!' : A.power === 'slide' ? 'Svisj!' : 'Vroom!', '#e8590c', 30);
      } else if (p.y > o.top + 6 && p.invuln <= 0) {
        o.hit = true; o.hitT = 0.6;
        p.vx *= 0.35; p.invuln = 1.2; p.stumble = 0.7; p.boost = 0;
        game.shake = 0.3; game.hurt = 0.7;
        const snowHit = o.type === 'snofonn' || o.type === 'snostein';
        chips(o.x, o.top + o.h / 2, snowHit ? '#ffffff' : o.type === 'stokk' ? '#8B5A2B' : o.type === 'busk' ? '#7C8C3A' : '#8E949C', 6);
        Snd.sfx.hit();
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* */ }
        addFloat(p.x + 20, p.y - 110, 'Au!', '#e03131', 44);
        addFloat(p.x + 20, p.y - 170, '🐢', '#e03131', 50);   // skilpadde = nå går det sakte
      }
    }
  }

  // ting å samle
  const cx = p.x, cy = p.y - A.hitH * 0.55;
  const rad = 50 + (p.active > 0 ? 18 : 0);
  for (const it of L.items) {
    if (it.taken) continue;
    const dx = it.x - cx;
    if (dx > 300) break;
    if (dx < -120) continue;
    const dy = it.y - cy;
    if (dx * dx + dy * dy < rad * rad) {
      it.taken = true;
      if (it.kind === 'star') {
        giveBoost(1.8, 'Ekstra fart!');
        sparkle(it.x, it.y, 12, '#FFD43B');
      } else {
        p.collected++;
        Snd.sfx.collect();
        sparkle(it.x, it.y, 8, '#FFE066');
        addFloat(it.x, it.y - 20, '+1', '#2b8a3e', 24);
        if (A.itemBoost) p.boost = Math.max(p.boost, A.itemBoost);
        ui.hudTask.classList.add('pop'); setTimeout(() => ui.hudTask.classList.remove('pop'), 150);
        if (p.collected === A.target && !p.taskDone) {
          p.taskDone = true;
          Snd.sfx.task();
          ui.hudTask.classList.add('done');
          addFloat(p.x + 40, p.y - 160, 'Oppgave klart! ⭐⭐⭐', '#f08c00', 32);
          Voice.say(SAY.task);
          confetti(p.x + 40, p.y - 100);
        }
      }
    }
  }

  // fartspiler
  for (const pad of L.pads) {
    if (pad.used) continue;
    const dx = pad.x - p.x;
    if (dx > 200) break;
    if (Math.abs(dx) < 50 && p.grounded) { pad.used = true; giveBoost(2.4, 'Ekstra fart!'); }
  }

  if (p.x >= L.len) finishLeg();
}

// ---------- Tegning av verden ----------
let skyCache = null;
function drawSky(T) {
  if (!skyCache || skyCache.T !== T) {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
    skyCache = { T, g };
  }
  ctx.fillStyle = skyCache.g; ctx.fillRect(-5, -5, viewW + 10, viewH + 10);
  if (T.night) {
    // stjerner som blinker
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const x = hash(i * 3.7) * viewW, y = hash(i * 9.1) * viewH * 0.55;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(game.t * (0.8 + hash(i) * 2) + i));
      ell(ctx, x, y, 1.2 + hash(i * 1.9) * 1.4, 1.2 + hash(i * 1.9) * 1.4); ctx.fill();
    }
    // måne
    const mx = viewW * 0.78, my = viewH * 0.18;
    ctx.globalAlpha = 0.18; ctx.fillStyle = T.sun; ell(ctx, mx, my, 70, 70); ctx.fill();
    ctx.globalAlpha = 1; ell(ctx, mx, my, 40, 40); ctx.fill();
    ctx.fillStyle = 'rgba(200,190,150,.45)'; ell(ctx, mx - 12, my - 8, 7, 7); ctx.fill(); ell(ctx, mx + 10, my + 12, 5, 5); ctx.fill(); ell(ctx, mx + 14, my - 14, 4, 4); ctx.fill();
    return;
  }
  // sol
  ctx.fillStyle = T.sun; ctx.globalAlpha = 0.35; ell(ctx, viewW * 0.78, viewH * 0.18, 70, 70); ctx.fill();
  ctx.globalAlpha = 1; ell(ctx, viewW * 0.78, viewH * 0.18, 44, 44); ctx.fill();
}
function drawClouds(T) {
  ctx.fillStyle = T.cloud || 'rgba(255,255,255,.85)';
  const par = 0.08, sp = 420;
  const off = game.camX * par + game.t * 8;
  const i0 = Math.floor(off / sp) - 1, i1 = Math.floor((off + viewW) / sp) + 1;
  for (let i = i0; i <= i1; i++) {
    if (hash(i * 3.1) < 0.35) continue;
    const x = i * sp - off + hash(i) * 200, y = 40 + hash(i * 7.7) * viewH * 0.22, s = 0.6 + hash(i * 1.3) * 0.7;
    ell(ctx, x, y, 50 * s, 20 * s); ctx.fill();
    ell(ctx, x - 30 * s, y + 6 * s, 30 * s, 15 * s); ctx.fill();
    ell(ctx, x + 18 * s, y - 12 * s, 30 * s, 20 * s); ctx.fill();
  }
}
function ridge(par, base, amps, color, dy) {
  const off = game.camX * par;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-10, viewH + 10);
  for (let sx = -10; sx <= viewW + 20; sx += 20) {
    const u = sx + off;
    let y = base;
    for (const a of amps) y -= a[0] * Math.sin(u / a[1] + a[2]);
    ctx.lineTo(sx, y - dy * par * 0.6);
  }
  ctx.lineTo(viewW + 20, viewH + 10); ctx.closePath(); ctx.fill();
  return u => { let y = base; for (const a of amps) y -= a[0] * Math.sin(u / a[1] + a[2]); return y - dy * par * 0.6; };
}
function drawTree(type, x, y, s, T) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (type === 'acacia') {
    ctx.strokeStyle = '#7A5A33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -50); ctx.lineTo(-14, -72); ctx.moveTo(4, -50); ctx.lineTo(20, -74); ctx.stroke();
    ctx.fillStyle = '#7C9A3C'; ell(ctx, 2, -80, 46, 12); ctx.fill(); ell(ctx, -14, -84, 24, 9); ctx.fill(); ell(ctx, 18, -86, 22, 8); ctx.fill();
  } else if (type === 'nightacacia') {
    ctx.strokeStyle = '#1E2A33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -50); ctx.lineTo(-14, -72); ctx.moveTo(4, -50); ctx.lineTo(20, -74); ctx.stroke();
    ctx.fillStyle = '#1F3A3A'; ell(ctx, 2, -80, 46, 12); ctx.fill(); ell(ctx, -14, -84, 24, 9); ctx.fill(); ell(ctx, 18, -86, 22, 8); ctx.fill();
  } else if (type === 'palm') {
    ctx.strokeStyle = '#8A6238'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -40, 2, -80); ctx.stroke();
    ctx.strokeStyle = '#2E8B3E'; ctx.lineWidth = 6;
    for (const a of [-2.6, -2.0, -1.3, -0.6, 0.0]) {
      ctx.beginPath(); ctx.moveTo(2, -80);
      ctx.quadraticCurveTo(2 + Math.cos(a) * 26, -80 + Math.sin(a) * 26 - 8, 2 + Math.cos(a) * 44, -80 + Math.sin(a) * 30 + 14); ctx.stroke();
    }
    ctx.fillStyle = '#7A4E25'; ell(ctx, -2, -76, 5, 5); ctx.fill(); ell(ctx, 6, -75, 5, 5); ctx.fill();
  } else if (type === 'round') {
    ctx.fillStyle = '#7B5530'; ctx.fillRect(-4, -40, 8, 40);
    ctx.fillStyle = '#4FA845'; ell(ctx, 0, -55, 26, 26); ctx.fill(); ell(ctx, -16, -42, 16, 14); ctx.fill(); ell(ctx, 16, -42, 16, 14); ctx.fill();
    ctx.fillStyle = '#E8534A'; ell(ctx, -8, -58, 3, 3); ctx.fill(); ell(ctx, 10, -48, 3, 3); ctx.fill();
  } else {
    ctx.fillStyle = '#5B3B22'; ctx.fillRect(-4, -18, 8, 18);
    const col = type === 'pine' ? '#2F6B3C' : '#3E6E58';
    for (let i = 0; i < 3; i++) {
      const w = 34 - i * 8, yb = -14 - i * 26;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-w, yb); ctx.lineTo(0, yb - 42); ctx.lineTo(w, yb); ctx.closePath(); ctx.fill();
      if (type === 'snowpine') {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(-w * 0.45, yb - 23); ctx.lineTo(0, yb - 42); ctx.lineTo(w * 0.45, yb - 23); ctx.quadraticCurveTo(0, yb - 18, -w * 0.45, yb - 23); ctx.fill();
      }
    }
  }
  ctx.restore();
}
function drawBackground(T) {
  drawSky(T);
  drawClouds(T);
  const dy = game.camY + viewH * 0.66;
  ridge(0.12, viewH * 0.58, [[55, 240, 0.5], [30, 110, 2], [12, 47, 1]], T.far, dy);
  const midY = ridge(0.35, viewH * 0.70, [[34, 300, 1.7], [16, 120, 0.3]], T.mid, dy);
  // trær i midtlaget
  const par = 0.35, off = game.camX * par, sp = 140;
  const i0 = Math.floor(off / sp) - 1, i1 = Math.floor((off + viewW) / sp) + 1;
  for (let i = i0; i <= i1; i++) {
    if (hash(i * 5.3) < 0.45) continue;
    const u = i * sp + hash(i * 2.1) * 80;
    const sx = u - off;
    drawTree(T.tree, sx, midY(u) + 6, 0.55 + hash(i * 9.9) * 0.5, T);
  }
}

function drawGround(T, L) {
  const x0 = game.camX - 30, x1 = game.camX + viewW + 30;
  const pts = [];
  for (let x = x0; x <= x1; x += 12) pts.push(x, L.ground(x));
  const bottom = game.camY + viewH + 20;
  ctx.fillStyle = T.dirt;
  ctx.beginPath(); ctx.moveTo(x0, bottom);
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.lineTo(x1, bottom); ctx.closePath(); ctx.fill();
  // stripe i jorda
  ctx.strokeStyle = T.dirt2; ctx.lineWidth = 10; ctx.setLineDash([2, 30]); ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1] + 40); ctx.stroke();
  ctx.setLineDash([]);
  // gress/snø-topp
  ctx.strokeStyle = T.top; ctx.lineWidth = 16; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1] + 6); ctx.stroke();
  // pynt
  const sp = 70, i0 = Math.floor(x0 / sp), i1 = Math.floor(x1 / sp);
  for (let i = i0; i <= i1; i++) {
    const h = hash(i * 1.7);
    if (h < 0.45) continue;
    const x = i * sp + hash(i * 4.4) * 40, y = L.ground(x);
    if (T.deco === 'grass') {
      ctx.strokeStyle = '#9A9A32'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 16); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 20); ctx.moveTo(x, y); ctx.lineTo(x + 7, y - 15); ctx.stroke();
    } else if (T.deco === 'flower') {
      ctx.strokeStyle = '#3D8B37'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14); ctx.stroke();
      ctx.fillStyle = ['#FF6B9A', '#FFD43B', '#FFFFFF', '#B197FC'][(h * 40 | 0) % 4];
      for (let k = 0; k < 5; k++) { ell(ctx, x + Math.cos(k * 1.256) * 4, y - 16 + Math.sin(k * 1.256) * 4, 3, 3); ctx.fill(); }
      ctx.fillStyle = '#F59F00'; ell(ctx, x, y - 16, 2.2, 2.2); ctx.fill();
    } else if (T.deco === 'mushroom') {
      if (h > 0.8) {
        ctx.fillStyle = '#F1E6D0'; ctx.fillRect(x - 2.5, y - 10, 5, 10);
        ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(x, y - 10, 8, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; ell(ctx, x - 3, y - 14, 1.6, 1.6); ctx.fill(); ell(ctx, x + 3, y - 12, 1.4, 1.4); ctx.fill();
      } else {
        ctx.strokeStyle = '#2F7A2F'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 4, y - 12, x - 10, y - 14); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 12, x + 10, y - 14); ctx.stroke();
      }
    } else if (T.deco === 'fern') {
      ctx.strokeStyle = '#2B8A3E'; ctx.lineWidth = 3;
      for (const a of [-2.4, -1.9, -1.2, -0.7]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * 12, y - 18, x + Math.cos(a) * 22, y + Math.sin(a) * 10 - 8); ctx.stroke(); }
      if (h > 0.85) { ctx.fillStyle = '#FF6B9A'; ell(ctx, x + 4, y - 20, 4, 4); ctx.fill(); ctx.fillStyle = '#FFD43B'; ell(ctx, x + 4, y - 20, 1.6, 1.6); ctx.fill(); }
    } else if (T.deco === 'firefly') {
      ctx.strokeStyle = '#2F6B4A'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 14); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 16); ctx.stroke();
      if (h > 0.7) {
        const fy = y - 40 - hash(i * 7.3) * 50 + Math.sin(game.t * 2 + i) * 8, fx = x + Math.cos(game.t * 1.3 + i) * 10;
        ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(game.t * 3 + i));
        ctx.fillStyle = 'rgba(255,240,120,.35)'; ell(ctx, fx, fy, 8, 8); ctx.fill();
        ctx.fillStyle = '#FFF59D'; ell(ctx, fx, fy, 2.6, 2.6); ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (T.deco === 'snow') {
      ctx.fillStyle = 'rgba(180,205,235,.9)'; ell(ctx, x, y + 2, 14, 4); ctx.fill();
    }
  }
}

function drawObstacle(o, L) {
  if (o.dead) return;
  const gy = L.ground(o.x);
  ctx.save(); ctx.translate(o.x, gy + 4);
  const w = o.w, h = o.h;
  const ahead = !o.hit && o.x > game.p.x;
  if (o.hit) {
    ctx.globalAlpha = 0.6;
    if (o.hitT > 0) { o.hitT -= 1 / 60; ctx.rotate(Math.sin(o.hitT * 40) * 0.12 * o.hitT); }
  } else {
    // rødt, pulserende lys rundt hindringen, så den skiller seg ut fra bakken
    ctx.shadowColor = 'rgba(230,30,30,' + (0.75 + Math.sin(game.t * 8) * 0.25) + ')';
    ctx.shadowBlur = 16;
  }
  if (ahead) warnSign(0, -h - 46 + Math.sin(game.t * 6 + o.seed * 6) * 5);
  switch (o.type) {
    case 'stein':
    case 'snostein':
      ctx.fillStyle = '#868C96';
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.bezierCurveTo(-w / 2, -h * 0.9, -w * 0.2, -h * 1.05, w * 0.1, -h);
      ctx.bezierCurveTo(w * 0.45, -h * 0.95, w / 2, -h * 0.5, w / 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#AEB4BD'; ell(ctx, -w * 0.12, -h * 0.68, w * 0.18, h * 0.14, -0.3); ctx.fill();
      if (o.type === 'snostein') { ctx.fillStyle = '#fff'; ell(ctx, 0, -h * 0.92, w * 0.38, h * 0.16); ctx.fill(); }
      break;
    case 'busk':
      ctx.fillStyle = '#6E7F33'; ell(ctx, -w * 0.22, -h * 0.45, w * 0.3, h * 0.45); ctx.fill(); ell(ctx, w * 0.2, -h * 0.5, w * 0.32, h * 0.5); ctx.fill();
      ctx.fillStyle = '#8A9B44'; ell(ctx, 0, -h * 0.7, w * 0.28, h * 0.32); ctx.fill();
      ctx.strokeStyle = '#4E5A22'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = -0.3 - i * 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * w * 0.3, -h * 0.5 + Math.sin(a) * h * 0.4); ctx.lineTo(Math.cos(a) * w * 0.42, -h * 0.5 + Math.sin(a) * h * 0.56); ctx.stroke(); }
      break;
    case 'stokk':
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h, w, h, h / 2) : ctx.rect(-w / 2, -h, w, h); ctx.fill();
      ctx.strokeStyle = '#6B421E'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-w * 0.3, -h * 0.7); ctx.lineTo(w * 0.2, -h * 0.7); ctx.moveTo(-w * 0.2, -h * 0.35); ctx.lineTo(w * 0.3, -h * 0.35); ctx.stroke();
      ctx.fillStyle = '#D9B07A'; ell(ctx, w / 2 - h * 0.25, -h / 2, h * 0.32, h * 0.48); ctx.fill();
      ctx.strokeStyle = '#A9773F'; ell(ctx, w / 2 - h * 0.25, -h / 2, h * 0.17, h * 0.27); ctx.stroke();
      ctx.fillStyle = '#5FA84A'; ell(ctx, -w * 0.15, -h - 2, 7, 4); ctx.fill();
      break;
    case 'snofonn':
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(-w * 0.35, -h * 1.1, 0, -h); ctx.quadraticCurveTo(w * 0.4, -h * 1.05, w / 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#D4E4F7'; ell(ctx, w * 0.12, -h * 0.3, w * 0.3, h * 0.25); ctx.fill();
      ctx.fillStyle = '#A9C7EC'; ell(ctx, -w * 0.15, -h * 0.75, 3, 3); ctx.fill();
      break;
  }
  ctx.restore();
}

// Rød varseltrekant med «!» over hindringer som ligger foran dyret
function warnSign(x, y) {
  ctx.save();
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  ctx.translate(x, y);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(25, 18); ctx.lineTo(-25, 18); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#e03131'; ctx.stroke();
  ctx.fillStyle = '#e03131';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-3.5, -12, 7, 18, 3.5) : ctx.rect(-3.5, -12, 7, 18); ctx.fill();
  ell(ctx, 0, 11, 4, 4); ctx.fill();
  ctx.restore();
}

function drawItem(it) {
  if (it.taken) return;
  const bob = Math.sin(game.t * 3 + it.b) * 5;
  const s = it.kind === 'star' ? 50 : 44;
  ctx.fillStyle = it.kind === 'star' ? 'rgba(255,230,100,.45)' : 'rgba(255,255,255,.45)';
  ell(ctx, it.x, it.y + bob, s * 0.55 + Math.sin(game.t * 5 + it.b) * 3, s * 0.55 + Math.sin(game.t * 5 + it.b) * 3); ctx.fill();
  ctx.drawImage(emoji(it.e), it.x - s / 2, it.y - s / 2 + bob, s, s);
}

function drawPad(pad, L) {
  const gy = L.ground(pad.x);
  const sl = (L.ground(pad.x + 3) - L.ground(pad.x - 3)) / 6;
  ctx.save(); ctx.translate(pad.x, gy + 2); ctx.rotate(Math.atan(sl));
  ctx.fillStyle = pad.used ? 'rgba(255,255,255,.5)' : '#ffffff';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-55, -9, 110, 14, 7) : ctx.rect(-55, -9, 110, 14); ctx.fill();
  const cols = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'];
  ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 5; i++) {
    const k = (i + Math.floor(game.t * 10)) % cols.length;
    ctx.strokeStyle = pad.used ? '#ccc' : cols[k];
    const x = -40 + i * 20;
    ctx.beginPath(); ctx.moveTo(x - 4, -8); ctx.lineTo(x + 4, -2); ctx.lineTo(x - 4, 4); ctx.stroke();
  }
  ctx.restore();
}

function drawFinish(L) {
  const x = L.len, gy = L.ground(x);
  const last = game.leg === game.legs.length - 1;
  ctx.save(); ctx.translate(x, gy);
  // stolper
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-70, -200, 10, 200); ctx.fillRect(60, -200, 10, 200);
  ctx.fillStyle = '#e03131'; for (let i = 0; i < 5; i++) { ctx.fillRect(-70, -200 + i * 40, 10, 20); ctx.fillRect(60, -200 + i * 40, 10, 20); }
  // banner
  if (last) {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) { ctx.fillStyle = (i + r) % 2 ? '#222' : '#fff'; ctx.fillRect(-70 + i * 10, -215 + r * 10, 10, 10); }
  }
  ctx.fillStyle = last ? '#ffd43b' : '#ff922b';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-80, -262, 160, 46, 14) : ctx.rect(-80, -262, 160, 46); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 30px ' + fontFam; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(last ? 'MÅL' : 'BYTT!', 0, -238);
  // målstrek
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-4, -6, 8, 12);
  ctx.restore();
  // neste dyr venter
  if (!last) {
    const N = game.legs[game.leg + 1];
    const nx = x + 430;
    const happy = game.state === 'finishing';
    const hop = happy ? Math.abs(Math.sin(game.t * 9)) * 30 : Math.abs(Math.sin(game.t * 3)) * 4;
    ctx.save(); ctx.translate(nx, L.ground(nx) - hop); ctx.scale(N.size, N.size);
    drawAnimal(ctx, N.id, 0, { run: false, air: false, t: game.t });
    ctx.restore();
  }
}

function drawPlayer(p, A) {
  const st = game.state;
  const run = (st === 'running' || st === 'finishing') && p.vx > 30;
  const o = { run, air: !p.grounded, t: game.t, slide: A.power === 'slide' && p.active > 0 };
  // aura
  if (p.active > 0 && A.power === 'smash') {
    const r = 80 + Math.sin(game.t * 20) * 6;
    const g = ctx.createRadialGradient(p.x, p.y - 50, 10, p.x, p.y - 50, r);
    g.addColorStop(0, 'rgba(255,120,40,.45)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ell(ctx, p.x, p.y - 50, r, r); ctx.fill();
  }
  if (p.boost > 0 || p.active > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const yy = p.y - 15 - i * 15 - Math.sin(game.t * 30 + i) * 3, len = 40 + ((game.t * 900 + i * 50) % 60);
      ctx.beginPath(); ctx.moveTo(p.x - A.hitW * 0.6, yy); ctx.lineTo(p.x - A.hitW * 0.6 - len, yy); ctx.stroke();
    }
  }
  const draw = (dx, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x + dx, p.y);
    ctx.rotate(p.angle * 0.8 + (p.stumble > 0 ? -Math.sin(p.stumble * 12) * 0.25 : 0));
    ctx.scale(A.size, A.size);
    drawAnimal(ctx, A.id, p.ph, o);
    ctx.restore();
  };
  if (A.power === 'turbo' && p.active > 0) { draw(-60, 0.18); draw(-30, 0.3); }
  const blink = p.invuln > 0 && Math.floor(game.t * 14) % 2 === 0;
  const sneaking = A.power === 'sneak' && p.active > 0;
  if (sneaking && Math.random() < 0.5) game.particles.push({ x: p.x - 30 + Math.random() * 60, y: p.y - Math.random() * 60, vx: -60, vy: -30, life: 0.5, max: 0.5, r: 2 + Math.random() * 2, col: '#E5DBFF', g: 0, type: 'star' });
  draw(0, sneaking ? 0.4 : blink ? 0.45 : 1);
  // svimmel etter å ha truffet en hindring: stjerner som går rundt hodet
  if (p.invuln > 0) {
    const hy = p.y - A.hitH * A.size - 18, k = Math.min(1, p.invuln / 0.4);
    ctx.save(); ctx.globalAlpha = k;
    for (let i = 0; i < 3; i++) {
      const a = game.t * 7 + i * TAU / 3;
      const sx = p.x + Math.cos(a) * 40, sy = hy + Math.sin(a) * 11;
      ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 2;
      starShape(sx, sy, 13); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}
function starShape(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}

function drawParticles() {
  for (const q of game.particles) {
    const a = clamp(q.life / q.max, 0, 1);
    ctx.globalAlpha = q.type === 'puff' ? a * 0.7 : a;
    ctx.fillStyle = q.col;
    if (q.type === 'ring') {
      ctx.strokeStyle = q.col; ctx.lineWidth = 3 + a * 8;
      ell(ctx, q.x, q.y, q.r + (1 - a) * 520, q.r + (1 - a) * 380); ctx.stroke();
      continue;
    }
    if (q.type === 'chip' || q.type === 'conf') {
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
      ctx.fillRect(-q.r / 2, -q.r / 2, q.r, q.type === 'conf' ? q.r * 0.5 : q.r); ctx.restore();
    } else {
      const r = q.type === 'puff' ? q.r * (1.6 - a * 0.6) : q.r;
      ell(ctx, q.x, q.y, r, r); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

let fontFam = 'sans-serif';
function drawText(text, x, y, size, color, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = '900 ' + size + 'px ' + fontFam; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.18; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
}

function render() {
  const L = game.level, p = game.p, A = game.legs[game.leg];
  const T = THEMES[A.theme];
  ctx.setTransform(DPR * scale, 0, 0, DPR * scale, 0, 0);
  drawBackground(T);
  // verden
  ctx.save();
  let sx = 0, sy = 0;
  if (game.shake > 0) { sx = (Math.random() - 0.5) * 12; sy = (Math.random() - 0.5) * 12; }
  ctx.translate(-game.camX + sx, -game.camY + sy);
  drawGround(T, L);
  const x0 = game.camX - 150, x1 = game.camX + viewW + 150;
  for (const pad of L.pads) if (pad.x > x0 && pad.x < x1) drawPad(pad, L);
  if (L.len > x0 - 200 && L.len < x1 + 200) drawFinish(L);
  for (const o of L.obstacles) if (o.x > x0 && o.x < x1) drawObstacle(o, L);
  for (const it of L.items) if (it.x > x0 && it.x < x1) drawItem(it);
  drawPlayer(p, A);
  drawParticles();
  for (const f of game.floats) drawText(f.text, f.x, f.y, f.size, f.color, clamp(f.life / f.max * 2, 0, 1));
  ctx.restore();
  // rød kant rundt skjermen rett etter at dyret traff en hindring
  if (game.hurt > 0) {
    const a = Math.min(1, game.hurt / 0.7) * 0.8;
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.25, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.7);
    g.addColorStop(0, 'rgba(224,49,49,0)'); g.addColorStop(1, 'rgba(224,49,49,' + a + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  }
  // nedtelling
  if (game.state === 'countdown') {
    const n = Math.ceil(game.countdown);
    const fr = game.countdown - Math.floor(game.countdown);
    drawText(String(n), viewW / 2, viewH * 0.4, 110 + fr * 40, '#ff7b2e', 1);
  }
}

// ---------- Meny-animasjoner ----------
function renderPreview(cv, ids, running) {
  const c = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  // hvert dyr får plass etter hvor langt det er (kattedyr har lang hale)
  const widths = ids.map(id => (DEFS[id].long ? 215 : 150) * DEFS[id].size);
  const total = widths.reduce((x, y) => x + y, 0);
  const unit = Math.min(w / total, h / 130);
  let cx = (w - total * unit) / 2;
  ids.forEach((id, i) => {
    const A = DEFS[id];
    const mid = cx + widths[i] * unit * (A.long ? 0.56 : 0.5);
    cx += widths[i] * unit;
    c.setTransform(unit, 0, 0, unit, mid, h - 12 * unit);
    c.fillStyle = 'rgba(0,0,0,.08)'; ell(c, 0, 4, 60, 8); c.fill();
    c.scale(A.size * 0.95, A.size * 0.95);
    drawAnimal(c, id, game.t * 9 + i, { run: running, air: false, t: game.t + i, slide: false });
  });
}

// ---------- Hovedløkke ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  if (game.p) { render(); updateHud(); }
  if (game.state === 'menu') {
    for (const T of TRACKS) renderPreview($('parade-' + T.id), T.legs.map(l => l.id), true);
    renderPreview($('parade-egen'), pickIds.length ? pickIds : ['kanin', 'love', 'pingvin'], !!pickIds.length);
  }
  if (game.state === 'intro') renderPreview($('introAnimal'), [game.legs[game.leg].id], true);
  requestAnimationFrame(frame);
}

// ---------- Kontroller ----------
function onPress(e) {
  if (game.state === 'running') { e.preventDefault(); jump(); }
}
canvas.addEventListener('pointerdown', onPress);
ui.ability.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); useAbility(); });
ui.jumpBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  ui.jumpBtn.classList.add('down'); setTimeout(() => ui.jumpBtn.classList.remove('down'), 120);
  jump();
});
$('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pauseGame(); });
for (const T of TRACKS) $('track-' + T.id).addEventListener('click', () => startGame(T.id));
$('track-egen').addEventListener('click', () => { Snd.init(); showPick(); });
$('pickGo').addEventListener('click', startCustom);
$('pickBack').addEventListener('click', showMenu);
$('goBtn').addEventListener('click', beginLeg);
$('resumeBtn').addEventListener('click', resumeGame);
$('quitBtn').addEventListener('click', showMenu);
$('againBtn').addEventListener('click', () => startGame());
$('menuBtn').addEventListener('click', showMenu);
$('muteBtn').addEventListener('click', () => { Snd.init(); Snd.setMuted(!Snd.muted); if (Snd.muted) Voice.stop(); updateMuteBtn(); });
$('voiceBtn').addEventListener('click', () => { Voice.on = !Voice.on; store.set('voice', Voice.on); if (!Voice.on) Voice.stop(); updateVoiceBtn(); });
// Første trykk: start lyden (AudioContext og iOS-avspilling), og les menyen hvis ingen knapp ble trykket.
document.addEventListener('pointerdown', function first(e) {
  document.removeEventListener('pointerdown', first, true);
  Snd.init();
  if (game.state === 'menu' && !(e.target.closest && e.target.closest('button, a'))) Voice.say(SAY.menu);
}, true);
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key;
  if (k === ' ' || k === 'ArrowUp' || k === 'w') { e.preventDefault(); if (game.state === 'running') jump(); else if (game.state === 'intro') beginLeg(); else if (game.state === 'menu') startGame(game.track.id); }
  else if (k === 'ArrowRight' || k === 'Shift' || k === 'x' || k === 'Enter') { if (game.state === 'running') useAbility(); else if (game.state === 'intro') beginLeg(); }
  else if (k === 'p' || k === 'Escape') { if (game.state === 'paused') resumeGame(); else pauseGame(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); Voice.stop(); } });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------- Oppstart ----------
fontFam = getComputedStyle(document.body).fontFamily || 'sans-serif';
resize();
makeThumbs();
Voice.init();
showMenu();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// for testing
window.DyreLop = { game, ANIMALS, DEFS, TRACKS, trackLegs, drawAnimal, jump, useAbility, update, render, startGame, beginLeg, buildLevel, updateHud, pauseGame, resumeGame, Snd, Voice, Clips, voiceKey, speechText, SAY };
})();
