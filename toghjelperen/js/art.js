'use strict';
/* Toghjelperen – tegning. Alt tegnes med kode. Kartet tegnes i «ruter»: 1 enhet = én rute,
 * og hver bit tegnes rundt midten av ruta si. Bakken, skinnene og toget ses ovenfra,
 * mens trær, hus og fjell står oppreist, som på et tegnet kart. */
(function () {
const TAU = Math.PI * 2;
const THEMES = {
  green: { ground: '#9AD46B', blot: '#8CCB5E', tree: '#4FA54A', tree2: '#6CC05E' },
  forest: { ground: '#8ECB64', blot: '#7FBF57', tree: '#3F9A4A', tree2: '#5DB45A' },
  highland: { ground: '#BFD587', blot: '#B0CB78', tree: '#5E9E52', tree2: '#7CB667' },
  snow: { ground: '#F1F7FB', blot: '#E3EEF6', tree: '#3E8E5A', tree2: '#5BA873', snow: true },
  plain: { ground: '#A6D96F', blot: '#C9DC6E', tree: '#4FA54A', tree2: '#6CC05E' },
  desert: { ground: '#EDD9A0', blot: '#E2C98A', tree: '#5FA85A', tree2: '#7CC06E' },
  jungle: { ground: '#7CCB6B', blot: '#69BD5C', tree: '#2F9550', tree2: '#4DB266' },
};
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- Skinner ----------
const SLEEPER = '#8A5A33', BALLAST = '#DCC79E', RAIL = '#59626E', RAIL_HI = '#AEB6C0';
function rails(c, curve) {
  for (const [w, col] of [[0.06, RAIL], [0.02, RAIL_HI]]) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt';
    for (const g of [-0.13, 0.13]) {
      c.beginPath();
      if (curve) c.arc(0.5, 0.5, 0.5 + g, Math.PI, Math.PI * 1.5); else { c.moveTo(-0.5, g); c.lineTo(0.5, g); }
      c.stroke();
    }
  }
}
function sleepers(c, curve) {
  c.fillStyle = SLEEPER;
  if (curve) {
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(0.5, 0.5); c.rotate(Math.PI + (i + 0.5) * Math.PI / 8);
      c.fillRect(0.5 - 0.21, -0.04, 0.42, 0.08); c.restore();
    }
  } else for (let i = 0; i < 5; i++) c.fillRect(-0.44 + i * 0.2, -0.21, 0.08, 0.42);
}
function ballast(c, curve) {
  c.strokeStyle = BALLAST; c.lineWidth = 0.5; c.lineCap = 'butt'; c.beginPath();
  if (curve) c.arc(0.5, 0.5, 0.5, Math.PI, Math.PI * 1.5); else { c.moveTo(-0.5, 0); c.lineTo(0.5, 0); }
  c.stroke();
}
function track(c, curve, noBallast) { if (!noBallast) ballast(c, curve); sleepers(c, curve); rails(c, curve); }

