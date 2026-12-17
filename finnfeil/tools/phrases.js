// Lager lista over alt Finn fem feil sier (tools/phrases.json): de faste setningene i SAY i js/game.js,
// tekstene til feilene i de håndtegnede bildene (js/scenes.js), og alle feilene bilde 7–100 kan få
// (FF.layout og FF.variants i js/levels.js). Lista lages i nettleseren (Playwright), fordi
// figurene i bilde 7–100 plasseres ut fra hvor store de faktisk blir når de tegnes.
// Kjør den når spillet får nye figurer, bilder eller setninger, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js && node tools/phrases.js
// Den skriver også voice.js, som forteller spillet hvilke taleklipp som finnes, og legger klippene inn i sw.js
// så de virker uten nett. Kjør node tools/cache-versions.js fra rota når klippene endres.
// node tools/test.js sjekker at alt spillet sier står i lista.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./serve');
const root = path.join(__dirname, '..');

// Samme nøkkel som spillet regner ut fra teksten (voiceKey i js/game.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

(async () => {
  const srv = await serve(8137, root);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8137/');
  const texts = await page.evaluate(() => {
    const out = Object.values(FFTEST.SAY);
    FF.SCENES.forEach((sc) => sc.items.forEach((it) => it.say && out.push(it.say)));
    // Alle vanskelighetsgradene. De håndtegnede bildene 1–6 brukes bare på «Lett»; ellers lages alle bildene.
    for (let diff = 0; diff < FF.DIFFS.length; diff++) {
      for (let n = diff ? 1 : FF.SCENES.length + 1; n <= FF.TOTAL; n++) {
        const L = FF.layout(n, diff);
        L.objs.forEach((p) => FF.variants(p, L.d, L.X).forEach((v) => (v.cols ? v.cols.map((c) => c.say) : [v.say]).forEach((t) => out.push(t))));
      }
    }
    return out.map((t) => FFTEST.Voice.clean(t));
  });
  await browser.close(); srv.close();

  const phrases = {};
  for (const t of texts) if (!phrases[key(t)]) phrases[key(t)] = t;
  fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
  const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
  fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (lyttet gjennom før de ble tatt i bruk).\n" +
    'window.FF_VOICE = ' + JSON.stringify(have) + ';\n');
  const swPath = path.join(root, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
  fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
  console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp');
})();
