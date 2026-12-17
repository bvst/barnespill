'use strict';
/* Flyskolen – forsiden (velg fly) og verkstedet (sett flyet sammen og bli kjent med delene). */
(function () {
const U = FLY.ui, A = FLY.audio, ART = FLY.art;
const { c, V, text, button, clamp, lerp } = U;
const { ell, rr } = ART;

function sky(top, bot) { const g = c.createLinearGradient(0, 0, 0, V.H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, V.W, V.H); }
function btnSize() { return clamp(Math.min(V.W, V.H) * 0.15, 56, 100); }
function muteButton(x, y, b) {
  button(x, y, b, b, { id: 'mute', draw: (cx, cy, s) => ART.ICON.sound(c, cx, cy, s, A.isMuted()), tap() { A.setMuted(!A.isMuted()); FLY.S.muted = A.isMuted(); U.save(); A.sfx.tap(); } });
}

// ---------- Forsiden ----------
let greeted = false;
function homeLayout() {
  const { W, H, safe } = V, b = btnSize(), m = Math.max(10, Math.min(W, H) * 0.025);
  const port = H > W * 1.05;
  const titleH = clamp(H * 0.12, 44, 110);
  const top = safe.top + titleH + m, bot = H - safe.bottom - b - m * 2.4;
  const cards = [];
  if (!port) {
    const cw = Math.min((W - safe.left - safe.right - m * 4) / 3, (bot - top) * 1.5), ch = Math.min(bot - top, cw * 0.85);
    const x0 = (W - cw * 3 - m * 2) / 2, y0 = top + (bot - top - ch) / 2;
    for (let i = 0; i < 3; i++) cards.push({ x: x0 + i * (cw + m), y: y0, w: cw, h: ch });
  } else {
    const ch = Math.min((bot - top - m * 2) / 3, W * 0.5), cw = Math.min(W - m * 2, ch * 2.2);
    const y0 = top + (bot - top - ch * 3 - m * 2) / 2;
    for (let i = 0; i < 3; i++) cards.push({ x: (W - cw) / 2, y: y0 + i * (ch + m), w: cw, h: ch });
  }
  return { b, m, titleH, cards };
}
U.scenes.home = {
  enter() { A.engineStop(); if (greeted) A.stopVoice(); },
  draw(t) {
    const { W, H, safe } = V, L = homeLayout();
    sky('#6EC1F5', '#DFF3FF');
    ART.sun(c, W - safe.right - L.titleH * 0.9, safe.top + L.titleH * 0.8, L.titleH * 0.36, t);
    for (let i = 0; i < 5; i++) { const s = H * (0.07 + ART.hash(i) * 0.06); const x = ((ART.hash(i + 3) * (W + 400) + t * (8 + i * 3)) % (W + 400)) - 200; ART.cloud(c, x, H * (0.12 + ART.hash(i + 7) * 0.4), s, 0.8); }
    const gy = H - safe.bottom - L.b * 0.75;
    c.fillStyle = '#8CCB5E'; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = '#6A7280'; c.fillRect(0, gy + 8, W, Math.max(18, L.b * 0.3));
    c.fillStyle = '#fff'; for (let x = 20; x < W; x += 90) c.fillRect(x, gy + 8 + Math.max(18, L.b * 0.3) / 2 - 2, 44, 4);
    ART.hangar(c, W * 0.14, gy + 2, L.b * 2); ART.tower(c, W * 0.9, gy + 2, L.b * 1.6); ART.windsock(c, W * 0.72, gy + 2, L.b * 0.9, t);
    text('Flyskolen', W / 2, safe.top + L.titleH * 0.58, L.titleH * 0.72, '#FF7B2E', { stroke: '#fff' });
    FLY.PLANES.forEach((P, i) => {
      const k = L.cards[i];
      button(k.x, k.y, k.w, k.h, {
        id: 'plane_' + P.id, bg: '#FFFAF0', r: Math.min(k.w, k.h) * 0.14, pulse: false,
        draw: () => {
          const sc = Math.min(k.w * 0.82 / 340, k.h * 0.6 / 150);
          c.save(); c.translate(k.w / 2 - 6 * sc, k.h * 0.44 + Math.sin(t * 2 + i) * k.h * 0.02); c.scale(sc, sc); c.rotate(-0.06);
          ART.drawPlane(c, P.id, { spin: t * 14, power: 0.6, gear: 1, t });
          c.restore();
          const n = FLY.S.stars[P.id] || 0, s = Math.min(k.w, k.h) * 0.085;
          U.star(k.w / 2 - s * 1.4, k.h * 0.86, s);
          text(String(n), k.w / 2 + s * 0.2, k.h * 0.865, s * 1.9, '#2B2140', { align: 'left' });
        },
        tap() { A.sfx.pop(); U.go('plane', P.id); }
      });
    });
    const by = H - safe.bottom - L.b - L.m;
    button(W / 2 - L.b * 0.9, by, L.b * 1.8, L.b, { id: 'explain', bg: '#FFF1B8', draw: (x, y, s) => { ART.ICON.bulb(c, x - s * 0.36, y, s); text('?', x + s * 0.32, y + s * 0.03, s * 0.62, '#FF8A2A'); }, tap() { A.sfx.pop(); U.go('explainMenu'); } });
    muteButton(safe.left + L.m, by, L.b);
    U.drawParts();
  },
  down() { if (!greeted) { greeted = true; A.say('hello'); } }
};

// ---------- Verkstedet ----------
let w = null;   // { id, P, loose: { del: {x, y, s, drag, back} }, glow, glowT }
const LOOSE = ['hale', 'vinge', 'motor', 'hjul'];
const HIT_ORDER = ['kropp', 'hale', 'vinge', 'hjul', 'motor'];
function boxC(id, part) { const b = ART.PART_BOX[id][part]; return { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, w: b[2], h: b[3] }; }
function wsLayout() {
  const { W, H, safe } = V, b = btnSize(), m = Math.max(10, Math.min(W, H) * 0.025);
  const shelfH = clamp(H * 0.24, 90, 240);
  const shelfY = H - safe.bottom - shelfH;
  const areaTop = safe.top + b + m * 2, areaH = shelfY - areaTop;
  const sc = Math.min((W - safe.left - safe.right) * 0.86 / 340, areaH * 0.86 / 170);
  const cx = W / 2 - 6 * sc, cy = areaTop + areaH * 0.5;
  const slotW = (W - safe.left - safe.right - m * 2) / LOOSE.length;
  const rs = Math.min(sc, slotW / 165, (shelfH - m) / 150);
  return { b, m, sc, cx, cy, shelfY, shelfH, slotW, rs, floorY: cy + w.P.ground * sc };
}
function slotPos(L, i) { return { x: V.safe.left + L.m + L.slotW * (i + 0.5), y: L.shelfY + L.shelfH * 0.5 }; }
function scatter() { w.loose = {}; LOOSE.forEach((p) => { w.loose[p] = { x: null, y: null, s: 0, drag: false }; }); }
function placePart(p) {
  delete w.loose[p];
  const L = wsLayout(), bc = boxC(w.id, p);
  A.sfx.place(); U.burst('star', L.cx + bc.x * L.sc, L.cy + bc.y * L.sc, 12, { size: 12, life: 0.8 });
  w.glow = p; w.glowT = U.T;
  A.say(FLY.PART_SAY[w.id][p]);
  if (!Object.keys(w.loose).length) {
    FLY.S.built[w.id] = true; U.save();
    setTimeout(() => { if (U.scene === 'plane') { U.confetti(70); A.sfx.fanfare(); A.sayAfter('build_done'); } }, 500);
  }
}
U.scenes.plane = {
  enter(id) {
    w = { id, P: FLY.PLANE[id], loose: {}, glow: null, glowT: 0 };
    if (!FLY.S.built[id]) scatter();
    A.engineStop();
    A.say('name_' + id); A.sayAfter(FLY.S.built[id] ? 'tap_parts' : 'build_go');
  },
  draw(t, dt) {
    const { W, H, safe } = V, L = wsLayout(), id = w.id;
    const built = !Object.keys(w.loose).length;
    // hangaren innvendig
    sky('#E4ECF3', '#CDD8E2');
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let x = (W % 120) / 2; x < W; x += 120) c.fillRect(x, 0, 8, L.floorY);
    const ww = Math.min(W * 0.26, 260), wh = Math.min(L.floorY * 0.34, 150);
    for (const wx of [W * 0.2 - ww / 2, W * 0.8 - ww / 2]) {
      c.fillStyle = '#8FD3FA'; rr(c, wx, safe.top + L.b * 0.3, ww, wh, 14); c.fill();
      c.save(); rr(c, wx, safe.top + L.b * 0.3, ww, wh, 14); c.clip(); ART.cloud(c, wx + ((t * 12 + wx) % (ww + 120)) - 60, safe.top + L.b * 0.3 + wh * 0.5, wh * 0.4, 0.9); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 6; rr(c, wx, safe.top + L.b * 0.3, ww, wh, 14); c.stroke();
    }
    c.fillStyle = '#AEB8C4'; c.fillRect(0, L.floorY, W, H - L.floorY);
    c.fillStyle = '#FFD23F'; c.fillRect(0, L.floorY + 10, W, 6);
    c.fillStyle = 'rgba(0,0,0,.14)'; ell(c, L.cx, L.floorY + 4, 150 * L.sc, 9 * L.sc); c.fill();
    // arbeidsbenken med løse deler
    if (!built) {
      c.fillStyle = '#B98A52'; rr(c, safe.left + L.m * 0.5, L.shelfY, W - safe.left - safe.right - L.m, L.shelfH - L.m * 0.5, 18); c.fill();
      c.fillStyle = '#E9C78F'; rr(c, safe.left + L.m * 0.5, L.shelfY, W - safe.left - safe.right - L.m, L.shelfH - L.m * 0.5 - 10, 18); c.fill();
    }
    // flyet: deler som mangler vises som skygger
    const o = { spin: t * 3, power: 0, gear: 1, t };
    c.save(); c.translate(L.cx, L.cy); c.scale(L.sc, L.sc);
    for (const p of LOOSE) if (w.loose[p]) {
      const b = ART.PART_BOX[id][p];
      ART.drawPart(c, id, p, Object.assign({ alpha: 0.16 }, o));
      c.strokeStyle = 'rgba(47,111,208,' + (0.35 + 0.25 * Math.sin(t * 4)) + ')'; c.lineWidth = 3 / L.sc * 1.2; c.setLineDash([10, 8]); rr(c, b[0] - 4, b[1] - 4, b[2] + 8, b[3] + 8, 12); c.stroke(); c.setLineDash([]);
    }
    ART.drawPlane(c, id, Object.assign({ skip: w.loose }, o));
    if (w.glow && !w.loose[w.glow]) {
      const k = (t - w.glowT);
      if (k < 2.5) {
        const bc = boxC(id, w.glow), z = 1 + 0.06 * Math.sin(k * 9) * Math.max(0, 1 - k / 1.2);
        c.save(); c.translate(bc.x, bc.y); c.scale(z, z); c.translate(-bc.x, -bc.y);
        c.shadowColor = '#FFC400'; c.shadowBlur = 34 * V.DPR * (0.6 + 0.4 * Math.sin(k * 7));
        ART.drawPart(c, id, w.glow, o);
        c.restore();
      } else w.glow = null;
    }
    c.restore();
    // trykk på delene som sitter på
    for (const p of HIT_ORDER) if (!w.loose[p]) {
      const b = ART.PART_BOX[id][p];
      U.hitRect(L.cx + b[0] * L.sc, L.cy + b[1] * L.sc, b[2] * L.sc, b[3] * L.sc, { tap() { A.init(); A.sfx.tap(); w.glow = p; w.glowT = U.T; A.say(FLY.PART_SAY[id][p]); } });
    }
    // løse deler
    LOOSE.forEach((p, i) => {
      const lp = w.loose[p]; if (!lp) return;
      const home = slotPos(L, i), bc = boxC(id, p), tx = L.cx + bc.x * L.sc, ty = L.cy + bc.y * L.sc;
      const rs = Math.min(L.sc, L.slotW * 0.8 / bc.w, L.shelfH * 0.72 / bc.h);
      if (lp.x == null) { lp.x = home.x; lp.y = home.y; lp.s = rs; }
      if (lp.auto) {           // flyr på plass av seg selv etter et trykk
        lp.x = lerp(lp.x, tx, 1 - Math.exp(-9 * dt)); lp.y = lerp(lp.y, ty, 1 - Math.exp(-9 * dt)); lp.s = lerp(lp.s, L.sc, 1 - Math.exp(-9 * dt));
        if (Math.hypot(lp.x - tx, lp.y - ty) < 6) { placePart(p); return; }
      } else if (!lp.drag) { lp.x = lerp(lp.x, home.x, 1 - Math.exp(-10 * dt)); lp.y = lerp(lp.y, home.y, 1 - Math.exp(-10 * dt)); lp.s = lerp(lp.s, rs, 1 - Math.exp(-10 * dt)); }
      else lp.s = lerp(lp.s, L.sc, 1 - Math.exp(-12 * dt));
      const wob = lp.drag || lp.auto ? 0 : Math.sin(t * 3 + i * 1.7) * 0.04;
      c.save(); c.translate(lp.x, lp.y); c.rotate(wob); c.scale(lp.s, lp.s); c.translate(-bc.x, -bc.y);
      if (lp.drag) { c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 18 * V.DPR; c.shadowOffsetY = 10 * V.DPR; }
      ART.drawPart(c, id, p, o);
      c.restore();
      if (lp.auto) return;
      const hw = Math.max(bc.w * lp.s, L.slotW * 0.8), hh = Math.max(bc.h * lp.s, L.shelfH * 0.8);
      U.hitRect(lp.x - hw / 2, lp.y - hh / 2, hw, hh, {
        down(x, y) { lp.drag = true; lp.dx = lp.x - x; lp.dy = lp.y - y; A.sfx.tap(); },
        move(x, y) { lp.x = x + lp.dx; lp.y = y + lp.dy - (lp.lift = Math.min(40, (lp.lift || 0) + 4)); },
        up(x, y, moved) {
          lp.drag = false; lp.lift = 0;
          if (!moved) { lp.auto = true; return; }
          if (Math.hypot(lp.x - tx, lp.y - ty) < Math.max(70, 95 * L.sc)) lp.auto = true; else A.sfx.nope();
        }
      });
    });
    // knapper
    button(safe.left + L.m, safe.top + L.m, L.b, L.b, { id: 'back', draw: (x, y, s) => ART.ICON.home(c, x, y, s), tap() { A.sfx.tap(); U.go('home'); } });
    if (built) {
      button(W - safe.right - L.m - L.b, safe.top + L.m, L.b, L.b, { id: 'wrench', draw: (x, y, s) => ART.ICON.wrench(c, x, y, s), tap() { A.sfx.pop(); FLY.S.built[id] = false; U.save(); scatter(); A.say('build_go'); } });
      const fb = Math.min(L.b * 1.5, L.shelfH * 0.8);
      button(W / 2 - fb * 1.1, L.shelfY + (L.shelfH - fb) / 2 - L.m * 0.3, fb * 2.2, fb, {
        id: 'fly', bg: '#3BB273', pulse: true,
        draw: (x, y, s) => { c.save(); c.translate(x - s * 0.42, y + s * 0.05); c.scale(s / 420, s / 420); c.rotate(-0.12); ART.drawPlane(c, id, { spin: t * 14, power: 0.6, gear: 1, t }); c.restore(); ART.ICON.play(c, x + s * 0.6, y, s * 0.9); },
        tap() { A.sfx.pop(); U.go('flight', id); }
      });
    }
    U.drawParts();
  }
};
FLY.home = { wsLayout, slotPos, boxC, LOOSE, get w() { return w; } };
})();
