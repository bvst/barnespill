// Lager app-ikonene (PNG) med spillets egen tegnekode.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8131);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8131/index.html');
  await page.waitForFunction(() => window.TA);
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      TA.drawIcon(c.getContext('2d'), size, maskable);
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close(); srv.close();
})();
