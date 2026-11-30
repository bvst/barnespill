// Figurbibliotek for de genererte bildene. Hver figur tegnes rundt (0, 0) og holder seg innenfor radius r.
//   name/indef/g: navn i bestemt form, ubestemt form og kjønn (m/f/n) – brukes i tekstene.
//   cols: farger figuren kan ha (fra FF.COLORS). Uten cols kan den ikke bytte farge.
//   detail: tekst når draw(g, c, true) tegner en liten forandring.
//   flip: figuren kan snu seg. max: hvor mange som kan være i samme bilde.
(function () {
  const D = FF.D, INK = FF.INK;

  FF.COLORS = {
    red: { c: '#ff4d4d', m: 'rød', n: 'rødt' },
    blue: { c: '#4d8dff', m: 'blå', n: 'blått' },
    green: { c: '#5fd068', m: 'grønn', n: 'grønt' },
    yellow: { c: '#ffd23f', m: 'gul', n: 'gult' },
    purple: { c: '#b07bff', m: 'lilla', n: 'lilla' },
    orange: { c: '#ff9f1c', m: 'oransje', n: 'oransje' },
    pink: { c: '#ff8fc8', m: 'rosa', n: 'rosa' },
    brown: { c: '#b07a45', m: 'brun', n: 'brunt' },
    grey: { c: '#9aa0ad', m: 'grå', n: 'grått' },
    white: { c: '#f4f1ea', m: 'hvit', n: 'hvitt' },
  };
  // farger som ligner for mye på hverandre til å være en tydelig feil
  FF.NEAR = { red: ['orange', 'pink'], orange: ['red', 'yellow', 'brown'], yellow: ['orange', 'white'], pink: ['red', 'purple'], purple: ['pink', 'blue'], blue: ['purple'], brown: ['orange', 'grey'], grey: ['white', 'brown'], white: ['grey', 'yellow'], green: [] };

  const O = {};
  const tr = (g, x, y) => g.translate(-x, -y);
  const ALL = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink'];

  // ---------- i lufta ----------
  O.sun = { name: 'sola', indef: 'en sol', g: 'f', r: 32, max: 1, detail: 'Sola har solbriller! 😎', draw(g, c, v) {
    D.sun(g, 0, 0, 20);
    if (v) { D.rect(g, -16, -8, 14, 9, INK, 4, 0); D.rect(g, 2, -8, 14, 9, INK, 4, 0); D.line(g, [-3, -5, 3, -5], 2.5); }
    else { D.dot(g, -7, -4, 2.6); D.dot(g, 7, -4, 2.6); }
    D.smile(g, 0, 2, 8);
  } };
  O.cloud = { name: 'skya', indef: 'en sky', g: 'f', r: 34, max: 3, flip: true, draw(g) { D.cloud(g, 0, 0, 1); } };
  O.bird = { name: 'fuglen', indef: 'en fugl', g: 'm', r: 15, max: 3, draw(g) { D.bird(g, 0, 3, 1.1); } };
  O.butterfly = { name: 'sommerfuglen', indef: 'en sommerfugl', g: 'm', r: 20, max: 2, cols: ['pink', 'yellow', 'blue', 'purple'], draw(g, c) {
    D.ellipse(g, -9, -6, 9, 11, c, -0.4); D.ellipse(g, 9, -6, 9, 11, c, 0.4);
    D.ellipse(g, -7, 8, 6, 7, c, 0.3); D.ellipse(g, 7, 8, 6, 7, c, -0.3);
    D.ellipse(g, 0, 0, 2.5, 11, INK, 0, 0);
    D.line(g, [0, -10, -5, -17], 1.5); D.line(g, [0, -10, 5, -17], 1.5);
  } };
  O.balloon = { name: 'ballongen', indef: 'en ballong', g: 'm', r: 26, max: 3, cols: ['red', 'blue', 'green', 'yellow', 'purple'], draw(g, c) {
    D.line(g, [0, 8, -3, 18, 2, 24], 1.5);
    D.ellipse(g, 0, -9, 13, 16, c);
    D.poly(g, [-3, 9, 3, 9, 0, 5], c, 1.5);
    D.ellipse(g, -5, -14, 3, 5, 'rgba(255,255,255,.6)', -0.3, 0);
  } };
  O.kite = { name: 'dragen', indef: 'en drage', g: 'm', r: 28, max: 1, flip: true, cols: ['red', 'blue', 'green', 'yellow', 'purple'], draw(g, c) {
    g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(10, 18, 4, 24); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    D.poly(g, [0, 14, 6, 17, 0, 20], '#ff4d4d', 1.2); D.poly(g, [4, 22, 10, 24, 4, 27], '#ffd23f', 1.2);
    D.poly(g, [0, -24, 15, -6, 0, 14, -15, -6], c);
    D.line(g, [0, -24, 0, 14], 1.5); D.line(g, [-15, -6, 15, -6], 1.5);
  } };
  O.planet = { name: 'planeten', indef: 'en planet', g: 'm', r: 20, max: 2, cols: ['red', 'blue', 'green', 'purple', 'orange'], draw(g, c) {
    D.circle(g, 0, 0, 17, c);
    D.circle(g, -6, -5, 4, 'rgba(0,0,0,.15)', 0); D.circle(g, 6, 7, 3, 'rgba(0,0,0,.15)', 0);
  } };
  O.saturn = { name: 'planeten', indef: 'en planet', g: 'm', r: 40, max: 1, cols: ['orange', 'blue', 'green', 'pink'], detail: 'Planeten har ingen ring! 🪐', draw(g, c, v) {
    const ring = (a0, a1) => { g.beginPath(); g.ellipse(0, 0, 38, 9, -0.3, a0, a1); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#ffe08a'; g.stroke(); };
    if (!v) ring(Math.PI, Math.PI * 2);
    D.circle(g, 0, 0, 20, c);
    g.save(); g.beginPath(); g.arc(0, 0, 19, 0, 7); g.clip(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-22, -8, 44, 5); g.fillRect(-22, 6, 44, 4); g.restore();
    if (!v) ring(0, Math.PI);
  } };
  O.rocket = { k: 0.7, name: 'raketten', indef: 'en rakett', g: 'm', r: 42, max: 1, cols: ['red', 'blue', 'green', 'purple'], detail: 'Raketten har ingen flamme! 🔥', draw(g, c, v) {
    tr(g, 195, 150);
    if (!v) { D.poly(g, [183, 186, 195, 214, 207, 186], '#ff8a1c', 2); D.poly(g, [189, 186, 195, 202, 201, 186], '#ffe14d', 0); }
    D.poly(g, [177, 160, 165, 188, 179, 184], c); D.poly(g, [213, 160, 225, 188, 211, 184], c);
    D.shape(g, '#f1f3f7', () => { g.moveTo(177, 186); g.lineTo(177, 130); g.quadraticCurveTo(177, 106, 195, 96); g.quadraticCurveTo(213, 106, 213, 130); g.lineTo(213, 186); g.closePath(); });
    D.shape(g, c, () => { g.moveTo(181, 114); g.quadraticCurveTo(186, 102, 195, 96); g.quadraticCurveTo(204, 102, 209, 114); g.closePath(); });
    D.circle(g, 195, 138, 9, '#7fd3ff');
  } };
  O.ufo = { name: 'UFO-en', indef: 'en UFO', g: 'm', r: 38, max: 1, cols: ['grey', 'purple', 'orange', 'green'], detail: 'Romvesenet i UFO-en er borte! 🛸', draw(g, c, v) {
    if (!v) { D.circle(g, 0, -15, 10, '#7ed957', 1.8); D.dot(g, -4, -16, 2); D.dot(g, 4, -16, 2); }
    D.shape(g, 'rgba(190,240,255,.55)', () => g.arc(0, -6, 19, Math.PI, 0), 2);
    D.ellipse(g, 0, 0, 36, 11, c);
    ['#ffd23f', '#ff6fa8', '#7fd3ff', '#ffd23f', '#ff6fa8'].forEach((cc, i) => D.circle(g, -24 + i * 12, 2, 2.8, cc, 1.2));
  } };
  O.comet = { name: 'kometen', indef: 'en komet', g: 'm', r: 28, max: 1, flip: true, draw(g) {
    D.poly(g, [8, -6, -26, -24, 14, 6], '#ffd96b', 1.5); D.poly(g, [10, -3, -14, -16, 14, 3], '#fff6a8', 0);
    D.circle(g, 12, 2, 8, '#fff6a8', 2);
  } };
  O.star = { name: 'stjerna', indef: 'en stjerne', g: 'f', r: 16, max: 3, cols: ['yellow', 'pink', 'blue', 'green'], draw(g, c) { D.star(g, 0, 0, 14, c, 0, 2); } };
  O.moon = { name: 'månen', indef: 'en måne', g: 'm', r: 24, max: 1, detail: 'Månen sover! 😴', draw(g, c, v) {
    D.circle(g, 0, 0, 20, '#fff3b0');
    D.circle(g, 8, 8, 4, 'rgba(0,0,0,.08)', 0); D.circle(g, -9, 9, 3, 'rgba(0,0,0,.08)', 0);
    if (v) { D.closedEye(g, -7, -3, 4); D.closedEye(g, 7, -3, 4); } else { D.dot(g, -7, -3, 2.5); D.dot(g, 7, -3, 2.5); }
    D.smile(g, 0, 3, 7);
  } };
  O.snowflake = { name: 'snøkrystallen', indef: 'en snøkrystall', g: 'm', r: 18, max: 3, draw(g) {
    const arms = [];
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3, cx = Math.cos(a), cy = Math.sin(a);
      arms.push([0, 0, cx * 16, cy * 16], [cx * 9, cy * 9, cx * 9 + Math.cos(a + 0.8) * 6, cy * 9 + Math.sin(a + 0.8) * 6], [cx * 9, cy * 9, cx * 9 + Math.cos(a - 0.8) * 6, cy * 9 + Math.sin(a - 0.8) * 6]); }
    arms.forEach((l) => D.line(g, l, 5)); arms.forEach((l) => D.line(g, l, 2.5, '#bfe6ff'));
    D.circle(g, 0, 0, 3.5, '#fff', 2);
  } };
  O.bee = { name: 'bia', indef: 'en bie', g: 'f', r: 17, max: 2, flip: true, draw(g) {
    D.ellipse(g, -3, -10, 6, 8, 'rgba(255,255,255,.8)', -0.4, 1.5); D.ellipse(g, 5, -10, 6, 8, 'rgba(255,255,255,.8)', 0.4, 1.5);
    D.ellipse(g, 0, 2, 13, 9, '#ffd23f');
    g.save(); g.beginPath(); g.ellipse(0, 2, 12, 8, 0, 0, 7); g.clip(); g.fillStyle = INK; g.fillRect(-4, -8, 4, 20); g.fillRect(4, -8, 4, 20); g.restore();
    D.dot(g, -8, 0, 1.8); D.line(g, [13, 2, 16, 2], 2);
  } };

  // ---------- i vannet ----------
  O.fish = { name: 'fisken', indef: 'en fisk', g: 'm', r: 30, max: 3, flip: true, cols: ['orange', 'yellow', 'green', 'pink', 'purple', 'blue'], detail: 'Fisken har fått striper!', draw(g, c, v) {
    D.poly(g, [-18, 0, -34, -12, -34, 12], c);
    D.ellipse(g, 2, 0, 24, 15, c);
    if (v) { g.save(); g.beginPath(); g.ellipse(2, 0, 23, 14, 0, 0, 7); g.clip(); g.fillStyle = 'rgba(43,33,64,.55)'; g.fillRect(-10, -16, 6, 32); g.fillRect(2, -16, 6, 32); g.restore(); }
    D.poly(g, [-2, -14, 8, -23, 12, -12], c, 2);
    D.eye(g, 14, -4, 4.5); D.smile(g, 18, 2, 4, 1.8);
  } };
  O.octopus = { k: 0.8, name: 'blekkspruten', indef: 'en blekksprut', g: 'm', r: 42, max: 1, cols: ['pink', 'purple', 'orange', 'green'], draw(g, c) {
    tr(g, 335, 228);
    for (let i = 0; i < 5; i++) {
      const sx = 313 + i * 11;
      g.beginPath(); g.moveTo(sx, 227); g.quadraticCurveTo(sx - 10, 245, sx + (i - 2) * 4, 262);
      g.lineCap = 'round'; g.lineWidth = 10; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = c; g.stroke();
    }
    D.ellipse(g, 335, 215, 28, 25, c);
    D.eye(g, 326, 217, 6); D.eye(g, 344, 217, 6); D.smile(g, 335, 225, 5, 2);
  } };
  O.jelly = { name: 'maneten', indef: 'en manet', g: 'm', r: 26, max: 2, cols: ['pink', 'purple', 'blue'], draw(g, c) {
    for (let i = 0; i < 4; i++) { const x = -12 + i * 8; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x - 6, 10, x, 16); g.quadraticCurveTo(x + 6, 21, x, 24); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
    D.shape(g, c, () => { g.moveTo(-20, 2); g.quadraticCurveTo(-20, -22, 0, -22); g.quadraticCurveTo(20, -22, 20, 2); g.closePath(); });
    D.dot(g, -6, -8, 2.2); D.dot(g, 6, -8, 2.2); D.smile(g, 0, -5, 4, 1.6);
  } };
  O.turtle = { name: 'skilpadda', indef: 'en skilpadde', g: 'f', r: 32, max: 1, flip: true, cols: ['green', 'orange', 'blue'], draw(g, c) {
    D.ellipse(g, -18, 10, 7, 4, '#a5d98a', 0.5); D.ellipse(g, 14, 12, 7, 4, '#a5d98a', -0.5);
    D.circle(g, 26, 0, 8, '#a5d98a'); D.dot(g, 29, -2, 1.8);
    D.shape(g, c, () => { g.moveTo(-24, 8); g.quadraticCurveTo(-22, -20, 0, -20); g.quadraticCurveTo(22, -20, 22, 8); g.closePath(); });
    D.poly(g, [-8, -10, 4, -10, 8, 0, -12, 0], 'rgba(255,255,255,.25)', 1.5);
  } };
  O.boat = { name: 'båten', indef: 'en båt', g: 'm', r: 40, max: 1, flip: true, cols: ['white', 'red', 'yellow', 'blue'], draw(g, c) {
    tr(g, 110, 80);
    D.line(g, [110, 98, 110, 44], 3);
    D.poly(g, [107, 54, 107, 92, 80, 92], '#ffffff');
    D.poly(g, [113, 46, 113, 92, 146, 92], c);
    D.poly(g, [72, 96, 148, 96, 136, 114, 84, 114], '#c8553d');
  } };
  O.crab = { name: 'krabben', indef: 'en krabbe', g: 'm', r: 30, max: 2, cols: ['red', 'orange', 'purple'], draw(g, c) {
    [-1, 1].forEach((s) => { for (let i = 0; i < 3; i++) D.line(g, [s * 12, 6 + i * 3, s * 26, 10 + i * 5], 2.5); });
    D.line(g, [-14, 0, -22, -10], 3); D.line(g, [14, 0, 22, -10], 3);
    D.circle(g, -24, -14, 7, c); D.circle(g, 24, -14, 7, c);
    D.ellipse(g, 0, 4, 20, 12, c);
    D.line(g, [-5, -6, -6, -14], 2); D.line(g, [5, -6, 6, -14], 2);
    D.circle(g, -6, -16, 3.5, '#fff', 1.5); D.circle(g, 6, -16, 3.5, '#fff', 1.5); D.dot(g, -6, -16, 1.6); D.dot(g, 6, -16, 1.6);
  } };
  O.starfish = { name: 'sjøstjerna', indef: 'en sjøstjerne', g: 'f', r: 19, max: 2, cols: ['yellow', 'red', 'orange', 'pink'], draw(g, c) { D.star(g, 0, 1, 17, c, 0.2); D.dot(g, -3, -1, 1.5); D.dot(g, 3, -1, 1.5); } };
  O.shell = { name: 'skjellet', indef: 'et skjell', g: 'n', r: 14, max: 2, cols: ['pink', 'white', 'yellow', 'purple'], draw(g, c) {
    D.shape(g, c, () => { g.moveTo(0, 10); g.lineTo(-12, -2); g.quadraticCurveTo(0, -18, 12, -2); g.closePath(); });
    D.line(g, [0, 10, -6, -7], 1.5); D.line(g, [0, 10, 0, -10], 1.5); D.line(g, [0, 10, 6, -7], 1.5);
  } };

  // ---------- på bakken ----------
  O.cow = { k: 0.85, name: 'kua', indef: 'en ku', g: 'f', r: 42, max: 1, flip: true, detail: 'Kua har ingen flekker! 🐄', draw(g, c, v) {
    const x = 0, y = 8;
    [-24, -10, 12, 24].forEach((dx) => D.rect(g, x + dx - 4, y + 10, 8, 20, '#fff', 3, 2));
    D.line(g, [x - 32, y - 4, x - 40, y + 10], 2.5);
    D.ellipse(g, x, y, 34, 20, '#ffffff');
    if (!v) { D.ellipse(g, x - 12, y - 6, 9, 7, INK, 0.3, 0); D.ellipse(g, x + 10, y + 5, 8, 6, INK, -0.4, 0); D.ellipse(g, x - 18, y + 10, 5, 4, INK, 0, 0); }
    D.line(g, [x + 28, y - 26, x + 24, y - 34], 3); D.line(g, [x + 42, y - 26, x + 46, y - 34], 3);
    D.ellipse(g, x + 35, y - 16, 14, 13, '#fff');
    D.ellipse(g, x + 37, y - 8, 10, 6, '#ffb4c2');
    D.dot(g, x + 34, y - 8, 1.5); D.dot(g, x + 40, y - 8, 1.5);
    D.dot(g, x + 30, y - 20, 2.5); D.dot(g, x + 40, y - 20, 2.5);
  } };
  O.pig = { k: 0.9, name: 'grisen', indef: 'en gris', g: 'm', r: 34, max: 2, flip: true, cols: ['pink'], draw(g, c) {
    const x = -4, y = 5;
    [-16, -4, 8, 18].forEach((dx) => D.rect(g, x + dx - 4, y + 8, 8, 14, c, 3, 2));
    g.beginPath(); g.arc(x - 32, y - 6, 5, 0, Math.PI * 1.6); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    D.ellipse(g, x, y, 28, 18, c);
    D.poly(g, [x + 18, y - 18, x + 22, y - 32, x + 30, y - 20], c);
    D.poly(g, [x + 32, y - 20, x + 40, y - 32, x + 42, y - 16], c);
    D.circle(g, x + 30, y - 6, 14, c);
    D.ellipse(g, x + 38, y - 2, 7, 5, c);
    D.dot(g, x + 36, y - 2, 1.4); D.dot(g, x + 40, y - 2, 1.4);
    D.dot(g, x + 27, y - 11, 2.2); D.dot(g, x + 36, y - 11, 2.2);
  } };
  O.chicken = { name: 'høna', indef: 'en høne', g: 'f', r: 24, max: 2, flip: true, draw(g) {
    const x = -4, y = 6;
    D.line(g, [x - 4, y + 10, x - 6, y + 18], 2.5, '#f29a1f'); D.line(g, [x + 4, y + 10, x + 6, y + 18], 2.5, '#f29a1f');
    D.ellipse(g, x, y, 15, 12, '#fff');
    D.circle(g, x + 12, y - 12, 8, '#fff');
    D.poly(g, [x + 8, y - 20, x + 11, y - 26, x + 14, y - 21, x + 17, y - 25, x + 17, y - 18], '#ff3b3b', 1.5);
    D.poly(g, [x + 19, y - 13, x + 26, y - 11, x + 19, y - 9], '#f7a21b', 1.5);
    D.dot(g, x + 14, y - 13, 1.8);
  } };
  O.rabbit = { name: 'kaninen', indef: 'en kanin', g: 'm', r: 32, max: 2, flip: true, cols: ['white', 'grey', 'brown'], draw(g, c) {
    const x = 0, y = 10;
    D.circle(g, x - 16, y + 6, 6, '#fff', 1.5);
    D.ellipse(g, x, y, 16, 14, c);
    D.ellipse(g, x - 4, y - 34, 4.5, 13, c, -0.15); D.ellipse(g, x + 6, y - 34, 4.5, 13, c, 0.15);
    D.circle(g, x + 2, y - 15, 11, c);
    D.dot(g, x - 2, y - 17, 2); D.dot(g, x + 6, y - 17, 2); D.dot(g, x + 2, y - 12, 1.8, '#ff7aa8');
  } };
  O.fox = { k: 0.85, name: 'reven', indef: 'en rev', g: 'm', r: 48, max: 1, flip: true, detail: 'Reven har ingen hale! 🦊', draw(g, c, v) {
    const x = 2, y = 8;
    if (!v) {
      D.shape(g, '#ff8a3d', () => { g.moveTo(x - 22, y + 2); g.quadraticCurveTo(x - 52, y + 6, x - 46, y - 18); g.quadraticCurveTo(x - 36, y - 10, x - 22, y - 6); g.closePath(); });
      D.shape(g, '#fff', () => { g.moveTo(x - 46, y - 18); g.quadraticCurveTo(x - 50, y - 6, x - 44, y - 2); g.quadraticCurveTo(x - 40, y - 12, x - 46, y - 18); }, 1.5);
    }
    D.rect(g, x - 16, y + 6, 8, 16, '#ff8a3d', 3); D.rect(g, x + 10, y + 6, 8, 16, '#ff8a3d', 3);
    D.ellipse(g, x, y, 26, 14, '#ff8a3d');
    D.poly(g, [x + 18, y - 22, x + 20, y - 38, x + 28, y - 26], '#ff8a3d', 2);
    D.poly(g, [x + 32, y - 26, x + 40, y - 38, x + 40, y - 22], '#ff8a3d', 2);
    D.shape(g, '#ff8a3d', () => { g.moveTo(x + 16, y - 20); g.quadraticCurveTo(x + 30, y - 32, x + 42, y - 20); g.lineTo(x + 46, y - 8); g.lineTo(x + 30, y - 2); g.closePath(); });
    D.shape(g, '#fff', () => { g.moveTo(x + 30, y - 8); g.lineTo(x + 46, y - 8); g.lineTo(x + 32, y - 1); g.closePath(); }, 1.5);
    D.dot(g, x + 46, y - 8, 2.5); D.dot(g, x + 28, y - 18, 2.2); D.dot(g, x + 38, y - 18, 2.2);
  } };
  O.hedgehog = { name: 'pinnsvinet', indef: 'et pinnsvin', g: 'n', r: 28, max: 1, flip: true, draw(g) {
    const x = -6, y = 10;
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i * Math.PI / 10, r = i % 2 ? 26 : 18; pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); }
    D.poly(g, pts, '#7a5434', 2);
    D.shape(g, '#e8c9a0', () => { g.moveTo(x + 10, y); g.quadraticCurveTo(x + 16, y - 14, x + 30, y - 2); g.closePath(); }, 2);
    D.dot(g, x + 30, y - 2, 2.4); D.dot(g, x + 19, y - 7, 1.8);
  } };
  O.dog = { k: 0.9, name: 'hunden', indef: 'en hund', g: 'm', r: 40, max: 1, flip: true, cols: ['brown', 'white', 'grey', 'orange'], detail: 'Hunden har fått hatt! 🥳', draw(g, c, v) {
    const x = -8, y = 16;
    D.rect(g, x - 22, y + 4, 9, 16, c, 4); D.rect(g, x + 10, y + 4, 9, 16, c, 4);
    D.line(g, [x - 26, y - 6, x - 36, y - 16], 4);
    D.ellipse(g, x - 2, y, 28, 15, c);
    D.ellipse(g, x + 22, y - 18, 16, 15, c);
    D.ellipse(g, x + 10, y - 16, 6, 12, '#8d5a2b', 0.3); D.ellipse(g, x + 35, y - 16, 6, 12, '#8d5a2b', -0.3);
    D.dot(g, x + 17, y - 21, 2.4); D.dot(g, x + 28, y - 21, 2.4); D.dot(g, x + 23, y - 13, 3.2);
    if (v) {
      D.poly(g, [x + 13, y - 30, x + 33, y - 30, x + 24, y - 52], '#ff5a7a', 2);
      D.circle(g, x + 24, y - 53, 4, '#ffd23f', 1.5);
    }
  } };
  O.cat = { name: 'katten', indef: 'en katt', g: 'm', r: 32, max: 2, flip: true, cols: ['grey', 'orange', 'white', 'brown'], draw(g, c) {
    const x = -4, y = 10;
    D.shape(g, null, () => { g.moveTo(x + 14, y + 10); g.quadraticCurveTo(x + 34, y + 8, x + 30, y - 14); }, 4);
    D.ellipse(g, x, y + 2, 16, 18, c);
    D.poly(g, [x - 13, y - 24, x - 11, y - 38, x - 2, y - 28], c, 2);
    D.poly(g, [x + 13, y - 24, x + 11, y - 38, x + 2, y - 28], c, 2);
    D.circle(g, x, y - 20, 13, c);
    D.dot(g, x - 5, y - 22, 2.2); D.dot(g, x + 5, y - 22, 2.2); D.dot(g, x, y - 17, 1.8, '#ff7aa8');
  } };
  O.duck = { name: 'anda', indef: 'en and', g: 'f', r: 22, max: 2, flip: true, cols: ['yellow', 'white'], draw(g, c) {
    D.ellipse(g, -4, 6, 15, 9, c);
    D.circle(g, 8, -6, 7, c);
    D.poly(g, [14, -7, 22, -5, 14, -2], '#ff9f1c', 1.5);
    D.dot(g, 10, -8, 1.6);
  } };
  O.frog = { name: 'frosken', indef: 'en frosk', g: 'm', r: 20, max: 2, cols: ['green'], draw(g, c) {
    D.ellipse(g, -13, 10, 7, 4, c, 0.3); D.ellipse(g, 13, 10, 7, 4, c, -0.3);
    D.ellipse(g, 0, 3, 16, 11, c);
    D.circle(g, -7, -8, 5.5, c); D.circle(g, 7, -8, 5.5, c);
    D.dot(g, -7, -8, 2.4); D.dot(g, 7, -8, 2.4);
    D.smile(g, 0, 2, 7, 1.8);
  } };
  O.snail = { name: 'sneglen', indef: 'en snegle', g: 'm', r: 20, max: 2, flip: true, cols: ['orange', 'pink', 'blue', 'yellow'], draw(g, c) {
    D.shape(g, '#f3c98b', () => { g.moveTo(-18, 10); g.lineTo(14, 10); g.quadraticCurveTo(20, 10, 18, 0); g.lineTo(12, 2); g.closePath(); });
    D.line(g, [14, 0, 16, -10], 1.5); D.line(g, [17, 1, 21, -8], 1.5); D.dot(g, 16, -11, 1.8); D.dot(g, 21, -9, 1.8);
    D.circle(g, -2, -2, 11, c);
    g.beginPath(); g.arc(-2, -2, 6, 0, Math.PI * 1.5); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke();
  } };
  O.ladybug = { name: 'marihøna', indef: 'en marihøne', g: 'f', r: 13, max: 2, cols: ['red', 'yellow', 'orange'], draw(g, c) {
    D.circle(g, 9, 0, 5, INK, 0);
    D.circle(g, 0, 0, 10, c);
    D.line(g, [0, -10, 0, 10], 1.5);
    D.dot(g, -4, -4, 2); D.dot(g, 4, 4, 2); D.dot(g, -4, 5, 1.6); D.dot(g, 4, -5, 1.6);
  } };
  O.flower = { name: 'blomsten', indef: 'en blomst', g: 'm', r: 17, max: 3, cols: ['pink', 'yellow', 'purple', 'red', 'blue'], draw(g, c) { D.flower(g, 0, -4, c, 1.25); } };
  O.tree = { k: 0.8, name: 'treet', indef: 'et tre', g: 'n', r: 54, max: 2, detail: 'Eplene er borte! 🍎', draw(g, c, v) {
    tr(g, 80, 140);
    D.rect(g, 72, 135, 16, 58, '#9a6334');
    D.circle(g, 56, 128, 24, '#4caf50'); D.circle(g, 104, 126, 24, '#4caf50'); D.circle(g, 80, 110, 34, '#4caf50');
    if (!v) [[64, 104], [96, 98], [80, 126], [107, 122], [55, 128]].forEach(([x, y]) => D.circle(g, x, y, 5.5, '#ff3b3b', 1.8));
  } };
  O.pine = { name: 'grana', indef: 'en gran', g: 'f', r: 46, max: 3, draw(g) {
    D.rect(g, -5, 28, 10, 16, '#8a5a2b', 2);
    D.poly(g, [-28, 32, 28, 32, 0, -4], '#2f8f4e'); D.poly(g, [-22, 12, 22, 12, 0, -22], '#2f8f4e'); D.poly(g, [-16, -8, 16, -8, 0, -40], '#2f8f4e');
  } };
  O.mushroom = { name: 'soppen', indef: 'en sopp', g: 'm', r: 22, max: 2, cols: ['red', 'blue', 'orange', 'purple'], draw(g, c) {
    D.rect(g, -6, 0, 12, 18, '#fff2dc', 4);
    D.shape(g, c, () => { g.moveTo(-20, 4); g.quadraticCurveTo(-18, -18, 0, -19); g.quadraticCurveTo(18, -18, 20, 4); g.closePath(); });
    D.dot(g, -8, -7, 3, '#fff'); D.dot(g, 4, -12, 2.6, '#fff'); D.dot(g, 10, -2, 2.4, '#fff');
  } };
  O.house = { k: 0.85, name: 'huset', indef: 'et hus', g: 'n', r: 52, max: 2, cols: ['red', 'yellow', 'blue', 'white', 'orange'], detail: 'Huset har ingen pipe!', draw(g, c, v) {
    if (!v) D.rect(g, 16, -40, 12, 22, '#8a5a2b', 1);
    D.rect(g, -38, -6, 76, 52, c, 2);
    D.poly(g, [-46, -4, 0, -42, 46, -4], '#9c4a2a');
    D.rect(g, 8, 14, 18, 32, '#7a3f22', 3); D.dot(g, 22, 31, 1.8, '#ffd23f');
    D.rect(g, -28, 8, 22, 18, '#bfe8ff', 2, 2); D.line(g, [-17, 8, -17, 26], 1.8); D.line(g, [-28, 17, -6, 17], 1.8);
  } };
  O.car = { name: 'bilen', indef: 'en bil', g: 'm', r: 36, max: 2, flip: true, cols: ['red', 'blue', 'yellow', 'green', 'purple'], draw(g, c) {
    D.shape(g, c, () => { g.moveTo(-16, -4); g.lineTo(-10, -20); g.lineTo(12, -20); g.lineTo(20, -4); g.closePath(); });
    D.rect(g, -12, -17, 10, 11, '#bfe8ff', 2, 1.5); D.rect(g, 2, -17, 12, 11, '#bfe8ff', 2, 1.5);
    D.rect(g, -32, -6, 64, 20, c, 7);
    D.circle(g, 27, 1, 3, '#fff3b0', 1.5);
    D.circle(g, -18, 14, 8, '#3a3a48'); D.circle(g, 18, 14, 8, '#3a3a48'); D.dot(g, -18, 14, 3, '#ccc'); D.dot(g, 18, 14, 3, '#ccc');
  } };
  O.bus = { name: 'bussen', indef: 'en buss', g: 'm', r: 48, max: 1, flip: true, cols: ['yellow', 'red', 'blue', 'green'], draw(g, c) {
    D.rect(g, -44, -26, 88, 40, c, 8);
    for (let i = 0; i < 4; i++) D.rect(g, -38 + i * 17, -20, 13, 13, '#bfe8ff', 2, 1.5);
    D.rect(g, 30, -20, 9, 26, '#bfe8ff', 2, 1.5);
    D.circle(g, -26, 15, 9, '#3a3a48'); D.circle(g, 24, 15, 9, '#3a3a48'); D.dot(g, -26, 15, 3.5, '#ccc'); D.dot(g, 24, 15, 3.5, '#ccc');
  } };
  O.ball = { name: 'ballen', indef: 'en ball', g: 'm', r: 14, max: 2, cols: ['red', 'blue', 'yellow', 'green', 'purple'], draw(g, c) {
    D.circle(g, 0, 0, 13, c);
    D.ellipse(g, 0, 0, 5, 12.5, '#fff', 0, 1.8);
    D.ellipse(g, -6, -6, 2.5, 3.5, 'rgba(255,255,255,.7)', -0.6, 0);
  } };
  O.present = { name: 'pakken', indef: 'en pakke', g: 'm', r: 30, max: 2, cols: ['green', 'blue', 'purple', 'yellow'], detail: 'Pakken har ingen sløyfe! 🎁', draw(g, c, v) {
    D.rect(g, -24, -12, 48, 36, c, 3);
    g.fillStyle = '#ff5a5a'; g.fillRect(-4, -11, 8, 34); g.fillRect(-23, 2, 46, 8);
    D.rect(g, -24, -12, 48, 36, null, 3);
    if (!v) { D.ellipse(g, -9, -17, 10, 6, '#ff5a5a', 0.4); D.ellipse(g, 9, -17, 10, 6, '#ff5a5a', -0.4); D.circle(g, 0, -14, 4, '#ff5a5a', 2); }
  } };
  O.cake = { k: 0.85, name: 'kaka', indef: 'en kake', g: 'f', r: 32, max: 1, detail: 'Kaka har bare to lys! 🕯️', draw(g, c, v) {
    tr(g, 220, 142);
    D.rect(g, 193, 136, 54, 34, '#ff9ec2', 4);
    D.shape(g, '#fff', () => { g.moveTo(193, 140); g.lineTo(247, 140); g.lineTo(247, 146); for (let x = 247; x > 193; x -= 9) g.quadraticCurveTo(x - 4.5, 154, x - 9, 146); g.closePath(); }, 2);
    (v ? [207, 233] : [205, 220, 235]).forEach((x, i) => {
      D.rect(g, x - 3, 118, 6, 20, ['#4dabf7', '#ff5a5a', '#7ed957'][i], 2, 1.8);
      D.shape(g, '#ffb020', () => { g.moveTo(x, 106); g.quadraticCurveTo(x + 6, 113, x, 116); g.quadraticCurveTo(x - 6, 113, x, 106); }, 1.5);
    });
  } };
  O.teddy = { name: 'bamsen', indef: 'en bamse', g: 'm', r: 32, max: 1, cols: ['brown', 'pink', 'blue', 'white'], detail: 'Bamsen har fått sløyfe!', draw(g, c, v) {
    D.circle(g, -14, 22, 8, c); D.circle(g, 14, 22, 8, c);
    D.ellipse(g, 0, 10, 16, 16, c); D.ellipse(g, 0, 12, 9, 9, 'rgba(255,255,255,.45)', 0, 0);
    D.circle(g, -11, -22, 6, c); D.circle(g, 11, -22, 6, c);
    D.circle(g, 0, -12, 13, c);
    D.dot(g, -5, -14, 2); D.dot(g, 5, -14, 2); D.ellipse(g, 0, -8, 4, 3, INK, 0, 0);
    if (v) { D.poly(g, [0, 1, -11, -5, -11, 7], '#ff4d4d', 1.5); D.poly(g, [0, 1, 11, -5, 11, 7], '#ff4d4d', 1.5); D.circle(g, 0, 1, 3, '#ff4d4d', 1.5); }
  } };
  O.penguin = { name: 'pingvinen', indef: 'en pingvin', g: 'm', r: 26, max: 2, draw(g) {
    const y = 0;
    D.ellipse(g, -6, y + 20, 7, 3.5, '#ff9f1c', 0, 1.5); D.ellipse(g, 6, y + 20, 7, 3.5, '#ff9f1c', 0, 1.5);
    D.ellipse(g, 0, y, 15, 20, '#2b2b3a');
    D.ellipse(g, 0, y + 4, 10, 14, '#fff', 0, 0);
    D.circle(g, -4, y - 10, 3.2, '#fff', 0); D.circle(g, 4, y - 10, 3.2, '#fff', 0);
    D.dot(g, -4, y - 10, 1.6); D.dot(g, 4, y - 10, 1.6);
    D.poly(g, [-3, y - 5, 3, y - 5, 0, y], '#ff9f1c', 1);
  } };
  O.snowman = { name: 'snømannen', indef: 'en snømann', g: 'm', r: 44, max: 1, detail: 'Snømannen har ingen hatt!', draw(g, c, v) {
    D.line(g, [-10, 2, -26, -8], 2.5, '#7a4a25'); D.line(g, [10, 2, 26, -8], 2.5, '#7a4a25');
    D.circle(g, 0, 22, 19, '#fff'); D.circle(g, 0, -2, 14, '#fff'); D.circle(g, 0, -22, 11, '#fff');
    D.dot(g, -4, -24, 1.8); D.dot(g, 4, -24, 1.8); D.poly(g, [-1, -21, 1, -18, 11, -19], '#ff8a1c', 1.2);
    D.dot(g, 0, -4, 2); D.dot(g, 0, 4, 2);
    if (!v) { D.rect(g, -12, -34, 24, 4, '#2b2b3a', 2, 2); D.rect(g, -8, -44, 16, 11, '#2b2b3a', 2, 2); }
  } };
  O.sled = { name: 'kjelken', indef: 'en kjelke', g: 'm', r: 32, max: 1, flip: true, cols: ['red', 'blue', 'green', 'yellow'], draw(g, c) {
    D.line(g, [-22, 12, 26, 12, 32, 4], 3);
    D.line(g, [-14, 4, -14, 12], 3); D.line(g, [16, 4, 16, 12], 3);
    D.rect(g, -24, -8, 50, 12, c, 4);
    D.line(g, [-22, -2, -30, -10], 2);
  } };
  O.alien = { name: 'romvesenet', indef: 'et romvesen', g: 'n', r: 34, max: 2, flip: false, cols: ['green', 'purple', 'blue'], detail: 'Romvesenet har bare ett øye! 👽', draw(g, c, v) {
    const y = 4;
    D.line(g, [-6, y - 22, -10, y - 32], 2); D.line(g, [6, y - 22, 10, y - 32], 2);
    D.circle(g, -10, y - 33, 3, '#ffd23f', 1.5); D.circle(g, 10, y - 33, 3, '#ffd23f', 1.5);
    D.shape(g, c, () => { g.moveTo(-16, y + 14); g.quadraticCurveTo(-18, y - 24, 0, y - 24); g.quadraticCurveTo(18, y - 24, 16, y + 14); g.closePath(); });
    if (v) D.eye(g, 0, y - 8, 7); else { D.eye(g, -6, y - 8, 4.5); D.eye(g, 6, y - 8, 4.5); }
    D.smile(g, 0, y + 1, 5, 2);
  } };
  O.astronaut = { name: 'astronauten', indef: 'en astronaut', g: 'm', r: 38, max: 1, flip: true, draw(g) {
    const x = -2, y = 6;
    D.rect(g, x - 20, y - 10, 10, 24, '#d0d5df', 3);
    D.rect(g, x - 9, y + 14, 8, 14, '#fff', 3); D.rect(g, x + 3, y + 14, 8, 14, '#fff', 3);
    D.rect(g, x - 13, y - 10, 26, 28, '#ffffff', 8);
    D.line(g, [x + 12, y - 2, x + 24, y - 14], 6); D.line(g, [x + 12, y - 2, x + 24, y - 14], 3, '#fff');
    D.circle(g, x, y - 20, 14, '#ffffff');
    D.ellipse(g, x + 2, y - 20, 9, 7, '#ff9f43');
    D.rect(g, x - 6, y - 2, 12, 7, '#4dabf7', 2, 1.5);
  } };
  O.flag = { name: 'flagget', indef: 'et flagg', g: 'n', r: 34, max: 1, flip: true, cols: ['blue', 'red', 'green', 'yellow'], draw(g, c) {
    D.line(g, [-12, 30, -12, -30], 3);
    D.rect(g, -12, -28, 30, 20, c, 2, 2);
    D.star(g, 3, -18, 6, '#fff', 0, 0);
  } };
  O.umbrella = { name: 'parasollen', indef: 'en parasoll', g: 'm', r: 42, max: 1, cols: ['red', 'blue', 'green', 'yellow', 'purple'], draw(g, c) {
    D.line(g, [0, -20, 0, 40], 3);
    D.shape(g, c, () => { g.moveTo(-38, -14); g.quadraticCurveTo(-30, -40, 0, -40); g.quadraticCurveTo(30, -40, 38, -14); g.closePath(); });
    g.save(); g.beginPath(); g.moveTo(-38, -14); g.quadraticCurveTo(-30, -40, 0, -40); g.quadraticCurveTo(30, -40, 38, -14); g.closePath(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(0, -14); g.lineTo(-14, -45); g.lineTo(-2, -45); g.closePath(); g.moveTo(0, -14); g.lineTo(16, -45); g.lineTo(28, -45); g.closePath(); g.fill(); g.restore();
    D.shape(g, null, () => { g.moveTo(-38, -14); g.quadraticCurveTo(-30, -40, 0, -40); g.quadraticCurveTo(30, -40, 38, -14); g.closePath(); });
  } };
  O.bucket = { name: 'bøtta', indef: 'en bøtte', g: 'f', r: 20, max: 1, cols: ['red', 'blue', 'green', 'yellow'], draw(g, c) {
    g.beginPath(); g.arc(0, -6, 13, Math.PI, 0); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    D.poly(g, [-14, -6, 14, -6, 10, 16, -10, 16], c);
  } };
  O.castle = { name: 'sandslottet', indef: 'et sandslott', g: 'n', r: 38, max: 1, detail: 'Flagget på sandslottet er borte!', draw(g, c, v) {
    const s = '#e8c27a';
    D.rect(g, -30, 0, 60, 26, s, 2);
    D.rect(g, -32, -16, 18, 18, s, 1); D.rect(g, 14, -16, 18, 18, s, 1); D.rect(g, -10, -24, 20, 26, s, 1);
    D.rect(g, -5, 10, 10, 16, '#c9a05a', 4);
    if (!v) { D.line(g, [0, -24, 0, -38], 2); D.poly(g, [0, -38, 13, -34, 0, -30], '#ff4d4d', 1.5); }
  } };
  O.palm = { k: 0.85, name: 'palmen', indef: 'en palme', g: 'm', r: 56, max: 1, flip: true, detail: 'Kokosnøttene er borte!', draw(g, c, v) {
    g.beginPath(); g.moveTo(-4, 52); g.quadraticCurveTo(-8, 10, 6, -20); g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#a8763e'; g.stroke();
    [[-1, -0.3], [1, -0.3], [-1, 0.4], [1, 0.4], [0.2, -1]].forEach(([dx, dy]) => {
      D.shape(g, '#3fbf5f', () => { g.moveTo(6, -22); g.quadraticCurveTo(6 + dx * 26, -40 + dy * 20, 6 + dx * 44, -16 + dy * 30); g.quadraticCurveTo(6 + dx * 22, -26 + dy * 12, 6, -18); g.closePath(); }, 2);
    });
    if (!v) { D.circle(g, 1, -14, 5, '#7a4a25', 1.5); D.circle(g, 11, -14, 5, '#7a4a25', 1.5); }
  } };
  O.clock = { name: 'klokka', indef: 'en klokke', g: 'f', r: 24, max: 1, detail: 'Klokka viser et annet tall! 🕒', draw(g, c, v) {
    D.circle(g, 0, 0, 20, '#fff', 3);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; D.dot(g, Math.cos(a) * 15, Math.sin(a) * 15, 1.4); }
    if (v) { D.line(g, [0, 0, 0, 14], 2.5); D.line(g, [0, 0, -10, 0], 3.5); } else { D.line(g, [0, 0, 0, -14], 2.5); D.line(g, [0, 0, 10, 0], 3.5); }
    D.dot(g, 0, 0, 2.5);
  } };
  O.picture = { name: 'bildet', indef: 'et bilde', g: 'n', r: 28, max: 2, detail: 'Bildet har en stjerne i stedet for et hjerte!', draw(g, c, v) {
    D.rect(g, -24, -23, 48, 46, '#c58b4e', 3, 2.5); D.rect(g, -18, -17, 36, 34, '#fff7e6', 1, 1.5);
    if (v) D.star(g, 0, 1, 12, '#ffd23f', 0, 2); else D.heart(g, 0, 1, 10, '#ff5a7a');
  } };
  O.lamp = { name: 'lampa', indef: 'en lampe', g: 'f', r: 48, max: 1, cols: ['yellow', 'red', 'blue', 'green'], draw(g, c) {
    D.ellipse(g, 0, 44, 14, 4, '#7a5434');
    D.line(g, [0, 44, 0, -18], 3);
    D.poly(g, [-18, -18, 18, -18, 10, -44, -10, -44], c);
  } };
  O.plant = { name: 'potteplanten', indef: 'en potteplante', g: 'm', r: 30, max: 1, cols: ['orange', 'blue', 'red', 'yellow'], draw(g, c) {
    [[-14, -22], [0, -28], [14, -22], [-8, -12], [8, -12]].forEach(([x, y]) => D.ellipse(g, x, y, 6, 12, '#3fbf5f', x / 30, 1.8));
    D.poly(g, [-16, 0, 16, 0, 12, 26, -12, 26], c);
  } };
  O.owl = { name: 'ugla', indef: 'en ugle', g: 'f', r: 24, max: 1, detail: 'Ugla sover! 🦉', draw(g, c, v) {
    D.ellipse(g, 0, 4, 14, 18, '#b07a45', 0, 2);
    D.ellipse(g, 0, 8, 8, 11, '#e8c9a0', 0, 0);
    D.poly(g, [-12, -8, -11, -21, -4, -11], '#b07a45', 1.5); D.poly(g, [12, -8, 11, -21, 4, -11], '#b07a45', 1.5);
    if (v) { D.closedEye(g, -6, -5, 4); D.closedEye(g, 6, -5, 4); } else { D.circle(g, -6, -5, 5.5, '#fff', 1.5); D.circle(g, 6, -5, 5.5, '#fff', 1.5); D.dot(g, -6, -5, 2.6); D.dot(g, 6, -5, 2.6); }
    D.poly(g, [-3, 0, 3, 0, 0, 5], '#ffb020', 1);
  } };

  FF.OBJ = O;
})();
