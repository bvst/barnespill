'use strict';
/* Ramakien – tegninger (SVG). Figurene står med føttene i (0,0) og er ca. 330 høye.
   Stilen er enkel og inspirert av thai khon-dans: spisse gullkroner, gullbrystplater og sterke farger. */
var RK = window.RK = window.RK || {};
(function () {
const GOLD = '#F5C242', GOLD2 = '#D99A1E', RED = '#D6333F', INK = '#3a2430';

function eyes(x, y, mood, big, col) {
  const r = big ? 7 : 4.5;
  let s = '';
  for (const dx of [-14, 14]) {
    const ex = x + dx * (big ? 1.25 : 1);
    if (mood === 'happy') s += `<path d="M${ex - 7} ${y + 2} Q${ex} ${y - 6} ${ex + 7} ${y + 2}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    else {
      if (big) s += `<circle cx="${ex}" cy="${y}" r="${r + 5}" fill="#fff"/>`;
      s += `<ellipse cx="${ex}" cy="${y}" rx="${r}" ry="${r * (mood === 'scared' ? 1.4 : 1.15)}" fill="${col || INK}"/><circle cx="${ex + 1.5}" cy="${y - 2}" r="1.6" fill="#fff"/>`;
    }
    // øyenbryn
    const tilt = mood === 'angry' ? (dx < 0 ? 5 : -5) : mood === 'sad' || mood === 'scared' ? (dx < 0 ? -4 : 4) : 0;
    s += `<path d="M${ex - 9} ${y - 13 - tilt} L${ex + 9} ${y - 13 + tilt}" stroke="${INK}" stroke-width="${big ? 5 : 3}" stroke-linecap="round"/>`;
  }
  return s;
}
function mouth(x, y, mood, fangs) {
  let s;
  if (mood === 'sad') s = `<path d="M${x - 9} ${y + 4} Q${x} ${y - 4} ${x + 9} ${y + 4}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  else if (mood === 'scared') s = `<ellipse cx="${x}" cy="${y + 1}" rx="6" ry="8" fill="${INK}"/>`;
  else if (mood === 'angry' && !fangs) s = `<path d="M${x - 9} ${y + 2} L${x + 9} ${y + 2}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else s = `<path d="M${x - 10} ${y - 2} Q${x} ${y + 9} ${x + 10} ${y - 2}" stroke="${INK}" stroke-width="3" fill="${fangs ? '#7a1f2b' : 'none'}" stroke-linecap="round"/>`;
  if (fangs) s += `<path d="M${x - 9} ${y} l4 10 l3 -9 Z M${x + 9} ${y} l-4 10 l-3 -9 Z" fill="#fff"/>`;
  return s;
}
function chada(x, y, h, w) {
  // spiss thai krone (chada)
  const t = y - h;
  return `<g><path d="M${x - w} ${y} Q${x - w * 0.9} ${y - h * 0.4} ${x - w * 0.35} ${y - h * 0.62} L${x} ${t} L${x + w * 0.35} ${y - h * 0.62} Q${x + w * 0.9} ${y - h * 0.4} ${x + w} ${y} Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/>
    <path d="M${x - w * 0.8} ${y - h * 0.22} L${x + w * 0.8} ${y - h * 0.22} M${x - w * 0.55} ${y - h * 0.45} L${x + w * 0.55} ${y - h * 0.45}" stroke="${GOLD2}" stroke-width="4"/>
    <circle cx="${x}" cy="${y - h * 0.12}" r="6" fill="${RED}"/><circle cx="${x}" cy="${y - h * 0.34}" r="4.5" fill="#3fb5a6"/>
    <path d="M${x - w - 6} ${y + 6} q-10 22 4 36 M${x + w + 6} ${y + 6} q10 22 -4 36" stroke="${GOLD}" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
}
function body(o) {
  // o: skin, top, pants, female, belt
  const sk = o.skin, top = o.top, pa = o.pants;
  let s = '';
  // bein / skjørt
  if (o.female) {
    s += `<path d="M-42 -118 L-50 0 L50 0 L42 -118 Z" fill="${pa}"/><path d="M-46 -60 L46 -60" stroke="${GOLD}" stroke-width="5"/>`;
    s += `<path d="M-6 -118 L-10 0 M10 -118 L14 0" stroke="rgba(0,0,0,.12)" stroke-width="4"/>`;
    s += `<ellipse cx="-20" cy="2" rx="16" ry="7" fill="${sk}"/><ellipse cx="22" cy="2" rx="16" ry="7" fill="${sk}"/>`;
  } else {
    s += `<rect x="-38" y="-118" width="34" height="78" rx="12" fill="${pa}"/><rect x="4" y="-118" width="34" height="78" rx="12" fill="${pa}"/>`;
    s += `<rect x="-34" y="-44" width="24" height="40" rx="9" fill="${sk}"/><rect x="10" y="-44" width="24" height="40" rx="9" fill="${sk}"/>`;
    s += `<path d="M-40 -44 h34 M4 -44 h34" stroke="${GOLD}" stroke-width="5"/>`;
    s += `<ellipse cx="-24" cy="-2" rx="18" ry="8" fill="${sk}"/><ellipse cx="24" cy="-2" rx="18" ry="8" fill="${sk}"/>`;
  }
  // overkropp
  s += `<path d="M-44 -205 Q-50 -150 -40 -112 L40 -112 Q50 -150 44 -205 Q0 -222 -44 -205 Z" fill="${top}"/>`;
  s += `<path d="M-44 -118 L44 -118" stroke="${GOLD}" stroke-width="10"/><circle cx="0" cy="-118" r="9" fill="${RED}" stroke="${GOLD}" stroke-width="3"/>`;
  if (o.female) s += `<path d="M-44 -200 L40 -150 L44 -172 L-30 -210 Z" fill="${o.sash || RED}"/>`;
  else s += `<path d="M-30 -205 Q0 -168 30 -205 Q0 -186 -30 -205 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/><path d="M-40 -150 L40 -180" stroke="${GOLD}" stroke-width="6"/>`;
  // hals
  s += `<rect x="-11" y="-228" width="22" height="26" fill="${sk}"/>`;
  s += `<path d="M-34 -210 Q0 -190 34 -210" stroke="${GOLD}" stroke-width="8" fill="none"/>`;
  return s;
}
function arm(sk, side, angle, extra) {
  // side -1 venstre, 1 høyre. angle i grader (0 = rett ned)
  const x = side * 46;
  return `<g transform="translate(${x} -196) rotate(${-side * angle})"><rect x="-11" y="-4" width="22" height="92" rx="11" fill="${sk}"/><rect x="-13" y="48" width="26" height="8" rx="3" fill="${GOLD}"/><circle cx="0" cy="92" r="13" fill="${sk}"/>${extra || ''}</g>`;
}
function bow() {
  return `<g transform="translate(0 92)"><path d="M-6 -110 Q52 0 -6 110" stroke="#8b4a1f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-6 -110 L-6 110" stroke="#f3eada" stroke-width="2"/><circle cx="-6" cy="-110" r="5" fill="${GOLD}"/><circle cx="-6" cy="110" r="5" fill="${GOLD}"/></g>`;
}
function head(sk, mood, opt) {
  opt = opt || {};
  let s = `<g transform="translate(0 -262)">`;
  s += `<ellipse cx="-38" cy="4" rx="8" ry="12" fill="${sk}"/><ellipse cx="38" cy="4" rx="8" ry="12" fill="${sk}"/>`;
  s += `<path d="M-38 10 l0 18 M38 10 l0 18" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/><circle cx="-38" cy="30" r="5" fill="${RED}"/><circle cx="38" cy="30" r="5" fill="${RED}"/>`;
  s += `<ellipse cx="0" cy="0" rx="38" ry="42" fill="${sk}"/>`;
  if (opt.blush) s += `<ellipse cx="-22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".45"/><ellipse cx="22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".45"/>`;
  if (opt.beard) s += `<path d="M-30 14 Q-26 66 0 74 Q26 66 30 14 Q0 30 -30 14 Z" fill="${opt.beard}"/>`;
  s += eyes(0, -4, mood, opt.big, opt.eyeCol);
  s += mouth(0, opt.beard ? 22 : 20, mood, opt.fangs);
  if (opt.crown === 'chada') s += chada(0, -30, 118, 40);
  else if (opt.crown === 'small') s += `<path d="M-34 -26 Q0 -56 34 -26 L26 -58 L14 -46 L0 -74 L-14 -46 L-26 -58 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/><circle cx="0" cy="-44" r="5" fill="${RED}"/><path d="M-36 -26 Q0 -44 36 -26" stroke="#2b2140" stroke-width="10" fill="none"/>`;
  else if (opt.crown === 'king') s += chada(0, -30, 140, 44) + `<rect x="-44" y="-36" width="88" height="12" rx="5" fill="${GOLD2}"/>`;
  else if (opt.crown === 'yak') s += chada(0, -30, 120, 44) + `<path d="M-44 -30 L-66 -70 L-36 -46 Z M44 -30 L66 -70 L36 -46 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/>`;
  else if (opt.crown === 'band') s += `<path d="M-38 -22 Q0 -46 38 -22" stroke="${GOLD}" stroke-width="12" fill="none"/><circle cx="0" cy="-38" r="8" fill="${RED}"/>`;
  else if (opt.crown === 'hermit') s += `<path d="M-40 -18 Q-30 -110 0 -120 Q30 -110 40 -18 Z" fill="#e9a33b"/><g fill="#5a3412">${[[-20, -40], [10, -60], [-8, -90], [22, -34], [-26, -70], [6, -34]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="6" ry="4"/>`).join('')}</g><path d="M-42 -18 Q0 -34 42 -18" stroke="#c9852a" stroke-width="8" fill="none"/>`;
  s += `</g>`;
  return s;
}

function person(o, mood) {
  let s = '';
  if (o.cape) s += `<path d="M-50 -210 Q-80 -100 -66 -10 L66 -10 Q80 -100 50 -210 Z" fill="${o.cape}"/>`;
  s += arm(o.skin, -1, o.armL || 10);
  s += body(o);
  s += arm(o.skin, 1, o.armR || 10, o.bow ? bow() : o.staff ? `<rect x="-5" y="-120" width="10" height="320" rx="5" fill="#8b5a2b"/>` : '');
  s += head(o.skin, mood, o);
  return s;
}

const PEOPLE = {
  ram:   { skin: '#3f9d57', top: '#2f7a46', pants: '#e2a531', crown: 'chada', bow: true, armR: 14 },
  lak:   { skin: '#eab64a', top: '#c3443c', pants: '#2f7a46', crown: 'chada' },
  sida:  { skin: '#f4d2ae', top: '#e85a77', pants: '#b8326a', sash: '#f6a6b9', female: true, crown: 'small', blush: true },
  king:  { skin: '#f0c9a0', top: '#7d4cc2', pants: '#d6333f', crown: 'king', beard: '#e8e2d6', cape: '#5b2f95' },
  queen: { skin: '#f2cfa8', top: '#3e6fd1', pants: '#7d4cc2', sash: '#f5c242', female: true, crown: 'small' },
  hermit: { skin: '#e8bd94', top: '#a0612e', pants: '#a0612e', crown: 'hermit', beard: '#f3f0ea', staff: true, armR: 6 },
  samma: { skin: '#9b6fd6', top: '#4b2d7f', pants: '#d6333f', sash: '#f5c242', female: true, crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a' },
  phiphek: { skin: '#58b368', top: '#e2a531', pants: '#2b5fae', crown: 'yak', big: true, eyeCol: '#3a2430' },
  benyakai: { skin: '#8fd19a', top: '#e85a77', pants: '#7d4cc2', sash: '#f5c242', female: true, crown: 'small', blush: true },
  kumphakan: { skin: '#3f9d57', top: '#7a3a2a', pants: '#b8262f', fangs: true, big: true, eyeCol: '#c0283a', crown: 'band' },
  inthorachit: { skin: '#3f9d57', top: '#2b2140', pants: '#d6333f', crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a', bow: true, armR: 14 },
  indra: { skin: '#58b368', top: '#f5c242', pants: '#e85a77', crown: 'chada', bow: true, armR: 14 },
  maiyarap: { skin: '#b79be8', top: '#4b2d7f', pants: '#2b2140', crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a' },
  phisuea: { skin: '#4a9fb0', top: '#2b5fae', pants: '#1f4a7a', sash: '#9ad8ff', female: true, crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a' },
  prot: { skin: '#d6453f', top: '#e2a531', pants: '#2b5fae', crown: 'chada' },
  marit: { skin: '#5b8bd9', top: '#7a3a2a', pants: '#2b2140', crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a' },
};

function totsakan(mood) {
  const sk = '#2e8a6a';
  let s = '';
  // tjue armer: ti på hver side i en vifte bak kroppen
  for (let i = 0; i < 10; i++) {
    for (const side of [-1, 1]) {
      const a = 20 + i * 13;
      s += `<g transform="translate(${side * 40} -190) rotate(${-side * a})"><rect x="-10" y="0" width="20" height="${100 - i * 2}" rx="10" fill="${i % 2 ? '#277a5d' : sk}"/><rect x="-12" y="${54 - i}" width="24" height="7" rx="3" fill="${GOLD}"/><circle cx="0" cy="${100 - i * 2}" r="11" fill="${sk}"/></g>`;
    }
  }
  s += body({ skin: sk, top: '#b8262f', pants: '#3a2a6a' });
  // ti ansikter: ett stort nederst, så 4, 3 og 2 oppover
  const faces = [[0, -262, 1]];
  [-80, -27, 27, 80].forEach((x) => faces.push([x, -326, 0.5]));
  [-54, 0, 54].forEach((x) => faces.push([x, -378, 0.48]));
  [-27, 27].forEach((x) => faces.push([x, -428, 0.46]));
  s += chada(0, -446, 110, 34);
  s += `<path d="M-112 -300 Q0 -330 112 -300 L74 -452 L-74 -452 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/>`;
  faces.slice().reverse().forEach(([x, y, k], ri) => {
    const i = faces.length - 1 - ri;
    s += `<g class="face" data-i="${i}" transform="translate(${x} ${y}) scale(${k})"><circle r="${k < 1 ? 54 : 46}" fill="transparent"/>`;
    s += `<ellipse cx="0" cy="0" rx="42" ry="44" fill="${sk}" stroke="#1f5e47" stroke-width="${k < 1 ? 4 : 2}"/>`;
    s += eyes(0, -4, i === 0 ? mood : 'angry', true, '#c0283a');
    s += mouth(0, 20, 'angry', true);
    s += `<path d="M-40 -26 Q0 -50 40 -26" stroke="${GOLD}" stroke-width="${k < 1 ? 10 : 7}" fill="none"/>`;
    if (k < 1) s += `<g class="num" opacity="0"><circle cx="0" cy="0" r="40" fill="#fff" stroke="${GOLD2}" stroke-width="6"/><text x="0" y="16" text-anchor="middle" font-size="46" font-weight="800" fill="${INK}">${i + 1}</text></g>`;
    else s += `<g class="num" opacity="0"><circle cx="0" cy="62" r="22" fill="#fff" stroke="${GOLD2}" stroke-width="4"/><text x="0" y="72" text-anchor="middle" font-size="26" font-weight="800" fill="${INK}">1</text></g>`;
    s += `</g>`;
  });
  return s;
}

function deer() {
  let s = `<g class="sparkly">`;
  const g = '#f2b632', g2 = '#c98a13';
  s += `<rect x="-70" y="-120" width="16" height="120" rx="7" fill="${g2}"/><rect x="40" y="-120" width="16" height="120" rx="7" fill="${g2}"/>`;
  s += `<rect x="-46" y="-120" width="16" height="118" rx="7" fill="${g}"/><rect x="62" y="-118" width="16" height="116" rx="7" fill="${g}"/>`;
  s += `<ellipse cx="0" cy="-140" rx="100" ry="50" fill="${g}"/>`;
  s += `<g fill="#fff6c9">${[[-50, -150], [-10, -130], [30, -155], [60, -135], [-30, -170], [10, -165]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="7"/>`).join('')}</g>`;
  s += `<path d="M-96 -160 q-26 -14 -18 -40" stroke="${g}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M60 -160 L90 -240 L120 -230 L100 -150 Z" fill="${g}"/>`;
  s += `<g transform="translate(110 -250)"><ellipse cx="0" cy="0" rx="36" ry="26" fill="${g}"/><ellipse cx="30" cy="8" rx="16" ry="12" fill="#e9a52a"/><circle cx="38" cy="4" r="5" fill="${INK}"/><circle cx="8" cy="-6" r="6" fill="${INK}"/><circle cx="10" cy="-8" r="2" fill="#fff"/>`;
  s += `<path d="M-14 -20 l-10 -26 -16 -8 M-24 -46 l10 -24 M-22 -38 l-22 -18 M2 -24 l6 -34 12 -10 M8 -58 l-8 -20" stroke="#b9770f" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cx="-28" cy="-8" rx="16" ry="8" fill="#e9a52a" transform="rotate(-30 -28 -8)"/></g>`;
  s += `</g>`;
  return s;
}

function bird(mood, c) {
  c = c || {};
  const r = c.body || '#d6333f', o = '#f08a24', bare = c.bare;
  let s = '';
  if (!bare) s += `<g class="wing back"><path d="M-10 -170 Q-170 -330 -230 -210 Q-150 -200 -60 -130 Z" fill="${c.dark || '#a8222f'}"/></g>`;
  if (!bare) s += `<path d="M-30 -60 L-90 10 L-40 -10 L-20 20 L0 -40 Z" fill="${GOLD}"/>`;
  s += `<ellipse cx="0" cy="-130" rx="80" ry="70" fill="${r}"/>`;
  s += `<path d="M-20 -60 L-24 -10 M20 -60 L24 -10" stroke="${o}" stroke-width="8"/><path d="M-36 -10 h24 M12 -10 h24" stroke="${o}" stroke-width="8" stroke-linecap="round"/>`;
  s += `<ellipse cx="10" cy="-120" rx="50" ry="40" fill="${GOLD}" opacity=".9"/>`;
  s += `<g transform="translate(50 -215)"><circle cx="0" cy="0" r="46" fill="${r}"/><path d="M30 -6 L90 10 L30 22 Z" fill="${o}"/>${eyes(4, -6, mood, false).replace(/-14/g, '-10')}`;
  s += `<path d="M-20 -40 L-10 -80 L2 -44 L14 -84 L22 -42" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/></g>`;
  if (c.crown) s += `<g transform="translate(50 -262)">${chada(0, 0, 70, 26)}</g>`;
  if (bare) s += `<path d="M-40 -150 q-50 -10 -60 30 q30 -6 50 10 Z" fill="${r}"/>`;
  else s += `<g class="wing front"><path d="M-10 -160 Q-130 -300 -200 -190 Q-120 -180 -40 -110 Z" fill="${mood === 'sad' && !c.body ? '#9e2a33' : r}" stroke="${GOLD}" stroke-width="5"/></g>`;
  return s;
}

/* Apene: samme kropp, ulik farge. Hanuman er hvit, Sukhrip rød, Pali og Ongkhot grønne, Nilaphat svart. */
const MONKEYS = {
  hanuman:     { fur: '#f7f4ee', fur2: '#e3dccd', pants: '#3b8fd6', gems: true },
  sukhrip:     { fur: '#d9503f', fur2: '#b93a2e', pants: '#2f7a46', king: true },
  pali:        { fur: '#3f9d57', fur2: '#2f7a46', pants: '#b8262f', king: true },
  ongkhot:     { fur: '#6cc07a', fur2: '#4fa35f', pants: '#7d4cc2' },
  nilaphat:    { fur: '#4a4658', fur2: '#35323f', pants: '#d6333f' },
  chomphuphan: { fur: '#e8697a', fur2: '#cf4f62', pants: '#2b5fae' },
  matchanu:    { fur: '#f7f4ee', fur2: '#e3dccd', pants: '#3b8fd6', fish: true },
};
function monkey(o, mood) {
  const w = o.fur, w2 = o.fur2;
  let s = '';
  if (o.fish) s += `<path d="M30 -70 Q130 -60 150 -150 L190 -200 L150 -190 L130 -240 L120 -170 Q100 -110 40 -100 Z" fill="#f2b632" stroke="#c98a13" stroke-width="4"/>`;
  else s += `<path d="M40 -60 Q140 -80 130 -190 Q120 -250 80 -230" stroke="${w}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  s += body({ skin: w, top: w2, pants: o.pants });
  s += arm(w, -1, 30) + arm(w, 1, 30);
  s += `<g transform="translate(0 -262)"><ellipse cx="-40" cy="0" rx="14" ry="16" fill="${w}"/><ellipse cx="40" cy="0" rx="14" ry="16" fill="${w}"/><ellipse cx="0" cy="0" rx="40" ry="42" fill="${w}"/>`;
  s += `<ellipse cx="0" cy="14" rx="26" ry="20" fill="#f3c6c0"/>${eyes(0, -10, mood === 'calm' ? 'happy' : mood)}`;
  if (mood === 'sad') s += `<path d="M-10 22 Q0 14 10 22" stroke="${INK}" stroke-width="3" fill="none"/>`;
  else if (mood === 'scared') s += `<ellipse cx="0" cy="20" rx="6" ry="7" fill="${INK}"/>`;
  else if (mood === 'angry') s += `<path d="M-12 20 L12 20" stroke="${INK}" stroke-width="3"/><path d="M-9 20 l3 7 l3 -7 Z M9 20 l-3 7 l-3 -7 Z" fill="#fff"/>`;
  else s += `<path d="M-12 16 Q0 28 12 16" stroke="${INK}" stroke-width="3" fill="none"/>`;
  if (o.gems) s += `<g fill="#9ad8ff">${[[-20, -24], [20, -24], [0, -32]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.5"/>`).join('')}</g>`;
  if (o.king) s += chada(0, -30, 100, 36);
  else s += `<path d="M-34 -28 Q0 -58 34 -28 L22 -64 L0 -50 L-22 -64 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/>`;
  s += `</g>`;
  return s;
}

