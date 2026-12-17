'use strict';
/* Norske eventyr – tegninger (SVG). Figurene står med føttene i (0,0). Mennesker er ca. 330 høye.
   Stilen er enkel: gammeldagse bondeklær, røde toppluer, skaut og forkle, tømmerhus med torvtak. */
var RK = window.RK = window.RK || {};
(function () {
const INK = '#3a2430', RED = '#c8343d', GOLD = '#F5C242', GOLD2 = '#D99A1E';

function eyes(x, y, mood, big, col) {
  const r = big ? 7 : 4.5;
  let s = '';
  for (const dx of [-14, 14]) {
    const ex = x + dx * (big ? 1.25 : 1);
    if (mood === 'happy') s += `<path d="M${ex - 7} ${y + 2} Q${ex} ${y - 6} ${ex + 7} ${y + 2}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    else if (mood === 'sleep') s += `<path d="M${ex - 7} ${y} Q${ex} ${y + 6} ${ex + 7} ${y}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    else {
      if (big) s += `<circle cx="${ex}" cy="${y}" r="${r + 5}" fill="#fff"/>`;
      s += `<ellipse cx="${ex}" cy="${y}" rx="${r}" ry="${r * (mood === 'scared' ? 1.4 : 1.15)}" fill="${col || INK}"/><circle cx="${ex + 1.5}" cy="${y - 2}" r="1.6" fill="#fff"/>`;
    }
    if (mood === 'sleep') continue;
    const tilt = mood === 'angry' ? (dx < 0 ? 5 : -5) : mood === 'sad' || mood === 'scared' ? (dx < 0 ? -4 : 4) : 0;
    s += `<path d="M${ex - 9} ${y - 13 - tilt} L${ex + 9} ${y - 13 + tilt}" stroke="${INK}" stroke-width="${big ? 5 : 3}" stroke-linecap="round"/>`;
  }
  return s;
}
function mouth(x, y, mood) {
  if (mood === 'sad') return `<path d="M${x - 9} ${y + 4} Q${x} ${y - 4} ${x + 9} ${y + 4}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  if (mood === 'scared') return `<ellipse cx="${x}" cy="${y + 1}" rx="6" ry="8" fill="${INK}"/>`;
  if (mood === 'angry') return `<path d="M${x - 9} ${y + 2} L${x + 9} ${y + 2}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  if (mood === 'sleep') return `<ellipse cx="${x}" cy="${y + 1}" rx="4" ry="5" fill="${INK}"/>`;
  return `<path d="M${x - 10} ${y - 2} Q${x} ${y + 9} ${x + 10} ${y - 2}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

/* ---------- mennesker ---------- */
function arm(o, side, angle, extra) {
  const x = side * 46;
  return `<g transform="translate(${x} -196) rotate(${-side * angle})"><rect x="-12" y="-4" width="24" height="80" rx="12" fill="${o.shirt || '#f3efe6'}"/><circle cx="0" cy="86" r="13" fill="${o.skin}"/>${extra || ''}</g>`;
}
function body(o) {
  let s = '';
  const shirt = o.shirt || '#f3efe6';
  if (o.female) {
    s += `<ellipse cx="-20" cy="-2" rx="17" ry="8" fill="#4a3628"/><ellipse cx="22" cy="-2" rx="17" ry="8" fill="#4a3628"/>`;
    s += `<path d="M-42 -122 L-58 -8 L58 -8 L42 -122 Z" fill="${o.skirt}"/><path d="M-56 -24 L56 -24" stroke="rgba(0,0,0,.18)" stroke-width="6"/>`;
    if (o.apron) s += `<path d="M-26 -120 L-32 -20 L32 -20 L26 -120 Z" fill="${o.apron}"/>`;
  } else {
    s += `<ellipse cx="-24" cy="-3" rx="20" ry="9" fill="#4a3628"/><ellipse cx="24" cy="-3" rx="20" ry="9" fill="#4a3628"/>`;
    s += `<rect x="-33" y="-52" width="22" height="48" rx="8" fill="${o.socks || '#e9e4d8'}"/><rect x="11" y="-52" width="22" height="48" rx="8" fill="${o.socks || '#e9e4d8'}"/>`;
    s += `<rect x="-40" y="-122" width="36" height="78" rx="12" fill="${o.pants}"/><rect x="4" y="-122" width="36" height="78" rx="12" fill="${o.pants}"/>`;
  }
  s += `<path d="M-44 -205 Q-50 -150 -40 -114 L40 -114 Q50 -150 44 -205 Q0 -222 -44 -205 Z" fill="${shirt}"/>`;
  if (o.vest) {
    s += `<path d="M-44 -205 Q-50 -150 -40 -114 L-8 -114 L-8 -150 L-20 -212 Z M44 -205 Q50 -150 40 -114 L8 -114 L8 -150 L20 -212 Z" fill="${o.vest}"/>`;
    if (!o.female) s += `<g fill="${GOLD}"><circle cx="-14" cy="-160" r="4"/><circle cx="-14" cy="-138" r="4"/><circle cx="14" cy="-160" r="4"/><circle cx="14" cy="-138" r="4"/></g>`;
  }
  if (!o.female) s += `<rect x="-42" y="-124" width="84" height="12" rx="5" fill="#5a4030"/>`;
  s += `<rect x="-11" y="-228" width="22" height="26" fill="${o.skin}"/>`;
  return s;
}
function head(o, mood) {
  const sk = o.skin, hair = o.hair || '#c9a14a';
  let s = `<g transform="translate(0 -262)">`;
  if (o.hat === 'skaut') s += `<path d="M-44 -6 Q-50 40 -30 56 L30 56 Q50 40 44 -6 Z" fill="${o.hatCol || RED}"/>`;
  else if (o.female) s += `<path d="M-42 -10 Q-52 50 -34 70 L-20 30 Z M42 -10 Q52 50 34 70 L20 30 Z" fill="${hair}"/>`;
  s += `<ellipse cx="-38" cy="4" rx="8" ry="12" fill="${sk}"/><ellipse cx="38" cy="4" rx="8" ry="12" fill="${sk}"/>`;
  s += `<ellipse cx="0" cy="0" rx="38" ry="42" fill="${sk}"/>`;
  if (o.blush) s += `<ellipse cx="-22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".5"/><ellipse cx="22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".5"/>`;
  if (o.beard) s += `<path d="M-32 12 Q-28 70 0 80 Q28 70 32 12 Q0 30 -32 12 Z" fill="${o.beard}"/>`;
  s += eyes(0, -4, mood);
  s += mouth(0, o.beard ? 22 : 20, mood);
  if (o.freckles) s += `<g fill="#c98a5a"><circle cx="-20" cy="8" r="2"/><circle cx="-13" cy="12" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="13" cy="12" r="2"/></g>`;
  if (o.hat === 'skaut') s += `<path d="M-41 -4 Q-44 -50 0 -50 Q44 -50 41 -4 Q20 -28 0 -28 Q-20 -28 -41 -4 Z" fill="${o.hatCol || RED}"/><path d="M-8 48 l-14 26 l16 -8 Z M8 48 l14 26 l-16 -8 Z" fill="${o.hatCol || RED}"/><circle cx="0" cy="48" r="8" fill="${o.hatCol || RED}"/>`;
  else {
    s += `<path d="M-40 -4 Q-44 -48 0 -47 Q44 -48 40 -4 Q22 -26 0 -24 Q-22 -26 -40 -4 Z" fill="${hair}"/>`;
    if (o.hat === 'lue') s += `<path d="M-40 -18 Q-36 -62 4 -60 Q40 -58 60 -20 Q66 -6 56 4 Q44 -30 40 -18 Q0 -36 -40 -18 Z" fill="${o.hatCol || RED}"/><circle cx="57" cy="6" r="9" fill="${o.hatCol || RED}"/><path d="M-41 -17 Q0 -36 41 -17" stroke="rgba(0,0,0,.18)" stroke-width="7" fill="none"/>`;
    else if (o.hat === 'hatt') s += `<ellipse cx="0" cy="-26" rx="58" ry="11" fill="#2b2b33"/><path d="M-32 -28 Q-34 -70 0 -70 Q34 -70 32 -28 Z" fill="#2b2b33"/><path d="M-32 -34 H32" stroke="${RED}" stroke-width="6"/>`;
    else if (o.female) s += `<circle cx="0" cy="-50" r="15" fill="${hair}"/>`;
  }
  s += `</g>`;
  return s;
}
function person(o, mood) {
  const item = o.item === 'panne' ? `<g transform="translate(0 86) rotate(${-(o.armR || 10) + 8})"><rect x="-4" y="-6" width="8" height="70" rx="4" fill="#5a4030" transform="rotate(-70)"/><ellipse cx="96" cy="-34" rx="44" ry="10" fill="#2b2b33"/></g>`
    : o.item === 'staff' ? `<rect x="-5" y="-110" width="10" height="310" rx="5" fill="#8b5a2b"/>`
    : o.item === 'oks' ? `<g transform="translate(0 86)"><rect x="-4" y="-120" width="8" height="140" rx="4" fill="#8b5a2b"/><path d="M4 -122 h34 q10 20 0 40 h-34 Z" fill="#aab2bd" stroke="#6f7582" stroke-width="3"/></g>`
    : o.item === 'kjepp' ? `<g transform="translate(0 86)"><path d="M0 30 L4 -170" stroke="#7a5230" stroke-width="13" stroke-linecap="round"/><circle cx="4" cy="-170" r="11" fill="#7a5230"/></g>` : '';
  const left = o.itemL === 'sleiv' ? `<g transform="translate(0 86)"><rect x="-4" y="-80" width="8" height="90" rx="4" fill="#b98a5a"/><ellipse cx="0" cy="-90" rx="13" ry="18" fill="#b98a5a"/></g>` : '';
  return arm(o, -1, o.armL || 10, left) + body(o) + arm(o, 1, o.armR || 10, item) + head(o, mood);
}
const S1 = '#f6d5b5', S2 = '#f0c7a2', S3 = '#f8dcc0';
const PEOPLE = {
  // Pannekaken
  kone:     { skin: S1, female: true, skirt: '#3f5f8a', apron: '#f3efe6', vest: '#b8323b', hat: 'skaut', hatCol: '#c8343d', blush: true },
  konepanne: { skin: S1, female: true, skirt: '#3f5f8a', apron: '#f3efe6', vest: '#b8323b', hat: 'skaut', hatCol: '#c8343d', blush: true, item: 'panne', armR: 50, itemL: 'sleiv', armL: 40 },
  gamlefar: { skin: S2, pants: '#5a5a66', vest: '#6a7a5a', hair: '#e8e6e0', beard: '#f3f0ea', hat: 'lue', hatCol: '#7a8aa8', item: 'staff', armR: 6 },
  unge1: { skin: S3, pants: '#7a5a3a', vest: '#3f7a5a', hair: '#e8c86a', blush: true, hat: 'lue' },
  unge2: { skin: S1, female: true, skirt: '#b8323b', apron: '#f3efe6', vest: '#2f5f4a', hair: '#e8c86a', blush: true },
  unge3: { skin: S3, pants: '#4a5a7a', vest: '#b8323b', hair: '#a8743a', blush: true, freckles: true },
  unge4: { skin: S1, female: true, skirt: '#3f7a5a', apron: '#f6e8c8', vest: '#7a4a8a', hair: '#a8743a', blush: true },
  unge5: { skin: S3, pants: '#6a4a3a', vest: '#d9a23a', hair: '#e8c86a', blush: true, hat: 'lue', hatCol: '#3f5f8a' },
  unge6: { skin: S1, female: true, skirt: '#d9a23a', apron: '#f3efe6', vest: '#3f5f8a', hair: '#f0d890', blush: true },
  unge7: { skin: S3, pants: '#3f5f4a', vest: '#8a5a8a', hair: '#f0d890', blush: true },
  mann:  { skin: S2, pants: '#4a4a55', vest: '#3f5f8a', hair: '#6a4a30', beard: '#6a4a30', hat: 'hatt' },
  // Askeladden
  far:   { skin: S2, pants: '#5a5a66', vest: '#5a6a4a', hair: '#e8e6e0', beard: '#f3f0ea', hat: 'lue', hatCol: '#8a3a3a', item: 'staff', armR: 6 },
  bror1: { skin: S1, pants: '#4a4a55', vest: '#3f5f8a', hair: '#6a4a30', hat: 'hatt' },
  bror1oks: { skin: S1, pants: '#4a4a55', vest: '#3f5f8a', hair: '#6a4a30', hat: 'hatt', item: 'oks', armR: 30 },
  bror2: { skin: S1, pants: '#5a4a3a', vest: '#3f7a5a', hair: '#a8743a', hat: 'lue', hatCol: '#3f5f8a' },
  bror2oks: { skin: S1, pants: '#5a4a3a', vest: '#3f7a5a', hair: '#a8743a', hat: 'lue', hatCol: '#3f5f8a', item: 'oks', armR: 30 },
  askeladd: { skin: S3, pants: '#6a5a4a', vest: '#8a6a4a', hair: '#e8c86a', hat: 'lue', blush: true, freckles: true },
  askeladdoks: { skin: S3, pants: '#6a5a4a', vest: '#8a6a4a', hair: '#e8c86a', hat: 'lue', blush: true, freckles: true, item: 'oks', armR: 30 },
  mor:   { skin: S1, female: true, skirt: '#5a4a6a', apron: '#f3efe6', vest: '#3f6a5a', hat: 'skaut', hatCol: '#3f5f8a', blush: true },
  // Nordenvinden
  gutt:  { skin: S3, pants: '#4a5a7a', vest: '#b8323b', hair: '#a8743a', hat: 'lue', hatCol: '#3f7a5a', blush: true },
  guttkjepp: { skin: S3, pants: '#4a5a7a', vest: '#b8323b', hair: '#a8743a', hat: 'lue', hatCol: '#3f7a5a', blush: true, item: 'kjepp', armR: 8 },
  gammelmor: { skin: S2, female: true, skirt: '#6a5a4a', apron: '#e8e0d0', vest: '#5a4a6a', hat: 'skaut', hatCol: '#8a8a9a', hair: '#e8e6e0', item: 'staff', armR: 6 },
  gjestgiver: { skin: S2, pants: '#3a3a44', vest: '#7a3a2a', hair: '#3a2a20', beard: '#3a2a20', shirt: '#f3efe6', socks: '#c8343d' },
  gjestkone: { skin: S1, female: true, skirt: '#7a3a5a', apron: '#f6e8c8', vest: '#2f4a3a', hat: 'skaut', hatCol: '#d9a23a' },
};

/* ---------- dyr ---------- */
/* Bukken Bruse. horn: 0.6 (minst) til 1.5 (størst). fat: rund mage etter seteren. */
function bukk(o, mood) {
  const c = '#f6f2ea', c2 = '#d9d2c4', h = o.horn, ry = o.fat ? 72 : 48, cy = o.fat ? -112 : -122;
  let s = `<rect x="-74" y="-96" width="16" height="92" rx="7" fill="${c2}"/><rect x="40" y="-96" width="16" height="92" rx="7" fill="${c2}"/>`;
  s += `<rect x="-52" y="-96" width="16" height="94" rx="7" fill="${c}"/><rect x="62" y="-96" width="16" height="94" rx="7" fill="${c}"/>`;
  s += `<g fill="#4a3a30"><rect x="-75" y="-12" width="18" height="12" rx="4"/><rect x="39" y="-12" width="18" height="12" rx="4"/><rect x="-53" y="-10" width="18" height="12" rx="4"/><rect x="61" y="-10" width="18" height="12" rx="4"/></g>`;
  s += `<path d="M-92 -140 q-22 -22 -10 -44 q10 16 22 30 Z" fill="${c}"/>`;
  s += `<ellipse cx="0" cy="${cy}" rx="${o.fat ? 104 : 96}" ry="${ry}" fill="${c}"/>`;
  if (o.spots) s += `<path d="M-50 -150 q30 -20 60 0 q-10 30 -40 26 Z" fill="${o.spots}"/>`;
  s += `<path d="M56 -150 L92 -222 L132 -210 L104 -124 Z" fill="${c}"/>`;
  s += `<g transform="translate(112 -214)"><path d="M-14 -22 q${-8 * h} ${-44 * h} ${-58 * h} ${-48 * h}" stroke="#a89068" stroke-width="${10 + 3 * h}" fill="none" stroke-linecap="round"/><path d="M2 -24 q${-4 * h} ${-50 * h} ${-48 * h} ${-62 * h}" stroke="#c9b48a" stroke-width="${10 + 3 * h}" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cx="-28" cy="-4" rx="18" ry="8" fill="${c2}" transform="rotate(-20 -28 -4)"/><ellipse cx="8" cy="0" rx="40" ry="28" fill="${c}"/><ellipse cx="40" cy="10" rx="18" ry="14" fill="#f0d8d0"/><circle cx="46" cy="6" r="3" fill="${INK}"/>`;
  s += `<path d="M22 30 q4 ${36 + 10 * h} -12 ${44 + 14 * h} q-4 -24 -8 -44 Z" fill="${c2}"/>`;
  s += mood === 'happy' ? `<path d="M2 -8 q7 -8 14 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : `<circle cx="8" cy="-6" r="6" fill="${INK}"/><circle cx="10" cy="-8" r="2" fill="#fff"/>`;
  if (mood === 'angry') s += `<path d="M-4 -20 L20 -12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  s += `<path d="M30 20 q8 6 16 2" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
  return `<g><rect x="-110" y="-290" width="270" height="290" fill="transparent"/>${s}</g>`;
}
function fugl(o) {
  const c = o.col, n = o.neck || 0;
  let s = `<circle cx="0" cy="-60" r="85" fill="transparent"/><path d="M-10 0 v-26 M14 0 v-26 M-20 0 h18 M4 0 h18" stroke="${o.leg || '#f08a24'}" stroke-width="6" stroke-linecap="round"/>`;
  if (o.tail) s += `<path d="M-40 -60 q-50 -70 -20 -110 q10 40 40 70 Z" fill="${o.tail}"/><path d="M-44 -56 q-70 -40 -60 -90 q24 36 60 60 Z" fill="${o.tail2 || o.tail}"/>`;
  else s += `<path d="M-44 -62 l-34 -22 l10 36 Z" fill="${o.col2}"/>`;
  s += `<ellipse cx="0" cy="-54" rx="54" ry="38" fill="${c}" stroke="${o.col2}" stroke-width="4"/>`;
  s += `<path d="M24 -70 L${34} ${-96 - n} L${58} ${-92 - n} L52 -50 Z" fill="${c}"/>`;
  s += `<g transform="translate(46 ${-96 - n})"><circle r="24" fill="${c}" stroke="${o.col2}" stroke-width="4"/>`;
  if (o.comb) s += `<path d="M-12 -20 q4 -${14 * o.comb} 12 -2 q6 -${14 * o.comb} 12 4 q8 -${8 * o.comb} 8 6 Z" fill="${RED}"/><path d="M14 12 q6 ${10 * o.comb} -4 ${12 * o.comb} Z" fill="${RED}"/>`;
  s += o.flat ? `<path d="M18 -4 q30 -2 34 6 q-6 8 -34 6 Z" fill="${o.beak || '#f08a24'}"/>` : `<path d="M20 -6 l24 8 l-24 8 Z" fill="${o.beak || '#f08a24'}"/>`;
  s += `<circle cx="6" cy="-4" r="4.5" fill="${INK}"/><circle cx="7" cy="-5" r="1.5" fill="#fff"/></g>`;
  s += `<path d="M-18 -56 q20 18 42 -4" stroke="${o.col2}" stroke-width="5" fill="none"/>`;
  return `<g>${s}</g>`;
}
const FUGLER = {
  hone: { col: '#fff', col2: '#d8d2c6', comb: 0.6 },
  hane: { col: '#c9772a', col2: '#9a5518', comb: 1.3, tail: '#2f5f4a', tail2: '#2b3a5a', neck: 14 },
  and:  { col: '#fff', col2: '#d8d2c6', flat: true, beak: '#f2b632', leg: '#f2b632' },
  gas:  { col: '#fff', col2: '#d8d2c6', flat: true, neck: 46 },
  gasse: { col: '#c9c4ba', col2: '#9a958a', flat: true, neck: 54 },
};
function gris(mood) {
  const c = '#f6b0b8', c2 = '#e58a98';
  let s = `<rect x="-90" y="-150" width="230" height="150" fill="transparent"/><g fill="${c2}"><rect x="-64" y="-50" width="20" height="50" rx="8"/><rect x="34" y="-50" width="20" height="50" rx="8"/></g><g fill="${c}"><rect x="-40" y="-50" width="20" height="50" rx="8"/><rect x="58" y="-50" width="20" height="50" rx="8"/></g>`;
  s += `<path d="M-96 -96 q-24 -6 -18 -24 q14 -8 14 8 q-2 10 -14 4" stroke="${c2}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<ellipse cx="0" cy="-84" rx="100" ry="58" fill="${c}"/>`;
  s += `<g transform="translate(86 -96)"><path d="M-30 -40 l-6 -34 l34 20 Z" fill="${c2}"/><circle r="50" fill="${c}"/><path d="M10 -44 l16 -30 l14 36 Z" fill="${c2}"/><ellipse cx="34" cy="12" rx="24" ry="19" fill="${c2}"/><circle cx="27" cy="12" r="4.5" fill="${INK}"/><circle cx="42" cy="12" r="4.5" fill="${INK}"/>`;
  s += mood === 'happy' ? `<path d="M-8 -14 q8 -9 16 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<circle cx="0" cy="-12" r="6" fill="${INK}"/><circle cx="2" cy="-14" r="2" fill="#fff"/>`;
  s += `<path d="M6 34 q14 10 30 2" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  return `<g>${s}</g>`;
}

/* ---------- troll og nordenvind ---------- */
function troll(mood) {
  const c = '#7a8a5a', c2 = '#5f6e46', hair = '#4a4030';
  let s = `<path d="M70 -60 q90 10 90 -60 q-4 -22 -22 -8" stroke="${c2}" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="140" cy="-130" r="16" fill="${hair}"/>`;
  s += `<ellipse cx="-50" cy="-6" rx="46" ry="16" fill="${c2}"/><ellipse cx="50" cy="-6" rx="46" ry="16" fill="${c2}"/>`;
  s += `<rect x="-78" y="-90" width="56" height="84" rx="22" fill="${c}"/><rect x="22" y="-90" width="56" height="84" rx="22" fill="${c}"/>`;
  s += `<g transform="translate(-98 -230) rotate(${mood === 'angry' ? 150 : mood === 'scared' ? 160 : 18})"><rect x="-22" y="0" width="44" height="130" rx="22" fill="${c}"/><circle cx="0" cy="136" r="27" fill="${c2}"/></g>`;
  s += `<g transform="translate(98 -230) rotate(${mood === 'angry' ? -150 : mood === 'scared' ? -160 : -18})"><rect x="-22" y="0" width="44" height="130" rx="22" fill="${c}"/><circle cx="0" cy="136" r="27" fill="${c2}"/></g>`;
  s += `<path d="M-104 -250 Q-128 -150 -100 -70 L100 -70 Q128 -150 104 -250 Q0 -290 -104 -250 Z" fill="${c}"/>`;
  s += `<path d="M-100 -150 Q-60 -110 0 -116 Q60 -110 100 -150 L100 -70 L-100 -70 Z" fill="#6a5238"/><path d="M-100 -150 Q-60 -110 0 -116 Q60 -110 100 -150" stroke="#4a3826" stroke-width="7" fill="none"/>`;
  s += `<g transform="translate(0 -310)"><path d="M-96 0 Q-150 -50 -110 -110 Q-110 -150 -60 -140 Q-40 -180 0 -150 Q40 -180 66 -140 Q112 -150 110 -108 Q150 -50 96 0 Z" fill="${hair}"/>`;
  s += `<ellipse cx="-96" cy="6" rx="18" ry="30" fill="${c2}"/><ellipse cx="96" cy="6" rx="18" ry="30" fill="${c2}"/><ellipse cx="0" cy="0" rx="94" ry="88" fill="${c}"/>`;
  s += `<path d="M-70 -66 q20 30 44 6 q10 26 30 0 q14 28 40 4 q-10 -40 -60 -40 q-40 0 -54 30 Z" fill="${hair}"/>`;
  // øyne som tinntallerkener
  for (const dx of [-40, 40]) s += `<circle cx="${dx}" cy="-14" r="27" fill="#e4e8ec" stroke="#aab2bd" stroke-width="5"/><circle cx="${dx}" cy="-14" r="18" fill="none" stroke="#c4cad2" stroke-width="3"/><circle cx="${dx + (mood === 'scared' ? 0 : 5)}" cy="${-14 + (mood === 'scared' ? -4 : 2)}" r="${mood === 'scared' ? 7 : 10}" fill="${INK}"/>`;
  const t = mood === 'angry' ? 14 : mood === 'scared' ? -10 : 0;
  s += `<path d="M-68 ${-50 - t} L-16 ${-48 + t} M68 ${-50 - t} L16 ${-48 + t}" stroke="${hair}" stroke-width="10" stroke-linecap="round"/>`;
  // nese så lang som et riveskaft
  s += `<path d="M-14 0 Q-10 26 30 40 L150 60 Q168 54 160 40 L20 -14 Z" fill="${c2}"/><circle cx="154" cy="50" r="13" fill="#8a6a5a"/>`;
  s += mood === 'scared' ? `<ellipse cx="-6" cy="58" rx="22" ry="18" fill="${INK}"/>` : mood === 'happy' ? `<path d="M-46 46 Q-6 84 30 54" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`
    : `<path d="M-50 60 Q-8 40 34 62 Q-8 84 -50 60 Z" fill="${INK}"/><path d="M-34 56 l8 12 l8 -13 M4 54 l8 13 l8 -10" fill="#fff"/>`;
  s += `</g>`;
  return `<g>${s}</g>`;
}
function nordenvind(mood) {
  let s = `<g fill="#e8f2ff">${[[-150, -120, 80], [-60, -200, 100], [70, -190, 96], [150, -110, 84], [0, -100, 110], [-90, -70, 70], [90, -66, 72]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  s += `<g fill="#fff">${[[-70, -200, 70], [60, -196, 66], [0, -130, 90]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>`;
  s += `<path d="M-210 -60 q-90 20 -120 80 M-190 -110 q-110 -10 -170 30 M210 -60 q90 20 120 80" stroke="#cfe2f8" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  s += `<g transform="translate(0 -150)"><ellipse cx="-64" cy="34" rx="34" ry="26" fill="#bcd6f2"/><ellipse cx="64" cy="34" rx="34" ry="26" fill="#bcd6f2"/>`;
  for (const dx of [-44, 44]) s += mood === 'happy' ? `<path d="M${dx - 16} -18 Q${dx} -34 ${dx + 16} -18" stroke="#2b4a7a" stroke-width="7" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${dx}" cy="-20" rx="11" ry="14" fill="#2b4a7a"/><circle cx="${dx + 3}" cy="-25" r="4" fill="#fff"/>`;
  s += `<path d="M-76 -56 L-22 ${mood === 'angry' ? -40 : -52} M76 -56 L22 ${mood === 'angry' ? -40 : -52}" stroke="#8fb0d8" stroke-width="12" stroke-linecap="round"/>`;
  s += mood === 'happy' ? `<path d="M-30 30 Q0 60 30 30" stroke="#2b4a7a" stroke-width="8" fill="none" stroke-linecap="round"/>` : `<ellipse cx="0" cy="40" rx="20" ry="22" fill="#2b4a7a"/>`;
  s += `<path d="M-70 70 Q-40 130 0 110 Q40 130 70 70 Q0 96 -70 70 Z" fill="#fff"/></g>`;
  return `<g class="cloudy">${s}</g>`;
}

/* ---------- ting ---------- */
const hit = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
function pannekake(mood) {
  return `<g>${hit(-90, -150, 180, 150)}<circle cx="0" cy="-66" r="66" fill="#e9a94a" stroke="#b9772a" stroke-width="8"/><g fill="#d08a34">${[[-36, -96, 9], [30, -104, 7], [40, -40, 10], [-40, -34, 7], [0, -18, 6]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>
    <g transform="translate(0 -66)">${eyes(0, -8, mood)}${mouth(0, 16, mood)}<ellipse cx="-30" cy="10" rx="9" ry="6" fill="#ff8a7a" opacity=".5"/><ellipse cx="30" cy="10" rx="9" ry="6" fill="#ff8a7a" opacity=".5"/></g></g>`;
}
function panne() {
  return `<g>${hit(-130, -110, 300, 110)}<rect x="60" y="-34" width="130" height="14" rx="7" fill="#5a4030"/><path d="M-100 -40 H80 L64 0 H-84 Z" fill="#2b2b33"/><ellipse cx="-10" cy="-40" rx="90" ry="18" fill="#3a3a44"/><ellipse cx="-10" cy="-46" rx="74" ry="16" fill="#e9a94a" stroke="#b9772a" stroke-width="5"/><path d="M-40 -70 q-10 -16 4 -28 M0 -72 q-10 -16 4 -30 M36 -70 q-10 -16 4 -28" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/></g>`;
}
function ost() { return `<g>${hit(-70, -110, 140, 110)}<path d="M-50 0 Q-66 -40 -40 -66 Q0 -90 40 -66 Q66 -40 50 0 Z" fill="#fffdf2" stroke="#d9d2b8" stroke-width="5"/><path d="M-24 -50 q16 -12 34 -4 M4 -24 q14 -4 24 6" stroke="#e8e2cc" stroke-width="6" fill="none" stroke-linecap="round"/></g>`; }
function skreppe() { return `<g>${hit(-80, -140, 160, 140)}<path d="M-40 -90 Q0 -150 40 -90" stroke="#5a3a20" stroke-width="10" fill="none"/><path d="M-56 0 Q-66 -60 -50 -96 H50 Q66 -60 56 0 Z" fill="#9a6a3a" stroke="#5a3a20" stroke-width="5"/><path d="M-52 -96 H52 L40 -50 Q0 -36 -40 -50 Z" fill="#7a5028"/><circle cx="0" cy="-48" r="8" fill="${GOLD}"/></g>`; }
function gran(lav) {
  const g = ['#1f5a3a', '#2a6e48', '#34805a'];
  let s = `${hit(-110, -420, 220, 420)}<rect x="-16" y="-70" width="32" height="70" fill="#6a4424"/>`;
  [[110, -50, -180], [92, -140, -260], [74, -220, -330], [54, -290, -410]].forEach(([w, y1, y2], i) => { s += `<path d="M${-w} ${y1} L0 ${y2} L${w} ${y1} Q0 ${y1 + 24} ${-w} ${y1} Z" fill="${g[i % 3]}"/>`; });
  if (lav) s += `<g stroke="#b8c8a0" stroke-width="5" stroke-linecap="round">${[[-70, -56, 26], [-30, -50, 34], [40, -52, 28], [-50, -146, 24], [30, -142, 30], [-20, -226, 22]].map(([x, y, l]) => `<path d="M${x} ${y} v${l}"/>`).join('')}</g>`;
  return `<g>${s}</g>`;
}
function stubbe() { return `<g>${hit(-60, -90, 120, 90)}<path d="M-34 0 L-28 -50 H28 L34 0 Z" fill="#6a4424"/><ellipse cx="0" cy="-50" rx="28" ry="10" fill="#e8c890" stroke="#b8905a" stroke-width="3"/><path d="M-30 0 l-14 6 M30 0 l14 6" stroke="#6a4424" stroke-width="8" stroke-linecap="round"/></g>`; }
function gryte() {
  return `<g>${hit(-120, -200, 240, 200)}<path d="M-70 0 l14 -40 M70 0 l-14 -40 M0 0 v-30" stroke="#22222a" stroke-width="12" stroke-linecap="round"/><path d="M-96 -130 Q-110 -30 0 -26 Q110 -30 96 -130 Z" fill="#2b2b33"/><ellipse cx="0" cy="-130" rx="98" ry="22" fill="#3a3a44"/><ellipse cx="0" cy="-134" rx="82" ry="16" fill="#f6ecd2"/><circle cx="-20" cy="-136" r="8" fill="#f2c94c"/>
    <path d="M-30 -160 q-12 -18 4 -32 M10 -162 q-12 -18 4 -34 M44 -158 q-12 -16 4 -28" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".75"/></g>`;
}
function botte() { return `<g>${hit(-90, -190, 180, 190)}<path d="M-64 -130 Q0 -230 64 -130" stroke="#55555f" stroke-width="9" fill="none"/><path d="M-70 -130 L-54 0 H54 L70 -130 Z" fill="#6f7582" stroke="#4a4f5a" stroke-width="5"/><ellipse cx="0" cy="-130" rx="70" ry="16" fill="#8a909c" stroke="#4a4f5a" stroke-width="5"/><path d="M-62 -70 H62 M-58 -30 H58" stroke="#4a4f5a" stroke-width="7"/></g>`; }
function graut() { return `<g>${hit(-70, -100, 140, 100)}<path d="M-54 -44 Q-50 0 0 0 Q50 0 54 -44 Z" fill="#b98a5a" stroke="#8a6238" stroke-width="5"/><ellipse cx="0" cy="-44" rx="54" ry="14" fill="#f6ecd2" stroke="#8a6238" stroke-width="5"/><circle cx="0" cy="-46" r="9" fill="#f2c94c"/><path d="M-14 -68 q-8 -12 4 -22 M14 -68 q-8 -12 4 -22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/></g>`; }
function coin(x, y, c, c2) { return `<ellipse cx="${x}" cy="${y}" rx="20" ry="9" fill="${c}" stroke="${c2}" stroke-width="3"/>`; }
function gull() {
  let s = hit(-150, -170, 300, 170);
  const rows = [[-120, 120, 0], [-96, 96, -18], [-70, 70, -36], [-46, 46, -54], [-22, 22, -72], [0, 0, -90]];
  let k = 0;
  for (const [a, b, y] of rows) for (let x = a; x <= b; x += 40) { const silver = (k++ % 4) === 2; s += coin(x, y - 10, silver ? '#e4e8ec' : GOLD, silver ? '#aab2bd' : GOLD2); }
  return `<g class="sparkly">${s}</g>`;
}
function mynter() { return `<g class="sparkly">${hit(-80, -80, 160, 80)}${coin(-40, -10, GOLD, GOLD2)}${coin(4, -8, GOLD, GOLD2)}${coin(46, -10, GOLD, GOLD2)}${coin(-18, -24, GOLD, GOLD2)}${coin(26, -24, GOLD, GOLD2)}${coin(4, -40, GOLD, GOLD2)}</g>`; }
function mel() { return `<g>${hit(-80, -110, 160, 110)}<path d="M-50 -54 Q-10 -110 50 -54 Z" fill="#fff"/><path d="M-60 -50 Q-56 0 0 0 Q56 0 60 -50 Z" fill="#b98a5a" stroke="#8a6238" stroke-width="5"/><ellipse cx="0" cy="-50" rx="60" ry="12" fill="#fff" stroke="#8a6238" stroke-width="5"/></g>`; }
function duk() { return `<g>${hit(-80, -90, 160, 90)}<path d="M-60 0 V-44 H60 V0 Z" fill="#fffdf6" stroke="#c8c0aa" stroke-width="4"/><path d="M-60 -44 L-44 -62 H76 L60 -44 Z" fill="#f0ead8" stroke="#c8c0aa" stroke-width="4"/><path d="M60 -44 L76 -62 V-18 L60 0 Z" fill="#e4dcc6" stroke="#c8c0aa" stroke-width="4"/><path d="M-60 -12 H60 M-60 -22 H60" stroke="${RED}" stroke-width="4"/></g>`; }
function dukmat() {
  return `<g>${hit(-190, -150, 380, 150)}<path d="M-170 0 L-150 -40 H150 L170 0 Z" fill="#fffdf6" stroke="#c8c0aa" stroke-width="4"/><path d="M-162 -10 H162" stroke="${RED}" stroke-width="5"/>
    <g font-size="62" text-anchor="middle"><text x="-110" y="-34">🍗</text><text x="-40" y="-40">🧀</text><text x="34" y="-36">🥧</text><text x="108" y="-34">🍞</text></g><g font-size="46" text-anchor="middle"><text x="-74" y="-86">🍎</text><text x="0" y="-92">🍰</text><text x="74" y="-86">🥛</text></g></g>`;
}
function kjepp() { return `<g>${hit(-50, -230, 100, 230)}<path d="M0 0 L6 -200" stroke="#4a3020" stroke-width="20" stroke-linecap="round"/><path d="M0 0 L6 -200" stroke="#d9b07a" stroke-width="13" stroke-linecap="round"/><circle cx="6" cy="-202" r="13" fill="#d9b07a" stroke="#4a3020" stroke-width="4"/><path d="M2 -120 l14 -10 M2 -60 l-12 -8" stroke="#5a3a20" stroke-width="6" stroke-linecap="round"/></g>`; }
function gress() { return `<g>${hit(-70, -110, 140, 110)}${[-40, -20, 0, 20, 40].map((x, i) => `<path d="M${x} 0 Q${x + (i - 2) * 10} -50 ${x + (i - 2) * 16} ${-70 - (i % 2) * 20}" stroke="${i % 2 ? '#3aa257' : '#4cbb68'}" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('')}<circle cx="-30" cy="-60" r="8" fill="#fff"/><circle cx="-30" cy="-60" r="3" fill="${GOLD}"/><circle cx="34" cy="-50" r="7" fill="#ff9ab8"/></g>`; }
function ved() { return `<g>${hit(-90, -80, 180, 80)}<g stroke="#4a3020" stroke-width="3"><rect x="-70" y="-24" width="140" height="24" rx="12" fill="#8b5a2b"/><rect x="-60" y="-44" width="120" height="24" rx="12" fill="#9a6a3a" transform="rotate(-8 0 -32)"/><rect x="-50" y="-52" width="110" height="22" rx="11" fill="#7a4a24" transform="rotate(10 0 -40)"/></g></g>`; }
function flame() { return `<g class="flame"><circle cx="0" cy="-60" r="80" fill="transparent"/><path d="M0 0 Q-70 -30 -40 -100 Q-30 -70 -14 -84 Q-30 -140 10 -180 Q10 -130 40 -110 Q70 -70 40 -20 Q30 0 0 0 Z" fill="#ff7a2a"/><path d="M0 -4 Q-36 -26 -18 -70 Q-6 -50 4 -90 Q30 -60 22 -22 Q16 -4 0 -4 Z" fill="#ffd23f"/></g>`; }
function lort() { return `<g>${hit(-50, -60, 100, 60)}<ellipse cx="-14" cy="-8" rx="12" ry="8" fill="#5a3a20"/><ellipse cx="10" cy="-6" rx="11" ry="7" fill="#5a3a20"/><ellipse cx="0" cy="-18" rx="10" ry="7" fill="#6a4628"/></g>`; }

const BUKKER = { bukk1: { horn: 0.6 }, bukk2: { horn: 1 }, bukk3: { horn: 1.5 }, bukk1fet: { horn: 0.6, fat: true }, bukk2fet: { horn: 1, fat: true }, bukk3fet: { horn: 1.5, fat: true }, pengebukk: { horn: 0.9, spots: '#c9a878' } };
const TING = { pannekake, panne, ost, skreppe, gran: () => gran(true), gran2: () => gran(false), stubbe, gryte, botte, graut, gull, mynter, mel, duk, dukmat, kjepp, gress, ved, flame, lort, troll, nordenvind, gris };
RK.art = {
  actor(kind, mood) {
    mood = mood || 'calm';
    if (PEOPLE[kind]) return person(PEOPLE[kind], mood);
    if (BUKKER[kind]) return bukk(BUKKER[kind], mood);
    if (FUGLER[kind]) return fugl(FUGLER[kind]);
    if (TING[kind]) return TING[kind](mood);
    return '';
  },
  // Høyde (omtrent) for navneskilt
  height(kind) {
    if (BUKKER[kind]) return 290;
    if (FUGLER[kind]) return 140 + (FUGLER[kind].neck || 0);
    return { pannekake: 140, panne: 90, ost: 90, skreppe: 130, gran: 420, gran2: 420, stubbe: 70, gryte: 190, botte: 190, graut: 90, gull: 130, mynter: 60, mel: 100, duk: 70, dukmat: 130, kjepp: 220, gress: 100, ved: 70, flame: 180, lort: 40, troll: 470, nordenvind: 310, gris: 160 }[kind] || 340;
  },
};

/* ---------- Bakgrunner (1600 x 900) ---------- */
const GRADS = new Map();
function sky(c1, c2) { GRADS.set(c1 + c2, [c1, c2]); return `<rect width="1600" height="900" fill="url(#g_${c1.slice(1)}_${c2.slice(1)})"/>`; }
function grad(c1, c2) { return `<linearGradient id="g_${c1.slice(1)}_${c2.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`; }
function cloud(x, y, s, o) { return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o || 0.95}"><ellipse cx="0" cy="0" rx="90" ry="40" fill="#fff"/><ellipse cx="-60" cy="10" rx="60" ry="30" fill="#fff"/><ellipse cx="60" cy="8" rx="70" ry="32" fill="#fff"/><ellipse cx="10" cy="-26" rx="60" ry="36" fill="#fff"/></g>`; }
function fjell(x, y, w, h, col, snow) { return `<path d="M${x - w} ${y} L${x} ${y - h} L${x + w} ${y} Z" fill="${col}"/>` + (snow ? `<path d="M${x - w * 0.3} ${y - h * 0.7} L${x} ${y - h} L${x + w * 0.3} ${y - h * 0.7} l${-w * 0.12} ${h * 0.06} l${-w * 0.1} ${-h * 0.05} l${-w * 0.1} ${h * 0.07} l${-w * 0.12} ${-h * 0.06} Z" fill="#fff"/>` : ''); }
function grantre(x, y, s, d) {
  const g = d ? ['#184a30', '#205a3a', '#286a46'] : ['#1f5a3a', '#2a6e48', '#34805a'];
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-10" y="-40" width="20" height="40" fill="#6a4424"/><path d="M-70 -30 L0 -130 L70 -30 Z" fill="${g[0]}"/><path d="M-56 -100 L0 -190 L56 -100 Z" fill="${g[1]}"/><path d="M-40 -160 L0 -240 L40 -160 Z" fill="${g[2]}"/></g>`;
}
function bjork(x, y, s) { return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-170" width="18" height="170" fill="#f3efe6"/><path d="M-9 -130 h10 M-1 -90 h10 M-9 -50 h10" stroke="#3a3a44" stroke-width="5"/><circle cx="0" cy="-210" r="80" fill="#7cc45a"/><circle cx="-50" cy="-170" r="50" fill="#8ad068"/><circle cx="54" cy="-176" r="54" fill="#6ab84c"/></g>`; }
/* Tømmerhus med torvtak. */
function hus(x, y, s, col, door) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-150" y="-150" width="300" height="150" fill="${col || '#8a5a34'}"/><g stroke="rgba(0,0,0,.18)" stroke-width="5">${[-120, -90, -60, -30].map((a) => `<path d="M-150 ${a} H150"/>`).join('')}</g>
    <path d="M-180 -146 L0 -250 L180 -146 Z" fill="#5fae4a"/><path d="M-180 -146 L0 -250 L180 -146" stroke="#3f8a34" stroke-width="10" fill="none"/><path d="M-150 -150 L0 -232 L150 -150 Z" fill="${col || '#8a5a34'}"/><rect x="40" y="-270" width="34" height="60" fill="#8a8f98"/>
    ${door === false ? '' : `<rect x="-110" y="-100" width="64" height="100" fill="#4a3020"/>`}<rect x="30" y="-104" width="70" height="56" fill="#ffe9a8" stroke="#f3efe6" stroke-width="7"/><path d="M65 -104 v56 M30 -76 h70" stroke="#f3efe6" stroke-width="5"/></g>`;
}
function stabbur(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g fill="#6a4424"><rect x="-120" y="-60" width="22" height="60"/><rect x="98" y="-60" width="22" height="60"/><rect x="-12" y="-60" width="22" height="60"/></g><g fill="#8a8f98"><rect x="-132" y="-70" width="46" height="12"/><rect x="86" y="-70" width="46" height="12"/></g>
    <rect x="-150" y="-190" width="300" height="124" fill="#7a4a2a"/><rect x="-176" y="-300" width="352" height="116" fill="#8a5632"/><g stroke="rgba(0,0,0,.18)" stroke-width="5">${[-270, -240, -210, -160, -130, -100].map((a) => `<path d="M-170 ${a} H170"/>`).join('')}</g>
    <path d="M-210 -296 L0 -400 L210 -296 Z" fill="#5fae4a"/><path d="M-210 -296 L0 -400 L210 -296" stroke="#3f8a34" stroke-width="10" fill="none"/><rect x="-36" y="-176" width="72" height="110" fill="#3a2418"/><circle cx="22" cy="-120" r="5" fill="${GOLD}"/>
    <g fill="#b98a5a" stroke="#8a6238" stroke-width="4"><rect x="-56" y="-66" width="112" height="22"/><rect x="-66" y="-44" width="132" height="22"/><rect x="-76" y="-22" width="152" height="22"/></g></g>`;
}
function skigard(y) { let s = `<path d="M0 ${y - 30} H1600 M0 ${y - 56} H1600" stroke="#9a7a55" stroke-width="7"/>`; for (let x = 30; x < 1600; x += 110) s += `<path d="M${x} ${y} l14 -84 M${x + 30} ${y} l-14 -84" stroke="#8a6a45" stroke-width="7" stroke-linecap="round"/>`; return s; }
function back(y, col) { return `<path d="M0 ${y} Q800 ${y - 24} 1600 ${y} V900 H0 Z" fill="${col}"/>`; }
function grass(col) { return `<path d="M0 760 Q400 720 800 750 T1600 740 V900 H0 Z" fill="${col}"/>`; }
function tufts(col, pts) { return `<g stroke="${col}" stroke-width="6" stroke-linecap="round">${pts.map(([x, y]) => `<path d="M${x} ${y} l-8 -22 M${x + 8} ${y} l0 -28 M${x + 16} ${y} l8 -22"/>`).join('')}</g>`; }
function blomster(pts) { return pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${['#fff', '#ff9ab8', '#ffe066'][i % 3]}"/><circle cx="${x}" cy="${y}" r="3.5" fill="${i % 3 === 2 ? '#f08a24' : GOLD}"/>`).join(''); }
function tommer(col, col2) { return `<rect width="1600" height="900" fill="${col}"/><g stroke="${col2}" stroke-width="7">${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 74 + 30} H1600"/>`).join('')}</g>`; }
function gulv(y, col, col2) { return `<rect x="0" y="${y}" width="1600" height="${900 - y}" fill="${col}"/><g stroke="${col2}" stroke-width="5">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 + 60} ${y} L${i * 240 - 100} 900"/>`).join('')}<path d="M0 ${y} H1600"/></g>`; }
function vindu(x, y, natt) { return `<g transform="translate(${x} ${y})"><rect x="-90" y="-80" width="180" height="160" fill="${natt ? '#1f2a5a' : '#bfe6ff'}" stroke="#f3efe6" stroke-width="14"/>${natt ? '<circle cx="40" cy="-30" r="22" fill="#fff6d0"/><circle cx="-40" cy="20" r="4" fill="#fff"/><circle cx="-20" cy="-40" r="3" fill="#fff"/>' : '<path d="M-90 40 Q-30 0 20 30 T90 20 V80 H-90 Z" fill="#7fcf5e"/>'}<path d="M0 -80 V80 M-90 0 H90" stroke="#f3efe6" stroke-width="9"/></g>`; }
function peis(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-190 0 V-330 L-130 -520 H130 L190 -330 V0 Z" fill="#aab0b8"/><g stroke="#8a9099" stroke-width="5" fill="none"><path d="M-190 -110 H190 M-190 -220 H190 M-190 -330 H190 M-100 0 V-110 M60 0 V-110 M-30 -110 V-220 M110 -110 V-220 M-110 -220 V-330 M40 -220 V-330"/></g>
    <path d="M-130 0 V-170 Q0 -250 130 -170 V0 Z" fill="#2b2420"/><rect x="-210" y="-10" width="420" height="24" fill="#8a9099"/>
    <path d="M-40 -30 Q-80 -60 -50 -110 Q-40 -80 -24 -96 Q-36 -140 6 -170 Q8 -130 36 -110 Q64 -70 40 -30 Z" fill="#ff7a2a" class="flame"/><path d="M-10 -32 Q-36 -50 -20 -84 Q-8 -66 2 -100 Q26 -72 20 -44 Z" fill="#ffd23f"/></g>`;
}
const orb = (s) => (RK.sideView ? '' : s);
RK.BG = {
  // Hjemme i dalen: lite gress igjen.
  dal: () => sky('#8fd3ff', '#eaf7ff') + orb(`<circle cx="1320" cy="150" r="60" fill="#fff2a8"/>`) + cloud(300, 150, 1) + cloud(980, 110, 0.7) + fjell(350, 700, 420, 420, '#8a98b8', true) + fjell(1000, 700, 520, 500, '#7a88a8', true) + fjell(1450, 700, 360, 340, '#96a4c2', true) +
    back(690, '#c2c98a') + hus(260, 700, 0.6) + grantre(520, 705, 0.9) + grantre(1380, 700, 1) + grass('#cdd08f') + tufts('#a8b070', [[200, 830], [520, 800], [900, 840], [1260, 810], [1480, 850]]) + `<g fill="#b8b09a"><ellipse cx="700" cy="800" rx="40" ry="16"/><ellipse cx="1120" cy="850" rx="30" ry="12"/></g>`,
  // Broen over fossen. Broa ligger ved y = 650, og trollet bor under.
  bro: () => sky('#8fd3ff', '#eaf7ff') + cloud(250, 120, 0.9) + cloud(1300, 150, 0.8) + fjell(300, 520, 420, 330, '#8a98b8', true) + fjell(1250, 520, 460, 380, '#7a88a8', true) +
    `<path d="M330 380 H1270 V900 H330 Z" fill="#5a646e"/><path d="M560 300 H1040 L1100 860 H500 Z" fill="#9ad4f2"/><g stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8">${[600, 680, 760, 840, 920, 1000].map((x, i) => `<path d="M${x} ${330 + (i % 3) * 40} V${520 + (i % 2) * 90} M${x + 30} ${600 + (i % 3) * 30} V${760 - (i % 2) * 40}"/>`).join('')}</g>` +
    `<path d="M0 380 H420 Q520 380 560 300 L500 860 H0 Z" fill="#6f7a84"/><path d="M1600 380 H1180 Q1080 380 1040 300 L1100 860 H1600 Z" fill="#6f7a84"/>` +
    `<path d="M0 520 Q200 500 330 520 V900 H0 Z" fill="#7a8690"/><path d="M1600 520 Q1400 500 1270 520 V900 H1600 Z" fill="#7a8690"/>` +
    `<rect x="300" y="790" width="1000" height="110" fill="#4aa6dc"/><g fill="#fff" opacity=".85">${[520, 640, 760, 880, 1000, 1080].map((x, i) => `<ellipse cx="${x}" cy="${800 + (i % 2) * 14}" rx="60" ry="16"/>`).join('')}</g>` +
    `<path d="M0 650 Q180 636 340 650 L300 900 H0 Z" fill="#7fcf5e"/><path d="M1600 650 Q1420 636 1260 650 L1300 900 H1600 Z" fill="#5fbf4a"/><path d="M0 900 V700 H318 L300 900 Z" fill="#6aa24e" opacity=".5"/>` +
    grantre(90, 640, 1) + grantre(1520, 640, 1.1) + grantre(1400, 645, 0.8) +
    `<g stroke="#6a4424" stroke-width="12" stroke-linecap="round">${[330, 520, 710, 900, 1090, 1270].map((x) => `<path d="M${x} 650 V560"/>`).join('')}<path d="M330 566 H1270"/></g>` +
    `<rect x="300" y="646" width="1000" height="34" rx="8" fill="#9a6a3a"/><g stroke="#6a4424" stroke-width="4">${Array.from({ length: 19 }, (_, i) => `<path d="M${350 + i * 50} 646 v34"/>`).join('')}</g><path d="M330 680 L420 760 M1270 680 L1180 760" stroke="#6a4424" stroke-width="16" stroke-linecap="round"/>` +
    `<rect x="0" y="862" width="1600" height="38" fill="#5a646e"/>`,
  // Seteren: grønt, saftig gress.
  seter: () => sky('#7cc8ff', '#eaffd8') + orb(`<circle cx="260" cy="150" r="64" fill="#fff2a8"/>`) + cloud(700, 130, 1) + cloud(1350, 170, 0.8) + fjell(500, 690, 460, 420, '#8a98b8', true) + fjell(1200, 690, 520, 470, '#7a88a8', true) +
    back(680, '#7fcf5e') + hus(1240, 700, 0.8) + grantre(980, 700, 1) + grantre(160, 700, 1.1) + grantre(60, 720, 0.8) + skigard(716) + grass('#5fbf4a') +
    tufts('#3f9a3a', [[160, 820], [420, 790], [700, 840], [980, 800], [1280, 840], [1500, 800]]) + blomster([[240, 800], [560, 850], [820, 790], [1100, 850], [1400, 790], [360, 860]]),
  // Stua til kona: peis og åpen dør.
  stue: () => tommer('#a8703f', '#8e5c32') + gulv(760, '#c99a66', '#a87c4c') + `<rect x="70" y="330" width="250" height="430" fill="#bfe6ff"/><path d="M70 640 Q200 600 320 640 V760 H70 Z" fill="#7fcf5e"/><path d="M150 760 Q200 660 260 640 L300 640 Q260 700 250 760 Z" fill="#d9b880"/><rect x="60" y="320" width="270" height="446" fill="none" stroke="#5a3a20" stroke-width="18"/><path d="M320 330 L420 300 V790 L320 760 Z" fill="#6a4424"/>` +
    vindu(620, 380) + peis(1260, 770) + `<g transform="translate(900 300)"><rect x="-90" y="0" width="180" height="12" fill="#5a3a20"/><circle cx="-50" cy="-22" r="22" fill="#e8e2d6"/><rect x="0" y="-50" width="30" height="50" fill="#3f5f8a"/><rect x="44" y="-36" width="30" height="36" fill="#c8343d"/></g>`,
  // Veien bortover.
  vei: () => sky('#8fd3ff', '#f4ffe0') + cloud(350, 140, 1) + cloud(1150, 110, 0.8) + `<path d="M0 620 Q300 480 700 600 T1600 560 V900 H0 Z" fill="#a8d88a"/>` + back(690, '#8fd070') + hus(1380, 690, 0.5, '#b8323b') + bjork(180, 720, 1) + bjork(1080, 700, 0.8) + skigard(720) + grass('#79c15a') +
    `<path d="M0 790 Q400 760 800 790 T1600 780 V900 H0 Z" fill="#d9b880"/><g fill="#c4a06a">${[[200, 840], [600, 820], [1000, 850], [1400, 826]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="26" ry="8"/>`).join('')}</g>`,
  // Skogen med bekken.
  bekk: () => sky('#a8dcc8', '#eafcd6') + back(680, '#7ab860') + [60, 200, 330, 470, 600, 1340, 1470, 1580].map((x, i) => grantre(x, 700 + (i % 2) * 14, 1.1 + (i % 3) * 0.2, true)).join('') + grass('#6db552') +
    `<path d="M940 640 Q900 760 880 900 H1200 Q1180 760 1100 640 Z" fill="#4aa6dc"/><g stroke="#fff" stroke-width="7" fill="none" opacity=".7"><path d="M960 720 q30 -14 60 0 M990 800 q40 -16 80 0 M930 860 q40 -16 80 0 M1090 760 q20 -10 40 0"/></g><g fill="#9aa0ad"><ellipse cx="900" cy="760" rx="30" ry="14"/><ellipse cx="1170" cy="820" rx="34" ry="16"/></g>` + tufts('#3f9a3a', [[200, 820], [560, 850], [1360, 830]]),
  // Gården til bonden, med skogen bak.
  gard: () => sky('#8fd3ff', '#f4ffe0') + cloud(300, 130, 1) + cloud(1200, 100, 0.7) + back(680, '#86c66a') + [700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1590].map((x, i) => grantre(x, 690 + (i % 2) * 10, 1.2 + (i % 3) * 0.25, true)).join('') + hus(300, 720, 1) + skigard(730) + grass('#79c15a') + tufts('#5a9a44', [[700, 830], [1100, 800], [1450, 850]]),
  // Granskogen.
  granskog: () => sky('#9ad0b8', '#dff5d0') + back(650, '#4f8a4a') + Array.from({ length: 13 }, (_, i) => grantre(i * 130 + 30, 660 + (i % 2) * 14, 1.5 + (i % 3) * 0.3, true)).join('') + `<path d="M0 720 Q400 690 800 712 T1600 706 V900 H0 Z" fill="#5f9a4f"/>` + grantre(70, 800, 1.9) + grantre(1540, 810, 2) + tufts('#3f7a3a', [[300, 820], [640, 850], [1000, 800], [1300, 850]]) + `<g fill="#c8343d"><circle cx="420" cy="838" r="12"/><circle cx="1180" cy="826" r="12"/></g><g fill="#f3efe6"><rect x="416" y="838" width="8" height="16"/><rect x="1176" y="826" width="8" height="16"/></g>`,
  // Inne i berget hos trollet.
  berg: () => `<rect width="1600" height="900" fill="#3a3440"/><g fill="#2e2934">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 - 20} 0 l70 ${120 + (i % 3) * 60} l70 ${-120 - (i % 3) * 60} Z"/>`).join('')}</g><path d="M0 250 Q200 200 330 330 Q420 470 400 760 H0 Z M1600 250 Q1400 200 1270 330 Q1180 470 1200 760 H1600 Z" fill="#4a4452"/>` +
    `<circle cx="800" cy="520" r="330" fill="#ffb84a" opacity=".12"/><circle cx="800" cy="560" r="200" fill="#ffb84a" opacity=".12"/>` + `<path d="M0 760 Q800 730 1600 760 V900 H0 Z" fill="#5a5260"/><g fill="#4a4452">${[[240, 830], [700, 860], [1150, 820], [1460, 850]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="50" ry="14"/>`).join('')}</g>`,
  // Stabburet hjemme hos gutten.
  stabbur: () => sky('#9edcff', '#f4ffe0') + cloud(260, 150, 1) + cloud(820, 100, 0.7) + fjell(1300, 690, 460, 330, '#8a98b8', true) + back(680, '#86c66a') + hus(250, 720, 0.95) + grantre(560, 700, 1.1) + grantre(1500, 700, 1.3) + stabbur(1080, 790, 1) + grass('#79c15a') + `<rect x="1004" y="760" width="152" height="40" fill="#b98a5a" stroke="#8a6238" stroke-width="4"/>` + tufts('#5a9a44', [[300, 830], [700, 850], [1400, 840]]),
  // Langt mot nord, der nordenvinden bor.
  vindfjell: () => sky('#6fa8dc', '#e6f2ff') + fjell(260, 720, 420, 520, '#a8b8d8', true) + fjell(820, 720, 560, 600, '#98a8cc', true) + fjell(1380, 720, 440, 480, '#b0c0de', true) + `<g fill="#fff" opacity=".9">${[[200, 200], [500, 120], [760, 260], [1100, 160], [1400, 240], [960, 90], [340, 330], [1260, 340]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5"/>`).join('')}</g>` +
    `<path d="M0 700 Q400 660 800 690 T1600 680 V900 H0 Z" fill="#eef6ff"/><path d="M0 790 Q400 760 800 790 T1600 780 V900 H0 Z" fill="#dce9f8"/><g fill="#c2d8f2">${[[300, 840], [900, 860], [1350, 830]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="80" ry="12"/>`).join('')}</g>` + grantre(120, 800, 1.2),
  // Hos gjestgiveren: langbord og benk.
  kro: () => tommer('#8e5c32', '#77492a') + gulv(770, '#b98a5a', '#96693e') + vindu(300, 360, true) + `<g transform="translate(1340 420)"><rect x="-70" y="-10" width="140" height="14" fill="#5a3a20"/><rect x="-10" y="-70" width="20" height="60" fill="#f3efe6"/><path d="M0 -70 q-14 -22 0 -44 q14 22 0 44 Z" fill="#ffb84a" class="flame"/><circle cx="0" cy="-90" r="70" fill="#ffb84a" opacity=".15"/></g>` +
    `<g><rect x="520" y="620" width="620" height="30" rx="6" fill="#6a4424"/><rect x="560" y="650" width="26" height="150" fill="#5a3a20"/><rect x="1074" y="650" width="26" height="150" fill="#5a3a20"/><path d="M586 720 H1074" stroke="#5a3a20" stroke-width="14"/></g>` +
    `<g><rect x="60" y="700" width="330" height="24" rx="6" fill="#7a5230"/><rect x="84" y="724" width="22" height="76" fill="#5a3a20"/><rect x="344" y="724" width="22" height="76" fill="#5a3a20"/></g>`,
};
RK.SKY = { dal: '#8fd3ff', bro: '#8fd3ff', seter: '#7cc8ff', stue: '#a8703f', vei: '#8fd3ff', bekk: '#a8dcc8', gard: '#8fd3ff', granskog: '#9ad0b8', berg: '#3a3440', stabbur: '#9edcff', vindfjell: '#6fa8dc', kro: '#8e5c32' };
RK.GROUND = { dal: '#cdd08f', bro: '#5a646e', seter: '#5fbf4a', stue: '#c99a66', vei: '#d9b880', bekk: '#6db552', gard: '#79c15a', granskog: '#5f9a4f', berg: '#5a5260', stabbur: '#79c15a', vindfjell: '#dce9f8', kro: '#b98a5a' };
RK.BG_DEFS = () => { for (const f of Object.values(RK.BG)) f(); return [...GRADS.values()].map(([a, b]) => grad(a, b)).join(''); };
})();
