// Tegner app-ikonene (PNG): sola og jorda med Norge, slik de ser ut i spillet.
// Bruk: node jordogsola/tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8162);
  const browser = await chromium.launch();
  for (const [name, size, maskable] of [['icon-180.png', 180, false], ['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable-512.png', 512, true]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.goto('http://localhost:8162/index.html');
    await page.waitForTimeout(500);
    await page.evaluate(([size, maskable]) => {
      document.body.innerHTML = '<canvas id="ic" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas>';
      window.JS.drawIcon(document.getElementById('ic'), maskable);
    }, [size, maskable]);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(__dirname, '..', 'icons', name) });
    await page.close();
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
