'use strict';
/* Tegnestua – forside, verktøylinjer, fargevalg og små effekter. */
(function () {
const $ = (id) => document.getElementById(id);
const home = $('home'), work = $('work'), stage = $('stage'), tools = $('tools'), palette = $('palette'), fx = $('fx');
const root = document.documentElement;
let current = null, currentId = null;
const MODES = {
  fritt: TS.modes.fritt, tryll: TS.modes.tryll, farge: TS.colorMode, prikk: TS.dotsMode,
  levende: TS.aliveMode, galleri: TS.gallery.mode
};

// ---------- Knapper og linjer ----------
function btn(icon, label, fn, cls) {
  const b = document.createElement('button');
  b.className = 'tb' + (cls ? ' ' + cls : '');
  b.textContent = icon; b.setAttribute('aria-label', label); b.title = label;
  b.addEventListener('click', fn);
  return b;
}
function setTools(list) {
  tools.innerHTML = '';
  for (const b of list) tools.appendChild(b);
  layoutBars();
}
function showPalette(on) { palette.hidden = !on; markPalette(); layoutBars(); }

// Knappene legges i et rutenett som regnes ut her, så det passer på både mobil og nettbrett, høykant og på tvers.
function layoutBars() {
  const W = window.innerWidth, H = window.innerHeight, land = W > H;
  const b = Math.round(Math.max(38, Math.min(66, Math.min(W, H) * 0.095))), gap = Math.round(b * 0.16);
  root.style.setProperty('--b', b + 'px'); root.style.setProperty('--gap', gap + 'px');
  work.classList.toggle('land', land);
  const cs = getComputedStyle(work);
  const availH = H - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const availW = W - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  for (const bar of [tools, palette]) {
    const n = bar.children.length; if (!n) continue;
    let cols;
    if (land) cols = Math.ceil(n / Math.max(1, Math.floor((availH + gap) / (b + gap))));
    else { const per = Math.max(1, Math.floor((availW + gap) / (b + gap))); cols = Math.ceil(n / Math.ceil(n / per)); }
    bar.style.gridTemplateColumns = 'repeat(' + cols + ', ' + b + 'px)';
  }
}

// ---------- Farger ----------
const RAINBOW = 'conic-gradient(#F4433A, #FF9320, #FFD92E, #8ADB3C, #55C8F5, #2B63E0, #9A4FE0, #FF7EB6, #F4433A)';
for (const c of TS.COLORS) {
  const b = document.createElement('button');
  b.className = 'sw'; b.dataset.color = c.hex; b.setAttribute('aria-label', TS.PHRASES['c_' + c.id]);
  b.style.background = c.hex === 'rainbow' ? RAINBOW : c.hex;
  b.addEventListener('click', () => {
    if (!current || !current.tool) return;
    current.tool.color = c.hex;
    markPalette(); TS.audio.sfx.tap(); TS.audio.say('c_' + c.id);
    if (current.onColor) current.onColor();
  });
  palette.appendChild(b);
}
function markPalette() {
  const t = current && current.tool; if (!t) return;
  for (const b of palette.children) b.classList.toggle('on', b.dataset.color === t.color);
  root.style.setProperty('--ink', t.color === 'rainbow' ? RAINBOW : t.color);
}

// ---------- Bytte spill ----------
function go(id) {
  TS.audio.init();
  if (current) current.leave();
  current = MODES[id]; currentId = id;
  home.hidden = true; work.hidden = false; work.dataset.mode = id;
  stage.innerHTML = '';
  palette.hidden = !current.palette;
  markPalette(); layoutBars();
  current.enter(stage);
  markPalette();
}
function goHome() {
  TS.audio.sfx.tap(); TS.audio.stopVoice();
  if (current) current.leave();
  current = null; currentId = null;
  stage.innerHTML = ''; work.hidden = true; home.hidden = false;
}

const cards = $('cards');
for (const m of TS.MODES) {
  const b = document.createElement('button');
  b.className = 'card'; b.dataset.mode = m.id; b.style.background = m.bg;
  b.innerHTML = '<span class="ico">' + m.icon + '</span><span class="lbl">' + m.name + '</span>';
  b.addEventListener('click', () => { TS.audio.init(); TS.audio.sfx.pop(); go(m.id); });
  cards.appendChild(b);
}

// ---------- Lyd av/på ----------
const mute = $('mute');
function setMute(m) { TS.audio.setMuted(m); mute.textContent = m ? '🔇' : '🔊'; try { localStorage.setItem('tegnestua-stille', m ? '1' : ''); } catch (e) { /* */ } }
let wasMuted = false; try { wasMuted = !!localStorage.getItem('tegnestua-stille'); } catch (e) { /* */ }
setMute(wasMuted);
mute.addEventListener('click', () => { TS.audio.init(); setMute(!TS.audio.isMuted()); TS.audio.sfx.tap(); });

// ---------- Effekter ----------
function flash() {
  const d = document.createElement('div'); d.className = 'flash'; fx.appendChild(d);
  setTimeout(() => d.remove(), 600);
}
function confetti() {
  const cols = ['#F4433A', '#FF9320', '#FFD92E', '#8ADB3C', '#55C8F5', '#9A4FE0', '#FF7EB6'];
  for (let i = 0; i < 44; i++) {
    const d = document.createElement('i'); d.className = 'conf';
    d.style.left = Math.random() * 100 + '%'; d.style.background = cols[i % cols.length];
    d.style.animationDelay = Math.random() * 0.5 + 's'; d.style.animationDuration = 1.6 + Math.random() * 1.2 + 's';
    d.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); d.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
    fx.appendChild(d);
    setTimeout(() => d.remove(), 3500);
  }
}
function badge(text) {
  const d = document.createElement('div'); d.className = 'badge'; d.textContent = text; fx.appendChild(d);
  setTimeout(() => d.remove(), 1500);
}
function saved() { flash(); badge('🖼️'); TS.audio.sfx.shutter(); TS.audio.sfx.sparkle(); TS.audio.say('saved'); }
function cheer(phrase) {
  confetti(); TS.audio.sfx.star();
  TS.audio.say(phrase || ['fine1', 'fine2', 'fine3'][Math.floor(Math.random() * 3)]);
}

TS.ui = { btn, setTools, showPalette, markPalette, home: goHome, go, flash, confetti, badge, saved, cheer, stage };
TS.app = { go, home: goHome, get mode() { return currentId; }, get current() { return current; } };

// ---------- Vindu ----------
let rt = 0;
window.addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => { layoutBars(); if (current) current.resize(); }, 80);
});
document.addEventListener('pointerdown', () => TS.audio.init(), true);
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
layoutBars();
})();