function barrier(c, y, closed) {
  // bommen: nede (på tvers av veien) når toget kommer, ellers oppe langs veikanten
  c.save(); c.translate(-0.27, y); c.rotate(-(1 - closed) * Math.PI / 2 * (y < 0 ? 1 : -1));
  c.fillStyle = '#fff'; rr(c, 0, -0.035, 0.5, 0.07, 0.03); c.fill();
  c.fillStyle = '#E8443A'; for (let i = 0; i < 3; i++) c.fillRect(0.05 + i * 0.16, -0.035, 0.08, 0.07);
  c.fillStyle = '#444'; circ(c, 0, 0, 0.05); c.fill();
  c.restore();
}
// En bit, tegnet rundt (0,0). rot: 0–3 (kvarte omdreininger med klokka).
function piece(c, type, rot, opt) {
  opt = opt || {};
  c.save();
  if (type === 'straight' || type === 'curve') {
    c.rotate((rot || 0) * Math.PI / 2);
    track(c, type === 'curve');
  } else if (type === 'station') {
    c.rotate((rot || 0) * Math.PI / 2);
    track(c, false);
  } else if (type === 'bridge') {
    c.fillStyle = '#8B5E34'; c.fillRect(-0.5, -0.34, 1, 0.68);
    c.fillStyle = '#C08A52'; c.fillRect(-0.5, -0.28, 1, 0.56);
    c.strokeStyle = 'rgba(90,55,25,.35)'; c.lineWidth = 0.015;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(-0.5 + i * 0.125, -0.28); c.lineTo(-0.5 + i * 0.125, 0.28); c.stroke(); }
    c.fillStyle = '#6E4523';
    for (const y of [-0.34, 0.28]) for (let i = 0; i < 5; i++) c.fillRect(-0.47 + i * 0.22, y, 0.06, 0.06);
    track(c, false, true);
  } else if (type === 'tunnel') {
    c.fillStyle = '#7C7A78'; rr(c, -0.5, -0.33, 1, 0.66, 0.08); c.fill();
    c.fillStyle = '#B9B5AE'; rr(c, -0.5, -0.29, 1, 0.5, 0.06); c.fill();
    c.strokeStyle = 'rgba(80,78,75,.55)'; c.lineWidth = 0.02;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-0.375 + i * 0.25, -0.29); c.lineTo(-0.375 + i * 0.25, 0.21); c.stroke(); }
    c.beginPath(); c.moveTo(-0.5, -0.04); c.lineTo(0.5, -0.04); c.stroke();
    if (opt.icon) { c.fillStyle = '#2B2B33'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.5, 0, 0.1, 0.2, 0, 0, TAU); c.fill(); } }
  } else if (type === 'cross') {
    c.fillStyle = '#8A8D93'; c.fillRect(-0.28, -0.5, 0.56, 1);
    track(c, false);
    c.fillStyle = '#A97E4E'; c.fillRect(-0.28, -0.1, 0.56, 0.2); c.fillRect(-0.28, -0.26, 0.56, 0.1); c.fillRect(-0.28, 0.16, 0.56, 0.1);
    rails(c, false);
    const k = opt.closed == null ? 1 : opt.closed;
    barrier(c, -0.38, k); barrier(c, 0.38, k);
  }
  c.restore();
}
// Hullet der en bit mangler
function hole(c, t, type, rot, ghost, hot) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  c.save();
  c.fillStyle = hot ? 'rgba(255,240,150,.75)' : 'rgba(255,255,255,' + (0.4 + pulse * 0.2) + ')';
  rr(c, -0.45, -0.45, 0.9, 0.9, 0.14); c.fill();
  if (ghost) { c.globalAlpha = 0.38; piece(c, type, rot, { closed: 1 }); c.globalAlpha = 1; }
  c.strokeStyle = hot ? '#FF8A2A' : '#fff'; c.lineWidth = 0.06; c.setLineDash([0.14, 0.1]); c.lineDashOffset = -t * 0.3; c.lineCap = 'round';
  rr(c, -0.45, -0.45, 0.9, 0.9, 0.14); c.stroke();
  c.strokeStyle = '#E8443A'; c.lineWidth = 0.025; c.lineDashOffset = -t * 0.3 + 0.12;
  rr(c, -0.45, -0.45, 0.9, 0.9, 0.14); c.stroke();
  c.restore();
}

// ---------- Bakken ----------
function ground(c, th, x0, y0, x1, y1) {
  const T = THEMES[th];
  c.fillStyle = T.ground; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = T.blot;
  for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
    const a = hash(x, y), b = hash(y + 9, x + 4);
    if (a < 0.6) { ell(c, x + 0.2 + a, y + 0.25 + b * 0.5, 0.2 + b * 0.18, 0.1 + a * 0.08); c.fill(); }
  }
}
function river(c, x, y0, y1, t) {
  const L = (y) => x + 0.15 + 0.07 * Math.sin(y * 2.3 + x * 1.7), Rr = (y) => x + 0.85 + 0.07 * Math.sin(y * 1.9 + x);
  const shape = (pad) => {
    c.beginPath();
    for (let y = y0; y <= y1 + 0.01; y += 0.2) c.lineTo(L(y) - pad, y);
    for (let y = y1; y >= y0 - 0.01; y -= 0.2) c.lineTo(Rr(y) + pad, y);
    c.closePath();
  };
  c.fillStyle = '#E8D8A4'; shape(0.07); c.fill();
  c.fillStyle = '#5DB9EA'; shape(0); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.03; c.lineCap = 'round';
  for (let i = Math.floor(y0 * 2) - 2; i < y1 * 2 + 2; i++) {
    const yy = i / 2 + ((t * 0.25) % 0.5), xx = x + 0.3 + hash(i, x) * 0.4;
    c.beginPath(); c.moveTo(xx - 0.08, yy); c.quadraticCurveTo(xx, yy - 0.05, xx + 0.08, yy); c.stroke();
  }
}
function road(c, x, y0, y1) {
  c.fillStyle = '#6F7278'; c.fillRect(x + 0.2, y0, 0.6, y1 - y0);
  c.fillStyle = '#8A8D93'; c.fillRect(x + 0.22, y0, 0.56, y1 - y0);
  c.fillStyle = '#F4F1E4';
  for (let y = Math.floor(y0 * 2) / 2; y < y1; y += 0.5) c.fillRect(x + 0.485, y + 0.12, 0.03, 0.26);
}
function car(c, col) {   // kjører nedover (mot sør)
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -0.1, -0.17, 0.22, 0.38, 0.06); c.fill();
  c.fillStyle = col; rr(c, -0.11, -0.19, 0.22, 0.38, 0.07); c.fill();
  c.fillStyle = '#CFEFFF'; rr(c, -0.08, 0.02, 0.16, 0.08, 0.02); c.fill(); rr(c, -0.08, -0.13, 0.16, 0.06, 0.02); c.fill();
  c.fillStyle = '#FFF3B0'; c.fillRect(-0.09, 0.16, 0.05, 0.03); c.fillRect(0.04, 0.16, 0.05, 0.03);
}

