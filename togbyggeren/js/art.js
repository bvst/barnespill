'use strict';
/* Togbyggeren – tegning: landskap, treskinner, bygninger, tog (ovenfra og fra siden) og ikoner. */
(function () {
const TAU = Math.PI * 2;
const TR = TB.track;

function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
}

// ---------- Landskap ----------
const GRASS = '#8CCB5E', GRASS2 = '#84C356', WATER = '#5BB8E8', ROAD = '#8A8F98';
function drawTerrain(c, T, t) {
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    const ch = TB.MAP[r][col], x = col * T, y = r * T;
    c.fillStyle = (col + r) % 2 ? GRASS : GRASS2;
    c.fillRect(x, y, T + 0.5, T + 0.5);
    if (ch === '.' || ch === '^') {
      // små blomster og gresstuster
      const h = hash(col * 31 + r * 7);
      if (h > 0.55 && ch === '.') {
        c.fillStyle = h > 0.8 ? '#FFF5B8' : '#F7A6C8';
        ell(c, x + T * (0.2 + hash(col + r * 3) * 0.6), y + T * (0.2 + hash(col * 5 + r) * 0.6), T * 0.04, T * 0.04); c.fill();
      }
      c.strokeStyle = 'rgba(40,100,30,.25)'; c.lineWidth = T * 0.02;
      const gx = x + T * hash(col * 13 + r), gy = y + T * hash(col + r * 17);
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - T * 0.03, gy - T * 0.07); c.moveTo(gx, gy); c.lineTo(gx + T * 0.03, gy - T * 0.07); c.stroke();
    }
  }
  // elva
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    const ch = TB.MAP[r][col];
    if (ch !== '~' && ch !== 'w') continue;
    const x = col * T, y = r * T;
    c.fillStyle = '#D9C28A';
    c.fillRect(x + T * 0.04, y - 1, T * 0.92, T + 2);
    c.fillStyle = WATER;
    c.fillRect(x + T * 0.1, y - 1, T * 0.8, T + 2);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = T * 0.03; c.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const wy = y + T * ((0.3 + i * 0.45 + t * 0.25) % 1);
      const wx = x + T * (0.3 + 0.35 * i);
      c.beginPath(); c.moveTo(wx - T * 0.08, wy); c.quadraticCurveTo(wx, wy - T * 0.05, wx + T * 0.08, wy); c.stroke();
    }
  }
  // veien
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    const ch = TB.MAP[r][col];
    if (ch !== '=' && ch !== 'w') continue;
    const x = col * T, y = r * T;
    if (ch === 'w') {
      c.fillStyle = '#B9B2A4'; c.fillRect(x, y + T * 0.16, T, T * 0.68);
      c.fillStyle = '#7C7468'; c.fillRect(x, y + T * 0.16, T, T * 0.05); c.fillRect(x, y + T * 0.79, T, T * 0.05);
    }
    c.fillStyle = ROAD; c.fillRect(x, y + T * 0.2, T + 0.5, T * 0.6);
    c.fillStyle = '#F2F2F2';
    for (let i = 0; i < 2; i++) c.fillRect(x + T * (0.1 + i * 0.5), y + T * 0.48, T * 0.28, T * 0.04);
  }
}

function drawRoadBridge(c, T, col, row) {
  const x = col * T, y = row * T;
  c.fillStyle = 'rgba(0,40,80,.25)'; c.fillRect(x, y + T * 0.26, T, T * 0.62);
  c.fillStyle = '#B9B2A4'; c.fillRect(x, y + T * 0.16, T, T * 0.68);
  c.fillStyle = '#7C7468'; c.fillRect(x, y + T * 0.16, T, T * 0.05); c.fillRect(x, y + T * 0.79, T, T * 0.05);
  c.fillStyle = ROAD; c.fillRect(x, y + T * 0.2, T, T * 0.6);
  c.fillStyle = '#F2F2F2'; c.fillRect(x + T * 0.1, y + T * 0.48, T * 0.28, T * 0.04); c.fillRect(x + T * 0.6, y + T * 0.48, T * 0.28, T * 0.04);
}

// ---------- Fjellet (tegnes over tunnelene) ----------
function isMtn(c, r) { return TR.terrain(c, r) === '^'; }
function drawMountain(c, T, board, alpha) {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = '#9A8670';
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    if (!isMtn(col, r)) continue;
    const x = col * T, y = r * T, q = T * 0.32;
    const n = isMtn(col, r - 1), e = isMtn(col + 1, r), s = isMtn(col, r + 1), w = isMtn(col - 1, r);
    // avrundet bare i hjørnene som vender ut av fjellet
    const nw = !n && !w ? q : 0, ne = !n && !e ? q : 0, se = !s && !e ? q : 0, sw = !s && !w ? q : 0;
    const x1 = x + T + (e ? 0.5 : 0), y1 = y + T + (s ? 0.5 : 0);
    c.beginPath();
    c.moveTo(x + nw, y); c.lineTo(x1 - ne, y); if (ne) c.arcTo(x1, y, x1, y + ne, ne);
    c.lineTo(x1, y1 - se); if (se) c.arcTo(x1, y1, x1 - se, y1, se);
    c.lineTo(x + sw, y1); if (sw) c.arcTo(x, y1, x, y1 - sw, sw);
    c.lineTo(x, y + nw); if (nw) c.arcTo(x, y, x + nw, y, nw);
    c.closePath(); c.fill();
  }
  // topper med snø
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    if (!isMtn(col, r)) continue;
    const x = col * T, y = r * T, h = hash(col * 3 + r * 11);
    const px = x + T * (0.35 + h * 0.3), py = y + T * 0.72, ph = T * (0.55 + h * 0.2), pw = T * 0.42;
    c.fillStyle = '#7D6B58';
    c.beginPath(); c.moveTo(px - pw, py); c.lineTo(px, py - ph); c.lineTo(px + pw, py); c.closePath(); c.fill();
    c.fillStyle = '#B49C82';
    c.beginPath(); c.moveTo(px, py - ph); c.lineTo(px + pw, py); c.lineTo(px + pw * 0.2, py); c.closePath(); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.moveTo(px - pw * 0.32, py - ph * 0.68); c.lineTo(px, py - ph); c.lineTo(px + pw * 0.32, py - ph * 0.68);
    c.lineTo(px + pw * 0.12, py - ph * 0.6); c.lineTo(px, py - ph * 0.7); c.lineTo(px - pw * 0.14, py - ph * 0.6); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  // tunnelåpninger der skinnene går inn i fjellet
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    if (!isMtn(col, r)) continue;
    const p = board[r][col];
    if (!p) continue;
    for (const e of TR.ends(p)) {
      const nc = col + TR.DX[e], nr = r + TR.DY[e];
      if (isMtn(nc, nr)) continue;
      const ex = (col + TR.EDGE[e][0]) * T, ey = (r + TR.EDGE[e][1]) * T;
      c.save(); c.translate(ex, ey); c.rotate([Math.PI, -Math.PI / 2, 0, Math.PI / 2][e]);
      // buen peker ut av fjellet
      c.fillStyle = '#6E6052'; rr(c, -T * 0.36, -T * 0.16, T * 0.72, T * 0.2, T * 0.05); c.fill();
      c.fillStyle = '#7F7466'; c.beginPath(); c.arc(0, 0, T * 0.34, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = '#2A2420'; c.beginPath(); c.arc(0, 0, T * 0.25, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = '#5B5045'; c.lineWidth = T * 0.03;
      for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; c.beginPath(); c.moveTo(Math.cos(a) * T * 0.25, Math.sin(a) * T * 0.25); c.lineTo(Math.cos(a) * T * 0.34, Math.sin(a) * T * 0.34); c.stroke(); }
      c.restore();
    }
  }
  c.restore();
}

