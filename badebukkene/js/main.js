'use strict';
/* Badebukkene – hovedløkke, fingre, knapper og rekkefølgen på scenene. */
(function () {
const F = BF.fig, S = BF.stage, A = BF.audio, T = window.THREE, V3 = F.V3;
const $ = (id) => document.getElementById(id);
const G = BF.game = { scenes: {}, name: '', t: 0, story: false, speed: 1, act: {} };
const GOATS = G.GOATS = ['liten', 'mellom', 'stor'];
for (const id of GOATS) G.act[id] = F.goat(id);
G.act.troll = F.troll();
G.rings = { liten: F.ring(0.48, 0xffc21f, 0xffffff), mellom: F.ring(0.56, 0x17a6a6, 0xffffff), stor: F.ring(1.06, 0xe23a3a, 0xffffff), troll: F.ring(1.25, 0x7a3fa0, 0xc9e25a) };
G.RINGR = { liten: 0.48, mellom: 0.56, stor: 1.06, troll: 1.25 };
// Hvor høyt livet er når figuren står, og når den sitter i ringen (i figurens egen målestokk)
G.WAIST = { liten: 0.7, mellom: 1.0, stor: 0.9, troll: 0.98 };
G.sitWaist = (id) => G.WAIST[id] - G.act[id].p.hip + 0.28;

let timers = [], scene = null, group = null;
G.after = (t, fn) => timers.push({ t, fn });
// Figuren åpner munnen mens den snakker. Uten «who» er det fortelleren.
G.say = (key, who, end) => A.say(key, () => { if (who) G.act[who].talk = true; }, () => { if (who) G.act[who].talk = false; if (end) end(); });
G.reset = (id) => { const f = G.act[id]; Object.assign(f, { mood: 'happy', talk: false, lookX: 0, lookY: 0, armL: 0.12, armR: 0.12, armF: 0, sit: 0, walk: 0, sq: 1, lean: 0, wave: 0 }); f.root.rotation.set(0, 0, 0); f.root.position.set(0, 0, 0); f.root.visible = true; return f; };
G.put = (id, x, y, z, ry) => { const f = G.reset(id); f.root.position.set(x, y, z); f.root.rotation.y = ry || 0; group.add(f.root); return f; };
// Baderingen rundt magen. Den følger figuren.
G.wear = (id) => { const f = G.act[id], r = G.rings[id]; f.p.upper.add(r); r.scale.setScalar(1 / f.scale); r.position.set(0, G.WAIST[id] - f.p.hip, 0); r.rotation.set(0, 0, 0); r.visible = true; return r; };

G.go = (name) => {
  A.stopVoice(); timers = []; for (const id in G.act) { G.act[id].talk = false; G.act[id].root.removeFromParent(); G.rings[id].removeFromParent(); }
  if (scene && scene.leave) scene.leave();
  if (group) S.scene.remove(group);
  S.dropsReset(); G.name = name; G.t = 0; scene = G.scenes[name];
  if (!scene.group) { scene.group = new T.Group(); scene.build(scene.group); }
  group = scene.group; S.scene.add(group);
  document.body.className = name === 'title' ? 'title' : 'play';
  $('win').hidden = true; $('ducks').hidden = name !== 'slide'; press = null; hint(null);
  S.view.fov = scene.fov || 42; S.applyFov(); scene.enter(group);
};
// Leken er ferdig. I fortellingen går det videre av seg selv, ellers kan den spilles igjen.
G.win = () => { S.confetti(); A.sfx.fanfare(); G.done(G.name); if (G.story) G.after(3, G.next); else G.after(1.2, () => { $('win').hidden = false; }); };
G.next = () => { const i = BF.SCENES.indexOf(G.name); G.go(i < BF.SCENES.length - 1 ? BF.SCENES[i + 1] : 'end'); };
const KEY = 'badebukkene_v1'; let save = { done: {}, muted: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* ingen lagring */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* privat modus */ } };
G.done = (n) => { save.done[n] = 1; store(); marks(); };
function marks() { document.querySelectorAll('[data-go]').forEach((b) => b.classList.toggle('done', !!save.done[b.dataset.go])); }

// ---------- Fingre ----------
let press = null; const ray = new T.Raycaster(), nd = new T.Vector2();
G.finger = () => press;
const cv = $('game');
const at = (e) => ({ x: e.clientX, y: e.clientY, nx: e.clientX / innerWidth * 2 - 1, ny: 1 - e.clientY / innerHeight * 2 });
cv.addEventListener('pointerdown', (e) => { A.init(); press = at(e); press.id = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } if (scene.down) scene.down(press); });
cv.addEventListener('pointermove', (e) => { if (press && press.id === e.pointerId) { Object.assign(press, at(e)); if (scene.move) scene.move(press); } });
const up = (e) => { if (press && press.id === e.pointerId) { const p = press; press = null; if (scene.up) scene.up(p); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const tmp = V3();
G.screen = (v) => { tmp.copy(v).project(S.cam); return { x: (tmp.x + 1) / 2 * innerWidth, y: (1 - tmp.y) / 2 * innerHeight }; };
// Hva fingeren er nærmest: list = [[navn, punkt]]. Romslig, så små fingre treffer.
G.nearest = (p, list, max) => { let best = null, bd = (max || 0.16) * Math.max(innerHeight, innerWidth * 0.6); for (const [n, v] of list) { const s = G.screen(v), d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = n; } } return best; };
G.onPlane = (p, z) => { nd.set(p.nx, p.ny); ray.setFromCamera(nd, S.cam); const o = ray.ray, k = (z - o.origin.z) / o.direction.z; return o.origin.clone().addScaledVector(o.direction, k); };
// En hånd som viser hvor man skal trykke eller dra
let hintF = null; function hint(fn) { hintF = fn; } G.hint = hint;

// ---------- Knapper ----------
const on = (id, fn) => $(id).addEventListener('click', () => { A.init(); A.sfx.tap(); fn(); });
on('story', () => { G.story = true; G.go('intro'); });
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { A.init(); A.sfx.tap(); G.story = false; G.go(b.dataset.go); }));
on('home', () => G.go('title')); on('whome', () => G.go('title')); on('again', () => G.go(G.name)); on('skip', () => (G.name === 'intro' ? G.go(BF.SCENES[0]) : G.next()));
on('mute', () => { save.muted = !save.muted; store(); A.setMuted(save.muted); $('mute').classList.toggle('off', save.muted); });

