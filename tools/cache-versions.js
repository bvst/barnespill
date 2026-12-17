// Setter cache-versjonen i sw.js for forsiden og hvert spill ut fra innholdet i filene.
// Versjonen er de ti første tegnene i en sjekksum av alle filene spillet består av. Når en fil endres,
// får spillet en ny versjon, og enhetene henter den nye utgaven. Ingen tall å øke for hånd.
// Bruk: node tools/cache-versions.js            (oppdaterer sw.js der noe er endret)
//       node tools/cache-versions.js --check    (endrer ingenting; feiler hvis en versjon er utdatert)
//       node tools/cache-versions.js flyskolen  (bare disse mappene)
// De fire dinosaurspillene hoppes over: tools/dino/build.js skriver sw.js for dem, med sjekksum på samme måte.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, '..');
const DINO = ['dinograveren', 'dinoegget', 'dinotrampen', 'dinoredderen'];
const SKIP = new Set(['tools', 'node_modules', 'screenshots', 'README.md', 'sw.js']);
const LINE = /((?:CACHE|VERSION) = (?:PREFIX \+ )?')([^']*)(')/;

function games() {
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  return [...home.matchAll(/<a class="game" href="([\w-]+)\/"/g)].map((m) => m[1]).filter((d) => !DINO.includes(d));
}
function walk(dir, out) {
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('.') || SKIP.has(name)) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
// Forsiden består bare av noen få filer i rota; et spill er alt i mappen sin unntatt verktøy og README.
function filesOf(d) {
  if (d !== '.') return walk(path.join(root, d), []);
  return ['index.html', 'barnelas.js', 'manifest.webmanifest'].map((f) => path.join(root, f)).concat(walk(path.join(root, 'icons'), []));
}
function update(d, check) {
  const swPath = path.join(root, d, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8');
  const m = sw.match(LINE);
  if (!m) throw new Error(d + '/sw.js: fant ikke linja med CACHE eller VERSION');
  const h = crypto.createHash('sha1');
  for (const f of filesOf(d)) { h.update(path.relative(root, f).split(path.sep).join('/') + '\0'); h.update(fs.readFileSync(f)); h.update('\0'); }
  h.update(sw.replace(LINE, '$1$3'));            // resten av sw.js teller også med
  const cut = m[2].lastIndexOf('-');
  const next = m[2].slice(0, cut + 1) + h.digest('hex').slice(0, 10);
  if (next === m[2]) return false;
  if (!check) fs.writeFileSync(swPath, sw.replace(LINE, '$1' + next + '$3'));
  return true;
}
function run(dirs, check) {
  const changed = dirs.filter((d) => update(d, check));
  const name = (d) => (d === '.' ? 'forsiden' : d);
  if (!changed.length) console.log('cache-versjonene stemmer (' + dirs.length + ' mapper)');
  else if (check) console.log('utdatert cache-versjon i: ' + changed.map(name).join(', ') + '\nkjør: node tools/cache-versions.js');
  else console.log('ny cache-versjon: ' + changed.map(name).join(', '));
  return changed;
}
module.exports = { run, games };
if (require.main === module) {
  const args = process.argv.slice(2), check = args.includes('--check');
  const only = args.filter((a) => a !== '--check');
  const changed = run(only.length ? only : ['.', ...games()], check);
  process.exitCode = check && changed.length ? 1 : 0;
}
