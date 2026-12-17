// Tegner app-ikonene (PNG) med spillets egen togtegning.
// Bruk: node togreisen/tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8132);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8132/index.html');
  await page.waitForTimeout(500);
  const sizes = { 'icon-180.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const k = size / 512;
      const sky = g.createLinearGradient(0, 0, 0, size);
      sky.addColorStop(0, '#4fa3ef'); sky.addColorStop(1, '#bfe6ff');
      g.fillStyle = sky; g.fillRect(0, 0, size, size);
      g.save(); g.scale(k, k);
      g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(90, 90, 46, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8fb0d8'; g.beginPath(); g.moveTo(-20, 330); g.lineTo(110, 170); g.lineTo(230, 330); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(150, 330); g.lineTo(300, 150); g.lineTo(460, 330); g.closePath(); g.fill();
      g.fillStyle = '#f6f9ff'; g.beginPath(); g.moveTo(300, 150); g.lineTo(334, 191); g.lineTo(300, 200); g.lineTo(266, 191); g.closePath(); g.fill();
      g.fillStyle = '#6cbf55'; g.fillRect(0, 320, 512, 200);
      g.fillStyle = '#9b8a74'; g.fillRect(0, 392, 512, 22);
      g.fillStyle = '#6b4a30'; for (let x = 0; x < 512; x += 34) g.fillRect(x, 392, 20, 8);
      g.fillStyle = '#8a8a94'; g.fillRect(0, 386, 512, 6);
      g.restore();
      const s = (maskable ? 1.15 : 1.45) * k;
      TG.drawTrainIcon(g, 'steam', '🧒', (maskable ? 430 : 470) * k, 389 * k, s);
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
