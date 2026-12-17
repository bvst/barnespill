'use strict';
/* Flyskolen – tegning: de tre flyene (del for del), flammer, landskap, flyplass og knappesymboler. */
(function () {
const TAU = Math.PI * 2;

function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function poly(c, pts) { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}
function mix(a, b, k) {
  const p = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const x = p(a), y = p(b);
  return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')';
}
const LINE = 'rgba(30,35,60,.35)';
function fs(c, fill) { c.fillStyle = fill; c.fill(); c.strokeStyle = LINE; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); }
function wheel(c, x, y, r) {
  c.fillStyle = '#2B2B33'; ell(c, x, y, r, r); c.fill();
  c.fillStyle = '#C9CED4'; ell(c, x, y, r * 0.42, r * 0.42); c.fill();
}
function strut(c, x0, y0, x1, y1, w) { c.strokeStyle = '#6A7280'; c.lineWidth = w || 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

// Flamme som peker bakover (mot venstre) fra (x, y). len: lengde, r: halv høyde. ab: etterbrenner (med lyse «diamanter»).
function flame(c, x, y, len, r, t, ab) {
  const fl = 0.9 + 0.1 * Math.sin(t * 47) + 0.05 * Math.sin(t * 91);
  const lay = [['#FF7A1A', 1, 1], ['#FFD23F', 0.66, 0.62], ['#FFFBE0', 0.36, 0.3]];
  if (ab) lay[0][0] = '#FF5A2A';
  for (const [col, kl, kr] of lay) {
    const L = len * kl * fl, R = r * kr;
    c.fillStyle = col; c.beginPath(); c.moveTo(x, y - R);
    c.quadraticCurveTo(x - L * 0.45, y - R * 1.25, x - L, y); c.quadraticCurveTo(x - L * 0.45, y + R * 1.25, x, y + R); c.closePath(); c.fill();
  }
  if (ab) {
    c.fillStyle = 'rgba(190,225,255,.9)';
    for (let i = 0; i < 4; i++) { const dx = len * (0.12 + i * 0.14) * fl; ell(c, x - dx, y, len * 0.035, r * (0.42 - i * 0.07)); c.fill(); }
  }
}

function pilot(c, x, y, r, helmet) {
  c.fillStyle = '#F2C9A0'; ell(c, x, y, r, r); c.fill();
  if (helmet) {
    c.fillStyle = '#F4F4F4'; c.beginPath(); c.arc(x, y, r * 1.12, Math.PI * 0.95, Math.PI * 2.15); c.closePath(); c.fill();
    c.fillStyle = '#39424F'; ell(c, x + r * 0.45, y + r * 0.05, r * 0.5, r * 0.32); c.fill();
  } else {
    c.fillStyle = '#7A5230'; c.beginPath(); c.arc(x, y, r * 1.08, Math.PI * 0.95, Math.PI * 1.95); c.closePath(); c.fill();
    c.fillStyle = '#2B2140'; ell(c, x + r * 0.5, y + r * 0.05, r * 0.14, r * 0.14); c.fill();
    c.strokeStyle = '#2B2140'; c.lineWidth = r * 0.12; c.lineCap = 'round'; c.beginPath(); c.arc(x + r * 0.45, y + r * 0.3, r * 0.3, 0.5, 1.9); c.stroke();
  }
}

// ---------- Flyene. Tegnes i egne mål: nesa mot høyre, kroppen fra x = -150 til 150, midten i (0, 0). ----------
const RED = '#E8443A', BLUE = '#2F6FD0', GREY = '#8E9AAB';
const DRAW = {
  prop: {
    order: ['hale', 'kropp', 'motor', 'hjul', 'vinge'],
    hale(c) {
      c.beginPath(); c.moveTo(-148, -8); c.lineTo(-138, -66); c.quadraticCurveTo(-134, -75, -122, -73); c.lineTo(-104, -70); c.lineTo(-76, -14); c.closePath(); fs(c, shade(RED, -0.08));
      c.fillStyle = '#fff'; poly(c, [-134, -56, -110, -56, -104, -46, -136, -46]); c.fill();
      rr(c, -154, -14, 64, 12, 6); fs(c, shade(RED, -0.28));
    },
    kropp(c) {
      const body = () => { c.beginPath(); c.moveTo(118, -24); c.quadraticCurveTo(150, -22, 150, 2); c.quadraticCurveTo(150, 26, 118, 28); c.lineTo(-50, 26); c.quadraticCurveTo(-110, 20, -150, -2); c.lineTo(-150, -14); c.lineTo(-40, -28); c.closePath(); };
      body(); fs(c, RED);
      c.save(); body(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-160, 4, 330, 8); c.restore();
      pilot(c, 30, -38, 11, false);
      c.beginPath(); c.moveTo(-38, -27); c.quadraticCurveTo(-22, -62, 20, -62); c.quadraticCurveTo(64, -60, 86, -25); c.closePath(); fs(c, 'rgba(160,215,255,.6)');
      c.strokeStyle = LINE; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -61); c.lineTo(2, -27); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, -8, -46, 4, 10, 0.5); c.fill();
    },
    motor(c, o) {
      c.beginPath(); c.moveTo(106, -25); c.lineTo(126, -24.5); c.quadraticCurveTo(150, -21, 150, 2); c.quadraticCurveTo(150, 26, 126, 28); c.lineTo(106, 28); c.closePath(); fs(c, '#E9EDF2');
      c.fillStyle = '#555C68'; rr(c, 112, 20, 20, 7, 3); c.fill();
      // propellen: bladene «krymper» når de snurrer mot oss, og blir til en skive når det går fort
      const sp = o.power || 0, k = Math.cos(o.spin || 0);
      c.fillStyle = 'rgba(70,75,90,' + (0.1 + 0.2 * sp) * (sp > 0.05 ? 1 : 0) + ')'; ell(c, 158, 1, 7, 66); c.fill();
      c.globalAlpha *= sp > 0.5 ? 0.35 : 1;
      c.fillStyle = '#3B424F';
      ell(c, 158, 1 - 33 * k, 5.5, Math.abs(33 * k)); c.fill(); ell(c, 158, 1 + 33 * k, 5.5, Math.abs(33 * k)); c.fill();
      c.fillStyle = '#FFD23F'; ell(c, 158, 1 - 62 * k, 4, 4); c.fill(); ell(c, 158, 1 + 62 * k, 4, 4); c.fill();
      c.globalAlpha = o.alpha == null ? 1 : o.alpha;
      c.beginPath(); c.moveTo(148, -10); c.quadraticCurveTo(174, 1, 148, 12); c.closePath(); fs(c, '#444B57');
    },
    hjul(c) {
      strut(c, 6, 26, 12, 58, 6); strut(c, 112, 26, 112, 54, 5);
      wheel(c, 12, 62, 13); wheel(c, 112, 64, 11);
    },
    vinge(c) {
      c.beginPath(); c.moveTo(62, 10); c.lineTo(-38, 10); c.lineTo(-74, 36); c.quadraticCurveTo(-77, 44, -66, 44); c.lineTo(14, 44); c.quadraticCurveTo(24, 44, 30, 38); c.closePath(); fs(c, shade(RED, -0.14));
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-66, 37); c.lineTo(22, 37); c.stroke();
    }
  },
  pass: {
    order: ['hale', 'hjul', 'kropp', 'vinge', 'motor'],
    hale(c) {
      c.beginPath(); c.moveTo(-150, -14); c.lineTo(-146, -80); c.quadraticCurveTo(-144, -87, -134, -85); c.lineTo(-116, -82); c.lineTo(-72, -19); c.closePath(); fs(c, BLUE);
      c.fillStyle = '#FFD23F'; ell(c, -126, -52, 11, 11); c.fill();
      poly(c, [-100, -10, -146, -10, -166, 4, -132, 6]); fs(c, '#C9D0DA');
    },
    hjul(c, o) {
      const k = o.gear == null ? 1 : o.gear; if (k < 0.03) return;
      strut(c, 104, 16, 104, 18 + 27 * k, 5); wheel(c, 104, 18 + 27 * k, 8);
      strut(c, -12, 16, -12, 18 + 22 * k, 6); wheel(c, -21, 18 + 25 * k, 10); wheel(c, -3, 18 + 25 * k, 10);
    },
    kropp(c) {
      const body = () => { c.beginPath(); c.moveTo(108, -20); c.quadraticCurveTo(140, -20, 150, 0); c.quadraticCurveTo(146, 18, 112, 20); c.lineTo(-70, 20); c.quadraticCurveTo(-120, 16, -152, -6); c.lineTo(-152, -14); c.lineTo(-90, -20); c.closePath(); };
      body(); fs(c, '#F7F9FC');
      c.save(); body(); c.clip(); c.fillStyle = BLUE; c.fillRect(-160, 8, 330, 20); c.fillStyle = '#FFD23F'; c.fillRect(-160, 5, 330, 3); c.restore();
      c.fillStyle = '#3B4A66'; for (let x = -84; x <= 92; x += 13) { rr(c, x, -11, 7, 9, 3); c.fill(); }
      poly(c, [120, -13, 135, -10, 141, -3, 122, -4]); c.fill();
      c.strokeStyle = 'rgba(30,35,60,.3)'; c.lineWidth = 1.5; rr(c, 100, -15, 11, 22, 3); c.stroke(); rr(c, -98, -15, 11, 22, 3); c.stroke();
    },
    vinge(c) {
      poly(c, [36, 8, -28, 8, -92, 50, -70, 52]); fs(c, '#D5DBE4');
      c.strokeStyle = 'rgba(30,35,60,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-36, 16); c.lineTo(-80, 46); c.stroke();
      poly(c, [-92, 50, -102, 32, -92, 34, -80, 51]); fs(c, BLUE);
    },
    motor(c, o) {
      poly(c, [12, 20, -12, 20, -4, 30, 16, 30]); fs(c, '#B8C0CC');
      poly(c, [-12, 31, -28, 36, -28, 41, -12, 46]); fs(c, '#7C8594');
      rr(c, -14, 26, 58, 25, 11); fs(c, '#F7F9FC');
      c.fillStyle = BLUE; rr(c, 32, 26, 12, 25, 6); c.fill();
      c.fillStyle = '#2B2F38'; ell(c, 42, 38.5, 4, 10.5); c.fill();
      c.strokeStyle = '#AEB6C2'; c.lineWidth = 1.5; const a = (o.spin || 0);
      for (let i = 0; i < 3; i++) { const k = Math.cos(a + i * 1.05); c.beginPath(); c.moveTo(42, 38.5 - 9 * k); c.lineTo(42, 38.5 + 9 * k); c.stroke(); }
    }
  },
  jager: {
    order: ['hale', 'hjul', 'kropp', 'motor', 'vinge'],
    hale(c) {
      poly(c, [-128, -14, -116, -60, -98, -60, -72, -14]); fs(c, shade(GREY, -0.32));
      poly(c, [-116, -14, -100, -66, -80, -66, -54, -14]); fs(c, shade(GREY, -0.1));
      c.fillStyle = '#FF8A2A'; poly(c, [-100, -66, -80, -66, -75, -56, -103, -56]); c.fill();
      poly(c, [-92, 4, -138, 4, -162, 16, -122, 16]); fs(c, shade(GREY, -0.22));
    },
    hjul(c, o) {
      const k = o.gear == null ? 1 : o.gear; if (k < 0.03) return;
      strut(c, 92, 12, 92, 14 + 26 * k, 4); wheel(c, 92, 14 + 26 * k, 7);
      strut(c, -34, 12, -34, 14 + 24 * k, 5); wheel(c, -34, 14 + 24 * k, 9);
    },
    kropp(c) {
      const body = () => { c.beginPath(); c.moveTo(150, 3); c.lineTo(84, -10); c.lineTo(-10, -16); c.lineTo(-128, -14); c.lineTo(-140, -10); c.lineTo(-140, 14); c.lineTo(64, 16); c.quadraticCurveTo(120, 14, 150, 3); c.closePath(); };
      body(); fs(c, GREY);
      c.save(); body(); c.clip(); c.fillStyle = shade(GREY, -0.4); c.fillRect(116, -20, 40, 40); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-150, -18, 270, 9); c.restore();
      pilot(c, 40, -19, 9, true);
      c.beginPath(); c.moveTo(86, -10); c.quadraticCurveTo(70, -37, 36, -37); c.quadraticCurveTo(8, -35, -8, -16); c.closePath(); fs(c, 'rgba(160,215,255,.6)');
      c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, 14, -27, 3, 8, 0.9); c.fill();
      c.fillStyle = '#2B2F38'; poly(c, [66, 3, 44, 3, 36, 16, 62, 16]); c.fill();
      c.fillStyle = '#FFD23F'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4 : 9; c.lineTo(-24 + Math.cos(a) * q, -1 + Math.sin(a) * q); } c.closePath(); c.fill();
    },
    motor(c, o) {
      if ((o.power || 0) > 0.05) flame(c, -158, 2, 14 + 34 * o.power + 190 * (o.ab || 0), 7 + 4 * (o.ab || 0), o.t || 0, (o.ab || 0) > 0.3);
      poly(c, [-96, -14.5, -128, -14, -140, -10, -140, 14, -96, 15]); fs(c, '#6B7789');
      poly(c, [-140, -9, -160, -6, -160, 10, -140, 13]); fs(c, '#3A3F4A');
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; for (let x = -146; x >= -156; x -= 5) { c.beginPath(); c.moveTo(x, -7); c.lineTo(x, 11); c.stroke(); }
    },
    vinge(c) {
      poly(c, [34, 6, -66, 6, -102, 34, -74, 36]); fs(c, shade(GREY, -0.16));
      c.fillStyle = '#FF8A2A'; poly(c, [-94, 28, -102, 34, -74, 36, -66, 30]); c.fill();
    }
  }
};
// Hvor delene sitter (x, y, bredde, høyde) – brukes til å treffe dem med fingeren og til å dra dem.
const PART_BOX = {
  prop: { hale: [-156, -76, 84, 76], kropp: [-150, -62, 300, 92], motor: [104, -66, 72, 134], hjul: [-6, 26, 134, 50], vinge: [-78, 8, 142, 38] },
  pass: { hale: [-168, -88, 98, 96], hjul: [-32, 16, 146, 38], kropp: [-152, -22, 304, 44], vinge: [-104, 8, 142, 46], motor: [-30, 18, 78, 34] },
  jager: { hale: [-164, -68, 112, 86], hjul: [-46, 12, 148, 36], kropp: [-100, -38, 250, 56], motor: [-162, -16, 68, 34], vinge: [-104, 5, 140, 33] }
};
// o: { spin, power, gear (0..1), ab (0..1), t, only: del, skip: {del: true}, alpha }
function drawPlane(c, id, o) {
  o = o || {};
  const D = DRAW[id];
  for (const p of D.order) {
    if (o.only && o.only !== p) continue;
    if (o.skip && o.skip[p]) continue;
    c.save(); if (o.alpha != null) c.globalAlpha = o.alpha;
    D[p](c, o);
    c.restore();
  }
}
function drawPart(c, id, part, o) { c.save(); if (o && o.alpha != null) c.globalAlpha = o.alpha; DRAW[id][part](c, o || {}); c.restore(); }

