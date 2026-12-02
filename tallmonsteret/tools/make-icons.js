// Tegner app-ikonene (PNG) med spillets eget monster.
// Bruk: node tallmonsteret/tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8142);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8142/index.html');
  await page.waitForTimeout(300);
  const sizes = { 'icon-180.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(async ([size, maskable]) => {
      const svg = document.querySelector('#menuMonster svg').outerHTML
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
        .replace('<text class="m-num" x="100" y="173" text-anchor="middle"></text>',
          '<text x="100" y="176" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="900" font-size="46" fill="#2f7d50">123</text>');
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#8fdcff'); bg.addColorStop(1, '#e8ffe6');
      g.fillStyle = bg; g.fillRect(0, 0, size, size);
      const k = maskable ? 0.62 : 0.86;
      const w = size * k, h = w * 215 / 200;
      g.drawImage(img, (size - w) / 2, (size - h) / 2 + size * 0.02, w, h);
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
