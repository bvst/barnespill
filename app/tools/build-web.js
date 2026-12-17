// Builds app/www: every game from the repository root, a start page made from the
// website's front page (../index.html), and the app's own pages in app/web/.
// The games are not changed in the repository and keep working as a website.
const fs = require('fs');
const path = require('path');

const app = path.resolve(__dirname, '..');
const repo = path.resolve(app, '..');
const out = path.join(app, 'www');
// sw.js is left out: the app already has every file, and a service worker cache could
// keep serving old files after an app update.
const SKIP = new Set(['tools', 'README.md', 'node_modules', 'sw.js']);

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.startsWith('.')) continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

// In the app, links to a folder ("x/", "../") must name index.html: the app's file
// server answers unknown paths with the start page.
const linkToIndex = (html) =>
  html.replace(/href="((?:\.\.\/|[\w-]+\/)+)"/g, (_, p) => `href="${p}index.html"`);

fs.rmSync(out, { recursive: true, force: true });
copyDir(path.join(app, 'web'), out);

// The games: every folder linked from the front page.
let home = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const games = [...home.matchAll(/<a class="game" href="([\w-]+)\/"/g)].map((m) => m[1]);
for (const g of games) {
  copyDir(path.join(repo, g), path.join(out, g));
  const index = path.join(out, g, 'index.html');
  fs.writeFileSync(index, linkToIndex(fs.readFileSync(index, 'utf8')));
}

// Start page: the front page plus the app-only cards from web/home-extra.html.
// The website's offline parts (service workers, manifest) are left out: the app has every file.
home = home.replace(/\s*<!-- offline:start -->[\s\S]*?<!-- offline:end -->/g, '');
const extra = fs.readFileSync(path.join(app, 'web/home-extra.html'), 'utf8');
// The front page is grouped (an <h2> and a <div class="games"> per group): the app-only cards get a group of their own.
home = linkToIndex(home).replace(/(\s*<\/div>\s*<\/body>)/, `\n  </div>\n  <h2>📡 Spill sammen</h2>\n  <div class="games">\n${extra.trim()}$1`);
fs.writeFileSync(path.join(out, 'index.html'), home);
// Barnelåsen til startsiden (spillene har sin egen kopi i mappen sin).
fs.copyFileSync(path.join(repo, 'barnelas.js'), path.join(out, 'barnelas.js'));
fs.rmSync(path.join(out, 'home-extra.html'));

fs.copyFileSync(
  path.join(app, 'node_modules/@capacitor/core/dist/capacitor.js'),
  path.join(out, 'shared/capacitor.js'),
);
console.log(`www bygget med ${games.length} spill: ${games.join(', ')}`);
