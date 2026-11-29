// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8144);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8144/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, size);
      g.addColorStop(0, '#7CC8F2'); g.addColorStop(1, '#DFF3FF');
      c.fillStyle = g; c.fillRect(0, 0, size, size);
      const k = size / 512 * (maskable ? 0.78 : 1);
      const off = (size - 512 * k) / 2;
      c.save(); c.translate(off, off); c.scale(k, k);
      c.fillStyle = '#8CCB5E'; c.fillRect(-200, 380, 912, 400);
      c.fillStyle = '#B98A52'; c.fillRect(-200, 372, 912, 26);
      c.fillStyle = '#E9C78F'; c.fillRect(-200, 376, 912, 18);
      c.fillStyle = '#C49558'; c.fillRect(-200, 380, 912, 3); c.fillRect(-200, 388, 912, 3);
      TB.art.drawCarSide(c, { loco: true, type: 'damp', color: '#E8443A' }, 30, 378, 1.95, 0.3, {});
      c.fillStyle = 'rgba(255,255,255,.95)';
      [[300, 40, 34], [345, 20, 26], [255, 30, 22]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y + 30, r, 0, Math.PI * 2); c.fill(); });
      c.restore();
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
