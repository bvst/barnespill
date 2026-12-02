// Tegner app-ikonene (PNG): Blyanten og en stor A som er skrevet med farge.
// Bruk: node skriveleken/tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8153);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8153/index.html');
  await page.waitForTimeout(300);
  const sizes = { 'icon-180.png': [180, false], 'icon-192.png': [192, false], 'icon-512.png': [512, false], 'icon-maskable-512.png': [512, true] };
  for (const [name, [size, maskable]] of Object.entries(sizes)) {
    const data = await page.evaluate(async ([size, maskable]) => {
      const load = async (svg) => { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); return img; };
      const pen = await load(document.querySelector('#menuPencil svg').outerHTML.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/<path class="p-hmm"[^>]*>(<\/path>)?/, '').replace(/<g class="p-open">[\s\S]*?<\/g>/, ''));
      const A = SL.UPPER.A.s;
      const letter = await load(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 104 124"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 0 L72 0" stroke="none"/>
        <path d="${A[0]}" stroke="#ff595e" stroke-width="16"/><path d="${A[1]}" stroke="#ff8a2a" stroke-width="16"/><path d="${A[2]}" stroke="#8a4fd1" stroke-width="16"/>
        <circle cx="40" cy="0" r="9" fill="#36c96e" stroke="#fff" stroke-width="3"/></g></svg>`);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#fff1c2'); bg.addColorStop(1, '#ffd3e4');
      g.fillStyle = bg; g.fillRect(0, 0, size, size);
      const k = maskable ? 0.7 : 0.9, o = (size - size * k) / 2, S = size * k;
      // Skrivelinjer
      g.strokeStyle = '#b9addc'; g.lineWidth = S * 0.012;
      for (const y of [0.2, 0.8]) { g.beginPath(); g.moveTo(o, o + S * y); g.lineTo(o + S, o + S * y); g.stroke(); }
      g.drawImage(letter, o + S * 0.0, o + S * 0.1, S * 0.62, S * 0.62 * 124 / 104);
      const ph = S * 0.92, pw = ph * 120 / 230;
      g.save(); g.translate(o + S * 0.78, o + S * 0.5); g.rotate(0.35); g.drawImage(pen, -pw / 2, -ph / 2, pw, ph); g.restore();
      return c.toDataURL('image/png').split(',')[1];
    }, [size, maskable]);
    fs.writeFileSync(path.join(__dirname, '..', 'icons', name), Buffer.from(data, 'base64'));
    console.log('wrote', name);
  }
  await browser.close();
  srv.close();
})();
