'use strict';
/* Togbyggeren – forsiden og jernbanen: bygge skinner, kjøre togene, laste og levere. */
(function () {
const U = TB.ui, A = TB.audio, R = TB.track, ART = TB.art;
const { c, V, text, button, clamp, rnd } = U;
const { ell, rr } = ART;
const PIECE = {}; for (const p of TB.PIECES) PIECE[p.id] = p;

// ---------- Tilstand ----------
function starterBoard() {
  const b = R.emptyBoard();
  const put = (col, row, routes, kind) => { b[row][col] = { routes, kind: kind || 'track', state: 0 }; };
  put(7, 4, [[2, 1]]); put(8, 4, [[3, 1]]); put(9, 4, [[3, 1]]); put(10, 4, [[3, 2]]);
  put(10, 5, [[0, 2]], 'station'); put(10, 6, [[0, 2]]); put(10, 7, [[0, 2]]); put(10, 8, [[0, 3]]);
  put(9, 8, [[1, 3]]); put(8, 8, [[1, 3]]); put(7, 8, [[1, 0]]);
  put(7, 7, [[0, 2]]); put(7, 6, [[0, 2]]); put(7, 5, [[0, 2]]);
  return b;
}
function freshState() {
  return {
    board: starterBoard(),
    trains: [{ loco: { type: 'damp', color: '#E8443A' }, wagons: [{ type: 'person', color: '#2F7FE0', people: 0 }, { type: 'gods', color: '#3BAA4A', cargo: null }], fast: false, running: true, pos: null }],
    town: { level: 0 }, sag: { logs: 0, stock: 0 }, visitors: {}, sound: true, tips: {}
  };
}
TB.S = U.load() || freshState();
const S = TB.S;
S.tips = S.tips || {}; S.visitors = S.visitors || {}; S.sag = S.sag || { logs: 0, stock: 0 }; S.town = S.town || { level: 0 };
A.setMuted(S.sound === false);

// ---------- Tog ----------
const LOCO_LEN = 0.86, WAGON_LEN = 0.76, GAP = 0.1;
function carsOf(tr) { return [Object.assign({ loco: true }, tr.loco)].concat(tr.wagons); }
function trainLength(tr) { return LOCO_LEN + tr.wagons.length * (WAGON_LEN + GAP); }
const rt = [];   // kjøretilstand per tog (lagres ikke)
function runtime(i) {
  if (!rt[i]) rt[i] = { v: 0, state: 'go', timer: 0, wait: 0, chug: 0, smoke: 0, lastStation: '', gapSaid: 0 };
  return rt[i];
}
function trainObj(i) {
  const tr = S.trains[i];
  if (!tr.pos) return null;
  return { segs: tr.pos.segs, head: tr.pos.head, length: trainLength(tr) };
}
function setPos(i, o) { S.trains[i].pos = o ? { segs: o.segs, head: o.head } : null; }
function occupiedBy(i) { const o = trainObj(i); return o ? R.occupied(o) : new Set(); }
function othersOcc(i) {
  const s = new Set();
  S.trains.forEach((t, j) => { if (j !== i) for (const k of occupiedBy(j)) s.add(k); });
  return s;
}
// Hvor står vognene? Returnerer liste med { x, y, ang } i rute-koordinater.
function carPoses(i) {
  const tr = S.trains[i], o = trainObj(i);
  if (!o) return [];
  const out = [];
  let f = 0;
  carsOf(tr).forEach((car, k) => {
    const len = k === 0 ? LOCO_LEN : WAGON_LEN;
    const p1 = R.pointAt(o.segs, o.head - f - 0.08), p2 = R.pointAt(o.segs, o.head - f - len + 0.08);
    out.push({ car, x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2, ang: Math.atan2(p1.y - p2.y, p1.x - p2.x), front: p1, len });
    f += len + GAP;
  });
  return out;
}
// Sett toget på sporet: helst der det var, ellers på en stasjon, ellers hvor som helst.
function placeTrain(i, prefer) {
  const len = trainLength(S.trains[i]) + 0.05;
  const avoid = othersOcc(i);
  const cells = [];
  if (prefer) cells.push(prefer);
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) if (S.board[r][col] && S.board[r][col].kind === 'station') cells.push([col, r]);
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) if (S.board[r][col]) cells.push([col, r]);
  for (const [col, r] of cells) {
    if (avoid.has(col + ',' + r)) continue;
    const o = R.placeOn(S.board, col, r, len, avoid);
    if (o) { setPos(i, o); rt[i] = null; return true; }
  }
  setPos(i, null);
  return false;
}
function revalidate() {
  S.trains.forEach((tr, i) => {
    if (tr.pos && tr.pos.segs.every((s) => R.segValid(S.board, s)) && R.totalLen(tr.pos.segs) >= tr.pos.head - 0.01) return;
    const head = tr.pos ? tr.pos.segs[tr.pos.segs.length - 1] : null;
    placeTrain(i, head ? [head.c, head.r] : null);
  });
}

// ---------- Oppsett av skjermen ----------
let L = null;
function layout() {
  const { W, H, safe } = V;
  const portrait = H > W;
  const o = { portrait, rotate: portrait && W < 600 };
  const m = 8;
  const x0 = safe.left + m, x1 = W - safe.right - m, y0 = safe.top + m, y1 = H - safe.bottom - m;
  const nPal = 10;
  if (!portrait) {
    const navW = clamp(Math.min(W, H) * 0.13, 56, 92);
    const availH = y1 - y0;
    const cols = availH / nPal >= 62 ? 1 : 2;
    const item = Math.min(86, availH / Math.ceil(nPal / cols), navW * 1.05);
    o.pal = { x: x0, y: y0, w: cols * item, h: availH, cols, item };
    o.nav = { x: x1 - navW, y: y0, w: navW, h: availH, vertical: true };
    const bx0 = x0 + cols * item + m, bx1 = x1 - navW - m;
    o.T = Math.floor(Math.min((bx1 - bx0) / TB.COLS, availH / TB.ROWS));
    o.bx = Math.round(bx0 + (bx1 - bx0 - o.T * TB.COLS) / 2);
    o.by = Math.round(y0 + (availH - o.T * TB.ROWS) / 2);
  } else {
    const navH = clamp(W * 0.11, 56, 92);
    const availW = x1 - x0;
    const rows = availW / nPal >= 62 ? 1 : 2;
    const item = Math.min(86, availW / Math.ceil(nPal / rows));
    o.nav = { x: x0, y: y0, w: availW, h: navH, vertical: false };
    o.pal = { x: x0, y: y1 - rows * item, w: availW, h: rows * item, rows, item };
    const by0 = y0 + navH + m, by1 = y1 - rows * item - m;
    o.T = Math.floor(Math.min(availW / TB.COLS, (by1 - by0) / TB.ROWS));
    o.bx = Math.round(x0 + (availW - o.T * TB.COLS) / 2);
    o.by = Math.round(by0 + (by1 - by0 - o.T * TB.ROWS) / 2);
  }
  return o;
}
function palSlots(n) {
  const P = L.pal, out = [];
  for (let i = 0; i < n; i++) {
    if (!L.portrait) {
      const col = i % P.cols, row = Math.floor(i / P.cols);
      const rowsN = Math.ceil(n / P.cols);
      const y0 = P.y + (P.h - rowsN * P.item) / 2;
      out.push({ x: P.x + col * P.item + 3, y: y0 + row * P.item + 3, s: P.item - 6 });
    } else {
      const per = Math.ceil(n / P.rows);
      const col = i % per, row = Math.floor(i / per);
      const x0 = P.x + (P.w - per * P.item) / 2;
      out.push({ x: x0 + col * P.item + 3, y: P.y + row * P.item + 3, s: P.item - 6 });
    }
  }
  return out;
}
const toCell = (x, y) => ({ col: Math.floor((x - L.bx) / L.T), row: Math.floor((y - L.by) / L.T) });
const inBoard = (col, row) => col >= 0 && row >= 0 && col < TB.COLS && row < TB.ROWS;
const sx = (x) => L.bx + x * L.T, sy = (y) => L.by + y * L.T;

