// Lager app-ikonene (PNG) med spillets egen tegnekode. Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8171);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8171/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    await page.setViewportSize({ width: size, height: size });
    await page.evaluate(([size, maskable]) => {
            const k = maskable ? 0.75 : 1;
      document.body.innerHTML = `<svg width=0 height=0 style=position:absolute><defs>${RK.BG_DEFS()}</defs></svg><svg viewBox="0 0 512 512" width="${size}" height="${size}" style="position:fixed;left:0;top:0">
        <rect width="512" height="512" fill="url(#g_7cc8ff_eaffd8)"/><path d="M0 380 Q256 340 512 380 V512 H0 Z" fill="#5fbf4a"/>
        <g transform="translate(${256 + 90 * k} ${256 + 190 * k}) scale(${-0.7 * k} ${0.7 * k})">${RK.art.actor('troll', 'happy')}</g><g transform="translate(${256 - 120 * k} ${256 + 200 * k}) scale(${1.05 * k})">${RK.art.actor('bukk3', 'happy')}</g></svg>`;
    }, [size, maskable]);
    await page.screenshot({ path: path.join(__dirname, '..', 'icons', name), clip: { x: 0, y: 0, width: size, height: size } });
  }
  await browser.close(); srv.close();
  console.log('icons ok');
})();
