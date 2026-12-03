// Prove the print layout: render every example in every theme on every paper,
// print each to PDF in Chromium, and require one page per sheet with text that fits.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderSheet, plan } from '../skills/sticker-md/scripts/lib/render.mjs';
import { validate } from '../skills/sticker-md/scripts/lib/validate.mjs';
import { PAPER_IDS } from '../skills/sticker-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/sticker-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Each sheet must print on exactly one page, so the page count equals the sheet count.
// Below MIN_SCALE the fit script has shrunk a sticker's text too far to read.
const MIN_SCALE = 0.8;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
// A synthetic set that needs several sheets, to prove the page breaks.
const multi = { title: 'Many sheets', stickers: [{ shape: 'rounded', size: 90, height: 120, text: 'Big one', icon: '🌟', count: 9 }] };
const sets = examples.map((file) => ({ file, doc: JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8')) }));
sets.push({ file: 'multi-sheet.json', doc: multi });
for (const { file, doc } of sets) {
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      const name = `${path.basename(file, '.json')}-${theme}-${paper}`;
      const html = path.join(outDir, `${name}.html`);
      const expected = plan(doc, paper).sheets.length;
      writeFileSync(html, renderSheet(doc, { theme, paper }));
      await openCard(page, html);
      await page.emulateMedia({ media: 'print' });
      const fit = await page.evaluate(() => ({
        fit: document.documentElement.dataset.fit,
        scale: Math.min(...[...document.querySelectorAll('.sticker')].map((s) => Number(s.dataset.scale || 0))),
        sheets: document.querySelectorAll('.sheet').length,
      }));
      const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
      await page.emulateMedia({ media: 'screen' });
      const pages = countPdfPages(pdf);
      const ok = pages === expected && fit.sheets === expected && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
      total++;
      if (!ok) failures++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'} (want ${expected}), fit=${fit.fit}, min text scale=${fit.scale}`);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print one sheet per page at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
