'use strict';
/* Badebukkene – forsiden, innledningen og slutten. */
(function () {
const F = BF.fig, S = BF.stage, G = BF.game, A = BF.audio, T = window.THREE, V3 = F.V3;
const ids = G.GOATS;

function sign(x, z, txt, color, ry) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0;
  F.tube([[0, 0, 0], [0, 1.6, 0], [0, 3.1, 0]], 0.11, 0.1, F.mat(0x8a5a34, 0.9), g, 6);
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const q = c.getContext('2d');
  q.fillStyle = color; q.fillRect(0, 0, 512, 160); q.strokeStyle = '#fff'; q.lineWidth = 12; q.strokeRect(12, 12, 488, 136);
  q.fillStyle = '#fff'; q.font = '900 88px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 256, 86);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  const b = new T.Mesh(new T.BoxGeometry(2.6, 0.82, 0.12), [0, 0, 0, 0, 1, 1].map((k) => (k ? new T.MeshStandardMaterial({ map: t, roughness: 0.6 }) : F.mat(0x8a5a34)))); b.position.set(0, 2.6, 0.14); b.castShadow = true; g.add(b);
  return g;
}
// Et basseng med fliser rundt. Vannflaten er i y = 0.
G.pool = (g, x, z, w, d, big) => {
  const W = big || 260, y = 0.16;
  const add = (cx, cz, a, b) => { const t = S.tiles(a, b, '#f3cf94', '#eab26a', 3); t.position.set(cx, y, cz); g.add(t); };
  add(x - w / 2 - W / 2, z, W, d + 2 * W); add(x + w / 2 + W / 2, z, W, d + 2 * W); add(x, z - d / 2 - W / 2, w, W); add(x, z + d / 2 + W / 2, w, W);
  const e = F.plastic(0xffffff);
  for (const [cx, cz, a, b] of [[x - w / 2, z, 0.5, d + 0.5], [x + w / 2, z, 0.5, d + 0.5], [x, z - d / 2, w, 0.5], [x, z + d / 2, w, 0.5]]) { const m = new T.Mesh(new T.BoxGeometry(a, 0.42, b), e); m.position.set(cx, 0.1, cz); m.receiveShadow = m.castShadow = true; g.add(m); }
  const wt = S.water(w, d); wt.position.set(x, 0, z); g.add(wt);
  const fl = new T.Mesh(new T.PlaneGeometry(w, d), F.mat(0x0b8fc4, 0.9)); fl.rotation.x = -Math.PI / 2; fl.position.set(x, -1.6, z); g.add(fl);
};
// En sklie i bakgrunnen
function fakeSlide(g, x, z, c1, s) {
  const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 9 , r = 3.2; pts.push([Math.cos(a) * r * s, (13 - i * 0.29) * s, Math.sin(a) * r * s]); }
  const k = new T.Group(); k.position.set(x, 0, z); F.tube(pts, 0.95 * s, 0.95 * s, F.plastic(c1), k, 120); F.tube([[0, 0, 0], [0, 7 * s, 0], [0, 14 * s, 0]], 0.35 * s, 0.35 * s, F.mat(0xffffff), k, 4);
  const roof = new T.Mesh(new T.ConeGeometry(2.6 * s, 2.2 * s, 8), F.plastic(0xff4f8b)); roof.position.y = 15 * s; roof.castShadow = true; k.add(roof); g.add(k);
}
function parkBack(g) {
  S.backdrop(g, 0, 0); fakeSlide(g, -13, -20, 0xffb21a, 0.9); fakeSlide(g, 14, -24, 0x17b7a8, 1.05);
  for (const [x, z, h] of [[-8, -9, 6.5], [8.6, -10, 7.5], [-16, -8, 7], [17, -9, 6], [1, -26, 9]]) g.add(S.palm(x, 0.1, z, h));
  g.add(S.parasol(-9.5, 0.1, -4, 0xf2542d, 0xffffff), S.parasol(10, 0.1, -4.5, 0x17a6a6, 0xffffff));
}