// ---------- Treskinner ----------
const WOOD = '#E9C78F', WOOD_EDGE = '#B98A52', GROOVE = '#C49558';
function sampleRoute(a, b, n) {
  const len = TR.routeLen(a, b), pts = [];
  for (let i = 0; i <= n; i++) pts.push(TR.routePoint(a, b, len * i / n));
  return pts;
}
function strokeOffset(c, pts, T, off) {
  c.beginPath();
  pts.forEach((p, i) => {
    const nx = -Math.sin(p.ang), ny = Math.cos(p.ang);
    const x = (p.x + nx * off) * T, y = (p.y + ny * off) * T;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  });
  c.stroke();
}
function drawRoute(c, a, b, T, opt) {
  opt = opt || {};
  const pts = sampleRoute(a, b, a === b || TR.OPP(a) === b ? 2 : 12);
  c.lineCap = 'butt'; c.lineJoin = 'round';
  c.strokeStyle = opt.edge || WOOD_EDGE; c.lineWidth = T * 0.48; strokeOffset(c, pts, T, 0);
  c.strokeStyle = opt.wood || WOOD; c.lineWidth = T * 0.42; strokeOffset(c, pts, T, 0);
  c.strokeStyle = opt.groove || GROOVE; c.lineWidth = T * 0.055;
  strokeOffset(c, pts, T, -0.1); strokeOffset(c, pts, T, 0.1);
}
// Trebiten i ruta (col,row). opt: { terrain, dim, build, open: [kanter som ikke henger sammen], building }
function drawPiece(c, p, T, opt) {
  opt = opt || {};
  const ter = opt.terrain;
  c.save();
  if (ter === '~') {
    // bro: pilarer, dekke og rekkverk
    const horiz = TR.hasEnd(p, 1);
    c.save();
    if (!horiz) { c.translate(T / 2, T / 2); c.rotate(Math.PI / 2); c.translate(-T / 2, -T / 2); }
    c.fillStyle = 'rgba(0,40,80,.25)'; c.fillRect(0, T * 0.3, T, T * 0.5);
    c.fillStyle = '#A89F92'; c.fillRect(T * 0.0, T * 0.18, T * 0.12, T * 0.64); c.fillRect(T * 0.88, T * 0.18, T * 0.12, T * 0.64);
    c.fillStyle = '#9C6B3C'; c.fillRect(0, T * 0.22, T, T * 0.56);
    c.restore();
  }
  if (p.kind === 'station' && opt.building) {
    // perrong på siden mot bygningen
    const side = opt.building.side;
    c.save(); c.translate(T / 2, T / 2); c.rotate(side * Math.PI / 2); c.translate(-T / 2, -T / 2);
    c.fillStyle = '#D7D2C8'; rr(c, T * 0.06, -T * 0.02, T * 0.88, T * 0.26, T * 0.04); c.fill();
    c.fillStyle = '#F2E9D8'; c.fillRect(T * 0.06, T * 0.2, T * 0.88, T * 0.04);
    c.restore();
    opt.canopy = side;
  } else if (p.kind === 'station') {
    c.fillStyle = '#D7D2C8';
    const along = TR.hasEnd(p, 0);
    if (along) { rr(c, T * 0.02, T * 0.06, T * 0.2, T * 0.88, T * 0.04); c.fill(); }
    else { rr(c, T * 0.06, T * 0.02, T * 0.88, T * 0.2, T * 0.04); c.fill(); }
  }
  const sw = TR.isSwitch(p);
  const order = p.routes.map((r, i) => i);
  if (sw) order.sort((i, j) => (i === p.state ? 1 : 0) - (j === p.state ? 1 : 0));
  for (const i of order) {
    const [a, b] = p.routes[i];
    const inactive = sw && i !== p.state;
    drawRoute(c, a, b, T, inactive ? { wood: '#DDBE8C', groove: '#C9A26A' } : null);
  }
  if (p.kind === 'end') {
    // buffer: rød kloss
    const e = p.routes[0][0];
    c.save(); c.translate(T / 2, T / 2); c.rotate([Math.PI, -Math.PI / 2, 0, Math.PI / 2][e]);
    c.fillStyle = '#8B5A2B'; c.fillRect(-T * 0.24, -T * 0.06, T * 0.48, T * 0.14);
    c.fillStyle = '#E8443A'; rr(c, -T * 0.26, -T * 0.16, T * 0.52, T * 0.13, T * 0.04); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-T * 0.18, -T * 0.13, T * 0.1, T * 0.07); c.fillRect(T * 0.08, -T * 0.13, T * 0.1, T * 0.07);
    c.restore();
  }
  if (ter === '~') {
    const horiz = TR.hasEnd(p, 1);
    c.save();
    if (!horiz) { c.translate(T / 2, T / 2); c.rotate(Math.PI / 2); c.translate(-T / 2, -T / 2); }
    c.fillStyle = '#D9453B';
    c.fillRect(0, T * 0.2, T, T * 0.05); c.fillRect(0, T * 0.75, T, T * 0.05);
    for (let i = 0; i < 4; i++) { c.fillRect(T * (0.1 + i * 0.26), T * 0.17, T * 0.05, T * 0.1); c.fillRect(T * (0.1 + i * 0.26), T * 0.73, T * 0.05, T * 0.1); }
    c.restore();
  }
  if (opt.canopy != null) {
    // tak over perrongen
    c.save(); c.translate(T / 2, T / 2); c.rotate(opt.canopy * Math.PI / 2); c.translate(-T / 2, -T / 2);
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, T * 0.16, -T * 0.06, T * 0.72, T * 0.24, T * 0.05); c.fill();
    c.fillStyle = '#D9453B'; rr(c, T * 0.14, -T * 0.1, T * 0.72, T * 0.22, T * 0.05); c.fill();
    c.fillStyle = '#F2F2F2'; for (let i = 0; i < 4; i++) c.fillRect(T * (0.2 + i * 0.17), -T * 0.1, T * 0.07, T * 0.22);
    c.restore();
  }
  if (sw) drawSwitchLever(c, p, T, opt.t || 0, opt.hint, opt.urge);
  if (opt.open) for (const e of opt.open) {
    const ex = TR.EDGE[e][0] * T, ey = TR.EDGE[e][1] * T;
    const pulse = 1 + Math.sin((opt.t || 0) * 5) * 0.15;
    c.fillStyle = 'rgba(255,80,60,.9)'; ell(c, ex, ey, T * 0.09 * pulse, T * 0.09 * pulse); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = T * 0.025; c.stroke();
  }
  c.restore();
}
// Spaken på sporvekselen: viser hvilken vei toget skal.
function drawSwitchLever(c, p, T, t, hint, urge) {
  const sh = TR.shared(p.routes[0], p.routes[1]);
  const r = p.routes[p.state];
  const out = r[0] === sh ? r[1] : r[0];
  // spaken sitter ved den felles kanten, litt inn i ruta
  const sx = TR.EDGE[sh][0], sy = TR.EDGE[sh][1];
  const ox = TR.EDGE[out][0], oy = TR.EDGE[out][1];
  const cx = (sx * 0.55 + 0.5 * 0.45) * T, cy = (sy * 0.55 + 0.5 * 0.45) * T;
  const ang = Math.atan2(oy - sy, ox - sx);
  // urge: toget er på vei feil vei, så spaken blir større og blinker oransje
  const R = T * (urge ? 0.19 + Math.sin(t * 8) * 0.03 : 0.15);
  if (urge) {
    c.fillStyle = 'rgba(255,138,42,' + (0.35 + Math.sin(t * 8) * 0.25) + ')'; ell(c, cx, cy, R * 2.1, R * 2.1); c.fill();
    c.strokeStyle = '#FF8A2A'; c.lineWidth = T * 0.06; ell(c, cx, cy, R * 1.7, R * 1.7); c.stroke();
  } else if (hint) {
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 + Math.sin(t * 6) * 0.4) + ')'; c.lineWidth = T * 0.05;
    ell(c, cx, cy, R * 1.6, R * 1.6); c.stroke();
  }
  c.fillStyle = 'rgba(0,0,0,.2)'; ell(c, cx, cy + T * 0.02, R, R); c.fill();
  c.fillStyle = '#FFD23F'; ell(c, cx, cy, R, R); c.fill();
  c.strokeStyle = '#B88A00'; c.lineWidth = T * 0.02; c.stroke();
  c.save(); c.translate(cx, cy); c.rotate(ang);
  c.fillStyle = '#2B2140';
  c.beginPath(); c.moveTo(R * 0.7, 0); c.lineTo(-R * 0.2, -R * 0.5); c.lineTo(-R * 0.2, -R * 0.18); c.lineTo(-R * 0.6, -R * 0.18);
  c.lineTo(-R * 0.6, R * 0.18); c.lineTo(-R * 0.2, R * 0.18); c.lineTo(-R * 0.2, R * 0.5); c.closePath(); c.fill();
  c.restore();
}

