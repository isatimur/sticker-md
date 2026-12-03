// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/shots/theme-<theme>.jpg           one sheet (cafe-brand) in each theme
//   site/shots/example-<example>.jpg       each example in its own theme
//   site/shots/cutlines.jpg                a sheet with the cut-line layer on
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheet } from '../skills/sticker-md/scripts/lib/render.mjs';
import { validate } from '../skills/sticker-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/sticker-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/sticker-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const SHOWCASE = 'cafe-brand';
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const names = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort().map((f) => path.basename(f, '.json'));
const docs = {};
for (const name of names) {
  docs[name] = JSON.parse(readFileSync(path.join(root, 'examples', `${name}.json`), 'utf8'));
  const { errors } = validate(docs[name]);
  if (errors.length) throw new Error(`${name}.json: ${errors.join('; ')}`);
}
if (!docs[SHOWCASE]) throw new Error(`examples/${SHOWCASE}.json is the showcase sheet and must exist`);

const pages = [];
for (const name of names) {
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderSheet(docs[name], { theme }));
    pages.push(out);
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(
  pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p)}</loc></url>`),
);
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1.5 });
  const shoot = async (file, target, { cutlines = false } = {}) => {
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit its sticker`);
    await page.evaluate((on) => {
      document.getElementById('cuts').checked = on;
    }, cutlines);
    await (await page.$('.sheet')).screenshot({ path: target, type: 'jpeg', quality: 86 });
    console.log(`shot ${path.relative(root, target)}`);
  };
  for (const theme of THEME_IDS) await shoot(path.join(exDir, `${SHOWCASE}-${theme}.html`), path.join(shotDir, `theme-${theme}.jpg`));
  for (const name of names) await shoot(path.join(exDir, `${name}-${docs[name].theme}.html`), path.join(shotDir, `example-${name}.jpg`));
  await shoot(path.join(exDir, `${SHOWCASE}-${docs[SHOWCASE].theme}.html`), path.join(shotDir, 'cutlines.jpg'), { cutlines: true });
  await browser.close();
}
