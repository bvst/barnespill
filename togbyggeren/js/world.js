'use strict';
/* Togbyggeren – forsiden og jernbanen: bygge skinner, kjøre togene, laste og levere. */
(function () {
const U = TB.ui, A = TB.audio, R = TB.track, ART = TB.art;
const { c, V, text, button, clamp, rnd } = U;
const { ell, rr } = ART;
const PIECE = {}; for (const p of TB.PIECES) PIECE[p.id] = p;

// ---------- Sporene oppdragene starter med ----------
function put(b, col, row, routes, kind) { b[row][col] = { routes, kind: kind || 'track', state: 0 }; }
function presetBoard(name) {
  const b = R.emptyBoard();
  // rundbanen ved byen, med stasjon ved byen og ved lekeplassen
  put(b, 7, 4, [[2, 1]]); put(b, 8, 4, [[3, 1]]); put(b, 9, 4, [[3, 1]]); put(b, 10, 4, [[3, 2]]);
  put(b, 10, 5, [[0, 2]], 'station'); put(b, 10, 6, [[0, 2]]); put(b, 10, 7, [[0, 2]]); put(b, 10, 8, [[0, 3]]);
  put(b, 9, 8, [[1, 3]]); put(b, 8, 8, [[1, 3]]); put(b, 7, 8, [[1, 0]]);
  put(b, 7, 7, [[0, 2]]); put(b, 7, 6, [[0, 2]]); put(b, 7, 5, [[0, 2]], 'station');
  if (name === 'broken') { b[4][7] = null; b[4][8] = null; b[8][7] = null; }
  if (name === 'nostation') b[5][7] = null;
  if (['spur', 'spurdone', 'farm', 'farmdone'].includes(name)) {
    // sidespor opp til gruva
    put(b, 9, 3, [[0, 2]], 'station'); put(b, 9, 2, [[2, 2]], 'end');
    if (name !== 'spur') put(b, 9, 4, [[1, 3], [1, 0]]);
  }
  if (name === 'farm' || name === 'farmdone') {
    // sidespor over elva til gården (broen mangler i «farm»)
    put(b, 7, 6, [[0, 2], [0, 3]]);
    put(b, 5, 6, [[1, 0]]); put(b, 5, 5, [[0, 2]]); put(b, 5, 4, [[0, 2]]); put(b, 5, 3, [[2, 3]]);
    put(b, 4, 3, [[1, 3]], 'station'); put(b, 3, 3, [[1, 1]], 'end');
    if (name === 'farmdone') put(b, 6, 6, [[1, 3]]);
  }
  return b;
}
function freshState() {
  return {
    v: 2, cur: 0, done: [], boards: {}, stats: {},
    board: presetBoard('full'),
    trains: [{ loco: { type: 'damp', color: '#E8443A' }, wagons: [], fast: false, running: true, pos: null }],
    town: { level: 0 }, sag: { logs: 0, stock: 0 }, visitors: {}, sound: true, tips: {}
  };
}
let loaded = U.load();
if (loaded && loaded.v !== 2) loaded = Object.assign(freshState(), { sound: loaded.sound });
TB.S = loaded || freshState();
const S = TB.S;
S.tips = S.tips || {}; S.visitors = S.visitors || {}; S.sag = S.sag || { logs: 0, stock: 0 }; S.town = S.town || { level: 0 };
S.done = S.done || []; S.boards = S.boards || {}; S.stats = S.stats || {};
A.setMuted(S.sound === false);

// ---------- Oppdrag ----------
const MISSIONS = TB.MISSIONS;
const mission = () => MISSIONS[S.cur] || MISSIONS[0];
const isFree = () => !!mission().trains;
function stats() { const id = mission().id; return S.stats[id] || (S.stats[id] = { people: {}, cargo: {}, won: false }); }
// Togene som er med: i oppdragene bare det første toget, i fri lek alle.
function act() { return isFree() ? S.trains.map((_, i) => i) : [0]; }
// Alle oppdragene er åpne: barnet kan velge hvilket som helst, i hvilken rekkefølge det vil.
// Det første som ikke er klart ennå, er markert som forslag.
function suggested() { const i = MISSIONS.findIndex((_, k) => !S.done[k]); return i < 0 ? -1 : i; }
const WAGON_COL = { person: '#2F7FE0', gods: '#3BAA4A', tank: '#F2F2EE' };
function neededWagon(m) {
  if (!m.goal) return null;
  if (m.goal.kind === 'people') return 'person';
  if (m.goal.kind === 'cargo') return TB.CARGO[m.goal.cargo].wagon;
  return null;
}
// Hvor toget bør kjøre nå for å komme videre i oppdraget (bokstaven for en bygning), eller null.
function wantedTarget() {
  const m = mission();
  if (!m.goal || isFree()) return null;
  const ws = S.trains[0].wagons;
  if (m.goal.kind === 'people') return ws.some((w) => w.type === 'person' && w.people) ? m.goal.at : 'T';
  if (m.goal.kind !== 'cargo') return null;
  const cg = m.goal.cargo;
  if (ws.some((w) => w.cargo === cg)) return 'T';
  if (cg === 'planker') return ws.some((w) => w.cargo === 'tommer') || S.sag.stock > 0 ? 'S' : 'F';
  for (const k in TB.BUILDINGS) if (TB.BUILDINGS[k].gives === cg && !TB.BUILDINGS[k].makes) return k;
  return null;
}
// Fører sporet fra ruta (c,r), inn fra kanten e og videre langs rute nr. idx, fram til en stasjon ved målet?
function leadsTo(c, r, e, idx, target) {
  let p = R.at(S.board, c, r);
  const rt0 = p.routes[idx];
  if (!rt0.includes(e)) return false;
  let out = rt0[0] === e ? rt0[1] : rt0[0];
  for (let k = 0; k < 80; k++) {
    c += R.DX[out]; r += R.DY[out];
    p = R.at(S.board, c, r);
    if (!p) return false;
    const inE = R.OPP(out);
    if (p.kind === 'station') { const sb = R.stationBuilding(c, r); if (sb && sb.ch === target) return true; }
    const pick = R.pickRoute(p, inE);
    if (!pick || pick.a === pick.b) return false;
    out = pick.b;
  }
  return false;
}
// Første sporveksel foran toget (inntil 3 ruter fram) som toget kjører rett inn i fra spissen.
function switchAhead(i) {
  const o = trainObj(i); if (!o) return null;
  const last = o.segs[o.segs.length - 1];
  if (last.a === last.b) return null;
  let c = last.c, r = last.r, out = last.b;
  for (let k = 0; k < 3; k++) {
    c += R.DX[out]; r += R.DY[out];
    const p = R.at(S.board, c, r);
    if (!p) return null;
    const pick = R.pickRoute(p, R.OPP(out));
    if (!pick || pick.a === pick.b) return null;
    if (R.isSwitch(p) && !pick.trailing) return { c, r, e: R.OPP(out), p };
    out = pick.b;
  }
  return null;
}
let switchUrge = null;   // { col, row }: spaken som blinker fordi toget er på vei feil vei
let shopUrge = null;     // vogntypen toget mangler: tog-knappen blinker
function updateHints() {
  switchUrge = null;
  const target = wantedTarget();
  if (!target || !S.trains[0].running) return;
  const sw = switchAhead(0);
  if (!sw) return;
  const other = 1 - sw.p.state;
  if (!leadsTo(sw.c, sw.r, sw.e, sw.p.state, target) && leadsTo(sw.c, sw.r, sw.e, other, target)) {
    switchUrge = { col: sw.c, row: sw.r };
    sayOnce('switch_' + target, 15);
  }
}
let overlay = null;      // «Du klarte det!»
let newPieces = new Set();
function startMission(i, fresh) {
  if (S.board) S.boards[mission().id] = S.board;
  S.cur = i;
  const m = mission();
  let b = !fresh && S.boards[m.id];
  if (!b) {
    if (m.board === 'free') b = JSON.parse(JSON.stringify(S.boards.tommer || presetBoard('farmdone')));
    else b = presetBoard(m.board);
    S.stats[m.id] = { people: {}, cargo: {}, won: false };
  }
  S.board = b;
  // Mangler toget vogna oppdraget trenger (for eksempel fordi barnet hoppet over verkstedet),
  // kobles den på automatisk, så barnet ikke blir sittende fast.
  const need = neededWagon(m);
  const tr0 = S.trains[0];
  if (need && !tr0.wagons.some((w) => w.type === need) && tr0.wagons.length < TB.MAX_WAGONS) {
    tr0.wagons.push({ type: need, color: WAGON_COL[need], cargo: null, people: 0 });
  }
  shopUrge = null;
  S.trains.forEach((t) => { t.pos = null; t.running = true; for (const w of t.wagons) { w.cargo = null; w.people = 0; } });
  rt.length = 0;
  act().forEach((i2) => { if (i2 === 0) placeStart(); else placeTrain(i2); });
  const prev = MISSIONS[i - 1];
  newPieces = new Set(m.pal.filter((p) => !prev || !prev.pal.includes(p)));
  overlay = null; tool = null; drag = null; markers = [];
  mode = 'drive';
  if (L) L.gen = -1;
  A.say(m.say);
  U.save(true);
}
// Toget starter rett sør for stasjonen ved byen og kjører nordover, så det henter passasjerer først.
function placeStart() {
  S.trains[0].pos = null;
  if (placeTrain(0, [10, 6]) && S.trains[0].pos.segs[0].c === 10 && S.trains[0].pos.segs[0].r === 6) {
    const o = trainObj(0); R.reverse(o); setPos(0, o); rt[0] = null;
  } else if (!S.trains[0].pos) placeTrain(0);
}
function resetMission() {
  S.boards[mission().id] = null;
  startMission(S.cur, true);
  A.sfx.poof(); A.say('reset_done');
}
function progress() {
  const g = mission().goal;
  if (!g) return null;
  const st = stats();
  if (g.kind === 'people') return { v: st.people[g.at] || 0, n: g.n, icon: 'folk', at: g.at };
  if (g.kind === 'cargo') return { v: st.cargo[g.cargo] || 0, n: g.n, icon: g.cargo, at: 'T' };
  return { v: st.designed ? 1 : 0, n: 1, icon: 'tog' };
}
function checkGoal() {
  const p = progress();
  const st = stats();
  if (!p || st.won || p.v < p.n) return;
  st.won = true;
  S.done[S.cur] = true;
  overlay = { t: U.T };
  A.sfx.fanfare(); A.say('m_done');
  U.burst('confetti', V.W / 2, V.H / 2, 60, { size: 14, up: 300, max: 400, cols: ['#E8443A', '#F5C21B', '#2F7FE0', '#3BAA4A', '#8E5BD8'] });
  U.save(true);
}
function checkDesign() {
  // oppdrag 1: toget må ha en personvogn
  if (!mission().goal || mission().goal.kind !== 'design') return true;
  if (!S.trains[0].wagons.some((w) => w.type === 'person')) { A.say('m_tog_need'); return false; }
  stats().designed = true;
  return true;
}
function nextMission() { if (S.cur < MISSIONS.length - 1) goMission(S.cur + 1); }
function goMission(i) {
  startMission(i);
  if (mission().goal && mission().goal.kind === 'design') U.go('shop'); else U.go('world');
}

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
  for (const j of act()) if (j !== i) for (const k of occupiedBy(j)) s.add(k);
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
  act().forEach((i) => {
    const tr = S.trains[i];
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
let tool = null;         // id for skinnebit, 'eraser' eller null
let drag = null;         // det som dras nå
let markers = [];        // røde merker der skinnene ikke henger sammen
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
function tryPlace(def, col, row, replace) {
  if (!inBoard(col, row)) return false;
  const old = S.board[row][col];
  if (old && !replace) return false;
  S.board[row][col] = null;
  const p = R.bestRotation(S.board, def, col, row);
  S.board[row][col] = old;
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
  for (const i of act()) if (occupiedBy(i).has(col + ',' + row)) { A.sfx.nope(); return; }
  p.state = 1 - p.state;
  A.sfx.click(); U.save();
}
function clearAll() {
  if (!isFree()) { resetMission(); return; }
  S.board = R.emptyBoard();
  S.trains.forEach((t) => { t.pos = null; });
  revalidate(); U.save(true);
  A.sfx.poof(); A.say('cleared');
  U.burst('dust', sx(7), sy(4.5), 30, { size: L.T * 0.25, max: 300, g: 0, life: 0.8, col: 'rgba(233,199,143,.9)' });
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
      if (off) {
        peopleOff += off; w.people = 0;
        if (!B.people) {
          S.visitors[sb.ch] = (S.visitors[sb.ch] || 0) + off;
          const st = stats(); later(delay + 0.7, () => { st.people[sb.ch] = (st.people[sb.ch] || 0) + off; });
        }
        fly('folk', wx, wy, bx, by, delay); delay += 0.25;
      }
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
  // toget har ingen vogn som passer (kanskje ingen vogner i det hele tatt)
  if (B.gives && !loaded && !delivered && !missing) {
    const need = TB.CARGO[B.gives].wagon;
    if (!tr.wagons.some((w) => w.type === need)) missing = need;
  }
  st.timer = 1.4 + delay;
  if (delivered) A.say('delivered');
  else if (loaded) A.say('loaded');
  else if (people && B.people) A.say('all_aboard');
  else if (peopleOff) A.say('thanks_trip');
  else if (missing && !tr.wagons.some((w) => w.type === missing)) {
    // Bare når oppdraget trenger denne vogna (eller i fri lek): vis veien til verkstedet.
    const wanted = isFree() || neededWagon(mission()) === missing;
    if (wanted && i === 0) {
      shopUrge = missing;
      if (U.T - (lastSaid.shop_hint || -99) > 20) { lastSaid.shop_hint = U.T; A.say([missing === 'tank' ? 'need_tank' : 'need_gods', 'shop_hint']); }
    } else sayOnce(missing === 'tank' ? 'need_tank' : 'need_gods', 20);
  }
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
  if (ch === 'T') { const st = stats(); st.cargo[cargo] = (st.cargo[cargo] || 0) + 1; }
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
  for (const i of act()) for (const p of carPoses(i)) allPoses.push(p);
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
      { t, visitors: S.visitors[ch] || 0, stock: S.sag.stock, logs: S.sag.logs, saw: ch === 'S' && S.sag.logs > 0 ? (sawT / 3) : 0, level: S.town.level, newAt: townNew.at, newT: townNew.t });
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
      terrain: ter, t, hint: mode === 'drive', urge: !!(switchUrge && switchUrge.col === col && switchUrge.row === r),
      building: p.kind === 'station' ? R.stationBuilding(col, r) : null,
      open: open.filter((o) => o.c === col && o.r === r).map((o) => o.e)
    });
    if (ter === '=') ART.drawCrossing(c, T, crossK[col + ',' + r] || 0, t);
    c.restore();
  }
  // biler
  for (const k of roadCars) ART.drawCar(c, k.x * T, (7 + (k.lane === 0 ? 0.36 : 0.64)) * T, T, k.lane === 0 ? 1 : -1, k.col);
  // togene
  act().forEach((i) => {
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
  p = at('P'); badge(p.x, p.y + T * 0.1, T, ['folk']);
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
const holdClear = { secs: 1.2, fn: clearAll, progress: 0 };
function palList() { const p = mission().pal; return p.length ? p.concat(['clear']) : []; }
function pieceIcon(def, x, y, s) {
  const k = s * 0.78;
  c.save(); c.translate(x - k / 2, y - k / 2);
  c.fillStyle = '#9BD16C'; rr(c, 0, 0, k, k, k * 0.14); c.fill();
  const p = R.makePiece(def, 0);
  ART.drawPiece(c, p, k, { t: 0 });
  c.restore();
}
function drawPalette(t) {
  const PAL = palList();
  const slots = palSlots(PAL.length);
  PAL.forEach((id, i) => {
    const s = slots[i];
    const def = PIECE[id];
    const active = tool === id;
    let draw;
    if (def) draw = (x, y, z) => pieceIcon(def, x, y, z);
    else if (id === 'eraser') draw = (x, y, z) => ART.iconEraser(c, x, y, z * 0.7);
    else draw = (x, y, z) => {
      ART.iconTrash(c, x, y, z * 0.55, '#C0392B');
      if (holdClear.progress > 0) { c.strokeStyle = '#E8443A'; c.lineWidth = z * 0.08; c.beginPath(); c.arc(x, y, z * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, holdClear.progress)); c.stroke(); }
    };
    if (newPieces.has(id)) {
      // ny bit i dette oppdraget: en stjerne som blinker
      const d0 = draw;
      draw = (x, y, z) => { d0(x, y, z); c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 2; U.starPath(x + z * 0.36, y - z * 0.36, z * (0.17 + Math.sin(t * 6) * 0.03)); c.fill(); c.stroke(); };
    }
    if (id === 'clear') {
      button(s.x, s.y, s.s, s.s, { id: 'pal_' + id, draw, hold: holdClear, tap: () => { A.sfx.tap(); sayOnce(isFree() ? 'clear_hold' : 'reset_hold', 3); } });
      return;
    }
    button(s.x, s.y, s.s, s.s, {
      id: 'pal_' + id, draw, active, bg: active ? '#FFF1C9' : null,
      down: (x, y) => { if (def) drag = { kind: 'new', def, x, y, moved: false }; },
      move: (x, y) => { if (drag && drag.kind === 'new') { drag.x = x; drag.y = y; drag.moved = true; } },
      up: (x, y, moved) => {
        const d = drag; drag = null;
        newPieces.delete(id);
        if (d && d.kind === 'new' && moved) {
          const { col, row } = toCell(x, y);
          if (inBoard(col, row)) tryPlace(d.def, col, row, true);
          return;
        }
        tool = tool === id ? null : id;
        A.sfx.tap();
      }
    });
  });
}
function trainIcon(tr, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 70, s / 70);
  ART.drawCarTop(c, Object.assign({ loco: true }, tr.loco), 60, {});
  c.restore();
}
function reverseTrain(i) {
  const o = trainObj(i);
  if (!o) return;
  R.reverse(o); setPos(i, o);
  const st = runtime(i); st.state = 'go'; st.v = 0; st.lastStation = '';
  A.sfx.rotate(); U.save();
}
function drawTrainPanel(t) {
  const items = [];
  act().forEach((i) => {
    const tr = S.trains[i];
    items.push({ id: 'tr_horn' + i, draw: (x, y, z) => { trainIcon(tr, x, y, z * 0.9); if (!tr.pos) { c.fillStyle = '#E8443A'; ell(c, x + z * 0.3, y - z * 0.3, z * 0.14, z * 0.14); c.fill(); text('!', x + z * 0.3, y - z * 0.29, z * 0.2, '#fff'); } },
      tap: () => { if (!tr.pos) { placeTrain(i) || A.say('no_room'); return; } honk(i); } });
    items.push({ id: 'tr_run' + i, bg: tr.running ? '#FFE1DA' : '#DFF5D8',
      draw: (x, y, z) => (tr.running ? ART.iconPause(c, x, y, z * 0.55, '#C0392B') : ART.iconPlay(c, x, y, z * 0.55, '#2E9E44')),
      tap: () => { tr.running = !tr.running; A.sfx.tap(); if (tr.running) { runtime(i).state = 'go'; honk(i); } U.save(); } });
    items.push({ id: 'tr_fast' + i, draw: (x, y, z) => (tr.fast ? ART.iconHare(c, x, y, z * 0.7) : ART.iconSnail(c, x, y, z * 0.7)),
      tap: () => { tr.fast = !tr.fast; A.sfx.rotate(); U.save(); } });
    items.push({ id: 'tr_rev' + i, draw: (x, y, z) => ART.iconReverse(c, x, y, z * 0.6),
      tap: () => { reverseTrain(i); sayOnce('reversed', 8); } });
  });
  const slots = palSlots(Math.max(items.length, 4));
  items.forEach((it, k) => { const s = slots[k]; button(s.x, s.y, s.s, s.s, it); });
}
function honk(i) {
  const tr = S.trains[i];
  if (tr.loco.type === 'damp') A.sfx.whistle(); else A.sfx.horn();
  const p = carPoses(i)[0];
  if (p) U.burst('star', sx(p.x), sy(p.y), 6, { size: L.T * 0.08, g: 0, max: 90, life: 0.6, col: '#FFFFFF' });
}
function canBuild() { return mission().pal.length > 0; }
function canNext() { return !!S.done[S.cur] && S.cur < MISSIONS.length - 1; }
function drawNav(t) {
  const N = L.nav;
  const list = [{ id: 'home' }];
  if (canBuild()) list.push({ id: 'mode', big: true });
  if (canNext()) list.push({ id: 'next', big: true });
  list.push({ id: 'shop' }, { id: 'explain' }, { id: 'sound' });
  const units = list.reduce((a, it) => a + (it.big ? 1.6 : 1.2), 0);
  const s = N.vertical ? Math.min(N.w, N.h / units) : Math.min(N.h, N.w / units);
  let off = ((N.vertical ? N.h : N.w) - units * s) / 2;
  for (const it of list) {
    const len = (it.big ? 1.6 : 1.2) * s, size = (it.big ? 1.4 : 0.95) * s;
    const p = N.vertical ? { x: N.x + (N.w - s) / 2, y: N.y + off + (len - size) / 2, w: s, h: size } : { x: N.x + off + (len - size) / 2, y: N.y + (N.h - s) / 2, w: size, h: s };
    off += len;
    if (it.id === 'home') button(p.x, p.y, p.w, p.h, { id: 'home', draw: (x, y, z) => ART.iconHome(c, x, y, z * 0.55, '#FF8A2A'), tap: () => { A.sfx.tap(); S.boards[mission().id] = S.board; U.save(true); U.go('missions'); } });
    if (it.id === 'mode') {
      const building = mode === 'build';
      button(p.x, p.y, p.w, p.h, {
        id: 'mode', bg: building ? '#3FBF5F' : '#FF8A2A', r: Math.min(p.w, p.h) * 0.3,
        draw: (x, y, z) => (building ? ART.iconPlay(c, x, y, z * 0.62, '#fff') : ART.iconHammer(c, x, y, z * 0.66)),
        tap: () => setMode(building ? 'drive' : 'build')
      });
    }
    if (it.id === 'next') {
      const k = 1 + Math.sin(t * 5) * 0.04;
      button(p.x, p.y, p.w, p.h, { id: 'next', bg: '#FFD23F', r: Math.min(p.w, p.h) * 0.3, draw: (x, y, z) => ART.iconFlag(c, x, y, z * 0.62 * k), tap: () => { A.sfx.fanfare(); nextMission(); } });
    }
    if (it.id === 'shop') {
      if (shopUrge && S.trains[0].wagons.some((w) => w.type === shopUrge)) shopUrge = null;
      const urge = !!shopUrge, k = urge ? 1 + Math.sin(t * 7) * 0.08 : 1;
      button(p.x, p.y, p.w, p.h, { id: 'shop', active: urge, ring: '#FFB020', bg: urge ? '#FFF1C2' : null, draw: (x, y, z) => trainIcon(S.trains[0], x, y, z * 0.85 * k), tap: () => { A.sfx.tap(); U.save(true); U.go('shop'); } });
    }
    if (it.id === 'explain') button(p.x, p.y, p.w, p.h, { id: 'explain', draw: (x, y, z) => ART.iconLens(c, x, y, z * 0.62), tap: () => { A.sfx.tap(); U.go('explain'); } });
    if (it.id === 'sound') button(p.x, p.y, p.w, p.h, { id: 'sound', draw: (x, y, z) => ART.iconSound(c, x, y, z * 0.55, !A.isMuted()), tap: () => { S.sound = A.isMuted(); A.setMuted(!S.sound); A.sfx.tap(); U.save(); } });
  }
}
// Oppdraget øverst på brettet: hva som skal fraktes, og hvor mange som er klare.
function goalIcon(kind, x, y, s) {
  if (kind === 'tog') { c.save(); c.translate(x, y); c.scale(s / 70, s / 70); ART.drawCarTop(c, Object.assign({ loco: true }, S.trains[0].loco), 60); c.restore(); return; }
  ART.drawCargoIcon(c, kind, x, y, s);
}
function placeIcon(ch, x, y, s) {
  if (ch === 'P') ART.iconSlide(c, x, y, s);
  else if (ch === 'M') { c.fillStyle = '#6E6052'; c.beginPath(); c.arc(x, y + s * 0.25, s * 0.42, Math.PI, 0); c.fill(); c.fillStyle = '#2A2420'; c.beginPath(); c.arc(x, y + s * 0.25, s * 0.28, Math.PI, 0); c.fill(); }
  else ART.drawCargoIcon(c, 'hus', x, y, s);
}
function drawGoal(t) {
  const p = progress();
  if (!p) return;
  const T = L.T, h = Math.max(40, T * 0.75), dot = h * 0.34;
  const n = p.n, w = h * 2.4 + n * (dot + 6) + (p.at ? h : 0);
  const x = L.bx + (L.T * TB.COLS - w) / 2, y = L.by - h * 0.25;
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, x, y + 4, w, h, h / 2); c.fill();
  c.fillStyle = '#FFFAF0'; rr(c, x, y, w, h, h / 2); c.fill();
  c.strokeStyle = '#FF8A2A'; c.lineWidth = 3; c.stroke();
  let cx = x + h * 0.6;
  ART.iconFlag(c, cx, y + h / 2, h * 0.55); cx += h * 0.75;
  goalIcon(p.icon, cx, y + h / 2, h * 0.62); cx += h * 0.55;
  if (p.at) { ART.iconArrow(c, cx, y + h / 2, h * 0.45, 1, '#2B2140'); cx += h * 0.45; placeIcon(p.at, cx, y + h / 2, h * 0.6); cx += h * 0.6; }
  cx += 6;
  for (let i = 0; i < n; i++) {
    const on = i < p.v;
    c.fillStyle = on ? '#FFD23F' : '#E6DCCB'; c.strokeStyle = on ? '#E89B00' : '#CFC3AE'; c.lineWidth = 2;
    U.starPath(cx + dot / 2, y + h / 2, dot * 0.62); c.fill(); c.stroke();
    cx += dot + 6;
  }
  U.hitRect(x, y, w, h, { tap: () => A.say(mission().say) });
}
// «Du klarte det!» med valget: gå videre, eller leke mer her.
function drawOverlay(t) {
  const { W, H } = V;
  const k = Math.min(1, (t - overlay.t) * 3);
  c.fillStyle = 'rgba(30,20,50,' + 0.45 * k + ')'; c.fillRect(0, 0, W, H);
  U.hitRect(0, 0, W, H, { tap: () => {} });
  const pw = Math.min(W * 0.8, 560), ph = Math.min(H * 0.7, 380);
  const px = (W - pw) / 2, py = (H - ph) / 2 + (1 - k) * 60;
  c.fillStyle = '#FFFAF0'; rr(c, px, py, pw, ph, 30); c.fill();
  const sr = ph * 0.2;
  c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 6;
  c.save(); c.translate(W / 2, py + ph * 0.3); c.rotate(Math.sin(t * 3) * 0.1); U.starPath(0, 0, sr * (1 + Math.sin(t * 5) * 0.05)); c.fill(); c.stroke(); c.restore();
  const bw = pw * 0.36, bh = ph * 0.34, by = py + ph * 0.56;
  const last = S.cur >= MISSIONS.length - 1;
  if (!last) button(W / 2 - bw - pw * 0.04, by, bw, bh, { id: 'ov_next', bg: '#3FBF5F', draw: (x, y, z) => { ART.iconFlag(c, x - z * 0.25, y, z * 0.5); ART.iconArrow(c, x + z * 0.3, y, z * 0.5, 1, '#fff'); }, tap: () => { A.sfx.fanfare(); overlay = null; nextMission(); } });
  button(last ? W / 2 - bw / 2 : W / 2 + pw * 0.04, by, bw, bh, { id: 'ov_stay', bg: '#FF8A2A', draw: (x, y, z) => ART.iconReverse(c, x, y, z * 0.55, '#fff'), tap: () => { A.sfx.tap(); overlay = null; if (!last) A.say('m_next_hint'); } });
}

