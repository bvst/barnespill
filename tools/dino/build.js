// Bygger de faste filene i de fire dinosaurspillene fra én felles kilde:
// kopierer core.js og dino.js inn i hvert spill, og skriver index.html, style.css,
// manifest.webmanifest, js/voicelist.js og sw.js. Cache-versjonen i sw.js regnes ut fra
// innholdet i filene, så den oppdaterer seg selv. Det eneste man skriver for hånd i hvert
// spill er js/phrases.js og js/game.js (og README.md).
// Bruk: node tools/dino/build.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const GAMES = [
  { id: 'dinograveren', name: 'Dyregraveren', desc: 'Grav fram bein fra dinosaurer og andre dyr, og gi dem hver sin innhegning i parken!', bg: '#e8c98a', theme: '#d9a557' },
  { id: 'dinoegget', name: 'Dinoegget', desc: 'Klekk egget, gi dinosaurungen riktig mat og se den vokse seg stor!', bg: '#bfe6a8', theme: '#6fbf5a' },
  { id: 'dinotrampen', name: 'Dinotrampen', desc: 'Tramp gjennom jungelen som en stor dinosaur: brøl, spis og plask!', bg: '#9fd88a', theme: '#4f9e3f' },
  { id: 'dinoredderen', name: 'Dinoredderen', desc: 'Hjelp dinosaurungene hjem til mamma: bygg broer og flytt steiner!', bg: '#ffd59a', theme: '#ff8a4c' },
];
module.exports = { GAMES, ROOT };
if (require.main !== module) return;

const GEN = 'Laget av tools/dino/build.js – ikke endre her, endre i tools/dino/ og bygg på nytt.';
const html = (g) => `<!doctype html>
<html lang="no">
<head>
<!-- ${GEN} -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>${g.name}</title>
<meta name="description" content="${g.desc}">
<meta name="theme-color" content="${g.theme}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="${g.name}">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="stylesheet" href="style.css">
<script src="barnelas.js"></script>
</head>
<body class="title">
<canvas id="game"></canvas>
<div id="safe"></div>
<a id="back" href="../" aria-label="Alle spill">Alle spill</a>
<script src="js/phrases.js"></script>
<script src="js/voicelist.js"></script>
<script src="js/core.js"></script>
<script src="js/dino.js"></script>
<script src="js/game.js"></script>
<script>
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    // Når en ny versjon av spillet er hentet, lastes forsiden av spillet på nytt så man ser den med en gang
    // (bare på forsiden, så ingen blir avbrutt midt i spillet, og ikke første gang spillet lagres).
    if (navigator.serviceWorker.controller) {
      let done = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done && document.body.classList.contains('title')) { done = true; location.reload(); } });
    }
  }
</script>
</body>
</html>
`;
const css = (g) => `/* ${GEN} */
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body {
  margin: 0; height: 100%; overflow: hidden;
  background: ${g.bg};
  -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none;
  touch-action: none;
  overscroll-behavior: none;
}
canvas#game { position: fixed; inset: 0; width: 100%; height: 100%; display: block; }
/* Brukes bare for å lese av hvor mye plass hakket/kantene på skjermen tar */
#safe {
  position: fixed; visibility: hidden; pointer-events: none;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
/* Liten lenke tilbake til spillsamlingen, bare på forsiden av spillet (for voksne) */
#back {
  position: fixed; left: calc(env(safe-area-inset-left) + 10px); top: calc(env(safe-area-inset-top) + 10px);
  font: 600 13px ui-rounded, system-ui, sans-serif; color: #2b2140; opacity: .7; text-decoration: none;
  background: rgba(255,255,255,.7); padding: 6px 12px; border-radius: 14px;
}
body:not(.title) #back { display: none; }
`;
const manifest = (g) => JSON.stringify({
  name: g.name, short_name: g.name, description: g.desc, start_url: './index.html', scope: './', display: 'fullscreen', orientation: 'any',
  background_color: g.bg, theme_color: g.theme, lang: 'no',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n';
const sw = (g, files, hash) => `// ${GEN}
// Service worker: lagrer hele spillet på enheten slik at det virker uten nett.
// Flere spill deler samme nettside, så den sletter bare sine egne cacher (prefiks "${g.id}-").
const CACHE = '${g.id}-${hash}';
const FILES = [
  './',
${files.map((f) => `  './${f}',`).join('\n')}
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('${g.id}-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
`;

for (const g of GAMES) {
  const dir = path.join(ROOT, g.id);
  for (const d of ['js', 'icons', 'voice']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const w = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  w('js/core.js', fs.readFileSync(path.join(__dirname, 'core.js')));
  w('js/dino.js', fs.readFileSync(path.join(__dirname, 'dino.js')));
  w('barnelas.js', fs.readFileSync(path.join(__dirname, '..', 'barnelas.js')));
  w('index.html', html(g)); w('style.css', css(g)); w('manifest.webmanifest', manifest(g));
  const voices = fs.readdirSync(path.join(dir, 'voice')).filter((f) => f.endsWith('.mp3')).sort();
  w('js/voicelist.js', `// ${GEN}\n// Taleklippene som finnes i voice/. Resten leses opp med enhetens egen norske talesyntese.\nwindow.DINO = window.DINO || {};\nDINO.VOICE_FILES = ${JSON.stringify(voices.map((f) => f.slice(0, -4)))};\n`);
  const files = ['index.html', 'style.css', 'manifest.webmanifest', 'barnelas.js', 'js/phrases.js', 'js/voicelist.js', 'js/core.js', 'js/dino.js', 'js/game.js',
    ...fs.readdirSync(path.join(dir, 'icons')).sort().map((f) => 'icons/' + f), ...voices.map((f) => 'voice/' + f)];
  const h = crypto.createHash('sha1');
  for (const f of files) { const p = path.join(dir, f); h.update(f); if (fs.existsSync(p)) h.update(fs.readFileSync(p)); else console.warn('mangler', g.id + '/' + f); }
  w('sw.js', sw(g, files, h.digest('hex').slice(0, 10)));
  if (!voices.length && fs.readdirSync(path.join(dir, 'voice')).length === 0) fs.rmdirSync(path.join(dir, 'voice'));
  console.log('bygget', g.id, files.length, 'filer');
}