// ---------- Bygninger ----------
const BLD = {};
for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
  const ch = TB.MAP[r][col];
  if (!TB.BUILDINGS[ch]) continue;
  const b = BLD[ch] || (BLD[ch] = { ch, c0: col, r0: r, c1: col, r1: r });
  b.c0 = Math.min(b.c0, col); b.r0 = Math.min(b.r0, r); b.c1 = Math.max(b.c1, col); b.r1 = Math.max(b.r1, r);
}
let townNew = { at: -1, t: 0 };
let info = null;   // { ch, t }

// ---------- Lyd og tale med pause ----------
const lastSaid = {};
function sayOnce(key, cool) {
  const now = U.T;
  if (lastSaid[key] != null && now - lastSaid[key] < (cool || 6)) return;
  lastSaid[key] = now;
  A.say(key);
}

// ---------- Modus og verktøy ----------
let mode = 'drive';      // 'build' eller 'drive'
let tool = null;         // id for skinnebit, 'pencil', 'eraser' eller null
let drag = null;         // det som dras nå
let markers = [];        // røde merker der skinnene ikke henger sammen
let firstEnter = true;
function setMode(m) {
  if (m === mode) return;
  mode = m;
  drag = null;
  if (m === 'drive') {
    revalidate();
    const hasSwitch = S.board.some((row) => row.some((p) => p && R.isSwitch(p)));
    if (hasSwitch && !S.tips.switch) { S.tips.switch = 1; A.say(['mode_drive', 'switch_tip']); }
    else A.say('mode_drive');
    A.sfx.whistle();
  } else {
    A.sfx.tap();
    if (!S.tips.build) { S.tips.build = 1; A.say('mode_build'); } else A.stopVoice();
  }
  U.save();
}

// ---------- Endringer på brettet ----------
function setCell(col, row, p) { S.board[row][col] = p; revalidate(); U.save(); }
function tryPlace(def, col, row) {
  if (!inBoard(col, row)) return false;
  if (S.board[row][col]) return false;
  const p = R.bestRotation(S.board, def, col, row);
  if (!p) {
    const why = R.whyNot(R.makePiece(def, 0), col, row) || R.whyNot(R.makePiece(def, 1), col, row) || 'cant_build';
    A.sfx.nope(); sayOnce(why, 4); shake = { col, row, t: U.T };
    return false;
  }
  setCell(col, row, p);
  A.sfx.place();
  U.burst('dust', sx(col + 0.5), sy(row + 0.5), 6, { size: L.T * 0.12, max: 80, g: 0, life: 0.5 });
  return true;
}
let shake = null;
function rotateCell(col, row) {
  const p = S.board[row][col];
  const q = R.nextRotation(p, col, row);
  if (!q) { A.sfx.nope(); shake = { col, row, t: U.T }; return; }
  if (R.isSwitch(q)) q.state = p.state;
  setCell(col, row, q);
  A.sfx.rotate();
}
function eraseCell(col, row) {
  if (!inBoard(col, row) || !S.board[row][col]) return;
  setCell(col, row, null);
  A.sfx.poof();
  U.burst('dust', sx(col + 0.5), sy(row + 0.5), 10, { size: L.T * 0.16, max: 120, g: 0, life: 0.6, col: 'rgba(233,199,143,.9)' });
}
function toggleSwitch(col, row) {
  const p = S.board[row][col];
  for (let i = 0; i < S.trains.length; i++) if (occupiedBy(i).has(col + ',' + row)) { A.sfx.nope(); return; }
  p.state = 1 - p.state;
  A.sfx.click(); U.save();
}
function clearAll() {
  S.board = R.emptyBoard();
  S.trains.forEach((t) => { t.pos = null; });
  revalidate(); U.save(true);
  A.sfx.poof(); A.say('cleared');
  U.burst('dust', sx(7), sy(4.5), 30, { size: L.T * 0.25, max: 300, g: 0, life: 0.8, col: 'rgba(233,199,143,.9)' });
}

