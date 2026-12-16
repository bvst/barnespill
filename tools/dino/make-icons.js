// Lager app-ikonene (PNG) til de fire dinosaurspillene med spillenes egen tegnekode.
// Bruk: node tools/dino/make-icons.js && node tools/dino/build.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
const { GAMES, ROOT } = require('./build');
(async () => {
  const srv = await serve(8150, ROOT);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const g of GAMES) {
    await page.goto(`http://localhost:8150/${g.id}/index.html`);
    for (const [name, [size, maskable]] of Object.entries(sizes)) {
      const data = await page.evaluate(([game, size, maskable]) => {
        const cv = document.createElement('canvas'); cv.width = cv.height = size;
        const c = cv.getContext('2d'), A = DINO.art, SP = DINO.SPECIES, TAU = Math.PI * 2;
        const k = size / 512, m = maskable ? 0.8 : 1;
        c.scale(k, k);
        const fitDino = (id, cx, footY, w, opt, flip) => { const b = A.bounds(SP[id]), s = w / b.w; c.save(); c.translate(cx - b.cx * s * (flip ? -1 : 1), footY); c.scale(flip ? -s : s, s); A.draw(c, id, opt); c.restore(); };
        const heart = (hx, hy, s) => { c.fillStyle = '#FF5C8A'; c.beginPath(); c.moveTo(hx, hy + s * 0.35); c.bezierCurveTo(hx - s * 0.9, hy - s * 0.25, hx - s * 0.4, hy - s * 0.95, hx, hy - s * 0.42); c.bezierCurveTo(hx + s * 0.4, hy - s * 0.95, hx + s * 0.9, hy - s * 0.25, hx, hy + s * 0.35); c.fill(); };
        c.save(); c.translate(256, 256); c.scale(m, m); c.translate(-256, -256);
        const bg = (fn) => { c.save(); c.setTransform(k, 0, 0, k, 0, 0); fn(); c.restore(); };
        if (game === 'dinograveren') {
          bg(() => { c.fillStyle = '#8a6a47'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#e8c98a'; c.beginPath(); c.moveTo(0, 360); c.quadraticCurveTo(256, 300, 512, 380); c.lineTo(512, 512); c.lineTo(0, 512); c.fill(); });
          const r = A.rig(SP.trex, {}), s = 3.9; c.save(); c.translate(250 - (r.hd.x + 30) * s, 240 - r.hd.y * s); c.scale(s, s); A.drawSkeleton(c, 'trex', { part: 'head' }); c.restore();
          c.font = '110px "Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.fillText('⛏️', 400, 440);
        } else if (game === 'dinoegget') {
          bg(() => A.scene(c, 512, 512, 380, 0, { volcano: false }));
          c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(256, 420, 210, 56, 0, 0, TAU); c.fill();
          c.save(); c.translate(256, 420); const s = 130;
          c.beginPath(); c.moveTo(0, -1.75 * s); c.bezierCurveTo(0.5 * s, -1.75 * s, 0.95 * s, -1.0 * s, 0.95 * s, -0.55 * s); c.bezierCurveTo(0.95 * s, 0.18 * s, -0.95 * s, 0.18 * s, -0.95 * s, -0.55 * s); c.bezierCurveTo(-0.95 * s, -1.0 * s, -0.5 * s, -1.75 * s, 0, -1.75 * s);
          c.fillStyle = '#fff8e6'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f0a04b';
          for (const [x, y, r] of [[-0.45, -1.15, 0.2], [0.3, -1.35, 0.16], [0.55, -0.6, 0.22], [-0.25, -0.4, 0.18], [-0.75, -0.45, 0.14], [0.2, -0.05, 0.16]]) { c.beginPath(); c.arc(x * s, y * s, r * s, 0, TAU); c.fill(); }
          c.restore(); c.strokeStyle = '#5b4a2e'; c.lineWidth = 7; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath();
          for (const [x, y] of [[-0.95, -0.7], [-0.62, -0.95], [-0.38, -0.66], [-0.1, -0.96], [0.16, -0.68], [0.44, -0.95]]) c.lineTo(x * s, y * s); c.stroke(); c.restore();
        } else if (game === 'dinotrampen') {
          bg(() => A.scene(c, 512, 512, 400, 0, { volcano: false }));
          fitDino('trex', 250, 450, 470, { t: 0, mouth: 0.9, walk: 1.2, moving: 1 });
        } else {
          bg(() => A.scene(c, 512, 512, 400, 0, { volcano: false, sky0: '#f7b267', sky1: '#ffe9c4', hill: '#b7d98a' }));
          fitDino('triceratops', 320, 440, 360, { t: 0, happy: true }, true);
          fitDino('triceratops', 110, 452, 170, { t: 0, happy: true, walk: 1, moving: 1 });
          heart(150, 180, 110);
        }
        c.restore();
        return cv.toDataURL('image/png').split(',')[1];
      }, [g.id, size, maskable]);
      fs.writeFileSync(path.join(ROOT, g.id, 'icons', name), Buffer.from(data, 'base64'));
    }
    console.log('ikoner:', g.id);
  }
  await browser.close(); srv.close();
})();
