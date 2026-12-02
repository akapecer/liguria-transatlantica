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
  const title = 'Liguria Transatlantica — Siamo in cantiere';
  const description = 'Il sito di Liguria Transatlantica è in cantiere. Festival, ricerca musicale e cultura tra Genova e la Liguria: segui gli aggiornamenti su Instagram.';
  const image = config.baseUrl + 'assets/social/index.png';
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {'@type': 'Brand', '@id': config.baseUrl + '#brand', name: config.siteName, url: config.baseUrl, logo: config.baseUrl + 'logo_transa_orizzontale.png', sameAs: config.socialProfiles || []},
      {'@type': 'WebSite', '@id': config.baseUrl + '#website', name: config.siteName, url: config.baseUrl, inLanguage: 'it-IT'},
      {'@type': 'WebPage', '@id': canonical + '#webpage', url: canonical, name: title, description, inLanguage: 'it-IT', isPartOf: {'@id': config.baseUrl + '#website'}, about: {'@id': config.baseUrl + '#brand'}}
    ]
  };
  fs.writeFileSync(source, `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${escape(canonical)}">
  ${file === '404.html' ? '<meta name="robots" content="noindex,follow">' : ''}
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192.png">
  <link rel="icon" type="image/x-icon" sizes="32x32" href="/favicon.ico">
  <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <meta name="theme-color" content="#fff8e5">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="it_IT">
  <meta property="og:site_name" content="${escape(config.siteName)}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:alt" content="Liguria Transatlantica">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <meta name="twitter:image:alt" content="Liguria Transatlantica">
  <link rel="sitemap" type="application/xml" href="/sitemap.xml">
  <script type="application/ld+json">${JSON.stringify(graph).replaceAll('<', '\\u003c')}</script>
  <link rel="stylesheet" href="/maintenance.css?v=20261202-1">
</head>
<body>
  <header><img src="/logo_transa_orizzontale.png" width="1032" height="178" alt="Liguria Transatlantica"></header>
  <main>
    <div class="ship"><img src="/assets/brand/nave-prua-corallo.svg" width="167" height="214" alt=""></div>
    <p class="eyebrow">WORK IN PROGRESS</p>
    <h1>SIAMO IN<br><span>CANTIERE</span></h1>
    <p class="intro">Liguria Transatlantica è in cantiere.<br>Stiamo preparando la prossima traversata.</p>
    <section class="project-note" aria-labelledby="project-heading">
      <h2 id="project-heading">Musica e cultura tra Genova e la Liguria</h2>
      <p>Liguria Transatlantica è un progetto dell’Associazione Culturale Rua Madureira. Dal 2022 uniamo ricerca musicale, festival, eventi e cultura di prossimità, mettendo in relazione la Liguria con le scene internazionali.</p>
      <p>Il sito è in aggiornamento: torneranno i progetti, le immagini e il racconto del nostro percorso. Nel frattempo, trovi gli aggiornamenti sul profilo Instagram ufficiale.</p>
    </section>
    <a href="https://www.instagram.com/liguriatransatlantica/" title="Gli aggiornamenti di Liguria Transatlantica su Instagram" target="_blank" rel="me noopener noreferrer">Seguici su Instagram <span aria-hidden="true">↗</span></a>
  </main>
  <footer>LIGURIA TRANSATLANTICA <span aria-hidden="true">·</span> CULTURE IN MOTION</footer>
</body>
</html>
`, 'utf8');
}
console.log('Maintenance enabled. Originals preserved in _maintenance-originals (excluded by GitHub Pages/Jekyll).');
