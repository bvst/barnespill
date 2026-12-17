// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8164);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8164/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, '#6EC1F5'); g.addColorStop(1, '#DDF2FF');
      c.fillStyle = g; c.fillRect(0, 0, size, size);
      const k = maskable ? 0.66 : 0.86, m = size * (1 - k) / 2;
      const bricks = [['p4x4', 'green', 0, 0, 0, 0], ['b2x4', 'red', 0, 0, 1, 0], ['b2x4', 'red', 0, 2, 1, 0], ['b2x2', 'yellow', 0, 0, 4, 0], ['b2x4', 'blue', 0, 2, 4, 0], ['s2', 'yellow', 2, 0, 4, 3], ['b2x2', 'white', 1, 2, 7, 0]];
      KB.iso.drawFit(c, bricks, m, m, size * k, size * k, { pad: 0 });
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
  require('./build');
})();
