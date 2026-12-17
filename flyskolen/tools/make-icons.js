// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8154);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8154/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, '#4DA9EE'); g.addColorStop(1, '#DFF3FF');
      c.fillStyle = g; c.fillRect(0, 0, size, size);
      const k = size / 512 * (maskable ? 0.78 : 1);
      const off = (size - 512 * k) / 2;
      c.save(); c.translate(off, off); c.scale(k, k);
      FLY.art.sun(c, 420, 96, 44, 0);
      FLY.art.cloud(c, 120, 120, 90, 0.95); FLY.art.cloud(c, 380, 420, 120, 0.95); FLY.art.cloud(c, 70, 400, 70, 0.8);
      c.translate(256, 262); c.rotate(-0.22); c.scale(1.42, 1.42);
      FLY.art.drawPlane(c, 'prop', { spin: 0.5, power: 0.7, gear: 1 });
      c.restore();
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