// ---------- Landskap ----------
function cloud(c, x, y, s, a) {
  c.fillStyle = 'rgba(255,255,255,' + (a == null ? 0.95 : a) + ')';
  c.beginPath();
  c.ellipse(x - s * 0.55, y + s * 0.1, s * 0.42, s * 0.3, 0, 0, TAU); c.ellipse(x, y - s * 0.12, s * 0.5, s * 0.42, 0, 0, TAU);
  c.ellipse(x + s * 0.55, y + s * 0.08, s * 0.45, s * 0.32, 0, 0, TAU); c.rect(x - s * 0.6, y + s * 0.1, s * 1.2, s * 0.3);
  c.ellipse(x - s * 0.6, y + s * 0.25, s * 0.15, s * 0.15, 0, 0, TAU); c.ellipse(x + s * 0.6, y + s * 0.25, s * 0.15, s * 0.15, 0, 0, TAU);
  c.fill();
}
function sun(c, x, y, r, t) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(255,235,130,.35)'; ell(c, 0, 0, r * 1.7, r * 1.7); c.fill();
  c.strokeStyle = '#FFD23F'; c.lineWidth = r * 0.14; c.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.2; c.beginPath(); c.moveTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25); c.lineTo(Math.cos(a) * r * 1.55, Math.sin(a) * r * 1.55); c.stroke(); }
  c.fillStyle = '#FFD23F'; ell(c, 0, 0, r, r); c.fill();
  c.restore();
}
// Alt under tegnes med (x, y) = punktet på bakken, s = størrelse.
function tree(c, x, y, s) {
  c.fillStyle = '#8A5A34'; c.fillRect(x - s * 0.06, y - s * 0.4, s * 0.12, s * 0.4);
  c.fillStyle = '#3F9B4B'; ell(c, x, y - s * 0.62, s * 0.3, s * 0.36); c.fill();
  c.fillStyle = '#56B35E'; ell(c, x - s * 0.08, y - s * 0.7, s * 0.16, s * 0.18); c.fill();
}
function pine(c, x, y, s) {
  c.fillStyle = '#8A5A34'; c.fillRect(x - s * 0.05, y - s * 0.2, s * 0.1, s * 0.2);
  c.fillStyle = '#2F7D4A';
  for (let i = 0; i < 3; i++) { const b = y - s * (0.15 + i * 0.25), w = s * (0.3 - i * 0.07); poly(c, [x - w, b, x + w, b, x, b - s * 0.4]); c.fill(); }
}
function palm(c, x, y, s) {
  c.strokeStyle = '#A9743E'; c.lineWidth = s * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.12, y - s * 0.45, x + s * 0.04, y - s * 0.8); c.stroke();
  c.strokeStyle = '#3F9B4B'; c.lineWidth = s * 0.1;
  for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.6; c.beginPath(); c.moveTo(x + s * 0.04, y - s * 0.8); c.quadraticCurveTo(x + s * 0.04 + Math.cos(a) * s * 0.3, y - s * 0.95, x + s * 0.04 + Math.cos(a) * s * 0.45, y - s * 0.8 + Math.sin(a) * s * 0.1 + s * 0.12); c.stroke(); }
}
function house(c, x, y, s, col) {
  c.fillStyle = col || '#F4E3C1'; c.fillRect(x - s * 0.3, y - s * 0.4, s * 0.6, s * 0.4);
  c.fillStyle = '#C8553D'; poly(c, [x - s * 0.38, y - s * 0.4, x + s * 0.38, y - s * 0.4, x, y - s * 0.72]); c.fill();
  c.fillStyle = '#7A5230'; c.fillRect(x - s * 0.07, y - s * 0.24, s * 0.14, s * 0.24);
  c.fillStyle = '#BFE6FF'; c.fillRect(x + s * 0.12, y - s * 0.3, s * 0.11, s * 0.11); c.fillRect(x - s * 0.23, y - s * 0.3, s * 0.11, s * 0.11);
}
function boat(c, x, y, s, t) {
  y += Math.sin(t * 2 + x) * s * 0.03;
  c.fillStyle = '#fff'; poly(c, [x, y - s * 0.75, x, y - s * 0.15, x + s * 0.38, y - s * 0.15]); c.fill();
  c.fillStyle = '#FFD23F'; poly(c, [x - s * 0.05, y - s * 0.6, x - s * 0.05, y - s * 0.15, x - s * 0.3, y - s * 0.15]); c.fill();
  c.fillStyle = '#C8553D'; poly(c, [x - s * 0.42, y - s * 0.12, x + s * 0.45, y - s * 0.12, x + s * 0.32, y + s * 0.04, x - s * 0.32, y + s * 0.04]); c.fill();
}
function balloon(c, x, y, s, col) {
  c.strokeStyle = '#7A5230'; c.lineWidth = Math.max(1, s * 0.02);
  c.beginPath(); c.moveTo(x - s * 0.22, y - s * 0.35); c.lineTo(x - s * 0.09, y); c.moveTo(x + s * 0.22, y - s * 0.35); c.lineTo(x + s * 0.09, y); c.stroke();
  c.fillStyle = col; ell(c, x, y - s * 0.62, s * 0.4, s * 0.45); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, x, y - s * 0.62, s * 0.14, s * 0.45); c.fill();
  c.fillStyle = '#A9743E'; rr(c, x - s * 0.1, y, s * 0.2, s * 0.15, s * 0.03); c.fill();
}
function hangar(c, x, y, s) {
  c.fillStyle = '#C9D0DA'; c.beginPath(); c.moveTo(x - s * 0.6, y); c.lineTo(x - s * 0.6, y - s * 0.3); c.quadraticCurveTo(x, y - s * 0.78, x + s * 0.6, y - s * 0.3); c.lineTo(x + s * 0.6, y); c.closePath(); c.fill();
  c.fillStyle = '#5E6B7D'; c.beginPath(); c.moveTo(x - s * 0.45, y); c.lineTo(x - s * 0.45, y - s * 0.26); c.quadraticCurveTo(x, y - s * 0.6, x + s * 0.45, y - s * 0.26); c.lineTo(x + s * 0.45, y); c.closePath(); c.fill();
  c.fillStyle = '#E8443A'; c.fillRect(x - s * 0.6, y - s * 0.33, s * 1.2, s * 0.035);
}
function tower(c, x, y, s) {
  c.fillStyle = '#E9EDF2'; poly(c, [x - s * 0.09, y, x + s * 0.09, y, x + s * 0.06, y - s * 0.72, x - s * 0.06, y - s * 0.72]); c.fill();
  c.fillStyle = '#5E6B7D'; poly(c, [x - s * 0.2, y - s * 0.7, x + s * 0.2, y - s * 0.7, x + s * 0.16, y - s * 0.92, x - s * 0.16, y - s * 0.92]); c.fill();
  c.fillStyle = '#BFE6FF'; poly(c, [x - s * 0.17, y - s * 0.74, x + s * 0.17, y - s * 0.74, x + s * 0.145, y - s * 0.88, x - s * 0.145, y - s * 0.88]); c.fill();
  c.fillStyle = '#E8443A'; c.fillRect(x - s * 0.19, y - s * 0.97, s * 0.38, s * 0.06);
  c.strokeStyle = '#5E6B7D'; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(x, y - s * 0.97); c.lineTo(x, y - s * 1.15); c.stroke();
  c.fillStyle = '#E8443A'; ell(c, x, y - s * 1.16, s * 0.025, s * 0.025); c.fill();
}
function terminal(c, x, y, s) {
  c.fillStyle = '#F4F0E6'; rr(c, x - s * 0.9, y - s * 0.36, s * 1.8, s * 0.36, s * 0.04); c.fill();
  c.fillStyle = '#2F6FD0'; c.fillRect(x - s * 0.9, y - s * 0.4, s * 1.8, s * 0.07);
  c.fillStyle = '#BFE6FF'; for (let i = 0; i < 7; i++) c.fillRect(x - s * 0.8 + i * s * 0.24, y - s * 0.27, s * 0.16, s * 0.16);
}
function windsock(c, x, y, s, t) {
  c.strokeStyle = '#6A7280'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.6); c.stroke();
  const w = Math.sin(t * 3) * s * 0.03;
  for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : '#FF8A2A'; poly(c, [x - i * s * 0.09, y - s * 0.6 + w * i * 0.4, x - (i + 1) * s * 0.09, y - s * 0.585 + w * (i + 1) * 0.4, x - (i + 1) * s * 0.09, y - s * 0.485 + w * (i + 1) * 0.4, x - i * s * 0.09, y - s * 0.47 + w * i * 0.4]); c.fill(); }
}
function person(c, x, y, s, col, t) {
  const sw = Math.sin(t * 10) * s * 0.12;
  c.strokeStyle = '#39424F'; c.lineWidth = s * 0.12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y - s * 0.4); c.lineTo(x - sw, y); c.moveTo(x, y - s * 0.4); c.lineTo(x + sw, y); c.stroke();
  c.fillStyle = col; rr(c, x - s * 0.16, y - s * 0.8, s * 0.32, s * 0.45, s * 0.1); c.fill();
  c.fillStyle = '#F2C9A0'; ell(c, x, y - s * 0.95, s * 0.16, s * 0.16); c.fill();
}

