// Lager verdenskartet img/kart.png som jordkloden i spillet tegnes med.
// Kartet er Natural Earth (fritt, «public domain») fra npm-pakken world-atlas.
// Fargene i PNG-en er bare koder som spillet fargelegger selv:
//   svart = hav, grønn = land, hvit = is (Grønland og Antarktis), rød = Norge.
// Bruk (fra rota av repoet):
//   npm i --no-save --prefix /tmp/kart world-atlas@2 topojson-client@3
//   NODE_PATH=/tmp/kart/node_modules:$(npm root -g) node jordogsola/tools/make-map.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const topo = require('topojson-client');
const world = require('world-atlas/countries-50m.json');
const W = 1024, H = 512;
const all = topo.feature(world, world.objects.countries).features;
const kind = (f) => (f.id === '578' ? 'norge' : f.id === '304' || f.id === '010' ? 'is' : 'land');
const shapes = all.map((f) => ({ kind: kind(f), polys: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates }));
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const data = await page.evaluate(([shapes, W, H]) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const col = { land: '#0f0', is: '#fff', norge: '#f00' };
    for (const order of ['land', 'is', 'norge']) {
      for (const s of shapes) {
        if (s.kind !== order) continue;
        g.fillStyle = col[s.kind];
        for (const poly of s.polys) {
          // Hver polygon for seg; lengdegrader «rulles ut» over datolinja og tegnes tre ganger.
          for (const shift of [-360, 0, 360]) {
            g.beginPath();
            for (const ring of poly) {
              let prev = null;
              ring.forEach(([lon, lat], i) => {
                if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
                prev = lon;
                const x = (lon + shift + 180) / 360 * W, y = (90 - lat) / 180 * H;
                if (i) g.lineTo(x, y); else g.moveTo(x, y);
              });
              g.closePath();
            }
            g.fill('evenodd');
          }
        }
      }
    }
    // Rene koder uten kantutjevning.
    const im = g.getImageData(0, 0, W, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      let o = [0, 0, 0];
      if (r > 127 && gr > 127 && b > 127) o = [255, 255, 255];
      else if (r > 127 && r >= gr) o = [255, 0, 0];
      else if (gr > 127 || r > 127) o = [0, 255, 0];
      d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  }, [shapes, W, H]);
  const out = path.join(__dirname, '..', 'img', 'kart.png');
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  console.log('wrote', out, fs.statSync(out).size, 'bytes');
  await browser.close();
})();
