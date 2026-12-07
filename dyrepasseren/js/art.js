'use strict';
/* Dyrepasseren – all tegning: dyrene (sett forfra), naturen rundt dem og små ting.
 * Dyrene tegnes med føttene i (0,0) og er omtrent 320 enheter høye. */
(function () {
const TAU = Math.PI * 2;
function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
function emoji(c, ch, x, y, size, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.fillStyle = '#000';
  c.font = Math.round(size) + 'px ' + EMOJI_FONT;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ch, 0, size * 0.06);
  c.restore();
}

// Farger og form for hvert dyr
const SPEC = {
  gepard: { fur: '#EDB34D', dark: '#C98A2B', belly: '#FCE6B0', muzzle: '#FCE6B0', nose: '#3A2210', inner: '#F7C9A0', spot: '#4A2E12', blanket: '#7FB8F0', bodyRx: 70, bodyRy: 84, headR: 70, hatY: -262 },
  kanin: { fur: '#C49A6C', dark: '#A47A4E', belly: '#F3E7D4', muzzle: '#F3E7D4', nose: '#F28CA4', inner: '#F7A8B8', blanket: '#F7B2C8', bodyRx: 68, bodyRy: 82, headR: 68, hatY: -258 },
  bjorn: { fur: '#7A4A25', dark: '#5C3519', belly: '#A9734A', muzzle: '#C9935F', nose: '#221509', inner: '#C9935F', blanket: '#9ED39A', bodyRx: 80, bodyRy: 88, headR: 72, hatY: -266 },
  pingvin: { fur: '#1F2440', dark: '#151a30', belly: '#FFFFFF', muzzle: '#FFFFFF', nose: '#F39C1E', inner: '#FFFFFF', blanket: '#FFC96B', bodyRx: 78, bodyRy: 92, headR: 70, hatY: -262 }
};
const HEAD_Y = -205;
const GEP_SPOTS = [[-40, -110, 5], [-22, -138, 4], [30, -125, 5], [46, -95, 4], [-50, -72, 4], [52, -60, 3.5], [-30, -45, 3.5], [20, -40, 3]];
const GEP_HEAD_SPOTS = [[-44, -238, 3.5], [-32, -252, 3], [40, -242, 3.5], [28, -254, 3], [-55, -214, 3], [55, -216, 3]];

function eyes(c, P, y, dx, r) {
  const mode = P.eyes || 'open';
  c.lineCap = 'round';
  for (const sx of [-1, 1]) {
    const x = sx * dx;
    if (mode === 'happy') {
      c.strokeStyle = '#1d1b26'; c.lineWidth = 5.5;
      c.beginPath(); c.arc(x, y + 4, r * 0.85, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    } else if (mode === 'closed') {
      c.strokeStyle = '#1d1b26'; c.lineWidth = 5;
      c.beginPath(); c.arc(x, y - 3, r * 0.85, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    } else {
      const lx = (P.lookX || 0) * 3, ly = (P.lookY || 0) * 3;
      c.fillStyle = '#1d1b26'; ell(c, x + lx, y + ly, r, r * 1.15); c.fill();
      c.fillStyle = '#fff'; ell(c, x + lx + r * 0.35, y + ly - r * 0.4, r * 0.38, r * 0.38); c.fill();
      ell(c, x + lx - r * 0.3, y + ly + r * 0.4, r * 0.16, r * 0.16); c.fill();
    }
  }
}

function mouth(c, P, x, y, w) {
  const m = P.mouth || 'smile';
  c.strokeStyle = '#3a2216'; c.lineWidth = 4.5; c.lineCap = 'round';
  if (m === 'open' || m === 'yawn' || (m === 'chew' && Math.sin(P.t * 18) > 0)) {
    const h = m === 'yawn' ? w * 0.9 : m === 'chew' ? w * 0.45 : w * 0.6;
    c.fillStyle = '#5a1f22'; ell(c, x, y + h * 0.4, w * 0.55, h * 0.6); c.fill();
    c.fillStyle = '#F07A8A'; ell(c, x, y + h * 0.72, w * 0.36, h * 0.25); c.fill();
  } else if (m === 'chew') {
    c.beginPath(); c.moveTo(x - w * 0.4, y + 4); c.lineTo(x + w * 0.4, y + 4); c.stroke();
  } else if (m === 'flat') {
    c.beginPath(); c.moveTo(x - w * 0.3, y + 6); c.quadraticCurveTo(x, y + 2, x + w * 0.3, y + 6); c.stroke();
  } else if (m === 'grin') {
    c.fillStyle = '#5a1f22';
    c.beginPath(); c.moveTo(x - w * 0.55, y); c.quadraticCurveTo(x, y + w * 0.9, x + w * 0.55, y); c.closePath(); c.fill();
    c.fillStyle = '#F07A8A'; ell(c, x, y + w * 0.38, w * 0.25, w * 0.12); c.fill();
  } else {
    // smil som en liten "w"
    c.beginPath();
    c.moveTo(x - w * 0.5, y); c.quadraticCurveTo(x - w * 0.25, y + w * 0.4, x, y + 2);
    c.quadraticCurveTo(x + w * 0.25, y + w * 0.4, x + w * 0.5, y); c.stroke();
  }
}

function arm(c, x, y, ang, len, w, col, side, top) {
  c.save(); c.translate(x, y); c.rotate(side * ang);
  c.fillStyle = col; ell(c, 0, len * 0.5, w, len * 0.55); c.fill();
  if (top) {
    // genserermet dekker armen, men ikke labben
    c.fillStyle = top.pat === 'rainbow' ? RAINBOW[4] : top.col; ell(c, 0, len * 0.36, w + 2, len * 0.44); c.fill();
    c.fillStyle = ribCol(top); ell(c, 0, len * 0.76, w + 2, 5); c.fill();
  }
  c.restore();
}


// ---------- Klær og pynt som tegnes med kode ----------
function heartPath(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.75, y - r * 1.15, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  c.closePath();
}
function starShape(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
const RAINBOW = ['#E8423F', '#FF8A1F', '#FFC83D', '#3FBF5F', '#2B7DE9', '#9B5DE5'];
// Fyller et område (som allerede er klippet) med plaggets farge og mønster. (mx, my, ms) er der et motiv på brystet havner.
function fillPat(c, it, x0, y0, x1, y1, mx, my, ms) {
  c.fillStyle = it.col; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const p = it.pat, w = x1 - x0, h = y1 - y0;
  if (p === 'stripes') {
    c.fillStyle = it.col2;
    for (let y = y0 + ms * 0.35; y < y1; y += ms * 0.9) c.fillRect(x0, y, w, ms * 0.4);
  } else if (p === 'rainbow') {
    const bh = h / RAINBOW.length;
    RAINBOW.forEach((col, i) => { c.fillStyle = col; c.fillRect(x0, y0 + i * bh, w, bh + 1); });
  } else if (p === 'dots') {
    c.fillStyle = it.col2;
    const g = ms * 0.75;
    for (let y = y0 + g * 0.5, r = 0; y < y1 + g; y += g, r++) for (let x = x0 + (r % 2 ? g / 2 : 0); x < x1 + g; x += g) { ell(c, x, y, ms * 0.14, ms * 0.14); c.fill(); }
  } else if (p === 'check') {
    c.fillStyle = it.col2; c.globalAlpha = 0.45;
    const g = ms * 0.9;
    for (let x = x0; x < x1; x += g) c.fillRect(x, y0, g * 0.32, h);
    for (let y = y0; y < y1; y += g) c.fillRect(x0, y, w, g * 0.32);
    c.globalAlpha = 1;
  } else if (p === 'heart') {
    c.fillStyle = it.col2; heartPath(c, mx, my, ms * 0.75); c.fill();
  } else if (p === 'star') {
    c.fillStyle = it.col2; starShape(c, mx, my, ms); c.fill();
  } else if (p === 'jeans') {
    c.strokeStyle = it.col2; c.lineWidth = Math.max(1.5, ms * 0.08); c.setLineDash([ms * 0.2, ms * 0.15]);
    c.beginPath(); c.moveTo(mx, y0 + ms * 0.5); c.lineTo(mx, y1); c.stroke();
    c.setLineDash([]);
  }
}
// Linning, mansjett og vrangbord: en mørkere stripe nederst på genseren og øverst på buksa.
function ribCol(it) { return it.pat === 'rainbow' ? '#9B5DE5' : it.pat === 'plain' ? it.col2 : shade(it.col); }
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * 0.78);
  return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
}

// Bursdagshatt: kjegle med striper og dusk. (x, y) er midt på kanten nederst.
function partyHat(c, it, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.12);
  c.beginPath(); c.moveTo(-32, 0); c.lineTo(0, -82); c.lineTo(32, 0); c.quadraticCurveTo(0, 10, -32, 0); c.closePath();
  c.fillStyle = it.col; c.fill();
  c.save(); c.clip();
  c.strokeStyle = it.col2; c.lineWidth = 9;
  for (let i = -2; i <= 3; i++) { c.beginPath(); c.moveTo(-50, -14 * i * 1.6 + 6); c.lineTo(50, -14 * i * 1.6 - 30); c.stroke(); }
  c.restore();
  c.fillStyle = '#fff'; ell(c, 0, -86, 13, 13); c.fill();
  c.fillStyle = it.col2; ell(c, -3, -89, 6, 6); c.fill();
  c.restore();
}
// Tversløyfe. (x, y) er midten.
function bowtie(c, it, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = it.col;
  for (const sx of [-1, 1]) {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(sx * 34, -20); c.quadraticCurveTo(sx * 42, 0, sx * 34, 20); c.closePath(); c.fill();
  }
  c.fillStyle = it.col2;
  for (const [dx, dy] of [[-22, -6], [-14, 8], [-28, 6], [22, -6], [14, 8], [28, 6]]) { ell(c, dx, dy, 3.5, 3.5); c.fill(); }
  c.fillStyle = shade(it.col); ell(c, 0, 0, 10, 12); c.fill();
  c.restore();
}
// Blomsterkrans rundt halsen. (x, y) er midten, rx/ry er hvor bred og dyp kransen er.
function garland(c, x, y, rx, ry, s) {
  const cols = ['#FF8FB8', '#FFFFFF', '#FFD23F', '#B58CFF'];
  c.strokeStyle = '#4C9C3A'; c.lineWidth = 5 * s;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, Math.PI * 0.05, Math.PI * 0.95); c.stroke();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.1 + i * 0.8 / 6);
    const fx = x + Math.cos(a) * rx, fy = y + Math.sin(a) * ry;
    c.fillStyle = cols[i % cols.length];
    for (let k = 0; k < 5; k++) { const b = k * TAU / 5 + i; ell(c, fx + Math.cos(b) * 7 * s, fy + Math.sin(b) * 7 * s, 6 * s, 6 * s); c.fill(); }
    c.fillStyle = '#F39C1E'; ell(c, fx, fy, 4.5 * s, 4.5 * s); c.fill();
  }
}
// Briller som tegnes: glassene er gjennomsiktige, så øynene synes. (x, y) er midt mellom øynene, dx er avstanden til hvert øye.
function glasses(c, it, x, y, dx, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const shape = (sx) => {
    const ex = sx * dx;
    if (it.shape === 'heart') heartPath(c, ex, 2, 24);
    else if (it.shape === 'star') starShape(c, ex, 2, 30);
    else { c.beginPath(); c.arc(ex, 0, 21, 0, TAU); }
  };
  for (const sx of [-1, 1]) {
    shape(sx);
    c.fillStyle = it.shape === 'round' ? 'rgba(210,235,255,.3)' : it.col; c.globalAlpha = it.shape === 'round' ? 1 : 0.3; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = it.col; c.lineWidth = 6; c.stroke();
  }
  c.strokeStyle = it.col; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-dx + 18, -4); c.quadraticCurveTo(0, -14, dx - 18, -4); c.stroke();
  c.beginPath(); c.moveTo(-dx - 20, -6); c.lineTo(-dx - 34, -10); c.moveTo(dx + 20, -6); c.lineTo(dx + 34, -10); c.stroke();
  c.restore();
}