// ---------- Symboler på knappene (x, y = midten, s = knappens størrelse) ----------
const ICON = {
  home(c, x, y, s) { c.fillStyle = '#FF8A2A'; poly(c, [x - s * 0.3, y - s * 0.02, x, y - s * 0.3, x + s * 0.3, y - s * 0.02]); c.fill(); c.fillStyle = '#F4E3C1'; c.fillRect(x - s * 0.21, y - s * 0.03, s * 0.42, s * 0.28); c.fillStyle = '#7A5230'; c.fillRect(x - s * 0.06, y + s * 0.07, s * 0.12, s * 0.18); },
  back(c, x, y, s) { c.strokeStyle = '#2B2140'; c.lineWidth = s * 0.11; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + s * 0.08, y - s * 0.2); c.lineTo(x - s * 0.14, y); c.lineTo(x + s * 0.08, y + s * 0.2); c.stroke(); },
  next(c, x, y, s) { c.strokeStyle = '#fff'; c.lineWidth = s * 0.11; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - s * 0.08, y - s * 0.2); c.lineTo(x + s * 0.14, y); c.lineTo(x - s * 0.08, y + s * 0.2); c.stroke(); },
  prev(c, x, y, s) { c.strokeStyle = '#fff'; c.lineWidth = s * 0.11; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + s * 0.08, y - s * 0.2); c.lineTo(x - s * 0.14, y); c.lineTo(x + s * 0.08, y + s * 0.2); c.stroke(); },
  play(c, x, y, s) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.14, y - s * 0.24); c.lineTo(x + s * 0.26, y); c.lineTo(x - s * 0.14, y + s * 0.24); c.closePath(); c.fill(); },
  sound(c, x, y, s, off) {
    c.fillStyle = '#2B2140'; poly(c, [x - s * 0.26, y - s * 0.08, x - s * 0.12, y - s * 0.08, x + s * 0.04, y - s * 0.22, x + s * 0.04, y + s * 0.22, x - s * 0.12, y + s * 0.08, x - s * 0.26, y + s * 0.08]); c.fill();
    c.strokeStyle = '#2B2140'; c.lineWidth = s * 0.05; c.lineCap = 'round';
    if (off) { c.strokeStyle = '#E8443A'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(x + s * 0.12, y - s * 0.1); c.lineTo(x + s * 0.3, y + s * 0.1); c.moveTo(x + s * 0.3, y - s * 0.1); c.lineTo(x + s * 0.12, y + s * 0.1); c.stroke(); }
    else { c.beginPath(); c.arc(x + s * 0.04, y, s * 0.14, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(x + s * 0.04, y, s * 0.25, -0.8, 0.8); c.stroke(); }
  },
  bulb(c, x, y, s) {
    c.fillStyle = '#FFD23F'; ell(c, x, y - s * 0.07, s * 0.2, s * 0.2); c.fill(); c.fillRect(x - s * 0.1, y + s * 0.06, s * 0.2, s * 0.08);
    c.fillStyle = '#8A8F98'; rr(c, x - s * 0.09, y + s * 0.14, s * 0.18, s * 0.11, s * 0.03); c.fill();
    c.strokeStyle = '#FFB000'; c.lineWidth = s * 0.04; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * s * 0.27, y - s * 0.07 + Math.sin(a) * s * 0.27); c.lineTo(x + Math.cos(a) * s * 0.35, y - s * 0.07 + Math.sin(a) * s * 0.35); c.stroke(); }
  },
  wrench(c, x, y, s) {
    c.save(); c.translate(x, y); c.rotate(-0.7);
    c.fillStyle = '#6A7280'; rr(c, -s * 0.05, -s * 0.1, s * 0.1, s * 0.4, s * 0.04); c.fill();
    ell(c, 0, -s * 0.16, s * 0.14, s * 0.14); c.fill();
    c.fillStyle = '#FFFAF0'; c.fillRect(-s * 0.05, -s * 0.34, s * 0.1, s * 0.16);
    c.restore();
  },
  wheel(c, x, y, s, up) {
    strut(c, x, y - s * 0.28, x, y, s * 0.07); wheel(c, x, y + s * 0.06, s * 0.17);
    c.strokeStyle = up ? '#3BB273' : '#FF8A2A'; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.lineJoin = 'round';
    const d = up ? -1 : 1, ax = x + s * 0.28;
    c.beginPath(); c.moveTo(ax, y - d * s * 0.16); c.lineTo(ax, y + d * s * 0.16); c.moveTo(ax - s * 0.09, y + d * s * 0.06); c.lineTo(ax, y + d * s * 0.17); c.lineTo(ax + s * 0.09, y + d * s * 0.06); c.stroke();
  },
  flame(c, x, y, s, t) { c.save(); c.translate(x + s * 0.02, y + s * 0.26); c.rotate(Math.PI / 2); flame(c, 0, 0, s * 0.55, s * 0.19, t || 0, false); c.restore(); },
  loop(c, x, y, s) {
    c.strokeStyle = '#2F6FD0'; c.lineWidth = s * 0.08; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, s * 0.2, Math.PI * 0.75, Math.PI * 2.4); c.stroke();
    c.fillStyle = '#2F6FD0'; const a = Math.PI * 2.4, px = x + Math.cos(a) * s * 0.2, py = y + Math.sin(a) * s * 0.2;
    c.beginPath(); c.moveTo(px - s * 0.12, py - s * 0.02); c.lineTo(px + s * 0.1, py - s * 0.04); c.lineTo(px - s * 0.02, py + s * 0.14); c.closePath(); c.fill();
  },
  again(c, x, y, s) {
    c.strokeStyle = '#fff'; c.lineWidth = s * 0.09; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, s * 0.2, -0.4, Math.PI * 1.5); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.02, y - s * 0.32); c.lineTo(x + s * 0.14, y - s * 0.2); c.lineTo(x - s * 0.02, y - s * 0.08); c.closePath(); c.fill();
  }
};

FLY.art = { TAU, ell, rr, poly, hash, shade, mix, flame, wheel, strut, drawPlane, drawPart, PART_BOX, cloud, sun, tree, pine, palm, house, boat, balloon, hangar, tower, terminal, windsock, person, ICON };
})();
