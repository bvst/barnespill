// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8141);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8141/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      DP.art.drawHabitat(c, 'eng', 0, 0, size, size, 0, 0.7);
      const k = size / 512 * (maskable ? 0.78 : 1);
      c.save(); c.translate(size / 2, size / 2 + 200 * k); c.scale(1.25 * k, 1.25 * k);
      DP.art.drawAnimal(c, 'kanin', { t: 0, eyes: 'happy', mouth: 'grin', blush: true, armR: 2.4 });
      c.restore();
      c.fillStyle = '#FF5C8A';
      const hx = size / 2 + 150 * k, hy = size / 2 - 120 * k, s = 60 * k;
      c.beginPath(); c.moveTo(hx, hy + s * 0.35);
      c.bezierCurveTo(hx - s * 0.9, hy - s * 0.25, hx - s * 0.4, hy - s * 0.95, hx, hy - s * 0.42);
      c.bezierCurveTo(hx + s * 0.4, hy - s * 0.95, hx + s * 0.9, hy - s * 0.25, hx, hy + s * 0.35); c.fill();
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
