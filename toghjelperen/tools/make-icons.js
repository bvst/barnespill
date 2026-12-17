// Lager app-ikonene (PNG) med spillets egen tegnekode: toget venter foran et hull i sporet,
// og en skinne er på vei ned i hullet.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8147);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8147/index.html');
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d'), A = TH.art;
      const u = size / (maskable ? 3.5 : 2.9);          // én rute
      c.translate(size / 2, size / 2); c.scale(u, u);
      A.ground(c, 'green', -3, -3, 3, 3);
      for (const [kind, x, y, v, uu] of [['tree', -1.75, -1.55, 0.6, 0.9], ['house', 0.5, -1.6, 0.5, 0.05], ['tree', -1.6, 0.45, 0.4, 0.2], ['flowers', 0.6, 0.55, 0.3, 0.5], ['bush', -0.6, 0.6, 0.5, 0.5]]) {
        A.decor(c, { kind, x, y, v, u: uu }, 'green', 0);
      }
      const y = 0.12;
      for (const x of [-2, -1, 1, 2]) { c.save(); c.translate(x, y); A.piece(c, 'straight', 0); c.restore(); }
      c.save(); c.translate(0, y); A.hole(c, 0, 'straight', 0, false, false); c.restore();
      c.save(); c.translate(-0.78, y); c.scale(1.5, 1.5); A.loco(c, '#E8443A', 0); c.restore();
      // skinnen som legges ned
      c.save(); c.translate(0.3, -0.72); c.rotate(-0.22);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0.04, 0.5, 0.5, 0.12, 0, 0, 7); c.fill();
      c.scale(1.12, 1.12); A.piece(c, 'straight', 0); c.restore();
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
