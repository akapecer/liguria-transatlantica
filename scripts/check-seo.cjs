const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'seo.config.json'), 'utf8'));
const titles = new Set(), descriptions = new Set(), urls = new Set();
const report = [];
const inMaintenance = fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('/maintenance.css');
const read = file => fs.readFileSync(path.join(root, inMaintenance && (config.pages.some(page => page.file === file) || file === '404.html') ? '_maintenance-originals' : '', file), 'utf8');
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"');
for (const page of config.pages) {
  const html = read(page.file);
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const expected = page.file === 'index.html' ? config.baseUrl : new URL(page.file, config.baseUrl).href;
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${page.file}: un solo H1`);
  assert(html.includes('<html lang="it">'), `${page.file}: lingua`);
  assert(title && title.length >= 20 && title.length <= 75, `${page.file}: title`);
  assert(description && decode(description).length >= 70 && decode(description).length <= 185, `${page.file}: description`);
  assert(!titles.has(title), `${page.file}: titolo duplicato`);
  assert(!descriptions.has(description), `${page.file}: description duplicata`);
  titles.add(title); descriptions.add(description);
  assert.equal(canonical, expected, `${page.file}: canonical HTTPS del dominio definitivo`);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
  urls.add(canonical);
  assert(html.includes('content="index,follow,'), `${page.file}: indicizzazione consentita`);
  assert(html.includes(`property="og:url" content="${expected}"`), `${page.file}: URL Open Graph`);
  assert(html.includes('name="twitter:card" content="summary_large_image"'));
  const socialFile = `assets/social/${page.file.replace('.html', '')}.png`;
  const png = fs.readFileSync(path.join(root, socialFile));
  assert.equal(png.readUInt32BE(16), 1200, `${socialFile}: larghezza`);
  assert.equal(png.readUInt32BE(20), 630, `${socialFile}: altezza`);
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] || '{}');
  assert.equal(data['@context'], 'https://schema.org');
  assert(Array.isArray(data['@graph']));
  const entities = data['@graph'];
  assert(entities.some(entity => entity['@type'] === 'Organization'));
  assert(entities.some(entity => entity['@type'] === 'WebSite'));
  const webpage = entities.find(entity => entity['@id'] === expected + '#webpage');
  assert.equal(webpage?.url, expected);
  assert.equal(webpage?.description, page.description);
  const ids = entities.map(entity => entity['@id']);
  assert.equal(ids.length, new Set(ids).size, `${page.file}: ID JSON-LD univoci`);
  if (page.file !== 'index.html') {
    const trail = entities.find(entity => entity['@type'] === 'BreadcrumbList');
    assert(trail?.itemListElement.length >= 2);
    assert.equal(trail.itemListElement.at(-1).item, expected);
  }
  assert(!entities.some(entity => ['Event', 'LocalBusiness', 'Review', 'AggregateRating'].includes(entity['@type'])), 'Niente eventi, sedi o recensioni inventati');
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = decode(match[1]);
    if (/^(https?:|data:|mailto:|tel:)/.test(target)) continue;
    const resolved = new URL(target, new URL(page.file, 'https://local.test/'));
    let relative = decodeURIComponent(resolved.pathname).slice(1);
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    assert(fs.existsSync(path.join(root, relative)), `${page.file}: risorsa assente ${target}`);
    if (resolved.hash && relative.endsWith('.html')) {
      assert(read(relative).includes(`id="${decodeURIComponent(resolved.hash.slice(1))}"`), `${page.file}: ancora ${target}`);
    }
  }
  report.push({page: page.file, canonical, titleLength: decode(title).length,
    descriptionLength: decode(description).length, structuredEntities: entities.length, socialBytes: png.length});
}
const sitemap = read('sitemap.xml');
const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => decode(match[1]));
assert.deepEqual(new Set(sitemapUrls), urls, 'Sitemap: esattamente i sette URL canonici');
assert(read('robots.txt').includes('Sitemap: ' + new URL('sitemap.xml', config.baseUrl).href));
assert.equal(read('CNAME').trim(), new URL(config.baseUrl).host);
assert(read('404.html').includes('content="noindex,follow"'));
const home = read('index.html');
assert(home.includes('class="project-facts"'));
assert(home.includes('Fonte: dossier istituzionale 2027'));
assert(read('collaboriamo.html').includes('id="domande"'));
console.log(JSON.stringify(report, null, 2));
console.log('SEO: metadati, dati strutturati, URL, immagini social e risorse verificati.');