// ---------- Planovergang ----------
function drawCrossing(c, T, k, t) {
  // k: 0 = åpen bom, 1 = lukket bom (ruten er en rute med vei vannrett)
  const blink = k > 0.05 && Math.floor(t * 4) % 2 === 0;
  for (const side of [-1, 1]) {
    // stolper ved veikanten, venstre over veien og høyre under
    const px = side < 0 ? T * 0.14 : T * 0.86, py = side < 0 ? T * 0.14 : T * 0.86;
    const ang = side < 0 ? Math.PI - (Math.PI / 2) * k : -(Math.PI / 2) * k;
    c.save(); c.translate(px, py);
    c.rotate(ang);
    const len = T * 0.36;
    c.fillStyle = '#fff'; rr(c, 0, -T * 0.03, len, T * 0.06, T * 0.03); c.fill();
    c.fillStyle = '#E8443A';
    for (let i = 0; i < 3; i++) c.fillRect(len * (0.18 + i * 0.28), -T * 0.03, len * 0.14, T * 0.06);
    c.restore();
    c.fillStyle = '#333'; ell(c, px, py, T * 0.06, T * 0.06); c.fill();
    c.fillStyle = blink ? '#FF3B2F' : '#5A1E1A'; ell(c, px, py, T * 0.04, T * 0.04); c.fill();
  }
}

// ---------- Biler og båter ----------
function drawCar(c, x, y, T, dir, col) {
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  const L = T * 0.36, Wd = T * 0.2;
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -L / 2 + 2, -Wd / 2 + 3, L, Wd, Wd * 0.3); c.fill();
  c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.3); c.fill();
  c.fillStyle = 'rgba(200,230,255,.95)'; rr(c, L * 0.02, -Wd * 0.38, L * 0.22, Wd * 0.76, Wd * 0.12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -L * 0.3, -Wd * 0.38, L * 0.28, Wd * 0.76, Wd * 0.12); c.fill();
  c.fillStyle = '#FFF4B0'; c.fillRect(L * 0.44, -Wd * 0.42, L * 0.06, Wd * 0.2); c.fillRect(L * 0.44, Wd * 0.22, L * 0.06, Wd * 0.2);
  c.restore();
}
function drawBoat(c, x, y, T, t) {
  c.save(); c.translate(x, y);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = T * 0.03;
  c.beginPath(); c.moveTo(-T * 0.12, -T * 0.25); c.lineTo(0, -T * 0.05); c.lineTo(T * 0.12, -T * 0.25); c.stroke();
  c.fillStyle = '#C0392B';
  c.beginPath(); c.moveTo(0, T * 0.28); c.quadraticCurveTo(T * 0.17, T * 0.05, T * 0.12, -T * 0.2); c.lineTo(-T * 0.12, -T * 0.2); c.quadraticCurveTo(-T * 0.17, T * 0.05, 0, T * 0.28); c.fill();
  c.fillStyle = '#fff'; rr(c, -T * 0.07, -T * 0.1, T * 0.14, T * 0.18, T * 0.03); c.fill();
  c.fillStyle = '#F5C21B'; ell(c, 0, -T * 0.13, T * 0.04, T * 0.04); c.fill();
  c.restore();
}

// ---------- Last ----------
function drawCargoTop(c, type, L, Wd) {
  if (type === 'tommer') {
    for (let i = 0; i < 3; i++) {
      const y = -Wd * 0.3 + i * Wd * 0.3;
      c.fillStyle = '#8A5A30'; rr(c, -L * 0.42, y - Wd * 0.13, L * 0.84, Wd * 0.26, Wd * 0.13); c.fill();
      c.fillStyle = '#E2B47A'; ell(c, L * 0.42, y, Wd * 0.1, Wd * 0.13); c.fill();
    }
  } else if (type === 'planker') {
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#E9C07A' : '#F3D394'; c.fillRect(-L * 0.42, -Wd * 0.38 + i * Wd * 0.19, L * 0.84, Wd * 0.17); }
  } else if (type === 'stein') {
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#8E959C', '#A8AEB4', '#7B8288'][i % 3]; ell(c, -L * 0.3 + (i % 4) * L * 0.2, -Wd * 0.15 + Math.floor(i / 4) * Wd * 0.3, Wd * 0.17, Wd * 0.15); c.fill(); }
  }
}
// Ikon for last (brukes i bobler)
function drawCargoIcon(c, type, x, y, s) {
  c.save(); c.translate(x, y);
  if (type === 'tommer') {
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * s * 0.36, oy = i === 1 ? -s * 0.3 : 0;
      c.fillStyle = '#8A5A30'; ell(c, ox, oy + s * 0.1, s * 0.22, s * 0.22); c.fill();
      c.fillStyle = '#E2B47A'; ell(c, ox, oy + s * 0.1, s * 0.15, s * 0.15); c.fill();
      c.strokeStyle = '#B9874A'; c.lineWidth = s * 0.03; ell(c, ox, oy + s * 0.1, s * 0.07, s * 0.07); c.stroke();
    }
  } else if (type === 'planker') {
    for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.strokeStyle = '#B98A52'; c.lineWidth = s * 0.03; rr(c, -s * 0.5, -s * 0.36 + i * s * 0.26, s, s * 0.22, s * 0.04); c.fill(); c.stroke(); }
  } else if (type === 'stein') {
    [[-0.22, 0.12, 0.26], [0.22, 0.14, 0.24], [0, -0.16, 0.24]].forEach(([ox, oy, r], i) => { c.fillStyle = ['#8E959C', '#A8AEB4', '#7B8288'][i]; ell(c, ox * s, oy * s, r * s, r * s * 0.85); c.fill(); });
  } else if (type === 'melk') {
    c.fillStyle = '#fff'; c.strokeStyle = '#9AB'; c.lineWidth = s * 0.04;
    c.beginPath(); c.moveTo(-s * 0.22, -s * 0.2); c.lineTo(-s * 0.3, s * 0.45); c.lineTo(s * 0.3, s * 0.45); c.lineTo(s * 0.22, -s * 0.2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#DDE6EE'; rr(c, -s * 0.14, -s * 0.48, s * 0.28, s * 0.3, s * 0.05); c.fill(); c.stroke();
    c.fillStyle = '#4A90D9'; c.fillRect(-s * 0.26, s * 0.05, s * 0.52, s * 0.14);
  } else if (type === 'folk') {
    drawPerson(c, -s * 0.22, s * 0.2, s * 0.7, '#E8443A');
    drawPerson(c, s * 0.22, s * 0.2, s * 0.7, '#2F7FE0');
  } else if (type === 'hus') {
    c.fillStyle = '#F2E2C4'; c.fillRect(-s * 0.36, -s * 0.05, s * 0.72, s * 0.5);
    c.fillStyle = '#C8453C'; c.beginPath(); c.moveTo(-s * 0.48, 0); c.lineTo(0, -s * 0.45); c.lineTo(s * 0.48, 0); c.closePath(); c.fill();
    c.fillStyle = '#7A4A2A'; c.fillRect(-s * 0.08, s * 0.15, s * 0.16, s * 0.3);
  }
  c.restore();
}
function drawPerson(c, x, y, s, col) {
  c.fillStyle = col; rr(c, x - s * 0.16, y - s * 0.2, s * 0.32, s * 0.42, s * 0.12); c.fill();
  c.fillStyle = '#F6C9A0'; ell(c, x, y - s * 0.34, s * 0.15, s * 0.15); c.fill();
  c.fillStyle = '#5A3A22'; c.beginPath(); c.arc(x, y - s * 0.37, s * 0.15, Math.PI, 0); c.fill();
}

