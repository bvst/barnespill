'use strict';
/* Tegning av dinosaurene og de andre dyrene (kattedyr og andre) (med kjøtt og som skjelett) og landskapet rundt dem.
   Kilden ligger i tools/dino/dino.js. Kjør `node tools/dino/build.js` etter endringer. */
window.DINO = window.DINO || {};
(function () {
const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;

// Alle mål er i «dinopiksler»: dinosauren står med føttene i (0,0) og ser mot høyre.
// diet: blad (planteeter), kjott (kjøtteter) eller fisk.
const SPECIES = {
  trex: { name: 'Tyrannosaurus rex', diet: 'kjott', biped: true, col: '#62b257', dark: '#3f8a40', belly: '#d9eea5', acc: '#3f8a40',
    bw: 66, bh: 46, tilt: 0.3, leg: 64, legW: 22, neck: 34, neckA: -0.8, neckW: 36, hw: 50, hh: 36, snout: 1.2, tail: 125, tailUp: 14, teeth: true, arms: true, pitch: 0.7 },
  triceratops: { name: 'Triceratops', diet: 'blad', col: '#f0a04b', dark: '#c9742a', belly: '#ffe0a8', acc: '#fff3d6',
    bw: 78, bh: 48, leg: 42, legW: 24, neck: 26, neckA: -0.15, neckW: 40, hw: 44, hh: 38, snout: 0.95, tail: 80, tailUp: -18, frill: true, horns: true, pitch: 0.85 },
  stegosaurus: { name: 'Stegosaurus', diet: 'blad', col: '#7bbf6a', dark: '#4c9250', belly: '#dff0b0', acc: '#ff8a4c',
    bw: 80, bh: 52, leg: 40, legW: 22, neck: 34, neckA: 0.25, neckW: 26, hw: 30, hh: 22, snout: 1.1, tail: 105, tailUp: 6, plates: true, spikes: true, pitch: 0.9 },
  brachiosaurus: { name: 'Brachiosaurus', diet: 'blad', col: '#6db6d9', dark: '#3f86ad', belly: '#d6effa', acc: '#3f86ad',
    bw: 82, bh: 50, leg: 70, legW: 24, neck: 150, neckA: -1.15, neckW: 30, hw: 32, hh: 24, snout: 1.0, tail: 110, tailUp: -30, bump: true, tilt: 0.12, pitch: 0.6 },
  ankylosaurus: { name: 'Ankylosaurus', diet: 'blad', col: '#c9a26b', dark: '#96703f', belly: '#f1dcb4', acc: '#7d5a2e',
    bw: 84, bh: 42, leg: 30, legW: 22, neck: 20, neckA: 0.1, neckW: 34, hw: 36, hh: 28, snout: 0.9, tail: 95, tailUp: 4, scutes: true, club: true, pitch: 0.95 },
  velociraptor: { name: 'Velociraptor', diet: 'kjott', biped: true, col: '#e8743b', dark: '#b84f1f', belly: '#ffd9a8', acc: '#3aa6b9',
    bw: 44, bh: 28, tilt: 0.2, leg: 46, legW: 13, neck: 34, neckA: -0.95, neckW: 18, hw: 34, hh: 22, snout: 1.25, tail: 100, tailUp: 22, teeth: true, arms: true, feathers: true, pitch: 1.5 },
  parasaurolophus: { name: 'Parasaurolophus', diet: 'blad', biped: true, col: '#b58ad6', dark: '#8559ab', belly: '#ead9f7', acc: '#ff7aa8',
    bw: 68, bh: 44, tilt: 0.22, leg: 58, legW: 20, neck: 50, neckA: -1.0, neckW: 26, hw: 36, hh: 26, snout: 1.25, tail: 115, tailUp: 8, crest: true, arms: true, pitch: 1.05 },
  spinosaurus: { name: 'Spinosaurus', diet: 'fisk', biped: true, col: '#4fb3a5', dark: '#2f8478', belly: '#cdeee4', acc: '#ff7b54',
    bw: 76, bh: 42, tilt: 0.18, leg: 54, legW: 21, neck: 40, neckA: -0.6, neckW: 28, hw: 34, hh: 24, snout: 1.9, tail: 130, tailUp: 6, teeth: true, arms: true, sail: true, pitch: 0.75 },
};
const IDS = Object.keys(SPECIES);
// Andre dyr. De brukes bare i Dinograveren (DINO.ANIMAL_IDS); DINO.IDS er fortsatt bare dinosaurene.
// Ekstra valg: plain (ingen dinoflekker), tailW/tailEnd (tynn hale), tuft, ears (round, point, tuft, long, small, big),
// mane, neckMane, stripes, patches, dots og rosettes (farge på flekkene), tear, ruff, trunk, tusks, nhorn, ossicones, nose, hoof, far (farge på beina bak), squeak.
const ANIMALS = {
  love: { name: 'Løve', diet: 'kjott', col: '#e2a84b', dark: '#b97a2a', belly: '#f6dfa6', acc: '#8a4f1d', plain: true,
    bw: 62, bh: 36, leg: 44, legW: 17, neck: 18, neckA: -0.55, neckW: 30, hw: 40, hh: 36, snout: 0.75, tail: 80, tailUp: -30, tailW: 9, tuft: '#8a4f1d',
    mane: true, ears: 'round', teeth: true, nose: '#4a2f1a', pitch: 0.8 },
  sebra: { name: 'Sebra', diet: 'blad', col: '#f6f5f0', dark: '#33333a', far: '#c4c3bd', belly: '#ffffff', acc: '#33333a', plain: true,
    bw: 60, bh: 34, leg: 50, legW: 13, neck: 34, neckA: -0.85, neckW: 24, hw: 36, hh: 24, snout: 1.1, tail: 50, tailUp: -35, tailW: 6, tuft: '#33333a',
    stripes: true, neckMane: true, ears: 'small', nose: '#33333a', hoof: '#33333a', pitch: 1.3 },
  elefant: { name: 'Elefant', diet: 'blad', col: '#9fa9b5', dark: '#77818d', belly: '#c3cbd4', acc: '#fff8e6', plain: true,
    bw: 78, bh: 54, leg: 50, legW: 26, neck: 16, neckA: -0.25, neckW: 50, hw: 50, hh: 50, snout: 0.45, tail: 50, tailUp: -40, tailW: 7, tuft: '#77818d',
    ears: 'big', trunk: true, tusks: true, pitch: 0.55 },
  ulv: { name: 'Ulv', diet: 'kjott', col: '#9aa3ad', dark: '#6c7680', belly: '#e6eaee', acc: '#6c7680', plain: true,
    bw: 54, bh: 30, leg: 46, legW: 13, neck: 20, neckA: -0.6, neckW: 24, hw: 34, hh: 28, snout: 1.0, tail: 60, tailUp: -14, tailW: 22, tailEnd: 9,
    ears: 'point', teeth: true, nose: '#2b2b33', pitch: 1.2 },
  sjiraff: { name: 'Sjiraff', diet: 'blad', col: '#f2c75c', dark: '#b5762c', belly: '#fbe7a8', acc: '#a3662a', plain: true,
    bw: 56, bh: 34, tilt: 0.15, leg: 84, legW: 14, neck: 125, neckA: -1.25, neckW: 24, hw: 34, hh: 24, snout: 1.05, tail: 55, tailUp: -35, tailW: 6, tuft: '#6e4420',
    patches: true, ossicones: true, ears: 'small', nose: '#6e4420', hoof: '#6e4420', pitch: 1.1 },
  krokodille: { name: 'Krokodille', diet: 'kjott', col: '#5e9b4a', dark: '#3d7236', belly: '#dfe9a6', acc: '#3d7236',
    bw: 80, bh: 26, leg: 20, legW: 18, neck: 14, neckA: 0.05, neckW: 30, hw: 34, hh: 24, snout: 2.1, tail: 130, tailUp: 0, teeth: true, scutes: true, pitch: 0.7 },
  neshorn: { name: 'Neshorn', diet: 'blad', col: '#a7a39b', dark: '#7d7972', belly: '#c9c5bd', acc: '#f1ead8', plain: true,
    bw: 80, bh: 46, leg: 38, legW: 24, neck: 20, neckA: 0.1, neckW: 42, hw: 46, hh: 34, snout: 1.0, tail: 40, tailUp: -25, tailW: 7, tuft: '#7d7972',
    ears: 'small', nhorn: true, pitch: 0.75 },
  tiger: { name: 'Tiger', diet: 'kjott', col: '#f08a2c', dark: '#2b2118', far: '#c4641a', belly: '#fff1dc', acc: '#2b2118', plain: true,
    bw: 66, bh: 36, leg: 42, legW: 18, neck: 18, neckA: -0.55, neckW: 30, hw: 40, hh: 36, snout: 0.75, tail: 85, tailUp: -28, tailW: 10, tuft: '#2b2118',
    stripes: true, ears: 'round', teeth: true, nose: '#4a2f1a', pitch: 0.75 },
  gepard: { name: 'Gepard', diet: 'kjott', col: '#f2c466', dark: '#b98a35', belly: '#fff3d6', acc: '#3a2a1a', plain: true,
    bw: 56, bh: 28, leg: 54, legW: 12, neck: 20, neckA: -0.7, neckW: 22, hw: 30, hh: 27, snout: 0.7, tail: 85, tailUp: -25, tailW: 8, tuft: '#3a2a1a',
    dots: '#3a2a1a', tear: true, ears: 'round', teeth: true, nose: '#3a2a1a', pitch: 1.35 },
  leopard: { name: 'Leopard', diet: 'kjott', col: '#e9b24c', dark: '#b98032', belly: '#fbe9c2', acc: '#3a2a1a', plain: true,
    bw: 60, bh: 34, leg: 40, legW: 16, neck: 18, neckA: -0.55, neckW: 28, hw: 37, hh: 33, snout: 0.75, tail: 88, tailUp: -22, tailW: 9, tuft: '#3a2a1a',
    rosettes: '#3a2a1a', ears: 'round', teeth: true, nose: '#4a2f1a', pitch: 0.95 },
  snoleopard: { name: 'Snøleopard', diet: 'kjott', col: '#dfe0dc', dark: '#a9aba8', belly: '#ffffff', acc: '#5b5d63', plain: true,
    bw: 58, bh: 34, leg: 38, legW: 17, neck: 18, neckA: -0.55, neckW: 28, hw: 37, hh: 33, snout: 0.7, tail: 92, tailUp: -16, tailW: 18, tailEnd: 13,
    rosettes: '#5b5d63', ears: 'round', teeth: true, nose: '#c98a8a', pitch: 1.0 },
  panter: { name: 'Svart panter', diet: 'kjott', col: '#3b3b47', dark: '#25252e', belly: '#4d4d5c', acc: '#25252e', plain: true,
    bw: 60, bh: 33, leg: 42, legW: 16, neck: 18, neckA: -0.55, neckW: 28, hw: 37, hh: 33, snout: 0.75, tail: 88, tailUp: -24, tailW: 9,
    ears: 'round', teeth: true, nose: '#8a6474', pitch: 0.85 },
  gaupe: { name: 'Gaupe', diet: 'kjott', col: '#cf9f62', dark: '#9c7038', belly: '#f7e6c8', acc: '#2b2118', plain: true,
    bw: 48, bh: 30, leg: 46, legW: 14, neck: 16, neckA: -0.6, neckW: 26, hw: 34, hh: 32, snout: 0.65, tail: 20, tailUp: 2, tailW: 13, tailEnd: 9, tuft: '#2b2118',
    dots: '#7a5326', ruff: true, ears: 'tuft', teeth: true, nose: '#8a5a4a', pitch: 1.3 },
  kanin: { name: 'Kanin', diet: 'blad', col: '#e9d9c4', dark: '#c2ab8d', belly: '#ffffff', acc: '#ffb3c1', plain: true,
    bw: 34, bh: 26, leg: 14, legW: 12, neck: 10, neckA: -0.6, neckW: 22, hw: 30, hh: 28, snout: 0.6, tail: 16, tailUp: 6, tailW: 22, tailEnd: 18,
    ears: 'long', nose: '#ff8fa3', squeak: true, pitch: 2.2 },
};
const ANIMAL_IDS = Object.keys(ANIMALS);
Object.assign(SPECIES, ANIMALS);
for (const id in SPECIES) SPECIES[id].id = id;
const BONE = '#f7efd9', BONE_LINE = '#a38f63';

function qp(a, m, b, k) { const u = 1 - k; return { x: u * u * a.x + 2 * u * k * m.x + k * k * b.x, y: u * u * a.y + 2 * u * k * m.y + k * k * b.y }; }

// Regner ut hvor kroppsdelene er. p: { t, walk (fase), moving (0..1), nod }
function rig(sp, p) {
  p = p || {};
  const t = p.t || 0, mv = p.moving || 0;
  const bob = Math.sin((p.walk || 0) * 2) * 2.5 * mv + Math.sin(t * 2) * 1.2;
  const tilt = sp.tilt || 0;
  const by = -(sp.leg + sp.bh * 0.6) + bob;
  const B = { x: 0, y: by };
  const n0 = { x: sp.bw * 0.62, y: by - sp.bh * 0.3 - sp.bw * 0.62 * Math.sin(tilt) };
  const na = sp.neckA + (p.nod || 0);
  const hd = { x: n0.x + Math.cos(na) * sp.neck, y: n0.y + Math.sin(na) * sp.neck };
  const t0 = { x: -sp.bw * 0.7, y: by + sp.bw * 0.5 * Math.sin(tilt) };
  const wag = Math.sin(t * 2.4 + (p.walk || 0)) * (6 + 6 * mv);
  const tip = { x: t0.x - sp.tail, y: t0.y - sp.tailUp + wag };
  const tm = { x: t0.x - sp.tail * 0.5, y: t0.y - sp.tailUp * 0.15 - wag * 0.4 };
  const hipY = by + sp.bh * 0.25;
  const legs = sp.biped
    ? [{ x: -sp.bw * 0.08, far: true, ph: Math.PI }, { x: -sp.bw * 0.08, far: false, ph: 0 }]
    : [{ x: sp.bw * 0.46, far: true, ph: Math.PI }, { x: -sp.bw * 0.46, far: true, ph: 0 },
       { x: sp.bw * 0.46, far: false, ph: 0 }, { x: -sp.bw * 0.46, far: false, ph: Math.PI }];
  for (const l of legs) {
    const ph = (p.walk || 0) + l.ph;
    l.hy = hipY;
    l.fx = l.x + (l.far ? sp.legW * 0.45 : 0) + Math.sin(ph) * sp.leg * 0.32 * mv;
    l.fy = -Math.max(0, Math.cos(ph)) * sp.leg * 0.16 * mv;
  }
  return { B, n0, hd, t0, tip, tm, legs, tilt, by };
}
// Omtrentlig ramme rundt dinosauren (for å tilpasse størrelsen).
function bounds(sp) {
  const r = rig(sp, {});
  const left = r.t0.x - sp.tail - 6;
  const right = Math.max(r.hd.x + sp.hw * (0.5 + sp.snout * 0.85), sp.bw);
  let top = Math.min(r.hd.y - sp.hh * (sp.ears === 'long' ? 1.9 : sp.horns || sp.crest ? 1.5 : sp.mane || sp.ossicones || sp.nhorn ? 1.1 : 0.7), r.by - sp.bh * (sp.sail ? 2.3 : sp.plates ? 1.6 : 1.05));
  return { left, right, top, bottom: 0, w: right - left, h: -top, cx: (left + right) / 2, cy: top / 2 };
}

function blobs(c, a, m, b, w0, w1, n) {
  c.beginPath();
  for (let i = 0; i <= n; i++) { const k = i / n, q = qp(a, m, b, k), r = lerp(w0, w1, k) / 2; c.moveTo(q.x + r, q.y); c.arc(q.x, q.y, r, 0, TAU); }
  c.fill();
}
function tri(c, x, y, ang, len, w) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, -w / 2); c.quadraticCurveTo(len * 0.6, -w * 0.2, len, 0); c.quadraticCurveTo(len * 0.6, w * 0.2, 0, w / 2); c.closePath();
  c.restore();
}
// Punkt på ryggen (toppen av kroppen) for k fra -1 (bak) til 1 (foran).
function backPt(sp, r, k) {
  const a = Math.acos(k), x = Math.cos(a) * sp.bw, y = -Math.sin(a) * sp.bh;
  const cs = Math.cos(-r.tilt), sn = Math.sin(-r.tilt);
  return { x: r.B.x + x * cs - y * sn, y: r.B.y + x * sn + y * cs, n: Math.atan2(-Math.sin(a) * sp.bw, Math.cos(a) * sp.bh) - Math.PI / 2 - r.tilt };
}
function plateList(sp, r) {
  const out = [];
  if (sp.plates) {
    for (const [k, s] of [[-0.82, 0.55], [-0.5, 0.8], [-0.12, 1], [0.28, 0.85], [0.62, 0.6]]) { const q = backPt(sp, r, k); out.push({ x: q.x, y: q.y, s, a: -Math.PI / 2 - r.tilt + k * 0.35 }); }
    for (const [k, s] of [[0.18, 0.5], [0.42, 0.38]]) { const q = qp(r.t0, r.tm, r.tip, k); out.push({ x: q.x, y: q.y - 8, s, a: -Math.PI / 2 - 0.4 }); }
  }
  return out;
}
function plateShape(c, pl, size) {
  c.save(); c.translate(pl.x, pl.y); c.rotate(pl.a + Math.PI / 2); const s = size * pl.s;
  c.beginPath(); c.moveTo(-s * 0.55, s * 0.25); c.quadraticCurveTo(-s * 0.6, -s * 0.5, 0, -s); c.quadraticCurveTo(s * 0.6, -s * 0.5, s * 0.55, s * 0.25); c.closePath();
  c.restore();
}
function sailShape(c, sp, r) {
  const a = backPt(sp, r, -0.85), b = backPt(sp, r, 0.8), h = sp.bh * 1.35;
  c.beginPath(); c.moveTo(a.x, a.y + 8);
  c.bezierCurveTo(a.x + 10, a.y - h * 1.05, b.x - 20, b.y - h * 1.25, b.x, b.y + 8); c.closePath();
  return { a, b, h };
}