// ---------- Pynt (står oppreist) ----------
function shadow(c, y, rx) { c.fillStyle = 'rgba(0,0,0,.13)'; ell(c, 0, y, rx, rx * 0.35); c.fill(); }
function house(c, wall, roof, snow) {
  shadow(c, 0.3, 0.3);
  c.fillStyle = wall; c.fillRect(-0.24, -0.06, 0.48, 0.36);
  c.fillStyle = roof; c.beginPath(); c.moveTo(-0.31, -0.04); c.lineTo(0, -0.34); c.lineTo(0.31, -0.04); c.closePath(); c.fill();
  if (snow) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.2, -0.15); c.lineTo(0, -0.34); c.lineTo(0.2, -0.15); c.lineTo(0.1, -0.19); c.lineTo(0, -0.14); c.lineTo(-0.1, -0.19); c.closePath(); c.fill(); }
  c.fillStyle = '#7A4A2A'; c.fillRect(-0.05, 0.1, 0.1, 0.2);
  c.fillStyle = '#CFEFFF'; c.fillRect(-0.19, 0.03, 0.09, 0.09); c.fillRect(0.1, 0.03, 0.09, 0.09);
}
const WALLS = ['#FFF4DA', '#FFD9A8', '#F7B7A3', '#D9ECFF', '#FFF0A8', '#E8443A'];
const ROOFS = ['#C8503C', '#7A5C48', '#3F6E9A', '#B03A2E', '#8C4A32', '#4A4A55'];
function decor(c, d, th, t) {
  const T = THEMES[th], snow = !!T.snow;
  c.save();
  c.translate(d.x + 0.5 + (d.u - 0.5) * 0.24, d.y + 0.5 + (d.v - 0.5) * 0.2);
  const k = 0.85 + d.v * 0.3;
  switch (d.kind) {
    case 'tree':
      shadow(c, 0.33, 0.22);
      c.fillStyle = '#8A5A33'; c.fillRect(-0.04, 0.05, 0.08, 0.28);
      c.fillStyle = T.tree; circ(c, 0, -0.08, 0.25 * k); c.fill(); circ(c, -0.14, 0.03, 0.15 * k); c.fill(); circ(c, 0.14, 0.03, 0.15 * k); c.fill();
      c.fillStyle = T.tree2; circ(c, -0.06, -0.14, 0.13 * k); c.fill();
      if (d.u > 0.7) { c.fillStyle = '#E8443A'; for (const [x, y] of [[0.08, -0.05], [-0.12, 0.02], [0.02, -0.2]]) { circ(c, x, y, 0.03); c.fill(); } }
      break;
    case 'pine':
      shadow(c, 0.34, 0.2);
      c.fillStyle = '#7A4A2A'; c.fillRect(-0.035, 0.18, 0.07, 0.16);
      for (let i = 0; i < 3; i++) {
        const y = 0.22 - i * 0.17, w = (0.25 - i * 0.055) * k;
        c.fillStyle = i % 2 ? T.tree2 : T.tree;
        c.beginPath(); c.moveTo(-w, y); c.lineTo(0, y - 0.26); c.lineTo(w, y); c.closePath(); c.fill();
        if (snow) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-w * 0.5, y - 0.13); c.lineTo(0, y - 0.26); c.lineTo(w * 0.5, y - 0.13); c.lineTo(0, y - 0.09); c.closePath(); c.fill(); }
      }
      break;
    case 'bush':
      shadow(c, 0.26, 0.2);
      c.fillStyle = T.tree; circ(c, -0.1, 0.16, 0.11); c.fill(); circ(c, 0.1, 0.17, 0.1); c.fill();
      c.fillStyle = T.tree2; circ(c, 0, 0.11, 0.12); c.fill();
      break;
    case 'flowers': {
      const cols = ['#FF6B8B', '#FFD23F', '#fff', '#B58CFF'];
      for (let i = 0; i < 5; i++) {
        const x = (hash(i, d.v * 50) - 0.5) * 0.6, y = (hash(d.u * 50, i) - 0.5) * 0.5;
        c.fillStyle = cols[(i + Math.floor(d.v * 4)) % 4]; circ(c, x, y, 0.045); c.fill();
        c.fillStyle = '#F6A623'; circ(c, x, y, 0.018); c.fill();
      }
      break;
    }
    case 'rock':
      shadow(c, 0.26, 0.22);
      c.fillStyle = '#9A9A9F'; c.beginPath(); c.moveTo(-0.22, 0.26); c.lineTo(-0.16, 0.02); c.lineTo(0.02, -0.08 * k); c.lineTo(0.2, 0.06); c.lineTo(0.24, 0.26); c.closePath(); c.fill();
      c.fillStyle = snow ? '#fff' : '#B9B9BE'; c.beginPath(); c.moveTo(-0.16, 0.02); c.lineTo(0.02, -0.08 * k); c.lineTo(0.2, 0.06); c.lineTo(0.02, 0.08); c.closePath(); c.fill();
      break;
    case 'sheep': {
      const b = Math.abs(Math.sin(t * 2 + d.u * 9)) * 0.015;
      shadow(c, 0.24, 0.16);
      c.fillStyle = '#3A3A40'; c.fillRect(-0.09, 0.12, 0.03, 0.12); c.fillRect(0.05, 0.12, 0.03, 0.12);
      c.fillStyle = '#fff'; for (const [x, y, r] of [[-0.07, 0.06, 0.09], [0.05, 0.06, 0.09], [-0.01, 0.01, 0.09], [-0.01, 0.1, 0.08]]) { circ(c, x, y - b, r); c.fill(); }
      c.fillStyle = '#3A3A40'; ell(c, 0.15, 0.03 - b, 0.055, 0.065); c.fill();
      break;
    }
    case 'house': { const i = Math.floor(d.u * 6); c.scale(k, k); house(c, WALLS[i], ROOFS[Math.floor(d.v * 6)], snow); break; }
    case 'cabin': house(c, '#9B6B43', '#4A3A30', snow); break;
    case 'pond':
      c.fillStyle = '#E8D8A4'; ell(c, 0, 0.05, 0.36, 0.24); c.fill();
      c.fillStyle = '#5DB9EA'; ell(c, 0, 0.05, 0.31, 0.19); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, -0.1 + Math.sin(t + d.u * 6) * 0.03, 0, 0.08, 0.02); c.fill();
      break;
    case 'hay':
      shadow(c, 0.27, 0.2);
      c.fillStyle = '#E9C45A'; circ(c, 0, 0.1, 0.17); c.fill();
      c.strokeStyle = '#C79B34'; c.lineWidth = 0.025; circ(c, 0, 0.1, 0.1); c.stroke(); circ(c, 0, 0.1, 0.04); c.stroke();
      break;
    case 'snowman':
      shadow(c, 0.3, 0.18);
      c.fillStyle = '#fff'; c.strokeStyle = '#C9D9E6'; c.lineWidth = 0.02;
      circ(c, 0, 0.16, 0.15); c.fill(); c.stroke(); circ(c, 0, -0.06, 0.11); c.fill(); c.stroke();
      c.fillStyle = '#333'; circ(c, -0.04, -0.09, 0.015); c.fill(); circ(c, 0.04, -0.09, 0.015); c.fill();
      c.fillStyle = '#FF8A2A'; c.beginPath(); c.moveTo(0, -0.06); c.lineTo(0.1, -0.04); c.lineTo(0, -0.02); c.closePath(); c.fill();
      c.fillStyle = '#E8443A'; c.fillRect(-0.1, 0.02, 0.2, 0.04);
      break;
    case 'palm': {
      shadow(c, 0.34, 0.2);
      c.strokeStyle = '#9A6B3C'; c.lineWidth = 0.075; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0.02, 0.33); c.quadraticCurveTo(-0.08, 0.05, 0.03, -0.2); c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.62 + Math.sin(t * 1.5 + d.u * 9 + i) * 0.04;
        c.save(); c.translate(0.03, -0.2); c.rotate(a);
        c.fillStyle = i % 2 ? T.tree2 : T.tree; c.beginPath(); c.ellipse(0.16 * k, 0.03, 0.18 * k, 0.065, 0.25, 0, TAU); c.fill();
        c.restore();
      }
      c.fillStyle = '#7A4A2A'; circ(c, 0.0, -0.17, 0.035); c.fill(); circ(c, 0.07, -0.16, 0.035); c.fill();
      break;
    }
    case 'cactus':
      shadow(c, 0.32, 0.16);
      c.strokeStyle = '#4E9E57'; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = 0.13; c.beginPath(); c.moveTo(0, 0.3); c.lineTo(0, -0.2 * k); c.stroke();
      c.lineWidth = 0.085; c.beginPath(); c.moveTo(0, 0.12); c.lineTo(-0.15, 0.12); c.lineTo(-0.15, -0.04); c.moveTo(0, 0.02); c.lineTo(0.15, 0.02); c.lineTo(0.15, -0.13); c.stroke();
      c.fillStyle = '#FF6B8B'; circ(c, 0, -0.2 * k - 0.06, 0.035); c.fill();
      break;
    case 'camel': {
      const b = Math.abs(Math.sin(t * 1.6 + d.u * 9)) * 0.012;
      shadow(c, 0.3, 0.22);
      c.fillStyle = '#B98A4E'; for (const x of [-0.14, -0.07, 0.07, 0.14]) c.fillRect(x - 0.015, 0.1, 0.035, 0.2);
      c.fillStyle = '#D2A465'; ell(c, 0, 0.06 - b, 0.2, 0.1); c.fill(); circ(c, -0.02, -0.04 - b, 0.085); c.fill();
      c.strokeStyle = '#D2A465'; c.lineWidth = 0.065; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.16, 0.03 - b); c.lineTo(0.23, -0.14 - b); c.stroke();
      ell(c, 0.26, -0.15 - b, 0.07, 0.045); c.fill();
      c.fillStyle = '#E8443A'; c.fillRect(-0.09, -0.02 - b, 0.14, 0.05);
      c.fillStyle = '#333'; circ(c, 0.27, -0.165 - b, 0.012); c.fill();
      break;
    }
    case 'elephant': {
      const b = Math.sin(t * 1.4 + d.u * 9) * 0.02;
      shadow(c, 0.31, 0.26);
      c.fillStyle = '#8F96A3'; for (const x of [-0.17, -0.06, 0.05, 0.14]) c.fillRect(x - 0.03, 0.12, 0.065, 0.19);
      c.fillStyle = '#A3AAB7'; ell(c, -0.02, 0.07, 0.23, 0.15); c.fill(); circ(c, 0.19, -0.01, 0.12); c.fill();
      c.fillStyle = '#8F96A3'; ell(c, 0.12, 0.0, 0.065, 0.1); c.fill();
      c.strokeStyle = '#A3AAB7'; c.lineWidth = 0.055; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0.28, 0.02); c.quadraticCurveTo(0.34, 0.16, 0.3 + b, 0.26); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(0.23, 0.06, 0.06, 0.02);
      c.fillStyle = '#333'; circ(c, 0.23, -0.03, 0.014); c.fill();
      break;
    }
    case 'windmill':
      shadow(c, 0.33, 0.2);
      c.fillStyle = '#FFF4DA'; c.beginPath(); c.moveTo(-0.13, 0.33); c.lineTo(-0.07, -0.12); c.lineTo(0.07, -0.12); c.lineTo(0.13, 0.33); c.closePath(); c.fill();
      c.fillStyle = '#C8503C'; c.beginPath(); c.moveTo(-0.1, -0.11); c.lineTo(0, -0.24); c.lineTo(0.1, -0.11); c.closePath(); c.fill();
      c.fillStyle = '#7A4A2A'; c.fillRect(-0.035, 0.2, 0.07, 0.13);
      c.save(); c.translate(0, -0.13); c.rotate(t * 0.8 + d.u * 6);
      for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = '#8A5A33'; c.fillRect(-0.012, 0, 0.024, 0.3); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(0.012, 0.08, 0.075, 0.2); }
      c.restore();
      c.fillStyle = '#5B3A22'; circ(c, 0, -0.13, 0.03); c.fill();
      break;
    case 'temple':
      shadow(c, 0.32, 0.3);
      c.fillStyle = '#FFF8E6'; c.fillRect(-0.22, 0.02, 0.44, 0.3);
      c.fillStyle = '#F2C94C'; for (const x of [-0.19, -0.07, 0.05, 0.17]) c.fillRect(x - 0.015, 0.02, 0.035, 0.3);
      for (const [w, y, col] of [[0.32, 0.04, '#D8432F'], [0.23, -0.09, '#E86A2C'], [0.14, -0.2, '#D8432F']]) {
        c.fillStyle = col; c.beginPath(); c.moveTo(-w - 0.05, y); c.quadraticCurveTo(-w * 0.5, y - 0.02, 0, y - 0.17); c.quadraticCurveTo(w * 0.5, y - 0.02, w + 0.05, y); c.closePath(); c.fill();
        c.fillStyle = '#F2C94C'; c.fillRect(-w - 0.05, y - 0.012, 2 * w + 0.1, 0.03);
      }
      c.fillStyle = '#F2C94C'; c.beginPath(); c.moveTo(-0.02, -0.34); c.lineTo(0, -0.48); c.lineTo(0.02, -0.34); c.closePath(); c.fill();
      c.fillStyle = '#7A2A1E'; rr(c, -0.05, 0.14, 0.1, 0.18, 0.05); c.fill();
      break;
    case 'drift':
      c.fillStyle = '#DCE9F3'; ell(c, 0, 0.12, 0.3 * k, 0.1); c.fill();
      c.fillStyle = '#fff'; ell(c, -0.03, 0.09, 0.24 * k, 0.07); c.fill();
      break;
  }
  c.restore();
}
// Stasjonen: huset står i ruta over sporet, og perrongen ligger langs sporet
function platform(c, x, y) {
  c.fillStyle = '#A9A49A'; c.fillRect(x - 0.1, y + 0.04, 1.2, 0.2);
  c.fillStyle = '#CFCAC0'; c.fillRect(x - 0.1, y + 0.04, 1.2, 0.15);
  c.fillStyle = '#FFD23F'; c.fillRect(x - 0.1, y + 0.2, 1.2, 0.025);
}
function station(c, x, y, snow) {
  c.save(); c.translate(x + 0.5, y - 0.5);
  shadow(c, 0.5, 0.5);
  c.fillStyle = '#FFF1D0'; c.fillRect(-0.42, -0.05, 0.84, 0.55);
  c.fillStyle = '#C8503C'; c.beginPath(); c.moveTo(-0.52, -0.02); c.lineTo(-0.3, -0.3); c.lineTo(0.3, -0.3); c.lineTo(0.52, -0.02); c.closePath(); c.fill();
  c.fillStyle = '#C8503C'; c.beginPath(); c.moveTo(-0.17, -0.26); c.lineTo(0, -0.5); c.lineTo(0.17, -0.26); c.closePath(); c.fill();
  if (snow) { c.fillStyle = '#fff'; rr(c, -0.3, -0.33, 0.6, 0.08, 0.04); c.fill(); }
  c.fillStyle = '#fff'; circ(c, 0, -0.27, 0.085); c.fill();
  c.strokeStyle = '#333'; c.lineWidth = 0.02; c.lineCap = 'round'; circ(c, 0, -0.27, 0.085); c.stroke();
  c.beginPath(); c.moveTo(0, -0.27); c.lineTo(0, -0.33); c.moveTo(0, -0.27); c.lineTo(0.04, -0.25); c.stroke();
  c.fillStyle = '#7A4A2A'; rr(c, -0.07, 0.24, 0.14, 0.26, 0.05); c.fill();
  c.fillStyle = '#CFEFFF'; for (const xx of [-0.33, 0.2]) { c.fillRect(xx, 0.27, 0.13, 0.14); }
  c.restore();
}
// Fjellet. Sporet går gjennom i rad m.y, fra rute m.x0 til og med m.x1.
function mountain(c, m, snowy) {
  const x0 = m.x0, x1 = m.x1 + 1, y = m.y, w = x1 - x0;
  const body = (col, dy, inset) => {
    c.fillStyle = col; c.beginPath();
    c.moveTo(x0 + inset, y + 0.96); c.lineTo(x0 + inset, y + 0.3 + dy);
    c.lineTo(x0 + w * 0.2, y - 0.5 + dy); c.lineTo(x0 + w * 0.36, y - 0.12 + dy); c.lineTo(x0 + w * 0.55, y - 0.85 + dy);
    c.lineTo(x0 + w * 0.74, y - 0.2 + dy); c.lineTo(x0 + w * 0.86, y - 0.42 + dy);
    c.lineTo(x1 - inset, y + 0.3 + dy); c.lineTo(x1 - inset, y + 0.96);
    c.quadraticCurveTo((x0 + x1) / 2, y + 1.12, x0 + inset, y + 0.96); c.closePath(); c.fill();
  };
  c.fillStyle = 'rgba(0,0,0,.15)'; ell(c, (x0 + x1) / 2, y + 1.0, w * 0.55, 0.16); c.fill();
  body('#8C8F9A', 0, 0);
  // lysere side
  c.save(); body('#8C8F9A', 0, 0); c.clip();
  c.fillStyle = '#A4A7B2';
  c.beginPath(); c.moveTo(x0 + w * 0.55, y - 0.9); c.lineTo(x0 + w * 0.35, y + 1.2); c.lineTo(x0 - 0.2, y + 1.2); c.lineTo(x0 - 0.2, y - 1); c.closePath(); c.fill();
  c.restore();
  // snø på toppene
  c.fillStyle = '#fff';
  for (const [px, py, s] of [[0.2, -0.5, 0.17], [0.55, -0.85, 0.24], [0.86, -0.42, 0.13]]) {
    const X = x0 + w * px, Y = y + py;
    c.beginPath(); c.moveTo(X, Y); c.lineTo(X - s * 0.75, Y + s * 1.25); c.lineTo(X - s * 0.25, Y + s); c.lineTo(X, Y + s * 1.35); c.lineTo(X + s * 0.3, Y + s); c.lineTo(X + s * 0.75, Y + s * 1.25); c.closePath(); c.fill();
  }
  if (snowy) { c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, (x0 + x1) / 2, y + 1.0, w * 0.4, 0.06); c.fill(); }
  // tunnelåpningene
  for (const X of [x0, x1]) {
    c.fillStyle = '#C9C5BC'; c.beginPath(); c.ellipse(X, y + 0.5, 0.16, 0.36, 0, 0, TAU); c.fill();
    c.fillStyle = '#2B2B33'; c.beginPath(); c.ellipse(X, y + 0.5, 0.1, 0.27, 0, 0, TAU); c.fill();
  }
}
function cave(c) {   // hullet i fjellet der tunnelen mangler
  c.fillStyle = '#4A4650'; rr(c, -0.5, -0.36, 1, 0.72, 0.1); c.fill();
  c.fillStyle = '#5E5964'; rr(c, -0.5, -0.36, 1, 0.3, 0.1); c.fill();
}