// ---------- Tog ovenfra ----------
// car: { type: 'damp'|'el'|'diesel'|'gods'|'tank'|'person', color, cargo, people }
function drawCarTop(c, car, T, opt) {
  opt = opt || {};
  const L = T * (car.loco ? 0.86 : 0.76), Wd = T * 0.34;
  const col = car.color || '#E8443A', dark = shade(col, -0.3);
  // hjul som stikker litt ut på sidene
  c.fillStyle = '#2A2A2A';
  for (const fx of [-0.3, 0.3]) for (const fy of [-1, 1]) rr(c, L * fx - Wd * 0.16, fy * Wd * 0.5 - Wd * 0.1, Wd * 0.32, Wd * 0.2, Wd * 0.08);
  c.fill();
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -L / 2 + T * 0.03, -Wd / 2 + T * 0.05, L, Wd, Wd * 0.25); c.fill();
  // magneter
  c.fillStyle = '#C0392B'; ell(c, L / 2 + T * 0.02, 0, T * 0.04, T * 0.05); c.fill(); ell(c, -L / 2 - T * 0.02, 0, T * 0.04, T * 0.05); c.fill();
  if (car.type === 'damp') {
    c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.2); c.fill();
    c.fillStyle = '#2E2E36'; rr(c, -L * 0.12, -Wd * 0.36, L * 0.6, Wd * 0.72, Wd * 0.36); c.fill();
    c.fillStyle = '#4A4A55'; c.fillRect(-L * 0.12, -Wd * 0.08, L * 0.6, Wd * 0.16);
    c.fillStyle = '#1A1A1E'; ell(c, L * 0.32, 0, Wd * 0.15, Wd * 0.15); c.fill();
    c.fillStyle = '#D4A93A'; ell(c, L * 0.08, 0, Wd * 0.13, Wd * 0.13); c.fill();
    c.fillStyle = dark; rr(c, -L * 0.5, -Wd * 0.5, L * 0.34, Wd, Wd * 0.18); c.fill();
    c.fillStyle = shade(col, 0.15); rr(c, -L * 0.46, -Wd * 0.42, L * 0.26, Wd * 0.84, Wd * 0.14); c.fill();
    c.fillStyle = '#FFF4B0'; ell(c, L * 0.5, 0, Wd * 0.1, Wd * 0.12); c.fill();
  } else if (car.type === 'el') {
    c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.35); c.fill();
    c.fillStyle = shade(col, 0.2); rr(c, -L * 0.42, -Wd * 0.32, L * 0.84, Wd * 0.64, Wd * 0.2); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = T * 0.022;
    c.beginPath(); c.moveTo(-L * 0.2, -Wd * 0.25); c.lineTo(0, Wd * 0.25); c.lineTo(L * 0.2, -Wd * 0.25); c.stroke();
    c.beginPath(); c.moveTo(-L * 0.22, -Wd * 0.3); c.lineTo(L * 0.22, -Wd * 0.3); c.stroke();
    c.fillStyle = '#9FD6FF'; c.fillRect(L * 0.38, -Wd * 0.32, L * 0.07, Wd * 0.64); c.fillRect(-L * 0.45, -Wd * 0.32, L * 0.07, Wd * 0.64);
  } else if (car.type === 'diesel') {
    c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.2); c.fill();
    c.fillStyle = shade(col, -0.15); rr(c, -L * 0.42, -Wd * 0.34, L * 0.52, Wd * 0.68, Wd * 0.12); c.fill();
    c.fillStyle = '#555'; for (let i = 0; i < 4; i++) c.fillRect(-L * 0.38 + i * L * 0.12, -Wd * 0.24, L * 0.05, Wd * 0.48);
    c.fillStyle = shade(col, 0.25); rr(c, L * 0.12, -Wd * 0.44, L * 0.3, Wd * 0.88, Wd * 0.14); c.fill();
    c.fillStyle = '#FFD23F'; c.fillRect(L * 0.44, -Wd * 0.5, L * 0.06, Wd);
  } else if (car.type === 'gods') {
    c.fillStyle = '#7A5230'; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.12); c.fill();
    c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.12); c.fill();
    c.fillStyle = '#6B4A2E'; rr(c, -L * 0.45, -Wd * 0.4, L * 0.9, Wd * 0.8, Wd * 0.08); c.fill();
    if (car.cargo) drawCargoTop(c, car.cargo, L * 0.9, Wd * 0.8);
  } else if (car.type === 'tank') {
    c.fillStyle = '#555'; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.12); c.fill();
    c.fillStyle = col; rr(c, -L * 0.48, -Wd * 0.44, L * 0.96, Wd * 0.88, Wd * 0.44); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -L * 0.4, -Wd * 0.3, L * 0.8, Wd * 0.14, Wd * 0.07); c.fill();
    c.fillStyle = shade(col, -0.25); ell(c, 0, 0, Wd * 0.14, Wd * 0.14); c.fill();
    if (car.cargo === 'melk') { c.fillStyle = '#fff'; ell(c, 0, 0, Wd * 0.09, Wd * 0.09); c.fill(); }
  } else if (car.type === 'person') {
    c.fillStyle = col; rr(c, -L / 2, -Wd / 2, L, Wd, Wd * 0.2); c.fill();
    c.fillStyle = shade(col, 0.3); rr(c, -L * 0.44, -Wd * 0.36, L * 0.88, Wd * 0.72, Wd * 0.15); c.fill();
    const n = car.people || 0;
    const cols = ['#E8443A', '#2F7FE0', '#3BAA4A', '#F5C21B'];
    for (let i = 0; i < 4; i++) {
      const x = -L * 0.3 + i * L * 0.2;
      if (i < n) { c.fillStyle = cols[i]; ell(c, x, 0, Wd * 0.16, Wd * 0.16); c.fill(); c.fillStyle = '#F6C9A0'; ell(c, x, 0, Wd * 0.1, Wd * 0.1); c.fill(); }
      else { c.fillStyle = 'rgba(0,0,0,.12)'; ell(c, x, 0, Wd * 0.12, Wd * 0.12); c.fill(); }
    }
  }
  if (opt.selected) { c.strokeStyle = '#fff'; c.lineWidth = T * 0.05; rr(c, -L / 2 - T * 0.05, -Wd / 2 - T * 0.05, L + T * 0.1, Wd + T * 0.1, Wd * 0.3); c.stroke(); }
}

