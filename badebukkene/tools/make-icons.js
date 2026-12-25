// Lager app-ikonene (icons/) og bildene på knappene på forsiden (img/) med spillets egne figurer og scener.
// Bruk: node tools/make-icons.js   (kjør så node tools/build.js)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const serve = require('./serve');
(async () => {
  const srv = await serve(8156);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, serviceWorkers: 'block' });
  await page.goto('http://localhost:8156/index.html');
  await page.addStyleTag({ content: 'body > :not(canvas) { display: none !important; }' });
  // stiller opp scenen, spoler til riktig øyeblikk og tar bilde
  const snap = async (file, type, scale, fn) => {
    await page.evaluate((src) => {
      const G = BF.game, S = BF.stage; window.R0 = window.R0 || S.render; S.render = () => {}; G.keepHigh = true;
      const cam = eval('(' + src + ')')(G, S, (s) => { for (let i = 0; i < s * 30; i++) G.step(1 / 30); });
      if (cam) { S.view.fov = cam[2] || 30; S.cam.fov = S.view.fov; S.cam.updateProjectionMatrix(); S.camTo(BF.fig.V3(...cam[0]), BF.fig.V3(...cam[1]), 0); }
      window.R0(0, 1.3);
    }, fn.toString());
    const png = await page.screenshot({ path: undefined });
    const out = await page.evaluate(async ([b, type, scale]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const r = {}; for (const [n, size, pad] of scale) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#5CC8EE'; x.fillRect(0, 0, size, size); x.drawImage(i, 0, 0, size, size); r[n] = c.toDataURL(type, 0.86).split(',')[1]; } return r; }, [png.toString('base64'), type, scale]);
    for (const [n, d] of Object.entries(out)) { fs.writeFileSync(path.join(__dirname, '..', file, n), Buffer.from(d, 'base64')); console.log('laget', file + '/' + n); }
  };
  const portrait = (d) => `(G, S, sim) => { G.go('title'); sim(0.1); const l = G.act.liten, t = G.act.troll; G.act.mellom.root.visible = G.act.stor.root.visible = false; l.root.position.set(-0.35, 0.16, 1.6); l.root.rotation.y = 0.12; l.mood = 'happy'; l.lookX = 0; l.cur.lx = 0; l.wave = 0; l.armL = l.armR = 0.95; t.root.position.set(0.95, 0.1, -0.6); t.lookX = -0.4; t.root.rotation.y = -0.2; for (let i = 0; i < 40; i++) { l.blink = 2; t.blink = 2; l.update(0.03); t.update(0.03); } return [[0, 1.7, ${d}], [0.12, 1.45, 0], 30]; }`;
  await snap('icons', 'image/png', [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]], portrait(6.6));
  await snap('icons', 'image/png', [['icon-maskable-512.png', 512]], portrait(8.2));
  const J = 'image/jpeg', Z = 256;
  await snap('img', J, [['ring.jpg', Z]], (G, S, sim) => { G.go('ring'); sim(0.3); const f = G.act.mellom; G.wear('mellom'); f.root.position.set(0, 0, 0); f.lookY = 0; for (let i = 0; i < 40; i++) { f.blink = 2; f.update(0.03); } G.act.liten.root.visible = G.act.stor.root.visible = false; return [[0.6, 1.9, 6.4], [0, 1.25, 0], 30]; });
  await snap('img', J, [['slide.jpg', Z]], (G, S, sim) => { G.go('slide'); const s = G.scenes.slide; s.st = 'run'; sim(4.2); for (const d of s.ducks) d.o.visible = true; return null; });
  await snap('img', J, [['dive.jpg', Z]], (G, S, sim) => { G.go('dive'); sim(0.1); const f = G.act.stor; f.sit = 1; f.mood = 'wow'; f.armL = f.armR = 0.9; G.scenes.dive.jump = { st: 'wait', id: 'stor' }; f.root.position.set(3.4, 4.6, 0); f.root.rotation.set(0.1, -0.3, 0.25); for (let i = 0; i < 40; i++) { f.blink = 2; f.update(0.03); } return [[2.5, 4, 9], [3.9, 4.6, 0], 40]; });
  await snap('img', J, [['bridge.jpg', Z]], (G, S, sim) => { G.go('bridge'); sim(0.6); const t = G.act.troll; t.root.position.set(0, -0.2, 2.5); t.armL = t.armR = 0.95; for (let i = 0; i < 40; i++) { t.blink = 2; t.update(0.03); } return [[0.5, 2.4, 8.6], [0, 1.45, 2.5], 38]; });
  await browser.close(); srv.close();
})();