// ---------- Tegne skinner med fingeren ----------
let pencil = null;   // { cells: [[c,r]], backup }
function pencilStart(col, row) {
  pencil = { cells: [[col, row]], said: false };
  pencil.backup = S.board[row][col];
  if (!S.board[row][col]) provisional(col, row, null);
}
function provisional(col, row, fromEdge) {
  // siste rute: legg en rett bit i retningen vi kom fra (byttes ut når fingeren går videre)
  const back = pencil.backup;
  if (back) return;
  const e = fromEdge == null ? 3 : fromEdge;
  const p = { routes: [[e, R.OPP(e)]], kind: 'track', state: 0 };
  if (!R.whyNot(p, col, row)) S.board[row][col] = p;
}
function pencilStep(col, row) {
  const cells = pencil.cells;
  const [pc, pr] = cells[cells.length - 1];
  if (col === pc && row === pr) return;
  if (Math.abs(col - pc) + Math.abs(row - pr) !== 1) {
    // fingeren hoppet over ruter: gå ett steg av gangen
    if (col !== pc) pencilStep(pc + Math.sign(col - pc), pr);
    else pencilStep(pc, pr + Math.sign(row - pr));
    pencilStep(col, row);
    return;
  }
  if (!inBoard(col, row)) return;
  const eOut = col > pc ? 1 : col < pc ? 3 : row > pr ? 2 : 0;
  // ruta vi forlater: nå vet vi både inngang og utgang
  const prevPrev = cells.length >= 2 ? cells[cells.length - 2] : null;
  const old = pencil.backup;
  let eIn;
  if (prevPrev) eIn = prevPrev[0] > pc ? 1 : prevPrev[0] < pc ? 3 : prevPrev[1] > pr ? 2 : 0;
  if (eIn != null && eIn !== eOut) {
    const merged = R.mergeRoute(old, eIn, eOut);
    if (!R.whyNot(merged, pc, pr)) S.board[pr][pc] = merged;
    else { S.board[pr][pc] = old; if (!pencil.said) { pencil.said = true; sayOnce(R.whyNot(merged, pc, pr), 4); A.sfx.nope(); } }
  } else if (eIn == null && !old) {
    const p = { routes: [[R.OPP(eOut), eOut]], kind: 'track', state: 0 };
    if (!R.whyNot(p, pc, pr)) S.board[pr][pc] = p;
  } else if (eIn == null && old && !R.hasEnd(old, eOut) && old.kind === 'track') {
    // start fra en bit som finnes: lag sporveksel hvis det går
    const e0 = R.ends(old).find((e) => e !== eOut && R.OPP(e) === eOut) ?? R.ends(old)[0];
    const merged = R.mergeRoute(old, e0, eOut);
    if (!R.whyNot(merged, pc, pr) && R.shared(merged.routes[0], merged.routes[1] || []) != null) S.board[pr][pc] = merged;
  }
  cells.push([col, row]);
  pencil.backup = S.board[row][col];
  if (!S.board[row][col]) provisional(col, row, R.OPP(eOut));
  else if (pencil.backup && pencil.backup.kind !== 'track') { /* stasjon eller buffer: la den være */ }
  A.sfx.clack(2);
}
function pencilEnd() {
  if (!pencil) return;
  const cells = pencil.cells, old = pencil.backup;
  if (cells.length >= 2 && old && old.kind === 'track' && old.routes.length === 1) {
    // sporet ble tegnet inn i en skinne som fantes: lag en sporveksel der det går
    const [lc, lr] = cells[cells.length - 1], [pc, pr] = cells[cells.length - 2];
    const eIn = pc > lc ? 1 : pc < lc ? 3 : pr > lr ? 2 : 0;
    if (!R.hasEnd(old, eIn)) {
      for (const e0 of R.ends(old)) {
        if (e0 === R.OPP(eIn)) continue;
        const merged = R.mergeRoute(old, eIn, e0);
        if (merged !== old && !R.whyNot(merged, lc, lr)) { merged.state = 0; S.board[lr][lc] = merged; break; }
      }
    }
  }
  pencil = null;
  revalidate(); U.save();
  A.sfx.place();
}

// ---------- Kjøring ----------
function stepTrain(i, dt) {
  const tr = S.trains[i], st = runtime(i);
  const o = trainObj(i);
  if (!o) return;
  const target = !tr.running ? 0 : st.state !== 'go' ? 0 : tr.fast ? 1.7 : 0.9;
  const acc = st.state === 'go' ? 1.6 : 4;
  st.v += clamp(target - st.v, -acc * dt, acc * dt);
  if (st.state === 'stop') {
    st.timer -= dt;
    if (st.timer <= 0) { st.state = 'go'; A.sfx[tr.loco.type === 'damp' ? 'whistle' : 'horn'](); }
  } else if (st.state === 'gap') {
    st.timer -= dt;
    if (st.timer <= 0) { R.reverse(o); st.state = 'go'; }
  } else if (st.state === 'wait') {
    st.wait += dt;
    st.state = 'go';   // prøv igjen (blir satt tilbake til wait hvis sporet fortsatt er opptatt)
  }
  let move = st.v * dt;
  // sakk ned før stasjonen
  const headPt = R.pointAt(o.segs, o.head);
  const hs = headPt.seg;
  const hp = S.board[hs.r] && S.board[hs.r][hs.c];
  const hkey = hs.c + ',' + hs.r;
  if (st.lastStation && st.lastStation !== hkey) st.lastStation = '';
  if (hp && hp.kind === 'station' && R.stationBuilding(hs.c, hs.r) && tr.running && st.state === 'go') {
    const acc0 = R.totalLen(o.segs.slice(0, headPt.i));
    const mid = acc0 + hs.len * 0.55;
    if (st.lastStation !== hkey && o.head < mid && o.head + move >= mid) {
      move = mid - o.head;
      st.lastStation = hkey;
      stationStop(i, hs.c, hs.r);
    }
  }
  let guard = 0;
  while (move > 0 && guard++ < 8) {
    const tot = R.totalLen(o.segs);
    if (o.head + move <= tot) { o.head += move; move = 0; break; }
    move -= tot - o.head; o.head = tot;
    const last = o.segs[o.segs.length - 1];
    if (last.a === last.b) {
      if (!last.out) { R.reverse(o); A.sfx.bump(); st.v = 0.2; sayOnce('bump', 12); }
      break;
    }
    const out = last.b, nc = last.c + R.DX[out], nr = last.r + R.DY[out];
    const np = R.at(S.board, nc, nr);
    const pick = R.pickRoute(np, R.OPP(out));
    if (!pick) {
      st.state = 'gap'; st.timer = 1.4; st.v = 0;
      markers.push({ col: last.c, row: last.r, e: out, t: U.T });
      A.sfx.bump();
      if (U.T - st.gapSaid > 10) { st.gapSaid = U.T; A.say('gap'); }
      break;
    }
    if (othersOcc(i).has(nc + ',' + nr)) {
      st.state = 'wait';
      if (st.wait > 2.5) { R.reverse(o); st.wait = 0; st.state = 'go'; }
      else if (st.wait > 1.2) sayOnce('wait_block', 15);
      st.v = 0;
      break;
    }
    st.wait = 0;
    if (R.isSwitch(np) && pick.trailing && np.state !== pick.idx) { np.state = pick.idx; A.sfx.click(); }
    o.segs.push(R.makeSeg(nc, nr, pick.a, pick.b));
    R.trim(o);
    A.sfx.clack(S.trains.length > 1 ? 0.6 : 1);
  }
  setPos(i, o);
  // lyd og røyk
  if (st.v > 0.05) {
    st.chug += st.v * dt;
    if (tr.loco.type === 'damp' && st.chug > 0.28) { st.chug = 0; A.sfx.chug(S.trains.length > 1 ? 0.6 : 1); }
    st.smoke -= dt;
    if (tr.loco.type === 'damp' && st.smoke <= 0) {
      st.smoke = 0.14;
      const pose = carPoses(i)[0];
      if (pose && R.terrain(Math.floor(pose.x), Math.floor(pose.y)) !== '^') {
        const cx = pose.x + Math.cos(pose.ang) * 0.2, cy = pose.y + Math.sin(pose.ang) * 0.2;
        U.addPart({ type: 'smoke', x: sx(cx), y: sy(cy), vx: rnd(-8, 8), vy: -L.T * 0.4, life: 1.3, size: L.T * 0.07, col: 'rgba(245,245,245,1)' });
      }
    }
  }
}

