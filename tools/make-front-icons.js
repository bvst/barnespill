// Lager app-ikonet til forsiden (Barnespill på Hjem-skjermen): fire spillikoner i et rutenett.
// Bruk: node tools/make-front-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pick = ['dyrelopet', 'byggeplassen', 'togbyggeren', 'rallypals'];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const srcs = pick.map((g) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, g, 'icons', 'icon-192.png')).toString('base64'));
  for (const size of [180, 192, 512]) {
    const data = await page.evaluate(async ([srcs, size]) => {
      const imgs = await Promise.all(srcs.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; })));
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, size); grad.addColorStop(0, '#FFD59A'); grad.addColorStop(1, '#FFB347');
      g.fillStyle = grad; g.fillRect(0, 0, size, size);
      const pad = size * 0.09, gap = size * 0.05, cell = (size - 2 * pad - gap) / 2, r = cell * 0.2;
      imgs.forEach((img, i) => {
        const x = pad + (i % 2) * (cell + gap), y = pad + Math.floor(i / 2) * (cell + gap);
        g.save(); g.beginPath(); g.roundRect(x, y, cell, cell, r); g.clip(); g.drawImage(img, x, y, cell, cell); g.restore();
      });
      return c.toDataURL('image/png').split(',')[1];
    }, [srcs, size]);
    fs.writeFileSync(path.join(root, 'icons', `icon-${size}.png`), Buffer.from(data, 'base64'));
    console.log('wrote', `icon-${size}.png`);
  }
  await browser.close();
})();