// ---------- Scenen ----------
const world = {
  enter() {
    L = layout(); revalidate();
    if (!canBuild()) mode = 'drive';
  },
  leave() { drag = null; },
  draw(t, dt) {
    if (!L || L.gen !== V.gen) { L = layout(); L.gen = V.gen; }
    const { W, H } = V;
    // gulvet (et lekerom)
    c.fillStyle = '#F1DDB4'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(190,140,80,.12)';
    for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 3, H);
    if (L.rotate) { drawRotate(t); return; }
    // logikk
    if (mode !== 'drive' || overlay) switchUrge = null;
    if (mode === 'drive' && !overlay) {
      for (const i of act()) stepTrain(i, dt);
      stepSaw(dt);
      updateHints();
    }
    stepRoad(dt);
    for (let k = timers.length - 1; k >= 0; k--) if (U.T >= timers[k].t) { const f = timers[k].fn; timers.splice(k, 1); f(); }
    checkGoal();
    drawBoard(t);
    U.drawParts((p) => p.type !== 'confetti');
    if (mode === 'build') drawPalette(t); else drawTrainPanel(t);
    drawNav(t);
    drawGoal(t);
    // det som dras
    if (drag && drag.kind === 'new' && drag.moved) ghost(drag.def, drag.x, drag.y);
    if (drag && drag.kind === 'piece' && drag.moved) {
      const T = L.T;
      c.save(); c.translate(drag.x - T / 2, drag.y - T / 2 - T * 0.3); c.globalAlpha = 0.9; ART.drawPiece(c, drag.piece, T, {}); c.restore();
    }
    if (drag && drag.kind === 'train') {
      c.save(); c.translate(drag.x, drag.y - L.T * 0.4); c.globalAlpha = 0.9; ART.drawCarTop(c, Object.assign({ loco: true }, S.trains[drag.idx].loco), L.T * 1.3); c.restore();
    }
    if (overlay) drawOverlay(t);
    U.drawParts((p) => p.type === 'confetti');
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
    if (ti >= 0 && tool !== 'eraser') { drag = { kind: 'train', idx: ti, x, y }; A.sfx.magnet(); return; }
    if (tool === 'eraser') { drag = { kind: 'erase' }; eraseCell(col, row); return; }
    if (p) { drag = { kind: 'piece', piece: p, from: [col, row], x, y, sx: x, sy: y, moved: false }; return; }
    if (tool && PIECE[tool]) { drag = { kind: 'stamp' }; tryPlace(PIECE[tool], col, row); return; }
    const ch = TB.MAP[row][col];
    if (TB.BUILDINGS[ch]) { info = { ch, t: U.T }; A.say(TB.BUILDINGS[ch].say); }
  },
  move(x, y) {
    const { col, row } = toCell(x, y);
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
  for (const i of act()) for (const p of carPoses(i)) if (Math.hypot(p.x - px, p.y - py) < 0.42) return i;
  return -1;
}
function ghost(def, x, y) {
  const T = L.T;
  const { col, row } = toCell(x, y);
  if (inBoard(col, row)) {
    const old = S.board[row][col];
    S.board[row][col] = null;
    const p = R.bestRotation(S.board, def, col, row);
    S.board[row][col] = old;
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
    U.hitRect(0, 0, W, H, { tap: () => { A.sfx.whistle(); U.go('missions'); } });
  }
};