// ---------- Stasjoner: laste av og på ----------
function stationStop(i, col, row) {
  const tr = S.trains[i], st = runtime(i);
  const sb = R.stationBuilding(col, row);
  const B = TB.BUILDINGS[sb.ch];
  st.state = 'stop'; st.timer = 1.6;
  const poses = carPoses(i);
  const bc = BLD[sb.ch];
  const bx = sx((bc.c0 + bc.c1 + 1) / 2), by = sy((bc.r0 + bc.r1 + 1) / 2);
  let delay = 0, loaded = false, delivered = false, missing = null, people = 0, peopleOff = 0;
  tr.wagons.forEach((w, k) => {
    const pose = poses[k + 1];
    if (!pose) return;
    const wx = sx(pose.x), wy = sy(pose.y);
    // passasjerer
    if (w.type === 'person') {
      const off = w.people || 0;
      if (off) { peopleOff += off; w.people = 0; if (!B.people) S.visitors[sb.ch] = (S.visitors[sb.ch] || 0) + off; fly('folk', wx, wy, bx, by, delay); delay += 0.25; }
      const on = B.people ? 4 : Math.min(4, S.visitors[sb.ch] || 0);
      if (on) { if (!B.people) S.visitors[sb.ch] -= on; later(delay + 0.5, () => { w.people = on; }); fly('folk', bx, by, wx, wy, delay + 0.1); delay += 0.25; people += on; }
      return;
    }
    // levere
    if (w.cargo && B.takes && B.takes.includes(w.cargo)) {
      const cg = w.cargo; w.cargo = null;
      fly(cg, wx, wy, bx, by, delay, () => receive(sb.ch, cg));
      delay += 0.35; delivered = true;
    }
    // laste på
    if (!w.cargo && B.gives) {
      const need = TB.CARGO[B.gives].wagon;
      if (w.type !== need) { if (!loaded) missing = missing || need; return; }
      if (B.makes && S.sag.stock <= 0) return;
      if (B.makes) S.sag.stock--;
      const cg = B.gives;
      fly(cg, bx, by, wx, wy, delay + 0.2, () => { w.cargo = cg; A.sfx.thunk(); });
      delay += 0.35; loaded = true; missing = null;
    }
  });
  st.timer = 1.4 + delay;
  if (delivered) A.say('delivered');
  else if (loaded) A.say('loaded');
  else if (people && B.people) A.say('all_aboard');
  else if (peopleOff) A.say('thanks_trip');
  else if (missing && !tr.wagons.some((w) => w.type === missing)) sayOnce(missing === 'tank' ? 'need_tank' : 'need_gods', 20);
  else if (B.makes && S.sag.logs > 0 && !S.sag.stock) sayOnce('sawing', 20);
  U.save();
}
const timers = [];
function later(sec, fn) { timers.push({ t: U.T + sec, fn }); }
function fly(cargo, x0, y0, x1, y1, delay, onEnd) {
  later(delay || 0, () => {
    U.addPart({ type: 'fly', cargo, x0, y0, x1, y1, life: 0.7, size: L.T * 0.4, arc: L.T * 0.6, onEnd });
    A.sfx.pop();
  });
}
function receive(ch, cargo) {
  A.sfx.thunk();
  const bc = BLD[ch];
  const cx = sx((bc.c0 + bc.c1 + 1) / 2), cy = sy((bc.r0 + bc.r1 + 1) / 2);
  if (ch === 'S') { S.sag.logs++; }
  if (ch === 'T') {
    if (cargo === 'melk') { A.sfx.cheer(); later(0.8, () => A.say('milk_thanks')); U.burst('star', cx, cy, 10, { size: L.T * 0.12, up: 120 }); }
    else {
      const max = 12 - 3;
      if (S.town.level < max) { townNew = { at: 3 + S.town.level, t: U.T }; S.town.level++; }
      A.sfx.fanfare();
      later(1.2, () => A.say('town_grows'));
      U.burst('confetti', cx, cy, 30, { size: L.T * 0.14, up: 200, cols: ['#E8443A', '#F5C21B', '#2F7FE0', '#3BAA4A', '#8E5BD8'] });
    }
  }
  U.save();
}
// Sagbruket sager ett tømmer om gangen.
let sawT = 0;
function stepSaw(dt) {
  if (S.sag.logs > 0) {
    sawT += dt;
    if (sawT > 0.05 && Math.floor((sawT - dt) * 2) !== Math.floor(sawT * 2)) A.sfx.saw();
    if (sawT >= 3) { sawT = 0; S.sag.logs--; S.sag.stock = Math.min(9, S.sag.stock + 1); A.sfx.thunk(); U.save(); }
  } else sawT = 0;
}

