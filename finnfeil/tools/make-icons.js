// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node finnfeil/tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8132, path.join(__dirname, '..'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8132/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const D = FF.D, c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#9b7bff'); grad.addColorStop(1, '#6a46f0');
      g.fillStyle = grad; g.fillRect(0, 0, size, size);
      const k = size / 512 * (maskable ? 0.78 : 1);
      g.translate(size / 2, size / 2); g.scale(k, k);
      // to små bilder
      [[-112, -40, '#ffd23f'], [112, -40, '#4dabf7']].forEach(([x, y, col], i) => {
        D.rect(g, x - 96, y - 120, 192, 170, '#bfe8ff', 22, 8);
        g.save(); g.beginPath(); g.rect(x - 92, y - 116, 184, 162); g.clip();
        g.fillStyle = '#7cc456'; g.fillRect(x - 96, y - 5, 192, 60);
        D.circle(g, x + 40, y - 70, 26, col, 7);
        g.restore();
        D.rect(g, x - 96, y - 120, 192, 170, null, 22, 8);
      });
      // lupe
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(170, 230); g.lineTo(80, 140); g.lineWidth = 56; g.strokeStyle = '#3a2c4a'; g.stroke();
      g.lineWidth = 36; g.strokeStyle = '#ff9f1c'; g.stroke();
      D.circle(g, 30, 90, 88, 'rgba(255,255,255,.55)', 16);
      g.beginPath(); g.arc(30, 90, 88, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
      D.star(g, 30, 90, 44, '#ffd23f', 0, 7);
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