// ---------- Forsiden: bukkene foran bassenget, og trollet som titter opp ----------
G.scenes.title = {
  fov: 38,
  build(g) { G.pool(g, 0, -4.2, 15, 7.4); parkBack(g); this.ducks = [-4.6, 5.3].map((x, i) => { const d = F.duck(); d.position.set(x, 0, -2.6 - i); g.add(d); return d; }); },
  enter() {
    S.sunAt(V3(0, 0.5, 0), 9); S.camTo(V3(0, 2.5, 11), V3(0, 1.75, 0), 0);
    G.put('liten', -2.3, 0.16, 1.7, 0.25); G.put('mellom', -0.75, 0.16, 1.1, 0.1); G.put('stor', 1.2, 0.16, 1.0, -0.12); G.put('troll', 3.6, -0.5, -2.2, -0.35);
    G.act.liten.wave = 1; G.act.liten.armR = 0.85; G.act.liten.armL = 0.5; G.act.troll.mood = 'angry'; G.act.stor.armL = 0.1;
    this.jump = {};
  },
  down(p) { // trykk på en figur: den hopper og sier bæ
    const id = G.nearest(p, [...ids, 'troll'].map((i) => [i, G.act[i].root.position.clone().add(V3(0, 1.2 * G.act[i].scale, 0))]), 0.2);
    if (!id) return; this.jump[id] = 0.6; if (id === 'troll') A.sfx.growl(); else A.sfx.bleat(id);
  },
  update(dt, t) {
    S.camTo(V3(Math.sin(t * 0.25) * 0.7, 2.5, 11), V3(0, 1.75, 0), dt, 2);
    for (const id of [...ids, 'troll']) {
      const f = G.act[id], j = this.jump[id] = Math.max(0, (this.jump[id] || 0) - dt), k = Math.sin(j / 0.6 * Math.PI);
      f.root.position.y = (id === 'troll' ? -0.45 + Math.sin(t * 0.9) * 0.25 : 0.16) + k * 0.7; f.sq = 1 + k * 0.12;
      f.mood = j > 0 ? 'wow' : id === 'troll' ? 'angry' : 'happy'; f.lookX = Math.sin(t * 0.6 + f.scale * 5) * 0.4;
    }
    G.act.troll.lookX = -0.5; this.ducks.forEach((d, i) => { d.position.y = S.waveY(d.position.x, d.position.z) - 0.05; d.rotation.y = Math.sin(t * 0.5 + i) * 0.7; });
  },
};

// ---------- Innledningen: til seters eller på badeland? ----------
G.scenes.intro = {
  fov: 40,
  build(g) {
    const grass = new T.Mesh(new T.PlaneGeometry(500, 500), F.mat(0x7cc257, 1)); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; g.add(grass);
    const path = new T.Mesh(new T.PlaneGeometry(400, 3.6), F.mat(0xe2c48c, 1)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, 0); path.receiveShadow = true; g.add(path);
    S.backdrop(g, 0, 0); g.add(sign(-3.9, -2.1, '← Seter', '#6c8f3c', 0.15), sign(4.2, -2.1, 'Badeland →', '#e8437a', -0.15)); fakeSlide(g, 19, -26, 0xffb21a, 1);
    for (const [x, z, h] of [[14, -14, 7], [25, -18, 8]]) g.add(S.palm(x, 0, z, h));
    const gr = [F.mat(0x58a83c, 1), F.mat(0x93d35f, 1)];
    for (let i = 0; i < 60; i++) { const a = new T.Mesh(new T.ConeGeometry(0.09, 0.55, 5), gr[i % 2]); a.position.set(S.rnd(-12, 12), 0.2, i % 3 ? S.rnd(-9, -2) : S.rnd(2, 4)); a.rotation.set(S.rnd(-0.3, 0.3), 0, S.rnd(-0.3, 0.3)); g.add(a); }
  },
  enter() {
    this.st = 'in'; S.sunAt(V3(0, 0.5, 0), 11); S.camTo(V3(1.5, 2.6, 11.5), V3(0.5, 1.5, 0), 0);
    ids.forEach((id, i) => G.put(id, 6 + i * 2.1, 0, 0, -Math.PI / 2));
    G.say('intro_1', null, () => { this.st = 'stop'; G.act.mellom.mood = 'worried'; });
    G.say('intro_2', 'liten', () => { this.st = 'see'; A.sfx.bleat('liten'); });
    G.say('intro_3', 'liten', () => { this.st = 'run'; G.after(2.2, () => G.go('ring')); });
  },
  update(dt, t) {
    ids.forEach((id, i) => {
      const f = G.act[id], r = f.root, tx = -2.6 + i * 2.1;
      if (this.st === 'in') { if (r.position.x > tx) { r.position.x -= dt * 1.9; f.walk += dt * 9; } else { f.walk = 0; r.rotation.y += (0 - r.rotation.y) * dt * 5; } }
      else if (this.st === 'run') { f.walk += dt * 17; r.position.x += dt * (7 - i * 0.6); r.rotation.y += (Math.PI / 2 - r.rotation.y) * dt * 9; f.mood = 'wow'; f.armL = f.armR = 0.7; r.position.y = Math.abs(Math.sin(f.walk)) * 0.15; }
      else { f.walk = 0; r.position.x += (tx - r.position.x) * dt * 4; r.rotation.y += ((this.st === 'see' ? 0.5 : 0) - r.rotation.y) * dt * 5; f.lookX = this.st === 'see' ? 1 : id === 'liten' ? 0.4 : -0.6; if (this.st === 'see') { f.mood = 'wow'; if (id === 'liten') { f.armL = 1; f.wave = 1; } } else if (id === 'liten') { f.mood = 'worried'; } }
    });
    S.camTo(this.st === 'stop' ? V3(-0.7, 1.9, 8.6) : this.st === 'see' ? V3(1, 2.2, 9.5) : V3(1.5, 2.6, 11.5), this.st === 'stop' ? V3(-0.6, 1.4, 0) : this.st === 'run' ? V3(3.5, 1.5, 0) : V3(0.5, 1.5, 0), dt, 2.6);
  },
};