// Ikonet for en ting i pynt-panelet, midt i (x, y) og omtrent size stort.
function wearIcon(c, it, x, y, size) {
  if (it.emoji) { emoji(c, it.emoji, x, y, size * 0.62); return; }
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  const u = size / 100;
  if (it.draw === 'glasses') glasses(c, it, x, y + 2 * u, 25, u * 0.78);
  else if (it.draw === 'partyhat') partyHat(c, it, x + 2 * u, y + 30 * u, u * 0.7);
  else if (it.draw === 'bowtie') bowtie(c, it, x, y, u * 0.95);
  else if (it.draw === 'garland') garland(c, x, y - 18 * u, 30 * u, 34 * u, u * 0.85);
  else if (it.draw === 'top') {
    c.translate(x, y); c.scale(u, u);
    c.beginPath();
    c.moveTo(-14, -30); c.quadraticCurveTo(0, -22, 14, -30);
    c.lineTo(32, -24); c.lineTo(42, 2); c.lineTo(28, 7); c.lineTo(24, -6);
    c.lineTo(24, 30); c.lineTo(-24, 30); c.lineTo(-24, -6);
    c.lineTo(-28, 7); c.lineTo(-42, 2); c.lineTo(-32, -24); c.closePath();
    c.save(); c.clip();
    fillPat(c, it, -45, -32, 45, 31, 0, 2, 16);
    c.fillStyle = ribCol(it); c.fillRect(-45, 24, 90, 7);
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.stroke();
  } else if (it.draw === 'legs') {
    c.translate(x, y); c.scale(u, u);
    c.beginPath();
    c.moveTo(-24, -30); c.lineTo(24, -30); c.lineTo(28, 32); c.lineTo(6, 32); c.lineTo(0, -6);
    c.lineTo(-6, 32); c.lineTo(-28, 32); c.closePath();
    c.save(); c.clip();
    fillPat(c, it, -30, -32, 30, 33, 0, -10, 16);
    c.fillStyle = ribCol(it); c.fillRect(-30, -32, 60, 7);
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; c.stroke();
  }
  c.restore();
}

