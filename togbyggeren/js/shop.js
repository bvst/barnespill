'use strict';
/* Togbyggeren – verkstedet: bygg dine egne tog av lokomotiv og vogner, og mal dem. */
(function () {
const U = TB.ui, A = TB.audio, ART = TB.art;
const { c, V, text, button, clamp } = U;
const { ell, rr } = ART;
let S = null;
let cur = 0;          // hvilket tog vi bygger
let sel = 0;          // valgt vogn (0 = lokomotivet)
let anim = 0;         // hjulene snurrer litt når noe endres
let jiggle = [];      // små hopp når vogner kobles på
let drag = null;
let changed = new Set();

function cars() { const tr = S.trains[cur]; return [Object.assign({ loco: true }, tr.loco)].concat(tr.wagons); }
function trainScale(W, H, list) {
  const total = list.reduce((a, k) => a + ART.carSideWidth(k) + 16, 0);
  return Math.min((W * 0.92) / Math.max(total, 700), (H * 0.36) / 260, 1.25);
}
function addWagon(type) {
  const tr = S.trains[cur];
  if (tr.wagons.length >= TB.MAX_WAGONS) { A.sfx.nope(); A.say('train_full'); return; }
  const used = tr.wagons.map((w) => w.color);
  const color = TB.COLORS.find((k) => !used.includes(k) && k !== tr.loco.color) || TB.COLORS[tr.wagons.length % TB.COLORS.length];
  tr.wagons.push({ type, color, cargo: null, people: 0 });
  sel = tr.wagons.length;
  jiggle[sel] = U.T;
  anim = 1.2;
  A.sfx.magnet(); A.say(TB.WAGONS.find((w) => w.id === type).say);
  changed.add(cur); U.save();
}
function removeSelected() {
  const tr = S.trains[cur];
  if (sel <= 0) return;
  tr.wagons.splice(sel - 1, 1);
  sel = Math.min(sel, tr.wagons.length);
  A.sfx.poof(); changed.add(cur); U.save();
}
function setLoco(type) {
  const tr = S.trains[cur];
  tr.loco.type = type; sel = 0; jiggle[0] = U.T; anim = 1;
  A.sfx.place(); A.say(TB.LOCOS.find((l) => l.id === type).say);
  changed.add(cur); U.save();
}
function paint(col) {
  const tr = S.trains[cur];
  if (sel === 0) tr.loco.color = col; else tr.wagons[sel - 1].color = col;
  A.sfx.sparkle(); jiggle[sel] = U.T; U.save();
}
function newTrain() {
  if (S.trains.length >= TB.MAX_TRAINS) return;
  const used = S.trains.map((t) => t.loco.color);
  const col = TB.COLORS.find((k) => !used.includes(k)) || '#2F7FE0';
  const type = ['damp', 'el', 'diesel'][S.trains.length % 3];
  S.trains.push({ loco: { type, color: col }, wagons: [{ type: 'gods', color: '#F5C21B', cargo: null }], fast: false, running: true, pos: null });
  cur = S.trains.length - 1; sel = 0; anim = 1.5;
  A.sfx.fanfare(); changed.add(cur); U.save();
}
function deleteTrain() {
  if (S.trains.length <= 1) return;
  S.trains.splice(cur, 1);
  TB.world.rt.length = 0;
  cur = Math.max(0, cur - 1); sel = 0;
  A.sfx.poof(); U.save();
}

const shop = {
  enter() {
    S = TB.S; sel = 0; anim = 0.8; changed = new Set();
    cur = TB.world.mission().trains ? Math.min(cur, S.trains.length - 1) : 0;
    const m = TB.world.mission();
    if (m.goal && m.goal.kind === 'design' && !TB.world.stats().designed) A.say(m.say); else A.say('workshop');
  },
  leave() {
    // tog som er endret må settes på sporet på nytt (de kan ha blitt lengre)
    for (const i of changed) {
      const tr = S.trains[i];
      if (!tr) continue;
      if (i === 0 && !TB.world.mission().trains) { TB.world.placeStart(); continue; }
      const head = tr.pos ? tr.pos.segs[tr.pos.segs.length - 1] : null;
      tr.pos = null;
      TB.world.placeTrain(i, head ? [head.c, head.r] : null);
    }
    TB.world.rt.length = 0;
    TB.world.revalidate();
    U.save(true);
  },
  draw(t, dt) {
    const { W, H, safe } = V;
    // vegg av treplanker og gulv
    c.fillStyle = '#E8CFA0'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H * 0.62; y += 46) { c.fillStyle = (y / 46) % 2 ? '#E2C592' : '#EAD3A6'; c.fillRect(0, y, W, 44); }
    c.fillStyle = '#B98A52'; c.fillRect(0, H * 0.62, W, H * 0.38);
    c.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < W; x += 90) c.fillRect(x, H * 0.62, 3, H * 0.38);
    const top = safe.top + 10, bh = clamp(Math.min(W, H) * 0.12, 54, 84);
    // knapper øverst: tilbake, togene, nytt tog, ferdig
    button(safe.left + 10, top, bh, bh, { id: 'back', bg: '#3FBF5F', draw: (x, y, z) => ART.iconCheck(c, x, y, z * 0.6, '#fff'), tap: () => { if (!TB.world.checkDesign()) { A.sfx.nope(); return; } A.sfx.whistle(); U.go('world'); } });
    let tx = safe.left + 10 + bh * 1.4;
    (TB.world.mission().trains ? S.trains : S.trains.slice(0, 1)).forEach((tr, i) => {
      button(tx, top, bh, bh, { id: 'tab' + i, active: i === cur, bg: i === cur ? '#FFF1C9' : null,
        draw: (x, y, z) => { c.save(); c.translate(x, y); c.scale(z / 80, z / 80); ART.drawCarTop(c, Object.assign({ loco: true }, tr.loco), 70); c.restore(); },
        tap: () => { cur = i; sel = 0; A.sfx.tap(); anim = 0.6; } });
      tx += bh * 1.15;
    });
    if (S.trains.length < TB.MAX_TRAINS && TB.world.mission().trains) {
      button(tx, top, bh, bh, { id: 'newtrain', draw: (x, y, z) => { c.fillStyle = '#3FBF5F'; c.fillRect(x - z * 0.25, y - z * 0.07, z * 0.5, z * 0.14); c.fillRect(x - z * 0.07, y - z * 0.25, z * 0.14, z * 0.5); }, tap: newTrain });
    }
    if (S.trains.length > 1 && TB.world.mission().trains) {
      button(W - safe.right - 10 - bh, top, bh, bh, { id: 'deltrain', draw: (x, y, z) => ART.iconTrash(c, x, y, z * 0.55, '#C0392B'), hold: holdDel, tap: () => { A.sfx.tap(); A.say('clear_hold'); } });
      if (holdDel.progress > 0) { c.strokeStyle = '#E8443A'; c.lineWidth = 5; c.beginPath(); c.arc(W - safe.right - 10 - bh / 2, top + bh / 2, bh * 0.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, holdDel.progress)); c.stroke(); }
    }
    // toget på skinnene
    const list = cars();
    const s = trainScale(W, H, list);
    const gy = H * 0.6;
    c.fillStyle = '#7A5230'; c.fillRect(0, gy + 6, W, 10);
    c.fillStyle = '#B98A52'; c.fillRect(0, gy - 2, W, 14);
    c.fillStyle = '#E9C78F'; c.fillRect(0, gy, W, 10);
    anim = Math.max(0, anim - dt);
    const total = list.reduce((a, k) => a + (ART.carSideWidth(k) + 16) * s, 0) - 16 * s;
    let x = W / 2 + total / 2;
    const ang = t * 3 * (anim > 0 ? 1 : 0) + (shop.ang || 0);
    if (anim > 0) shop.ang = ang;
    list.forEach((car, k) => {
      const w = ART.carSideWidth(car) * s;
      x -= w;
      const jt = jiggle[k] != null ? t - jiggle[k] : 9;
      const jy = jt < 0.5 ? -Math.sin(jt * Math.PI * 2) * 18 * s * (1 - jt * 2) : 0;
      ART.drawCarSide(c, car, x, gy + jy, s, ang, { selected: k === sel });
      U.hitRect(x - 8 * s, gy - 250 * s, w + 16 * s, 256 * s, { tap: () => {
        if (sel === k) { A.say(car.loco ? TB.LOCOS.find((l) => l.id === car.type).say : TB.WAGONS.find((w2) => w2.id === car.type).say); }
        sel = k; jiggle[k] = U.T; A.sfx.tap();
      } });
      if (k === sel && k > 0) {
        const bx = x + w / 2, by = gy - 290 * s, r = Math.max(26, 34 * s);
        button(bx - r, by - r, r * 2, r * 2, { id: 'rm', bg: '#FFE1DA', r, draw: (xx, yy, z) => ART.iconTrash(c, xx, yy, z * 0.55, '#C0392B'), tap: removeSelected });
      }
      if (k === 0 && car.type !== 'diesel') {
        const bx = x + w / 2, by = gy - 290 * s, r = Math.max(26, 34 * s);
        button(bx - r, by - r, r * 2, r * 2, { id: 'look', r, draw: (xx, yy, z) => ART.iconLens(c, xx, yy, z * 0.6), tap: () => { A.sfx.tap(); U.go('explain', { id: car.type, back: 'shop' }); } });
      }
      x -= 16 * s;
    });
    // skuffen nederst: lokomotiver, vogner og farger
    const trayY = gy + 40, trayH = H - safe.bottom - trayY - 10;
    const rowH = Math.min(trayH / 2 - 6, 120);
    const items = TB.LOCOS.map((l) => ({ kind: 'loco', id: l.id })).concat(TB.WAGONS.map((w) => ({ kind: 'wagon', id: w.id })));
    const iw = Math.min((W - safe.left - safe.right - 40) / items.length - 10, rowH * 1.5);
    let ix = (W - (iw + 10) * items.length + 10) / 2;
    items.forEach((it) => {
      const isCur = it.kind === 'loco' && S.trains[cur].loco.type === it.id;
      const car = it.kind === 'loco' ? { loco: true, type: it.id, color: S.trains[cur].loco.color } : { type: it.id, color: '#9AA1A8', cargo: it.id === 'gods' ? 'tommer' : it.id === 'tank' ? 'melk' : null, people: 2 };
      button(ix, trayY, iw, rowH, {
        id: 'item_' + it.id, active: isCur, bg: it.kind === 'loco' ? '#FFF6E0' : '#EEF6FF',
        draw: (xx, yy, z) => {
          const k = Math.min(iw * 0.85 / ART.carSideWidth(car), rowH * 0.8 / 240);
          ART.drawCarSide(c, car, xx - ART.carSideWidth(car) * k / 2, yy + rowH * 0.38, k, 0, {});
          if (it.kind === 'wagon') { c.fillStyle = '#3FBF5F'; ell(c, xx + iw * 0.38, yy - rowH * 0.32, rowH * 0.13, rowH * 0.13); c.fill(); c.fillStyle = '#fff'; c.fillRect(xx + iw * 0.38 - rowH * 0.08, yy - rowH * 0.34, rowH * 0.16, rowH * 0.04); c.fillRect(xx + iw * 0.38 - rowH * 0.02, yy - rowH * 0.4, rowH * 0.04, rowH * 0.16); }
        },
        down: (px, py) => { if (it.kind === 'wagon') drag = { type: it.id, x: px, y: py, sy: py }; },
        move: (px, py) => { if (drag) { drag.x = px; drag.y = py; } },
        up: (px, py, moved) => {
          const d = drag; drag = null;
          if (it.kind === 'loco') { if (!moved) setLoco(it.id); return; }
          if (!moved || (d && py < trayY)) addWagon(it.id);
        }
      });
      ix += iw + 10;
    });
    // farger
    const cy = trayY + rowH + 14, cs = Math.min(rowH * 0.8, (W - 40) / TB.COLORS.length - 12);
    let cx = (W - (cs + 12) * TB.COLORS.length + 12) / 2;
    const curCol = sel === 0 ? S.trains[cur].loco.color : (S.trains[cur].wagons[sel - 1] || {}).color;
    TB.COLORS.forEach((col) => {
      button(cx, cy, cs, cs, { id: 'col' + col, r: cs / 2, bg: col, active: col === curCol, ring: '#2B2140', tap: () => paint(col),
        draw: (xx, yy, z) => { c.fillStyle = 'rgba(255,255,255,.35)'; ell(c, xx - z * 0.15, yy - z * 0.15, z * 0.12, z * 0.08); c.fill(); } });
      cx += cs + 12;
    });
    if (drag) {
      const car = { type: drag.type, color: '#9AA1A8' };
      const k = 0.5 * s;
      c.save(); c.globalAlpha = 0.85; ART.drawCarSide(c, car, drag.x - 100 * k, drag.y + 60 * k, k, 0, {}); c.restore();
    }
    U.drawParts();
  }
};
const holdDel = { secs: 1.2, fn: deleteTrain, progress: 0 };

U.scenes.shop = shop;
TB.shop = { get cur() { return cur; }, get sel() { return sel; } };
})();
