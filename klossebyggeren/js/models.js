'use strict';
/* Klossebyggeren – byggeboka. Hver modell er en liste med steg, og hvert steg er klosser:
   [type, farge, x, y, snudd (0–3)]. Høyden regnes ut selv: klossen slippes rett ned på det som står der. */
(function () {
const I = KB.iso, N = KB.N;
const RAW = [];
const def = (id, steps) => RAW.push({ id, steps });

def('tarn', [
  [['p4x4', 'gray', 0, 0]],
  [['b2x2', 'red', 1, 1]],
  [['b2x2', 'yellow', 1, 1]],
  [['b2x2', 'blue', 1, 1]],
  [['p4x4', 'gray', 0, 0]],
  [['b1x1', 'white', 0, 0], ['b1x1', 'white', 3, 0], ['b1x1', 'white', 0, 3], ['b1x1', 'white', 3, 3]],
  [['ridge2', 'red', 1, 1]]
]);

def('and', [
  [['p2x2', 'orange', 1, 0]],
  [['b2x4', 'yellow', 0, 0]],
  [['s2', 'yellow', 0, 0, 1], ['b2x2', 'yellow', 2, 0]],
  [['p2x4', 'orange', 2, 0]],
  [['b1x2', 'yellow', 2, 0, 1], ['eye', 'yellow', 3, 1, 0], ['eye', 'yellow', 3, 0, 2]],
  [['p2x2', 'yellow', 2, 0]]
]);

def('tre', [
  [['b2x2', 'brown', 2, 2]],
  [['b2x2', 'brown', 2, 2]],
  [['p4x4', 'green', 1, 1]],
  [['b2x6', 'green', 0, 1], ['b2x6', 'green', 0, 3]],
  [['b2x4', 'lime', 1, 0], ['b2x4', 'lime', 1, 4]],
  [['p4x4', 'green', 1, 1]],
  [['rp1', 'red', 0, 2], ['rp1', 'red', 5, 3], ['rp1', 'red', 2, 0], ['rp1', 'red', 3, 5]],
  [['b2x4', 'green', 1, 2]],
  [['b2x2', 'lime', 2, 2]],
  [['cone', 'green', 2, 2], ['cone', 'green', 3, 2], ['cone', 'green', 2, 3], ['cone', 'green', 3, 3]]
]);

def('bil', [
  [['wheels', 'gray', 1, 0, 1], ['wheels', 'gray', 5, 0, 1]],
  [['p2x8', 'red', 0, 1]],
  [['b2x6', 'red', 0, 1], ['s2', 'red', 6, 1, 3]],
  [['s2', 'red', 0, 1, 1], ['b2x2', 'white', 2, 1], ['s2', 'tblue', 4, 1, 3]],
  [['p2x4', 'red', 1, 1]],
  [['rp1', 'tyellow', 6, 1], ['rp1', 'tyellow', 6, 2]],
  [['fig', 'green', 2, 1, 3]]
]);

def('rakett', [
  [['b2x2', 'dark', 2, 2]],
  [['s2', 'red', 2, 4, 0], ['s2', 'red', 2, 0, 2], ['s2', 'red', 4, 2, 3], ['s2', 'red', 0, 2, 1]],
  [['p4x4', 'white', 1, 1]],
  [['b2x2', 'white', 2, 2]],
  [['b1x2', 'white', 2, 2], ['b1x2', 'tblue', 2, 3]],
  [['b2x2', 'white', 2, 2]],
  [['p2x2', 'red', 2, 2]],
  [['b2x2', 'white', 2, 2]],
  [['ridge2', 'red', 2, 2]]
]);

def('robot', [
  [['b2x2', 'dark', 1, 0], ['b2x2', 'dark', 3, 0]],
  [['b2x2', 'gray', 1, 0], ['b2x2', 'gray', 3, 0]],
  [['p2x4', 'blue', 1, 0]],
  [['b2x4', 'blue', 1, 0]],
  [['b1x4', 'blue', 1, 0], ['b1x1', 'blue', 1, 1], ['b1x2', 'tyellow', 2, 1], ['b1x1', 'blue', 4, 1]],
  [['p2x6', 'gray', 0, 0]],
  [['b1x2', 'gray', 0, 0, 1], ['b1x2', 'gray', 5, 0, 1]],
  [['cone', 'red', 0, 0], ['cone', 'red', 0, 1], ['cone', 'red', 5, 0], ['cone', 'red', 5, 1]],
  [['b1x2', 'white', 2, 0], ['eye', 'white', 2, 1], ['eye', 'white', 3, 1]],
  [['p2x2', 'white', 2, 0]],
  [['r1', 'gray', 2, 0], ['rp1', 'tred', 3, 1]],
  [['rp1', 'tred', 2, 0]]
]);

// Hus: røde vegger, hvit dør og vindu, grått tak
(function () {
  const st = [];
  const wallsBack = () => [['b1x8', 'red', 0, 0], ['b1x4', 'red', 0, 1, 1], ['b1x4', 'red', 7, 1, 1]];
  st.push(wallsBack());
  st.push([['b1x1', 'red', 0, 5], ['door', 'white', 1, 5], ['b1x4', 'red', 4, 5]]);
  st.push(wallsBack());
  st.push([['b1x1', 'red', 0, 5], ['b1x1', 'red', 4, 5], ['win2', 'white', 5, 5], ['b1x1', 'red', 7, 5]]);
  st.push(wallsBack());
  st.push([['b1x1', 'red', 0, 5], ['b1x1', 'red', 4, 5], ['b1x1', 'red', 7, 5]]);
  st.push(wallsBack());
  st.push([['b1x1', 'red', 0, 5], ['b1x4', 'red', 4, 5]]);
  st.push([['s4', 'dark', 0, 4, 0], ['s4', 'dark', 4, 4, 0]]);
  st.push([['s4', 'dark', 0, 0, 2], ['s4', 'dark', 4, 0, 2]]);
  st.push([['b1x2', 'red', 0, 2, 1], ['b1x2', 'red', 7, 2, 1]]);
  st.push([['s4', 'dark', 0, 3, 0], ['s4', 'dark', 4, 3, 0]]);
  st.push([['s4', 'dark', 0, 1, 2], ['s4', 'dark', 4, 1, 2]]);
  st.push([['ridge4', 'dark', 0, 2], ['ridge4', 'dark', 4, 2]]);
  st.push([['r1', 'sand', 6, 2]]);
  st.push([['r1', 'sand', 6, 2]]);
  def('hus', st);
})();

// Borg: fire tårn, murer med tinder og en port
(function () {
  const st = [], T = [[1, 1], [9, 1], [1, 9], [9, 9]];
  const towers = (col) => T.map(([x, y]) => ['b2x2', col, x, y]);
  const walls = () => [['b2x6', 'gray', 3, 1], ['b2x6', 'gray', 1, 3, 1], ['b2x6', 'gray', 9, 3, 1]];
  for (let l = 0; l < 2; l++) { st.push(towers('dark')); st.push(walls()); st.push([['b2x2', 'gray', 3, 9], ['b2x2', 'gray', 7, 9]]); }
  st.push(towers('dark')); st.push(walls()); st.push([['b2x6', 'gray', 3, 9]]);
  st.push([['b2x2', 'dark', 3, 1], ['b2x2', 'dark', 7, 1], ['b2x2', 'dark', 3, 9], ['b2x2', 'dark', 7, 9]]);
  st.push([['b2x2', 'dark', 1, 3, 1], ['b2x2', 'dark', 1, 7, 1], ['b2x2', 'dark', 9, 3, 1], ['b2x2', 'dark', 9, 7, 1]]);
  st.push(towers('dark'));
  st.push(T.map(([x, y]) => ['p4x4', 'gray', x - 1, y - 1]));
  for (const [x, y] of T) st.push([['b1x1', 'dark', x - 1, y - 1], ['b1x1', 'dark', x + 2, y - 1], ['b1x1', 'dark', x - 1, y + 2], ['b1x1', 'dark', x + 2, y + 2]]);
  st.push(T.map(([x, y]) => ['cone', 'red', x, y]));
  st.push([['fig', 'red', 5, 6, 0]]);
  def('borg', st);
})();

KB.MODELS = RAW.map((m) => {
  let x0 = 99, y0 = 99, x1 = 0, y1 = 0;
  for (const s of m.steps) for (const a of s) { const z = I.sizeOf(I.PIECE[a[0]], a[4] || 0); x0 = Math.min(x0, a[2]); y0 = Math.min(y0, a[3]); x1 = Math.max(x1, a[2] + z[0]); y1 = Math.max(y1, a[3] + z[1]); }
  const dx = Math.floor((N - (x1 - x0)) / 2) - x0, dy = Math.floor((N - (y1 - y0)) / 2) - y0;
  const w = new I.World();
  const steps = m.steps.map((s) => {
    const zs = s.map((a) => w.drop(a[0], a[4] || 0, a[2] + dx, a[3] + dy));       // hele steget ligger på det som sto der fra før
    return s.map((a, i) => { const b = [a[0], a[1], a[2] + dx, a[3] + dy, a[5] != null ? a[5] : zs[i], a[4] || 0]; w.add({ t: b[0], c: b[1], x: b[2], y: b[3], z: b[4], r: b[5] }); return b; });
  });
  return { id: m.id, steps, bricks: [].concat(...steps) };
});
})();
