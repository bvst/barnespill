'use strict';
/* Sang Thong – tegninger (SVG). Figurene står med føttene i (0,0) og er ca. 330 høye.
   Stilen er enkel og inspirert av thai khon-dans: spisse gullkroner, gullbrystplater og sterke farger. */
var RK = window.RK = window.RK || {};
(function () {
const GOLD = '#F5C242', GOLD2 = '#D99A1E', RED = '#D6333F', GOLD0 = GOLD, GOLD20 = GOLD2, RED0 = RED, INK = '#3a2430';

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
  const GOLD = o.plain ? 'rgba(0,0,0,.18)' : o.trim || GOLD0, GOLD2 = o.plain || o.trim ? 'rgba(0,0,0,.2)' : GOLD20, RED = o.plain || o.trim ? GOLD : RED0;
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
  else if (!o.bare && !o.plain) s += `<path d="M-30 -205 Q0 -168 30 -205 Q0 -186 -30 -205 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/><path d="M-40 -150 L40 -180" stroke="${GOLD}" stroke-width="6"/>`;
  // hals
  s += `<rect x="-11" y="-228" width="22" height="26" fill="${sk}"/>`;
  s += `<path d="M-34 -210 Q0 -190 34 -210" stroke="${GOLD}" stroke-width="8" fill="none"/>`;
  return s;
}
function arm(sk, side, angle, extra, noband) {
  // side -1 venstre, 1 høyre. angle i grader (0 = rett ned)
  const x = side * 46;
  return `<g transform="translate(${x} -196) rotate(${-side * angle})"><rect x="-11" y="-4" width="22" height="92" rx="11" fill="${sk}"/>${noband ? '' : `<rect x="-13" y="48" width="26" height="8" rx="3" fill="${GOLD}"/>`}<circle cx="0" cy="92" r="13" fill="${sk}"/>${extra || ''}</g>`;
}
function bow() {
  return `<g transform="translate(0 92)"><path d="M-6 -110 Q52 0 -6 110" stroke="#8b4a1f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-6 -110 L-6 110" stroke="#f3eada" stroke-width="2"/><circle cx="-6" cy="-110" r="5" fill="${GOLD}"/><circle cx="-6" cy="110" r="5" fill="${GOLD}"/></g>`;
}
function head(sk, mood, opt) {
  opt = opt || {};
  let s = `<g transform="translate(0 -262)">`;
  s += `<ellipse cx="-38" cy="4" rx="8" ry="12" fill="${sk}"/><ellipse cx="38" cy="4" rx="8" ry="12" fill="${sk}"/>`;
  if (!opt.plain && !opt.trim) s += `<path d="M-38 10 l0 18 M38 10 l0 18" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/><circle cx="-38" cy="30" r="5" fill="${RED}"/><circle cx="38" cy="30" r="5" fill="${RED}"/>`;
  s += `<ellipse cx="0" cy="0" rx="38" ry="42" fill="${sk}"/>`;
  if (opt.blush) s += `<ellipse cx="-22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".45"/><ellipse cx="22" cy="14" rx="8" ry="5" fill="#ff8a9a" opacity=".45"/>`;
  if (opt.beard) s += `<path d="M-30 14 Q-26 66 0 74 Q26 66 30 14 Q0 30 -30 14 Z" fill="${opt.beard}"/>`;
  s += eyes(0, -4, mood, opt.big, opt.eyeCol);
  s += mouth(0, opt.beard ? 22 : 20, mood, opt.fangs);
  if (opt.lips) s += `<path d="M-13 18 Q0 12 13 18 Q0 32 -13 18 Z" fill="${opt.lips}"/>`;
  const HAIR = '#2b2140', GREY = '#e8e6e0';
  if (opt.crown === 'topknot') s += `<path d="M-38 -14 Q0 -52 38 -14 Q0 -30 -38 -14 Z" fill="${HAIR}"/><circle cx="0" cy="-52" r="17" fill="${HAIR}"/><rect x="-12" y="-42" width="24" height="8" rx="4" fill="${GOLD0}"/>`;
  else if (opt.crown === 'curly') s += `<g fill="#1c1a22">${[[-36, -14], [-26, -32], [-8, -42], [12, -42], [28, -30], [37, -12], [-40, 6], [40, 6], [0, -30], [-18, -22], [18, -22]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="13"/>`).join('')}</g><g transform="translate(40 -8)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-9" rx="6" ry="10" fill="${RED0}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="${GOLD0}"/></g>`;
  else if (opt.crown === 'bun' || opt.crown === 'greybun') s += `<path d="M-39 -6 Q-40 -50 0 -48 Q40 -50 39 -6 Q20 -30 0 -30 Q-20 -30 -39 -6 Z" fill="${opt.crown === 'bun' ? HAIR : GREY}"/><circle cx="0" cy="-54" r="15" fill="${opt.crown === 'bun' ? HAIR : GREY}"/>`;
  else if (opt.crown === 'grey') s += `<path d="M-39 -6 Q-40 -46 0 -44 Q40 -46 39 -6 Q20 -26 0 -26 Q-20 -26 -39 -6 Z" fill="${GREY}"/>`;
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
  s += arm(o.skin, -1, o.armL || 10, '', o.plain || o.trim);
  s += body(o);
  s += arm(o.skin, 1, o.armR || 10, o.bow ? bow() : o.staff ? `<rect x="-5" y="-120" width="10" height="320" rx="5" fill="#8b5a2b"/>` : '', o.plain || o.trim);
  s += head(o.skin, mood, o);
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

