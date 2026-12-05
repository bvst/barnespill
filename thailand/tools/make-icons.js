// Tegner app-ikonene (PNG): Yai foran risåkeren og sola, slik hun ser ut i spillet.
// Bruk: node thailand/tools/make-icons.js
const { chromium } = require('playwright');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8163);
  const browser = await chromium.launch();
  for (const [name, size, maskable] of [['icon-180.png', 180, false], ['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable-512.png', 512, true]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.goto('http://localhost:8163/index.html');
    await page.waitForTimeout(400);
    await page.evaluate((maskable) => {
      const pad = maskable ? 18 : 6;
      document.body.innerHTML = `<div style="position:fixed;inset:0;overflow:hidden;background:linear-gradient(#ffb627 0%,#ffd77a 55%,#7cc35a 55%,#4f9a3a 100%)">
        <div style="position:absolute;left:62%;top:${pad + 6}%;width:26%;aspect-ratio:1;border-radius:50%;background:#fff3b0;box-shadow:0 0 0 6px rgba(255,255,255,.35)"></div>
        <div style="position:absolute;left:50%;bottom:${pad - 2}%;transform:translateX(-50%);width:${100 - pad * 2.6}%">${window.ART.yai}</div></div>`;
      document.querySelectorAll('svg').forEach((s) => { s.style.width = '100%'; s.style.height = 'auto'; s.style.display = 'block'; });
    }, maskable);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(__dirname, '..', 'icons', name) });
    await page.close();
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