// ---------- Tog fra siden (verkstedet) ----------
function wheel(c, x, y, r, ang, col) {
  c.fillStyle = '#2A2A2A'; ell(c, x, y, r, r); c.fill();
  c.fillStyle = col || '#C0392B'; ell(c, x, y, r * 0.78, r * 0.78); c.fill();
  c.strokeStyle = '#2A2A2A'; c.lineWidth = r * 0.14;
  for (let i = 0; i < 3; i++) { const a = ang + i * Math.PI / 3; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); c.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); c.stroke(); }
  c.fillStyle = '#DDD'; ell(c, x, y, r * 0.18, r * 0.18); c.fill();
}
// x er venstre kant, y er skinnetoppen, s er skala (vogn ca. 200*s bred). Returnerer bredden.
function carSideWidth(car) { return car.loco ? 230 : 200; }
function drawCarSide(c, car, x, y, s, ang, opt) {
  opt = opt || {};
  const col = car.color || '#E8443A', dark = shade(col, -0.3), light = shade(col, 0.25);
  const w = carSideWidth(car) * s;
  c.save(); c.translate(x, y);
  // magneter
  c.fillStyle = '#C0392B'; rr(c, -8 * s, -46 * s, 12 * s, 16 * s, 3 * s); c.fill(); rr(c, w - 4 * s, -46 * s, 12 * s, 16 * s, 3 * s); c.fill();
  if (car.type === 'damp') {
    c.fillStyle = '#2E2E36'; rr(c, 20 * s, -112 * s, 150 * s, 62 * s, 30 * s); c.fill();           // kjele
    c.fillStyle = '#4A4A55'; c.fillRect(40 * s, -112 * s, 12 * s, 62 * s); c.fillRect(100 * s, -112 * s, 12 * s, 62 * s);
    c.fillStyle = '#1A1A1E'; rr(c, 130 * s, -160 * s, 26 * s, 52 * s, 4 * s); c.fill();            // skorstein
    c.fillRect(124 * s, -166 * s, 38 * s, 12 * s);
    c.fillStyle = '#D4A93A'; rr(c, 76 * s, -132 * s, 30 * s, 24 * s, 12 * s); c.fill();            // dampdom
    c.fillStyle = col; rr(c, 0, -170 * s, 70 * s, 128 * s, 8 * s); c.fill();                          // førerhus
    c.fillStyle = dark; rr(c, -6 * s, -180 * s, 82 * s, 16 * s, 6 * s); c.fill();
    c.fillStyle = '#BFE6FF'; rr(c, 14 * s, -152 * s, 40 * s, 36 * s, 6 * s); c.fill();
    c.fillStyle = col; c.fillRect(0, -58 * s, w - 10 * s, 18 * s);                                    // ramme
    c.fillStyle = '#FFF4B0'; ell(c, 178 * s, -98 * s, 9 * s, 11 * s); c.fill();
    c.fillStyle = '#555'; c.beginPath(); c.moveTo(170 * s, -40 * s); c.lineTo(222 * s, -6 * s); c.lineTo(170 * s, -6 * s); c.closePath(); c.fill();
    wheel(c, 40 * s, -24 * s, 24 * s, ang, '#C0392B');
    wheel(c, 98 * s, -24 * s, 24 * s, ang, '#C0392B');
    wheel(c, 150 * s, -16 * s, 16 * s, ang * 1.5, '#C0392B');
    // koblingsstang
    c.strokeStyle = '#B0B0B0'; c.lineWidth = 6 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(40 * s + Math.cos(ang) * 14 * s, -24 * s + Math.sin(ang) * 14 * s); c.lineTo(98 * s + Math.cos(ang) * 14 * s, -24 * s + Math.sin(ang) * 14 * s); c.stroke();
  } else if (car.type === 'el') {
    c.fillStyle = col; rr(c, 4 * s, -150 * s, w - 8 * s, 108 * s, 18 * s); c.fill();
    c.fillStyle = light; c.fillRect(4 * s, -82 * s, w - 8 * s, 12 * s);
    c.fillStyle = '#BFE6FF';
    rr(c, 14 * s, -134 * s, 34 * s, 36 * s, 6 * s); c.fill(); rr(c, w - 48 * s, -134 * s, 34 * s, 36 * s, 6 * s); c.fill();
    for (let i = 0; i < 3; i++) { rr(c, 64 * s + i * 38 * s, -128 * s, 26 * s, 26 * s, 4 * s); c.fill(); }
    c.fillStyle = '#555'; c.fillRect(60 * s, -158 * s, 110 * s, 8 * s);
    c.strokeStyle = '#333'; c.lineWidth = 5 * s; c.lineJoin = 'round';                               // strømavtaker
    c.beginPath(); c.moveTo(80 * s, -158 * s); c.lineTo(120 * s, -196 * s); c.lineTo(100 * s, -226 * s); c.stroke();
    c.beginPath(); c.moveTo(78 * s, -228 * s); c.lineTo(130 * s, -228 * s); c.stroke();
    c.fillStyle = '#FFF4B0'; ell(c, w - 10 * s, -60 * s, 7 * s, 7 * s); c.fill();
    c.fillStyle = '#333'; c.fillRect(20 * s, -44 * s, w - 40 * s, 10 * s);
    for (const bx of [44, 92, 140, 188]) wheel(c, bx * s, -20 * s, 18 * s, ang, '#444');
  } else if (car.type === 'diesel') {
    c.fillStyle = shade(col, -0.1); rr(c, 10 * s, -108 * s, 140 * s, 66 * s, 10 * s); c.fill();          // panser
    c.fillStyle = '#555'; for (let i = 0; i < 5; i++) c.fillRect(24 * s + i * 24 * s, -98 * s, 12 * s, 40 * s);
    c.fillStyle = col; rr(c, 140 * s, -160 * s, 84 * s, 118 * s, 10 * s); c.fill();                     // førerhus
    c.fillStyle = '#BFE6FF'; rr(c, 154 * s, -146 * s, 54 * s, 38 * s, 6 * s); c.fill();
    c.fillStyle = '#FFD23F'; for (let i = 0; i < 4; i++) c.fillRect(10 * s + i * 54 * s, -52 * s, 26 * s, 10 * s);
    c.fillStyle = '#1A1A1E'; rr(c, 40 * s, -126 * s, 16 * s, 20 * s, 3 * s); c.fill();
    c.fillStyle = '#333'; c.fillRect(10 * s, -44 * s, w - 20 * s, 10 * s);
    for (const bx of [44, 92, 140, 188]) wheel(c, bx * s, -20 * s, 18 * s, ang, '#444');
  } else {
    c.fillStyle = '#333'; c.fillRect(8 * s, -48 * s, w - 16 * s, 12 * s);
    if (car.type === 'gods') {
      c.fillStyle = col; rr(c, 6 * s, -96 * s, w - 12 * s, 50 * s, 6 * s); c.fill();
      c.fillStyle = dark; for (let i = 0; i < 4; i++) c.fillRect(14 * s + i * 54 * s, -96 * s, 8 * s, 50 * s);
      if (car.cargo === 'tommer') for (let i = 0; i < 3; i++) { c.fillStyle = '#8A5A30'; rr(c, 14 * s, -122 * s + i * 14 * s - (i ? 0 : 6 * s), w - 28 * s, 24 * s, 12 * s); c.fill(); c.fillStyle = '#E2B47A'; ell(c, w - 18 * s, -110 * s + i * 14 * s - (i ? 0 : 6 * s), 9 * s, 11 * s); c.fill(); }
      if (car.cargo === 'planker') for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.fillRect(12 * s, -108 * s - i * 10 * s, w - 24 * s, 10 * s); }
      if (car.cargo === 'stein') for (let i = 0; i < 6; i++) { c.fillStyle = ['#8E959C', '#A8AEB4', '#7B8288'][i % 3]; ell(c, 34 * s + i * 27 * s, -102 * s - (i % 2) * 10 * s, 20 * s, 16 * s); c.fill(); }
    } else if (car.type === 'tank') {
      c.fillStyle = col; rr(c, 10 * s, -126 * s, w - 20 * s, 80 * s, 40 * s); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, 30 * s, -116 * s, w - 60 * s, 14 * s, 7 * s); c.fill();
      c.fillStyle = dark; c.fillRect(56 * s, -126 * s, 8 * s, 80 * s); c.fillRect(w - 64 * s, -126 * s, 8 * s, 80 * s);
      c.fillStyle = shade(col, -0.2); rr(c, w / 2 - 14 * s, -140 * s, 28 * s, 16 * s, 4 * s); c.fill();
      if (car.cargo === 'melk') drawCargoIcon(c, 'melk', w / 2, -84 * s, 36 * s);
    } else if (car.type === 'person') {
      c.fillStyle = col; rr(c, 6 * s, -150 * s, w - 12 * s, 104 * s, 12 * s); c.fill();
      c.fillStyle = dark; rr(c, 0, -160 * s, w, 16 * s, 8 * s); c.fill();
      const n = car.people || 0, pc = ['#E8443A', '#2F7FE0', '#3BAA4A', '#F5C21B'];
      for (let i = 0; i < 4; i++) {
        const wx = 18 * s + i * 44 * s;
        c.fillStyle = '#BFE6FF'; rr(c, wx, -134 * s, 34 * s, 38 * s, 6 * s); c.fill();
        if (i < n || opt.faces) drawPerson(c, wx + 17 * s, -100 * s, 50 * s, pc[i]);
      }
    }
    wheel(c, 44 * s, -20 * s, 18 * s, ang, '#444');
    wheel(c, w - 44 * s, -20 * s, 18 * s, ang, '#444');
  }
  if (opt.selected) { c.strokeStyle = '#FFD23F'; c.lineWidth = 8 * s; rr(c, -10 * s, -250 * s, w + 20 * s, 256 * s, 20 * s); c.stroke(); }
  c.restore();
  return w;
}

