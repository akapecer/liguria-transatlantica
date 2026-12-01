/* Temporary static maintenance screen. Restore with: node scripts/set-maintenance.cjs off */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const config = require('../seo.config.json');
const files = [...config.pages.map(page => page.file), '404.html'];
const backup = path.join(root, '_maintenance-originals');
const mode = process.argv[2];
if (!['on', 'off'].includes(mode)) throw new Error('Use on or off');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
if (mode === 'off') {
  for (const file of files) {
    if (!fs.existsSync(path.join(backup, file))) throw new Error(`Missing original: ${file}`);
  }
  for (const file of files) fs.copyFileSync(path.join(backup, file), path.join(root, file));
  console.log('Original site restored.');
  process.exit(0);
}
fs.mkdirSync(backup, { recursive: true });
for (const file of files) {
  const source = path.join(root, file);
  const original = path.join(backup, file);
  if (!fs.existsSync(original)) fs.copyFileSync(source, original);
  const canonical = config.baseUrl + (file === 'index.html' ? '' : file);
  fs.writeFileSync(source, `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Liguria Transatlantica — Siamo in cantiere</title>
  <meta name="description" content="Stiamo preparando il nuovo sito di Liguria Transatlantica. Torniamo presto: nel frattempo seguici su Instagram.">
  <link rel="canonical" href="${escape(canonical)}">
  ${file === '404.html' ? '<meta name="robots" content="noindex,follow">' : ''}
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="theme-color" content="#fff8e5">
  <link rel="stylesheet" href="/maintenance.css">
</head>
<body>
  <header><img src="/logo_transa_orizzontale.png" width="1032" height="178" alt="Liguria Transatlantica"></header>
  <main>
    <div class="ship"><img src="/assets/brand/nave-prua-corallo.svg" width="167" height="214" alt=""></div>
    <p class="eyebrow">WORK IN PROGRESS</p>
    <h1>SIAMO IN<br><span>CANTIERE</span></h1>
    <p class="intro">Stiamo preparando la prossima traversata.<br>Il nuovo sito arriva presto.</p>
    <a href="https://www.instagram.com/liguriatransatlantica/" target="_blank" rel="me noopener noreferrer">Seguici su Instagram <span aria-hidden="true">↗</span></a>
  </main>
  <footer>LIGURIA TRANSATLANTICA <span aria-hidden="true">·</span> CULTURE IN MOTION</footer>
</body>
</html>
`, 'utf8');
}
console.log('Maintenance enabled. Originals preserved in _maintenance-originals (excluded by GitHub Pages/Jekyll).');