// Hodet tegnes i egne koordinater: (0,0) er midt i hodeskallen, snuten peker mot +x.
function headShape(c, sp) {
  const hw = sp.hw, hh = sp.hh, s = sp.snout;
  c.beginPath();
  c.ellipse(0, 0, hw * 0.5, hh * 0.5, 0, 0, TAU);
  c.ellipse(hw * 0.42 * s, hh * 0.06, hw * 0.44 * s, hh * 0.36, 0, 0, TAU);
}
function jawShape(c, sp) {
  const hw = sp.hw, hh = sp.hh, s = sp.snout;
  c.beginPath(); c.ellipse(hw * 0.36 * s, hh * 0.1, hw * 0.44 * s, hh * 0.2, 0, 0, TAU);
}

// Tegner dinosauren. o: { t, walk, moving, mouth (0..1), blink, nod, sil (farge for silhuett), mud (0..1), sad, happy }
function draw(c, id, o) {
  const sp = SPECIES[id]; o = o || {};
  const r = rig(sp, o), sil = o.sil;
  const C = (col) => sil || col;
  const far = sil || sp.far || sp.dark;
  c.lineCap = 'round'; c.lineJoin = 'round';

  const leg = (l) => {
    const col = l.far ? far : C(sp.col);
    c.strokeStyle = col; c.lineWidth = sp.legW;
    c.beginPath(); c.moveTo(l.x + (l.far ? sp.legW * 0.45 : 0), l.hy);
    c.quadraticCurveTo(l.x + (sp.biped ? -sp.legW * 0.5 : 0) + (l.far ? sp.legW * 0.45 : 0), (l.hy + l.fy) / 2, l.fx, l.fy - sp.legW * 0.5); c.stroke();
    c.fillStyle = sp.hoof && !sil ? sp.hoof : col; c.beginPath(); c.ellipse(l.fx + sp.legW * 0.28, l.fy - sp.legW * 0.32, sp.legW * 0.78, sp.legW * 0.36, 0, 0, TAU); c.fill();
    if (!sil && !l.far && !sp.hoof) { c.fillStyle = '#fff8e0'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(l.fx + sp.legW * (0.35 + i * 0.3), l.fy - sp.legW * 0.14, sp.legW * 0.11, 0, TAU); c.fill(); } }
  };
  for (const l of r.legs) if (l.far) leg(l);

  // hale
  c.fillStyle = C(sp.col); blobs(c, r.t0, r.tm, r.tip, sp.tailW || sp.bh * 1.0, sp.tailEnd || 6, 22);
  if (sp.tuft) { c.fillStyle = C(sp.tuft); c.beginPath(); c.ellipse(r.tip.x, r.tip.y, 11, 8, 0.5, 0, TAU); c.fill(); }
  if (sp.spikes) { c.fillStyle = C('#fff3d6'); for (const k of [0.84, 0.95]) { const q = qp(r.t0, r.tm, r.tip, k); tri(c, q.x, q.y, -Math.PI / 2 - 0.5, 26, 8); c.fill(); tri(c, q.x, q.y, Math.PI / 2 + 0.6, 20, 7); c.fill(); } }
  if (sp.club) { c.fillStyle = C(sp.acc); c.beginPath(); c.ellipse(r.tip.x, r.tip.y, 17, 13, 0, 0, TAU); c.fill(); }
  // plater og seil bak kroppen
  if (sp.sail) {
    c.fillStyle = C(sp.acc); const s = sailShape(c, sp, r); c.fill();
    if (!sil) { c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; for (let i = 1; i < 7; i++) { const k = -0.85 + i * (1.65 / 7), q = backPt(sp, r, k); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + (k * 8), q.y - s.h * 1.2); c.stroke(); } c.restore(); }
  }
  for (const pl of plateList(sp, r)) { c.fillStyle = C(sp.acc); plateShape(c, pl, 40); c.fill(); }
  // hals
  const nd = { x: (r.hd.x - r.n0.x) / sp.neck, y: (r.hd.y - r.n0.y) / sp.neck };      // retningen på halsen
  if (sp.neckMane) { const o = sp.neckW * 0.5; c.strokeStyle = C(sp.dark); c.lineWidth = 9; c.beginPath(); c.moveTo(r.n0.x + nd.y * o, r.n0.y - nd.x * o); c.lineTo(r.hd.x + nd.y * o, r.hd.y - nd.x * o); c.stroke(); }
  c.strokeStyle = C(sp.col); c.lineWidth = sp.neckW;
  c.beginPath(); c.moveTo(r.n0.x - sp.bw * 0.2, r.n0.y + sp.bh * 0.25); c.lineTo(r.n0.x, r.n0.y); c.lineTo(r.hd.x, r.hd.y); c.stroke();
  if (!sil && sp.stripes) {
    c.strokeStyle = sp.dark; c.lineWidth = 4; c.lineCap = 'butt';
    for (let d = 7; d < sp.neck - 6; d += 10) { const x = r.n0.x + nd.x * d, y = r.n0.y + nd.y * d, o = sp.neckW * 0.5; c.beginPath(); c.moveTo(x + nd.y * o, y - nd.x * o); c.lineTo(x - nd.y * o * 0.5, y + nd.x * o * 0.5); c.stroke(); }
    c.lineCap = 'round';
  }
  if (!sil && sp.patches) {
    c.fillStyle = sp.acc;
    for (let d = 10, i = 0; d < sp.neck - 8; d += 15, i++) { const o = (i % 2 ? 0.2 : -0.2) * sp.neckW; c.beginPath(); c.ellipse(r.n0.x + nd.x * d + nd.y * o, r.n0.y + nd.y * d - nd.x * o, 6.5, 5.5, i, 0, TAU); c.fill(); }
  }
  // kropp
  c.save(); c.translate(r.B.x, r.B.y); c.rotate(-r.tilt);
  c.fillStyle = C(sp.col); c.beginPath(); c.ellipse(0, 0, sp.bw, sp.bh, 0, 0, TAU); c.fill();
  if (!sil) {
    c.save(); c.clip();
    c.fillStyle = sp.belly; c.beginPath(); c.ellipse(sp.bw * 0.1, sp.bh * 0.85, sp.bw * 0.95, sp.bh * 0.6, 0, 0, TAU); c.fill();
    if (!sp.plain) {
      c.fillStyle = sp.dark; c.globalAlpha = 0.45;
      for (const [x, y, s] of [[-0.5, -0.45, 0.16], [-0.15, -0.6, 0.2], [0.25, -0.5, 0.15], [-0.7, -0.1, 0.11], [0.55, -0.25, 0.1]]) { c.beginPath(); c.ellipse(x * sp.bw, y * sp.bh, s * sp.bw, s * sp.bh * 1.1, 0, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    if (sp.stripes) {
      c.strokeStyle = sp.dark; c.lineWidth = sp.bw * 0.1; c.lineCap = 'butt';
      for (let i = -4; i <= 4; i++) { const x = i * sp.bw * 0.22; c.beginPath(); c.moveTo(x - sp.bw * 0.05, -sp.bh * 1.1); c.quadraticCurveTo(x + sp.bw * 0.09, -sp.bh * 0.3, x - sp.bw * 0.03, sp.bh * (i % 2 ? 0.7 : 0.4)); c.stroke(); }
      c.lineCap = 'round';
    }
    if (sp.dots || sp.rosettes) {
      c.fillStyle = c.strokeStyle = sp.dots || sp.rosettes; c.lineWidth = sp.bw * 0.035;
      for (let gy = -3; gy <= 1; gy++) for (let gx = -4; gx <= 4; gx++) {
        const x = (gx * 0.21 + (gy & 1) * 0.1) * sp.bw, y = (gy * 0.3 + 0.1 + Math.sin(gx * 2.3) * 0.05) * sp.bh;
        c.beginPath();
        if (sp.dots) { c.arc(x, y, sp.bw * 0.038, 0, TAU); c.fill(); } else { c.arc(x, y, sp.bw * 0.055, gx + gy, gx + gy + 4.6); c.stroke(); }
      }
    }
    if (sp.patches) {
      c.fillStyle = sp.acc;
      for (const [x, y, s] of [[-0.72, -0.35, 0.17], [-0.38, -0.62, 0.19], [-0.3, 0.05, 0.2], [0.05, -0.4, 0.2], [0.12, 0.3, 0.16], [0.45, -0.62, 0.17], [0.5, 0.0, 0.19], [0.82, -0.3, 0.13], [-0.7, 0.25, 0.13]]) { c.beginPath(); c.ellipse(x * sp.bw, y * sp.bh, s * sp.bw, s * sp.bw * 0.85, x * 3, 0, TAU); c.fill(); }
    }
    if (sp.scutes) { c.fillStyle = sp.acc; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { c.beginPath(); c.arc((-0.78 + i * 0.26 + j * 0.13) * sp.bw, (-0.72 + j * 0.34) * sp.bh, sp.bh * 0.13, 0, TAU); c.fill(); } }
    if (o.mud) { c.fillStyle = '#7a5230'; c.globalAlpha = Math.min(1, o.mud); for (const [x, y, s] of [[-0.45, 0.62, 0.2], [0.15, 0.75, 0.24], [0.6, 0.45, 0.15], [-0.78, 0.3, 0.12], [-0.1, 0.3, 0.1], [0.35, 0.2, 0.08]]) { c.beginPath(); c.ellipse(x * sp.bw, y * sp.bh, s * sp.bw, s * sp.bh, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    c.restore();
  }
  c.restore();
  for (const l of r.legs) if (!l.far) leg(l);
  // armer
  if (sp.arms) {
    const ax = r.n0.x - sp.bw * 0.05, ay = r.n0.y + sp.bh * 0.75, sw = Math.sin((o.walk || 0)) * 0.3 * (o.moving || 0) + (o.mouth || 0) * 0.3;
    c.strokeStyle = C(sp.col); c.lineWidth = sp.legW * 0.42;
    const L = sp.legW * (sp.feathers ? 1.5 : 1.0);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + Math.cos(0.5 - sw) * L, ay + Math.sin(0.5 - sw) * L); c.lineTo(ax + Math.cos(0.5 - sw) * L + L * 0.6, ay + Math.sin(0.5 - sw) * L - L * 0.15); c.stroke();
    if (sp.feathers && !sil) { c.fillStyle = sp.acc; for (let i = 0; i < 3; i++) { tri(c, ax + 4 + i * 5, ay + 6 + i * 4, 2.2, 16, 7); c.fill(); } }
  }
  // hode
  const mouth = o.mouth || 0;
  c.save(); c.translate(r.hd.x, r.hd.y); c.rotate((sp.headA || 0) + (o.nod || 0) * 0.5 - mouth * 0.12);
  const hw = sp.hw, hh = sp.hh, s = sp.snout;
  if (sp.frill) {
    c.fillStyle = C(sp.dark); c.beginPath(); c.ellipse(-hw * 0.42, -hh * 0.3, hh * 0.75, hh * 1.05, -0.35, 0, TAU); c.fill();
    if (!sil) { c.fillStyle = sp.col; c.beginPath(); c.ellipse(-hw * 0.4, -hh * 0.3, hh * 0.5, hh * 0.8, -0.35, 0, TAU); c.fill(); }
  }
  if (sp.crest) { c.fillStyle = C(sp.acc); blobs(c, { x: 0, y: -hh * 0.2 }, { x: -hw * 0.5, y: -hh * 0.9 }, { x: -hw * 1.25, y: -hh * 1.1 }, hh * 0.5, hh * 0.3, 12); }
  if (sp.feathers) { c.fillStyle = C(sp.acc); for (let i = 0; i < 3; i++) { tri(c, -hw * 0.2 - i * 3, -hh * 0.3, -2.3 - i * 0.3, hh * 0.9, hh * 0.4); c.fill(); } }
  if (sp.mane) {
    c.fillStyle = C(sp.acc); c.beginPath(); c.arc(-hw * 0.12, 0, hh * 0.72, 0, TAU);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = -hw * 0.12 + Math.cos(a) * hh * 0.68, y = Math.sin(a) * hh * 0.68; c.moveTo(x + hh * 0.3, y); c.arc(x, y, hh * 0.3, 0, TAU); }
    c.fill();
  }
  if (sp.ears === 'round') {
    c.fillStyle = C(sp.col); c.beginPath(); c.arc(-hw * 0.2, -hh * 0.5, hh * 0.24, 0, TAU); c.fill();
    if (!sil) { c.fillStyle = sp.dark; c.beginPath(); c.arc(-hw * 0.2, -hh * 0.5, hh * 0.13, 0, TAU); c.fill(); }
  } else if (sp.ears === 'point' || sp.ears === 'tuft') {
    c.fillStyle = far; tri(c, -hw * 0.08, -hh * 0.3, -1.45, hh * 0.75, hh * 0.45); c.fill();
    c.fillStyle = C(sp.col); tri(c, -hw * 0.26, -hh * 0.25, -1.8, hh * 0.8, hh * 0.5); c.fill();
    if (sp.ears === 'tuft') {      // gaupa har svarte dusker på ørene
      c.strokeStyle = C(sp.acc); c.lineWidth = 3.5;
      for (const [x, y, a] of [[-0.08, -0.3, -1.45], [-0.26, -0.25, -1.8]]) { const ex = hw * x + Math.cos(a) * hh * 0.72, ey = hh * y + Math.sin(a) * hh * 0.72; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + Math.cos(a) * hh * 0.22, ey + Math.sin(a) * hh * 0.22); c.stroke(); }
    }
  } else if (sp.ears === 'long') {
    c.fillStyle = far; c.beginPath(); c.ellipse(hw * 0.02, -hh * 1.0, hh * 0.19, hh * 0.68, 0.12, 0, TAU); c.fill();
    c.fillStyle = C(sp.col); c.beginPath(); c.ellipse(-hw * 0.22, -hh * 1.0, hh * 0.21, hh * 0.72, -0.22, 0, TAU); c.fill();
    if (!sil) { c.fillStyle = sp.acc; c.beginPath(); c.ellipse(-hw * 0.22, -hh * 1.0, hh * 0.1, hh * 0.5, -0.22, 0, TAU); c.fill(); }
  } else if (sp.ears === 'small') {
    c.fillStyle = C(sp.col); c.beginPath(); c.ellipse(-hw * 0.28, -hh * 0.5, hh * 0.17, hh * 0.34, -0.6, 0, TAU); c.fill();
  }
  if (sp.ossicones) {
    c.strokeStyle = C(sp.col); c.lineWidth = 5;
    for (const x of [-0.12, 0.08]) { c.beginPath(); c.moveTo(hw * x, -hh * 0.35); c.lineTo(hw * (x - 0.05), -hh * 0.95); c.stroke(); }
    c.fillStyle = C(sp.tuft); for (const x of [-0.12, 0.08]) { c.beginPath(); c.arc(hw * (x - 0.05), -hh * 0.98, 4.5, 0, TAU); c.fill(); }
  }
  if (sp.tusks) { c.fillStyle = C(sp.acc); tri(c, hw * 0.22, hh * 0.28, 0.95, hh * 0.85, hh * 0.2); c.fill(); }
  if (sp.ruff) { c.fillStyle = C(sp.belly); for (const a of [1.9, 2.3, 2.7]) { tri(c, -hw * 0.12, hh * 0.2, a, hh * 0.62, hh * 0.3); c.fill(); } }
  // underkjeve
  c.save(); c.translate(-hw * 0.1, hh * 0.18); c.rotate(mouth * 0.55);
  c.fillStyle = C(sp.col); jawShape(c, sp); c.fill();
  if (!sil && mouth > 0.08) {
    c.fillStyle = '#b8323f'; c.beginPath(); c.ellipse(hw * 0.38 * s, hh * 0.04, hw * 0.36 * s, hh * 0.13, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff8fa3'; c.beginPath(); c.ellipse(hw * 0.3 * s, hh * 0.09, hw * 0.2 * s, hh * 0.07, 0, 0, TAU); c.fill();
    if (sp.teeth) { c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { tri(c, hw * s * (0.3 + i * 0.13), hh * 0.0, -Math.PI / 2, hh * 0.17, hh * 0.13); c.fill(); } }
  }
  c.restore();
  c.fillStyle = C(sp.col); headShape(c, sp); c.fill();
  if (sp.bump) { c.beginPath(); c.arc(hw * 0.05, -hh * 0.42, hh * 0.3, 0, TAU); c.fill(); }
  if (sp.trunk) {      // snabelen løfter seg når elefanten trompeterer
    c.fillStyle = C(sp.col);
    blobs(c, { x: hw * 0.36, y: hh * 0.08 }, { x: hw * (0.8 + mouth * 0.5), y: hh * (0.85 - mouth * 0.6) }, { x: hw * (0.55 + mouth * 0.9), y: hh * (1.5 - mouth * 2.1) }, hh * 0.44, hh * 0.2, 16);
  }
  if (sp.ears === 'big') {
    c.fillStyle = C(sp.dark); c.beginPath(); c.ellipse(-hw * 0.3, hh * 0.05, hw * 0.34, hh * 0.6, 0.15, 0, TAU); c.fill();
    if (!sil) { c.fillStyle = sp.belly; c.beginPath(); c.ellipse(-hw * 0.28, hh * 0.05, hw * 0.24, hh * 0.48, 0.15, 0, TAU); c.fill(); }
  }
  if (sp.nhorn) { c.fillStyle = C(sp.acc); tri(c, hw * 0.68 * s, -hh * 0.2, -1.15, hh * 0.95, hh * 0.34); c.fill(); tri(c, hw * 0.42 * s, -hh * 0.3, -1.3, hh * 0.45, hh * 0.26); c.fill(); }
  if (sp.horns) {
    c.fillStyle = C(sp.acc);
    tri(c, hw * 0.12, -hh * 0.38, -0.75, hh * 1.25, hh * 0.3); c.fill();
    tri(c, hw * 0.62 * s, -hh * 0.26, -1.1, hh * 0.5, hh * 0.26); c.fill();
    c.fillStyle = C(sp.dark); c.beginPath(); c.ellipse(hw * 0.86 * s, hh * 0.2, hw * 0.12, hh * 0.2, 0.3, 0, TAU); c.fill();
  }
  if (!sil) {
    if (sp.teeth) { c.fillStyle = '#fff'; const n = Math.round(4 * s); for (let i = 0; i < n; i++) { tri(c, hw * s * (0.25 + i * 0.6 / n), hh * 0.36, Math.PI / 2, hh * (0.12 + mouth * 0.1), hh * 0.12); c.fill(); } }
    // øye
    const ex = hw * 0.12, ey = -hh * 0.13, er = Math.max(5, hh * 0.21);
    if (o.blink || o.happy) {
      c.strokeStyle = '#2b2140'; c.lineWidth = 2.5; c.beginPath();
      if (o.happy) c.arc(ex, ey + er * 0.3, er * 0.7, Math.PI * 1.15, Math.PI * 1.85); else { c.moveTo(ex - er * 0.7, ey); c.lineTo(ex + er * 0.7, ey); }
      c.stroke();
    } else {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.fill();
      c.fillStyle = '#2b2140'; c.beginPath(); c.arc(ex + er * 0.22, ey + (o.sad ? er * 0.2 : 0), er * 0.58, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + er * 0.42, ey - er * 0.25, er * 0.2, 0, TAU); c.fill();
      if (o.sad) { c.strokeStyle = sp.dark; c.lineWidth = 3; c.beginPath(); c.moveTo(ex - er * 1.2, ey - er * 0.9); c.lineTo(ex + er * 0.9, ey - er * 1.5); c.stroke(); }
    }
    if (sp.tear) { c.strokeStyle = sp.acc; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex + er * 0.5, ey + er * 0.8); c.quadraticCurveTo(hw * 0.3, hh * 0.12, hw * 0.34 * s, hh * 0.32); c.stroke(); }
    c.fillStyle = 'rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(hw * 0.0, hh * 0.18, hh * 0.16, hh * 0.1, 0, 0, TAU); c.fill();
    if (sp.nose) { c.fillStyle = sp.nose; c.beginPath(); c.ellipse(hw * 0.82 * s, -hh * 0.06, hh * 0.11, hh * 0.09, 0, 0, TAU); c.fill(); }
    else if (!sp.trunk) { c.fillStyle = sp.dark; c.beginPath(); c.arc(hw * 0.72 * s, -hh * 0.08, Math.max(1.6, hh * 0.05), 0, TAU); c.fill(); }
    if (mouth < 0.08) { c.strokeStyle = sp.dark; c.lineWidth = 2.5; c.beginPath(); c.moveTo(hw * 0.2 * s, hh * 0.3); c.quadraticCurveTo(hw * 0.55 * s, hh * (o.sad ? 0.3 : 0.44), hw * 0.8 * s, hh * 0.26); c.stroke(); }
  }
  c.restore();
}

// ---------- Skjelett ----------
function bone(c, x1, y1, x2, y2, w) {
  for (const [col, e] of [[BONE_LINE, 4], [BONE, 0]]) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w + e; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    for (const [x, y] of [[x1, y1], [x2, y2]]) { c.beginPath(); c.arc(x, y, w * 0.8 + e / 2, 0, TAU); c.fill(); }
  }
}
function fillLine(c) { c.fillStyle = BONE; c.fill(); c.strokeStyle = BONE_LINE; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(); }
function vert(c, x, y, r, spike, ang) {
  if (spike) { c.strokeStyle = BONE_LINE; c.lineWidth = Math.max(4, r * 0.9); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * spike, y + Math.sin(ang) * spike); c.stroke();
    c.strokeStyle = BONE; c.lineWidth = Math.max(2, r * 0.9 - 2.5); c.stroke(); }
  c.beginPath(); c.arc(x, y, r, 0, TAU); fillLine(c);
}
const PARTS = ['head', 'body', 'tail', 'legs'];
// Tegner skjelettet, eller bare én del (o.part: head, body, tail eller legs).
function drawSkeleton(c, id, o) {
  const sp = SPECIES[id]; o = o || {};
  const r = rig(sp, { t: 0 }), only = o.part;
  c.lineJoin = 'round';
  if (!only || only === 'tail') {
    const n = Math.round(sp.tail / 11);
    for (let i = n; i >= 1; i--) { const k = i / n, q = qp(r.t0, r.tm, r.tip, k); if (sp.tailW && sp.tailW < 12) vert(c, q.x, q.y, lerp(4.5, 2.5, k), 0, 0); else vert(c, q.x, q.y, lerp(7, 2.5, k), lerp(13, 3, k), -Math.PI / 2 - 0.3); }
    if (sp.club) { c.beginPath(); c.ellipse(r.tip.x, r.tip.y, 16, 12, 0, 0, TAU); fillLine(c); }
    if (sp.spikes) for (const k of [0.84, 0.95]) { const q = qp(r.t0, r.tm, r.tip, k); tri(c, q.x, q.y, -Math.PI / 2 - 0.5, 26, 8); fillLine(c); }
  }
  if (!only || only === 'legs') {
    for (const l of r.legs) {
      if (l.far) continue;
      const kx = l.x + (sp.biped ? sp.legW * 0.5 : sp.legW * 0.2), ky = l.hy + (0 - l.hy) * 0.5;
      bone(c, l.x, l.hy, kx, ky, sp.legW * 0.36);
      bone(c, kx, ky, l.x + 2, -sp.legW * 0.4, sp.legW * 0.3);
      for (let i = 0; i < 3; i++) bone(c, l.x + 4, -sp.legW * 0.25, l.x + sp.legW * (0.6 + i * 0.25), -3 - (2 - i) * 2.5, 3.2);
    }
    if (sp.biped && sp.arms) { const ax = r.n0.x - sp.bw * 0.05, ay = r.n0.y + sp.bh * 0.75, L = sp.legW; bone(c, ax, ay, ax + L * 0.8, ay + L * 0.5, 4); bone(c, ax + L * 0.8, ay + L * 0.5, ax + L * 1.4, ay + L * 0.35, 3); }
  }
  if (!only || only === 'body') {
    if (sp.sail) for (let i = 0; i <= 8; i++) { const k = -0.85 + i * (1.65 / 8), q = backPt(sp, r, k); bone(c, q.x, q.y, q.x + k * 8, q.y - sp.bh * 1.3 * (0.45 + 0.55 * Math.sin((i / 8) * Math.PI)), 3.5); }
    for (const pl of plateList(sp, r)) { plateShape(c, pl, 38); fillLine(c); }
    // ribbein
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const k = -0.45 + i * 0.22, q = backPt(sp, r, k), len = sp.bh * (1.25 + 0.35 * Math.sin((i / 5) * Math.PI));
      for (const [col, w] of [[BONE_LINE, 8.5], [BONE, 5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(q.x, q.y + 4); c.quadraticCurveTo(q.x + sp.bw * 0.2, q.y + len * 0.6, q.x - sp.bw * 0.02, q.y + len); c.stroke(); }
    }
    for (let i = 0; i <= 9; i++) { const q = backPt(sp, r, -0.92 + i * (1.84 / 9)); vert(c, q.x, q.y + 4, 7.5, sp.scutes ? 9 : 0, -Math.PI / 2); }
    const hq = backPt(sp, r, -0.6); c.beginPath(); c.ellipse(hq.x - 2, hq.y + sp.bh * 0.75, sp.bw * 0.26, sp.bh * 0.42, 0.4, 0, TAU); fillLine(c);
    if (!sp.biped) { const sq = backPt(sp, r, 0.6); c.beginPath(); c.ellipse(sq.x, sq.y + sp.bh * 0.7, sp.bw * 0.16, sp.bh * 0.4, -0.3, 0, TAU); fillLine(c); }
  }
  if (!only || only === 'head') {
    const n = Math.max(2, Math.round(sp.neck / 13));
    for (let i = 0; i < n; i++) { const k = i / n; vert(c, lerp(r.n0.x, r.hd.x, k), lerp(r.n0.y, r.hd.y, k), 7, 0, 0); }
    c.save(); c.translate(r.hd.x, r.hd.y); c.rotate(sp.headA || 0);
    const hw = sp.hw, hh = sp.hh, s = sp.snout;
    if (sp.frill) { c.beginPath(); c.ellipse(-hw * 0.42, -hh * 0.3, hh * 0.75, hh * 1.05, -0.35, 0, TAU); fillLine(c);
      c.fillStyle = 'rgba(90,70,40,.45)'; c.beginPath(); c.ellipse(-hw * 0.5, -hh * 0.45, hh * 0.25, hh * 0.4, -0.35, 0, TAU); c.fill(); }
    if (sp.crest) { c.strokeStyle = BONE_LINE; c.lineWidth = hh * 0.42 + 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -hh * 0.2); c.quadraticCurveTo(-hw * 0.5, -hh * 0.9, -hw * 1.25, -hh * 1.1); c.stroke(); c.strokeStyle = BONE; c.lineWidth = hh * 0.42; c.stroke(); }
    if (sp.tusks) { tri(c, hw * 0.22, hh * 0.28, 0.95, hh * 0.85, hh * 0.2); fillLine(c); }
    c.save(); c.translate(-hw * 0.1, hh * 0.18); c.rotate(0.22); jawShape(c, sp); fillLine(c); c.restore();
    // hodeskallen tegnes som én form uten strek imellom
    c.strokeStyle = BONE_LINE; c.lineWidth = 5; headShape(c, sp); c.stroke();
    if (sp.bump) { c.beginPath(); c.arc(hw * 0.05, -hh * 0.42, hh * 0.3, 0, TAU); c.stroke(); c.fillStyle = BONE; c.fill(); }
    c.fillStyle = BONE; headShape(c, sp); c.fill();
    if (sp.horns) { tri(c, hw * 0.12, -hh * 0.38, -0.75, hh * 1.25, hh * 0.3); fillLine(c); tri(c, hw * 0.62 * s, -hh * 0.26, -1.1, hh * 0.5, hh * 0.26); fillLine(c); }
    c.fillStyle = '#5b4a2e'; c.beginPath(); c.ellipse(hw * 0.1, -hh * 0.1, hh * 0.24, hh * 0.21, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(hw * 0.7 * s, -hh * 0.05, hh * 0.1, hh * 0.07, 0, 0, TAU); c.fill();
    c.strokeStyle = BONE_LINE; c.lineWidth = 2; const nt = Math.round(5 * s);
    for (let i = 0; i < nt; i++) { const x = hw * s * (0.2 + i * 0.62 / nt); c.beginPath(); c.moveTo(x, hh * 0.24); c.lineTo(x, hh * 0.4); c.stroke(); }
    c.restore();
  }
}
// Midten av hver skjelettdel (brukes til å dra og slippe delene).
function partCenter(id, part) {
  const sp = SPECIES[id], r = rig(sp, { t: 0 });
  if (part === 'head') return { x: lerp(r.n0.x, r.hd.x, 0.75) + sp.hw * 0.25, y: lerp(r.n0.y, r.hd.y, 0.75), r: Math.max(sp.hw * 0.9, sp.neck * 0.5) };
  if (part === 'body') return { x: r.B.x, y: r.B.y - (sp.sail ? sp.bh * 0.5 : 0), r: sp.bw * 0.9 };
  if (part === 'tail') { const q = qp(r.t0, r.tm, r.tip, 0.5); return { x: q.x, y: q.y, r: Math.max(sp.tail * 0.5, 24) }; }
  return { x: sp.biped ? 5 : 0, y: -sp.leg * 0.45, r: Math.max(sp.leg * 0.55, sp.biped ? 30 : sp.bw * 0.6) };
}

// ---------- Landskap ----------
function volcano(c, x, gy, s, t, glow) {
  c.fillStyle = '#8d7a8c'; c.beginPath(); c.moveTo(x - 170 * s, gy); c.lineTo(x - 34 * s, gy - 190 * s); c.lineTo(x + 34 * s, gy - 190 * s); c.lineTo(x + 170 * s, gy); c.closePath(); c.fill();
  c.fillStyle = '#a593a3'; c.beginPath(); c.moveTo(x - 34 * s, gy - 190 * s); c.lineTo(x + 34 * s, gy - 190 * s); c.lineTo(x + 70 * s, gy - 140 * s); c.lineTo(x + 20 * s, gy - 120 * s); c.lineTo(x - 10 * s, gy - 150 * s); c.lineTo(x - 50 * s, gy - 130 * s); c.closePath(); c.fill();
  c.fillStyle = '#ff7b2e'; c.beginPath(); c.ellipse(x, gy - 190 * s, 34 * s, 7 * s, 0, 0, TAU); c.fill();
  if (glow) { c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, gy - 190 * s, 22 * s, 4 * s, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 5; i++) {
    const k = ((t * 0.12 + i / 5) % 1);
    c.globalAlpha = (1 - k) * 0.55; c.fillStyle = glow ? '#b9a8b0' : '#f3f0f5';
    c.beginPath(); c.arc(x + Math.sin(i * 2.1 + k * 3) * 26 * s * k + k * 40 * s, gy - 195 * s - k * 150 * s, (14 + k * 34) * s, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
function palm(c, x, y, s, t) {
  const sway = Math.sin(t * 1.3 + x * 0.01) * 0.06;
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#8a5a34'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(10, -70, 0, -135); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 3; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-6, -i * 22); c.lineTo(8, -i * 22 - 4); c.stroke(); }
  c.translate(0, -135);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.62 + sway;
    c.fillStyle = i % 2 ? '#3f9b4b' : '#56b85a';
    c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(45, -26, 92, 10); c.quadraticCurveTo(45, 4, 0, 0); c.fill(); c.restore();
  }
  c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(-6, 4, 7, 0, TAU); c.arc(7, 5, 7, 0, TAU); c.fill();
  c.restore();
}
function fern(c, x, y, s, t, col) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(t * 1.6 + i + x) * 0.04;
    c.fillStyle = col || (i % 2 ? '#2f8f46' : '#48ad55');
    c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -12, 56, 0); c.quadraticCurveTo(26, 9, 0, 0); c.fill(); c.restore();
  }
  c.restore();
}
function rock(c, x, y, r, col) {
  c.fillStyle = col || '#9a9aa6'; c.beginPath();
  c.moveTo(x - r, y); c.quadraticCurveTo(x - r * 1.05, y - r * 0.9, x - r * 0.3, y - r * 1.05); c.quadraticCurveTo(x + r * 0.6, y - r * 1.2, x + r * 0.95, y - r * 0.45); c.quadraticCurveTo(x + r * 1.1, y, x + r * 0.8, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(x - r * 0.25, y - r * 0.7, r * 0.35, r * 0.18, -0.4, 0, TAU); c.fill();
}
// Én gjerdestolpe med fot i (x, y), og to bord bort til neste stolpe (nx, ny) hvis den er oppgitt.
function fencePost(c, x, y, h, nx, ny, nh) {
  c.lineCap = 'round';
  if (nx != null) {
    for (const k of [0.82, 0.45]) {
      c.strokeStyle = '#8a5a34'; c.lineWidth = Math.max(3, h * 0.17); c.beginPath(); c.moveTo(x, y - h * k); c.lineTo(nx, ny - nh * k); c.stroke();
      c.strokeStyle = '#c98f55'; c.lineWidth = Math.max(1.5, h * 0.09); c.stroke();
    }
  }
  c.strokeStyle = '#7a4a22'; c.lineWidth = Math.max(4, h * 0.2); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  c.strokeStyle = '#b57a44'; c.lineWidth = Math.max(2, h * 0.11); c.stroke();
}
// Himmel, sol, skyer, vulkan, åser og bakke. cam flytter landskapet sidelengs.
function scene(c, W, H, gy, t, o) {
  o = o || {}; const cam = o.cam || 0;
  const g = c.createLinearGradient(0, 0, 0, gy);
  g.addColorStop(0, o.sky0 || '#7fd0f5'); g.addColorStop(1, o.sky1 || '#e9f8d2');
  c.fillStyle = g; c.fillRect(0, 0, W, gy + 2);
  const u = Math.min(W, H);
  c.fillStyle = '#fff3a8'; c.beginPath(); c.arc(W * 0.82, Math.max(60, gy * 0.2), u * 0.07, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 4; i++) {
    const span = W + 300, x = (((i * 0.27 * span + t * (6 + i * 2) - cam * 0.05) % span) + span) % span - 150, y = gy * (0.12 + (i % 3) * 0.1), s = 0.7 + (i % 2) * 0.4;
    c.beginPath(); c.arc(x, y, 22 * s, 0, TAU); c.arc(x + 26 * s, y - 10 * s, 28 * s, 0, TAU); c.arc(x + 58 * s, y, 22 * s, 0, TAU); c.fill();
  }
  if (o.volcano !== false) { const span = W + 700; const vx = o.cam == null ? W * 0.24 : ((((W * 0.3 - cam * 0.12) % span) + span) % span) - 350; volcano(c, vx, gy, Math.min(1.2, gy / 420), t, o.glow); }
  c.fillStyle = o.hill || '#9fd88a';
  c.beginPath(); c.moveTo(0, gy);
  for (let x = 0; x <= W + 40; x += 40) c.lineTo(x, gy - 30 - Math.sin((x + cam * 0.3) * 0.006) * 26 - Math.sin((x + cam * 0.3) * 0.013 + 2) * 14);
  c.lineTo(W, gy); c.closePath(); c.fill();
  const gg = c.createLinearGradient(0, gy, 0, H);
  gg.addColorStop(0, o.ground0 || '#7cc85a'); gg.addColorStop(1, o.ground1 || '#4f9e3f');
  c.fillStyle = gg; c.fillRect(0, gy, W, H - gy);
}

DINO.SPECIES = SPECIES; DINO.IDS = IDS; DINO.ANIMAL_IDS = ANIMAL_IDS; DINO.PARTS = PARTS;
DINO.art = { draw, drawSkeleton, partCenter, bounds, rig, scene, volcano, palm, fern, rock, fencePost, BONE, BONE_LINE };
})();