// ---------- Veien, bommene og båten ----------
const crossK = {};   // "c,r" -> 0..1
let roadCars = [], carSpawn = [1, 2.5], boat = null, boatT = 8, bellT = 0;
const CAR_COLS = ['#E8443A', '#2F7FE0', '#F5C21B', '#3BAA4A', '#FF8A2A', '#8E5BD8', '#F2F2EE'];
function crossings() {
  const out = [];
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) if (TB.MAP[r][col] === '=' && S.board[r][col]) out.push([col, r]);
  return out;
}
function stepRoad(dt) {
  const xs = crossings();
  const allPoses = [];
  S.trains.forEach((t, i) => { for (const p of carPoses(i)) allPoses.push(p); });
  let anyClosing = false;
  for (const [col, r] of xs) {
    const key = col + ',' + r;
    const near = allPoses.some((p) => Math.abs(p.x - (col + 0.5)) < 0.9 && Math.abs(p.y - (r + 0.5)) < 1.7);
    const k = crossK[key] || 0;
    crossK[key] = clamp(k + (near ? dt * 1.6 : -dt * 1.2), 0, 1);
    if (near || crossK[key] > 0.05) anyClosing = true;
  }
  if (anyClosing && mode === 'drive') { bellT -= dt; if (bellT <= 0) { bellT = 0.5; A.sfx.bell(); } } else bellT = 0;
  // biler: fil 0 kjører mot høyre, fil 1 mot venstre
  for (let lane = 0; lane < 2; lane++) {
    carSpawn[lane] -= dt;
    if (carSpawn[lane] <= 0) {
      carSpawn[lane] = rnd(3, 7);
      const x = lane === 0 ? -0.3 : 11;
      if (!roadCars.some((k) => k.lane === lane && Math.abs(k.x - x) < 0.7)) roadCars.push({ lane, x, v: 0, col: CAR_COLS[Math.floor(Math.random() * CAR_COLS.length)] });
    }
  }
  for (const k of roadCars) {
    const dir = k.lane === 0 ? 1 : -1;
    let target = 1.1;
    const front = k.x + dir * 0.2;
    for (const [col] of xs) {
      const key = col + ',7';
      if ((crossK[key] || 0) < 0.08) continue;
      const stopAt = dir > 0 ? col - 0.02 : col + 1.02;
      const dist = (stopAt - front) * dir;
      if (dist > -0.05 && dist < 0.6) target = 0;
    }
    for (const o of roadCars) if (o !== k && o.lane === k.lane && (o.x - k.x) * dir > 0 && (o.x - k.x) * dir < 0.55) target = 0;
    k.v += clamp(target - k.v, -4 * dt, 2 * dt);
    k.x += k.v * dir * dt;
  }
  roadCars = roadCars.filter((k) => k.x > -0.6 && k.x < 11.05);
  // båten på elva
  if (!boat) { boatT -= dt; if (boatT <= 0) { boat = { y: -0.6 }; boatT = rnd(18, 30); } }
  else { boat.y += dt * 0.35; if (boat.y > TB.ROWS + 0.6) boat = null; }
}

// ---------- Tegning av brettet ----------
function drawBoard(t) {
  const T = L.T;
  c.save();
  c.translate(L.bx, L.by);
  c.fillStyle = 'rgba(80,50,20,.25)'; rr(c, -T * 0.12, -T * 0.08, TB.COLS * T + T * 0.24, TB.ROWS * T + T * 0.3, T * 0.3); c.fill();
  c.save(); rr(c, 0, 0, TB.COLS * T, TB.ROWS * T, T * 0.2); c.clip();
  ART.drawTerrain(c, T, t);
  if (boat) ART.drawBoat(c, 6.5 * T, boat.y * T, T, t);
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) if (TB.MAP[r][col] === 'w') ART.drawRoadBridge(c, T, col, r);
  // bygningene
  for (const ch in BLD) {
    const b = BLD[ch];
    ART.drawBuilding(c, ch, b.c0 * T, b.r0 * T, (b.c1 - b.c0 + 1) * T, (b.r1 - b.r0 + 1) * T, T,
      { t, stock: S.sag.stock, logs: S.sag.logs, saw: ch === 'S' && S.sag.logs > 0 ? (sawT / 3) : 0, level: S.town.level, newAt: townNew.at, newT: townNew.t });
  }
  // rutenett når man bygger
  if (mode === 'build') {
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1;
    c.beginPath();
    for (let col = 1; col < TB.COLS; col++) { c.moveTo(col * T, 0); c.lineTo(col * T, TB.ROWS * T); }
    for (let r = 1; r < TB.ROWS; r++) { c.moveTo(0, r * T); c.lineTo(TB.COLS * T, r * T); }
    c.stroke();
  }
  // skinnene
  const open = mode === 'build' ? R.openEnds(S.board) : [];
  for (let r = 0; r < TB.ROWS; r++) for (let col = 0; col < TB.COLS; col++) {
    const p = S.board[r][col];
    if (!p) continue;
    if (drag && drag.kind === 'piece' && drag.from && drag.from[0] === col && drag.from[1] === r) continue;
    c.save();
    let ox = 0;
    if (shake && shake.col === col && shake.row === r && t - shake.t < 0.4) ox = Math.sin((t - shake.t) * 60) * T * 0.06;
    c.translate(col * T + ox, r * T);
    const ter = TB.MAP[r][col];
    ART.drawPiece(c, p, T, {
      terrain: ter, t, hint: mode === 'drive',
      building: p.kind === 'station' ? R.stationBuilding(col, r) : null,
      open: open.filter((o) => o.c === col && o.r === r).map((o) => o.e)
    });
    if (ter === '=') ART.drawCrossing(c, T, crossK[col + ',' + r] || 0, t);
    c.restore();
  }
  // biler
  for (const k of roadCars) ART.drawCar(c, k.x * T, (7 + (k.lane === 0 ? 0.36 : 0.64)) * T, T, k.lane === 0 ? 1 : -1, k.col);
  // togene
  S.trains.forEach((tr, i) => {
    const sel = drag && drag.kind === 'train' && drag.idx === i;
    for (const p of carPoses(i)) {
      c.save(); c.translate(p.x * T, p.y * T); c.rotate(p.ang);
      if (sel) c.globalAlpha = 0.35;
      ART.drawCarTop(c, p.car, T);
      c.restore();
    }
  });
  ART.drawMountain(c, T, S.board, mode === 'build' ? 0.45 : 1);
  // merker der toget ikke kom videre
  markers = markers.filter((m) => t - m.t < 3);
  for (const m of markers) {
    const x = (m.col + R.EDGE[m.e][0]) * T, y = (m.row + R.EDGE[m.e][1]) * T;
    const pulse = 1 + Math.sin(t * 8) * 0.12;
    c.fillStyle = '#FF3B2F'; ell(c, x, y, T * 0.22 * pulse, T * 0.22 * pulse); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = T * 0.04; c.stroke();
    text('!', x, y + T * 0.01, T * 0.3, '#fff');
  }
  // last ved bygningene
  drawBadges(t);
  c.restore();
  c.restore();
}
function badge(x, y, T, icons, arrow) {
  const n = icons.length, s = T * 0.34, w = n * s + (arrow ? s * 0.6 : 0) + T * 0.16;
  c.fillStyle = 'rgba(0,0,0,.15)'; rr(c, x - w / 2, y - s * 0.6 + 3, w, s * 1.2, s * 0.6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.92)'; rr(c, x - w / 2, y - s * 0.6, w, s * 1.2, s * 0.6); c.fill();
  let cx = x - w / 2 + T * 0.08 + s / 2;
  icons.forEach((ic, k) => {
    if (ic === '>') { ART.iconArrow(c, cx - s * 0.2, y, s * 0.7, 1, '#2B2140'); cx += s * 0.6; return; }
    ART.drawCargoIcon(c, ic, cx, y, s * 0.8); cx += s;
  });
}
function drawBadges(t) {
  const T = L.T;
  const at = (ch) => { const b = BLD[ch]; return { x: (b.c0 + b.c1 + 1) / 2 * T, y: b.r0 * T + T * 0.05 }; };
  let p = at('F'); badge(p.x, p.y + T * 0.15, T, ['tommer']);
  p = at('G'); badge(p.x, p.y + T * 0.15, T, ['melk']);
  p = at('M'); badge(p.x, (BLD.M.r1 + 1) * T - T * 0.1, T, ['stein']);
  p = at('S'); badge(p.x, p.y + T * 0.15, T, ['tommer', '>', 'planker'], true);
  p = at('T'); badge(p.x, p.y + T * 0.15, T, ['planker', 'stein', 'melk']);
  if (info && t - info.t < 5) {
    const b = BLD[info.ch], B = TB.BUILDINGS[info.ch];
    const x = (b.c0 + b.c1 + 1) / 2 * T, y = (b.r0 + b.r1 + 1) / 2 * T;
    const icons = B.takes ? B.takes.slice() : [];
    if (B.takes && B.gives) icons.push('>');
    if (B.gives) icons.push(B.gives);
    if (B.people) icons.push('folk');
    const k = Math.min(1, (t - info.t) * 4);
    c.save(); c.translate(x, y); c.scale(k * 1.5, k * 1.5); badge(0, 0, T, icons, !!B.takes); c.restore();
  }
}

