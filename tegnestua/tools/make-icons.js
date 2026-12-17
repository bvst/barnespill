// Lager app-ikonene (PNG): et ark med en regnbuestrek, en sol og en fargestift.
// Bruk: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const sizes = { 'apple-touch-icon.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(([size, maskable]) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, size); g.addColorStop(0, '#FFB347'); g.addColorStop(1, '#FF7B5C');
      c.fillStyle = g; c.fillRect(0, 0, size, size);
      const k = size / 512 * (maskable ? 0.8 : 1);
      c.translate(size / 2, size / 2); c.scale(k, k); c.translate(-256, -256);
      // arket
      c.fillStyle = '#fff'; c.beginPath();
      c.moveTo(96, 66); c.arcTo(446, 66, 446, 446, 30); c.arcTo(446, 446, 66, 446, 30); c.arcTo(66, 446, 66, 66, 30); c.arcTo(66, 66, 446, 66, 30); c.fill();
      // sol
      c.fillStyle = '#FFD92E'; c.beginPath(); c.arc(150, 150, 44, 0, 7); c.fill();
      c.strokeStyle = '#FFD92E'; c.lineWidth = 12; c.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(150 + Math.cos(a) * 60, 150 + Math.sin(a) * 60); c.lineTo(150 + Math.cos(a) * 78, 150 + Math.sin(a) * 78); c.stroke(); }
      // regnbuestrek
      c.lineWidth = 34;
      let px = 110, py = 330;
      for (let i = 1; i <= 60; i++) {
        const x = 110 + i * 3.6, y = 330 + Math.sin(i / 60 * Math.PI * 3) * 70 - i * 0.6;
        c.strokeStyle = 'hsl(' + (i * 5.5) + ',95%,55%)'; c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); px = x; py = y;
      }
      // fargestift
      c.translate(px + 6, py - 8); c.rotate(-0.75);
      c.fillStyle = '#2B63E0'; c.fillRect(24, -26, 150, 52);
      c.fillStyle = '#1b46a8'; c.fillRect(60, -26, 16, 52); c.fillRect(150, -26, 24, 52);
      c.fillStyle = '#2B63E0'; c.beginPath(); c.moveTo(24, -22); c.lineTo(-18, 0); c.lineTo(24, 22); c.fill();
      return cv.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
})();
