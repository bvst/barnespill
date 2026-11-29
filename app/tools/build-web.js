// Builds app/www: the app's own start page and link test (app/web/) plus copies of the
// games from the repository root. The games stay unchanged and keep working as a website.
const fs = require('fs');
const path = require('path');

const app = path.resolve(__dirname, '..');
const repo = path.resolve(app, '..');
const out = path.join(app, 'www');
const GAMES = ['dyrelopet', 'rallypals'];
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

fs.rmSync(out, { recursive: true, force: true });
copyDir(path.join(app, 'web'), out);
for (const g of GAMES) copyDir(path.join(repo, g), path.join(out, g));
fs.copyFileSync(
  path.join(app, 'node_modules/@capacitor/core/dist/capacitor.js'),
  path.join(out, 'shared/capacitor.js'),
);
console.log('www bygget:', fs.readdirSync(out).join(', '));
