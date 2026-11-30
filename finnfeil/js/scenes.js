// Bildene. Hver ting med «hit» kan bli en av feilene: draw(g, true) tegner den endrede utgaven.
// hit = [x, y, radius] er området man må trykke på. «say» vises når feilen er funnet.
(function () {
  const D = FF.D, INK = FF.INK;
  const S = [];

  // ---------- 1. Gården ----------
  S.push({
    id: 'garden', name: 'Gården', emoji: '🐮', bg: '#8fd3ff',
    items: [
      { draw(g) {
        D.sky(g, '#7fcbff', '#d9f2ff', 200);
        g.fillStyle = '#a6dc7a'; g.beginPath(); g.ellipse(110, 205, 190, 50, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#7cc456'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(200, 175, 400, 195); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        D.bird(g, 248, 62, 0.9);
      } },
      { id: 'sun', hit: [50, 45, 32], say: 'Sola har solbriller! 😎', draw(g, alt) {
        D.sun(g, 50, 45, 22);
        if (alt) {
          D.rect(g, 33, 36, 15, 10, INK, 4, 0); D.rect(g, 52, 36, 15, 10, INK, 4, 0); D.line(g, [46, 39, 54, 39], 2.5);
        } else { D.dot(g, 42, 41, 2.8); D.dot(g, 58, 41, 2.8); }
        D.smile(g, 50, 48, 9);
      } },
      { id: 'cloud', hit: [165, 42, 34], say: 'En sky er borte! ☁️', draw(g, alt) { if (!alt) D.cloud(g, 165, 45, 1.1); } },
      { id: 'bird', hit: [305, 42, 22], say: 'Det kom en fugl til! 🐦', draw(g, alt) { if (alt) D.bird(g, 305, 45, 1); } },
      { draw(g) { // låven
        D.rect(g, 230, 120, 100, 80, '#e2493b');
        D.poly(g, [220, 124, 280, 82, 340, 124], '#b8322a');
        D.circle(g, 280, 108, 9, '#f5d36b');
        D.line(g, [280, 99, 280, 117], 2); D.line(g, [271, 108, 289, 108], 2);
      } },
      { id: 'door', hit: [280, 178, 24], say: 'Døra er blå! 🚪', draw(g, alt) {
        D.rect(g, 262, 158, 36, 42, alt ? '#5aa6ff' : '#fff4e0');
        D.line(g, [264, 160, 296, 198], 2.5); D.line(g, [296, 160, 264, 198], 2.5);
      } },
      { draw(g) { // treet
        D.rect(g, 72, 135, 16, 65, '#9a6334');
        D.circle(g, 56, 128, 24, '#4caf50'); D.circle(g, 104, 126, 24, '#4caf50'); D.circle(g, 80, 110, 36, '#4caf50');
      } },
      { id: 'apples', hit: [80, 115, 38], say: 'Eplene er borte! 🍎', draw(g, alt) {
        if (alt) return;
        [[64, 104], [96, 98], [80, 126], [107, 122], [55, 128]].forEach(([x, y]) => { D.circle(g, x, y, 6, '#ff3b3b', 1.8); D.line(g, [x, y - 6, x + 2, y - 10], 2); });
      } },
      { draw(g) { // gjerdet
        D.rect(g, 0, 203, 172, 6, '#f6e3c2', 0, 2); D.rect(g, 0, 216, 172, 6, '#f6e3c2', 0, 2);
        for (let x = 8; x < 168; x += 20) if (x !== 148) D.rect(g, x, 195, 10, 34, '#f6e3c2', 3, 2);
      } },
      { id: 'plank', hit: [153, 211, 17], say: 'En planke mangler i gjerdet!', draw(g, alt) { if (!alt) D.rect(g, 148, 195, 10, 34, '#f6e3c2', 3, 2); } },
      { id: 'cow', hit: [196, 240, 34], say: 'Kua har ingen flekker! 🐄', draw(g, alt) {
        const x = 196, y = 242;
        [-24, -10, 12, 24].forEach((dx) => D.rect(g, x + dx - 4, y + 10, 8, 20, '#fff', 3, 2));
        D.line(g, [x - 32, y - 4, x - 40, y + 10], 2.5);
        D.ellipse(g, x, y, 34, 20, '#ffffff');
        if (!alt) { D.ellipse(g, x - 12, y - 6, 9, 7, INK, 0.3, 0); D.ellipse(g, x + 10, y + 5, 8, 6, INK, -0.4, 0); D.ellipse(g, x - 18, y + 10, 5, 4, INK, 0, 0); }
        D.line(g, [x + 28, y - 26, x + 24, y - 34], 3); D.line(g, [x + 42, y - 26, x + 46, y - 34], 3);
        D.ellipse(g, x + 35, y - 16, 14, 13, '#fff');
        D.ellipse(g, x + 37, y - 8, 10, 6, '#ffb4c2');
        D.dot(g, x + 34, y - 8, 1.5); D.dot(g, x + 40, y - 8, 1.5);
        D.dot(g, x + 30, y - 20, 2.5); D.dot(g, x + 40, y - 20, 2.5);
      } },
      { id: 'pig', hit: [334, 250, 40], say: 'Grisen er lilla! 🐷', draw(g, alt) {
        const c = alt ? '#b9a3ff' : '#ffaec9', x = 330, y = 255;
        [-16, -4, 8, 18].forEach((dx) => D.rect(g, x + dx - 4, y + 8, 8, 14, c, 3, 2));
        g.beginPath(); g.arc(x - 32, y - 6, 5, 0, Math.PI * 1.6); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        D.ellipse(g, x, y, 28, 18, c);
        D.poly(g, [x + 18, y - 18, x + 22, y - 32, x + 30, y - 20], c);
        D.poly(g, [x + 32, y - 20, x + 40, y - 32, x + 42, y - 16], c);
        D.circle(g, x + 30, y - 6, 14, c);
        D.ellipse(g, x + 38, y - 2, 7, 5, c);
        D.dot(g, x + 36, y - 2, 1.4); D.dot(g, x + 40, y - 2, 1.4);
        D.dot(g, x + 27, y - 11, 2.2); D.dot(g, x + 36, y - 11, 2.2);
      } },
      { id: 'chicken', hit: [42, 258, 24], say: 'Høna er borte! 🐔', draw(g, alt) {
        if (alt) return;
        const x = 40, y = 265;
        D.line(g, [x - 4, y + 10, x - 6, y + 20], 2.5, '#f29a1f'); D.line(g, [x + 4, y + 10, x + 6, y + 20], 2.5, '#f29a1f');
        D.ellipse(g, x, y, 15, 12, '#fff');
        D.circle(g, x + 12, y - 12, 8, '#fff');
        D.poly(g, [x + 8, y - 20, x + 11, y - 26, x + 14, y - 21, x + 17, y - 25, x + 17, y - 18], '#ff3b3b', 1.5);
        D.poly(g, [x + 19, y - 13, x + 26, y - 11, x + 19, y - 9], '#f7a21b', 1.5);
        D.dot(g, x + 14, y - 13, 1.8);
      } },
      { draw(g) { D.flower(g, 110, 266, '#ff6fa8'); D.flower(g, 128, 280, '#ffd23f'); D.flower(g, 380, 280, '#ff6fa8'); } },
      { id: 'flower', hit: [250, 280, 17], say: 'Blomsten er blå! 🌼', draw(g, alt) { D.flower(g, 250, 276, alt ? '#4d8dff' : '#ff6fa8', 1.15); } },
    ],
  });

  // ---------- 2. Havet ----------
  S.push({
    id: 'sea', name: 'Havet', emoji: '🐠', bg: '#3fb3e6',
    items: [
      { draw(g) {
        D.sky(g, '#8fd6ff', '#d6f1ff', 110);
        const gr = g.createLinearGradient(0, 100, 0, 300); gr.addColorStop(0, '#45b8ea'); gr.addColorStop(1, '#1f6fb3');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 108);
        for (let x = 0; x <= 400; x += 25) g.quadraticCurveTo(x + 12.5, 100, x + 25, 108);
        g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        g.fillStyle = '#f3d9a0'; g.beginPath(); g.moveTo(0, 270); g.quadraticCurveTo(120, 255, 220, 272); g.quadraticCurveTo(320, 288, 400, 266); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        D.cloud(g, 60, 38, 0.9);
        D.ellipse(g, 380, 282, 14, 9, '#9aa3ad', 0, 2); D.ellipse(g, 110, 288, 10, 6, '#9aa3ad', 0, 2);
        D.circle(g, 60, 150, 4, 'rgba(255,255,255,.5)', 1.2); D.circle(g, 66, 138, 3, 'rgba(255,255,255,.5)', 1.2);
      } },
      { id: 'sun', hit: [345, 40, 32], say: 'Sola er borte! ☀️', draw(g, alt) { if (!alt) { D.sun(g, 345, 40, 20); D.dot(g, 338, 37, 2.5); D.dot(g, 352, 37, 2.5); D.smile(g, 345, 42, 8); } } },
      { id: 'gull', hit: [230, 45, 22], say: 'Måken er borte!', draw(g, alt) { if (!alt) D.bird(g, 230, 48, 1.2); } },
      { draw(g) { D.bird(g, 270, 30, 0.8); } },
      { id: 'boat', hit: [126, 72, 30], say: 'Seilet er rødt! ⛵', draw(g, alt) {
        D.line(g, [110, 100, 110, 42], 3);
        D.poly(g, [107, 54, 107, 92, 78, 92], '#ffffff');
        D.poly(g, [113, 46, 113, 92, 150, 92], alt ? '#ff5a5a' : '#ffffff');
        D.poly(g, [68, 96, 152, 96, 140, 116, 82, 116], '#c8553d');
      } },
      { id: 'fish1', hit: [90, 178, 28], say: 'Fisken er grønn! 🐟', draw(g, alt) {
        const c = alt ? '#5fd068' : '#ff9f1c';
        D.poly(g, [70, 178, 54, 166, 54, 190], c);
        D.ellipse(g, 92, 178, 24, 15, c);
        D.poly(g, [88, 164, 98, 154, 102, 166], c, 2);
        D.eye(g, 104, 174, 4.5); D.smile(g, 108, 180, 4, 1.8);
      } },
      { id: 'fish2', hit: [300, 150, 28], say: 'Fisken har ingen striper!', draw(g, alt) {
        D.poly(g, [322, 150, 340, 138, 340, 162], '#ffd23f');
        D.ellipse(g, 300, 150, 24, 15, '#ffd23f');
        if (!alt) { [292, 304].forEach((x) => { g.save(); g.beginPath(); g.ellipse(300, 150, 24, 15, 0, 0, Math.PI * 2); g.clip(); g.fillStyle = '#3d7bff'; g.fillRect(x - 3, 130, 7, 40); g.restore(); }); D.ellipse(g, 300, 150, 24, 15, null); }
        D.eye(g, 286, 146, 4.5);
      } },
      { id: 'bubbles', hit: [207, 150, 24], say: 'Det er flere bobler!', draw(g, alt) {
        if (!alt) return;
        D.circle(g, 205, 168, 7, 'rgba(255,255,255,.55)', 1.5); D.circle(g, 213, 148, 5, 'rgba(255,255,255,.55)', 1.5); D.circle(g, 204, 132, 4, 'rgba(255,255,255,.55)', 1.5);
      } },
      { id: 'weed', hit: [250, 241, 58], say: 'Tanget er kortere! 🌿', draw(g, alt) {
        const top = alt ? 245 : 190;
        g.beginPath(); g.moveTo(245, 290);
        for (let y = 290, i = 0; y > top; y -= 15, i++) g.quadraticCurveTo(245 + (i % 2 ? 12 : -12), y - 7, 245, y - 15);
        g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#3fbf5f'; g.stroke();
        g.beginPath(); g.moveTo(262, 292);
        for (let y = 292, i = 0; y > 240; y -= 13, i++) g.quadraticCurveTo(262 + (i % 2 ? -9 : 9), y - 6, 262, y - 13);
        g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#6fdc7a'; g.stroke();
      } },
      { id: 'octo', hit: [335, 234, 46], say: 'Blekkspruten er grønn! 🐙', draw(g, alt) {
        const c = alt ? '#7ed957' : '#ff7eb6', x = 335, y = 215;
        for (let i = 0; i < 5; i++) {
          const sx = x - 22 + i * 11;
          g.beginPath(); g.moveTo(sx, y + 12); g.quadraticCurveTo(sx - 10, y + 30, sx + (i - 2) * 4, y + 48);
          g.lineCap = 'round'; g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = c; g.stroke();
        }
        D.ellipse(g, x, y, 28, 25, c);
        D.eye(g, x - 9, y + 2, 6); D.eye(g, x + 9, y + 2, 6); D.smile(g, x, y + 10, 5, 2);
      } },
      { id: 'crab', hit: [160, 268, 26], say: 'Krabben er borte! 🦀', draw(g, alt) {
        if (alt) return;
        const x = 160, y = 272;
        [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) D.line(g, [x + s * 12, y + 2 + i * 3, x + s * 26, y + 6 + i * 5], 2.5); });
        D.line(g, [x - 14, y - 4, x - 22, y - 14], 3); D.line(g, [x + 14, y - 4, x + 22, y - 14], 3);
        D.circle(g, x - 24, y - 18, 7, '#ff5a4a'); D.circle(g, x + 24, y - 18, 7, '#ff5a4a');
        D.ellipse(g, x, y, 20, 12, '#ff5a4a');
        D.line(g, [x - 5, y - 10, x - 6, y - 18], 2); D.line(g, [x + 5, y - 10, x + 6, y - 18], 2);
        D.circle(g, x - 6, y - 20, 3.5, '#fff', 1.5); D.circle(g, x + 6, y - 20, 3.5, '#fff', 1.5); D.dot(g, x - 6, y - 20, 1.6); D.dot(g, x + 6, y - 20, 1.6);
      } },
      { id: 'starfish', hit: [55, 274, 22], say: 'Sjøstjerna er rød! ⭐', draw(g, alt) { D.star(g, 55, 276, 17, alt ? '#ff6b6b' : '#ffd23f', 0.2); D.dot(g, 52, 274, 1.5); D.dot(g, 58, 274, 1.5); } },
    ],
  });

  // ---------- 3. Verdensrommet ----------
  S.push({
    id: 'space', name: 'Verdensrommet', emoji: '🚀', bg: '#231a5c',
    items: [
      { draw(g) {
        D.sky(g, '#140f3a', '#3a2a7a');
        const r = D.rng(7);
        for (let i = 0; i < 60; i++) D.dot(g, r() * 400, r() * 240, r() * 1.4 + 0.6, 'rgba(255,255,255,' + (0.5 + r() * 0.5) + ')');
        g.fillStyle = '#c3bfd4'; g.beginPath(); g.moveTo(0, 262); g.quadraticCurveTo(110, 240, 220, 258); g.quadraticCurveTo(320, 272, 400, 250); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        D.ellipse(g, 40, 285, 16, 5, '#a29db6', 0, 1.5); D.ellipse(g, 370, 280, 12, 4, '#a29db6', 0, 1.5); D.ellipse(g, 260, 287, 10, 3.5, '#a29db6', 0, 1.5);
      } },
      { id: 'ring', hit: [300, 80, 58], say: 'Planeten har ingen ring! 🪐', draw(g, alt) {
        const ring = (a0, a1) => { g.beginPath(); g.ellipse(300, 80, 54, 13, -0.3, a0, a1); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffe08a'; g.stroke(); };
        if (!alt) ring(Math.PI, Math.PI * 2);
        D.circle(g, 300, 80, 30, '#ffb347');
        g.save(); g.beginPath(); g.arc(300, 80, 29, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#ff9124'; g.fillRect(260, 68, 80, 6); g.fillRect(260, 88, 80, 5); g.restore();
        if (!alt) ring(0, Math.PI);
      } },
      { id: 'planet', hit: [60, 55, 24], say: 'Planeten er blå!', draw(g, alt) {
        D.circle(g, 60, 55, 18, alt ? '#4dabf7' : '#ff6b6b');
        D.circle(g, 54, 50, 4, 'rgba(0,0,0,.15)', 0); D.circle(g, 66, 62, 3, 'rgba(0,0,0,.15)', 0);
      } },
      { id: 'comet', hit: [180, 32, 36], say: 'Kometen er borte! ☄️', draw(g, alt) {
        if (alt) return;
        D.poly(g, [194, 37, 150, 14, 202, 50], '#ffd96b', 1.5); D.poly(g, [196, 40, 164, 24, 200, 46], '#fff6a8', 0);
        D.circle(g, 198, 44, 8, '#fff6a8', 2);
      } },
      { id: 'flame', hit: [195, 202, 22], say: 'Raketten har ingen flamme! 🔥', draw(g, alt) {
        if (alt) return;
        D.poly(g, [183, 186, 195, 222, 207, 186], '#ff8a1c', 2);
        D.poly(g, [189, 186, 195, 206, 201, 186], '#ffe14d', 0);
      } },
      { draw(g) { // raketten
        D.poly(g, [177, 160, 163, 188, 179, 184], '#ff4d4d'); D.poly(g, [213, 160, 227, 188, 211, 184], '#ff4d4d');
        D.shape(g, '#f1f3f7', () => { g.moveTo(177, 186); g.lineTo(177, 130); g.quadraticCurveTo(177, 104, 195, 92); g.quadraticCurveTo(213, 104, 213, 130); g.lineTo(213, 186); g.closePath(); });
        D.shape(g, '#ff4d4d', () => { g.moveTo(181, 112); g.quadraticCurveTo(186, 98, 195, 92); g.quadraticCurveTo(204, 98, 209, 112); g.closePath(); });
        D.circle(g, 195, 136, 9, '#7fd3ff');
        D.rect(g, 191, 180, 8, 6, '#9aa3ad', 1, 1.5);
      } },
      { id: 'ufo', hit: [85, 140, 24], say: 'Romvesenet i UFO-en er borte! 🛸', draw(g, alt) {
        const x = 85, y = 152;
        if (!alt) { D.circle(g, x, y - 14, 8, '#7ed957', 1.8); D.dot(g, x - 3, y - 15, 1.7); D.dot(g, x + 3, y - 15, 1.7); }
        D.shape(g, 'rgba(190,240,255,.55)', () => g.arc(x, y - 6, 16, Math.PI, 0), 2);
        D.ellipse(g, x, y, 38, 11, '#a9b2c3');
        ['#ffd23f', '#ff6fa8', '#7fd3ff', '#ffd23f', '#ff6fa8'].forEach((c, i) => D.circle(g, x - 24 + i * 12, y + 2, 2.8, c, 1.2));
      } },
      { id: 'star', hit: [368, 172, 20], say: 'Det kom en stjerne til! ⭐', draw(g, alt) { if (alt) D.star(g, 368, 174, 13, '#ffe14d', 0, 2); } },
      { id: 'flag', hit: [268, 230, 36], say: 'Flagget er borte! 🚩', draw(g, alt) {
        if (alt) return;
        D.line(g, [255, 262, 255, 200], 3);
        D.rect(g, 255, 202, 30, 20, '#4dabf7', 2, 2);
        D.star(g, 270, 212, 6, '#fff', 0, 0);
      } },
      { id: 'astro', hit: [332, 236, 30], say: 'Astronauten er borte! 👩‍🚀', draw(g, alt) {
        if (alt) return;
        const x = 332, y = 240;
        D.rect(g, x - 20, y - 10, 10, 24, '#d0d5df', 3);
        D.rect(g, x - 9, y + 14, 8, 14, '#fff', 3); D.rect(g, x + 3, y + 14, 8, 14, '#fff', 3);
        D.rect(g, x - 13, y - 10, 26, 28, '#ffffff', 8);
        D.line(g, [x + 12, y - 2, x + 24, y - 14], 6); D.line(g, [x + 12, y - 2, x + 24, y - 14], 3, '#fff');
        D.circle(g, x, y - 20, 14, '#ffffff');
        D.ellipse(g, x + 2, y - 20, 9, 7, '#ff9f43');
        D.rect(g, x - 6, y - 2, 12, 7, '#4dabf7', 2, 1.5);
      } },
      { id: 'alien', hit: [80, 246, 26], say: 'Romvesenet har bare ett øye! 👽', draw(g, alt) {
        const x = 80, y = 248;
        D.line(g, [x - 6, y - 22, x - 10, y - 34], 2); D.line(g, [x + 6, y - 22, x + 10, y - 34], 2);
        D.circle(g, x - 10, y - 35, 3, '#ffd23f', 1.5); D.circle(g, x + 10, y - 35, 3, '#ffd23f', 1.5);
        D.shape(g, '#7ed957', () => { g.moveTo(x - 16, y + 14); g.quadraticCurveTo(x - 18, y - 24, x, y - 24); g.quadraticCurveTo(x + 18, y - 24, x + 16, y + 14); g.closePath(); });
        if (alt) D.eye(g, x, y - 8, 7);
        else { D.eye(g, x - 6, y - 8, 4.5); D.eye(g, x + 6, y - 8, 4.5); }
        D.smile(g, x, y + 1, 5, 2);
      } },
      { id: 'crater', hit: [168, 280, 20], say: 'Et krater er borte!', draw(g, alt) { if (!alt) { D.ellipse(g, 168, 280, 20, 7, '#9b96b0', 0, 2); D.ellipse(g, 168, 282, 14, 4, '#8a849f', 0, 0); } } },
    ],
  });

  // ---------- 4. Bursdag ----------
  S.push({
    id: 'party', name: 'Bursdag', emoji: '🎂', bg: '#ffe9c7',
    items: [
      { draw(g) {
        g.fillStyle = '#ffe9c7'; g.fillRect(0, 0, 400, 300);
        for (let x = 0; x < 400; x += 32) for (let y = 0; y < 230; y += 32) D.dot(g, x + ((y / 32) % 2) * 16 + 8, y + 10, 3, '#ffd59a');
        g.fillStyle = '#d9a066'; g.fillRect(0, 228, 400, 72);
        g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let y = 246; y < 300; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(400, y); g.stroke(); }
        g.fillStyle = '#fff'; g.fillRect(0, 224, 400, 6);
        D.line(g, [120, 10, 260, 22, 400, 10], 2);
        ['#ff5a5a', '#ffd23f', '#4dabf7', '#7ed957', '#ff7aa8', '#ffd23f', '#4dabf7', '#ff5a5a'].forEach((c, i) => {
          const x = 132 + i * 34, y = 10 + (x < 260 ? (x - 120) / 140 * 12 : (400 - x) / 140 * 12);
          D.poly(g, [x - 9, y, x + 9, y, x, y + 16], c, 1.8);
        });
        // vindu med sol
        D.rect(g, 36, 46, 68, 78, '#bfe8ff', 3);
        D.sun(g, 82, 70, 9); D.cloud(g, 58, 100, 0.55);
        D.line(g, [70, 46, 70, 124], 3); D.line(g, [36, 85, 104, 85], 3);
        // bord
        D.rect(g, 140, 178, 10, 56, '#a4642f', 2); D.rect(g, 290, 178, 10, 56, '#a4642f', 2);
        D.rect(g, 124, 170, 192, 12, '#c47c3e', 4);
        D.line(g, [25, 160, 45, 230], 1.5); D.line(g, [55, 145, 45, 230], 1.5);
        D.ellipse(g, 25, 145, 14, 17, '#ffd23f'); D.ellipse(g, 55, 128, 14, 17, '#4dabf7');
      } },
      { id: 'balloon', hit: [86, 148, 22], say: 'Ballongen er rød! 🎈', draw(g, alt) { D.line(g, [86, 162, 45, 230], 1.5); D.ellipse(g, 86, 146, 14, 17, alt ? '#ff4d4d' : '#7ed957'); } },
      { id: 'curtain', hit: [70, 85, 60], say: 'Gardinene er blå!', draw(g, alt) {
        const c = alt ? '#7ac8ff' : '#ff7aa8';
        D.shape(g, c, () => { g.moveTo(30, 40); g.lineTo(52, 40); g.quadraticCurveTo(40, 80, 50, 130); g.lineTo(30, 130); g.closePath(); });
        D.shape(g, c, () => { g.moveTo(110, 40); g.lineTo(88, 40); g.quadraticCurveTo(100, 80, 90, 130); g.lineTo(110, 130); g.closePath(); });
        D.rect(g, 24, 36, 92, 6, '#a4642f', 3, 2);
      } },
      { id: 'clock', hit: [200, 62, 26], say: 'Klokka viser et annet tall! 🕒', draw(g, alt) {
        D.circle(g, 200, 62, 20, '#fff', 3);
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; D.dot(g, 200 + Math.cos(a) * 15, 62 + Math.sin(a) * 15, 1.4); }
        D.line(g, [200, 62, 200, 48], 2.5);
        if (alt) D.line(g, [200, 62, 190, 62], 3.5); else D.line(g, [200, 62, 210, 62], 3.5);
        D.dot(g, 200, 62, 2.5);
      } },
      { id: 'picture', hit: [320, 75, 30], say: 'Bildet har en stjerne i stedet for et hjerte!', draw(g, alt) {
        D.rect(g, 296, 52, 48, 46, '#c58b4e', 3, 2.5); D.rect(g, 302, 58, 36, 34, '#fff7e6', 1, 1.5);
        if (alt) D.star(g, 320, 76, 12, '#ffd23f', 0, 2); else D.heart(g, 320, 76, 10, '#ff5a7a');
      } },
      { id: 'cake', hit: [220, 128, 26], say: 'Kaka har bare to lys! 🕯️', draw(g, alt) {
        D.rect(g, 193, 136, 54, 34, '#ff9ec2', 4);
        D.shape(g, '#fff', () => { g.moveTo(193, 140); g.lineTo(247, 140); g.lineTo(247, 146); for (let x = 247; x > 193; x -= 9) g.quadraticCurveTo(x - 4.5, 154, x - 9, 146); g.closePath(); }, 2);
        D.dot(g, 205, 160, 2.5, '#ff5a5a'); D.dot(g, 220, 162, 2.5, '#4dabf7'); D.dot(g, 235, 160, 2.5, '#ffd23f');
        (alt ? [207, 233] : [205, 220, 235]).forEach((x, i) => {
          D.rect(g, x - 3, 118, 6, 20, ['#4dabf7', '#ff5a5a', '#7ed957'][i], 2, 1.8);
          D.shape(g, '#ffb020', () => { g.moveTo(x, 104); g.quadraticCurveTo(x + 6, 113, x, 116); g.quadraticCurveTo(x - 6, 113, x, 104); }, 1.5);
        });
      } },
      { id: 'cup', hit: [156, 158, 18], say: 'Koppen er borte! ☕', draw(g, alt) {
        if (alt) return;
        g.beginPath(); g.arc(167, 160, 6, -Math.PI / 2, Math.PI / 2); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#4dabf7'; g.stroke();
        D.rect(g, 145, 148, 20, 22, '#4dabf7', 3);
      } },
      { id: 'rug', hit: [190, 284, 50], say: 'Teppet har fått en annen farge!', draw(g, alt) {
        D.ellipse(g, 190, 284, 50, 11, alt ? '#9b6bff' : '#ff9f1c');
        D.ellipse(g, 190, 284, 34, 6, 'rgba(255,255,255,.35)', 0, 0);
      } },
      { id: 'hat', hit: [121, 212, 20], say: 'Hunden har ingen hatt! 🥳', draw(g, alt) {
        // hunden
        const x = 96, y = 258;
        D.rect(g, x - 22, y + 4, 9, 18, '#c98b4f', 4); D.rect(g, x + 10, y + 4, 9, 18, '#c98b4f', 4);
        D.line(g, [x - 26, y - 6, x - 38, y - 18], 4);
        D.ellipse(g, x - 2, y, 28, 16, '#c98b4f');
        D.ellipse(g, x + 22, y - 18, 16, 15, '#c98b4f');
        D.ellipse(g, x + 10, y - 16, 6, 12, '#8d5a2b', 0.3); D.ellipse(g, x + 35, y - 16, 6, 12, '#8d5a2b', -0.3);
        D.dot(g, x + 17, y - 21, 2.4); D.dot(g, x + 28, y - 21, 2.4); D.dot(g, x + 23, y - 13, 3.2);
        if (!alt) {
          D.poly(g, [x + 13, y - 30, x + 33, y - 30, x + 25, y - 58], '#ff5a7a', 2);
          D.line(g, [x + 17, y - 38, x + 29, y - 40], 3, '#ffd23f'); D.line(g, [x + 20, y - 47, x + 27, y - 48], 3, '#ffd23f');
          D.circle(g, x + 25, y - 59, 4, '#ffd23f', 1.5);
        }
      } },
      { id: 'cat', hit: [255, 250, 26], say: 'Katten er borte! 🐱', draw(g, alt) {
        if (alt) return;
        const x = 255, y = 260;
        D.shape(g, null, () => { g.moveTo(x + 14, y + 10); g.quadraticCurveTo(x + 34, y + 8, x + 30, y - 14); }, 4);
        D.ellipse(g, x, y + 2, 16, 18, '#9aa0ad');
        D.poly(g, [x - 13, y - 24, x - 11, y - 38, x - 2, y - 28], '#9aa0ad', 2);
        D.poly(g, [x + 13, y - 24, x + 11, y - 38, x + 2, y - 28], '#9aa0ad', 2);
        D.circle(g, x, y - 20, 13, '#9aa0ad');
        D.dot(g, x - 5, y - 22, 2.2); D.dot(g, x + 5, y - 22, 2.2); D.dot(g, x, y - 17, 1.8, '#ff7aa8');
      } },
      { id: 'present', hit: [345, 248, 30], say: 'Sløyfa er gul! 🎁', draw(g, alt) {
        const c = alt ? '#ffd23f' : '#ff5a5a';
        D.rect(g, 320, 236, 50, 40, '#7ed957', 3);
        g.fillStyle = c; g.fillRect(341, 237, 8, 38); g.fillRect(321, 251, 48, 8);
        D.rect(g, 320, 236, 50, 40, null, 3);
        D.ellipse(g, 336, 230, 10, 6, c, 0.4); D.ellipse(g, 354, 230, 10, 6, c, -0.4); D.circle(g, 345, 233, 4, c, 2);
      } },
    ],
  });

  // ---------- 5. Skogen ----------
  S.push({
    id: 'forest', name: 'Skogen', emoji: '🦊', bg: '#bfe8ff',
    items: [
      { draw(g) {
        D.sky(g, '#9edbff', '#e3f6ff', 190);
        g.fillStyle = '#a5d98a'; g.beginPath(); g.ellipse(250, 195, 220, 45, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#7cc456'; g.beginPath(); g.moveTo(0, 185); g.quadraticCurveTo(200, 172, 400, 190); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        D.sun(g, 40, 38, 18);
        // gran
        D.rect(g, 199, 150, 10, 30, '#8a5a2b', 2);
        D.poly(g, [178, 156, 230, 156, 204, 120], '#2f8f4e'); D.poly(g, [184, 134, 224, 134, 204, 104], '#2f8f4e'); D.poly(g, [190, 112, 218, 112, 204, 88], '#2f8f4e');
        // dam
        D.ellipse(g, 112, 212, 48, 14, '#5cc2f2');
        // stor eik
        D.rect(g, 330, 105, 32, 100, '#9a6334', 4);
        D.circle(g, 312, 80, 30, '#4caf50'); D.circle(g, 378, 78, 30, '#4caf50'); D.circle(g, 346, 58, 40, '#4caf50');
        D.ellipse(g, 346, 150, 18, 25, '#4a2e17', 0, 2);
        D.flower(g, 22, 222, '#ff6fa8'); D.flower(g, 384, 240, '#ffd23f'); D.flower(g, 200, 278, '#ff6fa8');
        D.rect(g, 92, 262, 6, 10, '#fff2dc', 2, 1.5); D.shape(g, '#e84a4a', () => g.arc(95, 263, 8, Math.PI, 0), 1.5);
      } },
      { id: 'cloud', hit: [140, 45, 32], say: 'En sky er borte! ☁️', draw(g, alt) { if (!alt) D.cloud(g, 140, 48, 1); } },
      { id: 'owl', hit: [346, 150, 38], say: 'Ugla sover! 🦉', draw(g, alt) {
        g.translate(346, 150); g.scale(1.45, 1.45); g.translate(-346, -150);
        D.ellipse(g, 346, 152, 10, 12, '#b07a45', 0, 2);
        D.poly(g, [337, 143, 338, 134, 343, 141], '#b07a45', 1.5); D.poly(g, [355, 143, 354, 134, 349, 141], '#b07a45', 1.5);
        if (alt) { D.closedEye(g, 342, 145, 3.5); D.closedEye(g, 350, 145, 3.5); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('z', 357, 136); g.font = 'bold 7px sans-serif'; g.fillText('z', 362, 129); }
        else { D.circle(g, 342, 147, 4, '#fff', 1.5); D.circle(g, 350, 147, 4, '#fff', 1.5); D.dot(g, 342, 147, 2); D.dot(g, 350, 147, 2); }
        D.poly(g, [344, 151, 348, 151, 346, 155], '#ffb020', 1);
      } },
      { id: 'duck', hit: [110, 200, 20], say: 'Anda er borte! 🦆', draw(g, alt) {
        if (alt) return;
        D.ellipse(g, 106, 206, 15, 9, '#ffe14d');
        D.circle(g, 118, 194, 7, '#ffe14d');
        D.poly(g, [124, 193, 132, 195, 124, 198], '#ff9f1c', 1.5);
        D.dot(g, 120, 192, 1.6);
      } },
      { id: 'butterfly', hit: [278, 115, 22], say: 'Sommerfuglen er gul! 🦋', draw(g, alt) {
        const c = alt ? '#ffd23f' : '#ff8fd0', x = 278, y = 115;
        D.ellipse(g, x - 9, y - 6, 9, 11, c, -0.4); D.ellipse(g, x + 9, y - 6, 9, 11, c, 0.4);
        D.ellipse(g, x - 7, y + 8, 6, 7, c, 0.3); D.ellipse(g, x + 7, y + 8, 6, 7, c, -0.3);
        D.ellipse(g, x, y, 2.5, 11, INK, 0, 0);
        D.line(g, [x, y - 10, x - 5, y - 18], 1.5); D.line(g, [x, y - 10, x + 5, y - 18], 1.5);
      } },
      { id: 'mushroom', hit: [58, 258, 22], say: 'Soppen er blå! 🍄', draw(g, alt) {
        D.rect(g, 52, 255, 12, 18, '#fff2dc', 4);
        D.shape(g, alt ? '#4d8dff' : '#e84a4a', () => { g.moveTo(38, 258); g.quadraticCurveTo(40, 236, 58, 235); g.quadraticCurveTo(76, 236, 78, 258); g.closePath(); });
        D.dot(g, 50, 247, 3, '#fff'); D.dot(g, 62, 242, 2.6, '#fff'); D.dot(g, 68, 252, 2.4, '#fff');
      } },
      { id: 'rabbit', hit: [150, 250, 28], say: 'Haren er borte! 🐰', draw(g, alt) {
        if (alt) return;
        const x = 150, y = 262;
        D.circle(g, x - 16, y + 6, 6, '#fff', 1.5);
        D.ellipse(g, x, y, 16, 14, '#e6e1ea');
        D.ellipse(g, x - 4, y - 34, 4.5, 13, '#e6e1ea', -0.15); D.ellipse(g, x + 6, y - 34, 4.5, 13, '#e6e1ea', 0.15);
        D.circle(g, x + 2, y - 15, 11, '#e6e1ea');
        D.dot(g, x - 2, y - 17, 2); D.dot(g, x + 6, y - 17, 2); D.dot(g, x + 2, y - 12, 1.8, '#ff7aa8');
      } },
      { id: 'tail', hit: [222, 246, 22], say: 'Reven har ingen hale! 🦊', draw(g, alt) {
        const x = 262, y = 252;
        if (!alt) {
          D.shape(g, '#ff8a3d', () => { g.moveTo(x - 22, y + 2); g.quadraticCurveTo(x - 52, y + 6, x - 46, y - 18); g.quadraticCurveTo(x - 36, y - 10, x - 22, y - 6); g.closePath(); });
          D.shape(g, '#fff', () => { g.moveTo(x - 46, y - 18); g.quadraticCurveTo(x - 50, y - 6, x - 44, y - 2); g.quadraticCurveTo(x - 40, y - 12, x - 46, y - 18); }, 1.5);
        }
        D.rect(g, x - 16, y + 6, 8, 16, '#ff8a3d', 3); D.rect(g, x + 10, y + 6, 8, 16, '#ff8a3d', 3);
        D.ellipse(g, x, y, 26, 14, '#ff8a3d');
        D.poly(g, [x + 18, y - 22, x + 20, y - 38, x + 28, y - 26], '#ff8a3d', 2);
        D.poly(g, [x + 32, y - 26, x + 40, y - 38, x + 40, y - 22], '#ff8a3d', 2);
        D.shape(g, '#ff8a3d', () => { g.moveTo(x + 16, y - 20); g.quadraticCurveTo(x + 30, y - 32, x + 42, y - 20); g.lineTo(x + 52, y - 8); g.lineTo(x + 30, y - 2); g.closePath(); });
        D.shape(g, '#fff', () => { g.moveTo(x + 30, y - 8); g.lineTo(x + 52, y - 8); g.lineTo(x + 32, y - 1); g.closePath(); }, 1.5);
        D.dot(g, x + 52, y - 8, 2.5); D.dot(g, x + 28, y - 18, 2.2); D.dot(g, x + 38, y - 18, 2.2);
      } },
      { id: 'hedgehog', hit: [330, 268, 24], say: 'Pinnsvinet er borte! 🦔', draw(g, alt) {
        if (alt) return;
        const x = 330, y = 276;
        const pts = [];
        for (let i = 0; i <= 10; i++) { const a = Math.PI + i * Math.PI / 10, r = i % 2 ? 26 : 18; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); }
        D.poly(g, pts, '#7a5434', 2);
        D.shape(g, '#e8c9a0', () => { g.moveTo(x + 10, y); g.quadraticCurveTo(x + 16, y - 14, x + 30, y - 2); g.closePath(); }, 2);
        D.dot(g, x + 30, y - 2, 2.4); D.dot(g, x + 19, y - 7, 1.8);
      } },
      { id: 'extraFlower', hit: [242, 196, 18], say: 'Det kom en blomst til! 🌸', draw(g, alt) { if (alt) D.flower(g, 242, 192, '#b06bff', 1.1); } },
    ],
  });

  // ---------- 6. Vinter ----------
  S.push({
    id: 'winter', name: 'Vinter', emoji: '⛄', bg: '#cfe9ff',
    items: [
      { draw(g) {
        D.sky(g, '#a9d8ff', '#eaf6ff', 210);
        g.fillStyle = '#e4f1fb'; g.beginPath(); g.ellipse(90, 200, 160, 40, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 205); g.quadraticCurveTo(200, 188, 400, 202); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
        const r = D.rng(3);
        for (let i = 0; i < 40; i++) D.dot(g, r() * 400, r() * 190, 1.5 + r() * 1.5, 'rgba(255,255,255,.9)');
        // gran med snø
        const tree = (x, y, k) => {
          D.rect(g, x - 5 * k, y + 40 * k, 10 * k, 18 * k, '#8a5a2b', 2);
          [[0, 46, 32], [-22, 34, 26], [-42, 22, 20]].forEach(([dy, w, h]) => D.poly(g, [x - w * k / 2 * 1.3, y + (dy + 42) * k, x + w * k / 2 * 1.3, y + (dy + 42) * k, x, y + (dy + 42 - h * 1.4) * k], '#2f8f4e'));
          D.poly(g, [x - 10 * k, y - 18 * k, x + 10 * k, y - 18 * k, x, y - 30 * k], '#fff', 1.5);
        };
        tree(30, 160, 1); tree(210, 150, 0.9);
        // huset
        D.rect(g, 318, 96, 14, 30, '#b8322a', 1);
        D.rect(g, 255, 140, 92, 62, '#e98b4a', 2);
        D.poly(g, [246, 144, 300, 104, 356, 144], '#9c4a2a');
        D.shape(g, '#fff', () => { g.moveTo(244, 146); g.lineTo(300, 102); g.lineTo(358, 146); g.quadraticCurveTo(300, 132, 244, 146); g.closePath(); }, 2);
        D.rect(g, 312, 168, 22, 34, '#7a3f22', 3);
        D.dot(g, 329, 186, 2, '#ffd23f');
      } },
      { id: 'smoke', hit: [338, 78, 22], say: 'Det kommer ingen røyk fra pipa!', draw(g, alt) {
        if (alt) return;
        D.circle(g, 326, 88, 6, '#eef2f7', 1.8); D.circle(g, 334, 76, 8, '#eef2f7', 1.8); D.circle(g, 346, 62, 10, '#eef2f7', 1.8);
      } },
      { id: 'window', hit: [279, 167, 17], say: 'Lyset i vinduet er slukket!', draw(g, alt) {
        D.rect(g, 266, 156, 26, 22, alt ? '#4a5a7a' : '#ffe066', 2);
        D.line(g, [279, 156, 279, 178], 2); D.line(g, [266, 167, 292, 167], 2);
      } },
      { id: 'icicles', hit: [300, 150, 14], say: 'Istappene er borte!', draw(g, alt) {
        if (alt) return;
        [288, 298, 308].forEach((x, i) => D.poly(g, [x - 3, 143, x + 3, 143, x, 152 + (i % 2) * 6], '#bfe8ff', 1.5));
      } },
      { id: 'treestar', hit: [210, 116, 16], say: 'Stjerna på toppen av treet er borte! ⭐', draw(g, alt) { if (!alt) D.star(g, 210, 116, 9, '#ffd23f', 0, 2); } },
      { id: 'flake', hit: [150, 50, 22], say: 'Snøkrystallen er borte! ❄️', draw(g, alt) {
        if (alt) return;
        for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; D.line(g, [150 - Math.cos(a) * 15, 50 - Math.sin(a) * 15, 150 + Math.cos(a) * 15, 50 + Math.sin(a) * 15], 5); D.line(g, [150 - Math.cos(a) * 15, 50 - Math.sin(a) * 15, 150 + Math.cos(a) * 15, 50 + Math.sin(a) * 15], 2.5, '#fff'); }
      } },
      { id: 'buttons', hit: [120, 214, 22], say: 'Snømannen har ingen knapper!', draw(g, alt) {
        D.line(g, [104, 196, 80, 180, 74, 172], 3, '#7a4a25'); D.line(g, [136, 196, 160, 182, 166, 172], 3, '#7a4a25');
        D.circle(g, 120, 245, 28, '#fff'); D.circle(g, 120, 203, 21, '#fff'); D.circle(g, 120, 168, 16, '#fff');
        if (!alt) { D.dot(g, 120, 196, 3); D.dot(g, 120, 208, 3); D.dot(g, 120, 236, 3.5); }
        D.dot(g, 114, 164, 2.4); D.dot(g, 126, 164, 2.4);
        D.poly(g, [119, 169, 121, 174, 136, 172], '#ff8a1c', 1.5);
        D.smile(g, 120, 170, 7, 1.8);
        D.rect(g, 102, 182, 36, 7, '#ff5a5a', 3, 2);
      } },
      { id: 'hat', hit: [120, 144, 18], say: 'Snømannen har rød hatt! 🎩', draw(g, alt) {
        const c = alt ? '#ff3b3b' : '#2b2b3a';
        D.rect(g, 104, 152, 32, 5, c, 2, 2); D.rect(g, 109, 132, 22, 21, c, 2, 2);
      } },
      { id: 'sled', hit: [212, 262, 26], say: 'Kjelken er blå! 🛷', draw(g, alt) {
        const c = alt ? '#4d8dff' : '#ff4d4d';
        D.line(g, [190, 274, 238, 274, 244, 266], 3);
        D.line(g, [198, 266, 198, 274], 3); D.line(g, [228, 266, 228, 274], 3);
        D.rect(g, 188, 254, 50, 12, c, 4);
        D.line(g, [190, 260, 176, 250, 172, 244], 2);
      } },
      { id: 'penguin', hit: [368, 248, 24], say: 'Pingvinen er borte! 🐧', draw(g, alt) {
        if (alt) return;
        const x = 368, y = 252;
        D.ellipse(g, x - 6, y + 20, 7, 3.5, '#ff9f1c', 0, 1.5); D.ellipse(g, x + 6, y + 20, 7, 3.5, '#ff9f1c', 0, 1.5);
        D.ellipse(g, x, y, 15, 20, '#2b2b3a');
        D.ellipse(g, x, y + 4, 10, 14, '#fff', 0, 0);
        D.circle(g, x - 4, y - 10, 3.2, '#fff', 0); D.circle(g, x + 4, y - 10, 3.2, '#fff', 0);
        D.dot(g, x - 4, y - 10, 1.6); D.dot(g, x + 4, y - 10, 1.6);
        D.poly(g, [x - 3, y - 5, x + 3, y - 5, x, y], '#ff9f1c', 1);
      } },
    ],
  });

  FF.SCENES = S;
})();
