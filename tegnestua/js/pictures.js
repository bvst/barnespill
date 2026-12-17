'use strict';
/* Tegnestua – bildene: fargeleggingsbilder (bygd av lukkede felt) og prikk-til-prikk-figurer.
   Alt er tegnet i et kvadrat på 1000 x 1000. */
(function () {
const TAU = Math.PI * 2, INK = '#26212E';

// ---------- Byggeklosser (hver gir en funksjon som legger en form til en Path2D) ----------
const circ = (x, y, r) => (p) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); p.closePath(); };
const ell = (x, y, rx, ry, rot) => (p) => {
  rot = rot || 0;
  p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); p.ellipse(x, y, rx, ry, rot, 0, TAU); p.closePath();
};
const poly = (...a) => (p) => { p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); p.closePath(); };
const rr = (x, y, w, h, r) => (p) => {
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
};
const svg = (d) => (p) => { p.addPath(new Path2D(d)); };
const line = (x1, y1, x2, y2) => (p) => { p.moveTo(x1, y1); p.lineTo(x2, y2); };
const star = (x, y, R, r, n, rot) => {
  n = n || 5; const a = [];
  for (let i = 0; i < n * 2; i++) { const t = (rot || 0) - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; a.push(x + Math.cos(t) * q, y + Math.sin(t) * q); }
  return poly(...a);
};
const cloud = (x, y, s) => {
  const X = (v) => Math.round(x + v * s), Y = (v) => Math.round(y + v * s), R = (v) => Math.round(v * s);
  return svg(`M${X(-70)} ${Y(30)} A${R(35)} ${R(35)} 0 0 1 ${X(-50)} ${Y(-30)} A${R(45)} ${R(45)} 0 0 1 ${X(25)} ${Y(-45)} A${R(38)} ${R(38)} 0 0 1 ${X(75)} ${Y(30)} Z`);
};
const ground = (y) => svg(`M-20 ${y} Q240 ${y - 45} 500 ${y} T1020 ${y} L1020 1020 L-20 1020 Z`);
const halfdisc = (r) => svg(`M${500 - r} 740 A${r} ${r} 0 0 1 ${500 + r} 740 Z`);
const rays = (x, y, r1, r2, n) => (p) => {
  for (let i = 0; i < n; i++) { const t = i * TAU / n; p.moveTo(x + Math.cos(t) * r1, y + Math.sin(t) * r1); p.lineTo(x + Math.cos(t) * r2, y + Math.sin(t) * r2); }
};
const dot = (x, y, r) => ({ f: circ(x, y, r), fill: true });   // svart prikk (øye, nese)