// ---------- Slutten: alle bader sammen ----------
G.scenes.end = {
  fov: 38,
  build(g) { G.pool(g, 0, -1, 17, 11); parkBack(g); this.ducks = Array.from({ length: 9 }, (_, i) => { const d = F.duck(); d.position.set(-6.5 + i * 1.6, 0, i % 2 ? 2.4 : -3.6); g.add(d); return d; }); },
  enter() {
    S.sunAt(V3(0, 0.5, 0), 9); S.camTo(V3(0, 6, 15), V3(0, 1, 0), 0);
    [['liten', -4.1, 1], ['mellom', -2.2, 0.2], ['stor', 0.3, -0.4], ['troll', 3.6, 0.3]].forEach(([id, x, z]) => { const f = G.put(id, x, 0, z); f.sit = 1; f.armL = f.armR = 0.6; G.wear(id); });
    G.say('end_1', 'stor'); G.say('end_2', 'mellom'); G.say('end_3', null, () => { S.confetti(); A.sfx.fanfare(); G.after(4, () => { document.getElementById('win').hidden = false; }); });
    this.n = 1.5;
  },
  down() { A.sfx.quack(Math.floor(Math.random() * 9)); },
  update(dt, t) {
    S.camTo(V3(Math.sin(t * 0.3) * 1.5, 3, 11.5), V3(0, 0.9, 0), dt, 1.2);
    [...ids, 'troll'].forEach((id, i) => { const f = G.act[id], k = Math.sin(t * 4 + i * 0.9); f.root.position.y = S.waveY(f.root.position.x, f.root.position.z) + 0.08 - G.sitWaist(id) * f.scale + Math.max(0, k) * 0.12; f.root.rotation.z = k * 0.09; f.armL = 0.55 + k * 0.3; f.armR = 0.55 - k * 0.3; f.mood = t % 5 > 2.5 || id === 'troll' ? 'laugh' : 'happy'; });
    this.ducks.forEach((d, i) => { d.position.y = S.waveY(d.position.x, d.position.z) - 0.05; d.rotation.y = t * 0.6 + i; });
    if ((this.n -= dt) < 0) { this.n = 1.3; S.splash(V3(S.rnd(-6, 6), 0, S.rnd(-3, 2)), 0.05); }
  },
};
G.parkBack = parkBack; G.fakeSlide = fakeSlide;
})();