function drawAnimal(c, id, P) {
  const S = SPEC[id];
  const t = P.t || 0;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  const sq = P.squash || 1;
  c.translate(0, -(P.lift || 0));
  c.scale(1 / Math.sqrt(sq), sq);
  c.rotate(P.tilt || 0);
  const breathe = Math.sin(t * (P.sleep ? 1.6 : 2.4)) * (P.sleep ? 3 : 1.5);

  // skygge
  c.fillStyle = 'rgba(0,0,0,.14)'; ell(c, 0, 2, S.bodyRx * 1.05, 12); c.fill();

  // hale bak
  if (id === 'gepard') {
    const w = Math.sin(t * 2.2) * 10;
    c.strokeStyle = S.fur; c.lineWidth = 15;
    c.beginPath(); c.moveTo(45, -30); c.quadraticCurveTo(115, -20, 112 + w * 0.3, -95 + w); c.stroke();
    c.strokeStyle = S.spot; c.lineWidth = 15.5;
    c.beginPath(); c.moveTo(112 + w * 0.3, -88 + w); c.lineTo(112 + w * 0.3, -97 + w); c.stroke();
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(98, -36); c.lineTo(104, -46); c.moveTo(110, -58); c.lineTo(118, -64); c.stroke();
  } else if (id === 'kanin') {
    c.fillStyle = '#fff'; ell(c, 66, -32, 20, 19); c.fill();
  } else if (id === 'bjorn') {
    c.fillStyle = S.dark; ell(c, 70, -30, 13, 12); c.fill();
  }

  // føtter
  const footCol = id === 'pingvin' ? '#F39C1E' : S.dark;
  c.fillStyle = footCol;
  ell(c, -38, -12, 27, 16); c.fill(); ell(c, 38, -12, 27, 16); c.fill();
  if (id !== 'pingvin') {
    c.fillStyle = S.inner; ell(c, -38, -10, 10, 7); c.fill(); ell(c, 38, -10, 10, 7); c.fill();
  }

  // kropp
  const by = -92 - breathe * 0.3;
  c.fillStyle = S.fur; ell(c, 0, by, S.bodyRx + breathe * 0.4, S.bodyRy); c.fill();
  if (id === 'pingvin') { ell(c, 0, -150, 70, 80); c.fill(); }
  c.fillStyle = S.belly; ell(c, 0, by + 12, S.bodyRx * 0.68, S.bodyRy * 0.74); c.fill();
  if (id === 'gepard') { c.fillStyle = S.spot; for (const s of GEP_SPOTS) { ell(c, s[0], s[1], s[2], s[2]); c.fill(); } }

  // bukser og genser (klippet til kroppen)
  const W8 = P.wear || {};
  const bodyClip = () => {
    c.beginPath(); c.ellipse(0, by, S.bodyRx + breathe * 0.4, S.bodyRy, 0, 0, TAU);
    if (id === 'pingvin') c.ellipse(0, -150, 70, 80, 0, 0, TAU);
  };
  if (W8.legs) {
    const it = W8.legs, waist = by + 18;
    c.save();
    bodyClip(); c.rect(-64, -42, 50, 30); c.rect(14, -42, 50, 30);
    c.clip('nonzero');
    fillPat(c, it, -100, waist, 100, 2, 0, waist, 24);
    c.fillStyle = ribCol(it); c.fillRect(-100, waist, 200, 9);
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, waist + 12); c.lineTo(0, -16); c.stroke();
  }
  if (W8.top) {
    const it = W8.top, hem = by + 24;
    c.save();
    bodyClip(); c.clip();
    // det synlige av genseren er fra under haka (ca. -150) ned til kanten; regnbuen skal fordeles der
    c.fillStyle = it.col; c.fillRect(-100, -250, 200, 102);
    fillPat(c, it, -100, -150, 100, hem, 0, by - 18, 24);
    c.fillStyle = ribCol(it); c.fillRect(-100, hem - 10, 200, 10);
    c.restore();
  }

  // armer / vinger
  const aL = P.armL != null ? P.armL : 0.25 + Math.sin(t * 2.4) * 0.03;
  const aR = P.armR != null ? P.armR : 0.25 + Math.sin(t * 2.4 + 1) * 0.03;
  const armCol = id === 'pingvin' ? S.dark : S.fur;
  arm(c, -S.bodyRx + 14, -132, aL, id === 'pingvin' ? 78 : 62, id === 'pingvin' ? 15 : 18, armCol, 1, W8.top);
  arm(c, S.bodyRx - 14, -132, aR, id === 'pingvin' ? 78 : 62, id === 'pingvin' ? 15 : 18, armCol, -1, W8.top);

  // dyne når dyret sover
  if (P.blanket) {
    c.fillStyle = S.blanket;
    c.beginPath(); c.moveTo(-S.bodyRx - 22, 4); c.lineTo(-S.bodyRx - 14, -112);
    c.quadraticCurveTo(0, -130 - breathe, S.bodyRx + 14, -112); c.lineTo(S.bodyRx + 22, 4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ell(c, -S.bodyRx + 18 + i * (S.bodyRx * 0.62), -88 + j * 34, 6, 6); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath(); c.moveTo(-S.bodyRx - 16, -100); c.quadraticCurveTo(0, -122 - breathe, S.bodyRx + 16, -100);
    c.lineTo(S.bodyRx + 15, -114); c.quadraticCurveTo(0, -136 - breathe, -S.bodyRx - 15, -114); c.closePath(); c.fill();
  }

  // pynt rundt halsen
  if (W8.neck) {
    const it = W8.neck;
    if (it.draw === 'bowtie') bowtie(c, it, 0, -138, 0.9);
    else if (it.draw === 'garland') garland(c, 0, -150, S.headR * 0.85, 26, 1);
    else emoji(c, it.emoji, 0, -140, 74);
  }

  // hode
  c.save();
  c.translate(0, HEAD_Y - breathe * 0.5 + (P.sleep ? 10 : 0));
  c.rotate((P.shake || 0) + (P.headTilt || 0));
  c.translate(0, -HEAD_Y);
  const hr = S.headR;

  // ører bak hodet
  if (id === 'kanin') {
    const droop = P.sleep ? 0.9 : P.tired ? 0.45 : 0;
    const wig = Math.sin(t * 3) * 0.05;
    for (const sx of [-1, 1]) {
      c.save(); c.translate(sx * 26, -255); c.rotate(sx * (0.16 + droop) + wig * sx);
      c.fillStyle = S.fur; ell(c, 0, -46, 19, 54); c.fill();
      c.fillStyle = S.inner; ell(c, 0, -44, 9, 40); c.fill();
      c.restore();
    }
  } else if (id === 'gepard') {
    for (const sx of [-1, 1]) {
      c.fillStyle = S.fur; ell(c, sx * 48, -258, 19, 19); c.fill();
      c.fillStyle = S.spot; ell(c, sx * 48, -258, 11, 11); c.fill();
    }
  } else if (id === 'bjorn') {
    for (const sx of [-1, 1]) {
      c.fillStyle = S.fur; ell(c, sx * 52, -254, 24, 24); c.fill();
      c.fillStyle = S.inner; ell(c, sx * 52, -254, 12, 12); c.fill();
    }
  }

  c.fillStyle = S.fur; ell(c, 0, HEAD_Y, hr + 4, hr - 2); c.fill();
  if (id === 'pingvin') {
    c.fillStyle = '#fff';
    ell(c, -24, -210, 30, 32); c.fill(); ell(c, 24, -210, 30, 32); c.fill();
    ell(c, 0, -182, 40, 26); c.fill();
  } else {
    c.fillStyle = S.muzzle; ell(c, 0, -178, id === 'bjorn' ? 36 : 32, id === 'bjorn' ? 27 : 24); c.fill();
  }
  if (id === 'gepard') {
    c.fillStyle = S.spot; for (const s of GEP_HEAD_SPOTS) { ell(c, s[0], s[1], s[2], s[2]); c.fill(); }
    c.strokeStyle = S.spot; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-17, -200); c.quadraticCurveTo(-24, -186, -22, -172); c.stroke();
    c.beginPath(); c.moveTo(17, -200); c.quadraticCurveTo(24, -186, 22, -172); c.stroke();
  }

  // øyne
  const blink = !P.eyes && (P.blink || false);
  eyes(c, blink ? Object.assign({}, P, { eyes: 'closed' }) : P, -214, 27, 11);

  // kinn
  c.fillStyle = 'rgba(255,120,140,' + (P.blush ? 0.6 : 0.3) + ')';
  ell(c, -46, -186, 12, 8); c.fill(); ell(c, 46, -186, 12, 8); c.fill();

  // nese og munn
  if (id === 'pingvin') {
    mouth(c, P, 0, -176, 26);
    c.fillStyle = '#F39C1E';
    c.beginPath(); c.moveTo(-15, -192); c.quadraticCurveTo(0, -204, 15, -192); c.quadraticCurveTo(0, -174, -15, -192); c.fill();
    c.fillStyle = '#D9811A'; c.beginPath(); c.moveTo(-12, -190); c.quadraticCurveTo(0, -184, 12, -190); c.quadraticCurveTo(0, -180, -12, -190); c.fill();
  } else {
    mouth(c, P, 0, -178, id === 'bjorn' ? 28 : 24);
    c.fillStyle = S.nose;
    if (id === 'kanin') {
      c.beginPath(); c.moveTo(-8, -194); c.lineTo(8, -194); c.lineTo(0, -185); c.closePath(); c.fill();
      if ((P.mouth || 'smile') === 'smile') { c.fillStyle = '#fff'; c.fillRect(-6, -176, 5.5, 8); c.fillRect(0.5, -176, 5.5, 8); }
      c.strokeStyle = 'rgba(80,60,40,.5)'; c.lineWidth = 2;
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 18, -186); c.lineTo(sx * 46, -192); c.moveTo(sx * 18, -181); c.lineTo(sx * 46, -178); c.stroke(); }
    } else {
      ell(c, 0, -192, id === 'bjorn' ? 13 : 10, id === 'bjorn' ? 9 : 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; ell(c, -3, -195, 4, 2.5); c.fill();
    }
  }

  // pynt på hodet og øynene
  if (W8.eyes) {
    if (W8.eyes.draw === 'glasses') glasses(c, W8.eyes, 0, -214, 27, 1);
    else emoji(c, W8.eyes.emoji, 0, -214, 96);
  }
  if (W8.head && W8.head.draw === 'partyhat') partyHat(c, W8.head, id === 'kanin' ? 0 : 8, S.hatY + 22, 1);
  else if (W8.head) {
    const h = W8.head.emoji;
    if (h === '🌸') emoji(c, h, 44, S.hatY + 14, 50, 0.3);
    else if (h === '🎀') emoji(c, h, id === 'kanin' ? 0 : 30, S.hatY + 10, 56, id === 'kanin' ? 0 : 0.25);
    else emoji(c, h, 0, S.hatY - 8, 78);
  }
  c.restore();

  // skitt og skum (ligger over alt)
  if (P.dirt) for (const d of P.dirt) {
    if (d.a <= 0.02) continue;
    c.globalAlpha = Math.min(1, d.a);
    c.fillStyle = '#7A5230';
    ell(c, d.x, d.y, d.r, d.r * 0.85); c.fill();
    ell(c, d.x + d.r * 0.6, d.y - d.r * 0.4, d.r * 0.45, d.r * 0.4); c.fill();
    ell(c, d.x - d.r * 0.5, d.y + d.r * 0.5, d.r * 0.35, d.r * 0.3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.15)'; ell(c, d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.3, d.r * 0.2); c.fill();
    c.globalAlpha = 1;
  }
  if (P.foam) for (const f of P.foam) {
    c.fillStyle = 'rgba(255,255,255,.92)'; ell(c, f.x, f.y, f.r, f.r); c.fill();
    c.strokeStyle = 'rgba(150,200,255,.7)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(190,225,255,.9)'; ell(c, f.x - f.r * 0.3, f.y - f.r * 0.35, f.r * 0.25, f.r * 0.2); c.fill();
  }
  c.restore();
}