// ---------- Panelene ----------
const PAL = ['rett', 'sving', 'veksel_h', 'veksel_v', 'kryss', 'stopp', 'stasjon', 'pencil', 'eraser', 'clear'];
const holdClear = { secs: 1.2, fn: clearAll, progress: 0 };
function pieceIcon(def, x, y, s) {
  const k = s * 0.78;
  c.save(); c.translate(x - k / 2, y - k / 2);
  c.fillStyle = '#9BD16C'; rr(c, 0, 0, k, k, k * 0.14); c.fill();
  const p = R.makePiece(def, def.id === 'sving' ? 0 : 0);
  if (def.id === 'stopp') { p.routes = [[2, 2]]; }
  ART.drawPiece(c, p, k, { t: 0 });
  c.restore();
}
function drawPalette(t) {
  const slots = palSlots(PAL.length);
  PAL.forEach((id, i) => {
    const s = slots[i];
    const def = PIECE[id];
    const active = tool === id;
    let draw;
    if (def) draw = (x, y, z) => pieceIcon(def, x, y, z);
    else if (id === 'pencil') draw = (x, y, z) => ART.iconPencil(c, x, y, z * 0.7);
    else if (id === 'eraser') draw = (x, y, z) => ART.iconEraser(c, x, y, z * 0.7);
    else draw = (x, y, z) => {
      ART.iconTrash(c, x, y, z * 0.55, '#C0392B');
      if (holdClear.progress > 0) { c.strokeStyle = '#E8443A'; c.lineWidth = z * 0.08; c.beginPath(); c.arc(x, y, z * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, holdClear.progress)); c.stroke(); }
    };
    if (id === 'clear') {
      button(s.x, s.y, s.s, s.s, { id: 'pal_' + id, draw, hold: holdClear, tap: () => { A.sfx.tap(); sayOnce('clear_hold', 3); } });
      return;
    }
    button(s.x, s.y, s.s, s.s, {
      id: 'pal_' + id, draw, active, bg: active ? '#FFF1C9' : null,
      down: (x, y) => { if (def) drag = { kind: 'new', def, x, y, moved: false }; },
      move: (x, y) => { if (drag && drag.kind === 'new') { drag.x = x; drag.y = y; drag.moved = true; } },
      up: (x, y, moved) => {
        const d = drag; drag = null;
        if (d && d.kind === 'new' && moved) {
          const { col, row } = toCell(x, y);
          if (inBoard(col, row)) { if (S.board[row][col]) { A.sfx.nope(); shake = { col, row, t: U.T }; } else tryPlace(d.def, col, row); }
          return;
        }
        tool = tool === id ? null : id;
        A.sfx.tap();
        if (id === 'pencil' && tool) sayOnce('mode_build', 30);
      }
    });
  });
}
function trainIcon(tr, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 70, s / 70);
  ART.drawCarTop(c, Object.assign({ loco: true }, tr.loco), 60, {});
  c.restore();
}
function drawTrainPanel(t) {
  const items = [];
  S.trains.forEach((tr, i) => {
    items.push({ id: 'tr_horn' + i, draw: (x, y, z) => { trainIcon(tr, x, y, z * 0.9); if (!tr.pos) { c.fillStyle = '#E8443A'; ell(c, x + z * 0.3, y - z * 0.3, z * 0.14, z * 0.14); c.fill(); text('!', x + z * 0.3, y - z * 0.29, z * 0.2, '#fff'); } },
      tap: () => { if (!tr.pos) { placeTrain(i) || A.say('no_room'); return; } honk(i); } });
    items.push({ id: 'tr_run' + i, bg: tr.running ? '#FFE1DA' : '#DFF5D8',
      draw: (x, y, z) => (tr.running ? ART.iconPause(c, x, y, z * 0.55, '#C0392B') : ART.iconPlay(c, x, y, z * 0.55, '#2E9E44')),
      tap: () => { tr.running = !tr.running; A.sfx.tap(); if (tr.running) honk(i); U.save(); } });
    items.push({ id: 'tr_fast' + i, draw: (x, y, z) => (tr.fast ? ART.iconHare(c, x, y, z * 0.7) : ART.iconSnail(c, x, y, z * 0.7)),
      tap: () => { tr.fast = !tr.fast; A.sfx.rotate(); U.save(); } });
  });
  const slots = palSlots(Math.max(items.length, 3));
  items.forEach((it, k) => { const s = slots[k]; button(s.x, s.y, s.s, s.s, it); });
}
function honk(i) {
  const tr = S.trains[i];
  if (tr.loco.type === 'damp') A.sfx.whistle(); else A.sfx.horn();
  const p = carPoses(i)[0];
  if (p) U.burst('star', sx(p.x), sy(p.y), 6, { size: L.T * 0.08, g: 0, max: 90, life: 0.6, col: '#FFFFFF' });
}
function drawNav(t) {
  const N = L.nav;
  const n = 5;
  const s = N.vertical ? Math.min(N.w, N.h / (n + 1.2)) : Math.min(N.h, N.w / (n + 1.2));
  const pos = (k, big) => {
    if (N.vertical) {
      const ys = [0, 1, 2.6, 3.8, 5.0];
      const y0 = N.y + (N.h - s * 5.8) / 2;
      return { x: N.x + (N.w - s) / 2, y: y0 + ys[k] * s, w: s, h: big ? s * 1.4 : s * 0.92 };
    }
    const xs = [0, 1, 2.6, 3.8, 5.0];
    const x0 = N.x + (N.w - s * 5.8) / 2;
    return { x: x0 + xs[k] * s, y: N.y + (N.h - s) / 2, w: big ? s * 1.4 : s * 0.92, h: s };
  };
  let p = pos(0);
  button(p.x, p.y, p.w, p.h * 0.92, { id: 'home', draw: (x, y, z) => ART.iconHome(c, x, y, z * 0.55, '#FF8A2A'), tap: () => { A.sfx.tap(); U.save(true); U.go('title'); } });
  p = pos(1, true);
  const building = mode === 'build';
  button(p.x, p.y + (N.vertical ? 0 : 0), p.w, p.h, {
    id: 'mode', bg: building ? '#3FBF5F' : '#FF8A2A', r: Math.min(p.w, p.h) * 0.3,
    draw: (x, y, z) => (building ? ART.iconPlay(c, x, y, z * 0.62, '#fff') : ART.iconHammer(c, x, y, z * 0.66)),
    tap: () => setMode(building ? 'drive' : 'build')
  });
  p = pos(2);
  button(p.x, p.y, p.w, p.h, { id: 'shop', draw: (x, y, z) => trainIcon(S.trains[0], x, y, z * 0.85), tap: () => { A.sfx.tap(); U.save(true); U.go('shop'); } });
  p = pos(3);
  button(p.x, p.y, p.w, p.h, { id: 'explain', draw: (x, y, z) => ART.iconLens(c, x, y, z * 0.62), tap: () => { A.sfx.tap(); U.go('explain'); } });
  p = pos(4);
  button(p.x, p.y, p.w, p.h, { id: 'sound', draw: (x, y, z) => ART.iconSound(c, x, y, z * 0.55, !A.isMuted()), tap: () => { S.sound = A.isMuted(); A.setMuted(!S.sound); A.sfx.tap(); U.save(); } });
}