/* Havfruen Suphannamatcha: gullhale som en fisk. */
function mermaid(mood) {
  const sk = '#f4d2ae', g = '#f2b632', g2 = '#c98a13';
  let s = `<path d="M-40 -120 Q-70 -40 -10 -10 Q50 20 110 -20 L170 10 L160 -50 L190 -100 L120 -70 Q70 -50 40 -120 Z" fill="${g}" stroke="${g2}" stroke-width="4"/>`;
  s += `<g fill="none" stroke="${g2}" stroke-width="4">${[[-20, -80], [10, -50], [40, -40], [-30, -50], [70, -40]].map(([a, b]) => `<path d="M${a - 12} ${b} q12 12 24 0"/>`).join('')}</g>`;
  s += arm(sk, -1, 24);
  s += `<path d="M-44 -205 Q-50 -150 -40 -112 L40 -112 Q50 -150 44 -205 Q0 -222 -44 -205 Z" fill="#3fb5a6"/><path d="M-44 -118 L44 -118" stroke="${GOLD}" stroke-width="10"/>`;
  s += `<rect x="-11" y="-228" width="22" height="26" fill="${sk}"/><path d="M-34 -210 Q0 -190 34 -210" stroke="${GOLD}" stroke-width="8" fill="none"/>`;
  s += arm(sk, 1, 24);
  s += head(sk, mood, { crown: 'small', blush: true });
  return s;
}
function fish(col) {
  return `<g><path d="M-50 0 Q0 -40 50 0 Q0 40 -50 0 Z" fill="${col || '#ff9a4a'}"/><path d="M-44 0 L-84 -28 L-74 0 L-84 28 Z" fill="${col || '#ff9a4a'}"/><circle cx="26" cy="-6" r="6" fill="#fff"/><circle cx="28" cy="-6" r="3" fill="${INK}"/><path d="M0 -20 Q10 0 0 20" stroke="rgba(0,0,0,.2)" stroke-width="4" fill="none"/></g>`;
}
function stone() {
  return `<g><circle cx="0" cy="-45" r="85" fill="transparent"/><path d="M-70 0 Q-90 -50 -40 -80 Q10 -110 60 -70 Q100 -30 70 0 Z" fill="#9aa0ad" stroke="#6f7582" stroke-width="5"/><path d="M-30 -60 q20 -14 44 -4 M10 -30 q20 -6 34 8" stroke="#c9ced8" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
}
function buffalo(mood) {
  const c = '#5a4a52';
  let s = `<rect x="-90" y="-110" width="26" height="110" rx="10" fill="#463840"/><rect x="50" y="-110" width="26" height="110" rx="10" fill="#463840"/><rect x="-60" y="-110" width="26" height="110" rx="10" fill="${c}"/><rect x="80" y="-110" width="26" height="110" rx="10" fill="${c}"/>`;
  s += `<ellipse cx="0" cy="-150" rx="130" ry="70" fill="${c}"/><path d="M-126 -170 q-30 20 -20 60" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  s += `<g transform="translate(130 -200)"><path d="M-30 -30 Q-80 -90 -20 -120 M30 -30 Q80 -90 20 -120" stroke="#e8e2d6" stroke-width="16" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="56" ry="50" fill="${c}"/><ellipse cx="6" cy="26" rx="34" ry="22" fill="#7a6870"/><circle cx="-6" cy="26" r="5" fill="${INK}"/><circle cx="18" cy="26" r="5" fill="${INK}"/>${eyes(4, -10, mood === 'calm' ? 'angry' : mood, true, '#c0283a')}<circle cx="6" cy="44" r="9" fill="none" stroke="${GOLD}" stroke-width="4"/></g>`;
  return s;
}
function snake() {
  return `<g><circle cx="0" cy="-60" r="90" fill="transparent"/><path d="M-80 -10 Q-40 -60 0 -20 Q40 20 70 -30 Q90 -80 50 -120" stroke="#3aa257" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M-80 -10 Q-40 -60 0 -20 Q40 20 70 -30 Q90 -80 50 -120" stroke="#8fe08a" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="14 18"/>
    <ellipse cx="46" cy="-128" rx="30" ry="22" fill="#3aa257"/><circle cx="36" cy="-134" r="6" fill="#fff"/><circle cx="56" cy="-134" r="6" fill="#fff"/><circle cx="36" cy="-134" r="3" fill="${RED}"/><circle cx="56" cy="-134" r="3" fill="${RED}"/><path d="M46 -108 v18 l-6 8 M46 -90 l6 8" stroke="${RED}" stroke-width="4" fill="none"/><path d="M26 -146 L46 -170 L66 -146 Z" fill="${GOLD}"/></g>`;
}
/* Den hvite elefanten Erawan. I eventyret har den trettitre hoder; her tegner vi tre. */
function elephant() {
  const w = '#f4f1ea', w2 = '#d8d2c6';
  let s = `<rect x="-120" y="-130" width="50" height="130" rx="18" fill="${w2}"/><rect x="60" y="-130" width="50" height="130" rx="18" fill="${w2}"/><rect x="-70" y="-130" width="50" height="130" rx="18" fill="${w}"/><rect x="110" y="-130" width="50" height="130" rx="18" fill="${w}"/>`;
  s += `<ellipse cx="10" cy="-200" rx="170" ry="110" fill="${w}"/><path d="M-90 -290 L110 -290 L130 -170 L-110 -170 Z" fill="${RED}" stroke="${GOLD}" stroke-width="8"/>`;
  const hd = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-50" cy="0" rx="40" ry="56" fill="${w2}"/><ellipse cx="50" cy="0" rx="40" ry="56" fill="${w2}"/><ellipse cx="0" cy="0" rx="62" ry="66" fill="${w}"/><path d="M0 30 Q-6 110 26 130" stroke="${w}" stroke-width="30" fill="none" stroke-linecap="round"/><path d="M-26 40 q-10 40 -30 50 M26 40 q10 40 30 50" stroke="#fff8dc" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="-22" cy="-6" r="7" fill="${INK}"/><circle cx="22" cy="-6" r="7" fill="${INK}"/><path d="M-40 -50 Q0 -80 40 -50 L0 -24 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/></g>`;
  s += hd(110, -330, 0.75) + hd(250, -330, 0.75) + hd(180, -260, 1);
  return s;
}
function heartbox(open) {
  return `<g class="sparkly"><circle cx="0" cy="-50" r="100" fill="transparent"/><rect x="-60" y="-70" width="120" height="70" rx="10" fill="#8b4a1f" stroke="${GOLD}" stroke-width="7"/><path d="M-66 -70 Q0 -130 66 -70 Z" fill="#a35a28" stroke="${GOLD}" stroke-width="7"/><rect x="-12" y="-82" width="24" height="28" rx="5" fill="${GOLD}"/>
    <path d="M0 -14 C-40 -44 -22 -62 0 -44 C22 -62 40 -44 0 -14 Z" fill="${RED}"/></g>`;
}
function lotus() {
  return `<g><circle cx="0" cy="-40" r="80" fill="transparent"/><ellipse cx="0" cy="0" rx="80" ry="18" fill="#3f8a5a"/>${[-50, -25, 0, 25, 50].map((a) => `<path d="M0 0 Q-22 -50 0 -90 Q22 -50 0 0 Z" fill="${a === 0 ? '#ff9ab8' : '#ffb8cf'}" stroke="#e86a94" stroke-width="3" transform="rotate(${a})"/>`).join('')}<circle cx="0" cy="-18" r="10" fill="${GOLD}"/></g>`;
}
function flame() {
  return `<g class="flame"><circle cx="0" cy="-60" r="80" fill="transparent"/><path d="M0 0 Q-70 -30 -40 -100 Q-30 -70 -14 -84 Q-30 -140 10 -180 Q10 -130 40 -110 Q70 -70 40 -20 Q30 0 0 0 Z" fill="#ff7a2a"/><path d="M0 -4 Q-36 -26 -18 -70 Q-6 -50 4 -90 Q30 -60 22 -22 Q16 -4 0 -4 Z" fill="#ffd23f"/></g>`;
}
function herb() {
  return `<g class="sparkly"><circle cx="0" cy="-60" r="90" fill="transparent"/><path d="M0 0 V-90" stroke="#2f8a4a" stroke-width="9"/>${[[-1, -30], [1, -50], [-1, -70], [1, -90]].map(([d, y]) => `<path d="M0 ${y} q${d * 46} -30 ${d * 60} 4 q${-d * 30} 14 ${-d * 60} -4 Z" fill="#4cbb68"/>`).join('')}<circle cx="0" cy="-104" r="16" fill="#fff6a8" stroke="${GOLD}" stroke-width="5"/><circle cx="-30" cy="-120" r="5" fill="#fff"/><circle cx="34" cy="-80" r="5" fill="#fff"/></g>`;
}
function sun() {
  return `<g><circle cx="0" cy="-90" r="150" fill="transparent"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -200 L-14 -168 L14 -168 Z" fill="${GOLD}" transform="rotate(${i * 30} 0 -90)"/>`).join('')}<circle cx="0" cy="-90" r="76" fill="#ffd23f" stroke="${GOLD2}" stroke-width="6"/>${eyes(0, -98, 'happy')}<path d="M-14 -72 Q0 -58 14 -72" stroke="${INK}" stroke-width="3.5" fill="none"/></g>`;
}
function star() { return `<g class="sparkly"><circle cx="0" cy="-40" r="80" fill="transparent"/><path d="M0 -90 L14 -54 L52 -54 L22 -30 L34 6 L0 -16 L-34 6 L-22 -30 L-52 -54 L-14 -54 Z" fill="#fff6a8" stroke="${GOLD}" stroke-width="5"/></g>`; }
function moon() { return `<g class="sparkly"><circle cx="0" cy="-50" r="90" fill="transparent"/><path d="M20 -110 A60 60 0 1 0 20 10 A46 46 0 1 1 20 -110 Z" fill="#fff6d0" stroke="${GOLD}" stroke-width="5"/></g>`; }
function tent() { return `<g><path d="M-120 0 L0 -170 L120 0 Z" fill="#f3e3b8" stroke="#c9a25c" stroke-width="6"/><path d="M-26 0 L0 -90 L26 0 Z" fill="#8b5a2b"/><path d="M0 -170 v-50" stroke="#8b5a2b" stroke-width="6"/><path d="M0 -220 l46 14 l-46 14 Z" fill="${RED}"/></g>`; }

function bush(v) {
  return `<g class="bush"><ellipse cx="0" cy="-60" rx="120" ry="70" fill="#2f8a4a"/><ellipse cx="-70" cy="-50" rx="70" ry="52" fill="#3aa257"/><ellipse cx="70" cy="-46" rx="72" ry="50" fill="#36994f"/><ellipse cx="10" cy="-100" rx="74" ry="56" fill="#46b464"/>
    <g fill="#ffb3c7">${[[-60, -80], [40, -120], [80, -60], [-20, -40]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="8"/>`).join('')}</g></g>`;
}
function ring() {
  return `<g class="sparkly"><circle cx="0" cy="0" r="110" fill="transparent"/><circle cx="0" cy="0" r="70" fill="#fff8"/><circle cx="0" cy="0" r="36" fill="none" stroke="${GOLD}" stroke-width="13"/><path d="M-16 -36 L0 -68 L16 -36 Z" fill="#69d0ff" stroke="#fff" stroke-width="3"/></g>`;
}

RK.art = {
  actor(kind, mood) {
    mood = mood || 'calm';
    if (PEOPLE[kind]) return person(PEOPLE[kind], mood);
    if (kind === 'totsakan') return totsakan(mood);
    if (kind === 'deer') return deer();
    if (kind === 'sadayu') return bird(mood);
    if (MONKEYS[kind]) return monkey(MONKEYS[kind], mood);
    if (kind === 'bush') return bush();
    if (kind === 'ring') return ring();
    if (kind === 'samphathi') return bird(mood, { body: '#e0572a', dark: '#b03c18' });
    if (kind === 'samphathi0') return bird(mood, { body: '#f0a58f', bare: true });
    if (kind === 'garuda') return bird(mood, { body: '#d6333f', dark: '#f5c242', crown: true });
    if (kind === 'suphan') return mermaid(mood);
    if (kind === 'fish') return fish();
    if (kind === 'stone') return stone();
    if (kind === 'buffalo') return buffalo(mood);
    if (kind === 'snake') return snake();
    if (kind === 'erawan') return elephant();
    if (kind === 'heartbox') return heartbox();
    if (kind === 'lotus') return lotus();
    if (kind === 'flame') return flame();
    if (kind === 'herb') return herb();
    if (kind === 'sun') return sun();
    if (kind === 'star') return star();
    if (kind === 'moon') return moon();
    if (kind === 'tent') return tent();
    return '';
  },
  // Høyde (omtrent) for treffområde og navneskilt
  height(kind) { return { totsakan: 580, deer: 300, sadayu: 300, samphathi: 300, samphathi0: 300, garuda: 320, bush: 170, ring: 110, suphan: 400, fish: 60, stone: 110, buffalo: 330, snake: 170, erawan: 400, heartbox: 130, lotus: 100, flame: 180, herb: 130, sun: 240, star: 100, moon: 120, tent: 220 }[kind] || 400; },
};

/* ---------- Bakgrunner (1600 x 900) ---------- */
const GRADS = new Map();
function sky(c1, c2) { GRADS.set(c1 + c2, [c1, c2]); return `<rect width="1600" height="900" fill="url(#g_${c1.slice(1)}_${c2.slice(1)})"/>`; }
function grad(c1, c2) { return `<linearGradient id="g_${c1.slice(1)}_${c2.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`; }
function thaiRoof(x, y, w, h, col, col2) {
  // lagvis thai tak med chofa (spisse ender)
  let s = '';
  for (let i = 0; i < 3; i++) {
    const ww = w * (1 - i * 0.22), yy = y - i * h * 0.38, hh = h * 0.55;
    s += `<path d="M${x - ww / 2} ${yy} L${x} ${yy - hh} L${x + ww / 2} ${yy} Z" fill="${i % 2 ? col2 : col}" stroke="${GOLD}" stroke-width="5"/>`;
    s += `<path d="M${x - ww / 2} ${yy} q-10 -6 -14 -26 M${x + ww / 2} ${yy} q10 -6 14 -26" stroke="${GOLD}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  }
  return s;
}
function chedi(x, y, s, col) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-70" y="-40" width="140" height="40" fill="${col}"/><rect x="-55" y="-70" width="110" height="30" fill="${col}"/><path d="M-50 -70 Q-50 -170 0 -180 Q50 -170 50 -70 Z" fill="${col}"/>
    <path d="M-12 -175 L0 -330 L12 -175 Z" fill="${col}"/><g fill="none" stroke="rgba(0,0,0,.15)" stroke-width="4"><path d="M-6 -210 h12 M-5 -240 h10 M-4 -270 h8"/></g></g>`;
}
function tree(x, y, s, c) {
  c = c || ['#2f8a4a', '#3aa257', '#4cbb68'];
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="-160" width="28" height="160" fill="#7a4a24"/><circle cx="0" cy="-200" r="90" fill="${c[0]}"/><circle cx="-60" cy="-160" r="60" fill="${c[1]}"/><circle cx="60" cy="-165" r="64" fill="${c[1]}"/><circle cx="10" cy="-250" r="60" fill="${c[2]}"/></g>`;
}
function palm(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-10 -120 10 -240" stroke="#8b5a2b" stroke-width="18" fill="none"/>${[-70, -30, 10, 50, 90, 140].map((a) => `<path d="M10 -240 q${Math.cos(a * Math.PI / 180) * 80} ${-40 + Math.abs(a - 30) * 0.5} ${Math.cos(a * Math.PI / 180) * 140} ${Math.abs(a - 30) * 1.2}" stroke="#2f8a4a" stroke-width="16" fill="none" stroke-linecap="round"/>`).join('')}</g>`;
}
function cloud(x, y, s, o) { return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o || 0.95}"><ellipse cx="0" cy="0" rx="90" ry="40" fill="#fff"/><ellipse cx="-60" cy="10" rx="60" ry="30" fill="#fff"/><ellipse cx="60" cy="8" rx="70" ry="32" fill="#fff"/><ellipse cx="10" cy="-26" rx="60" ry="36" fill="#fff"/></g>`; }
function hut(x, y) {
  return `<g transform="translate(${x} ${y})"><rect x="-130" y="-170" width="260" height="170" fill="#c99a5b"/><g stroke="#a87a3f" stroke-width="5">${[-100, -60, -20, 20, 60, 100].map((a) => `<path d="M${a} -170 V0"/>`).join('')}</g>
    <path d="M-190 -160 L0 -300 L190 -160 Z" fill="#d8b25a"/><path d="M-190 -160 L0 -300 L190 -160" stroke="#a07a2a" stroke-width="8" fill="none"/><rect x="-36" y="-110" width="72" height="110" fill="#6b4320"/></g>`;
}
/* Bakken bak i bildet, fra horisonten og ned. Trær og hus lenger bak står på den, så de ikke svever. */
function back(y, col) { return `<path d="M0 ${y} Q800 ${y - 24} 1600 ${y} V900 H0 Z" fill="${col}"/>`; }
function grass(col) { return `<path d="M0 760 Q400 720 800 750 T1600 740 V900 H0 Z" fill="${col}"/>`; }
function waves(y, col) { let s = ''; for (let x = 0; x < 1700; x += 120) s += `<path d="M${x} ${y} q30 -18 60 0 q30 18 60 0" stroke="${col}" stroke-width="6" fill="none"/>`; return s; }

RK.BG = {
  /* Apebyen Khitkhin: en by inne i skogen. */
  khitkhin: () => sky('#9edcff', '#eaffd0') + back(664, '#a5d67c') + cloud(300, 130, 0.9) + tree(120, 700, 1.3) + tree(1480, 700, 1.3) +
    `<rect x="560" y="470" width="480" height="200" fill="#f1dca8"/><g fill="#b98a4a">${[620, 720, 880, 980].map((x) => `<rect x="${x - 12}" y="490" width="24" height="180"/>`).join('')}</g>` + thaiRoof(800, 480, 600, 210, '#2f7a46', '#e2a531') +
    tree(380, 720, 0.9, ['#3e9a5e', '#52b06e', '#64c47e']) + tree(1220, 720, 0.9, ['#3e9a5e', '#52b06e', '#64c47e']) + grass('#8ccb62'),
  /* Fjellet med hulen der Pali sloss mot bøffelen. */
  cave: () => sky('#a9c7e8', '#e9f3d8') + back(706, '#8fce70') + cloud(1250, 130, 0.9) +
    `<path d="M500 790 Q700 240 1000 200 Q1350 240 1600 620 V790 Z" fill="#8a8f9c"/><path d="M700 500 q60 -80 140 -90 M1150 380 q80 20 130 90" stroke="#a9aebb" stroke-width="10" fill="none" stroke-linecap="round"/>` +
    `<path d="M930 790 Q930 520 1080 510 Q1240 520 1240 790 Z" fill="#2a2433"/>` + tree(160, 760, 1.2) + tree(420, 720, 0.8) + grass('#79c15a'),
  /* Fjelltoppen Hemtiran: herfra ser man over havet til Longka. */
  cliff: () => sky('#8fd3ff', '#ffe9c4') + cloud(300, 150, 1) + cloud(900, 100, 0.7) +
    `<rect x="0" y="600" width="1600" height="300" fill="#3d8fd6"/>` + waves(640, '#7fbef0') + waves(700, '#7fbef0') +
    `<g opacity=".75"><path d="M1240 600 q110 -90 240 0 Z" fill="#5a4a7a"/><path d="M1340 560 l20 -70 l20 70 Z M1400 570 l14 -50 l14 50 Z" fill="#3a2a5a"/></g>` +
    `<path d="M0 900 V700 Q300 640 700 720 Q1000 760 1100 900 Z" fill="#9a8f7a"/><path d="M0 760 Q300 690 700 750 Q960 790 1000 900 H0 Z" fill="#8ccb62"/>` + tree(120, 760, 1),
  /* Åpent hav mellom fastlandet og Longka. */
  sea: () => sky('#6fc0ff', '#e6f6ff') + cloud(250, 160, 1.1) + cloud(820, 110, 0.8) + cloud(1380, 200, 0.9) +
    `<g opacity=".8"><path d="M1280 640 q120 -100 260 0 Z" fill="#5a4a7a"/><path d="M1380 590 l20 -70 l20 70 Z M1440 600 l14 -50 l14 50 Z" fill="#3a2a5a"/></g>` +
    `<rect x="0" y="640" width="1600" height="260" fill="#2f7fc8"/>` + waves(680, '#7fbef0') + waves(740, '#7fbef0') + waves(800, '#7fbef0') + waves(860, '#7fbef0') +
    `<path d="M0 900 V760 Q140 720 260 790 Q300 860 240 900 Z" fill="#f0d49a"/>`,
  /* Havet med stranda på begge sider: her bygges broen. */
  strait: () => sky('#8fd3ff', '#fff3d6') + cloud(500, 130, 1) + cloud(1150, 180, 0.8) +
    `<rect x="0" y="600" width="1600" height="300" fill="#2f7fc8"/>` + waves(650, '#7fbef0') + waves(720, '#7fbef0') + waves(860, '#7fbef0') +
    `<path d="M0 900 V700 Q200 680 330 760 Q380 840 330 900 Z" fill="#f0d49a"/><path d="M1600 900 V700 Q1400 680 1270 760 Q1220 840 1270 900 Z" fill="#7a5a3a"/>` +
    `<g fill="#2b1d4a" opacity=".85"><path d="M1420 700 h120 v-110 h-120 Z M1400 590 L1480 470 L1560 590 Z"/></g>` + palm(90, 760, 0.9),
  /* Under vann. */
  underwater: () => sky('#3aa0d8', '#12477a') + `<g fill="#fff" opacity=".35">${[[200, 200, 14], [260, 120, 8], [900, 260, 12], [1300, 160, 16], [1360, 90, 8], [640, 140, 10]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>` +
    `<path d="M0 900 V800 Q400 760 800 800 T1600 790 V900 Z" fill="#d9c48a"/>` +
    [120, 330, 1250, 1480].map((x, i) => `<path d="M${x} 810 q-30 -80 0 -150 q30 -70 0 -140" stroke="${i % 2 ? '#3f8a5a' : '#2f7a46'}" stroke-width="18" fill="none" stroke-linecap="round"/>`).join('') +
    `<g fill="#ff8a7a">${[[520, 820], [1050, 830]].map(([a, b]) => `<path d="M${a} ${b} q-40 -60 -10 -90 q10 30 20 0 q30 30 10 90 Z"/>`).join('')}</g>`,
  /* Elva ved leiren til Pra Ram. */
  river: () => sky('#ffd9a8', '#fff3d6') + cloud(400, 140, 0.9) + tree(140, 700, 1.1) + tree(1480, 700, 1.2) + tree(1250, 680, 0.8) +
    `<path d="M0 700 Q800 660 1600 700 V900 H0 Z" fill="#8ccb62"/><path d="M0 790 Q400 760 800 790 T1600 780 V900 H0 Z" fill="#4a9fe0"/>` + waves(830, '#9fd0f5') + waves(880, '#9fd0f5'),
  /* Leiren til apehæren. */
  camp: () => sky('#8fd3ff', '#fff0c4') + back(676, '#b2dc84') + cloud(260, 150, 1) + cloud(1200, 120, 0.8) + tree(100, 740, 1.2) + tree(1520, 740, 1.2) +
    `<g transform="translate(330 700) scale(.8)">${tent()}</g><g transform="translate(1280 700) scale(.8)">${tent()}</g><g transform="translate(800 690) scale(1)">${tent()}</g>` + grass('#9ccf6a'),
  /* Leiren om natta. */
  campnight: () => sky('#1f2a5a', '#4a4a8a') + back(676, '#3a7a58') + orb(`<circle cx="1280" cy="170" r="60" fill="#fff6d0"/>`) + `<g fill="#fff">${[[200, 120], [420, 80], [700, 160], [960, 90], [1500, 120], [1100, 230], [300, 260]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3"/>`).join('')}</g>` +
    tree(100, 740, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) + tree(1520, 740, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) +
    `<g transform="translate(330 700) scale(.8)">${tent()}</g><g transform="translate(1280 700) scale(.8)">${tent()}</g>` + grass('#2f6a4a'),
  /* Inne i byen Longka om natta. */
  longkacity: () => sky('#2b1d4a', '#7a3f6a') + orb(`<circle cx="260" cy="170" r="60" fill="#fff6d0"/>`) +
    `<g fill="#1f1538">${[[260, 700, 1], [620, 700, 1.25], [1000, 700, 1.1], [1360, 700, 1.3]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-80" y="-200" width="160" height="200"/><path d="M-100 -200 L0 -380 L100 -200 Z"/><path d="M-6 -370 L0 -450 L6 -370 Z"/><rect x="-24" y="-90" width="48" height="90" fill="#f5c242" opacity=".7"/></g>`).join('')}</g>` +
    `<rect x="0" y="700" width="1600" height="200" fill="#4a3a5a"/><path d="M0 700 H1600" stroke="${GOLD2}" stroke-width="8"/>`,
  /* Tronsalen til Totsakan. */
  hall: () => `<rect width="1600" height="900" fill="#3a2a6a"/><g fill="#2b1d4a">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 + 100} 0 l60 120 l-60 120 l-60 -120 Z" opacity=".6"/>`).join('')}</g>` +
    [140, 470, 1130, 1460].map((x) => `<rect x="${x - 30}" y="0" width="60" height="800" fill="${GOLD2}"/><rect x="${x - 40}" y="0" width="80" height="40" fill="${GOLD}"/>`).join('') +
    `<rect x="0" y="780" width="1600" height="120" fill="#2b1d4a"/><rect x="0" y="780" width="1600" height="14" fill="${GOLD}"/>`,
  /* Slagmarken utenfor Longka. */
  battle: () => sky('#e58a6a', '#ffe2b0') + back(654, '#c8ab70') + cloud(400, 150, 1, 0.7) + cloud(1100, 110, 0.8, 0.7) +
    `<g fill="#2b1d4a" opacity=".8">${[[1250, 660, 0.9], [1420, 660, 1.1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-60" y="-160" width="120" height="160"/><path d="M-80 -160 L0 -330 L80 -160 Z"/></g>`).join('')}</g>` +
    `<path d="M0 700 Q500 640 900 690 T1600 660 V900 H0 Z" fill="#b99a5a"/>` + grass('#a8a05a'),
  /* Underverdenen Badan, dypt under jorda. */
  underworld: () => sky('#2a1a4a', '#5a2a6a') + `<g fill="#3a2a5a">${[100, 420, 800, 1180, 1500].map((x, i) => `<path d="M${x - 70} 0 L${x} ${200 + (i % 2) * 90} L${x + 70} 0 Z"/>`).join('')}</g>` +
    `<path d="M0 760 Q400 720 800 750 T1600 740 V900 H0 Z" fill="#4a3a6a"/><ellipse cx="420" cy="830" rx="260" ry="46" fill="#3d8fd6"/><g fill="#ff9ab8">${[[300, 820], [420, 800], [540, 828]].map(([a, b]) => `<path d="M${a} ${b} q-16 -30 0 -50 q16 20 0 50 Z"/><ellipse cx="${a}" cy="${b + 4}" rx="40" ry="8" fill="#3f8a5a"/>`).join('')}</g>`,
  /* Fjellet Sanphaya ved soloppgang: her vokser den magiske planten. */
  mountain: () => sky('#6a5aa8', '#ffc98a') + `<g fill="#fff">${[[200, 120], [420, 80], [700, 60]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3"/>`).join('')}</g>` +
    `<path d="M200 790 Q500 300 800 260 Q1150 300 1500 790 Z" fill="#5f8a6a"/><path d="M620 420 q80 -70 180 -80 q100 10 170 80" stroke="#7fae8a" stroke-width="12" fill="none" stroke-linecap="round"/>` + tree(180, 770, 0.9) + tree(1460, 770, 0.9) + grass('#79c15a'),
  city: () => sky('#8fd3ff', '#fff0c4') + back(688, '#b4dc8a') + cloud(260, 150, 1) + cloud(1300, 110, 0.8) +
    chedi(300, 640, 1, '#f0d18a') + chedi(1320, 640, 0.9, '#f0d18a') +
    `<rect x="480" y="440" width="640" height="220" fill="#f7e3b5"/><g fill="#c9a25c">${[540, 640, 740, 860, 960, 1060].map((x) => `<rect x="${x - 12}" y="460" width="24" height="200"/>`).join('')}</g>` +
    thaiRoof(800, 450, 760, 240, '#d6333f', '#2b5fae') +
    `<rect x="0" y="600" width="1600" height="90" fill="#e8c88a"/><g fill="#d4ae6a">${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 84} 600 v-30 h30 v-16 h24 v16 h30 v30 Z"/>`).join('')}</g>` + grass('#9ccf6a'),
  throne: () => `<rect width="1600" height="900" fill="#b8323b"/><g fill="#9a2530">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 + 100} 0 l60 120 l-60 120 l-60 -120 Z" opacity=".5"/>`).join('')}</g>` +
    [140, 470, 1130, 1460].map((x) => `<rect x="${x - 30}" y="0" width="60" height="800" fill="${GOLD}"/><rect x="${x - 40}" y="0" width="80" height="40" fill="${GOLD2}"/>`).join('') +
    `<path d="M600 800 L640 380 L960 380 L1000 800 Z" fill="${GOLD2}" opacity=".5"/>` + thaiRoof(800, 380, 420, 170, '#7d4cc2', '#d6333f') +
    `<rect x="0" y="780" width="1600" height="120" fill="#6b2a2a"/><rect x="0" y="780" width="1600" height="14" fill="${GOLD}"/>`,
  road: () => sky('#9edcff', '#e8ffd8') + back(690, '#a9d67c') + cloud(1100, 140, 0.9) +
    `<g opacity=".75"><rect x="70" y="520" width="220" height="170" fill="#f7e3b5"/><g fill="#c9a25c">${[100, 150, 210, 260].map((x) => `<rect x="${x - 7}" y="530" width="14" height="160"/>`).join('')}</g>${thaiRoof(180, 520, 300, 150, '#d6333f', '#2b5fae')}${chedi(360, 690, 0.55, '#f0d18a')}</g>` +
    tree(900, 720, 0.8) + tree(1150, 740, 1) + tree(1400, 730, 1.1) + tree(1550, 760, 0.9) + tree(1000, 760, 0.7) +
    `<path d="M0 900 L0 790 Q800 760 1600 790 V900 Z" fill="#d9b880"/>` + `<path d="M0 760 Q400 740 700 770 L0 790 Z" fill="#9ccf6a"/>`,
  forest: () => sky('#b6ecc7', '#f4ffe0') + back(684, '#93d274') + tree(120, 760, 1.2) + tree(1500, 760, 1.25) + tree(380, 700, 0.8, ['#3e9a5e', '#52b06e', '#64c47e']) +
    palm(1250, 760, 0.9) + hut(1360, 790) + tree(660, 690, 0.6, ['#4aa868', '#5cba78', '#70ca8a']) + grass('#79c15a') +
    `<g fill="#ffe36e">${[[200, 840], [520, 860], [900, 850], [1180, 870], [1480, 850]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="8"/>`).join('')}</g>`,
  forest2: () => sky('#a8e2bb', '#eafcd6') + back(690, '#86c66a') + tree(80, 760, 1.3) + tree(300, 720, 0.9) + tree(560, 700, 0.7) + tree(1000, 700, 0.75) + tree(1300, 730, 1.1) + tree(1560, 760, 1.3) + grass('#6db552'),
  longka: () => sky('#4b2d7f', '#e58a6a') + orb(`<circle cx="1300" cy="200" r="70" fill="#ffd98a"/>`) +
    `<path d="M300 700 Q800 520 1300 700 Z" fill="#3a2a5a"/>` +
    `<g fill="#2b1d4a">${[[520, 640, 0.9], [800, 600, 1.2], [1080, 640, 0.9]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-60" y="-160" width="120" height="160"/><path d="M-80 -160 L0 -330 L80 -160 Z"/><path d="M-6 -320 L0 -400 L6 -320 Z"/></g>`).join('')}</g>` +
    `<rect x="0" y="700" width="1600" height="200" fill="#2e5d9a"/>` + waves(740, '#5d8fcf') + waves(800, '#5d8fcf') + waves(860, '#5d8fcf') +
    `<path d="M380 900 Q800 780 1220 900 Z" fill="#7a5a3a"/>`,
  sky: () => sky('#5fb8ff', '#d6f0ff') + cloud(200, 200, 1.2) + cloud(700, 120, 0.8) + cloud(1400, 260, 1) + cloud(1100, 700, 1.4, 0.8) +
    `<path d="M0 900 Q400 820 800 860 T1600 840 V900 Z" fill="#4c9a5a"/>` + cloud(300, 780, 1.6, 0.85),
  garden: () => sky('#1f2a5a', '#5a4a8a') + orb(`<circle cx="1280" cy="170" r="70" fill="#fff6d0"/>`) + `<g fill="#fff">${[[200, 120], [420, 80], [700, 160], [960, 90], [1500, 120], [1100, 230], [300, 260]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3"/>`).join('')}</g>` +
    tree(250, 760, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) + tree(1350, 760, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) +
    `<g>${[[200, 560], [300, 500], [1300, 520], [1420, 580], [1250, 600], [380, 600]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="16" fill="#ff7a5a"/>`).join('')}</g>` +
    grass('#2f6a4a') + `<g>${Array.from({ length: 14 }, (_, i) => `<circle cx="${60 + i * 115}" cy="${830 + (i % 3) * 18}" r="12" fill="${['#ff9ab8', '#ffd36e', '#c9a0ff'][i % 3]}"/>`).join('')}</g>`,
  shore: () => sky('#8fd3ff', '#fff3d6') + cloud(400, 140, 1) + orb(`<circle cx="1350" cy="160" r="60" fill="#fff2a8"/>`) +
    `<rect x="0" y="560" width="1600" height="200" fill="#3d8fd6"/>` + waves(600, '#7fbef0') + waves(660, '#7fbef0') +
    `<path d="M1300 560 q80 -70 160 0 Z" fill="#6a7a9a" opacity=".6"/>` +
    `<path d="M0 900 L0 740 Q800 700 1600 760 V900 Z" fill="#f0d49a"/>` + palm(120, 800, 1) + palm(1500, 790, 0.9),
};
RK.SKY = { khitkhin: '#9edcff', cave: '#a9c7e8', cliff: '#8fd3ff', sea: '#6fc0ff', strait: '#8fd3ff', underwater: '#3aa0d8', river: '#ffd9a8', camp: '#8fd3ff', campnight: '#1f2a5a', longkacity: '#2b1d4a', hall: '#3a2a6a', battle: '#e58a6a', underworld: '#2a1a4a', mountain: '#6a5aa8', city: '#8fd3ff', throne: '#b8323b', road: '#9edcff', forest: '#b6ecc7', forest2: '#a8e2bb', longka: '#4b2d7f', sky: '#5fb8ff', garden: '#1f2a5a', shore: '#8fd3ff' };
const orb = (s) => (RK.sideView ? '' : s);
RK.GROUND = { khitkhin: '#8ccb62', cave: '#79c15a', cliff: '#8ccb62', sea: '#2f7fc8', strait: '#2f7fc8', underwater: '#d9c48a', river: '#4a9fe0', camp: '#9ccf6a', campnight: '#2f6a4a', longkacity: '#4a3a5a', hall: '#2b1d4a', battle: '#a8a05a', underworld: '#4a3a6a', mountain: '#79c15a', city: '#9ccf6a', throne: '#6b2a2a', road: '#d9b880', forest: '#79c15a', forest2: '#6db552', longka: '#7a5a3a', sky: '#4c9a5a', garden: '#2f6a4a', shore: '#f0d49a' };
RK.BG_DEFS = () => { for (const f of Object.values(RK.BG)) f(); return [...GRADS.values()].map(([a, b]) => grad(a, b)).join(''); };
})();