// ---------- Fargeleggingsbilder ----------
// regions: lukkede felt som kan fargelegges, bakerst først. details: streker og prikker oppå.
const petals = []; for (let i = 0; i < 7; i++) { const t = -Math.PI / 2 + i * TAU / 7; petals.push(circ(500 + Math.cos(t) * 160, 330 + Math.sin(t) * 160, 92)); }
const RAW = [
  { id: 'sommerfugl',
    regions: [ell(335, 650, 165, 150, 0.5), ell(665, 650, 165, 150, -0.5), ell(300, 380, 220, 185, 0.45), ell(700, 380, 220, 185, -0.45),
      circ(270, 360, 75), circ(730, 360, 75), circ(330, 665, 55), circ(670, 665, 55), ell(500, 520, 45, 220), circ(500, 265, 68)],
    details: [{ f: svg('M478 205 Q440 110 370 95') }, { f: svg('M522 205 Q560 110 630 95') }, dot(366, 95, 15), dot(634, 95, 15),
      dot(478, 255, 9), dot(522, 255, 9), { f: svg('M475 285 Q500 310 525 285') }] },
  { id: 'fisk',
    regions: [ground(890), svg('M700 500 L920 330 Q880 500 920 670 Z'), svg('M330 345 Q450 170 620 340 Z'), svg('M400 670 Q480 800 580 680 Z'),
      ell(450, 500, 300, 195), svg('M450 520 Q560 500 570 600 Q480 610 450 520 Z'), circ(610, 420, 36), circ(650, 550, 28), circ(270, 450, 48),
      circ(120, 300, 32), circ(170, 200, 24), circ(110, 120, 40)],
    details: [dot(262, 455, 20), { f: svg('M160 545 Q200 575 245 550') }, { f: svg('M365 400 Q405 500 365 600') }] },
  { id: 'hus',
    regions: [ground(775), circ(840, 160, 90), cloud(290, 170, 1.4), rr(100, 560, 50, 225, 8), circ(125, 470, 125),
      poly(590, 230, 660, 230, 660, 400, 590, 400), poly(250, 440, 710, 440, 710, 785, 250, 785), poly(200, 450, 480, 200, 760, 450),
      rr(425, 595, 110, 190, 20), rr(295, 510, 95, 95, 10), rr(585, 510, 95, 95, 10)],
    details: [{ f: rays(840, 160, 112, 150, 10) }, { f: line(342, 510, 342, 605) }, { f: line(295, 557, 390, 557) },
      { f: line(632, 510, 632, 605) }, { f: line(585, 557, 680, 557) }, dot(510, 695, 9)] },
  { id: 'bil',
    regions: [ground(795), circ(150, 150, 80), cloud(720, 170, 1.4),
      svg('M290 470 L360 300 Q372 280 395 280 L600 280 Q622 280 636 300 L730 470 Z'), rr(110, 460, 780, 220, 60),
      svg('M345 455 L395 320 L485 320 L485 455 Z'), svg('M515 455 L515 320 L600 320 L670 455 Z'), circ(845, 540, 30),
      circ(300, 700, 95), circ(700, 700, 95), circ(300, 700, 42), circ(700, 700, 42)],
    details: [{ f: rays(150, 150, 100, 135, 10) }, { f: line(500, 472, 500, 600) }, { f: line(530, 520, 585, 520) }] },
  { id: 'blomst',
    regions: [ground(885), cloud(170, 170, 1.3), cloud(840, 250, 1.1), svg('M482 480 L518 480 L522 905 L478 905 Z'),
      ell(392, 742, 110, 50, 0.5), ell(608, 652, 110, 50, -0.5), ...petals, circ(500, 330, 100)],
    details: [dot(465, 312, 10), dot(535, 312, 10), { f: svg('M458 350 Q500 392 542 350') }] },
  { id: 'katt',
    regions: [svg('M235 380 L250 110 L470 250 Z'), svg('M765 380 L750 110 L530 250 Z'), svg('M285 300 L290 190 L390 255 Z'), svg('M715 300 L710 190 L610 255 Z'),
      ell(500, 540, 320, 280), ell(380, 490, 58, 72), ell(620, 490, 58, 72), svg('M465 590 L535 590 L500 635 Z'),
      svg('M500 850 L385 785 L385 915 Z'), svg('M500 850 L615 785 L615 915 Z'), circ(500, 850, 36)],
    details: [{ f: ell(380, 495, 22, 46), fill: true }, { f: ell(620, 495, 22, 46), fill: true },
      { f: svg('M500 635 L500 668 Q465 708 425 678') }, { f: svg('M500 668 Q535 708 575 678') },
      { f: line(255, 580, 110, 550) }, { f: line(255, 620, 105, 635) }, { f: line(745, 580, 890, 550) }, { f: line(745, 620, 895, 635) }] },
  { id: 'rakett',
    regions: [star(150, 180, 58, 25), star(850, 500, 46, 20), star(170, 610, 42, 18), star(830, 830, 52, 22), circ(815, 190, 78),
      svg('M362 540 L200 790 L362 720 Z'), svg('M638 540 L800 790 L638 720 Z'), svg('M395 715 Q500 990 605 715 Z'), svg('M445 715 Q500 880 555 715 Z'),
      svg('M500 70 Q690 290 650 720 L350 720 Q310 290 500 70 Z'), svg('M500 70 Q591 176 629 330 L371 330 Q409 176 500 70 Z'),
      circ(500, 480, 84), circ(500, 480, 54)],
    details: [{ f: svg('M712 225 Q815 265 918 160') }] },
  { id: 'is',
    regions: [poly(325, 520, 675, 520, 500, 950), circ(395, 430, 140), circ(605, 430, 140), circ(500, 280, 140), circ(500, 115, 48)],
    details: [{ f: line(360, 606, 596, 714) }, { f: line(640, 606, 404, 714) }, { f: line(404, 714, 552, 821) }, { f: line(596, 714, 448, 821) },
      { f: svg('M500 70 Q520 30 565 22') }, { f: line(330, 400, 355, 425), lw: 12 }, { f: line(430, 470, 460, 455), lw: 12 },
      { f: line(600, 380, 625, 400), lw: 12 }, { f: line(660, 470, 690, 450), lw: 12 }, { f: line(450, 240, 480, 225), lw: 12 }, { f: line(540, 300, 565, 320), lw: 12 }] },
  { id: 'seilbat',
    regions: [circ(150, 150, 80), cloud(770, 160, 1.3), rr(488, 50, 24, 600, 6), svg('M512 60 L625 95 L512 130 Z'),
      svg('M470 200 L470 610 L190 610 Z'), svg('M530 150 L530 610 L830 610 Z'), svg('M150 640 L850 640 L740 805 L260 805 Z'),
      circ(360, 700, 25), circ(500, 700, 25), circ(640, 700, 25),
      svg('M-20 765 Q60 725 140 765 T300 765 T460 765 T620 765 T780 765 T940 765 T1100 765 L1100 1020 L-20 1020 Z')],
    details: [{ f: rays(150, 150, 100, 135, 10) }, { f: svg('M300 90 Q320 68 340 90 Q360 68 380 90') }, { f: svg('M640 290 Q655 273 670 290 Q685 273 700 290') }] },
  { id: 'regnbue',
    regions: [circ(140, 140, 80), halfdisc(450), halfdisc(390), halfdisc(330), halfdisc(270), halfdisc(210), halfdisc(150), cloud(190, 760, 2.5), cloud(810, 760, 2.5)],
    details: [{ f: rays(140, 140, 100, 135, 10) }] },
  { id: 'juletre',
    regions: [ground(865), rr(455, 780, 90, 120, 8), svg('M500 430 L800 800 L200 800 Z'), svg('M500 270 L730 590 L270 590 Z'), svg('M500 130 L660 380 L340 380 Z'),
      star(500, 110, 72, 31), circ(455, 330, 25), circ(560, 300, 25), circ(410, 520, 28), circ(580, 500, 28), circ(350, 730, 30), circ(500, 690, 30), circ(650, 735, 30),
      rr(95, 820, 130, 115, 10), rr(775, 800, 140, 135, 10)],
    details: [{ f: line(160, 820, 160, 935) }, { f: svg('M160 820 Q120 770 135 815 M160 820 Q200 770 185 815') },
      { f: line(845, 800, 845, 935) }, { f: line(775, 867, 915, 867) }] },
  { id: 'dinosaur',
    regions: [ground(855), circ(850, 150, 80), cloud(560, 170, 1.3), svg('M700 560 Q880 560 950 400 Q980 640 740 720 Z'),
      rr(450, 680, 78, 180, 30), rr(660, 680, 78, 180, 30), svg('M330 600 Q230 430 215 300 L330 290 Q340 430 450 520 Z'),
      ell(540, 610, 240, 150), rr(370, 700, 88, 175, 30), rr(585, 700, 88, 175, 30), ell(250, 250, 115, 78),
      circ(480, 560, 35), circ(585, 525, 27), circ(655, 600, 38)],
    details: [{ f: rays(850, 150, 100, 135, 10) }, dot(222, 232, 13), dot(158, 232, 5), { f: svg('M160 275 Q205 305 260 290') }] }
];

