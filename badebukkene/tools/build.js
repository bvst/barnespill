// Skriver js/voicelist.js (taleklippene som finnes) og fillisten i sw.js på nytt.
// Kjør etter at filer er lagt til eller fjernet. Setter også ny cache-versjon i sw.js (tools/cache-versions.js i rota).
// Bruk: node tools/build.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const voices = fs.existsSync(path.join(root, 'voice')) ? fs.readdirSync(path.join(root, 'voice')).filter((f) => f.endsWith('.mp3')).sort() : [];
fs.writeFileSync(path.join(root, 'js', 'voicelist.js'), "'use strict';\n/* Lages av tools/build.js: taleklippene som finnes i voice/. */\nBF.VOICE_FILES = [\n" + voices.map((f) => "  '" + f.replace('.mp3', '') + "'").join(',\n') + '\n];\n');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'barnelas.js');
const icons = fs.readdirSync(path.join(root, 'icons')).filter((f) => f.endsWith('.png')).sort().map((f) => 'icons/' + f);
const img = fs.readdirSync(path.join(root, 'img')).sort().map((f) => 'img/' + f);
const files = ['', 'index.html', 'style.css', 'manifest.webmanifest', 'barnelas.js', ...scripts, ...icons, ...img, ...voices.map((f) => 'voice/' + f)];
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8').replace(/const FILES = \[[\s\S]*?\];/, 'const FILES = [\n' + files.map((f) => "  './" + f + "'").join(',\n') + '\n];');
fs.writeFileSync(swPath, sw);
console.log('sw.js:', files.length, 'filer.', voices.length, 'taleklipp.');
require('../../tools/cache-versions').run(['badebukkene']);