// ---------- Scenen ----------
const world = {
  enter() {
    L = layout(); revalidate();
    if (firstEnter) { firstEnter = false; if (!S.tips.hello) { S.tips.hello = 1; A.say('hello'); } }
  },
  leave() { drag = null; pencil = null; },
  draw(t, dt) {
    if (!L || L.gen !== V.gen) { L = layout(); L.gen = V.gen; }
    const { W, H } = V;
    // gulvet (et lekerom)
    c.fillStyle = '#F1DDB4'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(190,140,80,.12)';
    for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 3, H);
    if (L.rotate) { drawRotate(t); return; }
    // logikk
    if (mode === 'drive') {
      for (let i = 0; i < S.trains.length; i++) stepTrain(i, dt);
      stepSaw(dt);
    }
    stepRoad(dt);
    for (let k = timers.length - 1; k >= 0; k--) if (U.T >= timers[k].t) { const f = timers[k].fn; timers.splice(k, 1); f(); }
    drawBoard(t);
    U.drawParts();
    if (mode === 'build') drawPalette(t); else drawTrainPanel(t);
    drawNav(t);
    // det som dras
    if (drag && drag.kind === 'new' && drag.moved) ghost(drag.def, drag.x, drag.y);
    if (drag && drag.kind === 'piece' && drag.moved) {
      const T = L.T;
      c.save(); c.translate(drag.x - T / 2, drag.y - T / 2 - T * 0.3); c.globalAlpha = 0.9; ART.drawPiece(c, drag.piece, T, {}); c.restore();
    }
    if (drag && drag.kind === 'train') {
      c.save(); c.translate(drag.x, drag.y - L.T * 0.4); c.globalAlpha = 0.9; ART.drawCarTop(c, Object.assign({ loco: true }, S.trains[drag.idx].loco), L.T * 1.3); c.restore();
    }
  },
  down(x, y) {
    const { col, row } = toCell(x, y);
    if (!inBoard(col, row)) return;
    const p = S.board[row][col];
    // fanget et tog?
    const ti = trainAt(x, y);
    if (mode === 'drive') {
      if (ti >= 0) { honk(ti); S.trains[ti].running = !S.trains[ti].running; if (S.trains[ti].running) runtime(ti).state = 'go'; return; }
      if (p && R.isSwitch(p)) { toggleSwitch(col, row); return; }
      const ch = TB.MAP[row][col];
      if (TB.BUILDINGS[ch]) { info = { ch, t: U.T }; A.say(TB.BUILDINGS[ch].say); A.sfx.tap(); }
      return;
    }
    if (ti >= 0 && tool !== 'eraser' && tool !== 'pencil') { drag = { kind: 'train', idx: ti, x, y }; A.sfx.magnet(); return; }
    if (tool === 'pencil') { pencilStart(col, row); return; }
    if (tool === 'eraser') { drag = { kind: 'erase' }; eraseCell(col, row); return; }
    if (p) { drag = { kind: 'piece', piece: p, from: [col, row], x, y, sx: x, sy: y, moved: false }; return; }
    if (tool && PIECE[tool]) { drag = { kind: 'stamp' }; tryPlace(PIECE[tool], col, row); return; }
    const ch = TB.MAP[row][col];
    if (TB.BUILDINGS[ch]) { info = { ch, t: U.T }; A.say(TB.BUILDINGS[ch].say); }
  },
  move(x, y) {
    const { col, row } = toCell(x, y);
    if (pencil) { if (inBoard(col, row)) pencilStep(col, row); return; }
    if (!drag) return;
    if (drag.kind === 'erase') { eraseCell(col, row); return; }
    if (drag.kind === 'stamp') { if (inBoard(col, row) && !S.board[row][col]) tryPlace(PIECE[tool], col, row); return; }
    drag.x = x; drag.y = y;
    if (drag.kind === 'piece' && !drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > L.T * 0.35) {
      drag.moved = true;
      S.board[drag.from[1]][drag.from[0]] = null;
      revalidate();
      A.sfx.pop();
    }
  },
  up(x, y) {
    if (pencil) { pencilEnd(); return; }
    const d = drag; drag = null;
    if (!d) return;
    const { col, row } = toCell(x, y);
    if (d.kind === 'piece') {
      if (!d.moved) { rotateCell(d.from[0], d.from[1]); return; }
      // flytt biten: legg den der fingeren slapp (beholder retningen hvis den passer)
      if (inBoard(col, row) && !S.board[row][col]) {
        if (!R.whyNot(d.piece, col, row)) { setCell(col, row, d.piece); A.sfx.place(); return; }
        const def = { routes: d.piece.routes, kind: d.piece.kind };
        if (tryPlace(def, col, row)) return;
      } else if (!inBoard(col, row)) { A.sfx.poof(); revalidate(); U.save(); return; }
      // ikke plass: legg den tilbake
      S.board[d.from[1]][d.from[0]] = d.piece; revalidate(); A.sfx.nope();
      return;
    }
    if (d.kind === 'train') {
      if (inBoard(col, row) && S.board[row][col]) {
        const old = S.trains[d.idx].pos;
        S.trains[d.idx].pos = null;
        if (placeTrain(d.idx, [col, row]) && S.trains[d.idx].pos.segs.some((s) => s.c === col && s.r === row)) { A.sfx.magnet(); A.sfx.place(); U.save(); return; }
        S.trains[d.idx].pos = old;
      }
      A.sfx.nope();
    }
    U.save();
  }
};
function trainAt(x, y) {
  const px = (x - L.bx) / L.T, py = (y - L.by) / L.T;
  for (let i = 0; i < S.trains.length; i++) for (const p of carPoses(i)) if (Math.hypot(p.x - px, p.y - py) < 0.42) return i;
  return -1;
}
function ghost(def, x, y) {
  const T = L.T;
  const { col, row } = toCell(x, y);
  if (inBoard(col, row) && !S.board[row][col]) {
    const p = R.bestRotation(S.board, def, col, row);
    c.save(); c.translate(L.bx + col * T, L.by + row * T);
    c.fillStyle = p ? 'rgba(255,255,255,.35)' : 'rgba(255,60,40,.3)'; c.fillRect(0, 0, T, T);
    if (p) { c.globalAlpha = 0.55; ART.drawPiece(c, p, T, { terrain: TB.MAP[row][col] }); }
    c.restore();
  }
  c.save(); c.translate(x - T / 2, y - T / 2 - T * 0.5); c.globalAlpha = 0.9;
  ART.drawPiece(c, R.makePiece(def, 0), T, {});
  c.restore();
}
function drawRotate(t) {
  const { W, H } = V;
  const s = Math.min(W, H) * 0.3;
  c.save(); c.translate(W / 2, H * 0.42); c.rotate(Math.sin(t * 1.5) > 0 ? -Math.PI / 2 * Math.min(1, (Math.sin(t * 1.5)) * 2) : 0);
  c.fillStyle = '#2B2140'; rr(c, -s * 0.3, -s * 0.5, s * 0.6, s, s * 0.08); c.fill();
  c.fillStyle = '#9BD16C'; rr(c, -s * 0.25, -s * 0.42, s * 0.5, s * 0.84, s * 0.04); c.fill();
  c.restore();
  ART.iconArrow(c, W / 2 + s * 0.55, H * 0.42, s * 0.4, 1, '#FF8A2A');
  text('Snu skjermen', W / 2, H * 0.72, Math.min(W * 0.09, 40), '#2B2140');
}

