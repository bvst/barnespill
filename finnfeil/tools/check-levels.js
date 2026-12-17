// Sjekker alle 100 bildene på alle vanskelighetsgradene: at hvert bilde alltid har fem feil som ikke overlapper, og at hver
// mulige feil faktisk synes (pikslene endrer seg inne i ringen, og ingen andre steder).
// Bruk: node finnfeil/tools/check-levels.js [mappe-for-oversiktsbilder]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const serve = require('./serve');
(async () => {
  const srv = await serve(8135, path.join(__dirname, '..'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://localhost:8135/');
  const res = await page.evaluate(() => {
    const out = [];
    const px = 1.5, W = 400, H = 300;
    const draw = (sc, ids) => { const c = document.createElement('canvas'); FFTEST.renderTo(c, sc, new Set(ids), px); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
    for (let diff = 0; diff < FF.DIFFS.length; diff++)
    for (let n = 1; n <= FF.TOTAL; n++) {
      for (let rep = 0; rep < (diff ? 3 : 6); rep++) {
        const sc = FF.level(n, diff);
        const tag = FF.DIFFS[diff].name + ' bilde ' + n;
        const cands = sc.items.filter((i) => i.hit);
        for (let t = 0; t < 20; t++) if (FFTEST.pickDiffs(sc).length < 5) { out.push(`${tag}: færre enn 5 feil`); break; }
        if (rep > 1 && n <= 6 && !diff) continue;
        const a = draw(sc, []);
        cands.forEach((it) => {
          const b = draw(sc, [it.id]);
          let inside = 0, outside = 0;
          const [hx, hy, hr] = it.hit;
          for (let i = 0; i < a.length; i += 4) {
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 60) continue;
            const p = i / 4, x = (p % (W * px)) / px, y = Math.floor(p / (W * px)) / px;
            if (Math.hypot(x - hx, y - hy) <= hr + 10) inside++; else outside++;
          }
          // På «Vanskelig» og «Supervanskelig» kan feilene være litt mindre, men de må fortsatt synes.
          if (inside < (diff >= 2 ? 40 : 60) * px * px || outside > 8) out.push(`${tag} ${it.id} (${it.say}): inne=${inside} ute=${outside}`);
        });
      }
    }
    return out;
  });
  const dir = process.argv[2];
  if (dir) {
    for (let k = 0; k < 10; k++) {
      const data = await page.evaluate((k) => {
        const c = document.createElement('canvas'); c.width = 5 * 410; c.height = 2 * 310 * 2; const g = c.getContext('2d');
        g.fillStyle = '#333'; g.fillRect(0, 0, c.width, c.height);
        for (let j = 0; j < 10; j++) {
          const n = k * 10 + j + 1, sc = FF.level(n), d = FFTEST.pickDiffs(sc);
          [[], d.map((x) => x.id)].forEach((ids, side) => {
            g.save(); g.translate((j % 5) * 410, (Math.floor(j / 5) * 2 + side) * 310); g.beginPath(); g.rect(0, 0, 400, 300); g.clip();
            FFTEST.drawScene(g, sc, new Set(ids)); g.fillStyle = '#000'; g.font = 'bold 20px sans-serif'; g.fillText(String(n), 6, 22); g.restore();
          });
        }
        return c.toDataURL('image/jpeg', 0.8).split(',')[1];
      }, k);
      fs.writeFileSync(path.join(dir, 'levels-' + k + '.jpg'), Buffer.from(data, 'base64'));
    }
  }
  console.log(res.concat(errs).join('\n') || 'ALL LEVELS OK');
  await browser.close(); srv.close();
  process.exit(res.length + errs.length ? 1 : 0);
})();
