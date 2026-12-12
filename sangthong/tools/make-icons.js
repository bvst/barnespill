// Lager app-ikonene (PNG) med spillets egen tegnekode. Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8161);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8161/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    await page.setViewportSize({ width: size, height: size });
    await page.evaluate(([size, maskable]) => {
            const k = maskable ? 0.75 : 1;
      document.body.innerHTML = `<svg width=0 height=0 style=position:absolute><defs>${RK.BG_DEFS()}</defs></svg><svg viewBox="0 0 512 512" width="${size}" height="${size}" style="position:fixed;left:0;top:0">
        <rect width="512" height="512" fill="url(#g_ffd9a8_fff3d6)"/><circle cx="256" cy="250" r="210" fill="#fff6c9" opacity=".7"/>
        <g transform="translate(${256 - 10 * k} ${256 + 150 * k}) scale(${1.25 * k})">${RK.art.actor('conch')}</g><g transform="translate(${256 + 20 * k} ${256 + 40 * k}) scale(${0.62 * k})">${RK.art.actor('sangboy', 'happy')}</g></svg>`;
    }, [size, maskable]);
    await page.screenshot({ path: path.join(__dirname, '..', 'icons', name), clip: { x: 0, y: 0, width: size, height: size } });
  }
  await browser.close(); srv.close();
  console.log('icons ok');
})();