// ---------- Forsiden ----------
const title = {
  enter() { this.x = -400; },
  draw(t, dt) {
    const { W, H, safe } = V;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7CC8F2'); g.addColorStop(1, '#DFF3FF');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // åser
    c.fillStyle = '#A5D77A'; ell(c, W * 0.2, H * 0.92, W * 0.5, H * 0.32); c.fill();
    c.fillStyle = '#8CCB5E'; ell(c, W * 0.85, H * 0.95, W * 0.55, H * 0.3); c.fill();
    c.fillStyle = '#9A8670';
    c.beginPath(); c.moveTo(W * 0.55, H * 0.75); c.lineTo(W * 0.72, H * 0.3); c.lineTo(W * 0.92, H * 0.75); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(W * 0.66, H * 0.45); c.lineTo(W * 0.72, H * 0.3); c.lineTo(W * 0.78, H * 0.45); c.lineTo(W * 0.72, H * 0.41); c.fill();
    for (let i = 0; i < 6; i++) ART.tree(c, W * (0.05 + i * 0.08), H * 0.68 + (i % 2) * 8, Math.min(W, H) * 0.045, i % 2 ? '#2F8A3A' : '#3E9E48');
    // skinner
    const gy = H * 0.8;
    c.fillStyle = '#B98A52'; c.fillRect(0, gy - 2, W, 18);
    c.fillStyle = '#E9C78F'; c.fillRect(0, gy, W, 14);
    c.fillStyle = '#C49558'; c.fillRect(0, gy + 3, W, 2); c.fillRect(0, gy + 9, W, 2);
    // toget
    const s = Math.min(W / 1400, H / 700) * 1.1;
    const tr = S.trains[0];
    const cars = carsOf(tr);
    const totalW = cars.reduce((a, k) => a + (ART.carSideWidth(k) + 16) * s, 0);
    this.x += dt * 140 * s * 1.4;
    if (this.x > W + 50) this.x = -totalW - 50;
    let x = this.x + totalW;
    const ang = this.x / (24 * s);
    cars.forEach((car) => {
      const w = ART.carSideWidth(car) * s;
      x -= w + 16 * s;
      ART.drawCarSide(c, car, x, gy, s, ang, { faces: true });
      if (car.loco && car.type === 'damp' && Math.random() < dt * 6) U.addPart({ type: 'smoke', x: x + 143 * s, y: gy - 170 * s, vx: -30, vy: -40, life: 1.6, size: 18 * s, col: '#fff' });
    });
    U.drawParts();
    const big = Math.min(W / 8, H / 6.5, 96);
    text('Togbyggeren', W / 2, safe.top + H * 0.17, big, '#FF7B2E', { stroke: '#fff' });
    const r = Math.min(W, H) * 0.11, pulse = 1 + Math.sin(t * 4) * 0.05;
    const bx = W / 2, by = H * 0.45;
    c.fillStyle = 'rgba(0,0,0,.15)'; ell(c, bx, by + 6, r * pulse, r * pulse); c.fill();
    c.fillStyle = '#3FBF5F'; ell(c, bx, by, r * pulse, r * pulse); c.fill();
    ART.iconPlay(c, bx + r * 0.08, by, r * 1.1, '#fff');
    U.hitRect(0, 0, W, H, { tap: () => { A.sfx.whistle(); U.go('world'); } });
  }
};

U.scenes.world = world;
U.scenes.title = title;
TB.world = {
  get mode() { return mode; }, setMode, get tool() { return tool; }, setTool: (t) => { tool = t; },
  layout: () => L, carPoses, placeTrain, revalidate, trainLength, carsOf, stationStop, crossK, roadCars: () => roadCars,
  freshState, starterBoard, rt
};
})();
