// Små tegnehjelpere. Alle bilder er 400 x 300 «logiske» punkter.
var FF = window.FF || {};
window.FF = FF;
(function () {
  const INK = '#3a2c4a';
  const TAU = Math.PI * 2;
  FF.W = 400; FF.H = 300; FF.INK = INK;

  function shape(g, fill, path, lw) {
    g.beginPath(); path();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw !== 0) { g.lineWidth = lw || 2.5; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  }
  const D = {
    shape,
    circle(g, x, y, r, f, lw) { shape(g, f, () => g.arc(x, y, r, 0, TAU), lw); },
    ellipse(g, x, y, rx, ry, f, rot, lw) { shape(g, f, () => g.ellipse(x, y, rx, ry, rot || 0, 0, TAU), lw); },
    rect(g, x, y, w, h, f, r, lw) {
      r = Math.min(r || 0, w / 2, h / 2);
      shape(g, f, () => {
        g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
      }, lw);
    },
    poly(g, pts, f, lw) {
      shape(g, f, () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }, lw);
    },
    line(g, pts, lw, col) {
      g.beginPath(); g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.lineWidth = lw || 2.5; g.strokeStyle = col || INK; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    },
    dot(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c || INK; g.fill(); },
    eye(g, x, y, r) { D.circle(g, x, y, r, '#fff', 1.5); D.dot(g, x + r * 0.2, y + r * 0.1, r * 0.55); D.dot(g, x + r * 0.35, y - r * 0.2, r * 0.18, '#fff'); },
    smile(g, x, y, r, lw) { g.beginPath(); g.arc(x, y, r, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = lw || 2; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); },
    closedEye(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0.1 * Math.PI, 0.9 * Math.PI); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); },
    star(g, x, y, r, f, rot, lw) {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (rot || 0) + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
        pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      D.poly(g, pts, f, lw);
    },
    heart(g, x, y, s, f) {
      shape(g, f, () => {
        g.moveTo(x, y + s * 0.9);
        g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
        g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
      });
    },
    cloud(g, x, y, s) {
      s = s || 1;
      const blobs = [[-20, 4, 12], [-4, -4, 16], [14, 0, 13], [26, 7, 8], [2, 8, 12], [-28, 9, 7]];
      const path = () => { g.beginPath(); blobs.forEach(([dx, dy, r]) => { g.moveTo(x + (dx + r) * s, y + dy * s); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); }); };
      path(); g.lineWidth = 4.5; g.strokeStyle = INK; g.stroke();
      path(); g.fillStyle = '#fff'; g.fill();
    },
    sun(g, x, y, r) {
      g.save();
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10;
        D.line(g, [x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), x + Math.cos(a) * (r + 12), y + Math.sin(a) * (r + 12)], 4, '#ffb020');
      }
      D.circle(g, x, y, r, '#ffd23f');
      g.restore();
    },
    flower(g, x, y, col, s) {
      s = s || 1;
      D.line(g, [x, y, x, y + 16 * s], 3, '#3e8e3a');
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * TAU / 5;
        D.circle(g, x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, 5 * s, col, 1.5);
      }
      D.circle(g, x, y, 4 * s, '#ffd23f', 1.5);
    },
    bird(g, x, y, s) {
      s = s || 1;
      g.beginPath();
      g.moveTo(x - 12 * s, y - 4 * s); g.quadraticCurveTo(x - 6 * s, y - 10 * s, x, y);
      g.quadraticCurveTo(x + 6 * s, y - 10 * s, x + 12 * s, y - 4 * s);
      g.lineWidth = 3; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
    },
    sky(g, top, bottom, h) {
      const gr = g.createLinearGradient(0, 0, 0, h || FF.H);
      gr.addColorStop(0, top); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.fillRect(0, 0, FF.W, h || FF.H);
    },
    // fast tilfeldighet slik at begge bildene blir like
    rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); },
  };
  FF.D = D;
})();