// ---------- Hovedløkka ----------
let last = 0, slow = 0, cap = null;
function step(dt) {
  G.t += dt; clock += dt;
  for (const x of timers.slice()) { x.t -= dt; if (x.t <= 0 && timers.includes(x)) { timers.splice(timers.indexOf(x), 1); x.fn(); } }
  scene.update(dt, G.t);
  for (const id in G.act) if (G.act[id].root.parent) G.act[id].update(dt);
}
let clock = 0; G.step = step;      // brukes også av testen
function frame(now) {
  const raw = Math.min(0.1, (now - last) / 1000), dt = Math.min(0.05, raw) * G.speed; last = now;
  // Treg enhet: slå av skygger og tegn med færre punkter
  if (raw > 0.036) slow++; else slow = Math.max(0, slow - 1);
  if (slow > 90 && !S.view.low && !G.keepHigh) { S.view.low = true; S.resize(); }
  step(dt); S.render(dt, clock);
  const c = A.caption(); if (c !== cap) { cap = c; if (c) $('caption').textContent = c; $('caption').classList.toggle('on', !!c); }
  const h = hintF && !press && hintF(clock); $('hand').hidden = !h; if (h) $('hand').style.transform = `translate(${h.x}px,${h.y}px) scale(${h.s || 1})`;
  requestAnimationFrame(frame);
}
G.start = () => { A.setMuted(save.muted); $('mute').classList.toggle('off', save.muted); marks(); G.go('title'); requestAnimationFrame((n) => { last = n; frame(n); }); };
})();
