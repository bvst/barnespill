// Renders the app icons (PNG) using the game's own drawing code.
// Usage: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8123);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8123/index.html');
  const sizes = { 'icon-180.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#4fa3ff'); grad.addColorStop(1, '#1a5bb5');
      g.fillStyle = grad; g.fillRect(0, 0, size, size);
      const k = size / 512;
      g.save(); g.translate(size / 2, size / 2); g.scale(k, k);
      g.fillStyle = '#5f6672'; g.fillRect(-150, -300, 300, 600);
      g.fillStyle = '#fff'; for (let y = -300; y < 300; y += 80) g.fillRect(-6, y, 12, 40);
      g.fillStyle = '#e8423f'; for (let y = -300; y < 300; y += 60) { g.fillRect(-170, y, 20, 30); g.fillRect(150, y, 20, 30); }
      g.restore();
      const sc = (maskable ? 3.2 : 4.2) * k;
      RG.drawVehicleIcon(g, 'kart', '#f28c28', 'fox', size / 2, size / 2 + 20 * k, sc);
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