// ---------- Bygninger ----------
function house(c, x, y, w, h, wall, roof, t) {
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + w * 0.08, y + h * 0.1, w, h);
  c.fillStyle = wall; c.fillRect(x, y + h * 0.35, w, h * 0.65);
  c.fillStyle = roof; c.beginPath(); c.moveTo(x - w * 0.1, y + h * 0.4); c.lineTo(x + w / 2, y); c.lineTo(x + w * 1.1, y + h * 0.4); c.closePath(); c.fill();
  c.fillStyle = '#7A4A2A'; c.fillRect(x + w * 0.4, y + h * 0.66, w * 0.2, h * 0.34);
  c.fillStyle = '#BFE6FF'; c.fillRect(x + w * 0.12, y + h * 0.5, w * 0.18, h * 0.16); c.fillRect(x + w * 0.7, y + h * 0.5, w * 0.18, h * 0.16);
}
function tree(c, x, y, r, col) {
  c.fillStyle = 'rgba(0,0,0,.18)'; ell(c, x + r * 0.2, y + r * 0.9, r * 0.8, r * 0.3); c.fill();
  c.fillStyle = '#7A4A2A'; c.fillRect(x - r * 0.12, y + r * 0.2, r * 0.24, r * 0.7);
  c.fillStyle = col || '#2F8A3A';
  c.beginPath(); c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 0.75, y + r * 0.4); c.lineTo(x - r * 0.75, y + r * 0.4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x, y - r * 1.1); c.lineTo(x - r * 0.75, y + r * 0.4); c.lineTo(x - r * 0.2, y + r * 0.4); c.closePath(); c.fill();
}
function sawBlade(c, x, y, r, ang) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = '#C9CED4'; c.beginPath();
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; const rr2 = i % 2 ? r : r * 0.84; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  c.closePath(); c.fill();
  c.fillStyle = '#8A9097'; ell(c, 0, 0, r * 0.25, r * 0.25); c.fill();
  c.restore();
}
// st: { stock, saw (0..1 animasjon), level, t }
function drawBuilding(c, ch, x, y, w, h, T, st) {
  const t = st.t || 0;
  if (ch === 'F') {
    const spots = [[0.2, 0.22], [0.55, 0.15], [0.85, 0.3], [0.3, 0.55], [0.7, 0.6], [0.15, 0.85], [0.5, 0.85], [0.88, 0.82]];
    spots.forEach(([fx, fy], i) => tree(c, x + w * fx, y + h * fy, T * (0.28 + hash(i) * 0.08), i % 3 ? '#2F8A3A' : '#3E9E48'));
    // tømmerstabel
    for (let i = 0; i < 3; i++) { c.fillStyle = '#8A5A30'; ell(c, x + w * 0.62 + i * T * 0.14, y + h * 0.42, T * 0.07, T * 0.07); c.fill(); c.fillStyle = '#E2B47A'; ell(c, x + w * 0.62 + i * T * 0.14, y + h * 0.42, T * 0.045, T * 0.045); c.fill(); }
  } else if (ch === 'G') {
    c.fillStyle = '#B5D97A'; rr(c, x + T * 0.05, y + T * 0.05, w - T * 0.1, h - T * 0.1, T * 0.15); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = T * 0.03; rr(c, x + T * 0.1, y + T * 0.1, w - T * 0.2, h - T * 0.2, T * 0.12); c.stroke();
    house(c, x + w * 0.12, y + h * 0.1, w * 0.48, h * 0.5, '#C8453C', '#7A2E28', t);
    c.fillStyle = '#fff'; c.fillRect(x + w * 0.3, y + h * 0.4, w * 0.12, h * 0.2);
    c.fillStyle = '#B8C2CC'; rr(c, x + w * 0.66, y + h * 0.08, w * 0.16, h * 0.5, T * 0.08); c.fill();
    c.fillStyle = '#8E99A4'; ell(c, x + w * 0.74, y + h * 0.1, w * 0.08, w * 0.05); c.fill();
    // ku
    const kx = x + w * 0.35 + Math.sin(t * 0.4) * T * 0.2, ky = y + h * 0.78;
    c.fillStyle = '#fff'; ell(c, kx, ky, T * 0.17, T * 0.1); c.fill();
    c.fillStyle = '#2A2A2A'; ell(c, kx - T * 0.05, ky - T * 0.02, T * 0.05, T * 0.04); c.fill(); ell(c, kx + T * 0.08, ky + T * 0.03, T * 0.04, T * 0.03); c.fill();
    c.fillStyle = '#F7B2C0'; ell(c, kx + T * 0.19, ky - T * 0.03, T * 0.06, T * 0.05); c.fill();
  } else if (ch === 'M') {
    c.fillStyle = '#B9A88E'; rr(c, x + T * 0.05, y + T * 0.08, w - T * 0.1, h - T * 0.16, T * 0.12); c.fill();
    // gruveinngang mot fjellet
    c.fillStyle = '#6E6052'; c.beginPath(); c.arc(x + w * 0.3, y + h * 0.32, T * 0.3, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = '#2A2420'; c.beginPath(); c.arc(x + w * 0.3, y + h * 0.32, T * 0.22, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = '#8B5A2B'; c.fillRect(x + w * 0.3 - T * 0.25, y + h * 0.3, T * 0.5, T * 0.06);
    // heistårn med hjul
    c.strokeStyle = '#7A4A2A'; c.lineWidth = T * 0.05;
    const tx = x + w * 0.72, ty = y + h * 0.75;
    c.beginPath(); c.moveTo(tx - T * 0.2, ty); c.lineTo(tx, ty - T * 0.55); c.lineTo(tx + T * 0.2, ty); c.stroke();
    sawBlade(c, tx, ty - T * 0.55, T * 0.12, t * 1.2);
    for (let i = 0; i < 5; i++) { c.fillStyle = ['#8E959C', '#A8AEB4', '#7B8288'][i % 3]; ell(c, x + w * 0.18 + i * T * 0.1, y + h * 0.75 - (i % 2) * T * 0.06, T * 0.07, T * 0.06); c.fill(); }
  } else if (ch === 'S') {
    c.fillStyle = '#C9B08A'; rr(c, x + T * 0.05, y + T * 0.05, w - T * 0.1, h - T * 0.1, T * 0.12); c.fill();
    house(c, x + w * 0.1, y + h * 0.08, w * 0.6, h * 0.5, '#B07A48', '#6B4A2E', t);
    // saga
    const sx = x + w * 0.42, sy = y + h * 0.7;
    c.fillStyle = '#8B5A2B'; c.fillRect(x + w * 0.1, sy - T * 0.04, w * 0.65, T * 0.08);
    sawBlade(c, sx, sy, T * 0.2, t * (st.saw > 0 ? 18 : 1.5));
    if (st.saw > 0) {
      c.fillStyle = '#8A5A30'; rr(c, x + w * (0.05 + st.saw * 0.3), sy - T * 0.08, T * 0.4, T * 0.16, T * 0.08); c.fill();
      for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(240,210,150,.9)'; ell(c, sx + Math.cos(t * 9 + i * 2) * T * 0.22, sy - T * 0.1 - Math.abs(Math.sin(t * 7 + i)) * T * 0.2, T * 0.03, T * 0.03); c.fill(); }
    }
    // plankestabel
    const n = Math.min(6, st.stock || 0);
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#E2B46E' : '#F3D394'; c.fillRect(x + w * 0.74, y + h * 0.9 - i * T * 0.07, w * 0.22, T * 0.06); }
    // tømmer som venter
    const m = Math.min(4, st.logs || 0);
    for (let i = 0; i < m; i++) { c.fillStyle = '#8A5A30'; ell(c, x + w * 0.82 + (i % 2) * T * 0.12, y + h * 0.3 - Math.floor(i / 2) * T * 0.1, T * 0.06, T * 0.06); c.fill(); }
  } else if (ch === 'P') {
    c.fillStyle = '#E9D3A0'; rr(c, x + T * 0.06, y + T * 0.06, w - T * 0.12, h - T * 0.12, T * 0.2); c.fill();
    c.fillStyle = '#F7E4B4'; ell(c, x + w * 0.72, y + h * 0.6, T * 0.3, T * 0.22); c.fill();          // sandkasse
    c.strokeStyle = '#C9A26A'; c.lineWidth = T * 0.03; c.stroke();
    iconSlide(c, x + w * 0.26, y + h * 0.5, T * 0.75);
    // huske
    const hx = x + w * 0.72, hy = y + h * 0.2;
    c.strokeStyle = '#8B5A2B'; c.lineWidth = T * 0.04;
    c.beginPath(); c.moveTo(hx - T * 0.25, hy + T * 0.2); c.lineTo(hx - T * 0.18, hy - T * 0.1); c.lineTo(hx + T * 0.18, hy - T * 0.1); c.lineTo(hx + T * 0.25, hy + T * 0.2); c.stroke();
    const sw = Math.sin(t * 2.5) * T * 0.06;
    c.strokeStyle = '#555'; c.lineWidth = T * 0.015; c.beginPath(); c.moveTo(hx, hy - T * 0.1); c.lineTo(hx + sw, hy + T * 0.12); c.stroke();
    c.fillStyle = '#E8443A'; c.fillRect(hx + sw - T * 0.06, hy + T * 0.12, T * 0.12, T * 0.03);
    const v = Math.min(5, st.visitors || 0);
    for (let i = 0; i < v; i++) drawPerson(c, x + w * (0.45 + (i % 3) * 0.12) + Math.sin(t * 2 + i) * T * 0.03, y + h * (0.85 - Math.floor(i / 3) * 0.2), T * 0.32, ['#E8443A', '#2F7FE0', '#3BAA4A', '#F5C21B', '#8E5BD8'][i]);
  } else if (ch === 'T') {
    c.fillStyle = '#D9D4C8'; rr(c, x + T * 0.04, y + T * 0.04, w - T * 0.08, h - T * 0.08, T * 0.12); c.fill();
    c.fillStyle = '#C2BCAE'; c.fillRect(x, y + h * 0.69, w * 0.45, T * 0.5); // veien inn i byen
    const lvl = st.level || 0;
    const slots = [[0.08, 0.06], [0.42, 0.06], [0.74, 0.06], [0.08, 0.36], [0.42, 0.36], [0.74, 0.36], [0.5, 0.68], [0.74, 0.68], [0.58, 0.36], [0.24, 0.36], [0.24, 0.06], [0.58, 0.06]];
    const base = 3;
    const cols = [['#F2E2C4', '#C8453C'], ['#BFD8F2', '#2F5F9E'], ['#F7D774', '#8E5BD8'], ['#E9C3D3', '#5A8A3A'], ['#FFFFFF', '#C8453C']];
    const kinds = ['hus', 'hus', 'hus'].concat(TB.TOWN_STEPS);
    const total = Math.min(slots.length, base + lvl);
    for (let i = 0; i < total; i++) {
      const [fx, fy] = slots[i];
      const kind = kinds[i];
      const hx = x + w * fx, hy = y + h * fy, hw = w * 0.2, hh = h * 0.26;
      const grow = st.newAt === i ? Math.min(1, (t - st.newT) * 2) : 1;
      c.save(); c.translate(hx + hw / 2, hy + hh); c.scale(grow, grow); c.translate(-hx - hw / 2, -hy - hh);
      if (kind === 'taarn') { c.fillStyle = '#A8AEB4'; c.fillRect(hx + hw * 0.2, hy - hh * 0.4, hw * 0.6, hh * 1.4); c.fillStyle = '#C8453C'; c.beginPath(); c.moveTo(hx + hw * 0.1, hy - hh * 0.4); c.lineTo(hx + hw / 2, hy - hh * 0.9); c.lineTo(hx + hw * 0.9, hy - hh * 0.4); c.fill(); c.fillStyle = '#fff'; ell(c, hx + hw / 2, hy, hw * 0.16, hw * 0.16); c.fill(); }
      else if (kind === 'kirke') { house(c, hx, hy, hw, hh, '#FFFFFF', '#5A5A6A', t); c.fillStyle = '#fff'; c.fillRect(hx + hw * 0.4, hy - hh * 0.5, hw * 0.2, hh * 0.6); c.fillStyle = '#5A5A6A'; c.beginPath(); c.moveTo(hx + hw * 0.35, hy - hh * 0.5); c.lineTo(hx + hw / 2, hy - hh * 0.95); c.lineTo(hx + hw * 0.65, hy - hh * 0.5); c.fill(); }
      else if (kind === 'butikk') { house(c, hx, hy, hw, hh, '#F7D774', '#E8443A', t); for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#fff' : '#E8443A'; c.fillRect(hx + k * hw / 4, hy + hh * 0.36, hw / 4, hh * 0.1); } }
      else if (kind === 'stadion') { c.fillStyle = '#3BAA4A'; rr(c, hx - hw * 0.1, hy, hw * 1.2, hh, hh * 0.4); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = T * 0.02; rr(c, hx, hy + hh * 0.15, hw, hh * 0.7, hh * 0.3); c.stroke(); }
      else { const cc = cols[(i * 3) % cols.length]; house(c, hx, hy, hw, hh, cc[0], cc[1], t); }
      c.restore();
    }
  }
}

// ---------- Ikoner ----------
function iconHome(c, x, y, s, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.02); c.lineTo(x, y - s * 0.46); c.lineTo(x + s * 0.5, y - s * 0.02); c.closePath(); c.fill();
  c.fillRect(x - s * 0.34, y - s * 0.06, s * 0.68, s * 0.48);
  c.fillStyle = '#fff'; c.fillRect(x - s * 0.1, y + s * 0.12, s * 0.2, s * 0.3);
}
function iconHammer(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.6);
  c.fillStyle = '#B07A48'; rr(c, -s * 0.07, -s * 0.2, s * 0.14, s * 0.7, s * 0.05); c.fill();
  c.fillStyle = '#6A7380'; rr(c, -s * 0.32, -s * 0.42, s * 0.64, s * 0.24, s * 0.06); c.fill();
  c.restore();
}
function iconPlay(c, x, y, s, col) {
  c.fillStyle = col || '#fff'; c.beginPath(); c.moveTo(x - s * 0.28, y - s * 0.38); c.lineTo(x + s * 0.4, y); c.lineTo(x - s * 0.28, y + s * 0.38); c.closePath(); c.fill();
}
function iconPause(c, x, y, s, col) {
  c.fillStyle = col || '#fff'; rr(c, x - s * 0.3, y - s * 0.34, s * 0.2, s * 0.68, s * 0.05); c.fill(); rr(c, x + s * 0.1, y - s * 0.34, s * 0.2, s * 0.68, s * 0.05); c.fill();
}
function iconLens(c, x, y, s) {
  c.strokeStyle = '#2B2140'; c.lineWidth = s * 0.12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + s * 0.12, y + s * 0.12); c.lineTo(x + s * 0.4, y + s * 0.4); c.stroke();
  c.fillStyle = '#BFE6FF'; ell(c, x - s * 0.08, y - s * 0.08, s * 0.28, s * 0.28); c.fill(); c.lineWidth = s * 0.09; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, x - s * 0.16, y - s * 0.16, s * 0.08, s * 0.08); c.fill();
}
function iconSound(c, x, y, s, on) {
  c.fillStyle = '#2B2140';
  c.beginPath(); c.moveTo(x - s * 0.4, y - s * 0.14); c.lineTo(x - s * 0.2, y - s * 0.14); c.lineTo(x + s * 0.05, y - s * 0.38); c.lineTo(x + s * 0.05, y + s * 0.38); c.lineTo(x - s * 0.2, y + s * 0.14); c.lineTo(x - s * 0.4, y + s * 0.14); c.closePath(); c.fill();
  c.strokeStyle = '#2B2140'; c.lineWidth = s * 0.08; c.lineCap = 'round';
  if (on) { c.beginPath(); c.arc(x + s * 0.08, y, s * 0.2, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(x + s * 0.08, y, s * 0.36, -0.8, 0.8); c.stroke(); }
  else { c.strokeStyle = '#E8443A'; c.beginPath(); c.moveTo(x + s * 0.15, y - s * 0.2); c.lineTo(x + s * 0.45, y + s * 0.2); c.moveTo(x + s * 0.45, y - s * 0.2); c.lineTo(x + s * 0.15, y + s * 0.2); c.stroke(); }
}
function iconFlag(c, x, y, s) {
  c.fillStyle = '#6B4A2E'; c.fillRect(x - s * 0.32, y - s * 0.46, s * 0.09, s * 0.92);
  c.fillStyle = '#E8443A';
  c.beginPath(); c.moveTo(x - s * 0.23, y - s * 0.44); c.quadraticCurveTo(x + s * 0.05, y - s * 0.56, x + s * 0.4, y - s * 0.38);
  c.lineTo(x + s * 0.4, y - s * 0.02); c.quadraticCurveTo(x + s * 0.05, y - s * 0.2, x - s * 0.23, y - s * 0.08); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.fillRect(x - s * 0.05, y - s * 0.38, s * 0.12, s * 0.12); c.fillRect(x + s * 0.19, y - s * 0.3, s * 0.12, s * 0.12);
}
function iconReverse(c, x, y, s, col) {
  c.strokeStyle = col || '#2B2140'; c.fillStyle = col || '#2B2140'; c.lineWidth = s * 0.12; c.lineCap = 'round';
  for (const k of [-1, 1]) {
    c.beginPath(); c.arc(x, y, s * 0.32, k < 0 ? Math.PI * 1.1 : Math.PI * 0.1, k < 0 ? Math.PI * 1.85 : Math.PI * 0.85); c.stroke();
    const a = k < 0 ? Math.PI * 1.85 : Math.PI * 0.85;
    const px = x + Math.cos(a) * s * 0.32, py = y + Math.sin(a) * s * 0.32;
    c.save(); c.translate(px, py); c.rotate(a + Math.PI / 2);
    c.beginPath(); c.moveTo(s * 0.16, 0); c.lineTo(-s * 0.08, -s * 0.14); c.lineTo(-s * 0.08, s * 0.14); c.closePath(); c.fill();
    c.restore();
  }
}
function iconLock(c, x, y, s) {
  c.strokeStyle = '#6E6458'; c.lineWidth = s * 0.12;
  c.beginPath(); c.arc(x, y - s * 0.1, s * 0.22, Math.PI, 0); c.stroke();
  c.fillStyle = '#8A8072'; rr(c, x - s * 0.34, y - s * 0.12, s * 0.68, s * 0.52, s * 0.08); c.fill();
  c.fillStyle = '#3A342D'; ell(c, x, y + s * 0.08, s * 0.07, s * 0.07); c.fill(); c.fillRect(x - s * 0.03, y + s * 0.08, s * 0.06, s * 0.16);
}
function iconSlide(c, x, y, s) {
  c.strokeStyle = '#6A7380'; c.lineWidth = s * 0.06; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.4); c.lineTo(x - s * 0.3, y - s * 0.3); c.moveTo(x - s * 0.15, y + s * 0.4); c.lineTo(x - s * 0.15, y - s * 0.3); c.stroke();
  c.lineWidth = s * 0.03; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - s * 0.3, y + s * 0.3 - i * s * 0.17); c.lineTo(x - s * 0.15, y + s * 0.3 - i * s * 0.17); c.stroke(); }
  c.strokeStyle = '#F5C21B'; c.lineWidth = s * 0.14;
  c.beginPath(); c.moveTo(x - s * 0.18, y - s * 0.3); c.quadraticCurveTo(x + s * 0.1, y - s * 0.25, x + s * 0.18, y + s * 0.05); c.quadraticCurveTo(x + s * 0.25, y + s * 0.35, x + s * 0.45, y + s * 0.38); c.stroke();
}
function iconEraser(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  c.fillStyle = '#FF8FB1'; rr(c, -s * 0.38, -s * 0.18, s * 0.5, s * 0.36, s * 0.06); c.fill();
  c.fillStyle = '#5B8DEF'; rr(c, s * 0.08, -s * 0.18, s * 0.3, s * 0.36, s * 0.06); c.fill();
  c.restore();
}
function iconTrash(c, x, y, s, col) {
  c.fillStyle = col || '#8A8F98';
  rr(c, x - s * 0.3, y - s * 0.22, s * 0.6, s * 0.62, s * 0.08); c.fill();
  rr(c, x - s * 0.38, y - s * 0.36, s * 0.76, s * 0.1, s * 0.04); c.fill();
  c.fillRect(x - s * 0.1, y - s * 0.44, s * 0.2, s * 0.1);
  c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = -1; i <= 1; i++) c.fillRect(x + i * s * 0.15 - s * 0.03, y - s * 0.1, s * 0.06, s * 0.38);
}
function iconCheck(c, x, y, s, col) {
  c.strokeStyle = col || '#fff'; c.lineWidth = s * 0.16; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - s * 0.32, y); c.lineTo(x - s * 0.08, y + s * 0.24); c.lineTo(x + s * 0.34, y - s * 0.26); c.stroke();
}
function iconArrow(c, x, y, s, dir, col) {
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  c.fillStyle = col || '#fff';
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.12); c.lineTo(s * 0.02, -s * 0.12); c.lineTo(s * 0.02, -s * 0.34); c.lineTo(s * 0.38, 0);
  c.lineTo(s * 0.02, s * 0.34); c.lineTo(s * 0.02, s * 0.12); c.lineTo(-s * 0.3, s * 0.12); c.closePath(); c.fill();
  c.restore();
}
function iconSnail(c, x, y, s) {
  c.fillStyle = '#9BC46A'; rr(c, x - s * 0.42, y + s * 0.08, s * 0.84, s * 0.2, s * 0.1); c.fill();
  c.fillStyle = '#E8A34A'; ell(c, x - s * 0.02, y - s * 0.04, s * 0.26, s * 0.26); c.fill();
  c.strokeStyle = '#B06E1E'; c.lineWidth = s * 0.05; c.beginPath(); c.arc(x - s * 0.02, y - s * 0.04, s * 0.13, 0, TAU * 0.8); c.stroke();
  c.strokeStyle = '#9BC46A'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x + s * 0.34, y + s * 0.1); c.lineTo(x + s * 0.4, y - s * 0.12); c.stroke();
}
function iconHare(c, x, y, s) {
  c.fillStyle = '#C49A6C';
  ell(c, x - s * 0.05, y + s * 0.1, s * 0.3, s * 0.2); c.fill();
  ell(c, x + s * 0.25, y - s * 0.04, s * 0.15, s * 0.13); c.fill();
  ell(c, x + s * 0.22, y - s * 0.3, s * 0.05, s * 0.18, -0.2); c.fill();
  ell(c, x + s * 0.33, y - s * 0.28, s * 0.05, s * 0.18, 0.3); c.fill();
  c.fillStyle = '#fff'; ell(c, x - s * 0.36, y + s * 0.06, s * 0.08, s * 0.08); c.fill();
  c.strokeStyle = '#8A6A44'; c.lineWidth = s * 0.06; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.0); c.lineTo(x - s * 0.62, y + s * 0.0); c.moveTo(x - s * 0.48, y + s * 0.14); c.lineTo(x - s * 0.62, y + s * 0.14); c.stroke();
}

TB.art = {
  TAU, ell, rr, hash, shade, drawTerrain, drawRoadBridge, drawMountain, drawPiece, drawRoute, drawCrossing, drawCar, drawBoat,
  drawCargoIcon, drawPerson, drawCarTop, drawCarSide, carSideWidth, drawBuilding, house, tree, sawBlade, wheel,
  iconHome, iconHammer, iconPlay, iconPause, iconLens, iconSound, iconFlag, iconReverse, iconLock, iconSlide, iconEraser, iconTrash, iconCheck, iconArrow, iconSnail, iconHare
};
})();