function build(fn) { const p = new Path2D(); fn(p); return p; }
TS.PICTURES = RAW.map((raw) => ({
  id: raw.id,
  regions: [poly(0, 0, 1000, 0, 1000, 1000, 0, 1000), ...raw.regions].map((fn) => ({
    path: build(fn),
    inv: build((p) => { p.rect(-10, -10, 1020, 1020); fn(p); })   // alt UTENFOR feltet (brukes med «evenodd»)
  })),
  details: raw.details.map((d) => ({ path: build(d.f), fill: !!d.fill, lw: d.lw || 8 }))
}));

// Tegner strekene til et bilde. Innsiden av feltene blir gjennomsiktig, så fargene under synes.
TS.drawOutline = function (c, pic, scale) {
  c.save(); c.scale(scale, scale);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.fillStyle = INK;
  for (let i = 1; i < pic.regions.length; i++) {
    c.globalCompositeOperation = 'destination-out'; c.fill(pic.regions[i].path);
    c.globalCompositeOperation = 'source-over'; c.lineWidth = 9; c.stroke(pic.regions[i].path);
  }
  for (const d of pic.details) { if (d.fill) c.fill(d.path); else { c.lineWidth = d.lw; c.stroke(d.path); } }
  c.restore();
};

// ---------- Prikk til prikk ----------
// pts: prikkene i rekkefølge. Figuren lukkes av seg selv etter siste prikk. deco: detaljer som kommer når figuren er ferdig.
const starPts = []; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 175 : 410; starPts.push([Math.round(500 + Math.cos(t) * q), Math.round(530 + Math.sin(t) * q)]); }
const heartPts = [[500, 860], [260, 630], [130, 410], [190, 220], [350, 170], [500, 290], [650, 170], [810, 220], [870, 410], [740, 630]];
function S(c, d, lw) { c.lineWidth = lw || 10; c.stroke(new Path2D(d)); }
function D(c, x, y, r, col) { c.fillStyle = col || INK; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function face(c, x, y, k) { D(c, x - 60 * k, y - 20 * k, 16 * k); D(c, x + 60 * k, y - 20 * k, 16 * k); S(c, `M${x - 70 * k} ${y + 35 * k} Q${x} ${y + 105 * k} ${x + 70 * k} ${y + 35 * k}`, 10); }

TS.DOTS = [
  { id: 'drage', color: '#FF7EB6', pts: [[500, 90], [790, 400], [500, 830], [210, 400]],
    deco(c) { S(c, 'M500 90 L500 830 M210 400 L790 400', 8); S(c, 'M500 830 Q580 870 500 910 Q420 950 500 985', 8); D(c, 500, 910, 18, '#FFD92E'); } },
  { id: 'hus', color: '#FFD92E', pts: [[190, 860], [190, 450], [500, 170], [810, 450], [810, 860]],
    deco(c) {
      c.fillStyle = '#F4433A'; c.beginPath(); c.moveTo(190, 450); c.lineTo(500, 170); c.lineTo(810, 450); c.closePath(); c.fill(); c.lineWidth = 12; c.stroke();
      c.fillStyle = '#9A5B2E'; c.fillRect(440, 620, 120, 240); c.strokeRect(440, 620, 120, 240);
      c.fillStyle = '#55C8F5'; c.fillRect(260, 540, 110, 110); c.strokeRect(260, 540, 110, 110); c.fillRect(630, 540, 110, 110); c.strokeRect(630, 540, 110, 110);
      D(c, 535, 745, 10);
    } },
  { id: 'bat', color: '#55C8F5', pts: [[480, 110], [810, 560], [910, 610], [770, 830], [230, 830], [90, 610], [480, 560]],
    deco(c) {
      c.fillStyle = '#F4433A'; c.beginPath(); c.moveTo(90, 610); c.lineTo(910, 610); c.lineTo(770, 830); c.lineTo(230, 830); c.closePath(); c.fill(); c.lineWidth = 12; c.stroke();
      S(c, 'M480 110 L480 560', 12); S(c, 'M60 900 Q140 860 220 900 T380 900 T540 900 T700 900 T860 900 T1020 900', 10);
    } },
  { id: 'fisk', color: '#FF9320', pts: [[130, 500], [330, 320], [570, 300], [720, 440], [890, 290], [890, 710], [720, 560], [570, 700], [330, 680]],
    deco(c) { D(c, 300, 450, 34, '#fff'); D(c, 295, 455, 16); S(c, 'M170 545 Q215 575 260 550', 10); S(c, 'M400 380 Q440 500 400 620', 8); } },
  { id: 'rakett', color: '#E9E4F5', pts: [[500, 70], [640, 290], [640, 620], [770, 830], [600, 760], [400, 760], [230, 830], [360, 620], [360, 290]],
    deco(c) {
      c.fillStyle = '#FF9320'; c.beginPath(); c.moveTo(410, 770); c.quadraticCurveTo(500, 1010, 590, 770); c.closePath(); c.fill(); c.lineWidth = 10; c.stroke();
      c.fillStyle = '#F4433A'; c.beginPath(); c.moveTo(500, 70); c.lineTo(640, 290); c.lineTo(360, 290); c.closePath(); c.fill(); c.lineWidth = 12; c.stroke();
      D(c, 500, 450, 78, INK); D(c, 500, 450, 62, '#55C8F5');
    } },
  { id: 'katt', color: '#FFB54A', pts: [[240, 140], [390, 290], [610, 290], [760, 140], [800, 480], [700, 730], [500, 830], [300, 730], [200, 480]],
    deco(c) {
      D(c, 390, 480, 30); D(c, 610, 480, 30); D(c, 500, 590, 20, '#FF7EB6');
      S(c, 'M500 610 L500 650 Q460 700 420 665 M500 650 Q540 700 580 665', 9);
      S(c, 'M330 590 L160 560 M330 630 L160 650 M670 590 L840 560 M670 630 L840 650', 7);
    } },
  { id: 'stjerne', color: '#FFD92E', pts: starPts, deco(c) { face(c, 500, 540, 1); } },
  { id: 'hjerte', color: '#F4433A', pts: heartPts, deco(c) { c.strokeStyle = '#fff'; S(c, 'M235 380 Q235 280 330 250', 24); c.strokeStyle = INK; } },
  { id: 'juletre', color: '#1FA85A', pts: [[500, 110], [660, 330], [560, 330], [740, 560], [620, 560], [820, 800], [180, 800], [380, 560], [260, 560], [440, 330], [340, 330]],
    deco(c) {
      c.fillStyle = '#9A5B2E'; c.fillRect(450, 805, 100, 110); c.lineWidth = 12; c.strokeRect(450, 805, 100, 110);
      [[500, 260, '#F4433A'], [440, 440, '#FFD92E'], [570, 470, '#55C8F5'], [360, 690, '#FF7EB6'], [500, 640, '#F4433A'], [640, 700, '#FFD92E']].forEach((b) => { D(c, b[0], b[1], 30, INK); D(c, b[0], b[1], 23, b[2]); });
      c.fillStyle = '#FFD92E'; const p = new Path2D(); star(500, 100, 75, 32)(p); c.fill(p); c.lineWidth = 8; c.stroke(p);
    } },
  { id: 'sommerfugl', color: '#9A4FE0', pts: [[500, 320], [650, 130], [850, 180], [870, 420], [710, 520], [830, 700], [690, 870], [500, 700], [310, 870], [170, 700], [290, 520], [130, 420], [150, 180], [350, 130]],
    deco(c) {
      D(c, 690, 330, 70, '#FF7EB6'); D(c, 310, 330, 70, '#FF7EB6'); D(c, 680, 700, 50, '#FFD92E'); D(c, 320, 700, 50, '#FFD92E');
      c.fillStyle = INK; c.beginPath(); c.ellipse(500, 500, 38, 215, 0, 0, TAU); c.fill();
      S(c, 'M490 300 Q450 200 400 190 M510 300 Q550 200 600 190', 9);
    } }
];
TS.INK = INK;
})();
