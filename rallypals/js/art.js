// All graphics are drawn with code, so the game needs no image files.
(function (RG) {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = 'rgba(40,25,20,0.55)';

  function circ(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function ell(ctx, x, y, rx, ry, fill, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    ctx.fillStyle = fill; ctx.fill();
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    rrect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = lw || 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  RG.rrect = rrect;
  RG.fillRR = fillRR;

  function eyes(ctx, r, dx, dy, er, iris) {
    for (const s of [-1, 1]) {
      circ(ctx, s * dx * r, dy * r, er * r, '#fff', OUT, r * 0.05);
      if (iris) circ(ctx, s * dx * r, dy * r + er * r * 0.15, er * r * 0.66, iris);
      circ(ctx, s * dx * r, dy * r + er * r * 0.18, er * r * 0.42, '#1b1b24');
      circ(ctx, s * dx * r - er * r * 0.2, dy * r - er * r * 0.05, er * r * 0.2, '#fff');
    }
  }
  function smile(ctx, r, y, w, color) {
    ctx.beginPath(); ctx.arc(0, y * r, w * r, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = r * 0.075; ctx.lineCap = 'round'; ctx.strokeStyle = color || '#3a1f1a'; ctx.stroke();
  }
  function cheeks(ctx, r, dx, dy) {
    for (const s of [-1, 1]) ell(ctx, s * dx * r, dy * r, r * 0.15, r * 0.1, 'rgba(255,100,130,0.5)');
  }

  // Draws a character face centred on (0,0), radius r, "up" = -y.
  // opts.back: draw the back of the head (no face), used when seen from behind.
  RG.drawCharacter = function (ctx, id, r, opts) {
    const back = !!(opts && opts.back);
    ctx.save();
    ctx.lineJoin = 'round';
    switch (id) {
      case 'fox': {
        for (const s of [-1, 1]) {
          poly(ctx, [s * 0.2 * r, -0.8 * r, s * 0.88 * r, -1.28 * r, s * 0.92 * r, -0.3 * r], '#e8761a', OUT, r * 0.06);
          poly(ctx, [s * 0.42 * r, -0.74 * r, s * 0.8 * r, -1.06 * r, s * 0.82 * r, -0.5 * r], '#4a2a1a');
        }
        circ(ctx, 0, 0, r, '#f28c28', OUT, r * 0.07);
        if (back) { circ(ctx, 0, r * 0.75, r * 0.22, '#fff4e6'); break; }
        ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.965, 0, TAU); ctx.clip();
        ell(ctx, -0.45 * r, 0.5 * r, 0.52 * r, 0.42 * r, '#fff4e6');
        ell(ctx, 0.45 * r, 0.5 * r, 0.52 * r, 0.42 * r, '#fff4e6');
        ctx.restore();
        eyes(ctx, r, 0.36, -0.15, 0.21, '#7a4512');
        ell(ctx, 0, 0.28 * r, 0.14 * r, 0.1 * r, '#1b1b24');
        smile(ctx, r, 0.3, 0.2);
        break;
      }
      case 'bear': {
        for (const s of [-1, 1]) {
          circ(ctx, s * 0.7 * r, -0.72 * r, 0.36 * r, '#a0632d', OUT, r * 0.06);
          circ(ctx, s * 0.7 * r, -0.72 * r, 0.18 * r, '#e0b07a');
        }
        circ(ctx, 0, 0, r, '#a0632d', OUT, r * 0.07);
        if (back) break;
        ell(ctx, 0, 0.38 * r, 0.46 * r, 0.34 * r, '#e8c08e');
        eyes(ctx, r, 0.36, -0.18, 0.17, '#4a2a12');
        ell(ctx, 0, 0.24 * r, 0.16 * r, 0.11 * r, '#2a1a14');
        smile(ctx, r, 0.32, 0.18);
        cheeks(ctx, r, 0.62, 0.22);
        break;
      }
      case 'cat': {
        for (const s of [-1, 1]) {
          poly(ctx, [s * 0.25 * r, -0.85 * r, s * 0.82 * r, -1.25 * r, s * 0.9 * r, -0.4 * r], '#8d99a6', OUT, r * 0.06);
          poly(ctx, [s * 0.42 * r, -0.78 * r, s * 0.75 * r, -1.03 * r, s * 0.78 * r, -0.55 * r], '#f5a3b5');
        }
        circ(ctx, 0, 0, r, '#a3aeb9', OUT, r * 0.07);
        // stripes
        ctx.strokeStyle = '#6f7a86'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
        for (const x of [-0.22, 0, 0.22]) { ctx.beginPath(); ctx.moveTo(x * r, -0.95 * r); ctx.lineTo(x * r, -0.65 * r); ctx.stroke(); }
        if (back) break;
        ell(ctx, 0, 0.4 * r, 0.42 * r, 0.3 * r, '#f3f3f3');
        eyes(ctx, r, 0.37, -0.15, 0.21, '#5fbf3f');
        poly(ctx, [-0.1 * r, 0.22 * r, 0.1 * r, 0.22 * r, 0, 0.34 * r], '#f07a9a');
        smile(ctx, r, 0.34, 0.14);
        ctx.strokeStyle = 'rgba(60,60,70,0.7)'; ctx.lineWidth = r * 0.035;
        for (const s of [-1, 1]) for (const dy of [-0.05, 0.08]) {
          ctx.beginPath(); ctx.moveTo(s * 0.35 * r, 0.32 * r); ctx.lineTo(s * 0.95 * r, (0.28 + dy) * r); ctx.stroke();
        }
        break;
      }
      case 'frog': {
        for (const s of [-1, 1]) circ(ctx, s * 0.45 * r, -0.68 * r, 0.4 * r, '#4fb83f', OUT, r * 0.06);
        ell(ctx, 0, 0.05 * r, 1.05 * r, 0.85 * r, '#4fb83f');
        ctx.lineWidth = r * 0.07; ctx.strokeStyle = OUT; ctx.stroke();
        for (const s of [-1, 1]) circ(ctx, s * 0.45 * r, -0.68 * r, 0.36 * r, '#4fb83f');
        if (back) break;
        eyes(ctx, r, 0.45, -0.7, 0.26, null);
        ctx.beginPath(); ctx.arc(0, 0.05 * r, 0.6 * r, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.lineWidth = r * 0.08; ctx.lineCap = 'round'; ctx.strokeStyle = '#1f5e1a'; ctx.stroke();
        cheeks(ctx, r, 0.68, 0.3);
        circ(ctx, -0.12 * r, -0.1 * r, 0.04 * r, '#1f5e1a');
        circ(ctx, 0.12 * r, -0.1 * r, 0.04 * r, '#1f5e1a');
        break;
      }
      case 'penguin': {
        circ(ctx, 0, 0, r, '#263b55', OUT, r * 0.07);
        if (back) break;
        circ(ctx, -0.3 * r, 0.08 * r, 0.52 * r, '#fff');
        circ(ctx, 0.3 * r, 0.08 * r, 0.52 * r, '#fff');
        ell(ctx, 0, 0.42 * r, 0.55 * r, 0.42 * r, '#fff');
        eyes(ctx, r, 0.3, -0.05, 0.17, null);
        poly(ctx, [-0.18 * r, 0.24 * r, 0.18 * r, 0.24 * r, 0, 0.5 * r], '#f7a325', OUT, r * 0.04);
        cheeks(ctx, r, 0.55, 0.3);
        break;
      }
      case 'rabbit': {
        for (const s of [-1, 1]) {
          ell(ctx, s * 0.36 * r, -1.05 * r, 0.24 * r, 0.62 * r, '#fbe7ee', s * 0.15);
          ctx.lineWidth = r * 0.06; ctx.strokeStyle = OUT; ctx.stroke();
          ell(ctx, s * 0.36 * r, -1.02 * r, 0.12 * r, 0.45 * r, '#f5a3b5', s * 0.15);
        }
        circ(ctx, 0, 0, r, '#fbe7ee', OUT, r * 0.07);
        if (back) { circ(ctx, 0, 0.8 * r, 0.2 * r, '#ffffff'); break; }
        eyes(ctx, r, 0.35, -0.12, 0.2, '#c2386e');
        ell(ctx, 0, 0.24 * r, 0.12 * r, 0.09 * r, '#f07a9a');
        fillRR(ctx, -0.09 * r, 0.36 * r, 0.18 * r, 0.16 * r, 0.04 * r, '#fff', OUT, r * 0.03);
        ctx.beginPath(); ctx.moveTo(0, 0.33 * r); ctx.lineTo(0, 0.37 * r);
        ctx.strokeStyle = '#3a1f1a'; ctx.lineWidth = r * 0.05; ctx.stroke();
        cheeks(ctx, r, 0.6, 0.25);
        break;
      }
      case 'unicorn': {
        // mane
        for (let i = 0; i < 5; i++) {
          const a = -2.4 + i * 0.42;
          circ(ctx, Math.cos(a) * 0.92 * r, Math.sin(a) * 0.92 * r, 0.32 * r, ['#ff8fc7', '#b48cf0', '#7fc8ff', '#ffd36b', '#ff8fc7'][i]);
        }
        for (const s of [-1, 1]) poly(ctx, [s * 0.3 * r, -0.8 * r, s * 0.62 * r, -1.18 * r, s * 0.72 * r, -0.6 * r], '#fff', OUT, r * 0.05);
        circ(ctx, 0, 0, r, '#ffffff', OUT, r * 0.07);
        poly(ctx, [-0.16 * r, -0.86 * r, 0.16 * r, -0.86 * r, 0, -1.62 * r], '#ffd23f', OUT, r * 0.05);
        ctx.strokeStyle = '#e0a800'; ctx.lineWidth = r * 0.04;
        ctx.beginPath(); ctx.moveTo(-0.1 * r, -1.0 * r); ctx.lineTo(0.08 * r, -1.1 * r); ctx.moveTo(-0.06 * r, -1.22 * r); ctx.lineTo(0.05 * r, -1.3 * r); ctx.stroke();
        if (back) { for (let i = 0; i < 3; i++) circ(ctx, (i - 1) * 0.3 * r, 0.1 * r + i % 2 * 0.2 * r, 0.3 * r, ['#ff8fc7', '#7fc8ff', '#ffd36b'][i]); break; }
        eyes(ctx, r, 0.35, -0.1, 0.2, '#8a4fd6');
        ctx.strokeStyle = '#1b1b24'; ctx.lineWidth = r * 0.05;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.48 * r, -0.28 * r); ctx.lineTo(s * 0.6 * r, -0.4 * r); ctx.stroke(); }
        ell(ctx, 0, 0.42 * r, 0.42 * r, 0.28 * r, '#ffd9ec');
        circ(ctx, -0.13 * r, 0.42 * r, 0.05 * r, '#c07090');
        circ(ctx, 0.13 * r, 0.42 * r, 0.05 * r, '#c07090');
        cheeks(ctx, r, 0.62, 0.2);
        break;
      }
      case 'robot': {
        ctx.strokeStyle = '#3d4a57'; ctx.lineWidth = r * 0.08;
        ctx.beginPath(); ctx.moveTo(0, -0.85 * r); ctx.lineTo(0, -1.3 * r); ctx.stroke();
        circ(ctx, 0, -1.35 * r, 0.16 * r, '#ff4d4d', OUT, r * 0.04);
        for (const s of [-1, 1]) fillRR(ctx, s * 0.95 * r - 0.14 * r, -0.25 * r, 0.28 * r, 0.5 * r, 0.08 * r, '#7f8c99', OUT, r * 0.05);
        fillRR(ctx, -0.92 * r, -0.9 * r, 1.84 * r, 1.75 * r, 0.42 * r, '#c9d4de', OUT, r * 0.07);
        if (back) { fillRR(ctx, -0.5 * r, -0.3 * r, r, 0.5 * r, 0.1 * r, '#9aa7b3'); break; }
        fillRR(ctx, -0.7 * r, -0.55 * r, 1.4 * r, 0.6 * r, 0.25 * r, '#1d2b3a');
        circ(ctx, -0.33 * r, -0.25 * r, 0.17 * r, '#5ff2ff');
        circ(ctx, 0.33 * r, -0.25 * r, 0.17 * r, '#5ff2ff');
        circ(ctx, -0.38 * r, -0.3 * r, 0.06 * r, '#fff');
        circ(ctx, 0.28 * r, -0.3 * r, 0.06 * r, '#fff');
        fillRR(ctx, -0.4 * r, 0.3 * r, 0.8 * r, 0.25 * r, 0.1 * r, '#3d4a57');
        ctx.fillStyle = '#9ef7a0';
        for (let i = 0; i < 4; i++) ctx.fillRect((-0.33 + i * 0.18) * r, 0.36 * r, 0.11 * r, 0.13 * r);
        break;
      }
      default:
        circ(ctx, 0, 0, r, '#ccc', OUT, r * 0.07);
    }
    ctx.restore();
  };

  // Vehicle sizes in world units (L = length along heading, W = width).
  RG.VEHICLE_DIMS = {
    kart: { L: 58, W: 40 },
    racer: { L: 74, W: 38 },
    truck: { L: 70, W: 52 },
    scooter: { L: 54, W: 26 },
  };

  function wheel(ctx, x, y, l, w, tread) {
    fillRR(ctx, x - l / 2, y - w / 2, l, w, w * 0.35, '#202028');
    if (tread) {
      ctx.strokeStyle = '#4a4a55'; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * l * 0.28, y - w / 2 + 2); ctx.lineTo(x + i * l * 0.28, y + w / 2 - 2); ctx.stroke();
      }
    }
  }

  // Draws a vehicle centred at (0,0) pointing towards +x.
  RG.drawVehicle = function (ctx, vid, color, charId, opt) {
    opt = opt || {};
    const dark = RG.shade(color, -0.38);
    const light = RG.shade(color, 0.4);
    let hx = 0, hr = 13;
    ctx.save();
    ctx.lineJoin = 'round';
    switch (vid) {
      case 'racer': {
        wheel(ctx, 20, -16, 17, 10); wheel(ctx, 20, 16, 17, 10);
        wheel(ctx, -22, -17, 19, 11); wheel(ctx, -22, 17, 19, 11);
        poly(ctx, [37, 0, 22, -9, -22, -13, -31, -11, -31, 11, -22, 13, 22, 9], color, dark, 2.5);
        fillRR(ctx, 30, -18, 7, 36, 2.5, dark);
        fillRR(ctx, -37, -17, 8, 34, 2.5, dark);
        ctx.fillStyle = '#fff'; ctx.fillRect(-30, -3, 64, 6);
        ctx.fillStyle = color; ctx.fillRect(-30, -1.2, 64, 2.4);
        circ(ctx, 14, 0, 6, '#fff', dark, 1.5);
        hx = -7; hr = 12.5;
        break;
      }
      case 'truck': {
        wheel(ctx, 21, -22, 24, 15, true); wheel(ctx, 21, 22, 24, 15, true);
        wheel(ctx, -21, -22, 24, 15, true); wheel(ctx, -21, 22, 24, 15, true);
        fillRR(ctx, -30, -17, 62, 34, 8, color, dark, 2.5);
        fillRR(ctx, 16, -14, 14, 28, 5, light);
        fillRR(ctx, -28, -14, 12, 28, 4, dark);
        circ(ctx, 31, -12, 3.5, '#fff6a8', dark, 1);
        circ(ctx, 31, 12, 3.5, '#fff6a8', dark, 1);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(-10, -17, 4, 34);
        hx = -2; hr = 14;
        break;
      }
      case 'scooter': {
        wheel(ctx, 19, 0, 15, 8); wheel(ctx, -19, 0, 15, 8);
        fillRR(ctx, -18, -9, 34, 18, 8, color, dark, 2.5);
        fillRR(ctx, -10, -6, 16, 12, 4, light);
        ctx.strokeStyle = '#33343d'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(16, 14); ctx.stroke();
        circ(ctx, 16, -14, 3, '#111');
        circ(ctx, 16, 14, 3, '#111');
        circ(ctx, 22, 0, 3.5, '#fff6a8', dark, 1);
        hx = -3; hr = 13;
        break;
      }
      case 'kart':
      default: {
        wheel(ctx, 17, -18, 14, 9); wheel(ctx, 17, 18, 14, 9);
        wheel(ctx, -18, -19, 16, 10); wheel(ctx, -18, 19, 16, 10);
        poly(ctx, [30, -9, 30, 9, 18, 14, -24, 14, -27, 0, -24, -14, 18, -14], color, dark, 2.5);
        fillRR(ctx, 26, -16, 6, 32, 2.5, dark);
        fillRR(ctx, -31, -11, 7, 22, 2.5, '#555a63');
        ctx.fillStyle = light; ctx.fillRect(4, -3, 22, 6);
        hx = -6; hr = 13;
        break;
      }
    }
    // driver's head; drawn so the face is upright when the car points up the screen
    ctx.translate(hx, 0);
    ctx.rotate(Math.PI / 2);
    RG.drawCharacter(ctx, charId, hr);
    ctx.restore();
  };

  // Vehicle as shown in menus: pointing up, with shadow, fitted in a box.
  RG.drawVehicleIcon = function (ctx, vid, color, charId, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const d = RG.VEHICLE_DIMS[vid];
    ell(ctx, 4, 6, d.W / 2 + 6, d.L / 2 + 4, 'rgba(0,0,0,0.18)');
    ctx.rotate(-Math.PI / 2);
    RG.drawVehicle(ctx, vid, color, charId);
    ctx.restore();
  };

  // ---------- Decorations (pre-rendered to sprites) ----------
  function star(ctx, n, ro, ri, fill) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const r = i % 2 ? ri : ro;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function blob(ctx, r, fill, seed, bump) {
    const rnd = RG.rng(seed);
    ctx.beginPath();
    const n = 9;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const rr = r * (1 - bump + rnd() * bump * 2);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      if (i === 0) ctx.moveTo(mx, my);
      const q2 = pts[(i + 1) % n], q3 = pts[(i + 2) % n];
      ctx.quadraticCurveTo(q2[0], q2[1], (q2[0] + q3[0]) / 2, (q2[1] + q3[1]) / 2);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  const DECO = {
    tree: { r: 46, draw(ctx, r, rnd) {
      ell(ctx, r * 0.25, r * 0.3, r, r * 0.9, 'rgba(0,0,0,0.18)');
      circ(ctx, 0, 0, r, '#2f8a3a');
      circ(ctx, -r * 0.15, -r * 0.15, r * 0.78, '#3fa748');
      circ(ctx, -r * 0.35, -r * 0.35, r * 0.38, '#5cc45e');
      if (rnd() < 0.5) for (let i = 0; i < 4; i++) circ(ctx, (rnd() - 0.5) * r * 1.2, (rnd() - 0.5) * r * 1.2, r * 0.08, '#e84a4a');
    } },
    pine: { r: 44, draw(ctx, r) {
      ell(ctx, r * 0.25, r * 0.3, r, r * 0.9, 'rgba(0,0,0,0.22)');
      star(ctx, 9, r, r * 0.72, '#1f5e2b');
      star(ctx, 8, r * 0.7, r * 0.5, '#2c7a37');
      star(ctx, 7, r * 0.42, r * 0.28, '#3e9447');
      circ(ctx, 0, 0, r * 0.1, '#6b4a2a');
    } },
    snowpine: { r: 44, draw(ctx, r) {
      ell(ctx, r * 0.25, r * 0.3, r, r * 0.9, 'rgba(60,80,110,0.2)');
      star(ctx, 9, r, r * 0.72, '#2a5e45');
      star(ctx, 9, r * 0.78, r * 0.6, '#f4f9ff');
      star(ctx, 8, r * 0.55, r * 0.4, '#3a7a58');
      star(ctx, 7, r * 0.35, r * 0.24, '#ffffff');
    } },
    bush: { r: 24, draw(ctx, r) {
      ell(ctx, r * 0.2, r * 0.3, r * 1.1, r * 0.8, 'rgba(0,0,0,0.15)');
      circ(ctx, -r * 0.4, 0, r * 0.6, '#3c9a43');
      circ(ctx, r * 0.4, r * 0.1, r * 0.55, '#3c9a43');
      circ(ctx, 0, -r * 0.3, r * 0.6, '#4cb153');
      circ(ctx, -r * 0.15, -r * 0.45, r * 0.25, '#6ccf6c');
    } },
    flower: { r: 20, draw(ctx, r, rnd) {
      const cols = ['#ff6b8b', '#ffd23f', '#ffffff', '#b48cf0', '#ff9a3d'];
      for (let i = 0; i < 5; i++) {
        const x = (rnd() - 0.5) * r * 1.6, y = (rnd() - 0.5) * r * 1.6;
        const c = cols[Math.floor(rnd() * cols.length)];
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; circ(ctx, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.5, c); }
        circ(ctx, x, y, 2.5, '#ffb300');
      }
    } },
    mushroom: { r: 20, draw(ctx, r) {
      ell(ctx, r * 0.2, r * 0.25, r, r * 0.85, 'rgba(0,0,0,0.2)');
      circ(ctx, 0, 0, r, '#e2392f');
      circ(ctx, -r * 0.35, -r * 0.3, r * 0.2, '#fff');
      circ(ctx, r * 0.35, -r * 0.1, r * 0.16, '#fff');
      circ(ctx, -r * 0.05, r * 0.4, r * 0.18, '#fff');
    } },
    rock: { r: 30, draw(ctx, r, rnd) {
      const seed = Math.floor(rnd() * 1e6);
      ctx.save(); ctx.translate(r * 0.2, r * 0.25); blob(ctx, r, 'rgba(0,0,0,0.2)', seed, 0.2); ctx.restore();
      blob(ctx, r, '#8b8f98', seed, 0.2);
      ctx.save(); ctx.translate(-r * 0.15, -r * 0.18); blob(ctx, r * 0.6, '#a9adb5', seed + 1, 0.2); ctx.restore();
    } },
    cactus: { r: 28, draw(ctx, r) {
      ell(ctx, r * 0.3, r * 0.35, r * 1.1, r * 0.9, 'rgba(120,80,20,0.25)');
      circ(ctx, -r * 0.75, r * 0.2, r * 0.38, '#3f9a4a');
      circ(ctx, r * 0.75, -r * 0.15, r * 0.38, '#3f9a4a');
      circ(ctx, 0, 0, r * 0.7, '#4fb05a');
      ctx.strokeStyle = '#2f7a38'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66); ctx.stroke(); }
      circ(ctx, 0, 0, r * 0.18, '#ff7fae');
    } },
    snowman: { r: 30, draw(ctx, r) {
      ell(ctx, r * 0.3, r * 0.3, r, r * 0.9, 'rgba(60,80,110,0.22)');
      circ(ctx, 0, 0, r, '#ffffff', '#c9d8e8', 2);
      circ(ctx, r * 0.3, -r * 0.3, r * 0.6, '#ffffff', '#c9d8e8', 2);
      poly(ctx, [r * 0.3, -r * 0.38, r * 0.3, -r * 0.22, r * 0.75, -r * 0.3], '#ff8a1f');
      circ(ctx, r * 0.12, -r * 0.5, 2.5, '#222'); circ(ctx, r * 0.42, -r * 0.55, 2.5, '#222');
      ctx.strokeStyle = '#d33'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(r * 0.2, -r * 0.2, r * 0.5, 0.6, 2.2); ctx.stroke();
    } },
    lavarock: { r: 34, draw(ctx, r, rnd) {
      const seed = Math.floor(rnd() * 1e6);
      blob(ctx, r * 1.25, 'rgba(255,90,20,0.18)', seed, 0.2);
      blob(ctx, r, '#2a1d1b', seed, 0.25);
      ctx.strokeStyle = '#ff7a1f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.1); ctx.lineTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.3, -r * 0.2); ctx.lineTo(r * 0.5, r * 0.15);
      ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(0, r * 0.5); ctx.stroke();
    } },
    lavapool: { r: 55, draw(ctx, r, rnd) {
      const seed = Math.floor(rnd() * 1e6);
      blob(ctx, r * 1.15, 'rgba(255,80,0,0.25)', seed, 0.18);
      blob(ctx, r, '#e8420f', seed, 0.18);
      blob(ctx, r * 0.72, '#ff7a1f', seed + 2, 0.2);
      blob(ctx, r * 0.38, '#ffcf3f', seed + 3, 0.25);
    } },
    palm: { r: 48, draw(ctx, r, rnd) {
      ell(ctx, r * 0.3, r * 0.35, r * 0.95, r * 0.85, 'rgba(120,90,30,0.22)');
      const n = 7, rot = rnd() * TAU;
      for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * TAU;
        ctx.save(); ctx.rotate(a);
        ell(ctx, r * 0.55, 0, r * 0.5, r * 0.2, i % 2 ? '#3a9a3e' : '#4cb34f');
        ctx.strokeStyle = '#2a7a2e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(r * 0.1, 0); ctx.lineTo(r * 1.0, 0); ctx.stroke();
        ctx.restore();
      }
      circ(ctx, 0, 0, r * 0.16, '#8a5a2b');
      circ(ctx, r * 0.12, r * 0.06, r * 0.08, '#6b4220');
      circ(ctx, -r * 0.06, r * 0.12, r * 0.08, '#6b4220');
    } },
    umbrella: { r: 34, draw(ctx, r, rnd) {
      fillRR(ctx, r * 0.2, r * 0.5, r * 1.3, r * 0.7, 6, ['#ff6b8b', '#3fa9f5', '#ffd23f'][Math.floor(rnd() * 3)]);
      ell(ctx, r * 0.25, r * 0.3, r, r * 0.9, 'rgba(120,90,30,0.25)');
      const c2 = ['#e8423f', '#2b7de9', '#3bb34a', '#f39c12'][Math.floor(rnd() * 4)];
      for (let i = 0; i < 8; i++) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, (i / 8) * TAU, ((i + 1) / 8) * TAU); ctx.closePath();
        ctx.fillStyle = i % 2 ? '#ffffff' : c2; ctx.fill();
      }
      circ(ctx, 0, 0, r * 0.12, '#555');
    } },
    flowerbush: { r: 26, draw(ctx, r, rnd) {
      ell(ctx, r * 0.2, r * 0.3, r * 1.1, r * 0.8, 'rgba(0,0,0,0.15)');
      circ(ctx, -r * 0.4, 0, r * 0.62, '#2f8f3a');
      circ(ctx, r * 0.42, r * 0.1, r * 0.58, '#2f8f3a');
      circ(ctx, 0, -r * 0.3, r * 0.64, '#43a84b');
      circ(ctx, -r * 0.15, -r * 0.45, r * 0.26, '#63c463');
      const c = ['#ff6b8b', '#ffd23f', '#ffffff', '#b48cf0'][Math.floor(rnd() * 4)];
      for (let i = 0; i < 7; i++) {
        const a = rnd() * TAU, d = rnd() * r * 0.75;
        circ(ctx, Math.cos(a) * d, Math.sin(a) * d - r * 0.1, r * 0.13, c);
        circ(ctx, Math.cos(a) * d, Math.sin(a) * d - r * 0.1, r * 0.05, '#ffb300');
      }
    } },
    pond: { r: 80, draw(ctx, r, rnd) {
      const seed = Math.floor(rnd() * 1e6);
      blob(ctx, r * 1.08, '#c8b47a', seed, 0.15);
      blob(ctx, r, '#3aa0e0', seed, 0.15);
      blob(ctx, r * 0.75, '#5cb8f0', seed + 1, 0.15);
      circ(ctx, r * 0.3, -r * 0.2, r * 0.14, '#3f9a4a');
      circ(ctx, -r * 0.35, r * 0.25, r * 0.1, '#3f9a4a');
      circ(ctx, r * 0.33, -r * 0.24, r * 0.04, '#ff8fc7');
    } },
  };

  RG.decoRadius = (type) => DECO[type].r;

  // Returns a canvas sprite for a decoration (cached per type+variant).
  const spriteCache = {};
  RG.decoSprite = function (type, variant) {
    const key = type + ':' + variant;
    if (spriteCache[key]) return spriteCache[key];
    const d = DECO[type];
    const res = 1.5; // sprite pixels per world unit
    const size = Math.ceil(d.r * 2.8 * res);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size / 2, size / 2);
    ctx.scale(res, res);
    d.draw(ctx, d.r, RG.rng(1234 + variant * 7919));
    const sprite = { canvas: c, world: size / res };
    spriteCache[key] = sprite;
    return sprite;
  };

  // A lobster seen from the side, facing right (+x). open: claws open.
  RG.drawLobsterSide = function (ctx, open) {
    const red = '#e5392f', dark = '#a8231b', light = '#ff7a5c';
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // legs
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-6 + i * 7, 6); ctx.lineTo(-9 + i * 7, 16); ctx.stroke(); }
    // tail segments and fan
    poly(ctx, [-44, 2, -54, -6, -56, 10], dark);
    for (let i = 0; i < 4; i++) ell(ctx, -36 + i * 8, 2 - i, 8, 7, i % 2 ? red : light);
    // body
    ell(ctx, 4, -2, 20, 12, red);
    ell(ctx, 0, -6, 10, 4, light);
    // eye
    ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(22, -15); ctx.stroke();
    circ(ctx, 22, -16, 3.2, '#111');
    circ(ctx, 21, -17, 1, '#fff');
    // antennae
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(22, -6); ctx.quadraticCurveTo(46, -30, 30, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -6); ctx.quadraticCurveTo(52, -18, 52, -34); ctx.stroke();
    // arm + big claw (raised)
    ctx.strokeStyle = red; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(30, -8); ctx.lineTo(36, -20); ctx.stroke();
    ctx.save(); ctx.translate(38, -24);
    const o = open ? 0.55 : 0.08;
    ctx.save(); ctx.rotate(-0.6 - o); ell(ctx, 10, 0, 12, 5.5, red); ctx.restore();
    ctx.save(); ctx.rotate(-0.6 + o); ell(ctx, 9, 3, 10, 4.5, dark); ctx.restore();
    ctx.restore();
    ctx.restore();
  };

  // A fish seen from above, pointing towards +x.
  RG.drawFish = function (ctx, size, color) {
    ctx.save(); ctx.scale(size, size);
    poly(ctx, [-14, 0, -24, -9, -24, 9], RG.shade(color, -0.2));
    ell(ctx, 0, 0, 16, 8, color);
    circ(ctx, 9, -3, 2.2, '#111');
    ctx.restore();
  };

  // Repeating water texture (light wave marks on blue).
  RG.makeWaterPattern = function (ctx) { return ctx.createPattern(RG.makeWaterCanvas(), 'repeat'); };
  RG.makeWaterCanvas = function () {
    const S = 200;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = '#2b8fd6'; g.fillRect(0, 0, S, S);
    const rnd = RG.rng(99);
    for (let i = 0; i < 14; i++) ell(g, rnd() * S, rnd() * S, 30 + rnd() * 30, 18 + rnd() * 18, 'rgba(70,170,235,0.5)', rnd() * 3);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = 20 + rnd() * (S - 40), y = 10 + rnd() * (S - 20);
      g.beginPath(); g.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    }
    return c;
  };

  // Repeating ground texture for a theme (canvas).
  RG.makeGroundCanvas = function (theme, seed) {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = theme.ground; g.fillRect(0, 0, S, S);
    const rnd = RG.rng(seed || 7);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * S, y = rnd() * S, rx = 14 + rnd() * 30, ry = 10 + rnd() * 22;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) ell(g, x + ox, y + oy, rx, ry, theme.ground2, rnd() * 3);
    }
    g.strokeStyle = theme.ground3; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = rnd() * (S - 10) + 5, y = rnd() * (S - 10) + 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 5); g.moveTo(x, y); g.lineTo(x + 2, y - 5); g.stroke();
    }
    return c;
  };
  RG.makeGroundPattern = function (ctx, theme, seed) {
    return ctx.createPattern(RG.makeGroundCanvas(theme, seed), 'repeat');
  };
})(window.RG);