// ---------- Oppdragene (meny) ----------
function missionIcon(m, x, y, s, t) {
  const id = m.id;
  if (id === 'tog') { c.save(); c.translate(x, y); const k = s / 330; ART.drawCarSide(c, { loco: true, type: 'damp', color: S.trains[0].loco.color }, -115 * k, 110 * k, k, t * 2, {}); c.restore(); }
  else if (id === 'pass') { ART.drawCargoIcon(c, 'folk', x - s * 0.15, y, s * 0.6); ART.iconSlide(c, x + s * 0.22, y, s * 0.45); }
  else if (['skinner', 'stasjon', 'veksel'].includes(id) || id === 'fri') {
    const def = { skinner: PIECE.sving, stasjon: PIECE.stasjon, veksel: PIECE.veksel_h, fri: PIECE.kryss }[id];
    pieceIcon(def, x, y, s * 0.8);
    if (id === 'fri') { c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 2; U.starPath(x + s * 0.28, y - s * 0.28, s * 0.14); c.fill(); c.stroke(); }
  }
  else if (id === 'stein') ART.drawCargoIcon(c, 'stein', x, y, s * 0.6);
  else if (id === 'bro') { const k = s * 0.62; c.save(); c.translate(x - k / 2, y - k / 2); c.fillStyle = '#5BB8E8'; rr(c, 0, 0, k, k, k * 0.14); c.fill(); ART.drawPiece(c, { routes: [[1, 3]], kind: 'track', state: 0 }, k, { terrain: '~' }); c.restore(); ART.drawCargoIcon(c, 'melk', x + s * 0.3, y - s * 0.22, s * 0.3); }
  else if (id === 'tommer') { ART.drawCargoIcon(c, 'tommer', x - s * 0.2, y, s * 0.42); ART.iconArrow(c, x + s * 0.03, y, s * 0.22, 1, '#2B2140'); ART.drawCargoIcon(c, 'planker', x + s * 0.27, y, s * 0.38); }
}
const missions = {
  enter() { if (!S.tips.hello) { S.tips.hello = 1; A.say(['hello', 'm_menu']); } else A.say('m_menu'); },
  draw(t) {
    const { W, H, safe } = V;
    c.fillStyle = '#F1DDB4'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(190,140,80,.12)'; for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 3, H);
    const bh = clamp(Math.min(W, H) * 0.12, 54, 84), top = safe.top + 10;
    button(safe.left + 10, top, bh, bh, { id: 'mback', draw: (x, y, z) => ART.iconArrow(c, x, y, z * 0.62, -1, '#2B2140'), tap: () => { A.sfx.tap(); U.go('title'); } });
    button(W - safe.right - 10 - bh, top, bh, bh, { id: 'msound', draw: (x, y, z) => ART.iconSound(c, x, y, z * 0.55, !A.isMuted()), tap: () => { S.sound = A.isMuted(); A.setMuted(!S.sound); A.sfx.tap(); U.save(); } });
    const x0 = safe.left + 16, x1 = W - safe.right - 16, y0 = top + bh + 14, y1 = H - safe.bottom - 16;
    const n = MISSIONS.length, cols = (x1 - x0) > (y1 - y0) ? 3 : 3, rows = Math.ceil(n / cols);
    const gap = 14, cw = (x1 - x0 - (cols - 1) * gap) / cols, ch = (y1 - y0 - (rows - 1) * gap) / rows;
    MISSIONS.forEach((m, i) => {
      const x = x0 + (i % cols) * (cw + gap), y = y0 + Math.floor(i / cols) * (ch + gap);
      const done = !!S.done[i], here = i === S.cur;
      const isNext = i === suggested();
      button(x, y, cw, ch, {
        id: 'mis' + i, r: 22, active: isNext, bg: '#FFFAF0',
        draw: (cx, cy) => {
          const z = Math.min(cw, ch);
          missionIcon(m, cx, cy + z * 0.04, z * 0.8, t);
          // nummer i hjørnet
          c.globalAlpha = 1;
          c.fillStyle = '#FF8A2A'; ell(c, x + z * 0.18, y + z * 0.18, z * 0.13, z * 0.13); c.fill();
          text(String(i + 1), x + z * 0.18, y + z * 0.19, z * 0.16, '#fff');
          if (done) { c.fillStyle = '#FFD23F'; c.strokeStyle = '#E89B00'; c.lineWidth = 3; U.starPath(x + cw - z * 0.18, y + z * 0.18, z * 0.13); c.fill(); c.stroke(); }
        },
        tap: () => {
          A.sfx.pop();
          if (here && S.board && !(m.goal && m.goal.kind === 'design')) { U.go('world'); A.say(m.say); return; }
          goMission(i);
        }
      });
    });
  }
};
U.scenes.missions = missions;

U.scenes.world = world;
U.scenes.title = title;
TB.world = {
  get mode() { return mode; }, setMode, get tool() { return tool; }, setTool: (t) => { tool = t; },
  layout: () => L, carPoses, placeTrain, revalidate, trainLength, carsOf, stationStop, crossK, roadCars: () => roadCars,
  freshState, presetBoard, rt, receive, startMission, placeStart, goMission, nextMission, progress, stats, mission, reverseTrain,
  get overlay() { return overlay; }, set overlay(v) { overlay = v; }, checkDesign,
  get switchUrge() { return switchUrge; }, get shopUrge() { return shopUrge; }
};
})();