function fish(col) {
  return `<g><path d="M-50 0 Q0 -40 50 0 Q0 40 -50 0 Z" fill="${col || '#ff9a4a'}"/><path d="M-44 0 L-84 -28 L-74 0 L-84 28 Z" fill="${col || '#ff9a4a'}"/><circle cx="26" cy="-6" r="6" fill="#fff"/><circle cx="28" cy="-6" r="3" fill="${INK}"/><path d="M0 -20 Q10 0 0 20" stroke="rgba(0,0,0,.2)" stroke-width="4" fill="none"/></g>`;
}
function stone() {
  return `<g><circle cx="0" cy="-45" r="85" fill="transparent"/><path d="M-70 0 Q-90 -50 -40 -80 Q10 -110 60 -70 Q100 -30 70 0 Z" fill="#9aa0ad" stroke="#6f7582" stroke-width="5"/><path d="M-30 -60 q20 -14 44 -4 M10 -30 q20 -6 34 8" stroke="#c9ced8" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
}
function flame() {
  return `<g class="flame"><circle cx="0" cy="-60" r="80" fill="transparent"/><path d="M0 0 Q-70 -30 -40 -100 Q-30 -70 -14 -84 Q-30 -140 10 -180 Q10 -130 40 -110 Q70 -70 40 -20 Q30 0 0 0 Z" fill="#ff7a2a"/><path d="M0 -4 Q-36 -26 -18 -70 Q-6 -50 4 -90 Q30 -60 22 -22 Q16 -4 0 -4 Z" fill="#ffd23f"/></g>`;
}
function star() { return `<g class="sparkly"><circle cx="0" cy="-40" r="80" fill="transparent"/><path d="M0 -90 L14 -54 L52 -54 L22 -30 L34 6 L0 -16 L-34 6 L-22 -30 L-52 -54 L-14 -54 Z" fill="#fff6a8" stroke="${GOLD}" stroke-width="5"/></g>`; }
function bush(v) {
  return `<g class="bush"><ellipse cx="0" cy="-60" rx="120" ry="70" fill="#2f8a4a"/><ellipse cx="-70" cy="-50" rx="70" ry="52" fill="#3aa257"/><ellipse cx="70" cy="-46" rx="72" ry="50" fill="#36994f"/><ellipse cx="10" cy="-100" rx="74" ry="56" fill="#46b464"/>
    <g fill="#ffb3c7">${[[-60, -80], [40, -120], [80, -60], [-20, -40]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="8"/>`).join('')}</g></g>`;
}
/* Folk. Kongelige har gullpynt; vanlige folk (plain) har ingen pynt. */
const PEOPLE = {
  // Phra Sang som gutt (hårtopp, slik thailandske barn hadde før) og som gullprins
  sangboy: { skin: '#f4d2ae', top: '#f4d2ae', pants: '#d6333f', crown: 'topknot', blush: true, trim: '#e2a531', bare: true },
  sang:    { skin: '#f7cf52', top: '#e9b730', pants: '#d6333f', crown: 'chada', gold: true },
  sangstaff: { skin: '#f7cf52', top: '#e9b730', pants: '#d6333f', crown: 'chada', gold: true, staff: true, armR: 6 },
  // Chao Ngo: forkledningen. Mørk hud, krøllete hår og røde blomster bak øret.
  ngo:     { skin: '#353c3a', top: '#353c3a', pants: '#c3443c', crown: 'curly', lips: '#e0434f', trim: '#8b5a2b', bare: true, staff: true, armR: 6, big: true, eyeCol: '#3a2430' },
  yotsawimon: { skin: '#f0c9a0', top: '#7d4cc2', pants: '#d6333f', crown: 'king', beard: '#5a4636', cape: '#5b2f95' },
  chanthewi: { skin: '#f4d2ae', top: '#3e6fd1', pants: '#2b5fae', sash: '#f5c242', female: true, crown: 'small', blush: true },
  // Moren i skogen og på kjøkkenet: enkle klær
  mother:  { skin: '#f4d2ae', top: '#b98a5a', pants: '#8a5f3a', sash: '#d9b880', female: true, crown: 'bun', blush: true, plain: true },
  chantha: { skin: '#f2cfa8', top: '#b8326a', pants: '#7d4cc2', sash: '#f5c242', female: true, crown: 'small' },
  ta:      { skin: '#e3b78c', top: '#7a8f6a', pants: '#5a6a8a', crown: 'grey', beard: '#f3f0ea', plain: true, staff: true, armR: 6 },
  yai:     { skin: '#e8bd94', top: '#a86a8a', pants: '#6a4a7a', sash: '#d9c0cf', female: true, crown: 'greybun', plain: true },
  // Phanthurat: jak-dama som ser ut som et menneske, og slik hun egentlig er
  phanthurat: { skin: '#f2cfa8', top: '#2f7a46', pants: '#1f5e47', sash: '#f5c242', female: true, crown: 'small', blush: true },
  phanthuratyak: { skin: '#58b368', top: '#2f7a46', pants: '#1f5e47', sash: '#f5c242', female: true, crown: 'yak', fangs: true, big: true, eyeCol: '#c0283a' },
  yakmaid: { skin: '#f0c9a0', top: '#7a3a2a', pants: '#4b2d7f', sash: '#e2a531', female: true, crown: 'bun' },
  samon:   { skin: '#f0c9a0', top: '#2b5fae', pants: '#e2a531', crown: 'king', beard: '#e8e2d6', cape: '#1f4a7a' },
  montha:  { skin: '#f2cfa8', top: '#e2a531', pants: '#c3443c', sash: '#fff0c4', female: true, crown: 'small' },
  rochana: { skin: '#f4d2ae', top: '#e85a77', pants: '#b8326a', sash: '#f6a6b9', female: true, crown: 'small', blush: true },
  sis1: { skin: '#f4d2ae', top: '#3e6fd1', pants: '#2b5fae', sash: '#9ad8ff', female: true, crown: 'small' },
  sis2: { skin: '#f2cfa8', top: '#3aa257', pants: '#2f7a46', sash: '#b6ecc7', female: true, crown: 'small' },
  sis3: { skin: '#f4d2ae', top: '#e2a531', pants: '#c98a13', sash: '#fff0c4', female: true, crown: 'small' },
  sis4: { skin: '#f2cfa8', top: '#7d4cc2', pants: '#5b2f95', sash: '#d9c0ff', female: true, crown: 'small' },
  sis5: { skin: '#f4d2ae', top: '#f08a24', pants: '#c3443c', sash: '#ffd9a8', female: true, crown: 'small' },
  sis6: { skin: '#f2cfa8', top: '#3fb5a6', pants: '#2a8a7e', sash: '#c4f3ec', female: true, crown: 'small' },
  prince1: { skin: '#f0c9a0', top: '#3e6fd1', pants: '#2b5fae', crown: 'chada' },
  prince2: { skin: '#eab64a', top: '#3aa257', pants: '#7d4cc2', crown: 'chada' },
  prince3: { skin: '#f0c9a0', top: '#c3443c', pants: '#2f7a46', crown: 'chada' },
  sangteen: { skin: '#f4d2ae', top: '#e9b730', pants: '#d6333f', crown: 'band', blush: true },
  kid1: { skin: '#e8bd94', top: '#e8bd94', pants: '#3e6fd1', crown: 'topknot', plain: true, bare: true },
  kid2: { skin: '#f0c9a0', top: '#f0c9a0', pants: '#3aa257', crown: 'topknot', plain: true, bare: true },
  hon: { skin: '#e8bd94', top: '#f3f0ea', pants: '#f3f0ea', crown: 'grey', beard: '#f3f0ea', plain: true },
  indra:   { skin: '#58b368', top: '#f5c242', pants: '#e85a77', crown: 'chada' },
  nagaking: { skin: '#58b368', top: '#2f7a46', pants: '#e2a531', crown: 'king' },
};

/* Gullskjellet: en konkylie (hoi sang). open = sprukket i to. */
function conch(open) {
  const g = '#f7cf52', g2 = '#c98a13';
  if (open) return `<g><path d="M-120 0 Q-130 -60 -70 -70 L-40 -30 L-20 -60 L0 0 Z" fill="${g}" stroke="${g2}" stroke-width="5"/><path d="M30 0 L50 -50 L80 -20 L110 -66 Q150 -40 130 0 Z" fill="${g}" stroke="${g2}" stroke-width="5"/></g>`;
  return `<g class="sparkly"><circle cx="0" cy="-70" r="120" fill="transparent"/><path d="M-110 -50 Q-120 -130 -30 -140 Q70 -150 110 -90 L150 -70 L110 -40 Q60 10 -30 0 Q-100 -4 -110 -50 Z" fill="${g}" stroke="${g2}" stroke-width="6"/>
    <path d="M-110 -50 Q-150 -70 -170 -40 Q-140 -30 -106 -30 Z" fill="${g2}"/><path d="M-60 -126 Q-80 -70 -50 -12 M-10 -138 Q-36 -70 0 -2 M40 -134 Q16 -74 50 -10" stroke="${g2}" stroke-width="5" fill="none"/>
    <path d="M70 -96 Q100 -70 76 -36" stroke="#fff6c9" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;
}
/* Brønn med gull eller sølv. */
function well(col, col2) {
  return `<g><circle cx="0" cy="-70" r="140" fill="transparent"/><path d="M-120 0 L-130 -90 L130 -90 L120 0 Z" fill="#b9b2a6" stroke="#8a8478" stroke-width="5"/><g stroke="#8a8478" stroke-width="4">${[-80, -30, 20, 70].map((x) => `<path d="M${x} -90 V0"/>`).join('')}<path d="M-126 -46 H126"/></g>
    <ellipse cx="0" cy="-92" rx="132" ry="34" fill="#d6cfc2" stroke="#8a8478" stroke-width="5"/><g class="sparkly"><ellipse cx="0" cy="-92" rx="108" ry="24" fill="${col}"/><path d="M-60 -96 q30 -12 60 0 M10 -86 q30 -10 56 0" stroke="${col2}" stroke-width="5" fill="none" stroke-linecap="round"/></g></g>`;
}
/* Blomsterkrans (phuang malai). */
function garland() {
  return `<g class="sparkly"><circle cx="0" cy="-60" r="100" fill="transparent"/>${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 50).toFixed(1)}" cy="${(-70 + Math.sin(a) * 50).toFixed(1)}" r="13" fill="${i % 2 ? '#fff' : '#fff3c9'}" stroke="#e2c98a" stroke-width="2"/>`; }).join('')}
    <circle cx="0" cy="-14" r="12" fill="${RED}"/><path d="M0 -4 v34 M-8 -4 l-6 30 M8 -4 l6 30" stroke="${RED}" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="-124" r="10" fill="#ff9ab8"/></g>`;
}
function horse(mood, c) {
  c = c || '#f4f1ea'; const c2 = '#d8d2c6', m = '#8b5a2b';
  let s = `<rect x="-90" y="-130" width="22" height="130" rx="9" fill="${c2}"/><rect x="60" y="-130" width="22" height="130" rx="9" fill="${c2}"/><rect x="-60" y="-130" width="22" height="130" rx="9" fill="${c}"/><rect x="88" y="-130" width="22" height="130" rx="9" fill="${c}"/>`;
  s += `<ellipse cx="10" cy="-160" rx="120" ry="60" fill="${c}"/><path d="M-106 -180 q-50 10 -40 90" stroke="${m}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M-40 -212 L70 -212 L60 -130 L-30 -130 Z" fill="${RED}" stroke="${GOLD}" stroke-width="6"/>`;
  s += `<path d="M80 -190 L120 -300 L170 -290 L140 -170 Z" fill="${c}"/><path d="M84 -200 L122 -306 L100 -300 L66 -196 Z" fill="${m}"/>`;
  s += `<g transform="translate(160 -310)"><path d="M-20 -30 l6 -30 l14 26 Z" fill="${c}"/><ellipse cx="14" cy="0" rx="50" ry="30" fill="${c}"/><ellipse cx="50" cy="8" rx="20" ry="16" fill="${c2}"/><circle cx="58" cy="6" r="4" fill="${INK}"/><circle cx="6" cy="-8" r="7" fill="${INK}"/><circle cx="8" cy="-10" r="2.2" fill="#fff"/><path d="M-30 -4 H60" stroke="${GOLD}" stroke-width="5"/></g>`;
  return s;
}
/* Phra Sang på hesten. */
function rider(mood) {
  return horse(mood) + `<g transform="translate(10 -150) scale(.72)">${person(PEOPLE.sang, mood)}</g><path d="M-30 -214 L60 -214 L56 -180 L-26 -180 Z" fill="${RED}" stroke="${GOLD}" stroke-width="5"/><g transform="translate(70 -250) rotate(30)"><rect x="-5" y="-10" width="10" height="170" rx="5" fill="#8b5a2b"/><path d="M-5 150 q-30 20 -40 0" stroke="#8b5a2b" stroke-width="12" fill="none" stroke-linecap="round"/></g>`;
}
function ball() { return `<g class="sparkly"><circle cx="0" cy="-40" r="90" fill="transparent"/><circle cx="0" cy="-40" r="40" fill="#fff6d0" stroke="${GOLD2}" stroke-width="6"/><path d="M-36 -52 Q0 -30 36 -52 M-30 -18 Q0 -40 30 -18" stroke="${RED}" stroke-width="5" fill="none"/></g>`; }
/* En bit fak (vintermelon) med et lite bilde skåret inn. */
function gourd(n) {
  const pics = ['🐚', '🌳', '🐔', '👦', '💂', '⛵', '🌊'];
  return `<g><circle cx="0" cy="-50" r="80" fill="transparent"/><rect x="-54" y="-104" width="108" height="104" rx="18" fill="#e8f6d0" stroke="#7fb25a" stroke-width="8"/><text x="0" y="-32" text-anchor="middle" font-size="56">${pics[(n || 1) - 1]}</text></g>`;
}
function pot() {
  return `<g><path d="M-110 -110 Q-130 0 -60 0 H60 Q130 0 110 -110 Z" fill="#6b4a3a" stroke="#4a3226" stroke-width="6"/><ellipse cx="0" cy="-110" rx="112" ry="26" fill="#f3e3a8" stroke="#4a3226" stroke-width="6"/><g fill="#cfe8b0">${[[-50, -112], [0, -104], [46, -114]].map(([a, b]) => `<rect x="${a - 14}" y="${b - 10}" width="28" height="20" rx="5"/>`).join('')}</g>
    <path d="M-40 -150 q-16 -30 0 -60 M10 -150 q-16 -30 0 -60 M56 -150 q-16 -30 0 -60" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
}
/* Krystallskoene som kan fly. */
function shoes() {
  return `<g class="sparkly"><circle cx="0" cy="-40" r="100" fill="transparent"/>${[-46, 34].map((x) => `<path d="M${x - 30} -10 Q${x - 34} -50 ${x} -50 L${x + 50} -30 Q${x + 70} -14 ${x + 50} 0 H${x - 20} Q${x - 30} 0 ${x - 30} -10 Z" fill="#bfe9ff" stroke="#5fb8e8" stroke-width="5"/><path d="M${x + 50} -30 q22 -22 10 -40" stroke="#5fb8e8" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${x - 16} -34 l20 6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`).join('')}</g>`;
}
function staff() { return `<g class="sparkly"><rect x="-70" y="-260" width="140" height="260" fill="transparent"/><rect x="-7" y="-250" width="14" height="250" rx="7" fill="#8b5a2b"/><circle cx="0" cy="-254" r="16" fill="${GOLD}" stroke="${GOLD2}" stroke-width="4"/><rect x="-10" y="-120" width="20" height="10" fill="${GOLD}"/></g>`; }
/* Ngo-forkledningen når ingen har den på. */
function ngoskin() {
  return `<g class="sparkly"><circle cx="0" cy="-110" r="130" fill="transparent"/><path d="M-50 -90 Q-70 -20 -40 0 H40 Q70 -20 50 -90 Z" fill="#353c3a"/><g transform="translate(0 150)">${head('#353c3a', 'happy', PEOPLE.ngo)}</g></g>`;
}
function hen() {
  return `<g><circle cx="0" cy="-50" r="80" fill="transparent"/><path d="M-10 0 v-24 M14 0 v-24" stroke="#f08a24" stroke-width="6"/><ellipse cx="0" cy="-54" rx="52" ry="38" fill="#fff" stroke="#d8d2c6" stroke-width="4"/><path d="M-46 -64 l-30 -26 l8 36 Z" fill="#e8e2d6"/><circle cx="44" cy="-90" r="24" fill="#fff" stroke="#d8d2c6" stroke-width="4"/><path d="M34 -112 q6 -14 14 0 q6 -12 12 2" fill="${RED}"/><path d="M64 -90 l22 6 l-22 8 Z" fill="#f08a24"/><circle cx="50" cy="-94" r="4" fill="${INK}"/><path d="M-16 -56 q20 16 40 -4" stroke="#d8d2c6" stroke-width="5" fill="none"/></g>`;
}
/* Ris som ligger til tørk på en matte. */
function ricemat() {
  return `<g><rect x="-170" y="-26" width="340" height="30" rx="8" fill="#c99a5b" stroke="#a07a3f" stroke-width="5"/><ellipse cx="0" cy="-26" rx="150" ry="22" fill="#fff8dc"/><g fill="#f0e2a8">${[[-90, -30], [-30, -36], [40, -30], [100, -32], [0, -22]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="10" ry="4"/>`).join('')}</g></g>`;
}
function boat() {
  return `<g class="sparkly"><path d="M-190 -60 Q-200 -10 -120 0 H120 Q200 -10 230 -90 Q180 -50 120 -56 H-120 Q-170 -56 -190 -60 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="6"/><path d="M230 -90 q14 -40 -16 -60 q4 30 -20 44" fill="${GOLD}" stroke="${GOLD2}" stroke-width="5"/><path d="M-120 -30 H120" stroke="${GOLD2}" stroke-width="5"/></g>`;
}
/* Naga: stor slange med krone. */
function naga() {
  const c = '#3aa257';
  return `<g><path d="M-200 -20 Q-140 -110 -70 -40 Q0 30 60 -50 Q100 -120 60 -200" stroke="${c}" stroke-width="54" fill="none" stroke-linecap="round"/><path d="M-200 -20 Q-140 -110 -70 -40 Q0 30 60 -50 Q100 -120 60 -200" stroke="#f5c242" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="6 30"/>
    <g transform="translate(56 -230)"><path d="M-40 10 L-56 -50 L-24 -24 L0 -80 L24 -24 L56 -50 L40 10 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="4"/><ellipse cx="0" cy="20" rx="56" ry="44" fill="${c}"/><circle cx="-20" cy="10" r="11" fill="#fff"/><circle cx="20" cy="10" r="11" fill="#fff"/><circle cx="-18" cy="10" r="5" fill="${INK}"/><circle cx="22" cy="10" r="5" fill="${INK}"/><path d="M-18 38 Q0 50 18 38" stroke="${INK}" stroke-width="4" fill="none"/><path d="M0 46 v16 l-6 8 M0 62 l6 8" stroke="${RED}" stroke-width="4" fill="none"/></g></g>`;
}
function flower() { return `<g><circle cx="0" cy="-40" r="70" fill="transparent"/><path d="M0 0 V-40" stroke="#2f8a4a" stroke-width="7"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-64" rx="13" ry="22" fill="${RED}" transform="rotate(${a} 0 -44)"/>`).join('')}<circle cx="0" cy="-44" r="9" fill="${GOLD}"/></g>`; }
/* Steinen der Phanthurat skrev trylleverset. */
function mantrastone() {
  return `<g class="sparkly"><path d="M-110 0 Q-140 -90 -60 -150 Q20 -190 90 -140 Q150 -80 110 0 Z" fill="#9aa0ad" stroke="#6f7582" stroke-width="6"/><g fill="${GOLD}" font-size="40" font-weight="700" text-anchor="middle" lang="th"><text x="-10" y="-90">มนตร์</text></g><path d="M-60 -50 h110 M-50 -26 h90" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/></g>`;
}

RK.art = {
  actor(kind, mood) {
    mood = mood || 'calm';
    if (PEOPLE[kind]) { const p = person(PEOPLE[kind], mood); return PEOPLE[kind].gold ? `<g class="sparkly">${p}</g>` : p; }
    switch (kind) {
      case 'conch': return conch();
      case 'conchopen': return conch(true);
      case 'wellgold': return well('#f7cf52', '#fff6c9');
      case 'wellsilver': return well('#dfe6ee', '#ffffff');
      case 'garland': return garland();
      case 'horse': return horse(mood);
      case 'rider': return rider(mood);
      case 'ball': return ball();
      case 'pot': return pot();
      case 'shoes': return shoes();
      case 'staff': return staff();
      case 'ngoskin': return ngoskin();
      case 'hen': return hen();
      case 'ricemat': return ricemat();
      case 'boat': return boat();
      case 'naga': return naga();
      case 'flower': return flower();
      case 'mantrastone': return mantrastone();
      case 'deer': return deer();
      case 'fish': return fish();
      case 'fish2': return fish('#5fb8e8');
      case 'fish3': return fish('#f2b632');
      case 'bush': return bush();
      case 'flame': return flame();
      case 'star': return star();
    }
    if (/^gourd[1-7]$/.test(kind)) return gourd(+kind.slice(5));
    return '';
  },
  // Høyde (omtrent) for navneskilt
  height(kind) { return { conch: 150, conchopen: 80, wellgold: 130, wellsilver: 130, garland: 130, horse: 350, rider: 470, ball: 90, pot: 160, shoes: 60, staff: 260, ngoskin: 230, hen: 120, ricemat: 50, boat: 150, naga: 320, flower: 90, mantrastone: 170, deer: 300, fish: 60, fish2: 60, fish3: 60, bush: 170, flame: 180, star: 100 }[kind] || (/^gourd/.test(kind) ? 110 : 400); },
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
const orb = (s) => (RK.sideView ? '' : s);
RK.BG = {
  /* Under vann. */
  underwater: () => sky('#3aa0d8', '#12477a') + `<g fill="#fff" opacity=".35">${[[200, 200, 14], [260, 120, 8], [900, 260, 12], [1300, 160, 16], [1360, 90, 8], [640, 140, 10]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join('')}</g>` +
    `<path d="M0 900 V800 Q400 760 800 800 T1600 790 V900 Z" fill="#d9c48a"/>` +
    [120, 330, 1250, 1480].map((x, i) => `<path d="M${x} 810 q-30 -80 0 -150 q30 -70 0 -140" stroke="${i % 2 ? '#3f8a5a' : '#2f7a46'}" stroke-width="18" fill="none" stroke-linecap="round"/>`).join('') +
    `<g fill="#ff8a7a">${[[520, 820], [1050, 830]].map(([a, b]) => `<path d="M${a} ${b} q-40 -60 -10 -90 q10 30 20 0 q30 30 10 90 Z"/>`).join('')}</g>`,
  /* Elva ved leiren til Pra Ram. */
  river: () => sky('#ffd9a8', '#fff3d6') + cloud(400, 140, 0.9) + tree(140, 700, 1.1) + tree(1480, 700, 1.2) + tree(1250, 680, 0.8) +
    `<path d="M0 700 Q800 660 1600 700 V900 H0 Z" fill="#8ccb62"/><path d="M0 790 Q400 760 800 790 T1600 780 V900 H0 Z" fill="#4a9fe0"/>` + waves(830, '#9fd0f5') + waves(880, '#9fd0f5'),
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
  sky: () => sky('#5fb8ff', '#d6f0ff') + cloud(200, 200, 1.2) + cloud(700, 120, 0.8) + cloud(1400, 260, 1) + cloud(1100, 700, 1.4, 0.8) +
    `<path d="M0 900 Q400 820 800 860 T1600 840 V900 Z" fill="#4c9a5a"/>` + cloud(300, 780, 1.6, 0.85),
  /* Åpent hav mellom fastlandet og Longka. */
  sea: () => sky('#6fc0ff', '#e6f6ff') + cloud(250, 160, 1.1) + cloud(820, 110, 0.8) + cloud(1380, 200, 0.9) +
    `<g opacity=".8"><path d="M1280 640 q120 -100 260 0 Z" fill="#5a4a7a"/><path d="M1380 590 l20 -70 l20 70 Z M1440 600 l14 -50 l14 50 Z" fill="#3a2a5a"/></g>` +
    `<rect x="0" y="640" width="1600" height="260" fill="#2f7fc8"/>` + waves(680, '#7fbef0') + waves(740, '#7fbef0') + waves(800, '#7fbef0') + waves(860, '#7fbef0') +
    `<path d="M0 900 V760 Q140 720 260 790 Q300 860 240 900 Z" fill="#f0d49a"/>`,
  shore: () => sky('#8fd3ff', '#fff3d6') + cloud(400, 140, 1) + orb(`<circle cx="1350" cy="160" r="60" fill="#fff2a8"/>`) +
    `<rect x="0" y="560" width="1600" height="200" fill="#3d8fd6"/>` + waves(600, '#7fbef0') + waves(660, '#7fbef0') +
    `<path d="M1300 560 q80 -70 160 0 Z" fill="#6a7a9a" opacity=".6"/>` +
    `<path d="M0 900 L0 740 Q800 700 1600 760 V900 Z" fill="#f0d49a"/>` + palm(120, 800, 1) + palm(1500, 790, 0.9),
  garden: () => sky('#1f2a5a', '#5a4a8a') + orb(`<circle cx="1280" cy="170" r="70" fill="#fff6d0"/>`) + `<g fill="#fff">${[[200, 120], [420, 80], [700, 160], [960, 90], [1500, 120], [1100, 230], [300, 260]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3"/>`).join('')}</g>` +
    tree(250, 760, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) + tree(1350, 760, 1.2, ['#2a5a4a', '#33705a', '#3f8a6a']) +
    `<g>${[[200, 560], [300, 500], [1300, 520], [1420, 580], [1250, 600], [380, 600]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="16" fill="#ff7a5a"/>`).join('')}</g>` +
    grass('#2f6a4a') + `<g>${Array.from({ length: 14 }, (_, i) => `<circle cx="${60 + i * 115}" cy="${830 + (i % 3) * 18}" r="12" fill="${['#ff9ab8', '#ffd36e', '#c9a0ff'][i % 3]}"/>`).join('')}</g>`,
  /* Byen til jak-dama Phanthurat: mørkegrønne tak og store porter. */
  yakcity: () => sky('#b9a8e8', '#ffe2c4') + back(664, '#9ccf7c') + cloud(280, 140, 0.9) + cloud(1300, 110, 0.8) + tree(100, 720, 1.3, ['#2a5a4a', '#33705a', '#3f8a6a']) + tree(1500, 720, 1.3, ['#2a5a4a', '#33705a', '#3f8a6a']) +
    `<rect x="520" y="430" width="560" height="240" fill="#e9dcc0"/><g fill="#8a6a4a">${[580, 690, 910, 1020].map((x) => `<rect x="${x - 14}" y="450" width="28" height="220"/>`).join('')}</g><path d="M730 670 V540 Q800 480 870 540 V670 Z" fill="#3a2a5a"/>` + thaiRoof(800, 440, 700, 250, '#1f5e47', '#7d4cc2') + grass('#7fbf62'),
  /* Det forbudte rommet i palasset. */
  wellroom: () => `<rect width="1600" height="900" fill="#2f4a5a"/><g fill="#27404e">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 + 100} 0 l60 120 l-60 120 l-60 -120 Z" opacity=".6"/>`).join('')}</g>` +
    [100, 1500].map((x) => `<rect x="${x - 30}" y="0" width="60" height="800" fill="${GOLD2}"/><rect x="${x - 40}" y="0" width="80" height="40" fill="${GOLD}"/>`).join('') +
    `<path d="M700 780 V420 Q800 340 900 420 V780 Z" fill="#1c2c36" stroke="${GOLD2}" stroke-width="10"/>` +
    `<rect x="0" y="780" width="1600" height="120" fill="#1f3340"/><rect x="0" y="780" width="1600" height="14" fill="${GOLD}"/>`,
  /* Byen til kong Samon. */
  samoncity: () => sky('#8fd3ff', '#fff0c4') + back(688, '#b4dc8a') + cloud(300, 130, 1) + cloud(1250, 160, 0.8) + chedi(250, 640, 0.9, '#f3e0b0') + chedi(1380, 640, 1, '#f3e0b0') +
    `<rect x="460" y="440" width="680" height="220" fill="#fbeccb"/><g fill="#c9a25c">${[520, 630, 740, 860, 970, 1080].map((x) => `<rect x="${x - 12}" y="460" width="24" height="200"/>`).join('')}</g>` + thaiRoof(800, 450, 800, 240, '#2b5fae', '#e2a531') +
    `<rect x="0" y="610" width="1600" height="80" fill="#e8c88a"/><g fill="#d4ae6a">${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 84} 610 v-30 h30 v-16 h24 v16 h30 v30 Z"/>`).join('')}</g>` + grass('#9ccf6a'),
  /* Hytta ved enden av rismarkene. */
  ricefield: () => sky('#9edcff', '#f4ffd8') + cloud(380, 140, 1) + cloud(1050, 100, 0.7) +
    `<path d="M0 640 H1600 V790 H0 Z" fill="#9fd06a"/><g stroke="#7fb24e" stroke-width="5">${[660, 700, 745].map((y) => `<path d="M0 ${y} H1600"/>`).join('')}${[200, 520, 840, 1160].map((x) => `<path d="M${x} 640 l-60 150"/>`).join('')}</g>` +
    `<g opacity=".6"><rect x="95" y="598" width="170" height="46" fill="#fbeccb"/>${thaiRoof(180, 600, 260, 130, '#2b5fae', '#e2a531')}</g>` + tree(1520, 740, 1.1) + palm(1010, 770, 0.8) + hut(1300, 790) + grass('#8ccb62'),
  /* Banen der man spiller khli, foran palasset. */
  khlifield: () => sky('#8fd3ff', '#fff3d6') + cloud(250, 120, 1) + cloud(900, 90, 0.7) + cloud(1400, 150, 0.9) +
    `<g opacity=".85"><rect x="560" y="480" width="480" height="160" fill="#fbeccb"/>${thaiRoof(800, 490, 600, 200, '#2b5fae', '#e2a531')}</g>` +
    `<path d="M0 640 H1600 V900 H0 Z" fill="#8ccb62"/><path d="M0 640 H1600" stroke="#fff" stroke-width="8" opacity=".7"/>` +
    [120, 1480].map((x) => `<path d="M${x} 640 v-150" stroke="#8b5a2b" stroke-width="10"/><path d="M${x} -0 m0 490 l70 24 l-70 24 Z" fill="${RED}"/>`).join(''),
  /* Kjøkkenet i palasset. */
  kitchen: () => `<rect width="1600" height="900" fill="#e9c9a0"/><g stroke="#d4ae80" stroke-width="6">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200} 0 V780"/>`).join('')}</g>` +
    `<rect x="120" y="300" width="360" height="24" fill="#8b5a2b"/><g>${[170, 260, 350, 430].map((x, i) => `<path d="M${x - 30} 300 q0 -50 30 -50 q30 0 30 50 Z" fill="${['#b9532f', '#6b4a3a', '#c98a13', '#7a8f6a'][i]}"/>`).join('')}</g>` +
    `<rect x="1100" y="260" width="380" height="260" fill="#bfe4ff" stroke="#8b5a2b" stroke-width="14"/><path d="M1290 260 V520 M1100 390 H1480" stroke="#8b5a2b" stroke-width="10"/>` +
    `<rect x="0" y="780" width="1600" height="120" fill="#a8774a"/><rect x="0" y="780" width="1600" height="12" fill="#8b5a2b"/>`,
};
RK.SKY = { underwater: '#3aa0d8', river: '#ffd9a8', mountain: '#6a5aa8', city: '#8fd3ff', throne: '#b8323b', road: '#9edcff', forest: '#b6ecc7', forest2: '#a8e2bb', sky: '#5fb8ff', sea: '#6fc0ff', shore: '#8fd3ff', garden: '#1f2a5a', yakcity: '#b9a8e8', wellroom: '#2f4a5a', samoncity: '#8fd3ff', ricefield: '#9edcff', khlifield: '#8fd3ff', kitchen: '#e9c9a0' };
RK.GROUND = { underwater: '#d9c48a', river: '#4a9fe0', mountain: '#79c15a', city: '#9ccf6a', throne: '#6b2a2a', road: '#d9b880', forest: '#79c15a', forest2: '#6db552', sky: '#4c9a5a', sea: '#2f7fc8', shore: '#f0d49a', garden: '#2f6a4a', yakcity: '#7fbf62', wellroom: '#1f3340', samoncity: '#9ccf6a', ricefield: '#8ccb62', khlifield: '#8ccb62', kitchen: '#a8774a' };
RK.BG_DEFS = () => { for (const f of Object.values(RK.BG)) f(); return [...GRADS.values()].map(([a, b]) => grad(a, b)).join(''); };
})();
