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

function bird(mood) {
  const r = '#d6333f', o = '#f08a24';
  let s = '';
  s += `<g class="wing back"><path d="M-10 -170 Q-170 -330 -230 -210 Q-150 -200 -60 -130 Z" fill="#a8222f"/></g>`;
  s += `<path d="M-30 -60 L-90 10 L-40 -10 L-20 20 L0 -40 Z" fill="${GOLD}"/>`;
  s += `<ellipse cx="0" cy="-130" rx="80" ry="70" fill="${r}"/>`;
  s += `<path d="M-20 -60 L-24 -10 M20 -60 L24 -10" stroke="${o}" stroke-width="8"/><path d="M-36 -10 h24 M12 -10 h24" stroke="${o}" stroke-width="8" stroke-linecap="round"/>`;
  s += `<ellipse cx="10" cy="-120" rx="50" ry="40" fill="${GOLD}" opacity=".9"/>`;
  s += `<g transform="translate(50 -215)"><circle cx="0" cy="0" r="46" fill="${r}"/><path d="M30 -6 L90 10 L30 22 Z" fill="${o}"/>${eyes(4, -6, mood, false).replace(/-14/g, '-10')}`;
  s += `<path d="M-20 -40 L-10 -80 L2 -44 L14 -84 L22 -42" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/></g>`;
  s += `<g class="wing front"><path d="M-10 -160 Q-130 -300 -200 -190 Q-120 -180 -40 -110 Z" fill="${mood === 'sad' ? '#9e2a33' : r}" stroke="${GOLD}" stroke-width="5"/></g>`;
  return s;
}

function hanuman() {
  const w = '#f7f4ee', w2 = '#e3dccd';
  let s = '';
  s += `<path d="M40 -60 Q140 -80 130 -190 Q120 -250 80 -230" stroke="${w}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  s += body({ skin: w, top: '#e8e3d8', pants: '#3b8fd6' }).replace(/#e8e3d8/g, w2);
  s += arm(w, -1, 30) + arm(w, 1, 30);
  s += `<g transform="translate(0 -262)"><ellipse cx="-40" cy="0" rx="14" ry="16" fill="${w}"/><ellipse cx="40" cy="0" rx="14" ry="16" fill="${w}"/><ellipse cx="0" cy="0" rx="40" ry="42" fill="${w}"/>`;
  s += `<ellipse cx="0" cy="14" rx="26" ry="20" fill="#f3c6c0"/>${eyes(0, -10, 'happy')}<path d="M-12 16 Q0 28 12 16" stroke="${INK}" stroke-width="3" fill="none"/>`;
  s += `<g fill="#9ad8ff">${[[-20, -24], [20, -24], [0, -32]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.5"/>`).join('')}</g>`;
  s += `<path d="M-34 -28 Q0 -58 34 -28 L22 -64 L0 -50 L-22 -64 Z" fill="${GOLD}" stroke="${GOLD2}" stroke-width="3"/></g>`;
  return s;
}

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
    if (kind === 'hanuman') return hanuman();
    if (kind === 'bush') return bush();
    if (kind === 'ring') return ring();
    return '';
  },
  // Høyde (omtrent) for treffområde og navneskilt
  height(kind) { return { totsakan: 580, deer: 300, sadayu: 300, bush: 170, ring: 110 }[kind] || 400; },
};

/* ---------- Bakgrunner (1600 x 900) ---------- */
function sky(c1, c2) { return `<rect width="1600" height="900" fill="url(#g_${c1.slice(1)}_${c2.slice(1)})"/>`; }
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
function grass(col) { return `<path d="M0 760 Q400 720 800 750 T1600 740 V900 H0 Z" fill="${col}"/>`; }
function waves(y, col) { let s = ''; for (let x = 0; x < 1700; x += 120) s += `<path d="M${x} ${y} q30 -18 60 0 q30 18 60 0" stroke="${col}" stroke-width="6" fill="none"/>`; return s; }