// ---------- Toget (ovenfra, kjører mot høyre) ----------
function loco(c, col, t) {
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -0.3, -0.13, 0.64, 0.32, 0.08); c.fill();
  c.fillStyle = '#2E3440'; rr(c, -0.31, -0.165, 0.62, 0.33, 0.06); c.fill();          // understell
  c.fillStyle = col; rr(c, -0.3, -0.15, 0.6, 0.3, 0.07); c.fill();
  c.fillStyle = '#3A404D'; rr(c, -0.04, -0.115, 0.33, 0.23, 0.11); c.fill();          // kjelen
  c.fillStyle = '#F2C94C'; c.fillRect(0.02, -0.115, 0.03, 0.23); c.fillRect(0.14, -0.115, 0.03, 0.23);
  c.fillStyle = '#1E222B'; circ(c, 0.215, 0, 0.065); c.fill();                        // pipa
  c.fillStyle = '#6B7280'; circ(c, 0.215, 0, 0.035); c.fill();
  c.fillStyle = '#F2C94C'; circ(c, 0.09, 0, 0.04); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, -0.27, -0.13, 0.22, 0.26, 0.05); c.fill();   // taket på førerhuset
  c.fillStyle = '#CFEFFF'; c.fillRect(-0.06, -0.1, 0.025, 0.2);
  c.fillStyle = '#FFF3B0'; circ(c, 0.3, -0.08, 0.025); c.fill(); circ(c, 0.3, 0.08, 0.025); c.fill();
}
function wagon(c, col) {
  c.fillStyle = '#2E3440'; c.fillRect(0.22, -0.025, 0.12, 0.05);                      // koblingen
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -0.22, -0.12, 0.48, 0.3, 0.07); c.fill();
  c.fillStyle = '#2E3440'; rr(c, -0.245, -0.155, 0.49, 0.31, 0.06); c.fill();
  c.fillStyle = col; rr(c, -0.235, -0.14, 0.47, 0.28, 0.06); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -0.2, -0.075, 0.4, 0.15, 0.05); c.fill();
  c.fillStyle = '#CFEFFF'; for (let i = 0; i < 4; i++) { c.fillRect(-0.19 + i * 0.1, -0.135, 0.06, 0.03); c.fillRect(-0.19 + i * 0.1, 0.105, 0.06, 0.03); }
}

