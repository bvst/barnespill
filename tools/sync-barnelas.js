// Kopierer tools/barnelas.js til forsiden og til hvert spill som er lenket fra forsiden,
// og sjekker at index.html laster den og at sw.js lagrer den.
// Setter også nye cache-versjoner (tools/cache-versions.js), så enhetene henter den nye fila.
// Bruk: node tools/sync-barnelas.js   (etter at tools/barnelas.js er endret)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(__dirname, 'barnelas.js'));
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const dirs = ['.', ...[...home.matchAll(/<a class="game" href="([\w-]+)\/"/g)].map((m) => m[1])];
let bad = 0;
for (const d of dirs) {
  fs.writeFileSync(path.join(root, d, 'barnelas.js'), src);
  const html = fs.readFileSync(path.join(root, d, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, d, 'sw.js'), 'utf8');
  if (!html.includes('<script src="barnelas.js"></script>')) { console.log(`${d}/index.html laster ikke barnelas.js`); bad++; }
  if (!sw.includes("'./barnelas.js'")) { console.log(`${d}/sw.js lagrer ikke ./barnelas.js`); bad++; }
}
console.log(`barnelas.js kopiert til ${dirs.length} mapper` + (bad ? `, ${bad} feil` : ''));
require('child_process').execFileSync('node', [path.join(__dirname, 'dino', 'build.js')], { stdio: 'inherit' });
require('./cache-versions').run(dirs.filter((d) => !/^dino/.test(d)));
process.exitCode = bad ? 1 : 0;