// ---------- Naturen ----------
function cloud(c, x, y, s) {
  c.fillStyle = 'rgba(255,255,255,.85)';
  ell(c, x, y, 46 * s, 20 * s); c.fill(); ell(c, x - 30 * s, y + 6 * s, 26 * s, 15 * s); c.fill();
  ell(c, x + 30 * s, y + 5 * s, 30 * s, 16 * s); c.fill(); ell(c, x + 6 * s, y - 14 * s, 26 * s, 18 * s); c.fill();
}
function acacia(c, x, y, s) {
  c.strokeStyle = '#7A5230'; c.lineWidth = 14 * s;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * s, y - 120 * s); c.moveTo(x + 4 * s, y - 80 * s); c.lineTo(x - 40 * s, y - 135 * s);
  c.moveTo(x + 6 * s, y - 100 * s); c.lineTo(x + 50 * s, y - 140 * s); c.stroke();
  c.fillStyle = '#8DA340'; ell(c, x + 4 * s, y - 150 * s, 110 * s, 28 * s); c.fill();
  c.fillStyle = '#A5B94E'; ell(c, x - 10 * s, y - 160 * s, 70 * s, 18 * s); c.fill();
}
function roundTree(c, x, y, s) {
  c.fillStyle = '#8A5A33'; c.fillRect(x - 9 * s, y - 90 * s, 18 * s, 90 * s);
  c.fillStyle = '#4FA94A'; ell(c, x, y - 120 * s, 58 * s, 52 * s); c.fill();
  c.fillStyle = '#62BD55'; ell(c, x - 18 * s, y - 135 * s, 30 * s, 26 * s); c.fill();
  c.fillStyle = '#E84A4A'; for (let i = 0; i < 4; i++) { ell(c, x - 30 * s + i * 20 * s, y - 110 * s + (i % 2) * 22 * s, 6 * s, 6 * s); c.fill(); }
}
function pine(c, x, y, s, snow) {
  c.fillStyle = '#6E4527'; c.fillRect(x - 7 * s, y - 30 * s, 14 * s, 30 * s);
  for (let i = 0; i < 3; i++) {
    const yy = y - 30 * s - i * 45 * s, w = (62 - i * 14) * s;
    c.fillStyle = snow ? '#3E7B6C' : '#2F6B3E';
    c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - 80 * s); c.lineTo(x + w, yy); c.closePath(); c.fill();
    if (snow) {
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(x - w * 0.45, yy - 44 * s); c.lineTo(x, yy - 80 * s); c.lineTo(x + w * 0.45, yy - 44 * s);
      c.quadraticCurveTo(x, yy - 36 * s, x - w * 0.45, yy - 44 * s); c.fill();
    }
  }
}
function flower(c, x, y, s, col) {
  c.strokeStyle = '#3E8E3A'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 22 * s); c.stroke();
  c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ell(c, x + Math.cos(a) * 6 * s, y - 22 * s + Math.sin(a) * 6 * s, 5 * s, 5 * s); c.fill(); }
  c.fillStyle = '#FFE066'; ell(c, x, y - 22 * s, 4 * s, 4 * s); c.fill();
}
function mushroom(c, x, y, s) {
  c.fillStyle = '#FFF4E0'; c.fillRect(x - 5 * s, y - 18 * s, 10 * s, 18 * s);
  c.fillStyle = '#E8423F'; c.beginPath(); c.ellipse(x, y - 18 * s, 18 * s, 13 * s, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#fff'; ell(c, x - 7 * s, y - 24 * s, 3 * s, 3 * s); c.fill(); ell(c, x + 6 * s, y - 22 * s, 2.5 * s, 2.5 * s); c.fill();
}
function grass(c, x, y, s, col) {
  c.strokeStyle = col; c.lineWidth = 3 * s;
  c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x - 9 * s, y - 16 * s); c.moveTo(x, y); c.lineTo(x, y - 20 * s); c.moveTo(x + 6 * s, y); c.lineTo(x + 10 * s, y - 15 * s); c.stroke();
}
function iceBlock(c, x, y, s) {
  c.fillStyle = '#CDE6FA'; c.beginPath(); c.moveTo(x - 40 * s, y); c.lineTo(x - 30 * s, y - 50 * s); c.lineTo(x + 10 * s, y - 62 * s); c.lineTo(x + 42 * s, y - 30 * s); c.lineTo(x + 40 * s, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(x - 26 * s, y - 44 * s); c.lineTo(x + 8 * s, y - 54 * s); c.lineTo(x - 6 * s, y - 30 * s); c.closePath(); c.fill();
}

// Tegner et dyrs hjem i rektangelet (x, y, w, h). ground = hvor bakken starter (0–1).
function drawHabitat(c, hab, x, y, w, h, t, ground) {
  const H = DP.HABITATS[hab];
  const gy = y + h * (ground || 0.74);
  const s = Math.max(0.45, Math.min(w / 700, h / 520));
  const g = c.createLinearGradient(0, y, 0, gy);
  g.addColorStop(0, H.sky[0]); g.addColorStop(1, H.sky[1]);
  c.fillStyle = g; c.fillRect(x, y, w, gy - y + 2);
  c.fillStyle = H.sun; ell(c, x + w * 0.82, y + h * 0.16, 34 * s, 34 * s); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)'; ell(c, x + w * 0.82, y + h * 0.16, 50 * s, 50 * s); c.fill();
  for (let i = 0; i < 3; i++) {
    const cx = x + ((hash(i + 1) * w + t * (8 + i * 4) * s) % (w + 200 * s)) - 100 * s;
    cloud(c, cx, y + h * (0.1 + 0.09 * i), s * (0.7 + 0.3 * hash(i + 7)));
  }
  // åser langt unna
  c.fillStyle = H.far;
  c.beginPath(); c.moveTo(x, gy);
  for (let i = 0; i <= 8; i++) { const xx = x + w * i / 8; c.lineTo(xx, gy - (40 + 50 * hash(i + 3)) * s); }
  c.lineTo(x + w, gy); c.closePath(); c.fill();
  // bakken
  c.fillStyle = H.ground; c.fillRect(x, gy, w, y + h - gy);
  c.fillStyle = H.top;
  c.beginPath(); c.moveTo(x, gy + 10 * s);
  for (let i = 0; i <= 16; i++) c.quadraticCurveTo(x + w * (i - 0.5) / 16, gy - 8 * s, x + w * i / 16, gy + 8 * s);
  c.lineTo(x + w, gy - 2); c.lineTo(x, gy - 2); c.closePath(); c.fill();
  const d = H.deco;
  if (d === 'savanne') {
    acacia(c, x + w * 0.12, gy + 4, s * 1.1); acacia(c, x + w * 0.9, gy + 4, s * 0.8);
    for (let i = 0; i < 9; i++) grass(c, x + w * hash(i + 20), gy + 12 * s + (y + h - gy) * 0.8 * hash(i + 40), s * 1.2, '#A39A3E');
  } else if (d === 'eng') {
    roundTree(c, x + w * 0.1, gy + 4, s); roundTree(c, x + w * 0.9, gy + 4, s * 0.8);
    const cols = ['#FF7BA9', '#FFD24A', '#B58CFF', '#FFFFFF'];
    for (let i = 0; i < 12; i++) flower(c, x + w * hash(i + 50), gy + 16 * s + (y + h - gy) * 0.8 * hash(i + 60), s * 1.1, cols[i % 4]);
  } else if (d === 'skog') {
    pine(c, x + w * 0.06, gy + 4, s * 1.2); pine(c, x + w * 0.2, gy + 4, s * 0.9);
    pine(c, x + w * 0.82, gy + 4, s * 1.1); pine(c, x + w * 0.95, gy + 4, s * 0.8);
    for (let i = 0; i < 6; i++) mushroom(c, x + w * hash(i + 70), gy + 20 * s + (y + h - gy) * 0.75 * hash(i + 80), s * 1.1);
  } else if (d === 'is') {
    pine(c, x + w * 0.08, gy + 4, s, true); pine(c, x + w * 0.92, gy + 4, s * 0.9, true);
    iceBlock(c, x + w * 0.22, gy + 16 * s, s * 0.9); iceBlock(c, x + w * 0.78, gy + 26 * s, s * 0.7);
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 18; i++) {
      const fx = x + w * hash(i + 90) + Math.sin(t + i) * 8 * s;
      const fy = y + ((hash(i + 100) * h + t * 22 * s) % (gy - y));
      ell(c, fx, fy, 3 * s, 3 * s); c.fill();
    }
  }
}

DP.art = { drawAnimal, drawHabitat, emoji, ell, wearIcon, SPEC, HEAD_Y };
})();