// ---------- Tegn og knapper (i piksler) ----------
function hand(c, x, y, s, down) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.35);
  c.fillStyle = '#FFE0BD'; c.strokeStyle = '#6B4A3A'; c.lineWidth = 0.06; c.lineJoin = 'round';
  rr(c, -0.14, 0, 0.28, 0.75, 0.14); c.fill(); c.stroke();
  rr(c, -0.14, 0.42, 0.7, 0.62, 0.22); c.fill(); c.stroke();
  c.fillStyle = '#FFE0BD'; c.fillRect(-0.1, 0.44, 0.2, 0.3);
  if (down) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.07; circ(c, 0, 0.05, 0.32); c.stroke(); }
  c.restore();
}
function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
}
function check(c, x, y, r) {
  c.fillStyle = '#3FBF5F'; circ(c, x, y, r); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.32; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - r * 0.45, y); c.lineTo(x - r * 0.1, y + r * 0.35); c.lineTo(x + r * 0.5, y - r * 0.35); c.stroke();
}
function playIcon(c, x, y, r) {
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - r * 0.35, y - r * 0.5); c.lineTo(x + r * 0.55, y); c.lineTo(x - r * 0.35, y + r * 0.5); c.closePath(); c.fill();
}
function mapIcon(c, x, y, r) {   // «kartet»: en bane med tre byer
  c.strokeStyle = '#2b2140'; c.lineWidth = r * 0.16; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - r * 0.55, y + r * 0.3); c.lineTo(x - r * 0.05, y - r * 0.3); c.lineTo(x + r * 0.55, y + r * 0.15); c.stroke();
  for (const [dx, dy, col] of [[-0.55, 0.3, '#E8443A'], [-0.05, -0.3, '#2E86DE'], [0.55, 0.15, '#1FA36B']]) {
    c.fillStyle = '#fff'; circ(c, x + dx * r, y + dy * r, r * 0.22); c.fill();
    c.fillStyle = col; circ(c, x + dx * r, y + dy * r, r * 0.14); c.fill();
  }
}
function soundIcon(c, x, y, r, off) {
  c.fillStyle = '#2b2140'; c.beginPath(); c.moveTo(x - r * 0.5, y - r * 0.18); c.lineTo(x - r * 0.25, y - r * 0.18); c.lineTo(x + r * 0.05, y - r * 0.45);
  c.lineTo(x + r * 0.05, y + r * 0.45); c.lineTo(x - r * 0.25, y + r * 0.18); c.lineTo(x - r * 0.5, y + r * 0.18); c.closePath(); c.fill();
  c.strokeStyle = off ? '#E8443A' : '#2b2140'; c.lineWidth = r * 0.12; c.lineCap = 'round';
  if (off) { c.beginPath(); c.moveTo(x + r * 0.2, y - r * 0.2); c.lineTo(x + r * 0.55, y + r * 0.2); c.moveTo(x + r * 0.55, y - r * 0.2); c.lineTo(x + r * 0.2, y + r * 0.2); c.stroke(); }
  else { c.beginPath(); c.arc(x + r * 0.05, y, r * 0.3, -0.7, 0.7); c.stroke(); c.beginPath(); c.arc(x + r * 0.05, y, r * 0.52, -0.7, 0.7); c.stroke(); }
}
function turnIcon(c, r) {   // «snu meg»: en rund pil
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.5; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, r, -2.4, 1.6); c.stroke();
  c.strokeStyle = '#FF8A2A'; c.lineWidth = r * 0.26;
  c.beginPath(); c.arc(0, 0, r, -2.4, 1.6); c.stroke();
  c.fillStyle = '#FF8A2A'; c.strokeStyle = '#fff'; c.lineWidth = r * 0.1; c.lineJoin = 'round';
  const a = 1.6, x = Math.cos(a) * r, y = Math.sin(a) * r;
  c.beginPath(); c.moveTo(x - r * 0.75, y); c.lineTo(x + r * 0.1, y - r * 0.6); c.lineTo(x + r * 0.1, y + r * 0.6); c.closePath(); c.fill(); c.stroke();
}

TH.art = { TAU, THEMES, rr, circ, ell, hash, piece, hole, ground, river, road, car, decor, platform, station, mountain, cave,
  loco, wagon, hand, star, check, playIcon, mapIcon, soundIcon, turnIcon, track };
})();
