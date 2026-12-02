// De 100 bildene. Bilde 1–6 er håndtegnet (scenes.js). Resten bygges av figurene i objects.js
// på ti ulike bakgrunner. Hvor figurene står er alltid likt for samme bildenummer, men hvilke
// fem ting som er forandret, trekkes på nytt hver gang.
(function () {
  const D = FF.D, O = FF.OBJ;
  const TOTAL = 100;

  const grass = (g, top, c1, c2) => {
    g.fillStyle = c1; g.beginPath(); g.ellipse(120, top + 8, 220, 40, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = c2; g.beginPath(); g.moveTo(0, top + 4); g.quadraticCurveTo(200, top - 12, 400, top + 2); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
  };
  const tufts = (g, r, top, col, n) => {
    for (let i = 0; i < n; i++) {
      const x = r() * 400, y = top + 14 + r() * (290 - top - 14);
      D.line(g, [x - 4, y, x - 6, y - 6], 1.6, col); D.line(g, [x, y, x, y - 8], 1.6, col); D.line(g, [x + 4, y, x + 6, y - 6], 1.6, col);
    }
  };

  const THEMES = {
    eng: { name: 'Enga', emoji: '🌼', page: '#8fd3ff', bg(g, r) { D.sky(g, '#7fcbff', '#d9f2ff', 190); grass(g, 182, '#a6dc7a', '#7cc456'); tufts(g, r, 182, '#5aa83c', 14); },
      zones: [{ kind: 'sky', top: 6, bottom: 150, w: 3, objs: ['sun', 'cloud', 'cloud', 'bird', 'butterfly', 'balloon', 'kite'] },
        { kind: 'ground', top: 182, bottom: 298, w: 7, objs: ['cow', 'pig', 'chicken', 'rabbit', 'dog', 'cat', 'duck', 'flower', 'flower', 'tree', 'house', 'ball', 'ladybug', 'snail', 'mushroom', 'frog'] }] },
    hav: { name: 'Havet', emoji: '🐠', page: '#2f8fd0', bg(g, r) {
      const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#6fd0f5'); gr.addColorStop(1, '#1f6fb3'); g.fillStyle = gr; g.fillRect(0, 0, 400, 300);
      g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) { const x = r() * 400; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x - 40, 260); g.lineTo(x - 60, 260); g.fill(); }
      g.fillStyle = '#f3d9a0'; g.beginPath(); g.moveTo(0, 256); g.quadraticCurveTo(120, 242, 220, 258); g.quadraticCurveTo(320, 272, 400, 252); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
      for (let i = 0; i < 10; i++) D.circle(g, r() * 400, r() * 240, 2 + r() * 3, 'rgba(255,255,255,.35)', 1);
    }, zones: [{ kind: 'sky', top: 6, bottom: 246, w: 6, objs: ['fish', 'fish', 'fish', 'octopus', 'jelly', 'turtle'] },
      { kind: 'ground', top: 258, bottom: 298, w: 3, objs: ['crab', 'starfish', 'shell', 'starfish'] }] },
    rom: { name: 'Verdensrommet', emoji: '🚀', page: '#231a5c', bg(g, r) {
      D.sky(g, '#140f3a', '#3a2a7a');
      for (let i = 0; i < 60; i++) D.dot(g, r() * 400, r() * 240, r() * 1.4 + 0.6, 'rgba(255,255,255,' + (0.5 + r() * 0.5) + ')');
      g.fillStyle = '#c3bfd4'; g.beginPath(); g.moveTo(0, 258); g.quadraticCurveTo(110, 240, 220, 256); g.quadraticCurveTo(320, 270, 400, 248); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    }, zones: [{ kind: 'sky', top: 6, bottom: 236, w: 6, objs: ['planet', 'planet', 'saturn', 'rocket', 'ufo', 'comet', 'star', 'star', 'moon'] },
      { kind: 'ground', top: 258, bottom: 298, w: 3, objs: ['alien', 'alien', 'astronaut', 'flag'] }] },
    strand: { name: 'Stranda', emoji: '🏖️', page: '#8fd6ff', bg(g, r) {
      D.sky(g, '#8fd6ff', '#e0f5ff', 100);
      g.fillStyle = '#3fb3e6'; g.fillRect(0, 96, 400, 70);
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = r() * 380, y = 105 + r() * 45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y); g.stroke(); }
      g.fillStyle = '#f3d9a0'; g.beginPath(); g.moveTo(0, 162); g.quadraticCurveTo(200, 150, 400, 166); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    }, zones: [{ kind: 'sky', top: 6, bottom: 94, w: 2, objs: ['sun', 'cloud', 'cloud', 'bird', 'kite', 'balloon'] },
      { kind: 'fixed', y0: 100, y1: 108, w: 1, objs: ['boat'] },
      { kind: 'ground', top: 166, bottom: 298, w: 6, objs: ['crab', 'starfish', 'shell', 'umbrella', 'bucket', 'castle', 'ball', 'palm', 'shell'] }] },
    skog: { name: 'Skogen', emoji: '🦊', page: '#bfe8ff', bg(g, r) { D.sky(g, '#9edbff', '#e3f6ff', 190); grass(g, 176, '#a5d98a', '#6fbf4e'); tufts(g, r, 176, '#4e9a35', 14); },
      zones: [{ kind: 'sky', top: 6, bottom: 140, w: 2, objs: ['cloud', 'bird', 'butterfly', 'bee', 'sun'] },
        { kind: 'ground', top: 176, bottom: 298, w: 7, objs: ['pine', 'pine', 'tree', 'mushroom', 'fox', 'rabbit', 'hedgehog', 'owl', 'flower', 'snail', 'frog', 'ladybug'] }] },
    lekerom: { name: 'Lekerommet', emoji: '🧸', page: '#ffe9c7', bg(g, r) {
      g.fillStyle = '#d7ecff'; g.fillRect(0, 0, 400, 300);
      for (let x = 0; x < 400; x += 32) for (let y = 0; y < 200; y += 32) D.star(g, x + ((y / 32) % 2) * 16 + 8, y + 12, 4, '#bcdcff', 0, 0);
      g.fillStyle = '#d9a066'; g.fillRect(0, 200, 400, 100);
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let y = 218; y < 300; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(400, y); g.stroke(); }
      g.fillStyle = '#fff'; g.fillRect(0, 196, 400, 6);
    }, zones: [{ kind: 'sky', top: 8, bottom: 186, w: 3, objs: ['clock', 'picture', 'picture', 'balloon', 'balloon', 'star'] },
      { kind: 'ground', top: 204, bottom: 298, w: 6, objs: ['cat', 'dog', 'present', 'present', 'ball', 'teddy', 'plant', 'lamp', 'car', 'cake'] }] },
    vinter: { name: 'Vinter', emoji: '⛄', page: '#cfe9ff', bg(g, r) {
      D.sky(g, '#a9d8ff', '#eaf6ff', 210); grass(g, 192, '#e4f1fb', '#ffffff');
      for (let i = 0; i < 40; i++) D.dot(g, r() * 400, r() * 190, 1.5 + r() * 1.5, 'rgba(255,255,255,.9)');
    }, zones: [{ kind: 'sky', top: 6, bottom: 150, w: 2, objs: ['snowflake', 'snowflake', 'cloud', 'bird'] },
      { kind: 'ground', top: 192, bottom: 298, w: 6, objs: ['snowman', 'pine', 'pine', 'penguin', 'penguin', 'sled', 'house', 'rabbit', 'fox'] }] },
    by: { name: 'Byen', emoji: '🚌', page: '#9fd8ff', bg(g, r) {
      D.sky(g, '#8fd3ff', '#e0f4ff', 160);
      g.fillStyle = '#c5d0e0'; for (let i = 0; i < 7; i++) { const x = i * 60 - 10 + r() * 20, h = 40 + r() * 50; g.fillRect(x, 150 - h, 44, h); }
      g.fillStyle = '#8fd16a'; g.fillRect(0, 148, 400, 80);
      g.fillStyle = '#d8d3cc'; g.fillRect(0, 222, 400, 10);
      g.fillStyle = '#5b5f6b'; g.fillRect(0, 232, 400, 68);
      g.fillStyle = '#fff'; for (let x = 10; x < 400; x += 50) g.fillRect(x, 264, 26, 5);
    }, zones: [{ kind: 'sky', top: 6, bottom: 100, w: 2, objs: ['cloud', 'cloud', 'sun', 'bird', 'balloon'] },
      { kind: 'ground', top: 154, bottom: 224, w: 4, objs: ['house', 'house', 'tree', 'dog', 'cat', 'flower', 'pine'] },
      { kind: 'ground', top: 240, bottom: 298, w: 3, objs: ['car', 'car', 'bus'] }] },
    hage: { name: 'Hagen', emoji: '🌷', page: '#bfe8ff', bg(g, r) {
      D.sky(g, '#9edbff', '#e3f6ff', 190); grass(g, 178, '#b5e08f', '#86cc5c');
      g.fillStyle = '#f6e3c2'; for (let x = 4; x < 400; x += 22) { g.fillRect(x, 150, 12, 34); } g.fillRect(0, 160, 400, 5);
      tufts(g, r, 178, '#5aa83c', 10);
    }, zones: [{ kind: 'sky', top: 6, bottom: 138, w: 3, objs: ['sun', 'cloud', 'butterfly', 'butterfly', 'bee', 'bird'] },
      { kind: 'ground', top: 182, bottom: 298, w: 7, objs: ['flower', 'flower', 'flower', 'ladybug', 'snail', 'frog', 'mushroom', 'rabbit', 'tree', 'bucket', 'ball', 'duck', 'hedgehog'] }] },
    natt: { name: 'Natt', emoji: '🌙', page: '#1d2457', bg(g, r) {
      D.sky(g, '#141a45', '#3b4a8f', 200);
      for (let i = 0; i < 50; i++) D.dot(g, r() * 400, r() * 180, r() * 1.3 + 0.5, 'rgba(255,255,230,' + (0.5 + r() * 0.5) + ')');
      grass(g, 190, '#2f5a46', '#3b7a4a');
    }, zones: [{ kind: 'sky', top: 6, bottom: 160, w: 3, objs: ['moon', 'star', 'star', 'star', 'cloud', 'comet'] },
      { kind: 'ground', top: 190, bottom: 298, w: 6, objs: ['house', 'tree', 'pine', 'pine', 'fox', 'cat', 'owl', 'hedgehog', 'rabbit'] }] },
  };
  const ORDER = ['eng', 'hav', 'rom', 'strand', 'skog', 'lekerom', 'vinter', 'by', 'hage', 'natt'];

  // Måler hver figur én gang: midtpunkt (cx, cy) og radius r ut fra det som faktisk tegnes.
  let measured = false;
  function measure() {
    if (measured) return; measured = true;
    const c = document.createElement('canvas'); c.width = c.height = 320;
    const g = c.getContext('2d', { willReadFrequently: true });
    Object.values(O).forEach((o) => {
      const k = o.k || 1;
      let x0 = 999, y0 = 999, x1 = -999, y1 = -999;
      const pts = [];
      [false, true].forEach((v) => {
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 320, 320);
        g.translate(160, 160); g.scale(k, k); o.draw(g, '#ff0000', v);
        const d = g.getImageData(0, 0, 320, 320).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 30) {
          const p = (i - 3) / 4, x = p % 320 - 160, y = Math.floor(p / 320) - 160;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          pts.push(x, y);
        }
      });
      o.cx = (x0 + x1) / 2; o.cy = (y0 + y1) / 2;
      let m = 0;
      for (let i = 0; i < pts.length; i += 2) m = Math.max(m, Math.hypot(pts[i] - o.cx, pts[i + 1] - o.cy));
      o.r = Math.ceil(m + 1);
    });
  }

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function colorDiff(key) {
    const bad = [key].concat(FF.NEAR[key] || []);
    return ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink'].filter((k) => !bad.includes(k));
  }

  // Vanskelighetsgrader. «Lett» er slik spillet alltid har vært: det blir gradvis vanskeligere
  // fra bilde 1 til 100. De andre legger til flere og mindre figurer, og færre feil der noe
  // bare er borte (de er lettest å se).
  //   add: flere figurer, sc: figurstørrelse, dMin: minst så vanskelig som bilde (7 + dMin * 93),
  //   miss: hvor ofte noe er borte, big: hvor mye større en figur blir
  const DIFFS = [
    { id: 'lett', name: 'Lett', emoji: '🐣', add: 0, sc: 1, dMin: 0, miss: 3, big: 1.35 },
    { id: 'middels', name: 'Middels', emoji: '🦊', add: 3, sc: 0.92, dMin: 0.5, miss: 2, big: 1.3 },
    { id: 'vanskelig', name: 'Vanskelig', emoji: '🦁', add: 6, sc: 0.82, dMin: 1, miss: 1.2, big: 1.27 },
    { id: 'super', name: 'Supervanskelig', emoji: '🐉', add: 10, sc: 0.72, dMin: 1, miss: 0.6, big: 1.25 },
  ];

  // plasserer figurene (alltid likt for samme bildenummer og vanskelighetsgrad)
  function layout(n, diff) {
    measure();
    const X = DIFFS[diff];
    const theme = THEMES[ORDER[(((n - 7) % ORDER.length) + ORDER.length) % ORDER.length]];
    const r = D.rng(n * 7919 + 13 + diff * 7151);
    const d = Math.max(X.dMin, Math.min(1, Math.max(0, (n - 7) / 93))); // 0 = lett, 1 = vanskelig
    const target = 8 + Math.round(d * 5) + 2 + X.add; // + 2 plasser til ting som kommer til
    const placed = [], count = {};
    const totalW = theme.zones.reduce((a, z) => a + z.w, 0);
    for (let tries = 0; tries < 900 + X.add * 150 && placed.length < target; tries++) {
      let pick = r() * totalW, zone = theme.zones[0];
      for (const z of theme.zones) { pick -= z.w; if (pick <= 0) { zone = z; break; } }
      const key = zone.objs[Math.floor(r() * zone.objs.length)], o = O[key];
      if ((count[key] || 0) >= (o.max || 2)) continue;
      let s = (0.92 + r() * 0.28) * (1 - 0.1 * d) * (o.r > 50 ? 0.88 : 1) * (o.r > 40 ? Math.max(X.sc, 0.86) : X.sc); // store figurer (hus, sandslott) krympes mindre, ellers blir småtingene på dem for små
      if (X.sc < 1) s = Math.max(s, 16 / o.r); // små figurer blir ikke så små at feilen nesten ikke synes
      const rr = o.r * s;
      let y0, y1;
      if (zone.kind === 'sky') { y0 = zone.top + rr; y1 = zone.bottom - rr; }
      else if (zone.kind === 'fixed') { y0 = zone.y0; y1 = zone.y1; }
      else { y0 = Math.max(zone.top + 6 - 0.55 * rr, rr + 2); y1 = zone.bottom - 0.9 * rr; }
      if (y1 < y0) continue;
      for (let k = 0; k < 30; k++) {
        const x = rr + 2 + r() * (396 - 2 * rr), y = y0 + r() * (y1 - y0);
        if (placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.rr + rr + 6)) {
          placed.push({ key, o, x, y, s, rr, zone: zone.kind === 'sky' ? 0 : 1, flip: o.flip && r() < 0.5, col: o.cols ? o.cols[Math.floor(r() * o.cols.length)] : null });
          count[key] = (count[key] || 0) + 1;
          break;
        }
      }
    }
    // de to siste plassene blir «ting som kommer til» i bilde 2
    const extras = placed.splice(placed.length - 2, 2).map((p) => Object.assign(p, { extra: true }));
    return { theme, d, X, objs: placed.concat(extras), seed: n * 104729 + 7 };
  }

  // Alle forandringer en plassert figur kan få, med vekt og tekst (brukes også av tools/phrases.js,
  // som lager lista over alt spillet kan si).
  function variants(p, d, X) {
    const o = p.o, def = cap(o.name);
    if (p.extra) return [{ kind: 'extra', w: 1, say: 'Det kom ' + o.indef + ' til!' }];
    const v = [{ kind: 'missing', w: X ? X.miss : 3, say: def + ' er borte!' }];
    if (o.cols) v.push({ kind: 'color', w: 3, cols: colorDiff(p.col).map((ck) => ({ ck, say: def + ' er ' + FF.COLORS[ck][o.g === 'n' ? 'n' : 'm'] + '!' })) });
    if (o.detail) v.push({ kind: 'detail', w: 4, say: o.detail });
    if (d > 0.15 && p.rr < 38) v.push({ kind: 'big', w: 2, say: def + ' er større!' });
    if (d > 0.3 && o.flip) v.push({ kind: 'flip', w: 2, say: def + ' har snudd seg!' });
    return v;
  }

  // bygger et bilde med en tilfeldig forandring per figur
  function build(n, diff) {
    const L = layout(n, diff), rnd = Math.random;
    const items = [{ draw(g) { L.theme.bg(g, D.rng(L.seed)); } }];
    const objs = L.objs.slice().sort((a, b) => a.zone - b.zone || (a.y + a.rr * 0.6) - (b.y + b.rr * 0.6));
    objs.forEach((p, i) => {
      const o = p.o, col = p.col ? FF.COLORS[p.col].c : null;
      const paint = (g, opt) => {
        g.save(); g.translate(p.x, p.y);
        const sc = p.s * (opt.big ? L.X.big : 1);
        g.scale((p.flip !== !!opt.flip ? -1 : 1) * sc, sc);
        g.translate(-o.cx, -o.cy); g.scale(o.k || 1, o.k || 1);
        o.draw(g, opt.col || col, !!opt.detail);
        g.restore();
      };
      const item = { id: 'o' + i, hit: [p.x, p.y, Math.max(16, p.rr)] };
      const kinds = variants(p, L.d, L.X);
      if (p.extra) {
        item.say = kinds[0].say;
        item.draw = (g, alt) => { if (alt) paint(g, {}); };
        items.push(item); return;
      }
      let w = kinds.reduce((a, k) => a + k.w, 0) * rnd(), v = kinds[0];
      for (const k of kinds) { w -= k.w; if (w <= 0) { v = k; break; } }
      const kind = v.kind, alt = {};
      item.say = v.say;
      if (kind === 'detail') alt.detail = true;
      if (kind === 'big') { alt.big = true; item.hit[2] = Math.max(16, p.rr * L.X.big); }
      if (kind === 'flip') alt.flip = true;
      if (kind === 'color') {
        const c = v.cols[Math.floor(rnd() * v.cols.length)];
        alt.col = FF.COLORS[c.ck].c; item.say = c.say;
      }
      item.draw = (g, a) => { if (a && kind === 'missing') return; paint(g, a ? alt : {}); };
      items.push(item);
    });
    return { id: 'gen' + n + '-' + diff, name: L.theme.name, emoji: L.theme.emoji, bg: L.theme.page, items };
  }

  FF.TOTAL = TOTAL;
  FF.THEMES = THEMES;
  FF.layout = layout;
  FF.variants = variants;
  FF.DIFFS = DIFFS;
  // diff: 0 = lett (standard) … 3 = supervanskelig. De håndtegnede bildene 1–6 brukes bare på «Lett».
  FF.level = function (n, diff) {
    diff = Math.max(0, Math.min(DIFFS.length - 1, diff | 0));
    if (!diff && n <= FF.SCENES.length) return FF.SCENES[n - 1];
    return build(n, diff);
  };
})();