RK.BG = {
  city: () => sky('#8fd3ff', '#fff0c4') + cloud(260, 150, 1) + cloud(1300, 110, 0.8) +
    chedi(300, 640, 1, '#f0d18a') + chedi(1320, 640, 0.9, '#f0d18a') +
    `<rect x="480" y="440" width="640" height="220" fill="#f7e3b5"/><g fill="#c9a25c">${[540, 640, 740, 860, 960, 1060].map((x) => `<rect x="${x - 12}" y="460" width="24" height="200"/>`).join('')}</g>` +
    thaiRoof(800, 450, 760, 240, '#d6333f', '#2b5fae') +
    `<rect x="0" y="600" width="1600" height="90" fill="#e8c88a"/><g fill="#d4ae6a">${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 84} 600 v-30 h30 v-16 h24 v16 h30 v30 Z"/>`).join('')}</g>` + grass('#9ccf6a'),
  throne: () => `<rect width="1600" height="900" fill="#b8323b"/><g fill="#9a2530">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200 + 100} 0 l60 120 l-60 120 l-60 -120 Z" opacity=".5"/>`).join('')}</g>` +
    [140, 470, 1130, 1460].map((x) => `<rect x="${x - 30}" y="0" width="60" height="800" fill="${GOLD}"/><rect x="${x - 40}" y="0" width="80" height="40" fill="${GOLD2}"/>`).join('') +
    `<path d="M600 800 L640 380 L960 380 L1000 800 Z" fill="${GOLD2}" opacity=".5"/>` + thaiRoof(800, 380, 420, 170, '#7d4cc2', '#d6333f') +
    `<rect x="0" y="780" width="1600" height="120" fill="#6b2a2a"/><rect x="0" y="780" width="1600" height="14" fill="${GOLD}"/>`,
  road: () => sky('#9edcff', '#e8ffd8') + cloud(1100, 140, 0.9) +
    `<g opacity=".7">${thaiRoof(180, 520, 300, 150, '#d6333f', '#2b5fae')}${chedi(330, 560, 0.55, '#f0d18a')}</g>` +
    tree(900, 720, 0.8) + tree(1150, 740, 1) + tree(1400, 730, 1.1) + tree(1550, 760, 0.9) + tree(1000, 760, 0.7) +
    `<path d="M0 900 L0 790 Q800 760 1600 790 V900 Z" fill="#d9b880"/>` + `<path d="M0 760 Q400 740 700 770 L0 790 Z" fill="#9ccf6a"/>`,
  forest: () => sky('#b6ecc7', '#f4ffe0') + tree(120, 760, 1.2) + tree(1500, 760, 1.25) + tree(380, 700, 0.8, ['#3e9a5e', '#52b06e', '#64c47e']) +
    palm(1250, 760, 0.9) + hut(1360, 790) + tree(660, 690, 0.6, ['#4aa868', '#5cba78', '#70ca8a']) + grass('#79c15a') +
    `<g fill="#ffe36e">${[[200, 840], [520, 860], [900, 850], [1180, 870], [1480, 850]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="8"/>`).join('')}</g>`,
  forest2: () => sky('#a8e2bb', '#eafcd6') + tree(80, 760, 1.3) + tree(300, 720, 0.9) + tree(560, 700, 0.7) + tree(1000, 700, 0.75) + tree(1300, 730, 1.1) + tree(1560, 760, 1.3) + grass('#6db552'),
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
RK.SKY = { city: '#8fd3ff', throne: '#b8323b', road: '#9edcff', forest: '#b6ecc7', forest2: '#a8e2bb', longka: '#4b2d7f', sky: '#5fb8ff', garden: '#1f2a5a', shore: '#8fd3ff' };
const orb = (s) => (RK.sideView ? '' : s);
RK.GROUND = { city: '#9ccf6a', throne: '#6b2a2a', road: '#d9b880', forest: '#79c15a', forest2: '#6db552', longka: '#7a5a3a', sky: '#4c9a5a', garden: '#2f6a4a', shore: '#f0d49a' };
RK.BG_DEFS = () => [['#8fd3ff', '#fff0c4'], ['#9edcff', '#e8ffd8'], ['#b6ecc7', '#f4ffe0'], ['#a8e2bb', '#eafcd6'], ['#4b2d7f', '#e58a6a'], ['#5fb8ff', '#d6f0ff'], ['#1f2a5a', '#5a4a8a'], ['#8fd3ff', '#fff3d6']].map(([a, b]) => grad(a, b)).join('');
})();
